/* ============================================================
   GRADE 7 · UNIT E · EARTH'S MATERIALS AND MOVING PLATES
   7E-3  Fast and Slow Earth
   (E3.1 Fast changes; E3.2 Slow changes; E3.3 Reading time in layers;
    E3.4 Fast and slow together; E3.5 Scale, from a cliff to a continent)

   One sentence, tested five ways: change = how fast × how long.
     fast      a rock from space, aimed by the student, and the hole it makes:
               flight, first width, slump and thrown-out rock from the scaling
               rules of Collins, Melosh and Marcus (2005).
     slow      60 × 40 km of sea floor lifted where the student paints it;
               streams and ice cut it back as it rises.
     layers    a sea floor worked on four valves to copy a real cliff, then
               opened out so that each layer is as long as the time it took.
     combine   two blocks 300 km wide, Moon and Earth, under one shower for
               4,000 million years; only one of them has an eraser.
     scale     one ledge of rock, from a cliff to a continent, and six holes
               to find it with.
   Registration and every model load without a page (the tests run them in a
   bare VM); only the drawing uses window.GL3, A3_7E (a3-g7e.js) and KITMS.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const fmtN = (v, d) => v.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 });
  /* where a finger is, on a line in the scene (0…1), or on a flat plane of it */
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1, dx * dx + dy * dy), 0, 1); }
  function onPlane(S, o, u, v, e) { const G = window.GL3; let a = 0, b = 0; for (let k = 0; k < 6; k++) { const P = (x, y) => G.at(S, [0, 1, 2].map(i => o[i] + u[i] * x + v[i] * y)), p = P(a, b), q = P(a + 0.01, b), r = P(a, b + 0.01), A = (q.x - p.x) / 0.01, B = (r.x - p.x) / 0.01, C = (q.y - p.y) / 0.01, D = (r.y - p.y) / 0.01, det = A * D - B * C || 1, X = e.x - p.x, Y = e.y - p.y; a += clamp((X * D - Y * B) / det, -1, 1); b += clamp((A * Y - C * X) / det, -1, 1); } return [a, b]; }

/* 7E-3 FAST AND SLOW EARTH: the physics alone. Plain ES2020, no drawing, deterministic.
   SI inside, UI units in the parameter objects. "estimate" marks a number with no source found. */
