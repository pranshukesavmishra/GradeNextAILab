/* ============================================================
   THE TREBUCHET STUDIO — the physics alone. SI units: m, kg, s, N, J; angles in radians inside, degrees in the design.
   x = along the gym from the axle, y = up from the floor, z = sideways. Arm, hanging counterweight and sling are three joined
   rods solved together (Lagrange), first with the ball held down on the trough, then free, then the ball alone in the air.
   ============================================================ */
const G0 = 9.81, DEG = Math.PI / 180;
const TREB = { L: 0.60, H: 0.42, hang: 0.10, mArm: 0.15, ball: 0.040, dBall: 0.045, tip: 0.03, muTrough: 0.05, muAxle: 0.2, rAxle: 0.004, rHinge: 0.003, Cd: 0.47, air: 1.2, rhoBox: 4500, crack: 250, frame: 1.5, feet: 0.22 };   // the machine; friction, frame and box density are estimates, the 250 N axle is chosen
const START = { M: 1.5, split: 4, sling: 0.42, release: 40 };       // kg, long side ÷ short side, m, degrees before the sling lines up with the arm
const SLIP = { pin: 2.5, sling: 0.002, aim: 0.8 };                  // one standard deviation: degrees at the pin, m of sling, degrees sideways (estimates). Two throws in three lie within this, nearly all within twice this

