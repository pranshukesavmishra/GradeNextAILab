/* ============================================================
   GRADE 8 · UNIT D · WAVES AND INFORMATION
   8D-2  Light Meets Matter
   (D2.1 three outcomes at a boundary; D2.2 modelling absorption, reflection and transmission;
    D2.3 why an object looks a colour; D2.4 refraction, introduced; D2.5 reading evidence)

     outcomes   — one beam, five sheets, a light meter on a ring: where does the light go?
     model      — a diving robot takes a red sponge's colour away, and a lamp brings it back.
     colour     — three lamps over a still life, and a card that gives opposite orders.
     refraction — a spear and a laser aimed at the place where a fish seems to be.
     evidence   — a painting looked through with infrared light: what lies under the sky?
   Every colour on the stage is worked out as lamp × what lies between × surface; nothing is tinted afterwards.
   Registration and the models load without a page; only the drawing uses window.
   ============================================================ */
(function (L) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };

  /* ============================================================
     8D-2 MODELS — a sheet in a beam, a robot in the sea, three lamps, a pool, a painting.
     Pure functions, no page: Math, Array and Object only. Angles in degrees, lengths in metres unless said.
     Colours are linear [red, green, blue] shares 0–1; toRGB turns them into screen numbers.
     ============================================================ */
  const LM_PI = Math.PI, RAD = LM_PI / 180;
  const cut01 = (v, a, b) => { a = a || 0; b = b == null ? 1 : b; return v < a ? a : v > b ? b : v; };
  const ease01 = (a, b, v) => { const u = cut01((v - a) / (b - a)); return u * u * (3 - 2 * u); };
  const mulC = (a, b) => [a[0] * b[0], a[1] * b[1], a[2] * b[2]], maxC = c => Math.max(c[0], c[1], c[2]);
  /* shares of 100 as whole numbers (or tenths: q = 10) that still add up to exactly 100: the largest remainders are rounded up */
  function tally(p, q) {
    q = q || 1; const s = p.reduce((a, v) => a + v, 0), u = p.map(v => v / s * 100 * q), r = u.map(Math.floor); let left = 100 * q - r.reduce((a, v) => a + v, 0);
    u.map((v, i) => [v - r[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(e => { if (left > 0) { r[e[1]]++; left--; } }); return r.map(v => v / q);
  }
  /* linear light → 0–255 screen numbers; a colour that is too bright is turned down as a whole, so its hue never changes */
  function toRGB(c, gain) { const g = gain || 1, m = Math.max(1, maxC(c) * g); return c.map(v => { const x = cut01(v * g / m); return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055)); }); }

  /* ------------------------------------------------------------ SNELL AND FRESNEL */
  const INDEX = { empty: 1, water: 1.333, syrup: 1.47, glass: 1.52 }, LIGHT_KMS = 299792;
  /* the angle (from straight in) after the surface, or null when all of the light is turned back */
  function snell(deg, n1, n2) { const s = n1 / n2 * Math.sin(deg * RAD); return s > 1 ? null : Math.asin(s) / RAD; }
  const criticalAngle = (n1, n2) => n1 > n2 ? Math.asin(n2 / n1) / RAD : null;
  /* share sent back by one surface, [s, p] polarisations */
  function fresnel(deg, n1, n2) { const t = snell(deg, n1, n2); if (t == null) return [1, 1]; const a = Math.cos(deg * RAD), b = Math.cos(t * RAD), s = (n1 * a - n2 * b) / (n1 * a + n2 * b), p = (n1 * b - n2 * a) / (n1 * b + n2 * a); return [s * s, p * p]; }

  /* ------------------------------------------------------------
     OUTCOMES — a 10 W beam on a 12 × 12 cm sheet that can be turned; a light meter on a 40 cm ring.
     Ring angle: 0 = at the lamp, 180 = straight on behind the sheet. The sheet's face points to ring angle = tilt.
     ------------------------------------------------------------ */
  const BENCHL = { P: 10, beam: 0.06, win: 0.04, ring: 0.40, side: 0.12, h: 9.8, room: 20, fast: 20, wall: 0.05 };
  const SHEETS = {                                     // back / through / kept of 100; how the light leaves; J/K of the sheet (estimates)
    mirror: { name: 'mirror', back: 0.90, thru: 0, how: 'beam', C: 91 },
    card: { name: 'white card', back: 0.85, thru: 0.03, how: 'spread', C: 5.6 },
    velvet: { name: 'black velvet', back: 0.01, thru: 0, how: 'spread', C: 13 },
    glass: { name: 'window glass', how: 'beam', d: 0.004, soak: 2.6, C: 121 },       // 4 mm; soak = share absorbed per metre of glass
    tracing: { name: 'tracing paper', back: 0.38, thru: 0.51, how: 'spread', C: 1.7 }
  };
  /* {back, thru, kept} as shares of 1. Only the glass changes with the tilt: two faces, every inner bounce counted */
  function shares(sheet, tilt) {
    const S = SHEETS[sheet]; if (sheet !== 'glass') return { back: S.back, thru: S.thru, kept: 1 - S.back - S.thru };
    const f = fresnel(tilt || 0, 1, INDEX.glass), a = Math.exp(-S.soak * S.d / Math.cos(snell(tilt || 0, 1, INDEX.glass) * RAD)); let R = 0, T = 0;
    f.forEach(r => { const k = (1 - r) * (1 - r) / (1 - r * r * a * a); T += k * a / 2; R += (r + r * k * a * a) / 2; }); return { back: R, thru: T, kept: 1 - R - T };
  }
  /* area shared by two circles, for a round window crossing a round beam */
  function lens2(r, s, d) { if (d >= r + s) return 0; if (d <= Math.abs(r - s)) return LM_PI * Math.min(r, s) * Math.min(r, s); const a = Math.acos((d * d + r * r - s * s) / (2 * d * r)), b = Math.acos((d * d + s * s - r * r) / (2 * d * s)); return r * r * (a - Math.sin(2 * a) / 2) + s * s * (b - Math.sin(2 * b) / 2); }
  /* units of the lamp's 100 that go into the meter's round window at ring angle phi */
  function meter(phi, sheet, tilt, o) {
    o = o || {}; const rb = (o.beam || BENCHL.beam) / 2, rw = (o.win || BENCHL.win) / 2, L = o.ring || BENCHL.ring, S = SHEETS[sheet], q = shares(sheet, tilt), sep = a => 2 * L * Math.abs(Math.sin((phi - a) * RAD / 2));
    const hit = a => lens2(rb, rw, sep(a)) / (LM_PI * rb * rb), blocked = hit(0); let u = 0, part = 'none';
    const c = Math.cos((phi - tilt) * RAD), om = rw * rw / (L * L);                               // om × cos = the window's share of a sheet that sends light every way
    if (S.how === 'beam') { const b = q.back * hit(2 * tilt), t = q.thru * hit(180); u = b + t; part = t > b ? 'thru' : b > 0 ? 'back' : 'none'; }
    else { u = (c > 0 ? q.back : q.thru) * Math.abs(c) * om; part = c > 0 ? 'back' : 'thru'; }
    return { units: 100 * u * (1 - blocked), part, blocked };                                       // blocked: the meter stands in the lamp's own beam
  }
  /* length of the mark, 0–1: each fifth of the full length is TEN times more light (0.001 … 100 units) */
  const meterMark = units => units > 0.001 ? cut01(Math.log10(units / 0.001) / 5) : 0;
  /* light on the shelf objects, 1 = with the white card square on. Spread light goes there directly; a beam only after the dark wall (5 %) */
  function roomLight(sheet, tilt, o) { const S = SHEETS[sheet], q = shares(sheet, tilt), w = o && o.wall != null ? o.wall : BENCHL.wall, k = SHEETS.card.back, sp = S.how === 'spread' ? 1 : w, f = q.back * sp / k, b = q.thru * sp / k; return { front: f, behind: b, look: Math.cbrt(f), lookBehind: Math.cbrt(b) }; }
  /* share of the beam that misses the sheet when it is turned (0 up to 60° with the 6 cm beam) */
  function spill(tilt, beam) { const r = (beam || BENCHL.beam) / 2, h = BENCHL.side / 2 * Math.cos(tilt * RAD); if (h >= r) return 0; const a = Math.acos(h / r); return 2 * (a - Math.sin(2 * a) / 2) / LM_PI; }
  /* the sheet's warming: watts kept in against 9.8 W/m²K from both faces. t = seconds of real time (stage time × 20) */
  function warm(sheet, tilt, t) { const W = BENCHL.P * shares(sheet, tilt).kept, UA = BENCHL.h * 2 * BENCHL.side * BENCHL.side, tau = SHEETS[sheet].C / UA; return { W, rise: W / UA * (1 - Math.exp(-t / tau)), settles: W / UA, tau, T: BENCHL.room + W / UA * (1 - Math.exp(-t / tau)) }; }
  /* the same, stepped, for a lamp that goes on and off or a sheet that is changed */
  function warmStep(T, sheet, tilt, on, dt) { const w = warm(sheet, tilt, 0), goal = BENCHL.room + (on ? w.settles : 0); return goal + (T - goal) * Math.exp(-dt / w.tau); }

  /* ---- the skin of the sheet, seen from the side, in micrometres: z = 0 is the face, the light comes from above ---- */
  function skinRand(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }
  const SKIN = { top: 110, half: 300, card: { deep: 100, r0: 7, r1: 13, n: 190 }, tracing: { deep: 60, r0: 5, r1: 9, n: 62 }, velvet: { deep: 300, gap: 42, w: 13 }, glass: { deep: 150 } };
  /* what to draw: fibres [x, z, radius] cut across, or pile threads [x, width, lean] standing up from the backing */
  function skinParts(sheet) {
    const K = SKIN[sheet], r = skinRand(sheet === 'card' ? 11 : sheet === 'tracing' ? 23 : 37), F = [], P = [];
    if (sheet === 'card' || sheet === 'tracing') for (let i = 0; i < K.n; i++) { const a = K.r0 + (K.r1 - K.r0) * r(); F.push([(2 * r() - 1) * (SKIN.half + 20), -a - (K.deep - 2 * a) * r(), a]); }
    if (sheet === 'velvet') for (let x = -SKIN.half - 21; x <= SKIN.half + 21; x += K.gap) P.push([x + 8 * (r() - 0.5), K.w, 10 * (r() - 0.5)]);
    return { fibres: F, piles: P, deep: K ? K.deep : 0 };
  }
  /* n paths of light: { pts: [[x, z], …], end: 'back' | 'thru' | 'in' }. Each path is followed from fibre to fibre; the list is
     then filled so that its ends are in the same shares as the tally board. Same list every time */
  function skinRays(sheet, tilt, n) {
    n = n || 60; const q = shares(sheet, tilt), r = skinRand(101), out = [], top = SKIN.top, th = tilt * RAD, W = 150;
    const fl = [q.back * n, q.thru * n, q.kept * n].map(Math.floor), order = [q.back * n, q.thru * n, q.kept * n].map((v, i) => [v - fl[i], i]).sort((a, b) => b[0] - a[0]); for (let i = 0, left = n - fl[0] - fl[1] - fl[2]; i < left; i++) fl[order[i][1]]++;
    const need = { back: fl[0], thru: fl[1], in: fl[2] };
    const dx = Math.sin(th), dz = -Math.cos(th), into = x => [x - top * Math.tan(th), top], leave = (x, z, a, b, to) => { const s = (to - z) / b; return [x + a * s, to]; };
    const push = (pts, end) => { if (need[end] > 0) { need[end]--; out.push({ pts, end }); return true; } return false; };
    if (sheet === 'mirror') for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 2 * W - W, p = [into(x), [x, 0]]; if ((i * 7) % n < need.in * 1 && need.in > 0 && i % 10 === 5) push(p, 'in'); else if (need.back > 0) push(p.concat([leave(x, 0, dx, -dz, top)]), 'back'); else push(p, 'in'); }
    else if (sheet === 'glass') {                                                                 // 4 mm of glass will not fit: the drawing has a break at half depth
      const D = SKIN.glass.deep, g = Math.tan(snell(tilt, 1, INDEX.glass) * RAD), face = Math.ceil(need.back / 2), total = { back: need.back, in: need.in };
      for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * 2 * W - W, p = [into(x), [x, 0]], x1 = x + D * g, k = (i * 17) % n;
        if (k < total.back) push(k < face ? p.concat([leave(x, 0, dx, -dz, top)]) : p.concat([[x1, -D], [x1 + D * g, 0], leave(x1 + D * g, 0, dx, -dz, top)]), 'back');
        else if (k < total.back + total.in) push(p.concat([[x + D * g * 0.7, -D * 0.7]]), 'in'); else push(p.concat([[x1, -D], leave(x1, -D, dx, dz, -D - 90)]), 'thru'); }
    } else {
      const S = skinParts(sheet), deep = S.deep, low = -deep - 90;
      for (let k = 0; k < 40000 && out.length < n; k++) {
        let x = (2 * r() - 1) * W, z = 0, a = dx, b = dz, end = null; const pts = [into(x)];
        for (let hop = 0; hop < 16 && !end; hop++) {
          if (sheet === 'velvet') {
            if (hop === 0) { a += 0.16 * (r() - 0.5); const m = Math.sqrt(a * a + b * b); a /= m; b /= m; }
            let s = b < 0 ? (-deep - z) / b : -z / b, w = b < 0 ? 'floor' : 'out', nx = 0;
            for (const p of S.piles) { const l = p[0] - p[1] / 2, h = p[0] + p[1] / 2; if (hop === 0 && x > l && x < h) { s = 0; w = 'tip'; break; } const e = a > 0 ? l : h, u = a ? (e - x) / a : -1; if (u > 1e-6 && u < s) { s = u; w = 'side'; nx = a > 0 ? -1 : 1; } }
            x += a * s; z += b * s; if (w === 'out') { pts.push(leave(x, 0, a, b, top)); end = 'back'; break; } pts.push([x, z]);
            if (r() < 0.55) { end = 'in'; break; }
            const c = (r() - 0.5) * 2.6; if (w === 'side') { a = nx * Math.cos(c); b = Math.sin(c); } else { a = Math.sin(c); b = Math.cos(c); }
          } else {
            let s = b < 0 ? (-deep - z) / b : b > 0 ? -z / b : 1e9, f = null; if (s < 0) s = 1e9;
            for (const c of S.fibres) { const u = x - c[0], v = z - c[1], B = u * a + v * b, C = u * u + v * v - c[2] * c[2]; if (C < 0) continue; const D = B * B - C; if (D <= 0 || B >= 0) continue; const e = -B - Math.sqrt(D); if (e > 1e-6 && e < s) { s = e; f = c; } }
            if (s > 1e8) break; x += a * s; z += b * s;
            if (!f) { const up = b > 0; pts.push(leave(x, z, a, b, up ? top : low)); end = up ? 'back' : 'thru'; break; }
            pts.push([x, z]); if (r() < 0.05) { end = 'in'; break; }
            if (r() < (sheet === 'card' ? 0.75 : 0.35)) { const nx = (x - f[0]) / f[2], nz = (z - f[1]) / f[2], s1 = 2 * r() - 1, c1 = Math.sqrt(1 - s1 * s1); a = nx * c1 - nz * s1; b = nz * c1 + nx * s1; x += nx * 1e-3; z += nz * 1e-3; }
            else { const B = (x - f[0]) * a + (z - f[1]) * b; x -= 2 * B * a; z -= 2 * B * b; pts.push([x, z]); const c = (r() - 0.5) * 1.2, a1 = a * Math.cos(c) - b * Math.sin(c); b = a * Math.sin(c) + b * Math.cos(c); a = a1; x += (x - f[0]) / f[2] * 1e-3; z += (z - f[1]) / f[2] * 1e-3; }
          }
        }
        if (end && Math.abs(pts[pts.length - 1][0]) < 420) push(pts, end);
      }
    }
    return out;
  }

  /* ------------------------------------------------------------
     THE SEA — what clear water leaves of red (650 nm), green (550 nm) and blue (450 nm) light
     ------------------------------------------------------------ */
  const SEA = { a: [0.340, 0.0565, 0.00922], scat: [0.00093, 0.00191, 0.00433], haze: 0.02, up: 0.03, side: 0.25, lamp: 1.0, cardRef: 0.85 };
  /* side: light on an upright wall as a share of what comes straight down; lamp: light at 1 m, 1 = full sun at the surface; haze per metre (all three estimates) */
  const OBJ = { sponge: [0.55, 0.05, 0.05], fan: [0.65, 0.28, 0.06], weed: [0.08, 0.30, 0.08], rock: [0.50, 0.50, 0.45],
    cardRed: [0.60, 0.05, 0.05], cardOrange: [0.75, 0.35, 0.05], cardYellow: [0.80, 0.70, 0.08], cardGreen: [0.08, 0.45, 0.10], cardBlue: [0.05, 0.12, 0.50], cardWhite: [0.85, 0.85, 0.85], black: [0.03, 0.03, 0.03] };
  const waterLeft = d => SEA.a.map(a => Math.exp(-a * d)), halfDistance = SEA.a.map(a => Math.LN2 / a);
  /* light on an upright surface: from the sky through `depth` of water, and from a lamp `near` metres away */
  function seaLight(o) { const s = waterLeft(o.depth), l = o.lamp ? waterLeft(o.near) : null; return s.map((v, i) => SEA.side * (1 - SEA.up) * v + (l ? SEA.lamp * l[i] / Math.max(0.25, o.near * o.near) : 0)); }
  /* the water's own glow over `dist` metres: light turned toward the camera on the way (one bounce) */
  function veil(depth, dist) { const E = waterLeft(depth); return E.map((v, i) => { const k = SEA.a[i] + SEA.haze, w = (0.1875 * SEA.scat[i] + 0.01 * SEA.haze) / (SEA.a[i] + 0.1 * SEA.haze); return (1 - SEA.up) * v * w * (1 - Math.exp(-k * dist)); }); }
  /* linear light at the camera from a thing of colour `ref`, `dist` metres away (0: held up to the lens; with the lamp on, lamp and camera are together) */
  function seaLook(ref, o) { const d = o.dist != null ? o.dist : o.lamp ? o.near : 0, E = seaLight(o), w = SEA.a.map(a => Math.exp(-(a + (o.haze === false ? 0 : SEA.haze)) * d)), V = o.haze === false ? [0, 0, 0] : veil(o.depth, d); return E.map((e, i) => e * ref[i] * w[i] + V[i]); }
  /* one brightness setting for the whole picture, from a white card where the subject is: colours are never touched */
  const seaGain = o => 0.9 / maxC(seaLook(OBJ.cardWhite, o));
  const seaRGB = (ref, o, gain) => toRGB(seaLook(ref, o), gain || seaGain(o));
  const SEAQ = { red: 4.5, dull: 0.712 };
  /* what the sponge looks like: its red against the strongest of its other two colours, water's glow left out */
  function sponge(o) { const c = seaLook(OBJ.sponge, Object.assign({}, o, { haze: false })), q = c[0] / Math.max(c[1], c[2]), r = Math.max(waterLeft(o.depth)[0], o.lamp ? waterLeft(2 * o.near)[0] : 0); return { q, r, look: q >= SEAQ.red ? 'red' : q >= SEAQ.dull ? 'dull' : 'grey', byShare: r >= 0.4 ? 'red' : r >= 0.06 ? 'dull' : 'grey' }; }
  /* the chain on the tally, of 100 units of each colour: sent back by the surface, kept by the water, kept by the thing, kept by
     the water on the way to the camera, reached the camera (light spreading out is left out). Lamp on: the lamp's own light */
  function seaChain(ref, o) { const d = o.dist != null ? o.dist : o.lamp ? o.near : 0; return SEA.a.map((a, i) => { const s = o.lamp ? 0 : SEA.up, p = Math.exp(-a * (o.lamp ? o.near : o.depth)), back = Math.exp(-a * d), A = 1 - s, B = A * p, C = B * ref[i]; const t = tally([s, A - B, B - C, C * (1 - back), C * back], 10); return { surface: t[0], water: t[1], thing: t[2], waterBack: t[3], camera: t[4], arrive: 100 * B, left: 100 * p }; }); }

  /* ------------------------------------------------------------ COLOUR — three lamps on a table */
  const THINGS = { tomato: [0.60, 0.06, 0.05], lemon: [0.75, 0.65, 0.08], pepper: [0.10, 0.35, 0.08], mug: [0.06, 0.12, 0.45], plate: [0.85, 0.85, 0.85], cloth: [0.03, 0.03, 0.03] };
  const INKS = { paper: [0.85, 0.85, 0.85], left: [0.84, 0.07, 0.06], right: [0.07, 0.84, 0.10] };             // GO LEFT in red ink, GO RIGHT in green: idealised inks
  /* lamps [R, G, B] 0–1 → the patch the eye gets, against the plate under the same lamps */
  function patch(ref, lamps) {
    const c = mulC(lamps, ref), on = maxC(lamps), rel = on > 0.02 ? maxC(c) / (0.85 * on) : 0, m = maxC(c); let name = 'black';
    if (rel >= 0.15) { const h = c.map(v => v >= 0.5 * m), k = (h[0] ? 1 : 0) + (h[1] ? 2 : 0) + (h[2] ? 4 : 0); name = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white'][k]; }
    return { c, rgb: toRGB(c), rel, name, units: c.map(v => 100 * v), total: 100 * (c[0] + c[1] + c[2]) };
  }
  const lampRGB = l => toRGB(l), lampName = l => patch([1, 1, 1], l).name;
  /* the answer to "what colour will it look?": black, or the patch's own colour */
  const colourAnswer = (thing, l) => patch(THINGS[thing], l).name;
  /* do two things look the same under these lamps? their biggest difference, of the plate's brightness */
  const lookGap = (a, b, l) => { const x = mulC(l, a), y = mulC(l, b), m = 0.85 * maxC(l); return m > 0.017 ? Math.max(Math.abs(x[0] - y[0]), Math.abs(x[1] - y[1]), Math.abs(x[2] - y[2])) / m : 0; };
  /* the secret card: contrast 0–1 of each message on the paper; where both inks lie, their shares multiply */
  function secretCard(l) { const L = lookGap(INKS.left, INKS.paper, l), R = lookGap(INKS.right, INKS.paper, l), see = v => v >= 0.15; return { left: L, right: R, paper: mulC(l, INKS.paper), inkL: mulC(l, INKS.left), inkR: mulC(l, INKS.right), both: mulC(l, mulC(INKS.left, INKS.right).map(v => v / 0.85)), reads: see(L) && see(R) ? 'both' : see(L) ? 'left' : see(R) ? 'right' : 'none' }; }

  /* ------------------------------------------------------------
     THE POOL — x along the water, y up, surface y = 0, the fish at (0, −0.6); the eye is to its left, 1.0 m up
     ------------------------------------------------------------ */
  const POOL = { eye: 1.0, fish: 0.6, deep: 1.0, hit: 0.04, body: [0.15, 0.04] };
  /* the sight line: `angle` from straight down at the eye. The fish is seen straight above where it is, nearer the surface */
  function sight(liquid, angle) {
    const n = INDEX[liquid], t = Math.tan(angle * RAD), b = snell(angle, 1, n), tb = Math.tan(b * RAD), xs = -POOL.fish * tb;
    return { n, below: b, speed: LIGHT_KMS / n, enter: [xs, 0], eye: [xs - POOL.eye * t, POOL.eye], seen: [0, -(angle > 0.01 ? POOL.fish * tb / t : POOL.fish / n)], fish: [0, -POOL.fish] };
  }
  /* let go: tool 'spear' (straight on) or 'laser' (bends), aimed `lower` metres below the place where the fish is seen */
  function shoot(o) {
    const S = sight(o.liquid, o.angle), aim = [0, S.seen[1] - (o.lower || 0)], dx = -S.eye[0], dy = S.eye[1] - aim[1], ta = dx / dy, xs = S.eye[0] + ta * POOL.eye, laser = o.tool === 'laser', tb = laser ? Math.tan(snell(Math.atan(ta) / RAD, 1, S.n) * RAD) : ta;
    const vert = tb > 1e-4 ? xs / tb + POOL.fish : 0, beyond = tb > 1e-4 ? vert * tb : xs, cos = 1 / Math.sqrt(1 + tb * tb), sin = tb * cos, miss = Math.abs(beyond) * cos;
    const [a, b] = POOL.body, reach = Math.sqrt(a * a * cos * cos + b * b * sin * sin), hit = miss <= POOL.hit;            // reach: the side view's 30 × 8 cm fish across the shot
    const end = hit ? [tb > 1e-4 ? vert * cos * sin : xs, -POOL.fish + vert * sin * sin] : [xs + tb * POOL.deep, -POOL.deep];     // at the fish, or on the floor
    return { S, aim, enter: [xs, 0], end, above: vert, beyond, miss, hit, clipsBody: !hit && miss < reach, result: hit ? 'hit' : vert > 0 ? 'over' : 'under', slope: tb };
  }
  /* how much lower to aim a spear for a dead-centre hit */
  const aimLower = (liquid, angle) => POOL.fish + sight(liquid, angle).seen[1];

  /* ------------------------------------------------------------ THE PAINTING — model numbers, chosen like real pigments */
  const PAINT = { ground: 0.85, charcoal: 0.05, need: 0.03, lights: ['blue', 'red', 'infrared'],
    sky: { thru: { blue: 0.10, red: 0.05, infrared: 0.70 }, own: { blue: 0.45, red: 0.12, infrared: 0.10 } },
    roof: { thru: { blue: 0.02, red: 0.12, infrared: 0.75 }, own: { blue: 0.05, red: 0.50, infrared: 0.10 } },
    quay: { thru: { blue: 0, red: 0, infrared: 0.01 }, own: { blue: 0.03, red: 0.03, infrared: 0.03 } } };
  /* 100 units through `coats` of paint, to the drawing and back (`thru` counts a coat once each way; `own` = sent back by the paint itself) */
  function scan(spot, coats, light) {
    const p = PAINT[spot], t = p.thru[light], down = Math.pow(t, coats), own = p.own[light] * (1 - down * down) / (1 - t * t), g = own + down * down * PAINT.ground, c = own + down * down * PAINT.charcoal;
    const chain = R => { const v = tally([own, down * (1 - R), down * down * R, Math.max(0, 1 - own - down * (1 - R) - down * down * R)], 10); return { paintBack: v[0], keptBelow: v[1], returned: v[2], keptPaint: v[3] }; };
    return { reach: 100 * down, ground: 100 * g, charcoal: 100 * c, diff: 100 * (g - c), shows: g - c >= PAINT.need, strength: ease01(0.015, 0.20, g - c), onGround: chain(PAINT.ground), onCharcoal: chain(PAINT.charcoal) };
  }
  /* the light that shows the drawing best, or 'none' */
  function bestLight(spot, coats) { let best = 'none', d = PAINT.need * 100 - 1e-9; PAINT.lights.forEach(l => { const s = scan(spot, coats, l); if (s.diff >= d) { d = s.diff; best = l; } }); return best; }

  const MODEL0 = { tally, toRGB, INDEX, LIGHT_KMS, snell, criticalAngle, fresnel,
    BENCHL, SHEETS, shares, meter, meterMark, roomLight, spill, warm, warmStep, SKIN, skinParts, skinRays,
    SEA, SEAQ, OBJ, waterLeft, halfDistance, seaLight, veil, seaLook, seaGain, seaRGB, sponge, seaChain,
    THINGS, INKS, patch, lampRGB, lampName, colourAnswer, lookGap, secretCard,
    POOL, sight, shoot, aimLower, PAINT, scan, bestLight };

  /* ============================================================
     THE EXPERIMENTS: state and clock
     ============================================================ */
  const SETUPS = [
    { value: 'outcomes', label: 'Where does the light go?', teaches: ['D2.1'] },
    { value: 'model', label: 'Dive: who took the red?', teaches: ['D2.2'] },
    { value: 'colour', label: 'Change the light, change the colour', teaches: ['D2.3'] },
    { value: 'refraction', label: 'Aim at the fish', teaches: ['D2.4'] },
    { value: 'evidence', label: 'Look under the painting', teaches: ['D2.5'] }
  ];
  const BASE = { setup: 'outcomes', sheet: 'card', tilt: 30, depth: 25, lamp: 'off', near: 1, R: 0, G: 100, B: 0, touch: 'tomato', tool: 'spear', liquid: 'water', angle: 50, lower: 0, view: 'eyes', canvas: 'A', light: 'blue', coats: 1, claim: 'none', at: '' };
  const preset = o => Object.assign({}, BASE, o);
  const BG = '#0B0F16', kit = () => window.KITMS, G8 = () => window.A3_8D;
  const HOME = { outcomes: [-1.30, 0.42], model: [-1.50, 0.06], colour: [-1.52, 0.26], refraction: [-1.82, 0.14], evidence: [-1.50, 0.14] };
  const lampsOf = p => [p.R / 100, p.G / 100, p.B / 100], SPOTS = { sky: [0.60, 0.40], roof: [0.18, 0.51], quay: [0.30, 0.93] };

  function setup(S) {
    const p = S.p, moment = p.at === 'moment', fresh = !S.t || S.for !== p.setup || !!p.at; p.at = ''; S.for = p.setup; S.ta = 0; S.done = false; S.quiet = moment; S._btn = [];
    if (p.setup === 'outcomes') { S.on = 0; S.T = 20; S.marks = {}; S.own = false; S.phi = 20; }
    if (p.setup === 'model') { if (fresh || S.at == null) { S.at = 0; S.photos = []; } S.from = S.at; S.lit = fresh ? 0 : S.lit || 0; S.stay = 0; }
    if (p.setup === 'colour') { if (fresh || !S.L) S.L = [1, 1, 1]; S.L0 = S.L.slice(); }
    if (p.setup === 'refraction') { S.shot = 0; S.turn = p.view === 'side' ? 1 : 0; if (fresh) S.tries = []; S.sh = shoot({ tool: p.tool, liquid: p.liquid, angle: p.angle, lower: p.lower / 100 }); S.logged = false; }
    if (p.setup === 'evidence') { if (fresh) { S.seen = {}; S.wash = {}; S.hx = SPOTS.sky[0]; S.hy = 0.16; S.dwell = 0; S.wipe = true; } }
    if (moment) jump(S);
    const H = HOME[p.setup]; if (!S.cam || S.camFor !== p.setup) { S.cam = L.Camera({ theta: H[0], phi: H[1], dist: 2, target: [0, 0, 0.2], fov: 0.72 }); S.cam.minDist = 0.25; S.cam.maxDist = 9; S.camFor = p.setup; }
    if (!S.camIn) S.camIn = L.Camera({ theta: Math.PI, phi: 0.5, dist: 1, target: [0, 0, 0], fov: 0.72 });
  }
  /* a guided step speaks of a moment: put the lab at it, and hold it there */
  function jump(S) {
    const p = S.p, go = (n, h) => { for (let i = 0; i < n; i++) step(S, h); };
    if (p.setup === 'outcomes') go(240, 0.05); if (p.setup === 'model') { S.at = p.depth; [0, 5, 10, 15, 20].forEach(d => { if (d < p.depth) photo(S, d, false); }); photo(S, p.depth, false); S.stay = 2; S.done = true; }
    if (p.setup === 'refraction') { go(110, 0.05); S.turn = 1; } if (p.setup === 'evidence') { S.hx = 0.66; S.hy = 0.22; go(16, 0.05); }
  }
  const DIVE = 9, spotNow = S => { const u = S.hx, v = S.hy; if (v > 0.835 && u < 0.62) return 'quay'; const R = [[0, 0.13, 0.50, 0.10], [0.12, 0.12, 0.44, 0.12], [0.23, 0.10, 0.52, 0.08], [0.32, 0.13, 0.47, 0.11]]; if (R.some(h => u > h[0] && u < h[0] + h[1] && v > h[2] - 0.01 && v < h[2] + h[3] + 0.02)) return 'roof'; return v < 0.66 ? 'sky' : 'other'; };
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'outcomes') {
      S.on = clamp((S.ta - 0.8) / 1.2, 0, 1); S.T = warmStep(S.T, p.sheet, p.tilt, S.on > 0.5, dt * BENCHL.fast);
      if (!S.own) { const u = (S.ta - 2) / 9; if (u >= 0) S.phi = 20 + 320 * clamp(u, 0, 1); if (u >= 1) { S.own = true; S.phi = 2 * p.tilt >= 40 ? 2 * p.tilt : 150; } }
      if (S.on > 0.9) markHere(S); if (S.ta > 11) S.done = true;
    }
    if (p.setup === 'model') {
      const d = p.depth - S.at, v = clamp(Math.abs(d) * 0.9, 0.6, 6.5), s = Math.min(Math.abs(d), v * dt); S.at += Math.sign(d) * s; const want = p.lamp === 'on' && Math.abs(d) < 0.02 ? 1 : 0; S.lit += clamp(want - S.lit, -dt / 1.2, dt / 1.2);
      const k = Math.round(S.at / 5) * 5; if (Math.abs(S.at - k) < 0.35 && !S.photos.some(q => q.d === k && !q.lamp)) photo(S, k, false); if (Math.abs(d) < 0.02) { S.stay += dt; if (S.stay > 1.6) { if (!S.done) { photo(S, p.depth, p.lamp === 'on'); } S.done = true; } } else S.stay = 0;
    }
    if (p.setup === 'colour') { const u = ease((S.ta - 0.4) / 2.6), g = lampsOf(p); S.L = [0, 1, 2].map(i => S.L0[i] + (g[i] - S.L0[i]) * u); if (S.ta > 4.6) S.done = true; }
    if (p.setup === 'refraction') { if (S.ta > 1.4) S.shot = clamp((S.ta - 1.4) / 0.9, 0, 1); if (S.ta > 2.5) S.turn = Math.min(1, S.turn + dt / 1.5); if (S.shot >= 1 && !S.logged) { S.logged = true; S.tries = S.tries.filter(q => !(q.tool === p.tool && q.liquid === p.liquid && q.angle === p.angle && q.lower === p.lower)); S.tries.push({ tool: p.tool, liquid: p.liquid, angle: p.angle, lower: p.lower, above: S.sh.result === 'hit' ? 0 : S.sh.above, res: S.sh.result }); } if (S.ta > 5.2) S.done = true; }
    if (p.setup === 'evidence') { S.dwell += dt; if (S.dwell > 0.5) { const s = spotNow(S); if (s !== 'other') S.seen[[p.canvas, s, p.light, p.coats].join()] = 1; } S.done = evDone(S); }
  }
  const markHere = S => { const k = Math.round(S.phi / 5) * 5; S.marks[k] = meter(k, S.p.sheet, S.p.tilt); };
  const photo = (S, d, lamp) => { S.photos = S.photos.filter(q => !(q.d === d && q.lamp === lamp)); const o = { depth: d, lamp: lamp ? 1 : 0, near: S.p.near }; S.photos.push({ d, lamp, c: seaRGB(OBJ.sponge, o) }); S.photos.sort((a, b) => a.d - b.d || (a.lamp ? 1 : 0) - (b.lamp ? 1 : 0)); if (S.photos.length > 11) S.photos.shift(); };
  const evSpot = S => { const s = spotNow(S); return s === 'other' ? 'sky' : s; };
  const evDone = S => { const p = S.p, s = evSpot(S), k = l => S.seen[[p.canvas, s, l, p.coats].join()]; return !!(k('infrared') && (k('blue') || k('red'))); };

  /* ============================================================
     THE STAGES
     ============================================================ */
  function plate(g, text) { const K0 = kit(), ctx = g.ctx, nar = g.w < K0.NARROW, h = nar ? 20 : 24; ctx.save(); ctx.font = '600 ' + (nar ? 10.5 : 12) + 'px "IBM Plex Sans",sans-serif'; const w = ctx.measureText(text).width + 20, x = g.w - w - 10, y = K0.HDR + 8; K0.card(ctx, x, y, w, h, { fill: 'rgba(40,30,8,.86)', stroke: 'rgba(255,207,110,.55)' }); ctx.fillStyle = '#FFE2A3'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(text, x + 10, y + h / 2 + 0.5); ctx.restore(); return { x, y, w, h }; }
  function buttons(S, g, list) { const ctx = g.ctx, nar = g.w < 640, h = nar ? 30 : 32; ctx.save(); ctx.font = '700 ' + (nar ? 12 : 13) + 'px "IBM Plex Sans",sans-serif'; S._btn = []; let x = g.w - 10; const y = g.h - h - 10 - (nar ? 26 : 0); list.slice().reverse().forEach(b => { const w = ctx.measureText(b.text).width + 26; x -= w; ctx.globalAlpha = b.off ? 0.55 : 1; ctx.fillStyle = b.on ? '#FFD36B' : '#2F6FED'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = b.on ? '#1B1405' : '#FFFFFF'; ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillText(b.text, x + w / 2, y + h / 2 + 0.5); if (!b.off) S._btn.push({ x, y, w, h, go: b.go }); x -= 8; }); ctx.restore(); return { x: x + 8, y, w: g.w - x, h: h + 10 }; }
  const say = (g, S, list, o) => window.GL3.labels(g, S, list, o), css = c => 'rgb(' + c.join() + ')';
  const FN = (w, s) => w + ' ' + s + 'px "IBM Plex Sans",sans-serif';

  /* ---------- outcomes ---------- */
  const COLS = { back: '#FFC94A', thru: '#5CC8FF', kept: '#FF6B4A' }, ZC = 0.20, RR = BENCHL.ring, ringAt = (phi, r) => [-Math.cos(phi * RAD) * r, Math.sin(phi * RAD) * r];
  function skinBoard(x, W, H, S) {
    const p = S.p, top = SKIN.top, lo = p.sheet === 'velvet' ? 390 : p.sheet === 'glass' ? 240 : 190, sx = W / 560, y0 = H * 0.115, sy = (H * 0.885 - y0) / (top + lo), s = Math.min(sx, sy), X = u => W / 2 + u * s * (sx / s > 1.25 ? 1.25 : 1), Y = z => y0 + (top - z) * s, P = S._skin.parts; void sy;
    x.fillStyle = '#101722'; x.fillRect(0, 0, W, H); x.lineWidth = 1; const D = P.deep;
    if (p.sheet === 'mirror') { const g = x.createLinearGradient(0, Y(0), 0, Y(-60)); g.addColorStop(0, '#F4F7FA'); g.addColorStop(0.10, '#AAB4BF'); g.addColorStop(1, '#5B6672'); x.fillStyle = g; x.fillRect(0, Y(0), W, 22 * s); x.fillStyle = '#5E4A3A'; x.fillRect(0, Y(-22), W, H); }
    if (p.sheet === 'glass') { x.fillStyle = 'rgba(150,215,225,.30)'; x.fillRect(0, Y(0), W, D * s); x.strokeStyle = 'rgba(210,245,250,.9)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(W, Y(0)); x.moveTo(0, Y(-D)); x.lineTo(W, Y(-D)); x.stroke(); }
    if (P.piles.length) { x.fillStyle = '#2B2530'; x.fillRect(0, Y(-D), W, H); P.piles.forEach(q => { const g = x.createLinearGradient(X(q[0] - q[1] / 2), 0, X(q[0] + q[1] / 2), 0); g.addColorStop(0, '#241E29'); g.addColorStop(0.45, '#4A4050'); g.addColorStop(1, '#1D1822'); x.fillStyle = g; x.beginPath(); x.moveTo(X(q[0] - q[1] / 2 - q[2] * 0.2), Y(-D)); x.lineTo(X(q[0] - q[1] / 2), Y(-6)); x.quadraticCurveTo(X(q[0]), Y(4), X(q[0] + q[1] / 2), Y(-6)); x.lineTo(X(q[0] + q[1] / 2 - q[2] * 0.2), Y(-D)); x.fill(); }); }
    P.fibres.forEach(f => { const g = x.createRadialGradient(X(f[0]) - f[2] * s * 0.35, Y(f[1]) - f[2] * s * 0.35, 1, X(f[0]), Y(f[1]), f[2] * s); g.addColorStop(0, '#E9E4D6'); g.addColorStop(0.7, '#A9A28F'); g.addColorStop(1, '#6F695A'); x.fillStyle = g; x.beginPath(); x.arc(X(f[0]), Y(f[1]), f[2] * s, 0, TAU); x.fill(); });
    const n = S._skin.rays.length, show = clamp((S.ta - 1.6) / 6, 0, 1) * n; x.lineCap = x.lineJoin = 'round'; S._skin.rays.forEach((r, i) => { const k = (i * 23) % n, u = clamp(show - k * 0.94, 0, 1); if (u <= 0) return; let len = 0; for (let j = 1; j < r.pts.length; j++) len += Math.hypot(r.pts[j][0] - r.pts[j - 1][0], r.pts[j][1] - r.pts[j - 1][1]); let left = len * u; x.strokeStyle = '#FFF0B8'; x.lineWidth = 2.4; x.globalAlpha = 0.72; x.beginPath(); x.moveTo(X(r.pts[0][0]), Y(r.pts[0][1])); let turned = false; for (let j = 1; j < r.pts.length && left > 0; j++) { const a = r.pts[j - 1], b = r.pts[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), f = Math.min(1, left / (l || 1)); if (j === r.pts.length - 1 && r.end !== 'in' && !turned) { x.stroke(); x.beginPath(); x.moveTo(X(a[0]), Y(a[1])); x.strokeStyle = r.end === 'back' ? COLS.back : COLS.thru; turned = true; } x.lineTo(X(a[0] + (b[0] - a[0]) * f), Y(a[1] + (b[1] - a[1]) * f)); left -= l; } x.stroke(); if (u >= 1 && r.end === 'in') { const e = r.pts[r.pts.length - 1]; x.globalAlpha = 1; x.fillStyle = COLS.kept; x.beginPath(); x.arc(X(e[0]), Y(e[1]), 6.5, 0, TAU); x.fill(); } }); x.globalAlpha = 1;
    x.fillStyle = 'rgba(9,13,23,.88)'; x.fillRect(0, 0, W, H * 0.115); x.fillRect(0, H * 0.885, W, H * 0.115); x.fillStyle = '#FFFFFF'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = FN(700, H * 0.066); x.fillText('The skin of the ' + SHEETS[p.sheet].name + ', 200 times larger', W * 0.03, H * 0.06, W * 0.94); x.font = FN(600, H * 0.052); [['sent back', COLS.back], ['goes through', COLS.thru], ['kept in', COLS.kept]].forEach(([t, c], i) => { x.fillStyle = c; x.beginPath(); x.arc(W * (0.05 + 0.31 * i), H * 0.945, H * 0.018, 0, TAU); x.fill(); x.fillText(t, W * (0.08 + 0.31 * i), H * 0.947); });
  }
  function drawOutcomes(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), key = p.sheet + p.tilt; if (!S._skin || S._skin.key !== key) S._skin = { key, parts: skinParts(p.sheet), rays: skinRays(p.sheet, p.tilt, 60) };
    const q = shares(p.sheet, p.tilt), t3 = tally([q.back, q.thru, q.kept]), RL = roomLight(p.sheet, p.tilt);
    const sc = G.scene(S, 'beam' + p.sheet, K => {
      const lab = K.lab({ w: 2.2, d: 1.5, top: 'slate', at: [0.06, 0.16, 0], room: 1, turn: 0.9, tint: '#E9EEF6', cabinet: '#2A323B' }); const wc = lab.wall.material.color.clone();
      const lp = A.spot(K, { at: [-0.62, 0, ZC], r: 0.036, l: 0.16 }); K.cyl(0.008, ZC - 0.05, 'steel', { at: [-0.70, 0, 0] }); K.cyl(0.055, 0.012, 'castIron', { at: [-0.70, 0, 0] });
      const cl = A.sheetClamp(K, { zc: ZC }), sm = { mirror: ['chrome', { roughness: 0.015, color: '#FFFFFF' }], card: ['paper', { color: '#FFFFFF' }], velvet: ['matt', { color: '#0B090D', sheen: 0.3, sheenColor: new K.T.Color('#2A2430'), sheenRoughness: 0.4 }], glass: ['glass', { opacity: 0.10 }], tracing: ['paper', { color: '#F2F4F2', transparent: true, opacity: 0.80 }] }[p.sheet], sh = K.box([p.sheet === 'glass' ? 0.004 : 0.0025, 0.12, 0.12], sm[0], { in: cl.table, at: [0, 0, ZC], bevel: 0.0005, m: sm[1] }); void sh;
      const pool = [-1, 1].map(s => K.mesh(new K.T.CircleGeometry(0.030, 40), 'glow', { in: cl.table, at: [s * 0.0034, 0, ZC], rot: [0, s * Math.PI / 2, 0], m: { color: '#FFFFFF', transparent: true, opacity: 0, side: K.T.DoubleSide, depthWrite: false }, cast: false, order: 7 }));
      // the brass ring with its degrees, the meter on its trolley, and the marks it leaves
      K.tube(Array.from({ length: 72 }, (_, i) => [Math.cos(i / 72 * TAU) * RR, Math.sin(i / 72 * TAU) * RR, 0.008]), 0.007, 'brass', { closed: true, steps: 220 }); for (let a = 0; a < 360; a += 10) { const c = ringAt(a, RR + 0.019); K.box([a % 30 ? 0.010 : 0.020, 0.0016, 0.001], 'glow', { at: [c[0], c[1], 0.001], rot: [0, 0, Math.PI - a * RAD], bevel: 0, m: { color: '#D9C48A' }, cast: false }); }
      const tr = K.group(); K.box([0.046, 0.034, 0.018], 'castIron', { in: tr, at: [0, 0, 0.016], bevel: 0.003 }); K.cyl(0.004, ZC - 0.03, 'chrome', { in: tr, at: [0, 0, 0.022] }); K.cyl(0.024, 0.030, 'plastic', { in: tr, at: [0.030, 0, ZC], dir: [-1, 0, 0], m: { color: '#1C2129' } }); const eye = K.sphere(0.019, 'glow', { in: tr, at: [0.001, 0, ZC], m: { color: '#2A3038' }, cast: false }); eye.scale.x = 0.3;
      const mk = K.swarm(73, new K.T.BoxGeometry(1, 1, 1), 'glow', { m: { color: '#FFFFFF' }, cast: false });
      const bi = K.beam('#FFF7DE', 0.030, { add: true }), bo = K.beam('#FFF7DE', 0.030, { add: true }), bt = K.beam('#FFF7DE', 0.030, { add: true }), sp1 = K.glow('#FFF7E0', 0.34, { at: [0, 0, 0], alpha: 0 }), sp2 = K.glow('#FFF7E0', 0.34, { at: [0, 0, 0], alpha: 0 }), hz = K.glow('#FFF4D8', 0.62, { at: [0, 0, ZC], alpha: 0 });
      // things on a shelf at the back: only light that reaches them can show them
      K.box([1.9, 0.03, 0.72], 'plastic', { at: [0.05, 0.86, 0.36], bevel: 0.004, m: { color: '#2A3038', roughness: 0.9 } }); K.box([0.74, 0.14, 0.014], 'wood', { at: [-0.44, 0.78, 0.40], bevel: 0.002 }); A.tomato(K, [0.6, 0.06, 0.05], { at: [-0.72, 0.77, 0.408] }); A.mug(K, [0.06, 0.12, 0.45], { at: [-0.58, 0.77, 0.408] }); A.lemon(K, [0.75, 0.65, 0.08], { at: [-0.45, 0.76, 0.408] }); [['#8C3B33', 0.13], ['#2F6B57', 0.16], ['#C9A54A', 0.12], ['#3C4F86', 0.15]].forEach(([c, h], i) => K.box([0.028, 0.10, h], 'plastic', { at: [-0.35 + i * 0.031, 0.78, 0.408 + h / 2], bevel: 0.002, m: { color: c, roughness: 0.7 } })); const pl = K.group({ at: [-0.16, 0.775, 0.408] }); K.cyl(0.034, 0.055, 'plastic', { in: pl, r2: 0.044, m: { color: '#C46A3E', roughness: 0.8 } }); A.seaweed(K, 9, 0.13, 'leaf', { in: pl, at: [0, 0, 0.05] });
      const bd = A.chart(K, 0.70, 0.56, { at: [0.30, 0.66, 0.13], legs: 0.13, px: 1024 });
      // a hundred beads for a hundred units of light, sorted as the light is
      const RX = 0.36, RY = -0.42; K.box([0.44, 0.17, 0.014], 'plastic', { at: [RX, RY, 0.007], bevel: 0.004, m: { color: '#2B3440' } }); const be = K.swarm(100, 0.0088, 'gloss', { seg: 16, m: { color: '#FFFFFF', emissive: '#FFFFFF', emissiveIntensity: 0.14 } }); K.keep(K.group({ at: [RX, RY, 0.02] }), 0.46, 0.18, 0.06);
      const m1 = K.meter('LIGHT METER', { at: [-0.50, -0.44, 0], rot: [0, 0, 0.10], w: 0.26, h: 0.15 }), m2 = K.meter('SHEET', { at: [-0.16, -0.49, 0], rot: [0, 0, 0.04], w: 0.26, h: 0.15 });
      return s => {
        const on = ease(s.on), T = s.p.tilt, sq = shares(s.p.sheet, T), rl = roomLight(s.p.sheet, T), lk = on * rl.look; lab.wall.material.color.copy(wc).multiplyScalar(0.03 + 0.62 * lk); K.sc.scene.environmentIntensity = 0.075 + 0.52 * lk; K.sc.sun.intensity = 0.16 + 1.5 * lk;
        lp.power(on); cl.turn(-T * RAD); const how = SHEETS[s.p.sheet].how; bi.set([-0.62, 0, ZC], [-0.004, 0, ZC]).power(0.34 * on); const d = ringAt(2 * T, 1), wall = T > 8 && T < 85 && d[1] > 0.12 ? 0.835 / d[1] : 9, L1 = Math.min(1.1, wall), e = [d[0] * L1, d[1] * L1, ZC], beam = how === 'beam', gl = Math.sqrt(sq.back);
        const lampBack = 2 * T < 12; bo.set([d[0] * 0.004, d[1] * 0.004, ZC], lampBack ? [-0.60, 0, ZC] : e).power(beam ? 0.34 * on * gl : 0); bo.visible = beam && sq.back > 0.004; bt.set([0.004, 0, ZC], [1.12, 0, ZC]).power(beam ? 0.34 * on * Math.sqrt(sq.thru) : 0); bt.visible = beam && sq.thru > 0.01;
        sp1.position.set(e[0], e[1] - 0.012, e[2]); sp1.material.opacity = beam && wall < 1.1 ? 0.85 * on * gl : 0; sp2.material.opacity = 0; hz.material.opacity = how === 'spread' ? 0.42 * on * Math.pow(Math.max(sq.back, sq.thru), 1.2) : 0;
        pool[0].material.opacity = on * (how === 'spread' ? Math.min(1, Math.pow(sq.back, 0.6) * 1.05) : 0.12); pool[1].material.opacity = on * (how === 'spread' ? Math.pow(sq.thru, 0.6) * 1.05 : 0);
        const c = ringAt(s.phi, RR); tr.position.set(c[0], c[1], 0); tr.rotation.z = Math.atan2(c[1], c[0]); const M = meter(s.phi, s.p.sheet, T), u = M.units * on; eye.material.color.setScalar(0.10 + 1.5 * meterMark(u)); m1.show(u >= 10 ? u.toFixed(0) : u >= 0.01 ? u.toFixed(2) : '0.00', '', '#FFE9A8', M.blocked > 0.5 ? 'in the lamp’s way' : 'of the lamp’s 100'); m2.show(s.T.toFixed(1), '°C', '#FFB27A', 'warming × 20');
        let k = 0; Object.keys(s.marks).forEach(a => { const m = s.marks[a], l = 0.20 * meterMark(m.units); if (l < 0.004) return; const z = ringAt(+a, RR + 0.035 + l / 2); qz.setFromAxisAngle(zz, Math.PI - a * RAD); mk.at(k, z[0], z[1], 0.004, [l, 0.017, 0.006], qz); mk.tint(k, m.part === 'thru' ? COLS.thru : COLS.back); k++; }); mk.done(k);
        const tl = tally([sq.back, sq.thru, sq.kept]), shown = Math.floor(100 * clamp((s.ta - 2) / 5, 0, 1)); let i = 0; [['back', 0], ['thru', 1], ['kept', 2]].forEach(([n, w]) => { for (let j = 0; j < tl[w]; j++, i++) { const col = Math.floor(i / 5), row = i % 5, gx = RX - 0.198 + col * 0.0195 + w * 0.012; be.at(i, gx, RY - 0.045 + row * 0.0215, 0.0225, i < shown ? 1 : 0.001); be.tint(i, COLS[n]); } }); be.done(100);
        const pr = Math.floor(clamp((s.ta - 1.6) / 6, 0, 1.02) * 90); bd.paper.paint(key + pr, (x, W, H) => skinBoard(x, W, H, s));
      };
    }, { focus: [0, 0.1, 0.1], radius: 1.0, env: 0.075, key: 0.16, rim: 0.05, light: [-0.5, -0.5, 1.1], frame: [[-0.80, -0.56, 0], [0.98, 0.70, 0.62]], frameN: [[-0.66, -0.56, 0], [0.70, 0.62, 0.60]], view: { theta: HOME.outcomes[0], phi: HOME.outcomes[1] } });
    G.draw(g, S, sc, { bg: BG }); const nar = g.w < K0.NARROW, pl = { x: 0, y: 0, w: 0, h: 0 }, c = ringAt(S.phi, RR), nm = SHEETS[p.sheet].name; G.handle(g, S, [c[0], c[1], 0.030], 'meter'); G.handle(g, S, [0.045 * Math.cos(-p.tilt * RAD - 1.2), 0.045 * Math.sin(-p.tilt * RAD - 1.2), 0.020], 'tilt', { r: 11 });
    const on = S.on > 0.9, tb = S.ta > 7; say(g, S, [{ at: [0, 0, ZC + 0.06], text: nm, side: 't' }, { at: [0.36, -0.42, 0.03], text: tb ? t3[0] + ' back · ' + t3[1] + ' through · ' + t3[2] + ' kept in' : '100 units of light', sub: nar ? null : tb ? 'of every 100 units of light' : 'one bead for each', side: 't', r: 18, colour: '#FFE2A3' }, nar ? null : { at: [c[0], c[1], ZC + 0.03], text: 'light meter', sub: 'drag it round the ring', side: 't' }, on && !nar ? { at: ringAt(0, RR + 0.03).concat(0.01), text: 'each fifth of a mark: 10 times more light', side: 'b' } : null], { avoid: [pl] });
    K0.header(g, !on ? 'The lamp is about to light a sheet of ' + nm : p.sheet === 'mirror' ? (2 * p.tilt < 12 ? 'The mirror sends the beam straight back into the lamp, and the room stays dark' : 'The mirror sends ' + t3[0] + ' of every 100 units one way: a bright spot, and a dark room') : p.sheet === 'card' ? (S.quiet ? 'The white card lights up the whole room' : 'The white card sends ' + t3[0] + ' of every 100 units back in every direction: the whole room lights up') : p.sheet === 'velvet' ? 'Black velvet keeps ' + t3[2] + ' of every 100 units, and warms: ' + S.T.toFixed(0) + ' °C now' : p.sheet === 'glass' ? 'The glass lets ' + t3[1] + ' of every 100 units through and sends ' + t3[0] + ' back' : 'The tracing paper lets ' + t3[1] + ' of every 100 units through, spread out, and sends ' + t3[0] + ' back',
      'a 10 W white beam · sheet turned ' + p.tilt + '° · 20 °C room' + (S.own ? '' : on ? ' · the meter is making one slow lap' : ''));
  }
  let zz = null, qz = null; const quat = () => { if (!zz && window.GL3) { const T = window.GL3.T; if (T) { zz = new T.Vector3(0, 0, 1); qz = new T.Quaternion(); } } };

  /* ---------- the dive ---------- */
  const WALLH = 6, CAMD = 2.2;
  function drawModel(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8();
    const sc = G.scene(S, 'reef', K => {
      const T = K.T, dome = K.fluid('#2A5A78', '#0A1C2C'), hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, ns = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); return (hs(i, j) * (1 - s) + hs(i + 1, j) * s) * (1 - t) + (hs(i, j + 1) * (1 - s) + hs(i + 1, j + 1) * s) * t; };
      const paint = [], tint = (mesh, ref, at) => { paint.push({ mesh, ref, at }); return mesh; }, per = z => ((z % WALLH) + WALLH) % WALLH, bump = (x, z) => { const u = per(z), w = Math.sin(u / WALLH * TAU), v = Math.cos(u / WALLH * TAU); return 0.34 * ns(x * 1.1 + 5, w * 2.2 + 7) + 0.34 * ns(x * 1.3 + 11, v * 2.4 + 3) + 0.15 * ns(x * 4.1, w * 7 + 20) + 0.12 * ns(x * 4.7 + 9, v * 7 + 31) + 0.05 * ns(x * 13, u * 13); };
      const NX = 90, NZ = 110, wg = new T.PlaneGeometry(6.4, WALLH * 1.5, NX, NZ), wp = wg.attributes.position, wc = new Float32Array(wp.count * 3), wref = []; wg.rotateX(Math.PI / 2); for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i); wref.push(0); void x; void z; } wg.setAttribute('color', new T.BufferAttribute(wc, 3)); const wall = K.mesh(wg, 'matt', { m: { vertexColors: true, color: '#FFFFFF', roughness: 1, side: T.DoubleSide }, cast: false }); wall.frustumCulled = false; let wOff = null;
      const mk = (c, r) => { const m = K.mat('matt', { color: '#FFFFFF', roughness: r == null ? 0.8 : r }); m._ref = c; return m; };
      // what grows on the wall repeats every 6 m, so the robot passes life all the way down
      const grow = [-1, 0, 1].map(k => { const g0 = K.group(), add = (o, ref, at) => { o.position.set(at[0], 0.74 - bump(at[0], at[1]) - (at[2] || 0.02), at[1]); (o.skin || [o]).forEach(m => tint(m, ref, { g: g0, x: at[0], z: at[1], y: o.position.y })); return o; };
        add(A.tubeSponge(K, 9, 0.50, mk(OBJ.sponge), { in: g0 }), OBJ.sponge, [0.42, -0.42, 0.10]).rotation.x = 0.35; add(A.tubeSponge(K, 5, 0.26, mk(OBJ.sponge), { in: g0 }), OBJ.sponge, [-1.35, 1.55]).rotation.x = 0.4; add(A.tubeSponge(K, 6, 0.30, mk(OBJ.sponge), { in: g0 }), OBJ.sponge, [1.25, -2.0]).rotation.x = 0.4;
        add(A.fanCoral(K, 0.62, mk(OBJ.fan), { in: g0 }), OBJ.fan, [0.98, -0.30]); add(A.fanCoral(K, 0.60, mk(OBJ.fan), { in: g0 }), OBJ.fan, [0.02, 0.10]); add(A.fanCoral(K, 0.70, mk(OBJ.fan), { in: g0 }), OBJ.fan, [-0.4, 2.2]); add(A.fanCoral(K, 0.55, mk(OBJ.fan), { in: g0 }), OBJ.fan, [0.6, -2.6]);
        add(A.seaweed(K, 9, 0.42, mk(OBJ.weed), { in: g0 }), OBJ.weed, [-0.55, -0.62]); add(A.seaweed(K, 8, 0.36, mk(OBJ.weed), { in: g0 }), OBJ.weed, [1.35, 0.28]); add(A.seaweed(K, 9, 0.44, mk(OBJ.weed), { in: g0 }), OBJ.weed, [0.2, 1.4]); add(A.seaweed(K, 9, 0.44, mk(OBJ.weed), { in: g0 }), OBJ.weed, [-1.1, -1.8]);
        [[0.80, -0.50, 0.12, 'cardYellow'], [0.12, -0.36, 0.10, 'cardOrange'], [0.70, 0.22, 0.09, 'cardYellow'], [-1.0, -0.35, 0.12, 'cardYellow'], [1.05, 1.0, 0.13, 'cardOrange'], [-0.1, -1.3, 0.11, 'cardYellow'], [0.9, 2.3, 0.12, 'cardBlue']].forEach(([x, z, r, c], i) => add(K.blob(r, (a, b, d) => 1 + 0.10 * Math.sin(11 * a + i) * Math.sin(13 * d) * Math.cos(9 * b), mk(OBJ[c]), { in: g0 }), OBJ[c], [x, z]));
        g0.userData.k = k; return g0; });
      // the robot, on the left, and the colour card its gripper holds out
      const rm = (c, r) => mk(c, r), rb = A.robot(K, rm, { at: [-0.62, -0.62, 0.10] }); rb.scale.setScalar(0.66); rb.rotation.z = 0.52; const cd = K.group({ at: [-0.10, -0.62, -0.36], rot: [0, 0, 0.10] }), sq = ['cardRed', 'cardOrange', 'cardYellow', 'cardGreen', 'cardBlue', 'cardWhite'].map((n, i) => { const m = new T.MeshBasicMaterial({ toneMapped: false }); K.plane(0.088, 0.088, m, { in: cd, at: [-0.092 + (i % 3) * 0.092, -0.004, 0.046 - Math.floor(i / 3) * 0.092], rot: [Math.PI / 2, 0, 0], cast: false }); return [m, OBJ[n]]; }), edge = new T.MeshBasicMaterial({ toneMapped: false }); K.box([0.292, 0.006, 0.200], edge, { in: cd, bevel: 0 }); const hold = K.rod([-0.52, -0.66, -0.12], [-0.22, -0.63, -0.33], 0.010, mk([0.42, 0.44, 0.46], 0.4)); const smp = A.tubeSponge(K, 4, 0.17, mk(OBJ.sponge), { at: [-0.30, -0.66, -0.36] }); K.cyl(0.055, 0.012, mk([0.42, 0.44, 0.46], 0.4), { at: [-0.30, -0.66, -0.372] }); smp.skin.forEach(m => tint(m, OBJ.sponge, { x: -0.3, z: -0.3, y: -0.6, rob: true })); tint(hold, [0.42, 0.44, 0.46], { x: -0.2, z: -0.1, y: -0.45, rob: true }); rb.skin.forEach(m => tint(m, m.material._ref, { x: -0.6, z: 0, y: -0.6, rob: true }));
      const cone = K.mesh(new T.ConeGeometry(1, 1, 40, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new T.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.1, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false }), { cast: false, order: 6 });
      const bub = K.swarm(26, 0.012, 'glass', { seg: 10, m: { opacity: 0.35, color: '#FFFFFF' } }), dust = K.swarm(160, 0.0045, 'glow', { seg: 5, m: { color: '#FFFFFF', transparent: true, opacity: 0.35 }, cast: false });
      // the depth gauge: the whole 40 m in one column, with what is left of each colour drawn as a width
      const GX = -1.42, GY = -0.55, GZ = 0.66, GH = 1.30, gz = d => GZ - d / 40 * GH; K.box([0.40, 0.012, GH + 0.10], 'plastic', { at: [GX, GY + 0.05, GZ - GH / 2], bevel: 0.004, m: { color: '#0D1520', roughness: 0.8 } }); [[0, '#FF3B30'], [1, '#34D058'], [2, '#3B8BFF']].forEach(([i, c]) => { const sh = new T.Shape(), w = d => 0.050 * waterLeft(d)[i]; for (let d = 0; d <= 40; d++) d ? sh.lineTo(w(d), gz(d)) : sh.moveTo(w(d), gz(d)); for (let d = 40; d >= 0; d--) sh.lineTo(-w(d), gz(d)); const m = K.mesh(new T.ShapeGeometry(sh), 'glow', { at: [GX - 0.115 + i * 0.115, GY + 0.040, 0], rot: [Math.PI / 2, 0, 0], m: { color: c, side: T.DoubleSide }, cast: false }); void m; });
      for (let d = 0; d <= 40; d += 10) { K.box([0.025, 0.002, 0.004], 'glow', { at: [GX + 0.188, GY + 0.040, gz(d)], bevel: 0, m: { color: '#DCE6F5' }, cast: false }); A.print(K, 0.13, 0.055, d + ' m', { at: [GX + 0.270, GY + 0.04, gz(d)], rot: [Math.PI / 2, 0, 0], px: 192, lit: true }); } const mark = K.box([0.40, 0.006, 0.010], 'glow', { at: [GX, GY + 0.034, 0], bevel: 0, m: { color: '#FFE169' }, cast: false }); K.keep(K.group({ at: [GX, GY, GZ - GH / 2] }), 0.44, 0.02, GH);
      let last = '';
      return s => {
        const q = s.p, D = s.at, lit = ease(s.lit), nr = q.near, off = per(D - q.depth), kk = [D.toFixed(2), lit.toFixed(2), nr].join(); grow.forEach(o => { o.position.z = off + o.userData.k * WALLH; });
        // the lamp: `near` metres from the sponge, drawn on its arm; the robot backs away as the student asks
        const back = (nr - 1) * 0.024; rb.position.set(-0.60 - back, -0.66 - back, 0.10 + 0.012 * Math.sin(s.ta * 0.9)); rb.reach(0.30); rb.lamp(lit); const hp = new T.Vector3(); rb.updateMatrixWorld(); rb.head.getWorldPosition(hp); const aim = new T.Vector3(0.42, 0.40, -0.18), dir = aim.clone().sub(hp), ln = dir.length(); cone.position.copy(hp); cone.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), dir.clone().normalize()); cone.scale.set(0.60, 0.60, ln * 1.05); cone.material.opacity = 0.085 * lit; cone.visible = lit > 0.01;
        if (wOff !== off) { wOff = off; for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i); wp.setY(i, 0.74 - bump(x, z - off)); } wp.needsUpdate = true; wg.computeVertexNormals(); last = ''; }
        if (last !== kk) {
          last = kk; const sub = { depth: D, lamp: lit > 0.02 ? 1 : 0, near: nr }, g0 = seaGain({ depth: D }), g1 = lit > 0.02 ? seaGain(sub) : g0, gain = Math.exp(Math.log(g0) * (1 - lit) + Math.log(g1) * lit);
          const look = (ref, r, near, cam, rob) => { const a = seaLook(ref, { depth: D, dist: cam }); let c = a; if (lit > 0 && !rob) { const b = seaLook(ref, { depth: D, lamp: 1, near, dist: cam }), k = lit * (1 - ease((r - 0.42) / 0.50)); c = a.map((v, i) => v + (b[i] - v) * k); } const m = Math.max(1, Math.max(c[0], c[1], c[2]) * gain); return c.map(v => Math.max(0, v * gain / m) * 1.15); };
          paint.forEach(o => { const x = o.at.x, z = o.at.z + (o.at.g ? o.at.g.position.z : 0), r = Math.hypot(x - 0.42, z + 0.18), c = look(o.ref, r, nr + r * 0.3, o.at.rob ? 0.5 : lit > 0 ? nr : CAMD, o.at.rob); o.mesh.material.color.setRGB(c[0], c[1], c[2]); });
          const grid = {}; for (let i = 0; i < wp.count; i++) { const x = wp.getX(i), z = wp.getZ(i), r = Math.hypot(x - 0.42, z + 0.18), kd = Math.round(r * 24), pat = ns(x * 5 + 40, per(z - off) * 5) , ty = pat > 0.66 ? 1 : pat < 0.26 ? 2 : 0, kc = kd + '|' + ty, c = grid[kc] || (grid[kc] = look(ty === 1 ? [0.55, 0.30, 0.34] : ty === 2 ? [0.30, 0.34, 0.20] : OBJ.rock, r, nr + r * 0.3, lit > 0 ? nr : CAMD + r * 0.4, false)); wc[3 * i] = c[0]; wc[3 * i + 1] = c[1]; wc[3 * i + 2] = c[2]; } wg.attributes.color.needsUpdate = true;
          sq.forEach(([m, ref]) => { const c = toRGB(seaLook(ref, sub.lamp ? { depth: D, lamp: 1, near: nr } : { depth: D }).map((v, i) => v * lit * (sub.lamp ? 1 : 0) + seaLook(ref, { depth: D })[i] * (1 - lit * (sub.lamp ? 1 : 0))), gain); m.color.setStyle(css(c)); }); edge.color.setStyle(css(toRGB(seaLook(OBJ.black, { depth: D }), gain)));
          const v = toRGB(veil(Math.max(0.5, D), 1e4), gain * 0.92), v2 = toRGB(veil(D + 6, 1e4), gain * 0.55); dome.material.uniforms.a.value.setStyle(css(v)); dome.material.uniforms.b.value.setStyle(css(v2)); dust.material.color.setStyle(css(toRGB(seaLook([0.6, 0.6, 0.6], { depth: D, dist: 1 }), gain)));
        }
        const down = D < q.depth - 0.03 ? 1 : D > q.depth + 0.03 ? -1 : 0; for (let i = 0; i < 26; i++) { const u = (s.ta * (0.35 + 0.1 * hs(i, 1)) + hs(i, 2)) % 1; bub.at(i, -0.9 + 0.1 * hs(i, 3) + 0.04 * Math.sin(s.ta * 3 + i), -0.72 + 0.12 * hs(i, 4), 0.1 + u * 1.3, 0.5 + hs(i, 5)); } bub.done(down ? 26 : 9); for (let i = 0; i < 160; i++) { const z = ((hs(i, 7) * 3 + off * 1.0 + s.ta * -0.015) % 3 + 3) % 3 - 1.5; dust.at(i, hs(i, 8) * 4 - 2, -1.2 + hs(i, 9) * 1.4, z, 0.6 + hs(i, 6)); } dust.done();
        mark.position.z = gz(D); s.gz = gz(D); s.gx = GX; s.gy = GY;
      };
    }, { focus: [0, 0, 0], radius: 2.0, env: 0.52, key: 1.7, rim: 0.2, keyColour: '#FFFFFF', light: [-0.35, -0.75, 1.0], frame: [[-1.52, -0.6, -0.66], [1.16, 0.3, 0.66]], frameN: [[-1.50, -0.6, -0.62], [0.72, 0.3, 0.74]], view: { theta: HOME.model[0], phi: HOME.model[1] } });
    G.draw(g, S, sc, { bg: '#06121C' }); const nar = g.w < K0.NARROW, L3 = waterLeft(S.at).map(v => 100 * v), f1 = v => v >= 9.95 ? v.toFixed(0) : v >= 0.1 ? v.toFixed(1) : '0.0', arrived = Math.abs(S.at - p.depth) < 0.02, sp = sponge({ depth: S.at, lamp: S.lit > 0.5 ? 1 : 0, near: p.near });
    const pl = plate(g, 'As bright as your eyes would make it'), bt = buttons(S, g, [{ text: p.lamp === 'on' ? 'Lamp off' : 'Lamp on', on: p.lamp === 'on', go: () => { p.lamp = p.lamp === 'on' ? 'off' : 'on'; setup(S); } }]), slot = K0.cardSlot(g, S, 'Photos', 268, { x: g.w - 278, y: K0.HDR + 40 }); let av = [pl, bt]; if (slot) { photos(g, S, slot); av.push({ x: slot.x, y: slot.y, w: slot.w, h: 66 }); }
    if (S.gz != null) G.handle(g, S, [S.gx, S.gy + 0.03, S.gz], 'depth');
    say(g, S, [{ at: [S.gx, S.gy + 0.03, S.gz || 0], text: S.at.toFixed(0) + ' m down', sub: nar ? null : 'red ' + f1(L3[0]) + ' · green ' + f1(L3[1]) + ' · blue ' + f1(L3[2]) + ' of 100 left', side: 'r', r: 20, colour: '#FFE169' }, arrived ? { at: [0.44, 0.26, 0.10], text: 'red sponge', side: 't' } : null, { at: [-0.30, -0.66, -0.24], text: nar ? 'sponge from the surface' : 'a red sponge', sub: nar ? null : 'brought from the surface', side: 'l', colour: '#FFB3AC' }, S.lit > 0.5 && !nar ? { at: [-0.02, -0.28, 0.12], text: 'lamp ' + p.near.toFixed(1) + ' m from the sponge', sub: p.near === 1 ? null : 'not drawn to scale', side: 't', colour: '#FFF3C4' } : null, nar ? null : { at: [-0.10, -0.62, -0.47], text: 'colour card', side: 'b' }], { avoid: av });
    const LK = { red: 'bright red', dull: 'a duller, darker red', grey: 'dark, almost black' };
    K0.header(g, S.at < 0.05 ? 'At the surface, in sunlight, the sponge is bright red' : !arrived ? (S.at < p.depth ? 'Going down: ' + S.at.toFixed(0) + ' m, and ' + f1(L3[0]) + ' of every 100 units of red light are left' : 'Coming up: ' + S.at.toFixed(0) + ' m') : S.lit > 0.5 ? (sp.look === 'red' ? 'With its own lamp ' + p.near.toFixed(1) + ' m away the sponge is bright red again' : 'The lamp is ' + p.near.toFixed(1) + ' m away: too much water, and the sponge looks ' + LK[sp.look]) : 'At ' + S.at.toFixed(0) + ' m the red sponge looks ' + LK[sp.look],
      'clear sea water halves red light every 2 m, green every 12 m, blue every 75 m · camera ' + (p.lamp === 'on' ? 'beside the lamp' : 'close to the sponge'));
  }
  function photos(g, S, b) { const K0 = kit(), ctx = g.ctx, P = S.photos.slice(-9), w = (b.w - 16) / Math.max(5, P.length), h = 62; K0.card(ctx, b.x, b.y, b.w, h, { fill: 'rgba(9,13,23,.86)' }); ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; P.forEach((q, i) => { const x = b.x + 8 + i * w; ctx.fillStyle = css(q.c); ctx.beginPath(); ctx.roundRect(x + 2, b.y + 8, w - 4, 30, 3); ctx.fill(); ctx.strokeStyle = q.lamp ? '#FFE169' : 'rgba(230,240,255,.55)'; ctx.lineWidth = q.lamp ? 2 : 1; ctx.stroke(); ctx.fillStyle = q.lamp ? '#FFE169' : '#C9D5EA'; ctx.font = FN(600, 10.5); ctx.fillText(q.d + ' m', x + w / 2, b.y + 49); }); if (!P.length) { ctx.fillStyle = '#C9D5EA'; ctx.font = FN(500, 11); ctx.fillText('photos of the sponge', b.x + b.w / 2, b.y + 30); } ctx.restore(); }

  /* ---------- three lamps ---------- */
  const TABLE = { cloth: [0.02, 0.00, 0.000], tomato: [0.00, -0.05, 0.010], plate: [-0.27, 0.06, 0], lemon: [-0.16, -0.10, 0], pepper: [0.17, -0.09, 0], mug: [0.29, -0.01, 0] }, TNAME = { tomato: 'tomato', lemon: 'lemon', pepper: 'green pepper', mug: 'blue mug', plate: 'white plate', cloth: 'black cloth' }, LX = [-0.24, 0, 0.24], LCOL = ['#FF2A20', '#2BE04A', '#2E6BFF'], LNAME = ['red', 'green', 'blue'];
  const lampWords = l => { const on = l.map(v => v > 0.02); const n = LNAME.filter((_, i) => on[i]); return !n.length ? 'no lamp at all' : n.length === 3 ? 'red, green and blue lamps' : n.length === 2 ? n[0] + ' and ' + n[1] + ' lamps' : 'a ' + n[0] + ' lamp'; };
  const SHOW = { black: 'almost black', red: 'red', green: 'green', blue: 'blue', yellow: 'yellow', magenta: 'pink', cyan: 'blue-green', white: 'white' };
  function secret(x, W, H, l) {
    const C = secretCard(l), draw = (ink, text, sub, y) => { x.fillStyle = css(toRGB(ink)); x.font = '900 ' + H * 0.36 + 'px "IBM Plex Sans Condensed","IBM Plex Sans",sans-serif'; x.fillText(text, W / 2, y, W * 0.90); }; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = css(toRGB(C.paper)); x.fillRect(0, 0, W, H);
    // each message in its own ink; where they cross, both inks take their share
    const o = document.createElement('canvas'); o.width = W; o.height = H; const y = o.getContext('2d'); draw(C.inkL, 'GO LEFT', '', H * 0.44); const base = x; y.textAlign = 'center'; y.textBaseline = 'middle'; y.font = '900 ' + H * 0.36 + 'px "IBM Plex Sans Condensed","IBM Plex Sans",sans-serif'; y.fillStyle = css(toRGB(C.inkR)); y.fillText('GO RIGHT', W / 2, H * 0.60, W * 0.90); base.drawImage(o, 0, 0);
    y.globalCompositeOperation = 'source-in'; y.fillStyle = css(toRGB(C.both)); y.font = '900 ' + H * 0.36 + 'px "IBM Plex Sans Condensed","IBM Plex Sans",sans-serif'; y.fillText('GO LEFT', W / 2, H * 0.44, W * 0.90); base.drawImage(o, 0, 0);
  }
  function checker(x, W, H, S) {
    const l = S.L, k = S.p.touch, ref = THINGS[k], P = patch(ref, l); x.fillStyle = '#0E141E'; x.fillRect(0, 0, W, H); x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF'; x.textAlign = 'left'; x.font = FN(700, H * 0.075); x.fillText('Light checker: ' + TNAME[k], W * 0.05, H * 0.075);
    const y0 = H * 0.80, top = H * 0.53; ['red', 'green', 'blue'].forEach((n, i) => { const x0 = W * (0.05 + 0.225 * i), w = W * 0.085, u = l[i], v = l[i] * ref[i]; x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 2; x.strokeRect(x0, y0 - top, w, top); x.strokeRect(x0 + w * 1.12, y0 - top, w, top); x.fillStyle = LCOL[i]; x.globalAlpha = 0.42; x.fillRect(x0, y0 - top * u, w, top * u); x.globalAlpha = 1; x.fillRect(x0 + w * 1.12, y0 - top * v, w, top * v); x.fillStyle = '#E7EDFB'; x.textAlign = 'center'; x.font = FN(700, H * 0.060); if (u > 0.005) x.fillText((100 * u).toFixed(0), x0 + w / 2, y0 - top * u - H * 0.036); x.fillText((100 * v).toFixed(0), x0 + w * 1.62, y0 - top * v - H * 0.036); x.font = FN(600, H * 0.055); x.fillStyle = '#B9C6E2'; x.fillText(n, x0 + w * 1.06, y0 + H * 0.045); });
    x.fillStyle = css(P.rgb); x.fillRect(W * 0.755, y0 - top, W * 0.20, top); x.strokeStyle = '#FFFFFF'; x.lineWidth = 3; x.strokeRect(W * 0.755, y0 - top, W * 0.20, top); x.fillStyle = '#B9C6E2'; x.textAlign = 'center'; x.font = FN(600, H * 0.055); x.fillText('your eye gets', W * 0.855, y0 + H * 0.045); x.textAlign = 'left'; x.fillText('pale: the lamp sends   ·   bright: the skin sends back', W * 0.05, H * 0.935, W * 0.9);
  }
  function drawColour(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8();
    const sc = G.scene(S, 'lamps', K => {
      const T = K.T; K.box([1.5, 0.80, 0.03], 'wood', { at: [0, 0.10, -0.015], bevel: 0.004, m: { color: '#8D8D8D' }, cast: false }); K.box([1.44, 0.72, 0.5], 'plastic', { at: [0, 0.1, -0.29], m: { color: '#0A0B0D' }, cast: false });
      const cur = new T.PlaneGeometry(3.4, 1.7, 220, 1), cp = cur.attributes.position; for (let i = 0; i < cp.count; i++) cp.setZ(i, 0.022 * Math.sin(cp.getX(i) * 34) + 0.01 * Math.sin(cp.getX(i) * 13 + 1)); cur.computeVertexNormals(); K.mesh(cur, 'matt', { at: [0, 0.60, 0.40], rot: [Math.PI / 2, 0, 0], m: { color: A.lin(K, [0.045, 0.045, 0.045]), side: T.DoubleSide }, cast: false });
      const O = TABLE, th = THINGS; A.cloth(K, 0.36, 0.24, th.cloth, { at: O.cloth }); A.tomato(K, th.tomato, { at: O.tomato }); A.plate(K, th.plate, { at: O.plate }); A.lemon(K, th.lemon, { at: O.lemon }); A.pepper(K, th.pepper, { at: O.pepper }); const mg = A.mug(K, th.mug, { at: O.mug }); mg.rotation.z = -0.7;
      const es = A.easel(K, 0.42, 0.25, { at: [-0.23, 0.27, 0], z0: 0.10, tilt: 0.18, wood: '#7A7A7A' }), pap = K.screen(0.42, 0.25, { in: es.board, at: [0, -0.007, 0.13], rot: [Math.PI / 2, 0, 0], px: 1024 }); K.box([0.43, 0.006, 0.26], 'plastic', { in: es.board, at: [0, 0, 0.13], bevel: 0, m: { color: '#141414' } }); K.keep(K.group({ in: es.board, at: [0, 0, 0.13] }), 0.42, 0.02, 0.25);
      const ck = A.chart(K, 0.42, 0.28, { at: [0.05, 0.27, 0.10], legs: 0.10, px: 1024 });
      K.cyl(0.009, 1.12, 'castIron', { at: [-0.56, 0.16, 0.56], dir: [1, 0, 0] }); [-0.55, 0.55].forEach(x => K.cyl(0.009, 0.56, 'castIron', { at: [x, 0.16, 0] }));
      const lp = LX.map((x, i) => { const s = A.spot(K, { at: [x, 0.02, 0.475], r: 0.034, l: 0.12, colour: LCOL[i] }); s.rotation.set(0, 0, -Math.PI / 2); s.body.rotation.y = 0.75; const l = new T.SpotLight('#FFFFFF', 0, 0, 0.62, 0.7, 0); l.color.setRGB(i === 0 ? 1 : 0, i === 1 ? 1 : 0, i === 2 ? 1 : 0); l.position.set(x * 0.55, -0.52, 1.10); l.target.position.set(0.02, 0.08, 0); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -0.0008; l.shadow.normalBias = 0.004; l.shadow.radius = 4; l.shadow.camera.near = 0.3; l.shadow.camera.far = 3; K.root.add(l, l.target); return [s, l]; });
      const fill = new T.HemisphereLight('#FFFFFF', '#FFFFFF', 0); K.root.add(fill); const rg = K.mesh(new T.TorusGeometry(1, 0.045, 10, 60), 'glow', { m: { color: '#FFFFFF', transparent: true, opacity: 0.85 }, cast: false });
      return s => { const l = s.L; lp.forEach(([a, b], i) => { a.power(l[i]); b.intensity = 3.1 * l[i]; }); fill.color.setRGB(l[0], l[1], l[2]); fill.groundColor.setRGB(l[0] * 0.5, l[1] * 0.5, l[2] * 0.5); fill.intensity = 1.0; const k = l.map(v => Math.round(v * 50)).join(); pap.paint(k, (x, W, H) => secret(x, W, H, l)); ck.paper.paint(k + s.p.touch, (x, W, H) => checker(x, W, H, s)); const o = TABLE[s.p.touch], r = { plate: 0.112, cloth: 0.09, tomato: 0.05, lemon: 0.05, pepper: 0.055, mug: 0.055 }[s.p.touch]; rg.position.set(o[0], o[1], o[2] + 0.004); rg.scale.set(r, r, r); };
    }, { focus: [0, 0.05, 0.1], radius: 0.9, env: 0.0, key: 0, rim: 0, frame: [[-0.50, -0.18, 0], [0.50, 0.24, 0.56]], frameN: [[-0.44, -0.18, 0], [0.46, 0.24, 0.58]], view: { theta: HOME.colour[0], phi: HOME.colour[1] } });
    G.draw(g, S, sc, { bg: '#050608' }); const nar = g.w < K0.NARROW, l = S.L, P = patch(THINGS[p.touch], l), C = secretCard(l), white = Math.min(...l) > 0.97; [p.R, p.G, p.B].forEach((v, i) => G.handle(g, S, [LX[i], 0.02, 0.475], 'lamp' + i, { r: 13 })); Object.keys(TABLE).forEach(k => { const o = TABLE[k], z = { plate: 0.02, cloth: 0.012, tomato: 0.05, lemon: 0.045, pepper: 0.06, mug: 0.07 }[k], y = k === 'cloth' ? o[1] + 0.05 : o[1], x = k === 'cloth' ? o[0] + 0.09 : k === 'plate' ? o[0] - 0.06 : o[0]; G.handle(g, S, [x, y - 0.03, z], 'touch:' + k, { r: 8 }); });
    const bt = buttons(S, g, [{ text: 'White light', go: () => { p.R = p.G = p.B = 100; setup(S); } }]); say(g, S, LX.map((x, i) => ({ at: [x, 0.02, 0.475], text: nar ? (100 * l[i]).toFixed(0) + ' %' : LNAME[i] + ' lamp ' + (100 * l[i]).toFixed(0) + ' %', side: 't', r: 16, colour: ['#FF9C95', '#9CF0AC', '#A6C4FF'][i] })), { avoid: [bt] });
    const nm = TNAME[p.touch], all0 = Math.max(...l) < 0.03; K0.header(g, all0 ? 'No light in, no light out: nothing on the table has a colour' : white && S.ta < 0.6 ? 'White light: red, green and blue lamps together, every colour true' : S.ta < 3 && S.ta > 0.6 ? 'The lamps are changing' : 'Under ' + lampWords(l) + ' the ' + nm + ' looks ' + SHOW[P.name],
      all0 ? 'waiting longer does not help: this room is truly dark' : 'the card reads: ' + ({ both: 'both messages at once', left: 'GO LEFT', right: 'GO RIGHT', none: 'nothing' })[C.reads] + ' · the ' + nm + ' sends back ' + P.units.map(v => v.toFixed(0)).join(' + ') + ' units of red + green + blue');
  }

  /* ---------- the pool ---------- */
  function crestBoard(x, W, H, S) {
    const p = S.p, n = INDEX[p.liquid], a = p.angle, b = snell(a, 1, n), sy = H * 0.50, t = S.ta; x.fillStyle = '#101722'; x.fillRect(0, 0, W, H); x.fillStyle = p.liquid === 'empty' ? '#141E2B' : p.liquid === 'syrup' ? '#5B4420' : '#134B66'; x.fillRect(0, sy, W, H);
    const lam = H * 0.085, half = H * 0.24, x0 = W * 0.50, ph = (t * 0.55) % 1, da = [Math.sin(a * RAD), Math.cos(a * RAD)], db = [Math.sin(b * RAD), Math.cos(b * RAD)]; x.lineCap = 'round'; x.lineWidth = 5; x.strokeStyle = '#7DF29A';
    // every crest is where the light is after the same time: whichever part has entered the water first has fallen behind
    for (let k = -16; k < 26; k++) { x.beginPath(); let on = false; for (let i = -24; i <= 24; i++) { const s = i / 24 * half, d = (k + ph) * lam, ex = x0 + s / Math.max(0.05, da[1]), lag = (ex - x0) * da[0], air = d - 0, tIn = lag; const px = -da[1], py = da[0]; let X, Y; const q = air - tIn; if (q < 0) { X = ex + da[0] * q; Y = sy + da[1] * q; } else { X = ex + db[0] * q / n; Y = sy + db[1] * q / n; } void px; void py; if (Y < 0 || Y > H) { on = false; continue; } on ? x.lineTo(X, Y) : x.moveTo(X, Y); on = true; } x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, sy); x.lineTo(W, sy); x.stroke(); x.setLineDash([10, 10]); x.beginPath(); x.moveTo(x0, H * 0.14); x.lineTo(x0, H * 0.86); x.stroke(); x.setLineDash([]);
    x.fillStyle = 'rgba(9,13,23,.88)'; x.fillRect(0, 0, W, H * 0.12); x.fillRect(0, H * 0.88, W, H * 0.12); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#FFFFFF'; x.font = FN(700, H * 0.060); x.fillText('A light beam’s crests at the surface', W * 0.03, H * 0.06, W * 0.94); x.font = FN(500, H * 0.044); x.fillStyle = '#C9D5EA'; x.fillText('drawn 100,000 times larger and a million billion times slower', W * 0.03, H * 0.945, W * 0.94);
    x.font = FN(600, H * 0.050); x.fillStyle = '#EAF2FF'; x.fillText('air: ' + (300000).toLocaleString('en-US') + ' km/s', W * 0.03, sy - H * 0.055); x.fillText((p.liquid === 'empty' ? 'still air: 300,000' : p.liquid + ': ' + (Math.round(300000 / n / 1000) * 1000).toLocaleString('en-US')) + ' km/s', W * 0.03, sy + H * 0.060);
  }
  function drawRefraction(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), Q = sight(p.liquid, p.angle), H = S.sh;
    const sc = G.scene(S, 'pool' + p.liquid, K => {
      K.lab({ w: 5.4, d: 3.4, top: 'tiles', at: [-0.7, 0.1, -1.05], room: 0.55, turn: 0.4, tint: '#DCE9F5' }).wall.scale.setScalar(1.7);
      const wet = p.liquid !== 'empty', ch = A.channel(K, { a: -2.35, b: 0.75, d: 1, w: 0.9, q: 1, posts: 3, n: 60, at: [0, 0, -1] }); ch.wave(() => 0); ch.front.material.opacity = p.liquid === 'syrup' ? 0.42 : 0.30; const wm = ch.children.find(c => c.isMesh && c.geometry.attributes.normal && c.material.clearcoat === 1); if (wm) { wm.material.opacity = 0.38; wm.material.depthWrite = false; if (p.liquid === 'syrup') wm.material.color.set('#C98A2E'); wm.visible = wet; } ch.front.visible = wet; if (p.liquid === 'syrup') { const c = ch.front.geometry.attributes.color, cc = [new K.T.Color('#5A3A10'), new K.T.Color('#9A6A20'), new K.T.Color('#E0B05A')]; for (let i = 0; i < c.count; i++) { const q = cc[i % 3]; c.setXYZ(i, q.r, q.g, q.b); } c.needsUpdate = true; }
      const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, st = K.group(); for (let i = 0; i < 46; i++) { const r = 0.025 + 0.045 * hs(i, 1), m = K.blob(r, (x, y, z) => 1 + 0.12 * Math.sin(5 * x + i) * Math.cos(4 * y), 'stone', { in: st, at: [-2.2 + 2.85 * hs(i, 2), -0.36 + 0.72 * hs(i, 3), r * 0.35], m: { map: null, color: ['#8E8676', '#A79C86', '#6F6A60', '#B5AC9A'][i % 4] }, seg: 18 }); m.scale.z = 0.6; }
      const fish = A.woodFish(K, 0.30, 0.38, { at: [0, 0, -0.6] }), ghost = A.woodFish(K, 0.30, 0); fish.rotation.z = ghost.rotation.z = -Math.PI / 3; ghost.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.46; o.material.depthWrite = false; o.renderOrder = 5; o.castShadow = false; } });
      // the rail over the pool, the eye on it, and the mount that throws along the line of sight
      K.cyl(0.014, 3.1, 'steel', { at: [-2.35, 0.30, 1.02], dir: [1, 0, 0] }); [-2.35, 0.75].forEach(x => K.cyl(0.014, 2.0, 'steel', { at: [x, 0.30, -1] })); const ey = K.group(); K.rod([0, 0.045, 0], [0, 0.30, 0.02], 0.009, 'steel', { in: ey }); K.box([0.05, 0.05, 0.05], 'castIron', { in: ey, at: [0, 0.30, 0.02], bevel: 0.006 }); const bl = K.group({ in: ey }); K.sphere(0.045, 'gloss', { in: bl, m: { color: '#F7F5F0', roughness: 0.15 } }); K.lathe([[0, 0.0452], [0.012, 0.0438], [0.0195, 0.0408], [0.0205, 0.0398], [0.0180, 0.0400], [0, 0.0440]], 'gloss', { in: bl, m: { color: '#3C7FB8', side: K.T.DoubleSide } }); K.lathe([[0, 0.0460], [0.0085, 0.0452], [0.0095, 0.0444], [0, 0.0445]], 'gloss', { in: bl, m: { color: '#08090C' } });
      const sp = A.spear(K, 1.7), la = A.laserPen(K), ray = K.beam('#FFD86B', 0.0065), ray2 = K.beam('#FFD86B', 0.0065), g1 = K.beam('#35FF6A', 0.0065, { add: true }), g2 = K.beam('#35FF6A', 0.0065, { add: true }), sp0 = K.glow('#4CFF7E', 0.16, { alpha: 0 }), dash = K.swarm(26, 0.0075, 'glow', { seg: 8, m: { color: '#FFD86B' }, cast: false }), nrm = K.swarm(22, 0.0055, 'glow', { seg: 8, m: { color: '#FFFFFF' }, cast: false });
      const rl = K.group({ at: [0.26, 0.0, -0.6] }); K.box([0.05, 0.004, 0.72], 'plastic', { in: rl, at: [0, 0, 0.26], bevel: 0, m: { color: '#FBF8EF' } }); for (let c = -10; c <= 60; c += 5) { K.box([c % 10 ? 0.016 : 0.026, 0.005, 0.0032], 'plastic', { in: rl, at: [-0.012 + (c % 10 ? -0.005 : 0), -0.001, c / 100], bevel: 0, m: { color: '#1B2028' } }); if (c % 10 === 0) A.print(K, 0.036, 0.034, String(c), { in: rl, at: [0.044, -0.001, c / 100], rot: [Math.PI / 2, 0, 0], px: 96, k: 0.9 }); }
      const bd = A.chart(K, 0.96, 0.82, { at: [-0.16, 0.60, 0.24], legs: 0.24, px: 1024 }), v3 = (a, z) => [a[0], 0, z == null ? a[1] : z]; const D = new K.T.Vector3(), Z = new K.T.Vector3(0, 0, 1);
      return s => {
        const q = s.p, V = sight(q.liquid, q.angle), sh = s.sh, side = s.turn > 0.03, E = v3(V.eye), N = v3(V.enter), F = v3(V.fish), aim = v3(sh.aim), end = v3(sh.end), en = v3(sh.enter);
        ghost.position.set(0, 0, V.seen[1]); fish.visible = side; st.position.z = side ? -1 : -Math.min(1, Math.abs(V.seen[1]) / 0.6); ghost.visible = !side || q.liquid !== 'empty'; ghost.traverse(o => { if (o.material) o.material.opacity = side ? 0.42 : 1; }); ey.position.set(E[0], 0, E[2]); ey.visible = side; D.set(aim[0] - E[0], 0, aim[2] - E[2]).normalize(); bl.quaternion.setFromUnitVectors(Z, D);
        ray.set(N, E).power(1); ray2.set(F, N).power(1); ray.visible = ray2.visible = side; let k = 0; if (side && q.liquid !== 'empty') { const n = 14; for (let i = 1; i <= n; i++) dash.at(k++, N[0] + (0 - N[0]) * i / n, 0, V.seen[1] * i / n, 1); } dash.done(k); k = 0; if (side && q.angle > 2) for (let i = 0; i < 22; i++) nrm.at(k++, N[0], 0, 0.42 - i * 0.04, 1); nrm.done(k);
        const u = s.shot, las = q.tool === 'laser', e = ease(u); sp.visible = !las && side; la.visible = las && side; const L0 = Math.hypot(end[0] - E[0], end[2] - E[2]), a = 0.16 + (L0 - 0.16) * e; D.set(end[0] - E[0], 0, end[2] - E[2]).normalize(); if (!las) { sp.position.set(E[0] + D.x * a, -0.02, E[2] + D.z * a); D.negate(); sp.quaternion.setFromUnitVectors(Z, D); } else { D.set(en[0] - E[0], 0, en[2] - E[2]).normalize(); la.position.set(E[0] + D.x * 0.22, -0.02, E[2] + D.z * 0.22 + 0.0); D.negate(); la.quaternion.setFromUnitVectors(Z, D); }
        g1.visible = g2.visible = las && side && u > 0.05; if (g1.visible) { g1.set([E[0], -0.02, E[2]], [en[0], -0.02, en[2]]).power(1); g2.set([en[0], -0.02, en[2]], [end[0], -0.02, end[2]]).power(1); sp0.position.set(end[0], -0.03, end[2]); } sp0.material.opacity = las && side && u > 0.9 ? 0.9 : 0; rl.visible = side && u >= 1; bd.visible = side; if (side) bd.paper.paint(Math.floor(s.ta * 12) % 22 + '|' + q.angle + q.liquid, (x, W, Hh) => crestBoard(x, W, Hh, s));
      };
    }, { focus: [-0.7, 0, -0.1], radius: 2.2, light: [-0.4, -0.6, 1.2], frame: [[-1.98, -0.3, -0.92], [0.80, 0.3, 1.06]], frameN: [[-1.95, -0.3, -0.95], [0.72, 0.3, 1.05]], view: { theta: HOME.refraction[0], phi: HOME.refraction[1] } });
    // from the student's own eye to the side of the pool, in one move
    const c = S.cam, ci = S.camIn, side = S.turn >= 0.999; let cam = null; if (!side) { c.setViewport(g.w, g.h); if (!c._pool || c._poolW !== g.w) { c._poolW = g.w; c._pool = 1; } const u = ease(S.turn), dx = -Q.eye[0], dz = Q.seen[1] - Q.eye[1], d0 = Math.hypot(dx, dz), e0 = { th: Math.PI, ph: Math.atan2(-dz, dx), d: d0, t: [0, 0, Q.seen[1] + 0.03], f: 0.62 }, e1 = { th: Math.PI * 2 + c.theta, ph: c.phi, d: c.dist, t: c.target, f: c.fov }, mix = (a, b) => a + (b - a) * u; if (S.turn > 0) { e1.th = 2 * Math.PI + c.theta; } ci.theta = mix(e0.th, e1.th > Math.PI * 1.9 ? e1.th - TAU : e1.th); ci.phi = Math.min(1.5, mix(e0.ph, e1.ph)); ci.dist = mix(e0.d, e1.d); ci.target = [0, 1, 2].map(i => mix(e0.t[i], e1.t[i])); ci.fov = mix(e0.f, e1.f); cam = ci; }
    if (cam && !c._fit) { c.setViewport(g.w, g.h); c.update(); }
    G.draw(g, S, sc, { bg: BG, cam }); const nar = g.w < K0.NARROW, eyes = S.turn < 0.03, res = H.result, cm = Math.abs(H.above * 100).toFixed(0), bt = buttons(S, g, [{ text: 'Try again', go: () => setup(S) }, { text: p.view === 'side' ? 'From your eye' : 'Stay beside the pool', on: p.view === 'side', go: () => { p.view = p.view === 'side' ? 'eyes' : 'side'; setup(S); } }]), toolN = p.tool === 'laser' ? 'laser' : 'spear';
    if (eyes) { G.handle(g, S, [0, 0, H.aim[1]], 'aim', { cam }); say(g, S, [{ at: [0, 0, H.aim[1]], text: p.lower ? 'aim: ' + p.lower + ' cm lower' : 'your aim', sub: nar ? null : 'drag the ring to aim lower', side: 'r', r: 16, colour: '#FFE2A3' }], { avoid: [bt], cam }); }
    else if (side) { G.handle(g, S, [Q.eye[0], 0, Q.eye[1]], 'eye'); say(g, S, [{ at: [Q.eye[0], 0, Q.eye[1]], text: 'your eye', sub: nar ? null : p.angle + '° from straight down', side: 't', r: 15 }, p.liquid !== 'empty' && Math.abs(Q.seen[1] + 0.6) > 0.03 ? { at: [0, -0.10, Q.seen[1] + 0.01], text: 'where you see it', side: 'r', colour: '#FFD86B', r: 12 } : null, { at: [0, -0.12, -0.61], text: 'the fish', side: 'b', colour: '#FFB27A' }, nar ? null : { at: [Q.enter[0], 0, 0], text: 'the light bends here', side: 'l', colour: '#FFD86B' }], { avoid: [bt] }); }
    K0.header(g, S.shot <= 0 && eyes ? 'You look down at the fish and take aim with the ' + toolN : S.shot < 1 || S.turn < 0.4 ? 'The ' + toolN + ' is on its way' : res === 'hit' ? 'The ' + toolN + ' hits the fish' : 'The ' + toolN + ' passes ' + cm + ' cm ' + (res === 'over' ? 'above' : 'below') + ' the fish',
      (p.liquid === 'empty' ? 'the pool is empty' : p.liquid + ' 1 m deep, the fish 60 cm down') + ' · looking ' + p.angle + '° from straight down' + (p.lower ? ' · aimed ' + p.lower + ' cm lower than you see it' : ''));
  }

  /* ---------- the painting ---------- */
  const PW = 0.90, PH = 0.60, WIN = 0.17, PX = 900, PY = 600, LIGHTN = { blue: 'blue light', red: 'red light', infrared: 'infrared' };
  function drawEvidence(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = G8(), s0 = evSpot(S), Q = scan(s0, p.coats, p.light), C0 = [-0.36, 0, 0.44];
    const sc = G.scene(S, 'studio' + p.canvas, K => {
      K.lab({ w: 2.3, d: 1.1, top: 'wood', at: [0.04, 0.1, 0], room: 0.36, turn: 1.9, tint: '#F3E6D2', cabinet: '#3A3129' }).wall.scale.setScalar(1.1);
      const mkc = f => { const c = document.createElement('canvas'); c.width = PX; c.height = PY; f(c.getContext('2d')); return c; }, H = A.harbour, art = mkc(x => H.paint(x, PX, PY)), kd = mkc(x => H.kind(x, PX, PY)).getContext('2d').getImageData(0, 0, PX, PY).data, dw = mkc(x => { if (p.canvas === 'A') H.ship(x, PX, PY); else H.traced(x, PX, PY); }).getContext('2d').getImageData(0, 0, PX, PY).data, ad = art.getContext('2d').getImageData(0, 0, PX, PY).data;
      A.easel(K, 0.90, 0.60, { at: [C0[0], 0.05, 0], z0: 0.12, tilt: 0 }); K.box([PW, 0.02, PH], 'wood', { at: [C0[0], 0.012, C0[2]], bevel: 0 }); const pic = K.screen(PW, PH, { at: [C0[0], -0.001, C0[2]], rot: [Math.PI / 2, 0, 0], px: 1350, lit: false, rough: 0.55 }); pic.paint('art', (x, W, Hh) => x.drawImage(art, 0, 0, W, Hh)); A.frame(K, PW, PH, { at: [C0[0], 0.006, C0[2]] }); K.keep(K.group({ at: [C0[0], 0, C0[2]] }), PW * 0.9, 0.02, PH * 0.9);
      const wash = document.createElement('canvas'); wash.width = PX; wash.height = PY; const wx = wash.getContext('2d'), ov = K.screen(PW, PH, { at: [C0[0], -0.003, C0[2]], rot: [Math.PI / 2, 0, 0], px: PX, clear: true });
      // the head: an open window with a ring of small lamps, on a gantry
      const y = -0.075, gx = K.group(), hd = K.group(); [C0[2] + PH / 2 + 0.09, C0[2] - PH / 2 - 0.09].forEach(z => K.cyl(0.007, PW + 0.24, 'chrome', { at: [C0[0] - PW / 2 - 0.12, y, z], dir: [1, 0, 0] })); [-1, 1].forEach(q => K.cyl(0.009, C0[2] + PH / 2 + 0.12, 'steel', { at: [C0[0] + q * (PW / 2 + 0.12), y, 0] })); [-1, 1].forEach(q => K.cyl(0.005, PH + 0.18, 'chrome', { in: gx, at: [q * 0.032, y, C0[2] - PH / 2 - 0.09] })); [C0[2] + PH / 2 + 0.09, C0[2] - PH / 2 - 0.09].forEach(z => K.box([0.09, 0.024, 0.022], 'castIron', { in: gx, at: [0, y, z], bevel: 0.003 }));
      const f = WIN / 2 + 0.008; [[0, f, WIN + 0.034, 0.018], [0, -f, WIN + 0.034, 0.018], [f, 0, 0.018, WIN], [-f, 0, 0.018, WIN]].forEach(([x, z, a, b]) => K.box([a, 0.022, b], 'plastic', { in: hd, at: [x, y, z], bevel: 0.003, m: { color: '#1B2029' } })); const leds = []; for (let i = 0; i < 28; i++) { const k = i % 7, e = Math.floor(i / 7), t = (k - 3) * WIN / 7; leds.push(K.sphere(0.0042, 'glow', { in: hd, at: [e < 2 ? t : (e === 2 ? f : -f), y + 0.013, e < 2 ? (e ? f : -f) : t], seg: 10, cast: false })); } const wash2 = K.glow('#FFFFFF', 0.42, { in: hd, at: [0, -0.012, 0], alpha: 0 });
      const mon = K.group({ at: [0.50, 0.12, 0.56] }); K.box([0.44, 0.03, 0.40], 'plastic', { in: mon, at: [0, 0.018, 0], bevel: 0.008, m: { color: '#15191F' } }); const ms = K.screen(0.40, 0.36, { in: mon, at: [0, 0.0015, 0], rot: [Math.PI / 2, 0, 0], px: 640 }); K.cyl(0.013, 0.36, 'steel', { at: [0.50, 0.15, 0] }); K.cyl(0.08, 0.012, 'castIron', { at: [0.50, 0.15, 0] }); K.keep(mon, 0.44, 0.03, 0.40);
      const cut = A.chart(K, 0.52, 0.30, { at: [0.24, -0.16, 0.030], legs: 0.03, px: 1040 });
      const cache = {}, image = (light, coats) => { const k = light + coats; if (cache[k]) return cache[k]; const T = {}; ['sky', 'roof', 'quay'].forEach(q => { const v = scan(q, coats, light); T[q] = [v.ground / 100, v.charcoal / 100]; }); const c = document.createElement('canvas'); c.width = PX; c.height = PY; const x = c.getContext('2d'), im = x.createImageData(PX, PY), d = im.data; for (let i = 0; i < PX * PY; i++) { const j = 4 * i, w = kd[j + 2] > 120 ? T.quay : kd[j + 1] > 120 ? T.roof : T.sky, a = dw[j + 3] / 255, lum = (ad[j] + ad[j + 1] + ad[j + 2]) / 765, v = (w[0] + (w[1] - w[0]) * a) * (light === 'infrared' ? 0.92 + 0.12 * lum : 0.72 + 0.40 * lum), u = Math.min(255, 255 * Math.pow(Math.max(0, v) / 0.62, 0.72)); d[j] = d[j + 1] = d[j + 2] = u; d[j + 3] = 255; } x.putImageData(im, 0, 0); return (cache[k] = c); };
      let lastW = '';
      return s => {
        const q = s.p, x = C0[0] + (s.hx - 0.5) * PW, z = C0[2] + (0.5 - s.hy) * PH; gx.position.x = x; hd.position.set(x, 0, z); const col = q.light === 'blue' ? '#4C8DFF' : q.light === 'red' ? '#FF4A3A' : '#5A2B33'; leds.forEach(l => l.material.color.set(col)); wash2.material.color.set(col); wash2.material.opacity = q.light === 'infrared' ? 0.03 : 0.16;
        const im = image(q.light, q.coats), wpx = WIN / PW * PX, X = s.hx * PX - wpx / 2, Y = s.hy * PY - wpx / 2, k = [q.light, q.coats, X.toFixed(0), Y.toFixed(0), s.cl].join(); if (k !== lastW) { lastW = k; if (s.wipe) { wx.clearRect(0, 0, PX, PY); s.wipe = false; } if (s.ta > 0.3) { wx.clearRect(X, Y, wpx, wpx); wx.globalAlpha = 0.42; wx.drawImage(im, X, Y, wpx, wpx, X, Y, wpx, wpx); wx.globalAlpha = 1; } ov.paint(k, c => { c.drawImage(wash, 0, 0); c.drawImage(im, X, Y, wpx, wpx, X, Y, wpx, wpx); }); ms.paint(k, (c, W, Hh) => { c.fillStyle = '#0A0C10'; c.fillRect(0, 0, W, Hh); c.drawImage(im, X, Y, wpx, wpx, 12, 12, W - 24, Hh - 74); c.fillStyle = '#DDE6F5'; c.font = FN(600, 28); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('light that came back · ' + LIGHTN[q.light], 16, Hh - 32, W - 32); }); }
        const sp = evSpot(s), kk = [sp, q.coats, q.light].join(); cut.paper.paint(kk, (c, W, Hh) => layers(c, W, Hh, sp, q.coats, q.light));
      };
    }, { focus: [0, 0, 0.35], radius: 1.1, env: 0.42, key: 1.9, light: [-0.55, -0.75, 1.0], frame: [[-0.92, -0.16, 0.02], [0.78, 0.12, 0.84]], frameN: [[-0.88, -0.16, 0.0], [0.30, 0.1, 0.88]], view: { theta: HOME.evidence[0], phi: HOME.evidence[1] } });
    G.draw(g, S, sc, { bg: BG }); const nar = g.w < K0.NARROW, x = C0[0] + (S.hx - 0.5) * PW, z = C0[2] + (0.5 - S.hy) * PH, bt = buttons(S, g, ['blue', 'red', 'infrared'].map(l => ({ text: l[0].toUpperCase() + l.slice(1), on: p.light === l, go: () => { p.light = l; S.dwell = 0; } }))); G.handle(g, S, [x + WIN / 2 + 0.008, -0.09, z - WIN / 2 - 0.008], 'head', { r: 13 });
    say(g, S, [{ at: [0.50, 0.12, 0.77], text: 'the monitor', sub: nar ? null : 'grey: light that came back · dark: light that did not', side: 't' }, nar ? null : { at: [x + WIN / 2, -0.075, z - WIN / 2], text: 'lamp and camera', sub: 'drag it over the painting', side: 'b', r: 12 }], { avoid: [bt] });
    const nm = { sky: 'blue sky', roof: 'red roof', quay: 'black quay' }[s0], over = p.canvas === 'A' ? S.hx > 0.36 && S.hx < 0.90 && S.hy > 0.03 && S.hy < 0.64 : true, ct = p.coats === 1 ? '1 coat' : p.coats + ' coats';
    K0.header(g, S.dwell < 0.5 && !S.done ? 'Slide the window over the painting and try each light' : Q.shows ? (over ? (p.canvas === 'A' ? 'Infrared goes through the paint: dark charcoal lines that are not in the picture' : 'Infrared shows charcoal lines that follow the finished picture') : 'Infrared comes back from the white ground: no lines here') : p.light === 'infrared' ? 'Even infrared does not get through and back here, so nothing below can be seen' : LIGHTN[p.light][0].toUpperCase() + LIGHTN[p.light].slice(1) + ' does not get through the ' + nm + ' and back',
      'canvas ' + p.canvas + ' · ' + nm + ', ' + ct + ' · of 100 units, ' + Q.ground.toFixed(0) + ' come back where the ground is white and ' + Q.charcoal.toFixed(0) + ' where there is charcoal');
  }
  /* a flake of paint, cut through: where 100 units of this light go */
  function layers(x, W, H, spot, coats, light) {
    const P = PAINT[spot], t = P.thru[light], Q = scan(spot, coats, light), col = { sky: '#7FA9C8', roof: '#B24A32', quay: '#17140F' }[spot], beam = { blue: '#4C8DFF', red: '#FF4A3A', infrared: '#E08A9A' }[light], y0 = H * 0.25, hC = Math.min(H * 0.15, H * 0.36 / coats), yG = y0 + hC * coats, hG = H * 0.15; x.fillStyle = '#F4EFE3'; x.fillRect(0, 0, W, H); x.fillStyle = '#1D222A'; x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = FN(700, H * 0.085); x.fillText('A flake of paint, cut through', W * 0.03, H * 0.075);
    const xL = W * 0.03, wL = W * 0.64; for (let i = 0; i < coats; i++) { x.fillStyle = col; x.fillRect(xL, y0 + i * hC, wL, hC - 2); } x.fillStyle = '#FFFFFF'; x.fillRect(xL, yG, wL, hG); x.strokeStyle = '#C9C0AC'; x.lineWidth = 2; x.strokeRect(xL, yG, wL, hG); x.fillStyle = '#C9A877'; x.fillRect(xL, yG + hG, wL, H * 0.10); const cx = xL + wL * 0.74; x.fillStyle = '#1A1A1C'; x.beginPath(); x.ellipse(cx, yG + 5, wL * 0.10, 8, 0, 0, TAU); x.fill();
    const path = (u, back) => { const W0 = H * 0.052; let v = 1; for (let i = 0; i < coats; i++) { const a = v, b = v * t; x.globalAlpha = 0.9; x.fillStyle = beam; x.beginPath(); x.moveTo(u - W0 * a, y0 + i * hC); x.lineTo(u + W0 * a, y0 + i * hC); x.lineTo(u + W0 * b, y0 + (i + 1) * hC); x.lineTo(u - W0 * b, y0 + (i + 1) * hC); x.fill(); v = b; } x.fillRect(u - W0, H * 0.135, 2 * W0, y0 - H * 0.135); let r = v * back; for (let i = coats - 1; i >= 0; i--) { const a = r, b = r * t, q = u + H * 0.16; x.beginPath(); x.moveTo(q - W0 * a, y0 + (i + 1) * hC); x.lineTo(q + W0 * a, y0 + (i + 1) * hC); x.lineTo(q + W0 * b, y0 + i * hC); x.lineTo(q - W0 * b, y0 + i * hC); x.fill(); r = b; } const q = u + H * 0.16; if (r > 0.004) { x.fillRect(q - W0 * r, H * 0.165, 2 * W0 * r, y0 - H * 0.165); x.beginPath(); x.moveTo(q - W0 * r - 7, H * 0.175); x.lineTo(q + W0 * r + 7, H * 0.175); x.lineTo(q, H * 0.125); x.fill(); } x.globalAlpha = 1; };
    path(xL + wL * 0.16, PAINT.ground); path(cx - H * 0.04, PAINT.charcoal); const ls = [[y0 + hC * coats / 2, (coats === 1 ? '1 coat' : coats + ' coats') + ' of paint'], [yG + hG / 2, 'white ground, charcoal'], [yG + hG + H * 0.05, 'canvas']]; x.fillStyle = '#1D222A'; x.font = FN(600, H * 0.068); ls.forEach(([y, s]) => x.fillText(s, W * 0.69, y, W * 0.29)); x.font = FN(700, H * 0.075); x.fillText(Q.reach.toFixed(Q.reach < 1 ? 1 : 0) + ' of 100 reach the drawing', xL, H * 0.90, W * 0.62); x.fillStyle = '#7A2A1C'; x.fillText(Q.shows ? 'the drawing shows' : 'the drawing stays hidden', W * 0.69, H * 0.90, W * 0.29);
  }

  /* when a guided step's answer is revealed, what the stage was keeping back may be shown */
  const unquiet = S => { const R = window.__R, now = !!(R && R.wtShown); if (S.quiet && now && S.wtWas === false) S.quiet = false; S.wtWas = now; };
  function drawStage(S, g) { unquiet(S); quat(); ({ outcomes: drawOutcomes, model: drawModel, colour: drawColour, refraction: drawRefraction, evidence: drawEvidence })[S.p.setup](S, g); }

  function onPlane(S, e, o, u, v) { let a = 0, b = 0; const at = (i, j) => window.GL3.at(S, [0, 1, 2].map(k => o[k] + u[k] * i + v[k] * j)); for (let n = 0; n < 6; n++) { const q = at(a, b), h = 1e-3, qa = at(a + h, b), qb = at(a, b + h); if (!q.ok || !qa.ok || !qb.ok) break; const m = [(qa.x - q.x) / h, (qb.x - q.x) / h, (qa.y - q.y) / h, (qb.y - q.y) / h], D = m[0] * m[3] - m[1] * m[2]; if (Math.abs(D) < 1e-6) break; const rx = e.x - q.x, ry = e.y - q.y; a += clamp((m[3] * rx - m[1] * ry) / D, -1, 1); b += clamp((m[0] * ry - m[2] * rx) / D, -1, 1); } return [a, b]; }
  const onLine = (S, e, a, b) => { const at = u => window.GL3.at(S, [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u)); let u = 0.5; for (let n = 0; n < 16; n++) { const q = at(u), r = at(u + 1e-3), dx = (r.x - q.x) * 1e3, dy = (r.y - q.y) * 1e3, d2 = dx * dx + dy * dy; if (!q.ok || !r.ok || d2 < 1e-6) break; u += clamp(((e.x - q.x) * dx + (e.y - q.y) * dy) / d2, -0.3, 0.3); } return u; };
  function onDrag(S, e) {
    const p = S.p, move = e.phase === 'move', steps = (key, d, size, lo, hi, step, redo) => { if (e.phase === 'start') S.acc = 0; if (!move) return; S.acc += d; const n = Math.trunc(S.acc / size); if (n) { S.acc -= n * size; const v = clamp(p[key] + n * step, lo, hi); if (v !== p[key]) { p[key] = v; if (redo) redo(); } } };
    if (e.id === 'meter' && move) { const q = onPlane(S, e, [0, 0, 0.03], [1, 0, 0], [0, 1, 0]); S.own = true; S.phi = ((Math.atan2(q[1], -q[0]) / RAD) + 360) % 360; if (S.on > 0.9) markHere(S); }
    if (e.id === 'tilt') steps('tilt', (e.dx || 0), 4, 0, 60, 1, () => { S.marks = {}; if (S.done) S.ta = Math.max(S.ta, 11.1); });
    if (e.id === 'depth' && move) { const u = clamp(onLine(S, e, [S.gx, S.gy, 0.74], [S.gx, S.gy, 0.74 - 1.52]), 0, 1), d = Math.round(u * 40); if (d !== p.depth) { p.depth = d; setup(S); } }
    if (/^lamp/.test(e.id)) { const k = ['R', 'G', 'B'][+e.id.slice(4)]; steps(k, -(e.dy || 0), 1.4, 0, 100, 1, () => { S.L0 = lampsOf(p); S.L = lampsOf(p); S.ta = Math.max(S.ta, 3.2); }); }
    if (/^touch:/.test(e.id) && e.phase === 'end') p.touch = e.id.slice(6);
    if (e.id === 'eye') steps('angle', -(e.dx || 0), 6, 0, 58, 1, () => { const t = S.turn; setup(S); S.turn = t; }); if (e.id === 'aim') steps('lower', e.dy || 0, 5, 0, 60, 1, () => { const t = S.turn; setup(S); S.turn = t; });
    if (e.id === 'head' && move) { const q = onPlane(S, e, [-0.36 + WIN / 2 + 0.008, -0.09, 0.44 - WIN / 2 - 0.008], [1, 0, 0], [0, 0, 1]), a = spotNow(S); S.hx = clamp(q[0] / PW + 0.5, 0.10, 0.90); S.hy = clamp(0.5 - q[1] / PH, 0.15, 0.85); if (spotNow(S) !== a) S.dwell = 0; }
  }

  /* ============================================================
     GRAPHS, READOUTS, WORDS
     ============================================================ */
  const bars = (P, g, rows, ymax, dec) => rows.forEach((r, i) => { if (r.v == null) { P.tag(i, ymax * 0.05, '?', '#B4C0DC', 'center'); return; } P.clip(() => P.bar(i, Math.max(r.v, ymax * 0.004), 0.32, 0, g.alpha(r.c, 0.92))); P.tag(i, r.v + ymax * 0.05, r.v.toFixed(dec || 0), '#E7EDFB', 'center'); });
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'outcomes') { const q = shares(p.sheet, p.tilt), t = tally([q.back, q.thru, q.kept]), ok = S.ta > 7, P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 112, pad: { t: 14 }, ylabel: 'of 100 units', xticks: [0, 1, 2], xfmt: v => ['sent back', 'goes through', 'kept in'][Math.round(v)] || '', yfmt: v => v.toFixed(0), yticks: [0, 25, 50, 75, 100] }).frame(); bars(P, g, [['back', 0], ['thru', 1], ['kept', 2]].map(([k, i]) => ({ v: ok ? t[i] : null, c: COLS[k] })), 112); return; }
    if (p.setup === 'model') { const Kk = K.plotKey(g, [{ c: '#FF5B50', label: 'red' }, { c: '#3FD866', label: 'green' }, { c: '#5C9DFF', label: 'blue' }]), P = g.Plot({ xmin: 0, xmax: 40, ymin: 0, ymax: 104, pad: { t: Kk.t }, xlabel: 'metres of clear sea water', ylabel: 'of 100 units, left', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), yticks: [0, 25, 50, 75, 100] }).frame(); const dm = Math.max(S.at, ...S.photos.map(q => q.lamp ? 0 : q.d), 0.01); P.clip(() => { [0, 1, 2].forEach(i => P.line(Array.from({ length: 60 }, (_, k) => { const d = dm * k / 59; return [d, 100 * waterLeft(d)[i]]; }), ['#FF5B50', '#3FD866', '#5C9DFF'][i], 2.6)); P.vline(S.at, '#FFE169', [4, 3]); }); Kk.draw(P); return; }
    if (p.setup === 'colour') { const r = THINGS[p.touch], P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 112, pad: { t: 14 }, ylabel: 'sent back, of 100', xticks: [0, 1, 2], xfmt: v => ['of red', 'of green', 'of blue'][Math.round(v)] || '', yfmt: v => v.toFixed(0), yticks: [0, 25, 50, 75, 100] }).frame(); bars(P, g, r.map((v, i) => ({ v: 100 * v, c: ['#FF5B50', '#3FD866', '#5C9DFF'][i] })), 112); return; }
    if (p.setup === 'refraction') { const Kk = K.plotKey(g, [{ c: '#FFB27A', label: 'spear' }, { c: '#7CF0A0', label: 'laser' }], 'a dot for every shot'), P = g.Plot({ xmin: 0, xmax: 60, ymin: -30, ymax: 45, pad: { t: Kk.t }, xlabel: 'looking down at, degrees from straight down', ylabel: 'passes above fish (cm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0), xticks: [0, 15, 30, 45, 60] }).frame(); P.clip(() => { P.area([[0, 4], [60, 4]], -4, g.alpha('#5BD68A', 0.22)); P.hline(0, '#8E9CC0', [4, 4]); S.tries.forEach(q => P.dot(q.angle, clamp(q.above * 100, -29, 44), 5, q.tool === 'laser' ? '#7CF0A0' : '#FFB27A')); }); P.tag(30, -8, 'a hit', '#9BE8B8', 'center'); Kk.draw(P); return; }
    const s = evSpot(S), seen = l => S.seen[[p.canvas, s, l, p.coats].join()], P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 78, pad: { t: 14 }, ylabel: 'comes back, of 100', xticks: [0, 1, 2], xfmt: v => ['blue', 'red', 'infrared'][Math.round(v)] || '', yfmt: v => v.toFixed(0) }).frame(); PAINT.lights.forEach((l, i) => { if (!seen(l)) { P.tag(i, 4, '?', '#B4C0DC', 'center'); return; } const Q = scan(s, p.coats, l); P.clip(() => { P.bar(i - 0.17, Math.max(0.4, Q.ground), 0.14, 0, '#EDE7D6'); P.bar(i + 0.17, Math.max(0.4, Q.charcoal), 0.14, 0, '#6E7889'); }); P.tag(i - 0.17, Q.ground + 4, Q.ground.toFixed(0), '#EDE7D6', 'center'); P.tag(i + 0.17, Q.charcoal + 4, Q.charcoal.toFixed(0), '#AEB9CC', 'center'); }); P.tag(1, 73, 'pale: over white ground · dark: over charcoal', '#C9D5EA', 'center');
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'outcomes') { const Kk = K.plotKey(g, [{ c: COLS.back, label: 'sent back' }, { c: COLS.thru, label: 'came through' }]), P = g.Plot({ xmin: 0, xmax: 360, ymin: -3, ymax: 2.2, pad: { t: Kk.t }, xlabel: 'place on the ring, degrees from the lamp', ylabel: 'light meter', xfmt: v => v.toFixed(0), yfmt: v => ({ '-3': '0.001', '-2': '0.01', '-1': '0.1', 0: '1', 1: '10', 2: '100' })[Math.round(v)] || '', xticks: [0, 90, 180, 270, 360], yticks: [-3, -2, -1, 0, 1, 2] }).frame(); P.clip(() => Object.keys(S.marks).forEach(k => { const m = S.marks[k]; if (m.units > 0.0012) P.dot(+k, Math.log10(m.units), 3.6, m.part === 'thru' ? COLS.thru : COLS.back); })); Kk.draw(P); return; }
    if (p.setup === 'model') {
      const o = { depth: S.at, lamp: S.lit > 0.5 ? 1 : 0, near: p.near }, c = seaChain(OBJ.sponge, o), P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 112, pad: { t: 14 }, ylabel: 'of 100 units', xticks: [0, 1, 2], xfmt: v => ['red', 'green', 'blue'][Math.round(v)] || '', yfmt: v => v.toFixed(0), yticks: [0, 25, 50, 75, 100] }).frame(); c.forEach((q, i) => { let y = 0; [['camera', '#FFFFFF'], ['waterBack', '#3C7FA8'], ['thing', '#C98A5A'], ['water', '#235C80'], ['surface', '#A9C4D6']].forEach(([k, col]) => { const v = q[k]; if (v > 0.3) P.clip(() => P.area([[i - 0.34, y + v], [i + 0.34, y + v]], y, g.alpha(col, 0.95))); y += v; }); P.tag(i, 105, q.camera.toFixed(q.camera < 1 ? 1 : 0) + (g.w < 420 ? '' : ' to camera'), '#FFFFFF', 'center'); }); P.tag(1, -0, '', '#fff', 'center'); return;
    }
    if (p.setup === 'colour') { const C = secretCard(S.L), P = g.Plot({ xmin: -0.6, xmax: 1.6, ymin: 0, ymax: 112, pad: { t: 14 }, ylabel: 'stands out from paper (%)', xticks: [0, 1], xfmt: v => ['GO LEFT (red ink)', 'GO RIGHT (green ink)'][Math.round(v)] || '', yfmt: v => v.toFixed(0), yticks: [0, 25, 50, 75, 100] }).frame(); bars(P, g, [{ v: 100 * C.left, c: '#FF7A70' }, { v: 100 * C.right, c: '#5CD97C' }], 112); return; }
    if (p.setup === 'refraction') { const sp = [['air', 300000, '#C9D5EA'], ['water', 225000, '#5CC8FF'], ['syrup', 204000, '#E0A94A']], P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 340, pad: { t: 14 }, ylabel: 'thousand km each second', xticks: [0, 1, 2], xfmt: v => sp[Math.round(v)] ? sp[Math.round(v)][0] : '', yfmt: v => v.toFixed(0) }).frame(); bars(P, g, sp.map(r => ({ v: r[1] / 1000, c: r[2] })), 340); return; }
    const s = evSpot(S), P = g.Plot({ xmin: 0.5, xmax: 5.5, ymin: 0, ymax: 44, pad: { t: 26 }, xlabel: 'coats of paint', ylabel: 'contrast, of 100', xfmt: v => v.toFixed(0), xticks: [1, 2, 3, 4, 5], yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.area([[0.5, 3], [5.5, 3]], 0, g.alpha('#FF6B4A', 0.22)); [1, 2, 3, 4, 5].forEach(c => { if (S.seen[[p.canvas, s, 'infrared', c].join()]) P.dot(c, scan(s, c, 'infrared').diff, 5.5, '#FFB3C0'); }); }); P.tag(3, 41, 'infrared, ' + ({ sky: 'blue sky', roof: 'red roof', quay: 'black quay' })[s] + ': below 3 the lines are lost', '#C9D5EA', 'center');
  }
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'outcomes') { const m = meter(S.phi, p.sheet, p.tilt), u = S.on > 0.9 ? m.units : 0; return [{ label: 'Meter stands at', value: S.phi.toFixed(0), unit: '°', hint: '0° is at the lamp' }, { label: 'Meter reads', value: u >= 10 ? u.toFixed(0) : u.toFixed(2), unit: 'of 100', flag: 'accent', hint: m.blocked > 0.5 ? 'it blocks the lamp here' : '' }, { label: 'Places measured', value: String(Object.keys(S.marks).length) }, { label: 'Sheet', value: S.T.toFixed(1), unit: '°C', hint: 'room 20 °C' }]; }
    if (p.setup === 'model') { const w = waterLeft(S.at); return [{ label: 'Depth', value: S.at.toFixed(0), unit: 'm' }].concat(['Red', 'Green', 'Blue'].map((n, i) => ({ label: n + ' left, of 100', value: (100 * w[i]).toFixed(w[i] < 0.0995 ? 1 : 0), flag: i ? undefined : 'accent' }))).concat([{ label: 'Lamp', value: p.lamp === 'on' ? p.near.toFixed(1) : 'off', unit: p.lamp === 'on' ? 'm' : '', hint: p.lamp === 'on' ? 'its light crosses ' + (2 * p.near).toFixed(1) + ' m of water' : '' }]); }
    if (p.setup === 'colour') { const P = patch(THINGS[p.touch], S.L), C = secretCard(S.L); return [{ label: 'Touching', value: TNAME[p.touch] }, { label: 'Units sent back', value: P.total.toFixed(0), hint: P.units.map((v, i) => LNAME[i] + ' ' + v.toFixed(0)).join(' · '), flag: 'accent' }, { label: 'It looks', value: SHOW[P.name] }, { label: 'The card reads', value: ({ both: 'both', left: 'GO LEFT', right: 'GO RIGHT', none: 'nothing' })[C.reads] }]; }
    if (p.setup === 'refraction') { const Q = sight(p.liquid, p.angle), d = S.shot >= 1; return [{ label: 'You look down at', value: p.angle.toFixed(0), unit: '°', hint: '0° is straight down' }, { label: 'Light’s path in the ' + (p.liquid === 'empty' ? 'pool' : p.liquid), value: d ? Q.below.toFixed(0) : '–', unit: '°' }, { label: 'Fish seems to be', value: d ? (-Q.seen[1] * 100).toFixed(0) : '–', unit: 'cm down', hint: d ? 'it is 60 cm down' : '' }, { label: 'Passed the fish by', value: d ? (S.sh.result === 'hit' ? 'hit' : Math.abs(S.sh.above * 100).toFixed(0)) : '–', unit: d && S.sh.result !== 'hit' ? 'cm' : '', hint: d && S.sh.result !== 'hit' ? (S.sh.above > 0 ? 'above it' : 'below it') : '', flag: 'accent' }]; }
    const s = evSpot(S), Q = scan(s, p.coats, p.light), n = c => PAINT.lights.filter(l => Object.keys(S.seen).some(k => k.split(',')[0] === c && k.split(',')[2] === l)).length; return [{ label: 'Paint here', value: { sky: 'blue sky', roof: 'red roof', quay: 'black quay' }[s] }, { label: 'Back from white ground', value: Q.ground.toFixed(0), unit: 'of 100' }, { label: 'Back from charcoal', value: Q.charcoal.toFixed(0), unit: 'of 100' }, { label: 'Difference', value: Q.diff.toFixed(1), flag: 'accent', hint: Q.shows ? 'lines show' : 'under 3: lines hidden' }, { label: 'Your verdict', value: { none: 'not yet', A: 'A is the copy', B: 'B is the copy' }[p.claim], hint: verdict(S, n('A') > 0, n('B') > 0) }];
  }
  const verdict = (S, a, b) => { const c = S.p.claim; return c === 'none' ? (a && b ? 'you have looked at both' : 'look at canvas A and canvas B first') : !(a && b) ? 'look at both canvases before you decide' : c === 'A' ? 'check again: A’s painter changed his mind. Does a copyist do that?' : 'this fits: B’s lines follow the finished picture. Strong evidence, not proof'; };
  function equation(S) {
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'outcomes') { const q = shares(p.sheet, p.tilt), t = tally([q.back, q.thru, q.kept]); return S.ta > 7 ? t[0] + ' sent back + ' + t[1] + ' through + ' + t[2] + ' kept in' + eq + E.n('100') : 'sent back + through + kept in' + eq + E.n('100'); }
    if (p.setup === 'model') return 'red light left' + eq + '100 × (½)' + E.sup('depth ÷ 2 m') + eq + E.n((100 * waterLeft(S.at)[0]).toFixed(1));
    if (p.setup === 'colour') { const r = THINGS[p.touch]; return 'light to your eye' + eq + 'lamp × skin' + eq + LNAME.map((n, i) => (100 * S.L[i]).toFixed(0) + '×' + r[i].toFixed(2)).join(' + ') + eq + E.n(patch(r, S.L).total.toFixed(0)); }
    if (p.setup === 'refraction') return 'sin ' + E.v('i') + ' ÷ sin ' + E.v('r') + eq + 'speed in air ÷ speed in the ' + (p.liquid === 'empty' ? 'pool' : p.liquid) + eq + E.n(INDEX[p.liquid].toFixed(2));
    const s = evSpot(S), t = PAINT[s].thru[p.light]; return 'light that reaches the drawing' + eq + '100' + (' × ' + t.toFixed(2)).repeat(p.coats) + eq + E.n(scan(s, p.coats, p.light).reach.toFixed(1));
  }
  const EQ_NOTE = {
    outcomes: 'Light is never lost: every unit that arrives is sent back, goes through or stays in the sheet and warms it.',
    model: 'Each 2 m of water keeps half of the red light that reaches it, so the halves multiply.',
    colour: 'Each colour of light is worked out by itself: how much the lamp gives, times the share the skin sends back.',
    refraction: 'Snell’s law. When the light slows, the angle in the liquid is smaller than the angle in air.',
    evidence: 'Every coat takes its share of what the coat above let through. On the way out the light pays the same price again.'
  };
  const PLAIN = {
    outcomes: 'light that arrives = light sent back + light that goes through + light kept in',
    model: 'every 2 m of clear sea water lets half of the red light through; blue goes much deeper',
    colour: 'the colour you see = the light the lamp gives, less what the surface absorbs',
    refraction: 'light slows down in water. At a slant one side of the beam slows first, and that turns the whole beam',
    evidence: 'to show a drawing, light must get through the paint, reach the drawing and come back out'
  };
  const lampAsk = l => { const w = lampWords(l); return w === 'no lamp at all' ? 'every lamp is switched off' : 'it is lit only by ' + w; }, tomAns = S => { const l = lampsOf(S.p), n = colourAnswer('tomato', l); return Math.max(...l) < 0.02 || n === 'black' ? 'black' : n === 'red' ? 'red' : 'mix'; };
  const BIG = q => q.back >= q.thru && q.back >= 1 - q.back - q.thru ? 'back' : q.thru >= 1 - q.back - q.thru ? 'thru' : 'stay';
  const PREDICT = {
    outcomes: {
      ask: S => 'The beam will hit a sheet of ' + ({ mirror: 'mirror', card: 'white card', velvet: 'black velvet', glass: 'window glass', tracing: 'tracing paper' })[S.p.sheet] + '. Where will most of the light go?', options: [{ v: 'one', label: 'Back, in one direction' }, { v: 'all', label: 'Back, in every direction' }, { v: 'thru', label: 'Through to the other side' }, { v: 'stay', label: 'Nowhere: it stays in the sheet' }],
      answer: S => { const b = BIG(shares(S.p.sheet, S.p.tilt)); return b === 'back' ? (SHEETS[S.p.sheet].how === 'beam' ? 'one' : 'all') : b; }, done: S => S.done, about: S => S.p.sheet, now: 'Watch where the light meter finds light, and count the beads.',
      why: S => ({ mirror: 'The silver is flat, so all the light leaves at the same angle.', card: 'Its fibres point every way, so light is sent back every way. That is why you can see paper from anywhere.', velvet: 'It is absorbed. The energy has not gone: the velvet gets warm.', glass: 'Most goes straight through. A few of every 100 units are sent back: that is your reflection in a window.', tracing: 'About half goes through, but spread out, so you cannot see shapes.' })[S.p.sheet] },
    model: {
      ask: S => S.p.lamp === 'on' ? 'The robot is ' + S.p.depth + ' m down, with its lamp on, ' + S.p.near.toFixed(1) + ' m from a sponge that is bright red at the surface. What will the sponge look like?' : 'At the surface this sponge is bright red. The robot goes down to one like it at ' + S.p.depth + ' m, with no lamp. What will the sponge look like there?',
      options: [{ v: 'red', label: 'Just as red' }, { v: 'dull', label: 'A duller, darker red' }, { v: 'grey', label: 'Dark, almost black' }, { v: 'blue', label: 'Bright blue, like the sea' }], answer: S => sponge({ depth: S.p.depth, lamp: S.p.lamp === 'on' ? 1 : 0, near: S.p.near }).look, done: S => S.done, about: S => S.p.depth + S.p.lamp + S.p.near, now: 'Watch the three colours on the depth gauge as the robot goes down.',
      why: S => { const k = PREDICT.model.answer(S); return k === 'grey' ? 'Water absorbs red light first. With almost no red light left to send back, a red thing looks almost black.' : k === 'dull' ? 'Some red light still gets here, but the water has absorbed most of it.' : 'The light has crossed only a little water, so its red is still there.'; } },
    colour: {
      ask: S => 'In white light the tomato is red. Now ' + lampAsk(lampsOf(S.p)) + '. What colour will the tomato look?',
      options: S => { const l = lampsOf(S.p); return l[0] > 0.02 ? [{ v: 'red', label: 'Red, as always' }, { v: 'white', label: 'White' }, { v: 'black', label: 'Almost black' }, { v: 'mix', label: 'Some other colour' }] : Math.max(...l) < 0.02 ? [{ v: 'red', label: 'Red, as always' }, { v: 'white', label: 'Grey' }, { v: 'black', label: 'Black: no colour at all' }] : [{ v: 'red', label: 'Red, as always' }, { v: 'lamp', label: 'The colour of the lamp' }, { v: 'black', label: 'Almost black' }, { v: 'mix', label: 'Brown: red mixed with the lamp’s colour' }]; },
      answer: tomAns, done: S => S.done, about: S => [S.p.R, S.p.G, S.p.B].join(), why: S => { const l = lampsOf(S.p), a = tomAns(S); return Math.max(...l) < 0.02 ? 'No light in, no light out. Nothing has a colour in the dark.' : a === 'red' ? 'There is red in this light, and red is what a tomato sends back.' : a === 'black' ? 'A tomato sends back red light and absorbs most of the rest. This lamp gives it little or no red to send back.' : 'There is only a little red in this light, so the little green or blue the tomato sends back shows as well.'; } },
    refraction: {
      ask: S => { const p = S.p; return 'You aim the ' + (p.tool === 'laser' ? 'laser' : 'spear') + (p.lower ? ' ' + p.lower + ' cm lower than the place where you see the fish.' : ' straight at the place where you see the fish.') + ' The pool is ' + (p.liquid === 'empty' ? 'empty' : 'full of ' + p.liquid) + '. Where will it go?'; }, options: [{ v: 'hit', label: 'Hit the fish' }, { v: 'over', label: 'Pass over its back' }, { v: 'under', label: 'Pass under it' }, { v: 'stop', label: 'Bounce off the surface' }],
      answer: S => shoot({ tool: S.p.tool, liquid: S.p.liquid, angle: S.p.angle, lower: S.p.lower / 100 }).result, done: S => S.done, about: S => [S.p.tool, S.p.liquid, S.p.angle, S.p.lower].join(),
      why: S => { const p = S.p, r = PREDICT.refraction.answer(S), las = p.tool === 'laser'; if (p.liquid === 'empty') return r === 'hit' ? 'The light met no water, so it came straight, and so did your aim.' : 'The light came straight, so the fish was where you saw it. You aimed too low.'; if (p.angle === 0) return 'Looking straight down, the light does not bend. The fish is right below the place where you see it.'; if (las) return r === 'hit' ? 'Laser light bends too, along the same path as the light that came from the fish.' : 'The laser bends just as the light from the fish did, so it goes where you see. Aimed lower, it goes lower.'; return r === 'over' ? 'Light from the fish bends as it leaves the ' + p.liquid + ', so the fish looks higher than it is. The spear goes straight.' : r === 'under' ? 'The fish is lower than it looks, but not that much lower: you aimed too far down.' : p.lower ? 'The fish is lower than it looks. You allowed for that.' : 'You look almost straight down, so the light bends very little, and the miss is smaller than the fish.'; } },
    evidence: {
      ask: S => { const s = evSpot(S), t = PAINT[s].thru; return 'Of 100 units of light, one coat of this ' + ({ sky: 'sky-blue', roof: 'roof-red', quay: 'quay-black' })[s] + ' paint lets through ' + Math.round(100 * t.blue) + ' of blue, ' + Math.round(100 * t.red) + ' of red and ' + Math.round(100 * t.infrared) + ' of infrared, a light just past red that eyes cannot see. Here there ' + (S.p.coats === 1 ? 'is 1 coat' : 'are ' + S.p.coats + ' coats') + '. Which light could show charcoal lines underneath?'; }, options: [{ v: 'blue', label: 'Blue' }, { v: 'red', label: 'Red' }, { v: 'infrared', label: 'Infrared' }, { v: 'none', label: 'None of them' }],
      answer: S => bestLight(evSpot(S), S.p.coats), done: S => S.done, about: S => evSpot(S) + S.p.coats, now: 'Press Blue, then Infrared, and slide the window over the paint.', why: S => bestLight(evSpot(S), S.p.coats) === 'none' ? 'No light here gets through and back, so the picture tells us nothing. That does not prove nothing is there.' : 'To show the drawing, light must get through the paint, meet the charcoal and come back out. Infrared does that best through this paint.' }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const is = k => S => S.p.setup === k, pc = { min: 0, max: 100, step: 1, unit: '%', fmt: v => v.toFixed(0), restructure: true };
  L.register({
    id: 'g8d-light-matter', grade: 8, unit: '8D', topics: ['D2'], subject: 'physics', chapter: 'Waves and Information',
    name: 'Light Meets Matter', exams: ['NGSS MS-PS4-2', 'CAST'], weight: 'Core model', is3D: true, autoplay: true, bloom: false,
    stageHint: S => ({ outcomes: 'Drag the light meter round its ring · turn the sheet by its ring', model: 'Drag the yellow line on the gauge to dive', colour: 'Drag a lamp’s ring up or down · tap a thing to test it', refraction: S.turn > 0.9 ? 'Drag your eye along the rail' : 'Drag the gold ring to aim lower', evidence: 'Drag the window over the painting' })[S.p.setup],
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    lede: 'Light that meets a thing can be sent back, let through or kept in. Hunt for where it goes. Ride a robot down a reef and watch red die. Take a colour out of the world with a lamp. Then use it all to <b>look under the paint of an old picture</b>.',
    params: preset({}),
    presets: [
      { name: 'Mirror: one bright spot', params: preset({ at: 'start', sheet: 'mirror' }) }, { name: 'Black velvet: where did it go?', params: preset({ at: 'start', sheet: 'velvet' }) },
      { name: '25 m down: lamp on', params: preset({ at: 'start', setup: 'model', lamp: 'on' }) }, { name: 'Lamp too far away', params: preset({ at: 'start', setup: 'model', lamp: 'on', near: 5 }) },
      { name: 'Red lamp: read the card', params: preset({ at: 'start', setup: 'colour', R: 100, G: 0 }) }, { name: 'All lamps off', params: preset({ at: 'start', setup: 'colour', G: 0 }) },
      { name: 'Same aim, with a laser', params: preset({ at: 'start', setup: 'refraction', tool: 'laser' }) }, { name: 'Pool empty: hit it', params: preset({ at: 'start', setup: 'refraction', liquid: 'empty' }) },
      { name: 'Five coats of paint', params: preset({ at: 'start', setup: 'evidence', light: 'infrared', coats: 5 }) }, { name: 'Canvas B in infrared', params: preset({ at: 'start', setup: 'evidence', canvas: 'B', light: 'infrared' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The sheet', when: is('outcomes'), items: [{ key: 'sheet', type: 'select', label: 'In the clamp', restructure: true, options: Object.keys(SHEETS).map(k => ({ value: k, label: SHEETS[k].name[0].toUpperCase() + SHEETS[k].name.slice(1) })) }, { key: 'tilt', label: 'Turned by', min: 0, max: 60, step: 1, unit: '°', fmt: v => v.toFixed(0), restructure: true }] },
      { group: 'The dive', when: is('model'), items: [{ key: 'depth', label: 'Go down to', min: 0, max: 40, step: 1, unit: 'm', fmt: v => v.toFixed(0), restructure: true }, { key: 'lamp', type: 'select', label: 'The robot’s lamp', restructure: true, rebuild: true, options: [{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }] }, { key: 'near', label: 'Lamp to sponge', min: 0.5, max: 6, step: 0.5, unit: 'm', fmt: v => v.toFixed(1), restructure: true, when: S => S.p.lamp === 'on' }] },
      { group: 'The lamps', when: is('colour'), items: [Object.assign({ key: 'R', label: 'Red lamp' }, pc), Object.assign({ key: 'G', label: 'Green lamp' }, pc), Object.assign({ key: 'B', label: 'Blue lamp' }, pc)] },
      { group: 'Light checker', when: is('colour'), items: [{ key: 'touch', type: 'select', label: 'Test the', restructure: false, options: Object.keys(TNAME).map(k => ({ value: k, label: TNAME[k][0].toUpperCase() + TNAME[k].slice(1) })) }] },
      { group: 'The pool', when: is('refraction'), items: [{ key: 'liquid', type: 'select', label: 'Filled with', restructure: true, options: [{ value: 'empty', label: 'Nothing' }, { value: 'water', label: 'Water' }, { value: 'syrup', label: 'Syrup' }] }] },
      { group: 'Your aim', when: is('refraction'), items: [{ key: 'tool', type: 'select', label: 'With a', restructure: true, options: [{ value: 'spear', label: 'Spear' }, { value: 'laser', label: 'Laser' }] }, { key: 'angle', label: 'Looking, from straight down', min: 0, max: 58, step: 1, unit: '°', fmt: v => v.toFixed(0), restructure: true }, { key: 'lower', label: 'Aim lower than you see it by', min: 0, max: 60, step: 1, unit: 'cm', fmt: v => v.toFixed(0), restructure: true }, { key: 'view', type: 'select', label: 'Take aim from', display: true, restructure: true, options: [{ value: 'eyes', label: 'Your own eye' }, { value: 'side', label: 'Beside the pool' }] }] },
      { group: 'The painting', when: is('evidence'), items: [{ key: 'canvas', type: 'select', label: 'Canvas', restructure: false, options: [{ value: 'A', label: 'A' }, { value: 'B', label: 'B' }] }, { key: 'light', type: 'select', label: 'Look with', restructure: false, options: [{ value: 'blue', label: 'Blue' }, { value: 'red', label: 'Red' }, { value: 'infrared', label: 'Infrared' }] }, { key: 'coats', label: 'Coats of paint', min: 1, max: 5, step: 1, fmt: v => v.toFixed(0) }] },
      { group: 'Your verdict', when: is('evidence'), items: [{ key: 'claim', type: 'select', label: 'The copy is', restructure: false, options: [{ value: 'none', label: 'Not yet' }, { value: 'A', label: 'Canvas A' }, { value: 'B', label: 'Canvas B' }] }] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type !== 'pointerdown') return; const b = (S._btn || []).find(q => x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h); if (b) { S._btn = []; b.go(); return; } if (window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ outcomes: 'Where 100 units of light went', model: 'What the water leaves of each colour', colour: 'What this skin sends back', refraction: 'Your shots', evidence: 'Light that comes back from this spot' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ outcomes: 'What the light meter found round the ring', model: 'Where each colour ended: camera (white), sponge (brown), water (blue)', colour: 'How clearly each message can be read', refraction: 'How fast light runs', evidence: 'More coats, less to see' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS4-2 · CAST pattern: accounting for light', q: '100 units of light reach a sheet of tracing paper. 38 are sent back and 51 go through. How many are absorbed?', params: preset({ sheet: 'tracing' }), predict: { label: 'absorbed', unit: 'units', tol: 0.02 }, measure: S => 100 * shares(S.p.sheet, S.p.tilt).kept, working: '100 − 38 − 51 = <b>11</b>. Every unit must go somewhere. These 11 stay in the paper and warm it a little.' },
      { source: 'NGSS MS-PS4-2 · CAST pattern: using a model', q: 'Every 2 m of clear sea water lets half of the red light through. 100 units of red light start down. How many are left 8 m down?', params: preset({ setup: 'model', depth: 8 }), predict: { label: 'red light left', unit: 'units', tol: 0.07 }, measure: S => 100 * waterLeft(S.p.depth)[0], working: '8 ÷ 2 = 4 halvings: 50, 25, 12.5, <b>6.25</b>. The lab’s meter reads 6.6, because real water halves red light in slightly more than 2 m.' },
      { source: 'NGSS MS-PS4-2 · CAST pattern: explaining a colour', q: 'A tomato’s skin sends back 60 of every 100 units of red light, and 6 of every 100 of green. A lamp gives it 50 units of red and 50 of green. How many units come back in all?', params: preset({ setup: 'colour', R: 50, G: 50, B: 0 }), predict: { label: 'sent back', unit: 'units', tol: 0.02 }, measure: S => patch(THINGS.tomato, lampsOf(S.p)).total, working: 'Red: half of 60 = 30. Green: half of 6 = 3. In all 30 + 3 = <b>33</b>. Of these, 30 are red, so the tomato still looks red.' },
      { source: 'NGSS MS-PS4-2 · CAST pattern: speed, frequency and wavelength', q: 'In air, light travels 300,000 km each second. In water it travels 225,000 km each second. The crests of orange light are 600 nm apart in air. The frequency does not change. How far apart are they in water? (nm: a billionth of a metre)', params: preset({ setup: 'refraction' }), predict: { label: 'spacing', unit: 'nm', tol: 0.02 }, measure: S => 600 / INDEX[S.p.liquid], working: '225,000 ÷ 300,000 = ¾. The crests are ¾ as far apart: 600 × ¾ = <b>450 nm</b>. Slower waves, the same number each second, so shorter waves: the same rule as in the bay of the wave lab.' },
      { source: 'NGSS MS-PS4-2 · CAST pattern: reading evidence', q: 'One coat of blue paint lets through 70 of every 100 units of infrared. Two coats lie over a drawing. Of 100 units sent in, how many reach the drawing?', params: preset({ setup: 'evidence', coats: 2, light: 'infrared' }), predict: { label: 'reach the drawing', unit: 'units', tol: 0.02 }, measure: S => scan('sky', S.p.coats, 'infrared').reach, working: 'After the first coat: 70. The second lets through 70 of every 100 of those: 0.70 × 70 = <b>49</b>. Coming back out, the light pays the same price again.' }
    ],
    walkthrough: [
      { title: 'Why does paper light a room?', ask: 'The mirror sends back 90 of 100 units, the white card 85. So why does only the card light up the room?', reveal: '<b>The mirror sends its 90 one way. The card spreads its 85 in every direction.</b> So some of the card’s light reaches every shelf, and your eye, wherever you stand.', params: preset({ at: 'moment' }) },
      { title: 'Bring back the red', ask: 'The robot is 25 m down and the red sponge looks almost black. You switch on a white lamp 1 m from it. What will you see?', reveal: '<b>It turns red again.</b> Nothing had happened to the sponge. The lamp’s light crosses only 2 m of water, out and back, so half of its red survives. Press Lamp on to see it.', params: preset({ setup: 'model', at: 'moment' }) },
      { title: 'Two orders on one card', ask: 'The card has GO LEFT in red ink and GO RIGHT in green ink, on white paper. Under the red lamp, which message will you be able to read?', reveal: '<b>GO RIGHT.</b> The paper and the red ink both send back red light, so red ink disappears. Green ink absorbs red, so it looks dark.', params: preset({ setup: 'colour', R: 100, G: 0, at: 'start' }) },
      { title: 'Straight down', ask: 'With your eye at 50°, the spear passes about 25 cm above the fish. You move until you look straight down. Will it still miss?', reveal: '<b>No, it hits.</b> Straight in, both sides of each crest slow at the same moment, so the light does not turn. Set the angle to 0 and try.', params: preset({ setup: 'refraction', at: 'moment' }) },
      { title: 'Dark lines', ask: 'On the infrared picture the ship’s lines are dark. What happened to the infrared light at those lines?', reveal: '<b>The charcoal absorbed it.</b> Round the lines, light went through the paint, was sent back by the white ground and reached the camera. Three outcomes in one picture: transmitted, reflected, absorbed.', params: preset({ setup: 'evidence', light: 'infrared', at: 'moment' }) }
    ],
    quiz: [
      { q: 'You see a white sheet of paper in a dark room when a lamp shines on it, because the paper…', options: ['makes its own light', 'sends the lamp’s light back in every direction', 'is lit, but only mirrors reflect light', 'lets the light through'], answer: 1, why: 'Paper reflects most of the light that reaches it. It scatters it, so no picture forms.' },
      { q: 'Deep in clear water a red fish looks nearly black because…', options: ['the fish’s colour washes out', 'blue water paints it dark', 'the water above has absorbed the red light', 'red light is too weak to get into water at all'], answer: 2, why: 'Colour needs light of that colour. Red light is absorbed in the first few metres; blue goes much deeper.' },
      { q: 'A leaf looks green in sunlight because it…', options: ['sends back green light and absorbs most of the rest', 'absorbs green light', 'makes green light', 'turns white light into green light'], answer: 0, why: 'The colour you see is the light that is left over and sent back to you.' },
      { q: 'A light beam enters water at a slant and bends because…', options: ['water pushes it down', 'light always takes the lowest path', 'it speeds up in water', 'it slows down, and one side of it slows first'], answer: 3, why: 'The change of speed turns the beam. No change of speed, or no slant, means no bend.' },
      { q: 'In green light a sheet sends back 5 of 100 units and lets 2 through. In infrared it sends back 5 and lets 90 through. What does this show?', options: ['The sheet is always transparent', 'What a material does depends on the kind of light', 'The sheet is always opaque', 'The measurements must be wrong'], answer: 1, why: 'Absorb, reflect or transmit: the answer belongs to the material and the light together.' }
    ],
    notes: '<b>Where this shows up.</b><ul><li><b>Museums</b> photograph paintings in infrared to see the drawing under the paint, and find changes nobody knew about.</li><li><b>Divers</b> carry lamps in daylight, to bring red back.</li><li><b>Anglers and herons</b> must both aim below the fish they see.</li></ul>' +
      '<b>What the lab leaves out.</b> Glare off waves, light spread by plankton, and varnish. Red, green and blue stand for three single colours of light; a real lamp has many. The shares for card, velvet, tracing paper, fruit and inks are estimates, and the paint numbers are model numbers chosen to be like real pigments. The secret card uses ideal inks: a real green ink would still show faintly under a green lamp. The spear does not slow or fall. Under water the camera brightens the picture as your eyes would, but never changes its colours.' +
      '<div class="pyq"><em>Misconception to catch</em> “Only mirrors reflect light” and “colour is something that sits in an object”. Every thing you can see sends light back, and its colour depends on the light that reaches it. Take the red light away and nothing is red.</div>'
  });

  L.models = L.models || {};
  L.models['g8d-light-matter'] = Object.assign({}, MODEL0, { BASE: () => preset({}), SETUPS });
})(window.InsightLab);
