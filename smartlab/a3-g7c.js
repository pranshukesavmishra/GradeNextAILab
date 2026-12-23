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

  /* ============================================================
     SOFT BODIES FROM A FORMULA — a list of rounded limbs melted together and skinned once (surface nets).
     parts: [colour group, ax, ay, az, bx, by, bz, ra, rb]  a limb from a to b, thick ra … rb;
            [colour group, 'e', x, y, z, rx, ry, rz, (turn about z)]  an egg.
     Limbs of one colour group flow into each other over k; different groups meet at a crisp edge
     ============================================================ */
  const NETS = {};
  A3.body = (T, key, parts, cols, step, k, bump) => {
    if (NETS[key]) return NETS[key]; k = k || 0.03; const G = cols.length, lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    const Q = parts.map(p => { if (p[1] === 'e') { const m = Math.max(p[5], p[6], p[7]); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[2 + i] - m); hi[i] = Math.max(hi[i], p[2 + i] + m); } const t = p[8] || 0; return { g: p[0], e: 1, c: [p[2], p[3], p[4]], r: [p[5], p[6], p[7]], co: Math.cos(t), si: Math.sin(t), m, mn: Math.min(p[5], p[6], p[7]) }; }
      const m = Math.max(p[7], p[8]); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[1 + i] - m, p[4 + i] - m); hi[i] = Math.max(hi[i], p[1 + i] + m, p[4 + i] + m); } const d = [p[4] - p[1], p[5] - p[2], p[6] - p[3]]; return { g: p[0], a: [p[1], p[2], p[3]], d, l2: d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9, ra: p[7], rb: p[8] }; });
    const D = new Array(G); let near = 0;
    const f = (x, y, z) => { for (let i = 0; i < G; i++) D[i] = 1e9; for (let i = 0; i < Q.length; i++) { const q = Q[i]; let d; if (q.e) { const X = x - q.c[0], Y = y - q.c[1], u = X * q.co + Y * q.si, v = Y * q.co - X * q.si, w = z - q.c[2], a = u / q.r[0], b = v / q.r[1], c = w / q.r[2], n = Math.sqrt(a * a + b * b + c * c), aa = a / q.r[0], bb = b / q.r[1], cc = c / q.r[2], n2 = Math.sqrt(aa * aa + bb * bb + cc * cc); d = n2 > 1e-9 ? n * (n - 1) / n2 : -q.mn; } else { const X = x - q.a[0], Y = y - q.a[1], Z = z - q.a[2], h = clamp((X * q.d[0] + Y * q.d[1] + Z * q.d[2]) / q.l2, 0, 1), u = X - q.d[0] * h, v = Y - q.d[1] * h, w = Z - q.d[2] * h; d = Math.sqrt(u * u + v * v + w * w) - (q.ra + (q.rb - q.ra) * h); }
      const o = D[q.g]; if (o > 1e8) D[q.g] = d; else { const h = Math.max(k - Math.abs(o - d), 0) / k; D[q.g] = Math.min(o, d) - h * h * k * 0.25; } } let b = 1e9; for (let i = 0; i < G; i++) if (D[i] < b) { b = D[i]; near = i; } return bump ? b + bump(x, y, z, near) : b; };
    const pad = step * 2.5, nx = Math.ceil((hi[0] - lo[0] + 2 * pad) / step) + 1, ny = Math.ceil((hi[1] - lo[1] + 2 * pad) / step) + 1, nz = Math.ceil((hi[2] - lo[2] + 2 * pad) / step) + 1, ox = lo[0] - pad, oy = lo[1] - pad, oz = lo[2] - pad, F = new Float32Array(nx * ny * nz).fill(1), id = (i, j, m) => i + nx * (j + ny * m);
    // coarse first: only blocks near the skin are worked out finely
    const C = 4, far = step * C * 1.8; for (let m = 0; m < nz; m += C) for (let j = 0; j < ny; j += C) for (let i = 0; i < nx; i += C) { const d = f(ox + (i + C / 2) * step, oy + (j + C / 2) * step, oz + (m + C / 2) * step), deep = Math.abs(d) > far; for (let c = m; c < Math.min(nz, m + C); c++) for (let b = j; b < Math.min(ny, j + C); b++) for (let a = i; a < Math.min(nx, i + C); a++) F[id(a, b, c)] = deep ? d : f(ox + a * step, oy + b * step, oz + c * step); }
    const vi = new Int32Array(nx * ny * nz).fill(-1), P = [], N = [], CL = [], I = [], col = cols.map(c => new T.Color(c)), e = step * 0.5;
    for (let m = 0; m < nz - 1; m++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let mask = 0; for (let c = 0; c < 8; c++) if (F[id(i + (c & 1), j + (c >> 1 & 1), m + (c >> 2))] < 0) mask |= 1 << c; if (mask === 0 || mask === 255) continue; let sx = 0, sy = 0, sz = 0, n = 0; for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) { const q = 1 << ax; if (c & q) continue; const c2 = c | q, a = F[id(i + (c & 1), j + (c >> 1 & 1), m + (c >> 2))], b = F[id(i + (c2 & 1), j + (c2 >> 1 & 1), m + (c2 >> 2))]; if (a < 0 === b < 0) continue; const t = a / (a - b); sx += (c & 1) + (ax === 0 ? t : 0); sy += (c >> 1 & 1) + (ax === 1 ? t : 0); sz += (c >> 2) + (ax === 2 ? t : 0); n++; }
      const x = ox + (i + sx / n) * step, y = oy + (j + sy / n) * step, z = oz + (m + sz / n) * step; vi[id(i, j, m)] = P.length / 3; P.push(x, y, z); const gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; N.push(gx / l, gy / l, gz / l); f(x, y, z); const cc = col[near], v = 0.94 + 0.12 * hash(P.length, 3, 5) * 0.5; CL.push(cc.r * v, cc.g * v, cc.b * v); }
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
    for (let m = 1; m < nz - 1; m++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[id(i, j, m)] < 0; if (a !== F[id(i + 1, j, m)] < 0) quad(vi[id(i, j - 1, m - 1)], vi[id(i, j, m - 1)], vi[id(i, j, m)], vi[id(i, j - 1, m)], !a); if (a !== F[id(i, j + 1, m)] < 0) quad(vi[id(i - 1, j, m - 1)], vi[id(i - 1, j, m)], vi[id(i, j, m)], vi[id(i, j, m - 1)], !a); if (a !== F[id(i, j, m + 1)] < 0) quad(vi[id(i - 1, j - 1, m)], vi[id(i, j - 1, m)], vi[id(i, j, m)], vi[id(i - 1, j, m)], !a); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(CL, 3)); g.setIndex(I); return (NETS[key] = g);
  };
  /* a grown person reading in a chair, facing +x, feet at z = 0, life size in metres. pose: 'read' or 'tired' (head in hand) */
  A3.reader = (K, o) => {
    const T = K.T, g = K.group(o), tired = o.pose === 'tired', SK = 0, SH = 1, TR = 2, HA = 3, SO = 4, WH = 5, hx = tired ? 0.17 : 0.065, hz = tired ? 1.115 : 1.155, P = [
      // trousers: seat, thighs, shins
      [TR, 'e', -0.05, 0, 0.50, 0.16, 0.185, 0.115], [TR, -0.02, 0.09, 0.52, 0.43, 0.115, 0.535, 0.088, 0.066], [TR, -0.02, -0.09, 0.52, 0.44, -0.10, 0.535, 0.088, 0.066], [TR, 0.43, 0.115, 0.53, 0.47, 0.12, 0.13, 0.064, 0.052], [TR, 0.44, -0.10, 0.53, 0.40, -0.10, 0.13, 0.064, 0.052],
      // jumper: belly, chest, shoulders, sleeves
      [SH, 'e', -0.05, 0, 0.63, 0.118, 0.158, 0.13], [SH, 'e', tired ? 0.01 : -0.04, 0, 0.84, 0.125, 0.185, 0.19], [SH, tired ? 0.02 : -0.04, 0.12, 0.97, tired ? 0.02 : -0.04, -0.12, 0.97, 0.072, 0.072], [SH, tired ? 0.02 : -0.04, 0.185, 0.955, 0.02, 0.235, 0.715, 0.056, 0.045], [SH, tired ? 0.02 : -0.04, -0.185, 0.955, tired ? 0.22 : 0.02, -0.225, 0.715, 0.056, 0.045], [SH, 0.02, 0.235, 0.715, 0.24, 0.115, tired ? 0.68 : 0.80, 0.046, 0.034], tired ? [SH, 0.22, -0.225, 0.72, 0.245, -0.12, 0.97, 0.046, 0.034] : [SH, 0.02, -0.225, 0.715, 0.24, -0.115, 0.80, 0.046, 0.034],
      [WH, 'e', tired ? 0.04 : -0.02, 0, 1.035, 0.062, 0.068, 0.022],
      // hands
      [SK, 0.255, 0.105, tired ? 0.685 : 0.81, 0.32, 0.085, tired ? 0.70 : 0.845, 0.030, 0.024], tired ? [SK, 0.245, -0.115, 0.985, 0.245, -0.078, 1.065, 0.030, 0.026] : [SK, 0.255, -0.105, 0.81, 0.32, -0.085, 0.845, 0.030, 0.024],
      // neck
      [SK, tired ? 0.04 : -0.02, 0, 0.985, hx - 0.035, 0, hz - 0.03, 0.066, 0.056],
      // shoes
      [SO, 0.455, 0.12, 0.060, 0.61, 0.13, 0.042, 0.050, 0.038], [SO, 0.385, -0.10, 0.060, 0.54, -0.11, 0.042, 0.050, 0.038]
    ];
    const cols = [o.skin || '#B97F5E', o.top || '#C4673A', '#34465E', o.hair || '#2A1E18', '#3A3330', '#EDE7DA'], geo = A3.body(T, 'reader' + (tired ? 1 : 0), P, cols, 0.0125, 0.045);
    K.mesh(geo, new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.82, sheen: 0.35, sheenRoughness: 0.6 }), { in: g });
    // the head is skinned on its own, twice as finely: skull, cheeks, jaw, chin, brow, nose, lips, sockets, ears, hair
    const H = [[0, 'e', -0.022, 0, 0.035, 0.094, 0.074, 0.098], [0, 'e', 0.018, 0, -0.030, 0.062, 0.058, 0.062], [0, 0.048, 0.014, -0.080, 0.048, -0.014, -0.080, 0.024, 0.024], [0, 0.066, 0.030, 0.030, 0.066, -0.030, 0.030, 0.0135, 0.0135], [0, 0.074, 0, 0.022, 0.093, 0, -0.018, 0.0085, 0.0125], [0, 0.074, 0.014, -0.046, 0.074, -0.014, -0.046, 0.0085, 0.0085], [0, 'e', 0.048, 0.034, -0.012, 0.026, 0.024, 0.024], [0, 'e', 0.048, -0.034, -0.012, 0.026, 0.024, 0.024], [0, 'e', -0.018, 0.077, -0.002, 0.020, 0.009, 0.031], [0, 'e', -0.018, -0.077, -0.002, 0.020, 0.009, 0.031],
      [1, 'e', -0.040, 0, 0.054, 0.098, 0.085, 0.098], [1, 'e', -0.075, 0, -0.012, 0.056, 0.072, 0.072], [1, 'e', 0.026, 0.012, 0.112, 0.056, 0.064, 0.030], [1, 'e', 0.000, 0.066, 0.052, 0.050, 0.018, 0.040], [1, 'e', 0.000, -0.066, 0.052, 0.050, 0.018, 0.040]], hd = K.group({ in: g, at: [hx, 0, hz] }); hd.rotation.y = tired ? 0.42 : 0.30;
    K.mesh(A3.body(T, 'readerhead', H, [cols[0], cols[3]], 0.0058, 0.018), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.62, sheen: 0.4, sheenRoughness: 0.5 }), { in: hd });
    [-1, 1].forEach(d => { K.sphere(0.0095, 'gloss', { in: hd, at: [0.0635, d * 0.029, 0.006], m: { color: '#2A1C16', roughness: 0.15 }, seg: 16 }); });
    if (o.book !== false && !tired) { const b = K.group({ in: g, at: [0.335, 0, 0.865] }); b.rotation.y = -0.95; [-1, 1].forEach(d => { const h = K.group({ in: b }); h.rotation.z = d * 0.16; K.box([0.006, 0.125, 0.185], 'plastic', { in: h, at: [0.008, d * 0.064, 0], m: { color: '#2E5E8C' }, bevel: 0.002 }); K.box([0.010, 0.118, 0.175], 'paper', { in: h, at: [0, d * 0.062, 0], bevel: 0.002 }); }); }
    if (tired) { K.box([0.022, 0.13, 0.19], 'plastic', { in: g, at: [0.24, 0.02, 0.622], rot: [0, 1.57, 0.3], m: { color: '#2E5E8C' }, bevel: 0.003 }); }
    return g;
  };
  A3.armchair = (K, o) => { const g = K.group(o), m = { m: { color: (o && o.colour) || '#3F6E6A', map: null, roughness: 0.9, sheen: 0.6, sheenColor: new K.T.Color('#8FC9C0') }, in: g }, bx = (s, at, rot) => K.box(s, 'matt', Object.assign({ at, rot, bevel: Math.min(...s) * 0.32 }, m)); bx([0.62, 0.52, 0.17], [0.02, 0, 0.32]); bx([0.17, 0.60, 0.68], [-0.29, 0, 0.62], [0, -0.16, 0]); bx([0.62, 0.13, 0.36], [0.0, 0.325, 0.42]); bx([0.62, 0.13, 0.36], [0.0, -0.325, 0.42]); bx([0.60, 0.70, 0.12], [-0.02, 0, 0.20]); [[-0.24, -0.28], [0.24, -0.28], [0.24, 0.28], [-0.24, 0.28]].forEach(q => K.cyl(0.018, 0.15, 'wood', { in: g, at: [q[0], q[1], 0], r2: 0.026 })); return g; };

  /* ============================================================
     THE SEALED ROOM — 4 × 3 × 2.5 m of glass in a dark hall
     ============================================================ */
  A3.GAS = { co2: '#FF9E45', o2: '#58B9FF' };
  /* a floor that runs out into the dark, so there is no edge to see */
  A3.darkFloor = (K, r, o) => { const T = K.T, c = canvas(1024, 1024), x = c.getContext('2d'), col = (o && o.colour) || [74, 82, 94], im = x.createImageData(1024, 1024); for (let j = 0; j < 1024; j++) for (let i = 0; i < 1024; i++) { const d = Math.hypot(i - 512, j - 512) / 512, v = (0.72 + 0.42 * fbm(i * 0.018, j * 0.018, 4, 41) + 0.10 * (hash(i, j, 42) - 0.5)) * (1 - sm(0.12, 0.94, d)), jt = Math.min(i % 85, j % 85) < 1.6 ? 0.72 : 1, q = (j * 1024 + i) * 4; im.data[q] = 5 + col[0] * v * jt; im.data[q + 1] = 7 + col[1] * v * jt; im.data[q + 2] = 11 + col[2] * v * jt; im.data[q + 3] = 255; } x.putImageData(im, 0, 0);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; K.sc.trash.push(t); return K.mesh(new T.CircleGeometry(r, 64), 'matt', { m: { map: t, color: '#FFFFFF', roughness: 0.6, envMapIntensity: 0.2 }, cast: false, at: [(o && o.x) || 0, (o && o.y) || 0, -0.002] }); };
  /* many big house plants, each with 1 m² of leaves (leaves 38 cm long). list: [[x, y, z, turn], …]; .show(n) — n may be a fraction, .wilt(k) */
  A3.housePlants = (K, list, o) => {
    const T = K.T, g = K.group(o), n = list.length, LV = 13, L = 0.40, tex = A3.leafTex(T, 'green'), lm = K.mat('leaf', { color: '#FFFFFF', map: tex, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.4, envMapIntensity: 0.6 }), lf = K.swarm(n * LV, A3.leafGeo(T, 'broad', L, 0.55, 16, 4), lm, { in: g }), st = K.swarm(n * (LV + 1), new T.CylinderGeometry(0.7, 1, 1, 8).rotateX(Math.PI / 2), 'leaf', { in: g, m: { color: '#7E8F55', sheen: 0 } }), prof = [[0, 0], [0.105, 0], [0.135, 0.20], [0.150, 0.20], [0.150, 0.235], [0.135, 0.235], [0.130, 0.205], [0, 0.205]].map(p => new T.Vector2(p[0], p[1])), pot = K.swarm(n, new T.LatheGeometry(prof, 28).rotateX(Math.PI / 2), 'matt', { in: g, m: { color: '#FFFFFF', roughness: 0.8 } });
    const z = new T.Vector3(0, 0, 1), X = new T.Vector3(1, 0, 0), d = new T.Vector3(), q = new T.Quaternion(), q2 = new T.Quaternion(), m = new T.Matrix4(), ax = new T.Vector3(), ay = new T.Vector3(), az = new T.Vector3(), PC = ['#B9653C', '#D8D3C6', '#5E7480', '#A85A38']; let last = ''; g.leaf = lm;
    g.show = (k, wilt) => { const key = k.toFixed(2) + '|' + (wilt || 0).toFixed(2); if (key === last) return; last = key; let a = 0, b = 0, c = 0;
      list.forEach((p, i) => { const full = clamp(k - i, 0, 1); if (full <= 0.004) return; const nl = Math.max(1, Math.round(LV * full)), H = 0.78 + 0.16 * hash(i, 1, 42); pot.at(c, p[0], p[1], p[2]); pot.tint(c++, PC[i % 4]); q.setFromUnitVectors(z, d.set(0.05 * Math.sin(i), 0.05 * Math.cos(i * 2), 1).normalize()); const sh = H * (0.35 + 0.65 * full); st.at(a++, p[0] + 0.025 * Math.sin(i) * sh, p[1] + 0.025 * Math.cos(i * 2) * sh, p[2] + 0.2 + sh / 2, [0.011, 0.011, sh], q);
        for (let j = 0; j < nl; j++) { const f = (j + 0.6) / nl, t = (p[3] || 0) + j * 2.39996 + i, zz = p[2] + 0.2 + sh * lerp(0.30, 1, f), pet = lerp(0.15, 0.05, f), el = lerp(0.35, 1.0, f) - (wilt || 0) * lerp(1.5, 1.7, f), up = lerp(0.6, 1.1, f) - (wilt || 0) * 0.9, bx = p[0] + 0.05 * Math.sin(i) * sh * f, by = p[1] + 0.05 * Math.cos(i * 2) * sh * f, ex = bx + Math.cos(t) * Math.cos(up) * pet, ey = by + Math.sin(t) * Math.cos(up) * pet, ez = zz + Math.sin(up) * pet;
          d.set(ex - bx, ey - by, ez - zz); q.setFromUnitVectors(z, d.normalize()); st.at(a++, (bx + ex) / 2, (by + ey) / 2, (zz + ez) / 2, [0.0045, 0.0045, pet], q); ax.set(Math.cos(t) * Math.cos(el), Math.sin(t) * Math.cos(el), Math.sin(el)); ay.set(-Math.sin(t), Math.cos(t), 0); az.crossVectors(ax, ay); m.makeBasis(ax, ay, az); q2.setFromRotationMatrix(m); lf.at(b, ex, ey, ez, lerp(1.02, 0.72, f) * (0.9 + 0.2 * hash(i, j, 43)), q2); lf.tint(b++, wilt > 0.5 ? '#D9CC93' : ['#FFFFFF', '#E4F2D4', '#F4FBE4'][(i + j) % 3]); } }); st.done(a); lf.done(b); pot.done(c); }; return g;
  };
  /* dots of gas drifting along curved ways from one place to another. ways: [[ax,ay,az, bx,by,bz, lift], …]; .run(share 0…1, phase) */
  A3.drift = (K, n, r, colour, o) => { const sw = K.swarm(n, r, new K.T.MeshBasicMaterial({ color: colour, toneMapped: false }), Object.assign({ seg: 10, cast: false, receive: false }, o)); sw.run = (ways, share, ph) => { const m = ways.length ? Math.round(clamp(share, 0, 1) * n) : 0; for (let i = 0; i < m; i++) { const w = ways[i % ways.length], f = ((hash(i, 1, 44) + ph * (0.8 + 0.4 * hash(i, 2, 44))) % 1 + 1) % 1, e = Math.sin(f * Math.PI), j = k => (hash(i, k, 45) - 0.5); sw.at(i, lerp(w[0], w[3], f) + j(1) * 0.42 * e + 0.05 * e * Math.sin(f * 9 + i), lerp(w[1], w[4], f) + j(2) * 0.42 * e, lerp(w[2], w[5], f) + (w[6] || 0.3) * e * (0.5 + hash(i, 3, 45)) + 0.04 * e * Math.cos(f * 11 + i), Math.min(1, f * 9, (1 - f) * 9)); } sw.done(m); }; return sw; };
  /* four glass columns on a board: what goes into the leaves and what comes out, all in grams on one scale */
  A3.columns = (K, list, max, o) => {
    const g = K.group(o), W = o.w || 1.1, H = o.h || 1.5, n = list.length, h = H * 0.56, r = W * 0.056, z0 = H * 0.30; K.box([W, 0.035, H], 'plastic', { in: g, at: [0, 0.05, H / 2 + 0.03], m: { color: '#E8E4D9', roughness: 0.6 }, bevel: 0.012 }); [-1, 1].forEach(d => { K.box([0.05, 0.42, 0.03], 'castIron', { in: g, at: [d * W * 0.38, 0.05, 0.015], bevel: 0.006 }); }); K.keep(g, 0.01, 0.01, 0.01);
    const X = i => (i + 0.5) / n * W * 0.94 - W * 0.47, S = K.screen(W * 0.97, H * 0.97, { in: g, at: [0, 0.0315, H / 2 + 0.03], rot: [Math.PI / 2, 0, 0], lit: false, clear: true, px: 1024 }), bars = list.map((q, i) => { K.cyl(r * 1.5, 0.03, 'aluminium', { in: g, at: [X(i), -0.012, z0 - 0.03] }); K.vessel([[0, 0], [r, 0.001], [r, h * 1.03]], { in: g, at: [X(i), -0.012, z0], t: 0.004, lip: false }); return K.cyl(r * 0.94, 1, 'gloss', { in: g, at: [X(i), -0.012, z0 + 0.002], bevel: 0, m: { color: q.c, roughness: 0.35 } }); });
    const F = '"IBM Plex Sans",sans-serif'; g.at4 = X; g.z0 = z0; g.hh = h; g.show = V => { V.forEach((v, i) => { bars[i].scale.z = Math.max(0.002, clamp(v / max, 0, 1) * h); bars[i].visible = v > max * 0.002; }); S.paint(V.map(v => Math.round(v)).join(), (x, w, H2) => { const px = v => H2 - v / (H * 0.97) * H2, yb = px(z0 - 0.015), yt = px(z0 + h - 0.015); x.fillStyle = '#2A3442'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + w * 0.062 + 'px ' + F; x.fillText('GOES IN', w * 0.265, H2 * 0.055); x.fillText('COMES OUT', w * 0.735, H2 * 0.055); x.fillStyle = '#8A93A0'; x.fillRect(w * 0.499, H2 * 0.03, 3, H2 * 0.94);
      x.strokeStyle = 'rgba(42,52,66,.35)'; x.lineWidth = 2; for (let k = 0; k <= 5; k++) { const y = yb + (yt - yb) * k / 5; x.beginPath(); x.moveTo(w * 0.02, y); x.lineTo(w * 0.98, y); x.stroke(); } V.forEach((v, i) => { const u = (X(i) / (W * 0.97) + 0.5) * w; x.fillStyle = '#1B2430'; x.font = '700 ' + w * 0.078 + 'px ' + F; x.fillText(Math.round(v) + ' g', u, yb + (H2 - yb) * 0.36, w * 0.235); x.font = '700 ' + w * 0.064 + 'px ' + F; x.fillText(list[i].t, u, yb + (H2 - yb) * 0.70, w * 0.235); }); }); }; return g;
  };

  /* ============================================================
     UNDER THE MICROSCOPE — a thread of Spirogyra: R, L, pitch, width in the lab's own units (1 unit = 50 µm)
     ============================================================ */
  /* the spiral green ribbon, just inside the wall of a cell lying along x. half-width w along x, turned once per pitch */
  A3.ribbonGeo = (T, o) => { const P = [], C = [], I = [], n = Math.ceil(o.L / o.pitch * 90), m = 10, c0 = new T.Color('#2E7F2C'), c1 = new T.Color('#5FB347'), c = new T.Color(); for (let i = 0; i <= n; i++) { const x = -o.L / 2 + o.L * i / n, a = TAU * x / o.pitch + o.phase, fray = 0.10 * Math.sin(i * 0.63) + 0.07 * Math.sin(i * 1.31 + 1) + 0.05 * Math.sin(i * 2.9); for (let j = 0; j <= m; j++) { const t = j / m * 2 - 1, u = x + t * o.w * (1 + fray * (t > 0 ? 1 : -1)), r = o.R - 0.028 * o.R * (1 - t * t) * 2.2 + 0.012 * o.R * Math.sin(t * 9 + i * 0.4); if (Math.abs(u) > o.L / 2) { P.push(clamp(u, -o.L / 2, o.L / 2), Math.cos(a) * r, Math.sin(a) * r); } else P.push(u, Math.cos(a) * r, Math.sin(a) * r); c.copy(c0).lerp(c1, 0.35 + 0.5 * (1 - Math.abs(t)) + 0.25 * (noise(i * 0.35, j * 0.8, 51) - 0.5)); C.push(c.r, c.g, c.b); if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + m + 1, q + 1, q + 1, q + m + 1, q + m + 2); } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  /* o: R, L, pitch, w, phase, cells (how many along the thread), kind 'living' | 'boiled' | 'onion' */
  A3.thread = (K, o) => {
    const T = K.T, g = K.group(o), N = o.cells || 3, R = o.R, L = o.L, dead = o.kind === 'boiled', onion = o.kind === 'onion', wall = K.mat('glass', { color: onion ? '#F3E6D6' : '#D9F0DC', opacity: 0.055, side: T.DoubleSide, userData: { rim: 0.55 } });
    K.mesh(new T.CylinderGeometry(R, R, L * N, 72, 1, true).rotateZ(Math.PI / 2), wall, { in: g, order: 6, cast: false }); K.mesh(new T.CylinderGeometry(R * 1.045, R * 1.045, L * N, 72, 1, true).rotateZ(Math.PI / 2), K.mat('glass', { color: '#EAF7EC', opacity: 0.03, userData: { rim: 0.35 } }), { in: g, order: 7, cast: false });
    for (let i = 0; i <= N; i++) K.mesh(new T.CylinderGeometry(R, R, R * 0.035, 64).rotateZ(Math.PI / 2), K.mat('glass', { color: '#E6F5E2', opacity: 0.16 }), { in: g, at: [(i - N / 2) * L, 0, 0], order: 5, cast: false });
    for (let k = 0; k < N; k++) { const x0 = (k - (N - 1) / 2) * L, cg = K.group({ in: g, at: [x0, 0, 0] });
      if (!onion) { const m = K.mesh(A3.ribbonGeo(T, { R: R * 0.93, L: L * 0.97, pitch: o.pitch, w: o.w, phase: o.phase }), new T.MeshPhysicalMaterial({ vertexColors: true, color: dead ? '#C8B27A' : '#FFFFFF', roughness: 0.45, clearcoat: 0.3, side: T.DoubleSide }), { in: cg }); if (k === (N - 1) / 2) g.ribbon = m;
        const np = Math.round(L / o.pitch * 7), py = K.swarm(np, R * 0.052, 'gloss', { in: cg, m: { color: dead ? '#D8CBA4' : '#A9D98A', roughness: 0.3 } }); for (let i = 0; i < np; i++) { const x = (-0.47 + 0.94 * (i + 0.5) / np) * L, a = TAU * x / o.pitch + o.phase; py.at(i, x, Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88); } py.done(); }
      const nx = onion ? L * 0.22 : L * 0.04, ny = onion ? -R * 0.62 : 0, nu = K.blob(R * 0.20, (x, y, z) => 1 + 0.06 * Math.sin(4 * x + 3 * y) , 'gloss', { in: cg, at: [nx, ny, 0], m: { color: onion ? '#C9A24E' : '#D9CDB0', transparent: true, opacity: 0.86, roughness: 0.3 }, order: 3, cast: false }); K.sphere(R * 0.075, 'gloss', { in: cg, at: [nx, ny, 0], m: { color: '#8A6A44' }, seg: 20 }); if (!onion) for (let i = 0; i < 9; i++) { const a = i * 2.4, e = (hash(i, 1, 52) - 0.5) * 1.6; K.tube([[nx, 0, 0], [nx + e * R * 0.5, Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45], [nx + e * R, Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88]], R * 0.010, 'liquid', { in: cg, m: { color: '#DFF0D8', opacity: 0.5 }, steps: 10, seg: 6, order: 3 }); } }
    return g;
  };
  /* a swimming bacterium 3 µm long; the swarm takes [x, y, z, heading, pitch] */
  A3.bacteria = (K, n, len, o) => { const T = K.T, sw = K.swarm(n, new T.CapsuleGeometry(len * 0.17, len * 0.60, 4, 10).rotateZ(Math.PI / 2), 'gloss', Object.assign({ m: { color: '#FFFFFF', roughness: 0.25, emissive: '#7FA6C8', emissiveIntensity: 0.25 }, cast: false }, o)), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'ZYX'); sw.put = (i, x, y, z, h, p, awake) => { e.set(0, p, h); q.setFromEuler(e); sw.at(i, x, y, z, 1, q); sw.tint(i, awake ? '#FFF3C4' : '#8A9BB0'); }; return sw; };
  /* the colour the eye sees for light of nm */
  A3.nmColour = nm => { let r = 0, g = 0, b = 0; if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else r = 1; const f = nm < 420 ? 0.45 + 0.55 * (nm - 380) / 40 : nm > 680 ? 0.45 + 0.55 * clamp((740 - nm) / 60, 0, 1) : 1, h = v => ('0' + Math.round(255 * Math.pow(clamp(v, 0, 1) * f, 0.8)).toString(16)).slice(-2); return '#' + h(r) + h(g) + h(b); };

  /* ============================================================
     STANDING INSIDE A LEAF — 1 unit = 50 µm. The floor is the leaf's lower skin with one pore in it; green cells
     hang above and stand round; the front is cut away
     ============================================================ */
  A3.leafCave = (K, o) => {
    const T = K.T, g = K.group(o), cells = [], add = (x, y, z, rx, ry, rz) => cells.push([x, y, z, rx, ry, rz]);
    // palisade: tall cells in two rows from the ceiling; spongy cells: rounded, leaving air between
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const x = -1.92 + i * 0.48 + (j % 2) * 0.24 + 0.05 * (hash(i, j, 61) - 0.5); add(x, 0.05 + j * 0.44, 1.74 + 0.10 * hash(i, j, 62), 0.205, 0.205, 0.62); }
    [[-1.62, 0.55, 0.74, .34, .30, .27], [-1.86, 0.02, 0.36, .30, .30, .25], [-1.05, 1.00, 0.80, .33, .28, .25], [-1.25, 0.85, 0.30, .34, .28, .24], [-0.42, 1.22, 0.62, .30, .26, .28], [0.30, 1.25, 0.82, .32, .26, .24], [0.45, 1.20, 0.28, .30, .26, .22], [1.02, 0.98, 0.62, .30, .28, .30], [1.58, 0.62, 0.82, .33, .30, .24], [1.42, 0.72, 0.28, .32, .28, .23], [1.90, 0.02, 0.38, .28, .30, .27], [-0.36, 1.18, 0.20, .28, .24, .18]].forEach(c => add(...c));
    const wall = K.mat('glass', { color: '#CDE9B8', opacity: 0.10, side: T.FrontSide, userData: { rim: 0.55 } }), pal = new T.CapsuleGeometry(1, 1.6, 10, 28).rotateX(Math.PI / 2).scale(1, 1, 1 / 1.8), W = K.swarm(cells.length, new T.SphereGeometry(1, 28, 18), wall, { in: g, order: 6, cast: false }), W2 = K.swarm(27, pal, wall, { in: g, order: 6, cast: false }); let a = 0, b = 0; cells.forEach((c, i) => { if (i < 27) W2.at(a++, c[0], c[1], c[2], [c[3], c[4], c[5]]); else W.at(b++, c[0], c[1], c[2], [c[3], c[4], c[5]]); }); W2.done(a); W.done(b);
    // the green bodies, pressed against the wall of each cell
    const list = []; cells.forEach((c, i) => { const tall = i < 27, n = tall ? 46 : 34; for (let k = 0; k < n; k++) { const v = (k + 0.5) / n * 2 - 1, t = k * 2.39996 + i, q = Math.sqrt(1 - v * v), e = tall ? Math.pow(q, 0.45) : q, z = tall ? v * 0.93 : v; if (hash(i, k, 63) < 0.08) continue; const nx = Math.cos(t) * e, ny = Math.sin(t) * e, nz = tall ? v * v * v : z; list.push([c[0] + nx * c[3] * 0.80, c[1] + ny * c[4] * 0.80, c[2] + z * c[5] * 0.84, nx, ny, nz, hash(i, k, 64), i]); } });
    const ch = K.swarm(list.length, new T.SphereGeometry(1, 14, 10), new T.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.42, clearcoat: 0.35 }), { in: g }), st = K.swarm(list.length, new T.SphereGeometry(1, 8, 6), 'ceramic', { in: g, m: { color: '#FFF6DC' }, cast: false }), q = new T.Quaternion(), zz = new T.Vector3(0, 0, 1), d = new T.Vector3(); g.n = list.length; g.list = list; const CC = 0.062;
    list.forEach((p, i) => { q.setFromUnitVectors(zz, d.set(p[3], p[4], p[5]).normalize()); ch.at(i, p[0], p[1], p[2], [CC, CC * 0.92, CC * 0.42], q); }); ch.done();
    // the floor: skin cells like jigsaw pieces, with a hole left for the pore
    const c = canvas(1024, 768), x = c.getContext('2d'), PT = []; for (let i = 0; i < 46; i++) PT.push([hash(i, 1, 65) * 1024, hash(i, 2, 65) * 768, hash(i, 3, 65)]); const im = x.createImageData(1024, 768); for (let j = 0; j < 768; j++) for (let i = 0; i < 1024; i++) { const X = i + 26 * Math.sin(j * 0.036 + 1.5 * Math.sin(i * 0.02)), Y = j + 26 * Math.sin(i * 0.034 + 1); let u = 1e9, v = 1e9, k = 0; for (let m = 0; m < 46; m++) { const e = (PT[m][0] - X) ** 2 + (PT[m][1] - Y) ** 2; if (e < u) { v = u; u = e; k = m; } else if (e < v) v = e; } const e = Math.sqrt(v) - Math.sqrt(u), w = sm(9, 1, e), h = 0.86 + 0.18 * sm(80, 0, Math.sqrt(u)), t = PT[k][2] * 14, n = (j * 1024 + i) * 4; im.data[n] = lerp(150 + t, 206, w) * h; im.data[n + 1] = lerp(182 + t, 226, w) * h; im.data[n + 2] = lerp(118 + t, 168, w) * h; im.data[n + 3] = 255; } x.putImageData(im, 0, 0);
    const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx); const fl = new T.PlaneGeometry(4.6, 3.0, 230, 150), P = fl.attributes.position, idx = fl.index.array, keep = []; for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i) + 0.55, r = Math.hypot(X / 0.30, Y / 0.44); P.setZ(i, 0.035 * fbm(X * 2.2 + 5, Y * 2.2, 3, 66) + 0.05 * Math.exp(-Math.pow((r - 1.0) * 2.4, 2))); } for (let i = 0; i < idx.length; i += 3) { const I = [idx[i], idx[i + 1], idx[i + 2]]; if (I.some(k => Math.hypot(P.getX(k) / 0.175, (P.getY(k) + 0.55) / 0.375) < 1)) continue; keep.push(...I); } fl.setIndex(keep); fl.computeVertexNormals();
    K.mesh(fl, 'gloss', { in: g, at: [0, 0.35, 0], m: { color: '#FFFFFF', map: tx, roughness: 0.42, clearcoat: 0.5, side: T.DoubleSide } }); g.pore = [0, -0.20, 0.03]; K.box([4.6, 0.05, 0.10], 'gloss', { in: g, at: [0, -1.13, -0.03], m: { color: '#A9C98C', roughness: 0.5 }, bevel: 0.02 });
    // two guard cells: sausages joined at their ends, which bow apart as they fill with water
    const NP = 26, NS = 16, mk = sgn => { const ge = new T.BufferGeometry(), pp = new Float32Array((NP + 1) * (NS + 1) * 3), I = []; for (let i = 0; i < NP; i++) for (let j = 0; j < NS; j++) { const u = i * (NS + 1) + j; sgn > 0 ? I.push(u, u + 1, u + NS + 1, u + 1, u + NS + 2, u + NS + 1) : I.push(u, u + NS + 1, u + 1, u + 1, u + NS + 1, u + NS + 2); } ge.setAttribute('position', new T.BufferAttribute(pp, 3)); ge.setIndex(I); const m = K.mesh(ge, 'gloss', { in: g, m: { color: '#7DBB5C', roughness: 0.32, clearcoat: 0.6, side: T.DoubleSide } }); m.frustumCulled = false; m.shape = w => { for (let i = 0; i <= NP; i++) { const v = i / NP * 2 - 1, bow = 1 - v * v, r = 0.118 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v), 5)), 0.5) * (0.86 + 0.16 * w), cx = sgn * (0.108 * (0.55 + 0.45 * bow) * (0.86 + 0.16 * w) + w * 0.100 * bow), cy = g.pore[1] + v * 0.40; for (let j = 0; j <= NS; j++) { const t = j / NS * TAU, k = (i * (NS + 1) + j) * 3; pp[k] = cx + Math.cos(t) * r; pp[k + 1] = cy; pp[k + 2] = 0.055 + Math.sin(t) * r * 0.95; } } ge.attributes.position.needsUpdate = true; ge.computeVertexNormals(); }; return m; };
    const G1 = mk(1), G2 = mk(-1), gch = K.swarm(20, new T.SphereGeometry(1, 12, 8), 'gloss', { in: g, m: { color: '#2F7E2E' }, cast: false }); let lw = -1; g.open = um => { const w = clamp(um / 10, 0, 1); if (Math.abs(w - lw) < 0.004) return; lw = w; G1.shape(w); G2.shape(w); for (let i = 0; i < 20; i++) { const s = i % 2 ? 1 : -1, v = ((i >> 1) + 0.5) / 10 * 1.5 - 0.75, bow = 1 - v * v; gch.at(i, s * (0.108 * (0.55 + 0.45 * bow) + w * 0.100 * bow + 0.03 * Math.sin(i * 3)), g.pore[1] + v * 0.40, 0.055 + 0.105, [0.026, 0.030, 0.012]); } gch.done(); };
    /* work 0…1: the share of green bodies that have both light and CO₂; lit: how bright the light is; grain: how much starch */
    const c0 = new T.Color('#1D4A1E'), c1 = new T.Color('#4FA83A'), c2 = new T.Color('#D6FF6A'), cc = new T.Color(); let lk = '';
    g.show = (work, lit, grain) => { const key = work.toFixed(2) + lit.toFixed(2) + grain.toFixed(2); if (key === lk) return; lk = key; list.forEach((p, i) => { const on = p[6] < work, up = clamp(0.35 + p[2] / 2.4, 0, 1), L = Math.pow(clamp(lit, 0, 1), 0.45) * up; cc.copy(c0).lerp(c1, 0.15 + 0.85 * L); if (on) cc.lerp(c2, 0.62).multiplyScalar(1.35); ch.setColorAt(i, cc); const s = on ? 0.030 * Math.cbrt(clamp(grain * (0.6 + 0.8 * hash(i, 4, 64)), 0, 1)) : 0; st.at(i, p[0] + p[3] * 0.022, p[1] + p[4] * 0.022, p[2] + p[5] * 0.022, Math.max(1e-5, s)); }); ch.instanceColor.needsUpdate = true; st.done(); };
    return g;
  };
  /* ============================================================
     A TWO-PAN BALANCE. s = height of the beam. .tip(-1…1) (+ = right pan down); .pan = [left, right] groups to stand things in
     ============================================================ */
  A3.balance2 = (K, o) => {
    const g = K.group(o), s = o.s || 1, w = (o.w || 1.1) * s, col = o.m || 'brass', dark = o.base || 'wood'; K.box([w * 0.62, 0.30 * s, 0.05 * s], dark, { in: g, at: [0, 0, 0.025 * s], bevel: 0.012 * s }); K.lathe([[0, 0], [0.055, 0], [0.050, 0.02], [0.026, 0.06], [0.019, 0.14], [0.026, 0.18], [0.017, 0.24], [0.014, 0.86], [0.024, 0.90], [0.024, 0.95], [0, 0.97]].map(p => [p[0] * s, p[1] * s]), col, { in: g, at: [0, 0, 0.05 * s] });
    const zB = 0.965 * s, beam = K.group({ in: g, at: [0, -0.035 * s, zB] }); K.extrude([[-w / 2, -0.010 * s], [-w * 0.28, -0.022 * s], [0, -0.034 * s], [w * 0.28, -0.022 * s], [w / 2, -0.010 * s], [w / 2, 0.012 * s], [w * 0.28, 0.018 * s], [0, 0.036 * s], [-w * 0.28, 0.018 * s], [-w / 2, 0.012 * s]], 0.022 * s, col, { in: beam, rot: [Math.PI / 2, 0, 0], at: [0, 0.011 * s, 0], bevel: 0.003 * s }); K.cyl(0.026 * s, 0.05 * s, 'chrome', { in: beam, at: [0, 0.025 * s, 0], dir: [0, -1, 0] }); K.rod([0, -0.01 * s, -0.02 * s], [0, -0.01 * s, -0.40 * s], 0.0042 * s, 'castIron', { in: beam });
    const sc = K.box([0.20 * s, 0.006 * s, 0.05 * s], 'ceramic', { in: g, at: [0, -0.024 * s, 0.56 * s], bevel: 0.002 * s }); [-2, -1, 0, 1, 2].forEach(i => K.box([0.004 * s, 0.004 * s, (i ? 0.018 : 0.030) * s], 'plastic', { in: g, at: [i * 0.035 * s, -0.028 * s, 0.565 * s], m: { color: '#222' }, bevel: 0 })); g.pan = []; const hang = (o.hang || 0.62) * s, pr = (o.pr || 0.20) * s; [-1, 1].forEach(d => { const h = K.group({ in: g }); g.pan.push(h); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; K.rod([0, 0, 0], [Math.cos(a) * pr * 0.94, Math.sin(a) * pr * 0.94, -hang], 0.0032 * s, 'castIron', { in: h, cast: false }); } K.lathe([[0, -0.012], [0.80, -0.008], [1, 0.030], [1.03, 0.034], [0.98, 0.026], [0.79, -0.002], [0, -0.004]].map(p => [p[0] * pr, p[1] * s - hang]), col, { in: h }); h.floor = -hang - 0.004 * s; });
    g.tip = t => { const a = clamp(t, -1, 1) * 0.16; beam.rotation.y = a; [-1, 1].forEach((d, i) => { g.pan[i].position.set(d * w / 2 * Math.cos(a), -0.035 * s, zB - d * w / 2 * Math.sin(a)); }); }; g.tip(0); return g;
  };

  /* ============================================================
     THE GARDEN OF 1648
     ============================================================ */
  /* a half-barrel of staves and iron hoops, a wedge of its front taken out to show the soil. .soil(0…1 how full), .roots(k) */
  A3.tub = (K, r, h, o) => {
    const T = K.T, g = K.group(o), c = canvas(1024, 256), x = c.getContext('2d'); for (let i = 0; i < 26; i++) { const v = 0.8 + 0.35 * hash(i, 1, 71); x.fillStyle = `rgb(${134 * v | 0},${92 * v | 0},${56 * v | 0})`; x.fillRect(i * 1024 / 26, 0, 40, 256); x.fillStyle = 'rgba(30,16,6,.75)'; x.fillRect(i * 1024 / 26, 0, 3, 256); for (let k = 0; k < 14; k++) { x.fillStyle = 'rgba(50,28,12,.20)'; x.fillRect(i * 1024 / 26 + 4 + hash(i, k, 72) * 32, 0, 1.5, 256); } } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; K.sc.trash.push(t);
    const gap = o.cut === false ? 0 : 1.7, lat = (P, m, mm) => { const q = new T.LatheGeometry(P.map(v => new T.Vector2(v[0], v[1])), 72, gap / 2, TAU - gap); q.rotateX(Math.PI / 2); return K.mesh(q, m, { in: g, m: Object.assign({ side: T.DoubleSide }, mm) }); };
    lat([[r * 0.86, 0], [r * 1.02, h * 0.5], [r, h], [r * 0.94, h], [r * 0.95, h * 0.5], [r * 0.80, 0.02]], 'matt', { map: t, color: '#FFFFFF', roughness: 0.8 }); [0.16, 0.82].forEach(k => { const rr = r * (k < 0.5 ? 0.945 : 1.012); lat([[rr, h * k], [rr + 0.012, h * k + 0.004], [rr + 0.012, h * k + 0.045], [rr, h * k + 0.05]], 'castIron', {}); }); g.children.forEach(m => { m.rotation.z = 0; });
    K.cyl(r * 0.86, 0.02, 'wood', { in: g }); const so = K.lathe([[0, 0.02], [r * 0.80, 0.02], [r * 0.945, h * 0.5], [r * 0.93, h * 0.90], [r * 0.5, h * 0.925], [0, h * 0.93]], 'soil', { in: g }); so.material.map = so.material.map.clone(); so.material.map.repeat.set(4, 2); so.material.map.needsUpdate = true; K.sc.trash.push(so.material.map); g.soilMesh = so; g.top = h * 0.92;
    const rt = K.group({ in: g }); g.rootG = rt; for (let i = 0; i < 26; i++) { const a = -Math.PI / 2 + (hash(i, 1, 73) - 0.5) * 1.6, P = [[0.03 * Math.cos(a), 0.03 * Math.sin(a), h * 0.90]]; let q = 0.25, z = h * 0.86; for (let k = 1; k < 6; k++) { q = Math.min(0.955, q + 0.25); z -= h * (0.07 + 0.11 * hash(i, k, 74)); const rr = r * (z > h * 0.5 ? 0.945 : lerp(0.80, 0.945, z / (h * 0.5))) * q + (q > 0.94 ? 0.012 : 0), b = a + (hash(i, k, 75) - 0.5) * 0.5 * k * 0.4; P.push([Math.cos(b) * rr, Math.sin(b) * rr, Math.max(0.04, z)]); } K.tube(P, 0.007 - 0.0035 * hash(i, 9, 73), 'matt', { in: rt, m: { color: '#D9C39A', roughness: 0.8 }, steps: 22, seg: 6 }); }
    const cov = K.group({ in: g }); g.cover = cov; const lid = new T.Shape(); lid.absarc(0, 0, r * 1.03, 0, TAU); const ho = new T.Path(); ho.absarc(0, 0, 0.075, 0, TAU, true); lid.holes.push(ho); for (let k = 0; k < 40; k++) { const a = k * 2.39996, d = r * Math.sqrt((k + 4) / 46) * 0.96; if (d < 0.11) continue; const q = new T.Path(); q.absarc(Math.cos(a) * d, Math.sin(a) * d, 0.012, 0, TAU, true); lid.holes.push(q); } K.mesh(new T.ExtrudeGeometry(lid, { depth: 0.008, bevelEnabled: false, curveSegments: 20 }), 'steel', { in: cov, at: [0, 0, h + 0.002], m: { roughness: 0.38 } });
    return g;
  };
  /* an oak rain barrel on trestles with a brass tap; .flow(0…1, t) runs water from the tap into a leather hose's rose */
  A3.rainBarrel = (K, o) => { const g = K.group(o), r = 0.36, L = 0.92, z = 0.86; K.lathe([[0, 0], [r * 0.80, 0], [r * 0.90, L * 0.16], [r, L * 0.5], [r * 0.90, L * 0.84], [r * 0.80, L], [0, L]], 'wood', { in: g, at: [0, L / 2, z], dir: [0, -1, 0], m: { color: '#C08A5A' } }); [0.05, 0.24, 0.70, 0.90].forEach(k => { const q = r * (0.80 + 0.205 * Math.sin(Math.PI * k)); K.lathe([[q, 0], [q + 0.010, 0.002], [q + 0.010, 0.045], [q, 0.047]], 'castIron', { in: g, at: [0, L / 2 - k * L, z], dir: [0, -1, 0] }); }); [-0.28, 0.28].forEach(y => { K.box([0.62, 0.07, 0.07], 'wood', { in: g, at: [0, y, z - r - 0.0], m: { color: '#8A6742' } }); [-1, 1].forEach(d => K.rod([d * 0.22, y, z - r], [d * 0.34, y, 0], 0.035, 'wood', { in: g, m: { color: '#8A6742' } })); });
    K.rod([0, -L / 2, z - 0.20], [0, -L / 2 - 0.16, z - 0.20], 0.022, 'brass', { in: g }); K.rod([0, -L / 2 - 0.13, z - 0.20], [0, -L / 2 - 0.13, z - 0.28], 0.018, 'brass', { in: g }); const key = K.box([0.15, 0.02, 0.028], 'brass', { in: g, at: [0, -L / 2 - 0.09, z - 0.155], bevel: 0.008 }); g.tap = [0, -L / 2 - 0.13, z - 0.29]; g.key = key; return g; };
  /* a timber jib crane: post at `at`, arm of length a at height h. .swing(angle), .hook(z) */
  A3.jib = (K, h, a, o) => { const g = K.group(o), w = { m: { color: '#A07A4E' } }; K.box([0.14, 0.14, h + 0.1], 'wood', { in: g, at: [0, 0, h / 2], ...w, bevel: 0.012 }); K.box([0.62, 0.16, 0.12], 'wood', { in: g, at: [0, 0, 0.06], ...w }); K.box([0.16, 0.62, 0.12], 'wood', { in: g, at: [0, 0, 0.06], ...w }); const s = K.group({ in: g }); K.box([a + 0.2, 0.10, 0.12], 'wood', { in: s, at: [a / 2 - 0.02, 0, h], ...w, bevel: 0.012 }); K.rod([0.05, 0, h - 0.75], [a * 0.62, 0, h - 0.05], 0.040, 'wood', { in: s, ...w }); K.cyl(0.075, 0.04, 'castIron', { in: s, at: [a, 0.02, h - 0.12], dir: [0, -1, 0] }); const rope = K.cyl(0.011, 1, 'matt', { in: s, bevel: 0, m: { color: '#CDB68A' } }), hk = K.group({ in: s }); K.tube([[0, 0, 0.10], [0, 0, 0.02], [0.045, 0, -0.03], [0.02, 0, -0.075], [-0.03, 0, -0.05]], 0.012, 'castIron', { in: hk }); g.swing = q => { s.rotation.z = q; }; g.hook = z => { hk.position.set(a, 0, z); rope.position.set(a, 0, z + 0.08); rope.scale.z = Math.max(0.01, h - 0.15 - z - 0.08); }; g.hook(1); return g; };
  /* brass weights in a heap that adds up to kg (20, 10, 5, 2, 1, 0.5 kg …) standing round `at` */
  A3.weights = (K, o) => { const T = K.T, g = K.group(o), KG = [20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05], P = [[0, 0], [1, 0], [1, 1.25], [0.94, 1.32], [0.30, 1.36], [0.24, 1.55], [0.40, 1.68], [0.42, 1.86], [0.26, 1.98], [0, 2.0]].map(p => new T.Vector2(p[0], p[1])), sw = K.swarm(24, new T.LatheGeometry(P, 30).rotateX(Math.PI / 2), 'brass', { in: g }); let last = -1; g.show = kg => { kg = Math.round(kg * 20) / 20; if (kg === last) return; last = kg; let n = 0, q = kg, a = 0; KG.forEach(k => { while (q >= k - 1e-6 && n < 24) { q -= k; const r = Math.cbrt(k * 1000 / 8.5 / 3.6) / 100 * 1.35, d = n === 0 ? 0 : (o.r || 0.3) * (n % 2 ? 0.55 : 0.80); a += 2.39996; sw.at(n++, Math.cos(a) * d, Math.sin(a) * d, 0, r); } }); sw.done(n); }; return g; };

  /* ============================================================
     THE FAIR TEST — a glass chamber with a plant whose roots can be seen
     ============================================================ */
  /* a seedling that grows. .grow(k 0…1, green 0…1): its height, leaves and roots; root: 'soil' | 'minerals' | 'plain' | 'dry' */
  A3.seedling = (K, o) => {
    const T = K.T, g = K.group(o), H = o.h || 0.34, L = o.L || 0.15, N = 12, z0 = o.z0 || 0, leaf = K.mat('leaf', { color: '#FFFFFF', map: A3.leafTex(T, 'green'), roughness: 0.45, clearcoat: 0.22, envMapIntensity: 0.75 }), stem = K.mat('leaf', { color: '#86AE58', roughness: 0.55, sheen: 0 }), geo = A3.leafGeo(T, 'broad', L, 0.40, 26, 6), W = [], st = K.cyl(0.0052, 1, stem, { in: g, at: [0, 0, z0], bevel: 0, r2: 0.0034 }); g.leaf = leaf;
    for (let i = 0; i < N; i++) { const hub = K.group({ in: g }); hub.rotation.z = i * 2.39996 + (o.turn || 0); const ar = K.group({ in: hub }); K.tube([[0, 0, 0], [L * 0.22, 0, L * 0.16], [L * 0.40, 0, L * 0.22]], 0.0019, stem, { in: ar, steps: 10, seg: 6 }); const m = K.mesh(geo, leaf, { in: ar, at: [L * 0.40, 0, L * 0.22] }); W.push([hub, ar, m]); }
    const R = K.group({ in: g, at: [0, 0, z0] }), rd = o.rd || 0.2, rr = o.rr || 0.055, rm = K.mat('matt', { color: o.rootColour || '#F4EFE0', roughness: 0.6 }); for (let i = 0; i < 34; i++) { const a = i * 2.39996, P = [[0, 0, 0]]; let q = 0; for (let k = 1; k < 7; k++) { q = Math.min(1, q + 0.10 + 0.22 * hash(i, k, 81)); const b = a + (hash(i, k, 82) - 0.5) * 1.1; P.push([Math.cos(b) * q * rr, Math.sin(b) * q * rr, -rd * k / 6 * (0.55 + 0.45 * hash(i, 7, 83)) + 0.006 * hash(i, k, 84)]); } K.tube(P, 0.0013 - 0.0006 * hash(i, 8, 81), rm, { in: R, steps: 20, seg: 5 }); } g.roots = R;
    g.grow = (k, green) => { const h = H * (0.14 + 0.86 * Math.pow(k, 0.62)), n = 3 + (N - 3) * Math.pow(k, 0.55); st.scale.set(0.4 + 0.6 * Math.sqrt(k), 0.4 + 0.6 * Math.sqrt(k), h); W.forEach((w, i) => { const full = clamp(n - i, 0, 1); w[0].visible = full > 0.02; const f = Math.min(1, (i + 0.8) / n); w[0].position.set(0, 0, z0 + h * lerp(0.30, 1.0, f)); w[1].scale.setScalar(Math.max(0.01, full * (0.26 + 0.74 * Math.pow(k, 0.42)) * lerp(1.05, 0.66, f * f))); w[1].rotation.y = -lerp(0.05, 0.75, f) + (1 - green) * 0.7; }); leaf.color.setRGB(lerp(1.5, 1, green), lerp(1.25, 1, green), lerp(0.75, 1, green)); const q = 0.25 + 0.75 * Math.pow(k, 0.5); R.scale.set(q, q, q); }; g.grow(0, 1); return g;
  };
})();
