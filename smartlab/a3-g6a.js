/* ============================================================
   A3 · UNIT 6A — apparatus for the Systems and Subsystems labs, in GL3.
   Every function is (K, o) → group, at real size in metres unless it says otherwise.
     fishGeo · fishSwarm · foliage · aquarium · hangFilter · heaterTube · airPump · powerStrip
     flow · vials · shrimpSwarm · caustics
   Nothing here touches three.js until a stage is first drawn.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3 = window.A3 || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  A3.rng = rng;
  const hash3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise3 = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), h = (i, j, k) => hash3(X + i, Y + j, Z + k); return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), a), lerp(h(0, 1, 0), h(1, 1, 0), a), b), lerp(lerp(h(0, 0, 1), h(1, 0, 1), a), lerp(h(0, 1, 1), h(1, 1, 1), a), b), c); };
  A3.noise3 = noise3;

  /* ---------------- a triangle builder with vertex colours ----------------
     quad grids and leaves are added one by one and drawn as one mesh */
  function Build(T) {
    const P = [], N = [], C = [], S = [], I = [], c = new T.Color(), B = { n: 0 };
    B.v = (x, y, z, nx, ny, nz, col, sway) => { P.push(x, y, z); N.push(nx, ny, nz); c.set(col); C.push(c.r, c.g, c.b); S.push(sway || 0); return B.n++; };
    B.tri = (a, b, d) => I.push(a, b, d);
    /* grid(nu, nv, f(u, v) → [x, y, z], col(u, v), sway) with computed normals later */
    B.grid = (nu, nv, f, col, sway) => { const o = B.n; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = f(u, v); B.v(p[0], p[1], p[2], 0, 0, 0, typeof col === 'function' ? col(u, v, p) : col, typeof sway === 'function' ? sway(u, v, p) : sway); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i; I.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); } };
    B.geo = () => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('sway', new T.Float32BufferAttribute(S, 1)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(B.n * 2), 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
    return B;
  }
  A3.build = Build;
  const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return hex(lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t)); };
  A3.mix = mix;

  /* ---------------- fish ----------------
     length 1 from snout (+x) to the fork of the tail (−x), z up. 'neon' = Paracheirodon innesi:
     the blue stripe from the eye to the adipose fin, the red from mid-body to the tail root;
     'angel' = Pterophyllum scalare, a disc with four black bars and long trailing fins. */
  const PROFILE = {
    neon: { top: [[0, 0], [0.03, 0.032], [0.09, 0.066], [0.18, 0.100], [0.32, 0.125], [0.45, 0.122], [0.58, 0.098], [0.70, 0.066], [0.80, 0.045], [0.86, 0.044]], bot: [[0, 0], [0.03, 0.030], [0.09, 0.070], [0.18, 0.112], [0.32, 0.138], [0.45, 0.128], [0.58, 0.088], [0.70, 0.052], [0.80, 0.040], [0.86, 0.042]], wid: [[0, 0], [0.03, 0.030], [0.10, 0.058], [0.22, 0.073], [0.38, 0.072], [0.55, 0.052], [0.72, 0.028], [0.86, 0.010]] },
    angel: { top: [[0, 0], [0.05, 0.06], [0.14, 0.17], [0.28, 0.31], [0.42, 0.36], [0.56, 0.30], [0.70, 0.15], [0.80, 0.075], [0.86, 0.075]], bot: [[0, 0], [0.05, 0.05], [0.14, 0.16], [0.28, 0.31], [0.42, 0.37], [0.56, 0.31], [0.70, 0.15], [0.80, 0.075], [0.86, 0.075]], wid: [[0, 0], [0.05, 0.035], [0.16, 0.062], [0.35, 0.075], [0.55, 0.052], [0.72, 0.024], [0.86, 0.010]] }
  };
  const curve = (tab, s) => { for (let i = 1; i < tab.length; i++) if (s <= tab[i][0]) { const a = tab[i - 1], b = tab[i], t = (s - a[0]) / (b[0] - a[0]), p = tab[Math.max(0, i - 2)], n = tab[Math.min(tab.length - 1, i + 1)], h = b[0] - a[0], ma = i > 1 ? (b[1] - p[1]) / (b[0] - p[0]) * h : (b[1] - a[1]) * 1.6, mb = i < tab.length - 1 ? (n[1] - a[1]) / (n[0] - a[0]) * h : b[1] - a[1], t2 = t * t, t3 = t2 * t; return Math.max(0, (2 * t3 - 3 * t2 + 1) * a[1] + (t3 - 2 * t2 + t) * ma + (-2 * t3 + 3 * t2) * b[1] + (t3 - t2) * mb); } return tab[tab.length - 1][1]; };
  A3.fishAt = (kind, s, a) => { const p = PROFILE[kind], c = Math.cos(a), q = Math.sin(a), up = q >= 0 ? curve(p.top, s) : curve(p.bot, s), w = curve(p.wid, s); return [0.5 - s, w * c * Math.pow(Math.abs(c), -0.12) || 0, up * q]; };
  function skin(kind, s, a, y, z) {
    const q = Math.sin(a), f = hash3(Math.floor(s * 60), Math.floor(a * 9), 3) * 0.12;
    if (kind === 'angel') { const bar = [[0.10, 0.018], [0.33, 0.034], [0.60, 0.040], [0.84, 0.02]].reduce((m, b) => Math.max(m, 1 - ss(b[1] * 0.7, b[1] * 1.25, Math.abs(s - b[0] + q * 0.02))), 0), base = mix(mix('#E4E3DA', '#A89A72', ss(0.1, 1, q)), '#C9CCC8', f * 3); return mix(base, '#15161A', bar * 0.95); }
    const line = 0.18 + 0.34 * ss(0.02, 0.2, s) - 0.10 * ss(0.5, 0.8, s), zq = q;                 // the stripe's height as sin(angle)
    let c = zq > line + 0.18 ? mix('#5C6A4C', '#38452F', ss(line + 0.2, 1, zq)) : mix('#DDE4E2', '#F4F2EC', ss(0, -0.9, zq));
    c = mix(c, '#FFFFFF', f);
    if (s > 0.38 && zq < line - 0.06) c = mix(c, '#E0202C', ss(0.38, 0.50, s) * (1 - ss(0.0, 0.5, -zq - 0.72 + s * 0.4)));
    const st = (1 - ss(0.16, 0.26, Math.abs(zq - line))) * ss(0.06, 0.10, s) * (1 - ss(0.68, 0.76, s)); c = mix(c, mix('#18B6FF', '#4FF3E6', 0.5 + 0.5 * Math.sin(s * 40)), st);
    if (s > 0.205 && s < 0.225 && Math.abs(zq) < 0.75) c = mix(c, '#8FA0A0', 0.55);                  // the edge of the gill cover
    return c;
  }
  A3.fishGeo = (T, kind, o) => {
    o = o || {}; const ns = o.ns || 34, na = o.na || 28, B = Build(T), F = Build(T);
    B.grid(ns, na, (u, v) => { const s = Math.pow(u, 1.25) * 0.86; return A3.fishAt(kind, s, v * TAU); }, (u, v, p) => skin(kind, Math.pow(u, 1.25) * 0.86, v * TAU, p[1], p[2]));
    // the eyes: a silver ring round a black pupil, a little proud of the head
    const es = kind === 'angel' ? 0.105 : 0.088, ez = kind === 'angel' ? 0.02 : 0.018, er = kind === 'angel' ? 0.030 : 0.034;
    [1, -1].forEach(sd => { const w = A3.fishAt(kind, es, 0.3)[1]; B.grid(18, 12, (u, v) => { const th = v * Math.PI * 0.5, ph = u * TAU; return [0.5 - es + er * Math.sin(th) * Math.cos(ph), sd * (w * 0.86 + er * 0.42 * Math.cos(th)), ez + er * Math.sin(th) * Math.sin(ph) * sd]; }, (u, v) => v < 0.36 ? '#050608' : v < 0.46 ? '#1B4F7A' : v < 0.86 ? '#C9DCE0' : '#4A5B58'); });
    // fins: thin rayed sheets
    const cr = (p, x) => { const n = p.length - 1, i = Math.min(n - 1, Math.floor(x)), t = x - i, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)]; return b.map((v, k) => 0.5 * (2 * v + (c[k] - a[k]) * t + (2 * a[k] - 5 * v + 4 * c[k] - d[k]) * t * t + (3 * v - a[k] - 3 * c[k] + d[k]) * t * t * t)); };
    const fin = (pts, col, rays) => { const big = ns > 60, n = Math.round((rays || 12) * (big ? 6 : 0.7)); F.grid(n, big ? 6 : 3, (u, v) => { const q = cr(pts, u * (pts.length - 1)), k = v * (1 - 0.10 * v * (1 - Math.pow(Math.abs(Math.sin(u * (rays || 12) * Math.PI)), 0.4))); return [lerp(q[0], q[3], k), lerp(q[1], q[4], k) + Math.sin(u * (rays || 12) * TAU) * 0.0016 * v, lerp(q[2], q[5], k)]; }, (u, v) => mix(mix(col[0], col[1], v), '#8A9A92', 0.5 * Math.pow(Math.abs(Math.cos(u * (rays || 12) * Math.PI)), 8))); };
    if (kind === 'neon') {
      const red = ['#D8474C', '#EFE4E0'], cl = ['#C8D4CC', '#EEF4F0'];
      fin([[-0.35, 0, 0.040, -0.50, 0, 0.135], [-0.352, 0, 0.014, -0.44, 0, 0.055], [-0.352, 0, 0, -0.41, 0, 0.002], [-0.352, 0, -0.014, -0.44, 0, -0.055], [-0.35, 0, -0.040, -0.50, 0, -0.135]], red, 22);
      fin([[0.12, 0, 0.115, 0.07, 0, 0.225], [0.07, 0, 0.118, 0.01, 0, 0.215], [0.02, 0, 0.112, -0.04, 0, 0.165]], cl, 10);
      fin([[-0.20, 0, 0.068, -0.235, 0, 0.098], [-0.225, 0, 0.062, -0.262, 0, 0.088]], cl, 3);
      fin([[-0.02, 0, -0.112, -0.05, 0, -0.205], [-0.10, 0, -0.082, -0.14, 0, -0.150], [-0.24, 0, -0.044, -0.27, 0, -0.085]], cl, 14);
      [1, -1].forEach(d => { fin([[0.235, d * 0.052, -0.055, 0.135, d * 0.115, -0.085], [0.225, d * 0.050, -0.075, 0.135, d * 0.100, -0.125]], cl, 7); fin([[0.06, d * 0.022, -0.130, -0.02, d * 0.040, -0.195], [0.035, d * 0.022, -0.128, -0.035, d * 0.034, -0.170]], cl, 6); });
    } else {
      const g = ['#A9A48C', '#DAD8CC'], k = ['#2A2A2C', '#8E8C82'];
      fin([[-0.35, 0, 0.07, -0.56, 0, 0.17], [-0.352, 0, 0.0, -0.50, 0, 0.0], [-0.35, 0, -0.07, -0.56, 0, -0.17]], g, 18);
      fin([[0.16, 0, 0.33, 0.02, 0, 0.47], [0.02, 0, 0.35, -0.28, 0, 0.80], [-0.14, 0, 0.23, -0.40, 0, 0.62], [-0.24, 0, 0.11, -0.34, 0, 0.26]], k, 26);
      fin([[0.12, 0, -0.35, 0.0, 0, -0.50], [0.0, 0, -0.36, -0.28, 0, -0.84], [-0.14, 0, -0.24, -0.38, 0, -0.62], [-0.24, 0, -0.11, -0.34, 0, -0.26]], k, 26);
      [1, -1].forEach(d => { fin([[0.20, d * 0.03, -0.27, -0.02, d * 0.06, -0.74], [0.18, d * 0.03, -0.28, -0.04, d * 0.06, -0.72]], k, 3); fin([[0.24, d * 0.06, -0.02, 0.10, d * 0.13, 0.0], [0.23, d * 0.06, -0.07, 0.11, d * 0.12, -0.12]], g, 8); });
    }
    return { body: B.geo(), fins: F.geo() };
  };
  /* the tail beat: a wave that grows toward the tail, in the vertex shader; aPh is each fish's own phase, aSt its strength */
  function swimMat(m, inst) {
    m.onBeforeCompile = sh => { sh.vertexShader = (inst ? 'attribute vec2 aSwim;\n' : 'uniform vec2 aSwim;\n') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float gK = clamp((0.28 - position.x) / 0.8, 0.0, 1.0); transformed.y += aSwim.y * 0.16 * gK * gK * sin(aSwim.x + position.x * 5.5);'); if (!inst) sh.uniforms.aSwim = m.userData.swim; };
    m.customProgramCacheKey = () => 'swim' + inst; return m;
  }
  A3.fishSwarm = (K, n, kind, L, o) => {
    const T = K.T, G = A3.fishGeo(T, kind, o), sw = new T.InstancedBufferAttribute(new Float32Array(n * 2), 2); sw.setUsage(T.DynamicDrawUsage); G.body.setAttribute('aSwim', sw); G.fins.setAttribute('aSwim', sw);
    const bm = swimMat(new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2, emissive: '#FFFFFF', emissiveIntensity: 0 }), true), fm = swimMat(new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.5, transparent: true, opacity: 0.62, side: T.DoubleSide, depthWrite: false }), true);
    const a = K.swarm(n, G.body, bm, { cast: true }), b = K.swarm(n, G.fins, fm, { cast: false, order: 2 });
    const X = new T.Vector3(), Y = new T.Vector3(), Zv = new T.Vector3(), M = new T.Matrix4(), q = new T.Quaternion(), rl = new T.Quaternion(), ax = new T.Vector3(1, 0, 0);
    return { body: a, fins: b, k: 0,
      at(i, p, v, ph, st, roll, k) { X.set(v[0], v[1], v[2]); if (X.lengthSq() < 1e-12) X.set(1, 0, 0); X.normalize(); Y.set(-X.y, X.x, 0); if (Y.lengthSq() < 1e-8) Y.set(0, 1, 0); Y.normalize(); Zv.crossVectors(X, Y); M.makeBasis(X, Y, Zv); q.setFromRotationMatrix(M); if (roll) q.multiply(rl.setFromAxisAngle(ax, roll)); a.at(i, p[0], p[1], p[2], L * (k || 1), q); b.at(i, p[0], p[1], p[2], L * (k || 1), q); sw.setXY(i, ph, st == null ? 1 : st); },
      done(m) { a.done(m); b.done(m); sw.needsUpdate = true; } };
  };
  A3.oneFish = (K, kind, L, o) => { const T = K.T, G = A3.fishGeo(T, kind, Object.assign({ ns: 90, na: 72 }, o)), g = K.group(o), u = { value: new T.Vector2(0, 1) }, mk = m => { m.userData.swim = u; return swimMat(m, false); }; g.scale.setScalar(L); g.swim = u.value; g.body = K.mesh(G.body, mk(new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.3, clearcoat: 0.9, clearcoatRoughness: 0.15, side: T.DoubleSide })), { in: g }); g.fins = K.mesh(G.fins, mk(new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.5, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false })), { in: g, order: 2 }); return g; };

  /* ---------------- moving light on the floor of the water ----------------
     adds the bright net a rippled surface throws on whatever lies under it; u.k is its strength */
  A3.caustics = (m, u) => {
    m.onBeforeCompile = sh => { sh.uniforms.cT = u.t; sh.uniforms.cK = u.k; sh.vertexShader = 'varying vec3 cW;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 cP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n cP = instanceMatrix * cP;\n#endif\n cW = (modelMatrix * cP).xyz;');
      sh.fragmentShader = 'uniform float cT, cK; varying vec3 cW;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec2 cp = mod(cW.xy * 38.0, 6.2831) - 251.0; float c = 0.0; vec2 ci = cp; float cs = cT * 0.55; for (int n = 0; n < 4; n++) { float tt = cs * (1.0 - 3.5 / float(n + 1)); ci = cp + vec2(cos(tt - ci.x) + sin(tt + ci.y), sin(tt - ci.y) + cos(tt + ci.x)); c += 1.0 / length(vec2(cp.x / (sin(ci.x + tt) / 0.005), cp.y / (cos(ci.y + tt) / 0.005))); } c = 1.17 - pow(c / 4.0, 1.4); c = pow(abs(c), 8.0); totalEmissiveRadiance += diffuseColor.rgb * vec3(0.85, 1.0, 0.95) * clamp(c, 0.0, 1.6) * cK * max(0.0, 0.25 + 0.75 * inverseTransformDirection(normalize(vNormal), viewMatrix).z); }'); };
    m.customProgramCacheKey = () => 'caus'; return m;
  };

  /* ---------------- water plants, one mesh, swaying in the current ----------------
     stems: [{ kind: 'cabomba' | 'rotala' | 'vallis' | 'crypt' | 'grass', x, y, z, h, seed }] */
  A3.foliage = (K, list, u) => {
    const T = K.T, B = Build(T);
    const leaf = (o, dir, up, len, wid, c0, c1, droop, sw, seg) => { const n = seg || 4, nu = n > 3 ? 2 : 1, sx = dir[1] * up[2] - dir[2] * up[1], sy = dir[2] * up[0] - dir[0] * up[2], sz = dir[0] * up[1] - dir[1] * up[0]; B.grid(nu, n, (a, v) => { const w = wid * Math.sin(Math.PI * Math.pow(0.06 + v * 0.94, 0.75)) * (a - 0.5), d = droop * v * v * len, cup = Math.abs(a - 0.5) * wid * 0.35; return [o[0] + dir[0] * len * v + sx * w + up[0] * (cup - d), o[1] + dir[1] * len * v + sy * w + up[1] * (cup - d), o[2] + dir[2] * len * v + sz * w + up[2] * (cup - d)]; }, (a, v) => mix(c0, c1, v * 0.8 + Math.abs(a - 0.5) * 0.4), sw); };
    list.forEach(s => {
      const r = rng(Math.round(s.seed * 991) + 5), top = s.h, bend = [(r() - 0.5) * 0.05, (r() - 0.5) * 0.03];
      const P = v => [s.x + bend[0] * v * v + Math.sin(v * 5 + s.seed) * 0.004 * v, s.y + bend[1] * v * v, s.z + top * v];
      if (s.kind === 'cabomba' || s.kind === 'rotala') {
        const red = s.kind === 'rotala', n = Math.round(top / (red ? 0.011 : 0.0105));
        B.grid(5, 16, (a, v) => { const p = P(v), q = a * TAU; return [p[0] + Math.cos(q) * 0.0011, p[1] + Math.sin(q) * 0.0011, p[2]]; }, red ? '#8A4A3A' : '#5D7A34', (a, v) => v);
        for (let i = 1; i <= n; i++) { const v = i / n, p = P(v), m = red ? 6 : 9, tip = ss(0.55, 1, v), L = (red ? 0.011 : 0.0165) * (1 - 0.55 * ss(0.82, 1, v)) * (0.85 + r() * 0.3), up = 0.25 + 0.9 * ss(0.8, 1, v), ph = r() * TAU;
          for (let k = 0; k < m; k++) { const a = ph + k / m * TAU, l = Math.hypot(1, up), d = [Math.cos(a) / l, Math.sin(a) / l, up / l], c0 = red ? mix('#5F7A35', '#B8432F', tip) : mix('#2F6B26', '#5FA83A', tip), c1 = red ? mix('#90A24A', '#E8715A', tip) : mix('#4E9436', '#B4E36A', tip), nu = [-Math.cos(a) * up / l, -Math.sin(a) * up / l, 1 / l];
            if (red) leaf(p, d, nu, L, 0.0044, c0, c1, 0.25, v, 3); else { leaf(p, d, nu, L, 0.0026, c0, c1, 0.2, v, 2); [-0.45, 0.45].forEach(da => { const b = a + da, e = [Math.cos(b) / l, Math.sin(b) / l, up / l], o2 = [p[0] + d[0] * L * 0.35, p[1] + d[1] * L * 0.35, p[2] + d[2] * L * 0.35]; leaf(o2, e, nu, L * 0.6, 0.0019, c0, c1, 0.2, v, 2); }); } } }
      } else if (s.kind === 'vallis') {
        const m = 7; for (let k = 0; k < m; k++) { const a = r() * TAU, H = top * (0.72 + r() * 0.5), w = 0.0052 + r() * 0.002, lx = Math.cos(a) * (0.02 + r() * 0.03), ly = Math.sin(a) * (0.01 + r() * 0.018), zT = s.zw - 0.004, tw = (r() - 0.5) * 1.6, a0 = r() * TAU;
          B.grid(2, 22, (q, v) => { let z = s.z + H * v, x = s.x + Math.cos(a) * 0.004 + lx * v * v, y = s.y + ly * v * v; if (z > zT) { x += (z - zT) * 0.9; z = zT - (z - zT) * 0.06; } const t = a0 + tw * v, ww = w * Math.sqrt(Math.min(1, v * 8 + 0.4)) * Math.sqrt(Math.min(1, (1 - v) * 9)); return [x + Math.cos(t) * ww * (q - 0.5), y + Math.sin(t) * ww * (q - 0.5), z + Math.abs(q - 0.5) * 0.0012]; }, (q, v) => mix(mix('#2E6E2C', '#7CC24A', v), '#A8DC6C', Math.abs(q - 0.5) * 0.5), (q, v) => v * 0.9); }
      } else if (s.kind === 'crypt') {
        const m = 11; for (let k = 0; k < m; k++) { const a = k / m * TAU + r() * 0.4, up = 0.55 + r() * 0.7, l = Math.hypot(1, up), d = [Math.cos(a) / l, Math.sin(a) / l, up / l], nu = [-Math.cos(a) * up / l, -Math.sin(a) * up / l, 1 / l]; leaf([s.x, s.y, s.z], d, nu, top * (0.8 + r() * 0.4), 0.013, '#3C5A2A', '#6E9A44', 0.55, 0.25, 7); }
      } else { const m = 5; for (let k = 0; k < m; k++) { const a = r() * TAU, up = 2.2 + r() * 2, l = Math.hypot(1, up), d = [Math.cos(a) / l, Math.sin(a) / l, up / l]; leaf([s.x + (r() - 0.5) * 0.006, s.y + (r() - 0.5) * 0.006, s.z], d, [-d[2], 0, d[0]], top * (0.6 + r() * 0.6), 0.0011, '#3F7A2A', '#9AD455', 0.15, 0.3, 2); } }
    });
    const m = new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.5, side: T.DoubleSide, sheen: 0.3, sheenColor: new T.Color('#D8FF9A'), emissive: '#1B3A10', emissiveIntensity: 0.25 });
    m.onBeforeCompile = sh => { sh.uniforms.cT = u.t; sh.uniforms.cS = u.sway; sh.vertexShader = 'attribute float sway; uniform float cT, cS;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed.x += cS * sway * sway * 0.012 * (sin(cT * 1.3 + position.x * 22.0 + position.z * 9.0) + 0.5 * sin(cT * 2.1 + position.y * 31.0)); transformed.y += cS * sway * sway * 0.005 * sin(cT * 1.7 + position.x * 17.0);'); };
    m.customProgramCacheKey = () => 'foliage'; return K.mesh(B.geo(), m, { receive: true });
  };

  /* ---------------- a stream between two parts ----------------
     a train of small arrowheads along an arc: how many and how fat says how much flows, and
     they run the way it flows. .set(a, b, rise, size 0…1, t); negative sizes run backwards */
  A3.flow = (K, colour, o) => {
    o = Object.assign({ r: 0.0055, gap: 0.021, max: 60 }, o); const T = K.T, geo = new T.ConeGeometry(o.r, o.r * 2.6, 14).rotateX(Math.PI / 2), sw = K.swarm(o.max, geo, new T.MeshPhysicalMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.75, roughness: 0.4, depthTest: o.over ? false : true, transparent: !!o.over }), { cast: false, order: o.over ? 7 : 0 }), q = new T.Quaternion(), z = new T.Vector3(0, 0, 1), d = new T.Vector3();
    sw.set = (a, b, rise, k, t) => { const s = Math.sign(k) || 1, m = Math.abs(k); if (m < 0.02) { sw.done(0); sw.mid = null; return; } const c = [(a[0] + b[0]) / 2 + (o.side || 0), (a[1] + b[1]) / 2 + (o.out || 0), (a[2] + b[2]) / 2 + rise], len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + rise * 0.6, n = Math.max(3, Math.min(o.max, Math.round(len / o.gap)));
      const B = u => [0, 1, 2].map(i => (1 - u) * (1 - u) * a[i] + 2 * u * (1 - u) * c[i] + u * u * b[i]); for (let i = 0; i < n; i++) { let u = ((i + (t * 0.9) % 1) / n) % 1; if (s < 0) u = 1 - u; const p = B(u), e = B(clamp(u + 0.01 * s, 0, 1)), f = B(clamp(u - 0.01 * s, 0, 1)); d.set(e[0] - f[0], e[1] - f[1], e[2] - f[2]).normalize(); q.setFromUnitVectors(z, d); sw.at(i, p[0], p[1], p[2], (0.35 + 0.95 * m) * Math.min(1, 6 * Math.min(u, 1 - u) + 0.15), q); } sw.done(n); sw.mid = B(0.5); };
    return sw;
  };

  /* ---------------- the aquarium ----------------
     60 × 30 × 36 cm of 6 mm glass, gravel sloping up to the back, stones, driftwood, the planting,
     the LED bar on its legs. o: { stems, water, fine } → { tank, water(z, algae), lamp(k), step(t) } */
  A3.aquarium = (K, o) => {
    const T = K.T, X = 0.30, Y = 0.15, H = 0.36, gz = (x, y) => 0.045 + 0.03 * (y + Y) / (2 * Y), g = K.group(), u = { t: { value: 0 }, k: { value: 0.5 }, sway: { value: 1 } };
    K.box([0.66, 0.36, 0.006], 'rubber', { at: [0, 0, -0.003], m: { color: '#1B1E22' }, bevel: 0.002 });
    const tk = K.tank(0.60, 0.30, H, { t: 0.006, base: '#2B3238', liquid: { color: '#5FB7B0', opacity: 0.10 } });
    [[0.604, 0.010, 0, -0.151], [0.604, 0.010, 0, 0.151]].forEach(q => K.box([q[0], q[1], 0.012], 'plastic', { at: [q[2], q[3], 0.004], m: { color: '#15181C' }, bevel: 0.002 }));
    // the back film: deep blue-green, paler where the lamp reaches it
    const bk = K.screen(0.598, H - 0.004, { at: [0, 0.1555, H / 2], rot: [Math.PI / 2, 0, 0], px: 512, lit: false }); bk.paint('bk', (x, w, h) => { const q = x.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#4F9FA4'); q.addColorStop(0.35, '#2C7480'); q.addColorStop(1, '#123B48'); x.fillStyle = q; x.fillRect(0, 0, w, h); });
    K.plane(0.598, H - 0.004, 'plastic', { at: [0, 0.156, H / 2], rot: [-Math.PI / 2, 0, 0], m: { color: '#0F2A33' } });
    // water has depth: each sheet further back takes a little more of the light
    const veil = [-0.02, 0.05, 0.11].map((y, i) => K.plane(0.588, 0.33, new T.MeshBasicMaterial({ color: '#2B7F88', transparent: true, opacity: 0.09 + i * 0.03, depthWrite: false }), { at: [0, y, 0.17], rot: [Math.PI / 2, 0, 0], cast: false, receive: false, order: 1 }));
    const r = rng(41), bed = K.terrain(0.586, 0.286, 60, 30, (a, b) => gz((a - 0.5) * 0.586, (b - 0.5) * 0.286) - 0.004 + 0.003 * noise3(a * 30, b * 16, 1), () => '#5A4A38', { skirt: 0.007, side: { color: '#5C4C3A' } });
    // pebbles over the top and against the front and side glass
    const NP = 2500, ico = new T.IcosahedronGeometry(1.08, 0), pm = A3.caustics(K.mat('matt', { color: '#FFFFFF', roughness: 0.75 }), u), pb = K.swarm(NP, ico, pm, { cast: false }), Q = new T.Quaternion(), ax = new T.Vector3(), cols = ['#8E7A5E', '#A8957A', '#6E5E4A', '#C2B49A', '#7C7468', '#54483A', '#B79C74', '#D6CBB6'];
    for (let i = 0; i < NP; i++) { let x, y, z; const f = i / NP; if (f < 0.72) { x = (r() - 0.5) * 0.582; y = (r() - 0.5) * 0.284; z = gz(x, y) - 0.0015; } else if (f < 0.93) { x = (r() - 0.5) * 0.582; y = -0.1425; z = 0.008 + r() * (gz(x, y) - 0.009); } else { x = 0.2905 * (r() < 0.5 ? -1 : 1); y = (r() - 0.5) * 0.28; z = 0.008 + r() * (gz(x, y) - 0.009); } const s = 0.0026 + Math.pow(r(), 2) * 0.0040; ax.set(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); Q.setFromAxisAngle(ax, r() * TAU); pb.at(i, x, y, z, [s, s * (0.7 + r() * 0.3), s * (0.55 + r() * 0.3)], Q); pb.tint(i, cols[Math.floor(r() * cols.length)]); } pb.done();
    // three weathered stones and a branch of bogwood
    const rock = (x, y, s, sd) => { const m = A3.caustics(K.mat('stone', { color: '#B9BDB6' }), u); const b = K.blob(s, (a, b2, c) => 0.72 + 0.42 * noise3(a * 1.6 + sd, b2 * 1.6, c * 1.6) + 0.10 * noise3(a * 6, b2 * 6 + sd, c * 6), m, { at: [x, y, gz(x, y) + s * 0.28], seg: 64 }); b.scale.set(1.25, 0.9, 0.78); b.rotation.z = sd; return b; };
    rock(-0.045, 0.045, 0.040, 1.2); rock(0.045, 0.085, 0.030, 2.7); rock(0.010, 0.010, 0.017, 4.1);
    const wd = K.mat('wood', { color: '#6A4A30', roughness: 0.9 }), limb = (pts, r0) => { for (let i = 0; i < pts.length - 1; i++) K.tube([pts[i], pts[i].map((v, k) => (v + pts[i + 1][k]) / 2 + (k === 2 ? 0.004 : 0)), pts[i + 1]], r0 * (1 - i / pts.length * 0.75), wd, { steps: 14, seg: 12 }); };
    limb([[-0.09, 0.07, 0.062], [-0.02, 0.085, 0.105], [0.05, 0.075, 0.135], [0.105, 0.06, 0.18], [0.13, 0.05, 0.215]], 0.0105); limb([[0.0, 0.082, 0.115], [0.0, 0.055, 0.165], [-0.03, 0.04, 0.205]], 0.0065); limb([[0.07, 0.07, 0.15], [0.12, 0.09, 0.155], [0.165, 0.085, 0.175]], 0.0055);
    const fol = o.stems && o.stems.length ? A3.foliage(K, o.stems, u) : null;
    // the lamp: an aluminium LED bar on two wire legs, a diffuser, its light in the water
    const lb = K.group({ at: [0, 0, H + 0.052] }); K.box([0.56, 0.085, 0.014], 'aluminium', { in: lb, bevel: 0.004 }); for (let i = 0; i < 26; i++) K.box([0.0025, 0.080, 0.006], 'aluminium', { in: lb, at: [-0.25 + i * 0.02, 0, 0.0095], bevel: 0 });
    const df = K.box([0.53, 0.066, 0.003], 'ceramic', { in: lb, at: [0, 0, -0.0078], bevel: 0.001, m: { color: '#F4F6F2', emissive: '#FFF6DC', emissiveIntensity: 0 } });
    [-0.262, 0.262].forEach(x => K.tube([[x, -0.150, 0.348 - H - 0.052], [x, -0.150, -0.022], [x, -0.10, 0.0], [x, 0.10, 0.0], [x, 0.150, -0.022], [x, 0.150, 0.348 - H - 0.052]], 0.0022, 'chrome', { in: lb, tension: 0.15 }));
    const L1 = K.lamp('#FFF8E6', 0, { at: [-0.14, -0.02, H + 0.02], range: 0.9 }), L2 = K.lamp('#FFF8E6', 0, { at: [0.14, -0.02, H + 0.02], range: 0.9 });
    const rays = []; for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.PlaneGeometry(0.028 + (i % 3) * 0.014, 0.27), new T.MeshBasicMaterial({ map: rayTex(K), color: '#DFFBEA', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide })); m.position.set(-0.25 + i * 0.062, 0.03 + (i % 2) * 0.05, 0.195); m.rotation.set(Math.PI / 2, 0, 0); m.rotation.y = 0.10 - 0.02 * i; m.renderOrder = 2; g.add(m); rays.push(m); }
    const surf = K.water(0.586, 0.286, { at: [0, 0, 0.33], ripple: 0.0009, m: { opacity: 0.16, color: '#CFF3F0', roughness: 0.04, userData: { rim: 0.35 } } });
    const col0 = new T.Color('#5FB7B0'), col1 = new T.Color('#5E9A2A'), dk = new T.Color('#03090F'), cc = new T.Color();
    g.gz = gz; g.u = u; g.bar = lb;
    /* z surface height, a algae 0…1, lamp 0…1, day 0…1, stir 0…1 */
    g.set = (z, a, lamp, day, stir, t) => { u.t.value = t; u.sway.value = 0.35 + stir * 0.9; u.k.value = lamp * 0.95; tk.fill(z); surf.position.z = z; surf.step(t * (0.4 + stir)); cc.copy(col0).lerp(col1, a); tk.liquid.material.color.copy(cc); tk.liquid.material.opacity = 0.08 + 0.42 * a; veil.forEach((v, i) => { v.material.color.set('#2B7F88').lerp(col1, a).lerp(dk, (1 - Math.max(lamp, day * 0.55)) * 0.88); v.material.opacity = 0.09 + i * 0.03 + a * 0.16; });
      df.material.emissiveIntensity = lamp * 2.2; L1.intensity = L2.intensity = lamp * 0.42; rays.forEach((m, i) => { m.material.opacity = lamp * (0.10 + 0.06 * Math.sin(t * 0.7 + i * 1.9)); m.position.x = -0.25 + i * 0.062 + 0.008 * Math.sin(t * 0.35 + i); }); };
    return g;
  };
  function rayTex(K) { if (rayTex.t) return rayTex.t; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), im = x.createImageData(64, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 64; i++) { const a = Math.pow(Math.sin((i + 0.5) / 64 * Math.PI), 2) * Math.pow(1 - j / 128, 1.2), k = (j * 64 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255; } x.putImageData(im, 0, 0); rayTex.t = new K.T.CanvasTexture(c); return rayTex.t; }

  /* a hang-on filter on the right-hand glass, in clear acrylic so its work can be seen: intake
     strainer in the tank, sponge, ceramic rings with their film of bacteria, the outflow lip.
     .run(on, film 0…1, dirt 0…1, t) · .open(bool) takes the front off */
  A3.hangFilter = (K, o) => {
    const T = K.T, g = K.group({ at: [0.308, -0.02, 0.36] }), W = 0.095, D = 0.15, H = 0.185, sh = { color: '#9FB4BC', opacity: 0.16, side: T.DoubleSide };
    const box = (s, at, m) => K.box(s, 'glass', { in: g, at, bevel: 0.001, order: 4, m: m || sh });
    box([0.003, D, H], [W, 0, 0.012 - H / 2]); box([W, 0.003, H], [W / 2, D / 2, 0.012 - H / 2]); K.box([W, D, 0.004], 'plastic', { in: g, at: [W / 2, 0, 0.012 - H], m: { color: '#20262C' } });
    K.box([0.004, D, H], 'plastic', { in: g, at: [0.002, 0, 0.012 - H / 2], m: { color: '#20262C' } }); const front = box([W, 0.003, H], [W / 2, -D / 2, 0.012 - H / 2], { color: '#9FB4BC', opacity: 0.20, side: T.DoubleSide });
    K.box([W + 0.012, D + 0.012, 0.008], 'plastic', { in: g, at: [W / 2 + 0.002, 0, 0.020], m: { color: '#1C2127' } }); [-0.05, 0.05].forEach(y => K.box([0.03, 0.010, 0.05], 'plastic', { in: g, at: [-0.012, y, 0.002], m: { color: '#1C2127' } }));
    const wat = K.box([W - 0.008, D - 0.006, H - 0.045], 'liquid', { in: g, at: [W / 2 + 0.001, 0, 0.012 - H / 2 - 0.018], bevel: 0, order: 3, m: { opacity: 0.18, color: '#8ED3E0', side: T.FrontSide } });
    const sp = K.box([0.022, D - 0.016, 0.125], 'foam', { in: g, at: [0.022, 0, -0.105], m: { color: '#3E78B8', roughness: 1, bumpScale: 3 }, bevel: 0.003 });
    const n = 150, rg = new T.TorusGeometry(0.0042, 0.0022, 6, 9), rm = K.mat('ceramic', { color: '#FFFFFF', roughness: 0.85, clearcoat: 0 }), rs = K.swarm(n, rg, rm, { in: g, cast: false }), r = rng(8), q = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < n; i++) { q.setFromEuler(e.set(r() * 6, r() * 6, r() * 6)); rs.at(i, 0.044 + r() * 0.040, (r() - 0.5) * (D - 0.03), -0.160 + r() * 0.105, 1, q); } rs.done();
    K.box([0.045, D - 0.02, 0.003], 'plastic', { in: g, at: [0.064, 0, -0.167], m: { color: '#2A3138' } }); const mot = K.group({ in: g, at: [0.055, 0.03, -0.172] }); K.cyl(0.016, 0.022, 'plastic', { in: mot, at: [0, 0, -0.022], m: { color: '#15191E' } });
    K.tube([[0.03, 0.045, -0.13], [0.03, 0.045, 0.004], [0.012, 0.045, 0.034], [-0.022, 0.045, 0.034], [-0.036, 0.045, 0.0], [-0.036, 0.045, -0.20]], 0.0068, 'glass', { in: g, tension: 0.2, order: 4, m: { color: '#4B5D66', opacity: 0.5 } }); K.cyl(0.0095, 0.05, 'plastic', { in: g, at: [-0.036, 0.045, -0.245], m: { color: '#1B2025' } }); for (let i = 0; i < 6; i++) K.cyl(0.0102, 0.0024, 'plastic', { in: g, at: [-0.036, 0.045, -0.241 + i * 0.008], m: { color: '#4A545D' } });
    K.box([0.036, 0.075, 0.003], 'plastic', { in: g, at: [-0.012, -0.03, 0.002], rot: [0, -0.25, 0], m: { color: '#20262C' } }); const fall = K.tube([[-0.004, -0.03, 0.010], [-0.024, -0.03, 0.004], [-0.034, -0.03, -0.012], [-0.037, -0.03, -0.034]], 0.004, 'liquid', { in: g, order: 5, m: { color: '#E4F7FB', opacity: 0.55 } }); fall.scale.y = 7; fall.position.y = 0.18;
    const foam = K.puffs(10, { in: g, at: [-0.04, -0.03, -0.034], spread: 0.03, rise: 0.008, size: 0.018, alpha: 0.30, life: 0.8 });
    const c0 = new T.Color('#F4EFE4'), c1 = new T.Color('#8A5A2E'), s0 = new T.Color('#4C8CCB'), s1 = new T.Color('#5A4A34'), light = K.lamp('#FFFFFF', 0.03, { in: g, at: [0.05, -0.14, -0.05], range: 0.4 });
    g.run = (on, film, dirt, t) => { fall.visible = foam.visible = on; foam.step(t); rm.color.copy(c0).lerp(c1, clamp(film, 0, 1) * 0.85); sp.material.color.copy(s0).lerp(s1, clamp(dirt, 0, 1) * 0.6); wat.position.z = 0.012 - H / 2 - (on ? 0.014 : 0.020); };
    g.open = v => { front.visible = !v; sp.scale.y = v ? 0.45 : 1; sp.position.y = v ? 0.035 : 0; }; K.keep(K.group({ in: g, at: [W / 2, 0, -0.09] }), W, 0.01, H * 0.9); void light; return g;
  };

  /* a glass heater: black cap with its dial, ceramic core, coil, pilot light. .heat(0…1) */
  A3.heaterTube = (K, o) => { const g = K.group(o); K.lathe([[0, 0], [0.007, 0.001], [0.0115, 0.008], [0.0115, 0.185], [0, 0.185]], 'glass', { in: g, order: 4, m: { opacity: 0.16 } }); K.cyl(0.0048, 0.13, 'ceramic', { in: g, at: [0, 0, 0.02] }); const c = []; for (let i = 0; i <= 260; i++) { const u = i / 260, a = u * TAU * 22; c.push([Math.cos(a) * 0.0058, Math.sin(a) * 0.0058, 0.024 + u * 0.118]); } const w = K.tube(c, 0.0007, 'iron', { in: g, steps: 700, seg: 6, m: { emissive: '#FF5A1C', emissiveIntensity: 0 } }); K.cyl(0.0135, 0.034, 'rubber', { in: g, at: [0, 0, 0.180] }); K.cyl(0.0085, 0.010, 'plastic', { in: g, at: [0, 0, 0.214], m: { color: '#C8343C' } }); const led = K.sphere(0.0028, 'glow', { in: g, at: [0, -0.0105, 0.172], m: { color: '#3A0F0A' } }), gl = K.glow('#FF6A2A', 0.05, { in: g, at: [0, 0, 0.09], alpha: 0 });
    g.heat = k => { w.material.emissiveIntensity = k * 2.4; led.material.color.set(k > 0 ? '#FF3A1C' : '#3A0F0A'); gl.material.opacity = k * 0.5; }; return g; };

  /* a diaphragm air pump on rubber feet; .run(on, t) */
  A3.airPump = (K, o) => { const g = K.group(o); const b = K.box([0.105, 0.062, 0.048], 'plastic', { in: g, at: [0, 0, 0.034], m: { color: '#3A6EA5', roughness: 0.4 }, bevel: 0.014 }); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, c]) => K.cyl(0.007, 0.012, 'rubber', { in: g, at: [a * 0.036, c * 0.019, 0] })); for (let i = 0; i < 5; i++) K.box([0.05, 0.0016, 0.002], 'plastic', { in: b, at: [0.005, -0.031, -0.008 + i * 0.005], m: { color: '#1E3E60' }, bevel: 0 }); K.cyl(0.0032, 0.014, 'plastic', { in: g, at: [0.052, 0, 0.038], dir: [1, 0, 0], m: { color: '#D9DEE2' } }); const led = K.sphere(0.0022, 'glow', { in: b, at: [-0.038, -0.031, 0.009], m: { color: '#0F3A16' } }); g.run = (on, t) => { b.position.x = on ? Math.sin(t * 90) * 0.0003 : 0; led.material.color.set(on ? '#5CFF8A' : '#0F3A16'); }; return g; };

  /* a power strip whose plugs come out: names[], .plug(i, 0 in … 1 out, live). Each plug's cable runs off to .to[i] */
  A3.powerStrip = (K, names, o) => {
    const n = names.length, p = 0.062, W = n * p + 0.045, g = K.group(o); K.box([W, 0.058, 0.030], 'plastic', { in: g, at: [0, 0, 0.016], m: { color: '#ECEDEA' }, bevel: 0.006 }); K.keep(K.group({ in: g, at: [0, 0, 0.02] }), W, 0.05, 0.03);
    const rk = K.box([0.016, 0.022, 0.006], 'glow', { in: g, at: [-W / 2 + 0.018, 0, 0.032], m: { color: '#FF5A3A' }, bevel: 0.002 }); void rk; K.cable([[-W / 2, 0, 0.016], [-W / 2 - 0.05, 0.004, 0.006], [-W / 2 - 0.16, 0.03, 0.004], [-W / 2 - 0.34, 0.05, 0.004]], '#E2E3E0', { in: g, r: 0.0034 });
    const X = i => -W / 2 + 0.036 + (i + 0.5) * p, plugs = names.map((nm, i) => {
      K.cyl(0.0205, 0.003, 'plastic', { in: g, at: [X(i), 0, 0.030], m: { color: '#D9DAD6' } }); [-0.0062, 0.0062].forEach(d => K.box([0.0024, 0.009, 0.001], 'rubber', { in: g, at: [X(i) + d, 0.002, 0.0334], bevel: 0, m: { color: '#0B0C0E' } })); K.cyl(0.0026, 0.0008, 'rubber', { in: g, at: [X(i), -0.009, 0.0330], bevel: 0 });
      const s = K.screen(p * 0.92, 0.0125, { in: g, at: [X(i), -0.0292, 0.0150], rot: [Math.PI / 2, 0, 0], px: 256, lit: false, clear: true }); s.paint(nm, (x, w, h) => { x.fillStyle = '#23303C'; x.font = '700 ' + h * 0.82 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(nm, w / 2, h * 0.55, w * 0.96); });
      const q = K.group({ in: g, at: [X(i), 0, 0.034] }); K.lathe([[0, 0], [0.0155, 0], [0.0165, 0.004], [0.0150, 0.018], [0.0085, 0.026], [0.006, 0.040], [0, 0.040]], 'rubber', { in: q, m: { color: '#23272D' } }); [-0.0062, 0.0062].forEach(d => K.box([0.0016, 0.0064, 0.017], 'brass', { in: q, at: [d, 0.002, -0.0085], bevel: 0.0004 })); const led = K.sphere(0.0026, 'glow', { in: g, at: [X(i), -0.0245, 0.0312], m: { color: '#43E36A' } }); q.led = led; return q;
    });
    g.X = X; g.plugs = plugs; g.top = i => { const q = plugs[i].position; return [g.position.x + q.x * Math.cos(g.rotation.z) - q.y * Math.sin(g.rotation.z), g.position.y + q.x * Math.sin(g.rotation.z) + q.y * Math.cos(g.rotation.z), g.position.z + q.z + 0.030]; };
    g.plug = (i, k) => { const q = plugs[i]; q.position.set(X(i), -0.004 * k, 0.034 + 0.050 * k); q.rotation.set(0.35 * k, 0.25 * k, 0); q.led.material.color.set(k < 0.4 ? '#43E36A' : '#2A2F33'); }; return g;
  };
  /* a cable that follows a moving end: .set(points) */
  A3.lead = (K, colour, r) => { const T = K.T, m = K.mesh(new T.BufferGeometry(), 'rubber', { m: { color: colour || '#1C2026', roughness: 0.6 } }); let last = ''; m.set = pts => { const k = pts.map(p => p.map(v => v.toFixed(4)).join()).join('|'); if (k === last) return; last = k; m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.4), pts.length * 12, r || 0.0019, 8); }; return m; };

  /* the water-test vials: a rack of glass tubes whose colours are the test kit's own colour chart.
     .show(i, colour, text) */
  A3.vials = (K, names, o) => { const g = K.group(o), n = names.length, p = 0.034, W = n * p + 0.012; K.box([W, 0.036, 0.008], 'wood', { in: g, at: [0, 0, 0.004] }); K.box([W, 0.036, 0.006], 'wood', { in: g, at: [0, 0, 0.044], bevel: 0.001 }); [-1, 1].forEach(s => K.box([0.006, 0.036, 0.046], 'wood', { in: g, at: [s * (W / 2 - 0.003), 0, 0.024], bevel: 0.001 })); K.keep(K.group({ in: g, at: [0, 0, 0.03] }), W, 0.03, 0.055);
    const t = names.map((nm, i) => { const x = (i - (n - 1) / 2) * p, v = K.testTube(0.0092, 0.075, { in: g, at: [x, 0, 0.009], liquid: { opacity: 0.86 } }); K.cyl(0.0098, 0.010, 'plastic', { in: g, at: [x, 0, 0.080], m: { color: '#F2F3F0' } }); const s = K.screen(p * 0.98, 0.0115, { in: g, at: [x, -0.0186, 0.0445], rot: [Math.PI / 2, 0, 0], px: 256, lit: false }); s.paint(nm, (c, w, h) => { c.fillStyle = '#F7F5EC'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D2833'; c.font = '700 ' + h * 0.72 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, w / 2, h * 0.55, w * 0.94); }); return v; });
    g.show = (i, col) => t[i].fill(0.052, col, 0.88); g.tube = i => [g.position.x + ((i - (n - 1) / 2) * p) * Math.cos(g.rotation.z), g.position.y + ((i - (n - 1) / 2) * p) * Math.sin(g.rotation.z), g.position.z + 0.07]; return g; };
  /* the colour a kit's chart gives a reading: stops [[value, colour], …] */
  A3.chart = (stops, v) => { for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (v - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops[stops.length - 1][1]; };

  /* small red shrimp (Halocaridina, about 1.5 cm): a curved, segmented body, tail fan, legs, feelers */
  A3.shrimpSwarm = (K, n, L) => { const T = K.T, B = Build(T), sp = s => [0.42 - s * 0.80, 0, 0.10 * Math.sin(s * 2.6) - 0.20 * s * s * s], rad = s => 0.085 * Math.pow(Math.sin(Math.PI * clamp(0.06 + s * 0.86, 0, 1)), 0.6) * (1 - 0.35 * s) * (1 - 0.08 * Math.pow(Math.abs(Math.sin(s * 18)), 6));
    B.grid(12, 40, (u, v) => { const p = sp(v), r = rad(v), a = u * TAU; return [p[0], Math.cos(a) * r * 0.75, p[2] + Math.sin(a) * r]; }, (u, v) => mix(mix('#E23A28', '#B5201C', Math.pow(Math.abs(Math.sin(v * 18)), 3)), '#FF9A7A', Math.max(0, -Math.sin(u * TAU)) * 0.5));
    [-0.5, -0.2, 0.2, 0.5].forEach(d => B.grid(1, 3, (u, v) => { const p = sp(1); return [p[0] - v * 0.13, d * v * 0.16 + (u - 0.5) * 0.05, p[2] - v * 0.05]; }, '#E85A3E')); const thin = (a, b, c) => B.grid(3, 5, (u, v) => { const w = 0.006, q = u * TAU, m = [0, 1, 2].map(i => (1 - v) * (1 - v) * a[i] + 2 * v * (1 - v) * b[i] + v * v * c[i]); return [m[0], m[1] + Math.cos(q) * w, m[2] + Math.sin(q) * w]; }, '#F08A6A');
    for (let i = 0; i < 6; i++) [1, -1].forEach(d => thin([0.25 - i * 0.065, d * 0.03, 0.02], [0.25 - i * 0.065, d * 0.10, -0.04], [0.22 - i * 0.075, d * 0.09, -0.16])); [1, -1].forEach(d => { thin([0.40, d * 0.02, 0.05], [0.62, d * 0.10, 0.16], [0.80, d * 0.24, 0.02]); B.grid(8, 6, (u, v) => [0.385 + 0.022 * Math.sin(v * Math.PI) * Math.cos(u * TAU), d * 0.058 + 0.022 * Math.cos(v * Math.PI), 0.055 + 0.022 * Math.sin(v * Math.PI) * Math.sin(u * TAU)], '#0A0A0C'); });
    const m = K.swarm(n, B.geo(), new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.35, clearcoat: 0.5, side: T.DoubleSide }), {}), X = new T.Vector3(), Y = new T.Vector3(), Zv = new T.Vector3(), M = new T.Matrix4(), q = new T.Quaternion(), rl = new T.Quaternion(), ax = new T.Vector3(1, 0, 0);
    m.pose = (i, p, v, roll) => { X.set(v[0], v[1], v[2] * 0.4).normalize(); Y.set(-X.y, X.x, 0).normalize(); Zv.crossVectors(X, Y); M.makeBasis(X, Y, Zv); q.setFromRotationMatrix(M); if (roll) q.multiply(rl.setFromAxisAngle(ax, roll)); m.at(i, p[0], p[1], p[2], L, q); }; return m; };

  /* ============================================================
     THE LIVING PARTS, OPENED — each about 0.5 units long, whatever its real size
     ============================================================ */
  /* cut a window out of an object: the part inside all of these half-spaces is removed */
  const windowCut = (K, obj, planes) => { const T = K.T, P = planes.map(p => new T.Plane(new T.Vector3(p[0], p[1], p[2]), p[3])); obj.traverse(x => { if (x.material) { x.material.clippingPlanes = P; x.material.clipIntersection = true; x.material.clipShadows = true; x.material.side = T.DoubleSide; } }); };
  const wet = (K, c, o) => K.mat('tissue', Object.assign({ color: c, roughness: 0.32, clearcoat: 0.7 }, o));

  /* a neon tetra with its left side opened: gills, heart, liver, gut, swim bladder, kidney, backbone,
     brain, over the muscle blocks of the far side. .step(t) beats the heart and runs the blood */
  A3.openFish = (K, L) => {
    const T = K.T, f = A3.oneFish(K, 'neon', L, { ns: 130, na: 90 }), P = (s, y, z) => [(0.5 - s) * L, y * L, z * L]; f.swim.set(0, 0.0);
    // the skin is cut away along a curve, as a scalpel would, and its edge has a thickness
    const WX = 0.075, WZ = -0.004, RX = 0.265, RZ = 0.126, inWin = (x, z) => Math.pow(Math.abs((x - WX) / RX), 2.6) + Math.pow(Math.abs((z - WZ) / RZ), 2.6), old = f.body.material.onBeforeCompile;
    f.body.material.onBeforeCompile = sh => { old(sh); sh.vertexShader = 'varying vec3 vOP;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vOP = position;\n#include <begin_vertex>'); sh.fragmentShader = 'varying vec3 vOP;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n if (vOP.y < 0.0 && pow(abs((vOP.x - 0.075) / 0.265), 2.6) + pow(abs((vOP.z + 0.004) / 0.126), 2.6) < 1.0) discard;'); }; f.body.material.customProgramCacheKey = () => 'openfish';
    { const E = []; for (let i = 0; i < 96; i++) { const t = i / 96 * TAU, c = Math.cos(t), q = Math.sin(t), x = WX + RX * Math.sign(c) * Math.pow(Math.abs(c), 2 / 2.6); let z = WZ + RZ * Math.sign(q) * Math.pow(Math.abs(q), 2 / 2.6); const s0 = 0.5 - x, hh = z > 0 ? curve(PROFILE.neon.top, s0) : curve(PROFILE.neon.bot, s0); z = clamp(z, -hh * 0.985, hh * 0.985); const y = -curve(PROFILE.neon.wid, s0) * Math.sqrt(Math.max(0, 1 - (z / hh) * (z / hh))); E.push([x * L, y * L, z * L]); } K.tube(E, 0.0052 * L, wet(K, '#F3D3C6'), { closed: true, steps: 420, seg: 10 }); void inWin; }
    windowCut(K, f.fins, [[0, 1, 0, 0.03 * L], [1, 0, 0, -(0.5 - 0.165) * L], [-1, 0, 0, (0.5 - 0.5) * L], [0, 0, 1, -0.5]]);
    // the cut face: muscle in W-shaped blocks round a body cavity lined with silver
    const pr = PROFILE.neon, W = 0.56, H = 0.30, cv = K.screen(W * L, H * L, { at: [(0.5 - 0.165 - W / 2 + 0.01) * L, 0, 0], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true, side: T.DoubleSide, rough: 0.4 });
    cv.paint('cut', (x, w, h) => { const X = s => w - (s - 0.155) / W * w, Y = z => h / 2 - z / H * h, path = (k, a, b) => { x.beginPath(); for (let i = 0; i <= 60; i++) { const s = lerp(a, b, i / 60); x.lineTo(X(s), Y(curve(pr.top, s) * k)); } for (let i = 60; i >= 0; i--) { const s = lerp(a, b, i / 60); x.lineTo(X(s), Y(-curve(pr.bot, s) * k)); } x.closePath(); };
      path(0.985, 0.155, 0.715); x.save(); x.clip(); const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#E9A79A'); g.addColorStop(0.5, '#F0BBAE'); g.addColorStop(1, '#E29C90'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.lineWidth = 5; for (let i = 0; i < 30; i++) { const s0 = 0.14 + i * 0.022; x.strokeStyle = 'rgba(255,238,230,.85)'; x.beginPath(); [[0.14, 0.02], [0.085, -0.012], [0.03, 0.016], [0.0, -0.008], [-0.035, 0.014], [-0.09, -0.012], [-0.15, 0.022]].forEach((q, j) => { const a = X(s0 + q[1]), b = Y(q[0]); j ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); }
      for (let i = 0; i < 1500; i++) { x.fillStyle = 'rgba(150,50,40,.10)'; const r = hash3(i, 1, 2), q = hash3(i, 3, 4); x.fillRect(r * w, q * h, 26, 2); }
      const cav = () => { x.beginPath(); x.moveTo(X(0.165), Y(0.050)); x.bezierCurveTo(X(0.25), Y(0.056), X(0.38), Y(0.054), X(0.50), Y(0.018)); x.bezierCurveTo(X(0.505), Y(-0.02), X(0.48), Y(-0.065), X(0.43), Y(-0.100)); x.bezierCurveTo(X(0.35), Y(-0.128), X(0.25), Y(-0.120), X(0.165), Y(-0.088)); x.closePath(); }; cav(); x.fillStyle = '#7A2F2C'; x.fill(); x.lineWidth = 9; x.strokeStyle = '#D9E2E4'; x.stroke(); x.restore(); path(0.985, 0.155, 0.715); x.lineWidth = 8; x.strokeStyle = '#6C7A66'; x.stroke(); });
    const bone = K.mat('ceramic', { color: '#F1E8D4' }), vz = s => 0.030 + 0.030 * Math.sin(Math.PI * clamp((s - 0.1) / 0.7, 0, 1)) * 0.6;
    for (let i = 0; i < 27; i++) { const s = 0.175 + i * 0.0195; K.lathe([[0, 0], [0.0105, 0], [0.0070, 0.007], [0.0105, 0.014], [0, 0.014]].map(q => [q[0] * L, q[1] * L]), bone, { at: P(s, -0.004, vz(s) + 0.026), dir: [-1, 0, 0], seg: 18 }); K.rod(P(s + 0.006, -0.006, vz(s) + 0.030), P(s + 0.032, -0.006, Math.min(curve(pr.top, s) * 0.86, vz(s) + 0.080)), 0.0022 * L, bone, { seg: 8 }); if (s > 0.55) K.rod(P(s + 0.006, -0.006, vz(s) + 0.020), P(s + 0.03, -0.006, -curve(pr.bot, s) * 0.7), 0.0022 * L, bone, { seg: 8 }); }
    const blob = (s, y, z, r, sc, m, sd) => { const b = K.blob(r * L, (a, b2, c) => 0.9 + 0.2 * noise3(a * 2 + sd, b2 * 2, c * 2), m, { at: P(s, y, z), seg: 48 }); b.scale.set(sc[0], sc[1], sc[2]); return b; };
    // swim bladder, two silver chambers; kidney along the backbone; brain
    const sb = K.mat('gloss', { color: '#EDF1F2', roughness: 0.12, clearcoat: 1 }); blob(0.312, -0.014, 0.020, 0.032, [1.35, 0.8, 0.95], sb, 1); blob(0.418, -0.014, 0.012, 0.040, [1.65, 0.8, 0.80], sb, 2);
    K.tube([P(0.22, -0.010, 0.058), P(0.35, -0.012, 0.063), P(0.50, -0.010, 0.046)], 0.0075 * L, wet(K, '#5E1420'));
    // liver, stomach, gut in its loops, yolky spleen
    blob(0.305, -0.020, -0.040, 0.042, [1.30, 0.7, 0.92], wet(K, '#8E3A22'), 3); blob(0.388, -0.024, -0.040, 0.030, [1.5, 0.8, 0.8], wet(K, '#D79A7C'), 4); blob(0.435, -0.018, -0.036, 0.017, [1.5, 0.8, 0.9], wet(K, '#6B1622'), 5); blob(0.40, -0.012, -0.080, 0.022, [2.2, 0.7, 0.8], wet(K, '#F2D9A0'), 6);
    const gut = []; for (let i = 0; i <= 60; i++) { const u = i / 60; gut.push(P(0.325 + 0.155 * u + 0.010 * Math.sin(u * 9), -0.032 - 0.010 * Math.sin(u * 22), -0.072 + 0.022 * Math.sin(u * 20) * (1 - 0.6 * u) + 0.006 * u)); } K.tube(gut, 0.0115 * L, wet(K, '#E8B48E'), { steps: 260 });
    // the heart: a dark ventricle and paler bulb, under and behind the gills
    const heart = K.group({ at: P(0.262, -0.018, -0.096) }); const hv = K.blob(0.0165 * L, (a, b, c) => 0.9 + 0.15 * noise3(a * 2, b * 2, c * 2), wet(K, '#B3141E'), { in: heart, seg: 40 }); hv.scale.set(1.15, 0.9, 1); K.cyl(0.0065 * L, 0.022 * L, wet(K, '#F0A79C'), { in: heart, at: [0.011 * L, 0, 0.004 * L], dir: [1, 0, 0.45], r2: 0.0035 * L });
    // four gill arches, each a white bow carrying its comb of red filaments
    const fm = wet(K, '#E0242E', { emissive: '#5A0508', emissiveIntensity: 0.5 }), nf = 26, comb = K.swarm(4 * nf, new T.CapsuleGeometry(1, 8, 4, 8), fm), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), d = new T.Vector3();
    for (let a = 0; a < 4; a++) { const s0 = 0.170 + a * 0.0205, y0 = -0.050 + a * 0.007, A = u => { const th = lerp(-1.25, 1.25, u); return [s0 - 0.024 * Math.cos(th) + 0.014, y0, -0.012 + 0.066 * Math.sin(th)]; }; K.tube([0, 0.25, 0.5, 0.75, 1].map(u => { const p = A(u); return P(p[0], p[1], p[2]); }), 0.0038 * L, bone, { steps: 40 });
      for (let i = 0; i < nf; i++) { const u = (i + 0.5) / nf, p = A(u), th = lerp(-1.0, 1.0, u), ln = 0.026 * (0.55 + 0.45 * Math.sin(u * Math.PI)); d.set(-Math.cos(th), -0.25, 0.42 * Math.sin(th)).normalize(); q.setFromUnitVectors(up, d); const c = P(p[0], p[1], p[2]); comb.at(a * nf + i, c[0] + d.x * ln * 0.5 * L, c[1] + d.y * ln * 0.5 * L, c[2] + d.z * ln * 0.5 * L, [0.0017 * L, ln * 0.1 * L, 0.0017 * L], q); } } comb.done();
    // blood: red cells going round — heart, gills, along the backbone, back through the body
    const loop = new T.CatmullRomCurve3([[0.222, -0.030, -0.080], [0.185, -0.060, -0.055], [0.165, -0.062, -0.005], [0.185, -0.045, 0.045], [0.26, -0.024, 0.048], [0.42, -0.024, 0.052], [0.60, -0.014, 0.036], [0.655, -0.012, 0.005], [0.56, -0.020, -0.020], [0.44, -0.034, -0.060], [0.33, -0.044, -0.080], [0.25, -0.036, -0.092]].map(p => new T.Vector3(...P(p[0], p[1], p[2]))), true), nb = 90, cells = K.swarm(nb, new T.SphereGeometry(0.0034 * L, 10, 8), wet(K, '#FFFFFF')), v = new T.Vector3(), c = new T.Color();
    const g = { P, heart: P(0.262, -0.03, -0.096), gill: P(0.196, -0.06, 0.066), bladder: P(0.42, -0.03, 0.02), liver: P(0.285, -0.04, -0.045), gut: P(0.47, -0.03, -0.05), spine: P(0.62, -0.01, 0.05), eye: P(0.088, -0.05, 0.02), mouth: P(0.0, 0, 0), fish: f };
    g.step = (t, k) => { hv.scale.setScalar(1 + 0.10 * Math.pow(Math.max(0, Math.sin(t * 9)), 3)); for (let i = 0; i < nb; i++) { const u = (i / nb + t * 0.045 * (k || 1)) % 1; loop.getPointAt(u, v); cells.at(i, v.x, v.y, v.z, [1.3, 1.3, 0.8]); c.set('#5A1A5E').lerp(new T.Color('#FF2A2A'), ss(0.12, 0.26, u) * (1 - ss(0.62, 0.78, u))); cells.setColorAt(i, c); } if (cells.instanceColor) cells.instanceColor.needsUpdate = true; cells.done(); }; return g;
  };

  /* part of one gill arch: two rows of filaments with their lamellae. Water runs one way between
     the lamellae and blood the other way inside them. .step(t, speed) */
  A3.gillArch = K => {
    const T = K.T, bone = K.mat('ceramic', { color: '#EFE3CB', roughness: 0.5 }), R = 0.62, n = 15, arch = a => [Math.sin(a) * R, 0, Math.cos(a) * R - R], a0 = -0.42, a1 = 0.42;
    K.tube([-1.15, -0.6, 0, 0.6, 1.15].map(u => arch(u * 0.44)), 0.030, wet(K, '#E9C2AE'), { steps: 60, seg: 24 }); K.tube([-1.17, -0.6, 0, 0.6, 1.17].map(u => arch(u * 0.44)), 0.013, bone, { steps: 60 });
    K.tube([-1.16, -0.6, 0, 0.6, 1.16].map(u => { const p = arch(u * 0.44); return [p[0], -0.017, p[2] - 0.012]; }), 0.0095, wet(K, '#5B2A6E'), { steps: 60 }); K.tube([-1.16, -0.6, 0, 0.6, 1.16].map(u => { const p = arch(u * 0.44); return [p[0], 0.017, p[2] - 0.012]; }), 0.0095, wet(K, '#D21F2A'), { steps: 60 });
    // rakers on the inner side: short teeth that keep food out of the gill
    for (let i = 0; i < 22; i++) { const p = arch(lerp(a0, a1, i / 21)), q = arch(lerp(a0, a1, i / 21)); K.rod([p[0], 0, p[2] + 0.024], [q[0] * 1.04, 0, q[2] + 0.055], 0.0042, bone, { r2: 0.0012, seg: 10 }); }
    const LN = 0.30, fm = wet(K, '#D9343C', { emissive: '#4A0508', emissiveIntensity: 0.35 }), bl = Build(T);
    // a filament: a tapering flat blade
    bl.grid(20, 24, (u, v) => { const a = u * TAU, w = 0.0135 * (1 - 0.55 * v * v) * Math.sqrt(Math.min(1, (1 - v) * 14)); return [Math.cos(a) * w * 0.42, Math.sin(a) * w * 1.7, -v * LN]; }, (u, v) => mix('#C9303A', '#F0777A', v));
    const FI = [], lam = 26, lg = (() => { const b = Build(T); b.grid(14, 5, (u, v) => { const a = u * Math.PI, r = 0.0195 * v; return [Math.sin(a) * r * 1.05, Math.cos(a) * r * 1.15, 0]; }, '#FFFFFF'); return b.geo(); })();
    const fs = K.swarm(n * 2, bl.geo(), fm), ls = K.swarm(n * 2 * lam * 2, lg, wet(K, '#FF6E6E', { side: T.DoubleSide, transparent: false, roughness: 0.25, emissive: '#7A1216', emissiveIntensity: 0.35 })), q = new T.Quaternion(), q2 = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(); let m = 0;
    for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (n - 1)), p = arch(a), tl = (row ? 1 : -1) * 0.20; q.setFromEuler(e.set(-tl, a * 0.75, 0)); const o = [p[0], (row ? 0.022 : -0.022), p[2] - 0.016]; fs.at(row * n + i, o[0], o[1], o[2], 1, q); FI.push([o, q.clone(), row]);
      for (let j = 0; j < lam; j++) for (const sd of [1, -1]) { const z = -0.022 - j / lam * (LN - 0.045); v.set(sd * 0.0045, 0, z).applyQuaternion(q); q2.copy(q); if (sd < 0) q2.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.PI)); ls.at(m++, o[0] + v.x, o[1] + v.y, o[2] + v.z, 0.7 + 0.35 * Math.sin((j + 2) / lam * Math.PI), q2); } } ls.done(m); fs.done();
    // water: pale blue beads that pass between the lamellae from front to back; blood: discs that run down one edge of a filament and up the other
    const nw = 260, wt = K.swarm(nw, 0.0052, 'liquid', { m: { color: '#8FE0FF', opacity: 0.75, emissive: '#2A9CD8', emissiveIntensity: 0.9 }, seg: 12, order: 5 }), nr = 420, rb = K.swarm(nr, new T.SphereGeometry(0.0046, 10, 8), wet(K, '#FFFFFF')), c0 = new T.Color('#6A2A86'), c1 = new T.Color('#FF1E26'), c = new T.Color(), r = rng(5), WP = [...Array(nw)].map(() => [r(), r(), r()]), wc0 = new T.Color('#9FF0FF'), wc1 = new T.Color('#4A7FB8');
    return { arch, tip: (() => { const f = FI[n + 9]; v.set(0, 0, -LN).applyQuaternion(f[1]); return [f[0][0] + v.x, f[0][1] + v.y, f[0][2] + v.z]; })(), mid: (() => { const f = FI[4]; v.set(0.01, -0.02, -LN * 0.45).applyQuaternion(f[1]); return [f[0][0] + v.x, f[0][1] + v.y, f[0][2] + v.z]; })(),
      step(t, k) { k = k || 1; for (let i = 0; i < nw; i++) { const w = WP[i], u = (w[2] + t * 0.13 * k) % 1, a = lerp(a0, a1, (Math.floor(w[0] * (n - 1)) + 0.5) / (n - 1)), p = arch(a), z = p[2] - 0.05 - w[1] * 0.23, sp = 0.03 + w[1] * 0.045; wt.at(i, p[0] + a * w[1] * 0.17, -0.20 + u * 0.40, z, 1.15 - 0.3 * Math.abs(u - 0.5) + (sp - sp)); c.copy(wc0).lerp(wc1, ss(0.3, 0.7, u)); wt.setColorAt(i, c); } if (wt.instanceColor) wt.instanceColor.needsUpdate = true; wt.done();
        for (let i = 0; i < nr; i++) { const f = FI[i % FI.length], u = (i / nr * 7.3 + t * 0.10 * k) % 1, dn = u < 0.5, z = -0.01 - (dn ? u * 2 : (1 - u) * 2) * (LN - 0.02), sy = f[2] ? -1 : 1; v.set(0.0068 * (i % 3 - 1), sy * (dn ? 0.019 : -0.019), z).applyQuaternion(f[1]); rb.at(i, f[0][0] + v.x, f[0][1] + v.y, f[0][2] + v.z, [1, 1, 0.5]); c.copy(c0).lerp(c1, ss(0.30, 0.70, u)); rb.setColorAt(i, c); } if (rb.instanceColor) rb.instanceColor.needsUpdate = true; rb.done(); } };
  };

  /* one muscle fibre, stepped open: the outer membrane, bundles of striped myofibrils, mitochondria
     packed between them, nuclei at the edge, and the capillary that supplies it. .step(t, speed) */
  A3.muscleCell = K => {
    const T = K.T, LX = 0.62, R = 0.135, r = rng(12), sg = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 32; const x = c.getContext('2d'); x.fillStyle = '#F2B7AC'; x.fillRect(0, 0, 256, 32); for (let i = 0; i < 4; i++) { const u = i * 64; x.fillStyle = '#A83F44'; x.fillRect(u + 17, 0, 30, 32); x.fillStyle = '#C5666A'; x.fillRect(u + 28, 0, 8, 32); x.fillStyle = '#6A2730'; x.fillRect(u - 1.5, 0, 3, 32); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; K.sc.trash.push(t); return t; })();
    const rf = 0.0185, F = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const y = (i + (j & 1) * 0.5) * rf * 2.42, z = j * rf * 2.1; if (Math.hypot(y, z) < R - rf * 1.15) F.push([y, z]); }
    F.forEach(([y, z], i) => { const out = 0.03 + 0.13 * (0.5 - 0.5 * z / R) * (0.6 + 0.6 * r()) + (y < 0 ? 0.05 : 0), x0 = -LX / 2 + 0.005, x1 = LX / 2 - 0.16 + out, g = new T.CylinderGeometry(rf, rf, x1 - x0, 24, 1).rotateZ(Math.PI / 2).translate((x0 + x1) / 2, y, z), uv = g.attributes.uv, ln = x1 - x0; for (let k = 0; k < 25 * 2; k++) uv.setXY(k, uv.getY(k) * ln / 0.22, uv.getX(k)); K.mesh(g, 'tissue', { m: { color: '#FFFFFF', map: sg, roughness: 0.42, clearcoat: 0.35 } }); void i; });
    // the membrane, cut back so the inside shows: a translucent sleeve with a rolled edge
    const sl = Build(T); sl.grid(60, 40, (u, v) => { const a = u * TAU, back = 0.20 * Math.pow(0.5 + 0.5 * Math.cos(a + 1.05), 1.6), x = lerp(-LX / 2, LX / 2 - 0.20 - back * 1.5, v); return [x, Math.cos(a) * (R + 0.006), Math.sin(a) * (R + 0.006)]; }, '#FFFFFF'); K.mesh(sl.geo(), wet(K, '#D98C86', { side: T.DoubleSide, transparent: true, opacity: 0.58, depthWrite: false }), { order: 2, cast: false });
    const rim = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, back = 0.20 * Math.pow(0.5 + 0.5 * Math.cos(a + 1.05), 1.6); rim.push([LX / 2 - 0.20 - back * 1.5, Math.cos(a) * (R + 0.006), Math.sin(a) * (R + 0.006)]); } void rim;
    const mt = K.mat('tissue', { color: '#F08A2C', roughness: 0.35, emissive: '#7A2E05', emissiveIntensity: 0.35 }), nm = 420, ms = K.swarm(nm, new T.CapsuleGeometry(0.0066, 0.022, 5, 10).rotateZ(Math.PI / 2), mt), M = []; for (let i = 0; i < nm; i++) { let f = F[Math.floor(r() * F.length)], a = r() * TAU, y = f[0] + Math.cos(a) * rf * 1.22, z = f[1] + Math.sin(a) * rf * 1.22; if (Math.hypot(y, z) > R - 0.006) { y *= 0.92; z *= 0.92; } const p = [-LX / 2 + 0.02 + r() * (LX - 0.20), y, z]; M.push(p); ms.at(i, p[0], p[1], p[2], 0.85 + r() * 0.4); } ms.done();
    [[-0.22, 2.6], [-0.17, 4.25], [-0.12, 1.2], [-0.24, 3.55]].forEach(([x, a]) => { const b = K.blob(0.030, () => 1, wet(K, '#6A55B4', { roughness: 0.4 }), { at: [x, Math.cos(a) * (R - 0.004), Math.sin(a) * (R - 0.004)], seg: 32 }); b.scale.set(1.5, 0.62, 0.62); });
    // the capillary, one red cell wide, lies along the fibre
    const cy = -R - 0.050, cz = 0.150, cp = [[-LX / 2 - 0.06, cy - 0.02, cz + 0.03], [-0.15, cy, cz], [0.08, cy, cz - 0.01], [LX / 2 - 0.02, cy - 0.03, cz + 0.045]], cc = new T.CatmullRomCurve3(cp.map(p => new T.Vector3(...p))); K.tube(cp, 0.034, 'tissue', { order: 4, cast: false, steps: 80, seg: 28, m: { color: '#FF9C94', transparent: true, opacity: 0.30, depthWrite: false, side: T.DoubleSide } });
    const rg = new T.LatheGeometry([[0, 0.004], [0.010, 0.0055], [0.020, 0.0092], [0.0255, 0.0055], [0.0262, 0], [0.0255, -0.0055], [0.020, -0.0092], [0.010, -0.0055], [0, -0.004]].map(p => new T.Vector2(p[0], p[1])), 28).rotateZ(Math.PI / 2 + 0.30), nc = 11, rc = K.swarm(nc, rg, wet(K, '#FFFFFF')), v = new T.Vector3(), c = new T.Color(), a0 = new T.Color('#F2141E'), a1 = new T.Color('#7E2350');
    const no = 90, ox = K.swarm(no, 0.0040, 'glow', { m: { color: '#46E6FF' }, seg: 12, cast: false }), co = K.swarm(no, 0.0040, 'glow', { m: { color: '#FFA23A' }, seg: 12, cast: false }), O = [...Array(no)].map(() => { let m = M[Math.floor(r() * nm)]; for (let k = 0; k < 8 && m[1] > -0.01; k++) m = M[Math.floor(r() * nm)]; return [m, r(), (r() - 0.5) * 0.02]; });
    return { mito: M.reduce((a, b) => (b[0] > 0.02 && b[1] < -0.05 && b[2] > a[2] ? b : a), M[0]), M, cap: [0.2, cy - 0.02, cz + 0.02], nucleus: [-0.17, Math.cos(4.25) * (R + 0.012), Math.sin(4.25) * (R + 0.012)], fib: [LX / 2 - 0.05, 0, 0.0],
      step(t, k) { k = k || 1; for (let i = 0; i < nc; i++) { const u = (i / nc + t * 0.05 * k) % 1; cc.getPointAt(u, v); rc.at(i, v.x, v.y, v.z, Math.min(1, 12 * Math.min(u, 1 - u))); rc.setColorAt(i, c.copy(a0).lerp(a1, u)); } if (rc.instanceColor) rc.instanceColor.needsUpdate = true; rc.done();
        O.forEach(([m, ph, j], i) => { const u = (ph + t * 0.16 * k) % 1, w = (ph + 0.5 + t * 0.16 * k) % 1, g = q => { cc.getPointAt(clamp((m[0] + 0.37) / 0.70, 0.05, 0.95), v); return [lerp(v.x + j, m[0], q), lerp(v.y + 0.02, m[1], q), lerp(v.z, m[2], q)]; }, p = g(u), e = g(1 - w); ox.at(i, p[0], p[1], p[2], Math.min(1, 7 * (1 - u), 7 * u)); co.at(i, e[0] + 0.012, e[1], e[2], Math.min(1, 7 * (1 - w), 7 * w)); }); ox.done(); co.done(); } };
  };

  /* one mitochondrion, cut along its length: outer membrane, folded inner membrane (cristae) with
     its ATP synthase knobs, matrix with a loop of DNA. .step(t, speed) */
  A3.mitochondrion = K => {
    const T = K.T, A = 0.27, B = 0.125, far = [[0, 1, 0, 0]], out = K.blob(1, () => 1, wet(K, '#E88A4A', { side: T.DoubleSide, roughness: 0.42 }), { seg: 96 }); out.scale.set(A, B, B);
    const inn = K.blob(1, () => 1, wet(K, '#C24A34', { side: T.DoubleSide, roughness: 0.4 }), { seg: 96 }); inn.scale.set(A - 0.016, B - 0.016, B - 0.016); [out, inn].forEach(m => windowCut(K, m, far));
    // the cut edges of the two membranes, as rounded lips
    [[A, B, '#F7BE8A', 0.0046], [A - 0.016, B - 0.016, '#F08A6A', 0.0042]].forEach(([a, b, c, r]) => { const p = []; for (let i = 0; i < 80; i++) { const t = i / 80 * TAU; p.push([Math.cos(t) * a, 0, Math.sin(t) * b]); } K.tube(p, r, wet(K, c), { closed: true, steps: 320 }); });
    // cristae: flat folds that reach in from alternate sides; each is cut open to show that it is a double membrane
    const n = 13, kn = K.swarm(900, 0.0030, 'gloss', { m: { color: '#FFD75A' }, seg: 10 }); let m = 0; const X = [];
    for (let i = 0; i < n; i++) { if (i === 6) { X.push([0.02, 1, 0.1]); continue; } const x = lerp(-A * 0.80, A * 0.80, i / (n - 1)), hb = (B - 0.018) * Math.sqrt(1 - Math.pow(x / (A - 0.012), 2)), s = i & 1 ? 1 : -1, len = hb * (1.45 + 0.2 * Math.sin(i * 2.1)), w = 0.0078; X.push([x, s, hb]);
      const g = Build(T), z0 = s * hb * 1.0, ye = z => Math.sqrt(Math.max(0, hb * hb - z * z)) * 0.96, bend = z => Math.sin((z / hb) * 1.6 + i) * 0.007;
      // the fold as a flattened sock: profile round its thickness, swept back in y
      g.grid(36, 16, (u, v) => { const L1 = len, per = u * 2, side = per < 1 ? 1 : -1, q = per < 1 ? per : 2 - per, tip = 1 - Math.pow(1 - Math.min(1, (1 - q) * 12), 2), z = z0 - s * L1 * q; return [x + bend(z) + side * w * Math.sqrt(Math.max(0, tip)), v * ye(z), z]; }, (u, v) => mix('#E0604A', '#B53C30', v));
      K.mesh(g.geo(), wet(K, '#FFFFFF', { vertexColors: true, side: T.DoubleSide })); const lip = []; for (let k = 0; k <= 40; k++) { const u = k / 40, per = u * 2, side = per < 1 ? 1 : -1, q = per < 1 ? per : 2 - per, tip = 1 - Math.pow(1 - Math.min(1, (1 - q) * 12), 2), z = z0 - s * len * q; lip.push([x + bend(z) + side * w * Math.sqrt(Math.max(0, tip)), 0, z]); } K.tube(lip, 0.0029, wet(K, '#F6A489'), { steps: 120, seg: 10 });
      for (let k = 0; k < 10; k++) for (const d of [1, -1]) for (const yy of [0.006, 0.03, 0.055]) { const z = z0 - s * len * (0.10 + 0.085 * k); if (yy > ye(z) || m >= 900) continue; kn.at(m++, x + bend(z) + d * (w + 0.0052), yy, z, 1); } } kn.done(m);
    const dna = []; for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; dna.push([0.0 + Math.cos(a) * (0.013 + 0.003 * Math.sin(a * 6)), -0.004 + 0.006 * Math.sin(a * 5), Math.sin(a) * (0.046 + 0.005 * Math.cos(a * 7))]); } K.tube(dna, 0.0026, 'gloss', { closed: true, steps: 300, seg: 6, m: { color: '#5AA0FF' } });
    const no = 60, o2 = K.swarm(no * 2, 0.0050, 'glow', { m: { color: '#46E6FF' }, seg: 14, cast: false }), cg = K.swarm(no * 3, 0.0044, 'glow', { m: { color: '#FFFFFF' }, seg: 14, cast: false }), r = rng(31), R0 = [...Array(no)].map(() => [r(), Math.floor(r() * n), r(), r(), r()]);
    for (let i = 0; i < no; i++) [['#FF8A2A', 0], ['#C8CDD6', 1], ['#FF8A2A', 2]].forEach(([c, k]) => cg.tint(i * 3 + k, c));
    return { X, A, B, crista: [X[5][0], 0, B * 0.62], outer: [-A * 0.72, 0, B * 0.70], knob: [X[8][0] + 0.013, 0, 0.02], dna: [0.0, -0.01, 0.046],
      step(t, k) { k = k || 1; R0.forEach((q, i) => { const u = (q[0] + t * 0.07 * k) % 1, x = X[q[1]], tx = x[0] + 0.014, tz = (q[2] - 0.5) * 0.12, sx = -0.40 + q[3] * 0.10, sz = 0.10 - q[4] * 0.28, w = (u + 0.5) % 1, f = Math.min(1, 9 * u, 9 * (1 - u)), h = Math.min(1, 9 * w, 9 * (1 - w)), px = lerp(sx, tx, u), py = lerp(-0.10, -0.012, u) + 0.02 * Math.sin(u * 9 + i), pz = lerp(sz, tz, u), a = i + t * 1.3; [-1, 1].forEach((d, j) => o2.at(i * 2 + j, px + d * 0.0040 * Math.cos(a), py, pz + d * 0.0040 * Math.sin(a), f)); const ex = lerp(tx, 0.42 - q[3] * 0.08, w), ey = lerp(-0.012, -0.10, w), ez = lerp(tz, sz * 0.8, w); [-1, 0, 1].forEach(d => cg.at(i * 3 + d + 1, ex + d * 0.0072 * Math.cos(a), ey, ez + d * 0.0072 * Math.sin(a), h * (d ? 1 : 0.9))); }); o2.done(); cg.done(); } };
  };
})();

