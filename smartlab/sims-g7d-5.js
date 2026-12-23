/* ============================================================
   GRADE 7 · UNIT D · MATTER AND ENERGY IN ECOSYSTEMS
   7D-5  Disruption and Succession
   (D5.1 A sudden push from outside · D5.2 A new species · D5.3 Arguing from evidence ·
    D5.4 How life starts on bare ground · D5.5 It depends how long you watch)

   Five experiments, drawn in GL3 with the living things of a3-g7d.js:
     physical     one hectare of giant sequoias, a rake, a wind and a torch
     biological   the snake that got to Guam, every forest bird drawn, and the spiders' webs
     argue        who is killing the island foxes? five findings, three claims
     succession   Surtsey, an island born in 1963: three doors for life to come in by
     timescales   the Elwha dam comes down: the same river stone turned over at different dates
   The models come first and load without a page (the tests run them in a bare VM); only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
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
<<<<<<< HEAD
/* how many rows of 10 m the fire has to cross before it reaches square i. dir over 90: lit at the far edge, so it creeps against the wind */
function phyRow(p, i) { const r = Math.floor(i / 10); return (+p.dir || 0) > 90 ? 9 - r : r; }
/* the 100 squares: what the fire will do in each */
=======
/* the 100 squares: what the fire will do in each (row 0 is the lit edge) */
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
function phyCells(p) {
  const k = [p.wood == null ? 1 : p.wood, p.damp, p.wind, p.dir, p.fire !== false].join('|'); if (PHY_CACHE[k]) return PHY_CACHE[k];
  const c = [...Array(100)].map((_, i) => { const f = phyFlame(p, 0.75 + 0.5 * dsHash(i, 1), 0.9 + 0.2 * dsHash(i, 2)); return { burns: f.speed > 0, crown: f.climbs, flame: f.flame }; });
  /* fire must walk there: a square burns only if one behind it, or beside one that burns, burns */
<<<<<<< HEAD
  const far = (+p.dir || 0) > 90, at = r => far ? 9 - r : r; let from = c.slice(at(0) * 10, at(0) * 10 + 10).map(x => x.burns);
  for (let r = 1; r < 10; r++) { const row = c.slice(at(r) * 10, at(r) * 10 + 10), ok = row.map((x, j) => x.burns && from[j]); for (let n = 0; n < 10; n++) row.forEach((x, j) => { if (x.burns && !ok[j] && (ok[j - 1] || ok[j + 1])) ok[j] = true; }); row.forEach((x, j) => { if (!ok[j]) { x.burns = false; x.crown = false; } }); from = ok; }
=======
  let from = c.slice(0, 10).map(x => x.burns);
  for (let r = 1; r < 10; r++) { const row = c.slice(r * 10, r * 10 + 10), ok = row.map((x, j) => x.burns && from[j]); for (let n = 0; n < 10; n++) row.forEach((x, j) => { if (x.burns && !ok[j] && (ok[j - 1] || ok[j + 1])) ok[j] = true; }); row.forEach((x, j) => { if (!ok[j]) { x.burns = false; x.crown = false; } }); from = ok; }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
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
<<<<<<< HEAD
  const c = phyCells(p), f = phyFlame(p), n = Math.round(s.front / 10 * 10) / 10, hit = c.map((x, i) => x.burns && phyRow(p, i) < n), y = phyLeft(summer || 1), done = s.front >= 100 || s.out || p.fire === false;
=======
  const c = phyCells(p), f = phyFlame(p), n = Math.round(s.front / 10 * 10) / 10, hit = c.map((x, i) => x.burns && Math.floor(i / 10) < n), y = phyLeft(summer || 1), done = s.front >= 100 || s.out || p.fire === false;
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  const dead = c.filter((x, i) => hit[i] && x.dies).length;
  return { t: s.t, front: s.front, flame: f.flame, speed: f.speed, done: !!done, burned: hit.filter(Boolean).length, crowned: c.filter((x, i) => hit[i] && x.crown).length, giants: PHY.giants - dead, giantsDead: dead,
    seedlings: done ? Math.round(c.reduce((a, x, i) => a + (hit[i] ? x.seedlings : 0), 0) * y) : 0, cells: c, woodLeft: c.reduce((a, x, i) => a + (hit[i] ? 0.15 : 1), 0) / 100 * (p.wood == null ? 1 : +p.wood) /* what is left to burn next time: estimate */ };
}
function phyAfter(p, summer) { const f = phyMinutes(p); return phyRead({ t: f === Infinity ? 0 : f, front: f === Infinity ? 0 : 100, out: f === Infinity }, p, summer); }
/* baby sequoias next summer, whole hectare: 'none' (under 50) | 'hundreds' (50-1,500) | 'thousands' (to 60,000) | 'huge' (more) */
function phyAnswer(p) { const n = phyAfter(p, 1).seedlings; return n < 50 ? 'none' : n < 1000 ? 'hundreds' : n < 60000 ? 'thousands' : 'huge'; }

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
<<<<<<< HEAD
function bioAnswer(p, year) { const x = bioAfter(p, year).times; return x < 1.5 ? 'same' : x < 4 ? 'twice' : x < 25 ? 'ten' : 'forty'; }
/* true when 1990 looks better than 1990 did in truth, but 2020 is just as bad: the snake only came later. The stage must run on to 2020 */
function bioOnlyLater(p) { return bioAnswer(p, 1990) !== 'forty' && bioAnswer(p, 2020) === 'forty'; }

/* ═════════════ D5.3 argue ═════════════ no clock: findings are opened one by one
   p = { island:'cruz'|'catalina', found:[ids], claim:'disease'|'hunger'|'hunter'|null }
   -1 = this claim cannot explain the finding, +1 = it says you would find just this, 0 = it can live with it. weak = the source itself is thin
   (checked against US Fish and Wildlife Service 2004, 69 FR 10335, and Timm et al. 2009: docs/labs/7d.md, Numbers for the second look at 7D-5) */
