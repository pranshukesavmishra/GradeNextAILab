/* ============================================================
   A3 · GRADE 6 UNIT E — the apparatus and living things of the climate,
   circulation, reproduction, growth and heredity labs, built on GL3
   (docs/GL3_GUIDE.md). window.A3_6E.<name> = (K, o) => object

   Shared helpers: paint (vertex colours by slope), along (a drag along a
   rail), label plates, plants made once and drawn by the hundred.
   Nothing here touches window.THREE until a stage is drawn; every random
   number is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_6E = window.A3_6E || {}, TAU = Math.PI * 2, PI = Math.PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const SANS = '"IBM Plex Sans","Source Sans 3",sans-serif';
  Object.assign(A3, { clamp, lerp, sm, hash, noise, fbm, SANS });

  /* the parameter (a…b) of a drag along the line from world point A to B, seen on the stage */
  A3.along = (S, e, A, B, a, b) => { const G = window.GL3, P = G.at(S, A), Q = G.at(S, B), dx = Q.x - P.x, dy = Q.y - P.y; return clamp(a + (b - a) * ((e.x - P.x) * dx + (e.y - P.y) * dy) / (dx * dx + dy * dy || 1), Math.min(a, b), Math.max(a, b)); };
  /* where a drag meets the level plane z = h: [x, y] */
  A3.onPlane = (S, e, h) => { const G = window.GL3; let x = 0, y = 0; for (let k = 0; k < 6; k++) { const o = G.at(S, [x, y, h]), a = G.at(S, [x + .01, y, h]), b = G.at(S, [x, y + .01, h]), ax = (a.x - o.x) / .01, ay = (a.y - o.y) / .01, bx = (b.x - o.x) / .01, by = (b.y - o.y) / .01, d = ax * by - ay * bx || 1e-9, ex = e.x - o.x, ey = e.y - o.y; x += clamp((ex * by - ey * bx) / d, -2, 2); y += clamp((ax * ey - ay * ex) / d, -2, 2); } return [x, y]; };

  /* is the lab waiting for a guess ('ask'), running the student's test ('run'), told, or free ('off')? */
  A3.asked = S => { const R = window.__R; return R && R.S === S && R.ask && R.ask.P ? R.ask.state : 'off'; };
  A3.held = S => A3.asked(S) === 'ask' || !!(window.__R && window.__R.S === S && window.__R.wtHeld);

  /* heavy redrawing, spread over frames: add(name, fn) keeps the latest work of each name; run(ms) does a little each frame.
     A lab drawn for the first time, or by the picture harness, does all of it at once. */
  A3.jobs = () => { const Q = new Map(); return { add: (k, f) => { Q.delete(k); Q.set(k, f); }, run: ms => { const t0 = performance.now(); let n = 0; for (const [k, f] of Q) { if (n && performance.now() - t0 > ms) break; Q.delete(k); f(); n++; } return Q.size; }, all: () => { for (const [k, f] of Q) { Q.delete(k); f(); } } }; };

  /* one step of colour for a temperature: deep blue −40, pale 0…10, orange 25, red 40 (a map's scale, the same in every set-up) */
  const TC = [[-40, [48, 18, 100]], [-25, [40, 60, 170]], [-12, [58, 126, 214]], [0, [150, 205, 236]], [8, [206, 230, 200]], [15, [246, 224, 130]], [22, [244, 164, 72]], [30, [216, 78, 44]], [40, [130, 18, 30]]];
  A3.tcol = t => { if (t <= TC[0][0]) return TC[0][1]; for (let i = 1; i < TC.length; i++) if (t <= TC[i][0]) { const a = TC[i - 1], b = TC[i], f = (t - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(k => a[1][k] + (b[1][k] - a[1][k]) * f); } return TC[TC.length - 1][1]; };
  /* rain in a year, mm: sand, straw, pale green, green, teal, deep blue */
  const RC = [[0, [214, 176, 112]], [200, [228, 204, 140]], [400, [210, 214, 150]], [700, [140, 196, 130]], [1200, [70, 160, 140]], [2000, [38, 110, 170]], [4000, [40, 44, 120]]];
  A3.rcol = v => { for (let i = 1; i < RC.length; i++) if (v <= RC[i][0]) { const a = RC[i - 1], b = RC[i], f = (v - a[0]) / (b[0] - a[0]); return [0, 1, 2].map(k => a[1][k] + (b[1][k] - a[1][k]) * f); } return RC[RC.length - 1][1]; };
  A3.css = c => 'rgb(' + c.map(v => Math.round(v)).join() + ')';

  /* vertex colours: lit side `col`, under side `dark`, with a little grain */
  const paint = A3.paint = (T, g, col, dark) => { if (g.index) g = g.toNonIndexed(); g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), C = new T.Color(col), D = new T.Color(dark || col); for (let i = 0; i < p.count; i++) { const k = clamp(0.40 + 0.60 * n.getZ(i), 0, 1) * (0.86 + 0.28 * hash(Math.floor(i / 3), 8, 1)), q = D.clone().lerp(C, k); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
  A3.VC = { color: '#FFFFFF', vertexColors: true, roughness: 0.92, envMapIntensity: 0.5 };

  /* a printed plate: lines [[text, size, colour, weight]…] centred, on paper or clear */
  A3.plate = (K, w, h, lines, o) => { o = o || {}; const s = K.screen(w, h, Object.assign({ lit: false, clear: !o.bg, px: 1024 }, o)); s.write = L => s.paint(JSON.stringify(L), (x, W, H) => { if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); } x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; const n = L.length; L.forEach((q, i) => { let fs = (q[1] || .6) * H / n; do { x.font = (q[3] || 700) + ' ' + fs + 'px ' + SANS; fs *= .95; } while (x.measureText(q[0]).width > W * .94); x.fillStyle = q[2] || '#26303C'; x.fillText(q[0], o.align === 'left' ? W * .04 : W / 2, H * (i + .54) / n); }); }); s.write(lines); return s; };

  /* ================= plants, each one geometry, 1 unit tall, drawn as a swarm =================
     kinds: conifer broadleaf palm cactus tuft shrub moss reed flower. */
  const PG = {};
  A3.plantGeo = (T, kind) => {
    if (PG[kind]) return PG[kind].clone(); const G = [], P = (g, a, b) => G.push(paint(T, g, a, b)), up = g => g.rotateX(PI / 2);
    const rough = (g, k, s) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 - k + 2 * k * noise(x * 14 + 40 + s, y * 14 + z * 9 + 40, 3); p.setXYZ(i, x * f, y * f, z * f); } return g; };
    if (kind === 'conifer') { P(up(new T.CylinderGeometry(.018, .035, .24, 6)).translate(0, 0, .12), '#6B4A30', '#3E2A1A'); for (let k = 0; k < 7; k++) { const u = k / 7, z = .12 + u * .72, r = .20 * (1 - u * .82), g = up(new T.ConeGeometry(r, .22, 11, 1)).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), f = 1 + .22 * Math.sin(a * 6 + k * 2), rr = Math.hypot(x, y); p.setXYZ(i, x * f, y * f, p.getZ(i) + z + .10 - rr * .25 * (f - 1)); } P(g, '#5E8E52', '#17301E'); } }
    else if (kind === 'broadleaf') { P(up(new T.CylinderGeometry(.024, .048, .46, 7)).translate(0, 0, .23), '#85664A', '#3E2A1A'); for (let k = 0; k < 11; k++) { const a = k * 2.4, r = k ? .15 + .06 * (k % 3) : 0, g = rough(new T.IcosahedronGeometry(k ? .16 + .03 * (k % 2) : .25, 1), .16, k).toNonIndexed(); g.scale(1, 1, .82).translate(Math.cos(a) * r, Math.sin(a) * r, .62 + (k % 4) * .075); P(g, '#86B552', '#27471E'); } }
    else if (kind === 'palm') { const q = []; for (let i = 0; i <= 6; i++) q.push(new T.Vector3(.05 * Math.sin(i / 6 * 1.4), 0, i / 6 * .72)); P(new T.TubeGeometry(new T.CatmullRomCurve3(q), 12, .017, 7), '#9C8262', '#5C4632'); for (let k = 0; k < 13; k++) { const a = k / 13 * TAU + hash(k, 1) * .3, L = .36, dr = .5 + .5 * hash(k, 2), V = [], n = 7; for (let i = 0; i < n; i++) { const s0 = i / n, s1 = (i + 1) / n, f = s => [L * s * Math.cos(a), L * s * Math.sin(a), .72 + .20 * Math.sin(s * 2.1) * (1.1 - dr * .5) - dr * .30 * s * s], w = s => .045 * Math.sin(PI * Math.pow(s, .6)) + .004, nx = -Math.sin(a), ny = Math.cos(a), A = f(s0), B = f(s1), wa = w(s0), wb = w(s1); [-1, 1].forEach(d => { const a2 = [A[0] + nx * wa * d, A[1] + ny * wa * d, A[2] - wa * .7], b2 = [B[0] + nx * wb * d, B[1] + ny * wb * d, B[2] - wb * .7]; V.push(...A, ...B, ...b2, ...A, ...b2, ...a2); }); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); P(g, '#6FA544', '#2F5A26'); } }
    else if (kind === 'cactus') { const arm = (pts, r) => { const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), 14, r, 14), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const k = (i % 15) % 2 ? .82 : 1.08; p.setXYZ(i, p.getX(i) - n.getX(i) * r * (1 - k), p.getY(i) - n.getY(i) * r * (1 - k), p.getZ(i) - n.getZ(i) * r * (1 - k)); } P(g, '#7FA36A', '#2F4F34'); const e = pts[pts.length - 1]; P(new T.SphereGeometry(r * 1.02, 12, 8).translate(e[0], e[1], e[2]), '#8DB074', '#2F4F34'); }; arm([[0, 0, 0], [0, 0, .5], [0, 0, .95]], .075); arm([[.05, 0, .40], [.17, 0, .42], [.20, 0, .52], [.20, 0, .76]], .047); arm([[-.05, .01, .30], [-.15, .02, .32], [-.18, .02, .40], [-.18, .02, .60]], .044); }
    else if (kind === 'tuft' || kind === 'reed') { const n = kind === 'reed' ? 12 : 12; for (let k = 0; k < n; k++) { const a = k * 2.4, r0 = .10 * Math.sqrt(hash(k, 1)), h = .55 + .45 * hash(k, 2), ln = kind === 'reed' ? .10 : .32 + .25 * hash(k, 3), w = kind === 'reed' ? .018 : .030, V = []; for (let i = 0; i < 3; i++) { const f = s => [Math.cos(a) * (r0 + ln * s * s), Math.sin(a) * (r0 + ln * s * s), h * s * (1 - .15 * s)], A = f(i / 3), B = f((i + 1) / 3), wa = w * (1 - i / 3), wb = w * (1 - (i + 1) / 3), nx = -Math.sin(a), ny = Math.cos(a); V.push(A[0] - nx * wa, A[1] - ny * wa, A[2], A[0] + nx * wa, A[1] + ny * wa, A[2], B[0] + nx * wb, B[1] + ny * wb, B[2], A[0] - nx * wa, A[1] - ny * wa, A[2], B[0] + nx * wb, B[1] + ny * wb, B[2], B[0] - nx * wb, B[1] - ny * wb, B[2]); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); P(g, '#FFFFFF', '#8E9A78'); } }
    else if (kind === 'shrub') { for (let k = 0; k < 7; k++) { const a = k * 2.4, r = k ? .24 : 0, g = rough(new T.IcosahedronGeometry(.25, 1), .24, k + 9).toNonIndexed(); g.scale(1, 1, .9).translate(Math.cos(a) * r, Math.sin(a) * r, .28 + (k % 3) * .14); P(g, '#9FAE74', '#3E4C2A'); } P(up(new T.CylinderGeometry(.02, .04, .3, 5)).translate(0, 0, .1), '#7A624A', '#3A2C20'); }
    else if (kind === 'moss') { for (let k = 0; k < 6; k++) { const a = k * 2.4, r = k ? .32 : 0; P(rough(new T.IcosahedronGeometry(.30, 2), .18, k + 3).scale(1, 1, .5).translate(Math.cos(a) * r, Math.sin(a) * r, .06).toNonIndexed(), k % 3 === 1 ? '#C08A4A' : '#A8B35A', '#4F5A2A'); } }
    const g = T.mergeGeometries(G); PG[kind] = g; return g.clone();
  };
  /* n plants of a kind as one swarm: .at(i, x, y, z, height) then .done(k); tint() varies them */
  A3.plants = (K, kind, n, o) => { const T = K.T, sw = K.swarm(n, A3.plantGeo(T, kind), 'matt', Object.assign({ m: Object.assign({}, A3.VC, kind === 'tuft' || kind === 'reed' || kind === 'palm' ? { side: T.DoubleSide } : {}) }, o)), q = new T.Quaternion(), up = new T.Vector3(0, 0, 1), QS = []; for (let i = 0; i < n; i++) QS.push(new T.Quaternion().setFromAxisAngle(up, hash(i, 1, 60) * TAU)); void q; sw.put = (i, x, y, z, h, fat) => { const f = (fat || 1) * h * (.88 + .24 * hash(i, 3, 61)); sw.at(i, x, y, z, [f, f, h * (.85 + .3 * hash(i, 2, 60))], QS[i]); }; return sw; };

  /* ================= weather ================= */
  /* a city on a lake in winter, far off: towers with lit windows, a few of them known by their shape */
  A3.skyline = (K, o) => {
    o = Object.assign({ w: 7, seed: 3, n: 34, h: 1.1 }, o); const T = K.T, g = K.group(o), c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#8FA0B2'; x.fillRect(0, 0, 128, 256); for (let j = 0; j < 32; j++) for (let i = 0; i < 12; i++) { const v = hash(i, j, 5); x.fillStyle = v > .82 ? '#FFE2A8' : v > .5 ? '#5F7186' : '#74879B'; x.fillRect(4 + i * 10, 3 + j * 8, 6, 5); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; K.sc.trash.push(t); const G = []; for (let i = 0; i < o.n; i++) { const u = (i + .5) / o.n, q = Math.exp(-Math.pow((u - .5) / .23, 2)), h = o.h * (.10 + (.18 + .55 * hash(i, 2, o.seed)) * q), w = (o.w / o.n) * (.75 + .85 * hash(i, 3, o.seed)), X = (u - .5) * o.w + .1 * (hash(i, 4, o.seed) - .5), b = new T.BoxGeometry(w, w, h).translate(X, .9 * hash(i, 5, o.seed), h / 2), U = b.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, Math.max(1, Math.round(w * 4)) * U.getX(k), U.getY(k) * h * 2); G.push(b); }
    /* two that everyone knows: a bundle of stepped tubes with two masts, and one that tapers with crossed braces */
    const sq = o.w / 15; [[-.13, 1.0], [.13, .92], [-.13, .70, .27], [.13, .62, .27]].forEach(([dx, h, dy]) => { const w = .27 * sq, b = new T.BoxGeometry(w, w, h * o.h).translate(.6 * sq + dx * sq, -.1 + (dy || 0) * sq, h * o.h / 2), U = b.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, U.getX(k) * 2, U.getY(k) * h * 6); G.push(b); });
    /* one that tapers, with crossed braces */
    { const w = .56 * sq, h = .90 * o.h, b = new T.CylinderGeometry(w * .42, w * .78, h, 4).rotateY(PI / 4).rotateX(PI / 2).translate(-1.9 * sq, 0, h / 2), U = b.attributes.uv; for (let k = 0; k < U.count; k++) U.setXY(k, U.getX(k) * 8, U.getY(k) * 6); G.push(b); [-.10, .10].forEach(d => K.cyl(.012 * sq, .42 * sq, 'matt', { in: g, at: [(-1.9 + d) * sq, 0, h], cast: false, m: { color: '#8C98A6' } })); }
    const m = K.mesh(T.mergeGeometries(G), 'matt', { in: g, cast: false, m: { map: t, color: o.tint || '#B9C6D4', roughness: 1, envMapIntensity: .5 } }); [-.18, -.08].forEach(d => K.cyl(.012 * sq, .36 * sq, 'matt', { in: g, at: [(.6 + d) * sq, -.1, o.h], cast: false, m: { color: '#8C98A6' } })); g.body = m; return g;
  };
  /* a pair of rubber boots, 30 cm tall: a size everyone knows */
  A3.boots = (K, o) => { o = o || {}; const g = K.group(o), T = K.T, c = { color: o.colour || '#2C7A4B', roughness: .28, clearcoat: .8 }; [-.07, .07].forEach((x, i) => { const b = K.group({ in: g, at: [x, i * .02, 0], rot: [0, 0, (i - .5) * .25] }); K.lathe([[.048, .06], [.050, .10], [.055, .20], [.062, .30], [.059, .30], [.050, .19], [.045, .08]], 'gloss', { in: b, m: Object.assign({ side: T.DoubleSide }, c) }); const f = K.mesh(new T.SphereGeometry(1, 28, 18), 'gloss', { in: b, at: [0, -.055, .042], m: c }); f.scale.set(.050, .115, .046); const s = K.box([.104, .24, .020], 'rubber', { in: b, at: [0, -.05, .010], m: { color: '#E8DFC6' }, bevel: .008 }); void s; K.lathe([[.0625, .286], [.066, .292], [.0625, .302]], 'gloss', { in: b, m: { color: '#F2C230' } }); }); return g; };
  /* a tall glass rain tube standing in a brass foot, with a scale in millimetres at its true size */
  A3.rainTube = (K, r, h, o) => { o = o || {}; const g = K.group(o); K.lathe([[0, 0], [r * 1.5, 0], [r * 1.5, .006], [r * 1.08, .014], [0, .014]], 'brass', { in: g }); const v = K.vessel([[0, .012], [r * .96, .012], [r, .016], [r, h]], { in: g, t: .0016 }); g.fill = (z, c, a) => { v.fill(.012 + z, c, a); return g; }; return g; };

  /* a knife edge: the wedge a balance beam sits on, riding a rail. */
  A3.wedge = (K, w, d, h, o) => { const g = K.group(o); K.extrude([[-w / 2, 0], [w / 2, 0], [w * .06, h], [-w * .06, h]], d, o && o.mat || 'steel', { in: g, at: [0, d / 2, 0], rot: [PI / 2, 0, 0], bevel: .004, m: o && o.m }); return g; };
  /* a wooden table top on four legs, for models that stand on a table */
  A3.table = (K, w, d, h, o) => { const g = K.group(o); K.box([w, d, .05], 'wood', { in: g, at: [0, 0, -.025], bevel: .012 }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box([.09, .09, h], 'wood', { in: g, at: [a * (w / 2 - .10), b * (d / 2 - .10), -.05 - h / 2], bevel: .01 })); return g; };
  /* a rubber hot-water-bottle blue jug for pouring rain */
  A3.jug = (K, r, h, o) => { const g = K.group(o); const v = K.vessel([[0, .004], [r * .9, .004], [r, .02], [r * 1.02, h * .6], [r * .86, h * .86], [r * .95, h]], { in: g, t: .0022 }); K.tube([[r * 1.0, 0, h * .82], [r * 1.55, 0, h * .78], [r * 1.6, 0, h * .42], [r * 1.02, 0, h * .30]], r * .085, 'glass', { in: g, m: { opacity: .3 } }); g.fill = (z, c, a) => { v.fill(z, c, a); return g; }; return g; };
})();
