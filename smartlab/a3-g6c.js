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
      p.paint('t', (x, W, H) => { const u = v => ((X(v) - (px0 + px1) / 2) / (w * 0.53) + 0.5) * W; x.fillStyle = x.strokeStyle = INK; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 ' + H * 0.17 + 'px ' + F; x.fillText(o.title, W / 2, H * 0.90, W * 0.9);
        for (let v = 0; v <= o.max + 1e-9; v += o.small || o.step) { const big = Math.abs(v / o.step - Math.round(v / o.step)) < 1e-6; x.lineWidth = big ? 5 : 3; x.beginPath(); x.moveTo(u(v), H * 0.46); x.lineTo(u(v), H * (big ? 0.56 : 0.52)); x.stroke(); if (big) { x.font = '700 ' + H * 0.19 + 'px ' + F; x.fillText(String(v), u(v), H * 0.67); } } });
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
})();
