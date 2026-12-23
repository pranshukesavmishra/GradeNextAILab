/* ============================================================
   Unit 8D · Waves and Information — the 3D apparatus (GL3).
   window.A3_8D.<name> = (K, o) => group, real sizes in metres, Z up, the student at −Y.
   Nothing here touches window.GL3 until a stage builds it.
   ============================================================ */
(function () {
  'use strict';
  const A = window.A3_8D = window.A3_8D || {}, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const FACE = '"IBM Plex Sans",sans-serif', MONO = '"IBM Plex Mono",monospace';
  const print = (K, w, h, text, o) => { o = o || {}; const s = K.screen(w, h, Object.assign({ px: o.px || 512, lit: false, clear: true }, o)); s.paint(text, (x, W, H) => { if (o.bg) { x.fillStyle = o.bg; x.fillRect(0, 0, W, H); } x.fillStyle = o.ink || '#E8EDF4'; x.textAlign = o.align || 'center'; x.textBaseline = 'middle'; const L = String(text).split('\n'); x.font = (o.weight || 700) + ' ' + H / L.length * (o.k || 0.62) + 'px ' + FACE; L.forEach((t, i) => x.fillText(t, o.align === 'left' ? W * 0.03 : W / 2, H * (i + 0.54) / L.length, W * 0.95)); }); return s; };
  A.print = print;

  /* a knob with a white pointer line; .turn(0…1) sweeps 270° */
  A.knob = (K, o) => {
    o = Object.assign({ r: 0.016, h: 0.014 }, o); const g = K.group({ in: o.in, at: o.at, rot: o.rot || [Math.PI / 2, 0, 0] }), k = K.group({ in: g });
    K.cyl(o.r * 1.18, o.h * 0.18, 'chrome', { in: g }); K.cyl(o.r, o.h, 'plastic', { in: k, at: [0, 0, o.h * 0.12], r2: o.r * 0.88, m: { color: '#1B1F26', roughness: 0.5 } });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; K.box([o.r * 0.10, o.r * 0.16, o.h * 0.8], 'plastic', { in: k, at: [Math.cos(a) * o.r * 0.95, Math.sin(a) * o.r * 0.95, o.h * 0.5], rot: [0, 0, a], bevel: 0, m: { color: '#0F1216' } }); }
    K.box([o.r * 0.12, o.r * 0.74, 0.0008], 'glow', { in: k, at: [0, o.r * 0.42, o.h * 1.125], bevel: 0, m: { color: '#FFFFFF' }, cast: false });
    for (let i = 0; i <= 10; i++) { const a = (225 - i * 27) * Math.PI / 180; K.box([o.r * 0.22, 0.0008, 0.0004], 'glow', { in: g, at: [Math.cos(a) * o.r * 1.42, Math.sin(a) * o.r * 1.42, 0.0006], rot: [0, 0, a], bevel: 0, m: { color: '#C9D2DE' }, cast: false }); }
    g.turn = u => { k.rotation.z = (135 - clamp(u, 0, 1) * 270) * Math.PI / 180; return g; }; g.turn(0.5); return g;
  };

  /* a signal generator: steel case, two knobs, a wide display. .show(lines, key), .freq(u), .amp(u). Front faces −Y */
  A.generator = (K, o) => {
    o = Object.assign({ w: 0.24, d: 0.16, h: 0.10, title: 'SIGNAL GENERATOR' }, o); const g = K.group(o), { w, d, h } = o;
    K.box([w, d, h], 'plastic', { in: g, at: [0, 0, h / 2 + 0.008], bevel: 0.006, m: { color: '#DAD8D0', roughness: 0.5 } }); K.box([w * 0.965, 0.004, h * 0.90], 'plastic', { in: g, at: [0, -d / 2 - 0.0005, h / 2 + 0.008], bevel: 0.0015, m: { color: '#2B3441', roughness: 0.55 } });
    [-1, 1].forEach(a => [-1, 1].forEach(b => K.cyl(0.009, 0.008, 'rubber', { in: g, at: [a * w * 0.42, b * d * 0.38, 0] })));
    const s = K.screen(w * 0.46, h * 0.46, { in: g, at: [-w * 0.21, -d / 2 - 0.0028, h * 0.60 + 0.008], rot: [Math.PI / 2, 0, 0], px: 512 });
    print(K, w * 0.46, h * 0.12, o.title, { in: g, at: [-w * 0.21, -d / 2 - 0.0028, h * 0.24 + 0.008], rot: [Math.PI / 2, 0, 0] });
    g.kf = A.knob(K, { in: g, at: [w * 0.16, -d / 2 - 0.002, h * 0.56 + 0.008] }); g.ka = A.knob(K, { in: g, at: [w * 0.36, -d / 2 - 0.002, h * 0.56 + 0.008] });
    print(K, w * 0.17, h * 0.12, 'FREQUENCY', { in: g, at: [w * 0.16, -d / 2 - 0.0028, h * 0.20 + 0.008], rot: [Math.PI / 2, 0, 0], px: 256 }); print(K, w * 0.17, h * 0.12, 'AMPLITUDE', { in: g, at: [w * 0.36, -d / 2 - 0.0028, h * 0.20 + 0.008], rot: [Math.PI / 2, 0, 0], px: 256 });
    K.keep(K.group({ in: g, at: [0, 0, h / 2] }), w, d, h); K.contact(w * 0.6, { in: g });
    g.show = (v, u, sub, col) => s.paint([v, u, sub].join('|'), (x, W, H) => { x.fillStyle = '#07110F'; x.fillRect(0, 0, W, H); x.fillStyle = col || '#7CF0B0'; x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.font = '600 ' + H * 0.55 + 'px ' + MONO; x.fillText(v, W * 0.72, H * 0.60, W * 0.66); x.textAlign = 'left'; x.font = '500 ' + H * 0.26 + 'px ' + MONO; x.fillText(u || '', W * 0.75, H * 0.60, W * 0.22); if (sub) { x.globalAlpha = 0.8; x.font = '500 ' + H * 0.19 + 'px ' + MONO; x.fillText(sub, W * 0.05, H * 0.90, W * 0.9); } });
    return g;
  };

  /* an oscilloscope: .trace(key, (ctx, W, H) => …) paints the tube over its graticule */
  A.scope = (K, o) => {
    o = Object.assign({ w: 0.26, d: 0.15, h: 0.17, title: 'OSCILLOSCOPE' }, o); const g = K.group(o), { w, d, h } = o, b = K.group({ in: g, at: [0, 0, h / 2 + 0.012], rot: [-(o.tilt == null ? 0.16 : o.tilt), 0, 0] });
    K.box([w, d, h], 'plastic', { in: b, bevel: 0.008, m: { color: '#D3D7DA', roughness: 0.5 } }); K.box([w * 0.70, 0.005, h * 0.80], 'plastic', { in: b, at: [-w * 0.115, -d / 2, h * 0.04], bevel: 0.002, m: { color: '#1A1F27' } });
    const s = K.screen(w * 0.64, h * 0.70, { in: b, at: [-w * 0.115, -d / 2 - 0.0027, h * 0.04], rot: [Math.PI / 2, 0, 0], px: 768 });
    [0.30, 0.02, -0.26].forEach((z, i) => A.knob(K, { in: b, at: [w * 0.38, -d / 2 - 0.0005, h * z], r: 0.011, h: 0.010 }).turn(0.3 + i * 0.2)); print(K, w * 0.6, h * 0.075, o.title, { in: b, at: [-w * 0.115, -d / 2 - 0.0008, -h * 0.435], rot: [Math.PI / 2, 0, 0], ink: '#39424F' });
    [-1, 1].forEach(a => K.box([0.03, d * 0.9, 0.012], 'rubber', { in: g, at: [a * w * 0.38, 0, 0.006] })); K.keep(b, w, d, h); K.contact(w * 0.6, { in: g });
    g.trace = (key, fn) => s.paint(key, (x, W, H) => { x.fillStyle = '#06110F'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(120,230,190,.20)'; x.lineWidth = 1.5; for (let i = 1; i < 10; i++) { x.beginPath(); x.moveTo(W * i / 10, 0); x.lineTo(W * i / 10, H); x.stroke(); } for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, H * i / 6); x.lineTo(W, H * i / 6); x.stroke(); } fn(x, W, H); }); return g;
  };

  /* a vibration generator: a driver coil in a finned housing; .move(z) lifts its spindle. Spindle tip at (0, 0, top + z) */
  A.shaker = (K, o) => {
    o = Object.assign({ r: 0.055, h: 0.075 }, o); const g = K.group(o), r = o.r, h = o.h; K.cyl(r * 1.15, 0.010, 'castIron', { in: g }); K.cyl(r, h, 'plastic', { in: g, at: [0, 0, 0.010], bevel: 0.004, m: { color: '#22282F' } });
    for (let i = 0; i < 4; i++) K.cyl(r * 1.02, 0.004, 'aluminium', { in: g, at: [0, 0, 0.022 + i * h * 0.18] }); K.cyl(r * 0.72, 0.004, 'aluminium', { in: g, at: [0, 0, h + 0.010] });
    const cone = K.lathe([[r * 0.70, 0], [r * 0.5, 0.004], [r * 0.16, 0.007], [0, 0.007]], 'rubber', { in: g, at: [0, 0, h + 0.013] }), sp = K.cyl(0.004, 0.05, 'chrome', { in: g, at: [0, 0, h + 0.016] }); g.top = h + 0.066;
    [-1, 1].forEach(q => K.cyl(0.004, 0.012, 'gloss', { in: g, at: [q * 0.012, -r, 0.03], dir: [0, -1, 0], m: { color: q < 0 ? '#C8323C' : '#1E222A' } })); K.contact(r * 1.5, { in: g });
    g.move = z => { sp.position.z = h + 0.016 + z; cone.position.z = h + 0.013 + z * 0.5; return g; }; return g;
  };

  /* a bench pulley on a clamp, wheel in the X–Z plane; axle at the group's origin */
  A.pulley = (K, o) => {
    o = Object.assign({ r: 0.025 }, o); const g = K.group(o), r = o.r, w = K.group({ in: g });
    K.lathe([[0.004, -0.005], [r * 0.55, -0.003], [r * 1.12, -0.005], [r, 0], [r * 1.12, 0.005], [r * 0.55, 0.003], [0.004, 0.005]], 'plastic', { in: w, dir: [0, 1, 0], m: { color: '#E8EAEC', side: K.T.DoubleSide } }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.cyl(r * 0.14, 0.0072, 'castIron', { in: w, at: [Math.cos(a) * r * 0.72, 0.0036, Math.sin(a) * r * 0.72], dir: [0, -1, 0] }); }
    K.cyl(0.0032, 0.024, 'chrome', { in: g, at: [0, 0.012, 0], dir: [0, -1, 0] }); [-1, 1].forEach(q => K.box([0.012, 0.0025, r * 1.6], 'steel', { in: g, at: [0, q * 0.0095, -r * 0.65], bevel: 0.0006 }));
    g.spin = a => { w.rotation.y = a; return g; }; return g;
  };

  /* slotted masses on a hanger: hook at the origin, everything hangs below. .set(mass in kg) */
  A.masses = (K, o) => {
    o = o || {}; const g = K.group(o), sl = []; K.cyl(0.0018, 0.13, 'steel', { in: g, at: [0, 0, -0.13] }); K.tube([[0, 0, -0.004], [0.006, 0, 0.004], [0, 0, 0.011], [-0.005, 0, 0.005]], 0.0014, 'steel', { in: g }); K.cyl(0.022, 0.005, 'brass', { in: g, at: [0, 0, -0.132] });
    for (let i = 0; i < 10; i++) { const s = K.group({ in: g, at: [0, 0, -0.127 + i * 0.0112] }); K.cyl(0.021, 0.0106, 'brass', { in: s, bevel: 0.0009 }); K.box([0.021, 0.0042, 0.0110], 'castIron', { in: s, at: [0.0112, 0, 0.0054], rot: [0, 0, 0], bevel: 0 }); s.rotation.z = i * 1.9; sl.push(s); }
    g.set = n => { sl.forEach((s, i) => { s.visible = i < n; }); return g; }; return g;
  };

  /* a flexible line with real thickness: n points, .set(i => [x, y, z]) or .set([[x,y,z],…]) every frame. Twist: a
     two-colour lay that shows it is a rope (o.lay = pitch in points). Same buffers always, so it costs no memory */
  A.flex = (K, n, r, m, o) => {
    o = o || {}; const T = K.T, q = o.seg || 8, P = new Float32Array(n * (q + 1) * 3), N = new Float32Array(n * (q + 1) * 3), C = o.lay || o.tint ? new Float32Array(n * (q + 1) * 3).fill(1) : null, I = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, b = a + q + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
    if (o.lay) { const c1 = new T.Color(o.c1 || '#D9B27C'), c2 = new T.Color(o.c2 || '#A97A45'); for (let i = 0; i < n; i++) for (let j = 0; j <= q; j++) { const u = ((i / o.lay + j / q) % 0.3334) * 3, c = u < 0.78 ? c1 : c2, k = 3 * (i * (q + 1) + j); C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); G.setAttribute('normal', new T.BufferAttribute(N, 3).setUsage(T.DynamicDrawUsage)); if (C) G.setAttribute('color', new T.BufferAttribute(C, 3)); G.setIndex(I);
    const me = K.mesh(G, m || 'rubber', Object.assign({}, o, { m: Object.assign(C ? { vertexColors: true, color: '#FFFFFF' } : {}, o.m) })); me.frustumCulled = false;
    me.paint = f => { const c = [1, 1, 1]; for (let i = 0; i < n; i++) { f(i, i / (n - 1), c); for (let j = 0; j <= q; j++) { const k = 3 * (i * (q + 1) + j); C[k] = c[0]; C[k + 1] = c[1]; C[k + 2] = c[2]; } } G.attributes.color.needsUpdate = true; return me; };
    const pts = Array.from({ length: n }, () => [0, 0, 0]), rr = typeof r === 'function' ? r : () => r;
    me.set = f => {
      for (let i = 0; i < n; i++) pts[i] = typeof f === 'function' ? f(i, i / (n - 1)) : f[i];
      let ux = 0, uy = 0, uz = 1;                                 // a frame carried along the line, so the lay never flips
      for (let i = 0; i < n; i++) {
        const a = pts[i ? i - 1 : 0], b = pts[i < n - 1 ? i + 1 : n - 1], c = pts[i]; let tx = b[0] - a[0], ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
        let d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; let h = Math.hypot(ux, uy, uz); if (h < 1e-4) { ux = tz; uy = tx; uz = ty; d = ux * tx + uy * ty + uz * tz; ux -= d * tx; uy -= d * ty; uz -= d * tz; h = Math.hypot(ux, uy, uz) || 1; } ux /= h; uy /= h; uz /= h;
        const wx = ty * uz - tz * uy, wy = tz * ux - tx * uz, wz = tx * uy - ty * ux, R = rr(i / (n - 1));
        for (let j = 0; j <= q; j++) { const e = j / q * TAU, ca = Math.cos(e), sa = Math.sin(e), k = 3 * (i * (q + 1) + j), nx = ux * ca + wx * sa, ny = uy * ca + wy * sa, nz = uz * ca + wz * sa; N[k] = nx; N[k + 1] = ny; N[k + 2] = nz; P[k] = c[0] + nx * R; P[k + 1] = c[1] + ny * R; P[k + 2] = c[2] + nz * R; }
      }
      G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = true; return me;
    };
    return me;
  };

  /* a long steel spring lying along X: coils at centre(u) = [x, y, z] for u in 0…1, radius r. .set(centre) */
  A.spring = (K, coils, r, wire, o) => {
    o = Object.assign({ per: 14, seg: 6 }, o); const n = coils * o.per + 1, f = A.flex(K, n, wire, o.mat || 'steel', o), put = f.set;
    f.coil = c => put((i, u) => { const p = c(u), a = u * coils * TAU; return [p[0], p[1] + Math.cos(a) * r, p[2] + Math.sin(a) * r]; }); return f;
  };

  /* ---------- 8D-1: cords, flume, bay ---------- */
  /* a crank that shakes a cord up and down (a Scotch yoke, so the motion is a true sine). Its arm reaches +X to the
     cord's end at (0, 0, z). .pose(height, angle, throw): wheel angle and pin radius in metres; .show(text, sub) */
  A.crank = (K, o) => {
    o = Object.assign({ z: 0.48, colour: '#2D3948' }, o); const g = K.group(o), z = o.z, x = -0.21;
    K.box([0.24, 0.20, 0.018], 'castIron', { in: g, at: [x, 0.055, 0.009], bevel: 0.004 }); K.box([0.20, 0.13, z + 0.17], 'plastic', { in: g, at: [x, 0.10, (z + 0.17) / 2 + 0.018], bevel: 0.012, m: { color: o.colour, roughness: 0.42 } });
    [-1, 1].forEach(a => [-1, 1].forEach(b => K.cyl(0.005, 0.004, 'chrome', { in: g, at: [x + a * 0.086, 0.034, z + 0.09 + b * 0.082], dir: [0, -1, 0], seg: 12 })));
    const wh = K.group({ in: g, at: [x, 0.030, z] }); K.cyl(0.118, 0.014, 'aluminium', { in: wh, dir: [0, -1, 0], bevel: 0.003 }); K.box([0.024, 0.004, 0.225], 'castIron', { in: wh, at: [0, -0.0135, 0], bevel: 0.001 }); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; K.box([0.004, 0.003, i % 6 ? 0.008 : 0.016], 'castIron', { in: wh, at: [Math.sin(a) * 0.108, -0.0135, Math.cos(a) * 0.108], rot: [0, a, 0], bevel: 0 }); }
    const pin = K.cyl(0.0085, 0.032, 'brass', { in: wh, at: [0, -0.014, 0.05], dir: [0, -1, 0] });
    const yk = K.group({ in: g }); [-1, 1].forEach(q => K.box([0.25, 0.009, 0.009], 'steel', { in: yk, at: [x, -0.030, q * 0.0135], bevel: 0.002 })); [-1, 1].forEach(q => K.box([0.010, 0.010, 0.036], 'steel', { in: yk, at: [x + q * 0.125, -0.030, 0], bevel: 0.002 })); K.box([0.075, 0.010, 0.012], 'steel', { in: yk, at: [x + 0.166, -0.030, 0], bevel: 0.002 }); K.box([0.012, 0.036, 0.012], 'steel', { in: yk, at: [-0.006, -0.016, 0], bevel: 0.002 });
    K.cyl(0.004, z + 0.14, 'chrome', { in: g, at: [-0.028, -0.030, 0.012] }); K.box([0.03, 0.03, 0.02], 'steel', { in: yk, at: [-0.028, -0.030, 0], bevel: 0.003 }); K.cyl(0.016, 0.012, 'castIron', { in: g, at: [-0.028, -0.030, 0] }); K.tube([[0.004, 0, 0.012], [0.014, 0, 0], [0.004, 0, -0.012], [-0.006, 0, 0]], 0.003, 'chrome', { in: yk, closed: true });
    const sc = K.screen(0.155, 0.062, { in: g, at: [x, 0.0335, 0.155], rot: [Math.PI / 2, 0, 0], px: 512 }); K.keep(K.group({ in: g, at: [x, 0.05, z * 0.62] }), 0.24, 0.2, z * 1.3);
    g.pose = (h, a, thr) => { yk.position.z = z + h; wh.rotation.y = a; pin.position.z = thr; return g; };
    g.show = (v, sub) => sc.paint(v + '|' + sub, (c, W, H) => { c.fillStyle = '#07110F'; c.fillRect(0, 0, W, H); c.fillStyle = '#7CF0B0'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 ' + H * 0.42 + 'px ' + MONO; c.fillText(v, W / 2, H * 0.36, W * 0.94); c.font = '500 ' + H * 0.23 + 'px ' + MONO; c.fillText(sub || '', W / 2, H * 0.77, W * 0.94); });
    return g;
  };

  /* a steel post on the bench with a cross-head; everything a cord is tied, clamped or led to */
  A.post = (K, h, o) => { const g = K.group(o); K.box([0.13, 0.17, 0.014], 'castIron', { in: g, at: [0, 0.02, 0.007], bevel: 0.004 }); K.cyl(0.010, h, 'steel', { in: g, at: [0, 0.045, 0.012] }); K.box([0.030, 0.075, 0.030], 'castIron', { in: g, at: [0, 0.022, h - 0.03], bevel: 0.005 }); K.cyl(0.007, 0.022, 'brass', { in: g, at: [0, 0.062, h - 0.03], dir: [0, 1, 0] }); return g; };

  /* a bench rail with a printed scale, numbers every half metre: x runs 0…len */
  A.rail = (K, len, o) => {
    const g = K.group(o), w = 0.075; K.box([len + 0.06, w, 0.012], 'aluminium', { in: g, at: [len / 2, 0, 0.006], bevel: 0.002 });
    const n = Math.ceil(len), one = len / n; for (let k = 0; k < n; k++) { const s = K.screen(one, w * 0.92, { in: g, at: [(k + 0.5) * one, 0, 0.0124], px: 1536, lit: false }); s.paint('r', (x, W, H) => { x.fillStyle = '#F4EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D222A'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '700 ' + H * 0.44 + 'px ' + FACE; for (let i = 0; i <= 100; i += 2) { const u = i / 100 * W, L = i % 50 === 0 ? 0.48 : i % 10 === 0 ? 0.36 : 0.18; x.fillRect(u - (i % 10 ? 1.2 : 2.6), 0, i % 10 ? 2.4 : 5.2, H * L); } const put = (v, u) => x.fillText(v, u, H * 0.94); put((k + 0.5).toFixed(1), W / 2); x.textAlign = 'left'; put(k.toFixed(0) + ' m', 6); }); }
    return g;
  };

  /* a measuring flag on the rail: a thin post, a pennant, a pointer. .to(x, zCord, zTop) */
  A.flag = (K, colour, name, o) => {
    const g = K.group(o); K.box([0.05, 0.085, 0.022], 'plastic', { in: g, at: [0, 0, 0.022], bevel: 0.004, m: { color: '#20262F' } }); const post = K.cyl(0.0042, 1, 'chrome', { in: g, at: [0, -0.034, 0.03], bevel: 0 }), pt = K.group({ in: g }), top = K.group({ in: g });
    K.lathe([[0, 0], [0.008, 0.026], [0, 0.026]], 'plastic', { in: pt, at: [0, -0.034, 0], dir: [0, -1, 0], m: { color: colour } }); K.sphere(0.0085, 'gloss', { in: pt, at: [0, -0.034, 0], m: { color: colour }, seg: 20 });
    K.extrude([[0, 0], [0.13, -0.035], [0, -0.07]], 0.003, 'plastic', { in: top, at: [0, -0.033, 0], rot: [Math.PI / 2, 0, 0], m: { color: colour, side: K.T.DoubleSide } }); A.print(K, 0.055, 0.055, name, { in: top, at: [0.034, -0.0385, -0.035], rot: [Math.PI / 2, 0, 0], px: 128, k: 0.8 });
    g.to = (x, zc, zt) => { g.position.x = x; pt.position.z = zc; top.position.z = zt; post.scale.z = zt - 0.03; return g; }; return g;
  };

  /* a strip-chart recorder standing on legs: w × h of paper; .paint(key, fn(ctx, W, H)) */
  A.chart = (K, w, h, o) => {
    o = o || {}; const g = K.group(o); K.box([w + 0.05, 0.022, h + 0.05], 'plastic', { in: g, at: [w / 2, 0.012, h / 2], bevel: 0.006, m: { color: '#DAD8D0' } }); [-0.012, w + 0.012].forEach(x => K.cyl(0.014, h + 0.03, 'steel', { in: g, at: [x, -0.006, -0.015] }));
    if (o.legs) [0.08, w - 0.08].forEach(x => { K.cyl(0.007, o.legs, 'aluminium', { in: g, at: [x, 0.02, -o.legs] }); K.cyl(0.03, 0.008, 'castIron', { in: g, at: [x, 0.02, -o.legs] }); });
    g.paper = K.screen(w, h, { in: g, at: [w / 2, -0.0012, h / 2], rot: [Math.PI / 2, 0, 0], px: o.px || 1536, lit: true }); K.keep(K.group({ in: g, at: [w / 2, 0, h / 2] }), w, 0.03, h); return g;
  };

  /* water in a glass-walled channel, drawn at q units to the metre. x from a to b, still level at depth d.
     .wave(x => height in m) reshapes surface and front face; .skin is the front face so a lab may tint slices of it */
  A.channel = (K, o) => {
    o = Object.assign({ a: -6, b: 3.6, d: 2, w: 1, q: 0.25, n: 260 }, o); const T = K.T, { a, b, d, w, q, n } = o, g = K.group(o), X = i => a + (b - a) * i / n, ny = 6;
    const P = new Float32Array((n + 1) * (ny + 1) * 3), N = new Float32Array(P.length), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < ny; j++) { const k = i * (ny + 1) + j; I.push(k, k + ny + 1, k + 1, k + ny + 1, k + ny + 2, k + 1); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3)); G.setAttribute('normal', new T.BufferAttribute(N, 3)); G.setIndex(I);
    const top = K.mesh(G, 'plastic', { in: g, cast: false, m: { color: '#2C8DB8', roughness: 0.10, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.90, side: T.DoubleSide, envMapIntensity: 1.1 }, order: 2 }); top.frustumCulled = false;
    const F = new Float32Array((n + 1) * 3 * 3), C = new Float32Array(F.length), J = [], c0 = new T.Color('#0B3A57'), c1 = new T.Color('#1E7CA6'), c2 = new T.Color('#5FC0DE'); for (let i = 0; i <= n; i++) [c0, c1, c2].forEach((c, j) => { const k = 3 * (i * 3 + j); C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; }); for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const k = i * 3 + j; J.push(k, k + 3, k + 1, k + 3, k + 4, k + 1); }
    const H = new T.BufferGeometry(); H.setAttribute('position', new T.BufferAttribute(F, 3)); H.setAttribute('color', new T.BufferAttribute(C, 3)); H.setIndex(J);
    const fr = new T.Mesh(H, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.84, side: T.DoubleSide, toneMapped: false, depthWrite: false })); fr.renderOrder = 1; fr.frustumCulled = false; g.add(fr); g.front = fr;
    // the channel: steel frame, glass front and back, a dark bed
    const L = (b - a) * q, xm = (a + b) / 2 * q, W = w * q, D = d * q, fb = 0.45 * q; K.box([L + 0.06, W + 0.10, 0.05], 'castIron', { in: g, at: [xm, 0, -0.026], bevel: 0.006, m: { color: '#46525E' } });
    K.box([L, 0.006, D + fb], 'plastic', { in: g, at: [xm, W / 2 + 0.006, (D + fb) / 2], bevel: 0, m: { color: o.back || '#C8D8DE', roughness: 0.6 } }); K.box([L, 0.006, D + fb], 'glass', { in: g, at: [xm, -W / 2 - 0.006, (D + fb) / 2], bevel: 0, m: { opacity: 0.05 }, order: 7 });
    const posts = o.posts || 5; for (let i = 0; i <= posts; i++) { const x = (a + (b - a) * i / posts) * q; K.box([0.022, 0.028, D + fb + 0.02], 'steel', { in: g, at: [x, W / 2 + 0.024, (D + fb) / 2], bevel: 0.003 }); if (i === 0 || i === posts) K.box([0.022, 0.028, D + fb + 0.02], 'steel', { in: g, at: [x, -W / 2 - 0.024, (D + fb) / 2], bevel: 0.003 }); } [-1, 1].forEach(e => K.box([L + 0.03, 0.026, 0.026], 'steel', { in: g, at: [xm, e * (W / 2 + 0.022), D + fb + 0.012], bevel: 0.004 }));
    g.wave = f => {
      let k = 0; for (let i = 0; i <= n; i++) { const x = X(i), z = (d + f(x)) * q, e = (b - a) / n, s = (f(x + e) - f(x - e)) / (2 * e), l = Math.hypot(s, 1); for (let j = 0; j <= ny; j++, k += 3) { P[k] = x * q; P[k + 1] = (j / ny - 0.5) * W; P[k + 2] = z; N[k] = -s / l; N[k + 1] = 0; N[k + 2] = 1 / l; } const m = 9 * i; for (let j = 0; j < 3; j++) { F[m + 3 * j] = x * q; F[m + 3 * j + 1] = -W / 2 - 0.001; F[m + 3 * j + 2] = j === 0 ? 0 : j === 1 ? z * 0.62 : z; } }
      G.attributes.position.needsUpdate = G.attributes.normal.needsUpdate = H.attributes.position.needsUpdate = true; return g;
    };
    g.q = q; g.half = W / 2; g.top = D + fb; return g;
  };

  /* Salter's nodding duck: a cam 1.2 m long on a fixed shaft, beak toward the waves (−X). .nod(angle) */
  A.duck = (K, o) => {
    o = Object.assign({ q: 0.25, w: 0.94 }, o); const q = o.q, g = K.group(o), b = K.group({ in: g }), pr = [], R = 0.36;
    for (let i = 0; i <= 30; i++) { const a = -Math.PI * 0.62 + i / 30 * Math.PI * 1.16; pr.push([Math.cos(a) * R * q, Math.sin(a) * R * q]); }     // the round stern, centred on the shaft
    [[-0.42, 0.335], [-0.66, 0.26], [-0.80, 0.16], [-0.78, 0.09], [-0.62, -0.04], [-0.44, -0.20], [-0.28, -0.315]].forEach(p => pr.push([p[0] * q, p[1] * q]));
    K.extrude(pr, o.w * q, 'gloss', { in: b, at: [0, o.w * q / 2, 0], rot: [Math.PI / 2, 0, 0], bevel: 0.0025, m: { color: '#F2B705', roughness: 0.34 } });
    [-1, 1].forEach(s => { const y = s * (o.w * q / 2 + 0.003); K.cyl(0.20 * q, 0.004, 'steel', { in: b, at: [0, y + (s < 0 ? 0 : -0.002), 0], dir: [0, s, 0] }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.cyl(0.018 * q, 0.003, 'castIron', { in: b, at: [Math.cos(a) * 0.15 * q, y + s * 0.002, Math.sin(a) * 0.15 * q], dir: [0, s, 0], seg: 6 }); } });
    A.print(K, 0.36 * q, 0.13 * q, 'DUCK 1', { in: b, at: [-0.36 * q, -o.w * q / 2 - 0.0036, 0.12 * q], rot: [Math.PI / 2, 0, 0], ink: '#1A1F27', px: 256 });
    K.cyl(0.055 * q, (o.w + 0.34) * q, 'chrome', { in: g, at: [0, (o.w + 0.34) * q / 2, 0], dir: [0, -1, 0] }); K.keep(K.group({ in: g, at: [-0.15 * q, 0, 0] }), 1.1 * q, q, 0.7 * q); g.nod = a => { b.rotation.y = a; return g; }; return g;
  };

  /* a wall of n × n filament lamps, printed axes; .power(p): p lamps lit, filling a growing square from the bottom left */
  A.lampWall = (K, n, o) => {
    o = Object.assign({ s: 0.085 }, o); const g = K.group(o), s = o.s, W = n * s, L = []; K.box([W + 0.09, 0.018, W + 0.09], 'plastic', { in: g, at: [W / 2 - 0.022, 0.012, W / 2 - 0.022], bevel: 0.006, m: { color: '#1C232D', roughness: 0.6 } });
    const gl = new K.T.MeshPhysicalMaterial({ color: '#FFF3D6', transparent: true, opacity: 0.32, roughness: 0.05, clearcoat: 1 });
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const m = Math.max(i, j), ord = m * m + (j === m ? i : m + 1 + (m - 1 - j)), x = (i + 0.5) * s, z = (j + 0.5) * s, h = K.group({ in: g, at: [x, 0, z] }); K.cyl(s * 0.17, s * 0.20, 'brass', { in: h, at: [0, 0.004, 0], dir: [0, -1, 0], seg: 20 }); const mt = gl.clone(), bl = K.sphere(s * 0.30, mt, { in: h, at: [0, -s * 0.40, 0], seg: 24, cast: false }), co = K.sphere(s * 0.13, 'glow', { in: h, at: [0, -s * 0.40, 0], seg: 14, cast: false, m: { color: '#FFD27A' } }), ha = K.glow('#FFC04D', s * 1.9, { in: h, at: [0, -s * 0.52, 0], alpha: 0 }); L[ord] = { mt, co, ha, bl }; }
    for (let i = 0; i < n; i++) { A.print(K, s * 0.6, s * 0.42, String(i + 1), { in: g, at: [(i + 0.5) * s, 0.0022, -s * 0.27], rot: [Math.PI / 2, 0, 0], px: 128, k: 0.95 }); A.print(K, s * 0.6, s * 0.42, String(i + 1), { in: g, at: [-s * 0.27, 0.0022, (i + 0.5) * s], rot: [Math.PI / 2, 0, 0], px: 128, k: 0.95 }); }
    K.keep(K.group({ in: g, at: [W / 2, 0, W / 2] }), W, 0.04, W);
    g.power = p => { L.forEach((l, i) => { const u = clamp(p - i, 0, 1), on = u * u; l.co.material.color.setRGB(0.10 + 1.9 * on, 0.09 + 1.35 * on, 0.08 + 0.55 * on); l.ha.material.opacity = 0.75 * on; l.mt.opacity = 0.30 + 0.35 * on; l.mt.emissive.setRGB(0.95 * on, 0.62 * on, 0.18 * on); }); return g; }; g.size = W; return g;
  };

  /* a small coaster 1 unit long (scale it), bow toward +Y, waterline at z = 0 */
  A.ship = (K, o) => {
    const g = K.group(o), b = K.group({ in: g }), T = K.T, hull = (z0, z1, k0, k1, m) => { const ring = k => { const P = []; for (let i = 0; i <= 24; i++) { const u = i / 24, y = -0.5 + u, w = 0.085 * k * (u < 0.62 ? Math.min(1, 0.80 + u * 0.7) : Math.sqrt(Math.max(0, 1 - Math.pow((u - 0.62) / 0.385, 2.2)))); P.push([w, y * (0.94 + 0.06 * k)]); } return P; }, a = ring(k0), c = ring(k1), v = [], id = []; [[a, z0], [c, z1]].forEach(([r, z]) => { r.forEach(p => v.push(p[0], p[1], z)); r.slice().reverse().forEach(p => v.push(-p[0], p[1], z)); }); const n = a.length * 2; for (let i = 0; i < n; i++) { const j = (i + 1) % n; id.push(i, j, i + n, j, j + n, i + n); } for (let i = 1; i < n - 1; i++) { id.push(0, i + 1, i); id.push(n, n + i, n + i + 1); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.setIndex(id); const H = G.toNonIndexed(); H.computeVertexNormals(); return K.mesh(H, 'plastic', { in: b, m: Object.assign({ side: T.DoubleSide }, m) }); };
    hull(-0.055, 0.004, 0.72, 0.97, { color: '#A33A2C', roughness: 0.6 }); hull(0.004, 0.012, 0.97, 0.98, { color: '#F1F1EC' }); hull(0.012, 0.070, 0.98, 1.06, { color: '#1F4E79', roughness: 0.45 }); hull(0.070, 0.074, 1.04, 1.04, { color: '#B8875A', roughness: 0.8 });
    K.box([0.135, 0.135, 0.085], 'plastic', { in: b, at: [0, -0.355, 0.115], bevel: 0.006, m: { color: '#F3F3EE' } }); K.box([0.115, 0.095, 0.055], 'plastic', { in: b, at: [0, -0.352, 0.183], bevel: 0.006, m: { color: '#F3F3EE' } }); K.box([0.118, 0.004, 0.024], 'plastic', { in: b, at: [0, -0.303, 0.190], bevel: 0, m: { color: '#16222E', roughness: 0.15 } }); [-1, 1].forEach(q => K.box([0.004, 0.08, 0.02], 'plastic', { in: b, at: [q * 0.058, -0.352, 0.190], bevel: 0, m: { color: '#16222E', roughness: 0.15 } }));
    K.cyl(0.024, 0.085, 'gloss', { in: b, at: [0, -0.40, 0.205], m: { color: '#D8482E' } }); K.cyl(0.0245, 0.016, 'plastic', { in: b, at: [0, -0.40, 0.276], m: { color: '#14181E' } }); [-0.16, -0.02, 0.12].forEach((y, i) => K.box([0.112, 0.118, 0.03], 'plastic', { in: b, at: [0, y, 0.088], bevel: 0.004, m: { color: ['#D98E2B', '#4F8F6A', '#C9CDD2'][i] } })); K.cyl(0.005, 0.17, 'plastic', { in: b, at: [0, 0.25, 0.074], m: { color: '#EDEDE6' } }); K.rod([0, 0.25, 0.21], [0, 0.07, 0.15], 0.0035, 'plastic', { in: b, m: { color: '#EDEDE6' } });
    g.body = b; return g;
  };

  /* a navigation buoy, 1 unit tall (scale it) */
  A.buoy = (K, colour, o) => { const g = K.group(o); K.cyl(0.26, 0.24, 'gloss', { in: g, at: [0, 0, -0.10], m: { color: colour }, bevel: 0.05 }); K.cyl(0.19, 0.55, 'gloss', { in: g, at: [0, 0, 0.12], r2: 0.05, m: { color: colour } }); K.sphere(0.07, 'gloss', { in: g, at: [0, 0, 0.72], m: { color: '#FFE58A', emissive: '#FFC23D', emissiveIntensity: 0.6 } }); return g; };

  /* the open sea as a sheet whose shape is worked out on the graphics card: phase and its slope are given once at every
     corner, and only the clock changes. tau(x, y) in waves (crests at whole numbers), size w × d in stage units */
  A.sea = (K, w, d, nx, ny, tau, o) => {
    o = Object.assign({ color: '#1C6B7E' }, o); const T = K.T, G = new T.PlaneGeometry(w, d, nx, ny), P = G.attributes.position, n = P.count, ph = new Float32Array(n), gp = new Float32Array(n * 2), e = w / nx * 0.5, U = { uT: { value: 0 }, uA: { value: 0.02 } };
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i); ph[i] = tau(x, y) * TAU; gp[2 * i] = (tau(x + e, y) - tau(x - e, y)) / (2 * e) * TAU; gp[2 * i + 1] = (tau(x, y + e) - tau(x, y - e)) / (2 * e) * TAU; }
    G.setAttribute('ph', new T.BufferAttribute(ph, 1)); G.setAttribute('gp', new T.BufferAttribute(gp, 2));
    const m = new T.MeshPhysicalMaterial({ color: o.color, roughness: 0.20, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.9 });
    m.onBeforeCompile = sh => {
      sh.uniforms.uT = U.uT; sh.uniforms.uA = U.uA;
      sh.vertexShader = 'uniform float uT, uA; attribute float ph; attribute vec2 gp; varying float vH; varying vec2 vQ;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'float th = ph - uT; float a8 = uA * smoothstep(-3.14159, 3.14159, -th); vec3 objectNormal = normalize(vec3(a8 * sin(th) * gp.x, a8 * sin(th) * gp.y, 1.0));').replace('#include <begin_vertex>', 'vec3 transformed = vec3(position.xy, position.z + a8 * cos(th)); vH = uA > 0.0001 ? a8 / uA * cos(th) : 0.0; vQ = position.xy;');
      sh.fragmentShader = 'varying float vH; varying vec2 vQ;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float rp = sin(vQ.x * 71.0 + 3.0 * sin(vQ.y * 23.0)) * sin(vQ.y * 63.0 + 2.0 * sin(vQ.x * 31.0)); diffuseColor.rgb *= 0.80 + 0.34 * vH; diffuseColor.rgb += vec3(0.62, 0.70, 0.70) * smoothstep(0.72, 1.0, vH + 0.05 * rp) * 0.55;');
    };
    const s = K.mesh(G, m, Object.assign({ cast: false }, o)); s.frustumCulled = false; s.clock = (t, a) => { U.uT.value = t; U.uA.value = a; return s; }; return s;
  };

  /* a marker that floats: a cork, a pole and a pennant, h tall */
  A.marker = (K, colour, name, h, o) => { const g = K.group(o); K.sphere(h * 0.11, 'gloss', { in: g, at: [0, 0, h * 0.04], m: { color: colour }, seg: 20 }).scale.z = 0.65; K.cyl(h * 0.022, h, 'plastic', { in: g, m: { color: '#F6F2E6' }, bevel: 0 }); K.extrude([[0, h], [h * 0.62, h * 0.82], [0, h * 0.64]], h * 0.02, 'plastic', { in: g, rot: [Math.PI / 2, 0, 0], m: { color: colour, side: K.T.DoubleSide } }); [1, -1].forEach(q => A.print(K, h * 0.24, h * 0.24, name, { in: g, at: [h * 0.17, q > 0 ? -h * 0.024 : h * 0.004, h * 0.82], rot: [Math.PI / 2, q > 0 ? 0 : Math.PI, 0], px: 128, k: 0.85, ink: '#10151D' })); return g; };

  /* a plank jetty on piles, running along +Y */
  A.jetty = (K, len, w, o) => { const g = K.group(o), n = Math.round(len / 0.028); for (let i = 0; i < n; i++) K.box([w, len / n * 0.82, 0.007], 'wood', { in: g, at: [0, (i + 0.5) * len / n, 0.062], bevel: 0.001, m: { color: i % 3 ? '#D9C3A0' : '#C6AC86' } }); const k = Math.max(2, Math.round(len / 0.11)); for (let i = 0; i <= k; i++) [-1, 1].forEach(q => K.cyl(0.0065, 0.30, 'wood', { in: g, at: [q * w * 0.44, 0.006 + i * (len - 0.012) / k, -0.22], m: { color: '#8C6D4C' }, seg: 12 })); return g; };
})();