function trebBuild(design) {
  const p = { ...TREB, ...START, ...design }, a = p.a || p.L / (1 + p.split), b = p.b || p.L - a, c = p.cArm != null ? p.cArm : (b - a) / 2, I = p.IArm || p.mArm * (p.L * p.L / 12 + c * c), side = Math.cbrt(p.M / p.rhoBox), Ic = p.point ? 0 : p.M * side * side / 6;
  const yb = p.dBall / 2, th = p.th0 || Math.PI + Math.asin(Math.min(0.999, (p.H - p.tip) / b)), ph = 2 * Math.PI + Math.asin((yb - p.H - b * Math.sin(th)) / p.sling), k = p.air * p.Cd * Math.PI * p.dBall * p.dBall / 8, kSling = p.dSling ? k * (p.dSling / p.dBall) ** 2 : k;
  return { ...p, a, b, c, I, Ic, side, yb, th0: th, ph0: ph, k, kSling, store: p.M * G0 * a * (1 - Math.sin(th)) };   // store = what the counterweight can give, from the start to its lowest hang
}
/* accelerations and forces for the state q = [arm, counterweight, sling angles, their three speeds, warmth]; mode 0 ball on the trough, 1 ball in the sling, 2 ball gone */
const FO = { N: 0, T: 0, fx: 0, fy: 0, lag: 0, hin: 0 };
function trebRate(P, q, mode, d) {
  const t = q[0], s = q[1], f = q[2], wt = q[3], ws = q[4], wf = q[5], ct = Math.cos(t), st = Math.sin(t), cs = Math.cos(s), ss = Math.sin(s), cf = Math.cos(f), sf = Math.sin(f), m = mode === 2 ? 0 : P.ball, { M, a, b, hang: h, sling: l } = P;
  const A = P.I + M * a * a + m * b * b, B = -M * a * h * (ct * cs + st * ss), D = M * h * h + P.Ic, C = m * b * l * (ct * cf + st * sf), E = m * l * l, sts = st * cs - ct * ss, stf = st * cf - ct * sf;
  const smooth = w => w / (Math.abs(w) + 0.05), rubA = P.muAxle * P.rAxle * FO.lag * smooth(wt), rubH = P.muAxle * P.rHinge * FO.hin * smooth(ws - wt), vx = -b * st * wt - l * sf * wf, vy = b * ct * wt + l * cf * wf, v = Math.sqrt(vx * vx + vy * vy), kv = mode === 2 ? 0 : P.kSling * v;
  const Rt = M * a * h * sts * ws * ws - m * b * l * stf * wf * wf + (M * a - P.mArm * P.c - m * b) * G0 * ct - rubA + rubH - kv * (vx * -b * st + vy * b * ct);
  const Rs = -M * a * h * sts * wt * wt - M * G0 * h * cs - rubH, Rf = mode === 2 ? 0 : m * b * l * stf * wt * wt - m * G0 * l * cf - kv * (vx * -l * sf + vy * l * cf), Z = A - B * B / D - (E ? C * C / E : 0);
  let at = (Rt - B * Rs / D - (E ? C * Rf / E : 0)) / Z, as = (Rs - B * at) / D, af = E ? (Rf - C * at) / E : 0, N = 0, slide = 0;
  if (mode === 0) { const mu = P.muTrough * smooth(vx), jt = b * ct, jf = l * cf, gt = jt + mu * b * st, gf = jf + mu * l * sf, ut = (gt - C * gf / E) / Z, us = -B * ut / D, uf = (gf - C * ut) / E; N = (b * st * wt * wt + l * sf * wf * wf - jt * at - jf * af) / (jt * ut + jf * uf); at += ut * N; as += us * N; af += uf * N; slide = mu * N * vx; }
  d[0] = wt; d[1] = ws; d[2] = mode === 2 ? 0 : wf; d[3] = at; d[4] = as; d[5] = af; d[6] = rubA * wt + rubH * (ws - wt) + kv * v * v + slide;
  // forces: the pull on the hinge, on the sling, and on the axle
  const Sx = a * st * at + a * ct * wt * wt, Sy = -a * ct * at + a * st * wt * wt, hx = M * (Sx - h * ss * as - h * cs * ws * ws), hy = M * (Sy + h * cs * as - h * ss * ws * ws + G0);
  let bx = 0, by = 0; if (mode < 2) { bx = m * (-b * st * at - b * ct * wt * wt - l * sf * af - l * cf * wf * wf) + kv * vx + (mode ? 0 : P.muTrough * smooth(vx) * N); by = m * (b * ct * at - b * st * wt * wt + l * cf * af - l * sf * wf * wf + G0) + kv * vy - N; }
  FO.N = N; FO.T = -(bx * cf + by * sf); FO.hx = Math.sqrt(hx * hx + hy * hy); FO.fx = hx + bx + P.mArm * P.c * (-st * at - ct * wt * wt); FO.fy = hy + by + P.mArm * (P.c * (ct * at - st * wt * wt) + G0);   // the arm presses on the axle with −fx sideways and fy down
}
/* one step of h seconds (Runge–Kutta) for q; returns the mode afterwards */
const KK = [[], [], [], []], XX = [];
function trebStep(P, q, mode, h) {
  FO.lag = Math.sqrt(FO.fx * FO.fx + FO.fy * FO.fy); FO.hin = FO.hx; trebRate(P, q, mode, KK[0]); if (mode === 0 && FO.N < 0) { mode = 1; trebRate(P, q, 1, KK[0]); }
  for (let r = 1; r < 4; r++) { const e = r === 3 ? h : h / 2; for (let j = 0; j < 7; j++) XX[j] = q[j] + KK[r - 1][j] * e; trebRate(P, XX, mode, KK[r]); }
  for (let j = 0; j < 7; j++) q[j] += h / 6 * (KK[0][j] + 2 * KK[1][j] + 2 * KK[2][j] + KK[3][j]);
  if (mode === 0) { const s = (P.yb - P.H - P.b * Math.sin(q[0])) / P.sling; if (Math.abs(s) < 1) { q[2] = 2 * Math.PI + Math.asin(s); q[5] = -P.b * Math.cos(q[0]) * q[3] / (P.sling * Math.cos(q[2])); } }   // keep the ball exactly on the trough
  return mode;
}
/* swing the machine with the ball in the sling: states at every step, good for any pin setting. stop = the pin angle at which nobody needs to look further */
function swing(design, h = 0.001, stop = -Infinity, tMax = 2) {
  const P = trebBuild(design), q = [P.th0, -Math.PI / 2, P.ph0, 0, 0, 0, 0], states = [], d = [];
  let mode = 0, end = 'never'; FO.lag = (P.M + P.mArm) * G0; FO.hin = P.M * G0; const put = t => { trebRate(P, q, mode, d); states.push({ t, q: q.slice(), mode, T: FO.T, fx: -FO.fx, fy: FO.fy }); };
  put(0);
  for (let i = 1; i * h <= tMax; i++) { mode = trebStep(P, q, mode, h); put(i * h); if (mode === 1) { if (pinAngle(q) < stop) { end = 'stopped'; break; } if (FO.T < 0) { end = 'slack'; break; } if (P.H + P.b * Math.sin(q[0]) + P.sling * Math.sin(q[2]) < P.yb) { end = 'slam'; break; } } }
  return { P, h, states, end };
}
const pinAngle = q => (q[2] - q[0]) / DEG;                          // degrees still to go before the sling lines up with the arm
const place = (P, q) => { const t = q[0], s = q[1], f = q[2], wt = q[3], wf = q[5], ct = Math.cos(t), st = Math.sin(t), cs = Math.cos(s), ss = Math.sin(s), cf = Math.cos(f), sf = Math.sin(f); return { tipX: P.b * ct, tipY: P.H + P.b * st, endX: -P.a * ct, endY: P.H - P.a * st, cwX: -P.a * ct + P.hang * cs, cwY: P.H - P.a * st + P.hang * ss, x: P.b * ct + P.sling * cf, y: P.H + P.b * st + P.sling * sf, vx: -P.b * st * wt - P.sling * sf * wf, vy: P.b * ct * wt + P.sling * cf * wf }; };
/* where the ball leaves for a given pin: the first moment the angle has closed to `release`. Below 1.5° the loop never slides off */
function letGo(W, release) {
  const S = W.states; if (release < 1.5) return null;
  for (let i = 1; i < S.length; i++) { const g = pinAngle(S[i].q); if (S[i].mode === 1 && g <= release) { const g0 = pinAngle(S[i - 1].q), f = g0 > release ? (g0 - release) / (g0 - g) : 1, q = S[i].q.map((v, j) => S[i - 1].q[j] + (v - S[i - 1].q[j]) * f); return { i, t: S[i - 1].t + f * W.h, q, ...place(W.P, q) }; } }
  return null;
}
/* the ball alone: air drag on a round ball, until it is back on the floor */
function flight(P, r, dt = 0.01, keep = null) {
  let x = r.x, y = r.y, vx = r.vx, vy = r.vy, t = 0, top = y, warm = 0; const k = P.k / P.ball; if (keep) keep.push({ t, x, y, vx, vy, warm });
  for (let i = 0; i < 2000; i++) {
    const s = Math.sqrt(vx * vx + vy * vy), ax = -k * s * vx, ay = -G0 - k * s * vy, mx = vx + ax * dt / 2, my = vy + ay * dt / 2, sm = Math.sqrt(mx * mx + my * my), x2 = x + mx * dt, y2 = y + my * dt, f = y2 < P.yb ? (y - P.yb) / (y - y2) : 1;
    vx += -k * sm * mx * dt * f; vy += (-G0 - k * sm * my) * dt * f; warm += P.k * sm * sm * sm * dt * f; x += (x2 - x) * f; y += (y2 - y) * f; t += dt * f; if (y > top) top = y; if (keep) keep.push({ t, x, y, vx, vy, warm }); if (f < 1) break;
  }
  return { R: x, tf: t, top, vEnd: Math.sqrt(vx * vx + vy * vy), steep: Math.atan2(-vy, Math.abs(vx)) / DEG, warm };
}

