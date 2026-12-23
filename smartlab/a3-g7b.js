/* ============================================================
   A3 · GRADE 7 UNIT B — the chemistry bench, in GL3.
   Each function is window.A3_7B.<name> = (K, o) => group with a few methods.
   Real sizes in metres, Z up, the student at −Y. Nothing here computes
   science: it shows what a lab's model says.
     inset    a second scene seen through a round hand lens on the stage
     atoms    coloured balls for atoms, and whole molecules made of them
     bottle, dropper, goggles, tray, mat, waste   what stands on a safe bench
     bung, tubing, syringe, balloon, jar          to catch a gas
     tripod, gauze, dish, crucible, tongs, splint, ember   to heat and burn
     powder, crystals, ribbon, wool, nails, chips, magnet   to react
     fizz, foam, flakes                           what a reaction makes
     board    a card or a clipboard with writing on it
   ============================================================ */
(function () {
  'use strict';
  const A = window.A3_7B = window.A3_7B || {}, F = '"IBM Plex Sans",sans-serif', TAU = Math.PI * 2, INK = '#1D2530';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const hsh = A.hsh = (i, k) => { const v = Math.sin(i * 12.9898 + (k || 0) * 78.233) * 43758.5453; return v - Math.floor(v); };
  const smooth = A.smooth = (a, b, x) => { const u = clamp((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const mix = A.mix = (a, b, t) => { const h = (s, i) => parseInt(s.slice(i, i + 2), 16), u = clamp(t, 0, 1); return '#' + [1, 3, 5].map(i => Math.round(lerp(h(a, i), h(b, i), u)).toString(16).padStart(2, '0')).join(''); };

  /* ---------- the lens: another scene, drawn in a circle on the stage ----------
     o = { x, y, r (px), cam, from: [px, py] what it looks at, spot (px radius of the looked-at patch), bg, title, sub } */
  A.inset = (g, S, sc, o) => {
    if (!sc) return; const c = g.ctx, main = S._gl3, { x, y, r } = o;
    if (o.from) {                                            // two sight lines from the spot on the bench to the rim of the lens
      const [u, v] = o.from, q = o.spot || 9, d = Math.hypot(x - u, y - v), th = Math.atan2(y - v, x - u), be = Math.acos(clamp((r - q) / Math.max(d, 1), -1, 1));
      if (d > r + q) { c.save(); c.fillStyle = 'rgba(190,215,255,.10)'; c.strokeStyle = 'rgba(214,230,255,.65)'; c.lineWidth = 1.3; const P = s => [[u - q * Math.cos(th + s * be), v - q * Math.sin(th + s * be)], [x - r * Math.cos(th + s * be), y - r * Math.sin(th + s * be)]], a = P(1), b = P(-1);
        c.beginPath(); c.moveTo(...a[0]); c.lineTo(...a[1]); c.lineTo(...b[1]); c.lineTo(...b[0]); c.closePath(); c.fill(); [a, b].forEach(l => { c.beginPath(); c.moveTo(...l[0]); c.lineTo(...l[1]); c.stroke(); }); c.beginPath(); c.arc(u, v, q, 0, TAU); c.stroke(); c.restore(); }
    }
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); window.GL3.draw(g, S, sc, { rect: { x: x - r, y: y - r, w: 2 * r, h: 2 * r }, cam: o.cam, bg: o.bg || '#0E1826' });
    const v = c.createRadialGradient(x, y, r * 0.72, x, y, r); v.addColorStop(0, 'rgba(3,8,16,0)'); v.addColorStop(1, 'rgba(3,8,16,.55)'); c.fillStyle = v; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    c.restore(); S._gl3 = main; c.save();
    const w = Math.max(5, r * 0.055), gr = c.createLinearGradient(x - r, y - r, x + r, y + r); [[0, '#F4F6F9'], [0.28, '#8E98A6'], [0.5, '#DDE3EA'], [0.72, '#5F6978'], [1, '#C6CED8']].forEach(q => gr.addColorStop(q[0], q[1]));
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 14; c.shadowOffsetY = 4; c.strokeStyle = gr; c.lineWidth = w; c.beginPath(); c.arc(x, y, r + w / 2 - 1, 0, TAU); c.stroke(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(10,16,28,.8)'; c.lineWidth = 1; [r - 1, r + w - 1].forEach(q => { c.beginPath(); c.arc(x, y, q, 0, TAU); c.stroke(); });
    if (o.title) { const nar = g.w < 640; c.font = '600 ' + (nar ? 10.5 : 12.5) + 'px ' + F; const w1 = c.measureText(o.title).width; c.font = '500 ' + (nar ? 9.5 : 11) + 'px ' + F; const w2 = o.sub ? c.measureText(o.sub).width : 0, W = Math.min(Math.max(w1, w2) + 18, g.w - 12), H = o.sub ? (nar ? 29 : 35) : (nar ? 18 : 21), X = clamp(x - W / 2, 6, g.w - W - 6), Y = o.top ? y - r - w - H - 3 : Math.min(y + r - H * 0.30, g.h - H - 6);
      c.fillStyle = 'rgba(9,13,23,.92)'; c.strokeStyle = 'rgba(190,205,235,.5)'; c.beginPath(); c.roundRect(X, Y, W, H, 6); c.fill(); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#F2F6FF'; c.font = '600 ' + (nar ? 10.5 : 12.5) + 'px ' + F; c.fillText(o.title, X + W / 2, Y + (o.sub ? H * 0.31 : H / 2), W - 10); if (o.sub) { c.fillStyle = '#AFC0E0'; c.font = '500 ' + (nar ? 9.5 : 11) + 'px ' + F; c.fillText(o.sub, X + W / 2, Y + H * 0.71, W - 10); } }
    c.restore();
  };

  /* ---------- atoms: one unit is a fifth of a nanometre in every atom scene of this unit ----------
     colours are the chemists' code, sizes are drawn a little apart from each other, not to scale */
  const EL = A.EL = {
    H: { c: '#F4F5F7', r: 0.155, n: 'hydrogen' }, O: { c: '#E2322E', r: 0.225, n: 'oxygen' }, C: { c: '#3E444D', r: 0.235, n: 'carbon' }, N: { c: '#3D62E8', r: 0.228, n: 'nitrogen' },
    Mg: { c: '#A8703F', r: 0.31, n: 'magnesium' }, Cl: { c: '#25B34C', r: 0.31, n: 'chlorine' }, Na: { c: '#F58CC4', r: 0.29, n: 'sodium' }, S: { c: '#F2D53C', r: 0.30, n: 'sulfur' },
    Fe: { c: '#A9B4C2', r: 0.31, n: 'iron' }, Cu: { c: '#E08245', r: 0.31, n: 'copper' }, Ca: { c: '#2FB5B0', r: 0.34, n: 'calcium' }, Al: { c: '#C3B7C9', r: 0.31, n: 'aluminium' },
    /* the one particle the student follows is painted violet */
    Vo: { c: '#B04DFF', r: 0.235, n: 'followed' }, Vh: { c: '#E3C2FF', r: 0.16, n: 'followed' }, Vm: { c: '#B04DFF', r: 0.32, n: 'followed' },
    /* parts of big dye molecules, as beads */
    Db: { c: '#2B62E8', r: 0.25, n: 'blue dye' }, Dy: { c: '#F4C61F', r: 0.25, n: 'yellow dye' }, Dg: { c: '#35B45C', r: 0.25, n: 'green dye' }
  };
  const W = 104.5 / 2 * Math.PI / 180, OH = 0.30;
  const tet = (r) => [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map(v => v.map(q => q * r / Math.sqrt(3)));
  /* each molecule or ion: [element, x, y, z] round its centre */
  const MOL = A.MOL = {
    H2: [['H', -0.13, 0, 0], ['H', 0.13, 0, 0]], O2: [['O', -0.19, 0, 0], ['O', 0.19, 0, 0]], N2: [['N', -0.18, 0, 0], ['N', 0.18, 0, 0]],
    H2O: [['O', 0, 0, 0.05], ['H', OH * Math.sin(W), 0, 0.05 - OH * Math.cos(W)], ['H', -OH * Math.sin(W), 0, 0.05 - OH * Math.cos(W)]],
    CO2: [['C', 0, 0, 0], ['O', -0.36, 0, 0], ['O', 0.36, 0, 0]],
    CO3: [0, 1, 2].map(i => ['O', 0.38 * Math.cos(i * TAU / 3), 0.38 * Math.sin(i * TAU / 3), 0]).concat([['C', 0, 0, 0]]),
    HCO3: [0, 1, 2].map(i => ['O', 0.38 * Math.cos(i * TAU / 3), 0.38 * Math.sin(i * TAU / 3), 0]).concat([['C', 0, 0, 0], ['H', 0.58, 0.18, 0]]),
    SO4: [['S', 0, 0, 0]].concat(tet(0.44).map(v => ['O', v[0], v[1], v[2]])),
    CH4: [['C', 0, 0, 0]].concat(tet(0.34).map(v => ['H', v[0], v[1], v[2]])),
    NH4: [['N', 0, 0, 0]].concat(tet(0.32).map(v => ['H', v[0], v[1], v[2]])),
    NO3: [0, 1, 2].map(i => ['O', 0.38 * Math.cos(i * TAU / 3), 0.38 * Math.sin(i * TAU / 3), 0]).concat([['N', 0, 0, 0]]),
    OH: [['O', -0.05, 0, 0], ['H', 0.25, 0, 0]],
    /* vinegar's acid, CH3COOH, and what is left of it, CH3COO */
    HAc: [['C', -0.38, 0, 0], ['H', -0.52, 0.30, 0], ['H', -0.54, -0.15, 0.27], ['H', -0.54, -0.15, -0.27], ['C', 0.05, 0, 0], ['O', 0.26, 0.33, 0], ['O', 0.28, -0.33, 0], ['H', 0.57, -0.33, 0]],
    Ac: [['C', -0.38, 0, 0], ['H', -0.52, 0.30, 0], ['H', -0.54, -0.15, 0.27], ['H', -0.54, -0.15, -0.27], ['C', 0.05, 0, 0], ['O', 0.26, 0.33, 0], ['O', 0.28, -0.33, 0]]
  };
  /* cap = { H: 200, O: 100 … } how many of each at most → .begin(), .atom(el, x, y, z, k), .mol(name, x, y, z, [rx, ry, rz], k), .end() */
  A.atoms = (K, cap, o) => {
    o = o || {}; const T = K.T, g = K.group(o), sw = {}, n = {}, q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), big = o.k || 1;
    Object.keys(cap).forEach(k => { sw[k] = K.swarm(cap[k], EL[k].r * big, 'gloss', { in: g, m: { color: EL[k].c, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }, seg: o.seg || 18 }); });
    g.begin = () => { Object.keys(sw).forEach(k => { n[k] = 0; }); return g; };
    g.atom = (el, x, y, z, k) => { if (n[el] >= cap[el]) return -1; sw[el].at(n[el], x, y, z, k == null ? 1 : k); return n[el]++; };
    g.mol = (name, x, y, z, rot, k, as) => { k = k == null ? 1 : k; if (rot) { e.set(rot[0], rot[1], rot[2]); q.setFromEuler(e); } else q.identity(); MOL[name].forEach(a => { v.set(a[1] * k * big, a[2] * k * big, a[3] * k * big).applyQuaternion(q); g.atom(as && as[a[0]] || a[0], x + v.x, y + v.y, z + v.z, k); }); };
    g.end = () => { Object.keys(sw).forEach(k => sw[k].done(n[k])); return g; };
    g.sw = sw; return g;
  };

  /* ---------- writing: a printed label, a card, a clipboard ---------- */
  const DIAMOND = { harm: ['!', 'harmful'], corr: ['⌁', 'corrosive'], flam: ['▲', 'flammable'] };
  function hazard(x, cx, cy, s, kind) {
    x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); x.fillStyle = '#FFFFFF'; x.strokeStyle = '#D6202A'; x.lineWidth = s * 0.13; x.fillRect(-s / 2, -s / 2, s, s); x.strokeRect(-s / 2, -s / 2, s, s); x.restore();
    x.fillStyle = '#14181E'; if (kind === 'harm') { x.beginPath(); x.moveTo(cx - s * 0.085, cy - s * 0.36); x.lineTo(cx + s * 0.085, cy - s * 0.36); x.lineTo(cx + s * 0.045, cy + s * 0.12); x.lineTo(cx - s * 0.045, cy + s * 0.12); x.fill(); x.beginPath(); x.arc(cx, cy + s * 0.27, s * 0.075, 0, TAU); x.fill(); }
    if (kind === 'flam') { x.beginPath(); x.moveTo(cx, cy - s * 0.42); x.bezierCurveTo(cx + s * 0.12, cy - s * 0.12, cx + s * 0.32, cy - s * 0.05, cx + s * 0.22, cy + s * 0.22); x.lineTo(cx - s * 0.22, cy + s * 0.22); x.bezierCurveTo(cx - s * 0.34, cy - s * 0.05, cx - s * 0.10, cy - s * 0.10, cx, cy - s * 0.42); x.fill(); x.fillRect(cx - s * 0.24, cy + s * 0.27, s * 0.48, s * 0.06); }
    if (kind === 'corr') { x.fillRect(cx - s * 0.34, cy + s * 0.14, s * 0.30, s * 0.07); x.fillRect(cx + s * 0.04, cy + s * 0.14, s * 0.30, s * 0.07); [[-0.19, -0.2], [0.19, -0.2]].forEach(q => { x.save(); x.translate(cx + q[0] * s, cy + q[1] * s); x.rotate(q[0] < 0 ? 0.5 : -0.5); x.fillRect(-s * 0.045, -s * 0.18, s * 0.09, s * 0.22); x.restore(); [0.0, 0.09].forEach(w => { x.beginPath(); x.arc(cx + q[0] * s + (q[0] < 0 ? 0.05 : -0.05) * s, cy + (0.03 + w) * s, s * 0.022, 0, TAU); x.fill(); }); }); }
  }
  A.hazard = hazard;
  A.board = (K, w, h, o) => {                                // a clipboard that leans; .paint(key, fn(x, W, H))
    o = Object.assign({ tilt: 0.45 }, o); const g = K.group(o), b = K.group({ in: g, at: [0, 0, 0.004] }); b.rotation.x = -o.tilt;
    K.box([w, 0.004, h], 'wood', { in: b, at: [0, 0, h / 2], bevel: 0.0018, m: { color: '#C79A63' } }); K.box([w * 0.94, 0.0012, h * 0.90], 'paper', { in: b, at: [0, -0.0026, h * 0.475], bevel: 0 });
    K.box([w * 0.34, 0.006, h * 0.055], 'steel', { in: b, at: [0, -0.004, h * 0.965], bevel: 0.0015 }); K.cyl(h * 0.018, w * 0.2, 'chrome', { in: b, at: [-w * 0.1, -0.007, h * 0.985], dir: [1, 0, 0] });
    const s = K.screen(w * 0.92, h * 0.88, { in: b, at: [0, -0.0034, h * 0.475], rot: [Math.PI / 2, 0, 0], px: o.px || 900, lit: false, clear: true, rough: 0.9 }); K.box([w * 0.5, 0.03, 0.004], 'steel', { in: g, at: [0, 0.03, 0.002] }); K.keep(b, 0.001, 0.001, 0.001);
    g.paint = (k, f) => { s.paint(k, f); return g; }; g.face = b; return g;
  };
  A.card = (K, w, h, lines, o) => {                          // a folded name card
    const g = K.group(o), b = K.group({ in: g }); b.rotation.x = -0.38; K.box([w, 0.0008, h], 'paper', { in: b, at: [0, 0, h / 2], bevel: 0 }); const c = K.group({ in: g, at: [0, h * 0.74, 0] }); c.rotation.x = 0.38; K.box([w, 0.0008, h], 'paper', { in: c, at: [0, 0, h / 2], bevel: 0 });
    const s = K.screen(w, h, { in: b, at: [0, -0.0006, h / 2], rot: [Math.PI / 2, 0, 0], px: 512, lit: false, clear: true, rough: 0.9 });
    g.write = L => { s.paint(L.join('|'), (x, W1, H) => { x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = L.length, fs = H / (n + 0.55); L.forEach((t, i) => { x.font = (i ? '500 ' : '700 ') + fs * (i ? 0.72 : 0.86) + 'px ' + F; x.fillText(t, W1 / 2, H * (i + 0.72) / (n + 0.45), W1 * 0.94); }); }); return g; }; g.write(lines); K.keep(b, w, 0.01, h); return g;
  };

  /* ---------- the bench of a careful chemist ---------- */
  /* a reagent bottle: o = { h, r, name, sub, haz: 'harm'|'corr'|'flam', body: 'glass'|'white'|'amber', liquid, level 0–1, cap } */
  A.bottle = (K, o) => {
    const g = K.group(o), h = o.h || 0.13, r = o.r || 0.032, P = [[0, 0.002], [r * 0.92, 0.002], [r, r * 0.12], [r, h * 0.62], [r * 0.93, h * 0.69], [r * 0.50, h * 0.79], [r * 0.42, h * 0.82], [r * 0.42, h * 0.91]];
    if (o.body === 'white') K.lathe([[0, 0]].concat(P.slice(1), [[0, h * 0.91]]), 'plastic', { in: g, m: { color: '#F2F2EE', roughness: 0.38 } });
    else { const v = K.vessel(P, { in: g, m: o.body === 'amber' ? { color: '#8A4A12', opacity: 0.62 } : undefined }); if (o.liquid) v.fill(h * 0.62 * (o.level == null ? 0.8 : o.level), o.liquid, o.alpha == null ? 0.5 : o.alpha); }
    K.cyl(r * 0.52, h * 0.12, 'plastic', { in: g, at: [0, 0, h * 0.885], m: { color: o.cap || '#2B4C8C', roughness: 0.5 } }); for (let i = 0; i < 24; i++) K.box([0.0008, 0.0012, h * 0.10], 'plastic', { in: g, at: [r * 0.525 * Math.cos(i / 24 * TAU), r * 0.525 * Math.sin(i / 24 * TAU), h * 0.945], rot: [0, 0, i / 24 * TAU], bevel: 0, cast: false, m: { color: o.cap || '#2B4C8C' } });
    const lh = h * 0.40, geo = new K.T.CylinderGeometry(r + 0.0014, r + 0.0014, lh, 40, 1, true, 0, 2.1).rotateX(Math.PI / 2), c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * lh / (2.1 * r)); const x = c.getContext('2d'), Wd = c.width, H = c.height;
    x.fillStyle = '#FBFAF5'; x.fillRect(0, 0, Wd, H); x.fillStyle = o.band || '#2B4C8C'; x.fillRect(0, 0, Wd, H * 0.13); x.fillStyle = INK; x.textBaseline = 'middle'; x.textAlign = 'left'; const wide = o.haz ? 0.62 : 0.90; let fs = H * 0.20; x.font = '700 ' + fs + 'px ' + F;
    const ws = String(o.name || '').split('|'); while (Math.max(...ws.map(t => x.measureText(t).width)) > Wd * wide && fs > 12) { fs -= 2; x.font = '700 ' + fs + 'px ' + F; } ws.forEach((t, i) => x.fillText(t, Wd * 0.05, H * (0.30 + i * 0.20))); if (o.sub) { x.fillStyle = '#4A5568'; x.font = '500 ' + H * 0.125 + 'px ' + F; String(o.sub).split('|').forEach((t, i) => x.fillText(t, Wd * 0.05, H * (0.34 + ws.length * 0.20 + i * 0.15), Wd * wide)); }
    if (o.haz) hazard(x, Wd * 0.82, H * 0.52, Wd * 0.17, o.haz);
    const t = new K.T.CanvasTexture(c); t.colorSpace = K.T.SRGBColorSpace; t.anisotropy = 8; K.sc.trash.push(t); const m = K.mesh(geo, 'paper', { in: g, at: [0, 0, h * 0.34], rot: [0, 0, -1.05 + (o.turn || 0)], cast: false, m: { map: t, color: '#FFFFFF', roughness: 0.6, side: K.T.FrontSide }, order: 5 }); void m;
    K.contact(r * 1.5, { in: g }); return g;
  };
  A.goggles = (K, o) => {                                    // splash goggles, lying on the bench
    const g = K.group(o); g.scale.setScalar(0.85); const T = K.T, P = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU, cx = 0.066 * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.72), cy = 0.030 * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.72) - (Math.abs(cx) < 0.016 && Math.sin(a) < 0 ? -0.013 * (1 - Math.abs(cx) / 0.016) : 0); P.push([cx, 0.034 - 0.10 * cx * cx / 0.01 * 0.12, cy + 0.034]); } P.pop();
    K.tube(P, 0.0042, 'rubber', { in: g, closed: true, steps: 120, m: { color: '#2D6FC0', roughness: 0.55 } }); K.tube(P.map(q => [q[0] * 1.03, q[1] + 0.030, q[2] * 1.02]), 0.0036, 'rubber', { in: g, closed: true, steps: 120, m: { color: '#2D6FC0', roughness: 0.55 } });
    const V = [], I = []; P.forEach(q => { V.push(q[0], q[1], q[2], q[0] * 1.03, q[1] + 0.030, q[2] * 1.02); }); const n = P.length; for (let i = 0; i < n; i++) { const a = 2 * i, b = 2 * ((i + 1) % n); I.push(a, b, a + 1, b, b + 1, a + 1); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(V, 3)); ge.setIndex(I); ge.computeVertexNormals(); K.mesh(ge, 'glass', { in: g, order: 4, m: { color: '#BFD9F2', opacity: 0.35 } });
    const sh = new T.Shape(P.map(q => new T.Vector2(q[0], q[2]))), lens = new T.ShapeGeometry(sh, 12).rotateX(Math.PI / 2); K.mesh(lens, 'glass', { in: g, at: [0, 0.031, 0], order: 5, m: { color: '#CFE6F6', opacity: 0.20 } });
    K.tube([[-0.068, 0.05, 0.036], [-0.082, 0.075, 0.022], [-0.05, 0.115, 0.004], [0.02, 0.125, 0.004], [0.07, 0.095, 0.006], [0.068, 0.05, 0.036]], 0.0042, 'rubber', { in: g, steps: 90, m: { color: '#23262B' } }).scale.z = 1; K.contact(0.075, { in: g, at: [0, 0.05, 0] }); return g;
  };
  A.tray = (K, w, d, o) => {                                 // a shallow plastic spill tray, open on top
    const g = K.group(o), h = o && o.h || 0.014, t = 0.003, m = { color: o && o.colour || '#F1F3F4', roughness: 0.45 }; K.box([w, d, t], 'plastic', { in: g, at: [0, 0, t / 2], m, bevel: 0.001 }); [[w, t, 0, -d / 2], [w, t, 0, d / 2], [t, d, -w / 2, 0], [t, d, w / 2, 0]].forEach(q => K.box([q[0] + t, q[1] + (q[1] > t ? t : 0), h], 'plastic', { in: g, at: [q[2], q[3], h / 2], m, bevel: 0.0013 })); g.top = t; return g;
  };
  A.mat = (K, w, d, o) => { const g = K.group(o); K.box([w, d, 0.006], 'matt', { in: g, at: [0, 0, 0.003], m: { color: '#9FA6A3', roughness: 0.96, bumpMap: K.tex.grainBump(), bumpScale: 0.8 }, bevel: 0.0012 }); g.top = 0.006; return g; };   // heat-proof mat
  A.dropper = (K, o) => { const g = K.group(o), v = K.vessel([[0.0006, 0], [0.0009, 0.018], [0.0034, 0.026], [0.0034, 0.085]], { in: g, t: 0.0007, lip: false }); K.lathe([[0.0044, 0.080], [0.0052, 0.084], [0.0072, 0.096], [0.0078, 0.112], [0.0055, 0.124], [0, 0.127]], 'rubber', { in: g, m: { color: o.bulb || '#B5322E' } }); g.v = v; g.fill = (z, c, a) => v.fill(z, c, a); return g; };

  /* ---------- to catch a gas ---------- */
  A.bung = (K, r, o) => { const g = K.group(o); K.lathe([[0, -0.012], [r * 0.90, -0.012], [r * 1.12, 0.010], [r * 1.10, 0.012], [0, 0.012]], 'rubber', { in: g, m: { color: o && o.colour || '#5B6068', roughness: 0.8 } }); return g; };
  /* a bent glass or rubber tube; .pts for a caller who wants gas to run along it */
  A.pipe = (K, pts, r, o) => { const g = K.group(o); K.tube(pts, r, o && o.rubber ? 'rubber' : 'glass', { in: g, order: 4, steps: pts.length * 22, m: o && o.rubber ? { color: o.colour || '#C9A46A', roughness: 0.6 } : { opacity: 0.26, color: '#DDEFF2', userData: { rim: 0.9 } } }); g.curve = new K.T.CatmullRomCurve3(pts.map(p => new K.T.Vector3(...p)), false, 'catmullrom', 0.4); return g; };
  /* a balloon over a neck: .blow(volume in m³) — a limp skin, then a pear, then a ball, at its true size */
  A.balloon = (K, o) => {
    const T = K.T, g = K.group(o), nr = o.neck || 0.012, N = 40, M = 30, geo = new T.LatheGeometry(Array.from({ length: N + 1 }, (_, i) => new T.Vector2(0.01, i * 0.001)), M).rotateX(Math.PI / 2), c = o.colour || '#E8453C';
    const m = K.mesh(geo, 'rubber', { in: g, m: { color: c, roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.25, transparent: true, opacity: 0.93, side: T.DoubleSide } }); m.castShadow = true; m.renderOrder = 4; let last = -1;
    K.lathe([[nr * 1.02, -0.012], [nr * 1.18, -0.013], [nr * 1.20, -0.010], [nr * 1.08, -0.008]], 'rubber', { in: g, m: { color: c, side: T.DoubleSide } });
    g.top = 0; g.blow = (V, sway) => { V = Math.max(2e-6, V); m.rotation.set((sway || 0) * 0.5, sway || 0, 0); if (Math.abs(V - last) < last * 0.004) return g; last = V;
      const flat = clamp(1 - V / 60e-6, 0, 1), R = Math.cbrt(3 * V / (4 * Math.PI)), H = nr * 0.6 + 2 * R * (1.10 + 0.12 * (1 - flat)), L = Math.max(H, 0.052 * flat + H * (1 - flat)), P = geo.attributes.position, prof = []; for (let i = 0; i <= N; i++) { const u = i / N, b = Math.sin(Math.PI * Math.pow(u, 0.80)), bal = R * Math.pow(Math.max(0, b), u > 0.42 ? 0.5 : 0.5 + 0.35 * (1 - u / 0.42)), neck = nr * 1.05 * Math.pow(1 - u, flat > 0 ? 0.35 : 3) + 0.0; prof.push([u >= 1 ? 0 : Math.max(bal, neck * (1 - smooth(0.0, 0.42, u) * (1 - flat * 0.75))), -0.012 + 0.012 * Math.min(1, u * 8) + u * L]); }
      for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const a = j / M * TAU, k = j * (N + 1) + i, u = i / N, sq = 1 - 0.62 * flat * smooth(0.12, 0.6, u), drop = flat * smooth(0.35, 1, u); P.setXYZ(k, prof[i][0] * Math.sin(a) * (1 + 0.25 * flat) + drop * 0.030, -prof[i][0] * Math.cos(a) * sq, prof[i][1] - drop * drop * 0.030); } P.needsUpdate = true; geo.computeVertexNormals(); g.top = L; g.R = R; return g; };
    g.blow(2e-6); return g;
  };
  /* a 100 mL gas syringe lying in a cradle, nozzle at `at`, plunger to +X; .read(mL) */
  A.syringe = (K, o) => {
    const g = K.group(o), L = 0.150, r = 0.0165; K.lathe([[0.0022, 0], [0.0022, 0.016], [r, 0.022], [r, 0.022 + L], [r * 1.35, 0.024 + L], [r * 1.35, 0.027 + L]], 'glass', { in: g, dir: [1, 0, 0], order: 4, m: { opacity: 0.16, userData: { rim: 0.8 } } });
    const pl = K.group({ in: g }); K.cyl(r * 0.955, 0.012, 'ceramic', { in: pl, at: [0, 0, 0], dir: [1, 0, 0], m: { color: '#F3F4F4' } }); K.cyl(r * 0.80, L + 0.018, 'ceramic', { in: pl, at: [0.012, 0, 0], dir: [1, 0, 0], m: { color: '#E9EBEC' } }); K.cyl(r * 1.1, 0.006, 'ceramic', { in: pl, at: [L + 0.030, 0, 0], dir: [1, 0, 0] });
    const s = K.screen(L * 0.94, 0.015, { in: g, at: [0.022 + L * 0.47, -r * 1.02, r * 0.10], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false, clear: true }); s.paint('s', (x, Wd, H) => { x.fillStyle = '#0E1420'; x.textAlign = 'center'; x.textBaseline = 'top'; for (let v = 0; v <= 100; v += 2) { const u = Wd * (v / 100) * 0.985 + 6, b = v % 10 === 0; x.fillRect(u - 2, 0, 4, H * (b ? 0.46 : 0.26)); if (v % 20 === 0) { x.font = '700 ' + H * 0.50 + 'px ' + F; x.fillText(String(v), clamp(u, 20, Wd - 38), H * 0.49); } } }); s.renderOrder = 6;
    [0.05, 0.15].forEach(u => { K.box([0.012, 0.030, 0.006], 'plastic', { in: g, at: [u, 0, -r - 0.004], m: { color: '#3B4654' } }); K.box([0.008, 0.010, o.stand || 0.06], 'plastic', { in: g, at: [u, 0, -r - 0.006 - (o.stand || 0.06) / 2], m: { color: '#3B4654' } }); K.box([0.03, 0.06, 0.006], 'plastic', { in: g, at: [u, 0, -r - 0.006 - (o.stand || 0.06) + 0.003], m: { color: '#3B4654' } }); });
    g.read = mL => { pl.position.x = 0.023 + L * 0.925 * clamp(mL, 0, 104) / 100; return g; }; g.read(0); return g;
  };

  /* ---------- to heat and to burn ---------- */
  A.tripod = (K, h, o) => { const g = K.group(o), r = o && o.r || 0.055; K.mesh(new K.T.TorusGeometry(r, 0.0028, 10, 60), 'castIron', { in: g, at: [0, 0, h] }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; K.rod([r * Math.cos(a), r * Math.sin(a), h], [r * 1.28 * Math.cos(a), r * 1.28 * Math.sin(a), 0], 0.0026, 'castIron', { in: g }); } g.top = h + 0.0028; return g; };
  A.gauze = (K, w, o) => { const g = K.group(o), n = 26, W1 = K.swarm(2 * n, new K.T.CylinderGeometry(0.00034, 0.00034, w, 5), 'steel', { in: g, m: { color: '#9AA0A6' } }), T = K.T, qx = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI / 2), qy = new T.Quaternion(); for (let i = 0; i < n; i++) { const u = (i / (n - 1) - 0.5) * w; W1.at(i, 0, u, 0.0005, 1, qx); W1.at(n + i, u, 0, 0.0009, 1, qy); } W1.done(); K.cyl(w * 0.34, 0.0016, 'matt', { in: g, at: [0, 0, 0.0004], m: { color: '#EDEDE8' } }); g.top = 0.002; return g; };
  A.dish = (K, r, o) => K.group(o).add(K.lathe([[0, 0.002], [r * 0.45, 0.002], [r * 0.80, r * 0.24], [r, r * 0.56], [r * 1.05, r * 0.56], [r * 0.86, r * 0.20], [r * 0.50, 0], [0, 0]].reverse(), 'ceramic', { m: { side: K.T.DoubleSide } }));   // evaporating dish
  A.crucible = (K, r, h, o) => { const g = K.group(o); K.lathe([[0, 0], [r * 0.52, 0], [r * 0.80, h * 0.35], [r, h * 0.9], [r * 1.03, h], [r * 0.95, h], [r * 0.90, h * 0.88], [r * 0.72, h * 0.38], [r * 0.46, h * 0.08], [0, h * 0.08]], 'ceramic', { in: g, m: { side: K.T.DoubleSide } }); return g; };
  A.tongs = (K, a, b, o) => { const g = K.group(o), T = K.T, d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = new T.Vector3().crossVectors(d, new T.Vector3(0, 0, 1)).normalize(), P = (u, s) => [lerp(a[0], b[0], u) + n.x * s, lerp(a[1], b[1], u) + n.y * s, lerp(a[2], b[2], u) + n.z * s]; [1, -1].forEach(q => K.tube([P(0, 0.0012 * q), P(0.10, 0.010 * q), P(0.30, 0.004 * q), P(0.38, -0.002 * q), P(0.7, -0.012 * q), P(0.96, -0.022 * q)], 0.0021, 'steel', { in: g, steps: 60 })); K.cyl(0.004, 0.008, 'chrome', { in: g, at: P(0.37, 0) }); [1, -1].forEach(q => { const c = P(1, -0.024 * q); K.mesh(new T.TorusGeometry(0.011, 0.0021, 8, 28), 'steel', { in: g, at: c, dir: [n.x * 0.2, n.y * 0.2, 1] }); }); return g; };
  /* a wooden splint held at `at` along dir; .fire(flame 0–1, ember 0–1, t) */
  A.splint = (K, o) => {
    const g = K.group(o), len = o.len || 0.13; K.box([0.0036, 0.0018, len], 'wood', { in: g, at: [0, 0, len / 2], bevel: 0.0003 }); const ch = K.box([0.0038, 0.0020, 0.012], 'matt', { in: g, at: [0, 0, 0.005], bevel: 0.0004, m: { color: '#17130F', emissive: '#FF4A0A', emissiveIntensity: 0 } }), fl = A.flame(K, { in: g, h: 0.034, r: 0.0055 }), gl = K.glow('#FF7A2A', 0.03, { in: g, alpha: 0 });
    g.fire = (f, e, t) => { fl.set(f, t); ch.material.emissiveIntensity = 3.2 * e * (0.85 + 0.15 * Math.sin(t * 9)); gl.material.opacity = 0.55 * e + 0.25 * f; return g; }; g.flameObj = fl; g.fire(0, 0, 0); return g;
  };
  /* a small yellow flame that always points up in the world, whatever holds it */
  A.flame = (K, o) => {
    const T = K.T, g = K.group(o), h = o.h || 0.04, r = o.r || 0.006, mk = (R, H, c, a, ord) => K.lathe([[0, -0.1 * H], [R * 0.75, 0.02 * H], [R, 0.22 * H], [R * 0.80, 0.46 * H], [R * 0.36, 0.78 * H], [0, H]], new T.MeshBasicMaterial({ color: c, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, side: T.DoubleSide }), { in: g, cast: false, order: ord, seg: 24 });
    const a = mk(r, h, o.colour || '#FF9A2E', 0.55, 6), b = mk(r * 0.62, h * 0.72, o.core || '#FFE9A8', 0.75, 7), c = mk(r * 0.55, h * 0.22, '#3E6BFF', 0.5, 7), l = o.light === false ? null : K.lamp(o.lamp || '#FFB65C', 0, { in: g, at: [0, 0, h * 0.5] }), q = new T.Quaternion();
    g.set = (p, t) => { g.visible = p > 0.01; if (!g.visible) { if (l) l.intensity = 0; return g; } if (g.parent) { g.parent.getWorldQuaternion(q); g.quaternion.copy(q.invert()); } const w = 1 + 0.07 * Math.sin(t * 23) + 0.05 * Math.sin(t * 41 + 1); a.scale.set(0.55 + 0.45 * p, 0.55 + 0.45 * p, (0.3 + 0.7 * p) * w); b.scale.set(0.55 + 0.45 * p, 0.55 + 0.45 * p, (0.3 + 0.7 * p) * (2 - w)); c.scale.setScalar(0.5 + 0.5 * p); a.rotation.y = 0.05 * Math.sin(t * 7); if (l) l.intensity = p * (o.power || 0.03) * w; return g; }; g.set(0, 0); return g;
  };

  /* ---------- solids to react ---------- */
  A.powder = (K, r, h, colour, o) => { const T = K.T, geo = new T.CircleGeometry(r, 72, 0, TAU), g0 = new T.PlaneGeometry(2 * r, 2 * r, 60, 60), P = g0.attributes.position; void geo; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), m = Math.max(Math.abs(x), Math.abs(y)), d = Math.hypot(x, y) || 1, X = x / d * m, Y = y / d * m, u = m / r; P.setXYZ(i, X * (1 + 0.05 * Math.sin(5 * Math.atan2(y, x) + r * 900)), Y * (1 + 0.05 * Math.cos(4 * Math.atan2(y, x))), Math.max(0, h * (Math.pow(Math.max(0, 1 - u), 0.85) + 0.05 * (hsh(i, 3) - 0.5) * (1 - u) * 2 + 0.06 * Math.sin(X / r * 7) * Math.cos(Y / r * 6) * (1 - u)))); } g0.computeVertexNormals(); const m = K.mesh(g0, 'matt', Object.assign({ m: Object.assign({ color: colour, roughness: 0.97, bumpMap: K.tex.grainBump(), bumpScale: 1.3 }, o && o.m) }, o, { m: Object.assign({ color: colour, roughness: 0.97, bumpMap: K.tex.grainBump(), bumpScale: 1.3 }, o && o.m) })); return m; };
  /* loose crystals in a low pile: kind 'cube' (salt, sugar) or 'slant' (copper sulfate). .grow(0…1), .tint(i, colour) */
  A.crystals = (K, n, r, size, colour, o) => {
    o = o || {}; const T = K.T, geo = o.kind === 'slant' ? (() => { const b = new T.BoxGeometry(size, size * 0.72, size * 1.25), P = b.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) + 0.34 * P.getZ(i), P.getY(i) + 0.22 * P.getX(i), P.getZ(i)); b.computeVertexNormals(); return b.toNonIndexed ? b.toNonIndexed() : b; })() : new T.RoundedBoxGeometry(size, size, size, 1, size * 0.08);
    geo.computeVertexNormals(); const sw = K.swarm(n, geo, o.mat || 'gloss', { in: o.in, at: o.at, m: Object.assign({ color: o.mat ? undefined : '#FFFFFF', roughness: 0.18 }, o.m) }), e = new T.Euler(), q = new T.Quaternion(); if (sw.material.color && !o.keep) sw.material.color.set('#FFFFFF');
    sw.P = []; for (let i = 0; i < n; i++) { const u = Math.sqrt((i + 0.5) / n), a = i * 2.39996 + hsh(i, 1), rr = r * u * (0.92 + 0.16 * hsh(i, 2)), top = (o.h || size * 1.5) * (1 - u * u); sw.P.push([rr * Math.cos(a), rr * Math.sin(a), size * 0.5 + top * hsh(i, 5), [hsh(i, 6) * 6, hsh(i, 7) * 6, hsh(i, 8) * 6], 0.7 + 0.6 * hsh(i, 9)]); sw.tint(i, colour); }
    sw.grow = k => { sw.P.forEach((p, i) => { e.set(...p[3]); q.setFromEuler(e); const s = Math.max(1e-4, k * p[4]); sw.at(i, p[0], p[1], p[2] * (0.4 + 0.6 * k), s, q); }); sw.done(); return sw; }; sw.grow(1); return sw;
  };
  /* a strip of metal ribbon, loosely curled: pts, width; .left(0…1) shows the first part of it */
  A.ribbon = (K, pts, w, o) => {
    const T = K.T, c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n = 120, V = [], I = [], U = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n), t = c.getTangent(i / n), s = new T.Vector3().crossVectors(t, new T.Vector3(...(o && o.up || [0, 0, 1]))).normalize(), k = 0.0002 * Math.sin(i * 1.7); V.push(p.x + s.x * w / 2, p.y + s.y * w / 2, p.z + s.z * w / 2 + k, p.x - s.x * w / 2, p.y - s.y * w / 2, p.z - s.z * w / 2 - k); U.push(i / 8, 0, i / 8, 1); if (i < n) I.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = K.mesh(g, 'aluminium', Object.assign({}, o, { m: Object.assign({ color: '#B9BFC6', roughness: 0.38, side: T.DoubleSide }, o && o.m) })); m.left = u => { g.setDrawRange(0, Math.round(clamp(u, 0, 1) * n) * 6); return c.getPoint(clamp(u, 0, 1)); }; m.curve = c; return m;
  };
  /* steel wool: thousands of fine curled wires in a loose pad of half-sizes a × b × c. .burn(i → [colour, glow]) */
  A.wool = (K, n, R, o) => {
    const T = K.T, arc = new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-0.5, 0, 0), new T.Vector3(0, 0.62, 0.18), new T.Vector3(0.5, 0, 0)), 9, o.wire || 0.012, 4, false), sw = K.swarm(n, arc, 'iron', { in: o.in, at: o.at, m: { color: '#FFFFFF', roughness: 0.34, metalness: 0.85 } }), e = new T.Euler(), q = new T.Quaternion(); sw.P = [];
    for (let i = 0; i < n; i++) { const a = TAU * hsh(i, 1), z = 2 * hsh(i, 2) - 1, d = Math.cbrt(hsh(i, 3)), s = Math.sqrt(1 - z * z), lump = 1 + 0.16 * Math.sin(a * 3 + z * 4) + 0.10 * Math.sin(a * 7 - z * 5); const p = [R[0] * d * s * Math.cos(a) * lump, R[1] * d * s * Math.sin(a) * lump, R[2] * d * z * lump]; e.set(hsh(i, 4) * 6.28, (hsh(i, 5) - 0.5) * 1.5, hsh(i, 6) * 6.28); q.setFromEuler(e); const k = (o.size || 0.014) * (0.6 + 0.9 * hsh(i, 7)); sw.P.push(p); sw.at(i, p[0], p[1], p[2], k, q); sw.tint(i, '#AEB4BC'); } sw.done(); return sw;
  };
  A.nail = (K, len, o) => { const r = len * 0.026; return K.lathe([[0, 0], [r, len * 0.09], [r, len * 0.965], [r * 2.4, len * 0.978], [r * 2.4, len], [0, len]], 'steel', Object.assign({ seg: 24, m: { color: '#A9AFB6', roughness: 0.36 } }, o)); };
  A.magnet = (K, o) => { const g = K.group(o), L = o.len || 0.07; K.box([L / 2, 0.014, 0.010], 'gloss', { in: g, at: [-L / 4, 0, 0], m: { color: '#C9242C' }, bevel: 0.001 }); K.box([L / 2, 0.014, 0.010], 'gloss', { in: g, at: [L / 4, 0, 0], m: { color: '#2456B8' }, bevel: 0.001 }); [['N', -1], ['S', 1]].forEach(q => { const s = K.screen(0.010, 0.010, { in: g, at: [q[1] * L * 0.40, 0, 0.0053], px: 128, lit: false, clear: true }); s.paint(q[0], (x, Wd, H) => { x.fillStyle = '#FFF'; x.font = '700 ' + H * 0.85 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q[0], Wd / 2, H * 0.54); }); }); return g; };

  /* ---------- the bench of the case ---------- */
  /* the evidence from Bench 4 under its glass dome. o = { r, in the dish: colour } .lift(m) */
  A.dome = (K, o) => {
    const g = K.group(o), r = o.r || 0.045, h = r * 1.9; K.cyl(r * 1.28, 0.008, 'wood', { in: g, m: { color: '#A9743F' }, bevel: 0.002 }); K.lathe([[0, 0.008], [r * 0.62, 0.008], [r * 0.80, 0.017], [r * 0.83, 0.017], [r * 0.66, 0.0095], [0, 0.0095]], 'glass', { in: g, order: 3, m: { opacity: 0.22 } }); g.heap = A.powder(K, r * 0.50, r * 0.17, o.colour || '#F4F3EE', { in: g, at: [0, 0, 0.0096] });
    const d = K.group({ in: g, at: [0, 0, 0.008] }), P = [[r * 1.08, 0], [r * 1.08, h * 0.52]]; for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI / 2; P.push([r * 1.08 * Math.cos(a), h * 0.52 + r * 1.0 * Math.sin(a)]); } K.lathe(P, 'glass', { in: d, order: 5, m: { opacity: 0.08, userData: { rim: 0.75 } } }); K.sphere(r * 0.16, 'glass', { in: d, at: [0, 0, h * 0.52 + r * 1.14], order: 5, m: { opacity: 0.3 } });
    const t = K.screen(r * 1.5, r * 0.44, { in: g, at: [0, -r * 1.30, r * 0.20], rot: [Math.PI / 2 - 0.35, 0, 0], px: 420, lit: false }); t.paint('t', (x, W1, H) => { x.fillStyle = '#F6D64A'; x.fillRect(0, 0, W1, H); x.fillStyle = INK; x.font = '800 ' + H * 0.62 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('BENCH 4', W1 / 2, H * 0.55, W1 * 0.92); });
    g.bare = () => { d.visible = false; return g; }; g.glass = d; g.lift = z => { d.position.z = 0.008 + z; d.position.x = z * 0.9; d.rotation.y = z * 1.4; return g; }; K.contact(r * 1.8, { in: g }); return g;
  };
  /* a sleeve packed with crushed ice that slides over a tube; its origin is its lower edge */
  A.iceJacket = (K, r, h, o) => {
    const g = K.group(o), T = K.T, R = r * 2.3; K.lathe([[r * 1.15, 0], [R, 0], [R, h], [r * 1.15, h], [r * 1.15, h - 0.001], [R - 0.001, h - 0.001], [R - 0.001, 0.001], [r * 1.15, 0.001]], 'glass', { in: g, order: 5, m: { color: '#BFE4FA', opacity: 0.16, userData: { rim: 0.8 } } });
    const n = 90, sw = K.swarm(n, new T.RoundedBoxGeometry(0.0085, 0.0085, 0.0085, 2, 0.0016), 'ice', { in: g, order: 4, m: { color: '#D8F0FF', opacity: 0.55, userData: { rim: 0.5 } } }), q = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < n; i++) { const a = i * 2.39996, rr = r * 1.15 + 0.005 + (R - r * 1.15 - 0.010) * hsh(i, 1); e.set(hsh(i, 2) * 6, hsh(i, 3) * 6, 0); q.setFromEuler(e); sw.at(i, rr * Math.cos(a), rr * Math.sin(a), 0.006 + (h - 0.012) * ((i + 0.5) / n), 0.75 + 0.5 * hsh(i, 4), q); } sw.done();
    K.keep(g, 0.001, 0.001, 0.001); return g;
  };
  /* a heat lamp's head: spun reflector, glowing bulb; origin at the bulb; .power(0–1) */
  A.lampHead = (K, o) => {
    const g = K.group(o); K.lathe([[0.006, 0.050], [0.012, 0.048], [0.020, 0.040], [0.034, 0.018], [0.042, -0.010], [0.0435, -0.010], [0.036, 0.018], [0.022, 0.0415], [0.013, 0.050], [0.006, 0.052]], 'aluminium', { in: g, m: { side: K.T.DoubleSide, color: '#C9CDD2' } }); K.cyl(0.013, 0.030, 'plastic', { in: g, at: [0, 0, 0.049], m: { color: '#2A2F38' } });
    const b = K.sphere(0.016, 'gloss', { in: g, at: [0, 0, 0.014], m: { color: '#7A1C10', emissive: '#FF4A14', emissiveIntensity: 0 } }), l = K.lamp('#FF8A4A', 0, { in: g, at: [0, 0, -0.02] }), gl = K.glow('#FF7A3A', 0.10, { in: g, at: [0, 0, 0.0], alpha: 0 }); g.power = p => { b.material.emissiveIntensity = 2.4 * p; l.intensity = 0.05 * p; gl.material.opacity = 0.30 * p; return g; }; g.power(0); return g;
  };
  /* a steel bar, hot at one end, with its temperatures printed on it: lo at x = 0, hi at x = len. .x(T) */
  A.meltBar = (K, len, lo, hi, o) => {
    const g = K.group(o), H = 0.034; K.box([len + 0.02, 0.040, H], 'plastic', { in: g, at: [len / 2, 0.004, H / 2], m: { color: '#3B4654' }, bevel: 0.003 }); K.box([len, 0.026, 0.004], 'steel', { in: g, at: [len / 2, 0.008, H + 0.002], bevel: 0.0006, m: { roughness: 0.22 } });
    const s = K.screen(len, 0.012, { in: g, at: [len / 2, -0.0105, H + 0.0004], px: 1600, lit: false }); s.paint('s', (x, W1, h) => { const gr = x.createLinearGradient(0, 0, W1, 0); gr.addColorStop(0, '#DCE6F2'); gr.addColorStop(0.5, '#F4D9A0'); gr.addColorStop(1, '#EE8A5E'); x.fillStyle = gr; x.fillRect(0, 0, W1, h); x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + h * 0.60 + 'px ' + F; for (let T = lo; T <= hi; T += 10) { const u = (T - lo) / (hi - lo) * W1; x.fillRect(u - 1.5, 0, 3, h * (T % 50 ? 0.16 : 0.26)); if (T % 50 === 0) x.fillText(T + '°', clamp(u, 40, W1 - 40), h * 0.62); } });
    g.top = H + 0.004; g.x = T => (T - lo) / (hi - lo) * len; return g;
  };
  A.spoon = (K, o) => { const g = K.group(o); K.lathe([[0, -0.0040], [0.0045, -0.0034], [0.0078, -0.0008], [0.0084, 0.0006], [0.0076, 0], [0.0042, -0.0026], [0, -0.0032]], 'steel', { in: g, m: { side: K.T.DoubleSide } }).scale.set(1.25, 0.85, 1); K.tube([[0.008, 0, 0.0004], [0.03, 0, 0.008], [0.09, 0, 0.020]], 0.0016, 'steel', { in: g }); g.load = A.powder(K, 0.0072, 0.0036, '#F4F3EE', { in: g, at: [0, 0, -0.0012] }); return g; };

  /* ---------- what a reaction makes ---------- */
  /* bubbles rising through a liquid. where(i, k) → [x, y] start; o = { z0, r } .step(t, rate 0…1, top) */
  A.fizz = (K, n, o) => {
    const sw = K.swarm(n, 1, 'glass', { in: o.in, at: o.at, seg: 14, cast: false, order: 5, m: { opacity: 0.16, color: '#F4FBFF', userData: { rim: 1.1 } } }); sw.renderOrder = 5;
    sw.step = (t, rate, top, spread) => { let j = 0; const R = spread == null ? o.r : spread; for (let i = 0; i < n; i++) { if (hsh(i, 2) > rate) continue; const sp = 0.7 + 0.7 * hsh(i, 3), h = Math.max(0.002, top - (o.z0 || 0.003)), T0 = h / ((o.speed || 0.05) * sp), k = t / T0 + hsh(i, 4), c = Math.floor(k), u = k - c, s = (o.size || 0.0012) * (0.45 + 0.75 * hsh(i + c, 5)) * (0.75 + 0.45 * u), at = o.where ? o.where(i, c) : [R * Math.sqrt(hsh(i + c * 7, 6)) * Math.cos(TAU * hsh(i + c * 3, 7)), R * Math.sqrt(hsh(i + c * 7, 6)) * Math.sin(TAU * hsh(i + c * 3, 7)), 0]; sw.at(j++, at[0] + 0.0012 * Math.sin(t * 7 + i), at[1] + 0.0012 * Math.cos(t * 6 + i), (o.z0 || 0.003) + (at[2] || 0) + (h - (at[2] || 0)) * u, s); } sw.done(j); return sw; }; sw.step(0, 0, 0.01); return sw;
  };
  /* a head of foam: packed bubbles from z to z + h across a vessel; rAt(z) is the wall */
  A.foam = (K, n, o) => { const sw = K.swarm(n, 1, 'glass', { in: o.in, at: o.at, seg: 14, cast: false, order: 6, m: { opacity: 0.34, color: '#FFFFFF', userData: { rim: 0.75 } } }); sw.set = (z, h, rAt, t) => { let j = 0; if (h > 0.0004) for (let i = 0; i < n; i++) { const u = Math.pow(hsh(i, 1), 0.8), zz = z + h * u, s = (o.size || 0.0022) * (0.45 + 0.9 * hsh(i, 2)), R = Math.max(0, rAt(zz) - s * 1.05), rr = R * Math.sqrt(hsh(i, 3)), a = TAU * hsh(i, 4) + 0.05 * Math.sin((t || 0) * 0.9 + i); sw.at(j++, rr * Math.cos(a), rr * Math.sin(a), zz, s); } sw.done(j); return sw; }; sw.set(0, 0, () => 0.01); return sw; };
  /* grains that hang in a liquid and sink: .step(t, how many 0…1, top, settled 0…1) */
  A.flakes = (K, n, o) => { const sw = K.swarm(n, new K.T.IcosahedronGeometry(1, 0), 'matt', { in: o.in, at: o.at, cast: false, m: { color: o.colour || '#FFFFFF', roughness: 0.9 } }); sw.step = (t, k, top, settled) => { const m = Math.round(n * clamp(k, 0, 1)); for (let i = 0; i < m; i++) { const R = o.r * 0.95 * Math.sqrt(hsh(i, 1)), a = TAU * hsh(i, 2) + t * 0.10 * (hsh(i, 3) - 0.5), down = smooth(0, 1, clamp(settled * 1.6 - hsh(i, 4) * 0.6, 0, 1)), z = lerp((o.z0 || 0.003) + (top - (o.z0 || 0.003)) * hsh(i, 5), (o.z0 || 0.003) + 0.002 * hsh(i, 6), down); sw.at(i, R * Math.cos(a), R * Math.sin(a), z + 0.0006 * Math.sin(t * 1.1 + i) * (1 - down), (o.size || 0.0006) * (0.5 + hsh(i, 7))); } sw.done(m); return sw; }; sw.step(0, 0, 0.01, 0); return sw; };
  /* ---------- 7B-2: everything that weighs ---------- */
  /* a big school balance with a square pan and two lines of display: the total, and the change since the start. .show(total, change) */
  A.scale = (K, o) => {
    const g = K.group(o), P = o && o.pan || 0.24; K.box([P + 0.05, P + 0.09, 0.040], 'plastic', { in: g, at: [0, -0.022, 0.024], m: { color: '#ECEAE4', roughness: 0.45 }, bevel: 0.008 }); K.box([P, P, 0.005], 'steel', { in: g, at: [0, 0, 0.0525], bevel: 0.0018 }); K.box([P * 0.4, P * 0.4, 0.010], 'plastic', { in: g, at: [0, 0, 0.0465], m: { color: '#2B3444' } });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(q => K.cyl(0.010, 0.006, 'rubber', { in: g, at: [q[0] * P * 0.5, q[1] * P * 0.5 - 0.02, 0] }));
    const f = K.group({ in: g, at: [0, -(P + 0.09) / 2 - 0.056, 0.004] }); f.rotation.x = -0.50; K.box([P * 0.92, 0.024, 0.036], 'plastic', { in: g, at: [0, -(P + 0.09) / 2 - 0.020, 0.022], m: { color: '#DAD7CE', roughness: 0.5 }, bevel: 0.003 }); K.box([P * 0.92, 0.012, 0.070], 'plastic', { in: f, at: [0, 0, 0.032], m: { color: '#DAD7CE', roughness: 0.5 }, bevel: 0.004 }); const s = K.screen(P * 0.86, 0.060, { in: f, at: [0, -0.0064, 0.033], rot: [Math.PI / 2, 0, 0], px: 1100 }); K.keep(f, P * 0.92, 0.02, 0.07);
    g.top = 0.055; g.show = (tot, ch, col) => s.paint(tot + ch + col, (x, W, H) => { x.fillStyle = '#0A1512'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.fillStyle = '#8FB8A6'; x.font = '600 ' + H * 0.17 + 'px ' + F; x.textAlign = 'left'; x.fillText('total', W * 0.03, H * 0.20); x.fillText('change since the start', W * 0.45, H * 0.20); x.font = '700 ' + H * 0.56 + 'px "IBM Plex Mono",monospace'; x.fillStyle = '#7CF0B0'; x.fillText(tot, W * 0.03, H * 0.64, W * 0.37); x.fillStyle = col || '#FFD98A'; x.fillText(ch, W * 0.45, H * 0.63, W * 0.42); x.font = '600 ' + H * 0.24 + 'px ' + F; x.fillText('g', W * 0.90, H * 0.67); x.strokeStyle = 'rgba(143,184,166,.35)'; x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.42, H * 0.1); x.lineTo(W * 0.42, H * 0.9); x.stroke(); });
    K.contact(P * 0.8, { in: g }); return g;
  };
  /* THE WALL: a clear, stiff, open-bottomed box of side s with brass edges and a handle; .set(height of its rim above its seat) */
  A.wall = (K, s, o) => {
    const g = K.group(o), t = 0.003, b = K.group({ in: g }), T = K.T, h = o && o.h || s, pane = (w, d, hh, at) => K.box([w, d, hh], 'glass', { in: b, at, bevel: 0, order: 7, m: { side: T.FrontSide, opacity: 0.055, color: '#CFE9F2', userData: { rim: 0.35 } } });
    pane(s, t, h, [0, -s / 2, h / 2]); pane(s, t, h, [0, s / 2, h / 2]); pane(t, s, h, [-s / 2, 0, h / 2]); pane(t, s, h, [s / 2, 0, h / 2]); pane(s, s, t, [0, 0, h]);
    const e = (a, c) => K.rod(a, c, 0.0024, 'brass', { in: b }), q = s / 2; [[-q, -q], [q, -q], [q, q], [-q, q]].forEach((p, i, L) => { const n = L[(i + 1) % 4]; e([p[0], p[1], 0], [p[0], p[1], h]); e([p[0], p[1], h], [n[0], n[1], h]); e([p[0], p[1], 0.002], [n[0], n[1], 0.002]); }); K.tube([[-0.03, 0, h], [-0.03, 0, h + 0.022], [0.03, 0, h + 0.022], [0.03, 0, h]], 0.0032, 'brass', { in: b, tension: 0.1, steps: 60 });
    g.set = z => { b.position.z = z; return g; }; g.body = b; return g;
  };
  /* a 500 mL fizzy-drink bottle: clear plastic, five-lobed foot, a screw cap that lifts off. .cap(0 shut … 1 off) */
  A.pet = (K, o) => {
    const g = K.group(o), v = K.vessel([[0, 0.004], [0.020, 0.003], [0.030, 0.010], [0.0325, 0.022], [0.0325, 0.075], [0.0312, 0.085], [0.0325, 0.095], [0.0325, 0.138], [0.028, 0.160], [0.016, 0.182], [0.0118, 0.192], [0.0118, 0.212]], { in: g, t: 0.0006, m: { opacity: 0.09, userData: { rim: 0.62 } } }); g.v = v; for (let i = 0; i < 5; i++) K.sphere(0.0095, 'glass', { in: g, at: [0.019 * Math.cos(i * TAU / 5), 0.019 * Math.sin(i * TAU / 5), 0.0075], order: 4, m: { opacity: 0.12 } }); K.mesh(new K.T.TorusGeometry(0.0142, 0.0014, 8, 32), 'glass', { in: g, at: [0, 0, 0.196], order: 4, m: { opacity: 0.4 } });
    const c = K.group({ in: g }); K.cyl(0.0148, 0.016, 'plastic', { in: c, at: [0, 0, 0.200], m: { color: '#D23A2E' } }); for (let i = 0; i < 28; i++) K.box([0.0009, 0.0011, 0.013], 'plastic', { in: c, at: [0.0149 * Math.cos(i / 28 * TAU), 0.0149 * Math.sin(i / 28 * TAU), 0.2075], rot: [0, 0, i / 28 * TAU], bevel: 0, cast: false, m: { color: '#D23A2E' } });
    g.neck = 0.212; g.cap = u => { c.rotation.z = -u * 7; c.position.set(0.055 * smooth(0.35, 1, u), -0.02 * smooth(0.35, 1, u), 0.012 * smooth(0, 0.35, u) - 0.180 * smooth(0.55, 1, u)); return g; }; g.capGroup = c; return g;
  };
  /* gas you can see: soft violet wisps that pour from a mouth, slide down and spill over an edge. Each wisp is born at a set moment, so
     time may run either way. path(u, i) → [x, y, z] for age u; rate(t) → 0…1 how much was pouring at t; .step(t) */
  A.spill = (K, n, o) => {
    const T = K.T, S = []; for (let i = 0; i < n; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: K.tex.puff(), color: o.colour || '#B57BFF', transparent: true, depthWrite: false, opacity: 0 })); s.renderOrder = 8; (o.in || K.root).add(s); S.push(s); }
    const life = o.life || 6, g = { step(t, rate) { S.forEach((s, i) => { const k = (t / life - i / n), c = Math.floor(k), u = k - c, born = t - u * life, r = born > 0 ? clamp(rate(born), 0, 1) : 0; s.visible = r > 0.01; if (!s.visible) return; const p = o.path(u, i + c * 131); s.position.set(p[0], p[1], p[2]); s.scale.setScalar((o.size || 0.03) * (0.45 + 1.5 * u) * (0.6 + 0.4 * r)); s.material.opacity = (o.alpha || 0.4) * Math.sqrt(r) * Math.min(1, u * 9) * Math.pow(1 - u, 1.2); }); return g; } }; return g;
  };
  /* an oak and brass beam balance. Pans hang at ±arm. .tilt(degrees, left side down is +); .left and .right are groups at pan level */
  A.beam = (K, o) => {
    const g = K.group(o), a = o.arm || 0.17, h = o.h || 0.34, pr = o.pan || 0.055, T = K.T; K.box([0.30, 0.14, 0.022], 'wood', { in: g, at: [0, 0, 0.011], bevel: 0.005, m: { color: '#B07A45' } }); K.box([0.27, 0.115, 0.008], 'wood', { in: g, at: [0, 0, 0.026], bevel: 0.003, m: { color: '#C79A63' } });
    K.lathe([[0, 0.030], [0.026, 0.030], [0.022, 0.040], [0.010, 0.052], [0.0075, 0.075], [0.0075, h - 0.05], [0.012, h - 0.035], [0.009, h - 0.02], [0.009, h - 0.004], [0, h]], 'brass', { in: g }); const dial = K.screen(0.090, 0.044, { in: g, at: [0, -0.012, 0.100], rot: [Math.PI / 2, 0, 0], px: 640, lit: false }); dial.paint('d', (x, W, H) => { x.fillStyle = '#F4EEDC'; x.fillRect(0, 0, W, H); x.strokeStyle = '#1D2530'; x.lineWidth = 4; for (let i = -10; i <= 10; i++) { const q = i * 0.055, r1 = H * 2.35, l = i % 5 ? 0.10 : 0.18; x.beginPath(); x.moveTo(W / 2 + r1 * Math.sin(q), -H * 1.55 + r1 * Math.cos(q)); x.lineTo(W / 2 + (r1 - H * l * 1.6) * Math.sin(q), -H * 1.55 + (r1 - H * l * 1.6) * Math.cos(q)); x.stroke(); } x.fillStyle = '#C8322C'; x.fillRect(W / 2 - 3, H * 0.06, 6, H * 0.18); });
    const b = K.group({ in: g, at: [0, 0, h] }), P = []; [[-a, 0], [-a * 0.5, 0.012], [0, 0.020], [a * 0.5, 0.012], [a, 0], [a * 0.5, -0.008], [0, -0.012], [-a * 0.5, -0.008]].forEach(q => P.push(q)); const bm = K.extrude(P, 0.008, 'brass', { in: b, bevel: 0.0012 }); bm.rotation.x = Math.PI / 2; bm.position.y = 0.004; K.cyl(0.0085, 0.022, 'chrome', { in: b, at: [0, 0.011, 0], dir: [0, -1, 0] }); const nd = K.rod([0, -0.008, 0], [0, -0.008, -(h - 0.090)], 0.0013, 'chrome', { in: b }); void nd;
    const hang = q => { const p = K.group({ in: g }), dz = o.drop || 0.22; for (let i = 0; i < 3; i++) { const an = i * TAU / 3 + 0.5; K.rod([0, 0, 0], [pr * 0.94 * Math.cos(an), pr * 0.94 * Math.sin(an), -dz], 0.0008, 'brass', { in: p }); } K.sphere(0.0040, 'brass', { in: p }); K.lathe([[0, -dz - 0.004], [pr * 0.7, -dz - 0.003], [pr, -dz + 0.003], [pr * 1.02, -dz + 0.003], [pr * 0.7, -dz - 0.0045], [0, -dz - 0.0055]].reverse(), 'brass', { in: p, m: { side: T.DoubleSide } }); const top = K.group({ in: p, at: [0, 0, -dz - 0.003] }); p.userData.top = top; void q; return p; }, L = hang(-1), Rr = hang(1); g.left = L.userData.top; g.right = Rr.userData.top; g.panZ = d => h - (o.drop || 0.22) - 0.003 + d;
    g.tilt = deg => { const r = deg * Math.PI / 180; b.rotation.y = -r; L.position.set(-a * Math.cos(r), 0, h - a * Math.sin(r)); Rr.position.set(a * Math.cos(r), 0, h + a * Math.sin(r)); return g; }; g.tilt(0); K.contact(0.17, { in: g }); return g;
  };
  /* a turned brass weight of m grams, its number on top */
  A.brassWeight = (K, m, o) => { const r = 0.0052 * Math.cbrt(Math.max(0.35, m)), h = r * 1.5, g = K.group(o); K.lathe([[0, 0], [r, 0], [r, h * 0.82], [r * 0.9, h * 0.92], [r * 0.32, h * 0.95], [r * 0.26, h * 1.12], [r * 0.42, h * 1.28], [r * 0.30, h * 1.42], [0, h * 1.46]], 'brass', { in: g, seg: 36 }); const s = K.screen(r * 1.55, r * 0.95, { in: g, at: [0, -r - 0.0004, h * 0.44], rot: [Math.PI / 2, 0, 0], px: 160, lit: false, clear: true }); s.paint('w', (x, W, H) => { x.fillStyle = '#3A2A0C'; x.font = '800 ' + H * 0.8 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(m), W / 2, H * 0.54, W * 0.96); }); g.r = r; g.h = h * 1.46; return g; };
  /* a sheet or crumple of paper that burns from one side: .burn(share gone 0…1, t) */
  A.paperBall = (K, r, o) => { const g = K.group(o), b = K.blob(r, (x, y, z) => 1 + 0.16 * Math.sin(5 * x + 3 * y) * Math.cos(4 * z) + 0.10 * Math.sin(11 * y + 7 * z) + 0.07 * Math.cos(13 * x), 'paper', { in: g, at: [0, 0, r * 0.62], seg: 52, m: { color: '#F6F3EA' } }); g.body = b; g.burn = x => { b.scale.set(1 - 0.42 * x, 1 - 0.42 * x, 0.85 - 0.62 * x); b.position.z = r * (0.62 - 0.45 * x); b.material.color.set(mix('#F6F3EA', '#1C1917', smooth(0.05, 0.75, x))); return g; }; g.burn(0); return g; };
  /* a long gas lighter: tip at the origin, body up and to the right; .fire(on, t) */
  A.lighter = (K, o) => { const g = K.group(o); K.rod([0, 0, 0], [0.075, -0.012, 0.045], 0.0032, 'chrome', { in: g }); K.rod([0.075, -0.012, 0.045], [0.165, -0.026, 0.099], 0.0095, 'plastic', { in: g, m: { color: '#2F6FD0' } }); K.box([0.018, 0.006, 0.012], 'plastic', { in: g, at: [0.10, -0.017, 0.050], m: { color: '#1B2434' } }); const f = A.flame(K, { in: g, h: 0.030, r: 0.0048 }); g.fire = (on, t) => { f.set(on, t); return g; }; return g; };

  /* ---------- 7B-3: particles you can touch, and a pen that draws ---------- */
  /* a shallow glass-fronted tray of balls, tilted to the student. nx × ny ball widths; .put(sim, tint(i)) ; .world(x, y) → a point of the bench ; .local(…) */
  A.ballTray = (K, o) => {
    const T = K.T, g = K.group(o), w = o.w || 0.30, nx = o.nx || 40, ny = o.ny || 27, u = w / nx, h = ny * u, f = K.group({ in: g, at: [0, 0, 0.022] }), N = o.max || 340, wood = { color: o.frame || '#8A5B32' }; f.rotation.x = -(o.tilt == null ? 0.42 : o.tilt); g.u = u; g.h = h;
    K.box([w + 0.004, 0.004, h + 0.004], 'plastic', { in: f, at: [0, 0.006, h / 2], bevel: 0, m: { color: o.back || '#101C2C', roughness: 0.55 } }); [[w + 0.026, 0.011, 0, -0.0065], [w + 0.026, 0.011, 0, h + 0.0065], [0.011, h + 0.004, -w / 2 - 0.0070, h / 2], [0.011, h + 0.004, w / 2 + 0.0070, h / 2]].forEach(q => K.box([q[0], 0.020, q[1]], 'wood', { in: f, at: [q[2], 0, q[3]], bevel: 0.002, m: wood })); K.box([w * 0.9, 0.10, 0.008], 'wood', { in: g, at: [0, h * 0.18, 0.004], bevel: 0.002, m: wood }); K.rod([0, h * 0.40, 0.006], [0, h * 0.36, h * 0.80], 0.004, 'chrome', { in: g });
    const sw = K.swarm(N, u * 0.5, 'gloss', { in: f, m: { color: '#FFFFFF', roughness: 0.25, clearcoat: 0.9 }, seg: 20 }), V = new T.Vector3(); g.face = f; g.sw = sw; f.updateMatrixWorld(true);
    K.box([w, 0.0012, h], 'glass', { in: f, at: [0, -0.0085, h / 2], bevel: 0, order: 6, m: { opacity: 0.03, userData: { rim: 0.12 } } }); if (o.sign) { const s = K.screen(w * 0.62, 0.0095, { in: f, at: [0, -0.0106, -0.0065], rot: [Math.PI / 2, 0, 0], px: 900, lit: false, clear: true }); s.paint('s', (x, W, H) => { x.fillStyle = '#FFF3DC'; x.font = '700 ' + H * 0.82 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.sign, W / 2, H * 0.55, W * 0.98); }); }
    g.local = (x, y) => [(x / nx - 0.5) * w, -0.0025, y * u]; g.world = (x, y, d) => { const q = g.local(x, y); V.set(q[0], q[1] - (d || 0), q[2]); f.updateWorldMatrix(true, false); f.localToWorld(V); return [V.x, V.y, V.z]; };
    g.put = (s, tint, off) => { const n = Math.min(N, s.N); for (let i = 0; i < n; i++) { sw.at(i, (s.x[i] / nx - 0.5) * w + (off ? off[0] : 0), -0.0025, s.y[i] * u + (off ? off[1] : 0), 1); if (tint) sw.tint(i, tint(i)); } sw.done(n); return g; }; K.keep(f, 0.001, 0.001, 0.001); return g;
  };
  /* a flat-bed pen recorder on an easel: .paint(key, fn(ctx, W, H)) prints the paper, .pen(u, v) puts the pen at u, v in 0…1 of the paper, .at(u, v) is that point on the bench */
  A.recorder = (K, o) => {
    const T = K.T, g = K.group(o), w = o.w || 0.34, h = o.h || 0.20, f = K.group({ in: g, at: [0, 0, 0.030] }); f.rotation.x = -(o.tilt == null ? 0.36 : o.tilt); K.box([w + 0.040, 0.026, h + 0.040], 'plastic', { in: f, at: [0, 0.014, h / 2], m: { color: '#DCD8CC', roughness: 0.5 }, bevel: 0.006 }); K.box([w + 0.040, 0.10, 0.012], 'plastic', { in: g, at: [0, 0.055, 0.006], m: { color: '#3B4654' }, bevel: 0.003 }); K.rod([w * 0.3, 0.095, 0.01], [w * 0.3, h * 0.36, h * 0.72], 0.004, 'chrome', { in: g }); K.rod([-w * 0.3, 0.095, 0.01], [-w * 0.3, h * 0.36, h * 0.72], 0.004, 'chrome', { in: g });
    const s = K.screen(w, h, { in: f, at: [0, -0.0004, h / 2], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false, rough: 0.9 }), c = K.group({ in: f }), V = new T.Vector3(); [0, h].forEach(z => K.rod([-w / 2 - 0.012, -0.008, z + (z ? 0.010 : -0.010)], [w / 2 + 0.012, -0.008, z + (z ? 0.010 : -0.010)], 0.0020, 'chrome', { in: f })); K.rod([0, -0.008, -0.010], [0, -0.008, h + 0.010], 0.0024, 'chrome', { in: c }); const p = K.group({ in: c }); K.box([0.016, 0.012, 0.013], 'plastic', { in: p, at: [0.004, -0.009, 0], m: { color: '#2B3444' }, bevel: 0.002 }); K.rod([-0.001, -0.009, 0], [-0.0005, -0.001, 0], 0.0018, 'gloss', { in: p, r2: 0.0004, m: { color: '#D8322E' } });
    g.paint = (k, fn) => { s.paint(k, fn); return g; }; g.pen = (u, v) => { c.position.x = (clamp(u, 0, 1) - 0.5) * w; p.position.z = clamp(v, 0, 1) * h; return g; }; g.at = (u, v) => { V.set((u - 0.5) * w, -0.009, v * h); f.updateWorldMatrix(true, false); f.localToWorld(V); return [V.x, V.y, V.z]; }; g.face = f; K.contact(w * 0.6, { in: g }); return g;
  };
  /* two tall glass columns of energy beads: .fill(a, b) in beads */
  A.columns = (K, o) => {
    const g = K.group(o), H = o.h || 0.20, r = 0.0165, sep = 0.052, n = 150, sw = [], cols = o.colours || ['#FF9A3A', '#FF9A3A']; K.box([sep + 0.060, 0.056, 0.012], 'wood', { in: g, at: [0, 0, 0.006], bevel: 0.002, m: { color: '#8A5B32' } });
    [-1, 1].forEach((q, i) => { K.lathe([[r, 0.012], [r, H + 0.012], [r + 0.0012, H + 0.012], [r + 0.0012, 0.012]], 'glass', { in: g, at: [q * sep / 2, 0, 0], order: 5, m: { opacity: 0.10, userData: { rim: 0.75 } } }); K.cyl(r + 0.0025, 0.004, 'brass', { in: g, at: [q * sep / 2, 0, 0.011] }); sw.push(K.swarm(n, 0.0050, 'gloss', { in: g, m: { color: cols[i], emissive: cols[i], emissiveIntensity: 0.35, roughness: 0.3 }, seg: 14 })); A.card(K, 0.050, 0.022, (o.names || ['a', 'b'])[i], { in: g, at: [q * sep / 2 * 1.08, -0.040, 0] }); });
    const spot = i => { const lay = Math.floor(i / 6), a = (i % 6) / 6 * TAU + lay * 0.52; return i % 7 === 6 ? [0, 0] : [0.0105 * Math.cos(a), 0.0105 * Math.sin(a)]; }; g.fill = (a, b) => { [a, b].forEach((v, k) => { const m = Math.min(n, Math.max(0, v)), q = (k ? 1 : -1) * sep / 2; for (let i = 0; i < Math.ceil(m); i++) { const p = spot(i); sw[k].at(i, q + p[0], p[1], 0.0170 + Math.floor(i / 6) * 0.0079, i + 1 > m ? Math.max(0.05, m - i) : 1); } sw[k].done(Math.ceil(m)); }); return g; }; g.full = Math.floor((H - 0.008) / 0.0079) * 6; return g;
  };
  /* an immersion heater: a loop of element on two legs, hanging from its origin; .on(0–1) */
  A.element = (K, r, len, o) => { const g = K.group(o), P = [[-r * 0.35, 0, 0], [-r * 0.35, 0, -len * 0.75]]; for (let i = 0; i <= 40; i++) { const a = -Math.PI + i / 40 * TAU * 2.4; P.push([r * Math.cos(a), r * Math.sin(a), -len + 0.010 * (1 - i / 40) + 0.004]); } P.push([r * 0.35, 0, -len * 0.72], [r * 0.35, 0, 0]); const t = K.tube(P, 0.0024, 'steel', { in: g, steps: 300, seg: 12, m: { color: '#8F959C', emissive: '#FF3A0A', emissiveIntensity: 0 } }); K.cyl(r * 0.75, 0.020, 'plastic', { in: g, m: { color: '#22272F' } }); const l = K.lamp('#FF6A2A', 0, { in: g, at: [0, 0, -len] }); g.on = p => { t.material.emissiveIntensity = 2.6 * p; l.intensity = 0.035 * p; return g; }; return g; };
})();
