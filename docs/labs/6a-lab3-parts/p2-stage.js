
  /* ============================================================
     THE STAGE — drawn in GL3 (docs/GL3_GUIDE.md)
     ============================================================ */
  const kit = () => window.KITMS, SANS = '"IBM Plex Sans",sans-serif', BG = '#10161F';
  const text = (x, s, a, b, font, col, al) => { x.font = font; x.fillStyle = col; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  const h1 = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const is = v => S => S.p.setup === v;

  /* ---------------- links: two slabs of the world, 71 cubes in each ---------------- */
  const LK = { cx: { mine: -1.06, real: 1.06 }, W: 1.90, D: 0.80, H: 0.50, a: 0.066, N: 90 };
  /* where a cube stands in each store, from the middle of its slab: x, y, z */
  const LSLOT = {
    ground: i => [-0.910 + (i % 10) * 0.0685, -0.412, 0.075 + Math.floor(i / 10) * 0.0685],
    forest: i => [-0.26 + (i % 8) * 0.066, -0.33 + Math.floor(i / 8) * 0.075, 0.532],
    land: i => [-0.222 + (i % 7) * 0.0735, -0.412, 0.42 - Math.floor(i / 7) * 0.0735],
    sea: i => [0.345 + (i % 7) * 0.088, -0.355, 0.086 + Math.floor(i / 7) * 0.088],
    air: i => [-0.495 + (i % 12) * 0.090, -0.12, 1.270 - Math.floor(i / 12) * 0.090]
  };
  /* one slab's cubes: which store each is in, its place there, and its flight there. The counts are the model's; which cube goes is drawn */
  function cubesStart(job) { const e = job.anchors[job.anchors.length - 1], c = []; for (let i = 0; i < e.n; i++) c.push({ st: i < e.ground ? 'ground' : 'forest', k: i < e.ground ? i : i - e.ground, t0: -9, from: null }); c.g0 = e.ground; c.f0 = e.n - e.ground; return c; }
  function cubesMove(C, n, t, r) {                                // n: slabAt(...).cubes
    const count = s => C.filter(c => c.st === s).length, free = s => { const u = new Set(C.filter(c => c.st === s).map(c => c.k)); let k = 0; while (u.has(k)) k++; return k; };
    const go = (from, to) => { const L0 = C.filter(c => c.st === from); if (!L0.length) return false; const c = from === 'air' ? L0[Math.floor(r() * L0.length)] : L0.reduce((a, b) => (from === 'ground' ? b.k > a.k : b.k < a.k) ? b : a); c.from = { st: c.st, k: c.k }; c.k = free(to); c.st = to; c.t0 = t; return true; };
    let g = 0; const want = { ground: C.g0 - n.ground, forest: C.f0 - n.forest };
    ['ground', 'forest'].forEach(s => { while (count(s) > want[s] && g++ < 200) if (!go(s, 'air')) break; });
    ['sea', 'land'].forEach(s => { while (count(s) < n[s] && g++ < 400) if (!go('air', s)) break; while (count(s) > n[s] && g++ < 600) if (!go(s, 'air')) break; });
  }
  const FLY = 0.9;                                                // s a cube is on its way
  function cubeAt(c, t) {
    const b = LSLOT[c.st](c.k); if (!c.from || t - c.t0 >= FLY) return b;
    const a = LSLOT[c.from.st](c.from.k), u = ease((t - c.t0) / FLY), chim = c.from.st === 'ground', top = Math.max(a[2], b[2]) + 0.05;
    if (chim) { const m = [-0.70, 0.05, 0.98]; if (u < 0.5) { const v = u * 2; return [a[0] + (m[0] - a[0]) * v, a[1] + (m[1] - a[1]) * v, a[2] + (m[2] - a[2]) * v]; } const v = u * 2 - 1; return [m[0] + (b[0] - m[0]) * v, m[1] + (b[1] - m[1]) * v, m[2] + (b[2] - m[2]) * v + 0.10 * Math.sin(v * Math.PI)]; }
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.12 * Math.sin(u * Math.PI), a[2] + (b[2] - a[2]) * u + (top - Math.max(a[2], b[2])) * Math.sin(u * Math.PI)];
  }
  const YX = (y, one) => (one ? -0.94 : -2.00) + (y - 1850) / 173 * 1.86;                // the year rail, along the front of the student's slab
  function strataFace(x, w, h) {                                  // the cut face of the land: turf, soil, clay, rock and the seam
    const X = u => u * w, Z = z => h - z / LK.H * h, n = (a, b) => h1(a * 13.1 + b * 71.7);
    const band = (z0, z1, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, Z(z1(0))); for (let i = 0; i <= 60; i++) x.lineTo(X(i / 60), Z(z1(i / 60))); for (let i = 60; i >= 0; i--) x.lineTo(X(i / 60), Z(z0(i / 60))); x.fill(); };
    const wv = (a, b, f, q) => u => a + b * Math.sin(u * f + q); band(() => 0, () => 0.5, '#7C6A58'); band(wv(0.045, 0.004, 9, 1), wv(0.375, 0.006, 8, 2), '#4B443C'); band(wv(0.375, 0.006, 8, 2), wv(0.445, 0.006, 11, 0), '#A9825A'); band(wv(0.445, 0.006, 11, 0), () => 0.489, '#5B4029'); band(() => 0.485, () => 0.5, '#5E7D3C');
    x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#8A7762'; x.fillRect(X(0.565), 0, X(0.5), h); x.fillStyle = '#8A6A48'; x.fillRect(X(0.565), Z(0.489), X(0.5), Z(0.02) - Z(0.489)); x.fillStyle = '#5E7D3C'; x.fillRect(X(0.565), 0, X(0.5), Z(0.485)); x.restore();
    for (let i = 0; i < 2600; i++) { const a = n(i, 1), b = n(i, 2), s = 1 + 3.5 * n(i, 3); x.fillStyle = n(i, 4) > 0.5 ? 'rgba(255,240,215,.13)' : 'rgba(20,12,6,.18)'; x.fillRect(a * w, h * (0.04 + b * 0.96), s * 1.6, s); }
    for (let i = 0; i < 90; i++) { const a = 0.58 + 0.40 * n(i, 7); x.strokeStyle = 'rgba(226,205,170,.35)'; x.lineWidth = 1.5; x.beginPath(); let px = X(a), pz = Z(0.485); x.moveTo(px, pz); for (let k = 0; k < 5; k++) { px += (n(i, k + 9) - 0.5) * 16; pz += 14 + 10 * n(i, k + 19); x.lineTo(px, pz); } x.stroke(); }
  }
  function slabBuild(K, name, one) {                                   // one slab of the world, with its cubes; returns what moves
    const T = K.T, g = K.group({ at: one ? [0, name === 'mine' ? 0 : 0.35, name === 'mine' ? 0 : 1.62] : [LK.cx[name], 0, 0] }), I = { in: g }, W = LK.W, D = LK.D, H = LK.H, sx = 0.27, A = (o, at) => Object.assign({ in: g, at }, o);
    // the plinth, the land block with its painted face, the sea basin
    K.box([W + 0.10, D + 0.12, 0.055], 'wood', A({}, [0, 0, -0.028])); const lw = W / 2 + sx; K.box([lw, D - 0.004, H - 0.004], 'matt', A({ bevel: 0, m: { color: '#6B5742' } }, [-W / 2 + lw / 2, 0.002, H / 2])); K.box([lw, D, 0.012], 'matt', A({ bevel: 0.002, m: { color: '#5F7F3E', roughness: 1 } }, [-W / 2 + lw / 2, 0, H - 0.004]));
    const face = K.screen(lw, H, A({ rot: [Math.PI / 2, 0, 0], px: 1500, lit: false, rough: 0.95 }, [-W / 2 + lw / 2, -D / 2 - 0.001, H / 2])); face.paint('strata', strataFace);
    const sw = W / 2 - sx, scx = sx + sw / 2; K.box([sw, D, 0.05], 'matt', A({ bevel: 0, m: { color: '#C9B68E', roughness: 1 } }, [scx, 0, 0.025])); K.box([sw - 0.006, D - 0.012, H - 0.085], 'liquid', A({ bevel: 0, order: 3, cast: false, m: { color: '#2C86C4', opacity: 0.42, side: T.FrontSide } }, [scx, 0, 0.05 + (H - 0.085) / 2])); const top = K.water(sw - 0.006, D - 0.012, A({ ripple: 0.004, m: { color: '#2F8FCB', opacity: 0.72 } }, [scx, 0, H - 0.034]));
    for (let i = 0; i < 9; i++) K.sphere(0.018 + 0.02 * h1(i), 'stone', A({ seg: 12, m: { color: '#8D8776' } }, [sx + 0.05 + sw * 0.9 * h1(i + 30), -0.05 + 0.4 * h1(i + 50), 0.055]));
    // the air: a clear box with thin steel edges, open to the eye
    const zt = 1.36, e = 0.0035; K.box([W, D, zt - H], 'glass', A({ bevel: 0, order: 6, cast: false, m: { color: '#DCEFFA', opacity: 0.05, side: T.FrontSide } }, [0, 0, (zt + H) / 2])); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.rod([a * W / 2, b * D / 2, H], [a * W / 2, b * D / 2, zt], e, 'steel', I)); [-1, 1].forEach(b => { K.rod([-W / 2, b * D / 2, zt], [W / 2, b * D / 2, zt], e, 'steel', I); K.rod([b * W / 2, -D / 2, zt], [b * W / 2, D / 2, zt], e, 'steel', I); });
    // the power station, over its mine
    const px = -0.70, con = { color: '#CFC9BE', roughness: 0.9 }; [[-0.12, 0.20], [0.10, 0.24]].forEach(([a, b]) => K.lathe([[0.085, 0], [0.066, 0.10], [0.058, 0.17], [0.064, 0.24], [0.060, 0.24], [0.054, 0.17], [0.062, 0.10], [0.080, 0]], 'matt', A({ seg: 48, m: Object.assign({ side: T.DoubleSide }, con) }, [px + a, b, H]))); K.box([0.26, 0.13, 0.12], 'matt', A({ m: { color: '#8C9299' } }, [px + 0.02, 0.05, H + 0.06])); K.box([0.27, 0.05, 0.02], 'matt', A({ m: { color: '#5F666E' } }, [px + 0.02, 0.05, H + 0.13])); const win = K.screen(0.24, 0.05, A({ rot: [Math.PI / 2, 0, 0], px: 256 }, [px + 0.02, -0.0162, H + 0.07])); win.paint('w', (x, w, h) => { x.fillStyle = '#4A5058'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = i % 4 === 2 ? '#8A7A50' : '#FFE1A0'; x.fillRect(8 + i * 27, 12, 17, h - 24); } });
    K.lathe([[0.020, 0], [0.014, 0.42], [0.010, 0.42], [0.012, 0]], 'matt', A({ seg: 28, m: Object.assign({ side: T.DoubleSide }, con) }, [px, 0.05, H])); [0.30, 0.38].forEach(z => K.cyl(0.0166 - 0.006 * (z - 0.3), 0.02, 'matt', A({ m: { color: '#B5392C' } }, [px, 0.05, H + z])));
    const hx = -0.42; [[-0.035, -0.03], [0.035, -0.03], [0.035, 0.03], [-0.035, 0.03]].forEach(([a, b]) => K.rod([hx + a, -0.20 + b, H], [hx + a * 0.3, -0.20 + b * 0.3, H + 0.17], 0.0035, 'castIron', I)); const wh = K.mesh(new T.TorusGeometry(0.028, 0.0035, 8, 30), 'castIron', A({}, [hx, -0.20, H + 0.18])); wh.rotation.x = Math.PI / 2; K.box([0.09, 0.07, 0.04], 'wood', A({}, [hx + 0.08, -0.18, H + 0.02]));
    // forest: a third of the trees go as the cubes that came from forests go
    const nt = 60, tk = K.swarm(nt, new T.CylinderGeometry(0.0045, 0.006, 0.05, 7).rotateX(Math.PI / 2), 'matt', Object.assign({ m: { color: '#5A4330' } }, I)), cg = new T.IcosahedronGeometry(0.036, 2), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const v = [cp.getX(i), cp.getY(i), cp.getZ(i)], q = 1 + 0.20 * Math.sin(v[0] * 210 + 1) * Math.sin(v[1] * 190) + 0.12 * Math.sin(v[2] * 260); cp.setXYZ(i, v[0] * q, v[1] * q, v[2] * q * 1.18); } cg.computeVertexNormals(); const cr = K.swarm(nt, cg, 'leaf', Object.assign({ m: { color: '#FFFFFF', roughness: 0.95 } }, I)), stp = K.swarm(nt, new T.CylinderGeometry(0.006, 0.007, 0.010, 8).rotateX(Math.PI / 2), 'matt', Object.assign({ m: { color: '#B08A5C' } }, I)), tp = []; for (let i = 0; i < nt; i++) { const r = Math.floor(i / 12), c = i % 12; tp.push([-0.27 + c * 0.047 + 0.02 * (h1(i) - 0.5) + (r % 2) * 0.02, -0.055 + r * 0.095 + 0.03 * (h1(i + 90) - 0.5), 0.8 + 0.5 * h1(i + 40)]); cr.tint(i, ['#3F6B2E', '#4C7A34', '#5B8A3C', '#35602C'][i % 4]); }
    const order = tp.map((_, i) => i).sort((a, b) => h1(a + 7) - h1(b + 7));
    const cube = K.box([LK.a, LK.a, LK.a], 'plastic', { bevel: 0.005 }), cgeo = cube.geometry; cube.visible = false; const cu = K.swarm(LK.N, cgeo, 'plastic', Object.assign({ m: { color: '#FFFFFF', roughness: 0.42 } }, I)); for (let i = 0; i < LK.N; i++) cu.tint(i, '#15171B');
    // the glass lid of the sea, on two rails
    const lid = name === 'mine' ? K.group(A({}, [0, 0, 0])) : null; if (lid) { K.box([sw + 0.02, D + 0.02, 0.012], 'glass', { in: lid, order: 5, m: { color: '#BFE6FF', opacity: 0.38 } }); [[-1, 0], [1, 0]].forEach(([a]) => K.box([0.010, D + 0.03, 0.018], 'steel', { in: lid, at: [a * (sw / 2 + 0.008), 0, 0] })); K.box([0.12, 0.016, 0.022], 'brass', { in: lid, at: [0, -D / 2 - 0.012, 0.004] }); }
    // name and counts on the plinth and the box
    const pl = K.screen(W, 0.100, A({ rot: [Math.PI / 2 - 0.45, 0, 0], px: 1600, lit: false }, [0, -D / 2 - 0.110, 0.008])), ap = K.screen(1.30, 0.100, A({ rot: [Math.PI / 2, 0, 0], px: 1300, lit: false }, [0, -D / 2 - 0.004, zt + 0.052]));
    const smoke = K.puffs(26, { in: g, size: 0.05, colour: '#8B8F96' });
    return { g, top, cu, lid, pl, ap, tk, cr, stp, tp, order, wh, smoke, scx, px, A0: [px, 0.05, H + 0.43] };
  }
  function slabShow(M, name, s, C, row, ppm, t, nar) {            // every frame: cubes, trees, lid, plates
    const lab = C, n = row.cubes, shown = lab.reduce((o, c) => { o[c.st]++; return o; }, { ground: 0, forest: 0, land: 0, sea: 0, air: 0 });
    lab.forEach((c, i) => { const q = cubeAt(c, t); M.cu.at(i, q[0], q[1], q[2]); }); M.cu.done(lab.length); M.top.step(t);
    const cut = Math.round(n.forest / Math.max(1, lab.f0) * 20); M.order.forEach((k, j) => { const q = M.tp[k], down = j < cut, z = LK.H; M.tk.at(k, q[0], q[1], z + 0.025 * q[2], down ? 0.0001 : q[2]); M.cr.at(k, q[0], q[1], z + 0.075 * q[2], down ? 0.0001 : q[2]); M.stp.at(k, q[0], q[1], z + 0.006, down ? 1 : 0.0001); }); M.tk.done(); M.cr.done(); M.stp.done(); M.wh.rotation.z = t * 1.2;
    if (M.lid) { const on = s.p.shut < SHUT_NEVER && s.ln.y >= s.p.shut; s._lid = s._lid == null ? (on ? 1 : 0) : s._lid; s._lid += ((on ? 1 : 0) - s._lid) * 0.35; if (Math.abs((on ? 1 : 0) - s._lid) < 0.01) s._lid = on ? 1 : 0; M.lid.position.set(M.scx + (1 - s._lid) * 0.02, (1 - s._lid) * (LK.D * 0.86), LK.H + 0.012 + (1 - s._lid) * 0.02); }
    M.pl.paint([name, shown.ground, shown.forest, shown.land, shown.sea, nar].join(), (x, w, h) => { x.fillStyle = name === 'mine' ? '#1F3B5C' : '#2B4631'; x.fillRect(0, 0, w, h); const f = Math.round(h * 0.74), it = (a, b, cx, col) => { text(x, a + ' ', cx, h / 2, '600 ' + Math.round(f * 0.9) + 'px ' + SANS, '#DDE7F2', 'right'); text(x, String(b), cx + 6, h / 2, '700 ' + f + 'px ' + SANS, col); }; it('coal, oil, gas', shown.ground, w * 0.27, '#FFFFFF'); it('soil and plants', shown.land, w * 0.665, '#B9F08C'); it('sea', shown.sea, w * 0.90, '#8FD6FF'); });
    M.ap.paint([name, shown.air, nar, !!t, Math.round(ppm)].join(), (x, w, h) => { x.fillStyle = name === 'mine' ? '#1F3B5C' : '#2B4631'; x.fillRect(0, 0, w, h); text(x, name === 'mine' ? 'YOUR EARTH' : 'THE REAL EARTH', 26, h / 2 + 3, '700 ' + Math.round(h * 0.60) + 'px ' + SANS, '#FFFFFF'); text(x, 'air', w * 0.60, h / 2 + 3, '600 ' + Math.round(h * 0.56) + 'px ' + SANS, '#DDE7F2', 'right'); text(x, String(shown.air), w * 0.615, h / 2 + 3, '700 ' + Math.round(h * 0.78) + 'px ' + SANS, '#FFD36B'); text(x, t ? ppm.toFixed(0) + ' ppm' : '', w - 26, h / 2 + 3, '600 ' + Math.round(h * 0.56) + 'px ' + SANS, '#DDE7F2', 'right'); });
    return shown;
  }
  function drawLinks(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, l = S.ln, nar = g.w < K0.NARROW, tiny = g.w < 480, A = window.A3_6A; S._tiny = tiny;
    const row0 = { cubes: { total: 71, out: 0, air: 0, sea: 0, land: 0, ground: 0, forest: 0 }, ppm: 285 }, now = l.now || { mine: row0, real: row0 };
    const sc = G.scene(S, 'links' + (tiny ? 'p' : ''), K => {
      K.lab({ w: tiny ? 3.4 : 6.4, d: 3.4, at: [0, -0.2, -0.056] }); const M = { mine: slabBuild(K, 'mine', tiny), real: slabBuild(K, 'real', tiny) }, Y = y => YX(y, tiny); if (tiny) { K.box([2.2, 1.05, 0.04], 'wood', { at: [0, 0.35, 1.545] }); [-1, 1].forEach(a => K.box([0.05, 0.9, 1.56], 'wood', { at: [a * 1.06, 0.42, 0.76] })); }
      // the year rail in front of the student's slab, with its printed scale
      K.rod([Y(1850) - 0.03, -1.02, 0.045], [Y(2023) + 0.03, -1.02, 0.045], 0.008, 'brass'); [1850, 2023].forEach(y => K.cyl(0.013, 0.05, 'brass', { at: [Y(y) + (y > 1900 ? 0.03 : -0.03), -0.70, 0] })); const sl = K.screen(1.98, 0.085, { at: [(Y(1850) + Y(2023)) / 2, -1.115, 0.000], rot: [0.55, 0, 0], px: 1800, lit: false }); sl.paint('y', (x, w, h) => { x.fillStyle = '#F4EFE2'; x.fillRect(0, 0, w, h); for (let y = 1850; y <= 2020; y += 10) { const a = w * (0.0303 + (y - 1850) / 173 * 0.9394), b = y % 50 === 0; x.fillStyle = '#222B36'; x.fillRect(a - 1.5, 0, b ? 4 : 2, b ? 22 : 13); if (b) text(x, String(y), a, 42, '700 34px ' + SANS, '#222B36', 'center'); } text(x, 'never', w * 0.972, 42, '700 30px ' + SANS, '#222B36', 'center'); });
      const ring = K.group(); K.mesh(new K.T.TorusGeometry(0.022, 0.006, 12, 36), 'gold', { in: ring }).rotation.y = Math.PI / 2; const hand = K.box([0.006, 0.03, 0.05], 'gloss', { m: { color: '#D8372F' } });
      const my = A.bigMeter(K, 'YEAR', { at: tiny ? [0.66, -1.30, -0.05] : [1.06, -1.22, -0.05], w: 0.50, h: 0.190, cap: 0.40 });
      return s => { const L1 = s.ln, N = L1.now || { mine: row0, real: row0 }, t = s.ta; ['mine', 'real'].forEach(k => { slabShow(M[k], k, s, L1.cu[k], N[k], N[k].ppm, t, nar); }); ring.position.set(Y(s.p.shut), -1.02, 0.045); hand.position.set(Y(clamp(L1.y, 1850, 2023)), -1.055, 0.035);
        my.show(String(Math.floor(L1.y + 1e-6)), '', '#8FD0FF'); };
    }, { focus: [0, 0, tiny ? 1.4 : 0.6], radius: 2.4, frame: tiny ? [[-0.98, -1.0, -0.10], [0.98, 0.3, 3.02]] : [[-1.88, -1.05, -0.02], [1.88, 0.0, 1.42]], view: { theta: -1.5708, phi: 0.20 } });
    G.draw(g, S, sc, { bg: BG }); G.handle(g, S, [YX(p.shut, tiny), -1.02, 0.045], 'shut', { r: tiny ? 10 : 13 });
    G.labels(g, S, [{ at: [YX(p.shut, tiny), -1.02, 0.045], r: 13, text: p.shut >= SHUT_NEVER ? 'the sea never shuts' : 'the sea shuts in ' + p.shut, side: tiny ? 'b' : 't', colour: '#FFD36B' }]);
    const m = now.mine.cubes, r = now.real.cubes, end = S.done, V = end ? linksVerdict(p) : null;
    K0.header(g, !S.ta ? 'Every cube is 10 billion tonnes of carbon. Drag the gold ring: when shall the sea shut?' : end ? (V.key === 'never' ? 'Both Earths are the same: ' + V.n + ' of ' + V.total + ' cubes are in the air' : 'Your air holds ' + V.n + ' of ' + V.total + ' cubes, the real air ' + V.realAir) : Math.floor(l.y) + ': ' + m.out + ' cubes moved so far. ' + (p.shut < SHUT_NEVER && l.y >= p.shut ? 'Your sea is shut' : 'Both seas are open'),
      end ? 'which cube goes where is drawn by chance; how many go is worked out from the measured amounts' : 'cubes leave the ground and the forests, rise into the air, and some go on into the sea and the land');
  }