const ARG = {
  claims: ['disease', 'hunger', 'hunter'],
  cruz: {
    count: { text: 'About 1,300 foxes in 1993. About 130 in 1999', disease: 1, hunger: 1, hunter: 1, src: 'US Fish and Wildlife Service 2004, 69 FR 10335 (Roemer)' },
    carcass: { text: 'Of 21 fox deaths that were studied, 19 were the work of golden eagles: holes from claws, eagle feathers', disease: -1, hunger: -1, hunter: 1, src: '69 FR 10335, 1994 to 1997' },
    blood: { text: 'None of the living foxes tested had met distemper, a deadly dog disease', disease: 0, hunger: 0, hunter: 0, weak: true, src: '69 FR 10335 (Roemer et al. 2001)', note: 'But foxes that died of it could not be tested.' },
    food: { text: 'Of 16 foxes with radio collars, the light ones did not die more often than the heavy ones', disease: 0, hunger: -1, hunter: 0, weak: true, src: 'Roemer 1999, in Coonan et al. 2005', note: 'Only 16 foxes.' },
    newcomer: { text: 'Golden eagles, only visitors before, have begun to live on the island', disease: 0, hunger: 0, hunter: 1, src: '69 FR 10335', note: 'Being there is not proof that they kill foxes.' },
  },
  catalina: {
    count: { text: 'In the east 95 of every 100 foxes vanished in about a year. In the west they lived on', disease: 1, hunger: 1, hunter: 1, src: 'Timm et al. 2009, J Wildl Dis 45:333; recovery plan 2015' },
    carcass: { text: 'Only one dead fox was found. It had died of a dog disease', disease: 1, hunger: -1, hunter: -1, weak: true, src: 'Timm et al. 2009', note: 'One fox only.' },
    blood: { text: 'Before: 4 of 19 foxes had met the germ of a dog disease. After: 9 of 10', disease: 1, hunger: -1, hunter: -1, src: 'Timm et al. 2009' },
    food: { text: 'Nobody had measured the food', disease: 0, hunger: 0, hunter: 0, weak: true, src: '69 FR 10335 gives no measurement', note: 'So this tells nothing.' },
    newcomer: { text: 'Raccoons had been carried to the island. Golden eagles were not a problem here', disease: 1, hunger: 0, hunter: -1, src: 'Timm et al. 2009; University of California release 2001' },
=======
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
    food: { text: 'Nobody found signs of a food shortage; on another island nearby, mice rose from 400 to 1,000 on a hectare', disease: 0, hunger: -1, hunter: 0, weak: true, src: '69 FR 10335; mice: Coonan et al. 2005, San Miguel Island', note: 'No count of mice on Santa Cruz itself was found.' },
    newcomer: { text: 'Golden eagles, rarely seen before, now nest on the island', disease: 0, hunger: 0, hunter: 1, src: 'National Park Service' },
  },
  catalina: {
    count: { text: '1,342 foxes about 1990; in 1999 about 95 of 100 were lost on the eastern side', disease: 1, hunger: 1, hunter: 1, src: 'Timm et al. 2009, J Wildl Dis 45:333' },
    carcass: { text: 'The one dead fox that was found had died of distemper', disease: 1, hunger: 0, hunter: -1, weak: true, src: '69 FR 10335 (Timm et al. 2000)', note: 'One fox only.' },
    blood: { text: '9 of 10 eastern foxes had met distemper after the crash; 4 of 19 the year before', disease: 1, hunger: 0, hunter: 0, src: 'Timm et al. 2009' },
    food: { text: 'Food on this island is like that on the others', disease: 0, hunger: -1, hunter: 0, weak: true, src: '69 FR 10335, about earlier years' },
    newcomer: { text: 'The germ matches one in mainland raccoons; golden eagles were not a problem here', disease: 1, hunger: 0, hunter: -1, src: 'Timm et al. 2009; University of California release 2001' },
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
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
<<<<<<< HEAD
function argOut(island, id) { const F = ARG[island === 'catalina' ? 'catalina' : 'cruz'][id]; return ARG.claims.filter(c => F[c] < 0); } /* the claims this finding knocks down */
/* the claims that can explain every finding so far */
function argStand(p) { const t = argTally(p); return ARG.claims.filter(c => !t[c].against); }
=======
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
function argNew(p) { return { found: [] }; }
/* turn over one more finding (dt is not used); p.next = its id */
function argStep(s, p) { if (p.next && ARG_IDS.includes(p.next) && !s.found.includes(p.next)) s.found.push(p.next); return s; }
/* signing: 'ready' | 'shared' (only findings that fit several claims) | 'open' (another claim has not failed yet) | 'against' (a finding speaks against it) | 'empty'. rivals: claims still standing */
function argSign(p) {
<<<<<<< HEAD
  const t = argTally(p), c = ARG.claims.includes(p.claim) ? p.claim : null; if (!c || !(p.found || []).length) return { result: 'empty', rivals: ARG.claims.slice() };
=======
  const t = argTally(p), c = p.claim; if (!c || !(p.found || []).length) return { result: 'empty', rivals: ARG.claims.slice() };
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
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
<<<<<<< HEAD
/* kinds alive in 2015: 'none' | 'few' (under 10) | 'many' (about 50 or more) */
function sucAlive(p) { const n = sucAfter(p, 2015).alive; return n < 1 ? 'none' : n < 10 ? 'few' : 'many'; }
=======
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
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
  /* ---------------- 1 · a fire under giants ---------------- */
  /* 100 m by 100 m is drawn 2.9 by 2.9; the trees are drawn half as tall as they should be */
  const GRV = { s: 2.9, y0: -.72, cell: i => [((i % 10) - 4.5) * .29, -.72 + (Math.floor(i / 10) + .5) * .29], edge: [-1.72, -.86] };
<<<<<<< HEAD
  const torchAt = dir => dir > 90 ? [1.72, GRV.y0 + GRV.s + .02] : [0, -.86];
=======
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  function drawPhysical(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, V = GRV;
    const sc = G.scene(S, 'phy', K => {
      const T = K.T, r = a.rng(9); K.sky({ elevation: 9, azimuth: 235, clouds: .35, haze: .8, r: 60 }); K.lamp('#9FC0E8', 1.6, { at: [0, -2, 3.4] });
      const hz = (x, y) => .05 * (a.fbm(x * 1.6, y * 1.6, 3) - .5) + .5 * a.smooth(2.6, 5.6, y) * a.fbm(x * .7 + 1, y * .7, 3), col = (g1, g2) => (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 34, y * 34, 3); return a.mixc(a.hex(g1), a.hex(g2), n).map(q => q * (.70 + .5 * m)); };
      a.land(K, 9, 8.4, hz, col('#6E5434', '#8E7048'), { nx: 230, at: [0, 1.8], bump: 1.5 });
      /* the hectare itself, square by square: brown needles, black ash, or green with seedlings */
      const sq = K.swarm(100, new T.PlaneGeometry(.29, .29), 'matt', { cast: false, m: { color: '#FFFFFF', roughness: 1, bumpMap: K.tex.grainBump(), bumpScale: 2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } }); for (let i = 0; i < 100; i++) { const c = V.cell(i); sq.at(i, c[0], c[1], hz(c[0], c[1]) + .012, 1); } sq.done();
<<<<<<< HEAD
      const back = a.many(K, 26, a.sequoia(K)), fir = a.many(K, 460, a.spruce(K)), fl = []; for (let i = 0; i < 26; i++) { const x = (r() - .5) * 8, y = 2.5 + 2.6 * r(), s = 1.5 + .7 * r(); back.at(i, x, y, hz(x, y) - .02, s, turn(K, r() * TAU)); } back.done(); for (let k = 0; k < 9000 && fl.length < 460; k++) { const x = (r() - .5) * 7.6, y = -.70 + 4.6 * r(), inn = Math.abs(x) < 1.45 && y < 2.18; if (inn && r() > .55 || !inn && y < -.2 && Math.abs(x) < 1.62 || Math.abs(x + 1.60) < .12 && y < 2.2) continue; fl.push([x, y, (.10 + .22 * r() * r()) * (y > 2.2 ? 1.6 : 1), inn ? Math.min(9, Math.floor((y + .72) / .29)) * 10 + Math.min(9, Math.floor((x + 1.45) / .29)) : -1]); }
=======
      const back = a.many(K, 26, a.sequoia(K)), fir = a.many(K, 460, a.spruce(K)), fl = []; for (let i = 0; i < 26; i++) { const x = (r() - .5) * 8, y = 2.5 + 2.6 * r(), s = 1.5 + .7 * r(); back.at(i, x, y, hz(x, y) - .02, s, turn(K, r() * TAU)); } back.done(); for (let k = 0; k < 9000 && fl.length < 460; k++) { const x = (r() - .5) * 7.6, y = -.70 + 4.6 * r(), inn = Math.abs(x) < 1.45 && y < 2.18; if (inn && r() > .55 || !inn && y < -.2 && Math.abs(x) < 1.62) continue; fl.push([x, y, (.10 + .22 * r() * r()) * (y > 2.2 ? 1.6 : 1), inn ? Math.min(9, Math.floor((y + .72) / .29)) * 10 + Math.min(9, Math.floor((x + 1.45) / .29)) : -1]); }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      const gi = PHY_GIANTS.map((c, i) => { const q = V.cell(c), m = body(K, a.sequoia(K), { at: [q[0], q[1], hz(q[0], q[1]) - .01], rot: [0, 0, i] }); m.scale.setScalar(1.45 + .35 * ((i * .618) % 1)); m.cell = c; return m; });
      const NL = 420, logs = K.swarm(NL, new T.CylinderGeometry(.55, 1, 1, 6).rotateZ(Math.PI / 2), 'matt', { m: { color: '#FFFFFF', roughness: 1 } }), lp = [...Array(NL)].map((_, i) => [(r() - .5) * 2.86, -.70 + 2.86 * r(), r() * TAU, .10 + .22 * r(), .006 + .012 * r(), r()]);
      const fire = a.flames(K, 520), glow = K.lamp('#FF8A3A', 0, { at: [0, 0, .5], range: 5 }), smoke = K.puffs(26, { at: [0, 0, .5], spread: 1.2, rise: .5, size: .7, alpha: .16 }), rain = K.swarm(260, new T.SphereGeometry(.0065, 5, 4), 'glow', { cast: false, m: { color: '#FFE0A0' } }), rs = [...Array(260)].map(() => [r(), r(), r()]);
      const sd = a.many(K, 1600, a.seedling(K), { cast: false }), sp = a.scatter(1600, 2.86, 2.86, () => true, 7).map(q => [q[0], q[1] + .73, r()]);
      /* a square of 10 m, cut out and enlarged: each baby tree is one baby tree */
      const tray = K.group({ at: [1.98, -1.02, .10], rot: [.42, 0, 0] }); K.box([.96, .72, .06], 'soil', { in: tray, at: [0, 0, -.03], bevel: .005 }); K.box([1.02, .78, .03], 'wood', { in: tray, at: [0, 0, -.075] }); const td = a.many(K, 1700, a.seedling(K), { in: tray, cast: false }), tp = [...Array(1700)].map((_, i) => [((i * .754878) % 1 - .5) * .92, ((i * .569840) % 1 - .5) * .68, .5 + .7 * r()]);
<<<<<<< HEAD
      const rake = K.group({ at: [-1.66, .10, 0], rot: [0, -.30, 0] }); K.cyl(.012, .74, 'wood', { in: rake }); K.box([.022, .22, .022], 'steel', { in: rake, at: [0, 0, .74] }); for (let i = 0; i < 8; i++) K.rod([0, -.10 + i * .0286, .74], [.05, -.10 + i * .0286, .80], .004, 'steel', { in: rake });
      const pole = K.group({ at: [-1.60, 1.30, 0] }); K.cyl(.014, 1.0, 'steel', { in: pole }); const sock = K.group({ in: pole, at: [0, 0, .96] }), sk = K.lathe([[.075, 0], [.062, .16], [.045, .34], [.050, .34], [.066, .16], [.079, 0]], 'paper', { in: sock, m: { color: '#F07A2E', side: T.DoubleSide } }); void sk; const torch = K.group({ at: [0, 0, 0], rot: [.5, .2, 0] }); K.cyl(.016, .34, 'wood', { in: torch }); K.sphere(.034, 'matt', { in: torch, at: [0, 0, .35], m: { color: '#3A2A20' } }); const tf = a.flames(K, 5); let last = '';
      /* the raked path, and the strip of forest beyond it that nobody lights */
      const strip = K.swarm(40, new T.PlaneGeometry(.29, .29), 'matt', { cast: false, m: { color: '#6E5236', roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } }); for (let i = 0; i < 40; i++) { const x = -2.72 + (i % 4) * .29, y = V.y0 + (Math.floor(i / 4) + .5) * .29; strip.at(i, x, y, hz(x, y) + .012, 1); } strip.done(); const path = K.swarm(20, new T.PlaneGeometry(.17, .30), 'matt', { cast: false, m: { color: '#C9B08A', roughness: 1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 } }); for (let i = 0; i < 10; i++) { const y = V.y0 + (i + .5) * .29; path.at(i, -1.60, y, hz(-1.60, y) + .014, 1); } path.done(10);
      const sl = K.swarm(70, new T.CylinderGeometry(.55, 1, 1, 6).rotateZ(Math.PI / 2), 'matt', { m: { color: '#8A7458', roughness: 1 } }); for (let i = 0; i < 70; i++) { const x = -2.80 + 1.08 * r(), y = -.68 + 2.8 * r(); sl.at(i, x, y, hz(x, y) + .018, [.10 + .2 * r(), .010, .010], turn(K, r() * TAU)); } sl.done(); [[-2.45, .15], [-2.10, 1.35]].forEach(([x, y], i) => { const m = body(K, a.sequoia(K), { at: [x, y, hz(x, y) - .01], rot: [0, 0, i * 2] }); m.scale.setScalar(1.5 + .15 * i); });
      return s => {
        const q = s.v, t = s.ta || 0, row = q.front / 100 * 10, C = q.cells, far = (s.p.dir || 0) > 90, rowOf = i => phyRow(s.p, i), yF = V.y0 + (far ? 1 - q.front / 100 : q.front / 100) * V.s, green = q.green; let n = 0, crown = 0; const key = Math.floor(row * 4) + '|' + green.toFixed(2) + '|' + s.p.wood + far; const burnt = i => C[i].burns && row > rowOf(i) + .5;
=======
      const rake = K.group({ at: [-1.95, -.35, 0], rot: [0, -.30, 0] }); K.cyl(.012, .74, 'wood', { in: rake }); K.box([.022, .22, .022], 'steel', { in: rake, at: [0, 0, .74] }); for (let i = 0; i < 8; i++) K.rod([0, -.10 + i * .0286, .74], [.05, -.10 + i * .0286, .80], .004, 'steel', { in: rake });
      const pole = K.group({ at: [-1.95, .95, 0] }); K.cyl(.014, 1.0, 'steel', { in: pole }); const sock = K.group({ in: pole, at: [0, 0, .96] }), sk = K.lathe([[.075, 0], [.062, .16], [.045, .34], [.050, .34], [.066, .16], [.079, 0]], 'paper', { in: sock, m: { color: '#F07A2E', side: T.DoubleSide } }); void sk; const torch = K.group({ at: [V.edge[0], V.edge[1], 0], rot: [.5, .2, 0] }); K.cyl(.016, .34, 'wood', { in: torch }); K.sphere(.034, 'matt', { in: torch, at: [0, 0, .35], m: { color: '#3A2A20' } }); const tf = a.flames(K, 5); for (let i = 0; i < 5; i++) tf.put(i, V.edge[0] + .06 + .02 * Math.sin(i * 2), V.edge[1] - .16, .29, .16 + .03 * i); let last = '';
      return s => {
        const q = s.v, t = s.ta || 0, row = q.front / 100 * 10, C = q.cells, yF = V.y0 + q.front / 100 * V.s, green = q.green; let n = 0, crown = 0; const key = Math.floor(row * 4) + '|' + green.toFixed(2) + '|' + s.p.wood; const burnt = i => C[i].burns && row > Math.floor(i / 10) + .5;
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
        if (key !== last) { last = key; for (let i = 0; i < 100; i++) { const c = V.cell(i), b = burnt(i), gr = b ? green * clamp(C[i].seedlings / 1500, 0, 1) : 0, k = .85 + .3 * ((i * .618) % 1); let w = b ? [.16, .14, .13] : a.mixc([.40, .29, .17], [.33, .23, .13], s.p.wood); w = a.mixc(w, [.34, .50, .20], gr * .85).map(u => Math.round(clamp(u * k, 0, 1) * 255)); sq.tint(i, 'rgb(' + w.join(',') + ')'); void c; }
          lp.forEach((l, i) => { const cell = clamp(Math.floor((l[1] + .72) / .29), 0, 9) * 10 + clamp(Math.floor((l[0] + 1.45) / .29), 0, 9), b = burnt(cell), on = l[5] < s.p.wood && (!b || l[5] < s.p.wood * .15); logs.at(i, l[0], l[1], hz(l[0], l[1]) + .018, on ? [l[3], l[4], l[4]] : 0, turn(K, l[2])); logs.tint(i, b ? '#1E1A18' : ['#8A7458', '#A08A6A', '#6E5A44'][i % 3]); }); logs.done();
          fl.forEach((f, i) => { const b = f[3] >= 0 && burnt(f[3]), cr = b && C[f[3]].crown, low = b && f[2] < .16; fir.at(i, f[0], f[1], hz(f[0], f[1]), low || cr ? [f[2] * .35, f[2] * .35, f[2]] : f[2], turn(K, i)); fir.tint(i, cr || low ? '#2A2420' : f[3] >= 0 ? '#C8D0B0' : ['#9AB090', '#B4C4A8'][i % 2]); }); fir.done(fl.length);
          gi.forEach(m => { const b = burnt(m.cell), dead = b && C[m.cell].dies; m.material.color.set(dead ? '#3A302A' : b ? '#D8C8BC' : '#FFFFFF'); }); }
<<<<<<< HEAD
        const busy = q.burning; if (busy) for (let i = 0; i < 100; i++) { const d = row - rowOf(i); if (!C[i].burns || d < -.1 || d > 1.5) continue; const c = V.cell(i), hot = clamp(q.flame / 1.4, .12, 1.3); for (let k = 0; k < 4; k++) { const x = c[0] + (((i * 7 + k * 3) * .618) % 1 - .5) * .28, u = (((i + k * 5) * .7549) % 1 - .75) * .12, y = far ? Math.max(c[1] - .14, yF - u) : Math.min(c[1] + .14, yF + u); fire.put(n++, x, y, hz(x, y), .15 + .50 * hot * (.6 + .6 * ((k * .618 + i * .37) % 1))); } if (C[i].crown) { crown++; for (let k = 0; k < 3 && n < 510; k++) fire.put(n++, c[0] + (k - 1) * .08, c[1] - .05, .25 + .22 * k, .40 + .12 * k); } } fire.done(n); fire.tick(t); { const e = s.hold ? s.hold.at : torchAt(s.p.dir); torch.position.set(e[0], e[1], 0); for (let i = 0; i < 5; i++) tf.put(i, e[0] + .06 + .02 * Math.sin(i * 2), e[1] - .16, .29, .20 + .04 * i); } tf.done(s.p.fire !== false && !busy && q.front < 1 ? 5 : 0); tf.tick(t); torch.visible = s.p.fire !== false; torch.rotation.x = busy || q.front >= 1 ? 1.35 : .5; tf.tick(t);
        gi.forEach(m => { if (busy && C[m.cell].crown && Math.abs(row - rowOf(m.cell) - .5) < .9 && n < 505) { for (let k = 0; k < 5; k++) fire.put(n++, m.position.x + .10 * Math.sin(k * 2.4), m.position.y - .10, .75 + .20 * k, .45); fire.done(n); } }); glow.position.set(0, clamp(yF, -.7, 2.1), .5 + .3 * (crown > 0)); glow.intensity = busy ? (2.5 + 5 * clamp(q.flame, 0, 1.6)) * (1 + .12 * Math.sin(t * 11)) : 0; smoke.emit = busy ? clamp(.3 + q.flame * .5, 0, 1) : 0; smoke.position && smoke.position.set(0, yF, .4); smoke.step(t);
        const fall = q.falling; rs.forEach((z, i) => { const m = gi[i % gi.length], u = (z[2] + t * .22) % 1; if (!fall || C[m.cell].crown || !C[m.cell].burns || row < rowOf(m.cell) - .5) { rain.at(i, 0, 0, -9, 0); return; } rain.at(i, m.position.x + (z[0] - .5) * .5 * (.4 + u), m.position.y + (z[1] - .5) * .5 * (.4 + u), 1.35 * (1 - u) + .02, 1); }); rain.done();
        let k2 = 0; if (green > .01) sp.forEach((z, i) => { const c = clamp(Math.floor((z[1] + .72) / .29), 0, 9) * 10 + clamp(Math.floor((z[0] + 1.45) / .29), 0, 9); if (!burnt(c) || (i * .618) % 1 > C[c].seedlings / 1500 * q.left) return; sd.at(k2, z[0], z[1], hz(z[0], z[1]) + .012, (.030 + .025 * z[2]) * green * q.tall, turn(K, i)); k2++; }); sd.done(k2);
        const nT = green > .01 ? Math.min(1700, Math.round(q.seedlings / 100)) : 0; for (let i = 0; i < nT; i++) td.at(i, tp[i][0], tp[i][1], 0, .034 * tp[i][2] * green * q.tall, turn(K, i)); td.done(nT); const wk = s.p.wind; sock.rotation.set(0, Math.PI / 2 + .1 + (1 - clamp(wk / 25, 0, 1)) * 1.3, 0); sock.rotation.z = 0; pole.rotation.z = Math.PI / 2 - (s.p.dir || 0) * Math.PI / 180 + .06 * Math.sin(t * (1 + wk / 10)); 
      };
    }, { radius: 2.8, focus: [0, .4, .4], light: [-.6, -.5, .6], frame: [[-2.55, -1.30, 0], [2.45, 1.3, 1.40]], frameN: [[-2.15, -1.32, 0], [2.42, 1.0, 1.35]], view: { theta: -Math.PI / 2, phi: .42 } });
    G.draw(g, S, sc, { bg: '#5A5468' });
    const N = nar(g), L = [], rk = [-1.86, .10, .72], ws = [-1.60, 1.30, 1.0], te = S.hold ? S.hold.at : torchAt(p.dir), tc = [te[0] + .06, te[1] - .16, .30], wet = p.damp < .2 ? 'needles dry' : p.damp > .75 ? 'needles wet' : 'needles damp'; G.handle(g, S, rk, 'wood', { r: N ? 11 : 14 }); G.handle(g, S, ws, 'wind', { r: N ? 11 : 14 }); G.handle(g, S, tc, 'torch', { r: N ? 11 : 14 });
    L.push({ at: rk, text: 'dead wood left: ' + fmt(p.wood * 100) + ' %', sub: N ? '' : 'pull down to rake it away', side: 'l', r: 8 }, { at: ws, text: 'wind ' + fmt(p.wind) + ' km/h', sub: N ? '' : 'blowing away from you', side: 'l', r: 8 }, { at: tc, text: p.fire === false ? 'no fire, ' + wet : (p.dir > 90 ? 'against the wind, ' : 'with the wind, ') + wet, sub: N ? '' : p.fire === false ? 'tap the torch to light it' : 'drag the torch to the other edge', side: p.dir > 90 ? 't' : 'b', r: 8, key: 1, colour: '#FFC78A' });
    L.push({ at: [1.98, -1.06, .34], text: v.green > .01 ? fmt(v.seedlings / 100) + ' seedlings' : 'one square, enlarged', sub: N ? '' : v.green > .01 ? 'in this square of 10 m, each one drawn' : '10 m by 10 m of this ground', side: 't', colour: '#BFF08A' }); if (!N) L.push({ at: [.2, 1.1, 1.15], text: v.giants + ' of 12 giants alive', side: 't', colour: '#FFC9A0' }, { at: [-2.25, -.30, .05], text: v.green > .01 ? 'not burnt: 0 seedlings' : 'nobody lights this side', side: 'b' });
=======
        const busy = q.burning; if (busy) for (let i = 0; i < 100; i++) { const d = row - Math.floor(i / 10); if (!C[i].burns || d < -.1 || d > 1.5) continue; const c = V.cell(i), hot = clamp(q.flame / 1.4, .12, 1.3); for (let k = 0; k < 4; k++) { const x = c[0] + (((i * 7 + k * 3) * .618) % 1 - .5) * .28, y = Math.min(c[1] + .14, yF + (((i + k * 5) * .7549) % 1 - .75) * .12); fire.put(n++, x, y, hz(x, y), .12 + .40 * hot * (.6 + .6 * ((k * .618 + i * .37) % 1))); } if (C[i].crown) { crown++; for (let k = 0; k < 3 && n < 510; k++) fire.put(n++, c[0] + (k - 1) * .08, c[1] - .05, .25 + .22 * k, .40 + .12 * k); } } fire.done(n); fire.tick(t); tf.done(s.p.fire !== false && !busy && q.front < 1 ? 5 : 0); tf.tick(t); torch.visible = s.p.fire !== false; torch.rotation.x = busy || q.front >= 1 ? 1.35 : .5; tf.tick(t);
        gi.forEach(m => { if (busy && C[m.cell].crown && Math.abs(row - Math.floor(m.cell / 10) - .5) < .9 && n < 505) { for (let k = 0; k < 5; k++) fire.put(n++, m.position.x + .10 * Math.sin(k * 2.4), m.position.y - .10, .75 + .20 * k, .45); fire.done(n); } }); glow.position.set(0, clamp(yF, -.7, 2.1), .5 + .3 * (crown > 0)); glow.intensity = busy ? (2.5 + 5 * clamp(q.flame, 0, 1.6)) * (1 + .12 * Math.sin(t * 11)) : 0; smoke.emit = busy ? clamp(.3 + q.flame * .5, 0, 1) : 0; smoke.position && smoke.position.set(0, yF, .4); smoke.step(t);
        const fall = q.falling; rs.forEach((z, i) => { const m = gi[i % gi.length], u = (z[2] + t * .22) % 1; if (!fall || C[m.cell].crown || !C[m.cell].burns || row < Math.floor(m.cell / 10) - .5) { rain.at(i, 0, 0, -9, 0); return; } rain.at(i, m.position.x + (z[0] - .5) * .5 * (.4 + u), m.position.y + (z[1] - .5) * .5 * (.4 + u), 1.35 * (1 - u) + .02, 1); }); rain.done();
        let k2 = 0; if (green > .01) sp.forEach((z, i) => { const c = clamp(Math.floor((z[1] + .72) / .29), 0, 9) * 10 + clamp(Math.floor((z[0] + 1.45) / .29), 0, 9); if (!burnt(c) || (i * .618) % 1 > C[c].seedlings / 1500 * q.left) return; sd.at(k2, z[0], z[1], hz(z[0], z[1]) + .012, (.030 + .025 * z[2]) * green * q.tall, turn(K, i)); k2++; }); sd.done(k2);
        const nT = green > .01 ? Math.min(1700, Math.round(q.seedlings / 100)) : 0; for (let i = 0; i < nT; i++) td.at(i, tp[i][0], tp[i][1], 0, .034 * tp[i][2] * green * q.tall, turn(K, i)); td.done(nT); const wk = s.p.wind; sock.rotation.set(0, Math.PI / 2 + .1 + (1 - clamp(wk / 25, 0, 1)) * 1.3, 0); sock.rotation.z = 0; pole.rotation.z = Math.PI / 2 - (s.p.dir || 0) * Math.PI / 180 + .06 * Math.sin(t * (1 + wk / 10)); rake.position.x = -1.95;
      };
    }, { radius: 2.8, focus: [0, .4, .4], light: [-.6, -.5, .6], frame: [[-2.10, -1.30, 0], [2.45, 1.3, 1.40]], frameN: [[-1.95, -1.32, 0], [2.42, 1.0, 1.35]], view: { theta: -Math.PI / 2, phi: .42 } });
    G.draw(g, S, sc, { bg: '#5A5468' });
    const N = nar(g), L = [], rk = [-2.15, -.35, .72], ws = [-1.95, .95, 1.0], tc = [V.edge[0] + .06, V.edge[1] - .16, .30]; G.handle(g, S, rk, 'wood', { r: N ? 11 : 14 }); G.handle(g, S, ws, 'wind', { r: N ? 11 : 14 }); G.handle(g, S, tc, 'torch', { r: N ? 11 : 14 });
    L.push({ at: rk, text: 'dead wood left: ' + fmt(p.wood * 100) + ' %', sub: N ? '' : 'pull down to rake it away', side: 'r', r: 8 }, { at: ws, text: 'wind ' + fmt(p.wind) + ' km/h', sub: N ? '' : p.dir > 90 ? 'blowing against the fire' : 'blowing into the forest', side: 'r', r: 8 }, { at: tc, text: p.fire === false ? 'no fire' : 'torch', sub: N ? '' : p.fire === false ? 'tap to light it' : 'tap to put it out', side: 'l', r: 8 });
    L.push({ at: [1.98, -1.06, .34], text: v.green > .01 ? fmt(v.seedlings / 100) + ' seedlings' : 'one square, enlarged', sub: N ? '' : v.green > .01 ? 'in this square of 10 m, each one drawn' : '10 m by 10 m of this ground', side: 't', colour: '#BFF08A' }); if (!N) L.push({ at: [.2, 1.1, 1.15], text: v.giants + ' of 12 giants alive', side: 't', colour: '#FFC9A0' });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 2 · the stowaway ---------------- */
  const GUA = { X: [-1.02, 1.02], W: 1.86, D: 2.3, pier: -1.22, bar: [-1.5, -1.60, 1.5] };
  const BIRDCOL = ['#E8D85A', '#D88A4A', '#4A5A8E', '#5AB45A', '#C8A08A', '#C23A34', '#7A6A54', '#D8884A', '#26262E', '#3A4A5A', '#8A94A4'];
  function drawBiological(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, E = GUA;
    const sc = G.scene(S, 'bio', K => {
      const T = K.T, r = a.rng(14); a.bokeh(K, '#CFE2E4', '#3E6A44', '#F2FFF0'); const plots = [];
      E.X.forEach((x0, side) => {
        const hz = (x, y) => .03 * (a.fbm(x * 3 + side * 5, y * 3, 3) - .5); a.land(K, E.W, E.D, hz, (x, y, z, s) => { const n = a.fbm(x * 6, y * 6, 4), m = a.fbm(x * 36, y * 36, 3), path = a.smooth(.17, .10, Math.abs(x - x0 + .06 * Math.sin(y * 3))); return a.mixc(a.mixc(a.hex('#3E5A2A'), a.hex('#6A7A3A'), n), a.hex('#A08A60'), path).map(q => q * (.68 + .55 * m)); }, { nx: 130, at: [x0, .10], skirt: -.16, bump: 1.3 });
        const tr = a.many(K, 34, a.broadleaf(K)), tp = []; for (let k = 0; k < 900 && tp.length < 34; k++) { const x = x0 + (r() - .5) * 1.74, y = -.88 + 2.05 * r(); if (Math.abs(x - x0) < .20 || y < .1 && Math.abs(x - x0) < .52 || tp.some(q => Math.hypot(q[0] - x, q[1] - y) < .19)) continue; tp.push([x, y, .62 + .42 * r()]); } tp.forEach((q, i) => { tr.at(i, q[0], q[1], hz(q[0], q[1]) - .02, [q[2] * .8, q[2] * .8, q[2]], turn(K, r() * TAU)); tr.tint(i, ['#B8D88A', '#8FBF6A', '#D0DC94'][i % 3]); }); tr.done(tp.length);
        const fern = a.many(K, 170, a.tuft(K, { n: 13, w: .09 }), { two: 1 }); for (let i = 0; i < 170; i++) { const x = x0 + (r() - .5) * 1.78, y = -.95 + 2.1 * r(), s = Math.abs(x - x0) < .16 ? 0 : .05 + .09 * r(); fern.at(i, x, y, hz(x, y) - .005, [s * 1.4, s * 1.4, s]); fern.tint(i, ['#7FB84A', '#9CC85A', '#5E9A3E'][i % 3]); } fern.done();
        const total = BIO.birds.reduce((q, b) => q + b.n, 0), bd = a.many(K, total, a.bird(K, 'songbird', Object.assign({ far: 1 }, a.BIRD.songbird)), { cast: false }), bp = []; BIO.birds.forEach((b, k) => { for (let i = 0; i < b.n; i++) { const t0 = tp[Math.floor(r() * tp.length)], w = r() * TAU, d = .10 + .13 * r(); bp.push([k, i, t0[0] + Math.cos(w) * d, Math.min(1.1, t0[1] - Math.abs(Math.sin(w)) * d), .10 + t0[2] * (.40 + .62 * r()), r() * TAU, r()]); } });
        const NW = 118, web = K.swarm(NW, a.web(K), 'glow', { cast: false, order: 6, m: { color: '#F4FAFF', vertexColors: true, transparent: true, opacity: .74, side: T.DoubleSide, depthWrite: false } }), spi = a.many(K, NW, a.spider(K), { cast: false }), wp = [...Array(NW)].map((_, i) => { const u = i / NW, y = .95 - 1.75 * ((i * .618) % 1), x = x0 + (((i * .7549) % 1) - .5) * (y < -.3 ? 1.5 : 1.7), z = .16 + .62 * ((i * .5698) % 1); void u; return [x, y, z, .13 + .13 * r(), (r() - .5) * .9]; });
        plots.push({ hz, bd, bp, web, spi, wp, total });
      });
      const snake = [0, 1, 2].map(i => { const m = body(K, a.treesnake(K), { at: [E.X[0] - .52 + i * .62, -.72 + (i === 1 ? .5 : 0), .50 + i * .10], rot: [0, 0, i === 1 ? 2.8 : .3], mat: 'gloss' }); m.scale.setScalar(.52); const b = K.rod([m.position.x - .30, m.position.y + .01, m.position.z - .005], [m.position.x + .32, m.position.y + .01, m.position.z + .010], .013, 'wood', { m: { color: '#6A523C' } }); m.stick = b; return m; });
      /* the fenced plot: a corner of the forest on Guam */
      const fn = K.group(); for (let i = 0; i <= 10; i++) { K.box([.012, .012, .20], 'steel', { in: fn, at: [E.X[0] - .88 + i * .070, -.94, .10], bevel: 0 }); K.box([.012, .012, .20], 'steel', { in: fn, at: [E.X[0] - .18, -.94 + i * .075, .10], bevel: 0 }); } K.box([.70, .006, .19], 'plastic', { in: fn, at: [E.X[0] - .53, -.94, .10], bevel: 0, m: { color: '#A8C4B0', transparent: true, opacity: .45 } }); K.box([.006, .75, .19], 'plastic', { in: fn, at: [E.X[0] - .18, -.565, .10], bevel: 0, m: { color: '#A8C4B0', transparent: true, opacity: .45 } });
      const traps = K.group(); for (let i = 0; i < 9; i++) K.cyl(.026, .10, 'steel', { in: traps, at: [E.X[0] - .75 + (i % 5) * .36, -.86 + (i > 4 ? .5 : 0), .16], dir: [1, 0, 0] }); const chute = K.group(); for (let i = 0; i < 12; i++) { const x = E.X[0] - .8 + (i % 4) * .52, y = -.6 + Math.floor(i / 4) * .55, z = .95 + .12 * (i % 3); K.lathe([[0, .05], [.035, .042], [.055, .018], [.058, 0]], 'paper', { in: chute, at: [x, y, z], m: { color: '#F6F4EA', side: T.DoubleSide } }); const m = body(K, a.beast(K, 'mouse', 1), { in: chute, at: [x - .02, y, z - .09] }); m.scale.setScalar(.62); }
      /* the dock, with ten crates */
      K.box([3.3, .42, .05], 'wood', { at: [0, E.pier, -.10], m: { color: '#A8875C' } }); const cr = [...Array(10)].map((_, i) => { const c = K.group({ at: [-1.35 + i * .30, E.pier, -.075] }); K.box([.20, .20, .16], 'wood', { in: c, at: [0, 0, .08], m: { color: '#C9A877' } }); [-.09, .09].forEach(x => K.box([.022, .206, .166], 'wood', { in: c, at: [x, 0, .081], m: { color: '#8A6A44' }, bevel: 0 })); const lid = K.box([.20, .20, .012], 'wood', { in: c, at: [0, 0, .168], m: { color: '#D8BC8A' } }); c.lid = lid; return c; });
<<<<<<< HEAD
      K.box([3.12, .05, .03], 'wood', { at: [0, E.bar[1], -.10], m: { color: '#E9D8B0' } }); for (let y = 1945; y <= 2020; y += 15) { const x = E.bar[0] + (E.bar[2] - E.bar[0]) * (y - 1945) / 75; K.box([.008, .054, .034], 'plastic', { at: [x, E.bar[1], -.10], bevel: 0, m: { color: '#5B4024' } }); plate(K, .17, .066, [x, E.bar[1] - .05, -.10], String(y), { rot: [1.0, 0, 0], bg: '#E9D8B0' }); } const mk = K.group({ at: [1.70, E.pier, -.075] }); K.box([.24, .22, .18], 'wood', { in: mk, at: [0, 0, .09], m: { color: '#C8442E' } }); K.lathe([[0, .07], [.07, .055], [.105, .02], [.11, 0]], 'paper', { in: mk, at: [0, 0, .20], m: { color: '#F6F4EA', side: T.DoubleSide } }); const now = K.box([.030, .080, .055], 'gloss', { at: [0, E.bar[1], -.09], m: { color: '#2F7FE0' } });
      return s => {
        const q = s.v, t = s.ta || 0; plots.forEach((o, side) => { const N0 = side ? q.rotaBirds : q.birds, plot = !side && q.plotBirds; let n = 0; o.bp.forEach(z => { const inPlot = plot && z[2] < E.X[0] - .18 && z[3] < -.19; if (z[1] >= N0[z[0]] && !(inPlot && z[1] < plot[z[0]])) return; const fl = Math.max(0, Math.sin(t * (.5 + z[6]) + z[5])) * .02; o.bd.at(n, z[2] + fl, z[3], z[4] + fl, .070, turn(K, z[5] + .4 * Math.sin(t * .3 + z[5]))); o.bd.tint(n, BIRDCOL[z[0]]); n++; }); o.bd.done(n); const w = side ? q.websRota : q.webs; let m = 0; for (let i = 0; i < o.wp.length && m < w; i++) { const z = o.wp[i]; if (plot && z[0] < E.X[0] - .18 && z[1] < -.19 && q.plotWebs < w * .5) continue; o.web.at(m, z[0], z[1], z[2], z[3], turn(K, z[4])); o.spi.at(m, z[0], z[1] - .004, z[2], z[3] * .26, turn(K, z[4])); m++; } o.web.done(m); o.spi.done(m); });
        snake.forEach((m, i) => { m.visible = q.snakes > [.5, 8, 20][i]; m.stick.visible = m.visible; m.rotation.x = .06 * Math.sin(t * .7 + i); }); const on = q.acting; fn.visible = on && s.p.tool === 'fence'; traps.visible = on && s.p.tool === 'traps'; chute.visible = on && s.p.tool === 'mice'; mk.visible = q.live && s.drop == null; chute.position.z = -.25 * ((t * .25) % 1); cr.forEach((c, i) => { const op = i < Math.round(s.p.search * 10); c.lid.position.set(op ? .06 : 0, op ? -.13 : 0, op ? .09 : .168); c.lid.rotation.x = op ? 1.2 : 0; }); now.position.x = E.bar[0] + (E.bar[2] - E.bar[0]) * (q.t - 1945) / 75;
      };
    }, { radius: 2.4, focus: [0, 0, .3], light: [-.5, -.8, .9], frame: [[-1.80, -1.62, -.10], [1.80, .9, .92]], frameN: [[-1.88, -1.70, -.12], [1.88, .9, .95]], view: { theta: -Math.PI / 2, phi: .36 } });
    G.draw(g, S, sc, { bg: '#A9C4B4' });
    const N = nar(g), L = [], cx = [-1.35 + Math.max(0, p.search * 10 - 1) * .30, E.pier, .14], bx = y => E.bar[0] + (E.bar[2] - E.bar[0]) * (y - 1945) / 75, act = [bx(p.act), E.bar[1], .0], live = v.live, dk = [1.70, E.pier, .16]; if (!(N && live)) G.handle(g, S, cx, 'search', { r: N ? 12 : 14 }); if (p.tool !== 'none' && !live) G.handle(g, S, act, 'act', { r: N ? 12 : 14 }); if (live && S.drop == null) G.handle(g, S, dk, 'drop', { r: N ? 14 : 16 });
    if (live) L.push({ at: dk, text: S.drop == null ? (N ? 'let the mice go' : 'baited mice, ready') : 'mice every year since ' + fmtY(S.drop), sub: N || S.drop != null ? '' : S.ta ? 'tap to let them go' : 'answer the question first', side: 't', r: 12, key: 1, colour: '#FFE08A' });
    if (!(N && live)) L.push({ at: cx, text: N ? 'searched: ' + fmt(p.search * 100) + ' %' : fmt(p.search * 100) + ' of 100 crates searched', sub: N ? '' : 'drag along the dock', side: p.search > .6 ? 'l' : 'r', r: 8 }); if (p.tool !== 'none' && !live) L.push({ at: act, text: (N ? '' : TOOLS[p.tool] + ' from ') + fmtY(p.act), side: 't', r: 8, colour: '#FFE08A' });
=======
      K.box([3.12, .05, .03], 'wood', { at: [0, E.bar[1], -.10], m: { color: '#E9D8B0' } }); for (let y = 1945; y <= 2020; y += 15) { const x = E.bar[0] + (E.bar[2] - E.bar[0]) * (y - 1945) / 75; K.box([.008, .054, .034], 'plastic', { at: [x, E.bar[1], -.10], bevel: 0, m: { color: '#5B4024' } }); plate(K, .17, .066, [x, E.bar[1] - .05, -.10], String(y), { rot: [1.0, 0, 0], bg: '#E9D8B0' }); } const now = K.box([.030, .080, .055], 'gloss', { at: [0, E.bar[1], -.09], m: { color: '#2F7FE0' } });
      return s => {
        const q = s.v, t = s.ta || 0; plots.forEach((o, side) => { const N0 = side ? q.rotaBirds : q.birds, plot = !side && q.plotBirds; let n = 0; o.bp.forEach(z => { const inPlot = plot && z[2] < E.X[0] - .18 && z[3] < -.19; if (z[1] >= N0[z[0]] && !(inPlot && z[1] < plot[z[0]])) return; const fl = Math.max(0, Math.sin(t * (.5 + z[6]) + z[5])) * .02; o.bd.at(n, z[2] + fl, z[3], z[4] + fl, .070, turn(K, z[5] + .4 * Math.sin(t * .3 + z[5]))); o.bd.tint(n, BIRDCOL[z[0]]); n++; }); o.bd.done(n); const w = side ? q.websRota : q.webs; let m = 0; for (let i = 0; i < o.wp.length && m < w; i++) { const z = o.wp[i]; if (plot && z[0] < E.X[0] - .18 && z[1] < -.19 && q.plotWebs < w * .5) continue; o.web.at(m, z[0], z[1], z[2], z[3], turn(K, z[4])); o.spi.at(m, z[0], z[1] - .004, z[2], z[3] * .26, turn(K, z[4])); m++; } o.web.done(m); o.spi.done(m); });
        snake.forEach((m, i) => { m.visible = q.snakes > [.5, 8, 20][i]; m.stick.visible = m.visible; m.rotation.x = .06 * Math.sin(t * .7 + i); }); const on = q.acting; fn.visible = on && s.p.tool === 'fence'; traps.visible = on && s.p.tool === 'traps'; chute.visible = on && s.p.tool === 'mice'; chute.position.z = -.25 * ((t * .25) % 1); cr.forEach((c, i) => { const op = i < Math.round(s.p.search * 10); c.lid.position.set(op ? .06 : 0, op ? -.13 : 0, op ? .09 : .168); c.lid.rotation.x = op ? 1.2 : 0; }); now.position.x = E.bar[0] + (E.bar[2] - E.bar[0]) * (q.t - 1945) / 75;
      };
    }, { radius: 2.4, focus: [0, 0, .3], light: [-.5, -.8, .9], frame: [[-1.80, -1.62, -.10], [1.80, .9, .92]], frameN: [[-1.88, -1.70, -.12], [1.88, .9, .95]], view: { theta: -Math.PI / 2, phi: .36 } });
    G.draw(g, S, sc, { bg: '#A9C4B4' });
    const N = nar(g), L = [], cx = [-1.35 + Math.max(0, p.search * 10 - 1) * .30, E.pier, .14], bx = y => E.bar[0] + (E.bar[2] - E.bar[0]) * (y - 1945) / 75, act = [bx(p.act), E.bar[1], .0]; G.handle(g, S, cx, 'search', { r: N ? 12 : 14 }); if (p.tool !== 'none') G.handle(g, S, act, 'act', { r: N ? 12 : 14 });
    L.push({ at: cx, text: N ? 'searched: ' + fmt(p.search * 100) + ' %' : fmt(p.search * 100) + ' of 100 crates searched', sub: N ? '' : 'drag along the dock', side: p.search > .6 ? 'l' : 'r', r: 8 }); if (p.tool !== 'none') L.push({ at: act, text: (N ? '' : TOOLS[p.tool] + ' from ') + fmtY(p.act), side: 't', r: 8, colour: '#FFE08A' });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    L.push({ at: [E.X[0] - .62, .9, .98], text: 'Guam: ' + v.webs + ' webs', sub: N ? '' : v.total + ' birds of ' + v.kinds + ' kinds', side: 't' }, { at: [E.X[1] + .62, .9, .98], text: 'Rota: ' + v.websRota + ' webs', sub: N ? '' : v.rotaTotal + ' birds, no snake', side: 't' }); if (v.snakes > .5 && !N) L.push({ at: [E.X[0] - .40, -.72, .55], text: fmt(v.snakes) + ' snakes on a hectare', side: 'l', colour: '#FFC08A' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }
  const TOOLS = { none: 'nothing', traps: 'traps', mice: 'baited mice', fence: 'a fenced plot' }, fmtY = y => String(Math.round(y));

  /* ---------------- 3 · who is killing the foxes? ---------------- */
<<<<<<< HEAD
  const CAS = { find: { count: [-1.30, -.52, .0], carcass: [-.66, -.74, .0], blood: [0, -.86, .0], food: [.66, -.74, .0], newcomer: [1.30, -.52, .0] }, post: { disease: [-.86, .50, 0], hunger: [0, .62, 0], hunter: [.86, .50, 0] }, all: [-1.46, .10, 0], open: [1.46, .10, 0] };
  const FIND = { count: 'count the foxes', carcass: 'look at the dead foxes', blood: 'test their blood', food: 'study their food', newcomer: 'look for new animals' }, FINS = { count: 'count', carcass: 'the dead', blood: 'blood', food: 'food', newcomer: 'new animals' }, CLAIM = { disease: 'a disease', hunger: 'hunger', hunter: 'a new predator' };
  /* what is still to be knocked down by the open card, and what a wrong post answers */
  const cardLeft = S => S.cur ? argOut(S.p.island, S.cur).filter(c => !S.down[c]) : [], CLAWS = { disease: 'Could a disease do this?', hunger: 'Could hunger do this?', hunter: 'Could a predator do this?' };
=======
  const CAS = { find: { count: [-1.30, -.52, .0], carcass: [-.66, -.74, .0], blood: [0, -.86, .0], food: [.66, -.74, .0], newcomer: [1.30, -.52, .0] }, post: { disease: [-.86, .50, 0], hunger: [0, .62, 0], hunter: [.86, .50, 0] } };
  const FIND = { count: 'fox count', carcass: 'dead foxes', blood: 'blood tubes', food: 'food', newcomer: 'something new' }, CLAIM = { disease: 'a disease', hunger: 'hunger', hunter: 'a new predator' };
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  function drawArgue(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, C = CAS;
    const sc = G.scene(S, 'arg' + p.island, K => {
      const T = K.T, r = a.rng(p.island === 'cruz' ? 3 : 8); K.sky({ elevation: 7, azimuth: 250, clouds: .45, haze: .7, r: 60 }); K.lamp('#C8DCF4', 3.2, { at: [0, -2.2, 2.6] }); K.lamp('#FFC890', 1.6, { at: [-1.6, -1, 1.2] });
      const hz = (x, y) => .03 * (a.fbm(x * 3, y * 3, 3) - .5) + 1.0 * a.smooth(1.0, 3.6, y + .5 * Math.abs(x)) * (.25 + a.fbm(x * .8 + (p.island === 'cruz' ? 2 : 6), y * .8, 4)) + .8 * a.smooth(1.9, 3.4, Math.abs(x)) * a.fbm(x, y, 3); a.land(K, 9, 7, hz, (x, y, z, s) => { const n = a.fbm(x * 4, y * 4, 4), m = a.fbm(x * 32, y * 32, 3); let c = a.mixc(a.hex('#B09A5E'), a.hex('#8E8A4E'), n); if (a.fbm(x * 2.4 + 7, y * 2.4, 3) > .55) c = a.mixc(c, a.hex('#5E6E40'), .7); if (s > .35) c = a.mixc(c, a.hex('#8A7A64'), a.smooth(.35, .6, s)); return c.map(q => q * (.68 + .5 * m)); }, { nx: 220, at: [0, 1.4], bump: 1.5 });
      const sh = a.many(K, 260, a.cushion(K, 1)), tf = a.many(K, 420, a.tuft(K), { two: 1, cast: false }); for (let i = 0; i < 260; i++) { const x = (r() - .5) * 7, y = .95 + 3.4 * r(), s = .10 + .20 * r(); sh.at(i, x, y, hz(x, y) + .02, [s, s, s * .8]); sh.tint(i, ['#7E8E54', '#6A7C48', '#94985E'][i % 3]); } sh.done(); for (let i = 0; i < 420; i++) { const x = (r() - .5) * 4.6, y = -1.3 + 2.5 * r(), s = .03 + .05 * r(); tf.at(i, x, y, hz(x, y), s); tf.tint(i, ['#D8C07A', '#C4AC64'][i % 2]); } tf.done();
      const fox = body(K, a.beast(K, 'fox'), { at: [-.30, .02, hz(-.30, .02)], rot: [0, 0, -2.2] }), fox2 = body(K, a.beast(K, 'fox'), { at: [.55, .16, hz(.55, .16)], rot: [0, 0, -.6] }); fox.scale.setScalar(.95); fox2.scale.setScalar(.85); fox2.visible = true;
      const st = {}; Object.keys(C.find).forEach(k => { const q = C.find[k], o = K.group({ at: [q[0], q[1], hz(q[0], q[1])] }); K.cyl(.20, .035, 'stone', { in: o, m: { color: '#A89A84' } }); st[k] = o; }); const z0 = .036;
      /* five things to look into */
      K.box([.10, .06, .13], 'plastic', { in: st.count, at: [-.05, 0, z0 + .065], m: { color: '#3E4A58' } }); K.rod([-.05, 0, z0 + .13], [-.05, 0, z0 + .42], .005, 'steel', { in: st.count }); for (let i = 0; i < 5; i++) K.rod([-.05 - .11 + i * .014, -.02, z0 + .24 + i * .042], [-.05 + .11 - i * .014, .02, z0 + .24 + i * .042], .004, 'steel', { in: st.count }); K.lathe([[.045, 0], [.050, .010], [.045, .020], [.040, .010], [.045, 0]], 'rubber', { in: st.count, at: [.11, -.05, z0], m: { color: '#2A2A2E' } }); K.box([.026, .026, .03], 'plastic', { in: st.count, at: [.11, -.10, z0 + .015], m: { color: '#E8E0C8' } });
      const dead = body(K, a.beast(K, 'fox'), { in: st.carcass, at: [-.02, .03, z0 + .07], rot: [1.35, 0, .4] }); dead.scale.setScalar(.55); const fe = body(K, a.tuft(K), { in: st.carcass, at: [.12, -.10, z0] }); fe.scale.setScalar(.07);
      K.box([.26, .08, .05], 'wood', { in: st.blood, at: [0, 0, z0 + .025] }); for (let i = 0; i < 5; i++) { const t = K.testTube(.014, .12, { in: st.blood, at: [-.10 + i * .05, 0, z0 + .02] }); t.fill(.055, '#A8201E', .9); }
      const mm = [0, 1, 2].map(i => { const m = body(K, a.beast(K, 'mouse'), { in: st.food, at: [-.08 + i * .08, -.05 + i * .06, z0], rot: [0, 0, i * 2 + 2.6] }); m.scale.setScalar(1.3); return m; }); void mm; K.box([.13, .05, .05], 'steel', { in: st.food, at: [.03, .11, z0 + .025] });
      const cruz = p.island === 'cruz', ne = K.group({ in: st.newcomer }), eag = body(K, a.bird(K, 'golden', a.BIRD.golden), { in: ne, at: [.02, .02, z0 + .05], rot: [0, 0, -2.4] }); eag.scale.setScalar(.40); K.lathe([[0, .01], [.09, .0], [.13, .035], [.12, .055], [.07, .03], [0, .025]], 'wood', { in: ne, at: [0, 0, z0], m: { color: '#7A6248' } }); ne.visible = cruz; const boat = K.group({ in: st.newcomer }), cage = K.box([.22, .15, .15], 'wood', { in: boat, at: [0, 0, z0 + .075], m: { color: '#B09064' } }); void cage; const rac = body(K, a.beast(K, 'gopher'), { in: boat, at: [-.02, -.12, z0], rot: [0, 0, -.8] }); rac.scale.setScalar(1.1); boat.visible = !cruz;
      const sky = [0, 1].map(i => { const m = body(K, a.bird(K, 'golden', Object.assign({ fly: 1 }, a.BIRD.golden)), {}); m.scale.setScalar(.46 - i * .12); return m; });
      /* three claims on three posts: markers stand for findings; a claim that a finding speaks against leans over */
      const po = {}; ARG.claims.forEach(k => { const q = C.post[k], b = K.group({ at: [q[0], q[1], hz(q[0], q[1])] }), piv = K.group({ in: b }); K.box([.055, .055, .95], 'wood', { in: piv, at: [0, 0, .475], m: { color: '#8A6A48' } }); plate(K, .56, .17, [0, -.032, .80], CLAIM[k], { in: piv, bg: '#F3E8CC' }); const ch = [...Array(5)].map((_, i) => K.lathe([[0, 0], [.055, 0], [.055, .030], [0, .030]], 'gloss', { in: piv, at: [-.13 + i * .066, -.045, .62], rot: [Math.PI / 2, 0, 0] })); po[k] = { b, piv, ch, tilt: 0 }; });
<<<<<<< HEAD
      /* five closed envelopes: what was found shows only when one is opened */
      const env = {}; Object.keys(st).forEach(k => { const q = env[k] = K.group({ in: st[k], at: [0, 0, z0] }); K.box([.27, .012, .18], 'paper', { in: q, at: [0, 0, .105], rot: [-.30, 0, 0], bevel: .002, m: { color: '#D9BE8C' } }); K.sphere(.024, 'gloss', { in: q, at: [0, -.030, .115], m: { color: '#B8242A' } }); [[-1, 1], [1, 1]].forEach(([a1]) => K.rod([a1 * .13, .012, .185], [0, -.018, .118], .0022, 'dark', { in: q })); });
      const tray = K.group({ at: [C.all[0], C.all[1], hz(C.all[0], C.all[1])] }); K.box([.40, .28, .03], 'wood', { in: tray, at: [0, 0, .30] }); K.rod([0, 0, 0], [0, 0, .30], .022, 'wood', { in: tray }); plate(K, .40, .10, [0, -.15, .36], 'explained by all', { in: tray, bg: '#E8EEF4' });
      const board = K.group({ at: [C.open[0], C.open[1], hz(C.open[0], C.open[1])] }); K.box([.045, .045, .62], 'wood', { in: board, at: [0, 0, .31], m: { color: '#8A6A48' } }); plate(K, .46, .15, [0, -.028, .56], 'I cannot tell yet', { in: board, bg: '#DDE8F4' });
      const ring = K.lathe([[.13, 0], [.15, 0], [.15, .02], [.13, .02], [.13, 0]], 'gloss', { m: { color: '#2F7FE0' } });
      return s => {
        const q = s.v, t = s.ta || 0; Object.keys(st).forEach(k => { const on = q.found.includes(k), mine = k === s.p.e1 || k === s.p.e2; st[k].children.forEach((c, i) => { if (!i) c.material.color.set(mine ? '#E8C24A' : on ? '#E8D8A8' : '#8A7E6C'); else c.visible = c === env[k] ? !on : c === ne ? on && cruz : c === boat ? on && !cruz : on; }); env[k].position.z = z0 + (mine && !on ? .035 + .008 * Math.sin(t * 2.4) : 0); }); fox.rotation.z = -2.2 + .10 * Math.sin(t * .4); fox2.visible = q.found.length < 5 || true; sky.forEach((m, i) => { m.visible = cruz && (q.found.includes('carcass') || q.found.includes('newcomer')); const w = t * .22 + i * 2.6; m.position.set((1.1 + .3 * i) * Math.cos(w), 1.4 + .5 * Math.sin(w), 1.55 + .2 * i); m.rotation.set(.25, 0, w + Math.PI / 2); });
        ARG.claims.forEach(k => { const o = po[k], c = q.tally[k], F = q.cards.map(z => z[k]).filter(z => z !== 0); o.ch.forEach((m, i) => { m.visible = false; if (m.visible) m.material.color.set(F[i] > 0 ? '#5EC04A' : '#D8432E'); }); const aim = s.down[k] ? 1.30 : 0; void c; o.tilt += (aim - o.tilt) * .10; o.piv.rotation.x = -o.tilt * .15; o.piv.rotation.y = o.tilt; }); const cl = s.p.claim; ring.visible = cl && cl !== 'none'; if (ring.visible) { const z = cl === 'cannot' ? C.open : C.post[cl]; ring.position.set(z[0], z[1], hz(z[0], z[1]) + .01); }
      };
    }, { radius: 2.2, focus: [0, 0, .3], light: [-.7, -.4, .5], frame: [[-1.62, -1.12, 0], [1.62, .8, 1.15]], frameN: [[-1.55, -1.15, 0], [1.55, .7, 1.12]], view: { theta: -Math.PI / 2, phi: .30 } });
    G.draw(g, S, sc, { bg: '#C8A890' });
    const N = nar(g), L = [], cur = S.cur, c2 = g.ctx, drag = S.carry; Object.keys(C.find).forEach(k => { const q = C.find[k], at = [q[0], q[1], .20], on = v.found.includes(k), mine = k === p.e1 || k === p.e2; if (!on && !cur && !(N && v.found.length && !mine && !v.done)) G.handle(g, S, at, 'f' + k, { r: N ? 13 : 16 }); if (!cur) L.push({ at: [q[0], q[1] - .16, .05], text: N ? FINS[k] : FIND[k], sub: N || on ? '' : mine ? (S.ta ? 'tap to open' : 'your choice') : v.done ? 'stay another day?' : S.ta || v.found.length ? '' : 'tap to choose instead', side: 'b', key: mine ? 1 : 0, colour: mine ? '#FFE08A' : '#E7EDFB' }); });
    if (N) ARG.claims.forEach(k => { const q = C.post[k]; if (!S.down[k]) L.push({ at: [q[0], q[1], .96], text: CLAIM[k], side: 't', key: 1 }); }); if (N && cur) L.push({ at: [CAS.all[0], CAS.all[1], .44], text: 'fits all', side: 't', key: 1, colour: '#CFE0F4' }); if (N && v.done && !cur) L.push({ at: [CAS.open[0], CAS.open[1], .66], text: 'cannot tell', side: 't', r: 12, key: 1, colour: '#CFE0F4' });
    if (v.done && !cur) { ARG.claims.filter(k => !S.down[k]).forEach(k => G.handle(g, S, [C.post[k][0], C.post[k][1], 1.02], 'c' + k, { r: N ? 11 : 13 })); G.handle(g, S, [C.open[0], C.open[1], .72], 'ccannot', { r: N ? 11 : 13 }); }
    if (S.slip) L.push({ at: S.slip.at, text: S.slip.text, side: 't', colour: '#FF9E8E', key: 1 });
    G.labels(g, S, L); kit().header(g, a.headline(g, v.head), v.sub);
    if (cur) { const F = ARG[p.island][cur], left = cardLeft(S), box = card(g, FIND[cur], F.text + '.' + (F.note ? ' ' + F.note : ''), N ? 'Drag it to a claim it knocks down, or to “fits all”' : 'Drag it to a claim that cannot explain it, or to “explained by all”', drag); void c2; g.handle(box.x, box.y, 15, 'card'); if (S._gl3) (S._gl3.rings = S._gl3.rings || {}).card = { x: box.x - 15, y: box.y - 15, w: 30, h: 30 }; }
  }
  /* an opened finding: a paper card low on the stage; it follows the finger as a small slip */
  function card(g, title, t, foot, at) {
    const c = g.ctx, N = nar(g), w = Math.min(g.w - 24, 470), f1 = (N ? 13 : 15), f2 = (N ? 12 : 13.5), rows = ['']; c.save(); c.font = '600 ' + f2 + 'px "IBM Plex Sans",sans-serif'; t.split(' ').forEach(q => { const z = rows[rows.length - 1] ? rows[rows.length - 1] + ' ' + q : q; if (c.measureText(z).width > w - 76) rows.push(q); else rows[rows.length - 1] = z; });
    const lh = f2 + 4.5, h = f1 + 16 + rows.length * lh + f2 + 14, x = (g.w - w) / 2, y = g.h - h - 46, ring = at || { x: x + w - 28, y: y + h / 2 }; c.globalAlpha = at ? .55 : 1; c.fillStyle = 'rgba(250,243,222,.97)'; c.strokeStyle = '#8A6A48'; c.lineWidth = 1.4; c.beginPath(); c.roundRect(x, y, w, h, 8); c.fill(); c.stroke(); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = '#8A3A1E'; c.font = '700 ' + f1 + 'px "IBM Plex Sans",sans-serif'; c.fillText(title, x + 14, y + 8 + f1 / 2 + 2); c.fillStyle = '#2B2118'; c.font = '600 ' + f2 + 'px "IBM Plex Sans",sans-serif'; rows.forEach((q, i) => c.fillText(q, x + 14, y + f1 + 14 + lh * (i + .5))); c.fillStyle = '#6A5A48'; c.font = '500 ' + (f2 - 1) + 'px "IBM Plex Sans",sans-serif'; c.fillText(kit().fitText(c, foot, w - 70), x + 14, y + h - f2 / 2 - 6); c.globalAlpha = 1;
    if (at) { c.font = '700 12px "IBM Plex Sans",sans-serif'; const tw = c.measureText(title).width + 20; c.fillStyle = 'rgba(250,243,222,.97)'; c.beginPath(); c.roundRect(at.x - tw / 2, at.y + 17, tw, 24, 5); c.fill(); c.stroke(); c.fillStyle = '#8A3A1E'; c.textAlign = 'center'; c.fillText(title, at.x, at.y + 29.5); }
    c.beginPath(); c.arc(ring.x, ring.y, 15, 0, 6.2832); c.fillStyle = 'rgba(255,190,60,.30)'; c.fill(); c.strokeStyle = 'rgba(60,40,10,.7)'; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = '#FFC83A'; c.lineWidth = 2.6; c.stroke(); c.restore(); return ring;
=======
      const ring = K.lathe([[.13, 0], [.15, 0], [.15, .02], [.13, .02], [.13, 0]], 'gloss', { m: { color: '#2F7FE0' } });
      return s => {
        const q = s.v, t = s.ta || 0; Object.keys(st).forEach(k => { const on = q.found.includes(k); st[k].children.forEach((c, i) => { if (i) return; c.material.color.set(on ? '#E8D8A8' : '#8A7E6C'); }); }); fox.rotation.z = -2.2 + .10 * Math.sin(t * .4); fox2.visible = q.found.length < 5 || true; sky.forEach((m, i) => { m.visible = cruz; const w = t * .22 + i * 2.6; m.position.set((1.1 + .3 * i) * Math.cos(w), 1.4 + .5 * Math.sin(w), 1.55 + .2 * i); m.rotation.set(.25, 0, w + Math.PI / 2); });
        ARG.claims.forEach(k => { const o = po[k], c = q.tally[k], F = q.cards.map(z => z[k]).filter(z => z !== 0); o.ch.forEach((m, i) => { m.visible = i < F.length; if (m.visible) m.material.color.set(F[i] > 0 ? '#5EC04A' : '#D8432E'); }); const aim = c.against ? .5 : 0; o.tilt += (aim - o.tilt) * .06; o.piv.rotation.x = -o.tilt * .4; o.piv.rotation.y = o.tilt; }); const cl = s.p.claim; ring.visible = cl && cl !== 'none'; if (ring.visible) { const z = C.post[cl]; ring.position.set(z[0], z[1], hz(z[0], z[1]) + .01); }
      };
    }, { radius: 2.2, focus: [0, 0, .3], light: [-.7, -.4, .5], frame: [[-1.62, -1.12, 0], [1.62, .8, 1.15]], frameN: [[-1.55, -1.15, 0], [1.55, .7, 1.12]], view: { theta: -Math.PI / 2, phi: .30 } });
    G.draw(g, S, sc, { bg: '#C8A890' });
    const N = nar(g), L = []; Object.keys(C.find).forEach((k, i) => { const q = C.find[k], at = [q[0], q[1], .24]; if (!v.found.includes(k)) G.handle(g, S, at, 'f' + k, { r: N ? 13 : 17 }); L.push({ at: [q[0], q[1] - .16, .05], text: FIND[k], side: 'b', colour: v.found.includes(k) ? '#FFE08A' : '#E7EDFB' }); void i; });
    ARG.claims.forEach(k => { const q = C.post[k], c = v.tally[k]; G.handle(g, S, [q[0], q[1], 1.02], 'c' + k, { r: N ? 11 : 13 }); if (N) L.push({ at: [q[0], q[1], .72], text: CLAIM[k], side: 'b' }); if (v.found.length) L.push({ at: [q[0] + .06, q[1], .40], text: c.fits + (N ? '' : ' fit') + ' · ' + c.against + (N ? '' : ' against'), side: 'r', colour: c.against ? '#FF9E8E' : '#BFF08A' }); });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub); { const c = v.cards[v.cards.length - 1]; if (c) note(g, FIND[c.id] + ': ' + c.text + '.' + (c.note ? ' ' + c.note : '')); }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  /* what the newest finding says, on a card under the header */
  function note(g, t) { const c = g.ctx, N = nar(g), w = Math.min(g.w - 24, 620), x = 12, y = ((kit().HDR) || 52) + 8; c.save(); c.font = '600 ' + (N ? 11.5 : 13) + 'px "IBM Plex Sans",sans-serif'; const words = t.split(' '), rows = ['']; words.forEach(q => { const z = rows[rows.length - 1] ? rows[rows.length - 1] + ' ' + q : q; if (c.measureText(z).width > w - 24) rows.push(q); else rows[rows.length - 1] = z; }); const lh = N ? 15 : 17, h = rows.length * lh + 14, ww = Math.min(w, Math.max(...rows.map(q => c.measureText(q).width)) + 24); c.fillStyle = 'rgba(246,238,214,.95)'; c.strokeStyle = '#8A6A48'; c.lineWidth = 1.2; c.beginPath(); c.roundRect(x, y, ww, h, 7); c.fill(); c.stroke(); c.fillStyle = '#2B2118'; c.textAlign = 'left'; c.textBaseline = 'middle'; rows.forEach((q, i) => c.fillText(q, x + 12, y + 8 + lh * (i + .5))); c.restore(); }

  /* ---------------- 4 · an island is born ---------------- */
  const SUR = { doors: { sea: [-1.62, -.62, .10], wind: [-1.18, .98, .92], birds: [1.52, .10, .62] }, gull: [.62, -.22], tray: [0, -1.52] };
  const DOORCOL = { sea: '#4FA0E0', wind: '#F0C040', birds: '#F07A4A' };
  function drawSuccession(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, U = SUR;
    const sc = G.scene(S, 'suc', K => {
      const T = K.T, r = a.rng(3); K.sky({ elevation: 20, azimuth: 225, clouds: .6, haze: .6, r: 60 });
      const crater = (x, y, cx, cy, R, H) => { const d = Math.hypot(x - cx, y - cy) / R; return H * (a.smooth(1.7, .75, d) - .75 * a.smooth(.75, .1, d)); }, H = (x, y) => { const e = 1 - Math.hypot(x / 1.28, (y - .12) / .92) + .26 * (a.fbm(x * 2 + 4, y * 2, 4) - .5); return -.10 * (1 - a.smooth(-.9, 0, e)) - .012 + a.smooth(0, .10, e) * .07 + a.smooth(.06, .5, e) * .05 + crater(x, y, -.32, .42, .40, .42) + crater(x, y, .34, .52, .34, .33) + .03 * a.smooth(0, .3, e) * a.fbm(x * 9, y * 9, 3); };
      const lava = (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 34, y * 34, 3), top = a.smooth(.16, .34, z); return a.mixc(a.mixc(a.hex('#2E2A2A'), a.hex('#4A423E'), n), a.hex('#8E6A48'), top * .8).map(q => q * (.70 + .6 * m)); }, land = a.land(K, 3.6, 2.9, H, lava, { nx: 220, bump: 1.8, second: (x, y, z, s) => { const c = lava(x, y, z, s), n = a.fbm(x * 6 + 2, y * 6, 4); return z > .035 && z < .30 ? a.mixc(c, a.hex('#5E6E3A'), .45 * a.smooth(.45, .7, n)) : c; } }), sea = a.sea(K, 3.6, 2.9, H, { deep: '#1E3E54', shallow: '#4E8A98', sky: '#AFC0CC' });
      /* an old neighbour on the horizon, thick with grass */
      const old = K.group({ at: [1.72, -.66, -.04] }); const og = K.blob(.24, (x, y, z) => 1 + .16 * Math.sin(x * 9) * Math.cos(y * 7), 'matt', { in: old, m: { color: '#6E9A3E', roughness: 1 } }); og.scale.set(1.35, 1, .62);
      const gd = (x, y) => Math.hypot(x - U.gull[0], (y - U.gull[1]) * 1.2), pts = a.scatter(2600, 2.5, 1.8, (x, y) => { const z = H(x, y); return z > .055 && z < .30; }, 6, [0, .1]).map(q => [q[0], q[1], gd(q[0], q[1]), r(), r()]), order = pts.map((q, i) => i).sort((x, y) => pts[x][2] - pts[y][2]), grass = a.many(K, 2600, a.tuft(K, { n: 13, w: .07 }), { two: 1, cast: false }), cu = a.many(K, 220, a.cushion(K, 1), { cast: false }), beach = pts.filter(q => q[1] < .1 && H(q[0], q[1]) < .10);
      const gull = a.many(K, 150, a.bird(K, 'gull', Object.assign({ far: 1 }, a.BIRD.gull)), { cast: true }), fly = a.many(K, 40, a.bird(K, 'gull', Object.assign({ fly: 1, far: 1 }, a.BIRD.gull)), { cast: false }), fz = [...Array(40)].map(() => [r(), r(), r(), r()]), steam = [K.puffs(16, { at: [-.32, .42, .30], spread: .12, rise: .7, size: .40, alpha: .34 }), K.puffs(12, { at: [.34, .52, .24], spread: .10, rise: .6, size: .34, alpha: .30 })];
      /* one pot for each kind of plant that can come, coloured by the door it came through */
<<<<<<< HEAD
      const pot = K.swarm(75, new T.CylinderGeometry(.040, .030, .05, 14).rotateX(Math.PI / 2), 'matt', { m: { color: '#FFFFFF' } }), pl = a.many(K, 75, a.tuft(K, { n: 11, w: .08 }), { two: 1 }), PX = i => [-1.46 + (i % 25) * .1217, U.tray[1] + .12 - Math.floor(i / 25) * .125, .055]; K.box([3.2, .44, .035], 'wood', { at: [0, U.tray[1], .010], m: { color: '#7C5D3E' } }); { const mark = K.swarm(64, new T.TorusGeometry(.045, .0045, 5, 18), 'plastic', { cast: false, m: { color: '#F2E8D0' } }); for (let i = 0; i < 64; i++) { const q = PX(i); mark.at(i, q[0], q[1], .030, 1); } mark.done(); }
=======
      const pot = K.swarm(75, new T.CylinderGeometry(.040, .030, .05, 14).rotateX(Math.PI / 2), 'matt', { m: { color: '#FFFFFF' } }), pl = a.many(K, 75, a.tuft(K, { n: 11, w: .08 }), { two: 1 }), PX = i => [-1.46 + (i % 25) * .1217, U.tray[1] + .12 - Math.floor(i / 25) * .125, .055]; K.box([3.2, .44, .035], 'wood', { at: [0, U.tray[1], .010], m: { color: '#7C5D3E' } });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      const buoy = K.group({ at: [U.doors.sea[0], U.doors.sea[1], 0] }); K.lathe([[0, -.05], [.07, -.03], [.075, .03], [.03, .07], [0, .075]], 'gloss', { in: buoy, m: { color: DOORCOL.sea } }); K.sphere(.012, 'wood', { in: buoy, at: [0, 0, .08] }); const vane = K.group({ at: [U.doors.wind[0], U.doors.wind[1], .55] }); K.sphere(.035, 'matt', { in: vane, at: [0, 0, .28], m: { color: '#FFFFFF' } }); for (let i = 0; i < 26; i++) { const b = i * 2.4, z = 1 - i / 13, q = Math.sqrt(Math.max(0, 1 - z * z)); K.rod([0, 0, .28], [.10 * q * Math.cos(b), .10 * q * Math.sin(b), .28 + .10 * z], .0022, 'matt', { in: vane, m: { color: '#FFFFFF' } }); } K.rod([0, 0, .26], [0, 0, .05], .005, 'matt', { in: vane, m: { color: '#B8C87A' } });
      const big = body(K, a.bird(K, 'gull', Object.assign({ fly: 1 }, a.BIRD.gull)), { at: [U.doors.birds[0], U.doors.birds[1], .52], rot: [0, 0, 2.6] }); big.scale.setScalar(.34);
      const fr = K.group(); [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]].forEach(e => K.rod([e[0] * .09, e[1] * .09, .02], [e[2] * .09, e[3] * .09, .02], .006, 'gloss', { in: fr, m: { color: '#FFFFFF' } })); let lk = '';
      return s => {
        const q = s.v, t = s.ta || 0; sea.step(t); land.wear(q.moss); steam.forEach((z, i) => { z.emit = clamp(1 - (q.t - 1963) / (i ? 9 : 14), 0, 1); z.step(t); }); const k = q.year + '|' + Math.round(q.t * 4) + q.gulls + s.p.sea + s.p.wind + s.p.birds; if (k !== lk) { lk = k; const n1 = q.greenN; let m = 0; for (let i = 0; i < n1; i++) { const z = pts[order[i]], w = .055 + .055 * z[3]; grass.at(m, z[0], z[1], H(z[0], z[1]) - .004, [w * 1.1, w * 1.1, w * clamp(1.4 - i / 2600, .5, 1.2)], turn(K, z[4] * 6)); grass.tint(m, ['#6FB83A', '#8CCB4A', '#5AA032'][i % 3]); m++; } grass.done(m); const nb = Math.min(beach.length, 220, q.coast); for (let i = 0; i < nb; i++) { const z = beach[(i * 7) % beach.length], w = .035 + .045 * z[3]; cu.at(i, z[0], z[1], H(z[0], z[1]) + .004, [w * 1.4, w * 1.4, w * .5]); cu.tint(i, ['#7FA04E', '#9AB45E'][i % 2]); } cu.done(nb);
          const list = q.kindsList; for (let i = 0; i < 75; i++) { const c = PX(i), f = list[i]; pot.at(i, c[0], c[1], c[2], f ? 1 : .55); pot.tint(i, f ? DOORCOL[f.door] : '#5A5048'); pl.at(i, c[0], c[1], c[2] + .02, f ? (f.alive ? .11 : .05) : 0, turn(K, i)); pl.tint(i, f && f.alive ? '#8CD84A' : '#8A6A44'); } pot.done(); pl.done(); }
        const ng = q.gulls ? Math.min(150, Math.round(10 + (q.t - 1986) * 9)) : 0; for (let i = 0; i < ng; i++) { const z = pts[order[(i * 5) % Math.min(order.length, 900)]]; gull.at(i, z[0], z[1], H(z[0], z[1]) + .004, .070, turn(K, z[4] * TAU + .3 * Math.sin(t * .4 + i))); } gull.done(ng); const nf = q.gulls ? 40 : s.p.birds !== false && q.t > 1965 ? 5 : 0; for (let i = 0; i < nf; i++) { const z = fz[i], w = t * (.12 + .12 * z[0]) + z[1] * TAU, R = .5 + 1.1 * z[2]; fly.at(i, U.gull[0] * .5 + R * Math.cos(w), .1 + R * .7 * Math.sin(w), .45 + .55 * z[3], .13, turn(K, w + Math.PI / 2, .3)); } fly.done(nf);
        buoy.position.z = .012 * Math.sin(t * 1.3); buoy.visible = s.p.sea !== false; vane.visible = s.p.wind !== false; vane.position.x = U.doors.wind[0] + .04 * Math.sin(t * .6); vane.rotation.y = .25 * Math.sin(t * .8); big.visible = s.p.birds !== false; big.position.z = .52 + .02 * Math.sin(t * 1.1); fr.position.set(s.p.fx, s.p.fy, H(s.p.fx, s.p.fy));
      };
    }, { radius: 2.4, focus: [0, 0, .1], light: [-.6, -.6, .8], frame: [[-1.86, -1.74, -.05], [1.86, 1.1, .60]], frameN: [[-1.72, -1.74, -.05], [1.72, 1.0, .60]], view: { theta: -Math.PI / 2, phi: .50 } });
    G.draw(g, S, sc, { bg: '#9FB4C2' });
    const N = nar(g), L = [], D = [['sea', 'by the sea'], ['wind', 'on the wind'], ['birds', 'with birds']], atF = [p.fx, p.fy, .24]; D.forEach(([k, t], i) => { const q = SUR.doors[k], at = k === 'wind' ? [q[0], q[1], .84] : k === 'birds' ? [q[0], q[1], .56] : [q[0], q[1], .02]; G.handle(g, S, at, 'd' + k, { r: N ? 12 : 16 }); L.push({ at, text: (N ? k : t) + ': ' + (p[k] === false ? 'closed' : v[{ sea: 'bySea', wind: 'byWind', birds: 'byBirds' }[k]]), sub: N ? '' : p[k] === false ? 'tap to open this door' : 'tap to close this door', side: i === 2 ? 't' : i === 1 ? 't' : 'b', r: 9, colour: DOORCOL[k] }); });
