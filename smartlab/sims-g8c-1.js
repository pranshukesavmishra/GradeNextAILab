/* ============================================================
   GRADE 8 · UNIT C · NONCONTACT FORCES AND FIELDS
   8C-1  The Electric Force Bench
   (C1 Contact and noncontact forces; C2 Electric forces)

   Ten experiments, one force. The design sheet is docs/labs/8c-1-sheet.md.
     contact    — a curling stone and a padded pusher: the push ends with the touch
     noncontact — a bead in orbit round a rubbed rod, with and without air
     sort       — the gap test and the vacuum test on six pairs
     attract    — three sealed balls named with a + / − wand
     field      — two globes in a dark hall of 4,000 needles
     charge     — a rod and a furry mitt: electrons cross, the total stays 0
     questions  — a cloud of readings cut by a sheet of glass
     distance   — Coulomb's twisting wire (1785)
     magnitude  — a ball that floats on the electric push
     lightning  — a storm, a rod, and a ride down the bolt
   The model is sims-g8c-11.js (window.G8C_M1); every force on every stage comes
   from it. Registration and model load without a page; only the drawing uses
   window.GL3, A3_8C (a3-g8c.js), A3_6D (land and cloud) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L, M = window.G8C_M1, HP = Math.PI / 2;
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, hyp = Math.hypot;
  const kit = () => window.KITMS, AP = () => window.A3_8C, GL = () => window.GL3;
  const sgn = v => v > 0 ? '+' : v < 0 ? '−' : '', nC = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v)) + ' nC', mN = (f, d) => (f * 1000).toFixed(d == null ? 2 : d) + ' mN', cm = (v, d) => (v * 100).toFixed(d == null ? 0 : d) + ' cm';
  const RED = '#FF6B61', BLU = '#6BA2FF', AMB = '#FFB347', PALE = '#E7EDFB';

  /* ============================================================
     THE STAGES
     ============================================================ */
  const BG = '#0A0E18';
  /* a drag in the plane that faces the student, through the point q */
  function planeDrag(S, e, q) { const cam = S.cam, z = GL().at(S, q), k = z.z / cam._k, dx = (e.x - z.x) * k, dy = -(e.y - z.y) * k; return [0, 1, 2].map(i => q[i] + cam.r[i] * dx + cam.u[i] * dy); }
  function along(S, e, a, b) { const G = GL(), p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }

  /* ---- 5 · the hall of needles ---- */
  const GR = 0.10, FULL = 300, HZ = 1.62;
  const globesOf = S => ({ qL: S.p.qL, qR: S.qR, L: S.GL, R: S.GR });
  function seedPlaces(n) { const h = AP().hsh, P = []; let i = 0; while (P.length < n) { const x = (h(i, 1) - 0.5) * 3.7, y = -1.55 + h(i, 2) * 2.9, z = 0.55 + h(i, 3) * 2.15; i++; if (y < -0.3 && z < 1.22 + 0.25 * (y + 0.6) && Math.abs(x) < 0.24) continue; P.push([x, y, z]); } return P; }
  function drawField(S, g) {
    const p = S.p, G = GL(), A = AP(), nar = g.w < 640, N = nar ? 1500 : 4000;
    const sc = G.scene(S, 'field' + N, K => {
      A.hall(K); K.sc.scene.fog = new K.T.Fog('#0A0F1C', 2.2, 5.2);
      const gl = [0, 1].map(() => A.globe(K, GR, { cord: 2.4 })), sg = gl.map(q => A.sign(K, 0.16, { in: q })), P = seedPlaces(N), T = K.T;
      const geo = new T.CylinderGeometry(0.0017, 0.0017, 0.062, 5, 1).rotateZ(-HP), sd = A.needles(K, P, { geo, mat: 'glow', cast: false, m: { color: '#FFFFFF' }, twin: true }); sd.receiveShadow = false;
      const ln = A.lines(K, 72, 120, { w: 0.0034, gap: 0.16, colour: '#FFE9B8', alpha: 0.95 });
      const tb = K.sphere(0.020, 'gloss', { m: { color: '#FF5A50', emissive: '#FF3A30', emissiveIntensity: 0.5 } }), ts = A.sign(K, 0.030, { in: tb }), ar = K.arrow(AMB, 0.0075), st = K.group({ at: [0, -0.62, 0] }); ts.write(1);
      K.cyl(0.012, 0.98, 'aluminium', { in: st }); K.lathe([[0, 0], [0.14, 0], [0.14, 0.01], [0.03, 0.025], [0, 0.025]], 'castIron', { in: st }); const m = K.meter('FORCE ON THE TEST BALL', { in: st, at: [0, 0, 0.98], w: 0.27, h: 0.15, body: '#3A4558' });
      const v = [0, 0, 0], c0 = new T.Color('#1C2740'), c1 = new T.Color('#E8C987'), c2 = new T.Color('#FFFFFF'), c = new T.Color(); let sig = '', left = 0, lsig = '';
      const stren = e => clamp(Math.pow(e / 26000, 0.62), 0, 1);
      return s => {
        const q = globesOf(s), Q = [q.qL, q.qR], C = [q.L, q.R]; gl.forEach((b, i) => { b.position.set(...C[i]); b.charge(Q[i], FULL); sg[i].write(Math.sign(Math.round(Q[i]))); sg[i].position.set(0, -GR * 0.5, 0); });
        const F = (x, y, z, o) => M.globeField(q, x, y, z, o), key = [q.qL, q.qR.toFixed(0), ...C.flat().map(u => u.toFixed(3))].join();
        if (key !== sig) { sig = key; left = 34; let i = 0; for (const a of P) { F(a[0], a[1], a[2], v); const e = hyp(v[0], v[1], v[2]), k = stren(e); c.copy(c0).lerp(c1, Math.min(1, k * 1.9)); if (k > 0.55) c.lerp(c2, (k - 0.55) / 0.45); sd.setColorAt(i++, c); } sd.instanceColor.needsUpdate = true; }
        sd.visible = s.p.show !== 'lines'; if (sd.visible && left > 0) { left--; sd.turn(F, e => clamp(e / 260, 0, 1), 0.22, (e, i) => C.some(w => hyp(P[i][0] - w[0], P[i][1] - w[1], P[i][2] - w[2]) < GR * 1.35) ? 0 : 0.65 + 0.5 * stren(e)); }
        const wantL = s.p.show !== 'seeds'; ln.visible = wantL; if (wantL && lsig !== key) {
          lsig = key; const n = 36, D = A.fib(n), a = [Math.abs(Q[0]), Math.abs(Q[1])], mx = Math.max(a[0], a[1], 1), cnt = a.map(z => Math.round(n * z / mx)), opp = Q[0] * Q[1] < 0; let k = 0;
          [0, 1].forEach(i => { if (opp && i !== (a[0] >= a[1] ? 0 : 1)) return; const E = A.fib(Math.max(1, cnt[i])); for (let j = 0; j < cnt[i]; j++) { const d = E[j], p0 = C[i].map((z, u) => z + d[u] * GR * 1.02), P1 = A.trace(F, p0, { step: 0.035, max: 118, back: Q[i] < 0, box: [[-2.4, -2.4, 0.02], [2.4, 2.4, 3.5]], stop: (x, y, z) => hyp(x - C[1 - i][0], y - C[1 - i][1], z - C[1 - i][2]) < GR }); ln.set(k++, P1, P1.map(u => { F(u[0], u[1], u[2], v); return 0.25 + 0.75 * stren(hyp(v[0], v[1], v[2])); })); } });
          for (; k < 72; k++) ln.set(k, null); ln.done();
        }
        const f = M.testForce(q, s.tb), fm = hyp(f[0], f[1], f[2]), on = s.p.ball !== 'away'; tb.visible = on; tb.position.set(...s.tb); ts.position.set(0, -0.018, 0); const len = clamp(fm / 0.0006, 0, 1) * 0.42; ar.visible = false; if (on && len > 0.012) ar.set(s.tb, s.tb.map((u, i) => u + f[i] / fm * (0.022 + len)));
        m.show(on ? (fm * 1000).toFixed(2) : '– –', on ? 'mN' : '', '#FFC56B', on ? 'test ball +20 nC' : 'no test ball');
      };
    }, { radius: 1.5, env: 0.10, key: 0.55, rim: 0.3, focus: [0, 0, 1.4], frame: [[-1.02, -0.35, 0.95], [1.02, 0.35, 2.12]], frameN: [[-0.80, -0.3, 0.92], [0.80, 0.3, 2.1]], view: { theta: -HP - 0.10, phi: 0.035 } });
    G.draw(g, S, sc, { bg: BG });
    const q = globesOf(S), f = M.testForce(q, S.tb), fm = hyp(f[0], f[1], f[2]), away = p.ball === 'away';
    G.handle(g, S, [S.GL[0], S.GL[1], S.GL[2] - GR * 1.35], 'gL'); G.handle(g, S, [S.GR[0], S.GR[1], S.GR[2] - GR * 1.35], 'gR'); if (!away) G.handle(g, S, S.tb, 'tb', { r: 15 });
    G.labels(g, S, [{ at: [S.GL[0], S.GL[1], S.GL[2] + GR], text: S.p.qL ? nC(p.qL) : 'no charge', side: 'l', colour: p.qL > 0 ? '#FFB3AD' : p.qL < 0 ? '#B3CEFF' : PALE, r: 4 }, { at: [S.GR[0], S.GR[1], S.GR[2] + GR], text: Math.round(S.qR) ? nC(S.qR) : 'no charge', side: 'r', colour: S.qR > 0 ? '#FFB3AD' : S.qR < 0 ? '#B3CEFF' : PALE, r: 4 }, !away && { at: S.tb, text: 'test ball', sub: fm < 2e-5 ? 'the pushes cancel' : mN(fm), side: 't', r: 14 }]);
    const both = p.qL && Math.round(S.qR), dead = fm < 2e-5;
    kit().header(g, !p.qL && !Math.round(S.qR) ? 'No charge, no field: the seeds point every way' : away ? 'The test ball is put away, and not one seed has stirred' : dead ? 'The dead spot: two pushes, equal and opposite, cancel here' : !both ? 'One charged globe turns every seed in the hall' : 'Both globes together push the test ball with ' + mN(fm),
      (p.show === 'lines' ? 'lines run from + to − · ' : 'each seed is a tiny needle that swings into line · brighter where the force would be stronger · ') + 'drag a globe or the test ball');
  }

  /* ---- 8 · Coulomb's twisting wire ---- */
  const CA = 0.20, thOf = r => 2 * Math.asin(clamp(r / (2 * CA), 0, 1)), WHYD = (v => { const l = hyp(...v); return v.map(q => q / l); })([-0.62, -0.50, 0.60]);
  /* 400 even lines, turned so that a 6 cm square of the ball round them catches 32, 8 and 2 at 6, 12 and 24 cm */
  function whyLines(turn) { const c = Math.cos(turn), s = Math.sin(turn); return AP().fib(400).map(d => [d[0] * c - d[1] * s, d[0] * s + d[1] * c, d[2]]); }
  function frameAxes() { const n = WHYD, a = [-n[1], n[0], 0], l = hyp(a[0], a[1]), u = a.map(v => v / l), w = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; return [n, u, w]; }
  const FRH = 0.0301;                                                              // half the frame's side, along the curve
  const inFrame = (d, r, ax) => { const c = d[0] * ax[0][0] + d[1] * ax[0][1] + d[2] * ax[0][2]; if (c < 0.2) return false; const q = FRH / r, x = Math.atan2(d[0] * ax[1][0] + d[1] * ax[1][1] + d[2] * ax[1][2], c), y = Math.atan2(d[0] * ax[2][0] + d[1] * ax[2][1] + d[2] * ax[2][2], c); return Math.abs(x) < q && Math.abs(y) < q; };
  let BEST = null;
  function bestTurn() { if (BEST != null) return BEST; const ax = frameAxes(); let b = 1e9; for (let i = 0; i < 720; i++) { const t = i / 720 * TAU, D = whyLines(t), n = r => D.filter(d => inFrame(d, r, ax)).length, e = Math.abs(n(0.06) - 32) + 3 * Math.abs(n(0.12) - 8) + 6 * Math.abs(n(0.24) - 2); if (e < b) { b = e; BEST = t; } if (!e) break; } return BEST; }
  const caught = r => { const ax = frameAxes(); return whyLines(bestTurn()).filter(d => inFrame(d, r, ax)).length; };
  function drawDistance(S, g) {
    const p = S.p, G = GL(), A = AP(), nar = g.w < 640, s0 = S.tw, F0 = [0, 0, 0];
    const sc = G.scene(S, 'distance', K => {
      const T = K.T; K.lab({ top: 'slate', room: 0.34, w: 1.7, d: 0.95 }); const B = A.coulomb(K, { at: [0, 0, 0] });
      // centimetres from ball to ball, printed on a strip that follows the arm's end
      const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 72; const x = cv.getContext('2d'), a1 = thOf(0.30) + 0.10; x.fillStyle = '#F1EBDA'; x.fillRect(0, 0, 2048, 72); x.fillStyle = '#231A0E'; x.textAlign = 'center'; x.font = '700 40px "IBM Plex Sans",sans-serif'; for (let c = 3; c <= 30; c++) { const u = thOf(c / 100) / a1 * 2048, big = c % 6 === 0 || c === 4 || c === 9; x.fillRect(u - 1.5, 0, 3, big ? 26 : 14); if (big) x.fillText(c === 30 ? '30 cm' : String(c), u, 64); }
      const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; K.sc.trash.push(tx); const n = 60, v = [], uv = [], id = [], rr = CA + 0.026; for (let i = 0; i <= n; i++) { const q = B.phi + a1 * i / n; v.push(rr * Math.cos(q), rr * Math.sin(q), B.z0 - 0.022, rr * Math.cos(q), rr * Math.sin(q), B.z0 - 0.040); uv.push(i / n, 1, i / n, 0); if (i < n) id.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
      const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(v, 3)); gg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); gg.setIndex(id); gg.computeVertexNormals(); K.mesh(gg, 'paper', { cast: false, m: { map: tx, color: '#FFFFFF' } }); [0.02, a1 / 2, a1 - 0.02].forEach(q => K.cyl(0.002, B.z0 - 0.058, 'brass', { at: [rr * Math.cos(B.phi + q), rr * Math.sin(B.phi + q), 0.02] }));
      const ch = A.charges(K, 80, { r: 0.0026 }), D = A.fib(26), ar = [K.arrow(AMB, 0.0034), K.arrow(AMB, 0.0034)];
      const mt = K.meter('TWIST OF THE WIRE', { at: [0.40, -0.16, 0], rot: [0, 0, 0.30], w: 0.15, h: 0.088 }), mf = K.meter('PUSH BETWEEN THE BALLS', { at: [0.40, 0.03, 0], rot: [0, 0, 0.30], w: 0.15, h: 0.088 });
      const ln = A.lines(K, 400, 6, { w: 0.0011, gap: 1e6, colour: '#8FB4E8', alpha: 0.9 }), fr = A.lines(K, 1, 41, { w: 0.0032, gap: 1e6, colour: '#FFD98A' }), ax = frameAxes(), L0 = whyLines(bestTurn()); let sig = '';
      return s => {
        const q = s.tw; B.set(q.knob, q.a); let k = 0; [B.fixedAt, B.moveAt].forEach(c => D.forEach(d => ch.at(k++, c[0] + d[0] * 0.0152, c[1] + d[1] * 0.0152, c[2] + d[2] * 0.0152, 1, 1, q.q / 40e-9 > (k % 26) / 26 ? 1 : 0))); ch.done(k);
        const u = [0, 1, 2].map(i => (B.moveAt[i] - B.fixedAt[i]) / q.r), len = clamp(q.F / 0.004, 0, 2.2) * 0.075, up = [0, 0, 0.0]; ar[0].set(B.moveAt.map((c, i) => c + u[i] * 0.018 + up[i]), B.moveAt.map((c, i) => c + u[i] * (0.022 + len))); ar[1].set(B.fixedAt.map((c, i) => c - u[i] * 0.018), B.fixedAt.map((c, i) => c - u[i] * (0.022 + len)));
        mt.show(q.twist.toFixed(0), '°', '#FFC56B', 'read at the knob and the arm'); mf.show((q.F * 1000).toFixed(2), 'mN', '#9FE0A8', (q.r * 100).toFixed(1) + ' cm apart');
        ln.visible = fr.visible = !!s.p.why; if (s.p.why) { const key = q.r.toFixed(3); if (key !== sig) { sig = key; const C = B.fixedAt; L0.forEach((d, i) => { const hit = inFrame(d, q.r, ax), P = [0.016, 0.06, 0.12, 0.18, 0.25, 0.34].map(r => C.map((c, j) => c + d[j] * r)); ln.set(i, P, hit ? 1 : 0.20, hit ? '#FFE9B8' : '#6F93C8'); }); ln.done();
          const e = FRH / q.r, E = [], pt = (a, b) => { const t = [Math.tan(a), Math.tan(b)], v = [0, 1, 2].map(j => ax[0][j] + ax[1][j] * t[0] + ax[2][j] * t[1]), l = hyp(...v); return C.map((c, j) => c + v[j] / l * q.r); }; for (let i = 0; i <= 10; i++) E.push(pt(-e + e * i / 5, -e)); for (let i = 1; i <= 10; i++) E.push(pt(e, -e + e * i / 5)); for (let i = 1; i <= 10; i++) E.push(pt(e - e * i / 5, e)); for (let i = 1; i <= 10; i++) E.push(pt(-e, e - e * i / 5)); fr.set(0, E, 1).done(); s._frameAt = pt(0, e); } }
        s._B = { knob: [0, 0, B.top + 0.03], mv: B.moveAt, fx: B.fixedAt, wire: [0, 0, B.z0 + (B.top - B.z0) * 0.42] };
      };
    }, { radius: 0.6, env: 0.42, key: 1.7, frame: [[-0.25, -0.20, 0.03], [0.42, 0.10, 0.44]], frameN: [[-0.25, -0.22, 0], [0.45, 0.14, 0.46]], view: { theta: -1.42, phi: 0.46 } });
    G.draw(g, S, sc, { bg: BG }); void F0; const b = S._B; if (!b) return;
    G.handle(g, S, b.knob, 'knob', { r: 17 });
    G.labels(g, S, [{ at: b.mv, text: cm(s0.r, 1) + ' apart', sub: 'centre to centre', side: 'r', r: 14 }, !nar && { at: b.wire, text: 'fine wire, twisted ' + s0.twist.toFixed(0) + '°', sub: 'the stripe shows the twist · drawn thicker', side: 'l', r: 6 }, !nar && { at: b.knob, text: 'turn the knob', side: 'r', r: 24, colour: '#FFE0A0' }, p.why && S._frameAt && { at: S._frameAt, text: 'the frame catches ' + caught(s0.r) + ' of 400 lines', sub: 'lines of the fixed ball alone', side: 't', colour: '#FFE9B8' }]);
    const N0 = S.pins, last = N0[N0.length - 1], half = N0.find(q => last && q !== last && Math.abs(q.r / last.r - 2) < 0.06), dbl = N0.find(q => last && q !== last && Math.abs(last.r / q.r - 2) < 0.12), moving = Math.abs(s0.w) > 0.02;
    kit().header(g, moving ? 'The arm swings, and settles where twist and push balance' : p.damp ? 'Damp air: the charge is leaking away, and the push with it' : half ? 'Half as far, ' + (last.F / half.F).toFixed(1) + ' times the push: ' + mN(last.F, 2) : dbl ? 'Twice as far, only ' + (last.F / dbl.F).toFixed(2) + ' of the push: ' + mN(last.F, 2) : 'At ' + cm(s0.r, 1) + ' the balls push each other away with ' + mN(s0.F, 2),
      'both balls +40 nC · turning the knob twists the wire, and the wire pushes the balls together' + (N0.length ? ' · ' + N0.length + (N0.length > 1 ? ' readings' : ' reading') + ' on your graph' : ''));
  }

  /* ---- 9 · the floating ball ---- */
  const LOWZ = 0.165, LR = 0.04, UR = 0.015, WHOME = [0.235, -0.10, 0.17], RHOME = [-0.20, -0.13, 0.055];
  function drawMagnitude(S, g) {
    const p = S.p, G = GL(), A = AP(), nar = g.w < 640;
    const sc = G.scene(S, 'magnitude', K => {
      const T = K.T; K.lab({ top: 'slate', room: 0.30 }); const bal = K.balance({ at: [0, 0.02, 0] }), top = 0.575;
      K.lathe([[0, 0], [0.026, 0], [0.026, 0.003], [0.006, 0.008], [0.005, LOWZ - LR - 0.058], [0, LOWZ - LR - 0.058]], 'glass', { at: [0, 0.04, 0.058], m: { opacity: 0.35, color: '#CFE4EC' } });
      const low = K.sphere(LR, 'gloss', { at: [0, 0.04, LOWZ], m: { color: '#E9E4D8', roughness: 0.2, emissive: '#FF3A2A', emissiveIntensity: 0 } });
      // the thread hangs from an arm behind, straight through the hollow ball
      K.box([0.12, 0.10, 0.014], 'castIron', { at: [0, 0.20, 0.007], bevel: 0.003 }); K.cyl(0.006, top + 0.02, 'chrome', { at: [0, 0.20, 0.012] }); K.box([0.022, 0.026, 0.022], 'castIron', { at: [0, 0.20, top], bevel: 0.003 }); K.rod([0, 0.20, top], [0, 0.035, top], 0.004, 'chrome'); K.rod([0, 0.04, LOWZ + LR], [0, 0.04, top], 0.0005, 'glow', { m: { color: '#C9D6E8' }, cast: false });
      // centimetres above the lower ball's centre; the mark at 12
      const rl = K.box([0.052, 0.004, 0.42], 'wood', { at: [-0.075, 0.075, LOWZ + 0.21], bevel: 0.001 }), sf = K.screen(0.050, 0.42, { at: [-0.075, 0.0728, LOWZ + 0.21], rot: [HP, 0, 0], lit: false, clear: true, px: 200 }); void rl; sf.paint('r', (x, W, H) => { x.fillStyle = '#F4ECD9'; x.fillRect(0, 0, W, H); x.fillStyle = '#23180C'; x.textAlign = 'right'; x.textBaseline = 'middle'; x.font = '700 44px "IBM Plex Sans",sans-serif'; for (let c = 0; c <= 42; c++) { const y = H - c / 42 * H; x.fillRect(W - (c % 6 ? 34 : 62), y - 2, c % 6 ? 34 : 62, 4); if (c % 6 === 0 && c && c < 42) x.fillText(String(c), W - 72, y); } x.fillStyle = '#D9402F'; x.fillRect(0, H - 12 / 42 * H - 5, W, 10); }); K.cyl(0.003, LOWZ + 0.02, 'chrome', { at: [-0.075, 0.080, 0] });
      const up = K.group({ at: [0, 0.04, 0.3] }), ub = K.sphere(UR, 'gloss', { in: up, m: { color: '#F6F2E8', roughness: 0.3, emissive: '#FF3A2A', emissiveIntensity: 0 } }), RC = ['#E8B23A', '#4FA3D9', '#D9604F', '#6DB56F', '#B07BD0', '#E88A3A', '#4FC1B0', '#C9C24A'], rg = RC.map((c, i) => K.lathe([[0.0085, 0], [0.024, 0], [0.024, 0.0016], [0.0085, 0.0016]], 'paper', { in: up, at: [0, 0, 0.0128 + i * 0.0026], m: { color: c } }));
      K.box([0.09, 0.07, 0.010], 'wood', { at: [RHOME[0], RHOME[1], 0.005], bevel: 0.002 }); K.cyl(0.006, 0.075, 'wood', { at: [RHOME[0], RHOME[1], 0.008] }); const spare = RC.map((c, i) => K.lathe([[0.0085, 0], [0.024, 0], [0.024, 0.0016], [0.0085, 0.0016]], 'paper', { at: [RHOME[0], RHOME[1], 0.011 + (7 - i) * 0.0045], m: { color: c } }));
      const wd = K.group({ at: WHOME }); K.rod([0, 0, 0], [0.13, -0.05, 0.05], 0.0042, 'plastic', { in: wd, m: { color: '#2F86C8' } }); K.sphere(0.0085, 'chrome', { in: wd }); K.box([0.10, 0.08, 0.05], 'plastic', { at: [WHOME[0], WHOME[1], 0.025], m: { color: '#2A3548' }, bevel: 0.006 }); K.cyl(0.020, 0.10, 'brass', { at: [WHOME[0], WHOME[1], 0.05], r2: 0.012 });
      const mu = K.meter('PUSH ON THE FLOATING BALL', { at: [0.17, 0.13, 0], rot: [0, 0, 0.12], w: 0.14, h: 0.082 }), ch = A.charges(K, 700, { r: 0.0021 }), ar = [K.arrow(AMB, 0.0030), K.arrow(AMB, 0.0030)], big = A.charges(K, 16, { r: 0.0052, order: 9, lift: 3 }), pr = A.lines(K, 36, 12, { w: 0.0009, gap: 1e6, colour: '#FFE2A0', alpha: 0.9 }), D0 = A.fib(240), D1 = A.fib(60);
      return s => {
        const q = s.fl, z = LOWZ + q.z, Y = 0.04; up.position.z = z; low.material.emissiveIntensity = 0.45 * s.qLow / 240; ub.material.emissiveIntensity = 0.45 * s.qUp / 60; rg.forEach((r, i) => { r.visible = i < s.p.rings; }); spare.forEach((r, i) => { r.visible = i >= s.p.rings; });
        const pairs = !!s.p.pairs; let k = 0; if (!pairs) { for (let i = 0; i < Math.round(s.qLow); i++) { const d = D0[(i * 89) % 240]; ch.at(k++, d[0] * LR * 1.01, Y + d[1] * LR * 1.01, LOWZ + d[2] * LR * 1.01, 1); } for (let i = 0; i < Math.round(s.qUp); i++) { const d = D1[(i * 23) % 60]; ch.at(k++, d[0] * UR * 1.02, Y + d[1] * UR * 1.02, z + d[2] * UR * 1.02, 1, 0.8); } } ch.done(k);
        const nl = Math.round(s.qLow / 20), nu = Math.round(s.qUp / 20), pl = i => { const a = (i + 0.5) / Math.max(1, nl) * TAU; return [0.026 * Math.cos(a), Y - 0.012 + 0.018 * Math.sin(a), LOWZ + 0.024]; }, pu = i => { const a = nu > 1 ? i / nu * TAU + 0.5 : 0; return [nu > 1 ? 0.0085 * Math.cos(a) : 0, Y - 0.012, z + (nu > 1 ? 0.0085 * Math.sin(a) : 0)]; }; k = 0; big.visible = pr.visible = pairs; if (pairs) { for (let i = 0; i < nl; i++) big.at(k++, ...pl(i), 1); for (let i = 0; i < nu; i++) big.at(k++, ...pu(i), 1); big.done(k); k = 0; for (let i = 0; i < nl; i++) for (let j = 0; j < nu; j++) { const a = pl(i), b = pu(j); pr.set(k++, Array.from({ length: 12 }, (_, m) => a.map((v, h) => lerp(v, b[h], m / 11))), 0.9); } for (; k < 36; k++) pr.set(k, null); pr.done(); }
        const len = clamp(q.F / 0.004, 0, 1.6) * 0.07; [ar[0], ar[1]].forEach(a => { a.visible = false; }); if (len > 0.004) { ar[0].set([0.030, Y, z], [0.030, Y, z + 0.008 + len]); ar[1].set([LR + 0.012, Y, LOWZ], [LR + 0.012, Y, LOWZ - 0.008 - len]); }
        wd.position.set(...s.wand); bal.show(M.scaleReading({ rings: s.p.rings }, q).toFixed(2), 'g'); mu.show((q.F * 1000).toFixed(2), 'mN', '#FFC56B', (q.z * 100).toFixed(1) + ' cm above');
        if (s.ringAt) { const i = s.p.rings; if (spare[i]) { spare[i].position.set(...s.ringAt); s._ringMoved = i; } } else if (s._ringMoved != null) { spare[s._ringMoved].position.set(RHOME[0], RHOME[1], 0.011 + (7 - s._ringMoved) * 0.0045); s._ringMoved = null; }
      };
    }, { radius: 0.5, env: 0.42, key: 1.7, frame: [[-0.235, -0.12, 0], [0.30, 0.12, 0.49]], frameN: [[-0.21, -0.12, 0], [0.25, 0.12, 0.50]], view: { theta: -1.52, phi: 0.10 } });
    G.draw(g, S, sc, { bg: BG });
    const q = S.fl, z = LOWZ + q.z, atMark = Math.abs(q.z - 0.12) < 0.004, sit = q.z <= LR + UR + 0.001, P = M.pairsOf({ qLow: S.qLow, qUp: S.qUp });
    G.handle(g, S, S.wand, 'wand'); G.handle(g, S, S.ringAt || [RHOME[0], RHOME[1], 0.062], 'ring');
    G.labels(g, S, [{ at: [UR, 0.04, z], text: nC(S.qUp), sub: p.rings ? p.rings + (p.rings > 1 ? ' paper rings' : ' paper ring') : 'no rings', side: 'r', r: 26, colour: '#FFB3AD' }, { at: [-LR, 0.04, LOWZ], text: nC(S.qLow), side: 'l', colour: '#FFB3AD', r: 8 }, !nar && { at: S.wand, text: 'charged wand: 20 nC a touch', sub: 'drag it to either ball', side: 'r', r: 16, colour: '#FFE0A0' }, !nar && { at: [RHOME[0], RHOME[1], 0.062], text: 'paper rings, 0.10 g each', sub: 'drag one to the floating ball', side: 'l', r: 16, colour: '#FFE0A0' }, { at: [-0.05, 0.073, LOWZ + 0.12], text: '12 cm mark', side: 'l', colour: '#FF9A8E', r: 8 }, p.pairs && { at: [0, 0.03, LOWZ + LR + (q.z - LR - UR) * 0.55], text: Math.round(S.qLow / 20) + ' × ' + Math.round(S.qUp / 20) + ' = ' + P.pairs + ' pairs', side: 'r', r: 30, colour: '#FFE2A0' }]);
    kit().header(g, sit ? 'Too little push: the ball sits on the lower one' : atMark ? 'It floats at the mark: the push is ' + mN(q.F) + ', and nothing is holding it up' : Math.abs(q.v) > 0.01 ? (q.v > 0 ? 'The push wins: the ball climbs' : 'Its weight wins: the ball sinks') : 'It floats ' + cm(q.z, 1) + ' up, where the push is ' + mN(q.F),
      p.pairs ? 'one dot stands for 20 nC · each pair pushes ' + (P.each && q.z ? mN(P.each * Math.pow(0.12 / q.z, 2)) : '0') + ' at this distance · every pair pushes both ways' : 'the floating ball weighs ' + (0.1 * (1 + p.rings)).toFixed(1) + ' g with its rings · the balance feels the same push, downward');
  }

  const STAGE = { field: drawField, distance: drawDistance, magnitude: drawMagnitude };
  /* ============================================================ */
  function setup(S) {
    const p = S.p; S.ts = 0;
    S.GL = [-0.6, 0, HZ]; S.GR = [0.6, 0, HZ]; S.qR = p.setup === 'field' ? 0 : p.qR; S.tb = [0, 0, HZ]; S.tv = [0, 0, 0];
    S.tw = M.twistStart({ knob: 36, damp: 0 }); S.pins = []; S.fl = M.floatStart({ qLow: p.qLow, qUp: p.qUp, rings: p.rings }); S.qLow = p.qLow; S.qUp = p.qUp; S.wand = WHOME.slice(); S.ringAt = null;
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -HP, phi: 0.3, dist: 1, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.15; S.cam.maxDist = 40; S.camFor = p.setup; }
  }
  function step(S, dt) { S.ts += dt; const p = S.p; if (p.setup === 'field') { S.qR = lerp(0, p.qR, ease((S.ts - 0.6) / 1.4)); }
    if (p.setup === 'distance') { M.twistStep(S.tw, { knob: p.knob, damp: p.damp ? 1 : 0 }, dt); if (Math.abs(S.tw.w) < 0.01 && S.ts > 1) { const l = S.pins.find(q => Math.abs(q.r - S.tw.r) < 0.004); if (!l) S.pins.push({ r: S.tw.r, F: S.tw.F }); } }
    if (p.setup === 'magnitude') { S.qLow += clamp(p.qLow - S.qLow, -80 * dt, 80 * dt); S.qUp += clamp(p.qUp - S.qUp, -40 * dt, 40 * dt); M.floatStep(S.fl, { qLow: S.qLow, qUp: S.qUp, rings: p.rings }, dt); } }
  function onDrag(S, e) {
    if (e.phase !== 'move') return; const box = (q, a, b) => q.map((v, i) => clamp(v, a[i], b[i]));
    if (e.id === 'gL' || e.id === 'gR') { const k = e.id === 'gL' ? 'GL' : 'GR', q = S[k].slice(); q[2] -= GR * 1.35; const r = planeDrag(S, e, q); r[2] += GR * 1.35; S[k] = box(r, [-1.5, -1, 0.9], [1.5, 1, 2.5]); }
    if (e.id === 'tb') S.tb = box(planeDrag(S, e, S.tb), [-1.6, -1, 0.8], [1.6, 1, 2.6]);
  }
  const SETUPS = [{ value: 'distance', label: 'd' }, { value: 'magnitude', label: 'm' }, { value: 'field', label: 'field', teaches: ['C1.5'] }];
  L.register({ id: 'g8c-electric-force', grade: 8, unit: '8C', topics: ['C1', 'C2'], subject: 'physics', name: 'The Electric Force Bench', chapter: 'Noncontact Forces and Fields', exams: ['NGSS MS-PS2-3', 'CAST'], is3D: true, bloom: false, autoplay: true,
    params: { knob: 36, damp: false, why: false, qLow: 80, qUp: 20, rings: 0, pairs: false, setup: 'field', qL: 300, qR: 300, show: 'seeds', ball: 'hold' }, presets: [], controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] }],
    setup, step, onDrag, drawStage: (S, g) => STAGE[S.p.setup](S, g), plots: [], readouts: () => [], equation: () => '', problems: [], walkthrough: [], quiz: [], notes: '' });
  L.models = L.models || {}; L.models['g8c-electric-force'] = M;
})(window.InsightLab);
