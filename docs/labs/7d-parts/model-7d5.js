/* 7D-5 Disruption and Succession: the model. Plain functions, no drawing.
   xNew(p) -> state, xStep(state, p, dt) changes it and gives it back; p may change while it runs. "estimate" = no source found. */
function dsClamp(x, a, b) { return x < a ? a : x > b ? b : x; }
/* a repeatable "chance" from 0 to 1 */
function dsHash(a, b) { let h = Math.imul(a + 0x9E37 | 0, 374761393) ^ Math.imul(b + 1 | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
function dsLine(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const a = pts[i - 1], b = pts[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); } return pts[pts.length - 1][1]; }

/* ═════════════ D5.1 physical ═════════════ unit: minutes. One hectare = 100 squares of 10 m
   p = { wood:0..1 (dead wood left), damp:0..1, wind:0..40 km/h, dir:0..180 (0 = wind blows with the fire, 180 = against it), fire:bool } */
const PHY = {
  /* fire over needles alone and over needles with much dead wood, at 8 % moisture and 8 km/h of wind among the trunks:
     1.6 and 7.9 chains an hour, flames 1.0 and 4.8 feet (Anderson 1982, INT-GTR-122, models 8 and 10); too damp above 30 and 25 % */
  speed: [0.536, 2.65], flame: [0.305, 1.463], tooDamp: [30, 25], /* m a minute, m, % water */
  driest: 4, dampest: 34, /* % water at damp 0 and 1: estimate */
  under: 0.25, /* share of the open wind that is felt among the trunks: estimate */
  still: 0.25, power: 1.2, /* speed with no wind against speed at 8 km/h, and how it climbs with wind: estimates */
  climb: 476, /* kW for each metre of fire front at which small firs 2 m off the ground catch (Van Wagner 1977, 100 % leaf moisture; from memory) */
  /* seedlings on a hectare after mostly gentle fires: 153,278, 34,870 and 8,601 in summers 1, 2 and 5 (Stephenson et al. 2024, Forest Ecol Manage 562, preprint table 1; 172,599 after a correction).
     A grove burned fiercely: 1,768 in its second summer (same paper) */
  seeds: [153278, 34870, 8601], fierce: 1768,
  giants: 12, giantDies: 0.88, /* large sequoias on the hectare: estimate; share killed where fire reached the crowns: 75-100 % (UC ANR fact sheet) */
};
const PHY_GIANTS = (() => { const o = [...Array(100)].map((_, i) => i).sort((a, b) => dsHash(a, 7) - dsHash(b, 7)); return o.slice(0, PHY.giants); })();
/* "Dead wood makes tall flames, wind bends them forward and hurries them, water in the wood slows them and at last puts them out." */
function phyFlame(p, extraWood, extraDamp) {
  const w = dsClamp((p.wood == null ? 1 : +p.wood) * (extraWood || 1), 0, 1.3), M = dsClamp((PHY.driest + (PHY.dampest - PHY.driest) * dsClamp(+p.damp || 0, 0, 1)) * (extraDamp || 1), 1, 60), mix = a => a[0] + (a[1] - a[0]) * w;
  const x = M / mix(PHY.tooDamp); if (p.fire === false || x >= 1) return { speed: 0, flame: 0, heat: 0, climbs: false };
  const damp = r => 1 - 2.59 * r + 5.11 * r * r - 3.52 * r * r * r, k = Math.max(0, damp(x)) / damp(8 / mix(PHY.tooDamp)); /* Rothermel 1972 */
  const U = dsClamp(+p.wind || 0, 0, 40) * PHY.under * Math.max(0, Math.cos((+p.dir || 0) * Math.PI / 180)), v = PHY.still + (1 - PHY.still) * Math.pow(U / 8, PHY.power);
  const speed = mix(PHY.speed) * v * k, flame = mix(PHY.flame) * Math.pow(v * k * k, 0.46), heat = Math.pow(flame / 0.0775, 1 / 0.46); /* Byram 1959 */
  return { speed, flame, heat, climbs: heat > PHY.climb };
}
const PHY_CACHE = {};
/* the 100 squares: what the fire will do in each (row 0 is the lit edge) */
function phyCells(p) {
  const k = [p.wood == null ? 1 : p.wood, p.damp, p.wind, p.dir, p.fire !== false].join('|'); if (PHY_CACHE[k]) return PHY_CACHE[k];
  const c = [...Array(100)].map((_, i) => { const f = phyFlame(p, 0.75 + 0.5 * dsHash(i, 1), 0.9 + 0.2 * dsHash(i, 2)); return { burns: f.speed > 0, crown: f.climbs, flame: f.flame }; });
  /* fire must walk there: a square burns only if one behind it, or beside one that burns, burns */
  let from = c.slice(0, 10).map(x => x.burns);
  for (let r = 1; r < 10; r++) { const row = c.slice(r * 10, r * 10 + 10), ok = row.map((x, j) => x.burns && from[j]); for (let n = 0; n < 10; n++) row.forEach((x, j) => { if (x.burns && !ok[j] && (ok[j - 1] || ok[j + 1])) ok[j] = true; }); row.forEach((x, j) => { if (!ok[j]) { x.burns = false; x.crown = false; } }); from = ok; }
  /* "Gentle heat opens cones over bare warm soil; where flames reach the crowns the cones burn too." */
  const even = c.reduce((a, x, i) => a + 0.7 + 0.6 * dsHash(i, 4), 0) / 100;
  c.forEach((x, i) => { x.giant = PHY_GIANTS.includes(i); x.dies = x.giant && x.burns && x.crown && dsHash(i, 3) < PHY.giantDies; x.seedlings = !x.burns ? 0 : Math.round((x.crown ? PHY.fierce / PHY.seeds[1] : 1) * PHY.seeds[0] / 100 * (0.7 + 0.6 * dsHash(i, 4)) / even); });
  return (PHY_CACHE[k] = c);
}
/* minutes until the front has crossed the hectare; Infinity if it does not burn */
function phyMinutes(p) { const f = phyFlame(p); return f.speed > 0 ? 100 / f.speed : Infinity; }
function phyNew(p) { return { t: 0, front: 0 }; } /* front: m from the lit edge */
function phyStep(s, p, dt) { if (dt > 0 && s.front < 100) { const v = phyFlame(p).speed; if (v > 0) { const d = Math.min(dt, (100 - s.front) / v); s.t += d; s.front = Math.min(100, s.front + v * d); } else s.out = true; } return s; }
/* summer: 1, 2 or 5 (whole or part) after the fire: how many seedlings of each 100 of the first summer are left */
function phyLeft(summer) { const a = PHY.seeds; return Math.exp(dsLine([[1, 0], [2, Math.log(a[1] / a[0])], [5, Math.log(a[2] / a[0])]], summer)); }
function phyRead(s, p, summer) {
  const c = phyCells(p), f = phyFlame(p), n = Math.round(s.front / 10 * 10) / 10, hit = c.map((x, i) => x.burns && Math.floor(i / 10) < n), y = phyLeft(summer || 1), done = s.front >= 100 || s.out || p.fire === false;
  const dead = c.filter((x, i) => hit[i] && x.dies).length;
  return { t: s.t, front: s.front, flame: f.flame, speed: f.speed, done: !!done, burned: hit.filter(Boolean).length, crowned: c.filter((x, i) => hit[i] && x.crown).length, giants: PHY.giants - dead, giantsDead: dead,
    seedlings: done ? Math.round(c.reduce((a, x, i) => a + (hit[i] ? x.seedlings : 0), 0) * y) : 0, cells: c, woodLeft: c.reduce((a, x, i) => a + (hit[i] ? 0.15 : 1), 0) / 100 * (p.wood == null ? 1 : +p.wood) /* what is left to burn next time: estimate */ };
}
function phyAfter(p, summer) { const f = phyMinutes(p); return phyRead({ t: f === Infinity ? 0 : f, front: f === Infinity ? 0 : 100, out: f === Infinity }, p, summer); }
/* baby sequoias next summer, whole hectare: 'none' (under 50) | 'hundreds' (50-1,500) | 'thousands' (to 60,000) | 'huge' (more) */
function phyAnswer(p) { const n = phyAfter(p, 1).seedlings; return n < 50 ? 'none' : n < 1500 ? 'hundreds' : n < 60000 ? 'thousands' : 'huge'; }

/* ═════════════ D5.2 biological ═════════════ unit: calendar years 1945..2020. A forest in northern Guam; Rota beside it has no snake
   p = { search:0..1 (crates searched), act:year or null, tool:'none'|'traps'|'mice'|'fence', season:'wet'|'dry' } */
const BIO = {
  from: 1945, to: 2020, tick: 1 / 20,
  arrive: 5, /* years after 1945 for a pair to get ashore unsearched: about 1950 (USGS) */
  walk: 10, /* years for the snakes to spread north to this forest, 1.6 km a year (Wiles et al. 2003): distance is an estimate */
  found: 0.8, /* a searcher finds 80 of 100 hidden snakes (Guam dog teams with an observer watching: "Effectiveness of the detector dogs...", Pacific Conservation Biology 4:256, 1998) */
  first: 0.001, grow: 0.45, now: 35, peak: 40, /* snakes on a hectare: 20-49 measured 1985-92, 50-100 likely at the peak (Wiles et al. 2003). first, grow: estimates */
  eat: 0.0035, /* how fast the easy prey runs out: estimate */
  regrow: 0.4, /* birds, a year: estimate */
  kill: { traps: 0.15, mice: 0.38 }, plot: 55, /* extra snake deaths a year: estimates; hectares of the real test plots (ESTCP) */
  /* native forest birds of Guam: n = seen on one count at Pajon Basin 1981-82, last = last seen wild (Wiles et al. 2003, tables 1 and 3); rail and swiftlet n: estimates.
     risk: worked out so that each kind goes in its real year. spiders: eats insects and spiders */
  birds: [
    { name: 'bridled white-eye', n: 54, last: 1984, risk: 0, spiders: 1 }, { name: 'rufous fantail', n: 36, last: 1984, risk: 0, spiders: 1 }, { name: 'Guam flycatcher', n: 11, last: 1984, risk: 0, spiders: 1 },
    { name: 'Mariana fruit-dove', n: 9, last: 1985, risk: 0, spiders: 0 }, { name: 'white-throated ground-dove', n: 3, last: 1986, risk: 0, spiders: 0 }, { name: 'Micronesian honeyeater', n: 16, last: 1986, risk: 0, spiders: 1 },
    { name: 'Guam rail', n: 10, last: 1987, risk: 0, spiders: 0 }, { name: 'Micronesian kingfisher', n: 15, last: 1988, risk: 0, spiders: 1 },
    /* these three lived on, a few of each, where snakes are few: in towns, caves and one corner of the north. few: estimates; the starling eats mostly fruit */
    { name: 'Mariana crow', n: 14, last: null, risk: 0.03, spiders: 0, few: 2 }, { name: 'Micronesian starling', n: 76, last: null, risk: 0.05, spiders: 0, few: 3 }, { name: 'Mariana swiftlet', n: 40, last: null, risk: 0.03, spiders: 0, few: 8 }],
  /* webs on 10 m of path: 18.37 on Guam, 0.45 on islands with birds in the wet season; 26.19 on Guam in the dry season, 2.3 times the others (Rogers et al. 2012, PLoS ONE 7:e43446) */
  webs: { wet: [0.45, 18.37], dry: [26.19 / 2.3, 26.19] },
};
/* "It takes two snakes to start: search half the crates and it only comes later; search them all and it hardly ever comes." */
/* year the first pair gets ashore */
function bioArrival(p) { const miss = 1 - BIO.found * dsClamp(+p.search || 0, 0, 1); return BIO.from + BIO.arrive / (miss * miss); }
function bioSnakeRate(S, prey, kill) { return BIO.grow * S * (1 - S / (BIO.now + BIO.peak * prey)) - kill * S; }
/* find each bird's risk so that it is last seen in its real year */
(() => { const h = BIO.tick, path = []; let S = 0, prey = 1; for (let i = 0; i < 75 / h; i++) { if (BIO.from + i * h >= 1950 + BIO.walk && S === 0) S = BIO.first; path.push(S); prey += -BIO.eat * S * prey * h; S += bioSnakeRate(S, prey, 0) * h; }
  BIO.birds.forEach(b => { if (!b.last) return; let lo = 0.001, hi = 2; for (let k = 0; k < 40; k++) { const a = (lo + hi) / 2; let n = b.n, y = 9999; for (let i = 0; i < path.length; i++) { n += (BIO.regrow * n * (1 - n / b.n) - a * path[i] * n) * h; if (n < 0.5) { y = BIO.from + (i + 1) * h; break; } } if (y > b.last + 0.9) lo = a; else hi = a; } b.risk = (lo + hi) / 2; }); })();
function bioNew(p) { return { t: BIO.from, tick: 0, snakes: 0, prey: 1, birds: BIO.birds.map(b => b.n), plot: null, arrived: null, here: false }; }
/* "Snakes eat eggs and birds by night faster than the birds can raise young, so kind after kind is gone; with fewer hunters, more spiders spin." */
function bioStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(BIO.to, s.t + dt); const h = BIO.tick, end = Math.floor((s.t - BIO.from) / h + 1e-6);
  while (s.tick < end) {
    const y = BIO.from + s.tick * h, on = p.act != null && y >= +p.act, kill = on && BIO.kill[p.tool] || 0;
    if (s.arrived == null && y >= bioArrival(p) - 1e-9) s.arrived = y;
    if (s.arrived != null && !s.here && y >= s.arrived + BIO.walk) { s.here = true; s.snakes = BIO.first; }
    const S = s.snakes; s.prey += -BIO.eat * S * s.prey * h; s.snakes = Math.max(0, S + bioSnakeRate(S, s.prey, kill) * h); if (kill && s.snakes < BIO.first / 2) s.snakes = 0;
    s.birds = s.birds.map((n, i) => { if (n <= 0) return 0; const b = BIO.birds[i], m = n + (BIO.regrow * n * (1 - n / b.n) - b.risk * S * n) * h; return b.few ? Math.max(b.few, m) : m < 0.5 ? 0 : m; });
    if (on && p.tool === 'fence') { if (!s.plot) s.plot = s.birds.slice(); else s.plot = s.plot.map((n, i) => n > 0 ? n + BIO.regrow * n * (1 - n / BIO.birds[i].n) * h : 0); }
    s.tick++;
  }
  return s;
}
function bioWebs10(share, season) { const w = BIO.webs[season === 'dry' ? 'dry' : 'wet']; return w[0] * Math.pow(w[1] / w[0], 1 - share); }
function bioShare(birds) { let a = 0, b = 0; BIO.birds.forEach((x, i) => { if (x.spiders) { a += birds[i]; b += x.n; } }); return a / b; }
/* whole birds of each kind; whole webs on a 45 m walk (Rota: 2 in the wet season) */
function bioRead(s, p) {
  const B = s.birds, w = bioWebs10(bioShare(B), p.season), r = bioWebs10(1, p.season);
  return { t: s.t, arrived: s.arrived, snakes: s.snakes, birds: B.map(n => Math.round(n)), total: B.reduce((a, n) => a + Math.round(n), 0), kinds: B.filter(n => n > 0).length, allKinds: B.length,
    webs: Math.round(w * 4.5), websRota: Math.round(r * 4.5), times: w / r, rotaBirds: BIO.birds.map(b => b.n), plotBirds: s.plot && s.plot.map(n => Math.round(n)), plotKinds: s.plot ? s.plot.filter(n => n > 0).length : null, plotWebs: s.plot ? Math.round(bioWebs10(bioShare(s.plot), p.season) * 4.5) : null };
}
const BIO_CACHE = {};
function bioAfter(p, year) {
  const y = year == null ? 1990 : year, k = [p.search, p.act, p.tool, p.season, y].join('|');
  if (!BIO_CACHE[k]) BIO_CACHE[k] = bioRead(bioStep(bioNew(p), p, y - BIO.from), p); return BIO_CACHE[k];
}
/* webs on Guam against Rota in `year` (1990 if left out): 'same' (under 1.5 times) | 'twice' (to 4) | 'ten' (to 20) | 'forty' (more). 'fewer' never happens */
function bioAnswer(p, year) { const x = bioAfter(p, year).times; return x < 1.5 ? 'same' : x < 4 ? 'twice' : x < 20 ? 'ten' : 'forty'; }
/* true when 1990 looks better than 1990 did in truth, but 2020 is just as bad: the snake only came later. The stage must run on to 2020 */
function bioOnlyLater(p) { return bioAnswer(p, 1990) !== 'forty' && bioAnswer(p, 2020) === 'forty'; }

