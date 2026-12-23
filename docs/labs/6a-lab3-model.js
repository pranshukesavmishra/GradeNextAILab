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
    const ef = o.fossil === 'none' ? 0 : y <= 2023 ? lerpT(FOSSIL, y) : FUTURE[o.fossil](y);
    const el = o.clearing ? (y <= 2023 ? lerpT(LANDUSE, y) : o.fossil === 'stop' && y >= 2030 ? 0 : 1.1) : 0;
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
    shut: 1850, fossil: 'hold', clearing: true, ocean: true, plants: true,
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
  const linkOpts = p => ({ fossil: p.fossil, clearing: p.clearing, ocean: p.ocean, plants: p.plants });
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
    const key = [o.fossil, o.clearing, o.ocean, o.plants, o.shut, yEnd].join('|');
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
