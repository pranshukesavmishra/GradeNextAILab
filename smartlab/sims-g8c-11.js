/* ===========================================================================
   8C-1 · The Electric Force Bench: the physics, with no drawing (window.G8C_M1).
   SI units inside; a lab parameter p keeps the units printed on its slider.
   Every state is a plain object, changed in place and returned. dt up to 0.05 s;
   each step cuts it finer itself. Nothing here uses the page, the clock or
   Math.random: the only chance is a seeded one.

   Sources (looked up December 2026; "estimate" = ours, not published):
   [C] Coulomb, First Memoir on Electricity and Magnetism (1785): figures as quoted from an English
       translation (scribd 633647046; MIT DSpace 1721.1/143551 holds Bucciarelli's, which we have not opened):
       balls held 36, 18 and 8.5 degrees apart with the micrometer turned 0, 126 and 567 degrees.
   [P] Penner, Am. J. Phys. 69 (2001) 332, as cited by GeoConvention 2020 abstract 58103:
       curling stone on pebbled ice, friction coefficient 0.008 / sqrt(v), v in m/s.
   [N] NASA SVS 31383 (Feb 2025) and "science of opportunity": Don Pettit, charged water drops round a Teflon
       knitting needle rubbed with paper; air drag had to be put in the simulation that matched the orbits.
   [SN] Schiller & Naumann drag of a sphere, Cd = 24/Re (1 + 0.15 Re^0.687), good to 5 % for 0.2 < Re < 1000.
   [H] Hussein, Capp & George, J. Fluid Mech. 258 (1994) 31: a round air jet keeps its momentum, half-width grows 0.094 m per m
       (figure seen in NPTEL lecture notes on that paper, not in the paper itself).
   [T] Carolina Knowledge Center, "The Triboelectric Series: An Introduction for Static Electricity Labs":
       glass 100, hair 96, nylon 92, wool 88, paper 72, rubber balloon 52, hard rubber 48, vinyl (PVC) 20, Teflon 16.
   [W] weather.gov/safety/lightning-science: steps of about 50 m; the leader about 200,000 mph; a rising spark meets it within
       about 50 m of the ground; the bright stroke runs up at about 200 million mph (0.3 of the speed of light).
   [R] Rakov & Uman, Lightning (2003), as cited by later reviews: leader 2e5 m/s; first stroke median 30 kA;
       fields in thunderclouds 1-2e5 V/m, highest measured 4e5.
   [M] Marshall, McCarthy & Rust, J. Geophys. Res. 100 (1995): fields over 150 kV/m are rarely found in storms.
   [S] striking distance 10 I^0.65 m, I in kA: the electrogeometric rule behind the "rolling sphere" of lightning codes.
   =========================================================================== */
