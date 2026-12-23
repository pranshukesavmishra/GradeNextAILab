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
    const body = A3.loft(K, (u, a) => { const x = xs(u), h = (zt(x) - zb(x)) / 2, m = (zt(x) + zb(x)) / 2, s = se(Math.sin(a), 4.2), y = hw(x) * se(Math.cos(a), 4.6) * (1 - 0.05 * Math.max(0, -s) - 0.035 * Math.max(0, s)); return [x, y, m + h * s]; }, 72, 56, paint, { in: b });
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
    const parts = [body].map(m => ({ P: m.geometry.attributes.position, A: m.geometry.attributes.position.array.slice(), g: m.geometry }));
    g.roll = d => wheels.forEach(s => { s.rotation.z = s._w * -d / 0.315 * -1; }); g.brake = on => tail.concat(high).forEach(m => { m.material.emissiveIntensity = on ? 2.4 : 0.1; });
    g.dip = a => { b.rotation.y = a; b.position.z = a * 2.0; }; g.body = b; g.paint = paint; let last = 0;
    g.crush = d => { if (Math.abs(d - last) < 0.002) return; last = d; nose.position.x = -d; const L = 1.15, x0 = 4.1 - L; parts.forEach(q => { for (let i = 0; i < q.P.count; i++) { const x = q.A[i * 3], y = q.A[i * 3 + 1], z = q.A[i * 3 + 2]; if (x <= x0) continue; const f = (x - x0) / L, w = Math.sin(f * 15 + y * 3) * 0.10 * Math.min(1, d / 0.5) * f, up = 0.16 * Math.sin(Math.PI * Math.min(1, f * 1.1)) * d; q.P.setXYZ(i, x0 + (x - x0) * (1 - d / L) + w * 0.3, y * (1 + 0.10 * d * f), z + (z > 0.6 ? up + w : w * 0.3)); } q.P.needsUpdate = true; q.g.computeVertexNormals(); }); };
    K.keep(K.group({ in: b, at: [2.05, 0, 0.75] }), 4.1, 1.7, 1.4); return g;
  };

  /* ---------------- a block of modelling clay in two halves, hinged like a book ----------------
     n lanes side by side along x, each a tunnel running away from the student (+y) from the near face.
     .lane(i, depth) digs the tunnel (m, 0 = whole) · .open(0…1) lifts the top half over to the left ·
     lane i is centred at x = .X(i); the cut between the halves is at z = 0 of the group */
  A3.clay = (K, o) => {
    o = Object.assign({ n: 5, pitch: 0.044, L: 0.30, r: 0.0102, h: 0.030 }, o); const T = K.T, { n, pitch, L, r, h } = o, W = n * pitch, g = K.group(o);
    const cm = K.mat('matt', { color: o.colour || '#B8694B', roughness: 0.78, bumpMap: K.tex.grainBump(), bumpScale: 0.5, side: T.DoubleSide });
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
})();
