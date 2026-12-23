  /* ============================================================
     THE STAGES — drawn in GL3 with the living things of a3-g7d.js. Every stage reads S.v, the state the model hands over.
     ============================================================ */
  const kit = () => window.KITMS, G3 = () => window.GL3, A = () => window.A3_7D;
  const fmt = (v, d) => (+v).toLocaleString('en', { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 });
  const nar = g => g.w < 640;
  /* a point of space under the pointer, at the distance of `near` from the eye */
  function under(S, x, y, near) { const c = S.cam, q = G3().at(S, near), z = q.z, r = c._rect || { x: 0, y: 0 }, m = z / c._k; void r; return near.map((v, i) => v + c.r[i] * (x - q.x) * m - c.u[i] * (y - q.y) * m); }
  /* how far along the line a→b the pointer is, 0…1 */
  function along(S, a, b, e) { const p = G3().at(S, a), q = G3().at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  /* a printed plate standing in the scene */
  function plate(K, w, h, at, text, o) { o = o || {}; const s = K.screen(w, h, Object.assign({ at, rot: o.rot || [Math.PI / 2, 0, 0], px: 512, lit: false }, o.in ? { in: o.in } : {})); s.paint(text, (x, W, H) => { x.fillStyle = o.bg || '#F3EFE2'; x.fillRect(0, 0, W, H); x.fillStyle = o.ink || '#1E2630'; let f = H * .62; do { x.font = '700 ' + f + 'px "IBM Plex Sans",sans-serif'; f *= .95; } while (x.measureText(text).width > W * .92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, W / 2, H * .54); }); return s; }

  /* ---------------- 1 · Lake 226 ---------------- */
  const LAKE = { W: 3.4, D: 2, dz: .030, X: { A: -.84, B: .82 }, PX: [-.46, 0, .46], PY: -1.40, PZ: -.40 };   // dz: how much one metre of depth is drawn
  const SACK = [{ k: 'C', name: 'sugar', col: '#F4F1E8' }, { k: 'N', name: 'nitrogen', col: '#4F8FD0' }, { k: 'P', name: 'phosphorus', col: '#E8803A' }];
  function lakeLand(a) {
    const sm = (p, q, k) => { const h = Math.max(k - Math.abs(p - q), 0) / k; return Math.min(p, q) - h * h * k * .25; };
    const shore = (x, y) => 1 - sm(sm(Math.hypot((x + .84) / .74, (y + .62) / .92), Math.hypot((x - .82) / .72, (y + .58) / .98), .35), Math.hypot(x / .62, (y + .78) / .60), .35) + .16 * (a.fbm(x * 3 + 2, y * 3, 4) - .5);
    const H = (x, y) => { const e = shore(x, y); return e > 0 ? -.33 * Math.pow(a.smooth(0, .60, e), .8) - .004 : .015 + .10 * a.smooth(0, .5, -e) * (.3 + 1.2 * a.fbm(x * 1.7 + 7, y * 1.7, 4)); };
    return { shore, H };
  }
  function drawLimits(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p;
    const sc = G.scene(S, 'lake', K => {
      K.sky({ elevation: 46, azimuth: 220, clouds: .4, r: 60 }); const { W, D, X, PX, PY, PZ } = LAKE, r = a.rng(5), { shore, H } = lakeLand(a);
      a.land(K, W, D, H, (x, y, z, s) => { const n = a.fbm(x * 5, y * 5, 4), m = a.fbm(x * 30, y * 30, 3); let c = a.mixc(a.hex('#5C6B3A'), a.hex('#7D7A4E'), n); c = a.mixc(c, a.hex('#A39A90'), Math.max(a.smooth(.62, .72, a.fbm(x * 8 + 3, y * 8, 3)), a.smooth(.03, .005, z) * .8)); return c.map(q => q * (.75 + .5 * m)); }, { nx: 200, skirt: -.46 });
      const water = (x0, x1) => { const q = [{ p: [[x0, -D / 2, 0], [x1, -D / 2, 0], [x1, D / 2, 0], [x0, D / 2, 0]], d: [0, 0, 0, 0], n: [0, 0, 1] }], N = 60, yy = -D / 2 + .05; for (let i = 0; i < N; i++) { const u = x0 + (x1 - x0) * i / N, w = x0 + (x1 - x0) * (i + 1) / N, za = Math.min(0, H(u, -D / 2)), zb = Math.min(0, H(w, -D / 2)); if (za > -.006 && zb > -.006) continue; q.push({ p: [[u, yy, za], [w, yy, zb], [w, yy, 0], [u, yy, 0]], d: [-za * 3, -zb * 3, 0, 0], n: [0, -1, 0] }); } return a.murk(K, q); };
      const wat = { A: water(-W / 2, 0), B: water(0, W / 2) };
      K.box([.010, 1.28, .37], 'plastic', { at: [0, -.355, -.183], m: { color: '#D9B62A', roughness: .6 }, bevel: 0 }); for (let i = 0; i < 16; i++) K.sphere(.015, 'gloss', { at: [0, -.99 + i * .083, .006], m: { color: '#F2D24A' }, seg: 12 });
      const n = 900, t = a.many(K, n, a.spruce(K)); let i = 0; for (let k = 0; k < 20000 && i < n; k++) { const x = (r() - .5) * W * .99, y = (r() - .5) * D * .98, z = H(x, y); if (z < .022 || shore(x, y) > -.05 || a.fbm(x * 8 + 3, y * 8, 3) > .66) continue; const s = .10 + .10 * r(); t.at(i, x, y, z - .004, [s * 1.1, s * 1.1, s * 1.25]); t.tint(i, ['#DDEBC8', '#FFFFFF', '#C8DCC0'][i % 3]); i++; } t.done(i);
      /* the boats, and what each has on board this week */
      const boat = {}, load = {}; ['A', 'B'].forEach(k => { boat[k] = a.skiff(K, { L: .46 }); load[k] = a.many(K, 34, a.sack(K), { in: boat[k] }); });
      const wake = ['A', 'B'].map(() => { const m = K.swarm(14, new K.T.CircleGeometry(1, 12), 'glow', { cast: false, order: 4, m: { color: '#EAF6FA', transparent: true, opacity: .20, depthWrite: false } }); return m; });
      /* the landing stage in front, with its three pallets */
      K.box([1.72, .30, .03], 'wood', { at: [.13, PY, PZ - .015] }); for (let j = 0; j < 16; j++) K.box([.004, .30, .002], 'plastic', { at: [-.68 + j * .1077, PY, PZ + .0006], m: { color: '#5B4024' }, bevel: 0, cast: false }); [-.68, .94].forEach(x => [-.12, .12].forEach(y => K.cyl(.02, .22, 'wood', { at: [x, PY + y, PZ - .20], m: { color: '#8A6B48' } })));
      const pile = a.many(K, 24, a.sack(K)); let j = 0; PX.forEach((x, q) => { K.box([.24, .18, .018], 'wood', { at: [x, PY + .02, PZ + .010], m: { color: '#C9A877' } }); for (let m = 0; m < 8; m++) { const l = Math.floor(m / 3), c = m % 3; pile.at(j, x + (m > 5 ? (c - .5) * .10 : (c - 1) * .072), PY + .02, PZ + .020 + l * .036, .125, new K.T.Quaternion().setFromAxisAngle(new K.T.Vector3(0, 0, 1), Math.PI / 2 + (m % 2 ? .06 : -.05))); pile.tint(j, SACK[q].col); j++; } plate(K, .25, .062, [x, PY - .154, PZ - .030], SACK[q].name.toUpperCase(), { bg: SACK[q].col, ink: q === 1 ? '#FFFFFF' : '#22201C' }); }); pile.done(j);
      const ghost = a.many(K, 1, a.sack(K));
      /* the white disk on its marked rope, one in each half, just behind the cut face */
      const disk = {}; ['A', 'B'].forEach(k => { const x = X[k] + (k === 'A' ? -.02 : .02), d = K.group({ at: [x, -.985, 0] }), f = K.screen(.13, .13, { in: d, rot: [.75, 0, 0], px: 256, lit: false, clear: true, side: K.T.DoubleSide }); f.paint('s', (c, w) => { const R = w / 2; c.beginPath(); c.arc(R, R, R - 2, 0, TAU); c.clip(); c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, w, w); c.fillStyle = '#15181C'; c.fillRect(0, 0, R, R); c.fillRect(R, R, R, R); }); const rope = K.cyl(.0035, 1, 'plastic', { at: [x, -.985, 0], bevel: 0, m: { color: '#F3EBD2' } }), fl = K.sphere(.026, 'gloss', { at: [x, -.985, .008], m: { color: '#E2542C' } }); void fl; disk[k] = { d, f, rope, x }; });
      const rule = K.screen(.075, .33, { at: [0, -1.004, -.165], rot: [Math.PI / 2, 0, 0], px: 160, lit: false }); rule.paint('r', (c, w, h) => { c.fillStyle = '#F7F4EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.font = '700 ' + w * .40 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; for (let m = 0; m <= 11; m++) { const y = m * LAKE.dz / .33 * h; c.fillRect(m % 2 ? w * .74 : w * .60, y, w, 3); if (m % 2 === 0 && m) c.fillText(m, w * .54, y); } });
      /* a drop of each half under the microscope */
      const eye = {}; ['A', 'B'].forEach((k, q) => { const x = q ? 1.27 : -1.27, e = K.group({ at: [x, -1.36, -.17], rot: [-.30, 0, 0] }); K.lathe([[.215, 0], [.245, 0], [.250, .012], [.245, .035], [.222, .040], [.215, .030]], 'castIron', { in: e, rot: [Math.PI / 2, 0, 0] }); const s = K.screen(.44, .44, { in: e, at: [0, -.012, 0], rot: [Math.PI / 2, 0, 0], px: 512, clear: true }); K.cyl(.018, .30, 'castIron', { at: [x, -1.33, -.62] }); K.cyl(.10, .016, 'castIron', { at: [x, -1.33, -.635] }); K.keep(e, .50, .06, .50); eye[k] = s; });
      const cal = K.meter('WEEK OF 20', { at: [.79, PY, PZ], w: .27, h: .16 });
      const cells = (s, k, n, green) => s.paint(n + '|' + green.toFixed(1), (c, w) => { const R = w / 2, r2 = a.rng(k === 'A' ? 3 : 8); c.beginPath(); c.arc(R, R, R - 1, 0, TAU); c.clip(); const gr = c.createRadialGradient(R, R, 10, R, R, R); gr.addColorStop(0, '#F2F6E8'); gr.addColorStop(1, '#B9C6A6'); c.fillStyle = gr; c.fillRect(0, 0, w, w); for (let m = 0; m < n; m++) { const q = Math.sqrt(r2()) * (R - 18), th = r2() * TAU, x = R + Math.cos(th) * q, y = R + Math.sin(th) * q, L = m % 3 === 0; if (L) { const b = r2() * TAU; for (let e = -3; e <= 3; e++) { c.beginPath(); c.arc(x + Math.cos(b + e * .09) * e * 13, y + Math.sin(b + e * .09) * e * 13, 7.5, 0, TAU); c.fillStyle = e ? '#4E8F2A' : '#D9E27A'; c.fill(); c.strokeStyle = 'rgba(24,60,14,.75)'; c.lineWidth = 1.6; c.stroke(); } } else { c.beginPath(); c.ellipse(x, y, 13, 9, r2() * 3, 0, TAU); c.fillStyle = '#6FAF35'; c.fill(); c.strokeStyle = 'rgba(28,66,16,.8)'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(x + 3, y - 2, 3, 0, TAU); c.fillStyle = '#2F6A1C'; c.fill(); } } });
      const path = (k, t) => { const c = k === 'A' ? [-.86, -.42] : [.82, -.40], w = t * .16 + (k === 'A' ? 0 : 2); return [c[0] + .34 * Math.cos(w), c[1] + .24 * Math.sin(w), Math.atan2(.24 * Math.cos(w), -.34 * Math.sin(w))]; };
      return s => {
        const q = s.v, t = s.ta || 0; ['A', 'B'].forEach((k, z) => {
          wat[k].set(q[k].green); wat[k].step(t); const b = path(k, t); boat[k].position.set(b[0], b[1], .014 + .002 * Math.sin(t * 1.7 + z)); boat[k].rotation.set(.02 * Math.sin(t * 1.3), 0, b[2]); boat[k].updateMatrixWorld();
          for (let m = 0; m < 14; m++) { const u = (t * .5 + m / 14) % 1, h = path(k, t - .25 - u * 2.6); wake[z].at(m, h[0], h[1], .003 + m * .00005, .012 + .040 * u); } wake[z].material.opacity = .16; wake[z].done();
          const L = s.v.load[k]; let m = 0; SACK.forEach((f, y) => { const c = Math.round(L[f.k]); for (let e = 0; e < c && m < 34; e++) { const lay = Math.floor(m / 6), cx = m % 6; load[k].at(m, -.10 + (cx % 3) * .062, (cx < 3 ? -.034 : .034) * (1 - lay * .06), .020 + lay * .0165, .064, null); load[k].tint(m, f.col); m++; } }); load[k].done(m);
          const dk = disk[k], z1 = -s.p.disk * LAKE.dz; dk.d.position.z = z1; dk.rope.scale.z = Math.max(.001, -z1); dk.rope.position.z = z1; dk.f.material.opacity = q[k].seen; dk.f.visible = q[k].seen > .02; cells(eye[k], k, q[k].cells, q[k].green);
        });
        const gh = s.carry; ghost.at(0, gh ? gh.at[0] : 0, gh ? gh.at[1] : 0, gh ? gh.at[2] : -9, gh ? .16 : 0, null); if (gh) ghost.tint(0, SACK[gh.i].col); ghost.done();
        cal.show(fmt(q.week), '', '#7CF0B0');
      };
    }, { radius: 2.2, focus: [0, -.4, 0], frame: [[-1.50, -1.56, -.44], [1.50, .55, .10]], frameN: [[-1.42, -1.56, -.44], [1.42, .30, .10]], view: { theta: -Math.PI / 2, phi: .60 } });
    G.draw(g, S, sc, { bg: '#8DB2D8' });
    const N = nar(g), L = [], top = LAKE.PZ + .115;
    LAKE.PX.forEach((x, i) => G.handle(g, S, [x, LAKE.PY + .02, top], 'sack' + i, { r: N ? 12 : 15 }));
    ['A', 'B'].forEach((k, i) => { const x = LAKE.X[k] + (i ? .02 : -.02); if (!i) G.handle(g, S, [x, -.985, -p.disk * LAKE.dz], 'disk', { r: N ? 11 : 13 });
      const w = SACK.filter(f => v.load[k][f.k] > 0).map(f => fmt(v.load[k][f.k]) + ' ' + f.name).join(' + ') || 'nothing yet';
      L.push({ at: [LAKE.X[k] + (i ? .10 : -.10), .0, .0], text: (i ? 'right half' : 'left half'), sub: N ? '' : 'each week: ' + w, side: 't', colour: '#F3F6FF' });
      if (v[k].seen <= .05 && !N) L.push({ at: [x, -.985, -p.disk * LAKE.dz], text: 'disk out of sight', sub: 'you lose it at ' + fmt(v[k].sec, 1) + ' m', side: i ? 'r' : 'l' }); });
    if (!N) L.push({ at: [-1.27, -1.38, -.42], text: 'a drop from the left, magnified', side: 'b' }, { at: [1.27, -1.38, -.42], text: 'a drop from the right, magnified', side: 'b' });
    G.labels(g, S, L);
    const gr = (k, n) => v[k].green > .45 ? n + ' half is green' : '';
    const h = v.week < .05 ? 'One lake, two halves, a curtain between. Nothing has been added yet' : v.A.green > .45 && v.B.green > .45 ? 'Both halves have turned green' : gr('A', 'The left') || gr('B', 'The right') || (v.week >= 20 ? 'Twenty weeks of sacks, and neither half is green' : 'Week ' + fmt(v.week) + ': sacks go in, the algae are being counted');
    kit().header(g, h, 'Lake 226, Ontario · depth drawn 9 times too deep · trees and boats drawn large · disk at ' + fmt(p.disk, 1) + ' m');
  }

  /* ---------------- 2 · two tubes, two drops ---------------- */
  const CUBE = { s: .37, h: .29, d: .22, z0: .076, y: .07, X: { A: -.222, B: .222 }, FY: -.165 };
  function benchDrops(K, a, list, o) {
    K.lab({ top: 'slate', room: .20, w: 1.7, d: .95 }); K.lamp('#BFE4FF', .35, { at: [0, -.30, .55] });
    return list.map(q => { const s = o.s, d = o.d, h = o.h; K.box([s + .030, d + .030, o.z0 - .002], 'plastic', { at: [q.x, o.y, (o.z0 - .002) / 2], m: { color: '#20262E', roughness: .5 } }); plate(K, s * .92, .019, [q.x, o.y - d / 2 - .0156, o.z0 - .014], q.name, { bg: '#20262E', ink: '#DCE8F6' }); const w = a.drop(K, s, { d, h, at: [q.x, o.y, o.z0] }), box = [s / 2 * .97, d / 2 * .97, h / 2 * .97], at = [q.x, o.y, o.z0 + h / 2]; return { w, box, at }; });
  }
  function tubeAt(K, x, y, r, h) { const g = K.group({ at: [x, y, 0] }); [-1, 1].forEach(q => K.box([.004, .030, .030], 'wood', { in: g, at: [q * (r + .010), 0, .015], bevel: 0 })); [.010, .028].forEach(z => K.box([2 * r + .024, .030, .003], 'wood', { in: g, at: [0, 0, z], bevel: 0 })); const t = K.testTube(r, h, { in: g, at: [0, 0, .004] }); K.lathe([[0, 0], [r * .9, 0], [r * 1.05, .012], [r * .8, .020], [0, .022]], 'foam', { in: g, at: [0, 0, h - .004] }); return t; }
  function pipetteAt(K, x, y, z) { const g = K.group({ at: [x, y, z], rot: [.0, .32, 0] }); K.lathe([[.0006, 0], [.0030, .030], [.0034, .032], [.0034, .100], [.0024, .102]], 'glass', { in: g, order: 9, m: { opacity: .30, color: '#E3F4FA' } }); const fl = K.cyl(.0027, 1, 'liquid', { in: g, at: [0, 0, .010], bevel: 0, order: 8, m: { color: '#7FD0E8', opacity: .75 } }); K.lathe([[.0036, .098], [.0085, .108], [.0095, .125], [.0070, .142], [0, .147]], 'rubber', { in: g, m: { color: '#B23A34', roughness: .6 } }); g.set = u => { fl.scale.z = .004 + .082 * u; }; return g; }
  function dishAt(K, a, x, y) { const g = K.group({ at: [x, y, 0] }); K.lathe([[0, 0], [.030, 0], [.033, .004], [.034, .012], [.031, .012], [.029, .004], [0, .003]], 'ceramic', { in: g }); const c = K.blob(.026, () => 1, 'matt', { in: g, at: [0, 0, .004], m: { color: '#CDBF8E', bumpMap: K.tex.grainBump(), bumpScale: 3, roughness: 1 } }); g.set = u => { c.visible = u > .01; c.scale.set(1, 1, .10 + .38 * u); }; return g; }
  const POP = 320, SPECK = 900;
  function drawCapacity(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, C = CUBE;
    const sc = G.scene(S, 'cap' + p.vol, K => {
      const D = benchDrops(K, a, [{ x: C.X.A, name: 'TUBE A · ONE SAMPLE, MAGNIFIED' }, { x: C.X.B, name: 'TUBE B · ONE SAMPLE, MAGNIFIED' }], C), big = p.vol > 7, out = {};
      ['A', 'B'].forEach((k, i) => { const x = C.X[k], q = D[i], t = tubeAt(K, x - .015, C.FY, big ? .0125 : .0092, .095); t.fill(big ? .052 : .049, '#BFE0D6', .45); const dish = dishAt(K, a, x - .105, C.FY), pip = pipetteAt(K, x + .075, C.y - .02, C.z0 + C.h - .035), m = K.meter('IN ONE SAMPLE', { at: [x + .090, C.FY - .01, 0], w: .115, h: .066 }), food = a.specks(K, SPECK, { r: .0011, box: q.box, at: q.at, seed: i + 1 }), pop = a.crowd(K, 'caudatum', POP, { far: 1, box: q.box, at: q.at, len: .036, seed: i + 1 }); out[k] = { q, dish, pip, m, food, pop }; });
      return s => { ['A', 'B'].forEach(k => { const o = out[k], z = s.v[k]; o.q.w.step(s.ta); o.food.show(SPECK * clamp(z.food, 0, 1), s.ta); o.pop.show(z.n, s.ta); o.dish.set(z.scoops / 3); o.pip.set(z.start / 300); o.m.show(fmt(z.n), '', z.n > 0 ? '#7CF0B0' : '#8FA0C0'); }); };
    }, { radius: .62, focus: [0, 0, .12], light: [-.4, -.8, 1], frame: [[-.43, -.20, 0], [.43, .16, .44]], frameN: [[-.41, -.18, 0], [.41, .14, .46]], view: { theta: -Math.PI / 2, phi: .17 } });
    G.draw(g, S, sc, { bg: '#10161F' });
    const N = nar(g), L = [], hz = C.z0 + C.h + .095;
    ['A', 'B'].forEach(k => { const x = C.X[k]; G.handle(g, S, [x + .118, C.y - .02, hz], 'start' + k, { r: N ? 11 : 13 }); G.handle(g, S, [x - .105, C.FY, .022], 'food' + k, { r: N ? 11 : 13 });
      L.push({ at: [x + .118, C.y - .02, hz], text: N ? k + ' starts: ' + fmt(v[k].start) : 'tube ' + k + ' starts with ' + fmt(v[k].start), sub: N ? '' : 'in each sample', side: 'l', r: 8 });
      L.push({ at: [x - .105, C.FY, .022], text: fmt(v[k].scoops, 2).replace(/\.?0+$/, '') + (v[k].scoops === 1 ? ' scoop' : ' scoops') + ' a day', side: N ? 'b' : 'l', r: 8 }); });
    if (!N) { const f = v.A.n < 40 && v.A.food > .3 ? 'A' : null; if (f) L.push({ at: [C.X[f] - .08, C.y - C.d / 2, C.z0 + .20], text: 'food: bacteria', sub: 'bright specks', side: 'l' }); }
    G.labels(g, S, L);
    const near = Math.abs(v.A.n - v.B.n) <= .12 * Math.max(v.A.n, v.B.n, 1), d = fmt(v.day);
    const h = v.day < .02 ? 'Two tubes of pond water. In each sample: ' + fmt(v.A.n) + ' animals in A, ' + fmt(v.B.n) + ' in B' : v.done ? (near ? 'Both tubes have settled at about ' + fmt((v.A.n + v.B.n) / 2) + ' in a sample' : 'Day ' + d + ': A has settled at ' + fmt(v.A.n) + ', B at ' + fmt(v.B.n)) : 'Day ' + d + ': A ' + (v.A.dir > 0 ? 'climbs to ' : v.A.dir < 0 ? 'falls to ' : 'holds at ') + fmt(v.A.n) + ', B ' + (v.B.dir > 0 ? 'climbs to ' : v.B.dir < 0 ? 'falls to ' : 'holds at ') + fmt(v.B.n);
    kit().header(g, h, 'a sample is half a millilitre (0.5 mL) · animals drawn 6 times larger than their water · ' + p.vol + ' mL tubes');
  }

  /* ---------------- 3 · Tomales Point ---------------- */
  const ELK = { W: 3.6, y0: -.98, fence: .10, x0: -1.56, dx: .0726, gy: .20, row: .0225, len: .034 };
  const colX = y => ELK.x0 + (y - 1978) * ELK.dx;
  function drawData(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, E = ELK;
    const sc = G.scene(S, 'elk', K => {
      const r = a.rng(3); K.sky({ elevation: 40, azimuth: 235, clouds: .30, r: 60 });
      const e = (x, y) => Math.min(1.78 - Math.abs(x) + .05 * Math.sin(y * 5), y + 1.02 + .10 * Math.sin(x * 2.3 + 1) + .05 * Math.sin(x * 5.1), 1.72 - y + .06 * Math.sin(x * 3)) + .10 * (a.fbm(x * 4, y * 4, 4) - .5);
      const H = (x, y) => { const q = e(x, y); return -.10 * (1 - a.smooth(-.34, 0, q)) - .012 + a.smooth(-.01, .11, q) * (.09 + .012 * a.fbm(x * 9, y * 9, 3)) + .07 * a.smooth(.02, .5, q) * a.smooth(E.fence + .03, E.fence - .35, y) * a.fbm(x * 1.7 + 3, y * 2.4, 3) + .05 * a.smooth(E.fence, 1.6, y); };
      const base = (g1, g2, sc1) => (x, y, z, s) => { const n = a.fbm(x * 7, y * 7, 4), m = a.fbm(x * 30, y * 30, 3), field = y > E.fence; let c = a.mixc(a.hex(g1), a.hex(g2), a.smooth(.35, .68, n)); if (!field) c = a.mixc(c, a.hex(sc1), a.smooth(.60, .70, a.fbm(x * 4 + 9, y * 4, 4)) * .7); else { c = a.mixc(c, a.hex(g1), .6); const k = Math.round((x - E.x0) / E.dx); if (k % 2) c = c.map(q => q * .93); } c = c.map(q => q * (.84 + .32 * m)); if (z < .065 || s > .45) c = a.mixc(c, a.mixc(a.hex('#A98A64'), a.hex('#6E5B49'), m), Math.max(a.smooth(.4, .7, s), a.smooth(.085, .04, z))); return z < .012 ? a.mixc(c, a.hex('#D9C9A2'), .8) : c; };
      const land = a.land(K, 4.4, 3.4, H, base('#6F9440', '#93A650', '#4C6636'), { nx: 230, second: base('#C2A45C', '#DCC27C', '#8C8348'), at: [0, .33, 0], bump: .8 });
      const sea = a.sea(K, 4.4, 3.4, H, { deep: '#1A5A78', at: [0, .33] });
      const ok = (x, y) => y < E.fence - .07 && y > -1 && H(x, y - 0) > .085 && e(x, y) > .10, pts = a.scatter(600, 3.4, 1.1, ok, 7, [0, -.45]), cow = a.herd(K, a.deer(K, { kind: 'elk', far: 1 }), 600, Object.assign({ rate: 5 }, a.NECK.elk)), Zr = pts.map(() => [r() * TAU, .85 + .3 * r(), r(), r()]);
      const NG = 1420, line = a.herd(K, a.miniDeer(K, 'elk'), NG, Object.assign({ rate: 5, cast: false }, a.NECK.elk)); let gi = 0; const where = {}; ELKN.forEach((n, i) => { if (n == null) return; const y = 1978 + i, m = Math.round(n / 10); where[y] = [gi, gi + m]; for (let k = 0; k < m; k++) { const x = colX(y) + .012, yy = E.gy + k * E.row; line.put(gi++, x, yy, H(x, yy) + .001, Math.PI, E.len * .82, 0, 0); } }); line.done(gi); const tint = { last: '' };
      /* the fence: one post for each year, wire between, the year on every fifth */
      const N = ELKN.length, post = K.swarm(N, new K.T.BoxGeometry(.012, .012, .085), 'wood', { m: { color: '#E8D9BC' } }); for (let i = 0; i < N; i++) { const x = colX(1978 + i); post.at(i, x, E.fence, H(x, E.fence) + .040); } post.done(); [.025, .048, .070].forEach(z => K.tube([...Array(N)].map((_, i) => [colX(1978 + i), E.fence, H(colX(1978 + i), E.fence) + z]), .0014, 'steel', { seg: 4, steps: N * 2, cast: false }));
      for (let y = 1980; y <= 2020; y += 5) { const x = colX(y), s = plate(K, .125, .046, [x, E.fence - .012, H(x, E.fence) + .098], String(y), { bg: '#4A3A28', ink: '#FFF6DE', rot: [1.15, 0, 0] }); void s; }
      const flag = (col) => { const f = K.group(); K.cyl(.006, .30, 'steel', { in: f }); const c = K.extrude([[0, 0], [.115, .032], [0, .064]], .003, 'matt', { in: f, at: [0, 0, .225], rot: [Math.PI / 2, 0, 0], m: { color: col, side: K.T.DoubleSide } }); void c; return f; }, F1 = flag('#2F7FE0'), F2 = flag('#E0503A');
      /* the rain gauge: a glass tube as tall as the wettest year */
      const gx = 1.40, gy = -1.24, gz = .02, gh = .52, gg = K.group({ at: [gx, gy, gz] }); K.box([.17, .15, .06], 'stone', { in: gg, at: [0, 0, -.03] }); const tube = K.vessel([[0, .003], [.045, .003], [.048, .01], [.048, gh], [.070, gh + .05]], { in: gg, t: .003 }); const sg = K.screen(.055, gh, { in: gg, at: [-.090, -.02, gh / 2], rot: [Math.PI / 2, 0, 0], px: 128, lit: false }); sg.paint('g', (c, w, h) => { c.fillStyle = '#F7F4EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + w * .42 + 'px "IBM Plex Sans",sans-serif'; for (let q = 0; q <= 70; q += 10) { const y = h - q / 75 * h; c.fillRect(w * .72, y - 1.5, w * .3, 3); if (q) c.fillText(q, w * .36, y); } c.fillStyle = '#2E6FC4'; c.fillRect(0, h - 37.9 / 75 * h - 3, w, 6); });
      const tuft = a.many(K, 1700, a.tuft(K), { two: 1, cast: false }), tp = []; for (let k = 0; k < 9000 && tp.length < 1700; k++) { const x = (r() - .5) * 3.5, y = -1 + r() * 1.05; if (H(x, y) > .088) tp.push([x, y, .016 + .018 * r()]); } tp.forEach((q, i) => tuft.at(i, q[0], q[1], H(q[0], q[1]) - .003, q[2])); tuft.done(tp.length); let tw = -9;
      return s => {
        const q = s.v, t = s.ta || 0, n = Math.round(q.n || 0); sea.step(t); const dry = clamp(.42 - q.rain / 62, 0, 1); land.wear(s.p.rain ? dry : .45); if (Math.abs(dry - tw) > .03) { tw = dry; const c = a.mixc([.52, .74, .30], [.98, .86, .50], s.p.rain ? dry : .45), h = '#' + c.map(u => Math.round(u * 255).toString(16).padStart(2, '0')).join(''); for (let i = 0; i < tp.length; i++) tuft.tint(i, h); }
        for (let i = 0; i < Math.min(600, n + 1); i++) { const P = pts[i], z = Zr[i], w = z[2] < .35 ? 1 : 0, u = t * .10 * w + z[0], rr = .030 * w, x = P[0] + rr * Math.cos(u), y = P[1] + rr * .6 * Math.sin(u), b = i < n ? 1 : 0; cow.put(i, x, y, H(x, y), w ? Math.atan2(.6 * Math.cos(u), -Math.sin(u)) : z[0], E.len * z[1] * b, w * .6, z[3] < .62 && !w ? 1 : 0); } cow.done(n); cow.tick(t);
        const key = [q.y0, q.y1, Math.floor(q.now + .001), s.p.line].join(); if (key !== tint.last) { tint.last = key; for (const y in where) { const on = +y <= q.now + .001 && +y >= Math.min(q.y0, q.y1), c = on ? '#FFFFFF' : '#B9AF98'; for (let i = where[y][0]; i < where[y][1]; i++) line.tint(i, c); } } line.visible = !!s.p.line; line.tick(t * .2);
        F1.position.set(colX(q.y0), E.fence, H(colX(q.y0), E.fence)); F2.position.set(colX(q.y1), E.fence, H(colX(q.y1), E.fence)); tube.fill(.003 + gh * clamp(q.inches, 0, 75) / 75, '#5AA9E6', .62); gg.visible = !!s.p.rain;
      };
    }, { radius: 2.4, focus: [0, 0, .05], frame: [[-1.55, -1.20, 0], [1.55, 1.35, .16]], frameN: [[-1.55, -1.0, 0], [1.55, 1.15, .12]], view: { theta: -Math.PI / 2, phi: .62 } });
    G.draw(g, S, sc, { bg: '#A9C8E6' });
    const N = nar(g), L = [], fz = .37;
    [['from', p.y0], ['to', p.y1]].forEach(([id, y]) => G.handle(g, S, [colX(y), ELK.fence, fz], id, { r: N ? 12 : 14 }));
    const val = y => ELKN[y - 1978] == null ? 'nobody counted' : ELKN[y - 1978] + ' elk';
    L.push({ at: [colX(p.y0), ELK.fence, fz], text: p.y0 + (v.now >= p.y0 ? ': ' + val(p.y0) : ''), side: 'l', r: 8, colour: '#A9CFFF' }); L.push({ at: [colX(p.y1), ELK.fence, fz], text: p.y1 + (v.done ? ': ' + val(p.y1) : ''), side: 'r', r: 8, colour: '#FFB3A4' });
    if (p.rain && !N) L.push({ at: [1.40, -1.24, .40], text: 'rain this year', sub: v.rainSaid, side: 'l' }); if (p.line && !N) L.push({ at: [colX(1990), .62, .10], text: 'the herd, lined up by year', sub: 'here one elk stands for 10', side: 'l' });
    G.labels(g, S, L);
    kit().header(g, v.head, v.sub);
  }

  /* ---------------- 4 · St Matthew Island ---------------- */
  const ISL = { W: 4.4, D: 2.8, len: .0215, max: 7200, px: 1.52, py: -1.22 };
  function drawScarcity(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, I = ISL;
    const sc = G.scene(S, 'isle', K => {
      K.sky({ elevation: 24, azimuth: 215, clouds: .55, haze: .6, r: 60 });
      const H = (x, y) => { const e = 1 - Math.pow(Math.abs(x) / 1.95, 2.6) - Math.pow(Math.abs(y) / 1.02, 2.6) + .5 * (a.fbm(x * 2.2, y * 2.2, 4) - .5); return -.10 * (1 - a.smooth(-.9, 0, e)) - .012 + a.smooth(0, .16, e) * .07 + a.smooth(.2, 1, e) * (.05 + .55 * Math.pow(a.fbm(x * 1.5 + 5, y * 1.9 + 2, 4), 2.6) * a.smooth(-.2, .6, y + .35)); };
      const col = (g1, g2) => (x, y, z, s) => { const n = a.fbm(x * 6, y * 6, 4), m = a.fbm(x * 34, y * 34, 3); let c = a.mixc(a.hex(g1), a.hex(g2), n); c = a.mixc(c, a.hex('#77716A'), Math.max(a.smooth(.16, .26, z), a.smooth(.35, .6, s))); c = c.map(q => q * (.8 + .4 * m)); return z < .03 ? a.mixc(c, a.hex('#5D5852'), .7) : c; }, snow = (x, y, z, s) => { const m = a.fbm(x * 9, y * 9, 4), c = a.mixc(a.hex('#F4F7FB'), a.hex('#C9D6E4'), m); return a.mixc(c, a.hex('#6F6A66'), Math.max(a.smooth(.50, .75, s), a.smooth(.030, .012, z)) * .9); };
      const land = a.land(K, I.W, I.D, H, col('#7C7354', '#8F7A52'), { nx: 220, second: snow }), sea = a.sea(K, I.W, I.D, H, { deep: '#274A5C', shallow: '#5E8F96', sky: '#B6C6D2' });
      const ok = (x, y) => { const z = H(x, y); return z > .046 && z < .24; }, r = a.rng(2), pts = a.scatter(I.max, 3.9, 2.3, ok, 4), NL = 3900, lp = a.scatter(NL, 3.9, 2.3, ok, 9), li = a.many(K, NL, a.cushion(K, 1), { cast: false }), lt = lp.map(q => [.026 + .030 * r(), .5 + .9 * (a.fbm(q[0] * 5 + 3, q[1] * 5, 3) - .5) + .35 * (r() - .5)]); let lk = -1;
      const herd = a.herd(K, a.miniDeer(K, 'reindeer'), I.max, Object.assign({ rate: 5, cast: false }, a.NECK.reindeer)); pts.forEach((q, i) => herd.put(i, q[0], q[1], H(q[0], q[1]) + .003, r() * TAU, I.len * (.85 + .3 * r()), i % 4 ? 0 : 1, i % 3 ? 1 : 0)); herd.done(0);
      const NB = 900, bone = a.many(K, NB, a.bones(K)), Z = new K.T.Vector3(0, 0, 1), Q = new K.T.Quaternion(); for (let i = 0; i < NB; i++) { const q = pts[(i * 7 + 3) % pts.length]; bone.at(i, q[0] + .008, q[1] - .008, H(q[0], q[1]) + .004, .028, Q.setFromAxisAngle(Z, r() * TAU).clone()); } bone.done(0);
      /* the ship that brought them, and a block of the ground cut out where the shovel is */
      const sh = K.group({ at: [-1.62, -.98, .0], rot: [0, 0, .35] }); K.extrude([[-.13, -.034], [.09, -.038], [.17, 0], [.09, .038], [-.13, .034]], .038, 'gloss', { in: sh, at: [0, 0, -.008], m: { color: '#33424E' } }); K.box([.10, .046, .040], 'plaster', { in: sh, at: [-.055, 0, .050] }); K.cyl(.010, .045, 'gloss', { in: sh, at: [-.06, 0, .066], m: { color: '#C24A34' } }); K.cyl(.003, .11, 'steel', { in: sh, at: [.06, 0, .02] });
      const B = K.group({ at: [-1.05, -1.36, .02] }), bs = .52, bd = .28; K.box([bs, bd, .15], 'soil', { in: B, at: [0, 0, .075], bevel: .004 }); K.box([bs + .05, bd + .05, .022], 'wood', { in: B, at: [0, 0, -.010], m: { color: '#7C5D3E' } }); const nb = 330, bl = a.many(K, nb, a.cushion(K, 2), { in: B }), bp = a.scatter(nb, bs * .96, bd * .94, () => true, 5), rk = a.many(K, 26, a.cushion(K, 1), { in: B, m: { map: K.tex.stone(), roughness: 1 } }); bp.slice(0, 26).forEach((q, i) => { rk.at(i, q[0], q[1], .150, [.05, .042, .022]); rk.tint(i, '#8E8880'); }); rk.done(); const sn = K.box([bs * .99, bd * .98, 1], 'matt', { in: B, at: [0, 0, .15], bevel: 0, m: { color: '#F6FAFE', roughness: .9, transparent: true, opacity: .62 } });
      const rl = K.screen(.030, .20, { in: B, at: [bs / 2 + .022, -bd / 2, .25], rot: [Math.PI / 2, 0, 0], px: 96, lit: false, side: K.T.DoubleSide }); rl.paint('c', (c, w, h) => { c.fillStyle = '#FFF9E6'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.font = '700 ' + w * .55 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let q = 0; q <= 16; q += 2) { const y = h - q / 16 * h; c.fillRect(0, y - 1.5, q % 4 ? w * .3 : w * .5, 3); if (q % 4 === 0 && q && q < 16) c.fillText(q, w * .70, y); } });
      const pin = K.group(); K.cyl(.004, .20, 'wood', { in: pin, at: [0, 0, .02], m: { color: '#B98A54' } }); K.extrude([[-.016, 0], [.016, 0], [.014, .040], [0, .052], [-.014, .040]].map(q => [q[0], -q[1]]), .003, 'steel', { in: pin, at: [0, 0, .045], rot: [Math.PI / 2, 0, 0] }); K.rod([-.018, 0, .22], [.018, 0, .22], .0045, 'wood', { in: pin });
      /* the herd's tally pole, with the hunters' mark */
      const P = K.group({ at: [I.px, I.py, .0] }), ph = .62; K.box([.085, .020, ph + .05], 'wood', { in: P, at: [0, .012, ph / 2 + .02], m: { color: '#E9E0CB' } }); const ps = K.screen(.080, ph, { in: P, at: [0, 0, ph / 2 + .02], rot: [Math.PI / 2, 0, 0], px: 128, lit: false }); ps.paint('p', (c, w, h) => { c.fillStyle = '#FAF6EA'; c.fillRect(0, 0, w, h); c.fillStyle = '#1D232C'; c.font = '700 ' + w * .27 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; for (let q = 0; q <= 7; q++) { const y = h - q * 1000 / 7200 * h; c.fillRect(0, y - 1.5, w * .16, 3); if (q) c.fillText(q + ',000', w * .20, y); } }); const pc = K.cyl(.009, 1, 'gloss', { in: P, at: [.030, -.010, .02], bevel: 0, m: { color: '#C2402E' } }), pm = K.box([.12, .008, .010], 'gloss', { in: P, at: [0, -.016, 0], bevel: 0, m: { color: '#2F7FE0' } });
      return s => {
        const q = s.v, t = s.ta || 0, L = q.lichen; sea.step(t); land.wear(q.snow); const k = Math.round(L * 120) + (q.snow > .5 ? 500 : 0); if (k !== lk) { lk = k; let m = 0; for (let i = 0; i < NL; i++) { const f = clamp((L * 1.5 - lt[i][1]) * 2.2 + .15, 0, 1) * (L > .002 ? 1 : 0); if (f < .06) continue; const e = lt[i][0] * (.45 + .55 * f); li.at(m, lp[i][0], lp[i][1], H(lp[i][0], lp[i][1]) - .003, [e * 1.25, e * 1.25, e * .85 * f]); li.tint(m, q.snow > .5 ? '#F4F7FA' : ['#E2E2C8', '#D3D9BE', '#ECE8D3', '#C6CEAE'][i % 4]); m++; } li.done(m); }
        herd.count = Math.min(I.max, Math.round(q.n)); herd.tick(t); bone.count = Math.min(NB, Math.round(q.bones));
        const lo = q.here, sx = s.p.sx, sy = s.p.sy; for (let i = 0; i < nb; i++) { const f = clamp(lo * 1.35 - (i % 9) * .04 * (1 - lo), 0, 1), e = .050 + .016 * Math.sin(i * 7), hh = q.depthMax * .0125 * f; if (lo * nb * 1.6 < i) { bl.at(i, 0, 0, -9, 0); continue; } bl.at(i, bp[i][0], bp[i][1], .150 + hh * (.25 + .5 * ((i * .618) % 1)), [e, e, Math.max(.004, e * .7 * f)]); bl.tint(i, ['#E6E6CE', '#D6DCC2', '#EFEBD8', '#C9D1B2'][i % 4]); } bl.done(); sn.visible = q.snowCm > .5; sn.scale.z = Math.max(.001, q.snowCm * .0025); sn.position.z = .150 + q.snowCm * .00125;
        pin.position.set(sx, sy, H(sx, sy)); pc.scale.z = Math.max(.001, ph * clamp(q.n / 7200, 0, 1)); pm.visible = s.p.rule > 0; pm.position.z = .02 + ph * s.p.rule / 7200;
      };
    }, { radius: 2.4, focus: [0, 0, 0], frame: [[-1.50, -1.42, 0], [1.50, .80, .22]], frameN: [[-1.45, -1.42, 0], [1.50, .80, .25]], view: { theta: -1.57, phi: .60 } });
    G.draw(g, S, sc, { bg: '#AFC3D3' });
    const N = nar(g), L = []; G.handle(g, S, [p.sx, p.sy, .29], 'shovel', { r: N ? 12 : 14 }); G.handle(g, S, [ISL.px, ISL.py - .02, .02 + .62 * p.rule / 7200], 'rule', { r: N ? 11 : 13 });
    L.push({ at: [-.92, -1.50, .22], text: 'lichen here: ' + fmt(v.hereCm, 1) + ' cm', sub: N ? '' : 'ground under the shovel, cut out and enlarged' + (v.snowCm > .5 ? ' · snow on top' : ''), side: 'r' });
    if (!N) L.push({ at: [ISL.px, ISL.py, .02 + .62 * clamp(v.n / 7200, 0, 1)], text: fmt(v.n) + ' reindeer', sub: 'every one is drawn', side: 't', colour: '#FFB3A4' });
    L.push({ at: [ISL.px, ISL.py - .02, .02 + .62 * p.rule / 7200], text: p.rule ? 'hunt down to ' + fmt(p.rule) : 'no hunting', sub: N ? '' : p.rule ? 'every autumn' : 'pull the ring up to set a rule', side: 'l', r: 8, colour: '#A9CFFF' });
    if (v.bones > 5 && !N) L.push({ at: [.55, -.35, .08], text: 'bones of the starved', side: 't' });
    G.labels(g, S, L); kit().header(g, v.head, v.sub);
  }

  /* ---------------- 5 · two kinds, one food ---------------- */
  const TRI = { s: .275, h: .27, d: .19, z0: .072, y: .07, X: [-.305, 0, .305], FY: -.150 };
  const KIND = { small: { name: 'small', len: .0225 }, large: { name: 'large', len: .040 }, green: { name: 'green', len: .026 } };
  function drawCompetition(S, g) {
    const G = G3(), a = A(), v = S.v, p = S.p, C = TRI, pk = p.partner === 'bursaria' ? 'bursaria' : 'aurelia', pn = pk === 'bursaria' ? 'green' : 'small', cap = 560;
    const sc = G.scene(S, 'comp' + pk, K => {
      const D = benchDrops(K, a, [{ x: C.X[0], name: pn.toUpperCase() + ' KIND ALONE' }, { x: C.X[1], name: 'BOTH TOGETHER' }, { x: C.X[2], name: 'LARGE KIND ALONE' }], C), out = D.map((q, i) => ({ q, food: a.specks(K, 700, { r: .0010, box: q.box, at: q.at, seed: i + 1 }), yeast: a.specks(K, 260, { r: .0021, box: q.box, at: q.at, seed: i + 11, yeast: 1 }), s: i < 2 ? a.crowd(K, pk, cap, { far: 1, box: q.box, at: q.at, len: KIND[pn].len, seed: 3 + i }) : null, l: i > 0 ? a.crowd(K, 'caudatum', 300, { far: 1, box: q.box, at: q.at, len: KIND.large.len, seed: 7 + i, hair: '#FFFFFF' }) : null }));
      const tube = C.X.map(x => { const t = tubeAt(K, x - .075, C.FY, .0092, .085); t.fill(.046, '#BFE0D6', .45); return t; }); void tube;
      const mS = K.meter(pn.toUpperCase(), { at: [C.X[0] + .035, C.FY, 0], w: .105, h: .060 }), mL = K.meter('LARGE', { at: [C.X[2] + .035, C.FY, 0], w: .105, h: .060 }), m1 = K.meter(pn.toUpperCase(), { at: [C.X[1] - .012, C.FY, 0], w: .082, h: .060 }), m2 = K.meter('LARGE', { at: [C.X[1] + .078, C.FY, 0], w: .082, h: .060 });
      return s => { const q = s.v, t = s.ta || 0; out.forEach((o, i) => { const z = q.tube[i]; o.q.w.step(t); o.food.show(700 * clamp(z.food, 0, 1), t); o.yeast.show(260 * clamp(z.yeast, 0, 1), t); if (o.s) o.s.show(z.s, t); if (o.l) o.l.show(z.l, t); }); mS.show(fmt(q.tube[0].s), '', '#FFDC9A'); mL.show(fmt(q.tube[2].l), '', '#A9D8FF'); m1.show(fmt(q.tube[1].s), '', '#FFDC9A'); m2.show(fmt(q.tube[1].l), '', q.tube[1].l < .5 && q.day > 1 ? '#FF8E7A' : '#A9D8FF'); };
    }, { radius: .62, focus: [0, 0, .12], light: [-.4, -.8, 1], frame: [[-.46, -.18, 0], [.46, .15, .38]], frameN: [[-.45, -.17, 0], [.45, .14, .38]], view: { theta: -Math.PI / 2, phi: .17 } });
    G.draw(g, S, sc, { bg: '#10161F' });
    const N = nar(g), L = [], z = C.z0 + C.h + .012; G.handle(g, S, [C.X[0], C.y - C.d / 2, z], 'n1', { r: N ? 11 : 13 }); G.handle(g, S, [C.X[2], C.y - C.d / 2, z], 'n2', { r: N ? 11 : 13 });
    L.push({ at: [C.X[0], C.y - C.d / 2, z], text: 'start with ' + p.n1, sub: N ? '' : 'of the ' + pn + ' kind, here and in the middle', side: 't', r: 6 }, { at: [C.X[2], C.y - C.d / 2, z], text: 'start with ' + p.n2, sub: N ? '' : 'of the large kind, here and in the middle', side: 't', r: 6 });
    G.labels(g, S, L); kit().header(g, v.head, v.sub);
  }
  const DRAW = { limits: drawLimits, capacity: drawCapacity, data: drawData, scarcity: drawScarcity, competition: drawCompetition };
