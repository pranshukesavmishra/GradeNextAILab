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
    o = o || {}; const T = K.T, q = o.seg || 8, P = new Float32Array(n * (q + 1) * 3), N = new Float32Array(n * (q + 1) * 3), C = o.lay ? new Float32Array(n * (q + 1) * 3) : null, I = [];
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, b = a + q + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    if (C) { const c1 = new T.Color(o.c1 || '#D9B27C'), c2 = new T.Color(o.c2 || '#A97A45'); for (let i = 0; i < n; i++) for (let j = 0; j <= q; j++) { const u = ((i / o.lay + j / q) % 0.3334) * 3, c = u < 0.78 ? c1 : c2, k = 3 * (i * (q + 1) + j); C[k] = c.r; C[k + 1] = c.g; C[k + 2] = c.b; } }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(P, 3).setUsage(T.DynamicDrawUsage)); G.setAttribute('normal', new T.BufferAttribute(N, 3).setUsage(T.DynamicDrawUsage)); if (C) G.setAttribute('color', new T.BufferAttribute(C, 3)); G.setIndex(I);
    const me = K.mesh(G, m || 'rubber', Object.assign({}, o, { m: Object.assign(C ? { vertexColors: true, color: '#FFFFFF' } : {}, o.m) })); me.frustumCulled = false;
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
})();
