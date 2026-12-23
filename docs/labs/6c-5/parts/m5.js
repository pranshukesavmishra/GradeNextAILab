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
    panel: { name: 'flat steel panel with nothing inside', k: 0.0075, rho: 200, c: 800, e: 0.9, coin: 5, open: 0.0229 }   // whole panel with its edges 0.008 [Q], middle 0.0034 to 0.006 [O]; pricked 0.0228 and 0.0230 [O] (Energies 2015, 8, 2528)
  };
  /* wool pressed s times thinner: measured from 20 to 60 kg/m3 [O]; held at its lowest value beyond 55 */
  const kWool = rho => { const r = clamp(rho, 20, 54.9); return 0.05916 - 0.0009406 * r + 8.56e-6 * r * r; };
  const WARM = 0.004;                                                                        // foams, wool and card pass 0.4 % more for each degree warmer [Q] (0.036 at 0, 0.039 at 20 °C)
  const kOf = (key, o, Tm) => { const S = STUFF[key], k = key === 'wool' ? kWool(S.rho * ((o && o.squash) || 1)) : key === 'panel' && o && o.prick ? S.open : S.k; return k * (S.sheet || key === 'plastic' ? 1 : 1 + WARM * (Tm - 10)); };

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
    const FROST = { below: -2, dose: 2 };                                                     // a bottle snaps to ice when (degrees below -2) x hours reaches 2 [E], from three published hints (report)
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
      const grace = o.grace == null ? 1 : o.grace, cross = { warm10: null, warm20: null, cold0: null, iceGone: null }, vac = [bSide, bMid, bTop]; let up = null, t = 0, dtBase = o.dt || 60, prevHot = Math.max(load0), prevCold = load0, prevIce = null, hotKey = null, steps = 0, sweeps = 0;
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
        note(); if (o.stop != null && cross.warm10 != null && hotNow > o.stop) break;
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
    const coatOf = o => { const S = STUFF[o.coat]; if (!S) return null; const sq = o.coat === 'wool' ? clamp(o.squash || 1, 1, 3) : 1; return { S, t: S.sheet || o.thick / sq, squash: sq, k: kOf(o.coat, { squash: sq, prick: o.prick }, 20) }; };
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
    const hoursToIce = Tc => Tc >= -2 ? null : 0.5 * Math.log((8 - Tc) / (-2 - Tc)) + box.FROST.dose / (-2 - Tc) + 1.2 * 10 / (-Tc);      // half-hour time constant and 1.2 h of turning to ice at -10 °C [E], set to give the published 110 to 130 min there [O]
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
    function walk(o, road) { const R = ROADS[road], r = box.run(Object.assign({}, o, { out: R.out, sun: R.sun, rh: R.rh, wind: R.wind, hours: o.beyond ? R.hours + o.beyond : R.hours })), warm = r.hours == null ? Infinity : r.hours, safe = Math.min(warm, r.firstFrost); return Object.assign(r, { safe: Math.min(safe, r.ran), lost: safe <= R.hours, why: safe > R.hours ? null : r.firstFrost < warm ? 'frost' : 'warmth', spare: Math.min(safe, r.ran) - R.hours, arrives: safe > R.hours }); }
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
    /* 5: two boxes, one road. Boxes that differ by less than half an hour tie */
    function compare(A, B, road) { const a = roads.walk(Object.assign({ rows: false, beyond: 30 }, A), road), b = roads.walk(Object.assign({ rows: false, beyond: 30 }, B), road); return { a, b, answer: a.arrives && b.arrives ? 'both' : a.arrives ? 'first' : b.arrives ? 'second' : 'neither', further: Math.abs(a.safe - b.safe) < 0.5 ? 'same' : a.safe > b.safe ? 'first' : 'second' }; }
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