/* ============================================================
   A3 · lab 2 (The Draining Tank): the column, its jet, the board, the town
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, GR = 9.81;

  /* a tube whose path and thickness change every frame: .set([[x,y,z]…], [r…]) */
  A3.stream = (K, n, seg, m, o) => {
    const T = K.T, g = new T.BufferGeometry(), P = new Float32Array(n * (seg + 1) * 3), N = new Float32Array(P.length), I = []; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j; I.push(a, a + seg + 1, a + 1, a + 1, a + seg + 1, a + seg + 2); }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setIndex(I); const s = K.mesh(g, m, o); s.frustumCulled = false;
    s.set = (pts, rad) => { const d = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0); for (let i = 0; i < n; i++) { const q = i / (n - 1) * (pts.length - 1), k = Math.min(pts.length - 2, Math.floor(q)), f = q - k, a = pts[k], b = pts[k + 1], c = [0, 1, 2].map(w => lerp(a[w], b[w], f)), r = lerp(rad[k], rad[k + 1], f); d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); u.crossVectors(up, d); if (u.lengthSq() < 1e-6) u.set(1, 0, 0); u.normalize(); v.crossVectors(d, u);
      for (let j = 0; j <= seg; j++) { const t = j / seg * TAU, x = Math.cos(t), y = Math.sin(t), w = (i * (seg + 1) + j) * 3; for (const [e, z] of [['x', 0], ['y', 1], ['z', 2]]) { const nn = u[e] * x + v[e] * y; N[w + z] = nn; P[w + z] = c[z] + nn * r; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; return s; };
    return s;
  };

  /* the draining column: 10 cm bore, 60 cm tall, on a 13 cm platform, a sharp-edged brass hole 1 cm
     up, a leak at 30 cm, a printed scale, an ultrasonic level sensor, a trough for the jet. Built at
     full size inside a group; a 1:s copy is the same thing with the group scaled by 1/s.
     o: { at, s, d (hole, mm, full size), tap, sensor, collar } */
  A3.drainColumn = (K, o) => {
    const T = K.T, s = o.s || 1, g = K.group({ at: o.at }); g.scale.setScalar(1 / s); const PL = 0.13, R = 0.05, H = 0.60, I = { in: g }, Z = h => PL + h, A = (m, p) => Object.assign({ in: g, at: p }, m);
    // platform: a slotted aluminium plate on four levelling feet
    K.box([0.19, 0.17, 0.012], 'aluminium', A({ bevel: 0.002 }, [0, 0, PL - 0.014])); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { K.cyl(0.0075, PL - 0.026, 'chrome', A({}, [a * 0.082, b * 0.072, 0.008])); K.cyl(0.013, 0.008, 'rubber', A({}, [a * 0.082, b * 0.072, 0])); K.cyl(0.011, 0.006, 'brass', A({}, [a * 0.082, b * 0.072, PL - 0.008])); });
    K.lathe([[0, -0.008], [0.064, -0.008], [0.064, 0.000], [0.0555, 0.0045], [0, 0.0005]], 'plastic', A({ m: { color: '#2E3A48' } }, [0, 0, PL]));
    // the wall, its polished rim and the steel tie rods
    K.lathe([[R, 0], [R + 0.004, 0], [R + 0.004, H + 0.012], [R, H + 0.012], [R, 0]], 'glass', A({ order: 5, seg: 96, m: { opacity: 0.09, color: '#D5EBF2' } }, [0, 0, PL])); K.lathe([[R - 0.0005, 0], [R + 0.0075, 0], [R + 0.0075, 0.010], [R - 0.0005, 0.010], [R - 0.0005, 0]], 'aluminium', A({}, [0, 0, PL + H + 0.004])); [2.2, 4.1, 0.95].forEach(a => K.cyl(0.0026, H + 0.02, 'chrome', A({}, [Math.cos(a) * 0.0605, Math.sin(a) * 0.0605, PL - 0.002])));
    // the scale, printed on a white strip behind the front-left wall, in centimetres of the full-size column
    const sc = K.screen(0.034, H, A({ rot: [Math.PI / 2, -0.62, 0], px: 180, lit: false }, [-0.040, -0.0415, PL + H / 2])); sc.paint('cm', (x, w, h) => { x.fillStyle = '#FBFAF4'; x.fillRect(0, 0, w, h); x.fillStyle = '#16212E'; x.textBaseline = 'middle'; x.textAlign = 'right'; for (let i = 0; i <= 60; i++) { const y = h - i / 60 * h, b = i % 10 === 0, m = i % 5 === 0; x.fillRect(0, y - (b ? 3 : 1.5), b ? 74 : m ? 52 : 32, b ? 6 : 3); if (b && i > 0 && i < 60) { x.font = '700 60px "IBM Plex Sans",sans-serif'; x.fillText(String(i), w - 8, y); } } });
    const wat = K.lathe([[0, 0], [R - 0.0006, 0], [R - 0.0006, 1], [0, 1]], 'liquid', A({ order: 3, seg: 80, m: { color: '#3FA3DC', opacity: 0.46, side: T.FrontSide } }, [0, 0, PL + 0.0008])), men = K.lathe([[R - 0.010, 0], [R - 0.003, 0.0006], [R - 0.0006, 0.0034], [R - 0.0006, -0.001]], 'liquid', A({ order: 4, m: { color: '#DDF5FF', opacity: 0.7, side: T.DoubleSide } }, [0, 0, PL])), top = K.mesh(new T.CircleGeometry(R - 0.001, 64), 'liquid', A({ order: 4, m: { color: '#A9DDF6', opacity: 0.5, side: T.DoubleSide } }, [0, 0, PL]));
    // the hole: a brass plate with a true sharp-edged opening of the chosen diameter; and the leak
    const d = (o.d || 6) / 1000, zo = 0.01, pl = (z, dd, r) => { K.lathe([[dd / 2, 0], [r, 0], [r, 0.0045], [dd / 2 + 0.003, 0.0045], [dd / 2, 0.0008], [dd / 2, 0]], 'brass', A({ dir: [1, 0, 0], seg: 48 }, [R + 0.0005, 0, z])); [0.8, 2.4, 3.9, 5.5].forEach(a => K.sphere(0.0011, 'chrome', A({ seg: 10 }, [R + 0.0052, Math.cos(a) * r * 0.8, z + Math.sin(a) * r * 0.8]))); }; pl(PL + zo + 0.0045, d, 0.0135); pl(PL + 0.30, 0.002, 0.0085);
    const bung = K.group({ in: g, at: [R + 0.005, 0, PL + zo] }); K.lathe([[0, 0], [d / 2 + 0.001, 0], [d / 2 + 0.0045, 0.014], [d / 2 + 0.0045, 0.018], [0, 0.018]], 'rubber', { in: bung, dir: [1, 0, 0], m: { color: '#B4322C' } }); const tape = K.group({ in: g, at: [R + 0.0052, 0, PL + 0.30] }); K.box([0.0012, 0.024, 0.014], 'gloss', { in: tape, m: { color: '#D23A32' } });
    // the ultrasonic sensor looks straight down from a bracket on the rim
    let ledS = null, ping = null; if (o.sensor !== false) { K.tube([[-0.055, 0.02, H], [-0.075, 0.03, H + 0.05], [-0.03, 0.012, H + 0.075], [0, 0, H + 0.075]].map(q => [q[0], q[1], q[2] + PL]), 0.0042, 'chrome', I); const b = K.group({ in: g, at: [0, 0, PL + H + 0.072] }); K.box([0.052, 0.032, 0.018], 'plastic', { in: b, m: { color: '#1C5FA8' } }); [-0.013, 0.013].forEach(x => { K.cyl(0.0088, 0.012, 'aluminium', { in: b, at: [x, 0, -0.020] }); K.cyl(0.0072, 0.001, 'castIron', { in: b, at: [x, 0, -0.0208] }); }); ledS = K.sphere(0.002, 'glow', { in: b, at: [0.018, -0.0165, 0.003], m: { color: '#5CFF8A' } }); ping = [0, 1, 2].map(() => K.mesh(new T.TorusGeometry(1, 0.012, 8, 40), 'glow', { in: g, m: { color: '#7FE7FF', transparent: true, opacity: 0.4, depthWrite: false }, cast: false, order: 6 })); }
    // the filler tap: a chrome swan neck with a lever valve, over the back of the rim
    let lever = null, fall = null; if (o.tap) { K.tube([[-0.13, 0.05, 0.004], [-0.13, 0.05, 0.40], [-0.13, 0.05, H + PL - 0.05], [-0.13, 0.048, H + PL + 0.045], [-0.095, 0.036, H + PL + 0.085], [-0.045, 0.018, H + PL + 0.080], [-0.026, 0.010, H + PL + 0.045], [-0.025, 0.010, H + PL + 0.022]], 0.0072, 'chrome', Object.assign({ steps: 200 }, I)); K.cyl(0.022, 0.008, 'chrome', A({}, [-0.13, 0.05, 0])); K.box([0.030, 0.026, 0.040], 'brass', A({}, [-0.13, 0.05, 0.50])); K.lathe([[0, 0], [0.0165, 0], [0.0165, 0.10], [0, 0.10]], 'glass', A({ order: 5 }, [-0.13, 0.05, 0.34])); lever = K.group({ in: g, at: [-0.13, 0.030, 0.50] }); K.box([0.075, 0.006, 0.013], 'gloss', { in: lever, at: [-0.028, -0.004, 0], m: { color: '#D8372F' }, bevel: 0.003 }); K.cyl(0.0075, 0.010, 'chrome', { in: lever, dir: [0, -1, 0] }); fall = A3.stream(K, 12, 12, 'liquid', Object.assign({ order: 4, m: { color: '#BFE9FA', opacity: 0.55, side: T.FrontSide } }, I)); }
    // a clear lid for the top: it stops evaporation
    const lid = K.group({ in: g, at: [0, 0, PL + H + 0.0165] }); K.cyl(R + 0.007, 0.004, 'glass', { in: lid, m: { opacity: 0.35, color: '#CFE4EE' } }); K.cyl(0.007, 0.010, 'gloss', { in: lid, at: [0.034, -0.02, 0.004], m: { color: '#2F6FED' } }); lid.visible = false;
    // the start-level collar: a red clip that slides on the wall
    const col = K.group({ in: g }); if (o.collar) { K.mesh(new T.TorusGeometry(R + 0.0065, 0.0019, 10, 72), 'gloss', { in: col, m: { color: '#E03A2E' } }); K.box([0.022, 0.010, 0.010], 'gloss', { in: col, at: [-0.050, -0.038, 0], m: { color: '#E03A2E' } }); }
    const half = K.group({ in: g }); K.mesh(new T.TorusGeometry(R + 0.0056, 0.0013, 8, 72), 'glow', { in: half, m: { color: '#FF5A4A' } }); half.visible = false; const ghost = K.group({ in: g }); K.mesh(new T.TorusGeometry(R + 0.0078, 0.0024, 10, 72), 'glow', { in: ghost, m: { color: '#39E4FF' } }); K.mesh(new T.CircleGeometry(R + 0.004, 48), 'glow', { in: ghost, m: { color: '#39E4FF', transparent: true, opacity: 0.16, side: T.DoubleSide, depthWrite: false }, order: 6, cast: false }); ghost.visible = false;
    // the trough: folded steel, open at the top, that catches the jet
    const tx0 = 0.10, tx1 = 0.86, tw = 0.24, th = 0.055, tr = [['x', tw / 2], ['x', -tw / 2]]; tr.forEach(([, y]) => K.box([tx1 - tx0, 0.002, th], 'steel', A({ bevel: 0 }, [(tx0 + tx1) / 2, y, th / 2]))); [tx0, tx1].forEach(x => K.box([0.002, tw, th], 'steel', A({ bevel: 0 }, [x, 0, th / 2]))); K.box([tx1 - tx0, tw, 0.002], 'steel', A({ bevel: 0 }, [(tx0 + tx1) / 2, 0, 0.001])); K.tube([[tx0, -tw / 2, th], [tx1, -tw / 2, th], [tx1, tw / 2, th], [tx0, tw / 2, th]], 0.003, 'chrome', Object.assign({ closed: true, tension: 0.02, steps: 200 }, I)); const tws = K.water((tx1 - tx0) * 0.996, tw * 0.985, A({ ripple: 0.0011, m: { opacity: 0.55, color: '#4FAEDC' } }, [(tx0 + tx1) / 2, 0, 0.01]));
    const jet = A3.stream(K, 40, 14, 'liquid', Object.assign({ order: 4, m: { color: '#EAF9FF', opacity: 0.92, emissive: '#8FD4F4', emissiveIntensity: 0.35, side: T.FrontSide, userData: { rim: 0.5 } } }, I)), leak = A3.stream(K, 28, 8, 'liquid', Object.assign({ order: 4, m: { color: '#EAF9FF', opacity: 0.92, emissive: '#8FD4F4', emissiveIntensity: 0.35, side: T.FrontSide, userData: { rim: 0.5 } } }, I)), nd = 46, dr = K.swarm(nd, 0.0024, 'liquid', Object.assign({ seg: 10, order: 4, m: { color: '#DDF4FF', opacity: 0.75 } }, I)), H1 = i => { const v = Math.sin(i * 127.1) * 43758.5; return v - Math.floor(v); };
    /* a jet leaving at speed v (full-size-equivalent) from height z above the bench, ending at zEnd */
    const arc = (st, v, z, zEnd, Q, dd, breakUp) => { if (!(v > 0.02) || !(Q > 0)) { st.visible = false; return null; } st.visible = true; const tf = Math.sqrt(2 * (z - zEnd) / GR), P = [], r = [], rj = Math.sqrt(Q / (Math.PI * v)); for (let i = 0; i < 22; i++) { const u = i / 21, t = u * tf, sp = Math.hypot(v, GR * t); P.push([R + 0.0008 + v * t, 0, z - GR * t * t / 2]); r.push(i === 0 ? dd / 2 * 0.98 : rj * Math.sqrt(v / sp) * (1 + (breakUp ? 0.12 : 0.05) * Math.sin(i * 2.3 + (st.ph || 0)))); } st.set(P, r); return [R + v * tf, tf]; };
    g.PL = PL; g.s = s; g.lid = lid; g.lever = lever; g.tie = K; g.world = p => [o.at[0] + p[0] / s, o.at[1] + p[1] / s, o.at[2] + p[2] / s]; g.holeAt = g.world([R + 0.02, -0.004, PL + zo]); g.leakAt = g.world([R + 0.01, -0.004, PL + 0.30]);
    /* st: { h (m, own size), q (the model's flows), caught (m³), open: {drain, leak}, qin, t, h0, ghost, half, lid } */
    g.show = st => {
      const h = Math.max(0.0005, st.h * s), t = st.t, sq = Math.sqrt(s); wat.scale.z = h; const wob = (st.qin > 0 ? 0.0010 * Math.sin(t * 17) : 0); men.position.z = PL + h + wob; top.position.z = PL + h + 0.0004 + wob; bung.visible = !st.open.drain; tape.visible = !st.open.leak; jet.ph = -t * 40; leak.ph = -t * 44;
      const zt = 0.004 + clamp(st.caught * s * s * s / ((tx1 - tx0) * tw), 0, 0.045); tws.position.z = zt; const a = arc(jet, st.open.drain ? st.q.dr.v * sq : 0, PL + zo, zt, st.q.dr.Q * s * s * sq, d), b = arc(leak, st.open.leak ? st.q.lk.v * sq : 0, PL + 0.30, zt, st.q.lk.Q * s * s * sq, 0.002, true); tws.step(a ? t * 5 : t * 0.4);
      const m0 = a ? Math.round(clamp(st.q.dr.v * sq * 9, 4, 30)) : 0, m1 = b ? 10 : 0; for (let i = 0; i < m0 + m1; i++) { const q = i < m0 ? a : b, u = (H1(i) + t * (2.2 + H1(i + 7))) % 1, an = H1(i + 20) * TAU, sp = 0.012 + 0.028 * H1(i + 40), hh = 0.05 * H1(i + 60); dr.at(i, Math.min(tx1 - 0.01, q[0] + Math.cos(an) * sp * u), Math.sin(an) * sp * u, zt + 4 * hh * u * (1 - u), 0.5 + 0.8 * H1(i + 80)); } if (!a && st.dripping) { const u = (t * 1.3) % 1; dr.at(0, R + 0.012, 0, PL + zo - 0.004 - u * u * 0.12, 1.1); dr.done(1); } else dr.done(m0 + m1);
      if (lever) { lever.rotation.y = -clamp(st.qin / 5e-5, 0, 1) * 1.35; const r = Math.sqrt(st.qin / (Math.PI * 1.1)); fall.visible = st.qin > 1e-7; if (fall.visible) { const z0 = PL + H + 0.022, z1 = PL + h; const P = [], q = []; for (let i = 0; i < 8; i++) { const u = i / 7; P.push([-0.025, 0.010, lerp(z0, z1, u)]); q.push(r * 1.0 / Math.sqrt(1 + u * (z0 - z1) * 9) * (1 + 0.06 * Math.sin(i * 3 - t * 30))); } fall.set(P, q); } }
      if (ping) { ledS.material.color.set((t * 2 % 1) < 0.5 ? '#5CFF8A' : '#12401F'); ping.forEach((p, i) => { const u = (t * 1.1 + i / 3) % 1, down = u < 0.5, z0 = PL + H + 0.045, z = down ? lerp(z0, PL + h, u * 2) : lerp(PL + h, z0, u * 2 - 1); p.position.set(0, 0, z); p.scale.setScalar(0.010 + 0.016 * Math.sin(u * Math.PI)); p.material.opacity = st.ping === false ? 0 : 0.40; }); }
      col.position.z = PL + (st.h0 || 0) * s; col.visible = !!o.collar; half.visible = st.half != null; if (half.visible) half.position.z = PL + st.half * s; ghost.visible = st.ghost != null; if (ghost.visible) ghost.position.z = PL + Math.max(0, st.ghost) * s; lid.visible = !!st.lid;
      return { jet: a, leak: b };
    };
    K.keep(K.group({ in: g, at: [0, 0, PL + H / 2] }), 0.10, 0.02, H); return g;
  };

  /* a white board (or a monitor) that stands on the bench: .paint(key, fn) */
  A3.board = (K, w, h, o) => { const g = K.group(o), b = K.group({ in: g, at: [0, 0, (o.z || 0) + h / 2], rot: [o.tilt || -0.10, 0, 0] }), mon = !!o.monitor; K.box([w + 0.024, 0.014, h + 0.024], mon ? 'plastic' : 'aluminium', { in: b, at: [0, 0.008, 0], m: mon ? { color: '#1A1E25' } : undefined, bevel: 0.004 }); const s = K.screen(w, h, { in: b, at: [0, 0.0002, 0], rot: [Math.PI / 2, 0, 0], px: o.px || 1400, lit: mon }); s.material.toneMapped = false; if (!mon) { K.box([w * 0.5, 0.022, 0.006], 'aluminium', { in: b, at: [0, -0.008, -h / 2 - 0.012] }); [['#1C7ED6', -0.05], ['#E8590C', 0.0], ['#2B8A3E', 0.05]].forEach(([c, x]) => K.cyl(0.0045, 0.055, 'gloss', { in: b, at: [x - 0.02, -0.012, -h / 2 - 0.0045], dir: [1, 0, 0], m: { color: c } })); }
    [-1, 1].forEach(q => { if (mon && q > 0) return; const x = mon ? 0 : q * w * 0.42; K.rod([x, 0.018, 0.004], [x, 0.016, (o.z || 0) + h * 0.4], mon ? 0.012 : 0.007, 'aluminium', { in: g }); K.box([mon ? 0.16 : 0.03, mon ? 0.12 : 0.17, 0.008], mon ? 'plastic' : 'castIron', { in: g, at: [x, 0.02, 0.004], m: mon ? { color: '#23282F' } : undefined }); }); K.keep(b, w, 0.02, h); g.face = b; g.paint = s.paint; return g; };
})();