(function () {
  "use strict";
  const KE = 8.9875e9, G = 9.81, QE = 1.602177e-19, EPS0 = 8.8542e-12, RHO = 1.20, NU = 1.51e-5;   // SI; air at 20 °C
  const EAIR = 3e6;                                                    // V/m, where dry sea-level air breaks down (common textbook value)
  const TAU = Math.PI * 2, DEG = Math.PI / 180;
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, num = (x, d) => (x === undefined || x === null || isNaN(+x) ? d : +x);
  const nC = (q) => q * 1e-9;                                          // nanocoulombs -> coulombs
  const F = (q1, q2, r) => KE * q1 * q2 / (r * r);                     // N; + pushes apart, - pulls together. Even charge on a ball acts from its centre
  const skinField = (q, R) => KE * Math.abs(q) / (R * R);              // V/m at the skin of a charged ball: must stay under EAIR
  /* the field of a list of evenly charged globes. Inside a globe its own shell gives nothing at all */
  function E(Q, x, y, z, out) {
    out = out || [0, 0, 0]; let a = 0, b = 0, c = 0;
    for (let i = 0; i < Q.length; i++) {
      const o = Q[i], dx = x - o.x, dy = y - o.y, dz = z - o.z, d2 = dx * dx + dy * dy + dz * dz, R = o.r || 0;
      if (d2 <= R * R || d2 < 1e-12) continue;
      const k = KE * o.q / (d2 * Math.sqrt(d2)); a += k * dx; b += k * dy; c += k * dz;
    }
    out[0] = a; out[1] = b; out[2] = c; return out;
  }
  function rng(seed) {                                                 // mulberry32
    let s = ((seed | 0) * 2654435761 + 1013904223) | 0;
    return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function drag(v, D) {                                                // N, air on a ball of diameter D at speed v [SN]; blunt-body 0.44 past Re 1000
    if (v <= 0) return 0; const Re = v * D / NU, Cd = Re < 1000 ? 24 / Re * (1 + 0.15 * Math.pow(Re, 0.687)) : 0.44;
    return 0.5 * RHO * v * v * Math.PI * D * D / 4 * Cd;
  }

  /* ---------------------------------------------------------------- 1 · contact
     19 kg stone (the rules' range, 17.24 to 19.96 kg, is from memory). Its rear face is x, the pad's face is `pad`, + = down the ice.
     Touch: a stiff spring with loss (100 kN/m: 40 N squashes 0.4 mm; estimate), nothing at all once there is a gap.
     The pusher keeps the push it is set to: scripted, or set by how far the ring leads the pad (200 N per metre). */
  const STONE = { m: 19, end: 40, lead: 200, max: 120, k: 1e5, c: 500, mPad: 1.5, t0: 1, dur: 0.8 };
  const FLOORS = {
    ice: { name: "curling ice", mu: (v) => 0.008 / Math.sqrt(Math.max(v, 0.05)), stat: 0.036 },         // [P]; levelled below 5 cm/s, where the law was not measured
    wood: { name: "varnished wood", mu: () => 0.20, stat: 0.28 },                                       // estimate
    mat: { name: "rubber mat", mu: () => 0.65, stat: 0.80 },                                            // estimate: holds against 149 N
  };
  function stoneStart() { return { t: 0, x: 0, v: 0, pad: -0.15, vp: 0, F: 0, fr: 0, touch: false, left: null, gap: 0.15, strip: [[0, 0]], touches: 0, impulse: 0, rubbed: 0, vmax: 0, end: false, hand: null, hv: 0, used: false, last: [0, 0], dent: 0 }; }
  // left: null until the pad has touched, 0 while it touches, then seconds since the touch ended
  function stoneStep(s, p, dt, hand) {
    const fl = FLOORS[p.floor] || FLOORS.ice, N = STONE.m * G, P = clamp(num(p.push, 40), 0, STONE.max), S = STONE;
    const byHand = hand !== null && hand !== undefined && isFinite(hand);
    if (byHand) { if (s.hand === null) s.hand = hand; s.hv = dt > 0 ? clamp((hand - s.hand) / dt, -4, 4) : 0; s.used = true; }
    const from = s.hand, n = Math.max(1, Math.ceil(dt / 1e-4)), h = dt / n;
    for (let i = 1; i <= n; i++) {
      const sq = s.pad - s.x; let Fc = 0;                              // squash, m
      if (sq > 0) Fc = Math.max(0, S.k * sq + S.c * (s.vp - s.v));
      const on = Fc > 0;
      // floor on stone: always against the motion; at rest it matches the push up to its limit
      let fr;
      if (s.v > 0) fr = -fl.mu(s.v) * N; else fr = -Math.min(Fc, fl.stat * N);
      let v = s.v + (Fc + fr) / S.m * h; if (v < 0 || (s.v > 0 && v <= 0)) v = 0;
      const ax = (v - s.v) / h; s.rubbed += -fr * (s.v + v) / 2 * h; s.v = v; s.x += v * h; s.impulse += Fc * h;
      if (s.x >= S.end) { s.x = S.end; s.v = 0; s.end = true; }        // foam wall at the far end
      // what drives the pad
      let Ph;
      if (byHand) {
        const ring = from + (hand - from) * i / n, lead = clamp((ring - s.pad) * S.lead, -S.max, S.max);
        Ph = on ? lead + S.mPad * ax : lead - 35 * (s.vp - s.hv);      // touching: the push is the lead; free: it follows the ring
      } else if (!s.used && s.t < S.t0) {                              // comes up and rests against the stone
        const u = clamp((s.t - 0.3) / (S.t0 - 0.3), 0, 1); s.vp = 0; s.pad = Math.min(s.x, -0.15 * (1 + Math.cos(Math.PI * u)) / 2); Ph = null;
      } else if (!s.used && s.t < S.t0 + S.dur && P > 0) {
        Ph = P * Math.min(1, (s.t - S.t0) / 0.03) + S.mPad * ax; if (!on) Ph = P;
      } else {                                                         // brake, draw back 30 cm from the stone, stand still
        const want = s.x - s.pad < 0.3 ? -0.4 : 0; Ph = clamp(60 * (want - s.vp), -40, 40);
      }
      if (Ph !== null) { s.vp += (Ph - Fc) / S.mPad * h; s.pad += s.vp * h; }
      s.t += h; s.F = Fc; s.fr = fr; { const q = Math.max(0, s.pad - s.x); s.dent = on ? q : Math.max(q, s.dent * Math.exp(-h / 0.03)); }   // felt and skin spring back slower than the parts fly apart
      if (on) { if (!s.touch && (s.left === null || s.left > 0.05)) s.touches++; s.touch = true; s.left = 0; }
      else { if (s.touch) s.left = 0; s.touch = false; if (s.left !== null) s.left += h; }
      if (v > s.vmax) s.vmax = v;
      // the paper strip: a point wherever the push changes, and at least every tenth of a second
      const L = s.strip[s.strip.length - 1];
      if (Math.abs(Fc - L[1]) > 0.02 * S.max || (Fc === 0) !== (L[1] === 0) || s.t - L[0] >= 0.1) {
        if (s.last[0] > L[0] && Math.abs(Fc - s.last[1]) > 0.5) s.strip.push([s.last[0], s.last[1]]);
        s.strip.push([s.t, Fc]); if (s.strip.length > 3000) s.strip.splice(0, 500);
      }
      s.last[0] = s.t; s.last[1] = Fc;
    }
    if (byHand) s.hand = hand;
    s.gap = Math.max(0, s.x - s.pad + s.dent); return s;                // between the two skins; 0 while they push
  }

  /* ---------------------------------------------------------------- 2 · noncontact [N]
     A charged bead and a rubbed rod, both of opposite sign, weightless. The rod stands along y, so the bead's path
     lies in the plane y = 0, where the field of a finite, evenly charged rod is  2 KE lambda / r * (l/2)/sqrt(r^2 + l^2/4). */
  const ROD = { l: 0.30, r: 0.006, perRub: 5 }, BEAD = { m: 5e-6, r: 0.002, q: 0.105e-9 }, WALL = 0.45;   // bead charge: estimate, 1/6 of what air lets it hold
  // muzzle 5 cm from the rod's middle; dir = angle of flight in the x-z plane, from +x toward +z; the barrel must draw back after the shot
  const LAUNCH = { x: 0, z: 0.05, dir: 0 };                            // + aim turns the shot toward the rod
  const rodE = (Q, r) => KE * Q / (r * Math.sqrt(r * r + ROD.l * ROD.l / 4));
  const rodQ = (p) => nC(ROD.perRub * clamp(num(p.rubs, 6), 0, 10));
  const orbitV = (p, r) => Math.sqrt(rodE(rodQ(p), r) * BEAD.q * r / BEAD.m);
  function beadStart(p) {
    const v = clamp(num(p.v, 0.19), 0, 2), a = LAUNCH.dir - num(p.aim, 0) * DEG;
    return { t: 0, x: LAUNCH.x, z: LAUNCH.z, vx: v * Math.cos(a), vz: v * Math.sin(a), ax: 0, az: 0, F: 0, Fd: 0, r: LAUNCH.z, turns: 0, air: p.air === "out" ? "out" : "in", state: "fly", trail: [[LAUNCH.x, LAUNCH.z]] };
  }
  function beadPull(s, Q) { const r = Math.hypot(s.x, s.z), f = rodE(Q, r) * BEAD.q; s.r = r; s.F = f; s.ax = -f / BEAD.m * s.x / r; s.az = -f / BEAD.m * s.z / r; }
  // ax, az, F: the rod's pull alone, so an arrow drawn from them always points at the rod; Fd = air drag, N
  function beadStep(s, p, dt) {
    if (s.state !== "fly") return s;
    s.air = p.air === "out" ? "out" : "in";
    const Q = rodQ(p), n = Math.max(1, Math.ceil(dt / 2.5e-4)), h = dt / n, air = s.air === "in";
    beadPull(s, Q);
    for (let i = 0; i < n; i++) {                                      // velocity Verlet, the drag split off exactly over each half step
      const slow = () => { const v = Math.hypot(s.vx, s.vz); s.Fd = air ? drag(v, 2 * BEAD.r) : 0; if (s.Fd > 0) { const k = Math.exp(-s.Fd / (BEAD.m * v) * h / 2); s.vx *= k; s.vz *= k; } };
      slow(); s.vx += s.ax * h / 2; s.vz += s.az * h / 2;
      const x0 = s.x, z0 = s.z; s.x += s.vx * h; s.z += s.vz * h;
      beadPull(s, Q); s.vx += s.ax * h / 2; s.vz += s.az * h / 2; slow();
      s.turns += Math.abs(Math.atan2(x0 * s.z - z0 * s.x, x0 * s.x + z0 * s.z)) / TAU; s.t += h;
      const L = s.trail[s.trail.length - 1]; if (Math.hypot(s.x - L[0], s.z - L[1]) > 0.002) { s.trail.push([s.x, s.z]); if (s.trail.length > 6000) s.trail.splice(0, 1000); }
      if (s.r <= ROD.r + BEAD.r) s.state = "rod";
      else if (Math.max(Math.abs(s.x), Math.abs(s.z)) >= WALL - BEAD.r) s.state = "wall";
      if (s.state !== "fly") { s.trail.push([s.x, s.z]); s.vx = s.vz = 0; break; }
    }
    return s;
  }
  // J: motion + place in the rod's pull. Steady in a vacuum, only ever falling in air
  function beadEnergy(s, p) { const a = ROD.l / 2, r = Math.hypot(s.x, s.z); return 0.5 * BEAD.m * (s.vx * s.vx + s.vz * s.vz) - KE * rodQ(p) * BEAD.q / a * Math.log((a + Math.sqrt(a * a + r * r)) / r); }

  /* ---------------------------------------------------------------- 3 · sort: the force plate, by gap (m) and air (1 or 0) */
  const PAIRS = {
    rope: { name: "Rope and sled", kind: "contact", why: "one slack centimetre and the pull is gone" },
    fan: { name: "Fan and sail", kind: "contact", why: "moving air touches the sail" },
    magnet: { name: "Magnet and steel ball", kind: "noncontact", why: "pulls across a gap, air or none" },
    balloon: { name: "Rubbed balloon and foam cup", kind: "noncontact", why: "pulls across a gap, air or none" },
    earth: { name: "Earth and hanging ball", kind: "noncontact", why: "the same at every height on this bench" },
    chute: { name: "Falling parachute", kind: "both", why: "Earth pulls from afar; the air pushes by touching" },
  };
  const FAN = { J: 0.2650, R0: 0.05, sail: 0.06, grow: 0.094 };        // N of moving air, about 5 m/s from a 10 cm fan: estimate; its spreading [H]
  const MAG = { Br: 1.30, R: 0.018, T: 0.0112, ball: 0.010 };          // 36 mm neodymium disc and 20 mm steel ball; Br typical of grade N42 (not looked up); thickness chosen for 1 N at 2 cm
  const BAL = { q: 100e-9, qc: 18e-9, reach: 0.16 };                   // both rubbed, unlike; balloon 12 cm and cup 4 cm from face to centre: estimate
  function magnetB(z) { const a = z + MAG.T, R2 = MAG.R * MAG.R; return MAG.Br / 2 * (a / Math.sqrt(a * a + R2) - z / Math.sqrt(z * z + R2)); }   // T, on the axis of a disc magnet (textbook)
  function pairForce(pair, gap, air) {
    const g = Math.max(0, gap || 0), A = clamp(num(air, 1), 0, 1);
    if (pair === "rope") return g > 0 ? 0 : 5;
    if (pair === "fan") { const w = FAN.R0 + FAN.grow * g; return A * FAN.J * (1 - Math.exp(-2 * Math.LN2 * FAN.sail * FAN.sail / (w * w))); }   // share of a bell-shaped jet that the sail stops
    if (pair === "magnet") {                                           // soft-iron ball in the disc's field: F = (2 pi a^3 / mu0) d(B^2)/dz; rough when nearly touching
      const z = g + MAG.ball, h = 1e-5, a3 = Math.pow(MAG.ball, 3); return TAU * a3 / (4e-7 * Math.PI) * (Math.pow(magnetB(z - h), 2) - Math.pow(magnetB(z + h), 2)) / (2 * h);
    }
    if (pair === "balloon") return -F(BAL.q, -BAL.qc, BAL.reach + g);  // air changes the electric pull by only 0.06 %
    if (pair === "earth") return 0.051 * G * Math.pow(6.371e6 / (6.371e6 + g), 2);
    if (pair === "chute") { const W = 0.051 * G; return { drag: A * W, weight: W }; }   // steady fall: the air's push has grown to the weight; no air, no push
    return 0;
  }

  /* ---------------------------------------------------------------- 4 · attract
     A foil ball (a conductor) on a thread, and a wand whose tip is a 3 cm plastic ball with fixed charge W.
     Exact for that case, by the method of images: the electrons in the ball act like -W a/r at a^2/r from its centre,
     with the rest of its charge at the centre.  F = KE W [ (q + W a/r)/r^2 - (W a/r)/(r - a^2/r)^2 ],  + = pushed away.
     (For the bare metal tip the wand's own electrons shift a little too; that is left out.) */
  const BALL = { R: 0.015, m: 0.30e-3, L: 0.165, tip: 0.015, q: 4e-9, dot: 3e8 };   // L: 15 cm of thread + the ball's radius
  function imageForce(W, q, r) { const a = BALL.R, im = W * a / r, d = r - a * a / r; return KE * W * ((q + im) / (r * r) - im / (d * d)); }
  function hangOrder(seed) { const r = rng(num(seed, 1) + 41), a = [4, -4, 0]; for (let i = 2; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return { A: a[0], B: a[1], C: a[2] }; }   // nC
  function hangStart(p) { const q = nC(hangOrder(p.order)[p.which || "A"]); return { t: 0, th: 0, w: 0, q, q0: q, W: nC(num(p.wand, 0)), set: num(p.wand, 0), stuck: false, shared: false, F: 0, r: num(p.d, 25) / 100, x: 0, y: 0 }; }
  // th + = leaning toward the wand; F, N, + = pulled toward the wand; W = charge on the wand now; x, y = ball from its resting place
  function hangStep(s, p, dt) {
    const d = Math.max(0.03, num(p.d, 25) / 100), set = clamp(num(p.wand, 0), -60, 60), L = BALL.L, m = BALL.m, reach = BALL.R + BALL.tip;
    if (set !== s.set) { s.set = set; s.W = nC(set); }                 // charging the wand again
    if (!s.shared) s.W = nC(set);
    const n = Math.max(1, Math.ceil(dt / 5e-4)), h = dt / n, I = m * L * L, c = 2 * 0.09 * Math.sqrt(G / L) * I;   // air and thread let it settle in a few seconds: estimate
    for (let i = 0; i < n; i++) {
      const x = L * Math.sin(s.th), y = L * (1 - Math.cos(s.th)), dx = d - x, dy = -y, r = Math.max(Math.hypot(dx, dy), reach);
      const pull = -imageForce(s.W, s.q, r), along = (dx * Math.cos(s.th) + dy * Math.sin(s.th)) / r;   // part of the pull along the swing
      const push = pull * along, back = m * G * Math.sin(s.th);
      s.F = pull; s.r = r;
      if (s.stuck) {
        const th = touchAngle(d);
        if (pull > 0 && th !== null && (push >= back || th <= 0)) { s.th = th; s.w = 0; s.t += h; continue; }
        s.stuck = false;                                               // wand off, sign too weak, or pulled away from it
      }
      s.w += ((push - back) * L - c * s.w) / I * h; s.th = clamp(s.th + s.w * h, -1.5, 1.5); s.t += h;
      const rr = Math.hypot(d - L * Math.sin(s.th), L * (1 - Math.cos(s.th)));
      if (rr <= reach) {
        const th = touchAngle(d); if (th !== null) s.th = th;
        if (p.tip === "metal" && s.W !== 0) { const half = (s.W + s.q) / 2; s.shared = s.shared || Math.abs(half - s.q) > 1e-13; s.W = s.q = half; s.w = 0; }   // two equal metal balls end up with equal shares
        else if (-imageForce(s.W, s.q, reach) > 0) { s.stuck = true; s.w = 0; }
        else s.w = Math.min(0, -0.3 * s.w);                            // just bumps
      }
    }
    s.x = L * Math.sin(s.th); s.y = L * (1 - Math.cos(s.th)); return s;
  }
  function touchAngle(d) {                                             // where on its arc the ball first meets the wand; null if out of reach
    const reach = BALL.R + BALL.tip, L = BALL.L, f = (th) => Math.hypot(d - L * Math.sin(th), L * (1 - Math.cos(th))) - reach;
    let a = 0; if (f(0) <= 1e-12) return 0;
    for (let b = 0.02; b < 1.5; a = b, b += 0.02) if (f(b) <= 0) { for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (f(c) > 0) a = c; else b = c; } return b; }
    return null;
  }
  const shiftCharge = (s) => 3 * EPS0 * KE * Math.abs(s.W) / (s.r * s.r) * Math.PI * BALL.R * BALL.R;   // C moved from one half of the ball to the other
  const shiftFrac = (s) => clamp(Math.abs(s.W) / 60e-9 * Math.pow(0.06 / s.r, 2), 0, 1);                // 1 = the strongest wand at the 6 cm stop
  const shiftDots = (s) => shiftCharge(s) / QE / BALL.dot;             // at 1 dot = 300 million electrons
  /* charge on the ball's skin where the angle from the wand direction has this cosine, counted in units of a 4 nC ball spread evenly:
     + = short of electrons (red), - = extra electrons (blue). A 4 nC ball far from any wand reads 1 everywhere */
  function surfaceDensity(cosine, s) { const a = BALL.R, r = s.r, W = s.W; return (s.q + W * a / r - W * a * (r * r - a * a) / Math.pow(a * a + r * r - 2 * a * r * cosine, 1.5)) / BALL.q; }

  /* ---------------------------------------------------------------- 5 · field: two 20 cm globes in a hall, and a small test ball
     (gravity switched off, as in the airlock: the 2 g ball is moved by the globes and slowed by the air) */
  const GLOBE = 0.10, TEST = { q: 20e-9, m: 0.002, r: 0.015 };
  function globes(p) { const L = p.L || [-0.6, 1.5, 0], R = p.R || [0.6, 1.5, 0]; return [{ x: L[0], y: L[1], z: L[2], q: nC(num(p.qL, 0)), r: GLOBE }, { x: R[0], y: R[1], z: R[2], q: nC(num(p.qR, 0)), r: GLOBE }]; }
  const globeField = (p, x, y, z, out) => E(globes(p), x, y, z, out);
  /* the lines of that field, as a drawing should show them. As many start or end on a globe as its share of the charge; the ones
     on the right globe are the mirror image of the ones on the left; most lie in the upright plane through both globes, the rest
     lean out of it, near and far. Every line is followed until it lands on a globe or leaves the hall, and none is left out.
     Points run the way a + test ball is pushed. from / to: 0 left, 1 right, null = far away */
  const HALL = [[-4.4, -4.4, 0.02], [4.4, 4.4, 3.55]];
  function follow(p, at, back, stop) {                                  // even steps of 8.5 cm along the direction of the force
    const P = [at.slice()], h = back ? -0.085 : 0.085, e = [0, 0, 0]; let [x, y, z] = at;
    for (let i = 1; i < 118; i++) {
      globeField(p, x, y, z, e); let l = Math.hypot(e[0], e[1], e[2]); if (!(l > 1e-6)) break;
      globeField(p, x + e[0] / l * h / 2, y + e[1] / l * h / 2, z + e[2] / l * h / 2, e); l = Math.hypot(e[0], e[1], e[2]); if (!(l > 1e-6)) break;
      x += e[0] / l * h; y += e[1] / l * h; z += e[2] / l * h; P.push([x, y, z]);
      if (stop(x, y, z) || x < HALL[0][0] || x > HALL[1][0] || y < HALL[0][1] || y > HALL[1][1] || z < HALL[0][2] || z > HALL[1][2]) break;
    }
    return P;
  }
  function fieldLines(p, full) {
    const Q = globes(p), C = Q.map((o) => [o.x, o.y, o.z]), q = Q.map((o) => o.q), mx = Math.max(Math.abs(q[0]), Math.abs(q[1])), out = []; if (!(mx > nC(0.5))) return out;
    const N = full || 20, d = C[1].map((v, i) => v - C[0][i]), L = Math.hypot(d[0], d[1], d[2]) || 1, u = d.map((v) => v / L), f = Math.abs(u[2]) > 0.98 ? [1, 0, 0] : [0, 0, 1], k = f[0] * u[0] + f[1] * u[1] + f[2] * u[2];
    let w = f.map((v, i) => v - k * u[i]); const lw = Math.hypot(w[0], w[1], w[2]); w = w.map((v) => v / lw); const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    [0, 1].forEach((g) => {
      const share = Math.abs(q[g]) / mx, back = q[g] < 0, o = 1 - g, opp = q[0] * q[1] < 0, live = Math.abs(q[o]) > nC(0.5), side = g ? -1 : 1, dirs = []; if (share < 0.01) return;
      const m = Math.max(2, 2 * Math.round(N * share / 2)), m2 = 2 * Math.round(N * share * 0.2); for (let j = 0; j < m; j++) dirs.push([(j + 0.5) / m * 2 * Math.PI, 0]); [-0.38, 0.38].forEach((t) => { for (let j = 0; j < m2; j++) dirs.push([(j + 0.5) / m2 * 2 * Math.PI, t]); });
      dirs.forEach(([a, t]) => {
        const c = Math.sqrt(1 - t * t), D = u.map((v, i) => side * c * Math.cos(a) * v + c * Math.sin(a) * w[i] + t * n[i]), r = GLOBE * 1.02, near = (x, y, z) => live && Math.hypot(x - C[o][0], y - C[o][1], z - C[o][2]) < r + 0.045;
        const P = follow(p, C[g].map((v, i) => v + D[i] * r), back, near), e = P[P.length - 1], hit = near(e[0], e[1], e[2]);
        if (hit) { if (back) return; const s = Math.hypot(e[0] - C[o][0], e[1] - C[o][1], e[2] - C[o][2]); if (s < GLOBE * 1.05 && P.length > 1) P.pop(); P.push(C[o].map((v, i) => v + (e[i] - v) / s * GLOBE)); }   // a line between the globes is drawn once, from the + one
        if (P.length < 5 && !hit) return; if (back) P.reverse();
        out.push({ P, from: back ? null : g, to: back ? g : hit && opp ? o : null });
      });
    });
    return out;
  }
  function testForce(p, pos) { const e = globeField(p, pos[0], pos[1], pos[2]); return [e[0] * TEST.q, e[1] * TEST.q, e[2] * TEST.q]; }
  const testStart = (pos) => ({ t: 0, x: pos[0], y: pos[1], z: pos[2], vx: 0, vy: 0, vz: 0, F: 0, state: "fly", trail: [[pos[0], pos[1], pos[2]]] });
  function testStep(s, p, dt) {                                        // state: 'fly' | 'globe' (it has landed, s.on = 0 left, 1 right) | 'away' (6 m off)
    if (s.state !== "fly") return s;
    const Q = globes(p), n = Math.max(1, Math.ceil(dt / 2e-3)), h = dt / n, e = [0, 0, 0];
    for (let i = 0; i < n && s.state === "fly"; i++) {
      E(Q, s.x, s.y, s.z, e); const k = TEST.q / TEST.m * h, v = Math.hypot(s.vx, s.vy, s.vz), f = v > 0 ? 1 / (1 + drag(v, 2 * TEST.r) / (TEST.m * v) * h) : 1;
      s.vx = (s.vx + e[0] * k) * f; s.vy = (s.vy + e[1] * k) * f; s.vz = (s.vz + e[2] * k) * f; s.F = TEST.q * Math.hypot(e[0], e[1], e[2]);
      s.x += s.vx * h; s.y += s.vy * h; s.z += s.vz * h; s.t += h;
      for (let g = 0; g < 2; g++) { const o = Q[g], d = Math.hypot(s.x - o.x, s.y - o.y, s.z - o.z), c = o.r + TEST.r; if (d < c) { const u = d > 1e-9 ? c / d : 0; s.x = o.x + (s.x - o.x) * u; s.y = o.y + (s.y - o.y) * u; s.z = o.z + (s.z - o.z) * u; s.vx = s.vy = s.vz = 0; s.state = "globe"; s.on = g; break; } }
      if (Math.hypot(s.x, s.y, s.z) > 6) s.state = "away";
      const L = s.trail[s.trail.length - 1]; if (Math.hypot(s.x - L[0], s.y - L[1], s.z - L[2]) > 0.01) s.trail.push([s.x, s.y, s.z]);
    }
    return s;
  }

  /* ---------------------------------------------------------------- 6 · charge
     Which gives electrons and which takes: the order and the scores are one published classroom list [T].
     The score is a rank, not a measured charge; turning it into an amount is our estimate: 50 nC for pairs 30 or more apart. */
  const RUB = [
    { id: "glass", name: "Glass", score: 100 }, { id: "hair", name: "Hair", score: 96 }, { id: "nylon", name: "Nylon", score: 92 }, { id: "wool", name: "Wool", score: 88 },
    { id: "paper", name: "Paper", score: 72 }, { id: "rubber", name: "Rubber", score: 48 }, { id: "pvc", name: "PVC", score: 20 }, { id: "teflon", name: "Teflon", score: 16 },
  ];
  const ROD6 = { area: 113.1, atoms: 1e15, top: 50, n0: 9.7, stroke: 0.25, sPer: 1 };   // cm2 of a 30 cm by 12 mm rod; atoms per cm2 of a solid's skin (order of magnitude); nC; strokes to 63 %; m; s
  const scoreOf = (id) => { for (let i = 0; i < RUB.length; i++) if (RUB[i].id === id) return RUB[i].score; return 0; };
  const rubTop = (p) => ROD6.top * clamp((scoreOf(p.rod) - scoreOf(p.mitt)) / 30, -1, 1);             // nC on the rod at the end: + if the rod is the giver
  const leakTime = (damp) => Math.pow(10, 5 - 0.05 * clamp(num(damp, 40), 20, 90));                   // s: 3 h at 20 %, 17 min at 40 %, 3 s at 90 % (estimate)
  const rubStart = () => ({ t: 0, rod: 0, mitt: 0, total: 0, crossed: 0, strokes: 0, each: 0 });
  // rubbing moves electrons between the two, never makes any; what leaks through damp air finds its way back to the other side
  function rubStep(s, p, dt, moved) {
    const n = Math.abs(moved || 0) / ROD6.stroke, top = rubTop(p), gain = (top - s.rod) * (1 - Math.exp(-n / ROD6.n0)), was = s.rod;
    s.each = n > 0 ? gain / n : 0; s.rod = (s.rod + gain) * Math.exp(-dt / leakTime(p.damp)); s.mitt = -s.rod; s.total = s.rod + s.mitt;
    s.crossed += Math.abs(gain) * 1e-9 / QE; s.strokes += n; s.t += dt; s.rate = dt > 0 ? (s.rod - was) / dt : 0; return s;   // nC, electrons, nC/s
  }
  function rubCharge(p) { const s = rubStart(), n = clamp(Math.round(num(p.strokes, 10)), 0, 30); for (let i = 0; i < n; i++) rubStep(s, p, ROD6.sPer, ROD6.stroke); return { rod: s.rod, mitt: s.mitt, each: s.each, total: s.total, crossed: s.crossed }; }   // one stroke a second
  const electrons = (q_nC) => Math.abs(q_nC) * 1e-9 / QE;
  const atomsPerElectron = (q_nC) => ROD6.atoms * ROD6.area / electrons(q_nC);

  /* ---------------------------------------------------------------- 7 · questions: forty readings, ball B always 40 nC */
  const COLOURS = ["red", "green", "blue", "yellow"], QB = 40;
  function reading(d, q, colour, r) { const F0 = F(nC(q), nC(QB), d / 100) * 1000; return { d, qA: q, F: F0 * (1 + 0.03 * (2 * r() - 1)), colour }; }   // cm, nC, mN, within 3 %
  const CLOUD = (function () {                                         // gaps are left on purpose, for the robot
    const L = [], add = (q, ds) => ds.forEach((d) => L.push([d, q]));
    add(40, [6, 9, 12, 15, 18, 21, 24]); add(20, [6, 9, 12, 15, 18, 21, 24]); add(60, [6, 9, 12, 15, 18]); add(30, [6, 9, 12, 15, 18, 21]);
    add(10, [6, 12, 18, 24]); add(50, [6, 12, 18]); add(40, [12, 12, 12]); add(20, [18, 18, 18]); add(25, [10]); add(45, [20]); return L;
  })();
  function cloudData(seed) {
    const r = rng(num(seed, 11)), readings = CLOUD.map((c) => reading(c[0], c[1], COLOURS[Math.floor(r() * 4)], r));
    [[12, 40], [18, 20]].forEach((k) => { let n = 0; readings.forEach((o) => { if (o.d === k[0] && o.qA === k[1]) o.colour = COLOURS[n++]; }); });   // the same shot in all four colours
    const pick = (list) => list.map((k) => readings.find((o) => o.d === k[0] && o.qA === k[1]));
    return { readings, teams: { A: pick([[6, 10], [9, 30], [12, 60]]), B: pick([[6, 40], [9, 40], [12, 40]]) } };
  }
  const robotRead = (d, q, k, colour) => reading(clamp(d, 6, 24), clamp(q, 10, 60), colour || COLOURS[(k || 0) % 4], rng(900 + (k || 0)));
  /* the sheet of glass. across 'charge': it stands at one charge (nC) and shows force against distance; across 'distance': the other way.
     Turned, it cuts through both. The cube runs 6-24 cm and 10-60 nC; the sheet is 6 % of its half-width thick each way */
  function onSheet(readings, k) {
    const a = num(k.turn, 0) * DEG, ud = (d) => (d - 15) / 9, uq = (q) => (q - 35) / 25, ch = k.across !== "distance", at = ch ? uq(num(k.at, 40)) : ud(num(k.at, 12)), out = [];
    readings.forEach((o, i) => { const u = ch ? uq(o.qA) : ud(o.d), w = ch ? ud(o.d) : uq(o.qA); if (Math.abs((u - at) * Math.cos(a) + w * Math.sin(a)) < 0.06) out.push(i); });
    return out;
  }
  /* is it a fair question, and can these readings answer it? tiles {change, keep}: 'distance' | 'charge' | 'colour'; keep may be a list, or 'both'.
     p.readings, else p.team ('A' or 'B'), else the whole cloud; p.extra = robot readings.
     why: 'ok' | 'same' (keeps what it changes) | 'two' (something else that matters is left free: `loose`) | 'nodata'
     answer: 'weaker' | 'stronger' as the changed thing grows, 'none' = makes no difference, null = cannot tell */
  function judge(tiles, p) {
    p = p || {}; const T = ["distance", "charge", "colour"], val = { distance: (o) => o.d, charge: (o) => o.qA, colour: (o) => o.colour };
    const ch = tiles.change, keep = tiles.keep === "both" ? T.filter((t) => t !== ch) : [].concat(tiles.keep || []);
    if (keep.indexOf(ch) >= 0) return { ok: false, answer: null, why: "same", idx: [] };
    const loose = ["distance", "charge"].filter((t) => t !== ch && keep.indexOf(t) < 0);
    if (loose.length) return { ok: false, answer: null, why: "two", loose: loose[0], idx: [] };
    const D = cloudData(), R = (p.readings || (p.team ? D.teams[p.team] : D.readings)).concat(p.extra || []), groups = {};
    R.forEach((o, i) => { const k = keep.map((t) => val[t](o)).join("|"); (groups[k] = groups[k] || []).push(i); });
    let best = null, many = 1; Object.keys(groups).forEach((k) => { const g = groups[k], v = {}; g.forEach((i) => { v[val[ch](R[i])] = 1; }); const n = Object.keys(v).length; if (n > many) { many = n; best = g; } });
    if (!best) return { ok: false, answer: null, why: "nodata", idx: [] };
    const f = best.map((i) => R[i].F), lo = Math.min.apply(null, f), hi = Math.max.apply(null, f); let answer = "none";
    if (ch !== "colour" && hi / lo > 1.07) { const s = best.slice().sort((a, b) => val[ch](R[a]) - val[ch](R[b])); answer = R[s[s.length - 1]].F > R[s[0]].F ? "stronger" : "weaker"; }   // two equal shots differ by up to 6 %
    return { ok: true, answer, why: "ok", idx: best };
  }

  /* ---------------------------------------------------------------- 8 · distance [C], at twice its size
     The arm's angle a (from the fixed ball), the straight distance r = 2A sin(a/2), and the wire's twist = a + knob are solved together:
     push x lever A cos(a/2) = stiffness x twist. The stiffness is set so that 36 degrees holds two 40 nC balls 12 cm apart. */
  const ARM = { A: 0.20, q: 40e-9, I: 1.0e-4, c: 2.0e-4, ball: 0.015, leak: 240 };                   // m; C; kg m2 and N m s (5 g arm, settles in about 4 s) and s for damp air: estimates
  const angleOf = (r) => 2 * Math.asin(clamp(r / (2 * ARM.A), 0, 1)), chord = (a) => 2 * ARM.A * Math.sin(a / 2);
  const pushTurn = (r, q) => F(q, q, r) * ARM.A * Math.cos(angleOf(r) / 2);
  const WIRE = pushTurn(0.12, ARM.q) / (36 * DEG);                     // N m per radian
  const twistFor = (r) => pushTurn(r, ARM.q) / WIRE / DEG;             // degrees of twist that hold the balls r apart
  const knobFor = (r) => twistFor(r) - angleOf(r) / DEG;               // degrees on the knob
  function restAngle(knob, q) { let lo = 2 * Math.asin(ARM.ball / ARM.A), hi = Math.PI - 1e-6; const f = (a) => pushTurn(chord(a), q) - WIRE * (a + knob); if (f(lo) < 0) return lo; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (f(m) > 0) lo = m; else hi = m; } return lo; }
  function twistOut(s) { s.r = chord(s.a); s.F = F(s.q, s.q, s.r); s.twist = s.a / DEG + s.knob; return s; }
  function twistStart(p) { const k = num(p.knob, 0); return twistOut({ knob: k, a: restAngle(k * DEG, ARM.q), w: 0, r: 0, F: 0, twist: 0, t: 0, q: ARM.q }); }
  function twistStep(s, p, dt) {
    const want = clamp(num(p.knob, 0), -90, 330), n = Math.max(1, Math.ceil(dt / 1e-3)), h = dt / n, lo = 2 * Math.asin(ARM.ball / ARM.A), damp = !!+p.damp || p.damp === "damp";
    for (let i = 0; i < n; i++) {
      s.knob += clamp(want - s.knob, -180 * h, 180 * h);               // a hand turns it at half a turn a second
      if (damp) s.q *= Math.exp(-h / ARM.leak);
      const M = pushTurn(chord(s.a), s.q) - WIRE * (s.a + s.knob * DEG) - ARM.c * s.w;
      s.w += M / ARM.I * h; s.a += s.w * h; s.t += h;
      if (s.a < lo) { s.a = lo; s.w = Math.abs(s.w) * 0.2; } else if (s.a > Math.PI - 0.02) { s.a = Math.PI - 0.02; s.w = -Math.abs(s.w) * 0.2; }
    }
    return twistOut(s);
  }
  const FRAME = 0.08 * 4 * Math.PI * 0.06 * 0.06;                      // m2, 36 cm2: a curved frame 6 cm by 6 cm
  const linesThrough = (r) => Math.round(400 * Math.min(1, FRAME / (4 * Math.PI * r * r)));
  /* Coulomb's three readings [C]; `law` = the twist an exact inverse square needs, from his first one. His third is about 12 % short of it */
  const COULOMB = [[36, 36], [18, 144], [8.5, 575.5]].map((c) => { const g = (d) => Math.cos(d * DEG / 2) / Math.pow(Math.sin(d * DEG / 2), 2); return { apart: c[0], twist: c[1], law: 36 * g(c[0]) / g(36) }; });

  /* ---------------------------------------------------------------- 9 · magnitude: a ball that floats over another
     0.10 g is what the hollow ball and each paper ring weigh on a balance in air */
  const FLOAT = { m: 1e-4, ring: 1e-4, low: 0.04, up: 0.015, mark: 0.12, top: 0.60, portion: 20, rub: 0.15 };
  const upQ = (p) => nC(clamp(num(p.qUp, 0), 0, 60)), lowQ = (p) => nC(clamp(num(p.qLow, 0), 0, 240));   // past 60 nC on a 3 cm ball the air carries the extra away
  const floatW = (p) => (FLOAT.m + FLOAT.ring * clamp(Math.round(num(p.rings, 0)), 0, 8)) * G;
  const floatAt = (p) => clamp(Math.sqrt(KE * lowQ(p) * upQ(p) / floatW(p)), FLOAT.low + FLOAT.up, FLOAT.top);   // m, centre to centre
  function floatStart(p) { const z = FLOAT.low + FLOAT.up; return { t: 0, z, v: 0, F: F(lowQ(p), upQ(p), z), hold: 0, state: "sit" }; }
  function floatStep(s, p, dt) {                                       // state 'sit' | 'float' | 'top' (stopped by the bead at the top of the thread)
    const W = floatW(p), m = W / G, k = KE * lowQ(p) * upQ(p), min = FLOAT.low + FLOAT.up, n = Math.max(1, Math.ceil(dt / 1e-3)), h = dt / n;
    for (let i = 0; i < n; i++) {
      const w0 = Math.sqrt(2 * G / Math.max(min, Math.sqrt(k / W)));   // its own bobbing rate; the thread's rub takes 15 % of critical (estimate)
      const Fq = k / (s.z * s.z), v = Math.abs(s.v), c = 2 * FLOAT.rub * m * w0 + (v > 1e-9 ? drag(v, 2 * FLOAT.up) / v : 0);
      s.v = (s.v + (Fq - W) / m * h) / (1 + c / m * h); s.z += s.v * h; s.t += h; s.state = "float"; s.hold = 0;
      if (s.z <= min) { s.z = min; if (s.v < 0) s.v = v > 0.05 ? -0.2 * s.v : 0; if (Fq <= W) { s.state = "sit"; s.hold = W - Fq; } }   // hold: N, the lower ball's own push by touch
      else if (s.z >= FLOAT.top) { s.z = FLOAT.top; if (s.v > 0) s.v = 0; if (Fq >= W) { s.state = "top"; s.hold = W - Fq; } }
    }
    s.F = k / (s.z * s.z); return s;
  }
  function pairsOf(p, z) { const low = clamp(num(p.qLow, 0), 0, 240) / FLOAT.portion, up = clamp(num(p.qUp, 0), 0, 60) / FLOAT.portion, each = F(nC(20), nC(20), z || FLOAT.mark); return { low, up, pairs: low * up, each, F: low * up * each }; }   // N at z, or at the mark
  // grams on the balance, which was set to zero with the lower ball alone on it
  const scaleReading = (p, s) => (s.F + (s.state === "sit" ? s.hold : 0)) / G * 1000;

  /* ---------------------------------------------------------------- 10 · lightning
     Field 400 m square, centre 0,0, z up. Charge region taken as a ball 1 km in radius: at 16.7 C its edge reaches 150 kV/m, about
     the most that is ever found in storms [M][R]. That is a twentieth of what tears open air in a laboratory, and how a cloud
     manages it is still being studied. So `strain` = how near the cloud is to making lightning. */
  const STORM = { base: 1000, half: 200, step: 50, R: 1000, Emax: 1.5e5, vDown: 2e5, vUp: 0.9e8, tau: 6, C: 40 };   // speeds [R][W]; 40 C at 30 m/s and the fast 6 s build-up: estimates for the stage
  const OBJ = {
    barn: { x: -45, y: 20, h: 9, w: 12, d: 18, name: "barn" }, tree: { x: 55, y: -35, h: 20, r: 6, name: "tree" }, hill: { x: 100, y: 110, h: 25, r: 45, name: "hill" },
  };
  const groundZ = (x, y) => { const H = OBJ.hill, a = (x - H.x) / H.r, b = (y - H.y) / H.r; return H.h * Math.exp(-(a * a + b * b)); };
  const strainOf = (q) => KE * q / (STORM.R * STORM.R) / STORM.Emax;
  const cloudQ = (lift) => STORM.C * clamp(num(lift, 0), 0, 30) / 30;  // C, once it has settled
  const cloudStart = () => ({ t: 0, q: 0, strain: 0, ready: false });
  function cloudStep(s, p, dt) { s.q += (cloudQ(p.lift) - s.q) * (1 - Math.exp(-dt / STORM.tau)); s.t += dt; s.strain = strainOf(s.q); s.ready = s.strain >= 1; return s; }
  function cloudSpend(s) { s.q = Math.max(0, s.q - 15); s.strain = strainOf(s.q); s.ready = s.strain >= 1; return s; }   // a flash brings down some 15 C (estimate; tens of coulombs is usual)
  const nearBarn = (x, y, m) => Math.abs(x - OBJ.barn.x) <= OBJ.barn.w / 2 + m && Math.abs(y - OBJ.barn.y) <= OBJ.barn.d / 2 + m;
  function targets(p) {                                                // the points a rising spark can start from
    const B = OBJ.barn, T = OBJ.tree, H = OBJ.hill, L = [];
    const h = clamp(num(p.rodH, 0), 0, 30), x = num(p.rodX, 0), y = num(p.rodY, 0); if (h > 0) L.push({ k: "rod", x, y, z: groundZ(x, y) + h });
    [-1, 0, 1].forEach((i) => L.push({ k: "barn", x: B.x, y: B.y + i * B.d / 2, z: groundZ(B.x, B.y) + B.h }));
    L.push({ k: "tree", x: T.x, y: T.y, z: groundZ(T.x, T.y) + T.h }, { k: "hill", x: H.x, y: H.y, z: groundZ(H.x, H.y) }); return L;
  }
  const strikeDist = (I) => 10 * Math.pow(I, 0.65);                    // m, from the current in kA [S]
  function wiggle(a, b, r, amp, n) { const out = [a]; for (let i = 1; i < n; i++) { const u = i / n, k = amp * Math.sin(Math.PI * u); out.push([a[0] + (b[0] - a[0]) * u + k * (r() - 0.5), a[1] + (b[1] - a[1]) * u + k * (r() - 0.5), a[2] + (b[2] - a[2]) * u]); } out.push(b); return out; }
  /* One flash. The leader wanders down in 50 m steps and knows nothing of what is below. Only when its tip comes within the striking
     distance of something does a spark climb from that thing and close the gap: first come, first hit. */
  function strike(p, seed) {
    const q = cloudQ(p.lift);
    if (strainOf(q) < 1) return { hit: "none", at: null, leader: [], branches: [], up: [], others: [], tDown: 0, tUp: 0, I: 0, reach: 0, burn: false };
    const r = rng(num(seed, 1) * 7 + 3), gauss = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());
    const I = clamp(30 * Math.exp(0.6 * gauss()), 5, 150), reach = strikeDist(I), S = STORM;           // kA: median 30 [R]; the spread is an estimate
    // the storm's middle passes over the farm: the wander would come down evenly over the inner 180 m square
    const dirs = [], end = [(r() - 0.5) * 180, (r() - 0.5) * 180]; let sx = 0, sy = 0, z = S.base, tx = 0, ty = 0;
    while (z > reach) { tx = 0.5 * tx + 0.42 * gauss(); ty = 0.5 * ty + 0.42 * gauss(); const n = Math.sqrt(1 + tx * tx + ty * ty), d = [tx / n * S.step, ty / n * S.step, -S.step / n]; dirs.push(d); z += d[2]; sx += d[0]; sy += d[1]; }
    let x = end[0] - sx, y = end[1] - sy; z = S.base; const leader = [[x, y, z]], T = targets(p); let hit = null;
    for (let i = 0; i < dirs.length && !hit; i++) {
      const d = dirs[i];
      if (z + d[2] > reach + 60) { x += d[0]; y += d[1]; z += d[2]; leader.push([x, y, z]); continue; }     // nothing here is taller than 60 m
      for (let j = 1; j <= 25; j++) {                                  // looked at every 2 m
        const X = x + d[0] * j / 25, Y = y + d[1] * j / 25, Z = z + d[2] * j / 25; let best = 1e9;
        for (let k = 0; k < T.length; k++) { const o = T[k], D = Math.hypot(X - o.x, Y - o.y, Z - o.z); if (D <= reach && D < best) { best = D; hit = { k: o.k, at: [o.x, o.y, o.z] }; } }
        if (!hit && Z - groundZ(X, Y) <= reach) hit = { k: "ground", at: [X, Y, groundZ(X, Y)] };
        if (hit) { leader.push([X, Y, Z]); break; }
      }
      if (!hit) { x += d[0]; y += d[1]; z += d[2]; leader.push([x, y, z]); }
    }
    // the last gap: the spark from below and the leader each cross about half of it
    const tip = leader[leader.length - 1], a = hit.at, mid = [(tip[0] + a[0]) / 2 + 0.08 * reach * (r() - 0.5), (tip[1] + a[1]) / 2 + 0.08 * reach * (r() - 0.5), (tip[2] + a[2]) / 2];
    const up = wiggle(a, mid, r, reach * 0.12, 7); wiggle(tip, mid, r, reach * 0.12, 5).slice(1).forEach((q3) => leader.push(q3));
    // things nearly as close send up a spark too, and lose
    const others = []; T.forEach((o) => { const D = Math.hypot(tip[0] - o.x, tip[1] - o.y, tip[2] - o.z); if (o.k !== hit.k && !(o.k === "barn" && others.some((q4) => q4.from === "barn")) && D < 2 * reach) { const u = 0.3 * reach / D, b = [o.x, o.y, o.z]; others.push({ from: o.k, path: wiggle(b, [b[0] + (tip[0] - b[0]) * u, b[1] + (tip[1] - b[1]) * u, b[2] + (tip[2] - b[2]) * u], r, 4, 5) }); } });
    const branches = []; for (let i = 2; i < leader.length - 8; i++) if (r() < 0.45) {
      const b = [leader[i].slice()], n = 2 + Math.floor(r() * 5); let vx = 1.6 * (r() - 0.5), vy = 1.6 * (r() - 0.5);
      for (let j = 0; j < n; j++) { const L = b[b.length - 1], w = 18 + 22 * r(), m = Math.sqrt(1 + vx * vx + vy * vy), Z = L[2] - w / m; if (Z < reach) break; b.push([L[0] + vx / m * w, L[1] + vy / m * w, Z]); vx += 0.6 * (r() - 0.5); vy += 0.6 * (r() - 0.5); }
      if (b.length > 1) branches.push(b);
    }
    const len = (P) => { let s = 0; for (let i = 1; i < P.length; i++) s += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); return s; };
    const down = len(leader), all = down + len(up), wired = !!+p.wire || p.wire === "on", barn = nearBarn(num(p.rodX, 0), num(p.rodY, 0), 6);
    // where the current goes: a rod with its wire leads it into the earth; without one, a rod at the barn sends it through the beams
    const path = hit.k === "rod" ? (wired ? "wire" : barn ? "barn" : "pole") : hit.k;
    return { hit: hit.k, at: a, leader, branches, up, others, meet: mid, tDown: down / S.vDown, tUp: all / S.vUp, I, reach, path, burn: hit.k === "barn" || path === "barn", len: all };
  }
  function storms(p, n, seed) { const out = []; for (let i = 0; i < (n || 20); i++) { const s = strike(p, num(seed, 0) * 1000 + i + 1); if (s.hit !== "none") out.push({ hit: s.hit, at: s.at, I: s.I, burn: s.burn }); } return out; }
  const guardOf = (h, I) => { const D = strikeDist(I || 30); return h <= 0 ? 0 : h >= D ? D : Math.sqrt(2 * D * h - h * h); };   // m round a rod where flat ground cannot be hit first
  const soundDelay = (m) => m / 343;                                   // s, air at 20 °C
  const sparkVolts = (gap) => EAIR * gap;                              // a door-knob spark, 4 mm: about 12,000 V

  window.G8C_M1 = {
    KE, F, nC, E, QE, EAIR, G, skinField, drag, rng,
    STONE, FLOORS, stoneStart, stoneStep, LAUNCH, ROD, BEAD, WALL, rodE, rodQ, orbitV, beadStart, beadStep, beadEnergy, PAIRS, pairForce,
    BALL, hangOrder, hangStart, hangStep, imageForce, shiftFrac, shiftCharge, shiftDots, surfaceDensity,
    GLOBE, TEST, globes, globeField, fieldLines, testForce, testStart, testStep, RUB, rubStart, rubStep, rubCharge, leakTime, electrons, atomsPerElectron,
    COLOURS, cloudData, robotRead, onSheet, judge, ARM, WIRE, COULOMB, twistFor, knobFor, twistStart, twistStep, linesThrough, FRAME,
    FLOAT, floatStart, floatStep, floatAt, pairsOf, scaleReading, STORM, OBJ, groundZ, cloudStart, cloudStep, cloudSpend, cloudQ, strainOf, strike, storms, guardOf, soundDelay, sparkVolts,
  };
})();
