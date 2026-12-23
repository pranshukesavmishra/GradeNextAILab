/* ============================================================
   WHERE THE ENERGY GOES — the physics alone. SI units: m, kg, s, N, J, °C.
   Every run returns { rows, dt, E0, … }; rows[i].t = i·dt, except that the last row is the exact end of the run.
   In every row the named stores add up to E0 (see `stores` in each function). "estimate" marks a number with no published source.
   ============================================================ */
const G0 = 9.81;
function rowAt(run, t) {
  const R = run.rows, n = R.length - 1, u = Math.max(0, Math.min(n, t / run.dt)), i = Math.min(Math.floor(u), Math.max(0, n - 1)), a = R[i], b = R[Math.min(n, i + 1)];
  const f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0, o = {};
  for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * f : a[k];
  return o;
}
const rowsOf = (tEnd, dt, f) => { const rows = []; for (let i = 0; i * dt < tEnd - 1e-9; i++) rows.push(f(i * dt)); rows.push(f(tEnd)); return rows; };
const HEAT = { water: 4186, tin: 227, steel: 490, iron: 460, air: 1005 };   // J/(kg·K)
const TQ = 0.90;                                                    // share of the work of bending metal that turns up as warmth (Taylor & Quinney 1934); the rest stays locked in the bent metal

/* ---------- a thing pressed in until it stops, then pushed back: used by the first four set-ups ---------- */
/* f1, f2 = the push at a squeeze x (N), from the soft part and from the hard stop; r1, r2 = the share each gives back; dent = share of the squeeze that stays */
function squash({ m, v, f1, f2 = () => 0, r1, r2 = 0, dent, h }) {
  const X = [0], V = [v], A = [0], B = [0], N = 20000; let x = 0, u = v, a = 0, b = 0, p = f1(0), q = f2(0), tm = 0, Fmax = 0;
  for (let i = 1; i < N; i++) {                                     // velocity Verlet; the work of each push is added up along the way
    const x2 = x + u * h - (p + q) / m * h * h / 2, p2 = f1(x2), q2 = f2(x2), u2 = u - (p + q + p2 + q2) / m * h / 2, f = u2 > 0 ? 1 : u / (u - u2), dx = x2 - x;
    if (f < 1) { const xe = x + u * f * h / 2, pe = f1(xe), qe = f2(xe); a += (p + pe) / 2 * (xe - x); b += (q + qe) / 2 * (xe - x); x = xe; tm = (i - 1 + f) * h; Fmax = Math.max(Fmax, pe + qe); X.push(x); V.push(0); A.push(a); B.push(b); break; }
    a += (p + p2) / 2 * dx; b += (q + q2) / 2 * dx; x = x2; u = u2; p = p2; q = q2; X.push(x); V.push(u); A.push(a); B.push(b);
  }
  const S = r1 * a + r2 * b, d = Math.max(1e-6, x * (1 - dent)), w = Math.sqrt(2 * S / m) / d, tb = S > 0 ? Math.PI / 2 / w : 0, n = X.length - 1, xm = x, W = a + b;
  const at = t => {
    if (t < tm) { const j = Math.min(n - 1, Math.floor(t / h)), g = Math.min(1, (t - j * h) / Math.min(h, tm - j * h)), l = K => K[j] + (K[j + 1] - K[j]) * g, xx = l(X), vv = l(V); return { x: xx, v: vv, F: f1(xx) + f2(xx), KE: m * vv * vv / 2, spring: r1 * l(A) + r2 * l(B), gone: (1 - r1) * l(A) + (1 - r2) * l(B) }; }
    const s = Math.min(1, tb ? (t - tm) / tb : 1) * Math.PI / 2, e = d * Math.cos(s); return { x: xm - d + e, v: -d * w * Math.sin(s) * (S > 0 ? 1 : 0), F: S > 0 ? 2 * S / (d * d) * e : 0, KE: S * Math.sin(s) ** 2, spring: S * Math.cos(s) ** 2, gone: W - S };
  };
  return { at, tm, tEnd: tm + tb, xm, Fmax, W, S, vBack: Math.sqrt(2 * S / m), left: xm - d };
}

