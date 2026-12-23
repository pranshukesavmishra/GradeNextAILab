/* ===========================================================================
   8C-2 · Magnets and Electromagnets: the physics, with no drawing (window.G8C_M2).
   SI units inside (B in tesla, lengths in metres); a lab parameter p keeps the units printed on its slider.
   Every state is a plain object, changed in place and returned. dt up to 0.05 s. The only chance is a seeded one.
   B is written into `out` = [Bx, By, Bz]. It is B, not H, so lines of it run on through a magnet and close.

   Sources (looked up December 2026; "estimate" = ours; "from memory" = believed standard, not looked up):
   [E] uniformly magnetised block: closed form as in Engel-Herbert & Hesjedal, J. Appl. Phys. 97 (2005) 074504
       (paper found, its formulas not opened: these are derived here from sheets of pole on the two ends, and tested).
   [D] Eclipse Magnetics ferrite sheet: C5 ceramic 0.380 T, 4.9-5.1 g/cm3. Supermagnete table: N42 1.29-1.32 T.
   [Q] Curie points: iron 1043 K = 770 °C, nickel 627 K = 354 °C (Wikipedia, "Curie temperature"); other lists say 358 °C.
   [K] Kuz'min's fit of magnetism against heat, m = [1 - s t^1.5 - (1-s) t^2.5]^(1/3), t = T/Tc in kelvin; s = 0.35 iron, 0.15 nickel from memory.
   [U] US Mint coin table: five-cent coin 25 % nickel, rest copper, 5.000 g, 21.21 mm.
   [G] IGRF-14 for 2025.0: g10 -29350.0, g11 -1410.3, h11 4545.5 nT, so the two-pole part is 29.73 uT at its equator.
   [N] NOAA NCEI, World Magnetic Model 2025: dip poles 85.762 N 139.298 E and 63.851 S 135.078 E; mean drift 36 and 9 km a year;
       two-pole axis comes out at 80.85 N 72.76 W.
   [S] Shue et al., J. Geophys. Res. 103 (1998) 17691: edge of the Earth's field r = r0 (2/(1+cos a))^0.58.
   [A] NOAA SWPC, Tips on Viewing the Aurora: down to about 67° magnetic latitude when quiet, 48° at Kp 9.
   [R] last reversal 773,000 years ago (Chiba and North Atlantic cores); how long it took is argued: some 4,000 to 20,000 years.
   =========================================================================== */