/* ═════════════ D5.3 argue ═════════════ no clock: findings are turned over one by one
   p = { island:'cruz'|'catalina', found:[ids], claim:'disease'|'hunger'|'hunter'|null }
   +1 = what this claim said you would find, -1 = what it said you would not, 0 = says nothing. weak = the source itself is thin */
const ARG = {
  claims: ['disease', 'hunger', 'hunter'],
  cruz: {
    count: { text: '1,312 foxes in 1993, 133 in 1999', disease: 1, hunger: 1, hunter: 1, src: 'US Fish and Wildlife Service 2004, 69 FR 10335 (Roemer). The Park Service gives 1,465 in 1994 and 55 in 2000' },
    carcass: { text: '21 of 29 dead foxes had been killed by golden eagles', disease: -1, hunger: 0, hunter: 1, src: 'National Park Service' },
    blood: { text: 'No fox tested between 1994 and 1997 had met distemper', disease: -1, hunger: 0, hunter: 0, src: '69 FR 10335 (Roemer et al. 2001)', note: 'More than half (58 %) had met another germ, adenovirus. And a clean test cannot show foxes that caught distemper and died.' },
    food: { text: 'Nobody found signs of a food shortage; on the next island but one, mice rose from 400 to 1,000 on a hectare', disease: 0, hunger: -1, hunter: 0, weak: true, src: '69 FR 10335; mice: Coonan et al. 2005, San Miguel Island', note: 'No count of mice on Santa Cruz itself was found.' },
    newcomer: { text: 'Golden eagles, rarely seen before, now nest on the island', disease: 0, hunger: 0, hunter: 1, src: 'National Park Service' },
  },
  catalina: {
    count: { text: '1,342 foxes about 1990; in 1999 about 95 of 100 were lost on the eastern side', disease: 1, hunger: 1, hunter: 1, src: 'Timm et al. 2009, J Wildl Dis 45:333' },
    carcass: { text: 'The one dead fox that was found had died of distemper', disease: 1, hunger: 0, hunter: -1, weak: true, src: '69 FR 10335 (Timm et al. 2000)', note: 'One fox only.' },
    blood: { text: '9 of 10 eastern foxes had met distemper after the crash; 4 of 19 the year before', disease: 1, hunger: 0, hunter: 0, src: 'Timm et al. 2009' },
    food: { text: 'Food on this island is like that on the others', disease: 0, hunger: -1, hunter: 0, weak: true, src: '69 FR 10335, about earlier years' },
    newcomer: { text: 'The germ matches one in mainland raccoons; golden eagles were not a problem here', disease: 1, hunger: 0, hunter: -1, src: 'Timm et al. 2009; University of California release 2001' },
  },
};
const ARG_IDS = ['count', 'carcass', 'blood', 'food', 'newcomer'];
/* for each claim: how many findings fit it, speak against it, and fit it alone */
function argTally(p) {
  const F = ARG[p.island === 'catalina' ? 'catalina' : 'cruz'], out = {}, ids = (p.found || []).filter((x, i, a) => F[x] && a.indexOf(x) === i);
  ARG.claims.forEach(c => { out[c] = { fits: ids.filter(i => F[i][c] > 0).length, against: ids.filter(i => F[i][c] < 0).length, alone: ids.filter(i => F[i][c] > 0 && ARG.claims.every(d => d === c || F[i][d] <= 0)).length }; });
  return out;
}
/* "A claim is ready when a finding fits it alone, nothing speaks against it, and each of the other claims has failed at least once." */
function argReady(p) { const t = argTally(p); return ARG.claims.filter(c => t[c].alone > 0 && !t[c].against && ARG.claims.every(d => d === c || t[d].against > 0))[0] || null; }
function argNew(p) { return { found: [] }; }
/* turn over one more finding (dt is not used); p.next = its id */
function argStep(s, p) { if (p.next && ARG_IDS.includes(p.next) && !s.found.includes(p.next)) s.found.push(p.next); return s; }
/* signing: 'ready' | 'shared' (only findings that fit several claims) | 'open' (another claim has not failed yet) | 'against' (a finding speaks against it) | 'empty'. rivals: claims still standing */
function argSign(p) {
  const t = argTally(p), c = p.claim; if (!c || !(p.found || []).length) return { result: 'empty', rivals: ARG.claims.slice() };
  const rivals = ARG.claims.filter(d => d !== c && !t[d].against), r = t[c].against ? 'against' : !t[c].alone ? 'shared' : rivals.length ? 'open' : 'ready'; return { result: r, rivals };
}
function argRead(s, p) { const q = Object.assign({}, p, { found: s.found }), F = ARG[p.island === 'catalina' ? 'catalina' : 'cruz']; return { found: s.found.slice(), tally: argTally(q), ready: argReady(q), sign: argSign(q), weak: s.found.filter(i => F[i].weak), cards: s.found.map(i => Object.assign({ id: i }, F[i])) }; }
/* 'disease' | 'hunger' (never ready on either island) | 'hunter' | 'cannot' */
function argAnswer(p) { return argReady(p) || 'cannot'; }