/* ---------- 1 · two carts meet: stores KE + warm + bent + sound ---------- */
const NOSE = { c: 7.5e5, len: 0.045 };                               // N/m² for a 5 g tin cone (estimate): the push grows with the square of the squash
function converted({ v1 = 2, v2 = 2, m1 = 1, m2 = 1, nose = 0.005 }) {
  // t = 0 when the noses touch; before that the carts coast. x1, x2 = how far each has moved since (cart 2 comes from the right, so x2 is negative)
  const M = m1 + m2, mu = m1 * m2 / M, V = (m1 * v1 - m2 * v2) / M, c = NOSE.c * nose / 0.005, E0 = (m1 * v1 * v1 + m2 * v2 * v2) / 2, keep = M * V * V / 2, all = v1 + v2;
  if (!(all > 0)) return { rows: [{ t: 0, x1: 0, x2: 0, v1: 0, v2: 0, crush: 0, F: 0, KE: 0, warm: 0, bent: 0, sound: 0 }], dt: 1, E0: 0, keep: 0, gone: 0, dT: 0, crush: 0, V: 0, tEnd: 0 };
  const Q = squash({ m: mu, v: all, f1: X => c * X * X / 4, r1: 0, dent: 1, h: 4e-5 }), dt = Q.tEnd / 200;   // X = the two squashes together
  const rows = rowsOf(Q.tEnd, dt, t => { const q = Q.at(t), xc = V * t; return { t, x1: xc + m2 / M * q.x, x2: xc - m1 / M * q.x, v1: V + m2 / M * q.v, v2: V - m1 / M * q.v, crush: q.x / 2, F: q.F, KE: keep + q.KE, warm: q.gone * (TQ - 0.001), bent: q.gone * (1 - TQ), sound: q.gone * 0.001 }; });
  return { rows, dt, E0, keep, gone: Q.W, dT: TQ * Q.W / 2 / (nose * HEAT.tin), crush: Q.xm / 2, V, tEnd: Q.tEnd, Fmax: Q.Fmax };   // keep = motion the stuck pair still has; dT = warming of each nose
}

/* ---------- 2 · a cart and a bumper: stores KE + spring + warm + bent + sound ---------- */
/* back = share given back; all estimates. The spring's coils touch at 6 cm */
const BUMPER = { spring: { name: 'steel spring', k: 2200, back: 0.90, dent: 0, bent: 0 }, rubber: { name: 'rubber', k: 4000, back: 0.49, dent: 0.05, bent: 0 }, foam: { name: 'packing foam', k: 3000, back: 0.25, dent: 0.35, bent: 0.1 }, tin: { name: 'soft tin', k: 3000, back: 0.01, dent: 0.98, bent: 1 - TQ } };
function elastic({ kind = 'spring', v = 2, m = 1 }) {
  const B = BUMPER[kind], stop = kind === 'spring' ? 0.06 : 9, Q = squash({ m, v, f1: x => B.k * x, f2: x => x > stop ? 2e5 * (x - stop) : 0, r1: B.back, r2: 0.1, dent: B.dent, h: 2e-5 }), E0 = m * v * v / 2, dt = Q.tEnd / 300;
  const at = t => { const q = Q.at(t), s = 0.002 * q.gone, b = B.bent * q.gone; return { t, x: q.x, v: q.v, F: q.F, KE: q.KE, spring: q.spring, warm: q.gone - s - b, bent: b, sound: s, gone: q.gone }; };
  return { rows: rowsOf(Q.tEnd, dt, at), dt, E0, tMid: Q.tm, mid: at(Q.tm), tEnd: Q.tEnd, vBack: Q.vBack, share: Q.S / E0, squeeze: Q.xm, left: Q.left, clank: Q.xm > stop };   // mid = the frozen instant, v = 0
}