<<<<<<< HEAD
    if (!N) G.handle(g, S, atF, 'frame', { r: 13 }); if (!N) L.push({ at: atF, text: v.frame.kinds + (N ? ' kinds' : ' kinds in 10 m by 10 m'), sub: N ? '' : v.frame.cover + ' % of the ground is green', side: 'l', r: 8 }); if (!N && v.t > 1985) L.push({ at: [1.72, -.74, .08], text: 'an old neighbour island', sub: 'thick grass, few kinds', side: 'b' }); L.push({ at: [1.2, SUR.tray[1] + .1, .02], text: v.alive + ' alive of ' + v.found + ' found', sub: N ? '' : 'rings: the 64 of the real island', side: 't', colour: '#BFF08A' });
=======
    G.handle(g, S, atF, 'frame', { r: N ? 11 : 13 }); L.push({ at: atF, text: v.frame.kinds + (N ? ' kinds' : ' kinds in 10 m by 10 m'), sub: N ? '' : v.frame.cover + ' % of the ground is green', side: 'l', r: 8 }); if (!N && v.t > 1985) L.push({ at: [1.72, -.74, .08], text: 'an old neighbour island', sub: 'thick grass, few kinds', side: 'b' }); L.push({ at: [1.2, SUR.tray[1] + .1, .02], text: v.alive + ' alive of ' + v.found + ' found', side: 't', colour: '#BFF08A' });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
  }

  /* ---------------- 5 · one stone, many dates ---------------- */
