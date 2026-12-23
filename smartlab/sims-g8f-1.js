/* ============================================================
   GRADE 8 · UNIT F · LAB 1 — The Mutation Lab (F1.1–F1.5)

   One letter → one chain → one blood sample → a whole genome → a plate of bacteria → a family.
     change     walk along the haemoglobin gene, edit a letter, and stand in the builder while it reads the result
   Drawing: window.A3_8F (a3-g8f.js) on GL3. Design sheets: docs/labs/8f-sheets.md; notes: docs/labs/8f.md.
   ============================================================ */
(function () {
  'use strict';
  const L = window.InsightLab, Camera = L.Camera, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const kit = () => window.KITMS;

  /*MODEL*/
  const UTR5 = 'ACATTTGCTTCTGACACAACTGTGTTCACTAGCAACCTCAAACAGACACC';
  const CDS = 'ATGGTGCATCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGGCTGCTGGTGGTCTACCCTTGGACCCAGAGGTTCTTTGAGTCCTTTGGGGATCTGTCCACTCCTGATGCTGTTATGGGCAACCCTAAGGTGAAGGCTCATGGCAAGAAAGTGCTCGGTGCCTTTAGTGATGGCCTGGCTCACCTGGACAACCTCAAGGGCACCTTTGCCACACTGAGTGAGCTGCACTGTGACAAGCTGCACGTGGATCCTGAGAACTTCAGGCTCCTGGGCAACGTGCTGGTCTGTGTGCTGGCCCATCACTTTGGCAAAGAATTCACCCCACCAGTGCAGGCTGCCTATCAGAAAGTGGTGGCTGGTGTGGCTAATGCCCTGGCCCACAAGTATCACTAA';
  const UTR3 = 'GCTCGCTTTCTTGCTGTCCAATTTCTATTAAAGGTTCCTTTGTTCCCTAAGTCCAACTACTAAACTGGGGGATATTATGAAGGGCCTTGAGCATCTGGATTCTGCCTAATAAAAAACATTTATTTTCATTGC';
  const AA1 = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', TCAG = 'TCAG';
  const aaOf = w => AA1[TCAG.indexOf(w[0]) * 16 + TCAG.indexOf(w[1]) * 4 + TCAG.indexOf(w[2])];
  const NAME = { F: 'phenylalanine', L: 'leucine', S: 'serine', Y: 'tyrosine', C: 'cysteine', W: 'tryptophan', P: 'proline', H: 'histidine', Q: 'glutamine', R: 'arginine', I: 'isoleucine', M: 'methionine', T: 'threonine', N: 'asparagine', K: 'lysine', V: 'valine', A: 'alanine', D: 'aspartic acid', E: 'glutamic acid', G: 'glycine' };
  const SHORT = { F: 'Phe', L: 'Leu', S: 'Ser', Y: 'Tyr', C: 'Cys', W: 'Trp', P: 'Pro', H: 'His', Q: 'Gln', R: 'Arg', I: 'Ile', M: 'Met', T: 'Thr', N: 'Asn', K: 'Lys', V: 'Val', A: 'Ala', D: 'Asp', E: 'Glu', G: 'Gly' };
  function read(cds) { const w = []; let p = ''; for (let i = 0; i + 2 < cds.length; i += 3) { const c = cds.substr(i, 3), a = aaOf(c); w.push(c); if (a === '*') break; p += a; } return { p, w }; }
  const REF = read(CDS).p, MEMO = {};
  /* the edit → the new letters, the chain, and what kind of difference it makes: same · one · after · early · long · lost · short (whole beads out) */
  function edit(p) {
    const key = [p.kind, p.pos, p.base, p.nOut].join(); if (MEMO[key]) return MEMO[key];
    const i = p.pos - 1, full = CDS + UTR3; let s, out = '', add = 0;
    if (p.kind === 'swap') { out = CDS[i]; s = full.slice(0, i) + p.base + full.slice(i + 1); add = 1; } else if (p.kind === 'out') { out = CDS.substr(i, p.nOut); s = full.slice(0, i) + full.slice(i + p.nOut); } else { s = full.slice(0, i) + p.base + full.slice(i); add = 1; }
    const lost = s.slice(0, 3) !== 'ATG', R = lost ? { p: '', w: [] } : read(s), q = R.p; let a = 0; while (a < q.length && q[a] === REF[a]) a++;
    const slip = p.kind === 'in' || (p.kind === 'out' && out.length % 3 !== 0); let cls;
    if (lost) cls = 'lost'; else if (q === REF) cls = 'same'; else if (slip) cls = 'after'; else if (q.length < REF.length && p.kind === 'swap') cls = 'early'; else if (q.length > REF.length) cls = 'long'; else if (p.kind === 'out') cls = q.length >= REF.length - 1 ? 'short' : 'early'; else cls = 'one';
    /* which beads are not the usual ones, once a whole missing bead is allowed for */
    const back = cls === 'short' ? 1 : 0, diff = i2 => !(q[i2] === REF[i2] && (cls !== 'after' || i2 < a)) && !(back && i2 >= a && q[i2] === REF[i2 + back]);
    return (MEMO[key] = { s, out, add, i, p: q, w: R.w, cls, first: a, n: q.length, diff, lost, moot: p.kind === 'swap' && out === p.base });
  }
  L.models = L.models || {}; L.models['g8f-mutations'] = { edit, read, CDS, REF };
  /*END MODEL*/

  const BASES = ['A', 'C', 'G', 'T'], NEW = '#F25CB8', USUAL = '#5FB2EA', GHOST = '#A9C4DA';
  const editSay = p => p.kind === 'swap' ? 'letter ' + p.pos + ', ' + CDS[p.pos - 1] + ' swapped for ' + p.base : p.kind === 'out' ? (p.nOut === 1 ? 'letter ' + p.pos + ' (' + CDS[p.pos - 1] + ') taken out' : 'letters ' + p.pos + ' to ' + (p.pos + p.nOut - 1) + ' (' + CDS.substr(p.pos - 1, p.nOut) + ') taken out') : 'an extra ' + p.base + ' put in before letter ' + p.pos;

  /* ============================================================
     STATE
     ============================================================ */
  const RATE = 5.6;                                              // beads a second in a living cell
  function setup(S) {
    const p = S.p; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.5, phi: 0.14, dist: 6, target: [0, 0, 0.4], fov: 0.72 }); S.camFor = p.setup; S.cam.minDist = 1.5; S.cam.maxDist = 16; }
    S.ta = 0; S.c = 0; S.tf = 0; S.tc = 0;
  }
  const COPY = 3;                                                // seconds: the working copy lifts off and slides to its start
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'change') {
      const E = edit(p), end = Math.max(0, E.n - 1), we = Math.floor((p.pos - 1) / 3); S.tc += dt; if (S.tc < COPY) return;
      if (E.lost) { S.c = Math.min(12, S.c + dt * 2); if (S.c >= 12) S.tf += dt; return; }
      const near = p.speed !== 'slow' && Math.abs(S.c - we + .6) < 1.5, r = near ? .75 : p.speed === 'slow' ? 1 : p.speed === 'x3' ? RATE * 3 : RATE; if (S.c < end) S.c = Math.min(end, S.c + r * dt); else S.tf += dt;
    }
  }

  /* ============================================================
     1 · CHANGE — inside the builder
     ============================================================ */
  const DX = .13, RS = .80, S3 = 3 * DX, ZD = -1.13, HP = .158, ZR = -1.66, BEAD = .084;
  /* wide: the builder stands left and its chain spreads to the right; phone: the builder in the middle, the chain above it */
  const LAY = { wide: { XB: -1.45, RL: 2.9, x0: -.36, x1: 2.72, z0: 1.50, dz: -.19, zf: .92, XN: .35, XG: 1.95, sc: .125 }, slim: { XB: 0, RL: 1.36, x0: -1.24, x1: 1.24, z0: 1.70, dz: .185, zf: 2.16, XN: -.62, XG: .62, sc: .088 } };
  const lay = S => LAY[S._nar ? 'slim' : 'wide'];
  const COMP = { A: 'T', T: 'A', G: 'C', C: 'G' };
  let PATH = null;
  /* the way the chain takes: up the tunnel, then to and fro in rows above the builder */
  function chainPath(tun, Y) {
    const P = []; for (let z = .76; z < 1.52; z += .02) { const t = tun(z / RS); P.push([Y.XB + t[0] * RS, t[1] * RS, z]); } const R = Math.abs(Y.dz) / 2, up = Y.dz > 0 ? 1 : -1; let x = Y.XB, z = Y.z0, dir = 1;
    if (up > 0) P.push([x, .03, 1.58], [x + .02, .02, 1.64], [x + .08, 0, z]); else { for (let a = 0; a <= 1; a += .1) P.push([x + .16 - .16 * Math.cos(a * Math.PI / 2), .03, 1.52 + .14 * Math.sin(a * Math.PI / 2)]); for (x += .16; x < Y.x0 - .16; x += .03) P.push([x, .02, 1.66]); for (let a = 0; a <= 1; a += .1) P.push([x + .16 * a, .01, 1.66 - .16 * a * a]); x += .16; }
    for (let k = 0; k < 9; k++) { const e = dir > 0 ? Y.x1 : Y.x0; for (; dir > 0 ? x < e : x > e; x += dir * .03) P.push([x, 0, z]); for (let a = -Math.PI / 2; a <= Math.PI / 2; a += .2) P.push([e + dir * Math.cos(a) * R, 0, z + up * (R + Math.sin(a) * R)]); z += Y.dz; dir = -dir; x = e; }
    const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2])); return { P, D };
  }
  const onPath = d => { const { P, D } = PATH; if (d <= 0) return P[0]; let a = 0, b = D.length - 1; if (d >= D[b]) return P[b]; while (b - a > 1) { const m = (a + b) >> 1; D[m] <= d ? a = m : b = m; } const f = (d - D[a]) / (D[b] - D[a]); return [lerp(P[a][0], P[b][0], f), lerp(P[a][1], P[b][1], f), lerp(P[a][2], P[b][2], f)]; };
  /* a chain that cannot fold: a loose tangle, the same one every time for the same edit */
  function tangle(n, seed) { const r = window.A3_8F.rng(seed), P = []; let p = [0, 0, 0], d = [1, 0, 0]; for (let i = 0; i < n; i++) { P.push(p); const l = Math.hypot(...p); d = [0, 1, 2].map(k => d[k] * .72 + (r() - .5) * 1.5 - p[k] * .16 * l); const m = Math.hypot(...d); d = d.map(v => v / m); p = [0, 1, 2].map(k => p[k] + d[k]); } return P; }
  const FOLDS = E => E.cls === 'same' || E.cls === 'one' || E.cls === 'short' || (E.cls === 'long' && E.n < 170 && E.first >= 140);
  function drawChange(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, E = edit(p), nar = S._nar = g.w < K0.NARROW, Y = lay(S), XB = Y.XB, RL = Y.RL;
    const sc = G.scene(S, 'change' + nar, K => {
      const T = K.T; K.fluid('#2E5A78', '#0C1826'); const rb = A.ribosome(K, { step: S3 / RS, at: [XB, 0, 0] }); rb.scale.setScalar(RS); PATH = chainPath(z => rb.tunnel(z), Y); const pl = new T.Plane(new T.Vector3(-1, 0, 0), 0);
      const st = A.strand(K, { dx: DX, cap: 120 }), mk = K.swarm(24, new T.BoxGeometry(1, .012, 1), new T.MeshBasicMaterial({ color: NEW, transparent: true, opacity: .55, toneMapped: false, depthWrite: false }), { cast: false, receive: false, order: 1 });
      const tr = [0, 1, 2, 3].map(() => A.trna(K, { h: .58 })), tb = K.swarm(4, .042, 'gloss', { m: { color: '#FFFFFF', roughness: .3 } });
      const ch = A.chain(K, { cap: 200, r: .040 }), gh = A.chain(K, { cap: 160, r: .024 }), rail = A.wordRail(K, { w: S3, h: .16, at: [0, -.16, -.235], plane: pl });
      // the whole gene as an engraved rail, 444 letters end to end
      K.box([RL * 2 + .12, .05, .085], 'iron', { at: [0, -.1, ZR], m: { color: '#2A3442', roughness: .5 }, bevel: .012 }); const eng = K.screen(RL * 2, .075, { at: [0, -.1262, ZR], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true }); eng.paint('r', (x, W, H) => { for (let i = 1; i <= 444; i++) { x.fillStyle = A.LET[CDS[i - 1]]; x.fillRect((i - 1) / 444 * W, H * .06, W / 444 * .8, H * .36); } x.fillStyle = '#E8EEF8'; x.textBaseline = 'alphabetic'; x.font = '600 ' + H * .50 + 'px ' + A.SANS; [1, 50, 100, 150, 200, 250, 300, 350, 400, 444].forEach(v => { x.textAlign = v === 1 ? 'left' : v === 444 ? 'right' : 'center'; x.fillText(String(v), (v - .5) / 444 * W, H * .95); }); });
      const pin = K.group(); K.box([.018, .07, .13], 'chrome', { in: pin, at: [0, -.1, ZR], bevel: .004 });
      const haem = [0, 1].map(() => A.haem(K, { r: .085 })), nz = new T.Vector3(0, 0, 1), nv = new T.Vector3(), q = new T.Quaternion(), qy = new T.Quaternion(), v = new T.Vector3(), ax = new T.Vector3(0, 0, 1);
      const F = A.betaFold(), hc = [0, 1, 2].map(k => (A.HEM.B[0][k] - A.HB0[k]) / 38), hn = A.HEM.B[1];
      return s => {
        const p = s.p, E = edit(p), u = sm(.2, 1.6, s.tc), sl = sm(1.5, COPY, s.tc), i = Math.floor(s.c), f = s.c - i, sh = sm(.45, .98, f), cc = i + sh, half = 27; st.begin(); let nm = 0;
        /* DNA: the edited gene, centred on the edit, twisting away on both sides; it opens while it is copied */
        const mid = E.i + (E.add ? .5 : 0), open = sm(0, .5, s.tc) * (1 - sm(1.4, 2.2, s.tc)) * .16; let a = null, b = null; const c0 = Math.round(mid) - half, c1 = c0 + 2 * half;
        for (let k = c0; k <= c1; k++) { const all = k < 0 ? UTR5[UTR5.length + k] : E.s[k]; if (!all) { a = b = null; continue; } const x = (k - mid + .5) * DX, d = Math.max(0, Math.abs(x) - 1.55), th = Math.sign(x) * d * 4.6, op = open * Math.exp(-x * x * .6); a = st.put(all, x, ZD + op, HP, th, 1, null, a); b = st.put(COMP[all], x, ZD - op, -HP, th, 1, null, b); if (E.add && k === E.i && !E.moot) mk.at(nm++, x, .06, ZD, [DX * 1.02, 1, HP * 2.5]); }
        if (!E.add) mk.at(nm++, 0, .06, ZD, [.02, 1, HP * 2.7]);
        [...E.out].forEach((c, k) => { if (!E.moot) st.put(c, (k - (E.out.length - 1) / 2) * DX, ZD - .33, -.08, .0, .92, null, null); });
        /* the working copy: lifts off the gene beside the edit, slides to its first letter, then runs through the builder */
        const hd = lerp(mid - .5, 1 + (E.lost ? s.c * 3 : cc * 3), sl), xo = lerp(0, XB, sl), zc = lerp(ZD, .02, u), yc = -.02 - .5 * Math.sin(u * Math.PI); let m = null; if (s.tc > .02) for (let k = Math.round(hd) - half + 6; k <= Math.round(hd) + half + 14; k++) { const c = k < 0 ? UTR5[UTR5.length + k] : E.s[k]; if (!c || k < -40) { m = null; continue; } const x = xo + (k - hd) * DX; if (Math.abs(x) > 3.6) { m = null; continue; } m = st.put(c === 'T' ? 'U' : c, x, zc, -.09, 0, 1, null, m); if (E.add && !E.moot && k === E.i) mk.at(nm++, x, .02, zc + .01, [DX * 1.04, 1, .23]); }
        st.position.y = 0; st.done(); mk.done(nm);
        /* the carriers: old one leaving, one holding the chain, new one arriving */
        const live = s.tc >= COPY && !E.lost, tEnd = s.c >= E.n - 1; let nb = 0; for (let k = 0; k < 4; k++) { const j = i - 1 + k, t = tr[k], rel = j - i - sh; t.visible = live && j >= 0 && j < E.n && k < 3 && !(tEnd && s.tf > .4); if (!t.visible) continue; let x = rel * S3, y = .10, z = .13; const inn = j === i + 1 ? 1 - sm(.0, .42, f) : 0, off = j === i - 1 ? sm(-1.0, -1.9, rel) : 0; x += inn * .75 - off * .5; y -= inn * 1.0 + off * 1.0; z += inn * .35 + off * .25; t.position.set(XB + x, y, z); if (j === i + 1) { tb.at(nb, XB + x, y + .03, z + .58 * 1.06 + .02); tb.tint(nb++, E.diff(j) ? NEW : USUAL); } } tb.done(nb);
        rail.visible = live; if (live) { rail.words(p.kind + p.pos + p.base + p.nOut, E.p.split('').map((c, k) => [SHORT[c], E.diff(k) ? '#F7A6D8' : '#A9D4F2'])); rail.position.x = XB - cc * S3; pl.constant = XB + S3 * .5 + (s.tf > 0 ? 0 : (f < .42 ? 0 : S3) - sh * S3); }
        /* the chain: along its rows while it grows, then into its fold, or into a tangle that is broken up */
        const n = live ? Math.min(E.n, i + 1) : 0, fo = sm(1.0, 3.6, s.tf), ok = FOLDS(E), brk = ok ? 0 : sm(4.2, 7, s.tf), spin = s.ta * .35; if (!s.tg || s.tgk !== E) { s.tg = tangle(Math.max(2, E.n), 11 + E.n); s.tgk = E; } qy.setFromAxisAngle(ax, spin);
        const place = (pt, cx, k) => { v.set(pt[0] * k, pt[1] * k, pt[2] * k).applyQuaternion(qy); return [v.x + cx, v.y, v.z + Y.zf]; }, Pn = [], Pg = [], XN = Y.XN, XG = Y.XG, sc2 = Y.sc, bk = E.cls === 'short' ? 1 : 0;
        for (let j = 0; j < n; j++) { const q0 = onPath((cc - j) * BEAD); if (fo > 0) { const jj = Math.max(0, Math.min(145, j - 1 + (bk && j >= E.first ? 1 : 0))), q1 = ok && j <= 146 ? place(j ? F[jj] : [F[0][0] - .6, F[0][1] - .6, F[0][2] - .6], XN, sc2) : place(s.tg[Math.min(j, s.tg.length - 1)], XN, .075); Pn.push([0, 1, 2].map(k => lerp(q0[k], q1[k], fo) + brk * (k === 2 ? -.35 : 0) + brk * (A.hash(j, k, 3) - .5) * 1.5)); } else Pn.push(q0); }
        ch.set(Pn, j => E.diff(j) ? NEW : USUAL, j => (E.diff(j) && E.cls === 'one' ? 1.3 : 1) * (1 - .75 * brk) * lerp(1, ok ? sc2 / .088 : 1, fo));
        const ng = p.ghost && live ? (fo > 0 ? 147 : Math.min(147, i + 1)) : 0, gz = .075; for (let j = 0; j < ng; j++) { const q0 = onPath((cc - j) * BEAD); q0.length = 3; const w = [q0[0], q0[1] - .01, q0[2] - gz]; if (fo > 0) { const q1 = place(j ? F[Math.min(145, j - 1)] : [F[0][0] - .6, F[0][1] - .6, F[0][2] - .6], XG, sc2); Pg.push([0, 1, 2].map(k => lerp(w[k], q1[k], fo))); } else if ((cc - j) * BEAD > .86) Pg.push(w); }
        gh.set(Pg, () => GHOST, () => lerp(1, 1.7 * sc2 / .088, fo));
        haem.forEach((h, k) => { const on = fo > .6 && (k ? ng > 0 : ok && n > 0); h.visible = on; if (!on) return; v.set(hc[0] * sc2, hc[1] * sc2, hc[2] * sc2).applyQuaternion(qy); h.position.set(v.x + (k ? XG : XN), v.y, v.z + Y.zf); nv.set(...hn); q.setFromUnitVectors(nz, nv); h.quaternion.copy(qy).multiply(q); h.scale.setScalar(sm(.6, 1, fo) * 1.9 * sc2 / .088 + .01); });
        pin.position.x = ((p.pos - .5) / 444 - .5) * 2 * RL; s.hd = hd;
      };
    }, { radius: 3.2, focus: [0, 0, .5], light: [-.45, -.8, .9], frame: nar ? [[-1.42, -.3, ZR - .05], [1.42, .3, 2.68]] : [[-2.95, -.3, ZR - .05], [2.95, .3, 1.72]], view: { theta: -1.53, phi: .12 } });
    G.draw(g, S, sc, { bg: '#0C1826' }); changeWords(S, g, E, nar);
  }
  function changeWords(S, g, E, nar) {
    const p = S.p, K0 = kit(), G = window.GL3, Y = lay(S), XB = Y.XB, RL = Y.RL; const L2 = [], i = Math.floor(S.c), we = Math.floor((p.pos - 1) / 3), live = S.tc >= COPY, end = S.tf > 0, last = Math.max(0, E.n - 1), px = ((p.pos - .5) / 444 - .5) * 2 * RL;
    if (S.tc < 1.2) L2.push({ at: [0, -.02, ZD + HP], text: E.moot ? 'letter ' + p.pos + ' is already ' + p.base : 'your change', sub: E.moot ? 'nothing is swapped' : editSay(p), side: 't', colour: '#FFB6E2' });
    if (E.out && !E.moot && !nar) L2.push({ at: [E.out.length * .065, 0, ZD - .33], text: p.kind === 'swap' ? 'the usual letter, taken out' : 'taken out', side: 'r' });
    if (!nar) { L2.push({ at: [2.35, 0, ZD + .1], text: 'DNA: the haemoglobin gene', sub: '444 letters, two strands', side: 't' }); L2.push({ at: [XB - .80, 0, .95], text: 'the builder, cut open', sub: 'your cells hold millions', side: 'l' }); if (live && S.c < 24) L2.push({ at: [XB + 2.6, 0, .02], text: 'the working copy', sub: 'read three letters at a time', side: 'b' }); }
    if (live && !E.lost && !end && S.c > 3) L2.push({ at: onPath((S.c) * BEAD), text: 'chain: ' + (i + 1) + ' beads', side: nar ? 'l' : 'b' });
    if (S.tf > 3.2) { const ok = FOLDS(E); if (S.tf < 6.5 || ok) L2.push({ at: [Y.XN, 0, Y.zf - Y.sc * 4.7], text: E.cls === 'same' ? 'your chain: no different' : ok ? 'your chain' : 'your chain cannot fold', sub: E.n + ' beads', side: 'b', colour: '#FFB6E2' }); if (p.ghost) L2.push({ at: [Y.XG, 0, Y.zf - Y.sc * 4.7], text: 'the usual chain', sub: '147 beads', side: 'b' }); }
    G.labels(g, S, L2); G.handle(g, S, [px, -.13, ZR + .02], 'pos');
    const read3 = live && !E.lost && Math.abs(i - we) < 2 && !end, w = E.w[we], o = CDS.substr(we * 3, 3), U = x => x.replace(/T/g, 'U');
    const RES = { same: 'The chain is exactly as usual: ' + E.n + ' beads, not one different', one: 'One bead out of 147 is different: number ' + (E.first + 1), short: 'The chain has ' + E.n + ' beads: ' + (147 - E.n === 1 ? 'one is' : 147 - E.n + ' are') + ' missing, the rest are the usual ones', early: 'The chain stops early: ' + E.n + ' beads instead of 147', after: 'Only the first ' + E.first + ' beads are the usual ones: ' + E.n + ' in all', long: 'The builder ran past the end: ' + E.n + ' beads instead of 147', lost: 'With its start word spoiled, the builder never begins: no chain at all' };
    const head = S.tc < .1 ? (E.moot ? 'Letter ' + p.pos + ' is ' + p.base + ' already: the gene is unchanged' : 'One edit in the haemoglobin gene: ' + editSay(p)) : !live ? 'The cell makes a working copy of the gene, with your change in it' : E.lost ? (end ? RES.lost : 'The copy slides through, but the builder finds no start word') : end ? (S.tf > 3 || E.cls !== 'same' ? RES[E.cls] : 'The last word says stop: the chain lets go') : read3 && !E.moot ? (i < we ? 'Your change is next to be read' : p.kind === 'swap' ? U(o) + ' has become ' + U(w || '') + (E.w[we] && aaOf(w) !== '*' ? ': the builder adds ' + NAME[aaOf(w)] : ': stop') : 'From here the copy reads ' + E.w.slice(we, we + 3).map(U).join(' ')) : 'The builder has joined ' + (i + 1) + ' beads';
    const sp = read3 && p.speed !== 'slow' ? 'slowed down at your change' : p.speed === 'true' ? 'true speed: your cells add about 6 beads a second' : p.speed === 'x3' ? '3 times faster than life' : 'about 6 times slower than life';
    K0.header(g, head, (live && !end && !E.lost ? sp : editSay(p)) + ' · magnified about 10 million times');
  }

  /* ============================================================
     HANDS
     ============================================================ */
  function drawStage(S, g) { ({ change: drawChange })[S.p.setup](S, g); }
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function onDrag(S, e) {
    const p = S.p; if (p.setup === 'change' && e.id === 'pos') { const RL = lay(S).RL, v = clamp(Math.round(along(S, [-RL, -.13, ZR + .02], [RL, -.13, ZR + .02], e) * 444 + .5), 1, 444); if (v !== p.pos) { p.pos = p.kind === 'out' ? Math.min(v, 445 - p.nOut) : v; setup(S); } }
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const DEF = { setup: 'change', kind: 'swap', pos: 20, base: 'T', nOut: 1, speed: 'true', ghost: true }, preset = o => Object.assign({}, DEF, o), is = v => S => S.p.setup === v;
  L.register({
    id: 'g8f-mutations', grade: 8, unit: '8F', topics: ['F1'], subject: 'biology', name: 'The Mutation Lab', chapter: 'Evolution and Sustaining Biodiversity', exams: ['NGSS MS-LS3-1', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    lede: 'Change one letter of a real gene and stand inside the machine that reads it.',
    params: preset({}), presets: [{ name: 'Letter 20: A to T', params: preset({}) }],
    controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: [{ value: 'change', label: 'Change one letter', teaches: ['F1.1'] }] }] },
      { group: 'Your change', when: is('change'), items: [{ key: 'pos', label: 'Letter', min: 1, max: 444, step: 1, unit: 'of 444', restructure: true }, { key: 'kind', type: 'select', label: 'Edit', restructure: true, options: [{ value: 'swap', label: 'swap it' }, { value: 'out', label: 'take out' }, { value: 'in', label: 'put one in' }] }, { key: 'base', type: 'select', label: 'New letter', restructure: true, when: S => S.p.kind !== 'out', options: BASES.map(b => ({ value: b, label: b })) }, { key: 'nOut', label: 'How many out', min: 1, max: 3, step: 1, unit: 'letters', restructure: true, when: S => S.p.kind === 'out' }] },
      { group: 'The builder', when: is('change'), items: [{ key: 'speed', type: 'select', label: 'Speed', options: [{ value: 'true', label: 'as in life' }, { value: 'x3', label: '3 times faster' }, { value: 'slow', label: 'one bead a second' }] }, { key: 'ghost', type: 'toggle', label: 'Usual chain beside it' }] }],
    setup, step, drawStage, onDrag, plots: [], readouts: () => [], problems: [], walkthrough: [], quiz: [], notes: ''
  });
})();
