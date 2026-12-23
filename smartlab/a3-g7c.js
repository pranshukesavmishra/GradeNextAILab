/* ============================================================
   A3 · GRADE 7 UNIT C — the living things, molecules and vessels of the
   photosynthesis and respiration labs, built on GL3 (docs/GL3_GUIDE.md).
   window.A3_7C.<name> = (K, o) => object

     MOL         molecules as lists of atoms at their real places (ångström)
                 and bonds: CO2, H2O, O2 and glucose in its chair form
     molecules   many molecules of any kinds in three draws (atoms, bonds)
     leafGeo     a leaf blade with a folded midrib and a real outline
     plant       a potted leafy plant; .wilt(k), .leaves for handles
     chloroplast an opened chloroplast: two membranes, stacks of green discs
   Nothing here touches window.THREE until a stage is drawn; every random
   number is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_7C = window.A3_7C || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  Object.assign(A3, { hash, noise, fbm, smooth: sm });

  /* ============================================================
     MOLECULES — atoms in ångström; bonds [i, j, order]
     ============================================================ */
  A3.ATOM = { C: { c: '#3B4048', r: 0.40 }, O: { c: '#E0342B', r: 0.38 }, H: { c: '#F1F3F5', r: 0.26 }, O18: { c: '#FF9A1F', r: 0.38 }, C14: { c: '#35D07F', r: 0.40 } };
  const glucose = () => {                                        // β-D-glucose, chair: every OH and the CH2OH stand outward
    const A = [], B = [], ring = ['C', 'C', 'C', 'C', 'C', 'O'], R = 1.45, up = i => i % 2 ? 1 : -1;
    ring.forEach((e, i) => { const a = -i * TAU / 6; A.push([e, Math.cos(a) * R, Math.sin(a) * R, up(i) * 0.25]); });
    for (let i = 0; i < 6; i++) B.push([i, (i + 1) % 6, 1]);
    const eq = (i, d) => { const a = -i * TAU / 6; return [A[i][1] + Math.cos(a) * d * 0.943, A[i][2] + Math.sin(a) * d * 0.943, A[i][3] - up(i) * d * 0.333]; };
    for (let i = 0; i < 5; i++) {
      A.push(['H', A[i][1], A[i][2], A[i][3] + up(i) * 1.09]); B.push([i, A.length - 1, 1]);
      const c = -i * TAU / 6;
      if (i < 4) { const o = eq(i, 1.42); A.push(['O', o[0], o[1], o[2]]); const k = A.length - 1; B.push([i, k, 1]); A.push(['H', o[0] + Math.cos(c + 1.1) * 0.9, o[1] + Math.sin(c + 1.1) * 0.9, o[2] + up(i) * 0.33]); B.push([k, k + 1, 1]); }
      else { const q = eq(4, 1.52), k = A.length; A.push(['C', q[0], q[1], q[2]]); B.push([4, k, 1]);
        const u = [Math.cos(c), Math.sin(c)], v = [-u[1], u[0]];
        A.push(['H', q[0] + v[0] * -0.89 + u[0] * 0.36, q[1] + v[1] * -0.89 + u[1] * 0.36, q[2] - 0.5]); B.push([k, k + 1, 1]);
        A.push(['H', q[0] + u[0] * 0.36, q[1] + u[1] * 0.36, q[2] + 1.03]); B.push([k, k + 2, 1]);
        const o = [q[0] + v[0] * 1.16 + u[0] * 0.47, q[1] + v[1] * 1.16 + u[1] * 0.47, q[2] - 0.67]; A.push(['O', o[0], o[1], o[2]]); B.push([k, k + 3, 1]);
        A.push(['H', o[0] + u[0] * 0.9, o[1] + u[1] * 0.9, o[2] + 0.3]); B.push([k + 3, k + 4, 1]); }
    }
    return { atoms: A, bonds: B };
  };
  A3.MOL = {
    CO2: { atoms: [['C', 0, 0, 0], ['O', -1.16, 0, 0], ['O', 1.16, 0, 0]], bonds: [[0, 1, 2], [0, 2, 2]] },
    H2O: { atoms: [['O', 0, 0, 0], ['H', 0.757, 0, 0.586], ['H', -0.757, 0, 0.586]], bonds: [[0, 1, 1], [0, 2, 1]] },
    O2: { atoms: [['O', -0.604, 0, 0], ['O', 0.604, 0, 0]], bonds: [[0, 1, 2]] },
    glucose: glucose()
  };
  /* a pool of balls and sticks. begin(); atom(el, x, y, z, k), bond(a, b, order), mol(name, at, size, quat, o); end()
     size = metres to the ångström; o.swap = { atomIndex: 'O18' } paints a labelled atom */
  A3.molecules = (K, na, nb, o) => {
    o = o || {}; const T = K.T, ball = K.swarm(na, new T.SphereGeometry(1, o.seg || 22, (o.seg || 22) >> 1), 'gloss', { in: o.in, m: { color: '#FFFFFF', roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15 }, cast: o.cast });
    const stick = K.swarm(nb, new T.CylinderGeometry(1, 1, 1, 12, 1).rotateX(Math.PI / 2), 'plastic', { in: o.in, m: { color: '#B9C0C8', roughness: 0.4 }, cast: o.cast }), v = new T.Vector3(), w = new T.Vector3(), d = new T.Vector3(), z = new T.Vector3(0, 0, 1), q = new T.Quaternion(), P = [];
    let i = 0, j = 0; const G = { ball, stick };
    G.begin = () => { i = j = 0; return G; };
    G.atom = (el, x, y, zz, k) => { if (i >= na) return; const a = A3.ATOM[el]; ball.at(i, x, y, zz, a.r * k); ball.tint(i, a.c); i++; };
    G.bond = (a, b, k, n) => { d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = d.length(); if (l < 1e-9) return; q.setFromUnitVectors(z, d.divideScalar(l)); const m = n || 1; for (let u = 0; u < m; u++) { if (j >= nb) return; const s = (u - (m - 1) / 2) * 0.24 * k; w.set(0, s, 0).applyQuaternion(q); stick.at(j++, (a[0] + b[0]) / 2 + w.x, (a[1] + b[1]) / 2 + w.y, (a[2] + b[2]) / 2 + w.z, [0.085 * k, 0.085 * k, l], q); } };
    G.mol = (name, at, k, quat, op) => { const M = A3.MOL[name], sw = op && op.swap; P.length = 0; M.atoms.forEach((a, n) => { v.set(a[1], a[2], a[3]).multiplyScalar(k); if (quat) v.applyQuaternion(quat); const p = [at[0] + v.x, at[1] + v.y, at[2] + v.z]; P.push(p); G.atom(sw && sw[n] || a[0], p[0], p[1], p[2], k); }); M.bonds.forEach(b => G.bond(P[b[0]], P[b[1]], k, b[2])); return P; };
    G.end = () => { ball.done(i); stick.done(j); }; return G;
  };

  /* ============================================================
     LEAVES AND PLANTS
     ============================================================ */
  const LT = {};
  A3.leafTex = (T, key) => {
    key = key || 'green'; if (LT[key]) return LT[key]; const W = 512, H = 1024, c = canvas(W, H), x = c.getContext('2d'), pal = { green: ['#3C7A2E', '#5C9A3E'], willow: ['#5E8A3C', '#84AC55'], pale: ['#7FA25A', '#A8C47C'] }[key], g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[0]); x.fillStyle = g; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 5200; i++) { x.fillStyle = hash(i, 1, 4) > 0.5 ? 'rgba(20,50,14,.10)' : 'rgba(205,232,140,.08)'; const r = 2 + hash(i, 2, 4) * 9; x.beginPath(); x.arc(hash(i, 3, 4) * W, hash(i, 4, 4) * H, r, 0, TAU); x.fill(); }
    x.lineCap = 'round'; for (let i = 0; i < 12; i++) { const y = H - 60 - i * 78; [-1, 1].forEach(d => { x.strokeStyle = 'rgba(206,228,158,.70)'; x.lineWidth = 6 - i * 0.28; x.beginPath(); x.moveTo(W / 2, y); x.quadraticCurveTo(W / 2 + d * 120, y - 42, W / 2 + d * 246, y - 150); x.stroke(); x.strokeStyle = 'rgba(196,220,150,.42)'; x.lineWidth = 1.8; for (let k = 1; k < 8; k++) { const a = W / 2 + d * 31 * k, b = y - 13 * k - k * k * 0.9; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + d * 20, b + 14, a + d * 18, b + 40); x.stroke(); } }); }
    x.strokeStyle = 'rgba(220,238,176,.92)'; x.lineWidth = 15; x.beginPath(); x.moveTo(W / 2, H); x.lineTo(W / 2, 10); x.stroke();
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return (LT[key] = t);
  };
  /* s runs along the blade, t across it. shape: 'broad' (sunflower, bean), 'lance' (willow) */
  const OUT = { broad: s => 0.36 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.62)), 0.86) * (1 + 0.03 * Math.abs(Math.sin(s * 40))), lance: s => 0.085 * Math.pow(Math.sin(Math.PI * Math.pow(s, 0.72)), 0.8) };
  A3.leafGeo = (T, shape, L, droop, ns, nt) => {
    const w = OUT[shape], P = [], U = [], I = []; ns = ns || 32; nt = nt || 8; droop = droop == null ? 0.35 : droop;
    for (let i = 0; i <= ns; i++) { const s = i / ns, hw = w(clamp(s, 0.002, 0.998)) * L, x = L * s * (1 - 0.12 * droop * s), z = -droop * L * s * s * 0.8 + 0.14 * L * s; for (let j = 0; j <= nt; j++) { const t = j / nt * 2 - 1; P.push(x, t * hw, z + Math.abs(t) * hw * 0.26 + 0.010 * L * Math.sin(s * 21 + t * 2.6) * Math.abs(t)); U.push(t * 0.5 + 0.5, s); if (i < ns && j < nt) { const a = i * (nt + 1) + j; I.push(a, a + nt + 1, a + 1, a + 1, a + nt + 1, a + nt + 2); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  A3.pot = (K, r, h, o) => { const g = K.group(o); K.lathe([[0, 0], [r * 0.72, 0], [r * 0.74, h * 0.02], [r * 0.93, h * 0.80], [r * 1.04, h * 0.80], [r * 1.06, h * 0.83], [r * 1.06, h * 0.98], [r * 1.03, h], [r * 0.93, h], [r * 0.90, h * 0.86], [0, h * 0.86]], 'matt', { in: g, m: { color: (o && o.colour) || '#B9653C', roughness: 0.85, bumpMap: K.tex.grainBump(), bumpScale: 0.5 } }); const s = K.lathe([[0, h * 0.93], [r * 0.6, h * 0.925], [r * 0.915, h * 0.90]], 'soil', { in: g }); g.soil = s; g.top = h * 0.925; return g; };
  /* a leafy plant rising from `at`. n leaves of length L round a stem h tall; .wilt(0…1) lets them hang */
  A3.plant = (K, o) => {
    const T = K.T, g = K.group(o), n = o.n || 9, h = o.h || 0.18, L = o.L || 0.085, leaf = K.mat('leaf', { color: '#FFFFFF', map: A3.leafTex(T, 'green'), roughness: 0.46, clearcoat: 0.22, clearcoatRoughness: 0.45, envMapIntensity: 0.75 }), stem = K.mat('leaf', { color: '#7BA052', roughness: 0.6, sheen: 0 }), geo = A3.leafGeo(T, 'broad', L, 0.42, 34, 8), W = [];
    K.tube([[0, 0, -0.012], [0.002, 0.001, h * 0.35], [-0.002, 0.001, h * 0.75], [0.001, 0, h]], 0.0034, stem, { in: g }); g.leaf = leaf; g.tops = [];
    for (let i = 0; i < n; i++) { const f = i / (n - 1), z = h * lerp(0.22, 1, f), az = (o.turn || 0) + i * 2.39996, pet = L * lerp(0.55, 0.14, f), up = lerp(0.35, 0.95, f), hub = K.group({ in: g, at: [0, 0, z] }); hub.rotation.z = az; const arm = K.group({ in: hub }); K.tube([[0, 0, 0], [pet * 0.55 * Math.cos(up), 0, pet * 0.62 * Math.sin(up)], [pet * Math.cos(up), 0, pet * Math.sin(up)]], 0.0014, stem, { in: arm }); const m = K.mesh(geo, leaf, { in: arm, at: [pet * Math.cos(up), 0, pet * Math.sin(up)] }), k = lerp(1, 0.62, f * f); m.scale.setScalar(k); const a0 = -lerp(-0.06, 0.62, f); m.rotation.y = a0; W.push([arm, m, a0, f]); g.tops.push([Math.cos(az) * (pet + L * k * 0.45), Math.sin(az) * (pet + L * k * 0.45), z + pet * Math.sin(up)]); }
    g.wilt = k => W.forEach(q => { q[0].rotation.y = k * lerp(0.75, 0.35, q[3]); q[1].rotation.y = q[2] + k * 0.75; }); return g;
  };

  /* ============================================================
     A CHLOROPLAST, cut open: 2 envelope membranes, stacks of discs, a starch grain
     its long half-axis is r; true proportions about 5 × 2.5 × 2 µm
     ============================================================ */
  A3.chloroplast = (K, r, o) => {
    o = o || {}; const T = K.T, g = K.group(o), a = r, b = r * 0.56, c = r * 0.42, cutY = o.cut === false ? null : 0;
    const shell = (k, col, op) => { const q = new T.SphereGeometry(1, 64, 40, cutY == null ? 0 : 0, TAU, 0, Math.PI), m = K.mesh(q, new T.MeshPhysicalMaterial({ color: col, roughness: 0.35, clearcoat: 0.5, side: T.DoubleSide, transparent: op < 1, opacity: op }), { in: g, cast: op === 1 }); m.scale.set(a * k, b * k, c * k); return m; };
    const s1 = shell(1, '#6FAE4A', 1), s2 = shell(0.955, '#8CC765', 1); g.cuts = [];
    if (cutY != null) [s1, s2].forEach(m => { const u = new T.Plane(new T.Vector3(0, 0, -1), 0); m.material.clippingPlanes = [u]; m.material.clipShadows = true; g.cuts.push(u); });
    g.stacks = []; const disc = new T.CylinderGeometry(1, 1, 1, 28).rotateX(Math.PI / 2), N = o.stacks || 15, D = o.discs || 7, sw = K.swarm(N * D, disc, 'plastic', { in: g, m: { color: '#FFFFFF', roughness: 0.38, clearcoat: 0.4, emissive: '#2E8B2E', emissiveIntensity: 0 } }); g.discs = sw;
    const P = []; for (let t = 0; P.length < N && t < 4000; t++) { const x = (hash(t, 1, 31) * 2 - 1) * a * 0.80, y = (hash(t, 2, 31) * 2 - 1) * b * 0.76; if ((x / a) ** 2 + (y / b) ** 2 > 0.60) continue; if (P.some(q => Math.hypot(q[0] - x, q[1] - y) < r * 0.215)) continue; P.push([x, y]); }
    const R = r * 0.088, th = r * 0.030; P.forEach((p, i) => { const nD = D - (hash(i, 3, 31) > 0.6 ? 2 : 0), z0 = -c * 0.42; for (let d = 0; d < D; d++) { sw.at(i * D + d, p[0], p[1], z0 + d * th * 1.32, d < nD ? [R, R, th] : 0.00001); sw.tint(i * D + d, d % 2 ? '#2F8A34' : '#3EA043'); } g.stacks.push([p[0], p[1], z0 + nD * th * 1.32]); }); sw.done(P.length * D);
    P.forEach((p, i) => { let best = null, bd = 1e9; P.forEach((q, j) => { if (j <= i) return; const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < bd) { bd = d; best = q; } }); if (best && bd < r * 0.42) K.tube([[p[0], p[1], -c * 0.30], [(p[0] + best[0]) / 2, (p[1] + best[1]) / 2, -c * 0.24], [best[0], best[1], -c * 0.30]], r * 0.012, 'plastic', { in: g, m: { color: '#4FA54A' }, steps: 12, seg: 8 }); });
    const st = K.sphere(1, 'ceramic', { in: g, at: [a * 0.70, 0, -c * 0.1], m: { color: '#F1EFDF' }, seg: 28 }); st.scale.set(r * 0.10, r * 0.07, r * 0.06); g.starch = st;
    g.half = [a, b, c]; return g;
  };

  /* ============================================================
     A WILLOW THAT GROWS. .grow(year 0…5, leaf 0…1): every twig has its own birthday; the stem's height and
     thickness are given by the lab (H(year), R(year) in scene units), so the drawing follows the weighed mass
     ============================================================ */
  A3.willow = (K, o) => {
    const T = K.T, g = K.group(o), V = (x, y, z) => new T.Vector3(x, y, z), B = [], add = b => { B.push(b); return B.length - 1; };
    /* a branch: parent, how far along it (0…1), its share of the tree's height, year of birth, direction, bend */
    add({ p: -1, u: 0, l: 1, t0: -2, d: V(0.03, 0.01, 1).normalize(), droop: 0, r: 1 });
    const N1 = o.n1 || 17, N2 = o.n2 || 6; for (let i = 0; i < N1; i++) { const u = lerp(0.24, 0.98, Math.pow(i / (N1 - 1), 0.85)), az = i * 2.39996 + hash(i, 1, 21) * 0.5, el = lerp(0.55, 1.15, u) + (hash(i, 2, 21) - 0.5) * 0.25, d = V(Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)), k = add({ p: 0, u, l: lerp(0.50, 0.24, u) * (0.85 + 0.3 * hash(i, 3, 21)), t0: lerp(-1.6, 2.4, u) + hash(i, 4, 21) * 0.7, d, droop: 0.55, r: 0.42 });
      for (let j = 0; j < N2; j++) { const v = lerp(0.25, 0.98, j / (N2 - 1)), side = j % 2 ? 1 : -1, a2 = az + side * (0.55 + 0.4 * hash(i, j, 22)), e2 = el - 0.35 + 0.5 * hash(i, j, 23); add({ p: k, u: v, l: 0.40 * B[k].l * (0.7 + 0.6 * hash(i, j, 24)) + 0.04, t0: B[k].t0 + 0.5 + v * 1.1 + hash(i, j, 25) * 0.6, d: V(Math.cos(a2) * Math.cos(e2), Math.sin(a2) * Math.cos(e2), Math.sin(e2)), droop: 1.1, r: 0.36 }); } }
    const SEG = 5, seg = K.swarm(B.length * SEG, new T.CylinderGeometry(0.86, 1, 1, 9, 1).rotateX(Math.PI / 2), 'matt', { in: g, m: { color: '#7D6A50', roughness: 0.92, bumpMap: K.tex.grainBump(), bumpScale: 1.2 } }), LV = o.leaves || 26, leaf = K.swarm(B.length * LV, A3.leafGeo(T, 'lance', 1, 0.5, 8, 2), 'leaf', { in: g, m: { color: '#FFFFFF', map: A3.leafTex(T, 'willow'), roughness: 0.55, envMapIntensity: 0.7 } });
    const q = new T.Quaternion(), q2 = new T.Quaternion(), z = V(0, 0, 1), X = V(1, 0, 0), a = V(), c = V(), dd = V(), w = V(), M = new T.Matrix4(), PT = B.map(() => Array.from({ length: SEG + 1 }, () => V())); let last = ''; for (let i = 0; i < B.length * LV; i++) leaf.tint(i, ['#C9E3A0', '#A8CF7C', '#DDEBB4', '#B9D88C'][Math.floor(hash(i, 9, 26) * 4)]);
    g.grow = (yr, lf, H, R) => {
      const key = [yr.toFixed(2), lf.toFixed(2), H.toFixed(3), R.toFixed(4)].join(); if (key === last) return; last = key; let n = 0, m = 0;
      B.forEach((b, i) => {
        const age = b.p < 0 ? 1 : 1 - Math.exp(-Math.max(0, yr - b.t0) / 1.5); b.len = b.p < 0 ? H : b.l * H * age; b.rad = b.p < 0 ? R : Math.min(B[b.p].rad * 0.62, b.r * (b.p ? B[b.p].rad : R) * (0.25 + 0.75 * age)); const P = PT[i]; if (b.len < H * 0.012 || b.p > 0 && B[b.p].len < H * 0.012) { b.len = 0; P.forEach(v => v.copy(b.p < 0 ? w.set(0, 0, 0) : PT[b.p][0])); return; }
        if (b.p < 0) P[0].set(0, 0, 0); else { const f = b.u * SEG, k = Math.min(SEG - 1, Math.floor(f)); P[0].lerpVectors(PT[b.p][k], PT[b.p][k + 1], f - k); }
        dd.copy(b.d); for (let s = 0; s < SEG; s++) { if (b.p < 0) { dd.set(0.03 + 0.05 * Math.sin(s * 1.9), 0.04 * Math.cos(s * 2.3), 1).normalize(); } else { dd.z -= b.droop * 0.16 * (s / SEG) * 1.6; dd.normalize(); } P[s + 1].copy(P[s]).addScaledVector(dd, b.len / SEG);
          const r0 = b.rad * (1 - 0.72 * s / SEG); a.addVectors(P[s], P[s + 1]).multiplyScalar(0.5); q.setFromUnitVectors(z, dd); seg.at(n++, a.x, a.y, a.z, [r0, r0, b.len / SEG * 1.03], q); }
        if (b.p < 0) return; const nl = Math.round(LV * clamp(b.len / (0.10 * H), 0.15, 1)); if (lf > 0.02) for (let k = 0; k < nl; k++) { const f = lerp(b.p ? 0.10 : 0.35, 1, (k + 0.5) / nl) * SEG, s = Math.min(SEG - 1, Math.floor(f)); a.lerpVectors(P[s], P[s + 1], f - s); dd.subVectors(P[s + 1], P[s]).normalize(); const az = k * 2.4 + i, el = 0.2 - 0.9 * hash(i, k, 27); c.set(Math.cos(az), Math.sin(az), el).addScaledVector(dd, 0.75).normalize(); q.setFromUnitVectors(X, c); q2.setFromAxisAngle(X, (hash(i, k, 28) - 0.5) * 1.6); q.multiply(q2); const L = lf * (o.leaf || 0.11) * (0.7 + 0.6 * hash(i, k, 29)); leaf.at(m++, a.x, a.y, a.z, L, q); }
      }); seg.done(n); leaf.done(m);
    }; g.leafMesh = leaf; return g;
  };
})();