/* ---------- 3 · the car and the block: stores KE + warm + bent + spring + sound ---------- */
/* push = A + B·fold, with a ripple as one fold after another gives way. Real fronts push back harder the further they fold: that makes the fold go up in step with speed (Campbell 1974) */
const CAR = { m: 1200, A: 80e3, B: 550e3, ripple: 25e3, pitch: 0.15, zone: 0.70, back: 0.024, steel: 60, sound: 0.0007, wallK: 5e9 };   // back from a real test; the rest estimates
const MPH = 0.44704;
function crash({ mph = 35, m = CAR.m, A = CAR.A, B = CAR.B }) {
  const v = mph * MPH, E0 = m * v * v / 2, w = 2 * Math.PI / CAR.pitch, Q = squash({ m, v, f1: x => A + B * x - CAR.ripple * Math.cos(w * x), f2: x => x > CAR.zone ? 2e6 * (x - CAR.zone) : 0, r1: CAR.back, r2: CAR.back, dent: 0.92, h: 5e-5 }), dt = 0.0005;
  const rows = rowsOf(Q.tEnd, dt, t => { const q = Q.at(t), s = q.gone * CAR.sound, b = (q.gone - s) * (1 - TQ); return { t, fold: q.x, v: q.v, mph: q.v / MPH, F: q.F, KE: q.KE, spring: q.spring, warm: q.gone - s - b, bent: b, sound: s }; });
  const end = rows[rows.length - 1];
  return { rows, dt, E0, tStop: Q.tm, tEnd: Q.tEnd, fold: Q.xm, foldLeft: Q.left, cabin: Math.max(0, Q.xm - CAR.zone), Fmax: Q.Fmax, Fmean: E0 / Q.xm, vBack: Q.vBack, metal: (end.warm + end.bent) / E0, roll: end.KE / E0, sound: end.sound / E0, wall: Q.Fmax * Q.Fmax / (2 * CAR.wallK) / E0, dT: end.warm / (CAR.steel * HEAT.steel) };   // shares of E0; wall = what a stiff block takes in for an instant
}

/* ---------- 4 · the headform and the foam: stores KE + warm + bent + spring ---------- */
/* a round helmet on a flat plate: the patch being crushed grows, push = 2πR·σ·x, until 3/4 of the foam is used and it goes solid */
const FOAM = { soft: { sig: 0.15e6, rho: 27 }, middle: { sig: 0.85e6, rho: 86 }, hard: { sig: 2.7e6, rho: 185 } };   // crushing pressure, Pa, and the density that gives it, kg/m³
const RIG = { m: 5, R: 0.12, use: 0.75, solid: 6e6, limit: 300, back: 0.1 };                                       // solid: N/m of plate, shell and squashed foam (estimate)
function safety({ foam = 'middle', T = 0.025, h = 2, used = 0 }) {
  // used = depth already crushed by an earlier drop: there the foam no longer pushes
  const v = Math.sqrt(2 * G0 * h), c = 2 * Math.PI * RIG.R * FOAM[foam].sig, full = RIG.use * T, Q = squash({ m: RIG.m, v, f1: x => x < used ? 0 : c * Math.min(x, full), f2: x => x > full ? RIG.solid * (x - full) : 0, r1: RIG.back, r2: RIG.back, dent: 0.85, h: 2.5e-6 }), E0 = RIG.m * v * v / 2, dt = Q.tEnd / 300;
  const at = t => { const q = Q.at(t); return { t, x: q.x, v: q.v, F: q.F, KE: q.KE, spring: q.spring, warm: q.gone * TQ, bent: q.gone * (1 - TQ) }; }, g = Q.Fmax / (RIG.m * G0), atFull = c * full * full / 2 * (used ? Math.max(0, 1 - (used / full) ** 2) : 1);
  return { rows: rowsOf(Q.tEnd, dt, at), dt, E0, v, crush: Q.xm, part: T > 0 ? Math.min(1, Q.xm / T) : 1, flat: Q.xm > full + 1e-9, spare: Math.max(0, E0 - atFull), Fmax: Q.Fmax, Fmean: E0 / Q.xm, times: g, pass: g <= RIG.limit, tStop: Q.tm, tEnd: Q.tEnd, limitF: RIG.limit * RIG.m * G0 };   // times = peak push ÷ weight; spare = energy still to go when the foam is flat
}

