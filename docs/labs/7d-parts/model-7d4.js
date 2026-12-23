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
function patGuarded(p) { return Math.round(PAT.hosts * itClamp(p.guards == null ? 1 : +p.guards, 0, 1)); }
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
  const pick = (from, to, k) => { const m = {}; [...Array(to - from)].map((_, i) => from + i).sort((x, y) => q[x] - q[y]).slice(0, k).forEach((i, r) => { m[i] = (r + 0.5) / k; }); return m; };
  const A = pick(0, c.guarded, c.hitGuarded), B = pick(c.guarded, PAT.hosts, c.hitBare);
  const hosts = q.map((_, i) => { const w = i < c.guarded ? A[i] : B[i]; return { guard: i < c.guarded, hit: w != null && w <= s.t, when: w == null ? null : w }; }), on = p.enemy === false ? 0 : 1;
  return { days: s.t * S.days, hosts, hit: hosts.filter(h => h.hit).length, hitGuarded: hosts.filter(h => h.hit && h.guard).length, guarded: c.guarded,
    lossGuarded: side === 'coral' ? S.lossGuarded * on * s.t : null, lossBare: side === 'coral' ? S.lossBare * on * s.t : null,
    /* trees still alive at the end (whole), coral side null */ alive: side === 'tree' ? Math.round(c.guarded * (on ? 1 - (1 - S.aliveGuarded) * s.t : 1)) + Math.round(c.bare * (on ? 1 - (1 - S.aliveBare) * s.t : 1)) : null };
}
/* how many of the 45 are attacked: 'none' | 'eight' (1-14) | 'twenty' (15-24) | 'thirty' (25-44) | 'all' (never happens) */
function patAnswer(p) { const n = patCount(p).hit; return n === 0 ? 'none' : n < 15 ? 'eight' : n < 25 ? 'twenty' : n < 45 ? 'thirty' : 'all'; }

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
function popStep(s, p, dt) { if (dt > 0) s.t = Math.min(POP.to, s.t + dt); return s; }
function popRead(s, p) { const a = popAt(s.t), k = popSquare(p); return Object.assign(a, { square: k, hares: a[k], white: itClamp(Math.cos(2 * Math.PI * (s.t - 0.85)) * 1.5 + 0.5, 0, 1) /* 1 = winter coat; t.0 is April */ }); }
/* { peak, peakYear, low, lowYear, times } of one square; low = the lowest spring after the peak, up to 1995 */
function popCrash(k) {
  const a = POP.hares[k], i = a.indexOf(Math.max.apply(null, a)), rest = a.slice(i, 9), low = Math.min.apply(null, rest);
  return { peak: a[i], peakYear: POP.from + i, low, lowYear: POP.from + i + rest.indexOf(low), times: a[i] / low };
}
/* 'crash' | 'steady' | 'grow' | 'never': only 'crash' ever comes out, for all four squares. That is the point. */
function popAnswer(p) { const c = popCrash(popSquare(p)), a = POP.hares[popSquare(p)]; return c.peak < 1.5 * a[0] ? 'never' : c.times >= 3 ? 'crash' : c.peakYear === POP.to ? 'grow' : 'steady'; }
