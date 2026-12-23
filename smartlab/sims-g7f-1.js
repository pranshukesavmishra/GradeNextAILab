/* ============================================================
   GRADE 7 · UNIT F · NATURAL HAZARDS AND ENGINEERING SOLUTIONS
   7F-1  Hazards and Their Reach
   (F1.1 geologic hazards; F1.2 weather-driven hazards; F1.3 tsunamis as a
    linked hazard; F1.4 California's own hazard profile; F1.5 reach and duration)

   One idea: a hazard is a moving thing, and the land it meets decides what it
   does. Every set-up solves its own equations as it runs; nothing is played back.
   Models load without a page; only the drawing uses window.GL3, A3_7F, A3_6D
   and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const h01 = (a, b, c) => { let t = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul((c || 0) | 0, 1440662683)) | 0; t = Math.imul(t ^ t >>> 13, 1274126177); t ^= t >>> 16; t = Math.imul(t, 2246822519); return ((t ^ t >>> 13) >>> 0) / 4294967296; };
  const kit = () => window.KITMS, asking = S => !!(typeof window !== 'undefined' && window.A3_7F && window.A3_7F.asking && window.A3_7F.asking(S));

  /* ============================================================
     1 · AN EARTHQUAKE, AND THE GROUND A TOWN STANDS ON
     ============================================================ */
  /* peak ground speed (cm/s) at distance d (km) on hard rock, and the factor soft mud adds */
  const pgvRock = (M, d) => { const R = Math.hypot(d, 2.54); return Math.exp(5.00121 + (M <= 8.5 ? .63661 * 0 : 0) + (-.12858) * Math.pow(Math.min(M, 8.5) - 8.5, 2) * 1 + .18322 * (M - 8.5) + (-.87370 + .10060 * (M - 4.5)) * Math.log(R / 1) + (-.00334) * (R - 1)) * Math.pow(760 / 760, 1); };
  const mudGain = pr => clamp(3.4 * Math.pow(Math.max(pr, 1) / 10, -.22), 1.2, 3.8);
  const RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], roman = v => RN[clamp(Math.round(v), 1, 10) - 1];
  const mmiOf = v => clamp(Math.log10(Math.max(v, .02)) <= .53 ? 3.78 + 1.47 * Math.log10(Math.max(v, .02)) : 2.89 + 3.16 * Math.log10(v), 1, 10);

  /* the waves: SH waves in a slice of ground 144 km long and 24 km deep, density · u'' = div(stiffness · grad u),
     solved on a 0.4 km grid. To the right of the fault lies a basin of soft mud. */
  const GR = { X: 72, Z: 24, dx: .4, vr: 3.4, vm: 1.2, rr: 2700, rm: 1900, hyp: 9, T: 4, vp: 6.0 };
  const basinAt = x => 1.25 * sm(7, 14, x) * (1 - sm(62, 66, x));                             // km of soft ground
  const mudAt = x => clamp(basinAt(x) / .9, 0, 1);
  function gridOf() {
    if (gridOf.g) return gridOf.g; const { X, Z, dx, vr, vm, rr, rm } = GR, nx = Math.round(2 * X / dx) + 1, nz = Math.round(Z / dx) + 1, n = nx * nz, mu = new Float64Array(n), ir = new Float64Array(n), q = new Float64Array(n), dt = .5 * dx / (vr * Math.SQRT2);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = -X + i * dx, soft = j * dx < basinAt(x) - 1e-6, r = soft ? rm : rr, v = soft ? vm : vr, k = j * nx + i, e = Math.min(i, nx - 1 - i, nz - 1 - j) * dx; ir[k] = dt / (dx * dx * r); mu[k] = r * v * v; q[k] = 1 - dt * ((e < 9 ? .9 * Math.pow((9 - e) / 9, 2) : 0) + Math.PI / GR.T / (soft ? 45 : 140)); }
    return (gridOf.g = { nx, nz, n, mu, ir, q, dt });
  }
  const fieldNew = () => { const g = gridOf(); return { u: new Float64Array(g.n), v: new Float64Array(g.n), t: 0 }; };
  function fieldStep(W, src) {
    const { nx, nz, mu, ir, q, dt } = gridOf(), { u, v } = W;
    for (let j = 0; j < nz - 1; j++) { const o = j * nx; for (let i = 1; i < nx - 1; i++) { const k = o + i, m = mu[k], w = u[k]; let f = (m + mu[k + 1]) * (u[k + 1] - w) + (m + mu[k - 1]) * (u[k - 1] - w) + (m + mu[k + nx]) * (u[k + nx] - w); if (j) f += (m + mu[k - nx]) * (u[k - nx] - w); v[k] = (v[k] + ir[k] * .5 * f) * q[k]; } }
    if (src) { const c = Math.round(GR.hyp / GR.dx), m = (nx - 1) / 2; for (let j = -4; j <= 4; j++) v[(c + j) * nx + m] += dt * src; }
    for (let k = 0; k < u.length; k++) u[k] += dt * v[k]; W.t += dt;
  }
  const wavelet = t => Math.exp(-Math.pow((t - 1.4 * GR.T) / (.75 * GR.T), 2)) * Math.sin(TAU * t / GR.T) * 1.4;
  /* a big earthquake is many small slips, one after another along the fault: when each starts, and how strong it is */
  const slipTime = M => clamp(Math.pow(10, .5 * M - 2.6), .4, 22);
  function slips(M) { const T = slipTime(M), n = Math.min(9, 1 + Math.floor(T / 2.4)), A = []; for (let i = 0; i < n; i++) A.push([n === 1 ? 0 : T * (i + .5 * h01(i, 3, 1)) / n, .55 + .45 * h01(i, 7, 2)]); return A; }
  const sourceAt = (A, t) => { let s = 0; for (const [d, w] of A) if (t > d && t < d + 3.4 * GR.T) s += w * wavelet(t - d); return s; };
  /* the answer of the surface to ONE slip, solved once and kept: any earthquake is a sum of these */
  function surface() {
    if (surface.s) return surface.s; const g = gridOf(), W = fieldNew(), every = 2, dt = g.dt * every, nt = Math.ceil(76 / dt), D = new Float64Array(nt * g.nx);
    for (let k = 0; k < nt; k++) { for (let e = 0; e < every; e++) fieldStep(W, wavelet(W.t) * (W.t < 3.4 * GR.T ? 1 : 0)); for (let i = 0; i < g.nx; i++) D[k * g.nx + i] = W.v[i]; }
    return (surface.s = { D, nt, dt, nx: g.nx });
  }
  const surfAt = (A, i, t) => { const s = surface(); let y = 0; for (const [d, w] of A) { const k = (t - d) / s.dt, a = Math.floor(k); if (a >= 0 && a < s.nt - 1) y += w * lerp(s.D[a * s.nx + i], s.D[(a + 1) * s.nx + i], k - a); } return y; };
  const colOf = x => clamp(Math.round((x + GR.X) / GR.dx), 0, gridOf().nx - 1);
  /* published peak ground speed at x km from the fault (minus: the rock side) */
  const pgvAt = (M, x) => { const r = pgvRock(M, Math.abs(x)); return r * Math.pow(mudGain(r), mudAt(x)); };
  /* how far the solved wave must be scaled, place by place, so that its peak is the published one */
  function scaleOf(M) {
    const k = M.toFixed(1), C = scaleOf.c || (scaleOf.c = {}); if (C[k]) return C[k]; const g = gridOf(), A = slips(M), P = [], st = 6;
    for (let i = 0; i < g.nx; i += st) { let m = 1e-12; for (let t = 1; t < 74; t += .35) m = Math.max(m, Math.abs(surfAt(A, i, t))); P.push(m); }
    const out = new Float64Array(g.nx); for (let i = 0; i < g.nx; i++) { const u = i / st, a = Math.min(P.length - 2, Math.floor(u)); out[i] = pgvAt(M, -GR.X + i * GR.dx) / lerp(P[a], P[a + 1], u - a); } return (C[k] = out);
  }
  const RECDT = .02, RECN = 2500;                               // 50 s at 0.02 s: the record a shake table can replay (7F-3)
  const arrivals = x => { const r = Math.hypot(x, GR.hyp); return { p: r / GR.vp, s: r / GR.vr }; };
  /* the record at x: ground speed in cm/s. The long waves are the solved ones; the quick tremble on top is seeded noise shaped by the P and S arrivals */
  function record(M, x) {
    const k = M.toFixed(1) + '|' + x.toFixed(1), C = record.c || (record.c = new Map()); if (C.has(k)) return C.get(k); const A = slips(M), i = colOf(x), { p, s } = arrivals(x), T = slipTime(M), soft = mudAt(x), D = new Float64Array(RECN), F = []; let pk = 0;
    for (let j = 0; j < 26; j++) { const f = (soft > .5 ? .5 : .9) * Math.pow(soft > .5 ? 6 : 8, h01(j, 1, 5)); F.push([f, h01(j, 2, 5) * TAU, (soft > .5 ? .8 : .6) / Math.sqrt(26) / Math.sqrt(f)]); }
    for (let n = 0; n < RECN; n++) { const t = n * RECDT, eP = t > p ? .22 * Math.min(1, (t - p) / .4) * Math.exp(-(t - p) / (5 + T)) : 0, eS = t > s ? Math.min(1, (t - s) / 1.2) * (t < s + T ? 1 : Math.exp(-(t - s - T) / (soft > .5 ? 7 : 3.5))) : 0; let q = 0; for (const c of F) q += c[2] * Math.sin(TAU * c[0] * t + c[1]); D[n] = q * (eP + eS); pk = Math.max(pk, Math.abs(D[n])); }
    const W = new Float64Array(RECN); let wp = 1e-9; for (let n = 0; n < RECN; n++) { W[n] = surfAt(A, i, n * RECDT); wp = Math.max(wp, Math.abs(W[n])); } let m = 0; for (let n = 0; n < RECN; n++) { D[n] = .72 * W[n] / wp + .42 * D[n] / pk; m = Math.max(m, Math.abs(D[n])); } const V = pgvAt(M, x); for (let n = 0; n < RECN; n++) D[n] *= V / m;
    if (C.size > 24) C.clear(); C.set(k, D); return D;
  }
  /* the size of the crack that slips: length and height in km (Wells and Coppersmith 1994, strike-slip) */
  const crack = M => ({ L: Math.pow(10, -2.57 + .62 * M), W: Math.pow(10, -.76 + .27 * M) });
  /* a building as a weight on a spring: it answers the ground by swaying at its own beat */
  const BEAT = { cottage: 5, house2: 3.6, flats: 1.6, school: 3, tower: .45, shed: 3 };

  /* ============================================================
     STATE
     ============================================================ */
  const SETUPS = [
    { value: 'geologic', label: 'Earthquake: rock or mud?', teaches: ['F1.1'] }
  ];
  const BASE = { setup: 'geologic', M: 6.9, xa: 20, xb: 40, under: 'mud' };
  const preset = o => Object.assign({}, BASE, o);
  function setup(S) {
    const p = S.p; S.ts = 0; S.ta = S.ta || 0;
    if (!S.cam) S.cam = L.Camera({ theta: -1.57, phi: .34, dist: 6, target: [0, 0, 0] });
    if (p.setup === 'geologic') { S.W = fieldNew(); S.A = slips(p.M); S.gain = scaleOf(p.M); S.osc = null; }
  }
  const T0 = 1.0;                                               // a breath before the fault slips
  const xB = p => p.xb, runEnd = p => { const e = x => arrivals(x).s + slipTime(p.M) + 9; return Math.min(48, Math.max(e(p.xa), e(p.xb))); };
  function step(S, dt) {
    const p = S.p; S.ta = (S.ta || 0) + dt; S.ts += dt;
    if (p.setup === 'geologic') { const t = S.ts - T0, g = gridOf(); if (t > 0) while (S.W.t < Math.min(t, 74)) fieldStep(S.W, sourceAt(S.A, S.W.t)); }
  }
  const quakeT = S => Math.max(0, S.ts - T0), quakeDone = S => quakeT(S) >= runEnd(S.p);

  /* ============================================================
     THE STAGES
     ============================================================ */
  const UK = 36, X = km => km / UK, MUDX = 5, BASEZ = -.62, TABZ = -1.02;      // 1 scene unit = 36 km; soft ground drawn 5 times too thick
  const AMP = .0024;                                            // scene units of rise for 1 cm/s of ground speed
  const TOWN = [['flats', -.10, .30, 0], ['house2', -.235, .13, .1], ['cottage', -.02, .105, -.05], ['house2', .13, .12, -.1], ['school', .17, .43, 0], ['cottage', -.27, .33, .2], ['cottage', .27, .24, -.2], ['house2', .05, .235, .05], ['flats', -.12, .50, 0], ['cottage', .32, .10, .1]], BS = .0098;

  function drawGeologic(S, g) {
    const p = S.p, G = window.GL3, A = window.A3_7F, B = window.A3_6D, K0 = kit(), nar = g.w < 640, t = quakeT(S), hush = asking(S), done = quakeDone(S);
    const sc = G.scene(S, 'geo', K => {
      const T = K.T, gr = gridOf(), D = 1.15, W = X(132), nT = 264, mT = 40, back = B.backdrop(K, {});
      K.box([W + .16, D + .14, .06], 'wood', { at: [0, D / 2 - .0, BASEZ - .032], m: { color: '#5E432E' }, bevel: .015 }); K.box([W - .1, D - .2, TABZ * -1 + BASEZ - .06], 'plastic', { at: [0, D / 2 + .05, (TABZ + BASEZ - .06) / 2], m: { color: '#2B323B', roughness: .7 }, bevel: .01 }); K.box([W + .9, 2.1, .08], 'wood', { at: [0, .30, TABZ - .04], m: { color: '#8A6242' }, bevel: .02 });
      const hf = (u, v) => { const x = (u - .5) * 132, y = v * D, hill = sm(4, -6, x) * sm(.52, .95, y), edge = sm(.60, 1.05, y) * sm(4, 14, x); return .20 * hill * (.25 + B.ridge(x * .06 + 3, y * 2.4, 5, 3)) + .012 * sm(2, -4, x) * B.fbm(x * .2, y * 6, 3, 8) + .10 * edge * B.ridge(x * .05 + 9, y * 2, 5, 6) - .006 * (1 - sm(0, 1.4, Math.abs(x))); };
      const tint = (u, v, z, s, n) => { const x = (u - .5) * 132, y = v * D, f = B.fbm(x * .5, y * 18, 4, 4), f2 = B.fbm(x * .12, y * 4, 3, 9), k = .86 + .26 * n; let c; if (x < 3) { c = B.mix3([112, 124, 74], [146, 140, 92], f); c = B.mix3(c, [150, 142, 130], sm(.55, .75, f2) * .8 + sm(.5, 1.3, s) * .6); } else { const fx = Math.floor(x / 5.2), fy = Math.floor(y / .19), h = h01(fx, fy, 3), e = Math.min(x / 5.2 - fx, 1 - x / 5.2 + fx, (y / .19 - fy) * .8, (1 - y / .19 + fy) * .8); c = h < .3 ? [126, 142, 70] : h < .55 ? [164, 152, 92] : h < .8 ? [104, 130, 66] : [142, 118, 84]; c = B.mix3(c, [84, 92, 56], e < .05 ? .8 : 0); c = B.mix3(c, [c[0] * .92, c[1] * .92, c[2] * .9], Math.sin(x * 14) * .5 + .5); c = B.mix3(c, [118, 122, 82], sm(.05, .12, z) * (0.5 + .5 * f)); } if (Math.abs(x + .25 * Math.sin(y * 9)) < .35) c = [92, 78, 62]; if (Math.abs(y - .185) < .009 && y < .5) c = [96, 98, 100]; return [c[0] * k, c[1] * k, c[2] * k]; };
      const Ld = B.land(K, { w: W, d: D, nx: nT, ny: mT, base: BASEZ, h: hf, tint, px: 1500, grain: 14, at: [0, D / 2, 0], bump: 1.1, cut: { e: B.strata({ s: .05, len: 1.1 }), w: B.strata({ s: .05, len: 1.1 }) } });
      /* the cut face: a sheet of ground that really moves */
      const nm = 9, nr = 26, rows = nm + nr + 1, cols = nT + 1, V = new Float32Array(rows * cols * 3), U = new Float32Array(rows * cols * 2), C = new Float32Array(rows * cols * 3).fill(1), I = [], rest = new Float64Array(rows * cols), ix = new Int32Array(rows * cols), fz = new Float64Array(rows * cols), KM = [];
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = -66 + i * .5, b = basinAt(x), zs = hf(i / nT, 0), q = j * cols + i, dz = j < nm ? b * j / nm : b + (17 - b) * (j - nm) / nr, draw = j < nm ? zs - X(b * MUDX) * j / nm : lerp(zs - X(b * MUDX), BASEZ, (j - nm) / nr); V[q * 3] = X(x); V[q * 3 + 1] = 0; V[q * 3 + 2] = rest[q] = draw; U[q * 2] = i / nT; U[q * 2 + 1] = (draw - BASEZ) / (.06 - BASEZ); const c = (x + GR.X) / GR.dx, r = dz / GR.dx; ix[q] = Math.min(gr.nz - 2, Math.floor(r)) * gr.nx + Math.round(c); fz[q] = clamp(r - Math.floor(r), 0, 1); KM.push([x, dz]); if (i < nT && j < rows - 1) I.push(q, q + cols, q + 1, q + 1, q + cols, q + cols + 1); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(V, 3)); geo.setAttribute('uv', new T.BufferAttribute(U, 2)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals();
      const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 380; { const x = cv.getContext('2d'), im = x.createImageData(2048, 380), rock = B.strata({ s: .030, len: 4.2, pal: { top: [92, 76, 58], sub: [128, 108, 84], grav: [150, 128, 100], a: [140, 134, 126], b: [116, 112, 110], c: [162, 152, 136] } }); for (let j = 0; j < 380; j++) for (let i = 0; i < 2048; i++) { const u = (i + .5) / 2048, z = BASEZ + (1 - (j + .5) / 380) * (.06 - BASEZ), km = -66 + u * 132, zs = hf(u, 0), d = Math.max(0, zs - z), th = X(basinAt(km) * MUDX), n = h01(i, j, 5); let c; if (d < th) { const b = d / .0165 + .7 * B.noise(u * 26, d * 30, 3), m = h01(Math.floor(b), 4, 4); c = m < .4 ? [96, 82, 62] : m < .75 ? [116, 98, 72] : [84, 74, 60]; c = B.mix3(c, [150, 130, 92], m > .9 ? .8 : 0); if (b % 1 < .12) c = [66, 56, 44]; if (d < .012) c = [70, 66, 42]; if (th - d < .010) c = [150, 134, 104]; } else c = rock(u, d - th, z, n, u, 0); const fk = Math.abs(km + .5 * Math.sin(z * 26) + .25 * Math.sin(z * 71)); if (fk < .8) c = B.mix3(c, [48, 40, 36], .85 * (1 - fk / .8)); const k = .9 + .2 * n, q = (j * 2048 + i) * 4; im.data[q] = c[0] * k; im.data[q + 1] = c[1] * k; im.data[q + 2] = c[2] * k; im.data[q + 3] = 255; } x.putImageData(im, 0, 0); }
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx); const face = K.mesh(geo, 'matt', { m: { color: '#FFFFFF', map: tx, vertexColors: true, roughness: 1, side: T.DoubleSide, envMapIntensity: .9 }, cast: false }); face.frustumCulled = false;
      /* the top rides the same waves: each point is as far along the cut as it is from the fault's crack */
      const P = Ld.top.geometry.attributes.position, n = P.count, z0 = new Float64Array(n), ia = new Int32Array(n), ib = new Int32Array(n), wg = new Float64Array(n), tp = new Float64Array(n), CT = new Float32Array(n * 3).fill(1); for (let i = 0; i < n; i++) { const x = P.getX(i) * UK, y = (P.getY(i) + D / 2) * UK, r = Math.hypot(x, y); z0[i] = P.getZ(i); ia[i] = colOf(Math.min(r, 70)); ib[i] = colOf(-Math.min(r, 70)); wg[i] = sm(-.35, .35, x / Math.max(r, .5)); tp[i] = 1 - sm(60, 66, Math.max(Math.abs(x), y * .5)); } Ld.top.geometry.setAttribute('color', new T.BufferAttribute(CT, 3)); Ld.top.material.vertexColors = true;
      const wood = []; for (let i = 0; i < 900; i++) { const x = -64 + 62 * h01(i, 1, 6), y = .50 + .6 * h01(i, 2, 6), f = B.fbm(x * .12, y * 5, 3, 31); if (f < .46) continue; wood.push([X(x), y, Ld.z(X(x), y - D / 2) - .002, .042, h01(i, 3, 6) > .4 ? 0 : 1]); } B.trees(K, wood);
      const tow = [0, 1].map(() => A.town(K, TOWN.map((q, i) => ({ kind: q[0], at: [q[1], q[2], 0], s: BS, turn: q[3], wall: A.WALLS[(i * 3) % 8], roof: q[0] === 'school' || q[0] === 'flats' ? '#8D9094' : A.ROOFS[(i * 2) % 5] })))), rec = [0, 1].map(k => A.recorder(K, { at: [k ? 1.13 : -1.13, -.42, TABZ], w: 1.36, title: k ? 'TOWN B · ON OLD LAKE MUD' : 'TOWN A · ON HARD ROCK' }));
      const crk = K.cyl(.011, 1, new T.MeshBasicMaterial({ color: '#FFB03A', toneMapped: false }), { bevel: 0, cast: false, at: [0, -.006, 0] }), halo = K.glow('#FF8A2A', .35, { at: [0, -.02, -X(GR.hyp)], alpha: 0 });
      A.board(K, .80, .20, ['Buildings and ground movement', 'drawn far larger than life.', 'Mud drawn 5 times too thick.'], { at: [0, -.42, TABZ + .12], rot: [-.5, 0, 0] });
      const flag = [0, 1].map(k => { const f = K.group(); K.rod([0, 0, 0], [0, 0, .34], .005, 'steel', { in: f }); const s = K.screen(.15, .10, { in: f, at: [.08, -.004, .29], rot: [Math.PI / 2, 0, 0], px: 256, lit: false, side: T.DoubleSide }); s.paint('f', (x, W2, H) => { x.fillStyle = k ? '#D9702E' : '#2F6FB8'; x.fillRect(0, 0, W2, H); x.fillStyle = '#FFFFFF'; x.font = '700 ' + H * .86 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(k ? 'B' : 'A', W2 / 2, H * .55); }); return f; });
      return s => {
        const q = s.p, tt = quakeT(s), v = s.W.v, gn = s.gain, nx = gr.nx, hu = asking(s), on = tt > 0 && !hu, soft = d => Math.sign(d) * .11 * (1 - Math.exp(-Math.abs(d) / .11)), rp = tt * GR.vp;
        const sf = k => on ? soft(v[k] * gn[k] * AMP) : 0, row = new Float64Array(nx), hot = new Float64Array(nx); for (let k = 0; k < nx; k++) { row[k] = sf(k); hot[k] = on ? Math.pow(Math.min(1, Math.abs(v[k] * gn[k]) / 40), .6) : 0; }
        for (let i = 0; i < V.length / 3; i++) { const k = ix[i], c = k % nx, a = on ? lerp(v[k], v[k + nx], fz[i]) * gn[c] : 0, tpr = 1 - sm(60, 66, Math.abs(KM[i][0])), e = Math.pow(Math.min(1, Math.abs(a) / 40), .6) * tpr; V[i * 3 + 2] = rest[i] + soft(a * AMP) * tpr * sm(17, 14, KM[i][1]); const pr = on ? Math.exp(-Math.pow((Math.hypot(KM[i][0], KM[i][1] - GR.hyp) - rp) / .8, 2)) * .5 * Math.exp(-rp / 60) : 0; C[i * 3] = 1 + 1.5 * e + .1 * pr; C[i * 3 + 1] = 1 + .55 * e + .7 * pr; C[i * 3 + 2] = 1 - .45 * e + 1.2 * pr; }
        geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
        for (let i = 0; i < n; i++) { const w = wg[i], d = lerp(row[ib[i]], row[ia[i]], w) * tp[i], e = lerp(hot[ib[i]], hot[ia[i]], w) * tp[i] * .5; P.setZ(i, z0[i] + d); CT[i * 3] = 1 + e; CT[i * 3 + 1] = 1 + .35 * e; CT[i * 3 + 2] = 1 - .4 * e; } P.needsUpdate = Ld.top.geometry.attributes.color.needsUpdate = true; Ld.top.geometry.computeVertexNormals();
        const c = crack(q.M), top = Math.max(.2, GR.hyp - c.W * .6), bot = Math.min(16.6, top + c.W); crk.position.z = -X(bot); crk.scale.z = X(bot - top); const fl = on ? Math.exp(-Math.max(0, tt - slipTime(q.M)) / 2) : 0; crk.material.color.setRGB(.55 + .9 * fl, .22 + .6 * fl, .12 + .1 * fl); halo.material.opacity = .8 * fl;
        s.osc = s.osc || [0, 1].map(() => TOWN.map(() => [0, 0])); const recs = [record(q.M, -q.xa), record(q.M, q.under === 'mud' ? q.xb : -q.xb)], dtS = clamp(tt - (s.oscT || 0), 0, .1); if (tt < (s.oscT || 0)) s.osc = [0, 1].map(() => TOWN.map(() => [0, 0])); s.oscT = tt;
        [0, 1].forEach(k => { const x0 = k ? q.xb : -q.xa, R = recs[k], m = Math.round(tt / RECDT), pk = pgvAt(q.M, x0), I0 = mmiOf(pk), sS = arrivals(x0).s, after = on ? tt - sS - 1.5 : -1;
          TOWN.forEach((b, i) => { const wx = X(x0) + b[1], w = TAU * BEAT[b[0]], o = s.osc[k][i], N = 6, h = dtS / N; if (on) for (let j = 0; j < N; j++) { const f = Math.min(RECN - 2, Math.max(1, Math.round((tt - dtS + j * h) / RECDT))), acc = (R[f + 1] - R[f - 1]) / (2 * RECDT) / 100; o[1] += h * (-acc - .1 * w * o[1] - w * w * o[0]); o[0] += h * o[1]; } else o[0] = o[1] = 0; const lean = clamp(o[0] * 26, -.16, .16), dz = row[colOf(wx * UK)]; tow[k].pose(i, { dx: X(x0), sink: -dz, lean: [lean, 0] }); });
          tow[k].stacks(i => on && I0 >= 6.7 + .9 * h01(i, k, 12) ? sm(0, 1.1, after - 2.5 * h01(i, k, 13)) : 0).done(); flag[k].position.set(X(x0) + .40, .05, row[colOf(x0 + 14)] || 0);
          const mm = on ? (() => { let a = 0; for (let j = 0; j <= Math.min(m, RECN - 1); j += 3) a = Math.max(a, Math.abs(R[j])); return a; })() : 0; s.pk = s.pk || [0, 0]; s.pk[k] = mm; rec[k].needle(mm > .05 ? mmiOf(mm) : 1);
          const full = Math.max(8, Math.max(pgvAt(q.M, -q.xa), pgvAt(q.M, q.xb)) * 1.12); rec[k].trace(hu ? '?' : Math.floor(Math.min(tt, 50) * 14) + '|' + q.M + q.xa + q.xb, hu ? null : R, full, Math.min(RECN - 1, m), RECN, k ? '#B2501A' : '#1F4F8F', [[0, '0 s'], [.2, '10 s'], [.4, '20 s'], [.6, '30 s'], [.8, '40 s']], 'ground speed, up to ' + full.toFixed(0) + ' cm/s'); });
      };
    }, { radius: 2.3, focus: [0, 0, -.2], frame: [[-1.80, -.35, TABZ], [1.80, .55, .30]], view: { theta: -1.5708, phi: .27 } });
    G.draw(g, S, sc, { bg: '#8FB2CF' });
    const lab = [], pk = S.pk || [0, 0]; if (!nar || done) lab.push({ at: [X(-p.xa) - .1, .3, .22], text: 'Town A · ' + p.xa + ' km', sub: hush || t < arrivals(p.xa).p ? 'on hard rock' : 'peak ' + pk[0].toFixed(0) + ' cm/s · ' + roman(mmiOf(pk[0])), side: 't', colour: '#A9D0FF' }, { at: [X(p.xb) - .1, .3, .22], text: 'Town B · ' + p.xb + ' km', sub: hush || t < arrivals(p.xb).p ? 'on old lake mud' : 'peak ' + pk[1].toFixed(0) + ' cm/s · ' + roman(mmiOf(pk[1])), side: 't', colour: '#FFC49A' });
    G.labels(g, S, lab); const c = crack(p.M), bot = Math.min(16.6, Math.max(.2, GR.hyp - c.W * .6) + c.W);
    G.handle(g, S, [X(-p.xa), .02, .02], 'xa'); G.handle(g, S, [X(p.xb), .02, .02], 'xb'); G.handle(g, S, [0, -.01, -X(bot)], 'M');
    const rs = t * GR.vr, a = pgvAt(p.M, -p.xa), b = pgvAt(p.M, p.xb), same = Math.abs(a - b) < .1 * Math.max(a, b);
    K0.header(g, hush || t <= 0 ? 'A magnitude ' + p.M.toFixed(1) + ' earthquake is about to strike under this valley' : !done ? (rs < Math.min(p.xa, p.xb) ? 'The fault has slipped: strong waves are ' + rs.toFixed(0) + ' km out' : rs < Math.max(p.xa, p.xb) ? 'The waves have reached Town ' + (p.xa < p.xb ? 'A' : 'B') + ' and are on their way to Town ' + (p.xa < p.xb ? 'B' : 'A') : 'Both towns are shaking. Watch the two pens') : same ? 'Both towns shook about equally: ' + a.toFixed(0) + ' and ' + b.toFixed(0) + ' cm/s' : 'Town ' + (b > a ? 'B' : 'A') + ' shook harder: ' + Math.max(a, b).toFixed(0) + ' cm/s against ' + Math.min(a, b).toFixed(0),
      hush || t <= 0 ? 'Town A: ' + p.xa + ' km from the fault, on rock · Town B: ' + p.xb + ' km, on the mud of an old lake' : t.toFixed(0) + ' s, in real time · blue ring: the quick first waves · orange: the strong slow ones');
  }

  function drawStage(S, g) { ({ geologic: drawGeologic })[S.p.setup](S, g); }
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }; if (e.phase === 'start') { S.pull = 0; S.v0 = p.M; return; } if (e.phase !== 'move') return;
    if (e.id === 'xa') set('xa', Math.round(12 + 48 * along(S, [X(-12), .02, .02], [X(-60), .02, .02], e)));
    if (e.id === 'xb') set('xb', Math.round(14 + 46 * along(S, [X(14), .02, .02], [X(60), .02, .02], e)));
    if (e.id === 'M') { S.pull += e.dy; set('M', clamp(Math.round((S.v0 + S.pull * .02) * 10) / 10, 4.5, 8)); }
  }

  const is = v => S => S.p.setup === v;
  const PREDICT = {
    geologic: { ask: S => 'Magnitude ' + S.p.M.toFixed(1) + '. Town A is ' + S.p.xa + ' km from the fault, on rock. Town B is ' + S.p.xb + ' km away, on old lake mud. Where does the ground shake harder?', options: [{ v: 'A', label: 'Town A' }, { v: 'B', label: 'Town B' }, { v: 'same', label: 'The same in both' }],
      answer: S => { const a = pgvAt(S.p.M, -S.p.xa), b = pgvAt(S.p.M, S.p.xb); return Math.abs(a - b) < .1 * Math.max(a, b) ? 'same' : a > b ? 'A' : 'B'; }, done: quakeDone, why: S => 'Soft mud is easy to shake: the wave slows down in it, piles up and grows.' }
  };
  L.register({
    id: 'g7f-hazards', grade: 7, unit: '7F', topics: ['F1'], subject: 'engineering', chapter: 'Natural Hazards and Engineering Solutions', name: 'Hazards and Their Reach', exams: ['NGSS MS-ESS3-2', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    stageHint: S => 'Gold rings: slide a town, pull the crack longer · drag to turn', predict: PREDICT, lede: '', params: preset({}), presets: [{ name: 'Near on rock, far on mud', params: preset({}) }],
    controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Hazard', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The earthquake', when: is('geologic'), items: [{ key: 'M', label: 'Magnitude', min: 4.5, max: 8, step: .1, unit: '', fmt: v => v.toFixed(1), restructure: true }] },
      { group: 'The towns', when: is('geologic'), items: [{ key: 'xa', label: 'Town A, on rock', min: 12, max: 60, step: 1, unit: 'km', restructure: true }, { key: 'xb', label: 'Town B, on mud', min: 14, max: 60, step: 1, unit: 'km', restructure: true }] }],
    setup, step, drawStage, onDrag, plots: [], readouts: S => [], equation: S => '', eqNote: '', problems: [], walkthrough: [], quiz: [], notes: ''
  });
  L.models = L.models || {};
  L.models['g7f-hazards'] = { pgvRock, mudGain, pgvAt, mmiOf, record, surface, scaleOf, slips, arrivals, crack, fieldNew, fieldStep, gridOf, GR, RECDT, RECN };
})(window.InsightLab);