/* ---------- 5 · Joule's paddle wheel: stores weights + swirl + water + can + air ---------- */
const JOULE = { fall: 1.6, speed: 0.0615, every: 105, can: 0.275, T0: 13, h: { wrapped: 1, bare: 10 } };   // m, m/s, s from one fall to the next, copper can as kg of water, °C; h in W/(m²·K), estimates
function conserved({ M = 26, falls = 20, water = 6, wrapped = true, dt = 5 }) {
  // the winding up between falls is the student's work and is not in the account; the energy counted is that of the falling weights
  const Cw = water * HEAT.water, Cc = JOULE.can * HEAT.water, Ef = M * G0 * JOULE.fall, E0 = Ef * falls, tf = JOULE.fall / JOULE.speed, tEnd = falls * JOULE.every + 60, UA = JOULE.h[wrapped ? 'wrapped' : 'bare'] * 0.2 * Math.pow(water / 6, 2 / 3), n = 5, h = dt / n, rows = [], done = [];
  let swirl = 0, heat = 0, air = 0, fell = 0;
  const row = t => { const T = heat / (Cw + Cc); return { t, n: Math.min(falls, Math.floor(t / JOULE.every + 1e-9)), z: JOULE.fall * (1 - fell % 1), in: fell * Ef, weights: E0 - fell * Ef, swirl, water: Cw * T, can: Cc * T, air, dT: T, T: JOULE.T0 + T }; };
  rows.push(row(0));
  for (let i = 1, N = Math.round(tEnd / h); i <= N; i++) {
    const t = i * h, k = Math.min(falls, Math.floor(t / JOULE.every)), part = Math.min(1, (t - k * JOULE.every) / tf), now = k >= falls ? falls : k + part, was = fell; fell = Math.max(was, now);
    swirl += (fell - was) * Ef; const calm = swirl * (1 - Math.exp(-h / 4)); swirl -= calm; heat += calm; const leak = heat / (Cw + Cc) * UA * h; heat -= leak; air += leak;
    if (Math.floor(fell) > done.length) done.push({ n: done.length + 1, in: fell * Ef, dT: heat / (Cw + Cc) });
    if (i % n === 0) rows.push(row(t));
  }
  const e = rows[rows.length - 1]; return { rows, dt, E0, dT: e.dT, found: (e.water + e.can) / E0, leaked: e.air / E0, done, ideal: E0 / Cw, tEnd };   // done = one dot per fall; ideal = warming if the water alone took it all
}

