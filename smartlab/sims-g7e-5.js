/* ============================================================
   GRADE 7 · UNIT E · EARTH'S MATERIALS AND MOVING PLATES
   7E-5  Plate Boundaries
   (E5.1 Pulled apart; E5.2 Pushed together; E5.3 Sliding past;
    E5.4 Where quakes and volcanoes lie; E5.5 Reading a plate map)

   One question on every stage: is ground being made, lost, or only moved
   along? A board keeps the count.
     divergent    400 km of continent pulled in two by hand: it floats lower
                  as it thins, and the hot rock below melts as the load on it
                  is let off (McKenzie 1978; Katz and others 2003).
     convergent   two plates pushed together; which one sinks is decided by
                  the weight of the whole plate for its size.
     transform    200 km of ground across a stuck fault: posts bend, then
                  spring straight (Savage and Burford 1973).
     hazards      a glass Earth with thirty years of real quakes (USGS), and a
                  knife to look at them from the side. The catalogue is a file
                  of its own, fetched when this tab is opened.
     map          one stiff plate pushed one way: three kinds of edge at once,
                  and the real edge from Mexico to Alaska.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3_7E (a3-g7e.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const fmtN = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }), r10 = v => Math.round(v / 10) * 10;
  /* where a finger is, on a line in the scene (0…1), or on a flat plane of it */
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  function onPlane(S, o, u, v, e) { const G = window.GL3; let a = 0, b = 0; for (let k = 0; k < 6; k++) { const P = (x, y) => G.at(S, [0, 1, 2].map(i => o[i] + u[i] * x + v[i] * y)), p = P(a, b), q = P(a + 0.01, b), r = P(a, b + 0.01), A = (q.x - p.x) / 0.01, B = (r.x - p.x) / 0.01, C = (q.y - p.y) / 0.01, D = (r.y - p.y) / 0.01, det = A * D - B * C || 1, X = e.x - p.x, Y = e.y - p.y; a += clamp((X * D - Y * B) / det, -1, 1); b += clamp((A * Y - C * X) / det, -1, 1); } return [a, b]; }
  /* the board that keeps the count, on every stage */
  function tallyBoard(K, o) { const s = K.screen(o.w, o.h, Object.assign({ px: 1200, lit: false }, o)); let last = ''; return Object.assign(s, { count(T, unit, dec) { const k = [T.made, T.lost, T.past].map(v => v.toFixed(dec)).join(); if (k === last) return; last = k; s.paint(k, (x, w, h) => { x.fillStyle = '#2A1D12'; x.fillRect(0, 0, w, h); [['MADE', T.made, '#FFB05A'], ['LOST', T.lost, '#8FC7FF'], ['MOVED PAST', T.past, '#C8E6A8']].forEach(([n, v, c], i) => { const X = w * (i + 0.5) / 3; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#D9C9AE'; x.font = '700 ' + h * 0.24 + 'px "IBM Plex Sans",sans-serif'; x.fillText(n + ' (' + unit + ')', X, h * 0.24, w * 0.31); x.fillStyle = c; x.font = '800 ' + h * 0.46 + 'px "IBM Plex Sans",sans-serif'; x.fillText(fmtN(v, dec), X, h * 0.66); if (i) { x.fillStyle = '#5A4330'; x.fillRect(w * i / 3 - 2, h * 0.12, 4, h * 0.76); } }); }); } }); }

/* 7E-5 PLATE BOUNDARIES: the physics alone. Plain ES2020, no drawing, deterministic. Lengths in km, times in million years (Myr),
   temperatures in C, speeds in mm a year (1 mm a year = 1 km in a million years). "estimate" marks a number with no source found.
   Every set-up keeps S.tally = { made, lost, past } in km of ground, and S.events = [{ t, d, what, why }], the named cause of every change. */
const M5 = (function () { 'use strict';
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, RAD = Math.PI / 180, YR = 3.156e7;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const KAP = 31.5;                               // km2 per Myr = 1e-6 m2/s, heat spreading through rock (Turcotte & Schubert)
  const ALPHA = 3.28e-5;                          // per C, swelling of hot rock (McKenzie 1978)
  const RM = 3.33, RC = 2.83, RB = 2.9, RW = 1.03; // t/m3: mantle rock at 0 C, continent crust, ocean crust, sea water (usual textbook values)
  const ADIA = 0.45;                              // C per km: rock that rises cools by this much with no heat lost
  const say = (S, what, why) => { if (!S.events.some(e => e.what === what)) S.events.push({ t: S.t, d: S.d, what, why }); };
  function erf(x) { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); }   // Abramowitz & Stegun 7.1.26
  // One picture scale: surface heights are drawn EX times too tall and fade to true scale by about 60 km down. y = km above the sea.
  // It never turns back: deeper is always drawn deeper. For a cut that must be true scale (the floating root) use ex = 1.
  const drawZ = (y, ex = 5) => y >= 0 ? ex * y : y - 4 * (ex - 1) * (1 - Math.exp(y / 4));
  const undrawZ = (Z, ex = 5) => { if (Z >= 0) return Z / ex; let a = Z, b = 0; for (let i = 0; i < 44; i++) { const m = (a + b) / 2; if (drawZ(m, ex) > Z) b = m; else a = m; } return (a + b) / 2; };
  const DRAW_GLSL = 'float drawZ(float y, float ex){ return y >= 0.0 ? ex * y : y - 4.0 * (ex - 1.0) * (1.0 - exp(y * 0.25)); }\nfloat undrawZ(float z, float ex){ if (z >= 0.0) return z / ex; float a = z, b = 0.0; for (int i = 0; i < 18; i++) { float m = 0.5 * (a + b); if (drawZ(m, ex) > z) b = m; else a = m; } return 0.5 * (a + b); }';

  /* ================= 1. DIVERGENT =================
     A slab of continent, 400 km long, on a plate 125 km thick. Pulling stretches it, most in the middle: a piece X km from the middle is
     drawn out (and thinned) b times. Rock below rises to fill the space. Columns follow the rock itself, so nothing is smeared by the sums:
     a lump that started Z km down is now Z / b km down, and keeps its heat but for what it conducts away. */
  const div = (function () {
    const LONG = 400, PLATE = 125;                // km; plate 125 km: McKenzie 1978
    const NECK = 120;                             // km of slab that takes the stretching: estimate (rift zones are about 50 to 150 km wide)
    const SIG = NECK / Math.sqrt(2 * Math.PI);
    const PART = 4;                               // the crust parts when drawn out 4 times: all of it is then cold and brittle (3 to 5 times, by speed: Perez-Gussinye & Reston 2001)
    const NC = 17, DX = 12.5;                     // columns from the middle to one end; the other half is its mirror
    const LUMP = 190;                             // km
    const RIDGE = 60;                             // km across which rock wells up under a new sea floor: estimate
    // Melting of dry mantle rock: Katz, Spiegelman & Langmuir 2003. P in GPa, T in C
    const gpa = z => 0.0324 * z;
    const need = z => { const P = gpa(z); return 1085.7 + 132.9 * P - 5.1 * P * P; };        // heat needed to begin melting
    const allOf = z => { const P = gpa(z); return 1475 + 80 * P - 3.2 * P * P; };
    const COST = 480;                             // C the rock would cool by if all of it melted (latent heat, about 480 kJ/kg over 1 kJ/kg K): estimate
    function melted(T, z) {                       // share melted, 0 to 1, for rock that would be at T if none melted
      const a = need(z); if (T <= a) return 0; const w = allOf(z) - a; let lo = 0, hi = 0.5;
      for (let i = 0; i < 24; i++) { const f = (lo + hi) / 2, x = (T - f * COST - a) / w; if (x > 0 && Math.pow(x, 1.5) > f) lo = f; else hi = f; } return (lo + hi) / 2;
    }
    const Z = []; { let z = 1.25; while (z < 900) { Z.push(z); z += z < 150 ? 2.5 : z * 0.0167; } } const NZ = Z.length;   // depth of each lump before any pulling
    const EDGEZ = Z.map((z, i) => i ? (z + Z[i - 1]) / 2 : 0); EDGEZ.push(2 * Z[NZ - 1] - EDGEZ[NZ - 1]);
    // km above the sea before any pulling. 35 km of crust: 1.2 km, a high plain like East Africa, held up by the hot rock below; thicker stands higher: estimate
    const levelOf = crust => 1.2 + 0.08 * (crust - 35);
    // Height at which a column floats. th = heat without the squeeze part, at the lumps; b = times drawn out; m = km of new rock from melt
    function heavy(th, b, crust, m, Tp) {         // km of extra (+) or missing (-) deep rock in the column
      let s = 0; const c = crust / b;
      for (let i = 0; i < NZ; i++) { const z0 = EDGEZ[i] / b, z1 = EDGEZ[i + 1] / b; if (z0 > 150) break; const k = clamp((c - z0) / (z1 - z0), 0, 1), dz = Math.min(z1, 150) - z0;
        s += dz * (k * RC * (1 - ALPHA * th[i]) + (1 - k) * RM * (1 - ALPHA * th[i]) - RM * (1 - ALPHA * Tp)); }
      return (s + m * (RB - RM) * (1 - ALPHA * 700)) / (RM * (1 - ALPHA * Tp));
    }
    const line = Tp => Float64Array.from(Z, z => Tp * Math.min(1, z / PLATE));
    const wet = e => e < 0 ? e * RM * 0.957 / (RM * 0.957 - RW) : e;                              // under the sea the water's weight pushes it down further
    const stand = (S, c) => wet(S.zero - heavy(c.th, c.b, S.crust0, c.m, S.Tp));                 // km above the sea
    function start(p) {
      const Tp = clamp(p.heat === undefined ? 1350 : p.heat, 1250, 1400), crust = clamp(p.crust === undefined ? 35 : p.crust, 25, 50);
      const S = { t: 0, d: 0, crust0: crust, Tp, owed: 0, cols: [], events: [], tally: { made: 0, lost: 0, past: 0 }, floor: [], parted: false, tPart: -1, dPart: -1, lump: null, still: 0, sag: 0, low: 1e9, rise: 0 };
      for (let i = 0; i < NC; i++) S.cols.push({ X: i * DX, b: 1, th: line(Tp), F: new Float64Array(NZ), m: 0, e: 0 });
      S.zero = levelOf(crust) + heavy(S.cols[0].th, 1, crust, 0, Tp); return tell(S);
    }
    const stretch = (mid, X) => 1 + (mid - 1) * Math.exp(-X * X / (2 * SIG * SIG));
    const cc = new Float64Array(NZ), dd = new Float64Array(NZ);
    function heatFlow(c, dt, Tp) {                // one implicit step of conduction in one column; rock below the plate is stirred and stays hot
      const b = c.b, th = c.th; let gl = KAP * b / Z[0], lastC = 0, lastD = 0;
      for (let i = 0; i < NZ; i++) { const w = (EDGEZ[i + 1] - EDGEZ[i]) / b / dt, gr = i < NZ - 1 ? KAP * b / (Z[i + 1] - Z[i]) : 0, bb = w + gl + gr, f = bb - (i ? gl * lastC : 0); cc[i] = lastC = gr / f; dd[i] = lastD = (w * th[i] + (i ? gl * lastD : 0)) / f; gl = gr; }
      for (let i = NZ - 1; i >= 0; i--) { th[i] = i === NZ - 1 ? dd[i] : dd[i] + cc[i] * th[i + 1]; }
      for (let i = 0; i < NZ; i++) if (Z[i] / b > PLATE) th[i] = Tp;
    }
    function tick(S, pull, dt) {                  // pull: km added at the two ends together
      const Tp = S.Tp; S.t += dt; S.d += pull; S.v = pull / dt;
      if (!S.parted) {
        const mid = 1 + S.d / NECK;
        for (const c of S.cols) { const b0 = c.b; c.b = stretch(mid, c.X); c.m *= b0 / c.b; heatFlow(c, dt, Tp);
          let add = 0; for (let i = 0; i < NZ && pull > 0; i++) { const z = Z[i] / c.b; if (z > 130) break; if (z * c.b < S.crust0) continue; const f = melted(c.th[i] + ADIA * z, z); if (f > c.F[i]) { add += (f - c.F[i]) * (EDGEZ[i + 1] - EDGEZ[i]) / c.b; c.F[i] = f; } }
          c.m += add * RM / RB; if (!c.X) S.making = add > 1e-6; }
        if (mid >= PART - 1e-9) { S.parted = true; S.tPart = S.t; S.dPart = S.d; S.rc = S.cols[0].m; S.rd = -stand(S, S.cols[0]); S.rf = S.cols[0].F.reduce((m, f) => Math.max(m, f), 0); say(S, 'parted', 'the crust is drawn out ' + PART + ' times: all of it is thin, cold and brittle, and it breaks'); }
      } else {
        for (const c of S.cols) heatFlow(c, dt, Tp);
        // the edge settles into the state of a steady ridge over the next 30 km or so of opening; at rest it cools and sinks (350 m x root of the time)
        if (pull > 0) { const r = S.ridgeNow = ridge(Tp, pull / dt), f = 1 - Math.exp(-pull / 30); S.rd += (r.depth - S.rd) * f; S.rc += (r.crust - S.rc) * f; S.rf += (r.melted - S.rf) * f; S.sag *= Math.exp(-pull / 30); S.floor.push([S.d - S.dPart, S.rc, S.t]); if (S.floor.length > 700) S.floor.shift(); S.tally.made = S.d - S.dPart; S.making = S.rc > 0.01; } else { S.sag = Math.sqrt(S.sag * S.sag + 0.1225 * dt); S.making = false; }
      }
    }
    /* A new sea floor that keeps opening at v: heat brought up by rising rock against heat lost at the top, steady state.
       Solution of e z T' + k T'' = 0 with e = v / RIDGE. Crust = all the melt the rising rock gives. */
    const memo = new Map();
    function ridge(Tp, v) {
      const k = Tp.toFixed(1) + '|' + v.toFixed(3); if (memo.has(k)) return memo.get(k); const w = Math.sqrt(2 * KAP * RIDGE / Math.max(v, 1e-3));
      let F = 0, m = 0, top = 0, s = 0; for (let z = 149.5; z > 0; z -= 1) { const th = Tp * erf(z / w), f = melted(th + ADIA * z, z); if (f > F) { m += (f - F) * z; F = f; } s += RM * ALPHA * (Tp - th); if (f > 0) top = z; }
      m *= RM / RB; const lie = (s + m * (RB - RM) * (1 - ALPHA * 700)) / (RM * (1 - ALPHA * Tp)), r = { crust: m, melted: F, lie, from: top };
      if (memo.base === undefined) { memo.base = 0; memo.base = 2.6 + wet(-ridge(1350, 50).lie); memo.clear(); }   // an ordinary fast ridge lies 2.6 km down (Stein & Stein 1992)
      r.depth = memo.base - wet(-r.lie);
      if (memo.size > 400) memo.clear(); memo.set(k, r); return r;
    }
    /* p: pull (km, how far the student's hands have gone), speed (mm a year), crust, heat (read at start). The slab moves on in pieces of
       half a kilometre, so the caller's steps do not matter. Hands still = time goes on, rock cools, and the old valley sinks a little more */
    const BIT = 0.5;
    function step(S, p, dt) {
      const v = clamp(p.speed === undefined ? 20 : p.speed, 0.5, 100), goal = clamp(p.pull === undefined ? 600 : p.pull, 0, 600); S.owed += Math.max(0, dt);
      while (S.owed > 1e-12) {
        const room = goal - S.d, move = room > 1e-9; let q = move ? Math.min(BIT, room) : 0, h = move ? q / v : 0.5;
        if (S.owed < h - 1e-12) break; S.owed -= h; S.still = move ? 0 : S.still + h; tick(S, q, h); tell(S);
      }
      return S;
    }
    function run(p) { const S = start(p), v = clamp(p.speed === undefined ? 20 : p.speed, 0.5, 100), goal = clamp(p.pull === undefined ? 600 : p.pull, 0, 600); while (S.d < goal - 1e-9) { const q = Math.min(BIT, goal - S.d); tick(S, q, q / v); tell(S); } return S; }
    // where things are along the cut now, km from the middle. After parting the old land has moved apart by the new floor between
    const place = (S, X) => { const a = Math.abs(X), mid = S.cols[0].b; return Math.sign(X || 1) * (a + (mid - 1) * SIG * Math.sqrt(Math.PI / 2) * erf(a / SIG / Math.SQRT2) + (S.parted ? (S.d - S.dPart) / 2 : 0)); };
    function tell(S) {
      const c0 = S.cols[0]; for (const c of S.cols) c.e = stand(S, c);
      if (S.level === undefined) S.level = c0.e; S.mid = c0.b; S.long = LONG + S.d; S.width = S.parted ? S.d - S.dPart : 0;
      S.crust = S.parted ? 0 : S.crust0 / c0.b;                                            // km of old crust left under the middle
      S.melt = c0.m;                                                                          // km of new rock made from melt under the middle
      let now = 0; for (let i = 0; i < NZ; i++) if (c0.F[i] > now && Z[i] / c0.b < 125) now = c0.F[i]; S.melted = now;  // most that any lump has melted, 0 to 1
      S.e = c0.e; if (S.parted) { S.e = -S.rd - S.sag; S.melted = S.making ? S.rf : 0; S.melt = S.newCrust = S.rc; }   // S.making: melt is being made just now
      S.valley = S.level - S.e;                                                              // km the middle has sunk below where it began
      S.sea = S.e < 0; S.lake = !S.sea && S.valley > 0.15; S.lava = S.melt > 0.3;       // lava at the top once melt has made 300 m of rock: estimate
      if (S.valley > 0.15) say(S, 'valley', 'the crust is thinner, so it floats lower'); if (S.sea) say(S, 'sea', 'the valley floor is below the sea, and the sea has found the open end');
      if (S.melt > 0.001) say(S, 'melt', 'rock has risen far enough for the squeeze on it to drop below what holds it solid'); if (S.lava) say(S, 'lava', 'enough melt has gathered to reach the top');
      if (S.e < S.low) { if (S.still > 0 && S.low - S.e > 1e-6) { S.cool = (S.cool || 0) + S.low - S.e; if (S.cool > 0.05) say(S, 'cooling', 'nobody pulls now, but the hot rock that rose is cooling and shrinking, so the ground sinks on'); } S.low = S.e; } else if (S.e > S.low + 0.03 && S.melt > 0.05) say(S, 'propped', 'new rock from melt thickens the thin crust, so the valley floor comes up a little');
      // one lump of hot deep rock, first 190 km down (LUMP): it comes into a 125 km view at 1.5 times. Rock nearer the plate is chilled by it and hardly melts
      const j = Z.findIndex(z => z >= LUMP), z = Z[j] / c0.b, T = c0.th[j] + ADIA * z, f = c0.F[j]; if (!S.parted || !S.lump) S.lump = { z, T: T - f * COST, need: need(z), melted: f };
      return S;
    }
    function probe(S, x, z) {                     // the heat probe: anywhere in the cut
      let c = S.cols[NC - 1], a = Math.abs(x); const half = S.width / 2; if (S.parted && a < half) { const age = a / Math.max((S.v || 20) / 2, 1), r = Math.max(age, 0), th = S.Tp * erf(z / Math.sqrt(4 * KAP * r + 2 * KAP * RIDGE / Math.max(S.v || 20, 1))), T = th + ADIA * z, f = melted(T, z); return { T: T - f * COST, need: need(z), melted: f, rock: z < (S.floor.length ? S.newCrust : 0) ? 'new floor' : 'deep rock' }; }
      let lo = 0; for (let i = 0; i < NC; i++) if (place(S, S.cols[i].X) <= a) lo = i; const hi = Math.min(NC - 1, lo + 1), x0 = place(S, S.cols[lo].X), x1 = place(S, S.cols[hi].X), g = hi > lo ? clamp((a - x0) / (x1 - x0), 0, 1) : 0;
      const at = c => { const zz = clamp(z * c.b, 0, Z[NZ - 1]); if (zz < Z[0]) return c.th[0] * zz / Z[0]; let i = 0, k = NZ - 1; while (k - i > 1) { const m = (i + k) >> 1; if (Z[m] <= zz) i = m; else k = m; } return c.th[i] + (c.th[k] - c.th[i]) * (zz - Z[i]) / (Z[k] - Z[i]); };
      c = S.cols[lo]; const T = at(c) * (1 - g) + at(S.cols[hi]) * g + ADIA * z, b = c.b * (1 - g) + S.cols[hi].b * g, f = z > S.crust0 / b ? melted(T, z) : 0; return { T: T - f * COST, need: need(z), melted: f, rock: z < S.crust0 / b ? 'crust' : 'deep rock' };
    }
    // Lift one lump of hot deep rock, z0 to z km down, losing no heat: the two lines on the dial
    const lift = (Tp, z) => { const T = Tp + ADIA * z, f = melted(T, z); return { z, T: T - f * COST, need: need(z), melted: f }; };
    const meltsAt = Tp => { let z = 125; while (z > 0 && Tp + ADIA * z < need(z)) z -= 0.1; return z; };   // km: where rising rock begins to melt
    // The broken blocks: slices that lean as the crust is drawn out, like books on a shelf (cracks begin at 60 degrees; Jackson & McKenzie 1983)
    const lean = b => 60 - Math.asin(Math.sin(60 * RAD) / Math.max(1, Math.min(b, 1.9))) / RAD;
    const blocks = (S, n = 12) => { const o = []; for (let i = 0; i < n; i++) { const X = ((i + 0.5) / n - 0.5) * 240, b = stretch(S.cols[0].b, X); o.push({ X, x: place(S, X), wide: 240 / n * b, lean: lean(b) * (X < 0 ? 1 : -1), dip: 60 - lean(b), top: heightAt(S, X) }); } return o; };
    function heightAt(S, X) { const a = clamp(Math.abs(X) / DX, 0, NC - 1.001), i = Math.floor(a); return S.cols[i].e + (S.cols[i + 1].e - S.cols[i].e) * (a - i); }   // km above the sea of a piece X km from the middle at the start
    const floorAt = (S, x) => { const a = Math.abs(x); if (!S.parted || a > S.width / 2 || !S.ridgeNow) return null; const age = a / Math.max((S.v || 20) / 2, 0.25), n = S.floor.length, k = clamp(Math.round(n - 1 - 2 * a / BIT), 0, n - 1); return { age, depth: -S.e + 0.35 * Math.sqrt(age), crust: S.floor[k] ? S.floor[k][1] : S.newCrust }; };   // sinks 350 m x root of its age as it cools (Parsons & Sclater 1977)
    const table = () => [1, 1.5, 2, 3].map(b => { const S = run({ pull: (b - 1) * NECK, speed: 20 }); return { times: b, valley: S.valley, crust: S.crust || S.crust0 / b }; });
    return { LONG, PLATE, NECK, PART, LUMP, start, step, run, probe, lift, need, melted, meltsAt, ridge, place, heightAt, floorAt, blocks, stretch, table };
  })();

  /* ================= 2. CONVERGENT =================
     Two plates, end to end, pushed together. Which goes under is decided by weight for its size, of the WHOLE plate, cold rock included. */
  const con = (function () {
    const TP = 1350, DEEP = RM * (1 - ALPHA * TP);                    // t/m3, the hot deep rock in the tank
    const CO = 7, CL = 35, LID = 125;             // km: ocean crust, continent crust, whole continent plate
    const DEPL = 0.03, DEPO = 20;                 // the rock an ocean crust was melted from is left about 1 % lighter, over about 20 km: estimate
    // How heavy a plate is. excess: t/m3 more (+) or less (-) than the deep rock below, averaged over the whole plate
    function plate(kind, age) {
      if (kind === 'land') { const crust = CL * RC * (1 - ALPHA * TP * CL / 2 / LID), rest = (LID - CL) * (RM - DEPL) * (1 - ALPHA * TP * (CL + LID) / 2 / LID), d = (crust + rest) / LID; return { kind, thick: LID, crust: CL, density: d, excess: d - DEEP, heavy: d > DEEP, age: null }; }
      const t = clamp(age, 1, 200), w = 2 * Math.sqrt(KAP * t), thick = Math.min(LID, 1.163 * w); let m = 0; const n = 60;    // foot of the plate where heat reaches nine tenths
      for (const [a, b, r] of [[0, CO, RB], [CO, CO + DEPO, RM - DEPL], [CO + DEPO, 999, RM]]) for (let i = 0; i < n; i++) { const g = Math.max(0, Math.min(b, thick) - a) / n; m += g * r * (1 - ALPHA * TP * erf((a + (i + 0.5) * g) / w)); }
      const d = m / thick; return { kind: 'ocean', thick, crust: CO, density: d, excess: d - DEEP, heavy: d > DEEP, age: t };
    }
    const evenAge = (() => { let a = 1; while (!plate('ocean', a).heavy) a += 0.1; return a; })();    // Myr at which ocean floor weighs the same as the rock below: about 10 (published answers run from about 10 to over 40, and some say old floor is held up too)
    // The tank: two blocks of the same size, lowered in. share = how much of the block stands out of the hot rock; sinks at speed (km per Myr, 100 km block, stiff hot rock 1e21 Pa s: estimate)
    function tank(kind, age, size = 100) {
      const q = plate(kind, age), out = q.heavy ? 0 : 1 - q.density / DEEP; return { ...q, floats: !q.heavy, out: out * size, share: out, speed: q.heavy ? 2 / 9 * q.excess * 1000 * 9.8 * (size * 500) ** 2 / 1e21 * YR * 1e6 / 1000 : 0 };
    }
    const seaFloor = t => t < 20 ? 2.6 + 0.365 * Math.sqrt(t) : 5.651 - 2.473 * Math.exp(-0.0278 * t);    // km below the sea: Stein & Stein 1992
    const RATIO = RC / (3.3 - RC);                // km of root for every km that stands up: 6.0 (3.3 t/m3 for the rock round the root)
    const WET = 100;                              // km: where the sinking floor has given its water to the rock above, and that rock melts (volcanoes stand 65 to 130 km above it, mean about 105: Syracuse & Abers 2006)
    const FULL = 70;                              // km, thickest crust that holds: Tibet about 70. More push only widens it
    const BELT = 300, FLANK = 150;                // km: width that crumples at first: estimate
    const JAM = 900;                              // km of push between two continents before nothing gives any more: estimate (India has gone about 2,000 km since it met Asia, but much was taken up far away)
    function start(p) {
      const L = p.left || 'ocean', R = p.right || 'land', aL = p.age === undefined ? 100 : p.age, aR = p.age2 === undefined ? aL : p.age2;
      const S = { t: 0, d: 0, owed: 0, left: plate(L, aL), right: plate(R, aR), events: [], tally: { made: 0, lost: 0, past: 0 }, magma: 0, wet: 0, arcOn: false, jam: false, wetSince: -1 };
      // who goes under: neither if both are continents; the ocean floor if one is; the heavier (older) of two ocean floors; the one with the same age on the left
      S.under = L === 'land' && R === 'land' ? null : L === 'land' ? 'right' : R === 'land' ? 'left' : S.right.density > S.left.density + 1e-9 ? 'right' : 'left';
      S.tie = L === 'ocean' && R === 'ocean' && Math.abs(S.right.density - S.left.density) < 1e-9; const q = S.under && S[S.under];
      S.byItself = !!q && q.heavy;                // heavy enough to sink with nobody pushing
      S.dip = q ? 25 + 20 * smooth(-0.01, 0.015, q.excess) : null;    // degrees. Floor lighter than the rock below slides in flatter: estimate. Real slopes run from 10 to 80 degrees and do not follow age (Lallemand et al. 2005)
      return tell(S);
    }
    const RAD_B = 150;                            // km, radius of the bend: estimate
    // A point on top of the sinking floor, s km along it from the trench: [km from the trench, km down below the trench]
    function onSlab(S, s) { const a = S.dip * RAD, arc = RAD_B * a; if (s <= arc) { const q = s / RAD_B; return [RAD_B * Math.sin(q), RAD_B * (1 - Math.cos(q))]; } return [RAD_B * Math.sin(a) + (s - arc) * Math.cos(a), RAD_B * (1 - Math.cos(a)) + (s - arc) * Math.sin(a)]; }
    const reach = (S, z) => { const a = S.dip * RAD, z1 = RAD_B * (1 - Math.cos(a)); return z <= z1 ? RAD_B * Math.acos(1 - z / RAD_B) : RAD_B * a + (z - z1) / Math.sin(a); };   // km along the floor to get z km down
    const TICK = 1;                               // km of push
    const PACK = 80, YIELD = 0.5;                 // km: width of the volcano line; km2 of new crust in the cut for every km of wet floor that goes under: estimate (about 25 km3 a Myr for each km of the line at 50 mm a year)
    const CREEP = 0.02;                           // share of the push the edge of the top plate takes up by crumpling: estimate
    const RISE = 1;                               // Myr for melt to reach the top: estimate
    /* p: push (km, how far), speed (mm a year), water (true or false), read at any time */
    function step(S, p, dt) {
      const v = clamp(p.speed === undefined ? 50 : p.speed, 0, 200), max = S.under ? 1500 : JAM, want = p.push === undefined ? 1500 : p.push, goal = clamp(want, 0, max); S.water = p.water !== false && p.water !== 'no'; S.v = v; S.goal = goal; S.owed += Math.max(0, dt); let g = 0;
      while (S.owed > 1e-12 && g++ < 1e6) {
        const room = goal - S.d, move = room > 1e-9 && v > 0; let h = move ? Math.min(TICK, room) / v : 0.1; if (S.owed < h - 1e-12) break; S.owed -= h; tick(S, move ? Math.min(TICK, room) : 0, h); }
      S.jam = !S.under && want > JAM - 1e-9 && S.d >= JAM - 1e-9; if (S.jam) say(S, 'jam', 'neither plate will sink, and the crust is as thick as rock can hold');
      return tell(S);
    }
    function tick(S, q, h) {
      S.t += h; S.d += q; if (!S.under) return;
      S.tally.lost = S.d; const deep = reach(S, WET) <= S.d;
      if (deep && S.water && q > 0) { S.wet = Math.min(2 * RISE, S.wet + h); if (S.wet > RISE) S.magma += YIELD * q; }        // melt is made only while wet floor is going down
      else if (!S.water || q <= 0) S.wet = Math.max(0, S.wet - h);
    }
    function run(p) { const S = start(p), v = clamp(p.speed === undefined ? 50 : p.speed, 0, 200), max = S.under ? 1500 : JAM, goal = clamp(p.push === undefined ? 1500 : p.push, 0, max); if (v > 0) { let left = goal; S.water = p.water !== false && p.water !== 'no'; while (left > 1e-9) { const q = Math.min(TICK, left); tick(S, q, q / v); left = goal - S.d; } } S.v = v; return step(S, p, 0); }
    // Extra crust (km) x km from the middle of a belt that holds `area` km2 of it: a peak, then, once full, a flat top that widens
    function pile(area, x, cap, flank) { const top = Math.min(cap, area / flank), flat = top < cap ? 0 : Math.max(0, area / cap - flank); return top * clamp(1 - (Math.abs(x) - flat / 2) / flank, 0, 1); }
    function tell(S) {
      const q = S.under && S[S.under], topSide = S.under === 'left' ? 'right' : 'left', top = S.under ? S[topSide] : null; S.top = top ? topSide : null;
      S.arcOn = !!q && S.wet > RISE; S.slab = q ? S.d : 0; S.tip = q ? onSlab(S, S.d) : null;
      S.arcAt = q ? onSlab(S, reach(S, WET))[0] : null;        // km from the trench to the volcano line, when there is one
      S.floor = q ? seaFloor(q.age) : 0;                       // km below the sea
      S.trench = q ? S.floor + (1.5 + 3 * smooth(0, 120, q.age)) * (1 - Math.exp(-S.d / 60)) : 0;    // km below the sea: extra depth over the open floor grows with age (Hilde & Uyeda 1983); its size is an estimate
      S.belt = S.under ? CREEP * S.d * (top.kind === 'land' ? CL : CO) + S.magma : S.d * CL;  // km2 of extra crust in the cut
      const land = !top || top.kind === 'land'; S.landTop = land; S.flank = S.under ? PACK : BELT; S.cap = land ? FULL - CL : 40;
      S.extra = pile(S.belt, 0, S.cap, S.flank);                                           // km of extra crust at the middle of the belt
      S.crust = (land ? CL : CO) + S.extra; S.lift = land ? S.extra / (1 + RATIO) : S.extra * (3.3 - RB) / (3.3 - RW); S.root = S.extra - S.lift;
      S.cone = land ? 0 : 5 * (1 - Math.exp(-S.magma / 200));  // km, how high single volcanoes pile up on their ridge in the sea: estimate
      S.peak = land ? 0.3 + S.lift : wetTop(-seaFloor(top.age) + S.lift) + S.cone;        // km above the sea (land starts at 0.3)
      S.islands = !land && S.peak > 0; S.wide = S.extra < S.cap - 1e-9 ? 2 * S.flank : S.belt / S.cap + S.flank;
      if (q && S.d > 5) say(S, 'trench', 'the ' + (S.tie ? 'left floor (both are the same age, so either could)' : S.byItself ? 'floor is heavier for its size than the hot rock below, and bends down' : 'young floor is not heavy enough to sink by itself; the push slides it under')); if (S.arcOn) say(S, 'volcanoes', 'water from the sinking floor, 100 km down, lets the hot rock above it melt'); if (S.magma > 0 && !S.arcOn) say(S, 'dry', S.water ? 'nothing slides down any more' : 'no more water goes down');
      if (!q && S.d > 5) say(S, 'folds', 'both plates float, so the crust crumples and thickens'); return S;
    }
    const wetTop = y => y <= 0 ? y : y * (3.3 - RW) / 3.3;                                    // above the sea the push of the water is gone
    // Height above the sea (km), x km from the trench (or from the seam) towards the top plate; and depth of the foot of the crust
    function groundAt(S, x) {
      if (!S.under) { const e = pile(S.belt, x, S.cap, S.flank); return 0.3 + e / (1 + RATIO); }
      if (x < 0) return -S.floor - (S.trench - S.floor) * Math.exp(x / 30); const land = S.landTop, base = land ? 0.3 : -seaFloor(S[S.top].age), e = pile(S.belt, x - S.arcAt, S.cap, S.flank), y = land ? base + e / (1 + RATIO) : wetTop(base + e * (3.3 - RB) / (3.3 - RW)); return y + (-S.trench - y) * Math.exp(-x / 30);
    }
    function footAt(S, x) { if (!S.under) return 35 - 0.3 + pile(S.belt, x, S.cap, S.flank) * RATIO / (1 + RATIO); if (x < 0) return -groundAt(S, x) + CO; const e = pile(S.belt, x - S.arcAt, S.cap, S.flank); return S.landTop ? 35 - 0.3 + e * RATIO / (1 + RATIO) : seaFloor(S[S.top].age) + CO + e - e * (3.3 - RB) / (3.3 - RW); }
    /* How cold the sinking floor stays. n = km below its top (negative: in the hot rock above), s = km along it from the trench.
       The cold skin it had at the trench spreads into the hot rock on both sides for the time it has been down */
    const U = (() => { const NX = 81, NT = 33, G = []; for (let j = 0; j < NT; j++) { const tau = 0.12 * j, row = []; for (let i = 0; i < NX; i++) { const x = -3 + 0.075 * i; if (!j) { row.push(x < 0 ? 0 : 1 - erf(x)); continue; } let s = 0; const w = Math.sqrt(tau); for (let k = 0; k < 160; k++) { const m = (k + 0.5) * 0.025; s += (1 - erf(m)) * Math.exp(-((x - m) ** 2) / tau) * 0.025; } row.push(s / w / Math.sqrt(Math.PI)); } G.push(row); }
      return (x, tau) => { const f = clamp((x + 3) / 0.075, 0, NX - 1.001), g = clamp(tau / 0.12, 0, NT - 1.001), i = Math.floor(f), j = Math.floor(g), a = f - i, b = g - j; return (G[j][i] * (1 - a) + G[j][i + 1] * a) * (1 - b) + (G[j + 1][i] * (1 - a) + G[j + 1][i + 1] * a) * b; }; })();
    const cold = (age, v, n, s) => TP * (1 - U(n / (2 * Math.sqrt(KAP * age)), s / Math.max(v, 1) / age));    // C, squeeze heating left out
    const coldest = (age, v, s) => { let m = 1e9; for (let n = 0; n <= 100; n += 2) m = Math.min(m, cold(age, v, n, s)); return m; };
    const table = () => [['ocean', 'land'], ['ocean', 'ocean'], ['land', 'land']].map(([l, r]) => { const S = run({ left: l, right: r, age: 100, age2: 40, push: 800, speed: 50 }); return { left: l, right: r, trench: S.trench, volcanoes: S.arcOn, peak: S.peak, crust: S.crust }; }).concat([{ left: 'sliding past', right: '', trench: 0, volcanoes: false, peak: 0.3, crust: 35 }]);
    return { DEEP, RATIO, WET, FULL, JAM, evenAge, plate, tank, seaFloor, start, step, run, onSlab, reach, groundAt, footAt, cold, coldest, table };
  })();

  /* ================= 3. TRANSFORM =================
     200 km of ground cut by a fault, stuck down to `lock` km, sliding freely below. Far edges move all the time; near the fault the ground bends
     instead: a sheet of rock cut below the stuck part (Savage & Burford 1973). In this set-up time is in years, ground in metres, x in km from the fault. */
  const tra = (function () {
    const HALF = 100, VARY = 0.3, FAST = 3, PER = 60;      // km each side; grip changes by up to 30 % from one time to the next: estimate; km/s, speed of the tear (Heaton 1990: about 2 to 3); km of fault torn for each metre of slip: estimate (1857: about 360 km, 1906: about 470 km)
    const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
    // metres of bend the fault holds before it lets go, time number k. No clock: it depends on the rock, a little different each time
    const holds = (p, k) => p.grip > 0 ? p.grip * (1 + VARY * (2 * hash(Math.round((p.seed || 1) * 7919), k + 1) - 1)) : 0;
    function start(p) { const S = { t: 0, d: 0, bend: 0, slipped: 0, crept: 0, quakes: [], events: [], tally: { made: 0, lost: 0, past: 0 }, seed: p.seed || 1 }; S.lock = clamp(p.lock === undefined ? 15 : p.lock, 5, 20); return tell(S, p); }
    /* p: speed (mm a year between the far edges), grip (metres of bend it holds; 0 = greased), lock (km), seed. dt in years */
    function step(S, p, dt) {
      const v = clamp(p.speed === undefined ? 35 : p.speed, 0, 100) / 1000, grip = p.grip === undefined ? 6 : p.grip, P = { grip, seed: S.seed }; S.lock = clamp(p.lock === undefined ? 15 : p.lock, 5, 20);
      let left = Math.max(0, dt), g = 0;
      while (left > 0 && g++ < 1e5) {
        if (!(grip > 0)) { S.crept += v * left + S.bend; S.bend = 0; S.t += left; break; }       // greased: it slides a little every day, right here
        const k = S.quakes.length, top = holds(P, k), need = Math.max(0, top - S.bend), h = v > 0 ? need / v : Infinity;
        if (h > left) { S.bend += v * left; S.t += left; break; }
        S.t += h; left -= h; const slip = S.bend + need; S.quakes.push({ t: S.t, slip, length: slip * PER, seconds: slip * PER / FAST, jump1: slip * (0.5 - Math.atan(1 / S.lock) / Math.PI), jump100: slip * (0.5 - Math.atan(HALF / S.lock) / Math.PI) }); S.slipped += slip; S.bend = 0;
      }
      return tell(S, p);
    }
    const run = p => step(start(p), p, p.years === undefined ? 150 : p.years);
    function tell(S, p) {
      S.v = p.speed === undefined ? 35 : p.speed; S.greased = !((p.grip === undefined ? 6 : p.grip) > 0); S.moved = S.slipped + S.crept + S.bend; S.tally.past = S.moved / 1000; S.d = S.moved;
      S.creek = S.slipped + S.crept;                         // m, how far a creek across the line is now cut and shifted, right at the fault
      S.strain = S.bend / (Math.PI * S.lock * 1000);         // bend stored at the fault, as metres sideways for every metre across
      S.row = S.creek > 1e-9 ? S.bend > 1e-9 ? 'cut and bent' : 'cut' : S.bend > 1e-9 ? 'bent' : 'straight'; return S;
    }
    // metres a post x km from the fault has moved along it (+ on one side, - on the other), since the row was planted
    const share = (S, x) => Math.atan(x / S.lock) / Math.PI;
    const post = (S, x) => (x < 0 ? -1 : 1) * S.creek / 2 + S.bend * share(S, x);
    // the same post while a quake runs: f = 0 before it lets go, 1 when done. q = the quake, S = the state just after it
    const during = (S, q, x, f) => (x < 0 ? -1 : 1) * ((S.creek - q.slip) / 2 + q.slip * f / 2) + q.slip * (1 - f) * share(S, x);
    // bend stored in the rock x km across, z km down, 0 to 1 of the most at the top beside the fault: colour it by this
    function bendAt(x, z, lock) { const D = lock, a = D - z, b = D + z, f = u => u / (u * u + x * x + 0.25); return clamp(D / 2 * (Math.abs(f(a)) + f(b)), 0, 1.5); }
    return { HALF, start, step, run, post, during, bendAt, holds, rows: [1, 20, 100] };
  })();

  /* ================= 4. HAZARDS =================
     Real quakes only: 30 years of the U.S. Geological Survey catalogue (m5data.js). Nothing here is scattered by a random number.
     A depth that could not be measured is set by the catalogue to exactly 10, 33 or 35 km: those are flagged `standin`, are drawn as
     "depth not known" and are left out of every depth finding. */
  const haz = (function () {
    const KM = 6371, SIGN = []; for (let c = 35; c < 127; c++) if (c !== 92) SIGN.push(c); const VAL = new Uint8Array(128); SIGN.forEach((c, i) => { VAL[c] = i; });
    const vec = (lon, lat) => { const c = Math.cos(lat * RAD); return [c * Math.cos(lon * RAD), c * Math.sin(lon * RAD), Math.sin(lat * RAD)]; };
    const num = (s, i, n) => { let v = 0; for (let k = 0; k < n; k++) v = v * 91 + VAL[s.charCodeAt(i + k)]; return v; };
    const place = v => { const a = v % 1801; return [Math.floor(v / 1801) / 10 - 180, a / 10 - 90]; };
    function load(D) {
      const n = D.quakes.length / 6, H = { n, from: D.from, years: D.years, min: D.min, lon: new Float64Array(n), lat: new Float64Array(n), depth: new Float64Array(n), size: new Float64Array(n), when: new Float64Array(n), standin: new Uint8Array(n), xyz: new Float64Array(3 * n) };
      let m = 0; for (let i = 0; i < n; i++) { while (D.months[m + 1] <= i) m++; let v = num(D.quakes, i * 6, 6); H.standin[i] = v % 2; v = Math.floor(v / 2); H.size[i] = 5 + (v % 45) / 10; v = Math.floor(v / 45); H.depth[i] = v % 701; const q = place(Math.floor(v / 701)); H.lon[i] = q[0]; H.lat[i] = q[1]; H.when[i] = D.from + (m + (i - D.months[m] + 0.5) / (D.months[m + 1] - D.months[m])) / 12; const u = vec(q[0], q[1]); H.xyz.set(u, 3 * i); }
      H.volcanoes = []; for (let i = 0; i < D.volcanoes.length; i += 4) { const v = num(D.volcanoes, i, 4), q = place(Math.floor(v / 4)); H.volcanoes.push({ lon: q[0], lat: q[1], kind: ['together', 'apart', 'middle', ''][v % 4], v: vec(q[0], q[1]) }); }
      // edges: a, b = the two plates; kind; under = the plate whose floor goes down, or null
      H.edges = D.edges.map(s => { const pts = []; for (let i = 6; i < s.length; i += 4) pts.push(place(num(s, i, 4))); const a = s.slice(0, 2), b = s.slice(2, 4); return { v: pts.map(q => vec(q[0], q[1])), a, b, kind: ['apart', 'past', 'together'][+s[4]], under: s[5] === '1' ? a : s[5] === '2' ? b : null, pts }; });
      return H;
    }
    /* The knife. c: lon, lat (middle of the cut), dir (degrees from north, the way the cut runs; + along is that way), width and length in km, min size, from and to (years).
       Gives every quake inside: x (km along the cut), off (km to the side), depth, size, when, standin; the volcanoes; the edges it crosses */
    function frame(c) { const o = vec(c.lon, c.lat), lo = c.lon * RAD, la = c.lat * RAD, E = [-Math.sin(lo), Math.cos(lo), 0], N = [-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)], s = Math.sin(c.dir * RAD), k = Math.cos(c.dir * RAD), a = E.map((e, i) => e * s + N[i] * k), b = E.map((e, i) => e * k - N[i] * s); return { o, a, b }; }
    const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], where = (f, v) => [KM * Math.atan2(dot(v, f.a), dot(v, f.o)), KM * Math.asin(clamp(dot(v, f.b), -1, 1))];
    function slice(H, c) {
      const f = frame(c), w = (c.width === undefined ? 200 : c.width) / 2, L = (c.length === undefined ? 1000 : c.length) / 2, min = (c.min || 5) - 0.01, t0 = c.from === undefined ? H.from : c.from, t1 = c.to === undefined ? H.from + H.years : c.to, R = { quakes: [], volcanoes: [], crossings: [], length: 2 * L, width: 2 * w }, X = H.xyz, lim = Math.cos(Math.min(3.1, Math.hypot(w, L) / KM));
      const [o0, o1, o2] = f.o, n = H.n; for (let i = 0, j = 0; i < n; i++, j += 3) { const x = X[j], y = X[j + 1], z = X[j + 2]; if (x * o0 + y * o1 + z * o2 < lim || H.size[i] < min || H.when[i] < t0 || H.when[i] >= t1) continue; const q = where(f, [x, y, z]); if (Math.abs(q[1]) <= w && Math.abs(q[0]) <= L) R.quakes.push({ x: q[0], off: q[1], depth: H.depth[i], size: H.size[i], when: H.when[i], standin: !!H.standin[i], i }); }
      for (const v of H.volcanoes) { if (dot(v.v, f.o) < lim) continue; const q = where(f, v.v); if (Math.abs(q[1]) <= w && Math.abs(q[0]) <= L) R.volcanoes.push({ x: q[0], off: q[1], kind: v.kind }); }
      for (const e of H.edges) for (let i = 1; i < e.pts.length; i++) { const u = e.v[i - 1]; if (dot(u, f.o) < lim - 0.05) continue; const p = where(f, u), q = where(f, e.v[i]); if (p[1] * q[1] <= 0 && Math.abs(p[1] - q[1]) > 1e-9) { const x = p[0] + (q[0] - p[0]) * p[1] / (p[1] - q[1]); if (Math.abs(x) <= L) R.crossings.push({ x, kind: e.kind, under: e.under, a: e.a, b: e.b }); } }
      return read(R);
    }
    const mid = a => { if (!a.length) return null; const b = a.slice().sort((p, q) => p - q), n = b.length; return n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2; };
    /* What the slice shows, worked out from its quakes: shape = 'empty' (too few), 'thin' (all near the top), 'sheet' (a slope going down), 'blur' (deep, but no slope: a cut along the edge) */
    function read(R) {
      const all = R.quakes, Q = all.filter(q => !q.standin), D = Q.filter(q => q.depth >= 70); R.n = all.length; R.unknown = all.length ? 1 - Q.length / all.length : 0; R.deepest = Q.reduce((m, q) => Math.max(m, q.depth), 0); R.middle = mid(Q.map(q => q.depth));
      R.deepShare = R.n ? all.filter(q => q.depth >= 300).length / R.n : 0; R.shallowShare = R.n ? all.filter(q => q.depth < 70).length / R.n : 0; R.slope = null; R.toward = 0; R.line = null; let r = 0;
      if (D.length >= 8) { // best straight line through the quakes over 70 km down, every 50 km of depth counting the same
        const B = new Map(); D.forEach(q => { const k = Math.floor(q.depth / 50); if (!B.has(k)) B.set(k, []); B.get(k).push(q.x); }); const P = [...B].filter(([, a]) => a.length >= 2).map(([k, a]) => [mid(a), k * 50 + 25, mid(a.map(x => Math.abs(x - mid(a))))]);
        if (P.length >= 3) { const n = P.length, mx = P.reduce((s, p) => s + p[0], 0) / n, md = P.reduce((s, p) => s + p[1], 0) / n, xx = P.reduce((s, p) => s + (p[0] - mx) ** 2, 0), dd = P.reduce((s, p) => s + (p[1] - md) ** 2, 0), xd = P.reduce((s, p) => s + (p[0] - mx) * (p[1] - md), 0); r = Math.abs(xd) / Math.sqrt(xx * dd || 1); R.scatter = P.reduce((s, p) => s + p[2], 0) / n; const g = xd / dd; R.slope = Math.atan2(1, Math.abs(g)) / RAD; R.toward = Math.sign(g); R.line = { x: mx, depth: md, perKm: g, from: P.reduce((m, p) => Math.min(m, p[1]), 999), to: P.reduce((m, p) => Math.max(m, p[1]), 0) }; }
      }
      R.straight = r; R.measured = Q.length; R.overall = null; { const t = R.crossings.filter(e => e.under && R.line).map(e => ({ d: (R.line.x + (R.line.to - R.line.depth) * R.line.perKm - e.x) * R.toward, x: e.x })).filter(e => e.d > 0).sort((p, q) => q.d - p.d)[0]; if (t) { R.trench = t.x; R.overall = Math.atan2(R.line.to, t.d) / RAD; } }   // slope from the trench to the foot of the sheet
      R.shape = R.n < 12 ? 'empty' : D.length < 8 || R.line === null || R.deepest < 100 ? 'thin' : r > 0.8 && R.scatter < 45 && R.slope < 82 ? 'sheet' : 'blur'; return R;
    }
    // Middle depth against distance from the trench (or any line in the cut), in steps
    function byDistance(R, x0, toward, wide = 100, n = 6) { const o = []; for (let i = 0; i < n; i++) { const a = R.quakes.filter(q => !q.standin && (q.x - x0) * toward >= i * wide && (q.x - x0) * toward < (i + 1) * wide); o.push({ from: i * wide, to: (i + 1) * wide, n: a.length, depth: mid(a.map(q => q.depth)) }); } return o; }
    // Ready cuts. All shares and slopes are read from the quakes, not written here
    const CUTS = {
      tonga: { lon: -177, lat: -21, dir: 113, width: 400, length: 1100 }, japan: { lon: 138.5, lat: 40, dir: 100, width: 400, length: 1300 }, chile: { lon: -67.5, lat: -22, dir: 80, width: 400, length: 1300 },
      atlantic: { lon: -16.5, lat: 0.3, dir: 100, width: 400, length: 800 }, california: { lon: -120, lat: 36, dir: 50, width: 400, length: 600 }, himalaya: { lon: 85, lat: 28, dir: 10, width: 400, length: 800 }, middle: { lon: -100, lat: 45, dir: 90, width: 400, length: 1000 }, along: { lon: -178, lat: -21, dir: 23, width: 400, length: 1100 }
    };
    /* Paint a tenth of the Earth: cells of equal area (bands of latitude cut into pieces about 2 degrees wide, 10,267 in all or near it) */
    const BAND = 2, ROWS = []; { let k = 0; for (let j = 0; j < 180 / BAND; j++) { const a = Math.sin((j * BAND - 90) * RAD), b = Math.sin(((j + 1) * BAND - 90) * RAD), n = Math.max(1, Math.round((b - a) * 2 * Math.PI / (BAND * RAD) ** 2)); ROWS.push([k, n]); k += n; } ROWS.total = k; }
    const cellOf = (lon, lat) => { const j = clamp(Math.floor((lat + 90) / BAND), 0, ROWS.length - 1), [k, n] = ROWS[j]; return k + Math.floor((((lon + 180) % 360 + 360) % 360) / 360 * n) % n; };
    const middleOf = c => { let j = ROWS.length - 1; while (ROWS[j][0] > c) j--; const [k, n] = ROWS[j]; return [(c - k + 0.5) / n * 360 - 180, (j + 0.5) * BAND - 90, 360 / n, BAND]; };
    function counts(H, c, near) { const a = new Float64Array(ROWS.total); let n = 0; for (let i = 0; i < H.n; i++) if (H.size[i] >= (c.min || 6) - 0.01 && H.when[i] >= c.from && H.when[i] < c.to) { const x = H.lon[i], y = H.lat[i]; a[cellOf(x, y)]++; n++; if (near) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) if (j || k) a[cellOf(x + k * BAND / Math.max(0.1, Math.cos(y * RAD)), clamp(y + j * BAND, -89.9, 89.9))] += 0.05; } a.n = n; return a; }
    const busiest = (H, c, share = 0.1) => { const a = counts(H, c, true);   /* a quake counts a little for the cells round it too */ return new Set([...a.keys()].sort((p, q) => a[q] - a[p] || p - q).slice(0, Math.round(share * ROWS.total))); };   // the busiest cells in years from..to
    function caught(H, cells, c) { const a = counts(H, c); let s = 0; for (const k of cells) s += a[k]; return { share: a.n ? s / a.n : 0, n: a.n, area: cells.size / ROWS.total }; }
    const HOLE = 12.3;                            // km, deepest hole drilled: Kola
    return { load, slice, read, byDistance, CUTS, ROWS, cellOf, middleOf, busiest, caught, HOLE, vec };
  })();

  /* ================= 5. MAP =================
     An edge is made by movement, not by a name. At every stretch the movement of one plate as seen from the other is split in two:
     `across` (mm a year, + opens, - closes) and `along`. The larger part gives the kind. */
  const map = (function () {
    const STILL = 1;                              // mm a year: less than this and nothing happens that anyone could map: estimate
    // kind from the two parts. slant: the smaller part is more than half the larger one, so the edge plainly does both
    function kindOf(across, along) { const a = Math.abs(across), b = Math.abs(along), big = Math.max(a, b); return { kind: big < STILL ? 'nothing' : a >= b ? across > 0 ? 'apart' : 'together' : 'past', slant: big >= STILL && Math.min(a, b) > big / 2 }; }
    /* THE TABLE. One stiff plate about 2,000 km wide with a crooked edge, set into four neighbours. Corners in km, x east, y north, going round clockwise.
       next = what lies on the other side: land or ocean floor. The plate itself is ocean floor */
    const CORNERS = [[-1000, 500], [-420, 860], [160, 700], [520, 960], [1000, 620], [860, 120], [1040, -420], [420, -820], [-180, -640], [-640, -900], [-1060, -360], [-880, 80]];
    const NEXT = ['land', 'land', 'ocean', 'ocean', 'ocean', 'land', 'land', 'ocean', 'ocean', 'land', 'land', 'ocean'], WHO = [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3];
    /* p: dir (degrees from north, the way the plate is pushed), speed (mm a year), turn ({ i: degrees }, stretches turned by the student about their own middle),
       others (four neighbours, each [mm a year east, north]; still if left out). Speeds may be changed while it runs */
    function outline(turn) { const C = CORNERS.map(q => q.slice()); for (const k in turn || {}) { const i = +k, j = (i + 1) % C.length, a = -clamp(turn[k], -60, 60) * RAD, mx = (C[i][0] + C[j][0]) / 2, my = (C[i][1] + C[j][1]) / 2, c = Math.cos(a), s = Math.sin(a); for (const q of [C[i], C[j]]) { const x = q[0] - mx, y = q[1] - my; q[0] = mx + x * c - y * s; q[1] = my + x * s + y * c; } } return C; }
    function stretches(p) {
      const C = outline(p.turn), v = p.speed === undefined ? 50 : p.speed, a = (p.dir || 0) * RAD, ve = v * Math.sin(a), vn = v * Math.cos(a);
      return C.map((q, i) => { const r = C[(i + 1) % C.length], dx = r[0] - q[0], dy = r[1] - q[1], len = Math.hypot(dx, dy), tx = dx / len, ty = dy / len, nx = -ty, ny = tx;    // clockwise, so the outward side is on the left
        const o = (p.others || [])[WHO[i]] || [0, 0], e = ve - o[0], n = vn - o[1], out = e * nx + n * ny, along = e * tx + n * ty, k = kindOf(-out, along);
        return { i, from: q, to: r, mid: [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], len, out: [nx, ny], way: ((Math.atan2(tx, ty) / RAD) + 360) % 360, next: NEXT[i], who: WHO[i], across: -out, along, mm: Math.hypot(e, n), kind: k.kind, slant: k.slant,
          under: k.kind === 'together' ? (NEXT[i] === 'land' ? 'plate' : 'next') : null, volcanoes: k.kind === 'together' ? (NEXT[i] === 'land' ? 'next' : 'plate') : k.kind === 'apart' ? 'edge' : null }; });   // against land the plate's sea floor goes under; against older ocean floor that floor does
    }
    function start(p) { const S = { t: 0, d: 0, events: [], tally: { made: 0, lost: 0, past: 0 }, rows: [] }; return tell(S, p, 0); }
    function step(S, p, dt) { return tell(S, p, Math.max(0, dt)); }
    function tell(S, p, dt) {                      // rows[i]: opened, closed, slid (km so far) at each stretch
      const L = stretches(p); S.t += dt; S.d += (p.speed === undefined ? 50 : p.speed) * dt; let made = 0, lost = 0, past = 0;
      S.rows = L.map((s, i) => { const o = S.rows[i] || { opened: 0, closed: 0, slid: 0 }, r = { ...s, opened: o.opened + Math.max(0, s.across) * dt, closed: o.closed + Math.max(0, -s.across) * dt, slid: o.slid + s.along * dt }; made += r.opened * s.len; lost += r.closed * s.len; past += Math.abs(r.slid) * s.len; return r; });
      S.tally = { made, lost, past }; S.kinds = [...new Set(L.map(s => s.kind))]; return S;            // here in km2 of ground
    }
    const run = p => step(start(p), p, p.years === undefined ? 5 : p.years);
    /* THE REAL EDGE. Turning rates, thousandths of an arc second a year about the x, y, z axes: the ones 7E-4 uses (ITRF2014, Altamimi et al. 2017).
       Small plates have no stations enough of their own there: their movement against the Pacific plate is taken from NNR-MORVEL56 (Argus, Gordon & DeMets 2011) and added to it */
    const SPIN = { AN: [-0.248, -0.324, 0.675], AU: [1.51, 1.182, 1.215], NZ: [-0.333, -1.544, 1.623], NA: [0.024, -0.694, -0.063], PA: [-0.409, 1.047, -2.169] };
    const POLE = { PA: [-63.58, 114.70, 0.651], JF: [-38.31, 60.04, 0.951], CO: [26.93, -124.31, 1.198], RI: [20.25, -107.29, 4.536], PS: [-46.02, -31.36, 0.910], MA: [11.05, 137.84, 1.306], KE: [39.99, 6.46, 2.347], TO: [25.87, 4.48, 8.942], OK: [30.30, -92.28, 0.229] };   // lat, lon, degrees per Myr
    const NAME = { AN: 'Antarctica', AU: 'Australia', NZ: 'Nazca', NA: 'North America', PA: 'Pacific', JF: 'Juan de Fuca', CO: 'Cocos', RI: 'Rivera', PS: 'Philippine Sea', MA: 'Mariana', KE: 'Kermadec', TO: 'Tonga', OK: 'Okhotsk' };
    const spin = {}; { const pole = k => haz.vec(POLE[k][1], POLE[k][0]).map(x => x * POLE[k][2] * 3.6), pa = pole('PA'); for (const k in SPIN) spin[k] = SPIN[k]; for (const k in POLE) if (!spin[k]) spin[k] = pole(k).map((x, i) => x - pa[i] + SPIN.PA[i]); }   // 1 degree per Myr = 3.6 thousandths of an arc second a year
    // movement of plate a as seen from plate b at a place: mm a year east and north, speed, and the way it goes (degrees from north)
    function speed(lon, lat, a, b) { const v = haz.vec(lon, lat), w = spin[a].map((x, i) => (x - (b ? spin[b][i] : 0)) / 1000 / 3600 * RAD * 6371e6), u = [w[1] * v[2] - w[2] * v[1], w[2] * v[0] - w[0] * v[2], w[0] * v[1] - w[1] * v[0]], o = lon * RAD, l = lat * RAD, east = -Math.sin(o) * u[0] + Math.cos(o) * u[1], north = -Math.sin(l) * (Math.cos(o) * u[0] + Math.sin(o) * u[1]) + Math.cos(l) * u[2]; return { east, north, mm: Math.hypot(east, north), toward: (Math.atan2(east, north) / RAD + 360) % 360 }; }
    /* The two parts of the movement of plate a against b, at a place on an edge that runs `way` degrees from north, with a on the side `side` (+1: on the right hand when looking that way) */
    function parts(lon, lat, a, b, way, side) { const s = speed(lon, lat, a, b), w = way * RAD, along = s.east * Math.sin(w) + s.north * Math.cos(w), right = s.east * Math.cos(w) - s.north * Math.sin(w), across = right * side; return { across, along, mm: s.mm, toward: s.toward, ...kindOf(across, along) }; }
    /* The edge from Mexico to the end of the Aleutians, stretch by stretch: a place on it and the way it runs there (read from Bird 2003), the two plates, the Pacific (or Juan de Fuca) side */
    const REAL = [
      { name: 'Gulf of California', lon: -109.5, lat: 25.3, way: 30, a: 'PA', b: 'NA', side: -1, ask: true, note: 'one of the short pieces that open; longer sliding pieces join them like stairs' },
      { name: 'southern California', lon: -116.5, lat: 33.8, way: 312, a: 'PA', b: 'NA', side: -1, ask: true },
      { name: 'central California', lon: -120.6, lat: 36.1, way: 319, a: 'PA', b: 'NA', side: -1, ask: true },
      { name: 'Oregon and Washington', lon: -125.1, lat: 45, way: 0, a: 'JF', b: 'NA', side: -1, ask: false, note: 'another plate: Juan de Fuca' },
      { name: 'Juan de Fuca ridge', lon: -129.5, lat: 46, way: 20, a: 'PA', b: 'JF', side: -1, ask: false, note: 'another plate: Juan de Fuca' },
      { name: 'off western Canada', lon: -133, lat: 53.2, way: 325, a: 'PA', b: 'NA', side: -1, ask: true },
      { name: 'southern Alaska', lon: -148, lat: 58, way: 235, a: 'PA', b: 'NA', side: -1, ask: true },
      { name: 'eastern Aleutians', lon: -165, lat: 53.4, way: 248, a: 'PA', b: 'NA', side: -1, ask: true },
      { name: 'western Aleutians', lon: 174, lat: 51.8, way: 291, a: 'PA', b: 'NA', side: -1, ask: true },
      { name: 'Mid Pacific rise', lon: -113, lat: -20, way: 15, a: 'PA', b: 'NZ', side: -1, ask: true },
      { name: 'Tonga', lon: -173.7, lat: -21, way: 23, a: 'PA', b: 'TO', side: 1, ask: true },
      { name: 'Kermadec', lon: -176.3, lat: -31, way: 18, a: 'PA', b: 'KE', side: 1, ask: true },
      { name: 'Japan', lon: 144, lat: 39, way: 8, a: 'PA', b: 'OK', side: 1, ask: true },
      { name: 'New Zealand, South Island', lon: 169.8, lat: -43.7, way: 55, a: 'PA', b: 'AU', side: 1, ask: true }
    ].map(s => ({ ...s, ...parts(s.lon, s.lat, s.a, s.b, s.way, s.side), plates: [NAME[s.a], NAME[s.b]] }));
    // The same stretches with the Pacific plate pushed another way by the student: dir and speed at the place itself, North America and the rest as they are
    const realWith = (dir, mm) => REAL.map(s => { if (s.a !== 'PA') return s; const o = speed(s.lon, s.lat, s.b), e = mm * Math.sin(dir * RAD) - o.east, n = mm * Math.cos(dir * RAD) - o.north, w = s.way * RAD, along = e * Math.sin(w) + n * Math.cos(w), across = (e * Math.cos(w) - n * Math.sin(w)) * s.side; return { ...s, across, along, mm: Math.hypot(e, n), toward: (Math.atan2(e, n) / RAD + 360) % 360, ...kindOf(across, along) }; });
    // Every small piece of the real edge between two plates, with its parts, from the packed edges (H.edges of haz.load)
    function pieces(H, a, b) { const o = []; for (const e of H.edges) { if (!((e.a === a && e.b === b) || (e.a === b && e.b === a))) continue; for (let i = 1; i < e.pts.length; i++) { const [x0, y0] = e.pts[i - 1], [x1, y1] = e.pts[i], lat = (y0 + y1) / 2, dx = (((x1 - x0 + 540) % 360) - 180) * Math.cos(lat * RAD), dy = y1 - y0, lon = x0 + (((x1 - x0 + 540) % 360) - 180) / 2; if (Math.abs(dx) + Math.abs(dy) < 1e-9) continue; const way = (Math.atan2(dx, dy) / RAD + 360) % 360; o.push({ lon, lat, km: Math.hypot(dx, dy) * 111.2, way, bird: e.kind, under: e.under, ...parts(lon, lat, e.a, e.b, way, -1) }); } } return o; }   // the first plate named lies on the left
    return { CORNERS, NEXT, WHO, STILL, kindOf, outline, stretches, start, step, run, spin, NAME, speed, parts, REAL, realWith, pieces };
  })();

  return { div, con, tra, haz, map, drawZ, undrawZ, DRAW_GLSL };
})();
  /* ============================================================
     2 · PUSH TWO PLATES TOGETHER
     ============================================================ */
  const CNW = 1.46, CND = 0.56, CKM = 1200, CDEEP = 230, CWAIT = 1.0, CU = CNW / CKM;
  const conP = p => ({ left: p.left, right: p.right, age: p.age, age2: p.age2, push: p.push, speed: p.pace, water: p.water === 'yes' });
  const cEX = p => p.tall === 'true' ? 1 : 6;
  const CNE = {}; const conEnd = p => { const k = JSON.stringify(conP(p)); return CNE[k] || (CNE[k] = M5.con.run(conP(p))); };
  function conSetup(S) { S.con = M5.con.start(conP(S.p)); S.hist = [[0, S.con.peak, S.con.trench, S.con.crust]]; S.gridAt = null; S.dunk = 0; S.arcU = 0; }
  function conStep(S, dt) {
    const p = S.p, C = S.con; S.dunk = clamp(S.dunk + (p.tank === 'in' ? dt / 1.6 : -dt / 1.2), 0, 6); if (S.ta < CWAIT) return; const room = p.push - C.d, v = 38 / p.pace; M5.con.step(C, conP(p), room > 1e-6 && p.pace > 0 ? Math.min(dt * v, Math.max(1e-6, room / p.pace)) : dt * 0.3); S.pace = v; S.arcU += clamp((C.arcOn ? 1 : 0) - S.arcU, -dt * 0.6, dt * 0.35);
    const h = S.hist[S.hist.length - 1]; if (C.d - h[0] > 6) S.hist.push([C.d, C.peak, C.trench, C.crust]);
  }
  /* km from the middle of the picture to a place x km from the trench (or the seam); the top plate always lies on the side it was put on */
  const conSide = C => C.under === 'right' ? -1 : 1, TRX = -150, toX = (C, x) => C.under ? conSide(C) * (x + TRX) : x;
  function fillCon(E, S) {
    const C = S.con, n = E.NX, A = E.C, sd = conSide(C); for (let i = 0; i < n; i++) { const X = (i / (n - 1) - 0.5) * CKM, x = C.under ? X * sd - TRX : X, k = i * 4, k2 = (n + i) * 4, y = M5.con.groundAt(C, x), f = M5.con.footAt(C, x); let kind, age = 0; if (C.under) { const top = C[C.top]; kind = x < 0 ? 1 : top.kind === 'land' ? 0 : 1; age = 20; if (x >= 0 && kind === 0) kind = smooth(12, 4, x) * 0.0; } else kind = 0;
      A[k] = y; A[k + 1] = -f; A[k + 2] = kind; A[k + 3] = kind ? 30 : 0; A[k2] = X; A[k2 + 1] = 0; const land = kind < 0.5; A[k2 + 2] = land ? clamp(((C.under ? y - 0.3 : y - 0.3)) / 2.6, 0, 1.2) : 0; A[k2 + 3] = 0; }
  }
  function heatCon(E, S) {
    const C = S.con, nx = E.GX, nz = E.GZ, G = E.G, sd = conSide(C), q = C.under && C[C.under], top = C.under ? C[C.top] : C.left, tz = (kind, age, dep) => kind === 'land' ? 1350 * Math.min(1, dep / 125) : 1350 * Math.min(1, 1.0 * erf5(dep / (2 * Math.sqrt(31.5 * Math.max(1, age))))), P = []; if (q && C.d > 4) for (let s = 0; s <= C.d; s += Math.min(6, C.d / 3)) { const [a, b] = M5.con.onSlab(C, s); P.push([a, b, s]); } const LIM = q ? q.thick : 0, wedge = C.arcAt;
    for (let i = 0; i < nx; i++) { const X = (i / (nx - 1) - 0.5) * CKM, x = C.under ? X * sd - TRX : X, surf = -M5.con.groundAt(C, x); for (let j = 0; j < nz; j++) { const dep = j / (nz - 1) * CDEEP, k = (j * nx + i) * 4; let T, n = -999, s0 = 0, on = 0; if (x < 0 && q) { n = dep - surf; T = tz('ocean', q.age, Math.max(0, n)); on = 0; }
      else { T = tz(top.kind, top.age || 40, Math.max(0, dep - surf)); if (q) { let b = 1e9, m = null; const dz = dep - C.trench; for (let r = 0; r < P.length; r++) { const u = x - P[r][0], w = dz - P[r][1], d2 = u * u + w * w; if (d2 < b) { b = d2; m = r; } } if (m != null) { const a = P[m], c = P[Math.min(P.length - 1, m + 1)], e = P[Math.max(0, m - 1)], tx = c[0] - e[0], ty = c[1] - e[1], l = Math.hypot(tx, ty) || 1, u = x - a[0], w = dz - a[1], nn = (w * tx - u * ty) / l, al = (u * tx + w * ty) / l, tip = m === P.length - 1 ? al : 0; s0 = a[2] + al; if (tip < 6) { n = nn; if (nn > -40 && nn < LIM + 30) { const c1 = M5.con.cold(q.age, S.p.pace, nn, s0); T = nn < 0 ? Math.min(T, c1 + 0) : Math.min(1350, c1); } if (nn >= -1 && nn < 9) on = 1; } } } }
      G[k] = T; G[k + 1] = n; G[k + 2] = on; G[k + 3] = C.arcOn && C.under && x > 0 && n < 0 && n > -45 && dep > 82 && dep < 122 ? 0.10 * smooth(-45, -8, n) : 0; } }
  }
  const erf5 = x => { const t = 1 / (1 + 0.3275911 * x); return 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); };
  const PLN = { ocean: 'sea floor', land: 'continent' }, plateSay = (p, side) => (side === 'left' ? p.left : p.right) === 'land' ? 'a continent' : 'sea floor, ' + (side === 'left' ? p.age : p.age2) + ' million years old';
  const TNK = { x: 0.50, y: -CND / 2 - 0.13, z: -0.62, w: 0.42, h: 0.26 };
  function drawConvergent(S, g) { S.stageNar = g.w < kit().NARROW;
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, C = S.con, nar = g.w < K0.NARROW, ex = cEX(p), Z = y => M5.drawZ(y, ex) * CU, yF = -CND / 2 - 0.004, going = p.push - C.d > 1 && S.ta > CWAIT;
    const sc = G.scene(S, 'convergent' + nar, K => {
      const T = K.T, sky = K.sky({ elevation: 36, azimuth: 225, clouds: 0, haze: 0.45 }), back = A.backdrop(K, { top: '#C9DFEE', mid: '#8FB4CF', low: '#53718A' }); sky.sun(36, 225); void back;
      const E = A.cutEarth(K, { w: CNW, d: CND, deep: CDEEP, glsl: M5.DRAW_GLSL, drawZ: M5.drawZ, gx: 150, gz: 60 }), board = tallyBoard(K, { w: nar ? 0.96 : 0.74, h: nar ? 0.18 : 0.125, at: [nar ? -0.27 : -0.33, -CND / 2 - 0.09, nar ? -0.52 : -0.47], rot: [Math.PI / 2, 0, 0] });
      const hands = [-1, 1].map(s => { const h = K.group({ at: [s * CNW / 2, 0, 0] }); K.box([0.030, 0.44, 0.14], 'steel', { in: h, at: [s * 0.018, 0.0, -0.09], bevel: 0.004, m: { roughness: 0.35 } }); K.rod([s * 0.03, 0, -0.08], [s * 0.10, 0, -0.08], 0.010, 'brass', { in: h }); const a = K.arrow('#FFD36B', 0.0060, { in: h }); return { h, a, s }; });
      // the tank of hot deep rock, and a block sawn from each plate
      const tk = K.group({ at: [TNK.x, TNK.y, TNK.z] }); K.box([TNK.w, 0.16, TNK.h], 'glass', { in: tk, at: [0, 0, TNK.h / 2], bevel: 0.002, order: 7, m: { opacity: 0.10 } }); const melt = K.box([TNK.w - 0.012, 0.148, TNK.h * 0.66], 'glow', { in: tk, at: [0, 0, TNK.h * 0.33 + 0.004], bevel: 0, order: 5, cast: false, m: { color: '#E0682A', transparent: true, opacity: 0.52 } }); void melt; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box([0.008, 0.008, TNK.h + 0.01], 'steel', { in: tk, at: [a * TNK.w / 2, b * 0.08, TNK.h / 2], bevel: 0.001 })); K.box([TNK.w + 0.02, 0.18, 0.012], 'castIron', { in: tk, at: [0, 0, -0.004], bevel: 0.002 });
      const mkB = i => { const q = K.group({ in: tk }), s = 0.090, sc2 = K.screen(s, s, { in: q, at: [0, -s / 2 - 0.0006, 0], rot: [Math.PI / 2, 0, 0], px: 200, lit: false }); K.box([s, s, s], 'stone', { in: q, bevel: 0.001, m: { color: '#8A8078' } }); K.rod([0, 0, s / 2], [0, 0, 0.40], 0.0012, 'steel', { in: q }); let was = ''; q.face = (kind, thick) => { const k = kind + Math.round(thick); if (k === was) return; was = k; sc2.paint(k, (x, w, h) => { const cr = kind === 'land' ? 35 : 7; x.fillStyle = kind === 'land' ? '#7B5648' : '#6E6A68'; x.fillRect(0, 0, w, h); const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,84,96,.9)'); gr.addColorStop(1, 'rgba(150,64,36,.9)'); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.fillStyle = kind === 'land' ? '#D8B394' : '#2B3130'; x.fillRect(0, 0, w, h * cr / Math.max(20, thick)); }); }; void i; return q; }, blk = [mkB(0), mkB(1)]; 
      return s => {
        const C = s.con, p = s.p, ex = cEX(p); fillCon(E, s); if (s.gridAt == null || s.ta < s.gridAt || s.ta - s.gridAt > 0.22) { s.gridAt = s.ta; heatCon(E, s); E.commit(1, 1); } else E.commit(1, 0); const sd = conSide(C); E.show({ kmw: CKM, ex, sea: C.under !== null || false, t: s.ta, fold: C.under ? 0.25 : clamp(C.extra / 20, 0, 1.2), arc: C.under && s.arcU > 0.01 ? [toX(C, C.arcAt), 100, s.arcU * (C.landTop ? 1 : 1.4)] : null, relief: 0.8, wild: 0.8 });
        board.count(C.tally, 'km', 0); const go = p.push - C.d > 1 && s.ta > CWAIT; hands.forEach(q => { q.a.visible = go; if (go) q.a.set([q.s * 0.14, -0.24, 0.02], [q.s * 0.03, -0.24, 0.02]); });
        ['left', 'right'].forEach((k, i) => { const t = M5.con.tank(p[k], k === 'left' ? p.age : p.age2), pl = C[k], b = blk[i], lev = TNK.h * 0.66 + 0.004, sz = 0.090, d = s.dunk; b.face(p[k], pl.thick); const hang = TNK.h + 0.075, float = lev - sz / 2 + t.share * sz * 6, sunk = sz / 2 + 0.012; const into = clamp(d, 0, 1), e = into * into * (3 - 2 * into); let z = lerp(hang, lev + sz * 0.1, e); if (d > 1) { const f = clamp((d - 1) / 0.5, 0, 1); z = lerp(lev + sz * 0.1, t.floats ? float : lerp(lev - sz / 2, sunk, clamp((d - 1.4) / clamp(120 / Math.max(5, t.speed), 0.8, 3.6), 0, 1)), f); if (t.floats) z += 0.006 * Math.exp(-(d - 1.5)) * Math.sin(d * 7); } b.position.set((i - 0.5) * 0.19, 0, z); });
      };
    }, { radius: 1.0, focus: [0, 0, -0.1], env: 0.7, frame: [[-0.78, -0.42, -0.60], [0.78, 0.28, 0.10]], frameN: [[-0.78, -0.42, -0.66], [0.78, 0.28, 0.14]], view: { theta: -1.53, phi: 0.34 } });
    G.draw(g, S, sc, {});
    const LB = [], early = S.ta < CWAIT + 0.6, gy = x => M5.con.groundAt(C, x), at = x => [toX(C, x) * CU, yF, Z(gy(x))];
    if (early && !nar) { LB.push({ at: [-0.52, yF, Z(-10)], text: plateSay(p, 'left'), sub: p.left === 'land' ? 'crust 35 km thick' : 'crust 7 km thick', side: 't', colour: '#8FD0FF', r: 40 }, { at: [0.52, yF, Z(-10)], text: plateSay(p, 'right'), sub: p.right === 'land' ? 'crust 35 km thick' : 'crust 7 km thick', side: 't', colour: '#FFC56B', r: 40 }); }
    if (C.under && C.d > 40) { LB.push({ at: at(0), text: nar ? 'trench' : 'a trench, ' + C.trench.toFixed(1) + ' km under the sea', side: 't', r: 34, colour: '#BFE2FF' }); if (!nar) { const s = Math.min(C.d * 0.7, M5.con.reach(C, 150)), q = M5.con.onSlab(C, s); LB.push({ at: [toX(C, q[0]) * CU, yF, Z(-C.trench - q[1] - 20)], text: 'sea floor, going down', sub: 'cold, stiff and heavy', side: conSide(C) > 0 ? 'l' : 'r', r: 30 }); } }
    if (C.under && S.arcU > 0.4) LB.push({ at: at(C.arcAt), text: nar ? 'volcanoes' : C.landTop ? 'a line of volcanoes' : C.islands ? 'a line of volcano islands' : 'volcanoes under the sea', sub: nar || C.peak < 0.05 ? null : 'peaks about ' + kmSay(C.peak) + ' up', side: 't', r: 30, colour: '#FFC08A' });
    if (!C.under && C.d > 60) { LB.push({ at: [0, yF, Z(C.peak)], text: 'mountains, ' + kmSay(C.peak) + ' high', side: 't', r: 34, colour: '#FFFFFF' }); LB.push({ at: [0, yF, Z(-(35 - 0.3 + C.root))], text: 'their root', sub: nar ? null : C.root.toFixed(0) + ' km deeper than the old crust', side: 'b', r: 14, colour: '#FFD9A0' }); }
    { const d = S.dunk > 2.6; ['left', 'right'].forEach((k, i) => { const t = M5.con.tank(p[k], k === 'left' ? p.age : p.age2); if (d || S.dunk < 0.05 && !nar) LB.push({ at: [TNK.x + (i - 0.5) * 0.19, TNK.y - 0.05, d ? (t.floats ? TNK.z + TNK.h * 0.8 : TNK.z + 0.06) : TNK.z + TNK.h + 0.10], text: d ? (t.floats ? 'floats' : 'sinks') : 'from the ' + k, side: d ? 'b' : 't', r: 12, colour: i ? '#FFC56B' : '#8FD0FF' }); }); }
    G.handle(g, S, [-CNW / 2 - 0.10, 0, -0.08], 'pushL', { r: nar ? 12 : 16 }); G.handle(g, S, [CNW / 2 + 0.10, 0, -0.08], 'pushR', { r: nar ? 12 : 16 }); G.handle(g, S, [TNK.x, TNK.y - 0.08, TNK.z + TNK.h + 0.02], 'tank', { r: nar ? 12 : 14 }); G.labels(g, S, LB);
    const who = C.under && (C.under === 'left' ? 'left' : 'right');
    K0.header(g, S.ta < CWAIT ? (nar ? 'Push them together: which goes down?' : 'Two plates, end to end. Push them together: which one goes under?') : p.push < 1 || p.pace <= 0 ? 'Nobody pushes: nothing happens' : S.dunk > 2.6 && C.d < 30 ? 'Same size, same tank: ' + (C.left.heavy === C.right.heavy ? (C.left.heavy ? 'both blocks sink' : 'both blocks float') : 'only the block of ' + PLN[C.left.heavy ? p.left : p.right] + ' sinks') : C.jam ? (nar ? 'As thick as rock can hold: they jam' : 'Neither will sink, and the crust is as thick as rock can hold: they jam') : !C.under ? (nar ? 'Neither sinks: up they go, and down' : 'Neither will sink. For every 1 km the mountains rise, about 6 km goes down as a root') : C.arcOn ? (nar ? 'Wet floor goes down, volcanoes grow' : 'Water from the sinking floor lets the hot rock above it melt: volcanoes in a line') : C.d > M5.con.reach(C, 100) && p.water !== 'yes' ? 'The floor goes down dry: no melt, and no volcanoes' : C.byItself ? 'The ' + who + ' plate bends down: sea floor is thin, but heavy for its size' : 'This young floor is not heavy enough to sink by itself: the push slides it under',
      (ex > 1 ? 'heights drawn ' + ex + ' times too tall, depths true below 20 km' : 'true scale, up and down') + ' · ' + C.t.toFixed(C.t < 10 ? 1 : 0) + ' million years' + (nar ? '' : ' · pushed ' + C.d.toFixed(0) + ' km, ' + p.pace + ' mm a year'));
  }

  /* ============================================================
     1 · PULL A CONTINENT IN TWO
     ============================================================ */
  const DW = 1.46, DD = 0.60, DEX = 10, DDEEP = 125, DWAIT = 1.0, dScale = S => DW / Math.max(520, S.div.long);
  const divP = p => ({ pull: p.pull, speed: p.fast, crust: p.crust, heat: p.deepheat });
  const DVE = {}; const divEnd = p => { const k = JSON.stringify(divP(p)); return DVE[k] || (DVE[k] = M5.div.run(divP(p))); };
  function divSetup(S) { S.div = M5.div.start(divP(S.p)); S.hist = [[0, 0, S.div.crust0]]; S.low = 0; }
  /* time runs so that a full pull takes about 25 s, however slow the plates */
  function divStep(S, dt) { const p = S.p, D = S.div; if (S.ta < DWAIT) return; const room = p.pull - D.d; if (room <= 1e-6) { S.rest = (S.rest || 0) + dt; if (S.rest > 6) return; M5.div.step(D, divP(p), dt * 1.0); return; } S.rest = 0; const v = 22 / p.fast; M5.div.step(D, divP(p), Math.min(dt * v, room / p.fast)); S.pace = v; const h = S.hist[S.hist.length - 1]; if (D.d - h[0] > 3 || room < 1) S.hist.push([D.d, D.e, D.crust, D.melt]); }
  const kmSay = v => v < 1 ? fmtN(r10(v * 1000)) + ' m' : v.toFixed(v < 10 ? 1 : 0) + ' km';
  function fillDiv(E, S) {
    const D = S.div, W = D.long, n = E.NX, C = E.C, X0 = [], PL = []; for (let X = 0; X <= 210; X += 5) { X0.push(X); PL.push(M5.div.place(D, X)); } const inv = x => { let i = 0; while (i < PL.length - 2 && PL[i + 1] < x) i++; return lerp(X0[i], X0[i + 1], clamp((x - PL[i]) / (PL[i + 1] - PL[i] || 1), 0, 1)); };
    const half = D.width / 2, amp = Math.min(1.1, 0.95 * (D.mid - 1)); for (let i = 0; i < n; i++) { const x = (i / (n - 1) - 0.5) * W, a = Math.abs(x), k = i * 4, k2 = (n + i) * 4; const f = D.parted && a < half ? M5.div.floorAt(D, x) : null; if (f) { C[k] = -f.depth - 0.25 * Math.exp(-a / 6) * (D.making ? 0 : 1); C[k + 1] = C[k] - Math.max(0.5, f.crust); C[k + 2] = 1; C[k + 3] = f.age; C[k2] = 0; C[k2 + 1] = 0; C[k2 + 2] = 0; C[k2 + 3] = D.making && a < 5 ? 1 : 0; continue; }
      const X = inv(a), b = M5.div.stretch(D.cols[0].b, X), u = X / 20, q = u - Math.floor(u), sw = X < 120 ? amp * (0.5 - q) * smooth(120, 90, X) : 0, y = M5.div.heightAt(D, X) + sw; C[k] = y; C[k + 1] = y - D.crust0 / b; C[k + 2] = 0; C[k + 3] = 0; C[k2] = x; C[k2 + 1] = D.lake && X < 24 ? 1 : 0; C[k2 + 2] = 0; C[k2 + 3] = D.lava && !D.parted && X < 9 ? 0.8 * smooth(0.3, 1.5, D.melt) : 0; }
  }
  function heatDiv(E, S) { const D = S.div, W = D.long, nx = E.GX, nz = E.GZ, G = E.G; for (let i = 0; i < nx / 2; i++) { const x = (0.5 - i / (nx - 1)) * W; for (let j = 0; j < nz; j++) { const z = Math.max(0.5, j / (nz - 1) * DDEEP), r = M5.div.probe(D, x, z); for (const m of [i, nx - 1 - i]) { const k = (j * nx + m) * 4; G[k] = r.T; G[k + 1] = 0; G[k + 2] = 0; G[k + 3] = r.melted; } } } }
  function faultsDiv(D) { if (D.mid < 1.04) return []; const o = []; for (let i = 1; i <= 6; i++) { const X = i * 20 - (i === 1 ? 6 : 0), b = M5.div.stretch(D.cols[0].b, X), x = M5.div.place(D, X), dip = clamp(60 - Math.asin(Math.sin(1.0472) / Math.max(1, Math.min(b, 1.9))) * -57.2958 - 60, 25, 60); [-1, 1].forEach(s => o.push([s * x, dip, -s])); } return o; }
  function drawDivergent(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, D = S.div, nar = g.w < K0.NARROW, u = dScale(S), Z = y => M5.drawZ(y, DEX) * u, end = D.long / 2 * u, yF = -DD / 2 * (D.long * u / DW) - 0.004;
    const sc = G.scene(S, 'divergent' + nar, K => {
      const sky = K.sky({ elevation: 36, azimuth: 225, clouds: 0, haze: 0.45 }), back = A.backdrop(K, { top: '#C9DFEE', mid: '#8FB4CF', low: '#53718A' }); sky.sun(36, 225); void back;
      const E = A.cutEarth(K, { w: DW, d: DD, deep: DDEEP, glsl: M5.DRAW_GLSL, drawZ: M5.drawZ }), hands = [-1, 1].map(s => { const h = K.group(); K.box([0.030, 0.44, 0.16], 'steel', { in: h, at: [s * 0.018, 0.0, -0.12], bevel: 0.004, m: { roughness: 0.35 } }); K.rod([s * 0.03, 0, -0.10], [s * 0.13, 0, -0.10], 0.010, 'brass', { in: h }); K.sphere(0.022, 'gloss', { in: h, at: [s * 0.14, 0, -0.10], m: { color: '#D8483A' } }); const a = K.arrow('#FFD36B', 0.0060, { in: h }); return { h, a, s }; });
      const wire = K.cyl(0.0016, 1, 'steel', { bevel: 0, cast: false }), bob = K.sphere(0.0105, 'glow', { m: { color: '#FFE08A' }, cast: false }), board = tallyBoard(K, { w: nar ? 1.0 : 0.74, h: nar ? 0.16 : 0.125, at: [nar ? 0 : -0.36, -DD / 2 - 0.09, -0.555], rot: [Math.PI / 2, 0, 0] });
      const card = K.screen(0.58, 0.36, { at: [0.40, -DD / 2 - 0.11, -0.61], rot: [Math.PI / 2, 0, 0], px: 900, lit: false }), rod = K.cyl(0.0022, 1, 'plastic', { bevel: 0, m: { color: '#F04A2A' }, cast: false }); card.visible = !nar;
      return s => {
        const D = s.div, u = dScale(s), k = D.long * u / DW, p = s.p; E.scale.setScalar(k); fillDiv(E, s); if (s.gridAt == null || s.ta < s.gridAt || s.ta - s.gridAt > 0.18) { s.gridAt = s.ta; heatDiv(E, s); E.commit(1, 1); } else E.commit(1, 0); E.show({ kmw: D.long, ex: DEX, sea: D.sea || D.parted, lake: D.lake, t: s.ta, faults: faultsDiv(D), relief: 0.7, wild: 0.55 });
        const ZZ = y => M5.drawZ(y, DEX) * u, going = p.pull - D.d > 0.5 && s.ta > DWAIT; hands.forEach(q => { q.h.position.set(q.s * D.long / 2 * u, 0, 0); q.a.visible = going; if (going) q.a.set([q.s * 0.05, -0.24, -0.02], [q.s * (0.05 + 0.10), -0.24, -0.02]); });
        const px = clamp(p.px, -D.long / 2 + 5, D.long / 2 - 5), yF = -DD / 2 * k - 0.006, pr = M5.div.probe(D, px, p.pz); s.pr = pr; const top = ZZ(1.2), zz = ZZ(-p.pz); wire.position.set(px * u, yF, zz); wire.scale.z = top + 0.06 - zz; bob.position.set(px * u, yF - 0.002, zz); bob.material.color.set(pr.melted > 0 ? '#FF7A2A' : '#FFE08A');
        const v0 = ZZ(D.level), v1 = ZZ(D.e); rod.visible = D.valley > 0.1; if (rod.visible) { rod.position.set(0, yF - 0.004, v1); rod.scale.z = Math.max(0.001, v0 - v1); } board.count(D.tally, 'km', 0);
        const key = p.pz + '|' + pr.T.toFixed(0) + '|' + Math.round(D.lump.z) + '|' + Math.round(D.lump.T); if (key !== s.cardKey) { s.cardKey = key; card.paint(key, (x, w, h) => { x.fillStyle = '#10161F'; x.fillRect(0, 0, w, h); const X = T => w * (0.17 + 0.80 * (T - 900) / 800), Y = z => h * (0.20 + 0.63 * z / 125), F = (s, b) => { x.font = (b || 700) + ' ' + h * s + 'px "IBM Plex Sans",sans-serif'; }; x.textBaseline = 'middle'; x.fillStyle = '#E8ECF4'; x.textAlign = 'left'; F(0.092); x.fillText('ONE LUMP OF DEEP ROCK, LIFTED', w * 0.03, h * 0.085); F(0.076, 600); x.fillStyle = '#9FB0C8'; x.textAlign = 'right'; [0, 40, 80, 120].forEach(z => { x.fillText(z + ' km', w * 0.155, Y(z)); x.fillStyle = '#2A3442'; x.fillRect(X(900), Y(z), X(1700) - X(900), 2); x.fillStyle = '#9FB0C8'; }); x.textAlign = 'center'; [1000, 1200, 1400, 1600].forEach(t => x.fillText(t + '°', X(t), h * 0.94));
          x.save(); x.beginPath(); x.rect(X(900), Y(0) - 4, X(1700) - X(900), Y(125) - Y(0) + 8); x.clip(); x.lineWidth = h * 0.014; x.strokeStyle = '#8FC7FF'; x.beginPath(); for (let z = 0; z <= 125; z += 5) x[z ? 'lineTo' : 'moveTo'](X(M5.div.need(z)), Y(z)); x.stroke(); x.strokeStyle = '#FFB05A'; x.beginPath(); for (let z = 0; z <= 125; z += 5) x[z ? 'lineTo' : 'moveTo'](X(M5.div.lift(p.deepheat, z).T), Y(z)); x.stroke(); x.restore(); F(0.076); x.fillStyle = '#8FC7FF'; x.textAlign = 'right'; x.fillText('heat it needs', X(1105), Y(14)); x.fillText('to melt', X(1105), Y(29)); x.fillStyle = '#FFB05A'; x.textAlign = 'left'; x.fillText('its own heat', X(1365), Y(14)); const l = D.lump, on = l.z <= 125; if (on) { x.fillStyle = l.melted > 0 ? '#FF6A2A' : '#FFFFFF'; x.beginPath(); x.arc(X(l.T), Y(l.z), h * 0.032, 0, 7); x.fill(); const hi = l.z < 76; x.textAlign = hi ? 'left' : 'right'; F(0.084); x.fillText(l.melted > 0 ? 'melting: ' + (100 * l.melted).toFixed(0) + ' %' : 'still solid', X(l.T) + h * (hi ? 0.055 : -0.055), Y(l.z)); } }); }
      };
    }, { radius: 1.0, focus: [0, 0, -0.1], env: 0.7, frame: [[-0.76, -0.42, -0.72], [0.76, 0.30, 0.10]], frameN: [[-0.78, -0.42, -0.62], [0.78, 0.30, 0.16]], view: { theta: -1.52, phi: 0.36 } });
    G.draw(g, S, sc, {});
    const LB = [], pr = S.pr || { T: 0, need: 0 }, done = p.pull - D.d < 0.5 && S.ta > DWAIT, px = clamp(p.px, -D.long / 2 + 5, D.long / 2 - 5);
    if (S.ta < DWAIT + 0.6 && !nar) LB.push({ at: [end * 0.72, yF, Z(-20)], text: 'the crust, ' + p.crust + ' km thick', side: 'r', r: 10 }, { at: [-end * 0.55, yF, Z(-80)], text: 'deep rock: solid, though it is hot', side: 'l', r: 10 });
    if (D.valley > 0.15) LB.push({ at: [0, yF, Z(D.e)], text: D.parted ? 'new sea floor' : D.sea ? 'the sea came in' : D.lake ? 'a long valley, with lakes' : 'a long valley', sub: nar ? null : D.parted ? kmSay(-D.e) + ' under the sea' : kmSay(D.valley) + ' lower than before', side: 't', r: 40, colour: '#FFE08A' });
    if (D.melt > 0.05 && !nar) LB.push({ at: [0, yF, Z(-Math.min(50, 24 + 0.2 * D.d))], text: 'hot rock sweats melt', sub: 'beads drawn far too large', side: 'l', r: 40, colour: '#FFC08A' });
    if (!nar) LB.push({ at: [px * u, yF - 0.004, Z(-p.pz)], text: pr.T.toFixed(0) + ' °C, ' + p.pz + ' km down', sub: pr.rock === 'crust' ? 'in the crust' : pr.melted > 0 ? 'melting: ' + (100 * pr.melted).toFixed(0) + ' %' : 'solid: it would melt at ' + pr.need.toFixed(0) + ' °C', side: 'r', r: 16, colour: '#FFE9B0' });
    G.handle(g, S, [end + 0.14, 0, -0.10], 'endR', { r: nar ? 12 : 16 }); G.handle(g, S, [-end - 0.14, 0, -0.10], 'endL', { r: nar ? 12 : 16 }); G.handle(g, S, [px * u, yF - 0.004, Z(-p.pz)], 'probe', { r: 12 }); G.labels(g, S, LB);
    const times = D.long > 400 ? D.mid : 1, sank = D.valley > 0.1;
    K0.header(g, S.ta < DWAIT ? (nar ? 'Take both ends and pull' : 'A slab of continent, 400 km long. Take hold of the ends and pull') : p.pull < 1 && D.d < 1 ? 'Nobody pulls: nothing happens' : D.parted ? (nar ? 'It has parted: new sea floor' : D.melt < 1 ? 'The continent has parted, with hardly any lava: this deep rock is too cool to melt much' : 'The continent has parted. New black sea floor fills the gap: ' + D.width.toFixed(0) + ' km of it so far') : done ? (D.sea ? 'You stopped: a narrow sea lies in the valley, and the crust under it is ' + D.crust.toFixed(0) + ' km thick' : sank ? 'You stopped: a valley ' + kmSay(D.valley) + ' deep, and no lava' + (D.lava ? '' : ' yet') : 'You stopped before anything could break') : D.lava ? 'Nobody heated it, yet it melts: the load on the hot rock has been let off' : sank ? (nar ? 'The thinner it gets, the lower it floats' : 'Nothing pushes it down: the thinner it gets, the lower it floats') : 'The crust cracks, and blocks begin to slip and lean',
      'heights drawn ' + DEX + ' times too tall, depths true below 20 km · ' + D.t.toFixed(D.t < 10 ? 1 : 0) + ' million years' + (nar ? '' : ' · pulled ' + D.d.toFixed(0) + ' km, ' + p.fast + ' mm a year'));
  }

  /* ============================================================
     4 · CUT THE GLASS EARTH
     ============================================================ */
  const HR = 0.45, HGX = -0.47, HGZ = 0.04, HBX = 0.49, HBW = 0.84, HDEEP = 700, HWAIT = 0.8, HRUN = 17, H5 = { H: null, asked: false };
  function hazData(cb) { if (H5.H) return cb && cb(); const D = typeof window !== 'undefined' ? window.G7EQUAKES : null; if (D) { H5.H = M5.haz.load(D); return cb && cb(); } if (H5.asked || typeof document === 'undefined') return; H5.asked = true; const s = document.createElement('script'); s.src = 'data-g7e-quakes.js'; s.onload = () => { H5.H = M5.haz.load(window.G7EQUAKES); }; s.onerror = () => { H5.failed = true; }; document.head.appendChild(s); }
  const cutP = p => { const c = M5.haz.CUTS[p.cutat]; return p.cutat === 'own' || !c ? { lon: p.clon, lat: p.clat, dir: p.cdir, width: p.cutwide, length: 1000 } : Object.assign({}, c, { width: p.cutwide }); };
  const HZE = {}; const hazCut = p => { if (!H5.H) return null; const c = Object.assign(cutP(p), { min: p.minsize, from: 1994, to: 1994 + p.years }), k = JSON.stringify(c); if (!HZE[k]) { const ks = Object.keys(HZE); if (ks.length > 40) delete HZE[ks[0]]; HZE[k] = M5.haz.slice(H5.H, c); HZE[k].c = c; HZE[k].key = k; } return HZE[k]; };
  function hazSetup(S) { hazData(); S.yr = 0; S.run = (S.run || 0) + 1; const c = cutP(S.p); if (!S.look) S.look = [c.lon, c.lat]; }
  function hazStep(S, dt) { if (!H5.H) hazData(); if (S.ta > HWAIT && H5.H) S.yr = Math.min(S.p.years, Math.max(S.yr, 0) + dt * Math.max(S.p.years / HRUN, 0.4)); else if (S.ta > HWAIT) S.late = (S.late || 0) + dt; if (!S.cutHeld) { const c = cutP(S.p); let d = ((c.lon - S.look[0] + 540) % 360) - 180; const k = Math.min(1, dt * 2.4); S.look = [S.look[0] + d * k, S.look[1] + (c.lat - S.look[1]) * k]; } }
  const SHAPES = { sheet: 'a sloping sheet', thin: 'a thin layer near the top', blur: 'a blur: this cut runs along the edge, not across it', empty: 'almost nothing: this is the middle of a plate' }, CUTN = { tonga: 'Tonga', japan: 'northern Japan', chile: 'the Andes', atlantic: 'the middle of the Atlantic', california: 'California', himalaya: 'the Himalaya', middle: 'the middle of North America', along: 'along Tonga, not across', own: 'your own cut' };
  const BUSY = {}; const busy = p => { if (!H5.H) return null; if (!BUSY.c) { BUSY.c = M5.haz.busiest(H5.H, { from: 1994, to: 2009, min: 6 }, 0.1); BUSY.hit = M5.haz.caught(H5.H, BUSY.c, { from: 2009, to: 2024, min: 6 }); } return BUSY; };
  function drawHazards(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, nar = g.w < K0.NARROW, c = cutP(p), R = hazCut(p), bs = HBW / Math.max(c.length, 1000), BW = c.length * bs, BH = HDEEP * bs, BD = Math.max(0.05, c.width * bs), gp = nar ? [0, 0, 0.50] : [HGX, 0, HGZ], bx = nar ? 0 : HBX, bz = nar ? 0.02 : 0.06 + BH / 2, done = S.yr >= p.years - 0.01;
    const sc = G.scene(S, 'hazards' + nar, K => {
      const T = K.T, B = K.root, E = A.glassEarth(K, { r: HR, at: gp }); if (window.EARTH) window.EARTH.load(() => { if (window.EARTHDATA) E.picture(window.EARTHDATA.day); }); const stars = K.swarm(500, 0.012, 'glow', { seg: 5, cast: false, m: { color: '#FFFFFF' } }); for (let i = 0; i < 500; i++) { const a = A.hash(i, 1, 3) * TAU, z = -0.45 + 1.3 * A.hash(i, 2, 3), r = 9; stars.at(i, Math.cos(a) * r, Math.sin(a) * r, z * r * 0.8, 0.25 + 1.0 * Math.pow(A.hash(i, 3, 3), 5)); } stars.done(); void B;
      const band = new T.LineLoop(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(3 * 80), 3)), new T.LineBasicMaterial({ color: '#FFD24A', toneMapped: false, depthTest: false })); band.renderOrder = 9; band.frustumCulled = false; E.ball.add(band); const edge = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35, toneMapped: false })); edge.renderOrder = 7; edge.frustumCulled = false; E.ball.add(edge);
      const box = K.group({ at: [bx, 0, 0] }), frame = K.group({ in: box }), top = K.screen(1, 1, { in: box, px: 640, lit: false }), glass = new T.Mesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: '#4FA0D8', transparent: true, opacity: 0.07, depthWrite: false, side: T.DoubleSide })); glass.renderOrder = 3; box.add(glass); const bars = Array.from({ length: 12 }, () => K.box([1, 1, 1], 'chrome', { in: frame, bevel: 0, cast: false })), floor = K.box([1, 1, 0.004], 'plastic', { in: box, bevel: 0, m: { color: '#0D1622' }, cast: false }); const rule = K.screen(0.115, 1, { in: box, px: 165, lit: false, rot: [Math.PI / 2, 0, 0] }), cones = K.swarm(60, new T.ConeGeometry(0.010, 0.018, 10).rotateX(Math.PI / 2).translate(0, 0, 0.009), 'gloss', { in: box, m: { color: '#FF7A2A', emissive: '#7A2A00', emissiveIntensity: 0.6 } }), vol = K.swarm(1300, 0.0032, 'glow', { in: E.ball, seg: 6, m: { color: '#FF8A3A' }, cast: false }), cells = K.swarm(1100, new T.BoxGeometry(1, 1, 0.002), 'glow', { in: E.ball, m: { color: '#FFD24A', transparent: true, opacity: 0.35 }, cast: false }); const sheet = K.track(2, '#8FE0FF', { in: box, alpha: 1 }); cells.renderOrder = 8;
      let all = null, sl = null, slk = '', topk = '', bsy = false;
      return s => {
        const p = s.p, c = cutP(p), R = hazCut(p), H = H5.H; E.spin(s.look[0], s.look[1]); const now = 1994 + s.yr;
        if (H && !all) { all = E.sparks(H.xyz, H.depth, H.size, H.when, null, 1); vol.count = 0; H.volcanoes.forEach((v, i) => vol.at(i, v.v[0] * HR * 1.004, v.v[1] * HR * 1.004, v.v[2] * HR * 1.004, 1)); vol.done(H.volcanoes.length); const P = []; H.edges.forEach(e => { for (let i = 1; i < e.v.length; i++) P.push(...e.v[i - 1].map(x => x * HR * 1.003), ...e.v[i].map(x => x * HR * 1.003)); }); edge.geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); }
        const ppu = (g.h || 480) * 0.0011 * (window.devicePixelRatio || 1); if (all) { all.u.now.value = now; all.u.min.value = p.minsize; all.u.px.value = ppu * 1.15; } vol.visible = !!H && p.volc === 'on'; edge.visible = p.lines === 'on';
        cells.visible = p.paint === 'on' && !!H; if (cells.visible && !bsy) { bsy = true; const q = new T.Quaternion(), z = new T.Vector3(0, 0, 1); let n = 0; busy(p).c.forEach(k => { const m = M5.haz.middleOf(k), v = E.vec(m[0], m[1]); q.setFromUnitVectors(z, v); cells.at(n++, v.x * HR * 1.006, v.y * HR * 1.006, v.z * HR * 1.006, [0.0125, 0.0125, 1], q); }); cells.done(n); }
        { const RAD = Math.PI / 180, f = E.vec(c.lon, c.lat), e = new T.Vector3(-Math.sin(c.lon * RAD), Math.cos(c.lon * RAD), 0), n = new T.Vector3().crossVectors(f, e), a = e.clone().multiplyScalar(Math.sin(c.dir * RAD)).addScaledVector(n, Math.cos(c.dir * RAD)), b = e.clone().multiplyScalar(Math.cos(c.dir * RAD)).addScaledVector(n, -Math.sin(c.dir * RAD)), A2 = band.geometry.attributes.position, L = c.length / 2 / 6371, W = c.width / 2 / 6371; for (let i = 0; i < 80; i++) { const t = i / 80 * 4, sd = Math.floor(t), u = t - sd, [x, y] = sd === 0 ? [lerp(-L, L, u), -W] : sd === 1 ? [L, lerp(-W, W, u)] : sd === 2 ? [lerp(L, -L, u), W] : [-L, lerp(W, -W, u)]; const v = f.clone().addScaledVector(a, Math.tan(x)).addScaledVector(b, Math.tan(y)).normalize().multiplyScalar(HR * 1.008); A2.setXYZ(i, v.x, v.y, v.z); } A2.needsUpdate = true; s.cutEnd = (() => { const v = f.clone().addScaledVector(a, Math.tan(L)).normalize(); return [Math.atan2(v.y, v.x) / RAD, Math.asin(v.z) / RAD]; })(); }
        const bs = HBW / Math.max(c.length, 1000), BW = c.length * bs, BH = HDEEP * bs, BD = Math.max(0.05, c.width * bs), z1 = bz; glass.position.set(0, 0, z1 - BH / 2); glass.scale.set(BW, BD, BH); floor.position.set(0, 0, z1 - BH); floor.scale.set(BW, BD, 1); top.position.set(0, 0, z1 + 0.001); top.scale.set(BW, BD, 1); let nb = 0; const bar = (x, y, z, a, b, d) => { bars[nb].position.set(x, y, z); bars[nb++].scale.set(a, b, d); }, tk = 0.003; [-1, 1].forEach(i => [-1, 1].forEach(j => { bar(i * BW / 2, j * BD / 2, z1 - BH / 2, tk, tk, BH); bar(0, i * BD / 2, z1 - BH / 2 + j * BH / 2, BW, tk, tk); bar(i * BW / 2, 0, z1 - BH / 2 + j * BH / 2, tk, BD, tk); }));
        rule.position.set(-BW / 2 - 0.061, -BD / 2, z1 - BH / 2); rule.scale.set(1, BH, 1); rule.paint('r', (x, w, h) => { x.fillStyle = '#E9E2CC'; x.fillRect(0, 0, w, h); x.fillStyle = '#1B2430'; x.font = '700 52px "IBM Plex Sans",sans-serif'; x.textAlign = 'right'; x.textBaseline = 'middle'; for (let d = 0; d <= 700; d += 50) { const y = d / 700 * h; x.fillRect(w - (d % 100 ? 16 : 30), y - 2, 30, 4); if (d % 100 === 0 && d && d < 700) x.fillText(String(d), w - 34, y); } });
        if (R && slk !== R.key) { slk = R.key; if (sl) sl.free(); const n = R.quakes.length, P = new Float32Array(n * 3); P.flat = true; R.quakes.forEach((q, i) => { P[i * 3] = q.x * bs; P[i * 3 + 1] = -q.off * bs; P[i * 3 + 2] = -q.depth * bs; }); sl = E.sparks(P, R.quakes.map(q => q.depth), R.quakes.map(q => q.size), R.quakes.map(q => q.when), box, 1); sl.position.z = z1; cones.count = 0; R.volcanoes.slice(0, 60).forEach((v, i) => cones.at(i, v.x * bs, -v.off * bs, z1, 1)); cones.done(Math.min(60, R.volcanoes.length)); }
        if (sl) { sl.u.now.value = now; sl.u.px.value = ppu * 3.4; } cones.visible = p.volc === 'on'; const E2 = window.EARTH, tkx = JSON.stringify(c) + (E2 && E2.ready()); if (tkx !== topk && E2 && E2.ready() && !s.cutHeld) { topk = tkx; const f = [0, 1]; void f; top.paint(tkx, (x, w, h) => { const RAD = Math.PI / 180, nx = 160, ny = 50, fr = E.vec(c.lon, c.lat), e = new T.Vector3(-Math.sin(c.lon * RAD), Math.cos(c.lon * RAD), 0), n = new T.Vector3().crossVectors(fr, e), a = e.clone().multiplyScalar(Math.sin(c.dir * RAD)).addScaledVector(n, Math.cos(c.dir * RAD)), b = e.clone().multiplyScalar(Math.cos(c.dir * RAD)).addScaledVector(n, -Math.sin(c.dir * RAD)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const v = fr.clone().addScaledVector(a, Math.tan(((i + 0.5) / nx - 0.5) * c.length / 6371)).addScaledVector(b, Math.tan((j / ny - 0.5) * c.width / 6371)).normalize(), q = E2.colourAt(Math.asin(v.z) / RAD, Math.atan2(v.y, v.x) / RAD) || [30, 60, 90]; x.fillStyle = 'rgb(' + q.map(t => Math.min(255, t * 1.3 + 12)).join(',') + ')'; x.fillRect(i / nx * w, j / ny * h, w / nx + 1, h / ny + 1); } }); }
        sheet.visible = !!R && R.shape === 'sheet' && s.yr >= p.years - 0.01; if (sheet.visible) { const l = R.line; sheet.set([l.from, l.to].map(d => [(l.x + (d - l.depth) * l.perKm) * bs, -BD / 2 - 0.004, z1 - d * bs])); }
      };
    }, { radius: 1.0, focus: [0, 0, 0], env: 0.35, key: 2.0, frame: [[-0.83, -0.30, -0.40], [0.83, 0.10, 0.44]], frameN: [[-0.55, -0.30, -0.60], [0.55, 0.10, 0.92]], view: { theta: -1.57, phi: 0.16 } });
    sc.o.refit = false; G.draw(g, S, sc, { bg: '#05070C' });
    S.stageNar = nar; const LB = [], early = S.yr < 1, cc = S.cutHeld ? null : c, onG = (lo, la) => { const f = M5.haz.vec(lo, la), l = M5.haz.vec(S.look[0], S.look[1]), e = [-Math.sin(S.look[0] * Math.PI / 180), Math.cos(S.look[0] * Math.PI / 180), 0], n = [l[1] * e[2] - l[2] * e[1], l[2] * e[0] - l[0] * e[2], l[0] * e[1] - l[1] * e[0]], d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; return [gp[0] + HR * 1.01 * d(f, e), gp[1] - HR * 1.01 * d(f, l), gp[2] + HR * 1.01 * d(f, n)]; }; void cc; void BD;
    LB.push({ at: [gp[0], -HR * 0.2, gp[2] + HR * 0.98], text: 'every quake of size ' + p.minsize.toFixed(1) + ' or more', sub: nar ? null : '1994 to ' + (1994 + Math.max(0, Math.ceil(S.yr) - 1)), side: 't', r: 12 });
    if (R && !nar) { LB.push({ at: [bx, -BD / 2, bz - BH], text: 'the cut, from the side: ' + CUTN[p.cutat], sub: c.length + ' km long, one scale across and down', side: 'b', r: 26, colour: '#FFE08A' }); if (done && R.deepest > 0) { const q = R.quakes.reduce((m, v) => !v.standin && v.depth > (m ? m.depth : 0) ? v : m, null); if (q) LB.push({ at: [bx + q.x * bs, -q.off * bs, bz - q.depth * bs], text: 'the deepest: ' + q.depth.toFixed(0) + ' km', side: q.x > 0 ? 'l' : 'r', r: 26, colour: '#BFE0FF' }); if (R.shape === 'sheet' && R.overall) LB.push({ at: [bx + (R.line.x + (250 - R.line.depth) * R.line.perKm) * bs, -BD / 2, bz - 250 * bs], text: 'it slopes ' + R.overall.toFixed(0) + '° down', side: R.toward < 0 ? 'r' : 'l', r: 30, colour: '#8FE0FF' }); if (R.unknown > 0.5) LB.push({ at: [bx + BW * 0.25, -BD / 2, bz - 10 * bs], text: Math.round(R.unknown * 100) + ' % of these: depth not measured', sub: 'the list says “10 km” or “33 km” when nobody knows', side: 'b', r: 40 }); } LB.push({ at: [bx - BW * 0.27, -BD / 2, bz - 12 * bs], text: 'deepest hole ever: 12 km', side: 't', r: 28, colour: '#C9D4EA' }); }
    { const q = onG(c.lon, c.lat); G.handle(g, S, q, 'cutm', { r: 15 }); if (S.cutEnd) G.handle(g, S, onG(S.cutEnd[0], S.cutEnd[1]), 'cutd', { r: 10 }); if (early && !nar) LB.push({ at: q, text: 'the knife', sub: 'drag it to any edge', side: 'b', r: 40, colour: '#FFE08A' }); } G.labels(g, S, LB);
    const B0 = p.paint === 'on' && H5.H ? busy(p) : null;
    K0.header(g, !H5.H ? (H5.failed ? 'The list of quakes did not arrive. Check the connection and press Reset' : 'Fetching thirty years of quakes…') : S.ta < HWAIT ? 'An Earth of glass. Thirty years of real quakes are about to light up inside it' : B0 ? 'Gold: the busiest tenth of the Earth, 1994 to 2008. In the next 15 years ' + Math.round(100 * B0.hit.share) + ' % of large quakes fell on it' : !done ? (S.yr < p.years * 0.3 ? 'One spark for each quake, where and how deep it really was' : S.yr < p.years * 0.6 ? 'They keep to certain lines, year after year' : (nar ? 'Now look into the cut' : 'Now look into the cut: how deep do they go?')) : R ? (nar ? 'Seen from the side: ' + { sheet: 'a sloping sheet', thin: 'a thin layer', blur: 'a blur', empty: 'nearly nothing' }[R.shape] : 'From the side, ' + CUTN[p.cutat] + ' shows ' + SHAPES[R.shape] + (R.shape === 'sheet' ? ', ' + R.deepest.toFixed(0) + ' km deep' : '')) : '',
      'depths true, one scale' + (R ? ' · ' + fmtN(R.quakes.filter(q => q.when < 1994 + S.yr).length) + ' quakes in the cut' : '') + (nar ? '' : ' · yellow shallow, blue deepest · cut ' + p.cutwide + ' km wide'));
  }

  /* ============================================================
     5 · ONE PUSH, ALL ROUND THE EDGE
     ============================================================ */
  const MW = 1.50, MD = 1.14, MKM = 2900, MU = MW / MKM, MWAIT = 0.9, MRUN = 12, MGR = 0.62, KIC = { apart: '#FF7A4A', together: '#6CB8FF', past: '#A8E07A', nothing: '#C9D4EA' }, KIN = { apart: 'opens', together: 'closes', past: 'slides past', nothing: 'nothing' }, MARKS = ['', 'apart', 'together', 'past'];
  const turnOf = p => { const o = {}; String(p.turn || '').split(';').filter(Boolean).forEach(q => { const [i, a] = q.split(',').map(Number); if (isFinite(i) && isFinite(a)) o[i] = a; }); return o; };
  const mapP = p => ({ dir: p.dir, speed: p.mspeed, turn: turnOf(p), others: p.friend === 'same' ? [[0, 0], [p.mspeed * Math.sin(p.dir * Math.PI / 180), p.mspeed * Math.cos(p.dir * Math.PI / 180)], [0, 0], [0, 0]] : [] });
  function mapSetup(S) { S.map = M5.map.start(mapP(S.p)); S.marks = S.marks || {}; S.hist = []; if (S.p.where === 'real') hazData(); S.look5 = S.look5 || [-150, 30]; S.dv = [0, 0]; }
  function mapStep(S, dt) { const p = S.p; if (p.where === 'real') { if (!H5.H) hazData(); return; } if (S.ta < MWAIT || S.map.t >= p.mrun - 1e-9 || S.dirHeld) return; const h = Math.min(p.mrun - S.map.t, dt * Math.max(p.mrun, 4) / MRUN); M5.map.step(S.map, mapP(p), h); const a = p.dir * Math.PI / 180; S.dv[0] += p.mspeed * h * Math.sin(a); S.dv[1] += p.mspeed * h * Math.cos(a); }
  const markScore = S => { const R = S.map.rows, on = R.filter(r => S.marks[r.i]), ok = on.filter(r => S.marks[r.i] === r.kind); return { on: on.length, ok: ok.length }; };
  const mapKey = p => { const L = M5.map.stretches(mapP(p)), k = new Set(L.map(s => s.kind)); k.delete('nothing'); return !k.size ? 'none' : k.size >= 3 ? 'three' : 'one'; };
  function drawMap(S, g) { if (S.p.where === 'real') return drawReal(S, g);
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, M = S.map, nar = g.w < K0.NARROW, R = M.rows.length ? M.rows : M5.map.stretches(mapP(p)), L = M5.map.stretches(mapP(p)), a = p.dir * Math.PI / 180, gone = Math.hypot(S.dv[0], S.dv[1]), done = M.t >= p.mrun - 1e-9;
    const sc = G.scene(S, 'map', K => {
      const T = K.T; K.lab({ w: 2.3, d: 1.8, top: 'slate', room: 1.0 }); const B = A.plateTable(K, { w: MW, d: MD, km: MKM, ex: 20, n: 12, land: M5.map.NEXT.map(v => v === 'land'), at: [0, 0, 0.13] }), ar = K.arrow('#FFD24A', 0.014), acr = Array.from({ length: 12 }, () => K.arrow('#FFFFFF', 0.0045)), alo = Array.from({ length: 12 }, () => K.arrow('#C8E6A8', 0.0045)), ring = K.mesh(new T.TorusGeometry(0.155, 0.0045, 10, 72), 'glow', { m: { color: '#FFD24A' }, cast: false }), sy = Array.from({ length: 12 }, () => { const s = K.screen(0.105, 0.105, { px: 160, clear: true, lit: false }); s.renderOrder = 9; return s; }); void T;
      return s => { const p = s.p, L = M5.map.stretches(mapP(p)), a = p.dir * Math.PI / 180, dv = s.dv, code = L.map(q => q.kind === 'apart' ? 1 : q.kind === 'together' ? (q.under === 'plate' ? 2 : 3) : q.kind === 'past' ? 4 : 0); B.show({ C: M5.map.outline(turnOf(p)), d: dv, kind: code, t: s.ta }); const z = 0.20, cx = dv[0] * MU, cy = dv[1] * MU; ring.position.set(cx, cy, z); ar.visible = p.mspeed > 0; if (ar.visible) ar.set([cx - Math.sin(a) * 0.10, cy - Math.cos(a) * 0.10, z], [cx + Math.sin(a) * (0.05 + 0.10 * p.mspeed / 50), cy + Math.cos(a) * (0.05 + 0.10 * p.mspeed / 50), z]);
        L.forEach((q, i) => { const k = 0.10 / 50, hx = q.mid[0] * MU, hy = q.mid[1] * MU, on = p.show5 === 'on' && s.ta > MWAIT + 0.5, ca = Math.abs(q.across), tx = q.to[0] - q.from[0], ty = q.to[1] - q.from[1]; acr[i].visible = on && ca > 3; if (acr[i].visible) { const v = q.across < 0 ? 1 : -1, o = q.out; acr[i].set([hx - o[0] * v * ca * k * 0.5, hy - o[1] * v * ca * k * 0.5, z], [hx + o[0] * v * ca * k * 0.5, hy + o[1] * v * ca * k * 0.5, z]); } alo[i].visible = on && Math.abs(q.along) > 3; if (alo[i].visible) { const v = q.along * k * 0.5, ux = tx / q.len, uy = ty / q.len; alo[i].set([hx - ux * v, hy - uy * v, z], [hx + ux * v, hy + uy * v, z]); }
          const m = s.marks[i] || '', S5 = sy[i]; S5.visible = !!m; if (m) { S5.position.set(hx + q.out[0] * 0.105, hy + q.out[1] * 0.105, z + 0.01); S5.rotation.z = Math.atan2(ty, tx); S5.paint(m, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = 'rgba(16,22,31,.88)'; x.beginPath(); x.arc(w / 2, h / 2, w * 0.48, 0, 7); x.fill(); x.strokeStyle = x.fillStyle = KIC[m]; x.lineWidth = w * 0.055; const ln = (a, b, c, d) => { x.beginPath(); x.moveTo(a * w, b * h); x.lineTo(c * w, d * h); x.stroke(); }; if (m === 'apart') { ln(0.16, 0.44, 0.84, 0.44); ln(0.16, 0.56, 0.84, 0.56); } else if (m === 'together') { ln(0.14, 0.60, 0.86, 0.60); for (let t = 0; t < 3; t++) { x.beginPath(); x.moveTo(w * (0.22 + t * 0.22), h * 0.60); x.lineTo(w * (0.34 + t * 0.22), h * 0.60); x.lineTo(w * (0.28 + t * 0.22), h * 0.40); x.fill(); } } else { ln(0.14, 0.5, 0.86, 0.5); ln(0.30, 0.38, 0.72, 0.38); ln(0.72, 0.38, 0.62, 0.30); ln(0.70, 0.62, 0.28, 0.62); ln(0.28, 0.62, 0.38, 0.70); } }); } }); };
    }, { radius: 1.2, focus: [0, 0, 0.1], env: 0.65, frame: [[-0.80, -0.62, 0.05], [0.80, 0.60, 0.24]], view: { theta: -1.57, phi: 0.92 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const LB = [], z = 0.20, cx = S.dv[0] * MU, cy = S.dv[1] * MU, top = k => R.filter(r => r.kind === k).sort((x, y) => Math.abs(k === 'past' ? y.along : y.across) - Math.abs(k === 'past' ? x.along : x.across))[0], sc2 = markScore(S), all = sc2.on === 12;
    if (gone > 60 && p.show5 === 'on') [['apart', 'new floor, ', 'opened'], ['together', 'floor lost, ', 'closed'], ['past', 'slid past, ', 'slid']].forEach(([k, n, f]) => { const r = top(k); if (!r) return; LB.push({ at: [r.mid[0] * MU, r.mid[1] * MU, 0.16], text: nar ? KIN[k] : n + Math.abs(r[f]).toFixed(0) + ' km', sub: nar ? null : (k === 'past' ? 'along ' + Math.abs(r.along).toFixed(0) : 'across ' + Math.abs(r.across).toFixed(0)) + ' mm a year' + (r.slant ? ', and slanting' : ''), side: r.out[0] < 0 ? 'l' : 'r', r: 46, colour: KIC[k] }); });
    if (S.ta < MWAIT + 0.8) LB.push({ at: [cx, cy, z], text: 'one stiff plate', sub: nar ? null : 'turn the gold arrow to push it another way', side: 'b', r: 60 });
    G.handle(g, S, [cx + Math.sin(a) * 0.155, cy + Math.cos(a) * 0.155, z], 'dir', { r: 14 }); L.forEach(q => G.handle(g, S, [q.mid[0] * MU + q.out[0] * 0.105, q.mid[1] * MU + q.out[1] * 0.105, z], 'mark-' + q.i, { r: nar ? 9 : 12 })); G.labels(g, S, LB);
    const nk = new Set(L.map(q => q.kind)); nk.delete('nothing'); const T = M.tally;
    K0.header(g, S.ta < MWAIT ? (nar ? 'Push it one way: what of its edges?' : 'A stiff plate, set into its neighbours. Push it one way: what happens at its edges?') : p.mspeed <= 0 ? 'No push: a map of dead lines' : all && done ? sc2.ok + ' of your 12 signs are right' : nk.size >= 3 ? (nar ? 'One push: opens, closes, slides past' : 'One plate, one push: it opens behind, closes in front, and slides past at the sides') : nk.size === 0 ? 'It moves with its neighbours: nothing happens at the edges' : 'This push gives only ' + [...nk].map(k => KIN[k]).join(' and '),
      'heights drawn 20 times too tall · ' + M.t.toFixed(1) + ' of ' + p.mrun + ' million years' + (nar ? '' : ' · made ' + fmtN(Math.round(T.made / 1000) * 1000) + ' km², lost ' + fmtN(Math.round(T.lost / 1000) * 1000) + ' km²' + (sc2.on ? ' · ' + sc2.on + ' of 12 signs set' : '')));
  }
  const realRows = p => p.rdir === 'true' ? M5.map.REAL : M5.map.realWith(p.dir, p.mspeed);
  function drawReal(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, nar = g.w < K0.NARROW, rows = realRows(p), RAD = Math.PI / 180, L0 = S.look5, f0 = M5.haz.vec(L0[0], L0[1]), e0 = [-Math.sin(L0[0] * RAD), Math.cos(L0[0] * RAD), 0], n0 = [f0[1] * e0[2] - f0[2] * e0[1], f0[2] * e0[0] - f0[0] * e0[2], f0[0] * e0[1] - f0[1] * e0[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], onG = (lo, la, k) => { const v = M5.haz.vec(lo, la); return [MGR * k * dot(v, e0), -MGR * k * dot(v, f0), MGR * k * dot(v, n0)]; }, step2 = (lo, la, way, km) => { const c = Math.cos(la * RAD); return [lo + km * Math.sin(way * RAD) / 111.2 / Math.max(0.2, c), la + km * Math.cos(way * RAD) / 111.2]; };
    const sc = G.scene(S, 'mapreal', K => {
      const T = K.T, E = A.glassEarth(K, { r: MGR, al: 0.95 }); if (window.EARTH) window.EARTH.load(() => { if (window.EARTHDATA) E.picture(window.EARTHDATA.day); }); const stars = K.swarm(500, 0.012, 'glow', { seg: 5, cast: false, m: { color: '#FFFFFF' } }); for (let i = 0; i < 500; i++) { const a = A.hash(i, 1, 3) * TAU, z = -0.45 + 1.3 * A.hash(i, 2, 3), r = 9; stars.at(i, Math.cos(a) * r, Math.sin(a) * r, z * r * 0.8, 0.25 + 1.0 * Math.pow(A.hash(i, 3, 3), 5)); } stars.done(); const LN = {}; ['apart', 'together', 'past'].forEach(k => { const l = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: KIC[k], toneMapped: false })); l.renderOrder = 7; l.frustumCulled = false; E.ball.add(l); LN[k] = l; }); let had = false; const ar = Array.from({ length: 14 }, () => K.arrow('#FFFFFF', 0.0055));
      return s => { const H = H5.H; if (H && !had) { had = true; const P = { apart: [], together: [], past: [] }; H.edges.forEach(e => { for (let i = 1; i < e.v.length; i++) P[e.kind].push(...e.v[i - 1].map(x => x * MGR * 1.004), ...e.v[i].map(x => x * MGR * 1.004)); }); Object.keys(P).forEach(k => LN[k].geometry.setAttribute('position', new T.BufferAttribute(new Float32Array(P[k]), 3))); } E.spin(s.look5[0], s.look5[1]); Object.values(LN).forEach(l => { l.visible = s.p.show5 === 'on'; }); const R = realRows(s.p); R.forEach((r, i) => { const a = ar[i], q = E.at(r.lon, r.lat, -60); a.visible = q[1] < -0.12 && r.mm > 2; if (!a.visible) return; const t = [r.lon + r.mm * 22 * Math.sin(r.toward * RAD) / 111.2 / Math.max(0.2, Math.cos(r.lat * RAD)), r.lat + r.mm * 22 * Math.cos(r.toward * RAD) / 111.2]; a.set(q, E.at(t[0], t[1], -60)); }); };
    }, { radius: 1.0, focus: [0, 0, 0], env: 0.5, key: 2.6, frame: [[-0.72, -0.62, -0.56], [0.72, 0.1, 0.56]], frameN: [[-0.60, -0.62, -0.60], [0.60, 0.1, 0.60]], view: { theta: -1.57, phi: 0.10 } });
    G.draw(g, S, sc, { bg: '#05070C' }); void step2;
    const LB = []; rows.forEach((r, i) => { const q = onG(r.lon, r.lat, 1.01); if (q[1] > -0.16) return; const on = S.pick === i; if (on || (!nar && r.ask && S.pick == null && p.show5 === 'on' && [0, 2, 7, 10, 12].includes(i))) LB.push({ at: q, text: r.name + ': ' + KIN[r.kind], sub: nar ? null : r.ask ? 'across ' + Math.abs(r.across).toFixed(0) + (r.across > 0 ? ' opening' : ' closing') + ', along ' + Math.abs(r.along).toFixed(0) + ' mm a year' : 'another plate here: ' + r.plates[0] + ' against ' + r.plates[1], side: q[0] < 0 ? 'l' : 'r', r: 40, colour: KIC[r.kind] }); G.handle(g, S, q, 'real-' + i, { r: nar ? 8 : 10 }); });
    G.handle(g, S, [0, -MGR * 0.98, -MGR * 0.62], 'spin5', { r: 15 }); G.labels(g, S, LB);
    const pk = S.pick != null ? rows[S.pick] : null;
    K0.header(g, p.rdir === 'true' ? (pk ? pk.name + ': the ' + pk.plates[0] + ' plate, seen from ' + pk.plates[1] + ', moves ' + pk.mm.toFixed(0) + ' mm a year' : nar ? 'The real Pacific plate' : 'The real Pacific plate: one way of moving, and every kind of edge along it') : 'If the Pacific plate were pushed toward ' + p.dir + '°, its edges would change their kind', (nar ? 'each arrow: 22 million years of movement' : 'orange opens · blue closes · green slides past · each arrow shows how far it goes in 22 million years'));
  }

  /* ============================================================
     3 · WIND UP A FAULT
     ============================================================ */
  const TRW = 1.40, TRD = 0.86, TKM = 200, TU = TRW / TKM, TWAIT = 1.0, SHOW = 5000, QT = 2.6, TDEEP = 24, TRZ = 0.0062;        // scene: x across the fault, y along it; sideways bend SHOW times too large; depth TRZ units a km
  const traP = p => ({ speed: p.rate, grip: p.grip, lock: p.lock, seed: p.seed });
  const TRE = {}; const traEnd = p => { const k = JSON.stringify([traP(p), p.wind]); return TRE[k] || (TRE[k] = M5.tra.run(Object.assign({ years: p.wind }, traP(p)))); };
  function traSetup(S) { S.tra = M5.tra.start(traP(S.p)); S.hist = [[0, 0, 0]]; S.quake = null; S.said = 0; }
  /* years pass until the student's crank is where they left it; when the fault lets go the clock drops to seconds */
  function traStep(S, dt) {
    const p = S.p, Q = S.tra; if (S.ta < TWAIT) return; if (S.quake) { S.quake.f = Math.min(1, S.quake.f + dt / QT); if (S.quake.f >= 1) { S.quake.rest = (S.quake.rest || 0) + dt; if (S.quake.rest > 1.6) S.quake = null; } return; }
    const room = p.wind - Q.t; if (room <= 1e-9) return; const n = Q.quakes.length; let h = Math.min(room, dt * 9), was; if (p.grip > 0 && p.rate > 0) { const need = (M5.tra.holds({ grip: p.grip, seed: Q.seed }, n) - Q.bend) / (p.rate / 1000); if (need <= h) { h = Math.max(need, 0) + 1e-9; was = 1; } }
    M5.tra.step(Q, traP(p), h); if (was && Q.quakes.length > n) { S.quake = { f: 0, q: Q.quakes[Q.quakes.length - 1] }; S.said++; } const l = S.hist[S.hist.length - 1]; if (Q.t - l[0] > 1.5 || was) S.hist.push([Q.t, Q.moved, Q.creek, Q.bend]);
  }
  const postAt = (S, x) => S.quake ? M5.tra.during(S.tra, S.quake.q, x, smooth(0, 1, S.quake.f)) : M5.tra.post(S.tra, x), mWay = v => v < 0.995 ? (100 * v).toFixed(0) + ' cm' : v.toFixed(1) + ' m';
  const bendK = 0.001 * TU * SHOW, yTop = 0.26;
  function drawTransform(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, Q = S.tra, nar = S.stageNar = g.w < K0.NARROW, qk = S.quake, f = qk ? qk.f : 0, wrap = v => v;
    const sc = G.scene(S, 'transform' + nar, K => {
      const T = K.T, sky = K.sky({ elevation: 40, azimuth: 225, clouds: 0, haze: 0.45 }), back = A.backdrop(K, { top: '#C9DFEE', mid: '#A9C0CC', low: '#6E7F78' }); sky.sun(40, 225); void back; const F = A.faultLand(K, { w: TRW, d: TRD, km: TKM, deep: TDEEP, dz: TRZ });
      const N = 27, posts = K.swarm(N, new T.CylinderGeometry(0.0042, 0.0042, 0.050, 8).rotateX(Math.PI / 2).translate(0, 0, 0.025), 'gloss', { m: { color: '#FFFFFF' } }), tops = K.swarm(N, 0.0072, 'gloss', { m: { color: '#FF5A2A' } }), ghost = K.swarm(60, 0.0030, 'glow', { seg: 6, m: { color: '#FFFFFF', transparent: true, opacity: 0.65 }, cast: false });
      const drum = K.group({ at: [nar ? 0.52 : 0, -TRD / 2 - 0.15, -0.235] }), wheel = K.group({ in: drum, at: [0, -0.03, 0.10] }); K.mesh(new T.TorusGeometry(0.085, 0.009, 12, 56).rotateX(Math.PI / 2), 'brass', { in: wheel }); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 4; K.rod([Math.cos(a) * 0.084, 0, Math.sin(a) * 0.084], [-Math.cos(a) * 0.084, 0, -Math.sin(a) * 0.084], 0.0045, 'brass', { in: wheel }); }); K.sphere(0.014, 'gloss', { in: wheel, at: [0.085, -0.016, 0], m: { color: '#D8483A' } }); K.box([0.05, 0.05, 0.10], 'castIron', { in: drum, at: [0, 0.02, 0.05], bevel: 0.004 }); K.box([0.22, 0.10, 0.012], 'castIron', { in: drum, at: [0, 0.01, 0], bevel: 0.003 });
      const ar = [-1, 1].map(s => ({ s, a: K.arrow('#FFD36B', 0.0075) })), board = tallyBoard(K, { w: nar ? 1.0 : 0.60, h: nar ? 0.19 : 0.135, at: [nar ? -0.16 : -0.43, -TRD / 2 - 0.13, -0.235], rot: [Math.PI / 2 - 0.62, 0, 0] }), mb = K.meter('BEND STORED, m', { at: [0.27, -TRD / 2 - 0.14, -0.29], w: 0.29, h: 0.14, rot: [-0.62, 0, 0] }), my = K.meter('YEARS', { at: [0.59, -TRD / 2 - 0.14, -0.29], w: 0.29, h: 0.14, rot: [-0.62, 0, 0] }); mb.visible = my.visible = !nar;
      return s => {
        const Q = s.tra, qk = s.quake, D = x => postAt(s, x), f = qk ? smooth(0, 1, qk.f) : 0, shake = qk && qk.f < 1 ? Math.sin(s.ta * 60) * 0.0016 * Math.sin(Math.PI * qk.f) : 0; F.show({ D, k: bendK, lock: Q.lock, bend: qk ? qk.q.slip * (1 - f) : Q.bend, creek: Q.creek - (qk ? qk.q.slip * (1 - f) : 0), t: s.ta, slip: qk ? Math.sin(Math.PI * Math.min(1, qk.f)) : 0 }); F.position.x = shake;
        for (let i = 0; i < N; i++) { let x = (i - 13) / 13 * 0.94; x = 100 * Math.sign(x) * Math.pow(Math.abs(x), 1.5); if (i === 13) x = 0.6; const y = s.p.posts / 100 * TRD / 2 * 0.7 + D(x) * bendK, X = x * TU, z = F.zAt(X, y); posts.at(i, X, y, z, 1); tops.at(i, X, y, z + 0.052, 1); } posts.done(N); tops.done(N); let n = 0; for (let i = 0; i < 60; i++) { const X = (i / 59 - 0.5) * TRW * 0.96, y = s.p.posts / 100 * TRD / 2 * 0.7; ghost.at(n++, X, y, F.zAt(X, y) + 0.004, 1); } ghost.done(n);
        wheel.rotation.y = -Q.t * 0.12; ar.forEach(q => { const v = s.p.rate / 50; q.a.visible = v > 0.01; if (q.a.visible) q.a.set([q.s * TRW * 0.47, -q.s * 0.16 * v - q.s * 0.02, 0.09], [q.s * TRW * 0.47, q.s * 0.16 * v, 0.09]); });
        board.count(Object.assign({}, Q.tally, { past: Q.creek - (qk ? qk.q.slip * (1 - f) : 0) }), 'm', 1); mb.show((qk ? qk.q.slip * (1 - f) : Q.bend).toFixed(1), '', qk ? '#FF7A4A' : '#FFD36B'); my.show(fmtN(Math.round(Q.t)), '', '#8FD0FF');
      };
    }, { radius: 1.0, focus: [0, 0, 0], env: 0.7, frame: [[-0.76, -0.60, -0.30], [0.76, 0.42, 0.06]], frameN: [[-0.72, -0.60, -0.36], [0.72, 0.42, 0.06]], view: { theta: -1.50, phi: 0.80 } });
    G.draw(g, S, sc, {});
    const LB = [], y0 = p.posts / 100 * TRD / 2 * 0.7, P = x => [x * TU, y0 + postAt(S, x) * bendK, 0.055], early = S.ta < TWAIT + 0.7;
    if (early) LB.push({ at: [0, -TRD * 0.36, 0.01], text: 'the fault', sub: p.grip > 0 ? 'stuck, ' + p.lock + ' km deep' : 'greased', side: 'r', r: 24 }); if (early && !nar) LB.push({ at: P(-40), text: 'a straight row of posts', side: 't', r: 24, colour: '#FFC9A8' }); if (!nar && Q.t > 5) [[1.5, 'close to the fault', Q.quakes.length ? 't' : 'b'], [90, 'far away', 't']].forEach(([x, n, sd]) => LB.push({ at: P(x), text: n, sub: 'moved ' + mWay(Math.abs(postAt(S, x))), side: sd, r: 30, colour: '#FFC9A8' }));
    if (Q.creek > 0.2) LB.push({ at: [0.012, -TRD * 0.30 + Q.creek * bendK * 0, 0.01], text: nar ? 'the creek is cut' : 'the creek is cut and shifted', sub: nar ? null : mWay(Q.creek - (qk ? qk.q.slip * (1 - smooth(0, 1, f)) : 0)), side: 'l', r: 40, colour: '#BFE2FF' });
    G.handle(g, S, [nar ? 0.52 : 0, -TRD / 2 - 0.19, -0.135], 'crank', { r: 20 }); G.handle(g, S, [TRW / 2 * 0.985, y0, 0.03], 'posts', { r: 11 }); G.labels(g, S, LB);
    const nq = Q.quakes.length;
    K0.header(g, qk ? (qk.f < 1 ? (nar ? 'It lets go!' : 'It lets go! The posts spring straight, in two halves') : 'The ground beside the fault jumped ' + mWay(qk.q.jump1) + (nar ? '' : '; a hundred km away it hardly stirred')) : S.ta < TWAIT ? (nar ? 'The fault is ' : 'Two plates slide past each other, but here the fault is ') + (p.grip > 0 ? 'stuck' : 'greased') + (nar ? '. What now?' : '. What will the row of posts do?') : p.rate <= 0 ? 'The plates do not move: nothing, ever' : Q.greased ? (nar ? 'Greased: it slips every day' : 'A greased fault slides a little every day: the row is cut, and nothing is stored up') : nq ? (nar ? 'Bending again: ' + Q.bend.toFixed(1) + ' m stored' : 'After the quake the slow bending began again: ' + Q.bend.toFixed(1) + ' m is stored already') : Q.bend > 0.3 ? (nar ? 'Bent, not broken: ' + Q.bend.toFixed(1) + ' m stored' : 'Nothing has broken. The land is bent like a spring: ' + Q.bend.toFixed(1) + ' m of movement is stored in it') : (nar ? 'Only the far edges move' : 'The far edges move every day. Beside the fault nothing does'),
      'sideways bend drawn ' + fmtN(SHOW) + ' times too large · ' + (qk ? 'the quake took about ' + (qk.q.seconds / 60).toFixed(1) + ' minutes' : fmtN(Math.round(Q.t)) + ' years, ' + p.rate + ' mm a year') + (nar ? '' : ' · ' + nq + (nq === 1 ? ' quake' : ' quakes') + ' · ground 200 km across'));
  }

  /* ============================================================
     THE LAB AS A WHOLE
     ============================================================ */
  const SETUPS = [
    { value: 'divergent', label: 'Pull a continent in two', teaches: ['E5.1'] },
    { value: 'convergent', label: 'Push two plates together', teaches: ['E5.2'] },
    { value: 'transform', label: 'Wind up a fault', teaches: ['E5.3'] },
    { value: 'hazards', label: 'Cut the glass Earth', teaches: ['E5.4'] },
    { value: 'map', label: 'One push, all round the edge', teaches: ['E5.5'] }
  ];
  const BASE = {
    setup: 'divergent', pull: 180, fast: 20, crust: 35, deepheat: 1350, px: 0, pz: 60,
    left: 'ocean', right: 'land', age: 100, age2: 40, push: 800, pace: 50, water: 'yes', tall: 'tall', tank: 'out',
    wind: 150, rate: 35, grip: 6, lock: 15, seed: 1, posts: 20,
    cutat: 'tonga', clon: -177, clat: -21, cdir: 113, cutwide: 400, minsize: 5, years: 30, volc: 'on', lines: 'on', paint: 'off',
    dir: 315, mspeed: 50, mrun: 5, turn: '', friend: 'still', where: 'table', show5: 'on', rdir: 'true'
  };
  const preset = o => Object.assign({}, BASE, o), is = v => S => S.p.setup === v;
  const START = { divergent: divSetup, convergent: conSetup, transform: traSetup, hazards: hazSetup, map: mapSetup }, STEP = { divergent: divStep, convergent: conStep, transform: traStep, hazards: hazStep, map: mapStep }, DRAW = { divergent: drawDivergent, convergent: drawConvergent, transform: drawTransform, hazards: drawHazards, map: drawMap };
  function setup(S) { if (!S.cam) S.cam = Camera({ theta: -1.57, phi: 0.2, dist: 2, fov: 0.62 }); S.ta = 0; S.gridAt = null; if (H5.failed) { H5.failed = H5.asked = false; } hazData(); START[S.p.setup](S); }
  /* pulling, pushing and winding go on from where they are; asking for less than has been done means starting again */
  function step(S, dt) {
    const p = S.p; if ((p.setup === 'divergent' && S.div.d > p.pull + 1) || (p.setup === 'convergent' && S.con.d > p.push + 2) || (p.setup === 'transform' && !S.quake && S.tra.t > p.wind + 0.5) || (p.setup === 'map' && p.where === 'table' && S.map.t > p.mrun + 0.05)) setup(S);
    S.ta += dt; STEP[p.setup](S, dt);
  }
  function drawStage(S, g) { DRAW[S.p.setup](S, g); }
  /* a place on a ball seen from the front, from the finger */
  function onBall(S, e, c, R, look) { const [a, b] = onPlane(S, [c[0], -R, c[2]], [1, 0, 0], [0, 0, 1], e), RAD = Math.PI / 180; let x = a / R, z = b / R; const r = Math.hypot(x, z); if (r > 0.96) { x *= 0.96 / r; z *= 0.96 / r; } const y = Math.sqrt(Math.max(0, 1 - x * x - z * z)), f = M5.haz.vec(look[0], look[1]), E = [-Math.sin(look[0] * RAD), Math.cos(look[0] * RAD), 0], N = [f[1] * E[2] - f[2] * E[1], f[2] * E[0] - f[0] * E[2], f[0] * E[1] - f[1] * E[0]], v = [0, 1, 2].map(i => f[i] * y + E[i] * x + N[i] * z); return [Math.atan2(v[1], v[0]) / RAD, Math.asin(clamp(v[2], -1, 1)) / RAD]; }
  const bearing = (a, b) => { const R = Math.PI / 180, l = (b[0] - a[0]) * R, y = Math.sin(l) * Math.cos(b[1] * R), x = Math.cos(a[1] * R) * Math.sin(b[1] * R) - Math.sin(a[1] * R) * Math.cos(b[1] * R) * Math.cos(l); return (Math.atan2(y, x) / R + 360) % 360; };
  function onDrag(S, e) {
    const p = S.p, id = e.id, mv = e.phase === 'move', nar = S._gl3 && S.stageW && S.stageW < 640; void nar; if (e.phase === 'start') S.moved = 0; else if (mv) S.moved = (S.moved || 0) + Math.abs(e.dx) + Math.abs(e.dy); const click = e.phase === 'end' && (S.moved || 0) <= 5;
    if (id === 'endR' || id === 'endL') { if (!mv) return; const u = dScale(S), x = Math.abs(onPlane(S, [0, 0, -0.10], [1, 0, 0], [0, 0, 1], e)[0]) - 0.14; p.pull = clamp(r10(2 * x / u - 400), Math.min(600, r10(S.div.d)), 600); return; }
    if (id === 'probe') { if (!mv) return; const u = dScale(S), k = S.div.long * u / DW, a = onPlane(S, [0, -DD / 2 * k, 0], [1, 0, 0], [0, 0, 1], e); p.px = clamp(Math.round(a[0] / u / 5) * 5, -300, 300); p.pz = clamp(Math.round(-M5.undrawZ(a[1] / u, DEX)), 2, 120); return; }
    if (id === 'pushL' || id === 'pushR') { if (!mv) return; p.push = clamp(r10(p.push + (id === 'pushL' ? 1 : -1) * e.dx * 3 + (S.pushRest || 0)), r10(S.con.d), 1500); return; }
    if (id === 'tank') { if (click) p.tank = p.tank === 'in' ? 'out' : 'in'; else if (mv && Math.abs(e.dy) > 2) p.tank = e.dy > 0 ? 'in' : 'out'; return; }
    if (id === 'crank') { const c = window.GL3.at(S, [S.stageNar ? 0.52 : 0, -TRD / 2 - 0.18, -0.135]), a = Math.atan2(e.y - c.y, e.x - c.x); if (e.phase === 'start') { S.crankA = a; S.crankY = p.wind = Math.max(p.wind > S.tra.t + 1 && S.ta > TWAIT ? Math.round(S.tra.t) : p.wind, Math.round(S.tra.t)); return; } if (!mv) return; let d = a - S.crankA; d = Math.atan2(Math.sin(d), Math.cos(d)); S.crankA = a; S.crankY = clamp(S.crankY + Math.abs(d) * 8, 0, 400); p.wind = Math.round(S.crankY); return; }
    if (id === 'posts') { if (!mv) return; p.posts = clamp(Math.round((2 * along(S, [TRW / 2 * 0.985, -TRD / 2 * 0.7, 0.03], [TRW / 2 * 0.985, TRD / 2 * 0.7, 0.03], e) - 1) * 20) * 5, -100, 100); return; }
    if (id === 'cutm' || id === 'cutd') { S.cutHeld = e.phase !== 'end'; if (!mv) return; const c = cutP(p), q = onBall(S, e, S.stageNar ? [0, 0, 0.50] : [HGX, 0, HGZ], HR, S.look); if (id === 'cutm') Object.assign(p, { clon: +q[0].toFixed(1), clat: clamp(+q[1].toFixed(1), -80, 80), cdir: c.dir, cutat: 'own' }); else Object.assign(p, { clon: c.lon, clat: c.lat, cdir: Math.round(bearing([c.lon, c.lat], q)) % 180, cutat: 'own' }); return; }
    if (id === 'dir') { S.dirHeld = e.phase !== 'end'; if (e.phase === 'end') { setup(S); return; } if (!mv) return; if (S.dv[0] || S.dv[1]) { S.dv = [0, 0]; S.map = M5.map.start(mapP(p)); S.ta = 0; } const a = onPlane(S, [0, 0, 0.20], [1, 0, 0], [0, 1, 0], e); p.dir = (Math.round(Math.atan2(a[0], a[1]) * 180 / Math.PI / 5) * 5 + 360) % 360; return; }
    if (id.startsWith('mark-')) { if (!click) return; const i = +id.slice(5); S.marks[i] = MARKS[(MARKS.indexOf(S.marks[i] || '') + 1) % 4]; S.pickE = i; return; }
    if (id.startsWith('real-')) { if (click) { const i = +id.slice(5); S.pick = S.pick === i ? null : i; } return; }
    if (id === 'spin5') { if (!mv) return; S.look5 = [S.look5[0] - e.dx * 0.35, clamp(S.look5[1] + e.dy * 0.35, -70, 70)]; }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const CO = '#FFB05A', CB = '#8FC7FF', CG = '#A8E07A', nice = (v, a) => Math.max(a, v) * 1.12;
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'divergent') { const H = S.hist, P = g.Plot({ xmin: 0, xmax: 600, ymin: -4, ymax: 3, xlabel: 'pulled, km', ylabel: 'middle, km above the sea', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(0, 'rgba(120,190,230,.7)', [4, 3]); P.tag(590, 0, 'the sea', '#8FC7FF', 'right', -9); P.line(H.map(q => [q[0], q[1]]), CO, 2.6); P.dot(S.div.d, S.div.e, 5, '#FFFFFF', '#0B0F18'); if (S.div.dPart > 0) { P.vline(S.div.dPart, 'rgba(255,255,255,.5)', [3, 3]); P.tag(S.div.dPart, 2.5, 'it parts', '#FFFFFF', 'left', 0); } }); return; }
    if (p.setup === 'convergent') { const H = S.hist, C = S.con, Kk = K.plotKey(g, [{ c: CO, label: 'highest ground' }].concat(C.under ? [{ c: CB, label: 'trench' }] : [])), P = g.Plot({ xmin: 0, xmax: 1500, ymin: C.under ? -12 : 0, ymax: 8, pad: { t: Kk.t }, xlabel: 'pushed together, km', ylabel: 'km above the sea', xfmt: v => fmtN(v), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(0, 'rgba(120,190,230,.5)', [4, 3]); P.line(H.map(q => [q[0], q[1]]), CO, 2.6); if (C.under) P.line(H.map(q => [q[0], -q[2]]), CB, 2.6); }); Kk.draw(P); return; }
    if (p.setup === 'transform') { const o = []; for (let x = -100; x <= 100; x += x > -6 && x < 6 ? 0.5 : 2) o.push([x === 0 ? 0.01 : x, postAt(S, x === 0 ? 0.01 : x)]); const m = Math.max(1, ...o.map(q => Math.abs(q[1]))) * 1.15, P = g.Plot({ xmin: -100, xmax: 100, ymin: -m, ymax: m, xlabel: 'km from the fault', ylabel: 'moved sideways, m', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => { P.vline(0, 'rgba(255,255,255,.4)', [3, 3]); P.line(o.filter(q => q[0] < 0), CO, 2.6); P.line(o.filter(q => q[0] > 0), CO, 2.6); [-90, -20, 20, 90].forEach(x => P.dot(x, postAt(S, x), 4, '#FF6A3A', '#0B0F18')); }); return; }
    if (p.setup === 'hazards') { const R = hazCut(p), P0 = { xmin: 0, xmax: 700, ymin: 0, ymax: 100, xlabel: 'km down', ylabel: '% of the quakes in the cut', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }; if (!R || !R.n) { const P = g.Plot(P0).frame(); P.clip(() => P.tag(350, 50, R ? 'no quakes in this cut' : 'fetching the list of quakes', '#A9B6D3', 'center', 0)); return; } const Q = R.quakes.filter(q => q.when < 1994 + S.yr), B = new Array(14).fill(0); Q.forEach(q => { B[Math.min(13, Math.floor(q.depth / 50))]++; }); const m = Math.max(...B) / Math.max(1, Q.length) * 100, P = g.Plot(Object.assign(P0, { ymax: Math.max(20, m * 1.15) })).frame(); P.clip(() => B.forEach((n, i) => { const h = 100 * n / Math.max(1, Q.length); g.ctx.save(); g.ctx.fillStyle = i < 2 ? '#FFC24A' : i < 6 ? '#FF5A6A' : '#7A8CFF'; g.ctx.fillRect(P.X(i * 50 + 4), P.Y(h), P.X(i * 50 + 46) - P.X(i * 50 + 4), P.Y(0) - P.Y(h)); g.ctx.restore(); })); return; }
    if (p.where === 'real') { const R = realRows(p).filter(r => r.ask), P = g.Plot({ xmin: -0.6, xmax: R.length - 0.4, ymin: -170, ymax: 170, xticks: [], xlabel: 'stretches of the real edge', ylabel: 'mm a year: closes − · opens +', xfmt: () => '', yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(0, 'rgba(255,255,255,.4)', []); R.forEach((r, i) => { g.ctx.save(); g.ctx.fillStyle = KIC[r.kind]; const a = P.Y(Math.max(0, r.across)), b = P.Y(Math.min(0, r.across)); g.ctx.fillRect(P.X(i - 0.3), a, P.X(i + 0.3) - P.X(i - 0.3), Math.max(2, b - a)); g.ctx.restore(); }); }); return; }
    const L = M5.map.stretches(mapP(p)), Kk = K.plotKey(g, [{ c: CO, box: true, label: 'across' }, { c: CG, box: true, label: 'along' }], 'the 12 stretches'), m = Math.max(20, p.mspeed) * 1.15, P = g.Plot({ xmin: -0.7, xmax: 11.7, ymin: -m, ymax: m, pad: { t: Kk.t }, xticks: [0, 2, 4, 6, 8, 10], xfmt: v => String(v + 1), xlabel: 'stretch, clockwise', ylabel: 'mm a year: opens +, closes −', yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(0, 'rgba(255,255,255,.4)', []); L.forEach((r, i) => [[r.across, CO, -0.36, -0.02], [r.along, CG, 0.02, 0.36]].forEach(([v, c, x0, x1]) => { g.ctx.save(); g.ctx.fillStyle = c; const a = P.Y(Math.max(0, v)), b = P.Y(Math.min(0, v)); g.ctx.fillRect(P.X(i + x0), a, P.X(i + x1) - P.X(i + x0), Math.max(1.5, b - a)); g.ctx.restore(); })); }); Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'divergent') { const H = S.hist, Kk = K.plotKey(g, [{ c: '#D8B394', label: 'old crust left' }, { c: CO, label: 'new rock from melt' }]), P = g.Plot({ xmin: 0, xmax: 600, ymin: 0, ymax: p.crust * 1.12, pad: { t: Kk.t }, xlabel: 'pulled, km', ylabel: 'km thick, in the middle', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(H.map(q => [q[0], q[2]]), '#D8B394', 2.6); P.line(H.map(q => [q[0], q[3] || 0]), CO, 2.6); }); Kk.draw(P); return; }
    if (p.setup === 'convergent') { const told = S.dunk > 2.6 || S.con.d > 60, o = []; for (let a = 3; a <= 150; a += 3) o.push([a, 1000 * M5.con.plate('ocean', a).excess]); const P = g.Plot({ xmin: 0, xmax: 150, ymin: -70, ymax: 70, xlabel: 'age of the sea floor, million years', ylabel: 'kg heavier per m³ than the rock below', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(0, 'rgba(255,214,107,.7)', [4, 3]); P.tag(148, 62, 'sinks', '#8FC7FF', 'right', 0); P.tag(148, -62, 'floats', CO, 'right', 0); if (!told) { P.tag(75, 20, 'lower the blocks into the tank to find out', '#A9B6D3', 'center', 0); return; } P.line(o, CB, 2.6); const l = 1000 * M5.con.plate('land').excess; P.hline(l, '#D8B394', []); P.tag(6, l, 'a continent', '#D8B394', 'left', -9); [['left', p.age, '#8FD0FF'], ['right', p.age2, '#FFC56B']].forEach(([k, a, c]) => { if (p[k] === 'ocean') { const y = 1000 * M5.con.plate('ocean', a).excess; P.dot(a, y, 5, c, '#0B0F18'); P.tag(a, y, k, c, 'left', 12); } }); }); return; }
    if (p.setup === 'transform') { const H = S.hist, P = g.Plot({ xmin: 0, xmax: Math.max(150, p.wind), ymin: 0, ymax: Math.max(3, p.grip * 1.45), xlabel: 'years', ylabel: 'bend stored, m', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { const o = []; H.forEach((q, i) => { if (i && q[2] > H[i - 1][2] + 0.01 && p.grip > 0) { o.push([q[0], q[2] - H[i - 1][2]]); } o.push([q[0], q[3] || 0]); }); P.line(o, '#FF8A4A', 2.6); S.tra.quakes.forEach((q, i) => { P.vline(q.t, 'rgba(255,255,255,.4)', [3, 3]); if (i < 3) P.tag(q.t, Math.max(3, p.grip * 1.45) * 0.93, 'quake', '#FFFFFF', 'right', 0); }); if (S.tra.greased) P.tag(Math.max(150, p.wind) / 2, 1.5, 'greased: nothing is stored', '#A9B6D3', 'center', 0); }); return; }
    if (p.setup === 'hazards') { const R = hazCut(p), P = g.Plot({ xmin: 0, xmax: 700, ymin: 0, ymax: 700, xlabel: 'km from the trench', ylabel: 'middle depth, km', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { if (!R || R.trench == null || S.yr < p.years - 0.01) { P.tag(350, 350, !R || S.yr < p.years - 0.01 ? 'drawn when all the years are in' : 'no trench in this cut', '#A9B6D3', 'center', 0); return; } const T = M5.haz.byDistance(R, R.trench, R.toward, 100, 7).filter(q => q.n >= 4); P.line(T.map(q => [(q.from + q.to) / 2, q.depth]), '#8FE0FF', 2.2); T.forEach(q => P.dot((q.from + q.to) / 2, q.depth, 5, '#8FE0FF', '#0B0F18')); }); return; }
    const real = p.where === 'real', i = real ? (S.pick != null ? S.pick : 2) : (S.pickE || 0), o1 = [], o2 = []; for (let a = 0; a <= 360; a += 10) { const r = real ? M5.map.realWith(a, p.rdir === 'true' ? M5.map.REAL[i].mm : p.mspeed)[i] : M5.map.stretches(Object.assign(mapP(p), { dir: a }))[i]; o1.push([a, r.across]); o2.push([a, r.along]); }
    const m = Math.max(20, ...o1.concat(o2).map(q => Math.abs(q[1]))) * 1.15, Kk = K.plotKey(g, [{ c: CO, label: 'across' }, { c: CG, label: 'along' }], real ? M5.map.REAL[i].name : 'stretch ' + (i + 1)), P = g.Plot({ xmin: 0, xmax: 360, ymin: -m, ymax: m, pad: { t: Kk.t }, xticks: [0, 90, 180, 270, 360], xlabel: 'push toward: 0 north, 90 east', ylabel: 'mm a year', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(), now = real && p.rdir === 'true' ? M5.map.REAL[i].toward : p.dir; P.clip(() => { P.hline(0, 'rgba(255,255,255,.4)', []); P.line(o1, CO, 2.4); P.line(o2, CG, 2.4); P.vline(now, '#FFD66B', [3, 3]); P.tag(now, m * 0.9, 'now', '#FFD66B', now > 200 ? 'right' : 'left', 0); }); Kk.draw(P);
  }

  /* ============================================================
     READINGS, SUMS AND NOTES
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'divergent') { const D = S.div, q = M5.div.probe(D, clamp(p.px, -D.long / 2, D.long / 2), p.pz); return [{ label: 'Pulled so far', value: D.d.toFixed(0), unit: 'km', hint: p.fast + ' mm a year' }, { label: 'Middle has sunk', value: D.valley > 0.02 ? fmtN(r10(D.valley * 1000)) : '0', unit: 'm', flag: 'accent', hint: D.e < 0 ? fmtN(r10(-D.e * 1000)) + ' m under the sea' : fmtN(r10(D.e * 1000)) + ' m above the sea' }, { label: 'Old crust left there', value: D.crust.toFixed(0), unit: 'km', hint: 'it was ' + p.crust + ' km' }, { label: 'New rock from melt', value: D.melt.toFixed(1), unit: 'km thick' }, { label: 'At the probe', value: q.T.toFixed(0), unit: '°C', hint: q.rock + ', ' + p.pz + ' km down, ' + Math.abs(p.px) + ' km ' + (p.px < 0 ? 'left' : 'right') }, { label: 'It would melt there at', value: q.need.toFixed(0), unit: '°C', hint: q.melted > 0 ? (100 * q.melted).toFixed(0) + ' % of it has melted' : 'so it is solid' }, { label: 'Time', value: D.t.toFixed(1), unit: 'million years' }, { label: 'Deep rock', value: fmtN(p.deepheat), unit: '°C' }]; }
    if (p.setup === 'convergent') { const C = S.con, w = k => S.dunk > 2.6 ? (C[k].heavy ? 'sinks' : 'floats') : 'not weighed'; return [{ label: 'Pushed together', value: C.d.toFixed(0), unit: 'km', hint: p.pace + ' mm a year' }, { label: 'Going under', value: C.d < 30 ? '?' : C.under ? 'the ' + C.under : 'neither', unit: C.d < 30 || !C.under ? '' : 'plate', flag: 'accent' }, { label: 'Trench', value: C.under && C.d > 5 ? C.trench.toFixed(1) : 'none', unit: C.under && C.d > 5 ? 'km under the sea' : '' }, { label: 'Highest ground', value: Math.abs(C.peak).toFixed(1), unit: C.peak < 0 ? 'km under the sea' : 'km above the sea' }, { label: 'Thickest crust', value: C.crust.toFixed(0), unit: 'km', hint: C.root > 1 ? 'root ' + C.root.toFixed(0) + ' km' : null }, { label: 'Volcanoes', value: C.arcOn ? 'a line of them' : 'none', unit: '', hint: C.arcOn ? C.arcAt.toFixed(0) + ' km from the trench' : p.water === 'yes' ? null : 'the floor is dry' }, { label: 'Left block', value: w('left'), unit: '', hint: 'in the tank' }, { label: 'Right block', value: w('right'), unit: '', hint: 'in the tank' }]; }
    if (p.setup === 'transform') { const Q = S.tra, k = S.quake, v = k ? k.q.slip * (1 - smooth(0, 1, k.f)) : Q.bend; return [{ label: 'Years wound', value: fmtN(Math.round(Q.t)), unit: 'years', hint: p.rate + ' mm a year' }, { label: 'Bend stored', value: v.toFixed(2), unit: 'm', flag: 'accent' }, { label: 'Post at 1 km', value: mWay(Math.abs(postAt(S, 1))), unit: 'moved' }, { label: 'Post at 20 km', value: mWay(Math.abs(postAt(S, 20))), unit: 'moved' }, { label: 'Post at 100 km', value: mWay(Math.abs(postAt(S, 100))), unit: 'moved' }, { label: 'The creek is cut by', value: (Q.creek - (k ? v : 0)).toFixed(1), unit: 'm' }, { label: 'Quakes', value: String(Q.quakes.length), unit: '', hint: Q.quakes.length ? 'last one slipped ' + Q.quakes[Q.quakes.length - 1].slip.toFixed(1) + ' m' : 'nobody can say when' }, { label: 'Fault', value: p.grip > 0 ? 'stuck' : 'greased', unit: 'no. ' + p.seed, hint: p.grip > 0 ? 'holds about ' + p.grip + ' m, ' + p.lock + ' km deep' : 'it creeps' }]; }
    if (p.setup === 'hazards') { const R = hazCut(p), n = v => R ? v : '…', done = S.yr >= p.years - 0.01; return [{ label: 'The cut', value: CUTN[p.cutat], unit: '', hint: p.cutat === 'own' ? 'at ' + Math.abs(p.clat).toFixed(0) + '° ' + (p.clat < 0 ? 'south' : 'north') + ', ' + Math.abs(p.clon).toFixed(0) + '° ' + (p.clon < 0 ? 'west' : 'east') : null }, { label: 'Quakes in it', value: n(R && fmtN(R.quakes.filter(q => q.when < 1994 + S.yr).length)), unit: 'of size ' + p.minsize.toFixed(1) + ' or more' }, { label: 'Deepest', value: done ? n(R && R.deepest.toFixed(0)) : '?', unit: 'km', flag: 'accent' }, { label: 'Deeper than 300 km', value: done ? n(R && (100 * R.deepShare).toFixed(0)) : '?', unit: '% of them' }, { label: 'From the side', value: done && R ? { sheet: 'a slope', thin: 'a thin layer', blur: 'a blur', empty: 'nearly empty' }[R.shape] : '?', unit: '', hint: done && R && R.overall ? 'going down at ' + R.overall.toFixed(0) + '°' : null }, { label: 'Depth not measured', value: n(R && (100 * R.unknown).toFixed(0)), unit: '% of them' }, { label: 'Volcanoes in the cut', value: n(R && String(R.volcanoes.length)), unit: '' }, { label: 'Years shown', value: S.yr.toFixed(0), unit: 'of ' + p.years }]; }
    if (p.where === 'real') { const r = realRows(p)[S.pick != null ? S.pick : 2]; return [{ label: 'Stretch', value: r.name, unit: '' }, { label: 'The plates', value: r.plates[0], unit: '', hint: 'seen from ' + r.plates[1] }, { label: 'Moves', value: r.mm.toFixed(0), unit: 'mm a year', hint: 'toward ' + r.toward.toFixed(0) + '°' }, { label: 'The edge runs', value: String(r.way), unit: '° from north' }, { label: 'Across the edge', value: Math.abs(r.across).toFixed(0), unit: 'mm a year', hint: r.across > 0 ? 'opening' : 'closing', flag: 'accent' }, { label: 'Along the edge', value: Math.abs(r.along).toFixed(0), unit: 'mm a year' }, { label: 'So this edge', value: KIN[r.kind], unit: '' }]; }
    const M = S.map, L = M5.map.stretches(mapP(p)), c = k => L.filter(q => q.kind === k).length, m = markScore(S), done = M.t >= p.mrun - 1e-9; return [{ label: 'Pushed toward', value: String(p.dir), unit: '°', hint: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(p.dir / 45) % 8] }, { label: 'Gone so far', value: (M.t * p.mspeed).toFixed(0), unit: 'km', hint: p.mspeed + ' mm a year' }, { label: 'Edges that open', value: String(c('apart')), unit: 'of 12' }, { label: 'Edges that close', value: String(c('together')), unit: 'of 12' }, { label: 'Edges that slide', value: String(c('past')), unit: 'of 12' }, { label: 'Floor made', value: fmtN(Math.round(M.tally.made / 1000) * 1000), unit: 'km²', flag: 'accent' }, { label: 'Floor lost', value: fmtN(Math.round(M.tally.lost / 1000) * 1000), unit: 'km²' }, { label: 'Your signs', value: done && m.on ? m.ok + ' right' : String(m.on), unit: done && m.on ? 'of ' + m.on : 'set', hint: 'click the rings round the edge' }];
  }
  const PLAIN = {
    divergent: 'Where plates part, the ground between them gets thinner and sinks. Hot rock rises to fill the space, and it melts because less rock presses on it.',
    convergent: 'Where plates meet, what counts is weight for size. Cold sea floor is heavy and sinks. Continents float, so two of them crumple into mountains with deep roots.',
    transform: 'Where plates slide past, a stuck fault bends the land for years. When it lets go, the land springs straight. No ground is made or lost.',
    hazards: 'Rock snaps only where it is cold and pushed or pulled: along plate edges. A sinking plate stays cold inside, so its quakes mark it hundreds of kilometres down.',
    map: 'What a plate edge does depends on two directions: the way the plate moves and the way the edge runs.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'divergent') { const D = S.div; return 'crust left = ' + p.crust + ' km ÷ ' + D.mid.toFixed(2) + ' (times drawn out) = <b>' + (p.crust / D.mid).toFixed(0) + ' km</b> · the lump: its own heat ' + D.lump.T.toFixed(0) + ' °C, needed to melt at ' + D.lump.z.toFixed(0) + ' km: <b>' + D.lump.need.toFixed(0) + ' °C</b>'; }
    if (p.setup === 'convergent') { const C = S.con; return C.under || C.d < 5 ? 'floor lost = speed × time = ' + p.pace + ' km per million years × ' + C.t.toFixed(1) + ' = <b>' + C.d.toFixed(0) + ' km</b>' : 'root ÷ extra height = 2.83 ÷ (3.30 − 2.83) = <b>6.0</b> · ' + C.lift.toFixed(1) + ' km up, ' + C.root.toFixed(0) + ' km down'; }
    if (p.setup === 'transform') return 'stored = ' + p.rate + ' mm × ' + fmtN(Math.round(S.tra.t)) + ' years = <b>' + (p.rate * S.tra.t / 1000).toFixed(2) + ' m</b>' + (S.tra.creek > 0.01 ? ', of which ' + S.tra.creek.toFixed(2) + ' m has slipped' : '') + ' · post at <i>x</i> km: <i>s</i> ÷ π × arctan(<i>x</i> ÷ ' + p.lock + ')';
    if (p.setup === 'hazards') { const R = hazCut(p); return R && R.overall && S.yr >= p.years - 0.01 ? 'slope: tan = depth ÷ distance = ' + R.line.to.toFixed(0) + ' ÷ ' + (R.line.to / Math.tan(R.overall * Math.PI / 180)).toFixed(0) + ' → <b>' + R.overall.toFixed(0) + '°</b>' : 'slope of a sheet: tan(angle) = depth ÷ distance from the trench'; }
    const r = p.where === 'real' ? realRows(p)[S.pick != null ? S.pick : 2] : M5.map.stretches(mapP(p))[S.pickE || 0]; return (p.where === 'real' ? r.name : 'stretch ' + ((S.pickE || 0) + 1)) + ': across = speed × sin, along = speed × cos of the angle between · <b>' + Math.abs(r.across).toFixed(0) + '</b> and <b>' + Math.abs(r.along).toFixed(0) + ' mm a year</b>';
  }
  const EQ_NOTE = S => ({
    divergent: 'Class word: an edge where plates part is <b>divergent</b>; the long sunken valley is a <b>rift valley</b>. The sinking follows McKenzie (1978), the melting Katz and others (2003): deep rock melts though it cools a little on the way up, because the load on it is let off. East Africa stands high because very hot rock props it: its valley sinks between high shoulders. The lean of the blocks and the place where the crust parts (drawn out four times) are estimates.',
    convergent: 'Class word: an edge where plates meet is <b>convergent</b>; sea floor sliding under is <b>subduction</b>. The tank weighs the whole plate, cold rock included: the crust of the sea floor by itself would float. Sea floor about ten million years old weighs the same as the rock below. Younger floor can still be pushed under, as off Oregon. How much melt rises, and the angle of the slab, are estimates.',
    transform: 'Class word: an edge where plates slide past is a <b>transform</b> edge. The bend follows Savage and Burford (1973), measured across the San Andreas Fault, which moves about 35 mm a year. Real faults keep no timetable: the grip here changes by up to a third from one quake to the next, and nobody can say when.',
    hazards: 'Real quakes: every one of size 5.0 or more from 1994 to 2023 in the list of the U.S. Geological Survey, 50,883 of them; volcanoes from the Smithsonian Institution; plate edges from Bird (2003). Where a depth could not be measured the list puts 10, 33 or 35 km. A few quakes and volcanoes, such as those of Hawaii, lie far from any edge. Class word: the sloping sheet is called a <b>Benioff zone</b>.',
    map: 'On real maps an opening edge is a double line, a closing edge has teeth on the plate that stays on top, and a sliding edge has two half arrows. The speeds of the real plates are measured by satellite (Altamimi and others, 2017; small plates from Argus and others, 2011). Many edges slant and do two things at once: the larger part gives the name.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const KNOWN = { tonga: 'sheet', japan: 'sheet', chile: 'sheet', atlantic: 'thin', california: 'thin', himalaya: 'thin', middle: 'empty', along: 'blur' };
  const plateLong = (p, k) => p[k] === 'land' ? 'a continent, with crust 35 km thick' : 'sea floor ' + (k === 'left' ? p.age : p.age2) + ' million years old, with crust 7 km thick';
  const PREDICT = {
    divergent: { ask: S => 'The crust is ' + S.p.crust + ' km thick and lies on hot, solid rock. You will pull the slab from 400 km to ' + (400 + S.p.pull) + ' km long. What will the middle do?', about: S => [S.p.pull, S.p.crust, S.p.deepheat].join(),
      options: [{ v: 'up', label: 'Rise into a ridge: lava pushes up' }, { v: 'crack', label: 'Open as a crack with no bottom' }, { v: 'down', label: 'Sink into a long valley' }, { v: 'sea', label: 'Sink, then part, with new sea floor between' }, { v: 'level', label: 'Stay level, only thinner' }], answer: S => { const D = divEnd(S.p); return D.parted ? 'sea' : D.valley > 0.1 ? 'down' : 'level'; }, done: S => S.ta > DWAIT && S.p.pull - S.div.d < 0.5,
      why: S => { const D = S.div; return D.valley <= 0.1 ? 'So little pulling hardly thins the crust. Pull further.' : 'Crust floats on the deep rock like ice on water. Drawn thin, it floats lower: the middle has sunk ' + kmSay(D.valley) + '.' + (D.lava ? ' The hot rock that rose melted without being heated, because less rock presses on it.' : ' There is no lava yet: the deep rock has not risen far enough.') + ' Now ' + (D.parted ? 'move the probe up from 100 km, and watch the two lines on the card cross.' : 'pull on. What comes after the valley?'); } },
    convergent: { ask: S => 'On the left: ' + plateLong(S.p, 'left') + '. On the right: ' + plateLong(S.p, 'right') + '. They are pushed together. Which one goes down?', about: S => [S.p.left, S.p.right, S.p.left === 'ocean' ? S.p.age : '', S.p.right === 'ocean' ? S.p.age2 : ''].join(),
      options: [{ v: 'left', label: 'The left one' }, { v: 'right', label: 'The right one' }, { v: 'neither', label: 'Neither: both crumple up' }, { v: 'pushed', label: 'Whichever is pushed harder' }], answer: S => conEnd(S.p).under || 'neither', done: S => S.con.d >= Math.min(200, S.p.push - 1) && S.p.push > 5,
      why: S => { const C = S.con; return !C.under ? 'Both float, so neither goes down. The crust folds and doubles: a little rises as mountains, and about six times as much goes down as a root. Now switch the heights to true scale and look at it again.' : (C.byItself ? 'Thick is not heavy. The sea floor is thin, but it is cold all through, and heavier for its size than the hot rock below. ' : 'Floor this young is still warm and light. It goes under only because it is pushed, and at a low angle. ') + 'Lower the two blocks into the tank and see. Then take the water out of the sinking floor: what disappears?'; } },
    transform: { ask: S => S.p.grip > 0 ? 'The plates slide past each other at ' + S.p.rate + ' mm a year, but the fault is stuck, ' + S.p.lock + ' km deep. A straight row of posts stands across it. What will the row look like after ' + S.p.wind + ' years?' : 'This fault is greased. The plates slide past at ' + S.p.rate + ' mm a year. What will the straight row of posts look like after ' + S.p.wind + ' years?', about: S => [S.p.rate, S.p.grip, S.p.lock, S.p.seed].join(),
      options: [{ v: 'cut', label: 'Cut at the fault, each half still straight' }, { v: 'bent', label: 'Bent in a smooth S, not cut' }, { v: 'straight', label: 'Still straight: stuck means no movement' }, { v: 'gap', label: 'Pulled apart, with a gap' }, { v: 'both', label: 'Cut and shifted, and bending again' }], answer: S => { const Q = traEnd(S.p); return Q.moved < 0.05 ? 'straight' : Q.creek < 0.01 ? 'bent' : Q.greased || Q.bend < 0.25 ? 'cut' : 'both'; }, done: S => S.tra.t >= S.p.wind - 0.01 && !S.quake,
      why: S => { const Q = S.tra; return Q.moved < 0.05 ? 'With no movement nothing changes.' : Q.greased ? 'With nothing to hold it, the ground slides a little every day, right at the line. Nothing is stored, so there is no large quake. Parts of the real fault in California do this.' : Q.creek < 0.01 ? 'The far edges have moved ' + (Q.moved / 2).toFixed(1) + ' m each, but the ground beside the fault has not. The rock between is bent like a spring, and nothing has broken. Wind on: how long will it hold?' : 'It bent for years, then let go in about ' + (Q.quakes[Q.quakes.length - 1].seconds / 60).toFixed(0) + ' minutes. The ground beside the fault jumped; far away it hardly stirred. Then the bending began again.'; } },
    hazards: { ask: S => 'Lay the knife across ' + CUTN[S.p.cutat] + (S.p.cutat === 'tonga' ? ', where the Pacific floor (right) meets a trench' : '') + ', and look at thirty years of quakes from the side. Where will they be?', about: S => [S.p.cutat, S.p.cutat === 'own' ? [S.p.clon, S.p.clat, S.p.cdir].join() : ''].join(),
      options: [{ v: 'thin', label: 'In a thin layer near the top' }, { v: 'all', label: 'At all depths, with no slope' }, { v: 'sheet', label: 'In a sloping sheet, going far down' }, { v: 'ball', label: 'In one ball, under the volcanoes' }, { v: 'none', label: 'Hardly any quakes at all' }], answer: S => { const R = hazCut(S.p), k = R ? R.shape : KNOWN[S.p.cutat] || 'thin'; return { sheet: 'sheet', thin: 'thin', blur: 'all', empty: 'none' }[k]; }, done: S => !!H5.H && S.yr >= S.p.years - 0.01,
      why: S => { const R = hazCut(S.p); if (!R) return ''; return R.shape === 'sheet' ? 'The sparks draw a plate that is going down. It started cold, and it stays cold and stiff inside, so it can still snap ' + R.deepest.toFixed(0) + ' km below the ground. The rock round it is hot and gives way like toffee. Now cut an edge where plates part.' : R.shape === 'thin' ? 'Below a few tens of kilometres the rock here is hot and flows instead of snapping. Nothing cold is going down. ' + (R.unknown > 0.5 ? 'Most depths here were never measured: the list just says 10 or 33 km. ' : '') + 'Compare it with Tonga.' : R.shape === 'empty' ? 'A plate moves as one piece. In its middle little bends or rubs, so little breaks.' : 'You cut along the edge, not across it, so the slope is hidden. Turn the knife.'; } },
    map: { ask: S => S.p.where === 'real' ? 'The Pacific plate moves north-west past North America at about 5 cm a year. In central California the edge of the plate runs north-west too. What happens there?' : 'This plate is one stiff piece. Its neighbours stand still, and it is pushed toward ' + S.p.dir + '° at ' + S.p.mspeed + ' mm a year. What happens at its edges?', about: S => [S.p.where, S.p.where === 'table' ? [S.p.dir, S.p.mspeed > 0, S.p.friend].join() : S.p.rdir].join(),
      options: S => S.p.where === 'real' ? [{ v: 'apart', label: 'It opens' }, { v: 'together', label: 'It closes' }, { v: 'past', label: 'It slides past' }, { v: 'nothing', label: 'Nothing' }] : [{ v: 'crush', label: 'They are all crushed' }, { v: 'three', label: 'Closed in front, opened behind, sliding at the sides' }, { v: 'one', label: 'The same thing all the way round' }, { v: 'none', label: 'Nothing: the plate stretches' }], answer: S => S.p.where === 'real' ? realRows(S.p)[2].kind : mapKey(S.p), done: S => S.p.where === 'real' ? S.ta > 4 : S.map.t >= S.p.mrun - 1e-9,
      why: S => { if (S.p.where === 'real') { const r = realRows(S.p)[2]; return 'There the plate moves almost the same way as the edge runs: ' + Math.abs(r.along).toFixed(0) + ' mm a year along it, only ' + Math.abs(r.across).toFixed(0) + ' across. Follow the same plate to the Gulf of California and to Alaska: it is the direction of the edge that changes, not the plate.'; } return mapKey(S.p) === 'three' ? 'One plate, one push, three results. Only two directions matter: the way it moves, and the way each stretch of its edge runs. Click the rings round the edge to set the map signs, then turn the gold arrow.' : mapKey(S.p) === 'none' ? 'Nothing moves, so nothing happens. A line on a map means nothing without movement.' : 'With this neighbour moving too, only some edges are at work.'; } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  L.register({
    id: 'g7e-boundaries', grade: 7, unit: '7E', topics: ['E5'], subject: 'earth', name: 'Plate Boundaries',
    chapter: 'Earth’s Materials and Moving Plates', exams: ['NGSS MS-ESS2-2', 'NGSS MS-ESS2-3', 'CAST'], is3D: true, bloom: false, autoplay: true, predict: PREDICT, plain: S => PLAIN[S.p.setup],
    stageHint: S => ({ divergent: 'Pull the red handles, or drag the heat probe', convergent: S.p.tank === 'in' ? 'Click the tank to lift the blocks out' : 'Push the ends, or click the tank', transform: 'Turn the brass wheel', hazards: 'Drag the knife to any edge', map: S.p.where === 'real' ? 'Click a ring, or drag the low one to spin' : 'Turn the gold arrow, or click the rings' })[S.p.setup] + ' · drag to turn',
    lede: 'Stand at the edge of a plate and ask: is ground being <b>made</b>, <b>lost</b>, or only <b>moved past</b>? Pull a continent in two. Saw blocks from two plates and see which one sinks. Wind up a fault until it lets go. Then cut open an Earth of glass and look at <b>thirty years of real quakes</b> from the side.',
    params: preset({}),
    presets: [
      { name: 'Pull and stop', params: preset({ pull: 60 }) },
      { name: 'Pull until it parts', params: preset({ pull: 500, fast: 30 }) },
      { name: 'Too cool to melt', params: preset({ pull: 500, fast: 5, deepheat: 1250 }) },
      { name: 'Same size, two blocks', params: preset({ setup: 'convergent', tank: 'in' }) },
      { name: 'Two continents, nowhere to go', params: preset({ setup: 'convergent', left: 'land', push: 900 }) },
      { name: 'A mountain at true scale', params: preset({ setup: 'convergent', left: 'land', push: 900, tall: 'true' }) },
      { name: 'Old floor against young', params: preset({ setup: 'convergent', right: 'ocean', age: 120, age2: 10 }) },
      { name: 'The floor goes down dry', params: preset({ setup: 'convergent', water: 'no' }) },
      { name: 'Wind 150 years', params: preset({ setup: 'transform' }) },
      { name: 'Wind until it goes', params: preset({ setup: 'transform', wind: 300 }) },
      { name: 'A greased fault', params: preset({ setup: 'transform', grip: 0 }) },
      { name: 'Cut Tonga', params: preset({ setup: 'hazards' }) },
      { name: 'Cut the middle of the Atlantic', params: preset({ setup: 'hazards', cutat: 'atlantic' }) },
      { name: 'Cut the middle of a plate', params: preset({ setup: 'hazards', cutat: 'middle' }) },
      { name: 'The busiest tenth of the Earth', params: preset({ setup: 'hazards', cutat: 'japan', paint: 'on' }) },
      { name: 'One push, all round the edge', params: preset({ setup: 'map' }) },
      { name: 'A neighbour that comes along', params: preset({ setup: 'map', friend: 'same' }) },
      { name: 'The real Pacific plate', params: preset({ setup: 'map', where: 'real' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Your hands', when: is('divergent'), items: [{ key: 'pull', label: 'Pull it longer by', min: 0, max: 600, step: 10, unit: 'km' }, { key: 'fast', label: 'How fast', min: 2, max: 50, step: 1, unit: 'mm a year' }] },
      { group: 'The slab', when: is('divergent'), items: [{ key: 'crust', label: 'Crust', min: 25, max: 50, step: 1, unit: 'km thick', restructure: true }, { key: 'deepheat', label: 'Deep rock', min: 1250, max: 1400, step: 10, unit: '°C', restructure: true }] },
      { group: 'The heat probe', when: is('divergent'), items: [{ key: 'pz', label: 'Down', min: 2, max: 120, step: 1, unit: 'km' }, { key: 'px', label: 'From the middle', min: -300, max: 300, step: 5, unit: 'km' }] },
      { group: 'The plates', when: is('convergent'), items: [{ key: 'left', type: 'select', label: 'Left', restructure: true, options: [{ value: 'ocean', label: 'sea floor' }, { value: 'land', label: 'continent' }] }, { key: 'age', label: 'Its age', min: 5, max: 150, step: 5, unit: 'million years', restructure: true, when: S => S.p.left === 'ocean' }, { key: 'right', type: 'select', label: 'Right', restructure: true, options: [{ value: 'ocean', label: 'sea floor' }, { value: 'land', label: 'continent' }] }, { key: 'age2', label: 'Its age', min: 5, max: 150, step: 5, unit: 'million years', restructure: true, when: S => S.p.right === 'ocean' }] },
      { group: 'The push', when: is('convergent'), items: [{ key: 'push', label: 'Push together by', min: 0, max: 1500, step: 20, unit: 'km' }, { key: 'pace', label: 'How fast', min: 10, max: 100, step: 5, unit: 'mm a year' }, { key: 'water', type: 'select', label: 'Sinking floor', options: [{ value: 'yes', label: 'carries water' }, { value: 'no', label: 'is dry' }] }] },
      { group: 'Look', when: is('convergent'), items: [{ key: 'tank', type: 'select', label: 'Blocks and tank', options: [{ value: 'out', label: 'hanging over it' }, { value: 'in', label: 'lowered in' }] }, { key: 'tall', type: 'select', label: 'Heights', options: [{ value: 'tall', label: '6 times too tall' }, { value: 'true', label: 'true scale' }] }] },
      { group: 'The wheel', when: is('transform'), items: [{ key: 'wind', label: 'Wound for', min: 0, max: 400, step: 5, unit: 'years' }, { key: 'rate', label: 'The plates slide', min: 0, max: 50, step: 1, unit: 'mm a year' }] },
      { group: 'The fault', when: is('transform'), items: [{ key: 'grip', label: 'Holds up to about', min: 0, max: 8, step: 0.5, unit: 'm', restructure: true, fmt: v => v <= 0 ? 'nothing: greased, 0' : v.toFixed(1) }, { key: 'lock', label: 'Stuck down to', min: 5, max: 20, step: 1, unit: 'km', restructure: true }, { key: 'seed', label: 'Another fault', min: 1, max: 9, step: 1, unit: '', restructure: true }, { key: 'posts', label: 'Where the posts stand', min: -100, max: 100, step: 5, unit: '% along' }] },
      { group: 'The knife', when: is('hazards'), items: [{ key: 'cutat', type: 'select', label: 'Cut across', restructure: true, options: ['tonga', 'japan', 'chile', 'atlantic', 'california', 'himalaya', 'middle', 'along', 'own'].map(k => ({ value: k, label: CUTN[k] })) }, { key: 'cdir', label: 'Turn the knife', min: 0, max: 175, step: 5, unit: '°', when: S => S.p.cutat === 'own' }, { key: 'cutwide', label: 'Width of the slice', min: 50, max: 400, step: 25, unit: 'km' }] },
      { group: 'The sparks', when: is('hazards'), items: [{ key: 'minsize', label: 'Smallest quake shown', min: 5, max: 6.5, step: 0.1, unit: '', fmt: v => v.toFixed(1) }, { key: 'years', label: 'Years', min: 1, max: 30, step: 1, unit: '', restructure: true }, { key: 'volc', type: 'select', label: 'Volcanoes', display: true, options: [{ value: 'on', label: 'shown' }, { value: 'off', label: 'hidden' }] }, { key: 'lines', type: 'select', label: 'Plate edges', display: true, options: [{ value: 'on', label: 'shown' }, { value: 'off', label: 'hidden' }] }, { key: 'paint', type: 'select', label: 'Busiest tenth, 1994 to 2008', display: true, options: [{ value: 'off', label: 'hidden' }, { value: 'on', label: 'painted gold' }] }] },
      { group: 'Where', when: is('map'), items: [{ key: 'where', type: 'select', label: 'Plate', restructure: true, options: [{ value: 'table', label: 'a plate on the table' }, { value: 'real', label: 'the real Pacific plate' }] }, { key: 'rdir', type: 'select', label: 'It moves', when: S => S.p.where === 'real', options: [{ value: 'true', label: 'as satellites measure' }, { value: 'mine', label: 'the way I push it' }] }] },
      { group: 'The push', when: S => S.p.setup === 'map' && (S.p.where === 'table' || S.p.rdir === 'mine'), items: [{ key: 'dir', label: 'Toward', min: 0, max: 355, step: 5, unit: '°', restructure: true }, { key: 'mspeed', label: 'Speed', min: 0, max: 100, step: 5, unit: 'mm a year', restructure: true }] },
      { group: 'The table', when: S => S.p.setup === 'map' && S.p.where === 'table', items: [{ key: 'mrun', label: 'Run for', min: 1, max: 10, step: 1, unit: 'million years', restructure: true }, { key: 'friend', type: 'select', label: 'The eastern neighbour', restructure: true, options: [{ value: 'still', label: 'stands still' }, { value: 'same', label: 'moves along with it' }] }, { key: 'turn', type: 'select', label: 'Turn a stretch of edge', restructure: true, options: [{ value: '', label: 'none' }, { value: '10,40', label: 'the western one, by 40°' }, { value: '6,-40', label: 'the southern one, by −40°' }] }] },
      { group: 'Look', when: is('map'), items: [{ key: 'show5', type: 'select', label: 'Arrows and names', display: true, options: [{ value: 'on', label: 'shown' }, { value: 'off', label: 'hidden' }] }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ divergent: 'The middle, up or down', convergent: 'Peaks and trench', transform: 'The row of posts, in true metres', hazards: 'How deep the quakes are', map: S.p.where === 'real' ? 'Across the real edge' : 'Across and along' })[S.p.setup], draw: plot1 },
      { title: S => ({ divergent: 'Old crust and new rock', convergent: 'Heavy for its size?', transform: 'Bend stored', hazards: 'The slope, from the trench', map: 'If the push is turned' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'CAST pattern · slow change adds up', params: preset({ pull: 100 }), q: 'The two ends of the slab part by 20 mm a year. How many kilometres is that in 5 million years?', predict: { label: 'Pulled', unit: 'km', tol: 0.01 }, measure: S => { const D = M5.div.start(divP(S.p)); M5.div.step(D, divP(S.p), 5); return D.d; }, working: '20 mm × 5,000,000 = 100,000,000 mm = <b>100 km</b>.' },
      { source: 'NGSS MS-ESS2-2 · thinner and lower', params: preset({ pull: 60 }), q: 'Crust 35 km thick is drawn out to one and a half times its length in the middle. How thick is it there now?', predict: { label: 'Crust', unit: 'km', tol: 0.03 }, measure: S => divEnd(S.p).crust, working: '35 ÷ 1.5 = <b>23 km</b>. The same rock, spread out further. And the ground there has sunk by almost a kilometre.' },
      { source: 'CAST pattern · using a rule', params: preset({ setup: 'convergent', left: 'land', push: 900, tall: 'true' }), q: 'For every 1 km that mountains stand higher, their root goes about 6 km deeper. These mountains stand 4 km higher than the plain. How deep is the root, below the usual foot of the crust?', predict: { label: 'Root', unit: 'km', tol: 0.03 }, measure: () => 4 * M5.con.RATIO, working: '4 × 6 = <b>24 km</b>. Most of a mountain range is out of sight, like most of an iceberg.' },
      { source: 'CAST pattern · rates', params: preset({ setup: 'convergent', push: 800 }), q: 'Sea floor goes under a continent at 50 km in every million years. How many million years for 800 km?', predict: { label: 'Time', unit: 'million years', tol: 0.02 }, measure: S => S.p.push / S.p.pace, working: '800 ÷ 50 = <b>16</b> million years.' },
      { source: 'NGSS MS-ESS2-2 · stored up', params: preset({ setup: 'transform' }), q: 'Two plates slide past each other at 35 mm a year, but the fault between them is stuck. How many metres of movement are stored after 150 years?', predict: { label: 'Stored', unit: 'm', tol: 0.02 }, measure: S => traEnd(S.p).bend, working: '35 mm × 150 = 5,250 mm = <b>5.25 m</b>. All of it can come out in two minutes.' },
      { source: 'CAST pattern · reading the land', params: preset({ setup: 'transform', wind: 400 }), q: 'A creek in California is bent 130 m sideways where it crosses the fault. That took 3,700 years. How many millimetres a year is that, on average?', predict: { label: 'Speed', unit: 'mm a year', tol: 0.03 }, measure: () => 130000 / 3700, working: '130,000 mm ÷ 3,700 = <b>35 mm a year</b>. It is the speed of the plates: over a long time the quakes keep up with them.' },
      { source: 'CAST pattern · how many times', params: preset({ setup: 'hazards' }), q: 'The deepest quake in the Tonga cut began 688 km down. The deepest hole ever drilled reaches 12.3 km. How many times deeper was the quake?', predict: { label: 'Times deeper', unit: 'times', tol: 0.03 }, measure: () => 688 / M5.haz.HOLE, working: '688 ÷ 12.3 = <b>56 times</b>. Quakes tell us about places no drill will ever reach.' },
      { source: 'NGSS MS-ESS2-3 · reading data', params: preset({ setup: 'hazards' }), q: 'In the Tonga cut the list has 1,157 quakes. Of these, 386 began deeper than 300 km. What percentage is that?', predict: { label: 'Deeper than 300 km', unit: '%', tol: 0.04 }, measure: () => 100 * 386 / 1157, working: '386 ÷ 1,157 × 100 = <b>33 %</b>, one in three. Under the middle of the Atlantic there are none at all.' },
      { source: 'CAST pattern · two arrows', params: preset({ setup: 'map' }), q: 'The plate on the left moves west at 30 mm a year. The plate on the right moves east at 20 mm a year. How fast does the gap between them grow?', predict: { label: 'Gap grows', unit: 'mm a year', tol: 0.01 }, measure: () => 30 + 20, working: 'They part, so the speeds add: 30 + 20 = <b>50 mm a year</b>. New sea floor fills the gap.' },
      { source: 'CAST pattern · two arrows', params: preset({ setup: 'map', dir: 0 }), q: 'An edge runs north to south. The left plate moves north at 60 mm a year, the right plate north at 25 mm a year. How fast do they slide past each other?', predict: { label: 'Slide past', unit: 'mm a year', tol: 0.01 }, measure: () => 60 - 25, working: 'Both go the same way: 60 − 25 = <b>35 mm a year</b>. No gap opens, because neither leaves the line.' }
    ],
    walkthrough: [
      { title: 'Lift a lump of solid rock', ask: 'A lump of deep rock at 1,400 °C is solid at 100 km. Drag the probe up to 30 km. The lump cools a little as it rises. Will it stay solid?', reveal: 'No. The heat needed to melt it drops faster than its own heat, because less rock presses on it. The two lines on the card cross, and it begins to melt. Nobody heated it.', params: preset({ pull: 500, pz: 100 }) },
      { title: 'Take the water out', ask: 'The sea floor goes down wet and a line of volcanoes grows. Now make the floor dry. What disappears?', reveal: 'The volcanoes. Water that the sinking floor carries down lets the hot rock above it melt, about 100 km down. Without it there is no melt.', params: preset({ setup: 'convergent', water: 'no' }) },
      { title: 'A broken kerb', ask: 'In one town in California a kerb across the fault is broken a little more each year, and there is no large quake. What is different there?', reveal: 'That stretch creeps. The fault is not stuck, so it slides a little all the time and stores nothing. A few kilometres away the same fault is stuck fast.', params: preset({ setup: 'transform', grip: 0 }) },
      { title: 'Paint a tenth of the Earth', ask: 'The gold cells are the tenth of the Earth that shook most from 1994 to 2008. What share of the next fifteen years’ large quakes will fall on them?', reveal: 'About nine in ten. The places hardly change, because the plate edges hardly change. That tells us where, but not when.', params: preset({ setup: 'hazards', cutat: 'japan', paint: 'on' }) },
      { title: 'Teeth on the line', ask: 'A map shows a trench, with volcanoes to the east of it and quakes that get deeper to the east. Which plate slides under, and on which side do the teeth go?', reveal: 'The western plate slides under, toward the east. The teeth go on the plate that stays on top: the eastern one.', params: preset({ setup: 'map', dir: 270 }) }
    ],
    quiz: [
      { q: 'Why is there lava where plates part?', options: ['the crack lets out a sea of lava', 'rubbing heats the rock', 'hot rock rises, less rock presses on it, and part of it melts', 'the Sun reaches it'], answer: 2, why: 'The deep rock is solid. It melts on the way up, when the load on it is let off.' },
      { q: 'Why does sea floor slide under a continent?', options: ['it is colder and heavier for its size than the hot rock below', 'it is thinner', 'it is wet', 'the continent moves faster'], answer: 0, why: 'What counts is weight for its size. Cold old sea floor is heavier than the hot rock it lies on.' },
      { q: 'What is made or lost where plates slide past each other?', options: ['new floor is made', 'old floor is lost', 'both', 'neither: ground is only moved along'], answer: 3, why: 'That is why such an edge has quakes, but no trench and hardly any volcanoes.' },
      { q: 'Why are there so few quakes in the middle of a plate?', options: ['it is too thick to break', 'it moves as one piece, so little bends or rubs there', 'nobody measures there', 'it does not move'], answer: 1, why: 'Rock breaks where it is bent and rubbed, and that is at the edges.' },
      { q: 'On a map, two arrows on either side of a line point toward each other. What do you expect there?', options: ['new sea floor', 'a sliding fault with no volcanoes', 'a trench or high mountains', 'nothing'], answer: 2, why: 'The plates meet: sea floor goes down at a trench, or two continents crumple into mountains.' }
    ],
    notes: '<p><b>Apart.</b> Pulled crust gets thinner and floats lower: a long valley, then a narrow sea, then new sea floor. The rock below melts as it rises, because less rock presses on it.</p>' +
      '<p><b>Together.</b> The plate that is heavier for its size goes down: old, cold sea floor. A trench and a line of volcanoes mark the place. Two continents both float, so they crumple into mountains with deep roots.</p>' +
      '<p><b>Past.</b> A stuck fault bends the land for years, then lets go in minutes. Nothing is made or lost.</p>' +
      '<p><b>Quakes and volcanoes</b> keep to plate edges. Deep quakes happen only where a cold plate goes down.</p>' +
      '<p><b>Reading a map.</b> Compare the way a plate moves with the way its edge runs. The same plate can open, close and slide along one edge.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Lava pushes the plates apart”, and “the thick continent must sink”. Pull, and the ground sinks before any lava comes. Weigh equal blocks, and the thin sea floor goes down.</div>'
  });

  L.models = L.models || {};
  L.models['g7e-boundaries'] = Object.assign({}, M5, { divEnd, conEnd, traEnd, hazCut, mapKey, realRows, quakes: D => { H5.H = M5.haz.load(D); return H5.H; }, PREDICT, BASE });
})(window.InsightLab);