<<<<<<< HEAD
  /* the same stone on three days: three plates in front, a flag for each on the bar of dates */
  const ELW = { bar: [-1.5, -1.46, 1.5], X: [-1.08, 0, 1.08], y: -.70, z: -.02 };
  const LINES = [{ k: 'five', t: 'The river is dead', n: 'dead' }, { k: 'fifty', t: 'It is coming back', n: 'coming back' }, { k: 'before', t: 'As many as before', n: 'as before' }];
  const visits = p => [p.look1, p.look2, p.look].map(Number).sort((a, b) => a - b), lastLook = p => visits(p)[2], lineOf = n => n < 20 ? 'five' : n < 75 ? 'fifty' : 'before', chipAt = i => [(i - 1) * 1.0, -1.20, -.06];
  const DATES = [2010.6, 2012.6, 2013.6, 2015.6, 2017.6, 2020.6, 2060.6, 2110], DATESAY = ['2010', '2012', '2013', '2015', '2017', '2020', '2060', '2110'];
  const chip = (g, name, x, y, N) => { const r = N ? 12 : 14, c = g.ctx; c.save(); c.font = '700 ' + (N ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; const w = c.measureText(name).width + 18; c.fillStyle = '#F6E7C4'; c.strokeStyle = '#5B4024'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(x - w / 2, y + r + 3, w, 20, 4); c.fill(); c.stroke(); c.fillStyle = '#2B2118'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, x, y + r + 13.5); c.restore(); };
  function drawTimescales(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, E = ELW;
    const sc = G.scene(S, 'tim3', K => {
      const T = K.T, N = nar(g), r = a.rng(6); K.sky({ elevation: 36, azimuth: 225, clouds: .4, r: 60 }); a.land(K, 16, 11, (x, y) => -.36 + .05 * a.fbm(x, y, 3) * a.smooth(1.4, 3, Math.hypot(x, y)) + 1.1 * a.smooth(3.2, 7, y) * a.fbm(x * .5 + 3, y * .5, 4), (x, y, z, s) => { const n = a.fbm(x * 2.4, y * 2.4, 4), m = a.fbm(x * 20, y * 20, 3); return a.mixc(a.hex('#5E7040'), a.hex('#86864E'), n).map(q => q * (.72 + .45 * m)); }, { nx: 200, at: [0, 2.6], bump: 1.4 });
=======
  const ELW = { bar: [-1.5, -1.36, 1.5], stone: [.05, -.72, -.02] };
  const DATES = [2010.6, 2012.6, 2013.6, 2015.6, 2017.6, 2020.6, 2060.6, 2110], DATESAY = ['2010', '2012', '2013', '2015', '2017', '2020', '2060', '2110'];
  function drawTimescales(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, E = ELW;
    const sc = G.scene(S, 'tim', K => {
      const T = K.T, r = a.rng(6); K.sky({ elevation: 36, azimuth: 225, clouds: .4, r: 60 }); a.land(K, 16, 11, (x, y) => -.36 + .05 * a.fbm(x, y, 3) * a.smooth(1.4, 3, Math.hypot(x, y)) + 1.1 * a.smooth(3.2, 7, y) * a.fbm(x * .5 + 3, y * .5, 4), (x, y, z, s) => { const n = a.fbm(x * 2.4, y * 2.4, 4), m = a.fbm(x * 20, y * 20, 3); return a.mixc(a.hex('#5E7040'), a.hex('#86864E'), n).map(q => q * (.72 + .45 * m)); }, { nx: 200, at: [0, 2.6], bump: 1.4 });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      /* a valley that runs from the lake (left, high) past the dam to the sea (right). Heights: valley floor h(x) */
      const cx = x => .12 * Math.sin(x * 2.2), fl = x => .34 - .11 * (x + 1.9), wall = (x, y) => { const d = Math.abs(y - .42 - cx(x)), w = x > 1.05 ? .34 + (x - 1.05) * 1.6 : x < -.42 ? .46 : .20 + .30 * a.smooth(.0, .5, Math.abs(x + .3)); return a.smooth(w, w + .62, d) * (.62 + .30 * a.fbm(x * 1.8, y * 1.8, 3)) * a.smooth(2.1, 1.2, x); }, H = (x, y) => fl(x) + wall(x, y) - .06 * a.smooth(.09, .03, Math.abs(y - .42 - cx(x))) - .28 * a.smooth(1.25, 1.75, x) + .015 * a.fbm(x * 9, y * 9, 3);
      a.land(K, 4, 1.40, H, (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 34, y * 34, 3); let c = a.mixc(a.hex('#5A6E3A'), a.hex('#76804A'), n); if (wall(x, y) < .10) c = a.mixc(c, a.hex('#9A9080'), .75); if (s > .45) c = a.mixc(c, a.hex('#7E7468'), a.smooth(.45, .7, s)); return c.map(q => q * (.70 + .5 * m)); }, { nx: 250, at: [0, .86], skirt: -.16, bump: 1.5 });
      const n = 900, tr = a.many(K, n, a.spruce(K)); let i = 0; for (let k = 0; k < 20000 && i < n; k++) { const x = (r() - .5) * 3.9, y = .18 + 1.34 * r(), w = wall(x, y); if (w < .16 || x > 1.75) continue; const s = .13 + .11 * r(); tr.at(i, x, y, H(x, y) - .01, s, turn(K, r() * TAU)); tr.tint(i, ['#C8D8B8', '#FFFFFF', '#B0C4A4'][i % 3]); i++; } tr.done(i);
      /* the dam, in ten slices that go one by one */
      const dam = K.group({ at: [-.36, .42 + cx(-.36), fl(-.36) - .05] }), sl = [...Array(10)].map((_, k) => K.box([.09, .74 + k * .035, .052], 'plaster', { in: dam, at: [0, 0, .026 + k * .052], bevel: .004, m: { color: '#C4C0B4' } })), lake = K.group(), lk1 = K.mesh(new T.PlaneGeometry(1.56, .84), 'gloss', { in: lake, at: [0, .16, 0], order: 3, m: { color: '#2F7E9E', transparent: true, opacity: .88, roughness: .12 } }), lk2 = K.box([1.56, .008, 1], 'liquid', { in: lake, at: [0, -.255, -.5], bevel: 0, order: 4, m: { color: '#2C7492', opacity: .72 } }), river = K.swarm(120, new T.PlaneGeometry(.06, .13), 'liquid', { cast: false, order: 3, m: { color: '#FFFFFF', opacity: .85 } }), sea = K.mesh(new T.PlaneGeometry(.86, 1.38), 'gloss', { order: 3, m: { color: '#2A6A88', transparent: true, opacity: .84, roughness: .15 } }); sea.position.set(1.58, .86, .035); void lk1;
      const mud = K.terrain(1.5, .94, 60, 40, (u, w) => .16 * (1 - .4 * u) * a.smooth(.02, .2, w) * a.smooth(.98, .8, w) - .10 * a.smooth(.13, .04, Math.abs(w - .5 - .08 * Math.sin(u * 7))), () => '#8E7E66', { m: { color: '#FFFFFF', vertexColors: true, roughness: 1 }, at: [-1.18, .42, 0] }), young = a.many(K, 420, a.spruce(K)), yt = [...Array(420)].map(() => { const x = -1.88 + 1.4 * r(), y = .20 + .56 * r(); return [x, y, .5 + .6 * r(), r()]; }).filter(q => Math.abs(q[1] - .42 - cx(q[0])) > .10), herb = a.many(K, 420, a.tuft(K), { two: 1, cast: false }), beach = K.blob(1, (x, y) => 1 + .10 * Math.sin(x * 7 + y * 5), 'matt', { at: [1.40, .62, .02], m: { color: '#D8C49A', roughness: 1 } });
      /* the stone in front: turned over, with what lives on it */
<<<<<<< HEAD
      const plates = E.X.map((x0, n) => { const tb = K.group({ at: [x0, E.y, E.z], rot: [.30, 0, 0] }); K.lathe([[0, 0], [.46, 0], [.50, .03], [.48, .07], [.46, .04], [0, .035]], 'ceramic', { in: tb, at: [0, 0, -.05], m: { color: '#E8E4DA' } }); const st = K.blob(.40, (x, y, z) => 1 + .10 * Math.sin(x * 5 + 1) * Math.cos(y * 4) + .05 * Math.sin(z * 9 + x * 6), 'stone', { in: tb, at: [0, 0, .05], m: { color: '#C2BEB4' } }); st.scale.set(1.08, .86, .34);
        const bug = a.many(K, 130, a.larva(K), { in: tb, two: 1 }), bp = [...Array(130)].map((_, k) => { const R = Math.sqrt((k + .5) / 130) * .90, w = k * 2.39996, x = Math.cos(w) * R, y = Math.sin(w) * R, z = Math.sqrt(Math.max(0, 1 - R * R)), q = .40 * (1 + .10 * Math.sin(x * 5 + 1) * Math.cos(y * 4) + .05 * Math.sin(z * 9 + x * 6)); return [x * q * 1.08, y * q * .86, .05 + z * q * .34 + .004, r() * TAU, .85 + .4 * r()]; }), silt = K.blob(.41, () => 1, 'matt', { in: tb, at: [0, 0, .045], m: { color: '#8A7658', transparent: true, opacity: 0, roughness: 1 } }); silt.scale.set(1.09, .87, .345); return { tb, st, bug, bp, silt, turn: 0 }; });
      /* 37 kinds, each in a colour of its own */
      const KC = [...Array(37)].map((_, k) => '#' + new T.Color().setHSL((k * .381966) % 1, .85, .58 + .09 * (k % 3)).getHexString()); K.box([3.4, 1.16, .03], 'wood', { at: [0, E.y - .10, -.11], m: { color: '#7C5D3E' } });
      K.box([3.12, .05, .03], 'wood', { at: [0, E.bar[1], -.05], m: { color: '#E9D8B0' } }); DATESAY.forEach((y, k) => { const x = E.bar[0] + k * 3 / 7; K.box([.008, .054, .034], 'plastic', { at: [x, E.bar[1], -.05], bevel: 0, m: { color: '#5B4024' } }); plate(K, .17, .066, [x, E.bar[1] - .05, -.05], y, { rot: [1.0, 0, 0], bg: '#E9D8B0' }); }); const now = K.box([.030, .080, .055], 'gloss', { at: [0, E.bar[1], -.04], m: { color: '#2F7FE0' } }), RV = [...Array(120)].map((_, k) => { const x = -1.9 + k * .0272; return [x, .42 + cx(x), fl(x) - .028]; });
=======
      const tb = K.group({ at: E.stone }); K.lathe([[0, 0], [.46, 0], [.50, .03], [.48, .07], [.46, .04], [0, .035]], 'ceramic', { in: tb, at: [0, 0, -.05], m: { color: '#E8E4DA' } }); const st = K.blob(.36, (x, y, z) => 1 + .10 * Math.sin(x * 5 + 1) * Math.cos(y * 4) + .05 * Math.sin(z * 9 + x * 6), 'stone', { in: tb, at: [0, 0, .05], m: { color: '#A8A49A' } }); st.scale.set(1.12, .82, .50); const bug = a.many(K, 190, a.larva(K), { in: tb }), bp = [...Array(190)].map((_, k) => { const R = Math.sqrt((k * .7549) % 1) * .90, w = k * 2.399, x = Math.cos(w) * R, y = Math.sin(w) * R; const z = Math.sqrt(Math.max(0, 1 - R * R)), q = .36 * (1 + .10 * Math.sin(x * 5 + 1) * Math.cos(y * 4) + .05 * Math.sin(z * 9 + x * 6)); return [x * q * 1.12, y * q * .82, .05 + z * q * .50 + .002, r() * TAU, .75 + .5 * r()]; }), silt = K.blob(.375, () => 1, 'matt', { in: tb, at: [0, 0, .045], m: { color: '#8A7658', transparent: true, opacity: .0, roughness: 1 } }); silt.scale.set(1.12, .82, .50); K.box([2.5, .92, .03], 'wood', { at: [E.stone[0], E.stone[1], -.11], m: { color: '#7C5D3E' } });
      K.box([3.12, .05, .03], 'wood', { at: [0, E.bar[1], -.05], m: { color: '#E9D8B0' } }); DATESAY.forEach((y, k) => { const x = E.bar[0] + k * 3 / 7; K.box([.008, .054, .034], 'plastic', { at: [x, E.bar[1], -.05], bevel: 0, m: { color: '#5B4024' } }); plate(K, .17, .066, [x, E.bar[1] - .05, -.05], y, { rot: [1.0, 0, 0], bg: '#E9D8B0' }); }); const now = K.box([.030, .080, .055], 'gloss', { at: [0, E.bar[1], -.04], m: { color: '#2F7FE0' } }), m1 = K.meter('INSECTS ON IT', { at: [.86, -.80, -.09], w: .36, h: .20 }), m2 = K.meter('KINDS', { at: [-.76, -.80, -.09], w: .36, h: .20 }), RV = [...Array(120)].map((_, k) => { const x = -1.9 + k * .0272; return [x, .42 + cx(x), fl(x) - .028]; });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      return s => {
        const q = s.v, t = s.ta || 0, up = q.damUp, brown = clamp(q.mud / 9, 0, 1), top = fl(-.36) - .05 + .50 * up; sl.forEach((m, k) => { m.visible = k < Math.round(up * 10); }); lake.visible = up > .12; lake.position.set(-1.17, .42, Math.max(fl(-.36) + .02, top - .05)); { const dp = Math.max(.01, lake.position.z - fl(-1.17) + .06); lk2.scale.z = dp; lk2.position.z = -dp / 2; } mud.visible = up < .92; mud.position.z = fl(-1.1) - .10; const cw = a.mixc([.20, .48, .58], [.42, .30, .17], brown), ch = '#' + cw.map(u => Math.round(u * 255).toString(16).padStart(2, '0')).join(''), cl = '#' + cw.map(u => Math.round(Math.min(1, u * 1.35) * 255).toString(16).padStart(2, '0')).join('');
        RV.forEach((z, k) => { const on = !(up > .12 && z[0] < -.40); river.at(k, z[0], z[1], z[2] + (on ? 0 : -9), [1, 1 + .5 * a.smooth(.9, 1.3, z[0]), 1], turn(K, .264 * Math.cos(z[0] * 2.2))); river.tint(k, (k + Math.floor(t * 9)) % 7 < 2 ? cl : ch); }); river.done(); sea.material.color.set(brown > .3 ? '#5E6A5E' : '#2A6A88');
        const bs = .06 + .24 * q.beach / 26.8; beach.scale.set(bs, bs * 1.35, .045); const gr = q.green, ty = clamp(q.trees / 35, 0, 1); let k1 = 0; yt.forEach((z, k) => { const zz = mud.position.z + .11 + .02 * (z[1] - .4), w = up < .5 ? gr : 0; if (k / yt.length > w) return; herb.at(k1, z[0], z[1], zz, .05 + .04 * z[3]); herb.tint(k1, ['#8CC04A', '#B0C85A'][k % 2]); young.at(k1, z[0], z[1], zz, ty > .01 ? (.03 + .24 * ty) * z[2] : 0); k1++; }); herb.done(k1); young.done(k1);
<<<<<<< HEAD
        plates.forEach((o, n) => { const z = q.seen[n], here = q.at === n, want = z ? 1 : 0; o.turn += (want - o.turn) * .12; o.tb.rotation.x = .30; o.st.rotation.x = Math.PI * (1 - o.turn); o.st.material.color.set(z ? '#C2BEB4' : '#77736A'); const nb = z && o.turn > .75 ? Math.min(130, z.stone) : 0, kd = z ? Math.max(1, z.kinds) : 1; for (let k = 0; k < nb; k++) { const b = o.bp[k]; o.bug.at(k, b[0], b[1], b[2], .115 * b[4], turn(K, b[3] + .25 * Math.sin(t * .6 + k))); o.bug.tint(k, KC[k % kd]); } o.bug.done(nb); const br = z ? clamp(z.mud / 9, 0, 1) : 0; o.silt.material.opacity = .80 * br; o.silt.visible = br > .03; void here; }); now.position.x = E.bar[0] + 3 / 7 * datePos(q.t);
      };
    }, { radius: 2.5, focus: [0, 0, .2], light: [-.5, -.7, 1], frame: [[-1.74, -1.56, -.06], [1.74, 1.3, .86]], frameN: [[-1.66, -1.60, -.06], [1.66, 1.2, .84]], view: { theta: -Math.PI / 2, phi: .52 } });
    G.draw(g, S, sc, { bg: '#A9C4DA' });
    const N = nar(g), L = [], V = visits(p), wait = v.wait; if (!S.ta || (!wait && !N) || v.done) V.forEach((k, n) => { if (N && n < 2) return; const dt = [E.bar[0] + 3 / 7 * k, E.bar[1], .04]; G.handle(g, S, dt, 'flag' + n, { r: N ? 13 : 14 }); });
    if (!wait && !v.done) L.push({ at: [E.bar[0] + 3 / 7 * V[2], E.bar[1], .04], text: N ? 'last visit: ' + DATESAY[V[2]] : 'your last visit: ' + DATESAY[V[2]], side: 't', r: 10, colour: '#FFE08A', key: 1 });
    const av = []; E.X.forEach((x, n) => { const z = v.seen[n], h = S.hung3[n], y = DATESAY[V[n]]; av.push(A().fixed(g, S, [x, E.y + .34, .16], z ? y + ': ' + (N ? z.stone : z.stone + (z.stone === 1 ? ' insect' : ' insects')) : y, N ? '' : z ? z.kinds + ' of 37 kinds in the river' : 'the same stone', v.at === n ? '#FFE08A' : '#F3F6FF', N ? -24 : -38)); if (h) av.push(A().fixed(g, S, [x, E.y - .36, .02], LINES.find(q => q.k === h)[N ? 'n' : 't'], '', '#BFF08A', N ? -16 : -14)); });
    if (wait === 'turn') { const c = [E.X[v.at], E.y, .20]; G.handle(g, S, c, 'turn', { r: N ? 15 : 18 }); L.push({ at: c, text: N ? 'turn it' : 'turn the stone over', side: 'b', r: 16, key: 1, colour: '#FFE08A' }); }
    if (S.slip) L.push({ at: S.slip.at, text: S.slip.text, side: 't', colour: '#FF9E8E', key: 1 });
    if (!(N && wait)) { L.push({ at: [-1.2, .42, .62], text: v.damUp > .95 ? 'the lake' : v.damUp > .05 ? 'the lake drains' : v.trees > 3 ? 'forest, ' + fmt(v.trees) + ' m tall' : v.green > .2 ? 'lake floor turns green' : 'mud, bare', side: 't' }); if (!N) L.push({ at: [-.36, .1, .72], text: v.damUp > .95 ? 'dam, 64 m high' : v.damUp > .05 ? 'dam: ' + fmt(v.damUp * 100) + ' % left' : 'the dam is gone', side: 't' }); L.push({ at: [1.42, .35, .05], text: N ? '+' + fmt(v.beach) + ' ha' : 'new beach: ' + fmt(v.beach) + ' hectares', side: 'b' }); if (!N) L.push({ at: [.35, .46, .08], text: v.mud > 1 ? 'the river is brown with mud' : 'the river is clear', side: 'b' }); }
    G.labels(g, S, L, { avoid: av }); kit().header(g, A().headline(g, v.head), v.sub);
    if (wait === 'line') LINES.forEach((q, i) => { const c = S.carry && S.carry.k === i ? S.carry : null, w = c || G.at(S, chipAt(i)); chip(g, N ? q.n : q.t, w.x, w.y, N); if (!c) G.handle(g, S, chipAt(i), 'line' + i, { r: N ? 12 : 14 }); });
=======
        const ns = q.stone; for (let k = 0; k < Math.min(190, ns); k++) { const z = bp[k]; bug.at(k, z[0], z[1], z[2], .062 * z[4], turn(K, z[3] + .25 * Math.sin(t * .6 + k))); bug.tint(k, ['#FFFFFF', '#E8C890', '#C8E0A8', '#F0B0A0'][k % clamp(Math.round(q.kinds / 9), 1, 4)]); } bug.done(Math.min(190, ns)); silt.material.opacity = .85 * brown; silt.visible = brown > .03; m1.show(fmt(ns), 'was 100', '#FFDC9A'); m2.show(fmt(q.kinds), 'was 37', '#BFF08A'); now.position.x = E.bar[0] + 3 / 7 * datePos(q.t);
      };
    }, { radius: 2.5, focus: [0, 0, .2], light: [-.5, -.7, 1], frame: [[-1.90, -1.44, -.06], [1.90, 1.3, .86]], frameN: [[-1.80, -1.48, -.06], [1.80, 1.3, .84]], view: { theta: -Math.PI / 2, phi: .52 } });
    G.draw(g, S, sc, { bg: '#A9C4DA' });
    const N = nar(g), L = [], k = p.look, dt = [E.bar[0] + 3 / 7 * k, E.bar[1], .04]; G.handle(g, S, dt, 'look', { r: N ? 13 : 15 }); L.push({ at: dt, text: N ? 'look in ' + DATESAY[k] : 'you turn the stone over in ' + DATESAY[k], side: 't', r: 8, colour: '#FFE08A' });
    L.push({ at: [-1.2, .42, .62], text: v.damUp > .95 ? 'the lake' : v.damUp > .05 ? 'the lake drains' : v.trees > 3 ? 'forest, ' + fmt(v.trees) + ' m tall' : v.green > .2 ? 'lake floor turns green' : 'mud, bare', side: 't' }); if (!N) L.push({ at: [-.36, .1, .72], text: v.damUp > .95 ? 'dam, 64 m high' : v.damUp > .05 ? 'dam: ' + fmt(v.damUp * 100) + ' % left' : 'the dam is gone', side: 't' }); L.push({ at: [1.42, .35, .05], text: N ? '+' + fmt(v.beach) + ' ha' : 'new beach: ' + fmt(v.beach) + ' hectares', side: 'b' }); if (!N) L.push({ at: [.35, .46, .08], text: v.mud > 1 ? 'the river is brown with mud' : 'the river is clear', side: 'b' });
    G.labels(g, S, L); kit().header(g, A().headline(g, v.head), v.sub);
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  /* where a year stands on the bar of dates, whose steps are not equal */
  function datePos(t) { for (let i = 1; i < DATES.length; i++) if (t <= DATES[i]) return i - 1 + clamp((t - DATES[i - 1]) / (DATES[i] - DATES[i - 1]), 0, 1); return DATES.length - 1; }
  const DRAW = { physical: drawPhysical, biological: drawBiological, argue: drawArgue, succession: drawSuccession, timescales: drawTimescales };
  /* ============================================================
     THE LAB — set-ups, settings, the clock
     ============================================================ */
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 }), f1 = v => (+v).toLocaleString('en', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
  const SETUPS = [
    { value: 'physical', label: 'A fire under giants', teaches: ['D5.1'] },
    { value: 'biological', label: 'The stowaway', teaches: ['D5.2'] },
    { value: 'argue', label: 'Why are the foxes vanishing?', teaches: ['D5.3'] },
    { value: 'succession', label: 'An island is born', teaches: ['D5.4'] },
    { value: 'timescales', label: 'One stone, many dates', teaches: ['D5.5'] }
  ];
<<<<<<< HEAD
  const BASE = { setup: 'physical', wood: .3, damp: .45, wind: 8, dir: 0, fire: true, search: 0, tool: 'mice', live: true, act: 1970, season: 'wet', island: 'cruz', claim: 'none', e1: 'count', e2: 'newcomer', auto: false, sea: true, wind2: true, birds: true, fx: -.55, fy: -.35, look1: 1, look2: 2, look: 4 };
  const preset = o => Object.assign({}, BASE, o);
  const phyP = p => ({ wood: p.wood, damp: p.damp, wind: p.wind, dir: p.dir, fire: p.fire }), bioP = p => ({ search: p.search, tool: p.tool, act: p.tool === 'none' || p.live && p.tool === 'mice' ? null : p.act, season: p.season }), bioQ = S => { const q = bioP(S.p); if (S.p.live && S.p.tool === 'mice') q.act = S.drop; return q; }, sucP = p => ({ sea: p.sea, wind: p.wind2, birds: p.birds }), timP = p => ({ steps: 10, year: DATES[lastLook(p)] }), argP = (p, f) => ({ island: p.island, found: f, claim: p.claim === 'none' ? null : p.claim });
=======
  const BASE = { setup: 'physical', wood: .3, damp: .45, wind: 8, dir: 0, fire: true, search: 0, tool: 'none', act: 1970, season: 'wet', island: 'cruz', claim: 'none', sea: true, wind2: true, birds: true, fx: -.55, fy: -.35, look: 4 };
  const preset = o => Object.assign({}, BASE, o);
  const phyP = p => ({ wood: p.wood, damp: p.damp, wind: p.wind, dir: p.dir, fire: p.fire }), bioP = p => ({ search: p.search, tool: p.tool, act: p.tool === 'none' ? null : p.act, season: p.season }), sucP = p => ({ sea: p.sea, wind: p.wind2, birds: p.birds }), timP = p => ({ steps: 10, year: DATES[p.look] }), argP = (p, f) => ({ island: p.island, found: f, claim: p.claim === 'none' ? null : p.claim });
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  /* ---------------- predictions ---------------- */
  function phyWhy(p) {
    const r = phyAfter(phyP(p), 1), c = r.crowned, n = '<b>' + f0(Math.round(r.seedlings / 100) * 100) + '</b> on the hectare. '; if (p.fire === false) return 'Without a fire the cones stay shut and the ground stays under needles. Nothing is burnt, but nothing new begins, and all the dead wood is still there for the next fire.';
    if (r.burned < 5) return 'None. The needles were too damp and the fire went out at the edge. Nothing changed.'; if (c < 15) return n + 'The low fire warmed the cones high up. They opened, and seeds fell on warm, bare ground with light on it. The thick bark kept the giants alive.';
    if (phyAnswer(phyP(p)) === 'huge') return n + 'Where the flames stayed low, seeds fell by the thousand. But in ' + c + ' of the 100 squares the fire climbed into the crowns and burnt the cones' + (r.giantsDead ? ', and ' + r.giantsDead + ' of the 12 giants died.' : '.');
    return n + 'The flames climbed into the crowns and burnt the cones there too, so few seeds were left. ' + (r.giantsDead ? r.giantsDead + ' of the 12 giants died.' : '');
  }
<<<<<<< HEAD
  function bioWhy(p, q0, seen) {
    const q = q0 || bioP(p), r = bioAfter(q, 2020), a = bioAnswer(q, 2020), t = (seen ? 'You let the mice go in ' + fmtY(q.act) + ', with ' + seen.birds + ' birds and ' + seen.webs + ' webs to see. ' + (seen.birds < 150 ? '<b>By the time you could see it, most birds were gone.</b> ' : '') : p.live && p.tool === 'mice' && r.kinds < 11 ? 'You never let the mice go. ' : '') + r.webs + ' webs on the path on Guam, ' + r.websRota + ' on Rota. '; const on = p.tool !== 'none', all = r.kinds === 11; if (a === 'same') return t + (r.arrived == null ? 'The snake never got ashore, so the birds are still there to eat spiders.' : on && p.tool === 'mice' ? 'The snake came in ' + fmtY(Math.floor(r.arrived)) + ', but the baited mice killed the snakes in time. The birds are still there to eat spiders.' : 'The snake came ashore only in ' + fmtY(Math.floor(r.arrived)) + ' and has hardly spread yet. The birds are still there to eat spiders.');
    if (all && p.tool === 'mice') return t + 'Some birds were lost before the baited mice brought the snakes down, but every kind is still there. Fewer birds eat fewer spiders.';
    const late = p.search > 0 && r.arrived ? 'Searching some crates only made the snake arrive later, in about ' + fmtY(Math.floor(r.arrived)) + '. ' : '', plot = p.tool === 'fence' ? 'Inside the fence ' + (r.plotKinds > 6 ? (r.arrived == null || p.act <= r.arrived + 12 ? 'the birds never left, and webs are few.' : 'the birds are back, and webs are few.') : 'it stayed as silent as outside: the birds were already gone when the fence came.') : '';
    return t + late + 'Snakes ate the birds, and the birds had been eating the spiders. The snake never touched a spider. ' + (p.tool === 'traps' ? 'The traps caught too few snakes to save the birds. ' : p.tool === 'mice' && q.act != null ? 'The baited mice came too late for the kinds that were already gone. ' : '') + plot;
  }
  const argPair = p => ({ island: p.island, found: [p.e1, p.e2] }), argCount = p => ['', 'one', 'two', 'three'][argStand(argPair(p)).length];
  function argWhy(p) { const u = argStand(argPair(p)), n = u.length, F = ARG[p.island], s = [p.e1, p.e2].filter(k => argOut(p.island, k).length === 2)[0]; return (n === 3 ? 'All three. Every claim can explain both findings, so these two tests could not decide.' : n === 2 ? 'Two: ' + u.map(k => CLAIM[k]).join(' and ') + '. Your tests knocked one claim down.' : 'Only one: ' + CLAIM[u[0]] + '. “' + F[s].text + '” is something no other claim can explain.') + (n > 1 ? ' “I cannot tell yet” is an honest answer here. A good test is one that some claims cannot pass.' : ''); }
  function sucWhy(p) {
    const r = sucAfter(sucP(p), 2015), n = r.alive; if (!n) return 'None. With every door shut nothing arrived, and the island is still bare.';
    if (n < 10) return n + (n === 1 ? ' kind.' : ' kinds.') + ' The sea and the wind brought a few beach plants. Without gulls nothing fed the black sand, and hardly anything else could follow.';
    return n + ' kinds alive' + (p.sea && p.wind2 ? ', as scientists really counted' : '') + '. Gulls began to nest in 1986. Their droppings fed the ground, and they carried seeds as well. The birds did not plan it: they nested, and the ground changed.';
  }
  function timWhy(p) {
    const r = timAfter(timP(p)), a = timAnswer(timP(p)); return (a === 'five' ? 'In ' + DATESAY[lastLook(p)] + ' ' + (r.stone ? 'only ' + r.stone + ' are' : 'none are') + ' left. Mud fills the gaps between stones and smothers the insects. Look again later before you call it the end.' : a === 'fifty' ? r.stone + ' of the 100: on the way back.' : 'About as many as before: ' + r.stone + '. The mud has washed out to sea, and drifting insects filled the river again.') + (visits(p).some(k => timAfter({ steps: 10, year: DATES[k] }).stone < 20) && a === 'before' ? ' “The river is dead” was true on one day, and wrong as an ending.' : '') + (r.kinds < 33 && a === 'before' ? ' But the mix is different: ' + r.kinds + ' kinds instead of 37.' : '') + (a === 'before' ? ' And the lake is gone for good: a young forest grows on its floor.' : '') + (lastLook(p) >= 6 ? ' This is an estimate: nobody has looked yet.' : '');
  }
  const PREDICT = {
    physical: { ask: S => { const p = S.p; return p.fire === false ? '<b>No fire</b> is lit under these giant sequoias. How many baby sequoias will stand on this hectare next summer? Now there are almost none.' : 'A fire is lit under giant sequoias. The needles are <b>' + f0(p.damp * 100) + ' % damp</b>, the wind blows at <b>' + f0(p.wind) + ' km/h</b>' + (p.wind ? ', and the torch goes to the edge where the fire must run <b>' + (p.dir > 90 ? 'against' : 'with') + ' the wind</b>' : '') + ', and <b>' + f0(p.wood * 100) + ' %</b> of the dead wood is left. Now there are almost no baby sequoias. How many stand on this hectare next summer?'; }, options: [{ v: 'none', label: 'None' }, { v: 'thousands', label: '1,000 to 60,000' }, { v: 'huge', label: 'Over 60,000' }], answer: S => phyAnswer(phyP(S.p)), done: S => S.v.green >= 1, why: S => phyWhy(S.p) },
    biological: { ask: S => { const p = S.p; return 'A snake that eats birds may hide in the cargo for the island of Guam. ' + (p.search > 0 ? '<b>' + f0(p.search * 100) + ' of 100</b> crates are searched. ' : 'Nobody searches the crates. ') + (p.tool === 'none' || p.live && p.tool === 'mice' ? '' : 'From ' + fmtY(p.act) + ' people use <b>' + TOOLS[p.tool] + '</b>. ') + '' + (p.live && p.tool === 'mice' ? 'A crate of baited mice hangs ready: the bait kills these snakes. <b>Let it go when it seems needed</b>, and it is dropped every year from then on. ' : '') + 'On the next island, Rota, there is no such snake. In 2020, in the <b>' + p.season + ' season</b>, how many spider webs hang across a forest path on Guam?'; }, options: [{ v: 'same', label: 'About as many as on Rota' }, { v: 'twice', label: 'About 2 times as many' }, { v: 'ten', label: '5 to 25 times as many' }, { v: 'forty', label: 'More than 25 times as many' }], about: S => { const p = S.p; return [p.search, p.tool, p.live, p.live ? 0 : p.act, p.season].join(); }, answer: S => bioAnswer(bioQ(S), 2020), done: S => S.v.done, why: S => bioWhy(S.p, bioQ(S), S.seen) },
    argue: { ask: S => 'On <b>' + ISLAND[S.p.island] + '</b> the little island foxes are vanishing. Three claims stand on posts: a disease, hunger, a new predator. The boat leaves tonight, with time for <b>two tests</b> only. You chose <b>“' + FIND[S.p.e1] + '”</b> and <b>“' + FIND[S.p.e2] + '”</b>. Tap other envelopes to change. After these two tests, how many of the three claims can explain both findings?', options: [{ v: 'three', label: 'All three' }, { v: 'two', label: 'Two' }, { v: 'one', label: 'Only one' }], about: S => [S.p.island, S.p.e1, S.p.e2].join(), answer: S => argCount(S.p), done: S => S.v.done, now: S => S.p.auto ? 'Watch what each finding knocks down.' : S.cur ? 'Drag the card to a claim that <b>cannot</b> explain it. If every standing claim can, lay it on “explained by all”.' : 'Now open your envelopes: tap one.', why: S => argWhy(S.p) },
    succession: { ask: S => { const p = S.p, shut = [['sea', 'sea'], ['wind2', 'wind'], ['birds', 'birds']].filter(q => !p[q[0]]).map(q => q[1]); return 'This island rose from the sea in 1963, bare and black. Life can come through three doors: by sea, on the wind, with birds. ' + (shut.length ? 'You keep <b>' + shut.join(' and ') + '</b> shut. ' : 'All three are <b>open</b>; tap one to shut it. ') + 'How many kinds of plants are alive on the island in 2015?'; }, options: [{ v: 'none', label: 'None' }, { v: 'few', label: 'Fewer than 10' }, { v: 'many', label: 'About 50 or more' }], about: S => [S.p.sea, S.p.wind2, S.p.birds].join(), answer: S => sucAlive(sucP(S.p)), done: S => S.v.done, why: S => sucWhy(S.p) },
    timescales: { ask: S => { const V = visits(S.p).map(k => DATESAY[k]); return 'A stone in this river has <b>100 insects</b> on it. From 2011 to 2014 the dam is broken down, step by step, and years of mud wash past. You turn the same stone over on three visits: ' + V[0] + ', ' + V[1] + ' and <b>' + V[2] + '</b>. How many insects are on it on your last visit, in ' + V[2] + '?'; }, options: [{ v: 'five', label: 'Hardly any' }, { v: 'fifty', label: 'About 50' }, { v: 'before', label: 'About as many as before' }], about: S => visits(S.p).join(), answer: S => timAnswer(timP(S.p)), done: S => S.v.done, now: S => S.p.auto ? 'Watch the three visits.' : S.v.wait === 'turn' ? 'You are at the river: <b>turn the stone over.</b>' : S.v.wait === 'line' ? 'Hang the headline that is <b>true today</b> on the stone.' : 'Watch the river until your next visit.', why: S => timWhy(S.p) }
=======
  function bioWhy(p) {
    const r = bioAfter(bioP(p), 2020), a = bioAnswer(bioP(p), 2020), t = r.webs + ' webs on the path on Guam, ' + r.websRota + ' on Rota. '; const on = p.tool !== 'none', all = r.kinds === 11; if (a === 'same') return t + (r.arrived == null ? 'The snake never got ashore, so the birds are still there to eat spiders.' : on && p.tool === 'mice' ? 'The snake came in ' + fmtY(Math.floor(r.arrived)) + ', but the baited mice killed the snakes in time. The birds are still there to eat spiders.' : 'The snake came ashore only in ' + fmtY(Math.floor(r.arrived)) + ' and has hardly spread yet. The birds are still there to eat spiders.');
    if (all && p.tool === 'mice') return t + 'Some birds were lost before the baited mice brought the snakes down, but every kind is still there. Fewer birds eat fewer spiders.';
    const late = p.search > 0 && r.arrived ? 'Searching some crates only made the snake arrive later, in about ' + fmtY(Math.floor(r.arrived)) + '. ' : '', plot = p.tool === 'fence' ? 'Inside the fence ' + (r.plotKinds > 6 ? (r.arrived == null || p.act <= r.arrived + 12 ? 'the birds never left, and webs are few.' : 'the birds are back, and webs are few.') : 'it stayed as silent as outside: the birds were already gone when the fence came.') : '';
    return t + late + 'Snakes ate the birds, and the birds had been eating the spiders. The snake never touched a spider. ' + (p.tool === 'traps' ? 'The traps caught too few snakes to save the birds. ' : p.tool === 'mice' ? 'The baited mice came too late for the kinds that were already gone. ' : '') + plot;
  }
  function argWhy(p) { const c = p.island === 'cruz'; return 'Before you look, “you cannot tell yet” is a fair answer. After all five findings only one claim is left. ' + (c ? 'On Santa Cruz it is the <b>new predator</b>: golden eagles killed 21 of 29 dead foxes, and they had only just begun to nest there.' : 'On Santa Catalina it is <b>disease</b>: nearly every fox tested after the crash had met distemper. The same loss had another cause here.'); }
  function sucWhy(p) {
    const n = sucAfter(sucP(p), 1995).found - sucAfter(sucP(p), 1985).found, a = sucAnswer(sucP(p)); if (a === 'none') return sucAfter(sucP(p), 1995).found === 0 ? 'Nothing came. With every door closed the island is still bare.' : 'None came. Without the gulls nothing feeds the black sand, and the few beach plants stay alone.';
    return n + ' new kinds in ten years. The gulls’ droppings fed the ground, and gulls carry seeds as well. The birds did not plan it: they nested, and the ground changed.';
  }
  function timWhy(p) {
    const r = timAfter(timP(p)), a = timAnswer(timP(p)); return (a === 'five' ? 'In ' + DATESAY[p.look] + ' ' + (r.stone ? 'only ' + r.stone + ' are' : 'none are') + ' left. Mud fills the gaps between stones and smothers the insects. Look again later before you call it the end.' : a === 'fifty' ? r.stone + ' of the 100: on the way back.' : 'About as many as before: ' + r.stone + '. The mud has washed out to sea, and drifting insects filled the river again.') + (r.kinds < 33 && a === 'before' ? ' But the mix is different: ' + r.kinds + ' kinds instead of 37.' : '') + (a === 'before' ? ' And the lake is gone for good: a young forest grows on its floor.' : '') + (p.look >= 6 ? ' This is an estimate: nobody has looked yet.' : '');
  }
  const PREDICT = {
    physical: { ask: S => { const p = S.p; return p.fire === false ? '<b>No fire</b> is lit under these giant sequoias. How many baby sequoias will stand on this hectare next summer? Now there are almost none.' : 'A fire is lit under giant sequoias. The needles are <b>' + f0(p.damp * 100) + ' % damp</b>, the wind blows at <b>' + f0(p.wind) + ' km/h</b>' + (p.wind ? (p.dir > 90 ? ' against the fire' : ' into the forest') : '') + ', and <b>' + f0(p.wood * 100) + ' %</b> of the dead wood is left. Now there are almost no baby sequoias. How many stand on this hectare next summer?'; }, options: [{ v: 'none', label: 'None: all burnt or none came' }, { v: 'hundreds', label: 'Under 1,000' }, { v: 'thousands', label: '1,000 to 60,000' }, { v: 'huge', label: 'Over 60,000' }], answer: S => phyAnswer(phyP(S.p)), done: S => S.v.green >= 1, why: S => phyWhy(S.p) },
    biological: { ask: S => { const p = S.p; return 'A snake that eats birds may hide in the cargo for the island of Guam. ' + (p.search > 0 ? '<b>' + f0(p.search * 100) + ' of 100</b> crates are searched. ' : 'Nobody searches the crates. ') + (p.tool === 'none' ? '' : 'From ' + fmtY(p.act) + ' people use <b>' + TOOLS[p.tool] + '</b>. ') + 'On the next island, Rota, there is no such snake. In 2020, in the <b>' + p.season + ' season</b>, how many spider webs hang across a forest path on Guam?'; }, options: [{ v: 'fewer', label: 'Fewer than on Rota' }, { v: 'same', label: 'About as many as on Rota' }, { v: 'twice', label: 'About 2 times as many' }, { v: 'ten', label: 'About 10 times as many' }, { v: 'forty', label: 'About 40 times as many' }], answer: S => bioAnswer(bioP(S.p), 2020), done: S => S.v.done, why: S => bioWhy(S.p) },
    argue: { ask: S => 'On <b>' + ISLAND[S.p.island] + '</b> the little island foxes are vanishing. Three claims stand on the posts. You will turn over five findings. Which claim will still stand at the end?', options: [{ v: 'disease', label: 'A disease' }, { v: 'hunger', label: 'Hunger' }, { v: 'hunter', label: 'A new predator' }, { v: 'cannot', label: 'You will not be able to tell' }], answer: S => argAnswer(argP(S.p, ARG_IDS)), done: S => S.v.done, why: S => argWhy(S.p) },
    succession: { ask: S => { const p = S.p, n = sucAfter(sucP(p), 1985).found; return 'This island rose from the sea in 1963, bare and black. By 1985 <b>' + n + ' kinds</b> of plants have ' + (n ? 'reached it, and for years no new one has come' : 'reached it') + '. ' + (p.birds ? 'In 1986 gulls begin to nest, trample and leave droppings. ' : 'The <b>birds are kept away</b>. ') + 'In the next ten years there will be…'; }, options: [{ v: 'die', label: 'Fewer: the plants die off' }, { v: 'none', label: 'Still nothing new' }, { v: 'few', label: 'A few new kinds' }, { v: 'many', label: 'Ten or more new kinds' }], answer: S => sucAnswer(sucP(S.p)), done: S => S.v.t >= 1995 - 1e-6, why: S => sucWhy(S.p) },
    timescales: { ask: S => 'A stone in this river has <b>100 insects</b> on it. From 2011 to 2014 the dam is broken down, step by step, and years of mud wash past. You turn the stone over in <b>' + DATESAY[S.p.look] + '</b>. How many insects are on it?', options: [{ v: 'five', label: 'Hardly any' }, { v: 'fifty', label: 'About 50' }, { v: 'before', label: 'About as many as before' }], answer: S => timAnswer(timP(S.p)), done: S => S.v.done, why: S => timWhy(S.p) }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  };
  const ISLAND = { cruz: 'Santa Cruz Island', catalina: 'Santa Catalina Island' };

  /* ---------------- the clock ---------------- */
  const HOME = { physical: [.42, 5.4], biological: [.36, 5.4], argue: [.30, 4.6], succession: [.50, 5.2], timescales: [.52, 5.4] };
  function setup(S) {
    const p = S.p, H = HOME[p.setup]; S.ta = 0; S.ts = 0; S.sum = 0; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: H[0], dist: H[1], target: [0, 0, .3], fov: .50 }); S.cam.minDist = H[1] * .15; S.cam.maxDist = H[1] * 3; S.camFor = p.setup; }