/* ---------- luck: the same trial number always gives the same luck, a new number new luck ---------- */
const luck = (a, b, c) => { let h = 2166136261; for (const v of [a, b, c, 77]) { h = Math.imul(h ^ (v + 1), 2654435761); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; } return (h >>> 0) / 4294967296; };
const bell = (a, b, c) => Math.sqrt(-2 * Math.log(1 - luck(a, b, c) * 0.9999)) * Math.cos(2 * Math.PI * luck(a, b, c + 50));
const slipOf = (trial, seed = 0) => trial < 0 ? { pin: 0, sling: 0, aim: 0 } : { pin: SLIP.pin * bell(seed, trial, 1), sling: SLIP.sling * bell(seed, trial, 2), aim: SLIP.aim * bell(seed, trial, 3) };
const BASKET = { x: 8, r: 0.30 };

/* ---------- one whole throw. trial < 0 = no luck at all ---------- */
/* stores in every row, sum = E0: left + cwMove + armLift + armMove + ballLift + ballMove + warm */
function throwOne(design = {}, trial = -1, { seed = 0, target = BASKET.x, rows: want = true, dt = 0.002, locked = true, feet } = {}) {
  const d = { ...START, ...design }, luckNow = slipOf(trial, seed), W = swing({ ...d, sling: (d.sling || START.sling) + luckNow.sling }), P = W.P, S = W.states, rel = letGo(W, d.release + luckNow.pin), low = P.H - P.a - P.hang;
  const path = [], F = rel ? flight(P, rel, dt, path) : null, tRel = rel ? rel.t : null, before = rel ? S.slice(0, rel.i) : S, after = [];
  if (rel) {                                                        // the machine swings on without the ball, in step with the rows so that nothing has to be blended
    const q = rel.q.slice(), put = t => { trebRate(P, q, 2, KK[0]); after.push({ t, q: q.slice(), fx: -FO.fx, fy: FO.fy }); }; let g = Math.floor(rel.t / dt + 1e-9) + 1; put(rel.t); trebStep(P, q, 2, g * dt - rel.t); put(g * dt);
    for (const tMax = rel.t + Math.max(F.tf, 0.8) + 2 * dt; g * dt <= tMax; ) { trebStep(P, q, 2, dt); put(++g * dt); }
  }
  const run = before.concat(after);
  // the axle's load, and the frame: pushed about, it rocks on the edge of its feet if they are not pinned down
  let peak = 0, tPeak = 0, tCrack = null, tilt = 0, rate = 0, tiltMax = 0; const w = feet || P.feet, If = P.frame * (P.H * P.H / 3 + w * w);
  for (let n = 0; n < run.length; n++) { const s = run[n], h = n ? s.t - run[n - 1].t : 0, f = Math.sqrt(s.fx * s.fx + s.fy * s.fy); if (f > peak) { peak = f; tPeak = s.t; } if (tCrack == null && f > P.crack) tCrack = s.t; const push = Math.abs(s.fx) * P.H - (s.fy + P.frame * G0) * w; rate = Math.max(0, tilt > 0 || push > 0 ? rate + push / If * h : 0); tilt = tilt + rate * h; if (rate === 0) tilt = Math.max(0, tilt - 2 * h); if (tilt > tiltMax) tiltMax = tilt; }
  const tips = !locked && tiltMax > 0.35, crack = tCrack != null, early = crack && (tRel == null || tCrack < tRel);
  const kind = early ? 'crack' : !rel ? (W.end === 'slam' ? 'slam' : 'never') : crack ? 'crack' : tips ? 'tips' : F.R < 0 ? 'back' : F.R < 0.7 ? 'itself' : 'lands', x = rel ? F.R : null, z = rel ? F.R * Math.tan(luckNow.aim * DEG) : 0;
  const hit = kind === 'lands' && Math.abs(x - target) <= BASKET.r && Math.abs(z) <= BASKET.r, near = kind === 'lands' && Math.sqrt((x - target) ** 2 + z * z) <= 1, tEnd = rel ? rel.t + F.tf : S[S.length - 1].t, E0 = P.store, rows = [];
  let at = 0; if (want) for (let i = 0; ; i++) {
    const t = Math.min(tEnd, i * dt); while (at < run.length - 2 && run[at + 1].t <= t + 1e-9) at++; const A = run[at], Z = run[at + 1], f = Math.min(1, (t - A.t) / (Z.t - A.t)), q = []; for (let n = 0; n < 7; n++) q[n] = A.q[n] + (Z.q[n] - A.q[n]) * f; const p = place(P, q), th = q[0], ps = q[1], wt = q[3], ws = q[4], cx = P.a * Math.sin(th) * wt - P.hang * Math.sin(ps) * ws, cy = -P.a * Math.cos(th) * wt + P.hang * Math.cos(ps) * ws;
    let b = p, warm = q[6]; if (rel && t >= rel.t) { const g = Math.min(path.length - 1.001, (t - rel.t) / dt), n = Math.floor(g), e = Math.min(1, (t - rel.t - path[n].t) / (path[n + 1].t - path[n].t)), mix = k => path[n][k] + (path[n + 1][k] - path[n][k]) * e; b = { x: mix('x'), y: mix('y'), vx: mix('vx'), vy: mix('vy') }; warm += mix('warm'); }
    rows.push({ t, arm: th, cw: ps, sling: q[2], tipX: p.tipX, tipY: p.tipY, cwX: p.cwX, cwY: p.cwY, x: b.x, y: b.y, z: rel ? Math.max(0, t - rel.t) / F.tf * z : 0, v: Math.sqrt(b.vx * b.vx + b.vy * b.vy), climb: Math.atan2(b.vy, b.vx) / DEG, inSling: !rel || t < rel.t ? 1 : 0, axle: Math.sqrt(A.fx * A.fx + A.fy * A.fy), left: P.M * G0 * (p.cwY - low), cwMove: P.M * (cx * cx + cy * cy) / 2 + P.Ic * ws * ws / 2, armLift: P.mArm * G0 * P.c * (Math.sin(th) - Math.sin(P.th0)), armMove: P.I * wt * wt / 2, ballLift: P.ball * G0 * (b.y - P.yb), ballMove: P.ball * (b.vx * b.vx + b.vy * b.vy) / 2, warm });
    if (t >= tEnd) break;
  }
  const r = { rows, dt, E0, kind, x, z, hit, near, points: kind === 'crack' || kind === 'tips' ? 0 : hit ? 10 : near ? 5 : 0, tRel, tLift: (S.find(s => s.mode === 1) || { t: null }).t, tEnd, slip: luckNow, drop: P.store / (P.M * G0), peak, tPeak, tCrack, tilt: tiltMax / DEG, tips };
  if (rel) { const e = P.ball * (rel.vx ** 2 + rel.vy ** 2) / 2, lift = P.ball * G0 * (rel.y - P.yb); Object.assign(r, { v: Math.sqrt(rel.vx ** 2 + rel.vy ** 2), climb: Math.atan2(rel.vy, rel.vx) / DEG, relX: rel.x, relY: rel.y, armAt: 180 - rel.q[0] / DEG, ballJ: e + lift, share: (e + lift) / E0, top: F.top, tFly: F.tf }); } else { const q = S[S.length - 1], p = place(P, q.q); Object.assign(r, { slamX: p.x, slamV: Math.sqrt(p.vx ** 2 + p.vy ** 2) }); }
  return r;   // ballJ = energy the ball got (moving + lifted) at release; share = that ÷ E0
}
function throwMany(design, n, { seed = 0, from = 0, target = BASKET.x } = {}) {
  const t = []; for (let i = 0; i < n; i++) t.push(throwOne(design, from + i, { seed, target, rows: false })); const good = t.filter(q => q.x != null), xs = good.map(q => q.x), mean = xs.reduce((a, b) => a + b, 0) / (xs.length || 1);
  return { throws: t, n, mean, spread: xs.length ? Math.max(...xs) - Math.min(...xs) : 0, sd: Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, xs.length - 1)), hits: t.filter(q => q.hit).length, near: t.filter(q => q.near && !q.hit).length, bad: t.length - good.length };
}

