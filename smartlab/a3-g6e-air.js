/* ============================================================
   A3 · GRADE 6 UNIT E — sky, sea, cloud and rain (window.A3_6E.<name>)

     backdrop   a soft field of light behind a stage
     sea        water with moving ripples and a cut face
     cloud      a volume of cloud: the lab says where cloud is
     rain       falling streaks, snow by the same call
     mix3       a colour between two colours
   Unit E's own copies of the scenery first made for the weather labs of unit
   D, so that neither unit can change the other's stages. Every random number
   is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_6E = window.A3_6E || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  A3.mix3 = mix3;
  const TX = {};
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function waveNormal(T) {                                         // a tile of ripples as a normal map
    if (TX.wave) return TX.wave; const n = 256, H = new Float32Array(n * n), c = canvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), R = [];
    for (let k = 0; k < 34; k++) { const m = 2 + Math.floor(hash(k, 1) * 13), a = hash(k, 2) * TAU; R.push([Math.round(Math.cos(a) * m), Math.round(Math.sin(a) * m), hash(k, 3) * TAU, 1 / (2 + m)]); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let h = 0; for (const r of R) { const s = 0.5 + 0.5 * Math.sin((r[0] * i + r[1] * j) / n * TAU + r[2]); h += (1 - Math.pow(s, 1.6)) * r[3]; } H[j * n + i] = h; }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = H[j * n + (i + 1) % n] - H[j * n + (i + n - 1) % n], b = H[((j + 1) % n) * n + i] - H[((j + n - 1) % n) * n + i], q = (j * n + i) * 4, s = 5.5, l = Math.hypot(a * s, b * s, 1); im.data[q] = 128 - a * s / l * 127; im.data[q + 1] = 128 + b * s / l * 127; im.data[q + 2] = 128 + 127 / l; im.data[q + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return (TX.wave = t);
  }
  function cloudNoise(T) {                                         // 48³ of cauliflower: cells within cells, tiling
    if (TX.cn) return TX.cn; const n = 48, D = new Uint8Array(n * n * n), W = (m, s) => { const P = []; for (let k = 0; k < m; k++) for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) P.push([i + hash(i + 31 * k, j, s), j + hash(i + 31 * k, j, s + 1), k + hash(i + 31 * k, j, s + 2)]); return (x, y, z) => { x *= m; y *= m; z *= m; const a = Math.floor(x), b = Math.floor(y), c = Math.floor(z); let d = 9; for (let dz = -1; dz < 2; dz++) for (let dy = -1; dy < 2; dy++) for (let dx = -1; dx < 2; dx++) { const i = a + dx, j = b + dy, k = c + dz, I = (i + m) % m, J = (j + m) % m, Q = (k + m) % m, p = P[(Q * m + J) * m + I], ex = p[0] + i - I - x, ey = p[1] + j - J - y, ez = p[2] + k - Q - z, e = ex * ex + ey * ey + ez * ez; if (e < d) d = e; } return 1 - Math.min(1, Math.sqrt(d)); }; };
    const a = W(3, 5), b = W(6, 15), c = W(12, 25); let q = 0; for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = (i + 0.5) / n, y = (j + 0.5) / n, z = (k + 0.5) / n; D[q++] = clamp((0.60 * a(x, y, z) + 0.27 * b(x, y, z) + 0.13 * c(x, y, z) - 0.12) * 1.45, 0, 1) * 255; }
    const t = new T.Data3DTexture(D, n, n, n); t.format = T.RedFormat; t.type = T.UnsignedByteType; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return (TX.cn = t);
  }
  /* ---------------- water ---------------- */
  A3.water = (K, o) => { const T = K.T, nm = waveNormal(T).clone(); nm.repeat.set((o.tile || 6) * 1, (o.tile || 6) * (o.ar || 1)); nm.needsUpdate = true; K.sc.trash.push(nm); const m = K.mat('liquid', Object.assign({ color: '#1F6E93', opacity: 0.80, roughness: 0.16, normalMap: nm, normalScale: new T.Vector2(o.chop || 0.35, o.chop || 0.35), userData: { rim: 0.25 }, side: T.FrontSide, envMapIntensity: 1.0 }, o.m)); m.flow = nm; return m; };
  /* a sea w × d with its surface at `at`; face: how deep a cut face to draw on the south and west sides */
  A3.sea = (K, w, d, o) => {
    o = o || {}; const g = K.group(o), m = A3.water(K, Object.assign({ tile: w * 3, ar: d / w }, o)), T = K.T; g.top = K.mesh(new T.PlaneGeometry(w, d), m, { in: g, order: 3, cast: false }); g.mat = m;
    if (o.depth) { const f = (len, at, rot, dep) => { const n = 40, v = [], id = []; for (let i = 0; i <= n; i++) { const X = (i / n - 0.5) * len; v.push(X, 0, 0, X, 0, -dep(i / n)); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); } const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(v, 3)); G.setIndex(id); G.computeVertexNormals(); return K.mesh(G, new T.MeshPhysicalMaterial({ color: '#2C7BA6', transparent: true, opacity: 0.62, roughness: 0.25, side: T.DoubleSide, depthWrite: false }), { in: g, at, rot, order: 3, cast: false }); }; g.s = f(w, [0, -d / 2 - 0.001, 0], [0, 0, 0], o.depth.s || (() => 0.1)); if (o.depth.w) g.w = f(d, [-w / 2 - 0.001, 0, 0], [0, 0, -Math.PI / 2], o.depth.w); }
    g.step = t => { m.flow.offset.set(t * 0.012, t * 0.007); }; return g;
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
  /* the air behind a block of country, which is always seen from above the horizon: a soft fall of light from
     a pale band down to deep blue, with thin high cloud. .set(light 0…1) dims it to night with stars */
  A3.backdrop = (K, o) => { o = o || {}; const T = K.T, U = { l: { value: 1 }, a: { value: new T.Color(o.top || '#CFE2EF').convertLinearToSRGB() }, b: { value: new T.Color(o.mid || '#8DB8DA').convertLinearToSRGB() }, c: { value: new T.Color(o.low || '#4E7DA8').convertLinearToSRGB() } }, m = new T.Mesh(new T.SphereGeometry(38, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: U, vertexShader: 'varying vec4 q; void main(){ q = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = q; }',
    fragmentShader: 'varying vec4 q; uniform float l; uniform vec3 a, b, c; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } void main(){ vec2 p = q.xy / q.w; float y = p.y * 0.5 + 0.5; vec3 k = mix(c, b, smoothstep(0.0, 0.55, y)); k = mix(k, a, smoothstep(0.45, 1.0, y)); float w = n(vec2(p.x * 1.6 + p.y * 2.0, p.y * 7.0)) * 0.6 + n(vec2(p.x * 4.0, p.y * 17.0 + p.x * 3.0)) * 0.4; k = mix(k, vec3(1.0), smoothstep(0.5, 0.9, w) * 0.30 * smoothstep(0.35, 0.8, y)); k *= 1.0 - 0.10 * dot(p, p); vec3 nt = mix(vec3(0.020, 0.030, 0.065), vec3(0.05, 0.075, 0.14), y); vec2 g = floor(p * vec2(150.0, 85.0)), f = fract(p * vec2(150.0, 85.0)) - 0.5; float s = step(0.985, h(g)) * smoothstep(0.35, 0.0, length(f)) * (0.4 + 0.6 * h(g + 3.0)); k = mix(nt + s * (1.0 - smoothstep(0.0, 0.5, l)), k, clamp(l, 0.0, 1.0)); gl_FragColor = vec4(k, 1.0); }' })); m.renderOrder = -9; m.frustumCulled = false; K.root.add(m); m.set = v => { U.l.value = v; }; return m; };
})();
