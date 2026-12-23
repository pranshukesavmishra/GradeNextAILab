/* ============================================================
   A3 · GRADE 7 UNIT F — GL3 apparatus and places for the hazard labs.
   window.A3_7F.<name> = (K, o) => object. The scenery (land, water, cloud, rain,
   trees) is in the second half of this file.
   Buildings, land and warnings only: no person is ever shown in danger.

     town       many buildings in a few draws; each can sway, tilt or sink
     ship       a container ship
     drum       a drum seismograph: paper on a turning cylinder, a pen, a trace
     tideGauge  a tide-gauge hut on a pier, with a staff
     bridge     a girder bridge
     board      a printed notice on a cut face (scale, exaggeration)
   ============================================================ */
(function () {
  'use strict';
  const A3 = (window.A3_7F = window.A3_7F || {}), TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const SANS = '"IBM Plex Sans",sans-serif', MONO = '"IBM Plex Mono",monospace';
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  Object.assign(A3, { hash, sm, SANS, MONO });

  /* ---------------- buildings ----------------
     Geometry in real metres, base at z = 0, front to −y. Three skins: walls (take the building's own colour),
     roof (takes a roof colour) and trim (windows, doors, frames: painted once). */
  function pieces(T) {
    const W = [], R = [], D = [], col = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, C = new T.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); return g; };
    const box = (L, x, y, z, w, d, h, c) => { L.push(col(new T.BoxGeometry(w, d, h).translate(x, y, z + h / 2), c || '#FFFFFF')); };
    const poly = (L, tri, c) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri.flat(2), 3)); g.computeVertexNormals(); L.push(col(g, c || '#FFFFFF')); };
    const quad = (a, b, c, d) => [a, b, c, a, c, d];
    const gable = (w, d, z, h, e) => { const x = w / 2 + e, y = d / 2 + e, t = 0.22, drop = -e * h / (d / 2); [0, 1].forEach(k => { const s = k ? 1 : -1, A = [-x, s * y, z + drop], B = [x, s * y, z + drop], C = [x, 0, z + h], E = [-x, 0, z + h], up = p => [p[0], p[1], p[2] + t]; const f = k ? (a, b, c, q) => quad(b, a, q, c) : quad; poly(R, f(up(A), up(B), up(C), up(E))); poly(R, f(B, A, E, C), '#9A9A9A'); poly(R, f(A, B, up(B), up(A)), '#E8E8E8'); });
      [-1, 1].forEach(s => { const X = s * w / 2, a = [X, -d / 2, z], b = [X, d / 2, z], c = [X, 0, z + h]; poly(W, s > 0 ? [a, b, c] : [b, a, c]); const Xe = s * x; [[-1, 1], [1, -1]].forEach(([q]) => { const P = [[Xe, q * y, z + drop], [Xe, 0, z + h], [Xe, 0, z + h + t], [Xe, q * y, z + drop + t]]; poly(R, (s * q > 0 ? quad(P[0], P[1], P[2], P[3]) : quad(P[1], P[0], P[3], P[2])), '#F4F4F4'); }); }); };
    const win = (x, z, w, h, face, dep) => { const on = face === 'f' || face === 'b', s = face === 'f' || face === 'l' ? -1 : 1, y = s * dep; const B = (L, u, v, a, b, off, c) => on ? box(L, u, y + s * off, v, a, 0.10, b, c) : box(L, y + s * off, u, v, 0.10, a, b, c); B(D, x, z - h / 2 - 0.10, w + 0.24, h + 0.20, 0.0, '#F3F1EA'); B(D, x, z - h / 2, w, h, 0.03, '#33475A'); B(D, x, z - h / 2, 0.06, h, 0.05, '#F3F1EA'); };
    return { W, R, D, box, poly, quad, gable, win, done: () => [W, R, D].map(L => L.length ? T.mergeGeometries(L) : null) };
  }
  const KIND = {
    /* a one-storey timber house, 11 × 8 m */
    cottage: T => { const p = pieces(T), w = 11, d = 8, h = 3; p.box(p.D, 0, 0, 0, w + .3, d + .3, .35, '#8E8A84'); p.box(p.W, 0, 0, .3, w, d, h - .3); p.gable(w, d, h, 2.5, .55); [-3.6, 3.4].forEach(x => p.win(x, 1.75, 1.7, 1.25, 'f', d / 2)); [-3, 0, 3].forEach(x => p.win(x, 1.75, 1.4, 1.1, 'b', d / 2)); [-1.6, 1.8].forEach(y => { p.win(y, 1.75, 1.2, 1.1, 'l', w / 2); p.win(y, 1.75, 1.2, 1.1, 'r', w / 2); }); p.box(p.D, 0, -d / 2 - .04, .3, 1.15, .12, 2.15, '#6B3A2C'); p.box(p.D, 0, -d / 2 - .7, 0, 2.2, 1.4, .28, '#A8A39A'); return p.done(); },
    /* two storeys, 9 × 8 m */
    house2: T => { const p = pieces(T), w = 9, d = 8, h = 5.8; p.box(p.D, 0, 0, 0, w + .3, d + .3, .35, '#8E8A84'); p.box(p.W, 0, 0, .3, w, d, h - .3); p.gable(w, d, h, 2.7, .5); [1.75, 4.45].forEach((z, k) => { [-2.9, 2.9].forEach(x => { p.win(x, z, 1.5, 1.25, 'f', d / 2); p.win(x, z, 1.3, 1.1, 'b', d / 2); }); if (k) p.win(0, z, 1.0, 1.1, 'f', d / 2); [-2, 2].forEach(y => { p.win(y, z, 1.2, 1.1, 'l', w / 2); p.win(y, z, 1.2, 1.1, 'r', w / 2); }); }); p.box(p.D, 0, -d / 2 - .04, .3, 1.15, .12, 2.2, '#2F4A5E'); p.box(p.D, 0, -d / 2 - .8, 2.7, 3, 1.6, .18, '#F3F1EA'); [-1.3, 1.3].forEach(x => p.box(p.D, x, -d / 2 - 1.45, 0, .18, .18, 2.7, '#F3F1EA')); return p.done(); },
    /* a five-storey block with a flat roof, 20 × 12 m */
    flats: T => { const p = pieces(T), w = 20, d = 12, n = 5, h = n * 3.1; p.box(p.D, 0, 0, 0, w + .3, d + .3, .4, '#7E7C78'); p.box(p.W, 0, 0, .3, w, d, h); p.box(p.R, 0, 0, h + .3, w - .5, d - .5, .15, '#8A8A8A'); [[0, -1, 1], [0, 1, 1], [-1, 0, 0], [1, 0, 0]].forEach(q => p.box(p.W, q[0] * (w / 2 - .12), q[1] * (d / 2 - .12), h + .3, q[2] ? w : .24, q[2] ? .24 : d, .8)); for (let k = 0; k < n; k++) { const z = 1.9 + k * 3.1; for (let i = 0; i < 6; i++) { const x = -8 + i * 3.2; if (k || i !== 2) p.win(x, z, 1.7, 1.4, 'f', d / 2); p.win(x, z, 1.7, 1.4, 'b', d / 2); } [-3.6, 0, 3.6].forEach(y => { p.win(y, z, 1.5, 1.4, 'l', w / 2); p.win(y, z, 1.5, 1.4, 'r', w / 2); }); if (k) p.box(p.D, 0, -d / 2 - .02, k * 3.1 + .2, w + .1, .16, .16, '#D8D2C4'); } p.box(p.D, -1.6, -d / 2 - .04, .3, 2, .14, 2.4, '#25323E'); p.box(p.D, 5, 1, h + .4, 3, 2.4, 1.6, '#B4B8BA'); return p.done(); },
    /* a twelve-storey office tower, 18 × 16 m */
    tower: T => { const p = pieces(T), w = 18, d = 16, n = 12, h = n * 3.6; p.box(p.D, 0, 0, 0, w + .6, d + .6, .4, '#7E7C78'); p.box(p.W, 0, 0, .3, w, d, h); for (let k = 0; k < n; k++) { const z = .3 + k * 3.6 + .9; [-1, 1].forEach(s => { p.box(p.D, 0, s * (d / 2 + .02), z, w - 1.0, .10, 2.2, '#3B5568'); p.box(p.D, s * (w / 2 + .02), 0, z, .10, d - 1.0, 2.2, '#3B5568'); }); } for (let i = 0; i <= 6; i++) { const x = -w / 2 + .5 + i * (w - 1) / 6; [-1, 1].forEach(s => p.box(p.W, x, s * (d / 2 + .10), .3, .34, .26, h)); } for (let i = 0; i <= 5; i++) { const y = -d / 2 + .5 + i * (d - 1) / 5; [-1, 1].forEach(s => p.box(p.W, s * (w / 2 + .10), y, .3, .26, .34, h)); } p.box(p.W, 0, 0, h + .3, w + .5, d + .5, .9); p.box(p.R, 0, 0, h + 1.2, w - 1, d - 1, .1, '#8A8A8A'); p.box(p.D, 2, 2, h + 1.2, 6, 5, 2.4, '#A9AFB3'); return p.done(); },
    /* a school hall: long, two storeys, 34 × 14 m */
    school: T => { const p = pieces(T), w = 34, d = 14, h = 7; p.box(p.D, 0, 0, 0, w + .4, d + .4, .4, '#7E7C78'); p.box(p.W, 0, 0, .3, w, d, h); p.box(p.R, 0, 0, h + .3, w + 1, d + 1, .35); [2, 5.3].forEach((z, k) => { for (let i = 0; i < 9; i++) { const x = -14 + i * 3.5; if (!k && i === 4) continue; p.win(x, z, 2.5, 1.7, 'f', d / 2); p.win(x, z, 2.5, 1.7, 'b', d / 2); } [-4, 0, 4].forEach(y => { p.win(y, z, 2.2, 1.7, 'l', w / 2); p.win(y, z, 2.2, 1.7, 'r', w / 2); }); }); p.box(p.D, 0, -d / 2 - .05, .3, 3.2, .16, 2.7, '#2B5A7A'); p.box(p.D, 0, -d / 2 - 1.3, 3.1, 5, 2.6, .25, '#F3F1EA'); [-2.2, 2.2].forEach(x => p.box(p.D, x, -d / 2 - 2.4, 0, .25, .25, 3.1, '#F3F1EA')); return p.done(); },
    /* a warehouse or barn, 24 × 14 m */
    shed: T => { const p = pieces(T), w = 24, d = 14, h = 5; p.box(p.W, 0, 0, 0, w, d, h); p.gable(w, d, h, 2.6, .3); for (let i = 0; i < 24; i++) p.box(p.W, -w / 2 + .5 + i, -d / 2 - .03, 0, .12, .08, h); [-6, 4].forEach(x => p.box(p.D, x, -d / 2 - .05, 0, 4.2, .16, 3.9, '#5C6871')); return p.done(); }
  };
  const SIZE = { cottage: [11, 8, 5.6], house2: [9, 8, 8.6], flats: [20, 12, 16.6], tower: [18, 16, 46], school: [34, 14, 7.8], shed: [24, 14, 7.7] };
  const STACK = { cottage: [3.2, 1.2, 3.6, 2.6], house2: [-2.6, 1.4, 6.5, 2.7], flats: [-6.4, 1.5, 15.8, 2.4] };      // chimney: x, y, foot, height
  A3.SIZE = SIZE;
  const WALLS = ['#E8E1D0', '#D9C7A6', '#C9D4D2', '#E3D2C4', '#B9C7CE', '#EDE7DC', '#D8B99A', '#C4CDB8'], ROOFS = ['#8E4A34', '#6D5B50', '#5A6068', '#A2603F', '#54504C'];
  A3.WALLS = WALLS; A3.ROOFS = ROOFS;
  /* list: [{ kind, at: [x, y, z], s (scene units per metre), turn, wall, roof }]. Each building keeps its own pose:
     .pose(i, { lean: [dx, dy] top displacement as a share of height, sink, dx, dy, roll, hide }) then .done() */
  A3.town = (K, list, o) => {
    const T = K.T, g = K.group(o), kinds = [...new Set(list.map(b => b.kind))], S = {}, idx = [], M = new T.Matrix4(), Sh = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler(), Sc = new T.Vector3();
    kinds.forEach(k => { const n = list.filter(b => b.kind === k).length, [w, r, d] = KIND[k](T), mk = (geo, m) => { if (!geo) return null; const s = K.swarm(n, geo, 'matt', { in: g, m: Object.assign({ color: '#FFFFFF', vertexColors: true, roughness: .85, envMapIntensity: .7 }, m) }); s.instanceMatrix.count = n; return s; }; S[k] = { n: 0, skins: [mk(w), mk(r, { roughness: .9 }), mk(d, { roughness: .35 })] }; });
    list.forEach((b, i) => { const q = S[b.kind]; idx[i] = q.n++; if (q.skins[0]) q.skins[0].tint(idx[i], b.wall || WALLS[Math.floor(hash(i, 3, 1) * WALLS.length)]); if (q.skins[1]) q.skins[1].tint(idx[i], b.roof || (b.kind === 'flats' || b.kind === 'tower' ? '#8D9094' : ROOFS[Math.floor(hash(i, 5, 2) * ROOFS.length)])); if (q.skins[2]) q.skins[2].tint(idx[i], '#FFFFFF'); });
    g.list = list; g.pose = (i, p) => { p = p || {}; const b = list[i], q = S[b.kind], s = p.hide ? 0 : b.s; P.set(b.at[0] + (p.dx || 0), b.at[1] + (p.dy || 0), b.at[2] - (p.sink || 0)); E.set(p.pitch || 0, p.roll || 0, b.turn || 0, 'ZXY'); Q.setFromEuler(E); Sc.set(s, s, s); M.compose(P, Q, Sc);
      if (p.lean) { Sh.set(1, 0, p.lean[0], 0, 0, 1, p.lean[1], 0, 0, 0, 1, 0, 0, 0, 0, 1); const t = new T.Matrix4().makeTranslation(-P.x, -P.y, -P.z), u = new T.Matrix4().makeTranslation(P.x, P.y, P.z); M.premultiply(t).premultiply(Sh).premultiply(u); } q.skins.forEach(k => { if (k) k.setMatrixAt(idx[i], M); }); b._m = [p.dx || 0, p.dy || 0, -(p.sink || 0), p.lean ? p.lean[0] : 0, 0]; return g; };
    g.done = () => { kinds.forEach(k => S[k].skins.forEach(q => { if (q) q.instanceMatrix.needsUpdate = true; })); return g; };
    g.wall = (i, c) => { const b = list[i]; S[b.kind].skins[0].tint(idx[i], c); }; g.roof = (i, c) => { const b = list[i]; if (S[b.kind].skins[1]) S[b.kind].skins[1].tint(idx[i], c); }; g.trim = (i, c) => { const b = list[i]; S[b.kind].skins[2].tint(idx[i], c); };
    const cb = new T.BoxGeometry(.95, .95, 1), CH = K.swarm(list.length * 5, cb, 'matt', { in: g, m: { color: '#FFFFFF', roughness: .95 } }), v3 = new T.Vector3(), e3 = new T.Euler(), q3 = new T.Quaternion(); let nc = 0;
    /* chimneys: fall 0 = standing … 1 = its bricks lie beside the house */
    g.stacks = f => { nc = 0; list.forEach((b, i) => { const c = STACK[b.kind]; if (!c) return; const u = clamp(f(i), 0, 1), s = b.s; for (let k = 0; k < 5; k++) { const h = c[3] / 5, side = c[0] > 0 ? 1 : -1, z0 = c[2] + (k + .5) * h, w = SIZE[b.kind][0] / 2 + 1 + hash(i, k, 6) * 2.4, fall = clamp(u * 1.6 - (4 - k) * .12, 0, 1), y = c[1] - fall * 3 * hash(i, k, 7), x = lerp(c[0], side * w, fall), z = lerp(z0, .45, fall * fall) + Math.sin(fall * Math.PI) * .6; v3.set(x * s, y * s, z * s); e3.set(fall * 2.2 * hash(i, k, 8), fall * 2.8, fall * hash(i, k, 9)); q3.setFromEuler(new T.Euler(0, 0, b.turn || 0)); v3.applyQuaternion(q3); const m = b._m || [0, 0, 0, 0, 0]; CH.at(nc, b.at[0] + v3.x + m[0] + m[3] * v3.z * (1 - fall), b.at[1] + v3.y + m[1], b.at[2] + v3.z + m[2], [s, s, h * s], q3.multiply(new T.Quaternion().setFromEuler(e3))); CH.tint(nc++, k === 4 ? '#8E867C' : '#A5614C'); } }); CH.done(nc); return g; };
    list.forEach((b, i) => g.pose(i)); g.stacks(() => 0); return g.done();
  };

  /* is the lab waiting for the student's guess (or a guided step's answer)? Then no instrument may tell */
  A3.asking = S => { const R = window.__R; return !!(R && R.S === S && ((R.ask && R.ask.P && R.ask.state === 'ask') || R.wtHeld)); };
  A3.testing = S => { const R = window.__R; return !!(R && R.S === S && R.ask && R.ask.P && R.ask.state === 'run'); };

  /* a shake recorder: walnut case, sloping face, a strip of paper with a pen, and a round brass dial of the
     shaking scale (I to X). .trace(key, samples, scale, head, colour) draws the strip; .needle(I…X as 1…10) */
  A3.recorder = (K, o) => {
    const g = K.group(o), w = o.w || .95, h = w * .36, d = w * .30, a = .62, f = K.group({ in: g, at: [0, h * .06, h * .68] }); f.rotation.x = -a;
    K.box([w, d, h * .32], 'wood', { in: g, at: [0, d * .16, h * .16], m: { color: '#B98A5E' }, bevel: h * .03 });
    K.box([w, h * .10, h * .92], 'wood', { in: f, at: [0, h * .05, 0], m: { color: '#B98A5E' }, bevel: h * .03 }); K.box([w * .965, h * .02, h * .85], 'plastic', { in: f, at: [0, -h * .004, 0], m: { color: '#20272F', roughness: .6 }, bevel: h * .01 });
    const pw = w * .60, ph = h * .72, px = -w * .165, pz = 0, s = K.screen(pw, ph, { in: f, at: [px, -h * .016, pz], rot: [Math.PI / 2, 0, 0], px: 1024, lit: false, rough: .9 });
    [-1, 1].forEach(q => K.cyl(h * .022, ph * 1.06, 'chrome', { in: f, at: [px + q * (pw / 2 + h * .02), -h * .022, pz - ph * .53] }));
    const t = K.screen(w * .94, h * .22, { in: g, at: [0, d * -.34 - h * .003, h * .15], rot: [Math.PI / 2, 0, 0], px: 1400, clear: true, lit: false }); t.paint('t', (x, W, H) => { x.fillStyle = '#F3E7C6'; x.textBaseline = 'middle'; x.textAlign = 'center'; let fs = H * .92; do { x.font = '700 ' + fs + 'px ' + SANS; fs *= .96; } while (x.measureText(o.title).width > W * .98); x.fillText(o.title, W / 2, H * .54); });
    const R = h * .355, dx = w * .325, dz = 0, dial = K.screen(R * 2, R * 2, { in: f, at: [dx, -h * .020, dz], rot: [Math.PI / 2, 0, 0], px: 512, clear: true, lit: false, rough: .6 }); K.lathe([[R * .985, 0], [R * 1.09, 0], [R * 1.09, h * .03], [R * 1.04, h * .045], [R * .985, h * .03]], 'brass', { in: f, at: [dx, -h * .012, dz], dir: [0, -1, 0] });
    const ang = v => (-1.0 + 2.0 * clamp((v - 1) / 9, 0, 1)) * 2.2, RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'], CC = ['#E8EEF0', '#D7E6EE', '#BFE0EC', '#9ADCD2', '#9FD98A', '#F0E06A', '#F2BE4A', '#EE8C3A', '#DE5530', '#B8322A'];
    dial.paint('d', (x, W, H) => { x.translate(W / 2, H / 2); x.fillStyle = '#FBF7EA'; x.beginPath(); x.arc(0, 0, W * .5, 0, TAU); x.fill(); for (let i = 0; i < 10; i++) { const a0 = ang(i + 1) - .245, a1 = a0 + .49; x.beginPath(); x.arc(0, 0, W * .465, a0 - Math.PI / 2, a1 - Math.PI / 2); x.arc(0, 0, W * .335, a1 - Math.PI / 2, a0 - Math.PI / 2, true); x.closePath(); x.fillStyle = CC[i]; x.fill(); x.strokeStyle = '#4A4438'; x.lineWidth = 2; x.stroke(); const m = ang(i + 1) - Math.PI / 2; x.fillStyle = '#1B2028'; x.font = '700 ' + W * .066 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(RN[i], Math.cos(m) * W * .40, Math.sin(m) * W * .40); } x.fillStyle = '#3A3428'; x.font = '600 ' + W * .064 + 'px ' + SANS; }); const wd = K.screen(R * 1.36, R * .36, { in: f, at: [dx, -h * .0215, dz - R * .60], rot: [Math.PI / 2, 0, 0], px: 384, clear: true, lit: false }); g.word = t => wd.paint(t, (x, W, H) => { x.fillStyle = '#2A2418'; let fs = H * .74; do { x.font = '700 ' + fs + 'px ' + SANS; fs *= .95; } while (x.measureText(t).width > W * .96); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * .5); }); g.word('');
    const nd = K.group({ in: f, at: [dx, -h * .034, dz] }); K.extrude([[-R * .035, -R * .16], [R * .035, -R * .16], [R * .012, R * .78], [-R * .012, R * .78]], h * .006, 'gloss', { in: nd, rot: [Math.PI / 2, 0, 0], m: { color: '#B3261E' }, cast: false }); K.cyl(R * .09, h * .016, 'brass', { in: nd, at: [0, 0, 0], dir: [0, -1, 0] });
    const pen = K.group({ in: f }); K.rod([0, -h * .045, pz + ph * .56], [0, -h * .03, 0], h * .008, 'chrome', { in: pen }); K.sphere(h * .016, 'gloss', { in: pen, at: [0, -h * .028, 0], m: { color: '#C8323C' } });
    g.needle = v => { nd.rotation.y = ang(v == null ? 1 : v); nd.rotation.order = 'YXZ'; }; g.needle(1);
    /* D: samples of speed (cm/s) at fixed spacing; full: the value that reaches the edge; n: how many are written; N: how many the strip holds */
    g.trace = (key, D, full, n, N, col, ticks, note, over) => { const u = clamp(n / N, 0, 1), v = n > 0 && D ? D[Math.min(D.length - 1, n)] || 0 : 0; pen.position.set(px + (u - .5) * pw * .96, 0, pz + clamp(v / full, -1, 1) * ph * .46); s.paint(key, (x, W, H) => { x.fillStyle = '#FBF6E6'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(190,120,90,.28)'; x.lineWidth = 1.5; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(0, i * H / 8); x.lineTo(W, i * H / 8); x.stroke(); } ticks.forEach(q => { const X = W * (.02 + .96 * q[0]); x.beginPath(); x.moveTo(X, 0); x.lineTo(X, H); x.stroke(); x.fillStyle = '#8A5A44'; x.font = '700 ' + H * .115 + 'px ' + SANS; x.textAlign = q[0] > .95 ? 'right' : 'left'; x.fillText(q[1], X + (q[0] > .95 ? -6 : 6), H * .965); });
      if (note) { x.fillStyle = '#8A5A44'; x.textAlign = 'left'; x.font = '700 ' + H * .115 + 'px ' + SANS; x.fillText(note, 8, H * .115); } if (!D) { x.fillStyle = 'rgba(80,60,40,.35)'; x.font = '700 ' + H * .6 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', W / 2, H * .5); return; }
      const st = Math.max(1, Math.floor(N / 900)), ln = (Q, c, w2) => { x.strokeStyle = c; x.lineWidth = w2; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i <= n; i += st) { const X = W * (.02 + .96 * i / N), Y = H / 2 - clamp((Q[i] || 0) / full, -1, 1) * H * .46; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }; ln(D, col, 3.4); if (over) ln(over[0], over[1], 3.4); }); };
    K.contact(w * .55, { in: g }); K.keep(f, w, h * .2, h * .95); g.size = [w, d, h]; return g;
  };

  /* a tall glass gauge on a brass foot: coloured water stands at the reading. .set(value) with lo … hi in metres; zero is marked */
  A3.glassGauge = (K, o) => {
    const g = K.group(o), h = o.h || .5, r = h * .062, lo = o.lo, hi = o.hi; K.lathe([[0, 0], [r * 2.6, 0], [r * 2.6, h * .02], [r * 1.5, h * .045], [r * 1.25, h * .07], [0, h * .07]], 'brass', { in: g }); K.cyl(r, h, 'glass', { in: g, at: [0, 0, h * .07], order: 5, m: { opacity: .16 } }); K.lathe([[0, 0], [r * 1.2, 0], [r * 1.2, h * .02], [0, h * .035]], 'brass', { in: g, at: [0, 0, h * 1.07] });
    const w = K.cyl(r * .80, 1, 'gloss', { in: g, at: [0, 0, h * .072], bevel: 0, m: { color: o.colour || '#2B86C4', roughness: .2 } }), pk = K.cyl(r * 1.16, h * .012, 'gloss', { in: g, at: [0, 0, h * .07], bevel: 0, m: { color: '#E0452E' } });
    const pw = h * .30, s = K.screen(pw, h, { in: g, at: [r + pw * .52, 0, h * .57], rot: [Math.PI / 2, 0, 0], px: 256, lit: false, side: K.T.DoubleSide }); s.paint('s', (x, W, H) => { x.fillStyle = '#FAF7EE'; x.fillRect(0, 0, W, H); const st = o.step || 2, big = o.big || st * 2; for (let v = Math.ceil(lo / st) * st; v <= hi + 1e-9; v += st) { const y = H * (1 - (v - lo) / (hi - lo)), b = Math.abs(v % big) < 1e-6; x.fillStyle = v === 0 ? '#1F5E94' : '#20262E'; x.fillRect(0, y - (b ? 3 : 1.5), W * (b ? .30 : .18), b ? 6 : 3); if (b && y > W * .1 && y < H - W * .1) { x.font = '700 ' + W * .30 + 'px ' + SANS; x.textAlign = 'left'; x.textBaseline = 'middle'; x.fillText((v > 0 && lo < 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v), W * .36, y); } } });
    const t = K.screen(h * .74, h * .155, { in: g, at: [h * .12, -r * 3.0, h * .075], rot: [Math.PI / 2 - .35, 0, 0], px: 512, lit: false }); t.paint('t', (x, W, H) => { x.fillStyle = '#20262E'; x.fillRect(0, 0, W, H); x.fillStyle = '#F3E7C6'; let fs = H * .72; do { x.font = '700 ' + fs + 'px ' + SANS; fs *= .96; } while (x.measureText(o.title).width > W * .94); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.title, W / 2, H * .54); });
    g.set = (v, peak) => { w.scale.z = Math.max(1e-4, h * clamp((v - lo) / (hi - lo), 0, 1)); pk.visible = peak != null; if (peak != null) pk.position.z = h * .07 + h * clamp((peak - lo) / (hi - lo), 0, 1); }; g.zAt = v => h * .07 + h * clamp((v - lo) / (hi - lo), 0, 1); g.set(0); K.keep(g, h * .7, r * 5, h * 1.2); return g;
  };

  /* what a block of country stands on: a dark plinth on a wooden table, room in front for the instruments */
  A3.plinth = (K, W, D, base, tab, o) => { o = o || {}; K.box([W + .16, D + .14, .06], 'wood', { at: [0, D / 2, base - .032], m: { color: '#5E432E' }, bevel: .015 }); K.box([W - .1, D - .2, base - tab - .06], 'plastic', { at: [0, D / 2 + .05, (tab + base - .06) / 2], m: { color: '#2B323B', roughness: .7 }, bevel: .01 }); K.box([W + .9, D + .95, .08], 'wood', { at: [0, D / 2 - .275 - .2, tab - .04], m: { color: '#8A6242' }, bevel: .02 }); };
  /* a brass porthole on a foot with a live round picture. .paint(key, fn(x, W, H)): the picture is clipped to the circle */
  A3.porthole = (K, o) => {
    const g = K.group(o), r = o.r || .3, z = r * 1.22, T = K.T; K.lathe([[r * .99, -r * .05], [r * 1.17, -r * .05], [r * 1.17, r * .05], [r * 1.10, r * .10], [r * .99, r * .06]], 'brass', { in: g, at: [0, 0, z], dir: [0, -1, 0] }); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * TAU; K.cyl(r * .035, r * .05, 'brass', { in: g, at: [Math.cos(a) * r * 1.09, -r * .075, z + Math.sin(a) * r * 1.09], dir: [0, -1, 0], seg: 6 }); }
    K.box([r * 1.1, r * .5, r * .09], 'wood', { in: g, at: [0, 0, r * .045], m: { color: '#5E432E' } }); K.box([r * .16, r * .10, r * .3], 'brass', { in: g, at: [0, r * .06, r * .16] }); const s = K.screen(r * 2, r * 2, { in: g, at: [0, -r * .02, z], rot: [Math.PI / 2, 0, 0], px: 640, clear: true, lit: false, rough: .35 });
    if (o.title) { const t = K.screen(r * 1.9, r * .20, { in: g, at: [0, -r * .29, r * .13], rot: [Math.PI / 2 - .35, 0, 0], px: 900, lit: false }); t.paint('t', (x, W, H) => { x.fillStyle = '#20262E'; x.fillRect(0, 0, W, H); x.fillStyle = '#F3E7C6'; let fs = H * .74; do { x.font = '700 ' + fs + 'px ' + SANS; fs *= .96; } while (x.measureText(o.title).width > W * .95); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.title, W / 2, H * .54); }); }
    g.paint = (k, fn) => s.paint(k, (x, W, H) => { x.save(); x.beginPath(); x.arc(W / 2, H / 2, W / 2 - 1, 0, TAU); x.clip(); fn(x, W, H); x.restore(); }); K.keep(g, r * 2.4, r * .5, r * 2.5); g.r = r; return g;
  };
  /* a lighthouse on its rock */
  A3.lighthouse = (K, o) => { const g = K.group(o), h = o.h || .2; K.blob(h * .36, (x, y, z) => (z < 0 ? .6 : 1) * (.72 + .22 * Math.sin(5 * x + 3 * y) + .14 * Math.cos(7 * y - 4 * z)), 'stone', { in: g, at: [0, 0, 0] }).scale.z = .55; K.box([h * .34, h * .22, h * .16], 'plaster', { in: g, at: [-h * .06, 0, h * .24], m: { color: '#F4F1E8', map: null } }); K.extrude([[-h * .13, 0], [h * .13, 0], [0, h * .10]], h * .36, 'matt', { in: g, at: [-h * .24, 0, h * .32], m: { color: '#A33A2C' } }).rotation.set(Math.PI / 2, Math.PI / 2, 0); K.lathe([[h * .085, 0], [h * .060, h * .62], [h * .085, h * .64], [h * .085, h * .66], [h * .05, h * .66]], 'plaster', { in: g, at: [h * .08, 0, h * .18], m: { color: '#FBFAF4', map: null } }); K.cyl(h * .045, h * .10, 'glow', { in: g, at: [h * .08, 0, h * .84], m: { color: '#FFF0B8' }, cast: false }); K.lathe([[h * .065, 0], [h * .03, h * .05], [0, h * .08]], 'gloss', { in: g, at: [h * .08, 0, h * .94], m: { color: '#A33A2C' } }); return g; };

  /* five square posts in one tray, each rising to 0, 1, 2 or 3. names: [[label, colour]]. .set(i, level 0…3) */
  A3.posts = (K, names, o) => {
    const g = K.group(o), n = names.length; g.rotation.x = -(o.tilt || 0); const w = o.w || 2.4, h = o.h || .42, st = w / n, P = []; K.box([w + .06, .24, .08], 'wood', { in: g, at: [0, 0, .036], m: { color: '#5E432E' }, bevel: .012 });
    const bk = K.group({ in: g, at: [0, .105, .07] }); K.box([w + .02, .018, h + .05], 'plastic', { in: bk, at: [0, .01, (h + .05) / 2], m: { color: '#F1EFE6', roughness: .8 }, bevel: .004 }); const s = K.screen(w, h + .04, { in: bk, at: [0, -.0005, (h + .04) / 2], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false }); s.paint('s', (x, W, H) => { x.fillStyle = '#FBF7EA'; x.fillRect(0, 0, W, H); const u = H * h / (h + .04) / 3; ['', 'low', 'medium', 'high'].forEach((t, i) => { const y = H - u * i; x.fillStyle = 'rgba(70,60,45,.45)'; if (i) x.fillRect(0, y - 2, W, 4); x.font = '600 ' + u * .42 + 'px ' + SANS; x.fillStyle = '#4A4032'; x.textBaseline = 'top'; x.textAlign = 'left'; if (i) for (let k = 0; k < n; k++) x.fillText(t, W * k / n + W * .008, y + 6, W / n * .46); }); });
    names.forEach((q, i) => { const X = -w / 2 + st * (i + .62); K.box([st * .36, .13, .012], 'brass', { in: g, at: [X, -.01, .074] }); const b = K.box([st * .28, .10, 1], 'gloss', { in: g, at: [X, -.01, .07], bevel: 0, m: { color: q[1], roughness: .35 } }); b.geometry.translate(0, 0, .5); b.scale.z = .004; const t = K.screen(st * .94, .078, { in: g, at: [-w / 2 + st * (i + .5), -.1215, .038], rot: [Math.PI / 2, 0, 0], px: 640, lit: false, clear: true }); t.paint('t', (x, W, H) => { x.fillStyle = '#F6EBCB'; let fs = H * .84; do { x.font = '700 ' + fs + 'px ' + SANS; fs *= .96; } while (x.measureText(q[0]).width > W * .96); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q[0], W / 2, H * .54); }); P.push(b); });
    g.set = (i, v) => { P[i].scale.z = Math.max(.004, h * clamp(v, 0, 3) / 3); }; K.keep(g, w, .24, h * 2); return g;
  };
  /* a map pin: brass needle, coloured head */
  A3.pin = (K, o) => { const g = K.group(o), h = o.h || .3; K.lathe([[0, 0], [h * .018, h * .06], [h * .018, h * .75], [0, h * .75]], 'brass', { in: g }); K.sphere(h * .13, 'gloss', { in: g, at: [0, 0, h * .84], m: { color: o.colour || '#D2202C' } }); K.contact(h * .16, { in: g }); return g; };

  /* a twin-engined airliner, nose to +x; L = its length */
  A3.airliner = (K, o) => { const g = K.group(o), L = o.L || .2, w = { color: '#F4F6F8', roughness: .35 }; K.lathe([[0, 0], [L * .030, L * .03], [L * .052, L * .10], [L * .055, L * .20], [L * .055, L * .72], [L * .036, L * .88], [L * .012, L * .99], [0, L]], 'gloss', { in: g, at: [L * .5, 0, 0], dir: [-1, 0, 0], m: w }); [-1, 1].forEach(q => { K.extrude([[L * .10, 0], [-L * .10, 0], [-L * .20, q * L * .50], [-L * .13, q * L * .50]], L * .008, 'gloss', { in: g, at: [L * .02, 0, -L * .02], m: Object.assign({ side: K.T.DoubleSide }, w) }); K.extrude([[L * .04, 0], [-L * .05, 0], [-L * .09, q * L * .18], [-L * .05, q * L * .18]], L * .006, 'gloss', { in: g, at: [-L * .42, 0, L * .015], m: Object.assign({ side: K.T.DoubleSide }, w) }); K.lathe([[0, 0], [L * .024, L * .004], [L * .026, L * .05], [L * .018, L * .10], [0, L * .10]], 'gloss', { in: g, at: [L * .075, q * L * .16, -L * .045], dir: [-1, 0, 0], m: { color: '#2F6FB8' } }); }); K.extrude([[L * .06, 0], [-L * .05, 0], [-L * .11, L * .15], [-L * .06, L * .15]], L * .008, 'gloss', { in: g, at: [-L * .41, L * .004, L * .03], rot: [Math.PI / 2, 0, 0], m: { color: '#2F6FB8', side: K.T.DoubleSide } }); return g; };
  /* a printed notice fixed to a cut face, so the scale is on the picture itself. lines: 1–3 strings */
  A3.board = (K, w, h, lines, o) => { const g = K.group(o); K.box([w, h * .03, h], 'plastic', { in: g, m: { color: '#F1EFE6', roughness: .8 }, bevel: h * .012, cast: false }); const s = K.screen(w * .985, h * .94, { in: g, at: [0, -h * .0165, 0], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true }); g.say = L => s.paint(L.join('|'), (x, W, H) => { x.fillStyle = '#17212E'; x.textAlign = 'center'; x.textBaseline = 'middle'; L.forEach((t, i) => { x.font = '700 ' + H / L.length * .74 + 'px ' + SANS; x.fillText(t, W / 2, H * (i + .54) / L.length, W * .97); }); }); g.say(lines); g.size = [w, h]; return g; };

  /* a container ship, bow to +x; L = its length in scene units */
  A3.ship = (K, o) => {
    const T = K.T, g = K.group(o), L = o.L || .3, B = L * .145, D = L * .085, hull = [], n = 26, m = 9, V = [], I = [];
    const half = u => u < .10 ? lerp(.62, 1, sm(0, .10, u)) : u > .78 ? Math.sqrt(Math.max(0, 1 - Math.pow((u - .78) / .22, 2.1))) : 1;
    for (let i = 0; i <= n; i++) { const u = i / n; for (let j = 0; j <= m; j++) { const a = j / m, k = half(Math.min(1, u - (1 - a) * .035 * (u > .8 ? 1 : 0))), full = Math.pow(a, .22); V.push((u - .5) * L + (u > .8 ? (a - .5) * L * .03 * (u - .8) * 5 : 0), -B / 2 * k * full, (a - .42) * D + (u > .85 ? (u - .85) * D * 1.6 * a : 0)); } }
    const q = V.length / 3; for (let i = 0; i < q; i++) V.push(V[i * 3], -V[i * 3 + 1], V[i * 3 + 2]); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; I.push(a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2, a + q, a + 1 + q, a + m + 1 + q, a + 1 + q, a + m + 2 + q, a + m + 1 + q); } for (let i = 0; i < n; i++) { const a = i * (m + 1) + m, b = a + m + 1; I.push(a, b, a + q, b, b + q, a + q); } for (let j = 0; j < m; j++) I.push(j, j + 1, j + q, j + 1, j + 1 + q, j + q);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(V, 3)); const C = []; for (let i = 0; i < V.length / 3; i++) { const z = V[i * 3 + 2], c = new T.Color(z < -.02 * D ? '#8E2F26' : z < .02 * D ? '#EDEBE4' : o.colour || '#1F3F63'); C.push(c.r, c.g, c.b); } geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.setIndex(I); geo.computeVertexNormals(); K.mesh(geo, 'gloss', { in: g, m: { color: '#FFFFFF', vertexColors: true, roughness: .45, side: T.DoubleSide } });
    const z0 = D * .60; K.box([L * .055, B * .92, D * 1.75], 'plastic', { in: g, at: [-L * .32, 0, z0 + D * .85], m: { color: '#F2F0EA' }, bevel: L * .002 }); K.box([L * .060, B * 1.04, D * .20], 'plastic', { in: g, at: [-L * .32, 0, z0 + D * 1.75], m: { color: '#F2F0EA' }, bevel: L * .002 }); K.box([L * .0565, B * .96, D * .14], 'gloss', { in: g, at: [-L * .319, 0, z0 + D * 1.46], m: { color: '#1D2C3A' }, bevel: 0 }); K.box([L * .03, B * .34, D * 1.1], 'plastic', { in: g, at: [-L * .39, 0, z0 + D * .6], m: { color: '#C8622E' }, bevel: L * .003 }); K.cyl(L * .0025, D * .9, 'steel', { in: g, at: [-L * .32, 0, z0 + D * 1.85] });
    const cols = ['#B5462F', '#2F6F9E', '#3E8A5C', '#C9A23E', '#8C8F93', '#D9D6CE', '#7A3F6B'], list = []; for (let i = 0; i < 15; i++) { const x = -L * .275 + i * L * .0445, u = x / L + .5, k = Math.min(1, half(Math.min(1, u + .03))), wide = Math.max(2, Math.round(6 * k)); for (let j = 0; j < wide; j++) { const hh = 2 + Math.floor(hash(i, j, 9) * 2.4); for (let l = 0; l < hh; l++) list.push([x + (i > 3 ? 0 : 0), (j - (wide - 1) / 2) * B * .157, z0 + (l + .5) * D * .28, cols[Math.floor(hash(i * 7 + l, j, 4) * cols.length)]]); } }
    const sw = K.swarm(list.length, new T.BoxGeometry(L * .041, B * .148, D * .265), 'matt', { in: g, m: { color: '#FFFFFF', roughness: .6 } }); list.forEach((b, i) => { sw.at(i, b[0], b[1], b[2]); sw.tint(i, b[3]); }); sw.done(); return g;
  };

  /* a drum seismograph: the paper turns with the cylinder, the pen writes. .trace(key, samples 0…n of −1…1, head 0…1, colour) */
  A3.drum = (K, o) => {
    const g = K.group(o), w = o.w || .30, r = o.r || .062, z = r + .045; K.box([w + .11, .20, .024], 'wood', { in: g, at: [0, 0, .012], bevel: .005, m: { color: '#A8744A' } }); [-1, 1].forEach(s => K.box([.012, .055, z + .012], 'brass', { in: g, at: [s * (w / 2 + .018), 0, .024 + z / 2 - .006], bevel: .003 }));
    const T = K.T, c = document.createElement('canvas'); c.width = 1024; c.height = 512; const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; tx.wrapT = T.RepeatWrapping; K.sc.trash.push(tx);
    const cy = K.mesh(new T.CylinderGeometry(r, r, w, 64, 1, true).rotateZ(Math.PI / 2), 'paper', { in: g, at: [0, 0, z + .024], m: { color: '#FFFFFF', map: tx } }); [-1, 1].forEach(s => K.cyl(r * 1.05, .006, 'brass', { in: g, at: [s * (w / 2) - (s < 0 ? .006 : 0), 0, z + .024], dir: [1, 0, 0] })); K.cyl(.006, w + .09, 'chrome', { in: g, at: [-w / 2 - .045, 0, z + .024], dir: [1, 0, 0] }); K.cyl(.02, .03, 'brass', { in: g, at: [w / 2 + .03, 0, z + .024], dir: [1, 0, 0] });
    const arm = K.group({ in: g, at: [0, -r - .055, .024] }); K.box([.026, .026, .05], 'castIron', { in: arm, at: [0, 0, .025], bevel: .003 }); const pen = K.group({ in: arm }); K.rod([0, .0, .052], [0, .052, z], .0016, 'chrome', { in: pen }); K.cyl(.0028, .012, 'gloss', { in: pen, at: [0, .046, z - .004], dir: [0, 1, .15], m: { color: '#C8323C' } });
    g.paper = cy; g.redraw = (key, fn) => { if (g._k === key) return; g._k = key; fn(c.getContext('2d'), c.width, c.height); tx.needsUpdate = true; }; g.pen = u => { pen.position.x = u; }; g.turn = a => { cy.rotation.x = a; }; g.top = z + r + .024; K.keep(g, w + .1, .2, .28); return g;
  };
})();

