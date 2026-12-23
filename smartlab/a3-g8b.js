/* ============================================================
   A3_8B — the real-3D apparatus of Grade 8 Unit B (Energy in Moving Systems).
   Every piece is built in metres, Z up, at its true size. A lab that draws a
   100 m road or a 45 m bridge puts the piece in a scaled group and says so.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_8B = window.A3_8B || {}, TAU = Math.PI * 2, F = '"IBM Plex Sans",sans-serif';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  A3.hsh = hsh; A3.sm = sm;
  /* a smooth curve through a table [[x, y], …] */
  const curve = tb => { const n = tb.length, m = tb.map((p, i) => { const a = tb[Math.max(0, i - 1)], b = tb[Math.min(n - 1, i + 1)]; return (b[1] - a[1]) / (b[0] - a[0]); }); return x => { if (x <= tb[0][0]) return tb[0][1]; if (x >= tb[n - 1][0]) return tb[n - 1][1]; let i = 0; while (x > tb[i + 1][0]) i++; const h = tb[i + 1][0] - tb[i][0], t = (x - tb[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * tb[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * tb[i + 1][1] + (t3 - t2) * h * m[i + 1]; }; };
  A3.curve = curve;
  /* skin over a set of closed rings: ring(i 0…1, a 0…TAU) → [x, y, z], with flat ends */
  A3.loft = (K, ring, nu, na, mat, o) => {
    const T = K.T, P = [], I = [], id = (i, j) => i * na + j % na;
    for (let i = 0; i <= nu; i++) for (let j = 0; j < na; j++) P.push(...ring(i / nu, j / na * TAU));
    for (let i = 0; i < nu; i++) for (let j = 0; j < na; j++) I.push(id(i, j), id(i, j + 1), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1), id(i + 1, j));
    if (!(o && o.open)) [0, nu].forEach(e => { const b = P.length / 3; let c = [0, 0, 0]; for (let j = 0; j < na; j++) { const k = id(e, j) * 3; for (let q = 0; q < 3; q++) c[q] += P[k + q] / na; P.push(P[k], P[k + 1], P[k + 2]); } P.push(...c); for (let j = 0; j < na; j++) e ? I.push(b + na, b + j, b + (j + 1) % na) : I.push(b + na, b + (j + 1) % na, b + j); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return K.mesh(g, mat, o);
  };
  /* an open sheet: fn(u, v) → [x, y, z] */
  A3.sheet = (K, fn, nu, nv, mat, o) => { const T = K.T, P = [], I = [], C = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { P.push(...fn(i / nu, j / nv)); C.push(i / nu, j / nv); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; I.push(a, b, a + 1, b, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(C, 2)); g.setIndex(I); g.computeVertexNormals(); return K.mesh(g, mat, o); };

  /* ---------------- a family hatchback, 4.1 m long, nose at +x, rear bumper at x = 0 ----------------
     .roll(distance) turns the wheels · .brake(on) lights the lamps · .dip(angle) pitches the body ·
     .crush(metres) folds the front as the crumple zone does */
  A3.car = (K, o) => {
    o = Object.assign({ colour: '#C2332E' }, o); const T = K.T, g = K.group(o), b = K.group({ in: g }), nose = K.group({ in: b });
    const zt = curve([[0, 0.60], [0.05, 0.86], [0.22, 0.97], [0.9, 0.97], [2.9, 0.95], [3.45, 0.88], [3.85, 0.79], [4.02, 0.70], [4.1, 0.56]]), zb = curve([[0, 0.42], [0.18, 0.27], [0.5, 0.20], [3.55, 0.20], [3.9, 0.22], [4.1, 0.30]]), hw = curve([[0, 0.60], [0.10, 0.76], [0.45, 0.86], [2.8, 0.88], [3.5, 0.86], [3.9, 0.80], [4.04, 0.73], [4.1, 0.62]]);
    const se = (c, n) => Math.sign(c) * Math.pow(Math.abs(c), 2 / n), xs = u => 4.1 * (0.5 - 0.5 * Math.cos(Math.PI * u));
    const paint = K.mat('gloss', { color: o.colour, roughness: 0.28, metalness: 0.25 }), glass = K.mat('plastic', { color: '#0E141B', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, metalness: 0.1 }), dark = K.mat('rubber', { color: '#14161A' });
    const skin = (x, a, k) => { const h = (zt(x) - zb(x)) / 2, m = (zt(x) + zb(x)) / 2, s = se(Math.sin(a), 4.2), y = hw(x) * se(Math.cos(a), 4.6) * (1 - 0.05 * Math.max(0, -s) - 0.035 * Math.max(0, s)); return [x, y * (1 + k), m + h * s * (1 + k)]; }, SEAM = 2.95, body = A3.loft(K, (u, a) => skin(xs(u * 0.644676), a, 0), 46, 56, paint, { in: b }), front = A3.loft(K, (u, a) => skin(SEAM + 1.15 * Math.sin(u * Math.PI / 2), a, 0), 40, 56, paint, { in: b });
    // the lines along which the crumple zone folds: seen only by the thermal camera
    const folds = [3.06, 3.28, 3.50, 3.72, 3.92].map(x => { const f = A3.loft(K, (u, a) => skin(x + 0.055 * u, a, 0.012), 2, 56, 'matt', { in: b, open: true, cast: false, m: { color: '#2A1410', side: T.DoubleSide } }); f.visible = false; f.x0 = x; return f; });
    // the cabin: dark glass, with a painted roof, pillars and window line laid over it
    const rz = curve([[0.34, 0.95], [0.62, 1.22], [0.95, 1.40], [1.5, 1.465], [2.0, 1.45], [2.32, 1.36], [2.95, 0.94]]), cab = (x, a, k) => { const z1 = rz(x) + k, h = Math.max(0.01, z1 - 0.90), z = 0.90 + h * (0.5 + 0.5 * se(Math.sin(a), 5)), y = (0.80 + k) * se(Math.cos(a), 5.5) * (1 - 0.42 * (z - 0.90)); return [x, y, z]; };
    const cabin = A3.loft(K, (u, a) => cab(0.36 + 2.57 * u, a, 0), 40, 48, glass, { in: b });
    const roof = A3.sheet(K, (u, v) => cab(0.86 + 1.38 * u, 0.24 * Math.PI + 0.52 * Math.PI * v, 0.010), 24, 20, paint, { in: b }); roof.material.side = T.DoubleSide;
    [1, -1].forEach(w => { const e = (x, z) => { const y = 0.80 * (1 - 0.42 * (z - 0.90)); return [x, w * (y + 0.004), z]; }, pt = (p, r) => K.tube(p, r, paint, { in: b, seg: 8 });
      pt([e(2.93, 0.955), e(2.62, 1.16), e(2.33, 1.345), e(2.05, 1.415), e(1.5, 1.435), e(0.98, 1.375), e(0.64, 1.20), e(0.38, 0.965)], 0.026); pt([e(1.62, 0.95), e(1.66, 1.43)], 0.030); K.tube([e(2.86, 0.968), e(1.6, 0.978), e(0.44, 0.978)], 0.010, 'chrome', { in: b, seg: 8 });
      // door seams, handle, mirror, sill
      const side = (x, z) => [x, w * (hw(x) * 0.998 + 0.002), z]; K.tube([side(2.62, 0.90), side(2.60, 0.60), side(2.52, 0.32)], 0.004, dark, { in: b, seg: 6 }); K.tube([side(1.64, 0.93), side(1.64, 0.60), side(1.62, 0.30)], 0.004, dark, { in: b, seg: 6 }); K.box([0.16, 0.022, 0.026], paint, { in: b, at: side(1.82, 0.80) }); K.box([0.10, 0.17, 0.11], paint, { in: b, at: [2.62, w * 0.90, 1.01], bevel: 0.03 }); K.box([2.0, 0.03, 0.07], dark, { in: b, at: [1.98, w * 0.835, 0.235] });
      // lamps
      const hd = K.sphere(1, K.mat('chrome', { color: '#F4F8FF', emissive: '#DCE9FF', emissiveIntensity: 0.35, roughness: 0.12 }), { in: nose, at: [3.90, w * 0.60, 0.665] }); hd.scale.set(0.13, 0.17, 0.070); hd.rotation.set(0, 0.25, -w * 0.45); });
    const tail = [1, -1].map(w => { const m = K.sphere(1, K.mat('gloss', { color: '#8E1010', emissive: '#FF1A10', emissiveIntensity: 0.1 }), { in: b, at: [0.085, w * 0.60, 0.80] }); m.scale.set(0.06, 0.15, 0.09); return m; }), high = K.box([0.02, 0.34, 0.022], K.mat('gloss', { color: '#8E1010', emissive: '#FF1A10', emissiveIntensity: 0.1 }), { in: b, at: [0.70, 0, 1.285] });
    K.box([0.05, 0.84, 0.13], dark, { in: nose, at: [4.085, 0, 0.42], bevel: 0.02 }); K.box([0.02, 0.62, 0.030], 'chrome', { in: nose, at: [4.085, 0, 0.545] }); K.box([0.05, 1.0, 0.12], dark, { in: b, at: [0.03, 0, 0.44], bevel: 0.02 });
    [[0.005, Math.PI], [4.105, 0]].forEach(([x, r]) => { const q = K.group({ in: x < 1 ? b : nose, at: [x, 0, x < 1 ? 0.63 : 0.42] }); q.rotation.z = r; const s = K.screen(0.46, 0.11, { in: q, at: [0.012, 0, 0], rot: [Math.PI / 2, Math.PI / 2, 0], px: 256, lit: false }); s.paint('p', (c, W, H) => { c.fillStyle = '#F4F2E8'; c.fillRect(0, 0, W, H); c.fillStyle = '#1B2230'; c.font = '700 ' + H * 0.72 + 'px ' + F; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(o.plate || 'KE 8B', W / 2, H * 0.56); }); });
    const wheels = [[0.78, 1], [0.78, -1], [3.28, 1], [3.28, -1]].map(([x, w]) => {
      K.cyl(0.372, 0.10, K.mat('matt', { color: '#0B0C0F' }), { in: b, at: [x, w * 0.775, 0.385], dir: [0, w, 0], bevel: 0.004 });
      const q = K.group({ in: g, at: [x, w * 0.845, 0.315] }), s = K.group({ in: q }); q.rotation.x = -w * Math.PI / 2;
      K.lathe([[0.20, -0.09], [0.29, -0.095], [0.315, -0.07], [0.315, 0.07], [0.29, 0.10], [0.215, 0.098], [0.20, 0.08]], 'rubber', { in: s, seg: 48 }); K.lathe([[0.0, 0.055], [0.05, 0.062], [0.06, 0.05], [0.185, 0.045], [0.203, 0.09], [0.21, 0.09], [0.21, -0.08], [0, -0.08]], 'castIron', { in: s, seg: 48 });
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; K.box([0.15, 0.045, 0.022], 'aluminium', { in: s, at: [Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.070], rot: [0, -0.10, a] }); } K.cyl(0.045, 0.03, 'aluminium', { in: s, at: [0, 0, 0.055] }); K.lathe([[0.190, 0.074], [0.212, 0.080], [0.206, 0.092], [0.190, 0.086]], 'aluminium', { in: s }); s._w = w; return s; });
    g.folds = folds; g.front = front; g.shell = body; const parts = [front].concat(folds).map(m => ({ P: m.geometry.attributes.position, A: m.geometry.attributes.position.array.slice(), g: m.geometry }));
    g.roll = d => wheels.forEach(s => { s.rotation.z = s._w * -d / 0.315 * -1; }); g.brake = on => tail.concat(high).forEach(m => { m.material.emissiveIntensity = on ? 2.4 : 0.1; });
    g.dip = a => { b.rotation.y = a; b.position.z = a * 2.0; }; g.body = b; g.paint = paint; let last = 0;
    g.crush = d => { if (Math.abs(d - last) < 0.002) return; last = d; nose.position.x = -d; const L = 1.15, x0 = 4.1 - L; parts.forEach(q => { for (let i = 0; i < q.P.count; i++) { const x = q.A[i * 3], y = q.A[i * 3 + 1], z = q.A[i * 3 + 2]; if (x <= x0) continue; const f = (x - x0) / L, w = Math.sin(f * 15 + y * 3) * 0.10 * Math.min(1, d / 0.5) * f, up = 0.16 * Math.sin(Math.PI * Math.min(1, f * 1.1)) * d; q.P.setXYZ(i, x0 + (x - x0) * (1 - d / L) + w * 0.3, y * (1 + 0.10 * d * f), z + (z > 0.6 ? up + w : w * 0.3)); } q.P.needsUpdate = true; q.g.computeVertexNormals(); }); };
    K.keep(K.group({ in: b, at: [2.05, 0, 0.75] }), 4.1, 1.7, 1.4); return g;
  };

  /* ---------------- a block of light packing foam in two halves, hinged like a book ----------------
     n lanes side by side along x, each a tunnel running away from the student (+y) from the near face.
     .lane(i, depth) digs the tunnel (m, 0 = whole) · .open(0…1) lifts the top half over to the left ·
     lane i is centred at x = .X(i); the cut between the halves is at z = 0 of the group */
  A3.clay = (K, o) => {
    o = Object.assign({ n: 5, pitch: 0.044, L: 0.30, r: 0.0102, h: 0.030 }, o); const T = K.T, { n, pitch, L, r, h } = o, W = n * pitch, g = K.group(o);
    const cm = K.mat('matt', { color: o.colour || '#4C9CC0', roughness: 0.92, bumpMap: K.tex.grainBump(), bumpScale: 0.5, side: T.DoubleSide });
    const ny = 96, nose = 14, nx = 26, XN = []; for (let k = 0; k <= nx; k++) { const a = -1 + 2 * k / nx; XN.push(Math.abs(a) > 0.77 ? Math.sign(a) * (r + (pitch / 2 - r) * (Math.abs(a) - 0.77) / 0.23) : r * Math.sin(a / 0.77 * Math.PI / 2)); }
    const half = (par, flip) => {
      const b = K.group({ in: par }), strips = [];
      for (let i = 0; i < n; i++) {
        const x0 = (i - (n - 1) / 2) * pitch * (flip ? -1 : 1), geo = new T.BufferGeometry(), P = new Float32Array((ny + 1) * (nx + 1) * 3), I = [], U = [];
        for (let j = 0; j <= ny; j++) for (let k = 0; k <= nx; k++) { U.push(k / nx * 0.3, j / ny * 2); if (j < ny && k < nx) { const a = j * (nx + 1) + k, c = a + nx + 1; I.push(a, a + 1, c, a + 1, c + 1, c); } }
        geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I);
        const fg = new T.BufferGeometry(), Q = new Float32Array((nx + 1) * 6), J = []; for (let k = 0; k < nx; k++) J.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2); fg.setAttribute('position', new T.BufferAttribute(Q, 3)); fg.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((nx + 1) * 4), 2)); fg.setIndex(J);
        const top = K.mesh(geo, cm, { in: b, at: [x0, 0, 0] }), face = K.mesh(fg, cm, { in: b, at: [x0, 0, 0] }); let was = -1;
        strips.push(d => {
          if (Math.abs(d - was) < 1e-5) return; was = d; const thru = d >= L + r, dd = Math.min(d, L + r), y1 = Math.max(0, dd - r);
          for (let j = 0; j <= ny; j++) {
            let y, q; if (d <= 1e-5) { y = j / ny * L; q = 0; } else if (thru) { y = j / ny * L; q = r; } else { const m = ny - 34; if (j <= 20) { y = y1 * j / 20; q = r; } else if (j <= 20 + nose) { const a = (j - 20) / nose * Math.PI / 2; y = y1 + Math.min(r, dd) * Math.sin(a); q = r * Math.cos(a); if (y1 === 0) q = Math.sqrt(Math.max(0, r * r - Math.pow(r - dd + (y - y1), 2))); } else { y = Math.min(L, dd) + Math.max(0, L - dd) * (j - 20 - nose) / (ny - 20 - nose); q = 0; } y = Math.min(y, L); }
            const lip = d > 1e-5 ? 0.0011 * Math.exp(-y / 0.010) : 0;
            for (let k = 0; k <= nx; k++) { const x = XN[k], v = (j * (nx + 1) + k) * 3, z = Math.abs(x) < q ? -Math.sqrt(q * q - x * x) : lip * Math.exp(-(Math.abs(x) - q) / 0.004) * (q > 0 ? 1 : 0) * (Math.abs(x) < pitch * 0.49 ? 1 : 0); P[v] = x; P[v + 1] = y; P[v + 2] = z; if (j === 0) { Q[k * 6] = x; Q[k * 6 + 1] = 0; Q[k * 6 + 2] = z; Q[k * 6 + 3] = x; Q[k * 6 + 4] = 0; Q[k * 6 + 5] = -h; } }
          }
          geo.attributes.position.needsUpdate = fg.attributes.position.needsUpdate = true; geo.computeVertexNormals(); fg.computeVertexNormals(); geo.computeBoundingSphere(); fg.computeBoundingSphere();
        }); strips[i](0);
      }
      const wall = (w, d, at, rot) => K.plane(w, d, cm, { in: b, at, rot }); wall(L, h, [-W / 2, L / 2, -h / 2], [Math.PI / 2, -Math.PI / 2, 0]); wall(L, h, [W / 2, L / 2, -h / 2], [Math.PI / 2, Math.PI / 2, 0]); wall(W, h, [0, L, -h / 2], [Math.PI / 2, 0, 0]); wall(W, L, [0, L / 2, -h], [0, 0, 0]);
      return strips;
    };
    const base = K.group({ in: g }), low = half(base, false), hinge = K.group({ in: g, at: [-W / 2 - 0.003, 0, 0.001] }), page = K.group({ in: hinge, at: [-W / 2 - 0.003, 0, 0] }), up = half(page, true);
    // steel tray, two hinges and a handle
    K.box([W + 0.012, L + 0.008, 0.004], 'steel', { in: g, at: [0, L / 2, -h - 0.002], bevel: 0.001 }); K.box([W + 0.010, L + 0.006, 0.003], 'steel', { in: page, at: [0, L / 2, -h - 0.0015], bevel: 0.001 });
    [0.06, L - 0.06].forEach(y => K.cyl(0.0035, 0.036, 'brass', { in: g, at: [-W / 2 - 0.003, y - 0.018, 0.001], dir: [0, 1, 0] })); K.tube([[-W / 2 + 0.012, L / 2 - 0.05, -h - 0.002], [-W / 2 + 0.012, L / 2 - 0.045, -h - 0.018], [-W / 2 + 0.012, L / 2 + 0.045, -h - 0.018], [-W / 2 + 0.012, L / 2 + 0.05, -h - 0.002]], 0.0028, 'chrome', { in: page });
    g.X = i => (i - (n - 1) / 2) * pitch; g.W = W; g.L = L; g.lane = (i, d) => { low[i](d); up[i](d); };
    g.open = u => { hinge.rotation.y = Math.PI * (1 - sm(u)) - (o.lean || 0.95) * sm(u) * -1; }; g.open(0); return g;
  };

  /* a line with a real thickness through points that move: rope, string, wire, field line. .set([[x,y,z]…]) */
  A3.thread = (K, n, r, mat, o) => {
    const T = K.T, sw = K.swarm(n, new T.CylinderGeometry(1, 1, 1, (o && o.seg) || 8, 1).rotateX(Math.PI / 2).translate(0, 0, 0.5), mat, o), z = new T.Vector3(0, 0, 1), d = new T.Vector3(), q = new T.Quaternion();
    sw.set = (P, k) => { const m = Math.min(n, P.length - 1), R = r * (k || 1); for (let i = 0; i < m; i++) { const a = P[i], b = P[i + 1]; d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = d.length(); if (l < 1e-9) { sw.at(i, a[0], a[1], a[2], 0); continue; } q.setFromUnitVectors(z, d.multiplyScalar(1 / l)); sw.at(i, a[0], a[1], a[2], [R, R, l * 1.02], q); } sw.done(m); return sw; };
    sw.set([[0, 0, 0], [0, 0, 1e-12]]); return sw;
  };
  /* a coil spring along +z from the group's origin: .len(l) stretches it, the wire keeps its turns */
  A3.spring = (K, r, w, turns, o) => { const T = K.T, N = turns * 14, P = []; for (let i = 0; i <= N; i++) { const u = i / N, a = u * turns * TAU, k = u < 0.03 || u > 0.97 ? 0.9 : 1; P.push([Math.cos(a) * r * k, Math.sin(a) * r * k, u]); } const g = K.group(o), geo = new T.BufferGeometry(), nS = 7, V = new Float32Array((N + 1) * nS * 3), I = []; for (let i = 0; i < N; i++) for (let j = 0; j < nS; j++) { const a = i * nS + j, b = i * nS + (j + 1) % nS; I.push(a, b, a + nS, b, b + nS, a + nS); } geo.setAttribute('position', new T.BufferAttribute(V, 3)); geo.setIndex(I); const m = K.mesh(geo, (o && o.mat) || 'steel', { in: g }); m.frustumCulled = false; let was = -1;
    g.len = l => { if (Math.abs(l - was) < 1e-5) return g; was = l; const pitch = l / turns / TAU, L = Math.hypot(r, pitch); for (let i = 0; i <= N; i++) { const p = P[i], a = i / N * turns * TAU, c = Math.cos(a), s = Math.sin(a), bz = r / L, bt = -pitch / L; for (let j = 0; j < nS; j++) { const q = j / nS * TAU, n = Math.cos(q) * w, b = Math.sin(q) * w, v = (i * nS + j) * 3; V[v] = p[0] + c * n - s * bt * b; V[v + 1] = p[1] + s * n + c * bt * b; V[v + 2] = p[2] * l + bz * b; } } geo.attributes.position.needsUpdate = true; geo.computeVertexNormals(); return g; };
    return g.len(o && o.l || 0.1); };

  /* ---------------- the plunger launcher of a pinball table: +y is the way the ball goes ----------------
     the ball rests with its centre at the origin; .pull(d) draws the plunger back d metres; .r = ball radius */
  A3.plunger = (K, o) => {
    o = Object.assign({ r: 0.015, free: 0.20 }, o); const g = K.group(o), r = o.r, zr = -r - 0.004, yb = -r - 0.012 - o.free;
    [-1, 1].forEach(w => K.rod([w * 0.0095, yb - 0.004, -r * 0.92 - 0.001], [w * 0.0095, 0.045, -r * 0.92 - 0.001], 0.003, 'chrome', { in: g }));
    K.box([0.052, o.free + 0.085, 0.009], 'wood', { in: g, at: [0, (yb + 0.045) / 2, zr - 0.008], bevel: 0.0015 });
    K.box([0.044, 0.010, 0.050], 'aluminium', { in: g, at: [0, yb - 0.005, -0.001], bevel: 0.0015 }); K.cyl(0.0085, 0.006, 'brass', { in: g, at: [0, yb - 0.010, 0], dir: [0, -1, 0] }); [-1, 1].forEach(w => K.box([0.006, 0.030, 0.016], 'aluminium', { in: g, at: [w * 0.021, 0.026, -r * 0.7], bevel: 0.001 }));
    const mv = K.group({ in: g }), rod = K.rod([0, -r - 0.012, 0], [0, yb - 0.030, 0], 0.0036, 'chrome', { in: mv }); K.cyl(0.0125, 0.007, 'rubber', { in: mv, at: [0, -r - 0.0075, 0], dir: [0, 1, 0] }); K.cyl(0.0125, 0.005, 'aluminium', { in: mv, at: [0, -r - 0.0125, 0], dir: [0, 1, 0] });
    K.lathe([[0, 0], [0.006, 0], [0.008, 0.004], [0.0145, 0.010], [0.0165, 0.018], [0.0145, 0.026], [0.007, 0.031], [0, 0.032]], 'gloss', { in: mv, at: [0, yb - 0.028, 0], dir: [0, -1, 0], m: { color: '#1F2530' } });
    const sp = A3.spring(K, 0.0105, 0.0012, 17, { in: g, at: [0, yb, 0], rot: [-Math.PI / 2, 0, 0] });
    // the pull, printed beside the rod
    const sc = K.screen(0.012, o.free, { in: g, at: [0.0195, yb + o.free / 2, zr - 0.0032], px: 64, lit: false }); sc.paint('s', (x, W, H) => { x.fillStyle = '#F3EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = '#20262F'; const n = Math.round(o.free * 100); for (let i = 0; i <= n; i++) x.fillRect(0, H - i / n * H - 1, W * (i % 5 ? 0.4 : 0.85), 2); });
    g.knob = [0, yb - 0.045, 0]; g.pull = d => { mv.position.y = -d; sp.len(o.free - d); return g; }; g.pull(0); return g;
  };
  /* a light gate: a U-shaped frame the ball flies through, with a lamp that blinks when the beam is cut. The beam crosses at z = 0 */
  A3.gate = (K, o) => { o = Object.assign({ w: 0.054, up: 0.020, down: 0.045 }, o); const g = K.group(o), m = K.mat('plastic', { color: '#20252E', roughness: 0.5 }); [-1, 1].forEach(s => K.box([0.010, 0.013, o.up + o.down], m, { in: g, at: [s * o.w / 2, 0, (o.up - o.down) / 2], bevel: 0.0015 })); K.box([o.w + 0.010, 0.013, 0.008], m, { in: g, at: [0, 0, -o.down + 0.004], bevel: 0.0015 });
    const b = K.beam('#FF3B30', 0.0007, { in: g }); b.set([-o.w / 2 + 0.005, 0, 0], [o.w / 2 - 0.005, 0, 0]); const l = K.sphere(0.0026, K.mat('gloss', { color: '#3A0B0B', emissive: '#FF2A1E', emissiveIntensity: 0.2 }), { in: g, at: [o.w / 2, 0, o.up + 0.001] }); g.cut = on => { l.material.emissiveIntensity = on ? 3 : 0.2; b.power(on ? 0.1 : 0.8); }; g.cut(false); return g; };
  /* a low-friction bench cart: 16 cm, four wheels in ball races, a tray for slabs. Rolls along x. .roll(x) */
  A3.cart = (K, o) => {
    o = Object.assign({ colour: '#2C6BB0', l: 0.16, w: 0.075, wr: 0.0125 }, o); const g = K.group(o), { l, w, wr } = o, zb = wr * 1.35;
    K.box([l, w, 0.014], 'gloss', { in: g, at: [0, 0, zb + 0.007], m: { color: o.colour, roughness: 0.32 }, bevel: 0.0035 }); K.box([l * 0.72, w * 0.70, 0.004], 'aluminium', { in: g, at: [0, 0, zb + 0.0155], bevel: 0.001 }); [-1, 1].forEach(s => K.box([0.007, w * 0.94, 0.028], 'plastic', { in: g, at: [s * (l / 2 - 0.004), 0, zb + 0.013], m: { color: '#262D38' }, bevel: 0.0015 })); [-1, 1].forEach(s => K.cyl(0.0022, 0.004, 'chrome', { in: g, at: [s * l * 0.30, 0, zb + 0.0165] }));
    const W = []; [-1, 1].forEach(a => [-1, 1].forEach(b => { const q = K.group({ in: g, at: [a * l * 0.33, b * (w / 2 - 0.006), wr] }); q.rotation.x = -b * Math.PI / 2; const s = K.group({ in: q }); K.lathe([[0.003, -0.004], [wr, -0.004], [wr, 0.003], [wr * 0.82, 0.0042], [wr * 0.75, 0.002], [0.004, 0.002], [0.0035, 0.0045], [0, 0.0045]], 'plastic', { in: s, seg: 32, m: { color: '#E9E6DE' } }); for (let i = 0; i < 3; i++) K.box([wr * 1.3, 0.0016, 0.0006], 'plastic', { in: s, at: [0, 0, 0.0024], rot: [0, 0, i * Math.PI / 3], bevel: 0, m: { color: '#4A5565' } }); s._w = b; W.push(s); }));
    g.top = zb + 0.0175; g.roll = x => W.forEach(s => { s.rotation.z = -s._w * x / wr; }); g.keep = K.keep(K.group({ in: g, at: [0, 0, zb + 0.01] }), l, w, 0.05); return g;
  };
  /* an extruded aluminium track along x from 0 to len with two grooves, a printed scale on its near side and levelling feet; its running surface is z = 0 */
  A3.track = (K, len, o) => { o = Object.assign({ w: 0.095, h: 0.026 }, o); const g = K.group(o), { w, h } = o; K.box([len, w, h * 0.55], 'aluminium', { in: g, at: [len / 2, 0, -h * 0.275 - 0.0005], bevel: 0.001 }); [-1, 1].forEach(s => { K.box([len, 0.006, h], 'aluminium', { in: g, at: [len / 2, s * (w / 2 - 0.003), -h / 2 + 0.0035], bevel: 0.001 }); });
    const sc = K.screen(len, 0.016, { in: g, at: [len / 2, -w / 2 - 0.0004, -h / 2 + 0.0035], rot: [Math.PI / 2, 0, 0], px: Math.min(4096, Math.round(len * 1600)), lit: false }); sc.paint('t', (x, W, H) => { x.fillStyle = '#F5D55A'; x.fillRect(0, 0, W, H); x.fillStyle = '#1B1F27'; x.textAlign = 'center'; x.textBaseline = 'bottom'; x.font = '700 ' + H * 0.62 + 'px ' + F; const n = Math.round(len * 100), px = W / n; for (let i = 0; i <= n; i++) x.fillRect(i * px - (i % 10 ? 0.8 : 1.6), 0, i % 10 ? 1.6 : 3.2, H * (i % 10 ? i % 5 ? 0.16 : 0.26 : 0.32)); const e = o.every || 20; for (let i = e; i < n; i += e) x.fillText(i + (i === e ? ' cm' : ''), i * px, H * 1.0); });
    [0.08, len - 0.08].forEach(x => { K.box([0.022, w + 0.05, 0.010], 'castIron', { in: g, at: [x, 0, -h - 0.004], bevel: 0.002 }); [-1, 1].forEach(s => K.cyl(0.009, o.foot || 0.012, 'rubber', { in: g, at: [x, s * (w / 2 + 0.014), -h - 0.009 - (o.foot || 0.012)] })); }); g.floor = -h - 0.009 - (o.foot || 0.012); return g; };

  /* ============================================================
     SHARED BY THE UNIT'S LABS: a second camera, small graphs, the energy account
     ============================================================ */
  const NARW = 560;
  /* two cameras on one scene. o = { theta, phi, box, cap, stack, frac, ir } — see 8B-1. Returns the two rectangles and the second camera */
  A3.split = (S, g, sc, o) => {
    const G = window.GL3, L = window.InsightLab, nar = g.w < NARW, st = nar && o.stack, wr = Math.round(g.w * (o.frac || (nar ? 0.42 : 0.36))), hs = Math.round(g.h * (o.low || 0.42)), a = st ? { x: 0, y: 0, w: g.w, h: g.h - hs } : { x: 0, y: 0, w: g.w - wr, h: g.h }, b = st ? { x: 0, y: g.h - hs + 2, w: g.w, h: hs - 2 } : { x: g.w - wr + 2, y: 46, w: wr - 2, h: g.h - 46 };
    G.draw(g, S, sc, { bg: o.bg || '#141A24', rect: a, ir: o.irMain ? o.ir : null }); const held = sc ? (sc.held || []).slice() : [];
    if (!S.cam2 || S.cam2._for !== S.p.setup) { S.cam2 = L.Camera({ theta: o.theta, phi: o.phi, dist: 1, target: [0, 0, 0], fov: 0.5 }); S.cam2._for = S.p.setup; S.cam2.minDist = 0.001; S.cam2.maxDist = 50; }
    const c = S.cam2, B = o.box, k = Math.min(b.w, b.h) / (2 * Math.tan(c.fov / 2)), W = B[1][0] - B[0][0], H = B[1][2] - B[0][2]; c.theta = o.theta; c.phi = o.phi; c.target = [0, 1, 2].map(i => (B[0][i] + B[1][i]) / 2); c.dist = Math.max(W * k / b.w, H * k / b.h) * 1.12 + (B[1][1] - B[0][1]) / 2;
    if (sc) { G.draw(g, S, sc, { bg: o.bg || '#141A24', rect: b, cam: c, ir: o.ir }); S._gl3 = sc; sc.held = held; }
    const x = g.ctx; x.save(); x.strokeStyle = 'rgba(231,237,251,.75)'; x.lineWidth = 2; x.strokeRect(b.x, b.y, b.w - 1, b.h - 1); x.font = '600 ' + (nar ? 11 : 12) + 'px ' + F; const tw = x.measureText(o.cap).width + 14; x.fillStyle = 'rgba(9,13,23,.86)'; x.fillRect(b.x + 1, b.y + 1, Math.min(tw, b.w - 2), 23); x.fillStyle = '#E7EDFB'; x.textBaseline = 'middle'; x.fillText(o.cap, b.x + 8, b.y + 12.5, b.w - 12); x.restore();
    return { a, b, cam: c };
  };
  A3.span = (a, b, n, f) => Array.from({ length: n + 1 }, (_, i) => { const x = a + (b - a) * i / n; return [x, f(x)]; });
  A3.plotIt = (g, o) => {
    const K = window.KITMS, T = g.theme, Kk = K.plotKey(g, o.key || []), P = g.Plot({ xmin: o.x[0], xmax: o.x[1], ymin: o.y[0], ymax: o.y[1], pad: { t: o.key ? Kk.t : 14 }, xlabel: o.xl, ylabel: o.yl, xticks: o.xt, xfmt: o.xf || (v => String(+v.toFixed(2))), yfmt: o.yf || (v => String(+v.toFixed(2))) }).frame();
    if (o.wait) P.tag((o.x[0] + o.x[1]) / 2, (o.y[0] + o.y[1]) / 2, o.wait, T['text-3'], 'center');
    P.clip(() => { (o.areas || []).forEach(a => P.area(a[0], a[1], g.alpha(a[2], 0.55))); (o.h || []).forEach(h => P.hline(h[0], h[1], [5, 4])); (o.lines || []).forEach(l => { if (l[0].length > 1) P.line(l[0], l[1], l[3] || 2.4, l[2]); }); (o.dots || []).forEach(d => P.dot(d[0], d[1], d[3] || 5, d[2], '#05080F')); });
    (o.tags || []).forEach(t => P.tag(t[0], t[1], t[2], t[4] || T['text-2'], t[3] || 'center', t[5])); if (o.key) Kk.draw(P);
  };
  A3.barsPlot = (g, vals, o) => { const top = o.top || Math.max(1e-9, ...vals.map(v => v[1] || 0)) * 1.22; A3.plotIt(g, { x: [-0.5, vals.length - 0.5], y: [0, top], xl: o.xl, yl: o.yl, xt: vals.map((_, i) => i), xf: v => (vals[Math.round(v)] || [''])[0], areas: vals.map((v, i) => [[[i - 0.3, v[1] || 0], [i + 0.3, v[1] || 0]], 0, v[2] || '#FFB45A']), wait: o.wait, tags: o.wait ? [] : vals.map((v, i) => [i, (v[1] || 0) + top * 0.05, o.f(v[1] || 0), 'center']) }); };
  /* the energy account: a list of stores and one bar that always reaches the same line. A store that nobody has measured yet
     is part of the grey layer. list = [[name, joules, colour, found?]]; returns the rectangle it covers, for the labels to avoid */
  A3.account = (g, list, E0, o) => {
    o = o || {}; const x = g.ctx, nar = g.w < NARW, rows = list.filter(q => q[3] !== false && q[1] > E0 * 1e-5 || q[4]), grey = list.reduce((t, q) => t + (q[3] === false ? q[1] : 0), 0), fs = nar ? 10 : 12, lh = nar ? 15 : 19, w = nar ? 148 : 214, h = lh * (rows.length + 1) + (nar ? 32 : 40), x0 = o.x == null ? 10 : o.x, y0 = o.y == null ? (nar ? 62 : 66) : o.y, f = o.f || (v => v.toFixed(1) + ' J');
    x.save(); x.fillStyle = 'rgba(9,13,23,.86)'; x.strokeStyle = 'rgba(150,170,210,.30)'; x.beginPath(); x.roundRect(x0, y0, w, h, 7); x.fill(); x.stroke(); x.font = '600 ' + fs + 'px ' + F; x.textBaseline = 'middle';
    let y = y0 + lh * 0.7; const row = (n, v, c) => { x.fillStyle = c; x.fillRect(x0 + 8, y - 4, 8, 8); x.fillStyle = '#E7EDFB'; x.textAlign = 'left'; x.fillText(n, x0 + 21, y, w - (nar ? 76 : 92)); x.textAlign = 'right'; x.fillText(f(v), x0 + w - 8, y); y += lh; }; rows.forEach(q => row(q[0], q[1], q[2])); grey > E0 * 0.0005 ? row('not found yet', grey, '#6B7587') : (() => { x.fillStyle = '#8DF0B4'; x.textAlign = 'left'; x.fillText(o.full || 'all of it is found', x0 + 8, y); y += lh; })();
    const bx = x0 + 8, bw = w - 16, by = y0 + h - (nar ? 18 : 22), bh = nar ? 10 : 13; x.fillStyle = 'rgba(255,255,255,.10)'; x.fillRect(bx, by, bw, bh); let q = bx; list.filter(z => z[3] !== false).concat([['', grey, '#6B7587']]).forEach(z => { const k = bw * clamp(z[1] / E0, 0, 1); x.fillStyle = z[2]; x.fillRect(q, by, k, bh); q += k; }); x.strokeStyle = '#FFFFFF'; x.lineWidth = 1.5; x.strokeRect(bx, by, bw, bh); x.restore(); return { x: x0 - 4, y: y0 - 4, w: w + 8, h: h + 8 };
  };
  /* the thermal camera's scale again, with as many decimals as it needs (the engine prints whole degrees) */
  A3.irScale = (g, r, lo, hi, note) => { const x = g.ctx, w = Math.min(270, r.w - 24), X = r.x + r.w - w - 12, Y = r.y + (r.y > 0 ? 58 : 64) , G = window.GL3; const y = r.y + ((window.KITMS && window.KITMS.HDR) || 52) + 6; x.save(); x.fillStyle = 'rgb(9,13,23)'; x.beginPath(); x.roundRect(X, y, w, note ? 44 : 30, 7); x.fill(); for (let i = 0; i < w - 20; i++) { x.fillStyle = '#' + G.irColour(i / (w - 20)).getHexString(); x.fillRect(X + 10 + i, y + 6, 1.5, 7); } const d = hi - lo < 0.5 ? 2 : hi - lo < 5 ? 1 : 0; x.fillStyle = '#E7EDFB'; x.font = '600 11px ' + F; x.textBaseline = 'middle'; [['left', 0], ['center', 0.5], ['right', 1]].forEach(([al, u]) => { x.textAlign = al; x.fillText((lo + (hi - lo) * u).toFixed(d) + ' °C', X + 10 + (w - 20) * u, y + 21.5); }); if (note) { x.textAlign = 'center'; x.fillStyle = '#A9B6D3'; x.fillText(note, X + w / 2, y + 36, w - 12); } x.restore(); };
  A3.dome = (K, top, low, r) => { const T = K.T, c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'), q = x.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, top); q.addColorStop(0.36, top); q.addColorStop(0.5, low); q.addColorStop(1, low); x.fillStyle = q; x.fillRect(0, 0, 4, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; K.sc.trash.push(t); const m = new T.Mesh(new T.SphereGeometry(r || 40, 32, 32).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ map: t, side: T.BackSide, depthWrite: false, toneMapped: false })); m.renderOrder = -10; m.frustumCulled = false; K.root.add(m); return m; };
  /* a hall: concrete floor with painted lines, panelled walls, a row of roof lights. Units are the scene's */
  A3.hall = (K, w, d, h, o) => { o = Object.assign({ wall: '#8E99A6', floor: '#8B9096' }, o); const T = K.T, g = K.group(o), fl = K.box([w, d, 0.02], 'stone', { in: g, at: [0, 0, -0.01], bevel: 0, cast: false, m: { color: o.floor, roughness: 0.55 } }); fl.material.map = fl.material.map.clone(); fl.material.map.repeat.set(w * 1.5, d * 1.5); fl.material.map.needsUpdate = true; K.sc.trash.push(fl.material.map); const wl = K.mat('plaster', { color: o.wall }); K.box([w, 0.02, h], wl, { in: g, at: [0, d / 2, h / 2], bevel: 0, cast: false }); K.box([0.02, d, h], wl, { in: g, at: [-w / 2, 0, h / 2], bevel: 0, cast: false }); K.box([0.02, d, h], wl, { in: g, at: [w / 2, 0, h / 2], bevel: 0, cast: false }); const n = Math.round(w / (h * 0.42)), rib = K.swarm(n + 1, new T.BoxGeometry(h * 0.025, h * 0.03, h), 'steel', { in: g }); for (let i = 0; i <= n; i++) rib.at(i, -w / 2 + i * w / n, d / 2 - h * 0.02, h / 2); rib.done(n + 1); const lm = K.swarm(n, new T.BoxGeometry(w / n * 0.7, d * 0.03, h * 0.012), new T.MeshBasicMaterial({ color: '#FFF6E2', toneMapped: false }), { in: g, cast: false }); for (let i = 0; i < n; i++) lm.at(i, -w / 2 + (i + 0.5) * w / n, d * 0.36, h * 0.93); lm.done(n); return g; };

  /* ============================================================
     THE TREBUCHET STUDIO (8B-3)
     ============================================================ */
  /* a bench-top wooden trebuchet that throws toward +x. The axle is at [0, 0, H]. o = { H, arm, split, cw (kg), hang, colour }.
     .pose({ tip, tail, cw, ball, held, slack }) places every moving part from points [x, z] worked out by the model:
     tip = the throwing end of the arm, tail = the weight end, cw = the middle of the counterweight box, ball = the ball,
     held = the sling still has it */
  A3.trebuchet = (K, o) => {
    o = Object.assign({ H: 0.42, arm: 0.60, split: 4, cw: 1.5, ball: 0.0225, colour: '#D8622B' }, o); const T = K.T, g = K.group(o), W = 0.085, pine = m => Object.assign({ color: '#D9B07A', roughness: 0.62 }, m), wd = (a, b, w, t, m) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), q = K.box([w, t, l], 'wood', { in: g, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dir: d, bevel: Math.min(w, t) * 0.12, m: pine(m) }); return q; };
    const zB = 0.030; [-W, W].forEach(y => { K.box([0.94, 0.030, 0.026], 'wood', { in: g, at: [-0.10, y, zB], bevel: 0.003, m: pine() }); wd([-0.17, y, zB], [0, y, o.H + 0.010], 0.026, 0.020); wd([0.17, y, zB], [0, y, o.H + 0.010], 0.026, 0.020); wd([-0.09, y, o.H * 0.50], [0.09, y, o.H * 0.50], 0.020, 0.012); K.box([0.050, 0.026, 0.046], 'gloss', { in: g, at: [0, y, o.H + 0.004], bevel: 0.005, m: { color: o.colour } }); K.cyl(0.013, 0.006, 'brass', { in: g, at: [0, y + (y > 0 ? 0.013 : -0.019), o.H], dir: [0, 1, 0] }); });
    [-0.55, -0.17, 0.17, 0.345].forEach(x => K.box([0.026, 2 * W + 0.030, 0.022], 'wood', { in: g, at: [x, 0, zB - 0.002], bevel: 0.003, m: pine() })); [[-0.52, -W], [0.33, -W], [-0.52, W], [0.33, W]].forEach(([x, y]) => { K.cyl(0.016, 0.017, 'rubber', { in: g, at: [x, y, 0] }); K.cyl(0.0055, 0.045, 'chrome', { in: g, at: [x, y, 0.012], seg: 12 }); });
    // the smooth trough the ball slides along, a printed rule on its side, the winch and the trigger with its long cord
    K.box([0.66, 0.070, 0.008], 'laminate', { in: g, at: [-0.22, 0, 0.022], bevel: 0.001 }); [-1, 1].forEach(s => K.box([0.66, 0.006, 0.020], 'wood', { in: g, at: [-0.22, s * 0.037, 0.030], bevel: 0.001, m: pine({ color: '#C99A62' }) })); g.floor = 0.026;
    K.cyl(0.014, 2 * W, 'steel', { in: g, at: [-0.53, -W, 0.055], dir: [0, 1, 0] }); K.rod([-0.53, -W - 0.02, 0.055], [-0.53, -W - 0.02, 0.105], 0.004, 'chrome', { in: g }); K.sphere(0.009, 'gloss', { in: g, at: [-0.53, -W - 0.02, 0.108], m: { color: '#22262D' } });
    K.rod([0, -W - 0.012, o.H], [0, W + 0.012, o.H], 0.0050, 'chrome', { in: g });
    const La = o.arm * o.split / (1 + o.split), Lb = o.arm - La, arm = K.group({ in: g, at: [0, 0, o.H] }); const bar = A3.loft(K, (u, a) => { const x = -Lb - 0.018 + (o.arm + 0.030) * u, h = 0.0135 * (1 - 0.45 * clamp((x + Lb) / o.arm, 0, 1)), w = 0.0095 * (1 - 0.30 * clamp((x + Lb) / o.arm, 0, 1)); const c = Math.cos(a), s2 = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s2), 5), -0.2); return [x, w * c * q, h * s2 * q]; }, 24, 28, 'wood', { in: arm, m: pine({ color: '#E2BC86' }) }); bar.castShadow = true;
    K.cyl(0.016, 0.034, 'brass', { in: arm, at: [0, -0.017, 0], dir: [0, 1, 0] }); K.rod([-Lb, -0.032, 0], [-Lb, 0.032, 0], 0.0038, 'chrome', { in: arm }); for (let i = 1; i < 12; i++) K.box([0.0014, 0.0005, 0.008], 'matt', { in: arm, at: [-Lb + o.arm * i / 12, -0.0099, 0], m: { color: '#4A3520' }, bevel: 0, cast: false }); const pin = K.group({ in: arm, at: [La + 0.008, 0, 0] }); K.rod([0, 0, 0], [0.026, 0, 0], 0.0022, 'steel', { in: pin }); g.pin = pin;
    // the counterweight: a hinged box, its steel plates as high as the mass asks
    const cw = K.group({ in: g }), bh = 0.070, bw = 0.090, bd = 0.090; K.box([bw, bd, 0.006], 'wood', { in: cw, at: [0, 0, -bh / 2], bevel: 0.001, m: pine() }); [[-1, 0], [1, 0]].forEach(([s]) => K.box([0.006, bd, bh], 'wood', { in: cw, at: [s * bw / 2, 0, 0], bevel: 0.001, m: pine() })); K.box([bw, 0.006, bh], 'wood', { in: cw, at: [0, bd / 2, 0], bevel: 0.001, m: pine() }); K.box([bw, 0.006, bh * 0.45], 'gloss', { in: cw, at: [0, -bd / 2, -bh * 0.27], bevel: 0.001, m: { color: o.colour } }); const n = Math.max(1, Math.round(o.cw / 0.25)); for (let i = 0; i < Math.min(12, n); i++) K.box([bw * 0.84, bd * 0.84, 0.0066], 'steel', { in: cw, at: [0, 0, -bh / 2 + 0.0075 + i * 0.0078], bevel: 0.0008, m: { color: i % 2 ? '#AEB6C0' : '#C6CDD5' } }); const st = [-1, 1].map(s => K.box([0.006, 0.0025, 1], 'steel', { in: g, bevel: 0 })), tg = K.screen(0.060, 0.018, { in: cw, at: [0, -bd / 2 - 0.0034, -bh * 0.27], rot: [Math.PI / 2, 0, 0], px: 256, clear: true }); tg.paint(o.cw, (x, a, b) => { x.fillStyle = '#FFFFFF'; x.font = '700 ' + b * 0.86 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(+o.cw.toFixed(3) + ' kg', a / 2, b * 0.55); });
    // sling: two cords and a leather pouch; the ball is soft and red
    const co = [0, 1].map(() => A3.thread(K, 10, 0.0013, 'matt', { in: g, m: { color: '#F1E9D2' }, seg: 6 })), po = A3.sheet(K, (u, v) => { const a = (u - 0.5) * 2.5, b = (v - 0.5); return [Math.sin(a) * o.ball * 1.10, b * o.ball * 1.9, -Math.cos(a) * o.ball * 1.10]; }, 14, 6, 'matt', { in: g, m: { color: '#7A4A2A', side: T.DoubleSide } }), ball = K.sphere(o.ball, 'foam', { in: g, m: { color: '#E23B34' } }); g.ball = ball;
    g.tipAt = (th) => [La * Math.cos(th), o.H + La * Math.sin(th)]; g.La = La; g.Lb = Lb;
    g.pose = P => {
      const th = Math.atan2(P.tip[1] - o.H, P.tip[0]); arm.rotation.y = -th; cw.position.set(P.cw[0], 0, P.cw[1]); const dx = P.cw[0] - P.tail[0], dz = P.cw[1] - P.tail[1], l = Math.hypot(dx, dz), a = Math.atan2(dx, -dz); cw.rotation.y = -a; st.forEach((s, i) => { s.position.set((P.cw[0] + P.tail[0]) / 2, (i ? 1 : -1) * (bd / 2 + 0.005), (P.cw[1] + P.tail[1]) / 2); s.rotation.y = -a; s.scale.z = l + 0.03; });
      ball.position.set(P.ball[0], 0, P.ball[1]); const q = P.pouch || P.ball, e = [P.tip[0] - q[0], P.tip[1] - q[1]], L2 = Math.hypot(...e) || 1; po.position.set(q[0], 0, q[1]); po.rotation.y = Math.atan2(e[0], e[1]); const mid = P.slack || 0; co.forEach((c, i) => { const y = (i ? 1 : -1) * o.ball * 0.85, free = !P.held && i === 1, pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10, sag = mid * Math.sin(Math.PI * u); pts.push(free ? [q[0] + (P.tip[0] - q[0]) * u * 0.55 - 0.10 * u * u, y * (1 - u) + 0.05 * u, q[1] + (P.tip[1] - q[1]) * u * 0.35 - 0.22 * u * u] : [q[0] + e[0] * u, y * (1 - u), q[1] + e[1] * u - sag]); } c.set(pts); });
    };
    g.show = v => { co.forEach(c => { c.visible = v; }); po.visible = v; }; K.keep(K.group({ in: g, at: [-0.08, 0, 0.26] }), 0.62, 0.2, 0.5); return g;
  };
  /* a school gym: a sprung maple floor with court lines, wall bars, a rope line, high windows. x runs down the hall */
  A3.gym = (K, o) => {
    o = Object.assign({ x0: -5, x1: 16, w: 9, h: 6.5 }, o); const T = K.T, g = K.group(o), L = o.x1 - o.x0, cx = (o.x0 + o.x1) / 2, fl = K.box([L, o.w, 0.04], 'wood', { in: g, at: [cx, 0, -0.02], bevel: 0, m: { color: '#E8C692', roughness: 0.24, clearcoat: 0.5, clearcoatRoughness: 0.12 } }); fl.material.map = fl.material.map.clone(); fl.material.map.repeat.set(L / 2.4, o.w / 1.6); fl.material.map.needsUpdate = true; K.sc.trash.push(fl.material.map);
    const ln = (x, y, w, d, c) => K.box([w, d, 0.004], 'matt', { in: g, at: [x, y, 0.0022], m: { color: c, roughness: 0.4 }, bevel: 0, cast: false }); [-o.w * 0.40, o.w * 0.40].forEach(y => ln(cx, y, L * 0.96, 0.05, '#F6F6F0')); [0, 2, 4, 6, 8, 10, 12, 14].forEach(x => { if (x < o.x1) ln(x, 0, 0.035, o.w * 0.80, x ? '#2F62B0' : '#C2332E'); }); ln(cx, o.w * 0.28, L * 0.96, 0.04, '#D8A02E');
    const wall = K.mat('plaster', { color: '#C9D3D6' }); K.box([L, 0.06, o.h], wall, { in: g, at: [cx, o.w / 2, o.h / 2], bevel: 0, cast: false }); K.box([0.06, o.w, o.h], wall, { in: g, at: [o.x1, 0, o.h / 2], bevel: 0, cast: false }); K.box([0.06, o.w, o.h], wall, { in: g, at: [o.x0, 0, o.h / 2], bevel: 0, cast: false }); K.box([L, 0.05, 1.5], 'wood', { in: g, at: [cx, o.w / 2 - 0.05, 0.75], bevel: 0, cast: false, m: { color: '#C29A66' } });
    const n = Math.floor(L / 2.6), wn = K.swarm(n, new T.BoxGeometry(1.7, 0.04, 1.5), new T.MeshBasicMaterial({ color: '#DDEFFA', toneMapped: false }), { in: g, cast: false }), fr = K.swarm(n * 3, new T.BoxGeometry(0.06, 0.06, 1.56), 'gloss', { in: g, m: { color: '#F2F2EE' } }), ba = K.swarm(4 * 12, new T.BoxGeometry(0.95, 0.045, 0.030), 'wood', { in: g, m: { color: '#D8B27C' } }), up = K.swarm(8, new T.BoxGeometry(0.05, 0.09, 2.9), 'wood', { in: g, m: { color: '#C79A60' } }); let a = 0, b = 0; for (let i = 0; i < n; i++) { const x = o.x0 + (i + 0.5) * L / n; wn.at(i, x, o.w / 2 - 0.05, o.h * 0.74); [-0.85, 0, 0.85].forEach(d => fr.at(a++, x + d, o.w / 2 - 0.08, o.h * 0.74)); } wn.done(n); fr.done(a); a = 0; for (let i = 0; i < 4; i++) { const x = 1.2 + i * 1.1; for (let k = 0; k < 12; k++) ba.at(a++, x, o.w / 2 - 0.12, 0.35 + k * 0.21); [-0.5, 0.5].forEach(d => up.at(b++, x + d, o.w / 2 - 0.11, 1.45)); } ba.done(a); up.done(b);
    const beam = K.swarm(Math.floor(L / 3) + 1, new T.BoxGeometry(0.14, o.w, 0.34), 'steel', { in: g, m: { color: '#8B97A5' } }); for (let i = 0; i <= Math.floor(L / 3); i++) beam.at(i, o.x0 + i * 3, 0, o.h - 0.2); beam.done(); return g;
  };
  /* a round laundry basket: woven plastic with holes, 60 cm across the top */
  A3.basket = (K, o) => { o = Object.assign({ r: 0.30, h: 0.34, colour: '#2F9E8F' }, o); const T = K.T, g = K.group(o), m = K.mat('gloss', { color: o.colour, side: T.DoubleSide, roughness: 0.4 }); K.lathe([[0, 0.004], [o.r * 0.78, 0.004], [o.r * 0.78, 0.012], [0, 0.012]], m, { in: g }); [[0, 0.045, 0.785, 0.80], [0.12, 0.030, 0.845, 0.855], [0.22, 0.030, 0.90, 0.91], [o.h - 0.05, 0.05, 0.965, 0.985]].forEach(([z, h, a, b]) => K.lathe([[o.r * a, z], [o.r * a + 0.008, z], [o.r * b + 0.008, z + h], [o.r * b, z + h], [o.r * a, z]], m, { in: g })); K.lathe([[o.r * 0.985, o.h - 0.004], [o.r * 1.05, o.h - 0.002], [o.r * 1.05, o.h + 0.010], [o.r * 0.985, o.h + 0.010]], m, { in: g }); const n = 34, st = K.swarm(n, new T.BoxGeometry(0.016, 0.006, 1), m, { in: g }), q = new T.Quaternion(), e = new T.Euler(), tl = Math.atan((o.r * 0.985 - o.r * 0.785) / o.h); for (let i = 0; i < n; i++) { const a = i / n * TAU; e.set(tl * Math.sin(a), 0, 0); const v = new T.Matrix4().makeRotationZ(a - Math.PI / 2).multiply(new T.Matrix4().makeRotationX(-tl)); q.setFromRotationMatrix(v); st.at(i, Math.cos(a) * o.r * 0.89, Math.sin(a) * o.r * 0.89, o.h / 2, [1, 1, o.h / Math.cos(tl)], q); } st.done(n); return g; };
  /* a landing flag: a small pennant on a wire with a weighted foot */
  A3.flag = (K, colour, o) => { const g = K.group(o); K.cyl(0.022, 0.006, 'castIron', { in: g }); K.cyl(0.003, 0.26, 'chrome', { in: g }); K.extrude([[0, 0], [0.12, 0.035], [0, 0.07]], 0.002, 'gloss', { in: g, at: [0.002, 0, 0.18], rot: [Math.PI / 2, 0, 0], m: { color: colour, side: K.T.DoubleSide } }); return g; };
})();
