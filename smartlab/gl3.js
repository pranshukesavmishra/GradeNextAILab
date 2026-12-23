/* ============================================================
   GL3 — the real-3D stage of the Grades 6–8 labs (WebGL, three.js).

   render3d.js paints flat polygons back to front on a 2D canvas: no light
   that falls off, no shadow that follows the shape, no glass, no
   reflection. GL3 is what every new and rebuilt lab draws with instead:
   physically based materials under a studio environment, soft shadows,
   real glass and liquid, instanced particles, steam, flame and screens.

   Conventions
   · metres, Z up, the same camera as lab-core (S.cam = L.Camera({...})).
   · RETAINED: build a scene once, then move it every frame —
       const sc = GL3.scene(S, 'rods', K => { …build…; return s => { …update… }; });
       GL3.draw(g, S, sc, { rect, bg });
     The key names everything that changes the geometry; when it changes the
     scene is rebuilt. What only moves or recolours belongs in the update.
   · labels are laid out last, by GL3.labels, so they never sit on each other.
   · nothing here touches window or three until a stage is first drawn, so
     lab files still load in the tests' bare VM.
   See docs/GL3_GUIDE.md.
   ============================================================ */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  let T, R = null, cv = null, env = null, failed = false, LOW = false;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;

  /* ---------------- renderer and studio light ---------------- */
  function init() {
    if (R || failed) return !!R;
    T = window.THREE;
    if (!T) { failed = true; return false; }
    try {
      cv = document.createElement('canvas'); cv.width = cv.height = 16;
      R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
    } catch (e) { failed = true; R = null; return false; }
    R.setPixelRatio(1); R.setClearColor(0, 0); R.localClippingEnabled = true;
    R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = 1.0;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    cv.addEventListener('webglcontextlost', e => e.preventDefault());
    env = studio();
    return true;
  }
  /* a photographer's room: a big soft key overhead-left, a tall strip on the right, a warm floor
     bounce. Metals and glass are only as good as what they have to reflect. */
  function studio() {
    const s = new T.Scene();
    const add = (w, h, pos, look, c, k) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(pos[0], pos[1], pos[2]); m.lookAt(look[0], look[1], look[2]); s.add(m);
    };
    s.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.MeshBasicMaterial({ color: new T.Color('#A9B6C2').multiplyScalar(0.85), side: T.BackSide })));
    add(40, 40, [0, 0, -6], [0, 0, 0], '#B9B4AC', 0.62);
    add(3.2, 9, [3, -11, 1], [0, 0, 0], '#3A4654', 0.5); add(2.4, 9, [-9, -3, 0], [0, 0, 0], '#44505E', 0.5);   // dark strips: what gives a polished edge its line
    add(9, 6, [-6, -5, 9], [0, 0, 0], '#FFF6E8', 7);
    add(2.2, 9, [10, -3, 3], [0, 0, 1], '#DDEBFF', 5);
    add(8, 2.0, [1, 10, 6], [0, 0, 0], '#E8F0FF', 3.2);
    add(1.2, 6, [-10, 5, 3], [0, 0, 0], '#FFE9CC', 3);
    const g = new T.PMREMGenerator(R), t = g.fromScene(s, 0.035).texture; g.dispose();
    return t;
  }

  /* ---------------- procedural textures (cached; shared by every scene) ---------------- */
  const TX = {};
  function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function canvasTex(key, w, h, paint, o) {
    if (TX[key]) return TX[key];
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h, rng(7 + key.length * 31));
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8;
    if (!o || o.srgb !== false) t.colorSpace = T.SRGBColorSpace;
    return (TX[key] = t);
  }
  const speckle = (x, w, h, r, n, cols, a, s) => { for (let i = 0; i < n; i++) { x.fillStyle = cols[Math.floor(r() * cols.length)]; x.globalAlpha = a * (0.4 + r() * 0.6); const k = s * (0.4 + r()); x.fillRect(r() * w, r() * h, k, k); } x.globalAlpha = 1; };
  const TEX = {
    slate: () => canvasTex('slate', 512, 512, (x, w, h, r) => { x.fillStyle = '#34383E'; x.fillRect(0, 0, w, h); speckle(x, w, h, r, 9000, ['#4A5059', '#22262C', '#5B626C', '#2B2F35'], 0.35, 2.2); }),
    grainBump: () => canvasTex('grainBump', 512, 512, (x, w, h, r) => { x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); speckle(x, w, h, r, 16000, ['#9A9A9A', '#666666'], 0.5, 2); }, { srgb: false }),
    wood: () => canvasTex('wood', 1024, 512, (x, w, h, r) => {
      x.fillStyle = '#B98B5A'; x.fillRect(0, 0, w, h);
      for (let i = 0; i < 260; i++) { const y = r() * h, a = 3 + r() * 9, f = 0.002 + r() * 0.006, ph = r() * 6; x.strokeStyle = r() < 0.5 ? 'rgba(92,58,28,.22)' : 'rgba(226,186,134,.20)'; x.lineWidth = 0.6 + r() * 2.4; x.beginPath(); for (let u = 0; u <= w; u += 16) { const v = y + Math.sin(u * f + ph) * a; u ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); }
      for (let i = 0; i < 900; i++) { x.fillStyle = 'rgba(70,42,18,.28)'; x.fillRect(r() * w, r() * h, 8 + r() * 26, 1); } }),
    tiles: () => canvasTex('tiles', 512, 512, (x, w, h, r) => { x.fillStyle = '#B9C2C4'; x.fillRect(0, 0, w, h); const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = 226 + Math.floor(r() * 14); x.fillStyle = `rgb(${v - 6},${v},${v - 1})`; x.fillRect(i * s + 3, j * s + 3, s - 6, s - 6); } }),
    tilesBump: () => canvasTex('tilesBump', 512, 512, (x, w, h) => { x.fillStyle = '#404040'; x.fillRect(0, 0, w, h); const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { x.fillStyle = '#C8C8C8'; x.fillRect(i * s + 5, j * s + 5, s - 10, s - 10); } }, { srgb: false }),
    plaster: () => canvasTex('plaster', 512, 512, (x, w, h, r) => { x.fillStyle = '#D5D8DA'; x.fillRect(0, 0, w, h); speckle(x, w, h, r, 7000, ['#E3E6E8', '#C4C8CB'], 0.35, 3); }),
    brushed: () => canvasTex('brushed', 512, 512, (x, w, h, r) => { x.fillStyle = '#909090'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 110 + Math.floor(r() * 90); x.fillStyle = `rgba(${v},${v},${v},.4)`; x.fillRect(r() * w, r() * h, 40 + r() * 200, 1); } }, { srgb: false }),
    soil: () => canvasTex('soil', 512, 512, (x, w, h, r) => { x.fillStyle = '#4A3526'; x.fillRect(0, 0, w, h); speckle(x, w, h, r, 16000, ['#6B4E37', '#2E2016', '#7E6147', '#3A291C'], 0.7, 5); }),
    stone: () => canvasTex('stone', 512, 512, (x, w, h, r) => { x.fillStyle = '#8C8A84'; x.fillRect(0, 0, w, h); speckle(x, w, h, r, 14000, ['#A9A69E', '#6E6C67', '#BDBAB2', '#55534F'], 0.6, 4); }),
    /* the room behind the bench, out of focus: a window, shelves of bottles, a cupboard. Painted
       sharp, then blurred by hand (Safari has no canvas filter), wrapped round the whole bench */
    room: () => canvasTex('room', 1024, 256, (x, w, h, r) => {
      const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#A9BBC4'); gr.addColorStop(0.60, '#9FB2BC'); gr.addColorStop(0.80, '#8497A2'); gr.addColorStop(1, '#6F818C'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
      const B = ['#3E7FA8', '#C0703A', '#DDE7EA', '#5A9A6E', '#D3AC48', '#9B5264', '#E9EEF0', '#5C72A8'];
      for (let k = 0; k < 4; k++) { const o = k * 256;
        if (k % 2 === 0) { x.fillStyle = '#66767F'; x.fillRect(o + 14, 30, 100, 124); x.fillStyle = '#F2FAFF'; x.fillRect(o + 20, 36, 42, 112); x.fillRect(o + 67, 36, 41, 112); x.fillStyle = '#A5CDAE'; x.fillRect(o + 20, 112, 42, 36); x.fillRect(o + 67, 118, 41, 30); }
        else { x.fillStyle = '#EDF0EE'; x.fillRect(o + 24, 60, 74, 92); x.fillStyle = '#4C8FB6'; x.fillRect(o + 32, 70, 58, 28); x.fillStyle = '#D9835C'; x.fillRect(o + 32, 106, 36, 34); }
        [70, 112, 154].forEach(y => { x.fillStyle = '#7C6650'; x.fillRect(o + 128, y, 116, 6); for (let u = o + 132; u < o + 236;) { const bw = 8 + r() * 11, bh = 14 + r() * 20; x.fillStyle = B[Math.floor(r() * B.length)]; x.fillRect(u, y - bh, bw, bh); x.fillRect(u + bw * 0.3, y - bh - 5, bw * 0.4, 6); u += bw + 3 + r() * 9; } });
        x.fillStyle = '#D5DAD9'; x.fillRect(o, 176, 256, 7); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? '#6C808D' : '#748997'; x.fillRect(o + i * 64 + 2, 186, 60, 60); } }
      const im = x.getImageData(0, 0, w, h), d = im.data, t = new Float32Array(w * h * 3), blur = (rad, hor) => { const n = hor ? w : h, m = hor ? h : w, line = new Float32Array(n); for (let c = 0; c < 3; c++) for (let j = 0; j < m; j++) { const ix = i => (hor ? j * w + i : i * w + j) * 3 + c, gi = i => hor ? (i + n) % n : clamp(i, 0, n - 1); let s = 0; for (let i = -rad; i <= rad; i++) s += t[ix(gi(i))]; for (let i = 0; i < n; i++) { line[i] = s / (2 * rad + 1); s += t[ix(gi(i + rad + 1))] - t[ix(gi(i - rad))]; } for (let i = 0; i < n; i++) t[ix(i)] = line[i]; } };
      for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) t[i * 3 + c] = d[i * 4 + c]; for (let k = 0; k < 3; k++) { blur(4, true); blur(4, false); } for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) d[i * 4 + c] = t[i * 3 + c]; x.putImageData(im, 0, 0);
    }),
    /* skin: blotches of warmer and paler colour, and the fine lines that cross it */
    skin: () => canvasTex('skin', 512, 512, (x, w, h, r) => { x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const u = r() * w, v = r() * h, k = 14 + r() * 46, g = x.createRadialGradient(u, v, 0, u, v, k), c = r() < 0.55 ? '214,120,104' : '255,236,214'; g.addColorStop(0, `rgba(${c},.16)`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.fillRect(u - k, v - k, 2 * k, 2 * k); } speckle(x, w, h, r, 2600, ['#E3A893', '#C98672'], 0.16, 1.6); }),
    skinBump: () => canvasTex('skinBump', 512, 512, (x, w, h, r) => { x.fillStyle = '#8A8A8A'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const u = r() * w, v = r() * h, a = (r() < 0.5 ? 0.6 : -0.6) + (r() - 0.5) * 0.5, l = 5 + r() * 12; x.strokeStyle = r() < 0.6 ? 'rgba(60,60,60,.30)' : 'rgba(190,190,190,.22)'; x.lineWidth = 0.7 + r() * 0.8; x.beginPath(); x.moveTo(u, v); x.lineTo(u + Math.cos(a) * l, v + Math.sin(a) * l); x.stroke(); } }, { srgb: false }),
    laminate: () => canvasTex('laminate', 512, 512, (x, w, h, r) => { x.fillStyle = '#C3C8CA'; x.fillRect(0, 0, w, h); speckle(x, w, h, r, 6000, ['#D3D7D8', '#AEB4B7', '#B9BFC1'], 0.35, 1.8); }),
    puff: () => canvasTex('puff', 64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); })
  };

  /* ---------------- materials ----------------
     mat('brass'), mat('plastic', { color: '#2F6FED' }) … a fresh material every call, so a lab may
     recolour one object without recolouring all of them. */
  /* glass and liquid: see-through face on, bright where the surface grazes the eye or catches a
     lamp — alpha follows the Fresnel term and the highlight instead of being one number */
  function clear(o) {
    const m = new T.MeshPhysicalMaterial(Object.assign({ roughness: 0.04, metalness: 0, transparent: true, depthWrite: false, side: T.DoubleSide, envMapIntensity: 1.25 }, o));
    const rim = { value: o.userData && o.userData.rim != null ? o.userData.rim : 0.5 };      // a uniform: every glass and liquid shares one program, whatever its rim
    m.onBeforeCompile = sh => {
      sh.uniforms.gl3Rim = rim;
      sh.fragmentShader = 'uniform float gl3Rim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
        float gl3F = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);
        float gl3S = max(totalSpecular.r, max(totalSpecular.g, totalSpecular.b));
        diffuseColor.a = clamp(diffuseColor.a + gl3F * gl3Rim + min(gl3S, 1.0) * 0.75, 0.0, 1.0);
        #include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => 'gl3clear';
    return m;
  }
  const MATS = {
    steel: () => ({ color: '#C9CED4', metalness: 1, roughness: 0.28, roughnessMap: TEX.brushed() }),
    chrome: () => ({ color: '#E8ECF0', metalness: 1, roughness: 0.07 }),
    aluminium: () => ({ color: '#D9DDE1', metalness: 1, roughness: 0.42, roughnessMap: TEX.brushed() }),
    iron: () => ({ color: '#7E848C', metalness: 1, roughness: 0.5 }),
    castIron: () => ({ color: '#3A3E44', metalness: 0.75, roughness: 0.62, bumpMap: TEX.grainBump(), bumpScale: 0.6 }),
    copper: () => ({ color: '#E08A5B', metalness: 1, roughness: 0.24 }),
    brass: () => ({ color: '#E2B65A', metalness: 1, roughness: 0.24 }),
    gold: () => ({ color: '#FFCB5C', metalness: 1, roughness: 0.18 }),
    lead: () => ({ color: '#6C727B', metalness: 0.9, roughness: 0.55 }),
    plastic: () => ({ color: '#2B3444', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    gloss: () => ({ color: '#C8323C', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
    rubber: () => ({ color: '#23262B', roughness: 0.88 }),
    matt: () => ({ color: '#C9CED4', roughness: 0.92 }),
    ceramic: () => ({ color: '#F3F1EC', roughness: 0.25, clearcoat: 0.6, clearcoatRoughness: 0.12 }),
    foam: () => ({ color: '#F6F4EF', roughness: 0.95, bumpMap: TEX.grainBump(), bumpScale: 0.5 }),
    paper: () => ({ color: '#F5F2E9', roughness: 0.95, side: T.DoubleSide }),
    wood: () => ({ color: '#FFFFFF', map: TEX.wood(), roughness: 0.6 }),
    slate: () => ({ color: '#FFFFFF', map: TEX.slate(), roughness: 0.48, bumpMap: TEX.grainBump(), bumpScale: 0.25 }),
    laminate: () => ({ color: '#FFFFFF', map: TEX.laminate(), roughness: 0.68 }),
    tiles: () => ({ color: '#FFFFFF', map: TEX.tiles(), bumpMap: TEX.tilesBump(), bumpScale: 1.4, roughness: 0.26 }),
    plaster: () => ({ color: '#FFFFFF', map: TEX.plaster(), roughness: 0.95 }),
    soil: () => ({ color: '#FFFFFF', map: TEX.soil(), roughness: 1, bumpMap: TEX.soil(), bumpScale: 2 }),
    stone: () => ({ color: '#FFFFFF', map: TEX.stone(), roughness: 0.92, bumpMap: TEX.stone(), bumpScale: 1.5 }),
    wax: () => ({ color: '#F2D9A0', roughness: 0.35, clearcoat: 0.5, sheen: 0.4 }),
    skin: () => ({ color: '#D9A184', map: TEX.skin(), bumpMap: TEX.skinBump(), bumpScale: 0.9, roughness: 0.66, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new T.Color('#FF9C86') }),
    tissue: () => ({ color: '#C8564E', roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    leaf: () => ({ color: '#4F9A3C', roughness: 0.5, side: T.DoubleSide, sheen: 0.4, sheenColor: new T.Color('#C4F08A') })
  };
  function mat(name, o) {
    if (name && name.isMaterial) return name;
    if (typeof name === 'string' && name[0] === '#') { o = Object.assign({ color: name }, o); name = 'plastic'; }
    if (name === 'glass') return clear(Object.assign({ color: '#DDEFF2', opacity: 0.07 }, o));
    if (name === 'liquid') return clear(Object.assign({ color: '#8CC4E4', opacity: 0.42, roughness: 0.03, userData: { rim: 0.3 } }, o));
    if (name === 'ice') return clear(Object.assign({ color: '#DDF1FB', opacity: 0.38, roughness: 0.16, userData: { rim: 0.6 } }, o));
    if (name === 'glow') return new T.MeshBasicMaterial(Object.assign({ color: '#FFB25A', toneMapped: false }, o));
    return new T.MeshPhysicalMaterial(Object.assign((MATS[name] || MATS.plastic)(), o));
  }

  /* ---------------- the kit handed to build(K) ---------------- */
  const V = p => new T.Vector3(p[0], p[1], p[2]), Z = () => new T.Vector3(0, 0, 1);
  function Kit(sc) {
    const K = { T, mat, tex: TEX, root: sc.root, sc, clamp, lerp };
    const put = (m, o) => {
      o = o || {};
      m.castShadow = o.cast !== false && !(m.material && m.material.transparent); m.receiveShadow = o.receive !== false;
      if (o.at) m.position.set(o.at[0], o.at[1], o.at[2]);
      if (o.rot) m.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
      if (o.dir) m.quaternion.setFromUnitVectors(Z(), V(o.dir).normalize());
      if (o.order != null) m.renderOrder = o.order; else if (m.material && m.material.transparent) m.renderOrder = 2;
      if (o.temp != null) m.userData.temp = o.temp;            // °C, for the thermal camera
      (o.in || sc.root).add(m); return m;
    };
    K.put = put;
    K.mesh = (geo, m, o) => put(new T.Mesh(geo, mat(m, o && o.m)), o);
    K.group = o => { const g = new T.Group(); if (o && o.at) g.position.set(o.at[0], o.at[1], o.at[2]); if (o && o.rot) g.rotation.set(o.rot[0], o.rot[1], o.rot[2]); ((o && o.in) || sc.root).add(g); return g; };
    /* box: bevelled edges by default — a machined edge catches light, a perfect one never does */
    K.box = (size, m, o) => { o = o || {}; const b = o.bevel == null ? Math.min(size[0], size[1], size[2]) * 0.08 : o.bevel; return K.mesh(b > 0 ? new T.RoundedBoxGeometry(size[0], size[1], size[2], 3, b) : new T.BoxGeometry(size[0], size[1], size[2]), m, o); };
    /* upright cylinder standing on `at`; r2 = top radius; bevel rounds both rims */
    K.cyl = (r, h, m, o) => {
      o = o || {}; const r2 = o.r2 == null ? r : o.r2, b = Math.min(o.bevel == null ? Math.min(r, h) * 0.06 : o.bevel, h / 2), n = o.seg || 48;
      return K.lathe(b > 0 ? [[0, 0], [r - b, 0], [r - b * 0.3, b * 0.3], [r, b], [r2, h - b], [r2 - b * 0.3, h - b * 0.3], [r2 - b, h], [0, h]] : [[0, 0], [r, 0], [r2, h], [0, h]], m, Object.assign({ seg: n, flat: b <= 0 }, o));
    };
    K.sphere = (r, m, o) => K.mesh(new T.SphereGeometry(r, (o && o.seg) || 48, Math.round(((o && o.seg) || 48) / 2)), m, o);
    /* a profile [[radius, z], …] turned about Z: every beaker, flask, knob, bottle and pulley */
    K.lathe = (prof, m, o) => {
      const g = new T.LatheGeometry(prof.map(p => new T.Vector2(Math.max(0, p[0]), p[1])), (o && o.seg) || 64);
      g.rotateX(Math.PI / 2); return K.mesh(g, m, o);
    };
    K.tube = (pts, r, m, o) => { o = o || {}; const c = pts.length === 2 ? new T.LineCurve3(V(pts[0]), V(pts[1])) : new T.CatmullRomCurve3(pts.map(V), !!o.closed, 'catmullrom', o.tension == null ? 0.4 : o.tension); return K.mesh(new T.TubeGeometry(c, o.steps || Math.max(8, pts.length * 14), r, o.seg || 14, !!o.closed), m, o); };
    K.rod = (a, b, r, m, o) => { const d = V(b).sub(V(a)); return K.cyl(r, d.length(), m, Object.assign({ at: a, dir: [d.x, d.y, d.z], seg: 28 }, o)); };
    K.extrude = (pts, depth, m, o) => { o = o || {}; const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1]))); const b = o.bevel || 0; return K.mesh(new T.ExtrudeGeometry(s, { depth, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 20 }), m, o); };
    K.plane = (w, h, m, o) => K.mesh(new T.PlaneGeometry(w, h), m, o);
    /* a vector: set(from, to) every frame; hides itself when it is shorter than nothing */
    K.arrow = (colour, r, o) => {
      const g = K.group(o), mm = new T.MeshPhysicalMaterial({ color: colour, emissive: colour, emissiveIntensity: 0.35, roughness: 0.4 });
      const sh = new T.Mesh(new T.CylinderGeometry(r, r, 1, 20).rotateX(Math.PI / 2).translate(0, 0, 0.5), mm), hd = new T.Mesh(new T.ConeGeometry(r * 2.6, r * 6.5, 28).rotateX(Math.PI / 2), mm);
      sh.castShadow = hd.castShadow = true; g.add(sh, hd);
      g.set = (a, b) => { const d = V(b).sub(V(a)), l = d.length(); g.visible = l > r * 2; if (!g.visible) return; const hl = Math.min(r * 6.5, l * 0.6); g.position.set(a[0], a[1], a[2]); g.quaternion.setFromUnitVectors(Z(), d.normalize()); sh.scale.z = Math.max(1e-6, l - hl); hd.scale.setScalar(hl / (r * 6.5)); hd.position.z = l - hl / 2; };
      return g;
    };
    /* thousands of identical bodies in one draw: atoms, beads, grains, cells */
    K.swarm = (n, geo, m, o) => {
      o = o || {}; const g = typeof geo === 'number' ? new T.SphereGeometry(geo, o.seg || 20, o.seg ? o.seg >> 1 : 12) : geo;
      const im = new T.InstancedMesh(g, mat(m, o.m), n), M = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3(), p = new T.Vector3(), c = new T.Color();
      im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; put(im, o);
      im.at = (i, x, y, z, k, quat) => { p.set(x, y, z); k == null ? s.set(1, 1, 1) : Array.isArray(k) ? s.set(k[0], k[1], k[2]) : s.set(k, k, k); M.compose(p, quat || q.identity(), s); im.setMatrixAt(i, M); };
      im.tint = (i, col) => { im.setColorAt(i, c.set(col)); if (im.instanceColor) im.instanceColor.needsUpdate = true; };
      im.done = k => { if (k != null) im.count = Math.min(n, k); im.instanceMatrix.needsUpdate = true; };
      return im;
    };
    /* a live picture on a surface: an LCD, a chart recorder, a printed label. paint(ctx, w, h) runs
       again only when `key` changes */
    K.screen = (w, h, o) => {
      o = o || {}; const c = document.createElement('canvas'); c.width = o.px || 512; c.height = Math.round(c.width * h / w);
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
      const m = o.lit === false ? new T.MeshPhysicalMaterial({ map: t, roughness: o.rough == null ? 0.7 : o.rough, transparent: !!o.clear, side: o.side || T.FrontSide }) : new T.MeshBasicMaterial({ map: t, toneMapped: false, transparent: !!o.clear, side: o.side || T.FrontSide });
      const s = put(new T.Mesh(new T.PlaneGeometry(w, h), m), Object.assign({ cast: false }, o)); let last; s.userData.lit = o.lit !== false;   // a lit display stays readable in the thermal view
      s.paint = (key, fn) => { if (key === last) return; last = key; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); fn(x, c.width, c.height); t.needsUpdate = true; };
      sc.trash.push(t); return s;
    };
    /* a computed field as a picture: set(i → [r,g,b,a] 0–255) or write .data and call .done() */
    K.field = (nx, ny, w, h, o) => {
      const d = new Uint8Array(nx * ny * 4), t = new T.DataTexture(d, nx, ny); t.magFilter = t.minFilter = T.LinearFilter; t.colorSpace = T.SRGBColorSpace;
      const s = put(new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false })), Object.assign({ cast: false, receive: false }, o));
      s.data = d; s.done = () => { t.needsUpdate = true; }; sc.trash.push(t); return s;
    };
    /* soft sprites: steam, smoke, spray, glows. step(dt) moves them, emit sets how much there is */
    K.puffs = (n, o) => {
      o = Object.assign({ at: [0, 0, 0], spread: 0.02, rise: 0.05, size: 0.03, life: 2.2, color: '#FFFFFF', alpha: 0.35, grow: 2.4, add: false }, o);
      const g = K.group({ in: o.in, at: o.at }), r = rng(o.seed || 11), P = [];
      for (let i = 0; i < n; i++) { const s = new T.Sprite(new T.SpriteMaterial({ map: TEX.puff(), color: o.color, transparent: true, depthWrite: false, opacity: 0, blending: o.add ? T.AdditiveBlending : T.NormalBlending })); s.renderOrder = 5; g.add(s); P.push({ s, k: i / n, a: r() * TAU, d: Math.sqrt(r()), w: r() }); }
      g.emit = 1;
      g.step = t => P.forEach(p => { const u = ((t / o.life + p.k) % 1 + 1) % 1, sw = Math.sin(t * 1.3 + p.a) * 0.25; p.s.position.set((Math.cos(p.a) * p.d + sw * u) * o.spread * (1 + u), (Math.sin(p.a) * p.d + sw * u * 0.6) * o.spread * (1 + u), u * o.rise * (0.7 + p.w * 0.6)); p.s.scale.setScalar(o.size * (0.5 + u * o.grow)); p.s.material.opacity = o.alpha * g.emit * Math.min(1, u * 6) * (1 - u) * (1 - u); });
      return g;
    };
    K.glow = (colour, size, o) => { const s = new T.Sprite(new T.SpriteMaterial({ map: TEX.puff(), color: colour, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: (o && o.alpha) || 0.8 })); s.scale.setScalar(size); return put(s, Object.assign({ cast: false, order: 6 }, o)); };
    K.lamp = (colour, power, o) => { const l = new T.PointLight(colour, power, (o && o.range) || 0, 2); l.position.set(o.at[0], o.at[1], o.at[2]); ((o && o.in) || sc.root).add(l); return l; };
    K.contact = (r, o) => { const s = put(new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: TEX.puff(), color: '#000000', transparent: true, opacity: 0.32, depthWrite: false })), Object.assign({ cast: false, receive: false, order: 1 }, o)); s.position.z += 0.0004; return s; };

    /* ---------- the laboratory ---------- */
    /* a bench with its edge, in a bright room that is out of focus all the way round, so the student
       may turn the bench to any side. top: 'laminate' (pale, shadows read well — the default),
       'slate' (dark, for flames, glows and light beams), 'wood'. room: 0 = lights off … 1 */
    K.lab = o => {
      o = Object.assign({ w: 1.5, d: 0.8, top: 'laminate', room: 1, tint: '#FFFFFF', at: [0, 0, 0] }, o);
      const g = K.group({ at: o.at });
      const uv = (m, u, v) => { ['map', 'bumpMap', 'roughnessMap'].forEach(k => { if (m.material[k]) { m.material[k] = m.material[k].clone(); m.material[k].repeat.set(u, v); m.material[k].needsUpdate = true; sc.trash.push(m.material[k]); } }); return m; };
      uv(K.box([o.w, o.d, 0.035], o.top, { in: g, at: [0, 0, -0.0175], bevel: 0.005, cast: false }), 3, 2);
      K.box([o.w * 0.96, o.d * 0.92, 1.3], 'plastic', { in: g, at: [0, 0, -0.69], m: { color: o.cabinet || '#51616E', roughness: 0.7 }, bevel: 0.004, cast: false });
      const wl = new T.Mesh(new T.CylinderGeometry(3.4, 3.4, 3.0, 72, 1, true).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ map: TEX.room(), side: T.BackSide, color: new T.Color(o.tint).multiplyScalar(0.05 + 0.95 * o.room), toneMapped: false }));
      wl.position.set(0, 0, 0.12); wl.rotation.z = o.turn == null ? 0.35 : o.turn; g.add(wl); g.wall = wl;
      const fl = new T.Mesh(new T.CircleGeometry(3.4, 48), new T.MeshBasicMaterial({ color: new T.Color('#6F818C').multiplyScalar(0.05 + 0.95 * o.room), toneMapped: false })); fl.position.z = -1.36; g.add(fl);
      return g;
    };

    /* ---------- places that are not a bench ----------
       Units are the lab's own: a landscape may be drawn at 1 unit = 1 km, a cell at 1 unit = 1 µm.
       Keep the drawn size between about 0.1 and 5 units so light and shadow behave, and say the
       scale on the stage. Pass { env, key, light, radius } to GL3.scene to suit. */
    const dome = (r, vs, fs, u) => { const m = new T.Mesh(new T.SphereGeometry(r, 48, 32), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); ' + vs + '}', fragmentShader: 'varying vec3 vD; ' + fs })); m.renderOrder = -10; m.frustumCulled = false; sc.root.add(m); return m; };
    /* a real sky: .sun(elevation in degrees, azimuth in degrees) turns noon blue into sunset into night, and aims the scene's sunlight */
    K.sky = o => {
      o = Object.assign({ r: 40, elevation: 45, azimuth: 200, haze: 0.35, clouds: 0 }, o); const u = { s: { value: new T.Vector3(0, 0, 1) }, hz: { value: o.haze }, cl: { value: o.clouds }, t: { value: 0 } };
      const m = dome(o.r, '', `uniform vec3 s; uniform float hz, cl, t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); } float fb(vec2 p){ return n(p) * 0.5 + n(p * 2.1) * 0.25 + n(p * 4.3) * 0.125 + n(p * 8.7) * 0.0625; }
        void main(){ vec3 d = normalize(vD); float e = s.z, day = smoothstep(-0.12, 0.25, e), up = clamp(d.z, 0.0, 1.0), a = max(dot(d, s), 0.0), low = pow(1.0 - up, 3.0);
          vec3 c = mix(vec3(0.010, 0.014, 0.035), mix(vec3(0.10, 0.28, 0.62), vec3(0.52, 0.70, 0.86), low * (0.75 + hz * 0.4)), day);
          float dusk = smoothstep(0.35, 0.02, abs(e - 0.02)) ; c = mix(c, vec3(0.95, 0.42, 0.16), dusk * low * (0.30 + 0.70 * pow(a, 3.0))); c += day * (vec3(1.0, 0.92, 0.75) * (pow(a, 900.0) * 6.0 + pow(a, 24.0) * 0.16));
          if (cl > 0.0 && d.z > 0.02) { float q = smoothstep(1.0 - cl * 0.85, 1.25 - cl * 0.55, fb(d.xy / (d.z + 0.12) * 1.6 + t) * 1.35 + 0.12); c = mix(c, mix(vec3(0.05), vec3(0.93, 0.94, 0.96), day), q * smoothstep(0.02, 0.18, d.z)); }
          vec3 sg = floor(d * 80.0), sf = fract(d * 80.0) - 0.5; float st = step(0.985, h(sg.xy + sg.z * 17.0)) * smoothstep(0.30, 0.0, length(sf)); c += st * (1.0 - smoothstep(-0.2, 0.0, e)) * smoothstep(0.0, 0.15, d.z) * (0.6 + 0.8 * h(sg.yz + 3.0)) * vec3(0.92, 0.95, 1.0); gl_FragColor = vec4(c, 1.0); }`, u);
      m.sun = (el, az) => { const a = el * Math.PI / 180, b = (az == null ? o.azimuth : az) * Math.PI / 180; u.s.value.set(Math.cos(a) * Math.sin(b), Math.cos(a) * Math.cos(b), Math.sin(a)); m.dir = u.s.value; const r = sc.sun._r || 1, q = clamp((el + 6) / 26, 0, 1); sc.sun.position.copy(sc.sun.target.position).addScaledVector(u.s.value, r * 4); sc.sun.intensity = 3.0 * clamp((el + 1) / 12, 0, 1); sc.sun.color.set('#FF9A52').lerp(new T.Color('#FFF4E4'), q); sc.scene.environmentIntensity = 0.10 + 0.55 * q; return m; };
      m.clouds = (c, t) => { u.cl.value = c; if (t != null) u.t.value = t; return m; }; sc.late.push(() => m.sun(o.elevation, o.azimuth)); return m;
    };
    /* space: stars and a faint band; light the scene with one hard key (env about 0.03) */
    K.space = o => dome((o && o.r) || 60, '', 'float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); } void main(){ vec3 d = normalize(vD); vec3 g = floor(d * 90.0); float k = h(g); vec3 f = fract(d * 90.0) - 0.5; float s = step(0.985, k) * smoothstep(0.30, 0.0, length(f)) * (0.5 + 0.9 * h(g + 7.0)); float b = exp(-pow(dot(d, normalize(vec3(0.3, 0.5, 0.8))) * 3.2, 2.0)); vec3 c = vec3(0.004, 0.006, 0.014) + b * vec3(0.018, 0.017, 0.026) + s * mix(vec3(1.0, 0.86, 0.72), vec3(0.75, 0.86, 1.0), h(g + 3.0)); gl_FragColor = vec4(c, 1.0); }', {});
    /* inside a body or under a microscope: soft light through fluid, falling off to the edges */
    K.fluid = (inner, outer, o) => dome((o && o.r) || 30, '', 'uniform vec3 a, b; void main(){ vec3 d = normalize(vD); float k = 0.5 + 0.5 * sin(d.x * 3.0 + 1.3) * sin(d.y * 2.3 + 0.4) * cos(d.z * 2.1); gl_FragColor = vec4(mix(b, a, 0.25 + 0.55 * k), 1.0); }', { a: { value: new T.Color(inner || '#2A5A78').convertLinearToSRGB() }, b: { value: new T.Color(outer || '#0A1C2C').convertLinearToSRGB() } });
    /* land: height(u, v) and colour(u, v, z, slope) → '#hex' over a w × d patch, u and v in 0…1; skirt closes the sides so it stands as a block of ground. .set(height, colour) reshapes it */
    K.terrain = (w, d, nx, ny, height, colour, o) => {
      o = o || {}; const g = new T.PlaneGeometry(w, d, nx, ny), P = g.attributes.position, C = new T.BufferAttribute(new Float32Array(P.count * 3), 3), c = new T.Color(); g.setAttribute('color', C);
      const m = K.mesh(g, 'matt', Object.assign({ m: { color: '#FFFFFF', vertexColors: true, roughness: 0.95 } }, o)); let sk = null;
      m.set = (hf, cf) => {
        for (let i = 0; i < P.count; i++) P.setZ(i, hf(P.getX(i) / w + 0.5, P.getY(i) / d + 0.5)); P.needsUpdate = true; g.computeVertexNormals(); const N = g.attributes.normal;
        for (let i = 0; i < P.count; i++) { c.set(cf ? cf(P.getX(i) / w + 0.5, P.getY(i) / d + 0.5, P.getZ(i), 1 - N.getZ(i)) : '#7C8F5A'); C.setXYZ(i, c.r, c.g, c.b); } C.needsUpdate = true; g.computeBoundingSphere();
        if (o.skirt != null) { const z0 = o.skirt, ring = []; for (let i = 0; i <= nx; i++) ring.push(i); for (let j = 1; j <= ny; j++) ring.push(j * (nx + 1) + nx); for (let i = nx - 1; i >= 0; i--) ring.push(ny * (nx + 1) + i); for (let j = ny - 1; j >= 0; j--) ring.push(j * (nx + 1)); const v = []; for (let i = 0; i < ring.length - 1; i++) { const a = ring[i], b = ring[i + 1], A = [P.getX(a), P.getY(a), P.getZ(a)], B = [P.getX(b), P.getY(b), P.getZ(b)]; v.push(...A, A[0], A[1], z0, ...B, ...B, A[0], A[1], z0, B[0], B[1], z0); } if (!sk) sk = K.mesh(new T.BufferGeometry(), 'soil', { in: m, m: Object.assign({ map: null, bumpMap: null, color: '#6B5340', side: T.DoubleSide }, o.side) }); sk.geometry.setAttribute('position', new T.Float32BufferAttribute(v, 3)); sk.geometry.computeVertexNormals(); }
        return m;
      };
      return m.set(height, colour);
    };
    /* water with moving ripples: .step(t) */
    K.water = (w, d, o) => { o = o || {}; const g = new T.PlaneGeometry(w, d, 80, 80), P = g.attributes.position, m = K.mesh(g, 'liquid', Object.assign({ order: 3, m: Object.assign({ opacity: 0.72, color: '#2F7FA6', roughness: 0.08, userData: { rim: 0.35 } }, o.m) }, o, { m: Object.assign({ opacity: 0.72, color: '#2F7FA6', roughness: 0.08, userData: { rim: 0.35 } }, o.m) })), a = o.ripple == null ? w * 0.0025 : o.ripple, k = TAU / (w * 0.13); m.step = t => { for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, a * (Math.sin(x * k + t * 1.7) + 0.6 * Math.sin(y * k * 1.4 - t * 1.3 + x * k * 0.5))); } P.needsUpdate = true; g.computeVertexNormals(); }; m.step(0); return m; };
    /* a planet, moon or star: paint(ctx, w, h) draws its map (longitude across, latitude down); atmosphere is a colour or null. Its axis is +Z; put it in a tilted group */
    K.planet = (r, key, paint, o) => {
      o = o || {}; const g = K.group(o), t = canvasTex('planet:' + key, o.px || 1024, (o.px || 1024) / 2, paint), geo = new T.SphereGeometry(r, 96, 64).rotateX(Math.PI / 2);
      g.ball = K.mesh(geo, o.star ? new T.MeshBasicMaterial({ map: t, toneMapped: false }) : 'matt', { in: g, m: o.star ? undefined : Object.assign({ map: t, color: '#FFFFFF', roughness: 0.9, envMapIntensity: 0.4 }, o.m) });
      if (o.atmosphere) { const a = new T.Mesh(new T.SphereGeometry(r * (1 + (o.air || 0.035)), 64, 48), new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new T.Color(o.atmosphere) }, l: { value: sc.sun.position } }, vertexShader: 'varying vec3 vN, vP, vW; void main(){ vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * p; }', fragmentShader: 'uniform vec3 c, l; varying vec3 vN, vP, vW; void main(){ float f = pow(clamp(dot(normalize(vN), normalize(vP)), 0.0, 1.0), 1.6) * 2.2; gl_FragColor = vec4(c * f * (0.12 + 0.88 * smoothstep(-0.25, 0.5, dot(normalize(vW), normalize(l)))), 1.0); }' })); a.renderOrder = 4; g.add(a); }
      if (o.star) K.glow(o.star, r * 5, { in: g, alpha: 0.75 }); return g;
    };
    /* a soft living shape: a sphere whose radius is r·f(direction x, y, z). .set(f) reshapes it every frame */
    K.blob = (r, f, m, o) => { const g = new T.SphereGeometry(1, (o && o.seg) || 72, Math.round(((o && o.seg) || 72) * 0.66)), P = g.attributes.position, D = P.array.slice(), b = K.mesh(g, m, o); b.set = fn => { for (let i = 0; i < P.count; i++) { const x = D[i * 3], y = D[i * 3 + 1], z = D[i * 3 + 2], q = r * fn(x, y, z); P.setXYZ(i, x * q, y * q, z * q); } P.needsUpdate = true; g.computeVertexNormals(); return b; }; return b.set(f || (() => 1)); };
    /* a cutaway: everything in obj on the positive side of the plane n·x = d is removed, so the student sees inside. .at(d) slides the cut */
    K.cut = (obj, n, d) => { const pl = new T.Plane(V(n).normalize().negate(), d); obj.traverse(x => { if (x.material) { x.material.clippingPlanes = [pl]; x.material.clipShadows = true; x.material.side = T.DoubleSide; } }); return { plane: pl, at: v => { pl.constant = v; } }; };
    /* a beam of light or a ray with a real width: .set(from, to), .power(0…1) */
    K.beam = (colour, r, o) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, 1, 20, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: colour, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: T.DoubleSide, blending: o && o.add ? T.AdditiveBlending : T.NormalBlending })); m.renderOrder = 6; ((o && o.in) || sc.root).add(m); m.set = (a, b) => { const q = V(b).sub(V(a)), l = q.length(); m.visible = l > 1e-6; if (!m.visible) return m; m.position.set(a[0], a[1], a[2]); m.quaternion.setFromUnitVectors(Z(), q.normalize()); m.scale.z = l; return m; }; m.power = p => { m.material.opacity = 0.75 * clamp(p, 0, 1); return m; }; return m; };
    /* a line through many points, redrawn every frame: orbits, field lines, tracks. .set([[x,y,z], …]) */
    K.track = (n, colour, o) => { const g = new T.BufferGeometry(), a = new T.BufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('position', a); const l = new T.Line(g, new T.LineBasicMaterial({ color: colour, transparent: true, opacity: (o && o.alpha) || 0.85, toneMapped: false })); l.frustumCulled = false; l.renderOrder = 5; ((o && o.in) || sc.root).add(l); l.set = P => { const k = Math.min(n, P.length); for (let i = 0; i < k; i++) a.setXYZ(i, P[i][0], P[i][1], P[i][2]); g.setDrawRange(0, k); a.needsUpdate = true; return l; }; return l; };

    /* ---------- glassware: r and h are the real dimensions in metres ---------- */
    const gradTex = (key, h, max, step, unit) => { const c = document.createElement('canvas'); c.width = 256; c.height = 512; const x = c.getContext('2d'); x.strokeStyle = x.fillStyle = 'rgba(255,255,255,.92)'; x.font = '600 26px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; for (let v = step; v <= max + 1e-9; v += step) { const y = 512 - v / h * 512, big = Math.round(v / step) % 5 === 0; if (y < 16) break; x.lineWidth = big ? 4 : 2.4; x.beginPath(); x.moveTo(40, y); x.lineTo(big ? 110 : 78, y); x.stroke(); if (big) x.fillText(String(Math.round(v)) + (v + 5 * step > max ? ' ' + unit : ''), 122, y); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; sc.trash.push(t); return t; };
    /* vessel(profile of the INSIDE wall) → group with .fill(height, colour): liquid follows the wall and has a meniscus */
    K.vessel = (inner, o) => {
      o = o || {}; const g = K.group(o), t = o.t || 0.0012, top = inner[inner.length - 1];
      const outer = inner.map(p => [p[0] + (p[0] > 0 ? t : 0), p[1] - (p[1] <= inner[0][1] + 1e-9 ? t : 0)]);
      const lip = o.lip === false ? [] : [[top[0] + t * 2.4, top[1] + t * 0.4], [top[0] + t * 1.6, top[1] + t * 1.2], [top[0], top[1] + t * 0.6]];
      K.lathe(outer.concat(lip, inner.slice().reverse()), o.mat || 'glass', { in: g, order: 4, m: o.m });
      const liq = K.lathe([[0, 0], [0.001, 0.001], [0, 0.001]], 'liquid', { in: g, order: 3, m: Object.assign({ side: T.FrontSide }, o.liquid) }); liq.visible = false;
      const rAt = z => { for (let i = 1; i < inner.length; i++) if (z <= inner[i][1]) { const a = inner[i - 1], b = inner[i], f = b[1] > a[1] ? (z - a[1]) / (b[1] - a[1]) : 1; return lerp(a[0], b[0], f); } return top[0]; };
      let lz = -1;
      g.inner = inner; g.rAt = rAt; g.liquid = liq;
      g.fill = (z, colour, alpha) => {
        if (colour) liq.material.color.set(colour); if (alpha != null) liq.material.opacity = alpha;
        z = Math.min(z, top[1]); liq.visible = z > inner[0][1] + 1e-5; if (!liq.visible || Math.abs(z - lz) < 5e-5) return g; lz = z;
        const e = 0.0002, prof = [[0, inner[0][1] + e]]; inner.forEach(p => { if (p[1] < z && p[0] > 0) prof.push([p[0] - e, p[1] + e]); });
        const r = rAt(z) - e, men = Math.min(0.0016, r * 0.18); prof.push([r, z - men * 0.2], [r, z + men], [r - men * 0.7, z + men * 0.25], [r - men * 2, z], [0, z]);
        const ng = new T.LatheGeometry(prof.map(p => new T.Vector2(Math.max(0, p[0]), p[1])), 56); ng.rotateX(Math.PI / 2); liq.geometry.dispose(); liq.geometry = ng; return g;
      };
      return g;
    };
    const wrapScale = (g, r, h, max, step, unit) => { const geo = new T.CylinderGeometry(r, r, h, 24, 1, true, 0, 1.15); geo.rotateX(Math.PI / 2); const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: gradTex('', max * 1.0001 / 1, max, step, unit), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 })); m.position.z = h / 2; m.rotation.z = -Math.PI / 2 - 0.55; m.renderOrder = 5; g.add(m); return m; };
    K.beaker = (r, h, o) => { o = o || {}; const g = K.vessel([[0, 0.002], [r * 0.9, 0.002], [r * 0.985, r * 0.06 + 0.002], [r, r * 0.16 + 0.002], [r, h * 0.94], [r * 1.05, h]], o); if (o.scale !== false) { const top = h * 0.88, ml = Math.PI * r * r * top * 1e6; const step = [1, 2, 5, 10, 20, 50, 100, 200].find(s => ml / s <= 26) || 500; wrapScale(g, r + 0.0016, top, ml, step, 'mL'); } return g; };
    K.cylinderGrad = (r, h, o) => { o = o || {}; const g = K.vessel([[0, 0.012], [r * 0.9, 0.012], [r, 0.012 + r * 0.2], [r, h * 0.97], [r * 1.12, h]], o); K.lathe([[0, 0], [r * 2.1, 0], [r * 2.1, 0.003], [r * 1.25, 0.010], [r * 1.05, 0.013], [0, 0.013]], 'plastic', { in: g, m: { color: o.foot || '#2E6FC4' }, seg: 6 }); const top = h * 0.9, ml = Math.PI * r * r * top * 1e6, step = [0.5, 1, 2, 5, 10, 20].find(s => ml / s <= 60) || 50; wrapScale(g, r + 0.0015, top, ml, step, 'mL').position.z += 0.012; return g; };
    K.conical = (r, h, o) => { const n = r * 0.34; return K.vessel([[0, 0.002], [r * 0.92, 0.002], [r, r * 0.1], [r * 0.99, r * 0.18], [n * 1.08, h * 0.72], [n, h * 0.78], [n, h * 0.96], [n * 1.15, h]], o); };
    K.roundFlask = (r, neck, o) => { const p = [[0, 0]]; for (let i = 1; i <= 22; i++) { const a = -Math.PI / 2 + i / 22 * (Math.PI - 0.36); p.push([Math.cos(a) * r, r + Math.sin(a) * r]); } const e = p[p.length - 1]; p.push([e[0] * 0.95, e[1] + r * 0.15], [e[0] * 0.95, e[1] + neck], [e[0] * 1.12, e[1] + neck + 0.002]); return K.vessel(p, o); };
    K.testTube = (r, h, o) => { const p = [[0, 0]]; for (let i = 1; i <= 10; i++) { const a = -Math.PI / 2 + i / 10 * Math.PI / 2; p.push([Math.cos(a) * r, r + Math.sin(a) * r]); } p.push([r, h * 0.98], [r * 1.12, h]); return K.vessel(p, Object.assign({ t: 0.0008 }, o)); };
    K.jar = (r, h, o) => K.vessel([[0, 0.003], [r * 0.93, 0.003], [r, r * 0.12], [r, h]], Object.assign({ t: 0.002 }, o));
    /* a rectangular tank: five panes and a silicone seam; .fill(z) raises the water */
    K.tank = (w, d, h, o) => {
      o = o || {}; const g = K.group(o), t = o.t || 0.003, pane = (s, at) => K.box(s, 'glass', { in: g, at, bevel: 0, order: 4, m: { side: T.FrontSide, opacity: 0.09 } });
      pane([w, t, h], [0, -d / 2, h / 2]); pane([w, t, h], [0, d / 2, h / 2]); pane([t, d, h], [-w / 2, 0, h / 2]); pane([t, d, h], [w / 2, 0, h / 2]); K.box([w + t, d + t, t], 'plastic', { in: g, at: [0, 0, t / 2], m: { color: o.base || '#8FA3AE' }, bevel: 0.001 });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box([t * 1.3, t * 1.3, h], 'glass', { in: g, at: [a * w / 2, b * d / 2, h / 2], bevel: 0, order: 4, m: { opacity: 0.34, color: '#BFE0DE', side: T.FrontSide } }));
      const lq = K.box([1, 1, 1], 'liquid', { in: g, bevel: 0, order: 3, m: Object.assign({ side: T.FrontSide, opacity: 0.26, color: '#6FBFE6' }, o.liquid) }); g.liquid = lq;
      // the surface: a bright sheet with the meniscus line along the glass, which is what says "water"
      const sf = K.plane(w - t * 1.2, d - t * 1.2, 'liquid', { in: g, order: 5, m: { opacity: 0.34, color: '#BDE7F8', side: T.DoubleSide, userData: { rim: 0.15 } } }), ml = K.tube([[-w / 2 + t, -d / 2 + t, 0], [w / 2 - t, -d / 2 + t, 0], [w / 2 - t, d / 2 - t, 0], [-w / 2 + t, d / 2 - t, 0]], 0.0009, 'liquid', { in: g, closed: true, tension: 0.01, steps: 200, seg: 6, order: 5, m: { opacity: 0.65, color: '#F2FBFF' } });
      g.fill = (z, colour, a) => { if (colour) lq.material.color.set(colour); if (a != null) lq.material.opacity = a; const q = z - t; sf.visible = ml.visible = q > 1e-4; sf.position.z = z + 0.0003; ml.position.z = z; lq.visible = q > 1e-4; lq.scale.set(w - t * 1.2, d - t * 1.2, Math.max(1e-4, q)); lq.position.set(0, 0, t + q / 2); return g; };
      return g;
    };

    /* ---------- instruments ---------- */
    /* labels never cover what is kept: K.keep(object, width, depth, height) about its own centre */
    K.keep = (obj, w, d, h) => { sc.keep.push([obj, w / 2, d / 2, h / 2]); return obj; };
    /* a bench meter: body, bezel, lit display. .show(value, unit, colour) */
    K.meter = (title, o) => {
      o = Object.assign({ w: 0.10, h: 0.062, tilt: 0.38, body: '#E9E6DE' }, o); const g = K.group(o), { w, h } = o, d = h * 0.62;
      const b = K.group({ in: g, at: [0, 0, h * 0.5 + 0.004] }); b.rotation.x = -o.tilt;
      // on a phone the name gets a taller plate (two lines if it is long), the number fills the display, and the small second line stays off
      const nar = window.innerWidth < 640, tall = nar && title.trim() !== '', dh = tall ? 0.46 : 0.56, dz = tall ? 0.17 : 0.08, th = tall ? 0.34 : 0.22, tz = tall ? -0.305 : -0.372;
      K.box([w, d * 0.55, h], 'plastic', { in: b, m: { color: o.body, roughness: 0.5 }, bevel: h * 0.09 }); K.box([w * 0.9, 0.003, h * (dh + 0.10)], 'plastic', { in: b, at: [0, -d * 0.275, h * dz], m: { color: '#171B22', roughness: 0.25 }, bevel: 0.0012 });
      const s = K.screen(w * 0.82, h * dh, { in: b, at: [0, -d * 0.275 - 0.0019, h * dz], rot: [Math.PI / 2, 0, 0], px: 512 });
      const st = K.screen(w * 0.92, h * th, { in: b, at: [0, -d * 0.275 - 0.0004, h * tz], rot: [Math.PI / 2, 0, 0], px: 640, lit: false, clear: true }); st.paint(title, (x, W, H) => {
        x.fillStyle = '#2B3440'; x.textAlign = 'center'; x.textBaseline = 'middle'; const font = z => { x.font = '700 ' + z + 'px "IBM Plex Sans",sans-serif'; }, wide = t => x.measureText(t).width, ws = title.split(' '); let L = [title], z = H * (tall ? 0.62 : 0.84); font(z);
        if (tall && ws.length > 1 && wide(title) > W * 1.15) { let best = 1e9; for (let i = 1; i < ws.length; i++) { const p = [ws.slice(0, i).join(' '), ws.slice(i).join(' ')], m = Math.max(wide(p[0]), wide(p[1])); if (m < best) { best = m; L = p; } } z = H * 0.50; font(z); }
        while (Math.max(...L.map(wide)) > W * 0.98 && z > 8) { z *= 0.96; font(z); } L.forEach((t, i) => x.fillText(t, W / 2, H * (L.length > 1 ? 0.46 : 0.53) + (i - (L.length - 1) / 2) * z * 0.94)); });
      K.contact(w * 0.62, { in: g }); K.keep(b, w, d * 0.6, h);
      g.show = (v, u, col, sub) => { if (nar) sub = ''; return s.paint(v + '|' + u + '|' + col + '|' + sub, (x, W, H) => { const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#07110F'); gr.addColorStop(1, '#0C1A17'); x.fillStyle = gr; x.fillRect(0, 0, W, H); x.fillStyle = col || '#7CF0B0'; x.shadowColor = col || '#7CF0B0'; x.shadowBlur = 14; x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.font = '600 ' + H * (tall ? 0.78 : nar ? 0.68 : 0.58) + 'px "IBM Plex Mono",monospace'; x.fillText(v, W * 0.80, H * (sub ? 0.62 : tall ? 0.78 : nar ? 0.74 : 0.70), W * 0.74); x.font = '500 ' + H * (nar ? 0.32 : 0.24) + 'px "IBM Plex Mono",monospace'; x.textAlign = 'left'; x.fillText(u || '', W * 0.825, H * (sub ? 0.62 : tall ? 0.78 : nar ? 0.74 : 0.70), W * 0.16); if (sub) { x.globalAlpha = 0.75; x.font = '500 ' + H * 0.17 + 'px "IBM Plex Mono",monospace'; x.fillText(sub, W * 0.06, H * 0.9, W * 0.88); } }); };
      return g;
    };
    /* liquid-in-glass thermometer, bulb at `at`; .read(T, lo, hi) */
    K.thermometer = (len, o) => { o = o || {}; const g = K.group(o); if (o.dir) g.quaternion.setFromUnitVectors(Z(), V(o.dir).normalize()); const r = o.r || 0.0032; K.lathe([[0, 0], [r * 0.7, 0.0008], [r, r], [r, len - r], [r * 0.6, len], [0, len]], 'glass', { in: g, order: 4, m: { opacity: 0.16 } }); K.sphere(r * 0.78, 'gloss', { in: g, at: [0, 0, r], m: { color: '#D2202C' } }); const c = K.cyl(r * 0.3, 1, 'gloss', { in: g, at: [0, 0, r], bevel: 0, m: { color: '#D2202C' } }); K.plane(r * 0.9, len * 0.82, 'paper', { in: g, at: [0, r * 0.35, len * 0.54], rot: [Math.PI / 2, 0, 0], m: { color: '#FFFFFF' }, cast: false }); g.read = (t, lo, hi) => { c.scale.z = len * (0.13 + 0.78 * clamp((t - lo) / (hi - lo), 0, 1)); }; g.read(20, 0, 100); return g; };
    K.probe = (tip, dir, len, o) => { const u = V(dir).normalize(), at = k => [tip[0] + u.x * k, tip[1] + u.y * k, tip[2] + u.z * k]; K.rod(tip, at(len * 0.72), 0.0014, 'chrome', o); K.rod(at(len * 0.72), at(len), 0.0042, 'plastic', Object.assign({ m: { color: (o && o.handle) || '#20262F' } }, o)); return at(len); };
    K.cable = (pts, colour, o) => K.tube(pts, (o && o.r) || 0.0018, 'rubber', Object.assign({ m: { color: colour || '#1C2026', roughness: 0.6 } }, o));
    K.ruler = (len, o) => { o = o || {}; const w = 0.028, g = K.group(o); K.box([len, w, 0.003], 'wood', { in: g, at: [len / 2, 0, 0.0015], bevel: 0.0006 }); const s = K.screen(len, w, { in: g, at: [len / 2, 0, 0.0032], px: Math.min(4096, Math.round(len * 100 * 60)), lit: false, clear: true }); s.paint('r', (x, W, H) => { const cm = W / (len * 100); x.fillStyle = '#23180C'; x.textAlign = 'center'; x.textBaseline = 'top'; x.font = '600 ' + H * 0.3 + 'px "IBM Plex Sans",sans-serif'; const ev = o.every || (len > 0.35 ? 5 : 1); if (ev > 1) x.font = '700 ' + H * 0.44 + 'px "IBM Plex Sans",sans-serif'; for (let i = 0; i <= len * 1000 + 1e-6; i += ev > 1 ? 5 : 1) { const u = i / 10 * cm, L = i % (ev * 10) === 0 ? 0.42 : i % 10 === 0 ? 0.32 : i % 5 === 0 ? (ev > 1 ? 0.18 : 0.3) : 0.18; x.fillRect(u - (i % 10 ? 0.6 : 1.1), 0, i % 10 ? 1.2 : 2.2, H * L); if (i % (ev * 10) === 0 && i > 0 && i < len * 1000 - 5) x.fillText(String(i / 10), u, H * 0.48); } }); return g; };
    K.stand = (h, o) => { const g = K.group(o); K.box([0.10, 0.15, 0.012], 'castIron', { in: g, at: [0, 0.03, 0.006], bevel: 0.003 }); K.cyl(0.005, h, 'chrome', { in: g, at: [0, 0.08, 0.01] }); g.clamp = (z, reach) => { K.box([0.02, 0.024, 0.022], 'castIron', { in: g, at: [0, 0.08, z], bevel: 0.003 }); K.rod([0, 0.08, z], [0, 0.08 - reach, z], 0.004, 'chrome', { in: g }); return g; }; return g; };
    /* Bunsen burner; .flame(power 0–1, air 0–1): blue cone when the collar is open, yellow when shut */
    K.burner = o => {
      const g = K.group(o); K.lathe([[0, 0], [0.036, 0], [0.036, 0.005], [0.014, 0.014], [0.010, 0.024], [0, 0.024]], 'castIron', { in: g }); K.cyl(0.0065, 0.10, 'brass', { in: g, at: [0, 0, 0.022] }); K.cyl(0.0095, 0.018, 'chrome', { in: g, at: [0, 0, 0.034] });
      const fl = (r, h, c, a, ord) => { const m = K.lathe([[0, 0], [r * 0.8, h * 0.04], [r, h * 0.2], [r * 0.72, h * 0.5], [r * 0.3, h * 0.82], [0, h]], new T.MeshBasicMaterial({ color: c, transparent: true, opacity: a, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false }), { in: g, at: [0, 0, 0.122], cast: false, order: ord }); return m; };
      const out = fl(0.011, 0.085, '#3E6BFF', 0.35, 6), inn = fl(0.0062, 0.036, '#8FE4FF', 0.7, 7), yel = fl(0.013, 0.11, '#FFB13B', 0.6, 6), l = K.lamp('#7FA8FF', 0, { in: g, at: [0, 0, 0.17] });
      g.flame = (p, air, t) => { const w = 1 + 0.05 * Math.sin(t * 31) + 0.04 * Math.sin(t * 47 + 1); [out, inn, yel].forEach(m => { m.visible = p > 0.01; m.scale.set(0.6 + 0.4 * p, 0.6 + 0.4 * p, (0.35 + 0.65 * p) * w); }); out.material.opacity = 0.4 * air; inn.material.opacity = 0.75 * air; yel.material.opacity = 0.65 * (1 - air); l.intensity = p * 0.05; l.color.set(air > 0.5 ? '#7FA8FF' : '#FFB65C'); }; g.flame(0, 1, 0); return g;
    };
    K.hotplate = o => { const g = K.group(o); K.box([0.19, 0.22, 0.05], 'plastic', { in: g, at: [0, -0.01, 0.029], m: { color: '#E4E2DB', roughness: 0.45 }, bevel: 0.007 }); const p = K.box([0.17, 0.17, 0.007], 'ceramic', { in: g, at: [0, 0.01, 0.0575], bevel: 0.002, m: { emissive: '#FF3B0A', emissiveIntensity: 0 } }); K.cyl(0.011, 0.012, 'plastic', { in: g, at: [-0.055, -0.12, 0.028], dir: [0, -1, 0] }); const s = K.screen(0.06, 0.018, { in: g, at: [0.035, -0.1205, 0.03], rot: [Math.PI / 2, 0, 0], px: 256 }); g.plate = p; g.top = 0.061; g.heat = t => { p.material.emissiveIntensity = clamp((t - 420) / 300, 0, 1) * 2; s.paint(t.toFixed(0), (x, W, H) => { x.fillStyle = '#0B0F0E'; x.fillRect(0, 0, W, H); x.fillStyle = '#FFB27A'; x.font = '600 ' + H * 0.75 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(t.toFixed(0) + ' °C', W * 0.94, H * 0.55); }); }; g.heat(20); return g; };
    K.balance = o => { const g = K.group(o); K.box([0.19, 0.24, 0.042], 'plastic', { in: g, at: [0, -0.02, 0.025], m: { color: '#ECEAE4' }, bevel: 0.009 }); K.cyl(0.066, 0.005, 'steel', { in: g, at: [0, 0.02, 0.053] }); K.cyl(0.012, 0.009, 'plastic', { in: g, at: [0, 0.02, 0.045] }); const s = K.screen(0.10, 0.026, { in: g, at: [0, -0.108, 0.0465], px: 512 }); g.top = 0.058; g.show = (v, u) => s.paint(v + u, (x, W, H) => { x.fillStyle = '#C9D6BE'; x.fillRect(0, 0, W, H); x.fillStyle = '#18201A'; x.font = '600 ' + H * 0.78 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillText(v + ' ' + (u || 'g'), W * 0.95, H * 0.55); }); return g; };
    return K;
  }

  /* ---------------- scenes: build once, keep a few, throw the rest away ---------------- */
  const LIVE = [];
  function dispose(sc) {
    sc.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); if (o.isInstancedMesh) o.dispose(); if (o.shadow && o.shadow.map) o.shadow.map.dispose(); });
    sc.trash.forEach(t => t.dispose());
  }
  function scene(S, key, build, o) {
    if (!init()) return null;
    let i = LIVE.findIndex(s => s.S === S && s.key === key);
    if (i >= 0) { const s = LIVE.splice(i, 1)[0]; LIVE.push(s); return s; }
    for (i = LIVE.length - 1; i >= 0; i--) if (LIVE[i].S !== S) dispose(LIVE.splice(i, 1)[0]);   // the last lab's
    while (LIVE.length > 5) dispose(LIVE.shift());
    o = o || {};
    const sc = { S, key, scene: new T.Scene(), root: new T.Group(), trash: [], keep: [], late: [], cam: new T.PerspectiveCamera(), o };
    sc.scene.add(sc.root); sc.scene.environment = env; sc.scene.environmentIntensity = o.env == null ? 0.62 : o.env;
    const key1 = new T.DirectionalLight(o.keyColour || '#FFF3E2', o.key == null ? 2.5 : o.key); sc.sun = key1;
    key1.castShadow = true; key1.shadow.mapSize.set(2048, 2048); key1.shadow.bias = -0.0004; key1.shadow.normalBias = 0.02; key1.shadow.radius = 5; key1.shadow.intensity = 0.85;
    const rim = new T.DirectionalLight('#BBD4FF', o.rim == null ? 0.7 : o.rim); rim.position.set(3, 4, 3);
    sc.scene.add(key1, key1.target, rim);
    sc.update = build(Kit(sc), S) || (() => {});
    const c = o.focus || [0, 0, 0.08], r = o.radius || 0.5, L = V(o.light || [-0.5, -0.62, 1.15]).normalize().multiplyScalar(r * 4);
    key1.position.set(c[0] + L.x, c[1] + L.y, c[2] + L.z); key1.target.position.set(c[0], c[1], c[2]);
    Object.assign(key1.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: r * 0.5, far: r * 9 }); key1.shadow.camera.updateProjectionMatrix(); key1.shadow.normalBias = r * 0.012; key1._r = r; sc.late.forEach(f => f());
    LIVE.push(sc); return sc;
  }

  /* ---------------- drawing a scene onto the 2D stage ---------------- */
  const IRAMP = [[0, '#0B0524'], [0.18, '#3B0F70'], [0.38, '#8C2981'], [0.58, '#DE4968'], [0.76, '#FE9F6D'], [0.92, '#FCEB9C'], [1, '#FFFFF0']];
  function irColour(u) { u = clamp(u, 0, 1); for (let i = 1; i < IRAMP.length; i++) if (u <= IRAMP[i][0]) { const a = IRAMP[i - 1], b = IRAMP[i]; return new T.Color(a[1]).lerp(new T.Color(b[1]), (u - a[0]) / (b[0] - a[0])); } return new T.Color(IRAMP[6][1]); }
  /* aim the camera so the box o.frame = [[x0,y0,z0],[x1,y1,z1]] fills the stage below the headline,
     whatever the screen's shape. Runs when the set-up or the shape of the stage changes, and never
     again: after that the camera is the student's. If a slider can make the apparatus bigger, say o.refit: true,
     and a new o.frame is fitted at the angle the student has chosen. o.frameN is a tighter box for a phone. o.view = { theta, phi } is the home angle. */
  function fit(S, cam, o, r) {
    const id = (o.id || (S.p && S.p.setup) || '') + '|' + Math.round(Math.log(r.w / r.h) * 5), box = o.refit ? o.frame.join() : ''; if (cam._fit === id && cam._box === box) return;
    const same = cam._fit === id; cam._fit = id; cam._box = box;
    if (o.view && !same) { cam.theta = o.view.theta; cam.phi = o.view.phi; }
    const [a, b] = r.w < 640 && o.frameN || o.frame, P = []; for (let i = 0; i < 8; i++) P.push([i & 1 ? b[0] : a[0], i & 2 ? b[1] : a[1], i & 4 ? b[2] : a[2]]);
    cam.target = [0, 1, 2].map(i => (a[i] + b[i]) / 2); const nar = r.w < 640, x0 = r.w * (nar ? 0.03 : 0.07), x1 = r.w - x0, y0 = (nar ? 62 : 66), y1 = r.h - (nar ? 26 : 40);
    cam.dist = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 2;
    for (let k = 0; k < 14; k++) {
      cam.update(); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9, zz = 0; P.forEach(p => { const q = cam.project(p); u0 = Math.min(u0, q.x); u1 = Math.max(u1, q.x); v0 = Math.min(v0, q.y); v1 = Math.max(v1, q.y); zz += q.z / 8; });
      const sc = Math.max((u1 - u0) / (x1 - x0), (v1 - v0) / (y1 - y0)), mpp = zz / cam._k, dx = ((u0 + u1) - (x0 + x1)) / 2 * mpp, dy = ((v0 + v1) - (y0 + y1)) / 2 * mpp;
      cam.target = cam.target.map((t, i) => t + cam.r[i] * dx - cam.u[i] * dy); cam.dist *= 1 + (sc - 1) * 0.8;
    }
    cam.home = same && o.view ? { theta: o.view.theta, phi: o.view.phi, dist: cam.dist } : { theta: cam.theta, phi: cam.phi, dist: cam.dist };
  }
  /* what a thermal camera paints a surface: its temperature's colour, shaded a little by its slope so
     the shape still reads; things at room temperature get a cool outline instead of vanishing */
  const IRM = {};
  function irMat(u, room) {
    const k = Math.round(clamp(u, 0, 1) * 160) + (room ? 'r' : ''); if (IRM[k]) return IRM[k];
    return (IRM[k] = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { c: { value: irColour(clamp(u, 0, 1)) }, e: { value: room ? 0.55 : 0.12 } },
      vertexShader: '#include <common>\nvarying vec3 vN; varying vec3 vP;\nvoid main(){\n#include <beginnormal_vertex>\n#include <defaultnormal_vertex>\nvN = transformedNormal;\n#include <begin_vertex>\n#include <project_vertex>\nvP = mvPosition.xyz; }',
      fragmentShader: 'uniform vec3 c; uniform float e; varying vec3 vN; varying vec3 vP;\nvoid main(){ vec3 n = normalize(vN); float f = abs(dot(n, normalize(vP))); float s = 0.70 + 0.30 * f; vec3 k = c * s + e * (0.10 * abs(n.y) + 0.35 * pow(1.0 - f, 2.5)) * vec3(0.55, 0.45, 1.0); gl_FragColor = vec4(k, 1.0);\n#include <colorspace_fragment>\n}' }));
  }
  function draw(g, S, sc, o) {
    o = o || {}; const ctx = g.ctx, r = o.rect || { x: 0, y: 0, w: g.w, h: g.h }, cam = o.cam || S.cam;
    if (!sc) { ctx.save(); ctx.fillStyle = g.theme.text; ctx.font = '600 14px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.fillText('This lab draws in 3D: please switch on WebGL (hardware acceleration) in the browser.', r.x + r.w / 2, r.y + r.h / 2, r.w - 20); ctx.restore(); return; }
    cam.setViewport(r.w, r.h); if (sc.o.frame && !o.cam) fit(S, cam, sc.o, r); cam.update(); cam._rect = r; S._gl3 = sc;
    sc.update(S, g);
    const q = LOW ? 0.5 : g.quality == null ? 1 : g.quality, dpr = (LOW ? 0.5 : Math.min(window.devicePixelRatio || 1, q < 0.6 ? 1 : q < 0.9 ? 1.5 : 2));
    const pw = Math.max(2, Math.round(r.w * dpr)), ph = Math.max(2, Math.round(r.h * dpr));
    if (cv.width < pw || cv.height < ph) R.setSize(Math.max(cv.width, pw), Math.max(cv.height, ph), false);
    const k = Math.min(r.w, r.h) / (2 * Math.tan(cam.fov / 2)), C = sc.cam;
    C.up.set(0, 0, 1); C.fov = 2 * Math.atan(r.h / 2 / k) * 180 / Math.PI; C.aspect = r.w / r.h; C.near = Math.max(0.0005, cam.dist * 0.02); C.far = cam.dist * 60 + 20; C.updateProjectionMatrix();
    C.position.set(cam.eye[0], cam.eye[1], cam.eye[2]); C.lookAt(cam.target[0], cam.target[1], cam.target[2]);
    const want = !LOW && q > 0.6 ? 2048 : 1024; if (sc.sun.shadow.mapSize.x !== want) { sc.sun.shadow.mapSize.set(want, want); if (sc.sun.shadow.map) { sc.sun.shadow.map.dispose(); sc.sun.shadow.map = null; } }
    sc.scene.background = o.bg ? (sc.bg && sc.bgk === o.bg ? sc.bg : (sc.bgk = o.bg, sc.bg = new T.Color(o.bg))) : null;
    R.setViewport(0, 0, pw, ph); R.setScissor(0, 0, pw, ph); R.setScissorTest(true);
    const swap = [];
    if (o.ir) { const tm = R.toneMapping; sc.scene.traverse(m => { if (!m.isMesh && !m.isSprite || m.userData.lit) return; if (m.isSprite) { swap.push([m, m.material, m.visible]); m.visible = false; return; } let n = m, t = null; while (n && t == null) { t = n.userData.temp; n = n.parent; } swap.push([m, m.material, m.visible]); if (m.material.transparent && t == null) { m.visible = false; return; } m.material = irMat(((typeof t === 'number' ? t : o.ir.room == null ? 20 : o.ir.room) - o.ir.lo) / (o.ir.hi - o.ir.lo), typeof t !== 'number'); }); R.render(sc.scene, C); swap.forEach(([m, mt, v]) => { m.material = mt; m.visible = v; }); R.toneMapping = tm; }
    else R.render(sc.scene, C);
    ctx.drawImage(cv, 0, cv.height - ph, pw, ph, r.x, r.y, r.w, r.h);
    sc.held = []; if (o.ir) {                                     // the camera's colour scale, which the labels then keep off
      // a thin strip under the header, on every size of stage: it must never cover the apparatus
      const w = Math.min(270, r.w - 24), x = r.x + r.w - w - 12, y = r.y + ((window.KITMS && window.KITMS.HDR) || 52) + 6; ctx.save(); ctx.fillStyle = 'rgba(9,13,23,.82)'; ctx.beginPath(); ctx.roundRect(x, y, w, 30, 7); ctx.fill();
      for (let i = 0; i < w - 20; i++) { ctx.fillStyle = '#' + irColour(i / (w - 20)).getHexString(); ctx.fillRect(x + 10 + i, y + 6, 1.5, 7); }
      ctx.fillStyle = '#E7EDFB'; ctx.font = '600 11px "IBM Plex Sans",sans-serif'; ctx.textBaseline = 'middle'; [['left', 0], ['center', 0.5], ['right', 1]].forEach(([al, u]) => { ctx.textAlign = al; ctx.fillText((o.ir.lo + (o.ir.hi - o.ir.lo) * u).toFixed(0) + ' °C', x + 10 + (w - 20) * u, y + 21.5); }); ctx.restore(); sc.held.push({ x, y, w, h: 30 });
    }
  }
  /* a world point on the stage, after draw(): { x, y, s (pixels per metre), ok } */
  function at(S, p, cam) { const c = cam || S.cam, q = c.project(p), r = c._rect || { x: 0, y: 0 }; return { ok: q.ok, x: q.x + r.x, y: q.y + r.y, z: q.z, s: q.s }; }

  /* ---------------- labels ----------------
     list: [{ at: [x,y,z] | xy: [x,y], text, sub?, colour?, r? (px radius to clear), side? 'l'|'r'|'t'|'b' or an angle }]
     avoid: rectangles { x, y, w, h } the labels must not enter (cards, the header).
     Tries places round each point, nearest first, and takes the first that is free of every other
     label, every anchor and every kept-out rectangle; a label with no free place becomes a number on the stage and a line in the key under it. */
  function labels(g, S, list, o) {
    if (g.labels === false) return; o = o || {}; const ctx = g.ctx, r = o.rect || { x: 0, y: 0, w: g.w, h: g.h }, nar = g.w < 640, fs = nar ? 11 : 12.5;
    const taken = (o.avoid || []).slice(), soft = [], out = [], sc = S._gl3; ctx.save();
    taken.push({ x: r.x, y: r.y, w: r.w, h: (window.KITMS && window.KITMS.HDR) || 52 }, { x: r.x, y: r.y + r.h - 28, w: Math.min(r.w, 560), h: nar ? 46 : 32 });
    if (sc && !o.cam) { sc.keep.forEach(([ob, a, b, c]) => { let n = ob; while (n) { if (!n.visible) return; n = n.parent; } const v = new T.Vector3(); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? a : -a, i & 2 ? b : -b, i & 4 ? c : -c).applyMatrix4(ob.matrixWorld); const q = at(S, [v.x, v.y, v.z]); if (!q.ok) return; u0 = Math.min(u0, q.x); u1 = Math.max(u1, q.x); v0 = Math.min(v0, q.y); v1 = Math.max(v1, q.y); } soft.push({ x: u0, y: v0, w: u1 - u0, h: v1 - v0 }); }); Object.values(sc.rings || {}).forEach(q => taken.push(q)); (sc.held || []).forEach(q => taken.push(q)); }
    const L = list.filter(l => l && l.text).map(l => { const q = l.xy ? { ok: true, x: l.xy[0], y: l.xy[1] } : at(S, l.at, o.cam); return { l, q }; }).filter(a => a.q.ok && a.q.x > r.x - 5 && a.q.x < r.x + r.w + 5 && a.q.y > r.y - 5 && a.q.y < r.y + r.h + 5);
    const hit = (b, a) => b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y;
    L.forEach(a => { a.dot = { x: a.q.x - 5, y: a.q.y - 5, w: 10, h: 10 }; });
    /* a tidy column: labels marked col stand one under another beside the rightmost of their points, in the order
       of the points, each on its own pointer. For rows of rods, layers, shelves. */
    { const C = L.filter(a => a.l.col).sort((a, b) => a.q.y - b.q.y); if (C.length) {
      ctx.font = '600 ' + fs + 'px "IBM Plex Sans",sans-serif'; C.forEach(a => { a.w = ctx.measureText(a.l.text).width + 16; }); const h = fs + 8, wm = Math.max(...C.map(a => a.w)), x = Math.max(...C.map(a => a.q.x)) + 24, y0 = r.y + ((window.KITMS && window.KITMS.HDR) || 52) + 6, y1 = r.y + r.h - (nar ? 46 : 32), tall = C.length * (h + 4);
      if (x + wm < r.x + r.w - 4 && tall < y1 - y0) { let y = clamp(C.reduce((t, a) => t + a.q.y, 0) / C.length - tall / 2, y0, y1 - tall); C.forEach(a => { const b = { x, y, w: a.w, h }; y += h + 4; a.set = true; taken.push(b); out.push([a, b]); }); }
      else if (g.missed) {                                   // no room for the names: a column of numbers, named under the stage
        const x2 = Math.min(x - 6, r.x + r.w - 14), hh = 19, t2 = C.length * hh; let y = clamp(C.reduce((t, a) => t + a.q.y, 0) / C.length - t2 / 2 + hh / 2, y0 + hh / 2, y1 - t2); C.forEach(a => { a.set = true; taken.push({ x: x2 - 10, y: y - 10, w: 20, h: 20 }); g.missed.push({ n: g.missed.length + 1, x: x2, y, fx: a.q.x, fy: a.q.y, text: a.l.text, sub: a.l.sub }); y += hh; });
      } } }
    L.forEach(a => {
      if (a.set) return;
      ctx.font = '600 ' + fs + 'px "IBM Plex Sans",sans-serif'; const w1 = ctx.measureText(a.l.text).width; let w2 = 0; if (a.l.sub) { ctx.font = '500 ' + (fs - 1.5) + 'px "IBM Plex Sans",sans-serif'; w2 = ctx.measureText(a.l.sub).width; }
      const w = Math.max(w1, w2) + 16, h = a.l.sub ? fs * 2.5 + 7 : fs + 10, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      const pref = typeof a.l.side === 'number' ? a.l.side : a.l.side ? { l: Math.PI, r: 0, t: -Math.PI / 2, b: Math.PI / 2 }[a.l.side] : Math.atan2(a.q.y - cy, a.q.x - cx);
      /* first clear of everything; if that is impossible, over a body but never over a label. A label holds the place it
         has for as long as that place is free, and goes to a better one only when that has been free for 2.5 seconds;
         but it never waits on top of the apparatus when a clear place is free. */
      const place = (kept, d, da) => {
        const th = pref + da, ex = a.q.x + Math.cos(th) * (d + (a.l.r || 0)), ey = a.q.y + Math.sin(th) * (d + (a.l.r || 0));
        const b = { x: ex - w / 2 + Math.cos(th) * w / 2, y: ey - h / 2 + Math.sin(th) * h / 2, w, h };
        if (b.x < r.x + 6 || b.x + w > r.x + r.w - 6 || b.y < r.y + 6 || b.y + h > r.y + r.h - 6) return null;
        const pad = { x: b.x - 4, y: b.y - 3, w: w + 8, h: h + 6 };
        if (taken.some(t => hit(pad, t)) || kept.some(t => hit(pad, t)) || L.some(z => z !== a && hit(pad, z.dot))) return null;
        { const tx = clamp(a.q.x, b.x + 6, b.x + w - 6), ty = clamp(a.q.y, b.y, b.y + h), inn = (t, x, y) => x > t.x && x < t.x + t.w && y > t.y && y < t.y + t.h; let cross = false; for (let i = 1; i < 12 && !cross; i++) { const x = a.q.x + (tx - a.q.x) * i / 12, y = a.q.y + (ty - a.q.y) * i / 12; cross = kept.some(t => inn(t, x, y) && !inn(t, a.q.x, a.q.y)) || out.some(o2 => inn(o2[1], x, y)); } if (cross) return null; }   // its pointer may not cross an instrument or a label
        return b; };
      if (!S._places || S.t < S._placesT || S._placesCam !== S.cam) S._places = {}; S._placesT = S.t; S._placesCam = S.cam;      // a new run remembers nothing of the last one
      const mem = S._places, id = [(S.p && S.p.setup) || '', Math.round(r.w), list.indexOf(a.l), String(a.l.text).replace(/[\d.,]+/g, '#')].join('|'), now = performance.now(), had = mem[id] && now - mem[id].seen < 600 ? mem[id] : null;
      let best = null, m = null;
      search: for (const k of [0, 1]) for (const d of [22, 38, 58, 84, 115, 150]) for (const da of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, Math.PI]) { best = place(k ? [] : soft, d, da); if (best) { m = { k, d, da }; break search; } }
      if (best && had && had.k === m.k && (had.d !== m.d || had.da !== m.da)) { const b = place(had.k ? [] : soft, had.d, had.da), since = had.since || now; if (b && now - since < 2500) { best = b; m = { k: had.k, d: had.d, da: had.da, since }; } }
      if (m) mem[id] = Object.assign(m, { seen: now });
      if (best) { taken.push(best); out.push([a, best]); }
      else if (g.missed) g.missed.push({ n: g.missed.length + 1, x: a.q.x, y: a.q.y, text: a.l.text, sub: a.l.sub });   // numbered here, named under the stage
    });
    out.forEach(([a, b]) => { const c = a.l.colour || '#E7EDFB', tx = clamp(a.q.x, b.x + 6, b.x + b.w - 6), ty = clamp(a.q.y, b.y, b.y + b.h); ctx.strokeStyle = 'rgba(5,8,15,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(a.q.x, a.q.y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(a.q.x, a.q.y, 2.6, 0, TAU); ctx.fill(); });
    out.forEach(([a, b]) => { const c = a.l.colour || '#E7EDFB'; ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.strokeStyle = 'rgba(150,170,210,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill(); ctx.stroke(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.font = '600 ' + fs + 'px "IBM Plex Sans",sans-serif'; ctx.fillText(a.l.text, b.x + 8, b.y + (a.l.sub ? fs * 0.5 + 6 : b.h / 2 + 0.5)); if (a.l.sub) { ctx.fillStyle = '#A9B6D3'; ctx.font = '500 ' + (fs - 1.5) + 'px "IBM Plex Sans",sans-serif'; ctx.fillText(a.l.sub, b.x + 8, b.y + b.h - fs * 0.5 - 5); } });
    (g.missed || []).forEach(k => { if (k.drawn) return; k.drawn = true; if (k.fx != null) { ctx.strokeStyle = '#E7EDFB'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(k.fx, k.fy); ctx.lineTo(k.x - 8, k.y); ctx.stroke(); } ctx.beginPath(); ctx.arc(k.x, k.y, 8.5, 0, TAU); ctx.fillStyle = 'rgba(9,13,23,.9)'; ctx.fill(); ctx.strokeStyle = '#E7EDFB'; ctx.lineWidth = 1.3; ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.font = '700 10.5px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(k.n, k.x, k.y + 0.5); });
    ctx.restore(); return out.length;
  }
  /* a grab ring the student can see: draws it and registers the engine handle */
  function handle(g, S, p, id, o) { const q = at(S, p, o && o.cam); if (!q.ok) return; const ctx = g.ctx, r = (o && o.r) || 13; ctx.save(); ctx.strokeStyle = 'rgba(5,8,15,.55)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 2.2; ctx.stroke(); ctx.fillStyle = 'rgba(255,211,107,.18)'; ctx.fill(); ctx.restore(); if (S._gl3) (S._gl3.rings = S._gl3.rings || {})[id] = { x: q.x - r, y: q.y - r, w: 2 * r, h: 2 * r }; g.handle(q.x, q.y, r, id); return q; }

  /* the finger e on a rail from a to b: 0 at a, 1 at b (past the ends: below 0, above 1). An even share of the screen line is
     wrong in perspective: the ring then runs away from the finger. This walks to the place on the rail nearest to the finger */
  function along(S, e, a, b, cam) {
    const p = u => at(S, [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u), cam); let u = 0.5;
    for (let n = 0; n < 16; n++) { const q = p(u), r = p(u + 1e-3), dx = (r.x - q.x) * 1e3, dy = (r.y - q.y) * 1e3, d2 = dx * dx + dy * dy; if (!q.ok || !r.ok || d2 < 1e-6) break; u += Math.max(-0.3, Math.min(0.3, ((e.x - q.x) * dx + (e.y - q.y) * dy) / d2)); }
    return u;
  }
  window.GL3 = { scene, draw, labels, at, along, handle, mat: (n, o) => (init(), mat(n, o)), irColour, ok: () => init(), low: v => { LOW = !!v; }, get T() { init(); return T; } };
})();