/* ---------- 6 · the bouncing ball: stores PE + KE + warm (ball and floor) ---------- */
const BALL = { tennis: { keep: 0.5512, m: 0.058, c: 1500, name: 'tennis ball' }, super: { keep: 0.80, m: 0.045, c: 1900, name: 'superball' }, wood: { keep: 0.36, m: 0.06, c: 1700, name: 'wooden ball' }, foam: { keep: 0.05, m: 0.01, c: 1400, name: 'foam ball' } };   // keep = share of the height; tennis is 140 cm from 254 cm, inside the ITF range, the rest estimates
function bounce({ ball = 'tennis', h = 2.54, hMin = 0.01, dt = 0.01 }) {
  const B = BALL[ball], tops = [h], hits = [], E0 = B.m * G0 * h, segs = []; let t = Math.sqrt(2 * h / G0), H = h, warm = 0; segs.push({ a: 0, b: t, v: 0, y: h, warm: 0 });
  while (H * B.keep >= hMin && hits.length < 40) { const lost = B.m * G0 * H * (1 - B.keep); H *= B.keep; warm += lost; const v = Math.sqrt(2 * G0 * H), d = 2 * v / G0; hits.push({ t, lost, warm, h: H }); tops.push(H); segs.push({ a: t, b: t + d, v, y: 0, warm }); t += d; }
  hits.push({ t, lost: B.m * G0 * H, warm: E0, h: 0 }); const tEnd = t + 0.5; segs.push({ a: t, b: Infinity, v: 0, y: 0, warm: E0, rest: true }); let j = 0;
  const at = s => { while (s < segs[j].a) j--; while (s >= segs[j].b) j++; const g = segs[j], u = s - g.a, y = g.rest ? 0 : Math.max(0, g.y + g.v * u - G0 * u * u / 2), v = g.rest ? 0 : g.v - G0 * u; return { t: s, y, v, n: j, PE: B.m * G0 * y, KE: g.rest ? 0 : Math.max(0, E0 - g.warm - B.m * G0 * y), warm: g.warm }; };
  return { rows: rowsOf(tEnd, dt, at), dt, E0, tops, hits, tEnd, below: x => tops.findIndex(q => q < x), dTball: 0.9 * E0 / (B.m * B.c) };   // hits[i].h = height after hit i+1; below(x) = how many bounces until under x
}
/* how much warmer the print on a wooden floor still is, `age` seconds after a hit that turned `lost` joules into warmth: 1/10 of it on a 4 cm disc (estimates), soaking in */
const printT = (lost, age) => 0.1 * lost / (Math.PI * 0.02 * 0.02) / (430 * Math.sqrt(Math.PI * Math.max(0.05, age)));

/* ---------- 7 · a chain of machines: stores high (block 1) + lifted (twin) + warm0…warm4 ---------- */
/* a = what turns or feeds it, b = what it hands on; keep = share passed on */
const LINK = { rope: { a: 'shaft', b: 'shaft', keep: 0.95, name: 'rope and pulley', oil: true }, gear: { a: 'shaft', b: 'shaft', keep: 0.90, name: 'gearbox', oil: true }, gen: { a: 'shaft', b: 'cable', keep: 0.80, name: 'generator' }, motor: { a: 'cable', b: 'shaft', keep: 0.80, name: 'motor' }, battery: { a: 'cable', b: 'cable', keep: 0.83, name: 'battery' }, pump: { a: 'shaft', b: 'shaft', keep: 0.60, name: 'water pump and wheel', oil: true } };
function multistep({ links, m = 50, H = 10, dry = [], speed = 0.5, dt = 0.1 }) {
  // links = names in order; dry[i] true = no oil: that link keeps twice as much as warmth. A self-adjusting drum keeps both blocks moving at steady speed
  let need = 'shaft', bad = -1; links.forEach((k, i) => { if (bad < 0 && LINK[k].a !== need) bad = i; need = LINK[k].b; }); if (bad < 0 && need !== 'shaft') bad = links.length;   // bad = the first joint that does not fit; the last must turn a shaft
  const E0 = m * G0 * H, keep = links.map((k, i) => dry[i] && LINK[k].oil ? 1 - 2 * (1 - LINK[k].keep) : LINK[k].keep), after = [1]; keep.forEach(k => after.push(after[after.length - 1] * k));
  const all = bad >= 0 ? 0 : after[links.length], tEnd = bad >= 0 ? 0 : H / speed, at = t => { const f = bad >= 0 ? 0 : Math.min(1, t * speed / H), r = { t, down: f * H, up: f * H * all, high: E0 * (1 - f), lifted: E0 * f * all }; for (let i = 0; i < 5; i++) r['warm' + i] = i < links.length && bad < 0 ? E0 * f * (after[i] - after[i + 1]) : 0; return r; };
  return { rows: rowsOf(tEnd, dt, at), dt, E0, works: bad < 0, bad, keep, after, all, top: H * all, warm: E0 * (bad < 0 ? 1 - all : 0), tEnd };
}