const M3 = (function () { 'use strict';
  const YR = 3.156e7, G = 9.81;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const seeded = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  // ---- water finds its way: every cell gets a lower neighbour, lakes included (priority flood). Shared by the Earth block and the rising sea floor.
  function router(nx, ny, dx, dy) {
    const n = nx * ny, f = new Float64Array(n), rec = new Float64Array(n), len = new Float64Array(n), ord = new Float64Array(n), seen = new Float64Array(n), hk = new Float64Array(n + 1), hv = new Float64Array(n + 1); let hn = 0;
    const push = (k, v) => { let i = ++hn; while (i > 1 && hk[i >> 1] > k) { hk[i] = hk[i >> 1]; hv[i] = hv[i >> 1]; i >>= 1; } hk[i] = k; hv[i] = v; };
    const pop = () => { const v = hv[1], k = hk[hn], x = hv[hn--]; let i = 1; while (true) { let c = 2 * i; if (c > hn) break; if (c < hn && hk[c + 1] < hk[c]) c++; if (hk[c] >= k) break; hk[i] = hk[c]; hv[i] = hv[c]; i = c; } if (hn) { hk[i] = k; hv[i] = x; } return v; };
    const dg = Math.hypot(dx, dy), DI = [-1, 1, 0, 0, -1, 1, -1, 1], DJ = [0, 0, -1, 1, -1, -1, 1, 1], DL = [dx, dx, dy, dy, dg, dg, dg, dg];
    // edge(k) true = water may leave there. After route: f = height of the water or ground, rec = where it goes (itself at an exit), ord = from the exits upward
    function route(h, edge) {
      seen.fill(0); hn = 0; let c = 0; for (let j = 0, k = 0; j < ny; j++) for (let i = 0; i < nx; i++, k++) if (edge(k, i, j)) { seen[k] = 1; f[k] = h[k]; rec[k] = k; len[k] = dx; push(h[k], k); }
      while (hn) { const k = pop(); ord[c++] = k; const i = k % nx, j = (k - i) / nx; for (let d = 0; d < 8; d++) { const a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const m = b * nx + a; if (seen[m]) continue; seen[m] = 1; f[m] = h[m] > f[k] + 1e-4 ? h[m] : f[k] + 1e-4; rec[m] = k; len[m] = DL[d]; push(f[m], m); } }
      // on open ground take the steepest way down, not the way the flood came
      for (let q = 0; q < c; q++) { const k = ord[q]; if (rec[k] === k || f[k] > h[k] + 1e-6) continue; const i = k % nx, j = (k - i) / nx; let best = (f[k] - f[rec[k]]) / len[k]; for (let d = 0; d < 8; d++) { const a = i + DI[d], b = j + DJ[d]; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const m = b * nx + a, s = (f[k] - f[m]) / DL[d]; if (s > best) { best = s; rec[k] = m; len[k] = DL[d]; } } }
      return c;
    }
    return { f, rec, len, ord, route };
  }

  /* ================= 1. COMBINE =================
     Two blocks 300 km on a side, 4,000 million years, one and the same shower. Craters 4 km wide and more are dug into the height
     maps; those of 1 to 4 km, too small for the grid, are kept one by one in a list with the depth they have left. */
  const com = (function () {
    const SIDE = 300, MAXL = 22, OLD = 4000;                   // km, layers kept per cell, million years
    const ROCK = 0, BROKEN = 1, THROWN = 2, MUD = 3, LAVA = 4, CRACKED = 5; // kinds of layer
    // Craters over 1 km wide per km2 on ground T billion years old (Neukum, Ivanov & Hartmann 2001): 0.063 at 4.0
    const nOne = T => 5.44e-14 * (Math.exp(6.93 * T) - 1) + 8.38e-4 * T;
    // and how many are wider than D km for each one wider than 1 km (their 11 term curve, same source)
    const A = [-3.0876, -3.557528, 0.781027, 1.021521, -0.156012, -0.444058, 0.019977, 0.086850, -0.005874, -0.006809, 8.25e-4, 5.54e-5];
    const wider = D => { const x = Math.log10(clamp(D, 0.02, 300)); let s = 0; for (let i = 11; i > 0; i--) s = (s + A[i]) * x; return Math.pow(10, s); };
    // Shapes. Moon: Pike 1977. Earth: simple bowls to 3.2 km wide (depth about a fifth), then wide and shallow, 0.4 D^0.3 km (Herrick et al. 1997, used by Collins et al. 2005)
    const shape = (world, D) => world === 'moon' ? (D < 15 ? { d: 196 * D ** 1.01, rim: 36 * D ** 1.014 } : { d: 1044 * D ** 0.301, rim: 236 * D ** 0.399 })
      : (D < 3.2 ? { d: 200 * D, rim: 36 * D } : { d: 400 * D ** 0.3, rim: 36 * 3.2 * (D / 3.2) ** 0.4 });
    // One rock, two worlds. Width of the first hole, m (Collins, Melosh & Marcus 2005): stone 3,000 on rock 2,700, 45 degrees; Moon 16 km/s and weaker pull, Earth 20 km/s
    const first = (L, g, v) => 1.161 * Math.cbrt(3000 / 2700) * L ** 0.78 * v ** 0.44 * g ** -0.22 * Math.cbrt(Math.sin(Math.PI / 4));
    const settle = (Dt, big) => { const k = Dt / 1000, s = 1.25 * k; return s < big ? s : 1.17 * k ** 1.13 / big ** 0.13; };     // km, after the walls have slumped
    const moonWide = L => settle(first(L, 1.62, 16000), 15), earthWide = L => settle(first(L, 9.81, 20000), 3.2);
    const rockFor = D => { let a = 1, b = 3e5; for (let i = 0; i < 50; i++) { const m = Math.sqrt(a * b); if (moonWide(m) < D) a = m; else b = m; } return a; };   // m, the rock that makes a hole D km wide on the Moon

    function shower(seed) {                                    // the list of hits, oldest first; sizes and dates from the curves above
      const r = seeded(seed), all = nOne(4) * SIDE * SIDE, N = Math.round(all), hits = [], top = wider(1);
      const LG = []; for (let i = 0; i <= 200; i++) LG.push(wider(10 ** (i / 100)) / top); const TA = []; for (let i = 0; i <= 400; i++) TA.push(nOne(i / 100) / nOne(4));
      const inv = (T, u, up) => { let a = 0, b = T.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (up ? T[m] < u : T[m] > u) a = m; else b = m; } const w = (u - T[a]) / (T[b] - T[a] || 1); return a + clamp(w, 0, 1); };
      for (let i = 0; i < N; i++) { const age = inv(TA, r(), true) / 100, D = Math.min(90, 10 ** (inv(LG, r(), false) / 100)); hits.push({ t: OLD - age * 1000, x: r() * SIDE, y: r() * SIDE, D, id: i + 1 }); }
      hits.sort((a, b) => a.t - b.t); return hits;
    }
    function block(world, n) { const m = n * n, L = new Float64Array(m * MAXL * 4), nl = new Float64Array(m).fill(1); for (let k = 0; k < m; k++) L[k * MAXL * 4] = 1e7; return { world, n, h: new Float64Array(m), L, nl, small: [], big: [], hits: 0, hitsBig: 0, showing100: 0, stopped: 0, showing: 0, buried: 0, gone: 0, worn: 0, laid: 0 }; }
    function start(p = {}) {
      const n = p.n || 96, C = { n, side: SIDE, dx: SIDE * 1000 / n, t: 0, moon: block('moon', n), earth: block('earth', n), list: shower(p.seed || 23), next: 0, own: 0, opt: { wear: 50, air: true, water: true, lift: true }, toSea: 0, raised: 0, recent: [] };
      const r = seeded((p.seed || 23) * 31 + 5); for (const b of [C.moon, C.earth]) { const q = seeded((p.seed || 23) * 31 + 5); for (let k = 0; k < n * n; k++) b.h[k] = 40 * (q() - 0.5); }   // the same slight bumps to begin with
      C.net = router(n, n, C.dx, C.dx); C.wave = [0, 1, 2].map(() => ({ kx: (r() - 0.5) * 2.4, ky: (r() - 0.5) * 2.4, w: 2 * Math.PI / (500 + 500 * r()), p: 6.28 * r() })); return C;
    }
    // layers of a cell: [thickness m, kind, time laid (million years from the start), crater number]
    function take(b, k, th) { const L = b.L, o = k * MAXL * 4; b.h[k] -= th; while (th > 0) { const a = o + (b.nl[k] - 1) * 4; if (L[a] > th) { L[a] -= th; break; } th -= L[a]; if (b.nl[k] === 1) { L[a] = 1; break; } b.nl[k]--; } }
    function add(b, k, th, kind, t, id = 0) {
      if (th <= 0) return; const L = b.L, o = k * MAXL * 4; let a = o + (b.nl[k] - 1) * 4; b.h[k] += th;
      if (L[a + 1] === kind && L[a + 3] === id && (kind !== MUD || t - L[a + 2] < 120)) { L[a] += th; return; }
      if (b.nl[k] === MAXL) { let best = 1e9, at = 1; for (let i = 1; i < MAXL - 1; i++) { const p = o + i * 4, hard = L[p + 3] > 0 || L[p + 7] > 0, w = L[p] + L[p + 4] + (hard ? 1e4 : 0); if (w < best) { best = w; at = i; } } const p = o + at * 4; if (L[p + 4] > L[p]) { L[p + 1] = L[p + 5]; L[p + 2] = L[p + 6]; L[p + 3] = L[p + 7]; } L[p] += L[p + 4]; L.copyWithin(p + 4, p + 8, o + MAXL * 4); b.nl[k]--; }
      a = o + b.nl[k]++ * 4; L[a] = th; L[a + 1] = kind; L[a + 2] = t; L[a + 3] = id;
    }
    function dig(C, b, x, y, D, id) {                          // one crater: bowl, raised rim, blanket of thrown out rock, broken rock under the floor
      const n = C.n, dx = C.dx / 1000, R = D / 2, s = shape(b.world, D), reach = Math.min(3.5 * R, SIDE), i0 = Math.max(0, Math.floor((x - reach) / dx)), i1 = Math.min(n - 1, Math.floor((x + reach) / dx)), j0 = Math.max(0, Math.floor((y - reach) / dx)), j1 = Math.min(n - 1, Math.floor((y + reach) / dx));
      let ref = 0, m = 0; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const r = Math.hypot((i + 0.5) * dx - x, (j + 0.5) * dx - y); if (r < R * 1.15 + dx) { ref += b.h[j * n + i]; m++; } } ref /= m || 1;
      const bowl = s.d - s.rim, wide = b.world === 'moon' ? D >= 15 : D >= 3.2, flat = wide ? 0.55 : 0.12, peak = wide && D > (b.world === 'moon' ? 25 : 8) ? 0.25 * bowl : 0;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * n + i, r = Math.hypot((i + 0.5) * dx - x, (j + 0.5) * dx - y) / R;
        if (r < 1) { const u = smooth(flat, 1, r), z = ref - bowl + (bowl + s.rim) * u + peak * Math.exp(-((r / 0.13) ** 2)), lens = (wide ? 0.25 : 0.45) * s.d * (1 - r * r), root = 330 * D * (1 - r * r) ** 1.5, low = z - lens - root; if (b.h[k] > low) take(b, k, b.h[k] - low); else add(b, k, low - b.h[k], ROCK, C.t, 0); add(b, k, root, CRACKED, C.t, id); add(b, k, lens, BROKEN, C.t, id); }   // rock is cracked down to about a third of the width
        else add(b, k, s.rim * r ** -3, THROWN, C.t, 0); }                                                                                                          // thrown out rock thins as the cube of distance (McGetchin et al. 1973)
      return s.d;
    }
    function hit(C, H, own) {
      C.recent.push({ x: H.x, y: H.y, D: H.D, t: C.t }); if (C.recent.length > 40) C.recent.shift();
      for (const b of [C.moon, C.earth]) {
        const e = b === C.earth; H.L = H.L || rockFor(H.D); const D = e ? earthWide(H.L) : H.D; b.hits++; if (H.L >= 100) b.hitsBig++;
        if (e && C.opt.air && H.L < 80 && !(H.L > 40 && (H.id * 0.6180339887) % 1 < 0.05)) { b.stopped++; continue; }                     // stones under about 80 m burst in the air (part 2); one in twenty is iron and gets through from 40 m up (falls: about 5 % iron)
        const s = shape(b.world, D), c = { id: H.id, x: H.x, y: H.y, D, L: H.L, d0: s.d, left: s.d, t: C.t, own: !!own, state: 'showing' };
        const swallow = o => Math.hypot(o.x - H.x, o.y - H.y) < D * 0.5 + 0.25 * o.D && o.D < D * 1.6;                                                   // a later hit of like size or bigger wipes out what lay there
        b.small = b.small.filter(o => { if (swallow(o)) { b.gone++; return false; } return true; });
        if (D >= 4) { dig(C, b, H.x, H.y, D, H.id); for (const o of b.big) if (o.state === 'showing' && swallow(o)) { o.state = 'gone'; b.gone++; } b.big.push(c); } else b.small.push(c);
      }
    }
    const at = (C, x, y) => clamp(Math.floor(y / C.side * C.n), 0, C.n - 1) * C.n + clamp(Math.floor(x / C.side * C.n), 0, C.n - 1);
    function throwRock(C, p) { const L = clamp(p.size, 0.1, 20) * 1000, D = moonWide(L); C.own++; hit(C, { x: p.x, y: p.y, D, L, id: 1e5 + C.own }, true); count(C); return { moon: D, earth: earthWide(L) }; }   // size km; returns the widths of the two holes, km
    function flood(C, which, p) {                              // lava fills the low ground within r km up to one level
      const b = C[which], n = C.n, dx = C.dx / 1000, cells = []; for (let k = 0; k < n * n; k++) if (Math.hypot((k % n + 0.5) * dx - p.x, (Math.floor(k / n) + 0.5) * dx - p.y) < p.r) cells.push(k); if (!cells.length) return 0;
      const hs = cells.map(k => b.h[k]).sort((u, v) => u - v), lev = hs[Math.floor(hs.length * 0.85)] + (p.thick || 100); let v = 0; for (const k of cells) if (b.h[k] < lev) { v += lev - b.h[k]; add(b, k, lev - b.h[k], LAVA, C.t); }
      b.small = b.small.filter(c => { if (Math.hypot(c.x - p.x, c.y - p.y) < p.r) { b.gone++; return false; } return true; }); count(C); return v * C.dx * C.dx / 1e9;     // km3
    }
    // ---- Earth's eraser. Streams cut in step with water gathered and slope, lakes and hollows trap what is carried, land rises to replace what is worn
    const HOLD = 0.009;                                        // sets a lasting relief of a few hundred m whatever the rate: rate x HOLD = stream power per m
    const gate = (k, i, j) => false;
    function wearEarth(C, dt) {
      const b = C.earth, n = C.n, m = n * n, h = b.h, o = C.opt, rate = clamp(o.wear, 0, 100) * (o.water ? 1 : 0.003), w = rate;         // m per million years; without water next to nothing wears: 0.3 % (estimate)
      if (w <= 0 && !o.lift) return; const N = C.net, u = C.u || (C.u = new Float64Array(m)), A = C.A || (C.A = new Float64Array(m)), Qs = C.Qs || (C.Qs = new Float64Array(m)), old = C.old || (C.old = new Float64Array(m));
      // slow heaving of the land: some parts rise and are planed off, others sink and are buried, and they change places over hundreds of millions of years: pattern is an estimate
      for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) { let c = 0.03; for (const q of C.wave) c += 0.13 * Math.sin(6.283 * (q.kx * i / n + q.ky * j / n) + q.w * C.t + q.p); if (c < 0) c *= clamp((h[k] + 60) / 60, 0, 1); u[k] = o.lift ? w * c * dt : 0; if (i && j && i < n - 1 && j < n - 1) { h[k] += u[k]; C.raised += u[k]; } }
      if (w <= 0) return;
      const cnt = N.route(h, (k, i, j) => i === 0 || j === 0 || i === n - 1 || j === n - 1), { f, rec, len, ord } = N; A.fill(C.dx * C.dx); for (let q = cnt - 1; q >= 0; q--) { const k = ord[q]; if (rec[k] !== k) A[rec[k]] += A[k]; }
      old.set(h); const old0 = old, K = w * HOLD * dt;
      for (let q = 0; q < cnt; q++) { const k = ord[q], r = rec[k]; if (r === k) { h[k] += (0 - h[k]) * (1 - Math.exp(-w * dt / 300)); continue; } if (f[k] > old[k] + 1e-3) continue; const F = K * Math.sqrt(A[k]) / len[k], z = (old[k] + F * h[r]) / (1 + F); if (z < old[k]) h[k] = z; }
      // creep softens rims (explicit, in step with the rate)
      const cr = Math.min(0.2, 0.0016 * w * dt), g = C.g || (C.g = new Float64Array(m)); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; g[k] = cr * (h[k - 1] + h[k + 1] + h[k - n] + h[k + n] - 4 * h[k]); } for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; h[k] += g[k]; }
      // carry: from the top down; hollows and sinking ground keep what they can hold
      Qs.fill(0); for (let q = cnt - 1; q >= 0; q--) { const k = ord[q], dz = h[k] - old[k]; h[k] = old[k]; if (dz < 0) { take(b, k, -dz); Qs[k] -= dz; b.worn -= dz; } else if (dz > 0) { add(b, k, dz, MUD, C.t); b.laid += dz; Qs[k] -= dz; }
        const r = rec[k]; if (r !== k) { const room = f[k] > old0[k] + 1e-3 ? Math.max(0, f[k] - h[k]) : 0; if (room > 0.01 && Qs[k] > 0) { const v = Math.min(room, Qs[k]); add(b, k, v, MUD, C.t); b.laid += v; Qs[k] -= v; } Qs[r] += Qs[k]; } else { if (h[k] < 0 && Qs[k] > 0) { const v = Math.min(-h[k], Qs[k]); add(b, k, v, MUD, C.t); b.laid += v; Qs[k] -= v; } C.toSea += Qs[k]; } }
      // small craters: hollows fill and rims wear, both at about the local rate; in sinking ground they are buried whole
      const s = w * dt; b.small = b.small.filter(c => { c.left -= 1.6 * s; if (c.left < 0.2 * c.d0) { b.gone++; return false; } return true; });
    }
    function count(C) {                                        // what is still to be seen; and what lies hidden under later layers
      for (const b of [C.moon, C.earth]) { let show = 0, hid = 0; const n = C.n, dx = C.dx / 1000, L = b.L;
        for (const c of b.big) { if (c.state === 'gone') continue; const R = c.D / 2; let rim = 0; for (let a = 0; a < 12; a++) rim += b.h[at(C, c.x + 1.02 * R * Math.cos(a * 0.5236), c.y + 1.02 * R * Math.sin(a * 0.5236))] / 12; const k = at(C, c.x + (c.D > 8 ? 0.3 * R : 0), c.y); c.left = Math.max(0, rim - b.h[k]);
          const o = k * MAXL * 4; let up = 0, found = false; for (let i = b.nl[k] - 1; i >= 0; i--) { const a = o + i * 4; if ((L[a + 1] === BROKEN || L[a + 1] === CRACKED) && L[a + 3] === c.id && L[a] > 20) { found = true; break; } up += L[a]; } c.cover = found ? up : 0; c.scar = found;
          if (c.left > 0.25 * c.d0 && c.left > 60) { c.state = 'showing'; show++; } else if (found) { c.state = 'buried'; hid++; }   // nothing to see, but the knife finds broken or cracked rock
          else { c.state = 'gone'; b.gone++; } }
        b.showing = show + b.small.length; b.showingBig = show; b.showing100 = b.big.reduce((q, c) => q + (c.state === 'showing' && c.L >= 100 ? 1 : 0), 0) + b.small.reduce((q, c) => q + (c.L >= 100 ? 1 : 0), 0);   // made by rocks of 100 m and more, which no air can stop
         b.buried = hid; }
    }
    // o: { wear: m per million years, air, water, lift }
    function step(C, o, dtMyr) {
      Object.assign(C.opt, o || {}); let left = Math.min(dtMyr, OLD - C.t); while (left > 1e-9) { const dt = Math.min(left, 4); left -= dt; C.t += dt; C.debt = (C.debt || 0) + dt; while (C.next < C.list.length && C.list[C.next].t <= C.t) hit(C, C.list[C.next++], false); if (C.debt >= 3.9 || C.t >= OLD) { wearEarth(C, C.debt); C.debt = 0; } }
      count(C); return C;
    }
    // The knife, x and y in km. Columns of layers from the bottom up, heights in m; only the top `deep` m
    const NAME = ['rock', 'broken', 'thrown', 'mud', 'lava', 'cracked'];
    function section(C, which, x0, y0, x1, y1, n = 96, deep = 4000) {
      const b = C[which], o = []; for (let c = 0; c < n; c++) { const f = n > 1 ? c / (n - 1) : 0, k = at(C, x0 + (x1 - x0) * f, y0 + (y1 - y0) * f), p = k * MAXL * 4, col = []; let z = b.h[k]; for (let i = b.nl[k] - 1; i >= 0 && z > b.h[k] - deep; i--) { const a = p + i * 4, th = Math.min(b.L[a], z - (b.h[k] - deep)); col.push({ z0: z - th, z1: z, kind: NAME[b.L[a + 1]], t: b.L[a + 2], crater: b.L[a + 3] }); z -= th; } o.push(col.reverse()); } return o;
    }
    // The best place to cut: the widest scar that no longer shows, under at least `deep` m of later layers (null if there is none). cover 0 = planed off level, only its root is left
    const hidden = (C, deep) => C.earth.big.filter(c => c.state === 'buried' && c.cover > (deep || 0) && Math.min(c.x, c.y, SIDE - c.x, SIDE - c.y) > 12).sort((a, b) => b.D - a.D)[0] || null;
    function run(p, o, tMyr = OLD, dt = 4) { const C = start(p); for (let t = 0; t < tMyr - 1e-9; t += dt) step(C, o, Math.min(dt, tMyr - t)); return C; }
    return { SIDE, OLD, start, step, run, hit, throwRock, flood, section, hidden, nOne, wider, shape, moonWide, earthWide, rockFor, NAME };
  })();

  /* ================= 2. FAST =================
     One rock, one hole. Flight through the air, size of the hole and melt: Collins, Melosh & Marcus 2005 (Earth Impact Effects).
     Their width comes out about a quarter too wide for Meteor Crater, Arizona, so it is multiplied by TUNE, well inside its stated error. */
  const fst = (function () {
    const KIND = { iron: 7800, stone: 3000 }, GROUND = 2500, H = 8000, CD = 2, AIR0 = 1, TNT = 4.184e6, TUNE = 0.77;                   // kg/m3; m; ; kg/m3; J per kg
    const ROUND = 12;                                          // degrees: lower paths dig long holes (about 10 to 12, Gault & Wedekind 1978; Collins et al. 2011)
    function flight(L, rho, v0, s, air) {                      // returns { burst: height m or 0, v: speed at the end, broke: height m or 0 }
      if (!air) return { burst: 0, v: v0, broke: 0 };
      const Y = Math.pow(10, 2.107 + 0.0624 * Math.sqrt(rho)), If = 4.07 * CD * H * Y / (rho * L * v0 * v0 * s), vz = z => v0 * Math.exp(-3 * AIR0 * Math.exp(-z / H) * CD * H / (4 * rho * L * s));
      if (If >= 1) return { burst: 0, v: vz(0), broke: 0 };
      const zb = -H * (Math.log(Y / (AIR0 * v0 * v0)) + 1.308 - 0.314 * If - 1.303 * Math.sqrt(1 - If)); if (zb <= 0) return { burst: 0, v: vz(0), broke: 0 };
      const ra = AIR0 * Math.exp(-zb / H), l = L * s * Math.sqrt(rho / (CD * ra)), a = Math.sqrt(48), z = zb - 2 * H * Math.log(1 + l / (2 * H) * a), k = 0.75 * CD * ra / (rho * L ** 3 * s), vb = vz(zb);
      if (z > 0) return { burst: z, broke: zb, v: vb * Math.exp(-k * l * L * L / 24 * a * (8 * (3 + a * a) + 3 * a * l / H * (2 + a * a))) };
      const I = H ** 3 * L * L / (3 * l * l) * (3 * (4 + (l / H) ** 2) * Math.exp(zb / H) + 6 * Math.exp(2 * zb / H) - 16 * Math.exp(1.5 * zb / H) - 3 * (l / H) ** 2 - 2);
      return { burst: 0, broke: zb, v: vb * Math.exp(-k * I) };
    }
    // p: { angle degrees above the ground, size m, speed km/s, kind, air }
    function run(p) {
      const th = clamp(p.angle, 5, 90), s = Math.sin(th * Math.PI / 180), L = clamp(p.size, 1, 300), v0 = clamp(p.speed, 5, 72) * 1000, rho = KIND[p.kind] || KIND.iron, m = rho * Math.PI / 6 * L ** 3, f = flight(L, rho, v0, s, p.air !== false);
      const F = { angle: th, size: L, speed: v0 / 1000, kind: KIND[p.kind] ? p.kind : 'iron', mass: m, energy: m * v0 * v0 / 2, burst: f.burst, broke: f.broke, vEnd: f.v / 1000, crater: f.burst <= 0 };
      F.megatons = F.energy / (TNT * 1e9); F.perKg = v0 * v0 / 2 / TNT;                                                                   // how many kg of TNT each kg of rock brings
      if (!F.crater) return Object.assign(F, { width: 0, length: 0, depth: 0, rim: 0, ratio: 1, times: 0, form: 0, melt: 0, left: 0 });
      const Dt = TUNE * 1.161 * Math.cbrt(rho / GROUND) * L ** 0.78 * f.v ** 0.44 * G ** -0.22 * Math.cbrt(s);                              // the hole while it opens
      const big = Dt * 1.25 > 3200, D = big ? 1.17 * (Dt / 1000) ** 1.13 / 3.2 ** 0.13 * 1000 : 1.25 * Dt, dt = Dt / (2 * Math.SQRT2), rim = 0.07 * Dt ** 4 / D ** 3;
      const lens = big ? 0.12 * D * 0.2 : 1.4 * 2.8 * 0.032 * D * (dt + rim) / dt, deep = big ? 1000 * 0.4 * (D / 1000) ** 0.3 : Math.max(0.1 * D, dt + rim - lens);   // lens 1.4 x theirs: Meteor Crater is shallower than their mean
      const e = th >= ROUND ? 1 : 1 + 0.9 * ((ROUND - th) / 7) ** 1.5;                                                                      // length over width: 1.4 at 8 degrees, 1.9 at 5: estimate between the experiments
      const E = m * f.v * f.v / 2, Vm = 8.9e-12 * E * s * smooth(10500, 13500, f.v), Vh = Math.PI / 8 * Dt * Dt * dt;
      return Object.assign(F, { Dt, dt, D, width: D / Math.sqrt(e), length: D * Math.sqrt(e), ratio: e, depth: deep, rim, lens, times: D / L, below: deep - rim, form: 0.8 * Math.sqrt(Dt / G), melt: Vm / Vh, hitEnergy: E / (TNT * 1e9),
        left: 1 - smooth(4000, 12000, f.v) * 0.97, dug: 0.1 * Dt, contact: L / (f.v * s) });                                                // left: share of the rock that stays solid, scattered: estimate. dug: deepest bed thrown out, a tenth of the first width
    }
    // ground height, m, at distance r from the middle along the narrow way, when the hole has radius R, depth d below the plain, raised rim k
    const bowl = (r, R, d, k, flat = 0) => r >= R ? k * (r / R) ** -3 : -d + (d + k) * smooth0(clamp((r / R - flat) / (1 - flat), 0, 1));
    const smooth0 = u => u * u * (1.25 - 0.25 * u * u);
    const N = 64;
    // everything a drawing needs t seconds after the first touch (t below 0: the rock is still falling)
    function at(F, t) {
      const S = { t, stage: 'falling', holeR: 0, holeDepth: 0, rim: 0, flash: 0, wave: 0, waveKPa: 0, slump: 0, dust: 0, curtain: [], profile: null, rock: null, melt: 0 }, s = Math.sin(F.angle * Math.PI / 180), c = Math.cos(F.angle * Math.PI / 180), v = F.vEnd * 1000;
      if (t < 0 || !F.crater) { const v1 = F.speed * 1000, end = F.burst, back = Math.max(0, -t) * v1; S.rock = t < 0 ? { along: -back * c - end * c / s, z: end + back * s } : null; if (!F.crater && t >= 0) { S.stage = 'burst'; S.flash = Math.exp(-t / 0.8); S.wave = 340 * t + 300 * Math.cbrt(F.megatons) * (1 - Math.exp(-t)); S.burstZ = F.burst; } if (t < 0 || !F.crater) { S.profile = flat(F); return S; } }
      const T = F.form, g = clamp(t / T, 0, 1), sl = smooth(1, 1.8, t / T), Rt = F.Dt / 2, open = Math.pow(g, 0.4), down = Math.pow(clamp(t / (0.35 * T), 0, 1), 0.4), Rm = Math.max(F.size * 0.6 * Math.min(1, t / F.contact), Rt * open);
      S.stage = t < F.contact * 2 ? 'contact' : t < T ? 'opening' : sl < 1 ? 'slumping' : t < 60 ? 'dust' : 'done'; S.slump = sl;
      S.holeR = Rm + (F.D / 2 - Rt) * sl; S.holeDepth = Math.max(F.dt * down, 0) * (1 - sl) + F.below * sl; S.rim = F.rim * (F.D / F.Dt) * (1 - sl) * g + F.rim * sl;
      S.flash = Math.exp(-t / (0.02 * Math.cbrt(F.megatons) + 0.03)); S.wave = 5000 * t; S.waveKPa = S.wave > F.size ? 1e8 * Math.pow(F.size / S.wave, 2) / 1000 : 1e8;               // 5 km/s through rock; strength falls about as the square of distance: estimate
      S.dust = t < T ? 0.5 * g : Math.exp(-(t - T) / 18); S.melt = F.melt;
      // curtain: grains leave the ground where the edge passes, near 45 degrees, slower and slower outward (Housen, Schmidt & Holsapple 1983), then fly free
      for (let i = 0; i <= 24; i++) { const f = 0.3 + 0.68 * i / 24, x = f * Rt, tx = T * Math.pow(f, 2.5); if (tx > t) break; const u = 0.42 * Math.sqrt(G * Rt) * Math.pow(f, -1.8) * Math.pow(1 - f, 0.3), a = (50 - 6 * f) * Math.PI / 180, dt = t - tx, r = x + u * Math.cos(a) * dt, z = u * Math.sin(a) * dt - G * dt * dt / 2; if (z >= 0) S.curtain.push({ r, z, x, up: u * Math.sin(a) - G * dt, thick: 0.05 * Rt * f ** 2 * Math.min(1, 6 * x / r) }); }
      const C = S.curtain; if (C.length > 1) { const a = C[C.length - 1], b = C[0]; S.curtainAngle = Math.atan2(b.z - a.z, b.r - a.r) * 57.3; S.curtainTop = b.z; S.curtainR = b.r; }
      S.profile = Array.from({ length: N }, (_, i) => { const r = i / (N - 1) * 2.5 * F.D / 2; return { r, z: bowl(r, S.holeR || 1, S.holeDepth, S.rim, sl * 0.12) }; }); S.ratio = 1 + (F.ratio - 1) * g; return S;
    }
    const flat = F => Array.from({ length: N }, (_, i) => ({ r: i / (N - 1) * 2.5 * (F.D || 1000) / 2, z: 0 }));
    // The knife through the finished hole. beds: depths of bed boundaries below the plain, m, from the top down.
    // floor = ground line; lens = bottom of the broken rock; cracks = how deep the rock is cracked; beds: `stay` lies under the plain, bent up at the rim; `flap` lies on the plain upside down
    function section(F, beds, n = N) {
      const R = F.D / 2, up = r => 0.5 * F.rim * Math.pow(Math.max(r / R, 1), -4), T = r => bowl(r, R, F.below, F.rim, 0.12) - up(r), rs = Array.from({ length: n }, (_, i) => i / (n - 1) * 2.5 * R), Rt = F.Dt / 2;
      const o = { floor: rs.map(r => ({ r, z: bowl(r, R, F.below, F.rim, 0.12) })), lens: rs.filter(r => r < R).map(r => ({ r, z: Math.min(bowl(r, R, F.below, F.rim, 0.12), -F.dt * (1 - (r / Rt) ** 2) + (r > Rt ? 0 : 0)) })), cracks: rs.map(r => ({ r, z: -(F.dt + 0.35 * F.D) * Math.max(0, 1 - (r / (1.6 * R)) ** 2) })), beds: [] };
      for (const d of beds) { const stay = [], flap = []; for (const r of rs) { const fl = bowl(r, R, F.below, F.rim, 0.12), z = -d + up(r) * Math.exp(-d / (0.3 * R)); if (r >= R * 0.8 && z <= fl + 1e-6 && z <= -F.dt * (1 - (r / Rt) ** 2) * (r < Rt ? 1 : 0)) stay.push({ r, z }); if (r >= R && d < F.dug) flap.push({ r, z: up(r) + T(r) * d / F.dug }); } o.beds.push({ depth: d, stay, flap: d < F.dug ? flap : [] }); } return o;
    }
    return { KIND, ROUND, run, at, section, TNT };
  })();

  /* ================= 3. SLOW =================
     60 x 40 km of shallow sea floor, 90 x 60 cells. Row 0 is the cut front face (nothing flows out there); the other three sides are sea.
     Streams cut faster where more water gathers and where the ground is steeper: wear = K x area x slope^2 (stream cutting law, power 2 for steep young ranges). */
  const slo = (function () {
    const NX = 90, NY = 60, DX = 60000 / 90, DY = 40000 / 60, N = NX * NY, FLOOR = -150, BED = 300;                                      // m; shell beds 300 m thick in all
    // K fitted so that a 20 km half width lifted 2 mm a year levels off near 4 km in middling rock: estimate. Hard and soft differ 5 times
    const K0 = 3.4e-9, ROCK = { soft: 2.5, middling: 1, hard: 0.5 }, RAIN = { dry: 0.6, middling: 1, wet: 1.6 };
    const CREEP = 0.05;                                        // m2 a year, creep and small slides on slopes: estimate
    const SNOW = 3500;                                         // m, snow lies all year above this in middle latitudes: estimate
    // above the snow line ice wears much faster, so high ground is cut back (the glacial buzz saw idea, Egholm et al. 2009): strength is an estimate
    const net = router(NX, NY, DX, DY);
    const at = (v, T, d) => typeof v === 'number' ? v : T[v] === undefined ? d : T[v];
    function start(p = {}) {
      const S = { nx: NX, ny: NY, dx: DX, dy: DY, t: 0, h: new Float64Array(N), base: new Float64Array(N), lifted: new Float64Array(N), area: new Float64Array(N).fill(DX * DY), shell: new Float64Array(N), state: new Float64Array(N), water: new Float64Array(N),
        depth: clamp(p.shellDepth === undefined ? 3 : p.shellDepth, 0, 10) * 1000, kr: at(p.rock, ROCK, 1), kw: at(p.rain, RAIN, 1), carried: 0, raised: 0, old: new Float64Array(N), g: new Float64Array(N), rate: 0 };
      const r = seeded(p.seed || 3); for (let k = 0; k < N; k++) S.h[k] = S.base[k] = FLOOR + 12 * (r() - 0.5); tell(S); return S;
    }
    const edge = (k, i, j) => i === 0 || i === NX - 1 || j === NY - 1;
    // in: { lift: map 0..1 (NX x NY), rate: mm a year, rock, rain }
    function step(S, o, dtYears) {
      if (o.rock !== undefined) S.kr = at(o.rock, ROCK, 1); if (o.rain !== undefined) S.kw = at(o.rain, RAIN, 1); const rate = S.rate = clamp(o.rate || 0, 0, 10) / 1000, L = o.lift, { h, lifted, area, old, g } = S, { f, rec, len, ord } = net;
      let left = Math.max(0, dtYears); while (left > 1e-6) {
        const dt = Math.min(left, 20000); left -= dt; S.t += dt; const K = K0 * S.kr * S.kw * dt;
        for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) if (L && L[k] > 0 && !edge(k, i, j)) { const u = rate * L[k] * dt; h[k] += u; lifted[k] += u; S.raised += u; }
        const c = net.route(h, edge); area.fill(DX * DY); for (let q = c - 1; q >= 0; q--) { const k = ord[q]; if (rec[k] !== k) area[rec[k]] += area[k]; }
        old.set(h); for (let q = 0; q < c; q++) { const k = ord[q], r = rec[k]; if (r === k || h[k] <= 0 || f[k] > h[k] + 1e-3) continue; const b = Math.max(h[r], 0), d0 = h[k] - b; if (d0 <= 0) continue; const ice = h[k] > SNOW ? 1 + 4 * ((h[k] - SNOW) / 3000) ** 2 : 1, F = K * ice * area[k] / (len[k] * len[k]); h[k] = b + (Math.sqrt(1 + 4 * F * d0) - 1) / (2 * F); }
        const a = CREEP * S.kr * dt / (DX * DX) * 1; for (let j = 0, k = 0; j < NY; j++) for (let i = 0; i < NX; i++, k++) { if (edge(k, i, j) || h[k] <= 0) { g[k] = 0; continue; } const s = (h[k - 1] > 0 ? h[k - 1] : 0) + (h[k + 1] > 0 ? h[k + 1] : 0) + (j ? Math.max(0, h[k - NX]) : h[k]) + Math.max(0, h[k + NX]); g[k] = Math.min(0, a * (s - 4 * h[k])); }
        for (let k = 0; k < N; k++) { h[k] += g[k]; S.carried += old[k] - h[k]; }
      }
      tell(S); return S;
    }
    // state of the shell bed under each cell: 0 buried, 1 showing at the surface, 2 worn away. shell = height of its top now
    function tell(S) {
      let m = -1e9, k0 = 0, show = 0, top = -1e9, land = 0; const { h, base, lifted, state, shell, water } = S;
      for (let k = 0; k < N; k++) { const z = base[k] - S.depth + lifted[k]; shell[k] = z; state[k] = h[k] > z ? 0 : h[k] > z - BED ? 1 : 2; water[k] = h[k] < 0 ? -h[k] : 0; if (h[k] > 0) land++; if (state[k] === 1 && h[k] > 0) { show++; if (h[k] > top) top = h[k]; } if (h[k] > m) { m = h[k]; k0 = k; } }
      S.summit = m; S.at = k0; S.x = (k0 % NX + 0.5) * DX / 1000; S.y = (Math.floor(k0 / NX) + 0.5) * DY / 1000; S.liftedTop = lifted[k0]; S.wornTop = lifted[k0] - (h[k0] - base[k0]); S.summitShell = ['buried', 'showing', 'worn away'][state[k0]]; S.showing = show; S.shellHigh = show ? top : null;   // cells where shells lie at the surface, and the highest of them, m
       S.land = land / N; S.sea = 1 - S.land;
      S.wearTop = S.last && S.t > S.last.t ? (lifted[k0] - S.last.l[k0] - (h[k0] - S.last.h[k0])) / (S.t - S.last.t) * 1000 : 0; S.liftTop = S.last && S.t > S.last.t ? (lifted[k0] - S.last.l[k0]) / (S.t - S.last.t) * 1000 : 0;   // mm a year at the summit, for the two arrows
      if (!S.last || S.t - S.last.t > 1.5e5) { S.mark = S.next; S.next = { t: S.t, h: Float64Array.from(h), l: Float64Array.from(lifted) }; S.last = S.mark || S.next; } return S;
    }
    // The cut front face or any row: ground, shell top, and beds that started `d` m under the sea floor (km list)
    const face = (S, j = 0, deep = [1, 2, 3, 4, 6, 8, 10]) => ({ ground: Array.from({ length: NX }, (_, i) => S.h[j * NX + i]), shell: Array.from({ length: NX }, (_, i) => S.shell[j * NX + i]), beds: deep.map(d => Array.from({ length: NX }, (_, i) => S.base[j * NX + i] - d * 1000 + S.lifted[j * NX + i])) });
    // how deep (km) shells must lie to come out on the summit at this moment
    const wish = S => S.wornTop / 1000;
    // a brush: one soft edged oval, for tests and presets. x, y middle and rx, ry half widths in km
    function brush(x, y, rx, ry, map) { const m = map || new Float64Array(N); for (let k = 0; k < N; k++) { const d = Math.hypot(((k % NX + 0.5) * DX / 1000 - x) / rx, ((Math.floor(k / NX) + 0.5) * DY / 1000 - y) / ry); m[k] = Math.max(m[k], 1 - smooth(0.75, 1, d)); } return m; }
    function run(p, o, years, frame = 20000) { const S = start(p); for (let t = 0; t < years - 1; t += frame) step(S, o, Math.min(frame, years - t)); return S; }
    return { NX, NY, DX, DY, N, SNOW, BED, FLOOR, start, step, run, face, wish, brush };
  })();

  /* ================= 4. LAYERS =================
     A sea floor on four valves. dt is WATCHED seconds: while a slide or an ash fall settles, the clock runs in minutes and hours;
     when only calm mud falls it leaps (400 years to the second). Thicknesses are as seen in rock, after squeezing. */
  const lay = (function () {
    const LEAP = 400, SHOW = 3.2;                              // years per watched second in calm; watched seconds for one slide or ash fall
    const HOUR = 1 / 8766;                                     // years
    // Sinking speed of grains in sea water, m/s: Ferguson & Church 2004
    const sink = (d, rho) => { const R = rho / 1027 - 1, nu = 1.4e-6; return R * G * d * d / (18 * nu + Math.sqrt(0.75 * R * G * d ** 3)); };
    // slide: a tumbling cloud 60 m thick of sand 1 mm down to silt 0.03 mm. ash: glass bits falling through 500 m of water. Shares by weight: estimate
    const CLOUD = { sand: { deep: 60, rho: 2650, d: [1e-3, 7e-4, 5e-4, 3.5e-4, 2.5e-4, 1.8e-4, 1.2e-4, 8e-5, 5e-5, 3e-5], w: [4, 8, 14, 18, 18, 14, 10, 7, 4, 3] }, ash: { deep: 500, rho: 2400, d: [5e-4, 3e-4, 2e-4, 1.4e-4, 1e-4, 7e-5, 5e-5], w: [6, 14, 22, 24, 18, 10, 6] } };
    const FALL = {}; for (const k in CLOUD) { const c = CLOUD[k], sum = c.w.reduce((a, b) => a + b), T = c.d.map(d => c.deep / sink(d, c.rho) / 3600); FALL[k] = { T, w: c.w.map(x => x / sum), d: c.d, all: Math.max(...T), hours: 0 }; const laid = h => c.w.reduce((s, x, i) => s + x / sum * Math.min(1, h / T[i]), 0); FALL[k].laid = laid; FALL[k].size = h => { let a = 0, b = 0; c.w.forEach((x, i) => { if (h <= T[i]) { a += x / T[i] * Math.log(c.d[i]); b += x / T[i]; } }); return b ? Math.exp(a / b) * 1000 : c.d[c.d.length - 1] * 1000; }; }
    // each grain size falls out evenly until its last grain from the top of the cloud has landed, so the bed grades from coarse to fine by itself
    const MUD = 0.004;                                         // mm, single flakes and clumps
    const SCOUR = 1.0;                                         // mm a year taken by the current at full strength: estimate
    function start() { return { t: 0, watched: 0, layers: [], event: null, held: {}, taken: 0, last: 'none', perSecond: LEAP, thick: 0, top: null }; }
    const top = L => L.layers[L.layers.length - 1];
    function open(L, kind) { const t = top(L), gap = t ? L.t - t.t1 : 0; L.layers.push({ kind, thick: 0, t0: L.t, t1: L.t, gap: t && t.cut ? gap : 0, cut: false, bottom: 0, topSize: 0, burrows: 0 }); return top(L); }
    // v: { slide: metres or 0, ash: cm or 0, mud: mm a year, current: 0..1 }. A slide or ash fall starts when its valve opens and must be let go before the next
    function step(L, v, dt) {
      let left = Math.max(0, dt); for (const k of ['slide', 'ash']) if (!v[k]) L.held[k] = false;
      while (left > 1e-9) {
        if (!L.event) for (const k of ['slide', 'ash']) if (v[k] > 0 && !L.held[k]) { L.held[k] = true; const s = k === 'slide'; L.event = { kind: s ? 'sand' : 'ash', want: s ? clamp(v[k], 0.1, 3) : clamp(v[k], 0.5, 50) / 100, h: 0, all: FALL[s ? 'sand' : 'ash'].all }; const l = open(L, L.event.kind); l.bottom = FALL[L.event.kind].size(0); break; }
        if (L.event) {                                         // watched time runs so that each second shows about the same thickness coming down
          const e = L.event, F = FALL[e.kind], use = Math.min(left, 0.05), p0 = Math.pow(e.h / e.all, 0.4), p1 = Math.min(1, p0 + use / SHOW), h1 = e.all * Math.pow(p1, 2.5), l = top(L); left -= Math.min(use, (p1 - p0) * SHOW + 1e-9); L.watched += use;
          l.thick += e.want * (F.laid(h1) - F.laid(e.h)); L.perSecond = (h1 - e.h) * HOUR / use; L.t += (h1 - e.h) * HOUR; l.t1 = L.t; l.topSize = F.size(Math.min(h1, e.all * 0.999)); e.h = h1; L.last = e.kind; if (p1 >= 1) { L.event = null; l.topSize = Math.min(...F.d) * 1000; }
          continue;
        }
        if ((L.held.slide || L.held.ash) && !(v.current > 0) && !(v.mud > 0)) break;                                                     // valve still open after its slide: the clock waits
        const use = Math.min(left, 0.1), y = use * LEAP, cur = clamp(v.current || 0, 0, 1), mud = clamp(v.mud || 0, 0, 0.5); left -= use; L.watched += use; L.perSecond = LEAP;
        if (cur > 0) { let take = cur * SCOUR * y / 1000; L.taken += Math.min(take, L.layers.reduce((s, l) => s + l.thick, 0)); L.t += y; L.last = 'current'; while (take > 0 && L.layers.length) { const l = top(L); if (l.thick > take) { l.t1 = l.t0 + (l.t1 - l.t0) * (l.thick - take) / l.thick; l.thick -= take; l.cut = true; take = 0; } else { take -= l.thick; const g = l.gap; L.layers.pop(); if (top(L)) top(L).cut = true; else L.bare = true; } } }
        else if (mud > 0) { let l = top(L); if (!l || l.kind !== 'mud' || l.cut) { l = open(L, 'mud'); l.bottom = l.topSize = MUD; } L.t += y; l.t1 = L.t; l.thick += mud * y / 1000; L.last = 'mud'; l.burrows = smooth(50, 800, l.t1 - l.t0); }          // worms need tens to hundreds of years of quiet to stir the mud: estimate
        else { L.t += y; L.last = 'still'; }                          // nothing falls, nothing is taken: time with no rock
      }
      L.thick = L.layers.reduce((s, l) => s + l.thick, 0); L.top = top(L) || null; return L;
    }
    // Every layer and every gap as a share of all the time that passed, from the bottom up. Shares add to 1
    function ribbon(L) { const o = [], end = L.t, first = L.layers[0], all = end || 1; if (!first) return end > 0 ? [{ kind: 'gap', years: end, thick: 0, share: 1 }] : o; if (first.t0 > 0) o.push({ kind: 'gap', years: first.t0, thick: 0 });
      L.layers.forEach((l, i) => { if (i) { const g = l.t0 - L.layers[i - 1].t1; if (g > 1e-6) o.push({ kind: 'gap', years: g, thick: 0 }); } o.push({ kind: l.kind, years: l.t1 - l.t0, thick: l.thick, i }); }); const g = end - top(L).t1; if (g > 1e-6) o.push({ kind: 'gap', years: g, thick: 0 }); for (const r of o) r.share = r.years / all; return o; }
    // The stack as a cliff shows it: kinds and thicknesses (cm), with a worn line where something is missing
    const stack = L => { const o = []; L.layers.forEach((l, i) => { if (i && (L.layers[i - 1].cut || l.t0 - L.layers[i - 1].t1 > 50)) o.push({ kind: 'gap', cm: 0 }); o.push({ kind: l.kind, cm: l.thick * 100 }); }); return o; };
    // A real looking cliff to copy, 3 m, from the bottom up (made up after beds of this kind)
    const CLIFF = [{ kind: 'sand', cm: 60 }, { kind: 'mud', cm: 8 }, { kind: 'sand', cm: 35 }, { kind: 'mud', cm: 4 }, { kind: 'ash', cm: 6 }, { kind: 'mud', cm: 7 }, { kind: 'sand', cm: 100 }, { kind: 'mud', cm: 5 }, { kind: 'gap', cm: 0 }, { kind: 'sand', cm: 45 }, { kind: 'mud', cm: 10 }, { kind: 'sand', cm: 20 }];
    const like = (a, b) => a.kind !== b.kind ? 0 : a.kind === 'gap' ? 1 : 1 - Math.min(1, Math.abs(Math.log(Math.max(a.cm, 0.05) / Math.max(b.cm, 0.05))) / Math.log(3));   // 1 = same thickness, 0 = three times off
    // How well the copy fits, 0 to 100: the best way to pair the layers in order; a worn line counts half a layer
    function match(L, target = CLIFF) { const a = Array.isArray(L) ? L : stack(L), b = target, W = x => x.kind === 'gap' ? 0.5 : 1, M = Array.from({ length: a.length + 1 }, () => new Float64Array(b.length + 1)); for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) M[i][j] = Math.max(M[i - 1][j], M[i][j - 1], M[i - 1][j - 1] + like(a[i - 1], b[j - 1]) * W(b[j - 1])); const s = x => x.reduce((q, y) => q + W(y), 0); return 100 * M[a.length][b.length] / Math.max(s(a), s(b), 1); }
    // which layer took longest, for the question
    const longest = L => ribbon(L).filter(r => r.kind !== 'gap').sort((a, b) => b.years - a.years)[0] || null;
    // play a list of moves: [['slide', m] | ['ash', cm] | ['mud', cm, mm a year] | ['current', years, strength]]
    function play(moves) { const L = start(); for (const [k, a, b] of moves) { if (k === 'slide' || k === 'ash') { step(L, { [k]: a }, 0.01); for (let i = 0; i < 1000 && L.event; i++) step(L, { [k]: a }, 0.05); step(L, {}, 0); } else if (k === 'mud') step(L, { mud: b || 0.05 }, a * 10 / (b || 0.05) / LEAP); else step(L, { current: b || 1 }, a / LEAP); } return L; }
    return { LEAP, CLIFF, FALL, SCOUR, sink, start, step, ribbon, stack, match, longest, play };
  })();

  /* ================= 5. SCALE =================
     Michigan's stack of bowls. Map in km from the deepest place (84.4 W, 43.9 N, near Gladwin): x east, y north. Heights in m above the sea.
     Bowl shape: the 1,000 ft contours on the old floor under the Lower Peninsula (Hinze & Merritt 1969, in USGS Open File 87-450-R, fig. 2),
     read along the south line. Beds at the middle: the same report's cross section (fig. 3) and its text (floor 16,000 ft down).
     The rim: where the Niagara rock comes out at the surface in the real world, read by place name below. */
  const scl = (function () {
    const LON = -84.4, LAT = 43.9, KX = 111.32 * Math.cos(LAT * Math.PI / 180), KY = 110.9, FT = 0.3048;
    const xy = (lon, lat) => [(lon - LON) * KX, (lat - LAT) * KY], lonlat = (x, y) => [LON + x / KX, LAT + y / KY];
    // outlines, km, [x,y,x,y...] rings: Natural Earth 1:50 million, public domain, thinned to about 2 to 3 km. state = Lower Peninsula, Upper Peninsula, Isle Royale
    const MAP = { state: [[159,-98,149,-141,141,-149,140,-135,129,-137,120,-167,104,-179,98,-194,98,-205,75,-240,-32,-244,-32,-237,-198,-237,-179,-221,-161,-186,-147,-139,-148,-97,-172,-29,-163,-10,-170,19,-152,48,-148,72,-149,89,-138,94,-133,113,-121,119,-117,118,-94,145,-100,104,-98,100,-96,102,-88,121,-92,97,-79,126,-78,153,-66,161,-42,168,-53,174,-56,183,-45,204,-47,207,-30,210,-3,197,13,193,26,178,39,176,79,155,90,127,78,129,76,121,86,107,88,98,86,53,75,40,71,41,63,18,42,7,37,-18,44,-26,59,-31,75,-19,84,-2,82,3,113,18,122,16,135,4,139,-5],[-257,134,-266,144,-262,163,-276,162,-279,165,-272,188,-273,198,-283,206,-298,212,-297,219,-301,227,-328,234,-356,237,-379,249,-459,271,-468,289,-477,295,-481,294,-482,298,-462,305,-438,321,-397,331,-381,343,-365,349,-355,360,-341,370,-340,362,-332,357,-326,345,-325,322,-319,330,-306,338,-271,331,-260,325,-237,291,-222,290,-211,293,-202,286,-187,287,-179,283,-161,298,-139,309,-98,309,-49,320,-46,318,-51,289,-36,285,-19,286,-10,281,1,289,6,287,16,264,12,255,28,251,29,243,41,233,34,229,-6,232,-19,239,-26,228,-25,219,-29,218,-56,238,-87,245,-97,235,-121,226,-138,229,-150,226,-157,214,-171,206,-178,191,-184,195,-184,200,-173,211,-174,220,-189,217,-204,200,-208,210,-207,224,-215,203,-256,142],[-272,389,-290,387,-287,383,-307,367,-308,361,-321,346,-324,345,-326,349,-322,358,-322,365,-324,357,-338,363,-334,374,-314,390,-298,396,-279,397,-268,392]], wisconsin: [[-501,-154,-504,-143,-535,-123,-539,-113,-542,-88,-538,-69,-549,-51,-555,4,-597,33,-614,55,-671,92,-673,130,-664,170,-670,182,-681,188,-682,195,-665,223,-633,242,-633,306,-628,307,-620,318,-609,310,-596,311,-569,318,-547,331,-540,329,-520,340,-511,334,-523,300,-511,304,-508,309,-468,289,-459,271,-379,249,-356,237,-301,227,-297,219,-298,212,-273,198,-272,188,-279,165,-262,163,-266,144,-257,134,-259,126,-275,116,-289,88,-290,74,-283,73,-272,83,-257,105,-242,107,-236,97,-251,54,-251,30,-265,8,-265,-20,-281,-67,-280,-98,-272,-121,-274,-156]], erie: [[104,-179,104,-203,126,-211,141,-207,151,-218,159,-199,203,-176,203,-182,214,-161,240,-141,270,-137,345,-150,317,-143,335,-125,373,-116,429,-115,439,-108,428,-88,442,-93,443,-122,416,-149,326,-206,254,-236,215,-265,183,-267,154,-277,141,-270,110,-271,136,-263,126,-257,115,-262,76,-239,98,-205]], ontario: [[691,65,687,55,646,23,649,16,660,20,658,11,668,11,658,-3,651,-3,658,-36,636,-44,616,-62,597,-71,572,-67,551,-70,526,-60,499,-56,458,-60,406,-78,375,-72,371,-66,387,-36,428,-7,535,12,539,16,550,14,553,7,573,7,568,5,572,2,578,5,577,-3,589,-2,603,5,590,6,605,22,585,16,584,30,570,22,567,28,547,20,550,25,589,34,593,28,601,33,589,23,594,19,619,35,641,40]], clair: [[106,-180,104,-179,107,-175,120,-167,123,-153,130,-143,128,-140,134,-134,140,-135,141,-149,143,-153,158,-156,159,-165,155,-173,145,-176,115,-174]], michigan: [[-29,210,-47,207,-46,200,-55,189,-55,178,-42,168,-66,161,-78,153,-79,126,-92,97,-88,121,-96,102,-100,104,-94,145,-117,118,-133,113,-138,94,-149,89,-152,48,-170,19,-163,-10,-172,-29,-146,-111,-152,-164,-184,-227,-214,-247,-242,-249,-253,-237,-273,-187,-271,-127,-280,-98,-281,-73,-265,-20,-265,8,-251,30,-251,54,-236,97,-242,107,-257,105,-272,83,-286,72,-290,74,-289,88,-275,116,-259,126,-256,142,-218,199,-207,224,-204,200,-189,217,-174,220,-173,211,-184,200,-178,191,-171,206,-157,214,-150,226,-138,229,-121,226,-79,245,-46,232,-29,218],[-212,156,-240,117,-237,104,-231,104,-213,133,-215,139,-207,153]], superior: [[-3,291,4,292,3,289,-10,281,-19,286,-51,289,-46,318,-49,320,-98,309,-139,309,-179,283,-202,286,-211,293,-237,291,-260,325,-271,331,-306,338,-325,322,-326,345,-341,370,-365,349,-397,331,-425,326,-462,305,-487,298,-508,309,-511,304,-525,302,-511,334,-517,340,-596,311,-609,310,-618,317,-517,409,-435,444,-397,468,-387,489,-385,505,-351,519,-364,492,-348,497,-333,528,-329,547,-320,548,-315,537,-334,513,-334,504,-324,517,-307,521,-297,541,-307,551,-310,563,-294,566,-226,541,-194,540,-184,544,-175,538,-163,539,-151,521,-137,478,-121,458,-97,448,-36,449,-49,415,-43,404,-16,379,-30,344,-18,335,-7,338,1,333,1,328,-12,322,-11,310,-7,315,-3,313,-14,293,-8,286],[-272,389,-268,392,-279,397,-314,390,-334,374,-338,363,-324,357,-322,365,-326,349,-321,346,-307,367,-287,383,-290,387],[-362,448,-339,459,-328,473,-384,447,-382,437,-363,443]], huron: [[4,292,19,295,25,289,25,273,75,259,110,253,164,254,177,248,211,244,211,239,223,246,229,241,221,237,225,229,254,230,259,235,260,228,265,226,287,227,312,187,320,191,325,166,339,160,339,166,348,164,343,147,352,139,346,134,367,115,371,102,377,108,379,96,367,96,359,101,359,107,344,101,353,83,346,65,316,75,299,92,280,80,281,98,276,101,262,96,275,119,262,113,262,118,252,125,248,139,250,149,217,150,244,119,250,82,240,62,227,51,216,26,216,-47,210,-64,178,-90,159,-98,139,-5,122,16,113,18,82,3,84,-2,75,-19,59,-31,44,-26,37,-18,42,7,63,18,71,41,86,53,88,98,76,121,78,129,90,127,74,160,26,178,13,193,-29,210,-26,228,-19,239,-10,232,40,231,29,243,28,251,12,255,16,264],[115,214,167,198,188,184,212,199,194,185,202,181,212,188,225,210,218,211,217,221,208,204,205,220,197,231,188,228,181,218,166,231,150,226,146,221,150,211,131,217,125,232,104,226,98,229,95,222],[46,249,46,261,34,266,24,265,34,245,40,244]] };
    // where the Niagara ledge comes out at the surface, or lies just under loose ground (longitude, latitude)
    const LEDGE = [['Door County, Wisconsin', -87.3, 45.0], ['Garden Peninsula', -86.55, 45.75], ['Manistique', -86.0, 46.0], ['Drummond Island', -83.6, 46.0], ['Manitoulin Island', -82.2, 45.75], ['Bruce Peninsula', -81.2, 44.9], ['Niagara Falls', -79.07, 43.08], ['under Lake Erie', -81.35, 41.98], ['north west Ohio', -83.6, 41.1], ['northern Indiana', -85.6, 40.8], ['Chicago', -87.7, 41.8], ['Milwaukee', -87.95, 43.05], ['Fond du Lac side', -88.1, 43.9]];
    const RING = LEDGE.map(([n, a, b]) => { const [x, y] = xy(a, b); return { n, b: Math.atan2(y, x), r: Math.hypot(x, y) }; }).sort((p, q) => p.b - q.b);
    function rim(b) { const n = RING.length; for (let i = 0; i < n; i++) { const p = RING[i], q = RING[(i + 1) % n], w = i === n - 1 ? 2 * Math.PI : 0; let a = b; if (i === n - 1 && b < RING[0].b) a += 2 * Math.PI; if (a >= p.b && a <= q.b + w) { const f = (a - p.b) / (q.b + w - p.b); return p.r + (q.r - p.r) * f * f * (3 - 2 * f); } } return RING[0].r; }   // km from the middle to the ledge on bearing b
    // height gained from the middle (0) to the rim (1), read off the contours; steepest a third of the way out
    const GS = [0, 0.06, 0.12, 0.176, 0.24, 0.29, 0.35, 0.44, 0.53, 0.63, 0.76, 0.88, 1], GV = [0, 0.03, 0.09, 0.18, 0.27, 0.36, 0.45, 0.545, 0.636, 0.727, 0.82, 0.91, 1];
    const GM = GS.map((s, i) => i === 0 ? 0 : i === GS.length - 1 ? 0.75 : (GV[i + 1] - GV[i - 1]) / (GS[i + 1] - GS[i - 1]));
    function rise(s) { if (s >= 1) return 1 + 0.75 * (s - 1); let i = 0; while (s > GS[i + 1]) i++; const h = GS[i + 1] - GS[i], t = (s - GS[i]) / h, t2 = t * t, t3 = t2 * t; return GV[i] * (2 * t3 - 3 * t2 + 1) + h * GM[i] * (t3 - 2 * t2 + t) + GV[i + 1] * (3 * t2 - 2 * t3) + h * GM[i + 1] * (t3 - t2); }
    // units from the top down: name for the student, age name, height of the TOP at the middle (ft), and reach: where that top comes to the surface, as a share of the ledge's distance (the unit above ends there)
    // tops at the middle: Pennsylvanian under the drift; Mississippian -1,000; Devonian -1,900; Silurian salt -6,000; Niagara -9,100 (from 70 ft a mile on the north side and 45 on the south, AAPG Bull. 32);
    // Ordovician -9,900; Cambrian -13,000; old floor -15,300 (16,000 ft below ground). Reaches: read from the state's rock map by eye. Rounded: estimate, about 300 m either way
    const UNITS = [
      { key: 'coal', name: 'sandstone and coal beds', age: 'Pennsylvanian', top: 550, reach: 0.4 }, { key: 'shaleTop', name: 'shale and sandstone', age: 'Mississippian', top: -1000, reach: 0.42 },
      { key: 'reefLime', name: 'limestone and black shale', age: 'Devonian', top: -1900, reach: 0.66 }, { key: 'salt', name: 'salt and pale rock', age: 'Late Silurian', top: -6000, reach: 0.88 },
      { key: 'niagara', name: 'the Niagara ledge rock', age: 'Middle Silurian', top: -9100, reach: 1 }, { key: 'oldLime', name: 'shale and old limestone', age: 'Ordovician', top: -9900, reach: 1.06 },
      { key: 'oldSand', name: 'old sandstone', age: 'Cambrian', top: -13000, reach: 1.17 }, { key: 'floor', name: 'very old hard rock', age: 'Precambrian', top: -15300, reach: 1.27 }];
    // ground: lake level 176 m, higher in the north of the Lower Peninsula (about 400 m) and in the south east: estimate; under the big lakes the water depth is taken off
    const LAKE = { michigan: [176, 150], huron: [176, 100], superior: [183, 200], erie: [174, 25], ontario: [75, 120], clair: [175, 5] };          // level and usual deep part, m
    const inside = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
    function lakeAt(x, y) { for (const k in LAKE) { const R = MAP[k]; if (R && R.some(r => inside(r, x, y))) return k; } return null; }
    const hill = (x, y, a, b, r, h) => h * Math.exp(-(((x - a) ** 2 + (y - b) ** 2) / (r * r)));
    function ground(x, y) { const l = lakeAt(x, y); if (l) return LAKE[l][0] - 0.5 * LAKE[l][1]; return 185 + hill(x, y, -15, 95, 75, 200) + hill(x, y, 60, -110, 70, 110) + hill(x, y, -90, -40, 70, 60) + hill(x, y, -300, 260, 130, 260) + hill(x, y, 330, 20, 90, 180); }
    // top of a unit, m above the sea, as if nothing had been worn away
    const last = UNITS.length - 1, idx = k => typeof k === 'number' ? k : UNITS.findIndex(u => u.key === k);
    function top(k, x, y) { const u = UNITS[idx(k)], r = Math.hypot(x, y), R = rim(Math.atan2(y, x)) * u.reach, zc = u.top * FT; return zc + (190 - zc) * rise(r / R); }
    // drill a hole: rocks met from the ground down. deep = m
    function drill(x, y, deep = 5000) {
      const g = ground(x, y), o = [], tops = UNITS.map((u, i) => Math.min(g, top(i, x, y))); for (let i = 1; i <= last; i++) tops[i] = Math.min(tops[i], tops[i - 1]);
      const end = g - deep; for (let i = 0; i <= last; i++) { const a = tops[i], b = i < last ? tops[i + 1] : -1e9; if (a - b < 1 || a <= end) continue; o.push({ key: UNITS[i].key, name: UNITS[i].name, age: UNITS[i].age, from: g - a, to: g - Math.max(b, end), z1: a, z0: Math.max(b, end) }); }
      return { ground: g, lake: lakeAt(x, y), column: o, ledge: (o.find(c => c.key === 'niagara') || { from: null }).from };                          // ledge = m down to the Niagara rock, null if it is not met (worn away here, or the hole is too shallow)
    }
    // tilt of a bed at a place: degrees, and the bearing it sinks towards (degrees from north)
    function dip(x, y, k = 'niagara') { const e = 2, a = (top(k, x + e, y) - top(k, x - e, y)) / (2000 * e), b = (top(k, x, y + e) - top(k, x, y - e)) / (2000 * e); return { deg: Math.atan(Math.hypot(a, b)) * 180 / Math.PI, toward: (Math.atan2(-a, -b) * 180 / Math.PI + 360) % 360, perKm: Math.hypot(a, b) * 1000 }; }
    // The student's map: holes = [{x, y, z}] (height of the bed in each core). Smooth surface through them; score = 100 when it is right everywhere, 0 when it misses by as much as a flat guess at the holes' mean... measured over the Lower Peninsula
    function guess(holes) { return (x, y) => { let s = 0, w = 0; for (const h of holes) { const d = (x - h.x) ** 2 + (y - h.y) ** 2 + 1, q = 1 / (d * d) ** 0.75; s += q * h.z; w += q; } return w ? s / w : 190; }; }
    function score(holes, k = 'niagara') { const f = guess(holes), R = MAP.state[0]; let e = 0, m = 0; for (let y = -240; y <= 210; y += 15) for (let x = -200; x <= 180; x += 15) if (inside(R, x, y)) { const t = top(k, x, y); e += Math.abs(f(x, y) - t); m += Math.abs(t - 190); } return 100 * clamp(1 - e / m, 0, 1); }   // against "level all the way"
    const FROM = Object.fromEntries(LEDGE.map(([n, a, b]) => [n, xy(a, b)]));
    // true distance on the round Earth, km
    function apart(a, b) { const q = Math.PI / 180, [o1, l1] = a, [o2, l2] = b, h = Math.sin((l2 - l1) * q / 2) ** 2 + Math.cos(l1 * q) * Math.cos(l2 * q) * Math.sin((o2 - o1) * q / 2) ** 2; return 2 * 6371 * Math.asin(Math.sqrt(h)); }
    return { MAP, LEDGE, UNITS, FROM, xy, lonlat, rim, rise, top, ground, lakeAt, inside, drill, dip, guess, score, apart };
  })();

  return { YR, seeded, com, fst, slo, lay, scl };
})();

  /* ============================================================
     4 · ONE SHOWER, TWO WORLDS
     ============================================================ */
  const CW = 0.64, CGX = 0.375, CDEEP = 12, CEX = 5, CRUN = 26;
  const ageOf = w => 4000 * Math.pow(clamp(w / CRUN, 0, 1), 1.7), comO = p => ({ wear: p.wear, air: p.cover === 'on', water: true, lift: true });
  function comSetup(S) { S.com = M3.com.start({ n: 96 }); S.falls = []; S.seen = 0; S.hist = [[0, 0, 0, 0]]; S.w0 = 0; S.carry = null; S.told = null; }
  function comStep(S, dt) {
    const C = S.com, p = S.p; if (S.ta < 1.4) return; S.w0 = Math.min(CRUN, S.w0 + dt); const want = ageOf(S.w0); if (C.t < want - 1e-9 && (want - C.t >= 2 || S.w0 >= CRUN)) { const n0 = C.moon.hits; M3.com.step(C, comO(p), want - C.t); void n0; }
    C.recent.forEach(r => { if (!r.seen) { r.seen = true; if (r.D >= 5 && S.falls.length < 60) S.falls.push({ x: r.x, y: r.y, D: r.D, at: S.ta, own: r.own }); } }); S.falls = S.falls.filter(f => S.ta - f.at < 3); const l = S.hist[S.hist.length - 1]; if (C.t - l[0] > 20 || (S.w0 >= CRUN && l[0] < C.t)) S.hist.push([C.t, C.moon.showing, C.earth.showing, C.earth.hits]);
  }
  const CME = {}; const comEnd = p => { const k = [p.wear, p.cover].join(); if (!CME[k]) { const C = M3.com.run({ n: 64 }, comO(p), 4000, 8); CME[k] = { moon: C.moon.showing, earth: C.earth.showing, moon100: C.moon.showing100, earth100: C.earth.showing100 }; } return CME[k]; };
  const agoSay = t => { const a = 4000 - t; return a < 1 ? 'today' : a >= 995 ? (a / 1000).toFixed(1) + ' billion years ago' : fmtN(Math.round(a / 10) * 10) + ' million years ago'; };
  const bx = k => k === 'moon' ? -CGX : CGX, bX = (k, x) => bx(k) + (x / 300 - 0.5) * CW, bY = y => (y / 300 - 0.5) * CW, comZ = (C, k, x, y) => C[k].h[clamp(Math.floor(y / 300 * C.n), 0, C.n - 1) * C.n + clamp(Math.floor(x / 300 * C.n), 0, C.n - 1)] * CW / 300 * CEX / 1000;
  function drawCombine(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, C = S.com, nar = g.w < K0.NARROW, M = C.moon, E = C.earth, done = S.w0 >= CRUN;
    const sc = G.scene(S, 'combine', K => {
      const T = K.T, W = { moon: A.world(K, { world: 'moon', n: C.n, w: CW, deep: CDEEP, ex: CEX, at: [-CGX, 0, 0] }), earth: A.world(K, { world: 'earth', n: C.n, w: CW, deep: CDEEP, ex: CEX, at: [CGX, 0, 0] }) };
      const stars = K.swarm(700, 0.012, 'glow', { seg: 5, cast: false, m: { color: '#FFFFFF' } }); for (let i = 0; i < 700; i++) { const a = A.hash(i, 1, 3) * TAU, z = -0.35 + 1.3 * A.hash(i, 2, 3), r = 9; stars.at(i, Math.cos(a) * r, Math.sin(a) * r, z * r * 0.8, 0.25 + 1.0 * Math.pow(A.hash(i, 3, 3), 5)); } stars.done();
      // the air: a thin blue shell over the Earth block only
      const air = new T.Mesh(new T.BoxGeometry(CW, CW, 0.055), new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, toneMapped: false, uniforms: { on: { value: 1 }, cut: { value: -1 } }, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'precision highp float; varying vec3 p; uniform float on, cut; void main(){ if (p.y < cut) discard; float u = (p.z + 0.0275) / 0.055; gl_FragColor = vec4(0.45, 0.74, 1.0, on * 0.30 * pow(1.0 - u, 1.4)); }' })); air.position.set(CGX, 0, 0.034); air.renderOrder = 6; K.root.add(air);
      const NF = 34, fx = Array.from({ length: NF }, () => { const t = K.mesh(new T.ConeGeometry(1, 1, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, vertexShader: 'varying float u; void main(){ u = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'precision highp float; varying float u; void main(){ float a = pow(1.0 - u, 1.8); gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.10), vec3(1.0, 0.95, 0.82), a) * a, 1.0); }' }), { cast: false, receive: false, order: 8 }), f = K.glow('#FFD9A0', 0.1, { alpha: 1 }); f.material.depthTest = false; f.renderOrder = 9; t.visible = f.visible = false; return { t, f }; });
      const spark = K.swarm(60, 0.0035, 'glow', { seg: 6, m: { color: '#FFE3B0' }, cast: false }), held = A.rock(K, 'ore', { size: 0.026, seed: 8, dim: [1, 0.86, 0.8], round: 10, res: 256, detail: 24 }), mark = ['moon', 'earth'].map(() => K.mesh(new T.RingGeometry(0.93, 1, 48), new T.MeshBasicMaterial({ color: '#FFD24A', transparent: true, opacity: 0.9, side: T.DoubleSide, depthTest: false }), { order: 9, cast: false })), blade = K.box([CW * 2 + 0.24, 0.004, 0.030], 'steel', { m: { roughness: 0.25 }, bevel: 0.001 });
      return s => {
        const C = s.com, cut = s.p.knife4 / 100 * 0.85, dn = s.w0 >= CRUN, fresh = s.falls.map(f => ({ x: f.x, y: f.y, D: f.D, a: clamp(1 - (s.ta - f.at) / 3, 0, 1) })), live = smooth(3500, 3650, C.t); ['moon', 'earth'].forEach(k => W[k].show(C, { t: s.ta, live, wet: s.p.wear > 0 ? 1 : 0.15, cut, fresh, done: dn }));
        air.material.uniforms.on.value = s.p.cover === 'on' ? 1 : 0; air.material.uniforms.cut.value = -CW / 2 + cut * CW; let n = 0; const u0 = new T.Vector3(-0.45, 0.35, 0.82).normalize(), zz = new T.Vector3(0, 0, 1); s.falls.slice(-17).forEach(f => ['moon', 'earth'].forEach(k => { const e = fx[n++], a = (s.ta - f.at) / 0.55, x = bX(k, f.x), y = bY(f.y), z = comZ(C, k, f.x, f.y); if (!e || y < -CW / 2 + cut * CW) return; const sz = 0.004 + 0.0011 * f.D; e.t.visible = a < 1; if (a < 1) { const h = 0.42 * (1 - a); e.t.position.set(x + u0.x * h, y + u0.y * h, z + u0.z * h); e.t.quaternion.setFromUnitVectors(zz, u0); e.t.scale.set(sz * 0.6, sz * 0.6, 0.16 + 0.004 * f.D); } const b = clamp(1 - (a - 1) / 1.6, 0, 1) * (a >= 1 ? 1 : 0); e.f.visible = b > 0.01; e.f.position.set(x, y, z + 0.004); e.f.scale.setScalar(sz * 12 * (0.6 + 0.6 * b)); e.f.material.opacity = b; })); for (; n < NF; n++) { fx[n].t.visible = fx[n].f.visible = false; }
        let m = 0; if (s.p.cover === 'on' && !dn && s.ta > 1.4) { const rate = clamp((C.earth.stopped - (s.st0 || 0)) / 6, 0, 1); s.st0 = lerp(s.st0 || 0, C.earth.stopped, 0.05); for (let i = 0; i < 60 * rate; i++) { const c = Math.floor(s.ta * 3 + A.hash(i, 1, 9)), ph = (s.ta * 3 + A.hash(i, 1, 9)) % 1; spark.at(m++, CGX + (A.hash(i, c, 4) - 0.5) * CW, (A.hash(i, c, 5) - 0.5) * CW * 0.9, 0.05 + 0.02 * A.hash(i, c, 6), ph < 0.4 ? 1 - ph * 2 : 0); } } spark.done(m);
        const q = s.carry; held.visible = true; const hp = q ? q.at : [0, -CW / 2 - 0.02 + cut * CW, 0.09]; held.position.set(hp[0], hp[1], hp[2]); held.scale.setScalar((0.35 + 0.65 * Math.cbrt(s.p.throwkm / 20)) * (s.p.tool === 'lava' ? 0.6 : 1)); held.visible = s.p.tool === 'rock'; mark.forEach((r, i) => { const k = i ? 'earth' : 'moon'; r.visible = !!(q && q.over); if (r.visible) { r.position.set(bX(k, q.x), bY(q.y), 0.02 + comZ(C, k, q.x, q.y)); const R = (s.p.tool === 'lava' ? 45 : (k === 'moon' ? M3.com.moonWide : M3.com.earthWide)(s.p.throwkm * 1000) / 2) / 300 * CW; r.scale.setScalar(Math.max(0.006, R)); } });
        blade.visible = cut > 0 || dn; blade.position.set(0, -CW / 2 + cut * CW - 0.004, 0.06);
      };
    }, { radius: 1.0, focus: [0, 0, 0], env: 0.42, key: 3.4, frame: [[-0.70, -0.34, -0.10], [0.70, 0.32, 0.10]], frameN: [[-0.76, -0.36, -0.13], [0.80, 0.32, 0.14]], view: { theta: -1.57, phi: 0.86 } });
    G.draw(g, S, sc, { bg: '#04060B' });
    const LB = [], cut = p.knife4 / 100 * 0.85, hid = done ? M3.com.hidden(C, 0) : null, yF = -CW / 2 + cut * CW; [['moon', 'MOON', M], ['earth', 'EARTH', E]].forEach(([k, name, b]) => LB.push({ at: [bx(k), CW / 2, 0.02], text: nar ? name[0] + name.slice(1).toLowerCase() + ': ' + fmtN(b.showing) : name + ': ' + fmtN(b.showing) + (b.showing === 1 ? ' crater' : ' craters') + ' in view', sub: nar ? null : fmtN(b.hits) + ' hits so far', side: 't', colour: k === 'moon' ? '#E4E8F0' : '#A8E0B0' }));
    if (hid && !nar) { const over = Math.abs(cut * 300 - hid.y) < 6; LB.push(over ? { at: [bX('earth', hid.x), yF, comZ(C, 'earth', hid.x, hid.y) - 0.03], text: 'an old scar, ' + hid.D.toFixed(0) + ' km wide', sub: 'broken rock, nothing to see on top', side: 'b', colour: '#FFC59A' } : { at: [bX('earth', hid.x), bY(hid.y), comZ(C, 'earth', hid.x, hid.y)], text: 'a great crater was here', sub: 'draw the knife to it', side: 'r', colour: '#FFC59A' }); }
    G.labels(g, S, LB); if (done) G.handle(g, S, [CGX + CW / 2 + 0.05, yF, 0.06], 'knife4', { r: 13 }); G.handle(g, S, S.carry ? S.carry.at : [0, yF - 0.02, 0.09], 'throw', { r: 15 });
    const off = p.cover !== 'on', R = E.showing / Math.max(1, M.showing);
    K0.header(g, S.told && S.ta - S.told.at < 5 ? S.told.say : S.ta < 1.4 ? 'Two worlds, one shower of rocks: every hit falls on both, in the same place' : done ? (p.wear < 3 && E.showing > 40 ? (off ? 'With no wear and no air, the Earth is as battered as the Moon' : 'With nothing to wear it, the Earth keeps its craters: its air only stopped the small ones') : off ? (nar ? 'No air, the same hits, and still it is smooth' : 'No air to shield it, the same ' + fmtN(E.hits) + ' hits, and still the Earth is almost smooth') : (nar ? 'Hit alike: only the Moon kept its craters' : 'The same ' + fmtN(E.hits) + ' hits on each: the Moon kept its craters, the Earth wore its away')) : C.t < 600 ? (nar ? 'The great storm: most hits come early' : 'The great storm: most of the hits come in the first few hundred million years') : 'Now the hits are few, and only one world has an eraser',
      agoSay(C.t) + ' · Earth wears ' + p.wear + ' m in a million years' + (off ? ', no air' : '') + (nar ? ' · heights × 5' : ' · blocks 300 km wide, heights drawn 5 times too tall'));
  }

  /* ============================================================
     1 · AIM A ROCK FROM SPACE
     ============================================================ */
  const FB = { w: 1.50, d: 0.92, h: 0.34 }, HOLD = 1.6, BURSTR = 0.24, FALL = 1.1, ARC = 0.52, EVENTS = { none: null, helens: { say: 'Mount St Helens, 1980: the top 400 m slid off', sec: 600, m: 400 }, lava: { say: 'lava flow, 3 m thick in a week', sec: 604800, m: 3 }, ash: { say: 'ash fall, 10 cm in a day', sec: 86400, m: 0.1 } };                                   // seconds on the bench: the rock waits, then falls
  const mSay = v => v < 1 ? (100 * v).toFixed(0) + ' cm' : v < 1000 ? fmtN(Math.round(v)) + ' m' : v < 9950 ? (v / 1000).toFixed(2) + ' km' : (v / 1000).toFixed(1) + ' km';
  const secSay = t => t < 0.0095 ? (1000 * t).toFixed(1) + ' thousandths of a second' : t < 1 ? t.toFixed(2) + ' s' : t < 10 ? t.toFixed(1) + ' s' : t.toFixed(0) + ' s';
  const fasP = p => ({ angle: p.angle, size: p.size, speed: p.speed, kind: p.made, air: p.air === 'on' });
  const FAS = {}; const fasRun = p => { const q = fasP(p), k = JSON.stringify(q); return FAS[k] || (FAS[k] = M3.fst.run(q)); };
  function fasSetup(S) { S.F = fasRun(S.p); S.q = M3.fst.at(S.F, -9); S.te = -9; S.wt = 0; S.log = S.log || []; S.noted = false; }
  /* the clock of the picture: the first instant is slowed a thousand times, then it runs up to life speed and past it */
  function realOf(F, w) { const T = F.crater ? F.form : 3, k = w / 2.6; return w < 2.6 ? 0.075 * T * k * k * k : w < 13 ? T * (0.075 + 1.75 * Math.pow((w - 2.6) / 10.4, 1.35)) : T * (1.825 + 6 * Math.pow((w - 13) / 6, 1.6)); }
  function fasStep(S, dt) { const w = S.ta - HOLD - FALL; if (S.ta < HOLD) { S.te = -9; S.q = M3.fst.at(S.F, -9); return; } S.wt = Math.max(0, w); S.te = w < 0 ? w * 0.09 : realOf(S.F, Math.min(w, 22)); S.q = M3.fst.at(S.F, S.te); if (w > 12 && !S.noted) { S.noted = true; S.log.push([S.p.angle, S.F.crater ? S.F.ratio : 0]); if (S.log.length > 24) S.log.shift(); } }
  const sideOf = F => { const D = F.crater ? F.length : 0; const S = D * 2.7; return D <= 0 ? 6000 : S < 6000 ? Math.max(200, Math.ceil(S / 200) * 200) : Math.ceil(S / 1000) * 1000; };             // metres across the block
  const sideSay = v => v < 1000 ? v + ' m' : +(v / 1000).toFixed(1) + ' km';
  const pathAt = (a, r) => [-Math.cos(a) * r, 0, Math.sin(a) * r];
  function drawFast(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, F = S.F, q = S.q, side = sideOf(F), s = FB.w / side, nar = g.w < K0.NARROW, a = p.angle * Math.PI / 180, cy = -FB.d / 2 + p.knife / 100 * FB.d / 2;
    const sc = G.scene(S, 'fast' + nar, K => {
      const T = K.T, sky = K.sky({ elevation: 38, azimuth: 236, clouds: 0, haze: 0.4 }), back = A.backdrop(K, { top: '#BFD6E6', mid: '#8FB2CE', low: '#C9A987' }), land = A.impact(K, FB); sky.sun(38, 236); back.set(1);
      const head = K.group(), ball = A.rock(K, 'ore', { in: head, size: 0.5, seed: 4, dim: [1, 0.9, 0.85], round: 12, res: 256, detail: 24 }), hot = K.glow('#FFD9A0', 1, { in: head, alpha: 1 });
      const trail = K.mesh(new T.ConeGeometry(1, 1, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 0.5), new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, toneMapped: false, uniforms: { on: { value: 1 } }, vertexShader: 'varying float u; void main(){ u = position.z; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'precision highp float; varying float u; uniform float on; void main(){ float a = pow(1.0 - u, 1.6); gl_FragColor = vec4(mix(vec3(1.0, 0.45, 0.12), vec3(1.0, 0.95, 0.80), a) * a * on, 1.0); }' }), { cast: false, receive: false, order: 8 });
      const guide = K.swarm(26, 0.0032, 'glow', { seg: 8, m: { color: '#FFFFFF' }, cast: false }), flash = (() => { const f = K.glow('#FFF3D8', 1, { alpha: 1 }); f.material.depthTest = false; f.renderOrder = 9; return f; })(), clock = A.twoHands(K, { at: [0.56, -FB.d / 2 - 0.12, -0.335], r: 0.140 }), lamp = K.lamp('#FFC98A', 0, { at: [0, 0, 0.08], range: 2.2 });
      const twin = A.rock(K, 'ore', { size: 0.5, seed: 4, dim: [1, 0.9, 0.85], round: 12, res: 256, detail: 24 }), tape = K.box([1, 0.006, 0.0016], 'plastic', { m: { color: '#FFD23C', emissive: '#7A5A00', emissiveIntensity: 0.4 }, bevel: 0, cast: false }), ends = [0, 1].map(() => K.cyl(0.0028, 0.05, 'plastic', { m: { color: '#F04A2A' } })), pole = K.cyl(0.0022, 1, 'plastic', { m: { color: '#F04A2A' }, bevel: 0 });
      const blade = K.box([FB.w + 0.10, 0.004, 0.030], 'steel', { m: { roughness: 0.25 }, bevel: 0.001 });
      return st => {
        const F = st.F, q = st.q, s = FB.w / sideOf(F), kn = st.p.knife / 100, a = st.p.angle * Math.PI / 180, fall = clamp((st.ta - HOLD) / FALL, 0, 1), cy = -FB.d / 2 + kn * FB.d / 2; land.show(F, q, kn, st.ta, s);
        const rb = F.crater ? 0 : BURSTR, end = [-Math.cos(a) * rb, 0, Math.sin(a) * rb], bz = end[2], r = lerp(ARC, rb, fall * fall * (3 - 2 * fall) * 0.4 + fall * 0.6), pos = [-Math.cos(a) * r, 0, Math.sin(a) * r], live = fall < 1; head.visible = live; head.position.set(pos[0], 0, pos[2]);
        const sz = Math.max(0.007, F.size * s); ball.scale.setScalar(sz / 0.5); hot.visible = fall > 0.02; hot.scale.setScalar(Math.max(0.05, sz * 4) * (0.7 + 0.5 * fall)); trail.visible = live && fall > 0.02; if (trail.visible) { const u = new T.Vector3(-Math.cos(a), 0, Math.sin(a)); trail.position.set(pos[0], 0, pos[2]); trail.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), u); trail.scale.set(Math.max(0.006, sz * 0.8), Math.max(0.006, sz * 0.8), 0.05 + 0.38 * fall); }
        let n = 0; if (fall < 0.02) for (let i = 1; i < 26; i++) { const u = i / 26; guide.at(n++, -Math.cos(a) * ARC * u, 0, Math.sin(a) * ARC * u, 0.8 - 0.3 * u); } guide.done(n);
        const f = st.te > 0 ? q.flash * 1 + (F.crater ? 0.5 * Math.max(0, 1 - st.wt / 5) : 0) : 0; flash.visible = f > 0.01; flash.position.set(F.crater ? 0 : end[0], F.crater ? 0 : 0, F.crater ? 0.02 : bz); flash.scale.setScalar((0.18 + 0.62 * f) * clamp(0.5 + Math.cbrt(F.megatons) * 0.24, 0.5, 1.6)); flash.material.opacity = Math.min(1, f * 1.2); lamp.intensity = f * 1.6; lamp.position.set(flash.position.x, 0, flash.position.z + 0.10);
        const done = F.crater && (q.slump || 0) > 0.98, R = F.crater ? F.width / 2 * s : 0, L2 = F.crater ? F.length / 2 * s : 0; tape.visible = pole.visible = twin.visible = done; ends.forEach(e => { e.visible = done; }); if (done) { const zr = F.rim * s, yT = Math.max(0, cy) ; tape.scale.x = 2 * L2; tape.position.set(0, yT, zr + 0.024); ends.forEach((e, i) => e.position.set((i ? 1 : -1) * L2, yT, zr - 0.02)); const zb = land.zAt(0, 0, q, s); pole.position.set(0, yT, zb); pole.scale.z = zr + 0.024 - zb; twin.scale.setScalar(sz / 0.5); twin.position.set(-L2 * 1.0 - 0.10 - sz, Math.max(-0.16, cy + 0.03), sz * 0.6 + 0.004); }
        blade.position.set(0, cy - 0.004, 0.075 + (F.crater ? F.rim * s : 0)); blade.visible = done && st.p.knife < 30; clock.visible = !nar; clock.position.y = (st.cutHeld ? -FB.d / 2 : cy) - 0.12; const ev = EVENTS[st.p.other]; clock.show(st.te > 0 ? (F.crater ? Math.max(1, Math.min(st.te, F.form)) : 1) : 0, Math.max(1, st.ta), done && ev ? ev.sec : 0);
      };
    }, { radius: 1.0, focus: [0, 0, 0], env: 0.75, frame: [[-0.74, -0.46, -0.34], [0.74, 0.0, 0.50]], frameN: [[-0.70, -0.46, -0.34], [0.70, 0.0, 0.54]], view: { theta: -1.50, phi: 0.42 } });
    const cutV = p.knife >= 30 && F.crater && !S.cutHeld; sc.o.id = cutV ? 'fastcut' + Math.round(p.knife / 10) : 'fast'; sc.o.frame = sc.o.frameN = cutV ? [[-0.72, cy - 0.13, -0.33], [0.72, cy + 0.20, 0.08]] : [[-0.74, -0.46, -0.34], [0.74, 0.0, 0.50]]; sc.o.view = cutV ? { theta: -1.54, phi: 0.24 } : { theta: -1.50, phi: 0.42 };
    G.draw(g, S, sc, {});
    const LB = [], done = F.crater && (q.slump || 0) > 0.98, hp = [-Math.cos(a) * ARC, 0, Math.sin(a) * ARC], bp = [-Math.cos(a) * BURSTR, 0, Math.sin(a) * BURSTR], L2 = F.length / 2 * s, yT = Math.max(0, cy);
    const evn = EVENTS[p.other]; if (done && evn && !nar && p.knife < 30) LB.push({ at: [0.44, -FB.d / 2 - 0.13, -0.14], text: 'blue hand', sub: evn.say, side: 'l', colour: '#BFD6FF', r: 30 }); if (!F.crater && S.te > 0) LB.push({ at: bp, text: 'burst ' + mSay(Math.round(F.burst / 100) * 100) + ' up', sub: nar ? null : 'drawn much lower than it was', side: 'r', r: 40, colour: '#FFE3B0' }); if (S.ta < HOLD) LB.push({ at: hp, text: mSay(p.size) + ' of ' + p.made, sub: p.speed + ' km/s, ' + p.angle + '° above the ground', side: p.angle > 60 ? 'r' : 't' });
    if (done) { LB.push({ at: [L2 * 0.5, yT, F.rim * s + 0.024], text: (F.ratio > 1.02 ? mSay(F.length) + ' long, ' + mSay(F.width) + ' wide' : mSay(F.D) + ' across'), sub: nar ? null : fmtN(Math.round(F.width / p.size)) + ' times ' + (F.ratio > 1.02 ? 'as wide as' : 'wider than') + ' the rock', side: 't', colour: '#FFE08A' }, { at: [-L2 - 0.10 - Math.max(0.007, p.size * s), Math.max(-0.16, cy + 0.03), 0.01], text: 'what made it', sub: nar ? null : mSay(p.size), side: 't', r: 34 }); if (!nar) LB.push({ at: [0, yT, -F.depth * 0.5 * s], text: mSay(F.depth + F.rim * 0) + ' deep', side: 'r', r: 50 }); }
    if (done && p.knife > 30 && !nar) LB.push({ at: [-L2 * 0.25, cy, -F.below * s - F.lens * 0.5 * s], text: 'broken rock, no sign of the ' + p.made, side: 'b' }, { at: [L2 * 1.22, cy, F.rim * 0.62 * s], text: 'beds folded back, upside down', side: 'r', r: 50 });
    if (S.te > 0 && !done && F.crater && q.curtainTop > 40 && !nar) LB.push({ at: [q.curtainR * s * 0.98 * Math.min(1, 0.40 / (q.curtainTop * s)), 0, Math.min(0.40, q.curtainTop * s)], text: 'rock thrown out, ' + mSay(Math.round(q.curtainTop / 10) * 10) + ' high', side: 'r', r: 30 });
    if (S.ta < HOLD + 0.1 || ((done || !F.crater) && p.knife < 30)) { G.handle(g, S, hp, 'path', { r: 15 }); if (S.ta > HOLD + 1 && !nar) LB.push({ at: hp, text: 'aim again', side: p.angle > 60 ? 'r' : 't' }); } if (done) G.handle(g, S, [FB.w * 0.40, cy, F.rim * s + 0.045], 'cutF', { r: 13 }); G.labels(g, S, LB);
    const slow = S.te > 0 && S.wt > 0 && S.wt < 21.9 ? (() => { const r = (realOf(F, S.wt + 0.05) - realOf(F, S.wt - 0.05)) / 0.1; return r < 0.95 ? 'slowed ' + (1 / Math.max(r, 1e-4) > 20 ? fmtN(+(1 / Math.max(r, 1e-3)).toPrecision(1)) : (1 / r).toFixed(0 + (1 / r < 3 ? 1 : 0))) + ' times' : r < 1.3 ? 'life speed' : 'sped up ' + r.toFixed(r < 5 ? 1 : 0) + ' times'; })() : '';
    K0.header(g, S.ta < HOLD ? 'A rock from space, ' + mSay(p.size) + ' across. Aim it: what shape will the hole be?' : S.te <= 0 ? 'Down it comes, at ' + p.speed + ' km every second' : !F.crater ? 'It burst ' + mSay(Math.round(F.burst / 100) * 100) + ' up in the air: a flash, a blast, and no hole' : done ? (p.knife > 30 ? (nar ? 'Under it: a bowl of broken rock' : 'Under the hole: a bowl of broken rock, and beds folded back at the rim') : F.ratio > 1.15 ? 'So low a path makes a long hole: ' + F.ratio.toFixed(1) + ' times longer than wide' : (p.angle < 70 ? 'It came in slanting, at ' + p.angle + '°, yet the hole is round, ' : 'It came almost straight down, and the hole is round, ') + mSay(F.D) + ' across') : q.stage === 'contact' || S.wt < 1.6 ? 'It stops, and bursts: all its energy is let go in one place' : q.stage === 'opening' ? (nar ? 'The ground opens like a flower' : 'The burst pushes out every way at once: the ground opens like a flower') : 'The steep walls slide in, and the hole grows wider',
      (S.te > 0 ? secSay(S.te) + ' after the first touch' + (slow ? ' · ' + slow : '') : 'desert, ' + sideSay(side) + ' across') + (F.crater ? (nar ? ' · true heights' : ' · block ' + sideSay(side) + ' wide, heights true') : ' · ground to scale, the burst is not'));
  }

  /* ============================================================
     3 · COPY A CLIFF, THEN UNROLL IT
     ============================================================ */
  const LS = 0.150, CLX = -0.455, BXX = 0.115, BXW = 0.36, BXD = 0.22, BXH = 0.56, RBY = -0.300, RBW = 1.30, RBZ = 0.012, RBH = 0.072;     // scene units in a metre of rock; places on the bench
  const VALVES = [{ v: 'slide', name: 'SLIDE', c: '#E8C88A' }, { v: 'mud', name: 'CALM MUD', c: '#8A94A8' }, { v: 'ash', name: 'ASH', c: '#F2F2F0' }, { v: 'current', name: 'CURRENT', c: '#7CC8F0' }];
  const vx = i => BXX + (i - 1.5) * 0.098, VZ = BXH + 0.075;
  const PLAN = { two: [['slide', 1], ['mud', 10]], empty: [], cliff: M3.lay.CLIFF.reduce((o, l) => { if (l.kind === 'sand') o.push(['slide', l.cm / 100]); else if (l.kind === 'ash') o.push(['ash', l.cm]); else if (l.kind === 'mud') o.push(['mud', l.cm]); else o.push(['current', 6000]); return o; }, []) };
  const planOf = p => PLAN[p.begin] || [];
  /* the lab works the valves through a plan; after that they are the student's */
  function layDrive(L, p, plan, st, dt) {
    const j = plan[st.i]; if (!j) return null; const [k, a] = j;
    if (k === 'mud') { const l = L.layers[L.layers.length - 1], have = st.on && l && l.kind === 'mud' ? l.thick * 100 : 0; if (have >= a - 1e-6) { st.i++; st.on = false; return null; } st.on = true; const need = (a - have) * 10 / p.mudrate / M3.lay.LEAP; M3.lay.step(L, { mud: p.mudrate }, Math.min(dt, need + 1e-6)); if (need <= dt) { st.i++; st.on = false; } return 'mud'; }
    if (k === 'current') { if (!st.on) { st.on = true; st.left = a / M3.lay.LEAP; } const d = Math.min(dt, st.left); M3.lay.step(L, { current: 0.004 }, d); st.left -= d; if (st.left <= 1e-6) { st.i++; st.on = false; } return 'current'; }
    if (!st.on) { st.on = true; M3.lay.step(L, { [k]: a }, 0.001); } M3.lay.step(L, { [k]: a }, dt); if (!L.event) { M3.lay.step(L, {}, 0); st.i++; st.on = false; } return k;
  }
  function laySetup(S) { S.lay = M3.lay.start(); S.plan = { i: 0, on: false }; S.open = null; S.ribU = 0; S.hist = []; S.moves = 0; S.busy = false; S.drain = 0; }
  function layStep(S, dt) {
    const p = S.p, L = S.lay, plan = planOf(p); S.open = null; const want = S.plan.i < plan.length ? 0 : p.ribbon / 100; S.ribU += clamp(want - S.ribU, -dt * 0.45, dt * 0.45); S.drain += clamp((S.ribU > 0.001 || want > 0 ? 1 : 0) - S.drain, -dt * 1.2, dt * 1.2);
    if (S.ta < 0.8 || S.ribU > 0.001 || want > 0) return; const sp = p.begin === 'cliff' ? 2.2 : 1; if (p.valve !== 'none' && !L.event) S.plan.i = plan.length;
    if (S.plan.i < plan.length) { let left = dt * sp; while (left > 1e-6 && S.plan.i < plan.length) { const d = Math.min(0.05, left); S.open = layDrive(L, p, plan, S.plan, d) || S.open; left -= d; } }
    else if (p.valve !== 'none') { const v = p.valve; S.open = v; if (v === 'slide' || v === 'ash') { const a = v === 'slide' ? p.slide : p.ashcm; if (!S.busy) { S.busy = true; M3.lay.step(L, { [v]: a }, 0.001); } M3.lay.step(L, { [v]: a }, dt); if (!L.event) { M3.lay.step(L, {}, 0); S.busy = false; p.valve = 'none'; } } else M3.lay.step(L, v === 'mud' ? { mud: p.mudrate } : { current: p.flow / 100 }, dt); if (L.thick > 3.55) p.valve = 'none'; }
    else S.busy = false;
    const l = S.hist[S.hist.length - 1]; if (!l || L.thick !== l[1] || L.t > l[0] * 1.01) if (!l || L.watched - l[2] > 0.1) S.hist.push([L.t, L.thick, L.watched]);
  }
  const listOf = L => { const o = []; L.layers.forEach((l, i) => { o.push({ kind: l.kind, m: l.thick, bur: l.burrows, cut: i > 0 && (L.layers[i - 1].cut || l.t0 - L.layers[i - 1].t1 > 50) }); }); return o; };
  const cliffL = () => M3.lay.CLIFF.map(l => ({ kind: l.kind, m: l.cm / 100, bur: l.kind === 'mud' ? 1 : 0 }));
  const plural = (n, w) => fmtN(n) + ' ' + w + (n === 1 ? '' : 's');
  const yearSay = y => y < 2 / 365 ? plural(Math.max(1, Math.round(y * 8766)), 'hour') : y < 1 ? plural(Math.round(y * 365), 'day') : y < 1.5 ? '1 year' : fmtN(+y.toPrecision(y < 1000 ? 2 : 3)) + ' years';
  const KNAME = { sand: 'sand', mud: 'mud', ash: 'ash', gap: 'missing' };
  /* where every layer and gap lies: standing in the tank (u = 0), or laid along the bench, as long as the time it took (u = 1) */
  function stripOf(S) {
    const L = S.lay, R = M3.lay.ribbon(L), o = []; let x = -RBW / 2, z = 0; const u = S.ribU; R.forEach((r, k) => { const wd = r.share * RBW, th = r.kind === 'gap' ? 0.004 : r.thick * LS, l = r.kind === 'gap' ? null : L.layers[r.i], n = Math.max(1, R.length), v = clamp(u * 1.6 - 0.6 * k / n, 0, 1), e = v * v * (3 - 2 * v), arc = Math.sin(Math.PI * e) * 0.05; const a = { x0: BXX - BXW / 2, x1: BXX + BXW / 2, z0: z, z1: z + th }; o.push({ kind: r.kind, years: r.years, share: r.share, bur: l ? l.burrows : 0, y: lerp(-BXD / 2 - 0.02, RBY, e), d: lerp(0.03, 0.07, e), x0: lerp(a.x0, x, e), x1: lerp(a.x1, x + Math.max(wd, r.kind === 'gap' || r.kind === 'mud' ? 0.0010 : 0.0040), e), z0: lerp(a.z0, RBZ, e) + arc, z1: lerp(a.z1, RBZ + RBH, e) + arc, e }); x += wd; if (r.kind !== 'gap') z += th; }); return o;
  }
  function drawLayers(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, L = S.lay, nar = g.w < K0.NARROW, top = L.top, mt = M3.lay.match(L);
    const sc = G.scene(S, 'layers', K => {
      const T = K.T; K.lab({ w: 1.75, d: 0.95, top: 'slate', room: 0.7 }); const cl = A.bedCliff(K, { w: 0.34, d: 0.16, s: LS, layers: cliffL(), at: [CLX, 0.05, 0.014] }); K.box([0.40, 0.24, 0.014], 'wood', { at: [CLX, 0.03, 0.007], bevel: 0.003 }); void cl;
      const box = A.seaBox(K, { w: BXW, d: BXD, h: BXH, s: LS, at: [BXX, 0.0, 0.026] }), strip = A.timeStrip(K, 60);
      const tape = (x, y) => { const s = K.screen(0.026, 3.5 * LS, { at: [x, y, 0.026 + 1.75 * LS], rot: [Math.PI / 2, 0, 0], px: 96, lit: false }); s.paint('t', (c, w, h) => { c.fillStyle = '#FFD23C'; c.fillRect(0, 0, w, h); c.fillStyle = '#1B2430'; for (let i = 0; i <= 35; i++) { const Y = h - i / 35 * h; c.fillRect(0, Y - 2, i % 5 ? w * 0.28 : w * 0.5, 4); if (i % 10 === 0 && i) { c.font = '700 44px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillText(i / 10 + ' m', w * 0.98, Y + 26); } } }); }; tape(CLX + 0.195, -0.045); tape(BXX - BXW / 2 - 0.030, -BXD / 2 - 0.004);
      // the four valves, on a rail over the water
      K.rod([BXX - 0.22, 0, VZ - 0.030], [BXX + 0.22, 0, VZ - 0.030], 0.0075, 'brass'); [-1, 1].forEach(q => K.rod([BXX + q * 0.205, 0.0, 0.02 + BXH], [BXX + q * 0.205, 0, VZ - 0.030], 0.005, 'steel')); const wh = VALVES.map((v, i) => { const x = vx(i); K.cyl(0.010, 0.05, 'brass', { at: [x, 0, BXH - 0.006] }); const h = K.group({ at: [x, -0.030, VZ - 0.030] }); K.mesh(new T.TorusGeometry(0.0215, 0.0040, 10, 40).rotateX(Math.PI / 2), 'gloss', { in: h, m: { color: v.c, roughness: 0.35 } }); [0, 1, 2].forEach(k => { const a = k * Math.PI / 3; K.rod([Math.cos(a) * 0.020, 0, Math.sin(a) * 0.020], [-Math.cos(a) * 0.020, 0, -Math.sin(a) * 0.020], 0.0022, 'chrome', { in: h }); }); K.rod([x, -0.030, VZ - 0.030], [x, 0, VZ - 0.030], 0.004, 'chrome'); return h; });
      A.card(K, 0.400, 0.028, (x, w, h) => { VALVES.forEach((v, i) => { x.fillStyle = '#17212E'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + h * 0.62 + 'px "IBM Plex Sans",sans-serif'; x.fillText(v.name, w * (0.5 + (i - 1.5) * 0.245), h * 0.54, w * 0.235); }); }, { at: [BXX, -0.032, VZ + 0.022], px: 1600 });
      const yr = K.meter('YEARS GONE BY', { at: [0.50, 0.02, 0.130], w: 0.250, h: 0.110 }), mm = K.meter('COPY FITS THE CLIFF, %', { at: [0.50, 0.04, 0.256], w: 0.250, h: 0.110 }); K.box([0.27, 0.12, 0.130], 'wood', { at: [0.50, 0.05, 0.065], bevel: 0.004, m: { color: '#7A5A40' } });
      const tray = K.box([RBW + 0.04, 0.10, 0.008], 'steel', { at: [0, RBY, 0.004], bevel: 0.002, m: { roughness: 0.4 } }); const hd = K.box([0.05, 0.03, 0.03], 'gloss', { at: [0, RBY - 0.062, 0.02], m: { color: '#F2A63A' }, bevel: 0.006 }); void tray;
      return s => { const L = s.lay, e = L.event, f = e ? clamp(e.h / e.all, 0, 1) : 0, laid = s.ribU > 0.001; box.show(laid ? [] : listOf(L), { sea: 1 - s.drain, v: s.open, t: s.ta, f: Math.pow(f, 0.4) }); strip.visible = laid; if (laid) strip.lay(stripOf(s).map(q => Object.assign(q, { z0: q.z0 + 0.026 * (1 - q.e), z1: q.z1 + 0.026 * (1 - q.e) })), LS); wh.forEach((h, i) => { const on = s.open === VALVES[i].v; h.rotation.y = on ? s.ta * 1.4 : 0; h.scale.setScalar(on ? 1.18 : 1); }); yr.show(L.t < 1 ? L.t.toFixed(3) : fmtN(Math.round(L.t)), '', '#FFD36B'); mm.show(L.layers.length ? M3.lay.match(L).toFixed(0) : '–', '', '#7CF0B0'); hd.position.x = lerp(-RBW / 2, RBW / 2, s.p.ribbon / 100); };
    }, { radius: 0.85, focus: [0, 0, 0.28], env: 0.68, key: 2.6, frame: [[-0.66, -0.36, 0.0], [0.66, 0.0, 0.68]], view: { theta: -1.55, phi: 0.22 } });
    G.draw(g, S, sc, { bg: '#141A24' });
    const LB = [], st = S.ribU > 0.001 ? stripOf(S) : null; LB.push({ at: [CLX, -0.05, 3.05 * LS], text: 'the real cliff', sub: nar ? null : 'copy it, layer by layer', side: 't' });
    if (st) { const big = st.slice().sort((a, b) => b.years - a.years).slice(0, nar ? 2 : 4), thick = L.layers.length ? st.filter(q => q.kind !== 'gap').sort((a, b) => (L.layers[0], 0) || 0) : []; void thick; big.forEach((q, i) => { if (q.e > 0.9 && q.share > 0.04) LB.push({ at: [(q.x0 + q.x1) / 2, RBY - 0.035, RBZ + RBH], text: q.kind === 'gap' ? 'time with no rock' : KNAME[q.kind], sub: yearSay(q.years), side: 't', r: 24 + 26 * (i % 2), colour: q.kind === 'gap' ? '#FF9A8A' : '#C9D8F0' }); }); const sd = st.filter(q => q.kind === 'sand' && q.e > 0.9).sort((a, b) => b.z1 - a.z1)[0]; if (sd) LB.push({ at: [(sd.x0 + sd.x1) / 2, RBY - 0.035, RBZ], text: 'the sand: ' + yearSay(sd.years), side: 'b', colour: '#F0D28C', r: 16 }); }
    else if (top && !nar) { let z = 0; const m = L.layers.length; L.layers.forEach((l, i) => { const h = l.thick * LS; if (i >= m - 3 && l.thick > 0.004) LB.push({ at: [BXX + BXW / 2, -BXD / 2, 0.026 + z + h / 2], text: (l.thick * 100).toFixed(l.thick < 0.095 ? 1 : 0) + ' cm of ' + KNAME[l.kind], sub: yearSay(l.t1 - l.t0), side: 'r', r: 16, colour: l.kind === 'sand' ? '#F0D28C' : l.kind === 'mud' ? '#B8C2D8' : '#FFFFFF' }); z += h; }); }
    G.labels(g, S, LB); if (S.ribU < 0.001) VALVES.forEach((v, i) => G.handle(g, S, [vx(i), -0.034, VZ - 0.030], 'valve-' + v.v, { r: nar ? 9 : 14 })); if (L.layers.length && S.plan.i >= planOf(p).length) G.handle(g, S, [lerp(-RBW / 2, RBW / 2, p.ribbon / 100), RBY - 0.066, 0.024], 'ribbon', { r: 13 });
    const lg = M3.lay.longest(L), R = M3.lay.ribbon(L), gap = R.filter(q => q.kind === 'gap').reduce((a, q) => a + q.share, 0), fast = R.filter(q => q.kind === 'sand' || q.kind === 'ash').reduce((a, q) => a + q.share, 0);
    K0.header(g, S.ribU > 0.6 ? (lg && lg.kind === 'mud' && fast < 0.05 ? (nar ? 'As time: ' : 'As long as the time it took: ') + (nar ? (gap > 0.5 ? 'most of it left no rock' : 'mud fills it, sand is a thread') : gap > 0.5 ? 'most of the time left no rock at all' : 'the thin mud fills the line, the thick sand is a thread') : 'As long as the time it took: ' + (lg ? 'most of it is ' + KNAME[lg.kind] : '')) : S.ta < 0.8 ? 'An empty sea floor. The cliff beside it is 3 m tall: how long did it take?' : S.open === 'slide' ? 'An underwater slide: a tumbling cloud, coarse grains down first' : S.open === 'mud' ? 'Calm water: single flakes of mud, ' + p.mudrate + ' mm in a year' : S.open === 'ash' ? 'Ash from a far volcano sinks through the sea' : S.open === 'current' ? 'A current: it takes, and leaves no record of what it took' : L.layers.length ? (mt > 92 ? 'Your sea floor matches the cliff: ' + mt.toFixed(0) + ' %' : 'The valves are yours: make the next layer, or pull the time ribbon') : 'Open a valve',
      yearSay(L.t) + ' so far · ' + (100 * L.thick).toFixed(0) + ' cm of rock' + (S.open && S.ribU < 0.001 ? ' · one second here is ' + yearSay(Math.max(L.perSecond, 1 / 8766)) : '') + (nar ? '' : ' · true scale; grains drawn larger'));
  }

  /* ============================================================
     5 · SIX HOLES IN MICHIGAN
     ============================================================ */
  const RBX = [-440, 460, -350, 330], RW = 1.46, REX = 20, RS = RW / 900, RD = 680 * RS, RZK = RS / 1000 * REX, GROW = 2.6;
  const kX = x => (x - 10) * RS, kY = y => (y + 10) * RS, kZ = m => (m - 190) * RZK;
  const holesOf = p => String(p.holes || '').split(';').map(q => q.split(',').map(Number)).filter(q => q.length === 2 && isFinite(q[0]) && isFinite(q[1])).slice(0, 6);
  const FOLLOW = { reefLime: 'the limestone and black shale', salt: 'the salt', niagara: 'the ledge rock', oldSand: 'the old sandstone' }, uIdx = k => M3.scl.UNITS.findIndex(u => u.key === k);
  function sclSetup(S) { S.cores = []; S.lidU = 0; S.pos = null; S.sync = ''; sclSync(S, true); S.known = null; }
  function sclSync(S, first) { const p = S.p, H = holesOf(p), key = p.holes + '|' + p.reach; if (S.sync === key) return; S.sync = key; const old = S.cores || []; S.cores = H.map(([x, y], i) => { const o = old.find(c => c.x === x && c.y === y && c.reach === p.reach); return o || { x, y, reach: p.reach, D: M3.scl.drill(x, y, p.reach * 1000), at: S.ta + (first ? 0.8 + i * 1.1 : 0) }; }); }
  function sclStep(S, dt) { sclSync(S); const want = S.p.lid / 100; S.lidU += clamp(want - S.lidU, -dt * 0.4, dt * 0.4); }
  const metAt = (c, k) => { const q = c.D.column.find(r => r.key === k); return q && q.from > 0.5 ? q.z1 : null; };
  const marks = (S, k) => S.cores.filter(c => S.ta - c.at > GROW && metAt(c, k) != null).map(c => ({ x: c.x, y: c.y, z: metAt(c, k) })).concat(k === 'niagara' ? [M3.scl.FROM['Door County, Wisconsin'], M3.scl.FROM['Niagara Falls']].map(q => ({ x: q[0], y: q[1], z: 190 })) : []);
  const sclScore = S => M3.scl.score(marks(S, S.p.follow), S.p.follow);
  const LENS = { x: -0.60, r: 0.150, h: 0.33 }, wideOf = z => 10 * Math.pow(10, z / 100 * 4.84), exagOf = m => m < 2000 ? 1 : Math.min(20, Math.pow(m / 2000, 0.72));            // metres across the lens; how many times too tall it draws them
  const wideSay = m => m < 1000 ? (m < 100 ? m.toFixed(0) : (Math.round(m / 10) * 10)) + ' m' : m < 10000 ? (m / 1000).toFixed(1) + ' km' : fmtN(Math.round(m / 1000)) + ' km';
  function drawScale(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, nar = g.w < K0.NARROW, fk = p.follow, fU = uIdx(fk), door = M3.scl.FROM['Door County, Wisconsin'], fall = M3.scl.FROM['Niagara Falls'];
    const sc = G.scene(S, 'scale', K => {
      const T = K.T, sky = K.sky({ elevation: 40, azimuth: 225, clouds: 0, haze: 0.5 }), back = A.backdrop(K, {}); sky.sun(40, 225); back.set(1);
      const R = A.region(K, { box: RBX, w: RW, ex: REX, scl: M3.scl }), cores = Array.from({ length: 6 }, () => { const q = K.group(); const seg = M3.scl.UNITS.map(u => K.cyl(0.0125, 1, 'glow', { in: q, bevel: 0, m: { color: A.UCOL[u.key] } })); const rig = K.group({ in: q }); [0, 1, 2].forEach(i => { const a = i / 3 * TAU; K.rod([Math.cos(a) * 0.020, Math.sin(a) * 0.020, 0], [0, 0, 0.060], 0.0016, 'steel', { in: rig }); }); K.cyl(0.0045, 0.012, 'gloss', { in: rig, at: [0, 0, 0.056], m: { color: '#F2A63A' } }); return { q, seg, rig }; });
      const pins = [door, fall].map((q, i) => { const n = K.group({ at: [kX(q[0]), kY(q[1]), 0] }); K.cyl(0.0022, 0.050, 'chrome', { in: n }); K.sphere(0.0075, 'gloss', { in: n, at: [0, 0, 0.052], m: { color: '#E8743B' } }); void i; return n; });
      const blade = K.box([RW + 0.03, 0.0035, 0.006], 'gloss', { m: { color: '#FFD23C', emissive: '#7A5A00', emissiveIntensity: 0.5 }, bevel: 0, cast: false });
      const ledge = K.tube(M3.scl.LEDGE.map(q => { const [x, y] = M3.scl.xy(q[1], q[2]); return [clamp(kX(x), -RW / 2, RW / 2), clamp(kY(y), -RD / 2, RD / 2), 0.003]; }), 0.0026, 'glow', { closed: true, m: { color: '#FF8A48' } });
      return s => {
        const p = s.p, u = s.lidU, bare = u > 0.02, e = u * u * (3 - 2 * u); R.show({ peel: uIdx(p.follow), bare, lift: 0.004 + 0.10 * e, cut: s.p.slice / 100, clear: s.cores.length > 0, open: e }); pins.forEach(n => { n.position.z = 0.004 + 0.10 * e; }); ledge.position.z = 0.10 * e; blade.visible = !bare; blade.position.set(0, lerp(-RD / 2, RD / 2, p.slice / 100), 0.006); ledge.visible = p.follow === 'niagara';
        cores.forEach((c, i) => { const k = s.cores[i]; c.q.visible = !!k && s.ta >= k.at; if (!c.q.visible) return; c.q.position.set(kX(k.x), kY(k.y), 0); const f = clamp((s.ta - k.at) / GROW, 0, 1), deep = f * k.reach * 1000; c.seg.forEach((m, j) => { const r = k.D.column.find(v => v.key === M3.scl.UNITS[j].key); m.visible = !!r && r.from < deep; if (m.visible) { const a = kZ(r.z1), b = kZ(Math.max(r.z0, k.D.ground - deep)); m.scale.z = Math.max(1e-4, a - b); m.position.z = b; } }); c.rig.position.z = 0.006; c.rig.visible = !bare; });
        const M = marks(s, p.follow); R.net.visible = M.length >= 2 && (u < 0.5 || p.net === 'on'); const key = JSON.stringify(M); if (R.net.visible && R.nk !== key) { R.nk = key; R.drape(M3.scl.guess(M)); }
      };
    }, { radius: 1.0, focus: [0, 0, -0.05], env: 0.75, frame: [[-0.73, -0.57, -0.20], [0.73, 0.50, 0.10]], frameN: [[-0.78, -0.57, -0.20], [0.80, 0.45, 0.10]], view: { theta: -1.57, phi: 0.50 } });
    G.draw(g, S, sc, {});
    const LB = [], u = S.lidU, up = 0.10 * u * u * (3 - 2 * u), M = marks(S, fk), bare = u > 0.02, d0 = M3.scl.dip(door[0], door[1]); LB.push({ at: [kX(door[0]), kY(door[1]), 0.055 + up], text: nar ? 'Wisconsin' : 'cliff in Wisconsin', sub: nar ? null : 'the ledge, tilted ' + d0.deg.toFixed(1) + '°', side: 't', colour: '#FFC7A4' }, { at: [kX(fall[0]), kY(fall[1]), 0.055 + up], text: 'Niagara Falls', sub: nar ? null : 'the same ledge, ' + fmtN(Math.round(Math.hypot(door[0] - fall[0], door[1] - fall[1]) / 10) * 10) + ' km away', side: 't', colour: '#FFC7A4' });
    S.cores.forEach((c, i) => { if (S.ta - c.at < GROW) return; const z = metAt(c, fk); if (!bare) LB.push({ at: [kX(c.x) + 0.009, kY(c.y), z != null ? kZ(z) : kZ(c.D.ground - c.reach * 1000)], text: z != null ? fmtN(Math.round((c.D.ground - z) / 10) * 10) + ' m down' : 'not met', sub: nar ? null : z != null ? 'hole ' + (i + 1) : c.D.column.some(q => q.key === fk) ? 'it lies at the top here' : 'the hole ends at ' + c.reach + ' km', side: 'r', colour: z != null ? '#FFB487' : '#C9D4EA', r: 12 }); });
    G.labels(g, S, LB); const H = S.cores.length, rp = S.pos || [clamp(H < 6 ? [0, 95, -90, 20, -60, 90][H] : 0, -400, 420), [0, 60, -60, -150, 110, -110][H] || 0]; if (!bare && (H < 6 || S.pos)) { G.handle(g, S, [kX(rp[0]), kY(rp[1]), 0.02], 'drill', { r: 15 }); } G.handle(g, S, [RW / 2 + 0.03, -RD / 2, 0.01 + up], 'lid', { r: 13 }); if (bare) G.handle(g, S, [-RW / 2 - 0.02, -RD / 2 + p.slice / 100 * RD, 0.02], 'slice', { r: 12 });
    // the lens: one line of rock, at the width the student has turned to
    const L0 = lensPicture(S, g, nar); void L0;
    const sr = M.length > 2 && fk === 'niagara' ? sclScore(S) : null, deepest = S.cores.reduce((a, c) => { const z = metAt(c, fk); return z != null && S.ta - c.at > GROW ? Math.max(a, c.D.ground - z) : a; }, 0);
    K0.header(g, bare ? (u > 0.9 ? 'Michigan sits on a stack of bowls. ' + (sclScore(S) > 0 ? 'Your map was ' + sclScore(S).toFixed(0) + ' % right' : 'Your map was no better than level ground') : 'Lift the land off like a lid') : S.ta < 0.8 && H ? 'The same ledge of rock stands in Wisconsin and at Niagara. What lies between?' : !H ? (nar ? 'One ledge, two cliffs. Drill between them' : 'One ledge of rock, seen at two places nearly 700 km apart. Drill, and find it in between') : S.cores.some(c => S.ta - c.at < GROW) ? 'Drilling: each rock comes up in its own colour' : deepest > 1000 ? 'Here ' + FOLLOW[fk] + ' lies ' + fmtN(Math.round(deepest / 10) * 10) + ' m down' + (nar ? '' : ': the cliffs are the rim of a bowl') : deepest > 0 ? FOLLOW[fk][0].toUpperCase() + FOLLOW[fk].slice(1) + ' is ' + fmtN(Math.round(deepest / 10) * 10) + ' m down at the deepest so far' : 'No hole has met ' + FOLLOW[fk] + ' yet: try elsewhere, or deeper',
      H + ' of 6 holes' + (sr != null && !bare ? ' · the gold net is your guess' : '') + (nar ? ' · heights × 20' : ' · map 900 km wide, depths drawn 20 times too deep'));
  }
  /* drawn flat, over the stage: a round lens on the line from Wisconsin to Niagara Falls */
  function lensPicture(S, g, nar) {
    const x = g.ctx, p = S.p, wd = wideOf(p.zoom), ex = exagOf(wd), R = nar ? 41 : Math.min(96, g.w * 0.075), cx = nar ? g.w - R - 14 : R + 20, cy = nar ? g.h - R - 48 : 78 + R, a = M3.scl.FROM['Door County, Wisconsin'], b = M3.scl.FROM['Niagara Falls'], len = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1000, mid = lerp(0, len / 2, smooth(4.2, 5.75, Math.log10(wd))), at = m => { const f = m / len; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; }, near = Math.min(1, 40 / wd), k = 2 * R / wd, z0 = M3.scl.top('niagara', ...at(mid)), off = wd < 5e4 ? 0 : 0;
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, TAU); x.clip(); const sk = x.createLinearGradient(0, cy - R, 0, cy + R); sk.addColorStop(0, '#A9CDE6'); sk.addColorStop(1, '#DCEBF2'); x.fillStyle = sk; x.fillRect(cx - R, cy - R, 2 * R, 2 * R); const N = 60, UN = M3.scl.UNITS, base = cy + (wd > 1e5 ? -R * 0.35 : wd > 2000 ? -R * 0.1 : 0) + off, col = window.A3_7E.UCOL, line = (u, z) => { x.beginPath(); for (let i = 0; i <= N; i++) { const m = mid + (i / N - 0.5) * wd, q = at(m), y = base - (z(q, m) - z0) * k * ex; x[i ? 'lineTo' : 'moveTo'](cx - R + i / N * 2 * R, y); } x.lineTo(cx + R, cy + R); x.lineTo(cx - R, cy + R); x.closePath(); x.fillStyle = col[UN[u].key]; x.fill(); };
    if (wd > 700) { const gr = q => Math.min(M3.scl.ground(q[0], q[1]), 260); UN.forEach((un, u) => line(u, q => Math.min(gr(q), M3.scl.top(u, q[0], q[1])))); } else { const slope = -M3.scl.dip(a[0], a[1]).perKm / 1000; x.fillStyle = col.niagara; x.beginPath(); x.moveTo(cx - R, base - wd / 2 * -slope * k * 1 * -1); x.lineTo(cx + R, base + wd / 2 * -slope * k); x.lineTo(cx + R, cy + R); x.lineTo(cx - R, cy + R); x.fill(); x.strokeStyle = 'rgba(60,24,8,.55)'; const st = wd < 60 ? 0.6 : wd < 250 ? 3 : 12; for (let i = 1; i < 60; i++) { const y = base + i * st * k * (0.8 + 0.4 * ((i * 7) % 5) / 5); if (y > cy + R) break; x.lineWidth = Math.max(0.8, 0.10 * st * k); x.beginPath(); x.moveTo(cx - R, y - wd / 2 * -slope * k); x.lineTo(cx + R, y + wd / 2 * -slope * k); x.stroke(); } if (wd < 90) { const h = 1.7 * k, px = cx - R * 0.25, py = base + 1; x.fillStyle = '#1B2430'; x.beginPath(); x.arc(px, py - h * 0.90, h * 0.10, 0, TAU); x.fill(); x.fillRect(px - h * 0.09, py - h * 0.80, h * 0.18, h * 0.42); x.fillRect(px - h * 0.08, py - h * 0.42, h * 0.06, h * 0.42); x.fillRect(px + h * 0.02, py - h * 0.42, h * 0.06, h * 0.42); } }
    void near; x.restore(); x.save(); x.lineWidth = nar ? 4 : 6; x.strokeStyle = '#C9A050'; x.beginPath(); x.arc(cx, cy, R + 2, 0, TAU); x.stroke(); x.lineWidth = 1.2; x.strokeStyle = '#7A5A20'; x.beginPath(); x.arc(cx, cy, R + (nar ? 4.5 : 6), 0, TAU); x.stroke(); const T1 = wideSay(wd) + ' across', T2 = ex > 1.05 ? 'heights × ' + ex.toFixed(ex < 3 ? 1 : 0) : 'true shape'; x.font = '700 ' + (nar ? 10 : 13) + 'px "IBM Plex Sans",sans-serif'; const bw = Math.max(x.measureText(T1).width, x.measureText(T2).width) + 16, bh = nar ? 28 : 36, by = cy + R + (nar ? 8 : 12); x.fillStyle = 'rgba(12,17,27,.88)'; x.beginPath(); x.roundRect(cx - bw / 2, by, bw, bh, 6); x.fill(); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#FFFFFF'; x.fillText(T1, cx, by + bh * 0.30); x.fillStyle = '#FFD98A'; x.font = '600 ' + (nar ? 9 : 11.5) + 'px "IBM Plex Sans",sans-serif'; x.fillText(T2, cx, by + bh * 0.72); x.restore(); const an = Math.PI * (0.80 + 1.4 * p.zoom / 100), hx = cx + Math.cos(an) * (R + 3), hy = cy + Math.sin(an) * (R + 3); g.handle(hx, hy, nar ? 11 : 13, 'zoom'); x.save(); x.strokeStyle = '#FFD24A'; x.lineWidth = 2.5; x.fillStyle = 'rgba(255,210,74,.25)'; x.beginPath(); x.arc(hx, hy, nar ? 8 : 10, 0, TAU); x.fill(); x.stroke(); x.restore(); S.lens = [cx, cy, R]; return [cx, cy, R];
  }

  /* ============================================================
     2 · LIFT THE SEA FLOOR
     ============================================================ */
  const RB = { w: 1.50, d: 1.00, deep: 0.42, ex: 2 }, SKM = RB.w / 60, SHOLD = 1.6, SRUN = 24;
  const strokeOf = p => String(p.stroke || '').split(';').map(q => q.split(',').map(Number)).filter(q => q.length === 2 && isFinite(q[0]) && isFinite(q[1]));
  const SMAP = {}; const mapOf = p => { const k = p.stroke + '|' + p.wide; if (SMAP[k]) return SMAP[k]; let m = null; strokeOf(p).forEach(([x, y]) => { m = M3.slo.brush(x, y, p.wide, p.wide * 0.7, m); }); return (SMAP[k] = m || new Float64Array(M3.slo.N)); };
  const sloO = p => ({ lift: mapOf(p), rate: p.rate, rock: p.stone, rain: p.rain });
  function sloSetup(S) { S.slo = M3.slo.start({ shellDepth: p0(S).shells, rock: S.p.stone, rain: S.p.rain }); S.hist = [[0, S.slo.summit, 0, 0]]; S.first = null; S.gone = null; }
  const p0 = S => S.p;
  function sloStep(S, dt) {
    const p = S.p, Q = S.slo, end = p.my * 1e6; if (S.ta < SHOLD || Q.t >= end - 1) return; const o = sloO(p); let left = Math.min(dt * end / SRUN, end - Q.t); if (p.stop < p.my && Q.t >= p.stop * 1e6 - 1) o.rate = 0;
    while (left > 1) { const d = Math.min(20000, left); M3.slo.step(Q, o, d); left -= d; } if (S.first == null && Q.shellHigh != null) S.first = Q.t; const l = S.hist[S.hist.length - 1]; if (Q.t - l[0] > end / 160) S.hist.push([Q.t, Q.summit, Q.liftedTop, Q.wornTop]);
  }
  const SLE = {}; const sloEnd = p => { const k = JSON.stringify([p.stroke, p.wide, p.rate, p.stone, p.rain, p.shells, p.my, p.stop]); if (SLE[k]) return SLE[k]; const Q = M3.slo.start({ shellDepth: p.shells, rock: p.stone, rain: p.rain }), H = []; for (let t = 0; t < p.my * 1e6 - 1; t += 20000) { const o = sloO(p); if (p.stop < p.my && Q.t >= p.stop * 1e6 - 1) o.rate = 0; M3.slo.step(Q, o, 20000); if (Math.round(t / 20000) % 25 === 24) H.push(Q.summit); } return (SLE[k] = { top: Q.summit, H, max: Math.max(...H), half: H[Math.floor(H.length / 2)], shell: Q.summitShell, shellHigh: Q.shellHigh, wish: M3.slo.wish(Q) }); };
  function drawSlow(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_7E, Q = S.slo, nar = g.w < K0.NARROW, my = Q.t / 1e6;
    const sc = G.scene(S, 'slow' + nar, K => {
      const sky = K.sky({ elevation: 34, azimuth: 222, clouds: 0, haze: 0.45 }), back = A.backdrop(K, {}), R = A.range(K, Object.assign({ nx: M3.slo.NX, ny: M3.slo.NY }, RB)); sky.sun(34, 222); back.set(1);
      const clock = A.twoHands(K, { at: [0.60, -RB.d / 2 - 0.12, -0.43], r: 0.140 }); clock.visible = !nar; const up = K.arrow('#FF7A3A', 0.0075), dn = K.arrow('#6CC4FF', 0.0075), pole = K.cyl(0.0016, 0.085, 'chrome', {}), flag = K.box([0.045, 0.0012, 0.026], 'plastic', { m: { color: '#FFFFFF', emissive: '#666666' }, bevel: 0, cast: false });
      return s => { const Q = s.slo, u = clamp(1 - (s.ta - SHOLD - 0.6) / 2.5, 0, 1); clock.show(Q.t * 3.156e7, Math.max(1, s.ta), 0); R.show(Q, { map: s.paint || mapOf(s.p), glow: s.paint ? 1 : u, t: s.ta, wet: s.p.rain === 'dry' ? 0.35 : 1 }); const x = R.X(Q.x), y = R.Y(Q.y), z = R.Z(Q.summit), on = Q.t > 2e5 && Q.summit > 100; up.visible = on && Q.liftTop > 0.02; dn.visible = on && Q.wearTop > 0.02; const L = v => 0.11 * Math.sqrt(clamp(v, 0.05, 10) / 2); if (up.visible) up.set([x - 0.014, y, z + 0.008], [x - 0.014, y, z + 0.008 + L(Q.liftTop)]); if (dn.visible) dn.set([x + 0.014, y, z + 0.008 + L(Q.wearTop)], [x + 0.014, y, z + 0.008]);
        const f = Q.shellHigh != null; pole.visible = flag.visible = f; if (f) { let k0 = 0, b = -1e9; for (let k = 0; k < M3.slo.N; k++) if (Q.state[k] === 1 && Q.h[k] > b) { b = Q.h[k]; k0 = k; } const fx = R.X((k0 % 90 + 0.5) * 60 / 90), fy = R.Y((Math.floor(k0 / 90) + 0.5) * 40 / 60), fz = R.Z(b); pole.position.set(fx, fy, fz); flag.position.set(fx + 0.022, fy, fz + 0.072); s.flagAt = [fx, fy, fz + 0.085]; } };
    }, { radius: 1.0, focus: [0, 0, 0.05], env: 0.75, frame: [[-0.75, -0.50, -0.42], [0.75, 0.1, 0.30]], frameN: [[-0.75, -0.50, -0.42], [0.75, 0.1, 0.30]], view: { theta: -1.42, phi: 0.36 } });
    G.draw(g, S, sc, {});
    const LB = [], X = x => (x / 60 - 0.5) * RB.w, Y = y => (y / 40 - 0.5) * RB.d, Z = m => m / 1000 * SKM * RB.ex, kF = clamp(Math.floor(Q.x / 60 * 90), 0, 89), T0 = [X(Q.x), Y(Q.y), Z(Q.summit)], pts = strokeOf(p), c0 = pts[Math.floor(pts.length / 2)] || [30, 14], show = Q.shellHigh != null;
    if (S.ta < SHOLD + 1.2) { LB.push({ at: [X(c0[0]), Y(c0[1]), 0.01], text: 'the ground will be lifted here', sub: p.rate + ' mm every year', side: 't', colour: '#FFC27A', r: 26 }); }
    else if (Q.summit > 50) LB.push({ at: [T0[0], T0[1], T0[2] + 0.01], text: 'summit ' + fmtN(Math.round(Q.summit / 10) * 10) + ' m', sub: nar ? null : 'lifted ' + (Q.liftedTop / 1000).toFixed(1) + ' km, worn off ' + (Q.wornTop / 1000).toFixed(1) + ' km', side: 'l', r: 40 });
    const k52 = Math.floor(52 / 60 * 90), zs = Z(Q.base[5] + Q.lifted[5] - p.shells * 1000 - 150), low = zs < -RB.deep; LB.push({ at: [X(6), -RB.d / 2, Math.max(-RB.deep, zs)], text: nar ? 'shells' : low ? 'the shells lie below this block' : 'the bed of shells', sub: nar ? null : p.shells + ' km under the first sea floor', side: 't', r: 20 }); if (show && S.flagAt && my > 0.2) LB.push({ at: S.flagAt, text: 'sea shells, ' + fmtN(Math.round(Q.shellHigh / 10) * 10) + ' m up', side: 'r', colour: '#FFFFFF', r: 26 });
    G.labels(g, S, LB); G.handle(g, S, [X(c0[0]), Y(c0[1]), Math.max(0, Z(Q.h[clamp(Math.floor(c0[1] / 40 * 60), 0, 59) * 90 + clamp(Math.floor(c0[0] / 60 * 90), 0, 89)])) + 0.006], 'brush', { r: 15 }); G.handle(g, S, [X(52), -RB.d / 2 - 0.004, Math.max(-RB.deep, Z(Q.t < 1 ? -150 - p.shells * 1000 - 150 : Q.base[k52] + Q.lifted[k52] - p.shells * 1000 - 150))], 'shellD', { r: 13 });
    const E0 = Q.t >= p.my * 1e6 - 1 && p.stop >= p.my && p.rate > 0 ? sloEnd(p) : null, lev = E0 && E0.top <= 1.12 * E0.half, end = Q.t >= p.my * 1e6 - 1, slow = Q.t > 2.5e6 && Math.abs(Q.wearTop - Q.liftTop) < 0.25 * Math.max(0.05, Q.liftTop), off = p.stop < p.my && my >= p.stop;
    K0.header(g, S.ta < SHOLD ? (nar ? 'Shells lie ' + p.shells + ' km down. Where will they go?' : 'A shallow sea, with a bed of shells ' + p.shells + ' km under its floor. Lift it: where will the shells end up?') : Q.summit <= 0 ? (p.rate <= 0 ? 'Nothing lifts it: the sea floor stays a sea floor' : 'The sea floor is rising, ' + p.rate + ' mm a year: too slow to see') : off ? 'Nothing lifts it now, and rain goes on cutting: the summit sinks to ' + fmtN(Math.round(Q.summit / 10) * 10) + ' m' : end && p.rate > 0 ? (lev ? 'It rose ' + p.rate + ' mm every year, and stopped growing near ' + fmtN(Math.round(Q.summit / 100) * 100) + ' m' + (nar ? '' : Q.summitShell === 'showing' ? ', with sea shells on the summit' : Q.summitShell === 'worn away' ? '. Its shells were worn off long ago' : '. Its shells are still buried') : Q.summitShell === 'showing' ? 'Sea shells on the summit, ' + fmtN(Math.round(Q.summit / 10) * 10) + ' m up: this was a sea floor' : Q.summitShell === 'worn away' ? 'The summit had shells once: they were worn off, with ' + (Q.wornTop / 1000).toFixed(1) + ' km of rock' : 'The shells are still buried ' + ((p.shells * 1000 - Q.wornTop) / 1000).toFixed(1) + ' km under the summit') : slow ? 'It still rises ' + p.rate + ' mm a year, but it gets no higher: wear has caught up' : 'Out of the sea: streams cut in as the land climbs',
      (nar ? 'heights 2 times too tall · ' : '') + my.toFixed(my < 10 ? 1 : 0) + ' of ' + p.my + ' million years · lifted ' + Q.liftTop.toFixed(1) + ', worn ' + Q.wearTop.toFixed(1) + ' mm a year at the summit' + (nar ? '' : ' · block 60 km wide, heights drawn 2 times too tall'));
  }

  /* ============================================================
     THE LAB — set-ups, the clock, the hands
     ============================================================ */
  const SETUPS = [
    { value: 'fast', label: 'Aim a rock from space', teaches: ['E3.1'] },
    { value: 'slow', label: 'Lift the sea floor', teaches: ['E3.2'] },
    { value: 'layers', label: 'Copy a cliff', teaches: ['E3.3'] },
    { value: 'combine', label: 'One shower, two worlds', teaches: ['E3.4'] },
    { value: 'scale', label: 'Six holes in Michigan', teaches: ['E3.5'] }
  ];
  const STROKES = { range: '20,11;32,9;42,14', dome: '30,11', edge: '12,10;14,20;18,30', twin: '14,12;46,12' };
  const BASE = {
    setup: 'fast', angle: 30, size: 300, other: 'helens', speed: 17, made: 'iron', air: 'on', knife: 0,
    rate: 2, shells: 5, wide: 17, stroke: STROKES.range, stone: 'middling', rain: 'middling', my: 10, stop: 20,
    begin: 'two', valve: 'none', slide: 1, ashcm: 6, mudrate: 0.05, flow: 50, ribbon: 0,
    wear: 50, cover: 'off', knife4: 0, tool: 'rock', throwkm: 5,
    holes: '', reach: 4, follow: 'niagara', lid: 0, zoom: 0, net: 'off', slice: 49
  };
  const preset = o => Object.assign({}, BASE, o);
  const START = { fast: fasSetup, slow: sloSetup, layers: laySetup, combine: comSetup, scale: sclSetup }, STEP = { fast: fasStep, slow: sloStep, layers: layStep, combine: comStep, scale: sclStep };
  function setup(S) { if (!S.cam) S.cam = Camera({ theta: -1.57, phi: 0.2, dist: 2, fov: 0.62 }); S.ta = 0; START[S.p.setup](S); }
  function step(S, dt) { S.ta += dt; STEP[S.p.setup](S, dt); }
  function drawStage(S, g) { ({ fast: drawFast, slow: drawSlow, layers: drawLayers, combine: drawCombine, scale: drawScale })[S.p.setup](S, g); }
  const is = v => S => S.p.setup === v, r1 = v => Math.round(v * 10) / 10;

  function onDrag(S, e) {
    const p = S.p, id = e.id, mv = e.phase === 'move', set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } };
    if (e.phase === 'start') { S.moved = 0; } else if (mv) S.moved = (S.moved || 0) + Math.abs(e.dx) + Math.abs(e.dy); const click = e.phase === 'end' && (S.moved || 0) <= 5;
    if (id === 'path') { if (!mv) return; const a = onPlane(S, [0, 0, 0], [1, 0, 0], [0, 0, 1], e); set('angle', clamp(Math.round(Math.atan2(Math.max(0.001, a[1]), -a[0]) * 180 / Math.PI), 5, 90)); return; }
    if (id === 'cutF') { S.cutHeld = e.phase !== 'end'; if (!mv) return; const z = S.F.rim * FB.w / sideOf(S.F) + 0.045, x = FB.w * 0.40; p.knife = Math.round(along(S, [x, -FB.d / 2, z], [x, 0, z], e) * 20) * 5; return; }
    if (id === 'brush') {
      if (e.phase === 'start') { S.pts = []; return; } if (mv) { const a = onPlane(S, [0, 0, 0], [1, 0, 0], [0, 1, 0], e), x = clamp(Math.round((a[0] / RB.w + 0.5) * 60), 2, 58), y = clamp(Math.round((a[1] / RB.d + 0.5) * 40), 2, 38), l = S.pts[S.pts.length - 1]; if (S.moved > 5 && S.pts.length < 9 && (!l || Math.hypot(x - l[0], y - l[1]) >= 5)) { S.pts.push([x, y]); S.paint = M3.slo.brush(x, y, p.wide, p.wide * 0.7, S.paint ? Float64Array.from(S.paint) : null); } return; }
      S.paint = null; if (S.pts && S.pts.length) { p.stroke = S.pts.map(q => q.join(',')).join(';'); setup(S); } S.pts = null; return;
    }
    if (id === 'shellD') { if (!mv) return; const x = (52 / 60 - 0.5) * RB.w, z = d => (-0.15 - d - 0.15) * SKM * RB.ex; set('shells', Math.round(along(S, [x, -RB.d / 2, z(0)], [x, -RB.d / 2, z(10)], e) * 50) / 5); return; }
    if (id.startsWith('valve-')) { if (e.phase !== 'start') return; const v = id.slice(6); S.plan.i = planOf(p).length; if (S.lay.event && !S.busy) { while (S.lay.event) M3.lay.step(S.lay, { [S.lay.event.kind === 'sand' ? 'slide' : 'ash']: 1 }, 0.1); M3.lay.step(S.lay, {}, 0); } if (S.busy) return; p.valve = p.valve === v ? 'none' : v; S.moves++; return; }
    if (id === 'ribbon') { if (!mv) return; p.ribbon = Math.round(along(S, [-RBW / 2, RBY - 0.066, 0.024], [RBW / 2, RBY - 0.066, 0.024], e) * 20) * 5; return; }
    if (id === 'knife4') { if (!mv) return; const x = CGX + CW / 2 + 0.05; p.knife4 = Math.round(clamp(along(S, [x, -CW / 2, 0.06], [x, CW / 2, 0.06], e) / 0.85, 0, 1) * 50) * 2; return; }
    if (id === 'throw') {
      if (e.phase === 'start') { S.carry = { at: [0, -CW / 2 - 0.02, 0.09] }; return; } const a = onPlane(S, [0, 0, 0.03], [1, 0, 0], [0, 1, 0], e), k = a[0] < 0 ? 'moon' : 'earth', x = ((a[0] - bx(k)) / CW + 0.5) * 300, y = (a[1] / CW + 0.5) * 300, over = x > 2 && x < 298 && y > p.knife4 / 100 * 255 && y < 298; if (mv) { S.carry = { at: [a[0], a[1], 0.10], over, k, x, y }; return; }
      const q = S.carry; S.carry = null; if (!q || !q.over || S.ta < 1.4) return;
      if (p.tool === 'rock') { const r = M3.com.throwRock(S.com, { x: q.x, y: q.y, size: p.throwkm }); S.com.recent.forEach(v => { v.seen = v.seen || false; }); S.told = { at: S.ta, say: 'Your rock, ' + p.throwkm + ' km across: a hole ' + r.moon.toFixed(0) + ' km wide on the Moon, ' + r.earth.toFixed(0) + ' km on the Earth' }; }
      else { M3.com.flood(S.com, q.k, { x: q.x, y: q.y, r: 45, thick: 150 }); S.told = { at: S.ta, say: 'Lava floods the low ground on the ' + (q.k === 'moon' ? 'Moon: a dark, smooth plain' : 'Earth, and buries the holes there') }; } S.hist.push([S.com.t, S.com.moon.showing, S.com.earth.showing, S.com.earth.hits]); return;
    }
    if (id === 'drill') { const a = onPlane(S, [0, 0, 0], [1, 0, 0], [0, 1, 0], e), x = clamp(Math.round(a[0] / RS + 10), -430, 450), y = clamp(Math.round(a[1] / RS - 10), -340, 320); if (e.phase !== 'end') { if ((S.moved || 0) > 5) S.pos = [x, y]; return; } const H = holesOf(p), q = S.pos || (click ? null : [x, y]); S.pos = null; if (H.length < 6) { const t = q || (() => { const c = [clamp([0, 95, -90, 20, -60, 90][H.length], -400, 420), [0, 60, -60, -150, 110, -110][H.length]]; return c; })(); p.holes = H.concat([t]).map(v => v.join(',')).join(';'); } return; }
    if (id === 'lid') { if (click) { p.lid = p.lid > 50 ? 0 : 100; return; } if (mv) p.lid = clamp(Math.round((p.lid - e.dy * 0.9) / 5) * 5 + (e.dy < -1 ? 5 : e.dy > 1 ? -5 : 0), 0, 100); return; }
    if (id === 'slice') { if (!mv) return; p.slice = Math.round(along(S, [-RW / 2, -RD / 2, 0.02], [-RW / 2, RD / 2, 0.02], e) * 100); p.slice = clamp(p.slice, 0, 90); return; }
    if (id === 'zoom') { if (!mv || !S.lens) return; let a = Math.atan2(e.y - S.lens[1], e.x - S.lens[0]) / Math.PI; if (a < 0.5) a += 2; p.zoom = clamp(Math.round((a - 0.80) / 1.4 * 100), 0, 100); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }

  /* ============================================================
     THE GRAPHS
     ============================================================ */
  const RAT = {}; const ratioCurve = p => { const k = [p.size, p.speed, p.made, p.air].join(); if (RAT[k]) return RAT[k]; const o = []; for (let a = 5; a <= 90; a += a < 20 ? 1 : 5) { const F = fasRun(Object.assign({}, p, { angle: a })); o.push([a, F.crater ? F.ratio : null]); } return (RAT[k] = o); };
  const SZC = {}; const sizeOf = p => { const k = [p.angle, p.speed, p.made, p.air].join(); if (SZC[k]) return SZC[k]; const o = []; for (let e = 0; e <= 2.48; e += 0.08) { const F = fasRun(Object.assign({}, p, { size: Math.pow(10, e) })); o.push([e, F.crater ? Math.log10(F.D) : null]); } return (SZC[k] = o); };
  const pieces = (P, L, c, w) => { let r = []; L.forEach(q => { if (q[1] == null) { if (r.length) P.line(r, c, w); r = []; } else r.push(q); }); if (r.length) P.line(r, c, w); };
  function plot1(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'fast') { const P = g.Plot({ xmin: 0, xmax: 90, ymin: 0.9, ymax: 2.1, xlabel: 'path, degrees above the ground', ylabel: 'length ÷ width', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => { P.hline(1, 'rgba(255,214,107,.6)', [4, 3]); P.tag(88, 1, 'a round hole', '#FFD66B', 'right', -9); if (S.noted) pieces(P, ratioCurve(p), '#FFB08A', 2.4); else P.tag(45, 1.6, 'the line shows when the hole is made', '#A9B6D3', 'center', 0); S.log.forEach(q => { if (q[1] > 0) P.dot(q[0], q[1], 4.5, '#FFFFFF', '#0B0F18'); else P.tag(q[0], 0.95, '×', '#8FD0FF', 'center', 0); }); if (S.log.some(q => !(q[1] > 0))) P.tag(4, 2.0, '×: it burst in the air, no hole', '#8FD0FF', 'left', 0); }); return; }
    if (p.setup === 'slow') { const H = S.hist, ym = Math.max(3000, ...H.map(q => q[1])) * 1.15, Kk = K.plotKey(g, [{ c: '#FFB08A', label: 'the summit' }, { c: '#8FA8D8', label: 'if nothing wore it' }]), P = g.Plot({ xmin: 0, xmax: p.my, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'million years', ylabel: 'metres above the sea', xfmt: v => +v.toFixed(1) + '', yfmt: v => fmtN(v) }).frame(); P.clip(() => { P.line([[0, -150], [p.my, p.rate * p.my * 1000 - 150]], 'rgba(143,168,216,.8)', 1.8, [5, 4]); P.line(H.map(q => [q[0] / 1e6, q[1]]), '#FFB08A', 2.8); if (p.stop < p.my) { P.vline(p.stop, '#FFD66B', [3, 3]); P.tag(p.stop, ym * 0.92, 'lift stops', '#FFD66B', 'left', 0); } }); Kk.draw(P); return; }
    if (p.setup === 'layers') { const H = S.hist, xm = Math.max(1000, S.lay.t) * 1.05, ym = Math.max(120, S.lay.thick * 110), P = g.Plot({ xmin: 0, xmax: xm, ymin: 0, ymax: ym, xlabel: 'years', ylabel: 'rock laid down, cm', xfmt: v => fmtN(Math.round(v)), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(H.map(q => [q[0], q[1] * 100]).concat([[S.lay.t, S.lay.thick * 100]]), '#F0D28C', 2.6); P.tag(xm * 0.03, ym * 0.93, 'upright: fast · flat: slow', '#A9B6D3', 'left', 0); }); return; }
    if (p.setup === 'combine') { const H = S.hist, ym = Math.max(500, ...H.map(q => Math.max(q[1], q[2]))) * 1.1, Kk = K.plotKey(g, [{ c: '#E4E8F0', label: 'Moon' }, { c: '#8FE0A8', label: 'Earth' }]), P = g.Plot({ xmin: 0, xmax: 4, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'billions of years from the start', ylabel: 'craters in view', xfmt: v => v.toFixed(0), yfmt: v => fmtN(v) }).frame(); P.clip(() => { P.line(H.map(q => [q[0] / 1000, q[1]]), '#E4E8F0', 2.6); P.line(H.map(q => [q[0] / 1000, q[2]]), '#8FE0A8', 2.6); }); Kk.draw(P); return; }
    const C = S.cores.filter(c => S.ta - c.at > GROW), k = p.follow, bare = S.lidU > 0.6, P = g.Plot({ xmin: 0, xmax: 420, ymin: -4600, ymax: 300, xlabel: 'km from the middle of Michigan', ylabel: 'metres below the ground', xfmt: v => v.toFixed(0), yfmt: v => fmtN(Math.abs(v)) }).frame(); P.clip(() => { if (bare) { const o = []; for (let r = 0; r <= 262; r += 6) { const a = -0.21, x = -r * Math.cos(-0.483), y = r * Math.sin(0.483); void a; o.push([r, Math.min(0, M3.scl.top(k, x, y) - 190)]); } P.line(o, A3C(k), 2.6); P.tag(150, -3900, 'the line: towards Wisconsin', '#A9B6D3', 'left', 0); } C.forEach((c, i) => { const z = metAt(c, k), r = Math.hypot(c.x, c.y); if (z != null) { P.dot(r, z - c.D.ground, 5, '#FFFFFF', '#0B0F18'); P.tag(r, z - c.D.ground, 'hole ' + (i + 1), '#FFFFFF', 'left', -9); } }); if (!C.length) P.tag(210, -2200, 'each hole puts a dot here', '#A9B6D3', 'center', 0); });
  }
  const A3C = k => ({ reefLime: '#8FB8CE', salt: '#F0E6D4', niagara: '#FF8A50', oldSand: '#E4CB8C' })[k] || '#FF8A50';
  function plot2(S, g) {
    const p = S.p, K = kit();
    if (p.setup === 'fast') { const TX = [[0, '1 m'], [1, '10 m'], [2, '100 m']], TY = [[0, '1 m'], [1, '10 m'], [2, '100 m'], [3, '1 km'], [4, '10 km']], P = g.Plot({ xmin: 0, xmax: 2.52, ymin: 0, ymax: 4.1, xticks: TX.map(q => q[0]), xfmt: v => (TX.find(q => q[0] === v) || [0, ''])[1], yticks: TY.map(q => q[0]), yfmt: v => (TY.find(q => q[0] === v) || [0, ''])[1], xlabel: 'size of the rock', ylabel: 'width of the hole' }).frame(); P.clip(() => { P.line([[0, 0], [2.52, 2.52]], 'rgba(143,168,216,.8)', 1.6, [5, 4]); P.tag(1.35, 1.18, 'as wide as the rock', '#8FA8D8', 'left', 8); if (S.noted) { pieces(P, sizeOf(p), '#FFB08A', 2.6); if (S.F.crater) P.dot(Math.log10(p.size), Math.log10(S.F.D), 5, '#FFFFFF', '#0B0F18'); else P.tag(Math.log10(p.size), 0.3, 'yours burst in the air', '#8FD0FF', p.size > 60 ? 'right' : 'left', 0); } else P.tag(1.26, 3.2, 'the line shows when the hole is made', '#A9B6D3', 'center', 0); }); return; }
    if (p.setup === 'slow') { const H = S.hist, ym = Math.max(4, ...H.map(q => q[2] / 1000)) * 1.1, Kk = K.plotKey(g, [{ c: '#FF9A5A', label: 'lifted' }, { c: '#6CC4FF', label: 'worn off' }]), P = g.Plot({ xmin: 0, xmax: p.my, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'million years', ylabel: 'km at the summit, in all', xfmt: v => +v.toFixed(1) + '', yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(H.map(q => [q[0] / 1e6, q[2] / 1000]), '#FF9A5A', 2.6); P.line(H.map(q => [q[0] / 1e6, q[3] / 1000]), '#6CC4FF', 2.6); P.hline(p.shells, 'rgba(255,255,255,.55)', [4, 3]); P.tag(p.my * 0.98, p.shells, 'depth of the shells', '#FFFFFF', 'right', -9); }); Kk.draw(P); return; }
    if (p.setup === 'layers') { const TY = [[-3, '9 hours'], [-1, '5 weeks'], [0, '1 year'], [1, '10'], [2, '100'], [3, '1,000'], [4, '10,000']], C = { sand: '#F0D28C', mud: '#9FB0D0', ash: '#FFFFFF' }, Kk = K.plotKey(g, [{ c: C.sand, label: 'sand' }, { c: C.mud, label: 'mud' }, { c: C.ash, label: 'ash' }]), P = g.Plot({ xmin: 0, xmax: 160, ymin: -3.4, ymax: 4.3, pad: { t: Kk.t }, yticks: TY.map(q => q[0]), yfmt: v => (TY.find(q => q[0] === v) || [0, ''])[1], xlabel: 'thickness of the layer, cm', ylabel: 'years it took', xfmt: v => v.toFixed(0) }).frame(), show = S.lay.layers.length && S.plan.i >= planOf(p).length; P.clip(() => { if (!show) { P.tag(80, 0.5, 'a dot for each finished layer', '#A9B6D3', 'center', 0); return; } S.lay.layers.forEach(l => { P.dot(Math.min(158, l.thick * 100), Math.log10(Math.max(4e-4, l.t1 - l.t0)), 5, C[l.kind], '#0B0F18'); }); }); Kk.draw(P); return; }
    if (p.setup === 'combine') { const o = []; for (let t = 0; t < 4; t += 0.05) o.push([t, Math.log10((M3.com.nOne(4 - t) - M3.com.nOne(Math.max(0, 4 - t - 0.05))) / 0.05 * 9e4 / 10)]); const TY = [[0, '1'], [1, '10'], [2, '100'], [3, '1,000'], [4, '10,000']], P = g.Plot({ xmin: 0, xmax: 4, ymin: 0, ymax: 4, yticks: TY.map(q => q[0]), yfmt: v => (TY.find(q => q[0] === v) || [0, ''])[1], xlabel: 'billions of years from the start', ylabel: 'hits in 100 million years', xfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.line(o, '#FFC27A', 2.6); P.vline(S.com.t / 1000, '#FFFFFF', [3, 3]); P.tag(S.com.t / 1000, 3.7, 'now', '#FFFFFF', S.com.t > 3500 ? 'right' : 'left', 0); }); return; }
    const P = g.Plot({ xmin: 0, xmax: 250, ymin: 0, ymax: 2400, xlabel: 'km along the ground', ylabel: 'metres down', xfmt: v => v.toFixed(0), yfmt: v => fmtN(v) }).frame(), d = M3.scl.dip(...M3.scl.FROM['Door County, Wisconsin']).perKm, w = wideOf(p.zoom) / 1000; P.clip(() => { P.line([[0, 0], [250, d * 250]], '#FFB487', 2.6); P.tag(242, d * 250 - 40, 'a tilt of half a degree', '#FFB487', 'right', -16); if (w < 250) { P.vline(w, '#FFD66B', [3, 3]); P.tag(w, 2200, 'width of your lens', '#FFD66B', w > 125 ? 'right' : 'left', 0); } });
  }

  /* ============================================================
     READOUTS, THE RELATION IN WORDS, THE EQUATIONS
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'fast') { const F = S.F, dn = F.crater && S.q.slump > 0.98, q = v => dn ? v : '?'; return [{ label: 'The rock', value: mSay(p.size), unit: 'of ' + p.made, hint: p.speed + ' km/s, ' + (p.air === 'on' ? 'through air' : 'no air') }, { label: 'Path', value: String(p.angle), unit: '° above the ground' }, { label: 'After the first touch', value: S.te > 0 ? secSay(S.te) : '–', unit: '', flag: 'accent' }, { label: 'Width of the hole', value: F.crater ? q(mSay(F.width)) : S.te > 0 ? 'no hole' : '?', unit: '', hint: dn ? fmtN(F.times) + ' times the rock' : F.crater || S.te <= 0 ? null : 'it burst ' + (F.burst / 1000).toFixed(1) + ' km up' }, { label: 'Length ÷ width', value: F.crater ? q(F.ratio.toFixed(2)) : '–', unit: '', hint: '1 = round' }, { label: 'Depth', value: F.crater ? q(mSay(F.depth)) : '–', unit: '' }, { label: 'Energy', value: F.megatons >= 1 ? fmtN(+F.megatons.toPrecision(2)) : F.megatons.toPrecision(1), unit: 'million tonnes of TNT' }, { label: 'How fast the land changed', value: dn ? fmtN(+(F.depth / F.form * 3600).toPrecision(2)) : '?', unit: 'm an hour', hint: EVENTS[p.other] ? EVENTS[p.other].say + ': ' + fmtN(+(EVENTS[p.other].m / EVENTS[p.other].sec * 3600).toPrecision(2), EVENTS[p.other].m < 5 ? 3 : 0) + ' m an hour' : null }]; }
    if (p.setup === 'slow') { const Q = S.slo; return [{ label: 'Time', value: (Q.t / 1e6).toFixed(1), unit: 'million years', hint: 'of ' + p.my }, { label: 'Summit', value: fmtN(Math.round(Q.summit)), unit: 'm above the sea', flag: 'accent' }, { label: 'Lifted there', value: (Q.liftedTop / 1000).toFixed(1), unit: 'km in all', hint: Q.liftTop.toFixed(1) + ' mm a year now' }, { label: 'Worn off there', value: (Q.wornTop / 1000).toFixed(1), unit: 'km in all', hint: Q.wearTop.toFixed(1) + ' mm a year now' }, { label: 'Shells at the summit', value: Q.t > 2e5 && Q.summit > 0 ? { buried: 'still buried', showing: 'in the open', 'worn away': 'worn away' }[Q.summitShell] : '?', unit: '' }, { label: 'Highest shells in the open', value: Q.shellHigh != null ? fmtN(Math.round(Q.shellHigh)) : 'none', unit: Q.shellHigh != null ? 'm up' : '' }, { label: 'Land', value: (100 * Q.land).toFixed(0), unit: '% of the block' }, { label: 'A fingernail', value: '35', unit: 'mm a year', hint: p.rate > 0 ? fmtN(35 / p.rate) + ' times faster than this ground' : null }]; }
    if (p.setup === 'layers') { const L = S.lay, l = L.top; return [{ label: 'Time gone by', value: yearSay(L.t), unit: '', flag: 'accent' }, { label: 'Rock laid down', value: (100 * L.thick).toFixed(0), unit: 'cm' }, { label: 'Top layer', value: l ? KNAME[l.kind] : 'none', unit: l ? (100 * l.thick).toFixed(1) + ' cm' : '', hint: l ? 'took ' + yearSay(l.t1 - l.t0) : null }, { label: 'Valve open', value: S.open ? VALVES.find(v => v.v === S.open).name.toLowerCase() : 'none', unit: '', hint: p.valve !== 'none' && S.open !== p.valve ? 'next: ' + VALVES.find(v => v.v === p.valve).name.toLowerCase() : null }, { label: 'Taken away', value: (100 * L.taken).toFixed(1), unit: 'cm', hint: 'by the current' }, { label: 'Copy fits the cliff', value: M3.lay.match(L).toFixed(0), unit: '%' }, { label: 'Next slide', value: (p.slide * 100).toFixed(0), unit: 'cm of sand', hint: 'next ash ' + p.ashcm + ' cm' }, { label: 'Calm mud', value: String(p.mudrate), unit: 'mm a year' }, { label: 'Current', value: String(p.flow), unit: '% of full strength' }]; }
    if (p.setup === 'combine') { const C = S.com; return [{ label: 'Time', value: agoSay(C.t), unit: '' }, { label: 'Hits on each block', value: fmtN(C.moon.hits), unit: '' }, { label: 'In view on the Moon', value: fmtN(C.moon.showing), unit: 'craters' }, { label: 'In view on the Earth', value: fmtN(C.earth.showing), unit: 'craters', flag: 'accent' }, { label: 'Stopped by the air', value: fmtN(C.earth.stopped), unit: 'rocks', hint: p.cover === 'on' ? 'all but the big ones' : 'there is no air' }, { label: 'Scars under the ground', value: String(C.earth.buried), unit: 'on the Earth', hint: 'the knife is ' + p.knife4 + ' % in' }, { label: 'Earth wears', value: String(p.wear), unit: 'm in a million years' }, { label: 'In your hand', value: p.tool === 'rock' ? 'a ' + p.throwkm + ' km rock' : 'lava', unit: '' }]; }
    const C = S.cores.filter(c => S.ta - c.at > GROW), d = C.map(c => metAt(c, p.follow) != null ? c.D.ground - metAt(c, p.follow) : null).filter(v => v != null), l = C[C.length - 1], df = M3.scl.dip(...M3.scl.FROM['Door County, Wisconsin']); return [{ label: 'Holes drilled', value: String(S.cores.length), unit: 'of 6', hint: 'each ' + p.reach + ' km deep' }, { label: 'Looking for', value: p.follow === 'niagara' ? 'the ledge rock' : FOLLOW[p.follow].replace('the ', ''), unit: '' }, { label: 'Last hole met it', value: l ? (metAt(l, p.follow) != null ? fmtN(Math.round(l.D.ground - metAt(l, p.follow))) : 'nowhere') : '–', unit: l && metAt(l, p.follow) != null ? 'm down' : '', flag: 'accent' }, { label: 'Deepest so far', value: d.length ? fmtN(Math.round(Math.max(...d))) : '–', unit: d.length ? 'm' : '' }, { label: 'Tilt at the cliff', value: df.deg.toFixed(1), unit: '°', hint: 'sinks ' + df.perKm.toFixed(1) + ' m in each km' }, { label: 'Your map', value: S.lidU > 0.6 ? Math.max(0, sclScore(S)).toFixed(0) : '?', unit: S.lidU > 0.6 ? '% right' : '', hint: S.lidU > 0.6 ? 'level ground would score 0' : 'lift the land to find out' }, { label: 'Lens', value: wideSay(wideOf(p.zoom)), unit: 'across' }, { label: 'Block cut', value: String(p.slice), unit: '% of the way in' }];
  }
  const PLAIN = {
    fast: 'Change = how fast × how long. A fast rock stops in an instant and lets go of all its energy in one place. A burst has no direction, so the hole is round.',
    slow: 'Change = how fast × how long. A few millimetres a year, kept up for millions of years, lift a sea floor into mountains. Steeper land wears faster, until wear keeps up with lift.',
    layers: 'Time = thickness ÷ how fast it was laid down. A thick layer can be made in hours, and a thin one can take thousands of years.',
    combine: 'What you see = what fast events made − what slow ones have wiped away. The Moon and the Earth were hit alike. Only the Earth is worn and buried.',
    scale: 'How far down = how much it tilts × how far you go. A tilt too small to see in a cliff becomes kilometres across a state.'
  };
  function equation(S) {
    const p = S.p;
    if (p.setup === 'fast') { const F = S.F; return '<i>E</i> = ½ <i>m v</i>² = ½ × ' + fmtN(+(F.mass / 1000).toPrecision(2)) + ' t × (' + p.speed + ' km/s)² = <b>' + (F.megatons >= 1 ? fmtN(+F.megatons.toPrecision(2)) : F.megatons.toPrecision(1)) + ' million tonnes of TNT</b>'; }
    if (p.setup === 'slow') { const Q = S.slo; return 'lift − wear = ' + Q.liftTop.toFixed(1) + ' − ' + Q.wearTop.toFixed(1) + ' = <b>' + (Q.liftTop - Q.wearTop).toFixed(1) + ' mm a year</b> · in all: ' + (Q.liftedTop / 1000).toFixed(1) + ' km − ' + (Q.wornTop / 1000).toFixed(1) + ' km = <b>' + ((Q.liftedTop - Q.wornTop) / 1000).toFixed(1) + ' km</b>'; }
    if (p.setup === 'layers') { const l = S.lay.layers.filter(q => q.kind === 'mud').pop(); return l ? 'time = thickness ÷ speed = ' + (l.thick * 1000).toFixed(0) + ' mm ÷ ' + p.mudrate + ' mm a year = <b>' + fmtN(Math.round(l.thick * 1000 / p.mudrate / 10) * 10) + ' years</b>' : 'time = thickness ÷ how fast it is laid down'; }
    if (p.setup === 'combine') return p.wear > 0 ? 'time to wipe out a hole 170 m deep ≈ 170 m ÷ ' + p.wear + ' m per million years = <b>' + (170 / p.wear).toFixed(1) + ' million years</b>' : 'no wear: a hole 170 m deep stays for ever';
    const df = M3.scl.dip(...M3.scl.FROM['Door County, Wisconsin']); return 'depth = ' + df.perKm.toFixed(1) + ' m each km × 100 km = <b>' + fmtN(Math.round(df.perKm * 100)) + ' m</b>, from a tilt of ' + df.deg.toFixed(1) + '°';
  }
  const EQ_NOTE = S => ({
    fast: 'Sizes come from the scaling rules of Collins, Melosh and Marcus (2005), with the width brought down by 23 % so that a 50 m iron makes the 1.2 km Meteor Crater in Arizona. How long a low path makes the hole is an estimate between experiments. Small stones burst high up: in 2013 one 20 m across burst 30 km above Chelyabinsk. Class word: a rock from space that reaches the ground is a <b>meteorite</b>.',
    slow: 'Wear follows a stream-cutting rule: more water and a steeper slope cut faster. Its strength was set so that 2 mm a year levels off near 4 km, as in real ranges. Real ranges also float up as they are worn. Class words: lift is <b>uplift</b>; wear by water, wind and ice is <b>erosion</b>. The top of Mount Everest is sea limestone about 470 million years old.',
    layers: 'Grains sink at the speeds measured in water (Ferguson and Church, 2004). A slide bed settles in about a day; calm mud near land builds 0.05 to 0.2 mm a year. Thicknesses are as seen in rock, after squeezing. The cliff is made up, after real ones of this kind. Class word: the time that left no rock is an <b>unconformity</b>.',
    combine: 'The hits follow the crater counts of the Moon (Neukum, Ivanov and Hartmann, 2001): over 80 % of them in the first 500 million years. The same rock makes a hole about three quarters as wide on the Earth, whose pull is stronger. No real patch of land has lain still for 4 billion years: this one is a “suppose”.',
    scale: 'The bowl is drawn from the maps of the old floor under Michigan (Hinze and Merritt, 1969); its middle depths are good to about 300 m. Class words: the tilt of a bed is its <b>dip</b>; a bowl of rock layers is a <b>basin</b>; bare rock at the surface is an <b>outcrop</b>.'
  })[S.p.setup];

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const comKey = S => { const done = S.com && S.w0 >= CRUN, E = done ? { moon: S.com.moon.showing, earth: S.com.earth.showing } : comEnd(S.p), r = E.earth / Math.max(1, E.moon); return r > 1.25 ? 'more' : r > 0.75 ? 'same' : r > 0.25 ? 'half' : 'few'; };
  const PREDICT = {
    fast: { ask: S => 'A rock of ' + S.p.made + ', ' + mSay(S.p.size) + ' across, comes in from the left at ' + S.p.speed + ' km/s. Its path is only ' + S.p.angle + '° above the ground' + (S.p.air === 'on' ? '' : ', and there is no air') + '. What shape will the hole be?', about: S => ['angle', 'size', 'speed', 'made', 'air'].map(k => S.p[k]).join(),
      options: [{ v: 'long', label: 'Long, pointing to the right' }, { v: 'round', label: 'Round' }, { v: 'slot', label: 'A slot, with the rock stuck in it' }, { v: 'none', label: 'No hole: it bursts in the air' }], answer: S => { const F = fasRun(S.p); return !F.crater ? 'none' : F.ratio > 1.15 ? 'long' : 'round'; }, done: S => S.wt > 13.2 && S.ta > HOLD + FALL,
      why: S => { const F = S.F; return !F.crater ? 'The air pushed so hard on its front that it broke up and burst ' + (F.burst / 1000).toFixed(1) + ' km above the ground. Make it larger, or of iron, or steeper.' : F.ratio > 1.15 ? 'So close to the ground, it ploughs along before all its energy is let go. Now raise the path a little at a time: where does the hole turn round?' : 'It buries its energy in one place before the ground has time to move, and then it bursts. A burst pushes out every way at once. The hole is ' + fmtN(Math.round(F.width / S.p.size)) + ' times wider than the rock. Now pull the knife through it: is the rock still there?'; } },
    slow: { ask: S => S.p.rate <= 0 ? 'Nothing lifts this sea floor. What will it be like after ' + S.p.my + ' million years?' : 'The ground will rise ' + S.p.rate + ' mm every year for ' + Math.min(S.p.stop, S.p.my) + ' million years, without a pause. What will the summit do?', about: S => ['rate', 'stroke', 'wide', 'stone', 'rain', 'my', 'stop'].map(k => S.p[k]).join(),
      options: [{ v: 'up', label: 'Climb at the same pace to the end' }, { v: 'level', label: 'Climb, then stay near one height' }, { v: 'down', label: 'Climb, then shrink back to a plain' }, { v: 'none', label: 'Hardly change: it is too slow' }], answer: S => { const E = sloEnd(S.p); return E.top < 200 && E.max < 200 ? 'none' : E.top < 0.45 * E.max ? 'down' : E.top > 1.3 * E.half ? 'up' : 'level'; }, done: S => S.slo.t >= S.p.my * 1e6 - 1,
      why: S => { const Q = S.slo, E = sloEnd(S.p); return E.max < 200 ? 'With nothing to lift it, a sea floor stays a sea floor.' : S.p.stop < S.p.my ? 'While it was lifted, wear could only keep up. Once the lift stopped, wear had the land to itself: fast at first, then slower as the slopes grew gentle.' : 'The ground there rose ' + (Q.liftedTop / 1000).toFixed(1) + ' km, but ' + (Q.wornTop / 1000).toFixed(1) + ' km was worn off as it rose. The steeper the land, the faster streams and ice cut it, until wear equals lift. Now set the shells ' + (E.wish).toFixed(1) + ' km deep and run it again.'; } },
    layers: { ask: S => { const L = planOf(S.p); return S.p.begin === 'two' ? 'The lab will lay down 100 cm of sand, then 10 cm of mud on top of it. Which will take longer?' : S.p.begin === 'cliff' ? 'The lab will copy the whole cliff: ' + L.filter(q => q[0] === 'slide').length + ' thick beds of sand with thin mud and ash between. What will fill most of the time?' : 'You will work the valves. In your stack, what will have taken the most time?'; }, about: S => [S.p.begin, S.p.mudrate].join(),
      options: [{ v: 'sand', label: 'The sand: it is much thicker' }, { v: 'mud', label: 'The mud' }, { v: 'same', label: 'About the same' }, { v: 'gap', label: 'Time that left no rock' }], answer: S => { const R = M3.lay.ribbon(S.lay && S.lay.layers.length && S.plan.i >= planOf(S.p).length ? S.lay : M3.lay.play(PLAN[S.p.begin].length ? PLAN[S.p.begin].map(q => q[0] === 'mud' ? ['mud', q[1], S.p.mudrate] : q[0] === 'current' ? ['current', q[1], 0.004] : q) : PLAN.two)), t = k => R.filter(q => q.kind === k).reduce((a, q) => a + q.share, 0), v = { sand: t('sand') + t('ash'), mud: t('mud'), gap: t('gap') }; return Object.keys(v).sort((a, b) => v[b] - v[a])[0]; }, done: S => S.plan.i >= planOf(S.p).length && (planOf(S.p).length > 0 || S.lay.layers.length > 1) && !S.lay.event && S.ta > 1,
      why: S => { const R = M3.lay.ribbon(S.lay), y = k => R.filter(q => q.kind === k).reduce((a, q) => a + q.years, 0); return 'The sand fell in ' + yearSay(Math.max(y('sand'), 1e-4)) + ': one slide brought all of it at once. The mud came flake by flake, for ' + yearSay(y('mud')) + '.' + (y('gap') > 100 ? ' For another ' + yearSay(y('gap')) + ' a current swept the floor, and nothing at all was kept.' : '') + ' Now pull the orange handle, and see the layers as long as their time.'; } },
    combine: { ask: S => (S.p.cover === 'on' ? 'The Earth has its air. ' : 'Now nothing shields the Earth: its air is gone. ') + (S.p.wear > 0 ? 'Rain and rivers wear it ' + S.p.wear + ' m in a million years. ' : 'Nothing wears it either. ') + 'After 4 billion years under the same shower, how will it compare with the Moon?', about: S => [S.p.cover, S.p.wear].join(),
      options: [{ v: 'same', label: 'About as many craters' }, { v: 'half', label: 'About half as many' }, { v: 'few', label: 'Hardly any' }, { v: 'more', label: 'More: the Earth pulls harder' }], answer: S => comKey(S), done: S => S.w0 >= CRUN && S.com.t >= 3999,
      why: S => { const C = S.com, k = comKey(S); return (S.p.cover === 'on' ? 'The air stopped ' + fmtN(C.earth.stopped) + ' small rocks, but none of the big ones. ' : 'All ' + fmtN(C.earth.hits) + ' rocks reached the ground on both. ') + (k === 'few' && S.p.wear > 0 ? 'Yet the Earth shows ' + fmtN(C.earth.showing) + ' craters: rivers wore down the rims and mud filled the bowls. A hole 170 m deep lasts only about ' + (170 / S.p.wear).toFixed(0) + ' million years. Now draw the knife to the old scar.' : S.p.wear <= 0 ? 'With nothing to wear it, each large crater is still there, just as on the Moon.' : 'Some craters are still there. Wear it faster, or slower, and compare.'); } },
    scale: { ask: 'The same ledge of rock stands at Niagara Falls and in a cliff in Wisconsin, 690 km away. There it tilts by only half a degree. Drill in the middle of Michigan, between the two. Where is the ledge?', about: S => S.p.follow, options: [{ v: 'no', label: 'Not there: these are two separate cliffs' }, { v: 'level', label: 'Just under the grass, level all the way' }, { v: 'deep', label: 'More than a kilometre down' }, { v: 'hill', label: 'Higher up, as a buried hill' }], answer: S => { const D = M3.scl.drill(0, 0, 5000), c = D.column.find(q => q.key === S.p.follow); return !c ? 'no' : c.from > 1000 ? 'deep' : 'level'; },
      now: 'Drag the gold ring to the middle of Michigan and let go.', done: S => S.cores.some(c => Math.hypot(c.x, c.y) < 110 && S.ta - c.at > GROW), why: S => { const c = S.cores.filter(q => Math.hypot(q.x, q.y) < 110)[0], z = c && metAt(c, S.p.follow); return (z != null ? 'It lies ' + fmtN(Math.round((c.D.ground - z) / 10) * 10) + ' m down. ' : 'This hole stopped before it met the ledge: drill deeper. ') + 'Half a degree looks like nothing in a cliff, but it is about 8 m in every kilometre, and there are hundreds of kilometres. Drill more holes, then lift the land off and look.'; } }
  };

  /* ============================================================
     REGISTRATION
     ============================================================ */
  L.register({
    id: 'g7e-fast-slow', grade: 7, unit: '7E', topics: ['E3'], subject: 'earth', name: 'Fast and Slow Earth',
    chapter: 'Earth’s Materials and Moving Plates', exams: ['NGSS MS-ESS2-2', 'NGSS MS-ESS1-4', 'CAST'], is3D: true, bloom: false, autoplay: true, predict: PREDICT, plain: S => PLAIN[S.p.setup],
    stageHint: S => ({ fast: 'Drag the rock round the sky to aim it' + (S.F && S.q && S.q.slump > 0.98 ? ' · pull the knife in' : ''), slow: 'Drag the ring to paint where the ground is lifted', layers: S.ribU > 0.001 ? 'Orange handle: the time ribbon' : 'Click a valve · orange handle: time', combine: S.w0 >= CRUN ? 'Pull the knife in, or drop a rock' : 'Drop the rock on a block', scale: S.cores && S.cores.length > 2 ? 'Corner ring: lift the land off' : 'Drag the ring, let go to drill' })[S.p.setup] + ' · drag to turn',
    params: preset({}),
    presets: [
      { name: 'From the side', params: preset({}) },
      { name: 'Sixty metres of iron', params: preset({ size: 60, angle: 45, other: 'lava' }) },
      { name: 'Meteor Crater, Arizona', params: preset({ angle: 45, size: 50 }) },
      { name: 'As low as it can go', params: preset({ angle: 8, size: 300 }) },
      { name: 'A stone that never lands', params: preset({ made: 'stone', size: 20, speed: 19 }) },
      { name: 'Two millimetres a year', params: preset({ setup: 'slow' }) },
      { name: 'Shells for a climber', params: preset({ setup: 'slow', rate: 1, shells: 6.8 }) },
      { name: 'Then stop the lift', params: preset({ setup: 'slow', my: 20, stop: 10 }) },
      { name: 'Soft rock, wet land', params: preset({ setup: 'slow', stone: 'soft', rain: 'wet' }) },
      { name: 'Thick sand, thin mud', params: preset({ setup: 'layers' }) },
      { name: 'Copy the cliff yourself', params: preset({ setup: 'layers', begin: 'empty' }) },
      { name: 'Watch the lab copy it', params: preset({ setup: 'layers', begin: 'cliff' }) },
      { name: 'Earth without air', params: preset({ setup: 'combine' }) },
      { name: 'Earth without rain', params: preset({ setup: 'combine', cover: 'on', wear: 0 }) },
      { name: 'No air and no rain', params: preset({ setup: 'combine', wear: 0 }) },
      { name: 'The Earth as it is', params: preset({ setup: 'combine', cover: 'on' }) },
      { name: 'One ledge, two cliffs', params: preset({ setup: 'scale' }) },
      { name: 'Too shallow', params: preset({ setup: 'scale', holes: '0,0;95,60;-90,-60', reach: 1, zoom: 80 }) },
      { name: 'Five holes, then look', params: preset({ setup: 'scale', holes: '0,0;95,60;-90,-60;20,-150;-60,140', lid: 100, zoom: 100 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The rock', when: is('fast'), items: [{ key: 'angle', label: 'Path, above the ground', min: 5, max: 90, step: 1, unit: '°', restructure: true }, { key: 'size', label: 'Size', min: 1, max: 300, step: 1, unit: 'm', restructure: true }, { key: 'speed', label: 'Speed', min: 11, max: 40, step: 1, unit: 'km/s', restructure: true }, { key: 'made', type: 'select', label: 'Made of', restructure: true, options: [{ value: 'iron', label: 'iron' }, { value: 'stone', label: 'stone' }] }, { key: 'air', type: 'select', label: 'Air', restructure: true, options: [{ value: 'on', label: 'as on the Earth' }, { value: 'off', label: 'none' }] }] },
      { group: 'After it', when: is('fast'), items: [{ key: 'other', type: 'select', label: 'Compare it with', options: [{ value: 'none', label: 'nothing' }, { value: 'helens', label: 'a landslide: Mount St Helens' }, { value: 'lava', label: 'a lava flow' }, { value: 'ash', label: 'an ash fall' }] }, { key: 'knife', label: 'Knife pulled in', min: 0, max: 100, step: 5, unit: '%', display: true }] },
      { group: 'The lift', when: is('slow'), items: [{ key: 'rate', label: 'How fast', min: 0, max: 10, step: 0.5, unit: 'mm a year', restructure: true, fmt: v => v.toFixed(1) }, { key: 'stroke', type: 'select', label: 'Where', restructure: true, options: [['range', 'a long range'], ['dome', 'one round place'], ['edge', 'along one side'], ['twin', 'two places']].map(q => ({ value: STROKES[q[0]], label: q[1] })) }, { key: 'wide', label: 'Brush, half its width', min: 8, max: 26, step: 1, unit: 'km', restructure: true }, { key: 'my', label: 'Watch for', min: 1, max: 20, step: 1, unit: 'million years', restructure: true }, { key: 'stop', label: 'Stop lifting after (20 = never)', min: 1, max: 20, step: 1, unit: 'million years', restructure: true }] },
      { group: 'The ground', when: is('slow'), items: [{ key: 'shells', label: 'Shells lie under the sea floor by', min: 0, max: 10, step: 0.2, unit: 'km', restructure: true, fmt: v => v.toFixed(1) }, { key: 'stone', type: 'select', label: 'Rock', restructure: true, options: ['soft', 'middling', 'hard'].map(k => ({ value: k, label: k })) }, { key: 'rain', type: 'select', label: 'Rain', restructure: true, options: ['dry', 'middling', 'wet'].map(k => ({ value: k, label: k })) }] },
      { group: 'The valves', when: is('layers'), items: [{ key: 'begin', type: 'select', label: 'Start with', restructure: true, options: [{ value: 'two', label: 'sand, then mud' }, { value: 'empty', label: 'an empty sea floor' }, { value: 'cliff', label: 'the lab copies the cliff' }] }, { key: 'valve', type: 'select', label: 'Open now', options: [{ value: 'none', label: 'none' }].concat(VALVES.map(v => ({ value: v.v, label: v.name.toLowerCase() }))) }, { key: 'slide', label: 'Next slide', min: 0.2, max: 2, step: 0.05, unit: 'm of sand', fmt: v => v.toFixed(2) }, { key: 'ashcm', label: 'Next ash', min: 1, max: 30, step: 1, unit: 'cm' }, { key: 'mudrate', label: 'Calm mud', min: 0.02, max: 0.2, step: 0.01, unit: 'mm a year', restructure: true, fmt: v => v.toFixed(2) }, { key: 'flow', label: 'Current', min: 1, max: 100, step: 1, unit: '%' }] },
      { group: 'The time ribbon', when: is('layers'), items: [{ key: 'ribbon', label: 'Pulled out', min: 0, max: 100, step: 5, unit: '%', display: true }] },
      { group: 'The Earth block', when: is('combine'), items: [{ key: 'wear', label: 'Worn by rain and rivers', min: 0, max: 100, step: 5, unit: 'm per million years', restructure: true }, { key: 'cover', type: 'select', label: 'Air', restructure: true, options: [{ value: 'on', label: 'as it is' }, { value: 'off', label: 'none' }] }] },
      { group: 'In your hand', when: is('combine'), items: [{ key: 'tool', type: 'select', label: 'Drop', options: [{ value: 'rock', label: 'a rock, on both' }, { value: 'lava', label: 'lava, on one block' }] }, { key: 'throwkm', label: 'Rock', min: 0.5, max: 20, step: 0.5, unit: 'km across', when: S => S.p.tool === 'rock', fmt: v => v.toFixed(1) }, { key: 'knife4', label: 'Knife pulled in', min: 0, max: 100, step: 2, unit: '%', display: true }] },
      { group: 'The drill', when: is('scale'), items: [{ key: 'reach', label: 'Each hole goes down', min: 0.5, max: 5, step: 0.5, unit: 'km', fmt: v => v.toFixed(1) }, { key: 'follow', type: 'select', label: 'Look for', options: Object.keys(FOLLOW).map(k => ({ value: k, label: FOLLOW[k] })) }, { key: 'holes', type: 'select', label: 'Holes', options: [{ value: '', label: 'none yet' }, { value: '0,0', label: 'one, in the middle' }, { value: '0,0;95,60;-90,-60', label: 'three' }, { value: '0,0;95,60;-90,-60;20,-150;-60,140', label: 'five' }] }] },
      { group: 'Look', when: is('scale'), items: [{ key: 'lid', label: 'Land lifted off', min: 0, max: 100, step: 5, unit: '%', display: true }, { key: 'slice', label: 'Block cut away', min: 0, max: 90, step: 1, unit: '%', display: true }, { key: 'zoom', label: 'Turn the lens', min: 0, max: 100, step: 1, unit: '', display: true, fmt: v => wideSay(wideOf(v)) }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ fast: 'Round, or long?', slow: 'The height of the summit', layers: 'Rock against time', combine: 'Craters you can see', scale: 'The shape of the bowl' })[S.p.setup], draw: plot1 },
      { title: S => ({ fast: 'Small rock, wide hole', slow: 'Lifted, and worn off', layers: 'Thick does not mean long', combine: 'How often they came', scale: 'Small tilt, long way' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: EQ_NOTE,
    problems: [
      { source: 'CAST pattern · how many times', params: preset({ angle: 45, size: 50 }), q: 'The rock that made Meteor Crater in Arizona was about 50 m across. The hole is about 1,160 m wide. How many times wider than the rock is it?', predict: { label: 'Times wider', unit: 'times', tol: 0.03 }, measure: S => fasRun(S.p).times, working: '1,160 ÷ 50 = <b>23 times</b>. The hole is made by the burst, not by the shape of the rock.' },
      { source: 'NGSS MS-ESS2-2 · fast change', params: preset({ angle: 45, size: 50 }), q: 'One kilogram of rock at 17 km/s lets go of as much energy as 34.5 kg of TNT. How many kilograms of TNT match 20 kg of this rock?', predict: { label: 'TNT', unit: 'kg', tol: 0.02 }, measure: S => 20 * fasRun(S.p).perKg, working: '34.5 × 20 = <b>690 kg</b>. Speed counts twice over: a rock twice as fast brings four times the energy.' },
      { source: 'CAST pattern · slow change adds up', params: preset({ setup: 'slow', rate: 3 }), q: 'The ground rises 3 mm a year. How many metres does it rise in a million years?', predict: { label: 'Rise', unit: 'm', tol: 0.01 }, measure: S => S.p.rate * 1e6 / 1000, working: '3 mm × 1,000,000 = 3,000,000 mm = <b>3,000 m</b>. That is as high as a mountain, from a change nobody would notice.' },
      { source: 'NGSS MS-ESS2-1 · lift and wear', params: preset({ setup: 'slow' }), q: 'In 10 million years the ground under this summit was lifted 20.0 km. Yet the summit stands only 4.3 km above the old sea floor. How many kilometres of rock were worn off the top?', predict: { label: 'Worn off', unit: 'km', tol: 0.03 }, measure: S => sloEnd(S.p).wish, working: '20.0 − 4.3 = <b>15.7 km</b>. Most of the mountain has already gone to the sea as sand and mud.' },
      { source: 'CAST pattern · rates', params: preset({ setup: 'layers' }), q: 'Calm mud builds 0.05 mm a year. How many years does a mud layer 10 cm thick take?', predict: { label: 'Time', unit: 'years', tol: 0.02 }, measure: S => 100 / S.p.mudrate, working: '10 cm = 100 mm, and 100 ÷ 0.05 = <b>2,000 years</b>.' },
      { source: 'NGSS MS-ESS1-4 · reading layers', params: preset({ setup: 'layers' }), q: 'A slide laid down 100 cm of sand in 31 hours. The mud on it took 2,000 years, which is about 17,500,000 hours. About how many times longer did the mud take?', predict: { label: 'Times longer', unit: 'times', tol: 0.05 }, measure: () => { const L = M3.lay.play([['slide', 1], ['mud', 10, 0.05]]), a = L.layers[0], b = L.layers[1]; return (b.t1 - b.t0) / (a.t1 - a.t0); }, working: '17,500,000 ÷ 31 ≈ <b>565,000 times</b>, for a layer ten times thinner.' },
      { source: 'NGSS MS-ESS2-2 · fast against slow', params: preset({ setup: 'combine' }), q: 'A new crater is 170 m deep. The land wears down, or fills in, by 50 m every million years. After how many years is it gone?', predict: { label: 'Time', unit: 'years', tol: 0.03 }, measure: S => 170 / S.p.wear * 1e6, working: '170 ÷ 50 = 3.4, so it takes <b>3,400,000 years</b>. It took ten seconds to make. On the Moon it would still be there after 3 billion years.' },
      { source: 'CAST pattern · using a model', params: preset({ setup: 'combine' }), q: 'The Moon block is a square 300 km on each side. How many square kilometres is that?', predict: { label: 'Area', unit: 'km²', tol: 0.01 }, measure: () => M3.com.SIDE * M3.com.SIDE, working: '300 × 300 = <b>90,000 km²</b>. It took 5,653 hits that made holes over 1 km wide: one for every 16 km².' },
      { source: 'CAST pattern · slope', params: preset({ setup: 'scale' }), q: 'At the cliff in Wisconsin the ledge sinks 8.5 m in every kilometre. If it goes on like that, how deep is it after 100 km?', predict: { label: 'Depth', unit: 'm', tol: 0.02 }, measure: () => 100 * M3.scl.dip(...M3.scl.FROM['Door County, Wisconsin']).perKm, working: '8.5 × 100 = <b>850 m</b>. A tilt you can hardly see becomes a depth you could never dig.' },
      { source: 'NGSS MS-ESS2-3 · reading cores', params: preset({ setup: 'scale', holes: '0,0' }), q: 'A core from the middle of Michigan meets the salt 2,065 m down and the ledge rock 3,010 m down. How thick is the salt and pale rock between them?', predict: { label: 'Thickness', unit: 'm', tol: 0.02 }, measure: () => { const c = M3.scl.drill(0, 0, 5000).column, f = k => c.find(q => q.key === k).from; return f('niagara') - f('salt'); }, working: '3,010 − 2,065 = <b>945 m</b>. The salt was left when an old sea dried up in the bowl.' }
    ],
    walkthrough: [
      { title: 'How low can you go?', ask: 'Find the lowest path that still makes a round hole. Try 30°, 15° and 8° with a 300 m rock.', reveal: 'About 12°. Above that every hole is round. Below it the rock ploughs along the ground and the hole grows long. The graph “Round, or long?” keeps your points.', params: preset({ angle: 15, size: 300 }) },
      { title: 'Shells for a climber', ask: 'The rock rises 1 mm a year for 10 million years. How deep must the shells lie at the start, to come out on the summit at the end?', reveal: 'About 6.8 km deep. The ground there rises 10 km, but close to 7 km is worn off on the way up. The shells must lie just under all that.', params: preset({ setup: 'slow', rate: 1, shells: 6.8 }) },
      { title: 'When the lifting stops', ask: 'The lift stops after 10 million years, and time runs on. Will the range last as long as it took to rise?', reveal: 'It loses height quickly at first, then ever more slowly: from over 4,000 m to about 1,300 m in 2 million years, and to 250 m after 10. High, steep ranges are young. Low, rounded ones are old.', params: preset({ setup: 'slow', my: 20, stop: 10 }) },
      { title: 'A line with pebbles on it', ask: 'Between two beds in the cliff runs a wavy, worn line with pebbles on it. What is missing?', reveal: 'Time. A current swept the floor for thousands of years and kept nothing. Layers may also have been made there and taken away again. A cliff is a diary with pages torn out.', params: preset({ setup: 'layers', begin: 'cliff' }) },
      { title: 'One sentence, fast and slow', ask: 'Why is the Moon covered in craters when the Earth has hardly any? Write one sentence that needs both a fast change and a slow one.', reveal: 'For example: rocks made craters on both in seconds, but on the Earth wear and burial have taken millions of years to hide them.', params: preset({ setup: 'combine', cover: 'on' }) },
      { title: 'How wide is it?', ask: 'Turn the lens from 10 m to 600 km. At what width can you first see that the ledge bends?', reveal: 'At tens of kilometres, and only because the heights are stretched. At 10 m it looks quite level. Always ask how wide a picture of rock is, and how much its heights are stretched.', params: preset({ setup: 'scale', zoom: 0 }) }
    ],
    quiz: [
      { q: 'Why are nearly all craters round?', options: ['the rocks are round', 'they all fall straight down', 'the energy bursts out in every direction from one place', 'wind wore the corners off'], answer: 2, why: 'The rock stops and bursts before the ground can move. A burst has no direction.' },
      { q: 'Sea shells lie in rock 8,800 m up. What is the best explanation?', options: ['sea-floor rock was lifted a little each year for millions of years', 'a great flood left them there', 'the sea level fell by 8,800 m', 'birds carried them'], answer: 0, why: 'A few millimetres a year is enough, if it goes on for millions of years.' },
      { q: 'What is the best sign that a layer was made fast?', options: ['it is thick', 'it is at the bottom', 'it is pale', 'coarse and fine grains fell together, and no animal had time to burrow in it'], answer: 3, why: 'Thickness alone tells you nothing about time. The grains and burrows do.' },
      { q: 'The Earth has about 200 known craters; the Moon has more than anyone can count. Why?', options: ['the air stops every rock', 'both were hit, but the Earth’s surface is slowly renewed', 'the Moon is nearer to the rocks', 'the Earth is younger'], answer: 1, why: 'Air stops only the small ones. Wear, burial and new sea floor wipe out the rest.' },
      { q: 'Two cliffs 700 km apart show the same layers in the same order. What should you test next?', options: ['nothing: it is chance', 'one cliff was carried there', 'one sheet of rock runs under the land between them: drill there', 'all rock is the same everywhere'], answer: 2, why: 'Matching layers suggest one sheet. A hole between them can prove it, or show that it is wrong.' }
    ],
    notes: '<p><b>Fast.</b> A rock from space, a landslide or an eruption changes the land in seconds or days. An impact makes a round hole about 10 to 25 times wider than the rock.</p>' +
      '<p><b>Slow.</b> Land rises and wears by millimetres a year. Over millions of years that is kilometres. A range stops growing when it wears as fast as it is lifted.</p>' +
      '<p><b>Layers.</b> A layer’s thickness does not tell you how long it took. Thick sand can fall in hours; thin mud can take thousands of years. Some time leaves no rock at all.</p>' +
      '<p><b>Together.</b> The surface we see is what fast events have made and slow ones have not yet wiped away.</p>' +
      '<p><b>Scale.</b> A cliff shows metres; a map shows hundreds of kilometres. A tiny tilt, followed far enough, becomes a bowl kilometres deep.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Slow means small, and thick means long.” Ask two questions of every change: how fast, and for how long? Only the two together tell you how much.</div>'
  });

  L.models = L.models || {};
  L.models['g7e-fast-slow'] = Object.assign({}, M3, { fasRun, sloEnd, comEnd, mapOf, STROKES, PLAN, PREDICT, BASE });
})(window.InsightLab);
