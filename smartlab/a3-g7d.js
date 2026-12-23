/* ============================================================
   GRADE 7 · UNIT D — the living things and places of its labs, in GL3
   window.A3_7D

   Animals are SCULPTED: a body is a handful of tapered capsules melted into one another
   (a smooth union of signed distances), turned into one skin by surface nets, with its own
   colours painted on the skin. One animal is then one geometry, so a herd of hundreds is
   one draw call; legs, tails and necks move in the vertex shader (attributes sw and hd).
   Nothing here touches window.GL3 or three until a stage is drawn.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_7D = window.A3_7D || {};
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hash = (i, j) => { let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, j), hash(i + 1, j), a), lerp(hash(i, j + 1), hash(i + 1, j + 1), a), b); };
  const fbm = (x, y, n) => { let s = 0, a = .5, t = 0; for (let k = 0; k < (n || 4); k++) { s += a * noise(x, y); t += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 + 9.2; } return s / t; };
  const hex = c => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255];
  const lin = c => c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
  const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  Object.assign(A3, { rng, noise, fbm, smooth, hex, mixc });

  /* ---------------- sculpt ----------------
     parts: { a:[x,y,z], b:[x,y,z], r, r2, k (melt radius), c:'#hex', flat (squash across y), leg:+1|-1, both (mirror in y) }
     o: { cell, k, paint(x,y,z,rgb) → rgb, hip } → BufferGeometry with position, normal, color, sw (gait), hd (head share) */
  const CACHE = {};
  A3.sculpt = (T, key, parts, o) => {
    if (CACHE[key]) return CACHE[key]; o = o || {};
    const P = []; parts.forEach(p => { const q = s => ({ a: [p.a[0], p.a[1] * s, p.a[2]], d: [(p.b || p.a)[0] - p.a[0], ((p.b || p.a)[1] - p.a[1]) * s, (p.b || p.a)[2] - p.a[2]], r: p.r, r2: p.r2 == null ? p.r : p.r2, k: p.k == null ? (o.k || .06) : p.k, c: hex(p.c || '#A08060'), f: p.flat || 1, leg: p.leg ? p.leg * s : 0, head: p.head || 0, ll: 0 }); P.push(q(1)); if (p.both) P.push(q(-1)); });
    P.forEach(p => { p.ll = p.d[0] * p.d[0] + p.d[1] * p.d[1] + p.d[2] * p.d[2] || 1e-9; });
    const one = (p, x, y, z) => { const X = x - p.a[0], Y = (y - p.a[1]), Z = z - p.a[2], h = clamp((X * p.d[0] + Y * p.d[1] + Z * p.d[2]) / p.ll, 0, 1), u = X - p.d[0] * h, v = (Y - p.d[1] * h) / p.f, w = Z - p.d[2] * h; return (Math.sqrt(u * u + v * v + w * w) - (p.r + (p.r2 - p.r) * h)) * Math.min(1, p.f); };
    const sd = (x, y, z) => { let d = 1e9; for (let i = 0; i < P.length; i++) { const p = P[i], e = one(p, x, y, z), k = p.k; if (d > 1e8) { d = e; continue; } const h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return d; };
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; P.forEach(p => { const R = Math.max(p.r, p.r2) * 1.08 + .01 * (o.size || 1); for (let i = 0; i < 3; i++) { const f = i === 1 ? Math.max(1, p.f) : 1; lo[i] = Math.min(lo[i], p.a[i] - R * f, p.a[i] + p.d[i] - R * f); hi[i] = Math.max(hi[i], p.a[i] + R * f, p.a[i] + p.d[i] + R * f); } });
    const c = o.cell, n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / c) + 3), org = lo.map(v => v - c), nx = n[0], ny = n[1], nz = n[2], F = new Float32Array(nx * ny * nz).fill(9), id = (i, j, k) => i + nx * (j + ny * k), B = 4, br = B * c * .9;
    for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) { const d = sd(org[0] + (i + 1.5) * c, org[1] + (j + 1.5) * c, org[2] + (k + 1.5) * c); if (Math.abs(d) > br * 1.6) { if (d < 0) for (let K = k; K < Math.min(nz, k + B); K++) for (let J = j; J < Math.min(ny, j + B); J++) for (let I = i; I < Math.min(nx, i + B); I++) F[id(I, J, K)] = -9; continue; } for (let K = k; K < Math.min(nz, k + B); K++) for (let J = j; J < Math.min(ny, j + B); J++) for (let I = i; I < Math.min(nx, i + B); I++) F[id(I, J, K)] = sd(org[0] + I * c, org[1] + J * c, org[2] + K * c); }
    const vi = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const v = [0, 1, 2, 3, 4, 5, 6, 7].map(q => F[id(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]); let m = 0; v.forEach((x, q) => { if (x < 0) m |= 1 << q; }); if (m === 0 || m === 255) continue;
      let sx = 0, sy = 0, sz = 0, s = 0; E.forEach(([a, b]) => { if ((v[a] < 0) === (v[b] < 0)) return; const t = v[a] / (v[a] - v[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; s++; });
      vi[id(i, j, k)] = pos.length / 3; pos.push(org[0] + (i + sx / s) * c, org[1] + (j + sy / s) * c, org[2] + (k + sz / s) * c);
    }
    const quad = (a, b, d, e, f) => { if (a < 0 || b < 0 || d < 0 || e < 0) return; f ? idx.push(a, b, d, a, d, e) : idx.push(a, d, b, a, e, d); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = F[id(i, j, k)] < 0; if (a !== F[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], a); if (a !== F[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], a); if (a !== F[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], a); }
    const N = pos.length / 3, nor = new Float32Array(N * 3), col = new Float32Array(N * 3), sw = new Float32Array(N), hd = new Float32Array(N), e = c * .35;
    for (let i = 0; i < N; i++) {
      let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; for (let q = 0; q < 2; q++) { const d = sd(x, y, z), gx = sd(x + e, y, z) - sd(x - e, y, z), gy = sd(x, y + e, z) - sd(x, y - e, z), gz = sd(x, y, z + e) - sd(x, y, z - e), l = Math.hypot(gx, gy, gz) || 1; if (q === 0) { const s = clamp(d, -c, c) * .8; x -= gx / l * s; y -= gy / l * s; z -= gz / l * s; } else { nor[i * 3] = gx / l; nor[i * 3 + 1] = gy / l; nor[i * 3 + 2] = gz / l; } }
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; let w = 0, C = [0, 0, 0], L = 0, H = 0; P.forEach(p => { const q = Math.exp(-Math.max(0, one(p, x, y, z)) / (o.blend || .018)); w += q; C = [C[0] + p.c[0] * q, C[1] + p.c[1] * q, C[2] + p.c[2] * q]; L += p.leg * q; H += p.head * q; }); C = C.map(v => v / w); if (o.paint) C = o.paint(x, y, z, C, [nor[i * 3], nor[i * 3 + 1], nor[i * 3 + 2]]) || C;
      col[i * 3] = lin(C[0]); col[i * 3 + 1] = lin(C[1]); col[i * 3 + 2] = lin(C[2]); sw[i] = L / w * Math.max(0, (o.hip || 0) - z); hd[i] = H / w;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('sw', new T.BufferAttribute(sw, 1)); g.setAttribute('hd', new T.BufferAttribute(hd, 1)); g.setIndex(idx); return (CACHE[key] = g);
  };
  /* join plain three geometries (each with a colour and, if it hangs on the head or a leg, hd / leg) to a sculpted one */
  A3.join = (T, key, list, hip) => {
    if (CACHE[key]) return CACHE[key]; const P = [], N = [], C = [], S = [], H = [], I = [];
    list.forEach(q => { const g = q.geo || q, n = P.length / 3, p = g.attributes.position, nr = g.attributes.normal, c = g.attributes.color, s = g.attributes.sw, h = g.attributes.hd, k = q.c ? hex(q.c).map(lin) : [1, 1, 1]; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(nr.getX(i), nr.getY(i), nr.getZ(i)); if (c) C.push(c.getX(i), c.getY(i), c.getZ(i)); else C.push(k[0], k[1], k[2]); S.push(s ? s.getX(i) : (q.leg || 0) * Math.max(0, (hip || 0) - p.getZ(i))); H.push(h ? h.getX(i) : q.head || 0); } if (g.index) for (let i = 0; i < g.index.count; i++) I.push(n + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(n + i); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('sw', new T.Float32BufferAttribute(S, 1)); g.setAttribute('hd', new T.Float32BufferAttribute(H, 1)); g.setIndex(I); return (CACHE[key] = g);
  };
  /* a tapered limb between two points: antlers, spines, thin legs of a far animal */
  A3.limb = (T, a, b, r1, r2, seg) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), g = new T.CylinderGeometry(r2, r1, L, seg || 6, 1).translate(0, L / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())); g.translate(a[0], a[1], a[2]); return g; };

  /* ---------------- a herd ----------------
     one draw call; .put(i, x, y, z, heading, size, walk 0…1, graze 0…1), .tick(t), .done(n) */
  A3.herd = (K, geo, n, o) => {
    o = o || {}; const T = K.T, g = geo.clone(), st = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); st.setUsage(T.DynamicDrawUsage); g.setAttribute('st', st);
    const u = { value: 0 }, m = K.mat('matt', Object.assign({ color: '#FFFFFF', vertexColors: true, roughness: .92 }, o.m)), rate = (o.rate || 7).toFixed(2), piv = o.neck || [0, 0], ang = (o.nod || 0).toFixed(3);
    const code = { head: 'attribute float sw; attribute float hd; attribute vec3 st; uniform float uT;\nvec3 bend(vec3 p){ p.x += sw * .42 * st.y * sin(uT * ' + rate + ' + st.x); float a = hd * (' + ang + ' * st.z + .04 * sin(uT * 1.3 + st.x * 2.0)); if (abs(a) > .0001) { vec2 q = p.xz - vec2(' + piv[0].toFixed(3) + ',' + piv[1].toFixed(3) + '); float c = cos(a), s = sin(a); p.xz = vec2(' + piv[0].toFixed(3) + ',' + piv[1].toFixed(3) + ') + vec2(c * q.x + s * q.y, -s * q.x + c * q.y); } return p; }\n' };
    const patch = sh => { sh.uniforms.uT = u; sh.vertexShader = code.head + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = bend(position);'); };
    m.onBeforeCompile = patch; m.customProgramCacheKey = () => 'herd' + rate + ang + piv.join();
    const im = K.swarm(n, g, m, Object.assign({ cast: true }, o)); const dm = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking }); dm.onBeforeCompile = patch; dm.customProgramCacheKey = () => 'herdD' + rate + ang + piv.join(); im.customDepthMaterial = dm; K.sc.trash.push(dm);
    const Z = new T.Vector3(0, 0, 1), q = new T.Quaternion(), q2 = new T.Quaternion(), up = new T.Vector3();
    im.put = (i, x, y, z, a, s, walk, graze, nrm) => { q.setFromAxisAngle(Z, a); if (nrm) { up.set(nrm[0], nrm[1], nrm[2]).normalize(); q2.setFromUnitVectors(Z, up); q.premultiply(q2); } im.at(i, x, y, z, s, q); st.setXYZ(i, i * 2.399, walk || 0, graze || 0); };
    im.tick = t => { u.value = t; st.needsUpdate = true; }; return im;
  };

  /* ---------------- deer: elk and reindeer ----------------
     metres, nose to +x, feet at z = 0. o: { kind: 'elk' | 'reindeer', bull, far } */
  A3.deer = (K, o) => {
    const T = K.T, elk = o.kind !== 'reindeer', far = !!o.far, key = 'deer' + (elk ? 'E' : 'R') + (o.bull ? 'b' : 'c') + (far ? 'f' : 'n') + (o.thin ? 't' : ''), th = o.thin ? .84 : 1; if (CACHE[key]) return CACHE[key];
    const H = elk ? 1.30 : 1.02, body = elk ? '#A98F6C' : '#8B7763', dark = elk ? '#5A3E28' : '#5D4C3E', neck = elk ? '#6A4A30' : '#CFC4B2', pale = elk ? '#D9C49A' : '#E8E0D2', leg = elk ? '#5E4530' : '#4C4036';
    const P = [
      { a: [-.52, 0, H * .84], b: [.02, 0, H * .80], r: .235 * th, r2: .235 * th, c: body, flat: .80, k: .14 }, { a: [.02, 0, H * .79], b: [.44, 0, H * .81], r: .24 * th, r2: .245 * th, c: body, flat: .76, k: .14 },
      { a: [.46, 0, H * .93], b: [.30, 0, H * .99], r: .13, r2: .10, c: body, flat: .6, k: .14 },
      { a: [.52, 0, H * .86], b: [.86, 0, H * (elk ? 1.16 : 1.04)], r: elk ? .185 : .17, r2: elk ? .105 : .115, c: neck, flat: .74, k: .13, head: .75 },
      { a: [.88, 0, H * (elk ? 1.21 : 1.08)], b: [1.00, 0, H * (elk ? 1.18 : 1.04)], r: .098, r2: .082, c: elk ? '#6E4E34' : dark, flat: .82, k: .06, head: 1 }, { a: [1.02, 0, H * (elk ? 1.16 : 1.02)], b: [1.22, 0, H * (elk ? 1.10 : .95)], r: .066, r2: elk ? .046 : .056, c: elk ? '#6E4E34' : dark, flat: .86, k: .05, head: 1 },
      { a: [.85, .07, H * (elk ? 1.28 : 1.13)], b: [.76, .19, H * (elk ? 1.35 : 1.17)], r: .026, r2: .012, c: elk ? '#8A6B48' : '#6F6052', k: .03, both: 1, head: 1 },
      { a: [-.72, 0, H * .90], b: [-.80, 0, H * .78], r: .045, r2: .03, c: pale, k: .05 }
    ];
    if (!elk) P.push({ a: [.60, 0, H * .72], b: [.80, 0, H * .86], r: .10, r2: .07, c: '#EDE6DA', flat: .55, k: .08, head: .6 });
    const legs = [[.44, .135, .06, 1, 1], [-.54, .14, 0, -1, -1]], lg = [];
    legs.forEach(([x, y, , s, hind]) => { const hz = H * .70, kx = x + (hind < 0 ? -.10 : .02), kz = H * (hind < 0 ? .42 : .38), ak = [kx + (hind < 0 ? .06 : -.02), y, .10]; if (!far) P.push({ a: [x, y * .9, hz], b: [kx, y, kz], r: hind < 0 ? .135 : .105, r2: .045, c: elk ? '#84633F' : body, k: .09, both: 1, leg: s }, { a: [kx, y, kz], b: ak, r: .040, r2: .029, c: leg, k: .03, both: 1, leg: s }, { a: ak, b: [ak[0] + .04, y, .025], r: .032, r2: .036, c: elk ? '#3A2C20' : '#2E2722', k: .02, both: 1, leg: s });
      else { P.push({ a: [x, y * .9, hz], b: [kx, y, kz + .06], r: hind < 0 ? .13 : .10, r2: .06, c: elk ? '#84633F' : body, k: .09, both: 1, leg: s }); [1, -1].forEach(q => { lg.push({ geo: A3.limb(T, [kx, y * q, kz + .12], [ak[0], y * q, 0], .055, .034, 5), c: leg, leg: s * q }); }); } });
    const rump = elk ? '#E0CDA6' : '#DDD3C4', paint = (x, y, z, c, n) => { let q = c; const b = z / H; if (x < -.60 && b > .62 && x < -.52) q = mixc(q, hex(rump), smooth(-.62, -.74, x) * smooth(.60, .70, b) * .95); if (b > .5 && b < .72 && x > -.6 && x < .5) q = mixc(q, hex(elk ? '#7A5A3A' : '#CFC4B4'), smooth(.0, -.9, n[2]) * .8); const m = noise(x * 26 + 40, z * 26 + y * 19); q = q.map(v => v * (.90 + .2 * m)); if (x > 1.19 && !far) q = mixc(q, [.08, .06, .05], smooth(1.22, 1.25, x)); return q; };
    const g = A3.sculpt(T, key + 's', P, { cell: far ? .075 : .026, hip: H * .74, paint, blend: .02 }), L = [g].concat(lg), hz = H * (elk ? 1.27 : 1.15), ac = elk ? '#8E7350' : '#A08A6C';
    if (!far) [1, -1].forEach(q => L.push({ geo: new T.SphereGeometry(.017, 10, 8).translate(.955, .072 * q, H * (elk ? 1.225 : 1.09)), c: '#0D0A08', head: 1 }));
    const horn = (pts, r, sg) => { for (let i = 0; i < pts.length - 1; i++) { const u = i / (pts.length - 1), v = (i + 1) / (pts.length - 1); [1, -1].forEach(q => L.push({ geo: A3.limb(T, [pts[i][0], pts[i][1] * q, pts[i][2]], [pts[i + 1][0], pts[i + 1][1] * q, pts[i + 1][2]], r * (1 - .7 * u), r * (1 - .7 * v), far ? 3 : 7), c: ac, head: 1 })); } };
    if (o.bull || !elk) { const s = elk ? 1 : o.bull ? .95 : .45, R = (elk ? .026 : .021) * (far ? 1.7 : 1), b = [.86, .045, hz], v = (x, y, z) => [b[0] + x * s, b[1] + y * s, b[2] + z * s]; if (elk) { horn([v(0, 0, 0), v(-.10, .14, .22), v(-.26, .30, .52), v(-.38, .30, .86), v(-.44, .22, 1.06)], R); [[0, .02, .03, .26, .10, .10], [-.06, .09, .14, .24, .17, .30], [-.16, .20, .33, .12, .32, .56], [-.27, .30, .54, .02, .42, .84]].forEach(t => horn([v(t[0], t[1], t[2]), v(t[3], t[4], t[5])], R * .7)); } else { horn([v(0, 0, 0), v(-.16, .14, .16), v(-.24, .28, .42), v(-.08, .34, .72), v(.12, .26, .92)], R); [[0, .03, .03, .26, .05, .14], [-.12, .11, .12, .16, .20, .30], [-.10, .34, .68, -.16, .36, .94], [.04, .30, .82, .0, .30, 1.04]].forEach(t => horn([v(t[0], t[1], t[2]), v(t[3], t[4], t[5])], R * .7)); } }
    return A3.join(T, key, L, H * .74);
  };
  A3.NECK = { elk: { neck: [.56, 1.10], nod: 1.5 }, reindeer: { neck: [.56, .86], nod: 1.5 } };
  /* ---------------- pond life ----------------
     A3.frond: one duckweed frond (Lemna minor), 1 unit long, floating at z = 0: a glossy domed leaf with three faint veins and
     a hanging root. Instance it with K.swarm and tint it by health. */
  A3.frond = K => {
    const T = K.T, key = 'frond'; if (CACHE[key]) return CACHE[key]; const M = 20, R = 6, P = [], C = [], I = [], out = a => [.5 * Math.cos(a) + .03 * Math.cos(2 * a), .33 * Math.sin(a) * (1 - .10 * Math.cos(a))];
    [1, -1].forEach(side => { const n0 = P.length / 3; for (let j = 0; j <= R; j++) for (let i = 0; i < M; i++) { const a = i / M * TAU, q = out(a), u = j / R, x = q[0] * u, y = q[1] * u, dome = (1 - u * u); P.push(x, y, side > 0 ? .012 + .075 * dome + .018 * Math.exp(-y * y * 900) * dome : -.035 * dome); const v = Math.min(Math.abs(y), Math.abs(Math.abs(y) - .13 * (1 - x * x * 3))), vein = Math.exp(-v * v * 3000) * .22, e = smooth(.80, 1, u) * .16, c = side > 0 ? [.62 + vein - e * .4 + .15 * dome, .82 + vein * .6 - e * .5, .40 + vein * .5 - e * .3] : [.75, .85, .6]; C.push(...c); } for (let j = 0; j < R; j++) for (let i = 0; i < M; i++) { const a = n0 + j * M + i, b = n0 + j * M + (i + 1) % M, c = a + M, d = b + M; side > 0 ? I.push(a, c, d, a, d, b) : I.push(a, d, c, a, b, d); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return (CACHE[key] = g);
  };
  /* A3.ciliate: a Paramecium, 1 unit long, front end to +x. Three swarms made together: the clear skin with its fringe of beating
     cilia, the grainy body, and what is inside (nucleus, food pockets). kind: 'aurelia' | 'caudatum' | 'bursaria' */
  A3.ciliates = (K, kind, n, o) => {
    o = o || {}; const T = K.T, W = { aurelia: .17, caudatum: .135, bursaria: .235 }[kind], tail = { aurelia: .92, caudatum: .80, bursaria: 1.12 }[kind], pt = { aurelia: .12, caudatum: .55, bursaria: 0 }[kind], NU = 40, NV = 20, tint = { aurelia: ['#E9D9A8', '#D9BE78'], caudatum: ['#BFDDF2', '#8FBFE4'], bursaria: ['#BFE59A', '#63A83A'] }[kind];
    const rad = u => { const s = Math.pow(Math.sin(Math.PI * clamp(Math.pow(u, tail), 0, 1)), .62); return W * s * (1 - pt * Math.pow(1 - smooth(0, .34, u), 1.4)); };   // u: 0 back … 1 front
    const at = (u, a, k) => { const r = rad(u) * k, g = Math.exp(-Math.pow((u - .60) / .19, 2)) * Math.exp(-Math.pow(Math.atan2(Math.sin(a - .4 - u * 1.3), Math.cos(a - .4 - u * 1.3)) / .55, 2)) * .42; return [(u - .5), Math.cos(a) * r * (1 - g) + .035 * Math.sin(u * TAU) * W / .15, Math.sin(a) * r * (1 - g) * .86]; };
    const shell = (k, key) => { if (CACHE[key]) return CACHE[key]; const P = [], I = []; for (let i = 0; i <= NU; i++) for (let j = 0; j < NV; j++) P.push(...at(lerp((1 - k) * .4, 1 - (1 - k) * .4, i / NU), j / NV * TAU, k)); for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * NV + j, b = i * NV + (j + 1) % NV; I.push(a, b, a + NV, b, b + NV, a + NV); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return (CACHE[key] = g); };
    const hair = () => { const key = 'hair' + kind; if (CACHE[key]) return CACHE[key]; const P = [], B = [], r = rng(3); for (let i = 0; i < 46; i++) for (let j = 0; j < 22; j++) { const u = (i + .5) / 46, a = (j + (i % 2) * .5) / 22 * TAU, p = at(u, a, 1), q = at(u, a, 1.001), d = [0, Math.cos(a), Math.sin(a) * .9], L = .052 + .012 * r() + (u < .04 && kind === 'caudatum' ? .05 : 0), t = [-Math.sin(a) * .0022, .0022 * Math.cos(a)]; void q; P.push(p[0], p[1] + t[0], p[2] + t[1], p[0], p[1] - t[0], p[2] - t[1], p[0] - L * .45, p[1] + d[1] * L, p[2] + d[2] * L); B.push(0, 0, 1 + u * 40 + a * 1.6); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('bt', new T.Float32BufferAttribute(B, 1)); g.computeVertexNormals(); return (CACHE[key] = g); };
    const u = { value: 0 }, hm = new T.MeshBasicMaterial({ color: o.hair || '#EAF4FF', transparent: true, opacity: .55, side: T.DoubleSide, depthWrite: false }); hm.onBeforeCompile = s => { s.uniforms.uT = u; s.vertexShader = 'attribute float bt; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; if (bt > .5) transformed.x += .030 * sin(uT * 22.0 - bt);'); }; hm.customProgramCacheKey = () => 'cilia';
    const inn = () => { const key = 'inn' + kind; if (CACHE[key]) return CACHE[key]; const L = [], r = rng(8), s = (R, x, y, z, c, q) => L.push({ geo: new T.SphereGeometry(R, 10, 8).scale(q || 1, 1, 1).translate(x, y, z), c }); s(W * .34, -.02, W * .12, 0, '#7A6FA8', 1.7); s(W * .10, .05, W * .42, .02, '#4E4488'); if (kind === 'bursaria') for (let i = 0; i < 90; i++) { const a = r() * TAU, v = .1 + .8 * r(), p = at(v, a, .55 + .33 * r()); s(.020, p[0], p[1], p[2], i % 3 ? '#3F8F2A' : '#5DB03C'); } else for (let i = 0; i < 9; i++) { const v = .16 + .68 * r(), p = at(v, r() * TAU, .5 * r()); s(.018 + .016 * r(), p[0], p[1], p[2], ['#8C6A3C', '#A87C46', '#6E5A3E'][i % 3]); } [.24, .76].forEach(v => { const p = at(v, 1.9, .6); s(W * .20, p[0], p[1], p[2], '#F4FBFF'); }); return A3.join(T, key, L); };
    const a = K.swarm(n, shell(1, 'sh' + kind), 'glass', { in: o.in, cast: false, order: 6, m: { color: tint[0], opacity: .16, side: T.FrontSide, userData: { rim: .75 } } }), b = K.swarm(n, shell(.90, 'bd' + kind), 'matt', { in: o.in, cast: false, order: 4, m: { color: tint[1], transparent: true, opacity: .50, roughness: .6, bumpMap: K.tex.grainBump(), bumpScale: 1 } }), c = K.swarm(n, inn(), 'gloss', { in: o.in, cast: false, order: 3, m: { color: '#FFFFFF', vertexColors: true, roughness: .5 } }), h = K.swarm(n, hair(), hm, { in: o.in, cast: false, order: 7 }), all = [a, b, c, h];
    return { put: (i, x, y, z, s, q) => all.forEach(m => m.at(i, x, y, z, s, q)), done: k => all.forEach(m => m.done(k)), tick: t => { u.value = t; }, show: v => all.forEach(m => { m.visible = v; }) };
  };
  /* ---------------- places ---------------- */
  /* land standing in the sea: height(x, y) in the scene's own units, sea level 0, colour(x, y, z, slope, noise) → [r,g,b] 0…1.
     .z(x, y) and .up(x, y) place things on it */
  A3.land = (K, w, d, height, colour, o) => {
    o = o || {}; const nx = o.nx || 170, ny = o.ny || Math.round(nx * d / w), hx = c => '#' + c.map(v => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0')).join(''), f = (u, v) => height((u - .5) * w, (v - .5) * d);
    const m = K.terrain(w, d, nx, ny, f, (u, v, z, s) => hx(colour((u - .5) * w, (v - .5) * d, z, s)), Object.assign({ m: { color: '#FFFFFF', vertexColors: true, roughness: .97, bumpMap: K.tex.grainBump(), bumpScale: o.bump || 1.2 } }, o.at ? { at: o.at } : {}, o.skirt != null ? { skirt: o.skirt } : {}));
    if (m.material.bumpMap) { m.material.bumpMap = m.material.bumpMap.clone(); m.material.bumpMap.repeat.set(o.rep || 8, (o.rep || 8) * d / w); m.material.bumpMap.needsUpdate = true; K.sc.trash.push(m.material.bumpMap); }
    m.z = height; m.up = (x, y) => { const e = w / nx; return [height(x - e, y) - height(x + e, y), height(x, y - e) - height(x, y + e), 2 * e]; }; return m;
  };
  /* a tuft of grass, one unit tall, bending every way: instance it */
  A3.tuft = (K, o) => { o = o || {}; const T = K.T, key = 'tuft' + (o.n || 9) + (o.w || ''); if (CACHE[key]) return CACHE[key]; const r = rng(5), P = [], C = [], I = [], N = []; for (let b = 0; b < (o.n || 9); b++) { const a = b * 2.4 + r(), lean = .25 + .55 * r(), h = .65 + .5 * r(), w = (o.w || .055), dx = Math.cos(a), dy = Math.sin(a), n0 = P.length / 3; for (let i = 0; i <= 3; i++) { const u = i / 3, L = lean * u * u, x = dx * (.10 + L), y = dy * (.10 + L), z = h * (u - .22 * u * u * lean), q = w * (1 - u * .92); P.push(x - dy * q, y + dx * q, z, x + dy * q, y - dx * q, z); const c = .55 + .55 * u; C.push(c, c, c, c, c, c); N.push(dx * .35, dy * .35, .87, dx * .35, dy * .35, .87); } for (let i = 0; i < 3; i++) { const k = n0 + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); return (CACHE[key] = g); };
  /* a soft cushion, one unit across: reindeer lichen, moss, low scrub */
  A3.cushion = (K, det) => { const T = K.T, key = 'cush' + det; if (CACHE[key]) return CACHE[key]; const g = new T.IcosahedronGeometry(.5, det), P = g.attributes.position, C = []; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = .78 + .44 * noise(x * 9 + 7, y * 9 + z * 7 + 3); P.setXYZ(i, x * q, y * q, (z * q) * .62 + .10); const c = .50 + .62 * clamp(z + .45, 0, 1) * (.7 + .5 * q - .3); C.push(c, c, c); } g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return (CACHE[key] = g); };
  /* swarm of coloured geometry that multiplies its instance tint */
  A3.many = (K, n, geo, o) => { o = o || {}; return K.swarm(n, geo, o.mat || 'matt', Object.assign({ m: Object.assign({ color: '#FFFFFF', vertexColors: true, side: o.two ? K.T.DoubleSide : K.T.FrontSide }, o.m) }, o.in ? { in: o.in } : {}, o.cast === false ? { cast: false } : {})); };
  /* the sea round a piece of land: waves, the sky in it, pale shallows and foam that washes the real shore line. The land's height
     function is baked into a small map; the far water fades into the haze of the horizon. .step(t) */
  A3.sea = (K, w, d, height, o) => {
    o = Object.assign({ deep: '#0F4E6E', shallow: '#4FA9AE', sky: '#A9CBE6', haze: '#BCD5E8', foam: 1, size: 60, wave: 1, scale: 1.6 }, o); const T = K.T, N = 192, D = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = height((i / (N - 1) - .5) * w, (j / (N - 1) - .5) * d); D[(j * N + i) * 4] = Math.round(clamp(.5 + z / .24, 0, 1) * 255); D[(j * N + i) * 4 + 3] = 255; }
    const t = new T.DataTexture(D, N, N); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; K.sc.trash.push(t); const c = v => ({ value: new T.Color(v) });
    const m = new T.ShaderMaterial({ uniforms: { h: { value: t }, sz: { value: new T.Vector2(w, d) }, uT: { value: 0 }, a: c(o.deep), b: c(o.shallow), s: c(o.sky), f: c(o.haze), sun: { value: K.sc.sun.position }, k: { value: new T.Vector3(o.foam, o.wave, o.scale) } }, vertexShader: 'varying vec3 vP; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `varying vec3 vP; uniform sampler2D h; uniform vec2 sz; uniform float uT; uniform vec3 a, b, s, f, sun, k;
        float hs(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), g = fract(p); g = g * g * (3.0 - 2.0 * g); return mix(mix(hs(i), hs(i + vec2(1, 0)), g.x), mix(hs(i + vec2(0, 1)), hs(i + vec2(1, 1)), g.x), g.y); }
        float w(vec2 p){ p *= k.z; return n(p * 9.0 + vec2(uT * .5, uT * .2)) * .55 + n(p * 21.0 - vec2(uT * .4, -uT * .6)) * .30 + n(p * 47.0 + uT * .8) * .15; }
        void main(){ vec2 p = vP.xy; vec3 v = normalize(cameraPosition - vP); float dist = length(cameraPosition - vP), e = .012 / k.z, fade = 1.0 / (1.0 + dist * dist * .020); float w0 = w(p); vec3 nn = normalize(vec3((w0 - w(p + vec2(e, 0))) * .115 * k.y * fade, (w0 - w(p + vec2(0, e))) * .115 * k.y * fade, e * 1.6));
          float fr = pow(1.0 - max(dot(nn, v), 0.0), 4.0) * .85 + .04; vec2 uv = p / sz + .5; float z = -1.0; if (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) z = (texture2D(h, uv).r - .5) * .24; vec2 q = abs(uv - .5); float in1 = smoothstep(.5, .44, max(q.x, q.y));
          float sh = smoothstep(-.11, -.005, z) * in1; vec3 col = mix(a * (.82 + .36 * w0), b, sh * .75); col = mix(col, s, fr); vec3 r = reflect(-v, nn); col += vec3(1.0, .93, .80) * pow(max(dot(r, normalize(sun)), 0.0), 160.0) * .7;
          float ph = z * 90.0 + uT * .7 + n(p * 5.0) * 3.0; float band = smoothstep(.55, .95, sin(ph)) * smoothstep(-.07, -.02, z) + smoothstep(-.022, -.004, z); float foam = clamp(band * (.45 + .75 * n(p * 60.0 + uT * .3)), 0.0, 1.0) * in1 * k.x; col = mix(col, vec3(.95, .98, 1.0), foam);
          col = mix(col, f, smoothstep(6.0, 26.0, dist)); gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }` });
    const g = K.put(new T.Mesh(new T.CircleGeometry(o.size / 2, 48), m), { cast: false, receive: false, at: [0, 0, o.z || 0] }); g.step = v => { m.uniforms.uT.value = v; }; return g;
  };
})();