/* ---------- 8 · flywheel, brake, lamp, room: stores KE + disc + air + street ---------- */
/* a solid steel disc 60 cm across: energy = ¼·m·r²·ω² */
const FLY = { m: 30, r: 0.30, T0: 20, brake: 8, rho: 1.2, hA: 0.45, tile: 0.15, eff: 0.0005, lampMin: 0.05, vent: 0.05 };   // tile: heat through it in W/K; eff: share turned to electricity per °C of difference (5 % at 100 °C); lampMin W; vent m³/s through an open door
function dissipation({ rpm = 1100, disc = 0.2, room = 50, open = false, tileAt = 0, tEnd = 3600, dt = 2 }) {
  // the lamp's light ends up in the air too. tileAt = when the lamp tile is put on the disc, s after braking starts. The walls are perfect insulators: a real room's walls would soak up most of it
  const w0 = rpm * Math.PI / 30, E0 = FLY.m * FLY.r * FLY.r / 4 * w0 * w0, Cd = disc * HEAT.iron, Ca = room * FLY.rho * HEAT.air, n = 4, h = dt / n, rows = []; let Qd = 0, Qa = 0, out = 0, KE = E0, el = 0, tDark = null, tLit = null, Tmax = 0;
  const lamp = (t, d) => { const p = t >= tileAt ? FLY.tile * d * FLY.eff * d : 0; return p > FLY.lampMin ? p : 0; };
  const row = t => { const d = Qd / Cd - Qa / Ca; return { t, rpm: rpm * Math.sqrt(KE / E0), Tdisc: FLY.T0 + Qd / Cd, Tair: FLY.T0 + Qa / Ca, KE, disc: Qd, air: Qa, street: out, lamp: lamp(t, Math.max(0, d)) }; };
  rows.push(row(0));
  for (let i = 1, N = Math.round(tEnd / h); i <= N; i++) {
    const t = i * h, k = E0 * Math.max(0, 1 - t / FLY.brake) ** 2, d = Math.max(0, Qd / Cd - Qa / Ca), UA = FLY.hA * Math.pow(disc / 0.2, 2 / 3) + (t >= tileAt ? FLY.tile : 0), q = Cd * d * (1 - Math.exp(-UA * h / Cd)), g = open ? Qa * (1 - Math.exp(-FLY.vent / room * h)) : 0, p = lamp(t, d);
    Qd += KE - k - q; Qa += q - g; out += g; KE = k; el += p * h; Tmax = Math.max(Tmax, Qd / Cd); if (p > 0 && tLit == null) tLit = t; if (tLit != null && tDark == null && p === 0 && t > FLY.brake) tDark = t;
    if (i % n === 0) rows.push(row(t));
  }
  const e = rows[rows.length - 1]; return { rows, dt, E0, Thot: FLY.T0 + Tmax, dTdisc: E0 / Cd, dTair: e.Tair - FLY.T0, spread: E0 / Ca, lit: tLit != null, tLit, tDark, electric: el, inRoom: (E0 - e.street) / E0 };   // electric = joules that went by way of the lamp
}

