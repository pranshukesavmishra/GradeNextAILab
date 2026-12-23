/* ============================================================
   GRADE 6 · UNIT A · SYSTEMS AND SUBSYSTEMS
   6A-3  Earth's Four Spheres — Rock, Water, Air and Life
   (A4 Earth's subsystems)

   Five experiments on one planet, each with something left alone beside
   what the student changes:
     geo    — a seismometer on a rail round the globe: which waves come through? (A4.1)
     hydro  — two waters lifted off the Earth and rolled into balls (A4.2)
     atmo   — two weather balloons, one filled by the student (A4.3)
     bio    — a dome with a new climate beside a dome left alone (A4.4)
     links  — 71 black cubes of carbon, and a lid on the sea (A4.5, A4.6)
   The model comes first and never touches the page (the tests run it in a bare
   VM); the drawing uses GL3 and the apparatus of a3-g6a.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, E, Camera } = L;
  /* ============================================================================================================
     THE MODEL of 6A-3 Earth's Four Spheres. Paste inside the lab's function, after `const { clamp, TAU } = L;`.
     No drawing, no window, no document. Inside: SI, except km for the Earth's radii (PREM's own), thousand km³ of
     water and GtC of carbon, always named. Nothing here writes a sentence: verdicts return a short key and numbers.
     ============================================================================================================ */

  /* ============================================================
     THE GEOSPHERE — seismic rays through PREM
     The Preliminary Reference Earth Model (Dziewonski & Anderson 1981),
     isotropic, as published polynomials in x = r/6371 km. A ray from a
     surface quake keeps p = r·sin(i)/v along its whole path (Snell's law on a
     sphere); its angular distance and time are the exact integrals
         Δ(p) = 2∫ p dr / (r·√(η²−p²)),  T(p) = 2∫ η² dr / (r·√(η²−p²)),  η = r/v
     from its deepest point to the surface, taken shell by shell with r = r₀ + L·u²
     so the turning point's singularity integrates cleanly. S waves have no speed
     in a liquid: they stop at the outer core. Nothing here is fitted: the
     shadow zones, the times and the Earth's mass come out of the published model.
     ============================================================ */
  const RE = 6371, R_CMB = 3480, R_ICB = 1221.5;              // km
  const poly = c => x => { let s = 0, xp = 1; for (let k = 0; k < c.length; k++) { s += c[k] * xp; xp *= x; } return s; };
  const LM_RHO = poly([7.9565, -6.4761, 5.5283, -3.0807]);
  const PREM = [
    { r0: 0, r1: R_ICB, vp: poly([11.2622, 0, -6.3640]), vs: poly([3.6678, 0, -4.4475]), rho: poly([13.0885, 0, -8.8381]) },
    { r0: R_ICB, r1: R_CMB, vp: poly([11.0487, -4.0362, 4.8023, -13.5732]), vs: () => 0, rho: poly([12.5815, -1.2638, -3.6426, -5.5281]) },
    { r0: R_CMB, r1: 3630, vp: poly([15.3891, -5.3181, 5.5242, -2.5514]), vs: poly([6.9254, 1.4672, -2.0834, 0.9783]), rho: LM_RHO },
    { r0: 3630, r1: 5600, vp: poly([24.9520, -40.4673, 51.4832, -26.6419]), vs: poly([11.1671, -13.7818, 17.4575, -9.2777]), rho: LM_RHO },
    { r0: 5600, r1: 5701, vp: poly([29.2766, -23.6027, 5.5242, -2.5514]), vs: poly([22.3459, -17.2473, -2.0834, 0.9783]), rho: LM_RHO },
    { r0: 5701, r1: 5771, vp: poly([19.0957, -9.8672]), vs: poly([9.9839, -4.9324]), rho: poly([5.3197, -1.4836]) },
    { r0: 5771, r1: 5971, vp: poly([39.7027, -32.6166]), vs: poly([22.3512, -18.5856]), rho: poly([11.2494, -8.0298]) },
    { r0: 5971, r1: 6151, vp: poly([20.3926, -12.2569]), vs: poly([8.9496, -4.4597]), rho: poly([7.1089, -3.8045]) },
    { r0: 6151, r1: 6346.6, vp: poly([4.1875, 3.9382]), vs: poly([2.1519, 2.3481]), rho: poly([2.6910, 0.6924]) },
    { r0: 6346.6, r1: 6356, vp: () => 6.8, vs: () => 3.9, rho: () => 2.9 },
    { r0: 6356, r1: RE, vp: () => 5.8, vs: () => 3.2, rho: () => 2.6 }       // PREM's 3 km of ocean left out: the quake is on land
  ];
  /* what if the core were solid rock? Its speeds carry on smoothly from the bottom of the mantle */
  const xC = R_CMB / RE, xI = R_ICB / RE;
  /* the first speed is PREM's own at the bottom of the mantle, so no wave meets a step there; the rise inwards
     (to 14.20 and 7.55 km/s, then 14.60 and 7.65) is an ESTIMATE: no such Earth exists to be measured */
  const VP_CMB = PREM[2].vp(xC), VS_CMB = PREM[2].vs(xC);      // 13.72 and 7.26 km/s
  const SOLID_OUTER = { vp: x => VP_CMB + (14.20 - VP_CMB) * (xC - x) / (xC - xI), vs: x => VS_CMB + (7.55 - VS_CMB) * (xC - x) / (xC - xI) };
  const SOLID_INNER = { vp: x => 14.20 + 0.40 * (1 - x / xI), vs: x => 7.55 + 0.10 * (1 - x / xI) };
  function earthOf(outer, inner) {                             // the layered Earth for a choice of core
    return PREM.map((g, i) => {
      if (outer === 'solid' && i === 1) return Object.assign({}, g, SOLID_OUTER);
      if (outer === 'solid' && i === 0) return Object.assign({}, g, SOLID_INNER);
      if (inner === 'liquid' && i === 0) return Object.assign({}, g, { vp: PREM[1].vp, vs: PREM[1].vs });
      return g;
    });
  }
  const vSurf = w => w === 'P' ? 5.8 : 3.2;
  const pOf = (i0, w) => RE * Math.sin(i0 * Math.PI / 180) / vSurf(w);
  /* one ray, from the surface down to where it turns (or stops): [r, θ, t] points */
  function leg(p, w, M, N0_) {
    const N0 = N0_ || 24;
    const pts = [[RE, 0, 0]];
    let th = 0, t = 0;
    for (let k = M.length - 1; k >= 0; k--) {
      const g = M[k], v = w === 'P' ? g.vp : g.vs, rt = g.r1, rb = g.r0, vt = v(rt / RE);
      if (vt <= 0) return { pts, th, t, stop: rt, k };                         // S meets liquid: it goes no further
      if (rt / vt <= p) return { pts, th, t, turn: rt, reflect: true, k };      // it cannot enter: it reflects off the top
      let lo = rb, turned = false;
      if (p > 0 && (rb === 0 || rb / v(rb / RE) < p)) {                         // it turns inside this shell
        let a = rb, b = rt;
        for (let it = 0; it < 48; it++) { const c = (a + b) / 2; if (c / v(c / RE) < p) a = c; else b = c; }
        lo = b; turned = true;
      }
      const Lr = rt - lo;
      /* a ray that passes close by the centre swings round it within a few km: finer steps there */
      const N = turned && lo < rt / 8 ? Math.ceil(N0 * Math.min(8, 0.35 * Math.sqrt(rt / Math.max(lo, 1)))) : N0;
      let u1 = 1;
      for (let i = 0; i < N; i++) {
        const u0 = 1 - (i + 1) / N, um = (u0 + u1) / 2, r = lo + Lr * um * um, dr = 2 * Lr * um / N;
        const eta = r / v(r / RE), q = Math.sqrt(Math.max(1e-9, eta * eta - p * p));
        th += p * dr / (r * q); t += eta * eta * dr / (r * q);
        pts.push([lo + Lr * u0 * u0, th, t]);
        u1 = u0;
      }
      if (turned) return { pts, th, t, turn: lo, k };
    }
    return { pts, th, t, turn: 0, k: 0 };
  }
  /* the whole ray: down to its deepest point, then the mirror image back up.
     dist is the angle it travels (it can pass the far pole: > 180°); land is where it comes up, 0–180° */
  function ray(i0, w, M, N) {
    if (i0 === 0) return poleRay(w, M, N);
    const p = pOf(i0, w), Lg = leg(p, w, M, N);
    if (Lg.stop != null) return { i0, p, w, stop: Lg.stop, pts: Lg.pts, t: Lg.t, k: Lg.k };
    const pts = Lg.pts.slice(), n = Lg.pts.length;
    for (let j = n - 2; j >= 0; j--) { const q = Lg.pts[j]; pts.push([q[0], 2 * Lg.th - q[1], 2 * Lg.t - q[2]]); }
    const dist = 2 * Lg.th * 180 / Math.PI, m = ((dist % 360) + 360) % 360;
    return { i0, p, w, pts, dist, land: m > 180 ? 360 - m : m, t: 2 * Lg.t, turn: Lg.turn, reflect: !!Lg.reflect, k: Lg.k };
  }
  /* the ray straight down: through the centre and up at the point opposite, 180° round. Its angle jumps by half a
     turn at the centre, which the integral above cannot see (p = 0), so it is written out by itself */
  function poleRay(w, M, N) {
    const Lg = leg(0, w, M, N);
    if (Lg.stop != null) return { i0: 0, p: 0, w, stop: Lg.stop, pts: Lg.pts, t: Lg.t, k: Lg.k };
    const pts = Lg.pts.map(q => [q[0], 0, q[2]]), n = pts.length;
    for (let j = n - 1; j >= 0; j--) pts.push([pts[j][0], Math.PI, 2 * Lg.t - pts[j][2]]);
    return { i0: 0, p: 0, w, pts, dist: 180, land: 180, t: 2 * Lg.t, turn: 0, reflect: false, k: 0 };
  }
  /* what kind of wave a ray is, from where it turned */
  function branchOf(r, outer) {
    if (r.stop != null) return 'Sx';
    const deep = r.k <= 1;
    if (r.w === 'S') return deep ? 'Sc' : 'S';
    if (!deep) return 'P';
    if (outer === 'solid') return 'Pc';
    return r.k === 1 ? 'PKP' : r.reflect ? 'PKiKP' : 'PKIKP';
  }
  const BRANCH = {
    P: { name: 'P', long: 'P through the mantle' }, PKP: { name: 'PKP', long: 'P bent through the outer core' },
    PKiKP: { name: 'PKiKP', long: 'P bounced off the inner core' }, PKIKP: { name: 'PKIKP', long: 'P through the inner core' },
    Pc: { name: 'P', long: 'P through the solid core' }, S: { name: 'S', long: 'S through the mantle' },
    Sc: { name: 'S', long: 'S through the solid core' }, Sx: { name: 'S', long: 'S stopped by the liquid core' }
  };
  /* a dense fan of rays for one wave: every arrival at every distance comes from this table.
     The angles crowd round the rays that just touch the core or the inner core, where a hair's breadth at the
     quake is degrees at the far side: without them the edges of the shadows sit up to half a degree out. */
  function fanAngles(w, M) {
    const A = [0];
    for (let k = 1; k * 0.04 < 24; k++) A.push(k * 0.04);         // dense where the core rays leave
    for (let i0 = 24; i0 < 89.5; i0 += 0.25) A.push(i0);
    for (const k of [0, 1]) for (const g of [M[k], M[k + 1]]) {     // the top of the inner core, then of the outer; each side of it
      const v = w === 'P' ? g.vp : g.vs, r = M[k].r1, vr = v(r / RE);
      if (!(vr > 0)) continue;
      const s = r / vr * vSurf(w) / RE;
      if (s >= 1) continue;
      const ic = Math.asin(s) * 180 / Math.PI;
      for (const e of [1e-7, 1e-5, 1e-4, 5e-4, 1.5e-3]) A.push(ic * (1 - e), ic * (1 + e));
    }
    A.sort((x, y) => x - y);
    return A.filter((x, i) => i === 0 || x - A[i - 1] > 1e-8);
  }
  /* the table built a few rays at a time, so no frame waits for it: job.advance(n) does n more rays.
     Every few degrees one ray keeps its path (r.path = [r, θ, t, r, θ, t…]) for the wave fronts */
  function fanJob(w, outer, inner) {
    const M = earthOf(outer, inner), A = fanAngles(w, M), rows = [];
    let kept = -1, keptD = 0;
    const job = { w, rows, total: A.length, done: false, advance(n) {
      for (let c = 0; c < n && rows.length < A.length; c++) {
        const i0 = A[rows.length], r = ray(i0, w, M, 16);
        r.b = branchOf(r, outer);
        const gap = i0 < 13.2 ? 0.3 : i0 < 14.2 ? 0.1 : i0 < 24 ? 0.45 : 1.2, last = rows[rows.length - 1];
        if (kept < 0 || i0 - kept >= gap || last.b !== r.b || Math.abs(r.dist - keptD) > 4) {
          kept = i0; keptD = r.dist; r.path = new Float32Array(r.pts.length * 3);
          r.pts.forEach((q, j) => { r.path[3 * j] = q[0]; r.path[3 * j + 1] = q[1]; r.path[3 * j + 2] = q[2]; });
        }
        r.pts = null; rows.push(r);                                // the table keeps numbers, and a few paths
      }
      job.done = rows.length >= A.length;
      return job.done;
    } };
    return job;
  }
  function fanTable(w, outer, inner) { const j = fanJob(w, outer, inner); j.advance(1e9); return j.rows; }
  /* two neighbouring rays are one stretch of one wave: of the same kind, or, in a solid core, simply the next ray
     down (the speeds run on without a step, so nothing separates a ray that brushes the core from one that enters) */
  const SOLIDB = { P: 'P', Pc: 'P', S: 'S', Sc: 'S' };
  const joined = (a, b) => a.stop == null && b.stop == null && Math.abs(b.i0 - a.i0) <= 0.3 && Math.abs(b.land - a.land) <= 12 &&
    (a.b === b.b || (!!SOLIDB[a.b] && SOLIDB[a.b] === SOLIDB[b.b]));
  /* how strong a bundle of rays comes up: the bracket j, widened to 0.04° at the quake so that the hair-fine rays by an edge do not
     stand for a whole wave (a real wave has width). i0 in radians. Next to the point opposite, for the steepest rays, sin i₀ and
     sin Δ go to nought together and their ratio is di₀/dΔ */
  function strength(T, j, land, i0) {
    let a = j - 1, b = j;
    while (T[b].i0 - T[a].i0 < 0.0399) {
      const down = a > 0 && joined(T[a - 1], T[a]), up = b < T.length - 1 && joined(T[b], T[b + 1]);
      if (up && (!down || T[b + 1].i0 - T[j].i0 <= T[j].i0 - T[a - 1].i0)) b++; else if (down) a--; else break;
    }
    let dD = 0;
    for (let q = a + 1; q <= b; q++) dD += Math.abs(T[q].land - T[q - 1].land) * Math.PI / 180;
    const di = (T[b].i0 - T[a].i0) * Math.PI / 180, near = i0 < 0.01 && land > 170;
    const ring = near ? di / dD : Math.sin(i0) / Math.max(0.03, Math.sin(land * Math.PI / 180));
    return Math.sqrt(ring * di / (Math.max(dD, di * 0.05) * Math.cos(i0)));
  }
  /* every wave that reaches a station at land° from the quake: time and relative strength.
     Strength is geometric spreading: the energy the rays between two take-off angles carry, spread
     over the ring of surface they land on (∝ sin i₀·di₀ / (sin Δ·dΔ·cos i₀)) */
  function arrivalsAt(T, land) {
    const out = [];
    for (let j = 1; j < T.length; j++) {
      const a = T[j - 1], b = T[j];
      if (!joined(a, b)) continue;
      const lo = Math.min(a.land, b.land), hi = Math.max(a.land, b.land);
      if (land < lo || land > hi || hi === lo) continue;
      const f = (land - a.land) / (b.land - a.land), i0 = (a.i0 + (b.i0 - a.i0) * f) * Math.PI / 180;
      out.push({ t: a.t + (b.t - a.t) * f, amp: strength(T, j, land, i0), b: a.i0 < b.i0 ? a.b : b.b, i0: i0 * 180 / Math.PI });
    }
    out.sort((x, y) => x.t - y.t);
    // one arrival per branch and time: neighbouring brackets of one branch are the same wave
    return out.filter((q, i) => !out.slice(0, i).some(o => o.b === q.b && Math.abs(o.t - q.t) < 4));
  }
  const firstOf = (A, pred) => { const a = A.find(pred || (() => true)); return a ? a.t : null; };
  /* the surface waves: along the ground at 3.7 km/s */
  const V_SURF = 3.7;
  const surfaceTime = land => land * Math.PI / 180 * RE / V_SURF;
  /* the Earth's mass, gravity and pressure, from PREM's densities alone */
  let INSIDE = null;
  function interior() { return INSIDE || (INSIDE = weighEarth()); }
  function weighEarth() {
    const G = 6.674e-11, n = 6371, dr = 1000;                        // 1 km shells
    let lay = PREM[0];                                             // the layer last looked in: neighbours are asked for one after another
    const rho = r => { if (r < lay.r0 || r > lay.r1) lay = PREM.find(s => r >= s.r0 && r <= s.r1) || PREM[PREM.length - 1]; return lay.rho(r / RE) * 1000; };
    const m = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) { const r = (i - 0.5) * dr; m[i] = m[i - 1] + 4 * Math.PI * r * r * rho(r / 1000) * dr; }
    const g = r => r > 0 ? G * m[Math.round(r)] / Math.pow(r * 1000, 2) : 0;
    const P = new Float64Array(n + 1);
    for (let i = n - 1; i >= 0; i--) { const r = i + 0.5; P[i] = P[i + 1] + rho(r) * g(r) * dr; }
    return { mass: m[n], gSurf: g(n), P: r => P[Math.round(clamp(r, 0, n))], rho: r => rho(r) / 1000, g };
  }

  /* ============================================================
     THE HYDROSPHERE — where Earth's water is, and how long it stays
     Volumes from Gleick (1996), the table the USGS publishes; yearly flows
     from Trenberth et al. (2007), with the land's share split into soil,
     plants, groundwater, rivers and lakes so every reservoir balances.
     A reservoir's residence time is its volume over its outflow.
     ============================================================ */
  const RES = [                                                // thousand km³
    { k: 'ocean', name: 'Oceans', v: 1338000, fresh: false, col: '#2E7FD0' },
    { k: 'ice', name: 'Ice sheets and glaciers', v: 24064, fresh: true, col: '#DCEBFA' },
    { k: 'ground', name: 'Groundwater', v: 23400, fresh: 'half', col: '#7D6A55' },
    { k: 'lakes', name: 'Lakes', v: 176.4, fresh: 'half', col: '#3FA7C9' },
    { k: 'soil', name: 'Soil moisture', v: 16.5, fresh: true, col: '#8C6F3E' },
    { k: 'air', name: 'The air (vapour and clouds)', v: 12.9, fresh: true, col: '#CFE6FF' },
    { k: 'rivers', name: 'Rivers', v: 2.12, fresh: true, col: '#57C3E8' },
    { k: 'life', name: 'Living things', v: 1.12, fresh: true, col: '#6FC46A' }
  ];
  const RESK = {}; RES.forEach((r, i) => { RESK[r.k] = i; });
  const WFLUX = [                                              // thousand km³ a year
    ['ocean', 'air', 413, 'evaporation'], ['air', 'ocean', 373, 'rain and snow on the sea'], ['air', 'soil', 110.5, 'rain on land'],
    ['air', 'ice', 2.5, 'snow on the ice sheets'], ['ice', 'ocean', 2.5, 'icebergs and meltwater'],
    ['soil', 'air', 24, 'evaporation from soil'], ['soil', 'life', 45, 'roots drink'], ['life', 'air', 45, 'leaves breathe out (transpiration)'],
    ['soil', 'ground', 13, 'soaks down (recharge)'], ['soil', 'rivers', 28.5, 'runs off'], ['ground', 'rivers', 12, 'springs and seepage'],
    ['ground', 'ocean', 1, 'seeps into the sea'], ['rivers', 'lakes', 10, 'fills lakes'], ['lakes', 'rivers', 6, 'drains out'],
    ['lakes', 'air', 4, 'evaporation from lakes'], ['rivers', 'ocean', 36.5, 'rivers reach the sea']
  ];
  const WOUT = RES.map(r => WFLUX.filter(f => f[0] === r.k).reduce((s, f) => s + f[2], 0));
  const residence = k => RES[RESK[k]].v / WOUT[RESK[k]];      // years
  const WATER_TOTAL = RES.reduce((s, r) => s + r.v, 0);        // thousand km³
  const OCEAN_AREA = 3.618e8;                                  // km²
  /* sea-level equivalents of the land ice (m): BedMachine Antarctica (Morlighem 2020) and Greenland
     (Morlighem 2017), and all other glaciers (Farinotti 2019) */
  const SLE = { antarctica: 57.9, greenland: 7.42, glaciers: 0.32 };
  const SLE_ALL = SLE.antarctica + SLE.greenland + SLE.glaciers;
  const riseByVolume = f => f * RES[RESK.ice].v * 1000 / OCEAN_AREA * 1000;     // m: melted volume spread over the ocean
  const ballD = kkm3 => 2 * Math.cbrt(3 * kkm3 * 1000 / (4 * Math.PI));        // km across, for a volume in thousand km³
  /* the balls the USGS drew: all water; all fresh water; liquid fresh water; lakes and rivers.
     Fresh groundwater is 10.53 of the 23.4 million km³; fresh lakes 91 of 176 thousand; swamps 11.47 thousand */
  function ballsOf(melt) {
    const ice = RES[RESK.ice].v * (1 - melt);
    const liquidFresh = 10530 + 91 + 11.47 + 2.12;
    return [
      { k: 'all', name: 'All the water on Earth', v: WATER_TOTAL + 300 + 11.47, col: '#3F8FE0' },
      { k: 'fresh', name: 'All the fresh water', v: ice + 300 * (1 - melt) + liquidFresh + 16.5 + 12.9 + 1.12, col: '#9FD4FF' },
      { k: 'liquid', name: 'Fresh liquid water', v: liquidFresh, col: '#6FC1F2' },
      { k: 'surface', name: 'Fresh lakes and rivers', v: 91 + 2.12, col: '#B6F0FF' }
    ].map(b => Object.assign(b, { d: ballD(b.v) }));
  }
  /* the waters a student can lift, in thousand km³ (the same USGS table; fresh lakes and fresh groundwater only, because
     RES holds fresh and salt together). 'has' names the rivers inside "lakes and rivers": one water cannot fill two balls */
  const LIFT = [
    { k: 'sea', v: 1338000, salt: true }, { k: 'ice', v: 24064 }, { k: 'ground', v: 10530 }, { k: 'lakes', v: 91 + 2.12, has: 'rivers' },
    { k: 'soil', v: 16.5 }, { k: 'air', v: 12.9 }, { k: 'rivers', v: 2.12 }
  ].map(q => Object.assign(q, { d: ballD(q.v) }));
  const LIFTK = {}; LIFT.forEach(q => { LIFTK[q.k] = q; });
  const FRESH_TOTAL = ballsOf(0)[1].v;                          // all the fresh water, ground ice and swamps included: 35,029 thousand km³
  const litresIn100 = k => LIFTK[k].salt ? null : LIFTK[k].v / FRESH_TOTAL * 100;   // litres out of 100 litres of fresh water
  /* the expected share of tagged water in each reservoir after t years: p(t) = p(0)·e^{Qt},
     by scaling and squaring (the rates span nine days to ten thousand years, so no simple stepping) */
  const WQ = (() => {
    const n = RES.length, Q = RES.map(() => new Float64Array(n));
    WFLUX.forEach(([a, b, f]) => { const i = RESK[a], j = RESK[b]; Q[i][j] += f / RES[i].v; Q[i][i] -= f / RES[i].v; });
    return Q;
  })();
  function mmul(A, B) {
    const n = A.length, C = A.map(() => new Float64Array(n));
    for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) { const a = A[i][k]; if (a) for (let j = 0; j < n; j++) C[i][j] += a * B[k][j]; }
    return C;
  }
  function expQ(t) {
    const n = WQ.length;
    let s = 0; const nrm = Math.max(...WQ.map(r => r.reduce((a, b) => a + Math.abs(b), 0))) * t;
    while (nrm / Math.pow(2, s) > 0.5) s++;
    const X = WQ.map(r => r.map(v => v * t / Math.pow(2, s)));
    let E = X.map((r, i) => r.map((_, j) => i === j ? 1 : 0)), term = E.map(r => Float64Array.from(r));
    for (let k = 1; k <= 12; k++) { term = mmul(term, X).map(r => r.map(v => v / k)); E = E.map((r, i) => r.map((v, j) => v + term[i][j])); }
    for (let i = 0; i < s; i++) E = mmul(E, E);
    return E;
  }
  const expected = (from, t) => Array.from(expQ(t)[RESK[from]]);
  /* one tagged molecule's next hop: an exponential wait, then a destination in proportion to the flows out */
  function hop(rng, k) {
    const i = RESK[k], outs = WFLUX.filter(f => f[0] === k), tot = WOUT[i];
    let u = rng() * tot, to = outs[outs.length - 1][1];
    for (const f of outs) { if (u < f[2]) { to = f[1]; break; } u -= f[2]; }
    return { to, wait: -Math.log(1 - rng()) * RES[i].v / tot };
  }

  /* ============================================================
     THE ATMOSPHERE — a radiosonde through a layered sky
     Temperature against height for three climates: the US Standard Atmosphere
     (1976) for the middle latitudes, and the AFGL tropical and subarctic-winter
     profiles (Anderson et al. 1986). Pressure follows from the hydrostatic law,
     layer by layer: dP/dz = −ρg with ρ = PM/(RT).
     ============================================================ */
  const G0 = 9.80665, M_AIR = 0.0289644, R_GAS = 8.31446, M_HE = 0.0040026, P0 = 101325;
  const CLIMATES = {
    tropics: { name: 'a coast near the equator', short: 'the tropics', nodes: [[0, 299.7], [17, 194.8], [20, 206.7], [25, 221.4], [30, 232.3], [40, 254.0], [47.5, 269.6], [50, 270.2]] },
    mid: { name: 'a coast in the middle latitudes', short: 'the middle latitudes', nodes: [[0, 288.15], [11, 216.65], [20, 216.65], [32, 228.65], [47, 270.65], [50, 270.65]] },
    polar: { name: 'a coast near the pole, in winter', short: 'a polar winter', nodes: [[0, 257.2], [1, 259.1], [9, 217.2], [25, 214.0], [30, 217.4], [40, 243.2], [50, 265.7]] }
  };
  const AIRC = {};
  function airOf(site) {
    if (AIRC[site]) return AIRC[site];
    const N = CLIMATES[site].nodes, lay = [];
    let P = P0;
    for (let i = 0; i < N.length - 1; i++) {
      const [z0, T0] = N[i], [z1, T1] = N[i + 1], Lr = (T1 - T0) / ((z1 - z0) * 1000);
      lay.push({ z0, z1, T0, L: Lr, P0: P });
      const dz = (z1 - z0) * 1000;
      P = Math.abs(Lr) < 1e-9 ? P * Math.exp(-G0 * M_AIR * dz / (R_GAS * T0)) : P * Math.pow((T0 + Lr * dz) / T0, -G0 * M_AIR / (R_GAS * Lr));
    }
    const at = z => {
      z = clamp(z, 0, 50);
      const l = lay.find(q => z <= q.z1) || lay[lay.length - 1];
      const dz = (z - l.z0) * 1000, T = l.T0 + l.L * dz;
      const P = Math.abs(l.L) < 1e-9 ? l.P0 * Math.exp(-G0 * M_AIR * dz / (R_GAS * l.T0)) : l.P0 * Math.pow(T / l.T0, -G0 * M_AIR / (R_GAS * l.L));
      return { T, P, rho: P * M_AIR / (R_GAS * T) };
    };
    return (AIRC[site] = at);
  }
  const heightWhereP = (site, frac) => { const A = airOf(site); let a = 0, b = 50; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (A(c).P > P0 * frac) a = c; else b = c; } return (a + b) / 2; };
  /* the tropopause, as the WMO defines it: the lowest height, above any inversion at the ground, where the
     air stops cooling by more than 2 °C per km */
  function tropopause(site) {
    const N = CLIMATES[site].nodes;
    for (let i = 1; i < N.length - 1; i++) {
      if (N[i][0] < 2) continue;
      const lapse = -(N[i + 1][1] - N[i][1]) / (N[i + 1][0] - N[i][0]);
      if (lapse <= 2) return N[i];
    }
    return N[1];
  }
  /* latex sounding balloons (Totex's published burst diameters), filled with helium */
  const BALLOONS = { 350: { m: 0.35, burst: 4.72 }, 600: { m: 0.60, burst: 6.02 }, 1200: { m: 1.20, burst: 8.63 } };
  const PAYLOAD = 0.25;                                        // kg: radiosonde, string and parachute
  /* the drag of a balloon across the drag crisis: 0.47 at low Reynolds number, 0.25 above it */
  const cdBalloon = Re => 0.25 + 0.22 / (1 + Math.pow(Re / 2.5e5, 4));
  const MU_AIR = T => 1.458e-6 * Math.pow(T, 1.5) / (T + 110.4);  // Sutherland's law
  function balloon(site, type, D0) {
    const a0 = airOf(site)(0), V0 = Math.PI / 6 * D0 * D0 * D0;
    return { site, type, D0, mHe: a0.P * M_HE / (R_GAS * a0.T) * V0, z: 0, v: 0, t: 0, D: D0, burst: null, landed: null, up: true };
  }
  /* a balloon rises at the speed where its drag balances its free lift; its helium swells as the
     pressure falls (V ∝ T/P), and it bursts at its rated diameter. Then the sonde falls under its parachute */
  function flyTo(B, tEnd) {
    const A = airOf(B.site), bt = BALLOONS[B.type];
    while (B.t < tEnd - 1e-9) {
      const dt = Math.min(1, tEnd - B.t), q = A(B.z / 1000);
      if (B.up) {
        const V = B.mHe * R_GAS * q.T / (q.P * M_HE);
        B.D = Math.cbrt(6 * V / Math.PI);
        if (B.D >= bt.burst) { B.up = false; B.burst = { z: B.z, t: B.t, D: B.D }; continue; }
        const lift = (q.rho * V - B.mHe - bt.m - PAYLOAD) * G0, Ar = Math.PI * B.D * B.D / 4;
        if (lift <= 0 && B.z <= 0) { B.grounded = true; B.v = 0; B.t = tEnd; break; }
        let v = 5;
        for (let it = 0; it < 6; it++) { const Cd = cdBalloon(q.rho * v * B.D / MU_AIR(q.T)); v = lift > 0 ? Math.sqrt(2 * lift / (q.rho * Cd * Ar)) : 0; }
        B.v = v;
      } else {
        const m = PAYLOAD + 0.1, Ac = 0.2;                     // the sonde, a shred of balloon, a half-metre parachute
        B.v = -Math.sqrt(2 * m * G0 / (q.rho * 1.3 * Ac));
        if (B.z <= 0) { B.z = 0; B.v = 0; if (B.landed == null) B.landed = B.t; B.t = tEnd; break; }
      }
      B.z = Math.max(0, B.z + B.v * dt); B.t += dt;
    }
    return B;
  }
  const ascentRate = (site, type, D0) => { const B = flyTo(balloon(site, type, D0), 1); return B.v; };
  /* the free lift in kg: what the helium can carry beyond itself, the rubber and the sonde. The helium and the air it pushes
     aside swell alike (same T, same P), so this number is the same at every height: a balloon that leaves the ground never stalls */
  const freeLift = (site, type, D0) => { const B = balloon(site, type, D0); return B.mHe * (M_AIR / M_HE - 1) - BALLOONS[type].m - PAYLOAD; };
  const sizeAt = (B, q) => Math.cbrt(6 / Math.PI * B.mHe * R_GAS * q.T / (q.P * M_HE));
  function climbSpeed(B, q) {                                   // m/s, where the drag of the air equals the free lift
    const D = sizeAt(B, q), lift = (B.mHe * (M_AIR / M_HE - 1) - BALLOONS[B.type].m - PAYLOAD) * G0;
    if (lift <= 0) return 0;
    let v = 5;
    for (let it = 0; it < 8; it++) { const Cd = cdBalloon(q.rho * v * D / MU_AIR(q.T)); v = Math.sqrt(8 * lift / (q.rho * Cd * Math.PI * D * D)); }
    return v;
  }
  /* the whole flight, worked out once and kept: the burst height is where the helium's size reaches the rubber's limit (found
     by halving, no time step in it) and the time is ∫dz/v up to there. Then down under the parachute.
     flightAt() reads it at any moment, so the stage, the graph and the verdict all quote one flight */
  const PLANS = {};
  function flightPlan(site, type, D0) {
    const key = site + '|' + type + '|' + (+D0).toFixed(4);
    if (PLANS[key]) return PLANS[key];
    const A = airOf(site), B = balloon(site, type, D0), lift = freeLift(site, type, D0), burstD = BALLOONS[type].burst;
    const F = { site, type, D0, mHe: B.mHe, mol: B.mHe / M_HE, lift, lifts: lift > 0, burst: null, tLand: null, v0: climbSpeed(B, A(0)), z: null, t: null, dn: null };
    if (F.lifts) {
      let a = 0, b = 50;
      for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (sizeAt(B, A(c)) < burstD) a = c; else b = c; }
      const zb = (a + b) / 2, n = 120, h = zb / n;
      F.z = new Float64Array(n + 1); F.t = new Float64Array(n + 1); F.dn = new Float64Array(n + 1);
      let v0 = F.v0;
      const fall = q => Math.sqrt(2 * (PAYLOAD + 0.1) * G0 / (q.rho * 1.3 * 0.2));
      let f0 = fall(A(0));
      for (let i = 1; i <= n; i++) {
        const qm = A((i - 0.5) * h), q1 = A(i * h), vm = climbSpeed(B, qm), v1 = climbSpeed(B, q1), f1 = fall(q1);
        F.z[i] = i * h;
        F.t[i] = F.t[i - 1] + h * 1000 / 6 * (1 / v0 + 4 / vm + 1 / v1);            // Simpson's rule
        F.dn[i] = F.dn[i - 1] + h * 1000 / 6 * (1 / f0 + 4 / fall(qm) + 1 / f1);     // seconds to fall from here to the ground
        v0 = v1; f0 = f1;
      }
      F.burst = { z: zb * 1000, t: F.t[n], D: burstD };
      F.tLand = F.t[n] + F.dn[n];
    }
    return (PLANS[key] = F);
  }
  function readAt(xs, ys, x) {                                 // y at x, xs rising
    let a = 0, b = xs.length - 1;
    if (x <= xs[0]) return ys[0]; if (x >= xs[b]) return ys[b];
    while (b - a > 1) { const c = (a + b) >> 1; if (xs[c] <= x) a = c; else b = c; }
    return ys[a] + (ys[b] - ys[a]) * (x - xs[a]) / (xs[b] - xs[a]);
  }
  function flightAt(F, t) {
    const A = airOf(F.site);
    let z = 0, up = false, state = 'ground';
    if (F.lifts) {
      if (t < F.burst.t) { z = readAt(F.t, F.z, t); up = true; state = 'up'; }
      else if (t < F.tLand) { z = readAt(F.dn, F.z, F.tLand - t); state = 'down'; }
      else state = 'landed';
    }
    const q = A(z), B = { mHe: F.mHe, type: F.type }, whole = state === 'up' || state === 'ground';
    return { z: z * 1000, D: whole ? sizeAt(B, q) : 0, T: q.T, P: q.P, rho: q.rho, up, state, v: state === 'up' ? climbSpeed(B, q) : 0 };
  }
  const burstOf = (site, type, D0) => flightPlan(site, type, D0).burst;

  /* ============================================================
     THE BIOSPHERE — the Miami model (Lieth 1975)
     Net primary productivity in grams of dry plant matter per square metre
     per year is the smaller of a temperature-limited and a rain-limited value,
     each fitted by Lieth to measured productivity across the world's biomes.
     ============================================================ */
  const nppT = T => 3000 / (1 + Math.exp(1.315 - 0.119 * T));
  const nppP = P => 3000 * (1 - Math.exp(-0.000664 * P));
  const npp = (T, P) => Math.min(nppT(T), nppP(P));
  const limitOf = (T, P) => { const a = nppT(T), b = nppP(P); return Math.abs(a - b) / Math.max(a, b) < 0.06 ? 'both' : a < b ? 'warmth' : 'water'; };
  /* annual mean temperature (°C) and rainfall (mm): ESTIMATES, rounded values typical of each place, not checked here
     against a table of climate normals. Call them "in this lab" */
  const PLACES = [
    { k: 'manaus', name: 'Manaus, Brazil', lat: -3.1, lon: -60.0, T: 27.6, P: 2300, biome: 'tropical rainforest' },
    { k: 'kisangani', name: 'Kisangani, DR Congo', lat: 0.5, lon: 25.2, T: 25.3, P: 1750, biome: 'tropical rainforest' },
    { k: 'mumbai', name: 'Mumbai, India', lat: 19.1, lon: 72.9, T: 27.4, P: 2200, biome: 'tropical seasonal forest' },
    { k: 'nairobi', name: 'Nairobi, Kenya', lat: -1.3, lon: 36.8, T: 19.0, P: 900, biome: 'savanna' },
    { k: 'delhi', name: 'Delhi, India', lat: 28.6, lon: 77.2, T: 25.3, P: 800, biome: 'dry forest and scrub' },
    { k: 'timbuktu', name: 'Timbuktu, Mali', lat: 16.8, lon: -3.0, T: 29.0, P: 200, biome: 'semi-desert' },
    { k: 'cairo', name: 'Cairo, Egypt', lat: 30.0, lon: 31.2, T: 22.5, P: 25, biome: 'hot desert' },
    { k: 'death', name: 'Death Valley, USA', lat: 36.5, lon: -116.9, T: 25.1, P: 60, biome: 'hot desert' },
    { k: 'forks', name: 'Forks, Washington, USA', lat: 47.9, lon: -124.4, T: 10.0, P: 3000, biome: 'temperate rainforest' },
    { k: 'london', name: 'London, UK', lat: 51.5, lon: -0.1, T: 11.3, P: 620, biome: 'temperate forest' },
    { k: 'chicago', name: 'Chicago, USA', lat: 41.9, lon: -87.6, T: 10.4, P: 950, biome: 'temperate forest and prairie' },
    { k: 'moscow', name: 'Moscow, Russia', lat: 55.8, lon: 37.6, T: 5.8, P: 700, biome: 'mixed and boreal forest' },
    { k: 'ulaanbaatar', name: 'Ulaanbaatar, Mongolia', lat: 47.9, lon: 106.9, T: -0.4, P: 270, biome: 'cold steppe' },
    { k: 'yakutsk', name: 'Yakutsk, Russia', lat: 62.0, lon: 129.7, T: -8.8, P: 240, biome: 'taiga (boreal forest)' },
    { k: 'utqiagvik', name: 'Utqiaġvik, Alaska', lat: 71.3, lon: -156.8, T: -11.2, P: 115, biome: 'tundra' },
    { k: 'vostok', name: 'Vostok Station, Antarctica', lat: -78.5, lon: 106.8, T: -55.0, P: 22, biome: 'ice sheet' }
  ];
  const PLACEK = {}; PLACES.forEach(q => { PLACEK[q.k] = q; });
  /* how far life reaches, km from sea level. Bird: a Rüppell's vulture hit by an airliner at 37,000 ft (Laybourne, Wilson
     Bulletin 86, 1974). Rock: about 5 km (Deep Carbon Observatory, 2018, as reported). The other two are not checked here */
  const LIFE_RANGE = { deepRock: -5.0, trench: -10.9, bird: 11.3, spider: 6.7 };

  /* ============================================================
     LINKS — carbon through the four spheres
     Five stores: the air; land plants and soil (the biosphere); the ocean's
     mixed layer, its middle and its deep water (the hydrosphere); the
     geosphere's fossil fuels feed the air. Plants take up more CO₂ as it
     rises (β); the ocean's surface buffers what it takes (the Revelle factor,
     10). Emissions are the Global Carbon Budget's. The air–sea exchange (0.12 a
     year, from the gross flux) and the deep ocean's ventilation (a thousand
     years) are physical; the mixing into the ocean's middle and β were fitted
     once to the ice-core and Mauna Loa record and the measured sinks.
     ============================================================ */
  const PPM = 2.124;                                           // GtC in the air per ppm of CO₂
  const FOSSIL = [[1750, 0.003], [1800, 0.008], [1850, 0.054], [1860, 0.091], [1870, 0.147], [1880, 0.236], [1890, 0.356], [1900, 0.534],
    [1910, 0.819], [1920, 0.932], [1930, 1.053], [1940, 1.299], [1950, 1.63], [1960, 2.57], [1970, 4.05], [1980, 5.29], [1990, 6.13],
    [2000, 6.75], [2010, 9.06], [2015, 9.63], [2019, 9.9], [2020, 9.46], [2023, 10.1]];
  const LANDUSE = [[1750, 0.35], [1800, 0.5], [1850, 0.9], [1900, 1.0], [1950, 1.6], [1960, 1.6], [1970, 1.5], [1980, 1.5], [1990, 1.6], [2000, 1.5], [2010, 1.4], [2020, 1.2], [2023, 1.1]];
  const CO2_OBS = [[1750, 277], [1800, 283], [1850, 285.2], [1900, 295.7], [1925, 305], [1950, 311.3], [1959, 315.98], [1965, 320.04], [1970, 325.68], [1975, 331.11],
    [1980, 338.75], [1985, 346.12], [1990, 354.39], [1995, 360.82], [2000, 369.71], [2005, 379.98], [2010, 389.90], [2015, 401.01], [2020, 414.21], [2023, 421.08]];
  const lerpT = (T, y) => { if (y <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (y <= T[i][0]) { const [a, va] = T[i - 1], [b, vb] = T[i]; return va + (vb - va) * (y - a) / (b - a); } return T[T.length - 1][1]; };
  const CARB = { ka: 0.12, kmi: 0.07862, kid: 0.0015, beta: 0.10800, xi: 10, A0: 277 * PPM, V0: 550, L0: 1500, M0: 900, I0: 9000, D0: 28100, NPP0: 60, VOLC: 0.1 };
  const FUTURE = {
    hold: y => 10.1, stop: y => y < 2030 ? 10.1 : 0,
    double: y => 10.1 * (1 + clamp((y - 2023) / 57, 0, 1)), none: () => 0
  };
  function carbonStart() {
    const c = CARB;
    return { y: 1750, A: c.A0, V: c.V0, Ls: c.L0, M: c.M0, I: c.I0, D: c.D0, fossilOut: 0, cumE: 0, cumOcean: 0, cumLand: 0, f: null,
      dV: 0, dL: 0, cumFossil: 0, cumClear: 0, cumRegrow: 0 };
  }
  function carbonRates(C, o) {
    const c = CARB, y = C.y;
    const ef = o.fossil === 'none' ? 0 : y <= 2023 ? lerpT(FOSSIL, y) : o.fossil === 'stop' ? (y < (o.stopY || 2030) ? 10.1 : 0) : FUTURE[o.fossil](y);
    const el = o.clearing ? (y <= 2023 ? lerpT(LANDUSE, y) : o.fossil === 'stop' && y >= (o.stopY || 2030) ? 0 : 1.1) : 0;
    const npp = c.NPP0 * (1 + (o.plants ? c.beta : 0) * Math.log(C.A / c.A0));
    const Aeq = c.A0 * (1 + c.xi * (C.M - c.M0) / c.M0);
    const open = o.ocean && !(o.shut != null && o.shut < 2023 && y > o.shut - 0.05);   // the sea's lid: shut in this year; 2023 = never
    const fas = open ? c.ka * (C.A - Aeq) : 0;
    const fmi = c.kmi * (C.M / c.M0 - C.I / c.I0) * c.M0, fid = c.kid * (C.I / c.I0 - C.D / c.D0) * c.I0;
    const litter = C.V * c.NPP0 / c.V0, decay = C.Ls * c.NPP0 / c.L0;
    return { ef, el, npp, fas, fmi, fid, litter, decay, volc: c.VOLC, weather: c.VOLC };
  }
  /* WHY THE LAND STILL TAKES CARBON WITH "plants" OFF. Clearing takes carbon out of the living store but not the ground it grew
     on: NPP stays 60 GtC a year, so the thinned forest and its soil fill up again. That regrowth is most of the land's uptake.
     dV and dL follow it alone: the shortfall clearing has left in plants and in soil. The model is linear in both, so
         uptake of the land = regrowth (cumRegrow) + the extra growth that extra CO₂ gives (cumLand − cumRegrow)
     exactly, whatever the switches. This only reads the run; it changes nothing in it */
  function carbonStep(C, dt, o) {
    const r = carbonRates(C, o);
    C.A += (r.ef + r.el - r.npp + r.decay - r.fas + r.volc - r.weather) * dt;
    C.V += (r.npp - r.litter - r.el) * dt; C.Ls += (r.litter - r.decay) * dt;
    C.M += (r.fas - r.fmi) * dt; C.I += (r.fmi - r.fid) * dt; C.D += r.fid * dt;
    const lit = C.dV * CARB.NPP0 / CARB.V0, dec = C.dL * CARB.NPP0 / CARB.L0;
    C.dV += (-lit - r.el) * dt; C.dL += (lit - dec) * dt;
    C.fossilOut += r.ef * dt;
    if (C.y >= 1850) { C.cumE += (r.ef + r.el) * dt; C.cumOcean += r.fas * dt; C.cumLand += (r.npp - r.decay) * dt;
      C.cumFossil += r.ef * dt; C.cumClear += r.el * dt; C.cumRegrow -= dec * dt; }
    C.y = Math.round((C.y + dt) * 1e6) / 1e6; C.f = r;            // no drift: 2030 is 2030, so an event starts in its own year
    return C;
  }
  function carbonRun(o, y1) {
    const C = carbonStart(), rows = [];
    while (C.y < y1 - 1e-9) {
      carbonStep(C, 0.1, o);
      if (Math.abs(C.y - Math.round(C.y)) < 0.05) rows.push({ y: Math.round(C.y), ppm: C.A / PPM, cumE: C.cumE, cumOcean: C.cumOcean, cumLand: C.cumLand, air: C.A - CARB.A0, f: C.f });
    }
    return rows;
  }

  /* ============================================================================================================
     THE FIVE EXPERIMENTS: what each run measures, and its verdict
     ============================================================================================================ */
  const BASE = {
    setup: 'geo',
    outer: 'liquid', inner: 'solid', station: 150,
    liftA: 'ice', liftB: 'lakes', ring: 150,                       // the two cradles, and the student's ring (km across)
    site: 'mid', bal: 600, fill: 2.0, partner: 1.5,                 // one rubber for both; 350 and 1200 g stay in BALLOONS
    place: 'yakutsk', warm: 0, wet: 100,                            // °C, % more rain (100 = twice)
    shut: 1850, event: 'lid', stopY: 2030, fossil: 'hold', clearing: true, ocean: true, plants: true,
    release: 'air', melt: 0                                         // kept for the undrawn water-cycle model
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  function rnd(S) { S.seed = (S.seed * 16807) % 2147483647; return (S.seed - 1) / 2147483646; }
  function gauss(S) { let u = 0; for (let i = 0; i < 6; i++) u += rnd(S); return (u - 3) * Math.SQRT2; }

  /* ---------------- geo: the quake, the seismometer, the pen ---------------- */
  const QUAKE_RATE = 90;                                          // seconds of quake per second on screen
  const STATION_MIN = 12;                                         // nearer than this the rays stay in the crust and upper mantle
  const coreKey = p => p.outer === 'solid' ? 'solid|solid' : 'liquid|' + p.inner;
  const FANS = {}, JOBS = {};
  function fanOf(key, w) {
    const k = key + '|' + w;
    if (!FANS[k]) { const j = jobOf(key, w); j.advance(1e9); FANS[k] = j.rows; }
    return FANS[k];
  }
  function jobOf(key, w) {
    const k = key + '|' + w;
    if (!JOBS[k]) { const [o, i] = key.split('|'); JOBS[k] = fanJob(w, o, i); }
    return JOBS[k];
  }
  const fansOf = p => { const k = coreKey(p); return { P: fanOf(k, 'P'), S: fanOf(k, 'S') }; };
  /* call once a frame until it returns 1: the tables this core needs, and the solid Earth's S (for "S would be due").
     Asking for an arrival before then still works, but does all the rest at once (0.1 to 0.4 s) */
  function geoWarm(p, n) {
    const need = [[coreKey(p), 'P'], [coreKey(p), 'S'], ['solid|solid', 'S']].map(q => jobOf(q[0], q[1]));
    const j = need.find(q => !q.done);
    if (j && n) j.advance(n);
    else if (j) { const t0 = Date.now(); for (let c = 0; c < 20 && !j.done && Date.now() - t0 < 4; c++) j.advance(2); }   // at most 40 rays, or about 4 ms
    const u = need.filter((q, i) => need.indexOf(q) === i);
    return u.reduce((s, q) => s + q.rows.length, 0) / u.reduce((s, q) => s + q.total, 0);
  }
  /* the edge of a wave's direct light: the farthest place the last ray above the liquid core reaches */
  const EDGES = {};
  function edgeOf(p, w) {
    if (p.outer === 'solid') return null;
    const k = coreKey(p) + '|' + w;
    if (!EDGES[k]) { const r = fansOf(p)[w].find(q => q.b === w); EDGES[k] = { land: r.land, t: r.t, i0: r.i0, r }; }
    return EDGES[k];
  }
  /* P waves that creep round the core's edge, beyond the last direct P. The time is worked out: the edge, 3,480 km from
     the centre, at PREM's 13.72 km/s is 4.43 s for each degree. How fast they fade is an ESTIMATE: strength falls by a factor
     e every 4°. The theory of creeping waves (creepFade, below) puts it between 3.1° and
     7.0° for waves of 1 s, the period a short-period seismometer hears; no measured value for P was found. (A measured one for
     S: 0.079 per degree at 33.7 s, Terán-Mendieta & Valenzuela 2012, Geofísica Internacional 51.) S that creeps is left out. */
  const CREEP_S = Math.PI / 180 * R_CMB / VP_CMB;                  // s per degree
  const CREEP_FADE = 4;                                           // degrees, ESTIMATE
  /* e-folding distance (degrees) at period T for the two limiting kinds of edge: one that gives freely, one that cannot
     (first zeros 1.0188 of Ai′ and 2.3381 of Ai): decay per radian = a·2^(−1/3)·sin 60°·(ωR/v)^(1/3) */
  const creepFade = (a, T) => 180 / Math.PI / (a * Math.pow(2, -1 / 3) * Math.sin(Math.PI / 3) * Math.cbrt(TAU / T * R_CMB / VP_CMB));
  const CREEP_LIMITS = T => [creepFade(2.3381, T), creepFade(1.0188, T)];
  function creepAt(p, land) {
    const e = edgeOf(p, 'P');
    if (!e || land <= e.land) return null;
    if (e.amp == null) { const a = arrivalsAt(fansOf(p).P, e.land - 0.5).find(q => q.b === 'P'); e.amp = a.amp; }
    const far = land - e.land, s = x => Math.max(0.03, Math.sin(x * Math.PI / 180));
    return { t: e.t + CREEP_S * far, amp: e.amp * Math.exp(-far / CREEP_FADE) * Math.sqrt(s(e.land) / s(land)), b: 'Pcreep', i0: e.i0, w: 'P' };
  }
  /* what reaches a station: P and S straight through the Earth, the creeping P, the surface waves along the ground */
  const ARR = {};
  function stationArrivals(p, land) {
    const key = coreKey(p) + '|' + land;
    if (ARR[key]) return ARR[key];
    const F = fansOf(p);
    const P = arrivalsAt(F.P, land).map(a => Object.assign(a, { w: 'P' }));
    const Sw = arrivalsAt(F.S, land).map(a => Object.assign(a, { w: 'S' }));
    const creep = creepAt(p, land);
    const all = P.concat(Sw, creep ? [creep] : []).sort((a, b) => a.t - b.t);
    return (ARR[key] = { P, S: Sw, creep, surf: surfaceTime(land), all });
  }
  /* the distances no direct wave of a kind reaches: the shadow zones, measured off the fan (the creeping P is not counted) */
  const SHADOWS = {};
  function shadowsOf(p) {
    const key = coreKey(p);
    if (SHADOWS[key]) return SHADOWS[key];
    const F = fansOf(p), out = {};
    for (const w of ['P', 'S']) {
      const T = F[w], hit = new Uint8Array(361), gaps = [];
      for (let j = 1; j < T.length; j++) {
        const a = T[j - 1], b = T[j];
        if (!joined(a, b)) continue;
        const hi = Math.floor(Math.max(a.land, b.land) * 2 + 1e-9);
        for (let d = Math.ceil(Math.min(a.land, b.land) * 2 - 1e-9); d <= hi; d++) hit[d] = 1;
      }
      let a = null;
      for (let d = STATION_MIN * 2; d <= 360; d++) {
        if (!hit[d] && a == null) a = d / 2;
        if (hit[d] && a != null) { gaps.push([a, d / 2 - 0.5]); a = null; }
      }
      if (a != null) gaps.push([a, 180]);
      out[w] = gaps.filter(g => g[1] - g[0] >= 2);
    }
    return (SHADOWS[key] = out);
  }
  /* the pen. Each arrival is a wave packet; its size is the ray bundle's spreading. The wiggles are DRAWN slow enough to be
     seen (9 s for P, 15 s for S; real ones are quicker), and gains, decay of the coda and the resting wobble are ESTIMATES set so
     that a wave is or is not told apart from the wobble as in real records. The paper stops before the surface waves:
     penAt leaves them out, motionAt has them */
  const PEN_REST = 0.02 * 1.6;                                    // the largest swing of the resting pen
  const penRest = t => 0.02 * (Math.sin(t * 0.73) + 0.6 * Math.sin(t * 1.91 + 1.3));
  function packet(a, t) {
    const tau = t - a.t, S_ = a.w === 'S';
    if (tau <= 0) return 0;
    return Math.min(1.6, a.amp * (S_ ? 5.5 : 3.2)) * (1 - Math.exp(-tau / (S_ ? 6 : 4))) * Math.exp(-tau / (S_ ? 110 : 70)) * Math.sin(TAU * tau / (S_ ? 15 : 9));
  }
  function penAt(A, t) { let m = penRest(t); for (const a of A.all) if (t > a.t) m += packet(a, t); return m; }
  function motionAt(A, land, t) {
    let m = penAt(A, t);
    const ts = t - A.surf;
    if (ts > -200) m += 1.1 / Math.sqrt(Math.max(0.12, Math.sin(land * Math.PI / 180))) * Math.exp(-Math.pow((ts - 100) / 120, 2)) * Math.sin(TAU * ts / (22 + ts * 0.02));
    return m;
  }
  /* the largest swing the waves of one kind give the pen, within 2 minutes of any of their arrivals (the wobble not counted) */
  const SWINGS = {};
  function penSwing(p, land, w) {
    const key = coreKey(p) + '|' + land + '|' + w;
    if (SWINGS[key] != null) return SWINGS[key];
    const Q = stationArrivals(p, land).all.filter(a => a.w === w);
    let best = 0, t = -1;
    for (const a of Q) for (t = Math.max(t, a.t); t <= a.t + 120; t += 0.5) { let m = 0; for (const q of Q) m += packet(q, t); if (Math.abs(m) > best) best = Math.abs(m); }
    return (SWINGS[key] = best);
  }
  const HEAR = 3;                                                 // a wave is "received" at 3 times the resting wobble (the sheet's rule)
  const heard = (p, land, w) => penSwing(p, land, w) >= HEAR * PEN_REST;
  /* when S would be due if the whole Earth were solid, and when the paper stops: 2 minutes after S, come or not */
  const sDue = land => firstOf(arrivalsAt(fanOf('solid|solid', 'S'), land));
  function quakeEnd(p, land) { const A = stationArrivals(p, land), s = firstOf(A.S); return (s != null ? s : sDue(land)) + 120; }
  /* seconds of quake a second: 90, or slower close to the quake, so that no run is over in less than 8 s */
  const quakeRate = (p, land) => Math.min(QUAKE_RATE, quakeEnd(p, land) / 8);
  /* the ring each wave draws on the closed globe: every place where it is arriving at time t, with its strength */
  function ringsAt(p, w, t) {
    const T = fansOf(p)[w], out = [];
    for (let j = 1; j < T.length; j++) {
      const a = T[j - 1], b = T[j];
      if ((a.t - t) * (b.t - t) > 0 || a.t === b.t || !joined(a, b)) continue;
      const f = (t - a.t) / (b.t - a.t);
      const land = a.land + (b.land - a.land) * f, i0 = a.i0 + (b.i0 - a.i0) * f, rad = Math.PI / 180;
      out.push({ land, i0, angle: (a.dist + (b.dist - a.dist) * f) * rad, amp: strength(T, j, land, i0 * rad), b: a.b });
    }
    if (w === 'P') { const e = edgeOf(p, 'P'); if (e && t > e.t) { const land = e.land + (t - e.t) / CREEP_S; if (land <= 180) out.push(Object.assign(creepAt(p, land), { land, angle: null })); } }
    return out;
  }
  /* the one leading ring the eye follows: the farthest place the wave has come to so far on its way straight from the quake.
     creep: it has passed the edge and is fading; land null: it has gone out (at once for S; for P when it has faded to 1 %, or at 180) */
  function leadRing(p, w, t) {
    const e = edgeOf(p, w);
    if (e && t > e.t) {
      const land = e.land + (t - e.t) / CREEP_S, fade = Math.exp(-(land - e.land) / CREEP_FADE);
      return w === 'S' || fade < 0.01 ? { land: null, fade: 0, creep: false, outAt: e.land } : { land, fade, creep: true, outAt: e.land };
    }
    const T = fansOf(p)[w], near = T[T.length - 1];                // the flattest ray of the table comes up 1.5° away; before that, in proportion
    if (t <= near.t) return { land: Math.max(0, t) / near.t * near.land, fade: 1, creep: false, outAt: e ? e.land : 180 };
    const R = ringsAt(p, w, t).filter(q => SOLIDB[q.b] === w);
    if (!e && t >= T[0].t) return { land: null, fade: 0, creep: false, outAt: e ? e.land : 180 };
    let far = Math.max.apply(null, [0].concat(R.map(q => q.land)));            // and never a step back where one stretch of the wave hands over to the next
    for (const q of T) if (q.t <= t && q.land > far && SOLIDB[q.b] === w) far = q.land;
    return { land: far, fade: 1, creep: false, outAt: e ? e.land : 180 };
  }
  /* the wave fronts inside the opened Earth at time t: separate curves of [r (1 = the surface), θ from the quake in radians].
     Draw each at +θ and at −θ. A curve ends where its rays have come up, or, for S, at the liquid core */
  function pathAt(P, t) {
    let a = 0, b = P.length / 3 - 1;
    if (t >= P[3 * b + 2]) return null;
    while (b - a > 1) { const c = (a + b) >> 1; if (P[3 * c + 2] <= t) a = c; else b = c; }
    const t0 = P[3 * a + 2], t1 = P[3 * b + 2], f = t1 > t0 ? (t - t0) / (t1 - t0) : 0;
    return [(P[3 * a] + (P[3 * b] - P[3 * a]) * f) / RE, P[3 * a + 1] + (P[3 * b + 1] - P[3 * a + 1]) * f];
  }
  function frontAt(p, w, t) {
    const T = fansOf(p)[w], segs = [], top = ringsAt(p, w, t).filter(q => q.angle != null).sort((a, b) => a.i0 - b.i0);
    let cur = [], last = null, n = 0;
    const cutHere = () => { if (cur.length > 1) segs.push(cur); cur = []; };
    for (const r of T) {
      if (!r.path) continue;
      const wasIn = cur.length > 0;
      const added = [];
      while (n < top.length && top[n].i0 <= r.i0) added.push([1, top[n++].angle]);   // where the front meets the ground
      const q = t <= 0 ? null : pathAt(r.path, t);
      if (added.length) { if (wasIn) { cur.push(added[0]); cutHere(); if (q && added.length > 1) cur.push(added[added.length - 1]); } else if (q) cur.push(added[added.length - 1]); }
      const e = cur[cur.length - 1], other = last && last.b !== r.b && !(SOLIDB[last.b] && SOLIDB[last.b] === SOLIDB[r.b]);
      if (other && q && e && Math.hypot(e[0] - q[0], e[0] * (e[1] - q[1])) > 0.05) cutHere();   // one went on, one bent or bounced: another curve
      if (q) cur.push(q); else cutHere();
      last = r;
    }
    cutHere();
    if (w === 'P') {                                             // the creeping front: rays leaving the core's edge, one after another
      const e = edgeOf(p, 'P');
      if (e && t > e.t / 2) {
        const P = e.r.path, c = [];
        for (let far = 0; far <= 5 * CREEP_FADE; far += 1) { const tt = t - far * CREEP_S; if (tt < e.t / 2) break; const q = pathAt(P, tt); if (q) c.push([q[0], q[1] + far * Math.PI / 180]); }
        if (c.length > 1) { c.creep = true; segs.push(c); }
      }
    }
    return segs;
  }
  const bandOf = land => land < 45 ? 'near' : land <= 98 ? 'quarter' : land < 117 ? 'belt' : land < 165 ? 'far' : 'opposite';   // words of place for the question
  /* key: solid | both | edge | quiet | farP, and 'odd' for a mixture none of the sheet's cases names. ans: both | P | S | none */
  function geoVerdict(p) {
    const land = p.station, A = stationArrivals(p, land), hp = heard(p, land, 'P'), hs = heard(p, land, 'S');
    const direct = A.P.length > 0, ans = hp && hs ? 'both' : hp ? 'P' : hs ? 'S' : 'none';
    const tP = hp ? (direct ? A.P[0].t : A.creep.t) : null, tS = hs ? A.S[0].t : null;
    const key = p.outer === 'solid' ? (ans === 'both' ? 'solid' : 'odd') : ans === 'none' ? 'quiet' : hp && !direct || ans === 'S' ? 'edge' : ans === 'both' ? 'both' : ans === 'P' ? 'farP' : 'odd';
    return { ans, key, land, band: bandOf(land), tP, tS, gap: tP != null && tS != null ? tS - tP : null, creep: hp && !direct, sDue: sDue(land), end: quakeEnd(p, land),
      swingP: penSwing(p, land, 'P') / PEN_REST, swingS: penSwing(p, land, 'S') / PEN_REST };
  }

  /* ---------------- hydro: two waters lifted, two balls ---------------- */
  /* where the water is t seconds into the run (thousand km³): still on the Earth, on its way, in the ball. The three always add to
     the whole. The amounts and the ball's width are worked out; the pace (3 s up, 6 s to grow, 2 s to settle) is drawn */
  const LIFT_T = { lift: 3, grow: 6, settle: 2, end: 11 };
  const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function liftAt(k, t) {
    const v = LIFTK[k].v, left = ease(t / 6), ball = ease((t - LIFT_T.lift) / LIFT_T.grow);
    return { earth: v * (1 - left), onWay: v * (left - ball), ball: v * ball, d: ballD(v * ball), done: t >= LIFT_T.end };
  }
  /* the big ball cut into cubes, each the small ball's water: how many, and how wide one is (km) */
  const cubesOf = (kBig, kSmall) => ({ n: LIFTK[kBig].v / LIFTK[kSmall].v, side: Math.cbrt(LIFTK[kSmall].v * 1000) });
  const SAME_W = 0.05;
  /* key: sameWater | close | wider. ans: A | B | same. ring: good (within 5 %) | wide | narrow. shared: one ball's water is part of the other's */
  function hydroVerdict(p) {
    const a = LIFTK[p.liftA], b = LIFTK[p.liftB], wide = a.d >= b.d ? a : b, thin = wide === a ? b : a;
    const same = a.k === b.k, close = !same && wide.d / thin.d - 1 <= SAME_W, off = p.ring / b.d;
    return { ans: same || close ? 'same' : wide === a ? 'A' : 'B', key: same ? 'sameWater' : close ? 'close' : 'wider',
      wA: a.d, wB: b.d, vA: a.v, vB: b.v, wide: wide.k, thin: thin.k, times: wide.v / thin.v, wider: wide.d / thin.d,
      salt: !!(a.salt || b.salt), shared: !same && (a.has === b.k || b.has === a.k),
      ring: Math.abs(off - 1) <= SAME_W + 1e-12 ? 'good' : off > 1 ? 'wide' : 'narrow', ringKm: p.ring, off };
  }

  /* ---------------- atmo: two balloons, one sky ---------------- */
  const ATMO_SLOW = 240, ATMO_FAST = 720, ATMO_MAX = 31;          // flight seconds a second (4 and 12 minutes); the longest run on screen, s
  const airLeft = (site, z) => airOf(site)(z / 1000).rho / airOf(site)(0).rho;     // air in a box at z metres, of the ground's
  const airAbove = (site, z) => airOf(site)(z / 1000).P / P0;                       // air still overhead at z metres
  /* dots of gas: n0 dots stand for a cubic metre of air at the ground. In the 1 m box they thin out; in the balloon their number never changes */
  const dotsOf = (site, D0, z, n0) => ({ box: n0 * airLeft(site, z), balloon: n0 * Math.PI / 6 * D0 * D0 * D0 });
  const twinOf = p => ({ mine: flightPlan(p.site, p.bal, p.fill), partner: flightPlan(p.site, p.bal, p.partner) });
  /* the clock: 4 minutes a second until the partner's balloon has burst; then, if mine is still climbing, 12 minutes a second, or
     as many whole minutes as bring the run home within 31 s */
  function atmoClock(p) {
    const T = twinOf(p), tp = T.partner.burst ? T.partner.burst.t : 0, tm = T.mine.burst ? T.mine.burst.t : 0, end = Math.max(tp, tm), s1 = tp / ATMO_SLOW;
    const fast = end > tp ? Math.max(ATMO_FAST, Math.ceil((end - tp) / Math.max(1, ATMO_MAX - s1) / 60) * 60) : ATMO_SLOW;
    return { switchAt: s1, fast, end, screenEnd: s1 + (end - tp) / fast,
      at: s => Math.min(end, s <= s1 ? s * ATMO_SLOW : tp + (s - s1) * fast), rate: s => s < s1 ? ATMO_SLOW : fast };
  }
  const SAME_H = 500;                                             // m
  /* key: noLift | equal | close | fuller | emptier. ans: mine | partner | same | ground */
  function atmoVerdict(p) {
    const T = twinOf(p), m = T.mine, q = T.partner, o = { zMine: null, zPartner: q.burst && q.burst.z, tMine: null, tPartner: q.burst && q.burst.t, lift: m.lift,
      D0: p.fill, partner: p.partner, burstD: BALLOONS[p.bal].burst };
    if (!m.lifts) return Object.assign(o, { ans: 'ground', key: 'noLift', short: -m.lift });
    o.zMine = m.burst.z; o.tMine = m.burst.t; o.times = o.burstD / p.fill; o.space = Math.pow(o.times, 3);
    const d = o.zMine - o.zPartner, tFirst = Math.min(o.tMine, o.tPartner), first = d => flightAt(d, tFirst - 1e-6).z;
    o.led = first(m) > first(q) + 1 ? 'mine' : first(q) > first(m) + 1 ? 'partner' : 'none';     // who was higher until the first one tore
    if (Math.abs(p.fill - p.partner) < 1e-9) return Object.assign(o, { ans: 'same', key: 'equal' });
    if (Math.abs(d) <= SAME_H) return Object.assign(o, { ans: 'same', key: 'close' });
    return Object.assign(o, { ans: d > 0 ? 'mine' : 'partner', key: p.fill > p.partner ? 'fuller' : 'emptier' });
  }
  const READ_EVERY = 20;                                          // s between the sondes' reports
  function atmoStart(S) { S.at = { s: 0, t: 0, twin: twinOf(S.p), clock: atmoClock(S.p), rec: { mine: [], partner: [] }, next: 0, done: false }; atmoRead(S); }
  function atmoRead(S) {                                          // each sonde's own thermometer and barometer, with their small errors, on the way up
    const at = S.at;
    while (at.next <= at.t + 1e-9) {
      for (const k of ['mine', 'partner']) {
        const F = at.twin[k];
        if (!F.lifts ? at.next > 0 : at.next > F.burst.t) continue;
        const q = flightAt(F, at.next);
        at.rec[k].push({ t: at.next, z: q.z / 1000, T: q.T - 273.15 + 0.15 * gauss(S), P: q.P / 100 + 0.2 * gauss(S), D: q.D });
      }
      at.next += READ_EVERY;
    }
  }
  function atmoAdvance(S, dt) {
    const at = S.at;
    at.s = Math.min(at.clock.screenEnd, at.s + dt); at.t = at.clock.at(at.s);
    if (at.s >= at.clock.screenEnd) { at.t = at.clock.end; at.done = true; }
    atmoRead(S);
  }

  /* ---------------- bio: a changed dome beside one left alone ---------------- */
  const climateOf = p => { const q = PLACEK[p.place]; return { T: q.T + p.warm, P: Math.max(0, q.P * (1 + p.wet / 100)) }; };
  const plot = (T, P) => ({ T, P, warmth: nppT(T), water: nppP(P), g: npp(T, P), short: limitOf(T, P) });   // one square metre, one year: g of dry plants
  const twinPlots = p => { const q = PLACEK[p.place], c = climateOf(p); return { A: plot(q.T, q.P), B: plot(c.T, c.P) }; };
  const BIO_YEARS = 50, BIO_SECONDS = 14, BIO_TAU = 12;           // the weights at the end are the model's; the pace in between is DRAWN (an estimate)
  const growthAt = (p, y) => { const d = twinPlots(p); return { A: d.A.g, B: d.A.g + (d.B.g - d.A.g) * (1 - Math.exp(-Math.max(0, y) / BIO_TAU)) / (1 - Math.exp(-BIO_YEARS / BIO_TAU)) }; };
  /* the model's line against rain at the warmth set: 0 to 2.5 times this place's own rain */
  function rainLine(p, n) { const c = climateOf(p), q = PLACEK[p.place], out = []; n = n || 60; for (let i = 0; i <= n; i++) { const P = q.P * 2.5 * i / n; out.push([P, npp(c.T, P)]); } return out; }
  const SAME_G = 0.05, BARREN = 10;                               // 5 %; and 10 g, under which both are "almost nothing"
  /* key: nothing | barren | same | sameOver | more | moreOver | less | lessOver ('Over': the other plank has become the short one).
     short: what plants lack in B (warmth | water | both); shortA in the dome left alone. ans: more | less | same */
  function verdict(A, B, untouched) {
    const r = A.g > 0 ? B.g / A.g : B.g > 0 ? Infinity : 1, over = A.short !== B.short && A.short !== 'both' && B.short !== 'both';
    const o = { gA: A.g, gB: B.g, gain: B.g - A.g, ratio: r, shortA: A.short, short: B.short, warmth: B.warmth, water: B.water };
    if (untouched) return Object.assign(o, { ans: 'same', key: 'nothing' });
    if (A.g < BARREN && B.g < BARREN) return Object.assign(o, { ans: 'same', key: 'barren' });
    const ans = r > 1 + SAME_G + 1e-12 ? 'more' : r < 1 - SAME_G - 1e-12 ? 'less' : 'same';
    return Object.assign(o, { ans, key: ans + (over ? 'Over' : '') });
  }
  const bioVerdict = p => { const d = twinPlots(p); return verdict(d.A, d.B, p.warm === 0 && p.wet === 0); };

  /* ---------------- links: 71 cubes ---------------- */
  const LINK_RATE = 173 / 22;                                     // years per second on screen
  const CUBE = 10;                                                // GtC in a cube: 10 billion tonnes of carbon
  const SHUT_MIN = 1850, SHUT_NEVER = 2023;
  const linkOpts = p => ({ fossil: p.fossil, stopY: p.stopY, clearing: p.clearing, ocean: p.ocean, plants: p.plants });
  const slabOpts = p => Object.assign(linkOpts(p), { shut: p.shut });
  /* whole cubes for shares that must add to n: everyone gets the whole part, the biggest remainders get what is left (ties go to the first) */
  function wholeCubes(x, n) {
    const sum = x.reduce((a, b) => a + b, 0);
    if (!(sum > 0)) return x.map(() => 0);
    const e = x.map(v => v / sum * n), out = e.map(Math.floor);
    let left = n - out.reduce((a, b) => a + b, 0);
    e.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(q => { if (left > 0) { out[q[1]]++; left--; } });
    return out;
  }
  const AT1850 = {};                                             // the hundred years before the story, run once for each set of switches
  /* one slab's story from 1850, year by year, in slices: job.advance(years). A row: ppm; and in GtC since 1850: out (all that people
     moved), fossil and forest (where it came from), air, sea, land (where it is now; the three add to out), regrow and extra (the land's two parts) */
  const SLABS = {};
  function slabJob(p, yEnd) {
    const o = slabOpts(p); yEnd = yEnd || 2023;
    if (o.shut >= SHUT_NEVER) o.shut = null;
    const key = [o.fossil, o.fossil === 'stop' ? o.stopY || 2030 : '', o.clearing, o.ocean, o.plants, o.shut, yEnd].join('|');
    if (SLABS[key]) return SLABS[key];
    const before = Object.assign({}, o, { shut: null }), spin = [o.fossil === 'none', o.clearing, o.ocean, o.plants].join();
    let C = null, A0 = 0;
    const row = () => ({ y: Math.round(C.y), ppm: C.A / PPM, out: C.cumE, fossil: C.cumFossil, forest: C.cumClear, air: C.A - A0, sea: C.cumOcean, land: C.cumLand,
      regrow: C.cumRegrow, extra: C.cumLand - C.cumRegrow });
    const job = { key, yEnd, rows: [], done: false, advance(n) {
      while (!A0 && n > 0) {                                       // 1750 to 1850 first
        if (!C) C = AT1850[spin] ? Object.assign({}, AT1850[spin]) : carbonStart();
        for (; C.y < 1850 - 1e-6 && n > 0; n--) { for (let k = 0; k < 10; k++) carbonStep(C, 0.1, before); C.y = Math.round(C.y); }
        if (C.y < 1850) return false;
        ['cumE', 'cumOcean', 'cumLand', 'cumFossil', 'cumClear', 'cumRegrow'].forEach(q => { C[q] = 0; });
        AT1850[spin] = Object.assign({}, C); A0 = C.A; job.rows.push(row());
      }
      for (let i = 0; i < n && !job.done; i++) {
        for (let k = 0; k < 10; k++) carbonStep(C, 0.1, o);
        C.y = Math.round(C.y); job.rows.push(row()); job.done = C.y >= yEnd;
      }
      if (job.done && !job.anchors) job.anchors = [2023, yEnd].filter((y, i, a) => y <= yEnd && a.indexOf(y) === i).map(y => {
        const r = job.rows[y - 1850], n = Math.round(r.out / CUBE), c = wholeCubes([r.air, r.sea, r.land], n), f = wholeCubes([r.fossil, r.forest], n);
        return { y, r, n, sea: c[1], land: c[2], ground: f[0] };
      });
      return job.done;
    } };
    return (SLABS[key] = job);
  }
  function slabRun(p, yEnd) { const j = slabJob(p, yEnd); if (!j.done) j.advance(1e9); return j; }
  /* a slab at any moment y: the row between two years, and `cubes`, whole ones. Shared out by largest remainder at 2023 (and at the end of
     a longer run); before that each store's cubes arrive in step with its own carbon, so no cube ever jumps from one store to another
     by rounding and the counts always add up: air + sea + land = out, out + waiting = total */
  function slabAt(job, y) {
    y = clamp(y, 1850, job.yEnd);
    const i = Math.min(job.rows.length - 2, Math.floor(y - 1850)), a = job.rows[i], b = job.rows[i + 1], f = y - a.y, r = {};
    for (const k in a) r[k] = a[k] + (b[k] - a[k]) * f;
    const Z = { r: job.rows[0], n: 0, sea: 0, land: 0, ground: 0 }, A = job.anchors, hi = A.find(q => y <= q.y) || A[A.length - 1], lo = A.indexOf(hi) > 0 ? A[A.indexOf(hi) - 1] : Z;
    const part = (k, c) => { const s = hi.r[k] - lo.r[k]; return lo[c] + (Math.abs(s) < 1e-9 ? 0 : Math.round((hi[c] - lo[c]) * clamp((r[k] - lo.r[k]) / s, 0, 1))); };
    const out = part('out', 'n'), sea = part('sea', 'sea'), land = part('land', 'land'), ground = Math.min(out, part('fossil', 'ground')), end = A[A.length - 1];
    r.cubes = { total: end.n, out, air: out - sea - land, sea, land, ground, forest: out - ground, waiting: end.n - out };   // ground, forest: where the cubes that are out came from
    return r;
  }
  const slabsOf = p => ({ mine: slabRun(p), real: slabRun(Object.assign({}, p, { shut: SHUT_NEVER, ocean: true, clearing: true, plants: true })) });
  /* the count alone, so that every case can be tested: all | more | fewer | none */
  const cubeAnswer = (air, n) => air >= n ? 'all' : air <= 0 ? 'none' : air * 2 > n ? 'more' : 'fewer';
  /* key: never | late (shut after 2010) | more | fewer | all | none. n, sea, land: mine; realAir…: the real slab's; extra = more cubes in my air */
  function linksVerdict(p) {
    const s = slabsOf(p), m = slabAt(s.mine, 2023), r = slabAt(s.real, 2023), c = m.cubes, q = r.cubes, ans = cubeAnswer(c.air, c.total);
    return { ans, key: p.shut >= SHUT_NEVER ? 'never' : p.shut > 2010 ? 'late' : ans, shut: p.shut, total: c.total, n: c.air, sea: c.sea, land: c.land,
      realAir: q.air, realSea: q.sea, realLand: q.land, extra: c.air - q.air, ppm: m.ppm, realPpm: r.ppm };
  }

  /* ---------------- set up and step, without the camera ---------------- */
  function modelSetup(S) {
    const p = S.p;
    S.seed = 20260925; S.ta = 0; S.done = false;
    if (p.setup === 'geo') { S.tq = 0; S.ready = geoWarm(p, 1); }
    else if (p.setup === 'hydro') S.hy = { t: 0, A: liftAt(p.liftA, 0), B: liftAt(p.liftB, 0) };
    else if (p.setup === 'atmo') atmoStart(S);
    else if (p.setup === 'bio') S.bi = Object.assign({ y: 0 }, growthAt(p, 0));
    else if (p.setup === 'links') S.ln = { y: 1850, mine: slabJob(p), real: slabJob(Object.assign({}, p, { shut: SHUT_NEVER, ocean: true, clearing: true, plants: true })), now: null, ready: false };
  }
  function modelStep(S, dt) {
    const p = S.p;
    S.ta += dt;
    if (p.setup === 'geo') {
      if (S.ready < 1) { S.ready = geoWarm(p); return; }            // the clock waits for the tables: a second or so, once
      const end = quakeEnd(p, p.station); S.tq = Math.min(end, S.tq + dt * quakeRate(p, p.station)); S.done = S.tq >= end;
    } else if (p.setup === 'hydro') { const h = S.hy; h.t = Math.min(LIFT_T.end, h.t + dt); h.A = liftAt(p.liftA, h.t); h.B = liftAt(p.liftB, h.t); S.done = h.A.done; }
    else if (p.setup === 'atmo') { atmoAdvance(S, dt); S.done = S.at.done; }
    else if (p.setup === 'bio') { const b = S.bi; b.y = Math.min(BIO_YEARS, b.y + dt * BIO_YEARS / BIO_SECONDS); Object.assign(b, growthAt(p, b.y)); S.done = b.y >= BIO_YEARS; }
    else if (p.setup === 'links') {
      const l = S.ln;
      if (!l.ready) { if (!l.mine.done) l.mine.advance(8); else if (!l.real.done) l.real.advance(8); l.ready = l.mine.done && l.real.done; if (!l.ready) return; }
      l.y = Math.min(2023, l.y + dt * LINK_RATE); l.now = { mine: slabAt(l.mine, l.y), real: slabAt(l.real, l.y) }; S.done = l.y >= 2023;
    }
  }
  const verdictOf = p => ({ geo: geoVerdict, hydro: hydroVerdict, atmo: atmoVerdict, bio: bioVerdict, links: linksVerdict })[p.setup](p);

  const MODEL = { PREM, earthOf, ray, leg, fanTable, fanJob, arrivalsAt, firstOf, surfaceTime, interior, stationArrivals, shadowsOf, RE, R_CMB, R_ICB,
    BRANCH, geoWarm, edgeOf, creepAt, CREEP_S, CREEP_FADE, CREEP_LIMITS, penAt, motionAt, penSwing, heard, PEN_REST, HEAR, sDue, quakeEnd, ringsAt, leadRing, frontAt, bandOf,
    geoVerdict, QUAKE_RATE, quakeRate, STATION_MIN,
    RES, WFLUX, residence, riseByVolume, SLE, SLE_ALL, ballsOf, expected, hop, WATER_TOTAL, ballD, LIFT, FRESH_TOTAL, litresIn100, liftAt, LIFT_T, cubesOf, hydroVerdict,
    CLIMATES, airOf, heightWhereP, tropopause, balloon, flyTo, burstOf, ascentRate, BALLOONS, PAYLOAD, freeLift, flightPlan, flightAt, twinOf, atmoClock, airLeft, airAbove, dotsOf, atmoVerdict,
    nppT, nppP, npp, limitOf, PLACES, LIFE_RANGE, climateOf, twinPlots, growthAt, rainLine, verdict, bioVerdict, BIO_YEARS, BIO_SECONDS,
    carbonRun, carbonStart, carbonStep, CO2_OBS, CARB, PPM, CUBE, LINK_RATE, linkOpts, slabOpts, wholeCubes, slabJob, slabRun, slabAt, slabsOf, cubeAnswer, linksVerdict,
    modelSetup, modelStep, verdictOf, preset, BASE: () => BASE };

  /* ============================================================
     THE STAGE — drawn in GL3 (docs/GL3_GUIDE.md)
     ============================================================ */
  const kit = () => window.KITMS, SANS = '"IBM Plex Sans",sans-serif', BG = '#10161F';
  const text = (x, s, a, b, font, col, al) => { x.font = font; x.fillStyle = col; x.textAlign = al || 'left'; x.textBaseline = 'middle'; x.fillText(s, a, b); };
  const room = g => { g.wall.scale.set(2.3, 2.3, 2.6); return g; };   // the same room, as large as these exhibits need
  /* a small plate of text on the stage, at pixels x, y (its middle) */
  const chip = (g, x, y, a, col, fs) => { const c = g.ctx; fs = fs || 12.5; c.save(); c.font = '700 ' + fs + 'px ' + SANS; const w = c.measureText(a).width + 14; x = clamp(x, w / 2 + 4, g.w - w / 2 - 4); c.fillStyle = 'rgba(9,13,23,.90)'; c.beginPath(); c.roundRect(x - w / 2, y - fs * 0.8, w, fs * 1.6, 5); c.fill(); text(c, a, x, y + 0.5, c.font, col, 'center'); c.restore(); };
  /* a slow camera move between two framings, u = 0…1; an angle the student has chosen is left alone */
  const fly = (S, sc, A, B, u, a, b) => { if (!sc) return; const v = Math.round(clamp(u, 0, 1) * 80) / 80, e = v * v * (3 - 2 * v), m = (x, y) => +(x + (y - x) * e).toFixed(4), cam = S.cam; if (cam._fit == null) { S._zoomed = false; S._phi = S._dist = null; } if (v > 0) S._flown = true; if (cam._fit != null && S._dist != null && Math.abs(cam.dist - S._dist) > 1e-6 && S._dw === cam._fit) S._zoomed = true; sc.o.refit = true; if (S._zoomed && cam._box != null) { sc.o.frame = S._frame; return; } sc.o.frame = S._frame = A.map((q, i) => q.map((x, j) => m(x, B[i][j]))); const phi = m(a, b); sc.o.view = { theta: -1.5708, phi }; if (cam._fit != null && (S._phi == null || cam.phi === S._phi)) cam.phi = phi; S._phi = phi; };
  const flown = S => { S._dist = S.cam.dist; S._dw = S.cam._fit; };   // remember the distance the lab chose, so that a student's zoom can be told from it
  const h1 = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  const is = v => S => S.p.setup === v;

  /* ---------------- links: two slabs of the world, 71 cubes in each ---------------- */
  const LK = { cx: { mine: -1.06, real: 1.06 }, W: 1.90, D: 0.80, H: 0.50, a: 0.066, N: 130 };
  /* where a cube stands in each store, from the middle of its slab: x, y, z */
  const LSLOT = {
    ground: i => [-0.910 + (i % 10) * 0.0685, -0.412, 0.075 + (Math.floor(i / 10) % 5) * 0.0685],
    forest: i => [-0.26 + (i % 8) * 0.066, -0.33 + Math.floor(i / 8) * 0.075, 0.532],
    land: i => [-0.222 + (i % 7) * 0.0735, -0.412, 0.42 - Math.floor(i / 7) * 0.0735],
    sea: i => [0.345 + (i % 7) * 0.088, -0.355, 0.086 + Math.floor(i / 7) * 0.088],
    air: i => [-0.495 + (i % 12) * 0.090, -0.12, 1.245 - Math.floor(i / 12) * 0.090]
  };
  /* one slab's cubes: which store each is in, its place there, and its flight there. The counts are the model's; which cube goes is drawn */
  function cubesStart(job) { const e = job.anchors[job.anchors.length - 1], c = []; for (let i = 0; i < e.n; i++) c.push({ st: i < e.ground ? 'ground' : 'forest', k: i < e.ground ? i : i - e.ground, t0: -9, from: null }); c.g0 = e.ground; c.f0 = e.n - e.ground; return c; }
  function cubesMove(C, n, t, r) {                                // n: slabAt(...).cubes
    const count = s => C.filter(c => c.st === s).length, free = s => { const u = new Set(C.filter(c => c.st === s).map(c => c.k)); let k = 0; while (u.has(k)) k++; return k; };
    const go = (from, to) => { const L0 = C.filter(c => c.st === from); if (!L0.length) return false; const c = from === 'air' ? L0[Math.floor(r() * L0.length)] : L0.reduce((a, b) => (from === 'ground' ? b.k > a.k : b.k < a.k) ? b : a); const gap = c.k; c.from = { st: c.st, k: c.k }; c.k = free(to); c.st = to; c.t0 = t; if (from === 'air') { const last = C.filter(q => q.st === 'air').reduce((a, b) => (!a || b.k > a.k ? b : a), null); if (last && last.k > gap) { last.from = { st: 'air', k: last.k }; last.k = gap; last.t0 = t; } } return true; };   // the pile in the air closes ranks, so it can be counted
    let g = 0; const want = { ground: C.g0 - n.ground, forest: C.f0 - n.forest };
    while (C.length - count('ground') - count('forest') < n.out && g++ < 200) { const dg = count('ground') - want.ground, df = count('forest') - want.forest; if (!go(dg >= df && count('ground') ? 'ground' : 'forest', 'air')) break; }   // one more cube has left: from the source that is behind
    ['sea', 'land'].forEach(s => { while (count(s) > n[s] && g++ < 400) if (!go(s, 'air')) break; }); ['sea', 'land'].forEach(s => { while (count(s) < n[s] && g++ < 600) if (!go('air', s)) break; });   // first what comes back, then what goes in
  }
  const FLY = 0.9;                                                // s a cube is on its way
  function cubeAt(c, t) {
    const b = LSLOT[c.st](c.k); if (!c.from || t - c.t0 >= FLY) return b;
    const a = LSLOT[c.from.st](c.from.k), u = ease((t - c.t0) / FLY), chim = c.from.st === 'ground', top = Math.max(a[2], b[2]) + 0.05;
    if (chim) { const m = [-0.70, 0.05, 1.07]; if (u < 0.5) { const v = u * 2; return [a[0] + (m[0] - a[0]) * v, a[1] + (m[1] - a[1]) * v, a[2] + (m[2] - a[2]) * v]; } const v = u * 2 - 1; return [m[0] + (b[0] - m[0]) * v, m[1] + (b[1] - m[1]) * v, m[2] + (b[2] - m[2]) * v + 0.10 * Math.sin(v * Math.PI)]; }
    return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.12 * Math.sin(u * Math.PI), a[2] + (b[2] - a[2]) * u + (top - Math.max(a[2], b[2])) * Math.sin(u * Math.PI)];
  }
  const EX = (y, one) => (one ? -0.94 : -2.00) + (y - 2023) / 37 * 1.86, YX = (y, one) => (one ? -0.94 : -2.00) + (y - 1850) / 173 * 1.86;                // the year rail, along the front of the student's slab
  function strataFace(x, w, h) {                                  // the cut face of the land: turf, soil, clay, rock and the seam
    const X = u => u * w, Z = z => h - z / LK.H * h, n = (a, b) => h1(a * 13.1 + b * 71.7);
    const band = (z0, z1, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(0, Z(z1(0))); for (let i = 0; i <= 60; i++) x.lineTo(X(i / 60), Z(z1(i / 60))); for (let i = 60; i >= 0; i--) x.lineTo(X(i / 60), Z(z0(i / 60))); x.fill(); };
    const wv = (a, b, f, q) => u => a + b * Math.sin(u * f + q); band(() => 0, () => 0.5, '#7C6A58'); band(wv(0.045, 0.004, 9, 1), wv(0.375, 0.006, 8, 2), '#211E1B'); band(wv(0.375, 0.006, 8, 2), wv(0.445, 0.006, 11, 0), '#A9825A'); band(wv(0.445, 0.006, 11, 0), () => 0.489, '#5B4029'); band(() => 0.485, () => 0.5, '#5E7D3C');
    x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#8A7762'; x.fillRect(X(0.565), 0, X(0.5), h); x.fillStyle = '#8A6A48'; x.fillRect(X(0.565), Z(0.489), X(0.5), Z(0.02) - Z(0.489)); x.fillStyle = '#5E7D3C'; x.fillRect(X(0.565), 0, X(0.5), Z(0.485)); x.restore();
    for (let i = 0; i < 420; i++) { x.fillStyle = 'rgba(200,210,225,' + (0.05 + 0.13 * n(i, 31)).toFixed(2) + ')'; const a = n(i, 32) * 0.555, b = 0.06 + n(i, 33) * 0.30; x.beginPath(); x.moveTo(X(a), Z(b)); x.lineTo(X(a) + 9, Z(b) - 5); x.lineTo(X(a) + 5, Z(b) + 6); x.fill(); } text(x, 'far more is still below', X(0.28), Z(0.409), '700 56px ' + SANS, '#1E140A', 'center');
    for (let i = 0; i < 2600; i++) { const a = n(i, 1), b = n(i, 2), s = 1 + 3.5 * n(i, 3); x.fillStyle = n(i, 4) > 0.5 ? 'rgba(255,240,215,.13)' : 'rgba(20,12,6,.18)'; x.fillRect(a * w, h * (0.04 + b * 0.96), s * 1.6, s); }
    for (let i = 0; i < 90; i++) { const a = 0.58 + 0.40 * n(i, 7); x.strokeStyle = 'rgba(226,205,170,.35)'; x.lineWidth = 1.5; x.beginPath(); let px = X(a), pz = Z(0.485); x.moveTo(px, pz); for (let k = 0; k < 5; k++) { px += (n(i, k + 9) - 0.5) * 16; pz += 14 + 10 * n(i, k + 19); x.lineTo(px, pz); } x.stroke(); }
  }
  function slabBuild(K, name, one) {                                   // one slab of the world, with its cubes; returns what moves
    const T = K.T, g = K.group({ at: one ? [0, 0, 0] : [LK.cx[name], 0, 0] }), I = { in: g }, W = LK.W, D = LK.D, H = LK.H, sx = 0.27, A = (o, at) => Object.assign({ in: g, at }, o);
    // the plinth, the land block with its painted face, the sea basin
    K.box([W + 0.10, D + 0.12, 0.055], 'wood', A({}, [0, 0, -0.028])); const lw = W / 2 + sx; K.box([lw, D - 0.004, H - 0.004], 'matt', A({ bevel: 0, m: { color: '#6B5742' } }, [-W / 2 + lw / 2, 0.002, H / 2])); K.box([lw, D, 0.012], 'matt', A({ bevel: 0.002, m: { color: '#5F7F3E', roughness: 1 } }, [-W / 2 + lw / 2, 0, H - 0.004]));
    const face = K.screen(lw, H, A({ rot: [Math.PI / 2, 0, 0], px: 1500, lit: false, rough: 0.95 }, [-W / 2 + lw / 2, -D / 2 - 0.001, H / 2])); face.paint('strata', strataFace);
    const sw = W / 2 - sx, scx = sx + sw / 2; K.box([sw, D, 0.05], 'matt', A({ bevel: 0, m: { color: '#C9B68E', roughness: 1 } }, [scx, 0, 0.025])); K.box([sw - 0.006, D - 0.012, H - 0.085], 'liquid', A({ bevel: 0, order: 3, cast: false, m: { color: '#2C86C4', opacity: 0.42, side: T.FrontSide } }, [scx, 0, 0.05 + (H - 0.085) / 2])); const top = K.water(sw - 0.006, D - 0.012, A({ ripple: 0.004, m: { color: '#2F8FCB', opacity: 0.72 } }, [scx, 0, H - 0.034]));
    for (let i = 0; i < 9; i++) K.sphere(0.018 + 0.02 * h1(i), 'stone', A({ seg: 12, m: { color: '#8D8776' } }, [sx + 0.05 + sw * 0.9 * h1(i + 30), -0.05 + 0.4 * h1(i + 50), 0.055]));
    // the air: a clear box with thin steel edges, open to the eye
    const zt = 1.36, e = 0.0035; K.box([W, D, zt - H], 'glass', A({ bevel: 0, order: 6, cast: false, m: { color: '#DCEFFA', opacity: 0.05, side: T.FrontSide } }, [0, 0, (zt + H) / 2])); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.rod([a * W / 2, b * D / 2, H], [a * W / 2, b * D / 2, zt], e, 'steel', { in: g, cast: false })); [-1, 1].forEach(b => { K.rod([-W / 2, b * D / 2, zt], [W / 2, b * D / 2, zt], e, 'steel', { in: g, cast: false }); K.rod([b * W / 2, -D / 2, zt], [b * W / 2, D / 2, zt], e, 'steel', { in: g, cast: false }); });
    // the power station, over its mine
    const px = -0.70, pg = K.group({ in: g, at: [px, 0.05, H] }), F = (o, at) => Object.assign({ in: pg, at: [at[0] - px, at[1] - 0.05, at[2] - H] }, o), con = { color: '#CFC9BE', roughness: 0.9 }; [[0.10, 0.12, 0.30]].forEach(([a, b, h]) => { K.lathe([[0.017, 0], [0.011, h], [0.008, h], [0.010, 0]], 'matt', F({ seg: 28, m: { color: '#A8553C', roughness: 0.9, side: T.DoubleSide } }, [px + a, b, H])); }); for (let i = 0; i < 26; i++) K.sphere(0.020 + 0.012 * h1(i), 'stone', F({ seg: 8, m: { color: '#1B1B1D' } }, [px - 0.150 + 0.050 * (h1(i + 3) - 0.5), -0.02 + 0.10 * h1(i + 5), H + 0.006 + 0.030 * (1 - Math.abs(h1(i + 3) - 0.5) * 2)])); K.box([0.26, 0.13, 0.12], 'matt', F({ m: { color: '#8C9299' } }, [px + 0.02, 0.05, H + 0.06])); K.box([0.27, 0.05, 0.02], 'matt', F({ m: { color: '#5F666E' } }, [px + 0.02, 0.05, H + 0.13])); const win = K.screen(0.24, 0.05, F({ rot: [Math.PI / 2, 0, 0], px: 256 }, [px + 0.02, -0.0162, H + 0.07])); win.paint('w', (x, w, h) => { x.fillStyle = '#4A5058'; x.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { x.fillStyle = i % 4 === 2 ? '#8A7A50' : '#FFE1A0'; x.fillRect(8 + i * 27, 12, 17, h - 24); } });
    K.lathe([[0.020, 0], [0.014, 0.42], [0.010, 0.42], [0.012, 0]], 'matt', F({ seg: 28, m: Object.assign({ side: T.DoubleSide }, con) }, [px, 0.05, H])); [0.30, 0.38].forEach(z => K.cyl(0.0166 - 0.006 * (z - 0.3), 0.02, 'matt', F({ m: { color: '#B5392C' } }, [px, 0.05, H + z])));
    pg.scale.setScalar(1.32);
    const hx = -0.42; [[-0.035, -0.03], [0.035, -0.03], [0.035, 0.03], [-0.035, 0.03]].forEach(([a, b]) => K.rod([hx + a, -0.20 + b, H], [hx + a * 0.3, -0.20 + b * 0.3, H + 0.17], 0.0035, 'castIron', I)); const wh = K.mesh(new T.TorusGeometry(0.028, 0.0035, 8, 30), 'castIron', A({}, [hx, -0.20, H + 0.18])); wh.rotation.x = Math.PI / 2; K.box([0.09, 0.07, 0.04], 'wood', A({}, [hx + 0.08, -0.18, H + 0.02]));
    // forest: a third of the trees go as the cubes that came from forests go
    const nt = 60, tk = K.swarm(nt, new T.CylinderGeometry(0.0045, 0.006, 0.05, 7).rotateX(Math.PI / 2), 'matt', Object.assign({ m: { color: '#5A4330' } }, I)), cg = new T.IcosahedronGeometry(0.036, 2), cp = cg.attributes.position; for (let i = 0; i < cp.count; i++) { const v = [cp.getX(i), cp.getY(i), cp.getZ(i)], q = 1 + 0.20 * Math.sin(v[0] * 210 + 1) * Math.sin(v[1] * 190) + 0.12 * Math.sin(v[2] * 260); cp.setXYZ(i, v[0] * q, v[1] * q, v[2] * q * 1.18); } cg.computeVertexNormals(); const cr = K.swarm(nt, cg, 'leaf', Object.assign({ m: { color: '#FFFFFF', roughness: 0.95 } }, I)), stp = K.swarm(nt, new T.CylinderGeometry(0.006, 0.007, 0.010, 8).rotateX(Math.PI / 2), 'matt', Object.assign({ m: { color: '#B08A5C' } }, I)), tp = []; for (let i = 0; i < nt; i++) { const r = Math.floor(i / 12), c = i % 12; tp.push([-0.27 + c * 0.047 + 0.02 * (h1(i) - 0.5) + (r % 2) * 0.02, -0.055 + r * 0.095 + 0.03 * (h1(i + 90) - 0.5), 0.8 + 0.5 * h1(i + 40)]); cr.tint(i, ['#3F6B2E', '#4C7A34', '#5B8A3C', '#35602C'][i % 4]); }
    const lg = K.swarm(nt, new T.CylinderGeometry(0.0055, 0.0075, 0.075, 8), 'matt', Object.assign({ m: { color: '#8A6238' } }, I)), qz = new T.Quaternion(), Z1 = new T.Vector3(0, 0, 1);
    const order = tp.map((_, i) => i).sort((a, b) => (tp[a][1] * 2 + tp[a][0]) - (tp[b][1] * 2 + tp[b][0]));   // the clearing opens at the front, by the road
    const cube = K.box([LK.a, LK.a, LK.a], 'plastic', { bevel: 0.005 }), cgeo = cube.geometry; cube.visible = false; const cu = K.swarm(LK.N, cgeo, 'plastic', Object.assign({ m: { color: '#FFFFFF', roughness: 0.42 } }, I)); for (let i = 0; i < LK.N; i++) cu.tint(i, '#15171B');
    // the glass lid of the sea, on two rails
    const lid = name === 'mine' ? K.group(A({}, [0, 0, 0])) : null; if (lid) { K.box([sw + 0.02, D + 0.02, 0.012], 'glass', { in: lid, order: 5, m: { color: '#BFE6FF', opacity: 0.38 } }); [[-1, 0], [1, 0]].forEach(([a]) => K.box([0.010, D + 0.03, 0.018], 'steel', { in: lid, at: [a * (sw / 2 + 0.008), 0, 0] })); K.box([0.12, 0.016, 0.022], 'brass', { in: lid, at: [0, -D / 2 - 0.012, 0.004] }); }
    // name and counts on the plinth and the box
    const pl = K.screen(W, 0.190, A({ rot: [Math.PI / 2 - 0.45, 0, 0], px: 1600, lit: false }, [0, -D / 2 - 0.135, 0.032])), ap = K.screen(1.30, 0.100, A({ rot: [Math.PI / 2, 0, 0], px: 1300, lit: false }, [0, -D / 2 - 0.004, zt + 0.052]));
    const smoke = [[px, 0.05, H + 0.56], [px + 0.132, 0.142, H + 0.40]].map((q, i) => K.puffs(26, { in: g, at: q, size: 0.070, rise: 0.30, spread: 0.050, life: 3.4, color: '#4A4E54', alpha: 0.72, seed: 5 + i }));
    for (let i = 0; i < 6; i++) { const c = ['#C8362E', '#2F6FED', '#E9E6DE', '#3C4148', '#E0A100', '#4C8A5C'][i], q = K.group(A({}, [-0.86 + i * 0.105, -0.33 + 0.02 * (i % 2), H])); K.box([0.050, 0.024, 0.012], 'gloss', { in: q, at: [0, 0, 0.012], m: { color: c } }); K.box([0.028, 0.021, 0.010], 'glass', { in: q, at: [-0.002, 0, 0.022], m: { color: '#20262E', opacity: 0.9 } }); } K.box([0.66, 0.085, 0.003], 'matt', A({ bevel: 0, m: { color: '#50555B' } }, [-0.60, -0.32, H + 0.003]));
    return { g, top, cu, lid, pl, ap, tk, cr, stp, tp, order, qz, Z1, wh, smoke, scx, px, A0: [px, 0.05, H + 0.56], lg };
  }
  function slabShow(M, name, s, C, row, ppm, t, nar) {            // every frame: cubes, trees, lid, plates
    const lab = C, n = row.cubes, shown = lab.reduce((o, c) => { o[c.st]++; return o; }, { ground: 0, forest: 0, land: 0, sea: 0, air: 0 });
    lab.forEach((c, i) => { const q = cubeAt(c, t); M.cu.at(i, q[0], q[1], q[2]); }); M.cu.done(lab.length); M.top.step(t);
    const cut = Math.round(n.forest / 22 * 20); M.order.forEach((k, j) => { const q = M.tp[k], down = j < cut, z = LK.H; M.tk.at(k, q[0], q[1], z + 0.025 * q[2], down ? 0.0001 : q[2]); M.cr.at(k, q[0], q[1], z + 0.075 * q[2], down ? 0.0001 : q[2]); M.stp.at(k, q[0], q[1], z + 0.006, down ? 2 : 0.0001); M.lg.at(k, q[0] + 0.012, q[1] - 0.030, z + 0.014, down ? 1.9 : 0.0001, M.qz.setFromAxisAngle(M.Z1, h1(k + 61) * 3)); }); M.lg.done(); M.tk.done(); M.cr.done(); M.stp.done(); M.wh.rotation.z = t * 1.2; { const y = s.ln.y, on = name === 'mine' && s.p.event === 'stop' && y >= s.p.stopY && s.p.stopY < 2060 ? 0 : clamp((y - 1840) / 110, 0.12, 1); M.smoke.forEach(q => { q.emit = on; q.step(t); }); }
    if (M.lid) { M.lid.visible = s.p.event === 'lid'; const on = s.p.shut < SHUT_NEVER && s.ln.y >= s.p.shut; s._lid = s._lid == null ? (on ? 1 : 0) : s._lid; s._lid += ((on ? 1 : 0) - s._lid) * 0.35; if (Math.abs((on ? 1 : 0) - s._lid) < 0.01) s._lid = on ? 1 : 0; M.lid.position.set(M.scx + (1 - s._lid) * 0.02, (1 - s._lid) * (LK.D * 0.86), LK.H + 0.012 + (1 - s._lid) * 0.02); }
    M.pl.paint([name, shown.ground, shown.forest, shown.land, shown.sea, nar].join(), (x, w, h) => { x.fillStyle = name === 'mine' ? '#1F3B5C' : '#2B4631'; x.fillRect(0, 0, w, h); const c1 = (cx, a, b, v, col, sm) => { text(x, a, cx, h * 0.29, '700 ' + Math.round(h * 0.40) + 'px ' + SANS, col, 'center'); text(x, b + ' ' + v, cx, h * 0.72, '600 ' + Math.round(h * (sm || 0.36)) + 'px ' + SANS, '#FFFFFF', 'center'); }; c1(w * 0.172, 'geosphere', 'coal, oil, gas gave', lab.g0 - shown.ground, '#E8C9A0', 0.315); c1(w * 0.525, 'biosphere', 'gave ' + (lab.f0 - shown.forest) + ', took in', shown.land, '#B9F08C'); c1(w * 0.84, 'hydrosphere', 'took in', shown.sea, '#8FD6FF'); });
    M.ap.paint([name, s.p.event, shown.air, nar, !!t, Math.round(ppm)].join(), (x, w, h) => { x.fillStyle = name === 'mine' ? '#1F3B5C' : '#2B4631'; x.fillRect(0, 0, w, h); text(x, name === 'mine' ? 'YOUR EARTH' : s.p.event === 'lid' ? 'REAL EARTH' : 'AS NOW', 26, h / 2 + 3, '700 ' + Math.round(h * 0.60) + 'px ' + SANS, '#FFFFFF'); text(x, 'atmosphere', w * 0.665, h / 2 + 3, '600 ' + Math.round(h * 0.56) + 'px ' + SANS, '#DDE7F2', 'right'); text(x, String(shown.air), w * 0.68, h / 2 + 3, '700 ' + Math.round(h * 0.78) + 'px ' + SANS, '#FFD36B'); text(x, t ? ppm.toFixed(0) + ' ppm' : '', w - 26, h / 2 + 3, '600 ' + Math.round(h * 0.56) + 'px ' + SANS, '#DDE7F2', 'right'); });
    return shown;
  }
  function drawLinks(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, l = S.ln, nar = g.w < K0.NARROW, tiny = g.w < 480, A = window.A3_6A; S._tiny = tiny;
    const row0 = { cubes: { total: 71, out: 0, air: 0, sea: 0, land: 0, ground: 0, forest: 0 }, ppm: 285 }, now = l.now || { mine: row0, real: row0 };
    const sc = G.scene(S, 'links' + (tiny ? 'p' : ''), K => {
      room(K.lab({ w: tiny ? 9 : 9, d: 5, at: [0, -0.2, -0.056] })); const M = { mine: slabBuild(K, 'mine', tiny), real: slabBuild(K, 'real', tiny) }, Y = y => YX(y, tiny);
      // the year rail in front of the student's slab, with its printed scale
      const rail = K.group(); K.rod([Y(1850) - 0.03, -1.37, 0.088], [Y(2023) + 0.03, -1.37, 0.088], 0.008, 'brass', { in: rail }); [1850, 2023].forEach(y => K.cyl(0.013, 0.13, 'brass', { in: rail, at: [Y(y) + (y > 1900 ? 0.03 : -0.03), -1.37, -0.05] })); const sl = K.screen(1.98, 0.170, { in: rail, at: [(Y(1850) + Y(2023)) / 2, -1.500, 0.012], rot: [0.75, 0, 0], px: 1800, lit: false }); const scale = lidE => (x, w, h) => { x.fillStyle = '#F4EFE2'; x.fillRect(0, 0, w, h); const y0 = lidE ? 1850 : 2023, n = lidE ? 173 : 37, first = lidE ? 1850 : 2025, st = lidE ? 10 : 1, big = lidE ? 50 : 10; for (let y = lidE ? 1850 : 2023; y <= (lidE ? 2020 : 2059); y += st) { const a = w * (0.0303 + (y - y0) / n * 0.9394), b = y % big === 0 || y === first; x.fillStyle = '#222B36'; x.fillRect(a - 1.5, 0, b ? 5 : 2, b ? 68 : 22); if (b) text(x, String(y), a + (y === y0 ? 20 : 0), 112, '700 66px ' + SANS, '#222B36', 'center'); } text(x, 'never', w * 0.950, 112, '700 62px ' + SANS, '#222B36', 'center'); };
      const ring = K.group(); K.mesh(new K.T.TorusGeometry(0.022, 0.006, 12, 36), 'gold', { in: ring }).rotation.y = Math.PI / 2; const hand = K.box([0.006, 0.03, 0.05], 'gloss', { m: { color: '#D8372F' } });
      const my = A.bigMeter(K, 'YEAR', { at: tiny ? [0.62, -1.42, -9] : [1.06, -1.62, -0.05], w: 0.50, h: 0.190, cap: 0.40 });
      return s => { sl.paint('y' + (s.p.event === 'lid'), scale(s.p.event === 'lid')); const L1 = s.ln, N = L1.now || { mine: row0, real: row0 }, t = s.ta; ['mine', 'real'].forEach(k => { M[k].g.visible = !tiny || (k === 'real') === !!s._real; slabShow(M[k], k, s, L1.cu[k], N[k], N[k].ppm, t, nar); }); const lidE = s.p.event === 'lid', YY = y => lidE ? Y(y) : EX(y, tiny); ring.position.set(lidE ? Y(s.p.shut) : EX(s.p.stopY, tiny), -1.37, 0.088); hand.position.set(YY(clamp(L1.y, lidE ? 1850 : 2023, lidE ? 2023 : 2060)), -1.405, 0.078);
        my.show(String(Math.floor(L1.y + 1e-6)), '', '#8FD0FF'); };
    }, { focus: [0, 0, tiny ? 1.4 : 0.6], radius: 2.4, frame: tiny ? [[-0.98, -1.0, -0.34], [0.98, 0.3, 1.62]] : [[-2.02, -1.05, -0.34], [1.96, 0.0, 1.42]], view: { theta: -1.5708, phi: 0.20 } });
    G.draw(g, S, sc, { bg: BG }); const lidEv = p.event === 'lid', RX = lidEv ? YX(p.shut, tiny) : EX(p.stopY, tiny); G.handle(g, S, [RX, -1.37, 0.088], 'shut', { r: tiny ? 11 : 13 });
    if (!tiny) { const f = G.at(S, [RX, -1.60, -0.05]); chip(g, f.x, f.y + 13, lidEv ? (p.shut >= SHUT_NEVER ? 'the sea never shuts' : 'the sea shuts in ' + p.shut) : p.stopY >= 2060 ? 'the chimneys never stop' : 'the chimneys stop in ' + p.stopY, '#FFD36B', 12.5); }
    const m = now.mine.cubes, end = S.done, lid = p.event === 'lid', V = end && lid ? linksVerdict(p) : null, W = end && !lid ? eventVerdict(S) : null, act = p.stopY >= 2060 ? 'the chimneys never stop' : 'the chimneys stop in ' + p.stopY;
    if (tiny && sc) { [['mine', 74], ['real', 95]].forEach(([k, y]) => { const c = now[k].cubes; chip(g, g.w / 2, y, (k === 'mine' ? 'YOURS' : lid ? 'REAL' : 'AS NOW') + '  atmosphere ' + c.air + ' · hydro ' + c.sea + ' · bio ' + c.land + ' · geo gave ' + (l.cu[k].g0 - l.cu[k].filter(q => q.st === 'ground').length), k === 'mine' ? '#FFD36B' : '#9BE58A', 11.5); }); const q = { x: g.w - 74, y: g.h - 26 }; chip(g, q.x, q.y, S._real ? 'show yours' : lid ? 'show the real one' : 'show the other', '#8FD0FF', 12); g.handle(q.x, q.y, 24, 'tank'); }
    K0.header(g, V ? (V.key === 'never' ? 'Both Earths are the same: ' + V.n + ' of ' + V.total + ' cubes are in the air' : 'Your air holds ' + V.n + ' of ' + V.total + ' cubes, the real air ' + V.realAir) : W ? '2060: your air holds ' + W.to + ' cubes, ' + (W.ans === 'level' ? 'as many as in 2023' : W.ans + ' from ' + W.from) + '. The other Earth has ' + W.other : !S.ta ? (lid ? 'Every cube is 10 billion tonnes of carbon. Drag the gold ring: when shall the sea shut?' : 'Drag the gold ring: in which year shall your chimneys stop?') : Math.floor(l.y) + ': ' + (lid ? m.out + ' cubes moved so far. ' + (p.shut < SHUT_NEVER && l.y >= p.shut ? 'Your sea is shut' : 'Both seas are open') : l.y >= p.stopY && p.stopY < 2060 ? 'your chimneys have stopped' : 'your chimneys still burn'),
      tiny ? (lid ? (p.shut >= SHUT_NEVER ? 'your sea never shuts' : 'your sea shuts in ' + p.shut) : act) + ' · this is ' + (S._real ? (lid ? 'the real Earth' : 'the Earth as now') : 'your Earth') : end ? 'which cube goes where is drawn by chance; how many go is worked out from the measured amounts' : lid ? 'what if the sea took no carbon? It shows what the sea has been doing · the town is drawn as it is today' : 'an event in one sphere runs on through the others · 1 second here is 2.5 years');
  }

  /* ---------------- geo: a globe on its stand, a seismometer on a rail, a chart recorder ---------------- */
  const GAZ = -0.42, GU = [Math.cos(GAZ), Math.sin(GAZ), 0], GN = [Math.sin(GAZ), -Math.cos(GAZ), 0], RAIL = 1.075;   // the rail stands a little inside the right-hand edge; GN looks to the student
  const GLAY = tiny => tiny ? { c: [0, 0.35, 1.98], rec: [0, -0.62, 0.42], w: 1.90, h: 0.62 } : { c: [0.98, 0.10, 1.13], rec: [-1.16, -0.25, 0.80], w: 1.96, h: 0.98 };
  const onGlobe = (C, r, deg) => { const a = deg * Math.PI / 180; return [C[0] + r * Math.sin(a) * GU[0], C[1] + r * Math.sin(a) * GU[1], C[2] + r * Math.cos(a)]; };
  const WCOL = { P: '#5DB9FF', S: '#FF7FB0' }, ICOL = { P: '#0B63C9', S: '#C22463' };
  function paintEarth(x, w, h) {                                  // the real map, or a plain sea until it has loaded
    const E = window.EARTH; if (!E || !E.ready()) { x.fillStyle = '#2C5D8A'; x.fillRect(0, 0, w, h); return; }
    const W = 1440, H = 720, c = document.createElement('canvas'); c.width = W; c.height = H; const y = c.getContext('2d'), d = y.createImageData(W, H); for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) { const la = 90 - (j + 0.5) / H * 180, lo = (i + 0.5) / W * 360 - 180, q = E.colourAt(la, lo), n = E.landAt(la, lo); d.data[k] = Math.min(255, q[0] * 1.22 + (n ? 8 : 0)); d.data[k + 1] = Math.min(255, q[1] * 1.22 + (n ? 8 : 4)); d.data[k + 2] = Math.min(255, q[2] * 1.18 + (n ? 0 : 18)); d.data[k + 3] = 255; } y.putImageData(d, 0, 0); x.drawImage(c, 0, 0, w, h);
  }
  function paintInside(solid, inner, tiny) { return (x, w) => {         // the cut face: every depth to scale
    const c = w / 2, R = w / 2, disc = (r, f) => { x.fillStyle = f; x.beginPath(); x.arc(c, c, R * r, 0, TAU); x.fill(); }, rad = (a, b, A, B) => { const q = x.createRadialGradient(c, c, R * a, c, c, R * b); q.addColorStop(0, A); q.addColorStop(1, B); return q; };
    disc(1, '#C9A36B'); disc(0.982, rad(0.546, 0.982, '#7D6E58', '#5E6350')); for (let i = 0; i < 1500; i++) { const a = h1(i) * TAU, r = 0.55 + 0.445 * Math.sqrt(h1(i + 5000)); x.fillStyle = h1(i + 900) > 0.5 ? 'rgba(232,226,205,.10)' : 'rgba(20,24,18,.16)'; x.beginPath(); x.ellipse(c + Math.cos(a) * r * R, c + Math.sin(a) * r * R, 5 + 10 * h1(i + 70), 2 + 3 * h1(i + 71), a, 0, TAU); x.fill(); }
    disc(0.546, solid ? rad(0.19, 0.546, '#A9A39A', '#7E786F') : rad(0.19, 0.546, '#FFC23E', '#E8812A')); if (!solid) { x.lineWidth = 3; for (let k = 0; k < 9; k++) { x.strokeStyle = 'rgba(255,236,170,.30)'; x.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = (0.23 + k * 0.036) * (1 + 0.018 * Math.sin(a * 5 + k * 2)); x.lineTo(c + Math.cos(a) * r * R, c + Math.sin(a) * r * R); } x.stroke(); } }
    const nm = (t, r, f, c2) => { if (tiny && f < 50 && t !== 'INNER CORE') return; text(x, t, c, c + r * R, '700 ' + (tiny ? f === 40 ? 66 : 92 : f) + 'px ' + SANS, c2, 'center'); }; nm('MANTLE', 0.70, 62, 'rgba(255,255,255,.92)'); nm('solid rock', 0.775, 46, 'rgba(255,255,255,.80)'); nm('CRUST, very thin', 0.915, 38, 'rgba(255,226,176,.95)');
    disc(0.1917, inner === 'liquid' ? '#FFD774' : rad(0, 0.1917, '#FFF7DC', '#F0DFB4')); x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 4; [0.546].concat(solid || inner === 'liquid' ? [] : [0.1917]).forEach(r => { x.beginPath(); x.arc(c, c, R * r, 0, TAU); x.stroke(); });
    nm('OUTER CORE', 0.33, 54, '#3A2006'); nm(solid ? 'made solid' : 'liquid iron', 0.40, 42, '#3A2006'); nm('INNER CORE', 0.02, 40, '#3A2A10'); nm(solid || inner !== 'liquid' ? 'solid iron' : 'made liquid', 0.085, 34, '#3A2A10');
  }; }
  /* the recorder's paper: minutes along it, the pen's line, and, once the run is over, the names of what came */
  function paintPaper(x, w, h, s, tiny) {
          const q = s.p, t = s.tq || 0, live = s.ready >= 1, st = q.station, pen = live ? stationArrivals(q, st) : null, tEnd = live ? quakeEnd(q, st) : 1800, dueT = live ? sDue(st) : 1500, X = tt => 0.055 + tt / (tEnd * 1.10) * 0.915;
          x.fillStyle = '#FBF8EE'; x.fillRect(0, 0, w, h); const Xp = tt => X(tt) * w, y0 = h * 0.52, fs = tiny ? 70 : 62; x.strokeStyle = '#E3DCC8'; x.lineWidth = 2; for (let m = 0; m <= tEnd * 1.10 / 60; m += 1) { x.lineWidth = m % 5 ? 1.5 : 4; x.beginPath(); x.moveTo(Xp(m * 60), h * 0.10); x.lineTo(Xp(m * 60), h * 0.88); x.stroke(); if (m % 5 === 0) text(x, m === 5 ? '5 min' : String(m), Xp(m * 60), h * (tiny ? 0.915 : 0.94), '700 ' + fs + 'px ' + SANS, '#6B6250', 'center'); } 
          x.strokeStyle = '#8A7F66'; x.setLineDash([12, 12]); x.lineWidth = 4; x.beginPath(); x.moveTo(Xp(dueT), h * 0.17); x.lineTo(Xp(dueT), h * 0.86); x.stroke(); x.setLineDash([]); if (s.done && geoVerdict(s.p).tS == null) text(x, tiny ? 'S due, if all were solid' : 'S was due here, if the whole Earth were solid', Xp(dueT) - 14, h * 0.115, '600 ' + Math.round(fs * 0.80) + 'px ' + SANS, '#6B6250', 'right');
          if (!pen) return; x.lineJoin = 'round'; x.lineWidth = 4.5; const dt = Math.max(1.2, tEnd / 1500); let col = null; const cat = tt => { let c = null; pen.all.forEach(q2 => { if (tt > q2.t && tt < q2.t + (q2.w === 'S' ? 200 : 170) && q2.amp > 0.01) c = q2.w; }); return s.done ? c : null; }; x.beginPath(); for (let tt = 0; tt <= t; tt += dt) { const c = cat(tt), yy = y0 - clamp(penAt(pen, tt), -1.7, 1.7) / 1.75 * h * 0.36; if (c !== col) { x.strokeStyle = col ? ICOL[col] : '#1B2430'; x.lineTo(Xp(tt), yy); x.stroke(); x.beginPath(); col = c; } x.lineTo(Xp(tt), yy); } x.strokeStyle = col ? ICOL[col] : '#1B2430'; x.stroke();
          if (s.done) { const V = geoVerdict(q); [['P', V.tP, 'push wave (P)'], ['S', V.tS, 'side-to-side wave (S)']].forEach(([k, tt, nm]) => { if (tt != null) text(x, tiny ? k : nm, tiny ? Xp(tt) + 26 : clamp(Xp(tt) - 6, 20, w * (k === 'P' ? 0.72 : 0.60)), k === 'P' ? h * (tiny ? 0.30 : 0.22) : h * (tiny ? 0.20 : 0.80), '700 ' + fs + 'px ' + SANS, ICOL[k], tiny ? 'center' : 'left'); }); if (V.tS == null) text(x, 'no S wave came straight through', Xp(dueT) - 14, h * 0.74, '700 ' + Math.round(fs * 0.9) + 'px ' + SANS, ICOL.S, 'right'); }
  }
  function drawGeo(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tiny = g.w < 480, A = window.A3_6A, Y = GLAY(tiny), C = Y.c, ready = !!(window.EARTH && window.EARTH.ready && window.EARTH.ready()), key = coreKey(p); S._tiny = tiny;
    const end = S.ready >= 1 ? quakeEnd(p, p.station) : 1800, due = S.ready >= 1 ? sDue(p.station) : 1500, arr = S.ready >= 1 ? stationArrivals(p, p.station) : null;
    const sc = G.scene(S, 'geo' + (tiny ? 'p' : '') + ready + key, K => {
      const T = K.T; room(K.lab({ w: tiny ? 9 : 10, d: 4.4, top: 'slate', room: 0.42, at: [0, 0.1, 0] }));
      // the globe: the quake is at the top, so its waves run down it like rings of light
      const ball = K.group({ at: C }), spin = K.group({ in: ball }), la = 52 * Math.PI / 180, lo = -170 * Math.PI / 180, v = new T.Vector3(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)), q1 = new T.Quaternion().setFromUnitVectors(v, new T.Vector3(0, 0, 1)), q2 = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 2.35); spin.quaternion.copy(q2.multiply(q1)); const pl = K.planet(1, 'earth' + ready, paintEarth, { in: spin, px: 2048, m: { roughness: 0.62, color: '#FFFFFF' } }); pl.ball.castShadow = true;
      const cut = K.cut(ball, GN, 9), dn = GN[0] * C[0] + GN[1] * C[1];
      const face = new T.Mesh(new T.CircleGeometry(0.999, 128), null), tx = (() => { const c = document.createElement('canvas'); c.width = c.height = 1400; paintInside(p.outer === 'solid', p.inner, tiny)(c.getContext('2d'), 1400); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; })(); face.material = new T.MeshStandardMaterial({ map: tx, roughness: 0.85, emissive: '#FFFFFF', emissiveMap: tx, emissiveIntensity: 0.32 }); const fg = K.group({ at: [C[0], C[1], C[2]] }); fg.add(face); { const m = new T.Matrix4().makeBasis(new T.Vector3(GU[0], GU[1], 0), new T.Vector3(0, 0, 1), new T.Vector3(GN[0], GN[1], 0)); fg.quaternion.setFromRotationMatrix(m); }
      // the stand: a cast foot, a post, and a brass half-ring that holds the globe from behind
      K.lathe([[0, 0], [0.40, 0], [0.40, 0.02], [0.30, 0.045], [0.07, 0.07], [0, 0.07]], 'castIron', { at: [C[0], C[1] + 0.30, 0] }); if (tiny) K.cyl(0.03, C[2] - 1.08, 'brass', { at: [C[0], C[1] + 0.30, 0.05] }); const hp = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; hp.push([C[0] - 0.35 * Math.sin(a), C[1] + 1.05 * Math.sin(a), C[2] - 1.06 * Math.cos(a)]); } K.tube(hp, 0.018, 'brass', { steps: 120 }); K.rod([C[0], C[1] + 0.30, 0.05], [C[0] - 0.02, C[1] + 0.02, C[2] - 1.05], 0.026, 'brass');
      // the rail, its clips, and a tick every 30 degrees
      const rp = []; for (let i = 0; i <= 90; i++) rp.push(onGlobe(C, RAIL, 5 + i / 90 * 175)); K.tube(rp, 0.0095, 'steel', { steps: 220 }); for (let d = 30; d <= 180; d += 30) { K.rod(onGlobe(C, 1.0, d), onGlobe(C, RAIL, d), 0.006, 'steel'); K.sphere(0.017, 'brass', { at: onGlobe(C, RAIL, d) }); }
      // the quake: a cracked, glowing scar at the top
      const qk = K.group({ at: [C[0], C[1], C[2] + 1.002] }); [0, 1.3, 2.3, 3.9, 5.2].forEach((a, i) => { const L1 = 0.10 + 0.05 * h1(i); K.tube([[0, 0, 0.004], [Math.cos(a) * L1 * 0.5 + 0.012, Math.sin(a) * L1 * 0.5, 0.004], [Math.cos(a + 0.2) * L1, Math.sin(a + 0.2) * L1, -0.004]], 0.006, 'glow', { in: qk, m: { color: '#FFB03A' }, cast: false }); }); const gl = K.glow('#FFA030', 0.34, { in: qk, at: [0, 0, 0.02], alpha: 0.8 });
      // the seismometer, drawn much too big on purpose
      const sm = K.group(); K.box([0.15, 0.13, 0.022], 'aluminium', { in: sm, at: [0, 0, 0.022] }); K.cyl(0.045, 0.075, 'gloss', { in: sm, at: [-0.02, 0, 0.034], m: { color: '#D8372F' } }); K.cyl(0.014, 0.03, 'chrome', { in: sm, at: [-0.02, 0, 0.108] }); K.box([0.035, 0.05, 0.045], 'plastic', { in: sm, at: [0.048, 0, 0.055], m: { color: '#2A313B' } }); K.keep(sm, 0.15, 0.13, 0.14);
      // the two rings of light
      const mk = c => { const a = K.group(); K.mesh(new T.TorusGeometry(1, 0.011, 10, 160), 'glow', { in: a, cast: false, m: { color: c, transparent: true } }); const b = K.mesh(new T.TorusGeometry(1, 0.034, 10, 160), 'glow', { in: a, cast: false, m: { color: c, transparent: true, opacity: 0.25, depthWrite: false } }); a.wide = b; return a; }, ring = { P: mk(WCOL.P), S: mk(WCOL.S) }, stop = mk('#FFFFFF'); stop.wide.visible = false;
      const dots = { P: K.swarm(1400, 0.0125, 'glow', { seg: 8, cast: false, m: { color: '#BFE6FF' } }), S: K.swarm(1400, 0.0125, 'glow', { seg: 8, cast: false, m: { color: '#FFC2DA' } }) };
      // the recorder: a wooden case, white paper, and a pen on a carriage
      const rc = K.group({ at: Y.rec, rot: [1.20, 0, 0] }), W = Y.w, H = Y.h; K.box([W + 0.10, H + 0.14, 0.07], 'wood', { in: rc, at: [0, 0, -0.045] }); const paper = K.screen(W, H, { in: rc, at: [0, 0, 0.001], px: 1800, lit: false, rough: 0.9 }); K.rod([-W / 2, H / 2 + 0.03, 0.05], [W / 2, H / 2 + 0.03, 0.05], 0.009, 'chrome', { in: rc }); [-1, 1].forEach(a => K.box([0.03, 0.05, 0.09], 'brass', { in: rc, at: [a * (W / 2 + 0.018), H / 2 + 0.03, 0.02] })); const car = K.group({ in: rc }); K.box([0.06, 0.055, 0.045], 'gloss', { in: car, at: [0, H / 2 + 0.03, 0.05], m: { color: '#D8372F' } }); const arm = K.rod([0, 0, 0], [0, 0, 1], 0.0055, 'steel', { in: car }), nib = K.sphere(0.013, 'gloss', { in: car, m: { color: '#D8372F' } });
      if (!tiny) [-1, 1].forEach(a => K.box([0.05, 0.40, Math.max(0.06, Y.rec[2] - H / 2 + 0.10)], 'wood', { at: [Y.rec[0] + a * W * 0.36, Y.rec[1] + 0.10, Math.max(0.06, Y.rec[2] - H / 2 + 0.10) / 2] })); K.keep(K.group({ at: Y.rec }), W, 0.2, H);
      const clk = A.bigMeter(K, 'MINUTES AFTER THE QUAKE', { at: tiny ? [0.55, -1.25, -9] : [0.42, -1.02, 0], w: tiny ? 0.62 : 0.62, h: 0.17, cap: 0.40 });
      return s => {
        const q = s.p, t = s.tq || 0, live = s.ready >= 1, op = ease(s.op || 0), st = q.station, a = st * Math.PI / 180, pen = live ? stationArrivals(q, st) : null, tEnd = live ? quakeEnd(q, st) : 1800;
        rc.visible = !tiny; clk.visible = !tiny; cut.at(dn + 1.06 - op * 1.06); fg.visible = op > 0.02; gl.material.opacity = 0.25 + 0.55 * Math.exp(-((t % 400) / 160)) * (s.ta ? 1 : 0.6);
        const sp = onGlobe(C, RAIL + 0.004, st); sm.position.set(sp[0], sp[1], sp[2]); sm.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(Math.sin(a) * GU[0], Math.sin(a) * GU[1], Math.cos(a)));
        ['P', 'S'].forEach(w => { const r = live && s.ta && !s.done ? leadRing(q, w, t) : null, on = !!r && r.land != null && r.land > 0.5 && r.land < 179; ring[w].visible = on; if (on) { const b = r.land * Math.PI / 180, k = 1.006 * Math.sin(b); ring[w].position.set(C[0], C[1], C[2] + 1.006 * Math.cos(b)); ring[w].scale.set(k, k, 1); ring[w].children[0].material.opacity = r.fade; ring[w].wide.material.opacity = 0.30 * r.fade; }
          let n = 0; if (live && op > 0.98 && s.tr != null) frontAt(q, w, s.tr).forEach(seg => { const f = seg.creep ? 0.55 : 1; for (let i = 1; i < seg.length; i++) { const u = seg[i - 1], v2 = seg[i], P = (e, sg) => [e[0] * Math.sin(e[1]) * sg, e[0] * Math.cos(e[1])]; for (const sg of [1, -1]) { const m = P(u, sg), o = P(v2, sg), d = Math.hypot(m[0] - o[0], m[1] - o[1]), c = Math.max(1, Math.ceil(d / 0.016)); for (let j = 0; j < c && n < 1400; j++) { const e = (j + 0.5) / c, X = m[0] + (o[0] - m[0]) * e, Z2 = m[1] + (o[1] - m[1]) * e; dots[w].at(n++, C[0] + X * GU[0] + GN[0] * 0.012, C[1] + X * GU[1] + GN[1] * 0.012, C[2] + Z2, f); } } } }); dots[w].done(n); });
        const oS = live && s.done ? leadRing(q, 'S', 1e6).outAt : 180; stop.visible = live && !!s.done && q.outer === 'liquid' && op < 0.5; if (stop.visible) { const b = oS * Math.PI / 180, k = 1.004 * Math.sin(b); stop.position.set(C[0], C[1], C[2] + 1.004 * Math.cos(b)); stop.scale.set(k, k, 1); }
        const X = tt => 0.055 + tt / (tEnd * 1.10) * 0.915, now = penRest(t) + (pen ? penAt(pen, t) - penRest(t) : 0), px = (X(t) - 0.5) * W, py = clamp(now, -1.7, 1.7) / 1.75 * H * 0.36 - H * 0.02; car.position.x = px; const top = [0, H / 2 + 0.03, 0.05], d = [0 - top[0], py - top[1], 0.012 - top[2]], len = Math.hypot(d[1], d[2]); arm.position.set(top[0], top[1], top[2]); arm.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(d[0] / len, d[1] / len, d[2] / len)); arm.scale.z = len; nib.position.set(0, py, 0.012);
