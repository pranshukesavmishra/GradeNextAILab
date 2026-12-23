/* ============================================================
   A3 · GRADE 7 UNIT A — the unit's own apparatus, in GL3.
   Each function is window.A3_7A.<name> = (K, o) => group with a few methods.
   Real sizes in metres, Z up, the student at −Y. Nothing here computes
   science: it shows what a lab's model says.
     EL, MOL    elements (colour, radii in pm) and molecules (atoms in pm)
     atoms      molecules by the hundred: .begin() .put(mol, x, y, z, q, k) .done()
     cube       a glass block that holds a magnified view, with its scale engraved
     gas        coloured vapour in a jar, seen through its true depth: .set(profile)
     jars       two gas jars mouth to mouth, a ground plate that slides out
     pump, gauge   a rotary vacuum pump and a dial gauge
     scope      a compound microscope
     hofmann    a water voltameter with two graduated arms and taps
     supply     a bench power supply with a turning knob and two displays
     tray, dropper, bottle, scissors, splint
     neckFlask, field, ribbon, knife, counter, boat
     things     a pencil, a grain of rice … a bacterium, a virus, DNA: real things one unit long, for size
   ============================================================ */
(function () {
  'use strict';
  const A3 = (window.A3_7A = window.A3_7A || {}), TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const SANS = '"IBM Plex Sans",sans-serif', MONO = '"IBM Plex Mono",monospace';
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  A3.hsh = hsh;

  /* ---------------- atoms ----------------
     colours: the convention of every molecular model kit (Corey, Pauling, Koltun). r = the van der
     Waals radius (Bondi 1964; H as revised by Rowland & Taylor 1996), pm: how much room an atom takes */
  A3.EL = {
    H: { r: 110, c: '#F4F6F8' }, C: { r: 170, c: '#3B4048' }, N: { r: 155, c: '#3E63E8' }, O: { r: 152, c: '#E0312B' }, Br: { r: 185, c: '#A3421A' },
    Na: { r: 227, c: '#9A62E8' }, Cl: { r: 175, c: '#35C04A' }, S: { r: 180, c: '#F2C230' }, Al: { r: 143, c: '#C9CED6' }, Cu: { r: 128, c: '#E08A5B' }, Au: { r: 144, c: '#FFCB5C' }
  };
  const sp = (el, x, y, z) => [el, x, y, z];
  const chain = (n, head) => {                                     // oleic acid, standing up: head at the bottom, a bend at the double bond in the middle
    const out = [], P = []; let x = 0, z = 0, lean = 0.10;
    for (let i = 0; i < n; i++) { if (i === 9 && head) lean = -0.42; P.push([x, z]); const s = i % 2 ? 1 : -1, a = lean + s * 0.59; x += Math.sin(a) * (i === 8 && head ? 134 : 153); z += Math.cos(a) * (i === 8 && head ? 134 : 153); }
    P.forEach(([px, pz], i) => {
      out.push(sp('C', px, 0, pz)); if (i === 0 && head) { out.push(sp('O', px - 105, 30, pz - 70), sp('O', px + 100, -30, pz - 85), sp('H', px + 80, -40, pz - 180)); return; }
      const a = P[i - 1] || [px * 2 - P[1][0], pz * 2 - P[1][1] - 60], b = P[i + 1] || [px * 2 - a[0], pz * 2 - a[1] + 60], ux = 2 * px - a[0] - b[0], uz = 2 * pz - a[1] - b[1], l = Math.hypot(ux, uz) || 1;
      if (head && (i === 8 || i === 9)) { out.push(sp('H', px + ux / l * 108, 0, pz + uz / l * 108)); return; }
      out.push(sp('H', px + ux / l * 63, 88, pz + uz / l * 63), sp('H', px + ux / l * 63, -88, pz + uz / l * 63)); if (i === n - 1) out.push(sp('H', px + (px - a[0]) * 0.7, 0, pz + (pz - a[1]) * 0.7));
    });
    return out;
  };
  /* bond lengths and angles: NIST CCCBDB (water 95.8 pm, 104.5°; Br₂ 228; N₂ 110; O₂ 121; H₂ 74) */
  A3.MOL = {
    h2o: [sp('O', 0, 0, 6), sp('H', 75.7, 0, -52.6), sp('H', -75.7, 0, -52.6)],
    O1: [sp('O', 0, 0, 0)], H1: [sp('H', 0, 0, 0)],
    etoh: [sp('C', 118.8, 0, -38.3), sp('C', 0, 0, 55.3), sp('O', -118.7, 0, -24.7), sp('H', -192.4, 0, 38.5), sp('H', 209.9, 0, 23.1), sp('H', 111.8, 88.7, -100.9), sp('H', 111.8, -88.7, -100.9), sp('H', -2.3, 88.5, 118.1), sp('H', -2.3, -88.5, 118.1)],
    br2: [sp('Br', 114, 0, 0), sp('Br', -114, 0, 0)], n2: [sp('N', 55, 0, 0), sp('N', -55, 0, 0)], o2: [sp('O', 60.5, 0, 0), sp('O', -60.5, 0, 0)], h2: [sp('H', 37, 0, 0), sp('H', -37, 0, 0)],
    oleic: chain(18, true), alkane: chain(16, false)
  };
  A3.rot = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  A3.quat = (u, v, w) => { const a = Math.sqrt(1 - u), b = Math.sqrt(u); return [a * Math.sin(TAU * v), a * Math.cos(TAU * v), b * Math.sin(TAU * w), b * Math.cos(TAU * w)]; };
  /* cap = { H: 200, O: 100 }: how many of each element at most; s = metres per picometre on the stage; k = share of the full radius */
  A3.atoms = (K, cap, o) => {
    o = Object.assign({ s: 1e-5, k: 1, seg: 20 }, o); const g = K.group(o), W = {}, N = {};
    Object.keys(cap).forEach(e => { W[e] = K.swarm(cap[e], 1, 'gloss', { in: g, seg: o.seg, cast: o.cast !== false, m: Object.assign({ color: A3.EL[e].c, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.2 }, o.m) }); N[e] = 0; });
    g.begin = () => { Object.keys(N).forEach(e => { N[e] = 0; }); };
    g.atom = (e, x, y, z, r) => { const i = N[e]; if (i >= cap[e]) return; W[e].at(i, x, y, z, r); N[e] = i + 1; };
    g.put = (m, x, y, z, q, f) => { f = f == null ? 1 : f; const s = o.s * f; for (const a of (typeof m === 'string' ? A3.MOL[m] : m)) { const v = q ? A3.rot(q, [a[1], a[2], a[3]]) : [a[1], a[2], a[3]]; g.atom(a[0], x + v[0] * s, y + v[1] * s, z + v[2] * s, A3.EL[a[0]].r * o.k * s); } };
    g.done = () => Object.keys(N).forEach(e => W[e].done(N[e])); g.sw = W; return g;
  };

  /* ---------------- real things, for size ----------------
     each is built one unit long in its longest direction (or across), lying on z = 0, so a lab scales it by its true size */
  A3.things = {
    pencil: (K, g) => { const r = 0.02; K.cyl(r, 0.86, 'gloss', { in: g, at: [-0.5, 0, r], dir: [1, 0, 0], seg: 6, m: { color: '#E8B52A' }, bevel: 0 }); K.cyl(r, 0.09, 'wood', { in: g, at: [0.36, 0, r], dir: [1, 0, 0], r2: 0.006, bevel: 0 }); K.cyl(0.006, 0.05, 'matt', { in: g, at: [0.45, 0, r], dir: [1, 0, 0], r2: 0.0005, bevel: 0, m: { color: '#24262A' } }); K.cyl(r * 1.04, 0.04, 'aluminium', { in: g, at: [-0.53, 0, r], dir: [1, 0, 0] }); K.cyl(r, 0.035, 'rubber', { in: g, at: [-0.56, 0, r], dir: [1, 0, 0], m: { color: '#D77F86' } }); },
    rice: (K, g) => { const b = K.blob(0.5, (x, y, z) => 1 - 0.10 * Math.pow(Math.max(0, x), 3) - 0.05 * Math.exp(-Math.pow((y - 0.35) * 7, 2)) - 0.04 * Math.exp(-Math.pow((z - 0.30) * 8, 2)) + 0.012 * Math.sin(14 * y + 3 * z), 'wax', { in: g, at: [0, 0, 0.16], m: { color: '#EFE6CF', roughness: 0.5, clearcoat: 0.15 } }); b.scale.set(1, 0.33, 0.30); K.sphere(0.05, 'wax', { in: g, at: [0.445, -0.03, 0.19], m: { color: '#D9C48E', roughness: 0.7 } }); },
    sand: (K, g) => {                                       // a worn quartz grain: broken faces with their edges rubbed round
      const T = K.T, ge = new T.IcosahedronGeometry(0.5, 14), P = ge.attributes.position, F = [], C = new Float32Array(P.count * 3); for (let i = 0; i < 17; i++) { const z = 1 - 2 * (i + 0.5) / 17, a = i * 2.4 + hsh(i, 2), q = Math.sqrt(1 - z * z); F.push([Math.cos(a) * q, Math.sin(a) * q, z, 0.80 + 0.17 * hsh(i, 5)]); }
      for (let i = 0; i < P.count; i++) { const x = P.getX(i) * 2, y = P.getY(i) * 2, z = P.getZ(i) * 2; let sum = 0; for (const f of F) { const d = x * f[0] + y * f[1] + z * f[2]; if (d > 0.05) sum += Math.pow(d / f[3], 22); } const no = 0.010 * Math.sin(19 * x + 7 * z) * Math.sin(17 * y - 5 * x) + 0.006 * Math.sin(41 * x + 3) * Math.sin(37 * y + 29 * z), k = 0.5 * Math.min(1.04, Math.pow(sum, -1 / 22)) * (1 + no); P.setXYZ(i, x * k * 1.04, y * k * 0.92, z * k * 0.86); const t = 0.86 + 0.14 * Math.sin(3 * x + 2 * y + 5 * z) + 4 * no; C[i * 3] = 0.80 * t; C[i * 3 + 1] = 0.66 * t; C[i * 3 + 2] = 0.44 * t; }
      ge.setAttribute('color', new T.BufferAttribute(C, 3)); const H = new Map(), ky = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(4)).join(); ge.computeVertexNormals(); const Nn = ge.attributes.normal; for (let i = 0; i < P.count; i++) { const h = ky(i), v = H.get(h) || [0, 0, 0]; v[0] += Nn.getX(i); v[1] += Nn.getY(i); v[2] += Nn.getZ(i); H.set(h, v); } for (let i = 0; i < P.count; i++) { const v = H.get(ky(i)), l = Math.hypot(v[0], v[1], v[2]) || 1; Nn.setXYZ(i, v[0] / l, v[1] / l, v[2] / l); }
      K.mesh(ge, new T.MeshPhysicalMaterial({ color: '#FFFFFF', vertexColors: true, roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4 }), { in: g, at: [0, 0, 0.42] }); K.contact(0.62, { in: g }); },
    hair: (K, g) => {                                       // across = 1: a short length of it, cut across; overlapping scales outside, the fibre and its dark core on the cut face
      const T = K.T, sh = new T.CylinderGeometry(0.5, 0.5, 3.5, 72, 150, true), P = sh.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i) + 1.75, a = Math.atan2(P.getZ(i), P.getX(i)), w = y / 0.17 + 0.55 * Math.sin(3 * a + 1.3 * Math.sin(y * 5)) + 0.25 * Math.sin(7 * a + 2 * y), f = w - Math.floor(w), k = 1 - 0.035 * f; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } sh.computeVertexNormals();
      K.mesh(sh, 'gloss', { in: g, at: [0, 0, 0.5], m: { color: '#6B4426', roughness: 0.45, clearcoat: 0.3, side: T.DoubleSide } }); const s = K.screen(0.985, 0.985, { in: g, at: [0, -1.752, 0.5], rot: [Math.PI / 2, 0, 0], px: 512, clear: true }); s.paint('h', (x, W, H) => { x.clearRect(0, 0, W, H); const c = W / 2; [[0.5, '#3A2412'], [0.475, '#8A5A34'], [0.40, '#94643C'], [0.10, '#2A190D']].forEach(q => { x.fillStyle = q[1]; x.beginPath(); x.arc(c, c, q[0] * W, 0, TAU); x.fill(); }); for (let i = 0; i < 900; i++) { const r = Math.sqrt(0.012 + 0.21 * hsh(i, 1)) * W, a = hsh(i, 2) * TAU; x.fillStyle = hsh(i, 3) < 0.5 ? 'rgba(50,28,12,0.35)' : 'rgba(190,140,96,0.30)'; x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, W * (0.004 + 0.007 * hsh(i, 4)), 0, TAU); x.fill(); } }); },
    redcell: (K, g) => { const p = []; for (let i = 0; i <= 26; i++) { const x = i / 26, h = 0.5 * Math.sqrt(Math.max(0, 1 - x * x)) * (0.207 + 2.003 * x * x - 1.123 * x * x * x * x) * 0.52; p.push([x * 0.5, h]); } K.lathe(p.map(q => [q[0], -q[1]]).concat(p.slice().reverse()), 'tissue', { in: g, at: [0, 0, 0.17], rot: [0.12, 0.08, 0], m: { color: '#B9271F', roughness: 0.35 } }); },     // Evans & Fung's outline
    bacterium: (K, g) => { const r = 0.2, p = [[0, 0]]; for (let i = 1; i <= 9; i++) { const a = i / 9 * Math.PI / 2; p.push([Math.sin(a) * r, r - Math.cos(a) * r]); } for (let i = 9; i >= 0; i--) { const a = i / 9 * Math.PI / 2; p.push([Math.sin(a) * r, 1 - r + Math.cos(a) * r]); } K.lathe(p, 'tissue', { in: g, at: [-0.5, 0, r * 1.05], dir: [1, 0, 0], m: { color: '#5FA06A', roughness: 0.45 } });
      for (let i = 0; i < 46; i++) { const u = hsh(i, 1), a = hsh(i, 2) * TAU, x = -0.42 + 0.84 * u, c = Math.cos(a), s = Math.sin(a); if (s < -0.5) continue; K.tube([[x, c * r, r * 1.05 + s * r], [x + 0.02, c * (r + 0.05), r * 1.05 + s * (r + 0.05)], [x + 0.05 * (hsh(i, 3) - 0.3), c * (r + 0.11), r * 1.05 + s * (r + 0.10)]], 0.0035, 'tissue', { in: g, seg: 5, steps: 6, m: { color: '#8CC492' } }); }
      [0, 1, 2].forEach(k => { const P = []; for (let i = 0; i <= 26; i++) P.push([-0.48 - i * 0.045, (k - 1) * 0.09 * (1 + i * 0.05) + 0.055 * Math.sin(i * 0.75 + k * 2), 0.2 + 0.055 * Math.cos(i * 0.75 + k * 2)]); K.tube(P, 0.0075, 'tissue', { in: g, seg: 6, m: { color: '#A6D3A4' } }); }); },
    virus: (K, g) => {                                      // a common-cold virus: 60 raised blocks on twenty faces
      const T = K.T; K.sphere(0.43, 'tissue', { in: g, at: [0, 0, 0.5], m: { color: '#7D6FC4', roughness: 0.5 } }); const n = 180, sw = K.swarm(n, 0.066, 'tissue', { in: g, seg: 14, m: { color: '#FFFFFF', roughness: 0.45 } }), ic = new T.IcosahedronGeometry(1, 0).attributes.position, V3 = i => new T.Vector3(ic.getX(i), ic.getY(i), ic.getZ(i)); let k = 0;
      for (let f = 0; f < 20; f++) { const a = V3(f * 3), b = V3(f * 3 + 1), c = V3(f * 3 + 2); for (let q = 0; q < 9; q++) { const t = q % 3, ring = Math.floor(q / 3), w = [0.12, 0.12, 0.12]; w[t] += 0.64 - ring * 0.17; w[(t + 1) % 3] += ring * 0.155; const s = w[0] + w[1] + w[2], v = a.clone().multiplyScalar(w[0] / s).addScaledVector(b, w[1] / s).addScaledVector(c, w[2] / s).normalize().multiplyScalar(0.435); sw.at(k, v.x, v.y, 0.5 + v.z, 0.92 + 0.2 * (ring === 0)); sw.tint(k++, ['#9C8CE6', '#C08CD8', '#7FA6E8'][ring]); } } sw.done(); },
    flu: (K, g) => { K.sphere(0.40, 'tissue', { in: g, at: [0, 0, 0.5], m: { color: '#6FA7A0', roughness: 0.55 } }); const n = 170, T = K.T, a = K.swarm(n, new T.CylinderGeometry(0.010, 0.014, 0.10, 7).rotateX(Math.PI / 2), 'tissue', { in: g, m: { color: '#D9705C' } }), b = K.swarm(n, 0.027, 'tissue', { in: g, seg: 10, m: { color: '#FFFFFF' } }), q = new T.Quaternion(), Zv = new T.Vector3(0, 0, 1), v = new T.Vector3(); for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + 0.5) / n, p = i * 2.399963, s = Math.sqrt(1 - z * z); v.set(Math.cos(p) * s, Math.sin(p) * s, z); q.setFromUnitVectors(Zv, v); a.at(i, v.x * 0.43, v.y * 0.43, 0.5 + v.z * 0.43, 1, q); b.at(i, v.x * 0.482, v.y * 0.482, 0.5 + v.z * 0.482, 1); b.tint(i, i % 5 ? '#E27A62' : '#E9C25A'); } a.done(); b.done(); },     // two kinds of spike on a round coat
    dna: (K, g) => {                                        // across = 1 (2 nm): ten pairs in a turn of 3.4 nm; two backbones and the pairs between them
      const N = 34, P = [[], []], off = 2.5; for (let i = 0; i <= N; i++) { const z = (i / N - 0.5) * 2.89, a = z / 1.7 * TAU; [0, off].forEach((o, j) => P[j].push([z, 0.42 * Math.cos(a + o), 0.5 + 0.42 * Math.sin(a + o)])); } const bk = K.swarm(2 * N, 0.105, 'gloss', { in: g, seg: 14, m: { color: '#FFFFFF', roughness: 0.4 } }); P.forEach((q, j) => { for (let i = 0; i < N; i++) { bk.at(j * N + i, q[i][0], q[i][1], q[i][2]); bk.tint(j * N + i, i % 2 ? '#E0762B' : '#D84C38'); } }); bk.done();
      const C = ['#4C8DE0', '#E0B93A', '#57B56A', '#C966B8']; for (let i = 0; i < N; i += 2) { const a = P[0][i], b = P[1][i], m = a.map((v, q) => (v + b[q]) / 2), k = Math.floor(hsh(i, 1) * 4); K.rod(a, m, 0.05, 'gloss', { in: g, seg: 8, m: { color: C[k] } }); K.rod(m, b, 0.05, 'gloss', { in: g, seg: 8, m: { color: C[k ^ 1] } }); } }
  };

  /* a printed plate: lines of text on a small engraved label */
  A3.plate = (K, w, h, lines, o) => { o = o || {}; const g = K.group(o); K.box([w, 0.0016, h], 'plastic', { in: g, m: { color: o.back || '#20262F', roughness: 0.5 }, bevel: 0.0006 }); const s = K.screen(w * 0.95, h * 0.9, { in: g, at: [0, -0.0010, 0], rot: [Math.PI / 2, 0, 0], px: 768, lit: false, clear: true });
    g.write = L => s.paint(L.join('|'), (x, W, H) => { x.fillStyle = o.ink || '#EDF2FA'; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = L.length; L.forEach((t, i) => { let px = H / n * (i ? 0.80 : 0.92); do { x.font = (i ? '500 ' : '700 ') + px + 'px ' + SANS; px -= 1; } while (x.measureText(t).width > W * 0.96 && px > 8); x.fillText(t, W / 2, H * (i + 0.53) / n); }); }); g.write(lines); return g; };

  /* a glass block with polished edges standing in a dark foot: the magnified view lives inside it */
  A3.cube = (K, w, d, h, o) => {
    o = Object.assign({ foot: 0.016 }, o); const g = K.group(o), f = o.foot, e = 0.0011;
    K.box([w + 0.014, d + 0.014, f], 'plastic', { in: g, at: [0, 0, f / 2], m: { color: '#232A35', roughness: 0.45 }, bevel: 0.003 }); K.contact(w * 0.8, { in: g });
    const pane = (s, at) => K.box(s, 'glass', { in: g, at, bevel: 0, order: 8, m: { side: K.T.FrontSide, opacity: 0.05, color: '#E9F6FA' } });
    pane([w, 0.0008, h], [0, -d / 2, f + h / 2]); pane([w, 0.0008, h], [0, d / 2, f + h / 2]); pane([0.0008, d, h], [-w / 2, 0, f + h / 2]); pane([0.0008, d, h], [w / 2, 0, f + h / 2]); if (o.lid !== false) pane([w, d, 0.0008], [0, 0, f + h]);
    const bar = (s, at) => K.box(s, 'glass', { in: g, at, bevel: 0, order: 9, m: { side: K.T.FrontSide, opacity: 0.5, color: '#D5F0F4' } });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => bar([e, e, h], [a * w / 2, b * d / 2, f + h / 2]));
    [-1, 1].forEach(a => { bar([w, e, e], [0, a * d / 2, f + h]); bar([e, d, e], [a * w / 2, 0, f + h]); });
    if (o.text) { g.plate = A3.plate(K, w * 0.96, 0.013, [o.text], { in: g, at: [0, -d / 2 - 0.0075, f * 0.5], back: '#171C24' }); }
    if (o.dark) K.box([w - 0.002, 0.001, h - 0.002], 'matt', { in: g, at: [0, d / 2 - 0.002, f + h / 2], bevel: 0, m: { color: o.dark, roughness: 0.9 }, cast: false });
    g.in = K.group({ in: g, at: [0, 0, f] }); return g;
  };

  /* coloured vapour filling a cylinder: every pixel adds up the vapour along its own line of sight
     (Beer–Lambert), so the edge of the jar is pale and the middle deep, as in a real jar */
  A3.gas = (K, r, h, o) => {
    o = Object.assign({ n: 60, thin: '#E08A2E', deep: '#5E1A06', k: 1 }, o); const T = K.T, d = new Uint8Array(o.n * 4), tx = new T.DataTexture(d, o.n, 1); tx.magFilter = tx.minFilter = T.LinearFilter; K.sc.trash.push(tx);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.FrontSide, toneMapped: false, uniforms: { p: { value: tx }, R: { value: r }, H: { value: h }, k: { value: o.k / r }, a: { value: new T.Color(o.thin) }, b: { value: new T.Color(o.deep) } },
      vertexShader: 'varying vec3 vP; varying vec3 vC; void main(){ vP = position; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D p; uniform float R, H, k; uniform vec3 a, b; varying vec3 vP; varying vec3 vC;
        void main(){ vec3 d = normalize(vP - vC); float A = dot(d.xy, d.xy), B = dot(vP.xy, d.xy), t1 = 1e3; if (A > 1e-7) { float D = max(B * B - A * (dot(vP.xy, vP.xy) - R * R), 0.0); t1 = (-B + sqrt(D)) / A; }
          if (d.z > 1e-6) t1 = min(t1, (H - vP.z) / d.z); else if (d.z < -1e-6) t1 = min(t1, -vP.z / d.z); t1 = max(t1, 0.0);
          float s = 0.0; for (int i = 0; i < 14; i++) { float z = clamp((vP.z + d.z * t1 * (float(i) + 0.5) / 14.0) / H, 0.0, 1.0); s += texture2D(p, vec2(z, 0.5)).r; }
          float q = 1.0 - exp(-k * t1 * s / 14.0); gl_FragColor = vec4(mix(a, b, smoothstep(0.25, 0.95, q)), q);
          #include <colorspace_fragment>
        }` });
    const g = K.lathe([[0, 0], [r, 0], [r, h], [0, h]], m, Object.assign({ cast: false, receive: false, order: 3, seg: 64 }, o)); g.castShadow = false;
    g.set = c => { for (let i = 0; i < o.n; i++) d[i * 4] = Math.round(255 * clamp(c(i / (o.n - 1)), 0, 1)); tx.needsUpdate = true; }; return g;
  };

  /* two gas jars mouth to mouth with ground flanges, and a glass plate that slides out between them.
     zf = where the flanges meet. .pull(u): 0 = shut, 1 = out */
  A3.jars = (K, r, h, o) => {
    o = o || {}; const g = K.group(o), t = 0.0022, base = 0.010, zf = base + h, prof = [[0, 0], [r * 0.95, 0], [r, r * 0.12], [r, h]];
    const jar = up => { const j = K.group({ in: g, at: [0, 0, up ? zf + h : base] }); if (up) j.rotation.x = Math.PI;
      K.lathe([[0, -0.003], [r * 0.97, -0.003], [r + t, 0.002], [r + t, h - 0.006], [r + 0.011, h - 0.004], [r + 0.011, h], [r, h], [r, 0.004], [r * 0.95, 0], [0, 0]], 'glass', { in: j, order: 6, m: { opacity: 0.09 } });
      K.lathe([[r + 0.0005, h - 0.0012], [r + 0.0108, h - 0.0012], [r + 0.0108, h], [r + 0.0005, h]], 'glass', { in: j, order: 7, m: { opacity: 0.55, color: '#E6F3F5', roughness: 0.5 } }); return j; };
    jar(false); jar(true); K.lathe([[0, 0], [r * 1.35, 0], [r * 1.35, 0.004], [r * 1.12, base - 0.002], [r * 0.9, base - 0.002], [0, base - 0.002]], 'plastic', { in: g, m: { color: '#2A313C' } }); K.contact(r * 2.2, { in: g });
    const pl = K.group({ in: g, at: [0, 0, zf] }), w = r * 2 + 0.030;
    K.box([w, w, 0.0018], 'glass', { in: pl, bevel: 0.0004, order: 7, m: { opacity: 0.30, color: '#CDEFE8' } }); K.tube([[-w / 2, -w / 2, 0], [w / 2, -w / 2, 0], [w / 2, w / 2, 0], [-w / 2, w / 2, 0]], 0.0010, 'glass', { in: pl, closed: true, tension: 0.01, steps: 90, order: 8, m: { opacity: 0.65, color: '#8FD8C6' } });
    K.box([0.020, 0.034, 0.007], 'rubber', { in: pl, at: [w / 2 + 0.006, 0, 0], bevel: 0.002, m: { color: '#C8412F' } });
    g.plate = pl; g.plateX = u => w / 2 + 0.006 + u * (w + 0.006); g.zf = zf; g.base = base; g.pull = u => { pl.position.x = u * (w + 0.006); pl.position.z = zf - 0.0001; pl.rotation.y = 0; }; g.inside = [base, zf + h]; return g;
  };

  /* a dial gauge: printed face, red needle; .read(v) with v in 0…max */
  A3.gauge = (K, o) => {
    o = Object.assign({ r: 0.034, max: 1, step: 0.1, big: 0.2, unit: 'atm', title: 'AIR', fmt: v => v.toFixed(1) }, o); const g = K.group(o), r = o.r, b = K.group({ in: g, at: [0, 0, o.up == null ? r + 0.03 : o.up] }); b.rotation.x = Math.PI / 2 - (o.tilt || 0.25);
    K.lathe([[0, -0.016], [r * 0.96, -0.016], [r * 1.02, -0.012], [r * 1.02, 0.002], [r * 1.08, 0.004], [r * 1.08, 0.008], [r * 0.98, 0.009], [r * 0.96, 0.002], [0, 0.002]], 'brass', { in: b });
    { const zb = o.up == null ? r + 0.03 : o.up; K.cyl(r * 0.62, 0.007, 'castIron', { in: g, at: [0, 0.006, 0] }); K.rod([0, 0.010, 0.006], [0, 0.016, zb - r * 0.55], 0.0045, 'chrome', { in: g }); K.contact(r * 0.9, { in: g, at: [0, 0.006, 0] }); } const a = v => (225 - 270 * v / o.max) * Math.PI / 180, s = K.screen(r * 1.9, r * 1.9, { in: b, at: [0, 0, 0.0024], px: 640, lit: false, clear: true });
    s.paint('face', (x, W, H) => { const c = W / 2, R = W / 2; x.fillStyle = '#F7F5EE'; x.beginPath(); x.arc(c, c, R, 0, TAU); x.fill(); x.strokeStyle = x.fillStyle = '#1B212B'; x.textAlign = 'center'; x.textBaseline = 'middle';
      for (let i = 0; i <= Math.round(o.max / o.step); i++) { const v = i * o.step, q = a(v), big = Math.abs(v / o.big - Math.round(v / o.big)) < 1e-6; x.lineWidth = big ? 7 : 3; x.beginPath(); x.moveTo(c + Math.cos(q) * R * 0.93, c - Math.sin(q) * R * 0.93); x.lineTo(c + Math.cos(q) * R * (big ? 0.78 : 0.84), c - Math.sin(q) * R * (big ? 0.78 : 0.84)); x.stroke(); if (big) { x.font = '700 ' + R * 0.25 + 'px ' + SANS; x.fillText(o.fmt(v), c + Math.cos(q) * R * 0.58, c - Math.sin(q) * R * 0.58); } }
      x.font = '700 ' + R * 0.18 + 'px ' + SANS; x.fillText(o.title, c, c + R * 0.70); });
    const nd = K.group({ in: b, at: [0, 0, 0.0045] }); K.box([r * 0.95, 0.0016, 0.0008], 'gloss', { in: nd, at: [r * 0.32, 0, 0], bevel: 0 }); K.cyl(r * 0.09, 0.0022, 'brass', { in: nd, at: [0, 0, -0.0005] });
    K.sphere(r * 0.97, 'glass', { in: b, at: [0, 0, 0.004], m: { opacity: 0.04 }, order: 8 }).scale.z = 0.10; K.keep(b, r * 2.1, r * 2.1, 0.02);
    g.read = v => { nd.rotation.z = a(clamp(v, 0, o.max * 1.02)); }; return g;
  };

  /* a two-stage rotary vacuum pump: finned motor, oil sight glass, rubber feet. port = where the hose starts */
  A3.pump = (K, o) => {
    const g = K.group(o), c = { m: { color: '#2F6B8F', roughness: 0.4 }, in: g }; [[-0.05, -0.03], [0.05, -0.03], [0.05, 0.03], [-0.05, 0.03]].forEach(q => K.cyl(0.007, 0.008, 'rubber', { in: g, at: [q[0], q[1], 0] }));
    K.box([0.135, 0.076, 0.008], 'castIron', { in: g, at: [0, 0, 0.012], bevel: 0.002 }); const mo = K.cyl(0.032, 0.070, 'gloss', { in: g, at: [-0.066, 0, 0.050], dir: [1, 0, 0], m: { color: '#2F6B8F', roughness: 0.4 } }); mo.userData.a = 1;
    for (let i = 0; i < 9; i++) K.lathe([[0.031, 0], [0.036, 0.0006], [0.036, 0.0018], [0.031, 0.0024]], 'plastic', { in: g, at: [-0.060 + i * 0.0066, 0, 0.050], dir: [1, 0, 0], m: { color: '#295F80' } });
    K.box([0.052, 0.062, 0.064], 'gloss', Object.assign({}, c, { at: [0.036, 0, 0.049], bevel: 0.006 })); K.cyl(0.0085, 0.003, 'chrome', { in: g, at: [0.036, -0.031, 0.040], dir: [0, -1, 0] }); K.cyl(0.0062, 0.0034, 'glow', { in: g, at: [0.036, -0.0312, 0.040], dir: [0, -1, 0], m: { color: '#C98A2A' } });
    K.cyl(0.006, 0.022, 'brass', { in: g, at: [0.026, 0, 0.080] }); K.cyl(0.0085, 0.006, 'brass', { in: g, at: [0.026, 0, 0.082], seg: 6 }); K.tube([[-0.03, 0, 0.084], [-0.015, 0, 0.100], [0.01, 0, 0.100], [0.046, 0, 0.083]], 0.004, 'rubber', { in: g }); K.contact(0.10, { in: g }); g.port = [0.026, 0, 0.102];
    A3.plate(K, 0.040, 0.012, ['VACUUM PUMP'], { in: g, at: [0.036, -0.0318, 0.064], back: '#E6E9EC', ink: '#1C2430' }); return g;
  };

  /* a teaching microscope, arm at +Y side, eyepiece toward the student. .slide = where the slide lies, .eye = eyepiece */
  A3.scope = (K, o) => {
    const g = K.group(o), T = K.T, w = { color: '#EDEFF0', roughness: 0.32, clearcoat: 0.7 }, dk = { color: '#23282F', roughness: 0.5 };
    K.extrude([[-0.046, -0.085], [0.046, -0.085], [0.056, -0.05], [0.056, 0.06], [0.040, 0.085], [-0.040, 0.085], [-0.056, 0.06], [-0.056, -0.05]], 0.026, 'gloss', { in: g, at: [0, 0, 0.003], bevel: 0.004, m: w }); K.contact(0.10, { in: g });
    // the arm: one casting that curves over the stage
    const arm = K.extrude([[0.040, 0.02], [0.078, 0.02], [0.080, 0.10], [0.070, 0.185], [0.045, 0.225], [0.006, 0.236], [-0.022, 0.232], [-0.022, 0.205], [0.004, 0.203], [0.026, 0.192], [0.040, 0.160], [0.046, 0.10]], 0.030, 'gloss', { in: g, m: w, bevel: 0.004 }); arm.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 1, 0), new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0))); arm.position.set(-0.015, 0, 0);
    [-1, 1].forEach(q => { K.cyl(0.019, 0.012, 'plastic', { in: g, at: [q * 0.018, 0.060, 0.062], dir: [q, 0, 0], m: dk }); K.cyl(0.011, 0.010, 'plastic', { in: g, at: [q * 0.030, 0.060, 0.062], dir: [q, 0, 0], m: { color: '#3A414B', roughness: 0.5 } }); });
    K.box([0.118, 0.104, 0.007], 'plastic', { in: g, at: [0, -0.006, 0.106], m: dk, bevel: 0.002 }); K.box([0.030, 0.05, 0.020], 'plastic', { in: g, at: [0, 0.040, 0.096], m: dk }); K.cyl(0.013, 0.014, 'chrome', { in: g, at: [0, -0.008, 0.088] });
    K.cyl(0.018, 0.010, 'plastic', { in: g, at: [0, -0.008, 0.030], m: dk }); g.lamp = K.cyl(0.012, 0.002, 'glow', { in: g, at: [0, -0.008, 0.0395], m: { color: '#FFF3CF' } }); g.beam = K.beam('#FFF0C0', 0.0075, { in: g, add: true }); g.beam.set([0, -0.008, 0.041], [0, -0.008, 0.088]);
    const sl = K.group({ in: g, at: [0, -0.008, 0.1105] }); K.box([0.076, 0.026, 0.0011], 'glass', { in: sl, bevel: 0, m: { opacity: 0.35, color: '#D9F1F2' } }); K.box([0.020, 0.020, 0.0003], 'glass', { in: sl, at: [0, 0, 0.0011], bevel: 0, m: { opacity: 0.5, color: '#FFF2C9' } }); [-1, 1].forEach(q => K.box([0.006, 0.040, 0.0012], 'chrome', { in: g, at: [q * 0.028, 0.008, 0.1125], rot: [0, 0, q * 0.25], bevel: 0.0004 }));
    // the turret and three objectives; the longest stands over the slide
    const tu = K.group({ in: g, at: [0, 0.004, 0.200] }); tu.rotation.x = 0.16; K.lathe([[0, 0], [0.024, 0], [0.027, 0.004], [0.027, 0.010], [0.020, 0.016], [0, 0.016]], 'chrome', { in: tu, at: [0, 0, -0.010] });
    const ob = (a, len, col) => { const q = K.group({ in: tu, at: [Math.cos(a) * 0.014, Math.sin(a) * 0.014, -0.008] }); q.rotation.set(Math.sin(a) * -0.24 - (a < -1 && a > -2 ? 0.0 : 0), Math.cos(a) * 0.24, 0); K.lathe([[0, -len], [0.003, -len], [0.0055, -len + 0.008], [0.0088, -len + 0.012], [0.0088, 0], [0, 0]], 'chrome', { in: q }); K.lathe([[0.0089, -len + 0.016], [0.0092, -len + 0.016], [0.0092, -len + 0.019], [0.0089, -len + 0.019]], 'glow', { in: q, m: { color: col } }); };
    ob(-1.571, 0.074, '#3E7BE0'); ob(0.6, 0.040, '#E0C23E'); ob(2.5, 0.030, '#D24634');
    const hd = K.group({ in: g, at: [0, 0.002, 0.236] }); K.cyl(0.024, 0.016, 'gloss', { in: hd, m: w }); const tb = K.group({ in: hd, at: [0, 0, 0.012] }); tb.rotation.x = 0.75; K.cyl(0.0165, 0.070, 'gloss', { in: tb, m: w }); K.cyl(0.0135, 0.030, 'plastic', { in: tb, at: [0, 0, 0.068], m: dk }); K.lathe([[0, 0], [0.0165, 0], [0.0175, 0.004], [0.0150, 0.012], [0.0095, 0.0125], [0.0095, 0.010], [0, 0.010]], 'rubber', { in: tb, at: [0, 0, 0.096] }); K.cyl(0.0092, 0.001, 'glass', { in: tb, at: [0, 0, 0.1062], m: { opacity: 0.6, color: '#8AA5E8' } });
    g.slide = [0, -0.008, 0.112]; g.eye = [0, 0.002 - Math.sin(0.75) * 0.108, 0.248 + Math.cos(0.75) * 0.108]; return g;
  };

  /* a graduated scale on a vertical tube: numbers and lines, v0 at the bottom of the strip, v1 at the top */
  const strip = (K, w, h, v0, v1, step, big, o) => { const s = K.screen(w, h, Object.assign({ px: 256, lit: true, clear: true, side: K.T.DoubleSide, order: 9 }, o)); s.paint('s', (x, W, H) => { x.fillStyle = x.strokeStyle = o.ink || '#F4FAFF'; x.textBaseline = 'middle'; x.textAlign = 'left'; const n = Math.round(Math.abs(v1 - v0) / step); for (let i = 0; i <= n; i++) { const v = v0 + (v1 - v0) * i / n, y = H - 14 - (H - 28) * i / n, b = Math.abs(v / big - Math.round(v / big)) < 1e-6; x.lineWidth = b ? 6 : 3; x.beginPath(); x.moveTo(6, y); x.lineTo(b ? 96 : 60, y); x.stroke(); if (b) { x.font = '700 60px ' + SANS; x.fillText(String(Math.round(v)), 112, y); } } }); return s; };
  A3.strip = strip;

  /* Hofmann's voltameter: two graduated arms joined at the foot, a reservoir behind, taps, platinum foils.
     Arms at x = ∓ax; the gas gathers under the taps. .gas(H, O) in mL; .level heights; r such that 1 mL = 4.0 mm */
  A3.hofmann = (K, o) => {
    const g = K.group(o), r = 0.00892, ax = 0.045, z0 = 0.095, z1 = 0.318, mm = 0.004, T = K.T, st = { in: g };
    K.box([0.20, 0.13, 0.014], 'castIron', { in: g, at: [0, 0.045, 0.007], bevel: 0.004 }); K.cyl(0.006, 0.42, 'chrome', { in: g, at: [0, 0.085, 0.012] }); K.contact(0.13, { in: g, at: [0, 0.04, 0] });
    [0.13, 0.285].forEach(z => { K.box([0.022, 0.022, 0.020], 'castIron', { in: g, at: [0, 0.085, z], bevel: 0.003 }); K.rod([0, 0.082, z], [0, 0.020, z], 0.004, 'chrome', st); K.rod([-ax, 0.014, z], [ax, 0.014, z], 0.0035, 'chrome', st); [-ax, ax].forEach(x => K.lathe([[r + 0.0022, 0], [r + 0.0046, 0], [r + 0.0046, 0.010], [r + 0.0022, 0.010]], 'rubber', { in: g, at: [x, 0, z - 0.005], m: { color: '#7A2B22' } })); });
    const wt = { opacity: 0.38, color: '#7CC0DC', side: T.FrontSide }, W = [], arms = [-ax, ax].map(x => {
      K.lathe([[r, 0], [r + 0.0016, 0], [r + 0.0016, z1 - z0], [0.0042, z1 - z0 + 0.010], [0.0042, z1 - z0 + 0.030], [0.0028, z1 - z0 + 0.030], [0.0028, z1 - z0 + 0.010], [r, z1 - z0 - 0.001]], 'glass', { in: g, at: [x, 0, z0], order: 7 });
      const tap = K.group({ in: g, at: [x, 0, z1 + 0.020] }); K.cyl(0.0065, 0.022, 'glass', { in: tap, at: [0, 0.011, 0], dir: [0, -1, 0], m: { opacity: 0.4 }, order: 7 }); const key = K.group({ in: tap, at: [0, -0.014, 0] }); K.box([0.024, 0.005, 0.008], 'gloss', { in: key, m: { color: x < 0 ? '#2F6FD6' : '#D23B32' }, bevel: 0.002 }); K.lathe([[0.0024, 0], [0.0036, 0], [0.0030, 0.020], [0.0022, 0.020]], 'glass', { in: g, at: [x, 0, z1 + 0.030], order: 7, m: { opacity: 0.3 } });
      const w = K.lathe([[0, 0], [r - 0.0003, 0], [r - 0.0003, 1], [0, 1]], 'liquid', { in: g, at: [x, 0, z0], order: 4, m: wt }); W.push(w);
      const gs = K.lathe([[0, 0], [r - 0.0003, 0], [r - 0.0003, 1], [0, 1]], 'liquid', { in: g, order: 4, m: { opacity: 0.16, color: x < 0 ? '#9FC4FF' : '#FFB0A0', side: T.FrontSide } }), men = K.lathe([[r - 0.0002, 0.0008], [r - 0.0014, 0], [0, -0.0003]], 'liquid', { in: g, order: 5, m: { opacity: 0.85, color: '#DDF4FF' } });
      strip(K, 0.021, 50 * mm + 28 / 1000 * 0, 50, 0, 1, 10, { in: g, at: [x + (x < 0 ? -0.020 : 0.022), -0.004, z1 - 25 * mm], rot: [Math.PI / 2, 0, 0], ink: '#16324A', px: 200 });
      // the foil and its lead
      K.box([0.009, 0.0006, 0.026], 'chrome', { in: g, at: [x, 0, z0 + 0.016], bevel: 0 }); K.rod([x, 0, z0 - 0.036], [x, 0, z0 + 0.004], 0.0009, 'chrome', st); K.cyl(r * 0.9, 0.010, 'rubber', { in: g, at: [x, 0, z0 - 0.034] }); return { x, w, gs, men, key };
    });
    // the U at the foot, and the reservoir with its bulb
    K.tube([[-ax, 0, z0 + 0.002], [-ax, 0, z0 - 0.012], [-ax + 0.010, 0, z0 - 0.020], [0, 0, z0 - 0.020], [ax - 0.010, 0, z0 - 0.020], [ax, 0, z0 - 0.012], [ax, 0, z0 + 0.002]], r + 0.0012, 'glass', { in: g, order: 7, tension: 0.3, seg: 24 }); K.tube([[-ax, 0, z0 + 0.002], [-ax, 0, z0 - 0.012], [-ax + 0.010, 0, z0 - 0.020], [0, 0, z0 - 0.020], [ax - 0.010, 0, z0 - 0.020], [ax, 0, z0 - 0.012], [ax, 0, z0 + 0.002]], r - 0.0004, 'liquid', { in: g, order: 3, tension: 0.3, seg: 24, m: wt }); [-ax, ax].forEach(x => K.tube([[x, 0, z0 - 0.034], [x, 0, z0 - 0.010]], r * 0.9, 'glass', { in: g, order: 7 }));
    K.lathe([[r * 0.9, 0], [r * 0.9 + 0.0015, 0], [r * 0.9 + 0.0015, 0.283], [0.030, 0.310], [0.034, 0.333], [0.030, 0.356], [0.018, 0.372], [0.018, 0.384], [0.0165, 0.384], [0.0165, 0.372], [0.0285, 0.355], [0.0325, 0.333], [0.0285, 0.311], [r * 0.9, 0.284]], 'glass', { in: g, at: [0, 0, z0 - 0.014], order: 7 });
    const rs = K.lathe([[0, 0], [r * 0.88, 0], [r * 0.88, 1], [0, 1]], 'liquid', { in: g, at: [0, 0, z0 - 0.012], order: 4, m: wt }), bulb = K.lathe([[0, 0], [r * 0.86, 0], [0.0280, 0.027], [0.0322, 0.049], [0.0322, 0.0495], [0, 0.0495]], 'liquid', { in: g, at: [0, 0, z0 + 0.270], order: 4, m: wt });
    const n = 90, bub = K.swarm(n, 0.0009, 'glass', { in: g, seg: 8, order: 5, m: { opacity: 0.55, color: '#F2FBFF' } });
    Object.assign(g, { ax, z0, z1, mm, r, arms, top: z1 }); g.keys = (a, b) => { arms[0].key.rotation.y = a * Math.PI / 2; arms[1].key.rotation.y = b * Math.PI / 2; };
    g.gas = (H, O, rate, t) => { const tot = H + O; [H, O].forEach((v, i) => { const a = arms[i], z = z1 - v * mm; a.w.scale.z = Math.max(1e-4, z - z0); a.gs.visible = v > 0.02; a.gs.position.set(a.x, 0, z); a.gs.scale.z = Math.max(1e-4, z1 - z); a.men.position.set(a.x, 0, z); a.men.visible = v > 0.02; });
      const up = tot * 1e-6 / (Math.PI * 0.030 * 0.030); rs.scale.z = 0.282; bulb.scale.z = 0.4 + clamp(up / 0.05, 0, 0.62); bulb.scale.x = bulb.scale.y = 1;
      let k = 0; for (let i = 0; i < n; i++) { const h = i % 3 < 2, v = h ? H : O, on = hsh(i, 5) < rate * (h ? 1 : 1); if (!on) continue; const zt = z1 - v * mm, u = (hsh(i, 1) + t * (0.34 + 0.2 * hsh(i, 2))) % 1, z = z0 + 0.006 + 0.022 * hsh(i, 3) * (1 - u) + u * (zt - z0 - 0.008), a = hsh(i, 4) * TAU + t * 2, rr = 0.0010 + 0.0040 * Math.min(1, u * 5) * hsh(i, 6); bub.at(k++, (h ? -ax : ax) + Math.cos(a) * rr, Math.sin(a) * rr - 0.001, z, (h ? 0.55 : 0.85) + 0.5 * hsh(i, 7)); } bub.done(k); };
    return g;
  };

  /* a bench supply: a big knob with a printed ring, volts and amps on two displays, two terminals */
  A3.supply = (K, o) => {
    o = Object.assign({ max: 24 }, o); const g = K.group(o), w = 0.17, h = 0.085, d = 0.10; K.box([w, d, h], 'plastic', { in: g, at: [0, 0, h / 2 + 0.004], m: { color: '#39424F', roughness: 0.5 }, bevel: 0.005 }); K.box([w * 0.95, 0.003, h * 0.90], 'aluminium', { in: g, at: [0, -d / 2 - 0.0008, h / 2 + 0.004], bevel: 0.001 }); K.contact(0.12, { in: g });
    const f = -d / 2 - 0.0026, s = K.screen(0.068, 0.040, { in: g, at: [-0.042, f - 0.0016, 0.060], rot: [Math.PI / 2, 0, 0], px: 512 }); K.box([0.074, 0.002, 0.046], 'plastic', { in: g, at: [-0.042, f, 0.060], m: { color: '#0E1218' }, bevel: 0.001 });
    const ring = K.screen(0.066, 0.066, { in: g, at: [0.044, f - 0.0004, 0.050], rot: [Math.PI / 2, 0, 0], px: 512, lit: false, clear: true }), a = v => (225 - 270 * v / o.max) * Math.PI / 180;
    ring.paint('r', (x, W) => { const c = W / 2; x.fillStyle = x.strokeStyle = '#1B212B'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let v = 0; v <= o.max; v += 1) { const q = a(v), b = v % 6 === 0; x.lineWidth = b ? 7 : 3; x.beginPath(); x.moveTo(c + Math.cos(q) * c * 0.62, c - Math.sin(q) * c * 0.62); x.lineTo(c + Math.cos(q) * c * (b ? 0.74 : 0.69), c - Math.sin(q) * c * (b ? 0.74 : 0.69)); x.stroke(); if (b) { x.font = '700 48px ' + SANS; x.fillText(v, c + Math.cos(q) * c * 0.88, c - Math.sin(q) * c * 0.88); } } x.font = '600 40px ' + SANS; x.fillText('volts', c, c * 1.9); });
    const kn = K.group({ in: g, at: [0.044, f - 0.001, 0.050] }); K.cyl(0.0165, 0.015, 'plastic', { in: kn, dir: [0, -1, 0], m: { color: '#1A1E25' }, seg: 28 }); const mk = K.group({ in: kn }); K.box([0.012, 0.001, 0.0022], 'glow', { in: mk, at: [0.0085, -0.0156, 0], m: { color: '#FFFFFF' }, bevel: 0 });
    const tm = [[-0.062, '#2A2F38'], [-0.022, '#D23B32']].map(([x, c]) => { K.cyl(0.0062, 0.013, 'plastic', { in: g, at: [x, f, 0.020], dir: [0, -1, 0], m: { color: c } }); return [x, f - 0.012, 0.020]; }); K.keep(K.group({ in: g, at: [0, 0, h / 2] }), w, d, h);
    g.term = tm; g.knob = [0.044, f - 0.016, 0.050]; g.R = 0.0165; g.set = v => { mk.rotation.y = -a(v); }; g.ang = a;
    g.show = (V, A, unit) => s.paint(V + '|' + A + unit, (x, W, H) => { x.fillStyle = '#07110F'; x.fillRect(0, 0, W, H); x.textAlign = 'right'; x.textBaseline = 'middle'; [[V, 'V', '#7CF0B0', 0.28], [A, unit || 'A', '#FFC56B', 0.75]].forEach(([v, u, c, y]) => { x.fillStyle = c; x.font = '700 ' + H * 0.40 + 'px ' + MONO; x.fillText(v, W * 0.76, H * y); x.font = '600 ' + H * 0.22 + 'px ' + SANS; x.textAlign = 'left'; x.fillText(u, W * 0.80, H * (y + 0.04)); x.textAlign = 'right'; }); }); return g;
  };

  /* a pipette with a rubber bulb; tip at the group's origin. .squeeze(u) */
  A3.dropper = (K, o) => { const g = K.group(o); K.lathe([[0.0007, 0], [0.0014, 0], [0.0036, 0.026], [0.0036, 0.078], [0.0044, 0.080], [0.0044, 0.084], [0.0028, 0.084], [0.0028, 0.027], [0.0007, 0.001]], 'glass', { in: g, order: 6 }); K.lathe([[0, 0.002], [0.0006, 0.002], [0.0026, 0.027], [0.0026, 0.056], [0, 0.056]], 'liquid', { in: g, order: 4, m: { color: '#FFD98A', opacity: 0.45 } }); const b = K.lathe([[0.0046, 0], [0.0052, 0.004], [0.0075, 0.012], [0.0078, 0.024], [0.0050, 0.034], [0, 0.037]], 'rubber', { in: g, at: [0, 0, 0.078], m: { color: '#B8402E', roughness: 0.6 } }); if (o && o.arm) { K.lathe([[0.0042, 0], [0.0072, 0.001], [0.0072, 0.010], [0.0042, 0.011]], 'rubber', { in: g, at: [0, 0, 0.060] }); K.rod([0, 0.006, 0.066], [0, o.arm, 0.066], 0.0032, 'chrome', { in: g }); K.box([0.018, 0.018, 0.018], 'castIron', { in: g, at: [0, o.arm, 0.066], bevel: 0.002 }); } g.squeeze = u => { b.scale.x = 1 - 0.35 * u; b.scale.y = 1 + 0.10 * u; }; return g; };
  /* a stoppered reagent bottle with a printed label */
  A3.bottle = (K, lines, o) => { o = Object.assign({ r: 0.022, h: 0.075, glass: '#9A5A1E', fill: 0.7, liquid: '#6A3A10' }, o); const g = K.group(o), r = o.r, h = o.h; K.lathe([[0, 0], [r * 0.94, 0], [r, 0.003], [r, h * 0.68], [r * 0.45, h * 0.86], [r * 0.45, h * 0.97], [r * 0.56, h], [r * 0.40, h], [r * 0.38, h * 0.86], [r * 0.92, h * 0.67], [r * 0.92, 0.004], [0, 0.004]], 'glass', { in: g, order: 5, m: { color: o.glass, opacity: 0.55 } }); K.cyl(r * 0.9, h * 0.62 * o.fill, 'liquid', { in: g, at: [0, 0, 0.004], order: 3, m: { color: o.liquid, opacity: 0.6 } }); K.lathe([[0, 0], [r * 0.36, 0], [r * 0.40, h * 0.05], [r * 0.62, h * 0.07], [r * 0.62, h * 0.20], [0, h * 0.21]], 'plastic', { in: g, at: [0, 0, h * 0.95], m: { color: '#1E232B' } });
    const s = K.mesh(new K.T.CylinderGeometry(r + 0.0004, r + 0.0004, h * 0.36, 32, 1, true, -1.0, 2.0), 'paper', { in: g, at: [0, 0, h * 0.34], cast: false }), c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#F6F3EA'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#28374E'; x.fillRect(0, 0, 512, 26); x.textAlign = 'center'; x.fillStyle = '#1B2430'; lines.forEach((t, i) => { let px = i ? 44 : 58; do { x.font = (i ? '500 ' : '700 ') + px + 'px ' + SANS; px -= 2; } while (x.measureText(t).width > 470); x.fillText(t, 256, 104 + i * 62); }); const tx = new K.T.CanvasTexture(c); tx.colorSpace = K.T.SRGBColorSpace; K.sc.trash.push(tx); s.material.map = tx; s.rotation.x = Math.PI / 2; s.rotation.y = 0; K.contact(r * 1.6, { in: g }); return g; };
  /* the dark tray the oil film spreads on: water to the brim */
  A3.tray = (K, w, d, o) => { const g = K.group(o), h = 0.022, t = 0.004; K.box([w + 2 * t, d + 2 * t, t], 'gloss', { in: g, at: [0, 0, t / 2], m: { color: '#1B2230', roughness: 0.35 }, bevel: 0.001 }); [[w + 2 * t, t, 0, -d / 2 - t / 2], [w + 2 * t, t, 0, d / 2 + t / 2], [t, d, -w / 2 - t / 2, 0], [t, d, w / 2 + t / 2, 0]].forEach(([a, b, x, y]) => K.box([a, b, h], 'gloss', { in: g, at: [x, y, h / 2], m: { color: '#2B3446', roughness: 0.3 }, bevel: 0.0014 })); g.z = h - 0.004; const s = K.plane(w, d, 'gloss', { in: g, at: [0, 0, g.z], cast: false, m: { color: '#16283A', roughness: 0.05, clearcoat: 1 } }); g.water = s; return g; };
  /* household scissors, blades along +X meeting at the origin; .open(u) */
  A3.scissors = (K, o) => { const g = K.group(o), half = s => { const q = K.group({ in: g }); K.extrude([[0.006, 0.0006 * s], [0.110, 0.0008 * s], [0.108, -0.0015 * s], [0.040, -0.009 * s], [0, -0.010 * s], [-0.012, -0.007 * s], [-0.012, 0.003 * s]].map(p => [p[0], p[1]]), 0.0014, 'steel', { in: q, at: [0, 0, s > 0 ? 0.0002 : -0.0016] }); K.tube([[-0.010, -0.002 * s, 0], [-0.030, 0.008 * s, 0], [-0.052, 0.022 * s, 0], [-0.080, 0.022 * s, 0], [-0.088, 0.010 * s, 0], [-0.074, 0.0015 * s, 0], [-0.050, 0.003 * s, 0], [-0.030, 0.006 * s, 0]], 0.0042, 'gloss', { in: q, m: { color: '#C4392E' }, steps: 90 }); return q; }, a = half(1), b = half(-1); K.cyl(0.0034, 0.004, 'chrome', { in: g, at: [0, 0, -0.002] }); g.open = u => { a.rotation.z = u; b.rotation.z = -u; }; g.open(0.3); return g; };
  /* a wooden splint: .glow(k) red ember, .flame(k) */
  A3.splint = (K, o) => { const g = K.group(o); K.box([0.115, 0.004, 0.0016], 'wood', { in: g, at: [0.0575, 0, 0], bevel: 0.0004 }); K.box([0.012, 0.0042, 0.0018], 'matt', { in: g, at: [0.006, 0, 0], m: { color: '#17120F' }, bevel: 0.0004 }); const em = K.box([0.005, 0.0044, 0.0020], 'glow', { in: g, at: [0.0012, 0, 0], m: { color: '#FF5A1E' }, bevel: 0.0005 }), gl = K.glow('#FF7A2A', 0.03, { in: g, at: [0, 0, 0] }), fl = K.lathe([[0, 0], [0.0030, 0.002], [0.0042, 0.007], [0.0026, 0.016], [0, 0.026]], new K.T.MeshBasicMaterial({ color: '#FFB84A', transparent: true, opacity: 0.8, blending: K.T.AdditiveBlending, depthWrite: false, toneMapped: false }), { in: g, order: 7 }), lp = K.lamp('#FFB060', 0, { in: g, at: [0, 0, 0.012], range: 0.4 });
    g.burn = (ember, flame, t) => { em.visible = ember > 0.02 || flame > 0.02; gl.visible = em.visible || flame > 0.02; gl.material.opacity = 0.35 * ember + 0.7 * flame; gl.scale.setScalar(0.018 + 0.05 * flame); fl.visible = flame > 0.02; const w = 1 + 0.10 * Math.sin(t * 23) + 0.06 * Math.sin(t * 41); fl.scale.set(0.7 + 0.5 * flame, 0.7 + 0.5 * flame, (0.5 + flame) * w); lp.intensity = 0.05 * flame * w; }; return g; };
  /* a flask of exactly 100 mL: a round body of 90 mL and a long neck of 10 mL marked in tenths, stoppered, held in a
     cradle that turns. .turn(angle) · .fill(mL, colours(u 0…1) → [r,g,b,a], key). 1 mL in the neck is 1 cm tall */
  A3.neckFlask = (K, o) => {
    const g = K.group(o), T = K.T, st = !!o.straight, R = 0.0281, rn = st ? 0.014284 : 0.0056419, nl = 0.10, zc = o.zc || 0.165, body = [[0, 0]]; for (let i = 1; i <= 24; i++) { const a = -Math.PI / 2 + i / 24 * (Math.PI - 0.2); body.push([Math.cos(a) * R, R + Math.sin(a) * R]); } const zn = body[24][1], H = st ? 0.156 : zn + 0.003 + nl, inn = st ? [[0, 0], [rn, 0], [rn, 0.001], [rn, H]] : body.concat([[rn, zn + 0.003], [rn, H]]), z0n = zn + 0.003, rc = rn + 0.0014;
    // cradle: a foot, two posts and a pair of bearings on the turning line
    K.box([0.105, 0.075, 0.008], 'castIron', { in: g, at: [0, 0, 0.004], bevel: 0.002 }); [-1, 1].forEach(q => { K.cyl(0.0042, zc - 0.004, 'aluminium', { in: g, at: [q * 0.047, 0.0, 0.008] }); K.cyl(0.0085, 0.010, 'brass', { in: g, at: [q * 0.042, 0, zc], dir: [q, 0, 0] }); }); K.cyl(0.013, 0.007, 'plastic', { in: g, at: [0.052, 0, zc], dir: [1, 0, 0], m: { color: '#2A313C' }, seg: 24 });
    const f = K.group({ in: g, at: [0, 0, zc] }), b = K.group({ in: f, at: [0, 0, -H * 0.5] }); [-1, 1].forEach(q => K.rod([q * 0.042, 0, 0], [q * (rc + 0.001), 0, 0], 0.0028, 'chrome', { in: f })); K.lathe([[rc, -0.005], [rc + 0.003, -0.005], [rc + 0.003, 0.005], [rc, 0.005]], 'rubber', { in: f, m: { color: '#7A2B22' } });
    const out = inn.map(q => [q[0] + (q[0] > 0 ? 0.0014 : 0), q[1] - (q[1] <= 1e-9 ? 0.0014 : 0)]); K.lathe(out.concat([[rn + 0.003, H], [rn, H]], inn.slice().reverse()), 'glass', { in: b, order: 7 }); K.lathe([[0, -0.010], [rn * 0.96, -0.010], [rn * 1.0, 0], [rn * 1.0 + 0.004, 0.002], [rn * 1.0 + 0.004, 0.012], [0, 0.013]], 'rubber', { in: b, at: [0, 0, H + 0.0001], m: { color: '#B8402E' } });
    const s0 = st ? 0 : z0n, sl = st ? H : nl, v0 = st ? 0 : 90, stp = st ? 2 : 0.1, sc = K.screen(0.018, sl + 0.012, { in: b, at: [rc + 0.0105, -0.002, s0 + sl / 2], rot: [Math.PI / 2, 0, 0], px: 160, clear: true, side: T.DoubleSide, order: 9 }); sc.paint('s', (x, W, Hh) => { x.fillStyle = '#FBFDFF'; x.fillRect(0, 0, W, Hh); x.fillStyle = x.strokeStyle = '#12283C'; x.textBaseline = 'middle'; const px = Hh / (sl + 0.012), n = Math.round((100 - v0) / stp); for (let i = 0; i <= n; i++) { const y = Hh - (0.006 + i * sl / n) * px, B = i % (st ? 5 : 10) === 0, m = i % 5 === 0; x.lineWidth = B ? 6 : 3; x.beginPath(); x.moveTo(0, y); x.lineTo(B ? 50 : m ? 38 : 24, y); x.stroke(); if (B) { x.font = '700 52px ' + SANS; x.fillText(Math.round(v0 + i * stp), 60, y); } } });
    const N = 64, d = new Uint8Array(N * 4), tx = new T.DataTexture(d, 1, N); tx.magFilter = tx.minFilter = T.LinearFilter; tx.colorSpace = T.SRGBColorSpace; K.sc.trash.push(tx);
    const liq = K.lathe([[0, 0], [0.001, 0.001], [0, 0.001]], 'liquid', { in: b, order: 3, m: { map: tx, color: '#FFFFFF', opacity: 0.94, side: T.FrontSide } }); let lz = -1, lk; const bub = K.sphere(1, 'glass', { in: b, order: 5, m: { opacity: 0.45, color: '#FFFFFF' } });
    g.kind = st ? 't' : 'f'; g.neckR = rn; g.inner = b; g.volAt = z => { if (st) return z / H * 100; let v = 0; const n = 60; for (let i = 0; i < n; i++) { const q = z * (i + 0.5) / n; v += (q < z0n ? Math.max(0, R * R - (q - R) * (q - R)) : rn * rn) * Math.PI * z / n; } return v * 1e6; };
    g.zOf = mL => st ? H * mL / 100 : z0n + (Math.max(90, mL) - 90) * nl / 10;                                 // height of a level, from the vessel's own foot
    g.fill = (mL, col, key) => { const z = Math.min(H - 0.0002, g.zOf(mL)); if (Math.abs(z - lz) > 1e-4) { lz = z; const pr = inn.filter(q => q[1] < z).map(q => [Math.max(0, q[0] - 0.0002), q[1] + 0.0002]); pr.push([rn - 0.0002, z - 0.0002], [rn - 0.0002, z + 0.0008], [rn * 0.5, z], [0, z - 0.0002]); const ge = new T.LatheGeometry(pr.map(q => new T.Vector2(q[0], q[1])), 40), P = ge.attributes.position, U = ge.attributes.uv; for (let i = 0; i < P.count; i++) U.setY(i, clamp(P.getY(i) / H, 0, 1)); ge.rotateX(Math.PI / 2); liq.geometry.dispose(); liq.geometry = ge; }
      if (key !== lk) { lk = key; for (let i = 0; i < N; i++) { const c = col(i / (N - 1) * H); d.set(c, i * 4); } tx.needsUpdate = true; } };
    /* beads below, sand above, each grain drawn: share of beads, how far the sand has run into the gaps (0…1) */
    if (st) { const GW = 176, GH = 300, gd = new Uint8Array(GW * GH * 4), gt = new T.DataTexture(gd, GW, GH); gt.magFilter = T.LinearFilter; gt.minFilter = T.LinearFilter; gt.colorSpace = T.SRGBColorSpace; gt.wrapS = T.RepeatWrapping; K.sc.trash.push(gt); liq.material.map = gt; liq.material.opacity = 1; const pw = 8, ph = 7, R2 = 4.1; let last; g.grains = (bead, run) => { const key = bead.toFixed(3) + run.toFixed(2); if (key === last) return; last = key; const zb = bead * GH; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = (j * GW + i) * 4; let c; const row = Math.floor(j / ph), off = (row % 2) * pw / 2, cx = (Math.floor((i - off) / pw) + 0.5) * pw + off, cy = (row + 0.5) * ph, d = Math.hypot(i - cx, j - cy) / R2, n = hsh(i + j * GW, 3); if (j < zb && d < 1) { const l = 0.62 + 0.38 * Math.sqrt(1 - d * d) + (Math.hypot(i - cx + 1.3, j - cy - 1.4) < 1 ? 0.5 : 0); c = [150 * l, 205 * l, 200 * l]; } else if (j < zb && n > run) c = [30, 40, 48]; else { const l = 0.7 + 0.55 * n; c = [52 * l, 96 * l, 176 * l]; } gd[k] = clamp(c[0], 0, 255); gd[k + 1] = clamp(c[1], 0, 255); gd[k + 2] = clamp(c[2], 0, 255); gd[k + 3] = 255; } gt.needsUpdate = true; }; }
    /* turned over, the gap is a bubble that climbs to whatever end is up */
    g.turn = (a, gap) => { f.rotation.x = a; const u = 0.5 - 0.5 * Math.cos(a), r = Math.min(rn * (st ? 0.98 : 4), Math.cbrt(Math.max(gap, 0) * 1e-6 * 3 / (4 * Math.PI))); bub.visible = gap > 0.05 && u > 0.35; bub.scale.setScalar(Math.max(1e-5, r)); bub.position.set(0, 0, r + 0.001 + (1 - u) * 0.05); };
    g.body = f; g.H = H; g.zc = zc; return g;
  };

  /* what the eyepiece shows, as a round lit plate on a stand: squares of side sq, grains and tracks lie in .in (its own x, y) */
  A3.field = (K, R, o) => {
    const g = K.group(o), b = K.group({ in: g, at: [0, 0, R * Math.cos(o.tilt || 0.45) + 0.016] }); b.rotation.x = Math.PI / 2 - (o.tilt || 0.45); K.cyl(R * 0.62, 0.010, 'castIron', { in: g, at: [0, R * 0.25, 0] }); K.rod([0, R * 0.32, 0.006], [0, R * 0.10, R * 0.85], 0.006, 'chrome', { in: g }); K.contact(R, { in: g });
    K.lathe([[0, -0.010], [R * 1.05, -0.010], [R * 1.075, -0.006], [R * 1.075, 0.004], [R * 1.03, 0.0065], [R, 0.004], [R, 0], [0, 0]], 'plastic', { in: b, m: { color: '#1B2028', roughness: 0.35 } });
    const s = K.screen(2 * R, 2 * R, { in: b, at: [0, 0, 0.0004], px: 1024, clear: true }); s.paint('f', (x, W) => { const c = W / 2, gr = x.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, '#FBF6E4'); gr.addColorStop(0.75, '#F1E8CC'); gr.addColorStop(1, '#B9AB86'); x.fillStyle = gr; x.beginPath(); x.arc(c, c, c, 0, TAU); x.fill(); x.save(); x.clip(); x.strokeStyle = 'rgba(60,70,90,.30)'; x.lineWidth = 1.6; const q = o.sq / (2 * R) * W; for (let i = -40; i <= 40; i++) { x.beginPath(); x.moveTo(c + i * q, 0); x.lineTo(c + i * q, W); x.moveTo(0, c + i * q); x.lineTo(W, c + i * q); x.stroke(); } x.restore(); });
    g.in = b; g.R = R; return g;
  };
  /* a line of real width on a surface, through many points; .set(points, n) */
  A3.ribbon = (K, n, w, colour, o) => { const T = K.T, sw = K.swarm(n, new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: colour, toneMapped: false }), Object.assign({ cast: false, receive: false }, o)), q = new T.Quaternion(), X = new T.Vector3(1, 0, 0), v = new T.Vector3(); sw.set = P => { let k = 0; for (let i = 1; i < P.length && k < n; i++) { const a = P[i - 1], b = P[i]; v.set(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)); const l = v.length(); if (l < 1e-9) continue; q.setFromUnitVectors(X, v.divideScalar(l)); sw.at(k++, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ((a[2] || 0) + (b[2] || 0)) / 2, [l + w * 0.6, w, w * 0.5], q); } sw.done(k); }; return sw; };

  /* a gilder's knife: a long straight blade in a turned handle; the edge lies along Y at the origin, pointing down */
  A3.knife = (K, o) => { const g = K.group(o), bl = K.extrude([[-0.075, 0], [0.058, 0], [0.066, 0.006], [0.066, 0.014], [0.058, 0.020], [-0.075, 0.018]], 0.0013, 'chrome', { in: g, bevel: 0.0003, m: { roughness: 0.22, color: '#F2F5F8' } }); bl.quaternion.setFromRotationMatrix(new K.T.Matrix4().makeBasis(new K.T.Vector3(0, 1, 0), new K.T.Vector3(0, 0, 1), new K.T.Vector3(1, 0, 0))); bl.position.set(-0.0006, 0, 0); K.lathe([[0, 0], [0.0052, 0], [0.0062, 0.004], [0.0056, 0.010], [0.0094, 0.040], [0.0080, 0.085], [0.0098, 0.108], [0.0060, 0.118], [0, 0.119]], 'wood', { in: g, at: [0, -0.072, 0.0095], dir: [0, -1, 0], m: { color: '#9A5A34' } }); K.lathe([[0.0054, 0], [0.0068, 0.001], [0.0068, 0.012], [0.0060, 0.013]], 'brass', { in: g, at: [0, -0.071, 0.0095], dir: [0, -1, 0] }); return g; };
  /* a click counter with turning number wheels; .show(n, digits) */
  A3.counter = (K, o) => { o = Object.assign({ digits: 2 }, o); const g = K.group(o), w = 0.030 + 0.020 * o.digits, b = K.group({ in: g, at: [0, 0, 0.026] }); b.rotation.x = -0.32; K.box([w, 0.030, 0.050], 'steel', { in: b, bevel: 0.006 }); K.box([w - 0.014, 0.002, 0.034], 'plastic', { in: b, at: [0, -0.0148, 0], m: { color: '#14181E' }, bevel: 0.001 }); K.cyl(0.005, 0.010, 'chrome', { in: b, at: [w * 0.28, 0, 0.024] });
    const D = []; for (let i = 0; i < o.digits; i++) { const s = K.screen(0.0185, 0.029, { in: b, at: [(i - (o.digits - 1) / 2) * 0.020, -0.0164, 0], rot: [Math.PI / 2, 0, 0], px: 160 }); D.push(s); } K.keep(b, w, 0.03, 0.05); K.contact(w * 0.7, { in: g });
    g.show = v => { const whole = Math.floor(v + 1e-6), fr = v - whole; D.forEach((s, i) => { const p = Math.pow(10, o.digits - 1 - i), d = Math.floor(whole / p) % 10, roll = whole % p === p - 1 || p === 1 ? Math.max(0, fr) : 0; s.paint(d + '|' + roll.toFixed(2), (x, W, H) => { x.fillStyle = '#F4F1E6'; x.fillRect(0, 0, W, H); x.fillStyle = '#14181E'; x.font = '700 ' + H * 0.86 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(d, W / 2, H * (0.54 - roll)); x.fillText((d + 1) % 10, W / 2, H * (1.54 - roll)); const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(0.25, 'rgba(0,0,0,0)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.45)'); x.fillStyle = gr; x.fillRect(0, 0, W, H); }); }); }; return g; };
  /* a small wooden rowing boat, l metres long, afloat at z = 0 */
  A3.ripples = (K, w, d, o) => { const T = K.T, N = 256, D = new Uint8Array(N * N * 4), W = []; for (let i = 0; i < 26; i++) { const a = 0.35 + 1.3 * (hsh(i, 1) - 0.5) * 1.6, k = 3 + Math.floor(20 * hsh(i, 2)); W.push([Math.round(Math.cos(a) * k), Math.round(Math.sin(a) * k), hsh(i, 3) * TAU, 1 / Math.sqrt(k)]); } for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let gx = 0, gy = 0; for (const q of W) { const c = Math.cos(TAU * (q[0] * i + q[1] * j) / N + q[2]) * q[3]; gx += c * q[0]; gy += c * q[1]; } const x = -gx * 0.030, y = -gy * 0.030, l = Math.hypot(x, y, 1), k = (j * N + i) * 4; D[k] = 127.5 + 127.5 * x / l; D[k + 1] = 127.5 + 127.5 * y / l; D[k + 2] = 127.5 + 127.5 / l; D[k + 3] = 255; }
    const tx = new T.DataTexture(D, N, N); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.magFilter = T.LinearFilter; tx.minFilter = T.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.anisotropy = 8; tx.repeat.set(w * 2.2, d * 2.2); tx.needsUpdate = true; K.sc.trash.push(tx);
    const m = K.mesh(new T.PlaneGeometry(w, d), new T.MeshPhysicalMaterial(Object.assign({ color: '#1F5068', roughness: 0.16, metalness: 0, normalMap: tx, normalScale: new T.Vector2(0.9, 0.9) }, o.m)), Object.assign({ cast: false }, o, { m: undefined })); m.step = t => tx.offset.set(-t * 0.02, -t * 0.012); return m; };
  A3.boat = (K, l, o) => { const g = K.group(o), T = K.T, n = 24, m = 8, P = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, x = (u - 0.5) * l, w = l * 0.17 * Math.pow(Math.sin(Math.PI * clamp(0.10 + 0.90 * (1 - u), 0, 1)), 0.6), dz = l * 0.03 * Math.pow(2 * u - 1, 2); for (let j = 0; j <= m; j++) { const a = (j / m - 0.5) * Math.PI; P.push(x, Math.sin(a) * w, -Math.cos(a) * l * 0.075 + l * 0.085 + dz); } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; I.push(a, a + 1, a + m + 1, a + 1, a + m + 2, a + m + 1); } const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(P, 3)); ge.setIndex(I); ge.computeVertexNormals(); K.mesh(ge, 'gloss', { in: g, m: { color: '#A65A2C', side: T.DoubleSide, roughness: 0.45 } }); [-0.22, 0.10].forEach(x => K.box([l * 0.07, l * 0.30, l * 0.010], 'wood', { in: g, at: [x * l, 0, l * 0.065], bevel: 0 })); [-1, 1].forEach(q => K.rod([0.02 * l, q * 0.14 * l, 0.095 * l], [-0.10 * l, q * 0.52 * l, 0.01 * l], l * 0.008, 'wood', { in: g })); return g; };
})();