<<<<<<< HEAD
    if (p.setup === 'physical') { S.M = phyNew(phyP(p)); S.rows = [[0, 0]]; } if (p.setup === 'biological') { S.drop = null; S.seen = null; S.M = bioNew(bioP(p)); S.rows = [bioRead(S.M, bioP(p))]; } if (p.setup === 'argue') { S.M = argNew(p); S.cur = null; S.down = {}; S.sorted = {}; S.carry = null; S.slip = null; if (p.claim !== 'none' && !(S.t > 0)) p.claim = 'none'; } if (p.setup === 'succession') { S.M = sucNew(sucP(p)); S.list = []; S.rows = [sucRead(S.M, sucP(p))]; } if (p.setup === 'timescales') { S.M = timNew(timP(p)); S.rows = [timRead(S.M, timP(p))]; S.seen3 = []; S.hung3 = []; S.carry = null; S.slip = null; }
=======
    if (p.setup === 'physical') { S.M = phyNew(phyP(p)); S.rows = [[0, 0]]; } if (p.setup === 'biological') { S.M = bioNew(bioP(p)); S.rows = [bioRead(S.M, bioP(p))]; } if (p.setup === 'argue') S.M = argNew(p); if (p.setup === 'succession') { S.M = sucNew(sucP(p)); S.list = []; S.rows = [sucRead(S.M, sucP(p))]; } if (p.setup === 'timescales') { S.M = timNew(timP(p)); S.rows = [timRead(S.M, timP(p))]; }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    S.v = view(S);
  }
  function step(S, dt) {
    const p = S.p; S.ta += dt; S.ts += dt;
    if (p.setup === 'physical') { const q = phyP(p), m = phyMinutes(q); if (p.fire !== false && m < Infinity && S.M.front < 100) { phyStep(S.M, q, dt * m / 14); if (S.M.front >= 100) S.ts = 0; } else { if (m === Infinity) S.M.out = true; if (S.ts > 1.2) S.sum = Math.min(5, S.sum + dt * (S.sum < 1 ? .30 : .42)); } }
<<<<<<< HEAD
    if (p.setup === 'biological') { const t0 = S.M.t; bioStep(S.M, bioQ(S), dt * (t0 < 1958 ? 5 : t0 < 1992 ? 2.2 : 5)); if (S.M.t - S.rows[S.rows.length - 1].t > .45 || S.M.t >= 2020 && t0 < 2020) S.rows.push(bioRead(S.M, bioQ(S))); }
    if (p.setup === 'argue') { if (S.slip && (S.slip.t -= dt) <= 0) S.slip = null; if (p.auto && S.ts > 1.5) { S.ts = 0; const q = cardLeft(S); if (S.cur) lay(S, q[0] || 'all'); else { const k = [p.e1, p.e2].find(i => !S.M.found.includes(i)); if (k) openCard(S, k); } } }
    if (p.setup === 'succession') { const q = sucP(p), b = [S.M.sea, S.M.wind, S.M.birds]; sucStep(S.M, q, dt * (S.M.t < 1985 ? 2 : 1.9)); ['sea', 'wind', 'birds'].forEach((d, i) => { for (let k = b[i]; k < S.M[d]; k++) S.list.push({ door: d }); }); const r = sucRead(S.M, q); if (r.year !== S.rows[S.rows.length - 1].year) S.rows.push(r); }
    if (p.setup === 'timescales') {
      if (S.slip && (S.slip.t -= dt) <= 0) S.slip = null; const n = S.hung3.length, end = DATES[visits(p)[Math.min(2, n)]], d = n > 2 ? 0 : Math.min(end - S.M.t, dt * (S.M.t < 2018 ? .75 : 12)); if (d > 0) { timStep(S.M, timP(p), d); S.ts = 0; if (S.M.t - S.rows[S.rows.length - 1].t > .04) S.rows.push(timRead(S.M, timP(p))); }
      else if (n < 3 && p.auto && S.ts > 1.1) { S.ts = 0; if (!S.seen3[n]) S.seen3[n] = timRead(S.M, timP(p)); else S.hung3[n] = lineOf(S.seen3[n].stone); } }
=======
    if (p.setup === 'biological') { const t0 = S.M.t; bioStep(S.M, bioP(p), dt * (t0 < 1958 ? 5 : t0 < 1992 ? 2.2 : 5)); if (S.M.t - S.rows[S.rows.length - 1].t > .45 || S.M.t >= 2020 && t0 < 2020) S.rows.push(bioRead(S.M, bioP(p))); }
    if (p.setup === 'argue' && S.ts > 3.6 && S.M.found.length < 5) { S.ts = 0; argStep(S.M, { next: ARG_IDS.find(i => !S.M.found.includes(i)) }); }
    if (p.setup === 'succession') { const q = sucP(p), b = [S.M.sea, S.M.wind, S.M.birds]; sucStep(S.M, q, dt * (S.M.t < 1985 ? 2 : 1.9)); ['sea', 'wind', 'birds'].forEach((d, i) => { for (let k = b[i]; k < S.M[d]; k++) S.list.push({ door: d }); }); const r = sucRead(S.M, q); if (r.year !== S.rows[S.rows.length - 1].year) S.rows.push(r); }
    if (p.setup === 'timescales') { const end = DATES[p.look], d = Math.min(end - S.M.t, dt * (S.M.t < 2018 ? .42 : 9)); if (d > 0) { timStep(S.M, timP(p), d); if (S.M.t - S.rows[S.rows.length - 1].t > .04) S.rows.push(timRead(S.M, timP(p))); } }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    S.v = view(S);
  }
  const ins = n => n + (n === 1 ? ' insect' : ' insects');
  function view(S) {
    const p = S.p;
    if (p.setup === 'physical') {
      const q = phyP(p), r = phyRead(S.M, q, 1), sum = S.sum, green = clamp(sum, 0, 1), left = sum <= 1 ? 1 : phyLeft(sum), burning = p.fire !== false && !S.M.out && S.M.front < 100 && S.ta > .01, v = Object.assign(r, { burning, green, left, sum, tall: 1 + .45 * Math.max(0, sum - 1), falling: S.M.front > 0 && sum < .7, seedlings: Math.round(phyAfter(q, 1).seedlings * left) * (green > .01 ? 1 : 0) });
      v.head = S.M.front === 0 && !S.M.out && p.fire !== false ? 'One hectare of giant sequoias. The torch is ready' : burning ? 'Minute ' + f0(S.M.t) + ': flames ' + (r.flame < 1 ? f0(r.flame * 100) + ' cm' : f1(r.flame) + ' m') + ' high' + (r.crowned ? '. The fire has climbed into the crowns' : ' creep round the trunks') : sum < .02 ? (p.fire === false ? 'No fire is lit' : r.burned < 5 ? 'Too damp: the fire went out at the edge' : 'The fire is out. ' + r.giants + ' of 12 giants ' + (r.giants === 1 ? 'is' : 'are') + ' alive') : 'Summer ' + f0(Math.max(1, Math.floor(sum + .001))) + (p.fire === false ? ' without a fire: ' : ' after the fire: ') + f0(Math.round(v.seedlings / 100) * 100) + ' baby sequoias, ' + r.giants + (r.giants === 1 ? ' giant alive' : ' giants alive');
      v.sub = '100 m by 100 m, trees drawn too low, flames too high · one green dot for about 100 seedlings · Sierra Nevada, California' + (green >= 1 ? ' · seedlings counted after 26 real fires' : ''); return v;
    }
    if (p.setup === 'biological') {
<<<<<<< HEAD
      const bq = bioQ(S), r = bioRead(S.M, bq), v = Object.assign(r, { done: S.M.t >= 2020 - 1e-6, live: p.live && p.tool === 'mice', acting: p.tool !== 'none' && bq.act != null && S.M.t >= bq.act, rotaTotal: r.rotaBirds.reduce((a, b) => a + b, 0) }), y = f0(Math.floor(r.t + 1e-6)).replace(',', '');
      v.head = r.t < 1945.2 ? 'Guam, 1945: war cargo comes in crates. ' + r.total + ' forest birds of 11 kinds, and hardly a web' : y + ': ' + (r.arrived == null ? 'no snake has come ashore yet' : r.snakes < .05 ? (r.kinds < 11 ? 'the snakes are gone, but ' + (11 - r.kinds) + ' kinds of bird are lost' : 'snakes are ashore, but few reach this forest yet') : r.kinds + ' of 11 kinds of bird left, ' + r.webs + ' webs on the path');
      v.sub = 'birds one for one, snakes and webs large · webs were compared between islands · traps, and mice before 2010, are “what if”'; return v;
    }
    if (p.setup === 'argue') {
      const q = argP(p, S.M.found), r = argRead(S.M, q), up = ARG.claims.filter(k => !S.down[k]), sorted = Object.keys(S.sorted).length, v = Object.assign(r, { done: !!(S.sorted[p.e1] && S.sorted[p.e2]), claim: p.claim, up }), n = up.length, nm = up.map(k => CLAIM[k]).join(' and '), c = v.done && p.claim !== 'none' ? p.claim : null;
      v.verdict = !c ? null : c === 'cannot' ? (n > 1 ? { ok: 1, text: 'You sign “I cannot tell yet”. Right: ' + nm + ' can both still be true' } : { ok: 0, text: 'Only one claim is left standing. You can tell' }) : !up.includes(c) ? { ok: 0, text: 'No. A finding knocked that claim down' } : n === 1 ? { ok: 1, text: 'You sign “' + CLAIM[c] + '”. It holds: only this claim explains it all' } : { ok: 0, text: 'Not yet. ' + up.filter(k => k !== c).map(k => CLAIM[k]).join(' and ') + ' can explain it too' }; if (v.verdict && n === 3) v.verdict.text = v.verdict.text.replace('can both still be true', 'can all still be true').replace('a disease and hunger and', 'a disease, hunger and');
      v.head = v.verdict ? v.verdict.text : S.cur ? 'Which claims cannot explain this finding?' : v.done ? (n === 1 ? 'One claim still stands. Will you sign it?' : (n === 3 ? 'All three' : 'Two') + ' claims still stand. What will you sign?') : sorted ? 'One envelope left' : ISLAND[p.island] + ', 1999. The boat leaves tonight: time for two tests';
      v.sub = 'three claims on posts, five tests in envelopes · ' + ISLAND[p.island] + ', California' + (p.island === 'catalina' ? ' · scientists say “most likely a disease”' : ''); return v;
=======
      const r = bioRead(S.M, bioP(p)), v = Object.assign(r, { done: S.M.t >= 2020 - 1e-6, acting: p.tool !== 'none' && S.M.t >= p.act, rotaTotal: r.rotaBirds.reduce((a, b) => a + b, 0) }), y = f0(Math.floor(r.t + 1e-6)).replace(',', '');
      v.head = r.t < 1945.2 ? 'Guam, 1945: war cargo comes in crates. ' + r.total + ' forest birds of 11 kinds, and hardly a web' : y + ': ' + (r.arrived == null ? 'no snake has come ashore yet' : r.snakes < .05 ? (r.kinds < 11 ? 'the snakes are gone, but ' + (11 - r.kinds) + ' kinds of bird are lost' : 'snakes are ashore, but few reach this forest yet') : r.kinds + ' of 11 kinds of bird left, ' + r.webs + ' webs on the path');
      v.sub = 'birds one for one · snakes and webs drawn large · webs were compared between islands, not counted before the snake came · traps and mice are “what if”'; return v;
    }
    if (p.setup === 'argue') {
      const q = argP(p, S.M.found), r = argRead(S.M, q), v = Object.assign(r, { done: S.M.found.length >= 5, claim: q.claim, signed: argSign(q) }); const n = r.found.length, s = v.signed.result, nm = q.claim ? CLAIM[q.claim] : '';
      v.head = q.claim && n ? 'You sign “' + nm + '”: ' + ({ ready: 'it holds. A finding fits it alone, and each other claim has failed', shared: 'not yet. Your findings fit other claims just as well', open: 'not yet. ' + v.signed.rivals.map(c => CLAIM[c]).join(' and ') + ' could still be true', against: 'no. A finding speaks against it', empty: 'turn over a finding first' })[s] : n === 0 ? ISLAND[p.island] + ', 1999. The foxes are vanishing. Three claims, no findings yet' : n + ' of 5 findings turned over. ' + (r.ready ? 'Only one claim still stands' : 'More than one claim still stands');
      v.sub = 'green: a finding fits the claim, red: it speaks against it · ' + ISLAND[p.island] + ', California'; return v;
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    }
    if (p.setup === 'succession') {
      const r = sucRead(S.M, sucP(p)), dead = r.found - r.alive, rank = S.list.map((_, i) => i).sort((a, b) => (a * .618) % 1 - (b * .618) % 1), gone = rank.slice(0, Math.max(0, dead)), list = S.list.map((z, i) => ({ door: z.door, alive: !gone.includes(i) })), d = Math.hypot(p.fx - SUR.gull[0], (p.fy - SUR.gull[1]) * 1.2), inn = r.gulls && d < .80 * Math.sqrt(r.green / 13) + .02, u = r.alive ? clamp((r.t - 1965) / 40, 0, 1) : 0;
      const v = Object.assign(r, { done: S.M.t >= 2015 - 1e-6, kindsList: list, greenN: Math.round(2300 * clamp(r.green / 13, 0, 1)), coast: Math.round(clamp((r.t - 1966) * 9, 0, 220) * (r.alive ? 1 : 0)), moss: clamp((r.t - 1967) / 25, 0, 1), frame: inn ? { kinds: 8, cover: 90 } : { kinds: Math.round(4.4 * u), cover: Math.round(7 * u) } });
      v.head = S.M.t < 1963.1 ? 'November 1963: a volcano rises out of the sea off Iceland. Nothing lives on it' : f0(r.year).replace(',', '') + ': ' + (r.found ? r.alive + (r.alive === 1 ? ' kind of plant alive' : ' kinds of plants alive') + (r.gulls ? (r.year < 1995 ? '. The gulls’ ground is turning green' : '. The gulls’ ground is thick and green') : ' on black sand') : 'steam, ash and bare lava');
      v.sub = 'plants drawn large · Surtsey, Iceland · ' + (r.isReal && p.sea && p.wind2 && p.birds ? 'the real yearly counts' : 'your “what if”: a door is closed') + ' · one pot for each kind of plant, in the colour of its door'; return v;
    }
<<<<<<< HEAD
    const r = timRead(S.M, timP(p)), n = S.hung3.length, there = n < 3 && S.M.t >= DATES[visits(p)[n]] - 1e-6, v = Object.assign(r, { done: n > 2, seen: S.seen3.slice(), at: n < 3 ? n : -1, wait: !there || !S.ta ? null : S.seen3[n] ? 'line' : 'turn' }), y = f0(Math.floor(r.t)).replace(',', '');
    v.head = n > 2 ? 'Three visits, three headlines, one river. Which one is the end of the story?' : v.wait === 'turn' ? y + '. Your visit: turn the stone over' : v.wait === 'line' ? y + ': ' + ins(S.seen3[n].stone) + ' on the stone. Which headline is true today?' : r.t < 2010.05 ? 'The Elwha, 2010: a dam 64 m high, and mud behind it. Three visits are planned' : y + ': ' + (r.damUp > .99 ? 'the dam still stands' : r.damUp > .01 ? 'the dam is coming down' : 'the dam is gone') + (r.mud > 1 ? ', and the water is brown with mud' : '');
    v.sub = 'heights stretched, trees and insects drawn large · Elwha River, Washington · fitted to nine years of real counts · after 2018: an estimate'; return v;
  }
  function openCard(S, k) { argStep(S.M, { next: k }); S.cur = k; S.slip = null; S.v = view(S); }
  /* the open card is laid on a claim, or on the tray for findings that every claim still standing can explain */
  function lay(S, to) {
    const left = cardLeft(S), at = to === 'all' ? CAS.all : CAS.post[to], up = [at[0], at[1], to === 'all' ? .45 : .98]; if (to === 'all' ? !left.length : left.includes(to)) { if (to !== 'all') S.down[to] = true; if (!cardLeft(S).length) { S.sorted[S.cur] = true; S.cur = null; } S.slip = null; }
    else S.slip = { at: up, t: 3, text: to === 'all' ? 'look again. ' + CLAWS[left[0]] : S.down[to] ? 'this one is down already' : CLAIM[to] + ' can explain this' }; S.v = view(S);
  }
  function onDrag(S, e) {
    const p = S.p, id = e.id, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, tap = e.phase === 'end'; if (e.phase === 'start') { S.pull = 0; S.v0 = Object.assign({}, p); }
    if (id === 'torch') {
      if (e.phase === 'start') S.pull0 = [e.x, e.y]; const far = Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14, G = G3(), d = k => { const q = G.at(S, [torchAt(k)[0], torchAt(k)[1], .2]); return Math.hypot(q.x - e.x, q.y - e.y); }, to = d(180) < d(0) ? 180 : 0;
      if (!tap) { S.hold = far ? { at: torchAt(to) } : null; S.v = view(S); return; } S.hold = null; if (far) { S.v = view(S); set('dir', to); return; } if (!A().choose('fire', p.fire === false)) set('fire', p.fire === false); return;
    } if (/^d(sea|wind|birds)$/.test(id)) { if (tap) { const k = id.slice(1) === 'wind' ? 'wind2' : id.slice(1); set(k, !p[k]); } return; }
    if (id === 'drop') { if (tap && S.ta && S.drop == null && !S.v.done) { S.drop = Math.ceil(S.M.t * 20) / 20; S.seen = { birds: S.v.total, webs: S.v.webs }; S.v = view(S); } return; }
    if (/^f/.test(id) && id !== 'frame' && !/^flag/.test(id)) {
      if (!tap) return; const k = id.slice(1), mine = k === p.e1 || k === p.e2, at = [CAS.find[k][0], CAS.find[k][1], .32]; if (S.v.done) { openCard(S, k); return; }
      if (mine) { if (S.ta) openCard(S, k); else { S.slip = { at, t: 3, text: 'answer the question first' }; S.v = view(S); } return; }
      if (S.ta) { S.slip = { at, t: 3, text: 'time for two only' }; S.v = view(S); return; } p.e1 = p.e2; p.e2 = k; p.claim = 'none'; setup(S); return;
    }
    if (id === 'card') { if (!tap) { S.carry = { x: e.x, y: e.y }; return; } S.carry = null; let best = null, bd = S.cam && S.cam._rect && S.cam._rect.w < 640 ? 62 : 95; const sp = { disease: [...CAS.post.disease.slice(0, 2), .72], hunger: [...CAS.post.hunger.slice(0, 2), .72], hunter: [...CAS.post.hunter.slice(0, 2), .72], all: [CAS.all[0], CAS.all[1], .34] }; Object.keys(sp).forEach(k => { const q = G3().at(S, sp[k]), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = k; } }); if (best) lay(S, best); return; }
    if (/^flag\d/.test(id)) { if (e.phase !== 'move') return; const V = visits(p), n = +id[4], q = Math.round(G3().along(S, e, [ELW.bar[0], ELW.bar[1], .04], [ELW.bar[2], ELW.bar[1], .04]) * 7), lo = n ? V[n - 1] + 1 : 0, hi = n < 2 ? V[n + 1] - 1 : 7, to = clamp(q, Math.min(lo, hi), hi); if (V[n] !== to) { V[n] = to; [p.look1, p.look2, p.look] = V; setup(S); } return; }
    if (id === 'turn') { if (tap && S.v.wait === 'turn') { S.seen3[S.hung3.length] = timRead(S.M, timP(p)); S.v = view(S); } return; }
    if (/^line\d/.test(id)) {
      if (!tap) { S.carry = { k: +id[4], x: e.x, y: e.y }; return; } S.carry = null; const n = S.hung3.length, z = S.seen3[n], k = LINES[+id[4]].k; if (!z) return; const w = G3().at(S, [ELW.X[n], ELW.y, .1]), h = G3().at(S, chipAt(+id[4])); if (Math.hypot(e.x - h.x, e.y - h.y) > 14 && Math.hypot(e.x - w.x, e.y - w.y) > 95) return;
      if (lineOf(z.stone) === k) { S.hung3[n] = k; S.slip = null; S.ts = 0; } else S.slip = { at: [ELW.X[n], ELW.y, .22], t: 3, text: 'count again: ' + z.stone }; S.v = view(S); return;
    }
    if (/^c/.test(id)) { if (tap && S.v.done && !S.cur) { const k = id.slice(1); if (!A().choose('claim', k)) p.claim = k; S.v = view(S); } return; }
    if (e.phase !== 'move') return; S.pull -= e.dy;
    if (id === 'wood') set('wood', clamp(Math.round((S.v0.wood + S.pull * .008) * 20) / 20, 0, 1)); if (id === 'wind') set('wind', clamp(Math.round((S.v0.wind + S.pull * .25) / 2) * 2, 0, 40));
    if (id === 'search') set('search', Math.round(along(S, [-1.65, GUA.pier, .14], [1.35, GUA.pier, .14], e) * 10) / 10); if (id === 'act') set('act', 1945 + Math.round(along(S, [GUA.bar[0], GUA.bar[1], 0], [GUA.bar[2], GUA.bar[1], 0], e) * 15) * 5);
