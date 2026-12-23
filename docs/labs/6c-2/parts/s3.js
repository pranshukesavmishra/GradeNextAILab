  /* ============================================================
     THE ATOM WINDOW'S BOXES — real moving atoms, kept between tabs. Solid, liquid and gas are three boxes made apart:
     a small box of atoms does not change state on cue, so the lab changes boxes when the argon in the tube has changed.
     ============================================================ */
  const BOX = {}, WINM = PH.WIN.map(v => v * 1e9);
  const boxOf = (key, T, gas) => BOX[key] || (BOX[key] = PH.boxNew({ state: key.slice(0, key.indexOf('-') < 0 ? 9 : key.indexOf('-')), T, gas: gas || 'ar', seed: 5 }));
  const prepBoxes = n => { const a = boxOf('solid', PH.LN2), b = boxOf('liquid', 85.5), c = a.ready ? b.ready ? null : b : a; if (c) PH.boxRun(c, n); };
  const readyBox = (key, T, gas) => { const M = boxOf(key, T, gas); while (!M.ready) PH.boxRun(M, 100); return M; };
  /* keep a box at the temperature of the thing it shows; a gas also takes more or less room */
  function tuneBox(M, T) { if (Math.abs(T - M.TK) < 0.004 * M.TK) return; if (M.state === 'gas') { const k = Math.cbrt(T / M.TK); if (Math.abs(k - 1) > 0.02) { const q = clamp(k, 0.98, 1.02); for (let i = 0; i < 3 * M.N; i++) { M.x[i] *= q; M.lx[i] *= q; } M.L = M.L.map(v => v * q); M.TK *= q * q * q; } else M.TK = T; const v = Math.sqrt(T / M.S.T / Math.max(1e-6, G6C2.md.T(M))); for (let i = 0; i < 3 * M.N; i++) M.v[i] *= clamp(v, 0.9, 1.1); } else M.TK = T; M.Ts = T / M.S.T; }
  const STEPS = 4;                                                   // steps of the atoms' own clock for one picture
  const ARC = '#8E9BF0', ARC2 = '#7B88E6', HEC = '#F2B36B', TAG = '#FFD54A';

  /* ---- a balloon in the cold ---- */
  const LVL = 0.100, LIPZ = 0.300;
  const stateIn = S => { const B = S.B; return S.p.look === 'balloon' ? 'gas' : B.s > 0.03 ? 'solid' : B.l > 0.03 ? 'liquid' : 'gas'; };
  const TC = T => T - 273.15, spd = (gas, T) => RA.mean(gas, TC(T));
  /* the tube's tip through a lens: liquid and ice against a millilitre scale */
  function tubeLens(g, S, x, y, r, nar) {
    const c = g.ctx, B = S.B, q = G3().at(S, [S._bx, 0, LVL + S.hn + 0.006]), V = (B.V.liquid + B.V.solid) * 1e6; if (!q.ok) return; c.save(); c.strokeStyle = 'rgba(231,237,251,.75)'; c.lineWidth = 1.4; const a = Math.atan2(q.y - y, q.x - x); c.beginPath(); c.moveTo(x + r * Math.cos(a), y + r * Math.sin(a)); c.lineTo(q.x, q.y); c.stroke(); c.beginPath(); c.arc(q.x, q.y, nar ? 5 : 7, 0, TAU); c.stroke();
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); const bg = c.createRadialGradient(x, y, r * 0.2, x, y, r); bg.addColorStop(0, '#32465C'); bg.addColorStop(1, '#16202E'); c.fillStyle = bg; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    const w = r * 0.34, by = y + r * 0.62, up = r * 0.92, H = v => { const cap = 0.55 * w; return by - (v <= 0 ? 0 : cap * Math.min(1, v / 0.12) + (Math.max(0, v - 0.12) / 1.2) * up); }, tube = (k, top) => { c.beginPath(); c.moveTo(x - k, top); c.lineTo(x - k, by - k); c.arc(x, by - k, k, Math.PI, 0, true); c.lineTo(x + k, top); };
    if (V > 0.004) { const zt = H(V), zs = H(B.V.solid * 1e6); c.save(); tube(w, y - r * 1.2); c.clip(); const lg = c.createLinearGradient(x - w, 0, x + w, 0); lg.addColorStop(0, '#7FB2D8'); lg.addColorStop(0.35, '#CFE8F8'); lg.addColorStop(1, '#6FA3CC'); c.globalAlpha = 0.75; c.fillStyle = lg; c.fillRect(x - w, zt, 2 * w, by - zt); c.globalAlpha = 1; if (B.V.solid > 0) { const sg = c.createLinearGradient(x - w, 0, x + w, 0); sg.addColorStop(0, '#C9D8E4'); sg.addColorStop(0.35, '#FFFFFF'); sg.addColorStop(1, '#B4C6D6'); c.fillStyle = sg; c.fillRect(x - w, zs, 2 * w, by - zs); c.strokeStyle = 'rgba(120,150,180,.55)'; c.lineWidth = 1; for (let i = 0; i < 16; i++) { const u = x - w + 2 * w * hsh(i, 1), v = zs + (by - zs) * hsh(i, 2), d = r * 0.13; c.beginPath(); c.moveTo(u, v); c.lineTo(u + d * (hsh(i, 3) - 0.5) * 2, v + d * (hsh(i, 4) - 0.5) * 2); c.stroke(); } } c.fillStyle = 'rgba(255,255,255,.75)'; if (B.l > 0.02) c.fillRect(x - w, zt - 1, 2 * w, 2.2); c.restore(); }
    c.strokeStyle = 'rgba(235,245,255,.92)'; c.lineWidth = r * 0.045; tube(w + r * 0.03, y - r * 1.2); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = r * 0.05; c.beginPath(); c.moveTo(x - w * 0.6, y - r); c.lineTo(x - w * 0.6, by - w); c.stroke();
    c.fillStyle = c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.6; c.font = '700 ' + (nar ? 11 : 13) + 'px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left'; [0.5, 1].forEach(v => { const u = H(v); c.beginPath(); c.moveTo(x + w * 0.45, u); c.lineTo(x + w * 1.05, u); c.stroke(); c.fillText(v === 1 ? '1 mL' : '½', x + w * 1.22, u); });
    c.restore(); c.save(); c.strokeStyle = '#2B3340'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.stroke(); c.strokeStyle = '#9AA6B5'; c.lineWidth = 1.5; c.stroke(); c.restore();
  }
  DRAW.phases = (S, g) => {
    const p = S.p, K0 = kit(), G = G3(), nar = g.w < 560, B = S.B, BXX = nar ? -0.125 : -0.265, sd = nar ? -1 : -1, WX = nar ? 0.128 : 0.225, WW = nar ? 0.215 : 0.330, WZ = nar ? 0.415 : 0.300; S._nar = nar; S._bx = BXX;
    const cap = waiting(), stt = stateIn(S), key = stt === 'gas' ? 'gas-' + p.gas : stt; let M = null;
    if (!cap) { M = readyBox(key, B.T, p.gas); tuneBox(M, B.T); const R = window.__R; if (!R || R.playing) { PH.boxRun(M, STEPS); track(S, stt, M); } else if (!S.paths[stt]) track(S, stt, M); } if (!M || M.ready) prepBoxes(10);
    const sc = G.scene(S, 'balloon' + nar + p.gas, K => {
      const A = window.A3_6C; K.lab({ w: nar ? 0.95 : 1.5, d: 0.85, at: [0, 0.03, 0], top: 'slate', room: 0.55 }); const dw = A.dewar(K, { at: [BXX, 0, 0], r: 0.082, h: LIPZ, z0: 0.026, level: LVL }); void dw;
      const rx = BXX + sd * 0.150; K.box([0.085, 0.15, 0.013], 'castIron', { at: [rx, 0.010, 0.0065], bevel: 0.003 }); K.cyl(0.0060, 0.62, 'chrome', { at: [rx, 0.010, 0.012] });
      const bt = A.balloonTube(K, { at: [BXX, 0, LVL], colour: p.gas === 'he' ? '#2F7FD6' : '#E0452F', side: sd, reach: 0.150, hook: 0.195 }), m = A.meter(K, 'IN THE TUBE', { at: nar ? [BXX + 0.030, -0.180, 0] : [BXX + 0.045, -0.190, 0], w: nar ? 0.175 : 0.150, h: nar ? 0.092 : 0.080 });
      const aw = A.atomWindow(K, { at: [WX, 0.02, WZ], w: WW, d: WW * PH.WIN[2] / PH.WIN[0], n: 800, base: 0 });
      const fall = K.puffs(38, { at: [BXX, 0, LIPZ - 0.004], spread: 0.088, rise: -0.27, size: 0.075, life: 5, alpha: 0.62, grow: 1.4 }), pool = K.puffs(22, { at: [BXX, -0.02, 0.012], spread: 0.17, rise: 0.015, size: 0.13, life: 7, alpha: 0.42, grow: 1.6, seed: 4 }), mist = K.puffs(16, { at: [BXX, 0, LVL + 0.004], spread: 0.045, rise: 0.17, size: 0.075, life: 4, alpha: 0.42, grow: 1.2, seed: 8 }), bub = K.swarm(60, 0.0016, 'glass', { m: { opacity: 0.6 }, seg: 8, order: 4 });
      K.lamp('#FFB98A', 0.10, { at: [BXX - 0.25, -0.35, 0.62] }); K.lamp('#8FC4FF', 0.05, { at: [BXX + 0.05, -0.16, 0.12] });
      return s => {
        const q = s.p, b = s.B; bt.position.z = LVL + s.hn; bt.set(b.V.gas * 1000, clamp((250 - b.T) / 160, 0, 1)); const v = (b.V.liquid + b.V.solid); bt.tube.fill(v > 1e-9 ? 0.0011 + 0.0045 * Math.min(1, v / 0.12e-6) + v / 1.45e-4 : 0, b.s > 0.5 ? '#F4F9FD' : '#BFE0F4', b.s > 0.02 ? 0.45 + 0.5 * b.s : 0.55);
        m.show('−' + Math.abs(TC(b.T)).toFixed(Math.abs(TC(b.T)) > 150 ? 1 : 0).replace(/^0$/, '0'), '°C', TC(b.T) > 0 ? '#FFB27A' : '#9AD0FF', ''); if (TC(b.T) >= -0.5) m.show(TC(b.T).toFixed(0), '°C', '#FFB27A', '');
        const warm = s.hn < 0.03 ? clamp((b.T - 78) / 100, 0, 1) + (b.g < 1 && b.T > 78 ? 0.4 : 0) : 0; fall.emit = 0.75 + 0.6 * Math.min(1, warm); fall.step(s.ta); pool.emit = 0.9; pool.step(s.ta); mist.emit = 0.8 + warm; mist.step(s.ta * (1 + 0.5 * warm)); const nb = Math.round(8 + 50 * Math.min(1, warm)); for (let i = 0; i < nb; i++) { const u = (hsh(i, 1) + s.ta * (0.5 + 0.6 * hsh(i, 2))) % 1, an = TAU * hsh(i, 3), r = s.hn < 0 ? 0.012 + 0.012 * hsh(i, 4) : 0.07 * hsh(i, 4); bub.at(i, BXX + r * Math.cos(an), r * Math.sin(an), 0.030 + (LVL - 0.032) * u, 0.7 + u); } bub.done(nb);
        aw.cap(!!s._cap); if (s._cap) aw.plate(' '); else { const W = s._win; aw.plate(W.text); aw.put(W.list); }
        void q;
      };
    }, { focus: [0, 0, 0.25], radius: 0.6, frame: nar ? [[-0.29, -0.23, 0], [0.265, 0.05, 0.62]] : [[-0.44, -0.23, 0], [0.42, 0.05, 0.60]], view: { theta: -Math.PI / 2, phi: 0.13 } });
    S._cap = cap; if (!cap) { const k = WW / WINM[0], rad = (p.gas === 'he' && stt === 'gas' ? 0.128 : 0.165) * k, tg = tagOf(S, stt, M); S._win = { text: stt === 'gas' ? (nar ? 'mostly empty: watch' : 'mostly empty: watch for an atom · 4 nm wide') : nar ? '4 nm wide, 11 atoms' : '4 nm wide, about 11 atoms · clock 400 billion times slower', list: PH.inWindow(M).map(a => [(a.p[0] - WINM[0] / 2) * k, (a.p[2] - WINM[2] / 2) * k, (a.p[1] - WINM[1] / 2) * k, rad, a.i === tg ? TAG : p.gas === 'he' ? HEC : a.i % 3 ? ARC : ARC2]) }; S._n = S._win.list.length; }
    G.draw(g, S, sc, { bg: BG }); if (!sc) return;
    const hk = [BXX + sd * 0.110, 0, LVL + S.hn + 0.085 + 0.195]; G.handle(g, S, hk, 'lift', { r: 15 }); const seen = cap ? '' : { solid: 'argon ice', liquid: 'liquid argon', gas: Cap(PH.LJ[p.gas].name) + ' gas' }[stt];
    const VB = B.V.gas * 1e6, lk = p.look === 'tube' ? [BXX, -0.008, LVL + S.hn + 0.010] : [BXX, -0.04, LVL + S.hn + 0.085 + 0.055]; void lk;
    G.labels(g, S, [{ at: hk, text: S.ts <= 0 && S.hn > 0.2 ? 'pull: lower it into the cold' : S.hn < 0.02 ? 'pull it up again' : 'lower or lift', side: 't', r: 18, colour: RUNG }, !nar && { at: [BXX + 0.045, -0.02, LVL + S.hn + 0.085 + Math.max(0.03, 0.10 * Math.cbrt(B.V.gas * 1000))], text: VB > 995 ? '1 litre of ' + PH.LJ[p.gas].name : VB.toFixed(0) + ' mL of gas', side: 'r', r: 16 }, !cap && { at: [WX, -0.06, WZ + WW / 2 + 0.012], text: seen, side: 't', r: 4 }]);
    if (B.V.liquid + B.V.solid > 4e-9) { const r = nar ? 46 : 60, q = G.at(S, nar ? [0.165, -0.10, 0.105] : [-0.062, -0.05, 0.150]); tubeLens(g, S, q.x, q.y, r, nar); }
    const cond = B.V.liquid + B.V.solid, d = TC(B.T), Tt = '−' + Math.abs(d).toFixed(0) + ' °C'; void cond;
    K0.header(g, B.t <= 0 ? 'A litre of ' + PH.LJ[p.gas].name + ', and a flask at −196 °C' : B.s > 0.999 ? 'The whole balloon is now ' + (B.V.solid * 1e6).toFixed(1) + ' mL of ice' : B.s > 0 ? (S.hn < 0.02 || PH.mistT(S.hn) < 83.8 ? 'The liquid is freezing' : 'The ice is melting') : B.l > 0.999 ? 'The whole balloon is now ' + (B.V.liquid * 1e6).toFixed(1) + ' mL of liquid' : B.l > 0 ? (PH.mistT(S.hn) < 87.3 ? 'The gas is turning to liquid' : 'The liquid is boiling away') : d > 19.5 ? 'It is all back: 1 litre again' : (S.hn < 0.1 ? 'The gas is shrinking: ' : 'The gas is spreading out: ') + VB.toFixed(0) + ' mL',
      B.t <= 0 ? 'liquid nitrogen boils at −196 °C · done by a trained adult with gloves and goggles' : (S.fast > 0 ? 'shown ' + S.fast + ' times faster · ' : '') + (S.wet > 0.5 ? 'all liquid for ' + S.wet.toFixed(0) + ' s' : B.t.toFixed(0) + ' s on the balloon’s clock'));
  };
  /* one atom is followed in each state; its way is kept for the graph */
  const tagOf = (S, stt, M) => { const P = S.paths[stt]; if (P && P.M === M && P.i != null) return P.i; return -1; };
  function track(S, stt, M) {
    let P = S.paths[stt]; const k = M.S.L * 1e9; if (!P || P.M !== M) { let best = 0, b = 1e9; if (M.state !== 'gas') PH.inWindow(M).forEach(a => { const d = Math.hypot(a.p[0] - WINM[0] / 2, a.p[1] - WINM[1] / 2, a.p[2] - 0.35); if (d < b) { b = d; best = a.i; } }); P = S.paths[stt] = { M, i: best, pts: [], n: 0 }; }
    if (M.state === 'gas') { const L1 = PH.inWindow(M), at = L1.find(a => a.i === P.i); if (!at && L1.length) { P.i = L1[0].i; P.pts = []; } if (at) P.pts.push(at.p.slice(0, 2)); }
    else if (P.n++ % 2 === 0) { const a = PH.at(M, P.i); if (!P.o) P.o = a; P.pts.push([(a[0] - P.o[0]) * k, (a[1] - P.o[1]) * k]); } if (P.pts.length > 900) P.pts.shift();
  }
