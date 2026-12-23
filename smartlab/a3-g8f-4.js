/* ============================================================
   A3 · LAB 8F-4 — natural selection: one bird, one island, one moth, built on
   GL3 (docs/GL3_GUIDE.md). window.A3_8F4.<name> = (K, …) => object

     finch       the medium ground finch of Daphne Major, 12.5 cm, perched: feathers painted row by row,
                 a beak whose depth is given in millimetres and drawn to scale, and that opens
     finches     hundreds of them in a few draws; each its own place, size of beak and dress; some on the wing
   Nothing here touches window.THREE until a stage is drawn; every random number is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_8F4 = window.A3_8F4 || {}, TAU = Math.PI * 2, HP = Math.PI / 2, CM = 0.01;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const hex = s => [1, 3, 5].map(j => parseInt(s.slice(j, j + 2), 16)), mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), rgb = (c, a) => a == null ? 'rgb(' + c.map(v => Math.round(clamp(v, 0, 255))).join() + ')' : 'rgba(' + c.map(v => Math.round(clamp(v, 0, 255))).join() + ',' + a + ')';
  Object.assign(A3, { hash, noise, clamp, lerp, sm });

  /* ---------------- shapes: a skin laid over stations along a curve ---------------- */
  // stations: [x, z, up, down, half-width] in centimetres; angle 0 is the belly, half a turn is the back. uv = [u0, u1, v0, v1]
  function spline(P, t) { const n = P.length - 1, f = clamp(t, 0, 1) * n, i = Math.min(n - 1, Math.floor(f)), u = f - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(n, i + 2)]; return b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u)); }
  function skin(S, n, m, uv) {
    const pos = [], tex = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, s = spline(S, t), a = spline(S, Math.max(0, t - 0.004)), b = spline(S, Math.min(1, t + 0.004)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l;
      for (let j = 0; j <= m; j++) { const q = j / m * TAU, c = -Math.cos(q), y = Math.sin(q), r = c > 0 ? s[2] : s[3]; pos.push((s[0] - tz * c * r) * CM, y * s[4] * CM, (s[1] + tx * c * r) * CM); tex.push(lerp(uv[0], uv[1], j / m), lerp(uv[2], uv[3], t)); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    return { pos, tex, idx, seam: m + 1 };
  }
  // a sheet between two edges, bulging out of the plane; f(s, t) => [x, y, z] in centimetres
  function sheet(f, n, m, uv, flip) { const pos = [], tex = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = f(i / n, j / m); pos.push(p[0] * CM, p[1] * CM, p[2] * CM); tex.push(lerp(uv[0], uv[1], i / n), lerp(uv[2], uv[3], j / m)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); } return { pos, tex, idx }; }
  // a thin limb through points, one colour
  function limb(P, r, uv, m) { const S = [], n = P.length - 1; m = m || 7; const pos = [], tex = [], idx = []; void S; for (let i = 0; i <= n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, t = d.map(v => v / l), h = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]; let e = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]]; const el = Math.hypot(...e); e = e.map(v => v / el); const g = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]], R = Array.isArray(r) ? r[i] : r; for (let j = 0; j <= m; j++) { const q = j / m * TAU, c = Math.cos(q) * R, s = Math.sin(q) * R; pos.push((P[i][0] + e[0] * c + g[0] * s) * CM, (P[i][1] + e[1] * c + g[1] * s) * CM, (P[i][2] + e[2] * c + g[2] * s) * CM); tex.push(uv[0], uv[1]); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } return { pos, tex, idx }; }
  function ball(c, r, uv, n) { n = n || 10; const pos = [], tex = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= n * 2; j++) { const a = i / n * Math.PI, b = j / (n * 2) * TAU, R = Array.isArray(r) ? r : [r, r, r]; pos.push((c[0] + R[0] * Math.sin(a) * Math.cos(b)) * CM, (c[1] + R[1] * Math.sin(a) * Math.sin(b)) * CM, (c[2] + R[2] * Math.cos(a)) * CM); tex.push(uv[0], uv[1]); } const w = n * 2 + 1; for (let i = 0; i < n; i++) for (let j = 0; j < n * 2; j++) { const a = i * w + j, b = a + w; idx.push(a, b, a + 1, b, b + 1, a + 1); } return { pos, tex, idx }; }
  function build(T, L) {
    const pos = [], tex = [], nor = [], idx = []; L.forEach(p => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p.pos, 3)); g.setIndex(p.idx); g.computeVertexNormals(); const N = g.attributes.normal.array; if (p.seam) for (let i = 0; i < N.length / 3; i += p.seam) { const a = i * 3, b = (i + p.seam - 1) * 3; for (let k = 0; k < 3; k++) N[a + k] = N[b + k] = (N[a + k] + N[b + k]) / 2; } const o = pos.length / 3; p.pos.forEach(v => pos.push(v)); p.tex.forEach(v => tex.push(v)); for (let i = 0; i < N.length; i++) nor.push(N[i]); p.idx.forEach(v => idx.push(v + o)); g.dispose(); });
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(tex, 2)); G.setIndex(idx); return G;
  }

  /* ---------------- the dress: one sheet of painted feathers ----------------
     left half: the body, belly at both edges and back in the middle, tail at the bottom, face at the top.
     right half: the folded wing above, the tail below it, and small fields of plain colour at the bottom */
  const DRESS = {
    brown: { back: '#6A5A47', dark: '#3C3026', belly: '#D9CDB4', edge: '#B49F80', streak: '#5B4A39', cap: '#5C4D3D', cheek: '#8A785F', leg: '#3B3531', beakA: '#B98F62', beakB: '#6E5540', wing: '#4E4033', wedge: '#B9A17C' },
    black: { back: '#3B3632', dark: '#1B1816', belly: '#4A443E', edge: '#5E564E', streak: '#26221F', cap: '#2E2A27', cheek: '#35302C', leg: '#2C2724', beakA: '#3B3531', beakB: '#211D1B', wing: '#342E2A', wedge: '#6B5F54' }
  };
  const SW = { leg: [0.55, 0.05], eye: [0.65, 0.05], ring: [0.75, 0.05], claw: [0.85, 0.05] }, TXD = {};
  function dress(T, kind) {
    if (TXD[kind]) return TXD[kind]; const D = DRESS[kind], W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), B = Object.fromEntries(Object.entries(D).map(([k, v]) => [k, hex(v)]));
    // the colour of the skin at one place: h −1 belly … 1 back, v 0 tail … 1 face
    const base = (h, v) => { let q = mix(B.belly, B.back, sm(-0.42, 0.18, h + 0.10 * Math.sin(v * 9))); if (v > 0.72) { const hd = sm(0.72, 0.80, v); q = mix(q, h > 0.25 ? B.cap : h > -0.35 ? B.cheek : mix(B.belly, B.cheek, 0.35), hd); if (h > 0.02 && h < 0.24 && v > 0.80 && v < 0.93) q = mix(q, B.edge, 0.55); } return q; };
    x.fillStyle = D.back; x.fillRect(0, 0, W, H);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 128; i++) { const u = i / 128, v = 1 - j / 256, h = -Math.cos(u * TAU); x.fillStyle = rgb(base(h, v)); x.fillRect(i * 8, j * 4, 9, 5); }
    // feathers, from the tail up, each lying over the one behind it: small on the face, large on the back
    const rows = 74; for (let r = 0; r < rows; r++) { const v = r / rows, sz = lerp(1.35, 0.55, sm(0.55, 0.95, v)), y = H * (1 - v), nx = Math.round(30 / sz), w = 1024 / nx; for (let i = -1; i <= nx; i++) { const X = (i + (r % 2) * 0.5) * w + (hash((i + nx) % nx, r, 3) - 0.5) * w * 0.3, u = (X + w / 2) / 1024, h = -Math.cos(u * TAU), q = base(h, v), n = 0.90 + 0.20 * hash((i + nx) % nx, r, 5), L = H / rows * 3.6 * sz, st = h < 0.05 && v > 0.30 && v < 0.78 ? sm(-1.0, -0.45, h) : 0; x.save(); x.translate(X + w / 2, y); x.beginPath(); x.moveTo(-w * 0.62, -L * 0.45); x.quadraticCurveTo(-w * 0.60, L * 0.35, 0, L * 0.62); x.quadraticCurveTo(w * 0.60, L * 0.35, w * 0.62, -L * 0.45); x.closePath(); const g = x.createLinearGradient(0, -L * 0.45, 0, L * 0.62); g.addColorStop(0, rgb(mix(q, B.dark, h > -0.1 ? 0.22 : 0.05).map(k => k * n), 0.9)); g.addColorStop(0.55, rgb(q.map(k => k * n), 0.9)); g.addColorStop(0.86, rgb(mix(q, B.edge, h > -0.1 ? 0.34 : 0.12).map(k => k * n), 0.75)); g.addColorStop(1, rgb(mix(q, B.edge, h > -0.1 ? 0.40 : 0.12).map(k => k * n), 0.05)); x.fillStyle = g; x.fill(); if (st > 0.05 || h > -0.1) { x.fillStyle = rgb(h > -0.1 ? mix(B.dark, B.back, 0.25) : B.streak, h > -0.1 ? 0.34 : 0.62 * st * (0.4 + 0.8 * hash((i + nx) % nx, r, 11))); x.beginPath(); x.ellipse(0, -L * 0.02, w * (h > -0.1 ? 0.13 : 0.15) * (0.7 + 0.7 * hash((i + nx) % nx, r, 7)), L * 0.34, 0, 0, TAU); x.fill(); } for (let k = 0; k < 11; k++) { x.strokeStyle = rgb(mix(q, k % 2 ? B.dark : B.edge, 0.45), 0.22); x.lineWidth = 0.9; const a = (k - 5) * w * 0.10, e = 0.36 + 0.30 * hash(i * 13 + k, r, 13); x.beginPath(); x.moveTo(a * 0.4, -L * 0.3); x.lineTo(a, L * e); x.stroke(); } x.restore(); } }
    // the folded wing: s runs from the shoulder to the tip, the upper edge on top
    const wx = 1024, wy = 0, ww = 1024, wh = 512; x.save(); x.beginPath(); x.rect(wx, wy, ww, wh); x.clip(); x.fillStyle = D.wing; x.fillRect(wx, wy, ww, wh);
    const quill = (x0, y0, x1, y1, wd, k) => { const a = Math.atan2(y1 - y0, x1 - x0), l = Math.hypot(x1 - x0, y1 - y0), n = 0.88 + 0.24 * hash(k, 4, 9); x.save(); x.translate(x0, y0); x.rotate(a); x.beginPath(); x.moveTo(0, -wd * 0.5); x.lineTo(l * 0.86, -wd * 0.5); x.quadraticCurveTo(l * 1.02, -wd * 0.3, l, wd * 0.2); x.quadraticCurveTo(l * 0.92, wd * 0.5, l * 0.8, wd * 0.5); x.lineTo(0, wd * 0.5); x.closePath(); const g = x.createLinearGradient(0, -wd * 0.5, 0, wd * 0.5); g.addColorStop(0, rgb(B.wing.map(v => v * n * 0.75))); g.addColorStop(0.72, rgb(B.wing.map(v => v * n * 1.08))); g.addColorStop(0.86, rgb(mix(B.wing, B.wedge, 0.85))); g.addColorStop(1, rgb(mix(B.wing, B.wedge, 0.55))); x.fillStyle = g; x.fill(); x.strokeStyle = rgb(B.dark, 0.6); x.lineWidth = 1.5; x.stroke(); x.strokeStyle = rgb(B.dark, 0.7); x.lineWidth = 2; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 0.95, 0); x.stroke(); x.lineWidth = 0.7; x.strokeStyle = rgb(B.edge, 0.16); for (let i = 8; i < l * 0.9; i += 9) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + wd * 0.35, wd * 0.45); x.moveTo(i, 0); x.lineTo(i + wd * 0.35, -wd * 0.45); x.stroke(); } x.restore(); };
    for (let k = 0; k < 8; k++) quill(wx + 380 + k * 10, wy + 470 - k * 40, wx + 1040 - k * 14, wy + 330 - k * 22, 52, k); for (let k = 0; k < 9; k++) quill(wx + 150 + k * 6, wy + 470 - k * 50, wx + 640 - k * 16 + (k > 5 ? 90 : 0), wy + 400 - k * 42, 66, 20 + k);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) { const X = wx + 330 - r * 80, Y = wy + 26 + i * 58 + (r % 2) * 28; x.save(); x.translate(X, Y); x.beginPath(); x.ellipse(0, 0, 74, 36, 0.08, 0, TAU); const g = x.createLinearGradient(-60, 0, 74, 0); g.addColorStop(0, rgb(B.dark)); g.addColorStop(0.6, rgb(B.wing)); g.addColorStop(0.90, rgb(mix(B.wing, B.wedge, r === 0 ? 1 : 0.6))); g.addColorStop(1, rgb(mix(B.wing, B.wedge, 0.9))); x.fillStyle = g; x.fill(); x.strokeStyle = rgb(B.dark, 0.5); x.lineWidth = 1.4; x.stroke(); x.restore(); } x.restore();
    // the tail feathers, and the plain fields
    x.save(); x.beginPath(); x.rect(1024, 512, 1024, 256); x.clip(); x.fillStyle = D.wing; x.fillRect(1024, 512, 1024, 256); for (let k = 0; k < 1; k++) { const g = x.createLinearGradient(0, 512, 0, 768); g.addColorStop(0, D.wedge); g.addColorStop(0.10, D.wing); g.addColorStop(0.5, D.dark); g.addColorStop(0.9, D.wing); g.addColorStop(1, D.wedge); x.fillStyle = g; x.fillRect(1024, 512, 1024, 256); x.strokeStyle = rgb(B.dark); x.lineWidth = 5; x.beginPath(); x.moveTo(1024, 640); x.lineTo(2048, 640); x.stroke(); x.lineWidth = 1; x.strokeStyle = rgb(B.edge, 0.2); for (let i = 0; i < 1024; i += 14) { x.beginPath(); x.moveTo(1024 + i, 640); x.lineTo(1064 + i, 516); x.moveTo(1024 + i, 640); x.lineTo(1064 + i, 764); x.stroke(); } } x.restore();
    { const g = x.createLinearGradient(1024, 0, 2048, 0); g.addColorStop(0, D.beakA); g.addColorStop(0.55, D.beakA); g.addColorStop(1, D.beakB); x.fillStyle = g; x.fillRect(1024, 768, 1024, 128); for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(20,14,10,' + (0.03 + 0.05 * hash(i, 1, 2)) + ')'; x.fillRect(1024 + 1024 * hash(i, 2, 2), 768 + 128 * hash(i, 3, 2), 90, 1.5); } } [['leg', D.leg], ['eye', '#0B0908'], ['ring', kind === 'black' ? '#3A343A' : '#A3917A'], ['claw', '#191614']].forEach(([k, v]) => { x.fillStyle = v; x.fillRect(SW[k][0] * W - 90, 900, 190, 124); });
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return TXD[kind] = t;
  }

  /* ---------------- the bird ---------------- */
  const BODY = [[-4.55, 2.62, 0.28, 0.26, 0.40], [-3.6, 3.02, 0.80, 0.74, 0.95], [-2.3, 3.70, 1.32, 1.46, 1.50], [-0.9, 4.62, 1.62, 1.92, 1.82], [0.35, 5.58, 1.58, 1.98, 1.80], [1.20, 6.55, 1.32, 1.62, 1.50], [1.80, 7.42, 1.12, 1.26, 1.22], [2.36, 8.06, 1.02, 1.02, 1.10], [2.92, 8.36, 0.84, 0.84, 0.94], [3.36, 8.42, 0.62, 0.62, 0.68], [3.62, 8.42, 0.40, 0.42, 0.44]];
  const BK = [3.20, 0, 8.40], PITCH = 0.12;                             // where the beak meets the face, and how far it points down
  const eTop = [[1.35, 0.95, 6.95], [-0.5, 0.95, 6.05], [-2.7, 0.62, 4.70], [-5.7, 0.22, 2.95]], eLow = [[1.25, 1.42, 5.30], [-0.1, 1.70, 3.95], [-2.5, 1.42, 2.95], [-5.7, 0.34, 2.50]];
  function birdParts(fine) {
    const L = [skin(BODY, fine ? 72 : 22, fine ? 48 : 16, [0, 0.5, 0, 1])];
    [1, -1].forEach(k => { L.push(sheet((s, t) => { const a = spline(eTop, s), b = spline(eLow, s), r = Math.sin(t * Math.PI), o = (0.72 * r * (1 - s * 0.62) + 0.06 * (1 - s)) * sm(-0.02, 0.22, s) - 0.16 * (1 - sm(0, 0.12, s)) - 0.10 * (1 - r) * (1 - s); return [lerp(a[0], b[0], t), k * (lerp(a[1], b[1], t) + o), lerp(a[2], b[2], t) + 0.10 * r]; }, fine ? 40 : 10, fine ? 14 : 5, [0.5, 1, 1, 0.5], k < 0)); });
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.085, z = 0.02 * Math.abs(i - 3), len = 4.4 - 0.10 * Math.abs(i - 3); L.push(sheet((s, t) => { const w = 0.40 + 0.18 * s, x = -4.0 - s * len, y = (t - 0.5) * 2 * w * (s > 0.92 ? Math.sqrt(Math.max(0.05, 1 - ((s - 0.92) / 0.08) ** 2)) : 1) * 0.72; return [x * Math.cos(a) + 0.0, y + Math.sin(a) * s * len, 2.72 - s * len * 0.22 - z + 0.05 * (1 - (2 * t - 1) ** 2)]; }, fine ? 14 : 4, 4, [0.5, 1, 0.5, 0.25], false)); }
    [1, -1].forEach(k => { const y = 0.86 * k, g = SW.leg; { const th = skin([[0.35, 4.1, 0.5, 0.5, 0.42], [-0.05, 3.3, 0.62, 0.62, 0.50], [-0.35, 2.65, 0.40, 0.40, 0.34], [-0.55, 2.15, 0.17, 0.17, 0.16]], fine ? 16 : 5, fine ? 16 : 7, [0.02, 0.16, 0.62, 0.36]); for (let q = 1; q < th.pos.length; q += 3) th.pos[q] += 0.90 * k * CM; L.push(th); } L.push(limb([[-0.45, y, 2.55], [-0.72, y, 2.02], [-0.10, y, 0.42], [0.02, y, 0.16]], [0.16, 0.125, 0.105, 0.12], g, fine ? 10 : 5)); [[1.35, 0.42], [1.62, 0], [1.30, -0.42], [-1.05, 0.05]].forEach(([len, a], i) => { const cx = Math.cos(a * k) * len, cy = Math.sin(a * k) * Math.abs(len); L.push(limb([[0.02, y, 0.14], [cx * 0.45, y + cy * 0.45, 0.20], [cx * 0.85, y + cy * 0.85, 0.10], [cx, y + cy, 0.09]], [0.10, 0.092, 0.080, 0.062], g, fine ? 8 : 4)); if (fine) L.push(limb([[cx, y + cy, 0.10], [cx * 1.14, y + cy * 1.14, 0.12], [cx * 1.26, y + cy * 1.26, 0.01]], [0.055, 0.04, 0.008], SW.claw, 6)); void i; }); });
    if (!fine) [1, -1].forEach(k => L.push(ball([2.66, 0.84 * k, 8.56], 0.19, SW.eye, 5))); else [1, -1].forEach(k => L.push(ball([2.66, 0.80 * k, 8.56], [0.235, 0.10, 0.215], SW.ring, 12)));
    return L;
  }
  /* the beak, one unit deep, wide and long: the upper half arched, the lower half set back under it */
  function beakHalf(up, n, m) {
    const pos = [], tex = [], idx = []; for (let i = 0; i <= n; i++) { const t = i / n, w = 0.5 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.55)), 0.72) * (up ? 1 : 0.92), h = up ? 0.60 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.75)), 0.72) : 0.40 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.6)), 0.78), z0 = -0.015 - 0.10 * t * t, X = (up ? t : t * 0.90) * 1.0; for (let j = 0; j <= m; j++) { const q = j / m * Math.PI, c = Math.cos(q), s = Math.sin(q), k = up ? 1 : -1; pos.push(X, c * w, z0 + k * Math.pow(s, 0.86) * h); tex.push(lerp(0.505, 0.995, t), lerp(0.24, 0.135, 0.5 + 0.5 * k * s)); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; up ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); } return { pos, tex, idx };
  }
  const beakSize = d => [1.22 * Math.pow(d / 9.4, 0.55) * CM, 0.88 * d / 10 * CM, d / 10 * CM];                       // length, width, depth in metres for a depth of d millimetres
  const matOf = (T, kind) => new T.MeshPhysicalMaterial({ map: dress(T, kind), bumpMap: dress(T, kind), bumpScale: 0.6, roughness: 0.78, sheen: 0.35, sheenRoughness: 0.6, side: T.DoubleSide });

  /* one bird, close: .beak(mm, open 0–1), .dress('brown'|'black'), .look(turn, nod) */
  A3.finch = (K, o) => {
    o = o || {}; const T = K.T, g = K.group(o), kind = o.dress || 'brown', m = matOf(T, kind), b = new T.Mesh(build(T, birdParts(true)), m); b.castShadow = b.receiveShadow = true; g.add(b);
    const eyes = [1, -1].map(k => K.sphere(0.185 * CM, 'gloss', { in: g, at: [2.68 * CM, 0.79 * k * CM, 8.56 * CM], m: { color: '#0A0706', roughness: 0.06, clearcoat: 1 }, cast: false }));
    const bg = K.group({ in: g, at: BK.map(v => v * CM) }); bg.rotation.y = PITCH; const bm = m.clone(); bm.roughness = 0.42; bm.sheen = 0; bm.bumpScale = 0.2; const up = new T.Mesh(build(T, [beakHalf(true, 22, 20)]), bm), lo = new T.Mesh(build(T, [beakHalf(false, 18, 16)]), bm); up.castShadow = lo.castShadow = true; bg.add(up, lo);
    g.beak = (d, open) => { const s = beakSize(d); up.scale.set(...s); lo.scale.set(...s); up.rotation.y = -(open || 0) * 0.16; lo.rotation.y = (open || 0) * 0.34; g.tip = [BK[0] * CM + s[0] * Math.cos(PITCH), 0, BK[2] * CM - s[0] * Math.sin(PITCH)]; return g; };
    g.dress = k => { m.map = m.bumpMap = bm.map = bm.bumpMap = dress(T, k); return g; }; g.eyes = eyes; g.beak(o.depth || 9.4, 0); return g;
  };

  /* a bird on the wing: the body level, the legs tucked away, two wings that the shader beats. aw: how far out on the wing, + left, − right */
  function flierParts() {
    const lie = BODY.map((q, i) => { const t = i / (BODY.length - 1); return [lerp(-4.6, 4.1, Math.pow(t, 0.95)), 0.55 * Math.sin(t * 2.6) + 0.5 * t, q[2] * 0.92, q[3] * 0.88, q[4]]; }), L = [skin(lie, 20, 14, [0, 0.5, 0, 1])];
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.19; L.push(sheet((s, t) => { const len = 4.2, w = 0.34 + 0.24 * s, y = (t - 0.5) * 2 * w; return [-3.9 - (s * len * Math.cos(a)), y + Math.sin(a) * s * len, 0.10 - 0.1 * s]; }, 3, 2, [0.5, 1, 0.5, 0.25], false)); }
    const n0 = L.reduce((q, p) => q + p.pos.length / 3, 0);
    [1, -1].forEach(k => L.push(sheet((s, t) => { const span = 9.6, y = 0.9 + s * span, lead = 1.9 + 1.0 * Math.sin(s * 2.4) - 2.6 * s * s, ch = lerp(4.2, 0.35, Math.pow(s, 2.2)) * (0.94 + 0.06 * Math.sin(s * 40)); return [lead - t * ch, k * y, 0.85 + 0.35 * Math.sin(t * Math.PI) * (1 - s)]; }, 14, 5, [0.5, 1, 1, 0.5], k > 0)));
    return { L, n0 };
  }
  /* many birds. .set(i, { at, turn, lean, depth, black, size }) sits a bird down; .fly(j, { at, turn, pitch, bank, depth, black, phase }) puts one in the air; .done(sitting, flying, time) */
  A3.finches = (K, n, o) => {
    o = Object.assign({ air: 200 }, o); const T = K.T, g = K.group(o), q = new T.Quaternion(), qe = new T.Euler(), qp = new T.Quaternion(), v = new T.Vector3(), white = '#FFFFFF', dark = '#8E847C';
    const body = build(T, birdParts(false)), bk = build(T, [beakHalf(true, 7, 8), beakHalf(false, 5, 7)]), mk = kind => ({ m: new T.MeshPhysicalMaterial({ map: dress(T, kind), roughness: 0.8, side: T.DoubleSide }) });
    const S = ['brown', 'black'].map(kind => { const m = mk(kind).m; return { b: K.swarm(n, body, m, { in: g, cast: o.cast !== false }), k: K.swarm(n, bk, m, { in: g, cast: false }), n: 0 }; }), fp = flierParts(), fg = build(T, fp.L), wing = new Float32Array(fg.attributes.position.count), PA = fg.attributes.position.array; for (let i = fp.n0; i < wing.length; i++) wing[i] = PA[i * 3 + 1]; fg.setAttribute('aw', new T.BufferAttribute(wing, 1));
    const U = { t: { value: 0 } }, F = ['brown', 'black'].map(kind => { const m = mk(kind).m; m.onBeforeCompile = s => { s.uniforms.uT = U.t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aw; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\n if (abs(aw) > 0.001) { float ph = instanceMatrix[3].x * 37.0 + instanceMatrix[3].y * 53.0 + instanceMatrix[3].z * 11.0; float an = 0.18 + 0.95 * sin(uT * 62.0 + ph) * (0.75 + 0.25 * abs(aw) / 0.1); float r = abs(aw) - 0.009, sg = sign(aw); transformed.y = sg * (0.009 + r * cos(an)); transformed.z += r * sin(an); }\n#endif'); }; return { b: K.swarm(o.air, fg, m, { in: g, cast: o.cast !== false }), k: K.swarm(o.air, bk, mk(kind).m, { in: g, cast: false }), n: 0 }; });
    const bp = new T.Vector3(), rot = new T.Quaternion().setFromEuler(new T.Euler(0, PITCH, 0)), bq = new T.Quaternion();
    const beak = (sw, i, base, at, quat, size, d) => { bp.set(base[0] * CM * size, 0, base[2] * CM * size).applyQuaternion(quat); const b = beakSize(d); sw.at(i, at[0] + bp.x, at[1] + bp.y, at[2] + bp.z, b.map(e => e * size), bq.copy(quat).multiply(rot)); };
    g.begin = () => { S.forEach(e => { e.n = 0; }); F.forEach(e => { e.n = 0; }); };
    g.sit = e => { const k = e.black ? 1 : 0, s = S[k], i = s.n; if (i >= n) return; s.n++; const z = e.size || 1; q.setFromEuler(qe.set(0, e.lean || 0, e.turn || 0, 'ZYX')); s.b.at(i, e.at[0], e.at[1], e.at[2], z, q); s.b.setColorAt && e.shade != null && s.b.setColorAt(i, new T.Color(e.shade, e.shade, e.shade)); beak(s.k, i, BK, e.at, q, z, e.depth || 9.4); };
    g.fly = e => { const k = e.black ? 1 : 0, s = F[k], i = s.n; if (i >= o.air) return; s.n++; const z = e.size || 1; q.setFromEuler(qe.set(e.bank || 0, -(e.pitch || 0), e.turn || 0, 'ZYX')); s.b.at(i, e.at[0], e.at[1], e.at[2], z, q); beak(s.k, i, [3.75, 0, 0.72], e.at, q, z, e.depth || 9.4); };
    g.done = t => { U.t.value = t || 0; S.concat(F).forEach(e => { e.b.done(e.n); e.k.done(e.n); e.b.visible = e.k.visible = e.n > 0; if (e.b.instanceColor) e.b.instanceColor.needsUpdate = true; }); }; void qp; void v; void white; void dark; return g;
  };
})();
