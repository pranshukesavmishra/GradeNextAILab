/* 7B-2 The Conservation of Mass Balance — the models (no drawing, no DOM, no random, no clock).
   Load after model1.js: constants, formulas and vapour pressures come from M7B1.
   Units: g, mL, s, °C, kPa, mmol. Tags as in model1: [NBS] [CRC] [PC]; [EST] = an estimate, no source found.
   A balance reads  mass on the pan − mass of the air it pushes aside. Only CHANGES of that are shown, so a rigid thing's own push cancels. */
(function (root) {
  'use strict';
  const A1 = root.M7B1; if (!A1) throw new Error('model2.js needs model1.js first');
  const { exp, max, min, pow, sqrt, abs, floor, ceil, round } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const { psat, co2Sat, HF } = A1, count = A1.atoms.count, molar = A1.atoms.molar;
  const R = 8.314, P0 = 101.325, ROOM = 20, CW = 4.18, RT = R * 293.15;
  const M = { air: 28.96, co2: molar('CO2'), h2o: molar('H2O'), o2: molar('O2'), n2: molar('N2'), soda: molar('NaHCO3'), acid: molar('HC2H3O2'), naac: molar('NaC2H3O2'), fe: molar('Fe'), mag: molar('Fe3O4'), cell: molar('C6H10O5') };
  const RHO = P0 / RT * M.air / 1000;                                  // 0.001204 g/mL: air at 20 °C, 1 atm (1.204 g/L; damp air 1.199)
  const BOX = 10000;                                                   // mL, the wall: a rigid clear box WITH ITS OWN FLOOR, latched
  const show = (g, res) => { const v = round(g / res + (g < 0 ? -1e-9 : 1e-9)) * res; return abs(v) < res / 2 ? 0 : +v.toFixed(6); };   // what a display with that last digit prints
  const copy = s => { const o = {}; for (const k in s) { const v = s[k]; o[k] = ArrayBuffer.isView(v) ? v.slice() : Array.isArray(v) ? v.map(q => q && typeof q === 'object' ? copy(q) : q) : v && typeof v === 'object' ? copy(v) : v; } return o; };   // a snapshot, for rewind
  const cache = {}, keep = (k, f) => { if (cache[k]) return cache[k]; const ks = Object.keys(cache); if (ks.length > 80) delete cache[ks[0]]; return cache[k] = f(); };
  const subs = (dt, h, f) => { const n = max(1, ceil(dt / h - 1e-9)); for (let i = 0; i < n; i++) f(dt / n); };

  /* ============ 1. closed — a 500 mL fizzy-drink bottle, 100 mL of vinegar, baking soda in a boat ============
     NaHCO3 + CH3COOH → CH3COONa + H2O + CO2. Vinegar 5 %: 0.83 mol/L, 83 mmol: enough for 7.0 g of soda.
     The gas above the liquid is four layers: new gas comes in at the bottom and pushes the air out first. */
  const VH = 420, NL = 4, VEXT = 560;                                  // mL: gas space (520 to the brim − 100); outside volume of the bottle
  const STRETCH = 1.4;                                                 // mL per atm: a thick refillable bottle (0.7 mm wall, E 3 GPa, thin-cylinder formula). A thin throw-away one: 3.2
  const balloonP = V => 2.5 * (1 - exp(-V / 50));                      // kPa over the room inside a small party balloon [EST]
  const closed = {
    init(p) {
      p = p || {}; const fizz = p.mix !== 'cloud', soda = fizz ? clamp(p.soda_g == null ? 2.1 : p.soda_g, 0, 4) : 0, pv = psat(ROOM), n0 = (P0 - pv) * VH / RT;
      const s = { t: 0, mix: fizz ? 'fizz' : 'cloud', top: p.top || 'cap', stretch: p.stretch == null ? STRETCH : p.stretch, boat: fizz ? soda / M.soda * 1000 : 1, sl: 0, acid: 83, x: 0, C: 0, T: ROOM, n0soda: soda / M.soda * 1000,
        air: new Float64Array(NL).fill(n0 / NL), co2: new Float64Array(NL), bAir: 0, bCo2: 0, Vb: 0, wall: false, xAir: 0, xCo2: 0, xW: 0, Pbox: P0, outAir: 0, outCo2: 0, outW: 0, inAir: 0, cloud: 0,
        P: P0, over_atm: 0, change: 0, shown: 0, bub: 0, hiss: 0, flowCo2: 0, flowAir: 0, made_g: 0, left_g: 0, settled: false, done: false, moved: 0 };
      s.nAir0 = n0; if (p.wall) closed._lower(s); return s;
    },
    _lower(s) { s.wall = true; s.Pbox = P0; s.xAir = P0 * (BOX - VEXT - s.Vb - closed._swell(s)) / RT; s.xCo2 = 0; s.xW = 0; },         // the room air already round the bottle is shut in
    _swell: s => s.top === 'cap' ? s.stretch * max(0, s.over_atm) : 0,
    _lift(s) { s.wall = false; s.Pbox = P0; s.xAir = s.xCo2 = s.xW = 0; },
    /* mass on the pan, worked from what is there now, less the air pushed aside; against the start */
    _items: s => (s.boat * (s.mix === 'fizz' ? 1 : 0) + s.sl) * M.soda / 1000 + s.acid * M.acid / 1000 + s.x * (M.naac + M.h2o) / 1000 + s.C * M.co2 / 1000 + s.air.reduce((a, v, i) => a + v * M.air + s.co2[i] * M.co2, 0) / 1000 + (s.bAir * M.air + s.bCo2 * M.co2) / 1000 - s.outW * M.h2o / 1000,
    _start: s => s.n0soda * M.soda / 1000 + 83 * M.acid / 1000 + s.nAir0 * M.air / 1000,
    step(s, o, dt) {
      const flow = s.outCo2, flowA = s.outAir; subs(dt, 0.1, h => closed._sub(s, o || {}, h));
      s.flowCo2 = (s.outCo2 - flow) * A1.VM / dt; s.flowAir = (s.outAir - flowA) * A1.VM / dt;
      const it = closed._items(s) - closed._start(s), Vout = s.Vb + closed._swell(s), before = s.change;
      s.change = s.wall ? it + (s.xAir * M.air + s.xCo2 * M.co2 + s.xW * M.h2o) / 1000 - (BOX - VEXT) * RHO : it - Vout * RHO;
      s.shown = show(s.change, 0.01); s.made_g = s.x * M.co2 / 1000; s.left_g = (s.outCo2 * M.co2 + s.outAir * M.air + s.outW * M.h2o - s.inAir * M.air) / 1000;
      const still = abs(s.change - before) / dt < 0.002 && s.bub < 0.02; s.moved = still ? s.moved + dt : 0;
      s.settled = s.moved >= 5; s.done = s.settled && s.boat < 1e-6; return s;
    },
    _sub(s, o, h) {
      if (o.wall && !s.wall) closed._lower(s); else if (!o.wall && o.wall != null && s.wall) closed._lift(s);
      const op = s.top === 'none' ? 1 : clamp(+o.open || 0, 0, 1);
      if (s.top === 'balloon' && op > 0.5) { s.outAir += s.bAir; s.outCo2 += s.bCo2; if (s.wall) { s.xAir += s.bAir; s.xCo2 += s.bCo2; } s.bAir = s.bCo2 = s.Vb = 0; s.top = 'none'; }   // pulled off: its gas goes
      const pour = min(s.boat, (s.mix === 'fizz' ? 1.2 / M.soda * 1000 : 0.4) * pow(clamp(+o.tilt || 0, 0, 1), 1.5) * h); s.boat -= pour;       // steeper = faster, 1.2 g/s at most [EST]
      let q = 0, g = 0; const sat = co2Sat(s.T) * 100;                  // mmol held by 100 mL for each atm of CO2
      if (s.mix === 'cloud') { const d = (1 - s.boat - s.cloud) * (1 - exp(-h)); s.cloud += d; q = -HF.caco3 * 20 * d; }                      // 50 + 50 mL of 0.4 mol/L: 20 mmol, 2.00 g of white solid; no gas
      else {
        s.sl += pour; const d = min(s.sl, s.acid, s.sl * 0.09 * s.acid / 83 * h); s.sl -= d; s.acid -= d; s.x += d; s.C += d; q = -10.8 * d;
        const eq = sat * s.co2[0] * NL * R * (s.T + 273.15) / VH / P0, ex = s.C - eq, ref = max(eq, sat * 0.2), k = ex > 0 ? (s.sl > 0.2 && ex > 0.2 * sat ? 0.5 : ex > 0.5 * ref ? 0.12 : 0.004) : 0.004;   // grains make bubbles; without them the gas comes out slowly [EST]
        g = ex * (1 - exp(-k * h)); if (ex > 0 && s.C < sat * 0.98) g = ex * (1 - exp(-0.0005 * h));                                // no bubble can form until the liquid holds more than 1 atm's worth: the first 0.3 g of soda makes gas that stays dissolved
        s.C -= g; s.co2[0] += g; q -= HF.exsolve * g;
      }
      s.bub = clamp(g / h / 1.5, 0, 1); s.T += (q - A1_loss * (s.T - ROOM) * h) / (100 * CW + 50);
      const RTs = R * (s.T + 273.15), pv = psat(s.T), amb = s.wall ? s.Pbox : P0; let n = 0; for (let i = 0; i < NL; i++) n += s.air[i] + s.co2[i];
      const mv = f => { const a = s.air[NL - 1] * f, c = s.co2[NL - 1] * f; s.air[NL - 1] -= a; s.co2[NL - 1] -= c; return [a, c]; };
      const level = () => { let tot = 0; for (let i = 0; i < NL; i++) tot += s.air[i] + s.co2[i]; const tg = tot / NL; for (let i = 0; i < NL - 1; i++) { const m = s.air[i] + s.co2[i], e = m - tg, j = e > 0 ? i : i + 1, f = e / max(1e-9, s.air[j] + s.co2[j]), a = s.air[j] * f, c = s.co2[j] * f; s.air[i] -= a; s.co2[i] -= c; s.air[i + 1] += a; s.co2[i + 1] += c; } };
      level(); const stir = 1 - exp(-h * (1 / 60 + s.bub * 0.15)); for (let i = 0; i < NL - 1; i++) { const a = (s.air[i] - s.air[i + 1]) * stir / 2, c = (s.co2[i] - s.co2[i + 1]) * stir / 2; s.air[i] -= a; s.air[i + 1] += a; s.co2[i] -= c; s.co2[i + 1] += c; }   // slow mixing, quicker with bubbles [EST]
      s.hiss = 0;
      const lose = (a, c) => { const w = (a + c) * pv / max(1, amb - pv); s.outAir += a; s.outCo2 += c; s.outW += w; if (s.wall) { s.xAir += a; s.xCo2 += c; s.xW += w; } };     // gas leaving carries a little water vapour with it
      if (s.top === 'balloon') {
        const cap = (amb + balloonP(s.Vb) - pv) * VH / RTs, e = n - cap;
        if (e > 0) { const [a, c] = mv(min(1, e / (s.air[NL - 1] + s.co2[NL - 1]))); s.bAir += a; s.bCo2 += c; } else { const nb = s.bAir + s.bCo2, f = nb > 0 ? min(1, -e / nb) : 0; s.air[NL - 1] += s.bAir * f; s.co2[NL - 1] += s.bCo2 * f; s.bAir *= 1 - f; s.bCo2 *= 1 - f; }
        s.Vb += ((s.bAir + s.bCo2) * RTs / (amb + balloonP(s.Vb) - pv) - s.Vb) * 0.5; if (s.Vb < 1e-6) s.Vb = 0; s.P = amb + balloonP(s.Vb);
      } else {
        const Vh = VH + (s.top === 'cap' ? s.stretch * max(0, s.over_atm) : 0);
        if (op > 0) {                                                   // through the thread of a loosened cap (1 mm²) or the whole neck; gas leaves at up to the speed of sound
          const cap = (amb - pv) * VH / RTs, e = n - cap, tau = 3.6 / (1 + 350 * op * op * op);
          if (e > 0) { const m = min(e * (1 - exp(-h / tau)), 0.9 * (s.air[NL - 1] + s.co2[NL - 1])), [a, c] = mv(m / (s.air[NL - 1] + s.co2[NL - 1])); lose(a, c); s.hiss = clamp(m / h / 5, 0, 1); }
          else { const a = -e * (1 - exp(-h / tau)); s.air[NL - 1] += a; s.inAir += a; if (s.wall) s.xAir -= a; }
          /* slow swap with the room through the neck: diffusion 0.16 cm²/s × 3.5 cm² ÷ 3 cm = 0.19 mL/s. Even an open bottle keeps drifting down, about 0.01 g in 1–2 minutes */
          const ex = min(0.5, 0.19 * op * h / (VH / NL)), a = s.air[NL - 1] * ex, c = s.co2[NL - 1] * ex; if (c > 1e-12) { s.air[NL - 1] += c; s.co2[NL - 1] -= c; s.outCo2 += c; s.inAir += c; if (s.wall) { s.xCo2 += c; s.xAir -= c; } }
        }
        let m = 0; for (let i = 0; i < NL; i++) m += s.air[i] + s.co2[i]; s.P = m * RTs / Vh + pv;
      }
      s.over_atm = (s.P - amb) / P0; if (abs(s.over_atm) < 1e-6) s.over_atm = 0;
      if (s.wall) s.Pbox = (s.xAir + s.xCo2 + s.xW) * RT / (BOX - VEXT - s.Vb - closed._swell(s));
      s.t += h;
    },
    audit(s) {
      const inC = s.n0soda, nowC = (s.mix === 'fizz' ? s.boat + s.sl : 0) + s.C + s.co2.reduce((a, b) => a + b, 0) + s.bCo2 + s.outCo2, air = s.air.reduce((a, b) => a + b, 0) + s.bAir + s.outAir - s.inAir;
      return { co2Err: inC > 0 ? nowC / inC - 1 : 0, airErr: air / s.nAir0 - 1, massErr_g: closed._items(s) + s.left_g - closed._start(s) };   // on the pan + gone = at the start
    },
    /* the whole run: tip at once, wait, and (cap) optionally open it at openAt s */
    run(p) {
      p = Object.assign({ mix: 'fizz', soda_g: 2.1, top: 'cap', wall: false, openAt: null, t: 120 }, p);
      return keep('c' + JSON.stringify(p), () => { const s = closed.init(p), rows = []; let Pmax = 0; for (let t = 0; t < p.t; t++) { closed.step(s, { tilt: 1, open: p.openAt != null && t >= p.openAt ? 1 : 0, wall: p.wall }, 1); if (s.over_atm > Pmax) Pmax = s.over_atm; rows.push({ t: t + 1, change: s.change, shown: s.shown, over_atm: s.over_atm, Vb: s.Vb }); } return { rows, change: s.change, shown: s.shown, Pmax_atm: Pmax, Vb: s.Vb, made_g: s.made_g, left_g: s.left_g, airOut_g: s.outAir * M.air / 1000, co2Out_g: s.outCo2 * M.co2 / 1000, dissolved_g: s.C * M.co2 / 1000, end: s }; });
    },
    answer: p => { const c = closed.run({ mix: p.mix, soda_g: p.soda_g, top: p.top, wall: !!p.wall }).shown; return c < 0 ? 'less' : c > 0 ? 'more' : 'same'; }
  };
  const A1_loss = 0.24;                                                 // W/K, 100 mL to the room (model1 lossH)

  /* ============ 2. open — a 15 cm strip on a tile: 3.0 g of steel wool or paper ============
     3Fe + 2O2 → Fe3O4 (hot wool in air makes mostly this black oxide): +38.2 % if all of it burned. ΔH −1118.4 kJ/mol [CRC].
     C6H10O5 + 6O2 → 6CO2 + 5H2O. Heat: 13.1 kJ for each gram of oxygen used, true for paper, wood and wax (oxygen-use calorimetry, Huggett 1980). */
  const NC = 40, LEN = 15, O2S = 0.2095;
  const FUEL = {
    wool:  { o2: 2 * M.o2 / (3 * M.fe), gas: 0, co2: 0, h2o: 0, kJ: 1118.4 / (3 * M.fe) * 1000 / 1000, share: f => 0.22 + 0.55 * f, v: f => 0.15 + 0.35 * f, tau: 4, lim: 0.10 },      // g per g burned; share, spark speed (cm/s), 4 s and the 10 % oxygen limit are all [EST]
    paper: { o2: 6 * M.o2 / M.cell, co2: 6 * M.co2 / M.cell, h2o: 5 * M.h2o / M.cell, kJ: 13.1 * 6 * M.o2 / M.cell, share: f => 0.60 + 0.34 * f, v: f => 0.4 + 0.8 * f, tau: 5, lim: 0.17 }   // limit from the oxygen index of paper and cotton, 18–19 % at room temperature, a little lower once warm [EST]
  };
  const open = {
    FUEL,
    init(p) {
      p = p || {}; const kind = p.fuel === 'paper' ? 'paper' : 'wool', s = { t: 0, fuel: kind, m0: clamp(p.m_g || 3, 0.1, 5), fluff: clamp(p.fluff == null ? 0.42 : p.fluff, 0, 1), x: new Float64Array(NC), warm: new Float64Array(NC), lit: new Uint8Array(NC), burnt_g: 0, wall: false, o2in: 0, gasOut: 0, bo2: 0, bn2: 0, bco2: 0, bh2o: 0, ex: 0, o2: O2S, Tbox: ROOM, P: P0, Pmax: 0, W: 0, heat: 0, lift: 0, solid: 0, change: 0, shown: 0, glow: 0, burning: false, ever: false, out: null, done: false, atWall: null };
      s.solid = s.m0; if (p.wall) open._lower(s); return s;
    },
    _lower(s) { const n = P0 * BOX / RT; s.wall = true; s.bo2 = n * O2S * M.o2 / 1000; s.bn2 = n * (1 - O2S) * (M.air - O2S * M.o2) / (1 - O2S) / 1000; s.bco2 = s.bh2o = 0; s.Tbox = ROOM; s.o2 = O2S; s.atWall = s.solid - s.m0; },
    step(s, o, dt) {
      o = o || {}; if (o.wall && !s.wall) open._lower(s); else if (o.wall === false && s.wall) { s.wall = false; s.o2 = O2S; s.P = P0; s.Tbox = ROOM; s.atWall = null; }
      const before = s.burnt_g;
      if (o.light != null) { const i = clamp(floor(o.light * NC), 0, NC - 1); if (s.x[i] < 0.9) { s.lit[i] = 1; s.warm[i] = 1; s.ever = true; s.out = null; } }
      subs(dt, 0.1, h => open._sub(s, h));
      s.W = (s.burnt_g - before) * FUEL[s.fuel].kJ * 1000 / dt; s.heat += (s.W - s.heat) * (1 - exp(-dt / (s.W > s.heat ? 2 : 12)));   // tile and ash cool in about 12 s once it is out [EST]
      s.lift = s.wall ? 0 : 0.0007 * pow(max(0, s.heat), 2 / 3); if (s.lift < 0.003) s.lift = 0;                  // g: rising hot air tugs the pan up; plume push ∝ power^⅔, size [EST]. Shut in, the air's push goes round and cancels
      s.change = s.wall ? s.solid - s.m0 + s.bo2 + s.bn2 + s.bco2 + s.bh2o - P0 * BOX / RT * M.air / 1000 : s.solid - s.m0 - s.lift;
      s.shown = show(s.change, 0.01); s.done = s.ever && !s.burning && s.lift === 0 && s.heat < 1; return s;
    },
    _sub(s, h) {
      const F = FUEL[s.fuel], f = s.fluff, b = F.share(f), phi = clamp((s.o2 - F.lim) / (O2S - F.lim), 0, 1), dx = LEN / NC, mc = s.m0 / NC; let any = 0, hot = 0, d = 0;
      if (phi < 0.02) { for (let i = 0; i < NC; i++) if (s.lit[i]) { s.lit[i] = 0; s.out = 'air'; } }                    // too little oxygen left: it goes out
      for (let i = 0; i < NC; i++) if (s.lit[i]) {
        const e = min(1 - s.x[i], h / F.tau * phi * (0.35 + 1.3 * s.x[i] * (1 - s.x[i]) * 2)); s.x[i] += e; d += e * mc * b; hot = max(hot, 1); any++;
        const w = F.v(f) * phi * h / dx; if (i) s.warm[i - 1] += w; if (i < NC - 1) s.warm[i + 1] += w; if (s.x[i] > 0.999) { s.x[i] = 1; s.lit[i] = 0; }
      }
      for (let i = 0; i < NC; i++) if (!s.lit[i] && s.x[i] < 0.5 && s.warm[i] >= 1 && phi >= 0.02) s.lit[i] = 1;
      let still = 0; for (let i = 0; i < NC; i++) still += s.lit[i]; if (s.burning && !still && !s.out) s.out = 'end'; s.burning = still > 0; s.glow = any / NC;
      const o2 = d * F.o2, c = d * F.co2 || 0, w = d * F.h2o || 0; s.burnt_g += d; s.solid += o2 - c - w; s.o2in += o2; s.gasOut += c + w;
      if (s.wall) {
        s.bo2 -= o2; s.bco2 += c; s.bh2o += w; const n = (s.bo2 / M.o2 + s.bn2 / M.n2 + s.bco2 / M.co2 + s.bh2o / M.h2o) * 1000; s.o2 = s.bo2 / M.o2 * 1000 / n;
        s.Tbox += (0.65 * d * F.kJ * 1000 - 4.0 * (s.Tbox - ROOM) * h) / (8.7 + 60);                                        // 12 g of air, and the skin of the walls that warms with it (60 J/K); 4 W/K out; a third of the heat leaves as light [EST]
        s.P = n * R * (s.Tbox + 273.15) / BOX; s.Pmax = max(s.Pmax, s.P - P0);
      }
      s.t += h;
    },
    audit(s) { const F = FUEL[s.fuel]; return { massErr_g: s.solid + s.gasOut - s.o2in - s.m0, boxErr_g: s.wall ? s.change - s.atWall : 0, o2Err_g: s.o2in - s.burnt_g * F.o2 }; },
    run(p) {
      p = Object.assign({ fuel: 'wool', m_g: 3, fluff: 0.42, light: 0, wall: 'never', dropAt: 15, t: 300 }, p);
      return keep('o' + JSON.stringify(p), () => { const s = open.init({ fuel: p.fuel, m_g: p.m_g, fluff: p.fluff, wall: p.wall === 'before' }), rows = []; let endAt = null; for (let t = 0; t < p.t; t++) { open.step(s, { light: t < 2 ? p.light : null, wall: p.wall === 'before' || (p.wall === 'drop' && t >= p.dropAt) }, 1); rows.push({ t: t + 1, change: s.change, solid: s.solid, o2: s.o2, W: s.W, T: s.Tbox, P: s.P }); if (endAt === null && !s.burning) endAt = t + 1; if (s.done && t > 20) break; } return { rows, change: s.change, shown: s.shown, solid_g: s.solid, o2in_g: s.o2in, gasOut_g: s.gasOut, burnt_g: s.burnt_g, o2: s.o2, Pmax_kPa: s.Pmax, out: s.out, endAt, doneAt: s.t, end: s }; });
    },
    answer: p => p.wall === 'before' ? 'same' : p.wall === 'drop' ? 'asked again' : p.fuel === 'paper' ? 'less' : 'more',
    GAIN_MAX: 2 * M.o2 / (3 * M.fe)                                     // 0.382
  };

  /* ============ 3. atoms — a counting model: whole molecules in, atoms keep their numbers, moulds scoop them out ============ */
  const REACT = {
    water:   { ins: [{ f: 'H2', name: 'hydrogen' }, { f: 'O2', name: 'oxygen' }], outs: [{ f: 'H2O', name: 'water' }] },
    methane: { ins: [{ f: 'CH4', name: 'natural gas' }, { f: 'O2', name: 'oxygen' }], outs: [{ f: 'CO2', name: 'carbon dioxide' }, { f: 'H2O', name: 'water' }] },
    soda:    { ins: [{ f: 'NaHCO3', name: 'baking soda' }, { f: 'HC2H3O2', name: 'acetic acid (in vinegar)' }], outs: [{ f: 'NaC2H3O2', name: 'sodium acetate' }, { f: 'H2O', name: 'water' }, { f: 'CO2', name: 'carbon dioxide' }] },
    rust:    { ins: [{ f: 'Fe', name: 'a piece of iron (1 atom)' }, { f: 'O2', name: 'oxygen' }], outs: [{ f: 'Fe2O3', name: 'a unit of rust' }] }
  };
  const add = (a, b, k) => { for (const e in b) a[e] = (a[e] || 0) + b[e] * k; return a; };
  const pool = (rx, n) => REACT[rx].ins.reduce((a, q, i) => add(a, count(q.f), n[i] || 0), {});
  const same = (a, b) => { for (const e in Object.assign({}, a, b)) if ((a[e] || 0) !== (b[e] || 0)) return false; return true; };
  const sets = {};
  /* the product counts that use most atoms (all of them when the set comes out even) */
  function best(rx, n) {
    const key = rx + n; return sets[key] || (sets[key] = (() => { const P = pool(rx, n), outs = REACT[rx].outs.map(q => count(q.f)), tot = Object.values(P).reduce((a, b) => a + b, 0); let top = { used: -1 };
      const go = (i, left, got) => { if (i === outs.length) { const used = tot - Object.values(left).reduce((a, b) => a + b, 0); if (used > top.used) top = { used, outs: got.slice(), left: Object.assign({}, left) }; return; } for (let k = 0; ; k++) { const l = add(Object.assign({}, left), outs[i], -k); if (Object.values(l).some(v => v < 0)) break; got.push(k); go(i + 1, l, got); got.pop(); } };
      go(0, P, []); return { outs: top.outs, left: top.left, even: tot > 0 && top.used === tot }; })());
  }
  const atoms = {
    REACT, pool, best,
    init(p) { const s = { rx: p.rx, n: [0, 0], atoms: [], made: [], next: 1 }; (p.n || []).forEach((k, i) => { for (let j = 0; j < k; j++) atoms.bring(s, i); }); return s; },
    /* a whole molecule comes to the tray: [{id, el, from}] ; at most six of each */
    bring(s, i) { if (s.n[i] >= 6) return null; s.n[i]++; const q = REACT[s.rx].ins[i], c = count(q.f), got = []; for (const e in c) for (let k = 0; k < c[e]; k++) { const a = { id: s.next++, el: e, from: q.f + '#' + s.n[i], in: null }; s.atoms.push(a); got.push(a); } return got; },
    /* a mould over the tray. ids: the atoms under it (left out: the nearest free ones by number). Closes only on exactly its own atoms */
    scoop(s, j, ids) {
      const f = REACT[s.rx].outs[j].f, need = count(f), under = s.atoms.filter(a => a.in === null && (!ids || ids.includes(a.id))), take = [], extra = [], left = Object.assign({}, need);
      under.forEach(a => { if (left[a.el] > 0) { left[a.el]--; take.push(a); } else extra.push(a); }); const gaps = {}; for (const e in left) if (left[e] > 0) gaps[e] = left[e];
      const closed_ = Object.keys(gaps).length === 0; if (closed_) { s.mk = (s.mk || 0) + 1; const mol = f + '#' + s.mk; take.forEach(a => { a.in = mol; }); s.made.push({ f, mol, ids: take.map(a => a.id) }); }
      return { closed: closed_, gaps, taken: take.map(a => a.id), tooMany: ids ? extra.map(a => a.id) : [] };
    },
    unmake(s, mol) { const k = s.made.findIndex(q => q.mol === mol); if (k < 0) return false; s.made.splice(k, 1); s.atoms.forEach(a => { if (a.in === mol) a.in = null; }); return true; },
    /* pegs: every kind of atom, IN (all brought) and OUT (in closed moulds) */
    pegs(s) { const o = {}; s.atoms.forEach(a => { const q = o[a.el] || (o[a.el] = { in: 0, out: 0 }); q.in++; if (a.in) q.out++; }); return o; },
    bare: s => s.atoms.length > 0 && s.atoms.every(a => a.in !== null),
    /* the guess: only for a set that comes out even */
    answer(rx, n) { const b = best(rx, n), i = n.reduce((a, v) => a + v, 0), o = b.outs.reduce((a, v) => a + v, 0); return { even: b.even, molIn: i, molOut: o, key: !b.even ? null : i === o ? 'same number, same atoms' : 'different number, same atoms', left: b.left }; },
    /* what to bring so that the tray can end bare: the smallest even set that holds this one, or null above six */
    bring_more(rx, n) { let r = null; for (let a = n[0]; a <= 6; a++) for (let b = n[1]; b <= 6; b++) if (a + b > 0 && best(rx, [a, b]).even && (!r || a + b < r[0] + r[1])) r = [a, b]; return r && [r[0] - n[0], r[1] - n[1]]; },
    audit(s) { const P = pool(s.rx, s.n), now = {}; s.atoms.forEach(a => { now[a.el] = (now[a.el] || 0) + 1; }); const seen = new Set(s.atoms.map(a => a.id)); return { ok: same(P, now) && seen.size === s.atoms.length && s.made.every(q => same(count(q.f), q.ids.reduce((c, id) => { const e = s.atoms.find(a => a.id === id).el; c[e] = (c[e] || 0) + 1; return c; }, {}))) }; }
  };

  /* ============ 4. why — the what-if machine ============
     The bottle holds 100 g of 5 % vinegar + 2.1 g of soda. Atoms: 95.0 g water, 5.0 g acetic acid, 2.1 g soda. */
  const NA = 6.02214076e23, MB = 102.1;
  const perMol = f => Object.values(count(f)).reduce((a, b) => a + b, 0);
  const N_SODA = 2.1 / M.soda, ATOMS = NA * (95 / M.h2o * 3 + 5 / M.acid * perMol('HC2H3O2') + N_SODA * perMol('NaHCO3'));
  const REACTING = N_SODA * (M.soda + M.acid);                          // 3.6 g: only this much is in molecules that change partners; the water stands by
  const why = {
    ATOMS, REACTING, M_g: MB, PAIR: perMol('NaHCO3') + perMol('HC2H3O2'), RES: { kitchen: 1, school: 0.01, research: 0.0001 },
    /* rule 'vanish': 1 atom in oneIn, of every kind alike, from all 102 g. rule 'lighter': atoms in the molecules that react each lose 1 part in oneIn. oneIn 0 = none */
    world(p) {
      const res = typeof p.balance === 'number' ? p.balance : why.RES[p.balance || 'school'], n = p.oneIn || 0, base = p.rule === 'lighter' ? REACTING : MB, loss = n > 0 ? base / n : 0, shown = -show(loss, res);
      return { loss_g: loss, shown: shown === 0 ? 0 : shown, seen: shown !== 0, res, atomsIn: ATOMS, atomsOut: p.rule === 'lighter' || !n ? ATOMS : ATOMS * (1 - 1 / n), countMatches: p.rule === 'lighter' || !n, fitsReal: shown === 0 };
    },
    /* the rarest loss this balance would still show (half its last digit) */
    limit: (balance, rule) => (rule === 'lighter' ? REACTING : MB) / (0.5 * (typeof balance === 'number' ? balance : why.RES[balance])),
    /* zoom z = 0 … 22: 10^z pairs of molecules; 23: the whole bottle, water and all */
    zoom(z, x, p) { x = x == null ? 1 : x; const all = z >= 23, pairs = all ? N_SODA * NA : min(pow(10, z), N_SODA * NA), a = all ? ATOMS : pairs * why.PAIR, k = p && p.oneIn && p.rule !== 'lighter' ? 1 / p.oneIn : 0; return { pairs, in: a * x, out: a * x * (1 - k), all }; },   // expected numbers: at small zoom with 'vanish', out is an average
    init(p) { return { t: 0, x: 0, p: Object.assign({ rule: 'vanish', oneIn: 0, balance: 'school' }, p), change: 0, shown: 0, in: 0, out: 0, done: false }; },
    step(s, o, dt) { const w = why.world(s.p); s.x = o && o.run === 0 ? s.x : min(1, 1 - (1 - s.x) * exp(-dt / 5)); if (s.x > 0.999) s.x = 1; s.t += dt; s.change = -w.loss_g * s.x; s.shown = show(s.change, w.res); s.in = ATOMS * s.x; s.out = w.atomsOut * s.x; s.done = s.x === 1; return s; },
    audit(s) { const w = why.world(s.p); return { real: !s.p.oneIn, massErr_g: s.change + w.loss_g * s.x }; }
  };

  /* ============ 5. apply — the books, the runs and the beam ============ */
  const HYDR = molar('MgCl2·6H2O'), MGOH = molar('Mg(OH)2'), HCL = molar('HCl'), WAX = molar('C25H52'), BCC = molar('Cu2CO3(OH)2'), CUO = molar('CuO');
  const BOOK = {
    /* 1.0 g Mg(OH)2 (17.1 mmol) + 100.0 g of 0.40 mol/kg acid (40.0 mmol; 34.3 are used) */
    dish:   { start: 'powder', range: [0.2, 1], lead: 1, ins: [['powder', 1], ['acid', 100]], outs: [['crystals', HYDR / MGOH], ['water', 101 - HYDR / MGOH]], hide: ['water', 'crystals'], secs: 1800 },
    green:  { start: 'green', range: [2, 10], ins: [['green', 1]], outs: [['black', 2 * CUO / BCC], ['gases', 1 - 2 * CUO / BCC]], hide: ['gases', 'black'], secs: 240 },
    /* C25H52 + 38O2 → 25CO2 + 26H2O */
    candle: { start: 'wax', range: [0.5, 2], ins: [['wax', 1], ['oxygen', 38 * M.o2 / WAX]], outs: [['co2', 25 * M.co2 / WAX], ['water', 26 * M.h2o / WAX]], hide: ['oxygen', 'co2'], secs: 540 }     // about 0.11 g of wax a minute [EST]; drying 1800 s and heating 240 s [EST]
  };
  const split = (list, tot) => { const v = list.map(q => floor(q.g * 10 + 1e-6)); let miss = round(tot * 10) - v.reduce((a, b) => a + b, 0); list.map((q, i) => [q.g * 10 - v[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (miss > 0) { v[i]++; miss--; } }); return v.map(x => x / 10); };   // to 0.1 g so that the column adds up
  const apply = {
    BOOK,
    book(kind, amount, hidden) {
      const B = BOOK[kind], a = clamp(amount == null ? (kind === 'green' ? 10 : 1) : amount, B.range[0], B.range[1]), side = l => l.map(([k, f]) => ({ k, g: f * a })), ins = side(B.ins), outs = side(B.outs), tot = ins.reduce((s, q) => s + q.g, 0);
      [ins, outs].forEach(l => { const v = split(l, tot); l.forEach((q, i) => { q.show = v[i]; }); }); const h = hidden || B.hide[0], part = ins.concat(outs).filter(q => q.k === h).pop(), st = ins[0].show;
      return { ins, outs, total: round(tot * 10) / 10, start: { k: B.start, show: st }, hidden: h, hidden_g: part.show, hiddenTrue_g: part.g, answer: part.show === 0 ? 'nothing' : abs(part.show - st) < 0.05 ? 'equal' : part.show > st ? 'more' : 'less' };
    },
    /* where the grams of 1 g-of-powder crystals came from; the powder's own oxygen and hydrogen turned to water, almost all of it dried off */
    origins(a) { a = a == null ? 1 : a; const n = a / MGOH; return { powder: n * 24.305, acid: n * 2 * 35.45, water: n * 6 * M.h2o, total: n * HYDR, powderLost: n * 2 * molar('OH'), spareAcid: (0.040 * a - 2 * n) * HCL }; },
    init(p) { const b = apply.book(p.kind, p.amount, p.hidden); return { t: 0, kind: p.kind, x: 0, go: 0, book: b, now: {}, done: false, trap: 0 }; },
    step(s, o, dt) {                                                    // o.go 0..1: tipped / burner in; o.lapse: times faster than life
      const B = BOOK[s.kind], g = clamp(o && o.go != null ? +o.go : 1, 0, 1); s.go += (g - s.go) * (1 - exp(-dt / 2)); s.x = min(1, s.x + s.go * dt * (o && o.lapse || 1) / B.secs); if (s.x > 0.99999) s.x = 1; s.t += dt;
      const x = s.x; s.now = {}; s.book.ins.forEach(q => { s.now['in_' + q.k] = q.g * (1 - x); }); s.book.outs.forEach(q => { s.now['out_' + q.k] = q.g * x; });
      s.trap = s.book.hidden === 'oxygen' ? s.book.hiddenTrue_g : s.now['out_' + s.book.hidden]; s.done = x === 1; return s;
    },
    audit(s) { let t = 0; for (const k in s.now) t += s.now[k]; return { massErr_g: s.t ? t - s.book.ins.reduce((a, q) => a + q.g, 0) : 0 }; },
    /* gas caught in a soft bag on a beam in air: the bag swells and air holds it up. A stiff, sealed, tared trap reads true */
    bag: (co2_g, water_g) => { const V = co2_g / M.co2 * 1000 * A1.VM; return { V_mL: V, reads_g: co2_g + (water_g || 0) - V * RHO }; },
    WEIGHTS: [50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1],
    weigh: g => { const out = []; let k = round(g * 10); apply.WEIGHTS.forEach(w => { const q = round(w * 10); while (k >= q) { k -= q; out.push(w); } }); return out; }
  };
  /* an oak-and-brass beam: leans towards the heavier pan, swings and settles. a in degrees, + = left pan down; stop at ±12°; 6° for each gram near level [EST] */
  const beam = {
    init: () => ({ a: 0, v: 0, still: 0, level: true, t: 0 }),
    step(s, L, Rg, dt) { const d = L - Rg, eq = 12 * Math.tanh(d * 0.5); subs(dt, 0.05, h => { s.v += (6.0 * (eq - s.a) - 1.6 * s.v) * h; s.a = clamp(s.a + s.v * h, -13, 13); }); const q = abs(s.v) < 0.15 && abs(s.a - eq) < 0.15; s.still = q ? s.still + dt : 0; s.level = abs(d) <= 0.05 + 1e-9; s.t += dt; s.done = s.still >= 3; return s; }
  };

  root.M7B2 = { closed, open, atoms, why, apply, beam, copy, show, RHO, BOX, M, balloonP };
})(typeof globalThis !== 'undefined' ? globalThis : this);