/* ============================================================
   THE SCENERY OF THE HAZARD LABS: land cut open to its strata, water, cloud, rain, trees, sky.
   Begun from the weather labs' scenery (Grade 6 Unit D); this unit keeps its own copy, because each
   unit's drawings live under its own name.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_7F = window.A3_7F || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const ridge = (x, y, o, s) => { let a = 0.5, t = 0, n = 0, w = 1; for (let k = 0; k < (o || 5); k++) { let v = 1 - Math.abs(2 * noise(x, y, (s || 0) + k) - 1); v *= v * w; w = clamp(v * 1.6, 0, 1); t += a * v; n += a; a *= 0.5; x = x * 2.07 + 5.3; y = y * 2.07 + 11.9; } return t / n; };
  Object.assign(A3, { noise, fbm, ridge, smooth: sm });
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  A3.mix3 = mix3;

  /* textures shared by every scene: made once */
  const TX = {};
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function waveNormal(T) {                                         // a tile of ripples as a normal map
    if (TX.wave) return TX.wave; const n = 256, H = new Float32Array(n * n), c = canvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), R = [];
    for (let k = 0; k < 34; k++) { const m = 2 + Math.floor(hash(k, 1) * 13), a = hash(k, 2) * TAU; R.push([Math.round(Math.cos(a) * m), Math.round(Math.sin(a) * m), hash(k, 3) * TAU, 1 / (2 + m)]); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let h = 0; for (const r of R) { const s = 0.5 + 0.5 * Math.sin((r[0] * i + r[1] * j) / n * TAU + r[2]); h += (1 - Math.pow(s, 1.6)) * r[3]; } H[j * n + i] = h; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = H[j * n + (i + 1) % n] - H[j * n + (i + n - 1) % n], b = H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i], q = (j * n + i) * 4, s = 5.5, l = Math.hypot(a * s, b * s, 1); im.data[q] = 128 - a * s / l * 127; im.data[q + 1] = 128 + b * s / l * 127; im.data[q + 2] = 128 + 127 / l; im.data[q + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return (TX.wave = t);
  }
  function groundBump(T) {                                         // fine grain for land seen from the air
    if (TX.gb) return TX.gb; const n = 256, c = canvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), per = (i, j, m, s) => { const a = i / n * m, b = j / n * m, ia = Math.floor(a), ib = Math.floor(b), u = a - ia, v = b - ib, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), h = (p, q) => hash((p + m) % m, (q + m) % m, s); return lerp(lerp(h(ia, ib), h(ia + 1, ib), U), lerp(h(ia, ib + 1), h(ia + 1, ib + 1), U), V); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 255 * (0.35 * per(i, j, 24, 1) + 0.35 * per(i, j, 56, 2) + 0.3 * per(i, j, 120, 3)), q = (j * n + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = v; im.data[q + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return (TX.gb = t);
  }
  function cloudNoise(T) {                                         // 48³ of cauliflower: cells within cells, tiling
    if (TX.cn) return TX.cn; const n = 48, D = new Uint8Array(n * n * n), W = (m, s) => { const P = []; for (let k = 0; k < m; k++) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) P.push([i + hash(i + 31 * k, j, s), j + hash(i + 31 * k, j, s + 1), k + hash(i + 31 * k, j, s + 2)]); return (x, y, z) => { x *= m; y *= m; z *= m; const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); let d = 9; for (let dz = -1; dz < 2; dz++) for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const i = a + dx, j = b + dy, k = c + dz, I = (i + m) % m, J = (j + m) % m, Q = (k + m) % m, p = P[(Q * m + J) * m + I], ex = p[0] + i - I - x, ey = p[1] + j - J - y, ez = p[2] + k - Q - z, e = ex * ex + ey * ey + ez * ez; if (e < d) d = e; } return 1 - Math.min(1, Math.sqrt(d)); }; };
    const a = W(3, 5), b = W(6, 15), c = W(12, 25); let q = 0; for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / n, y = (j + 0.5) / n, z = (k + 0.5) / n; D[q++] = clamp((0.60 * a(x, y, z) + 0.27 * b(x, y, z) + 0.13 * c(x, y, z) - 0.12) * 1.45, 0, 1) * 255; }
    const t = new T.Data3DTexture(D, n, n, n); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return (TX.cn = t);
  }

  /* ---------------- land ----------------
     A block w × d (x east, y north) standing on z = base. h(u, v) → height; tint(u, v, z, slope, n) →
     [r, g, b] 0…255, painted at `px` texels across, much finer than the mesh. cut: { s, e, n, w } each a
     function (u along the face, depth below the surface, z, n) → [r, g, b] for that section face. */
  A3.land = (K, o) => {
    const T = K.T, { w, d, h, tint } = o, nx = o.nx || 160, ny = o.ny || 100, base = o.base == null ? -0.3 : o.base, g = K.group(o);
    const H = new Float64Array((nx + 1) * (ny + 1)); for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) H[j * (nx + 1) + i] = h(i / nx, j / ny);
    const at = (u, v) => { const x = clamp(u, 0, 1) * nx, y = clamp(v, 0, 1) * ny, i = Math.min(nx - 1, Math.floor(x)), j = Math.min(ny - 1, Math.floor(y)), a = x - i, b = y - j, q = j * (nx + 1) + i; return (H[q] * (1 - a) + H[q + 1] * a) * (1 - b) + (H[q + nx + 1] * (1 - a) + H[q + nx + 2] * a) * b; };
    const geo = new T.PlaneGeometry(w, d, nx, ny), P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setZ(i, at(P.getX(i) / w + 0.5, P.getY(i) / d + 0.5)); geo.computeVertexNormals();
    const px = o.px || 768, py = Math.round(px * d / w), c = canvas(px, py), x = c.getContext('2d');
    g.repaint = tf => { const im = x.createImageData(px, py); for (let j = 0; j < py; j++) { const v = 1 - (j + 0.5) / py; for (let i = 0; i < px; i++) { const u = (i + 0.5) / px, z = at(u, v), e = 0.006, sx = (at(u + e, v) - at(u - e, v)) / (2 * e * w), sy = (at(u, v + e) - at(u, v - e)) / (2 * e * d), n = hash(i, j, 3), k = tf(u, v, z, Math.hypot(sx, sy), n), q = (j * px + i) * 4; im.data[q] = k[0]; im.data[q + 1] = k[1]; im.data[q + 2] = k[2]; im.data[q + 3] = 255; } } x.putImageData(im, 0, 0); if (g.map) g.map.needsUpdate = true; return g; };
    g.repaint(tint); const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8; g.map = map; const bm = groundBump(T).clone(); bm.repeat.set(o.grain || 7, (o.grain || 7) * d / w); bm.needsUpdate = true; K.sc.trash.push(map, bm);
    g.top = K.mesh(geo, 'matt', { in: g, m: { color: '#FFFFFF', map, bumpMap: bm, bumpScale: o.bump == null ? 1.6 : o.bump, roughness: 1, envMapIntensity: 0.55 } });
    g.h = at; g.z = (X, Y) => at(X / w + 0.5, Y / d + 0.5); g.w = w; g.d = d;
    /* the faces: a strip from the surface to the base, painted by depth below the surface */
    let zt = -1e9; H.forEach(v => { if (v > zt) zt = v; }); const FX = { s: u => [u, 0], e: v => [1, v], n: u => [1 - u, 1], w: v => [0, 1 - v] };
    g.face = {}; Object.keys(o.cut || {}).forEach(k => {
      const n = k === 's' || k === 'n' ? nx : ny, len = k === 's' || k === 'n' ? w : d, vv = [], uu = [], id = []; for (let i = 0; i <= n; i++) { const [u, v] = FX[k](i / n), X = (u - 0.5) * w, Y = (v - 0.5) * d, z = at(u, v); vv.push(X, Y, z, X, Y, base); uu.push(i / n, (z - base) / (zt - base), i / n, 0); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
      const fw = Math.round(Math.min(1400, px * 1.3) * len / Math.max(w, d)), fh = Math.max(64, Math.round(fw * (zt - base) / len)), fc = canvas(fw, fh), fx = fc.getContext('2d'), im = fx.createImageData(fw, fh); for (let i = 0; i < fw; i++) { const s = (i + 0.5) / fw, [u, v] = FX[k](s), zs = at(u, v); for (let j = 0; j < fh; j++) { const z = base + (1 - (j + 0.5) / fh) * (zt - base), q = (j * fw + i) * 4, col = o.cut[k](s, Math.max(0, zs - z), z, hash(i, j, 7), u, v); im.data[q] = col[0]; im.data[q + 1] = col[1]; im.data[q + 2] = col[2]; im.data[q + 3] = 255; } } fx.putImageData(im, 0, 0);
      const t = new T.CanvasTexture(fc); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; K.sc.trash.push(t); const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(vv, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uu, 2)); G.setIndex(id); G.computeVertexNormals(); g.face[k] = K.mesh(G, 'matt', { in: g, m: { color: '#FFFFFF', map: t, roughness: 1, side: T.DoubleSide, envMapIntensity: 0.8 } });
    });
    return g;
  };
  /* the ground under your feet as a section painter: topsoil, subsoil, gravel, bedded rock. wt(u) = depth of the
     water table below the surface, or null. All depths in scene units; s = scale of the layers */
  A3.strata = (o) => {
    o = o || {}; const s = o.s || 0.02, wt = o.wt, pal = o.pal || { top: [74, 54, 38], sub: [136, 98, 64], grav: [150, 128, 100], a: [142, 130, 116], b: [112, 104, 98], c: [168, 150, 126] };
    return (f, dep, z, n, u, v) => {
      const X = f * (o.len || 3), wob = (noise(X * 3, z * 9, 40) - 0.5) * s * 0.9; let c; const q = dep + wob;
      if (q < s * 0.55) c = mix3(pal.top, [92, 70, 48], noise(X * 60, z * 90, 41)); else if (q < s * 1.7) { c = mix3(pal.sub, [160, 122, 84], noise(X * 26, z * 50, 42)); if (noise(X * 42, z * 60, 43) > 0.80) c = mix3(c, [176, 160, 138], 0.7); }
      else { const b = (z * 1.0 + 0.05 * Math.sin(X * 1.7) + 0.03 * noise(X * 2.2, z * 3, 44)) / (s * 1.35), k = Math.floor(b), fr = b - k, m = hash(k, 5, 45); c = mix3(m < 0.4 ? pal.a : m < 0.72 ? pal.b : pal.c, [120, 110, 100], noise(X * 14, z * 70, 46) * 0.5); const cr = Math.abs(noise(X * 9 + k * 3.3, z * 5, 47) - 0.5); if (fr < 0.06 || cr < 0.012) c = mix3(c, [54, 48, 44], 0.6); }
      const wd = wt ? wt(u, v) : null; if (wd != null && dep > wd) { const e = sm(0, s * 0.35, dep - wd); c = mix3(c, [46, 108, 158], 0.62 * e * (o.wet == null ? 1 : o.wet)); }
      const k = 0.88 + 0.24 * n; return [c[0] * k, c[1] * k, c[2] * k];
    };
  };

  /* ---------------- water ---------------- */
  A3.water = (K, o) => { const T = K.T, nm = waveNormal(T).clone(); nm.repeat.set((o.tile || 6) * 1, (o.tile || 6) * (o.ar || 1)); nm.needsUpdate = true; K.sc.trash.push(nm); const m = K.mat('liquid', Object.assign({ color: '#1F6E93', opacity: 0.80, roughness: 0.16, normalMap: nm, normalScale: new T.Vector2(o.chop || 0.35, o.chop || 0.35), userData: { rim: 0.25 }, side: T.FrontSide, envMapIntensity: 1.0 }, o.m)); m.flow = nm; return m; };
  /* a sea w × d with its surface at `at`; face: how deep a cut face to draw on the south and west sides */
  /* a river: pts = [[x, y], …] in the land's plane, width at each end, laid on land.z just above the bed */
  /* ---------------- cloud ----------------
     size [x, y, z]; `at` = middle of the BOTTOM. shape: GLSL body of float shape(vec3 p) with p.xy centred and p.z from
     the bottom, in scene units, giving 0 (clear) … 1 (solid cloud); u: extra uniforms { name: value }. ns: size of
     the lumps. land: stop at a land() block (so hills hide the cloud behind them). */
  A3.cloud = (K, o) => {
    o = Object.assign({ size: [1, 1, 0.3], ns: 0.6, dens: 40, steps: 30, lit: '#FFFFFF', shade: '#8D9BB0', soft: 0.30 }, o); const T = K.T, [a, b, c] = o.size, U = { tx: { value: cloudNoise(T) }, sz: { value: new T.Vector3(a, b, c) }, sun: { value: new T.Vector3(-0.4, -0.5, 0.75).normalize() }, lit: { value: new T.Color(o.lit).convertLinearToSRGB() }, shd: { value: new T.Color(o.shade).convertLinearToSRGB() }, off: { value: new T.Vector3() }, ns: { value: o.ns }, dens: { value: o.dens }, soft: { value: o.soft }, alpha: { value: 1 } };
    let decl = ''; Object.keys(o.u || {}).forEach(k => { const v = o.u[k]; U[k] = { value: v }; decl += 'uniform ' + (v && v.isTexture ? 'sampler2D' : typeof v === 'number' ? 'float' : v.isVector4 ? 'vec4' : v.isVector3 ? 'vec3' : 'vec2') + ' ' + k + ';\n'; });
    if (o.land) { const L = o.land, n = 128, D = new Float32Array(n * n); const ox = o.at ? o.at[0] : 0, oy = o.at ? o.at[1] : 0, oz = o.at ? o.at[2] : 0; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) D[j * n + i] = L.z(ox + (i / (n - 1) - 0.5) * a, oy + (j / (n - 1) - 0.5) * b) - oz; const F = new Uint8Array(n * n * 4); let lo = 1e9, hi = -1e9; D.forEach(v => { lo = Math.min(lo, v); hi = Math.max(hi, v); }); D.forEach((v, i) => { const q = (v - lo) / (hi - lo || 1) * 65535; F[i * 4] = q >> 8; F[i * 4 + 1] = q & 255; F[i * 4 + 3] = 255; }); const t = new T.DataTexture(F, n, n); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true; K.sc.trash.push(t); U.hg = { value: t }; U.hr = { value: new T.Vector2(lo, hi - lo) }; }
    const m = new T.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, premultipliedAlpha: true, toneMapped: false, side: T.FrontSide, defines: { STEPS: o.steps },
      vertexShader: 'varying vec3 vP, vO; uniform vec3 sz; void main(){ vP = position; vO = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; precision highp sampler3D; varying vec3 vP, vO; uniform sampler3D tx; uniform vec3 sz, sun, lit, shd, off; uniform float ns, dens, soft, alpha; ${decl}
        ${o.land ? 'uniform sampler2D hg; uniform vec2 hr; float gnd(vec2 p){ vec4 q = texture2D(hg, clamp(p / sz.xy + 0.5, 0.004, 0.996)); return hr.x + hr.y * (q.r * 65280.0 + q.g * 255.0) / 65535.0; }' : ''}
        ${o.fn || ''}
        float shape(vec3 p){ ${o.shape || 'vec3 q = (p - vec3(0.0, 0.0, sz.z * 0.45)) / (sz * 0.5); return 1.0 - dot(q, q);'} }
        float den(vec3 p, bool fine){ float s = shape(p); if (s <= 0.0) return 0.0; vec3 q = p / ns + off; float n = texture(tx, q).r; n = fine ? n * 0.62 + texture(tx, q * 2.6 + 0.37).r * 0.26 + texture(tx, q * 6.3 + 0.11).r * 0.12 : n * 0.62 + 0.19; return smoothstep(0.0, soft, min(s, 1.0) + n - 1.0); }
        void main(){ vec3 rd = normalize(vP - vO), iv = 1.0 / rd, lo = vec3(-sz.xy * 0.5, 0.0), hi = vec3(sz.xy * 0.5, sz.z), a = (lo - vO) * iv, b = (hi - vO) * iv, mn = min(a, b), mx = max(a, b); float t0 = max(max(max(mn.x, mn.y), mn.z), 0.0), t1 = min(min(mx.x, mx.y), mx.z); if (t1 <= t0) discard;
          float dt = (t1 - t0) / float(STEPS), j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), t = t0 + dt * j, tr = 1.0, ls = ns * 0.10; vec3 col = vec3(0.0);
          for (int i = 0; i < STEPS; i++) { vec3 p = vO + rd * t; t += dt;
            ${o.land ? 'if (p.z < gnd(p.xy)) break;' : ''}
            float k = den(p, true); if (k > 0.004) { float sh = den(p + sun * ls, false) * ls + den(p + sun * ls * 2.6, false) * ls * 1.8 + den(p + sun * ls * 5.5, false) * ls * 2.6; float li = exp(-sh * dens * 0.55) ; li = li * 0.80 + 0.20 * clamp(p.z / sz.z, 0.0, 1.0); float al = 1.0 - exp(-k * dens * dt); col += tr * al * mix(shd, lit, li); tr *= 1.0 - al; if (tr < 0.02) break; } }
          float A = (1.0 - tr) * alpha; if (A < 0.003) discard; gl_FragColor = vec4(col * alpha, A); }` });
    const geo = new T.BoxGeometry(a, b, c).translate(0, 0, c / 2), q = K.mesh(geo, m, { in: o.in, at: o.at, order: o.order == null ? 5 : o.order, cast: false, receive: false }); q.u = {}; Object.keys(U).forEach(k => Object.defineProperty(q.u, k, { get: () => U[k].value, set: v => { U[k].value = v; } }));
    q.drift = (x, y, z) => { U.off.value.set(x, y, z || 0); }; q.sunTo = v => { U.sun.value.copy(v).normalize(); }; return q;
  };

  /* ---------------- rain and snow ----------------
     n streaks in a box w × d falling from z1 to z0. .step(t, amount 0…1, speed units/s, lean) */
  A3.rain = (K, n, o) => {
    const T = K.T, geo = o.snow ? new T.IcosahedronGeometry(o.r || 0.004, 0) : new T.CylinderGeometry(o.r || 0.0012, o.r || 0.0012, 1, 5, 1).rotateX(Math.PI / 2), sw = K.swarm(n, geo, new T.MeshBasicMaterial({ color: o.colour || (o.snow ? '#FFFFFF' : '#CFE6F5'), transparent: true, opacity: o.alpha || (o.snow ? 0.95 : 0.6), depthWrite: false }), { cast: false, receive: false, order: 4, in: o.in }), R = []; for (let i = 0; i < n; i++) R.push([hash(i, 1, 90) - 0.5, hash(i, 2, 90) - 0.5, hash(i, 3, 90), 0.8 + 0.4 * hash(i, 4, 90)]);
    const q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), dv = new T.Vector3();
    sw.step = (t, amt, sp, lean, floor) => { const z1 = o.z1, z0 = o.z0, H = z1 - z0, len = o.snow ? 1 : (o.len || 0.05), L = lean || 0; dv.set(L, 0, -1).normalize(); q.setFromUnitVectors(Z, dv); let k = 0; const m = Math.round(clamp(amt, 0, 1) * n); for (let i = 0; i < m; i++) { const r = R[i], f = ((r[2] + t * sp * r[3] / H) % 1 + 1) % 1, z = z1 - f * H, x = o.at[0] + r[0] * o.w + L * f * H + (o.snow ? 0.012 * Math.sin(t * 2 + i) : 0), y = o.at[1] + r[1] * o.d; if (floor && z < floor(x, y)) continue; sw.at(k++, x, y, z, o.snow ? r[3] : [1, 1, len], o.snow ? null : q); } sw.done(k); };
    return sw;
  };

  /* ---------------- trees ----------------
     list of [x, y, z, height, kind 0 conifer | 1 broadleaf]. One draw per kind. */
  A3.trees = (K, list, o) => {
    const T = K.T, paint = (g, col, dark) => { const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), C = new T.Color(col), D = new T.Color(dark); for (let i = 0; i < p.count; i++) { const k = clamp(0.35 + 0.65 * n.getZ(i), 0, 1) * (0.85 + 0.3 * hash(i, 8, 1)), q = D.clone().lerp(C, k); c.set([q.r, q.g, q.b], i * 3); } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; };
    const con = () => { const G = [paint(new T.CylinderGeometry(0.02, 0.035, 0.2, 6).rotateX(Math.PI / 2).translate(0, 0, 0.1).toNonIndexed(), '#6B4A30', '#3E2A1A')]; for (let k = 0; k < 5; k++) { const z = 0.14 + k * 0.165, r = 0.22 * (1 - k * 0.17), g = new T.ConeGeometry(r, 0.30 - k * 0.02, 9, 1).rotateX(Math.PI / 2).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), f = 1 + 0.18 * Math.sin(Math.atan2(y, x) * 5 + k * 2); p.setXYZ(i, x * f, y * f, p.getZ(i) + z + 0.10); } g.computeVertexNormals(); G.push(paint(g, '#5C8A48', '#1E3A22')); } return T.mergeGeometries(G); };
    const bro = () => { const G = [paint(new T.CylinderGeometry(0.03, 0.05, 0.42, 6).rotateX(Math.PI / 2).translate(0, 0, 0.21).toNonIndexed(), '#7A5A3E', '#3E2A1A')]; for (let k = 0; k < 7; k++) { const a = k * 2.4, r = k ? 0.17 : 0, g = new T.IcosahedronGeometry(k ? 0.19 : 0.26, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 0.88 + 0.24 * noise(x * 14 + 40 + k, y * 14 + z * 9 + 40, 3); p.setXYZ(i, x * f + Math.cos(a) * r, y * f + Math.sin(a) * r, z * f * 0.85 + 0.60 + (k % 3) * 0.09); } g.computeVertexNormals(); G.push(paint(g, '#7FA84C', '#2A4A20')); } return T.mergeGeometries(G); };
    const g = K.group(o), qq = new T.Quaternion(), up = new T.Vector3(0, 0, 1), col = new T.Color(); [con, bro].forEach((f, k) => { const A = list.filter(t => (t[4] || 0) === k); if (!A.length) return; const sw = K.swarm(A.length, f(), 'matt', { in: g, m: { color: '#FFFFFF', vertexColors: true, roughness: 0.95, envMapIntensity: 0.5 } }); A.forEach((t, i) => { qq.setFromAxisAngle(up, hash(i, 1, 60) * TAU); sw.at(i, t[0], t[1], t[2], t[3] * (0.8 + 0.4 * hash(i, 2, 60)), qq); col.setHSL(0.27 + 0.05 * hash(i, 3, 60), 0.18 * hash(i, 4, 60), 0.72 + 0.22 * hash(i, 5, 60)); sw.tint(i, col); }); sw.done(); }); return g;
  };

  A3.backdrop = (K, o) => { o = o || {}; const T = K.T, U = { l: { value: 1 }, a: { value: new T.Color(o.top || '#CFE2EF').convertLinearToSRGB() }, b: { value: new T.Color(o.mid || '#8DB8DA').convertLinearToSRGB() }, c: { value: new T.Color(o.low || '#4E7DA8').convertLinearToSRGB() } }, m = new T.Mesh(new T.SphereGeometry(38, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec4 q; void main(){ q = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = q; }',
    fragmentShader: 'varying vec4 q; uniform float l; uniform vec3 a, b, c; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ vec2 p = q.xy / q.w; float y = p.y * 0.5 + 0.5; vec3 k = mix(c, b, smoothstep(0.0, 0.55, y)); k = mix(k, a, smoothstep(0.45, 1.0, y)); float w = n(vec2(p.x * 1.6 + p.y * 2.0, p.y * 7.0)) * 0.6 + n(vec2(p.x * 4.0, p.y * 17.0 + p.x * 3.0)) * 0.4; k = mix(k, vec3(1.0), smoothstep(0.5, 0.9, w) * 0.30 * smoothstep(0.35, 0.8, y)); k *= 1.0 - 0.10 * dot(p, p); vec3 nt = mix(vec3(0.020, 0.030, 0.065), vec3(0.05, 0.075, 0.14), y); vec2 g = floor(p * vec2(150.0, 85.0)), f = fract(p * vec2(150.0, 85.0)) - 0.5; float s = step(0.985, h(g)) * smoothstep(0.35, 0.0, length(f)) * (0.4 + 0.6 * h(g + 3.0)); k = mix(nt + s * (1.0 - smoothstep(0.0, 0.5, l)), k, clamp(l, 0.0, 1.0)); gl_FragColor = vec4(k, 1.0); }' })); m.renderOrder = -9; m.frustumCulled = false; K.root.add(m); m.set = v => { U.l.value = v; }; return m; };

  const SANS = '"IBM Plex Sans",sans-serif';
  /* a rail with its own marks: ticks [{ v, t }], v from lo to hi. .mark(v) slides the rider */
  A3.markRail = (K, o) => {
    const g = K.group(o), L = o.len, w = o.w || L * .06, lo = o.lo, hi = o.hi; K.box([L * 1.05, w, w * .22], 'iron', { in: g, at: [0, 0, w * .11], m: { color: '#232A34', roughness: .5 }, bevel: w * .05 }); [-1, 1].forEach(s => K.box([L * 1.05, w * .07, w * .30], 'brass', { in: g, at: [0, s * w * .52, w * .15], bevel: w * .015 }));
    const s = K.screen(L * 1.04, w * .92, { in: g, at: [0, 0, w * .226], px: 2048, lit: false, clear: true }); s.paint('r', (x, W, H) => { x.fillStyle = '#F3E7C6'; x.textBaseline = 'alphabetic'; x.font = '600 ' + H * .50 + 'px ' + SANS; o.ticks.forEach(t => { const u = W * (.5 + ((t.v - lo) / (hi - lo) - .5) / 1.04); x.fillRect(u - (t.t ? 2 : 1), 0, t.t ? 4 : 2, H * (t.t ? .34 : .18)); if (t.t) { const e = o.left || t.v <= lo ? 'left' : t.v >= hi ? 'right' : 'center'; x.textAlign = e; x.fillText(t.t, u + (e === 'left' ? 8 : e === 'right' ? -8 : 0), H * .88); } }); });
    const b = K.group({ in: g }); K.box([w * .26, w * 1.3, w * .34], 'brass', { in: b, at: [0, 0, w * .36], bevel: w * .06 }); K.cyl(w * .20, w * .30, 'chrome', { in: b, at: [0, 0, w * .50] }); g.x = v => ((v - lo) / (hi - lo) - .5) * L; g.mark = v => { b.position.x = g.x(v); }; return g;
  };
})();
