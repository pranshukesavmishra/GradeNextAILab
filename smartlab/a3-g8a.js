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
})();
