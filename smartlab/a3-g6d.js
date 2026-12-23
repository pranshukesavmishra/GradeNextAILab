/* ============================================================
   A3 · GRADE 6 UNIT D — the scenery and instruments of the weather labs,
   built on GL3 (docs/GL3_GUIDE.md). window.A3_6D.<name> = (K, o) => object

   Land and sky
     land      a block of real-looking country: painted from height, slope and
               noise, cut open on any side to show its soil, rock and water
     sea       water with moving ripples and a cut face
     river     a ribbon of flowing water laid along a path
     cloud     a volume of cloud (a ray-marched field of drops): the lab says
               where cloud is, as a GLSL function; light and shade follow
     rain      falling streaks, snow by the same call
     trees     conifers and broadleaves, thousands in one draw
     beads     parcels of water moving along a path, one bead = a fixed amount
   Nothing here touches window.THREE until a stage is drawn; every random
   number is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_6D = window.A3_6D || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const ridge = (x, y, o, s) => { let a = 0.5, t = 0, n = 0, w = 1; for (let k = 0; k < (o || 5); k++) { let v = 1 - Math.abs(2 * noise(x, y, (s || 0) + k) - 1); v *= v * w; w = clamp(v * 1.6, 0, 1); t += a * v; n += a; a *= 0.5; x = x * 2.07 + 5.3; y = y * 2.07 + 11.9; } return t / n; };
  Object.assign(A3, { hash, noise, fbm, ridge, smooth: sm });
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
  A3.sea = (K, w, d, o) => {
    o = o || {}; const g = K.group(o), m = A3.water(K, Object.assign({ tile: w * 3, ar: d / w }, o)), T = K.T; g.top = K.mesh(new T.PlaneGeometry(w, d), m, { in: g, order: 3, cast: false }); g.mat = m;
    if (o.depth) { const f = (len, at, rot, dep) => { const n = 40, v = [], id = []; for (let i = 0; i <= n; i++) { const X = (i / n - 0.5) * len; v.push(X, 0, 0, X, 0, -dep(i / n)); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.setIndex(id); G.computeVertexNormals(); return K.mesh(G, new T.MeshPhysicalMaterial({ color: '#2C7BA6', transparent: true, opacity: 0.62, roughness: 0.25, side: T.DoubleSide, depthWrite: false }), { in: g, at, rot, order: 3, cast: false }); }; g.s = f(w, [0, -d / 2 - 0.001, 0], [0, 0, 0], o.depth.s || (() => 0.1)); if (o.depth.w) g.w = f(d, [-w / 2 - 0.001, 0, 0], [0, 0, -Math.PI / 2], o.depth.w); }
    g.step = t => { m.flow.offset.set(t * 0.012, t * 0.007); }; return g;
  };
  /* a river: pts = [[x, y], …] in the land's plane, width at each end, laid on land.z just above the bed */
  A3.river = (K, land, pts, o) => {
    o = Object.assign({ w0: 0.015, w1: 0.05, lift: 0.004, n: 120 }, o); const T = K.T, C = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], 0)), false, 'catmullrom', 0.5), v = [], uv = [], id = []; let L = 0, last = null;
    const path = []; for (let i = 0; i <= o.n; i++) { const f = i / o.n, p = C.getPoint(f), q = C.getTangent(f), W = lerp(o.w0, o.w1, f) / 2; if (last) L += Math.hypot(p.x - last.x, p.y - last.y); last = p; const z = Math.min(o.min == null ? land.z(p.x, p.y) : Math.max(o.min, land.z(p.x, p.y)), path.length ? path[path.length - 1][2] - o.lift : 1e9) + o.lift;   // a river never runs uphill; min: the level it starts from, when that is a lake's
      path.push([p.x, p.y, z]); v.push(p.x - q.y * W, p.y + q.x * W, z, p.x + q.y * W, p.y - q.x * W, z); uv.push(0, L / 0.12, 1, L / 0.12); if (i < o.n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setIndex(id); G.computeVertexNormals(); const m = A3.water(K, { tile: 1, chop: 0.8, m: Object.assign({ color: '#3B93BE', opacity: 0.9, side: T.DoubleSide }, o.m) }), r = K.mesh(G, m, { in: o.in, order: 3, cast: false }); r.path = path; r.step = (t, sp) => { m.flow.offset.y = -t * (sp == null ? 0.5 : sp); }; return r;
  };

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

  /* ---------------- parcels on a path ----------------
     pts: the path; n beads at most. .run(phase, density 0…1): the beads sit where `phase` (paths travelled) puts them,
     so stopping the phase stops the beads. */
  A3.beads = (K, pts, n, r, colour, o) => { const T = K.T, C = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5), sw = K.swarm(n, r, 'gloss', Object.assign({ seg: 12, m: { color: colour, roughness: 0.2, emissive: colour, emissiveIntensity: 0.25 } }, o)), LEN = C.getLength(), tmp = new T.Vector3(); C.arcLengthDivisions = 200; const LUT = C.getSpacedPoints(200); sw.len = LEN; sw.curve = C;
    sw.run = (ph, den, fade) => { const m = Math.round(clamp(den, 0, 1) * n); for (let i = 0; i < m; i++) { const f = ((i / m + ph) % 1 + 1) % 1, a = Math.min(199.999, f * 200), j = Math.floor(a), k = a - j; tmp.copy(LUT[j]).lerp(LUT[j + 1], k); const s = Math.min(1, f * 9, (1 - f) * 9); sw.at(i, tmp.x + (o && o.jit ? (hash(i, 1, 70) - 0.5) * o.jit : 0), tmp.y + (o && o.jit ? (hash(i, 2, 70) - 0.5) * o.jit : 0), tmp.z, Math.max(0.05, s) * (fade ? fade(f) : 1)); } sw.done(m); }; return sw; };

  /* ============================================================
     THINGS ON THE BENCH
     ============================================================ */
  /* a leaf of a real shape: s along the blade, t across. Veins and colour are painted; the blade folds on its midrib */
  const LEAF = {
    sunflower: { w: s => 0.40 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.60)), 0.85) * (1 + 0.045 * Math.abs(Math.sin(s * 46))), droop: 0.34, k: 0.50, col: ['#4F8A34', '#7FB04E'] },
    bean: { w: s => 0.37 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.68)), 0.9) * (1 - 0.25 * s), droop: 0.30, k: 0.42, col: ['#3F8038', '#74AD55'] },
    oak: { w: s => 0.34 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.95)), 0.55) * (0.62 + 0.38 * Math.abs(Math.cos(s * 14.2))), droop: 0.14, k: 0.40, col: ['#3E6B2C', '#6E9440'] },
    maize: { w: s => 0.062 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.42)), 0.6), droop: 0.75, k: 0.088, col: ['#4B8F3A', '#8DBB57'] }
  };
  const LT = {};
  function leafTex(T, kind) {
    if (LT[kind]) return LT[kind]; const q = LEAF[kind], c = canvas(256, 512), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, q.col[0]); g.addColorStop(0.5, q.col[1]); g.addColorStop(1, q.col[0]); x.fillStyle = g; x.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 2600; i++) { x.fillStyle = hash(i, 1, 4) > 0.5 ? 'rgba(30,60,20,.10)' : 'rgba(210,235,150,.09)'; const r = 1 + hash(i, 2, 4) * 5; x.fillRect(hash(i, 3, 4) * 256, hash(i, 4, 4) * 512, r, r); }
    x.strokeStyle = 'rgba(214,232,170,.75)'; x.lineCap = 'round'; const mz = kind === 'maize'; for (let i = 0; i < (mz ? 15 : 11); i++) { if (mz) { x.lineWidth = i === 7 ? 9 : 1.4; const u = 8 + i * 17; x.beginPath(); x.moveTo(u, 0); x.lineTo(u, 512); x.stroke(); } else { const y = 490 - i * 44; [-1, 1].forEach(d => { x.lineWidth = 3.4 - i * 0.16; x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 + d * 60, y - 26, 128 + d * 122, y - 84); x.stroke(); x.lineWidth = 1; for (let k = 1; k < 5; k++) { const a = 128 + d * 24 * k, b = y - 18 * k; x.beginPath(); x.moveTo(a, b); x.lineTo(a + d * 15, b + 17); x.stroke(); } }); } }
    if (!mz) { x.lineWidth = 8; x.beginPath(); x.moveTo(128, 512); x.lineTo(128, 6); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return (LT[kind] = t);
  }
  A3.leafGeo = (T, kind, L) => { const q = LEAF[kind], ns = kind === 'sunflower' ? 60 : 44, nt = 8, P = [], U = [], I = []; for (let i = 0; i <= ns; i++) { const s = i / ns, w = q.w(clamp(s, 0.001, 0.999)) * L, x = L * s * (1 - 0.10 * q.droop * s), z = -q.droop * L * s * s * 0.75 + 0.12 * L * s; for (let j = 0; j <= nt; j++) { const t = j / nt * 2 - 1; P.push(x, t * w, z + Math.abs(t) * w * 0.28 + 0.012 * L * Math.sin(s * 19 + t * 3) * Math.abs(t)); U.push(t * 0.5 + 0.5, s); if (i < ns && j < nt) { const a = i * (nt + 1) + j; I.push(a, a + nt + 1, a + 1, a + 1, a + nt + 1, a + nt + 2); } } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
  /* a cut shoot standing at `at`: area = all its leaves together, cm². g.leaf is the shared leaf material; g.tops = a point on each leaf */
  A3.shoot = (K, o) => {
    const T = K.T, g = K.group(o), kind = o.kind, q = LEAF[kind], n = kind === 'maize' ? 4 : 6, L = Math.sqrt(o.area / 1e4 / n / q.k), h = o.h || 0.17; g.leaf = K.mat('leaf', { color: '#FFFFFF', map: leafTex(T, kind), roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.5, envMapIntensity: 0.7 });
    const stem = K.mat('leaf', { color: kind === 'oak' ? '#7A6448' : '#7DA456', roughness: 0.6, sheen: 0 }); K.tube([[0, 0, -0.03], [0.001, 0.001, h * 0.4], [-0.002, 0, h * 0.8], [0.001, 0, h]], 0.0030, stem, { in: g }); g.tops = [];
    const geo = A3.leafGeo(T, kind, L); for (let i = 0; i < n; i++) { const f = n === 1 ? 1 : i / (n - 1), z = h * lerp(0.34, 1, f), az = (o.turn || 0) + i * 2.4, pet = kind === 'maize' ? 0.002 : L * lerp(0.34, 0.16, f), up = lerp(0.35, 0.75, f), ax = Math.cos(az), ay = Math.sin(az), b = [ax * pet * Math.cos(up), ay * pet * Math.cos(up), z + pet * Math.sin(up)]; if (kind !== 'maize') K.tube([[0, 0, z - 0.002], [b[0] * 0.5, b[1] * 0.5, z + pet * 0.32], b], 0.0013, stem, { in: g }); const m = K.mesh(geo, g.leaf, { in: g, at: b }); m.rotation.set(0, -(kind === 'maize' ? 1.0 : lerp(0.05, 0.42, f)), 0); const w = new T.Group(); w.position.set(b[0], b[1], b[2]); w.rotation.z = az; g.remove(m); m.position.set(0, 0, 0); m.scale.setScalar(lerp(1, 0.86, f)); w.add(m); g.add(w); g.tops.push([b[0] + ax * L * 0.5, b[1] + ay * L * 0.5, b[2]]); }
    g.L = L; return g;
  };
  /* what a microscope sees on the skin of a leaf: a round field `field` mm across drawn 2r wide, n pores, each a pair of
     guard cells that bow apart as it opens. .show(open 0…1, jelly 0|1, vapour 0…1, t) */
  A3.stomata = (K, o) => {
    const T = K.T, r = o.r, g = K.group(o), c = canvas(512, 512), x = c.getContext('2d'), P = []; for (let i = 0; i < 190; i++) P.push([hash(i, 1, 9) * 512, hash(i, 2, 9) * 512, hash(i, 3, 9)]);
    const im = x.createImageData(512, 512); for (let j = 0; j < 512; j++) for (let i = 0; i < 512; i++) { const X = i + 16 * Math.sin(j * 0.05 + 2 * Math.sin(i * 0.03)), Y = j + 16 * Math.sin(i * 0.047 + 1); let a = 1e9, b = 1e9, k = 0; for (let m = 0; m < P.length; m++) { const d = (P[m][0] - X) * (P[m][0] - X) + (P[m][1] - Y) * (P[m][1] - Y); if (d < a) { b = a; a = d; k = m; } else if (d < b) b = d; } const e = Math.sqrt(b) - Math.sqrt(a), w = sm(5, 0, e), t = P[k][2], q = (j * 512 + i) * 4, hl = 0.92 + 0.12 * sm(30, 0, Math.sqrt(a)); im.data[q] = lerp(150 + 26 * t, 96, w) * hl; im.data[q + 1] = lerp(188 + 20 * t, 132, w) * hl; im.data[q + 2] = lerp(112 + 20 * t, 66, w) * hl; im.data[q + 3] = 255; } x.putImageData(im, 0, 0);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; K.sc.trash.push(tex); K.mesh(new T.CircleGeometry(r, 72), 'matt', { in: g, m: { map: tex, color: '#FFFFFF', roughness: 0.6 }, cast: false }); K.mesh(new T.TorusGeometry(r, r * 0.05, 16, 80), 'plastic', { in: g, m: { color: '#20262F', roughness: 0.4 } }); K.cyl(r, 0.004, 'plastic', { in: g, at: [0, 0, -0.0062], m: { color: '#20262F' }, cast: false });
    const Q = [], N = o.n, sc = Math.min(1, Math.sqrt(16 / Math.max(4, N))) * r * 0.105 * (o.k || 1); for (let i = 0, t = 0; i < N && t < 4000; t++) { const a = hash(t, 5, 9) * TAU, d = Math.sqrt(hash(t, 6, 9)) * r * 0.86, X = Math.cos(a) * d, Y = Math.sin(a) * d; if (Q.some(q => Math.hypot(q[0] - X, q[1] - Y) < sc * 2.6)) continue; Q.push([X, Y, hash(t, 7, 9) * Math.PI]); i++; }
    const bean = new T.TubeGeometry(new T.CatmullRomCurve3([-1, -0.6, 0, 0.6, 1].map(v => new T.Vector3(0.42 * (1 - v * v) , v, 0))), 20, 0.30, 12, false), gc = K.swarm(Q.length * 2 || 1, bean, 'gloss', { in: g, m: { color: '#4E8F3E', roughness: 0.35 }, cast: false }), dot = K.swarm(Q.length * 2 * 5 || 1, 0.13, 'plastic', { in: g, seg: 8, m: { color: '#24592A' }, cast: false }), pore = K.swarm(Q.length || 1, new T.CircleGeometry(1, 24), new T.MeshBasicMaterial({ color: '#0E1A10' }), { in: g, cast: false }), jel = K.mesh(new T.CircleGeometry(r * 0.97, 64), new T.MeshPhysicalMaterial({ color: '#F2E3A4', transparent: true, opacity: 0.55, roughness: 0.12, clearcoat: 1, depthWrite: false }), { in: g, at: [0, 0, sc * 0.95], cast: false, order: 6 }), mol = K.swarm(90, r * 0.018, 'gloss', { in: g, seg: 10, m: { color: '#5FB6F5', emissive: '#2C7FC8', emissiveIntensity: 0.4 }, cast: false, order: 7 });
    const q = new T.Quaternion(), q2 = new T.Quaternion(), ax = new T.Vector3(0, 0, 1); let last = -1;
    g.show = (open, jelly, vap, t) => {
      if (Math.abs(open - last) > 0.004) { last = open; Q.forEach((p, i) => { q.setFromAxisAngle(ax, p[2]); q2.setFromAxisAngle(ax, p[2] + Math.PI); const e = sc * (0.24 + 0.16 * open), bow = 0.55 + 0.9 * open, cs = Math.cos(p[2]), sn = Math.sin(p[2]); gc.at(i * 2, p[0] + cs * e, p[1] + sn * e, sc * 0.10, [sc * bow, sc, sc], q); gc.at(i * 2 + 1, p[0] - cs * e, p[1] - sn * e, sc * 0.10, [sc * bow, sc, sc], q2); pore.at(i, p[0], p[1], sc * 0.03, [sc * (0.03 + 0.42 * open), sc * 0.72, 1], q); for (let d = 0; d < 2; d++) for (let k = 0; k < 5; k++) { const v = (k - 2) * 0.36, u = (d ? -1 : 1) * (e / sc + 0.42 * (1 - v * v) * bow); dot.at(i * 10 + d * 5 + k, p[0] + sc * (cs * u - sn * v), p[1] + sc * (sn * u + cs * v), sc * 0.32, sc); } }); gc.done(Q.length * 2); pore.done(Q.length); dot.done(Q.length * 10); }
      jel.visible = !!jelly; const m = Q.length && !jelly ? Math.round(clamp(vap, 0, 1) * 90) : 0; for (let i = 0; i < m; i++) { const p = Q[i % Q.length], f = (hash(i, 1, 12) + t * (0.22 + 0.1 * hash(i, 2, 12))) % 1; mol.at(i, p[0] + r * 0.10 * f * (hash(i, 3, 12) - 0.5), p[1] + r * 0.10 * f * (hash(i, 4, 12) - 0.5) + f * r * 0.06, f * r * 0.8, Math.min(1, (1 - f) * 4)); } mol.done(m);
    };
    g.n = Q.length; return g;
  };
  /* a printed card or enamel plate: paint(ctx, w, h) once */
  A3.plate = (K, w, h, paint, o) => { const s = K.screen(w, h, Object.assign({ lit: false, clear: true, px: 1024 }, o)); s.paint('p', paint); return s; };
  /* crushed or cubed ice in a heap on a w × d tray */
  A3.ice = (K, n, w, d, size, o) => { const T = K.T, sw = K.swarm(n, new T.RoundedBoxGeometry(size, size, size * 0.8, 2, size * 0.14), 'ice', Object.assign({ m: { opacity: 0.5, color: '#E6F6FD' }, order: 6 }, o)), q = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < n; i++) { e.set(hash(i, 1, 8) * 3, hash(i, 2, 8) * 3, hash(i, 3, 8) * 3); q.setFromEuler(e); const u = hash(i, 4, 8) - 0.5, v = hash(i, 5, 8) - 0.5, up = Math.floor(i / (n * 0.62)); sw.at(i, u * (w - size * (1 + up * 1.4)), v * (d - size * (1 + up * 1.4)), size * (0.45 + 0.62 * up), 0.8 + 0.4 * hash(i, 6, 8), q); } sw.done(); return sw; };
  /* the drained Earth and its water: EARTH's map with the sea taken away */
  A3.dryEarth = (x, w, h) => { const E = window.EARTH; if (!E || !E.ready()) { x.fillStyle = '#A58F6C'; x.fillRect(0, 0, w, h); return; } const im = x.createImageData(w, h); for (let j = 0; j < h; j++) { const lat = 90 - (j + 0.5) / h * 180; for (let i = 0; i < w; i++) { const lon = (i + 0.5) / w * 360 - 180, q = (j * w + i) * 4, c = E.colourAt(lat, lon), land = E.landAt(lat, lon); let r = c[0], g = c[1], b = c[2]; if (!land) { const v = clamp((r + g + b) / 3 / 95, 0, 1), n = 0.92 + 0.16 * fbm(i * 0.05, j * 0.05, 3, 80); r = (104 + 92 * v) * n; g = (86 + 78 * v) * n; b = (66 + 58 * v) * n; } else { r = Math.min(255, r * 1.18 + 10); g = Math.min(255, g * 1.18 + 10); b = Math.min(255, b * 1.12 + 6); } im.data[q] = r; im.data[q + 1] = g; im.data[q + 2] = b; im.data[q + 3] = 255; } } x.putImageData(im, 0, 0); };

  /* a desk fan facing −y; .spin(speed m/s, t) */
  A3.fan = (K, o) => { const g = K.group(o), h = o.h || 0.3, r = o.r || 0.055, T = K.T; K.cyl(0.05, 0.012, 'plastic', { in: g, m: { color: '#D8DCDD' }, bevel: 0.004 }); K.cyl(0.007, h, 'aluminium', { in: g }); K.cyl(0.018, 0.045, 'plastic', { in: g, at: [0, 0.04, h], dir: [0, -1, 0], m: { color: '#D8DCDD' } }); const b = K.group({ in: g, at: [0, -0.016, h] }); for (let i = 0; i < 3; i++) { const q = new T.Group(); q.rotation.y = i * TAU / 3; const sh = new T.Shape(); sh.moveTo(0, 0.006); sh.bezierCurveTo(r * 0.3, r * 0.5, r * 0.85, r * 0.55, r * 0.9, r * 0.1); sh.bezierCurveTo(r * 0.8, -r * 0.1, r * 0.3, -0.01, 0, -0.006); const m = K.mesh(new T.ShapeGeometry(sh, 10), new T.MeshPhysicalMaterial({ color: '#8FB9CF', transparent: true, opacity: 0.8, side: T.DoubleSide, roughness: 0.3 }), { in: q }); m.rotation.x = Math.PI / 2 + 0.35; b.add(q); } K.cyl(0.010, 0.012, 'chrome', { in: b, at: [0, 0, 0], dir: [0, -1, 0] }); [1, 0.72, 0.44].forEach(k => K.mesh(new T.TorusGeometry(r * k * 1.08, 0.0011, 8, 60).rotateX(Math.PI / 2), 'chrome', { in: g, at: [0, -0.034 + 0.008 * (1 - k), h] })); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; K.rod([0, -0.036, h], [Math.cos(a) * r * 1.08, -0.030, h + Math.sin(a) * r * 1.08], 0.0008, 'chrome', { in: g, cast: false }); } g.spin = (u, t) => { b.rotation.y = u > 0.01 ? t * (4 + 7 * u) : 0; }; return g; };
  /* soil in a tray, as its own texture: grains the size that soil has */
  const SOILTX = {}, SOILC = { sand: ['#D8BC85', ['#F0DCAE', '#B7935A', '#E6CB95', '#9C7A48'], 3], sandyLoam: ['#A9814F', ['#C9A26E', '#7E5C36', '#DABB88', '#5F4326'], 3.4], loam: ['#6F4B30', ['#8F6644', '#4A301D', '#A57C56', '#38241A'], 5], siltLoam: ['#8E6C49', ['#A5835E', '#6E5135', '#B8976F', '#5B4029'], 2.6], siltyClay: ['#7C675A', ['#8E7A6C', '#665347', '#998678', '#574639'], 2], clay: ['#8A5442', ['#9C6552', '#74412F', '#A87360', '#643628'], 1.8], paved: ['#3E4146', ['#5C6066', '#2A2D31', '#777B80', '#1E2023'], 4] };
  A3.soilTex = (T, k) => { if (SOILTX[k]) return SOILTX[k]; const [b, cols, g] = SOILC[k], c = canvas(512, 256), x = c.getContext('2d'); x.fillStyle = b; x.fillRect(0, 0, 512, 256); for (let i = 0; i < 9000; i++) { x.globalAlpha = 0.25 + 0.5 * hash(i, 1, 3); x.fillStyle = cols[Math.floor(hash(i, 2, 3) * 4)]; const r = g * (0.3 + hash(i, 3, 3) * 0.7); x.beginPath(); x.ellipse(hash(i, 4, 3) * 512, hash(i, 5, 3) * 256, r, r * (0.6 + 0.4 * hash(i, 6, 3)), hash(i, 7, 3) * 3, 0, TAU); x.fill(); } if (k === 'loam' || k === 'siltLoam' || k === 'sandyLoam') for (let i = 0; i < 26; i++) { x.globalAlpha = 0.9; x.fillStyle = cols[i % 4]; x.beginPath(); x.ellipse(hash(i, 8, 3) * 512, hash(i, 9, 3) * 256, 6 + 9 * hash(i, 10, 3), 5 + 5 * hash(i, 11, 3), hash(i, 12, 3) * 3, 0, TAU); x.fill(); } if (k === 'clay' || k === 'siltyClay') { x.globalAlpha = 0.5; x.strokeStyle = '#3E241A'; x.lineWidth = 1.4; for (let i = 0; i < 16; i++) { let a = hash(i, 8, 3) * 512, y = hash(i, 9, 3) * 256; x.beginPath(); x.moveTo(a, y); for (let q = 0; q < 6; q++) { a += (hash(i, q, 13) - 0.5) * 44; y += (hash(i, q, 14) - 0.35) * 34; x.lineTo(a, y); } x.stroke(); } } x.globalAlpha = 1; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return (SOILTX[k] = t); };
  A3.soilCol = k => SOILC[k][0];
  /* one body of three atoms, for water seen magnified */
  A3.h2o = (T, r) => { const C = (g, col) => { const c = new T.Color(col), a = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) a.set([c.r, c.g, c.b], i); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; }; return T.mergeGeometries([C(new T.SphereGeometry(r, 16, 10), '#D9372C'), C(new T.SphereGeometry(r * 0.62, 12, 8).translate(r * 0.79, 0, r * 0.61), '#F2F4F6'), C(new T.SphereGeometry(r * 0.62, 12, 8).translate(-r * 0.79, 0, r * 0.61), '#F2F4F6')]); };

  /* the air behind a block of country, which is always seen from above the horizon: a soft fall of light from
     a pale band down to deep blue, with thin high cloud. .set(light 0…1) dims it to night with stars */
  A3.backdrop = (K, o) => { o = o || {}; const T = K.T, U = { l: { value: 1 }, a: { value: new T.Color(o.top || '#CFE2EF').convertLinearToSRGB() }, b: { value: new T.Color(o.mid || '#8DB8DA').convertLinearToSRGB() }, c: { value: new T.Color(o.low || '#4E7DA8').convertLinearToSRGB() } }, m = new T.Mesh(new T.SphereGeometry(38, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec4 q; void main(){ q = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = q; }',
    fragmentShader: 'varying vec4 q; uniform float l; uniform vec3 a, b, c; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ vec2 p = q.xy / q.w; float y = p.y * 0.5 + 0.5; vec3 k = mix(c, b, smoothstep(0.0, 0.55, y)); k = mix(k, a, smoothstep(0.45, 1.0, y)); float w = n(vec2(p.x * 1.6 + p.y * 2.0, p.y * 7.0)) * 0.6 + n(vec2(p.x * 4.0, p.y * 17.0 + p.x * 3.0)) * 0.4; k = mix(k, vec3(1.0), smoothstep(0.5, 0.9, w) * 0.30 * smoothstep(0.35, 0.8, y)); k *= 1.0 - 0.10 * dot(p, p); vec3 nt = mix(vec3(0.020, 0.030, 0.065), vec3(0.05, 0.075, 0.14), y); vec2 g = floor(p * vec2(150.0, 85.0)), f = fract(p * vec2(150.0, 85.0)) - 0.5; float s = step(0.985, h(g)) * smoothstep(0.35, 0.0, length(f)) * (0.4 + 0.6 * h(g + 3.0)); k = mix(nt + s * (1.0 - smoothstep(0.0, 0.5, l)), k, clamp(l, 0.0, 1.0)); gl_FragColor = vec4(k, 1.0); }' })); m.renderOrder = -9; m.frustumCulled = false; K.root.add(m); m.set = v => { U.l.value = v; }; return m; };

  /* the sky and the ground as they look from h kilometres up: Rayleigh scattering (sea-level coefficients for red, green
     and blue, falling off over 8 km) along each line of sight past a round Earth. Low down it is a hazy blue day; at
     30 km the sky is nearly black; at 100 km the air is a thin bright line on a curved horizon.
     .at(h km, east km, north km) moves the eye; land: 0 all sea … 1 all land; cloud: 0 … 1 */
  A3.skyAt = (K, o) => {
    o = Object.assign({ land: 0.75, cloud: 0.45, el: 38, az: 215, r: 45 }, o); const T = K.T, a = o.el * Math.PI / 180, b = o.az * Math.PI / 180, U = { h: { value: 0.01 }, off: { value: new T.Vector2() }, sun: { value: new T.Vector3(Math.cos(a) * Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a)) }, land: { value: o.land }, cl: { value: o.cloud }, t: { value: 0 } };
    const m = new T.Mesh(new T.SphereGeometry(o.r, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec3 vD; void main(){ vD = (modelMatrix * vec4(position, 1.0)).xyz - cameraPosition; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `precision highp float; varying vec3 vD; uniform float h, land, cl, t; uniform vec2 off; uniform vec3 sun; const float R = 6371.0, H = 8.0; const vec3 B = vec3(0.0058, 0.0135, 0.0331);
        float hs(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hs(i), hs(i + vec2(1, 0)), f.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), f.x), f.y); }
        float fb(vec2 p, float w){ float s = 0.0, a = 0.5, q = 0.0; for (int i = 0; i < 6; i++) { float k = clamp(1.6 - w, 0.0, 1.0); s += a * mix(0.5, n(p), k); q += a; a *= 0.55; p = p * 2.07 + 13.1; w *= 2.07; } return s / q; }
        vec3 ground(vec2 p, float w){ float L = fb(p * 0.012 + 3.0, w * 0.012), f = fb(p * 0.35, w * 0.35), m = fb(p * 0.09 + 40.0, w * 0.09); vec3 g = mix(vec3(0.20, 0.27, 0.11), vec3(0.42, 0.40, 0.22), smoothstep(0.35, 0.65, m)); g = mix(g, vec3(0.10, 0.17, 0.08), smoothstep(0.48, 0.60, f) * 0.8);
          float ne = clamp(1.4 - w * 2.2, 0.0, 1.0); if (ne > 0.0) { vec2 q = mat2(0.94, -0.34, 0.34, 0.94) * (p + 0.22 * vec2(n(p * 0.8), n(p * 0.8 + 31.0))) * 2.2, wd = vec2(1.0 + step(0.6, hs(floor(q * vec2(0.5, 1.0)) + 3.0)), 1.0); q /= wd; vec2 c = floor(q) + wd * 17.0, e = abs(fract(q) - 0.5); float k = hs(c + 7.0); vec3 fld = k < 0.3 ? vec3(0.45, 0.42, 0.19) : k < 0.55 ? vec3(0.21, 0.33, 0.12) : k < 0.8 ? vec3(0.32, 0.40, 0.17) : vec3(0.36, 0.27, 0.17); fld *= 0.92 + 0.16 * n(q * vec2(9.0, 1.5)); fld = mix(fld, vec3(0.09, 0.15, 0.07), smoothstep(0.482, 0.492, max(e.x, e.y)) * 0.8); g = mix(g, fld, ne * smoothstep(0.58, 0.44, f) * 0.85); }
          float sea = smoothstep(land + 0.012, land - 0.012, L * 1.0 + (land - 0.5)); vec3 s = vec3(0.025, 0.085, 0.15); return mix(g, s, smoothstep(0.500, 0.515, L + (0.5 - land) * 0.7) ); }
        void main(){ vec3 d = normalize(vD); float r = R + h, mu = d.z, b = r * mu, D = b * b - (r * r - R * R); vec3 c; float g0 = max(dot(d, sun), 0.0);
          if (mu < 0.0 && D > 0.0) { float s = -b - sqrt(D); vec2 p = d.xy * s + off; float w = s / 900.0 / max(-mu, 0.06); vec3 g = ground(p, w) * (0.35 + 1.05 * sun.z);
            if (cl > 0.0 && h > 1.5) { float tc = s * (1.0 - 1.4 / h); vec2 pc = d.xy * tc + off; float wc = tc / 900.0 / max(-mu, 0.06), q = fb(pc * 0.10 + t * 0.01, wc * 0.10) * 0.65 + fb(pc * 0.028 + 9.0, wc * 0.028) * 0.35, k = smoothstep(0.62 - 0.22 * cl, 0.72 - 0.16 * cl, q) * smoothstep(1.5, 2.6, h); g = mix(g * (1.0 - 0.35 * smoothstep(0.55 - 0.22 * cl, 0.7 - 0.16 * cl, q)), vec3(0.86, 0.89, 0.92), k * 0.92); }
            float col = s * H * (1.0 - exp(-h / H)) / max(h, 0.002); vec3 x = exp(-col * B * 0.75); c = g * x + (1.0 - x) * vec3(0.62, 0.74, 0.88); }
          else { float col; if (mu < 0.0) { float ht = r * sqrt(max(0.0, 1.0 - mu * mu)) - R; col = 566.0 * exp(-ht / H) * (1.0 - 0.5 * exp(-(h - ht) / H)); } else col = exp(-h / H) * H / (mu + 0.028); vec3 x = 1.0 - exp(-col * B * 1.15); c = x * vec3(1.05, 1.02, 1.12); c = mix(c, vec3(0.74, 0.83, 0.91), smoothstep(60.0, 320.0, col) * 0.75); c += exp(-h / 14.0) * vec3(0.9, 0.8, 0.6) * (pow(g0, 60.0) * 0.18); }
          c += vec3(1.0, 0.96, 0.88) * (smoothstep(0.99985, 0.99995, g0) * 2.0 + pow(g0, 2500.0) * 0.8 + pow(g0, 220.0) * 0.12); vec3 sg = floor(d * 110.0), sf = fract(d * 110.0) - 0.5; float st = step(0.988, hs(sg.xy + sg.z * 17.0)) * smoothstep(0.32, 0.0, length(sf)); if (mu > 0.0 || D <= 0.0) c += st * smoothstep(40.0, 95.0, h) * 0.5 * (1.0 - smoothstep(0.02, 0.2, c.b)); gl_FragColor = vec4(c, 1.0); }` }));
    m.renderOrder = -10; m.frustumCulled = false; K.root.add(m); m.sunDir = U.sun.value; K.sc.late.push(() => { const L = K.sc.sun, r = L._r || 1; L.position.copy(L.target.position).addScaledVector(U.sun.value, r * 4); });
    m.at = (h, x, y, t) => { U.h.value = Math.max(0.0012, h); U.off.value.set(x || 0, y || 0); U.t.value = t || 0; return m; }; return m;
  };
})();
