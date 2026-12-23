/* ============================================================
   A3 · GRADE 8 UNIT F — evolution: molecules, cells, bones and beasts, built on
   GL3 (docs/GL3_GUIDE.md). window.A3_8F.<name> = (K, o) => object

   Molecules (1 unit = 10 nanometres; the letters are drawn about 1.7 times too large)
     strand      letters of DNA or mRNA on their backbone, as many as the lab asks for, each where it says
     ribosome    cut open: the slot the message runs through, the three seats, the tunnel the chain leaves by
     trna        the L-shaped carrier with its three letters and its amino acid
     chain       a protein as beads on a line; .fold from the real atoms of haemoglobin (PDB 2HHB)
   Nothing here touches window.THREE until a stage is drawn; every random number is seeded.
   ============================================================ */
(function () {
  'use strict';
  const A3 = window.A3_8F = window.A3_8F || {}, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const hash = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash(i, j, s), hash(i + 1, j, s), u), lerp(hash(i, j + 1, s), hash(i + 1, j + 1, s), u), v); };
  const fbm = (x, y, o, s) => { let a = .5, t = 0, n = 0; for (let k = 0; k < (o || 4); k++) { t += a * noise(x, y, (s || 0) + k); n += a; a *= .5; x = x * 2.03 + 17.1; y = y * 2.03 - 9.7; } return t / n; };
  const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  const SANS = '"IBM Plex Sans",sans-serif', MONO = '"IBM Plex Mono",monospace';
  Object.assign(A3, { clamp, lerp, smooth: sm, hash, noise, fbm, rng, SANS, MONO });

  /* ---------------- letters ---------------- */
  const LET = { A: '#4FA85A', T: '#D9534A', U: '#E08A3C', G: '#E3B93A', C: '#4A86D8' }, BIG = { A: 1, G: 1 };
  A3.LET = LET;
  const TX = {};
  const letterTex = (T, ch) => { if (TX[ch]) return TX[ch]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = ch === 'G' ? '#2A2208' : '#FFFFFF'; x.font = '700 104px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ch, 64, 70); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return (TX[ch] = t); };
  /* the two sizes of base: A and G are two joined rings, C, T and U one: that is why every pair is the same width */
  function baseGeo(T, big, w, d) {
    const s = new T.Shape(), h = big ? w * 1.62 : w * 1.12, hx = w / 2, y0 = h - w * 1.0; s.moveTo(-w * .16, 0); s.lineTo(w * .16, 0);
    if (big) { s.lineTo(w * .40, w * .22); s.lineTo(w * .34, y0 + w * .10); } else s.lineTo(w * .16, y0 + w * .12);
    s.lineTo(hx, y0 + w * .30); s.lineTo(hx, y0 + w * .76); s.lineTo(w * .17, h); s.lineTo(-w * .17, h); s.lineTo(-hx, y0 + w * .76); s.lineTo(-hx, y0 + w * .30);
    if (big) { s.lineTo(-w * .34, y0 + w * .10); s.lineTo(-w * .40, w * .22); } else s.lineTo(-w * .16, y0 + w * .12);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: w * .05, bevelThickness: w * .05, bevelSegments: 2, curveSegments: 4 }); g.rotateX(Math.PI / 2); g.translate(0, d / 2, 0); g.userData = { c: y0 + w * .52 }; return g;
  }
  /* a strand (or several) drawn from one set of swarms. o: { cap, dx }. begin(); put(letter, x, z, up, theta, k, tint); done()
     z is the height of the backbone, up = +1 when the base points up, theta turns the pair about the x axis (the twist), k its scale */
  A3.strand = (K, o) => {
    const T = K.T, cap = o.cap || 200, w = (o.dx || .1) * .86, d = w * .34, g = K.group(o), S = {}, cen = {}; const vq = new T.Quaternion(), ax = new T.Vector3(1, 0, 0), flip = new T.Quaternion().setFromAxisAngle(ax, 0), p = new T.Vector3();
    Object.keys(LET).forEach(ch => { const geo = baseGeo(T, BIG[ch], w, d); cen[ch] = geo.userData.c; const body = K.swarm(cap, geo, 'gloss', { in: g, m: { color: '#FFFFFF', roughness: .34, clearcoat: .5 } }); const pl = new T.PlaneGeometry(w * .80, w * .80).rotateX(Math.PI / 2); pl.translate(0, -d / 2 - w * .066, 0);
      const dec = K.swarm(cap, pl, new T.MeshBasicMaterial({ map: letterTex(T, ch), transparent: true, depthWrite: false, toneMapped: false }), { in: g, cast: false, receive: false, order: 4 }), dec2 = null; S[ch] = { body, dec, n: 0 }; });
    const bb = K.swarm(cap * 2, new T.SphereGeometry(w * .27, 14, 10), 'gloss', { in: g, m: { color: '#FFFFFF', roughness: .5 } }), li = K.swarm(cap * 2, new T.CylinderGeometry(w * .13, w * .13, 1, 8).rotateZ(Math.PI / 2), 'gloss', { in: g, m: { color: '#FFFFFF', roughness: .5 } }); let nb = 0;
    g.begin = () => { Object.keys(S).forEach(k => { S[k].n = 0; }); nb = 0; };
    g.put = (ch, x, zc, off, th, k, tint, link) => {                        // zc: the axis the pair turns about; off: backbone's signed distance from it (its base points back to the axis)
      const s = S[ch]; if (!s || s.n >= cap) return; k = k == null ? 1 : k; const c = Math.cos(th || 0), sn = Math.sin(th || 0), up = off < 0 ? 1 : -1; const y = -sn * off, z = zc + c * off;
      vq.setFromAxisAngle(ax, (th || 0) + (up > 0 ? 0 : Math.PI)); s.body.at(s.n, x, y, z, k, vq); s.body.tint(s.n, tint || LET[ch]);
      // the letter always stands upright and faces the student
      const lz = cen[ch] * k * up; p.set(0, -sn * lz, c * lz); const face = up > 0 ? (th || 0) : (th || 0); vq.setFromAxisAngle(ax, face); const vis = Math.cos(face) > .55 ? k : 0; s.dec.at(s.n, x + p.x, y + p.y, z + p.z, vis, vq); s.n++;
      bb.at(nb, x, y - sn * 0, z, k, null); bb.tint(nb, o.bone || '#B9C2D6'); if (link) { const dy = link[1] - y, dz = link[2] - z, dx = link[0] - x, L = Math.hypot(dx, dy, dz); vq.setFromUnitVectors(ax, p.set(dx, dy, dz).normalize()); li.at(nb, (x + link[0]) / 2, (y + link[1]) / 2, (z + link[2]) / 2, [L, 1, 1], vq); li.tint(nb, o.bone || '#B9C2D6'); } else li.at(nb, 0, 0, -99, .0001); nb++; return [x, y, z];
    };
    g.done = () => { Object.keys(S).forEach(k => { S[k].body.done(S[k].n); S[k].dec.done(S[k].n); }); bb.done(nb); li.done(nb); };
    return g;
  };

  /* ---------------- the ribosome, cut open ---------------- */
  /* packed as a space-filling picture shows it: every ball a lump of about 50 atoms; the front half is cut away. The large part
     sits above the message (height 0), the small part below. Seats at x = +step (new), 0 (chain), −step (empty). .exit = where the chain leaves */
  A3.ribosome = (K, o) => {
    const T = K.T, g = K.group(o), s3 = o.step || .3, q = .078, B = [];
    const tun = z => z < 1.0 ? null : [.035 * Math.sin((z - 1) * 6), z];                       // the tunnel's middle, wandering a little
    const inRoom = (x, y, z) => { if (y > .34) return false; if (z < .99 && z > -.03) { const w = z < .13 ? 9 : s3 * 1.55 + .05 * Math.sin(z * 7) - .22 * sm(.72, 1.02, z); if (Math.abs(x) < w && (z > .13 || (z > -.03 && z < .13))) return true; } const t = tun(z); return !!t && Math.hypot(x - t[0], y * .8) < .115; };
    const big = (x, y, z) => { const e = 2.5, X = Math.abs(x) / 1.16, Y = Math.abs(y) / .98, Z = Math.abs(z - .99) / .86; let v = Math.pow(X, e) + Math.pow(Y, e) + Math.pow(Z, e); v += .55 * (fbm(x * 2.3 + 9, z * 2.3 + y * 1.7, 3, 2) - .5); if (Math.hypot(x + .32, z - 1.86) < .20 && y < .5) v = .8; if (Math.hypot((x - 1.12) * .8, z - 1.42) < .20 && y < .4) v = .85; return v < 1 && z > .125; };
    const small = (x, y, z) => { const X = Math.abs(x + .04) / 1.10, Y = Math.abs(y) / .86, Z = Math.abs(z + .34) / (.49 + .06 * Math.sin(x * 3)); let v = Math.pow(X, 2.4) + Math.pow(Y, 2.4) + Math.pow(Z, 2.4); v += .55 * (fbm(x * 2.6 + 3, z * 2.6 + y * 1.9, 3, 8) - .5); return v < 1 && z < -.03; };
    /* the bridges: real ribosomes hold their two parts together at the sides of the message channel, and without
       them the machine reads as two rocks with a ribbon floating between */
    const bridge = (x, y, z) => z > -.06 && z < .17 && y > .12 && y < .42 && Math.abs(Math.abs(x) - 1.02) < .19;   // behind the message, so the knife has taken the front of them away
    const N = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]], CUT = []; let id = 0;
    for (let k = -14; k < 28; k++) for (let i = -17; i <= 17; i++) for (let j = 0; j < 14; j++) { const x = (i + (k & 1) * .5) * q, z = k * q * .9, y = j * q * .95 + .01, a = big(x, y, z), b = !a && small(x, y, z), br = !a && !b && bridge(x, y, z); if (!(a || b || br) || (!br && inRoom(x, y, z))) continue; const f = a ? big : b ? small : bridge; if (j && N.every(n => { const X = x + n[0] * q * 1.1, Y = y + n[1] * q * 1.1, Z = z + n[2] * q * 1.1; return f(X, Y, Z) && !inRoom(X, Y, Z); })) continue; id++; if (!j) CUT.push([x, z, a || br]); B.push([x + (hash(id, 1) - .5) * .030, y + (hash(id, 2) - .5) * .030, z + (hash(id, 3) - .5) * .030, .82 + .5 * hash(id, 4), a || br, fbm(x * 2.6 + 40, z * 2.6 + y * 2, 2, a ? 31 : 57)]); }
    const sw = K.swarm(B.length, new T.IcosahedronGeometry(q * .74, 2), 'matt', { in: g, m: { color: '#FFFFFF', roughness: .62, sheen: .3 } }), c = new T.Color(), C = o.colours || { a: ['#D8C3A5', '#C2A98A', '#9C8FC0'], b: ['#A9C3CC', '#8CAAB8', '#6FA39A'] };
    B.forEach((p, i) => { sw.at(i, p[0], p[1], p[2], p[3]); c.set(p[5] > .60 ? (p[4] ? C.a : C.b)[2] : hash(i, 7) < .5 ? (p[4] ? C.a : C.b)[0] : (p[4] ? C.a : C.b)[1]); c.multiplyScalar(.80 + .25 * hash(i, 9)); const deep = p[1] > .05 && p[1] < .60 && (inRoom(p[0], p[1] - .10, p[2]) || inRoom(p[0] - .11, p[1], p[2]) || inRoom(p[0] + .11, p[1], p[2]) || inRoom(p[0], p[1], p[2] - .1)); if (deep) c.multiplyScalar(.42); sw.tint(i, c); }); sw.done(B.length);
    /* the face the knife left: a flat matte wall across the front, open only where the slot and the tunnel are */
    const cut = K.swarm(CUT.length, new T.PlaneGeometry(q * 1.16, q * 1.08).rotateX(Math.PI / 2), 'matt', { in: g, cast: false, m: { color: '#FFFFFF', roughness: .96, side: T.DoubleSide } });
    CUT.forEach((p, i) => { cut.at(i, p[0], -.058, p[1]); c.set(p[2] ? '#EBDDC4' : '#CFE0E8'); c.multiplyScalar(.90 + .17 * hash(i, 13)); cut.tint(i, c); }); cut.done(CUT.length);
    g.tunnel = z => { const t = tun(Math.max(1.0001, z)); return [t[0], .06, z]; }; g.exit = 1.90; g.ptc = .95; return g;
  };

  /* the carrier: an L of twisted RNA. foot at 0 (its three letters), elbow out to one side, the loaded tip at .tip */
  A3.trna = (K, o) => {
    const T = K.T, g = K.group(o), h = o.h || .62, sd = o.lean || 1, path = [[0, 0, .13], [.0, .02, h * .30], [sd * .02, .05, h * .52], [sd * .085, .07, h * .74], [sd * .06, .05, h * .93], [sd * -.005, .03, h * 1.06]].map(p => new T.Vector3(...p)), c = new T.CatmullRomCurve3(path), n = 60, F = c.computeFrenetFrames(n), r = .052;
    [0, Math.PI].forEach((ph, k) => { const P = []; for (let i = 0; i <= n; i++) { const u = i / n, q = c.getPointAt(u), a = ph + u * 15, R = r * (1 - .45 * sm(.90, 1, u)); P.push([q.x + (F.normals[i].x * Math.cos(a) + F.binormals[i].x * Math.sin(a)) * R, q.y + (F.normals[i].y * Math.cos(a) + F.binormals[i].y * Math.sin(a)) * R, q.z + (F.normals[i].z * Math.cos(a) + F.binormals[i].z * Math.sin(a)) * R]); } K.tube(P, .026, 'gloss', { in: g, steps: 150, seg: 10, m: { color: k ? '#E6A06E' : '#C97E55', roughness: .45 } }); });
    K.tube(path.map(p => [p.x, p.y, p.z]), .030, 'gloss', { in: g, steps: 60, seg: 8, m: { color: '#F0C49C', roughness: .5 } }); g.tip = [sd * -.005, .03, h * 1.06]; return g;
  };

  /* ---------------- protein ---------------- */
  const HB = {A:[99,171,26,135,166,19,157,184,45,189,201,32,208,172,48,187,148,27,197,167,-4,233,166,5,231,128,10,213,121,-23,238,144,-42,267,126,-27,255,91,-33,243,98,-68,275,115,-75,292,82,-67,268,65,-90,280,87,-118,284,70,-150,269,36,-140,236,53,-137,221,35,-167,236,1,-158,221,5,-123,188,16,-138,186,-17,-158,196,-39,-129,168,-23,-107,143,-30,-135,154,-67,-138,152,-70,-99,117,-56,-101,105,-80,-128,119,-110,-110,108,-101,-74,75,-85,-83,62,-103,-114,30,-82,-115,50,-53,-127,56,-71,-160,20,-64,-169,31,-29,-179,58,-42,-203,41,-69,-225,57,-53,-256,93,-57,-242,117,-85,-245,123,-89,-209,151,-114,-211,182,-106,-192,204,-81,-210,178,-71,-236,184,-38,-254,149,-27,-245,156,-31,-208,190,-15,-209,176,13,-230,147,19,-205,171,16,-175,192,45,-190,160,66,-194,150,60,-159,184,68,-146,186,101,-166,153,112,-152,166,105,-117,197,124,-124,176,153,-136,157,152,-104,188,152,-82,201,182,-102,168,200,-95,160,186,-61,146,220,-50,122,222,-80,113,186,-89,76,194,-98,89,217,-127,117,195,-135,97,162,-140,66,180,-154,68,162,-187,72,128,-171,44,133,-147,20,141,-176,32,110,-195,26,87,-166,-7,103,-156,-22,105,-191,-7,78,-212,11,51,-193,-12,51,-163,8,28,-140,-10,21,-108,8,41,-80,15,10,-60,42,0,-85,63,31,-78,70,17,-43,82,-16,-58,107,0,-83,119,24,-55,127,-7,-32,146,-23,-61,166,8,-69,175,11,-32,186,-26,-33,207,-20,-64,224,11,-48,231,-9,-16,247,-37,-36,270,-13,-55,279,14,-30,292,-5,1,310,25,16,283,52,10,251,33,19,250,43,56,218,44,76,215,81,72,220,79,34,196,49,31,170,71,49,177,100,26,175,80,-5,142,63,5,127,96,11,140,110,-22,126,81,-42,92,86,-24,92,123,-34,100,114,-70,71,88,-69,48,115,-55,56,140,-82,52,114,-109,18,104,-96,7,140,-90,-15,146,-120,-32,112,-120,-66,126,-109],B:[56,-210,12,65,-224,-21,101,-221,-31,117,-242,-58,146,-264,-46,169,-240,-64,154,-211,-45,156,-229,-12,192,-238,-17,201,-202,-27,185,-188,5,202,-215,27,236,-210,11,238,-172,16,224,-174,51,253,-197,61,274,-167,56,254,-144,78,265,-132,113,230,-133,128,238,-110,157,254,-83,135,228,-84,107,201,-84,134,215,-52,150,219,-36,116,185,-44,103,166,-33,135,185,-1,137,181,8,101,143,0,106,142,26,133,163,51,114,146,49,79,110,46,93,112,65,126,76,58,136,86,22,144,104,38,174,70,39,191,75,4,207,110,11,220,111,42,243,122,19,272,154,16,251,170,50,259,186,73,233,171,70,198,176,107,189,201,103,161,212,77,136,244,71,154,226,68,188,202,42,173,229,22,156,250,22,187,223,15,213,229,-19,230,192,-25,236,185,-21,199,213,-45,191,200,-70,216,165,-68,203,178,-72,168,195,-103,177,165,-119,193,143,-110,162,168,-123,137,175,-155,156,138,-163,155,139,-155,118,169,-178,113,152,-207,131,122,-201,108,144,-207,77,146,-243,88,108,-246,85,101,-228,52,75,-256,46,54,-244,75,61,-208,87,25,-204,99,28,-232,124,64,-221,133,53,-185,140,17,-191,154,25,-184,190,47,-154,181,18,-141,160,-6,-143,190,19,-126,212,26,-97,189,-11,-91,184,-26,-96,219,2,-84,241,26,-63,221,1,-45,198,25,-44,168,8,-34,135,19,-62,111,29,-35,86,61,-33,107,70,-69,97,69,-59,60,90,-28,66,115,-50,85,116,-75,57,124,-48,31,152,-33,53,165,-68,58,168,-73,20,186,-39,17,210,-51,45,217,-84,28,224,-65,-4,248,-41,13,266,-70,30,268,-94,0,272,-69,-29,272,-86,-62,266,-121,-47,231,-108,-39,219,-113,-74,184,-106,-88,174,-143,-85,186,-145,-50,168,-112,-41,136,-127,-55,139,-158,-33,145,-137,-2,115,-115,-11,94,-146,-10,108,-156,23,104,-123,39,68,-119,27,61,-154,40,75,-146,74,55,-114,76,23,-132,66,29,-160,91,34,-134,119,3,-116,109,-19,-148,106,-33,-149,141,-42,-112,143,-79,-105,152],C:[-47,186,-60,-82,198,-54,-99,215,-83,-125,242,-76,-151,216,-85,-136,192,-60,-138,219,-33,-174,227,-42,-182,189,-41,-166,185,-7,-182,216,9,-215,205,-4,-212,169,9,-197,178,42,-224,205,45,-252,179,43,-233,160,70,-236,190,93,-245,180,127,-242,142,123,-205,145,117,-196,131,151,-220,101,147,-205,93,113,-170,95,126,-177,69,152,-194,46,126,-164,50,103,-141,39,132,-163,9,141,-163,-1,104,-125,2,103,-120,-19,135,-143,-48,122,-131,-48,86,-93,-42,92,-86,-56,126,-49,-47,124,-60,-11,131,-71,-21,167,-34,-24,176,-33,14,180,-61,14,206,-52,-12,232,-65,12,259,-100,16,245,-132,-5,249,-139,-11,212,-173,-28,218,-203,-17,199,-216,16,213,-184,24,233,-183,60,246,-146,60,239,-151,53,202,-179,78,200,-158,104,216,-128,98,194,-152,98,164,-163,133,173,-127,145,174,-119,130,140,-150,145,125,-143,179,139,-108,179,126,-123,170,90,-148,198,95,-118,221,102,-100,208,71,-131,215,49,-133,251,62,-96,256,54,-93,235,24,-70,261,7,-46,261,37,-48,226,52,-11,222,62,-14,250,87,-48,242,100,-38,206,107,-2,214,119,-6,203,155,-24,171,144,5,163,120,29,169,148,8,146,170,6,117,147,42,120,135,59,123,169,37,107,195,10,84,180,32,72,152,5,54,133,18,36,102,8,56,71,-10,25,56,-38,29,81,-49,63,68,-61,47,36,-81,22,56,-99,49,77,-104,70,46,-122,40,28,-144,35,59,-153,71,60,-164,69,23,-185,39,31,-202,57,59,-209,87,38,-223,64,10,-246,47,36,-260,80,48,-261,102,18,-280,81,-8,-285,112,-30,-254,133,-25,-229,104,-31,-227,108,-69,-198,93,-88,-183,128,-91,-188,135,-55,-172,101,-46,-142,110,-66,-138,144,-50,-142,130,-15,-116,103,-21,-92,130,-33,-99,151,-4,-93,123,22,-61,115,4,-50,151,7,-59,151,45,-39,118,48,-9,133,31,-9,164,54,-13,142,85,18,121,75,39,150,62,62,152,92,68,116,98,104,117,86],D:[-118,-180,24,-129,-184,60,-162,-169,70,-180,-176,103,-215,-189,95,-229,-156,105,-207,-137,80,-217,-163,54,-253,-158,59,-248,-120,60,-231,-121,26,-256,-146,11,-287,-126,22,-277,-93,9,-265,-107,-24,-300,-122,-31,-313,-86,-33,-285,-73,-57,-295,-66,-93,-262,-78,-107,-266,-59,-140,-273,-26,-123,-247,-29,-94,-221,-42,-119,-224,-12,-142,-223,11,-112,-192,-5,-97,-172,-6,-130,-183,30,-138,-173,43,-105,-139,26,-108,-132,43,-140,-143,77,-125,-127,77,-92,-94,60,-104,-92,71,-140,-59,54,-147,-79,22,-148,-94,35,-181,-60,22,-195,-78,-11,-202,-108,1,-220,-100,25,-248,-120,4,-272,-151,15,-251,-160,48,-263,-163,81,-245,-149,80,-210,-141,117,-206,-167,128,-181,-185,111,-152,-218,112,-171,-203,98,-202,-187,69,-182,-218,61,-162,-241,61,-193,-216,43,-216,-233,11,-227,-200,-9,-231,-192,0,-194,-226,-13,-183,-223,-45,-204,-188,-53,-191,-198,-44,-156,-225,-70,-158,-201,-96,-171,-176,-91,-143,-201,-91,-114,-218,-122,-130,-185,-141,-126,-181,-125,-92,-216,-139,-83,-206,-173,-94,-177,-172,-69,-200,-165,-40,-213,-199,-47,-178,-214,-41,-165,-194,-12,-146,-224,0,-124,-226,-30,-121,-193,-47,-86,-202,-62,-100,-232,-81,-131,-213,-93,-111,-183,-107,-79,-202,-120,-89,-199,-156,-98,-162,-154,-67,-156,-133,-45,-169,-162,-65,-149,-188,-62,-116,-170,-24,-122,-166,-14,-138,-200,-39,-122,-224,-52,-90,-207,-21,-79,-188,-42,-64,-159,-22,-54,-128,-39,-73,-100,-39,-41,-79,-70,-32,-101,-89,-62,-85,-84,-45,-50,-96,-12,-62,-128,-27,-77,-134,-46,-45,-134,-14,-25,-155,4,-50,-180,-24,-49,-182,-21,-11,-189,17,-16,-217,8,-41,-233,-17,-18,-233,8,10,-248,35,-13,-275,12,-25,-285,-5,8,-280,23,33,-283,14,69,-288,-23,61,-251,-24,51,-239,-25,87,-204,-26,100,-205,-64,104,-219,-69,69,-192,-46,55,-165,-67,74,-178,-99,58,-179,-83,23,-143,-70,28,-131,-105,35,-148,-117,3,-136,-91,-21,-100,-95,-7,-105,-133,-13,-117,-128,-48,-88,-104,-56,-64,-128,-42,-80,-157,-62,-77,-137,-94,-40,-128,-88,-30,-163,-79,-19,-174,-114,2,-144,-123,38,-150,-132]};                                               // Cα of deoxyhaemoglobin, tenths of an ångström, about the centre of the four chains
  A3.HB = HB;
  /* the fold of one β chain, centred, in units where one step of the chain is `bead` long */
  let FB = null; A3.betaFold = () => { if (FB) return FB; const P = [], c = [0, 0, 0]; for (let i = 0; i < 146; i++) { const q = [HB.B[i * 3], HB.B[i * 3 + 1], HB.B[i * 3 + 2]].map(v => v / 38); P.push(q); for (let k = 0; k < 3; k++) c[k] += q[k] / 146; } return (FB = P.map(q => [q[0] - c[0], q[1] - c[1], q[2] - c[2]])); };
  /* beads on a line: .set(points [[x,y,z],…], colours, radii?) */
  A3.chain = (K, o) => {
    const T = K.T, cap = o.cap || 200, r = o.r || .036, g = K.group(o), b = K.swarm(cap, new T.SphereGeometry(r, 18, 12), 'gloss', { in: g, m: { color: '#FFFFFF', roughness: .28, clearcoat: .7 } }), l = K.swarm(cap, new T.CylinderGeometry(r * .42, r * .42, 1, 8).rotateX(Math.PI / 2), 'gloss', { in: g, m: { color: '#D8DCE6', roughness: .5 } }), q = new T.Quaternion(), z = new T.Vector3(0, 0, 1), v = new T.Vector3();
    g.set = (P, col, k) => { const n = Math.min(cap, P.length); for (let i = 0; i < n; i++) { const p = P[i]; b.at(i, p[0], p[1], p[2], k ? k(i) : 1); b.tint(i, typeof col === 'function' ? col(i) : col[i]); if (i) { const a = P[i - 1]; v.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]); const L = v.length(); q.setFromUnitVectors(z, v.divideScalar(L || 1)); l.at(i - 1, (p[0] + a[0]) / 2, (p[1] + a[1]) / 2, (p[2] + a[2]) / 2, [1, 1, L > r * 9 ? .0001 : L], q); } } b.done(n); l.done(Math.max(0, n - 1)); }; return g;
  };

  /* ---------------- red blood cells ----------------
     a disc with the true human profile (Evans and Fung 1972: 7.8 µm across, 2.6 µm thick at the rim), bent by stages into a
     sickle. unit = one cell radius. .set(i, [x,y,z], quat, bend 0…1, colour, scale) ; .done(n) */
  const NST = 9;
  function cellGeo(T, m) {
    const g = new T.SphereGeometry(1, 40, 28), P = g.attributes.position; for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.min(1, Math.hypot(x, y)), h = .5 * Math.sqrt(Math.max(0, 1 - r * r)) * (.207 + 2.003 * r * r - 1.123 * r * r * r * r) * 1.0, dz = Math.sign(z) * h;
      const w = .50 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 2.3)), .8), sx = x * 1.32, sy = (r > 1e-6 ? y / Math.sqrt(Math.max(1e-6, 1 - x * x)) : 0) * w + .62 * x * x - .22 + .05 * Math.sin(x * 9), sz = z * .34 * (1 - .55 * x * x) + .03 * Math.sin(x * 14 + y * 5) * (1 - x * x);
      P.setXYZ(i, lerp(x, sx, m), lerp(y, sy, m), lerp(dz, sz, m)); } g.computeVertexNormals(); return g;
  }
  A3.cells = (K, n, o) => {
    const T = K.T, g = K.group(o), sw = []; for (let k = 0; k < NST; k++) sw.push(K.swarm(n, cellGeo(T, k / (NST - 1)), 'tissue', { in: g, m: Object.assign({ color: '#FFFFFF', roughness: .40, clearcoat: .35, sheen: .6, sheenColor: new T.Color('#FF8A70') }, o && o.m) })); const c = new Array(NST).fill(0);
    g.begin = () => c.fill(0); g.set = (p, q, bend, col, k) => { const s = Math.round(clamp(bend, 0, 1) * (NST - 1)), i = c[s]++; sw[s].at(i, p[0], p[1], p[2], k == null ? 1 : k, q); sw[s].tint(i, col); }; g.done = () => sw.forEach((s, k) => s.done(c[k])); g.begin(); g.done(); return g;
  };

  /* ---------------- microbiology bench (metres) ---------------- */
  /* a plastic Petri dish with its agar. r: radius, agar: colour. .dots(list of [x, y, radius, colour]) lays colonies on the jelly; .rim(colour) marks its label */
  A3.petri = (K, o) => {
    const T = K.T, g = K.group(o), r = o.r || .043, h = r * .33, za = r * .15; K.lathe([[0, 0], [r, 0], [r, h], [r * .972, h], [r * .972, r * .03], [0, r * .03]], 'glass', { in: g, order: 4, m: { color: '#EAF4F6', opacity: .16, userData: { rim: .7 } } });
    const agar = K.lathe([[0, r * .035], [r * .965, r * .035], [r * .965, za * 1.05], [r * .94, za], [0, za]], 'gloss', { in: g, m: { color: o.agar || '#E9D6A4', roughness: .16, clearcoat: 1, transparent: true, opacity: .93 } });
    const cap = o.cap || 220, col = K.swarm(cap, new T.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), 'gloss', { in: g, m: { color: '#FFFFFF', roughness: .32, clearcoat: .8 } }); g.z = za; g.h = h; g.r = r;
    const rg = K.swarm(cap, new T.TorusGeometry(1, .22, 6, 20), 'gloss', { in: g, cast: false, m: { color: '#FFFFFF', roughness: .35 } });
    g.dots = L => { L.forEach((q, i) => { if (i >= cap) return; col.at(i, q[0], q[1], za, [q[2], q[2], q[2] * .42]); col.tint(i, q[3] || '#F6EFD8'); }); col.done(Math.min(cap, L.length)); }; g.dots([]);
    /* the same colonies drawn as open rings, so a plate laid over another still shows what is under it */
    g.rings = L => { L.forEach((q, i) => { if (i >= cap) return; rg.at(i, q[0], q[1], za + r * .004, [q[2] * 1.5, q[2] * 1.5, q[2] * 1.5]); rg.tint(i, q[3] || '#F6EFD8'); }); rg.done(Math.min(cap, L.length)); }; g.rings([]);
    g.clarity = v => { agar.material.opacity = v; };
    if (o.tag) { const L = o.tag, s = K.screen(r * 1.5, r * .30, { in: g, at: [0, -r * 1.012, h * .5], rot: [Math.PI / 2, 0, 0], lit: false, clear: true }); s.paint('t', (x, W, H) => { x.fillStyle = '#1C2430'; x.font = '700 ' + H * .72 + 'px ' + SANS; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L, W / 2, H / 2); }); }
    return g;
  };
  /* the velvet stamp: a cylinder with a cloth stretched over it, pile standing up; o.up = cloth on top */
  A3.velvet = (K, o) => {
    const T = K.T, g = K.group(o), r = o.r || .040, h = o.h || .06; K.cyl(r * .93, h, 'wood', { in: g }); K.cyl(r, .004, 'rubber', { in: g, at: [0, 0, h - .001], m: { color: '#5E1E38' } }); K.lathe([[r * .945, h * .50], [r * 1.02, h * .52], [r * 1.0, h + .001], [r * .94, h + .002]], 'matt', { in: g, m: { color: '#5E1E38', side: T.DoubleSide, sheen: 1 } });
    K.lathe([[r * .95, h * .50], [r * 1.03, h * .50], [r * 1.03, h * .60], [r * .95, h * .60]], 'chrome', { in: g }); const n = 1500, p = K.swarm(n, new T.CylinderGeometry(.00016, .00026, .0022, 4).rotateX(Math.PI / 2), 'matt', { in: g, m: { color: '#FFFFFF', sheen: 1, roughness: 1 } }); for (let i = 0; i < n; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / n) * r * .98; p.at(i, Math.cos(a) * d, Math.sin(a) * d, h + .0038); p.tint(i, hash(i, 1) < .5 ? '#7A2A4C' : '#64203E'); } p.done(n); g.top = h + .005; return g;
  };

  /* ---------------- bones ----------------
     boneGeo: a real long bone, not a stick: a waisted shaft, a flared head and foot, two knuckles with a groove, closed ends.
     o: r shaft radius, h/f how much wider the head and foot are across (hy/fy front to back), k knuckle depth, bow curve, flat 0…1 flattens the shaft */
  const boneGeo = (T, L, o) => {
    const N = o.n || 40, M = o.m || 22, P = [], U = [], I = [], r = o.r, h = o.h || 1.7, f = o.f || 1.8, hy = o.hy || h * .8, fy = o.fy || f * .72, k = o.k == null ? .5 : o.k, bow = o.bow || 0, fl = o.flat || 0, sd = o.seed || 1, e0 = clamp(r * h * .9 / L, .03, .30), e1 = clamp(r * f * .8 / L, .03, .30), wH = o.wh || .13, wF = o.wf || .11;
    for (let i = 0; i <= N; i++) { let u = i / N; u = .5 - .5 * Math.cos(u * Math.PI) * (1 - .12 * Math.sin(u * Math.PI)); const cap = u < e0 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - u / e0, 2))) : u > 1 - e1 ? Math.sqrt(Math.max(0, 1 - Math.pow(1 - (1 - u) / e1, 2))) : 1, gh = Math.exp(-Math.pow(u / (wH + e0), 2)), gf = Math.exp(-Math.pow((1 - u) / (wF + e1), 2)), X = r * (1 + (h - 1) * gh + (f - 1) * gf) * (1 + fl * .5 * (1 - gh - gf)), Y = r * (1 + (hy - 1) * gh + (fy - 1) * gf) * (1 - fl * .45 * (1 - gh - gf));
      for (let j = 0; j <= M; j++) { const a = j / M * TAU, c = Math.cos(a), q = Math.sin(a), rg = 1 + .05 * Math.sin(a * 3 + sd) * (1 - gh - gf) + .06 * (noise(j % M * .7 + sd * 9, u * 9, sd) - .5); const x = c * X * cap * rg, y = q * Y * cap * rg, kn = k * r * f * .42 * gf * (Math.pow(Math.abs(c), .8) - .55), kh = k * r * h * .25 * gh * (.4 - Math.abs(c)); P.push(x, y + bow * L * Math.sin(u * Math.PI), u * L + kn + kh); U.push(j / M, u * L / (r * 6)); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  };
  A3.boneTex = T => { if (TX.bone) return TX.bone; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), r = rng(77); x.fillStyle = '#F4EBD8'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { const u = r() * 512, v = r() * 512, k = 20 + r() * 70, G = x.createRadialGradient(u, v, 0, u, v, k), q = r() < .5 ? '196,164,118' : '255,250,238'; G.addColorStop(0, `rgba(${q},.30)`); G.addColorStop(1, `rgba(${q},0)`); x.fillStyle = G; x.fillRect(u - k, v - k, 2 * k, 2 * k); } for (let i = 0; i < 1500; i++) { x.strokeStyle = `rgba(140,108,66,${.05 + r() * .13})`; x.lineWidth = .5 + r(); const u = r() * 512, v = r() * 512, l = 8 + r() * 46; x.beginPath(); x.moveTo(u, v); x.lineTo(u + (r() - .5) * 4, v + l); x.stroke(); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return (TX.bone = t); };
  A3.boneMat = (K, o) => K.mat('matt', Object.assign({ color: '#FFFFFF', map: A3.boneTex(K.T), bumpMap: A3.boneTex(K.T), bumpScale: .6, roughness: .56, clearcoat: .18, clearcoatRoughness: .5 }, o));
  /* a long bone from a to b; o as boneGeo, plus side: the direction (vector) its width lies along */
  A3.bone = (K, a, b, o) => {
    const T = K.T, A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(), z = d.normalize(), s = new T.Vector3(...(o.side || [1, 0, 0])), y = z.clone().cross(s).normalize(), x = y.clone().cross(z).normalize(), m = new T.Mesh(boneGeo(T, L, o), o.mat || A3.boneMat(K, o.m)); m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); m.position.copy(A); return K.put(m, { in: o.in });
  };
  /* a small block of a bone: wrist, ankle. size [x, y, z] half-widths */
  A3.pebble = (K, at, size, o) => { o = o || {}; const T = K.T, g = new T.SphereGeometry(1, 20, 14), P = g.attributes.position, sd = o.seed || 1; for (let i = 0; i < P.count; i++) { const v = [P.getX(i), P.getY(i), P.getZ(i)], e = Math.pow(Math.pow(Math.abs(v[0]), 3.4) + Math.pow(Math.abs(v[1]), 3.4) + Math.pow(Math.abs(v[2]), 3.4), -1 / 3.4) * (.92 + .22 * (noise(v[0] * 1.6 + sd * 5, v[1] * 1.6 + v[2] * 1.3 + 7, sd) - .5)); P.setXYZ(i, v[0] * e * size[0], v[1] * e * size[1], v[2] * e * size[2]); } g.computeVertexNormals(); const m = new T.Mesh(g, o.mat || A3.boneMat(K, o.m)); m.position.set(...at); if (o.rot) m.rotation.set(...o.rot); return K.put(m, { in: o.in }); };

  /* a pointed plate of printed words that slides behind the message: words = [[text, colour, edge], …], each `w` long */
  A3.wordRail = (K, o) => {
    const g = K.group(o), w = o.w, h = o.h || .15, per = 14, S = []; g.words = (key, list) => { if (key === g.key) return; g.key = key; const n = Math.ceil(list.length / per); while (S.length < n) { const s = K.screen(w * per, h, { in: g, px: 2048, lit: false, clear: true, rot: [Math.PI / 2, 0, 0], at: [(S.length + .5) * per * w - w / 2, 0, 0], receive: false }); if (o.plane) s.material.clippingPlanes = [o.plane]; S.push(s); }
      S.forEach((s, k) => { s.visible = k < n; if (k < n) s.paint(key, (x, W, H) => { const u = W / per; for (let i = 0; i < per; i++) { const q = list[k * per + i]; if (!q) continue; x.fillStyle = q[1]; x.beginPath(); x.roundRect(i * u + 5, 4, u - 10, H - 8, 12); x.fill(); if (q[2]) { x.strokeStyle = q[2]; x.lineWidth = 7; x.stroke(); } x.fillStyle = q[3] || '#10161F'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .60 + 'px ' + SANS; x.fillText(q[0], i * u + u / 2, H * .53, u * .86); } }); }); }; return g;
  };

  /* the ring that holds the iron: a flat plate of four small rings, dark red with oxygen, with its iron. unit = one bead step */
  A3.haem = (K, o) => {
    const T = K.T, g = K.group(o), r = o.r || .1, m = K.mat('gloss', { color: '#D8372C', roughness: .30, emissive: '#3A0A06', side: T.DoubleSide }), t = r * .13; for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + TAU / 8, c = [Math.cos(a) * r * .62, Math.sin(a) * r * .62, 0], P = []; for (let k = 0; k < 5; k++) { const b = a + k * TAU / 5; P.push([c[0] + Math.cos(b) * r * .30, c[1] + Math.sin(b) * r * .30, 0]); } K.tube(P, t, m, { in: g, closed: true, tension: .3, steps: 30, seg: 8 }); const a2 = a + TAU / 4; K.tube([[Math.cos(a + .42) * r * .74, Math.sin(a + .42) * r * .74, 0], [Math.cos(a + TAU / 8) * r * .86, Math.sin(a + TAU / 8) * r * .86, 0], [Math.cos(a2 - .42) * r * .74, Math.sin(a2 - .42) * r * .74, 0]], t, m, { in: g, steps: 14, seg: 8 }); K.rod([Math.cos(a) * r * .40, Math.sin(a) * r * .40, 0], [Math.cos(a) * r * .14, Math.sin(a) * r * .14, 0], t * .6, m, { in: g, bevel: 0 }); }
    g.iron = K.sphere(r * .30, 'gloss', { in: g, m: { color: '#FFA64D', roughness: .18, emissive: '#6A3200' }, seg: 20 }); g.tone = c => m.color.set(c); return g;
  };
  /* where the ring sits in one β chain and in the four-chain protein: iron and the plate's normal, from the atoms */
  A3.HEM = { A: [[81, 51, -161], [.75, -.65, -.10]], B: [[90, -89, 176], [.97, .24, .03]], C: [[-58, 100, 147], [-.92, -.37, .14]], D: [[-119, -87, -159], [-.84, .53, -.09]] };
  A3.HB0 = (() => { const c = [0, 0, 0]; for (let i = 0; i < 146; i++) for (let k = 0; k < 3; k++) c[k] += HB.B[i * 3 + k] / 146; return c; })();       // the β chain's own middle

  /* a window into one red cell: haemoglobins (four balls each) loose, or stuck end to end in twisted ropes. .set(order 0…1, colour, t) */
  A3.ropes = (K, o) => {
    const T = K.T, r = o.r || 3.6, g = K.group(o), n = 84, k = r * .105, back = K.cyl(r, r * .10, 'matt', { in: g, dir: [0, -1, 0], at: [0, r * .32, 0], m: { color: '#4A0D14', roughness: 1 } }); K.tube(Array.from({ length: 48 }, (_, i) => [Math.cos(i / 48 * TAU) * r, 0, Math.sin(i / 48 * TAU) * r]), r * .055, 'chrome', { in: g, closed: true, steps: 120, seg: 12, at: [0, -r * .02, 0] }); K.lathe([[r, 0], [r * 1.0, r * .36], [r * .98, r * .36], [r * .98, 0]], 'plastic', { in: g, dir: [0, 1, 0], m: { color: '#2A1518', side: T.DoubleSide } });
    const sw = K.swarm(n * 4, new T.SphereGeometry(k * .62, 14, 10), 'gloss', { in: g, m: { color: '#FFFFFF', roughness: .4 } }), H = []; for (let i = 0; i < n; i++) { const a = hash(i, 1, 5) * TAU, d = Math.sqrt(hash(i, 2, 5)) * r * .84, row = i % 6, col = Math.floor(i / 6); H.push({ f: [Math.cos(a) * d, (hash(i, 3, 5) - .3) * r * .25, Math.sin(a) * d], row, col, a: hash(i, 4, 5) * TAU, b: hash(i, 5, 5) * TAU }); }
    /* a ring-stage malaria parasite, for the window of a cell the parasite is in */
    const par = K.group({ in: g, at: [r * .30, -r * .40, -r * .14] });
    K.tube(Array.from({ length: 44 }, (_, i) => [Math.cos(i / 44 * TAU) * r * .30, 0, Math.sin(i / 44 * TAU) * r * .30]), r * .080, 'gloss',
      { in: par, closed: true, steps: 90, seg: 10, m: { color: '#C9A7FF', roughness: .35, emissive: '#3A1D6B' } });
    K.sphere(r * .115, 'gloss', { in: par, at: [r * .30, 0, 0], m: { color: '#F2E2FF', roughness: .25, emissive: '#5B2C9A' }, seg: 16 });
    par.visible = false; g.para = (on, t) => { par.visible = !!on; par.rotation.y = (t || 0) * .55; };
    const q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), OFF = [[1, 1, 0], [-1, -1, 0], [1, -1, 1], [-1, 1, 1]], c1 = new T.Color(), c2 = new T.Color(); g.keep = back;
    g.set = (m, col, t) => { c1.set(col); c2.copy(c1).multiplyScalar(.72); let j = 0; H.forEach((h, i) => { const u = sm(.15 + .5 * hash(i, 8, 5), .5 + .5 * hash(i, 8, 5), m), tw = h.col * .55 + (h.row % 2) * Math.PI, L = (h.col - 6.5) * k * 1.95, z0 = (Math.floor(h.row / 2) - 1) * r * .52, R = [L, Math.sin(tw) * k * 1.0, z0 + Math.cos(tw) * k * 1.0], tilt = .42, rx = R[0] * Math.cos(tilt) - R[2] * Math.sin(tilt), rz = R[0] * Math.sin(tilt) + R[2] * Math.cos(tilt), wx = Math.sin(t * .7 + h.a) * k * .9, wz = Math.cos(t * .6 + h.b) * k * .9, x = lerp(h.f[0] + wx, rx, u), y = lerp(h.f[1], R[1], u), z = lerp(h.f[2] + wz, rz, u); const out = Math.hypot(x, z) > r * .90; e.set(lerp(h.a + t * .5, tw, u), lerp(h.b + t * .4, -tilt, u), 0); q.setFromEuler(e); OFF.forEach((p, w) => { v.set(p[0] * k * .52, p[1] * k * .52, (p[2] - .5) * k * .8).applyQuaternion(q); sw.at(j, x + v.x, y + v.y, z + v.z, out ? .0001 : 1); sw.tint(j++, w % 2 ? c1 : c2); }); }); sw.done(j); }; return g;
  };

  /* a strand seen from above: two backbones and the base pairs lying flat between them, their letters printed
     face up. o: { len, n, w }. .paint(key, letterAt(i) → [letter, tint]) · .x(i) where letter i sits */
  A3.ribbon = (K, o) => {
    const T = K.T, g = K.group(o), L = o.len, n = o.n, w = o.w || .030, dx = L / n;
    [-1, 1].forEach(q => { const P = []; for (let i = 0; i <= 80; i++) { const u = i / 80; P.push([-L / 2 + u * L, q * w * .40 * Math.cos(u * TAU * (o.turns || 2.2)), w * .12 * Math.sin(u * TAU * (o.turns || 2.2)) * q]); } K.tube(P, w * .085, 'gloss', { in: g, steps: 160, seg: 8, m: { color: o.bone || '#AFC0D8', roughness: .45 } }); });
    const s = K.screen(L, w * .74, { in: g, at: [0, 0, w * .02], px: Math.min(4096, n * 42), lit: false, clear: true, receive: false });
    g.x = i => -L / 2 + (i + .5) * dx;
    g.paint = (key, at) => s.paint(key, (x, W, H) => { const u = W / n; for (let i = 0; i < n; i++) { const q = at(i); if (!q) continue; const c = LET[q[0]] || '#8894A8'; if (q[1]) { x.fillStyle = q[1]; x.beginPath(); x.roundRect(i * u + u * .06, 1, u * .88, H - 2, u * .22); x.fill(); if (q[3]) { x.strokeStyle = q[3]; x.lineWidth = Math.max(2, u * .10); x.stroke(); } } x.fillStyle = q[2] || c; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * (q[1] ? .86 : .74) + 'px ' + SANS; x.fillText(q[0], i * u + u / 2, H * .54); } });
    return g;
  };

  /* ================= fossils and rock (8F-2) =================
     Sizes in metres. A fossil is drawn as the real animal, then pressed into the rock: the same
     body, flattened and stone-coloured, so a student sees what the slab holds. */
  /* Knightia eocaena, the Green River herring: 10 cm nose to tail. o.flat 0…1 presses it into the rock */
  A3.knightia = (K, o) => {
    const T = K.T, g = K.group(o), L = o.len || .10, flat = o.flat == null ? 0 : o.flat, m = o.m || { color: '#C9B48A', roughness: .85 };
    const prof = u => Math.pow(Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), .62)), .8) * .128 * (1 - .22 * u) + (u > .88 ? .012 : 0);
    const N = 36, M = 18, P = [], U = [], I = [];
    for (let i = 0; i <= N; i++) { const u = i / N, r = prof(u) * L, x = (.5 - u) * L, bend = .02 * L * Math.sin(u * 3);
      for (let j = 0; j <= M; j++) { const a = j / M * TAU, y = Math.cos(a) * r * (.52 - .3 * flat), z = Math.sin(a) * r * (1 + .25 * u * u); P.push(x, y + bend, z); U.push(u * 3, j / M); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + M + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    K.mesh(geo, 'matt', { in: g, m });
    const fin = (pts, at, s2) => K.extrude(pts.map(p => [p[0] * L * s2, p[1] * L * s2]), L * .004, 'matt', { in: g, at: at.map((v, i) => v * L), rot: [Math.PI / 2, 0, 0], m });
    fin([[0, 0], [.26, .10], [.30, .20], [.04, .07]], [-.44, 0, 0], 1);                                   // tail, upper
    fin([[0, 0], [.26, -.10], [.30, -.20], [.04, -.07]], [-.44, 0, 0], 1);                                // tail, lower
    fin([[0, 0], [.10, .13], [.16, .12], [.06, -.01]], [.02, 0, .05], 1); fin([[0, 0], [.09, -.10], [.14, -.09], [.05, .01]], [.06, 0, -.05], 1);
    // the ribs and the backbone, which is what a fossil really shows
    const nb = 26, bone = K.swarm(nb * 2 + 2, new T.CylinderGeometry(L * .004, L * .004, 1, 6).rotateX(Math.PI / 2), 'matt', { in: g, m: { color: o.boneColour || '#6B5A3E', roughness: .9 } });
    const q = new T.Quaternion(), e = new T.Euler(), zz = new T.Vector3(0, 0, 1), vv = new T.Vector3(); let n = 0;
    for (let i = 0; i < nb; i++) { const u = .12 + i / nb * .76, x = (.5 - u) * L, r = prof(u) * L; [-1, 1].forEach(sg => { e.set(0, 0, 0); vv.set(.08 * L, 0, sg * r * 1.5); q.setFromUnitVectors(zz, vv.clone().normalize()); bone.at(n, x, 0, .02 * L * Math.sin(u * 3), [1, 1, vv.length()], q); bone.tint(n++, o.boneColour || '#6B5A3E'); }); }
    vv.set(L * .82, 0, 0); q.setFromUnitVectors(zz, vv.clone().normalize()); bone.at(n, -L * .38, 0, 0, [1.4, 1.4, vv.length()], q); bone.tint(n++, o.boneColour || '#6B5A3E'); bone.done(n);
    K.sphere(L * .028, 'matt', { in: g, at: [L * .40, 0, L * .035], m: { color: '#2A2318', roughness: .5 } });     // the eye ring, always the clearest part
    g.scale.set(1, 1 - .55 * flat, 1); return g;
  };
  /* a trilobite (Elrathia kingii, the common Cambrian one): swept head to tail, three lobes across,
     a ribbed thorax between a head shield and a tail piece. s = length. */
  A3.trilobite = (K, o) => {
    const T = K.T, g = K.group(o), s = o.s || .025, seg = o.seg || 13, m = Object.assign({ color: '#6E6354', roughness: .85, bumpMap: K.tex.grainBump(), bumpScale: .9 }, o.m);
    const wideAt = u => u > .70 ? .50 * Math.sqrt(Math.max(0, 1 - Math.pow((u - .70) / .30, 2.1))) + .06                      // head shield, a half-moon
      : u > .22 ? .46 - .10 * (.70 - u) / .48                                                                                  // thorax, tapering a little
      : .34 * Math.sqrt(Math.max(0, 1 - Math.pow((.22 - u) / .22, 1.8)));                                                      // tail piece
    const N = 86, M = 26, P = [], U = [], I = [];
    for (let i = 0; i <= N; i++) { const u = i / N, w = wideAt(u) * s, x = (u - .5) * s;
      const groove = u > .24 && u < .68 ? 1 - .22 * Math.pow(Math.abs(Math.sin((u - .24) / .44 * Math.PI * seg)), .6) : 1;
      for (let j = 0; j <= M; j++) { const a = j / M * Math.PI, cy = Math.cos(a), sy = Math.sin(a), y = cy * w;
        const axial = 1 + .55 * Math.exp(-Math.pow(cy / .30, 2));                                                              // the raised middle lobe
        const h = s * .085 * axial * groove * (u > .70 ? 1.05 : 1), z = sy * h * (Math.abs(cy) > .62 ? .45 : 1);
        P.push(x, y, Math.max(0, z)); U.push(u * 4, j / M); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b2 = a + M + 1; I.push(a, b2, a + 1, a + 1, b2, b2 + 1); }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    K.mesh(geo, 'matt', { in: g, m: Object.assign({ side: T.DoubleSide }, m) });
    [-1, 1].forEach(q => { const e = K.sphere(s * .026, 'gloss', { in: g, at: [s * .27, q * s * .125, s * .060], m: { color: '#241F18', roughness: .25, clearcoat: 1 }, seg: 14 }); e.scale.set(.85, 1.5, 1); });
    K.box([s * .30, s * .022, s * .012], 'matt', { in: g, at: [s * .42, 0, s * .030], m, bevel: s * .004 });                   // the ridge down the head
    return g;
  };
  /* a brachiopod: two ribbed valves, the hinge at the back — the commonest shell in a Palaeozoic tray */
  A3.shell = (K, o) => {
    const g = K.group(o), s = o.s || .02, m = Object.assign({ color: '#CFC4AE', roughness: .72, bumpMap: K.tex.grainBump(), bumpScale: .6 }, o.m);
    [1, -1].forEach(q => { const v = K.blob(s * .5, (x, y, z) => {
        const a = Math.atan2(y, x), rib = 1 + .055 * Math.cos(a * 11), front = x > 0 ? 1 : 1 - .18 * Math.pow(-x, 1.6);
        const dome = q > 0 ? .34 : .26, r = Math.sqrt(x * x / (.92 * .92) + y * y / (.84 * .84) + z * z / (dome * dome));
        return (1 / Math.max(.3, r)) * rib * front * (z * q > 0 ? 1 : .08);
      }, 'matt', { in: g, m, seg: 72 }); v.position.z = q * s * .012; });
    K.cyl(s * .055, s * .10, 'matt', { in: g, at: [-s * .46, 0, 0], dir: [0, 1, 0], m: { color: '#C2B69E', roughness: .8 } });   // the beak at the hinge
    return g;
  };
  A3.crinoid = (K, o) => { const g = K.group(o), s = o.s || .02; for (let i = 0; i < 7; i++) K.cyl(s * .11, s * .055, 'matt', { in: g, at: [0, 0, i * s * .062], m: { color: '#D2C7B2', roughness: .8 }, bevel: s * .012 }); return g; };
  A3.tooth = (K, o) => { const g = K.group(o), s = o.s || .018; K.extrude([[0, 0], [.42, .06], [.30, .5], [0, 1], [-.30, .5], [-.42, .06]].map(p => [p[0] * s, p[1] * s]), s * .10, 'matt', { in: g, m: { color: '#3A3630', roughness: .35, clearcoat: .6 }, bevel: s * .02 }); return g; };

  /* a cliff of named beds: list [{ t: thickness in metres, c: colour, name }] from the bottom up.
     .bench(i) → [x, y, z] of the ledge the hammer works on; .faceZ(i) the middle of bed i */
  A3.cliff = (K, o) => {
    const T = K.T, g = K.group(o), W = o.w || 1.2, D = o.d || .5, beds = o.beds, step = o.step == null ? .035 : o.step;
    let z = 0; const mid = [], top = [];
    beds.forEach((b, i) => { const back = i * step * .0, inset = i * step, h = b.t;
      const tex = K.tex.stone(), mm = { color: b.c, roughness: .95, map: tex, bumpMap: tex, bumpScale: 1.6 };
      const m2 = K.box([W - inset * 2, D, h], 'matt', { in: g, at: [0, back, z + h / 2], m: mm, bevel: Math.min(.004, h * .2) });
      // a weathered ledge on top of each bed, where a hammer can work
      if (i < beds.length - 1) K.box([W - inset * 2 + .004, D * .04, h * .06 + .002], 'matt', { in: g, at: [0, -D / 2 - .002, z + h], m: { color: '#8C8374', roughness: 1 }, bevel: 0 });
      mid.push([0, -D / 2, z + h / 2]); top.push(z + h); z += h; });
    g.H = z; g.mid = mid; g.topOf = i => top[i];
    g.bench = i => [0, -D / 2 - .02, (i ? top[i - 1] : 0) + beds[i].t * .5];
    return g;
  };
  /* a geologist's hammer and a brush */
  A3.hammer = (K, o) => { const g = K.group(o), L = o.len || .33; K.tube([[0, 0, 0], [0, .002, L * .5], [0, 0, L]], L * .028, 'wood', { in: g, steps: 20, m: { color: '#8A6A42' } });
    const h = K.group({ in: g, at: [0, 0, L] }); K.box([L * .085, L * .075, L * .075], 'steel', { in: h, bevel: L * .008 }); K.box([L * .26, L * .05, L * .05], 'steel', { in: h, at: [-L * .12, 0, 0], bevel: L * .006 });
    K.extrude([[0, -.025], [.17, -.012], [.21, 0], [.17, .012], [0, .025]].map(p => [p[0] * L, p[1] * L]), L * .04, 'steel', { in: h, at: [L * .04, 0, -L * .02], rot: [Math.PI / 2, 0, 0] }); return g; };

  /* ---------------- a fin, or a leg ----------------
     Built from the bones a published description lists: one upper bone, two below it, then either the
     rays of a fin or a wrist and digits. The whole limb runs along +x and bends in the x–z plane, so a
     side view shows it propping or sagging. Lengths are shares of L; the lab says they are estimates.
     o: { in, at, L, wrist, digits, rays, raysAfter, tone } · .pose(shoulderDeg, elbowDeg, wristDeg) */
  A3.finLimb = (K, o) => {
    const T = K.T, g = K.group(o), L = o.L || .25, mat = A3.boneMat(K, o.m), r0 = L * .055;
    const up = K.group({ in: g }), Lh = L * .34;
    A3.bone(K, [0, 0, 0], [Lh, 0, 0], { in: up, r: r0, h: 2.0, f: 1.7, k: .5, mat, side: [0, 0, 1] });
    K.sphere(r0 * 1.5, mat, { in: up, at: [0, 0, 0], seg: 16 });                                    // the shoulder head
    const fore = K.group({ in: up, at: [Lh, 0, 0] }), Lf = L * .28, sp = r0 * 1.25;
    [-1, 1].forEach(q => A3.bone(K, [0, q * sp, 0], [Lf, q * sp * .72, 0], { in: fore, r: r0 * .62, h: 1.8, f: 1.6, k: .35, mat, side: [0, 0, 1] }));
    const hand = K.group({ in: fore, at: [Lf, 0, 0] });
    if (o.wrist) { const n = o.digits ? 4 : 3;                                                     // the wrist bones: small blocks in two rows
      for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) A3.pebble(K, [L * (.035 + i * .036), (j - .5) * sp * 1.5, 0], [L * .020, L * .016, L * .013], { in: hand, mat, seed: 3 + i * 2 + j });
    } else { for (let i = 0; i < 2; i++) A3.pebble(K, [L * (.03 + i * .04), (i - .5) * sp, 0], [L * .022, L * .018, L * .014], { in: hand, mat, seed: 7 + i }); }
    if (o.digits) { const n = o.digits, w = sp * 2.4;                                              // digits: three small bones each, fanned
      for (let i = 0; i < n; i++) { const a = (i / (n - 1) - .5) * .95; let y0 = (i / (n - 1) - .5) * w, x0 = L * .20;
        for (let j = 0; j < 3; j++) { const x1 = x0 + L * .055 * (1 - j * .18), y1 = y0 + Math.sin(a) * L * .055 * (1 - j * .18);
          A3.bone(K, [x0, y0, 0], [x1, y1, 0], { in: hand, r: r0 * .30, h: 1.6, f: 1.5, k: .3, mat, side: [0, 0, 1] }); x0 = x1; y0 = y1; } } }
    if (o.rays) { const n = 22, w = sp * 3.0, ray = K.swarm(n, new T.CylinderGeometry(L * .0055, L * .0032, 1, 5).rotateZ(-Math.PI / 2), 'matt', { in: hand, m: { color: '#E6D9BE', roughness: .7 } });
      const q = new T.Quaternion(), zz = new T.Vector3(0, 0, 1), vv = new T.Vector3();
      for (let i = 0; i < n; i++) { const u = i / (n - 1) - .5, len = L * .40 * (1 - .45 * u * u * 4); vv.set(0, 0, 1); q.setFromAxisAngle(vv, u * .80);
        ray.at(i, L * (o.wrist ? .20 : .07) + Math.cos(u * .80) * len * .5, u * w + Math.sin(u * .80) * len * .5, 0, [len, 1, 1], q); } ray.done(n); }
    /* positive bends the limb down toward the mud; the wrist bends back so the hand can lie flat on it */
    g.pose = (sh, el, wr) => { up.rotation.y = (sh || 0) * Math.PI / 180 * .5; fore.rotation.y = (el || 0) * Math.PI / 180; hand.rotation.y = -(wr || 0) * Math.PI / 180; };
    g.pose(0, 0, 0); g.tip = hand; return g;
  };

  /* ---------------- a museum drawer ----------------
     A shallow tray in a cabinet, pulled out by its handle, holding a grid of tokens. A token face up is a
     kind present in this slice of time; face down is a kind that no drawer above holds.
     o: { in, at, w, d, cap } · .open(u 0…1) · .tokens([[col, down], …]) */
  A3.drawer = (K, o) => {
    const T = K.T, g = K.group(o), w = o.w || .34, d = o.d || .12, cap = o.cap || 90;
    const box = K.group({ in: g });
    K.box([w, d, .004], 'wood', { in: box, at: [0, 0, -.004], m: { color: '#4A3A2A', roughness: .85 }, bevel: .001 });
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a, b]) => K.box([a ? .005 : w, b ? .005 : d, .018], 'wood', { in: box, at: [a * w / 2, b * d / 2, .007], m: { color: '#5E4A34', roughness: .8 }, bevel: .001 }));
    K.box([w * .22, .008, .010], 'brass', { in: box, at: [0, -d / 2 - .006, .009], bevel: .002 });        // the handle
    const face = K.screen(w * .70, .022, { in: box, at: [0, -d / 2 - .0035, .018], px: 768, lit: false, clear: true });
    const tr = o.tokenR || .0068, tp = tr * 2.6;
    const tok = K.swarm(cap, new T.CylinderGeometry(tr, tr, .0030, 14).rotateX(Math.PI / 2), 'matt', { in: box, m: { color: '#FFFFFF', roughness: .75 } });
    g.label = (key, line, sub) => face.paint(key, (x, W, H) => { x.fillStyle = '#E8DCC4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .50 + 'px ' + SANS; x.fillText(line, W / 2, H * .32); if (sub) { x.font = '600 ' + H * .38 + 'px ' + SANS; x.fillStyle = '#B6A88C'; x.fillText(sub, W / 2, H * .76); } });
    g.open = u => { box.position.y = -u * d * .92; };
    g.tokens = L => { const n = Math.min(cap, L.length), cols = Math.max(1, Math.floor((w - tp) / tp)), rows = Math.max(1, Math.ceil(n / cols));
      for (let i = 0; i < n; i++) { const c = i % cols, r = Math.floor(i / cols);
        tok.at(i, (c - (cols - 1) / 2) * tp, ((rows - 1) / 2 - r) * tp * .80, .0040); tok.tint(i, L[i][1] ? '#3A2420' : (L[i][0] || '#E8DCBE')); } tok.done(n); };
    g.tokens([]); return g;
  };

  /* ---------------- a surveyor's flag ---------------- */
  A3.flagPin = (K, o) => { const g = K.group(o), h = o.h || .09, c = o.colour || '#F25CB8';
    K.cyl(h * .022, h, 'steel', { in: g, at: [0, 0, h / 2], m: { color: '#C8D2E0' } });
    K.box([h * .40, .0012, h * .26], 'matt', { in: g, at: [h * .20, 0, h * .86], m: { color: c, roughness: .6, side: K.T.DoubleSide } }); return g; };

  /* ---------------- a front limb, any front limb ----------------
     One rig, re-proportioned every frame: one upper bone, two bones below it, a block of wrist bones and up to five
     digits of up to five bones each. It lies in the x–y plane with the shoulder at the origin and the hand toward +x,
     so a bench seen from above shows the whole plan. Lengths are metres; the model supplies them.
     .set(plan) · plan = { upper:{len,r}, fore:{len,r,spread}, wrist:{len,r,n}, digits:[{bones:[len,…],r,angle}] }
     .skin(0…1, colour) draws the flesh or membrane over whatever is there now · .tips  the digit ends, after .set */
  A3.limb = (K, o) => {
    const T = K.T, g = K.group(o), mat = A3.boneMat(K, o && o.m), MAXD = 5, MAXP = 5;
    const unit = (n, r0) => K.swarm(n, boneGeo(T, 1, { r: r0, h: 1.9, f: 1.7, k: .45, n: 26, m: 14 }), mat, { in: g });
    const up = unit(1, 1), fo = unit(2, 1), wr = unit(10, 1), dg = unit(MAXD * MAXP, 1);
    const q = new T.Quaternion(), zz = new T.Vector3(0, 0, 1), vv = new T.Vector3();
    const put = (sw, i, a, b, r) => { vv.set(b[0] - a[0], b[1] - a[1], 0); const L = vv.length() || 1e-6; q.setFromUnitVectors(zz, vv.clone().divideScalar(L)); sw.at(i, a[0], a[1], 0, [r, r, L], q); };
    /* the flesh: a sheet through the shoulder, the leading edge, every digit tip and back along the trailing edge */
    const SK = 64, skG = new T.BufferGeometry(); skG.setAttribute('position', new T.BufferAttribute(new Float32Array(SK * 9), 3));
    const skM = K.mat('matt', { color: '#C98C74', roughness: .72, transparent: true, opacity: .0, side: T.DoubleSide, sheen: .5 });
    const skin = K.put(new T.Mesh(skG, skM), { in: g }); skin.frustumCulled = false;
    g.tips = [];
    g.set = plan => {
      const U = plan.upper, F = plan.fore, W = plan.wrist, D = plan.digits || [];
      put(up, 0, [0, 0], [U.len, 0], U.r); up.done(1);
      const sp = F.spread === undefined ? F.r * 1.6 : F.spread;
      put(fo, 0, [U.len, 0], [U.len + F.len, sp], F.r); put(fo, 1, [U.len, 0], [U.len + F.len, -sp], F.r); fo.done(2);
      const wn = Math.max(1, Math.min(10, W.n || 4)), wl = W.len / Math.ceil(wn / 2);
      for (let i = 0; i < wn; i++) { const row = i % 2 ? 1 : -1, c = Math.floor(i / 2), x0 = U.len + F.len + c * wl;
        put(wr, i, [x0, row * W.r * 1.2], [x0 + wl * .92, row * W.r * 1.0], W.r); }
      wr.done(wn);
      const x1 = U.len + F.len + W.len; let m = 0; g.tips = [];
      for (let d = 0; d < Math.min(MAXD, D.length); d++) { const Q = D[d], a = Q.angle || 0; let x = x1, y = (d - (D.length - 1) / 2) * W.r * 1.5;
        for (let j = 0; j < Math.min(MAXP, Q.bones.length); j++) { const L = Q.bones[j], nx = x + Math.cos(a) * L, ny = y + Math.sin(a) * L;
          if (m < MAXD * MAXP) put(dg, m++, [x, y], [nx, ny], Q.r * (1 - j * .10)); x = nx; y = ny; }
        g.tips.push([x, y]); }
      dg.done(m);
      g.plan = plan; return g;
    };
    g.skin = (amount, colour) => { skM.opacity = .92 * clamp(amount || 0, 0, 1); if (colour) skM.color.set(colour);
      if (!g.plan || !amount) return; const P = g.plan, root = [P.upper.len * .1, 0], pts = [root];
      g.tips.forEach(t => pts.push(t)); pts.push([P.upper.len + P.fore.len + P.wrist.len, -(P.wrist.r * 2.2)]);
      const pos = skG.attributes.position.array; let k = 0;
      for (let i = 1; i < pts.length - 1 && k < SK * 9 - 9; i++) { const a = pts[i], b = pts[i + 1];
        pos[k++] = root[0]; pos[k++] = root[1]; pos[k++] = .0006; pos[k++] = a[0]; pos[k++] = a[1]; pos[k++] = .0006; pos[k++] = b[0]; pos[k++] = b[1]; pos[k++] = .0006; }
      for (let i = k; i < SK * 9; i++) pos[i] = 0;
      skG.attributes.position.needsUpdate = true; skG.computeVertexNormals(); skG.setDrawRange(0, SK * 3); };
    return g;
  };
})();
