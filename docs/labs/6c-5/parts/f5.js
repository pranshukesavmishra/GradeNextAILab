  const { box: BX, packing: PK, materials: MT, define: DF, roads: RD, rest: RS, predict: PD } = G6C5;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), Cap = s => s[0].toUpperCase() + s.slice(1), GOOD = 'vaccine';      // the one place where the cargo is named
  const lerpN = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u), hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const st = (v, q, a, b) => +clamp(Math.round(v / q) * q, a, b).toFixed(4), deg = T => (T < -0.5 ? '−' : '') + Math.abs(T).toFixed(0) + ' °C', deg1 = T => (T < -0.05 ? '−' : '') + Math.abs(T).toFixed(1) + ' °C';
  const hrs = h => h == null ? 'more than 60 h' : h < 1 ? Math.max(5, Math.round(h * 12) * 5) + ' min' : h < 9.95 ? h.toFixed(1) + ' h' : h.toFixed(0) + ' h', cm = t => +(t * 100).toFixed(1) + ' cm', kg = v => v.toFixed(1) + ' kg';
  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'materials', label: 'A coat for the ice', teaches: ['C5.1'] },
    { value: 'define', label: 'Which bottles go bad?', teaches: ['C5.2'] },
    { value: 'build', label: 'Cut, stack, shut the lid', teaches: ['C5.3'] },
    { value: 'test', label: 'Twelve hours on the road', teaches: ['C5.4'] },
    { value: 'compare', label: 'Two boxes, three roads', teaches: ['C5.5'] },
    { value: 'redesign', label: 'One repair only', teaches: ['C5.6'] }
  ];
  const WALLS = { foam: 'white foam', wool: 'wool', card: 'cardboard', plastic: 'solid plastic', panel: 'empty steel panel' };
  const COATS = { wool: 'wool blanket', foam: 'white foam', plastic: 'solid plastic', card: 'cardboard', metal: 'painted metal', foil: 'shiny foil', panel: 'empty steel panel' };
  const BASE = {
    setup: 'materials', auto: '',
    coat: 'wool', thick: 0.02, squash: 1, prick: false, tea: false, mv: 'bench',
    kind: 'needle', days: 1,
    mw: 'four', fit: 18, stuff: 'foam', wall: 0.03, np: 4, basket: 0.10, seam: 'taped', lid: 'white',
    box: 'A', pk: 'ice', on: 'wood', rest: 0, place: 'middle', step: 1, open: 0,
    road: 'desert', b1: 'C', b2: 'D', pk2: 'ice', want: 'hours',
    rbox: 'B', fix: 'none', view: 'eye', lamps: true
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  /* four boxes lent by the workshop; the student's own follow as E, F, G … */
  const LENT = [
    { id: 'A', stuff: 'foam', wall: 0.05, np: 6, basket: 0.10, seam: 'taped', lid: 'white', lent: true },
    { id: 'B', stuff: 'foam', wall: 0.05, np: 6, basket: 0.10, seam: 'loose', lid: 'dark', lent: true },
    { id: 'C', stuff: 'foam', wall: 0.04, np: 4, basket: 0.10, seam: 'taped', lid: 'white', lent: true },
    { id: 'D', stuff: 'foam', wall: 0.04, np: 10, basket: 0.10, seam: 'taped', lid: 'white', lent: true }
  ];
  const FIRST = { id: 'first', stuff: 'foam', wall: 0.02, np: 14, basket: 0.10, seam: 'taped', lid: 'white' };      // the box that has already been tested when the student arrives
  const spec = b => ({ stuff: b.stuff, wall: b.wall, packs: b.np, basket: b.basket, seam: b.seam, lid: b.lid });
  const mine = p => ({ stuff: p.stuff, wall: p.wall, np: Math.min(p.np, PK.most(p.wall, { basket: p.basket })), basket: p.basket, seam: p.seam, lid: p.lid });
  const same = (a, b) => ['stuff', 'wall', 'np', 'basket', 'seam', 'lid'].every(k => a[k] === b[k]);
  const shelf = S => LENT.concat((S.log && S.log.own) || []), boxOf = (S, id) => shelf(S).find(b => b.id === id) || LENT[0];
  /* every run is worked out once and kept */
  const RUNS = {}, once = (key, f) => { if (RUNS[key]) return RUNS[key]; const k = Object.keys(RUNS); if (k.length > 60) delete RUNS[k[0]]; return (RUNS[key] = f()); };
  const hotRun = b => once('hot' + JSON.stringify(spec(b)), () => BX.run(Object.assign({}, RD.HOT, spec(b), { state: RD.RESTED, hours: 60, stop: 14 })));
  const hotHours = b => hotRun(b).hours == null ? 60 : hotRun(b).hours;
  const weight = b => once('kg' + JSON.stringify(spec(b)), () => BX.parts(spec(b)));
  const packState = p => p.pk === 'cool' ? 'cool' : { layers: once('rest' + p.on + p.rest, () => RS.run({ on: p.on, minutes: p.rest, room: 30, packs: 4 })).start };
  const OPENS = { 0: 0, 1: 20, 2: 600, 3: 3600 };                     // how long the lid is up at each of three villages, seconds
  const walkOf = (b, p) => once('walk' + JSON.stringify([spec(b), p.pk, p.on, p.rest, p.open]), () => PD.first(Object.assign({}, spec(b), { state: packState(p), open: OPENS[p.open] ? [3, 6, 9].map(at => ({ at, sec: OPENS[p.open] })) : [] })));
  const pairOf = S => { const p = S.p, s = p.pk2 === 'ice' ? RD.RESTED : 'cool'; return once('pair' + JSON.stringify([spec(boxOf(S, p.b1)), spec(boxOf(S, p.b2)), p.road, p.pk2]), () => PD.compare(Object.assign({}, spec(boxOf(S, p.b1)), { state: s, rows: true }), Object.assign({}, spec(boxOf(S, p.b2)), { state: s, rows: true }), p.road)); };
  /* one repair: the hot room again, with sun lamps over the lids (600 W on each square metre) or without them */
  const SUNLAMP = 600, FIXES = ['seams', 'wall', 'packs', 'white'], FIXN = { none: 'nothing', seams: 'seams taped', wall: '1 cm more wall', packs: '2 more packs', white: 'a white lid' };
  const labRun = (b, lamps) => lamps ? once('sun' + JSON.stringify(spec(b)), () => BX.run(Object.assign({}, RD.HOT, spec(b), { sun: SUNLAMP, state: RD.RESTED, hours: 60, stop: 14 }))) : hotRun(b), labHours = (b, lamps) => { const h = labRun(b, lamps).hours; return h == null ? 60 : h; };
  const fits = (b, k) => k === 'seams' ? b.seam !== 'taped' : k === 'white' ? b.lid !== 'white' : k === 'packs' ? PK.most(b.wall, { basket: b.basket }) >= b.np + 2 : k === 'wall' ? b.wall + 0.01 <= 0.0801 && PK.most(b.wall + 0.01, { basket: b.basket }) >= b.np : true;
  const fixed = (b, k) => k === 'none' || !fits(b, k) ? Object.assign({}, b) : Object.assign({}, b, k === 'seams' ? { seam: 'taped' } : k === 'wall' ? { wall: +(b.wall + 0.01).toFixed(3) } : k === 'packs' ? { np: b.np + 2 } : { lid: 'white' }, { lent: false });
  const repairOf = (b, lamps) => once('fix' + !!lamps + JSON.stringify(spec(b)), () => PD.repair(Object.assign({}, spec(b), { state: RD.RESTED }, lamps ? { sun: SUNLAMP } : {})));
  const rowAt = (rows, t, k) => { k = k || 'h'; let lo = 0, hi = rows.length - 1; if (t >= rows[hi][k]) return rows[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m][k] <= t) lo = m; else hi = m; } const a = rows[lo], b = rows[hi], f = clamp((t - a[k]) / Math.max(1e-9, b[k] - a[k]), 0, 1), o = {}; Object.keys(a).forEach(q => { o[q] = typeof a[q] === 'number' && typeof b[q] === 'number' ? a[q] + (b[q] - a[q]) * f : a[q]; }); return o; };

  /* the brief: 15 hours in the hot room, 8 kg on one back, 40 coins */
  const BRIEF = { h: 15, kg: 8, coins: 40 }, meets = b => { const W = weight(b); return { h: hotHours(b) >= BRIEF.h, kg: W.kg.all <= BRIEF.kg, coins: W.coins.all <= BRIEF.coins }; }, passes = b => { const m = meets(b); return m.h && m.kg && m.coins; };
  const CM = [0.02, 0.04, 0.06, 0.08], fourOf = p => CM.map(w => ({ stuff: p.stuff, wall: w, np: Math.min(p.fit, PK.most(w, { basket: p.basket })), basket: p.basket, seam: 'taped', lid: 'white' }));
  const HOLD = 0.5;                                                  // a breath between the tap and the start: seconds watched
  const START = {}, STEP = {}, DRAW = {};
  function setup(S) {
    const p = S.p; S.ts = 0; S.ta = 0; S.tg = 0; S.done = false; S.held = false; S.wtWas = false;
    if (!S.log || !S.cam) S.log = { own: [], hot: {}, coats: [], trays: [], walks: [], roads: [], fixes: [], put: [0, 2, 3, 5, 8, 11] };
    S.go = p.auto === 'go'; p.auto = ''; if (START[p.setup]) START[p.setup](S); camAt(S);
  }
  function camAt(S) { const p = S.p, k = [p.setup, p.setup === 'materials' ? p.mv : ''].join(); if (S.cam && S.camFor === k) return; S.cam = Camera({ theta: -Math.PI / 2, phi: 0.25, dist: 1.5, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.2; S.cam.maxDist = 14; S.camFor = k; }
  function step(S, dt) {
    S.ta += dt; if (S.held) return;
    { const R = window.__R; if (S.wtWas && R && !R.wtHeld) { S.wtWas = false; S.go = true; } }      // a guided step that waited for an answer runs by itself once it is revealed
    if (S.go) S.tg += dt; if (!S.go || S.tg < HOLD) return; STEP[S.p.setup](S, dt);
  }
  /* ---- the hot room: a box runs until its warmest bottle has passed 10 °C; 9 seconds to watch, whatever the hours ---- */
  const WATCH = 9;
  STEP.build = (S, dt) => {
    if (S.p.mw === 'four') { const L4 = fourOf(S.p), H4 = Math.max(...L4.map(hotHours)), e4 = H4 * 1.05; S.ts = Math.min(e4, S.ts + dt * e4 / 11); if (S.ts >= H4 && !S.done) { S.done = true; L4.forEach(b => { S.log.hot[JSON.stringify(spec(b))] = hotHours(b); }); S.log.races = (S.log.races || []).filter(r => !(r.stuff === S.p.stuff && r.fit === S.p.fit)).concat([{ stuff: S.p.stuff, fit: S.p.fit, h: L4.map(hotHours), n: L4.map(b => b.np) }]).slice(-5); } return; }
    const b = mine(S.p), H = hotHours(b), end = H * 1.06 + 0.05; S.ts = Math.min(end, S.ts + dt * Math.max(end / WATCH, 0.12));
    if (S.ts >= H && !S.done) { S.done = true; const q = shelf(S).find(x => same(x, b)); S.log.last = q ? q.id : keep(S, b); S.log.hot[JSON.stringify(spec(b))] = H; }
  };
  STEP.test = (S, dt) => { S.ts = Math.min(12, S.ts + dt * (S.ts < 1 ? 0.25 : 1.2)); if (S.ts >= 12) { S.shk = Math.min(1, (S.shk || 0) + dt / 2.5); if (S.shk >= 1 && !S.done) { S.done = true; const p = S.p, W = walkOf(boxOf(S, p.box), p), r = W.run, lo = Math.min(...['touch', 'middle', 'lid'].map(k => r.bottles[k].min)); S.log.walks = S.log.walks.concat([{ box: p.box, rest: p.rest, on: p.on, pk: p.pk, min: lo, ans: W.answer }]).slice(-12); } } };
  START.test = S => { S.shk = 0; };
  STEP.redesign = (S, dt) => {
    const p = S.p, b = boxOf(S, p.rbox), n = fixed(b, p.fix), a = labHours(b, p.lamps), c = labHours(n, p.lamps), H = Math.max(a, c), end = H * 1.05; S.ts = Math.min(end, S.ts + dt * end / WATCH);
    if (S.ts >= H && !S.done) { S.done = true; let to = b.id; if (!same(b, n)) { const q = shelf(S).find(x => same(x, n)); to = q ? q.id : keep(S, Object.assign({}, n, { from: b.id })); } S.log.fixes = S.log.fixes.filter(x => !(x.from === b.id && x.fix === p.fix && x.lamps === p.lamps)).concat([{ from: b.id, to, fix: p.fix, a, b: c, lamps: p.lamps }]).slice(-7); S.log.next = to; }
  };
  /* a new box gets the next letter and a place on the shelf; the shelf holds the student's last five */
  const keep = (S, b) => { const L = S.log; L.n = (L.n || 0) + 1; const id = String.fromCharCode(68 + L.n); L.own.push(Object.assign({}, b, { id, lent: false })); if (L.own.length > 5) { const i = L.own.findIndex(q => [S.p.box, S.p.rbox, S.p.b1, S.p.b2].indexOf(q.id) < 0); L.own.splice(i < 0 ? 0 : i, 1); } return id; };
  const testedHours = (S, b) => S.log ? S.log.hot[JSON.stringify(spec(b))] : null;

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md) and the unit's apparatus (a3-g6c.js)
     ============================================================ */
  const BG = '#141A24', G3 = () => window.GL3, RUNG = '#FFE0A0';     // RUNG: the colour of a label that names something to pull or tap
  const narrow = g => g.w < 560 || g.w < 640 && g.w < 1.35 * g.h, small = g => !narrow(g) && g.w < 800;
  const waiting = () => { const R = window.__R; return !!(R && (R.wtHeld || R.ask && R.ask.state === 'ask' && R.ask.P)); };
  const green = (g, S, at, id, r) => { G3().handle(g, S, at, id, { r }); const q = G3().at(S, at), c = g.ctx; if (q.ok) { c.save(); c.strokeStyle = '#59D98A'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.restore(); } };
  /* the release: one green ring. Nothing runs until the student taps it; while a question is open it waits */
  function release(g, S, at, text, o) { const r = (o && o.r) || 14; if (S.go || waiting()) return null; green(g, S, at, 'go', r); return { at, text, side: (o && o.side) || 't', r: r + 1, colour: '#A8F0B8' }; }