/* ---------- 9 · the wheel that should never stop: stores KE + lift (weights) + bearing + flips + air + light ---------- */
/* arms of length a hinge at the rim and swing between straight out and folded back by `fold`; each falls over once a turn, and that knock is warmth */
const WHEEL = { M: 6, R: 0.40, axle: 0.008, fold: Math.PI / 3, w: 0.05, cAir: 4e-4, g: G0 };   // kg of rim, m, m, folding angle, kg of each weight; cAir in N·m·s² (estimate)
const BEARING = { plain: { mu: 0.10, name: 'plain bearing' }, ball: { mu: 0.0015, name: 'ball bearing' }, magnetic: { mu: 0.0001, name: 'magnetic bearing' } };
/* where each weight is when the wheel has turned clockwise by th: hinge angle p, arm direction q (radians from 3 o'clock, anticlockwise) */
function wheelArms(th, n, a) {
  const W = WHEEL, T = 2 * Math.PI, out = []; for (let i = 0; i < n; i++) {
    let p = (Math.PI / 2 - th + i * T / n) % T; if (p <= -1.5 * Math.PI) p += T; if (p > Math.PI / 2) p -= T;                     // p runs from 90° (top) down the right side to −270°
    const q = p > Math.PI / 2 - W.fold ? p + W.fold : p >= -Math.PI / 2 ? p : p >= -Math.PI / 2 - W.fold ? -Math.PI / 2 : p + W.fold; out.push({ p, q, x: W.R * Math.cos(p) + a * Math.cos(q), y: W.R * Math.sin(p) + a * Math.sin(q) });
  } return out;
}
function claim({ n = 8, a = 0.10, bearing = 'ball', air = true, push = 10, lamp = 0 }) {
  // lamp = the drag of a little generator, N·m. Worked out angle by angle; the time follows from the speed
  const W = WHEEL, T = 2 * Math.PI, I = W.M * W.R * W.R * 0.8 + n * W.w * (W.R + a / 2) ** 2, drag = BEARING[bearing].mu * (W.M + n * W.w) * W.g * W.axle, c = air ? W.cAir : 0, NP = 48, pitch = T / n, dth = pitch / NP, knock = W.w * W.g * a * (1 - Math.cos(W.fold)), U = [];
  for (let i = 0; i <= NP; i++) U.push(W.w * W.g * wheelArms(i * dth + 1e-7, n, a).reduce((s, q) => s + q.y, 0));
  const swing = Math.max(...U) - Math.min(...U); let iMin = 0; for (let i = 1; i < NP; i++) if (U[i] < U[iMin]) iMin = i; const U0 = U[iMin], K = [push], TH = [0], TT = [0], BR = [0], FL = [0], AR = [0], LI = [0], UU = [0]; let k = push, t = 0, br = 0, fl = 0, ar = 0, li = 0, j = iMin, th = 0;
  for (let i = 1; i < 50000; i++) {
    const fast = k > 6 * swing + 0.05 * push, da = fast ? pitch : dth, j2 = fast ? j : (j + 1) % NP, du = U[j2] - U[j], flips = fast || du < -0.6 * knock, dU = du + (flips ? knock : 0), dB = drag * da, dL = lamp * da, dA = 2 * c / I * Math.max(0, k - (dU + dB + dL) / 2) * da, k2 = k - dU - dA - dB - dL;   // fast: one whole spacing at a time, the weights are back where they were
    if (k2 <= 0) break;                                             // the wheel has not the energy to go on: it hangs, rocks and settles
    t += 2 * da / (Math.sqrt(2 * k / I) + Math.sqrt(2 * k2 / I)); th += da; br += dB; ar += dA; li += dL; if (flips) fl += knock; k = k2; j = j2; K.push(k); TH.push(th); TT.push(t); BR.push(br); FL.push(fl); AR.push(ar); LI.push(li); UU.push(U[j] - U0);
  }
  const m = K.length - 1, tRun = TT[m], tEnd = tRun + 6, dt = Math.max(0.05, tEnd / 2500); let g = 0; const per = push > 0 && m > 0 ? { bearing: drag * T, flips: knock * n } : { bearing: 0, flips: 0 };
  const at = s => { if (s < tRun) { while (g < m - 1 && TT[g + 1] < s) g++; const f = (s - TT[g]) / (TT[g + 1] - TT[g]), l = Q => Q[g] + (Q[g + 1] - Q[g]) * f; return { t: s, th: l(TH), KE: l(K), lift: l(UU), bearing: l(BR), flips: l(FL), air: l(AR), light: l(LI) }; } const f = Math.exp(-(s - tRun)), rest = K[m] + UU[m]; return { t: s, th: TH[m], KE: K[m] * f, lift: UU[m] * f, bearing: BR[m] + rest * (1 - f), flips: FL[m], air: AR[m], light: LI[m] }; };
  const rows = rowsOf(tEnd, dt, at); return { rows, dt, E0: push, turns: TH[m] / T, tRun, I, per, rpm0: Math.sqrt(2 * push / I) * 30 / Math.PI, warm: BR[m] + FL[m] + AR[m] + K[m] + UU[m], light: LI[m] };   // per = joules lost in each turn; the last bit of rocking is booked to the bearing
}
/* what the inventor should have counted: the turning effect of the weights on each side, averaged over a turn */
function wheelBalance(n, a, steps = 360) { let right = 0, left = 0, nr = 0, xr = 0, xl = 0, nl = 0; for (let i = 0; i < steps; i++) for (const q of wheelArms((i + 0.5) / steps * 2 * Math.PI, n, a)) if (q.x > 0) { right += q.x; nr++; xr = Math.max(xr, q.x); } else { left -= q.x; nl++; xl = Math.max(xl, -q.x); } const k = WHEEL.w * WHEEL.g / steps; return { right: right * k, left: left * k, nRight: nr / steps, nLeft: nl / steps, farRight: xr, farLeft: xl }; }