/* the town at dusk for lab 2: 1 unit = 40 m */
(function () {
  'use strict';
  const A3 = window.A3, TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  /* a steel water tower: a tank 12 m across holding 10 m of water, 25 m up on six braced legs, the
     near third of its wall cut away. .level(0…1), .model(0…1 | null), .night(0…1) */
  A3.waterTower = (K, o) => {
    const T = K.T, g = K.group(o), R = 0.15, H = 0.25, Z0 = 0.62, st = K.mat('matt', { color: '#D7DEE3', roughness: 0.55, metalness: 0.25, side: T.DoubleSide }), leg = K.mat('matt', { color: '#A9B4BC', roughness: 0.6, metalness: 0.3 });
    const wall = new T.CylinderGeometry(R, R, H + 0.02, 72, 1, true, 0.75, TAU - 1.5).rotateX(Math.PI / 2); wall.rotateZ(0); const w = K.mesh(wall, st, { in: g, at: [0, 0, Z0 + H / 2 + 0.01] }); w.rotation.z = 0; g.wall = w;
    // the bowl under it, the roof, the balcony
    K.lathe([[0, -0.085], [0.05, -0.078], [0.10, -0.050], [R, 0], [R - 0.004, 0.0]], st, { in: g, at: [0, 0, Z0] }); K.lathe([[0, 0.082], [0.012, 0.078], [R + 0.012, 0.004], [R + 0.012, 0], [0, 0]], st, { in: g, at: [0, 0, Z0 + H + 0.02] }); K.sphere(0.012, 'chrome', { in: g, at: [0, 0, Z0 + H + 0.108] }); K.lathe([[R - 0.002, 0], [R + 0.030, 0], [R + 0.030, 0.005], [R - 0.002, 0.005]], leg, { in: g, at: [0, 0, Z0 - 0.004] });
    const rail = []; for (let i = 0; i < 48; i++) rail.push([Math.cos(i / 48 * TAU) * (R + 0.028), Math.sin(i / 48 * TAU) * (R + 0.028), Z0 + 0.030]); K.tube(rail, 0.0016, leg, { in: g, closed: true, steps: 160, seg: 6 }); for (let i = 0; i < 24; i++) K.rod([rail[i * 2][0], rail[i * 2][1], Z0], rail[i * 2], 0.0012, leg, { in: g, seg: 6 });
    const L = i => [Math.cos((i + 0.5) / 6 * TAU), Math.sin((i + 0.5) / 6 * TAU)], P = (i, z) => { const k = lerp(0.200, 0.140, z / Z0), q = L(i); return [q[0] * k, q[1] * k, z]; }; for (let i = 0; i < 6; i++) { K.rod(P(i, 0), P(i, Z0), 0.0080, leg, { in: g }); K.cyl(0.016, 0.012, 'stone', { in: g, at: P(i, 0) }); [0.20, 0.41].forEach(z => K.rod(P(i, z), P((i + 1) % 6, z), 0.0036, leg, { in: g, seg: 8 })); [[0.01, 0.20], [0.20, 0.41], [0.41, 0.60]].forEach(([a, b]) => { K.rod(P(i, a), P((i + 1) % 6, b), 0.0016, leg, { in: g, seg: 6 }); K.rod(P((i + 1) % 6, a), P(i, b), 0.0016, leg, { in: g, seg: 6 }); }); }
    K.cyl(0.020, Z0 - 0.07, st, { in: g }); K.cyl(0.034, 0.05, 'stone', { in: g });
    const wat = K.cyl(R - 0.004, 1, 'liquid', { in: g, at: [0, 0, Z0], bevel: 0, order: 3, seg: 72, m: { color: '#2E93D8', opacity: 0.80, side: T.FrontSide, emissive: '#1B62A0', emissiveIntensity: 0.25 } }), md = K.group({ in: g }); K.mesh(new T.TorusGeometry(R + 0.007, 0.0040, 10, 80), 'glow', { in: md, m: { color: '#39E4FF' } });
    // metre marks on the back wall, seen through the cut
    const sc = K.screen(0.052, H, { in: g, at: [0.0, 0.10, Z0 + H / 2], rot: [Math.PI / 2, 0, 0], px: 200, lit: false }); sc.paint('m', (x, W, h) => { x.fillStyle = '#F7F7F2'; x.fillRect(0, 0, W, h); x.fillStyle = '#1D2B38'; x.font = '700 70px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; for (let i = 0; i <= 10; i++) { const y = h - i / 10 * h; x.fillRect(0, y - 4, i % 5 ? 60 : 100, 8); if (i % 5 === 0 && i) x.fillText(String(i), 112, y + (i === 10 ? 40 : 0)); } });
    const red = K.glow('#FF3B2A', 0.07, { in: g, at: [0, 0, Z0 + H + 0.115], alpha: 0 }); g.Z0 = Z0; g.R = R; g.H = H;
    g.level = f => { const k = clamp(f, 0, 1) * H; wat.visible = k > 1e-4; wat.scale.z = Math.max(1e-4, k); }; g.model = f => { md.visible = f != null; if (f != null) md.position.z = Z0 + clamp(f, 0, 1) * H; }; g.night = (n, t) => { red.material.opacity = n * (0.35 + 0.55 * Math.max(0, Math.sin(t * 2))); wat.material.emissiveIntensity = 0.12 + 0.35 * n; }; return g;
  };
  /* houses, trees, streets and lamps round it. .night(0…1, lit share of windows) */
  A3.town = (K, o) => {
    const T = K.T, r = A3.rng(5), n = o.houses || 74, hz = o.ground, spots = []; let guard = 0;
    while (spots.length < n && guard++ < 6000) { const x = -2.1 + r() * 4.2, y = -0.55 + r() * 3.6; if (Math.hypot(x - o.tower[0], y - o.tower[1]) < 0.34 || (x < -0.05 && y < 0.55 && x > -1.15 && y < 0.35) || Math.abs(y - 0.42) < 0.13 || Math.abs(x + 0.15 - 0.1 * y) < 0.10 && y > 0.5 || o.clear.some(c => Math.hypot(x - c[0], y - c[1]) < c[2])) continue; if (spots.some(s => Math.hypot(s[0] - x, s[1] - y) < 0.225)) continue; spots.push([x, y, r() < 0.5 ? 0 : Math.PI / 2, 0.8 + r() * 0.35, r()]); }
    const box = new T.BoxGeometry(0.20, 0.15, 0.10).translate(0, 0, 0.05), rf = (() => { const s = new T.Shape(); s.moveTo(-0.088, 0); s.lineTo(0.088, 0); s.lineTo(0, 0.062); s.closePath(); return new T.ExtrudeGeometry(s, { depth: 0.222, bevelEnabled: false }).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(-0.111, 0, 0.10); })(), win = new T.PlaneGeometry(0.030, 0.034).rotateX(Math.PI / 2), door = new T.PlaneGeometry(0.028, 0.055).rotateX(Math.PI / 2);
    const wl = ['#E9DFCB', '#D9C3A2', '#C9D3D6', '#E3CDB8', '#B9C4B2', '#F0E9DC', '#C98F74'], rc = ['#8C4A3A', '#5B6670', '#7A5A48', '#A3523C', '#4C5560'], hs = K.swarm(spots.length, box, 'plaster', { m: { map: null, color: '#FFFFFF' } }), rs = K.swarm(spots.length, rf, 'matt', { m: { color: '#FFFFFF' } }), ch = K.swarm(spots.length, new T.BoxGeometry(0.022, 0.022, 0.06), 'matt', { m: { color: '#8A5A48' } }), nw = spots.length * 6, ws = K.swarm(nw, win, new T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false, side: T.DoubleSide }), { cast: false }), ds = K.swarm(spots.length, door, 'matt', { m: { color: '#6B3F2A', side: T.DoubleSide }, cast: false }), Q = new T.Quaternion(), zx = new T.Vector3(0, 0, 1), v = new T.Vector3(); let k = 0;
    spots.forEach(([x, y, a, s, u], i) => { const z = hz(x, y); Q.setFromAxisAngle(zx, a); hs.at(i, x, y, z, s, Q); hs.tint(i, wl[i % 7]); rs.at(i, x, y, z, s, Q); rs.tint(i, rc[(i * 3) % 5]); v.set(0.05, 0.03, 0.14).applyQuaternion(Q); ch.at(i, x + v.x * s, y + v.y * s, z + v.z * s, s, Q); const face = a === 0 ? [[-0.055, -0.0758, 0], [0.055, -0.0758, 0]] : []; const add = (lx, ly, lz, q2) => { v.set(lx, ly, lz).applyQuaternion(Q); const q3 = Q.clone(); if (q2) q3.multiply(q2); ws.at(k++, x + v.x * s, y + v.y * s, z + v.z * s, s, q3); }; void face; const e90 = new T.Quaternion().setFromAxisAngle(zx, Math.PI / 2); [-0.062, 0.062].forEach(d => { add(d, -0.0758, 0.055); add(d, 0.0758, 0.055); }); [1, -1].forEach(d => add(d * 0.1008, 0.0, 0.055, e90)); v.set(0, -0.0759, 0.0275).applyQuaternion(Q); ds.at(i, x + v.x * s, y + v.y * s, z + v.z * s, s, Q); }); [hs, rs, ch, ws, ds].forEach(q => q.done());
    // trees: a trunk and a crown of three lobes
    const nt = 120, tk = K.swarm(nt, new T.CylinderGeometry(0.006, 0.009, 0.07, 7).rotateX(Math.PI / 2).translate(0, 0, 0.035), 'matt', { m: { color: '#5C4230' } }), cg = new T.IcosahedronGeometry(0.042, 2), P = cg.attributes.position; for (let i = 0; i < P.count; i++) { const f = 0.82 + 0.4 * A3.noise3(P.getX(i) * 45, P.getY(i) * 45, P.getZ(i) * 45); P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f * 1.2); } cg.computeVertexNormals(); const cr = K.swarm(nt * 2, cg, 'matt', { m: { color: '#FFFFFF' } }), gc = ['#4F7F3A', '#5F9142', '#3F6E36', '#77994A']; let m = 0; guard = 0; while (m < nt && guard++ < 6000) { const x = -2.4 + r() * 4.8, y = -0.5 + r() * 4.4; if (spots.some(s => Math.hypot(s[0] - x, s[1] - y) < 0.15) || Math.hypot(x - o.tower[0], y - o.tower[1]) < 0.26 || Math.abs(y - 0.42) < 0.07 || (y < 0.1 && x > -0.9 && x < 1.0) || o.clear.some(c => Math.hypot(x - c[0], y - c[1]) < c[2])) continue; const z = hz(x, y), s = 0.7 + r() * 0.8; tk.at(m, x, y, z, s); [0, 1].forEach(j => { Q.setFromAxisAngle(zx, r() * TAU); cr.at(m * 2 + j, x + (j ? 0.014 : 0) * s, y, z + (j ? 0.115 : 0.085) * s, s * (j ? 0.75 : 1), Q); cr.tint(m * 2 + j, gc[(m + j) % 4]); }); m++; } tk.done(m); cr.done(m * 2);
    const lp = []; for (let i = 0; i < 9; i++) lp.push([-1.9 + i * 0.48, 0.35]); const pg = K.swarm(lp.length, new T.CylinderGeometry(0.003, 0.004, 0.15, 8).rotateX(Math.PI / 2).translate(0, 0, 0.075), 'castIron', {}), gl = lp.map(([x, y], i) => { pg.at(i, x, y, hz(x, y)); return K.glow('#FFD08A', 0.17, { at: [x, y, hz(x, y) + 0.155], alpha: 0 }); }); pg.done();
    const c = new T.Color(), on = new T.Color('#FFC768'), off = new T.Color('#5E7486'), dk = new T.Color('#10151E'); let last = -1; return { spots, night: (d, share) => { gl.forEach(q => { q.material.opacity = d * 0.8; }); const key = Math.round(d * 20) + '|' + Math.round(share * 20); if (key === last) return; last = key; for (let i = 0; i < nw; i++) { const u = A3.noise3(i * 7.31, 2.7, 1.1) * 1.4 - 0.2; c.copy(off).lerp(dk, d); if (u < share && d > 0.15) c.lerp(on, clamp(d * 1.6, 0, 1)); ws.setColorAt(i, c); } ws.instanceColor.needsUpdate = true; } };
  };
  /* the town clock on its brick tower, near the camera; .face(paint key, fn) */
  A3.clockTower = (K, o) => { const g = K.group(o), brick = K.mat('matt', { color: '#FFFFFF', roughness: 0.92, map: (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const x = c.getContext('2d'), r = A3.rng(3); x.fillStyle = '#B9A791'; x.fillRect(0, 0, 512, 1024); for (let j = 0; j < 64; j++) for (let i = -1; i < 11; i++) { const v = r(); x.fillStyle = A3.mix('#8E4632', '#B9694A', v); x.fillRect(i * 48 + (j & 1) * 24 + 2, j * 16 + 2, 44, 12); } const t = new K.T.CanvasTexture(c); t.colorSpace = K.T.SRGBColorSpace; t.anisotropy = 8; K.sc.trash.push(t); return t; })() }), stone = K.mat('matt', { color: '#DDD3BE' }); K.box([0.36, 0.30, 1.10], brick, { in: g, at: [0, 0, 0.15], bevel: 0.004 }); [0.16, 0.70].forEach(z => K.box([0.385, 0.325, 0.022], stone, { in: g, at: [0, 0, z + 0.0], bevel: 0.004 })); K.lathe([[0.27, 0], [0.24, 0.02], [0, 0.26]], K.mat('matt', { color: '#4C5F63', roughness: 0.5 }), { in: g, at: [0, 0, 0.71], seg: 4, rot: [0, 0, Math.PI / 4] }); K.sphere(0.014, 'gold', { in: g, at: [0, 0, 0.975] }); const z = 0.43; K.lathe([[0.150, 0], [0.172, 0], [0.172, 0.016], [0.160, 0.024], [0.150, 0.016]], stone, { in: g, at: [0, -0.146, z], dir: [0, -1, 0], seg: 72 }); const s = K.screen(0.312, 0.312, { in: g, at: [0, -0.1625, z], rot: [Math.PI / 2, 0, 0], px: 1024, clear: true }); g.paint = s.paint; g.c = [0, -0.165, z]; g.r = 0.150; return g; };
})();