=======
    const r = timRead(S.M, timP(p)), v = Object.assign(r, { done: S.M.t >= DATES[p.look] - 1e-6 }), y = f0(Math.floor(r.t)).replace(',', '');
    v.head = r.t < 2010.05 ? 'The Elwha, 2010: a dam 64 m high has stood here for 80 years. Mud lies deep behind it' : y + ': ' + (r.damUp > .99 ? 'the dam still stands, ' + ins(r.stone) + ' on the stone' : ins(r.stone) + ' on the stone, ' + r.kinds + ' kinds in the river' + (r.mud > 1 ? '. The water is brown with mud' : ''));
    v.sub = 'heights stretched, trees and insects drawn large · Elwha River, Washington · fitted to nine years of real counts · after 2018: an estimate'; return v;
  }
  function onDrag(S, e) {
    const p = S.p, id = e.id, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, tap = e.phase === 'end'; if (e.phase === 'start') { S.pull = 0; S.v0 = Object.assign({}, p); }
    if (id === 'torch') { if (tap && !A().choose('fire', p.fire === false)) set('fire', p.fire === false); return; } if (/^d(sea|wind|birds)$/.test(id)) { if (tap) { const k = id.slice(1) === 'wind' ? 'wind2' : id.slice(1); set(k, !p[k]); } return; }
    if (/^f/.test(id) && id !== 'frame') { if (tap && S.ta) { S.ts = 0; argStep(S.M, { next: id.slice(1) }); S.v = view(S); } return; } if (/^c/.test(id)) { if (tap) { p.claim = p.claim === id.slice(1) ? 'none' : id.slice(1); S.v = view(S); } return; }
    if (e.phase !== 'move') return; S.pull -= e.dy;
    if (id === 'wood') set('wood', clamp(Math.round((S.v0.wood + S.pull * .008) * 20) / 20, 0, 1)); if (id === 'wind') set('wind', clamp(Math.round((S.v0.wind + S.pull * .25) / 2) * 2, 0, 40));
    if (id === 'search') set('search', Math.round(along(S, [-1.65, GUA.pier, .14], [1.35, GUA.pier, .14], e) * 10) / 10); if (id === 'act') set('act', 1945 + Math.round(along(S, [GUA.bar[0], GUA.bar[1], 0], [GUA.bar[2], GUA.bar[1], 0], e) * 15) * 5);
    if (id === 'look') set('look', Math.max(1, Math.round(along(S, [ELW.bar[0], ELW.bar[1], .04], [ELW.bar[2], ELW.bar[1], .04], e) * 7)));
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    if (id === 'frame') { const q = under(S, e.x, e.y, [p.fx, p.fy, .24]), c = S.cam, r = q.map((v, i) => v - c.eye[i]), k = (.24 - c.eye[2]) / (r[2] || -1e-6); p.fx = clamp(Math.round((c.eye[0] + r[0] * k) * 20) / 20, -1, 1.05); p.fy = clamp(Math.round((c.eye[1] + r[1] * k) * 20) / 20, -.55, .55); S.v = view(S); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  const LOW = () => .06;      // the camera stays above the bench, the ground and the sea
  function drawStage(S, g) { if (!S.v) S.v = view(S); if (S.cam) S.cam.phi = Math.max(LOW(S), S.cam.phi); DRAW[S.p.setup](S, g); }

  /* ============================================================
     GRAPHS AND NUMBERS
     ============================================================ */
  const GR = '#7ED957', BL = '#6FB4FF', OR = '#FFB35C', RD = '#FF7D6B', GY = '#8FA0C0', PALE = '#E8EEF8', yr = x => String(Math.round(x));
  function waitCard(g, t) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); c.save(); c.fillStyle = '#A9B6D3'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '500 13px "IBM Plex Sans",sans-serif'; kit().wrapText(c, t, g.w / 2, g.h / 2 - 10, g.w - 50, 18, 3); c.restore(); }
  function bars(g, rows, max, unit) { const c = g.ctx; c.clearRect(0, 0, g.w, g.h); const n = rows.length, x0 = Math.min(200, g.w * .42), x1 = g.w - 84, h = Math.min(34, (g.h - 30) / n - 6); c.save(); c.textBaseline = 'middle'; rows.forEach(([t, v, col], i) => { const y = 16 + i * ((g.h - 24) / n) + ((g.h - 24) / n - h) / 2, w = Math.max(1.5, (x1 - x0) * clamp(v / max, 0, 1)); c.fillStyle = '#DCE6F6'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillText(kit().fitText(c, t, x0 - 16), x0 - 8, y + h / 2); c.fillStyle = col; c.fillRect(x0, y, w, h); c.textAlign = 'left'; c.fillStyle = '#F2F6FF'; c.fillText(f0(v) + (unit || ''), x0 + w + 7, y + h / 2); }); c.restore(); }
  const chart = (g, keys, cfg) => { const K = kit(), k = K.plotKey(g, keys), P = g.Plot(Object.assign({ pad: { t: k.t }, xfmt: f0, yfmt: f0 }, cfg)).frame(); return { P, end: () => k.draw(P) }; };
  /* the findings as a table: a row for each, a column for each claim */
  function table(g, S) {
    const c = g.ctx, v = S.v, F = ARG[S.p.island], W = g.w, H = g.h, x0 = Math.min(150, W * .32), cw = (W - x0 - 10) / 3, rh = (H - 34) / 5; c.clearRect(0, 0, W, H); c.save(); c.textBaseline = 'middle'; c.textAlign = 'center'; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.fillStyle = '#DCE6F6'; ARG.claims.forEach((k, i) => c.fillText(CLAIM[k], x0 + cw * (i + .5), 14));
<<<<<<< HEAD
    ARG_IDS.forEach((id, r) => { const y = 28 + rh * r, on = v.found.includes(id); c.textAlign = 'left'; c.fillStyle = on ? '#E7EDFB' : '#7484A4'; c.font = '500 12px "IBM Plex Sans",sans-serif'; c.fillText(FIND[id], 10, y + rh / 2); ARG.claims.forEach((k, i) => { const s = F[id][k], x = x0 + cw * i + 3; c.fillStyle = !on ? 'rgba(150,170,210,.08)' : s >= 0 ? 'rgba(94,192,74,.70)' : s < 0 ? 'rgba(216,67,46,.80)' : 'rgba(150,170,210,.18)'; c.beginPath(); c.roundRect(x, y + 2, cw - 6, rh - 5, 4); c.fill(); c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.font = '600 11.5px "IBM Plex Sans",sans-serif'; c.fillText(!on ? '?' : s < 0 ? 'cannot explain' : 'can explain', x + (cw - 6) / 2, y + rh / 2); }); }); c.restore();
=======
    ARG_IDS.forEach((id, r) => { const y = 28 + rh * r, on = v.found.includes(id); c.textAlign = 'left'; c.fillStyle = on ? '#E7EDFB' : '#7484A4'; c.font = '500 12px "IBM Plex Sans",sans-serif'; c.fillText(FIND[id], 10, y + rh / 2); ARG.claims.forEach((k, i) => { const s = F[id][k], x = x0 + cw * i + 3; c.fillStyle = !on ? 'rgba(150,170,210,.08)' : s > 0 ? 'rgba(94,192,74,.75)' : s < 0 ? 'rgba(216,67,46,.80)' : 'rgba(150,170,210,.18)'; c.beginPath(); c.roundRect(x, y + 2, cw - 6, rh - 5, 4); c.fill(); c.textAlign = 'center'; c.fillStyle = '#FFFFFF'; c.font = '600 11.5px "IBM Plex Sans",sans-serif'; c.fillText(!on ? '?' : s > 0 ? 'fits' : s < 0 ? 'against' : 'says nothing', x + (cw - 6) / 2, y + rh / 2); }); }); c.restore();
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  function plot1(S, g) {
    const p = S.p, v = S.v;
    if (p.setup === 'physical') { if (v.green < .02) return waitCard(g, 'Baby sequoias, summer after summer: this appears when the fire is over.'); const N = phyAfter(phyP(p), 1).seedlings, D = []; for (let x = 1; x <= Math.max(1, v.sum) + 1e-6; x += .1) D.push([x, N * phyLeft(x) / 1000]); const q = chart(g, [{ c: GR, label: 'baby sequoias on the hectare' }], { xmin: 1, xmax: 5, ymin: 0, ymax: Math.max(10, N / 1000) * 1.12, xlabel: 'summers after the fire', ylabel: 'thousands', yfmt: N < 20000 ? f1 : f0 }); q.P.clip(() => { q.P.line(D, GR, 3); q.P.dot(D[D.length - 1][0], D[D.length - 1][1], 4.5, GR); }); q.end(); return; }
    if (p.setup === 'biological') { const q = chart(g, [{ c: BL, label: 'birds on Guam' }, { c: RD, label: 'snakes on a hectare' }, { c: PALE, label: 'webs on the path' }], { xmin: 1945, xmax: 2020, ymin: 0, ymax: 300, xlabel: 'year', ylabel: 'count', xfmt: yr }); q.P.clip(() => { q.P.line(S.rows.map(r => [r.t, r.total]), BL, 3); q.P.line(S.rows.map(r => [r.t, r.snakes]), RD, 2.4); q.P.line(S.rows.map(r => [r.t, r.webs]), PALE, 2.4); if (p.tool !== 'none') q.P.vline(p.act, OR, [4, 3]); }); q.end(); return; }
    if (p.setup === 'argue') return table(g, S);
    if (p.setup === 'succession') { const q = chart(g, [{ c: PALE, label: 'kinds found so far' }, { c: GR, label: 'kinds alive' }], { xmin: 1963, xmax: 2015, ymin: 0, ymax: 80, xlabel: 'year', ylabel: 'kinds of plants', xfmt: yr }); q.P.clip(() => { if (v.t > 1986) q.P.vline(1986, OR, [4, 3]); q.P.line(S.rows.map(r => [r.year, r.found]), PALE, 2); q.P.line(S.rows.map(r => [r.year, r.alive]), GR, 3); }); q.end(); return; }
<<<<<<< HEAD
    const far = DATES[lastLook(p)] > 2021, q = chart(g, [{ c: OR, label: 'insects you counted' }, { c: '#A07A50', label: 'mud in the river' }], { xmin: 2010, xmax: far ? 2110 : 2021, ymin: 0, ymax: 125, xlabel: 'year', ylabel: 'insects, where 100 were', xfmt: yr }); q.P.clip(() => { q.P.hline(100, GY, [4, 3]); q.P.line(S.rows.map(r => [r.t, r.mud * 9]), '#A07A50', 2); if (v.done) q.P.line(S.rows.map(r => [r.t, r.stone]), OR, 1.6, [5, 4]); v.seen.forEach(z => q.P.dot(z.t, z.stone, 6, OR)); }); q.end();
=======
    const far = DATES[p.look] > 2021, q = chart(g, [{ c: OR, label: 'insects on the stone' }, { c: '#A07A50', label: 'mud in the river' }], { xmin: 2010, xmax: far ? 2110 : 2021, ymin: 0, ymax: 125, xlabel: 'year', ylabel: 'insects, where 100 were', xfmt: yr }); q.P.clip(() => { q.P.hline(100, GY, [4, 3]); q.P.line(S.rows.map(r => [r.t, r.mud * 9]), '#A07A50', 2); q.P.line(S.rows.map(r => [r.t, r.stone]), OR, 3); }); q.end();
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  function plot2(S, g) {
    const p = S.p, v = S.v;
    if (p.setup === 'physical') { if (v.green < 1) return waitCard(g, 'How the heat of a fire decides what follows: this appears next summer.'); const run = o => [...Array(11)].map((_, i) => { const r = phyAfter(Object.assign({}, o, { fire: true, wood: i / 10 }), 1); return [i * 10, r.seedlings / 1000, r.giants]; }), D = run({ damp: .05, wind: 34, dir: 0 }), Y = run(phyP(p)), q = chart(g, [{ c: GR, label: 'seedlings, thousands' }, { c: OR, label: 'giants alive (× 10)' }, { c: PALE, label: 'solid: a dry, windy day. dashed: yours', dash: [5, 4] }], { xmin: 0, xmax: 100, ymin: 0, ymax: 180, xlabel: 'dead wood left, %', ylabel: 'next summer' }); q.P.clip(() => { q.P.line(Y.map(d => [d[0], d[1]]), GR, 1.6, [5, 4]); q.P.line(Y.map(d => [d[0], d[2] * 10]), OR, 1.6, [5, 4]); q.P.line(D.map(d => [d[0], d[1]]), GR, 3); q.P.line(D.map(d => [d[0], d[2] * 10]), OR, 3); q.P.vline(p.wood * 100, RD, [4, 3]); }); q.end(); return; }
    if (p.setup === 'biological') { const c = g.ctx, W = g.w, H = g.h, n = BIO.birds.length, rh = (H - 12) / n, x0 = Math.min(180, W * .42); c.clearRect(0, 0, W, H); c.save(); c.textBaseline = 'middle'; BIO.birds.forEach((b, i) => { const y = 6 + rh * i, k = v.birds[i]; c.font = '500 ' + Math.min(12, rh - 2) + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillStyle = k ? '#DCE6F6' : '#7A6A6A'; c.fillText(b.name, x0 - 8, y + rh / 2); c.fillStyle = 'rgba(150,170,210,.12)'; c.fillRect(x0, y + 1.5, (W - x0 - 60) * b.n / 76, rh - 3); c.fillStyle = BIRDCOL[i] === '#26262E' ? '#7A7A8A' : BIRDCOL[i]; c.fillRect(x0, y + 1.5, (W - x0 - 60) * k / 76, rh - 3); c.textAlign = 'left'; c.fillStyle = k ? '#F2F6FF' : RD; c.fillText(k ? k : 'gone', x0 + (W - x0 - 60) * b.n / 76 + 6, y + rh / 2); }); c.restore(); return; }
<<<<<<< HEAD
    if (p.setup === 'argue') { if (!v.done) return waitCard(g, 'How much each test can decide: this appears when both envelopes are sorted.'); return bars(g, ARG_IDS.map(k => [FIND[k], argOut(p.island, k).length, k === p.e1 || k === p.e2 ? OR : GY]), 3, ' of 3'); }
    if (p.setup === 'succession') return bars(g, [['by the sea', v.bySea, DOORCOL.sea], ['on the wind', v.byWind, DOORCOL.wind], ['with birds', v.byBirds, DOORCOL.birds]], 60, ' kinds');
    if (!v.done) return waitCard(g, 'How many, and how many kinds: this appears after your three visits.'); const q = chart(g, [{ c: OR, label: 'how many insects, % of before' }, { c: GR, label: 'how many kinds, % of before' }], { xmin: 2010, xmax: 2021, ymin: 0, ymax: 125, xlabel: 'year', ylabel: '%', xfmt: yr }), R = S.rows.filter(r => r.t <= 2021); q.P.clip(() => { q.P.hline(100, GY, [4, 3]); q.P.line(R.map(r => [r.t, r.stone]), OR, 2.4); q.P.line(R.map(r => [r.t, r.kinds / 37 * 100]), GR, 2.8); }); q.end();
=======
    if (p.setup === 'argue') { if (!v.done) return waitCard(g, 'What the other island shows: this appears when all five findings are turned over.'); const o = p.island === 'cruz' ? 'catalina' : 'cruz', t = argTally({ island: o, found: ARG_IDS }), m = v.tally; return bars(g, ARG.claims.flatMap(k => [[CLAIM[k] + ', here', m[k].against, RD], [CLAIM[k] + ', other island', t[k].against, '#B0705E']]), 3, ' against'); }
    if (p.setup === 'succession') return bars(g, [['by the sea', v.bySea, DOORCOL.sea], ['on the wind', v.byWind, DOORCOL.wind], ['with birds', v.byBirds, DOORCOL.birds]], 60, ' kinds');
    const q = chart(g, [{ c: OR, label: 'how many insects, % of before' }, { c: GR, label: 'how many kinds, % of before' }], { xmin: 2010, xmax: 2021, ymin: 0, ymax: 125, xlabel: 'year', ylabel: '%', xfmt: yr }), R = S.rows.filter(r => r.t <= 2021); q.P.clip(() => { q.P.hline(100, GY, [4, 3]); q.P.line(R.map(r => [r.t, r.stone]), OR, 2.4); q.P.line(R.map(r => [r.t, r.kinds / 37 * 100]), GR, 2.8); }); q.end();
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  function readouts(S) {
    const p = S.p, v = S.v, R = (label, value, unit, hint, flag) => ({ label, value: String(value), unit: unit || '', hint: hint || null, flag: flag || null });
    if (p.setup === 'physical') return [R('Flames', p.fire === false ? 0 : f1(v.flame), 'm high'), R('Fire moves', f1(v.speed), 'm a minute'), R('Ground burnt', v.burned, 'of 100 squares', v.crowned ? v.crowned + ' up to the crowns' : null), R('Giants alive', v.giants, 'of 12', null, 'accent'), R('Baby sequoias', v.green > .01 ? f0(v.seedlings) : '?', 'a hectare', v.green > .01 ? 'summer ' + Math.max(1, Math.floor(v.sum + .001)) : 'wait for summer', 'accent'), R('Dead wood left', f0(v.woodLeft * 100), '%', 'to burn next time')];
    if (p.setup === 'biological') return [R('Year', yr(Math.floor(v.t + 1e-6))), R('Snake ashore', v.arrived == null ? 'not yet' : yr(Math.floor(v.arrived))), R('Snakes', f0(v.snakes), 'a hectare'), R('Birds, Guam', v.total, '', v.kinds + ' of 11 kinds', 'accent'), R('Webs, Guam', v.webs, 'on 45 m of path', null, 'accent'), R('Webs, Rota', v.websRota, 'on 45 m of path'), v.plotKinds != null ? R('In the fence', v.plotKinds, 'kinds', v.plotWebs + ' webs') : R('Times as many', v.times.toFixed(1), '×', 'webs, Guam against Rota')];
<<<<<<< HEAD
    if (p.setup === 'argue') return [R('Envelopes opened', v.found.length, 'of 5', 'time for two', 'accent')].concat(ARG.claims.map(k => R(CLAIM[k][0].toUpperCase() + CLAIM[k].slice(1), S.down[k] ? 'down' : 'stands', '', S.down[k] ? 'a finding knocked it down' : null))).concat([R('Still standing', v.up.length, 'of 3 claims', null, 'accent'), R('You signed', !v.verdict ? 'nothing' : v.claim === 'cannot' ? 'cannot tell yet' : CLAIM[v.claim], '', v.verdict ? (v.verdict.ok ? 'it holds' : 'it does not hold') : v.done ? 'tap a post or the board' : 'after both tests')]);
    if (p.setup === 'succession') return [R('Year', yr(v.year)), R('Kinds alive', v.alive, '', null, 'accent'), R('Kinds found', v.found, '', v.found - v.alive + ' came and went', 'accent'), R('Sea · wind · birds', v.bySea + ' · ' + v.byWind + ' · ' + v.byBirds), R('In your frame', v.frame.kinds, 'kinds', v.frame.cover + ' % green'), R('Island', v.area.toFixed(2), 'km²', 'the sea wears it away'), R('Thick green', f1(v.green), 'hectares')];
    return [R('Year', yr(Math.floor(v.t))), ...visits(p).map((k, n) => R('Visit in ' + DATESAY[k], v.seen[n] ? v.seen[n].stone : '?', v.seen[n] ? 'insects' : '', v.seen[n] ? v.seen[n].kinds + ' kinds of 37' : 'not yet', 'accent')), R('Dam left', f0(v.damUp * 100), '%'), R('Mud washed out', f0(v.mudGone), 'million tons'), R('New beach', f0(v.beach), 'hectares'), R('Lake floor', v.damUp > .5 ? 'under water' : f0(v.green * 100) + ' % green', '', v.trees > 1 ? 'trees ' + f0(v.trees) + ' m' : null)];
=======
    if (p.setup === 'argue') return [R('Findings', v.found.length, 'of 5', null, 'accent')].concat(ARG.claims.map(k => R(CLAIM[k][0].toUpperCase() + CLAIM[k].slice(1), v.tally[k].fits + ' / ' + v.tally[k].against, '', 'fit / against'))).concat([R('Fits one claim only', ARG.claims.reduce((a, k) => a + v.tally[k].alone, 0), 'findings'), R('You signed', v.claim ? CLAIM[v.claim] : 'nothing', '', v.claim ? ({ ready: 'it holds', shared: 'not enough', open: 'not yet', against: 'speaks against it', empty: 'no findings' })[v.signed.result] : 'tap a post', 'accent')]);
    if (p.setup === 'succession') return [R('Year', yr(v.year)), R('Kinds alive', v.alive, '', null, 'accent'), R('Kinds found', v.found, '', v.found - v.alive + ' came and went', 'accent'), R('Sea · wind · birds', v.bySea + ' · ' + v.byWind + ' · ' + v.byBirds), R('In your frame', v.frame.kinds, 'kinds', v.frame.cover + ' % green'), R('Island', v.area.toFixed(2), 'km²', 'the sea wears it away'), R('Thick green', f1(v.green), 'hectares')];
    return [R('Year', yr(Math.floor(v.t))), R('On the stone', v.stone, 'insects', 'was 100', 'accent'), R('Kinds', v.kinds, 'of 37', null, 'accent'), R('Dam left', f0(v.damUp * 100), '%'), R('Mud washed out', f0(v.mudGone), 'million tons'), R('New beach', f0(v.beach), 'hectares'), R('Lake floor', v.damUp > .5 ? 'under water' : f0(v.green * 100) + ' % green', '', v.trees > 1 ? 'trees ' + f0(v.trees) + ' m' : null)];
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  function equation(S) {
    const p = S.p, v = S.v;
    if (p.setup === 'physical') { const N = phyAfter(phyP(p), 1).seedlings; return v.green < .02 ? 'flames ' + f1(v.flame) + ' m high → ' + (v.climbs || v.crowned ? 'they climb' : 'they stay low') : 'seedlings: ' + f0(N) + ' in the first summer − ' + f0(N - v.seedlings) + ' died = <b>' + f0(v.seedlings) + '</b>'; }
    if (p.setup === 'biological') return 'webs on Guam ' + v.webs + ' ÷ webs on Rota ' + v.websRota + ' = about <b>' + f0(v.webs / v.websRota) + ' times</b> as many';
<<<<<<< HEAD
    if (p.setup === 'argue') return 'claims that can explain every finding so far: <b>' + (v.up.length === 3 ? 'all three' : v.up.map(k => CLAIM[k]).join(' and ')) + '</b>';
    if (p.setup === 'succession') return 'by sea ' + v.bySea + ' + by wind ' + v.byWind + ' + with birds ' + v.byBirds + ' = <b>' + v.found + ' kinds found</b>, and ' + (v.found - v.alive) + ' have died out again';
    const z = v.seen[v.seen.length - 1]; if (!z) return 'no visit yet: the stone held <b>100 insects</b> of 37 kinds before the dam was opened'; return 'insects now ' + z.stone + ' ÷ before 100 = <b>' + z.stone + ' %</b> · kinds now ' + z.kinds + ' ÷ before 37 = <b>' + f0(z.kinds / 37 * 100) + ' %</b>';
=======
    if (p.setup === 'argue') { const a = ARG.claims.filter(k => !v.tally[k].against); return 'claims that no finding speaks against: <b>' + (v.found.length ? a.map(k => CLAIM[k]).join(', ') || 'none' : 'all three') + '</b>'; }
    if (p.setup === 'succession') return 'by sea ' + v.bySea + ' + by wind ' + v.byWind + ' + with birds ' + v.byBirds + ' = <b>' + v.found + ' kinds found</b>, and ' + (v.found - v.alive) + ' have died out again';
    return 'insects now ' + v.stone + ' ÷ before 100 = <b>' + v.stone + ' %</b> · kinds now ' + v.kinds + ' ÷ before 37 = <b>' + f0(v.kinds / 37 * 100) + ' %</b>';
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
  }
  const EQ_NOTE = { physical: 'Most seedlings die young, even in a good year. A few are enough to follow the giants.', biological: 'Two islands, alike in most things. One has the snake.', argue: 'One finding against a claim weighs more than many that would fit anyway.', succession: 'Every kind came in by one of three doors.', timescales: 'Two questions: how many, and how many kinds? They need not have the same answer.' };
  const PLAIN = { physical: 'a <b>low</b> fire: old trees live, seeds fall, ground is bare and warm → a new generation. A <b>very hot</b> fire: the old trees die and their seeds burn', biological: 'snake eats birds → fewer birds eat spiders → more spiders → more webs. <b>One new species can change living things it never touches</b>', argue: 'claim + a finding that fits it <b>and no other claim</b> + why = an argument you can defend', succession: 'first arrivals change the ground → more kinds can live there → the place changes again', timescales: '“Was it harmed?” has no answer until you say <b>when you looked and what you counted</b>' };
  const is = (...k) => S => k.includes(S.p.setup), pc = v => f0(v * 100);
  L.register({
    id: 'g7d-disruption', grade: 7, unit: '7D', topics: ['D5'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Disruption and Succession', exams: ['NGSS MS-LS2-4', 'NGSS MS-LS2-C', 'CAST'], weight: 'Core model', is3D: true, bloom: false, autoplay: true,
<<<<<<< HEAD
    stageHint: S => ({ physical: 'Drag the torch, pull the rake or the sock', biological: S.p.live && S.p.tool === 'mice' ? 'Let the mice go when it seems needed' : 'Drag along the dock to search crates', argue: S.cur ? 'Drag the card to a claim, or to the tray' : S.v && S.v.done ? 'Sign: tap a post or the board' : 'Tap an envelope', succession: 'Tap a door to shut it', timescales: S.v && S.v.wait === 'line' ? 'Hang the headline that is true today' : S.v && S.v.wait ? 'Tap the stone' : 'Drag the flags to other years' })[S.p.setup] + ' · drag to turn',
    lede: 'What happens after something goes wrong? Light a <b>fire under giant sequoias</b> and see what stands there next summer. Let one <b>snake</b> ashore on Guam and listen to the forest go silent. Find out <b>why the island foxes are vanishing</b>, and prove it. Watch life arrive on an <b>island born from the sea</b>. Then break a dam, and turn over the same stone again and again.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup], params: preset({}),
    presets: [
      { name: 'A low, slow fire', params: preset({}) }, { name: 'All the dead wood, a dry windy day', params: preset({ wood: 1, damp: .05, wind: 34 }) }, { name: 'The same day, lit against the wind', params: preset({ wood: 1, damp: .05, wind: 34, dir: 180 }) }, { name: 'Too damp to burn', params: preset({ damp: 1 }) }, { name: 'No fire at all', params: preset({ fire: false, wood: 1 }) },
      { name: 'Act when you see it', params: preset({ setup: 'biological' }) }, { name: 'Nobody does anything', params: preset({ setup: 'biological', tool: 'none' }) }, { name: 'Mice from 1975', params: preset({ setup: 'biological', live: false, act: 1975 }) }, { name: 'Search half the crates', params: preset({ setup: 'biological', tool: 'none', search: .5 }) }, { name: 'Search every crate', params: preset({ setup: 'biological', tool: 'none', search: 1 }) }, { name: 'A fence in 1970', params: preset({ setup: 'biological', tool: 'fence', act: 1970 }) }, { name: 'A fence in 1995', params: preset({ setup: 'biological', tool: 'fence', act: 1995 }) },
      { name: 'Two tests on Santa Cruz', params: preset({ setup: 'argue' }) }, { name: 'Two tests on Santa Catalina', params: preset({ setup: 'argue', island: 'catalina', e1: 'count', e2: 'food' }) }, { name: 'Watch: look at the dead foxes', params: preset({ setup: 'argue', e1: 'count', e2: 'carcass', auto: true }) },
      { name: 'Surtsey as it was', params: preset({ setup: 'succession' }) }, { name: 'Without birds', params: preset({ setup: 'succession', birds: false }) }, { name: 'Only by sea', params: preset({ setup: 'succession', wind2: false, birds: false }) },
      { name: 'Three visits', params: preset({ setup: 'timescales' }) }, { name: 'Stop after 2013', params: preset({ setup: 'timescales', look1: 0, look2: 1, look: 2 }) }, { name: 'A hundred years, the lab turns the stone', params: preset({ setup: 'timescales', look1: 2, look2: 4, look: 7, auto: true }) }
=======
    stageHint: S => ({ physical: 'Gold rings: dead wood, wind, torch', biological: 'Drag along the dock to search crates' + (S.p.tool === 'none' ? '' : ', drag the year'), argue: 'Tap a finding, tap a post to sign it', succession: 'Tap a door to close it, drag the square frame', timescales: 'Drag the date when you look' })[S.p.setup] + ' · drag to turn',
    lede: 'What happens after something goes wrong? Light a <b>fire under giant sequoias</b> and see what stands there next summer. Let one <b>snake</b> ashore on Guam and listen to the forest go silent. Find out <b>why the island foxes are vanishing</b>, and prove it. Watch life arrive on an <b>island born from the sea</b>. Then break a dam, and turn over the same stone again and again.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup], params: preset({}),
    presets: [
      { name: 'A low, slow fire', params: preset({}) }, { name: 'All the dead wood, a dry windy day', params: preset({ wood: 1, damp: .05, wind: 34 }) }, { name: 'Too damp to burn', params: preset({ damp: 1 }) }, { name: 'No fire at all', params: preset({ fire: false, wood: 1 }) },
      { name: 'Nobody searches', params: preset({ setup: 'biological' }) }, { name: 'Search half the crates', params: preset({ setup: 'biological', search: .5 }) }, { name: 'Search every crate', params: preset({ setup: 'biological', search: 1 }) }, { name: 'A fence in 1970', params: preset({ setup: 'biological', tool: 'fence', act: 1970 }) }, { name: 'A fence in 1995', params: preset({ setup: 'biological', tool: 'fence', act: 1995 }) },
      { name: 'Santa Cruz Island', params: preset({ setup: 'argue' }) }, { name: 'Santa Catalina Island', params: preset({ setup: 'argue', island: 'catalina' }) },
      { name: 'Surtsey as it was', params: preset({ setup: 'succession' }) }, { name: 'Without birds', params: preset({ setup: 'succession', birds: false }) }, { name: 'Only by sea', params: preset({ setup: 'succession', wind2: false, birds: false }) },
      { name: 'Look in 2012', params: preset({ setup: 'timescales', look: 1 }) }, { name: 'Look in 2017', params: preset({ setup: 'timescales' }) }, { name: 'Look in a hundred years', params: preset({ setup: 'timescales', look: 7 }) }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Before the fire', when: is('physical'), items: [{ key: 'fire', type: 'toggle', label: 'Light the fire', restructure: true, rebuild: true }, { key: 'wood', label: 'Dead wood left', min: 0, max: 1, step: .05, unit: '%', fmt: pc, restructure: true, when: S => S.p.fire !== false }] },
      { group: 'The day you choose', when: S => S.p.setup === 'physical' && S.p.fire !== false, items: [{ key: 'damp', label: 'Damp in the needles', min: 0, max: 1, step: .05, unit: '%', fmt: pc, restructure: true }, { key: 'wind', label: 'Wind', min: 0, max: 40, step: 2, unit: 'km/h', fmt: f0, restructure: true }, { key: 'dir', type: 'select', label: 'Wind blows', restructure: true, options: [{ value: 0, label: 'into the forest' }, { value: 180, label: 'against the fire' }] }] },
      { group: 'At the dock', when: is('biological'), items: [{ key: 'search', label: 'Crates searched', min: 0, max: 1, step: .1, unit: 'of 100', fmt: pc, restructure: true }] },
<<<<<<< HEAD
      { group: 'In the forest', when: is('biological'), items: [{ key: 'tool', type: 'select', label: 'Tool', restructure: true, rebuild: true, options: [{ value: 'none', label: 'nothing' }, { value: 'fence', label: 'fenced plot' }, { value: 'traps', label: 'traps' }, { value: 'mice', label: 'baited mice' }] }, { key: 'live', type: 'toggle', label: 'You decide while the years run', restructure: true, when: S => S.p.tool === 'mice' }, { key: 'act', label: 'Begin in', min: 1945, max: 2020, step: 5, unit: '', fmt: yr, restructure: true, when: S => S.p.tool !== 'none' && !(S.p.live && S.p.tool === 'mice') }, { key: 'season', type: 'select', label: 'Count webs in the', restructure: true, options: [{ value: 'wet', label: 'wet season' }, { value: 'dry', label: 'dry season' }] }] },
      { group: 'The case', when: is('argue'), items: [{ key: 'island', type: 'select', label: 'Island', restructure: true, options: [{ value: 'cruz', label: 'Santa Cruz' }, { value: 'catalina', label: 'Santa Catalina' }] }, { key: 'e1', type: 'select', label: 'First test', restructure: true, options: ARG_IDS.map(k => ({ value: k, label: FINS[k] })) }, { key: 'e2', type: 'select', label: 'Second test', restructure: true, options: ARG_IDS.map(k => ({ value: k, label: FINS[k] })) }, { key: 'claim', type: 'select', label: 'Sign', off: S => S.v && S.v.done ? '' : 'Open and sort both envelopes first', options: [{ value: 'none', label: 'nothing yet' }, { value: 'disease', label: 'disease' }, { value: 'hunger', label: 'hunger' }, { value: 'hunter', label: 'new predator' }, { value: 'cannot', label: 'cannot tell yet' }] }, { key: 'auto', type: 'toggle', label: 'Let the lab open and sort', restructure: true }] },
      { group: 'Three doors for life', when: is('succession'), items: [{ key: 'sea', type: 'toggle', label: 'By sea', restructure: true }, { key: 'wind2', type: 'toggle', label: 'On the wind', restructure: true }, { key: 'birds', type: 'toggle', label: 'With birds', restructure: true }] },
      { group: 'Your square frame', when: is('succession'), items: [{ key: 'fx', label: 'West to east', min: -1, max: 1.05, step: .05, unit: '', display: true, fmt: v => v < -.3 ? 'west' : v > .3 ? 'east' : 'middle' }, { key: 'fy', label: 'South to north', min: -.55, max: .55, step: .05, unit: '', display: true, fmt: v => v < -.2 ? 'south' : v > .2 ? 'north' : 'middle' }] },
      { group: 'Your three visits', when: is('timescales'), items: [{ key: 'look1', type: 'select', label: 'First', restructure: true, options: DATESAY.map((y, i) => ({ value: i, label: y })) }, { key: 'look2', type: 'select', label: 'Second', restructure: true, options: DATESAY.map((y, i) => ({ value: i, label: y })) }, { key: 'look', type: 'select', label: 'Last', restructure: true, options: DATESAY.map((y, i) => ({ value: i, label: y })) }, { key: 'auto', type: 'toggle', label: 'Let the lab turn the stone', restructure: true }] }
=======
      { group: 'In the forest', when: is('biological'), items: [{ key: 'tool', type: 'select', label: 'Tool', restructure: true, rebuild: true, options: [{ value: 'none', label: 'nothing' }, { value: 'fence', label: 'fenced plot' }, { value: 'traps', label: 'traps' }, { value: 'mice', label: 'baited mice' }] }, { key: 'act', label: 'Begin in', min: 1945, max: 2020, step: 5, unit: '', fmt: yr, restructure: true, when: S => S.p.tool !== 'none' }, { key: 'season', type: 'select', label: 'Count webs in the', restructure: true, options: [{ value: 'wet', label: 'wet season' }, { value: 'dry', label: 'dry season' }] }] },
      { group: 'The case', when: is('argue'), items: [{ key: 'island', type: 'select', label: 'Island', restructure: true, options: [{ value: 'cruz', label: 'Santa Cruz' }, { value: 'catalina', label: 'Santa Catalina' }] }, { key: 'claim', type: 'select', label: 'Sign a claim', options: [{ value: 'none', label: 'none yet' }].concat(['disease', 'hunger', 'hunter'].map(k => ({ value: k, label: { disease: 'disease', hunger: 'hunger', hunter: 'new predator' }[k] }))) }] },
      { group: 'Three doors for life', when: is('succession'), items: [{ key: 'sea', type: 'toggle', label: 'By sea', restructure: true }, { key: 'wind2', type: 'toggle', label: 'On the wind', restructure: true }, { key: 'birds', type: 'toggle', label: 'With birds', restructure: true }] },
      { group: 'Your square frame', when: is('succession'), items: [{ key: 'fx', label: 'West to east', min: -1, max: 1.05, step: .05, unit: '', display: true, fmt: v => v < -.3 ? 'west' : v > .3 ? 'east' : 'middle' }, { key: 'fy', label: 'South to north', min: -.55, max: .55, step: .05, unit: '', display: true, fmt: v => v < -.2 ? 'south' : v > .2 ? 'north' : 'middle' }] },
      { group: 'When you look', when: is('timescales'), items: [{ key: 'look', type: 'select', label: 'Turn the stone over in', restructure: true, options: DATESAY.slice(1).map((y, i) => ({ value: i + 1, label: y })) }] }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ physical: 'After the fire', biological: 'Snakes, birds and webs', argue: 'What each finding says', succession: 'Kinds of plants on the island', timescales: 'The stone through the years' })[S.p.setup], draw: plot1 },
      { title: S => ({ physical: 'How hot is too hot?', biological: 'Eleven kinds of forest bird', argue: 'Findings against each claim, on two islands', succession: 'Which door did they come by?', timescales: 'How many, and how many kinds?' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-LS2-4 · CAST pattern: survival', params: preset({}), q: 'After a low fire a small plot has 150 baby sequoias in the first summer and 35 in the second. How many died?', predict: { label: 'Died', unit: 'seedlings', tol: .01 }, measure: () => 150 - 35, working: '150 − 35 = <b>115</b>, about 3 in every 4. Even so, 35 are left where there were none before.' },
<<<<<<< HEAD
      { source: 'NGSS MS-LS2-4 · CAST pattern: ratios', params: preset({ setup: 'biological', tool: 'none' }), q: 'On Rota you walk through 2 webs on a path. On Guam there are 40 times as many. How many webs do you walk through there?', predict: { label: 'Webs', unit: 'webs', tol: .01 }, measure: () => 2 * 40, working: '2 × 40 = <b>80</b> webs on a path no longer than a school hall.' },
      { source: 'NGSS MS-LS2-4 · CAST pattern: evidence', params: preset({ setup: 'argue', e2: 'carcass' }), q: 'Scientists studied 21 dead foxes. Golden eagles had killed 19 of them. How many had died in another way?', predict: { label: 'Died another way', unit: 'foxes', tol: .01 }, measure: () => 21 - 19, working: '21 − 19 = <b>2</b>. Eagles killed 19 of 21. Good evidence need not explain every single case.' },
      { source: 'NGSS MS-LS2-4 · CAST pattern: reading a count', params: preset({ setup: 'succession' }), q: 'By 2015 scientists had found 74 kinds of plants on the island, and 64 of them were alive there. How many had come and gone?', predict: { label: 'Came and went', unit: 'kinds', tol: .01 }, measure: () => { const r = sucAfter({}, 2015); return r.found - r.alive; }, working: '74 − 64 = <b>10</b> kinds arrived but did not last.' },
      { source: 'NGSS MS-LS2-4 · CAST pattern: percentages', params: preset({ setup: 'timescales' }), q: 'Mud kills 95 of every 100 insects. A stretch of river had 2,000 insects. How many are left?', predict: { label: 'Left', unit: 'insects', tol: .01 }, measure: () => 2000 * 5 / 100, working: '5 of every 100 are left, and 2,000 is 20 hundreds: 20 × 5 = <b>100</b>.' }
=======
      { source: 'NGSS MS-LS2-4 · CAST pattern: ratios', params: preset({ setup: 'biological' }), q: 'On Rota you walk through 2 webs on a path. On Guam there are 40 times as many. How many webs do you walk through there?', predict: { label: 'Webs', unit: 'webs', tol: .01 }, measure: () => 2 * 40, working: '2 × 40 = <b>80</b> webs on a path no longer than a school hall.' },
      { source: 'NGSS MS-LS2-4 · CAST pattern: evidence', params: preset({ setup: 'argue' }), q: 'Of 29 dead foxes, 21 had been killed by golden eagles. How many had not?', predict: { label: 'Not killed by eagles', unit: 'foxes', tol: .01 }, measure: () => 29 - 21, working: '29 − 21 = <b>8</b>. Eagles killed 21 of 29, nearly three quarters. Good evidence need not explain every single case.' },
      { source: 'NGSS MS-LS2-4 · CAST pattern: reading a count', params: preset({ setup: 'succession' }), q: 'By 2015 scientists had found 74 kinds of plants on the island, and 64 of them were alive there. How many had come and gone?', predict: { label: 'Came and went', unit: 'kinds', tol: .01 }, measure: () => { const r = sucAfter({}, 2015); return r.found - r.alive; }, working: '74 − 64 = <b>10</b> kinds arrived but did not last.' },
      { source: 'NGSS MS-LS2-4 · CAST pattern: percentages', params: preset({ setup: 'timescales', look: 1 }), q: 'Mud kills 95 of every 100 insects. A stretch of river had 2,000 insects. How many are left?', predict: { label: 'Left', unit: 'insects', tol: .01 }, measure: () => 2000 * 5 / 100, working: '5 of every 100 are left, and 2,000 is 20 hundreds: 20 × 5 = <b>100</b>.' }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    ],
    walkthrough: [
      { title: 'Why this day?', ask: 'A fire crew wants to burn this ground. The needles are damp, the wind is light and little dead wood is left. Why choose a day like this?', reveal: '<b>The flames stay low.</b> They creep along the ground and do not climb the trees. Make your prediction above, then tap the torch and look again next summer.', params: preset({}) },
      { title: 'Is the safest forest one that never burns?', ask: 'Here no fire is lit, and all the dead wood stays. Will baby sequoias grow?', reveal: '<b>No, hardly any.</b> Look at the dead wood that is still there. Now set the damp to 5 % and the wind to 34 km/h, then tap the torch, and see what that wood does.', params: preset({ fire: false, wood: 1 }) },
<<<<<<< HEAD
      { title: 'When would you act?', ask: 'A snake may be ashore. Baited mice hang ready. Which year will you let them go?', reveal: '<b>Most people wait until they see something.</b> For about 30 years there is nothing to see: the birds go silent before the webs appear. Predict above, run it, and let the mice go when it seems needed.', params: preset({ setup: 'biological' }) },
      { title: 'Half the crates', ask: 'You search half of the crates on the dock. Will that save half of the birds?', reveal: '<b>No. The snake only comes later.</b> One hidden pair is enough. Drag the ring to the end of the dock and compare.', params: preset({ setup: 'biological', tool: 'none', search: .5 }) },
      { title: 'Does it fit only one claim?', ask: 'The number of foxes fell from about 1,300 to 130. Which of the three claims does that prove?', reveal: '<b>None of them.</b> All three claims would make the number fall. Choose a test that some claims cannot pass, then open your envelopes.', params: preset({ setup: 'argue', e1: 'count', e2: 'blood' }) },
      { title: 'Same loss, another island', ask: 'On Santa Catalina the foxes vanished too. Will the dead foxes tell the same story there?', reveal: '<b>No.</b> The one dead fox that was found had died of a dog disease. It is only one fox, but the blood tests agree.', params: preset({ setup: 'argue', island: 'catalina', e1: 'count', e2: 'carcass' }) },
      { title: 'Close a door', ask: 'The bird door is closed on this island. Will the plants from the sea and the wind be enough to make it green?', reveal: '<b>No.</b> After 50 years there are still only thin beach plants. It is the gulls’ droppings that feed the ground.', params: preset({ setup: 'succession', birds: false }) },
      { title: 'Two answers, both true', ask: 'In 2012 a reporter turns over the stone and writes: “The river is dead.” Is that true?', reveal: '<b>Nearly, on that day. Wrong as an ending.</b> Four insects were still alive. Make your prediction, then go to the river three times. By 2017 the insects are back, but look at the kinds: not all of them are.', params: preset({ setup: 'timescales' }) }
=======
      { title: 'Half the crates', ask: 'You search half of the crates on the dock. Will that save half of the birds?', reveal: '<b>No. The snake only comes later.</b> One hidden pair is enough. Drag the ring to the end of the dock and compare.', params: preset({ setup: 'biological', search: .5 }) },
      { title: 'Does it fit only one claim?', ask: 'The number of foxes fell from 1,312 to 133. Which of the three claims does that prove?', reveal: '<b>None of them.</b> All three claims would make the number fall. Look for a finding that fits one claim and fails the others.', params: preset({ setup: 'argue' }) },
      { title: 'Close a door', ask: 'The bird door is closed on this island. Will the plants from the sea and the wind be enough to make it green?', reveal: '<b>No.</b> After 50 years there are still only thin beach plants. It is the gulls’ droppings that feed the ground.', params: preset({ setup: 'succession', birds: false }) },
      { title: 'Two answers, both true', ask: 'In 2012 a reporter turns over the stone and writes: “The river is dead.” Is that true?', reveal: '<b>Nearly, on that day. Wrong as an ending.</b> Four insects were still alive. Drag the date to 2017. The insects are back, but look at the kinds: not all of them are.', params: preset({ setup: 'timescales', look: 1 }) }
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
    ],
    quiz: [
      { q: 'Why did baby sequoias appear after a low fire?', options: ['Ash turns into seeds', 'Heat opened the cones, and seeds fell on bare, sunny ground', 'The old trees died', 'It rained more'], answer: 1, why: 'The old trees lived through it. The fire opened their cones and cleared the ground.' },
      { q: 'A snake eats birds on an island. Why are there many more spiders?', options: ['Snakes bring spiders', 'Fewer birds are left to eat spiders', 'Spiders eat snakes', 'The island got warmer'], answer: 1, why: 'The effect runs through the birds. The snake never touched a spider.' },
      { q: 'Three claims could explain why foxes vanish. Which finding helps you most?', options: ['There are fewer foxes than before', 'One that fits one claim and fails the others', 'The one you heard first', 'The one that fits all three'], answer: 1, why: 'A finding that fits every claim cannot tell them apart.' },
      { q: 'On a new volcanic island gulls begin to nest. What happens to the plants?', options: ['They all die', 'Nothing', 'More kinds can live there, because droppings feed the ground', 'Trees appear at once'], answer: 2, why: 'One arrival changes the ground, and that lets others live there.' },
      { q: 'A burnt sequoia grove was green in a year. The new island took decades. Why?', options: ['The island is colder in summer', 'The grove still had soil and seeds', 'Fire is good for every forest', 'Islands have no rain'], answer: 1, why: 'The grove started again on old soil. The island had to begin with bare rock.' },
      { q: 'After a dam came down, insects fell to almost none, then came back within a few years. What is the best report?', options: ['The river was destroyed', 'Nothing happened', 'The numbers came back, but the mix of kinds was still different; say when you looked', 'Dams are always bad'], answer: 2, why: 'A good report says what was counted, and when.' }
    ],
    notes: '<b>Where this comes from.</b><ul><li><b>Sequoias:</b> about 153,000 seedlings on a hectare in the first summer after mostly gentle fires, 35,000 in the second, 8,600 in the fifth (Stephenson and others, 2024). In 2020 one very hot fire killed 10 to 14 % of all large sequoias.</li><li><b>Guam:</b> bird counts and the year each kind was last seen (Wiles, 2003). Webs: 40 times as many as on islands with birds in the wet season, 2.3 times in the dry (Rogers, 2012).</li><li><b>Foxes:</b> US Fish and Wildlife Service, National Park Service; Timm, 2009, for Santa Catalina.</li><li><b>Surtsey:</b> plants listed every year since 1965 (Magnússon, 2014 and 2022).</li><li><b>Elwha:</b> insects counted for nine years by Morley and others. In 2024 the Klamath dams in California came down too.</li></ul>' +
<<<<<<< HEAD
      '<b>What the lab assumes.</b> How wind and damp drive the fire comes from Forest Service fire tables; the step from low to high flames is an estimate, joined from two measured cases. Nobody counted webs on Guam before the snake came, so islands were compared. Baited mice were first dropped on Guam in September 2010; dropping them earlier, the strength of traps, and closing a door on Surtsey are “what ifs”. The strip that nobody lights is ours, for comparison. On Santa Cruz the food finding rests on 16 foxes with collars, and a clean blood test cannot show the foxes that had already died. Only one dead fox was tested on Santa Catalina. How tall the trees on the old lake floor will be is an estimate.' +
=======
      '<b>What the lab assumes.</b> How wind and damp drive the fire comes from Forest Service fire tables; the step from low to high flames is an estimate, joined from two measured cases. Nobody counted webs on Guam before the snake came, so islands were compared. The strengths of traps and baited mice, and closing a door on Surtsey, are “what ifs”. On Santa Cruz nobody counted the mice, so the food finding is weak. Only one dead fox was tested on Santa Catalina. How tall the trees on the old lake floor will be is an estimate.' +
>>>>>>> 67aa60633e74f869f15fee2bfa446a4c5674a5ec
      '<div class="pyq"><em>Misconceptions to catch</em> “Fire only destroys” and “fire is good”: it depends on the heat. “One small animal cannot change a forest.” “Any fact on the topic is evidence.” “Nature starts with trees.” “The first result is the final result.”</div>'
  });
  L.models = L.models || {};
  L.models['g7d-disruption'] = { PHY, phyFlame, phyCells, phyMinutes, phyNew, phyStep, phyRead, phyLeft, phyAfter, phyAnswer, BIO, bioArrival, bioNew, bioStep, bioRead, bioAfter, bioAnswer, bioOnlyLater, ARG, ARG_IDS, argTally, argReady, argNew, argStep, argSign, argRead, argAnswer, SUC, sucNewKinds, sucNew, sucStep, sucRead, sucAfter, sucAnswer, TIM, timNew, timStep, timRead, timAfter, timAnswer, SETUPS, PREDICT, preset };
})(window.InsightLab);