if (!tiny) paper.paint([st, key, Math.round(t / 7), !!s.done, live, tiny].join(), (x, w, h) => paintPaper(x, w, h, s, tiny));
        clk.show((t / 60).toFixed(1), '', '#8FD0FF');
      };
    }, { focus: [0, 0, 1], radius: 2.6, env: 0.42, key: 2.7, light: [-3, -4, 5], frame: tiny ? [[-1.15, -0.4, -1.02], [1.30, 0.3, 3.06]] : [[-2.12, -0.6, 0.02], [2.02, 0.1, 2.22]], view: { theta: -1.5708, phi: 0.10 } });
    const big = tiny && !!S.done && (S._big == null ? (S.after || 0) > 5 : S._big); if (tiny) { S._zoom = S._zoom == null ? 0 : S._zoom; S._zoom += ((big ? 1 : 0) - S._zoom) * 0.2; if (Math.abs((big ? 1 : 0) - S._zoom) < 0.02) S._zoom = big ? 1 : 0; fly(S, sc, [[-1.15, -0.4, -1.02], [1.30, 0.3, 3.06]], [[-1.15, -0.4, 0.55], [1.30, 0.3, 3.06]], S._zoom, 0.10, 0.10); }
    G.draw(g, S, sc, { bg: '#0B0F16' }); if (tiny) flown(S);
    if (tiny && S.done) { const x = g.w - 62, y = g.h - 22; chip(g, x, y, big ? 'show the paper' : 'show the globe', '#8FD0FF', 11.5); g.handle(x, y, 24, 'big'); S._bigNow = big; }
    if (tiny && !big) { const c = S._pap || (S._pap = document.createElement('canvas')); c.width = 1500; c.height = 430; paintPaper(c.getContext('2d'), 1500, 430, S, true); const pw = g.w - 12, ph = pw * 430 / 1500, py = g.h - ph - 46; g.ctx.save(); g.ctx.imageSmoothingQuality = 'high'; g.ctx.drawImage(c, 6, py, pw, ph); g.ctx.strokeStyle = '#A9804C'; g.ctx.lineWidth = 4; g.ctx.strokeRect(6, py, pw, ph); g.ctx.restore(); }
    const sp = onGlobe(C, RAIL + 0.03, p.station); G.handle(g, S, sp, 'station', { r: tiny ? 11 : 14 });
    const L1 = [{ at: onGlobe(C, RAIL + 0.13, p.station), r: 12, text: 'seismometer', side: 'r', colour: '#FFD36B' }, { at: [C[0], C[1], C[2] + 1.02], r: 16, text: 'the quake', side: 't', colour: '#FFC06A' }], t = S.tq || 0, live = S.ready >= 1;
    if (tiny && S.done && S.op > 0.9) L1.push({ at: onGlobe(C, 0.992, -78), r: 3, text: 'crust', side: 'l', colour: '#FFE2B0' });
    if (live && S.ta && !S.done) ['P', 'S'].forEach(w => { const r = leadRing(p, w, t); if (r.land != null && r.land > 12 && r.land < 172 && r.fade > 0.15) { const b = r.land * Math.PI / 180, q = [C[0] - Math.sin(b) * 0.80, C[1] - Math.sin(b) * 0.60, C[2] + Math.cos(b)]; L1.push({ at: q, text: w === 'P' ? 'push wave' : 'side-to-side wave', side: 'l', colour: WCOL[w] }); } });
    G.labels(g, S, L1, { avoid: (() => { const a = G.at(S, [C[0], C[1], C[2] + 1]), b = G.at(S, C), r = Math.abs(b.y - a.y); return [{ x: b.x - r * 0.86, y: b.y - r * 0.72, w: r * 1.72, h: r * 1.50 }]; })() });
    const V = S.done ? geoVerdict(p) : null, mn = x => (x / 60).toFixed(1) + ' min';
    K0.header(g, !live && S.ta ? 'Working out the paths of the waves…' : !S.ta ? 'A big quake shakes the top of this globe. What will your seismometer hear?' : !S.done ? 'The rings show where each wave is coming up now. Watch the far side' : p.outer === 'solid' ? 'With a solid core both waves reach every place' : V.creep && V.tS != null ? 'At the edge: S came straight through after ' + mn(V.tS) + ', a faint P crept round after ' + mn(V.tP) : V.ans === 'both' ? 'Both waves came: the push wave after ' + mn(V.tP) + ', the side-to-side wave after ' + mn(V.tS)  : V.creep ? 'A faint push wave crept round the core, after ' + mn(V.tP) + '. Nothing came straight through' : V.ans === 'P' ? 'Only the push wave came straight through, after ' + mn(V.tP) : V.ans === 'none' ? 'Hardly anything came: you found the quiet belt' : 'You are standing at an edge: move a little and listen again',
      S.done ? tiny ? 'blue: push wave · pink: side-to-side wave' : 'the geosphere cut open, the same quake again: blue is the push wave, pink the side-to-side wave · the crust is drawn 3 times too thick' : 'Earth, 12,742 km across · the seismometer is drawn much too big · 1 second here is ' + (quakeRate(p, p.station) / 60).toFixed(1) + ' minutes');
  }

  /* ---------------- atmo: two balloons, each seen from beside it, and a height mast between them ---------------- */
  const ABAL = { mine: '#FFD36B', partner: '#8FD0FF' }, NDOT = 60, POLE = 6;
  const mixc = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = k => Math.round(((A >> k) & 255) + (((B >> k) & 255) - ((A >> k) & 255)) * clamp(u, 0, 1)); return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; };
  /* the view out from beside a balloon at z metres: the sky darkens as the air above thins, and the ground's edge bends */
  function paintSky(x, w, h, site, z) {
    const left = airAbove(site, z), d = Math.pow(1 - left, 2.2), dark = clamp((Math.log(1 / Math.max(1e-4, left)) / Math.log(60)), 0, 1), top = dark < 0.55 ? mixc('#2F7FD6', '#0D2A66', dark / 0.55) : mixc('#0D2A66', '#01030A', (dark - 0.55) / 0.45), mid = dark < 0.6 ? mixc('#7DB9EE', '#2F62B4', dark / 0.6) : mixc('#2F62B4', '#0A1F4C', (dark - 0.6) / 0.4), dip = Math.sqrt(2 * z / 6.371e6), hz = h * (0.575 + 0.45 * dip), R = w * (z < 1500 ? 60 : clamp(0.16 / Math.max(0.003, dip), 1.6, 60)), edge = X => hz + (X - w / 2) * (X - w / 2) / (2 * R);
    const q = x.createLinearGradient(0, 0, 0, hz); q.addColorStop(0, top); q.addColorStop(0.62, mid); q.addColorStop(0.93, mixc('#CFE8F8', '#6FA9E6', d)); q.addColorStop(1, mixc('#EDF5F8', '#CFE9FF', d)); x.fillStyle = q; x.fillRect(0, 0, w, h);
    if (dark > 0.80) for (let i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,' + ((dark - 0.80) * 3 * h1(i + 9)).toFixed(3) + ')'; x.fillRect(h1(i) * w, h1(i + 50) * hz * 0.6, 2, 2); }
    x.save(); x.beginPath(); x.moveTo(0, edge(0)); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * w, edge(i / 40 * w)); x.lineTo(w, h); x.lineTo(0, h); x.closePath(); x.clip();
    const cold = site === 'polar', g1 = x.createLinearGradient(0, hz, 0, h); g1.addColorStop(0, cold ? '#C9DCEA' : '#9CC3DC'); g1.addColorStop(0.18, cold ? '#DDE8EF' : site === 'tropics' ? '#4C8A5C' : '#6B9560'); g1.addColorStop(1, cold ? '#EAF1F5' : site === 'tropics' ? '#2F6B3F' : '#4F7A45'); x.fillStyle = g1; x.fillRect(0, hz - 4, w, h);
    const sc = 1 / (1 + z / 2600); x.fillStyle = cold ? '#7FA5BF' : '#3F7FA8'; x.beginPath(); x.moveTo(w, hz - 4); for (let i = 0; i <= 30; i++) { const u = i / 30, yy = hz + u * (h - hz); x.lineTo(w * (0.60 + 0.10 * Math.sin(u * 7 / sc * 0.3 + 1) + 0.04 * Math.sin(u * 23) - 0.12 * u), yy); } x.lineTo(w, h); x.fill();
    if (z < 5000) for (let i = 0; i < 26; i++) { const u = Math.pow(h1(i + 200), 1.6), yy = hz + 6 + u * (h - hz), s = (8 + 60 * u) * sc; x.fillStyle = ['#7FA35E', '#A8A868', '#5E8A4C', '#8FB06C'][i % 4]; if (cold) x.fillStyle = 'rgba(255,255,255,.5)'; x.globalAlpha = 0.6; x.fillRect(h1(i + 230) * w * 0.55, yy, s * 2.2, s * 0.6); } x.globalAlpha = 1;
    if (z > 1200) { const k = clamp((z - 1200) / 2500, 0, 1); for (let i = 0; i < 70; i++) { const u = Math.pow(h1(i + 400), 1.5), yy = hz + 4 + u * (h - hz) * 0.98, s = (6 + 70 * u) * (0.35 + 0.65 / (1 + z / 9000)); x.fillStyle = 'rgba(255,255,255,' + (0.30 * k).toFixed(3) + ')'; const X = h1(i + 460) * w; for (let j = 0; j < 5; j++) { x.beginPath(); x.ellipse(X + (h1(i * 7 + j) - 0.5) * s * 2.6, yy + (h1(i * 9 + j) - 0.5) * s * 0.4, s * (0.6 + 0.6 * h1(i + j)), s * 0.26, 0, 0, TAU); x.fill(); } } }
    x.restore(); x.strokeStyle = 'rgba(190,228,255,' + (0.25 + 0.65 * dark).toFixed(2) + ')'; x.lineWidth = 2 + 7 * dark; x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(i / 40 * w, edge(i / 40 * w) - 2); x.stroke();
  }
  function flightWindow(S, g, who, r, tiny) {                     // one balloon in its own window
    const p = S.p, G = window.GL3, at = S.at, F = at.twin[who], D0 = who === 'mine' ? p.fill : p.partner, q = F.lifts ? flightAt(F, Math.min(at.t + (S.fall || 0), (F.tLand || 1e9) - 0.001)) : { z: 0, D: D0, state: 'ground' }, burst = F.lifts && at.t >= F.burst.t;
    const sc = G.scene(S, 'fly' + who + p.site + (tiny ? 'p' : ''), K => {
      const T = K.T, sky = K.screen(34, 34, { at: [0, 16, -0.5], rot: [Math.PI / 2, 0, 0], px: 760 }); sky.receiveShadow = false;
      const fld = K.group(), cold = p.site === 'polar'; K.mesh(new T.PlaneGeometry(60, 70), 'matt', { in: fld, at: [0, -5, 0], m: { color: cold ? '#E6EEF3' : '#6F9A4E', roughness: 1 } }); const gr = K.swarm(900, new T.ConeGeometry(0.03, 0.22, 4).rotateX(Math.PI / 2), 'matt', { in: fld, cast: false, m: { color: '#FFFFFF' } }); for (let i = 0; i < 900; i++) { gr.at(i, -7 + 14 * h1(i), -2 + 9 * h1(i + 1000), 0.09, 0.6 + h1(i + 2000)); gr.tint(i, cold ? '#D5E2EA' : ['#5C8A3E', '#7BA454', '#8FB565'][i % 3]); } gr.done();
      const pad = K.group({ in: fld }); K.cyl(0.11, 1.35, 'gloss', { in: pad, at: [-1.9, 0.6, 0], m: { color: '#7A4B22' } }); K.cyl(0.05, 0.16, 'brass', { in: pad, at: [-1.9, 0.6, 1.35] }); const post = K.group({ in: pad, at: [1.7, 0.5, 0] }); for (let i = 0; i < 6; i++) K.cyl(0.035, 0.30, 'matt', { in: post, at: [0, 0, i * 0.30], m: { color: i % 2 ? '#F2F2EE' : '#C8362E' } });
      const hose = K.tube([[-1.9, 0.6, 1.48], [-1.5, 0.3, 1.0], [-0.7, 0.05, 0.6], [-0.1, 0, 1.0], [0, 0, 1.5]], 0.028, 'rubber', { in: fld });
      const bal = K.group(), prof = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI, s = Math.sin(a), c = -Math.cos(a); prof.push([Math.max(0.0001, 0.5 * s * (1 - 0.10 * Math.max(0, -c))), 0.5 * c * (c < 0 ? 1.14 : 1)]); } const skin = K.lathe(prof, 'skin', { in: bal, seg: 72, order: 5, m: { color: '#F6EFE2', opacity: 0.46, transparent: true, roughness: 0.35, side: T.FrontSide } }), neck = K.cyl(0.035, 0.14, 'skin', { in: bal, at: [0, 0, -0.68], m: { color: '#E8DCC6' } });
      const he = K.swarm(400, 0.045, 'glow', { seg: 8, cast: false, m: { color: '#FFB84A' } }), ln = K.group(), str = K.cyl(0.010, 1, 'matt', { in: ln, m: { color: '#EDEDE6' } }), chute = K.lathe([[0.02, 0.30], [0.30, 0.22], [0.42, 0.02], [0.40, 0.02], [0.28, 0.20], [0.02, 0.28]], 'matt', { in: ln, m: { color: '#E4572E', side: T.DoubleSide, roughness: 0.8 } }), cord = [0, 1].map(() => K.cyl(0.008, 1, 'matt', { in: ln, m: { color: '#EDEDE6' } })), box = K.box([0.26, 0.20, 0.26], 'foam', { in: ln, m: { color: '#F4F4F0' } }); K.box([0.27, 0.02, 0.07], 'gloss', { in: ln, at: [0, -0.10, -0.02], m: { color: '#2F6FED' } }).visible = false;
      // the same rod in both windows: 6 metres, a band for each metre
      const rod = K.group({ at: [3.55, 0.2, -3.0] }); for (let i = 0; i < POLE; i++) K.cyl(0.055, 0.985, 'gloss', { in: rod, at: [0, 0, i], m: { color: i % 2 ? '#20262E' : '#F4F4EE' } });
      // a clear box, always 1 m wide, with the air outside in it: one dot for the same amount of gas everywhere
      const ab = K.group({ at: [-3.05, 0.2, -2.55] }), e = 0.5; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b], i, A4) => { const c = A4[(i + 1) % 4]; K.rod([a * e, b * e, -e], [a * e, b * e, e], 0.014, 'steel', { in: ab }); [-e, e].forEach(z => K.rod([a * e, b * e, z], [c[0] * e, c[1] * e, z], 0.014, 'steel', { in: ab })); }); const ad = K.swarm(NDOT, 0.045, 'glow', { seg: 8, in: ab, cast: false, m: { color: '#BFE6FF' } });
      const sh = K.swarm(60, new T.PlaneGeometry(0.30, 0.16), 'matt', { cast: false, m: { color: '#F6EFE2', side: T.DoubleSide } }), eu = new T.Euler(), qu = new T.Quaternion();
      return s => {
        const A = s.at, F1 = A.twin[who], d0 = who === 'mine' ? s.p.fill : s.p.partner, Q = F1.lifts ? flightAt(F1, Math.min(A.t + (s.fall || 0), (F1.tLand || 1e9) - 0.001)) : { z: 0, D: d0 }, gone = F1.lifts && A.t >= F1.burst.t, bT = gone ? s.popAt[who] || 0 : 0, z = Q.z, D = gone ? BALLOONS[s.p.bal].burst : Q.D, t = s.ta;
        sky.paint([who, s.p.site, z < 2000 ? Math.round(z / 40) : Math.round(z / 250)].join(), (x, w, h) => paintSky(x, w, h, s.p.site, z)); const low = z < 90; fld.visible = low; pad.visible = !gone; const base = -Math.max(3.05, D / 2 + 2.3); fld.position.z = -3.1 - z; hose.visible = !s.ta;
        const lift = low && !F1.lifts ? -3.1 + 1.55 + D / 2 : low ? Math.max(-3.1 + 1.55 + D / 2, 0 - 1.4 + Math.min(1, z / 40) * 1.6) : 0.35; bal.position.set(0, 0, lift + 0.04 * Math.sin(t * 1.3)); bal.scale.setScalar(D); bal.rotation.z = t * 0.15; skin.visible = neck.visible = !gone; skin.material.opacity = clamp(0.62 - 0.07 * D, 0.24, 0.55);
        const nH = Math.round(NDOT * Math.PI / 6 * d0 * d0 * d0); for (let i = 0; i < nH && i < 400; i++) { const a = h1(i) * TAU + t * 0.5 * (h1(i + 7) - 0.5), c = 2 * h1(i + 100) - 1, rr = 0.46 * D * Math.cbrt(h1(i + 200)), s2 = Math.sqrt(1 - c * c); const k = gone ? 1 + bT * 5 : 1; he.at(i, Math.cos(a) * s2 * rr * k, Math.sin(a) * s2 * rr * k, lift + c * rr * k, gone ? Math.max(0.001, 1 - bT * 1.1) : 1); } he.done(gone && bT > 0.9 ? 0 : Math.min(400, nH));
        const y0 = lift - (gone ? 0 : 0.64 * D), len = 1.0; str.position.set(0, 0, y0 - len); str.scale.z = len; chute.position.set(0, 0, y0 - len - (gone ? 0.0 : 0.25)); chute.scale.set(gone ? 0.62 : 0.30, gone ? 0.62 : 0.30, gone ? 0.75 : 0.9); box.position.set(0, 0, Math.max(low ? -3.1 - z + 0.13 : -9, y0 - len - (gone ? 0.50 : 0.55)));
        // after the burst the box hangs from its parachute, drifts aside, and comes to rest on the ground
        str.visible = !gone; chute.rotation.y = 0; cord.forEach(c => { c.visible = gone; }); if (gone) { const g0 = -2.97, near = z < 60 ? 1 - z / 60 : 0, zb = -0.9 + (g0 + 0.9) * near * near, down = z < 0.5, xb = -1.6 * Math.min(1, bT / 2.5) + (down ? 0 : 0.10 * Math.sin(t * 1.1)); box.position.set(xb, 0, zb); chute.scale.set(1.35, 1.35, down ? 0.45 : 1.5); chute.position.set(xb + (down ? 0.75 : 0), 0, down ? -3.08 : zb + 0.75); const cp = chute.position; cord.forEach((c, i) => { const a = i ? 0.52 : -0.52, dx = cp.x + (down ? (i ? 0.1 : -0.5) : a) - xb, dz = cp.z + 0.04 - zb - 0.12, L = Math.hypot(dx, dz); c.position.set(xb, 0, zb + 0.12); c.scale.z = L; c.rotation.y = Math.atan2(dx, dz); }); }
        const nA = Math.round(NDOT * airLeft(s.p.site, z)); for (let i = 0; i < nA; i++) { const m = (a, f) => 0.45 * Math.sin(a * TAU + t * f); ad.at(i, m(h1(i + 11), 0.5 + h1(i)), m(h1(i + 21), 0.4 + h1(i + 1)), m(h1(i + 31), 0.6 + h1(i + 2))); } ad.done(nA);
        if (gone && bT < 1.6) { for (let i = 0; i < 60; i++) { const a = h1(i + 300) * TAU, c = 2 * h1(i + 400) - 1, s2 = Math.sqrt(1 - c * c), R1 = D / 2 * (1 + bT * (0.8 + h1(i + 500))); eu.set(i + bT * 9, i * 2 + bT * 7, i * 3); sh.at(i, Math.cos(a) * s2 * R1, Math.sin(a) * s2 * R1, lift + c * R1 - 2.2 * bT * bT, 1.5 - 0.6 * bT, qu.setFromEuler(eu)); } sh.done(60); } else sh.done(0);
      };
    }, { id: 'fly' + who, env: 0.7, key: 2.4, light: [-4, -5, 6], focus: [0, 0, 0], radius: 5, frame: [[-3.7, -0.4, -3.15], [3.75, 0.4, 3.35]], view: { theta: -1.5708, phi: 0.03 } });
    if (!sc) return q; const c2 = S.flyCam[who] || (S.flyCam[who] = Camera({ theta: -1.5708, phi: 0.03, dist: 13, target: [0, 0, 0.05], fov: 0.52 })); const asp = r.w / r.h; c2.dist = Math.max(7.7, 6.9 * asp) / 2 / Math.tan(0.26); c2.target = [0, 0, 0.1];
    const ctx = g.ctx; ctx.save(); ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.clip(); G.draw(g, S, sc, { bg: BG, cam: c2, rect: r }); ctx.restore(); ctx.save(); ctx.strokeStyle = ABAL[who]; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 12); ctx.stroke(); const fs = tiny ? 11.5 : 14; ctx.fillStyle = 'rgba(9,13,23,.80)'; ctx.beginPath(); ctx.roundRect(r.x + 8, r.y + 8, tiny ? r.w - 16 : 178, fs * 3.1, 7); ctx.fill(); text(ctx, who === 'mine' ? 'YOURS' : 'PARTNER’S', r.x + 16, r.y + 8 + fs * 0.9, '700 ' + fs + 'px ' + SANS, ABAL[who]); text(ctx, burst ? 'burst at ' + (F.burst.z / 1000).toFixed(1) + ' km' + (tiny ? '' : at.t + (S.fall || 0) >= F.tLand - 2 ? ' · landed' : ' · falling') : 'width ' + q.D.toFixed(1) + ' m · ' + (q.z / 1000).toFixed(1) + ' km', r.x + 16, r.y + 8 + fs * 2.2, '600 ' + fs + 'px ' + SANS, '#E7EDFB'); ctx.restore(); return q;
  }
  function drawAtmo(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tiny = g.w < 480, at = S.at, w = g.w, h = g.h, y0 = tiny ? 58 : 54, mw = tiny ? 62 : Math.min(150, w * 0.17), ww = (w - mw - 16) / 2, hh = h - y0 - (tiny ? 44 : 44); S._tiny = tiny; S.popAt = S.popAt || {}; S.flyCam = S.flyCam || {};
    g.ctx.fillStyle = '#0B0F16'; g.ctx.fillRect(0, 0, w, h); const R = { mine: { x: 6, y: y0, w: ww, h: hh }, partner: { x: w - ww - 6, y: y0, w: ww, h: hh } }, Q = { mine: flightWindow(S, g, 'mine', R.mine, tiny), partner: flightWindow(S, g, 'partner', R.partner, tiny) };
    // the mast: a painted board with a brass clip for each balloon
    const V = S.done ? atmoVerdict(p) : null, sc = G.scene(S, 'mast' + (tiny ? 'p' : ''), K => {
      const W = tiny ? 1.05 : 1.5, H = 5, b = K.screen(W, H, { rot: [Math.PI / 2, 0, 0], px: 420, lit: false, rough: 0.8 }); K.box([W + 0.14, 0.08, H + 0.14], 'wood', { at: [0, 0.05, 0] }); const Z = z => -H / 2 + 0.22 + z / 36 * (H - 0.44); b.paint('mast', (x, w1, h1_) => { const Y = z => h1_ * (0.5 - Z(z) / H), q = x.createLinearGradient(0, h1_, 0, 0); q.addColorStop(0, '#BFE0F7'); q.addColorStop(0.32, '#5E9BDB'); q.addColorStop(0.62, '#173C7C'); q.addColorStop(1, '#050B1C'); x.fillStyle = q; x.fillRect(0, 0, w1, h1_); for (let z = 0; z <= 35; z++) { const m = z % 5 === 0; x.fillStyle = z > 13 ? '#E7EDFB' : '#14202E'; x.fillRect(w1 / 2 - (m ? 34 : 18), Y(z) - (m ? 2.5 : 1.2), m ? 68 : 36, m ? 5 : 2.4); if (m) text(x, String(z), w1 / 2, Y(z) - (tiny ? 46 : 34), '700 ' + (tiny ? 84 : 58) + 'px ' + SANS, z > 13 ? '#FFFFFF' : '#14202E', 'center'); }
        x.fillStyle = '#F4F7FA'; x.beginPath(); x.moveTo(0, Y(0)); x.lineTo(w1 * 0.10, Y(5)); x.lineTo(w1 * 0.17, Y(8.8)); x.lineTo(w1 * 0.24, Y(5.4)); x.lineTo(w1 * 0.34, Y(0)); x.fill(); if (!tiny) { text(x, 'Everest', w1 * 0.03, Y(9.9), '700 36px ' + SANS, '#14202E'); text(x, 'airliners', w1 * 0.98, Y(12.0), '700 36px ' + SANS, '#14202E', 'right'); } x.strokeStyle = '#F4F7FA'; x.lineWidth = 7; x.beginPath(); x.moveTo(w1 * 0.72, Y(10.7)); x.lineTo(w1 * 0.94, Y(10.7)); x.moveTo(w1 * 0.83, Y(10.7)); x.lineTo(w1 * 0.77, Y(10.1)); x.stroke(); text(x, 'km', w1 * 0.80, Y(35), '700 ' + (tiny ? 60 : 44) + 'px ' + SANS, '#FFFFFF', 'center'); });
      const clip = {}; ['mine', 'partner'].forEach((k, i) => { const c = K.group(); K.box([0.40, 0.10, 0.10], 'gloss', { in: c, at: [(i ? 1 : -1) * (W / 2 - 0.12), -0.05, 0], m: { color: ABAL[k] } }); K.mesh(new K.T.ConeGeometry(0.07, 0.16, 4).rotateZ(i ? Math.PI / 2 : -Math.PI / 2), 'gloss', { in: c, at: [(i ? 1 : -1) * (W / 2 - 0.40), -0.05, 0], m: { color: ABAL[k] } }); c.tag = K.box([0.44, 0.02, 0.028], 'glow', { at: [(i ? 1 : -1) * (W / 2 - 0.14), -0.03, 0], m: { color: ABAL[k] } }); clip[k] = c; });
      return s => { ['mine', 'partner'].forEach(k => { const F = s.at.twin[k], q = F.lifts ? flightAt(F, Math.min(s.at.t, F.burst.t)) : { z: 0 }, z = Z(q.z / 1000); clip[k].position.z = z; clip[k].tag.position.z = z; }); };
    }, { id: 'mast', env: 0.9, key: 2.2, focus: [0, 0, 0], radius: 3, frame: [[-0.8, 0, -2.6], [0.8, 0, 2.6]], view: { theta: -1.5708, phi: 0.02 } });
    if (sc) { const r = { x: 6 + ww + 2, y: y0, w: mw, h: hh }, c3 = S.flyCam.mast || (S.flyCam.mast = Camera({ theta: -1.5708, phi: 0.02, dist: 11, target: [0, 0, 0], fov: 0.5 })); c3.dist = Math.max(tiny ? 1.25 : 1.72, 5.3 * r.w / r.h) / 2 / Math.tan(0.25); G.draw(g, S, sc, { bg: '#0B0F16', cam: c3, rect: r }); }
    if (!at.t || S.done) { const D = p.fill, zc = S.done ? 0.2 : -3.1 + 1.55 + D / 2, h0 = G.at(S, [D / 2, 0, zc], S.flyCam.mine); G.handle(g, S, [D / 2, 0, zc], 'fill', { r: tiny ? 11 : 14, cam: S.flyCam.mine }); S._fill = h0; const c = G.at(S, [0, 0, zc], S.flyCam.mine); S._fillC = c; if (S.done) { const x = g.ctx; x.save(); x.strokeStyle = 'rgba(255,211,107,.75)'; x.setLineDash([5, 5]); x.lineWidth = 2; x.beginPath(); x.arc(c.x, c.y, h0.x - c.x, 0, TAU); x.stroke(); x.restore(); chip(g, c.x, c.y + (h0.x - c.x) + 24, 'fill a new one', '#FFD36B', tiny ? 11 : 13); } }
    const km = z => (z / 1000).toFixed(1) + ' km', rate = at.clock.rate(at.s) / 60;
    K0.header(g, V ? V.key === 'noLift' ? 'Yours never left the ground. Your partner’s burst at ' + km(V.zPartner) : 'Yours burst at ' + km(V.zMine) + ', your partner’s at ' + km(V.zPartner) : !at.t ? 'Drag the ring: how wide will you fill your balloon?' : 'Same rubber, same box. ' + (Q.mine.z > Q.partner.z + 50 ? 'Yours leads' : Q.partner.z > Q.mine.z + 50 ? 'Your partner’s leads' : 'Side by side'),
      (at.t ? (S.done ? 'the race ended after ' + Math.floor(at.t / 60) + ' min' : 'time ' + Math.floor(at.t / 60) + ' min · 1 second here is ' + rate.toFixed(0) + ' minutes') : 'yours ' + p.fill.toFixed(2) + ' m, your partner’s ' + p.partner.toFixed(1) + ' m') + (S.done ? ' · now both boxes come down, 10 minutes a second' : ' · the striped rod is 6 m · each dot is the same amount of gas'));
  }

  /* ---------------- bio: two domes in the wild. 1 unit = 10 m ---------------- */
  const VEG = {                                                   // what each place looks like: ground, plants for each gram that grows, haze
    yakutsk: { g0: '#6F7550', g1: '#8A8560', snow: 0.16, tree: 'larch', t: 0.040, gr: 1.3, dry: '#A79C5E', lush: '#5E8A3C', el: 24, hill: 0.30 },
    utqiagvik: { g0: '#7B7A4C', g1: '#9A8A55', snow: 0.24, tree: null, t: 0, gr: 3.0, dry: '#A8854A', lush: '#7E9A48', el: 14, hill: 0.08 },
    timbuktu: { g0: '#C9A468', g1: '#D9B87E', snow: 0, tree: 'acacia', t: 0.0085, gr: 1.25, dry: '#C6A459', lush: '#4F9A38', el: 58, hill: 0.12 },
    cairo: { g0: '#D8B57A', g1: '#E6C88F', snow: 0, tree: null, t: 0, gr: 2.2, dry: '#BFA560', lush: '#6E9A46', el: 55, hill: 0.34 },
    delhi: { g0: '#8A8A52', g1: '#A39A62', snow: 0, tree: 'acacia', t: 0.0085, gr: 0.45, dry: '#A8A052', lush: '#4C9438', el: 48, hill: 0.10 },
    manaus: { g0: '#46381F', g1: '#5A4C2C', snow: 0, tree: 'broad', t: 0.0115, gr: 0.32, dry: '#6E9440', lush: '#2F7A2E', el: 50, hill: 0.16 },
    vostok: { g0: '#E9F0F5', g1: '#DCE7EF', snow: 1, tree: null, t: 0, gr: 2, dry: '#9AA58A', lush: '#8FA57A', el: 12, hill: 0.03 }
  };
  const TOPS = { warmth: 11, water: 13 };
  const vegOf = k => VEG[k] || VEG.delhi, DX = 1.88, DR = 1.5, BY = 0.4, RG = { x: 3.92, y: -1.55, z0: 0.12, h: 1.75 }, TG = { x: 4.60, y: -1.55, z0: 0.12, h: 1.75 };
  const wetZ = w => RG.z0 + (w + 80) / 230 * RG.h, warmZ = t => TG.z0 + (t + 10) / 20 * TG.h;
  function drawBio(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tiny = g.w < 480, A = window.A3_6A, b = S.bi, pl = PLACEK[p.place], V = S.done ? bioVerdict(p) : null; S._tiny = tiny;
    const ox = tiny ? { d: 1.62, r: [-2.62, -1.70], t: [2.32, -1.70] } : { d: DX, r: [RG.x, RG.y], t: [TG.x, TG.y] };
    const sc = G.scene(S, 'bio' + p.place + (tiny ? 'p' : ''), K => {
      const T = K.T, v = vegOf(p.place), hz = (x, y) => v.hill * (0.5 + 0.5 * Math.sin(x * 0.55 + 1) * Math.sin(y * 0.42 + 0.4)) * clamp((y - 2.6) / 4, 0, 1) * 2.2 + (Math.abs(y - 1) < 2.6 ? 0 : 0.03 * Math.sin(x * 2.1) * Math.sin(y * 1.7)), nz = (x, y) => A.noise3(x * 1.7, y * 1.7, 3);
      K.sky({ elevation: v.el, azimuth: 235, haze: p.place === 'cairo' || p.place === 'timbuktu' ? 0.55 : 0.30, clouds: p.place === 'manaus' ? 0.6 : p.place === 'cairo' ? 0.05 : 0.35, r: 60 }); const cw = 44, cd = 34, col = (a, b2) => { const x = (a - 0.5) * cw, y = (b2 - 0.5) * cd + 5, n = nz(x, y), sn = v.snow ? clamp((v.snow * 1.6 + 0.05 - (A.noise3(x * 0.9 + 9, y * 0.9, 1) + 0.22 * (A.noise3(x * 4, y * 4, 2) - 0.5))) / 0.13, 0, 1) : 0, soil0 = hexS(mixH(v.g0, v.g1, clamp(n * 1.5 - 0.25 + 0.5 * (A.noise3(x * 6, y * 6, 5) - 0.5), 0, 1))); return sn ? hexS(mixH(soil0, '#EDF2F5', sn * sn * (3 - 2 * sn))) : soil0; }; K.terrain(cw, cd, 250, 205, (a, b2) => hz((a - 0.5) * cw, (b2 - 0.5) * cd + 5), col, { at: [0, 5, 0], cast: false });
      // plants outside, the same as in the dome left alone
      const cone = (() => { const V1 = [], N1 = [], C1 = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, l = 0.10 + 0.09 * h1(i + 2), d = 0.030 + 0.045 * h1(i + 12), w0 = 0.0065, ca = Math.cos(a), sa = Math.sin(a), b0 = [ca * 0.012, sa * 0.012], P = (f, q) => [b0[0] + ca * d * f * f - sa * w0 * q * (1 - f * 0.6), b0[1] + sa * d * f * f + ca * w0 * q * (1 - f * 0.6), l * f * (1 - 0.18 * f)]; const m = [P(0, 1), P(0, -1), P(0.6, 1), P(0.6, -1), P(1, 0)]; [[0, 1, 2], [1, 3, 2], [2, 3, 4]].forEach(t => t.forEach(j => { V1.push(...m[j]); N1.push(ca * 0.4, sa * 0.4, 0.85); const c = j < 2 ? 0.55 : j < 4 ? 0.85 : 1.1; C1.push(c, c, c); })); } const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(V1), 3)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(N1), 3)); q.setAttribute('color', new T.BufferAttribute(new Float32Array(C1), 3)); return q; })(), treeG = kind => {
        const V0 = [], N0 = [], C0 = [], tri = (A1, B1, C1, n, c) => { V0.push(...A1, ...B1, ...C1); for (let i = 0; i < 3; i++) { N0.push(...n); C0.push(c, c, c); } }, len = q => { const l = Math.hypot(q[0], q[1], q[2]) || 1; return [q[0] / l, q[1] / l, q[2] / l]; };
        if (kind === 'larch') { let k = 0; for (let w = 0; w < 17; w++) { const u = w / 17, z = 0.13 + 0.83 * u, R1 = 0.205 * Math.pow(1 - u, 0.80) + 0.012, m = Math.max(5, Math.round(10 - 5 * u)); for (let j = 0; j < m; j++) { k++; const a = j / m * TAU + w * 1.9 + 0.5 * h1(k), R2 = R1 * (0.72 + 0.45 * h1(k + 50)), ca = Math.cos(a), sa = Math.sin(a), dz = -R2 * (0.30 + 0.25 * h1(k + 90)), n1 = 4; for (let i = 0; i < n1; i++) { const f0 = i / n1, f1 = (i + 1.35) / n1, wd = 0.30 * R2 * (1 - 0.55 * f0), P = (f, o, dn) => [ca * R2 * f - sa * o, sa * R2 * f + ca * o, z + dz * f * f + dn]; [1, -1].forEach(q => tri(P(f0, 0, 0.004), P(f1, q * wd, -0.35 * wd), P(f0 + 0.30, 0, 0.002), len([ca * 0.7 - sa * q * 0.4, sa * 0.7 + ca * q * 0.4, 0.75]), 0.55 + 0.45 * f0 + 0.12 * h1(k * 9 + i))); } } } }
        else { const flat = kind === 'acacia', low = kind === 'bush', zc = flat ? 0.62 : low ? 0.13 : kind === 'tall' ? 0.74 : 0.70, L1 = flat ? 6 : low ? 5 : 7, nl = low ? 60 : kind === 'broad' ? 95 : 70; for (let c = 0; c < L1; c++) { const a = c * 2.4, d = c ? (flat ? 0.21 : kind === 'tall' ? 0.09 : 0.15) * (0.8 + 0.4 * h1(c + 3)) : 0, C1 = [Math.cos(a) * d, Math.sin(a) * d, zc + (flat ? 0.02 * h1(c) : (h1(c + 8) - 0.45) * (low ? 0.10 : kind === 'tall' ? 0.52 : 0.24))], R1 = (flat ? 0.17 : 0.165) * (0.85 + 0.35 * h1(c + 13)), sq = flat ? 0.34 : 0.86; for (let i = 0; i < nl; i++) { const b2 = h1(i + c * 97) * TAU, t = 2 * h1(i + c * 97 + 500) - 1, f = Math.sqrt(1 - t * t), rr = R1 * (0.72 + 0.32 * h1(i + 900 + c)), n = [f * Math.cos(b2), f * Math.sin(b2), t], p1 = [C1[0] + n[0] * rr, C1[1] + n[1] * rr, C1[2] + n[2] * rr * sq], e = 0.030 + 0.022 * h1(i + 40), q1 = h1(i * 3 + c) * TAU, o = g => [Math.cos(g) * e, Math.sin(g) * e * 0.8, Math.sin(g * 2 + i) * e * 0.55], A1 = [0, 2.1, 4.2].map(g => { const v2 = o(q1 + g); return [p1[0] + v2[0], p1[1] + v2[1], p1[2] + v2[2]]; }); tri(A1[0], A1[1], A1[2], len([n[0], n[1], n[2] + 0.35]), clamp(0.62 + 0.38 * t + 0.16 * (h1(i + 77) - 0.5), 0.35, 1.1)); } } }
        const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(new Float32Array(V0), 3)); q.setAttribute('normal', new T.BufferAttribute(new Float32Array(N0), 3)); q.setAttribute('color', new T.BufferAttribute(new Float32Array(C0), 3)); return q; };
      const mkVeg = (nG, nT) => { const o = { gr: K.swarm(nG, cone, 'matt', { cast: false, m: { color: '#FFFFFF', roughness: 1, vertexColors: true, side: T.DoubleSide } }), nG, nT }; if (v.tree) { o.cr = K.swarm(nT, treeG(v.tree), 'matt', { m: { color: '#FFFFFF', roughness: 0.95, vertexColors: true, side: T.DoubleSide } }); const tg1 = new T.CylinderGeometry(v.tree === 'larch' ? 0.003 : 0.013, 0.020, v.tree === 'larch' ? 0.94 : 0.62, 9, 6).rotateX(Math.PI / 2).translate(0, 0, v.tree === 'larch' ? 0.47 : 0.31), tp1 = tg1.attributes.position; for (let i = 0; i < tp1.count; i++) { const z = tp1.getZ(i), f = 1 + 0.35 * Math.max(0, 1 - z / 0.08); tp1.setXYZ(i, tp1.getX(i) * f + (v.tree === 'larch' ? 0 : 0.03 * Math.sin(z * 7)), tp1.getY(i) * f, z); } tg1.computeVertexNormals(); o.tk = K.swarm(nT, tg1, 'matt', { m: { color: v.tree === 'larch' ? '#5A4636' : v.tree === 'broad' ? '#4E4335' : '#6B5540', roughness: 1 } }); } return o; };
      const wt = [], jungle = v.tree === 'broad', wild = mkVeg(1500, jungle ? 170 : 90), g0 = plot(pl.T, pl.P).g, wn = Math.min(1500, Math.round(g0 * v.gr * 3)); for (let i = 0; i < wn; i++) { let x = -9 + 18 * h1(i + 3000), y = -2.2 + 9 * Math.pow(h1(i + 4600), 1.3); const near = Math.min(Math.hypot(x + ox.d, y - BY), Math.hypot(x - ox.d, y - BY)); if (near < DR + 0.1 || y < -1.0) { y = 2.2 + 5 * h1(i + 77); } wild.gr.at(i, x, y, hz(x, y), 0.5 + 0.7 * h1(i + 9)); wild.gr.tint(i, mixH(v.dry, v.lush, clamp(g0 / 700, 0, 1) * 0.8 + 0.2 * h1(i + 5))); } wild.gr.done(jungle ? 220 : wn); if (v.tree) { const n = jungle ? 170 : Math.min(90, Math.round(g0 * v.t * 6)); for (let i = 0; i < n; i++) { const x = -10 + 20 * h1(i + 600), y = jungle ? 2.15 + 6 * Math.pow(h1(i + 700), 1.5) : 2.6 + 7 * h1(i + 700), k = (jungle ? 1.15 : 0.8) + 0.6 * h1(i + 800); wt.push([x, y, hz(x, y), k]); wild.cr.at(i, x, y, hz(x, y), k); wild.tk.at(i, x, y, hz(x, y), k); wild.cr.tint(i, mixH(v.dry, v.lush, 0.55 + 0.45 * h1(i))); } wild.cr.done(n); wild.tk.done(n); }
      // a rainforest is many kinds: tall narrow crowns, giants above the rest, and bushes and young trees along its edge
      if (jungle) { const add = (kind, n, at, cols) => { const m = K.swarm(n, treeG(kind), 'matt', { cast: false, m: { color: '#FFFFFF', roughness: 0.95, vertexColors: true, side: T.DoubleSide } }), t = kind === 'bush' ? null : K.swarm(n, new T.CylinderGeometry(0.010, 0.017, 0.62, 7).rotateX(Math.PI / 2).translate(0, 0, 0.31), 'matt', { cast: false, m: { color: kind === 'acacia' ? '#8B7F6A' : '#4E4335' } }), q = new T.Quaternion(), up = new T.Vector3(0, 0, 1); for (let i = 0; i < n; i++) { const [x, y, k, kz] = at(i); q.setFromAxisAngle(up, h1(i + 311) * TAU); m.at(i, x, y, hz(x, y), [k, k, kz], q); if (t) t.at(i, x, y, hz(x, y), [k * 0.8, k * 0.8, kz], q); m.tint(i, cols[Math.floor(h1(i + 71) * cols.length)]); } m.done(n); if (t) t.done(n); };
        add('tall', 80, i => { const k = 0.9 + 0.6 * h1(i + 5); return [-10 + 20 * h1(i + 1600), 2.2 + 5 * h1(i + 1700), k * 0.95, k * (1.15 + 0.35 * h1(i + 8))]; }, ['#4E7F33', '#6B9440', '#3B6A34', '#86994A', '#2E5B30']);
        add('acacia', 13, i => { const k = 2.0 + 0.7 * h1(i + 15); return [-9.5 + i * 1.55 + 0.8 * h1(i + 25), 3.6 + 2.4 * h1(i + 35), k * 0.95, k * 1.28]; }, ['#5A8B3C', '#7D9C4A', '#416F38']);
        add('bush', 150, i => { const edge = i < 100, k = (0.7 + 1.5 * h1(i + 45)) * (edge ? 1 : 0.75); return edge ? [-9 + 18 * h1(i + 55), 1.85 + 0.75 * h1(i + 65), k, k * (0.9 + 0.7 * h1(i + 75))] : [-6.6 + 3.0 * h1(i + 55), -2.4 + 4.6 * h1(i + 65), k, k]; }, ['#3F7A35', '#5C9440', '#77A048', '#2F6432', '#8FA552', '#8A7A3C']);
        for (let i = 0; i < 170; i++) wild.cr.tint(i, ['#2F6A2E', '#437A35', '#24552C', '#5B8638', '#386B3F'][Math.floor(h1(i + 81) * 5)]); }
      // two trees near the student whose lives can be followed: the old one falls, the young one takes its place
      const hero = v.tree ? { cr: K.swarm(3, treeG(v.tree), 'matt', { m: { color: hexS(mixH(v.dry, v.lush, 0.8)), roughness: 0.95, vertexColors: true, side: T.DoubleSide } }), tk: K.swarm(3, new T.CylinderGeometry(0.006, 0.024, 0.74, 9).rotateX(Math.PI / 2).translate(0, 0, 0.37), 'matt', { m: { color: '#5E4A38' } }) } : null, HT = tiny ? [[0, 0.75, 1.5], [0.12, 1.25, 1.6], [-0.3, 1.9, 1.3]] : [[-3.95, 0.15, 1.75], [-4.35, -0.55, 1.7], [0.02, 1.35, 1.6]];
      // the domes: triangles of steel tube and clear panels
      const ico = new T.IcosahedronGeometry(DR, 2), pos = ico.attributes.position, seen = {}, E1 = []; for (let i = 0; i < pos.count; i += 3) for (let j = 0; j < 3; j++) { const a = i + j, c = i + (j + 1) % 3, P = q => [pos.getX(q), pos.getY(q), pos.getZ(q)], u = P(a), w = P(c), key = [u, w].map(q => q.map(t => t.toFixed(2)).join()).sort().join('|'); if (seen[key] || (u[2] < -0.05 && w[2] < -0.05)) continue; seen[key] = 1; E1.push([u.slice(0, 2).concat(Math.max(0, u[2])), w.slice(0, 2).concat(Math.max(0, w[2]))]); }
      const domes = [-1, 1].map(s => { const d = K.group({ at: [s * ox.d, BY, 0] }), sw = K.swarm(E1.length, new T.CylinderGeometry(0.013, 0.013, 1, 6).rotateX(Math.PI / 2).translate(0, 0, 0.5), 'steel', { in: d }), q = new T.Quaternion(), z = new T.Vector3(0, 0, 1); E1.forEach(([a, c], i) => { const e = new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]), l = e.length(); sw.at(i, a[0], a[1], a[2], [1, 1, l], q.setFromUnitVectors(z, e.normalize()).clone()); }); sw.done(E1.length); K.mesh(new T.SphereGeometry(DR * 0.995, 40, 20, 0, TAU, 0, Math.PI / 2).rotateX(Math.PI / 2), 'glass', { in: d, order: 6, cast: false, m: { color: '#DCEFFA', opacity: 0.09 } }); K.lathe([[DR - 0.02, 0], [DR + 0.05, 0], [DR + 0.05, 0.06], [DR - 0.02, 0.06], [DR - 0.02, 0]], 'stone', { in: d, m: { color: '#B9B4A8' } });
        K.box([0.10, 0.03, 0.21], 'gloss', { in: d, at: [0.25, -DR + 0.02, 0.12], m: { color: s < 0 ? '#2F6FED' : '#D8862F' } }); return Object.assign(d, { veg: mkVeg(1100, jungle ? 70 : 34) }); });
      // rough ground: stones and low plants down to the student's feet; under each dome its own soil, and in B the water that is left over
      const st = K.swarm(260, (() => { const q = new T.IcosahedronGeometry(0.06, 2), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const a = [P.getX(i), P.getY(i), P.getZ(i)], k = 1 + 0.16 * Math.sin(a[0] * 47 + 1) + 0.13 * Math.sin(a[1] * 61 + a[2] * 38); P.setXYZ(i, a[0] * k, a[1] * k, a[2] * k); } q.computeVertexNormals(); return q; })(), 'stone', { m: { color: '#FFFFFF' } }); for (let i = 0; i < 260; i++) { const c = i % 9, x = c ? -6 + 13 * h1(c + Math.floor(i / 9) * 9 + 21) : -6 + 13 * h1(i + 21), y = -5.2 + 4.4 * h1(i + 321), z = 0.22 + 1.9 * Math.pow(h1(i + 5), 5); st.at(i, x, y, -0.012 * z, [z * (0.9 + 0.5 * h1(i + 6)), z, z * (0.5 + 0.35 * h1(i + 7))]); st.tint(i, v.snow === 1 ? '#DDE8EE' : hexS(mixH(hexS(mixH(v.g0, v.g1, h1(i + 44))), ['#9A9488', '#6E695F', '#B5AEA0'][i % 3], 0.45))); } st.done(260); const nearN = Math.min(900, Math.round(g0 * v.gr * 2.2)), nr = K.swarm(900, cone, 'matt', { cast: false, m: { color: '#FFFFFF', roughness: 1, vertexColors: true, side: T.DoubleSide } }); for (let i = 0; i < nearN; i++) { nr.at(i, -6 + 13 * h1(i + 9100), -5.4 + 4.6 * h1(i + 9900), 0, 0.5 + 0.8 * h1(i + 19)); nr.tint(i, mixH(v.dry, v.lush, clamp(g0 / 700, 0, 1) * 0.8 + 0.2 * h1(i + 15))); } nr.done(jungle ? 200 : nearN);
      if (jungle) { const lf = K.swarm(1500, new T.CircleGeometry(0.028, 5), 'matt', { cast: false, m: { color: '#FFFFFF', roughness: 1, side: T.DoubleSide } }), q = new T.Quaternion(), e = new T.Euler(); for (let i = 0; i < 1500; i++) { e.set(0.5 * (h1(i + 3) - 0.5), 0.5 * (h1(i + 4) - 0.5), h1(i + 6) * TAU); lf.at(i, -7 + 14 * h1(i + 2100), -5 + 7 * h1(i + 3900), 0.012, [1.5, 0.8, 1], q.setFromEuler(e).clone()); lf.tint(i, ['#7A5A30', '#5E4526', '#8E6D3A', '#4A3A22', '#6D6A34'][i % 5]); } lf.done(1500); }
      const soil = [-1, 1].map(q => K.cyl(DR - 0.03, 0.012, 'matt', { at: [q * ox.d, BY, 0.004], bevel: 0, cast: false, m: { color: v.g0, roughness: 1 } })), pud = []; for (let i = 0; i < 11; i++) { const r = 0.25 + 1.0 * Math.sqrt(h1(i + 41)), a = -Math.PI * (0.10 + 0.80 * h1(i + 71)); pud.push(K.cyl(1, 0.006, 'gloss', { at: [ox.d + r * Math.cos(a), BY + r * Math.sin(a) * 0.9, 0.018], bevel: 0, cast: false, m: { color: '#7FB6D8', roughness: 0.05 } })); }
      // a person beside a door, 1.7 m tall, for the size of it all
      const man = K.group({ at: [-ox.d + 0.62, -DR + BY - 0.10, 0] }); K.lathe([[0, 0], [0.016, 0], [0.018, 0.075], [0.022, 0.085], [0.026, 0.135], [0.012, 0.142], [0, 0.142]], 'matt', { in: man, m: { color: '#C8472F' } }); K.sphere(0.013, 'skin', { in: man, at: [0, 0, 0.156] });
      // dome B's rain: a ring of pipe under the roof, a feed pipe, and the two gauges that set the climate
      const cx = ox.d, ring = []; for (let i = 0; i < 40; i++) ring.push([cx + 0.72 * Math.cos(i / 40 * TAU), BY + 0.72 * Math.sin(i / 40 * TAU), 1.16]); K.tube(ring, 0.022, 'plastic', { closed: true, steps: 120, m: { color: '#2F6FED' } }); const drops = K.swarm(700, 0.016, 'glow', { seg: 6, cast: false, m: { color: '#F2FAFF' } });
      const rg = K.group({ at: [ox.r[0], ox.r[1], 0] }), tg = K.group({ at: [ox.t[0], ox.t[1], 0] }); [rg, tg].forEach(q => { K.cyl(0.21, 0.07, 'castIron', { in: q }); K.cyl(0.16, 0.05, 'steel', { in: q, at: [0, 0, 0.07] }); K.lathe([[0.085, 0], [0.10, 0], [0.10, RG.h + 0.08], [0.085, RG.h + 0.08], [0.085, 0]], 'glass', { in: q, at: [0, 0, RG.z0], order: 5 }); }); K.lathe([[0.10, 0], [0.19, 0.16], [0.18, 0.16], [0.09, 0]], 'steel', { in: rg, at: [0, 0, RG.z0 + RG.h + 0.08], m: { side: T.DoubleSide } });
      const wat = K.cyl(0.083, 1, 'liquid', { in: rg, at: [0, 0, RG.z0], bevel: 0, order: 3, m: { color: '#2E8FD8', opacity: 0.85 } }), red = K.cyl(0.050, 1, 'gloss', { in: tg, at: [0, 0, TG.z0], bevel: 0, m: { color: '#E0402F' } }); K.sphere(0.11, 'gloss', { in: tg, at: [0, 0, TG.z0], m: { color: '#E0402F' } });
      const sR = K.screen(0.42, RG.h, { in: rg, at: [0.30, 0.02, RG.z0 + RG.h / 2], rot: [Math.PI / 2, 0, 0], px: 200, lit: false }), sT = K.screen(0.42, RG.h, { in: tg, at: [0.30, 0.02, TG.z0 + TG.h / 2], rot: [Math.PI / 2, 0, 0], px: 200, lit: false }); const tick = (sc2, L1, f) => sc2.paint('t', (x, w, h) => { x.fillStyle = '#F6F4EC'; x.fillRect(0, 0, w, h); L1.forEach(([a, s, big]) => { const y = h - f(a) * h; x.fillStyle = '#222B36'; x.fillRect(0, y - 3, tiny ? 30 : big ? 60 : 34, tiny ? 9 : 6); if (s) text(x, s, tiny ? 40 : 70, clamp(y, tiny ? 52 : 30, h - (tiny ? 52 : 30)), '700 ' + (tiny ? 84 : 52) + 'px ' + SANS, '#222B36'); }); }); tick(sR, tiny ? [[-80, '×0.2', 1], [0, '×1', 1], [50, '', 0], [100, '×2', 1]] : [[-80, '×0.2', 1], [-50, '×0.5', 1], [0, '×1', 1], [50, '×1.5', 1], [100, '×2', 1], [150, '×2.5', 1]], a => (a + 80) / 230); tick(sT, tiny ? [[-10, '−10', 1], [-5, '', 0], [0, '0', 1], [5, '', 0], [10, '+10', 1]] : [[-10, '−10', 1], [-5, '−5', 1], [0, '0', 1], [5, '+5', 1], [10, '+10', 1]], a => (a + 10) / 20);
      // the balance: a pan for each dome, and the year counter; later the barrel with its two planks
      const ty = tiny ? -3.75 : -3.30, mA = A.bigMeter(K, 'A, left alone: grams', { at: [tiny ? -1.42 : -ox.d, ty, 0], w: tiny ? 1.35 : 1.55, h: 0.44, cap: 0.42 }), mB = A.bigMeter(K, 'B, your climate: grams', { at: [tiny ? 1.32 : ox.d, ty, 0], w: tiny ? 1.35 : 1.55, h: 0.44, cap: 0.42 }), my = A.bigMeter(K, 'YEARS', { at: [tiny ? -0.05 : 0, ty, 0], w: tiny ? 0.9 : 0.95, h: 0.44, cap: 0.42 });
      const bar = K.group({ at: [tiny ? -0.05 : 0, tiny ? -3.0 : -3.00, 0] }), N1 = 16, pk = []; bar.scale.setScalar(1.35); for (let i = 0; i < N1; i++) { const a = i / N1 * TAU, u = K.group({ in: bar, at: [Math.cos(a) * 0.30, Math.sin(a) * 0.30, 0], rot: [0, 0, a + Math.PI / 2] }), two = i === TOPS.warmth ? 'warmth' : i === TOPS.water ? 'water' : null, m = K.box([0.114, two ? 0.034 : 0.022, 1], two ? 'matt' : 'wood', { in: u, at: [0, 0, 0.5], m: { color: two === 'warmth' ? '#F0793A' : two === 'water' ? '#3F9BEA' : '#B08050' } }); if (i === 12) { m.material = K.mat('glass', { color: '#DDF0FA', opacity: 0.16 }); m.castShadow = false; } pk.push({ m, two }); } const spill = K.swarm(60, 0.016, 'gloss', { in: bar, seg: 8, cast: false, m: { color: '#5FBF4A', emissive: '#3C8A2C', emissiveIntensity: 0.4 } }), bales = [-1, 1].map(q => { const u = K.group({ at: [q < 0 ? (tiny ? -2.35 : -ox.d - 1.02) : (tiny ? 2.30 : ox.d + 1.02), ty + 0.05, 0.14] }); K.cyl(0.13, 0.42, 'matt', { in: u, at: [-0.21, 0, 0], dir: [1, 0, 0], m: { color: hexS(mixH(v.dry, v.lush, 0.45)), roughness: 1 } }); for (let i = 0; i < 26; i++) { const a = h1(i) * TAU; K.rod([-0.24, 0.12 * Math.cos(a), 0.12 * Math.sin(a)], [0.24 + 0.05 * h1(i + 3), 0.13 * Math.cos(a + 0.1), 0.13 * Math.sin(a + 0.1)], 0.006, 'matt', { in: u, seg: 5, m: { color: hexS(mixH(v.dry, v.lush, h1(i + 9))) } }); } [-0.10, 0.10].forEach(x => K.cyl(0.135, 0.02, 'matt', { in: u, at: [x, 0, 0], dir: [1, 0, 0], m: { color: '#E9E2CC' } })); return u; }); [0.12, 0.42].forEach(z => K.lathe([[0.312, 0], [0.322, 0], [0.322, 0.035], [0.312, 0.035], [0.312, 0]], 'steel', { in: bar, at: [0, 0, z] })); const bw = K.cyl(0.288, 1, 'liquid', { in: bar, bevel: 0, order: 4, m: { color: '#5FBF4A', opacity: 0.85 } }); K.keep(K.group({ in: bar, at: [0, 0, 0.4] }), 0.7, 0.7, 0.8);
      const fill = (d, gv, on) => { const ref = Math.max(g0, 1), vv = d.veg, n = Math.min(vv.nG, Math.round(gv * v.gr)), k = clamp(0.55 + 0.45 * Math.sqrt(gv / Math.max(60, g0)), 0.4, 1.7), lu = clamp(gv / 700, 0, 1); for (let i = 0; i < n; i++) { const r = (DR - 0.10) * Math.sqrt(h1(i + 1200)), a = h1(i + 1900) * TAU; vv.gr.at(i, d.position.x + r * Math.cos(a), d.position.y + r * Math.sin(a), 0.01, (0.55 + 0.7 * h1(i + 9)) * k); vv.gr.tint(i, mixH(v.dry, v.lush, clamp(lu * 0.95 + 0.15 * h1(i + 5), 0, 1))); } vv.gr.done(n); if (v.tree) { const m = Math.min(vv.nT, Math.round(gv * v.t)); for (let i = 0; i < m; i++) { const r = (DR - 0.42) * Math.sqrt((i + 0.5) / vv.nT * 0.9 + 0.08), a = i * 2.399, q = (0.72 + 0.28 * h1(i + 33)) * clamp(0.75 + 0.25 * gv / ref, 0.6, 1.15); vv.cr.at(i, d.position.x + r * Math.cos(a), d.position.y + r * Math.sin(a), 0, q); vv.tk.at(i, d.position.x + r * Math.cos(a), d.position.y + r * Math.sin(a), 0, q); vv.cr.tint(i, mixH(v.dry, v.lush, 0.6 + 0.4 * h1(i))); } vv.cr.done(m); vv.tk.done(m); d.trees = m; d.q0 = (i => (0.72 + 0.28 * h1(i + 33)) * clamp(0.75 + 0.25 * gv / ref, 0.6, 1.15)); } }; let last = '', lastY = '';
      // the years show: some trees grow up from seedlings, and a few old ones lean, fall and rot away
      const axis = new T.Vector3(), qf = new T.Quaternion(), age = (vv, i, x, y, z, k, seed, yr) => { const kind = seed % 4, y0 = 6 + 34 * h1(seed + 70), u = clamp((yr - y0) / 1.6, 0, 1), rot = clamp((yr - y0 - 9) / 14, 0, 1); let q = k; if (kind === 0) q = k * (0.12 + 0.88 * Math.pow(clamp(yr / 50, 0, 1), 0.8)); if (kind === 1 && u > 0) { const a = h1(seed + 5) * TAU; axis.set(Math.cos(a), Math.sin(a), 0); qf.setFromAxisAngle(axis, u * u * 1.50); vv.cr.at(i, x, y, z + 0.02 * u, Math.max(1e-4, k * (1 - rot)), qf); vv.tk.at(i, x, y, z + 0.02 * u, k * (1 - 0.4 * rot), qf); return; } vv.cr.at(i, x, y, z, q); vv.tk.at(i, x, y, z, q); },
        heroes = yr => { if (!hero) return; const u = clamp((yr - 16) / 1.8, 0, 1), rot = clamp((yr - 24) / 22, 0, 1), lean = yr < 16 ? 0.06 * clamp((yr - 8) / 8, 0, 1) : 0.06 + u * u * 1.47; axis.set(0.92, tiny ? 0.6 : -0.30, 0).normalize(); qf.setFromAxisAngle(axis, lean); const o = HT[0]; hero.cr.at(0, o[0], o[1], 0.03 * u, Math.max(1e-4, o[2] * (1 - rot)), qf); hero.tk.at(0, o[0], o[1], 0.03 * u, o[2] * (1 - 0.15 * rot), qf); [1, 2].forEach(i => { const q = HT[i], f = clamp((yr - (i === 1 ? 12 : 0)) / 36, 0, 1), k = q[2] * (0.06 + 0.94 * Math.pow(f, 0.85)); hero.cr.at(i, q[0], q[1], 0, k); hero.tk.at(i, q[0], q[1], 0, k); }); hero.cr.done(3); hero.tk.done(3); },
        years = (yr, vv) => { heroes(yr); if (jungle) return domeAge(yr); if (!v.tree) return; const wn2 = Math.min(wt.length, 60); for (let i = 0; i < wn2; i++) { const w = wt[i]; age(wild, i, w[0], w[1], w[2], w[3], i, yr); } wild.cr.done(wt.length); wild.tk.done(wt.length); domeAge(yr); void vv; }, domeAge = yr => domes.forEach(d => { const m = d.trees || 0; for (let i = 0; i < m; i++) { const r = (DR - 0.42) * Math.sqrt((i + 0.5) / d.veg.nT * 0.9 + 0.08), a = i * 2.399; age(d.veg, i, d.position.x + r * Math.cos(a), d.position.y + r * Math.sin(a), 0, d.q0(i), i + 2, yr); } d.veg.cr.done(m); d.veg.tk.done(m); });
      return s => { const B = s.bi, q = s.p, D = twinPlots(q), kA = Math.round(B.A / 2), kB = Math.round(B.B / 2); if (last !== kA + '|' + kB) { last = kA + '|' + kB; fill(domes[0], B.A); fill(domes[1], B.B); lastY = ''; } { const ky = Math.round(B.y * 5); if (ky !== lastY) { lastY = ky; years(B.y); } }
        const z1 = wetZ(q.wet) - RG.z0, z2 = warmZ(q.warm) - TG.z0; wat.scale.z = Math.max(0.01, z1); red.scale.z = Math.max(0.01, z2);
        { const left = clamp((D.B.water - D.B.warmth) / Math.max(60, D.B.warmth), 0, 1.5) * clamp(B.y / 12, 0, 1), wet = clamp(climateOf(q).P / 900, 0, 0.55); soil[1].material.color.set(hexS(mixH(v.g0, '#2E2416', wet))); soil[0].material.color.set(hexS(mixH(v.g0, '#2E2416', clamp(PLACEK[q.place].P / 900, 0, 0.55)))); pud.forEach((u, i) => { const r = left * (0.13 + 0.15 * h1(i + 8)); u.visible = r > 0.01; u.scale.set(r * 1.5, r, 1); }); }
        const P = climateOf(q).P, n = Math.min(700, Math.round(P > 0 ? 60 + Math.sqrt(P) * 13 : 0)); for (let i = 0; i < n; i++) { const u = (h1(i) + s.ta * 1.1) % 1, r = 1.0 * Math.sqrt(h1(i + 60)), a = h1(i + 90) * TAU; drops.at(i, cx + r * Math.cos(a), BY + r * Math.sin(a), 1.14 * (1 - u), [0.55, 0.55, 4.2]); } drops.done(s.ta && !s.done && P > 0 ? n : 0);
        mA.show(s.done ? D.A.g.toFixed(0) : '…', '', '#8FD0FF'); mB.show(s.done ? D.B.g.toFixed(0) : '…', '', '#FFC27A'); my.show(B.y.toFixed(0), '', '#9BE58A');
        bar.visible = !!s.done; my.visible = !s.done; if (s.done) { const mx = Math.max(D.B.warmth, D.B.water, 1), H = 0.78, hw = Math.max(0.05, D.B.warmth / mx * H), hr = Math.max(0.05, D.B.water / mx * H), lv = Math.max(0.03, Math.min(hw, hr) - 0.012); pk.forEach(o => { const hh = o.two === 'warmth' ? hw : o.two === 'water' ? hr : H + 0.03; o.m.scale.z = hh; o.m.position.z = hh / 2; }); bw.scale.z = lv; const w0 = hw <= hr ? TOPS.warmth : TOPS.water, aa = w0 / 16 * TAU; for (let i = 0; i < 60; i++) { const u = (h1(i) + s.ta * 0.8) % 1, o = (h1(i + 9) - 0.5) * 0.09; spill.at(i, Math.cos(aa) * (0.31 + 0.09 * u) - Math.sin(aa) * o, Math.sin(aa) * (0.31 + 0.09 * u) + Math.cos(aa) * o, Math.max(0.01, lv * (1 - u * u)), 1); } spill.done(60); } bales.forEach((u, i) => { const gv = i ? D.B.g : D.A.g; u.visible = !!s.done && !tiny; u.scale.setScalar(clamp(Math.cbrt(gv / 260), 0.18, 1.9)); }); };
    }, { focus: [0.8, 0, 0.6], radius: 5.5, frame: tiny ? [[-2.72, -3.6, 0.1], [2.80, 0.6, 2.2]] : [[-3.15, -3.1, 0.05], [4.80, 0.4, 1.95]], view: { theta: -1.5708, phi: 0.125 } });
    { const F = tiny ? [[-2.72, -3.6, 0.1], [2.80, 0.6, 2.2]] : [[-3.15, -3.1, 0.05], [4.80, 0.4, 1.95]]; fly(S, sc, F, F, S.done ? (S.after || 0) / 2.5 : 0, 0.17, 0.30); }
    G.draw(g, S, sc, { bg: '#BFD6E6' }); flown(S); if (!S.ta || S.done) { G.handle(g, S, [ox.r[0], ox.r[1] - 0.1, wetZ(p.wet)], 'wet', { r: tiny ? 10 : 13 }); G.handle(g, S, [ox.t[0], ox.t[1] - 0.1, warmZ(p.warm)], 'warm', { r: tiny ? 10 : 13 }); }
    { const a = G.at(S, [ox.r[0], ox.r[1], RG.z0 + RG.h + 0.30]), b2 = G.at(S, [ox.t[0] + 0.12, ox.t[1], TG.z0 + TG.h + 0.12]); chip(g, a.x - (tiny ? 0 : 16), a.y - 9, 'rain', '#8FD0FF'); chip(g, b2.x + (tiny ? 0 : 12), b2.y - 9, 'warmth, °C', '#FFB09A'); }
    const L1 = []; if (S.done) { const bx = tiny ? -0.05 : 0, by = tiny ? -3.0 : -3.00; if (tiny) { const f = G.at(S, [bx, by - 0.42, 0]); chip(g, f.x - 56, f.y + 15, 'warmth ' + V.warmth.toFixed(0) + ' g', '#FFC2A0', 12); chip(g, f.x + 52, f.y + 15, 'water ' + V.water.toFixed(0) + ' g', '#A9D4FF', 12); } else L1.push({ at: [bx - 0.15, by - 0.40, 0.14], text: 'warmth ' + V.warmth.toFixed(0) + ' g', side: 'l', colour: '#FFC2A0' }, { at: [bx + 0.16, by - 0.40, 0.14], text: 'water ' + V.water.toFixed(0) + ' g', side: 'r', colour: '#A9D4FF' }); } else if (!tiny) L1.push({ at: [-ox.d + 0.62, -DR + BY - 0.10, 0.17], text: 'a person', side: 'r' });
    G.labels(g, S, L1);
    const nm = pl.name.split(',')[0], ch = (p.wet ? '×' + (1 + p.wet / 100).toFixed(1) + ' the rain' : 'the same rain') + ', ' + (p.warm ? (p.warm > 0 ? '+' : '−') + Math.abs(p.warm) + ' °C' : 'the same warmth');
    K0.header(g, V ? 'One year’s growth on a square metre: A ' + V.gA.toFixed(0) + ' g, B ' + V.gB.toFixed(0) + ' g' : !S.ta ? 'Two domes in ' + nm + '. Set the climate of dome B with the two gold rings' : 'Year ' + b.y.toFixed(0) + ' of 50. Dome B gets ' + ch, V ? 'the barrel can be filled only as high as its shorter plank · here plants are short of ' + (V.short === 'both' ? 'warmth and water alike' : V.short) : pl.name + ' · each dome is 30 m wide · the end weights are worked out, the pace in between is drawn');
  }
  const hexS = v => '#' + (v + 0x1000000).toString(16).slice(1);
  const mixH = (a, b, u) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = k => Math.round(((A >> k) & 255) + (((B >> k) & 255) - ((A >> k) & 255)) * clamp(u, 0, 1)); return (f(16) << 16) | (f(8) << 8) | f(0); };

  /* ---------------- hydro: two waters lifted off the globe, two balls on a map at true size. 1 unit = 1,000 km ---------------- */
  const HMAP = { w: 5.2, h: 3.64, x: 0.90, y: 0.05 }, kmU = p => { const d = Math.max(LIFTK[p.liftA].d, LIFTK[p.liftB].d); return d > 600 ? 1000 : d > 100 ? 300 : d > 40 ? 70 : 38; }, CITY = [['Chicago', 41.9, -87.6], ['Denver', 39.7, -105], ['Dallas', 32.8, -96.8], ['Kansas City', 39.1, -94.6], ['Memphis', 35.1, -90], ['Minneapolis', 45, -93.3], ['New York', 40.7, -74], ['Los Angeles', 34.1, -118.2], ['Seattle', 47.6, -122.3], ['Miami', 25.8, -80.2], ['St. Louis', 38.6, -90.2, 1], ['Omaha', 41.3, -95.9, 1], ['Oklahoma City', 35.5, -97.5, 1], ['Wichita', 37.7, -97.3, 1]], HGL = { c: [-2.55, 1.45, 1.30], r: 0.92 };
  const HPOS = { A: [0.10, 0.10], B: [1.95, -0.45] }, HCOL = { sea: '#1F6FB8', ice: '#EAF5FC', ground: '#3F8FC4', lakes: '#46B4E6', soil: '#5C8FA8', air: '#C9E6F7', rivers: '#5CC6EE' };
  const hpos = (k, tiny) => tiny ? [HPOS[k][0] - (k === 'A' ? 0.95 : 1.05), HPOS[k][1]] : HPOS[k];
  function paintDry(kinds) { return (x, w, h) => {                // the same map with the sea lifted off it, or the ice, or both
    const E = window.EARTH; if (!E || !E.ready()) { x.fillStyle = '#8A6A48'; x.fillRect(0, 0, w, h); return; } const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const y = c.getContext('2d'), d = y.createImageData(W, H);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) { const la = 90 - (j + 0.5) / H * 180, lo = (i + 0.5) / W * 360 - 180, q = E.colourAt(la, lo), land = E.landAt(la, lo), lum = (q[0] + q[1] + q[2]) / 3, white = land && lum > 165 && (la < -60 || (la > 58 && lo > -75 && lo < -10)); let r = q[0] * 1.22 + 8, g = q[1] * 1.22 + 8, b = q[2] * 1.18;
      if (!land) { if (kinds.sea) { const f = clamp((lum - 12) / 80, 0, 1); r = 74 + 118 * f; g = 58 + 98 * f; b = 48 + 70 * f; } else { r = q[0] * 1.22; g = q[1] * 1.22 + 4; b = q[2] * 1.18 + 18; } } else if (white && kinds.ice) { const f = 0.85 + 0.3 * h1(i * 0.37 + j * 1.7); r = 128 * f; g = 112 * f; b = 96 * f; }
      d.data[k] = Math.min(255, r); d.data[k + 1] = Math.min(255, g); d.data[k + 2] = Math.min(255, b); d.data[k + 3] = 255; } y.putImageData(d, 0, 0); x.drawImage(c, 0, 0, w, h);
  }; }
  /* the middle of North America, drawn over the photograph: rivers, state lines (simplified) and shaded hills */
  const RIV = [[[45, -93.2], [43.5, -91.2], [41.5, -90.6], [40.4, -91.4], [38.8, -90.1], [37, -89.2], [35.1, -90.1], [33, -91.1], [31, -91.6]], [[46.8, -100.8], [44.4, -100.4], [42.8, -97.6], [41.3, -95.9], [39.1, -94.6], [38.6, -92.2], [38.8, -90.1]], [[41, -106], [41.1, -102.3], [40.7, -99.1], [41.1, -95.9]], [[38.4, -105.2], [38.1, -102.6], [37.7, -97.3], [35.4, -94.4], [34, -91.2]], [[35, -102.5], [34.1, -98.5], [33.8, -96], [33.1, -93.7]], [[40, -80.4], [38.4, -82.6], [38.9, -84.6], [37.9, -87.6], [37, -89.2]]];
  const LIN = [[[41, -109], [41, -102.05], [40, -102.05], [40, -95.3]], [[37, -109], [37, -94.6]], [[41, -104.05], [43, -104.05], [43, -98.5], [42.5, -96.5], [43.5, -96.5], [43.5, -91.2]], [[45, -104.05], [45.94, -104.05], [45.94, -96.6]], [[40, -102.05], [37, -102.05]], [[37, -103], [36.5, -103], [36.5, -100], [34.6, -100]], [[40.6, -95.8], [40.6, -91.5]], [[36.5, -94.6], [36.5, -90.2]], [[39.1, -94.6], [36.5, -94.6], [33.6, -94.45], [33, -94.05]], [[36.5, -103], [32, -103.05]], [[33, -94.05], [33, -91.2]], [[45.94, -96.6], [43.5, -96.5]], [[42.5, -90.6], [42.5, -87.8]], [[41, -109], [37, -109]], [[41, -104.05], [41, -102.05]], [[45, -111], [45, -104.05], [43, -104.05]]];
  /* close in, 1 unit = 70 or 38 km: farmland round Kansas City, drawn, with the city, its roads and the Missouri */
  /* shaded hills, lit from the upper left, and dark woods: laid over a map. rough and wood say how much, from 0 (west) to 1 (east) */
  let GRAIN = null;
  function relief(x, w, h, rough, wood) {
    if (!GRAIN) { GRAIN = new Float32Array(65536); let a = 20011; for (let i = 0; i < 65536; i++) { a = (a * 16807) % 2147483647; GRAIN[i] = a / 2147483647; } }
    // smooth noise on a table, one flat slice for each whole z: many times faster than the hashed one, which this map asks for millions of times
    const T0 = GRAIN, n3 = (px, py, pz) => { const X = Math.floor(px), Y = Math.floor(py); let a = px - X, b = py - Y; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const k = Math.imul(Y, 7919) + Math.imul(pz, 104729) + X, q = T0[k & 65535], r2 = T0[(k + 1) & 65535], u = T0[(k + 7919) & 65535], v = T0[(k + 7920) & 65535], m = q + (r2 - q) * a; return m + (u + (v - u) * a - m) * b; };
    const W = 1000, H = Math.round(W * h / w), z = new Float32Array(W * H), rgh = new Float32Array(W * H), c = document.createElement('canvas'); c.width = W; c.height = H; const y = c.getContext('2d'), d = y.createImageData(W, H);
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { const q = 1 - Math.abs(2 * n3(i / 60, j / 60, 1) - 1); const e = rough(i / W + 0.022 * (n3(i / 50, j / 50, 21) - 0.5)), wx = 14 * n3(i / 40, j / 40, 31), q0 = 1 - Math.abs(2 * n3((i + wx) / 34, j / 95, 13) - 1), q2 = 1 - Math.abs(2 * n3((i + wx) / 17, j / 36, 11) - 1), q3 = 1 - Math.abs(2 * n3(i / 8, j / 13, 12) - 1); rgh[k] = e; z[k] = (e > 0.5 ? 2.3 * q0 * q0 * q0 + 1.3 * q2 * q2 * q0 + 0.55 * q3 * q3 * q2 : 0.7 * q) + 0.55 * n3(i / 22, j / 22, 2) + 0.30 * n3(i / 9, j / 9, 3) + 0.12 * n3(i / 4, j / 4, 4); }
    for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k++) { const gx = z[k] - z[k - (i ? 1 : 0)], gy = z[k] - z[k - (j ? W : 0)], rg = rgh[k], sh = clamp((gx + gy) * 5.5 * rg, -0.62, 0.55), f = wood(i / W), t = n3(i / 34 + 40, j / 34, 7) * 0.65 + n3(i / 7, j / 7, 8) * 0.35, th = 0.58 - 0.12 * f, tr = f > 0 && t > th; const o = 4 * k; if (tr) { d.data[o] = 24; d.data[o + 1] = 44; d.data[o + 2] = 20; d.data[o + 3] = clamp((t - th) / 0.10, 0, 1) * (110 + 110 * n3(i / 2, j / 2, 9)); } else { const v = sh > 0 ? 255 : 0; d.data[o] = v ? 255 : 26; d.data[o + 1] = v ? 246 : 20; d.data[o + 2] = v ? 220 : 12; d.data[o + 3] = Math.abs(sh) * 255; if (rg > 0.7 && z[k] > 2.75 + 0.9 * n3(i / 13, j / 19, 41)) { const f2 = clamp((z[k] - 2.75 - 0.9 * n3(i / 13, j / 19, 41)) / 0.30, 0, 1), g2 = sh < 0 ? 172 : 244; d.data[o] = g2; d.data[o + 1] = g2 + 4; d.data[o + 2] = g2 + 10; d.data[o + 3] = 255 * f2 + (1 - f2) * d.data[o + 3]; } } }
    y.putImageData(d, 0, 0); x.save(); x.imageSmoothingQuality = 'high'; x.drawImage(c, 0, 0, w, h); x.restore();
  }
  function paintTown(x, w, h, U) {
    const u = w / HMAP.w, km = u / U, cx = w * 0.60, cy = h * 0.42, A3 = window.A3_6A; x.fillStyle = '#7C8F57'; x.fillRect(0, 0, w, h);
    // fields of every size: the land is split again and again, never quite in the middle
    const F = ['#8B9A5E', '#9FA468', '#70864E', '#B3A877', '#87955F', '#76894F', '#A5976A', '#97A163', '#6A7E49'], split = (X, Y, W, H, k, n) => { const v = h1(k * 7.31 + n), big = Math.max(W, H); if (n < 19 && big > (1.0 + 2.4 * v) * km) { const f = 0.34 + 0.32 * h1(k * 3.17 + n * 5); if (W > H) { split(X, Y, W * f, H, k * 2, n + 1); split(X + W * f, Y, W * (1 - f), H, k * 2 + 1, n + 1); } else { split(X, Y, W, H * f, k * 2, n + 1); split(X, Y + H * f, W, H * (1 - f), k * 2 + 1, n + 1); } return; } const c = F[Math.floor(h1(k * 1.7 + 4) * F.length)]; x.fillStyle = c; x.fillRect(X, Y, W + 1, H + 1); const st = Math.max(3, 0.16 * km), up = h1(k + 0.5) > 0.5; x.fillStyle = h1(k + 9.5) > 0.5 ? 'rgba(40,46,16,.10)' : 'rgba(255,246,205,.11)'; if (up) for (let a = X; a < X + W; a += st * 2) x.fillRect(a, Y, st, H); else for (let a = Y; a < Y + H; a += st * 2) x.fillRect(X, a, W, st); x.strokeStyle = 'rgba(52,64,30,.22)'; x.lineWidth = Math.max(1, 0.05 * km); x.strokeRect(X, Y, W, H); };
    split(-4, -4, w + 8, h + 8, 1, 0); relief(x, w, h, () => 0.30, () => 0.55);
    const riv = t => [t * w, cy - 6 * km + 9 * km * Math.sin(t * 9 + 1) + 4.5 * km * Math.sin(t * 27) + 2.2 * km * Math.sin(t * 61)];
    // woods: along the river, and in patches with ragged edges
    const wood = (X, Y, R, sd) => { for (let i = 0; i < 60 + 26 * R / km; i++) { const a = h1(i + sd) * TAU, q = R * Math.sqrt(h1(i + sd + 200)) * (0.7 + 0.45 * Math.sin(a * 3 + sd)); x.fillStyle = ['#3E5A2F', '#4A6837', '#35502A', '#587544'][i % 4]; x.beginPath(); x.arc(X + Math.cos(a) * q * 1.3, Y + Math.sin(a) * q, (0.16 + 0.20 * h1(i + sd + 400)) * km + 1.5, 0, TAU); x.fill(); } };
    for (let i = 0; i < 95; i++) wood(h1(i + 60) * w, h1(i + 160) * h, (1.5 + 6.5 * Math.pow(h1(i + 260), 3)) * km, i * 31); for (let i = 0; i < 70; i++) { const P = riv(i / 70), o = (h1(i + 5) - 0.5) * 3.4 * km; wood(P[0], P[1] + o, 1.1 * km, i * 17 + 7); }
    x.lineJoin = x.lineCap = 'round'; [['#C2B78E', 3.4], ['#3F7286', 2.6], ['#5F97AE', 1.5]].forEach(([c, q]) => { x.strokeStyle = c; x.lineWidth = Math.max(3, q * km * 0.9); x.beginPath(); for (let i = 0; i <= 160; i++) { const P = riv(i / 160); i ? x.lineTo(P[0], P[1]) : x.moveTo(P[0], P[1]); } x.stroke(); });
    // the city: small blocks, thinning outward, then the big roads
    for (let i = 0; i < 15000; i++) { const a = h1(i) * TAU, r = 19 * km * Math.pow(h1(i + 8000), 1.05) * (1 + 0.25 * Math.sin(a * 3)), q = (0.22 + 0.5 * h1(i + 3)) * km, X = Math.round((cx + Math.cos(a) * r) / (0.8 * km)) * 0.8 * km, Y = Math.round((cy + Math.sin(a) * r) / (0.8 * km)) * 0.8 * km; x.fillStyle = ['#A9A499', '#CBC7BD', '#8B867E', '#9C968C', '#B7A797'][i % 5]; x.fillRect(X, Y, q, q * 0.8); }
    [['rgba(60,52,36,.6)', 1.25], ['#EFE3BC', 0.75]].forEach(([c, q]) => { x.strokeStyle = c; x.lineWidth = Math.max(3, q * km); [[[0, cy + 14 * km], [cx - 30 * km, cy + 9 * km], [cx, cy], [cx + 30 * km, cy - 3 * km], [w, cy - 9 * km]], [[cx - 20 * km, 0], [cx - 5 * km, cy - 16 * km], [cx, cy], [cx + 4 * km, cy + 18 * km], [cx + 12 * km, h]], [[0, cy - 22 * km], [cx - 6 * km, cy - 4 * km], [cx, cy]]].forEach(L => { x.beginPath(); x.moveTo(L[0][0], L[0][1]); for (let i = 1; i < L.length - 1; i++) { const m = [(L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2]; x.quadraticCurveTo(L[i][0], L[i][1], m[0], m[1]); } const z = L[L.length - 1]; x.lineTo(z[0], z[1]); x.stroke(); }); });
    void A3;
  }
  const ringMax = p => Math.min(1500, Math.floor(1.72 * kmU(p) / 10) * 10), ringOpen = p => kmU(p) === 300 ? BASE.ring : Math.round(ringMax(p) * (kmU(p) < 100 ? 0.66 : 0.33) / 10) * 10;   // the widest ring that stays on the map, and the width it opens with
  /* true only if the student never moved the ring for these two waters */
  const ringLeft = S => !S.ringSet && (S.guess == null ? S.p.ring : S.guess) === ringOpen(S.p);
  const paintMap = U => (x, w, h) => {
    if (U < 100) return paintTown(x, w, h, U); const E = window.EARTH, dla = HMAP.h * U / 222, dlo = HMAP.w * U / (222 * Math.cos(0.672)), la = [38.5 - dla, 38.5 + dla], lo = [-97.5 - dlo, -97.5 + dlo]; if (!E || !E.ready()) { x.fillStyle = '#6E8B5E'; x.fillRect(0, 0, w, h); } else { const W = 460, H = 322, c = document.createElement('canvas'); c.width = W; c.height = H; const y = c.getContext('2d'), d = y.createImageData(W, H); for (let j = 0, k = 0; j < H; j++) for (let i = 0; i < W; i++, k += 4) { const a = la[1] - (j + 0.5) / H * (la[1] - la[0]), b = lo[0] + (i + 0.5) / W * (lo[1] - lo[0]), q = E.colourAt(a, b), n = E.landAt(a, b); d.data[k] = Math.min(255, q[0] * 1.3 + (n ? 14 : 0)); d.data[k + 1] = Math.min(255, q[1] * 1.3 + (n ? 14 : 8)); d.data[k + 2] = Math.min(255, q[2] * 1.25 + (n ? 6 : 30)); d.data[k + 3] = 255; } y.putImageData(d, 0, 0); x.imageSmoothingQuality = 'high'; x.save(); if (U < 1000) x.filter = 'blur(9px)'; x.drawImage(c, -12, -12, w + 24, h + 24); x.restore(); }
    const u = w / HMAP.w; if (U < 1000 && E && E.ready()) relief(x, w, h, i => clamp((0.078 - i) / 0.022, 0.08, 1), i => clamp((i - 0.42) / 0.3, 0, 1)); const PX = (a, b) => [(b - lo[0]) / (lo[1] - lo[0]) * w, (la[1] - a) / (la[1] - la[0]) * h]; 
    x.lineJoin = 'round'; RIV.forEach(L1 => { x.strokeStyle = '#5FB4DE'; x.lineWidth = U < 1000 ? 7 : 4; x.beginPath(); L1.forEach((q, i) => { const P = PX(q[0], q[1]); if (!i) { x.moveTo(P[0], P[1]); return; } const o = PX(L1[i - 1][0], L1[i - 1][1]), n = 7; for (let k = 1; k <= n; k++) { const e = k / n, a = 10 * Math.sin(e * Math.PI) * Math.sin(k * 2.4 + i * 3); x.lineTo(o[0] + (P[0] - o[0]) * e + a, o[1] + (P[1] - o[1]) * e + a * 0.8); } }); x.stroke(); }); x.setLineDash([16, 9]); LIN.forEach(L1 => { x.strokeStyle = 'rgba(255,255,255,.72)'; x.lineWidth = 3.5; x.beginPath(); L1.forEach((q, i) => { const P = PX(q[0], q[1]); i ? x.lineTo(P[0], P[1]) : x.moveTo(P[0], P[1]); }); x.stroke(); }); x.setLineDash([]);
    CITY.forEach(([n, a, b, near]) => { if (near && U >= 1000) return; const X = (b - lo[0]) / (lo[1] - lo[0]) * w, Y = (la[1] - a) / (la[1] - la[0]) * h; if (X < 60 || X > w - 60 || Y < 60 || Y > h - 60) return; x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(X, Y, 7, 0, TAU); x.fill(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 2; x.stroke(); x.save(); x.shadowColor = '#000'; x.shadowBlur = 8; const lf = X > w * 0.86; text(x, n, X + (lf ? -14 : 14), Y, '700 ' + u * 0.135 + 'px ' + SANS, '#FFFFFF', lf ? 'right' : 'left'); x.restore(); });
  };
  function paintScale(U, tiny) { return (x, w, h) => { const u = w / HMAP.w, in0 = u * (tiny ? 0.92 : 0.34), L1 = U < 50 ? 50 : U < 100 ? 100 : U < 1000 ? 300 : 1000, l = L1 / U * u; x.fillStyle = '#F6F1E2'; x.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { x.fillStyle = i % 2 ? '#FFFFFF' : '#1D2733'; x.fillRect(in0 + i * l / 5, h * 0.56, l / 5, h * 0.24); } x.strokeStyle = '#1D2733'; x.lineWidth = 3; x.strokeRect(in0, h * 0.56, l, h * 0.24); text(x, '0', in0, h * 0.28, '700 ' + h * 0.44 + 'px ' + SANS, '#1D2733', 'center'); text(x, L1.toLocaleString('en') + ' km', in0 + l, h * 0.28, '700 ' + h * 0.44 + 'px ' + SANS, '#1D2733', 'center'); text(x, U < 100 ? tiny ? 'drawn land, same scale' : 'drawn land, balls at the same scale' : 'map and balls at the same scale', w - in0, h * 0.52, '700 ' + h * (tiny ? 0.46 : 0.48) + 'px ' + SANS, '#1D2733', 'right'); }; }
  const waterName = { sea: 'all the sea', ice: 'all the ice', ground: 'fresh groundwater', lakes: 'fresh lakes and rivers', soil: 'damp soil', air: 'water in the air', rivers: 'the rivers' };
  function drawHydro(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, tiny = g.w < 480, A = window.A3_6A, ready = !!(window.EARTH && window.EARTH.ready && window.EARTH.ready()), hy = S.hy, V = S.done ? hydroVerdict(Object.assign({}, p, { ring: S.guess == null ? p.ring : S.guess })) : null; S._tiny = tiny; const PA = hpos('A', tiny), PB = hpos('B', tiny), HG = tiny ? { c: [-0.75, 1.95, 1.62], r: 0.80 } : HGL, U = kmU(p), HX = tiny ? 0.05 : HMAP.x;
    const lifts = { sea: p.liftA === 'sea' || p.liftB === 'sea', ice: p.liftA === 'ice' || p.liftB === 'ice' }, cu = V && V.key === 'wider' && V.times <= 420 && V.times >= 1.05 ? cubesOf(V.wide, V.thin) : null;
    const sc = G.scene(S, 'hydro' + ready + p.liftA + p.liftB + (tiny ? 'p' : ''), K => {
      const T = K.T; room(K.lab({ w: tiny ? 9 : 16, d: 8, at: [0, 0.6, -0.10] })); K.box([HMAP.w + 0.16, HMAP.h + 0.16, 0.08], 'wood', { at: [HX, HMAP.y, -0.045] }); const mp = K.screen(HMAP.w, HMAP.h, { at: [HX, HMAP.y, 0.0], px: 1840, lit: false, rough: 0.75 }); mp.paint('map' + ready + U, paintMap(U)); K.screen(HMAP.w + 0.10, 0.27, { at: [HX, HMAP.y - HMAP.h / 2 - 0.20, 0.03], rot: [0.62, 0, 0], px: 1500, lit: false }).paint('sc' + U, paintScale(U, tiny));
      const gg = K.group({ at: HG.c, rot: [p.liftA === 'ice' || p.liftB === 'ice' ? 0.62 : 0.30, 0, 1.15] }), wet = K.planet(HG.r, 'earth' + ready, paintEarth, { in: gg, px: 2048, m: { roughness: 0.6 } }), dry = K.planet(HG.r * 1.003, 'dry' + ready + (lifts.sea ? 's' : '') + (lifts.ice ? 'i' : ''), paintDry(lifts), { in: gg, px: 2048, m: { roughness: 0.95, transparent: true, opacity: 0 } }), foot = K.lathe([[0, 0], [0.42, 0], [0.42, 0.03], [0.10, 0.09], [0.04, 0.14], [0.04, HG.c[2] - HG.r + 0.08], [0, HG.c[2] - HG.r + 0.08]], 'castIron', { at: [HG.c[0], HG.c[1], -0.10] });
      const mk = (k, P) => { const o = { P }, ice = k === 'ice'; o.ball = K.sphere(1, ice ? 'gloss' : 'gloss', { seg: 64, m: { color: HCOL[k], roughness: ice ? 0.35 : 0.06, transparent: !ice, opacity: ice ? 1 : 0.90, emissive: HCOL[k], emissiveIntensity: ice ? 0.05 : 0.14 } }); o.dots = K.swarm(170, 0.022, 'gloss', { seg: 8, cast: false, m: { color: HCOL[k], emissive: HCOL[k], emissiveIntensity: 0.3 } }); o.foot = K.mesh(new T.RingGeometry(0.955, 1, 80), 'glow', { at: [P[0], P[1], 0.010], cast: false, m: { color: '#FFFFFF', side: T.DoubleSide } }); return o; }, B = { A: mk(p.liftA, PA), B: mk(p.liftB, PB) };
      const rg = K.group({ at: [PB[0] + HX - (tiny ? 0 : HMAP.x), PB[1], 0.006] }), rt = K.mesh(new T.RingGeometry(0.965, 1, 96), 'glow', { in: rg, cast: false, m: { color: '#FFD36B', side: T.DoubleSide } }), rt2 = K.mesh(new T.RingGeometry(0.90, 0.965, 96), 'glow', { in: rg, cast: false, m: { color: '#3A2A05', side: T.DoubleSide, transparent: true, opacity: 0.45 } }); void rt; void rt2;
      const cb = K.swarm(420, new T.BoxGeometry(1, 1, 1), 'gloss', { m: { color: HCOL[p.liftB], roughness: 0.2, transparent: true, opacity: 0.92 } }), lens = K.group();
      return s => { const H = s.hy, t = H.t, u = ease(t / 5); dry.ball.material.opacity = u; dry.visible = u > 0.01; gg.rotation.z = 1.15 - 0.45 + 0.03 * s.ta; gg.visible = foot.visible = t < 9.4;
        ['A', 'B'].forEach((k, q) => { const o = B[k], L = H[k], r = L.d / (2 * U), gone = s.done && s._cub && s._cub.k === k ? clamp(((s.after || 0) - 0.9) / 2.6, 0, 1) : 0; o.ball.visible = r > 0.0005 && gone < 0.5; o.foot.visible = !!s.done && r > 0.02; o.foot.scale.set(r, r, 1); o.ball.position.set(o.P[0], o.P[1], r); o.ball.scale.setScalar(Math.max(1e-4, r)); const on = t > 0.4 && t < 9 ? 1 : 0; for (let i = 0; i < 170; i++) { const v = clamp((t - 0.4 - h1(i + q * 500) * 5) / 3.2, 0, 1), a = h1(i + 40 + q * 90) * TAU, c = 1.4 * h1(i + 140) - 0.7, f = Math.sqrt(1 - c * c), x0 = HG.c[0] + HG.r * f * Math.cos(a), y0 = HG.c[1] + HG.r * f * Math.sin(a), z0 = HG.c[2] + HG.r * c, w2 = ease(v); o.dots.at(i, x0 + (o.P[0] - x0) * w2, y0 + (o.P[1] - y0) * w2, z0 + (r + 0.05 - z0) * w2 + 0.75 * Math.sin(w2 * Math.PI), v > 0.01 && v < 0.995 ? (0.6 + 0.9 * h1(i + 7)) * (1 - 0.5 * w2) : 0.0001); } o.dots.done(on ? 170 : 0); });
        const gr = s.guess == null ? s.p.ring : s.guess, R = Math.max(0.004, gr / (2 * U)); rg.scale.set(R, R, 1);
        const v = s.done ? hydroVerdict(s.p) : null, C = v && v.key === 'wider' && v.times <= 420 && v.times >= 1.05 ? cubesOf(v.wide, v.thin) : null; s._cub = C ? { k: v.wide === s.p.liftA ? 'A' : 'B' } : null; if (C) { const n = Math.ceil(C.n - 0.05), part = clamp(C.n - Math.floor(C.n), 0.08, 1), a = C.side / U, m = Math.max(2, Math.ceil(Math.cbrt(n * 1.6))), W0 = s._cub.k === 'A' ? PA : PB, pg = clamp(((s.after || 0) - 0.9) / 2.6, 0, 1); cb.material.color.set(HCOL[v.wide]); for (let i = 0; i < n; i++) { const ix = i % m, iy = Math.floor(i / m) % m, iz = Math.floor(i / m / m), q = clamp(pg * 1.6 - 0.6 * i / n, 0, 1); cb.at(i, W0[0] + a * 1.10 * (ix - (m - 1) / 2), W0[1] + a * 1.10 * (iy - (m - 1) / 2), a * (0.5 + iz * 1.06), i === n - 1 && C.n < 20 ? [Math.max(1e-4, a * q * part), Math.max(1e-4, a * q), Math.max(1e-4, a * q)] : Math.max(1e-4, a * q)); } cb.done(n); } else cb.done(0); };
    }, { focus: [0, 0.2, 0.4], radius: 4, frame: tiny ? [[-2.0, -2.75, 0], [2.0, 1.2, 2.45]] : [[-2.75, -1.90, 0], [3.30, 0.9, 1.72]], view: { theta: -1.5708, phi: 0.36 } });
    // once the water has left the globe the camera comes down over the map
    S.ringNow = p.ring; const bigBall = Math.max(LIFTK[p.liftA].d, LIFTK[p.liftB].d) / U > 0.8 && hydroVerdict(p).times > 420, fl = clamp((hy.t - 6.5) / 3, 0, 1); void HX; fly(S, sc, ...(tiny ? [[[-2.0, -2.75, 0], [2.0, 1.2, 2.45]], [[-2.02, -2.3, 0], [2.02, 1.75, 0.5]]] : [[[-2.75, -1.90, 0], [3.30, 0.9, 1.72]], [[-1.05, -2.30, 0], [2.95, 1.30, bigBall ? 1.05 : 0.30]]]), fl, 0.36, tiny ? 0.80 : 0.72); G.draw(g, S, sc, { bg: BG }); flown(S);
    const R = p.ring / (2 * U), hp = [PB[0] + R, PB[1], 0.01], guess = S.guess == null ? p.ring : S.guess; G.handle(g, S, hp, 'ring', { r: tiny ? 10 : 13 });
    const a = LIFTK[p.liftA], b = LIFTK[p.liftB], L1 = [{ at: [PA[0], PA[1], Math.max(0.04, S.done && S._cub && S._cub.k === 'A' ? 0.45 : hy.A.d / U)], text: 'A: ' + waterName[p.liftA], sub: S.done ? Math.round(a.d).toLocaleString('en') + ' km wide' : null, side: 't', colour: '#CFE8FA' }, { at: S.done ? [PB[0], PB[1] - Math.max(0.06, S._cub && S._cub.k === 'B' ? 0.55 : b.d / U / 2 + 0.04), 0.01] : [PB[0], PB[1], Math.max(0.04, hy.B.d / U)], text: 'B: ' + waterName[p.liftB], sub: S.done ? Math.round(b.d).toLocaleString('en') + ' km wide' : null, side: S.done ? 'b' : 't', colour: '#8FE0FF' }, { at: hp, r: 12, text: (S.done ? 'ruler: ' : 'your guess: ') + p.ring + ' km' + (!S.done && p.ring === ringMax(p) ? ' or more' : ''), side: tiny && !S.done ? 'l' : tiny ? 't' : 'r', colour: '#FFD36B' }]; if (!tiny && fl < 0.05) L1.push({ at: [HG.c[0], HG.c[1] - 0.42, -0.10], r: 6, text: 'the Earth, not at the map’s scale', side: 'b' }); G.labels(g, S, L1);
    // a round lens on a ball too small to see
    const small = S.done ? (b.d / U < 0.16 ? PB : a.d / U < 0.16 ? PA : null) : null; if (small && sc) { const d = Math.min(a.d, b.d) / U, r = tiny ? { x: g.w - 92, y: 60, w: 84, h: 84 } : { x: g.w - 146, y: 60, w: 134, h: 134 }, c2 = S.cam2 || (S.cam2 = Camera({ theta: -1.4, phi: 0.35, dist: 1, target: [0, 0, 0], fov: 0.4 })), ctx = g.ctx; c2.minDist = 0.001; c2.target = [small[0], small[1], d * 0.45]; c2.dist = d * 5.4; ctx.save(); ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, TAU); ctx.clip(); G.draw(g, S, sc, { bg: BG, cam: c2, rect: r }); ctx.restore(); ctx.save(); ctx.strokeStyle = '#D9B25A'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(9,13,23,.88)'; ctx.fillRect(r.x + r.w / 2 - 30, r.y + r.h - 24, 60, 20); text(ctx, tiny ? 'close up' : 'close up', r.x + r.w / 2, r.y + r.h - 14, '600 11px ' + SANS, '#E7EDFB', 'center'); ctx.restore(); }
    const km = v => Math.round(v).toLocaleString('en') + ' km';
    K0.header(g, V ? V.key === 'sameWater' ? 'The same water makes the same ball: ' + km(V.wA) : 'Ball ' + (V.ans === 'A' ? 'A is ' + km(V.wA) + ' wide, B only ' + km(V.wB) : 'B is ' + km(V.wB) + ' wide, A only ' + km(V.wA)) : !S.ta ? 'Lift two waters off the Earth. Set the ring to the width you expect for ball B' : 'The water leaves the Earth and gathers into two balls',
      V ? (V.ring === 'good' ? 'your ring was within 5 %: a very good eye' : ringLeft(S) ? 'you did not set the ring this time' : 'your guess was ' + guess + ' km for ball B') + (cu ? ' · the wide ball turns into ' + (cu.n < 20 ? 'about ' + cu.n.toFixed(1) : Math.round(cu.n)) + ' cubes, each as much water as the other ball' : '') : 'A: ' + waterName[p.liftA] + ' · B: ' + waterName[p.liftB] + ' · the amounts are measured, the pace is drawn');
  }

  /* ============================================================
     THE LAB
     ============================================================ */
  const SETUPS = [
    { value: 'geo', label: 'Listen through the planet', teaches: ['A4.1'] }, { value: 'hydro', label: 'Lift the water off the Earth', teaches: ['A4.2'] }, { value: 'atmo', label: 'Race a weather balloon', teaches: ['A4.3'] },
    { value: 'bio', label: 'A dome in the wild', teaches: ['A4.4'] }, { value: 'links', label: '71 black cubes', teaches: ['A4.5', 'A4.6'] }
  ];
  const CAMS = { geo: 0.40, hydro: 0.40, atmo: 0.40, bio: 0.40, links: 0.36 };
  const window0 = () => (typeof window !== 'undefined' ? window : {});
  function setup(S) {
    const p = S.p; if (p.setup === 'hydro') { const w = p.liftA + '|' + p.liftB; if (S.ringFor !== w) { if (p.ring === BASE.ring || p.ring === S.ringNow) p.ring = ringOpen(p); S.ringFor = w; S.ringSet = false; } else if (p.ring === BASE.ring && kmU(p) !== 300) p.ring = ringOpen(p); p.ring = clamp(p.ring, 10, ringMax(p)); S.ringSet = p.ring !== ringOpen(p); S.ringNow = p.ring; }
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.57, phi: 0.16, dist: 4, target: [0, 0, 0.5], fov: CAMS[p.setup] }); S.cam.minDist = 0.6; S.cam.maxDist = 14; S.camFor = p.setup; S._phi = S._dist = null; S._flown = S._zoomed = false; }
    if (S._flown) { S.cam._fit = null; S._phi = S._dist = null; S._flown = S._zoomed = false; }   // after a camera move, a new start opens on the opening view
    if (S.logFor !== p.setup) { S.logFor = p.setup; S.geoLog = []; S.hyLog = {}; }
    S.res = null; S.cam2 = null; S.dg = null; S.logged = false; S.fall = 0; S.guess = null; S._cub = null; S._lid = null; S.op = 0; S.tr = null; S.after = 0; S._big = null; S._zoom = 0; S.popAt = {}; if ((p.setup === 'geo' || p.setup === 'hydro') && window0().EARTH && !window.EARTH.ready()) window.EARTH.load();
    modelSetup(S);
    if (p.setup === 'links') { const l = S.ln, lid = p.event === 'lid', other = Object.assign({}, p, { shut: SHUT_NEVER, ocean: true, clearing: true, plants: true, fossil: 'hold' }); l.to = lid ? 2023 : 2060; l.y = lid ? 1850 : 2023; l.rate = lid ? LINK_RATE : 37 / 15; l.mine = lid ? slabJob(p) : slabJob(Object.assign({}, other, { fossil: p.stopY >= 2060 ? 'hold' : 'stop' }), 2060); l.real = slabJob(other, l.to); while (!l.mine.done) l.mine.advance(60); while (!l.real.done) l.real.advance(60); l.ready = true; linksNow(S); if (!lid) ['mine', 'real'].forEach(k => l.cu[k].forEach(c => { c.from = null; })); }
  }
  /* the cubes follow the counts of the moment */
  function linksNow(S) { const l = S.ln; if (!l.cu) { l.cu = { mine: cubesStart(l.mine), real: cubesStart(l.real) }; l.rnd = { mine: lcg(11), real: lcg(29) }; } l.now = { mine: slabAt(l.mine, l.y), real: slabAt(l.real, l.y) }; ['mine', 'real'].forEach(k => cubesMove(l.cu[k], l.now[k].cubes, S.ta, l.rnd[k])); }
  /* the event run: your air in 2060 against 2023, and against the Earth that went on as now */
  const eventVerdict = S => { const l = S.ln, a = slabAt(l.mine, 2023), b = slabAt(l.mine, 2060), r = slabAt(l.real, 2060); return { ans: b.cubes.air > a.cubes.air ? 'up' : b.cubes.air < a.cubes.air ? 'down' : 'level', from: a.cubes.air, to: b.cubes.air, other: r.cubes.air, ppm: b.ppm, ppm0: a.ppm, sea: b.cubes.sea - a.cubes.sea, land: b.cubes.land - a.cubes.land }; };
  const lcg = a => () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; };
  function step(S, dt) {
    if (S.p.setup === 'links') { const l = S.ln; S.ta += dt; l.y = Math.min(l.to, l.y + dt * l.rate); linksNow(S); S.done = l.y >= l.to; return; }
    if (S.p.setup === 'hydro') S.ringNow = S.p.ring;
    if (S.p.setup === 'hydro' && S.guess == null) S.guess = S.p.ring;   // the guess is fixed when the water starts to rise
    modelStep(S, dt);
    if (S.done && !S.logged) { S.logged = true; if (S.p.setup === 'geo') { const v = geoVerdict(S.p); S.geoLog = S.geoLog.filter(q => q.land !== v.land || q.core !== coreKey(S.p)).concat([{ land: v.land, P: v.tP, S: v.tS, core: coreKey(S.p) }]).slice(-24); } else if (S.p.setup === 'hydro') { S.hyLog[S.p.liftA] = S.hyLog[S.p.liftB] = true; } }
    if (S.p.setup === 'atmo') ['mine', 'partner'].forEach(k => { const F = S.at.twin[k]; if (F.lifts && S.at.t >= F.burst.t) S.popAt[k] = (S.popAt[k] || 0) + dt; });   // seconds since each one burst
    if (S.p.setup === 'atmo' && S.done) S.fall = Math.min(9000, S.fall + dt * 600);   // both boxes come down to the ground, ten minutes a second
    if ((S.p.setup === 'hydro' || S.p.setup === 'geo' || S.p.setup === 'bio') && S.done) S.after = (S.after || 0) + dt;
    if (S.p.setup === 'geo') { if (S.done) { S.op = Math.min(1, (S.op || 0) + dt / 1.4); if (S.op >= 1) { const E1 = quakeEnd(S.p, S.p.station); S.tr = (S.tr || 0) + dt * E1 / 12; if (S.tr > E1 * 1.12) S.tr = 0; } } }
  }
  function onDrag(S, e) {
    const p = S.p, tiny = !!S._tiny, up = e.phase === 'end', G = window.GL3, along = (a, b) => { const q = G.at(S, a), r = G.at(S, b), dx = r.x - q.x, dy = r.y - q.y; return ((e.x - q.x) * dx + (e.y - q.y) * dy) / (dx * dx + dy * dy || 1); };
    if (e.id === 'fill') { if (up || e.phase === 'start' || !S._fillC || !S._fill) return; const u = (S._fill.x - S._fillC.x) / (p.fill / 2), v = clamp(Math.round((e.x - S._fillC.x) / u * 2 / 0.05) * 0.05, 1.0, 2.2), k = Math.round(v * 100) / 100; if (k !== p.fill) { p.fill = k; setup(S); } return; }
    if (e.id === 'ring') { if (up || e.phase === 'start') return; const P = hpos('B', tiny), d = along([P[0], P[1], 0.01], [P[0] + 0.5, P[1], 0.01]) * 0.5; p.ring = clamp(Math.round(Math.max(0.005, d) * 2 * kmU(p) / 10) * 10, 10, ringMax(p)); S.ringSet = true; return; }
    if (e.id === 'wet' || e.id === 'warm') { if (up || e.phase === 'start') return; const wet = e.id === 'wet', X = tiny ? (wet ? -2.62 : 2.32) : wet ? RG.x : TG.x, Y = (tiny ? -1.70 : RG.y) - 0.1, u = clamp(along([X, Y, RG.z0], [X, Y, RG.z0 + RG.h]), 0, 1), v = wet ? Math.round((-80 + 230 * u) / 10) * 10 : Math.round((-10 + 20 * u) * 2) / 2; if (v !== p[e.id]) { p[e.id] = v; setup(S); } return; }
    if (e.id === 'station') { if (up || e.phase === 'start') return; const C = GLAY(tiny).c; let b = p.station, bd = 1e9; for (let a = STATION_MIN; a <= 180; a++) { const q = G.at(S, onGlobe(C, RAIL + 0.03, a)), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; b = a; } } if (b !== p.station) { p.station = b; setup(S); } return; }
    if (e.id === 'big') { if (up) S._big = !S._bigNow; return; }
    if (e.id === 'tank') { if (up) S._real = !S._real; return; }
    if (e.id === 'shut') { if (up || e.phase === 'start') return; const lid = p.event === 'lid', f = along([YX(1850, tiny), -1.37, 0.088], [YX(2023, tiny), -1.37, 0.088]), v = lid ? Math.round(clamp(1850 + 173 * f, 1850, 2023)) : Math.round(clamp(2023 + 37 * f, 2024, 2060)), k = lid ? 'shut' : 'stopY'; if (v !== p[k]) { p[k] = v; setup(S); } }
  }
  /* ---------------- predict first, then words (GL3_GUIDE §7) ---------------- */
  const min1 = t => (t / 60).toFixed(1) + ' min', kmr = z => (z / 1000).toFixed(1) + ' km', PLN = { near: 'close to the quake', quarter: 'about a quarter of the way round', belt: 'a little past a quarter of the way round', far: 'on the far side', opposite: 'almost opposite the quake' };
  /* the question asks what came STRAIGHT through: a push wave that only crept round the core does not count */
  const through = v => v.creep ? (v.tS != null ? 'S' : 'none') : v.ans;
  const PREDICT = {
    geo: { about: S => coreKey(S.p) + '|' + S.p.station,
      ask: S => 'A big quake sends out two waves: a push wave (P), then a slower side-to-side wave (S). Your seismometer stands ' + PLN[bandOf(S.p.station)] + '. ' + (S.p.outer === 'solid' ? 'This time the Earth is solid all through. ' : '') + 'Which waves will come straight through the Earth to it?',
      options: [{ v: 'both', label: 'Both waves' }, { v: 'P', label: 'Only the push wave (P)' }, { v: 'S', label: 'Only the side-to-side wave (S)' }, { v: 'none', label: 'Neither of them' }], answer: S => through(geoVerdict(S.p)), done: S => !!S.done, now: 'Watch the two rings run down the globe, and the pen.',
      why: S => { const v = geoVerdict(S.p); return { solid: 'With a solid core both waves reach every place. Real seismometers do not draw that. So the geosphere, the rock part of the Earth, has a liquid layer deep inside.', both: 'Side-to-side came ' + (v.gap != null ? min1(v.gap) : '') + ' after push. Both paths stay in the solid rock of the <b>geosphere</b>. Move farther round and listen again.', edge: v.creep && v.tS != null ? 'You are at the edge. The side-to-side wave came straight through and just missed the core. The push wave only crept round it. That edge shows how big the liquid core of the <b>geosphere</b> is.' : v.creep ? 'Nothing came straight through. A faint push wave crept round the edge of the core. This is how the <b>geosphere</b> shows us that its core is there.' : 'You are standing close to an edge. Move a little farther: the <b>geosphere</b> has another layer below.', quiet: 'Hardly anything came straight through. The core bends push waves away from here and stops side-to-side waves: the <b>geosphere</b> is not the same all through.', farP: 'The push wave took ' + (v.tP != null ? min1(v.tP) : '') + '. The side-to-side wave met the core and stopped: a liquid cannot carry it. That is how we know the inside of the <b>geosphere</b>: crust, mantle and core.', odd: 'Look at the paper: the pen shows what came.' }[v.key]; } },
    hydro: { about: S => S.p.liftA + '|' + S.p.liftB, ask: S => 'You lift two waters off the Earth and roll each into a ball. Ball A: ' + waterName[S.p.liftA] + '. Ball B: ' + waterName[S.p.liftB] + '. First drag the gold ring to the width you expect for ball B. Which ball will be wider?', options: [{ v: 'A', label: 'Ball A' }, { v: 'B', label: 'Ball B' }, { v: 'same', label: 'About the same width' }], answer: S => hydroVerdict(S.p).ans, done: S => !!S.done, now: S => ringLeft(S) ? 'You did not set the ring this time. Watch ball B.' : 'Your guess is fixed: ' + (S.guess == null ? S.p.ring : S.guess) + ' km. Watch ball B.',
      why: S => { const v = hydroVerdict(S.p), n = v.times >= 100 ? Math.round(v.times).toLocaleString('en') : v.times.toFixed(1); return v.key === 'sameWater' ? 'The same water makes the same ball: you lifted one part of the <b>hydrosphere</b> twice.' : 'The wider ball holds ' + n + ' times as much water, though it is only ' + v.wider.toFixed(1) + ' times as wide.' + (v.salt ? ' The sea is salt: nobody can drink it.' : '') + ' All the Earth’s water together, sea, ice, rivers and vapour, is the <b>hydrosphere</b>.'; } },
    atmo: { about: S => S.p.fill + '|' + S.p.site, ask: S => 'Two weather balloons of the same rubber go up together. Your partner’s is filled until it is ' + S.p.partner.toFixed(1) + ' m wide, yours until ' + S.p.fill.toFixed(2) + ' m. Which one gets higher before it bursts?', options: [{ v: 'mine', label: 'Mine' }, { v: 'partner', label: 'My partner’s' }, { v: 'same', label: 'Both the same height' }, { v: 'ground', label: 'Mine never leaves the ground' }], answer: S => atmoVerdict(S.p).ans, done: S => !!S.done, now: 'Watch the widths, and the two markers on the mast.',
      why: S => { const v = atmoVerdict(S.p); return { noLift: 'Too little helium. The <b>atmosphere</b> pushes the balloon up with less than the rubber and the box weigh.', equal: 'Same gas, same rubber, same height: ' + kmr(v.zMine || 0) + '. The <b>atmosphere</b> thins in the same way for both.', close: 'The two heights are less than half a kilometre apart: the <b>atmosphere</b> thins in the same way for both.', fuller: 'Yours led all the way, then tore at ' + kmr(v.zMine || 0) + '. Both tear at 6 m wide, and yours had less room left to grow. The <b>atmosphere</b> gets thinner all the way up.', emptier: 'Yours was slower but reached ' + kmr(v.zMine || 0) + '. Both tear at 6 m wide, and yours had more room to grow as the <b>atmosphere</b> thinned.' }[v.key]; } },
    bio: { about: S => [S.p.place, S.p.wet, S.p.warm].join('|'), ask: S => { const p = S.p, n = PLACEK[p.place].name.split(',')[0]; return 'Two domes stand in ' + n + '. Dome A is left alone. For 50 years dome B gets ' + (p.wet ? (1 + p.wet / 100).toFixed(1) + ' times the rain' : 'the same rain') + ' and ' + (p.warm ? Math.abs(p.warm) + ' °C ' + (p.warm > 0 ? 'more' : 'less') + ' warmth' : 'the same warmth') + '. Compared with A, how much will grow in B in a year?'; }, options: [{ v: 'more', label: 'More' }, { v: 'less', label: 'Less' }, { v: 'same', label: 'About the same' }], answer: S => bioVerdict(S.p).ans, done: S => !!S.done, now: 'Fifty years pass in 14 seconds. Then both domes are cut and weighed.',
      why: S => { const v = bioVerdict(S.p), sh = v.shortA === 'both' ? 'warmth and water alike' : v.shortA, g2 = v.gB.toFixed(0) + ' g against ' + v.gA.toFixed(0) + ' g. '; return { nothing: 'You changed nothing, and nothing changed. The <b>biosphere</b> had the same air, water and warmth in both.', barren: 'Almost nothing grows here: too little warmth or water for much of a <b>biosphere</b>.', same: 'Plants here are short of ' + sh + '. More of the other thing is no help. The <b>biosphere</b>, everything that lives, depends on air, water and rock.', sameOver: 'Plants here were short of ' + sh + '. The <b>biosphere</b> grows only as far as the shortest thing lets it.', more: g2 + 'You gave the plants what they were short of: ' + sh + '. The <b>biosphere</b> depends on it.' + (S.p.place === 'manaus' ? ' This is what the rule says; a real rainforest hardly gains from still more rain.' : ''), moreOver: g2 + 'You gave them ' + sh + ' until the other thing ran short. The <b>biosphere</b> needs both.' + (S.p.place === 'manaus' ? ' This is what the rule says; a real rainforest hardly gains from still more rain.' : ''), less: g2 + 'You took away what they were already short of. The <b>biosphere</b> shrank with it.', lessOver: g2 + 'Now ' + v.short + ' is what they are short of. The <b>biosphere</b> shrank with it.' }[v.key]; } },
    links: { about: S => S.p.event + '|' + (S.p.event === 'lid' ? S.p.shut : S.p.stopY), ask: S => S.p.event !== 'lid' ? 'It is 2023 and 30 cubes of our carbon are in the air. On your Earth ' + (S.p.stopY >= 2060 ? 'the chimneys never stop.' : 'the burning of coal, oil and gas and the cutting of forests stop in ' + S.p.stopY + '.') + ' In 2060, how many cubes will be in your air?' : 'From 1850 to 2023 people moved 71 cubes of carbon out of the ground and the forests, into the air. ' + (S.p.shut >= SHUT_NEVER ? 'On your Earth the sea stays open.' : 'On your Earth the sea stops taking any in from ' + S.p.shut + '.') + ' In 2023, how many of the 71 are still in your air?', options: S => S.p.event === 'lid' ? [{ v: 'all', label: 'All 71' }, { v: 'more', label: 'More than half' }, { v: 'fewer', label: 'Fewer than half' }, { v: 'none', label: 'None' }] : [{ v: 'up', label: 'More than 30' }, { v: 'level', label: 'Still 30' }, { v: 'down', label: 'Fewer than 30' }], answer: S => S.p.event === 'lid' ? linksVerdict(S.p).ans : eventVerdict(S).ans, done: S => !!S.done, now: 'Watch the cubes. Count them at the end.',
      why: S => { if (S.p.event !== 'lid') { const e = eventVerdict(S); return e.ans === 'level' ? 'It ends at ' + e.to + ', as it began. It grew until the chimneys stopped, then shrank: the hydrosphere and the biosphere went on taking cubes in.' : e.ans === 'down' ? 'The pile shrank from ' + e.from + ' to ' + e.to + '. The hydrosphere and the biosphere went on taking cubes in after the chimneys stopped. An event in one sphere runs on through the others.' : 'The pile grew from ' + e.from + ' to ' + e.to + '. The sea took ' + e.sea + ' more and the land ' + e.land + ' more, but ' + (S.p.stopY >= 2060 ? 'not as fast as they came.' : 'until ' + S.p.stopY + ' the chimneys gave faster than they could take.'); } const v = linksVerdict(S.p); return v.key === 'never' ? 'Both Earths are the same: ' + v.n + ' in the air, ' + v.sea + ' in the sea, ' + v.land + ' in soil and plants. This is the real Earth.' : v.key === 'late' ? 'You shut the sea so late that little changed: ' + v.n + ' cubes against ' + v.realAir + ' on the real Earth.' : v.ans === 'more' ? v.n + ' of 71 stayed in your air. On the real Earth it is ' + v.realAir + ', because the sea took ' + v.realSea + '.' : v.n + ' of 71 stayed in the air. ' + v.sea + ' went into the sea and ' + v.land + ' into soil and plants.'; } }
  };
  Object.keys(PREDICT).forEach(k => { const P = PREDICT[k], raw = { done: P.done, answer: P.answer, why: P.why }, hold = S => { const key = k + '|' + P.about(S); if (S.res && S.res.key === key) return S.res; if (!raw.done(S)) return null; return (S.res = { key, v: raw.answer(S), why: raw.why(S) }); }; P.done = S => !!hold(S); P.answer = S => { const h = hold(S); return h ? h.v : raw.answer(S); }; P.why = S => { const h = hold(S); return h ? h.why : raw.why(S); }; });
  const seen = S => !!PREDICT[S.p.setup].done(S);
  const drawStage = (S, g) => ({ geo: drawGeo, hydro: drawHydro, atmo: drawAtmo, bio: drawBio, links: drawLinks })[S.p.setup](S, g);

  const PLAIN = {
    geo: 'The <b>geosphere</b> is the Earth’s rock and metal: a thin crust, a thick mantle and a core. Side-to-side waves need something stiff to travel through. A liquid is not stiff, so they stop there.',
    hydro: 'The <b>hydrosphere</b> is all the Earth’s water. Width is not amount. A ball twice as wide holds 2 × 2 × 2 = 8 times as much.',
    atmo: 'The <b>atmosphere</b> is the air round the Earth, held down by its own weight. Less air above means less pressing from outside. So the gas in the balloon spreads out, until the rubber tears.',
    bio: 'The <b>biosphere</b> is everything that lives. Growth is set by the thing that runs short first: warmth or water. More of the other one does not help.',
    links: 'Carbon is never lost, it moves between the spheres. Out of the ground and the forests = in the <b>atmosphere</b> + in the <b>hydrosphere</b> + in the <b>biosphere</b>.'
  };

  /* ---------------- graphs: the student's own points first, the model's lines only after the answer ---------------- */
  const wait = (P, x, y, s, g) => P.tag(x, y, s, g.theme['text-3'], 'center');
  const CURV = {};
  function curves(p) { const k = coreKey(p); if (CURV[k]) return CURV[k]; const o = { P: [], S: [] }; for (let d = 12; d <= 180; d += 2) { const A = stationArrivals(p, d); ['P', 'S'].forEach(w => { const t = firstOf(A[w]); o[w].push([d, t == null ? null : t / 60]); }); } return (CURV[k] = o); }
  function brokenLine(P, pts, c, w, dash) { let run = []; pts.concat([[0, null]]).forEach(q => { if (q[1] == null) { if (run.length > 1) P.line(run, c, w, dash); run = []; } else run.push(q); }); }
  function plot1(S, g) {
    const K = kit(), p = S.p, t = g.theme;
    if (p.setup === 'geo') { const Kk = K.plotKey(g, [{ c: WCOL.P, dot: true, label: 'push wave (P)' }, { c: WCOL.S, dot: true, label: 'side-to-side wave (S)' }], 'open ring: never came'); const P = g.Plot({ xmin: 0, xmax: 180, ymin: -3, ymax: 34, pad: { t: Kk.t }, xlabel: 'how far round the Earth, degrees', ylabel: 'minutes to arrive', xticks: [0, 30, 60, 90, 120, 150, 180], yticks: [0, 10, 20, 30], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); const L1 = S.geoLog.filter(q => q.core === coreKey(p)); P.clip(() => { if (seen(S)) { const C = curves(p); brokenLine(P, C.P, g.alpha(WCOL.P, .5), 1.2); brokenLine(P, C.S, g.alpha(WCOL.S, .5), 1.2); } L1.forEach(q => { ['P', 'S'].forEach(w => { if (q[w] != null) P.dot(q.land, q[w] / 60, 5, WCOL[w]); else { const c = g.ctx; c.strokeStyle = WCOL[w]; c.lineWidth = 2; c.beginPath(); c.arc(P.X(q.land), P.Y(w === 'P' ? -1 : -2), 4.5, 0, TAU); c.stroke(); } }); }); }); if (!L1.length) wait(P, 90, 17, 'each run puts your own points here', g); return; }
    if (p.setup === 'hydro') { const Kk = K.plotKey(g, [{ c: '#6FC7F0', box: true, label: 'litres out of 100 litres of fresh water' }]); const L1 = LIFT.filter(q => S.hyLog[q.k] && !q.salt); const P = g.Plot({ xmin: -0.6, xmax: 5.6, ymin: 0, ymax: 80, pad: { t: Kk.t, b: 34 }, xlabel: '', ylabel: 'litres of 100', xticks: [], yticks: [0, 20, 40, 60, 80], yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); LIFT.filter(q => !q.salt).forEach((q, i) => { if (!S.hyLog[q.k]) return; const v = litresIn100(q.k); P.clip(() => P.bar(i, v, 0.34, 0, '#6FC7F0')); const c = g.ctx; c.save(); c.font = '600 10px ' + SANS; c.fillStyle = t['text-2']; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText({ ice: 'ice', ground: 'ground', lakes: 'lakes', soil: 'soil', air: 'air', rivers: 'rivers' }[q.k], P.X(i), P.y0 + 6); c.textBaseline = 'bottom'; c.fillText(v >= 1 ? v.toFixed(0) : v.toFixed(v < 0.1 ? 3 : 2), P.X(i), P.Y(v) - 3); c.restore(); }); if (!L1.length) wait(P, 2.5, 40, Object.keys(S.hyLog).length ? 'only fresh water is drawn here' : 'a bar appears for each water you have lifted', g); return; }
    if (p.setup === 'atmo') { const Kk = K.plotKey(g, [{ c: ABAL.mine, label: 'yours' }, { c: ABAL.partner, label: 'your partner’s' }].concat(seen(S) ? [{ c: '#FF8A7A', label: 'the rubber tears', dash: [5, 4] }] : [])); const P = g.Plot({ xmin: 0, xmax: 36, ymin: 0, ymax: 7, pad: { t: Kk.t }, xlabel: 'height, km', ylabel: 'width of the balloon, m', xticks: [0, 5, 10, 15, 20, 25, 30, 35], yticks: [0, 2, 4, 6], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); P.clip(() => { ['mine', 'partner'].forEach(k => P.line(S.at.rec[k].map(q => [q.z, q.D]), ABAL[k], 2.4)); if (seen(S)) P.line([[0, 6.02], [36, 6.02]], '#FF8A7A', 1.6, [5, 4]); }); return; }
    if (p.setup === 'bio') { const D = twinPlots(p), q = PLACEK[p.place], xm = Math.max(q.P * 2.6, 60), ym = Math.max(20, D.A.g, D.B.g, npp(climateOf(p).T, xm)) * 1.25, Kk = K.plotKey(g, [{ c: '#8FD0FF', dot: true, label: 'dome A' }, { c: '#FFC27A', dot: true, label: 'dome B' }].concat(seen(S) ? [{ c: '#8DE07A', label: 'at B’s warmth' }] : [])); const P = g.Plot({ xmin: 0, xmax: xm, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'rain in a year, mm', ylabel: 'growth, grams', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); if (!seen(S)) { wait(P, xm / 2, ym / 2, 'the two domes are weighed after 50 years', g); return; } P.clip(() => { P.line(rainLine(p), '#8DE07A', 2); P.dot(D.A.P, D.A.g, 9, '#8FD0FF'); P.dot(D.B.P, D.B.g, 5, '#FFC27A'); }); return; }
    const l = S.ln, to = l.to || 2023, Kk = K.plotKey(g, [{ c: ABAL.mine, label: 'your Earth' }, { c: '#9BE58A', label: p.event === 'lid' ? 'the real Earth, worked out' : 'the Earth that goes on as now' }].concat(seen(S) ? [{ c: '#E7EDFB', dot: true, label: 'measured' }] : [])); const P = g.Plot({ xmin: l.to > 2023 ? 2020 : 1850, xmax: to, ymin: l.to > 2023 ? 380 : 260, ymax: l.to > 2023 ? 560 : 500, pad: { t: Kk.t }, xlabel: 'year', ylabel: 'CO₂ in the air, ppm', yticks: [300, 350, 400, 450, 500, 550], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); P.clip(() => { P.line(l.mine.rows.filter(q => q.y <= l.y).map(q => [q.y, q.ppm]), ABAL.mine, 2.4); P.line(l.real.rows.filter(q => q.y <= l.y).map(q => [q.y, q.ppm]), '#9BE58A', 2); if (seen(S)) { CO2_OBS.forEach(q => { if (q[0] >= 1850) P.dot(q[0], q[1], 3, '#E7EDFB'); }); } });
  }
  function plot2(S, g) {
    const K = kit(), p = S.p, t = g.theme;
    if (p.setup === 'geo') { const Kk = K.plotKey(g, [{ c: '#FFD36B', dot: true, label: 'how long S came after P' }]), L1 = S.geoLog.filter(q => q.core === coreKey(p) && q.P != null && q.S != null), P = g.Plot({ xmin: 0, xmax: 180, ymin: 0, ymax: 14, pad: { t: Kk.t }, xlabel: 'how far round the Earth, degrees', ylabel: 'gap, minutes', xticks: [0, 30, 60, 90, 120, 150, 180], yticks: [0, 4, 8, 12], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); P.clip(() => L1.forEach(q => P.dot(q.land, (q.S - q.P) / 60, 5, '#FFD36B'))); if (!L1.length) wait(P, 90, 7, 'needs a run where both waves came', g); return; }
    if (p.setup === 'hydro') { const Kk = K.plotKey(g, [{ c: '#9FE0FF', box: true, label: 'width of the ball, km' }], 'each step up: 10 times wider'), P = g.Plot({ xmin: -0.6, xmax: 6.6, ymin: 1, ymax: 3.4, pad: { t: Kk.t, b: 34 }, xlabel: '', ylabel: 'km', xticks: [], yticks: [1, 2, 3], yfmt: v => Math.pow(10, v).toLocaleString('en') }).frame(); Kk.draw(P); let n = 0; LIFT.forEach((q, i) => { if (!S.hyLog[q.k]) return; n++; P.clip(() => P.bar(i, Math.log10(q.d), 0.34, 1, '#9FE0FF')); const c = g.ctx; c.save(); c.font = '600 10px ' + SANS; c.fillStyle = t['text-2']; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText({ sea: 'sea', ice: 'ice', ground: 'ground', lakes: 'lakes', soil: 'soil', air: 'air', rivers: 'rivers' }[q.k], P.X(i), P.y0 + 6); c.textBaseline = 'bottom'; c.fillText(Math.round(q.d).toLocaleString('en'), P.X(i), P.Y(Math.log10(q.d)) - 3); c.restore(); }); if (!n) wait(P, 3, 2.2, 'lift some water first', g); return; }
    if (p.setup === 'atmo') { const Kk = K.plotKey(g, [{ c: ABAL.mine, label: 'your thermometer' }, { c: ABAL.partner, label: 'your partner’s' }]), P = g.Plot({ xmin: 0, xmax: 36, ymin: -90, ymax: 40, pad: { t: Kk.t }, xlabel: 'height, km', ylabel: 'temperature of the air, °C', xticks: [0, 5, 10, 15, 20, 25, 30, 35], yticks: [-80, -60, -40, -20, 0, 20], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0).replace('-', '−') }).frame(); Kk.draw(P); if (!seen(S)) { wait(P, 18, -20, 'sent home when both have burst', g); return; } P.clip(() => ['partner', 'mine'].forEach(k => P.line(S.at.rec[k].map(q => [q.z, q.T]), ABAL[k], 2))); return; }
    if (p.setup === 'bio') { const D = twinPlots(p), q = PLACEK[p.place], c = climateOf(p), pts = []; for (let T = q.T - 11; T <= q.T + 11; T += 0.5) pts.push([T, npp(T, c.P)]); const ym = Math.max(20, D.A.g, ...pts.map(v => v[1])) * 1.25, Kk = K.plotKey(g, [{ c: '#8FD0FF', dot: true, label: 'dome A' }, { c: '#FFC27A', dot: true, label: 'dome B' }].concat(seen(S) ? [{ c: '#8DE07A', label: 'at B’s rain' }] : [])), P = g.Plot({ xmin: q.T - 11, xmax: q.T + 11, ymin: 0, ymax: ym, pad: { t: Kk.t }, xlabel: 'warmth, average of the year, °C', ylabel: 'growth, grams', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); if (!seen(S)) { wait(P, q.T, ym / 2, 'the two domes are weighed after 50 years', g); return; } P.clip(() => { P.line(pts, '#8DE07A', 2); P.dot(D.A.T, D.A.g, 9, '#8FD0FF'); P.dot(D.B.T, D.B.g, 5, '#FFC27A'); }); return; }
    const l = S.ln, n = l.now, Kk = K.plotKey(g, [{ c: ABAL.mine, box: true, label: 'your Earth' }, { c: '#9BE58A', box: true, label: p.event === 'lid' ? 'the real Earth' : 'the other Earth' }]), P = g.Plot({ xmin: -0.6, xmax: 2.6, ymin: 0, ymax: 60, pad: { t: Kk.t, b: 30 }, xlabel: '', ylabel: 'cubes', xticks: [], yticks: [0, 20, 40, 60], yfmt: v => v.toFixed(0) }).frame(); Kk.draw(P); ['air', 'sea', 'land'].forEach((k, i) => { P.clip(() => { P.bar(i - 0.18, n.mine.cubes[k], 0.15, 0, ABAL.mine); P.bar(i + 0.18, n.real.cubes[k], 0.15, 0, '#9BE58A'); }); const c = g.ctx; c.save(); c.font = '600 11px ' + SANS; c.fillStyle = t['text-2']; c.textAlign = 'center'; c.textBaseline = 'top'; c.fillText({ air: 'atmosphere', sea: 'hydrosphere', land: 'biosphere' }[k], P.X(i), P.y0 + 6); c.restore(); });
  }

  function readouts(S) {
    const p = S.p, d = seen(S), D = '—';
    if (p.setup === 'geo') { const live = S.ready >= 1, v = live && S.done ? geoVerdict(p) : null; return [{ label: 'Seismometer', value: String(p.station), unit: '° round', hint: PLN[bandOf(p.station)] }, { label: 'Clock', value: ((S.tq || 0) / 60).toFixed(1), unit: 'min', hint: S.ta ? 'since the quake' : 'the quake has not struck yet' }, { label: 'Push wave (P)', value: v ? (v.tP != null ? (v.tP / 60).toFixed(1) : 'none') : D, unit: v && v.tP != null ? 'min' : '', hint: v && v.creep ? 'faint: it crept round the core' : v ? (v.tP != null ? 'straight through' : 'none came straight through') : 'wait for the paper' }, { label: 'Side-to-side wave (S)', value: v ? (v.tS != null ? (v.tS / 60).toFixed(1) : 'none') : D, unit: v && v.tS != null ? 'min' : '', flag: v && v.tS == null ? 'warn' : '', hint: v ? (v.tS == null ? 'none came straight through' : 'straight through') : 'wait for the paper' }, { label: 'Runs so far', value: String(S.geoLog.length), hint: 'each one is a point on the graph' }]; }
    if (p.setup === 'hydro') { const h = S.hy, v = S.done ? hydroVerdict(Object.assign({}, p, { ring: S.guess == null ? p.ring : S.guess })) : null, w = q => Math.round(q).toLocaleString('en'); return [{ label: 'Ball A', value: w(h.A.d), unit: 'km', hint: waterName[p.liftA] }, { label: 'Ball B', value: w(h.B.d), unit: 'km', hint: waterName[p.liftB] }, { label: 'Your guess for ball B', value: w(S.guess == null ? p.ring : S.guess), unit: 'km', flag: 'accent', hint: v && ringLeft(S) ? 'you did not set the ring' : v ? v.ring === 'good' ? 'within 5 %' : (v.off > 1 ? v.off.toFixed(1) + ' times too wide' : (1 / v.off).toFixed(1) + ' times too narrow') : 'drag it on the map' }, { label: 'Wider ball holds', value: v ? (v.times >= 100 ? w(v.times) : v.times.toFixed(1)) : D, unit: v ? 'times as much' : '', hint: v ? 'as the other one' : 'after the lift' }]; }
    if (p.setup === 'atmo') { const a = S.at, q = k => { const F = a.twin[k]; return F.lifts ? flightAt(F, Math.min(a.t, F.burst.t)) : { z: 0, D: k === 'mine' ? p.fill : p.partner, T: 288, P: 101325 }; }, m = q('mine'), r = q('partner'); return [{ label: 'Time', value: String(Math.floor(a.t / 60)), unit: 'min', hint: '1 second here is ' + (a.clock.rate(a.s) / 60).toFixed(0) + ' min' }, { label: 'Your height', value: (m.z / 1000).toFixed(1), unit: 'km', flag: 'accent', hint: a.twin.mine.lifts && a.t >= a.twin.mine.burst.t ? 'it burst here' : 'still whole' }, { label: 'Your width', value: (a.twin.mine.lifts && a.t >= a.twin.mine.burst.t ? BALLOONS[p.bal].burst : m.D).toFixed(1), unit: 'm', hint: a.twin.mine.lifts && a.t >= a.twin.mine.burst.t ? 'when it burst' : '' }, { label: 'Partner’s height', value: (r.z / 1000).toFixed(1), unit: 'km', hint: a.t >= a.twin.partner.burst.t ? 'it burst here' : 'still whole' }, { label: 'Partner’s width', value: (a.t >= a.twin.partner.burst.t ? BALLOONS[p.bal].burst : r.D).toFixed(1), unit: 'm', hint: a.t >= a.twin.partner.burst.t ? 'when it burst' : '' }, { label: 'Air left round yours', value: (100 * airLeft(p.site, m.z)).toFixed(m.z > 15000 ? 1 : 0), unit: '%', hint: 'of the air at the ground' }]; }
    if (p.setup === 'bio') { const q = PLACEK[p.place], c = climateOf(p), v = d ? bioVerdict(p) : null; return [{ label: 'Place', value: q.name.split(',')[0], hint: q.biome }, { label: 'Year', value: S.bi.y.toFixed(0), unit: 'of 50' }, { label: 'Dome A', value: v ? v.gA.toFixed(0) : D, unit: v ? 'g' : '', hint: q.T.toFixed(1).replace('-', '−') + ' °C, ' + q.P + ' mm of rain' }, { label: 'Dome B', value: v ? v.gB.toFixed(0) : D, unit: v ? 'g' : '', flag: 'accent', hint: c.T.toFixed(1).replace('-', '−') + ' °C, ' + c.P.toFixed(0) + ' mm of rain' }, { label: 'Warmth would allow', value: v ? v.warmth.toFixed(0) : D, unit: v ? 'g' : '', hint: 'in dome B' }, { label: 'Water would allow', value: v ? v.water.toFixed(0) : D, unit: v ? 'g' : '', hint: 'in dome B' }]; }
    const l = S.ln, m = l.now.mine, r = l.now.real; return [{ label: 'Year', value: String(Math.floor(l.y + 1e-6)) }, { label: 'Cubes moved', value: String(m.cubes.out), unit: 'so far', hint: (l.cu.mine.g0 - l.cu.mine.filter(q => q.st === 'ground').length) + ' from the ground, ' + (l.cu.mine.f0 - l.cu.mine.filter(q => q.st === 'forest').length) + ' from forests' }, { label: 'In your air', value: String(m.cubes.air), unit: m.cubes.air === 1 ? 'cube' : 'cubes', flag: 'accent', hint: m.ppm.toFixed(0) + ' ppm of CO₂' }, { label: p.event === 'lid' ? 'In the real air' : 'In the other air', value: String(r.cubes.air), unit: r.cubes.air === 1 ? 'cube' : 'cubes', hint: r.ppm.toFixed(0) + ' ppm of CO₂' }, { label: 'In your sea', value: String(m.cubes.sea), unit: m.cubes.sea === 1 ? 'cube' : 'cubes', hint: p.event !== 'lid' ? 'the hydrosphere' : p.shut >= SHUT_NEVER ? 'always open' : 'shut from ' + p.shut }, { label: 'In your soil and plants', value: String(m.cubes.land), unit: m.cubes.land === 1 ? 'cube' : 'cubes' }];
  }
  const EQ = {
    geo: S => S.ready >= 1 && S.done && geoVerdict(S.p).gap != null ? E.v('gap') + ' ' + E.op('=') + ' ' + E.n(geoVerdict(S.p).tS / 60, 'min') + ' ' + E.op('−') + ' ' + E.n(geoVerdict(S.p).tP / 60, 'min') + ' ' + E.op('=') + ' ' + E.n(geoVerdict(S.p).gap / 60, 'min') : 'the farther the quake, the longer S comes after P',
    hydro: () => 'twice as wide = 2 × 2 × 2 = <b>8 times</b> as much water', atmo: S => 'times wider = 6 m ÷ ' + S.p.fill.toFixed(2) + ' m = <b>' + (6 / S.p.fill).toFixed(1) + '</b>', bio: () => 'growth = the <b>smaller</b> of what warmth allows and what water allows',
    links: S => { const c = S.ln.now.mine.cubes; return 'moved <b>' + c.out + '</b> = air <b>' + c.air + '</b> + sea <b>' + c.sea + '</b> + soil and plants <b>' + c.land + '</b>'; }
  };
  const EQ_NOTE = {
    geo: 'Wave speeds at every depth come from a published model of the Earth built on millions of quake records (PREM, 1981). Nothing is fitted to the shadow: it falls out of the layers. Careful instruments do pick up faint S waves that crept round the core or crossed it as push waves. None crosses the liquid as an S wave.',
    hydro: 'Amounts are published estimates of the world’s water stores. A ball’s volume grows with width × width × width, so a small difference in width hides a large one in amount.',
    atmo: 'Air pressure at each height follows from the weight of the air above. The balloon swells as the pressure falls, until the rubber reaches 6.02 m, the size this kind of balloon is rated to burst at.',
    bio: 'The rule was fitted by Helmut Lieth in 1975 to growth measured in many places: one curve for warmth, one for rain, and the smaller one counts. In a real desert hotter air also dries the soil; this model leaves that out. The climate of each place is a rounded value.',
    links: 'Amounts burned and cleared are recorded ones. How fast sea and land take carbon in was set once, from measured air. In this lab the real Earth reaches 424 ppm in 2023; the measured value is 421.'
  };

  L.register({
    id: 'g6a-four-spheres', grade: 6, unit: '6A', topics: ['A4'], subject: 'earth', name: 'Earth’s Four Spheres — Rock, Water, Air and Life', chapter: 'Systems and Subsystems',
    exams: ['NGSS MS-ESS2 · Earth’s Systems', 'NGSS CCC · Systems and System Models', 'CAST'], weight: 'Earth systems', is3D: true, autoplay: true, bloom: false,
    stageHint: S => ({ geo: 'Drag to turn · scroll to zoom · drag the seismometer', hydro: 'Drag to turn · scroll to zoom · drag the gold ring', atmo: S.done ? 'Drag the ring to fill a new balloon' : !(S.at && S.at.t) ? 'Drag the ring on your balloon' : 'Both windows ride along with their balloon', bio: 'Drag to turn · scroll to zoom · set rain and warmth', links: S.p.event === 'lid' ? 'Drag to turn · scroll to zoom · drag the ring on the year rail' : 'Drag to turn · scroll to zoom · drag the ring: when shall they stop?' })[S.p.setup],
    lede: 'Rock, water, air and life: four systems that make one planet. <b>Listen to an earthquake</b> on the far side of the world. <b>Lift the water off the Earth</b> and roll it into a ball. <b>Race a weather balloon.</b> Change the climate inside <b>a dome in the wild</b>. Then follow <b>71 black cubes</b> of carbon through all four.',
    params: preset({}),
    presets: [
      { name: 'A quake, heard on the far side', params: preset({}) }, { name: 'A quake, heard a quarter of the way round', params: preset({ station: 80 }) }, { name: 'What if the Earth were solid all through?', params: preset({ outer: 'solid', station: 150 }) },
      { name: 'All the ice against all lakes and rivers', params: preset({ setup: 'hydro' }) }, { name: 'Lift the sea', params: preset({ setup: 'hydro', liftA: 'sea', liftB: 'ice' }) }, { name: 'The air against the rivers', params: preset({ setup: 'hydro', liftA: 'air', liftB: 'rivers' }) },
      { name: 'A fuller balloon than your partner’s', params: preset({ setup: 'atmo' }) }, { name: 'A smaller balloon than your partner’s', params: preset({ setup: 'atmo', fill: 1.25 }) },
      { name: 'Twice the rain on a cold forest', params: preset({ setup: 'bio' }) }, { name: 'Twice the rain at the desert’s edge', params: preset({ setup: 'bio', place: 'timbuktu' }) },
      { name: 'Shut the sea from the start', params: preset({ setup: 'links' }) }, { name: 'The real Earth, twice', params: preset({ setup: 'links', shut: 2023 }) }, { name: 'An event: the chimneys stop in 2030', params: preset({ setup: 'links', event: 'stop' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS, onChange: S => { const keep = {}; ['setup', 'station', 'outer', 'inner', 'liftA', 'liftB', 'ring', 'fill', 'site', 'place', 'wet', 'warm', 'event', 'stopY', 'shut'].forEach(k => { keep[k] = S.p[k]; }); Object.assign(S.p, BASE, keep); } }] },
      { group: 'The quake', when: is('geo'), items: [{ key: 'station', label: 'Seismometer, how far round', min: STATION_MIN, max: 180, step: 1, unit: '°', fmt: v => v.toFixed(0), restructure: true }, { key: 'outer', type: 'select', label: 'The Earth inside', restructure: true, options: [{ value: 'liquid', label: 'The real one' }, { value: 'solid', label: 'Solid all through (what if?)' }] }] },
      { group: 'The two waters', when: is('hydro'), items: [{ key: 'liftA', type: 'select', label: 'Ball A', restructure: true, options: LIFT.map(q => ({ value: q.k, label: waterName[q.k] })) }, { key: 'liftB', type: 'select', label: 'Ball B', restructure: true, options: LIFT.map(q => ({ value: q.k, label: waterName[q.k] })) }, ...[[1000, 1500], [300, 510], [70, 120], [38, 60]].map(([u, max]) => ({ key: 'ring', when: S => kmU(S.p) === u, label: 'Your ring: how wide will ball B be?', min: 10, max, step: 10, unit: 'km', fmt: v => v.toFixed(0) }))] },
      { group: 'The launch', when: is('atmo'), items: [{ key: 'fill', label: 'Fill your balloon until it is', min: 1, max: 2.2, step: 0.05, unit: 'm wide', fmt: v => v.toFixed(2), restructure: true }, { key: 'site', type: 'select', label: 'Launch from', restructure: true, options: [{ value: 'mid', label: 'A coast in the middle latitudes' }, { value: 'tropics', label: 'Near the equator' }, { value: 'polar', label: 'Near the pole, in winter' }] }] },
      { group: 'Dome B', when: is('bio'), items: [{ key: 'place', type: 'select', label: 'Place', restructure: true, options: ['yakutsk', 'utqiagvik', 'timbuktu', 'cairo', 'delhi', 'manaus', 'vostok'].map(k => ({ value: k, label: PLACEK[k].name })) }, { key: 'wet', label: 'Rain', min: -80, max: 150, step: 10, unit: '', fmt: v => '×' + (1 + v / 100).toFixed(1), restructure: true }, { key: 'warm', label: 'Warmth', min: -10, max: 10, step: 0.5, unit: '°C', fmt: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1), restructure: true }] },
      { group: 'Your Earth', when: is('links'), items: [{ key: 'event', type: 'select', label: 'What happens on it', restructure: true, options: [{ value: 'lid', label: 'What if the sea took no carbon?' }, { value: 'stop', label: 'An event: the chimneys stop' }] }, { key: 'stopY', when: S => S.p.event === 'stop', label: 'The chimneys stop', min: 2024, max: 2060, step: 1, unit: '', fmt: v => v >= 2060 ? 'never' : 'in ' + v.toFixed(0), restructure: true }, { key: 'shut', when: S => S.p.event === 'lid', label: 'The sea stops taking carbon in', min: SHUT_MIN, max: SHUT_NEVER, step: 1, unit: '', fmt: v => v >= SHUT_NEVER ? 'never' : 'from ' + v.toFixed(0), restructure: true }] }
    ],
    setup, step, drawStage, onDrag, predict: PREDICT, plain: S => PLAIN[S.p.setup], readouts, equation: S => EQ[S.p.setup](S), eqNote: S => EQ_NOTE[S.p.setup],
    plots: [
      { title: S => ({ geo: 'When each wave came, and where', hydro: 'The fresh water you have lifted', atmo: 'How wide each balloon is on its way up', bio: 'Growth against rain', links: 'CO₂ in the air, year by year' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ geo: 'How long S came after P', hydro: 'How wide each ball is', atmo: 'How warm the air is on the way up', bio: 'Growth against warmth', links: 'Where the cubes are now' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    problems: [
      { source: 'NGSS MS-ESS2 · evidence for the Earth’s layers', q: 'The last side-to-side wave that still comes through just brushes the top of the core. It dips 2,891 km below the ground. The Earth’s radius is 6,371 km. How wide is the core?', params: preset({ station: 102 }), predict: { label: 'width', unit: 'km', tol: 0.02 }, measure: () => 2 * R_CMB, working: 'From the centre to the top of the core is 6,371 − 2,891 = 3,480 km. The whole width is twice that: <b>6,960 km</b>. The planet Mars is 6,779 km wide, so the ball in the middle of the Earth is a little wider than Mars.' },
      { source: 'NGSS MS-ESS2-4 · the water cycle', q: 'All the water in the air is 12,900 km³. Each day about 1,330 km³ falls as rain and snow. How many days until the air would be empty, if nothing refilled it?', params: preset({ setup: 'hydro', liftA: 'air', liftB: 'rivers' }), predict: { label: 'days', unit: 'days', tol: 0.06 }, measure: () => residence('air') * 365.25, working: '12,900 ÷ 1,330 = <b>9.7 days</b>. So the water in the air is changed about every ten days. The sea and the plants keep refilling it.' },
      { source: 'NGSS SEP · using numbers', q: 'The rubber tears when the balloon is 6.0 m wide. Your partner’s balloon starts 1.5 m wide. How many times more space does its gas fill at the end?', params: preset({ setup: 'atmo', fill: 1.5 }), predict: { label: 'times', unit: 'times', tol: 0.05 }, measure: S => atmoVerdict(S.p).space, working: '6.0 ÷ 1.5 = 4 times as wide. Space grows in all three directions: 4 × 4 × 4 = <b>64 times</b>. It is the same helium; the air outside has thinned and presses less.' },
      { source: 'NGSS MS-LS2-1 · what limits growth', q: 'At Yakutsk 258 g of plants grow on a square metre in a year. Warm dome B by 4 °C and leave the rain alone. How many grams more grow there?', params: preset({ setup: 'bio', warm: 4, wet: 0 }), predict: { label: 'gain', unit: 'g', tol: 0.06 }, measure: S => bioVerdict(S.p).gain, working: 'Read both balances after 50 years: 395 g and 258 g. 395 − 258 = <b>137 g more</b>, about half as much again. Plants there were short of warmth.' },
      { source: 'NGSS MS-ESS3-5 · carbon through the spheres', q: '71 cubes of carbon went into the real air. 30 are still there and 25 are in soil and plants. How many went into the sea?', params: preset({ setup: 'links', shut: 2023 }), predict: { label: 'cubes', unit: 'cubes', tol: 0.04 }, measure: S => linksVerdict(S.p).sea, working: 'Carbon is not lost, so the rest is in the sea: 71 − 30 − 25 = <b>16 cubes</b>. Count them in the glass: that is 160 billion tonnes.' }
    ],
    walkthrough: [
      { title: '1 · Nobody has been there', ask: 'The deepest hole ever drilled goes 12 km down. The centre of the Earth is 6,371 km down. How can anyone know what is there?', reveal: '<b>By listening to earthquakes.</b> A big quake shakes the whole planet. Where its waves come up, and which never come, tells what they went through.', params: preset({}) },
      { title: '2 · Find the edge', ask: 'Listen at 90, then at 120. The side-to-side wave comes to one place and not to the other. Where between them does it stop?', reveal: '<b>Between 102 and 103 degrees.</b> A wave that dives a little deeper meets the core, and the core does not let it through.', params: preset({ station: 90 }) },
      { title: '3 · A solid Earth', ask: 'Now the Earth is solid all through. Will the side-to-side wave reach the far side?', reveal: '<b>Yes, everywhere.</b> Real seismometers on the far side never get it straight through. So part of the real core must be liquid.', params: preset({ outer: 'solid' }) },
      { title: '4 · Water you cannot see', ask: 'Ball A is all the water in the air. Ball B is all the rivers. Which will be wider?', reveal: '<b>The air: 29 km against 16 km.</b> It holds six times as much water as all the rivers together.', params: preset({ setup: 'hydro', liftA: 'air', liftB: 'rivers' }) },
      { title: '5 · Does it get colder all the way up?', ask: 'Each balloon carries a thermometer. Will the air get colder and colder all the way to 30 km?', reveal: '<b>No.</b> It stops at about 11 km, near −56 °C, and from 20 km up it slowly warms again. The lower layer holds the weather. In the layer above, ozone takes in sunlight and warms the air. Look at the second graph.', params: preset({ setup: 'atmo', fill: 1.5 }) },
      { title: '6 · The same hose in two places', ask: 'Twice the rain did nothing for the cold forest. Will it do nothing at the edge of the desert too?', reveal: '<b>No: 700 g against 373 g.</b> The forest was short of warmth. The desert’s edge is short of water.', params: preset({ setup: 'bio', place: 'timbuktu' }) },
      { title: '7 · What the sea has been doing', ask: 'If the sea had taken in no carbon since 1850, would more of the 71 cubes be in the air today?', reveal: '<b>Yes: 43 against 30.</b> The sea has been taking in our carbon all along. That slows the warming, but it makes the sea more acid.', params: preset({ setup: 'links' }) },
      { title: '8 · An event runs through the spheres', ask: 'In 2030 the chimneys stop and no more forest is cut. Nothing more goes into the air. Does the pile of cubes in the air stay as it is?', reveal: '<b>No, it slowly shrinks:</b> from 34 cubes in 2030 to 24 in 2060. The sea (hydrosphere) and the plants and soil (biosphere) go on taking carbon out of the air (atmosphere). A change in one sphere runs on through the others for a long time.', params: preset({ setup: 'links', event: 'stop' }) }
    ],
    quiz: [
      { q: 'How do scientists know that part of the Earth’s core is liquid?', options: ['Drills have reached it', 'Side-to-side waves from quakes do not come straight through it', 'Volcanoes throw out liquid iron', 'The core is hot'], answer: 1, why: 'A liquid cannot carry a side-to-side wave. On the far side of the Earth that wave never comes straight through.' },
      { q: 'Where is most of the Earth’s fresh water?', options: ['In rivers and lakes', 'In the air', 'In ice and under the ground', 'In living things'], answer: 2, why: 'Out of 100 litres of fresh water about 69 are ice and 30 are under the ground. Lakes and rivers hold less than one.' },
      { q: 'Why does a weather balloon grow wider as it climbs?', options: ['More helium gets in', 'The air outside thins and presses less', 'It gets warmer', 'The rubber gets softer'], answer: 1, why: 'The amount of helium stays the same. With less air pressing from outside, it spreads out.' },
      { q: 'The cold forest of Siberia and the edge of the Sahara both grow little. Why?', options: ['Both are too cold', 'Both are too dry', 'The forest is short of warmth, the desert’s edge of water', 'Neither has soil'], answer: 2, why: 'Growth is set by what runs short first. Twice the rain did nothing for the forest and nearly doubled growth at the desert’s edge.' },
      { q: 'Rain falls from a cloud, runs over rock and is drunk by a tree. Which spheres did the water pass?', options: ['Only the hydrosphere', 'Atmosphere, geosphere and biosphere', 'Only the biosphere', 'Geosphere and hydrosphere only'], answer: 1, why: 'The cloud is in the atmosphere (air), the rock belongs to the geosphere, and the tree to the biosphere (life). The water itself is part of the hydrosphere all the time.' },
      { q: 'Of the carbon people have moved into the air since 1850, about how much is still there?', options: ['All of it', 'A bit less than half', 'About a tenth', 'None'], answer: 1, why: 'About 30 of 71 cubes. The rest went into the sea and into soil and plants.' }
    ],
    notes: '<b>Where this shows up.</b><ul><li>NGSS <b>MS-ESS2-1, MS-ESS2-4, MS-ESS2-6</b>: the Earth’s materials, water and air as systems.</li><li>NGSS <b>MS-LS2-1</b> and <b>MS-ESS3-5</b>: what limits growth, and how people change the global system.</li><li>NGSS cross-cutting concepts <b>Systems and System Models</b> and <b>Energy and Matter</b>.</li></ul><div class="pyq"><em>Misconception to catch</em> “We know the inside of the Earth because people dug there.” The deepest hole is 12 km. Everything below is known from waves.</div><div class="pyq"><em>Misconception to catch</em> “Most fresh water is in rivers and lakes.” It is ice and water under the ground.</div><div class="pyq"><em>Misconception to catch</em> “More gas takes a balloon higher.” It climbs faster and bursts lower.</div><div class="pyq"><em>Misconception to catch</em> “All our smoke is still in the air.” A bit less than half is; the sea and the land took the rest.</div>'
  });

  L.models = L.models || {};
  L.models['g6a-four-spheres'] = MODEL;
})(window.InsightLab);
