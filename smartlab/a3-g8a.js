/* ============================================================
   A3 · GRADE 8 UNIT A — machines, vehicles and test rigs of the motion labs,
   built on GL3 (docs/GL3_GUIDE.md). window.A3_8A.<name> = (K, o) => object

   Metres, Z up. A vehicle points along +X with its nose at x = 0 and its
   wheels on z = 0, so the lab's position x is the position of the bumper.
   Nothing here touches window.THREE until a stage is drawn; every random
   number is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A = window.A3_8A = window.A3_8A || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  /* a smooth curve through [[x, y] …] (monotone cubic): the outlines of car bodies */
  const curve = P => { const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0])); m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; };
  Object.assign(A, { rng, curve, smooth: sm });

  const TX = {};
  /* a painted picture kept for good: key, size, paint(ctx, w, h, random) */
  const pic = (K, key, w, h, fn, o) => { if (TX[key]) return TX[key]; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h, rng(key.length * 97 + 5)); const t = new K.T.CanvasTexture(c); t.wrapS = t.wrapT = K.T.RepeatWrapping; t.anisotropy = 8; if (!o || o.srgb !== false) t.colorSpace = K.T.SRGBColorSpace; return (TX[key] = t); };
  A.pic = pic;
  /* a surface from a grid of points: at(i, j) → [x, y, z], i = 0…m, j = 0…n; hole(i, j) leaves a cell out */
  const sheet = (K, m, n, at, hole) => { const g = new K.T.BufferGeometry(), P = new Float32Array((m + 1) * (n + 1) * 3), U = new Float32Array((m + 1) * (n + 1) * 2), I = []; let q = 0; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++, q++) { const p = at(i, j); P[q * 3] = p[0]; P[q * 3 + 1] = p[1]; P[q * 3 + 2] = p[2]; U[q * 2] = i / m; U[q * 2 + 1] = j / n; }
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { if (hole && hole(i, j)) continue; const a = i * (n + 1) + j, b = a + 1, c = a + n + 1, d = c + 1; I.push(a, c, b, b, c, d); }
    g.setAttribute('position', new K.T.BufferAttribute(P, 3)); g.setAttribute('uv', new K.T.BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  A.sheet = sheet;

  /* ---------------- a road wheel ---------------- tyre with shoulders and grooves, alloy rim, disc; axle along Y */
  A.wheel = (K, r, w, o) => {
    o = o || {}; const g = K.group(o), turn = K.group({ in: g }), up = K.group({ in: turn, rot: [Math.PI / 2, 0, 0] }), h = w / 2, ri = r * (o.rim || 0.66);
    const tread = []; for (let i = 0; i <= 14; i++) { const z = -h * 0.80 + 1.6 * h * i / 14; tread.push([r - (i % 4 === 2 ? r * 0.018 : 0) - r * 0.012 * Math.pow(Math.abs(z / h), 2), z]); }
    K.lathe([[ri, -h * 0.82], [ri * 1.04, -h], [r * 0.90, -h * 1.02], [r * 0.975, -h * 0.90]].concat(tread, [[r * 0.975, h * 0.90], [r * 0.90, h * 1.02], [ri * 1.04, h], [ri, h * 0.82]]), 'rubber', { in: up, seg: 56, m: { color: '#1B1D20', roughness: 0.82 } });
    K.lathe([[ri, -h * 0.84], [ri * 0.985, -h * 0.9], [ri * 0.93, -h * 0.80], [ri * 0.90, 0], [ri * 0.93, h * 0.80], [ri * 0.985, h * 0.9], [ri, h * 0.84]], 'aluminium', { in: up, seg: 56, m: { side: K.T.DoubleSide, roughness: 0.3, color: '#C4C9CF' } });
    K.cyl(ri * 0.62, 0.02 * r / 0.3, 'iron', { in: up, at: [0, 0, -0.01], m: { color: '#5B6067' } });
    const n = o.spokes || 5, S = []; for (let k = 0; k < n; k++) for (const s of [-1, 1]) { const a = k / n * TAU, L = ri * 0.92; const b = K.box([L, r * 0.085, h * 0.16], 'aluminium', { in: up, at: [Math.cos(a + s * 0.10) * L / 2, Math.sin(a + s * 0.10) * L / 2, h * 0.66], rot: [0, 0, a + s * 0.17], bevel: r * 0.02, m: { color: o.metal || '#D3D7DB', roughness: 0.28 } }); S.push(b); }
    K.lathe([[0, h * 0.78], [r * 0.10, h * 0.77], [r * 0.17, h * 0.68], [r * 0.19, h * 0.4], [0, h * 0.4]], 'aluminium', { in: up, seg: 32, m: { roughness: 0.3 } });
    for (let k = 0; k < 5; k++) { const a = (k + 0.5) / 5 * TAU; K.cyl(r * 0.018, h * 0.09, 'chrome', { in: up, seg: 10, at: [Math.cos(a) * r * 0.125, Math.sin(a) * r * 0.125, h * 0.69] }); }
    if (o.flip) up.rotation.x = -Math.PI / 2;
    g.roll = x => { turn.rotation.y = x / r; }; return g;
  };

  /* ---------------- a family hatchback ----------------
     4.20 m long, 1.78 m wide, 1.46 m high, wheelbase 2.60 m. The body is one lofted skin: a section
     across the car at every x, with the wheel arches cut into its lower edge; the glass, lamps and seams lie on it.
     o.crush(x, y, z) → [x, y, z] deforms the skin (the crash rig); g.roll(x) turns the wheels by x metres. */
  const LEN = 4.20, WR = 0.315, XF = -0.84, XR = -3.42;        // nose at 0, tail at −4.20
  const TOPZ = curve([[-4.20, 0.80], [-4.17, 0.93], [-4.09, 1.02], [-3.86, 1.23], [-3.60, 1.395], [-3.2, 1.445], [-2.5, 1.465], [-2.05, 1.425], [-1.78, 1.33], [-1.40, 1.115], [-1.08, 0.955], [-0.80, 0.895], [-0.45, 0.835], [-0.16, 0.745], [-0.05, 0.66], [0, 0.53]]);
  const HALFW = curve([[-4.20, 0.66], [-4.12, 0.77], [-3.9, 0.84], [-3.4, 0.875], [-2.2, 0.89], [-1.0, 0.875], [-0.5, 0.835], [-0.2, 0.74], [-0.06, 0.62], [0, 0.50]]);
  const BELT = curve([[-4.20, 0.92], [-3.6, 0.965], [-1.4, 0.90], [-0.9, 0.86], [0, 0.6]]);
  const LOWZ = x => { let z = 0.19 + 0.10 * sm(-0.35, 0, x) + 0.12 * sm(-3.9, -4.2, x); for (const c of [XF, XR]) { const d = (x - c) / 0.385; if (Math.abs(d) < 1) z = Math.max(z, WR + 0.385 * Math.sqrt(1 - d * d) * 0.98); } return z; };
  /* half width of the skin at height z */
  const sideY = (x, z) => { const w = HALFW(x), b = BELT(x), t = TOPZ(x); const low = 1 - 0.05 * Math.pow(clamp((0.55 - z) / 0.4, 0, 1), 2), hi = z > b ? (z - b) * 0.40 : 0, mid = 0.012 * Math.exp(-Math.pow((z - 0.72) / 0.05, 2)); let y = w * low + mid - hi - 0.035 * sm(b - 0.22, b, Math.min(z, b)); const r = 0.10, q = clamp((z - (t - r)) / r, 0, 1); return y - 0.13 * (1 - Math.sqrt(1 - q * q * 0.98)); };
  const topZ = (x, y) => { const t = TOPZ(x), w = Math.max(0.2, sideY(x, t - 0.001)); return t + 0.030 * (1 - Math.pow(clamp(Math.abs(y) / w, 0, 1), 2)); };
  A.CAR = { LEN, WR, XF, XR, H: 1.47, W: 1.78 };
  A.car = (K, o) => {
    o = Object.assign({ colour: '#2F6FB5' }, o); const T = K.T, g = K.group(o), body = K.group({ in: g }), cr = o.crush || ((x, y, z) => [x, y, z]), skins = [];
    const paint = { color: o.colour, roughness: 0.28, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05, side: T.DoubleSide };
    const add = (m, n, at, mat, mo, op) => { const fn = c => (i, j) => { const p = at(i, j); return c(p[0], p[1], p[2]); }, me = K.mesh(sheet(K, m, n, fn(cr), op && op.hole), mat, Object.assign({ in: body, m: mo }, op)); skins.push([me, m, n, at, op && op.hole]); return me; };
    // stations along the car, closer together round the arches
    const X = []; for (let i = 0; i <= 150; i++) X.push(-LEN + LEN * i / 150); for (const c of [XF, XR]) for (let k = -12; k <= 12; k++) X.push(c + 0.385 * Math.sin(k / 12 * Math.PI / 2)); X.sort((a, b) => a - b);
    const NS = 30, NT = 12, m = X.length - 1;
    add(m, NS * 2 + NT, (i, j) => { const x = X[i], z0 = Math.min(LOWZ(x), TOPZ(x) - 0.12), t = TOPZ(x); if (j <= NS) { const u = j / NS, z = lerp(z0, t, 1 - Math.pow(1 - u, 1.5)); return [x, -sideY(x, z), z]; } if (j >= NS + NT) { const u = (NS * 2 + NT - j) / NS, z = lerp(z0, t, 1 - Math.pow(1 - u, 1.5)); return [x, sideY(x, z), z]; } const y = lerp(-1, 1, (j - NS) / NT) * sideY(x, t); return [x, y, topZ(x, y) - 0.0305 * 0]; }, 'gloss', paint);
    // closing panels: nose, tail and floor
    const cap = x => add(8, 12, (i, j) => { const z0 = Math.min(LOWZ(x), TOPZ(x) - 0.12), z = lerp(z0, TOPZ(x), i / 8), y = lerp(-1, 1, j / 12) * sideY(x, z); return [x + (x ? -1 : 1) * 0.045 * (1 - Math.pow(j / 6 - 1, 2)) * (1 - Math.pow(i / 8, 5)), y, z]; }, 'gloss', paint); cap(0); cap(-LEN);
    add(40, 2, (i, j) => [-0.1 - (LEN - 0.2) * i / 40, (j - 1) * 0.72, 0.22], 'matt', { color: '#17191C', side: T.DoubleSide }); 
    for (const c of [XF, XR]) for (const s of [-1, 1]) add(20, 1, (i, j) => { const a = Math.PI * i / 20; return [c + 0.39 * Math.cos(a), s * (j ? 0.42 : HALFW(c) * 0.985), WR + 0.385 * Math.sin(a) * 0.98]; }, 'matt', { color: '#101113', side: T.DoubleSide }), add(1, 1, (i, j) => [c + (i ? 0.39 : -0.39), s * 0.42, j ? 0.72 : 0.2], 'matt', { color: '#0B0C0D', side: T.DoubleSide });
    // glass: patches of the same skin, a hair's breadth proud of it
    const glass = { color: '#0E161D', roughness: 0.06, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, side: T.DoubleSide, envMapIntensity: 1.5 }, E = 0.004;
    const sideWin = (x0, x1, s) => add(24, 10, (i, j) => { const x = lerp(x0, x1, i / 24), lo = BELT(x) + 0.025, hi = Math.max(lo + 0.004, Math.min(TOPZ(x) - 0.085, 1.375)), z = lerp(lo, hi, j / 10); return [x, s * (sideY(x, z) + E), z]; }, 'gloss', glass);
    for (const s of [-1, 1]) { sideWin(-2.33, -1.42, s); sideWin(-3.24, -2.39, s); sideWin(-3.80, -3.30, s); }
    const topWin = (x0, x1, k0, k1) => add(20, 14, (i, j) => { const x = lerp(x0, x1, i / 20), t = TOPZ(x), y = lerp(-1, 1, j / 14) * sideY(x, t) * lerp(k0, k1, i / 20); return [x, y, topZ(x, y) + E]; }, 'gloss', glass);
    topWin(-1.98, -1.20, 0.97, 1.02); topWin(-4.03, -3.64, 0.86, 0.94);
    const seam0 = pts => K.tube(pts.map(p => cr(p[0], p[1], p[2])), 0.0035, 'matt', { in: body, cast: false, m: { color: '#0A0C0E' } });
    // lamps, grille, plate, bumpers
    const face = (x, y0, y1, z0, z1, mat, mo, e) => add(6, 14, (i, j) => { const z = lerp(z0, z1, i / 6), y = lerp(y0, y1, j / 14), front = x > -2; let a = front ? -1.0 : -LEN + 0.6, b = front ? 0.0 : -LEN; for (let k = 0; k < 22; k++) { const c = (a + b) / 2; (Math.abs(y) < sideY(c, z) && z < topZ(c, y) ? a = c : b = c); } const end = front ? b > -0.004 : b < -LEN + 0.004, w = sideY(front ? 0 : -LEN, z), bulge = end ? 0.045 * (1 - Math.pow(clamp(y / w, -1, 1), 2)) : 0; return [b + (front ? 1 : -1) * ((e || 0.005) + bulge), y, z]; }, mat, Object.assign({ side: T.DoubleSide }, mo));
    for (const s of [-1, 1]) { face(0, s * 0.42, s * 0.70, 0.60, 0.715, 'gloss', { color: '#E9F1F6', roughness: 0.05, metalness: 0.4, emissive: '#FFFFFF', emissiveIntensity: 0.12 }); const l = face(-4.2, s * 0.44, s * 0.72, 0.78, 0.93, 'gloss', { color: '#9E1018', roughness: 0.12, emissive: '#FF1A10', emissiveIntensity: 0.15 }); (g.tail = g.tail || []).push(l); face(0, s * 0.46, s * 0.60, 0.36, 0.43, 'gloss', { color: '#DDE6EA' }); }
    face(0, -0.40, 0.40, 0.325, 0.445, 'matt', { color: '#121416' }); face(0, -0.36, 0.36, 0.605, 0.685, 'matt', { color: '#15181B' }, 0.007); for (const z of [0.625, 0.65, 0.672]) face(0, -0.35, 0.35, z - 0.004, z + 0.004, 'chrome', {}, 0.012); face(-4.2, -0.70, 0.70, 0.36, 0.50, 'matt', { color: '#1A1C1F' });
    { const q = []; for (let i = 0; i <= 14; i++) { const y = lerp(-1, 1, i / 14) * 0.62; q.push([-4.2 - 0.047 * (1 - Math.pow(y / 0.66, 2)), y, 0.565]); } seam0(q); }
    const pl = (x, col) => { const s = K.screen(0.52, 0.11, { in: body, lit: false, px: 256, side: T.DoubleSide }); s.paint('p', (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = '#15181C'; c.font = '700 ' + H * 0.72 + 'px "IBM Plex Mono",monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.plate || '8A 2026', W / 2, H * 0.54); }); s.position.set(x > -2 ? 0.056 : -LEN - 0.056, 0, x > -2 ? 0.51 : 0.62); s.rotation.set(Math.PI / 2, x > -2 ? Math.PI / 2 : -Math.PI / 2, 0); return s; }; g.plates = [pl(0, '#F2F3EE'), pl(-4.2, '#F0D25A')];
    // seams of the doors and bonnet, handles, mirrors
    const seam = pts => { const t = K.tube(pts.map(p => cr(p[0], p[1], p[2])), 0.0035, 'matt', { in: body, cast: false, m: { color: '#0A0C0E' } }); return t; };
    for (const s of [-1, 1]) { const line = (x, z0, z1, dx) => { const q = []; for (let i = 0; i <= 12; i++) { const z = lerp(z0, z1, i / 12), xx = x + (dx || 0) * i / 12; q.push([xx, s * (sideY(xx, z) + 0.001), z]); } seam(q); }; line(-1.36, 0.27, 0.90, 0); line(-2.36, 0.27, 0.92, 0); line(-3.02, 0.62, 0.95, -0.24); const q = []; for (let i = 0; i <= 14; i++) { const x = lerp(-1.36, -2.98, i / 14); q.push([x, s * (sideY(x, 0.27) + 0.001), 0.27]); } seam(q);
      for (const x of [-2.20, -3.00]) K.box([0.17, 0.022, 0.028], 'chrome', { in: body, at: [x, s * (sideY(x, 0.80) + 0.012), 0.80], bevel: 0.008, m: { color: '#B9C0C8' } });
      const mir = K.group({ in: body, at: [-1.50, s * 0.94, 0.985] }); K.blob(0.085, (x, y, z) => 1 / Math.pow(Math.pow(Math.abs(x) / 0.75, 3) + Math.pow(Math.abs(y) / 1.15, 3) + Math.pow(Math.abs(z) / 0.8, 3), 1 / 3), 'gloss', { in: mir, m: paint, seg: 28 }); K.rod([-1.47, s * 0.86, 0.95], [-1.49, s * 0.92, 0.96], 0.014, 'plastic', { in: body, m: { color: '#15171A' } }); }
    { const q = []; for (let i = 0; i <= 16; i++) { const y = lerp(-1, 1, i / 16) * 0.80, x = -1.13 - 0.05 * (1 - Math.pow(y / 0.8, 2)); q.push([x, y, topZ(x, y) + 0.001]); } seam(q); }
    K.rod([-3.5, 0.22, 1.42], [-3.62, 0.22, 1.60], 0.003, 'rubber', { in: body });
    g.wheels = []; for (const x of [XF, XR]) for (const s of [-1, 1]) g.wheels.push(A.wheel(K, WR, 0.205, { in: g, at: [x, s * (HALFW(x) - 0.115), WR], flip: s > 0 }));
    g.roll = x => g.wheels.forEach(w => w.roll(x));
    g.brake = on => g.tail.forEach(l => { l.material.emissiveIntensity = on ? 3.2 : 0.15; });
    g.body = body; return g;
  };

  /* ---------------- noise ---------------- */
  const h3 = (i, j, k) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(k, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const n3 = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k); const L = (a, b, t) => a + (b - a) * t, p = (a, b, c) => h3(i + a, j + b, k + c); return L(L(L(p(0, 0, 0), p(1, 0, 0), u), L(p(0, 1, 0), p(1, 1, 0), u), v), L(L(p(0, 0, 1), p(1, 0, 1), u), L(p(0, 1, 1), p(1, 1, 1), u), v), w); };
  const fbm = (x, y, z, o) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * n3(x, y, z); n += a; a *= 0.5; x = x * 2.03 + 7.1; y = y * 2.03 - 3.7; z = z * 2.03 + 1.9; } return t / n; };
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t], hex3 = h => { const v = parseInt(h.slice(1), 16); return [v >> 16, v >> 8 & 255, v & 255]; };
  Object.assign(A, { n3, fbm, mix3, hex3 });
  /* colours on a sheet: col(i, j) → [r, g, b] 0…255 */
  const tint = (K, g, m, n, col) => { const c = new K.T.Color(), C = new Float32Array((m + 1) * (n + 1) * 3); let q = 0; for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++, q++) { const v = col(i, j); c.setRGB(clamp(v[0] / 255, 0, 1), clamp(v[1] / 255, 0, 1), clamp(v[2] / 255, 0, 1), K.T.SRGBColorSpace); C[q * 3] = c.r; C[q * 3 + 1] = c.g; C[q * 3 + 2] = c.b; } g.setAttribute('color', new K.T.BufferAttribute(C, 3)); return g; };
  A.tint = tint;

  /* ---------------- a sandstone pillar ----------------
     beds of rock standing one on another, split by upright joints, bushes on the ledges. r across, h high, at its foot */
  A.pillar = (K, o) => {
    o = Object.assign({ r: 0.4, h: 3, seed: 1, m: 84, n: 90, sx: 1, sy: 1, warm: 0.5 }, o); const { r, h, seed: sd, m, n } = o, bed = []; { const q = rng(sd * 77 + 3); let z = 0; while (z < h) { const t = h * (0.018 + 0.05 * q()); bed.push([z, 0.93 + 0.12 * q(), q(), 5 + Math.floor(9 * q()), q() * TAU]); z += t; } bed.top = z; bed.push([h + 1, 1, 0.5, 7, 0]); }
    const bedAt = z => { let a = 0, b = bed.length - 1; while (b - a > 1) { const c = a + b >> 1; bed[c][0] <= z ? a = c : b = c; } return bed[a]; };
    const block = (a, z) => { const q = bedAt(z), k = Math.floor(((a + q[4]) / TAU % 1 + 1) % 1 * q[3] * 2.4), v = h3(k, Math.round(q[4] * 1000), sd), u = Math.floor(z / h * 60), w = h3(k * 3 + Math.floor(a * 9), u, sd + 5); return [0.13 * (v - 0.5) + 0.05 * (w - 0.5), v * 0.6 + w * 0.4]; };
    const rad = (a, z) => { const c = Math.cos(a), s = Math.sin(a), u = z / h, big = 0.72 + 0.56 * fbm(c * 1.3 + sd, s * 1.3, u * 1.6 + sd, 3), joint = Math.pow(1 - Math.abs(2 * n3(c * 3.1 + sd * 3, s * 3.1, u * 0.7) - 1), 7), q = bedAt(z + 0.02 * h * (fbm(c * 2, s * 2, sd, 2) - 0.5)); return r * (big * q[1] + block(a, z)[0] - 0.26 * joint - 0.10 * u + 0.20 * Math.pow(1 - u, 4)) * (1 - 0.55 * Math.pow(clamp((u - 0.965) / 0.035, 0, 1), 2)); };
    const at = (i, j) => { const a = i / m * TAU, z = j === n ? h : h * Math.min(1, j / (n - 1)), k = j === n ? 0 : rad(a, z); return [k * Math.cos(a) * o.sx, k * Math.sin(a) * o.sy, z + (j >= n - 1 ? 0.012 * h * fbm(a * 2, sd, 0, 2) : 0)]; };
    const g = sheet(K, m, n, at), A0 = hex3('#9A7B60'), A1 = hex3('#C4A583'), A2 = hex3('#6E5A4C'), A3 = hex3('#3B3632'), GR = hex3('#34482A');
    tint(K, g, m, n, (i, j) => { const a = i / m * TAU, z = h * Math.min(1, j / (n - 1)), c = Math.cos(a), s = Math.sin(a), q = bedAt(z), k = fbm(c * 4 + sd, s * 4, z * 6 / h * 3, 4); const bk = block(a, z)[1]; let v = mix3(mix3(A2, A0, clamp(k * 1.7 - 0.2, 0, 1)), A1, clamp(q[2] * 0.6 + bk * 0.5 - 0.15, 0, 1)); const joint = Math.pow(1 - Math.abs(2 * n3(c * 3.1 + sd * 3, s * 3.1, z / h * 0.7) - 1), 9); v = mix3(v, A3, joint * 0.8); const streak = fbm(c * 9 + 3, s * 9, z / h * 1.2, 3); v = mix3(v, A3, clamp((streak - 0.50) * 4, 0, 0.8)); const ledge = rad(a, z) - rad(a, Math.min(h, z + h * 0.012)); const gr = clamp(ledge / r * 22 - 0.2 + (fbm(c * 5, s * 5 + sd, z / h * 14, 3) - 0.50) * 7, 0, 1) * (z / h > 0.06 ? 0.85 : 1); return mix3(v, GR, Math.max(gr, z / h > 0.985 ? 1 : 0, clamp(1 - z / h * 12, 0, 1))); });
    g.computeVertexNormals(); 
    const me = K.mesh(g, 'matt', Object.assign({}, o, { m: { color: '#FFFFFF', vertexColors: true, roughness: 0.97, flatShading: true, envMapIntensity: 0.7 } })); me.rad = rad; me.top = (a, k) => [Math.cos(a) * rad(a, h * 0.985) * k * o.sx, Math.sin(a) * rad(a, h * 0.985) * k * o.sy, h]; return me;
  };
  /* ---------------- trees ---------------- list: [x, y, z, height]; one draw for all of them */
  A.trees = (K, list, o) => {
    o = o || {}; const T = K.T, V = [], C = [], c = new T.Color(), r = rng(o.seed || 3), cone = (z0, z1, w, n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, k0 = 0.8 + 0.4 * ((i * 7) % 5) / 5, k1 = 0.8 + 0.4 * (((i + 1) % n * 7) % 5) / 5; V.push(Math.cos(a) * w * k0, Math.sin(a) * w * k0, z0 - w * 0.25 * (k0 - 0.8), Math.cos(b) * w * k1, Math.sin(b) * w * k1, z0 - w * 0.25 * (k1 - 0.8), 0, 0, z1); const s = 0.55 + 0.45 * z0; for (let q = 0; q < 3; q++) { const e = q < 2 ? s * 1.15 : s * 0.75; C.push(e, e, e); } } };
    if (o.round) { for (let k = 0; k < 6; k++) { const a = k * 1.1, d = k ? 0.17 : 0, R = 0.23 - 0.02 * k, zz = 0.62 + 0.10 * Math.sin(k * 2.3); const g0 = new T.IcosahedronGeometry(R, 1), P = g0.attributes.position; for (let i = 0; i < P.count; i++) { V.push(P.getX(i) + Math.cos(a) * d, P.getY(i) + Math.sin(a) * d, P.getZ(i) * 0.9 + zz); const e = 0.65 + 0.6 * (P.getZ(i) / R * 0.5 + 0.5); C.push(e, e, e); } } for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, b = (i + 1) / 5 * TAU; V.push(Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0, Math.cos(b) * 0.03, Math.sin(b) * 0.03, 0, 0, 0, 0.6); for (let q = 0; q < 3; q++) C.push(0.5, 0.36, 0.25); } }
    else { cone(0.10, 0.52, 0.23, 9); cone(0.32, 0.74, 0.18, 9); cone(0.54, 1.0, 0.125, 8); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.computeVertexNormals();
    const sw = K.swarm(list.length, g, 'matt', { m: { color: '#FFFFFF', vertexColors: true, roughness: 1, side: T.DoubleSide }, in: o.in, cast: o.cast }), q = new T.Quaternion(), up = new T.Vector3(0, 0, 1), cols = o.colours || ['#3F5A33', '#4C6A38', '#35502F', '#56713F'];
    list.forEach((t, i) => { q.setFromAxisAngle(up, r() * TAU); const w = 0.8 + 0.5 * r(); sw.at(i, t[0], t[1], t[2], [t[3] * w, t[3] * w, t[3]], q.clone()); sw.tint(i, cols[Math.floor(r() * cols.length)]); }); sw.done(); return sw;
  };
  /* layers of mist: soft sheets that drift. boxes: [x, y, z, width, height, alpha] */
  A.mist = (K, list, o) => { o = o || {}; const t = pic(K, 'mist', 512, 256, (x, w, h) => { const im = x.createImageData(w, h); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = i / w * 2 - 1, v = j / h * 2 - 1, e = Math.pow(clamp(1 - u * u, 0, 1), 1.4) * Math.pow(clamp(1 - v * v, 0, 1), 1.8), f = fbm(i / w * 5, j / h * 3.2, 4, 5), q = (j * w + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = 255; im.data[q + 3] = 255 * clamp(e * (f * 1.9 - 0.32), 0, 1); } x.putImageData(im, 0, 0); });
    const S = list.map(b => { const s = new K.T.Sprite(new K.T.SpriteMaterial({ map: t, color: o.colour || '#E9DDD6', transparent: true, depthWrite: false, opacity: b[5] })); s.position.set(b[0], b[1], b[2]); s.scale.set(b[3], b[4], 1); s.renderOrder = 1; (o.in || K.root).add(s); return s; }); return { step: t2 => S.forEach((s, i) => { s.position.x = list[i][0] + 0.12 * Math.sin(t2 * 0.05 + i * 1.7); }), set: a => S.forEach((s, i) => { s.material.opacity = list[i][5] * a; }) }; };

  /* ---------------- the lift on the cliff ---------------- 1 unit = 100 m. The shaft stands on (0, 0); the graph reaches out to −X */
  A.CLIFF = { H: 3.26, U: 0.01 };
  A.cliff = (K, o) => {
    o = o || {}; const T = K.T, H = 3.26, g = K.group(o);
    const list = [[1.05, 0.62, 0.92, 3.42, 11, 1.25, 0.75], [2.25, 0.9, 0.75, 3.05, 5, 1, 1], [0.25, 1.75, 0.55, 3.0, 7, 1, 1]];
    const far = [[-1.5, 3.2, 0.42, 2.7, 21], [-2.6, 4.3, 0.5, 2.35, 22], [-3.5, 3.3, 0.36, 2.0, 23], [-4.7, 4.6, 0.6, 2.55, 24], [-6.0, 3.9, 0.45, 1.9, 25], [-0.5, 4.6, 0.5, 3.1, 26], [1.2, 4.2, 0.6, 3.3, 27], [3.2, 3.2, 0.7, 2.7, 28], [-7.4, 5.4, 0.7, 2.6, 29], [-5.4, 6.4, 0.6, 3.0, 30], [-2.0, 6.2, 0.6, 3.1, 31], [4.6, 5.0, 0.8, 3.0, 32], [-8.8, 4.6, 0.5, 2.0, 33]];
    const T1 = [], pil = (x, y, r, h, seed, sx, sy, fine) => { const p = A.pillar(K, { in: g, at: [x, y, -0.35], r, h: h + 0.35, seed, sx: sx || 1, sy: sy || 1, m: fine ? 190 : 90, n: fine ? 230 : 110, cast: fine, receive: fine }), q = rng(seed * 31); for (let i = 0; i < (fine ? 46 : 16); i++) { const a = q() * TAU, k = Math.sqrt(q()) * 0.93, t = p.top(a, k); T1.push([x + t[0], y + t[1], h - 0.02, (fine ? 0.10 : 0.12) * (0.6 + 0.8 * q())]); } for (let i = 0; i < (fine ? 900 : 170); i++) { const a = q() * TAU, z = q() * (h - 0.1), rr = p.rad(a, z + 0.35); T1.push([x + Math.cos(a) * rr * (sx || 1) * 0.985, y + Math.sin(a) * rr * (sy || 1) * 0.985, z, (fine ? 0.03 : 0.05) + 0.05 * q()]); } };
    list.forEach(p => pil(p[0], p[1], p[2], p[3], p[4], p[5], p[6], true)); far.forEach(p => pil(p[0], p[1], p[2], p[3], p[4], 1, 1, false));
    // the valley floor: forest falling away to the left
    const gz = (x, y) => -0.30 + 0.16 * fbm(x * 0.8 + 3, y * 0.8, 1, 3) - 0.05 + 0.24 * sm(-0.2, 1.4, x) * sm(-2.2, -0.2, y), m = 70, n = 44, gx = i => -10 + 17 * i / m, gy = j => -2.6 + 11 * j / n;
    const gr = sheet(K, m, n, (i, j) => [gx(i), gy(j), gz(gx(i), gy(j))]); tint(K, gr, m, n, (i, j) => mix3(hex3('#2E4226'), hex3('#59683C'), fbm(gx(i) * 3, gy(j) * 3, 2, 4))); K.mesh(gr, 'matt', { in: g, m: { color: '#FFFFFF', vertexColors: true, roughness: 1, side: T.DoubleSide } });
    { const q = rng(9); for (let i = 0; i < 5200; i++) { const x = -9.6 + 15 * q(), y = -2.3 + 8.5 * q() * q(); if (Math.abs(x) < 0.32 && y < 0.3) continue; T1.push([x, y, gz(x, y) - 0.005, 0.10 + 0.10 * q()]); } }
    A.trees(K, T1, { in: g, seed: 5, colours: ['#2F4628', '#3C5A30', '#28401F', '#4A6636', '#5C6F3A'] });
    // the tower: four legs, rails and cross-bracing, tied to the rock at every eighth of its height
    const W = 0.17, D = 0.17, L = []; const steel = { color: '#8E9AA6', roughness: 0.45 };
    for (const a of [-1, 1]) for (const b of [-1, 1]) K.rod([a * W, b * D, -0.05], [a * W, b * D, H + 0.06], 0.011, 'steel', { in: g, m: steel });
    const br = []; for (let k = 0; k < 26; k++) { const z0 = k * H / 26, z1 = (k + 1) * H / 26; for (const b of [-1, 1]) { br.push([[-W, b * D, z0], [W, b * D, z0]]); br.push([[-W * b, b * D, z0], [W * b, b * D, z1]]); br.push([[b * W, -D, z0], [b * W, D, z0]]); if (b > 0) br.push([[b * W, -D, z0], [b * W, D, z1]]); } }
    const bar = K.swarm(br.length, new T.CylinderGeometry(1, 1, 1, 6).rotateX(Math.PI / 2), 'steel', { in: g, m: steel }), qq = new T.Quaternion(), Z = new T.Vector3(0, 0, 1); br.forEach(([p, q], i) => { const d = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(); qq.setFromUnitVectors(Z, d.normalize()); bar.at(i, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, [0.0045, 0.0045, l], qq.clone()); }); bar.done();
    for (let k = 1; k <= 7; k++) K.rod([W, D, k * H / 8], [0.55, 0.5, k * H / 8 + 0.01], 0.009, 'steel', { in: g, m: steel });
    // stations
    K.box([0.62, 0.50, 0.03], 'matt', { in: g, at: [0.10, 0.08, -0.03], m: { color: '#8A857C' } }); const top = K.group({ in: g, at: [0.30, 0.16, H] }); K.box([0.36, 0.42, 0.02], 'matt', { in: top, at: [0.06, 0, -0.005], m: { color: '#8A857C' } }); K.box([0.30, 0.34, 0.10], 'glass', { in: top, at: [0.10, 0, 0.06], bevel: 0, m: { opacity: 0.18, color: '#FFE9BE' } }); K.box([0.42, 0.46, 0.022], 'gloss', { in: top, at: [0.08, 0, 0.125], m: { color: '#7A2F2A' } }); K.lamp('#FFD9A0', 0.35, { in: top, at: [0.08, 0, 0.09], range: 1.2 });
    g.mist = A.mist(K, [[-1.2, 2.2, 0.35, 4.2, 1.1, 0.55], [-4.4, 2.6, 0.3, 5.5, 1.3, 0.62], [-3.0, 3.8, 0.9, 6.5, 1.4, 0.5], [1.9, 2.6, 0.7, 3.6, 1.2, 0.5], [-6.5, 3.4, 0.7, 5, 1.6, 0.6], [-1.0, 5.4, 1.4, 8, 1.6, 0.5], [2.8, -0.2, 0.05, 2.4, 0.5, 0.35]], { in: g, colour: o.mist || '#E7D3CB' });
    return g;
  };
  /* the lift: a glass car with a lamp, drawn about 8 times too big so that it can be seen. z = 0 is its floor */
  A.liftCar = (K, o) => {
    o = o || {}; const g = K.group(o), w = 0.27, d = 0.27, h = 0.25; K.box([w, d, 0.018], 'steel', { in: g, at: [0, 0, 0.009] }); K.box([w, d, 0.022], 'gloss', { in: g, at: [0, 0, h], m: { color: '#C23B2E' } });
    for (const a of [-1, 1]) for (const b of [-1, 1]) K.box([0.012, 0.012, h], 'steel', { in: g, at: [a * (w / 2 - 0.006), b * (d / 2 - 0.006), h / 2] });
    K.box([w * 0.95, d * 0.95, h * 0.9], 'glass', { in: g, at: [0, 0, h / 2], bevel: 0, m: { opacity: 0.16, color: '#FFF0CF', side: K.T.FrontSide } }); K.box([w * 0.8, d * 0.8, 0.006], 'glow', { in: g, at: [0, 0, h - 0.016], m: { color: '#FFE7B0' } }); K.lamp('#FFDCA0', 0.5, { in: g, at: [0, -0.05, h * 0.6], range: 1.6 }); for (const s of [-1, 1]) K.rod([s * w * 0.3, 0, h], [s * w * 0.3, 0, h + 0.03], 0.008, 'steel', { in: g }); K.box([0.02, d * 0.8, 0.05], 'steel', { in: g, at: [0, 0, h + 0.035] }); return g;
  };

  /* ---------------- skies that are not Earth's blue ---------------- low, high: colours; sun: direction; glow: its colour */
  A.dome = (K, o) => { const T = K.T, m = new T.Mesh(new T.SphereGeometry(o.r || 900, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { a: { value: new T.Color(o.low) }, b: { value: new T.Color(o.high) }, c: { value: new T.Color(o.glow || '#FFFFFF') }, s: { value: new T.Vector3(...(o.sun || [0, 1, 0.2])).normalize() }, st: { value: o.stars || 0 } },
    vertexShader: 'varying vec3 v; void main(){ v = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec3 v; uniform vec3 a, b, c, s; uniform float st; float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } void main(){ vec3 d = normalize(v); float u = pow(clamp(d.z, 0.0, 1.0), 0.55); vec3 k = mix(a, b, u); float q = max(dot(d, s), 0.0); k += c * (pow(q, 1200.0) * 1.6 + pow(q, 60.0) * 0.35 + pow(q, 8.0) * 0.16); if (st > 0.0) { vec3 g = floor(d * 110.0), f = fract(d * 110.0) - 0.5; k += st * step(0.988, h(g)) * smoothstep(0.32, 0.0, length(f)) * (0.3 + 0.7 * h(g + 7.0)) * smoothstep(0.02, 0.2, d.z); } gl_FragColor = vec4(k, 1.0);\n#include <colorspace_fragment>\n}' }));
    m.renderOrder = -10; K.root.add(m); return m; };

  /* ---------------- a ribbon that can be bent every frame ---------------- set(i → [x, y, z, sideways x, y, z]) */
  A.ribbon = (K, n, m, o) => { const T = K.T, g = new T.BufferGeometry(), P = new T.BufferAttribute(new Float32Array(n * 6), 3), U = new T.BufferAttribute(new Float32Array(n * 4), 2), I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', P); g.setAttribute('uv', U); g.setIndex(I);
    const me = K.mesh(g, m, Object.assign({ cast: true }, o)); me.frustumCulled = false; me.set = (k, f) => { k = Math.min(n, k); for (let i = 0; i < k; i++) { const p = f(i); P.setXYZ(i * 2, p[0] - p[3], p[1] - p[4], p[2] - p[5]); P.setXYZ(i * 2 + 1, p[0] + p[3], p[1] + p[4], p[2] + p[5]); U.setXY(i * 2, p[6] || 0, 0); U.setXY(i * 2 + 1, p[6] || 0, 1); } g.setDrawRange(0, Math.max(0, (k - 1) * 6)); P.needsUpdate = U.needsUpdate = true; if (!(o && o.flat)) g.computeVertexNormals(); me.visible = k > 1; }; return me; };

  /* ---------------- Mars ---------------- in metres. o.z(x, y) is the model's own ground; the picture adds only small stones */
  A.mars = (K, o) => {
    const T = K.T, g = K.group(o), [x0, y0, x1, y1] = o.box, z = o.z, m = o.m || 190, n = o.n || 210, X = i => lerp(x0, x1, i / m), Y = j => lerp(y0, y1, j / n), zz = (x, y) => z(x, y) + 0.10 * (fbm(x * 0.35, y * 0.35, 4, 3) - 0.5);
    const gg = sheet(K, m, n, (i, j) => [X(i), Y(j), zz(X(i), Y(j))]), D = hex3('#A5623A'), L = hex3('#CB8D5C'), R = hex3('#6B3F2A'), S = hex3('#D9A877');
    tint(K, gg, m, n, (i, j) => { const x = X(i), y = Y(j), e = 1.4, sl = Math.hypot(z(x + e, y) - z(x - e, y), z(x, y + e) - z(x, y - e)) / (2 * e), f = fbm(x * 0.05, y * 0.05, 1, 5), r = Math.sin((x * 0.8 + y * 0.35 + 6 * fbm(x * 0.06, y * 0.06, 9, 2)) * 1.5); let v = mix3(D, L, clamp(f * 2 - 0.5, 0, 1)); v = mix3(v, S, 0.18 * (0.5 + 0.5 * r) * clamp(1 - sl * 4, 0, 1)); return mix3(v, R, clamp(sl * 1.7 - 0.25, 0, 0.9)); });
    const grain = pic(K, 'marsGrain', 512, 512, (x, w, h, r) => { x.fillStyle = '#C9C9C9'; x.fillRect(0, 0, w, h); for (let i = 0; i < 26000; i++) { const s = 1 + 2.4 * r() * r(), k = r(); x.globalAlpha = 0.35; x.fillStyle = k < 0.5 ? '#8E8E8E' : '#FFFFFF'; x.fillRect(r() * w, r() * h, s, s); } x.globalAlpha = 1; for (let i = 0; i < 260; i++) { const a = r() * w, b = r() * h, s = 1.5 + 5 * r() * r(); x.fillStyle = 'rgba(60,50,45,.7)'; x.beginPath(); x.ellipse(a + s * 0.5, b + s * 0.4, s, s * 0.8, 0, 0, TAU); x.fill(); x.fillStyle = '#B5ADA6'; x.beginPath(); x.ellipse(a, b, s * 0.9, s * 0.7, 0.4, 0, TAU); x.fill(); } }).clone(); grain.repeat.set((x1 - x0) / 9, (y1 - y0) / 9); grain.needsUpdate = true; K.sc.trash.push(grain);
    // uv of the sheet runs i→u, j→v: true to the ground
    g.ground = K.mesh(gg, 'matt', { in: g, m: { color: '#FFFFFF', vertexColors: true, map: grain, bumpMap: grain, bumpScale: 3, roughness: 1, side: T.DoubleSide } });
    const q = rng(41), ge = new T.IcosahedronGeometry(1, 1), P = ge.attributes.position; for (let i = 0; i < P.count; i++) { const k = 0.72 + 0.55 * n3(P.getX(i) * 1.6 + 5, P.getY(i) * 1.6, P.getZ(i) * 1.6); P.setXYZ(i, P.getX(i) * k, P.getY(i) * k * 0.85, P.getZ(i) * k * 0.62); } ge.computeVertexNormals();
    const N = o.rocks || 900, st = K.swarm(N, ge, 'matt', { in: g, m: { color: '#FFFFFF', roughness: 0.95, flatShading: true } }), Q = new T.Quaternion(), up = new T.Vector3(0, 0, 1); let k = 0; for (let t = 0; k < N && t < N * 6; t++) { const x = lerp(x0, x1, q()), y = lerp(y0, y1, q()), s = 0.16 + 1.5 * Math.pow(q(), 9) + 0.25 * q(); if (o.clear && o.clear(x, y, s)) continue; Q.setFromAxisAngle(up, q() * TAU); st.at(k, x, y, zz(x, y) + s * 0.12, s, Q.clone()); st.tint(k, ['#8A4E32', '#77452F', '#A0623F', '#5F4034', '#B0764E'][Math.floor(q() * 5)]); k++; } st.done(k);
    g.z = zz; return g;
  };
  /* a rover after the big ones on Mars: six wheels on rocker arms, mast with two eyes, power unit at the back, dish and arm.
     3.0 m long, nose along +X, wheels on z = 0 */
  A.rover = (K, o) => {
    o = Object.assign({ colour: '#E9E6DE' }, o); const g = K.group(o), b = K.group({ in: g }), W = { color: o.colour, roughness: 0.55 }, dk = { color: '#2A2D31', roughness: 0.7 }, al = { color: '#C9CDD1', roughness: 0.4 };
    K.box([1.75, 1.25, 0.42], 'plastic', { in: b, at: [0, 0, 0.98], bevel: 0.03, m: W }); K.box([1.95, 1.42, 0.06], 'plastic', { in: b, at: [0.03, 0, 1.22], bevel: 0.015, m: W }); K.box([1.5, 1.0, 0.08], 'matt', { in: b, at: [0, 0, 0.74], m: dk });
    for (const [x, y, w, d, h, c] of [[0.55, 0.35, 0.34, 0.3, 0.12, '#D8B45A'], [0.1, -0.35, 0.5, 0.34, 0.09, '#B9BEC4'], [-0.35, 0.3, 0.42, 0.36, 0.14, '#C9CDD1'], [0.62, -0.42, 0.22, 0.22, 0.10, '#8C6A3A']]) K.box([w, d, h], 'plastic', { in: b, at: [x, y, 1.25 + h / 2], bevel: 0.012, m: { color: c, roughness: 0.45, metalness: 0.4 } });
    K.box([1.72, 0.012, 0.30], 'gloss', { in: b, at: [0, -0.632, 0.99], bevel: 0, m: { color: o.stripe || '#C23B2E', roughness: 0.5 } }); K.box([1.72, 0.012, 0.30], 'gloss', { in: b, at: [0, 0.632, 0.99], bevel: 0, m: { color: o.stripe || '#C23B2E', roughness: 0.5 } });
    { const s = K.screen(0.6, 0.3, { in: b, lit: false, px: 256, clear: true, at: [0.1, -0.642, 0.99], rot: [Math.PI / 2, 0, 0] }); s.paint('n', (x, w, h) => { x.fillStyle = '#FFFFFF'; x.font = '700 ' + h * 0.86 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.name || 'A', w / 2, h * 0.54); }); }
    // power unit with its cooling fins, at the back
    const p = K.group({ in: b, at: [-1.12, 0, 1.14], rot: [0, -0.45, 0] }); K.cyl(0.17, 0.62, 'matt', { in: p, at: [0, 0, -0.3], m: { color: '#3A3D42' } }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.box([0.24, 0.012, 0.56], 'matt', { in: p, at: [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0], rot: [0, 0, a], bevel: 0, m: { color: '#54585E' } }); }
    // mast, head and eyes
    K.cyl(0.055, 0.86, 'plastic', { in: b, at: [0.72, -0.40, 1.24], m: W }); const hd = K.group({ in: b, at: [0.74, -0.40, 2.16] }); K.box([0.26, 0.52, 0.24], 'plastic', { in: hd, bevel: 0.03, m: W }); K.cyl(0.085, 0.05, 'gloss', { in: hd, at: [0.12, 0, 0.02], dir: [1, 0, 0], m: { color: '#0E1216', roughness: 0.06 } }); for (const s of [-1, 1]) K.cyl(0.035, 0.05, 'gloss', { in: hd, at: [0.12, s * 0.19, -0.03], dir: [1, 0, 0], m: { color: '#0E1216', roughness: 0.06 } }); g.head = hd;
    // dish, aerial
    const di = K.group({ in: b, at: [-0.45, -0.42, 1.25] }); K.cyl(0.022, 0.42, 'aluminium', { in: di }); const pl = K.group({ in: di, at: [0, 0, 0.5], rot: [-0.5, 0.35, 0] }); K.lathe([[0, 0.0], [0.22, 0.03], [0.225, 0.045], [0, 0.02]], 'plastic', { in: pl, m: { color: '#D9DCDf', roughness: 0.5, side: K.T.DoubleSide } }); K.rod([-0.6, 0.5, 1.25], [-0.6, 0.5, 2.0], 0.022, 'plastic', { in: b, m: dk });
    // folded arm in front
    K.rod([0.95, 0.35, 0.92], [1.35, 0.05, 1.02], 0.05, 'aluminium', { in: b, m: al }); K.rod([1.35, 0.05, 1.02], [1.12, -0.35, 0.86], 0.042, 'aluminium', { in: b, m: al }); K.cyl(0.13, 0.22, 'matt', { in: b, at: [1.14, -0.36, 0.72], m: { color: '#4A4E54' } });
    // wheels on rocker arms
    const R = 0.265; g.R = R; g.wheels = []; for (const s of [-1, 1]) { const y = s * 0.98, ax = [1.08, -0.10, -1.08]; K.rod([0.3, s * 0.68, 0.95], [1.08, s * 0.80, 0.72], 0.042, 'aluminium', { in: g, m: al }); K.rod([1.08, s * 0.80, 0.74], [1.08, s * 0.80, R], 0.036, 'aluminium', { in: g, m: al }); K.rod([0.3, s * 0.68, 0.95], [-0.58, s * 0.78, 0.60], 0.042, 'aluminium', { in: g, m: al }); K.rod([-0.58, s * 0.78, 0.60], [-0.10, s * 0.80, R], 0.036, 'aluminium', { in: g, m: al }); K.rod([-0.58, s * 0.78, 0.60], [-1.08, s * 0.80, R + 0.1], 0.036, 'aluminium', { in: g, m: al }); K.rod([-1.08, s * 0.80, R + 0.12], [-1.08, s * 0.80, R], 0.036, 'aluminium', { in: g, m: al }); K.cyl(0.07, 0.10, 'aluminium', { in: g, at: [0.3, s * 0.62, 0.95], dir: [0, s, 0], m: al });
      ax.forEach(x => { const w = K.group({ in: g, at: [x, y, R] }), t = K.group({ in: w }), u = K.group({ in: t, rot: [Math.PI / 2, 0, 0] }); K.lathe([[R * 0.93, -0.19], [R, -0.18], [R, 0.18], [R * 0.93, 0.19], [R * 0.92, 0]], 'aluminium', { in: u, seg: 40, m: { color: '#8D9197', roughness: 0.5, side: K.T.DoubleSide } }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; K.box([0.018, 0.014, 0.36], 'aluminium', { in: u, at: [Math.cos(a) * R, Math.sin(a) * R, 0], rot: [0, 0, a], bevel: 0, cast: false, m: { color: '#74787E' } }); } for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.box([R * 0.92, 0.03, 0.05], 'aluminium', { in: u, at: [Math.cos(a) * R * 0.46, Math.sin(a) * R * 0.46, 0], rot: [0, 0, a + 0.2], bevel: 0, cast: false, m: al }); } K.cyl(0.07, 0.14, 'matt', { in: u, at: [0, 0, -0.07], m: dk }); g.wheels.push(t); }); }
    g.roll = x => g.wheels.forEach(t => { t.rotation.y = x / R; }); return g;
  };
  /* the lander: a six-sided deck on three legs with a ramp, a dish and gold foil */
  A.lander = (K, o) => {
    const g = K.group(o), foil = { color: '#D9A441', roughness: 0.35, metalness: 0.9, flatShading: true }, hexa = (r, h, z, m, mo) => K.lathe([[0, z], [r, z], [r, z + h], [0, z + h]], m, { in: g, seg: 6, m: Object.assign({ flatShading: true }, mo) });
    hexa(1.65, 0.10, 1.55, 'plastic', { color: '#E9E6DE' }); hexa(1.45, 0.62, 0.92, 'matt', foil); hexa(1.62, 0.07, 0.86, 'plastic', { color: '#C9CDD1' });
    for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.52, c = Math.cos(a), s = Math.sin(a); K.rod([c * 1.35, s * 1.35, 1.2], [c * 2.5, s * 2.5, 0.16], 0.06, 'aluminium', { in: g }); K.rod([c * 1.35, s * 1.35, 0.9], [c * 2.1, s * 2.1, 0.55], 0.04, 'aluminium', { in: g }); K.cyl(0.38, 0.09, 'aluminium', { in: g, at: [c * 2.5, s * 2.5, 0.03], r2: 0.24 }); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.8; K.lathe([[0.05, 0.42], [0.13, 0], [0.12, 0], [0.04, 0.42]], 'castIron', { in: g, at: [Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.46], m: { side: K.T.DoubleSide } }); K.sphere(0.27, 'gloss', { in: g, at: [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 1.86], m: { color: i % 2 ? '#D9DCDf' : '#8FA3B0', roughness: 0.35 } }); }
    K.cyl(0.05, 1.2, 'aluminium', { in: g, at: [-0.7, 0.2, 1.65] }); const d = K.group({ in: g, at: [-0.7, 0.2, 2.9], rot: [-0.7, 0.4, 0] }); K.lathe([[0, 0], [0.35, 0.05], [0.62, 0.17], [0.63, 0.19], [0.34, 0.08], [0, 0.03]], 'plastic', { in: d, m: { color: '#F0EEE8', side: K.T.DoubleSide } }); K.rod([0, 0, 0], [0, 0, 0.42], 0.02, 'aluminium', { in: d }); K.cyl(0.05, 0.08, 'gloss', { in: d, at: [0, 0, 0.4] });
    { const f = K.box([0.9, 0.012, 0.5], 'paper', { in: g, at: [0, -1.44, 1.24], bevel: 0, m: { color: '#EDEBE4' } }); } return g;
  };
})();