/* ---------- 9b · the drinking bird: its hidden input ---------- */
/* a wet head cools below the room by evaporation; that difference drives it. Head 12 cm², 15 W/(m²·K), 10 g lifted 2 cm each dip, stops below 2.5 °C (estimates) */
const BIRD = { A: 0.0012, h: 15, dip: 0.002, min: 2.5, L: 2.45e6 };
const wetBulb = (T, RH) => T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) + Math.atan(T + RH) - Math.atan(RH - 1.676331) + 0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) - 4.686035;   // Stull 2011, RH in %
function bird({ T = 22, RH = 40, bell = Infinity, tEnd = 7200, dt = 10 }) {
  // bell = litres of air under the glass (Infinity = open room)
  const full = 216.7 * 6.112 * Math.exp(17.67 * T / (T + 243.5)) / (T + 273.15), rows = []; let rh = RH, water = 0, dips = 0, heat = 0, tStop = null;   // g of water a cubic metre of air can hold
  for (let i = 0, N = Math.round(tEnd / dt); i <= N; i++) { const d = Math.max(0, T - wetBulb(T, rh)), q = BIRD.A * BIRD.h * d, go = d > BIRD.min, rate = go ? 0.08 * d / 9 : 0; rows.push({ t: i * dt, RH: rh, cooler: d, dips, heat, water, work: dips * BIRD.dip, power: q }); if (!go && tStop == null) tStop = i * dt; dips += rate * dt; heat += q * dt; const g = q * dt / BIRD.L * 1000; water += g; if (bell < Infinity) rh = Math.min(99, rh + 100 * g / (full * bell / 1000)); }
  const a = rows[0]; return { rows, dt, cooler: a.cooler, power: a.power, perHour: a.power * 3600 / BIRD.L * 1000, perMin: a.cooler > BIRD.min ? 60 * 0.08 * a.cooler / 9 : 0, tStop, share: heat > 0 ? dips * BIRD.dip / heat : 0 };   // power = heat drawn from the room, W; share = part of it seen as movement
}

const MODEL2 = { G0, HEAT, TQ, NOSE, BUMPER, CAR, MPH, FOAM, RIG, JOULE, BALL, LINK, FLY, WHEEL, BEARING, BIRD, rowAt, converted, elastic, crash, safety, conserved, bounce, printT, multistep, dissipation, wheelArms, claim, wheelBalance, wetBulb, bird };
if (typeof module !== 'undefined') module.exports = MODEL2;
