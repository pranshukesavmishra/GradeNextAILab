/* ============================================================
   GRADE 7 · UNIT D · MATTER AND ENERGY IN ECOSYSTEMS
   7D-4  Interactions Among Organisms
   (D4.1 Competition · D4.2 Living together: who gains, who loses · D4.3 The same pattern in two ecosystems ·
    D4.4 A relationship that changes · D4.5 Predators, food and numbers)

   Five experiments, drawn in GL3 with the living things of a3-g7d.js:
     compete      two barnacles on one tidal rock: scrape, shade, let the snails in, run the tides
     symbiosis    twin pines and three guests: lift one off and measure both trunks for ten years
     pattern      ants on a thorn tree, crabs on a coral: the same deal in two worlds
     shift        a saguaro under a paloverde, for 120 years
     populations  four squares of the Yukon, every hare drawn, and the lynx of the valley
   The models come first and load without a page (the tests run them in a bare VM); only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
/* 7D-4 Interactions Among Organisms: the model. Plain functions, no drawing.
   xNew(p) -> state, xStep(state, p, dt) changes it and gives it back; p may change while it runs. "estimate" = no source found. */
function itClamp(x, a, b) { return x < a ? a : x > b ? b : x; }
/* a repeatable "chance" from 0 to 1 */
function itHash(a, b) { let h = Math.imul(a + 0x9E37 | 0, 374761393) ^ Math.imul(b + 1 | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
/* n living things, each with its own place in the queue (0..1, evenly spread, shuffled): number i is still there while the share left is above queue[i] */
function itQueue(n, seed) { const o = [...Array(n)].map((_, i) => i).sort((a, b) => itHash(a, seed) - itHash(b, seed)), q = []; o.forEach((k, r) => { q[k] = (r + 0.5) / n; }); return q; }
/* straight line between points [[x,y],...] */
function itLine(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; }

/* ═════════════ D4.1 compete ═════════════ unit: months from June. Heights in metres above the lowest tide
   p = { height:0..3, scraped:bool (big ones kept off), shade:bool, snails:bool }
   Connell 1961, Ecology 42:710 (Millport, Scotland), read page by page. Middle of the tide = 1.5 m here. */
const CMP = {
  months: 12, tick: 1 / 50, little: 40, big: 60, places: 100, /* in the patch: estimates, as in the worked problem */
  own: 0.285, /* deaths a year of little ones with no big ones near: a quarter die at every height (Table VII, mean of the 8 areas on open rock: 24.8 %) */
  ownHigh: 0.036, /* at 2.57 m only 1 of 28 died (Table II, area 2) */
  crowd: 1.28, /* extra, with big ones all round: 79 % die (Table VII, mean of the same 8 areas) */
  heat: 3.2, heatFrom: 2.45, heatWide: 0.07, /* big ones in full sun at the top: 92 % of the young ones died in one warm spell (Connell); height and width: estimates */
  shade: 0.05, /* share of the heat that still gets through a roof: estimate. Wethey 1984, Biol Bull 167:176: 7 % lived in sun, 21 % under a roof, June to December */
  dry: 6, dryFrom: 2.98, /* above this even little ones dry out: estimate */
  snail: 0.9, snailTop: 1.6, /* a year; dog-whelks live at and below the middle of the tide, 200 on a square metre, and take the big ones first (Connell). Strength: estimate */
  how: [0.6, 0.15, 0.25], /* crowding deaths: grown over, lifted off, crushed: 37, 9 and 16 of 100 (Table II) */
  sizeL: 2.49, sizeB: 1.87, novL: 4.24, novB: 4.83, topL: 4.3, /* mm across on 11 June and 3 November (Table V); little ones end near 4.1 (Table VI) */
};
const CMP_LITTLE = itQueue(CMP.little, 5), CMP_BIG = itQueue(CMP.big, 9);
/* "Barnacles grow, crowd and bake in the warm months, and nearly stop in winter." average over a year = 1 */
function cmpSeason(m) { return 1 + 0.9 * Math.cos(2 * Math.PI * (m - 1) / 12); }
/* deaths a year in midyear, at this height: { heat (big), snail (big), own (little) } */
function cmpRates(p) {
  const h = itClamp(p.height == null ? 1 : +p.height, 0, 3), C = CMP, sun = p.shade ? C.shade : 1;
  return { heat: C.heat * sun / (1 + Math.exp(-(h - C.heatFrom) / C.heatWide)), snail: p.snails ? C.snail * itClamp((C.snailTop - h) / 0.3, 0, 1) : 0,
    own: itLine([[2.17, C.own], [2.57, C.ownHigh]], h) + (h > C.dryFrom - 0.1 ? C.dry * sun * itClamp((h - C.dryFrom + 0.1) / 0.15, 0, 1) : 0) };
}
function cmpNew(p) { return { t: 0, tick: 0, big: p.scraped ? 0 : Math.exp(-0.9 * cmpRates(p).heat), /* the big ones that lived through the first warm spell */ crowd: 0, own: 0, days: 0 }; }
/* "Big ones grow faster, so they cover, lift or crush the little ones beside them. Where the sun or the snails take the big ones, the little ones live." */
function cmpStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(CMP.months, s.t + dt); const C = CMP, end = Math.floor(s.t / C.tick + 1e-6), h = C.tick / 12;
  while (s.tick < end) {
    const w = cmpSeason((s.tick + 0.5) * C.tick), r = cmpRates(p), was = p.scraped ? 0 : s.big; s.big = was * Math.exp(-(r.heat + r.snail) * w * h);
    s.crowd += C.crowd * w * h * (was + s.big) / 2; s.own += r.own * w * h; s.days += w * C.tick * 365 / 12; s.tick++;
  }
  return s;
}
/* whole barnacles. little[i]: '' = alive, or how it died: 'over' | 'lifted' | 'crushed' | 'other'. bigAlive[i]: true/false. sizes in mm */
function cmpRead(s, p) {
  const tot = s.crowd + s.own, left = Math.exp(-tot), cs = tot > 0 ? s.crowd / tot : 0, C = CMP;
  const little = CMP_LITTLE.map((q, i) => { if (left > q) return ''; const a = itHash(i, 21); if (a >= cs) return 'other'; const b = itHash(i, 33); return b < C.how[0] ? 'over' : b < C.how[0] + C.how[1] ? 'lifted' : 'crushed'; });
  const bigAlive = CMP_BIG.map(q => !p.scraped && s.big > q), n = k => little.filter(x => x === k).length;
  return { t: s.t, little, bigAlive, littles: n(''), bigs: bigAlive.filter(Boolean).length, littleShare: left, bigShare: s.big,
    died: { over: n('over'), lifted: n('lifted'), crushed: n('crushed'), other: n('other') }, sizeLittle: C.topL - (C.topL - C.sizeL) * Math.pow((C.topL - C.novL) / (C.topL - C.sizeL), s.days / 219), sizeBig: C.sizeB + (C.novB - C.sizeB) * s.days / 219 /* 219 = warm-season days from June to 3 November */ };
}
const CMP_CACHE = {};
function cmpAfter(p, months) {
  const m = months == null ? 12 : months, k = [p.height, !!p.scraped, !!p.shade, !!p.snails, m].join('|');
  if (!CMP_CACHE[k]) CMP_CACHE[k] = cmpRead(cmpStep(cmpNew(p), p, m), p); return CMP_CACHE[k];
}
/* 'alive' (at least half) | 'crowded' (most dead, by the big ones) | 'dried' (most dead, top of the rock). Never 'too wet', never 'moved': they are glued down */
/* of the 40 little ones, alive after a year: 'few' (under 10) | 'some' (10 to 25) | 'most' (over 25) */
function cmpLeft(p) { const n = cmpAfter(p).littles; return n < 10 ? 'few' : n <= 25 ? 'some' : 'most'; }
function cmpAnswer(p) { const r = cmpAfter(p); return r.littleShare >= 0.5 ? 'alive' : r.died.other > r.died.over + r.died.lifted + r.died.crushed ? 'dried' : 'crowded'; }
/* the untouched rock beside the patch: 12 bands of 0.25 m from the bottom up, whole barnacles on 100 places */
let CMP_BANDS = null;
function cmpBands() {
  if (!CMP_BANDS) CMP_BANDS = [...Array(12)].map((_, i) => { const h = 0.125 + i * 0.25, a = cmpAfter({ height: h, snails: true }), b = cmpAfter({ height: h, scraped: true, snails: true });
    return { height: h, big: Math.round(CMP.big * a.bigShare), little: Math.round(CMP.little * Math.pow(a.littleShare / b.littleShare, 3) * Math.min(1, b.littleShare / 0.7)) }; }); /* three years of the same crowding */
  return CMP_BANDS;
}

/* ═════════════ D4.2 symbiosis ═════════════ unit: years. Two young Jeffrey pines, 8 cm thick at the start (estimate)
   p = { guest:'lichen'|'mistletoe'|'fungus', load:0..6 }  load = mistletoe rating of the Forest Service, 2 light, 6 heavy. Left: guest off. Right: guest kept */
const SYM = {
  years: 10, start: 8, grow: 1, /* cm across; cm a year for a healthy tree: estimates */
  /* thickening against a clean tree, load 0..6: ponderosa pine, "also used for Jeffrey pine" (Forest Service, Dwarf Mistletoe Model guide, Exhibit 2.15) */
  mistletoe: [1, 1, 1, 0.98, 0.86, 0.73, 0.50],
  /* pines in poor soil: with root fungus those that lived grew over 13 times as much in 4 years; 85 against 36 of 100 lived (Briscoe 1959, Caribbean Forester 20:73, Puerto Rico) */
  noFungus: 1 / 13, liveWith: 0.85, liveWithout: 0.36,
  signs: { lichen: { guest: '+', tree: '0' }, mistletoe: { guest: '+', tree: '-' }, fungus: { guest: '+', tree: '+' } }, /* lichen: no removal experiment found; "no difference we can measure" */
};
/* "Each year the tree gets thicker by the same amount, less what the thief takes, or nearly nothing without its root fungus." kept: is the guest there */
function symGrowth(p, kept) {
  const l = itClamp(Math.round(p.load == null ? 6 : +p.load), 0, 6);
  return SYM.grow * (p.guest === 'mistletoe' && kept ? SYM.mistletoe[l] : p.guest === 'fungus' && !kept ? SYM.noFungus : 1);
}
function symNew(p) { return { t: 0, left: SYM.start, right: SYM.start }; }
function symStep(s, p, dt) { dt = Math.min(dt, SYM.years - s.t); if (dt > 0) { s.left += symGrowth(p, false) * dt; s.right += symGrowth(p, true) * dt; s.t += dt; } return s; }
/* tape = cm round the trunk; signs are for guest and tree; at load 0-3 the tree's sign for mistletoe is '0' */
function symRead(s, p) {
  const g = SYM.signs[p.guest], l = p.load == null ? 6 : Math.round(p.load);
  return { t: s.t, left: s.left, right: s.right, tapeLeft: Math.PI * s.left, tapeRight: Math.PI * s.right, difference: s.left - s.right, guestSign: p.guest === 'mistletoe' && l === 0 ? '0' : g.guest, treeSign: p.guest === 'mistletoe' && l <= 3 ? '0' : g.tree };
}
/* the left tree (guest off) against its twin: 'bigger' | 'same' (growth within 5 %) | 'smaller' */
function symAnswer(p) { const r = symGrowth(p, false) / symGrowth(p, true); return r > 1.05 ? 'bigger' : r < 0.95 ? 'smaller' : 'same'; }

/* ═════════════ D4.3 pattern ═════════════ unit: share of the run, 0..1. 45 hosts on each side
   p = { side:'tree'|'coral', guards:0..1 (share of the hosts that keep them), enemy:bool } */
const PAT = {
  hosts: 45,
  /* McKeon & Moore 2014, PeerJ 2:e574, Mo'orea: 8 of 45 corals with their pair of big crabs attacked, 29 of 45 without, in two weeks; 2 and 22 % of the living coral lost */
  coral: { days: 14, guarded: 8 / 45, bare: 29 / 45, lossGuarded: 2, lossBare: 22, crab: 11 /* mm wide, at least */ },
  /* Janzen 1967, Univ Kansas Sci Bull 47:315, Mexico. Shoots with insects on them at night: 109 of 847 with ants, 466 of 793 without (Table 2);
     alive after ten months: 120 of 132 with, 139 of 231 without (Table 29, three plots added up by me) */
  tree: { days: 300, guarded: 109 / 847, bare: 466 / 793, aliveGuarded: 120 / 132, aliveBare: 139 / 231 },
  tags: { tree: { host: 'bullhorn acacia', guard: 'acacia ants', enemy: 'leaf-eating insects', pay: 'hollow thorns, nectar and leaf-tip food' }, coral: { host: 'cauliflower coral', guard: 'coral crabs', enemy: 'crown-of-thorns sea star', pay: 'a safe place among the branches, and coral slime to eat' } },
};
const PAT_ORDER = { tree: itQueue(PAT.hosts, 3), coral: itQueue(PAT.hosts, 4) };
/* which hosts keep their guards: the first round(45 x share) */
function patGuarded(p) { return p.mask ? PAT.hosts - Object.keys(p.mask).length : Math.round(PAT.hosts * itClamp(p.guards == null ? 1 : +p.guards, 0, 1)); }
/* "With guards a few are bitten; without them most are; with no enemy about, nobody is." whole hosts at the end */
function patCount(p) {
  const S = PAT[p.side === 'tree' ? 'tree' : 'coral'], n = patGuarded(p), on = p.enemy === false ? 0 : 1, a = Math.round(n * S.guarded) * on, b = Math.round((PAT.hosts - n) * S.bare) * on;
  return { guarded: n, bare: PAT.hosts - n, hitGuarded: a, hitBare: b, hit: a + b };
}
function patNew(p) { return { t: 0 }; }
function patStep(s, p, dt) { if (dt > 0) s.t = Math.min(1, s.t + dt); return s; }
/* hosts[i]: { guard, hit, when (0..1, when it is attacked) }. The attacks come one by one through the run */
function patRead(s, p) {
  const c = patCount(p), side = p.side === 'tree' ? 'tree' : 'coral', S = PAT[side], q = PAT_ORDER[side];
  /* p.mask: the hosts whose guards the student's own net took away */
  const has = i => p.mask ? !p.mask[i] : i < c.guarded, pick = (g, k) => { const m = {}; q.map((_, i) => i).filter(i => has(i) === g).sort((x, y) => q[x] - q[y]).slice(0, k).forEach((i, r) => { m[i] = (r + 0.5) / k; }); return m; };
  const A = pick(true, c.hitGuarded), B = pick(false, c.hitBare);
  const hosts = q.map((_, i) => { const w = has(i) ? A[i] : B[i]; return { guard: has(i), hit: w != null && w <= s.t, when: w == null ? null : w }; }), on = p.enemy === false ? 0 : 1;
  return { days: s.t * S.days, hosts, hit: hosts.filter(h => h.hit).length, hitGuarded: hosts.filter(h => h.hit && h.guard).length, guarded: c.guarded,
    lossGuarded: side === 'coral' ? S.lossGuarded * on * s.t : null, lossBare: side === 'coral' ? S.lossBare * on * s.t : null,
    /* trees still alive at the end (whole), coral side null */ alive: side === 'tree' ? Math.round(c.guarded * (on ? 1 - (1 - S.aliveGuarded) * s.t : 1)) + Math.round(c.bare * (on ? 1 - (1 - S.aliveBare) * s.t : 1)) : null };
}
/* how many of the 45 are attacked: 'none' | 'eight' (1-10) | 'twenty' (11-22) | 'thirty' (23-35) | 'all' (more: never happens) */
function patAnswer(p) { const n = patCount(p).hit; return n === 0 ? 'none' : n <= 10 ? 'eight' : n <= 22 ? 'twenty' : n <= 35 ? 'thirty' : 'all'; }

/* ═════════════ D4.4 shift ═════════════ unit: years. Arizona
   p = { where:'open'|'under', cut:'none'|'tree'|'cactus', cutYear:0..120, rain:'dry'|'usual'|'wet' } */
const SHI = {
  years: 120, tick: 1 / 20, seedlings: 100,
  /* saguaro height, m, by age: Saguaro National Park, east side, Table 2-10 (NPS lesson table) */
  height: [[0, 0.002], [1, 0.0035], [5, 0.0149], [10, 0.07], [15, 0.21], [20, 0.457], [25, 0.8135], [30, 1.275], [40, 2.443], [50, 3.776], [60, 5.108], [70, 6.352], [80, 7.482], [90, 8.497], [100, 9.409], [110, 10.232], [120, 10.97]],
  tree: 4.6, /* m: foothill paloverde, about 15 ft (Arizona-Sonora Desert Museum) */
  /* seedlings set out near Tucson: after a year all 1,200 in the open were dead, and 65 % of 1,200 in shade (Turner, Alcorn, Olin & Booth 1966, Bot Gazette 127:95) */
  shadeYear1: 0.35, later: 0.24, spare: 1, /* deaths a year after that until 20, and the one that is left: estimates */
  safe: 1, /* m: shade helps a saguaro until it is about this tall (Forest Service seed manual, Carnegiea: "probably") */
  drink: 0.022, wear: 0.0015, dead: 0.85, /* tree branches lost a year for a 9 m cactus; without one; share at which the tree is dead: estimates.
     McAuliffe 1984, Oecologia 64:319: paloverdes close to saguaros have more dead stems and die more. No number could be read */
  rain: { dry: 1.35, usual: 1, wet: 0.65 }, branches: 40,
};
/* "A saguaro grows by a thumb in ten years, then faster each year; at a hundred it is taller than a house." */
function shiHeight(age) { return itLine(SHI.height, age); }
function shiNew(p) { return { t: 0, tick: 0, treeUp: true, cactusUp: true, deadWood: 0, seeds: SHI.seedlings, why: null, treeEnd: null, cactusEnd: null }; }
/* "Shade keeps a tiny cactus alive; the cactus gives nothing back; when it is big its shallow roots drink the rain first, and the tree's branches die." */
function shiStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(SHI.years, s.t + dt); const S = SHI, h = S.tick, end = Math.floor(s.t / h + 1e-6);
  while (s.tick < end) {
    const t = (s.tick + 0.5) * h, cut = p.cut && p.cut !== 'none' && t >= (+p.cutYear || 0);
    if (cut && p.cut === 'tree' && s.treeUp) { s.treeUp = false; s.treeEnd = t; }
    if (cut && p.cut === 'cactus' && s.cactusUp) { s.cactusUp = false; s.cactusEnd = t; s.why = 'taken'; s.seeds = 0; }
    const H = shiHeight(t), shaded = p.where !== 'open' && s.treeUp;
    if (s.cactusUp) {
      if (H < S.safe) {
        if (!shaded) s.seeds *= Math.exp(-7 * h); /* in the open: none of 1,200 left in a year */
        else if (t < 1) s.seeds *= Math.pow(S.shadeYear1, h);
        else s.seeds = Math.max(S.spare, s.seeds * Math.exp(-S.later * h));
        if (s.seeds < 0.5) { s.cactusUp = false; s.cactusEnd = t; s.why = 'bare'; s.seeds = 0; }
      } else s.seeds = 1;
    }
    if (s.treeUp) { const c = s.cactusUp && p.where !== 'open' ? S.drink * Math.max(0, H - S.safe) / 8 : 0; s.deadWood += (1 - s.deadWood) * (S.wear + c) * (S.rain[p.rain] || 1) * h; if (s.deadWood > S.dead) { s.treeUp = false; s.treeEnd = t; } }
    s.tick++;
  }
  return s;
}
/* bars: treeToCactus 1 -> 0 (what the shade is worth), cactusToTree 0 -> -1 (what the tree loses). The cactus never helps the tree. */
function shiRead(s, p) {
  const H = s.cactusUp ? shiHeight(s.t) : 0, together = s.cactusUp && s.treeUp && p.where !== 'open';
  return { t: s.t, cactus: H, tree: s.treeUp ? SHI.tree : 0, cactusUp: s.cactusUp, treeUp: s.treeUp, why: s.why, treeEnd: s.treeEnd, cactusEnd: s.cactusEnd, seedlings: s.cactusUp ? Math.max(1, Math.round(s.seeds)) : 0,
    deadWood: s.deadWood, deadBranches: Math.round(SHI.branches * s.deadWood), branches: SHI.branches, treeToCactus: together ? itClamp(1 - H / SHI.safe, 0, 1) : 0, cactusToTree: together ? -itClamp((H - SHI.safe) / 8.4, 0, 1) : 0 };
}
/* the age at which the cactus is as tall as the tree */
function shiCrossAge() { let a = 0; while (shiHeight(a) < SHI.tree) a += 0.05; return a; }
const SHI_CACHE = {};
function shiAfter(p, years) {
  const y = years == null ? 100 : years, k = [p.where, p.cut, p.cutYear, p.rain, y].join('|');
  if (!SHI_CACHE[k]) SHI_CACHE[k] = shiRead(shiStep(shiNew(p), p, y), p); return SHI_CACHE[k];
}
/* the tree after 100 years against a tree that never had a cactus: 'worse' | 'same' | 'cut' (you took it away) | 'better' (never happens) */
/* who is alive in year 100: 'both' | 'cactus' | 'tree' | 'none' */
function shiLive(p) { const r = shiAfter(p, 100); return r.cactusUp ? (r.treeUp ? 'both' : 'cactus') : r.treeUp ? 'tree' : 'none'; }
function shiAnswer(p, years) {
  const y = years == null ? 100 : years; if (p.cut === 'tree' && (+p.cutYear || 0) < y) return 'cut';
  const r = shiAfter(p, y), z = shiAfter({ where: 'open', cut: 'none', cutYear: 0, rain: p.rain }, y); return !r.treeUp || r.deadWood - z.deadWood > 0.05 ? 'worse' : 'same';
}

