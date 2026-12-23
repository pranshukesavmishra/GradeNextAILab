/* ============================================================
   A3 · GRADE 6 UNIT C — the unit's own apparatus, in GL3.
   Each function is window.A3_6C.<name> = (K, o) => group with a few methods.
   Real sizes in metres, Z up, the student at −Y. Nothing here computes
   science: it shows what a lab's model says.
     thermo   a tall classroom thermometer: red column, printed back plate
     dcup     two clear cups, one inside the other, with a foam lid
     heater   a steel immersion heater: rod, cap, lead, lamp when on
     slab     a turned metal block with two drilled holes
     console  a sloping control box: a lit display and a slide with a printed scale
     dial     a heater supply with a turning knob and a printed dial
     clipboard, easel   paper on a board; .paint(key, fn) writes on it
     card     a small folded name card that stands on the bench
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_6C = window.A3_6C || {}, F = '"IBM Plex Sans",sans-serif';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const INK = '#1D2530';

  /* o = { at: [x, y], tip, z0, len, lo, hi, big (numbered step), small (tick step), w }: the bulb hangs at height tip, the
     printed plate starts at z0. .read(T) moves the red; .z(T) is the height of a temperature; .face is the y of the tube */
  A3.thermo = (K, o) => {
    const g = K.group({ at: [o.at[0], o.at[1], 0] }), w = o.w || 0.040, L = o.len, tx = w * 0.17, r = o.r || 0.0040, pad = 0.007, span = L - 2 * pad;
    const zOf = g.z = T => o.z0 + pad + clamp((T - o.lo) / (o.hi - o.lo), -0.02, 1.02) * span;
    K.box([w, 0.005, L], 'plastic', { in: g, at: [0, 0.0072, o.z0 + L / 2], m: { color: '#F4F3EE', roughness: 0.4 }, bevel: 0.0022 });
    [0.0035, L - 0.0035].forEach(z => K.cyl(0.0010, 0.0014, 'steel', { in: g, at: [w * 0.445, 0.0042, o.z0 + z], dir: [0, -1, 0], seg: 16 }));
    const s = K.screen(w * 0.96, L * 0.985, { in: g, at: [0, 0.0045, o.z0 + L / 2], rot: [Math.PI / 2, 0, 0], px: 320, lit: false, clear: true, rough: 0.6 });
    s.paint('scale', (x, W, H) => {
      const Y = T => H - ((zOf(T) - o.z0) - L * 0.0075) / (L * 0.985) * H, cx = W * (0.5 + 0.17 / 0.96), fs = o.font || W * 0.30; x.strokeStyle = x.fillStyle = INK; x.textBaseline = 'middle'; x.textAlign = 'right';
      for (let T = Math.ceil(o.lo / o.small) * o.small; T <= o.hi + 1e-9; T += o.small) { const b = Math.abs(T / o.big - Math.round(T / o.big)) < 1e-6; x.lineWidth = b ? 5 : 2.6; const l = b ? W * 0.145 : W * 0.08; [-1, 1].forEach(q => { x.beginPath(); x.moveTo(cx + q * W * 0.10, Y(T)); x.lineTo(cx + q * (W * 0.10 + l), Y(T)); x.stroke(); }); if (b) { x.font = '700 ' + fs + 'px ' + F; x.fillText(String(Math.round(T)), cx - W * 0.10 - l - W * 0.02, Y(T) + fs * 0.05, cx - W * 0.10 - l - W * 0.05); } }
    });
    const top = o.z0 + L - 0.002;
    K.lathe([[0, o.tip - 0.0045], [r * 0.9, o.tip - 0.002], [r * 1.15, o.tip + 0.003], [r * 0.95, o.tip + 0.008], [r, o.tip + 0.012], [r, top - r], [r * 0.6, top], [0, top]], 'glass', { in: g, at: [tx, 0, 0], order: 6, m: { opacity: 0.30, color: '#DCEBF2', userData: { rim: 1.0 } }, seg: 28 });
    const red = { color: '#D81E2C', emissive: '#C01020', emissiveIntensity: 0.55, roughness: 0.3 };
    K.sphere(r * 0.86, 'gloss', { in: g, at: [tx, 0, o.tip + 0.001], m: red, seg: 20 });
    const c = K.cyl(r * 0.40, 1, 'gloss', { in: g, at: [tx, 0, o.tip], bevel: 0, m: red, seg: 20 });
    [o.z0 + 0.012, o.z0 + L - 0.012].forEach(z => K.tube([[tx - r * 1.5, 0.0045, z], [tx - r * 1.2, -r * 1.05, z], [tx + r * 1.2, -r * 1.05, z], [tx + r * 1.5, 0.0045, z]], 0.0006, 'steel', { in: g, steps: 24, seg: 6 }));
    g.tx = tx; g.read = T => { c.scale.z = Math.max(0.001, zOf(T) - o.tip); return g; };
    return g;
  };

  /* clear inner cup (.fill as any vessel), clear outer cup, still air between, a foam lid on top. o = { at, r, h, lid } */
  A3.dcup = (K, o) => {
    const g = K.group(o), r = o.r, h = o.h, t = 0.0008, z0 = 0.006;
    const v = K.vessel([[0, z0], [r * 0.955, z0], [r * 0.985, z0 + 0.004], [r, h]], { in: g, t, m: { opacity: 0.05 }, lip: false });
    const R = r + 0.0055; K.lathe([[0, 0], [R * 0.93, 0], [R * 0.955, 0.003], [R, h - 0.002], [R + 0.0012, h], [r, h]], 'glass', { in: g, order: 5, m: { opacity: 0.06 } });
    K.tube(Array.from({ length: 28 }, (_, i) => [R * Math.cos(i / 28 * 2 * Math.PI), R * Math.sin(i / 28 * 2 * Math.PI), h]), 0.0011, 'glass', { in: g, closed: true, steps: 90, seg: 8, order: 6, m: { opacity: 0.35 } });
    if (o.lid !== false) { K.lathe([[0, 0], [r - 0.003, 0], [r - 0.003, 0.003], [R + 0.002, 0.003], [R + 0.0035, 0.005], [R + 0.0035, 0.010], [R + 0.001, 0.012], [0, 0.012]], 'foam', { in: g, at: [0, 0, h - 0.002], m: { color: '#FBFAF6' } }); }
    g.v = v; g.z0 = z0; g.R = R; g.top = h + 0.010; g.level = V => z0 + V / (Math.PI * r * r * 0.985 * 0.985);
    return g;
  };

  /* a steel rod with a black cap: tip at o.tip [x, y, z], up through the lid; .on(bool) lights its lamp; .end is where its lead leaves */
  A3.heater = (K, o) => {
    const g = K.group({ in: o.in, at: [o.tip[0], o.tip[1], 0] }), z = o.tip[2], h = o.h, r = 0.0052;
    K.lathe([[0, z], [r * 0.7, z + 0.0008], [r, z + 0.004], [r, z + h], [0, z + h]], 'steel', { in: g, seg: 28 });
    K.lathe([[0, 0], [r * 1.5, 0], [r * 1.9, 0.003], [r * 1.9, 0.020], [r * 1.5, 0.026], [r * 0.8, 0.028], [0, 0.028]], 'plastic', { in: g, at: [0, 0, z + h], m: { color: '#1F242C' }, seg: 32 });
    const l = K.sphere(0.0026, 'gloss', { in: g, at: [0, -r * 1.75, z + h + 0.012], m: { color: '#5A1512', emissive: '#FF3A1E', emissiveIntensity: 0 }, seg: 16 }), gl = K.glow('#FF5A33', 0.022, { in: g, at: [0, -r * 2.2, z + h + 0.012], alpha: 0.0 });
    g.on = b => { l.material.emissiveIntensity = b ? 2.2 : 0; gl.material.opacity = b ? 0.75 : 0; };
    g.end = [o.tip[0], o.tip[1], z + h + 0.027]; return g;
  };

  /* a metal block with a turned edge and two drilled holes for the heater and the thermometer */
  A3.slab = (K, mat, r, h, o) => {
    const g = K.group(o); K.lathe([[0, 0], [r - 0.0014, 0], [r, 0.0014], [r, h - 0.0014], [r - 0.0014, h], [0, h]], mat, { in: g, seg: 72 });
    (o.holes || []).forEach(([x, q]) => { K.cyl(q, 0.0007, 'rubber', { in: g, at: [x, 0, h - 0.0003], bevel: 0, m: { color: '#14171C' }, seg: 28 }); K.tube(Array.from({ length: 20 }, (_, i) => [x + q * Math.cos(i / 20 * 2 * Math.PI), q * Math.sin(i / 20 * 2 * Math.PI), h + 0.0002]), 0.0004, mat, { in: g, closed: true, steps: 48, seg: 6 }); });
    return g;
  };

  /* a sloping control box. o = { at, w, title, max, step (numbered), small, unit, slide: true }: .show(text, unit, sub) lights the display,
     .set(v) moves the slide's knob, .knob(v) is its place on the bench for a handle */
  A3.console = (K, o) => {
    const g = K.group(o), w = o.w, d = 0.074, tilt = 0.42, b = K.group({ in: g, at: [0, 0, 0.023] }); b.rotation.x = tilt;
    K.box([w, d, 0.024], 'plastic', { in: b, m: { color: '#E7E4DC', roughness: 0.5 }, bevel: 0.0045 }); K.box([w * 0.98, d * 0.9, 0.018], 'plastic', { in: g, at: [0, 0.004, 0.009], m: { color: '#4A5561' }, bevel: 0.003 });
    [-1, 1].forEach(q => K.cyl(0.004, 0.003, 'rubber', { in: g, at: [q * w * 0.44, -d * 0.36, 0] }));
    const sw = o.slide === false ? w * 0.92 : w * 0.40, sx = o.slide === false ? 0 : -w * 0.27;
    K.box([sw + 0.006, d * 0.74, 0.003], 'plastic', { in: b, at: [sx, 0.001, 0.0122], m: { color: '#171B22', roughness: 0.25 }, bevel: 0.0012 });
    const s = K.screen(sw, d * 0.66, { in: b, at: [sx, 0.001, 0.0139], px: 640 });
    const px0 = w * -0.035, px1 = w * 0.455, X = v => px0 + (px1 - px0) * clamp(v / o.max, 0, 1);
    let kn = null;
    if (o.slide !== false) {
      const p = K.screen(w * 0.53, d * 0.9, { in: b, at: [(px0 + px1) / 2, 0, 0.0125], px: 1024, lit: false, clear: true });
      p.paint('t', (x, W, H) => { const u = v => ((X(v) - (px0 + px1) / 2) / (w * 0.53) + 0.5) * W; x.fillStyle = x.strokeStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 ' + H * (o.big ? 0.18 : 0.17) + 'px ' + F; x.fillText(o.title, W / 2, H * (o.big ? 0.915 : 0.90), W * 0.9);
        for (let v = 0; v <= o.max + 1e-9; v += o.small || o.step) { const big = Math.abs(v / o.step - Math.round(v / o.step)) < 1e-6; x.lineWidth = big ? 5 : 3; x.beginPath(); x.moveTo(u(v), H * 0.46); x.lineTo(u(v), H * (big ? 0.56 : 0.52)); x.stroke(); if (big) { x.font = '700 ' + H * (o.big ? 0.22 : 0.19) + 'px ' + F; x.fillText(String(+v.toFixed(3)), u(v), H * (o.big ? 0.69 : 0.67)); } } });
      K.box([px1 - px0 + 0.010, 0.0034, 0.0012], 'rubber', { in: b, at: [(px0 + px1) / 2, d * 0.20, 0.0126], bevel: 0.0005 });
      kn = K.group({ in: b, at: [0, d * 0.20, 0.013] }); K.box([0.011, 0.020, 0.009], 'plastic', { in: kn, at: [0, 0, 0.0055], m: { color: '#C8412F' }, bevel: 0.002 }); K.box([0.0012, 0.016, 0.0008], 'plastic', { in: kn, at: [0, 0, 0.0101], m: { color: '#FFFFFF' }, bevel: 0 });
    }
    K.keep(b, w, d, 0.03);
    g.set = v => { if (kn) kn.position.x = X(v); return g; };
    g.knob = v => { const y = d * 0.20, z = 0.022, c = Math.cos(tilt), q = Math.sin(tilt); return [o.at[0] + X(v), o.at[1] + y * c - z * q, (o.at[2] || 0) + 0.023 + y * q + z * c]; };
    g.show = (v, u, sub, col) => s.paint([v, u, sub, col].join('|'), (x, W, H) => { x.fillStyle = '#081411'; x.fillRect(0, 0, W, H); x.fillStyle = col || '#7CF0B0'; x.shadowColor = x.fillStyle; x.shadowBlur = 12; x.textBaseline = 'alphabetic'; x.textAlign = 'right'; x.font = '600 ' + H * 0.56 + 'px "IBM Plex Mono",monospace'; x.fillText(v, W * 0.74, H * 0.58, W * 0.70); x.textAlign = 'left'; x.font = '500 ' + H * 0.28 + 'px "IBM Plex Mono",monospace'; x.fillText(u, W * 0.77, H * 0.58, W * 0.21); x.shadowBlur = 0; x.globalAlpha = 0.9; x.textAlign = 'center'; x.font = '500 ' + H * 0.19 + 'px "IBM Plex Sans",sans-serif'; x.fillText(sub || '', W / 2, H * 0.88, W * 0.94); x.globalAlpha = 1; });
    return g;
  };

  /* a heater supply: a box with a lit wattage and a knob on a printed dial. .set(P) turns it; .knob is the handle's place */
  A3.dial = (K, o) => {
    const g = K.group(o), w = 0.098, h = 0.060, d = 0.05, lo = o.lo, hi = o.hi, ang = P => (0.75 - 1.5 * (P - lo) / (hi - lo)) * Math.PI; K.box([w, d, h], 'plastic', { in: g, at: [0, 0, h / 2 + 0.003], m: { color: o.body || '#3B4654', roughness: 0.45 }, bevel: 0.005 });
    [-1, 1].forEach(q => K.cyl(0.005, 0.003, 'rubber', { in: g, at: [q * w * 0.36, -d * 0.2, 0] }));
    const f = -d / 2 - 0.0006, kx = w * 0.22, kz = h * 0.50 + 0.003, face = K.screen(0.052, 0.052, { in: g, at: [kx, f, kz], rot: [Math.PI / 2, 0, 0], px: 360, lit: false, clear: true });
    face.paint('d', (x, W) => { x.translate(W / 2, W / 2); x.strokeStyle = x.fillStyle = '#F3F1EA'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let P = lo; P <= hi + 0.1; P += 10) { const a = ang(P) , c = Math.cos(a + Math.PI / 2 - Math.PI / 2), q = -Math.sin(a); const cx = Math.cos(a), cy = q; void c; const big = P % 20 === 0; x.lineWidth = 5; x.beginPath(); x.moveTo(cx * W * 0.31, cy * W * 0.31); x.lineTo(cx * W * 0.36, cy * W * 0.36); x.stroke(); if (big) { x.font = '700 ' + W * 0.105 + 'px ' + F; x.fillText(String(P), cx * W * 0.435, cy * W * 0.435); } } });
    const kn = K.group({ in: g, at: [kx, f, kz], rot: [Math.PI / 2, 0, 0] }); K.lathe([[0, 0], [0.0135, 0], [0.0130, 0.009], [0.0115, 0.011], [0, 0.011]], 'plastic', { in: kn, m: { color: '#14181E' }, seg: 40 }); const pt = K.box([0.010, 0.0016, 0.001], 'plastic', { in: kn, at: [0.0070, 0, 0.0112], m: { color: '#FFFFFF' }, bevel: 0 }); void pt;
    const s = K.screen(0.040, 0.022, { in: g, at: [-w * 0.24, f - 0.0008, kz + 0.009], rot: [Math.PI / 2, 0, 0], px: 384 }), nm = K.screen(0.040, 0.012, { in: g, at: [-w * 0.24, f, kz - 0.012], rot: [Math.PI / 2, 0, 0], px: 320, lit: false, clear: true }); nm.paint('n', (x, W, H) => { x.fillStyle = '#F3F1EA'; x.font = '700 ' + H * 0.7 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.title, W / 2, H / 2, W); });
    K.keep(K.group({ in: g, at: [0, 0, h / 2] }), w, d, h); g.knob = [o.at[0] + kx, o.at[1] + f - 0.011, kz];
    g.set = (P, on) => { kn.rotation.y = 0; kn.children.forEach(() => 0); kn.rotation.set(Math.PI / 2, 0, 0); kn.rotateZ(ang(P)); s.paint(P + '|' + on, (x, W, H) => { x.fillStyle = '#081411'; x.fillRect(0, 0, W, H); x.fillStyle = on ? '#FFB27A' : '#8FA39A'; x.font = '600 ' + H * 0.72 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(P.toFixed(0) + ' W', W / 2, H * 0.54, W * 0.92); }); return g; };
    return g;
  };

  /* paper clipped to a hardboard, leaning on a wire foot. .paint(key, fn(x, W, H)) */
  A3.clipboard = (K, o) => {
    const g = K.group(o), w = o.w, h = o.h, b = K.group({ in: g, at: [0, 0, 0.004] }); b.rotation.x = -(o.lean == null ? 0.22 : o.lean); K.box([w, 0.004, h], 'wood', { in: b, at: [0, 0.003, h / 2], bevel: 0.0014, m: { color: '#C79C6B' } });
    const p = K.screen(w * 0.92, h * 0.92, { in: b, at: [0, 0.0002, h * 0.475], rot: [Math.PI / 2, 0, 0], px: o.px || 900, lit: false, rough: 0.95 });
    K.box([w * 0.42, 0.006, 0.014], 'steel', { in: b, at: [0, -0.002, h * 0.965], bevel: 0.002 }); K.cyl(0.0045, w * 0.30, 'chrome', { in: b, at: [-w * 0.15, -0.004, h * 0.985], dir: [1, 0, 0] });
    K.rod([0, 0.004, h * 0.75], [0, h * 0.42, -h * 0.02], 0.0018, 'steel', { in: b }); K.keep(K.group({ in: b, at: [0, 0, h / 2] }), w, 0.01, h);
    g.board = b; g.paint = p.paint; return g;
  };

  /* a graph board on a wooden easel. .paint draws the paper; .at(u, v, off) is a point of the paper, u and v 0…1 from its lower left corner */
  A3.easel = (K, o) => {
    const g = K.group(o), w = o.w, h = o.h, z = o.z || 0.03, lean = o.lean || 0.16, b = K.group({ in: g, at: [0, 0, z] }); b.rotation.x = -lean;
    K.box([w + 0.024, 0.006, h + 0.024], 'wood', { in: b, at: [0, 0.004, h / 2], bevel: 0.002, m: { color: '#D9B98E' } }); const p = K.screen(w, h, { in: b, at: [0, 0.0004, h / 2], rot: [Math.PI / 2, 0, 0], px: o.px || 1600, lit: false, rough: 0.95 });
    K.box([w + 0.05, 0.022, 0.009], 'wood', { in: b, at: [0, -0.004, -0.0165], bevel: 0.002 });
    [-1, 1].forEach(q => { K.rod([q * w * 0.40, 0.010, h + 0.05], [q * w * 0.46, 0.010, -z / Math.cos(lean) + 0.004], 0.006, 'wood', { in: b }); K.cyl(0.0022, 0.004, 'brass', { in: b, at: [q * w * 0.45, 0.0005, h + 0.006], dir: [0, -1, 0], seg: 16 }); }); K.rod([0, 0.012, h * 0.9], [0, 0.012 + (z + h * 0.9) * 0.55, -z * 0.9], 0.006, 'wood', { in: b });
    K.keep(K.group({ in: b, at: [0, 0, h / 2] }), w, 0.01, h);
    g.board = b; g.paint = p.paint; g.local = (u, v, off) => [(u - 0.5) * w, -(off || 0), v * h];
    g.at = (u, v, off) => { const [x, y, q] = g.local(u, v, off), c = Math.cos(-lean), s = Math.sin(-lean); return [o.at[0] + x, o.at[1] + y * c - q * s, (o.at[2] || 0) + z + y * s + q * c]; };
    return g;
  };

  /* a folded card with a name on it */
  A3.card = (K, w, h, lines, o) => { const g = K.group(o), b = K.group({ in: g }); b.rotation.x = -0.35; K.box([w, 0.0008, h], 'paper', { in: b, at: [0, 0, h / 2], bevel: 0 }); const s = K.screen(w * 0.96, h * 0.92, { in: b, at: [0, -0.0007, h / 2], rot: [Math.PI / 2, 0, 0], px: 512, lit: false, clear: true }); s.paint(lines.join(), (x, W, H) => { x.fillStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; lines.forEach((t, i) => { x.font = (i ? '500 ' : '700 ') + H * (lines.length > 1 ? (i ? 0.36 : 0.42) : 0.62) + 'px ' + F; x.fillText(t, W / 2, H * (lines.length > 1 ? (i ? 0.76 : 0.32) : 0.54), W * 0.94); }); }); K.box([w, 0.0008, h * 0.9], 'paper', { in: g, at: [0, h * 0.62, h * 0.42], rot: [0.55, 0, 0], bevel: 0 }); g.paint = s.paint; return g; };
  /* ============================================================
     THE ENERGY CHAIN (6C-1)
     ============================================================ */
  const TAU = Math.PI * 2;
  /* a bench meter with print a student can read across the room: .show(value, unit, colour, small line) */
  A3.meter = (K, title, o) => { o = Object.assign({ w: 0.12, h: 0.074 }, o); const g = K.group(o), { w, h } = o, d = h * 0.6, b = K.group({ in: g, at: [0, 0, h * 0.5 + 0.004] }); b.rotation.x = -0.38; K.box([w, d * 0.55, h], 'plastic', { in: b, m: { color: '#E9E6DE', roughness: 0.5 }, bevel: h * 0.08 }); K.box([w * 0.92, 0.003, h * 0.68], 'plastic', { in: b, at: [0, -d * 0.275, h * 0.10], m: { color: '#171B22', roughness: 0.25 }, bevel: 0.0012 });
    const s = K.screen(w * 0.86, h * 0.60, { in: b, at: [0, -d * 0.275 - 0.0019, h * 0.10], rot: [Math.PI / 2, 0, 0], px: 512 }), st = K.screen(w * 0.94, h * 0.22, { in: b, at: [0, -d * 0.275 - 0.0004, -h * 0.36], rot: [Math.PI / 2, 0, 0], px: 512, lit: false, clear: true }); st.paint(title, (x, W, H) => { x.fillStyle = '#28303B'; x.font = '700 ' + H * 0.86 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(title, W / 2, H * 0.55, W * 0.98); }); K.contact(w * 0.62, { in: g }); K.keep(b, w, d * 0.6, h);
    g.show = (v, u, col, sub) => s.paint([v, u, col, sub].join('|'), (x, W, H) => { x.fillStyle = '#081411'; x.fillRect(0, 0, W, H); x.fillStyle = col || '#7CF0B0'; x.textBaseline = 'middle'; x.font = '700 ' + H * (sub ? 0.60 : 0.74) + 'px ' + F; const wv = Math.min(x.measureText(v).width, W * 0.72), y = H * (sub ? 0.34 : 0.52); x.font = '600 ' + H * 0.34 + 'px ' + F; const wu = Math.min(x.measureText(u || '').width, W * 0.3), x0 = (W - wv - wu - H * 0.08) / 2; x.textAlign = 'left'; x.fillText(u || '', x0 + wv + H * 0.08, y + H * 0.08, W * 0.3); x.font = '700 ' + H * (sub ? 0.60 : 0.74) + 'px ' + F; x.fillText(v, x0, y, W * 0.72); if (sub) { x.textAlign = 'center'; x.font = '600 ' + H * 0.29 + 'px ' + F; x.fillText(sub, W / 2, H * 0.82, W * 0.96); } }); return g; };
  /* a hand-crank generator: .turn(angle) (0 = arm up, clockwise seen by the student), .lamp(0…1) */
  A3.crank = (K, o) => {
    const g = K.group(o), r = o.arm; K.box([0.13, 0.075, 0.010], 'plastic', { in: g, at: [0, 0, 0.005], m: { color: '#2B3444' }, bevel: 0.003 }); K.box([0.092, 0.058, 0.085], 'plastic', { in: g, at: [0, 0.004, 0.052], m: { color: '#D9A62E', roughness: 0.4 }, bevel: 0.007 });
    K.cyl(0.030, 0.004, 'plastic', { in: g, at: [0, -0.0245, 0.087 - 0.012], dir: [0, -1, 0], m: { color: '#2B3444' } }); [-1, 1].forEach(q => [0.022, 0.082].forEach(z => K.cyl(0.0028, 0.002, 'steel', { in: g, at: [q * 0.038, -0.0252, z], dir: [0, -1, 0], seg: 16 })));
    for (let i = 0; i < 5; i++) K.box([0.030, 0.0008, 0.0022], 'rubber', { in: g, at: [0, 0.0335, 0.03 + i * 0.008], bevel: 0 });
    const c = K.group({ in: g, at: [0, -0.034, 0.087 - 0.0] }); K.cyl(0.0085, 0.014, 'steel', { in: c, at: [0, 0.006, 0], dir: [0, -1, 0] }); K.box([0.012, 0.0055, r + 0.012], 'steel', { in: c, at: [0, -0.008, r / 2], bevel: 0.002 }); K.cyl(0.0085, 0.030, 'plastic', { in: c, at: [0, -0.011, r], dir: [0, -1, 0], m: { color: '#B4322A' } });
    const l = K.sphere(0.005, 'gloss', { in: g, at: [0.034, -0.026, 0.052 - 0.016], m: { color: '#24462F', emissive: '#4CFF8A', emissiveIntensity: 0 }, seg: 18 }), gl = K.glow('#66FF9C', 0.05, { in: g, at: [0.034, -0.032, 0.036], alpha: 0 });
    g.turn = a => { c.rotation.y = a; }; g.lamp = v => { l.material.emissiveIntensity = 2.5 * v; gl.material.opacity = 0.8 * v; }; return g;
  };
  const foot = (K, g, w, d, c) => K.box([w, d, 0.010], 'plastic', { in: g, at: [0, 0, 0.005], m: { color: c || '#3B4654' }, bevel: 0.003 });
  /* an LED bulb of today: brass cap, white body with cooling fins, frosted dome with a ring of chips inside */
  A3.led = (K, o) => { const g = K.group(o); foot(K, g, 0.07, 0.06); K.cyl(0.013, 0.014, 'brass', { in: g, at: [0, 0, 0.010] }); K.lathe([[0, 0], [0.012, 0], [0.013, 0.004], [0.021, 0.026], [0.0225, 0.030], [0, 0.030]], 'plastic', { in: g, at: [0, 0, 0.024], m: { color: '#F1F0EC' } }); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; K.rod([0.0142 * Math.cos(a), 0.0142 * Math.sin(a), 0.030], [0.0222 * Math.cos(a), 0.0222 * Math.sin(a), 0.052], 0.0010, 'plastic', { in: g, m: { color: '#D3D1CA' }, seg: 6 }); }
    const b = K.lathe([[0.0215, 0], [0.0240, 0.010], [0.0225, 0.021], [0.0160, 0.031], [0.0080, 0.0355], [0, 0.0365]], 'plastic', { in: g, at: [0, 0, 0.054], m: { color: '#FBFAF4', emissive: '#FFF3D0', emissiveIntensity: 0, roughness: 0.55 } }), gl = K.glow('#FFF0C4', 0.17, { in: g, at: [0, -0.01, 0.070], alpha: 0 }), l = K.lamp('#FFE9BE', 0, { in: g, at: [0, -0.06, 0.09] }); g.set = v => { b.material.emissiveIntensity = 1.15 * v; gl.material.opacity = 0.6 * v; l.intensity = 0.035 * v; }; return g; };
  A3.buzzer = (K, o) => { const g = K.group(o); foot(K, g, 0.07, 0.06); K.lathe([[0, 0], [0.024, 0], [0.026, 0.004], [0.026, 0.030], [0.022, 0.034], [0.006, 0.034], [0.005, 0.030], [0, 0.030]], 'plastic', { in: g, at: [0, 0.010, 0.045], dir: [0, -1, 0.12], m: { color: '#1C2026' } }); K.box([0.012, 0.012, 0.030], 'steel', { in: g, at: [0, 0.006, 0.022], bevel: 0.002 }); const c = K.cyl(0.0085, 0.0012, 'brass', { in: g, at: [0, -0.0225, 0.0495], dir: [0, -1, 0.12] }); g.set = (v, t) => { c.position.y = -0.0225 - 0.0010 * v * Math.sin(t * 60); }; return g; };
  A3.fan = (K, o) => { const g = K.group(o); foot(K, g, 0.07, 0.06); K.cyl(0.004, 0.055, 'steel', { in: g, at: [0, 0.012, 0.010] }); K.cyl(0.012, 0.034, 'steel', { in: g, at: [0, 0.026, 0.068], dir: [0, -1, 0] }); const h = K.group({ in: g, at: [0, -0.012, 0.068] }); K.lathe([[0, 0], [0.008, 0], [0.007, 0.006], [0, 0.009]], 'gloss', { in: h, dir: [0, -1, 0], m: { color: '#2E6FC4' } }); for (let i = 0; i < 3; i++) { const b = K.box([0.016, 0.0014, 0.036], 'gloss', { in: h, m: { color: '#3E86E0' }, bevel: 0.0006 }), a = i * TAU / 3; b.position.set(Math.sin(a) * 0.024, 0, Math.cos(a) * 0.024); b.rotation.set(0, a, 0); b.rotateZ(0.45); } const d = K.cyl(0.041, 0.0006, 'glass', { in: g, at: [0, -0.013, 0.068], dir: [0, -1, 0], bevel: 0, m: { opacity: 0.0, color: '#7FB2F0' } }); let a0 = 0, t0 = 0; g.set = (v, t) => { a0 += Math.min(0.1, Math.max(0, t - t0)) * 21 * v; t0 = t; h.rotation.y = a0; d.material.opacity = 0.22 * v; }; return g; };
  /* a weight hoisted by a motor over a pulley, drawn at o.scale beside a ruler at the same scale: .set(true rise in metres) */
  A3.hoist = (K, o) => { const g = K.group(o), H = o.h; K.box([0.075, 0.085, 0.012], 'castIron', { in: g, at: [0, 0, 0.006], bevel: 0.003 }); K.cyl(0.005, H, 'chrome', { in: g, at: [0, 0.028, 0.010] }); K.box([0.012, 0.050, 0.012], 'castIron', { in: g, at: [0, 0.008, H - 0.004], bevel: 0.002 }); K.cyl(0.013, 0.007, 'brass', { in: g, at: [0, -0.012, H - 0.018], dir: [0, -1, 0] }); K.cyl(0.012, 0.032, 'steel', { in: g, at: [0, 0.052, 0.045], dir: [0, -1, 0] });
    const w = K.group({ in: g, at: [0.013, -0.015, 0.012] }); K.lathe([[0, 0], [0.021, 0], [0.022, 0.002], [0.022, 0.036], [0.021, 0.038], [0.006, 0.038], [0.004, 0.046], [0, 0.046]], 'castIron', { in: w }); const t = K.screen(0.026, 0.013, { in: w, at: [0, -0.0225, 0.019], rot: [Math.PI / 2, 0, 0], px: 200, lit: false, clear: true }); t.paint(o.kg, (x, W, Hh) => { x.fillStyle = '#F2EFE6'; x.font = '700 ' + Hh * 0.8 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.kg + ' kg', W / 2, Hh * 0.55); });
    const c = K.cyl(0.0007, 1, 'paper', { in: g, at: [0.013, -0.015, 0.05], bevel: 0, m: { color: '#EDE7D6' }, seg: 8 }), r = K.screen(0.026, H - 0.05, { in: g, at: [-0.026, -0.006, 0.012 + (H - 0.05) / 2], rot: [Math.PI / 2, 0, 0], px: 80, lit: false }); r.paint('r', (x, W, Hh) => { x.fillStyle = '#F4F1E6'; x.fillRect(0, 0, W, Hh); x.fillStyle = x.strokeStyle = INK; x.lineWidth = 3; x.font = '700 ' + W * 0.42 + 'px ' + F; x.textAlign = 'left'; x.textBaseline = 'middle'; for (let i = 0; i * 0.05 * o.scale < H - 0.055; i++) { const y = Hh - (i * 0.05 * o.scale) / (H - 0.05) * Hh; x.beginPath(); x.moveTo(0, y); x.lineTo(W * (i % 2 ? 0.25 : 0.45), y); x.stroke(); if (i && i % 2 === 0) x.fillText(String(i * 5), W * 0.50, y); } });
    g.set = rise => { const z = rise * o.scale; w.position.z = 0.012 + z; const z0 = 0.056 + z; c.position.z = z0; c.scale.z = Math.max(0.001, H - 0.018 - z0); }; return g; };
  A3.cell = (K, o) => { const g = K.group(o); foot(K, g, 0.085, 0.06); K.cyl(0.019, 0.066, 'plastic', { in: g, at: [-0.035, 0.004, 0.032], dir: [1, 0, 0], m: { color: '#24303E' } }); K.cyl(0.0192, 0.022, 'plastic', { in: g, at: [0.010, 0.004, 0.032], dir: [1, 0, 0], m: { color: '#2F9E5B' } }); K.cyl(0.007, 0.004, 'steel', { in: g, at: [0.031, 0.004, 0.032], dir: [1, 0, 0] }); const s = K.screen(0.046, 0.012, { in: g, at: [0, -0.0306, 0.0052], rot: [Math.PI / 2, 0, 0], px: 256 }); g.set = u => s.paint(Math.round(u * 20), (x, W, H) => { x.fillStyle = '#081411'; x.fillRect(0, 0, W, H); for (let i = 0; i < 10; i++) { x.fillStyle = i < u * 10 - 1e-6 ? '#7CF0B0' : '#1E3029'; x.fillRect(W * (0.03 + i * 0.095), H * 0.16, W * 0.075, H * 0.68); } }); return g; };
  A3.plate = (K, o) => { const g = K.group(o); foot(K, g, 0.075, 0.06); [-1, 1].forEach(q => K.cyl(0.003, 0.022, 'ceramic', { in: g, at: [q * 0.022, 0, 0.010] })); const p = K.box([0.062, 0.046, 0.003], 'steel', { in: g, at: [0, 0, 0.034], bevel: 0.0008, m: { emissive: '#FF4A12', emissiveIntensity: 0 } }); void p; const s = K.screen(0.060, 0.020, { in: g, at: [0, 0.020, 0.052], rot: [Math.PI / 2 - 0.25, 0, 0], px: 300 }); K.box([0.066, 0.006, 0.025], 'plastic', { in: g, at: [0, 0.0245, 0.052], rot: [-0.25, 0, 0], m: { color: '#1C2026' }, bevel: 0.002 }); const h = K.glow('#FF8A3C', 0.10, { in: g, at: [0, -0.01, 0.045], alpha: 0 }); g.set = (T, u) => { h.material.opacity = 0.55 * clamp(u, 0, 1); s.paint(T.toFixed(1), (x, W, H) => { x.fillStyle = '#081411'; x.fillRect(0, 0, W, H); x.fillStyle = '#FFB27A'; x.font = '600 ' + H * 0.72 + 'px "IBM Plex Mono",monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(T.toFixed(1) + ' °C', W / 2, H * 0.55); }); }; return g; };

  /* turn an extrusion so that its outline stands across the bench and its length runs along +x */
  const lieX = (K, b) => b.quaternion.setFromRotationMatrix(new K.T.Matrix4().makeBasis(new K.T.Vector3(0, 1, 0), new K.T.Vector3(0, 0, 1), new K.T.Vector3(1, 0, 0)));
  /* an air track: a hollow triangular beam full of small holes, on feet, with its blower hose */
  A3.airtrack = (K, o) => { const g = K.group(), L = o.x1 - o.x0, z = o.z, b = K.extrude([[-0.034, -0.030], [0.034, -0.030], [0.034, -0.024], [0.003, 0.004], [-0.003, 0.004], [-0.034, -0.024]], L, 'aluminium', { in: g, at: [o.x0, 0, z], bevel: 0.0008, m: { color: '#8E98A3', roughness: 0.62, metalness: 0.35 } }); lieX(K, b); const n = 60, h = K.swarm(n, 0.0011, 'matt', { m: { color: '#22262C' }, cast: false, seg: 8 }); for (let i = 0; i < n; i++) h.at(i, o.x0 + 0.02 + (L - 0.04) * i / (n - 1), -0.0172, z - 0.0092); h.done(n);
    [o.x0 + 0.10, o.x1 - 0.12].forEach(x => { K.box([0.030, 0.13, 0.012], 'castIron', { in: g, at: [x, 0, 0.006], bevel: 0.003 }); K.box([0.022, 0.03, z - 0.038], 'castIron', { in: g, at: [x, 0, (z - 0.030) / 2 + 0.004], bevel: 0.002 }); }); K.tube([[o.x0 + 0.004, 0, z - 0.015], [o.x0 - 0.05, 0.01, z - 0.015], [o.x0 - 0.09, 0.10, 0.05], [o.x0 - 0.06, 0.26, 0.022]], 0.013, 'rubber', { in: g, m: { color: '#4A5561' } }); return g; };
  /* a glider astride the track, with a flag and slotted masses; its nose points along +x */
  A3.glider = (K, o) => { const g = K.group({ at: [0, 0, o.z] }), hf = [[-0.048, -0.030], [-0.044, -0.031], [0, 0.0085], [0.044, -0.031], [0.048, -0.030], [0.004, 0.0125], [-0.004, 0.0125]]; const b = K.extrude(hf, 0.11, 'gloss', { in: g, at: [-0.055, 0, 0], m: { color: '#B02E1E', roughness: 0.75, clearcoat: 0 }, bevel: 0.0006 }); lieX(K, b); K.box([0.030, 0.0012, 0.045], 'matt', { in: g, at: [0, 0, 0.034], m: { color: '#14171C' }, bevel: 0 }); K.cyl(0.0085, 0.012, 'steel', { in: g, at: [0.050, 0, 0.004], dir: [1, 0, 0] });
    const k = Math.round((o.m - 0.2) / 0.1 + 1e-6); for (let i = 0; i < k; i++) [-1, 1].forEach(q => { K.cyl(0.014, 0.0045, 'brass', { in: g, at: [-0.030, q * (0.026 + 0.0048 * i), -0.006], dir: [0, q, 0.75] }); }); if (o.text) { const t = K.screen(0.058, 0.020, { in: g, at: [0.024, -0.0262, -0.0070], rot: [Math.atan2(0.0395, 0.044), 0, 0], px: 300, lit: false, clear: true }); t.paint(o.text, (x, W, H) => { x.fillStyle = '#FFFFFF'; x.font = '700 ' + H * 0.86 + 'px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(o.text, W / 2, H * 0.54, W); }); } return g; };
  A3.pusher = (K, o) => { const g = K.group(o); K.box([0.060, 0.060, 0.050], 'plastic', { in: g, at: [-0.045, 0, 0.010], m: { color: '#2B3444' }, bevel: 0.004 }); const r = K.group({ in: g }); K.cyl(0.0045, 0.055, 'chrome', { in: r, at: [-0.055, 0, 0.004], dir: [1, 0, 0] }); K.cyl(0.013, 0.005, 'rubber', { in: r, at: [0, 0, 0.004], dir: [1, 0, 0] }); K.box([0.030, 0.050, o.at[2] - 0.016], 'castIron', { in: g, at: [-0.045, 0, -(o.at[2]) / 2 - 0.006], bevel: 0.003 }); g.set = x => { r.position.x = x; }; return g; };
  A3.gate = (K, o) => { const g = K.group(o), z = o.z; K.box([0.050, 0.05, 0.010], 'castIron', { in: g, at: [0, 0.075, 0.005], bevel: 0.003 }); K.cyl(0.0045, z + 0.085, 'chrome', { in: g, at: [0, 0.075, 0.008] }); K.box([0.022, 0.125, 0.014], 'plastic', { in: g, at: [0, 0.018, z + 0.082], m: { color: '#22272F' }, bevel: 0.003 }); [-0.036, 0.070].forEach(y => K.box([0.022, 0.014, 0.060], 'plastic', { in: g, at: [0, y, z + 0.052], m: { color: '#22272F' }, bevel: 0.003 })); const l = K.beam('#FF4A3A', 0.0010, { in: g }).set([0, -0.030, z + 0.040], [0, 0.064, z + 0.040]).power ? null : null; void l; const s = K.sphere(0.0035, 'gloss', { in: g, at: [0, -0.043, z + 0.082], m: { color: '#4A1512', emissive: '#FF3A1E', emissiveIntensity: 0.6 }, seg: 14 }); g.set = on => { s.material.emissiveIntensity = on ? 3 : 0.5; }; return g; };
  /* a block of clay cut in half, so the dent shows in its side: .set(depth). lie: the same block laid out on the bench */
  A3.clay = (K, o) => { const g = K.group(o), L = 0.075, W = 0.034, H = 0.044, R = 0.0092, T = K.T, m = K.mat('matt', { color: '#7C8F6B', roughness: 0.95, bumpMap: K.tex.grainBump(), bumpScale: 0.7, side: T.DoubleSide }), z0 = o.lie ? H / 2 : 0.016; let last = -1, parts = []; const f = K.group({ in: g });
    g.set = d => { if (Math.abs(d - last) < 1e-5) return; last = d; parts.forEach(x => { x.geometry.dispose(); f.remove(x); }); parts = []; const S = new T.Shape(), n = 14; S.moveTo(0, -H / 2); S.lineTo(L, -H / 2); S.lineTo(L, H / 2); S.lineTo(0, H / 2); if (d > 0.0004) { const e = Math.min(R, d), rim = Math.min(0.004, d * 0.4); S.lineTo(-rim, R + 0.004); S.lineTo(0.0005, R); S.lineTo(d - e, R); for (let i = 0; i <= n; i++) { const a = Math.PI / 2 - i / n * Math.PI; S.lineTo(d - e + e * Math.cos(a), R * Math.sin(a)); } S.lineTo(0.0005, -R); S.lineTo(-rim, -R - 0.004); } S.closePath(); const G = new T.ExtrudeGeometry(S, { depth: W, bevelEnabled: false }); G.rotateX(Math.PI / 2); const b = new T.Mesh(G, m); b.position.set(0, o.lie ? W / 2 : W * 0.5, o.up ? 0 : z0); b.castShadow = b.receiveShadow = true; f.add(b); parts.push(b); };
    if (o.up) { f.rotation.y = Math.PI / 2; f.position.z = L; K.box([H, 0.0016, L], 'gloss', { in: g, at: [0, 0.005 - W / 2, L / 2], m: { color: '#FF9A3C', emissive: '#FF7A1C', emissiveIntensity: 0.35 }, bevel: 0 }); }      // on end, a bright board behind: the dent reads as a bar
    g.set(0); return g; };

  /* a pile-driver: a weight on two guide rods over a wooden block. .set(z) puts the weight's foot at height z */
  A3.pile = (K, o) => { const g = K.group(o), h = o.h, sp = 0.075; K.box([0.24, 0.17, 0.014], 'castIron', { in: g, at: [0, 0, 0.007], bevel: 0.004 }); K.box([0.085, 0.085, o.block - 0.014], 'wood', { in: g, at: [0, 0, (o.block + 0.014) / 2], bevel: 0.003 }); [-1, 1].forEach(q => K.cyl(0.0055, h, 'chrome', { in: g, at: [q * sp, 0.012, 0.010] })); K.box([sp * 2 + 0.036, 0.030, 0.018], 'castIron', { in: g, at: [0, 0.012, h], bevel: 0.003 });
    const w = K.group({ in: g }), r = 0.012 + 0.022 * Math.cbrt(o.m), H = 0.075; K.lathe([[0, 0], [r * 0.45, 0], [r * 0.5, 0.004], [r * 0.5, 0.010], [r, 0.014], [r, H - 0.002], [r - 0.002, H], [0, H]], o.m < 0.45 ? 'brass' : 'castIron', { in: w }); K.box([sp * 2 + 0.022, 0.014, 0.014], 'steel', { in: w, at: [0, 0.012, H * 0.62], bevel: 0.002 }); [-1, 1].forEach(q => K.cyl(0.0095, 0.026, 'brass', { in: w, at: [q * sp, 0.012, H * 0.62 - 0.013] }));
    const sc = K.screen(0.040, h - o.block - 0.10, { in: g, at: [sp + 0.040, 0.006, o.block + 0.075 + (h - o.block - 0.10) / 2], rot: [Math.PI / 2, 0, 0], px: 90, lit: false }), Ls = h - o.block - 0.10; sc.paint('s', (x, W, Hh) => { x.fillStyle = '#F4F1E6'; x.fillRect(0, 0, W, Hh); x.fillStyle = x.strokeStyle = INK; x.lineWidth = 3; x.font = '700 ' + W * 0.50 + 'px ' + F; x.textAlign = 'left'; x.textBaseline = 'middle'; for (let c = 0; c <= Ls * 100; c += 2) { const y = Hh - c / 100 / Ls * Hh, b = c % 10 === 0; x.beginPath(); x.moveTo(0, y); x.lineTo(W * (b ? 0.36 : 0.2), y); x.stroke(); if (b) x.fillText(String(c), W * 0.40, clamp(y, W * 0.25, Hh - W * 0.25)); } });
    const cord = o.band ? null : K.cyl(0.0010, 1, 'paper', { in: g, at: [0, 0.012, 0], bevel: 0, m: { color: '#E7DFC8' }, seg: 8 }), bands = o.band ? [-1, 1].map(q => K.cyl(0.0034, 1, 'gloss', { in: g, at: [q * 0.052, -0.004, 0.02], bevel: 0, m: { color: '#C8412F' }, seg: 14 })) : [];
    g.set = z => { w.position.z = z; if (cord) { cord.position.z = z + H; cord.scale.z = Math.max(0.001, h - z - H); } bands.forEach(b => { const l = z + H * 0.55 - 0.02, k = Math.sqrt(0.26 / Math.max(0.1, l)); b.scale.set(k, k, l); }); }; return g; };
  A3.nail = (K, o) => { const g = K.group(o), s = K.cyl(0.0026, 1, 'steel', { in: g, bevel: 0, seg: 16 }), h = K.lathe([[0, 0], [0.0062, 0], [0.0070, 0.0010], [0.0066, 0.0024], [0, 0.0026]], 'steel', { in: g, seg: 24 }); g.set = d => { const e = Math.max(0.0005, 0.075 - d); s.scale.z = e; h.position.z = e; }; g.set(0); return g; };

  /* a solar panel on a tilting frame: .tilt(radians), .face is the group that turns */
  A3.solar = (K, o) => { const g = K.group(o), w = o.w, h = o.h, f = K.group({ in: g, at: [0, 0, o.z] }); K.box([w, h, 0.018], 'aluminium', { in: f, bevel: 0.003 }); const s = K.screen(w * 0.95, h * 0.93, { in: f, at: [0, 0, 0.0096], px: 800, lit: false, rough: 0.12 }); s.paint('p', (x, W, H) => { x.fillStyle = '#0E1B3A'; x.fillRect(0, 0, W, H); const nx = 6, ny = 4, a = W / nx, b = H / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const q = x.createLinearGradient(i * a, j * b, (i + 1) * a, (j + 1) * b); q.addColorStop(0, '#1B3270'); q.addColorStop(1, '#0C1836'); x.fillStyle = q; x.beginPath(); x.roundRect(i * a + 4, j * b + 4, a - 8, b - 8, 14); x.fill(); x.strokeStyle = 'rgba(210,220,240,.65)'; x.lineWidth = 2; [0.33, 0.67].forEach(u => { x.beginPath(); x.moveTo(i * a + 4, (j + u) * b); x.lineTo((i + 1) * a - 4, (j + u) * b); x.stroke(); }); } });
    [-1, 1].forEach(q => { K.rod([q * w * 0.42, 0, 0], [q * w * 0.42, 0, o.z], 0.010, 'steel', { in: g }); K.box([0.05, 0.16, 0.012], 'steel', { in: g, at: [q * w * 0.42, 0, 0.004], bevel: 0.003 }); K.cyl(0.016, 0.020, 'castIron', { in: g, at: [q * w * 0.42 - 0.01, 0, o.z], dir: [1, 0, 0] }); }); g.face = f; g.tilt = a => { f.rotation.x = a; }; return g; };
  /* a wine glass on a stand: .break(t) throws its pieces outward for t seconds after the blow */
  A3.goblet = (K, o) => { const g = K.group(o), prof = [[0, 0], [0.034, 0.0005], [0.035, 0.0018], [0.012, 0.0040], [0.0042, 0.012], [0.0036, 0.060], [0.0050, 0.072], [0.020, 0.084], [0.034, 0.108], [0.037, 0.135], [0.0325, 0.168], [0.0316, 0.168], [0.0360, 0.135], [0.0330, 0.109], [0.0190, 0.0855], [0, 0.079]], w = K.lathe(prof, 'glass', { in: g, order: 5, m: { opacity: 0.16, color: '#E6F4FA', userData: { rim: 0.95 } }, seg: 64 }); K.tube(Array.from({ length: 28 }, (_, i) => [0.0322 * Math.cos(i / 28 * TAU), 0.0322 * Math.sin(i / 28 * TAU), 0.168]), 0.0008, 'glass', { in: g, closed: true, steps: 80, seg: 6, order: 6, m: { opacity: 0.6 } });
    const juice = K.lathe([[0, 0.0800], [0.0175, 0.0865], [0.0310, 0.1090], [0.0338, 0.1300], [0.0338, 0.1306], [0, 0.1306]], 'gloss', { in: g, order: 4, m: { color: '#FF8A1E', roughness: 0.25, emissive: '#F07E1A', emissiveIntensity: 0.45 }, seg: 48 }), dr = K.swarm(60, 0.0042, 'gloss', { in: g, m: { color: '#F07E1A' }, seg: 10 }); dr.visible = false; void juice;
    const n = 46, T = K.T, sh = K.swarm(n, new T.TetrahedronGeometry(0.011).scale(1, 0.25, 1.3), 'glass', { in: g, order: 6, m: { opacity: 0.42, color: '#E6F4FA', userData: { rim: 0.9 } } }), q = new T.Quaternion(), e = new T.Euler(), H = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); }; sh.visible = false;
    g.break = t => { const on = t >= 0; g.children.forEach(c => { if (c !== sh && c !== dr) c.visible = !on; }); sh.visible = dr.visible = on; if (!on) return; for (let i = 0; i < 60; i++) { const a = H(i, 11) * TAU, vx = -0.35 - 1.1 * H(i, 13) + 0.3 * Math.cos(a), vy = 0.5 * Math.sin(a), vz = 1.0 * H(i, 14), z0 = 0.09 + 0.04 * H(i, 12), fl = o.floor == null ? -0.2 : o.floor, tt = Math.min(t, (vz + Math.sqrt(vz * vz + 2 * 9.81 * (z0 - fl))) / 9.81), zz = z0 + vz * tt - 4.905 * tt * tt; dr.at(i, 0.02 * Math.cos(a) + vx * tt, 0.02 * Math.sin(a) + vy * tt, Math.max(fl + 0.002, zz), 0.5 + 0.9 * H(i, 15)); } dr.done(60); for (let i = 0; i < n; i++) { const a = H(i, 1) * TAU, z0 = 0.05 + 0.12 * H(i, 2), vx = -0.7 - 0.9 * H(i, 3) + 0.4 * Math.cos(a), vy = 0.7 * Math.sin(a), vz = 0.6 * H(i, 4), fl = o.floor == null ? -0.2 : o.floor, tt = Math.min(t, (vz + Math.sqrt(vz * vz + 2 * 9.81 * (z0 - fl))) / 9.81), zz = z0 + vz * tt - 4.905 * tt * tt; e.set(H(i, 5) * 6 + 9 * tt, H(i, 6) * 6 + 7 * tt, 0); q.setFromEuler(e); sh.at(i, 0.034 * Math.cos(a) + vx * tt, 0.034 * Math.sin(a) + vy * tt, Math.max(fl + 0.003, zz), 0.6 + 0.8 * H(i, 7), q); } sh.done(n); }; void w; return g; };
})();
