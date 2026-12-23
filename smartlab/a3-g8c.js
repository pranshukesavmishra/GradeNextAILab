/* ============================================================
   A3 · GRADE 8 UNIT C — forces that reach across empty space, built on
   GL3 (docs/GL3_GUIDE.md). window.A3_8C.<name> = (K, o) => object

   The unseen, drawn from the solved field
     lines     many field lines as camera-facing ribbons with arrow marks,
               one draw call, rewritten live while a charge is dragged
     needles   a forest of little pointers (seeds, filings, compass needles)
               each turned along the field where it stands
     charges   thousands of + and − marks that always face the student
     trace     follows a field from a point, both in the lab and in the tests
   Nothing here touches window.THREE until a stage is drawn; every random
   number is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_8C = window.A3_8C || {}, TAU = Math.PI * 2;
  const HPI = Math.PI / 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + (k || 0) * 78.233) * 43758.5453; return v - Math.floor(v); };
  /* n directions spread evenly over a ball */
  const fib = n => Array.from({ length: n }, (_, i) => { const z = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - z * z), a = i * 2.399963; return [r * Math.cos(a), r * Math.sin(a), z]; });
  Object.assign(A3, { hsh, fib });

  /* ---------------- following a field ----------------
     F(x, y, z, out) writes the field at a point. Steps of fixed length along its direction (midpoint rule), until
     stop(x, y, z) says so, the box is left, or the points run out. */
  A3.trace = (F, p, o) => {
    const P = [[p[0], p[1], p[2]]], h = (o.step || 0.01) * (o.back ? -1 : 1), v = [0, 0, 0], b = o.box; let [x, y, z] = p;
    for (let i = 1; i < (o.max || 120); i++) {
      F(x, y, z, v); let l = Math.hypot(v[0], v[1], v[2]); if (!(l > (o.min || 1e-12))) break;
      F(x + v[0] / l * h / 2, y + v[1] / l * h / 2, z + v[2] / l * h / 2, v); l = Math.hypot(v[0], v[1], v[2]); if (!(l > (o.min || 1e-12))) break;
      x += v[0] / l * h; y += v[1] / l * h; z += v[2] / l * h; P.push([x, y, z]);
      if (o.stop && o.stop(x, y, z)) break; if (b && (x < b[0][0] || x > b[1][0] || y < b[0][1] || y > b[1][1] || z < b[0][2] || z > b[1][2])) break;
    }
    if (o.back) P.reverse(); return P;
  };

  /* ---------------- field lines ----------------
     n lines of up to m points. .set(i, points, strengths 0…1 | number, colour) and .done(); .show(k) fades all.
     The ribbon always turns its face to the camera and never gets thinner than a hair; arrow marks sit every `gap`
     metres along it and stand still (a field is not a flow) unless .flow(t) moves them. */
  A3.lines = (K, n, m, o) => {
    o = Object.assign({ w: 0.0022, gap: 0.045, colour: '#FFD27A', alpha: 0.95 }, o); const T = K.T, N = n * m * 2;
    const g = new T.BufferGeometry(), pos = new Float32Array(N * 3), tan = new Float32Array(N * 3), dat = new Float32Array(N * 3), col = new Float32Array(N * 3), ix = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < m - 1; j++) { const a = (i * m + j) * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const at = (nm, a) => { const b = new T.BufferAttribute(a, 3); b.setUsage(T.DynamicDrawUsage); g.setAttribute(nm, b); return b; };
    const bp = at('position', pos), bt = at('tan', tan), bd = at('dat', dat), bc = at('col', col); g.setIndex(ix);
    const u = { w: { value: o.w }, gap: { value: o.gap }, al: { value: o.alpha }, tm: { value: 0 }, px: { value: 0.0012 }, clip: { value: new T.Vector4(0, 0, 0, 1e9) } };
    const mt = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: u, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
      vertexShader: 'attribute vec3 tan; attribute vec3 dat; attribute vec3 col; uniform float w, px; varying vec3 vD, vC; void main(){ vec4 q = modelViewMatrix * vec4(position, 1.0); vec3 t = (modelViewMatrix * vec4(tan, 0.0)).xyz; vec3 s = cross(t, normalize(-q.xyz)); float l = length(s); s = l > 1e-5 ? s / l : vec3(1.0, 0.0, 0.0); float r = clamp(w * (0.45 + 0.55 * dat.z), -q.z * px, -q.z * px * 3.2); q.xyz += s * dat.x * r * 3.2; vD = vec3(dat.x * 3.2, dat.y / r, dat.z); vC = col; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'uniform float gap, al, tm, w; varying vec3 vD, vC; void main(){ float r = max(w * (0.45 + 0.55 * vD.z), 1e-6), a = abs(vD.x); float core = 1.0 - smoothstep(0.55, 1.05, a); float s = vD.y * r - tm, k = (fract(s / gap) - 0.5) * gap / r + a * 1.5; float head = gap > 1e3 ? 0.0 : step(-0.2, k) * step(k, 4.6) * (1.0 - smoothstep(2.75, 3.1, a)); float e = max(core, head); float f = al * clamp(vD.z * 1.25, 0.0, 1.0) * e; if (f < 0.01) discard; gl_FragColor = vec4(mix(vC, vec3(1.0), 0.30 * head * vD.z), f); }' });
    const me = new T.Mesh(g, mt); me.frustumCulled = false; me.renderOrder = o.order || 5; ((o && o.in) || K.root).add(me); const c = new T.Color();
    me.userData.lit = true;
    me.set = (i, P, s, colour) => {
      const q0 = i * m, L = P ? Math.min(m, P.length) : 0; let len = 0; c.set(colour || o.colour).convertLinearToSRGB();
      for (let j = 0; j < m; j++) {
        const k = Math.min(j, Math.max(0, L - 1)), p = L ? P[k] : [0, 0, -99], a = L ? P[Math.max(0, k - 1)] : p, b = L ? P[Math.min(L - 1, k + 1)] : p; if (j && j < L) len += Math.hypot(p[0] - P[k - 1][0], p[1] - P[k - 1][1], p[2] - P[k - 1][2]);
        const st = j < L ? (typeof s === 'number' ? s : s ? s[k] : 1) : 0;
        for (let e = 0; e < 2; e++) { const v = ((q0 + j) * 2 + e) * 3; pos[v] = p[0]; pos[v + 1] = p[1]; pos[v + 2] = p[2]; tan[v] = b[0] - a[0]; tan[v + 1] = b[1] - a[1]; tan[v + 2] = b[2] - a[2]; dat[v] = e ? 1 : -1; dat[v + 1] = len; dat[v + 2] = st; col[v] = c.r; col[v + 1] = c.g; col[v + 2] = c.b; }
      } return me;
    };
    me.done = () => { bp.needsUpdate = bt.needsUpdate = bd.needsUpdate = bc.needsUpdate = true; return me; };
    me.show = a => { u.al.value = o.alpha * a; me.visible = a > 0.01; return me; }; me.flow = t => { u.tm.value = t; return me; };
    for (let i = 0; i < n; i++) me.set(i, null); me.done(); return me;
  };

  /* ---------------- a forest of pointers ----------------
     P = [[x, y, z], …]; each is a slim double cone (half warm, half pale) or, with o.geo, any shape lying along +X. .turn(F, strengthOf) */
  A3.needles = (K, P, o) => {
    o = Object.assign({ len: 0.012, r: 0.0011, a: '#F2A33A', b: '#F4F1E8' }, o); const T = K.T; let geo = o.geo;
    if (!geo) { geo = new T.CylinderGeometry(0, o.r, o.len / 2, 10, 1).rotateZ(-Math.PI / 2).translate(o.len / 4, 0, 0); const h = new T.CylinderGeometry(0, o.r, o.len / 2, 10, 1).rotateZ(Math.PI / 2).translate(-o.len / 4, 0, 0), cc = (q, hex) => { const c = new T.Color(hex), a = new Float32Array(q.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b; } q.setAttribute('color', new T.BufferAttribute(a, 3)); return q; }; geo = A3.join(T, [cc(geo, o.a), cc(h, o.b)]); }
    const sw = K.swarm(P.length, geo, o.mat || 'matt', { cast: o.cast !== false, in: o.in, m: Object.assign({ color: '#FFFFFF', vertexColors: !o.geo, roughness: 0.5 }, o.m) }), X = new T.Vector3(1, 0, 0), q = new T.Quaternion(), d = new T.Vector3(), v = [0, 0, 0];
    const Q = P.map((p, i) => new T.Quaternion().setFromUnitVectors(X, d.set(hsh(i, 1) - 0.5, hsh(i, 2) - 0.5, o.flat ? 0 : hsh(i, 3) - 0.5).normalize())), rest = Q.map(a => a.clone());
    sw.points = P;
    /* k(strength) → how fully a needle turns, 0…1; ease 0…1 per call lets them swing round rather than jump */
    sw.turn = (F, k, ease, size) => { for (let i = 0; i < P.length; i++) { F(P[i][0], P[i][1], P[i][2], v); const l = Math.hypot(v[0], v[1], o.flat ? 0 : v[2]), s = k ? k(l) : 1; q.copy(rest[i]); if (l > 0) { d.set(v[0] / l, v[1] / l, o.flat ? 0 : v[2] / l); const t = A3._q || (A3._q = new T.Quaternion()); t.setFromUnitVectors(X, d); if (o.twin && t.dot(rest[i]) < 0) { t.set(-t.x, -t.y, -t.z, -t.w); } q.slerp(t, clamp(s, 0, 1)); } Q[i].slerp(q, ease == null ? 1 : ease); sw.at(i, P[i][0], P[i][1], P[i][2], size ? size(l, i) : 1, Q[i]); } sw.done(P.length); return sw; };
    return sw;
  };
  /* several small geometries as one (positions, normals and colours only) */
  A3.join = (T, L) => { const G = L.map(g => g.index ? g.toNonIndexed() : g), out = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach(k => { if (!G.every(g => g.attributes[k])) return; const n = G.reduce((s, g) => s + g.attributes[k].array.length, 0), a = new Float32Array(n); let i = 0; G.forEach(g => { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); out.setAttribute(k, new T.BufferAttribute(a, 3)); }); return out; };

  /* ---------------- + and − ----------------
     n marks: .at(i, x, y, z, sign, size = 1, alpha = 1), .done(count). Red +, blue −, as every textbook prints them. */
  A3.charges = (K, n, o) => {
    o = Object.assign({ r: 0.004 }, o); const T = K.T, g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const a = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3), b = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3); a.setUsage(T.DynamicDrawUsage); b.setUsage(T.DynamicDrawUsage); g.setAttribute('ip', a); g.setAttribute('iq', b); g.instanceCount = 0;
    const u = { r: { value: o.r }, lift: { value: o.lift == null ? 1.2 : o.lift } };
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: u,
      vertexShader: 'attribute vec3 ip, iq; uniform float r, lift; varying vec2 vU; varying vec2 vS; void main(){ vec4 q = modelViewMatrix * vec4(ip, 1.0); q.xyz += normalize(-q.xyz) * r * lift; q.xy += position.xy * r * iq.y; vU = position.xy; vS = iq.xz; gl_Position = projectionMatrix * q; }',
      fragmentShader: 'varying vec2 vU; varying vec2 vS; void main(){ float d = length(vU); if (d > 1.0 || vS.y < 0.01) discard; vec3 c = vS.x > 0.0 ? vec3(0.90, 0.17, 0.17) : vec3(0.13, 0.42, 0.93); float h = clamp(1.0 - length(vU - vec2(-0.32, 0.38)) * 0.9, 0.0, 1.0); c = c * (0.78 + 0.22 * sqrt(max(0.0, 1.0 - d * d))) + 0.30 * h * h; float s = step(abs(vU.y), 0.14) * step(abs(vU.x), 0.58); if (vS.x > 0.0) s = max(s, step(abs(vU.x), 0.14) * step(abs(vU.y), 0.58)); c = mix(c, vec3(1.0), s); gl_FragColor = vec4(c, vS.y * (1.0 - smoothstep(0.90, 1.0, d))); }' }));
    m.frustumCulled = false; m.renderOrder = o.order || 6; m.userData.lit = true; (o.in || K.root).add(m);
    m.at = (i, x, y, z, s, k, al) => { a.array[i * 3] = x; a.array[i * 3 + 1] = y; a.array[i * 3 + 2] = z; b.array[i * 3] = s; b.array[i * 3 + 1] = k == null ? 1 : k; b.array[i * 3 + 2] = al == null ? 1 : al; };
    m.done = c => { g.instanceCount = Math.min(n, c); a.needsUpdate = b.needsUpdate = true; return m; }; return m;
  };

  /* ============================================================
     ELECTRIC APPARATUS — each at its real size, in metres
     ============================================================ */
  /* a rubber balloon, neck down, its string tied on. r is the radius of the round part */
  A3.balloon = (K, r, colour, o) => {
    const g = K.group(o), P = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = -Math.PI / 2 + u * Math.PI, q = Math.cos(a), z = Math.sin(a); P.push([r * 0.96 * q * (z < 0 ? 1 - 0.20 * z * z : 1), r * (z < 0 ? 1.22 * z : 1.02 * z)]); }
    g.skin = K.lathe(P, 'gloss', { in: g, m: { color: colour, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.93, sheen: 0.4 } }); g.skin.castShadow = true;
    K.lathe([[0.0001, -r * 1.20], [r * 0.05, -r * 1.22], [r * 0.045, -r * 1.27], [r * 0.12, -r * 1.36], [r * 0.10, -r * 1.37], [0.0001, -r * 1.31]], 'rubber', { in: g, m: { color: colour, roughness: 0.45 } });
    return g;
  };
  /* a metal ball on an insulating pillar */
  A3.ballStand = (K, r, h, o) => {
    o = o || {}; const g = K.group(o); K.lathe([[0, 0], [0.034, 0], [0.036, 0.003], [0.033, 0.008], [0.014, 0.013], [0.009, 0.020], [0, 0.020]], 'plastic', { in: g, m: { color: '#20262F' } }); K.cyl(0.0045, h - r - 0.014, 'glass', { in: g, at: [0, 0, 0.016], m: { color: '#CFE4EC', opacity: 0.30 } }); K.cyl(0.0060, 0.010, 'plastic', { in: g, at: [0, 0, h - r - 0.005], m: { color: '#20262F' } });
    g.ball = K.sphere(r, o.mat || 'chrome', { in: g, at: [0, 0, h] }); K.contact(0.05, { in: g }); return g;
  };
  /* a gold-leaf electroscope: glass-fronted case, cap, stem and two leaves. .open(angle in radians, each side) */
  A3.electroscope = (K, o) => {
    o = Object.assign({ w: 0.13, h: 0.15, d: 0.07 }, o); const { w, h, d } = o, g = K.group(o), z0 = 0.018, T = K.T, wd = { m: { color: '#8A5A34' }, in: g };
    K.box([w + 0.03, d + 0.03, 0.012], 'wood', Object.assign({ at: [0, 0, 0.006], bevel: 0.003 }, wd)); K.box([w, d, 0.008], 'wood', Object.assign({ at: [0, 0, z0 - 0.002], bevel: 0.002 }, wd)); K.box([w, d, 0.010], 'wood', Object.assign({ at: [0, 0, z0 + h], bevel: 0.003 }, wd));
    [-1, 1].forEach(k => K.box([0.010, d, h], 'wood', Object.assign({ at: [k * (w / 2 - 0.005), 0, z0 + h / 2], bevel: 0.002 }, wd)));
    K.box([w - 0.02, 0.0015, h], 'paper', { in: g, at: [0, d / 2 - 0.002, z0 + h / 2], bevel: 0, m: { color: '#EFEBDD' } }); K.box([w - 0.02, 0.0015, h], 'glass', { in: g, at: [0, -d / 2 + 0.002, z0 + h / 2], bevel: 0, m: { side: T.FrontSide } });
    const top = z0 + h + 0.005; K.lathe([[0.004, 0], [0.013, 0], [0.012, 0.010], [0.006, 0.014], [0.004, 0.014]], 'plastic', { in: g, at: [0, 0, top - 0.001], m: { color: '#C98A2B', roughness: 0.3 } });
    const zl = z0 + h * 0.62; K.cyl(0.0024, top + 0.03 - zl, 'brass', { in: g, at: [0, 0, zl] }); g.cap = [0, 0, top + 0.032]; K.lathe([[0, 0], [0.030, 0], [0.031, 0.0015], [0.030, 0.003], [0, 0.003]], 'brass', { in: g, at: [0, 0, top + 0.029] });
    const L = h * 0.42, leaf = k => { const p = K.group({ in: g, at: [k * 0.0014, 0, zl + 0.002] }), q = new T.PlaneGeometry(0.014, L, 1, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, -L / 2), m = K.mesh(q, 'gold', { in: p, m: { side: T.DoubleSide, roughness: 0.3 } }); m.castShadow = true; return p; }, A = leaf(-1), B = leaf(1);
    K.box([0.010, 0.016, 0.006], 'brass', { in: g, at: [0, 0, zl + 0.002], bevel: 0.001 });
    const sc = K.screen(w - 0.024, h * 0.8, { in: g, at: [0, d / 2 - 0.0031, z0 + h * 0.46], rot: [Math.PI / 2, 0, 0], lit: false, clear: true, px: 512 }); sc.paint('s', (x, W, H) => { const c = [W / 2, (z0 + h * 0.86 - zl) / (h * 0.8) * H], R = L * 1.16 / (w - 0.024) * W; x.strokeStyle = x.fillStyle = '#3B3426'; x.font = '600 ' + W * 0.045 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let a = -60; a <= 60; a += 10) { const q = a * Math.PI / 180, r1 = a % 20 ? 1.05 : 1.09; x.lineWidth = a % 20 ? 1.5 : 3; x.beginPath(); x.moveTo(c[0] + R * Math.sin(q), c[1] + R * Math.cos(q)); x.lineTo(c[0] + R * r1 * Math.sin(q), c[1] + R * r1 * Math.cos(q)); x.stroke(); if (a % 20 === 0) x.fillText(String(Math.abs(a)), c[0] + R * 1.17 * Math.sin(q), c[1] + R * 1.17 * Math.cos(q)); } });
    g.zl = zl; g.leafL = L; g.open = a => { A.rotation.y = a; B.rotation.y = -a; return g; }; K.contact(w * 0.8, { in: g }); return g;
  };
  /* a Van de Graaff generator cut open to show its belt: base, motor, clear column, belt, combs, steel dome of radius r centred at height h.
     .run(t, speed) moves the belt; the charge on it is the lab's to draw along .belt(u) */
  A3.vdg = (K, r, h, o) => {
    o = o || {}; const g = K.group(o), T = K.T, c = r * 0.30, zb = 0.085, zt = h + r * 0.12; K.box([r * 2.1, r * 1.7, 0.075], 'plastic', { in: g, at: [0, 0, 0.0385], m: { color: '#2A3A4C' }, bevel: 0.008 }); K.lathe([[c * 1.35, 0], [c * 1.35, 0.012], [c, 0.020], [c, 0]], 'aluminium', { in: g, at: [0, 0, 0.075] });
    K.lathe([[c, 0], [c, h - r * 0.75 - zb + 0.02], [c - 0.004, h - r * 0.75 - zb + 0.02], [c - 0.004, 0]], 'glass', { in: g, at: [0, 0, zb], order: 4, m: { opacity: 0.12, color: '#DCEBF2' } });
    const rl = c * 0.48; [zb + 0.012, zt].forEach((z, i) => K.cyl(rl, c * 1.1, i ? 'aluminium' : 'plastic', { in: g, at: [0, c * 0.55, z], dir: [0, -1, 0], m: i ? {} : { color: '#E8E4D8' } }));
    const bg = new T.PlaneGeometry(c * 0.95, 1, 1, 1).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), H = zt - zb - 0.012, belts = [-1, 1].map(k => { const m = K.mesh(bg.clone(), 'rubber', { in: g, at: [k * rl, 0, zb + 0.012 + H / 2], m: { color: '#C77B4A', side: T.DoubleSide, roughness: 0.7 } }); m.scale.z = H; return m; }); void belts;
    // the steel dome: a full ball with its mouth turned in round the column
    const P = [], a0 = Math.asin(clamp(c * 1.25 / r, 0, 0.9)); for (let i = 0; i <= 60; i++) { const a = a0 + (Math.PI - a0) * i / 60; P.push([r * Math.sin(a), -r * Math.cos(a)]); } g.dome = K.lathe([[c * 1.12, P[0][1] + r * 0.10], [c * 1.10, P[0][1] + r * 0.03], [c * 1.16, P[0][1] - r * 0.005]].concat(P), 'steel', { in: g, at: [0, 0, h], seg: 96, m: { roughness: 0.16, side: T.DoubleSide } }); K.tube(Array.from({ length: 40 }, (_, i) => [r * 1.001 * Math.cos(i / 40 * TAU), r * 1.001 * Math.sin(i / 40 * TAU), h]), r * 0.006, 'steel', { in: g, closed: true, steps: 120, seg: 8 });
    g.belt = u => { u = ((u % 1) + 1) % 1; return u < 0.5 ? [rl, zb + 0.012 + H * u * 2] : [-rl, zb + 0.012 + H * (2 - 2 * u)]; }; K.contact(r * 1.3, { in: g }); return g;
  };
  /* a jagged spark or lightning channel between two points, solved by halving: .strike(a, b, seed, spread, branches), .glow(0…1) */
  A3.bolt = (K, o) => {
    o = Object.assign({ w: 0.0009, n: 33, twigs: 7, colour: '#CFE0FF', halo: '#7E9BFF' }, o); const n = o.n, L = A3.lines(K, 1 + o.twigs, n, { w: o.w, gap: 1e6, colour: o.colour, in: o.in, order: 8, add: true }), G = A3.lines(K, 1 + o.twigs, n, { w: o.w * 5, gap: 1e6, colour: o.halo, alpha: 0.28, in: o.in, order: 7, add: true });
    const path = (a, b, sp, seed, N) => { const P = new Array(N); P[0] = a; P[N - 1] = b; let s = sp, id = 0; for (let st = N - 1; st > 1; st >>= 1) { for (let i = 0; i < N - 1; i += st) { const p = P[i], q = P[i + st], h = st >> 1; id++; P[i + h] = [0, 1, 2].map(k => (p[k] + q[k]) / 2 + (hsh(id, seed + k * 7) - 0.5) * s); } s *= 0.46; } return P; };
    const g = { path: null }; g.strike = (a, b, seed, spread, taper) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), P = path(a, b, d * (spread || 0.28), seed, n); g.path = P; L.set(0, P, 1); G.set(0, P, 1); for (let k = 0; k < o.twigs; k++) { const i = Math.floor((0.10 + 0.75 * hsh(k, seed + 3)) * (n - 1)), p = P[i], len = d * (0.10 + 0.22 * hsh(k, seed + 4)) * (1 - i / n * 0.6), dr = [0, 1, 2].map(j => (b[j] - a[j]) / d * 0.8 + (hsh(k, seed + 5 + j) - 0.5) * 1.6), Q = path(p, p.map((v, j) => v + dr[j] * len), len * 0.35, seed + 11 * k + 1, 17); const w = Q.map((_, j) => 0.55 * (1 - j / 17) * (taper == null ? 1 : taper)); L.set(k + 1, Q, w); G.set(k + 1, Q, w); } L.done(); G.done(); return g; };
    g.glow = k => { L.show(k); G.show(k); return g; }; g.glow(0); return g;
  };

  /* ============================================================
     PLACES AND PIECES OF 8C-1
     ============================================================ */
  /* ---------------- one living shape ----------------
     A body made of fingers and bones that melt into each other. parts: { p: [[x,y,z,r]…] a chain of rounded bones, k: how softly it
     joins what came before it (m) }, box: [[…],[…]] the space it fills, h: size of a cell. Returns the mesh, with .front(x, z), the
     y of its skin as seen from −y (or null). creases: [x, y, z, reach, depth]… small folds pressed in; blush: [x, y, z, reach]… */
  A3.flesh = (K, parts, o) => {
    const T = K.T, h = o.h || 0.0016, [A, B] = o.box, N = [0, 1, 2].map(i => Math.ceil((B[i] - A[i]) / h) + 1), cr = o.creases || [];
    const seg = (x, y, z, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz + 1e-12))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - a[3] - (b[3] - a[3]) * t; };
    const smin = (a, b, k) => { const u = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - u * u * k / 4; };
    const F = (x, y, z) => { let d = 1e9; for (const q of parts) { let e = 1e9; for (let i = 1; i < q.p.length; i++) e = smin(e, seg(x, y, z, q.p[i - 1], q.p[i]), 0.0035); d = d > 1 ? e : smin(d, e, q.k || 0.002); } for (const c of cr) { const r2 = ((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / (c[3] * c[3]); if (r2 < 6) d += c[4] * Math.exp(-r2); } return d; };
    const [nx, ny, nz] = N, V = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[at(i, j, k)] = F(A[0] + i * h, A[1] + j * h, A[2] + k * h);
    const id = new Int32Array(nx * ny * nz).fill(-1), P = [], ix = [], CN = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = CN.map(c => V[at(i + c[0], j + c[1], k + c[2])]); let n = 0, s = [0, 0, 0]; for (const [a, b] of ED) if ((v[a] < 0) !== (v[b] < 0)) { const t = v[a] / (v[a] - v[b]); n++; for (let q = 0; q < 3; q++) s[q] += CN[a][q] + (CN[b][q] - CN[a][q]) * t; } if (n) { id[at(i, j, k)] = P.length / 3; P.push(A[0] + (i + s[0] / n) * h, A[1] + (j + s[1] / n) * h, A[2] + (k + s[2] / n) * h); } }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const a = V[at(i, j, k)] < 0, X = V[at(i + 1, j, k)] < 0, Y = V[at(i, j + 1, k)] < 0, Z = V[at(i, j, k + 1)] < 0; if (a !== X) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], a); if (a !== Y) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], a); if (a !== Z) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], a); }
    const n = P.length / 3, nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), e = 0.0004, bl = o.blush || [];
    for (let i = 0; i < n; i++) {
      let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; for (let q = 0; q < 2; q++) { const f = F(x, y, z), g = [F(x + e, y, z) - F(x - e, y, z), F(x, y + e, z) - F(x, y - e, z), F(x, y, z + e) - F(x, y, z - e)], l = Math.hypot(...g) || 1; if (q === 0) { x -= g[0] / l * f; y -= g[1] / l * f; z -= g[2] / l * f; } else nor.set([g[0] / l, g[1] / l, g[2] / l], i * 3); }
      P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; uv[i * 2] = x / (o.tile || 0.05); uv[i * 2 + 1] = (z + 0.6 * y) / (o.tile || 0.05);
      let r = 0, c = 0; for (const b of bl) r = Math.max(r, Math.exp(-((x - b[0]) ** 2 + (y - b[1]) ** 2 + (z - b[2]) ** 2) / (b[3] * b[3]))); for (const b of cr) c = Math.max(c, b[4] > 0 ? Math.exp(-((x - b[0]) ** 2 + (y - b[1]) ** 2 + (z - b[2]) ** 2) / (b[3] * b[3])) : 0); col.set([1 - 0.16 * c, 1 - 0.13 * r - 0.30 * c, 1 - 0.15 * r - 0.34 * c], i * 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(ix);
    const me = K.mesh(g, o.mat || 'skin', { in: o.in, m: Object.assign({ vertexColors: true }, o.m || {}) });
    me.front = (x, z) => { for (let y = A[1]; y < B[1]; y += 0.0006) if (F(x, y, z) < 0) return y; return null; }; return me;
  };

  /* a dark hall with a polished floor, for looking at a field: floor, far walls, a truss with small lamps */
  A3.hall = (K, o) => {
    o = Object.assign({ w: 9, d: 9, h: 3.6 }, o); const g = K.group(o), T = K.T, tx = K.tex.slate().clone(); tx.repeat.set(9, 9); tx.needsUpdate = true; K.sc.trash.push(tx);
    K.mesh(new T.PlaneGeometry(o.w, o.d), 'slate', { in: g, cast: false, m: { map: tx, color: '#5B6B86', roughness: 0.22, bumpMap: null, clearcoat: 0.8, clearcoatRoughness: 0.25 } });
    const wall = new T.Mesh(new T.CylinderGeometry(o.w / 2, o.w / 2, o.h, 48, 1, true).rotateX(Math.PI / 2), new T.ShaderMaterial({ side: T.BackSide, toneMapped: false, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 p; void main(){ float a = atan(p.y, p.x) * 24.0 / 3.14159; float rib = smoothstep(0.46, 0.5, abs(fract(a) - 0.5)); float h = clamp(p.z / ' + o.h.toFixed(1) + ' + 0.5, 0.0, 1.0); vec3 c = mix(vec3(0.050, 0.066, 0.110), vec3(0.018, 0.024, 0.046), h); c += rib * 0.022; c += exp(-h * 26.0) * vec3(0.06, 0.10, 0.17); gl_FragColor = vec4(c, 1.0); }' })); wall.position.z = o.h / 2; g.add(wall);
    const cl = new T.Mesh(new T.CircleGeometry(o.w / 2, 48).rotateX(Math.PI), new T.MeshBasicMaterial({ color: '#070A12' })); cl.position.z = o.h; g.add(cl);
    [-1.5, 0, 1.5].forEach(y => { K.box([o.w * 0.9, 0.05, 0.05], 'iron', { in: g, at: [0, y, o.h - 0.3], cast: false, m: { color: '#2A3344' } }); });
    return g;
  };
  /* a frosted globe that glows with its charge: .charge(nC, full) */
  A3.globe = (K, r, o) => {
    o = o || {}; const g = K.group(o); g.skin = K.sphere(r, 'plastic', { in: g, m: { color: '#E8ECF2', roughness: 0.30, clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 5, emissive: '#000000', emissiveIntensity: 1 } }); K.cyl(r * 0.16, r * 0.14, 'brass', { in: g, at: [0, 0, r * 0.97] }); if (o.cord) K.cyl(0.0022, o.cord, 'rubber', { in: g, at: [0, 0, r * 1.1], cast: false });
    g.halo = K.glow('#FFFFFF', r * 7, { in: g, alpha: 0 }); g.lamp = K.lamp('#FFFFFF', 0, { in: g, at: [0, 0, 0] });
    g.charge = (q, full) => { const k = Math.min(1, Math.abs(q) / full), c = q > 0 ? '#FF3B34' : '#2F74FF'; g.skin.material.color.set('#C9CED8').lerp(new K.T.Color(c), Math.min(1, k * 1.6)); g.skin.material.emissive.set(q ? c : '#000000'); g.skin.material.emissiveIntensity = 0.42 * k; g.halo.material.color.set(c); g.halo.material.opacity = 0.42 * k; g.lamp.color.set(c); g.lamp.intensity = 7 * k; return g; };
    return g;
  };
  /* a sign printed on a globe or ball, always facing the student */
  A3.sign = (K, size, o) => { const T = K.T, c = document.createElement('canvas'); c.width = c.height = 128; const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; K.sc.trash.push(t); const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthTest: !(o && o.top), depthWrite: false, toneMapped: false })); s.scale.setScalar(size); s.renderOrder = 7; s.userData.lit = true; ((o && o.in) || K.root).add(s); let last; s.write = (q, col) => { const k = q + '|' + col; if (k === last) return s; last = k; const x = c.getContext('2d'); x.clearRect(0, 0, 128, 128); x.fillStyle = col || '#FFFFFF'; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 6; if (q) { x.fillRect(22, 54, 84, 20); if (q > 0) x.fillRect(54, 22, 20, 84); } t.needsUpdate = true; return s; }; return s; };

  /* Coulomb's balance of 1785 at twice its size, its drum cut open at the front: base, glass drum of radius R and height H with a printed ring of
     centimetres, tall tube, fine wire, knob with a dial. .set(knob degrees, arm angle rad from the fixed ball, twist degrees) */
  A3.coulomb = (K, o) => {
    o = Object.assign({ R: 0.25, H: 0.24, a: 0.20, tube: 0.15, ball: 0.015, phi: -1.75 }, o); const g = K.group(o), T = K.T, { R, H, a, tube } = o, zb = H * 0.52, zt = H + 0.03;
    K.lathe([[0, 0], [R + 0.045, 0], [R + 0.048, 0.006], [R + 0.040, 0.016], [R + 0.028, 0.020], [0, 0.020]], 'wood', { in: g, m: { color: '#8E5A34', roughness: 0.4, clearcoat: 0.6 } }); [0.4, 2.5, 4.6].forEach(q => K.cyl(0.012, 0.014, 'brass', { in: g, at: [(R + 0.03) * Math.cos(q), (R + 0.03) * Math.sin(q), -0.012] }));
    const arc = (r, z0, h, from, len, m, ox) => { const c = new T.CylinderGeometry(r, r, h, 72, 1, true, 0, len).rotateX(HP).rotateZ(from).translate(0, 0, z0 + h / 2); return K.mesh(c, m, Object.assign({ in: g }, ox)); }, HP = Math.PI / 2;
    // the drum: glass all round, thinner to the eye at the front where the cut is
    arc(R, 0.02, H, 0, TAU, 'glass', { order: 4, m: { opacity: 0.05, side: T.DoubleSide } }); K.tube(Array.from({ length: 48 }, (_, i) => [R * Math.cos(i / 48 * TAU), R * Math.sin(i / 48 * TAU), 0.021 + H]), 0.0035, 'brass', { in: g, closed: true, steps: 160, seg: 8 });
    K.lathe([[0.024, 0], [R + 0.004, 0], [R + 0.004, 0.004], [0.024, 0.004]], 'glass', { in: g, at: [0, 0, H + 0.022], order: 4, m: { opacity: 0.09 } }); K.lathe([[0.020, 0], [0.042, 0], [0.042, 0.006], [0.030, 0.014], [0.020, 0.016]], 'brass', { in: g, at: [0, 0, H + 0.026] });
    K.lathe([[0.019, 0], [0.019, tube], [0.0175, tube], [0.0175, 0]], 'glass', { in: g, at: [0, 0, H + 0.04], order: 4, m: { opacity: 0.10 } });
    // the head: a dial of degrees that stays, a knob and pointer that turn
    const top = H + 0.04 + tube, hd = K.group({ in: g, at: [0, 0, top] }); K.lathe([[0.016, 0], [0.062, 0], [0.064, 0.003], [0.062, 0.006], [0.016, 0.006]], 'brass', { in: g, at: [0, 0, top] });
    const dl = K.screen(0.122, 0.122, { in: g, at: [0, 0, top + 0.0066], lit: false, clear: true, px: 768 }); dl.paint('d', (x, W) => { const c = W / 2; x.translate(c, c); x.strokeStyle = x.fillStyle = '#2A1C08'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + W * 0.055 + 'px "IBM Plex Sans",sans-serif'; for (let d = 0; d < 360; d += 5) { x.save(); x.rotate(d * Math.PI / 180); x.lineWidth = d % 30 ? 2 : 5; x.beginPath(); x.moveTo(0, -c * 0.97); x.lineTo(0, -c * (d % 30 ? 0.90 : 0.86)); x.stroke(); if (d % 30 === 0) x.fillText(String(d), 0, -c * 0.76); x.restore(); } });
    const kn = K.group({ in: hd }); K.lathe([[0, 0.006], [0.030, 0.006], [0.032, 0.010], [0.030, 0.030], [0.026, 0.034], [0, 0.034]], 'brass', { in: kn, seg: 24 }); for (let i = 0; i < 28; i++) K.box([0.0022, 0.0022, 0.020], 'brass', { in: kn, at: [0.0315 * Math.cos(i / 28 * TAU), 0.0315 * Math.sin(i / 28 * TAU), 0.020], bevel: 0, cast: false }); K.box([0.004, 0.030, 0.0025], 'gloss', { in: kn, at: [0, 0.040, 0.0085], bevel: 0.0008, m: { color: '#C22B2B' } });
    // the wire: far finer in life; its painted stripe shows the twist
    const wl = top - (0.02 + zb) + 0.004, wm = new T.MeshStandardMaterial({ color: '#FFFFFF', metalness: 0.4, roughness: 0.35 }), tw = { value: 0 }, bt = { value: 0 }; wm.onBeforeCompile = sh => { sh.uniforms.tw = tw; sh.uniforms.bt = bt; sh.vertexShader = 'varying vec3 vPw;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPw = position;'); sh.fragmentShader = 'varying vec3 vPw; uniform float tw, bt;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat u = vPw.z / ' + wl.toFixed(4) + '; float an = atan(vPw.y, vPw.x) - bt - tw * u; float st = smoothstep(-0.12, 0.12, sin(an * 2.0)); diffuseColor.rgb = mix(vec3(0.86, 0.30, 0.08), vec3(0.96, 0.92, 0.82), st);'); };
    K.mesh(new T.CylinderGeometry(0.0034, 0.0034, wl, 20, 1).rotateX(HP).translate(0, 0, wl / 2), wm, { in: g, at: [0, 0, 0.02 + zb] });
    // the arm: a thin straw of shellac with the ball at one end and a paper vane at the other
    const arm = K.group({ in: g, at: [0, 0, 0.02 + zb] }); K.rod([-a * 0.62, 0, 0], [a - o.ball, 0, 0], 0.0022, 'plastic', { in: arm, m: { color: '#E8D9A8' } }); K.box([0.020, 0.012, 0.014], 'brass', { in: arm, bevel: 0.002 }); K.box([0.030, 0.0012, 0.034], 'paper', { in: arm, at: [-a * 0.66, 0, 0], bevel: 0 });
    const mv = K.group({ in: arm, at: [a, 0, 0] }), fx = K.group({ in: g, at: [a * Math.cos(o.phi), a * Math.sin(o.phi), 0.02 + zb] }); g.balls = [mv, fx].map(q => K.sphere(o.ball, 'gloss', { in: q, m: { color: '#F1EDE2', roughness: 0.25 } }));
    K.rod([a * Math.cos(o.phi), a * Math.sin(o.phi), 0.02 + zb + o.ball], [a * Math.cos(o.phi), a * Math.sin(o.phi), H + 0.05], 0.0026, 'plastic', { in: g, m: { color: '#E8D9A8' } }); K.cyl(0.010, 0.012, 'brass', { in: g, at: [a * Math.cos(o.phi), a * Math.sin(o.phi), H + 0.022] });
    g.z0 = 0.02 + zb; g.top = top; g.arm = arm; g.phi = o.phi; g.a = a; g.R = R; g.moving = mv; g.fixed = fx; g.fixedAt = [a * Math.cos(o.phi), a * Math.sin(o.phi), g.z0];
    g.set = (knob, th) => { kn.rotation.z = -knob * Math.PI / 180; arm.rotation.z = o.phi + th; tw.value = -(knob * Math.PI / 180) - th; bt.value = o.phi + th; g.moveAt = [a * Math.cos(o.phi + th), a * Math.sin(o.phi + th), g.z0]; return g; };
    K.contact(R * 1.5, { in: g }); return g;
  };

  /* the inside of a space station's airlock: a padded barrel along y, rings, handrails, a hatch with a round window at the far end */
  A3.airlock = (K, o) => {
    o = Object.assign({ r: 0.86, y0: -1.5, y1: 0.95 }, o); const g = K.group(o), T = K.T, { r, y0, y1 } = o, HP = Math.PI / 2, L = y1 - y0;
    const c = document.createElement('canvas'); c.width = 2048; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#C9CDD0'; x.fillRect(0, 0, 2048, 512);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { const X = i * 128, Y = j * 128, v = 196 + Math.floor(hsh(i, j) * 26); x.fillStyle = `rgb(${v},${v + 2},${v + 3})`; x.fillRect(X + 3, Y + 3, 122, 122); x.strokeStyle = 'rgba(70,80,92,.55)'; x.lineWidth = 2; x.strokeRect(X + 5, Y + 5, 118, 118); const k = hsh(i, j + 9); if (k > 0.7) { x.fillStyle = '#8F99A4'; x.fillRect(X + 22, Y + 30, 84, 62); x.fillStyle = '#5C6875'; for (let n = 0; n < 6; n++) x.fillRect(X + 28, Y + 37 + n * 9, 72, 4); } else if (k > 0.5) { x.fillStyle = '#E3E6E8'; x.fillRect(X + 18, Y + 24, 90, 34); x.fillStyle = '#3E4A58'; x.font = '600 13px sans-serif'; x.fillText(['PUMP', 'VALVE 2', 'O2 LINE', 'LIGHT 4'][Math.floor(hsh(i, j + 5) * 4)], X + 26, Y + 46); } else if (k > 0.38) { x.fillStyle = '#B7402F'; x.fillRect(X + 40, Y + 50, 50, 10); } [[12, 12], [116, 12], [12, 116], [116, 116]].forEach(q => { x.fillStyle = '#7E8893'; x.beginPath(); x.arc(X + q[0], Y + q[1], 3, 0, 7); x.fill(); }); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; K.sc.trash.push(t);
    const w = K.mesh(new T.CylinderGeometry(r, r, L, 96, 1, true), 'matt', { in: g, at: [0, (y0 + y1) / 2, 0], cast: false, m: { map: t, color: '#8D98A6', roughness: 0.7, side: T.BackSide } }); void w;
    for (let i = 0; i < 4; i++) K.mesh(new T.TorusGeometry(r - 0.012, 0.022, 10, 80).rotateX(HP), 'aluminium', { in: g, at: [0, y0 + 0.5 + i * 0.55, 0], cast: false }); [0.8, 2.35, 3.95, 5.5].forEach(a => { const X = (r - 0.07) * Math.cos(a), Z = (r - 0.07) * Math.sin(a); K.tube([[X * 1.07, -0.55, Z * 1.07], [X, -0.50, Z], [X, 0.55, Z], [X * 1.07, 0.60, Z * 1.07]], 0.011, 'gloss', { in: g, m: { color: '#E0B32E' }, tension: 0.1 }); });
    // the hatch: a domed plate, its wheel, and a window full of Earth's edge
    const e = K.group({ in: g, at: [0, y1, 0] }); K.mesh(new T.CircleGeometry(r, 72).rotateX(HP), 'aluminium', { in: e, cast: false, m: { color: '#9AA4AE' } }); K.mesh(new T.TorusGeometry(r * 0.80, 0.022, 10, 80).rotateX(HP), 'steel', { in: e, at: [0, -0.012, 0] }); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; K.cyl(0.012, 0.016, 'steel', { in: e, at: [r * 0.9 * Math.cos(a), 0, r * 0.9 * Math.sin(a)], dir: [0, -1, 0], seg: 6 }); }
    const wr = r * 0.44, sp = K.screen(wr * 2, wr * 2, { in: e, at: [0, -0.012, 0], rot: [HP, 0, 0], px: 768, clear: true }); sp.paint('earth', (q, W) => { q.beginPath(); q.arc(W / 2, W / 2, W / 2, 0, TAU); q.clip(); q.fillStyle = '#04060C'; q.fillRect(0, 0, W, W); for (let i = 0; i < 160; i++) { q.fillStyle = 'rgba(255,255,255,' + (0.2 + 0.7 * hsh(i, 4)) + ')'; const k = 0.6 + 1.5 * hsh(i, 5); q.fillRect(hsh(i, 2) * W, hsh(i, 3) * W, k, k); } const R = W * 1.5, cy = W * 2.12, gr = q.createRadialGradient(W * 0.42, cy, R * 0.94, W * 0.42, cy, R * 1.045); gr.addColorStop(0, '#1D5C9C'); gr.addColorStop(0.42, '#3F8CCB'); gr.addColorStop(0.55, '#A9DBFA'); gr.addColorStop(0.62, 'rgba(120,190,255,.55)'); gr.addColorStop(1, 'rgba(70,140,255,0)'); q.fillStyle = gr; q.beginPath(); q.arc(W * 0.42, cy, R * 1.05, 0, TAU); q.fill(); q.save(); q.beginPath(); q.arc(W * 0.42, cy, R * 0.99, 0, TAU); q.clip(); for (let i = 0; i < 420; i++) { const a = -HP + (hsh(i, 7) - 0.5) * 0.75, d = R * (0.99 - 0.30 * Math.pow(hsh(i, 8), 1.3)), X = W * 0.42 + Math.cos(a) * d, Y = cy + Math.sin(a) * d, k = W * (0.012 + 0.05 * hsh(i, 9)); q.fillStyle = 'rgba(255,255,255,' + (0.10 + 0.22 * hsh(i, 10)) + ')'; q.beginPath(); q.ellipse(X, Y, k * 1.9, k * 0.34, a + HP + 0.3, 0, TAU); q.fill(); } q.restore(); });
    K.mesh(new T.TorusGeometry(wr, 0.026, 12, 72).rotateX(HP), 'steel', { in: e, at: [0, -0.014, 0] }); return g;
  };
  /* a rubbed rod lying along y */
  A3.rod = (K, len, r, colour, o) => { const g = K.group(o), P = [[0, 0], [r * 0.7, 0], [r, r * 0.4], [r, len - r * 0.4], [r * 0.7, len], [0, len]]; g.body = K.lathe(P, 'gloss', { in: g, dir: [0, 1, 0], at: [0, -len / 2, 0], m: { color: colour || '#C9782E', roughness: 0.22 } }); return g; };
  /* the spring launcher: a tube on a jointed arm; .pull(0…1) draws its plunger back */
  A3.launcher = (K, o) => { const g = K.group(o); K.lathe([[0.011, 0], [0.011, 0.11], [0.0085, 0.11], [0.0085, 0]], 'aluminium', { in: g, dir: [1, 0, 0], at: [-0.115, 0, 0] }); K.lathe([[0.011, 0], [0.0135, 0], [0.0135, 0.008], [0.011, 0.008]], 'gloss', { in: g, dir: [1, 0, 0], at: [-0.012, 0, 0], m: { color: '#D9402F' } }); K.box([0.05, 0.024, 0.012], 'plastic', { in: g, at: [-0.075, 0, -0.016], m: { color: '#2B3547' } }); const p = K.group({ in: g }); K.rod([-0.17, 0, 0], [-0.03, 0, 0], 0.0035, 'chrome', { in: p }); K.cyl(0.010, 0.008, 'gloss', { in: p, dir: [1, 0, 0], at: [-0.178, 0, 0], m: { color: '#D9402F' } }); const sp = K.tube(Array.from({ length: 73 }, (_, i) => [-0.115 + i / 72 * 0.08, 0.0062 * Math.cos(i / 72 * TAU * 9), 0.0062 * Math.sin(i / 72 * TAU * 9)]), 0.0011, 'steel', { in: g, steps: 260, seg: 6 }); void sp; g.pull = k => { p.position.x = -0.05 * k; g.knob = -0.178 - 0.05 * k; return g; }; return g.pull(0); };

  /* ---------------- the ice hall ---------------- */
  /* one curling sheet along +x from the near rings, with boards, side sheets, stands and lamps; ice lets a little reflection through */
  A3.rink = (K, o) => {
    o = Object.assign({ floor: 'ice' }, o); const g = K.group(), T = K.T, L = 45, W = 4.75, x0 = -6, HP = Math.PI / 2, house = 34;
    const c = document.createElement('canvas'); c.width = 4096; c.height = 512; const x = c.getContext('2d'), X = m => (m - x0) / (L + 6) * 4096, S = 4096 / (L + 6), Y = m => 256 + m * 512 / W;
    if (o.floor === 'ice') { x.fillStyle = '#EEF5F9'; x.fillRect(0, 0, 4096, 512); for (let i = 0; i < 9000; i++) { x.fillStyle = hsh(i, 1) > 0.5 ? 'rgba(255,255,255,.55)' : 'rgba(150,186,206,.20)'; x.fillRect(hsh(i, 2) * 4096, hsh(i, 3) * 512, 2, 2); } const ring = (m, r, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(X(m), 256, r * S, r * 512 / W, 0, 0, TAU); x.fill(); }; [house, 0].forEach(m => { ring(m, 1.83, '#2F6DB5'); ring(m, 1.22, '#F4F8FA'); ring(m, 0.61, '#CC3B36'); ring(m, 0.15, '#F4F8FA'); }); x.fillStyle = '#3A6EA8'; x.fillRect(0, 254, 4096, 3); [house, 0].forEach(m => { x.fillRect(X(m) - 1.5, 0, 3, 512); }); x.fillStyle = '#CC3B36'; [6.4, house - 6.4].forEach(m => x.fillRect(X(m) - 4, 0, 8, 512)); }
    else if (o.floor === 'wood') { for (let i = 0; i < 102; i++) for (let j = 0; j < 16; j++) { const v = 0.85 + 0.25 * hsh(i, j); x.fillStyle = `rgb(${Math.round(190 * v)},${Math.round(138 * v)},${Math.round(84 * v)})`; x.fillRect(i * 40.2 + (j % 2) * 20, j * 32, 39, 31); } }
    else { x.fillStyle = '#353B44'; x.fillRect(0, 0, 4096, 512); for (let i = 0; i < 26000; i++) { x.fillStyle = hsh(i, 1) > 0.5 ? 'rgba(90,98,110,.6)' : 'rgba(20,23,28,.6)'; x.fillRect(hsh(i, 2) * 4096, hsh(i, 3) * 512, 3, 3); } for (let i = 1; i < 25; i++) { x.fillStyle = 'rgba(10,12,16,.7)'; x.fillRect(i * 160, 0, 2, 512); } }
    for (let m = 5; m <= 40; m += 5) { x.fillStyle = o.floor === 'mat' ? '#E8EDF3' : '#24364C'; x.save(); x.translate(X(m), 452); x.scale(1, 512 / W / S); x.rotate(-HP); x.font = '700 30px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(m + ' m', 0, 0); x.restore(); x.fillRect(X(m) - 1, 440 - 60, 2, 28); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 16; K.sc.trash.push(t); const ice = o.floor === 'ice';
    K.mesh(new T.PlaneGeometry(L + 6, W), 'matt', { in: g, at: [x0 + (L + 6) / 2, 0, 0], cast: false, m: { map: t, color: '#FFFFFF', roughness: ice ? 0.30 : 0.7, clearcoat: ice ? 0.5 : 0.1, clearcoatRoughness: 0.32, transparent: ice, opacity: ice ? 0.86 : 1 } }).renderOrder = 0;
    if (ice) K.mesh(new T.PlaneGeometry(L + 6, 60), 'matt', { in: g, at: [x0 + (L + 6) / 2, 0, -0.9], cast: false, receive: false, m: { color: '#B9D3E2' } });
    // the sheets on each side, the dividers between, the hall
    [-1, 1].forEach(k => { K.box([L + 6, 0.09, 0.075], 'gloss', { in: g, at: [x0 + (L + 6) / 2, k * (W / 2 + 0.05), 0.037], m: { color: '#2E4F7A' }, bevel: 0.01 }); K.mesh(new T.PlaneGeometry(L + 6, 9), 'matt', { in: g, at: [x0 + (L + 6) / 2, k * (W / 2 + 4.6), -0.002], cast: false, m: { color: '#DDE9F0', roughness: 0.25, clearcoat: 1 } }); K.box([L + 6, 0.12, 1.0], 'plastic', { in: g, at: [x0 + (L + 6) / 2, k * 11.5, 0.5], m: { color: '#F1F3F5' }, bevel: 0.02, cast: false }); K.box([L + 6, 0.13, 0.22], 'gloss', { in: g, at: [x0 + (L + 6) / 2, k * 11.5, 0.22], m: { color: '#C23A34' }, bevel: 0.01, cast: false }); });
    // the foam wall at 40 m: five thick blocks in tough blue cloth, strapped together (its face stands where the front of the stone gets to)
    for (let i = 0; i < 5; i++) K.box([0.50, W / 5 - 0.012, 0.62], 'fabric', { in: g, at: [40.29 + 0.25, (i - 2) * W / 5, 0.31], bevel: 0.05, m: { color: i % 2 ? '#2F6FB4' : '#E9EEF3', roughness: 0.75 } }); [0.17, 0.46].forEach(z => K.box([0.51, W, 0.035], 'fabric', { in: g, at: [40.29 + 0.245, 0, z], bevel: 0.004, m: { color: '#C23A34', roughness: 0.7 } }));
    // stands full of seats, a far wall, roof beams with long lamps
    const seats = K.swarm(1200, new T.RoundedBoxGeometry(0.42, 0.40, 0.42, 1, 0.05), 'plastic', { in: g, cast: false, receive: false, m: { color: '#FFFFFF', roughness: 0.6 } }); let n = 0; [-1, 1].forEach(k => { for (let r = 0; r < 6; r++) for (let i = 0; i < 100; i++) { seats.at(n, x0 + 0.5 + i * 0.5, k * (13 + r * 0.9), 0.75 + r * 0.5); seats.tint(n++, hsh(i, r) > 0.86 ? ['#C96A4A', '#E3E0D8', '#4A7F9E', '#D6B04A'][i % 4] : '#3F5673'); } }); seats.done(n);
    [-1, 1].forEach(k => K.mesh(new T.PlaneGeometry(L + 16, 7).rotateX(k * HP), new T.MeshBasicMaterial({ color: '#5E7486', side: T.DoubleSide }), { in: g, at: [x0 + L / 2 + 3, k * 18.6, 4], cast: false, receive: false })); K.mesh(new T.PlaneGeometry(38, 8).rotateX(HP).rotateZ(-HP), new T.MeshBasicMaterial({ color: '#7C93A4', side: T.DoubleSide }), { in: g, at: [L + 1, 0, 4], cast: false, receive: false }); K.mesh(new T.PlaneGeometry(L + 30, 38).rotateX(Math.PI), new T.MeshBasicMaterial({ color: '#3C4C5B' }), { in: g, at: [L / 2, 0, 6.6], cast: false, receive: false });
    for (let i = 0; i < 9; i++) { K.box([0.22, 37, 0.34], 'plastic', { in: g, at: [x0 + 3 + i * 5.6, 0, 6.2], cast: false, m: { color: '#8496A6' } }); [-8, -2.7, 2.7, 8].forEach(y => K.box([2.6, 0.32, 0.07], new T.MeshBasicMaterial({ color: '#F4FAFF', toneMapped: false }), { in: g, at: [x0 + 5.8 + i * 5.6, y, 5.9], cast: false })); }
    const bd = K.screen(9, 1.5, { in: g, at: [L + 0.9, 0, 3.2], rot: [HP, -HP, 0], px: 1024 }); bd.paint('b', (q, w, h) => { q.fillStyle = '#122A44'; q.fillRect(0, 0, w, h); q.fillStyle = '#EAF2FA'; q.font = '700 ' + h * 0.46 + 'px "IBM Plex Sans",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('FORCE  AND  MOTION  RINK', w / 2, h / 2); });
    return g;
  };
  /* a curling stone, 29 cm across, standing on z = 0 with its rear face at x = 0; returns the group */
  A3.stone = (K, o) => { const g = K.group(o), R = 0.145, s = K.group({ in: g, at: [R, 0, 0] }); K.lathe([[0, 0.004], [0.055, 0.004], [0.066, 0], [0.074, 0.006], [0.112, 0.020], [0.137, 0.040], [0.1445, 0.055], [0.1445, 0.074], [0.137, 0.089], [0.112, 0.106], [0.070, 0.114], [0, 0.115]], 'stone', { in: s, m: { roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.2, color: '#AEB4BC' }, seg: 80 }); K.lathe([[0.1448, 0.053], [0.1456, 0.055], [0.1456, 0.074], [0.1448, 0.076]], 'matt', { in: s, m: { color: '#8D949D' }, seg: 80 }); K.cyl(0.058, 0.010, 'gloss', { in: s, at: [0, 0, 0.114], m: { color: '#D8322E' } }); K.tube([[0.028, 0, 0.122], [0.030, 0, 0.150], [0.010, 0, 0.168], [-0.055, 0, 0.170], [-0.085, 0, 0.162]], 0.013, 'gloss', { in: s, m: { color: '#D8322E' } }); K.sphere(0.013, 'gloss', { in: s, at: [-0.085, 0, 0.162], m: { color: '#D8322E' } }); return g; };
  /* a round force dial; .show(newtons) of full */
  A3.dial = (K, r, full, unit, o) => { const g = K.group(o), HP = Math.PI / 2; K.cyl(r, r * 0.34, 'chrome', { in: g, dir: [0, -1, 0], at: [0, r * 0.17, 0] }); const f = K.screen(r * 1.86, r * 1.86, { in: g, at: [0, -r * 0.176, 0], rot: [HP, 0, 0], px: 512, clear: true }); f.paint('f', (x, W) => { const c = W / 2; x.fillStyle = '#FBFAF4'; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill(); x.translate(c, c); x.fillStyle = x.strokeStyle = '#1C222B'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + W * 0.085 + 'px "IBM Plex Sans",sans-serif'; for (let i = 0; i <= 30; i++) { const a = (-225 + i * 9) * Math.PI / 180, big = i % 5 === 0; x.lineWidth = big ? 6 : 3; x.beginPath(); x.moveTo(Math.cos(a) * c * 0.92, Math.sin(a) * c * 0.92); x.lineTo(Math.cos(a) * c * (big ? 0.78 : 0.84), Math.sin(a) * c * (big ? 0.78 : 0.84)); x.stroke(); if (big) x.fillText(String(Math.round(i / 30 * full)), Math.cos(a) * c * 0.62, Math.sin(a) * c * 0.62); } x.font = '600 ' + W * 0.075 + 'px "IBM Plex Sans",sans-serif'; x.fillText(unit, 0, c * 0.52); });
    const n = K.group({ in: g, at: [0, -r * 0.19, 0] }); K.box([r * 0.86, r * 0.02, r * 0.045], 'gloss', { in: n, at: [r * 0.28, 0, 0], bevel: 0, cast: false, m: { color: '#D22B22' } }); K.cyl(r * 0.09, r * 0.05, 'plastic', { in: n, dir: [0, -1, 0], m: { color: '#1C222B' } }); g.show = v => { n.rotation.y = (-225 + 270 * clamp(v / full, 0, 1)) * Math.PI / 180; return g; }; return g.show(0); };

  /* ============================================================
     OPEN COUNTRY — land, rain and trees (after the weather unit's own, kept here so that this unit stands alone)
     ============================================================ */
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 2147483647 ^ 0x5bd1e995) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * f * (f * (f * 6 - 15) + 10), v = g * g * g * (g * (g * 6 - 15) + 10); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = 0.5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= 0.5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const TX = {};
  function groundBump(T) {                                         // fine grain for land seen from the air
    if (TX.gb) return TX.gb; const n = 256, c = canvas(n, n), x = c.getContext('2d'), im = x.createImageData(n, n), per = (i, j, m, s) => { const a = i / n * m, b = j / n * m, ia = Math.floor(a), ib = Math.floor(b), u = a - ia, v = b - ib, U = u * u * (3 - 2 * u), V = v * v * (3 - 2 * v), h = (p, q) => hash((p + m) % m, (q + m) % m, s); return lerp(lerp(h(ia, ib), h(ia + 1, ib), U), lerp(h(ia, ib + 1), h(ia + 1, ib + 1), U), V); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const v = 255 * (0.35 * per(i, j, 24, 1) + 0.35 * per(i, j, 56, 2) + 0.3 * per(i, j, 120, 3)), q = (j * n + i) * 4; im.data[q] = im.data[q + 1] = im.data[q + 2] = v; im.data[q + 3] = 255; }
    x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return (TX.gb = t);
  }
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
    return g;
  };
  A3.rain = (K, n, o) => {
    const T = K.T, geo = o.snow ? new T.IcosahedronGeometry(o.r || 0.004, 0) : new T.CylinderGeometry(o.r || 0.0012, o.r || 0.0012, 1, 5, 1).rotateX(Math.PI / 2), sw = K.swarm(n, geo, new T.MeshBasicMaterial({ color: o.colour || (o.snow ? '#FFFFFF' : '#CFE6F5'), transparent: true, opacity: o.alpha || (o.snow ? 0.95 : 0.6), depthWrite: false }), { cast: false, receive: false, order: 4, in: o.in }), R = []; for (let i = 0; i < n; i++) R.push([hash(i, 1, 90) - 0.5, hash(i, 2, 90) - 0.5, hash(i, 3, 90), 0.8 + 0.4 * hash(i, 4, 90)]);
    const q = new T.Quaternion(), Z = new T.Vector3(0, 0, 1), dv = new T.Vector3();
    sw.step = (t, amt, sp, lean, floor) => { const z1 = o.z1, z0 = o.z0, H = z1 - z0, len = o.snow ? 1 : (o.len || 0.05), L = lean || 0; dv.set(L, 0, -1).normalize(); q.setFromUnitVectors(Z, dv); let k = 0; const m = Math.round(clamp(amt, 0, 1) * n); for (let i = 0; i < m; i++) { const r = R[i], f = ((r[2] + t * sp * r[3] / H) % 1 + 1) % 1, z = z1 - f * H, x = o.at[0] + r[0] * o.w + L * f * H + (o.snow ? 0.012 * Math.sin(t * 2 + i) : 0), y = o.at[1] + r[1] * o.d; if (floor && z < floor(x, y)) continue; sw.at(k++, x, y, z, o.snow ? r[3] : [1, 1, len], o.snow ? null : q); } sw.done(k); };
    return sw;
  };
  /* a tree is painted once, dab by dab, lit from the upper left, and stood up on a card that turns to the student: call .face(eye) every frame */
  A3.trees = (K, list, o) => {
    const T = K.T, S = 512, tex = f => { const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); f(x); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; K.sc.trash.push(t); return t; }, dab = (x, u, v, r, a, c, al) => { x.fillStyle = 'rgba(' + c.map(Math.round).join() + ',' + al + ')'; x.beginPath(); x.ellipse(u, v, r, r * 0.55, a, 0, TAU); x.fill(); };
    const limb = (x, u, v, a, l, w, n, k) => { const u1 = u + Math.cos(a) * l, v1 = v + Math.sin(a) * l; x.strokeStyle = n % 2 ? '#4E3A28' : '#5E4631'; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(u, v); x.quadraticCurveTo(u + Math.cos(a - 0.15) * l * 0.5, v + Math.sin(a - 0.15) * l * 0.5, u1, v1); x.stroke(); if (n < 4) for (let i = 0; i < 3; i++) limb(x, u1, v1, a + (i - 1) * 0.55 + (hash(k, i, 71) - 0.5) * 0.5, l * (0.66 + 0.2 * hash(k, i, 72)), w * 0.62, n + 1, k * 3 + i + 1); };
    const broad = tex(x => { limb(x, 256, 505, -HPI, 130, 26, 0, 1); const C = []; for (let i = 0; i < 30; i++) { const a = i * 2.399963, r = 150 * Math.sqrt((i + 0.5) / 30); C.push([256 + r * Math.cos(a) * 1.12, 205 + r * Math.sin(a) * 0.92, 46 + 26 * hash(i, 1, 73)]); } C.sort((p, q) => q[1] - p[1]); C.forEach((q, k) => { for (let i = 0; i < 240; i++) { const a = hash(i, k, 74) * TAU, r = q[2] * Math.sqrt(hash(i, k, 75)), u = Math.cos(a) * r, v = Math.sin(a) * r * 0.85, li = clamp(0.48 - 0.34 * u / q[2] - 0.50 * v / q[2] + 0.22 * (205 - q[1]) / 150 + (hash(i, k, 76) - 0.5) * 0.30, 0, 1); dab(x, q[0] + u, q[1] + v, 3.2 + 3.4 * hash(i, k, 77), hash(i, k, 78) * 3, [26 + 128 * li, 48 + 122 * li, 22 + 50 * li], 0.96); } }); });
    const pine = tex(x => { x.fillStyle = '#4A3524'; x.fillRect(249, 60, 14, 450); for (let k = 0; k < 24; k++) { const f = k / 23, y = 24 + f * 420, w = 14 + 150 * Math.pow(f, 0.9) * (0.85 + 0.25 * hash(k, 1, 79)); for (let i = 0; i < 130; i++) { const s = hash(i, k, 80) * 2 - 1, u = s * w, d = Math.abs(s), v = y + d * w * 0.34 + 16 * hash(i, k, 81), li = clamp(0.30 - 0.32 * s + 0.45 * (1 - (v - y) / (w * 0.34 + 18)) + (hash(i, k, 82) - 0.5) * 0.28, 0, 1); x.strokeStyle = 'rgb(' + [16 + 78 * li, 38 + 88 * li, 26 + 46 * li].map(Math.round).join() + ')'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(256 + u, v); x.lineTo(256 + u + Math.sign(s) * (9 + 9 * hash(i, k, 83)), v + 7 + 9 * hash(i, k, 84)); x.stroke(); } } });
    const geo = w => { const q = new T.PlaneGeometry(w, 1).rotateX(HPI).translate(0, 0, 0.49), n = q.attributes.normal, p = q.attributes.position; for (let j = 0; j < n.count; j++) { const x = p.getX(j), l = Math.hypot(x, 0.35, 0.9); n.setXYZ(j, x / l, -0.35 / l, 0.9 / l); } return q; };
    const g = K.group(o), qq = new T.Quaternion(), up = new T.Vector3(0, 0, 1), col = new T.Color(), SW = []; let last = [1e9, 0]; [pine, broad].forEach((t, k) => { const A = list.filter(q => (q[4] || 0) === k); if (!A.length) return; const sw = K.swarm(A.length, geo(k ? 1.0 : 0.80), 'matt', { in: g, receive: false, m: { map: t, color: '#FFFFFF', emissiveMap: t, emissive: '#FFFFFF', emissiveIntensity: 0.30, alphaTest: 0.45, side: T.DoubleSide, roughness: 1, envMapIntensity: 0.8 } }); A.forEach((q, i) => { col.setHSL(0.20 + 0.10 * hash(i, 3, 60), 0.16 * hash(i, 4, 60), 0.76 + 0.20 * hash(i, 5, 60)); sw.tint(i, col); }); SW.push([sw, A]); });
    g.face = e => { if (Math.hypot(e[0] - last[0], e[1] - last[1]) < 0.02) return g; last = [e[0], e[1]]; SW.forEach(([sw, A]) => { A.forEach((q, i) => { qq.setFromAxisAngle(up, Math.atan2(e[1] - q[1], e[0] - q[0]) + HPI); const z = q[3] * (0.85 + 0.3 * hash(i, 2, 60)), w = z * (0.9 + 0.25 * hash(i, 6, 60)) * (hash(i, 7, 60) > 0.5 ? 1 : -1); sw.at(i, q[0], q[1], q[2], [w, z, z], qq); }); sw.done(); }); return g; }; return g.face([0, -5]);
  };
  A3.noise = noise;

  /* ============================================================
     MAGNETIC APPARATUS (8C-2)
     ============================================================ */
  const NC = '#D8332E', SC = '#2B62D9';
  /* a letter or a few words on a small plate */
  A3.word = (K, w, h, text, o) => { o = Object.assign({ ink: '#FFFFFF', px: 256 }, o); const s = K.screen(w, h, Object.assign({ lit: false, clear: true }, o)); s.write = (t, ink) => s.paint(t + (ink || ''), (x, W, H) => { if (o.paper) { x.fillStyle = o.paper; x.fillRect(0, 0, W, H); } x.fillStyle = ink || o.ink; x.font = '800 ' + H * 0.80 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, W / 2, H * 0.54, W * 0.94); }); s.write(text); return s; };
  /* one piece of a grey ceramic magnet lying along x, its N end at +x. .size(l) sets its length; each end wears a painted cap */
  A3.barPiece = (K, w, h, o) => {
    const g = K.group(o), see = o && o.see, D = 0.0135, body = K.box([1, w, h], 'stone', { in: g, bevel: 0, m: Object.assign({ color: see ? '#7F8794' : '#5A5F68', roughness: 0.55 }, see ? { transparent: true, opacity: see, depthWrite: false } : {}) }), cap = k => {
      const q = K.group({ in: g }), C = k > 0 ? NC : SC, t = k > 0 ? 'N' : 'S'; K.box([0.0016, w * 1.005, h * 1.005], 'gloss', { in: q, bevel: 0, m: { color: C, roughness: 0.35 } }); const band = [K.box([D, w * 1.006, 0.0004], 'gloss', { in: q, at: [-k * D / 2, 0, h / 2 + 0.0002], bevel: 0, m: { color: C } }), K.box([D, 0.0004, h * 1.006], 'gloss', { in: q, at: [-k * D / 2, -w / 2 - 0.0002, 0], bevel: 0, m: { color: C } }), K.box([D, 0.0004, h * 1.006], 'gloss', { in: q, at: [-k * D / 2, w / 2 + 0.0002, 0], bevel: 0, m: { color: C } })];
      A3.word(K, w * 0.8, h * 0.8, t, { in: q, at: [k * 0.0010, 0, 0], rot: [HPI, k * HPI, 0] }); const ws = [A3.word(K, 0.0115, 0.0125, t, { in: q, at: [-k * D / 2, 0, h / 2 + 0.0007], px: 128 }), A3.word(K, 0.0115, 0.0125, t, { in: q, at: [-k * D / 2, -w / 2 - 0.0008, 0], rot: [HPI, 0, 0], px: 128 }), A3.word(K, 0.0115, 0.0125, t, { in: q, at: [-k * D / 2, w / 2 + 0.0008, 0], rot: [HPI, Math.PI, 0], px: 128 })]; q.fit = l => { const f = Math.min(1, l * 0.42 / D); band.forEach(b => { b.scale.x = f; b.position.x = -k * D * f / 2; }); ws.forEach(b => { b.scale.set(f, f, 1); b.position.x = -k * D * f / 2; }); }; q.top = ws[0]; return q;
    }, cn = cap(1), cs = cap(-1);
    // the letters on top stay the right way up for the student, however the piece is turned
    g.size = (l, ang) => { body.scale.x = l; cn.position.x = l / 2; cs.position.x = -l / 2; cn.fit(l); cs.fit(l); const r = Math.cos(ang || 0) < 0 ? Math.PI : 0; cn.top.rotation.z = cs.top.rotation.z = r; return g; }; return g;
  };
  /* a diamond wire saw: a bow frame that slides on a rail; the wire hangs at z = 0 of the group */
  A3.wireSaw = (K, o) => { const g = K.group(o), W = 0.040; [-1, 1].forEach(k => { K.rod([0, k * W, 0], [0, k * W, 0.075], k < 0 ? 0.0014 : 0.0035, 'steel', { in: g }); K.sphere(0.0026, 'brass', { in: g, at: [0, k * W, 0] }); }); K.box([0.014, W * 2 + 0.014, 0.010], 'gloss', { in: g, at: [0, 0, 0.078], m: { color: '#E0A92E' }, bevel: 0.003 }); K.cyl(0.010, 0.018, 'plastic', { in: g, at: [0, 0, 0.083], m: { color: '#20262F' } }); K.rod([0, -W, 0], [0, W, 0], 0.0006, 'chrome', { in: g }); return g; };
  /* paper clips, many of one shape */
  A3.clips = (K, n, o) => { const T = K.T, P = [[0.0, -0.0135], [0.0, 0.010], [0.0022, 0.0135], [0.0046, 0.010], [0.0046, -0.012], [0.0018, -0.016], [-0.0016, -0.012], [-0.0016, 0.006]].map(p => new T.Vector3(p[0], 0, p[1])); return K.swarm(n, new T.TubeGeometry(new T.CatmullRomCurve3(P, false, 'catmullrom', 0.3), 46, 0.00042, 6), 'steel', Object.assign({ m: { roughness: 0.25, color: '#DCE3EA' } }, o)); };
  /* a pocket compass: brass case, card, glass, and a needle that turns (and tips, if o.dip). .point(degrees east of north, dip) with north along +y */
  A3.compass = (K, r, o) => {
    o = o || {}; const g = K.group(o); K.lathe([[0, 0], [r, 0], [r * 1.06, r * 0.05], [r * 1.06, r * 0.26], [r * 0.97, r * 0.28], [r * 0.95, r * 0.10], [0, r * 0.10]], 'brass', { in: g }); const c = K.screen(r * 1.86, r * 1.86, { in: g, at: [0, 0, r * 0.105], lit: false, clear: true, px: 512 }); c.paint('c', (x, W) => { const R = W / 2; x.translate(R, R); x.fillStyle = '#FBF7EA'; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.strokeStyle = x.fillStyle = '#28303C'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let d = 0; d < 360; d += 10) { x.save(); x.rotate(d * Math.PI / 180); x.lineWidth = d % 30 ? 3 : 6; x.beginPath(); x.moveTo(0, -R * 0.97); x.lineTo(0, -R * (d % 30 ? 0.90 : 0.86)); x.stroke(); x.restore(); } x.font = '800 ' + R * 0.24 + 'px "IBM Plex Sans",sans-serif'; [['N', 0, -1], ['E', 1, 0], ['S', 0, 1], ['W', -1, 0]].forEach(q => x.fillText(q[0], q[1] * R * 0.68, q[2] * R * 0.68)); });
    const n = K.group({ in: g, at: [0, 0, r * 0.20] }), T = K.T, half = k => { const s = new T.Shape([[-r * 0.075, 0], [r * 0.075, 0], [0, k * r * 0.80]].map(p => new T.Vector2(p[0], p[1]))); return K.mesh(new T.ExtrudeGeometry(s, { depth: r * 0.02, bevelEnabled: false }), 'gloss', { in: n, m: { color: k > 0 ? NC : '#E9EDF2', side: T.DoubleSide } }); }; half(1); half(-1); K.cyl(r * 0.05, r * 0.05, 'brass', { in: n, at: [0, 0, -r * 0.01] }); K.lathe([[0, 0], [r * 0.95, 0], [r * 0.95, r * 0.01], [0, r * 0.01]], 'glass', { in: g, at: [0, 0, r * 0.265], order: 4 });
    g.point = (e, dip) => { n.rotation.set(0, 0, 0); n.rotation.order = 'ZXY'; n.rotation.z = -e * Math.PI / 180; n.rotation.x = -(dip || 0) * Math.PI / 180; return g; }; K.contact(r * 1.3, { in: g }); return g;
  };
  /* a picture frame with depth for a magnified view: front opening w × h, on two legs */
  A3.window3 = (K, w, h, legs, o) => { const g = K.group(o), al = 'aluminium'; K.box([w + 0.014, 0.05, 0.007], al, { in: g, at: [0, 0, h / 2 + 0.0035], bevel: 0.002 }); K.box([w + 0.014, 0.05, 0.007], al, { in: g, at: [0, 0, -h / 2 - 0.0035], bevel: 0.002 }); [-1, 1].forEach(k => K.box([0.007, 0.05, h], al, { in: g, at: [k * (w / 2 + 0.0035), 0, 0], bevel: 0.002 })); K.box([w, 0.002, h], 'matt', { in: g, at: [0, 0.024, 0], bevel: 0, m: { color: '#0B1220' } }); if (legs) [-0.36, 0.36].forEach(x => K.cyl(0.004, legs, 'chrome', { in: g, at: [x * w, 0.0, -h / 2 - legs] })); return g; };
  /* a coil round the z axis whose turns can grow: .wind(turns, r0, z0, length, wire radius) rebuilds it in layers */
  A3.coil = (K, colour, o) => { const g = K.group(o), T = K.T; let m = null, key = ''; g.wind = (n, r0, z0, len, rw, even) => { const k = [n.toFixed(2), r0, z0, len, rw, even].join(); if (k === key) return g; key = k; if (m) { m.geometry.dispose(); g.remove(m); m = null; } if (n < 0.02) return g; const full = Math.max(1, Math.floor(len / (2 * rw))), per = even ? n / Math.ceil(n / full) : full, P = [], N = Math.ceil(n * 18); for (let i = 0; i <= N; i++) { const t = n * i / N, L = Math.min(even ? Math.ceil(n / full) - 1 : 1e9, Math.floor(t / per + 1e-9)), f = (t - L * per) / per, z = L % 2 ? 1 - f : f, r = r0 + rw + L * rw * 1.8, a = t * TAU; P.push(new T.Vector3(r * Math.cos(a), r * Math.sin(a), z0 + rw + z * (len - 2 * rw))); } g.end = P[P.length - 1]; m = K.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), Math.min(5200, N), rw, 6), 'copper', { in: g, m: { color: colour || '#C8612E', roughness: 0.3 } }); return g; }; return g; };
  /* a scrapyard crane seen from the side: tower, jib along +x, a round electromagnet on a chain; .put(x, z) moves it. 1 unit = 1 m × o.s */
  A3.crane = (K, o) => {
    o = Object.assign({ h: 9, jib: 11 }, o); const g = K.group(o), Y = { m: { color: '#E2A21F', roughness: 0.45, metalness: 0.2 }, in: g }, bar = (a, b, r) => K.rod(a, b, r || 0.07, 'plastic', Y); const w = 0.7; [[-w, -w], [w, -w], [w, w], [-w, w]].forEach(c => bar([c[0], c[1], 0], [c[0], c[1], o.h], 0.09)); for (let i = 0; i < 6; i++) { const z = i * o.h / 6, z2 = z + o.h / 6; bar([-w, -w, z], [w, -w, z2], 0.045); bar([w, -w, z], [w, w, z2], 0.045); bar([-w, w, z], [w, w, z2], 0.045); bar([-w, -w, z2], [w, -w, z2], 0.045); bar([-w, w, z2], [-w, -w, z], 0.045); } K.box([3.0, 3.0, 0.5], 'stone', { in: g, at: [0, 0, 0.25] });
    K.box([1.7, 1.6, 1.5], 'gloss', { in: g, at: [0.3, -0.1, o.h + 0.75], m: { color: '#E2A21F' }, bevel: 0.1 }); K.box([0.08, 1.2, 0.8], 'glass', { in: g, at: [1.17, -0.1, o.h + 0.95], m: { color: '#9FD0E6', opacity: 0.5 } }); [-0.4, 0.4].forEach(y => bar([-3.4, y, o.h + 1.7], [o.jib, y, o.h + 1.7], 0.08)); bar([-3.2, 0, o.h + 2.5], [o.jib - 0.4, 0, o.h + 2.3], 0.08); for (let i = 0; i < 13; i++) { const x = -3 + i * (o.jib + 2.6) / 13, x2 = x + (o.jib + 2.6) / 13; bar([x, -0.4, o.h + 1.7], [(x + x2) / 2, 0, o.h + 2.42], 0.035); bar([(x + x2) / 2, 0, o.h + 2.42], [x2, 0.4, o.h + 1.7], 0.035); } K.box([1.4, 1.2, 1.0], 'stone', { in: g, at: [-2.9, 0, o.h + 1.2] });
    const tr = K.group({ in: g }); K.box([0.7, 1.0, 0.25], 'steel', { in: tr, at: [0, 0, o.h + 1.55] }); const chain = [-0.12, 0.12].map(y => K.cyl(0.035, 1, 'steel', { in: tr, at: [0, y, 0], bevel: 0 })), m = K.group({ in: tr }); K.lathe([[0, 0], [0.62, 0], [0.62, 0.05], [0.66, 0.10], [0.66, 0.42], [0.58, 0.52], [0.20, 0.56], [0, 0.56]], 'castIron', { in: m, m: { color: '#4B5563' } }); K.lathe([[0.30, -0.006], [0.52, -0.006], [0.52, 0.01], [0.30, 0.01]], 'copper', { in: m }); [0, 2.1, 4.2].forEach(a => K.rod([0.5 * Math.cos(a), 0.5 * Math.sin(a), 0.5], [0, 0, 1.2], 0.03, 'steel', { in: m })); g.magnet = m; g.put = (x, z) => { tr.position.x = x; m.position.z = z; chain.forEach(c => { c.position.z = z + 1.18; c.scale.z = Math.max(0.01, o.h + 1.5 - z - 1.18); }); return g; }; return g.put(5, 4);
  };
  /* a car pressed flat for scrap: a crumpled slab with glass, bumpers and wheels showing at its sides */
  A3.crushedCar = (K, o) => {
    o = Object.assign({ colour: '#2F6DA8' }, o); const g = K.group(o), T = K.T, L = 3.7, W = 1.62, f = (x, y, z) => { const c = 0.10 * Math.abs(((x * 1.9 + z * 1.2 + 9) % 1) - 0.5) + 0.05 * Math.abs(((y * 2.7 + x * 0.8 + 9) % 1) - 0.5) + 0.03 * Math.sin(x * 9 + y * 6); return c - 0.05; };
    const slab = (l, w, h, z, col, m, nx) => { const q = new T.BoxGeometry(l, w, h, nx || 44, 18, 5).toNonIndexed(), P = q.attributes.position; for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), a = P.getZ(k), n = f(x, y, a + z), e = Math.abs(x) / (l / 2); P.setXYZ(k, x + n * 0.7 * Math.sign(x), y + (Math.abs(y) > w * 0.47 ? n * 1.1 : 0), a * (1 - 0.22 * e * e * e) + (Math.abs(a) > h * 0.4 ? n * 0.8 : 0)); } q.computeVertexNormals(); return K.mesh(q, m || 'gloss', { in: g, at: [0, 0, z], m: Object.assign({ color: col, roughness: 0.34, metalness: 0.45, clearcoat: 0.5 }, m ? { metalness: 0.1 } : {}) }); };
    slab(L, W, 0.30, 0.20, o.colour); slab(L * 0.985, W * 0.97, 0.035, 0.365, '#15181D', 'matt'); slab(L * 0.52, W * 0.86, 0.085, 0.42, '#1B2028', 'matt', 26); const roof = slab(L * 0.44, W * 0.88, 0.05, 0.485, o.colour, null, 24); roof.position.x = -0.12;
    // glass crazed white in the flattened windows, lamps, bumpers, a torn door edge
    [-1, 1].forEach(k => { [[-0.55, 0.62], [0.18, 0.60]].forEach(q => K.box([q[1], 0.012, 0.055], 'gloss', { in: g, at: [q[0], k * W * 0.435, 0.428], rot: [0.25 * k, 0.03, 0], bevel: 0.003, m: { color: '#C9DDE4', roughness: 0.25 } })); K.box([0.012, 0.010, 0.26], 'matt', { in: g, at: [-0.16, k * (W / 2 + 0.012), 0.21], bevel: 0, m: { color: '#0E1116' } }); K.box([0.012, 0.010, 0.26], 'matt', { in: g, at: [0.62, k * (W / 2 + 0.014), 0.21], bevel: 0, m: { color: '#0E1116' } }); K.box([0.05, 0.26, 0.09], 'gloss', { in: g, at: [L / 2 + 0.02, k * 0.52, 0.22], bevel: 0.01, m: { color: '#F2EBD2' } }); K.box([0.05, 0.24, 0.07], 'gloss', { in: g, at: [-L / 2 - 0.02, k * 0.55, 0.24], bevel: 0.01, m: { color: '#A3241E' } }); });
    K.box([0.09, W * 0.98, 0.09], 'chrome', { in: g, at: [L / 2 + 0.03, 0, 0.10], rot: [0.05, 0, 0.05], bevel: 0.02 }); K.box([0.09, W * 0.96, 0.09], 'chrome', { in: g, at: [-L / 2 - 0.03, 0, 0.11], rot: [-0.06, 0, -0.04], bevel: 0.02 });
    [[-1.15, -1], [1.18, -1], [-1.15, 1], [1.18, 1]].forEach(([x, k], n) => { const w = K.group({ in: g, at: [x, k * (W * 0.5 - 0.02), 0.17], rot: [0.10 * k, 0.1 * n, 0] }); w.scale.z = 0.62; K.lathe([[0.17, -0.09], [0.29, -0.09], [0.31, -0.06], [0.31, 0.06], [0.29, 0.09], [0.17, 0.09]], 'rubber', { in: w, dir: [0, 1, 0] }); K.lathe([[0, 0.03], [0.05, 0.05], [0.16, 0.03], [0.175, 0.07], [0.175, -0.07], [0, -0.05]], 'aluminium', { in: w, dir: [0, k, 0] }); });
    return g;
  };
  /* the northern (or southern) lights: hanging curtains whose folds move. .set(strength 0…1, t) */
  A3.aurora = (K, o) => { o = Object.assign({ w: 30, h: 9, z: 5, d: 16, n: 3 }, o); const T = K.T, U = { t: { value: 0 }, k: { value: 1 } }, g = K.group(o); for (let c = 0; c < o.n; c++) { const q = new T.PlaneGeometry(o.w, o.h, 220, 1).rotateX(HPI), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i); P.setY(i, 2.2 * Math.sin(x * 0.35 + c * 2.1) + 1.1 * Math.sin(x * 0.9 + c * 4) + 0.3 * Math.sin(x * 2.7 + c)); } const m = new T.Mesh(q, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, toneMapped: false, uniforms: Object.assign({ c: { value: c } }, U), vertexShader: 'varying vec2 u; uniform float t, c; void main(){ u = uv; vec3 p = position; p.y += 0.5 * sin(p.x * 0.8 + t * 0.35 + c) + 0.2 * sin(p.x * 2.3 - t * 0.6); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }', fragmentShader: 'varying vec2 u; uniform float t, k, c; float h(float x){ return fract(sin(x * 127.1) * 43758.5); } float n(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); } void main(){ float r = 0.35 + 0.65 * n(u.x * 130.0 + t * 0.5 + c * 17.0) * n(u.x * 37.0 - t * 0.3); float a = 0.35 + 0.65 * n(u.x * 9.0 + t * 0.12 + c * 5.0); float v = smoothstep(0.0, 0.06, u.y) * pow(1.0 - u.y, 1.7); vec3 col = mix(vec3(0.16, 1.0, 0.45), vec3(0.75, 0.20, 0.75), smoothstep(0.35, 0.95, u.y)); gl_FragColor = vec4(col, 1.0) * r * a * v * k * 0.9 * smoothstep(0.0, 0.1, u.x) * smoothstep(1.0, 0.9, u.x); }' })); m.position.set(0, o.d + c * 3.2, o.z + o.h / 2 + c * 0.6); m.frustumCulled = false; m.renderOrder = 3; m.userData.lit = true; g.add(m); } g.set = (k, t) => { U.k.value = k; U.t.value = t; g.visible = k > 0.01; return g; }; return g; };
})();