/* ═════════════ D4.5 populations ═════════════ unit: calendar years, 1987..1996 = spring counts
   p = { fence:bool, food:bool }. Nothing here is a model: these are the counts of the Kluane experiment, one real square for each treatment,
   read by me off figures 8.1 and 8.2 of Hodges, Krebs, Hik, Stefan, Gillis & Doyle (Ecosystem Dynamics of the Boreal Forest, ch. 8); good to about +-5 hares. */
const POP = {
  from: 1987, to: 1996,
  hares: { /* on 1 square kilometre, each spring */
    none: [22, 85, 133, 131, 93, 26, 7, 10, 18, 60],       /* control 1 */
    fence: [44, 69, 69, 171, 151, 37, 18, 25, 39, 8],
    food: [47, 126, 390, 464, 655, 89, 17, 27, 50, 215],   /* food 1 */
    both: [8, 8, 325, 552, 496, 410, 140, 87, 98, 138],    /* no count in 1987: 1988's is used */
  },
  controls: [15, 99, 74, 147, 87, 28, 9, 8, 18, 63], /* average of the untouched squares */
  /* the whole valley, 100 square kilometres, winter 1987-88 to 1995-96; hares per square kilometre for the same winters (Kluane book ch. 13, fig. 13.1; O'Donoghue et al. 1997, Oikos 80:150) */
  lynx: [2.9, 4.6, 14.3, 17.1, 8.0, 4.3, 2.6, 2.3, 3.4], valley: [99, 151, 192, 125, 69, 11, 13, 36, 85], winter0: 1987.8,
};
function popSquare(p) { return p.fence ? (p.food ? 'both' : 'fence') : p.food ? 'food' : 'none'; }
/* between two springs: a smooth path of equal steps in "times as many" (the true path goes up in summer and down in winter) */
function popBetween(a, x) { const i = itClamp(Math.floor(x), 0, a.length - 2), f = itClamp(x - i, 0, 1); return a[i] * Math.pow(a[i + 1] / a[i], f); }
/* whole hares on each of the four squares, whole lynx in the whole valley */
function popAt(year) {
  const x = itClamp(year, POP.from, POP.to) - POP.from, H = k => Math.round(popBetween(POP.hares[k], x)), w = itClamp(year - POP.winter0, 0, 8);
  return { year, none: H('none'), fence: H('fence'), food: H('food'), both: H('both'), lynx: Math.round(popBetween(POP.lynx, w)) };
}
function popNew(p) { return { t: POP.from }; }
function popStep(s, p, dt) { if (dt > 0) s.t = Math.min(p.to || POP.to, s.t + dt); return s; }
/* how many are left at the bottom of the crash, spring 1993: 'few' (under 10) | 'some' (10 to 30) | 'many' (about 100 or more) */
function popLeft(k) { const n = POP.hares[k][6]; return n < 10 ? 'few' : n <= 30 ? 'some' : 'many'; }
function popRead(s, p) { const a = popAt(s.t), k = popSquare(p); return Object.assign(a, { square: k, hares: a[k], white: itClamp(Math.cos(2 * Math.PI * (s.t - 0.85)) * 1.5 + 0.5, 0, 1) /* 1 = winter coat; t.0 is April */ }); }
/* { peak, peakYear, low, lowYear, times } of one square; low = the lowest spring after the peak, up to 1995 */
function popCrash(k) {
  const a = POP.hares[k], i = a.indexOf(Math.max.apply(null, a)), rest = a.slice(i, 9), low = Math.min.apply(null, rest);
  return { peak: a[i], peakYear: POP.from + i, low, lowYear: POP.from + i + rest.indexOf(low), times: a[i] / low };
}
/* 'crash' | 'steady' | 'grow' | 'never': only 'crash' ever comes out, for all four squares. That is the point. */
function popAnswer(p) { const c = popCrash(popSquare(p)), a = POP.hares[popSquare(p)]; return c.peak < 1.5 * a[0] ? 'never' : c.times >= 3 ? 'crash' : c.peakYear === POP.to ? 'grow' : 'steady'; }
  /* ============================================================
     THE STAGES — drawn in GL3 with the living things of a3-g7d.js. Every stage reads S.v.
     ============================================================ */
  const kit = () => window.KITMS, G3 = () => window.GL3, A = () => window.A3_7D;
  const fmt = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }), nar = g => g.w < 640;
  function under(S, x, y, near) { const c = S.cam, q = G3().at(S, near), m = q.z / c._k; return near.map((v, i) => v + c.r[i] * (x - q.x) * m - c.u[i] * (y - q.y) * m); }
  function along(S, a, b, e) { const p = G3().at(S, a), q = G3().at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function plate(K, w, h, at, text, o) { o = o || {}; const s = K.screen(w, h, Object.assign({ at, rot: o.rot || [Math.PI / 2, 0, 0], px: 512, lit: false }, o.in ? { in: o.in } : {})); s.write = (t, bg, ink) => s.paint(t + (bg || ''), (x, W, H) => { x.fillStyle = bg || o.bg || '#F3EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = ink || o.ink || '#1E2630'; let f = H * .62; do { x.font = '700 ' + f + 'px "IBM Plex Sans",sans-serif'; f *= .95; } while (x.measureText(t).width > W * .92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * .54); }); s.write(text); return s; }
  const skin = { color: '#FFFFFF', vertexColors: true, roughness: .7 };
  const body = (K, geo, o) => K.mesh(geo, o && o.mat || 'matt', Object.assign({ m: Object.assign({}, skin, { side: K.T.DoubleSide }, o && o.mm) }, o));
  const turn = (K, z, x, y) => { const T = K.T; return new T.Quaternion().setFromEuler(new T.Euler(x || 0, y || 0, z || 0, 'ZYX')); };

  /* ---------------- 1 · the crowded rock ---------------- */
  /* the shore rises away from the student: 3 m of tide drawn as .96 of height. The patch is cut out and enlarged on a stand in front */
  const SHO = { y: h => -.42 + h * .40, z: h => .02 + h * .32, x: -.66, W: 5.4 }, SLB = { X: { L: .16, R: .98 }, at: [.16, -.98, .27], k: .84, tilt: .86, s: .92, n: 10, dx: .086 };
  const CSPOT = (() => { let a = 9; const r = () => { a = (a * 16807) % 2147483647; return a / 2147483647; }; for (let i = 0; i < 5; i++) r(); const at = [...Array(100)].map((_, i) => [(i % 10 - 4.5) * SLB.dx + (r() - .5) * .018, (Math.floor(i / 10) - 4.5) * SLB.dx + (r() - .5) * .018]), ord = [...Array(100)].map((_, i) => [i, r()]).sort((x, y) => x[1] - y[1]).map(q => q[0]); return { at, LP: ord.slice(0, 40), BP: ord.slice(40), rot: at.map(() => r() * 6.283) }; })();
  /* a place on the student's half, in the half's own measure, and back from the screen */
  const slabAt = (u, v, up) => [SLB.X.L + u * SLB.k, SLB.at[1] + (v * Math.cos(SLB.tilt) - (up || 0) * Math.sin(SLB.tilt)) * SLB.k, SLB.at[2] + (v * Math.sin(SLB.tilt) + (up || 0) * Math.cos(SLB.tilt)) * SLB.k];
  const slabUV = (S, x, y) => { const G = G3(), o = G.at(S, slabAt(0, 0)), a = G.at(S, slabAt(.4, 0)), b = G.at(S, slabAt(0, .4)), ax = (a.x - o.x) / .4, ay = (a.y - o.y) / .4, bx = (b.x - o.x) / .4, by = (b.y - o.y) / .4, d = ax * by - ay * bx || 1e-6, X = x - o.x, Y = y - o.y; return [clamp((X * by - Y * bx) / d, -.62, .62), clamp((ax * Y - ay * X) / d, -.62, .62)]; };
  function drawCompete(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, H = SHO, B = SLB;
    const sc = G.scene(S, 'cmp2', K => {
      const T = K.T, r = a.rng(6); K.sky({ elevation: 42, azimuth: 215, clouds: .45, haze: .5, r: 60 });
      const bump = (x, y) => .09 * (a.fbm(x * 2.1 + 3, y * 2.6, 4) - .5) + .035 * (a.fbm(x * 8, y * 8, 3) - .5), hz = (x, y) => { const h = (y + .42) / .40; return (h < 0 ? .02 + h * .20 : h > 3 ? .98 + (h - 3) * .10 + .30 * a.smooth(3.2, 6, h) * a.fbm(x * 1.4, y, 3) : H.z(h)) + bump(x, y) * a.smooth(-1, .5, h + .8); };
      a.land(K, 6.4, 5.6, hz, (x, y, z, s) => { const h = (y + .42) / .40, n = a.fbm(x * 6, y * 6, 4), m = a.fbm(x * 40, y * 40, 3); let c = a.mixc(a.hex('#5B5750'), a.hex('#7C756A'), n); if (h < .5) c = a.mixc(c, a.hex('#3E4A34'), a.smooth(.6, -.2, h) * .8); if (h > 3.05) c = a.mixc(c, a.hex(n > .5 ? '#8C8574' : '#6E7A4A'), a.smooth(3.05, 3.7, h)); return c.map(q => q * (.72 + .5 * m)); }, { nx: 240, at: [0, .3], bump: 1.6 });
      /* the whole shore as the tides have left it: in each quarter metre, the barnacles the model counts there */
      const bands = cmpBands(), big = a.many(K, 2600, a.barnacle(K, 1, 0, 1), { cast: false }), lit = a.many(K, 1600, a.barnacle(K, 0, 0, 1), { cast: false }), Q = turn(K, 0, .62); let nb = 0, nl = 0; bands.forEach((q, k) => { for (let c = 0; c < 4; c++) for (let i = 0; i < 100 && nb < 2600 && nl < 1600; i++) { const kind = i < q.big * 1 ? 1 : i < q.big + q.little ? 0 : -1; if (kind < 0) continue; const h = k * .25 + .25 * r(), x = (r() - .5) * H.W, y = H.y(h); const z = hz(x, y); if (kind) { big.at(nb, x, y, z - .006, .062 + .034 * r() * r(), Q); nb++; } else { lit.at(nl, x, y, z - .004, .040 + .014 * r(), Q); nl++; } } }); big.done(nb); lit.done(nl);
      const weed = a.many(K, 260, a.tuft(K, { n: 13, w: .09 }), { two: 1, cast: false }); for (let i = 0; i < 260; i++) { const x = (r() - .5) * 4.6, y = -.66 + .28 * r(), s = .05 + .06 * r(); weed.at(i, x, y, hz(x, y) - .01, [s * 1.7, s * 1.7, s * .8]); weed.tint(i, ['#6E6A2A', '#54602A', '#8A7A34'][i % 3]); } weed.done();
      /* the square on the rock, and its roof */
      const sq = K.group(), Rr = Math.atan2(.32, .40); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y], i, L2) => { const n = L2[(i + 1) % 4]; K.rod([x * .115, y * .115, .02], [n[0] * .115, n[1] * .115, .02], .006, 'gloss', { in: sq, m: { color: '#F2EDE0' } }); K.sphere(.011, 'steel', { in: sq, at: [x * .115, y * .115, .02], seg: 12 }); }); sq.rotation.x = Rr; const roof = K.group({ in: sq }); K.box([.29, .29, .012], 'plastic', { in: roof, at: [0, 0, .16], m: { color: '#3E5A70' } }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => K.rod([x * .125, y * .125, .01], [x * .125, y * .125, .16], .005, 'steel', { in: roof }));
      /* the sea: a level that comes and goes, with a white edge where it meets the rock */
      const sea = K.water(6.3, 1.9, { m: { color: '#2C6E86', opacity: .78 } }), face = K.box([6.3, .012, 1], 'liquid', { at: [0, -.72, 0], bevel: 0, order: 4, m: { color: '#2C7E96', opacity: .55 } }), foam = K.swarm(420, new T.SphereGeometry(1, 7, 5), 'matt', { cast: false, m: { color: '#F2F8FA', transparent: true, opacity: .8 } }), fx = [...Array(420)].map((_, i) => [(i / 420 - .5) * 6.2, r(), r()]);
      /* the patch, cut in two halves and enlarged: the student's half and one that is left alone, with the same start */
      const half = side => { const B = Object.assign({}, SLB, { at: [SLB.X[side], SLB.at[1], SLB.at[2]] });
      /* the patch, cut out and enlarged */
      const st = K.group({ at: [B.at[0], B.at[1], B.at[2]], rot: [B.tilt, 0, 0], scale: B.k }); K.box([B.s + .06, B.s + .06, .085], 'stone', { in: st, at: [0, 0, -.045], m: { color: '#A39C90' }, bevel: .02 }); K.box([B.s + .13, B.s + .13, .03], 'wood', { in: st, at: [0, 0, -.10] }); K.rod([B.at[0], B.at[1] + .12, .22], [B.at[0], B.at[1] + .12, -.6], .03, 'wood', {}); K.keep(st, 1.0, 1.0, .10);
      const spots = CSPOT.at, LP = CSPOT.LP, BP = CSPOT.BP, rot = CSPOT.rot, LB = a.many(K, 40, a.barnacle(K, 0), { in: st }), LD = a.many(K, 40, a.barnacle(K, 0, 1), { in: st }), BB = a.many(K, 60, a.barnacle(K, 1), { in: st }), BD = a.many(K, 60, a.barnacle(K, 1, 1), { in: st }), FT = a.feet(K, 100, { in: st });
      const near = LP.map(i => { let b = 0, bd = 9; BP.forEach((j, k) => { const d = Math.hypot(spots[i][0] - spots[j][0], spots[i][1] - spots[j][1]); if (d < bd) { bd = d; b = k; } }); return b; });
      const wet = K.box([B.s + .04, B.s + .04, .17], 'liquid', { in: st, at: [0, 0, .085], bevel: .01, order: 5, m: { color: '#6FC0D8', opacity: .20 } }), rf = K.group({ in: st, at: [0, 0, 0] }); K.box([1.0, .012, .42], 'plastic', { in: rf, at: [0, .50, .27], m: { color: '#3E5A70' } }); K.box([1.0, .44, .014], 'plastic', { in: rf, at: [0, .285, .48], cast: false, m: { color: '#6E9AB8', transparent: true, opacity: .38 } });
      const sn = [...Array(4)].map(() => { const q = body(K, a.snail(K), { in: st }); return q; }), cage = K.group({ in: st }); for (let i = 0; i <= 12; i++) { [[-.50 + i / 12, -.50, -.50 + i / 12, -.50], [-.50 + i / 12, .50, -.50 + i / 12, .50], [-.50, -.50 + i / 12, -.50, -.50 + i / 12], [.50, -.50 + i / 12, .50, -.50 + i / 12]].forEach(([x0, y0]) => K.rod([x0, y0, 0], [x0, y0, .13], .0035, 'steel', { in: cage })); } [[-.5, -.5, .5, -.5], [.5, -.5, .5, .5], [.5, .5, -.5, .5], [-.5, .5, -.5, -.5]].forEach(q => K.rod([q[0], q[1], .13], [q[2], q[3], .13], .005, 'steel', { in: cage }));
      const m1 = K.meter(side === 'L' ? 'YOURS, ALIVE' : 'LEFT ALONE', { at: [B.at[0], -1.44, -.02], w: .30, h: .17 }), zi = turn(K, 0);
      return (C, on, P2, h, t, gone) => {
         wet.visible = on; rf.visible = P2.shade; cage.visible = !P2.snails; let a1 = 0, d1 = 0, b1 = 0, b2 = 0, f = 0; const sl = .0190 * C.sizeLittle, sb = .0232 * C.sizeBig;
<<<<<<< HEAD
        LP.forEach((i, k) => { const how = C.little[k], c = spots[i]; if (!how) { LB.at(a1, c[0], c[1], 0, sl, turn(K, rot[i])); LB.tint(a1, '#FFDF9C'); a1++; if (on && f < 100) FT.at(f++, c[0], c[1], sl * .30, sl * 1.35, zi); } else { const w = near[k], j = BP[w], o = spots[j]; if (how === 'lifted') LD.at(d1, c[0], c[1], .008, sl, turn(K, rot[i], .7)); else if (how === 'crushed') LD.at(d1, c[0], c[1], 0, [sl * .72, sl * 1.05, sl * .7], turn(K, rot[i])); else if (how === 'over') LD.at(d1, c[0] + (o[0] - c[0]) * .22, c[1] + (o[1] - c[1]) * .22, -.004, sl * .9, turn(K, rot[i])); else LD.at(d1, c[0], c[1], 0, sl, turn(K, rot[i])); d1++; } }); LB.done(a1); LD.done(d1);
        BP.forEach((i, k) => { const c = spots[i]; if (gone && gone[k]) return; if (C.bigAlive[k]) { BB.at(b1, c[0], c[1], 0, sb, turn(K, rot[i])); BB.tint(b1, '#CFE2FF'); b1++; if (on && f < 100) FT.at(f++, c[0], c[1], sb * .34, sb * 1.25, zi); } else if (!P2.scraped) { BD.at(b2, c[0], c[1], 0, sb * .85, turn(K, rot[i])); b2++; } }); BB.done(b1); BD.done(b2); FT.done(f); FT.tick(t);
=======
        LP.forEach((i, k) => { const how = C.little[k], c = spots[i]; if (!how) { LB.at(a1, c[0], c[1], 0, sl, turn(K, rot[i])); a1++; if (on && f < 100) FT.at(f++, c[0], c[1], sl * .30, sl * 1.35, zi); } else { const w = near[k], j = BP[w], o = spots[j]; if (how === 'lifted') LD.at(d1, c[0], c[1], .008, sl, turn(K, rot[i], .7)); else if (how === 'crushed') LD.at(d1, c[0], c[1], 0, [sl * .72, sl * 1.05, sl * .7], turn(K, rot[i])); else if (how === 'over') LD.at(d1, c[0] + (o[0] - c[0]) * .22, c[1] + (o[1] - c[1]) * .22, -.004, sl * .9, turn(K, rot[i])); else LD.at(d1, c[0], c[1], 0, sl, turn(K, rot[i])); d1++; } }); LB.done(a1); LD.done(d1);
        BP.forEach((i, k) => { const c = spots[i]; if (gone && gone[k]) return; if (C.bigAlive[k]) { BB.at(b1, c[0], c[1], 0, sb, turn(K, rot[i])); b1++; if (on && f < 100) FT.at(f++, c[0], c[1], sb * .34, sb * 1.25, zi); } else if (!P2.scraped) { BD.at(b2, c[0], c[1], 0, sb * .85, turn(K, rot[i])); b2++; } }); BB.done(b1); BD.done(b2); FT.done(f); FT.tick(t);
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
        const live = P2.snails && h < 1.6; sn.forEach((m, i) => { m.visible = live; const w = t * .11 + i * 1.7, x = .34 * Math.sin(w * 1.1 + i * 2), yy = .34 * Math.cos(w * .8 + i); m.position.set(x, yy, .075); m.rotation.z = -w; m.scale.setScalar(.13); });
        m1.show(fmt(C.littles), 'of 40', '#FFDC9A');
      }; };
      K.box([1.75, .50, .03], 'wood', { at: [(SLB.X.L + SLB.X.R) / 2, -1.32, -.036] }); const hL = half('L'), hR = half('R');
      const tool = K.group(); K.box([.20, .012, .10], 'steel', { in: tool, at: [0, 0, .05], m: { color: '#C8D0D8' } }); K.box([.21, .022, .03], 'plastic', { in: tool, at: [0, 0, .11], m: { color: '#E0912A' } }); K.cyl(.018, .20, 'wood', { in: tool, at: [0, 0, .12], m: { color: '#A8703A' } });
      return s => {
        const q = s.v, t = s.ta || 0, P2 = s.p, h = P2.height, y = H.y(h); sq.position.set(H.x, y, H.z(h) + .03); roof.visible = P2.shade;
        const lev = q.tide; const zl = H.z(lev) - .05 + .008 * Math.sin(t * 1.4), z0 = -.42; sea.position.set(0, .23, zl); sea.step && sea.step(t); face.scale.z = Math.max(.01, zl - z0); face.position.z = (zl + z0) / 2; fx.forEach((f, i) => { const yy = H.y(lev) - .06 + .05 * Math.sin(f[0] * 3 + t * .8) * f[1], z = hz(f[0], yy); foam.at(i, f[0], yy, Math.max(z, H.z(lev) - .05) + .004, .008 + .016 * f[2]); }); foam.done();
        hL(q.c, q.under, P2, h, t, s.sweep ? s.sweep.gone : null); hR(q.u, q.under, { shade: false, snails: false, scraped: false }, h, t, null);
        const w = s.sweep && s.sweep.on ? s.sweep.at : [-.60, .10], tp = slabAt(w[0], w[1], .02); tool.position.set(tp[0], tp[1], tp[2]); tool.rotation.set(SLB.tilt, 0, s.sweep && s.sweep.on ? .2 : 1.45);
      };
    }, { radius: 2.4, focus: [0, 0, .2], light: [-.5, -.7, 1], frame: [[-1.40, -1.50, -.05], [1.55, 1.0, .95]], frameN: [[-.86, -1.52, -.05], [1.44, .9, .95]], view: { theta: -Math.PI / 2, phi: .46 } });
    G.draw(g, S, sc, { bg: '#A9C4D6' });
    const N = nar(g), L = [], at = [H.x, H.y(p.height), H.z(p.height) + .06], sw = S.sweep && S.sweep.on ? S.sweep.at : null, sb = sw ? slabAt(sw[0], sw[1], .20) : slabAt(-.60, .10, .22), so = slabAt(-.36, .52, .48); if (!sw) G.handle(g, S, at, 'patch', { r: N ? 12 : 15 }); G.handle(g, S, sb, 'scrape', { r: N ? 12 : 13 }); if (!sw) G.handle(g, S, so, 'roof', { r: N ? 11 : 13 });
    L.push({ at, text: fmt(p.height, 1) + (N ? ' m up' : ' m up the shore'), sub: N ? '' : 'white square: this patch', side: 'l', r: 9, key: 1 }); if (!sw) L.push({ at: sb, text: p.scraped ? 'scraped clean' : N ? 'scraper' : 'scraper', sub: N ? '' : p.scraped ? 'tap: let them settle' : 'sweep it over your half', side: 'l', r: 10, key: 1, colour: '#FFE08A' }, { at: so, text: p.shade ? 'roof on' : 'no roof', sub: N ? '' : p.shade ? 'tap to take it off' : 'tap to shade your half', side: 't', r: 7 });
<<<<<<< HEAD
    ['L', 'R'].forEach(k => { const c = k === 'L' ? v.c : v.u; L.push({ at: [SLB.X[k] + (k === 'L' ? .1 : .2), SLB.at[1] + .30, SLB.at[2] + .36], text: (k === 'L' ? 'your half' : 'left alone') + (v.t > .01 ? ': ' + c.littles + ' alive' : ''), sub: N ? '' : v.t > .01 ? c.bigs + ' big ones, bluish' : '40 little (yellowish), 60 big (bluish), all young', side: 't', r: 4, key: 1 }); });
=======
    ['L', 'R'].forEach(k => { const c = k === 'L' ? v.c : v.u; L.push({ at: [SLB.X[k] + (k === 'L' ? .1 : .2), SLB.at[1] + .30, SLB.at[2] + .36], text: (k === 'L' ? 'your half' : 'left alone') + (v.t > .01 ? ': ' + c.littles + ' alive' : ''), sub: N ? '' : c.bigs + ' big ones', side: 't', r: 4, key: 1 }); });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (S.note && S.ta - S.note.t < 3.2 && !(S.ta > .3 && !S.note.t)) L.push({ at: S.note.at, text: S.note.text, side: 'b', colour: '#FFE08A', key: 1 });
    if (!N) L.push({ at: [-1.20, H.y(2.75), H.z(2.75) + .03], text: 'here only little ones', side: 't' }, { at: [-1.20, H.y(1.1), H.z(1.1) + .03], text: 'here mostly big ones', side: 'l' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 2 · three guests on a pine ---------------- */
  const PIN = { X: [-.74, .74], h: 1.42, gz: 0, sp: [-.52, 0, .52], sy: -.98 };
  /* the three signs, and the two places on the right twin where they can hang */
  const SIGNS = [{ k: '+', t: 'GAINS' }, { k: '-', t: 'LOSES' }, { k: '0', t: 'NO CHANGE' }], NAMES = { lichen: 'one gains, one unchanged: commensalism', mistletoe: 'one gains, one loses: parasitism', fungus: 'both gain: mutualism' };
<<<<<<< HEAD
  const signHome = i => [0, -.55, 1.18 - i * .36], signAt = k => ({ lichen: { guest: [.70, -.36, .34], tree: [.74, -.30, 1.02] }, mistletoe: { guest: [.86, -.32, 1.12], tree: [.72, -.34, .40] }, fungus: { guest: [.62, -.53, -.32], tree: [.74, -.30, .90] } })[k];
=======
  const signHome = (i, N) => [(i - 1) * (N ? .72 : .50), PIN.sy, N ? -.25 : .10], signAt = k => ({ lichen: { guest: [.70, -.36, .34], tree: [.74, -.30, 1.02] }, mistletoe: { guest: [.86, -.32, 1.12], tree: [.72, -.34, .40] }, fungus: { guest: [.62, -.53, -.32], tree: [.74, -.30, .90] } })[k];
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  const chip = (g, name, x, y, N) => { const r = N ? 12 : 14, c = g.ctx; c.save(); c.font = '700 ' + (N ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; const w = c.measureText(name).width + 18; c.fillStyle = '#F6E7C4'; c.strokeStyle = '#5B4024'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - w / 2, y + r + 3, w, 20, 4); c.fill(); c.stroke(); c.fillStyle = '#2B2118'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y + r + 13.5); c.restore(); };
  const GUEST = [{ k: 'lichen', name: 'wolf lichen' }, { k: 'mistletoe', name: 'dwarf mistletoe' }, { k: 'fungus', name: 'root fungus' }];
  function drawSymbiosis(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, P = PIN;
    const sc = G.scene(S, 'sym', K => {
      const T = K.T, r = a.rng(8); K.sky({ elevation: 44, azimuth: 225, clouds: .25, r: 60 });
      const hz = (x, y) => .03 * (a.fbm(x * 3, y * 3, 3) - .5) + .22 * a.smooth(1.2, 4.6, y) * a.fbm(x * .8 + 2, y * .8, 3);
      a.land(K, 7, 4.4, hz, (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 34, y * 34, 3); let c = a.mixc(a.hex('#8A6E48'), a.hex('#B49A6A'), n); if (a.fbm(x * 2 + 8, y * 2, 3) > .56) c = a.mixc(c, a.hex('#6E7A44'), .6); return c.map(q => q * (.72 + .5 * m)); }, { nx: 200, at: [0, 1.70], skirt: -.62, bump: 1.5 });
      const back = a.many(K, 60, a.pine(K)); for (let i = 0; i < 60; i++) { const x = (r() - .5) * 6.6, y = 1.1 + 2.6 * r(), s = .9 + .9 * r(); back.at(i, x, y, hz(x, y) - .02, [s, s, s], turn(K, r() * TAU)); back.tint(i, ['#D4DEC8', '#FFFFFF', '#C4D2BC'][i % 3]); } back.done();
      const rock = a.many(K, 26, a.cushion(K, 1), { m: { map: K.tex.stone(), roughness: 1 } }); for (let i = 0; i < 26; i++) { const x = (r() - .5) * 5.4, y = .35 + 2.6 * r(), s = .10 + .20 * r(); rock.at(i, x, y, hz(x, y), [s, s, s * .7], turn(K, r() * TAU)); rock.tint(i, '#B8B2A6'); } rock.done();
      /* the cut face of the soil, with a stone or two, just behind the student's side */
      K.box([6.9, .03, 1.5], 'soil', { at: [0, -.505, -.765], bevel: 0 }); 
      const mk = (x, side) => {
        const o = { g: K.group({ at: [x, 0, 0] }) }; o.tree = body(K, a.pine(K), { in: o.g, at: [0, -.30, 0] });
        o.trunk = K.lathe([[.060, -.02], [.042, .05], [.034, .30], [.026, .60]], 'wood', { in: o.g, at: [0, -.30, 0], m: { color: '#9A6846', roughness: .95 } });
        /* roots in the cut face */
        const R = [], go = (q, d, l, w, k) => { const e = [q[0] + d[0] * l, q[2] + d[1] * l]; if (e[1] < -.58 || e[1] > -.03) return; const b = [e[0], q[1], e[1]]; R.push([q, b, w]); if (k > 0) for (let i = 0; i < 2; i++) { const an = Math.atan2(d[1], d[0]) + (r() - .5) * 1.3; go(b, [Math.cos(an), Math.sin(an)], l * .80, w * .66, k - 1); } }; for (let i = 0; i < 6; i++) { const an = -.25 - i / 5 * (Math.PI - .5); go([0, -.523, -.02], [Math.cos(an), Math.sin(an)], .155, .017, 4); }
        o.roots = K.swarm(R.length, new T.CylinderGeometry(.75, 1, 1, 6).rotateX(Math.PI / 2).translate(0, 0, .5), 'matt', { in: o.g, m: { color: '#C99A6A', roughness: .9 } }); const Q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), V = new T.Vector3(); o.R = R; o.put = u => { R.forEach((q, i) => { V.set(q[1][0] - q[0][0], 0, q[1][2] - q[0][2]); const l = V.length(); Q.setFromUnitVectors(Z, V.normalize()); o.roots.at(i, q[0][0], q[0][1], q[0][2], [q[2] * u, q[2] * u, l * 1.05], Q); }); o.roots.done(); };
        o.th = a.threads(K, { box: [1.30, .02, .52], at: [0, -.525], seeds: 34, n: 2600, len: .022, w: .0010, in: o.g, z: -.04, seed: 3 + side, lit: .95, flat: 1 });
        o.li = [...Array(11)].map((_, i) => { const an = -1.57 + (r() - .5) * 2.2, z = .10 + i * .10, m = body(K, a.lichen(K), { in: o.g, at: [Math.cos(an) * .028, -.30 + Math.sin(an) * .034, z], rot: [1.25, 0, an + 1.57] }); m.scale.setScalar(.13 + .05 * r()); return m; });
        o.mi = [...Array(24)].map((_, i) => { const an = i * 2.4, z = .50 + (i % 6) * .13, R0 = .19 * (1 - z / 2.0), m = body(K, a.mistletoe(K), { in: o.g, at: [Math.cos(an) * R0, -.30 + Math.sin(an) * R0, z] }); m.scale.setScalar(.17 + .05 * r()); m.k = i; return m; });
        o.tape = K.torus ? null : null; o.ring = K.lathe([[.0, 0], [1, 0], [1, .022], [0, .022]], 'paper', { in: o.g, at: [0, -.30, .22], m: { color: '#F6D94C' } }); return o;
      };
      const tr = P.X.map((x, i) => mk(x, i));
      /* three guests, enlarged, each on its stump */
      const spec = P.sp.map((x, i) => { const s = K.group({ at: [x, P.sy, -.40] }); K.cyl(.15, .18, 'wood', { in: s, at: [0, 0, -.18], m: { color: '#A87C50' } }); K.cyl(.135, .004, 'wood', { in: s, at: [0, 0, .001], m: { color: '#D8B684' } }); if (i === 0) body(K, a.lichen(K), { in: s, at: [0, 0, .01] }).scale.setScalar(.34); if (i === 1) { K.rod([-.11, 0, .03], [.11, 0, .05], .020, 'wood', { in: s, m: { color: '#8A5A3A' } }); body(K, a.mistletoe(K), { in: s, at: [0, 0, .05] }).scale.setScalar(.32); } if (i === 2) { K.tube([[-.11, 0, .10], [-.03, 0, .06], [.05, 0, .09], [.11, 0, .04]], .018, 'matt', { in: s, m: { color: '#C99A6A' } }); K.tube([[-.03, 0, .06], [-.01, 0, .12], [.03, 0, .17]], .010, 'matt', { in: s, m: { color: '#C99A6A' } }); a.threads(K, { box: [.26, .10, .16], at: [0, -.01], seeds: 16, n: 900, len: .018, w: .0013, in: s, z: .18, seed: 5, lit: .95 }).grow(1); } plate(K, .27, .046, [0, -.152, -.09], GUEST[i].name.toUpperCase(), { in: s, bg: '#2B2118', ink: '#F6E7C4' }); return s; });
      const cyc = K.meter('YEAR', { at: [0, P.sy + .30, -.585], w: .24, h: .14 }), ta = P.X.map((x, i) => K.meter(i ? 'GUEST KEPT' : 'GUEST LIFTED OFF', { at: [i ? 1.02 : -1.02, -.92, -.585], w: .44, h: .25 })); K.box([4.2, 1.1, .03], 'wood', { at: [0, -1.06, -.60], m: { color: '#7C5D3E' } });
      return s => {
        const q = s.v, G0 = s.p.guest, off = q.off; tr.forEach((o, i) => { const cm = i ? q.right : q.left, hh = P.h * (.62 + .38 * clamp((cm - 8) / 10, 0, 1)), w = cm / 8, keep = i ? 1 : 1 - off; o.tree.scale.set(hh * (.80 + .10 * w), hh * (.80 + .10 * w), hh); o.trunk.scale.set(w * .92, w * .92, hh); o.put(.75 + .35 * w); const c = q.tone[i]; o.tree.material.color.set(c > .97 ? '#FFFFFF' : c > .6 ? '#EFE7A8' : '#D9C47A');
          const lt = G0 === 'lichen' ? keep : 0, mt = G0 === 'mistletoe' ? keep : 0, fg = G0 === 'fungus' ? keep : 1; o.li.forEach((m, k) => { m.visible = lt > .02; const z = .10 + k * .10; m.position.z = z * hh / P.h * 1.2; const R0 = .034 * w * .92 * (1 - .3 * z); m.position.x = R0 * Math.sin(k * 1.9) * .8; m.position.y = -.30 - R0 * .85 - (1 - keep) * .25; }); o.mi.forEach(m => { m.visible = mt > .02 && m.k < s.p.load * 4; }); o.th.visible = fg > .02; o.th.grow(fg);
          o.ring.scale.set(.040 * w, .040 * w, 1); ta[i].show(fmt(Math.PI * cm, 1), 'cm round', i ? '#A9D8FF' : '#FFDC9A'); });
        cyc.show(fmt(q.t, 0), 'of 10', '#BFE0F2');
      };
    }, { radius: 2.2, focus: [0, 0, .3], light: [-.5, -.75, .95], frame: [[-1.42, -1.1, -.62], [1.42, .1, 1.62]], frameN: [[-1.16, -1.1, -.62], [1.16, .1, 1.62]], view: { theta: -Math.PI / 2, phi: .16 } });
    G.draw(g, S, sc, { bg: '#A9CBE2' });
    const N = nar(g), L = [], gi = GUEST.findIndex(q => q.k === p.guest); const signing = N && v.done && !(S.signs && S.signs.guest && S.signs.tree); if (!signing) P.sp.forEach((x, i) => G.handle(g, S, [x, P.sy, -.25], 'g' + i, { r: N ? 13 : 17 }));
<<<<<<< HEAD
    const say = { '+': 'gains', '-': 'loses', 0: 'has no change we can measure' };
    if (N && !signing) P.sp.forEach((x, i) => L.push({ at: [x, P.sy, -.33], text: GUEST[i].name, side: 't', r: 8 }));
    L.push({ at: [P.X[0], -.32, 1.05], text: N ? 'guest off' : 'left twin', sub: N ? '' : v.t < .02 ? 'about to lose its ' + GUEST[gi].name : GUEST[gi].name + ' lifted off', side: 'l', colour: '#FFDC9A' }, ...(v.done ? [] : [{ at: [P.X[1], -.32, 1.05], text: N ? 'guest kept' : 'right twin', sub: N ? '' : 'keeps its ' + GUEST[gi].name, side: 'r', colour: '#A9D8FF' }]));
    const hs = S.signs || {}, tg = signAt(p.guest); if (v.done) ['guest', 'tree'].forEach(k => L.push({ at: tg[k], text: hs[k] ? (k === 'guest' ? 'the guest ' : 'the tree ') + say[hs[k]] : k === 'guest' ? 'the guest: ?' : 'the tree: ?', sub: N ? '' : hs.guest && hs.tree && k === 'tree' ? NAMES[p.guest] : hs[k] ? '' : 'hang a sign here', side: 'r', r: 10, key: 1, colour: hs[k] === '-' ? '#FF9E8E' : hs[k] === '+' ? '#9BE87A' : hs[k] ? '#E7EDFB' : '#FFE08A' }));
    if (v.done && !(hs.guest && hs.tree)) SIGNS.forEach((q, i) => { const c = S.carry && S.carry.k === q.k ? S.carry : null, at = signHome(i), w = c || G.at(S, at); chip(g, q.t, w.x, w.y, N); if (!c) G.handle(g, S, at, 'sign' + i, { r: N ? 12 : 14 }); });
=======
    const say = { '+': 'gains', '-': 'loses', 0: 'no change we can measure' };
    if (N && !signing) P.sp.forEach((x, i) => L.push({ at: [x, P.sy, -.33], text: GUEST[i].name, side: 't', r: 8 }));
    L.push({ at: [P.X[0], -.32, 1.05], text: N ? 'guest off' : 'left twin', sub: N ? '' : v.t < .02 ? 'about to lose its ' + GUEST[gi].name : GUEST[gi].name + ' lifted off', side: 'l', colour: '#FFDC9A' }, { at: [P.X[1], -.32, 1.05], text: N ? 'guest kept' : 'right twin', sub: N ? '' : 'keeps its ' + GUEST[gi].name, side: 'r', colour: '#A9D8FF' });
    const hs = S.signs || {}, tg = signAt(p.guest); if (v.done) ['guest', 'tree'].forEach(k => L.push({ at: tg[k], text: hs[k] ? (k === 'guest' ? 'the guest ' : 'the tree ') + say[hs[k]] : k === 'guest' ? 'the guest: ?' : 'the tree: ?', sub: N ? '' : hs.guest && hs.tree && k === 'tree' ? NAMES[p.guest] : hs[k] ? '' : 'hang a sign here', side: 'l', r: 10, key: 1, colour: hs[k] === '-' ? '#FF9E8E' : hs[k] === '+' ? '#9BE87A' : hs[k] ? '#E7EDFB' : '#FFE08A' }));
    if (v.done && !(hs.guest && hs.tree)) SIGNS.forEach((q, i) => { const c = S.carry && S.carry.k === q.k ? S.carry : null, at = signHome(i, N), w = c || G.at(S, at); chip(g, q.t, w.x, w.y, N); if (!c) G.handle(g, S, at, 'sign' + i, { r: N ? 12 : 14 }); });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (S.slip) L.push({ at: S.slip.at, text: S.slip.text, side: 't', colour: '#FF9E8E', key: 1 });
    if (!v.done && !N && p.guest === 'fungus') L.push({ at: [P.X[1] + .30, -.53, -.30], text: 'white threads on the roots', side: 'r' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 3 · one deal, two worlds ---------------- */
  const TWO = { X: [-.92, .92], hero: [[-.92, -.62, 0], [.92, -.62, 0]], tagY: -1.36 };
  const TAG = [{ k: 'host', name: 'HOST' }, { k: 'guard', name: 'GUARD' }, { k: 'enemy', name: 'ENEMY' }, { k: 'pay', name: 'PAY' }];
  const HOOK = { host: [[-1.13, -.66, .96], [1.18, -.66, .60]], guard: [[-.72, -.70, .80], [.72, -.90, .60]], enemy: [[-1.36, -.80, .34], [1.40, -.92, .30]], pay: [[-.62, -.72, .42], [.86, -.95, .22]] };
  const hosts = side => [...Array(45)].map((_, i) => { const c = i % 9, w = Math.floor(i / 9); return [TWO.X[side] + (c - 4) * .175 + (w % 2 ? .05 : -.03), .02 + w * .24, 0]; });
  function drawPattern(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, W = TWO;
    const sd0 = p.side === 'tree' ? 0 : 1, sc = G.scene(S, 'pat' + (nar(g) ? p.side : ''), K => {
      const T = K.T, r = a.rng(9); a.bokeh(K, '#5E7482', '#26343E', '#A9C0C8');
      const land = side => { const x0 = W.X[side], hz = (x, y) => .025 * (a.fbm(x * 5 + side * 9, y * 5, 3) - .5); K.group; a.land(K, 1.72, 2.55, (x, y) => hz(x, y), side ? (x, y, z, s) => { const n = a.fbm(x * 7, y * 7, 4), m = a.fbm(x * 40, y * 40, 3); return a.mixc(a.hex('#C9C2A8'), a.hex(n > .55 ? '#8E7A86' : '#D8D2BC'), n).map(q => q * (.7 + .5 * m)); } : (x, y, z, s) => { const n = a.fbm(x * 7, y * 7, 4), m = a.fbm(x * 40, y * 40, 3); return a.mixc(a.hex('#B08A54'), a.hex('#CDB27A'), n).map(q => q * (.7 + .5 * m)); }, { nx: 120, at: [x0, .20], skirt: -.14, bump: 1.3 }); return hz; }, hz = [land(0), land(1)];
      /* the sea over the right half: blue walls and a lit surface */
      K.box([1.72, 2.55, 1.42], 'liquid', { at: [W.X[1], .20, .71], bevel: 0, order: 6, m: { color: '#2F9FC8', opacity: .16 } }); K.box([1.70, .02, 1.42], 'glow', { at: [W.X[1], 1.46, .71], bevel: 0, cast: false, m: { color: '#1F6E96' } }); K.box([1.70, .02, 1.42], 'glow', { at: [W.X[0], 1.46, .71], bevel: 0, cast: false, m: { color: '#C9D8C0' } });
      const HP = [hosts(0), hosts(1)], twig = a.many(K, 45, a.acaciaTwig(K)), leaf = a.many(K, 45 * 9, a.featherLeaf(K), { two: 1 }), cor = a.many(K, 45, a.cauli(K)), tw = HP[0].map(() => [r() * TAU, .85 + .3 * r()]), LQ = [...Array(9)].map((_, k) => turn(K, k * 2.4, 0, -.35)); HP[0].forEach((q, i) => twig.at(i, q[0], q[1], hz[0](q[0], q[1]), .33 * tw[i][1], turn(K, tw[i][0]))); twig.done(); HP[1].forEach((q, i) => cor.at(i, q[0], q[1], hz[1](q[0], q[1]) - .01, .165 * tw[i][1], turn(K, tw[i][0]))); cor.done();
      /* the guards that can be counted: a dot of ants or crabs at every guarded host */
      const ants = a.many(K, 45 * 3, a.ant(K), { cast: false }), crabs = a.many(K, 45, a.crab(K), { cast: false, m: { color: '#FFC9A0' } }), bugs = a.many(K, 45, a.beetle(K)), stars = a.many(K, 12, a.thornstar(K));
      /* one of each up close */
      const h0 = W.hero[0], h1 = W.hero[1], ht = body(K, a.acaciaTwig(K), { at: h0 }), hl = a.many(K, 15, a.featherLeaf(K), { two: 1 }), hc = body(K, a.cauli(K), { at: [h1[0], h1[1], -.02] }); ht.scale.setScalar(1.12); hc.scale.setScalar(.92); const ha = a.many(K, 26, a.ant(K)), hcr = [0, 1].map(() => body(K, a.crab(K))), hb = body(K, a.beetle(K)), hs = body(K, a.thornstar(K)); hs.scale.setScalar(.66); hb.scale.setScalar(.24); hcr.forEach(c => { c.scale.setScalar(.36); c.material.color.set('#FFC9A0'); });
      const fish = a.shoal(K, a.fish(K, 'garibaldi'), 26, {}), fs = [...Array(26)].map(() => [r(), r(), r(), r()]);
      const bench = K.box([3.5, .30, .05], 'wood', { at: [0, W.tagY, -.165], m: { color: '#7C5D3E' } }); void bench;
      const seg = (i, u) => { const z = .06 + .90 * u; return [Math.cos(i * 2.4 + u * 9) * .026 / (1 + u), Math.sin(i * 2.4 + u * 9) * .026 / (1 + u), z]; };
      const nets = [0, 1].map(sd => { const q = K.group(), c = [...Array(24)].map((_, i) => [.13 * Math.cos(i / 24 * TAU), .13 * Math.sin(i / 24 * TAU), 0]); K.tube(c, .007, 'wood', { in: q, closed: true, seg: 6, steps: 60, m: { color: '#8A6844' } }); for (let i = -4; i <= 4; i++) { const u = i * .028, l = Math.sqrt(.0169 - u * u); K.rod([-l, u, -.02], [l, u, -.02], .0018, 'plastic', { in: q, m: { color: '#F4F8FA' } }); K.rod([u, -l, -.02], [u, l, -.02], .0018, 'plastic', { in: q, m: { color: '#F4F8FA' } }); } K.rod([.09, -.09, 0], [.27, -.27, .10], .010, 'wood', { in: q, m: { color: '#8A6844' } }); return q; });
      return s => {
        nets.forEach((n, sd) => { const w = s.net && s.net.sd === sd ? s.net.at : netAt(sd); n.visible = !nar(g) || sd === sd0; n.position.set(w[0], w[1], w[2]); });
        const q = s.v, t = s.ta || 0; [0, 1].forEach(side => { const R = q.sides[side]; if (!side) { let n = 0, m = 0, b = 0; R.hosts.forEach((h, i) => { const c = HP[0][i], z = hz[0](c[0], c[1]), left = h.hit ? 1 : 9, sc0 = .33 * tw[i][1]; for (let k = 0; k < left; k++) { const Q = turn(K, k * 2.4 + tw[i][0], 0, -.35); leaf.at(n, c[0], c[1], z + sc0 * (.20 + .085 * k), sc0 * .48, Q); leaf.tint(n, ['#FFFFFF', '#E2F0C8'][k % 2]); n++; } if (h.guard) for (let k = 0; k < 3; k++) { const w = t * .5 + k * 2 + i, z1 = .5 + .42 * Math.sin(w); ants.at(m++, c[0] + .014 * Math.cos(w * 3), c[1] - .014, z + sc0 * z1, .036, turn(K, 0, 0, -1.4)); } if (h.when != null && q.enemy && q.u > h.when - .05) { const near = clamp((q.u - h.when + .05) / .05, 0, 1); bugs.at(b++, c[0] + .05 + .10 * (1 - near), c[1] - .04, z + (h.hit ? sc0 * .55 : 0), .055, turn(K, Math.PI, 0, h.hit ? -.9 : 0)); } }); leaf.done(n); ants.done(m); bugs.done(b); }
          else { let m = 0, b = 0; R.hosts.forEach((h, i) => { const c = HP[1][i]; cor.tint(i, h.hit ? '#FFFFFF' : '#E89AA4'); if (h.hit) cor.at(i, c[0], c[1], hz[1](c[0], c[1]) - .01, .150 * tw[i][1], turn(K, tw[i][0])); else cor.at(i, c[0], c[1], hz[1](c[0], c[1]) - .01, .165 * tw[i][1], turn(K, tw[i][0])); if (h.guard) crabs.at(m++, c[0] + .02 * Math.sin(t + i), c[1] - .085, .095, .095, turn(K, t * .3 + i)); if (h.hit && b < 12 && q.u - h.when < .16) { stars.at(b++, c[0] + .02, c[1] - .02, .115, .135, turn(K, t * .2, .25)); } }); cor.done(); cor.material.emissiveIntensity = 0; crabs.done(m); stars.done(b); } });
        const g0 = q.heroGuard, ap = q.heroNear, bite = q.heroBite; for (let i = 0; i < 15; i++) { const gone = bite > i / 15 && i < 13; hl.at(i, h0[0], h0[1], .16 + i * .062, gone ? 0 : .37, turn(K, i * 2.4, 0, -.30)); } hl.done(); const nA = g0 ? 26 : 0, bz = .40; for (let i = 0; i < nA; i++) { const rush = q.enemy ? ap : 0, u0 = .5 + .5 * Math.sin(t * .35 * (1 + (i % 5) * .2) + i * 1.7), u = u0 + (bz + .10 * Math.sin(i * 3) - u0) * rush * .85, c = seg(i, u), w = 1.10; ha.at(i, h0[0] + c[0] * w - .012, h0[1] + c[1] * w - .030, c[2] * w, .095, turn(K, 0, 0, Math.sin(t * .35 + i) > 0 ? -1.5 : 1.5)); } ha.done(nA);
        const away = q.enemy && g0 ? clamp((ap - .75) / .25, 0, 1) : 0, bx = q.enemy ? .62 - .56 * ap + .46 * away : 9; hb.position.set(h0[0] - bx + (away ? .02 * Math.sin(t * 20) : 0), h0[1] - .10, q.enemy && !g0 && ap > .9 ? .42 : .0 + .36 * ap * (1 - away)); hb.rotation.set(0, away ? .4 : -.5 * ap, 0);
        const sx = q.enemy ? .92 - .52 * ap + .24 * away : 9; hs.position.set(h1[0] + sx - (q.enemy && !g0 && ap > .9 ? .32 : 0), h1[1] - .12, q.enemy && !g0 && ap > .9 ? .44 : .02); hs.rotation.set(0, q.enemy && !g0 && ap > .9 ? .3 : away ? .18 * Math.sin(t * 14) : 0, t * .1); hc.material.color.set(bite > .5 ? '#FFFFFF' : '#F0A0AC'); hc.material.emissive && hc.material.emissive.set(bite > .5 ? '#9A9488' : '#000000'); hcr.forEach((c, i) => { c.visible = g0; const w = i ? 1.9 : -.5, rush = q.enemy ? ap : 0; c.position.set(h1[0] + .16 * Math.sin(t * .4 + w) * (1 - rush) + rush * (.40 + i * .03), h1[1] - .46 + i * .12 * rush, .40 - .14 * rush + i * .05); c.rotation.set(.25, 0, rush > .5 ? -.4 : Math.sin(t * .5 + i)); });
        fs.forEach((f, i) => { const w = t * (.10 + .08 * f[3]) + f[0] * TAU, x = W.X[1] + .72 * Math.cos(w), y = .5 + .75 * Math.sin(w * .8 + f[1] * 3); fish.put(i, x, y, .55 + .65 * f[2] + .03 * Math.sin(t + i), Math.atan2(.6 * Math.cos(w * .8 + f[1] * 3), -.72 * Math.sin(w)), .10 + .03 * f[1]); }); fish.done(26); fish.tick(t);
      };
<<<<<<< HEAD
    }, { radius: 2.3, focus: [0, 0, .4], light: [-.4, -.8, 1], frame: [[-1.72, -1.42, -.16], [1.72, 1.3, 1.15]], frameN: [[W.X[sd0] - .90, -1.72, -.16], [W.X[sd0] + .90, 1.0, 1.10]], view: { theta: -Math.PI / 2, phi: .40 } });
=======
    }, { radius: 2.3, focus: [0, 0, .4], light: [-.4, -.8, 1], frame: [[-1.72, -1.42, -.16], [1.72, 1.3, 1.15]], frameN: [[W.X[sd0] - .90, -1.42, -.16], [W.X[sd0] + .90, 1.0, 1.10]], view: { theta: -Math.PI / 2, phi: .40 } });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    G.draw(g, S, sc, { bg: '#8FA8B4' });
    const N = S.nar = nar(g), L = [], show = sd => !N || sd === sd0; TAG.forEach((tg, i) => { const hung = S.hung && S.hung[tg.k]; if (hung) { [0, 1].filter(show).forEach(sd => L.push({ at: HOOK[tg.k][sd], text: N ? tg.name.toLowerCase() : tg.name.toLowerCase() + ': ' + TAGSAY[sd][tg.k], side: { host: 't', guard: sd ? 'l' : 'r', enemy: sd ? 'r' : 'l', pay: sd ? 'b' : 'r' }[tg.k], colour: '#FFE08A' })); } });
    [0, 1].filter(show).forEach(sd => { const n = S.net && S.net.sd === sd ? S.net.at : null, w = n || netAt(sd), k = 45 - v.sides[sd].guarded; if (v.done && N) return; G.handle(g, S, w, 'net' + sd, { r: N ? 13 : 14 }); if (!n) L.push({ at: w, text: k ? k + (sd ? ' without crabs' : ' without ants') : sd ? 'net for crabs' : 'net for ants', sub: N ? '' : k ? 'tap: put them back' : sd ? 'sweep it over the corals' : 'sweep it over the trees', side: sd ? 'l' : 'r', r: 12, key: 1, colour: '#FFE08A' }); });
    const wait = v.done ? TAG.filter(t => !(S.hung && S.hung[t.k])) : []; wait.forEach((tg, i) => { const c = S.carry && S.carry.k === tg.k ? [S.carry.x, S.carry.y] : null, w = tagPlace(S, tg.k), x = c ? c[0] : w.x, y = c ? c[1] : w.y, r = N ? 12 : 14, x2 = g.ctx; x2.save(); x2.font = '700 ' + (N ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; const tw = x2.measureText(tg.name).width + 18; x2.fillStyle = '#F6E7C4'; x2.strokeStyle = '#5B4024'; x2.lineWidth = 1.5; x2.beginPath(); x2.roundRect(x - tw / 2, y + r + 3, tw, 20, 4); x2.fill(); x2.stroke(); x2.fillStyle = '#2B2118'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(tg.name, x, y + r + 13.5); x2.restore(); if (!c) G.handle(g, S, w.at, 'tag' + tg.k, { r }); void i; });
    if (show(0)) L.push({ at: [W.X[0] - .62, .98, .30], text: N ? 'trees eaten: ' + v.sides[0].hit : 'thorn trees, Mexico', sub: N ? '' : v.sides[0].hit + ' of 45 eaten by insects', side: 't', colour: p.side === 'tree' ? '#FFFFFF' : '#C9D4EA' }); if (show(1)) L.push({ at: [W.X[1] + .62, .98, .16], text: N ? 'corals bitten: ' + v.sides[1].hit : 'corals, off Tahiti', sub: N ? '' : v.sides[1].hit + ' of 45 attacked by sea stars', side: 't', colour: p.side === 'coral' ? '#FFFFFF' : '#C9D4EA' });
    if (S.slip) L.push({ at: S.slip.at, text: S.slip.text, side: 't', colour: '#FF9E8E' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  /* where the nets lie ready, and the hosts, to be swept by hand */
  const netAt = sd => [TWO.X[sd] + (sd ? -.52 : .52), -.42, .22];
  const patS = (S, side) => { const q = patP(S.p, side), m = S.mask; return m && m.side === q.side && Math.round(45 * S.p.guards) === 45 - Object.keys(m.bare).length && Object.keys(m.bare).length ? Object.assign(q, { mask: m.bare }) : q; };
  const TAGSAY = [{ host: 'the thorn tree', guard: 'ants', enemy: 'leaf-eating beetle', pay: 'hollow thorns and nectar' }, { host: 'the coral', guard: 'small crabs', enemy: 'thorny sea star', pay: 'shelter and slime to eat' }];
  const tagPlace = (S, k) => { const i = TAG.findIndex(t => t.k === k), n = S.nar, at = [(n ? TWO.X[S.p.side === 'tree' ? 0 : 1] : .42) + (i - 1.5) * (n ? .42 : .50), TWO.tagY, -.02], q = G3().at(S, at); return { at, x: q.x, y: q.y }; };

  /* ---------------- 4 · the tree that sheltered a cactus ---------------- */
  const DES = { u: .175, main: [.18, -.10], lone: [-1.18, .25], bar: [-1.15, -1.12, 1.15] };
  function drawShift(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, E = DES;
    const sc = G.scene(S, 'shi', K => {
      const T = K.T, r = a.rng(5); K.sky({ elevation: 38, azimuth: 230, clouds: .22, haze: .5, r: 60 });
      const hz = (x, y) => .03 * (a.fbm(x * 2.4, y * 2.4, 3) - .5) + .9 * a.smooth(3.2, 6.2, y) * a.fbm(x * .7 + 5, y * .7, 4);
      a.land(K, 12, 9.6, hz, (x, y, z, s) => { const n = a.fbm(x * 3, y * 3, 4), m = a.fbm(x * 30, y * 30, 3); let c = a.mixc(a.hex('#B98A5E'), a.hex('#D9B284'), n); if (s > .1) c = a.mixc(c, a.hex('#8A6248'), a.smooth(.1, .4, s)); return c.map(q => q * (.74 + .46 * m)); }, { nx: 240, at: [0, 1.9], bump: 1.5 });
      const far = [0, 1, 2].map(k => a.many(K, 13, a.saguaro(K, k))); far.forEach((f, k) => { for (let i = 0; i < 13; i++) { const x = (r() - .5) * 9, y = 1.7 + 3.0 * r(), s = (.5 + 1.1 * r()); f.at(i, x, y, hz(x, y) - .01, s, turn(K, r() * TAU)); } f.done(); });
      const bush = a.many(K, 240, a.tuft(K, { n: 13, w: .05 }), { two: 1 }); for (let i = 0; i < 240; i++) { const x = (r() - .5) * 8, y = -1 + 5 * r(), s = .06 + .13 * r(); if (Math.hypot(x - E.main[0], y - E.main[1]) < .8) { bush.at(i, 0, 0, -9, 0); continue; } bush.at(i, x, y, hz(x, y) - .01, [s * 1.3, s * 1.3, s]); bush.tint(i, ['#B8B890', '#9AA678', '#CFC48E'][i % 3]); } bush.done();
      const peb = a.many(K, 200, a.cushion(K, 1), { m: { map: K.tex.stone(), roughness: 1 }, cast: false }); for (let i = 0; i < 200; i++) { const x = (r() - .5) * 5, y = -1.3 + 2.6 * r(), s = .012 + .035 * r() * r(); peb.at(i, x, y, hz(x, y), [s, s, s * .7]); peb.tint(i, ['#C9A890', '#A88A78', '#D8C4B0'][i % 3]); } peb.done();
      const main = a.paloverde(K, { h: 4.6 * E.u * 1.06, seed: 4, at: [E.main[0], E.main[1], hz(...E.main)] }), lone = a.paloverde(K, { h: 4.6 * E.u * 1.06, seed: 4, at: [E.lone[0], E.lone[1], hz(...E.lone)] }), stump = K.cyl(.03, .05, 'wood', { at: [E.main[0], E.main[1], hz(...E.main)], m: { color: '#8A7A4A' } });
      const cx = p => p === 'open' ? [1.12, -.36] : [E.main[0] + .15, E.main[1] - .13], cac = [0, 1, 2].map(k => body(K, a.saguaro(K, k))), seeds = K.swarm(100, new T.SphereGeometry(1, 8, 6), 'matt', { m: { color: '#6E9A3E', roughness: .7 } }), sp = [...Array(100)].map(() => { const w = r() * TAU, d = .30 * Math.sqrt(r()); return [Math.cos(w) * d, Math.sin(w) * d * .8]; });
      /* the roots of the cactus lie just under the sand and reach as far out as it is tall */
      const rt = K.swarm(60, new T.CylinderGeometry(.6, 1, 1, 5).rotateX(Math.PI / 2).translate(0, 0, .5), 'matt', { cast: false, m: { color: '#8A5A34' } }), rs = [...Array(12)].map((_, i) => [i / 12 * TAU + .3 * r(), .75 + .4 * r()]), Z = new T.Vector3(0, 0, 1), V = new T.Vector3(), Q = new T.Quaternion();
      const log = K.group({ at: [E.main[0] + .46, E.main[1] - .52, .03] }); K.rod([-.25, 0, 0], [.25, .05, .01], .020, 'wood', { in: log, m: { color: '#8A7A4A' } }); K.rod([0, .02, .01], [.14, .12, .04], .010, 'wood', { in: log, m: { color: '#8A7A4A' } });
      const rail = K.box([2.42, .05, .03], 'wood', { at: [0, E.bar[1], .02], m: { color: '#E9D8B0' } }); void rail; for (let y = 0; y <= 120; y += 20) { const x = E.bar[0] + (E.bar[2] - E.bar[0]) * y / 120; K.box([.008, .054, .034], 'plastic', { at: [x, E.bar[1], .02], bevel: 0, m: { color: '#5B4024' } }); plate(K, .13, .06, [x, E.bar[1] - .045, .02], String(y), { rot: [1.1, 0, 0], bg: '#E9D8B0' }); }
      const now = K.box([.030, .075, .055], 'gloss', { at: [0, E.bar[1], .03], m: { color: '#2F7FE0' } }), saw = K.group(); K.extrude([[-.10, 0], [.10, .012], [.10, .040], [-.10, .052]], .004, 'steel', { in: saw, at: [0, 0, .075], rot: [Math.PI / 2, 0, 0] }); K.box([.05, .02, .06], 'wood', { in: saw, at: [-.12, 0, .10], m: { color: '#C2502E' } });
      const man = body(K, a.person(K), { at: [.86, .16, hz(.86, .16)], rot: [0, 0, -2.2] }); man.scale.setScalar(1.7 * E.u);
      return s => {
        const q = s.v, wh = s.p.where, c = cx(wh), z = hz(...c); main.visible = q.treeUp || q.treeEnd == null || s.p.cut !== 'tree'; main.set(q.treeUp ? q.deadBranches : 40); stump.visible = !main.visible; log.visible = !main.visible; lone.set(q.loneDead); const H = q.cactus * E.u, k = q.t < 68 ? 0 : q.t < 92 ? 1 : 2; cac.forEach((m, i) => { m.visible = q.cactusUp && q.cactus > .12 && i === k; m.position.set(c[0], c[1], z); m.scale.setScalar(Math.max(.001, H)); if (q.cactus < 1.5) { const w = clamp(2.2 - q.cactus, 1, 2.1); m.scale.set(H * w, H * w, H); } });
        const sn = q.cactusUp && q.cactus < 1 ? q.seedlings : 0; for (let i = 0; i < 100; i++) { if (i >= sn || (sn === 1 && q.cactus > .12)) { seeds.at(i, 0, 0, -9, 0); continue; } const x = c[0] + (i ? sp[i][0] : 0), y = c[1] + (i ? sp[i][1] : 0), rr = .010 + clamp(q.cactus * E.u * .6, 0, .02); seeds.at(i, x, y, hz(x, y) + rr * .8, [rr, rr, rr * 1.4]); } seeds.done();
        const reach = q.cactusUp && q.cactus > .5 ? H * .95 : 0; rs.forEach((b, i) => { for (let j = 0; j < 5; j++) { const L0 = reach * b[1] * j / 5, L1 = reach * b[1] * (j + 1) / 5, w0 = b[0] + .10 * Math.sin(j * 2 + i), w1 = b[0] + .10 * Math.sin((j + 1) * 2 + i), x0 = c[0] + Math.cos(w0) * L0, y0 = c[1] + Math.sin(w0) * L0, x1 = c[0] + Math.cos(w1) * L1, y1 = c[1] + Math.sin(w1) * L1; if (!reach) { rt.at(i * 5 + j, 0, 0, -9, 0); continue; } const z0 = hz(x0, y0) + .003, z1 = hz(x1, y1) + .003; V.set(x1 - x0, y1 - y0, z1 - z0); const l = V.length(); Q.setFromUnitVectors(Z, V.normalize()); const w = .009 * (1 - j / 6) * clamp(H, .3, 1.4); rt.at(i * 5 + j, x0, y0, z0, [w, w, l], Q); } }); rt.done();
        now.position.x = E.bar[0] + (E.bar[2] - E.bar[0]) * q.t / 120; saw.visible = s.p.cut !== 'none'; saw.position.set(E.bar[0] + (E.bar[2] - E.bar[0]) * s.p.cutYear / 120, E.bar[1], .02);
      };
    }, { radius: 2.4, focus: [0, 0, .5], light: [-.6, -.6, .9], frame: [[-1.62, -1.2, 0], [1.55, .3, 1.72]], frameN: [[-1.30, -1.2, 0], [1.30, .3, 1.72]], view: { theta: -Math.PI / 2, phi: .24 } });
    G.draw(g, S, sc, { bg: '#BFD4E4' });
    const N = nar(g), L = [], c = p.where === 'open' ? [1.12, -.36] : [E.main[0] + .15, E.main[1] - .13], H = v.cactus * E.u, bx = y => E.bar[0] + (E.bar[2] - E.bar[0]) * y / 120, hc = [bx(p.cutYear), E.bar[1], .12];
    G.handle(g, S, hc, 'cutYear', { r: N ? 12 : 14 }); G.handle(g, S, [c[0], c[1] - .10, .03], 'seed', { r: N ? 11 : 13 });
    L.push({ at: hc, text: p.cut === 'none' ? (N ? 'nothing cut' : 'nothing is cut') : (p.cut === 'tree' ? 'cut the tree' : 'cut the cactus') + (N ? ', ' : ' in year ') + fmt(p.cutYear), sub: N ? '' : 'drag to choose the year', side: 't', r: 8, colour: '#FFE08A' });
    if (v.cactusUp && v.cactus > .3) L.push({ at: [c[0], c[1], H * .9], text: 'saguaro ' + fmt(v.cactus, 1) + ' m', sub: N ? '' : v.t > 1 ? fmt(v.t) + ' years old' : '', side: 'r' }); else L.push({ at: [c[0] + .1, c[1] - .02, .02], text: v.cactusUp ? fmt(v.seedlings) + (v.seedlings === 1 ? ' seedling' : ' seedlings') : v.why === 'bare' ? 'all seedlings dead' : 'cactus taken away', sub: N || !v.cactusUp ? '' : fmt(v.cactus * 100, v.cactus < .1 ? 1 : 0) + ' cm tall, drawn larger', side: 'r', colour: v.cactusUp ? '#E7EDFB' : '#FF9E8E' });
    L.push({ at: [E.main[0] - .28, E.main[1], .62], text: v.treeUp ? 'dead branches: ' + v.deadBranches + ' of 40' : p.cut === 'tree' && v.t >= p.cutYear ? 'the tree is cut' : 'the tree is dead', side: 'l' }); L.push({ at: [E.lone[0], E.lone[1], .80], text: N ? 'no cactus: ' + v.loneDead : 'a tree with no cactus', sub: N ? '' : 'dead branches: ' + v.loneDead + ' of 40', side: 't' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 5 · four squares of the Yukon ---------------- */
  const YUK = { W: 1.42, D: .98, C: { 1: [-.78, -.52], 2: [.78, -.52], 3: [-.78, .60], 4: [.78, .60] }, len: .10, shelf: { fence: [-.52, -1.26], food: [.52, -1.26] } };
  const SQN = { none: 'left alone', fence: 'fence against lynx', food: 'extra food', both: 'fence and food' }, SQS = { none: 'alone', fence: 'fence', food: 'food', both: 'both' };
  const PLACE = { 1: 'front left', 2: 'front right', 3: 'back left', 4: 'back right' }, squaresOf = (p, k) => [1, 2, 3, 4].filter(n => p['a' + n] === k), usedUp = (p, k) => [1, 2, 3, 4].filter(n => p['a' + n] === k || p['a' + n] === 'both').length;
  const groundAt = (S, x, y) => { const p = under(S, x, y, [0, -1.2, 0]), q = under(S, x, y, [0, .6, 0]), u = p[2] / ((p[2] - q[2]) || 1e-6); return [clamp(p[0] + (q[0] - p[0]) * u, -1.7, 1.7), clamp(p[1] + (q[1] - p[1]) * u, -1.5, 1.4)]; };
  const squareAt = q => [1, 2, 3, 4].find(n => Math.abs(q[0] - YUK.C[n][0]) < YUK.W / 2 + .06 && Math.abs(q[1] - YUK.C[n][1]) < YUK.D / 2 + .06);
  function drawPopulations(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, Y = YUK;
    const sc = G.scene(S, 'pop2', K => {
      const T = K.T, r = a.rng(12); const sky = K.sky({ elevation: 22, azimuth: 215, clouds: .35, haze: .6, r: 60 }); void sky;
      const inside = (x, y, m) => Object.keys(Y.C).find(k => Math.abs(x - Y.C[k][0]) < Y.W / 2 + m && Math.abs(y - Y.C[k][1]) < Y.D / 2 + m), hz = (x, y) => .02 * (a.fbm(x * 3, y * 3, 3) - .5) + .75 * a.smooth(1.5, 3.4, y) * (.45 + a.fbm(x * .9 + 3, y * .9, 4)), gr = (g1, g2) => (x, y, z, s) => { const n = a.fbm(x * 4, y * 4, 4), m = a.fbm(x * 34, y * 34, 3); return a.mixc(a.hex(g1), a.hex(g2), n).map(q => q * (.78 + .4 * m)); }, land = a.land(K, 7.4, 7.4, hz, gr('#6E6A3E', '#8C8450'), { nx: 230, at: [0, .95], bump: 1.2, second: (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4); return a.mixc(a.hex('#C6D5E8'), a.hex('#A3B8D2'), n); } });
      const nT = 900, tr = a.many(K, nT, a.spruce(K)); let i = 0; for (let k = 0; k < 20000 && i < nT; k++) { const x = (r() - .5) * 7, y = -1.02 + 5.1 * r(), q = inside(x, y, .07); if (q && r() > .05 || !q && y < 1.15 && r() > .5 || a.fbm(x * 2, y * 2, 3) < .40 && !q || y > 1.22 && y < 1.98 && Math.abs(x) < 2.0) continue; const s = q ? .13 + .07 * r() : .20 + .16 * r(); tr.at(i, x, y, hz(x, y), [s, s, s * 1.2]); i++; } tr.done(i); const nt = i; let lt = -1;
      const NH = 660, hares = {}, HP = {}; Object.keys(Y.C).forEach((k, j) => { const c = Y.C[k]; hares[k] = a.many(K, NH, a.hare(K, 1)); HP[k] = a.scatter(NH, Y.W * .95, Y.D * .93, () => true, 5 + j).map(q => [q[0] + c[0], q[1] + c[1], r() * TAU, r(), .85 + .3 * r()]); });
<<<<<<< HEAD
      const bd = Object.keys(Y.C).map(k => { const c = Y.C[k], q = K.group(); [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(e => K.rod([c[0] + e[0] * Y.W / 2, c[1] + e[1] * Y.D / 2, .012], [c[0] + e[2] * Y.W / 2, c[1] + e[3] * Y.D / 2, .012], .011, 'gloss', { in: q, m: { color: '#2F7FE0', emissive: '#2F7FE0', emissiveIntensity: .5 } })); return [k, q]; }); Object.keys(Y.C).forEach(k => { const c = Y.C[k]; [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(e => K.rod([c[0] + e[0] * Y.W / 2, c[1] + e[1] * Y.D / 2, .008], [c[0] + e[2] * Y.W / 2, c[1] + e[3] * Y.D / 2, .008], .0055, 'matt', { m: { color: '#6E86AC' } })); });
=======
      const bd = Object.keys(Y.C).map(k => { const c = Y.C[k], q = K.group(); [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(e => K.rod([c[0] + e[0] * Y.W / 2, c[1] + e[1] * Y.D / 2, .012], [c[0] + e[2] * Y.W / 2, c[1] + e[3] * Y.D / 2, .012], .011, 'gloss', { in: q, m: { color: '#2F7FE0', emissive: '#2F7FE0', emissiveIntensity: .5 } })); return [k, q]; });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      /* a fence and a scatter of food for every square; only what the student gave it is shown */
      const coil = (g1, x, y, z) => { for (let q = 0; q < 5; q++) K.torus ? K.torus(.055, .004, 'steel', { in: g1, at: [x, y, z + .012 + q * .022] }) : K.tube([...Array(12)].map((_, i2) => [x + .055 * Math.cos(i2 / 12 * TAU), y + .055 * Math.sin(i2 / 12 * TAU), z + .012 + q * .022]), .004, 'steel', { in: g1, closed: true, seg: 4, steps: 40 }); [[-.02, -.01], [.02, .012], [0, .025]].forEach(([X, Y]) => K.cyl(.009, .17, 'wood', { in: g1, at: [x + X, y + Y, z], m: { color: '#8A6844' } })); };
      const sack = (g1, x, y, z) => { K.box([.12, .075, .13], 'matt', { in: g1, at: [x, y, z + .066], bevel: .028, m: { color: '#C9A86A' } }); K.box([.06, .006, .05], 'plastic', { in: g1, at: [x, y - .036, z + .07], m: { color: '#4E8A3A' } }); K.sphere(.022, 'matt', { in: g1, at: [x, y, z + .14], m: { color: '#C9A86A' } }); };
      const fen = {}, foo = {}; Object.keys(Y.C).forEach((k, jj) => { const c = Y.C[k], g1 = fen[k] = K.group(), g2 = foo[k] = K.group(), n = 44, po = K.swarm(n, new T.BoxGeometry(.013, .013, .14), 'wood', { in: g1, m: { color: '#7A5A3A' } }); for (let j = 0; j < n; j++) { const u = j / n * 4, e = Math.floor(u), f = u - e, x = [f * 2 - 1, 1, 1 - f * 2, -1][e], y = [-1, f * 2 - 1, 1, 1 - f * 2][e]; po.at(j, c[0] + x * Y.W / 2 * 1.02, c[1] + y * Y.D / 2 * 1.02, .07); } po.done();
        [.035, .07, .105, .135].forEach(z => K.tube([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([x, y], q, A2) => q < 4 ? [0, .33, .66].map(f => [c[0] + (x + (A2[q + 1][0] - x) * f) * Y.W / 2 * 1.02, c[1] + (y + (A2[q + 1][1] - y) * f) * Y.D / 2 * 1.02, z]) : [[c[0] - Y.W / 2 * 1.02, c[1] - Y.D / 2 * 1.02, z]]), .0024, 'steel', { in: g1, seg: 4, steps: 60, cast: false, tension: .01 }));
        const pel = K.swarm(210, new T.SphereGeometry(.011, 6, 4), 'matt', { in: g2, cast: false, m: { color: '#C98F3A' } }); let j = 0; for (let h = 0; h < 7; h++) { const x = c[0] + ((h % 4) - 1.5) * .32, y = c[1] + (h < 4 ? .22 : -.22); for (let q = 0; q < 30; q++) pel.at(j++, x + (r() - .5) * .12, y + (r() - .5) * .08, .008 + .014 * r()); } pel.done(j); void jj; });
      K.box([1.62, .24, .016], 'wood', { at: [0, Y.shelf.fence[1], .012] }); const lie = { fence: [0, 1].map(i2 => { const g1 = K.group(); coil(g1, 0, 0, 0); return [g1, Y.shelf.fence[0] - .11 + .22 * i2]; }), food: [0, 1].map(i2 => { const g1 = K.group(); sack(g1, 0, 0, 0); return [g1, Y.shelf.food[0] - .11 + .22 * i2]; }) };
      const rib = K.group(); K.cyl(.010, .30, 'wood', { in: rib, at: [0, 0, 0], m: { color: '#7A5A3A' } }); K.box([.15, .008, .07], 'matt', { in: rib, at: [.075, 0, .255], m: { color: '#F2C53A', side: T.DoubleSide } });
      const shade = K.swarm(NH * 4, new T.CircleGeometry(1, 8), 'matt', { cast: false, m: { color: '#4E6C9A', transparent: true, opacity: .55, depthWrite: false } });
      const lyn = a.herd(K, a.lynx(K, 1), 20, Object.assign({ rate: 4 }, a.NECK.lynx)), LP = [...Array(20)].map((_, q) => [-1.55 + (q % 10) * .345 + .1 * (r() - .5), 1.46 + Math.floor(q / 10) * .24 + .05 * r(), r()]);
      return s => {
        const q = s.v, t = s.ta || 0; land.wear(q.white); if (Math.abs(lt - q.white) > .06) { lt = q.white; const w = a.mixc([1, 1, 1], [2.6, 2.9, 3.2], q.white * .6); for (let k = 0; k < nt; k++) { const d = k % 3 ? 1 : .85, c = new T.Color(Math.min(1, w[0] * d * .55 + .4), Math.min(1, w[1] * d * .55 + .4), Math.min(1, w[2] * d * .55 + .4)); tr.setColorAt(k, c); } if (tr.instanceColor) tr.instanceColor.needsUpdate = true; }
        let ns = 0; const wc = a.mixc([.50, .36, .24], [1, 1, 1], q.white), col = '#' + wc.map(u => Math.round(u * 255).toString(16).padStart(2, '0')).join(''); Object.keys(Y.C).forEach(k => { const m = hares[k], n = Math.min(NH, q.sq[k]); for (let i2 = 0; i2 < n; i2++) { const h = HP[k][i2], ph = (t * (.25 + .3 * h[3]) + h[3] * 9) % 3, hop = ph < .5 ? Math.sin(ph / .5 * Math.PI) : 0, d = Math.floor((t * (.25 + .3 * h[3]) + h[3] * 9) / 3), an = h[2] + d * 2.4; m.at(i2, h[0] + .012 * Math.cos(an), h[1] + .012 * Math.sin(an), hz(h[0], h[1]) + .012 * hop, Y.len / .45 * h[4], turn(K, an)); m.tint(i2, col); shade.at(ns++, h[0] + .020, h[1] + .012, hz(h[0], h[1]) + .004, [Y.len * .42 * h[4], Y.len * .26 * h[4], 1]); } m.done(n); });
        for (let i2 = 0; i2 < 20; i2++) { const h = LP[i2], w = t * .05 + h[2] * 6; lyn.put(i2, h[0] + .05 * Math.sin(w), h[1], hz(h[0], h[1]) + .002, i2 % 3 ? -.3 - h[2] * 2.4 : -2.6 + h[2], .27, i2 % 2 ? .4 : 0, 0); } lyn.done(q.lynx); lyn.tick(t); shade.done(ns); bd.forEach(([k, b]) => { b.visible = +k === s.p.mine; }); Object.keys(Y.C).forEach(k => { const w = s.p['a' + k]; fen[k].visible = w === 'fence' || w === 'both'; foo[k].visible = w === 'food' || w === 'both'; });
        ['fence', 'food'].forEach(k => { const left = 2 - usedUp(s.p, k), h = s.hold && s.hold.k === k ? s.hold.at : null; lie[k].forEach(([g1, x], i2) => { const up = h && i2 === left - 1; g1.visible = i2 < left; g1.position.set(up ? h[0] : x, up ? h[1] : Y.shelf[k][1], up ? .12 : .02); }); }); { const h = s.hold && s.hold.k === 'rib' ? s.hold.at : s.rib && s.rib.n ? [Y.C[s.rib.n][0], Y.C[s.rib.n][1] - .1] : [0, Y.shelf.fence[1]]; rib.visible = q.done; rib.position.set(h[0], h[1], .02); }
      };
    }, { radius: 2.6, focus: [0, .1, .1], light: [-.8, -.6, .55], frame: [[-1.60, -1.40, 0], [1.60, 1.70, .30]], frameN: [[-1.54, -1.42, 0], [1.54, 1.66, .25]], view: { theta: -Math.PI / 2, phi: .70 } });
    G.draw(g, S, sc, { bg: '#C2D4E4' });
<<<<<<< HEAD
    const N = nar(g), L = [], hold = S.hold; ['fence', 'food'].forEach(k => { const left = 2 - usedUp(p, k), q = hold && hold.k === k ? hold.at : null, at = q ? [q[0], q[1], .18] : [Y.shelf[k][0] - (left === 1 ? .11 : 0), Y.shelf[k][1], .08]; if (left > 0 || q) G.handle(g, S, at, 's' + k, { r: N ? 13 : 15 }); if (!q && (left || !N)) L.push({ at, text: left ? left + (k === 'fence' ? (left > 1 ? ' fences' : ' fence') : (left > 1 ? ' loads of food' : ' load of food')) : k === 'fence' ? 'both fences used' : 'both loads used', sub: N ? '' : left ? (k === 'fence' ? 'stops lynx, lets hares through' : 'drag it onto a square') : '', side: k === 'fence' ? 'l' : 'r', r: 12, key: 1, colour: left ? '#FFE08A' : undefined }); });
    [1, 2, 3, 4].forEach(k => { const q = Y.C[k], lf = q[0] < 0, w = p['a' + k], c = [q[0], q[1], .06], n = v.sq[k]; if (!hold && (w !== 'none' || !N)) G.handle(g, S, c, 'sq' + k, { r: N ? 11 : 12 }); L.push({ at: [q[0] + (lf ? -.60 : .60), q[1] + .36, .05], text: N ? fmt(n) : fmt(n) + (n === 1 ? ' hare' : ' hares'), sub: N ? SQS[w] : SQN[w] + (k === p.mine ? ' · your square' : ''), side: lf ? 'l' : 'r', key: 1, colour: k === p.mine ? '#8FC4FF' : '#E7EDFB' }); });
    if (v.done) { const q = hold && hold.k === 'rib' ? hold.at : S.rib && S.rib.n ? [Y.C[S.rib.n][0], Y.C[S.rib.n][1] - .1] : [0, Y.shelf.fence[1]]; G.handle(g, S, [q[0], q[1], .26], 'rib', { r: 13 }); if (!hold) L.push({ at: [q[0], q[1], .30], text: S.rib && S.rib.n ? S.rib.text : N ? 'ribbon' : 'was it the lynx?', sub: S.rib && S.rib.n ? (N ? '' : S.rib.sub) : N ? '' : 'tie the ribbon to the square that can tell', side: 't', r: 10, key: 1, colour: '#FFE08A' }); }
=======
    const N = nar(g), L = [], hold = S.hold; ['fence', 'food'].forEach(k => { const left = 2 - usedUp(p, k), q = hold && hold.k === k ? hold.at : null, at = q ? [q[0], q[1], .18] : [Y.shelf[k][0], Y.shelf[k][1], .08]; if (left > 0 || q) G.handle(g, S, at, 's' + k, { r: N ? 13 : 15 }); if (!q) L.push({ at, text: left ? left + (k === 'fence' ? (left > 1 ? ' fences' : ' fence') : (left > 1 ? ' loads of food' : ' load of food')) : k === 'fence' ? 'both fences used' : 'both loads used', sub: N ? '' : left ? (k === 'fence' ? 'stops lynx, lets hares through' : 'drag it onto a square') : '', side: k === 'fence' ? 'l' : 'r', r: 12, key: 1, colour: left ? '#FFE08A' : undefined }); });
    [1, 2, 3, 4].forEach(k => { const q = Y.C[k], lf = q[0] < 0, w = p['a' + k], c = [q[0], q[1], .06], n = v.sq[k]; if (!hold && (w !== 'none' || !N)) G.handle(g, S, c, 'sq' + k, { r: N ? 11 : 12 }); L.push({ at: [q[0] + (lf ? -.60 : .60), q[1] + .36, .05], text: N ? fmt(n) : fmt(n) + (n === 1 ? ' hare' : ' hares'), sub: N ? SQS[w] : SQN[w] + (k === p.mine ? ' · your square' : ''), side: lf ? 'l' : 'r', key: 1, colour: k === p.mine ? '#8FC4FF' : '#E7EDFB' }); });
    if (v.done) { const q = hold && hold.k === 'rib' ? hold.at : S.rib && S.rib.n ? [Y.C[S.rib.n][0], Y.C[S.rib.n][1] - .1] : [0, Y.shelf.fence[1]]; G.handle(g, S, [q[0], q[1], .26], 'rib', { r: 13 }); if (!hold) L.push({ at: [q[0], q[1], .30], text: S.rib && S.rib.n ? S.rib.text : N ? 'ribbon' : 'which square answers “Was it the lynx?”', sub: S.rib && S.rib.n ? S.rib.sub : N ? '' : 'tie the ribbon to it', side: 't', r: 10, key: 1, colour: '#FFE08A' }); }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (S.note && S.ta - S.note.t < 3.2 && !(S.ta > .3 && !S.note.t)) L.push({ at: S.note.at, text: S.note.text, side: 't', colour: '#FFE08A', key: 1 });
    L.push({ at: [0, 1.52, hz5(0, 1.52)], text: v.lynx + ' lynx', sub: N ? '' : 'in the whole valley, 100 squares', side: 't', colour: '#FFC78A' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const hz5 = (x, y) => { const a = A(); return .02 * (a.fbm(x * 3, y * 3, 3) - .5) + .75 * a.smooth(1.5, 3.4, y) * (.45 + a.fbm(x * .9 + 3, y * .9, 4)) + .15; };
  const DRAW = { compete: drawCompete, symbiosis: drawSymbiosis, pattern: drawPattern, shift: drawShift, populations: drawPopulations };
  /* ============================================================
     THE LAB — set-ups, settings, the clock
     ============================================================ */
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 }), f1 = v => (+v).toLocaleString('en', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const SETUPS = [
    { value: 'compete', label: 'The crowded rock', teaches: ['D4.1'] },
    { value: 'symbiosis', label: 'Three guests on a pine', teaches: ['D4.2'] },
    { value: 'pattern', label: 'A thorn tree and a coral', teaches: ['D4.3'] },
    { value: 'shift', label: 'The tree that sheltered a cactus', teaches: ['D4.4'] },
    { value: 'populations', label: 'Is it the lynx?', teaches: ['D4.5'] }
  ];
  const BASE = { setup: 'compete', height: .8, scraped: false, shade: false, snails: false, guest: 'lichen', load: 6, side: 'coral', guards: 1, enemy: true, where: 'under', cut: 'tree', cutYear: 10, rainy: 'usual', a1: 'none', a2: 'none', a3: 'none', a4: 'none', mine: 1, yto: 1993 };
  const preset = o => Object.assign({}, BASE, o);
  const cmpP = p => ({ height: p.height, scraped: p.scraped, shade: p.shade, snails: p.snails }), aloneP = p => ({ height: p.height, scraped: false, shade: false, snails: false }), symP = p => ({ guest: p.guest, load: p.load }), patP = (p, side) => ({ side: side || p.side, guards: p.guards, enemy: p.enemy }), shiP = p => ({ where: p.where, cut: p.cut, cutYear: p.cutYear, rain: p.rainy }), popP = p => ({ fence: p['a' + p.mine] === 'fence' || p['a' + p.mine] === 'both', food: p['a' + p.mine] === 'food' || p['a' + p.mine] === 'both', to: +p.yto });
  cmpBands();
  /* ---------------- predictions ---------------- */
  const upShore = h => h < 1 ? 'low on the shore, under water most of the day' : h <= 2.1 ? 'halfway up the shore' : 'high on the shore, dry most of the day';
  function cmpWhy(p) {
    const r = cmpAfter(cmpP(p)), a = cmpAnswer(cmpP(p)), on = cmpAfter(Object.assign(cmpP(p), { scraped: false })).littles, eat = p.snails && !p.scraped && p.height < 1.6 ? cmpAfter(Object.assign(cmpP(p), { snails: false })).littles : null, sn = eat != null && r.littles > eat ? ' Snails ate some of the big ones first, so ' + r.littles + ' little ones lived instead of ' + eat + '.' : '', n = r.littles + ' of the 40 are alive. '; if (a === 'dried') return n + 'Up here the sea hardly ever comes, and even the little ones dry out.';
    if (a === 'crowded') return n + 'The big ones grow faster. They covered, lifted or crushed ' + (r.died.over + r.died.lifted + r.died.crushed) + ' little ones. The water did the little ones no harm: the neighbours did.' + (p.shade && p.height > 2.3 ? ' Under a roof the sun no longer kills the big ones, so they win up here too.' : '') + sn;
    return n + (p.scraped ? (r.littles - on >= 8 ? 'With the big ones scraped away the little ones live well' + (p.height < 1.6 ? ' even down here. It was never too wet for them.' : '.') + ' With the big ones left on, only ' + on + ' would have lived.' : 'But they live here with the big ones left on, too: ' + on + ' of 40. Up here the sun kills the big ones, so scraping changed little.') : p.height > 2.2 && !p.shade ? 'The hot sun up here killed most of the big ones, so nobody crowds the little ones.' : 'The snails ate big ones first, and that made room.');
  }
  function symWhy(p) {
    const g = p.guest; if (g === 'lichen') return 'Both trunks grew the same. The lichen only sits on the bark and feeds itself with sunlight. <b>Now hang the signs: who gains, who loses?</b>';
    if (g === 'fungus') return 'Without its root fungus the left pine hardly grew. The threads bring water and minerals from far into the soil, and the tree feeds them sugar. <b>Now hang the signs.</b>';
    return p.load === 0 ? 'There was no mistletoe on either tree, so nothing could differ.' : symAnswer(symP(p)) === 'same' ? 'With this much mistletoe the difference is too small to measure. It does take from the tree, but too little to show.' : 'The left pine grew thicker. The mistletoe on the right pine has roots inside the branches and drinks from the tree. <b>Now hang the signs.</b>';
  }
  const PATN = { tree: ['thorn trees', 'ants', 'leaf-eating insects'], coral: ['corals', 'crabs', 'sea stars'] };
  function patWhy(p) {
    const c = patCount(patP(p)), n = PATN[p.side]; if (!p.enemy) return 'None. No enemy came, so guards or no guards made no difference this time.';
    if (p.guards >= .999) return c.hit + ' of 45. The ' + n[1] + ' drove most of the enemies off. They were defending their own home and food, and that kept the ' + (p.side === 'tree' ? 'tree' : 'coral') + ' safe.'; if (p.guards <= .001) return c.hit + ' of 45. Nobody was there to drive the ' + n[2] + ' off.';
    return c.hit + ' of 45: ' + c.hitGuarded + ' of the ' + c.guarded + ' with guards and ' + c.hitBare + ' of the ' + c.bare + ' without.';
  }
  const shiAsk = p => { if (p.cut !== 'tree') return shiAnswer(shiP(p)); const r = shiAfter(shiP(p), 100); return !r.cactusUp ? 'dead' : r.cactus > 3 ? 'tall' : 'small'; };
  function shiWhy(p) {
    const r = shiAfter(shiP(p), 100), a = shiAnswer(shiP(p)), z = shiAfter({ where: 'open', cut: 'none', cutYear: 0, rain: p.rainy }, 100);
    if (a === 'cut') return 'You cut the tree in year ' + f0(p.cutYear) + '. ' + (r.cactusUp ? 'The cactus was already tall enough to stand the sun and the frost without it, and it lived.' : p.where === 'open' ? 'But all the seedlings had already died in the open sun, in their first year.' : 'The cactus was still small. Without shade it died too. <b>Drag the saw: from which year on can the cactus live alone?</b>');
    if (a === 'worse' && p.cut === 'cactus') return 'You took the cactus away in year ' + f0(p.cutYear) + '. By then it had already cost the tree some branches: ' + r.deadBranches + ' of 40 are dead, against ' + z.deadBranches + ' on the tree with no cactus.';
    if (a === 'worse') return 'After 100 years ' + (r.treeUp ? r.deadBranches + ' of its 40 branches are dead, against ' + z.deadBranches + ' on the tree with no cactus.' : 'the tree is dead.') + ' The roots of the big cactus lie just under the sand and take the rain first. The same two that got on well at the start now compete. <b>Who gained at year 10? Who at year 100?</b>';
    return p.where === 'open' ? 'All the seedlings in the open died in the first year, so no cactus ever grew up beside the tree.' : r.cactusUp ? 'The cactus made no difference to the tree.' : 'The cactus was taken away before it was big enough to harm the tree.';
  }
  function popWhy(p) {
    const k = p['a' + p.mine], n = POP.hares[k][6], top = Math.max(...POP.hares[k].slice(0, 7)), t = 'From ' + top + ' hares at the most, ' + n + ' were left in spring 1993. ';
    return t + (k === 'none' ? 'Every square crashed, whatever was done to it.' : k === 'fence' ? 'No lynx came in, and still they crashed. Owls and hawks flew over the fence, and the hares ran short of food. The lynx are only part of the reason.' : k === 'food' ? 'With more food there were many more hares, and many more hunters. Food alone did not save them.' : 'One help alone left 17 or 18. Both together left about 140: food and hunters work together. Even here the crash came, and scientists still argue about why.');
  }
  const PREDICT = {
    compete: { ask: S => { const p = S.p, w = []; if (p.scraped) w.push('you <b>scrape the big ones off</b>, and keep it clean'); if (p.shade) w.push('you put <b>a roof</b> against the sun'); if (p.snails) w.push('you <b>let hunting snails in</b>'); return 'One patch of tidal rock ' + upShore(p.height) + ', cut in two halves with the same start: 40 little barnacles and 60 big ones. The right half is left alone. ' + (w.length ? 'On your half ' + w.join(' and ') + '. ' : '<b>Change your half:</b> sweep the scraper over it, or tap the roof. ') + 'After a year, how many of the 40 little ones on your half are alive?'; }, options: [{ v: 'few', label: 'Fewer than 10' }, { v: 'some', label: '10 to 25' }, { v: 'most', label: 'More than 25' }], about: S => [S.p.height, S.p.scraped, S.p.shade, S.p.snails].join(), answer: S => cmpLeft(cmpP(S.p)), done: S => S.v.done, why: S => cmpWhy(S.p) },
    symbiosis: { ask: S => 'Twin pines. Both carry ' + ({ lichen: '<b>wolf lichen</b>, a bright yellow growth on the bark', mistletoe: '<b>dwarf mistletoe</b>, ' + (S.p.load === 0 ? 'but in fact not a single plant' : S.p.load <= 2 ? 'a few plants' : S.p.load <= 4 ? 'a fair load' : 'a heavy load') + ' in the branches', fungus: '<b>root fungus</b>, white threads on the roots' })[S.p.guest] + '. You take it <b>off the left tree</b>. After ten years, next to its twin, the left trunk is…', options: [{ v: 'bigger', label: 'Thicker' }, { v: 'same', label: 'The same' }, { v: 'smaller', label: 'Thinner' }], answer: S => symP(S.p).load === 0 && S.p.guest === 'mistletoe' ? 'same' : symAnswer(symP(S.p)), done: S => S.v.done, why: S => symWhy(S.p) },
    pattern: { ask: S => { const t = S.p.side === 'tree', n = Math.round(45 * S.p.guards); return (t ? 'Here stand 45 thorn trees. ' : 'Here grow 45 corals. ') + (n === 45 ? 'Each still has its guards: ' + (t ? 'ants that live in its hollow thorns' : 'two crabs, each about as wide as a fingertip') + '. <b>Sweep the net over some of them</b> to take the guards away' : n === 0 ? 'Their <b>guards were all taken away</b>' : '<b>' + n + '</b> still have their guards') + '. ' + (S.p.enemy ? (t ? 'Leaf-eating insects come in the night.' : 'Hungry sea stars, bigger than a dinner plate, crawl in.') : 'This time <b>no enemy comes</b>.') + ' How many of the 45 are attacked?'; }, options: [{ v: 'none', label: 'None' }, { v: 'eight', label: '1 to 10' }, { v: 'twenty', label: '11 to 22' }, { v: 'thirty', label: '23 to 35' }], about: S => [S.p.side, Math.round(45 * S.p.guards), S.p.enemy].join(), answer: S => patAnswer(patP(S.p)), done: S => S.v.done, why: S => patWhy(S.p) },
    shift: { ask: S => (S.p.where === 'open' ? 'In the desert 100 seedlings of the giant cactus come up <b>in the open</b>, near a tree. ' : 'In the deep shade of a tree 100 seedlings of the giant cactus come up. ') + (S.p.cut === 'none' ? 'Nobody touches them. ' : S.p.cut === 'tree' ? 'A gardener wants to give them light and <b>cuts the tree in year ' + f0(S.p.cutYear) + '</b>. ' : 'In year <b>' + f0(S.p.cutYear) + '</b> somebody <b>takes the cactus away</b>. ') + 'Who is still alive in year 100?', options: [{ v: 'both', label: 'Both' }, { v: 'cactus', label: 'Only the cactus' }, { v: 'tree', label: 'Only the tree' }, { v: 'none', label: 'Neither' }], about: S => [S.p.where, S.p.cut, S.p.cut === 'none' ? 0 : S.p.cutYear, S.p.rainy].join(), answer: S => shiLive(shiP(S.p)), done: S => S.v.done, why: S => shiWhy(S.p) },
    populations: { ask: S => { const p = S.p, k = p['a' + p.mine]; return 'Four squares of forest in the Yukon, one kilometre on a side. <b>Build the test yourself:</b> give a square a fence, food, both or nothing. Then the years run from 1987. Your square, ' + PLACE[p.mine] + ', gets ' + ({ none: '<b>nothing at all</b>', fence: '<b>a fence that keeps lynx out</b> and lets hares through', food: '<b>extra food</b>, and no fence', both: '<b>a fence and extra food</b>' })[k] + '. The hares in it rise, and then they crash. How many are left in your square in spring 1993?'; }, options: [{ v: 'few', label: 'Fewer than 10' }, { v: 'some', label: '10 to 30' }, { v: 'many', label: 'About 100 or more' }], about: S => [S.p.a1, S.p.a2, S.p.a3, S.p.a4, S.p.mine].join(), answer: S => popLeft(S.p['a' + S.p.mine]), done: S => S.v.done, why: S => popWhy(S.p) }
  };

  /* ---------------- the clock ---------------- */
  const HOME = { compete: [.46, 4.6], symbiosis: [.16, 4.2], pattern: [.40, 5], shift: [.24, 4.6], populations: [.66, 5.4] };
  function setup(S) {
    const p = S.p, H = HOME[p.setup]; S.ta = 0; S.ts = 0; S.carry = null; S.slip = null; S.net = null; if (!(S.t > 0)) S.hung = {}; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: H[0], dist: H[1], target: [0, 0, .3], fov: .50 }); S.cam.minDist = H[1] * .15; S.cam.maxDist = H[1] * 3; S.camFor = p.setup; S.hung = {}; }
    if (p.setup === 'compete') { S.M = cmpNew(cmpP(p)); S.U = cmpNew(aloneP(p)); S.sweep = null; S.note = null; const c = cmpRead(S.M, cmpP(p)); S.rows = [[0, c.littles, c.bigs, cmpRead(S.U, aloneP(p)).littles]]; } if (p.setup === 'symbiosis') { S.signs = {}; S.M = symNew(symP(p)); S.rows = [[0, S.M.left, S.M.right]]; } if (p.setup === 'pattern') S.M = patNew(patP(p)); if (p.setup === 'shift') { S.M = shiNew(shiP(p)); S.Z = shiNew({}); S.rows = [shiRead(S.M, shiP(p))]; } if (p.setup === 'populations') { S.M = popNew(popP(p)); S.hold = null; S.note = null; S.rib = null; }
    S.v = view(S);
  }
  const loneP = p => ({ where: 'open', cut: 'none', cutYear: 0, rain: p.rainy });
  function step(S, dt) {
    const p = S.p; S.ta += dt; if (S.slip && (S.slip.t -= dt) <= 0) S.slip = null;
    if (p.setup === 'compete') { const d = Math.min(dt * .85, 12 - S.M.t); cmpStep(S.M, cmpP(p), d); cmpStep(S.U, aloneP(p), d); const c = cmpRead(S.M, cmpP(p)); if (S.M.t - S.rows[S.rows.length - 1][0] > .1) S.rows.push([S.M.t, c.littles, c.bigs, cmpRead(S.U, aloneP(p)).littles]); }
    if (p.setup === 'symbiosis') { symStep(S.M, symP(p), dt * .62); if (S.M.t - S.rows[S.rows.length - 1][0] > .1) S.rows.push([S.M.t, S.M.left, S.M.right]); }
    if (p.setup === 'pattern') patStep(S.M, patP(p), dt / 16);
    if (p.setup === 'shift') { const d = dt * (S.M.t < 8 ? 1.6 : 5); shiStep(S.M, shiP(p), d); shiStep(S.Z, loneP(p), d); const r = shiRead(S.M, shiP(p)); if (r.t - S.rows[S.rows.length - 1].t > .4) S.rows.push(r); }
    if (p.setup === 'populations') popStep(S.M, popP(p), dt * (S.M.t > 1991 && S.M.t < 1993 ? .30 : .55));      // slower while they crash
    S.v = view(S);
  }
  function view(S) {
    const p = S.p;
    if (p.setup === 'compete') {
      const c = cmpRead(S.M, cmpP(p)), u = cmpRead(S.U, aloneP(p)), t = S.M.t, done = t >= 12 - 1e-6, tide = 1.5 + 1.62 * Math.sin(S.ta * .85 - .6), v = { t, done, c, u, tide, under: tide > p.height + .05 }, d = c.died;
      v.head = t < .01 ? (p.scraped || p.shade || p.snails ? 'Your half is changed. The right half is left alone' : 'One rock, two halves: 40 little barnacles and 60 big ones on each') : (done ? 'After a year' : 'Month ' + f1(t)) + ': ' + c.littles + ' of 40 little ones alive on your half, ' + u.littles + ' on the other' + (done && d.over + d.lifted + d.crushed ? '. The big ones covered ' + d.over + ', lifted ' + d.lifted + ', crushed ' + d.crushed : '');
      v.sub = 'barnacles drawn about 25 times too large · after J. Connell’s rock in Scotland · glued down for life, they can never move · ' + (v.under ? 'tide in: they feed' : 'tide out: shut tight'); return v;
    }
    if (p.setup === 'symbiosis') {
      const r = symRead(S.M, symP(p)), done = S.M.t >= 10 - 1e-6, d = r.tapeLeft - r.tapeRight, nm = GUEST.find(q => q.k === p.guest).name, v = Object.assign(r, { done, off: clamp(S.M.t / .5, 0, 1), tone: [symGrowth(symP(p), false), symGrowth(symP(p), true)].map(q => clamp(1 - (1 - q) * clamp(S.M.t / 5, 0, 1), .4, 1)) });
      v.head = S.M.t < .01 ? 'Twin pines, each ' + f1(r.tapeLeft) + ' cm round, each with ' + nm : (done ? 'Ten years on' : 'Year ' + f0(S.M.t)) + ': without ' + nm + ' ' + f0(r.tapeLeft) + ' cm round, with it ' + f0(r.tapeRight) + ' cm' + (done ? Math.abs(d) < 1 ? '. No difference' : '. ' + f0(Math.abs(d)) + ' cm ' + (d > 0 ? 'more' : 'less') : '');
      v.sub = 'guests drawn large · young pines of the Sierra Nevada, California · poor, dry soil · growth from measured pines, averaged'; return v;
    }
    if (p.setup === 'pattern') {
      const sides = ['tree', 'coral'].map(k => patRead(S.M, patS(S, k))), u = S.M.t, done = u >= 1 - 1e-6, g = p.guards >= .5, v = { sides, u, done, enemy: p.enemy, heroGuard: g, heroNear: p.enemy ? clamp(u / .35, 0, 1) : 0, heroBite: p.enemy && !g ? clamp((u - .4) / .45, 0, 1) : 0 }, n = Math.round(45 * p.guards);
      v.head = u < .005 ? 'Two worlds: a dry forest in Mexico, a reef off Tahiti. ' + (n === 45 ? 'Every tree and coral has its guards' : n === 0 ? 'All the guards were taken away' : n + ' of 45 on each side keep their guards') : (done ? 'At the end: ' : 'So far: ') + sides[0].hit + ' of 45 trees eaten, ' + sides[1].hit + ' of 45 corals attacked' + (p.enemy ? '' : '. No enemy came');
      v.sub = 'animals drawn large · ten months in the forest, two weeks on the reef · corals without big crabs often had smaller ones'; return v;
    }
    if (p.setup === 'shift') {
      const r = shiRead(S.M, shiP(p)), z = shiRead(S.Z, loneP(p)), v = Object.assign(r, { done: r.t >= 100, loneDead: z.deadBranches }), y = 'Year ' + f0(r.t) + ': ';
      v.head = r.t < .02 ? '100 seedlings of a giant cactus come up ' + (p.where === 'open' ? 'in the open sand' : 'in the shade of a tree') + '. Each is smaller than a pea' : y + (!r.cactusUp ? (r.why === 'bare' ? 'every seedling has died of sun and frost' + (p.where === 'open' ? ' in the open' : '') : 'the cactus was taken away') + (r.treeUp ? '. ' + r.deadBranches + ' of the tree’s 40 branches are dead' : '') : r.cactus < 1 ? 'the cactus is ' + (r.cactus < .1 ? f1(r.cactus * 100) : f0(r.cactus * 100)) + ' cm tall' + (r.treeUp ? ', in the shade of the tree' : '') : 'cactus ' + f1(r.cactus) + ' m tall' + (r.treeUp ? ', ' + r.deadBranches + ' of the tree’s 40 branches dead' : p.cut === 'tree' ? ' and stands alone' : ', and the tree is dead'));
      v.sub = 'saguaro and paloverde, Arizona · person for size · heights measured in Saguaro National Park' + (r.t >= 100 ? ' · the rate of branch loss is an estimate' : ''); return v;
    }
    const r = popRead(S.M, popP(p)), y = Math.floor(r.year + 1e-6), u = r.year - y, v = Object.assign(r, { t: S.M.t, done: S.M.t >= +p.yto - 1e-6 }); v.sq = {}; [1, 2, 3, 4].forEach(k => { v.sq[k] = r[p['a' + k]]; }); v.season = u < .12 || u > .92 ? 'spring' : u < .42 ? 'summer' : u < .58 ? 'autumn' : 'winter';
    v.head = S.M.t < POP.from + .01 ? 'Spring 1987. Four squares of forest. Every hare is drawn' : v.done && !squaresOf(p, 'none').length ? 'Spring ' + p.yto + '. Compared with what? You left no square alone' : v.done ? 'Spring ' + p.yto + ': ' + v.sq[p.mine] + ' hares in your square. Was it the lynx?' : v.season[0].toUpperCase() + v.season.slice(1) + ' ' + (v.season === 'spring' && u > .9 ? y + 1 : y) + ': ' + v.sq[p.mine] + (v.sq[p.mine] === 1 ? ' hare' : ' hares') + ' in your square, ' + r.lynx + ' lynx in the valley';
<<<<<<< HEAD
    v.sub = 'animals drawn large · Kluane, Yukon · real spring counts, read from a graph · squares treated alike show one count twice'; return v;
=======
    v.sub = 'animals drawn large · Kluane, Yukon, Canada · real counts of spring hares, read from the scientists’ graph · squares treated alike show the same count twice'; return v;
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  function onDrag(S, e) {
    const p = S.p, id = e.id, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, tap = e.phase === 'end';
    if (id === 'patch') { if (e.phase === 'move') { const at = h => [SHO.x, SHO.y(h), SHO.z(h) + .06]; set('height', Math.round(along(S, at(0), at(3), e) * 30) / 10); } return; }
    if (id === 'scrape') {
      if (e.phase === 'start') { S.pull0 = [e.x, e.y]; S.note = null; } const far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14, at = slabUV(S, e.x, e.y);
      if (!far) { if (tap) { if (p.scraped) set('scraped', false); else { S.note = { t: S.ta, text: 'sweep it over the big ones', at: slabAt(0, -.2, .1) }; S.v = view(S); } } return; }
      if (p.scraped) return; S.sweep = S.sweep || { gone: {} }; S.sweep.on = !tap; S.sweep.at = at; CSPOT.BP.forEach((i, k) => { const c = CSPOT.at[i]; if (Math.hypot(c[0] - at[0], c[1] - at[1]) < .20) S.sweep.gone[k] = 1; });
      const n = Object.keys(S.sweep.gone).length; if (tap && n >= 30) { set('scraped', true); return; } if (tap) S.note = { t: S.ta, text: n + ' of 60 gone: sweep on', at: slabAt(0, -.2, .1) }; S.v = view(S); return;
    } if (id === 'roof') { if (tap) set('shade', !p.shade); return; }
    if (/^g\d/.test(id)) { if (tap && !A().choose('guest', 1, +id[1])) set('guest', GUEST[+id[1]].k); return; }
    if (/^sign\d/.test(id)) {
      const q = SIGNS[+id[4]]; if (!tap) { S.carry = { k: q.k, x: e.x, y: e.y }; S.slip = null; return; } S.carry = null; const tg = signAt(p.guest); let best = null, bd = 80; ['guest', 'tree'].forEach(k => { const w = G3().at(S, tg[k]), d = Math.hypot(w.x - e.x, w.y - e.y); if (d < bd) { bd = d; best = k; } }); if (!best) return;
      const right = String(best === 'guest' ? S.v.guestSign : S.v.treeSign); if (right === q.k) { S.signs = Object.assign({}, S.signs, { [best]: q.k }); S.v = view(S); return; }
      S.slip = { at: tg[best], t: 2.6, text: best === 'tree' ? 'look at the tapes: ' + f1(S.v.tapeLeft) + ' and ' + f1(S.v.tapeRight) + ' cm' : { lichen: 'it got a place in the light', mistletoe: 'it drank and ate from the tree', fungus: 'the tree fed it sugar' }[p.guest] }; return;
    }
    if (/^net\d/.test(id)) {
      const sd = +id[3], side = sd ? 'coral' : 'tree'; if (e.phase === 'start') { S.pull0 = [e.x, e.y]; S.slip = null; } const far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14;
      if (!far) { if (tap) { S.net = null; if (p.guards < 1) { S.mask = null; p.side = side; p.guards = 1; setup(S); } else S.v = view(S); } return; }
      if (!S.net) { if (S.M.t > 0) setup(S); if (p.side !== side || !S.mask || S.mask.side !== side || Math.round(45 * p.guards) !== 45 - Object.keys(S.mask.bare).length) { const was = patRead({ t: 0 }, patP(p, side)); S.mask = { side, bare: {} }; was.hosts.forEach((h, i) => { if (!h.guard) S.mask.bare[i] = 1; }); } p.side = side; }
      const w = under(S, e.x, e.y, netAt(sd)), HP = hosts(sd); S.net = { sd, at: w }; const o = G3().at(S, [HP[0][0], HP[0][1], .1]), o2 = G3().at(S, [HP[0][0] + .15, HP[0][1], .1]), rad = Math.max(16, Math.abs(o2.x - o.x)); HP.forEach((c, i) => { const q = G3().at(S, [c[0], c[1], .10]); if (Math.hypot(q.x - e.x, q.y - e.y) < rad) S.mask.bare[i] = 1; });
      p.guards = (45 - Object.keys(S.mask.bare).length) / 45; if (tap) { S.net = null; setup(S); } else S.v = view(S); return;
    }
    if (/^tag/.test(id)) {
      const k = id.slice(3); if (!tap) { S.carry = { k, x: e.x, y: e.y }; return; } S.carry = null; let best = null, bd = nar({ w: S.cam && S.cam._rect ? S.cam._rect.w || 900 : 900 }) ? 55 : 90; Object.keys(HOOK).forEach(h => HOOK[h].forEach((at, sd) => { if (S.nar && sd !== (p.side === 'tree' ? 0 : 1)) return; const q = G3().at(S, at), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = { h, sd, at }; } }));
      if (!best) return; if (best.h === k) { S.hung = Object.assign({}, S.hung, { [k]: true }); } else S.slip = { at: best.at, text: 'that is not the ' + k, t: 1.8 }; return;
    }
    if (id === 'cutYear') { if (e.phase === 'move') { const y = Math.round(along(S, [DES.bar[0], DES.bar[1], .12], [DES.bar[2], DES.bar[1], .12], e) * 24) * 5; if (y > 95) return; if (p.cut === 'none') p.cut = 'tree'; set('cutYear', y); } return; }
    if (id === 'seed') { if (tap) { const q = under(S, e.x, e.y, [p.where === 'open' ? 1.12 : .33, -.35, .03]); set('where', q[0] > .72 ? 'open' : 'under'); } return; }
    if (id === 'sfence' || id === 'sfood' || id === 'rib' || /^sq\d/.test(id)) {
      if (e.phase === 'start') { S.pull0 = [e.x, e.y]; S.note = null; } const far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14, q = groundAt(S, e.x, e.y), n = squareAt(q), k = id === 'rib' ? 'rib' : id.slice(1), say = (text, at) => { S.note = { t: S.ta, text, at }; };
      if (/^sq/.test(id)) { const m = +id[2]; if (!tap) return; if (!far) { if (p.mine !== m) { p.mine = m; setup(S); } return; } if (n !== m && p['a' + m] !== 'none') { p['a' + m] = 'none'; p.mine = m; setup(S); } return; }
      if (!tap) { S.hold = far ? { k, at: q } : null; S.v = view(S); return; }
      S.hold = null; S.v = view(S); if (!far) return;
      if (k === 'rib') { if (!n) return; const w = p['a' + n]; S.rib = Object.assign({ n }, w === 'fence' ? { text: 'Yes: no lynx came in here', sub: 'and still they crashed. So not the lynx alone' } : w === 'both' ? { text: 'Two things changed here', sub: 'so it cannot say which one did it' } : { text: 'Lynx walked in here too', sub: 'this square cannot tell' }); S.v = view(S); return; }
      if (!n) { say('drop it on a square', [q[0], q[1], .05]); return; } const w = p['a' + n]; if (w === k || w === 'both') { say('it has that already', [YUK.C[n][0], YUK.C[n][1], .10]); return; }
      p['a' + n] = w === 'none' ? k : 'both'; p.mine = n; setup(S); return;
    }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  const LOW = () => .05;      // the camera stays above the bench, the ground and the sea
  function drawStage(S, g) { if (!S.v) S.v = view(S); if (S.cam) S.cam.phi = Math.max(LOW(S), S.cam.phi); DRAW[S.p.setup](S, g); }

  /* ============================================================
     GRAPHS AND NUMBERS
     ============================================================ */
  const GR = '#7ED957', BL = '#6FB4FF', OR = '#FFB35C', RD = '#FF7D6B', GY = '#8FA0C0', YE = '#FFDC9A', PB = '#A9D8FF';
  function waitCard(g, t) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = '#A9B6D3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 13px "IBM Plex Sans",sans-serif'; kit().wrapText(c, t, g.w / 2, g.h / 2 - 10, g.w - 50, 18, 3); c.restore(); }
  function bars(g, rows, max, unit) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); const n = rows.length, x0 = Math.min(190, g.w * .42), x1 = g.w - 74, h = Math.min(34, (g.h - 30) / n - 6); c.save(); c.textBaseline = 'middle'; rows.forEach(([t, v, col], i) => { const y = 16 + i * ((g.h - 24) / n) + ((g.h - 24) / n - h) / 2, w = Math.max(1.5, (x1 - x0) * clamp(v / max, 0, 1)); c.fillStyle = '#DCE6F6'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillText(kit().fitText(c, t, x0 - 16), x0 - 8, y + h / 2); c.fillStyle = col; c.fillRect(x0, y, w, h); c.textAlign = 'left'; c.fillStyle = '#F2F6FF'; c.fillText((v >= 20 || Number.isInteger(v) ? f0(v) : v.toFixed(1)) + (unit || ''), x0 + w + 7, y + h / 2); }); c.restore(); }
  const chart = (g, keys, cfg) => { const K = kit(), k = K.plotKey(g, keys), P = g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, cfg)).frame(); return { P, end: () => k.draw(P) }; };
  function plot1(S, g) {
    const p = S.p, v = S.v;
    if (p.setup === 'compete') { const q = chart(g, [{ c: YE, label: 'your little ones' }, { c: GY, label: 'little ones left alone', dash: [6, 4] }, { c: PB, label: 'your big ones' }], { xmin: 0, xmax: 12, ymin: 0, ymax: 64, xlabel: 'months, from June', ylabel: 'barnacles alive' }); q.P.clip(() => { q.P.line(S.rows.map(r => [r[0], r[3]]), GY, 2.4, [6, 4]); q.P.line(S.rows.map(r => [r[0], r[2]]), PB, 2.4); q.P.line(S.rows.map(r => [r[0], r[1]]), YE, 3); }); q.end(); return; }
    if (p.setup === 'symbiosis') { const q = chart(g, [{ c: YE, label: 'left: guest lifted off' }, { c: PB, label: 'right: guest kept' }], { xmin: 0, xmax: 10, ymin: 20, ymax: 62, xlabel: 'years', ylabel: 'cm round the trunk' }); q.P.clip(() => { q.P.line(S.rows.map(r => [r[0], r[2] * Math.PI]), PB, 4.6); q.P.line(S.rows.map(r => [r[0], r[1] * Math.PI]), YE, 2.2); }); q.end(); return; }
    if (p.setup === 'pattern') { const mk = k => { const H = patRead({ t: 1 }, patS(S, k)).hosts.filter(h => h.when != null).map(h => h.when).sort((a, b) => a - b), o = [[0, 0]]; H.forEach((w, i) => { if (w <= v.u) { o.push([w * 100, i], [w * 100, i + 1]); } }); o.push([v.u * 100, o[o.length - 1][1]]); return o; }, q = chart(g, [{ c: GR, label: 'thorn trees eaten' }, { c: OR, label: 'corals attacked' }], { xmin: 0, xmax: 100, ymin: 0, ymax: 45, xlabel: '% of the time (ten months, or two weeks)', ylabel: 'attacked, of 45' }); q.P.clip(() => { q.P.line(mk('tree'), GR, 2.8); q.P.line(mk('coral'), OR, 2.8); }); q.end(); return; }
    if (p.setup === 'shift') { const q = chart(g, [{ c: GR, label: 'the cactus' }, { c: OR, label: 'the tree' }], { xmin: 0, xmax: 120, ymin: 0, ymax: 12, xlabel: 'years', ylabel: 'metres tall' }); q.P.clip(() => { q.P.line(S.rows.filter(r => r.tree > 0).map(r => [r.t, r.tree]), OR, 2.4); q.P.line(S.rows.filter(r => r.cactus > 0).map(r => [r.t, r.cactus]), GR, 3); }); q.end(); return; }
    const C = { none: GY, fence: BL, food: OR, both: GR }, KS = Object.keys(C).filter(k => squaresOf(p, k).length), mk = p['a' + p.mine], q = chart(g, KS.map(k => ({ c: C[k], label: SQN[k] })), { xmin: 1987, xmax: +p.yto, ymin: 0, ymax: 700, xlabel: 'year (spring)', ylabel: 'hares in a square', xfmt: x => String(Math.round(x)) }); q.P.clip(() => KS.forEach(k => { const D = []; for (let i = 0; i <= (v.t - 1987) * 20 + 1e-6; i++) D.push([1987 + i / 20, popAt(1987 + i / 20)[k]]); if (v.t > 1987) q.P.line(D, C[k], k === mk ? 3.6 : 1.8); POP.hares[k].forEach((n, i) => { if (1987 + i <= v.t + .01) q.P.dot(1987 + i, n, k === mk ? 4 : 2.6, C[k]); }); })); q.end();
  }
  function plot2(S, g) {
    const p = S.p, v = S.v;
    if (p.setup === 'compete') { const B = cmpBands(), q = chart(g, [{ c: YE, label: 'little ones' }, { c: PB, label: 'big ones' }, { c: RD, label: 'your patch', dash: [4, 3] }], { xmin: 0, xmax: 3, ymin: 0, ymax: 64, xlabel: 'metres up the shore', ylabel: 'on 100 places, nobody touching', xfmt: x => x.toFixed(1) }); q.P.clip(() => { q.P.line(B.map(b => [b.height, b.big]), PB, 2.6); q.P.line(B.map(b => [b.height, b.little]), YE, 2.6); q.P.vline(p.height, RD, [4, 3]); }); q.end(); return; }
    if (p.setup === 'symbiosis') { if (!v.done) return waitCard(g, 'What the guest costs or gives the tree: this appears after the ten years.'); if (p.guest !== 'mistletoe') return bars(g, [['left, guest lifted off', symGrowth(symP(p), false) * 10, YE], ['right, guest kept', symGrowth(symP(p), true) * 10, PB]], 11, ' cm'); const q = chart(g, [{ c: OR, label: 'growth of a pine with mistletoe' }, { c: RD, label: 'your pine', dot: 1 }], { xmin: 0, xmax: 6, ymin: 0, ymax: 110, xlabel: 'load of mistletoe, 0 none to 6 heavy', ylabel: '% of a clean pine' }); q.P.clip(() => { q.P.line(SYM.mistletoe.map((m, i) => [i, m * 100]), OR, 2.8); q.P.dot(p.load, SYM.mistletoe[p.load] * 100, 5, RD); }); q.end(); return; }
    if (p.setup === 'pattern') { if (!v.done) return waitCard(g, 'What the guards are worth, side by side: this appears when the run is over.'); const n = (k, u) => patCount({ side: k, guards: u, enemy: true }).hit; return bars(g, [['trees with ants', n('tree', 1), GR], ['trees without', n('tree', 0), '#C8B06A'], ['corals with crabs', n('coral', 1), OR], ['corals without', n('coral', 0), '#E8E0D0']], 45, ' of 45'); }
    if (p.setup === 'shift') { const q = chart(g, [{ c: GR, label: 'what the shade gives the cactus' }, { c: RD, label: 'what the cactus costs the tree' }], { xmin: 0, xmax: 120, ymin: -1.1, ymax: 1.1, xlabel: 'years', ylabel: 'loses · gains', yfmt: x => x > .9 ? 'gain' : x < -.9 ? 'loss' : Math.abs(x) < .01 ? '0' : '', yticks: [-1, 0, 1] }); q.P.clip(() => { q.P.hline(0, GY); q.P.line(S.rows.map(r => [r.t, r.treeToCactus]), GR, 3); q.P.line(S.rows.map(r => [r.t, r.cactusToTree]), RD, 3); }); q.end(); return; }
    const last = clamp(v.t - POP.winter0, 0, 8), W = POP.lynx.map((l, i) => [1988 + i, l, POP.valley[i]]).filter((_, i) => v.t >= 1988 + i - .01), q = chart(g, [{ c: '#E8EEF8', label: 'hares on 1 square km' }, { c: OR, label: 'lynx on 100 square km, × 10' }], { xmin: 1987, xmax: 1996, ymin: 0, ymax: 210, xlabel: 'winter ending in', ylabel: 'the open valley', xfmt: x => String(Math.round(x)) }); void last; q.P.clip(() => { q.P.line(W.map(w => [w[0], w[2]]), '#E8EEF8', 2.4); q.P.line(W.map(w => [w[0], w[1] * 10]), OR, 2.8); W.forEach(w => { q.P.dot(w[0], w[2], 3.2, '#E8EEF8'); q.P.dot(w[0], w[1] * 10, 3.2, OR); }); }); q.end();
  }
  const SIGN = { '+': 'gains', '-': 'loses', 0: 'no change' };
  function readouts(S) {
    const p = S.p, v = S.v, R = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: unit || '', hint: hint || null, flag: flag || null });
    if (p.setup === 'compete') { const c = v.c, d = c.died; return [R('Month', f1(v.t), 'of 12'), R('Your little ones', c.littles, 'of 40 alive', null, 'accent'), R('Left alone', v.u.littles, 'of 40 alive', 'little ones on the right half', 'accent'), R('Your big ones', c.bigs, 'of 60 alive', p.scraped ? 'scraped off' : null), R('Killed by big ones', d.over + d.lifted + d.crushed, '', 'covered ' + d.over + ', lifted ' + d.lifted + ', crushed ' + d.crushed), R('Died otherwise', d.other, '', 'little ones'), R('A little one is', f1(c.sizeLittle), 'mm wide'), R('A big one is', f1(c.sizeBig), 'mm wide')]; }
    if (p.setup === 'symbiosis') return [R('Year', f0(v.t), 'of 10'), R('Left trunk', f1(v.tapeLeft), 'cm round', 'guest lifted off', 'accent'), R('Right trunk', f1(v.tapeRight), 'cm round', 'guest kept', 'accent'), R('Difference', f1(Math.abs(v.tapeLeft - v.tapeRight)), 'cm', Math.abs(v.tapeLeft - v.tapeRight) < .05 ? null : v.tapeLeft > v.tapeRight ? 'left is ahead' : 'left is behind'), R('The guest', S.signs && S.signs.guest ? SIGN[S.signs.guest] : '?', '', v.done ? 'hang a sign on it' : 'after ten years'), R('The tree', S.signs && S.signs.tree ? SIGN[S.signs.tree] : '?', '', v.done ? 'hang a sign on it' : 'after ten years')];
    if (p.setup === 'pattern') { const a = v.sides[0], b = v.sides[1], h = Object.keys(S.hung || {}).length; return [R('Forest', f0(a.days), 'days of 300'), R('Trees eaten', a.hit, 'of 45', a.guarded + ' with ants', p.side === 'tree' ? 'accent' : null), R('Trees alive', a.alive, 'of 45'), R('Reef', f0(b.days), 'days of 14'), R('Corals attacked', b.hit, 'of 45', b.guarded + ' with crabs', p.side === 'coral' ? 'accent' : null), R('Tags hung', h, 'of 4', h === 4 ? 'they fit both worlds' : 'drag them up')]; }
    if (p.setup === 'shift') return [R('Year', f0(v.t), 'of 120'), R('Cactus', v.cactusUp ? (v.cactus < 1 ? f1(v.cactus * 100) : f1(v.cactus)) : 'gone', v.cactusUp ? (v.cactus < 1 ? 'cm' : 'm') : '', v.cactusUp && v.cactus < 1 ? v.seedlings + ' alive of 100' : null, 'accent'), R('Tree', v.treeUp ? f1(v.tree) : 'gone', v.treeUp ? 'm' : ''), R('Dead branches', v.treeUp ? v.deadBranches : '–', v.treeUp ? 'of 40' : '', null, 'accent'), R('Tree with no cactus', v.loneDead, 'of 40', 'dead branches'), R('Shade helps the cactus', v.treeToCactus > .66 ? 'a lot' : v.treeToCactus > .05 ? 'a little' : 'no more'), R('Cactus harms the tree', v.cactusToTree < -.5 ? 'a lot' : v.cactusToTree < -.03 ? 'a little' : 'not now')];
    return [R('Year', Math.floor(v.t + 1e-6), '', v.season), ...[1, 2, 3, 4].map(k => R(PLACE[k][0].toUpperCase() + PLACE[k].slice(1), v.sq[k], v.sq[k] === 1 ? 'hare' : 'hares', SQN[p['a' + k]] + (k === p.mine ? ' · your square' : ''), k === p.mine ? 'accent' : undefined)), R('Lynx', v.lynx, 'in 100 square km')];
  }
  function equation(S) {
    const p = S.p, v = S.v;
    if (p.setup === 'compete') { const c = v.c, d = c.died; return 'little ones: 40 − covered ' + d.over + ' − lifted ' + d.lifted + ' − crushed ' + d.crushed + ' − other ' + d.other + ' = <b>' + c.littles + '</b>'; }
    if (p.setup === 'symbiosis') return 'left ' + f1(v.tapeLeft) + ' cm − right ' + f1(v.tapeRight) + ' cm = <b>' + (v.tapeLeft - v.tapeRight < -.05 ? '−' : '') + f1(Math.abs(v.tapeLeft - v.tapeRight)) + ' cm</b> round the trunk';
    if (p.setup === 'pattern') { const c = patCount(patP(p)), q = v.sides[p.side === 'tree' ? 0 : 1]; void c; return 'attacked with guards ' + q.hitGuarded + ' + attacked without ' + (q.hit - q.hitGuarded) + ' = <b>' + q.hit + ' of 45 ' + PATN[p.side][0] + '</b>'; }
    if (p.setup === 'shift') return 'dead branches: ' + (v.treeUp ? v.deadBranches : 40) + ' here − ' + v.loneDead + ' on a tree with no cactus = <b>' + String((v.treeUp ? v.deadBranches : 40) - v.loneDead).replace('-', '−') + '</b> more';
    return squaresOf(p, 'none').length ? 'your square ' + v.sq[p.mine] + ' ÷ left alone ' + v.none + ' = <b>' + (v.sq[p.mine] / Math.max(1, v.none)).toFixed(1) + ' times</b> as many hares' : 'No square was left alone, so there is <b>nothing to compare with</b>';
  }
  const EQ_NOTE = { compete: 'Every little barnacle is counted: alive, or dead in one of four ways.', symbiosis: 'The twins had the same start. What differs at the end is the guest’s doing.', pattern: 'The same sum works in the forest and on the reef.', shift: 'The tree with no cactus shows what old age and drought do by themselves.', populations: 'Compare your square with the one nobody touched, in the same year.' };
  const PLAIN = { compete: 'where you find a living thing depends on what it can stand <b>and on who else is there</b>', symbiosis: 'ask for each partner: does it gain, lose, or not change? Both gain: <b>mutualism</b>. One gains, one loses: <b>parasitism</b>. One gains, the other has no change: <b>commensalism</b>', pattern: 'home and food in return for protection: <b>the same kind of deal turns up in very different places</b>. Nobody planned it, and nobody agreed to it', shift: 'the same two living things can <b>help each other’s chances at one time and compete at another</b>', populations: 'food <b>and</b> hunters together drive the hares up and down, and the lynx follow about a year later' };
  const is = (...k) => S => k.includes(S.p.setup);
  L.register({
    id: 'g7d-interactions', grade: 7, unit: '7D', topics: ['D4'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Interactions Among Organisms', exams: ['NGSS MS-LS2-2', 'NGSS MS-LS2-A', 'CAST'], weight: 'Core model', is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ compete: 'Sweep the scraper, drag the white square', symbiosis: S.v && S.v.done ? 'Drag a sign to the guest and to the tree' : 'Tap a guest: it comes off the left tree', pattern: S.v && S.v.done ? 'Drag each tag to what it fits' : 'Sweep a net over corals or trees', shift: 'Drag the ring to choose the year of the saw', populations: S.v && S.v.done ? 'Drag the ribbon to a square' : 'Drag fences and food onto the squares' })[S.p.setup] + ' · drag to turn',
<<<<<<< HEAD
    lede: 'Living things push, feed, shelter and hunt each other. Scrape the big barnacles off a <b>tidal rock</b> and see who moves in. Lift a guest off a <b>pine tree</b>: friend, thief, or neither? Find the same deal in a <b>thorn tree and a coral</b>. Watch a <b>cactus and its tree</b> for 120 years. Then fence out the <b>lynx</b>, feed the hares, and find out why they crash.',
=======
    lede: 'Living things push, feed, shelter and hunt each other. Scrape the big barnacles off a <b>tidal rock</b> and see who moves in. Lift a guest off a <b>pine tree</b>: friend, thief, or neither? Find the same deal in a <b>thorn tree and a coral</b>. Watch a <b>cactus and its tree</b> for 120 years. Then fence out the <b>lynx</b> and count the hares.',
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    predict: PREDICT, plain: S => PLAIN[S.p.setup], params: preset({}),
    presets: [
      { name: 'Two halves of a rock', params: preset({}) }, { name: 'Scrape a low patch', params: preset({ scraped: true }) }, { name: 'High up, in the sun', params: preset({ height: 2.7, scraped: false }) }, { name: 'High up, under a roof', params: preset({ height: 2.7, scraped: false, shade: true }) }, { name: 'Let the snails in', params: preset({ scraped: false, snails: true }) },
      { name: 'Lift off the lichen', params: preset({ setup: 'symbiosis' }) }, { name: 'Lift off the mistletoe', params: preset({ setup: 'symbiosis', guest: 'mistletoe' }) }, { name: 'Only a little mistletoe', params: preset({ setup: 'symbiosis', guest: 'mistletoe', load: 2 }) }, { name: 'Take away the root fungus', params: preset({ setup: 'symbiosis', guest: 'fungus' }) },
      { name: 'Crabs on every coral', params: preset({ setup: 'pattern' }) }, { name: 'Corals without crabs', params: preset({ setup: 'pattern', guards: 0 }) }, { name: 'Trees without ants', params: preset({ setup: 'pattern', side: 'tree', guards: 0 }) }, { name: 'No enemy comes', params: preset({ setup: 'pattern', guards: 0, enemy: false }) },
      { name: 'Leave both for 120 years', params: preset({ setup: 'shift', cut: 'none' }) }, { name: 'Seedlings in the open', params: preset({ setup: 'shift', where: 'open', cut: 'none' }) }, { name: 'Cut the tree in year 5', params: preset({ setup: 'shift', cut: 'tree', cutYear: 5 }) }, { name: 'Cut the tree in year 60', params: preset({ setup: 'shift', cut: 'tree', cutYear: 60 }) }, { name: 'Take the cactus in year 40', params: preset({ setup: 'shift', cut: 'cactus', cutYear: 40 }) },
      { name: 'Build the test yourself', params: preset({ setup: 'populations' }) }, { name: 'Fence out the lynx', params: preset({ setup: 'populations', a1: 'fence' }) }, { name: 'One of each', params: preset({ setup: 'populations', a1: 'fence', a3: 'food', a4: 'both', mine: 4 }) }, { name: 'On to 1996', params: preset({ setup: 'populations', a1: 'both', a3: 'fence', yto: 1996 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The patch', when: is('compete'), items: [{ key: 'height', label: 'Height on the shore', min: 0, max: 3, step: .1, unit: 'm', fmt: f1, restructure: true }, { key: 'scraped', type: 'toggle', label: 'Scrape off the big ones', restructure: true }, { key: 'shade', type: 'toggle', label: 'Roof against the sun', restructure: true }, { key: 'snails', type: 'toggle', label: 'Let hunting snails in', restructure: true }] },
      { group: 'The guest', when: is('symbiosis'), items: [{ key: 'guest', type: 'select', label: 'Lift off the left tree', restructure: true, rebuild: true, options: GUEST.map(q => ({ value: q.k, label: q.name })) }, { key: 'load', label: 'How much mistletoe', min: 0, max: 6, step: 1, unit: 'of 6', fmt: f0, restructure: true, when: S => S.p.guest === 'mistletoe' }] },
      { group: 'Guards and enemies', when: is('pattern'), items: [{ key: 'side', type: 'select', label: 'Your question is about', restructure: true, options: [{ value: 'coral', label: 'the corals' }, { value: 'tree', label: 'the thorn trees' }] }, { key: 'guards', label: 'Keep their guards', min: 0, max: 1, step: .2, unit: 'of 45', fmt: v => f0(v * 45), restructure: true }, { key: 'enemy', type: 'toggle', label: 'Enemies come', restructure: true }] },
      { group: 'Where the seeds fall', when: is('shift'), items: [{ key: 'where', type: 'select', label: 'Seedlings come up', restructure: true, options: [{ value: 'under', label: 'under the tree' }, { value: 'open', label: 'in the open' }] }, { key: 'rainy', type: 'select', label: 'Rain', restructure: true, options: [{ value: 'dry', label: 'dry' }, { value: 'usual', label: 'usual' }, { value: 'wet', label: 'wet' }] }] },
      { group: 'Your saw', when: is('shift'), items: [{ key: 'cut', type: 'select', label: 'Take away', restructure: true, rebuild: true, options: [{ value: 'none', label: 'nothing' }, { value: 'tree', label: 'the tree' }, { value: 'cactus', label: 'the cactus' }] }, { key: 'cutYear', label: 'In year', min: 0, max: 95, step: 5, unit: '', fmt: f0, restructure: true, when: S => S.p.cut !== 'none' }] },
      { group: 'The four squares', when: is('populations'), items: [{ key: 'a1', type: 'select', label: 'Front left', restructure: true, options: [{ value: 'none', label: 'nothing' }, { value: 'fence', label: 'fence' }, { value: 'food', label: 'food' }, { value: 'both', label: 'both' }] }, { key: 'a2', type: 'select', label: 'Front right', restructure: true, options: [{ value: 'none', label: 'nothing' }, { value: 'fence', label: 'fence' }, { value: 'food', label: 'food' }, { value: 'both', label: 'both' }] }, { key: 'a3', type: 'select', label: 'Back left', restructure: true, options: [{ value: 'none', label: 'nothing' }, { value: 'fence', label: 'fence' }, { value: 'food', label: 'food' }, { value: 'both', label: 'both' }] }, { key: 'a4', type: 'select', label: 'Back right', restructure: true, options: [{ value: 'none', label: 'nothing' }, { value: 'fence', label: 'fence' }, { value: 'food', label: 'food' }, { value: 'both', label: 'both' }] }] },
      { group: 'The question', when: is('populations'), items: [{ key: 'mine', type: 'select', label: 'Your square', restructure: true, options: [{ value: 1, label: 'front left' }, { value: 2, label: 'front right' }, { value: 3, label: 'back left' }, { value: 4, label: 'back right' }] }, { key: 'yto', type: 'select', label: 'Count until', restructure: true, options: [{ value: 1993, label: '1993' }, { value: 1996, label: '1996' }] }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ compete: 'The two halves, month by month', symbiosis: 'Both trunks, year by year', pattern: 'Two worlds, one graph', shift: 'Who is taller?', populations: 'Hares in four squares' })[S.p.setup], draw: plot1 },
      { title: S => ({ compete: 'The rock that nobody touched', symbiosis: S.p.guest === 'mistletoe' ? 'How much does a thief cost?' : 'Growth in ten years', pattern: 'What are the guards worth?', shift: 'Who gains, who loses?', populations: 'Hares and lynx in the valley' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-LS2-2 · CAST pattern: accounting', params: preset({ scraped: false }), q: 'A patch of rock has 100 places. Big barnacles take 60 and little ones 40. In a year the big ones cover, lift or crush 26 of the little ones, and 6 more die of other causes. How many little ones are left?', predict: { label: 'Little ones left', unit: 'barnacles', tol: .01 }, measure: () => 40 - 26 - 6, working: '40 − 26 − 6 = <b>8</b>. Of the 32 that died, 26 died because of their neighbours.' },
      { source: 'NGSS MS-LS2-2 · CAST pattern: comparing twins', params: preset({ setup: 'symbiosis', guest: 'mistletoe' }), q: 'In ten years a pine with a heavy load of mistletoe grew 5 cm thicker. Its twin without mistletoe grew 10 cm. How many centimetres of growth did the mistletoe cost?', predict: { label: 'Growth lost', unit: 'cm', tol: .01 }, measure: S => (symGrowth(Object.assign(symP(S.p), { guest: 'mistletoe', load: 6 }), false) - symGrowth({ guest: 'mistletoe', load: 6 }, true)) * 10, working: '10 − 5 = <b>5 cm</b>. Half of the growth went to the guest.' },
      { source: 'NGSS MS-LS2-2 · CAST pattern: comparing groups', params: preset({ setup: 'pattern', guards: 0 }), q: 'Of 45 corals with crabs, 8 were attacked. Of 45 corals without crabs, 29 were attacked. How many attacks did the crabs prevent?', predict: { label: 'Prevented', unit: 'attacks', tol: .01 }, measure: () => patCount({ side: 'coral', guards: 0, enemy: true }).hit - patCount({ side: 'coral', guards: 1, enemy: true }).hit, working: '29 − 8 = <b>21</b>. Both groups had 45 corals, so the numbers can be compared directly.' },
      { source: 'NGSS MS-LS2-2 · CAST pattern: rates', params: preset({ setup: 'shift', cut: 'none' }), q: 'A saguaro is 2 m tall and grows 1 m every 10 years. The tree beside it is 6 m tall. After how many years are they the same height?', predict: { label: 'Years', unit: 'years', tol: .01 }, measure: () => (6 - 2) * 10, working: 'It must gain 6 − 2 = 4 m, and 4 × 10 = <b>40 years</b>.' },
      { source: 'NGSS MS-LS2-2 · CAST pattern: ratios', params: preset({ setup: 'populations' }), q: 'In the square left alone there were 133 hares in 1989 and 7 in 1993. How many times fewer is that?', predict: { label: 'Times fewer', unit: '×', tol: .03 }, measure: () => POP.hares.none[2] / POP.hares.none[6], working: '133 ÷ 7 = <b>19</b> times fewer in only four years.' }
    ],
    walkthrough: [
      { title: 'A patch with one thing changed', ask: 'Low on this rock you find only big barnacles. A scientist scrapes them off one patch, again and again. What is that patch for?', reveal: '<b>It changes one thing only.</b> Rock, water and sun stay the same, so any difference must come from the big ones. Now sweep the scraper over your half, make your prediction and run the year. The half left alone shows what happens without you.', params: preset({}) },
      { title: 'And who keeps the big ones out?', ask: 'High up there are hardly any big ones. Here a roof keeps the sun off a high patch. What will happen to the little ones?', reveal: '<b>They are crowded out up here too.</b> The hot sun was what kept the big ones away. Take the roof off to check.', params: preset({ height: 2.7, scraped: false, shade: true }) },
      { title: 'Friend, thief, or neither?', ask: 'The white threads on the roots look like a disease. If you take them away, will the pine grow better?', reveal: '<b>No, it almost stops growing.</b> The threads bring water and minerals, and the tree feeds them sugar. Now try the other two guests and compare the signs.', params: preset({ setup: 'symbiosis', guest: 'fungus' }) },
      { title: 'A forest and a reef', ask: 'Ants guard the thorn tree against insects that eat its leaves. Which animal does the same job for the coral?', reveal: '<b>The small crabs.</b> Run it, then drag the four tags. All of them fit both places: a host, its guard, an enemy, and the pay. The pay is a home and food.', params: preset({ setup: 'pattern' }) },
      { title: 'When can the cactus stand alone?', ask: 'The tree is cut in year 5. Will the young cactus live?', reveal: '<b>No.</b> At five it is about as tall as a fingernail is wide, and it needs shade. Drag the year to 60 and run it again.', params: preset({ setup: 'shift', cut: 'tree', cutYear: 5 }) },
      { title: 'Blame the lynx?', ask: 'The front left square has a fence, and no lynx can enter. Will its hares escape the crash?', reveal: '<b>No: 18 were left, against 7 where nothing was done.</b> Owls and hawks still hunt, and food runs short. Now drag a load of food to the same square.', params: preset({ setup: 'populations', a1: 'fence' }) }
    ],
    quiz: [
      { q: 'Little barnacles live only high on the rock. When the big ones are scraped away, they live low down as well. What does this show?', options: ['They like dry places best', 'The big ones kept them out of the lower rock', 'The water changed', 'They walked down'], answer: 1, why: 'Competition for space, not the water, kept them out. Barnacles are glued down and cannot walk.' },
      { q: 'A bright yellow lichen grows on a pine. How do you find out whether it harms the tree?', options: ['If it grows on a tree it must harm it', 'Look at how bright it is', 'Take it off one tree and compare with a twin that keeps it', 'Ask how old it is'], answer: 2, why: 'Compare two trees that differ in one thing only.' },
      { q: 'Dwarf mistletoe grows into a pine’s branches and drinks from them. The pine grows more slowly. This is…', options: ['mutualism: both gain', 'commensalism: one gains, no change for the other', 'parasitism: one gains, one loses', 'competition for light'], answer: 2, why: 'The guest gains and the tree loses.' },
      { q: 'Ants live in a thorn tree and drive off insects. Crabs live in a coral and drive off sea stars. What is the same?', options: ['The kinds of animals', 'A home and food in return for protection', 'The weather', 'Nothing'], answer: 1, why: 'Different living things, the same pattern: both partners gain.' },
      { q: 'A paloverde tree shades a tiny cactus. A hundred years later the cactus takes the rain before the tree can. What does this show?', options: ['The tree chose badly', 'A relationship can change with time', 'Cacti eat trees', 'Shade is bad for plants'], answer: 1, why: 'The same two can help at one age and compete at another.' },
      { q: 'Hares were fenced off from lynx, but their number still crashed. What is the best conclusion?', options: ['Lynx do not eat hares', 'The fence was too high', 'Lynx are only part of the reason; food and other hunters matter too', 'Hares do not need food'], answer: 2, why: 'With fence and food together the most hares lived through the crash, so both matter.' }
    ],
    notes: '<b>Where this comes from.</b><ul><li><b>Barnacles:</b> J. H. Connell counted them one by one on a shore in Scotland (<i>Ecology</i>, 1961). D. Wethey showed what a roof does (1984). The same two kinds of zones can be seen on rocks in California, with other species.</li><li><b>Pine and mistletoe:</b> growth loss from the US Forest Service. <b>Root fungus:</b> other pines, planted in poor soil in Puerto Rico, over four years (Briscoe, 1959).</li><li><b>Ants and thorn trees:</b> D. Janzen, Mexico (1967). <b>Crabs and corals:</b> McKeon and Moore, Mo’orea near Tahiti (2014): 8 of 45 corals attacked with their big crabs, 29 of 45 without.</li><li><b>Saguaro:</b> heights by age from Saguaro National Park; 1,200 seedlings in the open all died in a year (Turner, 1966); paloverdes near saguaros have more dead wood (McAuliffe, 1984). A few saguaros also grow in California, along the Colorado River.</li><li><b>Hares and lynx:</b> the Kluane project, Yukon, 1986 to 1996.</li></ul>' +
<<<<<<< HEAD
      '<b>What the lab assumes.</b> That snails take the big barnacles first was seen in Scotland, and in California with related kinds; it helps the little ones only a little. Nobody seems to have tested what happens to a tree when its wolf lichen is removed, so we say only “no change that we can measure”. How fast a cactus costs a tree its branches is an estimate. Each square of the Yukon shows one real square, read from a graph, so numbers are good to about five hares. The famous numbers (2, 3 and 11 times as many hares) are averages over many counts, against all the squares left alone; ours are single squares in a single spring. Why extra food did not stop the crash is still being argued about.' +
=======
      '<b>What the lab assumes.</b> That snails take the big barnacles first was seen in Scotland, and in California with related kinds; it helps the little ones only a little. Nobody seems to have tested what happens to a tree when its wolf lichen is removed, so we say only “no change that we can measure”. How fast a cactus costs a tree its branches is an estimate. Each square of the Yukon shows one real square, read from a graph, so numbers are good to about five hares. Why extra food did not stop the crash is still being argued about.' +
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      '<div class="pyq"><em>Misconceptions to catch</em> “Animals live where they like it best.” Others may keep them out. “Anything that grows on a tree harms it.” Compare a tree with and without. “A friend is always a friend.” A relationship can change. “Take the hunter away and the prey grows for ever.” Food runs short, and other hunters come.</div>'
  });
  L.models = L.models || {};
  L.models['g7d-interactions'] = { CMP, cmpNew, cmpStep, cmpRead, cmpAfter, cmpAnswer, cmpLeft, cmpBands, SYM, symNew, symStep, symRead, symGrowth, symAnswer, PAT, patNew, patStep, patRead, patCount, patAnswer, SHI, shiHeight, shiNew, shiStep, shiRead, shiAfter, shiAnswer, shiLive, shiCrossAge, POP, popAt, popNew, popStep, popRead, popCrash, popAnswer, popLeft, SETUPS, PREDICT, preset };
})(window.InsightLab);
