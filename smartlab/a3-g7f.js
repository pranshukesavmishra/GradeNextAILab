/* ============================================================
   A3 · GRADE 7 UNIT F — GL3 apparatus and places for the hazard labs.
   window.A3_7F.<name> = (K, o) => object. Scenery (land, sea, river, cloud,
   rain, trees) comes from window.A3_6D.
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
    dial.paint('d', (x, W, H) => { x.translate(W / 2, H / 2); x.fillStyle = '#FBF7EA'; x.beginPath(); x.arc(0, 0, W * .5, 0, TAU); x.fill(); for (let i = 0; i < 10; i++) { const a0 = ang(i + 1) - .245, a1 = a0 + .49; x.beginPath(); x.arc(0, 0, W * .465, a0 - Math.PI / 2, a1 - Math.PI / 2); x.arc(0, 0, W * .335, a1 - Math.PI / 2, a0 - Math.PI / 2, true); x.closePath(); x.fillStyle = CC[i]; x.fill(); x.strokeStyle = '#4A4438'; x.lineWidth = 2; x.stroke(); const m = ang(i + 1) - Math.PI / 2; x.fillStyle = '#1B2028'; x.font = '700 ' + W * .066 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(RN[i], Math.cos(m) * W * .40, Math.sin(m) * W * .40); } x.fillStyle = '#3A3428'; x.font = '600 ' + W * .064 + 'px ' + SANS; x.fillText('SHAKING', 0, W * .30); x.fillText('HERE', 0, W * .37); });
    const nd = K.group({ in: f, at: [dx, -h * .034, dz] }); K.extrude([[-R * .035, -R * .16], [R * .035, -R * .16], [R * .012, R * .78], [-R * .012, R * .78]], h * .006, 'gloss', { in: nd, rot: [Math.PI / 2, 0, 0], m: { color: '#B3261E' }, cast: false }); K.cyl(R * .09, h * .016, 'brass', { in: nd, at: [0, 0, 0], dir: [0, -1, 0] });
    const pen = K.group({ in: f }); K.rod([0, -h * .045, pz + ph * .56], [0, -h * .03, 0], h * .008, 'chrome', { in: pen }); K.sphere(h * .016, 'gloss', { in: pen, at: [0, -h * .028, 0], m: { color: '#C8323C' } });
    g.needle = v => { nd.rotation.y = ang(v == null ? 1 : v); nd.rotation.order = 'YXZ'; }; g.needle(1);
    /* D: samples of speed (cm/s) at fixed spacing; full: the value that reaches the edge; n: how many are written; N: how many the strip holds */
    g.trace = (key, D, full, n, N, col, ticks, note) => { const u = clamp(n / N, 0, 1), v = n > 0 && D ? D[Math.min(D.length - 1, n)] || 0 : 0; pen.position.set(px + (u - .5) * pw * .96, 0, pz + clamp(v / full, -1, 1) * ph * .46); s.paint(key, (x, W, H) => { x.fillStyle = '#FBF6E6'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(190,120,90,.28)'; x.lineWidth = 1.5; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(0, i * H / 8); x.lineTo(W, i * H / 8); x.stroke(); } ticks.forEach(q => { const X = W * (.02 + .96 * q[0]); x.beginPath(); x.moveTo(X, 0); x.lineTo(X, H); x.stroke(); x.fillStyle = '#8A5A44'; x.font = '600 ' + H * .085 + 'px ' + SANS; x.textAlign = q[0] > .95 ? 'right' : 'left'; x.fillText(q[1], X + (q[0] > .95 ? -6 : 6), H * .965); });
      if (note) { x.fillStyle = '#8A5A44'; x.textAlign = 'left'; x.font = '600 ' + H * .085 + 'px ' + SANS; x.fillText(note, 8, H * .09); } if (!D) { x.fillStyle = 'rgba(80,60,40,.35)'; x.font = '700 ' + H * .6 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', W / 2, H * .5); return; }
      x.strokeStyle = col; x.lineWidth = 3.4; x.lineJoin = 'round'; x.beginPath(); const st = Math.max(1, Math.floor(N / 900)); for (let i = 0; i <= n; i += st) { const X = W * (.02 + .96 * i / N), Y = H / 2 - clamp((D[i] || 0) / full, -1, 1) * H * .46; i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }); };
    K.contact(w * .55, { in: g }); K.keep(f, w, h * .2, h * .95); g.size = [w, d, h]; return g;
  };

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
