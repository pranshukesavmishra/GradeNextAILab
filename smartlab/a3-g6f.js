/* ============================================================
   A3 · GRADE 6 UNIT F — GL3 apparatus and places for the climate labs.
   window.A3.<name> = (K, o) => group. Sizes in metres unless a landscape
   says otherwise. Read with docs/GL3_GUIDE.md.
   ============================================================ */
(function () {
  'use strict';
  const A3 = (window.A3 = window.A3 || {}), TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const SANS = '"IBM Plex Sans",sans-serif', MONO = '"IBM Plex Mono",monospace';
  const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const hash2 = (i, j) => { let t = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; t = Math.imul(t ^ t >>> 13, 1274126177); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v); };
  const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.03, y * 2.03) * .25 + noise(x * 4.1, y * 4.1) * .13 + noise(x * 8.3, y * 8.3) * .07;
  A3.f6 = { rng, noise, fbm, SANS, MONO };

  /* a brass-edged rail engraved with years: the thing a time handle slides on. .x(year) → local x; .mark(year) moves the slider */
  A3.yearRail = (K, o) => {
    const g = K.group(o), L = o.len, w = o.w || L * .05, y0 = o.y0, y1 = o.y1, st = o.step || 20;
    K.box([L * 1.05, w, w * .22], 'iron', { in: g, at: [0, 0, w * .11], m: { color: '#232A34', roughness: .5 }, bevel: w * .05 });
    [-1, 1].forEach(s => K.box([L * 1.05, w * .07, w * .30], 'brass', { in: g, at: [0, s * w * .52, w * .15], bevel: w * .015 }));
    const s = K.screen(L * 1.04, w * .92, { in: g, at: [0, 0, w * .226], px: 2048, lit: false, clear: true });
    s.paint('r', (x, W, H) => { x.fillStyle = '#F3E7C6'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '600 ' + H * .52 + 'px ' + SANS; for (let y = Math.ceil(y0 / 2) * 2; y <= y1; y += 2) { const u = W * (.5 + ((y - y0) / (y1 - y0) - .5) / 1.04), big = y % st === 0; x.fillRect(u - (big ? 2 : 1), 0, big ? 4 : 2, H * (big ? .34 : y % 10 === 0 ? .24 : .13)); if (big && u > H && u < W - H) x.fillText(String(y), u, H * .90); } });
    const b = K.group({ in: g }); K.box([w * .34, w * 1.3, w * .34], 'brass', { in: b, at: [0, 0, w * .36], bevel: w * .06 }); K.cyl(w * .20, w * .30, 'chrome', { in: b, at: [0, 0, w * .50] });
    g.x = y => ((y - y0) / (y1 - y0) - .5) * L; g.mark = y => { b.position.x = g.x(y); }; g.top = w * .7; return g;
  };

  /* a small ice-coring rig: tripod mast, winch, cable, generator box */
  A3.iceRig = (K, o) => {
    const g = K.group(o), h = o.h || .8; [[-.16, -.02], [.16, -.02], [0, .24]].forEach(([x, y]) => { K.rod([x, y, 0], [0, .03, h], .010, 'aluminium', { in: g }); K.cyl(.035, .012, 'castIron', { in: g, at: [x, y, 0] }); });
    [.3, .55].forEach(k => { const a = [-.16 * (1 - k), -.02 + .05 * k, h * k], b = [.16 * (1 - k), -.02 + .05 * k, h * k], c = [0, .24 - .21 * k, h * k]; K.rod(a, b, .005, 'aluminium', { in: g }); K.rod(b, c, .005, 'aluminium', { in: g }); K.rod(c, a, .005, 'aluminium', { in: g }); });
    K.cyl(.036, .022, 'brass', { in: g, at: [-.011, .0, h - .03], dir: [1, 0, 0] }); K.box([.16, .10, .10], 'gloss', { in: g, at: [.30, .16, .06], m: { color: '#C23B22' } }); K.cyl(.045, .12, 'steel', { in: g, at: [.24, .06, .07], dir: [0, 1, 0] }); K.cyl(.06, .008, 'iron', { in: g, at: [.24, .055, .07], dir: [0, 1, 0] }); K.cyl(.06, .008, 'iron', { in: g, at: [.24, .185, .07], dir: [0, 1, 0] });
    K.rod([.24, .10, .115], [0, .03, h - .02], .0035, 'rubber', { in: g }); return g;
  };
  /* a polar field tent: orange, hoops, guy ropes */
  A3.polarTent = (K, o) => {
    const g = K.group(o), r = o.r || .5, T = K.T; const geo = new T.SphereGeometry(r, 40, 20, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2); K.mesh(geo, 'matt', { in: g, m: { color: o.colour || '#D9661F', side: T.DoubleSide, roughness: .7, sheen: .4 } });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4, P = []; for (let j = 0; j <= 16; j++) { const b = j / 16 * Math.PI; P.push([Math.cos(b) * Math.cos(a) * r * 1.008, Math.cos(b) * Math.sin(a) * r * 1.008, Math.sin(b) * r * 1.008]); } K.tube(P, r * .016, 'rubber', { in: g, steps: 40, seg: 6 }); }
    const door = K.extrude([[-r * .22, 0], [r * .22, 0], [r * .22, r * .45], [r * .12, r * .62], [-r * .12, r * .62], [-r * .22, r * .45]], r * .02, 'matt', { in: g, at: [0, -r * .93, 0], rot: [Math.PI / 2 - .28, 0, 0], m: { color: '#5E2B12' } }); return g;
  };

  /* a travelling microscope on a rail with a camera on top. .to(x) slides it */
  A3.travelScope = (K, o) => {
    const g = K.group(o), L = o.len || .4; [-1, 1].forEach(s => { K.cyl(.006, .115, 'chrome', { in: g, at: [s * L / 2, .16, 0] }); K.box([.05, .07, .012], 'castIron', { in: g, at: [s * L / 2, .16, .006], bevel: .003 }); });
    K.box([L + .03, .014, .022], 'steel', { in: g, at: [0, .16, .118], bevel: .002 }); const sc = K.screen(L, .010, { in: g, at: [0, .1525, .120], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true }); sc.paint('v', (x, W, H) => { x.fillStyle = '#1A1E24'; for (let i = 0; i <= L * 1000; i++) x.fillRect(i / (L * 1000) * W, 0, 1.6, H * (i % 10 ? .4 : .8)); });
    const c = K.group({ in: g }); K.box([.045, .026, .040], 'brass', { in: c, at: [0, .16, .118], bevel: .003 }); K.cyl(.009, .018, 'plastic', { in: c, at: [.024, .16, .118], dir: [1, 0, 0] }); K.box([.018, .17, .012], 'castIron', { in: c, at: [0, .08, .128], bevel: .002 });
    K.cyl(.0135, .075, 'brass', { in: c, at: [0, 0, .075] }); K.cyl(.015, .010, 'chrome', { in: c, at: [0, 0, .100] }); K.cyl(.007, .020, 'chrome', { in: c, at: [0, 0, .056], r2: .011 }); K.cyl(.0045, .008, 'glass', { in: c, at: [0, 0, .050] });
    K.box([.034, .034, .030], 'plastic', { in: c, at: [0, 0, .166], bevel: .004 }); K.cyl(.012, .012, 'chrome', { in: c, at: [0, 0, .142] }); g.car = c; g.to = x => { c.position.x = x; }; return g;
  };
  /* a flat monitor on a foot; .paint(key, fn) */
  A3.monitor = (K, o) => {
    const g = K.group(o), w = o.w || .24, h = o.h || .15, b = K.group({ in: g, at: [0, 0, h / 2 + .03] }); b.rotation.x = -.10; K.box([w + .012, .014, h + .012], 'plastic', { in: b, m: { color: '#1B1F26' }, bevel: .004 });
    const s = K.screen(w, h, { in: b, at: [0, -.0077, 0], rot: [Math.PI / 2, 0, 0], px: o.px || 1024 }); K.box([.03, .012, .06], 'aluminium', { in: g, at: [0, .02, .03], bevel: .003 }); K.box([w * .5, .10, .006], 'aluminium', { in: g, at: [0, .025, .003], bevel: .002 }); K.keep(b, w, .02, h); g.paint = s.paint; g.face = b; return g;
  };

  /* coniferous tree and a broad-leaved one, for landscapes: many as one swarm */
  A3.conifers = (K, list, o) => {
    o = o || {}; const T = K.T, n = list.length, cone = new T.ConeGeometry(.5, 1, 9, 3); { const P = cone.attributes.position; for (let i = 0; i < P.count; i++) { const k = 1 + .22 * Math.sin(i * 12.9); P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); } cone.computeVertexNormals(); } cone.rotateX(Math.PI / 2);
    const tr = K.swarm(n, new T.CylinderGeometry(.04, .06, 1, 6).rotateX(Math.PI / 2), 'matt', { m: { color: '#5A4330' } }), lv = K.swarm(n * 3, cone, 'matt', { m: { color: '#FFFFFF', roughness: .9 } });
    list.forEach((q, i) => { const [x, y, z, s] = q; tr.at(i, x, y, z + s * .2, [s, s, s * .5]); for (let k = 0; k < 3; k++) { lv.at(i * 3 + k, x, y, z + s * (.42 + k * .24), [s * (.62 - k * .15), s * (.62 - k * .15), s * (.52 - k * .06)]); lv.tint(i * 3 + k, o.colour || ['#2F5B34', '#3B6B3A', '#28502F'][(i + k) % 3]); } }); tr.done(); lv.done(); return lv;
  };

  /* a radiosonde under its balloon; .show(diameter) */
  A3.radiosonde = (K, o) => {
    const g = K.group(o), s = o.s || .1, T = K.T, bl = K.lathe([[0, -1.12], [.05, -1.10], [.10, -1.02], [.42, -.78], [.80, -.38], [.99, .08], [.96, .42], [.74, .76], [.40, .95], [0, 1.02]], 'latex', { in: g, m: { color: '#F6EFE2', roughness: .28, transparent: true, opacity: .80, clearcoat: .8, sheen: .3 }, cast: true });
    const neck = K.cyl(.05, .10, 'latex', { in: g, at: [0, 0, -1.2], m: { color: '#E8DCC4' } }), str = K.group({ in: g });
    K.rod([0, 0, 0], [0, 0, -s * 5.2], s * .012, 'paper', { in: str }); const ch = K.lathe([[.02, .32], [.18, .30], [.34, .20], [.44, 0], [.42, 0], [.32, .18], [.17, .28], [.02, .30]].map(q => [q[0] * s, q[1] * s]), 'matt', { in: str, at: [0, 0, -s * 1.7], m: { color: '#D9432B', side: T.DoubleSide } }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; K.rod([Math.cos(a) * s * .43, Math.sin(a) * s * .43, -s * 1.7], [0, 0, -s * 2.5], s * .006, 'paper', { in: str }); }
    const bx = K.group({ in: str, at: [0, 0, -s * 5.6] }); K.box([s * .62, s * .5, s * .8], 'foam', { in: bx, m: { color: '#FBFBF8' } }); K.box([s * .635, s * .3, s * .12], 'gloss', { in: bx, at: [0, 0, s * .1], m: { color: '#2F6FED' } }); K.rod([s * .2, 0, s * .4], [s * .62, 0, s * .95], s * .022, 'chrome', { in: bx }); K.sphere(s * .05, 'chrome', { in: bx, at: [s * .62, 0, s * .95] }); K.rod([-s * .1, 0, -s * .4], [-s * .1, 0, -s * 1.0], s * .015, 'copper', { in: bx });
    g.box = bx; g.show = d => { bl.scale.setScalar(d / 2); neck.scale.setScalar(d / 2); neck.position.z = -1.2 * d / 2; str.position.z = -1.2 * d / 2; }; g.balloon = bl; return g;
  };

  /* a strip-chart recorder: cream cabinet, paper on rollers, a pen on an arm, a lamp. .paint(key, fn) draws the paper, .pen(u) moves the pen 0…1 across, .lamp(colour) */
  A3.recorder = (K, o) => {
    const g = K.group(o), w = .165, h = .125, b = K.group({ in: g, at: [0, 0, h / 2 + .006] }); b.rotation.x = -.42;
    K.box([w, .05, h], 'plastic', { in: b, at: [0, .02, 0], m: { color: o.body || '#D8DCD6', roughness: .55 }, bevel: .006 }); K.box([w * .92, .004, h * .74], 'plastic', { in: b, at: [0, -.006, .010], m: { color: '#2A3038' }, bevel: .001 });
    const s = K.screen(w * .86, h * .66, { in: b, at: [0, -.0084, .010], rot: [Math.PI / 2, 0, 0], px: 768, lit: false, rough: .9 });
    [-1, 1].forEach(q => K.cyl(.0032, w * .90, 'chrome', { in: b, at: [-w * .45, -.0095, .010 + q * h * .345], dir: [1, 0, 0] }));
    const t = K.screen(w * .70, h * .13, { in: b, at: [-w * .10, -.0056, -h * .405], rot: [Math.PI / 2, 0, 0], px: 640, lit: false, clear: true }); t.paint('t', (x, W, H) => { x.fillStyle = '#20262E'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = '700 ' + H * .68 + 'px ' + SANS; x.fillText(o.title || '', 4, H * .52, W - 8); });
    const L = K.sphere(.0048, 'gloss', { in: b, at: [w * .40, -.007, -h * .40], seg: 16, m: { color: '#444', emissive: '#000000' } }), pen = K.group({ in: b, at: [0, -.0115, 0] }); K.rod([w * .43, 0, 0], [w * .455, 0, 0], .003, 'chrome', { in: pen }); const nib = K.cyl(.0022, .008, 'gloss', { in: pen, at: [w * .425, .001, 0], dir: [-1, .15, 0], m: { color: '#C8323C' } });
    g.paint = s.paint; g.pen = u => { pen.position.z = .010 + (u - .5) * h * .62; }; g.lamp = c => { L.material.color.set(c); L.material.emissive.set(c); L.material.emissiveIntensity = c === '#3A4048' ? 0 : 1.1; }; K.contact(w * .6, { in: g }); K.keep(b, w, .05, h); return g;
  };

  /* an infrared heat lamp on a stand that slides: .set(distance above the ice), .power(0…1) */
  A3.heatLamp = (K, o) => {
    const g = K.group(o); K.box([.09, .11, .012], 'castIron', { in: g, at: [0, .15, .006], bevel: .003 }); K.cyl(.0055, .47, 'chrome', { in: g, at: [0, .15, .01] }); const c = K.group({ in: g }); K.box([.022, .026, .026], 'castIron', { in: c, at: [0, .15, .03], bevel: .003 }); K.rod([0, .15, .03], [0, .01, .03], .0045, 'chrome', { in: c });
    K.lathe([[.048, 0], [.050, .002], [.045, .022], [.028, .048], [.018, .062], [.018, .085], [0, .087]], 'aluminium', { in: c, at: [0, 0, 0], m: { color: '#B8362C', side: K.T.DoubleSide, metalness: .4 } }); const bulb = K.sphere(.030, 'glow', { in: c, at: [0, 0, .012], m: { color: '#FFB070' }, cast: false }), gl = K.glow('#FF9A4A', .22, { in: c, at: [0, 0, 0], alpha: .5 });
    g.car = c; g.lift = z => { c.position.z = z; }; g.power = k => { bulb.material.color.set('#5A3A2A').lerp(new K.T.Color('#FFC48A'), k); gl.material.opacity = .15 + .5 * k; }; return g;
  };
})();