/* ═════════════ D5.4 succession ═════════════ unit: calendar years 1963..2015. Counts, not a model, while all three doors are open
   p = { sea:bool, wind:bool, birds:bool } (left out = open; may be opened or closed in any year) */
const SUC = {
  from: 1963, to: 2015,
  /* kinds of plants found so far, and alive that year, 1965-2013: read off figure 3 of Magnusson et al. 2014, Biogeosciences 11:5521 (+-0.2). 2015: 74 and 64 (Magnusson & Wasowicz 2022) */
  found: [1, 2, 4, 4, 5, 6, 7, 11, 12, 12, 18, 18, 19, 21, 21, 21, 21, 21, 21, 21, 21, 22, 24, 24, 24, 28, 31, 34, 38, 41, 44, 49, 51, 53, 54, 54, 55, 56, 59, 59, 59, 63, 68, 68, 68, 68, 69, 69, 69, 71, 74],
  alive: [1, 2, 4, 3, 4, 4, 6, 10, 12, 10, 13, 11, 10, 13, 13, 13, 11, 11, 11, 11, 11, 14, 17, 18, 18, 23, 25, 27, 30, 34, 35, 44, 45, 47, 45, 47, 46, 50, 53, 54, 50, 56, 64, 62, 60, 60, 58, 59, 58, 61, 64],
  /* how they came: figure 4 of the same paper (+-1). 2014 is filled in between; birds = all the rest */
  sea: [1, 2, 4, 4, 4, 4, 4, 5, 5, 5, 5, 5, 6, 6], /* then 6 to the end */
  wind: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 4, 4, 4, 4, 5, 6, 6, 7, 8, 8, 8, 8, 9, 9, 9, 9, 11, 11, 11, 11, 12, 12, 12, 12, 12],
  gulls: 1986, area: [[1963, 0.2], [1967, 2.65], [2014, 1.31], [2015, 1.30]], /* km2; 1963 estimate */
  green: [[1986, 0], [2012, 12.1], [2015, 13]], /* ha of thick green round the gulls: 12.1 in 2012 (2014 paper), straight line between: estimate */
  /* one square, 10 x 10 m, 2012-13: inside the gull ground, outside it, old puffin island, old island without seabirds (2014 paper, tables 2 and 3) */
  frame: { gulls: { cover: 90, kinds: 7.7 }, bare: { cover: 7, kinds: 4.4 }, puffinIsland: { cover: 88, kinds: 6 }, oldIsland: { cover: 69, kinds: 18 } },
};
function sucAt(a, year) { return a[dsClamp(Math.floor(year + 1e-9) - 1965, 0, a.length - 1)]; }
/* new kinds that came through each door in this year */
function sucNewKinds(year) {
  if (year < 1965) return { sea: 0, wind: 0, birds: 0 };
  const d = a => sucAt(a, year) - (year > 1965 ? sucAt(a, year - 1) : 0), sea = d(SUC.sea), wind = d(SUC.wind); return { sea, wind, birds: d(SUC.found) - sea - wind };
}
function sucNew(p) { return { t: SUC.from, year: SUC.from, sea: 0, wind: 0, birds: 0, soil: true }; }
/* "Every year some seeds come by sea, wind or bird. Bare lava feeds only a few; where gulls nest their droppings feed the ground, and light seeds can live too." */
function sucStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(SUC.to, s.t + dt);
  while (s.year < Math.floor(s.t + 1e-6)) { s.year++; const n = sucNewKinds(s.year), b = p.birds !== false; if (s.year >= SUC.gulls && !b) s.soil = false;
    if (p.sea !== false) s.sea += n.sea; if (b) s.birds += n.birds;
    if (p.wind !== false && (s.year < SUC.gulls || b)) s.wind += n.wind; } /* without gull ground the light seeds that came after 1986 find no food: our what-if */
  return s;
}
/* alive: of the kinds found, the same share lives on as in the real count; without gulls, the share of 1985 */
function sucRead(s, p) {
  const y = Math.max(1965, s.year), found = s.sea + s.wind + s.birds, real = sucAt(SUC.found, y), at = p.birds === false ? Math.min(y, 1985) : y, share = sucAt(SUC.alive, at) / sucAt(SUC.found, at), g = p.birds !== false && s.year >= SUC.gulls;
  return { t: s.t, year: s.year, found: s.year < 1965 ? 0 : found, alive: s.year < 1965 ? 0 : Math.round(found * share), bySea: s.sea, byWind: s.wind, byBirds: s.birds, isReal: s.year < 1965 || found === real, area: dsLine(SUC.area, s.t), green: g ? dsLine(SUC.green, s.t) : 0, gulls: g };
}
function sucAfter(p, year) { return sucRead(sucStep(sucNew(p), p, year - SUC.from), p); }
/* new kinds found from the end of 1985 to 1995: 'none' | 'few' (1-9) | 'many' (10 or more). 'die' never happens */
function sucAnswer(p) { const n = sucAfter(p, 1995).found - sucAfter(p, 1985).found; return n < 1 ? 'none' : n < 10 ? 'few' : 'many'; }

