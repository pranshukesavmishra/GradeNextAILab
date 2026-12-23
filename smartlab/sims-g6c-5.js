/* ============================================================
   GRADE 6 · UNIT C · ENERGY, HEAT AND THERMAL SYSTEMS
   6C-5  The Thermal Design Studio — A Box for the Long Road
   (C5.1 Choosing materials; C5.2 Defining the problem; C5.3 Designing and
    building; C5.4 Testing and collecting data; C5.5 Comparing designs;
    C5.6 Redesigning from evidence)

   One box, the student's own, travels through six experiments. It must carry
   vaccine on foot to a village: never frozen, never warm.
     materials — ice in a coat, in a hot room: which coat slows the melting?
     define    — bottles at twelve temperatures: which ones go bad?
     build     — cut the walls, stack the ice-packs, shut the lid, test it.
     test      — twelve hours on the road, with a logger the student sets.
     compare   — two boxes on three roads: which one would you send?
     redesign  — a thermal camera, and coins for one repair.
   The models come first (sources and checks: docs/labs/6c-5/), then the set-ups;
   drawing is GL3 with a3-g6c.js. Registration loads without a page.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;

  /* ============================================================
     THE MODELS — inputs, outputs and units stand above each function. "[E]" marks an estimate, "[F]" a fitted number.
     ============================================================ */
  const G6C5 = (function (Math, Infinity) {      // handed in, so that they are quick to reach in every kind of page
  const K0 = 273.15, SB = 5.670374e-8, G9 = 9.81, HOUR = 3600;                              // Stefan–Boltzmann [H]
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const table = (xs, ys, x) => { const n = xs.length; if (x <= xs[0]) return ys[0]; if (x >= xs[n - 1]) return ys[n - 1]; let i = 0; while (xs[i + 1] < x) i++; return ys[i] + (ys[i + 1] - ys[i]) * (x - xs[i]) / (xs[i + 1] - xs[i]); };
  /* water and ice */
  const LF = 333.55e3;                                                                       // J/kg to melt ice [O] Wikipedia, "Enthalpy of fusion"
  const CI = 2.05e3, CW = 4.19e3, KI = 2.22, KW = 0.58, RHOI = 917;                          // J/(kg K), W/(m K), kg/m3 [H]; ice 2.22 [O] Wikipedia
  const LV = 2.49e6;                                                                         // J/kg given up when water vapour settles as dew [H]
  /* air: density at 1 atm, and grams of water vapour it can hold (Magnus formula [H]) */
  const rhoAir = Tc => 353.0 / (Tc + K0), CPA = 1006, MU = 1.85e-5, KA = 0.026;              // [H]
  const wSat = Tc => { const e = 610.94 * Math.exp(17.625 * Tc / (Tc + 243.04)); return 0.622 * e / (101325 - e); };
  /* slow air along a surface L high, and the glow (infrared) between a surface and the room */
  const hAir = (dT, L) => Math.max(1, 1.42 * Math.pow(Math.abs(dT) / L, 0.25));              // W/(m2 K), free convection, upright plate [H]
  const hGlow = (e, Ta, Tb) => { const a = Ta + K0, b = Tb + K0; return e * SB * (a * a + b * b) * (a + b); };

  /* ------------------------------------------------------------
     A small network of lumps. Each lump holds energy H (J, zero = everything liquid-or-solid at 0 °C, ice counted as 0) and
     has a temperature that follows from it: m kg of water (ice below 0, melting at 0) plus a dry heat capacity C.
     Links carry g*(Ta-Tb). Implicit step, solved by sweeps; then energy is moved by the flows themselves, so what leaves
     one lump enters the other and nothing is lost to rounding.
     ------------------------------------------------------------ */
  function Net() { this.C = []; this.m = []; this.H = []; this.T = []; this.q = []; this.a = []; this.b = []; this.g = []; this.one = []; this.F = []; this.adj = null; }
  Net.prototype.lump = function (C, m, T) { this.C.push(C); this.m.push(m || 0); this.T.push(T); this.H.push(energyAt(C, m || 0, T)); this.q.push(0); this.F.push(0); return this.C.length - 1; };
  Net.prototype.held = function (T) { this.C.push(Infinity); this.m.push(0); this.T.push(T); this.H.push(0); this.q.push(0); this.F.push(0); return this.C.length - 1; };
  Net.prototype.link = function (a, b, g, one) { this.a.push(a); this.b.push(b); this.g.push(g); this.one.push(!!one); this.adj = null; return this.a.length - 1; };      // one: air that carries a's warmth into b and does not come back
  function energyAt(C, m, T) { return T < 0 ? (C + m * CI) * T : (C + m * CW) * T + (T > 0 ? m * LF : 0); }
  function tempOf(C, m, H) { return H < 0 ? H / (C + m * CI) : H <= m * LF ? 0 : (H - m * LF) / (C + m * CW); }
  Net.prototype.step = function (dt, tol) {
    const N = this.C.length, { C, m, H, T, q, a, b, g, one } = this, L = a.length;
    if (!this.adj) { this.adj = []; for (let i = 0; i < N; i++) this.adj.push([]); for (let l = 0; l < L; l++) { this.adj[a[l]].push([l, b[l], 0]); this.adj[b[l]].push([l, a[l], 1]); } }
    let sweeps = 0, worst = 1;
    while (worst > (tol || 1e-5) && sweeps < 400) {
      worst = 0; sweeps++;
      const fwd = sweeps & 1;
      for (let s = 0; s < N; s++) {
        const i = fwd ? s : N - 1 - s; if (C[i] === Infinity) continue;
        let sg = 0, st = q[i]; const A = this.adj[i];
        for (let k = 0; k < A.length; k++) { const l = A[k][0]; if (one[l]) { if (A[k][2]) { sg += g[l]; st += g[l] * T[A[k][1]]; } } else { sg += g[l]; st += g[l] * T[A[k][1]]; } }      // a one-way flow cools or warms only the lump it enters
        const B = H[i] + dt * st, D = dt * sg, M = m[i] * LF, t = B < 0 ? B / (C[i] + m[i] * CI + D) : B <= M ? 0 : (B - M) / (C[i] + m[i] * CW + D);
        const e = Math.abs(t - T[i]); if (e > worst) worst = e; T[i] = t;
      }
    }
    for (let l = 0; l < L; l++) { const f = g[l] * (T[a[l]] - T[b[l]]); this.F[l] = f; if (!one[l]) H[a[l]] -= f * dt; H[b[l]] += f * dt; }
    for (let i = 0; i < N; i++) if (C[i] !== Infinity) { H[i] += q[i] * dt; T[i] = tempOf(C[i], m[i], H[i]); }
    return sweeps;
  };
  Net.prototype.total = function () { let s = 0; for (let i = 0; i < this.C.length; i++) if (this.C[i] !== Infinity) s += this.H[i]; return s; };

  /* energy flow through the wall of a box, per W/(m K): faces, plus the extra through edges and corners [H] (Holman) */
  const wallShape = (a, b, h, t) => 2 * (a * b + a * h + b * h) / t + 0.54 * 4 * (a + b + h) + 8 * 0.15 * t;

  /* ============================================================
     STUFF — what a wall or a coat is made of.  k W/(m K) at 10 °C · rho kg/m3 · c J/(kg K) · e glow · coin per litre
     ============================================================ */
  const STUFF = {
    wool: { name: 'wool blanket', k: 0.0438, rho: 20, c: 1500, e: 0.9, coin: 1.0 },          // k [O] sheep's wool, 20 kg/m3 (Materials 2024, 17, 3339); rho the same test
    foam: { name: 'white foam', k: 0.034, rho: 25, c: 1300, e: 0.9, coin: 0.8 },              // k [O] 0.030 to 0.033 at 25 °C (tables), [Q] 0.037 at 15 kg/m3 and 10 °C; 0.034 taken for 25 kg/m3
    plastic: { name: 'clear solid plastic', k: 0.14, rho: 1050, c: 1300, e: 0.9, coin: 2.0 }, // the foam's own plastic without bubbles: 0.10 to 0.13 [O], 0.14 [Q]
    card: { name: 'cardboard', k: 0.065, rho: 120, c: 1400, e: 0.92, coin: 0.4 },             // corrugated panels 0.05 to 0.12 [Q] (Cekon 2017); e paper 0.93 [O]
    metal: { name: 'painted metal', k: 50, rho: 7850, c: 490, e: 0.92, coin: 30, sheet: 0.001 },   // steel [H]; a sheet 1 mm thick, whatever the slider says; e paint 0.92 to 0.96 [O]
    foil: { name: 'shiny foil', k: 237, rho: 2700, c: 900, e: 0.04, coin: 20, sheet: 0.00005 },    // aluminium [O]; e 0.04 [O]
    panel: { name: 'flat steel panel with nothing inside', k: 0.0075, rho: 200, c: 800, e: 0.9, coin: 5 }   // whole panel with its edges 0.008 [Q], middle 0.0034 to 0.006 [O]; pricked: see below
  };
  /* wool pressed s times thinner: measured from 20 to 60 kg/m3 [O]; held at its lowest value beyond 55 */
  const kWool = rho => { const r = clamp(rho, 20, 54.9); return 0.05916 - 0.0009406 * r + 8.56e-6 * r * r; };
  const WARM = 0.004;                                                                        // foams, wool and card pass 0.4 % more for each degree warmer [Q] (0.036 at 0, 0.039 at 20 °C)
  /* a pricked panel is a hollow steel box full of air: the air turns over in it (about 3.8 W/m2K, never less than still air) and the glow crosses between bright faces (0.9 W/m2K) [H] */
  const pricked = t => Math.max(0.026, 3.8 * t) + 0.9 * t;
  const kOf = (key, o, Tm) => { const S = STUFF[key], k = key === 'wool' ? kWool(S.rho * ((o && o.squash) || 1)) : key === 'panel' && o && o.prick ? pricked(o.t || 0.02) : S.k; return k * (S.sheet || key === 'plastic' ? 1 : 1 + WARM * (Tm - 10)); };

  /* ============================================================
     PACKS — WHO water-packs. l, w, d outside (m); water kg; shell kg
     ============================================================ */
  const PACKS = {
    p4: { name: '0.4 L pack', l: 0.163, w: 0.094, d: 0.034, water: 0.354, shell: 0.078 },     // size [O] WHO/IVB/15.03 Table 1; 78 g empty, 432 g filled [O] WHO entry E005-005
    p6: { name: '0.6 L pack', l: 0.190, w: 0.120, d: 0.034, water: 0.576, shell: 0.079 },     // [O] same table; E005-001
    p3: { name: '0.3 L pack', l: 0.163, w: 0.090, d: 0.034, water: 0.287, shell: 0.076 }      // [O] same table; E005-004
  };
  const CPL = 1900;                                                                          // plastic, J/(kg K) [H]
  const LAY = 4;                                                                             // a pack is cut into 4 layers across its thickness
  const packArea = P => 2 * P.l * P.w + 2 * P.d * (P.l + P.w);
  /* W/K between two neighbouring layers: ice passes heat well; still water badly, helped by its own slow stirring (x1.5) [E] */
  const layerG = (P, f, A) => { const kEff = f >= 1 ? KW * 1.5 : f <= 0 ? KI : 1 / (f / (KW * 1.5) + (1 - f) / KI); return kEff * A / (P.d / LAY); };
  const evenPack = (P, T) => { const o = []; for (let i = 0; i < LAY; i++) o.push(energyAt(P.shell * CPL / LAY, P.water / LAY, T)); return o; };
  /* layers (J) -> what a person can see and feel */
  function packLook(P, H) {
    const C = P.shell * CPL / LAY, m = P.water / LAY, T = H.map(h => tempOf(C, m, h)), melted = H.map(h => clamp(h / (m * LF), 0, 1)), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    return { T, melted: mean(melted), layersMelted: melted, mean: mean(T), face: T[0], back: T[LAY - 1], coldest: Math.min.apply(null, T), warmest: Math.max.apply(null, T), rattles: mean(melted) >= RATTLE && mean(melted) < 0.995, energy: H.reduce((x, y) => x + y, 0) };
  }
  const RATTLE = 0.15;                                                                       // the core comes loose when this share has melted [E], checked against WHO's resting times

  /* ============================================================
     REST — a frozen pack laid on something (set-up 4, before the walk)
     Law: the faster heat can flow in, the sooner the pack is ready. Room air and glow on top and round the edge, the surface below.
     ============================================================ */
  const rest = (function () {
    /* gap: the thin film of air left between a hard flat pack and a hard flat top, m [E]; k, rho, c of the thing below [H] */
    const ON = {
      blanket: { name: 'a folded blanket', thick: 0.04, k: 0.045, rho: 100, c: 1500, gap: 0.0002 },
      wood: { name: 'the wooden bench top', thick: 0.03, k: 0.12, rho: 500, c: 1600, gap: 0.0004 },
      metal: { name: 'a thick metal plate', thick: 0.010, k: 237, rho: 2700, c: 900, gap: 0.0004, plate: [0.40, 0.30] },     // aluminium, 40 x 30 x 1 cm, 3.2 kg, on four small feet
      tub: { name: 'a tub of water', litres: 10 }
    };
    let POOL = 0.40;                                                                          // cold air lies like a puddle round packs on a table, so slow air brings this share of its usual heat [F] on PATH's test (0.6 L, -25 °C, 21.5 °C room: 39 minutes), checked on WHO's two resting rules
    const FILM = 350, WALL = 0.0012 / 0.45;                                                   // W/(m2 K): water stirred by hand now and then [E]; the pack's own wall, 1.2 mm of polyethylene [H]
    /* o = { pack:'p4', on:'wood', room °C, minutes, freezer °C (-20), packs (how many share the plate or the tub, 4), rh (0.35), dt }
       Out: rows every minute, the look of the pack at the end, start (the layers that box() takes), energy account per pack */
    function run(o) {
      const P = PACKS[o.pack || 'p4'], S = ON[o.on || 'wood'], room = o.room == null ? 30 : o.room, n = o.packs || 4, rh = o.rh == null ? 0.35 : o.rh, dt = o.dt || 15, N = new Net();
      const cold = o.freezer == null ? -20 : o.freezer, A = P.l * P.w, E = 2 * P.d * (P.l + P.w), lay = []; const amb = N.held(room);
      for (let i = 0; i < LAY; i++) lay.push(N.lump(P.shell * CPL / LAY, P.water / LAY, cold));                                  // layer 0 lies on the surface, layer 3 on top
      const inner = []; for (let i = 0; i < LAY - 1; i++) inner.push(N.link(lay[i], lay[i + 1], 1));
      const air = [], under = []; let bath = null, plate = null, base = null, below = [];
      if (S.litres) { bath = N.lump(S.litres * 1000 / 1000 * CW / n, 0, room); for (let i = 0; i < LAY; i++) under.push(N.link(bath, lay[i], 1)); N.link(amb, bath, 0.12 * 12 / n); base = bath; }                                // the tub's open top 0.12 m2, 12 W/(m2 K) [E]
      else {
        for (let i = 0; i < LAY; i++) air.push(N.link(amb, lay[i], 1));
        const g0 = 1 / (S.gap / KA + WALL);
        if (S.plate) { const Ap = S.plate[0] * S.plate[1]; plate = N.lump(Ap * S.thick * S.rho * S.c / n, 0, room); under.push(N.link(plate, lay[0], g0 * A)); N.link(amb, plate, 7 * (2 * Ap - n * A) / n); base = plate; }      // both faces of the plate meet the air
        else { const M = 6, dx = S.thick / M, foot = A * 1.25; let prev = lay[0], g = 1 / (1 / (g0 * A) + dx / 2 / (S.k * foot)); for (let j = 0; j < M; j++) { const b = N.lump(foot * dx * S.rho * S.c, 0, room); below.push(b); under.push(N.link(b, prev, g)); prev = b; g = S.k * foot / dx; } N.link(amb, prev, 1 / (dx / 2 / (S.k * foot) + 1 / (4 * foot))); base = below[0]; }      // heat spreads a little sideways: footprint x 1.25 [E]
      }
      const H0 = lay.map(i => N.H[i]), all0 = N.total(), rows = []; let inAir = 0, latent = 0, rattle = null, warm0 = null;
      const steps = Math.max(0, Math.round((o.minutes == null ? 30 : o.minutes) * 60 / dt)), Hs = () => lay.map(i => N.H[i]);
      const note = t => { const L = packLook(P, Hs()); rows.push({ min: t / 60, face: L.face, back: L.back, mean: L.mean, melted: L.melted, base: N.T[base] }); };
      note(0);
      for (let s = 1; s <= steps; s++) {
        const melt = lay.map(i => clamp(N.H[i] / (P.water / LAY * LF), 0, 1));
        for (let i = 0; i < LAY - 1; i++) N.g[inner[i]] = layerG(P, (melt[i] + melt[i + 1]) / 2, A);
        for (let i = 0; i < LAY; i++) {
          const top = i === LAY - 1 ? A : 0, side = E / LAY, T = N.T[lay[i]], half = 1 / (2 * layerG(P, melt[i], A));
          if (S.litres) { const face = (i === 0 || i === LAY - 1) ? A : 0; N.g[under[i]] = 1 / (1 / (1 / (1 / FILM + WALL) * (face + side)) + (face ? half : 0)); }
          else {
            const Ts = Math.min(room, T + (room - T) * 0.05), hc = POOL * hAir(room - T, 0.12), hr = hGlow(0.95, room, Ts), film = (hc * 0.7 * top + hc * side) + hr * (top + side); N.g[air[i]] = film > 0 ? 1 / (1 / film + (top ? half : 0)) : 0;      // a cold face looking up gets a little less air than an upright one
            /* damp air also leaves water on the cold pack, and the dew gives up its own heat */
            const dew = Math.max(0, rh * wSat(room) - wSat(Math.max(T, -20))) * LV * (hc * 0.7 * top + hc * side) / CPA; N.q[lay[i]] = dew; latent += dew * dt;
          }
        }
        N.step(dt);
        const L = packLook(P, Hs()); if (warm0 == null && L.warmest >= -0.01) warm0 = s * dt / 60; if (rattle == null && L.melted >= RATTLE) rattle = s * dt / 60;
        if ((s * dt) % 60 < dt / 2 || s === steps) note(s * dt);
      }
      const L = packLook(P, Hs()), take = L.energy - H0.reduce((a, b) => a + b, 0);
      return Object.assign(L, { on: o.on || 'wood', rows, start: Hs(), rattleMin: rattle, firstMeltMin: warm0, base: N.T[base], took: take, latent, account: { pack: take, all: N.total() - all0 } });
    }
    /* when does a pack first rattle, and when is it all water? minutes (null = not within `max`) */
    function times(o) { const r = run(Object.assign({}, o, { minutes: o.max || 240 })); let gone = null; for (const q of r.rows) if (q.melted >= 0.995) { gone = q.min; break; } return { firstMelt: r.firstMeltMin, rattle: r.rattleMin, gone }; }
    return { ON, run, times, RATTLE, pool: v => { if (v != null) POOL = v; return POOL; } };
  })();

  /* ============================================================
     PACKING — which packs stand where (true geometry, seen from above; metres, origin in the middle of the box)
     Rule: packs stand upright on the floor, one layer. The bottle basket, 10 x 10 cm, hangs in the middle from the rim.
     Ring 1 stands against the walls; ring 2, if it fits, inside it; no pack overlaps another, the basket or a wall.
     ============================================================ */
  const OUT = { w: 0.32, h: 0.32 }, BASKET = { w: 0.10, h: 0.165 }, HEAD = 0.17;             // the lid is a plug that reaches down to 17 cm above the floor, just clear of the packs, as in the listed carriers [O]
  const packing = (function () {
    const EPS = 1e-9;
    /* one ring just inside a square of side a: along the walls either "pinwheel" (each side owns one corner) or "two long sides, two short" */
    function ring(a, P, no) {
      const d = P.d, w = P.w, half = a / 2, out = [], row = (len, from, side) => { const n = Math.floor((len + EPS) / w), slack = (len - n * w) / (n + 1); for (let i = 0; i < n; i++) { const c = from + slack * (i + 1) + w * (i + 0.5), e = half - d / 2; out[side].push(side === 0 ? { x: c, y: e, turn: 0 } : side === 1 ? { x: e, y: -c, turn: 1 } : side === 2 ? { x: -c, y: -e, turn: 0 } : { x: -e, y: c, turn: 1 }); } return n; };
      const pin = 4 * Math.floor((a - d + EPS) / w), mix = 2 * Math.floor((a + EPS) / w) + 2 * Math.floor((a - 2 * d + EPS) / w); for (let s = 0; s < 4; s++) out.push([]);
      if (pin >= mix) for (let s = 0; s < 4; s++) row(a - d, -half, s); else { row(a, -half, 0); row(a, -half, 2); row(a - 2 * d, -half + d, 1); row(a - 2 * d, -half + d, 3); }
      /* fill order: north, south, east, west, then again, so that a few packs share the sides out */
      const seq = []; for (let k = 0; k < 6; k++) for (const s of [0, 2, 1, 3]) if (out[s][k]) seq.push(Object.assign({ ring: no, side: 'NESW'[s] }, out[s][k]));
      return seq;
    }
    /* every place there is at wall thickness t (m) */
    function slots(t, o) {
      o = o || {}; const P = PACKS[o.pack || 'p4'], a0 = (o.outer || OUT.w) - 2 * t, b = o.basket || BASKET.w, out = []; let a = a0, no = 1;
      if ((o.height || OUT.h) - t - Math.max(HEAD, P.l) < 0.02) return out;                  // no room left for a lid
      while (a - 2 * P.d >= b - EPS) { const r = ring(a, P, no); if (!r.length) break; out.push.apply(out, r); a -= 2 * P.d; no++; }
      return out;
    }
    const size = (s, P) => s.turn ? [P.d, P.w] : [P.w, P.d];
    const hit = (ax, ay, aw, ah, bx, by, bw, bh) => Math.abs(ax - bx) < (aw + bw) / 2 - EPS && Math.abs(ay - by) < (ah + bh) / 2 - EPS;
    /* why a list of packs does not fit ('wall', 'basket', 'pack'), or null if it does */
    function clash(list, t, o) {
      o = o || {}; const P = PACKS[o.pack || 'p4'], a = (o.outer || OUT.w) - 2 * t, b = o.basket || BASKET.w;
      for (let i = 0; i < list.length; i++) { const s = list[i], [w, d] = size(s, P); if (Math.abs(s.x) + w / 2 > a / 2 + EPS || Math.abs(s.y) + d / 2 > a / 2 + EPS) return 'wall'; if (hit(s.x, s.y, w, d, 0, 0, b, b)) return 'basket'; for (let j = 0; j < i; j++) { const q = size(list[j], P); if (hit(s.x, s.y, w, d, list[j].x, list[j].y, q[0], q[1])) return 'pack'; } }
      return null;
    }
    const most = (t, o) => slots(t, o).length;
    return { slots, most, clash, size, OUT, BASKET, HEAD };
  })();

  /* ============================================================
     SEAMS — cold, heavy air runs out of a low gap, warm air slips in at a high one (a chimney upside down)
     Push = weight difference of the two air columns; it is spent on rubbing along the gap (thin flat slot) and on speeding
     the air up. g m wide, L m deep, len m long, low and high alike [H] (slot flow); that the gap is even is [E].
     ============================================================ */
  const seams = (function () {
    const GAPS = { taped: 0.0002, loose: 0.002 };                                             // m [E]: taped, and hand-cut boards that do not quite meet: a coin fits in
    function flow(gap, L, len, high, Tin, Tout, wind) {
      const r1 = rhoAir(Tin), r2 = rhoAir(Tout), push = Math.abs(r1 - r2) * G9 * high / 2 + 0.25 * r2 * (wind || 0) * (wind || 0) / 2, r = (r1 + r2) / 2; if (push <= 0 || gap <= 0) return { push: 2 * push, speed: 0, litres: 0, kg: 0, watt: 0, perK: 0 };
      const A = 1.5 * r / 2, B = 12 * MU * L / (gap * gap), v = (-B + Math.sqrt(B * B + 4 * A * push)) / (2 * A), q = v * gap * len;
      return { push: 2 * push, speed: v, litres: q * 1000, kg: q * r, watt: q * r * CPA * Math.abs(Tout - Tin), perK: q * r * CPA };      // push Pa over both gaps, speed m/s, litres per s, W, W/K
    }
    return { GAPS, flow };
  })();

  /* ============================================================
     BOX — set-ups 3 to 6
     Lumps: four wall columns (lid, floor, the sides beside the packs, the sides above them), each outer skin, 3 slices of
     foam, inner skin; two rings of packs, each cut in 4 layers; cool low air and warmer high air; the bottles as an outer
     part, a middle and a top; one small bottle that leans on a pack.
     ============================================================ */
  const box = (function () {
    const SLICE = 3, LID = { white: 0.30, dark: 0.85 };                                       // share of sunlight taken in: white paint 0.25 to 0.40 [O], dark 0.80 to 0.95 [O]
    const SHELL = { out: 1.4, inn: 0.9 };                                                     // kg of plastic skin per m2 for the box built in the lab [E]; listed boxes: o.skinKg, from their weight
    const STRAP = 0.20, LOAD = { kg: 0.70, c: 2500 }, BASKETKG = 0.15;                        // kg; bottles, part glass, part liquid [E]; WHO's test load is 0.4 kg per litre [O]
    /* how the inside is joined up. [E] = usual size for slow air and glow in small gaps; [F] = set on WHO Figure 3 (first hours beside an ice-pack) */
    const J = {
      wallPack: 11,          // wall to the pack that leans on it, W/(m2 K): about 4 mm of air plus the glow [E]
      packPack: 12,          // pack to pack [E]
      inside: 4,             // other inside faces to the air and to each other: slow air and part of the glow [E]
      edge: 0.2, foot: 6,    // narrow edges of a pack count one fifth; packs on the floor stand on ribs, W/(m2 K) [E]
      tops: 10,              // high air to the tops of the packs, a gap of 7 mm: 0.026 x 5 / 0.014 [H]
      calm: 0.5, turn: 12,   // high air to low air, W/(m2 K): warm air on top lies still; cold air on top falls [E]
      lidTop: 12,            // high air to the top of the basket [E]
      side: 0.20, mid: 0.30, top: 0.15,     // W/K: outer bottles to each neighbouring pack (at most 4), outer to middle, middle to top; side [F], mid and top [E]
      touchG: 0.05, touchAir: 0.02, touchC: 10      // the leaning bottle: to its pack, to the air (W/K), what it holds (J/K: a one-dose glass bottle) [F] Figure 3
    };
    const FROST = { below: -2, dose: 1 };                                                     // a bottle snaps to ice when (degrees below -2) x hours reaches 1 [E], from three published hints (report)
    const mix = (a, b, f) => a + (b - a) * f;

    /* the parts, their mass and price. o = { stuff, wall (m), packs (wanted), seam:'taped'|'loose'|gap in m, lid:'white'|'dark', pack } */
    function parts(o) {
      const P = PACKS[o.pack || 'p4'], W = o.outer || OUT.w, D = o.outerD || W, HH = o.height || OUT.h, S = STUFF[o.stuff || 'foam'], t = o.wall, tf = o.wallFloor || t, tl = o.wallLid || HH - tf - HEAD;
      const a = W - 2 * t, d = D - 2 * t, h = HH - tl - tf, room = packing.slots(t, { pack: o.pack, outer: W, height: HH, basket: o.basket }), n = Math.min(o.packs == null ? room.length : o.packs, o.real ? 99 : room.length);
      const at = o.at ? o.at : room.slice(0, n), n1 = o.real ? n : at.filter(p => p.ring === 1).length, n2 = n - n1, vol = W * D * HH - a * d * h, Ao = 2 * W * D + 2 * (W + D) * HH, Ai = 2 * a * d + 2 * (a + d) * h;
      const kg = { wall: vol * S.rho, skin: Ao * SHELL.out + Ai * SHELL.inn, strap: STRAP, bottles: LOAD.kg * Math.pow((o.basket || BASKET.w) / BASKET.w, 2) + BASKETKG, packs: n * (P.water + P.shell) }; kg.all = kg.wall + kg.skin + kg.strap + kg.bottles + kg.packs;
      const coins = { wall: Math.round(vol * 1000 * S.coin), skin: 8, packs: n, seam: gapOf(o) < 0.001 ? PRICE.tape : 0, lid: (o.lid || 'white') === 'white' ? PRICE.white : 0 }; coins.all = coins.wall + coins.skin + coins.packs + coins.seam + coins.lid;
      return { P, S, W, D, HH, t, tl, tf, a, d, h, n, n1, n2, at, room: room.length, vol, Ao, Ai, kg, coins };
    }
    const PRICE = { tape: 2, white: 1 };                                                      // coins [E]: made up for the lab, 1 coin a pack
    const gapOf = o => typeof o.seam === 'number' ? o.seam : seams.GAPS[o.seam || 'taped'];

    /* outside weather: a number (°C) or a function of hours; sun the same (W/m2 on the flat lid) */
    const fn = v => typeof v === 'function' ? v : () => (v || 0);

    /* o: see parts(), plus
         state:  'frozen' | 'cool' | 'warm' | { T } | { layers } (from rest.run().start) | { melted } (a pack at 0 °C, that share water)
         out (°C or f(hours)), sun (W/m2 or f(hours)), rh (0.2), wind (m/s, 0 indoors, 1.2 walking), hours, box0 (°C the empty box starts at; the workshop is 30), load0 (5 °C)
         open: [{ at: hours, sec }], stop (°C: end the run soon after the warmest bottle passes it), dt (s), rows (false = no time line) */
    function run(o) {
      const Q = parts(o), P = Q.P, N = new Net(), out = fn(o.out == null ? 43 : o.out), sun = fn(o.sun), rh = o.rh == null ? 0.2 : o.rh, hours = o.hours || 60, T0 = o.box0 == null ? 30 : o.box0, load0 = o.load0 == null ? 5 : o.load0, wind = o.wind || 0;
      const st = o.state || 'frozen', layers = st === 'frozen' ? evenPack(P, -20) : st === 'cool' ? evenPack(P, 5) : st === 'warm' ? evenPack(P, 18) : st.layers ? st.layers.slice() : st.melted != null ? evenPack(P, 0).map(() => st.melted * P.water / LAY * LF) : evenPack(P, st.T);
      const { a, d, h, n, n1, n2 } = Q, hp = Math.min(P.l, h), wp = P.w, per = 2 * (a + d), low = hp / h, amb = N.held(out(0)), alpha = o.absorb == null ? LID[o.lid || 'white'] : o.absorb;
      /* the walls */
      const edge = 0.54, Sside = h * per / Q.t + edge * 4 * h + edge * per, Slid = a * d / Q.tl + edge * per / 2 + 0.6 * Q.tl, Sfl = a * d / Q.tf + edge * per / 2 + 0.6 * Q.tf, Aside = 2 * (Q.W + Q.D) * Q.HH, Atop = Q.W * Q.D;
      const Lm = o.skinKg ? { out: o.skinKg, inn: o.skinKg } : SHELL, cols = [
        { key: 'lid', S: Slid, Ao: Atop, Ai: a * d, t: Q.tl }, { key: 'floor', S: Sfl, Ao: Atop, Ai: a * d, t: Q.tf },
        { key: 'low', S: Sside * low, Ao: Aside * low, Ai: per * hp, t: Q.t }, { key: 'high', S: Sside * (1 - low), Ao: Aside * (1 - low), Ai: per * (h - hp), t: Q.t }];
      for (const c of cols) {
        if (c.Ai < 1e-6) c.Ai = 1e-6; if (c.S < 1e-6) c.S = 1e-6; if (c.Ao < 1e-6) c.Ao = 1e-6; const mass = c.S * c.t * c.t * Q.S.rho * Q.S.c, cap = Math.max(1, mass / SLICE);
        c.skin = N.lump(c.Ao * Lm.out * CPL, 0, T0); c.film = N.link(amb, c.skin, 1); c.in = []; c.k = []; let prev = c.skin; for (let i = 0; i < SLICE; i++) { const x = N.lump(cap, 0, T0); c.k.push(N.link(prev, x, 1)); c.in.push(x); prev = x; } c.inner = N.lump(c.Ai * Lm.inn * CPL, 0, T0); c.k.push(N.link(prev, c.inner, 1));
      }
      /* the packs, ring by ring; layer 0 faces the wall */
      const A1 = P.l * P.w, rings = []; for (const m of [n1, n2]) { const r = { n: m, lay: [], in: [] }; if (m) { for (let i = 0; i < LAY; i++) { const x = N.lump(m * P.shell * CPL / LAY, m * P.water / LAY, 0); N.H[x] = m * layers[i]; N.T[x] = tempOf(N.C[x], N.m[x], N.H[x]); r.lay.push(x); } for (let i = 0; i < LAY - 1; i++) r.in.push(N.link(r.lay[i], r.lay[i + 1], 1)); } rings.push(r); }
      const airLow = N.lump(40, 0, T0), airHigh = N.lump(20 + a * d * (h - hp) * 1200, 0, T0), hi = J.inside, cl = cols[0], cf = cols[1], cs = cols[2], ch = cols[3];      // 40 J/K: a little air and the basket's wires
      const face = (x, r, i, g) => { if (g > 0) { const l = N.link(x, r.lay[i], g); half.push([l, r, i, g]); } }, half = [];      // links into a pack also cross half a layer: set every step
      const R1 = rings[0], R2 = rings[1], cover = Math.min(1, n1 * wp / per), both = Math.min(n1, n2) * A1;
      if (n1) { face(cs.inner, R1, 0, J.wallPack * n1 * A1); if (n2) { face(R2.lay[0], R1, LAY - 1, J.packPack * both); } face(airLow, R1, LAY - 1, hi * (n1 * A1 - both)); for (let i = 0; i < LAY; i++) { N.link(airLow, R1.lay[i], hi * J.edge * n1 * 2 * P.d * P.l / LAY); N.link(airHigh, R1.lay[i], J.tops * n1 * P.d * wp / LAY); N.link(cf.inner, R1.lay[i], J.foot * n1 * P.d * wp / LAY); } }
      if (n2) { face(airLow, R2, LAY - 1, hi * n2 * A1); for (let i = 0; i < LAY; i++) { N.link(airLow, R2.lay[i], hi * J.edge * n2 * 2 * P.d * P.l / LAY); N.link(airHigh, R2.lay[i], J.tops * n2 * P.d * wp / LAY); N.link(cf.inner, R2.lay[i], J.foot * n2 * P.d * wp / LAY); } }
      N.link(cs.inner, airLow, hi * cs.Ai * (1 - cover)); N.link(cf.inner, airLow, hi * Math.max(0.004, a * d - n * P.d * wp)); N.link(ch.inner, airHigh, hi * ch.Ai); const lidIn = N.link(cl.inner, airHigh, 5 * cl.Ai), swap = N.link(airHigh, airLow, 1);
      /* the bottles */
      const B = o.basket || BASKET.w, bh = Math.min(BASKET.h, h), Cl = (o.loadKg == null ? LOAD.kg * Math.pow(B / BASKET.w, 2) : o.loadKg) * LOAD.c, bSide = N.lump(Cl * 0.5, 0, load0), bMid = N.lump(Cl * 0.25, 0, load0), bTop = N.lump(Cl * 0.25, 0, load0), bTouch = N.lump(J.touchC, 0, load0);
      N.link(airLow, bSide, hi * 4 * B * bh * 0.75 + hi * B * B); N.link(bSide, bMid, J.mid); N.link(bMid, bTop, J.top); N.link(airHigh, bTop, J.lidTop * B * B); N.link(airLow, bTop, hi * 4 * B * bh * 0.25); N.link(airLow, bTouch, J.touchAir);
      const near = n2 ? R2 : R1; if (n) { face(bSide, near, LAY - 1, J.side * Math.min(1, near.n / 4) * 4); face(bTouch, near, LAY - 1, J.touchG); }
      /* seams and an open lid */
      const gap = gapOf(o), lenS = per, wet = (To, Ti) => { const dw = rh * wSat(To) - wSat(Ti); return dw > 0 && To > Ti ? dw * LV : 0; };      // J per kg of air that comes in: dew
      const leakIn = N.link(amb, airHigh, 0, true), leakThru = N.link(airHigh, airLow, 0, true), leakIn2 = N.link(amb, airLow, 0, true), leakThru2 = N.link(airLow, airHigh, 0, true), lidOpen = N.link(amb, airHigh, 0), lidSee = N.link(amb, bTop, 0);
      const path = { lid: 0, floor: 0, sides: 0, sun: 0, seams: 0, open: 0 }, start = N.total(), rows = [], ev = (o.open || []).slice().sort((x, y) => x.at - y.at).map(e => ({ a: e.at * HOUR, b: e.at * HOUR + e.sec })), end = hours * HOUR;
      const bot = { touch: { x: bTouch, dose: 0, froze: null, min: load0, max: load0 }, middle: { x: bMid, dose: 0, froze: null, min: load0, max: load0 }, lid: { x: bTop, dose: 0, froze: null, min: load0, max: load0 }, side: { x: bSide, dose: 0, froze: null, min: load0, max: load0 } };
      const grace = o.grace || 0, cross = { warm10: null, warm20: null, cold0: null, iceGone: null }, vac = [bSide, bMid, bTop]; let up = null, t = 0, dtBase = o.dt || 60, prevHot = Math.max(load0), prevCold = load0, prevIce = null, hotKey = null, steps = 0, sweeps = 0;
      const ice = () => { let s = 0, tot = 0; for (const r of rings) for (const x of r.lay) { tot += N.m[x]; s += N.m[x] * (1 - clamp(N.H[x] / (N.m[x] * LF), 0, 1)); } return tot ? s / tot : 0; };
      const ringT = r => r.n ? r.lay.reduce((s, x) => s + N.T[x], 0) / LAY : null;
      let seamAt = out(0), F0 = 0; const note = () => { if (o.rows === false) return; const hr = t / HOUR; rows.push({ h: hr, out: N.T[amb], sun: sun(hr), touch: n ? N.T[bTouch] : N.T[bSide], middle: N.T[bMid], lid: N.T[bTop], side: N.T[bSide], airLow: N.T[airLow], airHigh: N.T[airHigh], ice: ice(), leak: F0, pack1: ringT(R1), pack2: ringT(R2), packFace: n ? N.T[near.lay[LAY - 1]] : null, skin: { lid: N.T[cl.skin], floor: N.T[cf.skin], side: N.T[cs.skin], sideHigh: N.T[ch.skin], seam: seamAt }, inner: { lid: N.T[cl.inner], floor: N.T[cf.inner], side: N.T[cs.inner], sideHigh: N.T[ch.inner] } }); };
      note(); prevIce = ice();
      while (t < end - 1e-6) {
        /* small steps while the packs warm up, longer ones later; never across the moment a lid opens or shuts */
        let dt = t < HOUR ? dtBase : t < 4 * HOUR ? dtBase * 2 : dtBase * 5; let lidUp = false; for (const e of ev) { if (t >= e.a - 1e-6 && t < e.b - 1e-6) { lidUp = true; dt = Math.min(dt, 30, e.b - t); } else if (e.a > t + 1e-6) dt = Math.min(dt, e.a - t); } dt = Math.min(dt, end - t);
        const hr = (t + dt) / HOUR, To = out(hr); N.T[amb] = To;
        for (const c of cols) {
          const Ts = N.T[c.skin], hc = wind > 0 ? 6.7 * Math.sqrt(wind) : hAir(To - Ts, 0.3), hr2 = hGlow(0.9, To, Ts); N.g[c.film] = (hc + hr2) * c.Ao;      // 6.7 v^0.5: air along a flat face 0.32 m long [H]
          for (let i = 0; i <= SLICE; i++) { const from = i === 0 ? c.skin : c.in[i - 1], to = i === SLICE ? c.inner : c.in[i], k = o.k ? o.k * (1 + (o.warmK || WARM) * ((N.T[from] + N.T[to]) / 2 - 24)) : kOf(o.stuff || 'foam', o, (N.T[from] + N.T[to]) / 2); N.g[c.k[i]] = k * c.S * SLICE * (i === 0 || i === SLICE ? 2 : 1); }
        }
        const S = sun(hr) * alpha * Atop; N.q[cl.skin] = S;
        const melt = r => r.lay.map(x => clamp(N.H[x] / (N.m[x] * LF), 0, 1)); for (const r of rings) if (r.n) { r.f = melt(r); for (let i = 0; i < LAY - 1; i++) N.g[r.in[i]] = r.n * layerG(P, (r.f[i] + r.f[i + 1]) / 2, A1); }
        for (const [l, r, i, g] of half) N.g[l] = 1 / (1 / g + 1 / (2 * r.n * layerG(P, r.f[i], A1)));
        N.g[swap] = a * d * (N.T[airHigh] > N.T[airLow] ? J.calm : J.turn); N.g[lidIn] = cl.Ai * (N.T[cl.inner] > N.T[airHigh] ? 5 : 8);
        /* the leak: with it, damp air brings in the heat of its dew */
        const Ti = (N.T[airLow] + N.T[airHigh]) / 2, F = seams.flow(gap, (Q.tf + Q.tl) / 2, lenS, h, Ti, To, wind), hot = To > Ti, dewS = F.kg * wet(To, Math.max(0, N.T[airLow])); N.g[leakIn] = hot ? F.perK : 0; N.g[leakThru] = hot ? F.perK : 0; N.g[leakIn2] = hot ? 0 : F.perK; N.g[leakThru2] = hot ? 0 : F.perK;
        /* the open lid: warm air above lies still over cold (2 W/m2K, more in wind); over a warm box cold air falls in (15). The glow of the surroundings also shines in. [E] */
        const gLid = lidUp ? a * d * (To > N.T[airHigh] ? 2 + 2 * wind : 15) : 0, dewO = lidUp ? gLid / CPA * wet(To, Math.max(0, N.T[airHigh])) : 0; N.g[lidOpen] = gLid + (lidUp ? 5.5 * Math.max(0, a * d - B * B) : 0); N.g[lidSee] = lidUp ? 5.5 * B * B : 0;
        N.q[airLow] = dewS; N.q[airHigh] = dewO;
        sweeps += N.step(dt, 1e-4); steps++; t += dt;
        /* the sun's share is what gets through; the lid gives the rest back to the air */ { const U = N.g[cl.k[1]] / SLICE, viaSun = S * U / (U + N.g[cl.film]); path.sun += viaSun * dt; path.lid += (N.F[cl.film] + S - viaSun) * dt; } path.floor += N.F[cf.film] * dt; path.sides += (N.F[cs.film] + N.F[ch.film]) * dt;
        /* moving air: what comes in minus what goes out, at the temperature of the place it leaves from */
        F0 = F.litres; seamAt = F.perK > 1e-9 ? To + ((hot ? N.T[airLow] : N.T[airHigh]) - To) * Math.exp(-1.6 * (o.k || kOf(o.stuff || 'foam', o, 25)) * lenS / F.perK) : To;      /* the line along the seam where air runs out: the slower it creeps, the more the wall warms it on the way [E] */
        const TL = N.T[airLow], TH = N.T[airHigh], net = hot ? F.perK * (To - TL) : F.perK * (To - TH); path.seams += (net + dewS) * dt; path.open += (N.F[lidOpen] + N.F[lidSee] + dewO) * dt;
        const hotNow = Math.max(N.T[bSide], N.T[bMid], N.T[bTop]), coldNow = Math.min(N.T[bSide], N.T[bMid], N.T[bTop]), when = (p, q, lim) => (t - dt + dt * clamp((lim - p) / (q - p), 0, 1)) / HOUR;
        if (hotNow < 10) up = null; else if (up == null) up = when(prevHot, hotNow, 10); if (cross.warm10 == null && up != null && t / HOUR - up >= grace) { cross.warm10 = up; hotKey = N.T[bTop] >= hotNow - 1e-9 ? 'lid' : N.T[bMid] >= hotNow - 1e-9 ? 'middle' : 'side'; }
        if (cross.warm20 == null && hotNow >= 20) cross.warm20 = when(prevHot, hotNow, 20); if (cross.cold0 == null && coldNow <= 0) cross.cold0 = when(prevCold, coldNow, 0); prevHot = hotNow; prevCold = coldNow;
        const iceNow = ice(); if (cross.iceGone == null && prevIce > 0 && iceNow <= 0.002) cross.iceGone = t / HOUR; prevIce = iceNow;
        for (const k in bot) { const b = bot[k], T = N.T[b.x]; if (k === 'touch' && !n) continue; if (T < b.min) { b.min = T; b.minAt = t / HOUR; } if (T > b.max) b.max = T; if (T < 10) b.up = null; else { if (b.up == null) b.up = t / HOUR; if (b.warmAt == null && t / HOUR - b.up >= grace) b.warmAt = b.up; } if (T < FROST.below) b.dose += (FROST.below - T) * dt / HOUR; if (b.froze == null && b.dose >= FROST.dose) b.froze = t / HOUR; }
        note(); if (o.stop != null && cross.warm10 != null && hotNow > o.stop) break; if (o.lost && t >= o.lost * HOUR && (cross.warm10 != null || bot.touch.froze != null || bot.side.froze != null || bot.middle.froze != null || bot.lid.froze != null)) break;
      }
      const gain = N.total() - start, sum = path.lid + path.sun + path.floor + path.sides + path.seams + path.open;
      return { rows, bottles: bot, hours: cross.warm10, hours20: cross.warm20, hoursTo0: cross.cold0, iceGone: cross.iceGone, warmest: hotKey, ran: t / HOUR, path, gain, balance: gain - sum, ice: ice(), frozen: ['touch', 'side', 'middle', 'lid'].filter(k => bot[k].froze != null), firstFrost: Math.min.apply(null, Object.keys(bot).map(k => bot[k].froze == null ? Infinity : bot[k].froze)), kg: Q.kg, coins: Q.coins, packs: n, room: Q.room, at: Q.at, steps, sweeps, end: N.H.slice() };
    }
    return { run, parts, gapOf, J, LID, SHELL, PRICE, FROST, LOAD, SLICE };
  })();
  /* ============================================================
     1 · MATERIALS — ice (or a can of hot tea) with and without a coat, in a dry room
     Law: energy passes the coat in proportion to k x area / thickness x difference; slow air and the glow act outside.
     Simplified: the ice starts wet, at 0 °C; melted water runs off; the coat is soft and stays against the ice as it shrinks,
     with half a millimetre of wet film and air between; the room is so dry that no dew forms.
     ============================================================ */
  const materials = (function () {
    const ICE = { a: 0.19, b: 0.12, c: 0.034 }, CAN = { r: 0.033, h: 0.115, kg: 0.33 }, FIT0 = 65, LAYERS = 5, M0 = ICE.a * ICE.b * ICE.c * RHOI;      // FIT0 W/(m2 K), film between coat and ice [E]
    const area = t => 2 * ((ICE.a + 2 * t) * (ICE.b + 2 * t) + (ICE.a + 2 * t) * (ICE.c + 2 * t) + (ICE.b + 2 * t) * (ICE.c + 2 * t));
    const canArea = t => 2 * Math.PI * (CAN.r + t) * (CAN.h + 2 * t) + 2 * Math.PI * (CAN.r + t) * (CAN.r + t);
    /* the ice melts back evenly on all sides: share of ice left -> share of its skin left */
    const SHRINK = (() => { const xs = [], ys = []; for (let i = 60; i >= 0; i--) { const x = ICE.c / 2 * i / 60; xs.push((ICE.a - 2 * x) * (ICE.b - 2 * x) * (ICE.c - 2 * x) / (ICE.a * ICE.b * ICE.c)); ys.push(2 * ((ICE.a - 2 * x) * (ICE.b - 2 * x) + (ICE.a - 2 * x) * (ICE.c - 2 * x) + (ICE.b - 2 * x) * (ICE.c - 2 * x)) / area(0)); } return f => table(xs, ys, f); })();
    /* resistance x k of the coat from its inside out to depth x (1/m) */
    const depth = (tea, x) => x <= 0 ? 0 : 1 / (tea ? 2 * Math.PI * CAN.h / Math.log(1 + x / CAN.r) + 2 * Math.PI * CAN.r * CAN.r / x + 0.54 * 4 * Math.PI * CAN.r : wallShape(ICE.a, ICE.b, ICE.c, x));
    /* the coat as it is after squashing: o.thick is what was put on (m), squash how many times thinner the clamp makes it (wool only) */
    const coatOf = o => { const S = STUFF[o.coat]; if (!S) return null; const sq = o.coat === 'wool' ? clamp(o.squash || 1, 1, 3) : 1; return { S, t: S.sheet || o.thick / sq, squash: sq, k: kOf(o.coat, { squash: sq, prick: o.prick, t: o.thick }, 20) }; };
    /* one block. o = { coat ('none' or a key of STUFF), thick (m), squash, prick, tea, room (43; tea 30), minutes (90), coat0 (30 °C, the bench), dt } */
    function run(o) {
      const FIT = o.film || FIT0, tea = !!o.tea, room = o.room == null ? (tea ? 30 : 43) : o.room, C = coatOf(o), dt = o.dt || 30, N = new Net(), amb = N.held(room), T0 = tea ? (o.tea0 || 90) : 0, core = tea ? N.lump(CAN.kg * CW, 0, T0) : N.lump(0.001, M0, 0), A0 = tea ? canArea(0) : area(0);
      const at = [], t = C ? C.t : 0, Ao = tea ? canArea(t) : area(t), n = C ? (C.S.sheet ? 1 : LAYERS) : 0, c0 = o.coat0 == null ? 30 : o.coat0; let vol = Ao * t;
      if (C) for (let i = 0; i < n; i++) { const x0 = t * i / n, x1 = t * (i + 1) / n, v = tea ? Math.PI * ((CAN.r + x1) ** 2 * (CAN.h + 2 * x1) - (CAN.r + x0) ** 2 * (CAN.h + 2 * x0)) : (ICE.a + 2 * x1) * (ICE.b + 2 * x1) * (ICE.c + 2 * x1) - (ICE.a + 2 * x0) * (ICE.b + 2 * x0) * (ICE.c + 2 * x0); at.push(N.lump(v * C.S.rho * C.squash * C.S.c, 0, c0)); }
      const mids = at.map((x, i) => depth(tea, t * (i + 0.5) / n)), whole = depth(tea, t), base = [], links = [];
      if (C) { links.push(N.link(at[0], core, 1)); base.push(1 / (1 / (FIT * A0) + mids[0] / C.k)); for (let i = 1; i < n; i++) { links.push(N.link(at[i], at[i - 1], 1)); base.push(C.k / (mids[i] - mids[i - 1])); } }
      const outer = C ? at[n - 1] : core, film = N.link(amb, outer, 1), last = C ? (whole - mids[n - 1]) / C.k : 0, e = C ? C.S.e : tea ? 0.92 : 0.966;      // glow: painted can; wet ice 0.966 [O]
      const rows = [], E0 = N.total(); let skin = C ? c0 : T0, t0 = 0, inn = 0, gone = null; const steps = Math.round((o.minutes == null ? 90 : o.minutes) * 60 / dt), left = () => tea ? 1 : clamp(1 - N.H[core] / (M0 * LF), 0, 1);
      const note = () => { const f = left(); rows.push({ min: t0 / 60, left: f, water: (1 - f) * M0 * 1000, tea: tea ? N.T[core] : null, skin, layers: at.map(x => N.T[x]) }); }; note();
      for (let s = 0; s < steps; s++) {
        const f = left(), sh = tea ? 1 : Math.max(0.02, SHRINK(f)); if (!tea && f <= 0) { if (gone == null) gone = t0 / 60; t0 += dt; if (t0 % 60 < dt / 2) note(); continue; }
        for (let i = 0; i < links.length; i++) N.g[links[i]] = base[i] * sh;
        const hc = hAir(room - skin, 0.12), hr = hGlow(e, room, skin), g = (hc + hr) * Ao * sh, G = last ? 1 / (1 / g + last / sh) : g; N.g[film] = G; N.step(dt); inn += N.F[film] * dt; t0 += dt;
        skin = room - G * (room - N.T[outer]) / g; if (t0 % 60 < dt / 2) note();
      }
      const f = left(); return { coat: o.coat || 'none', tea, rows, left: f, water: (1 - f) * M0 * 1000, teaT: tea ? N.T[core] : null, skin, layers: at.map(x => N.T[x]), goneMin: gone, thick: t, k: C ? C.k : null, balance: N.total() - E0 - inn, watts: tea ? null : (1 - f) * M0 * LF / (steps * dt) };
    }
    /* the race and its answer. "same" = within 8 in 100 of the ice, or within 4 °C for tea */
    function race(o) { const bare = run(Object.assign({}, o, { coat: 'none' })), coat = run(o), d = o.tea ? coat.teaT - bare.teaT : (coat.left - bare.left) * 100, lim = o.tea ? 4 : 8; return { bare, coat, gap: d, answer: Math.abs(d) <= lim ? 'same' : d > 0 ? 'coat' : 'bare' }; }
    return { ICE, CAN, M0, run, race, area, coatOf };
  })();

  /* ============================================================
     2 · DEFINE — which bottles go bad?
     Heat: the sticker darkens at a rate that grows with warmth (Arrhenius law through two published points).
     Frost: ice forms once a bottle has been below -2 °C long enough (the same rule as in the box). Ice spoils the needle kind,
     not the polio drops.
     ============================================================ */
  const define = (function () {
    const HOLES = [-15, -10, -5, 2, 5, 8, 15, 20, 25, 30, 37, 45];
    /* days until the sticker reaches its end [O] WHO/PQS/E006/IN05.4 table 1a */
    const KINDS = { needle: { name: 'needle kind', points: [[37, 30], [25, 193]], frost: true }, polio: { name: 'polio drops', points: [[37, 2], [5, 225]], frost: false } };
    const law = {}; for (const k in KINDS) { const [[T1, d1], [T2, d2]] = KINDS[k].points; const E = Math.log(d2 / d1) / (1 / (T2 + K0) - 1 / (T1 + K0)); law[k] = { E, T1, d1 }; }
    const daysTo = (kind, Tc) => law[kind].d1 * Math.exp(law[kind].E * (1 / (Tc + K0) - 1 / (law[kind].T1 + K0)));
    /* hours to turn to ice at a steady Tc: cool to -2 °C and gather the dose; null = stays liquid */
    const hoursToIce = Tc => Tc >= -2 ? null : 0.5 * Math.log((8 - Tc) / (-2 - Tc)) + box.FROST.dose / (-2 - Tc) + 1.35 * 10 / (-Tc);      // half-hour time constant and 1.35 h of turning to ice at -10 °C [E], set to give the published 110 to 130 min there [O]
    function bottle(kind, Tc, days) {
      const share = days / daysTo(kind, Tc), hi = hoursToIce(Tc), ice = hi != null && days * 24 >= hi, heat = share >= 1, frost = ice && KINDS[kind].frost;
      return { T: Tc, share, dark: clamp(share, 0, 1.25), ice, heat, frost, good: !heat && !frost, shake: ice ? 'flakes' : 'milky', limit: daysTo(kind, Tc) };      // dark: 0 pale, 1 as dark as the ring; even darkening is [E]
    }
    /* six places -> bottles, answer to the prediction, and the safe band between tested places */
    function tray(o) {
      const b = o.places.map(T => bottle(o.kind, T, o.days)).sort((x, y) => x.T - y.T), cold = b.some(x => x.frost), hot = b.some(x => x.heat), good = b.filter(x => x.good);
      const lo = good.length ? good[0].T : null, hiT = good.length ? good[good.length - 1].T : null, below = b.filter(x => x.frost).map(x => x.T), above = b.filter(x => x.heat).map(x => x.T);
      return { bottles: b, answer: cold && hot ? 'both' : cold ? 'cold' : hot ? 'hot' : 'none', band: { safe: [lo, hiT], coldEdge: below.length ? [Math.max.apply(null, below), lo] : null, warmEdge: above.length ? [hiT, Math.min.apply(null, above)] : null } };
    }
    /* settling in the shake test: height of the clear layer, 0 to 1, t minutes after shaking [E] shape; the test takes 5 to 15 min [O] */
    const clearAt = (frozen, min) => 1 - Math.exp(-min / (frozen ? 4 : 120));
    return { HOLES, KINDS, daysTo, hoursToIce, bottle, tray, clearAt };
  })();

  /* ============================================================
     ROADS and PREDICTIONS (tabs 3 to 6)
     ============================================================ */
  const roads = (function () {
    const wave = (lo, hi, h) => lo + (hi - lo) * (1 + Math.cos(2 * Math.PI * (h - 14) / 24)) / 2, day = h => { const x = ((h % 24) + 24) % 24; return x > 6 && x < 18 ? Math.sin(Math.PI * (x - 6) / 12) : 0; };      // warmest at 14:00, sun from 6 to 18
    /* start = clock hour; out °C, sun W/m2 on a flat lid, rh, wind = walking pace 1.2 m/s. All three roads are [E] */
    const ROADS = {
      desert: { name: 'desert', start: 6, hours: 12, out: h => wave(28, 43, h + 6), sun: h => 950 * day(h + 6), rh: 0.15, wind: 1.2 },
      forest: { name: 'river forest', start: 6, hours: 30, out: h => wave(24, 32, h + 6), sun: 0, rh: 0.85, wind: 1.2 },
      pass: { name: 'mountain pass', start: 6, hours: 24, out: h => wave(-22, -18, h + 6), sun: 0, rh: 0.5, wind: 1.2 }
    };
    const HOT = { out: 43, sun: 0, rh: 0.1, wind: 0 }, LAMP = 600;                            // the hot room; LAMP: a sun lamp over it, W/m2 [E]
    const RESTED = { melted: RATTLE };
    /* walk a box down a road. Out: hours safe (first loss by warmth or frost), why, spare hours */
    function walk(o, road) { const R = ROADS[road], r = box.run(Object.assign({}, o, { out: R.out, sun: R.sun, rh: R.rh, wind: R.wind, hours: o.beyond ? R.hours + o.beyond : R.hours, lost: o.beyond ? R.hours : 0 })), warm = r.hours == null ? Infinity : r.hours, safe = Math.min(warm, r.firstFrost); return Object.assign(r, { safe: Math.min(safe, r.ran), lost: safe <= R.hours, why: safe > R.hours ? null : r.firstFrost < warm ? 'frost' : 'warmth', spare: Math.min(safe, r.ran) - R.hours, arrives: safe > R.hours }); }
    return { ROADS, HOT, LAMP, RESTED, walk };
  })();
  const predict = (function () {
    const TOOHEAVY = 8, hot = o => box.run(Object.assign({ state: roads.RESTED, rows: false, stop: 12, hours: 90 }, roads.HOT, o)), hoursOf = r => r.hours == null ? r.ran : r.hours;
    /* 3: which wall keeps cold longest? o.fill: 'fill' or a number of packs. o.kgMax: leave out boxes that are too heavy.
       Within 1 hour counts as no difference. */
    function wall(o) {
      const list = (o.walls || [2, 4, 6, 8]).map(cm => { const r = hot(Object.assign({}, o, { wall: cm / 100, packs: o.fill === 'fill' || o.fill == null ? undefined : o.fill })); return { cm, hours: hoursOf(r), packs: r.packs, kg: r.kg.all, coins: r.coins.all, tooHeavy: r.kg.all > TOOHEAVY }; });
      const ok = list.filter(x => !o.kgMax || x.kg <= o.kgMax); if (!ok.length) return { list, answer: 'none', lead: 0 }; const best = ok.reduce((a, b) => b.hours > a.hours ? b : a), next = ok.filter(x => x !== best).reduce((a, b) => b.hours > a.hours ? b : a, { hours: -9 });
      return { list, answer: best.hours - next.hours < 1 ? 'same' : best.cm, lead: best.hours - next.hours };
    }
    /* 4: what is spoiled before evening (12 h)? 'frost' (the bottle on the pack is always the first), 'warmth' (always the one under the lid), 'both', 'none' */
    function first(o, hours) {
      const H = hours || 12, r = box.run(Object.assign({}, roads.ROADS.desert, { hours: H }, o)), loss = []; for (const k of ['touch', 'middle', 'lid']) { const b = r.bottles[k]; if (b.froze != null && b.froze <= H) loss.push({ k, at: b.froze, why: 'frost' }); if (b.warmAt != null && b.warmAt <= H) loss.push({ k, at: b.warmAt, why: 'warmth' }); }
      loss.sort((a, b) => a.at - b.at || (a.k === 'touch' ? -1 : 1)); const ice = loss.some(x => x.why === 'frost'), warm = loss.some(x => x.why === 'warmth'); return { run: r, loss, answer: ice && warm ? 'both' : ice ? 'frost' : warm ? 'warmth' : 'none', where: loss[0] ? loss[0].k : null };
    }
    /* what the logger saw: samples every `step` hours at one place, and its verdict */
    const logger = (r, place, step) => { const out = []; let k = 0; for (let h = 0; h <= r.ran + 1e-9; h += step) { while (k < r.rows.length - 1 && r.rows[k + 1].h <= h + 1e-9) k++; const a = r.rows[k], b = r.rows[Math.min(k + 1, r.rows.length - 1)], w = b.h > a.h ? clamp((h - a.h) / (b.h - a.h), 0, 1) : 0; out.push({ h, T: a[place] + (b[place] - a[place]) * w }); } return { dots: out, tooCold: out.some(d => d.T < 0), tooWarm: out.some(d => d.T > 10) }; };
    /* 5: two boxes, one road, each carried on until it loses a bottle. Boxes that differ by less than half an hour tie */
    function compare(A, B, road) { const a = roads.walk(Object.assign({ rows: false, beyond: 600 }, A), road), b = roads.walk(Object.assign({ rows: false, beyond: 600 }, B), road); return { a, b, answer: a.arrives && b.arrives ? 'both' : a.arrives ? 'first' : b.arrives ? 'second' : 'neither', further: Math.abs(a.safe - b.safe) < 0.5 ? 'same' : a.safe > b.safe ? 'first' : 'second' }; }
    /* 6: one repair. Hours gained by each; one that cannot be fitted gains nothing. All within 1 hour of each other = same */
    function repair(o) {
      const base = hot(o), h0 = hoursOf(base), n = base.packs, t = o.wall, out = {}, gain = (key, x, fits) => { const r = fits ? hot(Object.assign({}, o, x)) : base; out[key] = { gain: fits ? hoursOf(r) - h0 : 0, fits, hours: hoursOf(r), kg: r.kg.all, coins: r.coins.all - base.coins.all }; };
      gain('seams', { seam: 'taped' }, box.gapOf(o) > seams.GAPS.taped); gain('wall', { wall: t + 0.01, packs: n }, t + 0.01 <= 0.0801 && packing.most(t + 0.01) >= n); gain('packs', { packs: n + 2 }, packing.most(t) >= n + 2); gain('white', { lid: 'white' }, (o.lid || 'white') !== 'white');
      const L = Object.keys(out).map(k => [k, out[k].gain]).sort((a, b) => b[1] - a[1]); return { base: h0, gains: out, answer: L[0][1] - L[1][1] < 1 ? 'same' : L[0][0], lead: L[0][1] - L[1][1] };
    }
    return { wall, first, logger, compare, repair, TOOHEAVY };
  })();
  return { K0, LF, CI, CW, wSat, rhoAir, hAir, hGlow, Net, energyAt, tempOf, wallShape, STUFF, kWool, kOf, PACKS, LAY, packLook, evenPack, rest, packing, seams, box, materials, define, roads, predict };
})(Math, Infinity);

  const { box: BX, packing: PK, materials: MT, define: DF, roads: RD, rest: RS, predict: PD } = G6C5;
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), Cap = s => s[0].toUpperCase() + s.slice(1), GOOD = 'vaccine';      // the one place where the cargo is named
  const lerpN = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u), hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const st = (v, q, a, b) => +clamp(Math.round(v / q) * q, a, b).toFixed(4), deg = T => (T < -0.5 ? '−' : '') + Math.abs(T).toFixed(0) + ' °C', deg1 = T => (T < -0.05 ? '−' : '') + Math.abs(T).toFixed(1) + ' °C';
  const hrs = h => h < 1 ? Math.max(5, Math.round(h * 12) * 5) + ' min' : h < 9.95 ? h.toFixed(1) + ' h' : h.toFixed(0) + ' h', hr1 = h => h < 1 ? hrs(h) : h.toFixed(1) + ' h', cm = t => +(t * 100).toFixed(1) + ' cm', kg = v => v.toFixed(1) + ' kg';
  /* ============================================================
     SET-UPS, STATE
     ============================================================ */
  const SETUPS = [
    { value: 'materials', label: 'A coat for the ice', teaches: ['C5.1'] },
    { value: 'define', label: 'Which bottles go bad?', teaches: ['C5.2'] },
    { value: 'build', label: 'Cut, stack, shut the lid', teaches: ['C5.3'] },
    { value: 'test', label: 'Twelve hours on the road', teaches: ['C5.4'] },
    { value: 'compare', label: 'Two boxes, three roads', teaches: ['C5.5'] },
    { value: 'redesign', label: 'One repair only', teaches: ['C5.6'] }
  ];
  const WALLS = { foam: 'white foam', wool: 'wool', card: 'cardboard', plastic: 'solid plastic', panel: 'empty steel panel' };
  const COATS = { wool: 'wool blanket', foam: 'white foam', plastic: 'solid plastic', card: 'cardboard', metal: 'painted metal', foil: 'shiny foil', panel: 'empty steel panel' };
  const BASE = {
    setup: 'materials', auto: '',
    coat: 'wool', thick: 0.02, squash: 1, prick: false, tea: false, mv: 'bench',
    kind: 'needle', days: 1, dv: 'tray', order: 'far',
    mw: 'four', fit: 18, stuff: 'foam', wall: 0.03, np: 4, basket: 0.10, seam: 'taped', lid: 'white',
    box: 'A', pk: 'ice', on: 'wood', rest: 0, place: 'middle', step: 4, open: 0,
    road: 'desert', b1: 'C', b2: 'D', pk2: 'ice', want: 'hours',
    rbox: 'B', fix: 'wall', view: 'eye', lamps: false
  };
  function preset(o) { return Object.assign({}, BASE, o); }
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  /* four boxes lent by the workshop; the student's own follow as E, F, G … */
  const LENT = [
    { id: 'A', stuff: 'foam', wall: 0.05, np: 6, basket: 0.10, seam: 'taped', lid: 'white', lent: true },
    { id: 'B', stuff: 'foam', wall: 0.05, np: 6, basket: 0.10, seam: 'loose', lid: 'dark', lent: true },
    { id: 'C', stuff: 'foam', wall: 0.04, np: 4, basket: 0.10, seam: 'taped', lid: 'white', lent: true },
    { id: 'D', stuff: 'foam', wall: 0.04, np: 10, basket: 0.10, seam: 'taped', lid: 'white', lent: true }
  ];
  const FIRST = { id: 'first', stuff: 'foam', wall: 0.02, np: 14, basket: 0.10, seam: 'taped', lid: 'white' };      // the box that has already been tested when the student arrives
  const boxLabel = b => b.id + ': ' + cm(b.wall) + ' of ' + WALLS[b.stuff] + ', ' + b.np + (b.np === 1 ? ' pack' : ' packs') + (b.seam === 'loose' ? ', loose seams' : '') + (b.lid === 'dark' ? ', dark lid' : ''), BOXOPT = LENT.map(b => ({ value: b.id, label: boxLabel(b) }));      // the list grows with every box the student builds
  const spec = b => ({ stuff: b.stuff, wall: b.wall, packs: b.np, basket: b.basket, seam: b.seam, lid: b.lid });
  const mine = p => ({ stuff: p.stuff, wall: p.wall, np: Math.min(p.np, PK.most(p.wall, { basket: p.basket })), basket: p.basket, seam: p.seam, lid: p.lid });
  const same = (a, b) => ['stuff', 'wall', 'np', 'basket', 'seam', 'lid'].every(k => a[k] === b[k]);
  const shelf = S => LENT.concat((S.log && S.log.own) || []), boxOf = (S, id) => shelf(S).find(b => b.id === id) || LENT[0];
  /* every run is worked out once and kept */
  const RUNS = {}, once = (key, f) => { if (RUNS[key]) return RUNS[key]; const k = Object.keys(RUNS); if (k.length > 60) delete RUNS[k[0]]; return (RUNS[key] = f()); };
  const hotRun = b => once('hot' + JSON.stringify(spec(b)), () => BX.run(Object.assign({}, RD.HOT, spec(b), { state: RD.RESTED, hours: 900, stop: 14 })));
  const hotHours = b => hotRun(b).hours;
  const weight = b => once('kg' + JSON.stringify(spec(b)), () => BX.parts(spec(b)));
  const packState = p => p.pk === 'cool' ? 'cool' : { layers: once('rest' + p.on + p.rest, () => RS.run({ on: p.on, minutes: p.rest, room: 30, packs: 4 })).start };
  const OPENS = { 0: 0, 1: 20, 2: 600, 3: 3600 };                     // how long the lid is up at each of three villages, seconds
  const walkOf = (b, p) => once('walk' + JSON.stringify([spec(b), p.pk, p.on, p.rest, p.open]), () => PD.first(Object.assign({}, spec(b), { state: packState(p), open: OPENS[p.open] ? [3, 6, 9].map(at => ({ at, sec: OPENS[p.open] })) : [] })));
  const pairOf = S => { const p = S.p, s = p.pk2 === 'ice' ? RD.RESTED : 'cool'; return once('pair' + JSON.stringify([spec(boxOf(S, p.b1)), spec(boxOf(S, p.b2)), p.road, p.pk2]), () => PD.compare(Object.assign({}, spec(boxOf(S, p.b1)), { state: s, rows: true }), Object.assign({}, spec(boxOf(S, p.b2)), { state: s, rows: true }), p.road)); };
  /* one repair: the hot room again, with sun lamps over the lids (600 W on each square metre) or without them */
  const SUNLAMP = 600, FIXES = ['seams', 'wall', 'packs', 'white'], FIXN = { none: 'nothing', seams: 'seams taped', wall: '1 cm more wall', packs: '2 more packs', white: 'a white lid' };
  const labRun = (b, lamps) => lamps ? once('sun' + JSON.stringify(spec(b)), () => BX.run(Object.assign({}, RD.HOT, spec(b), { sun: SUNLAMP, state: RD.RESTED, hours: 900, stop: 14 }))) : hotRun(b), labHours = (b, lamps) => labRun(b, lamps).hours;
  const fits = (b, k) => k === 'seams' ? b.seam !== 'taped' : k === 'white' ? b.lid !== 'white' : k === 'packs' ? PK.most(b.wall, { basket: b.basket }) >= b.np + 2 : k === 'wall' ? b.wall + 0.01 <= 0.0801 && PK.most(b.wall + 0.01, { basket: b.basket }) >= b.np : true;
  const fixed = (b, k) => k === 'none' || !fits(b, k) ? Object.assign({}, b) : Object.assign({}, b, k === 'seams' ? { seam: 'taped' } : k === 'wall' ? { wall: +(b.wall + 0.01).toFixed(3) } : k === 'packs' ? { np: b.np + 2 } : { lid: 'white' }, { lent: false });
  const repairOf = (b, lamps) => once('fix' + !!lamps + JSON.stringify(spec(b)), () => PD.repair(Object.assign({}, spec(b), { state: RD.RESTED }, lamps ? { sun: SUNLAMP } : {})));
  const rowAt = (rows, t, k) => { k = k || 'h'; let lo = 0, hi = rows.length - 1; if (t >= rows[hi][k]) return rows[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (rows[m][k] <= t) lo = m; else hi = m; } const a = rows[lo], b = rows[hi], f = clamp((t - a[k]) / Math.max(1e-9, b[k] - a[k]), 0, 1), o = {}; Object.keys(a).forEach(q => { o[q] = typeof a[q] === 'number' && typeof b[q] === 'number' ? a[q] + (b[q] - a[q]) * f : a[q]; }); return o; };

  /* the two orders a student may build for: hours in the hot room, kilograms on one back, coins */
  const ORDERS = { near: { h: 15, kg: 8, coins: 30, nm: 'a village one day away' }, far: { h: 30, kg: 8, coins: 40, nm: 'a village two days away' } }, meets = (b, o) => { const W = weight(b), B = ORDERS[o]; return { h: hotHours(b) >= B.h, kg: W.kg.all <= B.kg, coins: W.coins.all <= B.coins }; }, passes = (b, o) => { const m = meets(b, o); return m.h && m.kg && m.coins; };
  const CM = [0.02, 0.04, 0.06, 0.08], fourOf = p => CM.map(w => ({ stuff: p.stuff, wall: w, np: Math.min(p.fit, PK.most(w, { basket: p.basket })), basket: p.basket, seam: 'taped', lid: 'white' }));
  const HOLD = 0.5;                                                  // a breath between the tap and the start: seconds watched
  const START = {}, STEP = {}, DRAW = {};
  function setup(S) {
    const p = S.p; S.ts = 0; S.ta = 0; S.tg = 0; S.done = false; S.held = false; S.shk = 0; S.shake = false; S.rep = null; S.hold = false; S.bin = {}; S.lift = S.carry = S.nope = null; S.edge = null; S.wtWas = false;
    if (!S.log || !S.cam) { S.log = { own: [], hot: {}, coats: [], trays: [], walks: [], roads: [], fixes: [], races: [], put: [0, 2, 3, 5, 8, 11], ord: { lo: -10, hi: 35, sort: {}, seen: false, ok: false } }; BOXOPT.length = LENT.length; }
    S.go = p.auto === 'go'; p.auto = ''; if (START[p.setup]) START[p.setup](S); camAt(S);
  }
  function camAt(S) { const p = S.p, k = [p.setup, p.setup === 'materials' ? p.mv : ''].join(); if (S.cam && S.camFor === k) return; S.cam = Camera({ theta: -Math.PI / 2, phi: 0.25, dist: 1.5, target: [0, 0, 0.1], fov: 0.72 }); S.cam.minDist = 0.2; S.cam.maxDist = 14; S.camFor = k; }
  function step(S, dt) {
    S.ta += dt; if (S.held) return;
    { const R = window.__R; if (S.wtWas && R && !R.wtHeld) { S.wtWas = false; S.go = true; } }      // a guided step that waited for an answer runs by itself once it is revealed
    if (S.go) S.tg += dt; if (!S.go || S.tg < HOLD) return; STEP[S.p.setup](S, dt);
  }
  /* ---- the hot room: a box runs until its warmest bottle has passed 10 °C; 9 seconds to watch, whatever the hours ---- */
  const WATCH = 9;
  STEP.build = (S, dt) => {
    if (S.p.mw === 'four') { const L4 = fourOf(S.p), H4 = Math.max(...L4.map(hotHours)), e4 = H4 * 1.05; S.ts = Math.min(e4, S.ts + dt * e4 / 11); if (S.ts >= H4 && !S.done) { S.done = true; L4.forEach(b => { S.log.hot[JSON.stringify(spec(b))] = hotHours(b); }); S.log.races = (S.log.races || []).filter(r => !(r.stuff === S.p.stuff && r.fit === S.p.fit)).concat([{ stuff: S.p.stuff, fit: S.p.fit, h: L4.map(hotHours), n: L4.map(b => b.np) }]).slice(-5); } return; }
    const b = mine(S.p), H = hotHours(b), end = H * 1.06 + 0.05; S.ts = Math.min(end, S.ts + dt * Math.max(end / WATCH, 0.12));
    if (S.ts >= H && !S.done) { S.done = true; const q = shelf(S).find(x => same(x, b)); S.log.last = q ? q.id : keep(S, b); S.log.hot[JSON.stringify(spec(b))] = H; }
  };
  STEP.test = (S, dt) => { if (S.rep != null) { if (!S.hold) S.rep = Math.min(12, S.rep + dt * (S.rep < 1 ? 0.16 : 1.5)); return; } S.ts = Math.min(12, S.ts + dt * 1.35); if (S.ts >= 12 && S.shake) { S.shk = Math.min(1, S.shk + dt / 2.5); if (S.shk >= 1 && !S.done) { S.done = true; const p = S.p, W = walkOf(boxOf(S, p.box), p), r = W.run, lo = Math.min(...['touch', 'middle', 'lid'].map(k => r.bottles[k].min)); S.log.walks = S.log.walks.concat([{ box: p.box, rest: p.rest, on: p.on, pk: p.pk, min: lo, ans: W.answer, p: { pk: p.pk, on: p.on, rest: p.rest, open: p.open } }]).slice(-12); if (W.answer !== 'none' && !readings(S, r.rows, 12).some(q => q[1] < 0 || q[1] > 10)) S.log.missed = true; } } };
  START.test = S => { S.shk = 0; S.rep = null; S.shake = false; };
  /* a repair the box has already, or has no room for, cannot be given to its twin */
  const noFit = (b, k) => k === 'packs' ? 'No room for 2 more packs in box ' + b.id : k === 'wall' ? 'A thicker wall leaves no room for the packs' : 'Box ' + b.id + ' has ' + (k === 'seams' ? 'taped seams' : 'a white lid') + ' already';
  START.redesign = S => { const p = S.p, b = boxOf(S, p.rbox); if (p.fix !== 'none' && !fits(b, p.fix)) { S.nope = { t: S.ta, text: noFit(b, p.fix) }; p.fix = 'none'; } };
  STEP.redesign = (S, dt) => {
    const p = S.p, b = boxOf(S, p.rbox), n = fixed(b, p.fix), a = labHours(b, p.lamps), c = labHours(n, p.lamps), H = Math.max(a, c), end = H * 1.05; S.ts = Math.min(end, S.ts + dt * end / WATCH);
    if (S.ts >= H && !S.done) { S.done = true; let to = b.id; if (!same(b, n)) { const q = shelf(S).find(x => same(x, n)); to = q ? q.id : keep(S, Object.assign({}, n, { from: b.id })); } S.log.fixes = S.log.fixes.filter(x => !(x.from === b.id && x.fix === p.fix && x.lamps === p.lamps)).concat([{ from: b.id, to, fix: p.fix, a, b: c, lamps: p.lamps }]).slice(-7); S.log.next = to; }
  };
  /* what a repair costs: the stuff, and for a thicker wall the work of cutting a new box as well */
  const CUTTING = 5, fixCost = (b, k) => k === 'none' || !fits(b, k) ? 0 : weight(fixed(b, k)).coins.all - weight(b).coins.all + (k === 'wall' ? CUTTING : 0);
  /* a new box gets the next letter and a place on the shelf; the shelf holds the student's last five */
  const keep = (S, b) => { const L = S.log; L.n = (L.n || 0) + 1; const id = String.fromCharCode(68 + L.n); L.own.push(Object.assign({}, b, { id, lent: false })); BOXOPT.push({ value: id, label: boxLabel(L.own[L.own.length - 1]) }); if (L.own.length > 5) { const i = L.own.findIndex(q => [S.p.box, S.p.rbox, S.p.b1, S.p.b2].indexOf(q.id) < 0); L.own.splice(i < 0 ? 0 : i, 1); } return id; };
  /* every box that has been in the hot room, with its hours */
  const tested = S => S.log ? Object.keys(S.log.hot).map(k => Object.assign(JSON.parse(k), { h: S.log.hot[k] })) : [], kgOf = q => weight({ stuff: q.stuff, wall: q.wall, np: q.packs, basket: q.basket, seam: q.seam, lid: q.lid });

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md) and the unit's apparatus (a3-g6c.js)
     ============================================================ */
  const BG = '#141A24', G3 = () => window.GL3, RUNG = '#FFE0A0';     // RUNG: the colour of a label that names something to pull or tap
  const narrow = g => g.w < 560 || g.w < 640 && g.w < 1.35 * g.h, small = g => !narrow(g) && g.w < 800;
  const waiting = () => { const R = window.__R; return !!(R && (R.wtHeld || R.ask && R.ask.state === 'ask' && R.ask.P)); };
  const green = (g, S, at, id, r) => { G3().handle(g, S, at, id, { r }); const q = G3().at(S, at), c = g.ctx; if (q.ok) { c.save(); c.strokeStyle = '#59D98A'; c.lineWidth = 3; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke(); c.restore(); } };
  /* the release: one green ring. Nothing runs until the student taps it; while a question is open it waits */
  function release(g, S, at, text, o) { const r = (o && o.r) || 14; if (S.done && !waiting()) { const p1 = (o && o.again) || at; G3().handle(g, S, p1, 'again', { r: 13 }); return { at: p1, text: 'tap: change something', side: (o && o.side) || 't', r: 14, colour: RUNG }; }      // after a run one tap brings the rings back
    if (S.go || waiting()) return null; green(g, S, at, 'go', r); return { at, text, side: (o && o.side) || 't', r: r + 1, colour: '#A8F0B8' }; }
  /* ---- two blocks of ice in the hot room, one in a coat; or two cans of hot tea in a cool room ---- */
  const COATK = ['wool', 'foam', 'plastic', 'card', 'metal', 'foil', 'panel'], THIN = { metal: 0.005, foil: 0.0015 }, coatT = p => THIN[p.coat] || p.thick / (p.coat === 'wool' ? p.squash : 1), pullable = p => !THIN[p.coat];
  const coatOpt = p => ({ coat: p.coat, thick: THIN[p.coat] || p.thick, squash: p.coat === 'wool' ? p.squash : 1, prick: p.coat === 'panel' && p.prick, tea: p.tea }), raceOf = p => once('race' + JSON.stringify(coatOpt(p)), () => MT.race(coatOpt(p)));
  const coatName = p => COATS[p.coat] + (p.coat === 'wool' && p.squash > 1 ? ', squashed' : '') + (p.coat === 'panel' && p.prick ? ', pricked' : ''), RMIN = 90;
  STEP.materials = (S, dt) => { if (S.p.mv === 'dive') return; S.ts = Math.min(RMIN, S.ts + dt * RMIN / 9); if (S.ts >= RMIN && !S.done) { S.done = true; const p = S.p, r = raceOf(p), k = [p.tea, coatName(p), pullable(p) ? p.thick : 0].join(); S.log.coats = S.log.coats.filter(q => q.k !== k).concat([{ k, tea: p.tea, coat: p.coat, name: coatName(p), t: pullable(p) ? coatT(p) : null, v: p.tea ? r.coat.teaT : 100 * r.coat.left, bare: p.tea ? r.bare.teaT : 100 * r.bare.left }]).slice(-8); } };
  DRAW.materials = (S, g) => S.p.mv === 'dive' ? intoCoat(S, g) : bench(S, g);
  const AW = Math.PI * 0.047 * 0.047;                               // the measuring glass, 9.4 cm wide inside
  /* the ice melts back evenly on every side: how much has gone from each face when this share is left */
  const meltIn = f => { let a = 0, b = 0.017; for (let i = 0; i < 24; i++) { const x = (a + b) / 2, v = (0.19 - 2 * x) * (0.12 - 2 * x) * (0.034 - 2 * x) / (0.19 * 0.12 * 0.034); if (v > f) a = x; else b = x; } return (a + b) / 2; };
  function bench(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), R = raceOf(p), run = S.go && S.tg > 0.2, X = nar ? 0.165 : 0.215, a = rowAt(R.bare.rows, S.ts, 'min'), b = rowAt(R.coat.rows, S.ts, 'min'), t = coatT(p), zI = p.tea ? 0.06 : 0.291, zC = p.tea ? zI : zI + t + 0.001; S._nar = nar;
    const W = p.tea ? 0.066 : 0.19, HH = p.tea ? 0.115 : 0.12, DP = p.tea ? 0.066 : 0.034;
    const sc = G.scene(S, ['materials', nar, p.tea, p.coat, t.toFixed(4), p.prick].join(), K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: nar ? 0.95 : 1.5, d: 0.8, at: [0, 0.05, 0], top: p.tea ? 'wood' : 'laminate', tint: p.tea ? '#FFFFFF' : '#F2B48C' }); const gl = [], bd = [], th = [], pf = [];
      [-X, X].forEach((x, i) => {
        if (p.tea) { K.box([0.17, 0.17, 0.012], 'wood', { at: [x, 0, 0.006], bevel: 0.003 }); K.cyl(0.0325, 0.115, 'gloss', { at: [x, 0, zI], m: { color: '#2F6B4F', roughness: 0.4 }, seg: 64 }); K.cyl(0.0332, 0.004, 'steel', { at: [x, 0, zI + 0.112], seg: 64 }); K.cyl(0.0332, 0.004, 'steel', { at: [x, 0, zI - 0.001], seg: 64 }); { const pr = K.screen(0.0326 * 2.2, 0.052, { px: 768, lit: false, clear: true, at: [x, 0, zI + 0.056] }); pr.geometry.dispose(); pr.geometry = new T.CylinderGeometry(0.0327, 0.0327, 0.052, 40, 1, true, -1.1, 2.2).rotateX(Math.PI / 2); pr.paint('tea', (c, W1, H1) => { c.fillStyle = '#F3E9CF'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 ' + H1 * 0.52 + 'px "IBM Plex Sans",sans-serif'; c.fillText('TEA', W1 / 2, H1 * 0.46); c.fillRect(W1 * 0.18, H1 * 0.84, W1 * 0.64, H1 * 0.05); c.fillRect(W1 * 0.18, H1 * 0.06, W1 * 0.64, H1 * 0.05); }); } pf.push(K.puffs(9, { at: [x + 0.012, 0, zI + 0.118 + (i ? t : 0)], spread: 0.006, rise: 0.090, size: 0.034, life: 2.6, alpha: 0.95 })); K.cyl(0.0032, 0.150, 'glass', { at: [x + 0.012, 0, zI + 0.05], order: 5 }); K.cyl(0.0012, 0.105, 'plastic', { at: [x + 0.012, 0, zI + 0.052], m: { color: '#D8342A' } }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(c => K.cyl(0.003, zI - 0.012, 'steel', { at: [x + c[0] * 0.02, c[1] * 0.02, 0.012] })); const m = A.meter(K, i ? 'IN THE COAT' : 'BARE', { at: nar ? [x * 0.86, -0.30, 0] : [x + (i ? 0.205 : -0.190), 0.02, 0], w: nar ? 0.20 : 0.18, h: 0.10 }); th.push(m); return; }
        // the ring stand, the wire rack, the funnel, the measuring glass
        const sg = K.group({ at: [x, 0, 0] }); K.box([0.13, 0.13, 0.012], 'castIron', { in: sg, at: [0, 0.02, 0.006], bevel: 0.004 }); K.cyl(0.0045, 0.290, 'chrome', { in: sg, at: [0, 0.085, 0.01] }); K.rod([0, 0.085, 0.280], [0, 0.045, 0.280], 0.004, 'chrome', { in: sg }); const rk = [[-0.13, -0.045], [0.13, -0.045], [0.13, 0.045], [-0.13, 0.045]].map(q => [q[0], q[1], 0.287]); K.tube(rk, 0.0025, 'chrome', { in: sg, closed: true, steps: 80, tension: 0, seg: 8 }); for (let j = -5; j <= 5; j++) K.rod([j * 0.023, -0.045, 0.287], [j * 0.023, 0.045, 0.287], 0.0013, 'chrome', { in: sg });
        K.lathe([[0.007, 0.178], [0.008, 0.210], [0.105, 0.268], [0.107, 0.279], [0.104, 0.279], [0.102, 0.269], [0.005, 0.212], [0.004, 0.178]], 'glass', { in: sg, m: { side: T.DoubleSide, opacity: 0.30 }, seg: 72, order: 5 }); const v = K.beaker(0.047, 0.152, { in: sg, at: [0, 0, 0.013], scale: false }); gl.push(v); const sc2 = K.group({ in: sg, at: [0, 0, 0.013] }); [100, 200, 300, 400, 500, 600, 700].forEach(m => { const z = m * 1e-6 / (AW); K.box([m % 200 ? 0.014 : 0.024, 0.0006, 0.0016], 'plastic', { in: sc2, at: [-0.004, -0.0490, z], m: { color: '#FFFFFF' }, bevel: 0, cast: false }); });
        const zB = i ? zC : zI, ic = K.group({ at: [x, 0, zB] }), geo = new T.RoundedBoxGeometry(0.19, 0.034, 0.12, 14, 0.009), P1 = geo.attributes.position; for (let q = 0; q < P1.count; q++) { const a1 = P1.getX(q), b1 = P1.getY(q), c1 = P1.getZ(q), n1 = 0.0016 * (Math.sin(a1 * 95 + c1 * 60 + i) + Math.sin(c1 * 130 - a1 * 70 + 2 * i)); P1.setXYZ(q, a1 + (Math.abs(a1) > 0.085 ? n1 * Math.sign(a1) : 0), b1 + n1 * 0.55 * Math.sign(b1), c1 + (Math.abs(c1) > 0.05 ? n1 * Math.sign(c1) : 0)); } geo.computeVertexNormals(); const iq = K.mesh(geo, 'glass', { in: ic, order: 3, m: { color: '#D6EEFA', opacity: 0.50, roughness: 0.05, userData: { rim: 1.3 } } });
        const bb1 = K.swarm(420, 0.0010, 'plastic', { in: ic, order: 2, m: { color: '#FFFFFF', transparent: true, opacity: 0.75, roughness: 0.6 }, seg: 8, cast: false }); let nb = 0; for (let q = 0; q < 420; q++) { const s0 = q * 1.618 + i * 57.3, a1 = hsh(s0, 3) * TAU, r1 = Math.pow(hsh(s0 + 0.37, 5), 0.7); bb1.at(nb++, 0.066 * r1 * Math.cos(a1), 0.006 * (hsh(q, 13) - 0.5), 0.034 * r1 * Math.sin(a1), [0.6 + hsh(q, 14), 0.6, 0.8 + 2.6 * hsh(q, 15)]); } bb1.done(nb);
        [[-0.05, 0.4], [0.03, -0.7], [0.062, 1.1]].forEach(([u, an], q) => { const sh = K.mesh(new T.CircleGeometry(0.020 + 0.006 * q, 7), 'plastic', { in: ic, order: 2, at: [u, 0.002, 0.012 * (q - 1)], m: { color: '#FFFFFF', transparent: true, opacity: 0.20, side: T.DoubleSide, depthWrite: false }, cast: false }); sh.rotation.set(1.2 + 0.3 * q, an, 0.4); });
        bd.push({ g: ic, iq, z: zB, bb: bb1 }); { const w = 0.095, h = 0.120, y = 0.017, m1 = { color: '#FFFFFF', transparent: true, opacity: 0.55 }; [[[-w, -y, 0], [w, -y, 0]], [[w, -y, 0], [w, -y, h]], [[w, -y, h], [-w, -y, h]], [[-w, -y, h], [-w, -y, 0]], [[-w, -y, h], [-w, y, h]], [[w, -y, h], [w, y, h]], [[-w, y, h], [w, y, h]]].forEach(q => K.rod([x + q[0][0], q[0][1], zB + q[0][2]], [x + q[1][0], q[1][1], zB + q[1][2]], 0.0007, 'plastic', { m: m1, cast: false })); }
      });
      // the coat round the right one: back, two sides, top and bottom; its front is left out
      const lk = Object.assign({ bumpMap: K.tex.grainBump(), bumpScale: p.coat === 'wool' ? 1.8 : p.coat === 'foam' ? 0.6 : 0.1 }, A.stuffLook(p.coat)), cg = K.group({ at: [X, 0, zC] }), mt = p.coat === 'plastic' ? 'glass' : p.coat === 'foil' || p.coat === 'panel' ? 'steel' : 'foam', lm = p.coat === 'plastic' ? { color: '#CFE6F2', opacity: 0.45 } : lk, sl = (s, at) => K.box(s, mt, { in: cg, at, m: lm, bevel: Math.min(0.004, t * 0.2), order: 4 }), Wo = W + 2 * t, y0 = -DP / 2;
      sl([Wo, t, HH + 2 * t], [0, DP / 2 + t / 2, HH / 2]); [-1, 1].forEach(q => sl([t, DP, HH + 2 * t], [q * (W / 2 + t / 2), 0, HH / 2])); sl([W, DP, t], [0, 0, HH + t / 2]); sl([W, DP, t], [0, 0, -t / 2]); void y0;
      if (p.coat === 'panel') { const dk = { color: '#1B222C', roughness: 1 }, e = 0.0045, g1 = Math.max(0.002, t - 2 * e), yf = -DP / 2 - 0.0006; [-1, 1].forEach(q => K.box([g1, 0.001, HH + 2 * t - 2 * e], 'plastic', { in: cg, at: [q * (W / 2 + t / 2), yf, HH / 2], m: dk, bevel: 0, cast: false })); [HH + t / 2, -t / 2].forEach(z => K.box([W + 2 * t - 2 * e, 0.001, g1], 'plastic', { in: cg, at: [0, yf, z], m: dk, bevel: 0, cast: false })); }
      if (p.coat === 'foil') { const crk = (w, h, o) => { let q = new T.PlaneGeometry(w, h, Math.max(1, Math.round(w / 0.019)), Math.max(1, Math.round(h / 0.017))); const P1 = q.attributes.position; for (let j = 0; j < P1.count; j++) P1.setZ(j, 0.0042 * (hsh(j, 31) - 0.5)); q = q.toNonIndexed(); q.computeVertexNormals(); return K.mesh(q, 'steel', Object.assign({ in: cg, m: { color: '#F4F7FA', roughness: 0.20, metalness: 0.92, side: T.DoubleSide } }, o)); }, R90 = Math.PI / 2, yf = -DP / 2 - 0.002; crk(Wo, HH + 2 * t, { at: [0, DP / 2 - 0.002, HH / 2], rot: [R90, 0, 0] }); crk(Wo + 0.004, DP + 0.006, { at: [0, 0, HH + t + 0.0015] }); [-1, 1].forEach(q => { crk(DP + 0.006, HH + 2 * t, { at: [q * (W / 2 + t + 0.0015), 0, HH / 2], rot: [R90, R90, 0] }); crk(0.013, HH + 0.010, { at: [q * (W / 2 - 0.003), yf, HH / 2], rot: [R90, 0, 0] }); crk(W + 0.010, 0.013, { at: [0, yf - 0.0004, q > 0 ? HH - 0.003 : 0.003], rot: [R90, 0, 0] }); }); }
      if (p.coat === 'wool') { const fz = K.swarm(260, new T.TorusGeometry(0.007, 0.0006, 6, 14, 4.2), 'matt', { in: cg, m: { color: '#D8CBB4', roughness: 1 }, cast: false }), Q = new T.Quaternion(), E = new T.Euler(); let n = 0; for (let i = 0; i < 260; i++) { const s = i % 4, u = hsh(i, 1), v = hsh(i, 2); const at = s === 0 ? [-W / 2 - t * u, -DP / 2 - 0.0005, (HH + 2 * t) * v - t] : s === 1 ? [W / 2 + t * u, -DP / 2 - 0.0005, (HH + 2 * t) * v - t] : s === 2 ? [W * (u - 0.5), -DP / 2 - 0.0005, HH + t * v] : [Wo * (u - 0.5), (DP + t) * (v - 0.5) + t / 2, HH + t + 0.0005]; Q.setFromEuler(E.set(1.57 * (s < 3 ? 1 : 0) + 0.5 * hsh(i, 3), hsh(i, 4), 6 * hsh(i, 5))); fz.at(n++, at[0], at[1], at[2], 0.7 + 0.6 * hsh(i, 6), Q); } fz.done(n); }
      if (p.coat === 'card') [-1, 1].forEach(q => { const n = Math.max(2, Math.round(t / 0.004)); for (let i = 0; i < n; i++) K.box([t / n * 0.35, 0.0008, HH + 2 * t - 0.002], 'matt', { in: cg, at: [q * (W / 2 + t * (i + 0.5) / n), -DP / 2 - 0.0004, HH / 2], m: { color: '#7E5D38' }, bevel: 0, cast: false }); });
      const dr = K.swarm(8, 0.0028, 'liquid', { m: { color: '#A9D8F0', opacity: 0.8 } }), ht = !p.tea ? [A.radiant(K, { at: [0, 0.30, nar ? 0.42 : 0.29], w: nar ? 0.60 : 0.86, h: nar ? 0.14 : 0.20 })] : [], h1 = K.lamp('#FFB98A', 0, { at: [0, -0.5, 0.6] }), kz = p.tea ? 0.10 : 0.405; A.knob(K, { at: [0, p.tea ? 0.0 : 0.12, kz] }); K.cyl(0.006, kz - 0.03, 'chrome', { at: [0, p.tea ? 0.01 : 0.13, 0] }); K.cyl(0.035, 0.008, 'castIron', { at: [0, p.tea ? 0.01 : 0.13, 0] });
      return s => { const RR = raceOf(s.p), on = s.go && s.tg > 0.2, w = clamp(s.tg / HOLD, 0, 1), aa = [rowAt(RR.bare.rows, s.ts, 'min'), rowAt(RR.coat.rows, s.ts, 'min')]; let n = 0; if (s.p.tea) th.forEach((m, i) => { m.show(aa[i].tea.toFixed(0), '°C', '#FFB08A'); pf[i].emit = clamp((aa[i].tea - 45) / 45, 0, 1); pf[i].step(s.ta); }); else bd.forEach((q, i) => { const x = meltIn(Math.max(0.002, aa[i].left)), kz = (0.12 - 2 * x) / 0.12; q.g.scale.set((0.19 - 2 * x) / 0.19, Math.max(0.05, (0.034 - 2 * x) / 0.034), kz); q.g.position.z = q.z + 0.06 * kz; q.bb.count = Math.round(420 * aa[i].left); gl[i].fill(Math.max(0.0008, aa[i].water * 1e-6 / (AW)), '#4FA8DE', 0.62); if (on && s.ts < RMIN) { const rate = i ? 1 - RR.coat.left : 1 - RR.bare.left, T0 = 0.35 / Math.max(0.1, rate), u = (s.tg % T0) / 0.22; if (u < 1) dr.at(n++, i ? X : -X, 0, 0.176 - 0.10 * u * u); } }); dr.done(n); ht.forEach(z => z.set(on ? w : 0)); h1.intensity = !s.p.tea && on ? 0.4 * w : 0; };
    }, { focus: [0, 0, 0.25], radius: 0.55, id: p.tea ? 'tea' : 'ice', frame: p.tea ? [[nar ? -0.28 : -0.50, nar ? -0.34 : -0.08, nar ? -0.05 : -0.04], [nar ? 0.28 : 0.515, 0.05, nar ? 0.30 : 0.29]] : [[nar ? -0.29 : -0.36, -0.08, sm ? -0.06 : -0.03], [nar ? 0.29 : 0.36, 0.05, nar ? 0.57 : sm ? 0.545 : 0.50]], view: { theta: -Math.PI / 2 + (p.tea ? 0 : nar ? 0.14 : 0.18), phi: p.tea ? (nar ? 0.34 : 0.20) : 0.34 } });
    G.draw(g, S, sc, { bg: p.tea ? BG : '#3A2018' }); if (!sc) return; const pw = [X + W / 2 + t, -DP / 2, zC + HH * 0.5], tp = [X + (sm && !p.tea ? 0.055 : 0), -DP / 2, zC + HH + t], ex = p.coat === 'wool' ? 'squash' : p.coat === 'panel' ? 'prick' : null, eat = [X - W * 0.30, -DP / 2, zC - t * 0.5];
    if (!run) { if (pullable(p)) G.handle(g, S, pw, 'thick', { r: 14 }); G.handle(g, S, tp, 'coat', { r: 13 }); if (ex) G.handle(g, S, eat, ex, { r: 12 }); } if (S.done) G.handle(g, S, [X, -DP / 2, zC + HH + t * 0.5], 'dive', { r: 14 });
    const vv = [a, b].map((q, i) => p.tea ? null : { at: [(i ? X : -X) + 0.048, -0.02, 0.013 + q.water * 1e-6 / AW], text: Math.round(q.water / 5) * 5 + ' mL', sub: nar ? null : 'melted', side: 'r', r: 4, colour: '#8FCBFF' });
    G.labels(g, S, [release(g, S, p.tea ? [0, -0.035, 0.10] : [0, 0.085, 0.405], p.tea ? 'tap: start the clock' : nar || sm ? 'tap: heat on' : 'tap: heat the room', { side: 't', again: p.tea ? [0, -0.035, 0.03] : null }), !run && pullable(p) && { at: pw, text: cm(t) + ' thick', sub: nar ? null : 'pull out or in', side: nar ? 'b' : 'r', r: 16, colour: RUNG }, !run && { at: tp, text: COATS[p.coat], sub: nar || sm ? null : 'tap: another coat', side: 't', r: 15, colour: RUNG }, !run && ex && { at: eat, text: ex === 'squash' ? (p.squash > 1 ? 'let it go' : 'squash it') : p.prick ? 'seal it again' : 'prick a hole', side: 'b', r: 14, colour: RUNG }, S.done && { at: [X, -DP / 2, zC + HH + t * 0.5], text: 'look inside the coat', side: nar ? 0.9 : 't', r: 16, colour: RUNG }].concat(run ? vv : [], S.done && !p.tea ? [[-X, zI, R.bare.left], [X, zC, R.coat.left]].map(([x, z, f], i) => ({ at: [x + 0.09, -0.01, z + 0.035], text: nar && i ? null : (nar ? '' : 'now ') + (100 * (0.034 - 2 * meltIn(f))).toFixed(1) + ' cm thick', sub: nar ? null : 'it was 3.4 cm', side: i ? 'r' : 'b', r: 6 })) : []));
    const M = 5 * Math.round(S.ts / 5), tt = M < 60 ? M + ' min' : Math.floor(M / 60) + ' h' + (M % 60 ? ' ' + M % 60 + ' min' : ''); K0.header(g, !run ? (p.tea ? 'Two cans of hot tea, one in a coat' : 'Two blocks of ice, one in a coat') : S.done ? (p.tea ? 'After 1½ h: bare ' + f0(R.bare.teaT) + ' °C, in the coat ' + f0(R.coat.teaT) + ' °C' : 'Ice left, out of 100: bare ' + f0(100 * R.bare.left) + ', in the coat ' + f0(100 * R.coat.left)) : 'After ' + tt, p.tea ? 'both start at 90 °C, in a room at 30 °C · the front of the coat is left out' : 'both start with 710 g of ice, in dry air at 43 °C' + (nar ? '' : ' · the front of the coat is left out'));
  }
  /* inside the coat: warm side left, ice side right, air particles in whatever room the stuff leaves them */
  function intoCoat(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), HX = nar ? 0.30 : 0.52, HZ = nar ? 0.36 : 0.26, dense = p.coat === 'wool' ? p.squash : 1; S._nar = nar;
    const sc = G.scene(S, ['dive', nar, p.coat, p.squash, p.prick, p.tea].join(), K => {
      const T = K.T; K.fluid('#3A3E52', '#1A1F30', { r: 8 }); K.box([0.03, 0.5, HZ * 2.4], 'plastic', { at: [-HX - 0.05, 0.1, 0], m: { color: '#FF8A4A', emissive: '#FF5A1E', emissiveIntensity: 0.6 } }); if (p.tea) K.box([0.05, 0.5, HZ * 2.4], 'plastic', { at: [HX + 0.06, 0.1, 0], m: { color: '#7FA0B8', roughness: 0.7 } }); else K.box([0.05, 0.5, HZ * 2.4], 'glass', { at: [HX + 0.06, 0.1, 0], m: { color: '#CFE9F8', opacity: 0.85, roughness: 0.2 } }); const cells = [], c = p.coat;
      if (c === 'wool') { const n = 16 * dense; for (let i = 0; i < n; i++) { const P = [], z0 = (hsh(i, 1) - 0.5) * 2.2 * HZ, x0 = (hsh(i, 2) - 0.5) * 2 * HX, y0 = 0.22 * hsh(i, 3), an = 3.14 * hsh(i, 4); for (let j = -4; j <= 4; j++) { const s = j * 0.14; P.push([clamp(x0 + s * Math.cos(an) + 0.05 * Math.sin(j * 1.3 + i), -HX, HX), y0 + 0.05 * Math.sin(j + i * 2), z0 + s * Math.sin(an) + 0.05 * Math.cos(j * 1.1 + i * 3)]); } K.tube(P, 0.011 + 0.006 * hsh(i, 5), 'matt', { m: { color: ['#D9C9AC', '#C6B28F', '#E6DAC2'][i % 3], roughness: 0.95 }, steps: 70, seg: 14 }); } }
      if (c === 'foam') { const r = 0.095, dx = r * 1.72; let q = 0; for (let ix = 0; ix * dx < 2 * HX + r; ix++) for (let iz = 0; iz * dx * 0.88 < 2 * HZ + 2 * r; iz++) { const x = -HX + ix * dx + (iz % 2 ? dx / 2 : 0), z = -HZ - r * 0.5 + iz * dx * 0.88; if (Math.abs(x) > HX) continue; cells.push([x, 0.05, z, r * 0.80]); K.sphere(r * (0.96 + 0.08 * hsh(q++, 3)), 'glass', { at: [x, 0.05, z], order: 4, m: { color: '#F4F8FA', opacity: 0.20, userData: { rim: 1.6 } }, seg: 40 }); } }
      if (c === 'card') [-0.75, -0.25, 0.25, 0.75].forEach((u, i) => { const x = u * HX; [-1, 1].forEach(q => K.box([0.010, 0.4, HZ * 2.2], 'matt', { at: [x + q * HX * 0.235, 0.12, 0], m: { color: '#B98F5E', roughness: 1 }, bevel: 0 })); const P = []; for (let j = 0; j <= 40; j++) P.push([x + HX * 0.21 * Math.sin(j * 0.7 + i), -0.06, -HZ * 1.1 + HZ * 2.2 * j / 40]); [0, 0.1, 0.2].forEach(y => K.tube(P.map(q => [q[0], q[1] + y, q[2]]), 0.007, 'matt', { m: { color: '#A67C4C' }, steps: 160, seg: 8 })); });
      const solid = c === 'plastic' || c === 'metal' || c === 'foil', N0 = solid ? 700 : 0, nb = K.swarm(Math.max(1, N0), 0.021, 'plastic', { m: { color: '#FFFFFF', roughness: 0.4 }, cast: false }), L0 = []; if (solid) { const w = c === 'foil' ? 0.10 : HX; for (let ix = -40; ix <= 40; ix++) for (let iz = -20; iz <= 20; iz++) { const x = ix * 0.040 + (iz % 2 ? 0.020 : 0), z = iz * 0.036; if (Math.abs(x) <= w && Math.abs(z) <= HZ * 1.1 && L0.length < N0) L0.push([x + (c === 'plastic' ? 0.008 * (hsh(ix, iz) - 0.5) : 0), 0.05, z + (c === 'plastic' ? 0.008 * (hsh(iz, ix) - 0.5) : 0)]); } }
      if (c === 'panel') [-1, 1].forEach(q => K.box([0.022, 0.5, HZ * 2.2], 'steel', { at: [q * (HX - 0.02), 0.1, 0], m: { roughness: 0.25 }, bevel: 0 }));
      const nA = solid ? (c === 'foil' ? 90 : 0) : c === 'panel' ? (p.prick ? 60 : 3) : Math.round(170 / (c === 'wool' ? 1 + 0.4 * (dense - 1) : 1)), air = K.swarm(Math.max(1, nA), 0.0095, 'plastic', { m: { color: '#FFFFFF', roughness: 0.35 }, cast: false }), A0 = []; for (let i = 0; i < nA; i++) { if (c === 'foam') { const q = cells[i % cells.length]; A0.push({ c: q, x: q[0], z: q[2], vx: (hsh(i, 1) - 0.5) * 0.5, vz: (hsh(i, 2) - 0.5) * 0.5, y: -0.02 + 0.05 * hsh(i, 5) }); } else { const x = c === 'foil' ? (i % 2 ? 1 : -1) * (0.14 + (HX - 0.16) * hsh(i, 1)) : (hsh(i, 1) - 0.5) * 1.86 * HX, z = (hsh(i, 2) - 0.5) * 2 * HZ; A0.push({ x, z, hx: x, hz: z, vx: (hsh(i, 3) - 0.5) * 0.5, vz: (hsh(i, 4) - 0.5) * 0.5, y: -0.06 + 0.10 * hsh(i, 5), free: c === 'panel' }); } }
      const thru = c === 'metal' || c === 'foil', nE = thru ? 130 : 0, el = K.swarm(Math.max(1, nE), 0.0058, 'plastic', { m: { color: '#FFF3A0', emissive: '#FFD84A', emissiveIntensity: 0.9 }, cast: false }), we = c === 'foil' ? 0.10 : HX, E0 = Array.from({ length: nE }, (_, i) => ({ x: (hsh(i, 21) - 0.5) * 2 * we, z: (hsh(i, 22) - 0.5) * 2 * HZ, v: (hsh(i, 23) > 0.5 ? 1 : -1) * (0.9 + 0.9 * hsh(i, 24)), w: (hsh(i, 25) - 0.5) * 0.8 })), one = p.tea ? '#E89A6A' : '#7C93C8';
      const nR = c === 'foil' ? 30 : 0, ray = K.swarm(Math.max(1, nR), new T.CapsuleGeometry(0.0045, 0.045, 6, 12).rotateZ(Math.PI / 2), 'plastic', { m: { color: '#FF9A5A', emissive: '#FF6A22', emissiveIntensity: 1.2 }, cast: false }), rq = [-1, 1].map(q => new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), q * 0.20));      // the glow of the warm wall, nearly all of it thrown back
      let last = 0; const hue = x => { const u = clamp((HX - x) / (2 * HX), 0, 1); return ['#5FA8FF', '#7DB4F5', '#B9BEDD', '#F0B48A', '#FF8A4A'][Math.min(4, Math.floor(u * 5))]; };
      return s => { const now = s.ta, dt = clamp(now - last, 0, 0.05); last = now; for (let i = 0; i < nR; i++) { const u = (now * 0.30 + hsh(i, 41)) % 1, a = u < 0.5 ? u * 2 : 2 - 2 * u, x0 = -HX + 0.06, x = x0 + (-0.125 - x0) * a, z0 = (hsh(i, 42) - 0.5) * 1.9 * HZ, sg = i % 2 ? 1 : -1; ray.at(i, x, -0.05, z0 + sg * 0.42 * (HX - 0.15) * (u - 0.5), 1, rq[(u < 0.5) === (sg > 0) ? 0 : 1]); } ray.done(nR); A0.forEach((q, i) => { const kv = 0.35 + 1.75 * clamp((HX - q.x) / (2 * HX), 0, 1); q.x += q.vx * dt * kv; q.z += q.vz * dt * kv; if (q.c) { const dx = q.x - q.c[0], dz = q.z - q.c[2], d = Math.hypot(dx, dz), R = q.c[3]; if (d > R) { const nx = dx / d, nz = dz / d, vn = q.vx * nx + q.vz * nz; if (vn > 0) { q.vx -= 2 * vn * nx; q.vz -= 2 * vn * nz; } q.x = q.c[0] + nx * R; q.z = q.c[2] + nz * R; } } else { const lx = q.free ? 9 : 0.085 / (c === 'wool' ? 1 : 1); if (Math.abs(q.x - q.hx) > lx) { q.vx = -Math.sign(q.x - q.hx) * Math.abs(q.vx); } if (Math.abs(q.z - q.hz) > lx) q.vz = -Math.sign(q.z - q.hz) * Math.abs(q.vz); if (Math.abs(q.x) > HX - 0.045) { q.vx = -Math.sign(q.x) * Math.abs(q.vx); q.x = Math.sign(q.x) * (HX - 0.045); } if (Math.abs(q.z) > HZ * 1.05) q.vz = -Math.sign(q.z) * Math.abs(q.vz); } air.at(i, q.x, q.y, q.z, 1); air.tint(i, hue(q.x)); }); air.done(A0.length); L0.forEach((q, i) => { const a = 0.0045 * (0.4 + 0.6 * (HX - q[0]) / (2 * HX)); nb.at(i, q[0] + a * Math.sin(now * 23 + i * 7.1), q[1], q[2] + a * Math.sin(now * 19 + i * 3.7), 1); nb.tint(i, thru ? one : hue(q[0])); }); nb.done(L0.length); E0.forEach((q, i) => { q.x += q.v * dt; q.z += q.w * dt; if (Math.abs(q.x) > we) { q.v = -Math.sign(q.x) * Math.abs(q.v); q.x = Math.sign(q.x) * we; } if (Math.abs(q.z) > HZ) q.w = -Math.sign(q.z) * Math.abs(q.w); el.at(i, q.x, 0.008, q.z, 1); }); el.done(nE); };
    }, { focus: [0, 0, 0], radius: 0.7, env: 0.7, light: [-0.2, -1.1, 0.7], frame: [[-HX - 0.07, -0.05, -HZ], [HX + 0.08, 0.1, HZ * 0.94]], view: { theta: -Math.PI / 2, phi: 0.05 } });
    G.draw(g, S, sc, { bg: '#1A1F30' }); if (!sc) return; const bk = [HX * 0.78, -0.08, -HZ * 0.86]; G.handle(g, S, bk, 'dive', { r: 14 }); const w = { wool: dense > 1 ? 'fibres pressed together: less room for air' : 'fibres: the air between them can hardly wander', foam: 'bubbles: each keeps its own air', card: 'paper walls with air in the waves', plastic: 'the foam’s own plastic, without the bubbles', metal: 'metal: tiny fast bits carry the energy right across', foil: 'shiny: it sends the glow of the warm wall back', panel: p.prick ? 'the hole let air in, and it wanders freely' : 'almost nothing between the two walls' }[p.coat];
    G.labels(g, S, [{ at: [-HX - 0.035, -0.12, HZ * 0.6], text: p.tea ? 'tea side' : 'warm side', side: 'r', r: 4, colour: '#FFB08A' }, { at: [HX + 0.04, -0.12, HZ * 0.6], text: p.tea ? 'room side' : 'ice side', side: 'l', r: 4, colour: '#8FCBFF' }, p.coat === 'foil' && { at: [-HX * 0.62, -0.08, -HZ * 0.80], text: 'glow, sent back', side: 'r', r: 4, colour: '#FFB08A' }, { at: bk, text: 'back to the bench', side: 'l', r: 15, colour: RUNG }]);
    K0.header(g, Cap(w), (p.coat === 'metal' ? 'one colour: the metal is equally warm from side to side' : 'orange moves a lot, blue little') + (nar ? '' : ' · a model: far fewer particles than real, and far too big'));
  }
  /* ---- a steel block with twelve holes, each kept at its own temperature, and six bottles ---- */
  const HOLES = DF.HOLES, KINDN = { needle: 'needle kind', polio: 'polio drops' }, trayOf = S => DF.tray({ kind: S.p.kind, places: S.log.put.map(i => HOLES[i]), days: S.p.days }), dayW = d => d + (d === 1 ? ' day' : ' days'), DAYS = [1, 7, 14, 28, 60];
  START.define = S => { S.shk = 0; S.shake = false; S.bin = {}; S.tray = null; S.judged = null; };
  STEP.define = (S, dt) => { if (S.p.dv === 'order') return; S.ts = Math.min(1, S.ts + dt / 4.5); if (S.ts >= 1 && S.shake) S.shk = Math.min(1, S.shk + dt / 2.5); };
  /* the student has thrown some bottles away: is it right? */
  const judge = S => { const t = trayOf(S), by = i => DF.bottle(S.p.kind, HOLES[S.log.put[i]], S.p.days); S.judged = [0, 1, 2, 3, 4, 5].filter(i => !!S.bin[i] === !by(i).good).length; S.tray = t; S.done = true; S.log.trays = S.log.trays.filter(q => !(q.kind === S.p.kind && q.days === S.p.days && q.b.map(x => x.T).join() === t.bottles.map(x => x.T).join())).concat([{ kind: S.p.kind, days: S.p.days, b: t.bottles, ans: t.answer }]).slice(-12); };
  /* after the days are over the six bottles stand side by side on a rack, coldest first, close to the eye */
  const RKY = nar => nar ? -0.30 : -0.24, rackX = (S, i) => { const L1 = S.log.put.map((h, j) => [h, j]).sort((a, b) => a[0] - b[0]), r = L1.findIndex(q => q[1] === i); return (r - 2.5) * 0.060; };
  const holeAt = (i, nar) => nar ? [(i % 6 - 2.5) * 0.078, i < 6 ? 0.055 : -0.075, i < 6 ? 0.205 : 0.070] : [(i - 5.5) * 0.084, 0, 0.075];
  DRAW.define = (S, g) => S.p.dv === 'order' ? orderBoard(S, g) : tray(S, g);
  function tray(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), run = S.go && S.tg > 0.2, put = S.log.put, out = (S.shk || 0) >= 1; S._nar = nar;
    const sc = G.scene(S, ['define', nar].join(), K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: nar ? 0.8 : 1.65, d: 0.7, at: [0, 0.03, 0], top: 'wood' }); const nums = [], txt = i => (HOLES[i] < 0 ? '−' : '') + Math.abs(HOLES[i]);
      const mk = (x0, x1, y, z, L1) => { const w = x1 - x0; K.box([w, 0.095, z], 'aluminium', { at: [(x0 + x1) / 2, y, z / 2], bevel: 0.004, m: { roughness: 0.42 } }); const s = K.screen(w * 0.985, 0.036, { at: [(x0 + x1) / 2, y - 0.0484, z - 0.026], rot: [Math.PI / 2, 0, 0], px: 2048 }); nums.push(s); s.paint('t', (c, W, H) => { c.fillStyle = '#0B1512'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#7CF0B0'; c.font = '700 ' + H * 0.80 + 'px "IBM Plex Sans",sans-serif'; L1.forEach((i, j) => c.fillText(txt(i), W * (j + 0.5) / L1.length, H * 0.54)); }); L1.forEach(i => { const q = holeAt(i, nar); K.cyl(0.0185, 0.0012, 'rubber', { at: [q[0], q[1], z + 0.0002], m: { color: '#10151C' }, seg: 48, bevel: 0 }); K.lathe([[0.0185, 0], [0.0215, 0], [0.0215, 0.0012], [0.0185, 0.0012]], 'chrome', { at: [q[0], q[1], z], seg: 48 }); }); };
      if (nar) { mk(-0.24, 0.24, 0.055, 0.205, [0, 1, 2, 3, 4, 5]); mk(-0.24, 0.24, -0.075, 0.070, [6, 7, 8, 9, 10, 11]); } else mk(-0.505, 0.505, 0, 0.075, HOLES.map((_, i) => i));
      const fr = K.swarm(130, new T.IcosahedronGeometry(0.0022, 0), 'matt', { m: { color: '#F4FAFF' }, cast: false }); let n = 0; for (let i = 0; i < 130; i++) { const h = Math.floor(3 * Math.pow(hsh(i, 1), 1.3)), q = holeAt(h, nar), a = hsh(i, 2) * TAU, r = 0.021 + 0.017 * hsh(i, 3); fr.at(n++, q[0] + r * Math.cos(a), clamp(q[1] + r * Math.sin(a), q[1] - 0.044, q[1] + 0.044), q[2] + 0.001, 0.5 + hsh(i, 4)); } fr.done(n);
      const rk = K.group({ at: [0, RKY(nar), 0] }), vs = [0, 1, 2, 3, 4, 5].map(() => A.vial(K, { s: 2.5 })), clip = vs.map(() => K.lathe([[0.0125, 0], [0.0175, 0], [0.0175, 0.010], [0.0125, 0.010]], 'plastic', { m: { color: '#D8392E', roughness: 0.4 }, seg: 40 })), cv = K.group(); const cb = nar ? [[0.50, 0.105, 0.115, 0.055, 0.205], [0.50, 0.105, 0.115, -0.075, 0.070]] : [[1.03, 0.115, 0.115, 0, 0.075]]; cb.forEach(q => { K.box([q[0], q[1], q[2]], 'glass', { in: cv, at: [0, q[3], q[4] + q[2] / 2 + 0.002], order: 6, m: { color: '#DDEBF2', opacity: 0.10, userData: { rim: 0.9 } }, bevel: 0.006 }); if (!nar || q[3] > 0) K.tube([[-0.05, q[3], q[4] + q[2] + 0.002], [-0.045, q[3], q[4] + q[2] + 0.020], [0.045, q[3], q[4] + q[2] + 0.020], [0.05, q[3], q[4] + q[2] + 0.002]], 0.004, 'chrome', { in: cv, steps: 40, tension: 0.2 }); });
      K.box([0.385, 0.075, 0.012], 'wood', { in: rk, at: [0, 0, 0.034], bevel: 0.003, m: { color: '#C99A63' } }); [-1, 1].forEach(q => K.box([0.014, 0.070, 0.030], 'wood', { in: rk, at: [q * 0.17, 0, 0.014], bevel: 0.002 })); K.box([0.385, 0.005, 0.026], 'plastic', { in: rk, at: [0, -0.040, 0.030], m: { color: '#171B22' }, bevel: 0.001 }); const rt = K.screen(0.375, 0.022, { in: rk, at: [0, -0.0432, 0.030], rot: [Math.PI / 2, 0, 0], px: 2048 }); const rx = nar ? 0.268 : 0.545, rh = nar ? 0.475 : 0.30; [-1, 1].forEach(q => { K.cyl(0.005, rh, 'chrome', { at: [q * rx, 0, 0] }); K.cyl(0.018, 0.008, 'castIron', { at: [q * rx, 0, 0] }); K.box([0.030, 0.014, 0.016], 'steel', { in: cv, at: [q * (rx - 0.008), 0, nar ? 0.295 : 0.180], bevel: 0.003 }); }); const cal = K.group({ at: nar ? [0.165, -0.315, 0] : [0.62, 0.0, 0] }); K.box([0.13, 0.05, 0.012], 'wood', { in: cal, at: [0, 0.01, 0.006], bevel: 0.003 }); const pg = K.screen(0.115, 0.080, { in: cal, at: [0, 0.0, 0.053], rot: [Math.PI / 2 - 0.2, 0, 0], px: 512, lit: false }); K.box([0.118, 0.006, 0.083], 'paper', { in: cal, at: [0, 0.0045, 0.053], rot: [-0.2, 0, 0], bevel: 0 });
      return s => { const on = s.go && s.tg > 0.2, u = s.ts, sh = s.shk || 0, mv = s.shake ? ease(clamp(sh * 3.2, 0, 1)) : 0, up = !on ? 1 : clamp(1 - s.tg / HOLD, 0, 1) + (s.shake ? clamp(sh * 6, 0, 1) : 0), d = s.p.days * u; cv.position.z = (nar ? 0.15 : 0.105) * Math.min(1, up); rk.visible = !!s.shake; cal.visible = !(nar && s.shake); nums.forEach(z => { z.visible = !s.shake; }); rt.paint(s.log.put.join(), (c, W, H) => { c.fillStyle = '#0B1512'; c.fillRect(0, 0, W, H); c.fillStyle = '#7CF0B0'; c.font = '700 ' + H * 0.80 + 'px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; s.log.put.slice().sort((a, b) => a - b).forEach((h, r) => c.fillText(txt(h) + ' °C', W * (0.5 + (r - 2.5) * 0.060 / 0.375), H * 0.54)); });
        s.log.put.forEach((h, i) => { const Q = s.lift && s.lift.i === i ? s.lift.at : holeAt(h, nar), b = DF.bottle(s.p.kind, HOLES[h], Math.max(0.001, d)), hi = DF.hoursToIce(HOLES[h]), ice = on && hi != null && d * 24 >= hi, nd = s.p.kind === 'needle', j = sh > 0.34 && sh < 0.62 ? Math.sin(sh * 230) : 0, sk = clamp((sh - 0.62) / 0.38, 0, 1), bin = 0, P0 = [Q[0], Q[1], Q[2] - (s.lift && s.lift.i === i ? -0.02 : 0.020)], P1 = [rackX(s, i), RKY(nar) + 0.075 * bin, 0.041 - 0.038 * bin]; vs[i].position.set(lerpN(P0[0], P1[0], mv) + 0.006 * j, lerpN(P0[1], P1[1], mv), lerpN(P0[2], P1[2], mv) + 0.09 * Math.sin(Math.PI * mv) + (j ? 0.014 : 0)); vs[i].rotation.y = 0.2 * j; vs[i].set({ dark: on ? b.dark : 0, ice: ice && sh < 0.2, flakes: nd && ice && sh >= 0.2, clear: nd && ice && sh >= 0.62 ? sk : null, pink: !nd }); clip[i].visible = !!(s.bin && s.bin[i]); clip[i].position.set(vs[i].position.x, vs[i].position.y, vs[i].position.z + 0.0665); }); pg.paint([s.p.days, on ? Math.round(d * 4) : 0].join(), (c, W, H) => { c.fillStyle = '#FBF6EA'; c.fillRect(0, 0, W, H); c.fillStyle = '#C2412E'; c.fillRect(0, 0, W, H * 0.24); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#FFF'; c.font = '700 ' + H * 0.17 + 'px "IBM Plex Sans",sans-serif'; c.fillText(on ? 'DAY' : 'LEAVE FOR', W / 2, H * 0.13); c.fillStyle = '#1D2733'; c.font = '700 ' + H * 0.50 + 'px "IBM Plex Sans",sans-serif'; c.fillText(on ? String(s.p.days === 1 ? (d < 1 ? 1 : 1) : Math.max(1, Math.ceil(d))) : String(s.p.days), W / 2, H * 0.54); c.font = '600 ' + H * 0.15 + 'px "IBM Plex Sans",sans-serif'; c.fillText(on ? (s.p.days === 1 ? Math.round(d * 24) + ' of 24 hours' : 'of ' + s.p.days) : s.p.days === 1 ? 'day' : 'days', W / 2, H * 0.87); }); };
    }, { focus: [0, 0, 0.07], radius: nar ? 0.4 : 0.62, id: 'tray', refit: true, frame: nar ? [[-0.255, -0.35, -0.06], [0.255, 0.06, 0.50]] : [[-0.52, -0.07, sm ? -0.06 : -0.03], [0.70, 0.03, 0.32]], view: { theta: -Math.PI / 2, phi: nar ? 0.42 : 0.33 } });
    const held = run && S.ts >= 1, on2 = held && S.shake, ky = RKY(nar); if (sc) { sc.w0 = sc.w0 || sc.o.frame; sc.o.frame = on2 ? [[-0.20, ky - 0.05, -0.045], [0.20, ky, 0.165]] : sc.w0; }
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const bt = i => { if (on2) return [rackX(S, i), ky - 0.046, nar ? 0.002 : 0.010]; const q = S.lift && S.lift.i === i ? S.lift.at : holeAt(put[i], nar); return [q[0], q[1] - 0.012, q[2] + 0.064]; }, tp = i => [rackX(S, i), ky, 0.126], cl = nar ? [0.165, -0.33, 0.055] : [0.62, -0.015, 0.075];
    const R = trayOf(S), end = S.done, by = i => DF.bottle(p.kind, HOLES[put[i]], p.days), sk = nar ? [0, 0.05, S.go ? 0.340 : 0.490] : [0, -0.01, S.go ? 0.207 : 0.312], ck = [0, ky - 0.05, -0.030], nx = [-0.115, ky - 0.05, -0.030], ag = [0.095, ky - 0.05, -0.030];
    if (!run) { put.forEach((h, i) => G.handle(g, S, bt(i), 'b' + i, { r: nar ? 13 : 14 })); G.handle(g, S, cl, 'days', { r: 13 }); } if (held && !S.shake) green(g, S, sk, 'shake', 14); if (on2 && out && !end) { put.forEach((h, i) => G.handle(g, S, bt(i), 'b' + i, { r: 12 })); green(g, S, ck, 'check', 13); } if (end) G.handle(g, S, nx, 'order', { r: 13 });
    G.labels(g, S, [release(g, S, sk, nar ? 'tap: cover on' : 'tap: cover on, wait ' + dayW(p.days), { side: end ? (nar ? 'b' : 'r') : nar ? 'r' : 't', again: ag }), !run && { at: cl, text: dayW(p.days), sub: nar ? null : 'tap: longer', side: 'b', r: 15, colour: RUNG }, held && !S.shake && { at: sk, text: 'tap: shake all six', side: nar ? 'r' : 't', r: 16, colour: '#A8F0B8' }, on2 && out && !end && { at: ck, text: 'tap: check my choice', side: 'r', r: 15, colour: '#A8F0B8' }, end && { at: nx, text: nar ? 'the order' : 'write the order for a box', side: 'l', r: 15, colour: RUNG }].concat(end ? put.map((h, i) => nar && by(i).good ? null : ({ at: tp(i), text: by(i).good ? 'good' : by(i).frost ? (by(i).heat ? 'both' : 'it froze') : nar ? 'warm' : 'too warm', side: 't', r: 3, colour: by(i).good ? '#7CF0B0' : '#FF9A8A' })).filter(Boolean) : on2 && out ? put.map((h, i) => S.bin[i] ? { at: tp(i), text: 'out', side: 't', r: 3, colour: '#FFB08A' } : null).filter(Boolean) : []));
    const bad = R.bottles.filter(b => !b.good).length; K0.header(g, !run ? 'Six bottles of ' + GOOD + ', ' + (p.kind === 'needle' ? 'the needle kind' : 'polio drops') : end ? (bad ? bad + ' of your six are spoiled' : 'All six are still good') + ': you got ' + (S.judged === 6 ? 'all six' : S.judged + ' of 6') + ' right' : held ? (!S.shake ? 'Out they come' : out ? 'Which would you throw away?' : 'Shaking…') : p.days === 1 ? 'Hour ' + Math.round(24 * S.ts) + ' of 24' : 'Day ' + Math.max(1, Math.ceil(p.days * S.ts)) + ' of ' + p.days, !run ? 'twelve holes, each at its own temperature in °C · drag the bottles' : p.kind === 'polio' ? (nar ? 'square as dark as its ring: too much warmth' : 'the pale square darkens with warmth: as dark as its ring means too much' + (on2 ? ' · frozen drops melt again and do them no harm' : '')) : on2 ? (nar ? 'flakes: frost · square as dark as its ring: warmth' : 'flakes and clear water: it was frozen · a square as dark as its ring: too much warmth') : 'the pale square darkens with warmth' + (nar ? '' : ': as dark as its ring means too much'));
  }
  /* ---- the order for a box: two limits on a thermometer, and five lines to sort ---- */
  const LINES = [{ k: 'cold', s: o => 'two temperature limits', t: o => 'Keep the bottles between two limits', c: 'crit' }, { k: 'hours', s: o => 'cold for ' + ORDERS[o].h + ' h', t: o => 'Stay cold ' + ORDERS[o].h + ' h at 43 °C', c: 'crit' }, { k: 'kg', s: o => 'at most ' + ORDERS[o].kg + ' kg', t: o => 'Weigh no more than ' + ORDERS[o].kg + ' kg', c: 'cons' }, { k: 'coins', s: o => 'at most ' + ORDERS[o].coins + ' coins', t: o => 'Cost no more than ' + ORDERS[o].coins + ' coins', c: 'cons' }, { k: 'size', s: o => 'at most 32 cm wide', t: o => 'Be no wider than 32 cm', c: 'cons' }];
  const TMIN = -20, TMAX = 50;
  /* what the student's own bottles of the needle kind say about the two limits */
  const limitCheck = S => { const o = S.log.ord, B = {}, no = say => ({ ok: false, say }); S.log.trays.forEach(t => { if (t.kind === 'needle') t.b.forEach(b => { B[b.T] = b.good && B[b.T] !== 'cold' && B[b.T] !== 'hot' ? 'ok' : b.frost ? 'cold' : b.heat ? 'hot' : B[b.T]; }); }); const T = k => Object.keys(B).filter(t => B[t] === k).map(Number), ok = T('ok'), cold = T('cold').filter(t => t >= o.lo), hot = T('hot').filter(t => t <= o.hi);
    const cAll = T('cold'), hAll = T('hot'), loG = Math.min(...ok), hiG = Math.max(...ok); if (!Object.keys(B).length) return no('Test the needle kind first: this order is for it'); if (!ok.length) return no('None of your bottles stayed good. Test some more'); if (cold.length) return no('Your bottle at ' + deg(Math.max(...cold)) + ' froze: raise the lower limit'); if (hot.length) return no('Your bottle at ' + deg(Math.min(...hot)) + ' spoiled: lower the upper limit'); if (o.lo > loG) return no('Your bottle at ' + deg(loG) + ' was good: the lower limit is too strict'); if (o.hi < hiG) return no('Your bottle at ' + deg(hiG) + ' was good: the upper limit is too strict'); if (o.hi > hiG && !hAll.length) return no('You tested nothing above ' + deg(hiG) + ': who knows what happens there?'); if (o.lo < loG && !cAll.length) return no('You tested nothing below ' + deg(loG) + ': who knows what happens there?'); return { ok: true, say: '' }; };
  const checkOrder = S => { const o = S.log.ord, c = limitCheck(S), wrong = LINES.filter(l => o.sort[l.k] !== l.c); o.seen = true; o.ok = c.ok && !wrong.length; o.say = !c.ok ? c.say : wrong.length ? (wrong.length === 1 ? 'One line' : wrong.length + ' lines') + ' in the wrong place' : 'The order is written'; S.ostep = c.ok ? 'lines' : 'limits'; if (o.ok) S.log.orderDone = true; };
  function orderBoard(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), o = S.log.ord, md = nar ? S.ostep || 'limits' : 'all', sL = md !== 'lines', sT = md !== 'limits', W = nar ? 0.60 : 0.98, H = nar ? 0.60 : 0.50, EO = { at: [0, 0.06, 0], w: W, h: H, z: 0.05, lean: 0.10, px: nar ? 1400 : 2000 }; S._nar = nar;
    const tv = T => (nar ? 0.20 : 0.12) + (nar ? 0.66 : 0.70) * (T - TMIN) / (TMAX - TMIN), rowV = i => nar ? 0.74 - i * 0.135 : 0.68 - i * 0.120, tx = nar ? 0.16 : 0.12, cX = nar ? [0.64, 0.86] : [0.745, 0.915];
    const paint = (x, w, h, s) => { const md1 = nar ? s.ostep || 'limits' : 'all', sL = md1 !== 'lines', sT = md1 !== 'limits'; const P = s.p, q = s.log.ord, X = u => u * w, Y = v => (1 - v) * h, F1 = (n, b) => (b || 600) + ' ' + n + 'px "IBM Plex Sans",sans-serif', u0 = nar ? h * 0.056 : h * 0.062; x.fillStyle = '#FBF6EA'; x.fillRect(0, 0, w, h); x.fillStyle = '#1D2733'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = F1(u0 * 1.12, 700); x.fillText('Order for a cold box: ' + ORDERS[P.order].nm, X(0.03), Y(0.955), X(0.94));
      // the thermometer with the student's own bottles
      if (sL) { const a = Y(tv(TMIN)), b = Y(tv(TMAX)); x.fillStyle = 'rgba(124,190,150,.35)'; x.fillRect(X(tx - 0.035), Y(tv(q.hi)), X(nar ? 0.60 : 0.215), Y(tv(q.lo)) - Y(tv(q.hi))); x.fillStyle = '#C2412E'; x.beginPath(); x.roundRect(X(tx) - w * 0.006, Y(tv(20)), w * 0.012, a - Y(tv(20)), 8); x.fill(); x.strokeStyle = '#8B95A3'; x.lineWidth = 3; x.beginPath(); x.roundRect(X(tx) - w * 0.012, b - 6, w * 0.024, a - b + 12, 12); x.stroke(); x.fillStyle = '#3A4654'; x.textAlign = 'right'; x.font = F1(u0 * 0.78); for (let T = -20; T <= 50; T += 10) { x.fillRect(X(tx) - w * 0.024, Y(tv(T)) - 1.5, w * 0.012, 3); x.fillText((T < 0 ? '−' : '') + Math.abs(T), X(tx) - w * 0.030, Y(tv(T))); }
      const B = {}; s.log.trays.forEach(t => { if (t.kind === 'needle') t.b.forEach(z => { B[z.T] = z.good && (!B[z.T] || B[z.T] === 'ok') ? 'ok' : 'bad'; }); }); Object.keys(B).forEach(T => { x.fillStyle = B[T] === 'ok' ? '#2E9E62' : '#D8392E'; x.beginPath(); x.arc(X(tx) + w * 0.034, Y(tv(+T)), u0 * 0.32, 0, 6.3); x.fill(); }); x.textAlign = 'left'; x.font = F1(u0 * 0.72, 500); x.fillStyle = '#5A6675'; if (!Object.keys(B).length) { x.fillText('no needle-kind bottles yet', X(tx) + w * 0.03, Y(tv(47)), X(nar ? 0.6 : 0.22)); } [['lo', q.lo], ['hi', q.hi]].forEach(([k, T]) => { x.fillStyle = '#17324F'; x.fillRect(X(tx) - w * 0.014, Y(tv(T)) - 2.5, X(nar ? 0.60 : 0.215), 5); x.font = F1(u0 * 0.74, 700); x.fillText((k === 'lo' ? 'never below ' : 'never above ') + deg(T), X(tx) + w * 0.055, Y(tv(T)) + (k === 'lo' ? 1 : -1) * u0 * 0.52, X(nar ? 0.48 : 0.142)); });
      if (q.ok) { x.fillStyle = '#8A2BB0'; x.beginPath(); x.roundRect(X(tx) + w * 0.018, Y(tv(10)), w * 0.010, Y(tv(0)) - Y(tv(10)), 4); x.fill(); x.font = F1(u0 * 0.80, 700); x.textAlign = 'left'; x.fillText('▮ the real rule: 0 to 10 °C', X(0.03), Y(tv(TMIN)) + u0 * 0.95, X(nar ? 0.62 : 0.24)); } }
      // the lines to sort
      if (sT) { const x0 = nar ? 0.03 : 0.415; x.font = F1(u0 * 0.74, 700); x.fillStyle = '#5A6675'; x.textAlign = 'center'; const hy = nar ? 0.855 : 0.830; x.fillText('criterion', X(cX[0]), Y(hy)); x.fillText('constraint', X(cX[1]), Y(hy)); if (!nar) { x.font = F1(u0 * 0.58, 500); x.fillText('what it must do', X(cX[0]), Y(hy) + u0 * 0.72); x.fillText('what limits you', X(cX[1]), Y(hy) + u0 * 0.72); }
      LINES.forEach((l, i) => { const y = Y(rowV(i)), v = q.sort[l.k], good = v === l.c; x.strokeStyle = '#D5CDBB'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(x0), y + h * (nar ? 0.066 : 0.060)); x.lineTo(X(0.98), y + h * (nar ? 0.066 : 0.060)); x.stroke(); x.textAlign = 'left'; x.fillStyle = '#1D2733'; x.font = F1(u0 * 0.86); x.fillText((nar ? l.s : l.t)(P.order), X(x0), y, X(cX[0] - 0.055 - x0)); ['crit', 'cons'].forEach((c, j) => { const cx = X(cX[j]), r = u0 * 0.42; x.strokeStyle = '#3A4654'; x.lineWidth = 3; x.strokeRect(cx - r, y - r, 2 * r, 2 * r); if (v === c) { x.strokeStyle = !q.seen ? '#17324F' : good ? '#2E9E62' : '#D8392E'; x.lineWidth = 8; x.beginPath(); if (q.seen && !good) { x.moveTo(cx - r * 0.7, y - r * 0.7); x.lineTo(cx + r * 0.7, y + r * 0.7); x.moveTo(cx + r * 0.7, y - r * 0.7); x.lineTo(cx - r * 0.7, y + r * 0.7); } else { x.moveTo(cx - r * 0.75, y); x.lineTo(cx - r * 0.1, y + r * 0.65); x.lineTo(cx + r * 0.95, y - r * 0.9); } x.stroke(); } }); }); } };
    const sc = G.scene(S, ['order', nar].join(), K => { const A = window.A3_6C; K.lab({ w: nar ? 0.8 : 1.5, d: 0.7, at: [0, 0.10, 0], top: 'wood' }); const e = A.easel(K, EO); [0, 1, 2].forEach(i => { const v = A.vial(K, { at: [(nar ? 0.17 : 0.40) + i * 0.045, -0.10 - (i % 2) * 0.03, 0], s: 1.6 }); v.set({ flakes: i === 1, clear: i === 1 ? 1 : null, dark: 0.1 }); }); return s => { const q = s.log.ord; e.paint(JSON.stringify([q, s.p.order, s.log.trays.length, nar, s.ostep]), (x, w, h) => paint(x, w, h, s)); }; }, { focus: [0, 0, 0.3], radius: 0.6, id: 'order', frame: nar ? [[-0.31, 0.0, -0.05], [0.31, 0.06, 0.66]] : [[-0.51, -0.06, sm ? -0.02 : 0.02], [0.51, 0.06, 0.575]], view: { theta: -Math.PI / 2, phi: 0.12 } });
    G.draw(g, S, sc, { bg: BG }); if (!sc) return; const at = (u, v) => { const L = [(u - 0.5) * W, v * H], a = 0.10; return [L[0], 0.06 + L[1] * Math.sin(a), 0.05 + L[1] * Math.cos(a)]; };
    const hx = nar ? 0.80 : 0.362, hx2 = hx, bOK = nar ? [0.42, 0.035] : [0.52, 0.045], bRd = nar ? [0.72, 0.035] : [0.80, 0.045], bBk = nar ? [0.07, 0.035] : [0.34, 0.045]; S._ob = { at, tv, hx }; if (sL) { G.handle(g, S, at(hx, tv(o.lo)), 'lo', { r: 13 }); G.handle(g, S, at(hx2, tv(o.hi)), 'hi', { r: 13 }); } if (sT) LINES.forEach((l, i) => ['crit', 'cons'].forEach((c, j) => { if (o.sort[l.k] !== c || !o.seen) G.handle(g, S, at(cX[j], rowV(i)), 'line:' + l.k + ':' + c, { r: 12 }); })); if (!o.ok && sT) green(g, S, at(...bOK), 'checkOrder', 13); if (nar && (o.ok || !sT)) G.handle(g, S, at(...bOK), 'ostep', { r: 13 }); G.handle(g, S, at(...bRd), 'orderRoad', { r: 12 }); G.handle(g, S, at(...bBk), 'tray', { r: 12 });
    G.labels(g, S, [nar && (o.ok || !sT) && { at: at(...bOK), text: sT ? 'the limits' : 'next: the lines', side: 'b', r: 15, colour: RUNG }, !o.ok && sT && { at: at(...bOK), text: 'check it', side: 'b', r: 15, colour: '#A8F0B8' }, { at: at(...bRd), text: p.order === 'far' ? 'far village' : 'near village', side: 'b', r: 14, colour: RUNG }, { at: at(...bBk), text: 'bottles', side: 'b', r: 14, colour: RUNG }]);
    K0.header(g, o.seen && o.say ? o.say : 'What must the box do, and what limits you?', o.ok ? nar ? 'the real rule is stricter: warm days add up' : 'your bottles allow up to ' + deg(o.hi) + '; the real rule is stricter, because all the warm days of a bottle add up' : nar ? (sT ? 'tick one box for each line' : 'drag the two limits to fit your own bottles') : 'drag the two limits so that they fit your own bottles · tick one box for each line');
  }
  /* ---- four boxes in the hot room, or the student's own on the bench ---- */
  const lookBox = (K, A, b, o) => A.coldBox(K, Object.assign({ wall: b.wall, stuff: b.stuff, taped: b.seam === 'taped', lid: b.lid, basket: b.basket, slots: PK.slots(b.wall, { basket: b.basket }) }, o));
  const boxKey = b => [b.stuff, b.wall, b.basket, b.seam, b.lid].join(), rowOf = (R, h) => rowAt(R.rows, Math.min(h, R.rows[R.rows.length - 1].h)), warmest = a => Math.max(a.middle, a.lid, a.side, a.touch == null ? -99 : a.touch);
  /* the hot room: warm walls, a steel floor and a radiant heater at the back */
  const hotRoom = (K, A, w, d, z) => { const lab = K.lab({ w, d, at: [0, 0.05, z || 0], top: 'laminate', tint: '#F2B48C', cabinet: '#7A4A38' }); return lab; };
  const inFront = b => Math.max(0, b.np - PK.slots(b.wall, { basket: b.basket }).filter(q => q.side !== 'S').length);      // packs that stand where the front wall is left out
  const packWord = n => n + (n === 1 ? ' pack' : ' packs');
  DRAW.build = (S, g) => S.p.mw === 'four' ? four(S, g) : own(S, g);
  function four(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), L4 = fourOf(p), run = S.go && S.tg > 0.2, at4 = nar ? [[-0.20, 0, 0.47], [0.20, 0, 0.47], [-0.20, 0, 0], [0.20, 0, 0]] : [[-0.585, 0, 0], [-0.195, 0, 0], [0.195, 0, 0], [0.585, 0, 0]]; S._nar = nar;
    const sc = G.scene(S, ['four', nar, p.stuff, p.basket].join(), K => {
      const A = window.A3_6C; hotRoom(K, A, nar ? 1.1 : 1.9, 0.9, 0); if (nar) { K.box([0.86, 0.36, 0.012], 'steel', { at: [0, 0, 0.462], bevel: 0.003 }); [[-0.42, -0.17], [0.42, -0.17], [-0.42, 0.17], [0.42, 0.17]].forEach(q => K.cyl(0.008, 0.82, 'chrome', { at: [q[0], q[1], 0] })); }
      const bx = L4.map((b, i) => lookBox(K, A, b, { at: at4[i], hang: nar && i > 1 ? false : undefined })), fl = at4.map(q => A.flag(K, { at: [q[0] + (nar && q[0] < 0 ? -0.14 : 0.13), q[1] + 0.08, q[2] + 0.32], h: nar ? 0.075 : 0.11 })), tg = at4.map(q => A.tag(K, { at: [q[0], -0.166, q[2] + (nar ? 0.290 : 0.288)], w: nar ? 0.24 : 0.22, h: nar ? 0.056 : 0.052 })), rd = nar ? [] : [-0.42, 0.42].map(x => A.radiant(K, { at: [x, 0.36, 0.30], w: 0.62, h: 0.20 })), kn = A.knob(K, { at: nar ? [0, -0.17, 0.845] : [0, 0.33, 0.445] }), kr = nar ? K.rod([-0.42, -0.17, 0.80], [0.42, -0.17, 0.80], 0.006, 'chrome') : K.rod([0, 0.35, 0.0], [0, 0.35, 0.42], 0.007, 'chrome'), h1 = K.lamp('#FF7A2E', 0, { at: [0.6, -0.6, 0.8] }), h2 = K.lamp('#FF6A22', 0, { at: [-0.7, -0.5, 0.7] });
      return s => { const L = fourOf(s.p), on = s.go && s.tg > 0.2, w = clamp(s.tg / HOLD, 0, 1); L.forEach((b, i) => { const H = hotHours(b), a = rowOf(hotRun(b), s.ts); bx[i].lid(on ? 1 - ease(w) : nar ? 0.42 : 0.55); bx[i].packs(on ? 1 - a.ice : RD.RESTED.melted, b.np, 0); fl[i].visible = on && s.ts >= H; tg[i].show([cm(b.wall) + (on && s.ts >= H ? ': ' + hrs(H) : ', ' + packWord(b.np))], on && s.ts >= H ? '#B3231A' : '#1D2733'); }); rd.forEach(r => r.set(on ? w : 0)); h1.intensity = on ? 0.5 * w : 0; h2.intensity = on ? 0.4 * w : 0; };
    }, { focus: [0, 0, nar ? 0.4 : 0.2], radius: nar ? 0.7 : 0.95, id: 'four', frame: nar ? [[-0.39, -0.17, -0.22], [0.39, 0.1, 1.0]] : [[-0.76, -0.17, sm ? -0.10 : -0.06], [0.76, 0.1, 0.50]], view: { theta: -Math.PI / 2, phi: nar ? 0.16 : 0.24 } });
    G.draw(g, S, sc, { bg: '#3A2018' }); if (!sc) return; const pk = nar ? [0, -0.22, -0.02] : [0, -0.20, 0.02], fillAll = p.fit >= 18; if (!run) G.handle(g, S, pk, 'fit', { r: 14 });
    G.labels(g, S, [release(g, S, nar ? [0, -0.205, 0.845] : [0, 0.295, 0.445], nar ? 'tap: lids on, heat on' : 'tap: lids on, heat on', { side: 't' }), !run && { at: pk, text: fillAll ? 'as many packs as fit' : packWord(p.fit) + ' each, if they fit', sub: nar ? null : 'pull left or right', side: 'b', r: 16, colour: RUNG }]);
    const ans = fourAns(p), top = L4.reduce((a, b) => hotHours(b) > hotHours(a) ? b : a);
    K0.header(g, !run ? 'Same outside, four walls of ' + WALLS[p.stuff] : S.done ? (ans === 'same' ? 'No real difference between the best two: ' : cm(top.wall) + ' lasted longest: ') + hrs(hotHours(top)) : 'After ' + hrs(Math.max(0.05, S.ts)) + ' in the hot room', !run ? 'every box is 32 cm each way outside · each lid reaches down to the packs' : 'flag up: the warmest bottle has passed 10 °C' + (nar ? '' : ' · front walls and front packs are left out'));
  }
  function own(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), b = mine(p), H = hotHours(b), run = S.go && S.tg > 0.2, most = PK.most(p.wall, { basket: p.basket }), W = weight(b), cx = nar ? 0 : -0.14; S._nar = nar;
    const sc = G.scene(S, ['own', nar, sm, boxKey(b)].join(), K => {
      const A = window.A3_6C; hotRoom(K, A, nar ? 1.0 : 1.9, 0.95, 0); const rd = A.radiant(K, { at: [cx, 0.38, nar ? 0.34 : 0.26], w: nar ? 0.62 : 0.80, h: 0.20 }); K.box([0.36, 0.36, 0.022], 'steel', { at: [cx, 0, 0.018], bevel: 0.006 }); [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]].forEach(q => K.cyl(0.012, 0.008, 'rubber', { at: [cx + q[0], q[1], 0] })); const cb = lookBox(K, A, b, { at: [cx, 0, 0.029] });
      const px = nar ? 0.27 : -0.56, py = nar ? -0.25 : -0.16, pile = []; K.box([nar ? 0.13 : 0.25, 0.20, 0.008], 'wood', { at: [px + (nar ? 0.01 : 0.052), py - 0.0, 0.004], bevel: 0.002 }); for (let i = 0; i < 6; i++) { const k = K.group({ at: [px + (i % 2) * (nar ? 0.02 : 0.105), py + 0.08 + (nar ? (i % 2) * 0.012 : 0), 0.018 + (nar ? i : Math.floor(i / 2)) * 0.035], rot: [-Math.PI / 2, 0, 0] }); A.icePack(K, { in: k }); k.position.y += 0; pile.push(k); if (nar && i > 2) k.visible = false; }
      const tape = K.group({ at: [nar ? -0.29 : 0.17, nar ? -0.10 : -0.20, 0.0] }); K.lathe([[0.026, 0], [0.047, 0], [0.047, 0.024], [0.026, 0.024]], 'plastic', { in: tape, m: { color: '#E08A2E', roughness: 0.55 }, seg: 64 }); K.lathe([[0.023, 0], [0.026, 0], [0.026, 0.024], [0.023, 0.024]], 'paper', { in: tape, m: { color: '#C7A777' }, seg: 64 });
      const m1 = A.meter(K, 'WARMEST BOTTLE', { at: nar ? [-0.155, -0.36, 0] : [0.27, 0.10, 0], rot: [0, 0, nar ? 0 : -0.10], w: nar ? 0.25 : 0.24, h: nar ? 0.125 : 0.130 }), m2 = A.meter(K, 'ON THE SCALE', { at: nar ? [0.130, -0.36, 0] : [0.54, 0.04, 0], rot: [0, 0, nar ? 0 : -0.15], w: nar ? 0.25 : 0.24, h: nar ? 0.125 : 0.130 }), fl = A.flag(K, { at: [cx + 0.13, 0.08, 0.349], h: 0.11 }), h1 = K.lamp('#FF7A2E', 0, { at: [0.5, -0.5, 0.7] }), h2 = K.lamp('#FF5A1E', 0, { at: [-0.6, -0.2, 0.6] });
      return s => { const q = mine(s.p), on = s.go && s.tg > 0.2, w = clamp(s.tg / HOLD, 0, 1), a = rowOf(hotRun(q), s.ts), Wt = weight(q), T = on ? warmest(a) : 5; cb.lid(on ? 1 - ease(w) : 0.72); cb.packs(on ? 1 - a.ice : RD.RESTED.melted, q.np, 0); { const left = Math.min(nar ? 3 : 6, PK.most(q.wall, { basket: q.basket }) - q.np); pile.forEach((k, i) => { k.visible = i < left; }); } rd.set(on ? w : 0); h1.intensity = on ? 0.55 * w : 0; h2.intensity = on ? 0.40 * w : 0; m1.show(deg1(T).replace(' °C', ''), '°C', T > 10 ? '#FF8A6A' : '#7CF0B0', on ? hrs(Math.max(0.02, s.ts)) + ' in the hot room' : 'packed at 5 °C'); m2.show(Wt.kg.all.toFixed(1), 'kg', Wt.kg.all > ORDERS[p.order].kg ? '#FF8A6A' : '#7CF0B0', Wt.kg.all > 8 ? 'too heavy: 8 at most' : '8 kg at most'); fl.visible = on && s.ts >= hotHours(q); };
    }, { focus: [0, 0, 0.18], radius: 0.65, id: 'own', frame: nar ? [[-0.33, -0.40, -0.05], [0.33, 0.1, 0.53]] : [[-0.66, -0.20, sm ? -0.07 : -0.05], [0.66, 0.1, 0.52]], view: { theta: -Math.PI / 2 + (nar ? 0 : 0.10), phi: nar ? 0.34 : 0.27 } });
    G.draw(g, S, sc, { bg: '#3A2018' }); if (!sc) return; const IN = 0.32 - 2 * p.wall, wl = [cx - IN / 2, -0.16, nar ? 0.21 : 0.225], pp = nar ? [0.28, -0.27, 0.11] : [-0.51, -0.24, 0.09], tp = nar ? [-0.29, -0.13, 0.03] : [0.17, -0.23, 0.03];
    if (!run) { G.handle(g, S, wl, 'wall', { r: 14 }); G.handle(g, S, pp, 'packs', { r: 13 }); G.handle(g, S, tp, 'tape', { r: 12 }); }
    G.labels(g, S, [release(g, S, [cx, 0, 0.50], nar ? 'tap: into the hot room' : 'tap: shut it, into the hot room', { side: S.done ? (nar ? 't' : 'b') : nar ? 't' : 'r', again: nar ? [-0.29, -0.13, 0.03] : [0.17, -0.23, 0.03] }), !run && { at: wl, text: nar ? cm(p.wall) : cm(p.wall) + ' of ' + WALLS[p.stuff], sub: nar ? null : 'pull the wall', side: 'l', r: 16 + (G.at(S, [cx, -0.16, 0.2]).x - G.at(S, [cx - p.wall, -0.16, 0.2]).x), colour: RUNG }, !run && { at: pp, text: packWord(b.np) + ' in', sub: nar ? null : b.np >= most ? 'no more will fit' : 'pull up: more, down: fewer', side: 'b', r: 15, colour: RUNG }, !run && { at: tp, text: p.seam === 'taped' ? 'seams taped' : 'seams not taped', side: nar ? 't' : 'b', r: 14, colour: RUNG }]);
    const m = meets(b, p.order), bad = [!m.h && 'too few hours', !m.kg && 'too heavy', !m.coins && 'too dear'].filter(Boolean); K0.header(g, !run ? 'Your box: ' + cm(p.wall) + ' of ' + WALLS[p.stuff] + ', ' + packWord(b.np) + ', ' + W.coins.all + ' coins' : S.ts >= H ? 'Above 10 °C after ' + hrs(H) + (bad.length ? ': ' + bad.join(', ') : ': it passes the order') : 'In the hot room for ' + hrs(Math.max(0.05, S.ts)), 'the order: ' + ORDERS[p.order].h + ' h at 43 °C, at most 8 kg, at most ' + ORDERS[p.order].coins + ' coins' + (inFront(b) ? ' · ' + inFront(b) + ' more in front, not drawn' : nar ? '' : ' · for ' + ORDERS[p.order].nm));
  }
  /* ---- twelve hours on the road. The box is shut while it walks: all the student has is what the thermometer writes down. In the evening the bottles are
     shaken. Only then may the day be played again from inside, half as eyes see it, half as a thermal camera sees it ---- */
  const FACE = { touch: 'against a pack', middle: 'in the middle', lid: 'under the lid' }, ONNAME = { blanket: 'a folded blanket', wood: 'a wooden board', metal: 'a thick metal plate', tub: 'a tub of water' }, ONS = ['blanket', 'wood', 'metal', 'tub'];
  const clock = h => { const m = Math.round((6 + h) * 12) * 5 % 1440; return String(Math.floor(m / 60)) + ':' + String(m % 60).padStart(2, '0'); };
  const icy = (r, k, h) => r.bottles[k].froze != null && r.bottles[k].froze <= h, warmed = (r, k, h) => r.bottles[k].warmAt != null && r.bottles[k].warmAt <= h, KS = ['touch', 'middle', 'lid'];
  const rested = p => once('rest' + p.on + p.rest, () => RS.run({ on: p.on, minutes: p.rest, room: 30, packs: 4 }));
  const packSays = p => { const m = rested(p).melted; return m >= 0.995 ? 'all water now' : m >= RS.RATTLE ? 'it rattles' : 'solid'; };
  /* how far the heat sticker has gone after h hours: the same rule as on the steel block */
  const sticker = (rows, k, h) => { let s = 0; for (let i = 1; i < rows.length && rows[i].h <= h; i++) s += (rows[i].h - rows[i - 1].h) / 24 / DF.daysTo('needle', rows[i][k]); return s; };
  const everyWord = p => p.step < 0.5 ? '10 minutes' : p.step < 2 ? 'hour' : '4 hours', lastRead = (S, rows) => { const s = S.p.step, h = Math.floor(Math.min(S.ts, 12) / s + 1e-6) * s; return { h, T: rowAt(rows, h)[S.p.place] }; };
  /* the thermal camera's own colour scale, whole even when the picture is only half thermal */
  const irScale = (g, lo, hi) => { const w = Math.min(270, g.w - 24), x = g.w - w - 12, y = ((window.KITMS && window.KITMS.HDR) || 52) + 6, c = g.ctx; c.save(); c.fillStyle = 'rgb(9,13,23)'; c.beginPath(); c.roundRect(x, y, w, 30, 7); c.fill(); for (let i = 0; i < w - 20; i++) { c.fillStyle = '#' + G3().irColour(i / (w - 20)).getHexString(); c.fillRect(x + 10 + i, y + 6, 1.5, 7); } c.fillStyle = '#E7EDFB'; c.font = '600 11px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; [['left', 0], ['center', 0.5], ['right', 1]].forEach(([al, u]) => { const v = lo + (hi - lo) * u; c.textAlign = al; c.fillText((v < 0 ? '−' : '') + Math.abs(v).toFixed(0) + ' °C', x + 10 + (w - 20) * u, y + 21.5); }); c.restore(); };
  const TILE = 12, dunes = (x, y) => { const f = clamp((Math.abs(x) - 1.2) / 3.4, 0, 1), s = f * f * (3 - 2 * f), k = TAU / TILE; return s * (0.42 + 0.26 * Math.sin(y * k * 2 + x * 0.8) + 0.18 * Math.sin(y * k * 3 - x * 0.7 + 1)) + 0.0035 * Math.sin(y * k * 70) * Math.sin(x * 41); };
  DRAW.test = (S, g) => S.rep != null ? inside(S, g) : outside(S, g);
  /* the land: tiles that repeat along the road, with a village in each; .at(d) lets the walker be d metres further on */
  function desert(K, A, cx, parts) {
    const T = K.T, tiles = K.group({ at: [cx, 0, 0] }), all = [], hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), mix = (a, b, f) => a.map((w, k) => w + (b[k] - w) * f), css = c => '#' + c.map(w => Math.round(clamp(w, 0, 255)).toString(16).padStart(2, '0')).join(''), C = ['#D8B07A', '#C99C68', '#B58F63', '#EBD6AE'].map(hex); [-1, 0, 1, 2].forEach(q => { const t = K.group({ in: tiles, at: [0, q * TILE, 0] });
      const land = K.terrain(20, TILE, 170, 100, (u, v) => dunes((u - 0.5) * 20, (v - 0.5) * TILE), (u, v, z, s) => { const x = (u - 0.5) * 20, rd = clamp((0.62 - Math.abs(x - 0.06 * Math.sin((v - 0.5) * TAU * 2))) / 0.20, 0, 1); return css(mix(mix(mix(C[0], C[1], clamp(s * 14, 0, 1)), C[2], 0.5 * hsh(Math.floor(u * 170), Math.floor(v * 100))), C[3], rd)); }, { in: t }); all.push(land);
      const st1 = K.swarm(90, new T.IcosahedronGeometry(1, 1), 'matt', { in: t, m: { color: '#A98C6C', roughness: 1 } }); let n = 0; for (let i = 0; i < 90; i++) { const x = (hsh(i, 1) - 0.5) * 9, y = (hsh(i, 2) - 0.5) * TILE, k = 0.012 + 0.05 * hsh(i, 3) * hsh(i, 4); if (Math.abs(x) < 0.75) continue; st1.at(n++, x, y, dunes(x, y), [k, k * 0.8, k * 0.55]); } st1.done(n); all.push(st1);
      [[-3.6, 3.0, 1.7], [3.5, 4.4, 1.9], [-5.2, 5.6, 1.6], [5.4, 1.4, 1.8], [-6.6, 1.0, 1.7]].forEach((h, i) => all.push(A.house(K, { in: t, at: [h[0], h[1], dunes(h[0], h[1]) - 0.10], w: h[2], colour: ['#D9B98C', '#E2C79F', '#CFA979', '#DDBE93', '#D2B083'][i], rot: [0, 0, h[0] > 0 ? -0.35 : 0.35] }))); });
    const rock = A.brickWall(K, { at: [cx, 0.02, 0], w: 0.78, d: 0.44, h: 0.084 }); parts.push(rock); const far = A.farDunes(K, { r: 13, h: 2.0, colour: '#CFA56F' }); all.push(far); all.push(K.mesh(new T.CircleGeometry(16, 48), 'matt', { at: [0, 0, -0.08], m: { color: '#D0A872', roughness: 1 }, cast: false }));
    return { at: d => { tiles.position.y = -(((d % TILE) + TILE) % TILE); }, wall: v => { rock.visible = v; }, temp: T1 => { all.forEach(m => { m.userData.temp = T1; }); parts.forEach(m => { m.userData.temp = T1 - 2; }); } };
  }
  /* the wooden carrying frame with its two straps; the box stands on its shelf */
  const carryFrame = (K, o) => { const f = K.group(o); K.box([0.38, 0.36, 0.014], 'wood', { in: f, at: [0, 0, -0.008], bevel: 0.003 }); [-1, 1].forEach(q => { K.cyl(0.009, 0.46, 'wood', { in: f, at: [q * 0.180, 0.178, -0.002] }); K.tube([[q * 0.10, 0.185, 0.40], [q * 0.13, 0.27, 0.38], [q * 0.15, 0.32, 0.20], [q * 0.14, 0.24, 0.03], [q * 0.13, 0.186, 0.02]], 0.011, 'rubber', { in: f, m: { color: '#7A3B26' }, steps: 40 }); }); [0.12, 0.40].forEach(z => K.rod([-0.18, 0.178, z], [0.18, 0.178, z], 0.007, 'wood', { in: f })); return f; };
  const onWord = p => p.on === 'tub' ? 'in ' + ONNAME.tub : 'on ' + ONNAME[p.on];
  /* the three stops: when, and how long the lid is up (h). Walked hours at h o'clock: the stops do not count */
  const STOPS = [3, 6, 9], stopAt = (p, h) => p.open ? STOPS.find(t => h >= t && h < t + Math.max(0.28, OPENS[p.open] / 3600)) : null, walked = (p, h) => p.open ? h - STOPS.reduce((a, t) => a + clamp(h - t, 0, Math.max(0.28, OPENS[p.open] / 3600)), 0) : h;
  const strip = (b, p) => 'lid up ' + { 0: '', 1: '20 s', 2: '10 min', 3: '1 h' }[p.open] + ' at three villages';
  function outside(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), b = boxOf(S, p.box), W = walkOf(b, p), run = S.go && S.tg > 0.2, r = rowOf(W.run, S.ts), cx = nar ? 0 : 0.10, bz = 0.10, eve = S.ts >= 12; S._nar = nar;
    const sc = G.scene(S, ['out', nar, boxKey(b), b.id, p.on].join(), K => {
      const A = window.A3_6C, T = K.T, sky = K.sky({ r: 40, elevation: 16, azimuth: 95, haze: 0.8 }), parts = [], land = desert(K, A, cx, parts), fr = carryFrame(K, { at: [cx, 0, bz] }), cb = lookBox(K, A, b, { in: fr, feature: true, letter: b.id, hang: false }), wk = A.walker(K, { in: fr }), sb = A.shutBox(K, { in: fr, letter: b.id, lid: b.lid, taped: b.seam === 'taped' }), lg = K.group({ in: fr, at: [0.075, -0.166, 0.052] });
      K.box([0.150, 0.012, 0.070], 'plastic', { in: lg, m: { color: '#E9E6DE', roughness: 0.5 }, bevel: 0.005 }); const ls = K.screen(0.138, 0.058, { in: lg, at: [0, -0.0066, 0], rot: [Math.PI / 2, 0, 0], px: 512 });
      const rx = nar ? 0 : -0.56, ry = nar ? -0.46 : -0.16, re = K.group({ at: [rx, ry, 0.012] }), rt = { blanket: 0.045, wood: 0.022, metal: 0.018, tub: 0.090 }[p.on]; if (p.on === 'blanket') [0, 1, 2].forEach(i => K.box([0.30 - i * 0.008, 0.21 - i * 0.006, 0.0145], 'matt', { in: re, at: [0, 0, 0.0075 + i * 0.015], bevel: 0.006, m: { color: ['#A8432F', '#B64B34', '#C2543A'][i], roughness: 1, bumpMap: K.tex.grainBump(), bumpScale: 1.2 } })); if (p.on === 'wood') K.box([0.31, 0.22, 0.020], 'wood', { in: re, at: [0, 0, 0.010], bevel: 0.003 }); if (p.on === 'metal') K.box([0.31, 0.22, 0.016], 'aluminium', { in: re, at: [0, 0, 0.008], bevel: 0.002, m: { roughness: 0.28 } });
      if (p.on === 'tub') { K.lathe([[0, 0], [0.150, 0], [0.165, 0.010], [0.180, 0.060], [0.187, 0.062], [0.175, 0.058], [0.158, 0.012], [0, 0.006]], 'plastic', { in: re, m: { color: '#3E9C8F', roughness: 0.35, side: T.DoubleSide }, seg: 72 }); K.cyl(0.170, 0.040, 'liquid', { in: re, at: [0, 0, 0.008], bevel: 0, order: 5, m: { color: '#A9DDF0', opacity: 0.26 }, seg: 72 }); }
      const pk = [-1, 1].map(q => { const k = A.icePack(K, { in: re, at: [q * 0.058, -0.080, (p.on === 'tub' ? 0.022 : rt) + 0.018], rot: [-Math.PI / 2, 0, 0] }); k.position.set(q * 0.058, -0.080, (p.on === 'tub' ? 0.022 : rt) + 0.018); return k; });
      const ev = K.group({ at: [cx, -0.235, 0.0] }), ez = 0.070, evb = KS.map((k, i) => { K.cyl(0.021, 0.004, 'wood', { in: ev, at: [(i - 1) * 0.062, 0, ez - 0.003] }); return A.vial(K, { in: ev, at: [(i - 1) * 0.062, 0, ez + 0.001], s: 1.5 }); }); K.box([0.22, 0.075, 0.008], 'wood', { in: ev, at: [0, 0, ez - 0.007], bevel: 0.002, m: { color: '#C99A63' } }); [-1, 1].forEach(q => K.box([0.012, 0.070, ez], 'wood', { in: ev, at: [q * 0.095, 0, (ez - 0.010) / 2], bevel: 0.002, m: { color: '#B98A56' } })); let sun = null;
      return s => {
        const q = s.p, on = s.go && s.tg > 0.2, w = clamp(s.tg / HOLD, 0, 1), Z = walkOf(boxOf(s, q.box), q).run, h = Math.min(12, s.ts), rr = rested(q), el = 13 + 59 * Math.sin(Math.PI * clamp(h / 12, 0, 1)), az = 95 + 170 * h / 12; if (sun !== h) { sky.sun(el, az); sun = h; }
        const wa = on && h < 12, hw = walked(q, h), up = stopAt(q, h) != null; s._lid = (s._lid || 0) + ((up ? 1 : 0) - (s._lid || 0)) * 0.22; sb.open(wa ? s._lid : 0); land.wall(!wa); wk.visible = wa; land.at(on ? 2.4 * hw : 0); fr.position.z = wa ? 0.86 + (up ? 0 : 0.014 * Math.abs(Math.sin(hw * 14))) : bz; wk.step(up ? 0 : hw * 14); fr.rotation.x = wa ? -0.05 : 0;
        cb.visible = !on; sb.visible = on; cb.lid(1); cb.lidAside(); cb.packs(q.pk === 'cool' ? 1 : rr.melted, boxOf(s, q.box).np, 0); re.visible = !on; pk.forEach(k => k.set(q.pk === 'cool' ? 1 : rr.melted)); KS.forEach(k => cb.fv[k].set({ dark: 0.02 }));
        const L = lastRead(s, Z.rows); lg.visible = on; ls.paint([L.h, L.T.toFixed(1), on].join(), (c, W1, H1) => { c.fillStyle = '#0B1512'; c.fillRect(0, 0, W1, H1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = L.T < 0 || L.T > 10 ? '#FF9A7A' : '#7CF0B0'; c.font = '700 ' + H1 * 0.56 + 'px "IBM Plex Sans",sans-serif'; c.fillText(deg1(L.T), W1 / 2, H1 * 0.36, W1 * 0.94); c.fillStyle = '#A9C8BC'; c.font = '600 ' + H1 * 0.30 + 'px "IBM Plex Sans",sans-serif'; c.fillText('written at ' + clock(L.h), W1 / 2, H1 * 0.80, W1 * 0.94); });
        ev.visible = s.ts >= 12; if (ev.visible) KS.forEach((k, i) => { const sh = s.shk || 0, bad = icy(Z, k, 12); evb[i].set({ flakes: bad && sh > 0.02, clear: bad ? clamp((sh - 0.45) / 0.55, 0, 1) : null, dark: sticker(Z.rows, k, 12) }); const j = sh > 0 && sh < 0.4 ? Math.sin(sh * 150) : 0; evb[i].position.set((i - 1) * 0.062 + 0.006 * j, 0, ez + 0.001 + (sh > 0 && sh < 0.4 ? 0.012 : 0)); evb[i].rotation.y = 0.25 * j; });
      };
    }, { focus: [cx, 0, 0.3], radius: 1.0, id: 'out', refit: true, frame: nar ? [[-0.24, -0.56, -0.20], [0.24, 0.1, 0.62]] : [[-0.73, -0.20, sm ? -0.18 : -0.09], [0.42, 0.1, 0.60]], view: { theta: -Math.PI / 2 + 0.06, phi: nar ? 0.20 : 0.15 } });
    if (sc) { sc.w0 = sc.w0 || sc.o.frame; sc.o.frame = !S.go ? sc.w0 : eve ? [[cx - 0.125, -0.27, nar ? 0.005 : 0.025], [cx + 0.125, -0.2, 0.155]] : [[cx - 0.30, -0.2, nar ? 0.52 : 0.62], [cx + 0.30, 0.3, 1.66]]; }
    G.draw(g, S, sc, {}); if (!sc) return; const bb = b.basket / 2, at1 = k => eve ? [cx + (KS.indexOf(k) - 1) * 0.062, -0.26, 0.092] : [cx + { touch: -bb + 0.014, middle: 0, lid: bb * 0.52 }[k], -bb + 0.012, bz + b.wall + 0.028 + { touch: 0.004, middle: 0.004, lid: 0.060 }[k] + 0.022], end = S.done;
    const rx = nar ? 0 : -0.56, ry = nar ? -0.46 : -0.16, rp = [rx + 0.12, ry - 0.09, 0.09], tm = [rx - 0.12, ry - 0.09, 0.09], ice = p.pk !== 'cool'; if (!run) { if (ice) { G.handle(g, S, tm, 'rest', { r: 14 }); G.handle(g, S, rp, 'on', { r: 13 }); } G.handle(g, S, at1(p.place), 'place', { r: 10 }); G.handle(g, S, [cx + 0.165, -0.165, bz + 0.05], 'box', { r: 12 }); }
    const sk = [cx, -0.275, 0.048], rpAt = [cx + 0.085, -0.275, 0.030]; if (eve && !S.shake) green(g, S, sk, 'shake', 14); if (end) G.handle(g, S, rpAt, 'replay', { r: 14 });
    const says = waiting() ? null : packSays(p), fz = KS.filter(k => icy(W.run, k, 12)), wm = KS.filter(k => warmed(W.run, k, 12));
    G.labels(g, S, [release(g, S, [cx + (nar ? 0 : 0), -0.02, bz + 0.40], nar ? 'tap: walk' : 'tap: shut it and walk', { side: nar ? 't' : 'l', again: [cx - 0.085, -0.275, 0.030] }), !run && ice && { at: tm, text: 'rested ' + p.rest + ' min', sub: nar ? says : 'pull: more minutes' + (says ? ' · shake one: ' + says : ''), side: nar ? 'l' : 't', r: 16, colour: RUNG }, !run && ice && { at: rp, text: onWord(p), sub: nar ? null : 'tap to change', side: nar ? 'r' : 'b', r: 15, colour: RUNG }, !run && { at: [cx + 0.165, -0.165, bz + 0.05], text: 'box ' + b.id, sub: nar ? null : 'tap: another box', side: nar ? 'b' : 'r', r: 14, colour: RUNG }, !run && { at: at1(p.place), text: (nar ? '' : 'your thermometer: ') + FACE[p.place], sub: nar ? null : 'writes a number every ' + everyWord(p) + ' · tap to move it', side: 'r', r: 12, colour: RUNG },
      run && !eve && (nar || sm) && (q => ({ at: [cx + 0.075, -0.17, 0.92], text: deg1(q.T), sub: 'written at ' + clock(q.h), side: 'r', r: nar ? 26 : 34, colour: q.T < 0 || q.T > 10 ? '#FF9A7A' : '#7CF0B0' }))(lastRead(S, W.run.rows)),
      eve && !S.shake && { at: sk, text: 'tap: shake them', side: 'r', r: 16, colour: '#A8F0B8' }, end && { at: rpAt, text: nar ? 'see the day inside' : 'see the day again, from inside', side: nar ? 'b' : 'r', r: 16, colour: RUNG }].concat(end ? KS.map(k => ({ at: at1(k), text: icy(W.run, k, 12) ? (nar ? 'it froze' : 'flakes: it froze') : warmed(W.run, k, 12) ? (nar ? 'over 10 °C' : 'was above 10 °C') : nar ? 'good' : 'milky: good', sub: nar || sm ? null : FACE[k], side: 'b', r: nar ? 30 : 40, colour: icy(W.run, k, 12) || warmed(W.run, k, 12) ? '#FF9A8A' : '#7CF0B0' })) : []));
    const fin = fz.length && wm.length ? fz.length + ' froze, ' + wm.length + ' got warmer than 10 °C' : fz.length ? fz.length + ' of 3 bottles froze, in the desert' : wm.length ? wm.length + ' of 3 bottles got warmer than 10 °C' : 'All three arrived, cold and never frozen'; K0.header(g, !run ? 'Box ' + b.id + ': ' + cm(b.wall) + ' of ' + WALLS[b.stuff] + ', ' + packWord(b.np) : end ? fin : eve ? 'Evening. Did they arrive safely?' : (stopAt(p, S.ts) != null ? 'A stop at a village: the lid is up' : clock(S.ts) + ', ' + r.out.toFixed(0) + ' °C in the shade'), !run ? (!ice ? 'packs of cool water from the fridge' : p.rest ? 'packs from the freezer, rested ' + p.rest + ' min' : 'packs straight from the freezer at −20 °C') + (p.open ? ' · ' + strip(b, p) : ' · 6 in the morning') : eve ? 'shaken, a bottle that once froze falls to flakes and goes clear' : stopAt(p, S.ts) != null ? 'for ' + { 1: '20 seconds', 2: '10 minutes', 3: '1 hour' }[p.open] + ', from ' + clock(stopAt(p, S.ts)) : 'the lid is shut: you know only what your thermometer writes');
  }
  /* the same day from inside, at the student's own pace */
  function inside(S, g) {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), b = boxOf(S, p.box), W = walkOf(b, p).run, h = S.rep, r = rowOf(W, h), cx = 0, bz = 0.10, bb = b.basket / 2; S._nar = nar;
    const sc = G.scene(S, ['in', nar, boxKey(b)].join(), K => {
      const A = window.A3_6C, sky = K.sky({ r: 40, elevation: 16, azimuth: 95, haze: 0.8 }), parts = [], land = desert(K, A, cx, parts), fr = carryFrame(K, { at: [cx, 0, bz] }), cb = lookBox(K, A, b, { in: fr, feature: true, letter: b.id, hang: false }); sky.userData.temp = -15; let sun = null;
      return s => { const q = s.p, Z = walkOf(boxOf(s, q.box), q).run, t = s.rep || 0, a = rowOf(Z, t), el = 13 + 59 * Math.sin(Math.PI * clamp(t / 12, 0, 1)); if (sun !== t) { sky.sun(el, 95 + 170 * t / 12); sun = t; } land.at(0); land.temp(a.out + 0.022 * a.sun); fr.userData.temp = a.out; cb.lid(q.open && [3, 6, 9].some(x => t >= x && t < x + OPENS[q.open] / 3600 + 0.12) ? 0.35 : 0); cb.packs(1 - a.ice, boxOf(s, q.box).np, a.pack1 == null ? a.middle : a.pack1); cb.bottles(a.middle); cb.heat(a.skin, a.inner);
        KS.forEach(k => { const fz = icy(Z, k, t); cb.fv[k].set({ ice: fz && a[k] < -0.4, flakes: false, dark: sticker(Z.rows, k, t) }); cb.fv[k].traverse(z => { z.userData.temp = a[k]; }); }); };
    }, { focus: [cx, 0, 0.2], radius: 0.6, id: 'in', frame: nar ? [[-0.135, -0.16, 0.05], [0.135, 0.0, 0.36]] : [[-0.17, -0.16, sm ? 0.09 : 0.10], [0.17, 0.0, 0.365]], view: { theta: -Math.PI / 2 + 0.05, phi: 0.12 } });
    G.draw(g, S, sc, {}); if (!sc) return; const ed = S.edge == null ? (S.edge = 0.5) : S.edge, x0 = G.at(S, [cx - 0.16, -0.16, bz]).x, x1 = G.at(S, [cx + 0.16, -0.16, bz]).x, X = x0 + (x1 - x0) * ed, c = g.ctx, top = ((window.KITMS && window.KITMS.HDR) || 52) + 40; S._ed = [x0, x1]; const yT = G.at(S, [cx, -0.16, bz + 0.322]).y, yB = G.at(S, [cx, -0.16, bz]).y;
    if (X < x1 - 1) { const yt = Math.max(top, yT), W1 = x1 - X, H1 = yB - yt; c.save(); c.beginPath(); c.rect(X, yt, W1, H1); c.clip(); G.draw(g, S, sc, { ir: { lo: -15, hi: 15, room: 35 }, bg: '#0B0524' }); c.restore(); irScale(g, -15, 15); c.save(); c.strokeStyle = '#17202E'; c.lineWidth = 5; c.strokeRect(X, yt, W1, H1); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 2; c.strokeRect(X, yt, W1, H1); c.restore(); }
    // the day as a line the student can run along
    const by = g.h - (nar ? 74 : 66), bx0 = g.w * (nar ? 0.09 : 0.16), bx1 = g.w * (nar ? 0.91 : 0.84), bX = bx0 + (bx1 - bx0) * h / 12; c.save(); c.fillStyle = 'rgba(9,13,23,.80)'; c.beginPath(); c.roundRect(bx0 - 18, by - 16, bx1 - bx0 + 36, 40, 10); c.fill(); c.strokeStyle = '#7D8CAB'; c.lineWidth = 3; c.beginPath(); c.moveTo(bx0, by); c.lineTo(bx1, by); c.stroke(); c.fillStyle = '#C9D4E8'; c.font = '600 11px "IBM Plex Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; [0, 3, 6, 9, 12].forEach(t => { const x = bx0 + (bx1 - bx0) * t / 12; c.fillRect(x - 1, by - 5, 2, 10); c.fillText(clock(t), x, by + 15); }); const ring = (x, y) => { c.strokeStyle = '#17202E'; c.lineWidth = 6; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.stroke(); c.fillStyle = 'rgba(255,211,107,.25)'; c.strokeStyle = '#FFD36B'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.fill(); c.stroke(); }; ring(bX, by); g.handle(bX, by, 15, 'clock'); S._bar = [bx0, bx1]; const ey = by - 44; ring(X, ey); g.handle(X, ey, 15, 'edge'); c.restore(); (S._gl3.held = S._gl3.held || []).push({ x: bx0 - 18, y: by - 18, w: bx1 - bx0 + 36, h: 44 }, { x: X - 14, y: ey - 14, w: 28, h: 28 });
    const at = k => [cx + { touch: -bb + 0.014, middle: 0, lid: bb * 0.52 }[k], -bb + 0.012, bz + b.wall + 0.028 + { touch: 0.004, middle: 0.004, lid: 0.060 }[k] + 0.022], px = G.at(S, [cx + 0.16, -0.16, bz]).x - G.at(S, [cx, -0.16, bz]).x; const bk = [cx + (nar ? 0.115 : 0.165), -0.16, bz + 0.035]; G.handle(g, S, bk, 'again', { r: 12 });
    G.labels(g, S, KS.map((k, i) => ({ at: at(k), text: (nar ? { touch: 'pack: ', middle: 'middle: ', lid: 'lid: ' }[k] : '') + deg1(r[k]) + (icy(W, k, h) && r[k] < -0.4 ? ': ice' : ''), sub: nar ? null : FACE[k], side: ['l', 'b', 'r'][i], r: nar ? [22, 26, 22][i] : [px * 0.62, 26, px * 0.62][i], colour: r[k] < 0 ? '#8FCBFF' : r[k] > 10 ? '#FFB08A' : '#7CF0B0' })).concat([{ at: bk, text: nar ? 'change something' : 'tap: change something', side: 'b', r: 13, colour: RUNG }]));
    const f = W.firstFrost; K0.header(g, clock(h) + ': ' + (f < Infinity && h >= f ? 'the first bottle froze at ' + clock(f) : r.touch < 0 ? 'too cold beside the packs' : Math.max(r.touch, r.middle, r.lid) > 10 ? 'above 10 °C' : 'between 0 and 10 °C'), 'drag the ring along the day · right of the line: a thermal camera' + (nar ? '' : ' · front wall and front packs left out'));
  }
  /* ---- a table with a landscape on it, a road from the workshop to the village, two boxes walking side by side ---- */
  const LAND = { desert: { name: 'desert', nm: 'the desert', out: '32 to 43 °C, sun', c: ['#D9B27C', '#C99A62', '#E6CB9C'], km: 12 }, forest: { name: 'river forest', nm: 'the river forest', out: '24 to 32 °C, shade', c: ['#4F7F45', '#3C6A3A', '#7E9A58'], km: 30 }, pass: { name: 'mountain pass', nm: 'the mountain pass', out: '−22 to −18 °C', c: ['#E8EEF4', '#8D98A6', '#FFFFFF'], km: 24 } };
  STEP.compare = (S, dt) => { const H = RD.ROADS[S.p.road].hours; S.ts = Math.min(H, S.ts + dt * H / 10); if (S.ts >= H && !S.done) { S.done = true; const p = S.p, R = pairOf(S); [[p.b1, R.a], [p.b2, R.b]].forEach(([id, r]) => { const b = boxOf(S, id), k = [id, p.road, p.pk2].join(); S.log.roads = S.log.roads.filter(q => q.k !== k).concat([{ k, id, road: p.road, pk: p.pk2, safe: r.safe, spare: r.safe - H, ok: r.arrives, why: r.why, kg: weight(b).kg.all, coins: weight(b).coins.all }]).slice(-14); }); } };
  START.compare = S => { S.sent = null; };
  const roadXY = (u, lane, nar) => { const m = 0.050 * Math.sin(u * 7.2) + 0.024 * Math.sin(u * 15 + 1), o = (lane - 0.5) * (nar ? 0.24 : 0.33); return nar ? [m * 0.8 + o, -0.38 + 0.70 * u] : [-0.62 + 1.12 * u, m * 0.7 - o - 0.05]; };
  DRAW.compare = (S, g) => {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), D = LAND[p.road], H = RD.ROADS[p.road].hours, run = S.go && S.tg > 0.2, R = pairOf(S), pr = [boxOf(S, p.b1), boxOf(S, p.b2)], SH = shelf(S), TW = nar ? 0.72 : 1.5, TD = nar ? 0.98 : 0.64, rs = [R.a, R.b]; S._nar = nar;
    const BS = 0.42; const N2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), h = (m, n) => hsh(m + n * 57, 9); return lerpN(lerpN(h(i, j), h(i + 1, j), a), lerpN(h(i, j + 1), h(i + 1, j + 1), a), b); };
    const hill = (u, v) => { const x = (u - 0.5) * TW, y = (v - 0.5) * TD, q = clamp(nar ? (y + 0.38) / 0.70 : (x + 0.62) / 1.12, 0, 1), c = roadXY(q, 0.5, nar), d = nar ? Math.abs(x - c[0]) : Math.abs(y - c[1]), f = clamp((d - (nar ? 0.17 : 0.235)) / 0.12, 0, 1), s = f * f * (3 - 2 * f), pk = p.road === 'pass' ? 0.11 : p.road === 'desert' ? 0.045 : 0.035; const front = nar ? 1 : lerpN(0.22, 1, clamp((v - 0.10) / 0.5, 0, 1)), k1 = p.road === 'pass' ? 1 - Math.abs(2 * N2(x * 9, y * 9) - 1) : N2(x * 7, y * 7), k2 = N2(x * 26, y * 26); return 0.012 + s * front * pk * (0.25 + 0.95 * k1 + (p.road === 'pass' ? 0.28 : 0.12) * k2); };
    const sX = i => nar ? [(i % 5 - 2) * 0.135, 0.60 + 0.13 * (i > 4 ? 1 : 0), 0.012] : [(i - (SH.length - 1) / 2) * 0.150, 0.44, 0.15];
    const zAt = q => hill(q[0] / TW + 0.5, q[1] / TD + 0.5);
    const sc = G.scene(S, ['compare', nar, p.road, SH.map(boxKey).join('|'), p.b1, p.b2].join(), K => {
      const A = window.A3_6C, T = K.T; K.lab({ w: nar ? 0.85 : 1.8, d: nar ? 1.65 : 1.15, at: [0, nar ? 0.05 : 0.10, 0], top: 'wood' });
      K.terrain(TW, TD, nar ? 130 : 330, nar ? 260 : 136, hill, (u, v, z, s) => { const x = (u - 0.5) * TW, y = (v - 0.5) * TD, q = clamp(nar ? (y + 0.38) / 0.70 : (x + 0.62) / 1.12, 0, 1), dd = Math.min(...[0, 1].map(l => { const c = roadXY(q, l, nar); return Math.hypot(nar ? x - c[0] : y - c[1], nar ? (y + 0.38 < 0 ? y + 0.38 : y > 0.425 ? y - 0.425 : 0) : (x + 0.62 < 0 ? x + 0.62 : x > 0.645 ? x - 0.645 : 0)); })), rd = clamp((0.030 - dd) / 0.007, 0, 1), n1 = N2(x * 40, y * 40), n2 = N2(x * 13 + 7, y * 13), hex = h => [1, 3, 5].map(k => parseInt(h.slice(k, k + 2), 16)), mix = (a, b, f) => a.map((w, k) => w + (b[k] - w) * f), base = p.road === 'pass' ? mix(hex('#EEF3F8'), hex('#8D98A6'), clamp((s - 0.24) / 0.12, 0, 1) * clamp((0.13 - z) / 0.03, 0, 1)) : mix(mix(hex(D.c[0]), hex(D.c[1]), 0.55 * n1), hex(D.c[2]), 0.6 * n2), out = mix(base, hex(p.road === 'forest' ? '#B9976B' : p.road === 'pass' ? '#A9B2BE' : '#F3E3C0'), rd); return '#' + out.map(w => Math.round(clamp(w, 0, 255)).toString(16).padStart(2, '0')).join(''); }, { skirt: 0 }); K.box([TW + 0.03, TD + 0.03, 0.012], 'wood', { at: [0, 0, 0.004], m: { color: '#7A4E2C' }, bevel: 0.003 });
      const tr = [], q0 = (i, f) => { for (let k = 0; k < 9; k++) { const u = hsh(i + k * 97, 1), v = hsh(i + k * 97, 2), x = (u - 0.5) * TW * 0.97, y = (v - 0.5) * TD * 0.95, q = clamp(nar ? (y + 0.38) / 0.70 : (x + 0.62) / 1.12, 0, 1), c = roadXY(q, 0.5, nar); if ((nar ? Math.abs(x - c[0]) : Math.abs(y - c[1])) > (nar ? 0.195 : 0.255)) return f(x, y, hill(u, v)); } };
      if (p.road === 'forest') { const a = K.swarm(170, new T.IcosahedronGeometry(1, 2), 'matt', { m: { color: '#3F7A3C', roughness: 1 } }), b = K.swarm(170, new T.CylinderGeometry(0.0035, 0.0045, 0.03, 8).rotateX(Math.PI / 2), 'wood', { m: { color: '#6B4A30' } }); let n = 0; for (let i = 0; i < 170; i++) q0(i, (x, y, z) => { const k = 0.016 + 0.014 * hsh(i, 5); a.at(n, x, y, z + 0.028 + k * 0.6, [k, k, k * 1.15]); a.tint(n, ['#3F7A3C', '#4F8F46', '#2F6535'][i % 3]); b.at(n, x, y, z + 0.012); n++; }); a.done(n); b.done(n); const rv = K.water(TW * 0.98, 0.05, { at: nar ? [0, 0.18, 0.0145] : [0, TD * 0.44, 0.030], ripple: 0.0008 }); tr.push(rv); }
      if (p.road === 'desert') { const a = K.swarm(46, new T.CapsuleGeometry(0.0055, 0.030, 6, 12).rotateX(Math.PI / 2), 'matt', { m: { color: '#5E8A4A', roughness: 0.9 } }); let n = 0; for (let i = 0; i < 20; i++) q0(i, (x, y, z) => { a.at(n++, x, y, z + 0.018, 1); a.at(n++, x + 0.011, y, z + 0.022, 0.55); }); a.done(n); const st1 = K.swarm(60, new T.IcosahedronGeometry(1, 1), 'matt', { m: { color: '#A98660', roughness: 1 } }); n = 0; for (let i = 0; i < 60; i++) q0(i + 300, (x, y, z) => { const k = 0.005 + 0.012 * hsh(i, 6); st1.at(n++, x, y, z + k * 0.3, [k, k, k * 0.7]); }); st1.done(n); }
      if (p.road === 'pass') { const a = K.swarm(60, new T.ConeGeometry(0.014, 0.045, 12).rotateX(Math.PI / 2), 'matt', { m: { color: '#4A6A5C', roughness: 1 } }); let n = 0; for (let i = 0; i < 50; i++) q0(i, (x, y, z) => { if (z < 0.075) a.at(n++, x, y, z + 0.020, 0.7 + 0.6 * hsh(i, 7)); }); a.done(n); }
      // the village: three small houses and a post with the road's end
      const e = roadXY(1, 0.5, nar), vz = zAt(e); [[0.03, 0.10], [0.055, -0.02], [0.02, -0.125]].forEach((q, i) => { const at = nar ? [q[1] * 1.7, e[1] + 0.125, 0.012] : [e[0] + 0.150 + q[0], e[1] + q[1] * 1.6, 0.012]; const h = K.group({ at }); h.scale.setScalar(1.45); K.box([0.042, 0.036, 0.028], 'matt', { in: h, at: [0, 0, 0.014], m: { color: (p.road === 'pass' ? ['#8A5A3A', '#7A4E34', '#96663F'] : ['#E9D3AE', '#D9B58A', '#F1E4C9'])[i] }, bevel: 0.002 }); const rf = K.mesh(new T.ConeGeometry(0.034, 0.022, 4).rotateX(Math.PI / 2).rotateZ(Math.PI / 4), 'matt', { in: h, at: [0, 0, 0.039], m: { color: p.road === 'pass' ? '#8FA3B8' : '#A8523A' } }); void rf; });
      const bs = pr.map(b => { const z = lookBox(K, A, b, { letter: b.id, topLetter: true, hang: false }); z.scale.setScalar(BS); return z; }), fl = [0, 1].map(() => A.flag(K, { h: 0.075 })), hf = SH.map((b, i) => A.shutBox(K, { s: 0.28, letter: b.id, topLetter: true, lid: b.lid, taped: b.seam === 'taped', at: sX(i) })); if (!nar) { K.box([Math.max(0.7, SH.length * 0.15 + 0.06), 0.13, 0.012], 'wood', { at: [0, 0.44, 0.143], bevel: 0.003 }); [-1, 1].forEach(q => K.box([0.014, 0.12, 0.138], 'wood', { at: [q * Math.max(0.33, SH.length * 0.075), 0.44, 0.069], bevel: 0.002 })); }
      const nl = K.lamp('#6C8CFF', 0, { at: [0, 0, 0.9] }), day = K.lamp('#FFD9A0', 0, { at: [0.4, -0.5, 0.9] });
      return s => { const Q = pairOf(s), on = s.go && s.tg > 0.2; [Q.a, Q.b].forEach((r, i) => { const h = Math.min(s.ts, r.safe), u = on ? h / H : 0, c = roadXY(u, i, nar), lost = on && s.ts >= r.safe && !r.arrives, L = s.carry && s.carry.to === i ? s.carry : null; void L; bs[i].position.set(c[0], c[1], zAt(c) + (on && !lost && s.ts < H ? 0.004 * Math.abs(Math.sin(s.ts * 60 / H * 6)) : 0)); { const a = rowAt(r.rows, on ? h : 0); bs[i].lid(0); bs[i].packs(1 - a.ice, pr[i].np, null); bs[i].white(lost && r.why === 'frost' ? '#6FB6EA' : '#FFFFFF'); } fl[i].visible = lost; fl[i].position.set(c[0] + 0.05, c[1], zAt(c) + 0.32 * BS); }); hf.forEach((z, i) => { const c = s.carry && s.carry.i === i ? s.carry.at : sX(i); z.position.set(c[0], c[1], c[2]); }); const hr = (6 + s.ts) % 24, nt = on && (hr < 6 || hr > 18) ? 1 : 0; s._nt = s._nt == null ? nt : s._nt + (nt - s._nt) * 0.12; nl.intensity = 0.5 * s._nt; day.intensity = p.road === 'desert' ? 0.25 * (1 - s._nt) : 0; tr.forEach(w => w.step(s.ta)); };
    }, { focus: [0, 0, 0.05], radius: 0.95, id: 'cmp', refit: true, frame: nar ? [[-0.37, -0.56, 0], [0.37, 0.66, 0.10]] : [[-0.75, -0.33, sm ? -0.10 : -0.04], [0.75, 0.44, 0.24]], view: { theta: -Math.PI / 2, phi: nar ? 0.98 : 0.60 } });
    if (sc) { sc.w0 = sc.w0 || sc.o.frame; sc.o.frame = !S.go ? sc.w0 : nar ? [[-0.36, -0.48, 0], [0.36, 0.50, 0.12]] : [[-0.72, -0.27, sm ? -0.06 : -0.02], [0.74, 0.20, 0.15]]; }      // the camera comes closer while they walk
    if (sc) sc.sun.intensity = 2.5 * (1 - 0.82 * (S._nt || 0)); G.draw(g, S, sc, { bg: BG }); if (!sc) return; const st0 = [0, 1].map(i => { const c = roadXY(0, i, nar); return [c[0], c[1] - 0.06, zAt(c) + 0.06]; }), end = S.done, at2 = i => { const r = rs[i], c = roadXY(run ? Math.min(S.ts, r.safe) / H : 0, i, nar); return [c[0], c[1] - 0.16 * BS, zAt(c) + 0.15 * BS]; };
    if (!run) SH.forEach((b, i) => { const c = S.carry && S.carry.i === i ? S.carry.at : sX(i); G.handle(g, S, [c[0], c[1] - 0.046, c[2] + (nar ? 0.02 : 0.004)], 'shelf' + i, { r: 11 }); }); if (end) [0, 1].forEach(i => { if (rs[i].arrives) G.handle(g, S, at2(i), 'send' + i, { r: 14 }); }); S._sX = sX; S._st0 = st0; void st0;
    const rB = Math.max(14, G.at(S, [0.16 * BS, 0, 0.05]).x - G.at(S, [0, 0, 0.05]).x + 4);
    const tag = i => { const r = rs[i], b = pr[i], W = weight(b); if (!run) return { at: at2(i), text: 'box ' + b.id, sub: kg(W.kg.all) + ', ' + W.coins.all + (nar ? ' c.' : ' coins'), side: nar ? (i ? 'r' : 'l') : 'r', r: rB }; const lost = S.ts >= r.safe && !r.arrives; return { at: at2(i), text: lost ? (r.why === 'frost' ? 'froze at ' : 'too warm at ') + hr1(r.safe) : end ? 'arrived' + (S.sent === i ? ': sent' : '') : 'box ' + b.id, sub: lost ? lossShort(b, p) : !end ? (p.pk2 === 'ice' || rowAt(r.rows, S.ts).ice > 0.005 ? 'ice: ' + f0(100 * rowAt(r.rows, S.ts).ice) + ' in 100' : 'water in the packs') : end ? (nar ? kg(weight(b).kg.all) + ', ' + weight(b).coins.all + ' c.' : S.sent === i ? 'you sent this one' : (lost ? '' : 'tap: send this one · ') + kg(weight(b).kg.all) + ', ' + weight(b).coins.all + ' coins') : null, side: nar ? (i ? 'r' : 'l') : end || S.ts / H > 0.45 ? 'l' : 'r', r: rB + (end ? 3 : 0), colour: lost ? '#FF9A8A' : end ? '#7CF0B0' : null }; };
    const gate = nar ? [-0.02, -0.17, 0.02] : [-0.47, -0.05, 0.03]; G.labels(g, S, [release(g, S, gate, nar ? 'tap: walk' : 'tap: let them walk', { side: nar ? 't' : 'b' }), tag(0), tag(1), !run && { at: [sX(0)[0], sX(0)[1] - 0.046, sX(0)[2] + (nar ? 0.02 : 0.004)], text: nar ? 'drag a box to a road' : 'drag a box down to a road', side: nar ? 'b' : 'l', r: 14, colour: RUNG }]);
    const sW = S.sent == null ? null : sentWords(S); K0.header(g, !run ? Cap(D.nm) + ': ' + H + ' hours on foot' : end ? (sW ? sW : R.answer === 'both' ? 'Both arrived. Which would you send?' : R.answer === 'neither' ? 'Neither box arrived safely' : 'Only box ' + (R.answer === 'first' ? pr[0] : pr[1]).id + ' arrived safely') : 'Hour ' + f0(S.ts) + ' of ' + H, D.out + ' · packs of ' + (p.pk2 === 'ice' ? 'rested ice' : 'cool water') + (nar ? '' : ' · boxes and houses far too big for the hills'));
  };
  /* why a box lost its bottles: found by walking it again without the suspect. One word for the label, one sentence for the verdict */
  const tightWins = (b, p) => b.seam === 'loose' && once('tight' + JSON.stringify([spec(b), p.road]), () => ({ v: RD.walk(Object.assign({}, spec(b), { seam: 'taped', state: RD.RESTED }), p.road).arrives })).v;
  const iceThen = (b, p) => once('loss' + JSON.stringify([spec(b), p.road, p.pk2]), () => { const r = RD.walk(Object.assign({}, spec(b), { state: p.pk2 === 'ice' ? RD.RESTED : 'cool' }), p.road); return { ice: rowAt(r.rows, r.safe).ice }; }).ice;
  const lossShort = (b, p) => p.road === 'pass' ? (p.pk2 === 'ice' ? 'packs froze hard again' : 'its warmth leaked out') : p.pk2 === 'cool' ? 'water warms up soon' : iceThen(b, p) < 0.04 ? 'its ice ran out' : tightWins(b, p) ? 'air through its seams' : 'warmth came in fast';
  /* what the student's choice means: any box that arrives may be sent, but there has to be a reason */
  const sentWords = S => { const p = S.p, R = pairOf(S), i = S.sent, a = [R.a, R.b][i], b = [R.a, R.b][1 - i], A = boxOf(S, i ? p.b2 : p.b1), B = boxOf(S, i ? p.b1 : p.b2); if (!a.arrives) return b.arrives ? 'Box ' + A.id + ' lost its bottles. Box ' + B.id + ' did not' : 'Neither can go: change the packs or the box'; if (!b.arrives) return 'Box ' + A.id + ': the only one that arrives'; const wa = weight(A), wb = weight(B), g1 = []; if (wb.kg.all - wa.kg.all > 0.05) g1.push('lighter'); if (wb.coins.all > wa.coins.all) g1.push('cheaper'); if (a.safe - b.safe > 0.5) g1.push('hours to spare'); return g1.length ? 'Box ' + A.id + ' is ' + g1.join(' and ').replace('and hours to spare', 'with more hours to spare').replace(/^hours to spare/, 'the one with more hours to spare') : same(A, B) ? 'Two equal boxes: either will do' : 'Box ' + A.id + ' is ' + ([wa.kg.all - wb.kg.all > 0.05 ? 'heavier' : '', wa.coins.all > wb.coins.all ? 'dearer' : ''].filter(Boolean).join(', ') || 'not lighter, not cheaper') + ' and no safer'; };
  /* ---- one repair: the box as it was and the box repaired, side by side under the lamps ---- */
  const irView = (g, S, sc, lo, hi, room) => G3().draw(g, S, sc, { ir: { lo, hi, room }, bg: '#0B0524' });
  DRAW.redesign = (S, g) => {
    const p = S.p, K0 = kit(), G = G3(), nar = narrow(g), sm = small(g), b = boxOf(S, p.rbox), n = fixed(b, p.fix), run = S.go && S.tg > 0.2, H1 = labHours(b, p.lamps), H2 = labHours(n, p.lamps), BX1 = nar ? 0.20 : 0.30, ir = p.view === 'ir', y0 = nar ? -0.28 : -0.33; S._nar = nar;
    const FX = nar ? { seams: [-0.255, -0.31, 0], wall: [0, -0.31, 0], packs: [0.255, -0.31, 0], white: [-0.20, -0.67, 0] } : { seams: [-0.42, y0, 0], wall: [-0.14, y0, 0], packs: [0.14, y0, 0], white: [0.42, y0, 0] }, home = [BX1, -0.14, 0.30];
    const sc = G.scene(S, ['redesign', nar, nar && ir, boxKey(b), boxKey(n), b.np, n.np].join(), K => {
      const A = window.A3_6C, T = K.T, lab = hotRoom(K, A, nar ? 1.1 : 1.7, nar ? 1.80 : 1.20, 0); void lab; const mk = (q, x, id) => ({ shut: A.shutBox(K, { at: [x, 0, 0], letter: id, lid: q.lid, taped: q.seam === 'taped' }), cut: lookBox(K, A, q, { at: [x, 0, 0] }), fl: A.flag(K, { at: [x + (x < 0 ? -0.15 : 0.13), 0.08, 0.32], h: 0.10 }), tg: A.tag(K, { at: [x, -0.180, 0.286], w: nar ? 0.34 : 0.35, h: nar ? 0.076 : 0.070, lit: true }) }), o1 = mk(b, -BX1, b.id), o2 = mk(n, BX1, b.id + '+');
      let cg = null; const it = {}; Object.keys(FX).forEach(k => { it[k] = K.group({ at: FX[k] }); }); K.lathe([[0.026, 0], [0.047, 0], [0.047, 0.024], [0.026, 0.024]], 'plastic', { in: it.seams, m: { color: '#E08A2E', roughness: 0.55 }, seg: 64 }); K.lathe([[0.023, 0], [0.026, 0], [0.026, 0.024], [0.023, 0.024]], 'paper', { in: it.seams, m: { color: '#C7A777' }, seg: 48 });
      [0, 1].forEach(i => K.box([0.13, 0.10, 0.012], 'foam', { in: it.wall, at: [i * 0.008, i * 0.006, 0.007 + i * 0.014], rot: [0, 0, i * 0.12], bevel: 0.001, m: Object.assign({}, A.stuffLook(b.stuff)) })); [0, 1].forEach(i => { const q = A.icePack(K, { in: it.packs, at: [i * 0.008, 0.08, 0.018 + i * 0.036], rot: [-Math.PI / 2, 0, 0] }); q.position.set(i * 0.010, -0.07, 0.018 + i * 0.035); q.rotation.set(-Math.PI / 2, 0, i * 0.05); q.position.y = -0.09 + 0.02; q.scale.setScalar(0.85); q.set(0); q.traverse(z => { z.userData.temp = -5; }); }); K.box([0.15, 0.11, 0.010], 'plastic', { in: it.white, at: [0, 0, 0.006], m: { color: '#FFFFFF', roughness: 0.35 }, bevel: 0.004 }); K.tube([[-0.03, 0, 0.011], [-0.026, 0, 0.024], [0.026, 0, 0.024], [0.03, 0, 0.011]], 0.003, 'rubber', { in: it.white, steps: 30, tension: 0.2 });
      const NM = { seams: 'tape', wall: '1 cm wall', packs: '2 packs', white: 'white lid' }, pt = {}; Object.keys(FX).forEach(k => { const g1 = K.group({ at: [FX[k][0], FX[k][1] - (nar ? 0.150 : 0.150), 0.036], rot: [nar ? -0.60 : -0.45, 0, 0] }); pt[k] = A.tag(K, { in: g1, w: nar ? 0.235 : 0.230, h: nar ? 0.092 : 0.080, lit: true }); const c1 = fixCost(b, k); pt[k].show([NM[k], fits(b, k) ? c1 + (c1 === 1 ? ' coin' : ' coins') : k === 'packs' || k === 'wall' ? 'no room' : 'has it'], fits(b, k) ? '#1D2733' : '#9A5A4A'); });
      // two sun lamps on arms above the lids
      const lp = [-BX1, BX1].map(x => { const q = K.group({ at: [x, 0.02, 0] }); K.cyl(0.007, 0.65, 'chrome', { in: q, at: [0, 0.24, 0] }); K.rod([0, 0.24, 0.64], [0, 0.02, 0.64], 0.007, 'chrome', { in: q }); K.lathe([[0.016, 0.075], [0.030, 0.070], [0.075, 0.018], [0.082, 0], [0.079, 0], [0.070, 0.018], [0.026, 0.062], [0, 0.062]], 'aluminium', { in: q, at: [0, 0.02, 0.565], m: { side: T.DoubleSide }, seg: 64 }); const bl = K.sphere(0.030, 'plastic', { in: q, at: [0, 0.02, 0.590], m: { color: '#FFF1C8', emissive: '#FFD080', emissiveIntensity: 0 } }), li = K.lamp('#FFE2B0', 0, { at: [x, -0.05, 0.54] }); bl.userData.temp = 90; return { bl, li }; });
      { const c = cg = K.group({ at: nar ? [0.13, -0.70, 0] : [-0.60, -0.15, 0], rot: [0, 0, nar ? 0 : -0.5] }), z = nar ? 0.09 : 0.13; [0, 1, 2].forEach(i => K.rod([0.035 * Math.cos(i * 2.09 + 0.5), 0.035 * Math.sin(i * 2.09 + 0.5), 0], [0, 0, z - 0.02], 0.003, 'rubber', { in: c })); K.box([0.050, 0.036, 0.036], 'plastic', { in: c, at: [0, 0, z], m: { color: '#F2B400', roughness: 0.4 }, bevel: 0.006 }); K.cyl(0.012, 0.018, 'rubber', { in: c, at: [0, 0.018, z], dir: [0, 1, 0] }); K.box([0.040, 0.002, 0.026], 'plastic', { in: c, at: [0, -0.019, z], m: { color: '#2A1240', emissive: '#8C2981', emissiveIntensity: 0.6 }, bevel: 0.001 }); }
      const ck = A.meter(K, 'HOURS', { at: [0, 0.24, nar ? 0.31 : 0.30], w: nar ? 0.18 : 0.20, h: nar ? 0.10 : 0.11 }); K.cyl(0.007, nar ? 0.53 : 0.46, 'chrome', { at: [0, 0.27, 0] }); A.knob(K, { at: [0, 0.24, nar ? 0.53 : 0.47] });
      const h1 = K.lamp('#FF7A2E', 0, { at: [0.5, -0.7, 0.6] });
      return s => {
        const q = s.p, irOn = q.view === 'ir', on = s.go && s.tg > 0.2, w = clamp(s.tg / HOLD, 0, 1); cg.position.set(...(on ? [0, -0.24, 0] : nar ? [0.13, -0.70, 0] : [-0.60, -0.15, 0])); cg.rotation.z = on || nar ? 0 : -0.5; const c = boxOf(s, q.rbox), d = fixed(c, q.fix); [[o1, c], [o2, d]].forEach(([o, z]) => { const R = labRun(z, q.lamps), a = rowOf(R, on ? s.ts : 1), H = labHours(z, q.lamps), up = on && s.ts >= H; ck.show(on ? s.ts.toFixed(s.ts < 10 ? 1 : 0) : '0', 'h'); o.shut.visible = !on || irOn; o.cut.visible = on && !irOn; o.cut.lid(on ? 0 : 0.0); o.cut.packs(1 - a.ice, z.np, 0); o.cut.heat(a.skin, a.inner); o.cut.bottles(a.middle); o.shut.temp({ side: a.skin.side, lid: a.skin.lid, floor: a.skin.floor, seam: z.seam === 'taped' ? a.skin.side : a.skin.seam, leak: z.seam !== 'taped' && irOn }); o.fl.visible = up; o.tg.visible = on; o.tg.show([up ? hr1(H) : 'ice left: ' + f0(100 * a.ice) + ' in 100'], up ? '#B3231A' : '#1D2733'); });
        Object.keys(it).forEach(k => { const u = s.carry && s.carry.k === k ? s.carry.u : 0, z = FX[k]; it[k].position.set(lerpN(z[0], home[0], u), lerpN(z[1], home[1], u), 0.25 * Math.sin(Math.PI / 2 * u)); it[k].visible = q.fix !== k && !on; pt[k].visible = !on; }); lp.forEach(z => { z.bl.material.emissiveIntensity = q.lamps ? 2.2 : 0; z.li.intensity = q.lamps ? 0.16 : 0; }); h1.intensity = on ? 0.35 * w : 0.12;
      };
    }, { focus: [0, 0, 0.25], radius: 0.85, id: nar && ir ? 'fixir' : 'fix', refit: true, frame: nar ? [[-0.375, -0.86, -0.03], [0.375, 0.1, ir ? 0.80 : 0.62]] : [[-0.56, -0.50, sm ? -0.07 : -0.03], [0.56, 0.1, 0.645]], view: { theta: -Math.PI / 2, phi: nar ? 0.50 : 0.30 } });
    if (sc) { sc.w0 = sc.w0 || sc.o.frame; sc.o.frame = !S.go ? sc.w0 : nar ? [[-0.375, -0.30, -0.03], [0.375, 0.1, ir ? 0.80 : 0.62]] : [[-0.50, -0.28, -0.03], [0.50, 0.1, 0.62]]; }      // while the test runs the camera is close to the two boxes
    if (ir) { irView(g, S, sc, p.lamps ? 15 : 24, p.lamps ? 85 : 46, 43); } else G.draw(g, S, sc, { bg: '#3A2018' }); if (!sc) return; const cam = [nar ? 0 : -0.60, -0.10, nar ? 0.16 : 0.05]; if (!run) Object.keys(FX).forEach(k => { if (p.fix !== k) { const u = S.carry && S.carry.k === k ? S.carry.u : 0, z = FX[k]; G.handle(g, S, [lerpN(z[0], home[0], u), lerpN(z[1], home[1], u) + 0.03, 0.05 + 0.25 * u], 'fix:' + k, { r: 12 }); } }); const camP = run ? [0, -0.26, nar ? 0.09 : 0.13] : nar ? [0.13, -0.72, 0.09] : [-0.60, -0.16, 0.13]; G.handle(g, S, camP, 'cam', { r: 13 }); void cam; if (!run) G.handle(g, S, [-BX1 - 0.10, -0.165, 0.20], 'rbox', { r: 12 }); const nx = S.done && S.log.next && S.log.next !== b.id; if (nx) G.handle(g, S, [BX1, -0.17, 0.06], 'next', { r: 14 });
    G.labels(g, S, [!run && { at: [-BX1 - 0.10, -0.165, 0.20], text: 'box ' + b.id, sub: nar || ir ? null : 'tap: another box', side: 'l', r: 14, colour: RUNG }, nx && { at: [BX1, -0.17, 0.06], text: 'go on with box ' + S.log.next, side: 'b', r: 16, colour: RUNG }, release(g, S, [0, 0.205, nar ? 0.53 : 0.47], 'tap: start the test', { side: 't' }), { at: camP, text: ir ? 'back to eyes' : 'thermal camera', side: nar && !run ? 'r' : 'b', r: 15, colour: RUNG }].concat([], !run && !ir && !nar ? [{ at: [BX1, -0.16, 0.26], text: p.fix === 'none' ? 'the twin: no repair yet' : 'the twin: ' + FIXN[p.fix], side: 'r', r: 4 }] : [], ir ? (nar ? [[-BX1, b]] : [[-BX1, b], [BX1, n]]).reduce((L2, [x, z]) => { const a = rowOf(labRun(z, p.lamps), run ? S.ts : 1); return L2.concat([!run && { at: [x + 0.08, -0.16, 0.30], text: a.skin.lid.toFixed(0) + ' °C', side: 'r', r: 3 }, z.seam !== 'taped' && { at: [x + (x < 0 ? -0.13 : 0.13), -0.162, 0.046], text: nar || sm && !run ? 'gap: ' + a.skin.seam.toFixed(0) + ' °C' : 'cold air runs out: edge at ' + a.skin.seam.toFixed(0) + ' °C', side: x < 0 ? 'l' : 'r', r: 3, colour: '#B79CFF' }, z.seam !== 'taped' && !nar && { at: [x + (x < 0 ? -0.10 : 0.10), -0.162, 0.246], text: 'warm air slips in', side: x < 0 ? 'l' : 'r', r: 3, colour: '#FFB08A' }, { at: [x + 0.06, -0.162, 0.12], text: a.skin.side.toFixed(0) + ' °C', side: 'r', r: 3 }]); }, []) : []));
    const d = H2 - H1; const np0 = S.nope && S.ta - S.nope.t < 3.5 ? S.nope.text : null; K0.header(g, np0 && !run ? np0 : !run ? 'Box ' + b.id + ' and its twin. ' + (p.fix === 'none' ? 'Give the twin one repair' : 'Repair: ' + FIXN[p.fix]) : S.done ? (Math.abs(d) < 0.25 ? 'No real difference: ' + hr1(H1) + ' each' : Cap(FIXN[p.fix]) + ': ' + (d < 0 ? '−' : '+') + Math.abs(d).toFixed(1) + ' h for ' + fixCost(b, p.fix) + (fixCost(b, p.fix) === 1 ? ' coin' : ' coins')) : 'After ' + hrs(Math.max(0.05, S.ts)) + ' in the hot room', !run ? cm(b.wall) + ' of ' + WALLS[b.stuff] + ', ' + packWord(b.np) + ', seams ' + (b.seam === 'taped' ? 'taped' : 'loose') + ', ' + b.lid + ' lid' + (ir && !nar && b.seam !== 'taped' ? ' · gaps drawn 4 times too wide' : '') : (ir ? (b.seam === 'loose' || n.seam === 'loose' ? 'dark on the table: cooled by the air that ran out' : 'dark: cooler than the room') : 'flag up: the warmest bottle has passed 10 °C') + (nar ? '' : (ir ? '' : ' · front walls left out now')));
  };
  function drawStage(S, g) { const R = window.__R; if (R && R.wtHeld) S.wtWas = true; camAt(S); DRAW[S.p.setup](S, g); }
  /* how far along the line a → b (two points of the scene) the pointer is */
  function along(S, e, a, b) { const G = G3(), p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return ((e.x - p.x) * dx + (e.y - p.y) * dy) / Math.max(1e-6, dx * dx + dy * dy); }
  const wake = () => { const R = window.__R; if (R && !R.playing && !waiting() && R.nodes && R.nodes.playBtn) R.nodes.playBtn.click(); };      // a paused lab starts with the tap
  const next = (L1, v) => L1[(L1.indexOf(v) + 1) % L1.length];
  function onDrag(S, e) {
    const p = S.p, nar = S._nar, id = e.id, mv = e.phase === 'move', end = e.phase === 'end', tap = f => { if (e.phase === 'start') S.pull = 0; if (mv) S.pull += Math.abs(e.dx) + Math.abs(e.dy); if (end && S.pull < 14) f(); };
    const put = (k, v) => { if (v !== p[k]) { p[k] = v; setup(S); } }, near = (x, y, L1) => { let k = 0, d = 1e9; L1.forEach((q, i) => { const a = G3().at(S, q), v = Math.hypot(a.x - x, a.y - y); if (v < d) { d = v; k = i; } }); return k; };
    if (id === 'go') return tap(() => { if (waiting() || S.go) return; S.go = true; S.tg = 0; wake(); });
    if (id === 'again') return tap(() => { if (p.setup === 'materials' && p.mv === 'dive') p.mv = 'bench'; setup(S); });
    if (p.setup === 'materials') {
      const X = nar ? 0.165 : 0.215, W = p.tea ? 0.066 : 0.19, z = p.tea ? 0.12 : 0.360;
      if (id === 'thick' && mv) { const sq = p.coat === 'wool' ? p.squash : 1, u = along(S, e, [X + W / 2, -0.02, z], [X + W / 2 + 0.04, -0.02, z]); return put('thick', st(clamp(u, 0, 1) * 0.04 * sq, 0.005, 0.01, 0.04)); }
      if (id === 'coat') return tap(() => { p.squash = 1; p.prick = false; L.set(S, 'coat', next(COATK, p.coat)); });
      if (id === 'squash') return tap(() => put('squash', p.squash > 1 ? 1 : 2));
      if (id === 'prick') return tap(() => put('prick', !p.prick));
      if (id === 'dive') return tap(() => { p.mv = p.mv === 'dive' ? 'bench' : 'dive'; wake(); if (p.mv === 'dive') S.log.dived = Object.assign(S.log.dived || {}, { [p.coat]: true }); camAt(S); });
    }
    if (p.setup === 'define') {
      if (id === 'shake') return tap(() => { S.shake = true; wake(); });
      if (id === 'check') return tap(() => judge(S));
      if (id === 'order' || id === 'tray') return tap(() => { p.dv = id; setup(S); });
      if (id === 'checkOrder') return tap(() => checkOrder(S));
      if (id === 'ostep') return tap(() => { S.ostep = S.ostep === 'lines' ? 'limits' : 'lines'; });
      if (id === 'orderRoad') return tap(() => { p.order = p.order === 'far' ? 'near' : 'far'; });
      if (/^line:/.test(id)) return tap(() => { const q = S.log.ord, [, k, c] = id.split(':'); q.sort[k] = c; q.seen = q.ok = false; });
      if (id === 'lo' || id === 'hi') { if (mv && S._ob) { const B = S._ob, u = along(S, e, B.at(B.hx, B.tv(-20)), B.at(B.hx, B.tv(50))), T = Math.round(clamp(-20 + 70 * u, -20, 50)), q = S.log.ord; if (id === 'lo') q.lo = Math.min(T, q.hi - 1); else q.hi = Math.max(T, q.lo + 1); q.seen = q.ok = false; } return; }
      if (/^b\d$/.test(id) && S.go) return tap(() => { if (S.done || (S.shk || 0) < 1) return; const i = +id[1]; S.bin[i] = !S.bin[i]; });
      if (id === 'days') return tap(() => put('days', next(DAYS, p.days)));
      if (/^b\d$/.test(id)) { const i = +id[1], L1 = S.log.put; if (S.go) return; if (mv) { const h = near(e.x, e.y - 6, HOLES.map((_, k) => { const q = holeAt(k, nar); return [q[0], q[1], q[2] + 0.03]; })), q = holeAt(h, nar); let x = q[0]; if (!nar) x = lerpN(holeAt(0)[0], holeAt(11)[0], clamp(along(S, e, holeAt(0), holeAt(11)), 0, 1)); S.lift = { i, h, at: [x, q[1], q[2] + 0.035] }; } if (end) { if (S.lift && S.lift.i === i) { const h = S.lift.h, j = L1.indexOf(h); if (j >= 0 && j !== i) L1[j] = L1[i]; L1[i] = h; } S.lift = null; } return; }
    }
    if (p.setup === 'build') {
      if (id === 'fit') { if (e.phase === 'start') { S.k0 = p.fit; S.dx = 0; } if (mv) { S.dx += e.dx; return put('fit', st(S.k0 + S.dx / (nar ? 9 : 16), 2, 2, 18)); } return; }
      if (id === 'wall') { if (e.phase === 'start') { S.k0 = p.wall; S.dx = 0; } if (mv) { S.dx += e.dx; return put('wall', st(S.k0 + S.dx / (nar ? 1600 : 2200), 0.01, 0.01, 0.08)); } return; }      // about 20 px for a centimetre, from where it was taken
      if (id === 'packs') { if (e.phase === 'start') { S.k0 = mine(p).np; S.dy = 0; } if (mv) { S.dy += e.dy; { const n = Math.round(clamp(S.k0 - S.dy / 14, 0, PK.most(p.wall, { basket: p.basket }))); return n === mine(p).np ? undefined : put('np', n); } } return; }
      if (id === 'tape') return tap(() => put('seam', p.seam === 'taped' ? 'loose' : 'taped'));
    }
    if (p.setup === 'test') {
      if (id === 'shake') return tap(() => { S.shake = true; wake(); });
      if (id === 'replay') return tap(() => { S.rep = 0; S.hold = false; wake(); });
      if (id === 'clock') { S.hold = true; if (mv && S._bar) S.rep = clamp((e.x - S._bar[0]) / Math.max(1, S._bar[1] - S._bar[0]) * 12, 0, 12); return; }
      if (id === 'edge') { if (mv && S._ed) S.edge = clamp((e.x - S._ed[0]) / Math.max(1, S._ed[1] - S._ed[0]), 0, 1); return; }
      if (id === 'rest') { if (e.phase === 'start') { S.k0 = p.rest; S.dy = 0; } if (mv) { S.dy += e.dx - e.dy; return put('rest', Math.round(clamp(S.k0 + S.dy / 4, 0, 75))); } return; }
      if (id === 'on') return tap(() => put('on', next(ONS, p.on)));
      if (id === 'place') return tap(() => put('place', next(KS, p.place)));
      if (id === 'box') return tap(() => put('box', next(shelf(S).map(b => b.id), p.box)));
    }
    if (p.setup === 'compare') {
      if (/^send/.test(id)) return tap(() => { S.sent = +id[4]; });
      if (/^shelf/.test(id)) { if (S.go) return; const i = +id.slice(5), b = shelf(S)[i], s0 = S._sX(i); if (e.phase === 'start') S.pull = 0; if (mv) { S.pull += Math.abs(e.dx) + Math.abs(e.dy); const k = near(e.x, e.y, S._st0), t = S._st0[k], u = clamp(along(S, e, s0, t), 0, 1); S.carry = { i, to: k, u, at: [lerpN(s0[0], t[0], u), lerpN(s0[1], t[1], u), lerpN(s0[2], t[2], u) + 0.08 * Math.sin(Math.PI * u)] }; } if (end) { const c = S.carry; S.carry = null; if (b && (c && c.u > 0.45 || S.pull < 14)) { const k = c && c.u > 0.45 ? c.to : S.turn = 1 - (S.turn == null ? 1 : S.turn); put(k ? 'b2' : 'b1', b.id); } } return; }
    }
    if (p.setup === 'redesign') {
      if (id === 'cam') return tap(() => { p.view = p.view === 'ir' ? 'eye' : 'ir'; });
      if (id === 'rbox') return tap(() => put('rbox', next(shelf(S).map(b => b.id), p.rbox)));
      if (id === 'next') return tap(() => { p.fix = 'none'; p.view = 'eye'; L.set(S, 'rbox', S.log.next); });
      if (/^fix:/.test(id)) { const k = id.slice(4), F0 = nar ? { seams: [-0.255, -0.31], wall: [0, -0.31], packs: [0.255, -0.31], white: [-0.20, -0.67] } : { seams: [-0.42, -0.33], wall: [-0.14, -0.33], packs: [0.14, -0.33], white: [0.42, -0.33] }, a = [F0[k][0], F0[k][1], 0.03], h = [nar ? 0.20 : 0.30, -0.14, 0.28]; if (e.phase === 'start') S.pull = 0; if (mv) { S.pull += Math.abs(e.dx) + Math.abs(e.dy); S.carry = { k, u: clamp(along(S, e, a, h), 0, 1) }; } if (end) { const c = S.carry; S.carry = null; if (S.pull < 14 || c && c.u > 0.45) { if (fits(boxOf(S, p.rbox), k)) put('fix', k); else { S.nope = { t: S.ta, text: noFit(boxOf(S, p.rbox), k) }; } } } return; }
    }
  }
  /* ============================================================
     PLOTS — a graph shows what has happened, never what will
     ============================================================ */
  const GOLD = '#FFD36B', GOOD_C = '#7CF0B0', BAD_C = '#FF8A7A', WCOL = { foam: '#8FCBFF', wool: '#E6C99A', card: '#D08A4A', plastic: '#7CE0E0', panel: '#C9B8FF' };
  const say = (g, t, y) => { const c = g.ctx; c.save(); c.font = '500 13px "IBM Plex Sans",sans-serif'; c.fillStyle = g.theme['text-2']; c.textAlign = 'center'; c.textBaseline = 'middle'; kit().wrapText(c, t, g.w / 2, y == null ? g.h / 2 : y, g.w - 40, 18, 4); c.restore(); };
  /* bars lying down: a word, a bar, a number; mark: a line across all bars */
  function bars(g, rows, total, foot, mark) {
    const c = g.ctx, T = g.theme; c.clearRect(0, 0, g.w, g.h); const n = Math.max(1, rows.length), top = mark ? 26 : 10, bot = foot ? 46 : 10, rh = Math.min(42, (g.h - top - bot) / n), lw = Math.min(190, g.w * 0.42), x0 = lw + 14, w = g.w - x0 - 78; c.save(); c.textBaseline = 'middle';
    rows.forEach((r, i) => { const y = top + rh * (i + 0.5); c.font = '500 13px "IBM Plex Sans",sans-serif'; c.textAlign = 'right'; c.fillStyle = r.off ? T['text-3'] : T.text; c.fillText(r.label, lw + 4, y, lw - 4); c.fillStyle = g.alpha(T['text-3'], 0.16); c.beginPath(); c.roundRect(x0, y - rh * 0.30, w, rh * 0.60, 4); c.fill(); if (!r.off) { c.fillStyle = r.c; c.fillRect(x0, y - rh * 0.30, clamp(r.v / total, 0, 1) * w, rh * 0.60); } c.textAlign = 'left'; c.fillStyle = r.off ? T['text-3'] : T.text; c.font = '600 13px "IBM Plex Sans",sans-serif'; c.fillText(r.off ? '–' : r.txt, x0 + w + 7, y, 68); });
    if (mark) { const x = x0 + clamp(mark.v / total, 0, 1) * w; c.strokeStyle = GOLD; c.lineWidth = 1.6; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(x, top - 6); c.lineTo(x, top + rh * n); c.stroke(); c.setLineDash([]); c.fillStyle = GOLD; c.font = '600 12px "IBM Plex Sans",sans-serif'; c.textAlign = x > g.w * 0.7 ? 'right' : 'center'; c.fillText(mark.text, x, 11); }
    if (foot) { c.font = '500 12.5px "IBM Plex Sans",sans-serif'; c.fillStyle = T['text-2']; c.textAlign = 'left'; c.textBaseline = 'top'; kit().wrapText(c, foot, 14, top + rh * n + 8, g.w - 28, 16, 2); } c.restore();
  }
  /* what the student's own logger wrote down: one reading every p.step hours */
  const readings = (S, rows, upto) => { const L1 = [], s = S.p.step; for (let k = 0; k * s <= upto + 1e-6; k++) L1.push([k * s, rowAt(rows, k * s)[S.p.place]]); return L1; };
  function plot1(S, g) {
    const p = S.p, T = g.theme, on = S.go || S.ts > 0;
    if (p.setup === 'materials') {
      const R = raceOf(p), cut = r => r.rows.filter(q => q.min <= S.ts).concat([rowAt(r.rows, S.ts, 'min')]).map(q => [q.min, p.tea ? q.tea : q.water]), top = p.tea ? 100 : 720, P = g.Plot({ xmin: 0, xmax: 90, ymin: 0, ymax: top, pad: { t: 14 }, xlabel: 'time (minutes)', ylabel: p.tea ? 'temperature of the tea (°C)' : 'water in the glass (mL)', xticks: [0, 15, 30, 45, 60, 75, 90], xfmt: f0, yfmt: f0 }).frame(), a = cut(R.bare), b = cut(R.coat);
      P.clip(() => { if (on) { P.line(a, '#FF8A5A', 2.4); P.line(b, '#5FB4FF', 2.4); } [[a, '#FF8A5A'], [b, '#5FB4FF']].forEach(([q, c]) => P.dot(q[q.length - 1][0], q[q.length - 1][1], 5, c, '#05080F')); }); P.tag(2, top * 0.95, 'orange: bare', '#FFB08A'); P.tag(2, top * 0.87, 'blue: in the coat', '#8FCBFF'); return;
    }
    if (p.setup === 'define') {
      const L1 = []; S.log.trays.forEach(t => { if (t.kind === p.kind) t.b.forEach(b => L1.push(Object.assign({ days: t.days }, b))); }); const c = L1.filter(b => b.days === p.days), P = g.Plot({ xmin: -18, xmax: 48, ymin: 0, ymax: 3, pad: { t: 14, l: 30 }, xlabel: 'temperature of the hole (°C)', xticks: [-10, 0, 10, 20, 30, 40], yticks: [], xfmt: f0, yfmt: () => '' }).frame(), ok = c.filter(b => b.good).map(b => b.T), lo = Math.min(...ok), hi = Math.max(...ok), cold = c.filter(b => b.frost).map(b => b.T), warm = c.filter(b => b.heat).map(b => b.T);
      P.clip(() => { if (ok.length > 1) P.area([[lo, 1.6], [hi, 1.6]], 0.6, g.alpha(GOOD_C, 0.25)); c.forEach(b => { P.line([[b.T, 0], [b.T, 1.1]], g.alpha(T['text-3'], 0.7), 1.2); P.dot(b.T, 1.1, 6, b.good ? GOOD_C : BAD_C, '#05080F'); }); });
      if (!c.length) P.tag(-16, 2.6, 'No bottles tested for ' + dayW(p.days) + ' yet', T['text-2']); else { P.tag(-16, 2.75, KINDN[p.kind] + ', ' + dayW(p.days) + ': green good, red spoiled', T['text-2']); if (cold.length && ok.length) P.tag(-16, 2.42, 'too cold: somewhere between ' + deg(Math.max(...cold)) + ' and ' + deg(lo), '#8FCBFF'); if (warm.length && ok.length) P.tag(-16, 2.09, 'too warm: somewhere between ' + deg(hi) + ' and ' + deg(Math.min(...warm)), '#FFB08A'); } return;
    }
    if (p.setup === 'build') {
      const L1 = tested(S), top = Math.max(50, ...L1.map(q => q.h * 1.12)), P = g.Plot({ xmin: 0, xmax: 9, ymin: 0, ymax: top, pad: { t: 14 }, xlabel: 'thickness of the wall (cm)', ylabel: 'hours below 10 °C', xticks: [0, 1, 2, 3, 4, 5, 6, 7, 8], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(ORDERS[p.order].h, GOLD, [4, 3]); L1.forEach(q => P.dot(q.wall * 100, q.h, 5, WCOL[q.stuff], '#05080F')); }); P.tag(8.9, ORDERS[p.order].h + top * 0.045, 'the order: ' + ORDERS[p.order].h + ' h', GOLD, 'right'); P.tag(0.15, top * 0.94, L1.length ? 'each dot is one tested box: ' + [...new Set(L1.map(q => q.stuff))].map(k => WALLS[k]).join(', ') : 'no box tested yet', T['text-2']); return;
    }
    if (p.setup === 'test') {
      const W = walkOf(boxOf(S, p.box), p), end = S.rep != null, rows = W.run.rows, lo = end ? Math.min(-6, ...KS.map(k => W.run.bottles[k].min * 1.1)) : -14, hi = end ? Math.max(14, ...KS.map(k => W.run.bottles[k].max * 1.08)) : 20, P = g.Plot({ xmin: 0, xmax: 12, ymin: lo, ymax: hi, pad: { t: 14 }, xlabel: 'hours since 6 in the morning', ylabel: 'temperature of a bottle (°C)', xticks: [0, 2, 4, 6, 8, 10, 12], xfmt: f0, yfmt: f0 }).frame(), col = { touch: '#5FB4FF', middle: '#C9D4E8', lid: '#FF8A5A' };
      P.clip(() => { P.area([[0, 10], [12, 10]], 0, g.alpha(GOOD_C, 0.13)); if (end) KS.forEach(k => P.line(rows.filter(q => q.h <= 12).map(q => [q.h, q[k]]), col[k], 2)); if (on) readings(S, rows, S.ts).forEach(q => P.dot(q[0], q[1], 4, GOLD, '#05080F')); }); P.tag(11.9, lo + (hi - lo) * 0.95, 'gold: what your thermometer wrote down', GOLD, 'right'); if (end) { P.tag(11.9, lo + (hi - lo) * 0.87, 'blue: against a pack', '#8FCBFF', 'right'); P.tag(11.9, lo + (hi - lo) * 0.79, 'grey: in the middle · orange: under the lid', '#C9D4E8', 'right'); } else P.tag(11.9, 1, 'green band: 0 to 10 °C', GOOD_C, 'right'); return;
    }
    if (p.setup === 'compare') {
      const R = pairOf(S), H = RD.ROADS[p.road].hours, at = r => Math.min(S.ts, r.safe), full = S.done; bars(g, [[p.b1, R.a], [p.b2, R.b]].map(([id, r]) => { const v = on ? (full ? r.safe : at(r)) : 0; return { label: 'box ' + id, v, off: !on, txt: hr1(Math.max(0.02, v)), c: on && S.ts >= r.safe && !r.arrives ? BAD_C : GOOD_C }; }), Math.max(H * 1.6, full ? 1.03 * Math.max(R.a.safe, R.b.safe) : 0), full ? 'Hours with every bottle between frost and 10 °C. After the village the clock ran on until a bottle was lost.' : 'Hours with every bottle still between frost and 10 °C.', { v: H, text: 'the village: ' + H + ' h' }); return;
    }
    const L1 = S.log.fixes.filter(x => x.lamps === p.lamps); if (!L1.length) { g.ctx.clearRect(0, 0, g.w, g.h); say(g, 'Each repair you test adds a bar here: how many hours it was worth, on which box.'); return; } const mx = Math.max(8, ...L1.map(x => Math.abs(x.b - x.a))) * 1.05; bars(g, L1.map(x => ({ label: x.from + ' + ' + FIXN[x.fix].replace('seams taped', 'tape').replace(' more wall', ' wall').replace('2 more packs', '2 packs').replace('a white', 'white'), v: Math.max(0, x.b - x.a), txt: (x.b - x.a < -0.05 ? '−' : '+') + Math.abs(x.b - x.a).toFixed(1) + ' h, ' + fixCost(boxOf(S, x.from), x.fix) + ' c.', c: x.fix === 'none' ? '#8794AC' : GOLD })), mx, 'Hours won by each repair, and its price in coins (c.), against the same box without it.');
  }
  function plot2(S, g) {
    const p = S.p, T = g.theme;
    if (p.setup === 'materials') { const L1 = S.log.coats.filter(q => q.tea === p.tea), b0 = L1.length ? L1[0].bare : null; bars(g, [{ label: 'bare', off: b0 == null, v: b0 || 0, txt: b0 == null ? '' : f0(b0) + (p.tea ? ' °C' : ''), c: '#FF8A5A' }].concat(L1.map(q => ({ label: q.name + (q.t ? ', ' + cm(q.t) : ''), v: q.v, txt: f0(q.v) + (p.tea ? ' °C' : ''), c: '#5FB4FF' }))), 100, p.tea ? 'Temperature of the tea after 1½ hours.' : 'Ice left after 1½ hours, out of 100.'); return; }
    if (p.setup === 'define') { const Y = d => Math.log10(d), P = g.Plot({ xmin: -18, xmax: 48, ymin: -0.15, ymax: 2.05, pad: { t: 14, l: 46 }, xlabel: 'temperature (°C)', ylabel: 'days waited', xticks: [-10, 0, 10, 20, 30, 40], yticks: DAYS.map(Y), xfmt: f0, yfmt: v => String(Math.round(Math.pow(10, v))) }).frame(); P.clip(() => S.log.trays.filter(t => t.kind === p.kind).forEach(t => t.b.forEach(b => P.dot(b.T, Y(t.days), 5, b.good ? GOOD_C : BAD_C, '#05080F')))); P.tag(-16, 1.95, 'all your bottles, ' + KINDN[p.kind] + ': green good, red spoiled', T['text-2']); return; }
    if (p.setup === 'build') { const L1 = tested(S), hm = Math.max(64, ...L1.map(q => q.h * 1.1)), P = g.Plot({ xmin: 2, xmax: 14, ymin: 0, ymax: hm, pad: { t: 14 }, xlabel: 'weight of the packed box (kg)', ylabel: 'hours below 10 °C', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.area([[2, hm], [ORDERS[p.order].kg, hm]], ORDERS[p.order].h, g.alpha(GOOD_C, 0.13)); L1.forEach(q => { const W = kgOf(q), ok = q.h >= ORDERS[p.order].h && W.kg.all <= ORDERS[p.order].kg && W.coins.all <= ORDERS[p.order].coins; P.dot(W.kg.all, q.h, 5, ok ? GOOD_C : BAD_C, '#05080F'); }); }); P.tag(2.2, hm * 0.94, 'green field: light enough, and ' + ORDERS[p.order].h + ' h or more', GOOD_C); P.tag(2.2, hm * 0.86, 'red dot inside it: more than ' + ORDERS[p.order].coins + ' coins', T['text-3']); return; }
    if (p.setup === 'test') { const L1 = S.log.walks.filter(q => q.pk === 'ice'), oc = { blanket: '#FF8A7A', wood: '#E6C99A', metal: '#C9D4E8', tub: '#5FB4FF' }, P = g.Plot({ xmin: -2, xmax: 77, ymin: -16, ymax: 6, pad: { t: 14 }, xlabel: 'minutes the packs rested', ylabel: 'coldest moment of any bottle (°C)', xticks: [0, 15, 30, 45, 60, 75], xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(0, '#8FC4FF', [4, 3]); L1.forEach(q => P.dot(q.rest, q.min, 5, oc[q.on], q.ans === 'frost' || q.ans === 'both' ? '#FF3B2E' : '#05080F')); }); P.tag(0, 5, L1.length ? 'one dot for each walk · red rim: a bottle froze' : 'one dot for each walk with frozen packs', T['text-2']); if (L1.length) P.tag(76, -15, [...new Set(L1.map(q => q.on))].map(k => ({ blanket: 'red', wood: 'yellow', metal: 'grey', tub: 'blue' })[k] + ': ' + ONNAME[k].replace(/^a (folded |wooden |thick |tub of )?/, '')).join(' · '), T['text-3'], 'right'); return; }
    if (p.setup === 'compare') { const L1 = S.log.roads.filter(q => q.road === p.road), top = Math.max(32, ...L1.map(q => q.spare * 1.15)), P = g.Plot({ xmin: 2, xmax: 14, ymin: -30, ymax: top, pad: { t: 14 }, xlabel: 'weight of the packed box (kg)', ylabel: 'hours to spare at the village', xfmt: f0, yfmt: f0 }).frame(); P.clip(() => { P.hline(0, GOLD, [4, 3]); L1.forEach(q => P.dot(q.kg, q.spare, 5, q.ok ? GOOD_C : BAD_C, '#05080F')); }); L1.forEach(q => P.tag(q.kg + 0.2, q.spare + top * 0.05, q.id + (q.pk === 'cool' ? ', water' : ''), T['text-2'])); P.tag(13.8, top * 0.88, L1.length ? 'below the line: bottles lost on the way' : LAND[p.road].name + ': no walk yet', T['text-2'], 'right'); return; }
    if (!S.done) { g.ctx.clearRect(0, 0, g.w, g.h); say(g, 'When the test is over: which way the warmth came in, for each of the two boxes.'); return; }
    const b = boxOf(S, p.rbox), n = fixed(b, p.fix), a1 = inflow(b, p.lamps), a2 = inflow(n, p.lamps), KY = [['through the gap', 'seams'], ['through the lid', 'lid'], ['through the sides', 'sides'], ['through the floor', 'floor']], mx = Math.max(...KY.map(k => Math.max(a1[k[1]], a2[k[1]]))) * 1.05, rows = []; KY.forEach(([t, k]) => { rows.push({ label: t + ', ' + b.id, v: a1[k], txt: f1(a1[k]), c: '#8794AC' }, { label: 'twin', v: a2[k], txt: f1(a2[k]), c: GOLD }); }); bars(g, rows, mx, 'Energy that came in, in watts (joules each second), averaged over the time the bottles were safe.');
  }
  /* where the warmth came in: average watts by each way in, until the warmest bottle passed 10 °C */
  const inflow = (b, lamps) => once('way' + !!lamps + JSON.stringify(spec(b)), () => { const h = labHours(b, lamps), r = BX.run(Object.assign({}, RD.HOT, spec(b), { sun: lamps ? SUNLAMP : 0, state: RD.RESTED, hours: Math.max(0.2, h), rows: false })), s = 3600 * Math.max(0.2, h); return { seams: r.path.seams / s, lid: (r.path.lid + r.path.sun) / s, sides: r.path.sides / s, floor: r.path.floor / s }; });

  /* ============================================================
     READOUTS, WORDS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p, no = '–', on = S.go && S.tg > 0.2;
    if (p.setup === 'materials') { const R = raceOf(p), a = rowAt(R.bare.rows, S.ts, 'min'), b = rowAt(R.coat.rows, S.ts, 'min'); return [{ label: p.tea ? 'Bare can' : 'Bare: ice left', value: f0(p.tea ? a.tea : 100 * a.left), unit: p.tea ? '°C' : 'of 100', flag: 'accent' }, { label: p.tea ? 'Can in the coat' : 'In the coat: ice left', value: f0(p.tea ? b.tea : 100 * b.left), unit: p.tea ? '°C' : 'of 100' }, { label: 'Coat', value: coatName(p), hint: pullable(p) ? cm(coatT(p)) + ' thick' : 'one sheet' }, { label: 'Time', value: f0(S.ts), unit: 'min' }]; }
    if (p.setup === 'define' && p.dv === 'order') { const o = S.log.ord; return [{ label: 'Lower limit', value: deg(o.lo), flag: 'accent' }, { label: 'Upper limit', value: deg(o.hi) }, { label: 'Lines sorted', value: String(Object.keys(o.sort).length), unit: 'of 5' }, { label: 'The order', value: o.ok ? 'written' : 'not yet right', hint: ORDERS[p.order].nm }]; }
    if (p.setup === 'define') { const L1 = S.tray ? S.tray.bottles : null; return [{ label: 'Bottles spoiled', value: L1 ? String(L1.filter(b => !b.good).length) : no, unit: 'of 6', flag: 'accent' }, { label: 'By frost', value: L1 ? String(L1.filter(b => b.frost).length) : no }, { label: 'By warmth', value: L1 ? String(L1.filter(b => b.heat).length) : no }, { label: 'You judged rightly', value: S.done ? String(S.judged) : no, unit: 'of 6' }]; }
    if (p.setup === 'build') { if (p.mw === 'four') { const L4 = fourOf(p); return L4.map((b, i) => ({ label: cm(CM[i]) + ' wall', value: on && S.ts >= hotHours(b) ? hrs(hotHours(b)) : no, hint: packWord(b.np), flag: i ? undefined : 'accent' })); } const b = mine(p), W = weight(b), H = hotHours(b); return [{ label: 'Hours below 10 °C', value: S.done ? hrs(H) : no, hint: 'the order: ' + ORDERS[p.order].h + ' h or more', flag: 'accent' }, { label: 'Weight', value: W.kg.all.toFixed(1), unit: 'kg', hint: 'at most 8' }, { label: 'Price', value: String(W.coins.all), unit: 'coins', hint: 'at most ' + ORDERS[p.order].coins }, { label: 'Packs', value: String(b.np), hint: 'room for ' + PK.most(b.wall, { basket: b.basket }) }]; }
    if (p.setup === 'test') { const W = walkOf(boxOf(S, p.box), p), tm = S.rep != null ? S.rep : S.ts, L1 = readings(S, W.run.rows, tm).map(q => q[1]), warn = L1.some(T => T < 0 || T > 10); return [{ label: 'Your thermometer, last reading', value: on ? deg1(L1[L1.length - 1]) : no, hint: FACE[p.place] + ', every ' + everyWord(p), flag: 'accent' }, { label: 'It says', value: on ? (warn ? 'was outside 0 to 10 °C' : 'all well') : no, hint: on ? L1.length + (L1.length === 1 ? ' reading' : ' readings') + ' so far' : '' }, { label: 'The bottles say', value: S.done ? (n => n ? n + ' froze' : 'none froze')(KS.filter(k => icy(W.run, k, 12)).length) : no, hint: 'the shake test in the evening' }, { label: 'Outside', value: f0(rowAt(W.run.rows, tm).out), unit: '°C' }]; }
    if (p.setup === 'compare') { const R = pairOf(S), one = (id, r) => { const W = weight(boxOf(S, id)), lost = on && S.ts >= r.safe && !r.arrives; return { label: 'Box ' + id, value: !on ? no : lost ? 'lost at ' + hr1(r.safe) : S.done ? 'safe' : 'safe so far', hint: kg(W.kg.all) + ', ' + W.coins.all + ' coins' }; }; return [Object.assign(one(p.b1, R.a), { flag: 'accent' }), one(p.b2, R.b), { label: 'Road', value: Cap(LAND[p.road].name), hint: RD.ROADS[p.road].hours + ' h' }, { label: 'Walked', value: f0(S.ts), unit: 'h' }]; }
    const b = boxOf(S, p.rbox), n = fixed(b, p.fix), a = labHours(b, p.lamps), c = labHours(n, p.lamps); return [{ label: 'Box ' + b.id, value: on && S.ts >= a ? hr1(a) : no, flag: 'accent' }, { label: 'Its twin', value: on && S.ts >= c ? hr1(c) : no, hint: FIXN[p.fix] }, { label: 'Worth', value: S.done ? (c - a < -0.05 ? '−' : '+') + Math.abs(c - a).toFixed(1) : no, unit: 'h' }, { label: 'Repair costs', value: String(fixCost(b, p.fix)), unit: fixCost(b, p.fix) === 1 ? 'coin' : 'coins' }];
  }
  const hasCoat = (S, k, f) => !!(S.log && S.log.coats.some(q => !q.tea && q.coat === k && (!f || f(q))));
  const PLAIN = {
    materials: S => { if (!(S.log && S.log.coats.length)) return 'A coat keeps you warm. Then what does it do to ice? Put one block in a coat and see which one lasts.'; const said = ['Energy always goes from warm to cold, so the ice melts either way. A coat does not make warmth. It only slows the energy down. Stuff that does this is called a thermal insulator.']; if (S.log.coats.some(q => q.tea)) said.push('So the same coat keeps ice cold and tea hot.'); if (hasCoat(S, 'foam') && hasCoat(S, 'plastic')) said.push('White foam and solid plastic are the same stuff. The foam slows energy far better, because it is full of bubbles of air that cannot get away.'); if (hasCoat(S, 'metal')) said.push('Painted metal hardly helps: it is a conductor, and energy runs straight through it.'); if (hasCoat(S, 'foil')) said.push('Foil is a metal too, but it is shiny: it sends the glow of the hot walls back.'); if (hasCoat(S, 'panel', q => !/pricked/.test(q.name))) said.push('Best of all is almost nothing between two walls.'); if (hasCoat(S, 'panel', q => /pricked/.test(q.name))) said.push('Prick the panel and air gets in. With no fibres or bubbles to hold it, that air turns round and round and carries energy across.'); if (said.length < 3) said.push('Try white foam, then solid plastic, the same stuff without the bubbles.'); return said.join(' '); },
    define: S => { const L1 = S.log ? S.log.trays : []; if (!L1.length) return 'A box can only be good if you know what it is for. How cold is cold enough? Can it be too cold? Let six bottles tell you.'; const N1 = L1.filter(t => t.kind === 'needle'), P1 = L1.filter(t => t.kind === 'polio'), fr = N1.some(t => t.b.some(b => b.frost)), ht = N1.some(t => t.b.some(b => b.heat)), ph = P1.some(t => t.b.some(b => b.heat)), out = []; if (fr) out.push('Frost spoils the needle kind within hours, and its sticker shows nothing: the sticker only counts warmth.'); if (ht) out.push('Warmth spoils the needle kind too, but slowly.'); else if (N1.length) out.push('Does warmth spoil the needle kind? Leave the bottles longer.'); if (P1.length) out.push('Polio drops take no harm from frost' + (ph ? ', but warmth ruins them much sooner' : '') + '. So each thing you carry needs its own rules.'); if (!N1.length) out.push('Now test the needle kind: the box is for that one.'); if (S.log.orderDone) out.push('You have written the order: criteria say what the box must do, constraints say what limits you. The real rule is 0 to 10 °C. All the warm hours of a bottle’s life add up, so the rule keeps a wide margin.'); else if (fr) out.push('Now write the order for a box: which limits do your bottles ask for?'); return out.join(' '); },
    build: S => { const p = S.p, O = ORDERS[p.order], L1 = tested(S), ok = S.log ? shelf(S).filter(b => !b.lent && passes(b, p.order) && S.log.hot[JSON.stringify(spec(b))] != null) : []; if (!L1.length) return 'The box may not grow on the outside: it has to fit the carrying frame. So every centimetre of wall takes room from the ice.'; return 'A thicker wall lets energy in more slowly, but it leaves less room for ice, and the ice is what takes the energy up. The best box is a trade between the two. ' + (ok.length ? 'You have ' + (ok.length === 1 ? 'one box that passes' : ok.length + ' boxes that pass') + ' the order for ' + O.nm + '. ' + (ok.length === 1 ? 'Can you find a quite different one?' : 'More than one design can be right.') : p.mw === 'four' ? 'Now cut your own box to the order: ' + O.h + ' h, at most 8 kg and at most ' + O.coins + ' coins.' : 'Keep going: ' + O.h + ' h, at most 8 kg and at most ' + O.coins + ' coins.'); },
    test: S => { const L1 = S.log ? S.log.walks : []; if (!L1.length) return 'Twelve hours on foot, up to 43 °C in the shade. The lid stays shut: you have one thermometer in one place. Where will you put it, and how often shall it write?'; const q = L1[L1.length - 1], fz = L1.filter(x => x.ans === 'frost' || x.ans === 'both'), good = L1.filter(x => x.pk === 'ice' && (x.ans === 'none' || x.ans === 'warmth') && x.rest > 0), out = []; if (fz.length) out.push('Packs straight from the freezer are at −20 °C. The thermal energy of the bottle beside them goes into the pack, until the bottle freezes, even in the desert.'); if (good.length) out.push('Rested packs start near 0 °C and stay there while they melt, so they cool without freezing.'); else if (fz.length) out.push('Let the packs rest before you pack them.'); if (q.ans === 'warmth' || q.ans === 'both') out.push(warmWords(boxOf(S, q.box), q.p)); if (good.some(x => x.on === 'metal' || x.on === 'tub')) out.push('Here energy should move fast, so water or a conductor like metal under the packs is a help.'); else if (fz.length) out.push('If you have only 5 minutes, what will you lay them on? Shake one: the real rule is to wait until it rattles.'); if (S.log.missed) out.push('A thermometer knows only its own place, at the moments it writes.'); return out.join(' '); },
    compare: S => { const L1 = S.log ? S.log.roads : []; if (!L1.length) return 'Which box is the better one? It may depend on the road.'; const rd = [...new Set(L1.map(q => q.road))]; return 'First cross out every box that fails a criterion: bottles that froze or got warmer than 10 °C. Then, among those that arrive, weigh what matters: kilograms, coins, hours to spare. ' + (L1.some(q => q.road === 'pass' && q.pk === 'ice' && !q.ok) ? 'On the pass the cold outside turns the packs back to hard ice, and the bottles freeze. ' + (L1.some(q => q.road === 'pass' && q.pk === 'cool' && q.ok && L1.some(z => z.road === 'pass' && z.pk === 'ice' && !z.ok && z.id === q.id)) ? 'The same box with water arrives: its walls now keep warmth in.' : 'What could you put in the packs instead?') : rd.length < 3 ? 'Try the same two boxes on another road.' : 'No box is best on every road.'); },
    redesign: S => { const L1 = S.log ? S.log.fixes : []; if (!L1.length) return 'You may change one thing, so that you know what did it. Look at the box with the thermal camera first: where is it cooler than the room?'; const t = L1.find(x => x.fix === 'seams' && x.b - x.a > 1), w = L1.find(x => x.fix === 'wall' && !x.lamps === !(t && t.lamps) && t && x.from === t.from); return 'The two boxes differ in one thing only, so the extra hours belong to that one thing. ' + (t && w ? 'On box ' + t.from + ' the tape won ' + f1(t.b - t.a) + ' h for 2 coins, and a thicker wall ' + f1(w.b - w.a) + ' h for ' + fixCost(boxOf(S, w.from), 'wall') + '. ' : '') + (t ? (() => { const n = L1.find(x => x.from === t.to && x.fix === 'wall' && !x.lamps === !t.lamps); return n ? 'On box ' + t.to + ', with the gaps shut, the same centimetre of wall won ' + f1(n.b - n.a) + ' h. So the best repair depends on what has been mended already.' : 'With the gaps shut, a thicker wall is worth more than it was before. Go on with box ' + t.to + ' and test it.'; })() : 'Which repair wins the most hours? Test the others on the same box.'); }
  };
  /* why did a bottle get warmer than 10 °C? take one suspect away at a time and walk again */
  function warmWords(b, p) {
    const W = walkOf(b, p).run, at = Math.min(...KS.map(k => W.bottles[k].warmAt == null ? 99 : W.bottles[k].warmAt)), ice = rowAt(W.rows, Math.min(12, at)).ice, ok = (o, q) => { const a = walkOf(Object.assign({}, b, o), Object.assign({}, p, q)).answer; return a !== 'warmth' && a !== 'both'; };
    if (p.pk === 'cool') return 'Water at 5 °C can take up only a little energy before it is warm. Ice takes up far more while it melts.'; if (rested(p).melted >= 0.995) return 'The packs had rested until all their ice was gone. Without ice they are soon warm.'; const who = []; if (p.open && ok({}, { open: 0 })) who.push('the open lid'); if (b.seam === 'loose' && ok({ seam: 'taped' }, {})) who.push('the loose seams, where walking pushes air through the gaps'); if (b.lid === 'dark' && ok({ lid: 'white' }, {})) who.push('the dark lid in the sun');
    if (ice < 0.04) return who.length ? 'The ice ran out before evening. Without ' + who.join(' or ') + ' it would have lasted.' : 'The ice ran out before evening.'; return 'There was still ice, ' + f0(100 * ice) + ' in 100, when a bottle got warmer than 10 °C. ' + (who.length ? 'The warmth came in through ' + who.join(', or ') + ', faster than the ice could take it up.' : 'Too much warmth came in at once: ' + [p.open ? 'the open lid' : '', b.seam === 'loose' ? 'loose seams' : '', b.lid === 'dark' ? 'a dark lid' : 'thin walls'].filter(Boolean).join(', ') + '.');
  }
  /* a box that got too warm on a road although its packs held ice */
  const roadWords = (b, r, road) => { const ice = rowAt(r.rows, r.safe).ice, tight = tightWins(b, { road }); return ice < 0.04 ? 'The ice of box ' + b.id + ' ran out' + (tight ? ' too soon: walking pushes warm air through its loose seams.' : ': too few packs, or walls too thin, for so long a road.') : tight ? 'Box ' + b.id + ' still had ' + f0(100 * ice) + ' in 100 of its ice. But its seams are loose, and walking pushes warm air through the gaps.' : 'The warmth came into box ' + b.id + ' faster than its ice could take it up.'; };
  /* why did water in the packs, or ice, not keep the bottles from freezing on the pass? */
  function coldWords(L1) {
    const b = L1[0], w = Object.assign({}, b), ok = o => RD.walk(Object.assign({}, spec(Object.assign({}, w, o)), { state: 'cool' }), 'pass').arrives, who = []; if (b.seam === 'loose' && ok({ seam: 'taped' })) who.push('the loose seams'); if (b.wall < 0.05 && ok({ wall: 0.05, np: Math.min(b.np, PK.most(0.05, { basket: b.basket })) })) who.push('the thin walls'); const m = PK.most(b.wall, { basket: b.basket }); if (b.np + 2 <= m && ok({ np: m })) who.push('too little water');
    return 'Now it is the bottles that must be kept warm. The water gives its energy slowly, but ' + (who.length ? who.join(' and ') : 'this box') + ' let it out too fast, and the bottles froze.';
  }
  const luck = p => { const r = rested(p); return p.pk !== 'ice' || r.melted >= RS.RATTLE ? '' : 'The packs did not rattle yet. Health workers wait until they do: ' + onWord(p) + ' that takes about ' + rattleMin(p.on) + ' minutes here.'; }, rattleMin = on => once('rattle' + on, () => { let m = 1; while (m < 120 && RS.run({ on, minutes: m, room: 30, packs: 4 }).melted < RS.RATTLE) m++; return m < 10 ? m : 5 * Math.ceil(m / 5); });
  function equation(S) {
    const E = L.E, eq = ' ' + E.op('=') + ' ';
    return { materials: 'ice melted' + eq + 'energy that got through the coat', define: 'a good box' + eq + 'criteria it must meet, constraints it must keep', build: 'hours' + eq + E.frac('energy the ice can take up', 'energy that comes in each hour'), test: 'energy the packs take up' + eq + 'energy from the bottles + energy from outside', compare: 'better box' + eq + 'the one that suits this road', redesign: 'worth of a repair' + eq + 'hours after it − hours before it' }[S.p.setup];
  }
  const EQ_NOTE = {
    materials: 'The sum is worked out for each layer of the coat, with the air and the glow of the warm walls outside it. The empty steel panel has nearly all its air pumped out. When it is pricked, air rushes in. Nothing holds that air still, so it turns round and round, and the panel does worse than cardboard. Shiny foil helps in dry air because it sends the glow back.',
    define: 'The sticker is real: health workers check it on every bottle. The pale square darkens faster when it is warmer. Between −5 and 2 °C there is no hole, because there freezing is a matter of luck. A bottle that is spoiled no longer protects well; it does not become a poison. Everyday rule: keep it between 2 and 8 °C. The test of a cold box allows 0 to 10 °C, far less than a warm day would need, because all the warm hours of a bottle’s life add up. One frost rule serves the whole lab: ice begins once a bottle has been below −2 °C long enough. On the steel block a bottle cools slowly through air; beside a pack it cools within minutes.',
    build: 'Stretch, beyond this grade. A 0.4-litre pack is not filled to the brim: it holds 0.35 kg of water, and 1 kg of ice takes up 334,000 J while it melts. The box is tested with packs that are already 15 in 100 melted. The packs are always 16 cm tall, so in a box with thin walls the lid has to reach down further. Weights, prices and bottles are estimates; the size of the packs and the 43 °C are those of real tests.',
    test: 'The real rule: rest the packs until you can hear the ice move when you shake one, 30 to 45 minutes or more in hot weather. In the lab a pack rattles once 15 in 100 of its ice has melted. In the lab ice begins in a bottle that has been below −2 °C for long enough. So a bottle can be too cold for a while and get away with it. Real bottles are partly a matter of luck. A clear sky looks cold to a thermal camera, because hardly any glow comes from it.',
    compare: 'Hours, temperatures and sun of the three roads are estimates. The warmth of the day comes and goes with the clock. Walking makes a wind of about 1 metre each second, which pushes air through loose seams. So box B, which lasted about 20 h in the still, hot room, lasts only 5 h on the road. With packs of water the lab’s boxes last about a quarter longer than real ones did.',
    redesign: 'A thicker wall costs 5 coins of work besides the stuff, because a whole new box has to be cut. The lamps give 600 W on each square metre, like a strong sun. A dark lid gets very hot, but the thick foam under it lets little of that through. A hot surface is not the same as much energy coming in. Loose seams leave gaps of 2 mm at the floor and under the lid. Cold air is heavy: it runs out below, and warm air slips in above. A loose lid alone would leak much less. Tape leaves about a tenth of the gaps.'
  };

  /* ============================================================
     PREDICTIONS — each worked out from the model at the student's own settings
     ============================================================ */
  const fourAns = p => { const L4 = fourOf(p).map(hotHours), s = L4.slice().sort((a, b) => b - a); return s[0] - s[1] < 1 ? 'same' : 'w' + Math.round(CM[L4.indexOf(s[0])] * 100); };
  const worth = S => { const p = S.p, b = boxOf(S, p.rbox), d = labHours(fixed(b, p.fix), p.lamps) - labHours(b, p.lamps); return d < 0.5 ? 'none' : d < 4 ? 'some' : 'lots'; };
  const PREDICT = {
    materials: { ask: S => { const p = S.p, w = { wool: 'a wool blanket', foam: 'white foam', plastic: 'solid plastic', card: 'cardboard', metal: 'a coat of painted metal', foil: 'shiny foil', panel: 'an empty steel panel' }[p.coat] + (pullable(p) ? ', ' + cm(coatT(p)) + ' thick' : '') + (p.coat === 'wool' && p.squash > 1 ? ' and squashed flat' : '') + (p.coat === 'panel' && p.prick ? ', with a hole pricked in it' : ''); return p.tea ? 'Two cans of tea at 90 °C stand in a room at 30 °C. One is wrapped in ' + w + '. Which tea is hotter after 1½ hours?' : 'Two equal blocks of ice go into a hot room. One is wrapped in ' + w + '. Which block is bigger after 1½ hours?'; }, about: S => JSON.stringify([coatOpt(S.p), coatT(S.p)]), options: S => [{ v: 'bare', label: 'The bare one, clearly' }, { v: 'coat', label: 'The one in the coat, clearly' }, { v: 'same', label: S.p.tea ? 'Nearly the same (within 4 °C)' : 'Nearly the same (within 8 in 100)' }],
      answer: S => raceOf(S.p).answer, now: S => S.p.mv === 'dive' ? 'Go back to the bench and start the test.' : 'Now start it: tap the green ring.', done: S => S.done, why: S => { const p = S.p, a = raceOf(p).answer; return p.coat === 'foil' ? 'The foil is shiny: it sends back much of the glow of the ' + (p.tea ? 'hot can' : 'hot walls') + '. Yet warm air still touches it, and energy runs straight through thin metal.' : p.coat === 'panel' && p.prick ? 'Air got in through the hole. Nothing holds it still, so it turns round and round and carries energy across. Seal the panel and compare.' : p.coat === 'metal' ? 'Energy runs through metal so easily that the coat makes hardly any difference.' : a === 'same' ? 'This coat hardly slows the energy.' : p.tea ? 'The coat that saves ice also keeps tea hot. It slows the energy, whichever way it is going.' : 'The coat has no warmth of its own to give. It slows the energy that comes from the hot room. ' + (p.coat === 'wool' ? 'Tap the ring and look inside it.' : 'Now try another coat.'); } },
    define: { ask: S => 'Your six bottles of ' + GOOD + ' (' + (S.p.kind === 'needle' ? 'the needle kind' : 'polio drops') + ') stand at ' + S.log.put.map(i => HOLES[i]).sort((a, b) => a - b).map(T => (T < 0 ? '−' : '') + Math.abs(T)).join(', ') + ' °C for ' + dayW(S.p.days) + '. Which will be spoiled?', about: S => [S.p.kind, S.p.days, S.log.put.slice().sort((a, b) => a - b).join('-')].join(), options: [{ v: 'cold', label: 'Only some of the coldest' }, { v: 'hot', label: 'Only some of the warmest' }, { v: 'both', label: 'Some at both ends' }, { v: 'none', label: 'None of them' }],
      answer: S => trayOf(S).answer, now: S => S.p.dv === 'order' ? 'Go back to the bottles first.' : S.ts >= 1 ? 'Shake them, tap the ones you would throw away, then check.' : 'Now put the cover on: tap the green ring.', done: S => S.done, why: S => { const a = trayOf(S).answer, k = S.p.kind; return a === 'cold' ? 'Frost did it, within hours. Look at the stickers: they still seem perfect, because they only count warmth. Would the warm ones last two weeks?' : a === 'hot' ? (k === 'polio' ? 'Polio drops can stand frost, but not warmth.' : 'None stood in the frost, but the warm ones ran out of time.') : a === 'both' ? 'Frost is quick, warmth is slow. Two dangers, one at each end. Now write the order for a box.' : 'None was cold enough to freeze or warm for long enough. Put a bottle at each end, or wait longer.'; } },
    build: { ask: S => S.p.mw === 'four' ? 'Four boxes, the same size outside, with walls of 2, 4, 6 and 8 cm of ' + WALLS[S.p.stuff] + '. ' + (S.p.fit >= 18 ? 'Each gets as many ice-packs as fit.' : 'Each gets ' + S.p.fit + ' ice-packs, if they fit.') + ' Which keeps its bottles cold longest?' : 'You are going to build your own box. How long will your first one keep its bottles below 10 °C in the hot room?', about: S => S.p.mw === 'four' ? ['four', S.p.stuff, S.p.fit].join() : 'mine', options: S => S.p.mw === 'four' ? [{ v: 'w2', label: '2 cm walls' }, { v: 'w4', label: '4 cm walls' }, { v: 'w6', label: '6 cm walls' }, { v: 'w8', label: '8 cm walls' }, { v: 'same', label: 'No real difference' }] : [{ v: 'a', label: 'Less than 8 hours' }, { v: 'b', label: '8 to 15 hours' }, { v: 'c', label: '15 to 30 hours' }, { v: 'd', label: 'More than 30 hours' }],
      answer: S => { if (S.p.mw === 'four') return fourAns(S.p); const h = hotHours(mine(S.p)); return h < 8 ? 'a' : h < 15 ? 'b' : h <= 30 ? 'c' : 'd'; }, now: S => S.p.mw === 'four' ? 'Now put the lids on: tap the green ring.' : 'Now build it: pull the wall, add packs. Then tap the green ring.', done: S => S.done, why: S => { const p = S.p; if (p.mw !== 'four') { const b = mine(p); return 'It lasted ' + hrs(hotHours(b)) + '. ' + (passes(b, p.order) ? 'It passes the order. Can you make a quite different one that passes too?' : 'It does not pass yet. Change one thing and test again.'); } const L4 = fourOf(p), a = fourAns(p); return (L4[3].np === 0 ? 'At 8 cm no pack fits any more, so that box was warm in less than an hour. ' : '') + (a === 'w4' ? 'Six-centimetre walls slow the energy more, but they left room for only ' + L4[2].np + ' packs, against ' + L4[1].np + '.' : a === 'w6' ? (L4[0].np === L4[2].np ? 'With the same few packs in each, the thicker wall wins, as long as the packs still fit.' : 'The packs differ less here, so the thicker wall wins, as long as packs still fit.') : 'Wall and ice pull against each other.'); } },
    test: { ask: S => { const p = S.p; return 'The box walks through the desert from 6 in the morning to 6 in the evening. ' + (p.pk === 'cool' ? 'Its packs hold cool water at 5 °C.' : p.rest ? 'Its ice-packs left the freezer at −20 °C and rested ' + p.rest + ' min ' + onWord(p) + '.' : 'Its ice-packs come straight from the freezer at −20 °C.') + ' What will go wrong in the box by evening?'; }, about: S => [S.p.box, S.p.pk, S.p.pk === 'cool' ? '' : [S.p.on, S.p.rest].join(), S.p.open].join('|'), options: [{ v: 'warmth', label: 'A bottle gets warmer than 10 °C' }, { v: 'frost', label: 'A bottle freezes' }, { v: 'both', label: 'Both happen' }, { v: 'none', label: 'Neither happens' }],
      answer: S => walkOf(boxOf(S, S.p.box), S.p).answer, now: S => S.ts >= 12 ? 'Evening: shake the bottles.' : 'Now shut the box and walk: tap the green ring.', done: S => S.done, why: S => { const p = S.p, W = walkOf(boxOf(S, p.box), p), f = W.run.firstFrost, a = W.answer, L1 = readings(S, W.run.rows, 12), blind = a !== 'none' && !L1.some(q => q[1] < 0 || q[1] > 10), low = Math.min(...KS.map(k => W.run.bottles[k].min)), out = []; if (a === 'frost' || a === 'both') out.push('The first bottle froze only ' + hrs(f) + ' after leaving, in the desert.'); if (a === 'warmth' || a === 'both') out.push(warmWords(boxOf(S, p.box), p)); if (a === 'none') out.push(low < -0.5 ? 'You were lucky: one bottle went down to ' + deg1(low) + ', only not for long enough to freeze. The rule says never below 0 °C.' : p.pk === 'ice' && p.rest ? 'Resting took the hard cold out of the packs, and there was still ice enough.' : ''); if (a === 'none') out.push(luck(p)); if (blind) out.push('Your thermometer never noticed. Now see the day again, from inside.'); else if (a === 'frost') out.push('Now rest the packs first.'); return out.filter(Boolean).join(' '); } },
    compare: { ask: S => { const p = S.p, d = b => 'box ' + b.id + ' (' + cm(b.wall) + ' of ' + WALLS[b.stuff] + ', ' + packWord(b.np) + (b.seam === 'loose' ? ', loose seams' : '') + (b.lid === 'dark' ? ', dark lid' : '') + ')'; return Cap(d(boxOf(S, p.b1))) + ' and ' + d(boxOf(S, p.b2)) + ' walk ' + RD.ROADS[p.road].hours + ' hours through ' + LAND[p.road].nm + ', ' + LAND[p.road].out + ', with packs of ' + (p.pk2 === 'ice' ? 'rested ice' : 'cool water') + '. Which bring all their bottles between frost and 10 °C?'; }, about: S => [S.p.b1, S.p.b2, S.p.road, S.p.pk2].join(), options: S => [{ v: 'first', label: 'Only box ' + S.p.b1 }, { v: 'second', label: S.p.b1 === S.p.b2 ? 'Only its twin' : 'Only box ' + S.p.b2 }, { v: 'both', label: 'Both' }, { v: 'neither', label: 'Neither' }],
      answer: S => pairOf(S).answer, now: 'Now let them walk: tap the green ring.', done: S => S.done, why: S => { const R = pairOf(S), a = R.answer, p = S.p; return a === 'both' ? same(boxOf(S, p.b1), boxOf(S, p.b2)) ? 'Two equal boxes, two equal ends: the test is fair. Now send two different ones.' : 'Both keep the rule, so now other things count. Tap the one you would send: which is lighter, which is cheaper?' : a === 'neither' ? (p.road === 'pass' ? (p.pk2 === 'cool' ? coldWords([boxOf(S, p.b1), boxOf(S, p.b2)]) : 'It is colder outside than the packs. They froze hard again, and then the bottles did. What if the packs held water?') : p.pk2 === 'cool' ? 'Cool water can take up only a little energy before it is warm. Ice takes up far more while it melts.' : [...new Set([roadWords(boxOf(S, p.b1), R.a, p.road), roadWords(boxOf(S, p.b2), R.b, p.road)])].join(' ')) : 'Box ' + (R.a.arrives ? p.b2 : p.b1) + ' lost its bottles to ' + (R.a.why || R.b.why) + '. ' + (p.road === 'pass' ? (p.pk2 === 'cool' ? coldWords([boxOf(S, R.a.arrives ? p.b2 : p.b1)]) : 'Outside it is colder than the packs. They froze hard again, and then the bottles did.') : p.pk2 === 'cool' ? 'Its cool water could take up only a little energy.' : roadWords(boxOf(S, R.a.arrives ? p.b2 : p.b1), R.a.arrives ? R.b : R.a, p.road)) + ' Would it be the same on another road?'; } },
    redesign: { ask: S => { const p = S.p, b = boxOf(S, p.rbox); return 'Box ' + b.id + ' has ' + cm(b.wall) + ' of ' + WALLS[b.stuff] + ', ' + packWord(b.np) + ', ' + (b.seam === 'taped' ? 'taped' : 'loose') + ' seams and a ' + b.lid + ' lid. ' + (p.fix === 'none' ? 'Its twin gets no repair at all.' : 'Its twin gets ' + { seams: 'tape round the seams', wall: '1 cm more wall', packs: '2 more packs', white: 'a white lid' }[p.fix] + '.') + (p.lamps ? ' The sun lamps are on.' : '') + ' How many hours will the twin win?'; }, about: S => [S.p.rbox, S.p.fix, S.p.lamps].join(), options: [{ v: 'none', label: 'None, or less than half an hour' }, { v: 'some', label: 'Half an hour to 4 hours' }, { v: 'lots', label: 'More than 4 hours' }],
      answer: worth, now: S => 'Now start the test: tap the green ring. ' + (S.p.view === 'eye' ? 'You can look through the thermal camera first.' : ''), done: S => S.done, why: S => { const p = S.p, b = boxOf(S, p.rbox), d = labHours(fixed(b, p.fix), p.lamps) - labHours(b, p.lamps), a = inflow(b, p.lamps), t = f1(Math.abs(d)) + ' h. '; return p.fix === 'none' ? 'Two equal boxes, two equal results. That is how you know the test is fair.' : p.fix === 'seams' ? 'It won ' + t + 'Through the gaps came ' + f1(a.seams) + ' joules each second: cold air ran out at the floor, and warm air slipped in under the lid. Now go on with the new box. What is a thicker wall worth this time?' : p.fix === 'wall' ? 'It won ' + t + (b.seam === 'loose' ? 'A thicker wall does nothing about the gaps. Try the tape.' : 'Most of the energy comes through the sides, so a thicker wall helps' + (b.from && boxOf(S, b.from).id === b.from && boxOf(S, b.from).seam === 'loose' ? ', and more so now that the gaps are shut.' : '.')) : p.fix === 'packs' ? 'It won ' + t + 'More ice can take up more energy. It also makes the box heavier.' : (Math.abs(d) < 0.05 ? 'It won nothing. ' : 'It won ' + t) + (p.lamps ? 'The dark lid was the hottest place of all, yet the thick foam under it lets little of that energy in. White helps, but not much.' : 'Without sun there is nothing for white to send away.'); } }
  };
  /* ============================================================
     REGISTRATION
     ============================================================ */
  const wallOpt = Object.keys(WALLS).map(k => ({ value: k, label: Cap(WALLS[k]) })), boxSel = (key, label) => ({ key, type: 'select', label, restructure: true, rebuild: true, options: BOXOPT });
  const PUT0 = [0, 2, 3, 5, 8, 11], lossWith = S => fourOf(preset({ fit: 4 }));
  L.register({
    id: 'g6c-design-studio',
    grade: 6, unit: '6C', topics: ['C5'],
    subject: 'engineering',
    chapter: 'Energy, Heat and Thermal Systems',
    name: 'The Thermal Design Studio — A Box for the Long Road',
    exams: ['NGSS MS-PS3-3', 'NGSS MS-ETS1-1', 'NGSS MS-ETS1-2', 'NGSS MS-ETS1-3', 'NGSS MS-ETS1-4', 'CAST'],
    weight: 'Design challenge',
    is3D: true,
    autoplay: true,
    stageHint: S => { const p = S.p, d = S.done; return 'Drag to turn · scroll to zoom · ' + { materials: p.mv === 'dive' ? 'gold ring: back to the bench' : d ? 'gold rings: look inside the coat, or change something' : 'gold rings: pull the coat, change the coat', define: p.dv === 'order' ? 'gold rings: set the limits, sort the lines' : d ? 'gold rings: write the order, or change something' : S.ts >= 1 ? 'shake, then tap the bottles you would throw away' : S.go ? 'the days go by' : 'gold rings: drag a bottle to another hole', build: d ? 'gold ring: change something' : S.go ? 'in the hot room' : p.mw === 'four' ? 'gold ring: how many packs each box may have' : 'gold rings: pull the wall, add packs, tape the seams', test: S.rep != null ? 'gold rings: the time of day, the thermal camera’s edge' : d ? 'gold rings: see the day from inside, or change something' : S.ts >= 12 ? 'green ring: shake the bottles' : S.go ? 'the box is on its way' : p.pk === 'cool' ? 'gold rings: move the thermometer, change the box' : 'gold rings: rest the packs, move the thermometer', compare: d ? (pairOf(S).answer === 'neither' ? 'gold ring: change something' : 'gold rings: tap the box you would send') : S.go ? 'the boxes are on their way' : 'gold rings: drag a box from the shelf to a road', redesign: d ? (S.log.next && S.log.next !== p.rbox ? 'gold rings: go on with the new box, or change something' : 'gold ring: change something') : S.go ? 'gold ring: the thermal camera' : 'gold rings: drag a repair to the twin' }[p.setup]; },
    predict: PREDICT,
    skipWord: 'Skip the guess',
    plain: S => { const t = PLAIN[S.p.setup]; return typeof t === 'function' ? t(S) : t; },
    lede: '<b>Some villages can only be reached on foot.</b> A health worker walks there with bottles of ' + GOOD + ' in a cold box. You are the designer. Find out what a wall can do and what the bottles can stand, write the order, then cut and pack a box to it. ' +
      'Send it down a desert road, look at it with a <b>thermal camera</b>, and make it better, one repair at a time.',
    params: preset({}),
    presets: [
      { name: 'Ice in a wool blanket', params: preset({}) },
      { name: 'Ice in solid plastic', params: preset({ coat: 'plastic' }) },
      { name: 'Ice in painted metal', params: preset({ coat: 'metal' }) },
      { name: 'Hot tea in a wool blanket', params: preset({ tea: true }) },
      { name: 'Six bottles, one day', params: preset({ setup: 'define' }) },
      { name: 'Six bottles, two weeks', params: preset({ setup: 'define', days: 14 }) },
      { name: 'Polio drops, one week', params: preset({ setup: 'define', kind: 'polio', days: 7 }) },
      { name: 'Write the order', params: preset({ setup: 'define', dv: 'order' }) },
      { name: 'Four walls, as many packs as fit', params: preset({ setup: 'build' }) },
      { name: 'Four walls, four packs each', params: preset({ setup: 'build', fit: 4 }) },
      { name: 'Build your own box', params: preset({ setup: 'build', mw: 'mine' }) },
      { name: 'Packs straight from the freezer', params: preset({ setup: 'test' }) },
      { name: 'Five minutes on a metal plate', params: preset({ setup: 'test', on: 'metal', rest: 5 }) },
      { name: 'Packs of cool water', params: preset({ setup: 'test', pk: 'cool' }) },
      { name: 'Two boxes through the desert', params: preset({ setup: 'compare' }) },
      { name: 'Two boxes along the forest river', params: preset({ setup: 'compare', road: 'forest' }) },
      { name: 'Two boxes over the mountain pass', params: preset({ setup: 'compare', road: 'pass' }) },
      { name: 'A thicker wall for box B', params: preset({ setup: 'redesign' }) },
      { name: 'Tape for box B', params: preset({ setup: 'redesign', fix: 'seams' }) },
      { name: 'A white lid under the sun lamps', params: preset({ setup: 'redesign', fix: 'white', lamps: true }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: SETUPS }] },
      { group: 'The coat', when: is('materials'), items: [
        { key: 'coat', type: 'select', label: 'Made of', restructure: true, rebuild: true, options: COATK.map(k => ({ value: k, label: Cap(COATS[k]) })) },
        { key: 'thick', label: 'Thickness (not for metal or foil)', min: 0.01, max: 0.04, step: 0.005, fmt: v => cm(v), restructure: true },
        { key: 'squash', type: 'select', label: 'The wool is', restructure: true, when: S => S.p.coat === 'wool', options: [{ value: 1, label: 'Fluffy' }, { value: 2, label: 'Squashed to half' }, { value: 3, label: 'Squashed to a third' }] },
        { key: 'prick', type: 'toggle', label: 'Prick a hole in the panel', restructure: true, when: S => S.p.coat === 'panel' }] },
      { group: 'What it covers', when: is('materials'), items: [
        { key: 'tea', type: 'select', label: 'In the coat', restructure: true, options: [{ value: false, label: 'Ice, in a hot room' }, { value: true, label: 'Hot tea, in a room at 30 °C' }] }] },
      { group: 'Look at', when: is('define'), items: [
        { key: 'dv', type: 'select', label: 'On the bench', restructure: true, rebuild: true, options: [{ value: 'tray', label: 'The bottles' }, { value: 'order', label: 'The order for a box' }] }] },
      { group: 'The order is for', when: S => S.p.setup === 'define' && S.p.dv === 'order' || S.p.setup === 'build' && S.p.mw === 'mine', items: [
        { key: 'order', type: 'select', label: 'A village', restructure: true, options: [{ value: 'near', label: 'One day away' }, { value: 'far', label: 'Two days away' }] }] },
      { group: 'The bottles', when: S => S.p.setup === 'define' && S.p.dv === 'tray', items: [
        { key: 'kind', type: 'select', label: 'Kind', restructure: true, options: [{ value: 'needle', label: 'Needle kind' }, { value: 'polio', label: 'Polio drops' }] },
        { key: 'days', type: 'select', label: 'Leave them for', restructure: true, options: DAYS.map(d => ({ value: d, label: dayW(d) })) }] },
      { group: 'Into the hot room', when: is('build'), items: [
        { key: 'mw', type: 'select', label: 'Test', restructure: true, rebuild: true, options: [{ value: 'four', label: 'Four walls side by side' }, { value: 'mine', label: 'My own box' }] },
        { key: 'stuff', type: 'select', label: 'Walls of', restructure: true, options: wallOpt }] },
      { group: 'Packs', when: S => S.p.setup === 'build' && S.p.mw === 'four', items: [
        { key: 'fit', label: 'Packs for each box, if they fit', min: 2, max: 18, step: 2, fmt: v => v >= 18 ? 'all that fit' : String(v), restructure: true }] },
      { group: 'Your box', when: S => S.p.setup === 'build' && S.p.mw === 'mine', items: [
        { key: 'wall', label: 'Thickness of the wall', min: 0.01, max: 0.08, step: 0.01, fmt: v => cm(v), restructure: true },
        { key: 'np', label: 'Ice-packs, if they fit', min: 0, max: 18, step: 1, fmt: f0, restructure: true },
        { key: 'seam', type: 'select', label: 'Seams', restructure: true, options: [{ value: 'taped', label: 'Taped' }, { value: 'loose', label: 'Loose' }] },
        { key: 'lid', type: 'select', label: 'Lid', restructure: true, options: [{ value: 'white', label: 'White' }, { value: 'dark', label: 'Dark' }] },
        { key: 'basket', type: 'select', label: 'Basket', restructure: true, options: [{ value: 0.10, label: '10 cm wide' }, { value: 0.08, label: '8 cm wide, fewer bottles' }] }] },
      { group: 'The box', when: is('test'), items: [boxSel('box', 'Take')] },
      { group: 'The packs', when: is('test'), items: [
        { key: 'pk', type: 'select', label: 'Filled with', restructure: true, rebuild: true, options: [{ value: 'ice', label: 'Ice, from the freezer' }, { value: 'cool', label: 'Cool water, 5 °C' }] },
        { key: 'rest', label: 'Let them rest', min: 0, max: 75, step: 1, unit: 'min', fmt: f0, restructure: true, when: S => S.p.pk === 'ice' },
        { key: 'on', type: 'select', label: 'Lay them on', restructure: true, when: S => S.p.pk === 'ice', options: ONS.map(k => ({ value: k, label: Cap(ONNAME[k]) })) }] },
      { group: 'Your thermometer', when: is('test'), items: [
        { key: 'place', type: 'select', label: 'Put it', restructure: true, options: KS.map(k => ({ value: k, label: Cap(FACE[k]) })) },
        { key: 'step', type: 'select', label: 'It writes down a number', display: true, options: [{ value: 1 / 6, label: 'Every 10 minutes' }, { value: 1, label: 'Every hour' }, { value: 4, label: 'Every 4 hours' }] }] },
      { group: 'On the way', when: is('test'), items: [
        { key: 'open', type: 'select', label: 'Lid open at three villages', restructure: true, options: [{ value: 0, label: 'Not at all' }, { value: 1, label: 'A quick look, 20 s' }, { value: 2, label: '10 minutes' }, { value: 3, label: 'A long chat, 1 hour' }] }] },
      { group: 'The road', when: is('compare'), items: [
        { key: 'road', type: 'select', label: 'Through', restructure: true, options: [{ value: 'desert', label: 'The desert, 12 h' }, { value: 'forest', label: 'The river forest, 30 h' }, { value: 'pass', label: 'The mountain pass, 24 h' }] }] },
      { group: 'Two boxes', when: is('compare'), items: [boxSel('b1', 'First box'), boxSel('b2', 'Second box'),
        { key: 'pk2', type: 'select', label: 'Packs in both', restructure: true, options: [{ value: 'ice', label: 'Rested ice' }, { value: 'cool', label: 'Cool water, 5 °C' }] }] },
      { group: 'The box', when: is('redesign'), items: [boxSel('rbox', 'Repair box'),
        { key: 'fix', type: 'select', label: 'One repair for its twin', restructure: true, options: [{ value: 'none', label: 'Nothing: is the test fair?' }, { value: 'seams', label: 'Tape round the seams' }, { value: 'wall', label: '1 cm more wall' }, { value: 'packs', label: '2 more packs' }, { value: 'white', label: 'A white lid' }] }] },
      { group: 'The room', when: is('redesign'), items: [
        { key: 'lamps', type: 'toggle', label: 'Sun lamps on', restructure: true },
        { key: 'view', type: 'select', label: 'Look with', display: true, options: [{ value: 'eye', label: 'Your eyes' }, { value: 'ir', label: 'The thermal camera' }] }] }
    ],
    setup,
    step,
    drawStage, onDrag, bloom: false,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ materials: S.p.tea ? 'The tea cools' : 'Water from the ice', define: 'The safe range, as far as you know it', build: 'Hours and wall', test: 'What your thermometer wrote', compare: 'How far each box is safe', redesign: 'What each repair was worth' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ materials: 'Your coats', define: 'Temperature and time', build: 'Hours and weight', test: 'Rest and frost', compare: 'Weight and hours to spare', redesign: 'Where the warmth comes in' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts,
    equation,
    eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-PS3-3 · CAST pattern: comparing two materials',
        q: 'Test ice in 2 cm of white foam, then in 2 cm of solid plastic, the same stuff without bubbles. How many more millilitres of water drip from the ice in solid plastic after 1½ hours?',
        params: preset({ coat: 'plastic' }),
        predict: { label: 'extra water', unit: 'mL', tol: 0.08 },
        measure: S => MT.race({ coat: 'plastic', thick: 0.02 }).coat.water - MT.race({ coat: 'foam', thick: 0.02 }).coat.water,
        working: 'The glasses read about 283 mL and 88 mL. 283 − 88 = <b>about 195 mL</b>. The bubbles of trapped air make that difference.' },
      { source: 'NGSS MS-ETS1-1 · CAST pattern: finding the limits of a problem',
        q: 'Put bottles of the needle kind at −15, −5, 2, 8, 25 and 45 °C and leave them for 14 days. How many are spoiled?',
        params: preset({ setup: 'define', days: 14 }),
        predict: { label: 'spoiled', unit: 'of 6', tol: 0.02 },
        measure: S => DF.tray({ kind: 'needle', places: PUT0.map(i => HOLES[i]), days: 14 }).bottles.filter(b => !b.good).length,
        working: 'The two in the frost and the one at 45 °C: <b>3</b>. After one day it was only the two frozen ones.' },
      { source: 'NGSS MS-ETS1-4 · CAST pattern: changing one part of a design',
        q: 'All four foam boxes get the same 4 packs. How many hours does the one with 6 cm walls last?',
        params: preset({ setup: 'build', fit: 4 }),
        predict: { label: 'time', unit: 'h', tol: 0.05 },
        measure: S => hotHours(lossWith(S)[2]),
        working: '<b>About 22 h</b>, more than twice as long as 2 cm walls. With equal ice the thicker wall wins, until the packs no longer fit.' },
      { source: 'NGSS MS-ETS1-1 · CAST pattern: working within a constraint',
        q: 'Your box has 3 cm walls of white foam. How many packs can it hold before it weighs more than 8 kg?',
        params: preset({ setup: 'build', mw: 'mine', wall: 0.03, np: 4 }),
        predict: { label: 'packs', unit: '', tol: 0.02 },
        measure: S => { let n = 0; while (n < PK.most(0.03, { basket: 0.10 }) && weight({ stuff: "foam", wall: 0.03, np: n + 1, basket: 0.10, seam: "taped", lid: "white" }).kg.all <= 8) n++; return n; },
        working: 'Add packs and watch the scale. With <b>12 packs</b> it reads 7.9 kg; the next one makes it 8.3 kg. There would be room for 14.' },
      { source: 'NGSS MS-ETS1-3 · CAST pattern: reading a graph of test data',
        q: 'Box A walks with packs straight from the freezer. Put the thermometer against a pack, writing every 10 minutes. What is the coldest number it writes down?',
        params: preset({ setup: 'test', place: 'touch', step: 1 / 6 }),
        predict: { label: 'coldest reading', unit: '°C', tol: 0.08 },
        measure: S => { const r = walkOf(LENT[0], preset({})).run; let m = 99; for (let k = 0; k <= 72; k++) m = Math.min(m, rowAt(r.rows, k / 6).touch); return m; },
        working: '<b>About −12 °C</b>, within the first hour. By the afternoon the same bottle reads near 0 °C again. A thermometer that writes only every 4 hours would miss it.' },
      { source: 'NGSS MS-ETS1-2 · CAST pattern: judging designs against criteria',
        q: 'Boxes C and D walk 30 hours through the river forest with rested ice. How many hours before the village does the first bottle in box C pass 10 °C?',
        params: preset({ setup: 'compare', road: 'forest' }),
        predict: { label: 'too short by', unit: 'h', tol: 0.08 },
        measure: S => 30 - RD.walk(Object.assign({}, spec(LENT[2]), { state: RD.RESTED }), 'forest').safe,
        working: 'Its first bottle passes 10 °C at about 23.7 h. 30 − 23.7 = <b>about 6.3 h</b> too short. In the desert, a shorter road, the same box arrives.' },
      { source: 'NGSS MS-ETS1-4 · CAST pattern: testing one change at a time',
        q: 'Box B gets tape round its seams. How many hours does the tape win?',
        params: preset({ setup: 'redesign', fix: 'seams' }),
        predict: { label: 'hours won', unit: 'h', tol: 0.08 },
        measure: S => labHours(fixed(LENT[1], 'seams'), false) - labHours(LENT[1], false),
        working: '26.5 h with tape, 19.5 h without: <b>about 7.0 h</b> for 2 coins. One more centimetre of wall wins about 3.3 h and costs 6 coins.' },
      { source: 'Stretch · beyond this grade: an energy sum',
        q: 'A box holds 1,600 g of ice. Each gram takes up 334 J as it melts, and 10 J come in through the walls each second. How many hours until the ice is gone?',
        params: preset({ setup: 'build', mw: 'mine' }),
        predict: { label: 'time', unit: 'h', tol: 0.03 },
        measure: S => 1600 * 334 / 10 / 3600,
        working: '1,600 × 334 = 534,400 J. 534,400 ÷ 10 = 53,440 s. 53,440 ÷ 3,600 = <b>about 14.8 h</b>.' }
    ],
    walkthrough: [
      { title: 'A coat for ice', ask: 'One block of ice is bare, the other wears a wool blanket. Which will be bigger after 1½ hours in a hot room?',
        reveal: '<b>The one in the blanket.</b> A coat has no warmth of its own. It slows energy down. Tap the ring and look inside the wool.', params: preset({}) },
      { title: 'How cold is cold enough?', ask: 'Six bottles spend one day in a steel block, from −15 °C to 45 °C. Which of them will be spoiled?',
        reveal: '<b>Only the two frozen ones.</b> Shaken, they fall to flakes. The sticker did not warn you, because it only counts warmth. Now try 14 days.', params: preset({ setup: 'define' }) },
      { title: 'Write the order', live: true, ask: 'A box must do some things, and some things limit you. Set the two limits on the thermometer, sort the five lines, then check. Which lines are constraints?',
        reveal: '<b>Weight, price and size.</b> They limit the designer. Keeping the bottles safe, for long enough, is what the box must do: those are the criteria.', params: preset({ setup: 'define', dv: 'order' }) },
      { title: 'How thick a wall?', ask: 'Four boxes, equal outside. Walls of 2, 4, 6 and 8 cm, as many ice-packs as fit. Which stays cold longest?',
        reveal: '<b>4 cm.</b> Thicker walls take the room the ice needs. At 8 cm not one pack fits.', params: preset({ setup: 'build' }) },
      { title: 'Your own box', live: true, ask: 'Now you: at least 30 hours in the hot room, at most 8 kg, at most 40 coins. Pull the wall, add packs, and test it. What did you have to give up?',
        reveal: '<b>There is no perfect box.</b> 6 cm of foam with 6 packs passes and is light. 4 cm with 10 packs lasts longer and weighs 7 kg. Now build for the near village: only 30 coins. What do you use instead of foam? Each gives up something else.', params: preset({ setup: 'build', mw: 'mine' }) },
      { title: 'Into the desert', ask: 'Ice-packs straight from the freezer, twelve hours in the desert. By evening, what will have gone wrong: a bottle too warm, or a bottle frozen?',
        reveal: '<b>Frost</b>, within half an hour of leaving. The packs were at −20 °C, and the bottles beside them gave up their energy. Did your thermometer notice? See the day again from inside.', params: preset({ setup: 'test' }) },
      { title: 'Only five minutes', live: true, ask: 'The packs must rest, but you have only 5 minutes. Lay them on the blanket, the board, the metal plate or in the tub. Which saves the bottles best?',
        reveal: '<b>The tub.</b> After 5 minutes in water the packs rattle: that is the real rule. The metal plate comes second. This once you want energy to move fast, so the blanket is the worst choice. A good designer can speed energy up as well as slow it down.', params: preset({ setup: 'test', on: 'blanket', rest: 5 }) },
      { title: 'Which box would you send?', ask: 'Box C is light and box D is heavy with ice. Both set out on 30 hours through the river forest. Which bring their bottles safely?',
        reveal: '<b>Only box D.</b> Now send both through the desert, a shorter road. There both arrive, and the light one is the better choice.', params: preset({ setup: 'compare', road: 'forest' }) },
      { title: 'One repair', ask: 'The seams of box B are loose, at the floor and under the lid. You may tape them, and nothing else. How many hours will the tape win?',
        reveal: '<b>About 7 hours</b>, for 2 coins. Now try a thicker wall on the same box. Which was the better buy?', params: preset({ setup: 'redesign', fix: 'seams' }) }
    ],
    quiz: [
      { q: 'Why does a wool blanket help ice last longer in a hot room?', options: ['Wool is cold', 'It slows the energy coming from the room', 'It gives the ice its own warmth', 'It takes the water away'], answer: 1,
        why: 'A blanket is not cold or warm by itself. It slows energy, whichever way the energy is going.' },
      { q: 'White foam and solid plastic can be the same stuff. Why is foam the better coat?', options: ['It is white', 'It is lighter to carry', 'It is full of bubbles of air that cannot move away', 'It is harder'], answer: 2,
        why: 'Air passes energy on slowly, as long as it cannot wander about.' },
      { q: 'A box may not grow on the outside. What happens when you make its walls thicker and thicker?', options: ['It always gets better', 'At first it gets better, then there is too little room for ice', 'It always gets worse', 'Nothing changes'], answer: 1,
        why: 'Thick walls slow the energy, but the ice has to fit too. The best design is a trade.' },
      { q: 'Two boxes differ in three things, and one lasts longer. What do you know?', options: ['Which of the three things did it', 'All three helped equally', 'Only that one box is better, not why', 'The test was wrong'], answer: 2,
        why: 'To find out what did it, change one thing at a time.' },
      { q: 'When would a designer choose metal instead of foam?', options: ['When energy should move quickly', 'When energy should move slowly', 'When it is cold outside', 'Never'], answer: 0,
        why: 'Metal lets energy through quickly. That is just right for warming up ice-packs, or for a cooking pot.' },
      { q: 'A thermometer in the middle of the box said “all well”, yet a bottle beside an ice-pack froze. What went wrong?', options: ['The thermometer was broken', 'It measured only its own place', 'Bottles freeze at random', 'The box was too thick'], answer: 1,
        why: 'A thermometer tells the temperature where it is. Where and how often you measure decides what you find out.' }
    ],
    notes: '<b>Where this shows up.</b><ul>' +
      '<li><b>Real cold boxes.</b> They are tested in a room at 43 °C, as here. One real box has walls with nearly all the air pumped out. It stays cold for about a month on one load of ice, but it weighs 22 kg empty.</li>' +
      '<li><b>Houses.</b> Builders fill walls with wool or foam, and then hunt for gaps with a thermal camera.</li>' +
      '<li><b>Animals.</b> A bird puffs up its feathers in winter: more air that cannot move away.</li></ul>' +
      '<b>What the lab leaves out.</b> Real ' + GOOD + ' is packed by trained health workers, who follow the rules for each kind. The front wall and the front packs are left out of the pictures, not out of the sums. Prices, weights and the three roads are estimates. Boxes with cool water last about a quarter longer here than in real tests. Whether a bottle just below 0 °C freezes is partly luck; here a fixed rule decides. The dive into the coat shows a few particles, far too big.' +
      '<div class="pyq"><em>Misconception to catch</em> “Blankets make things warm.” Ask: then why does the ice last longer in one?</div>'
  });

  const MODEL = { G6C5, SETUPS, PREDICT, PLAIN, BASE: () => preset({}), LENT, ORDERS, fixCost, sticker, packSays, hotHours, weight, meets, passes, fourOf, fourAns, walkOf, pairOf, raceOf, trayOf, labHours, fixed, fits, inflow, rested, worth, warmWords, judge, limitCheck, coldWords, luck, rattleMin, noFit, roadWords, checkOrder, LINES, readings, sentWords, lossShort, HOLES, COATK, CM };
  L.models = L.models || {};
  L.models['g6c-design-studio'] = MODEL;
})(window.InsightLab);
