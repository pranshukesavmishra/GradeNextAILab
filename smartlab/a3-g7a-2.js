/* ============================================================
   A3 · GRADE 7 UNIT A, second shelf — the apparatus of 7A-2 Inside the Atom, in GL3.
   Same namespace and conventions as a3-g7a.js (window.A3_7A, metres, Z up, the student at −Y).
   Nothing here computes science: it shows what the lab's model says.
     pack       where the pieces of a nucleus sit: the first n places of a close packing
     nucleus    protons and neutrons in one cluster: .show(Z, N, r, shake)
     haze       an electron cloud seen through its true depth: no skin, no edge
     globe      a glass globe on a brass foot, in which one atom is shown
     plates     two charged plates in a frame, + and −
     spectro    a cut-open mass spectrometer: source, half-circle chamber, magnet, plate, cup
     drum       the scattering chamber: lead gun, foil in its ring, a screen with a lens on a turning arm
     tubeLamp, prismTable, scopeArm   gas tube in its holder, prism on a table, the telescope on its arm
     nets, block, sample   a wire net, an engraved element block, a sample as it really looks
   ============================================================ */
(function () {
  'use strict';
  const A3 = (window.A3_7A = window.A3_7A || {}), TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, SANS = '"IBM Plex Sans",sans-serif', MONO = '"IBM Plex Mono",monospace';
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  A3.PAINT = { p: '#E2553D', n: '#8FA0B8', e: '#6FD0FF' };

  /* close packing, nearest places first; unit = one piece's diameter */
  let PK = null;
  A3.pack = n => {
    if (!PK) { PK = []; const m = 5, a = Math.SQRT2; for (let i = -m * 2; i <= m * 2; i++) for (let j = -m * 2; j <= m * 2; j++) for (let k = -m * 2; k <= m * 2; k++) { if ((i + j + k) & 1) continue; const p = [i / a + 0.21, j / a + 0.13, k / a + 0.07]; PK.push([p[0], p[1], p[2], Math.hypot(p[0], p[1], p[2])]); } PK.sort((u, v) => u[3] - v[3]); }
    const P = PK.slice(0, n), c = [0, 1, 2].map(i => P.reduce((s, p) => s + p[i], 0) / Math.max(1, n)); return P.map(p => [p[0] - c[0], p[1] - c[1], p[2] - c[2]]);
  };
  /* which places hold protons: spread evenly through the cluster, the same way every time */
  const order = {}; const mixOf = (Z, N) => { const k = Z + '|' + N; if (order[k]) return order[k]; const A = Z + N, out = []; let q = 0; for (let i = 0; i < A; i++) { q += Z / A; if (q >= 0.999) { out.push(1); q -= 1; } else out.push(0); } let s = out.reduce((a, b) => a + b, 0); for (let i = A - 1; i >= 0 && s < Z; i--) if (!out[i]) { out[i] = 1; s++; } return (order[k] = out); };
  /* r = drawn radius of ONE piece. .show(Z, N, r, t, shake): t turns it slowly; pieces missing are simply gone */
  A3.nucleus = (K, max, o) => {
    const g = K.group(o), m = { roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }, P = K.swarm(max, 1, 'gloss', { in: g, seg: 26, m: Object.assign({ color: A3.PAINT.p }, m) }), N = K.swarm(max, 1, 'gloss', { in: g, seg: 26, m: Object.assign({ color: A3.PAINT.n }, m) });
    g.show = (Z, Nn, r, t, shake) => { const A = Z + Nn, C = A3.pack(A), M = mixOf(Z, Nn); let a = 0, b = 0; for (let i = 0; i < A; i++) { const j = (shake || 0) * r, x = C[i][0] * 2 * r * 0.94 + j * Math.sin(t * 7 + i * 2.1), y = C[i][1] * 2 * r * 0.94 + j * Math.sin(t * 6.1 + i * 1.7), z = C[i][2] * 2 * r * 0.94 + j * Math.sin(t * 6.7 + i * 2.9); if (M[i]) P.at(a++, x, y, z, r); else N.at(b++, x, y, z, r); } P.done(a); N.done(b); g.rotation.z = t * 0.12; g.R = A ? 2 * r * 0.94 * (C[A - 1] ? Math.hypot(...C[A - 1]) : 0) + r : 0; return g; };
    return g;
  };
  /* a cloud: light adds up along the line of sight through a density e^(−2r/a); a = where it has thinned to e⁻². .set(a, strength) */
  A3.haze = (K, R, colour, o) => {
    const T = K.T, u = { R: { value: R }, a: { value: R / 4 }, k: { value: 1 }, flat1: { value: o && o.even ? 1 : 0 }, c: { value: new T.Color(colour || '#6FB6FF') } };
    /* the far side of the ball is drawn, and light is added up from where the eye's line comes in (or from the eye itself, inside) to there */
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, toneMapped: false, blending: T.AdditiveBlending, uniforms: u,
      vertexShader: 'varying vec3 vP; varying vec3 vC; void main(){ vP = position; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float R, a, k, flat1; uniform vec3 c; varying vec3 vP; varying vec3 vC;
        void main(){ vec3 q0 = vP - vC; float tE = length(q0); vec3 d = q0 / tE; float b = dot(vC, d), D = b * b - dot(vC, vC) + R * R, t0 = max(0.0, -b - sqrt(max(D, 0.0))), L = max(tE - t0, 0.0), s = 0.0; for (int i = 0; i < 24; i++) { vec3 p = vC + d * (t0 + L * (float(i) + 0.5) / 24.0); s += mix(exp(-2.0 * length(p) / a), 0.16, flat1); }
          float q = 1.0 - exp(-k * s * L / 24.0 / a * 1.6); gl_FragColor = vec4(c * (0.75 + 0.5 * q), q);
          #include <colorspace_fragment>
        }` });
    const s = K.mesh(new T.SphereGeometry(R, 48, 32), m, Object.assign({ cast: false, receive: false, order: 5 }, o)); s.castShadow = false; s.set = (a, k, col) => { u.a.value = Math.max(1e-6, a); u.k.value = k; if (col) u.c.value.set(col); s.visible = k > 0.002; }; return s;
  };
  /* an electron: a point of light, never a ball with a size */
  A3.spark = (K, size, o) => { const g = K.group(o), a = K.glow(A3.PAINT.e, size * 5, { in: g, alpha: 0.85 }), b = K.sphere(size * 0.42, 'glow', { in: g, seg: 12, cast: false, m: { color: '#EAFBFF' } }); g.power = k => { a.material.opacity = 0.85 * k; b.visible = k > 0.05; }; return g; };

  /* a glass globe on a turned brass foot, with a ring to say how large it is drawn; .plate.write(lines) */
  A3.globe = (K, r, o) => { const g = K.group(o), zc = r + 0.052; K.lathe([[0, 0], [r * 0.62, 0], [r * 0.64, 0.004], [r * 0.60, 0.010], [r * 0.22, 0.020], [r * 0.15, 0.030], [r * 0.24, 0.046], [r * 0.36, 0.054], [0, 0.054]], 'brass', { in: g }); K.contact(r * 1.1, { in: g }); K.sphere(r, 'glass', { in: g, at: [0, 0, zc], order: 8, m: { opacity: 0.035, side: K.T.FrontSide, userData: { rim: 0.42 } } }); g.in = K.group({ in: g, at: [0, 0, zc] }); g.zc = zc; g.r = r; g.plate = A3.plate(K, r * 1.45, 0.020, ['', ''], { in: g, at: [0, -r * 0.66, 0.0135], rot: [-0.35, 0, 0], back: '#171C24' }); K.keep(g.plate, r * 1.45, 0.004, 0.02); return g; };

  /* two brass-edged plates h apart in an insulating frame: + on top, − below. .volt(0 off, 1 weak, 2 strong) */
  A3.plates = (K, w, h, o) => {
    const g = K.group(o), z0 = 0.016; K.box([w + 0.036, 0.070, 0.012], 'plastic', { in: g, at: [0, 0, 0.006], m: { color: '#262D38' }, bevel: 0.002 }); K.contact(w * 0.8, { in: g }); [-1, 1].forEach(q => K.box([0.008, 0.012, h + 0.024], 'glass', { in: g, at: [q * (w / 2 + 0.010), 0.02, z0 + h / 2 + 0.006], bevel: 0, order: 6, m: { opacity: 0.4 } }));
    const pl = [['+', '#D8432F', z0 + h + 0.008], ['−', '#2F6FD6', z0]].map(([s, c, z]) => { const p = K.box([w, 0.058, 0.0044], 'brass', { in: g, at: [0, 0, z], bevel: 0.001 }), t = K.screen(0.020, 0.013, { in: g, at: [w / 2 - 0.014, -0.0305, z], rot: [Math.PI / 2, 0, 0], px: 128 }); K.box([0.022, 0.002, 0.015], 'plastic', { in: g, at: [w / 2 - 0.014, -0.0290, z], m: { color: '#12161C' }, bevel: 0.0005 }); return { p, t, s, c, z }; });
    g.volt = v => pl.forEach(q => q.t.paint(q.s + v, (x, W, H) => { x.fillStyle = v ? q.c : '#39414D'; x.fillRect(0, 0, W, H); x.fillStyle = '#fff'; x.font = '700 ' + H * 1.1 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(v ? q.s : 'off', W / 2, H * 0.54, W * 0.9); }));
    const F = K.swarm(24, new K.T.ConeGeometry(0.0022, 0.007, 10).rotateX(-Math.PI / 2), 'glow', { in: g, m: { color: '#8DA2C6', transparent: true, opacity: 0.55 }, cast: false }); g.field = v => { let k = 0; if (v) for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) F.at(k++, (i - 1.5) * w * 0.27, 0.014, z0 + h * (0.25 + 0.25 * j), v > 1 ? 1 : 0.55); F.done(k); }; g.mid = z0 + h / 2 + 0.004; g.z = [z0 + 0.003, z0 + h + 0.005]; return g; };

  /* an engraved block that names the element: number, symbol, name. .show(Z, sym, name, colour, charge) */
  A3.block = (K, s, o) => { const g = K.group(o), b = K.box([s, s * 0.32, s], 'gloss', { in: g, at: [0, 0, s / 2], bevel: s * 0.04, m: { color: '#2A3446' } }), f = K.screen(s * 0.88, s * 0.88, { in: g, at: [0, -s * 0.1625, s / 2], rot: [Math.PI / 2, 0, 0], px: 512 }); K.contact(s * 0.7, { in: g }); K.keep(b, s, s * 0.32, s);
    g.show = (Z, sym, name, ch, note) => f.paint([Z, sym, name, ch, note].join(), (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#182234'); gr.addColorStop(1, '#101827'); x.fillStyle = gr; x.fillRect(0, 0, W, H); x.fillStyle = '#FFD36B'; x.font = '700 118px ' + SANS; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillText(Z, 34, 118); x.fillStyle = '#9FB2D4'; x.font = '500 34px ' + SANS; x.fillText(Z === 1 ? 'proton' : 'protons', 34 + 70 * String(Z).length + 12, 114); x.fillStyle = '#FFFFFF'; x.textAlign = 'center'; x.font = '700 210px ' + SANS; x.fillText(sym, W / 2, 318); if (ch) { const w = x.measureText(sym).width; x.fillStyle = '#7CC8FF'; x.font = '700 80px ' + SANS; x.textAlign = 'left'; x.fillText((Math.abs(ch) > 1 ? Math.abs(ch) : '') + (ch > 0 ? '+' : '−'), W / 2 + w / 2 + 6, 200); x.textAlign = 'center'; } x.fillStyle = '#E7EDFB'; let px = 62; do { x.font = '600 ' + px + 'px ' + SANS; px -= 2; } while (x.measureText(name).width > W * 0.9); x.fillText(name, W / 2, 402); x.fillStyle = '#9FB2D4'; px = 36; do { x.font = '500 ' + px + 'px ' + SANS; px -= 1; } while (x.measureText(note || '').width > W * 0.92 && px > 12); x.fillText(note || '', W / 2, 466); }); return g; };

  /* a sample as it really looks, in a glass dish or a sealed tube. kinds: bead (liquid metal), nugget, crystal, powder, gas */
  A3.sample = (K, o) => {
    const g = K.group(o), T = K.T; K.lathe([[0, 0], [0.050, 0], [0.056, 0.004], [0.060, 0.016], [0.0575, 0.016], [0.0535, 0.006], [0.049, 0.003], [0, 0.003]], 'glass', { in: g, order: 6, m: { opacity: 0.16 } }); K.contact(0.07, { in: g });
    const met = c => new T.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: 0.16 });
    const bead = K.lathe((() => { const p = [[0, 0.003]]; for (let i = 0; i <= 26; i++) { const a = -Math.PI / 2 + i / 26 * Math.PI; p.push([Math.cos(a) * 0.031 * (1 + 0.05 * Math.cos(2 * a)), 0.024 + Math.sin(a) * 0.021]); } return p; })(), met('#D0D3D6'), { in: g }), nug = K.blob(0.030, (x, y, z) => 0.86 + 0.10 * Math.sin(5 * x + 2 * y) * Math.cos(4 * z + 1) + 0.07 * Math.sin(9 * y - 5 * z + 2) + (z < -0.6 ? 0.1 * (z + 0.6) : 0), met('#E6B422'), { in: g, at: [0, 0, 0.029] }); nug.material.roughness = 0.26;
    const cry = K.group({ in: g }), CM = new T.MeshPhysicalMaterial({ color: '#5d6670', roughness: 0.12, metalness: 0.35, clearcoat: 1, flatShading: true }); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 0.012 + 0.012 * hsh(i, 1) : 0, h = 0.022 + 0.026 * hsh(i, 2) * (i ? 0.7 : 1.4), c = K.mesh(new T.OctahedronGeometry(1, 0), CM, { in: cry, at: [Math.cos(a) * r, Math.sin(a) * r, 0.003 + h * 0.5], rot: [hsh(i, 3) * 0.7 - 0.35, hsh(i, 4) * 0.7 - 0.35, i] }); c.scale.set(0.010, 0.010, h * 0.8); }
    const pow = K.blob(0.040, (x, y, z) => 1 + 0.025 * Math.sin(23 * x + 9 * y) * Math.cos(19 * y - 7 * x), 'matt', { in: g, at: [0, 0, 0.004], m: { color: '#8e2f22', roughness: 1, bumpMap: K.tex.grainBump(), bumpScale: 1.2 } }); pow.scale.z = 0.46;
    // a gas shows itself only when it glows: a sealed tube between two metal caps
    const gas = K.group({ in: g, at: [0, 0, 0.004] }); K.lathe([[0.0125, 0], [0.0125, 0.026], [0.0052, 0.036], [0.0052, 0.078], [0.0125, 0.088], [0.0125, 0.112]], 'glass', { in: gas, order: 7, m: { opacity: 0.22 } }); [0, 0.110].forEach(z => K.cyl(0.0135, 0.010, 'chrome', { in: gas, at: [0, 0, z] })); const GM = new T.MeshBasicMaterial({ color: '#ff5a1f', transparent: true, opacity: 0.85, toneMapped: false }), core = K.lathe([[0, 0.010], [0.010, 0.010], [0.010, 0.026], [0.0038, 0.037], [0.0038, 0.077], [0.010, 0.088], [0.010, 0.108], [0, 0.108]], GM, { in: gas, order: 6, cast: false }), gl = K.glow('#ff5a1f', 0.13, { in: gas, at: [0, 0, 0.057], alpha: 0.6 });
    /* e = the model's element(Z); mix = 0…1 flash while it changes */
    g.show = (e, flash) => { const liq = e.state === 'liquid', isGas = e.state === 'gas', pd = /powder|brown-black/.test(e.look), cr = /crystal/.test(e.look); bead.visible = liq; gas.visible = isGas; pow.visible = !liq && !isGas && pd; cry.visible = !liq && !isGas && !pd && cr; nug.visible = !liq && !isGas && !pd && !cr; if (liq) bead.material.color.set(e.colour); if (nug.visible) { nug.material.color.set(e.colour); nug.material.metalness = /graphite/.test(e.look) ? 0.4 : 1; nug.material.roughness = /graphite|dull/.test(e.look) ? 0.55 : 0.24; } if (pow.visible) pow.material.color.set(e.colour); if (cr) { CM.color.set(e.colour); CM.metalness = /yellow/.test(e.look) ? 0 : 0.35; } if (isGas) { const c = e.glow || e.colour; GM.color.set(c); gl.material.color.set(c); GM.opacity = e.glow ? 0.85 : 0.40; gl.visible = !!e.glow; } };
    return g;
  };

  /* a mass spectrometer, its lid lifted off: a flat half-round chamber on legs. Units: S metres on the stage for each centimetre of the
     machine. The slit is at the origin, beams start toward +Y and curl toward +X; the plate lies along +X. */
  A3.spectro = (K, S, span, o) => {
    const g = K.group(o), T = K.T, zb = 0.030, R = span * S / 2 + 0.012, cx = R - 0.030; const fl = new T.Shape(); fl.moveTo(-0.045, -0.018); fl.lineTo(cx + R + 0.020, -0.018); fl.lineTo(cx + R + 0.020, 0); fl.absarc(cx, 0, R + 0.020, 0, Math.PI, false); fl.lineTo(-0.045, 0); fl.closePath();
    const ex = (d, z, m, mm) => K.mesh(new T.ExtrudeGeometry(fl, { depth: d, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 2, curveSegments: 60 }), m, { in: g, at: [0, 0, z], m: mm }); ex(0.012, zb, 'plastic', { color: '#141B26', roughness: 0.5 });
    // the wall, turned in steel, and the pole of the magnet under it
    const wall = []; for (let i = 0; i <= 60; i++) { const a = Math.PI * i / 60; wall.push([cx + Math.cos(a) * (R + 0.016), Math.sin(a) * (R + 0.016), 0]); } const tubeW = (z, r, m) => K.tube(wall.map(p => [p[0], p[1], z]), r, m, { in: g, steps: 120, tension: 0.5 }); tubeW(zb + 0.016, 0.0055, 'steel'); tubeW(zb + 0.030, 0.0055, 'steel');
    [[-0.03, -0.01], [cx + R, -0.01], [cx, R * 0.9]].forEach(p => K.cyl(0.008, zb, 'steel', { in: g, at: [p[0], p[1], 0] })); K.cyl(R * 0.62, zb - 0.004, 'castIron', { in: g, at: [cx, R * 0.42, 0] }); for (let i = 0; i < 5; i++) K.lathe([[R * 0.63, 0], [R * 0.66, 0.001], [R * 0.66, 0.0035], [R * 0.63, 0.0045]], 'copper', { in: g, at: [cx, R * 0.42, 0.002 + i * 0.0048] });
    // the source: a small glowing tube behind the slit
    const so = K.group({ in: g, at: [0, -0.050, zb + 0.020] }); K.lathe([[0.012, 0], [0.012, 0.052], [0.004, 0.058]], 'glass', { in: so, at: [0, -0.030, 0], dir: [0, 1, 0], order: 7, m: { opacity: 0.25 } }); const GM = new T.MeshBasicMaterial({ color: '#ff5a1f', transparent: true, opacity: 0.8, toneMapped: false }), core = K.lathe([[0, 0], [0.009, 0], [0.009, 0.046], [0, 0.050]], GM, { in: so, at: [0, -0.026, 0], dir: [0, 1, 0], cast: false }), gl = K.glow('#ff5a1f', 0.09, { in: so, alpha: 0.55 }); K.box([0.032, 0.006, 0.030], 'brass', { in: g, at: [0, -0.016, zb + 0.022], bevel: 0.001 });
    // the plate that catches them, and its ruler
    const pw = 2 * R - 0.030, pl = K.box([pw, 0.004, 0.022], 'paper', { in: g, at: [0.030 + pw / 2, -0.013, zb + 0.022], bevel: 0, m: { color: '#E9E4D6' } }); const ru = K.screen(pw, 0.016, { in: g, at: [0.030 + pw / 2, -0.0285, zb + 0.013], rot: [0.5, 0, 0], px: 2048, clear: true }); ru.paint('r', (x, W, H) => { x.fillStyle = '#F2EEDF'; x.fillRect(0, 0, W, H); x.fillStyle = x.strokeStyle = '#1B2430'; x.textAlign = 'center'; const c0 = 0.030 / S, c1 = (0.030 + pw) / S; for (let c = Math.ceil(c0); c < c1; c++) { const u = (c - c0) / (c1 - c0) * W, b = c % 5 === 0; x.lineWidth = b ? 5 : 2.5; x.beginPath(); x.moveTo(u, 0); x.lineTo(u, b ? H * 0.42 : H * 0.26); x.stroke(); if (b) { x.font = '700 ' + H * 0.5 + 'px ' + SANS; x.fillText(c, u, H * 0.92); } } });
    g.glow = c => { GM.color.set(c); gl.material.color.set(c); }; Object.assign(g, { z: zb + 0.022, R, cx, S, plateY: -0.0105 }); return g;
  };

  /* the scattering chamber, open to the front: a round table with degrees, a lead block with a bore, the foil in a ring at the origin,
     and a glowing screen with its lens on an arm. .arm(deg) turns it; bullets fly toward +X */
  A3.drum = (K, r, o) => {
    const g = K.group(o), z = 0.060, T = K.T; K.lathe([[0, 0], [r + 0.012, 0], [r + 0.014, 0.004], [r + 0.014, 0.012], [r + 0.010, 0.016], [0, 0.016]], 'aluminium', { in: g }); K.contact(r * 1.2, { in: g });
    const s = K.screen(2 * r, 2 * r, { in: g, at: [0, 0, 0.0164], px: 1024, clear: true, lit: true }); s.paint('d', (x, W) => { const c = W / 2; x.fillStyle = '#10161F'; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill(); x.strokeStyle = x.fillStyle = '#8FA3C4'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let d = 0; d < 360; d += 5) { const a = -d * Math.PI / 180, b = d % 30 === 0; x.lineWidth = b ? 4 : 2; x.beginPath(); x.moveTo(c + Math.cos(a) * c * 0.975, c + Math.sin(a) * c * 0.975); x.lineTo(c + Math.cos(a) * c * (b ? 0.90 : 0.94), c + Math.sin(a) * c * (b ? 0.90 : 0.94)); x.stroke(); if (b) { x.font = '600 34px ' + SANS; x.fillText((d > 180 ? 360 - d : d) + '°', c + Math.cos(a) * c * 0.84, c + Math.sin(a) * c * 0.84); } } });
    const gun = K.group({ in: g, at: [-r * 0.66, 0, z] }); K.box([0.044, 0.040, 0.040], 'lead', { in: gun, bevel: 0.002 }); K.cyl(0.0042, 0.006, 'matt', { in: gun, at: [0.0205, 0, 0], dir: [1, 0, 0], m: { color: '#05070A' } }); K.cyl(0.012, z - 0.034, 'iron', { in: g, at: [-r * 0.66, 0, 0.016] });
    const f = K.group({ in: g, at: [0, 0, z] }); K.lathe([[0.017, -0.002], [0.021, -0.002], [0.021, 0.002], [0.017, 0.002]], 'brass', { in: f, dir: [1, 0, 0] }); const foil = K.cyl(0.0172, 0.0004, 'gold', { in: f, at: [-0.0002, 0, 0], dir: [1, 0, 0], bevel: 0, m: { roughness: 0.2, side: T.DoubleSide } }); K.cyl(0.003, z - 0.037, 'brass', { in: g, at: [0, 0, 0.016] });
    const ar = K.group({ in: g }); K.box([r * 0.92, 0.012, 0.006], 'steel', { in: ar, at: [r * 0.46, 0, 0.0215], bevel: 0.001 }); K.cyl(0.004, z - 0.024, 'steel', { in: ar, at: [r * 0.80, 0, 0.024] }); const sc = K.group({ in: ar, at: [r * 0.70, 0, z] }), zs = K.box([0.0015, 0.030, 0.030], 'glow', { in: sc, bevel: 0, m: { color: '#0E2A1C' } }); K.lathe([[0.012, 0], [0.013, 0.001], [0.013, 0.010], [0.009, 0.014], [0.009, 0.030], [0.0115, 0.032], [0.0115, 0.037], [0, 0.037]], 'plastic', { in: sc, at: [0.004, 0, 0], dir: [1, 0, 0], m: { color: '#262C36' } });
    g.arm = d => { ar.rotation.z = d * Math.PI / 180; }; g.metal = k => { foil.material.color.set(k === 'gold' ? '#FFCB5C' : k === 'silver' ? '#E3E6EA' : '#C9CFD6'); }; Object.assign(g, { z, r, armR: r * 0.70, armG: ar, sc, zs, gunX: -r * 0.66 + 0.023 }); return g;
  };

  /* a gas discharge tube upright in its holder; .light(colour, power) */
  A3.tubeLamp = (K, o) => { const g = K.group(o), T = K.T; K.box([0.060, 0.050, 0.026], 'plastic', { in: g, at: [0, 0, 0.013], m: { color: '#2A313C' }, bevel: 0.003 }); K.box([0.010, 0.012, 0.190], 'plastic', { in: g, at: [-0.024, 0.012, 0.115], m: { color: '#2A313C' }, bevel: 0.002 }); K.box([0.040, 0.036, 0.018], 'plastic', { in: g, at: [-0.004, 0.003, 0.206], m: { color: '#2A313C' }, bevel: 0.003 }); K.contact(0.05, { in: g }); K.cyl(0.0032, 0.004, 'glow', { in: g, at: [0.018, -0.025, 0.013], dir: [0, -1, 0], m: { color: '#FF5A3C' } });
    const t = K.group({ in: g, at: [0, 0, 0.028] }); K.lathe([[0.0098, 0], [0.0098, 0.040], [0.0040, 0.052], [0.0040, 0.116], [0.0098, 0.128], [0.0098, 0.168]], 'glass', { in: t, order: 7, m: { opacity: 0.24 } }); [0, 0.160].forEach(z => K.cyl(0.0108, 0.009, 'chrome', { in: t, at: [0, 0, z] })); const GM = new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0.9, toneMapped: false }), a = K.lathe([[0, 0.010], [0.0078, 0.010], [0.0078, 0.040], [0.0029, 0.053], [0.0029, 0.115], [0.0078, 0.128], [0.0078, 0.158], [0, 0.158]], GM, { in: t, cast: false, order: 6 }), gl = K.glow('#fff', 0.16, { in: t, at: [0, -0.004, 0.084], alpha: 0.7 }), lp = K.lamp('#fff', 0, { in: t, at: [0, -0.03, 0.084], range: 0.6 }); g.light = (c, p) => { GM.color.set(c); gl.material.color.set(c); lp.color.set(c); GM.opacity = 0.10 + 0.85 * p; gl.material.opacity = 0.75 * p; gl.visible = p > 0.02; lp.intensity = 0.10 * p; }; g.z = 0.112; return g; };
  /* the prism on its round table, light entering from −X */
  A3.prism = (K, s, o) => { const g = K.group(o); K.cyl(s * 1.05, 0.010, 'castIron', { in: g }); K.cyl(0.008, 0.066, 'steel', { in: g, at: [0, 0, 0.008] }); K.cyl(s * 0.95, 0.006, 'aluminium', { in: g, at: [0, 0, 0.072] }); K.contact(s * 1.2, { in: g }); const h = s * 0.60, p = K.extrude([[-h, -h * 0.577], [h, -h * 0.577], [0, h * 1.155]], 0.046, 'glass', { in: g, at: [0, 0, 0.079], bevel: 0.0006, order: 7, m: { opacity: 0.22, color: '#DDF3F5', userData: { rim: 0.85 } } }); g.p = p; g.z = 0.102; return g; };
  /* a wire net: a round loop cage of radius 1 that can be scaled */
  A3.net = (K, o) => { const g = K.group(o), m = { color: '#FFD36B', emissive: '#A9771A', emissiveIntensity: 0.4 }; for (let i = 0; i < 4; i++) { const t = K.mesh(new K.T.TorusGeometry(1, 0.012, 8, 72), 'gloss', { in: g, m, cast: false }); t.rotation.set(Math.PI / 2, i * Math.PI / 4, 0); } [-0.5, 0, 0.5].forEach(z => K.mesh(new K.T.TorusGeometry(Math.sqrt(1 - z * z), 0.012, 8, 72), 'gloss', { in: g, at: [0, 0, z], m, cast: false })); return g; };
})();