/* ---------- the design map: one swing serves every release setting, so a whole row costs two swings ---------- */
const phi = u => { const t = 1 / (1 + 0.2316419 * Math.abs(u)), p = 0.3989423 * Math.exp(-u * u / 2) * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return u > 0 ? 1 - p : p; };
/* everything about one machine as a function of its release setting; h = 0.002 is within 1 cm of the full model */
function machine(design, h = 0.002) {
  const A = swing(design, h, 1), B = swing({ ...design, sling: (design.sling || START.sling) + 0.004 }, h, 1), T = [], far = (W, r) => { const g = letGo(W, r); return g ? { ...g, ...flight(W.P, g, 0.02) } : null; };
  for (let r = 0; r <= 110; r += 1.25) { const a = far(A, r), b = far(B, r); T.push({ r, R: a ? a.R : null, dS: a && b ? (b.R - a.R) / 0.004 : 0 }); }
  const at = r => { const u = Math.max(0, Math.min(T.length - 1.001, r / 1.25)), i = Math.floor(u), f = u - i, a = T[i], b = T[i + 1]; return a.R == null || b.R == null ? { R: null, dS: 0 } : { R: a.R + (b.R - a.R) * f, dS: a.dS + (b.dS - a.dS) * f }; };
  let peak = 0; const load = r => { peak = 0; for (const s of A.states) { if (s.mode === 1 && pinAngle(s.q) < r) break; peak = Math.max(peak, Math.sqrt(s.fx * s.fx + s.fy * s.fy)); } return peak; };
  /* mean, scatter (one standard deviation) and hit rate, worked out from the slips instead of thrown */
  const odds = (r, target = BASKET.x) => { let w = 0, m = 0, m2 = 0, hit = 0, lost = 0; for (let i = -12; i <= 12; i++) { const u = i / 4, p = Math.exp(-u * u / 2), q = at(r + u * SLIP.pin); w += p; if (q.R == null) { lost += p; continue; } const s = Math.max(0.003, Math.abs(q.dS) * SLIP.sling), side = 0.3 / Math.max(0.01, Math.abs(q.R) * SLIP.aim * DEG); m += p * q.R; m2 += p * (q.R * q.R + s * s); hit += p * (phi((target + BASKET.r - q.R) / s) - phi((target - BASKET.r - q.R) / s)) * (2 * phi(side) - 1); } const n = w - lost; return n <= 0 ? { mean: null, sd: 0, hit: 0, lost: 1 } : { mean: m / n, sd: Math.sqrt(Math.max(0, m2 / n - (m / n) ** 2)), hit: hit / w, lost: lost / w }; };
  const best = () => T.reduce((a, b) => b.R != null && (a.R == null || b.R > a.R) ? b : a);
  return { at, odds, load, best, end: A.end };
}
/* one row of the landscape: distance, scatter and hit rate for every release in the list. crack = the axle fails before the ball leaves */
const mapRow = (design, releases, target = BASKET.x) => { const m = machine(design); return releases.map(r => { const o = m.odds(r, target); return { release: r, R: m.at(r).R, mean: o.mean, sd: o.sd, hit: o.hit, crack: m.load(r) > TREB.crack }; }); };
const landscape = ({ base = {}, key = 'M', values, releases, target = BASKET.x }) => values.map(v => mapRow({ ...base, [key]: v }, releases, target));

const MODEL3 = { G0, TREB, START, SLIP, BASKET, trebBuild, swing, letGo, flight, pinAngle, slipOf, throwOne, throwMany, machine, mapRow, landscape };
if (typeof module !== 'undefined') module.exports = MODEL3;
