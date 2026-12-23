/* ============================================================
   GRADE 8 · UNIT B · ENERGY IN MOVING SYSTEMS
   8B-3  The Trebuchet Studio (B5 Modeling and iterative testing)

   The job: throw a soft ball into a laundry basket at the other end of the gym, again and again, with as little weight as we can.
     model    — one machine, thrown five times without changing anything: a model has an average and a spread.
     round1   — where to put the axle on a 60 cm arm: three machines, their flags stay in the floor.
     modify   — the slow film shows how it failed; change one thing; the log says what the change proves.
     tradeoff — two machines with one average: what was gained, what was paid.
     round2   — a landscape of designs under fog, cleared only by testing.
   The machine is three joined rods (arm, hanging weight, sling) solved together at every step; the ball then flies with air drag.
   Every throw differs a little, because the sling slips off its pin a little early or late.
   The model and the registration load without a page (the tests run them in a bare VM); only the drawing uses
   window.GL3, A3_8B and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;

  function rowAt(run, t) {
    const R = run.rows, n = R.length - 1, u = Math.max(0, Math.min(n, t / run.dt)), i = Math.min(Math.floor(u), Math.max(0, n - 1)), a = R[i], b = R[Math.min(n, i + 1)];
    const f = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0, o = {};
    for (const k in a) o[k] = typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * f : a[k];
    return o;
  }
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


  /* ============================================================
     SET-UPS, STATE, THE QUEUE OF THROWS
     ============================================================ */
  const SETUPS = [
    { value: 'model', label: 'Same machine, same throw?', teaches: ['B5.1'] },
    { value: 'round1', label: 'Round one: where does the axle go?', teaches: ['B5.2'] },
    { value: 'modify', label: 'It fell short. What next?', teaches: ['B5.3'] },
    { value: 'tradeoff', label: 'Which machine do I trust?', teaches: ['B5.4'] },
    { value: 'round2', label: 'Round two: the map of designs', teaches: ['B5.5'] }
  ];
  const BASE = {
    setup: 'model', n1: 5, M1: 1.5,
    r1: 'three', M2: 1.5, sp2: 4, sl2: 42, re2: 40,
    M3: 1.5, sp3: 4, sl3: 42, re3: 20,
    Mb: 2, spb: 3, reb: 68.5, Mo: 1.5, spo: 4, reo: 20, tg4: 8,
    M5: 1.5, sp5: 3, sl5: 42, re5: 40, tg5: 12
  };
  const preset = o => Object.assign({}, BASE, o), is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, cap = t => t[0].toUpperCase() + t.slice(1), mt = v => (Math.abs(v) < 0.05 ? '0.0' : Math.abs(v).toFixed(1)) + (v <= -0.05 ? ' m backwards' : ' m');
  const BG = '#141A24', gl = () => window.GL3, art = () => window.A3_8B, kit = () => window.KITMS, waits = () => { const A = typeof window !== 'undefined' && window.__R && window.__R.ask; return !!(A && A.state === 'again'); };
  /* a student who has made a guess fires the machine; without one ("Just run it", a picture, a test) it fires itself */
  const armed = S => { const A = typeof window !== 'undefined' && window.__R && window.__R.ask; return !S.trig && !S.marks.length && !S.cur && !!A && A.state === 'run'; };
  const D = (M, split, sling, release) => ({ M, split, sling: sling / 100, release }), same = (a, b) => ['M', 'split', 'sling', 'release'].every(k => Math.abs(a[k] - b[k]) < 1e-9);
  const DSTART = D(1.5, 4, 42, 40), PCOL = { 3: '#35A7E8', 4: '#F2A33C', 6: '#C779E8' }, BLUEC = '#3B82E0', ORC = '#EE8A2B';
  const upWord = a => a > 95 ? 'backwards over the machine' : a >= 62 ? 'nearly straight up' : a >= 35 ? 'at a good slant' : 'low and flat';
  const goal = p => p.setup === 'tradeoff' ? p.tg4 : p.setup === 'round2' ? p.tg5 : 8;
  /* what this tab throws: a list of machines, how many times each, and its colour */
  function plan(p) {
    if (p.setup === 'model') return [{ d: D(p.M1, 4, 42, 40), n: p.n1, c: ORC, name: 'this machine' }];
    if (p.setup === 'round1') return p.r1 === 'three' ? [3, 4, 6].map((s, i) => ({ d: D(p.M2, s, p.sl2, p.re2), n: 3, c: PCOL[s], name: s + ' to 1', y: 0.9 - i * 0.9 })) : [{ d: D(p.M2, p.sp2, p.sl2, p.re2), n: 3, c: '#5CC48A', name: f1(p.sp2) + ' to 1' }];
    if (p.setup === 'modify') return [{ d: D(p.M3, p.sp3, p.sl3, p.re3), n: 3, c: '#5CC48A', name: 'changed' }];
    if (p.setup === 'tradeoff') return [{ d: D(p.Mb, p.spb, 42, p.reb), n: 10, c: BLUEC, name: 'Blue', y: -0.75 }, { d: D(p.Mo, p.spo, 42, p.reo), n: 10, c: ORC, name: 'Orange', y: 0.75 }];
    return [{ d: D(p.M5, p.sp5, p.sl5, p.re5), n: 3, c: '#5CC48A', name: 'design' }];
  }
  const LOADT = 0.8, SHORT = 0.22;
  function begin(S, m, i, slow) { const run = throwOne(m.d, i, { seed: S.seed, target: goal(S.p) }), stop = run.kind === 'crack' ? run.tCrack : run.tRel != null ? run.tRel : Math.min(run.tEnd, 1.2), sw = slow ? Math.min(12, 5 / stop) : Math.min(2.2, 1.0 / stop); return { m, i, run, slow, t: 0, load: slow ? LOADT : SHORT, sw, fl: slow ? 1.0 : 0.5, stop }; }
  const simT = c => { const u = c.t - c.load; if (u <= 0) return 0; if (u < c.stop * c.sw) return u / c.sw; if (c.run.kind === 'crack' || c.run.tRel == null) return c.stop; return Math.min(c.run.tEnd, c.stop + (u - c.stop * c.sw) / c.fl); };
  const throwEnds = c => c.load + c.stop * c.sw + (c.run.kind === 'crack' || c.run.tRel == null ? 1.0 : (c.run.tEnd - c.stop) * c.fl) + (c.slow ? 0.45 : 0.12);
  const BAD = { back: 'went backwards', itself: 'landed on the machine', slam: 'hit the floor in the sling', never: 'the sling never let go', crack: 'the axle cracked', tips: 'the frame tipped over' };
  function setup(S) {
    const p = S.p, fresh = !S.t || S.runFor !== p.setup; S.ta = 0; S.trig = false; S.lift = null; S.film = null; S.seed = (S.seed || 0) + 1; if (!S.log) S.log = []; if (!S.t) S.log = S.log.filter(e => e.tab !== p.setup); if (p.setup === 'round2' && (fresh || S.goal2 !== p.tg5 || S.pins.length >= 12)) { S.pins = []; S.goal2 = p.tg5; }
    S.marks = []; S.plan = plan(p); S.films = new Map(); S.rests = new Map(); S.cur = null; S.done = false; S.wait = 0.5; S.first = null; S.queue = [];
    for (let i = 0; i < S.plan[0].n; i++) S.queue.push(S.plan.map(m => [m, i]));
    if (p.setup === 'modify') { S.prev = S.prevD && !same(S.prevD, S.plan[0].d) && !fresh ? S.prevD : DSTART; S.old = throwMany(S.prev, 3, { seed: 900, target: 8 }); S.oldFilm = throwOne(S.prev, -1, { target: 8 }); S.oldC = { m: { d: S.prev, c: '#E6EBF2', name: 'before' }, run: S.oldFilm }; }
    if (p.setup === 'round2') mapStart(S); S.runFor = p.setup;
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.45, phi: 0.3, dist: 2, target: [0, 0, 0.4], fov: 0.72 }); S.cam.minDist = 0.3; S.cam.maxDist = 40; S.camFor = p.setup; S.cam2 = null; }
  }
  const flew = q => q.good && q.good < q.n ? ' (' + q.good + ' of ' + q.n + ' flew)' : '';
  const statOf = (S, m) => { const q = S.marks.filter(e => e.m === m), g = q.filter(e => e.x != null && e.kind !== 'crack'), xs = g.map(e => e.x), mean = xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length); return { n: q.length, good: g.length, mean, lo: Math.min(...xs), hi: Math.max(...xs), spread: xs.length ? Math.max(...xs) - Math.min(...xs) : 0, hits: q.filter(e => e.hit).length, near: q.filter(e => e.near && !e.hit).length, peak: Math.max(0, ...q.map(e => e.peak)), top: Math.max(0, ...q.map(e => e.top || 0)), bad: q.find(e => BAD[e.kind]) }; };
  function step(S, dt) {
    if (S.lift != null || waits()) return; S.ta += dt; if (S.p.setup === 'round2') mapStep(S); if (armed(S)) return;
    if (!S.cur) { if (!S.queue.length) { if (!S.done) finish(S); return; } S.wait -= dt; if (S.wait > 0) return; const q = S.queue.shift(); S.cur = q.map(([m, i]) => begin(S, m, i, i === 0 && (S.p.setup === 'model' || S.p.setup === 'modify' || S.p.setup === 'round1'))); const sw = Math.min(...S.cur.map(c => c.sw)); S.cur.forEach(c => { c.sw = sw; if (!S.films.has(c.m)) S.films.set(c.m, c); }); if (!S.first) S.first = S.cur[0]; }
    S.cur.forEach(c => { c.t += dt; }); if (S.cur.every(c => c.t >= throwEnds(c))) { S.cur.forEach(c => { const r = c.run; S.marks.push({ m: c.m, x: r.x, z: r.z, kind: r.kind, hit: r.hit, near: r.near, points: r.points, peak: r.peak, top: r.top || 0, v: r.v, climb: r.climb, tRel: r.tRel, ballJ: r.ballJ, E0: r.E0 }); S.last = c; }); S.cur = null; S.wait = 0.05; }
  }
  function finish(S) {
    S.done = true; const p = S.p; S.plan.forEach(m => { const q = statOf(S, m); S.log.push({ tab: p.setup, d: m.d, name: m.name, c: m.c, n: q.n, mean: q.good ? q.mean : null, spread: q.spread, hits: q.hits, bad: q.bad ? q.bad.kind : null, goal: goal(p) }); if (p.setup === 'round2') S.pins.push({ d: m.d, mean: q.good ? q.mean : 0, spread: q.spread, hits: q.hits, bad: q.bad }); }); if (S.log.length > 60) S.log.splice(0, S.log.length - 60);
    if (p.setup === 'modify') S.prevD = S.plan[0].d;
  }
  const changesOf = (a, b) => [['M', 'counterweight', v => v + ' kg'], ['split', 'arm split', v => f1(v) + ' to 1'], ['sling', 'sling', v => f0(v * 100) + ' cm'], ['release', 'release', v => f0(v) + '°']].filter(([k]) => Math.abs(a[k] - b[k]) > 1e-9).map(([k, n, f]) => n + ' ' + f(a[k]) + ' to ' + f(b[k]));

  /* ============================================================
     THE GYM AND THE MACHINES
     ============================================================ */
  const pointsOf = r => ({ tip: [r.tipX, r.tipY], tail: null, cw: [r.cwX, r.cwY], ball: [r.x, r.y] });
  /* everything one machine draws: the trebuchet, the fan of ghosts its film leaves, the string of balls in the air */
  function rig(K, m, y, x0) {
    const T = K.T, A = art(), g = K.group({ at: [x0 || 0, y || 0, 0] }), tb = A.trebuchet(K, { in: g, split: m.d.split, cw: m.d.M, colour: m.c }), N = 44, basic = (c, a) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: a, depthWrite: false, toneMapped: false });
    const ga = K.swarm(N, new T.BoxGeometry(1, 0.012, 0.012), basic('#F4D9A8', 0.30), { in: g, cast: false, order: 4 }), gs = K.swarm(N, new T.BoxGeometry(1, 0.0022, 0.0022), basic('#FFFFFF', 0.45), { in: g, cast: false, order: 4 }), gb = K.swarm(90, 0.0225, new T.MeshPhysicalMaterial({ color: '#FF7A6E', emissive: '#E23B34', emissiveIntensity: 0.5, roughness: 0.6 }), { in: g, cast: false, seg: 12 }), q = new T.Quaternion(), ax = new T.Vector3(0, 1, 0), H = TREB.H; tb.pin.rotation.y = 0;
    const bar = (sw, i, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); q.setFromAxisAngle(ax, -Math.atan2(dz, dx)); sw.at(i, (a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, [l, 1, 1], q); };
    /* c = the throw being shown, t = its own time (s); ghosts = leave the fan */
    const pose = (c, t, ghosts) => {
      const R = c.run, d = c.m.d, La = TREB.L * d.split / (1 + d.split), Lb = TREB.L - La, r = rowAt(R, t), held = R.tRel == null || t < R.tRel, th = r.arm, tail = [-Lb * Math.cos(th), H - Lb * Math.sin(th)]; tb.set(d.split, d.M); tb.pin.rotation.y = -(0.9 - d.release / 110); const fr = held ? 1 : Math.exp(-(t - R.tRel) * 9);
      tb.pose({ tip: [r.tipX, r.tipY], tail, cw: [r.cwX, r.cwY], ball: [r.x, r.y], pouch: held ? null : [r.tipX - Math.cos(th) * 0.10 + 0.05, r.tipY - d.sling * 0.80 * (1 - fr) + d.sling * 0.55 * fr], held });
      tb.ball.position.y = r.z || 0; tb.position.z = R.kind === 'crack' && t >= R.tCrack - 1e-6 ? 0 : 0; let n = 0, k = 0; if (ghosts) { const stop = R.tRel == null ? t : Math.min(t, R.tRel); for (let u = 0; u <= stop + 1e-9 && n < N; u += 0.02) { const e = rowAt(R, u), a = e.arm; bar(ga, n, [e.tipX, e.tipY], [-Lb * Math.cos(a), H - Lb * Math.sin(a)]); bar(gs, n, [e.tipX, e.tipY], [e.x, e.y]); n++; } for (let u = 0; u <= t + 1e-9 && k < 90; u += R.tRel != null && u >= R.tRel ? 0.04 : 0.02) { const e = rowAt(R, u); gb.at(k++, e.x, e.z || 0, e.y, u < (R.tRel || 9) ? 0.8 : 1); } } ga.done(n); gs.done(n); gb.done(k);
    };
    return { g, tb, pose, ball: tb.ball };
  }
  /* the state of the machines right now: the throw in the air, or the first film held at the moment of letting go */
  const restOf = (S, m) => { if (!S.rests.has(m)) S.rests.set(m, { c: begin(S, m, 0, false), t: 0 }); return S.rests.get(m); };
  const relOf = c => c.run.tRel != null ? c.run.tRel : c.stop != null ? c.stop : Math.min(c.run.tEnd, 0.6);
  const heldAt = (S, c) => ({ c, t: clamp(relOf(c) + (S.film != null && S.first ? S.film - relOf(S.first) : 0), 0, c.run.tEnd) });
  const showing = (S, m) => { const c = S.cur && S.cur.find(q => q.m === m); if (c) return { c, t: simT(c) }; const f = S.films.get(m); return f ? heldAt(S, f) : restOf(S, m); };
  /* on the film bench below the gym: only the slow throw moves it; the quick ones do not disturb the film */
  const filming = (S, m) => { const c = S.cur && S.cur.find(q => q.m === m && q.slow); if (c) return { c, t: simT(c) }; const f = S.films.get(m); return f ? heldAt(S, f) : restOf(S, m); };
  const benchOf = S => S.p.setup === 'modify' ? [S.oldC.m, S.plan[0]] : S.plan, benchX = n => n === 3 ? [-1.52, 0, 1.52] : n === 2 ? [-0.98, 0.98] : [0];
  function flagsIn(K, n) { const T = K.T, po = K.swarm(n, new T.CylinderGeometry(0.010, 0.010, 0.5, 6).rotateX(Math.PI / 2).translate(0, 0, 0.25), 'chrome'), fg = K.swarm(n, new T.ConeGeometry(0.075, 0.22, 3).rotateZ(-Math.PI / 2).scale(1, 0.12, 1).rotateX(Math.PI / 2).translate(0.12, 0, 0.43), 'gloss', { m: { color: '#FFFFFF' } }), ft = K.swarm(n, new T.CylinderGeometry(0.075, 0.085, 0.012, 20).rotateX(Math.PI / 2).translate(0, 0, 0.008), 'gloss', { m: { color: '#FFFFFF' } }), q = new T.Quaternion(); let last = ''; return Object.assign(list => { const key = list.length + '|' + (list.length ? list[list.length - 1].x : 0) + (list[0] ? list[0].c + list[0].x : ''); if (key === last) return; last = key; let k = 0; list.slice(-n).forEach(e => { if (e.x == null) return; po.at(k, e.x, e.y, 0); fg.at(k, e.x, e.y, 0); ft.at(k, e.x, e.y, 0); fg.tint(k, e.c); ft.tint(k, e.c); k++; }); [po, fg, ft].forEach(s => s.done(k)); }, { flat: on => { po.visible = fg.visible = !on; }, show: on => { [po, fg, ft].forEach(s => { s.visible = on; }); } }); }
  function banner(K, x, y) { const g = K.group({ at: [x, y, 0] }); K.box([4.3, 0.04, 1.75], 'plastic', { in: g, at: [0, 0, 3.0], m: { color: '#F5F1E4' } }); const s = K.screen(4.2, 1.65, { in: g, at: [0, -0.024, 3.0], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false }); s.paint('b', (c, W, H) => { c.fillStyle = '#F8F5EA'; c.fillRect(0, 0, W, H); c.fillStyle = '#1E4E8C'; c.fillRect(0, 0, W, H * 0.24); c.fillStyle = '#FFFFFF'; c.font = '700 ' + H * 0.15 + 'px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; c.fillText('THE JOB: into the basket, again and again', W * 0.03, H * 0.125); c.fillStyle = '#20262F'; c.font = '600 ' + H * 0.105 + 'px "IBM Plex Sans",sans-serif'; ['Good: lands in the basket, every time, with little weight', 'Limits: 60 cm arm · at most 2.5 kg · axle cracks at 250 N', 'Score: 10 in the basket, 5 within 1 m, 0 for the rest,', '            and 1 more for every 250 g not used'].forEach((t, i) => c.fillText(t, W * 0.03, H * (0.36 + i * 0.165))); }); return g; }
  function drawGym(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art(), two = p.setup === 'tradeoff', gx = goal(p), side = p.setup === 'round1' || p.setup === 'modify', BX = side ? benchX(benchOf(S).length) : [];
    const sc = G.scene(S, ['gym', p.setup, S.plan.length, S.plan.map(m => m.c).join()].join(), K => {
      const T = K.T; A.gym(K, { x0: side ? -14 : -7, x1: side ? 27 : 17, w: 9.5, h: 7.5 }); banner(K, 9.5, 4.66); K.box([side ? 41 : 24, 14, 0.02], 'wood', { at: [side ? 6.5 : 5, -11.76, -0.012], bevel: 0, cast: false, m: { color: '#A87038' } }); K.lamp('#FFF4E0', side ? 7 : 14, { at: [two ? 0.5 : 4, -2, 6.2] }); K.lamp('#FFF4E0', 10, { at: [-1, -2, 5.5] });
      for (let x = 0; x <= 14; x += 2) { const s = K.screen(0.62, 0.34, { at: [x + 0.42, -2.35, 0.006], rot: [0, 0, 0], px: 192, lit: false, clear: true }); s.paint(x, (c, W, H) => { c.fillStyle = '#1F3E78'; c.font = '700 ' + H * 0.92 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(x + ' m', W / 2, H * 0.55); }); }
      // the rope line: nobody in front, nobody behind
      const near = K.group(); [-2.6, 2.6].forEach(y => { const q = y < 0 ? near : K.root; for (let i = 0; i < 8; i++) { K.cyl(0.03, 0.8, 'gloss', { in: q, at: [-5 + i * 2.8, y, 0], m: { color: '#D8322C' } }); K.cyl(0.10, 0.02, 'castIron', { in: q, at: [-5 + i * 2.8, y, 0] }); if (i < 7) K.tube([[-5 + i * 2.8, y, 0.76], [-3.6 + i * 2.8, y, 0.60], [-2.2 + i * 2.8, y, 0.76]], 0.014, 'wood', { in: q, m: { color: '#E2C04A', map: null } }); } });
      const ms = S.plan.map(m => rig(K, m, m.y)), bench = side ? benchOf(S).map((m, i) => rig(K, m, 0, BX[i])) : [], aim = bench.map((b, i) => K.arrow('#7CF0B0', 0.012, { in: b.g })), bs = two ? [A.basket(K, { at: [8, -0.75, 0], colour: '#2F6FC4' }), A.basket(K, { at: [8, 0.75, 0], colour: '#E07A22' })] : [A.basket(K, { at: [8, 0, 0] })], fl = flagsIn(K, 90), old = K.swarm(60, 0.0675, new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.55, toneMapped: false }), { cast: false, seg: 10 }), path = K.swarm(200, 0.0675, new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), { cast: false, seg: 10 });
      return s => {
        const q = s.p, target = goal(q), wide = s.wide; near.visible = !side || !!wide; const big = wide && (side || two) ? 3 : 1; bs.forEach(b => { b.position.x = target; }); s.shown = s.shown || [];
        ms.forEach((m, i) => { m.g.visible = !side || !!wide; if (!m.g.visible) return; const w = showing(s, s.plan[i]); m.pose(w.c, w.t, !side); if (!side) s.shown[i] = w; m.ball.scale.setScalar(big); });
        // the film bench: every arm that was tried, side by side, each held at the moment its sling lets go
        if (side) benchOf(s).forEach((m, i) => { const b = bench[i]; b.g.visible = !wide; if (wide) return; const old = q.setup === 'modify' && i === 0, cur = s.cur && s.cur[0].slow ? s.cur[0] : null, w = old ? (cur ? { c: s.oldC, t: Math.min(simT(cur), s.oldFilm.tEnd) } : s.films.size ? heldAt(s, s.oldC) : { c: s.oldC, t: 0 }) : filming(s, m); b.pose(w.c, w.t, true); s.shown[i] = w; const R = w.c.run, on = R.tRel != null && w.t >= R.tRel - 0.004 && w.t < R.tRel + 0.12; if (on) { const a = R.climb * Math.PI / 180, l = 0.045 * R.v; aim[i].set([R.relX, -0.03, R.relY], [R.relX + Math.cos(a) * l, -0.03, R.relY + Math.sin(a) * l]); } aim[i].visible = on; });
        const inGym = !side || !!wide; fl.show(inGym); if (inGym) fl.flat(two && !wide); fl(s.marks.map(e => ({ x: e.x, y: (e.m.y || 0) + (e.z || 0), c: e.m.c }))); let k = 0; if (inGym && q.setup === 'modify') { const R = s.oldFilm; for (let u = R.tRel || 0; R.tRel != null && u <= R.tEnd && k < 60; u += 0.045) { const e = rowAt(R, u); old.at(k++, e.x, 0.02, e.y); } } old.done(k); old.visible = k > 0;
        k = 0; if (side && wide) s.plan.forEach(m => { const c = s.cur ? s.cur.find(z => z.m === m) : s.films.get(m); if (c && c.run.tRel != null) for (let u = c.run.tRel; u <= (s.cur ? simT(c) : c.run.tEnd) && k < 200; u += 0.045) { const e = rowAt(c.run, u); path.at(k, e.x, (m.y || 0) + (e.z || 0), e.y); path.tint(k++, s.plan.length > 1 ? m.c : '#FF6A5C'); } }); path.done(k); path.visible = k > 0;
      };
    }, { focus: [2.4, 0, 0.5], radius: 5.2, env: 0.62, key: 1.9, light: [-0.45, -0.7, 1.3], frame: side ? [[-1.0, -0.9, 0], [11.4, 0.9, p.setup === 'round1' ? 4.6 : 4.1]] : two ? [[-0.9, -1.4, 0], [11.5, 1.4, 3.6]] : [[-0.72, -0.12, 0], [0.62, 0.12, 1.18]], view: side ? { theta: -1.50, phi: 0.13 } : two ? { theta: -1.36, phi: 0.38 } : { theta: -1.40, phi: 0.12 } });
    const xs = S.marks.filter(e => e.x != null && e.x > 0).map(e => e.x), x0 = Math.max(0.6, Math.min(gx - 4, ...xs.map(x => x - 1))), x1 = Math.max(gx + 1.2, ...xs.map(x => x + 0.6));
    const V = side ? A.split(S, g, sc, { theta: -1.50, phi: 0.08, stack: 'always', low: g.w >= 640 && g.w < 900 ? 0.46 : 0.51, cap: S.film != null || S.done ? 'the film: drag the gold ring along it' : S.p.setup === 'modify' ? 'close-up: the machine before the change, and now' : 'close-up: the first throw, in slow motion', box: [[BX[0] - 0.92, -0.1, 0.0], [BX[BX.length - 1] + (BX.length > 1 ? 1.05 : 0.80), 0.1, 1.34]] })
      : two ? A.split(S, g, sc, { theta: g.w < 520 ? -Math.PI / 2 : Math.PI, phi: 1.52, along: g.w >= 520, flat: true, stack: true, low: 0.40, cap: 'from the roof: where they landed', box: [[gx - 2.1, -1.45, 0], [gx + 2.1, 1.45, 0.1]] }) : A.split(S, g, sc, { theta: Math.PI + 0.06, phi: 0.30, along: true, cap: 'down the gym', box: [[x0, -1.0, g.w >= 640 && g.w < 900 ? -1.5 : 0], [x1, 1.0, 2.0]] });
    return V;
  }

  /* ============================================================
     WHAT EACH TAB SAYS AND LETS THE HAND DO
     ============================================================ */
  const curKind = S => { const c = S.cur && S.cur[0]; return c ? c.run : null; };
  function draw(S, g) { S.p.setup === 'round2' ? drawMap(S, g) : drawFloor(S, g); }
  /* a line of small print on the picture itself, in the corner of one view */
  function note(g, r, text, left) { const x = g.ctx; x.save(); x.font = '600 11px "IBM Plex Sans",sans-serif'; const w = x.measureText(text).width + 12; x.fillStyle = 'rgba(9,13,23,.78)'; const X = left ? r.x + 4 : r.x + r.w - w - 4; x.fillRect(X, r.y + r.h - 22, w, 18); x.fillStyle = '#C6D2E6'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(text, X + 6, r.y + r.h - 12.5); x.restore(); }
  const machineLabel = d => d.M + ' kg · ' + (d.split % 1 ? f1(d.split) : d.split) + ' to 1';
  function drawFloor(S, g) {
    const p = S.p, G = gl(), K0 = kit(), V = drawGym(S, g), nar = g.w < 640, L1 = [], L2 = [], c = S.cur && S.cur[0], t = c ? simT(c) : 0, R = c && c.run, tab = p.setup, stats = S.plan.map(m => statOf(S, m)), total = S.plan.reduce((a, m) => a + m.n, 0), done = S.done, n = S.marks.length + (c ? S.cur.length : 0), side = tab === 'round1' || tab === 'modify';
    const w = S.shown && S.shown[tab === 'modify' ? 1 : 0], film = w && w.c.run, F0 = film && film.tRel;
    if (tab === 'model') { if (!c || t === 0) L1.push({ at: [0.07, -0.06, 0.40], text: p.M1 + ' kg counterweight', side: 'r', r: 10 }); if (c && c.slow && t > 0.02) L1.push(t < R.tRel ? { at: [rowAt(R, t).x, 0, rowAt(R, t).y], text: rowAt(R, t).v.toFixed(1) + ' m/s', side: 't', r: 6 } : { at: [R.relX, 0, R.relY], text: 'the sling let go here', side: 'l', r: 6 }); stats.forEach(q => { if (q.good > 1 && done) L2.push({ at: [q.mean, 0, 0.4], text: 'average ' + mt(q.mean), sub: nar ? null : 'spread ' + mt(q.spread), side: 'r', colour: '#FFC98A' }); }); L2.push({ at: [8, 0, 0.35], text: nar ? 'basket' : 'the basket, 8 m', side: 't' }); }
    if (side) {
      S.plan.forEach((m, i) => { const q = stats[i]; if (q.n) L1.push({ at: [q.good ? q.mean : 0.2, m.y || 0, 0.45], text: q.good ? mt(q.mean) : BAD[q.bad.kind], side: 'b', r: 5, colour: m.c }); }); if (tab === 'modify') L1.push({ at: [S.old.bad === S.old.n ? 0.2 : S.old.mean, 0, 0.1], text: mt(S.old.mean), side: 'b', r: 5 }); if (!(nar && done)) L1.push({ at: [8, 0, 0.34], text: 'basket', side: 't' });
      const B = benchOf(S), X = benchX(B.length), hi = tab === 'modify' ? 1 : 0, wh = S.shown && S.shown[hi]; S.hx = X[hi];
      B.forEach((m, i) => { const z = S.shown && S.shown[i]; if (!z) return; const r2 = z.c.run, at0 = r2.tRel != null && Math.abs(z.t - r2.tRel) < 0.012 && S.films.size; L2.push({ at: [X[i] + 0.06, -0.10, 0.40], text: tab === 'modify' ? (i ? 'now' : 'before') : m.name, sub: tab === 'round1' ? (g.w < 520 || !S.films.size ? null : 'weight drops ' + f0(r2.drop * 100) + ' cm') : at0 && !nar ? f0(r2.climb) + '° up, ball got ' + r2.ballJ.toFixed(1) + ' J' : null, side: 'r', r: 14, colour: m.c }); });
      if (wh && wh.c.run.tRel != null && (done || S.film != null)) { const R1 = wh.c.run, e = rowAt(R1, wh.t); G.handle(g, S, [X[hi] + e.x, -0.05, e.y], 'film', { cam: V.cam, r: 11 }); const dt = R1.tRel - wh.t; if (Math.abs(dt) >= 0.012) L2.push({ at: [X[hi] + e.x, 0, e.y], text: dt > 0 ? f0(dt * 1000) + (nar ? ' ms before' : ' thousandths of a second before it lets go') : 'flying', side: 'l', r: 14 }); }
    }
    if (tab === 'tradeoff') { S.plan.forEach((m, i) => { const q = stats[i]; L1.push({ at: [0, m.y, 0.62], text: m.name, sub: nar ? null : m.d.M + ' kg', side: 't', colour: i ? '#FFC07A' : '#8FBDF7' }); if (q.n) L1.push({ at: [goal(p), m.y, 0.36], text: q.hits + ' of ' + q.n, side: 't', colour: i ? '#FFC07A' : '#8FBDF7' }); }); }
    if (armed(S)) { const X = side ? benchX(benchOf(S).length) : [0], hi = tab === 'modify' ? 1 : 0, at = [(side ? X[hi] : 0) - 0.46, (side ? 0 : S.plan[0].y || 0) - 0.12, 0.10]; G.handle(g, S, at, 'trig', side ? { cam: V.cam } : undefined); (side ? L2 : L1).push({ at, text: S.plan.length > 1 ? 'pull all the triggers' : 'pull the trigger', side: 't', r: 16, colour: '#FFD36B' }); }
    G.labels(g, S, L1, { rect: V.a }); G.labels(g, S, L2, { rect: V.b, cam: V.cam }); if (side || tab === 'tradeoff') note(g, V.a, 'balls drawn 3 × larger', side); if (tab === 'model' && c && c.slow) account3(S, g, V, nar, w);
    header3(S, g, K0, { c, t, R, stats, total, n, done, film, F0, w });
  }
  /* who has the counterweight's energy, moment by moment */
  function account3(S, g, V, nar, w) { const e = rowAt(w.c.run, w.t), E0 = w.c.run.E0, side = false; art().account(g, [['counterweight, still up', e.left, '#7CC8FF'], ['counterweight moving', e.cwMove, '#C9A2FF'], ['arm', e.armLift + e.armMove, '#D8B36A'], ['ball', e.ballLift + e.ballMove, '#7CF0B0'], ['warmth', e.warm, '#FF9A52']], E0, Object.assign({ f: v => v.toFixed(2) + ' J', full: 'total ' + E0.toFixed(1) + ' J' }, { x: V.b.x + (nar ? 1 : 8), y: V.b.y + V.b.h - (nar ? 15 : 19) * ([e.left, e.cwMove, e.armLift + e.armMove, e.ballLift + e.ballMove, e.warm].filter(q => q > E0 * 1e-5).length + 1) - (nar ? 32 : 40) - 8 })); }
  function header3(S, g, K0, q) {
    const p = S.p, { c, t, R, stats, total, n, done, film } = q, tab = p.setup, a = stats[0], slow = c && c.slow, all3 = S.plan.length === 3, nth = all3 ? Math.ceil(n / 3) : Math.min(total, n), tot = all3 ? S.plan[0].n : total;
    const live = !c ? null : t <= 0 ? 'Throw ' + nth + ' of ' + tot + ': winched down and ready' : R.kind === 'crack' && t >= c.stop - 1e-6 ? 'Crack: the axle took ' + f0(Math.max(250, R.peak)) + ' N' : R.tRel != null && t < R.tRel || R.tRel == null && t < c.stop ? (slow ? 'The weight falls, the arm swings: the sling has not let go yet' : 'Throw ' + nth + ' of ' + tot) : R.tRel == null ? cap(BAD[R.kind]) : slow && !all3 ? 'Let go at ' + R.v.toFixed(1) + ' m/s, ' + f0(R.climb) + '° up: flying' : 'Throw ' + nth + ' of ' + tot + (all3 ? ', all three together' : ''), sub0 = slow ? 'the swing is shown ' + f0(c.sw) + ' times slower' : 'every throw keeps its flag';
    if (tab === 'model') return K0.header(g, done ? (a.good === 1 && a.n === 1 ? 'One throw: ' + mt(a.mean) + '. One throw cannot show a spread' : a.good ? 'Throws: ' + a.n + ', average ' + mt(a.mean) + flew(a) + ', spread ' + mt(a.spread) : cap(BAD[a.bad.kind])) : live || 'One machine, ' + total + (total === 1 ? ' throw' : ' throws') + ', nothing changed in between', done ? 'the sling never slips off its pin at quite the same instant' : c ? sub0 : p.M1 + ' kg, arm 4 to 1, sling 42 cm');
    if (tab === 'round1') return K0.header(g, done ? S.plan.map((m, i) => m.name + ': ' + (stats[i].good ? mt(stats[i].mean) + flew(stats[i]) : BAD[stats[i].bad.kind])).join(' · ') : live || (p.r1 === 'three' ? 'Three places for the axle, three throws each' : 'Your own design, three throws'), done ? (stats.some(s => s.hits) ? 'some went in' : 'nobody in the basket yet: now we know which way to go') : c ? sub0 : p.M2 + ' kg, arm 60 cm, sling ' + p.sl2 + ' cm');
    if (tab === 'modify') { const ch = changesOf(S.prev, S.plan[0].d); return K0.header(g, done ? (a.good ? (ch.length === 1 ? 'One change, ' + ch[0] + ': ' + mt(S.old.mean) + ' became ' + mt(a.mean) + flew(a) : ch.length ? ch.length + ' changes at once: ' + mt(S.old.mean) + ' became ' + mt(a.mean) + flew(a) + ', but which one did it?' : 'Nothing changed: ' + mt(a.mean) + ', only luck differs') : cap(BAD[a.bad.kind])) : live || (S.oldFilm.climb == null ? 'Before: ' + BAD[S.oldFilm.kind] : 'Before: it left ' + upWord(S.oldFilm.climb) + ' (' + f0(S.oldFilm.climb) + '°) and landed at ' + mt(S.old.mean)), done ? (film && film.ballJ ? 'the ball got ' + film.ballJ.toFixed(1) + ' J of the ' + film.E0.toFixed(1) + ' J; before, ' + (S.oldFilm.ballJ || 0).toFixed(1) + ' J of ' + S.oldFilm.E0.toFixed(1) + ' J' : 'a throw that fails still tells you something') : c ? sub0 : 'white balls: the throw before the change'); }
    const [b, o] = stats; return K0.header(g, done ? (b.good && o.good && Math.abs(b.mean - o.mean) < 0.5 ? 'Nearly the same average. ' : !b.good || !o.good ? '' : 'Averages ' + mt(b.mean) + ' and ' + mt(o.mean) + '. ') + 'Blue ' + b.hits + ' in 10, Orange ' + o.hits + ' in 10' : S.marks.length || c ? 'Throw ' + Math.min(10, a.n + (c ? 1 : 0)) + ' of 10: Blue ' + b.hits + ', Orange ' + o.hits + ' in the basket' : 'Two machines, ten throws each, one basket at ' + p.tg4 + ' m', done ? 'Blue’s throws are spread over ' + mt(b.spread) + ', Orange’s over ' + mt(o.spread) : 'same basket, same gym: only the machines differ');
  }
  function onDrag(S, e) {
    const G = gl(); if (e.id === 'film' && S.first) { const R = S.first.run; if (R.tRel != null && (e.phase === 'move' || e.phase === 'start')) { let best = R.tRel, bd = 1e9; for (let u = 0; u <= Math.min(R.tEnd, R.tRel + 0.10); u += 0.004) { const r = rowAt(R, u), q = G.at(S, [(S.hx || 0) + r.x, -0.05, r.y], S.cam2), d = Math.hypot(q.x - e.x, q.y - e.y) + (S.film != null ? Math.abs(u - S.film) * 60 : 0); if (d < bd) { bd = d; best = u; } } S.film = Math.abs(best - R.tRel) < 0.008 ? R.tRel : best; } }
    if (e.id === 'trig' && e.phase === 'start') S.trig = true;
    if (e.id === 'peg') pegDrag(S, e);
  }

  /* ============================================================
     ROUND TWO — the landscape of designs
     ============================================================ */
  const MAP = { w: 1.7, d: 1.1, z: 0.78, k: 0.045, nr: 25, nm: 17, x: -0.2, y: -1.35 }, RELS = Array.from({ length: 25 }, (_, i) => i * 4), MASS = Array.from({ length: 17 }, (_, i) => 0.5 + i * 0.125);
  const mapX = r => MAP.x + (r / 96 - 0.5) * MAP.w, mapY = M => MAP.y + ((M - 0.5) / 2 - 0.5) * MAP.d;
  function mapStart(S) { const p = S.p, key = p.sp5 + '|' + p.sl5; if (S.map && S.map.key === key) return; S.map = { key, rows: [], base: { split: p.sp5, sling: p.sl5 / 100 } }; }
  function mapStep(S) { const m = S.map; if (m && m.rows.length < MAP.nm) m.rows.push(mapRow(Object.assign({ M: MASS[m.rows.length] }, m.base), RELS, S.p.tg5)); }       // one row of the landscape at a time
  const mapAt = (S, r, M) => { const m = S.map, u = clamp(r / 4, 0, MAP.nr - 1.001), v = clamp((M - 0.5) / 0.125, 0, MAP.nm - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (jj, ii) => { const c = m.rows[jj] && m.rows[jj][ii]; return c && c.R != null ? Math.max(-2, c.R) : 0; }; return (q(j, i) * (1 - a) + q(j, i + 1) * a) * (1 - b) + (q(j + 1, i) * (1 - a) + q(j + 1, i + 1) * a) * b; };
  const pinsHere = S => (S.pins || []).filter(q => Math.abs(q.d.split - S.p.sp5) < 1e-9 && Math.abs(q.d.sling * 100 - S.p.sl5) < 1e-6);
  const clearAt = (S, r, M) => pinsHere(S).reduce((c, q) => Math.max(c, 1 - sm((Math.hypot((r - q.d.release) / 15, (M - q.d.M) / 0.32) - 0.65) / 0.55)), 0);
  function drawMap(S, g) {
    const p = S.p, G = gl(), K0 = kit(), A = art(), zR = R => MAP.z + 0.03 + Math.max(0, R) * MAP.k;
    const sc = G.scene(S, 'map', K => {
      const T = K.T; A.gym(K, { x0: -7, x1: 17, w: 9.5, h: 7.5 }); banner(K, 9.5, 4.66); K.lamp('#FFF4E0', 14, { at: [4, -2, 6.2] }); const m = rig(K, S.plan[0], 0.55), bs = A.basket(K, { at: [12, 0.55, 0] }), fl = flagsIn(K, 90);
      // the table, a frame round the map, its two scales
      K.box([MAP.w + 0.26, MAP.d + 0.26, 0.05], 'wood', { at: [MAP.x, MAP.y, MAP.z - 0.03], bevel: 0.008, m: { color: '#C79A60' } }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => K.box([0.07, 0.07, MAP.z - 0.05], 'wood', { at: [MAP.x + a * (MAP.w / 2 + 0.05), MAP.y + b * (MAP.d / 2 + 0.05), (MAP.z - 0.05) / 2], m: { color: '#A67C4A' } }));
      const sX = K.screen(MAP.w, 0.15, { at: [MAP.x, MAP.y - MAP.d / 2 - 0.186, MAP.z - 0.050], rot: [0.75, 0, 0], px: 1400, lit: false }), sY = K.screen(MAP.d, 0.105, { at: [MAP.x - MAP.w / 2 - 0.062, MAP.y, MAP.z - 0.004], rot: [0, 0, Math.PI / 2], px: 1000, lit: false }); const tk = (s, lab, vals) => s.paint(lab, (x, W, H) => { x.fillStyle = '#F6F1E2'; x.fillRect(0, 0, W, H); x.fillStyle = '#1C2430'; x.font = '700 ' + H * 0.42 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; vals.forEach(([v, u]) => { x.textAlign = u < 0.03 ? 'left' : u > 0.97 ? 'right' : 'center'; x.fillRect(u * W - 1.5, 0, 3, H * 0.14); x.fillText(v, u * W, H * 0.36); }); x.textAlign = 'center'; x.fillText(lab, W / 2, H * 0.76); }); tk(sX, 'sling lets go: late (0) to early (96 degrees)', [0, 20, 40, 60, 80].map(v => [v, v / 96])); tk(sY, 'counterweight (kg)', [0.5, 1, 1.5, 2, 2.5].map(v => [v, (v - 0.5) / 2]));
      const nx = 60, ny = 40, geo = new T.PlaneGeometry(MAP.w, MAP.d, nx, ny), P = geo.attributes.position, C = new T.BufferAttribute(new Float32Array(P.count * 3), 3); geo.setAttribute('color', C); const land = K.mesh(geo, 'matt', { at: [MAP.x, MAP.y, 0], m: { color: '#FFFFFF', vertexColors: true, roughness: 0.85 } }), col = new T.Color(), ramp = [[0, '#39547A'], [3, '#3F7F9A'], [6, '#5FA56A'], [9, '#C9BE5A'], [12, '#E08A3C'], [15, '#D8483A']].map(([v, c]) => [v, new T.Color(c)]), mist = new T.Color('#C9D2DC'); let last = '';
      const fog = K.swarm(420, 0.055, new T.MeshPhysicalMaterial({ color: '#E8EEF4', transparent: true, opacity: 0.42, roughness: 1, depthWrite: false }), { cast: false, seg: 12, order: 4 }), pins = K.swarm(16, new T.CylinderGeometry(0.004, 0.004, 1, 8).rotateX(Math.PI / 2).translate(0, 0, 0.5), 'chrome'), heads = K.swarm(16, 0.020, 'gloss', { m: { color: '#FFFFFF' } }), sp = K.swarm(16, new T.CylinderGeometry(0.009, 0.009, 1, 10).rotateX(Math.PI / 2), 'gloss', { m: { color: '#FFFFFF' } }), peg = K.group(); K.cyl(0.005, 0.75, 'chrome', { in: peg }); K.lathe([[0, 0], [0.028, 0.05], [0.020, 0.075], [0, 0.082]], 'gloss', { in: peg, at: [0, 0, 0.75], m: { color: '#FFD36B' } });
      return s => {
        const q = s.p, d = s.plan[0].d, w = showing(s, s.plan[0]); m.pose(w.c, w.t, true); s.shown = [w]; bs.position.x = q.tg5; fl(s.marks.map(e => ({ x: e.x, y: 0.55 + (e.z || 0), c: e.m.c }))); const lift = s.lift || { re: q.re5, M: q.M5 }; peg.position.set(mapX(lift.re), mapY(lift.M), MAP.z);
        const L0 = pinsHere(s), key = s.map.key + s.map.rows.length + '|' + L0.length + '|' + (s.pins || []).length + q.tg5; if (key !== last) { last = key; for (let i = 0; i < P.count; i++) { const r = (P.getX(i) / MAP.w + 0.5) * 96, M = (P.getY(i) / MAP.d + 0.5) * 2 + 0.5, c = clearAt(s, r, M), R = mapAt(s, r, M); P.setZ(i, zR(0) + Math.max(0, R) * MAP.k * c); let k = 0; while (k < ramp.length - 2 && R > ramp[k + 1][0]) k++; col.copy(ramp[k][1]).lerp(ramp[k + 1][1], clamp((R - ramp[k][0]) / (ramp[k + 1][0] - ramp[k][0]), 0, 1)); if (Math.abs(R - q.tg5) < 0.22) col.set('#FFFFFF'); col.lerp(mist, 1 - c); C.setXYZ(i, col.r, col.g, col.b); } P.needsUpdate = C.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
          let n = 0; L0.slice(-16).forEach(b => { const x = mapX(b.d.release), y = mapY(b.d.M), h = zR(b.mean); pins.at(n, x, y, MAP.z, [1, 1, h - MAP.z + 0.05]); heads.at(n, x, y, h + 0.06); heads.tint(n, b.hits >= 2 ? '#4FD08A' : b.bad ? '#E0452E' : '#F4F4F0'); sp.at(n, x, y, h, [1, 1, Math.max(0.004, b.spread * MAP.k)]); sp.tint(n, '#22262D'); n++; }); [pins, heads, sp].forEach(z => z.done(n)); }
        let n = 0; for (let i = 0; i < 28; i++) for (let j = 0; j < 15; j++) { const r = (i + A.hsh(i * 15 + j, 1)) / 28 * 96, M = 0.5 + (j + A.hsh(i * 15 + j, 2)) / 15 * 2, c = clearAt(s, r, M); if (c > 0.6) continue; const b = 0.9 + 0.8 * A.hsh(i * 15 + j, 3); fog.at(n++, mapX(r) + 0.015 * Math.sin(s.ta * 0.4 + i), mapY(M) + 0.012 * Math.cos(s.ta * 0.33 + j), MAP.z + 0.05 + 0.03 * A.hsh(i * 15 + j, 4), [b * (1 - c), b * (1 - c), b * 0.55 * (1 - c)]); } fog.done(n);
      };
    }, { focus: [0, -0.8, 0.6], radius: 2.6, env: 0.62, key: 2.0, light: [-0.5, -0.7, 1.2], frame: [[MAP.x - MAP.w / 2 - 0.14, MAP.y - MAP.d / 2 - 0.12, MAP.z - 0.12], [MAP.x + MAP.w / 2 + 0.14, 0.6, 1.62]], view: { theta: -1.38, phi: 0.52 } });
    const V = A.split(S, g, sc, { theta: Math.PI + 0.06, phi: 0.30, along: true, cap: 'down the gym', box: [[Math.max(0.8, p.tg5 - 5.5), -0.55, 0], [p.tg5 + 1.4, 1.65, 2.3]] }), nar = g.w < 640, d = S.plan[0].d, L = [], st = statOf(S, S.plan[0]), c = S.cur && S.cur[0], t = c ? simT(c) : 0, lift = S.lift || { re: p.re5, M: p.M5 }, all = (S.pins || []).length, here = pinsHere(S);
    G.handle(g, S, [mapX(lift.re), mapY(lift.M), MAP.z + 0.80], 'peg'); if (S.lift || !S.done) L.push({ at: [mapX(lift.re), mapY(lift.M), MAP.z + 0.80], text: 'next: release ' + f0(lift.re) + '°, ' + (+lift.M.toFixed(3)) + ' kg', side: 't', r: 8, colour: '#FFD36B' });
    here.slice(nar ? -2 : -5).forEach(b => L.push({ at: [mapX(b.d.release), mapY(b.d.M), zR(b.mean) + 0.06], text: b.bad && !b.mean ? BAD[b.bad.kind] : mt(b.mean), sub: nar ? null : b.hits + ' of 3 in', side: 'r', colour: b.hits >= 2 ? '#8DF0B4' : null })); G.labels(g, S, L, { rect: V.a });
    const M2 = [{ at: [p.tg5, 0.55, 0.36], text: nar ? 'basket' : 'basket, ' + p.tg5 + ' m', side: 't' }]; if (S.done && st.good) M2.push({ at: [st.mean, 0.55, 0.5], text: mt(st.mean), side: 'r', colour: '#8DF0B4' }); G.labels(g, S, M2, { rect: V.b, cam: V.cam });
    if (armed(S)) { const at = [-0.46, 0.43, 0.10]; G.handle(g, S, at, 'trig'); G.labels(g, S, [{ at, text: 'pull the trigger', side: 'r', r: 14, colour: '#FFD36B' }], { rect: V.a }); }
    const say = machineLabel(d) + ', release ' + f0(d.release) + '°';
    K0.header(g, S.lift ? 'Next design: release ' + f0(lift.re) + '°, ' + (+lift.M.toFixed(3)) + ' kg' : S.done ? 'Design ' + all + ': ' + (st.good ? mt(st.mean) + ', ' + st.hits + ' of 3 in the basket' : BAD[st.bad.kind]) : c ? (t <= 0 ? 'The machine is rebuilt: ' + say : 'Throw ' + (S.marks.length + 1) + ' of 3') : 'New job: the basket is at ' + p.tg5 + ' m. The map of designs is under fog', S.done ? (all >= 12 ? '12 designs: this term’s gym time is used up. The next test starts a new term, with fresh fog' : st.hits >= 2 ? (st.spread < 0.3 ? 'a winner on a hilltop: the pin can slip and the ball still lands in' : 'a hit, but on a slope: spread ' + mt(st.spread) + ', so the next throw may miss. Look for level ground') : 'white line: where it would reach ' + p.tg5 + ' m · ' + (12 - all) + ' designs left') : say + ' · height of the land = how far it throws');
  }
  function pegDrag(S, e) {
    const G = gl(), z = MAP.z + 0.80, a = G.at(S, [mapX(0), mapY(0.5), z]), x = G.at(S, [mapX(96), mapY(0.5), z]), y = G.at(S, [mapX(0), mapY(2.5), z]), w = G.at(S, [mapX(96), mapY(2.5), z]); if (e.phase === 'start') { S.lift = { re: S.p.re5, M: S.p.M5 }; S.moved = false; return; }
    if (e.phase === 'move') { let b = null, bd = 1e9; const f = (u, v) => ({ x: (a.x * (1 - u) + x.x * u) * (1 - v) + (y.x * (1 - u) + w.x * u) * v, y: (a.y * (1 - u) + x.y * u) * (1 - v) + (y.y * (1 - u) + w.y * u) * v }); for (let i = 0; i <= 48; i++) for (let j = 0; j <= 40; j++) { const q = f(i / 48, j / 40), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; b = [i * 2, 0.5 + j * 0.05]; } } S.lift = { re: b[0], M: Math.round(b[1] * 40) / 40 }; S.moved = true; }
    if (e.phase === 'end') { const l = S.lift; S.lift = null; if (S.moved && l) { S.p.re5 = l.re; S.p.M5 = l.M; if (!S.t) S.t = 1e-3; setup(S); } }
  }

  /* ============================================================
     GRAPHS, READOUTS, WORDS
     ============================================================ */
  const WH = '#E8EEF8', GR = '#7CF0B0', BL2 = '#7CC8FF', OR = '#FFB45A', plotIt = (g, o) => art().plotIt(g, o);
  const dotsOf = S => S.marks.map((e, i) => [i, e]).filter(q => q[1].x != null);
  const PLOT1 = {
    model(S, g) { const T = 8, q = statOf(S, S.plan[0]); plotIt(g, { x: [0.5, Math.max(5, S.p.n1) + 0.5], y: [Math.min(-1, Math.floor((q.good ? q.lo : 0) - 1)), Math.max(9, (q.good ? q.hi : 0) + 1)], xl: 'throw number', yl: 'lands at (m)', h: [[T, GR]], lines: S.done && q.good > 1 ? [[[[0.5, q.mean], [S.p.n1 + 0.5, q.mean]], OR, [5, 4], 1.8]] : [], dots: dotsOf(S).map(([i, e]) => [i + 1, e.x, OR]), tags: [[0.6, T, 'the basket', 'left', GR, -8]], xf: v => Math.abs(v - Math.round(v)) < 0.01 ? f0(v) : '' }); },
    round1(S, g) { plotIt(g, { x: [1.5, 6.5], y: [-3, 13], xl: 'throwing side ÷ weight side', yl: 'lands at (m)', h: [[8, GR]], dots: S.marks.filter(e => e.x != null).map(e => [e.m.d.split, e.x, e.m.c]), tags: [[6.4, 8, 'the basket', 'right', GR, -8]] }); },
    modify(S, g) { const f = (R, t) => R && R.tRel != null ? R.rows.filter((r, i) => r.t >= R.tRel && r.t <= t && i % 8 === 0).map(r => [r.x, r.y]) : [], c = S.cur ? S.cur[0] : S.first; plotIt(g, { x: [-2, 13], y: [0, 5.5], xl: 'along the gym (m)', yl: 'height (m)', key: [{ c: WH, label: 'before', dash: [4, 3] }, { c: OR, label: 'after' }], lines: [[f(S.oldFilm, 9), WH, [5, 4], 1.8], [c ? f(c.run, S.cur ? simT(c) : 9) : [], OR]] }); },
    tradeoff(S, g) { const lo = Math.min(5, ...S.marks.filter(e => e.x != null).map(e => e.x - 0.5)), hi = Math.max(11, S.p.tg4 + 1.5, ...S.marks.filter(e => e.x != null).map(e => e.x + 0.5)); plotIt(g, { x: [lo, hi], y: [0, 3], xl: 'lands at (m)', yl: '', key: [{ c: BL2, label: 'Blue', dot: true }, { c: OR, label: 'Orange', dot: true }], areas: [[[[S.p.tg4 - 0.3, 3], [S.p.tg4 + 0.3, 3]], 0, '#2F9E6A']], dots: S.marks.filter(e => e.x != null).map((e, i) => [e.x, (e.m === S.plan[0] ? 2 : 1) + (i % 5 - 2) * 0.10, e.m === S.plan[0] ? BL2 : OR]), yf: () => '' }); },
    round2(S, g) { const h = pinsHere(S); plotIt(g, { x: [0, 96], y: [0, 16], xl: 'release setting (degrees before straight)', yl: 'lands at (m)', h: [[S.p.tg5, GR]], lines: h.map(b => [[[b.d.release, b.mean - b.spread / 2], [b.d.release, b.mean + b.spread / 2 + 0.001]], WH, null, 5]), dots: h.map(b => [b.d.release, b.mean, b.hits >= 2 ? GR : OR]), tags: [[95, S.p.tg5, 'the basket', 'right', GR, -8]] }); }
  };
  /* the notebook page: every machine tried here, what it did, and what that proves */
  function drawLog(S, g) {
    const x = g.ctx, T = g.theme, W = g.w, H = g.h, nar = W < 460, now = { d: S.plan[0].d, live: true }, rows = S.log.filter(e => e.tab === S.p.setup).slice(-Math.max(3, Math.floor((H - 40) / 22))), cols = nar ? [0.02, 0.42, 0.62, 0.80] : [0.02, 0.40, 0.56, 0.70, 0.83]; x.save(); x.textBaseline = 'middle'; x.font = '600 11px "IBM Plex Sans",sans-serif'; x.fillStyle = T['text-3']; ['machine', 'average', 'spread', 'baskets', nar ? '' : 'spare weight'].forEach((t, i) => t && x.fillText(t, W * cols[i], 14)); x.fillStyle = 'rgba(150,170,210,.25)'; x.fillRect(W * 0.02, 24, W * 0.96, 1);
    if (!rows.length) { x.fillStyle = T['text-3']; x.textAlign = 'center'; x.fillText('every machine you test is written down here', W / 2, H / 2); x.restore(); return; }
    rows.forEach((e, i) => { const y = 38 + i * 22, d = e.d; x.font = '500 ' + (nar ? 10 : 11.5) + 'px "IBM Plex Mono",monospace'; x.fillStyle = e.c; x.fillRect(W * 0.02, y - 4, 7, 8); x.fillStyle = T['text-2']; x.fillText(d.M + ' kg  ' + (d.split % 1 ? f1(d.split) : d.split) + ':1  ' + f0(d.sling * 100) + ' cm  ' + (d.release % 1 ? f1(d.release) : f0(d.release)) + '°', W * 0.02 + 12, y, W * (cols[1] - 0.05)); if (e.mean == null) { x.fillStyle = '#FF9A8C'; x.fillText(BAD[e.bad], W * cols[1], y, W * 0.5); return; } x.fillText(mt(e.mean), W * cols[1], y); x.fillText(mt(e.spread), W * cols[2], y); x.fillStyle = e.hits ? GR : T['text-2']; x.fillText(e.hits + ' of ' + e.n, W * cols[3], y); if (!nar) { x.fillStyle = T['text-2']; x.fillText(f0(Math.max(0, 2500 - d.M * 1000)) + ' g', W * cols[4], y); } }); x.restore();
  }
  /* what Blue and Orange gained and paid, each line taken from the throws */
  function drawTrade(S, g) {
    const x = g.ctx, T = g.theme, W = g.w, H = g.h; x.save(); x.textBaseline = 'middle'; const [b, o] = S.plan.map(m => statOf(S, m)), pb = S.plan[0].d, po = S.plan[1].d; if (!S.done) { x.fillStyle = T['text-3']; x.font = '500 12px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.fillText('fills in when both have thrown ten', W / 2, H / 2); x.restore(); return; }
    const mb = S.trade && S.trade.k === JSON.stringify([pb, po]) ? S.trade : (S.trade = { k: JSON.stringify([pb, po]), b: machine(pb).best().R || 0, o: machine(po).best().R || 0 }), R = [['in the basket', b.hits, o.hits, v => v + ' of 10', 1], ['spread', b.spread, o.spread, mt, 0], ['counterweight', pb.M, po.M, v => v + ' kg', 0], ['push on the axle', b.peak, o.peak, v => f0(v) + ' N', 0], ['highest point', b.top, o.top, mt, 0], ['could reach, at best', mb.b, mb.o, mt, 1]]; x.font = '700 12px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.fillStyle = BL2; x.fillText('Blue', W * 0.70, 14); x.fillStyle = OR; x.fillText('Orange', W * 0.95, 14); const lh = Math.min(26, (H - 28) / R.length); R.forEach(([n, u, v, f, more], i) => { const y = 34 + i * lh, w = Math.abs(u - v) < 1e-6 ? 0 : (u > v) === !!more ? 1 : 2; x.textAlign = 'left'; x.fillStyle = T['text-2']; x.font = '500 12px "IBM Plex Sans",sans-serif'; x.fillText(n, W * 0.03, y); x.textAlign = 'right'; x.font = (w === 1 ? '700' : '500') + ' 12px "IBM Plex Mono",monospace'; x.fillStyle = w === 1 ? GR : T['text-2']; x.fillText(f(u), W * 0.70, y); x.font = (w === 2 ? '700' : '500') + ' 12px "IBM Plex Mono",monospace'; x.fillStyle = w === 2 ? GR : T['text-2']; x.fillText(f(v), W * 0.95, y); }); x.restore();
  }
  const T1 = { model: 'Where each throw landed', round1: 'Distance against arm split', modify: 'The two paths', tradeoff: 'Where the twenty balls landed', round2: 'Your tests with this arm: average and spread' };
  const T2 = { model: 'The notebook', round1: 'The notebook', modify: 'The notebook', tradeoff: 'What each machine gained and paid (better in green)', round2: 'The notebook' };
  function readouts(S) {
    const p = S.p, da = '—', R = (label, value, unit, flag) => ({ label, value, unit, flag }), q = statOf(S, S.plan[0]), D0 = S.done, r = S.last && S.last.run;
    if (p.setup === 'tradeoff') { const o = statOf(S, S.plan[1]); return [R('Throws each', String(q.n), 'of 10', 'accent'), R('Blue: average', D0 && q.good ? q.mean.toFixed(1) : da, D0 && q.good ? 'm' : ''), R('Orange: average', D0 && o.good ? o.mean.toFixed(1) : da, D0 && o.good ? 'm' : ''), R('Blue in the basket', String(q.hits)), R('Orange in the basket', String(o.hits))]; }
    if (p.setup === 'round1' && p.r1 === 'three') return S.plan.map((m, i) => { const s = statOf(S, m); return R(m.name, s.n === 3 && s.good ? s.mean.toFixed(1) : s.n === 3 ? BAD[s.bad.kind] : da, s.n === 3 && s.good ? 'm' : '', i ? undefined : 'accent'); }).concat([R('Throws', String(S.marks.length), 'of 9')]);
    const pts = S.marks.reduce((a, e) => a + e.points, 0);
    return [R('Throws', String(q.n), 'of ' + S.plan[0].n, 'accent'), R('Last throw', r ? (r.x == null || r.kind === 'crack' ? BAD[r.kind] : r.x.toFixed(1)) : da, r && r.x != null && r.kind !== 'crack' ? 'm' : ''), R('Average', D0 && q.good ? q.mean.toFixed(1) : da, D0 && q.good ? 'm' : ''), R('Spread', D0 && q.good ? q.spread.toFixed(1) : da, D0 && q.good ? 'm' : ''), p.setup === 'round2' ? R('Designs tested', String((S.pins || []).length), 'of 12') : R('Points for landing', D0 ? String(pts) : da, D0 ? 'for ' + S.plan[0].n + (S.plan[0].n === 1 ? ' throw' : ' throws') : '')];
  }
  const PLAIN = {
    model: 'One throw = the design + a bit of luck. Many throws show the design. A <b>model</b> is worth having because you can test it again and again.',
    round1: 'The energy a counterweight can give goes up with its weight <b>and with how far it drops</b>. A long throwing side leaves a short weight side, and then the weight hardly drops.',
    modify: 'Look at <b>how</b> it failed, change <b>one</b> thing, and test again. If you change two things, you cannot tell which one did it.',
    tradeoff: 'Every gain is paid for somewhere: distance, steadiness, weight, strain on the axle. Say what you gained, and what you paid.',
    round2: 'Test, learn, change, test again. The best design is found by going round, and the steadiest one sits where a small slip hardly matters.'
  };
  const setOf = d => (+d.M.toFixed(3)) + ' kg, ' + (d.split % 1 ? f1(d.split) : d.split) + ' to 1, sling ' + f0(d.sling * 100) + ' cm, lets go at ' + (d.release % 1 ? f1(d.release) : f0(d.release)) + '°';
  function equation(S) {
    const E = L.E, d = S.plan[0].d, eq = ' ' + E.op('=') + ' ', r = throwOne(d, -1, { rows: false }), avg = 'average' + eq + E.frac('all the distances added up', 'number of throws');
    if (S.p.setup === 'tradeoff') return avg + ' &nbsp; Blue: ' + setOf(d) + ' · Orange: ' + setOf(S.plan[1].d) + ' · basket at ' + f1(S.p.tg4) + ' m';
    return (S.p.setup === 'model' ? avg + ' &nbsp; ' : '') + 'energy the counterweight can give' + eq + E.v('M') + E.v('g') + ' × drop' + eq + (+d.M.toFixed(3)) + ' × 9.81 × ' + f2(r.drop) + eq + E.n(r.E0.toFixed(1), 'J') + (S.plan.length === 1 ? ' &nbsp; (' + setOf(d) + ')' : ' at 3 to 1 &nbsp; (sling ' + S.p.sl2 + ' cm, lets go at ' + S.p.re2 + '°)');
  }
  const EQ_NOTE = {
    model: 'The spread here is the longest throw minus the shortest. The slips are ours: the sling leaves the pin 2.5 degrees early or late, its length changes by 2 mm, and the aim wanders by 0.8 degrees.',
    round1: 'The arm starts tilted, with its tip on the floor. The weight side then swings from high to low, so the drop is a little less than twice its length.',
    modify: 'The release setting is the angle, in degrees, that the sling still has to swing before it lines up with the arm. A small number means it lets go late.',
    tradeoff: 'At the settings the two machines start with, a slip of 3 degrees moves Blue’s ball by about a metre, and the same slip moves Orange’s by about 26 cm. Nothing else is different about their luck.',
    round2: 'On the map, a steep slope means that a small slip changes the distance a lot. On a hilltop the ground is level, so slips hardly matter. A real machine of this kind would fall about a tenth short of these distances.'
  };

  /* ============================================================
     PREDICTIONS
     ============================================================ */
  /* what the throws that are about to be made will do: the same throws, with the same luck, as the picture shows. -9 = not one of them flies */
  const fate = S => { const k = S.seed + '|' + S.plan.map(m => JSON.stringify(m.d) + m.n).join(); if (!S._fate || S._fate.k !== k) S._fate = { k, v: S.plan.map(m => { const q = throwMany(m.d, m.n, { seed: S.seed, target: goal(S.p) }).throws, g = q.filter(z => z.x != null && z.kind !== 'crack'); return { x: g.length ? g.reduce((a, z) => a + z.x, 0) / g.length : -9, crack: q.some(z => z.kind === 'crack'), n: q.length, good: g.length, lost: (q.find(z => BAD[z.kind] && z.kind !== 'back' && z.kind !== 'itself') || {}).kind }; }) }; return S._fate.v; };
  const means = S => fate(S).map(q => q.x), landing = x => x === -9 ? 'nowhere: it never flies' : 'near ' + mt(x);
  /* why Blue or Orange wins this basket, from their distances and how steady each one is */
  function tradeWhy(S) {
    const x = means(S), T = S.p.tg4, N = ['Blue', 'Orange'], far = [];
    const say = S.plan.map((m, i) => { const q = machine(m.d).odds(m.d.release, T), sd = q.sd || 0, off = Math.abs(x[i] - T) > 0.6; if (x[i] === -9) return ['n', 'its ball never flies']; if (q.lost > 0.25) return ['l', 'its ball often stays in the sling']; if (off) { if (sd < 0.35) far.push(N[i]); return ['o', 'its throws land near ' + mt(x[i]) + ', not ' + mt(T)]; } return sd < 0.45 ? ['s', 'a small slip of the sling hardly moves its ball'] : ['w', 'a small slip of the sling moves its ball a long way']; });
    return (say[0][1] === say[1][1] ? 'Both are alike: with each one, ' + say[0][1] + '.' : 'With Blue, ' + say[0][1] + '. With Orange, ' + say[1][1] + '.') + (far.length === 1 && say.some(q => q[0] !== 'o') ? ' ' + far[0] + ' is steady, but steady is no use if it is aimed wrong.' : '');
  }
  const TRIG = S => armed(S) ? (S.plan.length > 1 ? 'The machines are winched down. Pull the triggers.' : 'The machine is winched down. Pull its trigger.') : '';
  const PREDICT = {
    model: { about: S => S.p.M1 + '|' + S.p.n1, ask: S => 'You will throw the ball ' + S.p.n1 + (S.p.n1 === 1 ? ' time' : ' times') + ' with a ' + S.p.M1 + ' kg counterweight, and change nothing in between. Where will ' + (S.p.n1 === 1 ? 'a second throw land, if you make one' : 'they land') + '?', options: S => S.p.n1 === 1 ? [{ v: 'same', label: 'In exactly the same spot' }, { v: 'near', label: 'Near it, but not on it' }, { v: 'more', label: 'Further' }, { v: 'any', label: 'Anywhere in the gym' }] : [{ v: 'same', label: 'All in exactly the same spot' }, { v: 'near', label: 'Near each other, but spread out' }, { v: 'more', label: 'A bit further each time' }, { v: 'any', label: 'Anywhere in the gym' }], answer: () => 'near', now: TRIG, done: S => S.done, why: S => { const q = statOf(S, S.plan[0]); return 'The sling never slips off the pin at quite the same instant' + (q.good > 1 ? ', so the throws are spread over ' + mt(q.spread) : '') + '.'; } },
    round1: { about: S => [S.p.r1, S.p.M2, S.p.sp2, S.p.sl2, S.p.re2].join(), ask: S => S.p.r1 === 'three' ? 'The arm is 60 cm long. You can put the axle so that the throwing side is 3, 4 or 6 times as long as the weight side. Same ' + S.p.M2 + ' kg every time. Which throws furthest?' : 'Your own machine: ' + S.p.M2 + ' kg, ' + f1(S.p.sp2) + ' to 1, sling ' + S.p.sl2 + ' cm, release ' + S.p.re2 + ' degrees. Where will it land?',
      options: S => S.p.r1 === 'three' ? [{ v: '3', label: '3 times' }, { v: '4', label: '4 times' }, { v: '6', label: '6 times: the longest arm' }, { v: 'eq', label: 'All the same: same weight, same energy' }, { v: 'none', label: 'None: they go backwards or never fly' }] : [{ v: 'bad', label: 'Backwards, or not at all' }, { v: 'short', label: 'In front, but short of the basket' }, { v: 'in', label: 'Within a metre of the basket' }, { v: 'long', label: 'Beyond it' }], answer: S => { const x = means(S); if (S.p.r1 === 'three') { const m = Math.max(...x); return m < 0 ? 'none' : Math.max(...x) - Math.min(...x) < 0.3 ? 'eq' : ['3', '4', '6'][x.indexOf(m)]; } return x[0] < 0 ? 'bad' : x[0] < 7 ? 'short' : x[0] <= 9 ? 'in' : 'long'; }, now: TRIG, done: S => S.done, why: S => S.p.r1 === 'three' && Math.max(...means(S)) < 0 ? 'At this setting the ball leaves the wrong way or not at all, so no arm can win. Change the release or the sling.' : S.p.r1 === 'three' && fate(S)[0].crack ? 'The 3 to 1 arm swings hardest of all, and its axle cracked. More is not always better.' : S.p.r1 === 'three' && means(S).filter(x => x > 0).length === 1 ? 'Only this arm threw the ball forward. With the other two it left the wrong way or not at all: how the ball leaves counts as much as the energy.' : S.p.r1 === 'three' && means(S).indexOf(Math.max(...means(S))) > 0 ? '3 to 1 still has the most energy to give, but at this release its ball leaves in a poor direction. Energy and aim both count.' : S.p.r1 === 'three' ? 'With a short weight side the counterweight falls only a little: ' + S.plan.map(m => f0(throwOne(m.d, -1, { rows: false }).drop * 100) + ' cm at ' + m.name).join(', ') + '. Less drop, less energy.' : 'Write it down whatever it did: a throw that fails still tells you which way to go.' },
    modify: { about: S => [S.p.M3, S.p.sp3, S.p.sl3, S.p.re3].join(), ask: S => { const ch = changesOf(S.prev, S.plan[0].d), one = ch.length === 1 && S.p.re3 !== S.prev.release; return (S.oldFilm.climb == null ? 'The last machine did not throw at all: ' + BAD[S.oldFilm.kind] + '. ' : 'The last machine threw the ball ' + upWord(S.oldFilm.climb) + ' (' + f0(S.oldFilm.climb) + ' degrees), and it landed at ' + mt(S.old.mean) + '. ') + (one ? 'You bend the pin so that the sling lets go ' + (S.p.re3 < S.prev.release ? 'later' : 'earlier') + '. Same weight, same arm.' : ch.length ? 'You change: ' + ch.join('; ') + '.' : 'You change nothing.') + ' What happens to the distance?'; }, options: [{ v: 'less', label: 'Shorter' }, { v: 'same', label: 'About the same' }, { v: 'more', label: 'Longer' }, { v: 'bad', label: 'It goes backwards or never flies' }], answer: S => { const x = means(S)[0], o = S.old.mean; return x < 0 ? 'bad' : Math.abs(x - o) < 0.3 ? 'same' : x > o ? 'more' : 'less'; }, now: TRIG, done: S => S.done, why: S => { const f = S.first && S.first.run, ch = changesOf(S.prev, S.plan[0].d); const F = fate(S)[0]; if (ch.length === 1 && F.good && F.good < F.n) return 'In ' + (F.n - F.good) + ' of the ' + F.n + ' throws ' + (F.lost === 'slam' ? 'the ball hit the floor in the sling' : F.lost ? BAD[F.lost] : 'the ball never flew') + ', so those are not in the average. A machine that fails now and then is not finished, however far its good throws go.'; return ch.length === 1 && S.p.re3 !== S.prev.release && f && f.v && S.oldFilm.ballJ ? 'It left ' + f0(f.climb) + ' degrees up instead of ' + f0(S.oldFilm.climb) + (Math.abs(f.ballJ - S.oldFilm.ballJ) < 0.1 * S.oldFilm.ballJ ? ', with nearly the same energy. Only its direction changed.' : ', and the ball got ' + (f.ballJ < S.oldFilm.ballJ ? 'only ' : '') + f.ballJ.toFixed(1) + ' J instead of ' + S.oldFilm.ballJ.toFixed(1) + ' J' + (f.ballJ < S.oldFilm.ballJ && S.p.re3 > S.prev.release ? ': it let go before the weight had finished falling.' : '.')) : ch.length > 1 ? (ch.length > 2 ? 'Three things' : 'Two things') + ' changed, so you cannot say which one did it. Go back to one change and test again.' : ch.length === 1 && f && f.v && S.oldFilm.v ? 'It left ' + f0(f.climb) + ' degrees up at ' + f.v.toFixed(1) + ' m/s; before, ' + f0(S.oldFilm.climb) + ' degrees at ' + S.oldFilm.v.toFixed(1) + ' m/s. ' + (S.plan[0].d.M !== S.prev.M ? 'More or less weight changes the energy, and it changes the moment of leaving too.' : 'One change to the machine can move both the speed and the direction.') : 'Look at the film: how did the ball leave?'; } },
    tradeoff: { about: S => [S.p.Mb, S.p.spb, S.p.reb, S.p.Mo, S.p.spo, S.p.reo, S.p.tg4].join(), ask: S => { const x = means(S); return (x[0] > 0 && x[1] > 0 && Math.abs(x[0] - x[1]) < 0.5 ? 'Two machines both throw about ' + f1((x[0] + x[1]) / 2) + ' m on average. ' : x[0] < 0.7 && x[1] < 0.7 ? 'Two machines, and neither is set well. ' : 'Two machines. ') + 'Blue uses ' + S.p.Mb + ' kg and lets go ' + S.p.reb + ' degrees before the sling is straight. Orange uses ' + S.p.Mo + ' kg and lets go at ' + S.p.reo + ' degrees. Ten throws each at a 60 cm basket ' + S.p.tg4 + ' m away: which puts more in?'; }, options: [{ v: 'b', label: 'Blue' }, { v: 'o', label: 'Orange' }, { v: 'eq', label: 'About the same' }, { v: 'none', label: 'Hardly any from either' }], answer: S => { const [a, b] = S.plan.map(m => machine(m.d).odds(m.d.release, S.p.tg4).hit || 0); return Math.max(a, b) < 0.15 ? 'none' : Math.abs(a - b) < 0.15 ? 'eq' : a > b ? 'b' : 'o'; }, now: TRIG, done: S => S.done, why: S => { const [b, o] = S.plan.map(m => machine(m.d).odds(m.d.release, S.p.tg4)); return 'Over very many throws Blue would hit about ' + f0((b.hit || 0) * 100) + ' in 100 and Orange ' + f0((o.hit || 0) * 100) + '. ' + tradeWhy(S); } },
    round2: { about: S => [S.p.sp5, S.p.sl5, S.p.tg5].join(), ask: S => 'With the 4 to 1 arm and 1.5 kg, the longest throws came from letting go late, about 10 degrees before the sling is straight. You have now fitted a ' + f1(S.p.sp5) + ' to 1 arm' + (S.p.sl5 === 42 ? '' : ' and a ' + S.p.sl5 + ' cm sling') + '. With the same 1.5 kg, where is its best release?', options: [{ v: 'same', label: 'Still about 10: best is best' }, { v: 'early', label: 'It should let go earlier: a bigger number' }, { v: 'late', label: 'Later still: a smaller number' }, { v: 'never', label: 'It will not throw forward at any setting' }], answer: S => { const b = machine({ M: 1.5, split: S.p.sp5, sling: S.p.sl5 / 100 }).best(), r = b.r; return b.R == null || b.R < 1 ? 'never' : Math.abs(r - 10) < 5 ? 'same' : r > 10 ? 'early' : 'late'; }, now: S => { const n = pinsHere(S).length; return armed(S) ? 'The machine is winched down. Pull its trigger.' : n < 4 ? 'Move the yellow peg and test designs: ' + n + ' of 4 so far with this arm.' : ''; }, done: S => S.done && pinsHere(S).length >= 4, why: S => { const m = machine({ M: 1.5, split: S.p.sp5, sling: S.p.sl5 / 100 }).best(); return m.R == null || m.R < 1 ? (S.p.sp5 < 2.45 ? 'With so much weight side the sling goes slack before the ball can leave. No release setting saves it.' : 'With this arm and sling the ball leaves backwards at every release setting. Change the sling.') : 'With 1.5 kg this arm throws furthest at about ' + f0(m.r) + ' degrees: ' + mt(m.R) + '. A new arm swings differently, so the ball points the right way at another moment.'; } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const HINT = { model: 'watch the red ball leave the sling', round1: 'drag the gold ring back along the film', modify: 'drag the gold ring back along the film', tradeoff: 'change one thing on one machine', round2: 'drag the yellow peg to your next design' };
  const r0 = (key, label, min, max, st, unit, fmt) => ({ key, label, min, max, step: st, unit, fmt: fmt || (v => String(v)), restructure: true }), sel = (key, label, options, o) => Object.assign({ key, type: 'select', label, restructure: true, options: options.map(([value, l]) => ({ value, label: l })) }, o);
  const kg = v => (+v.toFixed(3)).toString(), own = S => S.p.setup === 'round1' && S.p.r1 === 'own', REL = 'Lets go (0 = late, 100 = early)';
  L.register({
    id: 'g8b-trebuchet', grade: 8, unit: '8B', topics: ['B5'], subject: 'engineering', chapter: 'Energy in Moving Systems',
    name: 'The Trebuchet Studio — Model, Test, Improve', exams: ['NGSS MS-ETS1-4', 'NGSS MS-ETS1-3', 'CAST'], weight: 'Design studio', is3D: true, autoplay: true,
    stageHint: S => { const h = typeof document !== 'undefined' && document.querySelector && document.querySelector('.stage-hint'); if (h && h.style) h.style.display = is('round1', 'modify')(S) || window.innerWidth < 640 && S.p.setup !== 'model' ? 'none' : ''; return cap(HINT[S.p.setup]); },      /* where the chip would lie on a machine; the film's caption says the same */
    predict: PREDICT, skipWord: 'Skip the guess', plain: S => PLAIN[S.p.setup],
    lede: 'Your job: throw a soft ball into a laundry basket at the other end of the gym, <b>again and again</b>, with as little weight as you can. You have a wooden trebuchet 60 cm long, a slow-motion film, a notebook, plenty of throws, and only 12 designs in round two. Nothing here works first time. That is the point.',
    params: preset({}),
    presets: [
      { name: 'Ten throws', params: preset({ n1: 10 }) }, { name: 'A heavier weight', params: preset({ M1: 2 }) },
      { name: 'A very short sling', params: preset({ setup: 'round1', r1: 'own', sl2: 20 }) }, { name: 'Too much of everything', params: preset({ setup: 'round1', r1: 'own', sp2: 2, M2: 2.5 }) }, { name: 'Let go very early', params: preset({ setup: 'round1', r1: 'own', re2: 90 }) },
      { name: 'Add weight instead', params: preset({ setup: 'modify', M3: 1.8, re3: 40 }) }, { name: 'A longer sling', params: preset({ setup: 'modify', sl3: 55, re3: 40 }) }, { name: 'Two changes at once', params: preset({ setup: 'modify', M3: 1.8, re3: 20 }) },
      { name: 'Move the basket to 11 m', params: preset({ setup: 'tradeoff', tg4: 11, reb: 59 }) }, { name: 'Make Blue steady', params: preset({ setup: 'tradeoff', spb: 5.7, reb: 8 }) },
      { name: 'The best release of round one', params: preset({ setup: 'round2', re5: 10 }) }, { name: 'Start somewhere wild', params: preset({ setup: 'round2', sp5: 2.5, M5: 1, re5: 60 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The test', when: is('model'), items: [r0('n1', 'Throws in a row', 1, 10, 1, '', f0), r0('M1', 'Counterweight', 1, 2, 0.05, 'kg', kg)] },
      { group: 'The test', when: is('round1'), items: [sel('r1', 'Throw with', [['three', 'Three arms: 3, 4 and 6 to 1'], ['own', 'A design of my own']], { rebuild: true })] },
      { group: 'The machine', when: is('round1'), items: [r0('M2', 'Counterweight', 0.5, 2.5, 0.05, 'kg', kg), Object.assign(r0('sp2', 'Arm: throwing side to weight side', 2, 6, 0.1, 'to 1', f1), { when: own }), r0('sl2', 'Sling', 20, 60, 1, 'cm', f0), r0('re2', REL, 0, 100, 1, '', f0)] },
      { group: 'Change one thing', when: is('modify'), items: [r0('re3', REL, 0, 100, 1, '', f0), r0('M3', 'Counterweight', 0.5, 2.5, 0.05, 'kg', kg), r0('sp3', 'Arm: throwing side to weight side', 2, 6, 0.1, 'to 1', f1), r0('sl3', 'Sling', 20, 60, 1, 'cm', f0)] },
      { group: 'Blue', when: is('tradeoff'), items: [r0('Mb', 'Counterweight', 0.5, 2.5, 0.05, 'kg', kg), r0('spb', 'Arm split', 2, 6, 0.1, 'to 1', f1), r0('reb', REL, 0, 100, 0.5, '', f1)] },
      { group: 'Orange', when: is('tradeoff'), items: [r0('Mo', 'Counterweight', 0.5, 2.5, 0.05, 'kg', kg), r0('spo', 'Arm split', 2, 6, 0.1, 'to 1', f1), r0('reo', REL, 0, 100, 0.5, '', f1)] },
      { group: 'The basket', when: is('tradeoff'), items: [r0('tg4', 'Distance', 4, 13, 0.5, 'm', f1)] },
      { group: 'The next design', when: is('round2'), items: [r0('re5', REL, 0, 96, 1, '', f0), r0('M5', 'Counterweight', 0.5, 2.5, 0.025, 'kg', kg), r0('sp5', 'Arm: throwing side to weight side', 2, 6, 0.1, 'to 1', f1), r0('sl5', 'Sling', 20, 60, 1, 'cm', f0)] },
      { group: 'The basket', when: is('round2'), items: [sel('tg5', 'Distance', [[8, '8 m'], [10, '10 m'], [12, '12 m']])] }
    ],
    setup, step, drawStage: draw, onDrag, bloom: false,
    plots: [{ title: S => T1[S.p.setup], draw(S, g) { PLOT1[S.p.setup](S, g); } }, { title: S => T2[S.p.setup], draw(S, g) { S.p.setup === 'tradeoff' ? drawTrade(S, g) : drawLog(S, g); } }],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-ETS1-4 · CAST pattern: using test data', q: 'Five throws landed at 5.2, 5.6, 5.9, 5.1 and 5.7 m. What is the average of the five?', params: preset({}), predict: { label: 'average', unit: 'm', tol: 0.02 }, measure: () => throwOne(DSTART, -1, { rows: false }).x, working: '5.2 + 5.6 + 5.9 + 5.1 + 5.7 = 27.5. 27.5 ÷ 5 = <b>5.5 m</b>. The spread is 5.9 − 5.1 = 0.8 m. No single throw tells you either number.' },
      { source: 'NGSS MS-ETS1-4 · CAST pattern: explaining a result', q: 'The 1.5 kg counterweight drops 15 cm at 6 to 1 and 28 cm at 3 to 1. How many times more energy can it give at 3 to 1?', params: preset({ setup: 'round1' }), predict: { label: 'times more', unit: '×', tol: 0.04 }, measure: () => { const f = s => throwOne({ M: 1.5, split: s, sling: 0.42, release: 40 }, -1, { rows: false }).drop; return f(3) / f(6); }, working: 'Same weight, so the energy goes up in step with the drop: 28 ÷ 15 = <b>1.9 times</b>.' },
      { source: 'NGSS MS-ETS1-4 · CAST pattern: comparing two designs', q: 'With the release at 40 the ball landed at 5.5 m. With the release at 20 and nothing else changed it landed at 8.0 m. How many metres did that one change add?', params: preset({ setup: 'modify' }), predict: { label: 'added', unit: 'm', tol: 0.04 }, measure: () => throwOne(D(1.5, 4, 42, 20), -1, { rows: false }).x - throwOne(DSTART, -1, { rows: false }).x, working: '8.0 − 5.5 = <b>2.5 m</b>, for no extra energy: the ball only left in a better direction. Because one thing changed, you know what did it.' },
      { source: 'NGSS MS-ETS1-3 · CAST pattern: scoring against criteria', q: 'Orange (1.5 kg) puts 9 of 10 balls in the basket and 1 within a metre. Score: 10 for the basket, 5 within a metre, and 1 for each 250 g under 2.5 kg. What is its score?', params: preset({ setup: 'tradeoff' }), predict: { label: 'score', unit: 'points', tol: 0.02 }, measure: S => 9 * 10 + 1 * 5 + (2.5 - S.p.Mo) / 0.25, working: '9 × 10 + 1 × 5 = 95. It saves 2.5 − 1.5 = 1.0 kg, which is 4 lots of 250 g: 4 points. 95 + 4 = <b>99 points</b>.' },
      { source: 'NGSS MS-ETS1-4 · CAST pattern: choosing from a map of tests', q: 'With the 3 to 1 arm, 1.75 kg lands at 12.8 m when the release is 42 and at 11.6 m when it is 48. The pin slips by up to 6 degrees. How far apart, in metres, can two throws of this design be?', params: preset({ setup: 'round2', M5: 1.75, re5: 45 }), predict: { label: 'apart', unit: 'm', tol: 0.12 }, measure: () => { const m = machine({ M: 1.75, split: 3, sling: 0.42 }); return m.at(42).R - m.at(48).R; }, working: '12.8 − 11.6 = <b>1.2 m</b>: twice the width of the basket. With 1.5 kg at release 17 to 23 the same slip moves the ball by only 0.1 m. That design sits on a hilltop of the map.' }
    ],
    walkthrough: [
      { title: 'Throw it five times', ask: 'Nothing changes between the throws. Will the ball land in one spot?', reveal: '<b>No: they are spread over about a metre.</b> The sling slips off its pin a little early or late each time. One good throw proves nothing.', params: preset({}) },
      { title: 'Move the axle', ask: 'The throwing side can be 3, 4 or 6 times the weight side. Does the longest throwing side win?', reveal: '<b>It throws shortest, 0.7 m.</b> Its weight side is so short that the counterweight drops only 15 cm.', params: preset({ setup: 'round1' }) },
      { title: 'Read the film', ask: 'The ball went nearly straight up and fell short. Does it need more power?', reveal: '<b>No, a better direction.</b> Letting go later adds 2.5 m with the same energy. Drag the gold ring back along the film to see the moment it leaves.', params: preset({ setup: 'modify' }) },
      { title: 'Blue or Orange?', ask: 'Both land at 8 m on average. Would you bet on the heavier machine?', reveal: '<b>Bet on Orange for this basket:</b> about 9 in 10, against 3 in 10. But ask for 11 m and only Blue can reach it. That is the trade.', params: preset({ setup: 'tradeoff' }) },
      { title: 'Into the fog', ask: 'The basket has moved to 12 m. How will you find a machine for it in 12 tests?', reveal: '<b>Test, read the slope, move uphill.</b> Change the release until the land stops rising. Then change the weight a little, to slide that hilltop onto the white line. On a hilltop a slip hardly matters.', params: preset({ setup: 'round2' }) }
    ],
    quiz: [
      { q: 'Your first throw lands in the basket. What do you know about the machine?', options: ['It always hits', 'It can hit; you need more throws to know how often', 'It is the best design', 'Nothing at all'], answer: 1, why: 'One throw is the design plus a bit of luck.' },
      { q: 'You change the counterweight and the sling at once, and the ball goes further. Which change helped?', options: ['The counterweight', 'The sling', 'Both', 'You cannot tell from this test'], answer: 3, why: 'Change one thing at a time, and the evidence points at it.' },
      { q: 'A very long throwing side and a very short weight side throw badly because…', options: ['the arm is too heavy', 'the counterweight hardly drops, so it gives little energy', 'the ball is too light', 'air slows the arm'], answer: 1, why: 'Stored energy goes up with weight and with how far it drops.' },
      { q: 'Two designs have the same average distance. The better one for hitting a basket is the one with…', options: ['more weight', 'the smaller spread', 'the longer arm', 'the higher throw'], answer: 1, why: 'The basket is small. Steady throws beat powerful ones.' },
      { q: 'Why do engineers run a second round of tests after a design has worked?', options: ['To use up time', 'Because the first round failed', 'Because one change can move the best setting of the others, and the job may change', 'To prove they were right'], answer: 2, why: 'A new arm moved the best release. Designs are improved by going round again.' }
    ],
    notes: '<b>Where this shows up.</b><ul><li>Full-size trebuchets threw stones of 100 kg and more about 200 m. People who rebuild them today still start with small models, because a small one can be thrown a hundred times in a day.</li><li><b>Engineers</b> test models of bridges, aircraft and cars, always more than once, and write every failure down.</li><li>“Find a design where a slip hardly matters” is how factories make things that work every time.</li></ul>' +
      '<b>What the lab leaves out.</b> The machine and the ball move in one flat plane, with a small wander sideways. We chose the size of the slips, the friction, the 250 N axle and the weight of the frame. Measured machines of this kind threw about a tenth less far than calculations like ours. The basket’s rim is ignored: a ball counts if it would land inside its circle.' +
      '<div class="pyq"><em>Misconception to catch</em> “It worked once, so it is finished”, and “more power is always better”. Test it again; then ask what the extra power cost.</div>'
  });

  L.models = L.models || {};
  L.models['g8b-trebuchet'] = Object.assign({}, MODEL3, { BASE: () => preset({}), SETUPS });
})(window.InsightLab);
