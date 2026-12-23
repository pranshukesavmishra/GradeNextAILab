/* ============================================================
   GRADE 8 · UNIT D · WAVES AND INFORMATION
   8D-4  The Sound Lab
   (D4.1 sound needs a medium; D4.2 pitch and loudness; D4.3 speed in solids, liquids and gases;
    D4.4 the ear and the range of hearing; D4.5 echoes and ultrasound)

     medium    — a clock rings under a bell jar while the air is pumped out.
     pitchloud — a tube of a hundred flames draws a note in fire.
     speed     — one blow on Biot's iron pipe, 951 m long, is heard twice.
     ear       — inside an ear 500 times life size: every note has its own place.
     echo      — a black barn, seen with a bat's call.
   Real sound is off until the student turns it on; every stage works in silence.
   Registration and the models load without a page; only the drawing and the sound use window.
   ============================================================ */
(function (L) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mixv = (a, b, u) => a + (b - a) * u;

  /* ============================================================
     8D-4 MODELS — a bell in a jar, a flame tube, Biot's pipe, the inside of an ear, a bat in a barn.
     Pure functions, no page: Math, Array, Float64Array and Object only. SI units; frequencies in Hz, levels in dB.
     ============================================================ */
  const sndLim = (v, a, b) => { a = a || 0; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; };
  const sndEase = (a, b, v) => { const u = sndLim((v - a) / (b - a)); return u * u * (3 - 2 * u); };
  const dBsum = (...L) => 10 * Math.log10(L.reduce((s, l) => s + Math.pow(10, l / 10), 0));                 // levels of separate sounds add as energy
  const airSpeed = tC => 331.3 * Math.sqrt(1 + tC / 273.15);
  /* may this tone be played aloud? 150–4,000 Hz only. gain 0–1 of full scale: −24 dB, at most 8 dB more */
  const playable = f => f >= 150 && f <= 4000, playGain = up => Math.pow(10, (-24 + 8 * sndLim(up)) / 20);

  /* ------------------------------------------------------------ 1 · MEDIUM — a clock in a bell jar */
  const JAR = { full: 75, perTenth: 20, base: 50, room: 30, h: 0.45, r: 0.125, grain: 1e20 };                // a grain stands for 100 million million million particles
  /* air: share left, 0.001–1; base: standing on the steel. clock = the clock's own level outside, meter = what the meter shows, room noise and all */
  function jar(air, base) {
    const byAir = JAR.full + JAR.perTenth * Math.log10(Math.max(1e-6, air)), clock = base ? dBsum(byAir, JAR.base) : byAir;
    return { byAir, byBase: base ? JAR.base : null, clock, meter: dBsum(clock, JAR.room), heard: clock >= JAR.room, grains: Math.round(Math.PI * JAR.r * JAR.r * JAR.h * 2.504e25 * air / JAR.grain) };
  }
  /* pumping from share a0 to a1 in 8 s, 8 strokes: each stroke takes the same share of what is left */
  function pumpAir(a0, a1, t) { const s = sndLim(t / 8) * 8, n = Math.floor(s), u = Math.min(1, (s - n) * 1.6); return a0 * Math.pow(a1 / a0, Math.min(8, n + u) / 8); }
  function answerMedium(air, base) { const c = jar(air, base).clock; return c >= 72 ? 'same' : c >= 30 ? 'less' : 'none'; }

  /* ------------------------------------------------------------
     2 · PITCHLOUD — a flame tube, 2.0 m, propane (257 m/s), closed at both ends: it rings when whole half waves fit
     ------------------------------------------------------------ */
  const TUBE = { L: 2.0, c: 257, holes: 100, first: 2, last: 12, h: 0.06, push: 4.5 };
  const NOTES = []; for (let n = TUBE.first; n <= TUBE.last; n++) NOTES.push({ n, f: n * TUBE.c / (2 * TUBE.L), hz: Math.round(n * TUBE.c / (2 * TUBE.L)), gap: TUBE.L / n });
  const noteOf = hz => NOTES.reduce((a, b) => Math.abs(b.f - hz) < Math.abs(a.f - hz) ? b : a);
  /* gas through a hole, averaged over one vibration: it goes as √pressure, and backward while the pressure is below the room's */
  const flowTab = []; for (let i = 0; i <= 100; i++) { const a = i / 20; let s = 0; for (let k = 0; k < 180; k++) { const p = 1 + a * Math.sin((k + 0.5) / 90 * Math.PI); s += p >= 0 ? Math.sqrt(p) : -Math.sqrt(-p); } flowTab.push(s / 180); }
  const flowAt = a => { const u = sndLim(a * 20, 0, 99.999), i = u | 0; return flowTab[i] + (flowTab[i + 1] - flowTab[i]) * (u - i); };
  /* flame heights in metres over the 100 holes. vol 0–1. The tap lets in the same gas each second, so what the dips lose the humps gain */
  function flames(hz, vol, out) {
    const n = noteOf(hz).n, N = TUBE.holes, H = out || new Float64Array(N); let s = 0;
    for (let i = 0; i < N; i++) { H[i] = flowAt(TUBE.push * vol * Math.abs(Math.cos(Math.PI * n * (i + 0.5) / N))); s += H[i]; }
    for (let i = 0; i < N; i++) H[i] = TUBE.h * Math.max(0.05, H[i] * N / s); return H;
  }
  const holeX = i => (i + 0.5) * TUBE.L / TUBE.holes;
  const humps = hz => { const n = noteOf(hz).n, P = []; for (let i = 0; i < n; i++) P.push((i + 0.5) * TUBE.L / n); return P; };   // where the humps stand, m
  /* the gas behind the glass at x: how far it is shifted, −1…1 × vol; turn = whole vibrations gone by (slowed 200 times). Most at the humps */
  const gasShift = (hz, vol, x, turn) => vol * Math.sin(Math.PI * noteOf(hz).n * x / TUBE.L) * Math.sin(2 * Math.PI * turn);
  const tubeMeter = vol => vol > 0.0056 ? Math.max(40, 85 + 20 * Math.log10(vol)) : 40;                       // dB at 1 m; 40 = the quiet room
  const energyTimes = dB => Math.pow(10, dB / 10);
  const LADDER = [['leaves', 20], ['talking', 60], ['a busy road', 80], ['harm line', 85], ['a chainsaw', 110]];
  function answerPitch(o) { // { note, to, vol, vol2 }
    if (!(o.vol2 > 0)) return o.vol > 0 ? 'flat' : 'same'; const a = noteOf(o.note).n, b = noteOf(o.to).n; if (!(o.vol > 0)) return 'tall';
    return b > a ? 'close' : b < a ? 'wide' : o.vol2 > o.vol + 1e-9 ? 'tall' : o.vol2 < o.vol - 1e-9 ? 'low' : 'same';
  }

  /* ------------------------------------------------------------ 3 · SPEED — Biot's iron pipe, 951 m */
  const PIPE = { L: 951, iron: 3600, water: 1480, melt: 0.05 };
  const speedsAt = (fill, tC) => { const S = [{ id: 'iron', v: PIPE.iron }]; if (fill === 'water') S.push({ id: 'water', v: PIPE.water }); S.push({ id: 'air', v: airSpeed(tC) }); return S; };
  /* every sound of one blow t seconds after it: arrival times, places of the fronts, and the bangs the paper shows */
  function blow(o, t) {
    const A = speedsAt(o.fill, o.temp).map(s => ({ id: s.id, v: s.v, at: o.dist / s.v, x: Math.min(PIPE.L, s.v * (t || 0)), here: t != null && t >= o.dist / s.v })), B = [];
    A.forEach((a, i) => { if (!i || a.at - A[i - 1].at >= PIPE.melt) B.push({ at: a.at, ids: [a.id] }); else B[B.length - 1].ids.push(a.id); }); return { sounds: A, bangs: B, last: A[A.length - 1].at, gap: A[A.length - 1].at - A[0].at };
  }
  const answerPipe = o => ['one', 'two', 'three'][blow(o).bangs.length - 1];
  /* the pen's trace at time t: a short ringing after each arrival, −1…1 */
  const penTrace = (o, t) => blow(o).sounds.reduce((s, a) => { const u = t - a.at; return s + (u > 0 && u < 0.3 ? (a.id === 'iron' ? 0.6 : a.id === 'water' ? 0.45 : 1) * Math.exp(-u / 0.022) * Math.sin(2 * Math.PI * 55 * u) : 0); }, 0);
  /* the three rows of balls: shift of ball i when the push set off t seconds ago (0–1). hop = seconds from ball to ball */
  const BALLROW = { air: { gap: 1, hop: 1 }, water: { gap: 0.45, hop: airSpeed(15) / PIPE.water }, iron: { gap: 0.4, hop: airSpeed(15) / PIPE.iron } };
  const ballPush = (row, i, t) => { const u = t - i * BALLROW[row].hop; return u > 0 && u < 2 ? Math.sin(Math.PI * u / 2) : 0; };

  /* ------------------------------------------------------------
     4 · EAR — place by Greenwood's map, thresholds from published averages
     ------------------------------------------------------------ */
  const EAR = { mm: 35, big: 500, reeds: 700 };
  /* share of the walkway from the entrance (0) to the far end (1), and back. Lengths of the map follow each animal's range */
  const MAP = { human: { A: 165.4, k: 0.88 }, dog: { A: 360, k: 0.81 } };
  const placeOf = (f, who) => { const m = MAP[who === 'dog' ? 'dog' : 'human']; return sndLim(1 - Math.log10(Math.max(1e-9, f / m.A + m.k)) / 2.1); };
  const noteAt = (x, who) => { const m = MAP[who === 'dog' ? 'dog' : 'human']; return m.A * (Math.pow(10, 2.1 * (1 - x)) - m.k); };
  const HEARER = { you: { name: 'you, age 13', top: 18400, low: 30.2 }, old: { name: 'someone aged 70', top: 18000, low: 30.2, age: 70 }, drummer: { name: 'a drummer aged 40', top: 12500, low: 30.2, age: 40, strip: [4900, 46, 0.42] }, dog: { name: 'a dog', top: 45000, low: 67 } };
  /* median loss against an 18-year-old, dB, mean of men and women (ISO 7029, as tabled in ISVR report 338); above 8 kHz carried on at the same slope */
  const LOSS = { f: [250, 500, 1000, 2000, 3000, 4000, 6000, 8000], 40: [2, 2, 2, 3, 5, 6, 7.5, 9], 70: [8, 9, 11, 17.5, 25.5, 33.5, 40.5, 50.5] };
  function loss(who, f) {
    const H = HEARER[who]; let L = 0; if (H.age) { const F = LOSS.f, Y = LOSS[H.age]; if (f <= F[0]) L = Y[0]; else { let i = 0; while (i < F.length - 2 && f > F[i + 1]) i++; L = Y[i] + (Y[i + 1] - Y[i]) * Math.log(f / F[i]) / Math.log(F[i + 1] / F[i]); } }
    if (H.strip) { const u = Math.log(f / H.strip[0]) / Math.LN2 / H.strip[2]; L += H.strip[1] * Math.exp(-0.5 * u * u); } return L;
  }
  /* quietest level heard, dB: Terhardt's curve, stretched to the listener's lowest note, with a steep wall at the top one (both at 60 dB), plus the loss */
  function threshold(who, f) { const H = HEARER[who], a = f / 1000 * 30.2 / H.low, u = f / 1000 / (who === 'dog' ? 2 : 1) - 3.3; return 3.64 * Math.pow(a, -0.8) - 6.5 * Math.exp(-0.6 * u * u) + 60 * Math.pow(f / H.top, 9.5) + (who === 'dog' ? 0 : 10 * sndEase(5000, 9000, f)) + loss(who, f); }
  const hears = (who, f, dB) => dB >= threshold(who, f);
  /* lowest and highest note heard at a level, Hz (null: none) */
  function earRange(who, dB) { const G = (a, b) => { for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if (hears(who, m, dB)) b = m; else a = m; } return b; }; let best = 0, m = 1e9; for (let f = 50; f < 6e4; f *= 1.03) { const t = threshold(who, f); if (t < m) { m = t; best = f; } } return m > dB ? null : { low: G(5, best), high: G(2e5, best) }; }
  /* share of reeds standing at place x: they thin out from a loss of 12 dB and are gone at 45 (estimate) */
  const reedsLeft = (who, x) => 1 - sndEase(12, 45, loss(who, Math.max(20, noteAt(x, who))));
  /* reed i of 700, entrance to far end: { x (0–1), up } — which ones are gone is fixed */
  const reed = (who, i) => { const x = (i + 0.5) / EAR.reeds, q = (i * 0.6180339887) % 1; return { x, up: q < reedsLeft(who, x) }; };
  /* the wave on the walkway: slow rise to its own place, then it dies. env 0–1; turn = vibrations gone by; reach = how far it has got (0–1) */
  function earEnv(f, who, x) { const p = f < 20 ? 1 : placeOf(f, who), d = x - p; return f > noteAt(0, who) * 1.02 ? Math.exp(-x / 0.02) * 0.5 : d <= 0 ? 0.12 + 0.88 * Math.exp(d / 0.09) : Math.exp(-d * d / (2 * 0.018 * 0.018)); }
  const earWave = (f, who, x, turn, reach) => x > (reach == null ? 1 : reach) ? 0 : earEnv(f, who, x) * Math.sin(2 * Math.PI * (turn - 6 * x - 5 * sndEase(-0.25, 0.05, x - placeOf(f, who))));
  /* all at once: place on the walkway in metres (×500), reeds there, does the nerve light, and why not */
  function earLook(who, f, dB) { const x = placeOf(f, who), th = threshold(who, f), on = dB >= th, H = HEARER[who], L = loss(who, f); return { x, metres: x * EAR.mm / 1000 * EAR.big, threshold: th, nerve: on, reeds: reedsLeft(who, x), why: on ? 'heard' : dB >= th - L ? 'worn' : f > 3000 ? 'high' : f < 300 ? 'low' : 'quiet' }; }
  const answerEar = (who, f, dB) => !hears(who, f, dB) ? 'none' : f < 300 ? 'low' : f <= 3000 ? 'mid' : 'high';

  /* ------------------------------------------------------------
     5 · ECHO — a bat in a barn. Levels as biologists give them: 10 cm from the mouth, or from the thing
     ------------------------------------------------------------ */
  const BAT = { call: 125, ref: 0.1, ear: 0, c: 340, T: 15, RH: 60, wall: 10, moth: 0.02, cutoff: 8200, boards: 12 };                      // boards: a rough wooden wall sends back 12 dB less than a mirror would (estimate)
  /* how much sound air soaks up, dB per metre (ISO 9613-1) */
  function soak(f, tC, rh) { const T = (tC == null ? BAT.T : tC) + 273.15, q = T / 293.15, h = (rh == null ? BAT.RH : rh) * Math.pow(10, -6.8346 * Math.pow(273.16 / T, 1.261) + 4.6151), fO = 24 + 40400 * h * (0.02 + h) / (0.391 + h), fN = Math.pow(q, -0.5) * (9 + 280 * h * Math.exp(-4.17 * (Math.pow(q, -1 / 3) - 1))); return 8.686 * f * f * (1.84e-11 * Math.sqrt(q) + Math.pow(q, -2.5) * (0.01275 * Math.exp(-2239.1 / T) / (fO + f * f / fO) + 0.1068 * Math.exp(-3352 / T) / (fN + f * f / fN))); }
  /* the quietest echo this lab's bat can use, dB (estimate): 0 above 10 kHz, 12 dB worse for each octave below */
  const batEar = f => f >= 10000 ? BAT.ear : BAT.ear + 12 * Math.log(10000 / f) / Math.LN2;
  /* what a small thing sends back, dB, 10 cm from it: −39 for a 2 cm moth, and 12 dB less for each octave below the note whose wave is twice its size */
  const sendsBack = (size, f) => 20 * Math.log10(size / BAT.moth) - 39 - 10 * Math.log10(1 + Math.pow(BAT.cutoff * BAT.moth / size / f, 4));
  /* level of an echo back at the bat. kind 'wall' = a wide flat face; else a thing `size` metres across; long: a rope or beam (10 dB more) */
  function echo(f, d, o) { o = o || { size: BAT.moth }; const air = 2 * d * soak(f), dB = o.kind === 'wall' ? BAT.call - 20 * Math.log10(2 * d / BAT.ref) - BAT.boards - air : BAT.call - 40 * Math.log10(d / BAT.ref) + sendsBack(o.size, f) + (o.long ? 10 : 0) - air, over = dB - batEar(f); return { dB, over, heard: over >= 0, time: 2 * d / BAT.c, glow: sndLim(over / 50, 0, 1), air }; }
  /* the barn, seen from the bat at (0, 0, 0): x ahead, y left, z up; metres */
  const BARN = [{ id: 'wall', kind: 'wall', p: [10, 0, 0] }, { id: 'left wall', kind: 'wall', p: [4, 4, 0] }, { id: 'right wall', kind: 'wall', p: [4, -4, 0] }, { id: 'beam 1', size: 0.2, long: true, p: [4, 0, 1.6] }, { id: 'beam 2', size: 0.2, long: true, p: [8, 0, 1.6] }, { id: 'rope', size: 0.02, long: true, p: [5, 1.5, 0] }, { id: 'ladder', size: 0.05, long: true, p: [7, -2.5, -1] }, { id: 'cart', size: 1.5, p: [6.5, 2, -2.6] }];
  /* a call t seconds ago: the shell's radius, and every thing it has touched with its echo and glow (fading over 4 s of stage, slow = 100) */
  function barnCall(f, moth, t, slow) { const s = slow || 100, L = BARN.concat([{ id: 'moth', size: BAT.moth, p: moth }]); return { r: BAT.c * t, things: L.map(q => { const d = Math.sqrt(q.p[0] * q.p[0] + q.p[1] * q.p[1] + q.p[2] * q.p[2]), e = echo(f, d, q), since = (t - d / BAT.c) * s; return { id: q.id, p: q.p, d, dB: e.dB, heard: e.heard, back: e.time, light: since >= 0 && e.heard ? (0.25 + 0.75 * e.glow) * sndLim(1 - since / 4) : 0, timer: t >= e.time && e.heard }; }) }; }
  const mothEcho = (f, d) => echo(f, d, { size: BAT.moth }), wallEcho = f => echo(f, BAT.wall, { kind: 'wall' });
  const answerEcho = (f, d) => { const m = mothEcho(f, d).heard, w = wallEcho(f).heard; return m && w ? 'both' : m ? 'moth' : w ? 'wall' : 'none'; };
  const callWave = f => BAT.c / f;
  /* the strike: right within 20 cm */
  const strike = (guess, moth) => ({ caught: Math.abs(guess - moth) <= 0.2, over: guess - moth, twice: Math.abs(guess - 2 * moth) <= 0.4 });

  const MODEL0 = { dBsum, airSpeed, playable, playGain, JAR, jar, pumpAir, answerMedium,
    TUBE, NOTES, noteOf, flames, holeX, humps, gasShift, tubeMeter, energyTimes, LADDER, answerPitch,
    PIPE, speedsAt, blow, answerPipe, penTrace, BALLROW, ballPush,
    EAR, HEARER, placeOf, noteAt, loss, threshold, hears, earRange, reedsLeft, reed, earEnv, earWave, earLook, answerEar,
    BAT, soak, batEar, sendsBack, echo, BARN, barnCall, mothEcho, wallEcho, answerEcho, callWave, strike };

  /* ============================================================
     THE EXPERIMENTS: state and clock.
     p holds what the question is about; what the student does after the verdict lives in S, so the verdict stays.
     ============================================================ */
  const SETUPS = [
    { value: 'medium', label: 'Take the air away', teaches: ['D4.1'] },
    { value: 'pitchloud', label: 'A note in fire', teaches: ['D4.2'] },
    { value: 'speed', label: 'One blow, heard twice?', teaches: ['D4.3'] },
    { value: 'ear', label: 'Walk inside an ear', teaches: ['D4.4'] },
    { value: 'echo', label: 'See with an echo', teaches: ['D4.5'] }
  ];
  const BASE = { setup: 'medium', air: 0.001, rest: 'hang', chg: 'note', note: 257, to: 514, vol: 50, vol2: 90, dist: 951, fill: 'air', temp: 15, rate: 1, who: 'old', f: 12000, dB: 60, call: 2, moth: 3, guess: 1, tc: 0, at: '' };
  const preset = o => Object.assign({}, BASE, o);
  const BG = '#0A0D13', kit = () => window.KITMS, G8 = () => window.A3_8D, FN = (w, s) => w + ' ' + s + 'px "IBM Plex Sans",sans-serif', cap = s => s[0].toUpperCase() + s.slice(1), th = v => Math.round(v).toLocaleString('en-US');
  const HOME = { medium: [-1.5708, 0.11], pitchloud: [-1.42, 0.21], speed: [-1.78, 0.30], ear: [-1.64, 0.36], echo: [Math.PI, 0.02] };
  const strokesOf = air => 3 * Math.log10(1 / Math.max(0.001, air)), airOf = n => Math.pow(10, -n / 3), MARKS = [0, 3, 6, 9], pct = a => a >= 0.0995 ? (a * 100).toFixed(0) : a >= 0.00995 ? (a * 100).toFixed(1).replace('.0', '') : (a * 100).toFixed(1);
  const after = p => ({ note: p.note, to: p.chg === 'note' ? p.to : p.note, vol: p.vol / 100, vol2: (p.chg === 'vol' ? p.vol2 : p.vol) / 100 });
  const RAIL = [10, 50000], railX = f => Math.log(RAIL[1] / f) / Math.log(RAIL[1] / RAIL[0]), railF = u => RAIL[1] * Math.pow(RAIL[0] / RAIL[1], clamp(u, 0, 1)), WHO = ['you', 'old', 'drummer', 'dog'];
  const mothAt = d => { const v = [0.985, 0.13, 0.06], n = Math.hypot(...v); return v.map(x => x / n * d); };
  const T_WALL = 2 * BAT.wall / BAT.c;

  function setup(S) {
    const p = S.p, moment = p.at === 'moment', fresh = !S.t || S.for !== p.setup || !!p.at; p.at = ''; S.for = p.setup; S.ta = 0; S.done = false; S.quiet = moment; S._btn = [];
    if (p.setup === 'medium') { S.n = 0; S.goal = Math.round(strokesOf(p.air)); S.rest = p.rest; S.low = p.rest === 'stand' ? 1 : 0; S.lift = 0; S.back = false; S.hist = []; if (fresh) S.marks = {}; S.holdT = 0; }
    if (p.setup === 'pitchloud') { S.hz = p.note; S.v = p.vol / 100; S.mixT = 1; S.H = flames(p.note, S.v); S.H0 = S.H.slice(); S.H1 = S.H.slice(); if (fresh) { S.rowsP = []; S.open = false; S.m = [0.62, 1.38]; } S.sw = false; }
    if (p.setup === 'speed') { S.d = p.dist; S.tm = 0; S.run = true; S.hit = false; S.wait = 0; if (fresh) S.shots = []; }
    if (p.setup === 'ear') { S.w = p.who; S.f = p.f; S.reach = 0; S.sig = 0; S.turn = 0; if (fresh) S.ends = {}; }
    if (p.setup === 'echo') { S.tc = -1; S.d = p.moth; S.strikeT = null; S.res = null; if (fresh) S.tried = []; }
    if (moment) jump(S);
    const H = HOME[p.setup]; if (!S.cam || S.camFor !== p.setup) { S.cam = L.Camera({ theta: H[0], phi: H[1], dist: 3, target: [0, 0, 0.3], fov: p.setup === 'echo' ? 1.15 : 0.72 }); if (p.setup === 'echo') { S.cam.dist = 1.9; S.cam.target = [1.2, 0, -0.10]; S.cam.home = { theta: H[0], phi: H[1], dist: 1.9 }; } S.cam.minDist = 0.3; S.cam.maxDist = p.setup === 'echo' ? 3.4 : 16; S.camFor = p.setup; }
  }
  /* a guided step or a problem speaks of a moment: put the lab at it, and hold it there */
  function jump(S) {
    const p = S.p; S.done = true;
    if (p.setup === 'medium') { S.n = S.goal; S.holdT = 9; }
    if (p.setup === 'pitchloud') { const h = humps(p.note), i = Math.floor(h.length / 2) - 1; S.m = [h[i], h[i + 1]]; S.sw = true; S.ta = 9; }
    if (p.setup === 'speed') { S.hit = true; S.tm = 1; S.run = false; S.ta = 3; }
    if (p.setup === 'ear') { S.reach = 1; S.ta = 9; S.sig = 0; }
    if (p.setup === 'echo') { S.tc = p.tc / 1000; S.hold = true; S.ta = 9; } else S.hold = false;
  }
  const strike1 = S => { S.tm = 0; S.hit = false; S.run = true; S.ta = 0.4; S.quiet = false; S.wait = 0; };
  const callNow = S => { S.tc = 0; S.hold = false; S.strikeT = null; S.res = null; S.quiet = false; if (S.p.call <= 4) tone([[S.p.call * 1000, 0, 0.3]]); };

  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'medium') {
      if (!S.done && S.ta > 1.4 && S.n < S.goal) { S.n = Math.min(S.goal, S.n + dt / 0.95); const u = S.n % 1; S.lift = S.n >= S.goal ? 0 : u < 0.6 ? ease(u / 0.6) : 1 - ease((u - 0.6) / 0.4); } else if (!S.pump) S.lift = Math.max(0, S.lift - dt * 1.6);
      if (S.back) { S.n = Math.max(0, S.n - dt * 4); if (S.n <= 0) S.back = false; }
      S.low += clamp((S.rest === 'stand' ? 1 : 0) - S.low, -dt * 0.8, dt * 0.8); S.air = airOf(airN(S)); const J = jar(S.air, S.low > 0.985); S.J = J; if (S.n >= S.goal || S.done) S.holdT += dt; if (!S.done && S.ta > 4 && S.n >= S.goal && S.holdT > 2) S.done = true;
      if (!S.quiet && (S.done || S.n >= 0) && !S.back) MARKS.forEach(m => { if (Math.abs(S.n - m) < 0.02 && (S.low < 0.01 || S.low > 0.985)) S.marks[(S.low > 0.5 ? 's' : 'h') + m] = J.meter; });
      if (!S.hist.length || S.ta - S.hist[S.hist.length - 1][0] > 0.12) { S.hist.push([S.ta, J.meter]); if (S.hist.length > 700) S.hist.shift(); }
    }
    if (p.setup === 'pitchloud') {
      const A = after(p); if (!S.sw && !S.done && S.ta > 1.8) { S.sw = true; setTone(S, A.to, A.vol2); } S.mixT = Math.min(1, S.mixT + dt / 0.9); const u = ease(S.mixT); for (let i = 0; i < 100; i++) S.H[i] = mixv(S.H0[i], S.H1[i], u); if (!S.done && S.ta > 5.2) S.done = true;
    }
    if (p.setup === 'speed') {
      if (S.run && !S.hit && S.ta > 1.5) { S.hit = true; S.tm = 0; const B = blow(at4(S), 0); if (p.rate === 1) tone(B.sounds.map(s => [s.id === 'iron' ? 520 : s.id === 'water' ? 400 : 260, s.at, 0.22])); } if (S.hit && S.run) { const B = blow(at4(S), S.tm); S.tm += dt / p.rate; if (S.tm > B.last + 0.7) { S.run = false; S.done = true; const r = { d: S.d, fill: p.fill, temp: p.temp, a: B.sounds.map(s => [s.id, s.at]), n: B.bangs.length }; S.shots = S.shots.filter(q => !(Math.abs(q.d - r.d) < 3 && q.fill === r.fill && q.temp === r.temp)); S.shots.push(r); if (S.shots.length > 8) S.shots.shift(); } }
    }
    if (p.setup === 'ear') {
      S.turn += dt * 1.15; if (S.ta > 1.2) S.reach = Math.min(1, S.reach + dt / 4.2); const k = earLook(S.w, S.f, p.dB), on = k.nerve && S.reach > k.x + 0.02 ? 1 : 0; S.sig += clamp(on - S.sig, -dt * 2.5, dt * 1.4); if (!S.done && S.ta > 7) S.done = true;
    }
    if (p.setup === 'echo') {
      if (S.tc < 0 && S.ta > 1.8 && !S.done) callNow(S); if (S.tc >= 0 && !S.hold) S.tc += dt / 100; if (!S.done && S.tc > T_WALL + 0.018) S.done = true; if (S.strikeT != null && S.strikeT < 9) S.strikeT += dt;
      if (S.strikeT != null && !S.res && S.strikeT > 2.2) { const r = strike(p.guess, S.d); S.res = r; S.tried.push({ d: S.d, g: p.guess, ok: r.caught }); if (S.tried.length > 6) S.tried.shift(); if (r.caught) S.stars = 0; }
    }
  }
  const airN = S => { const n = S.n, f = n % 1; return n >= 9 ? 9 : Math.floor(n) + (S.done || S.back ? f : ease(Math.min(1, f / 0.6))); };
  const at4 = S => ({ dist: S.d, fill: S.p.fill, temp: S.p.temp });
  function setTone(S, hz, v) { hz = noteOf(hz).hz; if (hz === S.hz && Math.abs(v - S.v) < 1e-4) return; const same = hz === S.hz; S.H0 = S.H.slice(); S.H1 = flames(hz, v); S.mixT = same ? 0.6 : 0; S.hz = hz; S.v = v; if (v > 0.02) tone([[noteOf(hz).f, 0, 2.6]], v); }

  /* ------------------------------------------------------------ REAL SOUND: off until it is asked for; 150–4,000 Hz only, quiet, soft at both ends, 3 s at most */
  const SND = { on: false, ctx: null, live: [] };
  function tone(list, up) {
    if (!SND.on || !SND.ctx) return; const c = SND.ctx, t0 = c.currentTime + 0.03; SND.live.forEach(o => { try { o.stop(); } catch (e) { void e; } }); SND.live = [];
    list.forEach(([f, at, dur]) => { if (!playable(f) || at > 4) return; const o = c.createOscillator(), g = c.createGain(), d = Math.min(3, Math.max(0.22, dur)), k = playGain(up == null ? 0.4 : up) * 0.9; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(k, t0 + at + 0.1); g.gain.setValueAtTime(k, t0 + at + d - 0.1); g.gain.linearRampToValueAtTime(0, t0 + at + d); o.connect(g); g.connect(c.destination); o.start(t0 + at); o.stop(t0 + at + d + 0.02); SND.live.push(o); });
  }
  function sound() { SND.on = !SND.on; if (SND.on && !SND.ctx) { try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { SND.on = false; } } if (SND.on && SND.ctx && SND.ctx.resume) SND.ctx.resume(); if (!SND.on) { SND.live.forEach(o => { try { o.stop(); } catch (e) { void e; } }); SND.live = []; } }
  const sndBtn = again => ({ text: SND.on ? 'Sound: on' : 'Sound: off', on: SND.on, go: () => { sound(); if (SND.on && again) again(); } });

  /* ============================================================
     THE STAGES
     ============================================================ */
  function plate(g, text, y0) { const K0 = kit(), ctx = g.ctx, nar = g.w < 640, h = nar ? 20 : 24; ctx.save(); ctx.font = FN(600, nar ? 10.5 : 12); const w = Math.min(g.w - 20, ctx.measureText(text).width + 20), x = g.w - w - 10, y = y0 || K0.HDR + 8; K0.card(ctx, x, y, w, h, { fill: 'rgba(40,30,8,.86)', stroke: 'rgba(255,207,110,.55)' }); ctx.fillStyle = '#FFE2A3'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, x + 10, y + h / 2 + 0.5, w - 20); ctx.restore(); return { x, y, w, h }; }
  function buttons(S, g, list) { const ctx = g.ctx, nar = g.w < 640, h = nar ? 30 : 32; ctx.save(); ctx.font = FN(700, nar ? 12 : 13); S._btn = []; let x = g.w - 10; const y = g.h - h - 10 - (nar ? 34 : 0); list.filter(Boolean).reverse().forEach(b => { const w = ctx.measureText(b.text).width + (nar ? 20 : 26); x -= w; ctx.globalAlpha = b.off ? 0.55 : 1; ctx.fillStyle = b.on ? '#FFD36B' : '#2F6FED'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = b.on ? '#1B1405' : '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(b.text, x + w / 2, y + h / 2 + 0.5); if (!b.off) S._btn.push({ x, y, w, h, go: b.go }); x -= nar ? 6 : 8; }); ctx.restore(); return { x: x + 8, y, w: g.w - x, h: h + 10 }; }
  const say = (g, S, list, o) => window.GL3.labels(g, S, list, o);
  const rng = s => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };

  /* ---------- 1 · a clock under a bell jar ---------- */
  const PB = 0.03, HANG = 0.125, MX = 0.47, PX = -0.43;
  function drawMedium(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), J = S.J || jar(1, false);
    const sc = G.scene(S, 'jar', K => {
      const T = K.T; K.lab({ w: 1.75, d: 0.86, top: 'slate', room: 0.38, turn: 1.0, tint: '#C9DCF2', cabinet: '#39454F' }).wall.scale.setScalar(1.05);
      K.box([0.40, 0.34, PB], 'steel', { at: [0, 0, PB / 2], bevel: 0.004 }); K.cyl(0.135, 0.004, 'rubber', { at: [0, 0, PB], m: { color: '#7E2F28' } }); const ck = A.alarm(K, {}), cord = K.cyl(0.0012, 1, 'matt', { m: { color: '#E8E1CF' } }); A.bellJar(K, 0.125, 0.42, { at: [0, 0, PB + 0.004] }); K.cyl(0.004, 0.018, 'brass', { at: [0, 0, PB + 0.004 + 0.40] });
      const pm = A.handPump(K, { at: [PX, -0.02, 0] }); K.tube([[PX + 0.03, -0.02, 0.03], [PX + 0.10, -0.05, 0.016], [-0.25, -0.03, 0.016], [-0.20, 0, 0.016]], 0.0075, 'rubber', { m: { color: '#7E2F28' } }); A.mic(K, 0.20, { at: [MX, 0, 0] });
      const mt = K.meter('SOUND LEVEL', { at: [0.375, -0.24, 0], rot: [0, 0, 0.06], w: 0.27, h: 0.155 });
      const r = rng(7), IN = [], OUT = [], ZT = PB + 0.004, okIn = (x, y, z) => { const q = x * x + y * y, h = z - ZT; if (q > 0.0146 || h < 0.004) return false; if (h > 0.295 && q + (h - 0.295) * (h - 0.295) > 0.0146) return false; return !(Math.abs(x) < 0.060 && y < 0.024 && y > -0.13 && h < 0.29) && !(q < 0.003 && h < 0.29); }; while (IN.length < 5500) { const x = (r() * 2 - 1) * 0.125, y = (r() * 2 - 1) * 0.125, z = ZT + r() * 0.42; if (okIn(x, y, z)) IN.push([x, y, z]); }
      // the room's own air, shown only in a slab between the glass and the microphone
      while (OUT.length < 5200) { const x = 0.128 + r() * (MX - 0.150), y = -0.055 + r() * 0.11, z = PB + 0.02 + r() * 0.36; if (Math.abs(z - 0.20) < 0.085 + 0.24 * (MX - x)) OUT.push([x, y, z]); }
      const src = [0, 0, 0.17], ci = A.grains(K, IN, { src, k: 48, size: 0.0026, fall: 2 }), co = A.grains(K, OUT, { src, k: 48, size: 0.0024, fall: 1.4, color: '#9FC4E8', seed: 9 });
      // the front face of the steel, drawn as its own rows of particles
      const ST = []; for (let i = 0; i < 62; i++) for (let j = 0; j < 4; j++) ST.push([-0.1935 + (i + (j % 2) * 0.5) * 0.00624, -0.1722, 0.0045 + j * 0.0070]); const cs = A.grains(K, ST, { src: [0, -0.16, PB + 0.004], k: 100, size: 0.0056, color: '#8E9BAE', hot: '#FFB45A', rank: () => 0 });
      return s => {
        const lo = ease(s.low), z = ZT + HANG * (1 - lo), t = s.ta, J1 = s.J || jar(1, false), a = s.air == null ? 1 : s.air, beat = Math.sin(t * 11); ck.position.set(0, 0, z); ck.strike(beat); cord.position.set(0, 0, z + ck.top); cord.scale.z = Math.max(0.001, ZT + 0.40 - z - ck.top); pm.lift(s.lift); s.grip = [PX, -0.02, pm.grip + pm.travel * s.lift];
        ci.set({ t: t * 7, amp: 0.0085, keep: a }); co.set({ t: t * 7, amp: 0.0085 * clamp((J1.clock - 26) / 49, 0, 1), keep: 1 }); cs.set({ t: t * 7, amp: lo > 0.985 ? 0.0024 : 0, keep: 1 });
        const hide = !s.done || s.quiet && s.hideM; mt.show(hide ? '?' : J1.meter.toFixed(0), 'dB', J1.clock > 30 ? '#7CF0B0' : '#FFD28A', hide ? '' : J1.clock > 30 ? '' : 'the room itself');
      };
    }, { focus: [0, 0, 0.2], radius: 0.85, light: [-0.45, -0.75, 1.0], env: 0.8, frame: [[-0.53, -0.20, 0.0], [0.62, 0.0, 0.485]], frameN: [[-0.52, -0.22, 0.0], [0.57, 0.0, 0.50]], view: { theta: HOME.medium[0], phi: HOME.medium[1] } });
    G.draw(g, S, sc, { bg: BG }); const nar = g.w < 640, a = S.air == null ? 1 : S.air, pl = plate(g, nar ? 'Slowed 2,000 times' : 'Waves slowed 2,000 times · 1 grain = 100 million million million particles'), bt = buttons(S, g, [sndBtn(() => tone([[2000, 0, 1.5]], clamp((J.clock - 30) / 45, 0, 1))), S.done && { text: 'Let air in', off: S.n < 0.05, go: () => { S.back = true; S.quiet = false; } }, S.done && { text: S.rest === 'stand' ? 'Lift the clock' : 'Lower the clock', on: S.rest === 'stand', go: () => { S.rest = S.rest === 'stand' ? 'hang' : 'stand'; S.quiet = false; } }]);
    if (S.grip) G.handle(g, S, S.grip, 'pump', { r: 15 }); const std = S.low > 0.985;
    say(g, S, [S.grip ? { at: S.grip, text: S.done ? 'pump it yourself' : 'the pump', sub: nar || !S.done ? null : 'pull up, push down', side: 't', r: 18, colour: '#FFE2A3' } : null, { at: [0.10, 0, PB + 0.33], text: 'air left: ' + pct(a) + ' %', sub: nar ? null : th(jar(a, false).grains) + ' grains in the jar', side: 'r', r: 4, colour: '#BFE3FF' }, { at: [MX - 0.02, 0, 0.215], text: 'microphone', side: 't' }, S.done && std ? { at: [0.15, -0.17, 0.018], text: 'through the steel', side: 'b', colour: '#FFC98A' } : null], { avoid: [pl, bt] });
    K0.header(g, !S.done ? (S.n <= 0 ? 'The clock rings, and its hammer beats' : S.n < S.goal ? 'The pump takes the air away; the hammer still beats' : 'The pumping is over, and the hammer still beats') : S.quiet ? 'The hammer still beats; the meter shows only the room' : J.clock >= 72 ? 'The microphone picks up the clock: ' + J.meter.toFixed(0) + ' dB' : J.clock > 30 ? (std && J.byAir < 50 ? 'There is hardly any air, and yet ' + J.meter.toFixed(0) + ' dB get out, through the steel' : 'Less air, less sound: ' + J.meter.toFixed(0) + ' dB') : 'The hammer beats in silence: the meter shows only the room, 30 dB', nar ? 'a clock under a glass jar' : 'a clock under a glass jar · ' + (std ? 'standing on the steel base' : 'hanging on a thread') + ' · the room is never quieter than 30 dB');
  }

  /* ---------- 2 · a hundred flames ---------- */
  const TZ = 0.27, KBX = 0.40, KBW = 1.12, KBY = -0.50, GNX = 1.86, RY = -0.115, RZ = 0.115;
  function drawPitch(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8();
    const sc = G.scene(S, 'fire', K => {
      const T = K.T; K.box([3.3, 1.10, 0.06], 'wood', { at: [1.02, -0.22, -0.03], bevel: 0.008, m: { color: '#7A5238', roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.25 } }); K.box([3.2, 1.02, 1.0], 'wood', { at: [1.02, -0.20, -0.56], bevel: 0.004, m: { color: '#3E2A1E' } }); K.box([9, 0.05, 4.4], 'plaster', { at: [1, 1.05, 0.6], bevel: 0, m: { map: null, color: '#2B3A36', roughness: 0.95 }, cast: false }); K.box([3.4, 0.03, 0.05], 'wood', { at: [1, 1.0, 0.02], bevel: 0.004, m: { color: '#5A3E2C' } });
      const tb = A.flameTube(K, TUBE.L, TZ, {}), fr = A.flameRow(K, TUBE.L, 100, { at: [0, 0, TZ + tb.r + 0.006] }), wl = K.field(120, 48, 3.4, 1.5, { at: [1.0, 1.02, 0.78], rot: [Math.PI / 2, 0, 0], order: 1 }); wl.material.blending = T.AdditiveBlending; const lm = [0.2, 0.6, 1.0, 1.4, 1.8].map(x => K.lamp('#FFA855', 0.2, { at: [x, -0.04, TZ + 0.20], range: 3.5 })), halo = Array.from({ length: 12 }, (_, i) => K.glow('#FF9A3D', 0.3, { at: [(i + 0.5) / 6, 0.03, TZ + 0.12], alpha: 0 }));
      const nb = A.noteBars(K, NOTES.map(n => String(n.hz)), KBW, { at: [KBX, KBY, 0] }); A.print(K, 0.5, 0.03, 'NOTES, IN HERTZ', { at: [KBX + KBW / 2, KBY - 0.088, 0.0012], ink: '#F0D9B8', px: 512 }); const gn = A.generator(K, { at: [GNX, KBY + 0.03, 0], rot: [0, 0, 0.10], w: 0.34, d: 0.16, h: 0.15, title: 'LOUDSPEAKER' }), mt = K.meter('SOUND LEVEL', { at: [0.10, KBY - 0.02, 0], rot: [0, 0, -0.12], w: 0.30, h: 0.17 });
      // a rule in front of the tube with two brass markers
      K.ruler(2.0, { at: [0, RY, RZ], rot: [0.9, 0, 0] }); [0.05, 1.95].forEach(x => K.cyl(0.005, RZ, 'steel', { at: [x, RY + 0.01, 0] })); const mk = ['#4FC3F7', '#A6E36B'].map(c => { const q = K.group(); K.box([0.007, 0.007, TZ - 0.02], 'brass', { in: q, at: [0, RY + 0.005, RZ + (TZ - 0.02) / 2], bevel: 0.001 }); K.box([0.006, 0.10, 0.006], 'brass', { in: q, at: [0, RY + 0.05, RZ + TZ - 0.02], bevel: 0.001 }); K.cyl(0.012, 0.010, 'gloss', { in: q, at: [0, RY - 0.008, RZ - 0.004], dir: [0, -1, 0], m: { color: c } }); return q; });
      const NG = 620, r = rng(11), P = Array.from({ length: NG }, () => { let y, z; do { y = r() * 2 - 1; z = r() * 2 - 1; } while (y * y + z * z > 0.86); return [r() * TUBE.L, y * 0.042, z * 0.042]; }), gas = K.swarm(NG, 0.0056, 'gloss', { seg: 10, m: { color: '#FFFFFF', roughness: 0.4, emissive: '#5A7FA8', emissiveIntensity: 0.5 }, cast: false }); let lk = ''; const tall = new Float64Array(100);
      return s => {
        for (let i = 0; i < 100; i++) tall[i] = s.H[i] * 2; fr.show(tall, s.ta); let mean = [0, 0, 0, 0, 0]; for (let i = 0; i < 100; i++) mean[Math.floor(i / 20)] += s.H[i] / 20; lm.forEach((l, i) => { l.intensity = 5.2 * mean[i]; }); halo.forEach((h, i) => { let m = 0; for (let j = 0; j < 8; j++) m += s.H[Math.min(99, Math.round(i * 8.33 + j))] / 8; h.material.opacity = clamp(m * 3.0, 0, 0.6); h.scale.setScalar(0.22 + m * 2.2); });
        const key = Math.round(s.mixT * 60) + '|' + s.hz + s.v; if (key !== lk) { lk = key; const D = wl.data; for (let j = 0; j < 48; j++) for (let i = 0; i < 120; i++) { const x = (i / 119 - 0.5) * 3.4 + 1.0, z = (j / 47 - 0.5) * 1.5 + 0.78; let v = 0; for (let q = 0; q < 100; q += 3) { const dx = x - (q + 0.5) * 0.02, dz = z - TZ - 0.02 - s.H[q]; v += s.H[q] * s.H[q] * 26 / (1 + (dx * dx + dz * dz) * 42); } const k = 4 * (j * 120 + i); D[k] = clamp(150 * v, 0, 210); D[k + 1] = clamp(88 * v, 0, 140); D[k + 2] = clamp(34 * v, 0, 70); D[k + 3] = 255; } wl.done(); }
        nb.press(NOTES.findIndex(n => n.hz === s.hz)); gn.show(String(s.hz), 'Hz', 'volume ' + Math.round(s.v * 100) + ' %', '#FFD27A'); gn.kf.turn((noteOf(s.hz).n - 2) / 10); gn.ka.turn(s.v); mt.show(tubeMeter(s.v).toFixed(0), 'dB', '#7CF0B0'); tb.cone(s.v * Math.sin(s.ta * 8)); tb.open(!!s.open); mk.forEach((m, i) => { m.position.x = s.m[i]; });
        gas.visible = !!s.open; if (s.open) { const tn = s.ta * s.hz / 200 / 1.3, n = noteOf(s.hz).n; P.forEach((c, i) => { const x = clamp(c[0] + 0.055 * gasShift(s.hz, s.v, c[0], tn), 0.004, 1.996); gas.at(i, x, c[1], TZ + c[2]); const q = -Math.cos(Math.PI * n * c[0] / 2) * Math.sin(TAU * tn) * s.v; gas.tint(i, q > 0.15 ? '#FFC98A' : q < -0.15 ? '#7FB4FF' : '#DDE8F5'); }); gas.done(); }
      };
    }, { focus: [1, 0, 0.25], radius: 1.6, env: 0.16, key: 0.45, rim: 0.10, keyColour: '#C9D4FF', light: [0.3, -0.9, 0.7], frame: [[-0.12, -0.56, 0.0], [2.08, 0.0, 0.60]], frameN: [[-0.06, -0.56, 0.0], [2.05, 0.0, 0.72]], view: { theta: HOME.pitchloud[0], phi: HOME.pitchloud[1] } });
    G.draw(g, S, sc, { bg: '#060707' }); const nar = g.w < 640, i0 = NOTES.findIndex(n => n.hz === S.hz), mute = SND.on && !playable(noteOf(S.hz).f), pl = plate(g, S.open ? 'Inside, slowed 200 times' : mute ? 'Not played: your speaker cannot make it well' : 'Flames drawn twice as tall'), bt = buttons(S, g, [sndBtn(() => tone([[noteOf(S.hz).f, 0, 2.6]], S.v)), { text: S.open ? 'Close the tube' : 'Look inside', on: !!S.open, off: !S.done, go: () => { S.open = !S.open; } }]), J = gapJudge(S);
    if (S.done) { G.handle(g, S, [KBX + (i0 + 0.5) * KBW / 11, KBY, 0.04], 'key', { r: 14 }); G.handle(g, S, [GNX + 0.36 * 0.34 * 0.995 + 0.004, KBY - 0.045, 0.092], 'vol', { r: 13 }); S.m.forEach((x, i) => G.handle(g, S, [x, RY - 0.01, RZ - 0.002], 'm' + i, { r: 11 })); }
    say(g, S, [S.done ? { at: [KBX + (i0 + 0.5) * KBW / 11, KBY, 0.04], text: S.hz + ' Hz', sub: nar ? null : 'slide to another note', side: 'b', r: 18, colour: '#FFE2A3' } : null, S.done && !nar ? { at: [GNX + 0.126, KBY - 0.045, 0.092], text: 'volume', side: 't', r: 17, colour: '#FFE2A3' } : null, S.done ? { at: [(S.m[0] + S.m[1]) / 2, RY, RZ - 0.012], text: J.d.toFixed(2) + ' m', sub: nar ? null : J.ok ? 'one hump to the next' : J.why, side: 'b', r: 8, colour: '#BFE8FF' } : null], { avoid: [pl, bt] });
    const A1 = after(p), w = answerPitch(A1), nh = noteOf(S.hz).n; K0.header(g, !S.sw ? 'A hundred gas flames show the note ' + S.hz + ' Hz' : !S.done ? 'Watch the humps in the fire' : S.quiet ? 'Two markers stand under two neighbouring humps' : S.touched ? (S.v < 0.006 ? 'No sound: the flames are all the same height' : nh + ' humps stand ' + (TUBE.L / nh).toFixed(2) + ' m apart, ' + (S.v < 0.2 ? 'low' : S.v < 0.6 ? 'clear to see' : 'tall')) : { close: 'The higher note: the humps have crowded together', wide: 'The lower note: the humps have spread out', tall: 'Louder: the same humps in the same places, but taller', low: 'Quieter: the same humps in the same places, but lower', flat: 'No sound: the flames are all the same height', same: 'Nothing has changed' }[w], nar ? 'a gas tube 2 m long, a loudspeaker at its left end' : 'a gas tube 2 m long with 100 holes · a loudspeaker closes its left end · a teacher’s demonstration: never at home');
  }
  function gapJudge(S) { const h = humps(S.hz), a = Math.min(...S.m), b = Math.max(...S.m), at = x => h.findIndex(q => Math.abs(q - x) < 0.02), i = at(a), j = at(b), ok = i >= 0 && j === i + 1 && S.v > 0.03; return { d: b - a, ok, why: S.v <= 0.03 ? 'no humps to measure' : i < 0 || j < 0 ? 'put both markers under humps' : j === i ? 'both under one hump' : (j - i) + ' humps apart, not one' }; }

  /* ---------- 3 · one blow on an iron pipe: 1 unit = 150 m ---------- */
  const PL = PIPE.L / 150, SC = { iron: '#FFB05A', water: '#7CC8FF', air: '#E8F2FF' }, SNAME = { iron: 'through the iron', water: 'through the water', air: 'through the air' };
  function drawPipe(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), B = blow(at4(S), S.tm);
    const sc = G.scene(S, 'paris', K => {
      const sky = K.sky({ elevation: 27, azimuth: 215, clouds: 0.42, haze: 0.5 }); void sky; const ct = A.paris(K, PL), hm = A.sledge(K, { at: [-0.10, ct.py, ct.pz + 0.02] }), cart = A.cart(K, {}), ring = A.ring(K, PL + 1.3, 2.5, [-PL / 2, ct.py - 0.72], { at: [PL / 2, 0.72, 0.013], wide: 0.045, color: '#DCEFFF' });
      const arch = A.ring(K, PL + 1.3, 1.6, [-PL / 2, -0.8], { at: [PL / 2, ct.py + 0.45, 0.8], rot: [Math.PI / 2, 0, 0], wide: 0.030, color: '#7FA8C8' }), fe = A.band(K, PL, ct.r * 1.05, { at: [0, ct.py, ct.pz], color: '#FF9A3A', wide: 0.10 }), wa = A.band(K, PL, ct.r * 0.79, { at: [0, ct.py, ct.pz], color: '#8FD8FF', wide: 0.07 }), ai = A.band(K, PL, ct.r * 0.70, { at: [0, ct.py, ct.pz], color: '#FFFFFF', wide: 0.05 });
      // the paper roll of the listening post, shown large behind the town
      const bd = A.chart(K, 4.5, 1.00, { at: [0.95, 1.35, 0.32], legs: 0.32, px: 2048 }), rows = A.ballRows(K, PL * 0.86, { at: [0.42, ct.py - 0.24, ct.pz - 0.19] }), sig = K.lamp('#FFD9A0', 0, { at: [0, ct.py - 0.1, 0.1], range: 1.2 });
      return s => {
        const q = s.p, o = at4(s), b = blow(o, s.tm), x = s.d / 150; hm.swing(s.hit ? Math.max(0.55, 1 - s.tm * 1.2) : s.ta < 0.9 ? 0 : Math.pow(clamp((s.ta - 0.9) / 0.6, 0, 1), 2)); cart.position.set(x, -0.13, 0.002); cart.roll(x); ct.water.visible = q.fill === 'water';
        const R = id => { const e = b.sounds.find(k => k.id === id); return e ? e.v * s.tm / 150 : -5; }, on = s.hit; ring.go(on ? R('air') : -1, 0.85); arch.go(on ? R('air') : -1, 0.5); fe.go(on ? R('iron') : -5, 1.25); wa.go(on && q.fill === 'water' ? R('water') : -5, 1.3); ai.go(on && q.fill === 'air' ? R('air') : -5, 0.9); sig.intensity = on ? 1.2 * Math.exp(-s.tm * 6) : 0;
        rows.visible = s.done; if (s.done) { const t = (s.ta * 1.4) % 24; rows.push((id, xx) => { const dx = PL * 0.86 / 19, k = xx / dx; return ballPush(id === 'air' ? 'air' : id, 0, t - k * ({ air: 1, water: airSpeed(15) / PIPE.water, iron: airSpeed(15) / PIPE.iron })[id]); }); }
        bd.paper.paint([Math.round(s.tm * 60), s.hit, s.d, q.fill, q.temp, s.done].join('|'), (c, W, H) => paperRoll(c, W, H, s, o));
      };
    }, { focus: [PL / 2, 0, 0.1], radius: 4.2, light: [-0.5, -0.75, 0.8], env: 0.62, key: 2.5, frame: [[-0.30, -0.62, -0.42], [PL + 0.16, 0.8, 1.02]], frameN: [[-0.24, -0.62, -0.40], [PL + 0.10, 0.6, 1.45]], view: { theta: HOME.speed[0], phi: HOME.speed[1] } });
    G.draw(g, S, sc, {}); const nar = g.w < 640, x = S.d / 150, pl = plate(g, (p.rate === 1 ? 'Real time' : 'Slowed 5 times') + (nar ? '' : ' · hammer, pipe and cart drawn far too big')), bt = buttons(S, g, [sndBtn(null), S.quiet && !S.run ? { text: 'Let time run', on: true, go: () => { S.quiet = false; S.run = true; } } : { text: 'Strike again', off: !S.done, go: () => strike1(S) }]);
    const ck = clockAt(g, nar ? 10 : 12, K0.HDR + (nar ? 34 : 8), nar ? 104 : 132, 'since the blow', S.hit ? S.tm : 0, 2); if (S.done) G.handle(g, S, [x, -0.13, 0.11], 'cart', { r: 15 });
    say(g, S, [{ at: [x, -0.13, 0.20], text: 'listening post', sub: S.d.toFixed(0) + ' m from the hammer', side: 't', r: 12 }, S.hit && !S.done ? { at: [Math.min(PL, B.sounds[B.sounds.length - 1].x / 150), -0.52, 0.02], text: 'the air: ' + B.sounds[B.sounds.length - 1].x.toFixed(0) + ' m', side: 'b', r: 10, colour: '#DCEFFF' } : null].concat(S.done && !nar ? [['iron', 'iron: locked together'], ['water', 'water: close and stiff'], ['air', 'air: loose and far apart']].map(([id, t], i) => ({ at: [0.42 + PL * 0.86 * 0.02, -0.78, -0.30 - i * 0.105], text: t, side: 'l', r: 8, colour: SC[id] })) : []), { avoid: [pl, bt, ck] });
    const n = B.bangs.length, W = ['one bang', 'two bangs', 'three bangs'][n - 1]; K0.header(g, S.quiet ? 'One second after the blow: a bang is on the paper, and a ring is still in the air' : !S.hit ? 'A hammer, a new iron water pipe, and a microphone ' + S.d.toFixed(0) + ' m away' : !S.done ? (B.sounds[0].here ? 'A bang has arrived through the iron; another is still on its way' : 'One blow has been struck') : 'One blow, ' + W + ' on the paper' + (n > 1 ? ', ' + (B.last - B.sounds[0].at).toFixed(2) + ' s from first to last' : ''), 'Paris, 1808 · a line of new iron pipes 951 m long, full of ' + p.fill + ' · air at ' + p.temp + ' °C');
  }
  /* the paper roll: time runs to the right; every bang makes the pen jump */
  function paperRoll(c, W, H, s, o) {
    const T1 = 3.2, b = blow(o, s.tm), X = t => W * (0.03 + 0.94 * t / T1), y0 = H * 0.50; c.fillStyle = '#FBF6E6'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 2; for (let i = 0; i <= 32; i++) { c.strokeStyle = i % 10 ? 'rgba(90,120,150,.20)' : 'rgba(90,120,150,.65)'; c.beginPath(); c.moveTo(X(i / 10), H * 0.13); c.lineTo(X(i / 10), H * 0.80); c.stroke(); if (i % 10 === 0) { c.fillStyle = '#3C4A5A'; c.font = FN(700, H * 0.140); c.fillText(i / 10 + ' s', X(i / 10) + (i ? 0 : W * 0.018), H * 0.895); } }
    const t1 = s.hit ? Math.min(T1, s.tm) : 0; c.strokeStyle = '#1D3E8A'; c.lineWidth = 6; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(0), y0); const N = 900; for (let i = 0; i <= N; i++) { const t = T1 * i / N; if (t > t1) break; c.lineTo(X(t), y0 - H * 0.27 * penTrace(o, t)); } c.stroke(); c.fillStyle = '#C22B2B'; c.beginPath(); c.arc(X(t1), y0 - H * 0.27 * (s.hit ? penTrace(o, t1) : 0), 13, 0, 7); c.fill();
    c.fillStyle = '#5A4A28'; c.font = FN(700, H * 0.135); c.textAlign = 'left'; c.fillText('what the microphone picks up', X(0), H * 0.085); if (s.done) { c.textAlign = 'left'; const L0 = b.bangs.filter(q => q.at <= s.tm); L0.forEach((q, i) => { const nx = L0[i + 1], end = !nx && X(q.at) > W * 0.70; c.textAlign = end ? 'right' : 'left'; c.fillStyle = '#7A2C12'; c.font = FN(700, H * 0.150); c.fillText((q.ids.length > 1 ? 'all together' : q.ids[0]) + ' ' + q.at.toFixed(2) + ' s', X(q.at) + (end ? -18 : 14), H * (i % 2 ? 0.70 : 0.24)); }); }
  }
  function clockAt(g, x, y, w, name, v, d, sub, col) { const K0 = kit(), c = g.ctx, h = 48; K0.card(c, x, y, w, h, { fill: 'rgba(7,17,15,.92)' }); c.save(); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#C9D5EA'; c.font = FN(600, 11.5); c.fillText(name, x + 10, y + 13, w - 16); c.fillStyle = col || '#8FD0FF'; c.font = '600 20px "IBM Plex Mono",monospace'; c.fillText(typeof v === 'string' ? v : v.toFixed(d) + ' s', x + 10, y + 33, w - 16); c.restore(); return { x, y, w, h }; }

  /* ---------- 4 · inside an ear, 1 unit = 8 mm of ear = 4 m of the model ---------- */
  const EL = 4.375, RLY = -0.42, RLZ = -0.10;
  function drawEar(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), k = earLook(S.w, S.f, p.dB), H = HEARER[S.w];
    const sc = G.scene(S, 'ear', K => {
      K.fluid('#4A2024', '#1A0A0C'); const e = A.innerEar(K, EL, 700, {}); let who = ''; const lit = K.lamp('#FFD9B8', 1.3, { at: [1.0, -0.9, 1.2], range: 6 }), l2 = K.lamp('#FFC9A8', 1.3, { at: [3.6, -0.9, 1.2], range: 6 }); void lit; void l2;
      // a rail with every note on it, high at the left, low at the right, like the walkway itself
      K.box([EL, 0.03, 0.016], 'steel', { at: [EL / 2, RLY, RLZ], bevel: 0.003 }); [[20, '20'], [100, '100'], [1000, '1,000'], [10000, '10,000'], [50000, '50,000']].forEach(([f, t]) => { const x = railX(f) * EL; K.box([0.010, 0.05, 0.022], 'brass', { at: [x, RLY, RLZ], bevel: 0 }); A.print(K, 0.56, 0.14, t, { at: [clamp(x, 0.12, EL - 0.02), RLY - 0.11, RLZ - 0.02], rot: [1.1, 0, 0], ink: '#FFE9CF', px: 384 }); }); const rg = K.lathe([[0.022, -0.02], [0.036, -0.02], [0.036, 0.02], [0.022, 0.02]], 'gold', { dir: [1, 0, 0] });
      return s => {
        const q = s.p; if (s.w !== who) { who = s.w; e.hair(i => reed(who, i).up); } const amp = 0.25 + 0.75 * q.dB / 80, hi = 0.105; if (q.dB <= 0) e.wave(() => 0, hi); else e.wave(x => amp * earWave(s.f, who, x, s.turn, s.reach * 1.02), hi); e.drum(s.ta > 1.2 ? amp * Math.sin(TAU * s.turn) : 0); const L0 = earLook(who, s.f, q.dB); e.signal(L0.x, s.sig, s.ta); rg.position.set(railX(s.f) * EL, RLY, RLZ);
      };
    }, { focus: [1.6, 0, 0.1], radius: 3.4, env: 0.42, key: 1.8, rim: 0.4, light: [-0.35, -0.7, 0.9], keyColour: '#FFE4CF', frame: [[-1.98, -0.42, -0.62], [EL + 0.08, 0.3, 0.72]], frameN: [[-0.30, -0.45, -0.75], [EL + 0.12, 0.4, 0.75]], view: { theta: HOME.ear[0], phi: HOME.ear[1] } });
    let cam = null; if (S.inside) { cam = S.camE = S.camE || L.Camera({ theta: Math.PI, phi: 0.2, dist: 0.7, target: [0, 0, 0], fov: 0.95 }); const px = clamp(k.x * EL, 0.42, EL - 0.3); S.ix = S.ix == null ? px : S.ix + (px - S.ix) * 0.08; cam.target = [S.ix + 0.10, 0.12, 0.09]; cam.theta = -2.80; cam.phi = 0.26; cam.dist = 0.62; } else S.ix = null;
    G.draw(g, S, sc, { bg: '#12080A', cam }); const nar = g.w < 640, pl = plate(g, nar ? 'Not a hearing test' : '500 times life size · slowed · people differ: this is not a hearing test'), mk = S.done && !S.quiet, bt = buttons(S, g, [sndBtn(() => tone([[S.f, 0, 1.6]], (p.dB - 20) / 60)), { text: S.inside ? 'Step back' : g.w < 860 ? 'Stand on it' : 'Stand on the walkway', on: !!S.inside, go: () => { S.inside = !S.inside; } }, { text: g.w < 860 ? 'Next ear' : 'Next listener', off: !mk, go: () => { S.w = WHO[(WHO.indexOf(S.w) + 1) % 4]; S.sig = 0; } }, { text: 'Mark it', off: !mk, go: () => markEnd(S) }]);
    if ((mk || S.quiet) && !S.inside) G.handle(g, S, [railX(S.f) * EL, RLY, RLZ], 'tone', { r: 15 }); const muted = SND.on && !playable(S.f), here = S.reach >= Math.min(0.98, k.x);
    if (S.inside) say(g, S, [], { avoid: [pl, bt] }); else say(g, S, [{ at: [railX(S.f) * EL, RLY, RLZ], text: th(S.f) + ' Hz', sub: nar ? null : muted ? 'not played: your speaker cannot make it well' : mk ? 'slide me: which notes light the nerve?' : p.dB + ' dB', side: 'b', r: 18, colour: '#FFE2A3' }, nar ? null : { at: [-1.42, 0, 0.74], text: 'the drum', side: 't' }, nar ? null : { at: [-0.95, 0.12, 0.95], text: 'three small bones', side: 't' }, { at: [0.25, 0.1, 0.16], text: 'entrance', side: 't' }, { at: [EL - 0.1, 0.1, 0.20], text: nar ? 'far end' : 'far end, 17 m in', side: 't' }, S.done && !S.quiet && here ? { at: [k.x * EL, 0.05, 0.12], text: S.sig > 0.5 ? 'this note’s place: a signal' : k.why === 'worn' ? 'the hair bundles here are gone' : 'no signal', side: 't', r: 20, colour: S.sig > 0.5 ? '#9CFFC8' : '#FFB3A0' } : null], { avoid: [pl, bt] });
    const nm = H.name, can = S.w === 'you' ? 'you can' : nm + ' can', cannot = S.w === 'you' ? 'you cannot' : nm + ' cannot', MY = { you: 'your own ear, at 13', old: 'the ear of someone aged 70', drummer: 'the ear of a drummer aged 40', dog: 'the ear of a dog' }[S.w]; K0.header(g, S.quiet ? 'The wave is strong here, and the nerve is dark' : S.ta < 1.2 ? cap(MY) + ', cut open and unrolled: the walkway is still' : !S.done ? (S.reach < k.x ? 'A wave runs along the walkway, looking for its place' : k.nerve ? 'The wave swells, and the hair bundles shake' : 'The wave has reached its place') : S.sig > 0.5 ? 'The nerve lights: ' + can + ' hear ' + th(S.f) + ' Hz' : 'The nerve stays dark: ' + cannot + ' hear ' + th(S.f) + ' Hz at ' + p.dB + ' dB', nar ? MY + ' · ' + p.dB + ' dB' : MY + ' · a tone of ' + th(S.f) + ' Hz at ' + p.dB + ' dB' + (p.dB === 60 ? ', as loud as talking' : '') + ' · 700 hair bundles stand on the walkway');
  }
  const markEnd = S => { const E = S.ends[S.w] = S.ends[S.w] || {}; E[S.f > 1500 ? 'high' : 'low'] = { f: S.f, on: hears(S.w, S.f, S.p.dB) }; };

  /* ---------- 5 · a barn seen by echo ---------- */
  const TRACK = d => { const m = mothAt(d); return [m[0], m[1] - 0.0, m[2]]; };
  function drawEcho(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), f = p.call * 1000, M = mothEcho(f, S.d), Wl = wallEcho(f), tc = Math.max(0, S.tc);
    const sc = G.scene(S, 'barn', K => {
      const b = A.barn(K, mothAt(3)), bat = A.bat(K, {}); bat.scale.setScalar(1.5); K.lamp('#BFD4FF', 5, { at: [-0.2, -0.2, 0.9], range: 4 }); const back = [0, 1].map(() => { const m = new K.T.Mesh(new K.T.SphereGeometry(1, 48, 24), new K.T.ShaderMaterial({ transparent: true, depthWrite: false, side: K.T.DoubleSide, blending: K.T.AdditiveBlending, uniforms: { a: { value: 0 }, c: { value: new K.T.Color('#FFC46B') } }, vertexShader: 'varying vec3 vN, vP; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vP = normalize(mv.xyz); gl_Position = projectionMatrix * mv; }', fragmentShader: 'varying vec3 vN, vP; uniform float a; uniform vec3 c; void main(){ float q = pow(1.0 - abs(dot(vN, vP)), 3.0); gl_FragColor = vec4(c * q * a, 1.0);\n#include <colorspace_fragment>\n}' })); m.renderOrder = 9; K.root.add(m); return m; }), star = K.glow('#FFE9A8', 0.8, { alpha: 0 });
      return s => {
        const q = s.p, fq = q.call * 1000, r = s.tc < 0 ? -1 : BAT.c * s.tc, mp = mothAt(s.d); b.moth.position.set(mp[0], mp[1], mp[2] + 0.02 * Math.sin(s.ta * 1.2)); b.gone = !!(s.res && s.res.caught); b.flap(s.ta); const st = o => { const e = echo(fq, o[0], o[1]); return e.heard ? 0.30 + 0.85 * e.glow : 0; };
        b.call(s.tc < 0 ? -1 : r, 100 / BAT.c, callWave(fq), s.tc < 0 ? 0.32 : 0.32 * Math.exp(-s.tc * 260) + 0.02);
        b.strength(id => id === 'moth' ? st([s.d, { size: BAT.moth }]) * 2.6 : id === 'floor' || id === 'roof' ? st([3.4, { kind: 'wall' }]) * 0.75 : id === 'hay' ? st([8.6, { size: 1.6 }]) : (() => { const T0 = BARN.find(z => z.id === id); return st([Math.hypot(...T0.p), T0]); })());
        const D = Math.hypot(...mp), rb = r - D, w = r - BAT.wall; back[0].visible = mothEcho(fq, s.d).heard && rb > 0 && rb < D * 1.05; back[0].position.copy(b.moth.position); back[0].scale.setScalar(Math.max(0.01, rb)); back[0].material.uniforms.a.value = 0.75; back[1].visible = wallEcho(fq).heard && w > 0 && w < BAT.wall; back[1].position.set(BAT.wall + 6, 0, 0); back[1].scale.setScalar(6 + Math.max(0, w)); back[1].material.uniforms.a.value = 0; back[1].visible = false;
        const u = s.strikeT == null ? 0 : ease(clamp(s.strikeT / 2.2, 0, 1)), T1 = mothAt(Math.min(9.7, q.guess)); bat.position.set(0.75 + (T1[0] - 0.75) * u, -0.42 + (T1[1] + 0.42) * u, 0.30 + (T1[2] - 0.30) * u); bat.rotation.y = 0.05; bat.flap(s.ta * (s.strikeT != null && s.strikeT < 2.3 ? 15 : 2.2)); star.material.opacity = s.res && s.res.caught && s.strikeT < 3.4 ? 0.9 : 0; star.position.set(...mp);
      };
    }, { focus: [4, 0, 0], radius: 5, env: 0.25, key: 0.25, rim: 0.3, light: [-0.4, 0.3, 0.9] });
    G.draw(g, S, sc, { bg: '#010204' }); const nar = g.w < 640, pl = plate(g, nar ? 'Slowed 100 times' : g.w < 860 ? 'Slowed 100 times · moth 6 × too big' : 'Slowed 100 times · moth drawn 6 times too big'), y = K0.HDR + (g.w < 860 ? 38 : 8), w = nar ? 112 : 138, ok = S.done && !S.quiet, mb = M.heard && tc >= M.time, wb = Wl.heard && tc >= Wl.time, c1 = clockAt(g, 10, y, w, 'since the call', tc, 4), c2 = clockAt(g, 10 + w + 6, y, w, 'echo from the moth', mb ? M.time : S.done && !M.heard ? 'none' : '–', 4, null, '#FFD27A'), c3 = nar ? { x: 0, y: 0, w: 0, h: 0 } : clockAt(g, 22 + 2 * w, y, w, 'echo from the wall', wb ? Wl.time : S.done && !Wl.heard ? 'none' : '–', 4, null, '#9CD0FF');
    const bt = buttons(S, g, [sndBtn(null), { text: S.hold ? 'Let time run' : 'Call again', on: !!S.hold, off: !(S.done || S.hold), go: () => { if (S.hold) { S.hold = false; S.quiet = false; } else callNow(S); } }, { text: nar ? 'Strike' : 'Strike at ' + p.guess.toFixed(1) + ' m', off: !ok || !M.heard, go: () => { S.strikeT = 0; S.res = null; } }]);
    const avoid = [pl, bt, c1, c2, c3]; if (S.done && !S.quiet && !nar) { const cw = 322, ch = 128, x = 10, yy = g.h - ch - 48; bendCard(g, x, yy, cw, ch, f); avoid.push({ x, y: yy, w: cw, h: ch }); }
    say(g, S, [S.done && !S.quiet && M.heard && !(S.res && S.res.caught) ? { at: mothAt(S.d), text: 'the moth', side: 'r', r: 24, colour: '#FFE9C2' } : null, S.strikeT == null && !nar ? { at: [0.75, -0.42, 0.24], text: 'our bat', side: 'b', r: 12 } : null], { avoid });
    const R = S.res; K0.header(g, S.quiet ? (S.tc < 0.01 ? 'Time has stopped: the shell of the call is ' + (BAT.c * S.tc).toFixed(1) + ' m out' : 'The moth’s echo has just come back') : R ? (R.caught ? 'Caught! You read the echo right' : R.twice ? 'Overshot, twice too far: the echo had to go there and come back' : R.over > 0 ? 'Overshot by ' + R.over.toFixed(1) + ' m, into the hay' : 'Stopped ' + (-R.over).toFixed(1) + ' m short of the moth') : S.strikeT != null ? 'The bat flies to the distance you worked out' : S.tc < 0 ? 'A black barn at night, seen from where the bat hangs' : !S.done ? 'The call runs out as a shell; what sends an echo back lights up' : { wall: 'Only the walls and the big things came back. The moth is invisible', moth: 'The moth came back; the far wall did not', both: 'The moth and the far wall both came back', none: 'Neither the moth nor the far wall came back' }[answerEcho(f, S.d)], 'a call of ' + th(f) + ' Hz' + (nar ? '' : ', waves ' + waveWord(f) + ' long') + ' · the wall is 10 m away' + (nar ? '' : ' · sound runs 340 m each second'));
  }
  const waveWord = f => { const l = callWave(f); return l >= 0.1 ? (l * 100).toFixed(0) + ' cm' : l >= 0.01 ? (l * 100).toFixed(1) + ' cm' : (l * 1000).toFixed(1) + ' mm'; };
  /* why: crests run past a moth 2 cm across, both at one scale. Long waves close up behind it; short ones are thrown back */
  function bendCard(g, x, y, w, h, f) {
    const K0 = kit(), c = g.ctx, px = 34 / 0.02 * 0.62, lam = callWave(f) * px, cx = x + w * 0.56, cy = y + h * 0.50, R = 0.01 * px, small = lam > 4 * R * 1.05, t = (g.now || 0) * 14; K0.card(c, x, y, w, h, { fill: 'rgba(9,13,23,.93)' }); c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.save(); c.beginPath(); c.rect(x + 1, y + 22, w - 2, h - 44); c.clip(); const st = Math.max(lam, 3.2);
    c.strokeStyle = '#6FB6E8'; c.lineWidth = lam < 8 ? 1.2 : 2.4; for (let q = x - st + (t % st); q < x + w + st; q += st) { const past = q > cx; c.beginPath(); let pen = false; for (let v = y + 22; v <= y + h - 22; v += 3) { const dy = v - cy, sh = !small && past && Math.abs(dy) < R * 1.02 + (q - cx) * 0.06, ins = Math.hypot(q - cx, dy) < R; if (sh || ins) { pen = false; continue; } pen ? c.lineTo(q, v) : c.moveTo(q, v); pen = true; } c.stroke(); }
    if (!small) { c.strokeStyle = '#FFC46B'; for (let r = R + (t % st); r < R + 92; r += st) { c.globalAlpha = Math.max(0, 1 - (r - R) / 92); c.beginPath(); c.arc(cx, cy, r, Math.PI * 0.62, Math.PI * 1.38); c.stroke(); } c.globalAlpha = 1; }
    c.fillStyle = '#FFE9C2'; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.fill(); c.restore(); c.fillStyle = '#E7EDFB'; c.font = FN(700, 12.5); c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText('Why: a moth and the waves, both at one size', x + 10, y + 12, w - 20); c.font = FN(600, 12); c.fillStyle = small ? '#9CD0FF' : '#FFC46B'; c.fillText(small ? 'long waves close up behind the moth: no echo' : 'short waves are thrown back: an echo', x + 10, y + h - 12, w - 20); c.restore();
  }

  /* when a guided step's answer is revealed, what the stage was keeping back may be shown */
  const unquiet = S => { const R = window.__R, now = !!(R && R.wtShown); if (S.quiet && now && S.wtWas === false) S.quiet = false; S.wtWas = now; };
  function drawStage(S, g) { unquiet(S); ({ medium: drawMedium, pitchloud: drawPitch, speed: drawPipe, ear: drawEar, echo: drawEcho })[S.p.setup](S, g); }
  const onLine = (S, e, a, b) => { const at = u => window.GL3.at(S, [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u)); let u = 0.5; for (let n = 0; n < 16; n++) { const q = at(u), r = at(u + 1e-3), dx = (r.x - q.x) * 1e3, dy = (r.y - q.y) * 1e3, d2 = dx * dx + dy * dy; if (!q.ok || !r.ok || d2 < 1e-6) break; u += clamp(((e.x - q.x) * dx + (e.y - q.y) * dy) / d2, -0.3, 0.3); } return u; };
  function onDrag(S, e) {
    const p = S.p, move = e.phase === 'move';
    if (e.id === 'pump') { if (!S.done) return; if (e.phase === 'start') { S.pump = true; S.quiet = false; S.back = false; } if (move) { const d = -(e.dy || 0) / 70, u = clamp(S.lift + d, 0, 1), up = Math.max(0, u - S.lift); S.lift = u; const c = Math.floor(S.n + 1e-6), top = Math.min(9, c + 1); if (S.n < 9) S.n = Math.min(top, S.n + up); } if (e.phase === 'end') { S.pump = false; S.n = Math.min(9, Math.round(S.n)); } }
    if (e.id === 'key' && move) { const u = onLine(S, e, [KBX, KBY, 0.03], [KBX + KBW, KBY, 0.03]), n = NOTES[clamp(Math.floor(u * 11), 0, 10)]; if (n.hz !== S.hz) { S.touched = true; S.quiet = false; setTone(S, n.hz, S.v); } }
    if (e.id === 'vol' && move) { S.vv = clamp((S.vv == null ? S.v : S.vv) + (-(e.dy || 0) + (e.dx || 0)) * 0.006, 0, 1); S.touched = true; S.quiet = false; setTone(S, S.hz, Math.round(S.vv * 50) / 50); } if (e.id === 'vol' && e.phase !== 'move') S.vv = null;
    if ((e.id === 'm0' || e.id === 'm1')) { const i = +e.id[1]; if (move) { let x = clamp(onLine(S, e, [0, RY, RZ], [2, RY, RZ]) * 2, 0.02, 1.98); const h = humps(S.hz).find(q => Math.abs(q - x) < 0.035); if (h != null && S.v > 0.03) x = h; S.m[i] = x; S.quiet = false; } if (e.phase === 'end') { const J = gapJudge(S); if (J.ok) { S.rowsP = S.rowsP.filter(r => r.hz !== S.hz); S.rowsP.push({ hz: S.hz, d: J.d }); S.rowsP.sort((a, b) => a.hz - b.hz); } } }
    if (e.id === 'cart' && move && !S.run) { S.d = Math.round(clamp(onLine(S, e, [0, -0.13, 0.1], [PL, -0.13, 0.1]) * PIPE.L, 5, 951)); S.hit = false; S.tm = 0; }
    if (e.id === 'tone' && move) { S.f = +railF(onLine(S, e, [0, RLY, RLZ], [EL, RLY, RLZ])).toPrecision(2); S.reach = 1; S.quiet = false; } if (e.id === 'tone' && e.phase === 'end') tone([[S.f, 0, 1.4]], (p.dB - 20) / 60);
  }
  /* ============================================================
     GRAPHS, READOUTS, WORDS
     ============================================================ */
  const C = { hang: '#8FD0FF', stand: '#FFB45A', gold: '#FFD27A', green: '#7CF0B0', red: '#FF7A6A' }, WN = { you: 'you, 13', old: 'age 70', drummer: 'drummer', dog: 'dog' };
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'medium') { const Kk = K.plotKey(g, [{ c: C.hang, label: 'hanging on the thread' }, { c: C.stand, label: 'standing on steel' }], 'your readings'), P = g.Plot({ xmin: -0.4, xmax: 3.4, ymin: 0, ymax: 82, pad: { t: Kk.t }, xlabel: 'share of the air left', ylabel: 'sound level (dB)', xticks: [0, 1, 2, 3], xfmt: v => ['100 %', '10 %', '1 %', '0.1 %'][Math.round(v)] || '', yfmt: v => v.toFixed(0), yticks: [0, 20, 40, 60, 80] }).frame(); P.clip(() => { P.hline(30, '#8E9CC0', [4, 4]); if (S.done) MARKS.forEach((m, i) => { [['h', C.hang], ['s', C.stand]].forEach(([k, c]) => { const v = S.marks[k + m]; if (v != null) P.dot(i, v, 6, c); }); }); }); P.tag(3.3, 26, 'the room’s own noise', '#B4C0DC', 'right'); if (!S.done) P.tag(1.5, 55, 'the meter is still covered', '#B4C0DC', 'center'); Kk.draw(P); return; }
    if (p.setup === 'pitchloud') { const P = g.Plot({ xmin: 0, xmax: 800, ymin: 0, ymax: 1.1, pad: { t: 14 }, xlabel: 'note (Hz)', ylabel: 'hump to next hump (m)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1), xticks: [0, 200, 400, 600, 800], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1] }).frame(); P.clip(() => { if (S.rowsP.length > 2) P.line(Array.from({ length: 80 }, (_, i) => { const f = 110 + 690 * i / 79; return [f, TUBE.c / 2 / f]; }), 'rgba(255,210,122,.45)', 1.6, [5, 4]); S.rowsP.forEach(r => P.dot(r.hz, r.d, 5.5, C.gold)); }); if (!S.rowsP.length) P.tag(400, 0.55, S.done ? 'put the two markers under two neighbouring humps' : 'you can measure after the note has changed', '#B4C0DC', 'center'); return; }
    if (p.setup === 'speed') { const Kk = K.plotKey(g, [{ c: SC.iron, label: 'iron' }, { c: SC.water, label: 'water' }, { c: '#DCE8F5', label: 'air' }], 'a dot for every bang'), P = g.Plot({ xmin: 0, xmax: 3.1, ymin: 0, ymax: 1000, pad: { t: Kk.t }, xlabel: 'time after the blow (s)', ylabel: 'distance (m)', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0), yticks: [0, 200, 400, 600, 800, 1000] }).frame(); P.clip(() => S.shots.forEach(r => r.a.forEach(([id, t]) => { P.line([[0, 0], [t, r.d]], g.alpha(SC[id], 0.35), 1.4); P.dot(t, r.d, 5, SC[id]); }))); if (!S.shots.length) P.tag(1.55, 500, 'no bang has been timed yet', '#B4C0DC', 'center'); Kk.draw(P); return; }
    if (p.setup === 'ear') { const lg = f => Math.log10(f), P = g.Plot({ xmin: 1, xmax: 4.75, ymin: -0.6, ymax: 3.6, pad: { t: 14 }, xlabel: 'frequency (Hz)', xticks: [1, 2, 3, 4], xfmt: v => ['10', '100', '1,000', '10,000'][Math.round(v) - 1] || '', yticks: [0, 1, 2, 3], yfmt: v => WN[WHO[3 - Math.round(v)]] || '' }).frame(); P.clip(() => { P.area([[lg(20000), 3.6], [4.75, 3.6]], -0.6, 'rgba(180,140,255,.14)'); WHO.forEach((w, i) => { const E = S.ends[w], y = 3 - i; if (!E) return; if (E.low && E.high) P.line([[lg(E.low.f), y], [lg(E.high.f), y]], C.green, 7); [E.low, E.high].forEach(q => { if (q) P.dot(lg(q.f), y, 5.5, q.on ? C.green : '#FFB3A0'); }); }); }); P.tag(4.52, 3.42, 'ultrasound', '#CDB8FF', 'center'); if (!Object.keys(S.ends).length) P.tag(2.4, 1.5, S.done ? 'slide the tone, then press Mark it at each end' : 'you can search after the wave has arrived', '#B4C0DC', 'center'); return; }
    const Kk = K.plotKey(g, [{ c: C.gold, label: 'from the moth' }, { c: '#9CD0FF', label: 'from the wall' }]), P = g.Plot({ xmin: 0, xmax: 65, ymin: 0, ymax: 110, pad: { t: Kk.t }, xlabel: 'thousandths of a second after the call', ylabel: 'echo (dB)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), yticks: [0, 20, 40, 60, 80, 100] }).frame(), f = p.call * 1000, M = mothEcho(f, S.d), W = wallEcho(f), t = S.tc * 1000; P.clip(() => { if (M.heard && S.tc >= M.time) P.bar(M.time * 1000, M.dB, 0.9, 0, C.gold); if (W.heard && S.tc >= W.time) P.bar(W.time * 1000, W.dB, 0.9, 0, '#9CD0FF'); if (S.tc >= 0) P.vline(Math.min(64.5, t), '#FFFFFF', [3, 3]); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'medium') { const H = S.hist, t1 = Math.max(16, H.length ? H[H.length - 1][0] : 0), P = g.Plot({ xmin: Math.max(0, t1 - 40), xmax: t1, ymin: 0, ymax: 82, pad: { t: 14 }, xlabel: 'time (s)', ylabel: 'microphone (dB)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), yticks: [0, 20, 40, 60, 80] }).frame(); if (S.done && !S.quiet) P.clip(() => P.line(H, C.green, 2.4)); else P.tag((Math.max(0, t1 - 40) + t1) / 2, 45, S.quiet ? 'move something to start the record' : 'covered until the pumping is over', '#B4C0DC', 'center'); return; }
    if (p.setup === 'pitchloud') { const R = LADDER.concat([['this tube', tubeMeter(S.v), 1]]).sort((a, b) => a[1] - b[1]).filter(r => r[0] !== 'harm line'), P = g.Plot({ xmin: -0.6, xmax: R.length - 0.4, ymin: 0, ymax: 125, pad: { t: 14 }, ylabel: 'sound level (dB)', xticks: R.map((_, i) => i), xfmt: v => (R[Math.round(v)] || [''])[0], yfmt: v => v.toFixed(0), yticks: [0, 20, 40, 60, 80, 100, 120] }).frame(); R.forEach((r, i) => { P.clip(() => P.bar(i, r[1], 0.30, 0, r[2] ? C.gold : r[1] > 85 ? C.red : '#5A7FB8')); P.tag(i, r[1] + 5, r[1].toFixed(0), '#E7EDFB', 'center'); }); P.clip(() => P.hline(85, C.red, [6, 4])); P.tag(-0.5, 91, 'hours above this line harm ears', '#FFB3A0', 'left'); return; }
    if (p.setup === 'speed') { const r = S.shots[S.shots.length - 1], P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 4000, pad: { t: 14 }, ylabel: 'distance ÷ time (m/s)', xticks: [0, 1, 2], xfmt: v => ['air', 'water', 'iron'][Math.round(v)] || '', yfmt: v => th(v), yticks: [0, 1000, 2000, 3000, 4000] }).frame(); [['air', 0], ['water', 1], ['iron', 2]].forEach(([id, i]) => { const last = S.shots.slice().reverse().find(q => q.a.some(a => a[0] === id)), a = last && last.a.find(q => q[0] === id); if (!a) { P.tag(i, 160, '?', '#8E9CC0', 'center'); return; } const v = last.d / a[1]; P.clip(() => P.bar(i, v, 0.32, 0, SC[id])); P.tag(i, v + 160, th(v), '#E7EDFB', 'center'); }); void r; return; }
    if (p.setup === 'ear') { const lg = f => Math.log10(f), P = g.Plot({ xmin: 1, xmax: 4.75, ymin: 0, ymax: 100, pad: { t: 14 }, xlabel: 'frequency (Hz)', ylabel: 'quietest it can hear (dB)', xticks: [1, 2, 3, 4], xfmt: v => ['10', '100', '1,000', '10,000'][Math.round(v) - 1] || '', yfmt: v => v.toFixed(0), yticks: [0, 20, 40, 60, 80, 100] }).frame(); if (S.done && !S.quiet) { P.clip(() => { P.line(Array.from({ length: 130 }, (_, i) => { const f = Math.pow(10, 1.05 + 3.68 * i / 129); return [lg(f), Math.min(140, Math.max(-5, threshold(S.w, f)))]; }), C.green, 2.4); P.hline(p.dB, C.gold, [5, 4]); P.dot(lg(S.f), p.dB, 6, S.sig > 0.5 ? C.green : '#FFB3A0'); }); P.tag(1.1, p.dB + 5, 'this tone', C.gold, 'left'); } else P.tag(2.9, 50, 'shown when the wave has arrived', '#B4C0DC', 'center'); return; }
    const P = g.Plot({ xmin: 0, xmax: 120, ymin: 0, ymax: 12, pad: { t: 14 }, xlabel: 'pitch of the call (thousand Hz)', ylabel: 'farthest echo (m)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), xticks: [0, 20, 40, 60, 80, 100, 120], yticks: [0, 2, 4, 6, 8, 10, 12] }).frame(); if (!S.done || S.quiet) { P.tag(60, 6, 'shown when the echoes are back', '#B4C0DC', 'center'); return; } P.clip(() => { P.line(REACH(), C.gold, 2.4); P.vline(p.call, '#FFFFFF', [3, 3]); P.dot(p.call, S.d, 5.5, mothEcho(p.call * 1000, S.d).heard ? C.gold : '#FF9C95'); }); P.tag(118, 11.2, 'how far off a moth can be found', C.gold, 'right');
  }
  let reach = null; const REACH = () => { if (!reach) { reach = []; for (let k = 2; k <= 120; k += 2) { let a = 0.1, b = 40; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (mothEcho(k * 1000, m).heard) a = m; else b = m; } reach.push([k, a < 0.12 ? 0 : a]); } } return reach; };

  function readouts(S) {
    const p = S.p;
    if (p.setup === 'medium') { const J = S.J || jar(1, false), a = S.air == null ? 1 : S.air, o = S.done && !S.quiet; return [{ label: 'Air left in the jar', value: pct(a), unit: '%', hint: 'the pump stops at ' + pct(p.air) + ' %' }, { label: 'Grains in the jar', value: th(jar(a, false).grains) }, { label: 'Microphone', value: S.done ? J.meter.toFixed(0) : '–', unit: 'dB', flag: 'accent', hint: S.done ? (J.clock > 30 ? 'the clock' : 'only the room') : 'covered' }, { label: 'By way of the air', value: o ? (J.byAir > 0 ? J.byAir.toFixed(0) : '0') : '–', unit: 'dB' }, { label: 'By way of the steel', value: o ? (J.byBase ? J.byBase.toFixed(0) : 'no path') : '–', unit: o && J.byBase ? 'dB' : '', hint: S.rest === 'stand' ? 'the clock stands on the base' : 'the clock hangs on a thread' }]; }
    if (p.setup === 'pitchloud') { const J = gapJudge(S); return [{ label: 'Note', value: String(S.hz), unit: 'Hz', hint: S.touched ? 'vibrations each second' : 'the first note was ' + p.note + ' Hz' }, { label: 'Volume', value: String(Math.round(S.v * 100)), unit: '%', hint: S.done ? '' : p.chg === 'vol' ? 'goes from ' + p.vol + ' to ' + p.vol2 + ' %' : 'stays at ' + p.vol + ' %' }, { label: 'Sound level', value: S.done ? tubeMeter(S.v).toFixed(0) : '–', unit: 'dB', hint: '1 m from the tube' }, { label: 'Hump to next hump', value: S.done && J.ok ? J.d.toFixed(2) : '–', unit: 'm', flag: 'accent', hint: S.done && !J.ok ? J.why : '' }, { label: 'Note × distance', value: S.done && J.ok && !S.quiet ? (noteOf(S.hz).f * J.d).toFixed(0) : '–', unit: 'm/s', hint: S.done && J.ok && !S.quiet ? 'the same for every note' : '' }]; }
    if (p.setup === 'speed') { const B = blow(at4(S), S.tm), r = S.shots.find(q => Math.abs(q.d - S.d) < 3 && q.fill === p.fill && q.temp === p.temp), n = S.done && !S.run && r && S.hit; return [{ label: 'Time since the blow', value: S.tm.toFixed(2), unit: 's', hint: p.rate === 5 ? 'slowed 5 times' : 'real time' }, { label: 'Listening post', value: S.d.toFixed(0), unit: 'm away', hint: 'air at ' + p.temp + ' °C, pipe full of ' + p.fill }, { label: 'First bang', value: S.hit && B.sounds[0].here ? B.sounds[0].at.toFixed(2) : '–', unit: 's' }, { label: 'Last bang', value: n ? B.last.toFixed(2) : '–', unit: 's' }, { label: 'Bangs on the paper', value: n ? String(B.bangs.length) : '–', flag: 'accent', hint: n && B.bangs.length > 1 ? (B.last - B.sounds[0].at).toFixed(2) + ' s from first to last' : '' }]; }
    if (p.setup === 'ear') { const k = earLook(S.w, S.f, p.dB), o = S.done && !S.quiet, E = S.ends[S.w] || {}; return [{ label: 'Tone', value: th(S.f), unit: 'Hz' }, { label: 'Loudness', value: String(p.dB), unit: 'dB' }, { label: 'Its place on the walkway', value: o ? k.metres.toFixed(1) : '–', unit: 'm in', hint: o ? 'of 17.5 m' : '' }, { label: 'Nerve', value: o ? (S.sig > 0.5 ? 'signal' : 'dark') : '–', flag: 'accent', hint: o ? ({ heard: '', worn: 'hair bundles are missing here', high: 'too high for this ear', low: 'too low for this ear', quiet: 'too quiet' })[k.why] : '' }, { label: 'Marked for ' + WN[S.w], value: (E.low ? th(E.low.f) : '?') + ' to ' + (E.high ? th(E.high.f) : '?'), unit: 'Hz' }]; }
    const f = p.call * 1000, M = mothEcho(f, S.d), W = wallEcho(f), o = S.done || S.hold; return [{ label: 'Wavelength of the call', value: waveWord(f), hint: 'moth ' + S.d.toFixed(1) + ' m away, wall 10 m' }, { label: 'Moth’s echo after', value: M.heard && S.tc >= M.time ? M.time.toFixed(4) : S.done ? 'no echo' : '–', unit: M.heard && S.tc >= M.time ? 's' : '', flag: 'accent' }, { label: 'Wall’s echo after', value: W.heard && S.tc >= W.time ? W.time.toFixed(4) : S.done && !S.hold ? 'no echo' : '–', unit: W.heard && S.tc >= W.time ? 's' : '' }, { label: 'You strike at', value: p.guess.toFixed(1), unit: 'm', hint: S.res ? (S.res.caught ? 'caught' : S.res.over > 0 ? 'too far' : 'too short') : 'work it out from the echo' }, { label: 'Strikes', value: S.tried.filter(q => q.ok).length + ' of ' + S.tried.length, hint: o ? 'caught' : '' }];
  }
  function equation(S) {
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'medium') return 'each tenth part of the air left' + eq + '20 dB less';
    if (p.setup === 'pitchloud') return E.v('v') + eq + E.v('f') + ' × 2 × (hump to hump)' + eq + E.n('257', 'm/s') + ' &nbsp; in the tube’s gas';
    if (p.setup === 'speed') { const D = S.d == null ? p.dist : S.d; return 'gap' + eq + E.frac(D.toFixed(0) + ' m', airSpeed(p.temp).toFixed(0) + ' m/s') + ' − ' + E.frac(D.toFixed(0) + ' m', '3,600 m/s'); }
    if (p.setup === 'ear') return 'one wave' + eq + E.frac('340 m/s', th(S.f || p.f) + ' Hz') + eq + E.n((340 / (S.f || p.f)).toPrecision(2) * 1, 'm') + ' &nbsp; long in air';
    return 'distance' + eq + '340 m/s × time of the echo ÷ 2';
  }
  const EQ_NOTE = { medium: 'Decibels count in steps: 20 dB less means a hundredth of the sound energy each second.', pitchloud: 'The humps stand half a wavelength apart, so the distance is doubled.', speed: 'The gap grows with the distance. Within about 19 m the two bangs melt into one.', ear: 'High notes are short waves; low notes are long ones.', echo: 'The sound goes there and comes back, so the time covers the distance twice.' };
  const PLAIN = { medium: 'sound needs a material to carry it: a gas, a liquid or a solid', pitchloud: 'pitch = how often it vibrates. Loudness = how far it vibrates.', speed: 'sound runs fastest in stiff solids, slower in liquids, slowest in gases', ear: 'each note shakes its own place in the ear; where the hair bundles are gone, that note is lost', echo: 'distance = speed of sound × time of the echo ÷ 2' };

  const who = S => HEARER[S.p.who].name, chgT = S => after(S.p);
  const PREDICT = {
    medium: { ask: S => 'The clock ' + (S.p.rest === 'hang' ? 'hangs on a thread' : 'stands on the steel base') + '. The pump leaves ' + pct(S.p.air) + ' % of the air in the jar, and the hammer keeps beating. What will the microphone outside pick up from the clock?', options: [{ v: 'same', label: 'As much as before' }, { v: 'less', label: 'Something, but quieter' }, { v: 'none', label: 'Nothing it can detect' }], answer: S => answerMedium(S.p.air, S.p.rest === 'stand'), done: S => S.done, about: S => S.p.air + S.p.rest, now: 'Watch the hammer, the grains and the pump.',
      why: S => { const a = answerMedium(S.p.air, S.p.rest === 'stand'); return a === 'same' ? 'Nothing was taken away, so the grains still pass every push to the glass.' : a === 'none' ? 'Sound needs neighbours to push. With almost no grains left, nothing carries it to the glass. Now lower the clock on to the steel.' : S.p.rest === 'stand' && S.p.air < 0.05 ? 'The steel carries it, even with hardly any air. Now lift the clock.' : 'There are fewer grains to pass the push on, so less of it gets out. Now pump on.'; } },
    pitchloud: { ask: S => { const p = S.p; return 'The flames show a note of ' + p.note + ' Hz. Now the loudspeaker plays ' + (p.chg === 'note' ? (p.to === p.note ? 'the same note again' : p.to + ' Hz') + ', just as loud' : 'the same note, and the volume goes from ' + p.vol + ' to ' + p.vol2 + ' %') + '. What will the humps in the fire do?'; }, options: S => { const o = [{ v: 'close', label: 'Crowd together' }, { v: 'wide', label: 'Spread out' }, { v: 'tall', label: 'Grow taller' }, { v: 'low', label: 'Sink lower' }], a = answerPitch(chgT(S)); return a === 'same' ? o.concat([{ v: 'same', label: 'Stay as they are' }]) : S.p.chg === 'vol' ? o.concat([{ v: 'flat', label: 'Disappear' }]) : o; }, answer: S => answerPitch(chgT(S)), done: S => S.done, about: S => S.p.chg + (S.p.chg === 'note' ? S.p.note + '>' + S.p.to : S.p.vol + '>' + S.p.vol2), now: 'Watch the flames.',
      why: S => ({ close: 'A higher note vibrates more often, so its waves are shorter and more of them fit in the tube. Now measure the humps.', wide: 'A lower note has longer waves, so fewer of them fit in the tube. Now measure the humps.', tall: 'Louder means the gas swings farther each time. The note, and so the spacing, stays the same.', low: 'Quieter means the gas swings less far. The note, and so the spacing, stays the same.', flat: 'No vibration, no humps: every flame gets the same gas.', same: 'The same note at the same volume makes the same waves.' })[answerPitch(chgT(S))] },
    speed: { ask: S => 'The hammer strikes the iron pipe once. The pipe is full of ' + S.p.fill + '. How many bangs will the microphone ' + S.p.dist.toFixed(0) + ' m away record?', options: [{ v: 'one', label: 'One' }, { v: 'two', label: 'Two' }, { v: 'three', label: 'Three' }], answer: S => answerPipe({ dist: S.p.dist, fill: S.p.fill, temp: S.p.temp }), done: S => S.done, about: S => S.p.dist + S.p.fill, now: 'Watch the pen on the big sheet of paper.',
      why: S => ({ one: 'So near the hammer the sounds arrive so close together that they make one bang.', two: S.p.fill === 'air' ? 'The iron carries the bang about ten times as fast as the air, so it arrives twice.' : 'The iron’s bang and the water’s are too close to tell apart. The air’s comes later.', three: 'The iron’s bang comes first, then the water’s, and the air’s comes last.' })[answerPipe({ dist: S.p.dist, fill: S.p.fill, temp: S.p.temp })] },
    ear: { ask: S => 'A tone of ' + th(S.p.f) + ' Hz at ' + S.p.dB + ' dB' + (S.p.dB === 60 ? ', as loud as talking,' : '') + ' enters the ear of ' + who(S) + '. What will this listener notice?', options: [{ v: 'low', label: 'A low hum' }, { v: 'mid', label: 'A note like singing' }, { v: 'high', label: 'A high whistle' }, { v: 'none', label: 'Nothing' }], answer: S => answerEar(S.p.who, S.p.f, S.p.dB), done: S => S.done, about: S => S.p.who + S.p.f + S.p.dB, now: 'Watch where the wave swells, and whether the nerve lights.',
      why: S => { const k = earLook(S.p.who, S.p.f, S.p.dB); return ({ heard: 'This note has its own place on the walkway, and the hair bundles there are healthy.', worn: 'This note shakes one place on the walkway, and the hair bundles there are worn away.', high: 'Even the stiffest part, by the entrance, was never tuned so high.', low: 'It vibrates too slowly to shake any part of this ear enough.', quiet: 'The place shakes, but too little to start a signal.' })[k.why]; } },
    echo: { ask: S => 'A moth flies ' + S.p.moth.toFixed(1).replace('.0', '') + ' m away; the barn wall is 10 m away. The bat calls at ' + th(S.p.call * 1000) + ' Hz, with waves ' + waveWord(S.p.call * 1000) + ' long. Which echoes can it use?', options: [{ v: 'wall', label: 'Only the wall’s' }, { v: 'moth', label: 'Only the moth’s' }, { v: 'both', label: 'Both' }, { v: 'none', label: 'Neither' }], answer: S => answerEcho(S.p.call * 1000, S.p.moth), done: S => S.done, about: S => S.p.call + '|' + S.p.moth, now: 'Watch what lights up as the call passes.',
      why: S => ({ wall: 'Waves much longer than the moth close up behind it. Only big things send them back.', both: 'These waves are shorter than the moth, and they still reach the wall and return. Now work out how far away the moth is.', moth: 'The moth is near. The air soaks up such a high call before it can get to the wall and back.', none: 'The air soaks up such a high call long before it can get there and back.' })[answerEcho(S.p.call * 1000, S.p.moth)] }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = k => S => S.p.setup === k, noteOpts = NOTES.map(n => ({ value: n.hz, label: n.hz + ' Hz' }));
  L.register({
    id: 'g8d-sound', grade: 8, unit: '8D', topics: ['D4'], subject: 'physics', chapter: 'Waves and Information',
    name: 'The Sound Lab', exams: ['NGSS MS-PS4-1', 'NGSS MS-PS4-2', 'CAST'], weight: 'Core model', is3D: true, autoplay: true, bloom: false,
    stageHint: S => ({ medium: S.done ? 'Pump with the gold ring · lower the clock' : 'The pump works by itself first', pitchloud: S.done ? 'Slide the gold rings: note, volume, markers' : 'Watch the humps in the fire', speed: S.done ? 'Roll the cart by its ring, then strike again' : 'One blow, and a pen that listens', ear: S.done ? 'Slide the tone along the rail' : 'Watch the wave run along the walkway', echo: 'Drag to turn the bat’s head' })[S.p.setup],
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    lede: 'Pump the air away and hear a ringing clock fall silent. Draw a note in <b>a hundred flames</b>. Strike an iron pipe once and hear it twice. Walk about inside an ear. Then hang in a black barn and <b>see with your voice</b>, as a bat does. Every sound has a picture: the lab works with the speaker off.',
    params: preset({}),
    presets: [
      { name: 'No air, but standing on steel', params: preset({ rest: 'stand', at: 'start' }) }, { name: 'A tenth of the air', params: preset({ air: 0.1, at: 'start' }) },
      { name: 'Same note, much louder', params: preset({ setup: 'pitchloud', chg: 'vol', vol2: 90, at: 'start' }) }, { name: 'Down to a low note', params: preset({ setup: 'pitchloud', to: 129, at: 'start' }) },
      { name: 'Water in the pipe', params: preset({ setup: 'speed', fill: 'water', at: 'start' }) }, { name: 'Stand only 10 m away', params: preset({ setup: 'speed', dist: 10, at: 'start' }) },
      { name: 'A dog whistle, in a dog’s ear', params: preset({ setup: 'ear', who: 'dog', f: 23000, at: 'start' }) }, { name: 'The drummer’s lost notes', params: preset({ setup: 'ear', who: 'drummer', f: 5000, dB: 30, at: 'start' }) },
      { name: 'A real bat’s call', params: preset({ setup: 'echo', call: 40, at: 'start' }) }, { name: 'Too high to reach the wall', params: preset({ setup: 'echo', call: 120, at: 'start' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The jar', when: is('medium'), items: [{ key: 'air', type: 'select', label: 'Air the pump leaves', restructure: true, options: [{ value: 1, label: '100 %' }, { value: 0.1, label: '10 %' }, { value: 0.01, label: '1 %' }, { value: 0.001, label: '0.1 %' }] }, { key: 'rest', type: 'select', label: 'The clock', restructure: true, options: [{ value: 'hang', label: 'Hangs on a thread' }, { value: 'stand', label: 'Stands on the steel' }] }] },
      { group: 'The loudspeaker', when: is('pitchloud'), items: [{ key: 'chg', type: 'select', label: 'What changes', restructure: true, rebuild: true, options: [{ value: 'note', label: 'The note' }, { value: 'vol', label: 'The volume' }] }, { key: 'note', type: 'select', label: 'First note', restructure: true, options: noteOpts }, { key: 'to', type: 'select', label: 'Next note', restructure: true, options: noteOpts, when: S => S.p.chg === 'note' }, { key: 'vol', label: 'Volume', min: 10, max: 100, step: 5, unit: '%', fmt: v => v.toFixed(0), restructure: true }, { key: 'vol2', label: 'Next volume', min: 0, max: 100, step: 5, unit: '%', fmt: v => v.toFixed(0), restructure: true, when: S => S.p.chg === 'vol' }] },
      { group: 'The pipe', when: is('speed'), items: [{ key: 'dist', label: 'Listening post', min: 5, max: 951, step: 1, unit: 'm', fmt: v => v.toFixed(0), restructure: true }, { key: 'fill', type: 'select', label: 'Pipe full of', restructure: true, options: [{ value: 'air', label: 'Air' }, { value: 'water', label: 'Water' }] }, { key: 'temp', label: 'Temperature of the air', min: 1, max: 40, step: 1, unit: '°C', fmt: v => v.toFixed(0), restructure: true }, { key: 'rate', type: 'select', label: 'Show it', restructure: true, options: [{ value: 1, label: 'In real time' }, { value: 5, label: 'Slowed 5 times' }] }] },
      { group: 'The listener', when: is('ear'), items: [{ key: 'who', type: 'select', label: 'Whose ear?', restructure: true, options: [{ value: 'you', label: 'You, age 13' }, { value: 'old', label: 'Someone aged 70' }, { value: 'drummer', label: 'A drummer aged 40' }, { value: 'dog', label: 'A dog' }] }] },
      { group: 'The tone', when: is('ear'), items: [{ key: 'f', type: 'select', label: 'Frequency', restructure: true, options: [10, 34, 100, 440, 1000, 2000, 5000, 8000, 12000, 16000, 23000, 40000].map(v => ({ value: v, label: th(v) + ' Hz' })) }, { key: 'dB', label: 'Loudness', min: 0, max: 80, step: 5, unit: 'dB', fmt: v => v.toFixed(0), restructure: true }] },
      { group: 'The call', when: is('echo'), items: [{ key: 'call', label: 'Pitch of the call', min: 2, max: 120, step: 2, unit: 'thousand Hz', fmt: v => v.toFixed(0), restructure: true }, { key: 'moth', label: 'Moth is at', min: 1, max: 9, step: 0.2, unit: 'm', fmt: v => v.toFixed(1), restructure: true }] },
      { group: 'The strike', when: is('echo'), items: [{ key: 'guess', label: 'Strike at', min: 0.5, max: 19, step: 0.1, unit: 'm', fmt: v => v.toFixed(1), onChange: S => { S.strikeT = null; S.res = null; } }] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type !== 'pointerdown') return; const b = (S._btn || []).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (b) { S._btn = []; b.go(); return; } if (window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ medium: 'Less air, less sound: your readings', pitchloud: 'The note and the distance between humps', speed: 'Every bang: how far, how soon', ear: 'What each listener can hear: your marks', echo: 'When the echoes come back' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ medium: 'The microphone, from moment to moment', pitchloud: 'How loud is loud?', speed: 'Speed of sound: distance ÷ time', ear: 'The quietest sound this ear can use', echo: 'Which call finds a moth?' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS4-2 · CAST pattern: reading a pattern in data', q: 'The meter reads 75 dB. Each time the pump leaves only a tenth of the air, the reading falls by 20 dB. What does it read when a hundredth of the air is left?', params: preset({ air: 0.01, at: 'start' }), predict: { label: 'sound level', unit: 'dB', tol: 0.02 }, measure: S => jar(S.p.air, false).clock, working: 'A hundredth is a tenth of a tenth: 75 − 20 − 20 = <b>35 dB</b>.' },
      { source: 'NGSS MS-PS4-1 · CAST pattern: comparing energy', q: 'On the decibel scale, 10 dB more means 10 times the sound energy each second. Talking is 60 dB, a busy road 80 dB. How many times the energy does the road bring?', params: preset({ setup: 'pitchloud', at: 'start' }), predict: { label: 'times the energy', unit: '', tol: 0.02 }, measure: () => energyTimes(20), working: '80 − 60 = 20 dB, which is two steps of 10: 10 × 10 = <b>100 times</b>.' },
      { source: 'NGSS MS-PS4-2 · CAST pattern: speed, distance and time', q: 'An iron pipe is 951 m long. Its iron carries sound at 3,600 m/s; the air carries it at 340 m/s. How many seconds pass between the two bangs?', params: preset({ setup: 'speed', at: 'start' }), predict: { label: 'time between them', unit: 's', tol: 0.03 }, measure: S => blow({ dist: S.p.dist, fill: 'air', temp: S.p.temp }, 0).gap, working: 'Air: 951 ÷ 340 = 2.80 s. Iron: 951 ÷ 3,600 = 0.26 s. Between them: 2.80 − 0.26 = <b>2.5 s</b>. That is what Biot measured in 1808.' },
      { source: 'NGSS MS-PS4-1 · CAST pattern: frequency and wavelength', q: 'A very low note has a frequency of 34 Hz. Sound travels 340 m each second in air. How long is one wave of this note?', params: preset({ setup: 'ear', who: 'you', f: 34, at: 'start' }), predict: { label: 'wavelength', unit: 'm', tol: 0.02 }, measure: S => BAT.c / S.p.f, working: '340 ÷ 34 = <b>10 m</b>. One wave is about as long as a bus, and it shakes the far end of the walkway.' },
      { source: 'NGSS MS-PS4-2 · CAST pattern: using an echo', q: 'A bat calls, and the echo from a moth comes back after 0.020 s. Sound travels 340 m each second in air. How far away is the moth?', params: preset({ setup: 'echo', call: 40, moth: 3.4, tc: 20.2, at: 'moment' }), predict: { label: 'distance', unit: 'm', tol: 0.03 }, measure: S => mothEcho(40000, S.p.moth).time * BAT.c / 2, working: '340 × 0.020 = 6.8 m, there and back. Half of that is <b>3.4 m</b>.' }
    ],
    walkthrough: [
      { title: 'Another way out', live: true, ask: 'The clock hangs on a thread, so only air touches it. Press Lower the clock, so that it stands on the steel. Watch the steel and the meter: what new way out has the sound?', reveal: '<b>Through the steel: the meter shows 50 dB.</b> The steel carries the vibration out, with hardly any air in the jar. Sound needs a material, but it does not have to be air.', params: preset({ at: 'moment' }) },
      { title: 'Louder, not higher', live: true, ask: 'Two markers stand under two humps, 0.50 m apart. Slide the volume ring up. Will your markers still stand under the humps?', reveal: '<b>Yes.</b> The humps are taller now, in the same places. Loudness is how far the gas swings. Pitch is how often.', params: preset({ setup: 'pitchloud', at: 'moment' }) },
      { title: 'One second later', ask: 'One second has passed since the blow. One bang is on the paper already. Where is the other one now?', reveal: '<b>340 m along the road, in the air.</b> It needs almost 2 more seconds. The first came through the iron in about a quarter of a second.', params: preset({ setup: 'speed', at: 'moment' }) },
      { title: 'A strong wave, a dark nerve', ask: 'This is the ear of a drummer who never wore ear protection. The wave is strong right here, but the nerve stays dark. What is missing?', reveal: '<b>The hair bundles.</b> Years of loud drums wore them away, and they do not grow back. Ear protection would have kept them.', params: preset({ setup: 'ear', who: 'drummer', f: 5000, dB: 30, at: 'moment' }) },
      { title: 'There and back', ask: 'The shell of the call has gone 1.7 m in 5 thousandths of a second. The moth is at 3.4 m. After how many thousandths will its echo be back?', reveal: '<b>20.</b> 10 to get there and 10 to come back. Forget the way back, and you think the moth is twice as far.', params: preset({ setup: 'echo', call: 40, moth: 3.4, tc: 5, at: 'moment' }) }
    ],
    quiz: [
      { q: 'Two astronauts stand on the Moon, where there is no air. How could one of them hear the other’s voice?', options: ['By shouting much louder', 'By touching helmets', 'By standing closer together', 'By speaking in a higher voice'], answer: 1, why: 'With no air between them no sound crosses, however loud. Two touching helmets are a solid path.' },
      { q: 'A singer goes from a quiet low note to a loud high one. What has changed in the air?', options: ['It vibrates farther, just as often', 'It carries the sound faster', 'Only its temperature', 'It vibrates farther and more often'], answer: 3, why: 'Loud means larger vibrations. High means more of them each second. The speed of sound stays the same.' },
      { q: 'Sound usually travels fastest through…', options: ['solids such as iron', 'gases, because the particles have room to move', 'empty space, because nothing is in the way', 'any material: it is the same for all'], answer: 0, why: 'In a stiff solid each particle passes the push on at once. In empty space there is nothing to pass it on.' },
      { q: 'Ultrasound is sound that…', options: ['is too loud to be safe', 'travels faster than other sound', 'vibrates too fast for people to hear', 'can travel through empty space'], answer: 2, why: 'People hear up to about 20,000 vibrations a second. Ultrasound is ordinary sound above that.' },
      { q: 'Doctors look at a baby before birth with ultrasound, not with a low sound, because ultrasound…', options: ['is louder than any low sound', 'has waves short enough to show small parts', 'travels much faster in the body', 'makes the baby glow'], answer: 1, why: 'Small things send back only waves that are not much longer than themselves. The scanner turns the echoes into a picture.' }
    ],
    notes: '<b>Where this shows up.</b><ul><li><b>1808, Paris.</b> Jean-Baptiste Biot struck a line of new iron water pipes, 951 m long, and heard two sounds 2.5 s apart.</li><li><b>Flame tubes.</b> Heinrich Rubens built the first tube of flames in 1905. It is a teacher’s demonstration, never one for home.</li><li><b>Your ears.</b> The snail of the inner ear is called the cochlea. Lost hair bundles do not grow back: hours above 85 dB wear them away. Turn it down, or wear ear protection.</li><li><b>Ultrasound</b> finds cracks in rails, fish under boats, and shows a baby before birth.</li></ul>' +
      '<b>What the lab leaves out.</b> Real sound is off until you turn it on, and only notes from 150 to 4,000 Hz are played, quietly. A pump never takes all the air, and the glass rings a little too. The path through the steel, the room and the wall are estimates. Water in a real pipe carries sound rather slower than open water. The walkway is drawn wider than it is, and 700 hair bundles stand for about 15,000. Real ears differ from person to person. Echoes that bounce twice are left out, and our bat hears a wider range of notes than any one real bat.' +
      '<div class="pyq"><em>Misconception to catch</em> “A louder sound is a higher sound.” The markers do not move when you turn the volume up. And “sound travels best through empty space, because nothing is in its way”: with nothing there, nothing carries it.</div>'
  });

  L.models = L.models || {};
  L.models['g8d-sound'] = Object.assign({}, MODEL0, { BASE: () => preset({}), SETUPS });
})(window.InsightLab);