/* ═════════════ D5.5 timescales ═════════════ unit: calendar years 2010..2110. Elwha River, below both dams
   p = { steps:1..10 (10 = as it was really done), year: the date you look } */
const TIM = {
  from: 2010, to: 2110, tick: 1 / 100, start: 2011.7, last: 3, /* years the breaking took, September 2011 to August 2014 */
  share: [0.25, 0.5, 0.25], /* of the mud in each third: it peaked in the second year (USGS); the shares are estimates */
  mud: 20, /* million tons, "over 20" */ tail: 0.2, /* years for the loose mud to wash through: estimate */
  grow: 7, seed: 0.05, hurt: 2.2, /* insects: estimates, set to the counts below */
  kindsBack: 4, kindsHurt: 0.12, /* the mix of kinds: estimates, set to the counts below */
  /* insects on a square metre and kinds in a sample, summers, lowest part of the river: worked out by me from the raw counts of Morley et al. 2026
     (USGS data doi:10.5066/P13LNRZF), averages of 4-13 samples. before = 30 samples, 2004-06 */
  counts: { before: { insects: 4726, kinds: 36.9, caddis: 369 }, years: [2011, 2012, 2013, 2014, 2015, 2016, 2017], insects: [4554, 186, 112, 148, 4031, 8721, 1817], kinds: [26, 15.2, 9.6, 20.1, 17, 20.8, 27.2], caddis: [46, 4, 1, 1, 16, 19, 17] },
  beach: 26.8, /* ha the river mouth gained, 2011-18 (USGS vegetation study); about 60 ha with the part under water */ lake: 290, /* ha of lake floor laid bare */
};
function timSteps(p) { return dsClamp(Math.round(p.steps == null ? 10 : +p.steps), 1, 10); }
/* mud let go, million tons a year: fewer steps, the same mud in a shorter time (estimate) */
function timRelease(t, p) { const d = TIM.last * timSteps(p) / 10; const x = (t - TIM.start) / d; return x < 0 || x >= 1 ? 0 : TIM.mud / d * 3 * TIM.share[Math.floor(3 * x)]; }
function timNew(p) { return { t: TIM.from, tick: 0, loose: 0, gone: 0, insects: 1, kinds: 1, peak: 0 }; }
/* "Mud fills the gaps between stones and smothers the insects; when it has washed away, a few survivors and drifters fill the river again. Slow-growing kinds take much longer." */
function timStep(s, p, dt) {
  if (!(dt > 0)) return s; s.t = Math.min(TIM.to, s.t + dt); const h = TIM.tick, end = Math.floor((s.t - TIM.from) / h + 1e-6);
  while (s.tick < end) {
    const y = TIM.from + (s.tick + 0.5) * h, out = s.loose * -Math.expm1(-h / TIM.tail), m = out / h; s.loose += timRelease(y, p) * h - out; s.gone += out; s.peak = Math.max(s.peak, m);
    const a = TIM.grow * (1 - s.insects) - TIM.hurt * m; s.insects = Math.max(0, s.insects * Math.exp(a * h) + TIM.seed * (1 - s.insects) * h);
    s.kinds += ((1 - s.kinds) / TIM.kindsBack - TIM.kindsHurt * m * s.kinds) * h; s.tick++;
  }
  return s;
}
/* stone: whole insects under the stone that held 100 before; kinds: whole kinds of 37. green: share of the old lake floor under plants; trees: m (estimates, but bare ground was gone on a mud plot by July 2015) */
function timRead(s, p) {
  const end = TIM.start + TIM.last * timSteps(p) / 10, a = Math.max(0, s.t - end);
  return { t: s.t, insects: s.insects, stone: Math.round(100 * s.insects), kinds: Math.round(TIM.counts.before.kinds * s.kinds), mud: s.loose / TIM.tail, mudPeak: s.peak, mudGone: s.gone, damUp: s.t < TIM.start ? 1 : Math.max(0, 1 - (s.t - TIM.start) / (end - TIM.start)), flood: timSteps(p) <= 2 && s.t >= TIM.start && s.t < TIM.start + 1 /* a lake let go at once: estimate */,
    beach: TIM.beach * Math.min(1, s.gone / TIM.mud), lake: s.t < TIM.start, green: 1 - Math.exp(-a / 1.5), trees: 35 * (1 - Math.exp(-a / 40)) };
}
const TIM_CACHE = {};
function timAfter(p, year) { const y = year == null ? (p.year == null ? 2017.6 : +p.year) : year, k = timSteps(p) + '|' + y; if (!TIM_CACHE[k]) TIM_CACHE[k] = timRead(timStep(timNew(p), p, y - TIM.from), p); return TIM_CACHE[k]; }
/* insects under the stone on the date you look, where there were 100: 'five' (under 20) | 'fifty' (20-74) | 'before' (75 or more) */
function timAnswer(p) { const n = timAfter(p).stone; return n < 20 ? 'five' : n < 75 ? 'fifty' : 'before'; }
/* the mix of kinds on that date: 'same' (nine tenths or more) | 'different' */
function timKindsAnswer(p) { return timAfter(p).kinds >= 0.9 * TIM.counts.before.kinds ? 'same' : 'different'; }