(function () {
  "use strict";
  const MU0 = 4e-7 * Math.PI, G = 9.81, QE = 1.602177e-19, NCU = 8.49e28, TAU = Math.PI * 2, DEG = Math.PI / 180;   // free electrons in a m3 of copper: textbook value
  const clamp = (x, a, b) => x < a ? a : x > b ? b : x, num = (x, d) => (x === undefined || x === null || isNaN(+x) ? d : +x);
  function rng(seed) {                                                 // mulberry32
    let s = ((seed | 0) * 2654435761 + 1013904223) | 0;
    return function () { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ---------------------------------------------------------------- blocks [E]
     M = {x, y, z centre; l along its N-S line, w across, h up; ang turn about z; J strength in tesla}. The N end faces its own +X. */
  const sqrt = Math.sqrt, log = Math.log, atan = Math.atan, sin = Math.sin, cos = Math.cos;            // held here: this part runs thousands of times a frame
  const lnp = (v, R, q) => v >= 0 ? log(v + R + 1e-30) : log((q + 1e-30) / (R - v));                   // ln(v + R) without loss when v is negative
  function sheet(X, y, z, w, h, s, o) {                                // an end face at X = 0, spread evenly with pole, field at (X, y, z)
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const u = i ? y - w / 2 : y + w / 2, v = j ? z - h / 2 : z + h / 2, g = i === j ? s : -s, X2 = X * X, R = sqrt(X2 + u * u + v * v);
      if (X !== 0) o[0] += g * atan(u * v / (X * R));
      o[1] -= g * lnp(v, R, X2 + u * u); o[2] -= g * lnp(u, R, X2 + v * v);
    }
  }
  const T3 = [0, 0, 0];
  function addBlock(M, x, y, z, out) {
    const a = M.ang || 0, c = a ? cos(a) : 1, s = a ? sin(a) : 0, dx = x - M.x, dy = y - M.y, Z = z - (M.z || 0), X = c * dx + s * dy, Y = c * dy - s * dx, k = M.J / (2 * TAU), o = T3, ex = M.l / 2;
    o[0] = o[1] = o[2] = 0; sheet(X - ex, Y, Z, M.w, M.h, k, o); sheet(X + ex, Y, Z, M.w, M.h, -k, o);
    if (X < ex && X > -ex && Y < M.w / 2 && Y > -M.w / 2 && Z < M.h / 2 && Z > -M.h / 2) o[0] += M.J;      // inside: B = mu0 H + J
    out[0] += c * o[0] - s * o[1]; out[1] += s * o[0] + c * o[1]; out[2] += o[2];
  }
  function blockB(M, x, y, z, out) { out = out || [0, 0, 0]; out[0] = out[1] = out[2] = 0; addBlock(M, x, y, z, out); return out; }
  function blocksB(list, x, y, z, out) { out = out || [0, 0, 0]; out[0] = out[1] = out[2] = 0; for (let i = 0; i < list.length; i++) addBlock(list[i], x, y, z, out); return out; }
  // Gauss points and weights on -1..1
  const GP = { 3: [[-0.7745966692, 5 / 9], [0, 8 / 9], [0.7745966692, 5 / 9]], 6: [[-0.9324695142, 0.1713244924], [-0.6612093865, 0.3607615730], [-0.2386191861, 0.4679139346], [0.2386191861, 0.4679139346], [0.6612093865, 0.3607615730], [0.9324695142, 0.1713244924]] };
  const TB = [0, 0, 0];
  /* push of block (or list of blocks) a on block b, summed over b's two pole faces: N, and N m about b's centre (+ = anticlockwise seen from +z) */
  function blockForce(a, b, order) {
    const L = Array.isArray(a) ? a : [a], g = GP[order || 6], c = Math.cos(b.ang || 0), s = Math.sin(b.ang || 0); let fx = 0, fy = 0, tq = 0;
    for (let e = -1; e <= 1; e += 2) for (let i = 0; i < g.length; i++) for (let j = 0; j < g.length; j++) {
      const X = e * b.l / 2, Y = g[i][0] * b.w / 2, rx = c * X - s * Y, ry = s * X + c * Y, B = blocksB(L, b.x + rx, b.y + ry, (b.z || 0) + g[j][0] * b.h / 2, TB);
      const k = e * b.J / MU0 * g[i][1] * g[j][1] * b.w * b.h / 4; fx += k * B[0]; fy += k * B[1]; tq += k * (rx * B[1] - ry * B[0]);
    }
    return { fx, fy, torque: tq };
  }

  /* ---------------------------------------------------------------- 1 · poles */
  const BAR = { L: 0.08, a: 0.015, J: 0.38, rho: 4900 };               // C5 ceramic [D]
  const CUBE = { x: 0, y: 0, z: 0, l: 0.010, w: 0.010, h: 0.010, ang: 0, J: 1.30 };                   // N42 [D]
  const PLATE = { x: 0, y: 0, z: 0, l: 0.025, w: 0.150, h: 0.100, ang: 0, J: 0.40 };                  // strong ceramic; magnetised through its 2.5 cm
  const barPiece = (x, l) => ({ x, y: 0, z: 0, l, w: BAR.a, h: BAR.a, ang: 0, J: BAR.J, vx: 0, vy: 0, om: 0, state: "free", to: -1 });
  function cutBar(cuts, L) {                                           // pieces lie where they were in the bar, whose middle is 0. The cut takes nothing away
    L = L || BAR.L; const c = [0].concat((cuts || []).slice().sort((a, b) => a - b).filter((v) => v > 1e-4 && v < L - 1e-4), [L]), out = [];
    for (let i = 1; i < c.length; i++) if (c[i] - c[i - 1] > 1e-6) out.push(barPiece((c[i] + c[i - 1]) / 2 - L / 2, c[i] - c[i - 1])); return out;
  }
  const onAxis = (M, d) => blockB({ x: 0, y: 0, z: 0, l: M.l, w: M.w, h: M.h, ang: 0, J: M.J }, M.l / 2 + d, 0, 0, [0, 0, 0])[0];
  const faceStrength = (l, d) => onAxis(barPiece(0, l), d === undefined ? 0.002 : d);
  const strengthAt = (which, dist) => onAxis(which === "plate" ? PLATE : which === "bar" ? barPiece(0, BAR.L) : typeof which === "object" ? which : CUBE, dist);
  const pieceMass = (b) => BAR.rho * b.l * b.w * b.h;
  /* one piece let go on the bench, the others held. Rubbing: 0.40 to start, 0.30 sliding (ceramic on wood; estimate).
     state 'free' | 'snap' (stuck to piece `to`, lined up). It starts a hair off straight, as every hand lets go: N facing N turns over by itself */
  const RUBB = { still: 0.40, slide: 0.30, tilt: 0.08 };
  function pieceStep(pieces, i, dt) {
    const b = pieces[i]; if (b.state === "snap") return b;
    const L = pieces.filter((_, k) => k !== i), m = pieceMass(b), N = m * G, I = m * (b.l * b.l + b.w * b.w) / 12, arm = (b.l + b.w) / 4;   // arm: how far out the rubbing acts, on average
    if (!L.length) return b;
    b.vx = b.vx || 0; b.vy = b.vy || 0; b.om = b.om || 0;
    const still = () => b.vx === 0 && b.vy === 0 && b.om === 0;
    const n = Math.max(1, Math.ceil(dt / 2e-3)), h = dt / n;
    for (let k = 0; k < n; k++) {
      let near = 0; for (let j = 1; j < L.length; j++) if (Math.hypot(L[j].x - b.x, L[j].y - b.y) < Math.hypot(L[near].x - b.x, L[near].y - b.y)) near = j;
      const A = L[near], rel = (b.ang || 0) - (A.ang || 0); if (still() && !b.rub && Math.abs(Math.sin(rel)) < RUBB.tilt) { b.ang = (b.ang || 0) + RUBB.tilt; b.rub = 1; }
      const f = blockForce(L, b, 3), F = Math.hypot(f.fx, f.fy); b.F = F; b.fx = f.fx; b.fy = f.fy; b.torque = f.torque;
      if (still() && F / (RUBB.still * N) + Math.abs(f.torque) / (RUBB.still * N * arm) < 1) return b;                 // held by the bench
      // rubbing is shared between sliding and turning, each against its own motion
      const sp = Math.hypot(b.vx, b.vy), rim = Math.abs(b.om) * arm, tot = Math.hypot(sp, rim) + 1e-9, R = RUBB.slide * N;
      b.vx += f.fx / m * h; b.vy += f.fy / m * h; b.om += f.torque / I * h;
      const v2 = Math.hypot(b.vx, b.vy), dv = R / m * h * (sp > 0 ? sp / tot : 1), dw = R * arm / I * h * (rim > 0 ? rim / tot : 1);
      if (v2 > dv) { b.vx -= b.vx / v2 * dv; b.vy -= b.vy / v2 * dv; } else b.vx = b.vy = 0;
      if (Math.abs(b.om) > dw) b.om -= Math.sign(b.om) * dw; else b.om = 0;
      const go = Math.min(1, 0.004 / (Math.hypot(b.vx, b.vy) * h + 1e-12)); b.x += b.vx * h * go; b.y += b.vy * h * go; b.ang += clamp(b.om * h, -0.3, 0.3);
      for (let j = 0; j < pieces.length; j++) if (j !== i) {
        const o = pieces[j], hit = overlap(o, b); if (!hit) continue;
        const pull = f.fx * hit.nx + f.fy * hit.ny;                    // n points from the other piece to this one; less than 0 = held on
        b.x += hit.nx * hit.d; b.y += hit.ny * hit.d; const vn = b.vx * hit.nx + b.vy * hit.ny; if (vn < 0) { b.vx -= 1.2 * vn * hit.nx; b.vy -= 1.2 * vn * hit.ny; } b.om *= 0.6;
        if (pull < 0) lineUp(o, b, j);
      }
      if (b.state === "snap") break;
    }
    return b;
  }
  function corners(b) { const c = Math.cos(b.ang || 0), s = Math.sin(b.ang || 0), o = []; [[1, 1], [1, -1], [-1, -1], [-1, 1]].forEach((k) => { const X = k[0] * b.l / 2, Y = k[1] * b.w / 2; o.push([b.x + c * X - s * Y, b.y + s * X + c * Y]); }); return o; }
  function overlap(a, b) {                                             // two rectangles on the bench: the shortest way out, or null
    const A = corners(a), B = corners(b); let best = null;
    for (const q of [a, b]) for (let k = 0; k < 2; k++) {
      const t = (q.ang || 0) + k * Math.PI / 2; let nx = Math.cos(t), ny = Math.sin(t); if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
      const d = Math.max.apply(null, A.map((p) => p[0] * nx + p[1] * ny)) - Math.min.apply(null, B.map((p) => p[0] * nx + p[1] * ny)); if (d <= 0) return null; if (!best || d < best.d) best = { nx, ny, d };
    }
    return best;
  }
  function lineUp(a, b, j) {                                           // once they touch they pull each other straight: end to end, or side by side the other way round
    const c = Math.cos(a.ang || 0), s = Math.sin(a.ang || 0), X = c * (b.x - a.x) + s * (b.y - a.y), Y = c * (b.y - a.y) - s * (b.x - a.x), end = Math.abs(X) / (a.l + b.l) >= Math.abs(Y) / (a.w + b.w);
    const same = Math.cos((b.ang || 0) - (a.ang || 0)) >= 0; if (end !== same) return;                                 // touching but not yet turned the right way: keep moving
    const u = end ? Math.sign(X) * (a.l + b.l) / 2 : clamp(X, -(a.l + b.l) / 4, (a.l + b.l) / 4), v = end ? 0 : Math.sign(Y) * (a.w + b.w) / 2;
    b.x = a.x + c * u - s * v; b.y = a.y + s * u + c * v; b.ang = (a.ang || 0) + (end ? 0 : Math.PI); b.vx = b.vy = b.om = 0; b.state = "snap"; b.to = j;
  }
  const barForce = (gap, unlike) => { const a = barPiece(0, BAR.L), b = barPiece(BAR.L + gap, BAR.L); if (unlike === false) b.ang = Math.PI; return -blockForce(a, b).fx; };   // N, + = pull together

  /* ---------------------------------------------------------------- 2 · materials
     The strong magnet of this set-up: a 13 mm N42 cube, its N end down. A thing becomes a magnet in its field: J = B/D, no more than the metal can hold
     (D = how much its own new ends fight back, set by shape: 1/3 for a cube; for a nail standing along the field hardly any, 0.02 with the iron's own
     unwillingness, estimate). Pull = J x volume x slope of B / mu0; on a nail that is J x its end's area x (B at the near end - B at the far end) / mu0.
     share = J over the most the metal can hold = the share of its tiny magnets in step. The page shows that share, and the pull is worked out from it.
     Tins: half the pull on a perfect mirror sheet of iron, since the wall is only 0.2 mm (estimate). */
  const STRONG = { l: 0.013, w: 0.013, h: 0.013, J: 1.30 };
  const THINGS = [
    { id: "nail", name: "Iron nail", material: "soft iron", magnetic: true, keeps: false, Tc: 770, massg: 7.9, Js: 2.15, D: 0.02, rho: 7870, len: 0.080, dia: 0.0040, size: 0.080, s: 0.35 },
    { id: "needle", name: "Hard steel needle", material: "hard steel", magnetic: true, keeps: true, Tc: 770, massg: 1.1, Js: 1.9, D: 0.02, rho: 7850, len: 0.055, dia: 0.0018, size: 0.055, s: 0.35 },
    { id: "tin", name: "Food tin", material: "steel", magnetic: true, keeps: false, Tc: 770, massg: 50, Js: 2.1, rho: 7850, size: 0.0002, wall: true, s: 0.35 },
    { id: "can", name: "Drinks can", material: "aluminium", magnetic: false, keeps: false, Tc: null, massg: 13, chi: 2.1e-5, rho: 2700, size: 0.066 },
    { id: "copper", name: "Copper pipe", material: "copper", magnetic: false, keeps: false, Tc: null, massg: 40, chi: -9.6e-6, rho: 8960, size: 0.015 },
    { id: "gold", name: "Gold ring", material: "gold", magnetic: false, keeps: false, Tc: null, massg: 4, chi: -3.4e-5, rho: 15500, size: 0.003 },
    { id: "nickel", name: "Nickel rod", material: "nickel", magnetic: true, keeps: false, Tc: 354, massg: 8.7, Js: 0.61, D: 0.02, rho: 8900, len: 0.050, dia: 0.0050, size: 0.050, s: 0.15 },
    { id: "coin", name: "US five-cent coin", material: "3/4 copper, 1/4 nickel", magnetic: false, keeps: false, Tc: null, massg: 5.0, chi: 1e-4, rho: 8900, size: 0.00195 },   // [U]; chi estimate
  ];   // Js, chi: handbook values from memory; masses of our own things: estimates, except the coin
  const thingOf = (t) => (typeof t === "object" ? t : THINGS.find((o) => o.id === t) || THINGS[0]);
  const SHEETS = { none: 1, card: 1, glass: 1, copper: 1, steel: 0.03 };                              // steel, 5 mm: a few hundredths of the pull gets through (estimate)
  function orderAt(T, Tc, s) {                                         // 0..1: how much of the crowd is still in step at T °C [K]
    if (!Tc) return 0; const t = (T + 273.15) / (Tc + 273.15); return t >= 1 ? 0 : Math.cbrt(1 - s * Math.pow(t, 1.5) - (1 - s) * Math.pow(t, 2.5));
  }
  const THICK = { none: 0, card: 0.001, glass: 0.003, copper: 0.001, steel: 0.005 };                  // m: how near the thing can get
  const RODB = {};                                                     // mean of B over a rod that hangs under the magnet, T
  function meanB(o, z) { const k = o.id + Math.round(z * 1e5); if (RODB[k] !== undefined) return RODB[k]; let s1 = 0, a = z; const n = 24, r = Math.pow((z + o.len) / z, 1 / n); for (let i = 0; i < n; i++) { const b = a * r; s1 += (onAxis(STRONG, a) + 4 * onAxis(STRONG, (a + b) / 2) + onAxis(STRONG, b)) / 6 * (b - a); a = b; } return (RODB[k] = s1 / o.len); }
  // 0..1: the share in step that the magnet asks for, h metres above the thing's skin
  function shareOf(thing, h, sheetName, T) {
    const o = thingOf(thing); if (!o.magnetic) return 0; const z = Math.max(h, 5e-4), k = sqrt(SHEETS[sheetName || "none"]), top = orderAt(num(T, 20), o.Tc, o.s);
    return Math.min(top, o.wall ? k * onAxis(STRONG, z) / 0.35 : k * (o.len ? meanB(o, z) : onAxis(STRONG, z + o.size / 2)) / o.D / o.Js);      // tin: 0.35 T fills the thin wall (estimate)
  }
  // N on the thing, + = up to the magnet, when a share m of its tiny magnets is in step (left out: the share the magnet asks for)
  function pullOn(thing, h, sheetName, T, m) {
    const o = thingOf(thing), z = Math.max(h, 5e-4), k = SHEETS[sheetName || "none"], v = o.massg / 1000 / o.rho;
    if (!o.magnetic) { let f = 0; for (let i = 0; i < 4; i++) { const q = z + (i + 0.5) / 4 * o.size; f += o.chi * onAxis(STRONG, q) * v / 4 * (onAxis(STRONG, q - 1e-4) - onAxis(STRONG, q + 1e-4)) / 2e-4 / MU0; } return f * k; }
    const w = shareOf(o, h, sheetName, T); if (m === undefined) m = w; const J = m * o.Js;
    if (o.wall) {                                                      // the pull of a magnet on its own mirror image
      const a = { x: 0, y: 0, z: 0, l: STRONG.l, w: STRONG.w, h: STRONG.h, ang: 0, J: STRONG.J }, b = Object.assign({}, a, { x: STRONG.l + 2 * z }); return w > 0 ? 0.5 * -blockForce(a, b, 3).fx * k * Math.min(1.5, m / w) * (w < 1 ? orderAt(num(T, 20), o.Tc, o.s) : 1) : 0;
    }
    if (o.len) return J * v / o.len * (onAxis(STRONG, z) - onAxis(STRONG, z + o.len)) / MU0 * sqrt(k);
    let f = 0; for (let i = 0; i < 4; i++) { const q = z + (i + 0.5) / 4 * o.size; f += J * v / 4 * (onAxis(STRONG, q - 1e-4) - onAxis(STRONG, q + 1e-4)) / 2e-4 / MU0; } return f * sqrt(k);
  }
  function jumpHeight(thing, sheetName, T) {                           // m: the gap at which the pull equals its weight; 0 = it never jumps
    const o = thingOf(thing), W = o.massg / 1000 * G, key = o.id + "|" + sheetName + "|" + num(T, 20); if (o.id && JH[key] !== undefined) return JH[key];
    if (JH.n++ > 500) { Object.keys(JH).forEach((k) => delete JH[k]); JH.n = 0; } return (JH[key] = findJump(o, W, sheetName, T));
  }
  const JH = { n: 0 };
  function findJump(o, W, sheetName, T) {
    let lo = 5e-4, hi = 0.15; if (pullOn(o, lo, sheetName, T) < W) return 0;
    for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; if (pullOn(o, m, sheetName, T) > W) lo = m; else hi = m; } return lo;
  }
  /* the crowd inside: n patches, each with its share of the metal `a`, the way its atoms point `th` (0 = along the magnet's field) and a place x, y in the window.
     In a field the patches that agree grow and the others shrink, but a wall between patches sticks until pushed hard enough, then jumps: that is `pin`.
     Soft iron: weak pins. Hard steel: a little harder to line up, and its walls stick hard on the way back, so it stays lined up. (Schematic: real patches are 0.01 to 0.1 mm, estimate) */
  function alignStart(n, seed) {
    n = n || 150; const r = rng(num(seed, 1) + 77), P = [], cols = Math.ceil(sqrt(n)); let sum = 0;
    for (let i = 0; i < n; i++) { const a0 = 0.5 + r(); sum += a0; P.push({ x: ((i % cols) + 0.15 + 0.7 * r()) / cols, y: (Math.floor(i / cols) + 0.15 + 0.7 * r()) / Math.ceil(n / cols), a0, a: 0, th: 0, L: 0, pin: 0.5 + r() }); }
    P.forEach((q, i) => { q.a0 /= sum; q.a = q.a0; q.th = (i + r()) / n * TAU - Math.PI; });
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = P[i].th; P[i].th = P[j].th; P[j].th = t; }
    const s = { t: 0, patches: P, m: 0, order: 1, jumps: 0, k: 0, seed: num(seed, 1) }; return netOf(s);
  }
  function netOf(s) { let c = 0, q = 0, sum = 0; s.patches.forEach((p) => { sum += p.a = p.a0 * Math.exp(p.L); }); s.patches.forEach((p) => { p.a /= sum; c += p.a * Math.cos(p.th); q += p.a * Math.sin(p.th); }); s.dir = Math.atan2(q, c); s.m = Math.hypot(c, q) * s.order; return s; }
  // how hard the patches must be asked, so that a share R of them ends up in step (Fisher's formula for arrows in a plane)
  const askFor = (R) => { R = clamp(R, 0, 0.95); return R < 0.53 ? 2 * R + R * R * R + 5 / 6 * Math.pow(R, 5) : R < 0.85 ? -0.4 + 1.39 * R + 0.43 / (1 - R) : 1 / (R * R * R - 4 * R * R + 3 * R); };
  // H 0..1 = the share the magnet asks for (of those the heat has left); m = net line-up 0..1; order = how much the heat has left of it; jumps = walls that let go this step (for the sound)
  function alignStep(s, H, T, Tc, hard, dt) {
    const r = rng(s.seed * 131 + (++s.k)), ord = orderAt(T, Tc, 0.35), K = Math.sign(H) * askFor(Math.abs(H)), pin0 = (hard ? 2.5 : 0.05) * ord, chance = 1 - Math.exp(-dt / 0.12); s.jumps = 0; s.order = ord; s.t += dt;
    if ((ord === 0) !== !!s.hot) { const n = s.patches.length, turn = r(), W = s.patches.map((_, i) => ((i / n + turn) % 1) * TAU - Math.PI); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), q = W[i]; W[i] = W[j]; W[j] = q; } s.patches.forEach((p, i) => { p.th = W[i]; }); } s.hot = ord === 0;      // past this heat a patch forgets its size and its way at once; cooled again, the patches start afresh, every way alike
    s.patches.forEach((p) => {
      if (ord === 0) { p.L = 0; p.th += (r() - 0.5) * 12 * sqrt(dt); p.th -= TAU * Math.round(p.th / TAU); return; }                 // too hot: every way at once
      const want = K * Math.cos(p.th), off = want - p.L, pin = (hard && want * p.L >= 0 && Math.abs(want) > Math.abs(p.L) ? 0.3 * ord : pin0) * p.pin; if (Math.abs(off) > pin && r() < chance) { p.L = want - Math.sign(off) * pin * 0.95; s.jumps++; }
    });
    return netOf(s);
  }
  function alignHit(s) { s.patches.forEach((p) => { p.L *= 0.28; }); return netOf(s); }               // one hammer blow shakes most walls back (estimate)
  const clipsHeld = (m) => Math.floor(8 * m * m + 0.5);                // pull goes with strength squared; 8 clips at best: estimate

  /* ---------------------------------------------------------------- 3 · current
     The wire's true path. It comes up from the floor (3 m below), bends, and leaves: straight on upward (3 m) while it is straight. As it closes, the far
     end swings round, until both ends run down side by side from the bottom of the loop. Their fields then cancel almost wholly, as with the twisted
     leads of a real experiment, and what is left is the field of the loop alone.
     bend 0: straight up through the middle. 0.5: one loop, 10 cm across, in the x-y plane round 0. 1: a coil of `turns` along z, 8 mm a turn. */
  const LOOP = { R: 0.05, pitch: 0.008, far: 3, wire: 0.00025, earth: 2e-5 };                         // earth: the level part of Earth's field, 0.02 mT, about 50° north
  function wireShape(bend, turns, n, pitch) {
    n = Math.max(41, n || 121); pitch = pitch || LOOP.pitch; const b = clamp(num(bend, 0), 0, 1), N = clamp(num(turns, 1), 1, 200), k = b < 0.5 ? b * 2 : 1 + (N - 1) * (b - 0.5) * 2, P = [];
    const lead = 9, m = n - 2 * lead, len = LOOP.R * TAU, th = TAU * k / (m - 1), fix = k > 1e-3 ? sqrt(th / Math.sin(th)) : 1;      // corners stand a hair outside the circle, so that the many-sided path makes the round one's field
    const k1 = Math.min(k, 1), R = LOOP.R / k1, arc = k1 < 1e-3, ease = k1 * k1 * (3 - 2 * k1), f0 = -Math.PI / 2 * ease, sy = -(1 - ease) * len / 2 - ease * LOOP.R, body = [];      // f0: where on the circle the wire comes in, from the side round to the bottom
    for (let i = 0; i < m; i++) {
      const u = i / (m - 1); if (arc) { body.push([0, sy + u * len, 0]); continue; }
      const a = TAU * k * u + f0; body.push([R * (fix * Math.cos(a) - Math.cos(f0)), sy + R * (fix * Math.sin(a) - Math.sin(f0)), pitch * k * (u - 0.5)]);
    }
    const s = body[0], e = body[m - 1], up = Math.PI / 2 + Math.PI * (arc ? 0 : ease);               // where the far end heads: up, over to the side, down
    const far = (i) => LOOP.far * Math.pow(0.45, i);
    for (let i = 0; i < lead; i++) P.push([s[0], s[1] - far(i), s[2]]);
    for (let i = 0; i < m; i++) P.push(body[i]);
    for (let i = lead - 1; i >= 0; i--) P.push([e[0] + Math.cos(up) * far(i), e[1] + Math.sin(up) * far(i), e[2]]);
    return P;
  }
  // I in amps from the first point to the last (electrons go the other way). Straight pieces summed exactly; inside the copper it falls off to 0
  function wireB(P, I, x, y, z, out) {
    out = out || [0, 0, 0]; let bx = 0, by = 0, bz = 0; const k = MU0 * I / (4 * Math.PI), w2 = LOOP.wire * LOOP.wire;
    let ax = x - P[0][0], ay = y - P[0][1], az = z - P[0][2], A = sqrt(ax * ax + ay * ay + az * az);
    for (let i = 1; i < P.length; i++) {
      const cx = x - P[i][0], cy = y - P[i][1], cz = z - P[i][2], C = sqrt(cx * cx + cy * cy + cz * cz);
      const nx = ay * cz - az * cy, ny = az * cx - ax * cz, nz = ax * cy - ay * cx, lx = ax - cx, ly = ay - cy, lz = az - cz, l2 = lx * lx + ly * ly + lz * lz, n2 = nx * nx + ny * ny + nz * nz;
      if (l2 > 0 && n2 > 0) {                                          // n2/l2 = distance to the line, squared
        const dot = ax * cx + ay * cy + az * cz, q = A * C + dot, d2 = n2 / l2; let g = q > 1e-9 * A * C ? (A + C) / (A * C * q) : (A + C) * (A * C - dot) / (A * C * n2);
        if (d2 < w2) g *= d2 / w2; bx += g * nx; by += g * ny; bz += g * nz;
      }
      ax = cx; ay = cy; az = cz; A = C;
    }
    out[0] = k * bx; out[1] = k * by; out[2] = k * bz; return out;
  }
  const straightB = (I, d) => MU0 * I / (TAU * d);                     // T, long straight wire
  const compassAngle = (I, d, shielded) => { const B = straightB(I, Math.max(d, 1e-3)); return shielded ? (I ? Math.sign(I) * 90 : 0) : Math.atan(B / LOOP.earth) / DEG; };   // deg; d in metres; needle resting along the wire
  const driftSpeed = (I, dmm) => Math.abs(I) / (NCU * QE * Math.PI * Math.pow(num(dmm, 0.5) / 2000, 2));      // m/s
  const RHOCU = (T) => 1.68e-8 * (1 + 0.0039 * (T - 20));              // ohm m
  // a bare 0.5 mm wire in still air: heat in I2R, heat out 45 W/m2K (thin wires cool well; estimate). The fuse is set to open when the wire reaches 90 °C
  const heatStart = () => ({ t: 0, T: 20, open: false, hot: false });
  function heatStep(s, I, dt, dmm) {
    const d = num(dmm, 0.5) / 1000, A = Math.PI * d * d / 4, n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
    for (let i = 0; i < n; i++) { const P = s.open ? 0 : I * I * RHOCU(s.T) / A; s.T += (P - 45 * Math.PI * d * (s.T - 20)) / (8960 * 385 * A) * h; if (s.T >= 90) s.open = true; }
    s.t += dt; s.hot = s.T > 50; return s;
  }

  /* ---------------------------------------------------------------- 4 · build
     Cells 1.5 V, big D cells, 0.12 ohm each inside (usual size; estimate); 0.15 ohm of leads and meter; 0.4 mm copper wound evenly along a bolt 7 cm by 8 mm, 160 turns to a layer, 20 cm of tails. */
  const BOLT = { L: 0.07, d: 0.008, wire: 0.0004, emf: 1.5, r: 0.12, lead: 0.15, tails: 0.20, layer: 160 };
  function wireLen(turns) { let s = BOLT.tails, k = 0; while (turns > 0) { const n = Math.min(turns, BOLT.layer); s += n * Math.PI * (BOLT.d + BOLT.wire * (1 + 2 * k)); turns -= n; k++; } return s; }
  // p = {turns, cells 0..6, knob 0..1 (1 = all the way up: nothing added; 0 = 10 ohm added), hold A or 0, off}
  function circuit(p) {
    const turns = Math.max(0, Math.round(num(p.turns, 0))), cells = clamp(num(p.cells, 1), 0, 6), len = wireLen(turns), Rw = RHOCU(20) * len / (Math.PI * BOLT.wire * BOLT.wire / 4), V = BOLT.emf * cells;
    const least = BOLT.r * cells + BOLT.lead + Rw, hold = num(p.hold, 0); let R = least + 10 * (1 - clamp(num(p.knob, 1), 0, 1)), I = p.off || !turns ? 0 : V / R, short = false;     // no turns yet: nothing joined up
    if (hold > 0 && I > 0) { if (V / least >= hold) { I = hold; R = V / hold; } else { I = V / least; R = least; short = true; } }                                                  // short: these cells cannot push that much
    return { I, R, len, power: V * I, coil: Rw, inWire: I * I * Rw, short };
  }
  /* strength on the end face of the bolt, T. Solved apart from the lab (sheets of pole on a rod 70 by 8 mm inside a winding of its own length, 344 rings,
     iron taken as perfectly easy to line up): 0.1355 mT for each turn-amp, against 0.0090 for the same winding on a straw; the iron's own share is
     568 A/m of magnetism per turn-amp, i.e. 39.8 times the coil's field. `chi`: how easily real iron and hard steel line up; `Hc`: how hard they hold on (estimates) */
  const CORES = { straw: null, alu: null, iron: { chi: 1000, Hc: 90, Ms: 1.71e6 }, steel: { chi: 100, Hc: 4000, Ms: 1.5e6 } };
  const TIP = { air: 8.96e-6, iron: 1.265e-4, M: 568.4, gain: 39.8 };
  function coreM(p) { const c = CORES[p.core]; if (!c) return 0; const M = TIP.M * Math.abs(num(p.turns, 0) * num(p.I, 0)) * (1 / TIP.gain) / (1 / TIP.gain + 1 / c.chi); return c.Ms * Math.tanh(M / c.Ms); }   // A/m: levels off when the core is doing all it can
  const tipStrength = (p) => TIP.air * Math.abs(num(p.turns, 0) * num(p.I, 0)) + coreM(p) * TIP.iron / TIP.M;
  // what the core keeps after the current stops; p = the strongest {turns, I, core} it has felt. Its own ends work against it, so a short rod keeps little
  function remanent(p) { const c = CORES[p.core]; return c ? Math.min(0.6 * coreM(p), c.Hc * TIP.gain) * TIP.iron / TIP.M : 0; }
  const CLIP = 4e-4;                                                   // kg
  const clips = (B) => Math.floor(2 * B * B / (2 * MU0) * Math.PI * BOLT.d * BOLT.d / 4 / (CLIP * G));      // pull = B2/2mu0 x area; the factor 2, for the iron of the clips drawing more field in: estimate
  // heat: coil and bolt; the coating smokes at 155 °C (a common class of magnet wire, from memory). p = {turns, I, core}
  const smokeStart = () => ({ t: 0, T: 20, Tcore: 20, smoke: false, open: false });
  function smokeStep(s, p, dt) {
    const turns = num(p.turns, 0), A = Math.PI * BOLT.wire * BOLT.wire / 4, len = Math.max(0.01, wireLen(turns) - BOLT.tails), Cc = 8960 * 385 * A * len, solid = p.core && p.core !== "straw";
    const S = Math.PI * 0.0088 * Math.min(BOLT.L, Math.max(turns, 1) * 0.0012), Cb = solid ? (p.core === "alu" ? 8.5 : 12.6) : 0.5, n = Math.max(1, Math.ceil(dt / 0.02)), h = dt / n;      // J/K of bolt; the turns are spread along it, each feeds the 1.2 mm nearest to it
    for (let i = 0; i < n; i++) {
      const P = s.open || !turns ? 0 : p.I * p.I * RHOCU(s.T) * len / A, to = 300 * S * (s.T - s.Tcore), air = 15 * S * (s.T - 20), air2 = 15 * (solid ? 2.4e-3 : 5e-4) * (s.Tcore - 20);
      s.T += (P - to - air) / Cc * h; s.Tcore += (to - air2) / Cb * h; if (s.T >= 155) s.smoke = true; if (s.T >= 180) s.open = true;
    }
    s.t += dt; return s;
  }
  /* the notebook. rows = [{turns, current, core, cells, B}…]; axis = 'turns' | 'current' | 'cells' | 'core'. Rows that match in everything but the
     axis make one group g, and a line may join them: solid. A row that stands alone is hollow, and moved = what sets it apart from the newest group (from the first row if there is none yet). (More cells act only by driving more current, so on an axis of cells or current the other of the pair may move) */
  function fairness(rows, axis) {
    const K = ["turns", "current", "core", "cells"], pair = { current: "cells", cells: "current" };
    const apart = (r, f) => K.filter((k) => k !== axis && k !== pair[axis] && (k === "current" ? Math.abs(r[k] - f[k]) > 0.03 * Math.max(Math.abs(f[k]), 0.05) : r[k] !== f[k]));
    const heads = [], g = rows.map((r) => { let i = heads.findIndex((f) => !apart(r, f).length); if (i < 0) i = heads.push(r) - 1; return i; }), size = heads.map((_, i) => g.filter((q) => q === i).length);
    let ref = 0; size.forEach((n, i) => { if (n > 1) ref = i; });
    return rows.map((r, i) => { const solid = size[g[i]] > 1 || g[i] === ref; return { solid, moved: solid ? [] : apart(r, heads[ref]), g: g[i] }; });
  }
  /* the crane: a pot magnet 1 m across, 0.51 m2 of pole face, a centimetre of dents and paint at each face. The iron and the crushed car carry no more than about 1.2 T (estimates) */
  const CRANE = { area: 0.51, gap: 0.01, top: 1.2, car: 1000 };
  function crane(turns, I) { const b = MU0 * Math.abs(turns * I) / (2 * CRANE.gap), B = CRANE.top * Math.tanh(b / CRANE.top); return { B, hold: B * B / (2 * MU0) * CRANE.area }; }
  const carStart = () => ({ t: 0, mag: 0, vm: 0, y: 0, v: 0, state: "ground", up: 0, F: 0, load: CRANE.car * G, tore: false, peak: 0 });
  /* p = {turns, I, on, lift: height wanted for the magnet, m}. y = height of the car's underside, mag = of the magnet above the resting car's roof.
     As the car leaves the ground the cable gives and springs back over two seconds, with up to a quarter more load for a moment:
     a magnet that only just holds loses it a few centimetres up. Too weak for the weight itself, and the car never leaves the ground */
  function carStep(s, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.005)), h = dt / n, m = CRANE.car; s.F = p.on ? crane(p.turns, p.I).hold : 0;
    for (let i = 0; i < n; i++) {
      const want = clamp((num(p.lift, 0) - s.mag) * 1.5, -0.8, 0.8), v0 = s.vm; s.vm += clamp(want - s.vm, -0.6 * h, 0.6 * h); s.mag = Math.max(s.state === "hung" ? 0 : s.y, s.mag + s.vm * h);
      const a = (s.vm - v0) / h;
      if (s.state === "hung") {
        s.up += h; const f = 0.5 * s.up; s.load = m * (G + a + (s.mag > 0 ? 0.33 * G * Math.sin(TAU * f) * Math.exp(-s.up / 1.2) : 0));
        if (s.mag <= 0) s.up = 0;
        s.y = s.mag; s.v = s.vm; if (s.y > s.peak) s.peak = s.y; if (s.F < s.load) { s.tore = !!p.on; s.state = "fall"; }
      } else if (s.state === "fall") { s.v -= G * h; s.y += s.v * h; if (s.y <= 0) { s.y = 0; s.v = 0; s.state = "ground"; } }
      else if (p.on && s.mag <= 0.02 && s.vm <= 0 && s.F >= m * G) { s.state = "hung"; s.up = 0; s.mag = 0; s.vm = 0; s.tore = false; s.load = m * G; }
      s.t += h;
    }
    return s;
  }

  /* ---------------------------------------------------------------- 5 · earth: a simple two-pole field.
     Its axis is put through the real north magnetic pole of 2025, so that "follow the needle" ends where it truly ends; the best-fit axis [N] is POLES.axis.
     A model: the real south magnetic pole is 2,400 km from the opposite point, and real places differ by some degrees. */
  const EARTH = { R: 6.371e6, B0: 2.973e-5, km: 6371 };                // [G]
  const magneticPole = { lat: 85.762, lon: 139.298, year: 2025, drift: 36, source: "NOAA NCEI, World Magnetic Model 2025" };      // drift km a year; about 55 in an older NCEI survey
  const POLES = { north: magneticPole, south: { lat: -63.851, lon: 135.078, year: 2025, drift: 9 }, axis: { lat: 80.85, lon: -72.76, year: 2025 } };
  const unit = (lat, lon) => [Math.cos(lat * DEG) * Math.cos(lon * DEG), Math.cos(lat * DEG) * Math.sin(lon * DEG), Math.sin(lat * DEG)];
  const AXIS = unit(magneticPole.lat, magneticPole.lon), dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  // B T; tip = degrees the N end dips below level; north, east, down T; turn = degrees east of true north; mlat = magnetic latitude. o = {off, turned}
  function earthField(lat, lon, o) {
    const u = unit(lat, lon), a = dot3(u, AXIS), k = o && o.off ? 0 : EARTH.B0 * (o && o.turned ? -1 : 1), n = [-Math.sin(lat * DEG) * Math.cos(lon * DEG), -Math.sin(lat * DEG) * Math.sin(lon * DEG), Math.cos(lat * DEG)], e = [-Math.sin(lon * DEG), Math.cos(lon * DEG), 0];
    const north = k * dot3(AXIS, n), east = k * dot3(AXIS, e), down = 2 * k * a, level = Math.hypot(north, east);
    return { B: Math.hypot(level, down), tip: k ? Math.atan2(down, level) / DEG : 0, north, east, down, level, turn: k ? Math.atan2(east, north) / DEG : 0, mlat: Math.asin(clamp(a, -1, 1)) / DEG };
  }
  const kmBetween = (a, b) => EARTH.km * Math.acos(clamp(dot3(unit(a.lat, a.lon), unit(b.lat, b.lon)), -1, 1));
  const walkStart = (lat, lon) => ({ t: 0, lat, lon, km: 0, tip: earthField(lat, lon).tip, done: false, path: [[lat, lon]] });
  // always follow N: s.speed = km walked per second of stage time (400). Done where the needle points straight down and leads nowhere
  function stepWalk(s, dt) {
    if (s.done) return s; let left = num(s.speed, 400) * dt; s.t += dt;
    while (left > 0 && !s.done) {
      const gap = kmBetween(s, magneticPole), d = Math.min(left, 20, Math.max(gap, 0)); if (gap < 2) { s.done = true; break; }
      const f = earthField(s.lat, s.lon), u = unit(s.lat, s.lon), la = s.lat * DEG, lo = s.lon * DEG, c = f.north / f.level, q = f.east / f.level;
      const v = [-c * Math.sin(la) * Math.cos(lo) - q * Math.sin(lo), -c * Math.sin(la) * Math.sin(lo) + q * Math.cos(lo), c * Math.cos(la)], a = d / EARTH.km, w = [0, 1, 2].map((i) => u[i] * Math.cos(a) + v[i] * Math.sin(a));
      s.lat = Math.asin(clamp(w[2], -1, 1)) / DEG; s.lon = Math.atan2(w[1], w[0]) / DEG; s.km += d; left -= d;
      const L = s.path[s.path.length - 1]; if (s.path.length < 2000 && kmBetween({ lat: L[0], lon: L[1] }, s) > 40) s.path.push([s.lat, s.lon]);
    }
    if (s.done) s.path.push([s.lat, s.lon]); s.tip = earthField(s.lat, s.lon).tip; return s;
  }
  /* the cork boat: a 4 cm magnetised needle (a pole at each end) on a 3 g cork, in a bowl 24 cm across. x east, y magnetic north, m; ang = where the N end points,
     anticlockwise from +x (rest: pi/2). p = {magnet on, mx, my, mang (bar's own turn, rad), field: level field in T, 2e-5}. Water drag and strength of needle: estimates */
  const BOAT = { l: 0.04, m: 0.003, mu: 0.010, I: 6e-7, bowl: 0.12, cork: 0.015 };
  const boatStart = (ang) => ({ t: 0, x: 0, y: 0, vx: 0, vy: 0, ang: num(ang, 0.3), om: 0, F: 0, fx: 0, fy: 0, torque: 0, state: "float" });
  function boatForce(s, p) {
    const q = BOAT.mu / BOAT.l, c = Math.cos(s.ang), g = Math.sin(s.ang), E = p.off ? 0 : num(p.field, 2e-5), bar = p.magnet ? barPiece(0, BAR.L) : null, B = [0, 0, 0]; let fx = 0, fy = 0, tq = 0;
    if (bar) { bar.x = num(p.mx, 0.2); bar.y = num(p.my, 0); bar.ang = num(p.mang, 0); }
    for (let e = -1; e <= 1; e += 2) {
      const rx = e * c * BOAT.l / 2, ry = e * g * BOAT.l / 2; if (bar) blockB(bar, s.x + rx, s.y + ry, 0, B); else B[0] = B[1] = 0;
      const X = B[0], Y = B[1] + E * (1 - 1.5 * (s.y + ry) / EARTH.R);                     // Earth's level field does weaken going north, by about this much in so few centimetres
      fx += e * q * X; fy += e * q * Y; tq += e * q * (rx * Y - ry * X);
    }
    s.fx = fx; s.fy = fy; s.F = Math.hypot(fx, fy); s.torque = tq; return s;
  }
  function boatStep(s, p, dt) {
    const n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n;
    for (let i = 0; i < n; i++) {
      boatForce(s, p); const v = Math.hypot(s.vx, s.vy), f = 1 / (1 + (0.004 + 0.12 * v) / BOAT.m * h), g = 1 / (1 + (4e-7 + 1.5e-7 * Math.abs(s.om)) / BOAT.I * h);
      s.vx = (s.vx + s.fx / BOAT.m * h) * f; s.vy = (s.vy + s.fy / BOAT.m * h) * f; s.om = clamp((s.om + s.torque / BOAT.I * h) * g, -60, 60); s.x += s.vx * h; s.y += s.vy * h; s.ang += s.om * h; s.t += h;
      const r = Math.hypot(s.x, s.y), edge = BOAT.bowl - BOAT.cork; s.state = "float"; if (r > edge) { const nx = s.x / r, ny = s.y / r, o = s.vx * nx + s.vy * ny; s.x = nx * edge; s.y = ny * edge; if (o > 0) { s.vx -= o * nx; s.vy -= o * ny; } s.state = "edge"; }
    }
    return s;
  }
  /* the Sun's wind: v km/s, n protons per cm3. Where its push equals that of Earth's field, squeezed to 2.44 times the plain two-pole value (textbook factor, from memory) */
  const windDensity = (v) => 7 + 33 * Math.pow(clamp((v - 400) / 500, 0, 1), 1.5);                   // stage: 7 when calm, 40 in a great storm (estimate: storms bring thicker wind as well as faster)
  function standoff(v, n) { n = num(n, windDensity(v)); const push = 0.88 * 1.6726e-27 * n * 1e6 * v * v * 1e6; return Math.pow(Math.pow(2.44 * EARTH.B0, 2) / (2 * MU0 * push), 1 / 6); }   // Earth radii
  const kpOf = (v) => clamp(1 + 8 * (v - 400) / 500, 0, 9);            // storm index 0-9 for the stage's slider: estimate. Really the direction of the wind's own magnetism matters more than its speed
  const auroraLat = (v) => 67 - 19 / 9 * kpOf(v);                      // magnetic latitude the lights reach down to [A]
  /* field in space, tesla; x toward the Sun, z north along the magnetic axis, y to the left of the Sun line; Earth radii. A MODEL, from three pieces:
     Earth's two poles + an equal image of them at 2 r0 on the sunward side (the textbook way to stop the field at a flat wind front) + a tail of our own: two
     opposite streams above and below a thin sheet, drawn from a potential, so that no line ever ends. p = {wind km/s, off, turned}; valid inside edgeAt() [S] */
  function spaceField(x, y, z, p, out) {
    out = out || [0, 0, 0]; p = p || {}; if (p.off) { out[0] = out[1] = out[2] = 0; return out; }
    const v = num(p.wind, 400); if (SF.v !== v) { SF.v = v; SF.r0 = standoff(v); SF.Bt = 2.0e-8 * Math.pow(10.5 / SF.r0, 3); }      // tail streams about 20 nT when calm, a usual size (from memory)
    const s = p.turned ? -1 : 1; let bx = 0, bz = 0, by = 0;
    for (let i = 0; i < 2; i++) {
      const X = i ? x - 2 * SF.r0 : x, r2 = Math.max(X * X + y * y + z * z, 0.04), r = sqrt(r2), k = EARTH.B0 / (r2 * r), g = -3 * z / r2 * k; bx += g * X; by += g * y; bz += g * z + k;
    }
    const D = 1.0, H = 14, x1 = -14, w = 7, th = Math.tanh((x - x1) / w), g = 0.5 * (1 - th), dg = -0.5 * (1 - th * th) / w, Y = Math.exp(-Math.pow(y / 18, 2)), c = SF.Bt * Y;
    const u = z / D, e = Math.exp(-(z * z) / (H * H)), soft = sqrt(1 + u * u);         // stream along x: q = u/soft * e ; its running sum over z, by Simpson
    let Q = 0; const m = 8, dz = z / m, q = (t) => { const a = t / D; return a / sqrt(1 + a * a) * Math.exp(-(t * t) / (H * H)); }; if (g > 1e-4) { for (let i = 0; i <= m; i++) Q += (i === 0 || i === m ? 1 : i % 2 ? 4 : 2) * q(i * dz); Q *= dz / 3; }
    bx += c * u / soft * e * g; bz -= c * Q * dg; out[0] = s * bx; out[1] = s * by; out[2] = s * bz; return out;
  }
  const SF = { v: null, r0: 10, Bt: 2e-8 };
  const edgeAt = (a, v) => standoff(num(v, 400)) * Math.pow(2 / (1 + Math.cos(Math.min(a, 2.8))), 0.58);     // Earth radii; a = angle from the Sun line, rad [S]
  const insideField = (x, y, z, v) => { const r = Math.hypot(x, y, z); return r < edgeAt(Math.acos(clamp(x / Math.max(r, 1e-6), -1, 1)), v); };
  // radius km, °C at its outer edge. Thickness: USGS (outer core 2,200 km, inner 1,250 km in radius). Heat inside is worked out, not measured: ±500 °C or more
  const coreTemps = [{ k: "crust", name: "crust", r: 6371, T: 15 }, { k: "mantle", name: "mantle", r: 6340, T: 1000 }, { k: "outer", name: "liquid outer core", r: 3480, T: 3800 }, { k: "inner", name: "solid inner core", r: 1220, T: 5400 }];
  const REVERSAL = { years: 773000, took: [4000, 20000] };             // [R]

  window.G8C_M2 = {
    MU0, G, rng, blockB, blocksB, blockForce, BAR, CUBE, PLATE, STRONG, cutBar, barPiece, faceStrength, strengthAt, pieceStep, pieceMass, barForce,
    THINGS, SHEETS, THICK, orderAt, shareOf, pullOn, jumpHeight, alignStart, alignStep, alignHit, clipsHeld,
    LOOP, wireShape, wireB, straightB, compassAngle, driftSpeed, heatStart, heatStep,
    BOLT, CORES, circuit, wireLen, tipStrength, remanent, clips, smokeStart, smokeStep, fairness, CRANE, crane, carStart, carStep,
    EARTH, magneticPole, POLES, earthField, kmBetween, walkStart, stepWalk, BOAT, boatStart, boatForce, boatStep, windDensity, standoff, kpOf, auroraLat, spaceField, edgeAt, insideField, coreTemps, REVERSAL,
  };
})();
