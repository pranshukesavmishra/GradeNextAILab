/* ============================================================
   GRADE 6 · UNIT B · CELLS, BODIES AND SENSES
   6B-3  Levels of Organization
   (B3.1 The organizational hierarchy; B3.2 Cell specialization; B3.3 Tissues;
    B3.4 Organs; B3.5 Organ systems; B3.6 The organism as the whole system)

   Five benches, each a measurement a biologist makes at one level:
     hierarchy — zoom from a whole body (or a bean plant) down to one
                 molecule, level by level, and count: how many of each fit in
                 the one above, how many cells make the body (3.72 × 10¹³),
                 and whether a bigger animal has bigger cells (it does not).
     special   — the same genes, different jobs, and the physics that makes
                 each shape right: a red cell's disc against a sphere of the
                 same volume (Evans–Fung shape; oxygen loading by diffusion;
                 the narrowest tube it can pass, Canham & Burton), one long
                 neuron against a chain of short cells, root hairs and area.
     tissues   — cells working together: a nerve–muscle preparation in an
                 organ bath (recruitment, summation, tetanus, force ∝ area),
                 skin tape-stripped under an evaporimeter (each layer a
                 resistance to water), a tendon pulled to failure.
     organs    — the stomach: every layer of its wall does a job. The
                 mucus–bicarbonate barrier as reaction–diffusion (surface pH),
                 the muscle grinding a meal until 2 mm bits pass the pylorus.
     systems   — the whole body as stores and flows; knock one organ out and
                 time what fails first: seconds, minutes, days or weeks.
   Registration and every model load without a page; only drawing uses GL3 and A3.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS, GA0 = 0;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  const lerp = (a, b, t) => a + (b - a) * t;
  const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const pr = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - pr : pr; };

  /* ============================================================
     1 · THE HIERARCHY — levels, sizes, counts
     ============================================================ */
  /* each level: its name, the size of one (m), the field the zoom shows it in (m),
     how many there are in the one above, and the anchor of the next level inside it (field px of 1000) */
  const PATHS = {
    human: [
      { lv: 'organism', name: 'an organism: a human', unit: 'body', size: 1.75, field: 2.2, draw: 'body', inst: 'the eye', inUp: 1, next: [14, -146] },
      { lv: 'organ system', name: 'an organ system: circulatory', unit: 'system', size: 1.75, field: 0.62, draw: 'circ', inst: 'the eye', inUp: 1, next: [40, -80], up: '1 of 11 systems' },
      { lv: 'organ', name: 'an organ: the heart', unit: 'heart', size: 0.12, field: 0.16, draw: 'heart', inst: 'the eye', inUp: 1, next: [-60, 80], up: 'one heart, 0.3 kg' },
      { lv: 'tissue', name: 'a tissue: cardiac muscle', unit: 'block', size: 6e-4, field: 7e-4, draw: 'cardiac', inst: 'a light microscope (×40 objective)', inUp: 1, next: [-100, -70], up: 'its wall is 1 cm thick' },
      { lv: 'cell', name: 'a cell: a heart muscle cell', unit: 'cell', size: 1.0e-4, field: 1.4e-4, draw: 'cmcell', inst: 'a light microscope (×100 oil)', inUp: 4.4e9, next: [-200, 160], up: 'cells in the heart' },
      { lv: 'organelle', name: 'an organelle: a mitochondrion', unit: 'mitochondrion', size: 2e-6, field: 3e-6, draw: 'mito', inst: 'an electron microscope', inUp: 6000, next: [200, -50], up: 'in one heart cell' },
      { lv: 'molecule', name: 'a molecule: ATP synthase', unit: 'machine', size: 2.5e-8, field: 4.5e-8, draw: 'atp', inst: 'an electron microscope (cryo-EM)', inUp: 20000, next: [0, 0], up: 'in one mitochondrion' }
    ],
    plant: [
      { lv: 'organism', name: 'an organism: a bean plant', unit: 'plant', size: 0.5, field: 0.75, draw: 'plant', inst: 'the eye', inUp: 1, next: [40, -180] },
      { lv: 'organ system', name: 'an organ system: the shoot', unit: 'system', size: 0.4, field: 0.5, draw: 'shoot', inst: 'the eye', inUp: 1, next: [190, -120], up: 'shoot and root: the two systems' },
      { lv: 'organ', name: 'an organ: a leaf', unit: 'leaf', size: 0.08, field: 0.11, draw: 'leaf', inst: 'the eye', inUp: 9, next: [80, 40], up: 'leaves on this plant' },
      { lv: 'tissue', name: 'tissues: a leaf in section', unit: 'section', size: 3e-4, field: 4.5e-4, draw: 'leafsec', inst: 'a light microscope (×40 objective)', inUp: 1, next: [-30, -160], up: 'the leaf is 0.3 mm thick' },
      { lv: 'cell', name: 'a cell: a palisade cell', unit: 'cell', size: 8e-5, field: 1.0e-4, draw: 'palisade', inst: 'a light microscope (×100 oil)', inUp: 2.4e7, next: [-138, -150], up: 'palisade cells in the leaf' },
      { lv: 'organelle', name: 'an organelle: a chloroplast', unit: 'chloroplast', size: 6e-6, field: 8e-6, draw: 'chloro', inst: 'a light microscope; its insides, an electron microscope', inUp: 40, next: [-30, -40], up: 'in one palisade cell' },
      { lv: 'molecule', name: 'a molecule: chlorophyll', unit: 'molecule', size: 1.5e-9, field: 3e-9, draw: 'chlorophyll', inst: 'X-ray crystallography', inUp: 6e8, next: [0, 0], up: 'in one chloroplast' }
    ]
  };
  const ZMAX = { human: Math.log10(2.2), plant: Math.log10(0.75) }, ZMIN = { human: Math.log10(4.5e-8), plant: Math.log10(3e-9) };
  /* where the zoom is: the level drawn, the next one and how far between (0…1, in log field) */
  function zoomAt(path, z) {
    const P = PATHS[path], W = Math.pow(10, z);
    let i = 0; while (i < P.length - 1 && W <= P[i + 1].field) i++;
    const a = P[i], b = P[i + 1];
    const t = b ? clamp(Math.log(a.field / W) / Math.log(a.field / b.field), 0, 1) : 0;
    return { i, t, W, a, b };
  }
  /* Bianconi et al. 2013 census of a 70 kg adult, grouped */
  const CENSUS = [['red blood cells', 2.63e13], ['other blood & marrow cells', 2.1e12], ['blood-vessel lining', 2.5e12], ['skin & gut lining', 4.6e12], ['liver cells', 2.41e11], ['nerve cells', 8.6e10], ['fat cells', 5.0e10], ['everything else', 0]];
  CENSUS[CENSUS.length - 1][1] = 3.72e13 - CENSUS.slice(0, -1).reduce((u, c) => u + c[1], 0);
  const CELLS_70 = CENSUS.reduce((u, c) => u + c[1], 0);
  /* bigger animals: the same kinds of cell, about the same size, just more of them */
  const ANIMALS = {
    mouse: { name: 'a mouse', kg: 0.025, rbc: 6.6, liver: 21, neuron: 4 },
    cat: { name: 'a cat', kg: 4, rbc: 5.8, liver: 21, neuron: 4 },
    goat: { name: 'a goat', kg: 50, rbc: 3.6, liver: 22, neuron: 4 },
    human: { name: 'a human', kg: 70, rbc: 7.8, liver: 22, neuron: 4 },
    horse: { name: 'a horse', kg: 500, rbc: 5.7, liver: 23, neuron: 4 },
    elephant: { name: 'an elephant', kg: 5000, rbc: 9.2, liver: 24, neuron: 4 }
  };
  const cellsIn = kg => CELLS_70 * kg / 70;

  /* ============================================================
     2 · SPECIALISED CELLS
     ============================================================ */
  /* a red cell: Evans & Fung (1972) — z(r) = ½R√(1−u²)(C0 + C2u² + C4u⁴), R0 = 3.91 µm. A cell that loses
     membrane at constant volume (a spherocyte) rounds up: s = 0 the normal disc, s = 1 a sphere of the same volume */
  const EF = { R0: 3.91, C0: 0.207, C2: 2.003, C4: -1.123 };
  const D_O2 = 1.0e-11;          // m²/s: oxygen moving into a red cell while its haemoglobin fills (binding slows the front)
  const _shape = {};
  function rbcShape(s) {
    const key = Math.round(clamp(s, 0, 1) * 200);
    if (_shape[key]) return _shape[key];
    const ss = key / 200, c0 = EF.C0 + (2 - EF.C0) * ss, c2 = EF.C2 * (1 - ss), c4 = EF.C4 * (1 - ss);
    const zf = u => 0.5 * Math.sqrt(Math.max(0, 1 - u * u)) * (c0 + c2 * u * u + c4 * u ** 4);
    const vol = (f, cc) => { let v = 0; const n = 400; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n; v += 2 * f(u) * TAU * u / n; } return v; };
    const V0 = vol(u => 0.5 * Math.sqrt(Math.max(0, 1 - u * u)) * (EF.C0 + EF.C2 * u * u + EF.C4 * u ** 4)) * EF.R0 ** 3;
    const R = Math.cbrt(V0 / vol(zf));
    let A = 0; const n = 2000;
    for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n; A += 2 * Math.PI * (u0 + u1) / 2 * R * Math.hypot((u1 - u0) * R, (zf(u1) - zf(u0)) * R) * 2; }
    let zmax = 0; for (let i = 0; i <= 100; i++) zmax = Math.max(zmax, zf(i / 100) * R);
    const out = { s: ss, R, D: 2 * R, V: V0, A, z: u => zf(clamp(u, 0, 1)) * R, thick: 2 * zmax, centre: 2 * zf(0) * R };
    out.tube = minTube(A, V0); out.t95 = t95(out);
    _shape[key] = out; return out;
  }
  /* the narrowest round tube a cell can pass without stretching its membrane: a capsule of the same area and volume */
  function minTube(A, V) {
    const f = r => r * A / 2 - 2 / 3 * Math.PI * r ** 3 - V; let lo = 0, hi = Math.sqrt(A / (4 * Math.PI));
    if (f(hi) < 0) return 2 * hi;
    for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (f(m) < 0) lo = m; else hi = m; }
    return lo + hi;
  }
  /* each column of the cell loads through its two faces like a slab of half-thickness z */
  function slabFrac(t, h) { if (h <= 1e-6) return 1; let s = 0; for (let n = 0; n < 30; n++) { const k = 2 * n + 1; s += 8 / (k * k * Math.PI * Math.PI) * Math.exp(-k * k * Math.PI * Math.PI * D_O2 * t / (4 * h * h * 1e-12)); } return 1 - s; }
  function loaded(sh, t) { let v = 0, f = 0; const n = 120; for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, h = sh.z(u), dv = 2 * h * u; v += dv; f += dv * slabFrac(t, h); } return f / v; }
  function t95(sh) { let lo = 0, hi = 10; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (loaded(sh, m) < 0.95) lo = m; else hi = m; } return hi; }
  const frontDepth = t => Math.sqrt(4 * D_O2 * t) * 1e6;       // µm reached from a face, for drawing
  /* neurons: speed from diameter (Hursh: myelinated ≈ 6 m/s per µm; bare ≈ 1 m/s × √d), 0.5 ms at each synapse */
  const SYN = 0.5e-3;
  const speedOf = (d, my) => my ? 6 * d : Math.sqrt(d);
  const oneCell = (L, d, my) => L / speedOf(d, my);
  const nCells = (L, cellUm) => Math.max(1, Math.ceil(L / (cellUm * 1e-6)));
  const chainTime = (L, d, my, cellUm) => oneCell(L, d, my) + (nCells(L, cellUm) - 1) * SYN;
  /* root hairs: 1 cm of root 0.5 mm across; each hair a cylinder 12 µm across */
  const ROOT = { R: 0.25, L: 10, rh: 0.006, Lp: 0.0036 };      // mm; Lp: µL of water per mm² of surface per hour in moist soil
  function rootArea(len, den) { const base = TAU * ROOT.R * ROOT.L, n = den * base; return { base, hairs: n * (TAU * ROOT.rh * len + Math.PI * ROOT.rh * ROOT.rh), n, total: base + n * (TAU * ROOT.rh * len + Math.PI * ROOT.rh * ROOT.rh) }; }
  const uptake = (len, den) => rootArea(len, den).total * ROOT.Lp;
  /* the same genome, different genes switched on */
  const GENES = [['HBB', 'haemoglobin: carries oxygen'], ['SCN1A', 'sodium channel: fires signals'], ['MYH7', 'heart myosin: pulls'], ['KRT14', 'keratin: tough skin'], ['INS', 'insulin: a hormone'], ['ACTB', 'actin: every cell’s skeleton'], ['GAPDH', 'glycolysis: every cell’s energy']];
  const EXPRESS = {
    rbc: { name: 'a red blood cell (as it was made)', on: ['HBB', 'ACTB', 'GAPDH'], note: 'it fills with haemoglobin, then throws out its nucleus' },
    neuron: { name: 'a nerve cell', on: ['SCN1A', 'ACTB', 'GAPDH'], note: 'channels all along its membrane' },
    root: { name: 'a root hair cell (a bean’s genes)', on: ['RHD6', 'PIP2', 'ACT', 'GAPC'], plant: true, note: 'its chloroplast genes are switched off: it is in the dark' }
  };
  const PLANT_GENES = [['RHD6', 'root hair defective 6: makes the hair'], ['PIP2', 'aquaporin: lets water in'], ['LHCB', 'light-harvesting protein (leaf only)'], ['RBCS', 'rubisco: fixes CO₂ (leaf only)'], ['ACT', 'actin: every cell’s skeleton'], ['GAPC', 'glycolysis: every cell’s energy']];

  /* ============================================================
     3 · TISSUES
     ============================================================ */
  /* muscle: each stimulus starts a twitch of the active state; force = Fmax·a/(a + K), K so a single twitch is ¼ of tetanus.
     Fibres are recruited as the stimulus passes their axons' thresholds; Fmax = 22.5 N per cm² of cross-section */
  const SPEC_T = 22.5;                                   // N/cm², the force a square centimetre of muscle can make
  const FIB = { slow: { tc: 0.1, name: 'slow (red) fibres', kc: 0.333 }, fast: { tc: 0.03, name: 'fast (white) fibres', kc: 0.333 } };
  const recruit = V => { const q = Phi((V - 4) / 1.2); return q < 0.005 ? 0 : q; };              // share of fibres whose motor axons fire at V volts
  const twitchA = (t, tc) => t <= 0 ? 0 : (t / tc) * Math.exp(1 - t / tc);
  function forceAt(t, p) {
    const tc = FIB[p.ftype].tc, per = 1 / p.freq, burst = TRAIN; let a = 0;
    const nMax = Math.floor(Math.min(t, burst) / per);
    for (let n = 0; n <= nMax; n++) a += twitchA(t - n * per, tc);
    // force saturates with the active state: 1 − e^(−a/K), K = 3.48 so a single twitch (a = 1) gives ¼ of Fmax
    return SPEC_T * Math.pow(10, p.lcsa) * recruit(p.volt) * (1 - Math.exp(-a / FUSE_K));
  }
  const TRAIN = 1.0, WIN = 1.6, FUSE_K = -1 / Math.log(0.75);                           // a 1 s train of shocks, watched for 1.6 s
  function fuse90(ft) { for (let f = 1; f <= 200; f++) if (1 - Math.exp(-Math.E * FIB[ft].tc * f / FUSE_K) >= 0.9) return f; return 200; }
  function peakForce(p) { let m = 0; for (let t = 0; t <= WIN; t += 0.002) m = Math.max(m, forceAt(t, p)); return m; }
  const fMax = p => SPEC_T * Math.pow(10, p.lcsa) * recruit(p.volt);
  /* skin: water vapour from 100 % humidity under the skin to the room, through the stratum corneum's layers in series */
  const SKIN = { L0: 16, rLayer: 683, rAir: 780, removePer: 0.06 };   // s/m
  const csat = T => 216.7 * 6.112 * Math.exp(17.62 * T / (243.12 + T)) / (T + 273.15);   // g/m³ of water vapour at saturation
  const layersLeft = n => SKIN.L0 * Math.pow(1 - SKIN.removePer, n);
  function tewl(n, rh, Ta) { const dc = csat(32) - rh / 100 * csat(Ta), R = layersLeft(n) * SKIN.rLayer + SKIN.rAir; return Math.max(0, dc / R * 3600); }   // g/m²/h
  /* tendon: a toe region where the crimp straightens (to 3 % strain), then linear (E = 1.2 GPa) to failure at 100 MPa */
  const TEND = { E: 1200, toe: 0.03, uts: 100 };     // MPa
  function strainOf(stress, dig) { const E = TEND.E * (dig ? 0.35 : 1), sToe = E * TEND.toe / 2; return stress <= sToe ? Math.sqrt(2 * stress * TEND.toe / E) : TEND.toe + (stress - sToe) / E; }
  const utsOf = dig => TEND.uts * (dig ? 0.3 : 1);

  /* ============================================================
     4 · THE STOMACH
     ============================================================ */
  /* the mucus–bicarbonate barrier: acid diffuses in from the lumen, bicarbonate out from the lining; they meet at a front
     and neutralise. The lining holds 20 mM bicarbonate at its face while it can secrete enough; past that, acid reaches it.
     D is the one calibrated constant: the effective diffusion of acid in the gel, set so 150 µm of gel and 3 µmol/cm²/h of
     bicarbonate keep the surface near neutral down to lumen pH ≈ 1.4, as microelectrodes find in a healthy stomach. */
  const GEL = { D: 2e-11, cb0: 20 };
  function barrier(pHl, Lum, J) {
    const cL = 1000 * Math.pow(10, -pHl), Lm = Lum * 1e-6, Jm = J * 1e-6 / 1e-4 / 3600;
    const cap = Lm > 0 ? Jm * Lm / GEL.D : 0;
    let cb = Math.min(GEL.cb0, cap - cL), surfH = 0;
    if (cb < 0) { surfH = Math.min(cL, -cb); cb = 0; }
    const xf = cb > 0 ? Lum * cb / (cb + cL) : 0;
    const pHs = cb > 0 ? 6.1 + Math.log10(cb / 1.2) : surfH > 0 ? -Math.log10(surfH / 1000) : 7;
    // pH across the gel, from the lumen (f = 0) to the lining (f = 1)
    const prof = f => { const x = (1 - f) * Lum; if (Lum <= 0) return pHl; if (cb > 0) { if (x > xf) { const h = cL * (x - xf) / Math.max(1e-9, Lum - xf); return -Math.log10(Math.max(1e-7, h / 1000)); } const b = cb * (xf - x) / Math.max(1e-9, xf); return 6.1 + Math.log10(Math.max(0.05, b) / 1.2); } const h = surfH + (cL - surfH) * x / Lum; return -Math.log10(Math.max(1e-7, h / 1000)); };
    return { cL, cb, surfH, xf, pHs, prof, need: GEL.D * (cL + GEL.cb0) / Math.max(Lm, 1e-9) * 1e6 * 1e-4 * 3600 };
  }
  const pepsin = pH => 1 / (1 + Math.exp((pH - 3.6) / 0.4)) * Math.exp(-Math.pow(Math.max(0, 1.8 - pH), 2) / 1.2);
  /* the layers knocked out, as what each does to the inputs */
  const KNOCK = {
    none: { name: 'nothing: a healthy stomach' },
    acid: { name: 'the acid-making cells (a proton-pump blocker)', layer: 'glands' },
    mucus: { name: 'the mucus and bicarbonate (aspirin)', layer: 'gel' },
    muscle: { name: 'the muscle layers (the vagus nerve cut)', layer: 'muscle' },
    blood: { name: 'the blood supply (shock)', layer: 'submucosa' }
  };
  function effective(p) {
    const k = p.knock;
    return {
      pHl: k === 'acid' ? Math.max(p.pHl, 5.5) : p.pHl,
      gel: k === 'mucus' ? p.gel * 0.55 : p.gel,
      hco3: k === 'mucus' ? p.hco3 * 0.35 : k === 'blood' ? p.hco3 * 0.15 : p.hco3,
      muscle: k === 'muscle' ? 0.25 : 1,
      waves: p.waves
    };
  }
  /* churning: 400 bits of a meal; each antral wave catches some and grinds them; bits under 2 mm pass the pylorus */
  const GUT = { N: 400, hit: 0.3, grind: 0.05, pass: 0.035, sieve: 2, hours: 5 };
  function mealRun(bite, waves, muscle, seed) {
    const r = rng(seed || 7), N = GUT.N, d = new Float32Array(N), out = new Uint8Array(N), pos = [];
    for (let i = 0; i < N; i++) { const z = (r() + r() + r() - 1.5) * 1.4; d[i] = bite * Math.exp(0.35 * z); pos.push([r(), r()]); }
    const per = waves > 0 ? 60 / waves : 1e9, nW = waves > 0 ? Math.floor(GUT.hours * 3600 / per) : 0, grind = 1 - GUT.grind * muscle;
    const snaps = [d.slice()], gone = [new Uint8Array(N)], curve = [[0, 0]];
    let done = 0;
    for (let k = 0; k < nW; k++) {
      for (let i = 0; i < N; i++) { if (out[i]) continue; if (r() < GUT.hit) { d[i] *= grind + (1 - grind) * 0.4 * r(); if (d[i] < GUT.sieve && r() < GUT.pass * muscle) { out[i] = 1; done++; } } }
      snaps.push(d.slice()); gone.push(out.slice()); curve.push([(k + 1) * per / 60, done / N]);
    }
    if (!nW) curve.push([GUT.hours * 60, 0]);
    const at = m => { if (!nW) return 0; const k = clamp(Math.floor(m * 60 / per), 0, nW); return curve[k][1]; };
    const t50 = (curve.find(q => q[1] >= 0.5) || [Infinity])[0];
    return { snaps, gone, curve, per, nW, at, t50, left4h: 1 - at(240), pos };
  }

  /* ============================================================
     5 · THE WHOLE BODY — stores, flows and what fails first
     ============================================================ */
  const BODY = { FRC: 2.4, Hb: 1.005, VO2: 0.25, brainStore: 0.008, brainUse: 0.049, ecf: 14 };
  const hill = P => Math.pow(P, 2.7) / (Math.pow(P, 2.7) + Math.pow(26.8, 2.7));
  function satFromStore(T) {
    let lo = 0, hi = Math.min(Math.max(T, 0), BODY.FRC * 0.95);
    for (let k = 0; k < 50; k++) { const Lm = (lo + hi) / 2; if (Lm + BODY.Hb * hill(713 * Lm / BODY.FRC) > T) hi = Lm; else lo = Lm; }
    return hill(713 * lo / BODY.FRC);
  }
  const ACT = { rest: { met: 1, name: 'resting' }, walk: { met: 3.5, name: 'walking' }, run: { met: 8, name: 'running' } };
  const ORGANS = {
    none: { name: 'nothing', what: 'every organ working' },
    heart: { name: 'the heart', what: 'no blood moves: nothing is delivered anywhere' },
    lungs: { name: 'the lungs', what: 'no air in or out: the body lives on the oxygen it holds' },
    liver: { name: 'the liver', what: 'no glucose released between meals' },
    kidneys: { name: 'the kidneys', what: 'no urine: urea and potassium build up' },
    gut: { name: 'the digestive system', what: 'no food or water absorbed' },
    skin: { name: 'the sweat glands of the skin', what: 'no sweating: heat stays in' }
  };
  /* the dangers: each a reading, its normal value and the value that kills or knocks out */
  const DANGER = [
    { k: 'brain', name: 'oxygen in the brain', unit: '%', normal: 100, fail: 0, failName: 'unconscious' },
    { k: 'sat', name: 'oxygen in the blood (SpO₂)', unit: '%', normal: 97.5, fail: 50, failName: 'blackout' },
    { k: 'glu', name: 'blood glucose', unit: 'mM', normal: 5, fail: 2.8, failName: 'too little sugar for the brain' },
    { k: 'temp', name: 'core temperature', unit: '°C', normal: 37, fail: 41, failName: 'heat stroke' },
    { k: 'water', name: 'water lost', unit: 'L', normal: 0, fail: 7, failName: 'too little water to live' },
    { k: 'K', name: 'blood potassium', unit: 'mM', normal: 4.2, fail: 7, failName: 'the heart stops beating' },
    { k: 'urea', name: 'blood urea', unit: 'mM', normal: 5, fail: 40, failName: 'poisoned by its own waste' },
    { k: 'fat', name: 'fat left', unit: 'kg', normal: 12, fail: 1, failName: 'starvation' }
  ];
  const T_END = 120 * 86400;
  /* integrate on a log clock from 1 s to 120 days */
  function bodyRun(p) {
    const k = p.organ, met = ACT[p.act].met, mass = p.mass, s = mass / 70;
    const st = { brain: 100, glu: 5, temp: 37, water: 0, K: 4.2, urea: 5, fat: 12 * s * (p.fatPct / 17) };
    const FA = p.pure ? 0.88 : 0.14, T0 = BODY.FRC * s * FA + BODY.Hb * s * hill(713 * FA);
    let o2 = T0, t = 0;
    const out = [], fails = {};
    const rec = () => {
      const sat = k === 'lungs' || k === 'heart' ? satFromStore(o2 / s) * 100 : 97.5;
      const row = { t, sat, brain: st.brain, glu: st.glu, temp: st.temp, water: st.water, K: st.K, urea: st.urea, fat: st.fat };
      out.push(row);
      DANGER.forEach(d => { if (fails[d.k] != null) return; const v = row[d.k], bad = d.fail > d.normal ? v >= d.fail : v <= d.fail; if (bad) fails[d.k] = t; });
    };
    rec();
    const meals = p.meals;
    while (t < T_END) {
      const dt = Math.max(0.05, t * 0.02), h = Math.min(dt, T_END - t);
      // oxygen
      const use = BODY.VO2 * s * met / 60;
      if (k === 'lungs') o2 -= use * h;
      if (k === 'heart') { st.brain = Math.max(0, st.brain - 100 * BODY.brainUse / BODY.brainStore / 60 * h); o2 -= use * 0.2 * h; }
      else if (k === 'lungs') { const sat = satFromStore(o2 / s); st.brain = clamp(100 * (sat - 0.3) / 0.675, 0, 100); }
      // glucose: brain 5 g/h + the rest 2 g/h × activity; kidneys make 1.5 g/h; meals 3 a day if eating; the liver holds 5 mM
      const hr = (t / 3600) % 24, mealIn = meals && k !== 'gut' ? [7, 12.5, 19].reduce((u, m) => u + (hr >= m && hr < m + 2 ? 40 : 0), 0) : 0;
      const useG = 5 + 2 * met + 8 * Math.max(0, st.glu - 5);          // insulin sends glucose above 5 mM into muscle and fat
      if (k === 'liver' || k === 'heart') st.glu = Math.max(0.2, st.glu + (mealIn * s + 1.5 * s - useG * s) / 3600 * h / (BODY.ecf * s * 0.18));
      else st.glu = 5 + (meals && k !== 'gut' ? 0.8 * (mealIn > 0 ? 1 : 0) : 0);
      // heat: production by activity; dry loss to the air; sweat up to 900 W (about 1.4 L an hour) if the glands work
      const M = 80 * s * met, dry = 5.3 * s * (st.temp - p.airT), need = M - dry;
      const sweat = k === 'skin' || k === 'heart' ? 0 : clamp(need + 400 * (st.temp - 37), 0, 900 * s);
      st.temp += (M - dry - sweat) / (243000 * s) * h;
      // water: 2.5 L a day at rest, plus sweat (2.4 MJ per L); drinking replaces it if the gut absorbs it
      const lossW = (2.5 / 86400 * s * (0.7 + 0.3 * met)) + sweat / 2.43e6;
      const drink = p.drink && k !== 'gut' ? lossW : 0;
      st.water = Math.max(0, st.water + (lossW - drink) * h - (k === 'kidneys' && p.drink ? 1.5 / 86400 * h : 0));
      // kidneys: urea and potassium build up without them
      if (k === 'kidneys') { st.urea += 6 / 86400 * h * (k === 'gut' ? 0.6 : 1); st.K += 0.4 / 86400 * h; }
      // fat: burned for the energy food no longer brings (32 MJ per kg)
      if (k === 'gut' || !meals) st.fat = Math.max(0, st.fat - (7.5e6 * s * (0.6 + 0.4 * met)) / 32e6 / 86400 * h);
      t += h; rec();
      if (out.length > 4000) break;
    }
    return { out, fails, T0 };
  }
  function firstFail(R) { let best = null; Object.keys(R.fails).forEach(key => { if (best == null || R.fails[key] < R.fails[best]) best = key; }); return best; }
  const rowAt = (R, t) => { const o = R.out; let lo = 0, hi = o.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (o[m].t <= t) lo = m; else hi = m; } return o[lo]; };
  const fmtDur = s => !isFinite(s) ? 'never (in 120 days)' : s < 60 ? s.toFixed(s < 10 ? 1 : 0) + ' s' : s < 3600 ? (s / 60).toFixed(1) + ' min' : s < 86400 ? (s / 3600).toFixed(1) + ' h' : (s / 86400).toFixed(1) + ' days';

  /* ============================================================
     SET-UPS AND PARAMETERS
     ============================================================ */
  const SETUPS = [
    { value: 'hierarchy', label: 'Zoom from a body to a molecule', teaches: ['B3.1', 'B3.6'] },
    { value: 'special', label: 'Same genes, different jobs', teaches: ['B3.2'] },
    { value: 'tissues', label: 'Cells working together: tissues', teaches: ['B3.3'] },
    { value: 'organs', label: 'An organ: the stomach, layer by layer', teaches: ['B3.4'] },
    { value: 'systems', label: 'Knock one organ out', teaches: ['B3.5', 'B3.6'] }
  ];
  const is = v => S => S.p.setup === v;
  const BASE = {
    setup: 'hierarchy',
    path: 'human', zoom: Math.log10(2.2), animal: 'human',
    cell: 'rbc', sph: 0, dcap: 4, transit: 0.75, llen: 0, diam: 10, myelin: true, clen: 100, hlen: 0.7, hden: 100,
    tissue: 'muscle', freq: 1, volt: 8, lcsa: Math.log10(0.2), ftype: 'fast', strips: 0, rh: 40, airTs: 22, load: 2000, csaT: 60, digest: false,
    pHl: 2, gel: 150, hco3: 3, bite: 8, waves: 3, knock: 'none', lapse: 900,
    organ: 'lungs', act: 'rest', pure: false, drink: true, meals: true, airT: 22, mass: 70, fatPct: 17
  };
  const SETUP_DEFAULTS = { hierarchy: {}, special: {}, tissues: {}, organs: { lapse: 900 }, systems: {} };
  function preset(o) { return Object.assign({}, BASE, SETUP_DEFAULTS[o.setup || BASE.setup] || {}, o, { pre: 1, auto: 0 }); }   // auto: only the page's own first settings take a tab's defaults; a problem or a preset keeps what it says

  /* ============================================================
     SETTING UP AND RUNNING
     ============================================================ */
  function setup(S) {
    S._places = null;                                   // a fresh start: the labels find their places again
    const p = S.p, first = S._lastSetup === undefined, fresh = p.pre;
    if (first ? p.auto && p.setup !== BASE.setup : (!p.pre && S._lastSetup !== p.setup)) Object.assign(p, SETUP_DEFAULTS[p.setup] || {});
    p.pre = 0; p.auto = 0; S._lastSetup = p.setup; const newSetup = S._lastS !== p.setup; S._lastS = p.setup; if (window.A3_6B) window.A3_6B.ask.sync(S, askKey(p), fresh || newSetup); S.race = 0; S.snap = false;     // a new question: a new prediction
    if (p.setup === 'hierarchy') p.zoom = clamp(p.zoom, ZMIN[p.path], ZMAX[p.path]);
    S.ts = 0; S.hist = []; S._lastRec = -1; S.beat = 0; S.flow = 0;
    S.meal = null; S.bodyR = null; S.lt = 0;
    if (p.setup === 'tissues') { S.trace = []; S.tw = 0; S.reading = tewl(p.strips, p.rh, p.airTs); if (fresh || newSetup) { if (p.tissue === 'skin' || S._goal == null) { S._goal = p.strips || 20; p.strips = 0; S.reading = tewl(0, p.rh, p.airTs); } S.snap = false; if (p.load / p.csaT > utsOf(p.digest)) p.load = 0; } }
    if (p.setup === 'organs') { const E = effective(p); S.meal = mealRun(p.bite, E.waves, E.muscle, 7); S.mealNormal = mealRun(p.bite, 3, 1, 7); }
    if (p.setup === 'systems') { S.bodyR = bodyRun(p); S.lt = 0; }
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.45, phi: 0.2, dist: 2, target: [0, 0, 0], fov: 0.62 }); S.cam.minDist = 0.05; S.cam.maxDist = 80; S.camFor = p.setup; }
  }
  const askKey = p => [p.setup].concat({ hierarchy: [p.path, p.animal], special: [p.cell].concat({ rbc: [p.sph, p.dcap], neuron: [p.llen, p.diam, p.myelin, p.clen], root: [p.hlen, p.hden] }[p.cell]), tissues: [p.tissue].concat({ muscle: [p.freq, p.volt, p.lcsa, p.ftype], skin: [p.rh, p.airTs], tendon: [p.csaT, p.digest] }[p.tissue]), organs: [p.knock, p.pHl, p.gel, p.hco3, p.bite, p.waves], systems: [p.organ, p.act, p.pure, p.drink, p.meals, p.airT, p.mass, p.fatPct] }[p.setup]).join('|');
  function step(S, dt) {
    const p = S.p; if (S._ask !== askKey(p)) { setup(S); return; } if (window.A3_6B && window.A3_6B.ask.hold(S)) return;
    S.beat = 0.5 - 0.5 * Math.cos((S.t || 0) * TAU * 1.2); S.flow = ((S.t || 0) * 0.25) % 1;
    S.ran = (S.ran || 0) + dt; S.race = Math.min(400, (S.race || 0) + dt / 2.6); if (p.setup === 'tissues' && p.tissue === 'tendon') { if (p.load / p.csaT > utsOf(p.digest)) S.snap = true; else if (p.load < 300) S.snap = false; }
    if (p.setup === 'special') S.ts += dt;
    else if (p.setup === 'tissues') {
      if (p.tissue === 'muscle') {
        // play the train at a quarter speed, and keep the trace
        S.tw += dt * 0.25; if (S.tw > WIN + 0.4) { S.tw = 0; S.trace = []; }
        if (S.tw <= WIN) S.trace.push([S.tw, forceAt(S.tw, p)]);
      } else if (p.tissue === 'skin') {
        // the probe reading settles toward the true flux with a 6 s time constant
        S.ts += dt * 4; const target = tewl(p.strips, p.rh, p.airTs); S.reading += (target - S.reading) * (1 - Math.exp(-dt * 4 / 6));
        const m = Math.floor(S.ts); if (m !== S._lastRec) { S._lastRec = m; S.hist.push([S.ts, S.reading]); if (S.hist.length > 400) S.hist.shift(); }
      } else S.ts += dt;
    } else if (p.setup === 'organs') { if (S.ts < GUT.hours * 3600) S.ts = Math.min(GUT.hours * 3600, S.ts + dt * (p.lapse || 1)); }
    else if (p.setup === 'systems') { const f = firstFail(S.bodyR), end = f ? Math.log10(Math.max(1, S.bodyR.fails[f])) + 0.02 : Math.log10(T_END); S.lt = Math.min(end, S.lt + dt * 0.45); }
  }

  /* ============================================================
     THE STAGE
     ============================================================ */
  const mono = (s, w) => (w || 500) + ' ' + s + 'px "IBM Plex Mono",monospace';
  const sci = v => { if (v < 1e4) return Math.round(v).toLocaleString('en-US'); const w = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']].find(q => v >= q[0]), m = v / w[0]; return m >= 1e4 ? Math.round(m / 1000).toLocaleString('en-US') + ',000 ' + w[1] : (m >= 100 ? Math.round(m).toLocaleString('en-US') : m >= 10 ? m.toFixed(0) : m.toFixed(1)) + ' ' + w[1]; };
  const lenT = m => { const f = (v, u) => (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(0) : +v.toFixed(1)) + ' ' + u; return m >= 1 ? +m.toFixed(2) + ' m' : m >= 0.01 ? f(m * 100, 'cm') : m >= 0.001 ? f(m * 1000, 'mm') : m >= 1e-6 ? f(m * 1e6, 'µm') : f(m * 1e9, 'nm'); };
  const fmtMs = s => s >= 60 ? (s / 60).toFixed(1) + ' min' : s >= 1 ? s.toFixed(1) + ' s' : s >= 1e-3 ? (s * 1000).toFixed(s < 0.01 ? 1 : 0) + ' ms' : (s * 1e6).toFixed(0) + ' µs';
  const fmtN = v => v >= 1000 ? Math.round(v).toLocaleString('en-US') + ' N' : v >= 100 ? v.toFixed(0) + ' N' : v >= 1 ? v.toFixed(1) + ' N' : (v * 1000).toFixed(v < 0.01 ? 2 : 0) + ' mN';
  const g3 = () => window.A3_6B ? window.A3_6B.GL() : null, a3 = () => window.A3_6B, uni = (a, b, u) => a.map((x, i) => x + (b[i] - x) * u);

  /* ---------- the question of each set-up, and what counts as its evidence (A3.quiz) ---------- */
  const Q = S => a3() && S._lastS === S.p.setup ? a3().ask.get(S, question, evidence) : null, said = S => S.ran > 0 ? 0 : -1, wait = S => { const A = Q(S); return !!A && said(S) < 0; };
  const persons = n => n.toFixed(1) === '1.0' ? 'one person' : n.toFixed(1) + ' people';
  const levelNow = p => { const Z = zoomAt(p.path, p.zoom); return Z.t > 0.5 && Z.b ? Z.i + 1 : Z.i; };
  const failBand = t => t == null ? 4 : t < 90 ? 0 : t < 3420 ? 1 : t < 172800 ? 2 : 3;
  function question(S) {
    const p = S.p;
    if (p.setup === 'hierarchy') return p.path === 'human' && p.animal !== 'human' ? { q: 'Compare ' + ANIMALS[p.animal].name + ' with a human. What differs most: the size of its cells or the number?', o: ['the size', 'the number'], a: 1, lv: 4 } : { q: 'Dive in, level by level. Which is the first level you need a microscope for?', o: ['organ', 'tissue', 'cell', 'molecule'], a: 1, lv: 3 };
    if (p.setup === 'special') {
      if (p.cell === 'rbc') { const sh = rbcShape(p.sph); return { q: (p.sph > 0.5 ? 'This red cell has lost skin and rounded up. ' : 'A red cell is ' + sh.D.toFixed(1) + ' µm wide. ') + 'Can it get through a ' + p.dcap.toFixed(1) + ' µm capillary?', o: ['yes, it folds', 'yes, without folding', 'no, it gets stuck'], a: sh.D <= p.dcap ? 1 : sh.tube <= p.dcap ? 0 : 2 }; }
      if (p.cell === 'neuron') { const Lm = Math.pow(10, p.llen), k = chainTime(Lm, p.diam, p.myelin, p.clen) / oneCell(Lm, p.diam, p.myelin); return { q: 'The same ' + lenT(Lm) + ': one long nerve cell, or a chain of short ones. How much faster is the long cell?', o: ['about the same', 'up to 20 times', 'over 20 times'], a: k < 1.3 ? 0 : k <= 20 ? 1 : 2 }; }
      const A = rootArea(p.hlen, p.hden), k = A.total / A.base; if (k < 1.05) return { q: 'This root cannot grow hairs. Does it drink as much as a hairy one?', o: ['yes, just as much', 'no, far less'], a: 1, bald: 1 }; return { q: 'With these hairs, how much more water can the root take in than a bald one?', o: ['about the same', '2 to 5 times', 'over 5 times'], a: k < 1.5 ? 0 : k <= 5 ? 1 : 2 };
    }
    if (p.setup === 'tissues') {
      if (p.tissue === 'muscle') { const k = peakForce(p) / Math.max(1e-12, peakForce(Object.assign({}, p, { freq: 0.5 }))); return p.freq >= 2 ? { q: 'One shock gives one twitch. How hard will it pull at ' + p.freq + ' shocks a second?', o: ['the same', 'up to twice', 'more than twice'], a: k < 1.1 ? 0 : k <= 2 ? 1 : 2, k } : { q: 'One shock at ' + p.volt.toFixed(1) + ' volts. Will every fibre in the muscle pull?', o: ['nearly all', 'some of them', 'none'], a: recruit(p.volt) > 0.9 ? 0 : recruit(p.volt) > 0.05 ? 1 : 2, k }; }
      if (p.tissue === 'skin') { const n = S._goal || 20, k = tewl(n, p.rh, p.airTs) / tewl(0, p.rh, p.airTs); return { q: 'Pull off ' + n + ' strips of tape, each with a few dead cells. How much faster will water leak out?', o: ['no faster', 'under twice', 'more than twice'], a: k < 1.1 ? 0 : k <= 2 ? 1 : 2, n, k }; }
      const m = utsOf(p.digest) * p.csaT / 687; return { q: 'How many people can hang from a tendon ' + p.csaT + ' mm² thick' + (p.digest ? ', its collagen eaten away,' : '') + ' before it snaps?', o: ['less than one', '1 to 5', '6 or more'], a: m < 1 ? 0 : m < 5.5 ? 1 : 2, m };
    }
    if (p.setup === 'organs') { const E = effective(p), B = barrier(E.pHl, E.gel, E.hco3); if (p.knock === 'muscle' || p.bite > 11) return { q: (p.knock === 'muscle' ? 'The stomach’s muscle is switched off.' : 'The food was swallowed in ' + p.bite + ' mm lumps.') + ' Will the meal be out of it in 4 hours?', o: ['yes', 'no, some is stuck'], a: S.meal && S.meal.left4h > 0.1 ? 1 : 0, meal: 1 }; return { q: { none: 'The stomach is full of acid. Does the acid reach its own lining?', acid: 'The acid makers are switched off. Does any acid reach the lining?', mucus: 'Aspirin thins the slime. Will acid reach the lining now?', blood: 'The blood supply is cut. Will acid reach the lining now?' }[p.knock], o: ['no, it stays safe', 'yes, it burns'], a: B.surfH > 0 ? 1 : 0 }; }
    const ff = firstFail(S.bodyR), t = ff ? S.bodyR.fails[ff] : null; return { q: { none: 'Every organ works.', heart: 'The heart stops.', lungs: 'The lungs stop.', liver: 'The liver stops.', kidneys: 'The kidneys stop.', gut: 'The stomach and gut stop.', skin: 'The sweat glands stop.' }[p.organ] + ' How long until the body fails' + (p.act === 'rest' ? '?' : ', ' + ACT[p.act].name + '?'), o: ['seconds', 'minutes', 'hours', 'days or weeks', 'never'], a: failBand(t), t, ff };
  }
  function evidence(S, A) {
    const p = S.p, r = S.ran || 0;
    if (p.setup === 'hierarchy') return S._free || levelNow(p) >= A.lv;
    if (p.setup === 'special') return p.cell === 'neuron' ? S.race >= 1 : r > 4;
    if (p.setup === 'tissues') return p.tissue === 'muscle' ? r > 5.2 : p.tissue === 'skin' ? p.strips >= A.n && S.ts > 14 && Math.abs(S.reading / tewl(p.strips, p.rh, p.airTs) - 1) < 0.004 : S.snap || p.load / p.csaT > utsOf(p.digest);
    if (p.setup === 'organs') return A.meal ? S.ts >= 4 * 3600 : r > 4;
    return A.t == null ? S.lt >= Math.log10(T_END) - 0.01 : S.lt >= Math.log10(Math.max(1, A.t));
  }

  /* ---------- the layout: the scene fills the stage, a round window floats on its right ---------- */
  const lay = g => a3().lay(g, 1, { over: 1 });
  const rim = (g, Ly, t, b) => a3().rim(g, Ly, 0, t, b), wide = (f, Ly) => a3().wide(f, Ly), av = (S, Ly) => a3().ask.avoid(S, Ly, Q(S)), box = Ly => ({ x: Ly.c[0][0] - Ly.R, y: Ly.c[0][1] - Ly.R, w: 2 * Ly.R, h: 2 * Ly.R }), near = b => [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].reduce((u, v) => Math.abs(Math.log(v / b)) < Math.abs(Math.log(u / b)) ? v : u, 1);
  const hole = (S, g, Ly, o) => a3().porthole(S, g, Object.assign({ cx: Ly.c[0][0], cy: Ly.c[0][1], R: Ly.R }, o));

  /* ---------- 1 · the dive: each level a scene of its own, the one above it in the window ---------- */
  const LV_T = { body: ['skin opened', 'every organ in its place'], circ: ['heart and blood vessels', 'one of 11 organ systems'], heart: ['the heart', 'beating'], cardiac: ['heart muscle', 'cells joined end to end'], cmcell: ['one heart cell', 'striped fibres that pull'], mito: ['a mitochondrion', 'frees energy from food'], atp: ['ATP synthase', 'a turning machine'], plant: ['a bean plant', 'roots in opened soil'], shoot: ['the shoot', 'one of two organ systems'], leaf: ['a leaf', 'an organ'], leafsec: ['a leaf, in slices', 'three tissues and more'], palisade: ['a palisade cell', 'packed with chloroplasts'], chloro: ['a chloroplast', 'makes food from light'], chlorophyll: ['chlorophyll', 'catches the light'] };
  const SPOT = { body: [0.01, -0.06, 0.20], circ: [0.01, -0.05, 0.20], heart: [0.02, -0.18, -0.12], cardiac: [0, -0.06, 0.0], cmcell: [0.10, -0.01, 0.03], mito: [0.02, -0.01, 0.10], plant: [0.0, 0, 0.30], shoot: [0.22, 0, 0.22], leaf: [0.05, 0, 0.0], leafsec: [-0.05, -0.2, 0.16], palisade: [0.18, -0.02, 0.10], chloro: [0.05, -0.02, 0.0] };
  function drawDive(S, g, Ly) {
    const p = S.p, G = g3(), P = PATHS[p.path], Z = zoomAt(p.path, p.zoom), i = levelNow(p), lv = P[i], up = i ? P[i - 1] : null, frac = Z.i === i ? 1 + 1.3 * Z.t : 0.45 + 1.1 * (Z.t - 0.5), rect = Ly.rect, micro = lv.size < 1e-3, bg = micro ? '#10242E' : '#18212E';
    const mk = d => K => { K.fluid(...(P.find(q => q.draw === d).size < 1e-3 ? ['#2F6476', '#0B1C26'] : p.path === 'plant' ? ['#9FBCC2', '#2C4148'] : ['#51647E', '#121A26'])); const h = K.group(), b = a3().LEVEL[d](K, h); return s => { h.scale.setScalar(s._ds && s._dl === d ? s._ds : 1); if (b.step) b.step(s.t || 0, s.beat || 0); }; };
    S._ds = clamp(frac, 0.4, 2.4) * (lv.draw === 'cmcell' ? 0.74 : 1); S._dl = lv.draw; const tall = lv.draw === 'body' || lv.draw === 'circ', sc = G.scene(S, 'lv|' + lv.draw, mk(lv.draw), { id: lv.draw, focus: [0, 0, 0], radius: 0.85, env: 0.62, key: 2.4, light: [-0.5, -0.9, 0.8], frame: wide([[tall ? Ly.mainH ? -0.34 : -0.56 : Ly.mainH ? -0.62 : lv.draw === 'cmcell' ? -0.74 : -0.92, -0.05, -0.50], [tall ? 0.30 : lv.draw === 'cmcell' ? 0.84 : 0.62, 0.05, tall ? 0.50 : 0.58]], Ly), view: { theta: -1.42, phi: tall ? 0.06 : 0.24 } }); G.draw(g, S, sc, { rect, bg });
    const L = []; if (SPOT[lv.draw] && i < P.length - 1) L.push({ at: SPOT[lv.draw].map(v => v * S._ds), text: 'next: ' + LV_T[P[i + 1].draw][0], side: 'b', r: Ly.nar ? 20 : 70, colour: '#FFD36B' });
    G.labels(g, S, L, { rect, avoid: av(S, Ly).concat([{ x: 0, y: Ly.nar ? 56 : 110, w: Ly.nar ? 34 : 62, h: g.h }]) });
    // the ladder of levels: drag its ring down to dive
    const ctx = g.ctx, x = Ly.nar ? 16 : 24, y0 = Ly.mainH ? 74 : Ly.nar ? 108 : 122, y1 = (Ly.mainH || g.h) - (Ly.mainH ? 16 : 58), n = P.length, zs = P.map(q => Math.log10(q.field)), yOf = z => { let k = 0; while (k < n - 2 && z < zs[k + 1]) k++; return lerp(y0, y1, (k + clamp((zs[k] - z) / (zs[k] - zs[k + 1]), 0, 1)) / (n - 1)); }; ctx.save(); ctx.fillStyle = 'rgba(8,11,19,.72)'; ctx.beginPath(); ctx.roundRect(x - 13, y0 - 14, Ly.nar ? 26 : 128, y1 - y0 + 28, 12); ctx.fill(); ctx.strokeStyle = 'rgba(234,241,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke(); ctx.textBaseline = 'middle'; P.forEach((q, k) => { const y = yOf(Math.log10(q.field)), on = k === i; ctx.fillStyle = on ? '#FFD36B' : '#9FB0CC'; ctx.beginPath(); ctx.arc(x, y, on ? 5 : 3.5, 0, TAU); ctx.fill(); if (!Ly.nar) { ctx.font = (on ? '700 ' : '600 ') + '12px "IBM Plex Sans",sans-serif'; ctx.fillStyle = on ? '#FFE7A8' : '#C3CFE6'; ctx.fillText(q.lv, x + 16, y); } }); const yh = yOf(p.zoom); ctx.fillStyle = 'rgba(5,8,15,.6)'; ctx.beginPath(); ctx.arc(x, yh, 11, 0, TAU); ctx.fill(); ctx.strokeStyle = '#FFD36B'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.restore(); g.handle(x, yh, 16, 'zoom'); S._lad = y => { const u = clamp((y - y0) / (y1 - y0), 0, 1) * (n - 1), k = Math.min(n - 2, Math.floor(u)); return lerp(zs[k], zs[k + 1], u - k); };
    if (p.path === 'human' && p.animal !== 'human') { const a = ANIMALS[p.animal]; hole(S, g, Ly, { id: 'beast', key: 'beast|' + p.animal, bg: '#1A2430', cam: { theta: -1.05, phi: 0.12, dist: p.animal === 'mouse' ? 5.4 : 6.4, target: [p.animal === 'mouse' ? -0.1 : 0.3, 0, p.animal === 'mouse' ? 0.40 : 0.98] }, scene: { focus: [0, 0, 0.9], radius: 1.8, env: 0.62, key: 2.4, light: [-0.5, -0.9, 0.8] }, build: K => { K.fluid('#6E8494', '#1A2430'); a3().beast(K, p.animal); return () => 0; } }); rim(g, Ly, a.name + ', ' + (a.kg < 1 ? a.kg * 1000 + ' g' : a.kg.toLocaleString('en-US') + ' kg')); }
    else if (up) { const cam = hole(S, g, Ly, { id: 'up', key: 'lv|' + up.draw, bg, cam: { theta: -1.42, phi: 0.18, dist: 2.35, target: [0, 0, 0] }, build: mk(up.draw), scene: { focus: [0, 0, 0], radius: 0.85, env: 0.62, key: 2.4, light: [-0.5, -0.9, 0.8] } }), q = G.at(S, SPOT[up.draw], cam); if (q.ok) { ctx.save(); ctx.strokeStyle = 'rgba(5,8,15,.55)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(q.x, q.y, 14, 0, TAU); ctx.stroke(); ctx.strokeStyle = '#8FE3FF'; ctx.lineWidth = 2.6; ctx.stroke(); ctx.restore(); } rim(g, Ly, 'one level up: you are in the ring'); }
    else { const a = ANIMALS[p.animal]; hole(S, g, Ly, { id: 'up', key: 'lv|' + P[P.length > 4 ? 4 : 0].draw, bg: '#10242E', cam: { theta: -1.42, phi: 0.2, dist: 2.2, target: [0, 0, 0] }, build: mk(P[4].draw), scene: { focus: [0, 0, 0], radius: 0.85, env: 0.62, key: 2.4 } }); rim(g, Ly, 'four levels down: one of its cells'); }
    const px = g3().at(S, [0.5, 0, 0]), p0 = g3().at(S, [0, 0, 0]), upx = Math.hypot(px.x - p0.x, px.y - p0.y) * 2 * S._ds / lv.field, unit = [1, 1e-3, 1e-6, 1e-9].find(u => 90 / upx >= u) || 1e-9, b = near(90 / upx / unit); a3().rim(g, { nar: Ly.nar, c: [[Ly.mainH ? Ly.bw * 0.80 : Ly.bw * 0.86, Ly.mainH ? Ly.mainH - 36 : g.h - 46]], R: 0 }, 0, '', [b * unit, upx, lenT(b * unit)]);
  }

  /* ---------- 2 · one cell, one job ---------- */
  function drawSpecial(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, ctx = g.ctx;
    if (p.cell === 'rbc') {
      const sh = rbcShape(p.sph); S._capo = { sh, d: p.dcap, load: f => loaded(sh, p.transit * f), wait: !live, t: live ? S.ran || 0 : 0 };
      const sc = G.scene(S, 'cap', K => { K.fluid('#C98F86', '#3A1E24'); const c = a3().capillary(K); return s => c.set(s._capo); }, { id: 'cap', focus: [0, 0, 0], radius: 14, env: 0.55, key: 2.4, light: [-0.4, -0.8, 0.9], frame: wide([[-10.5, -3, -5.4], [10.5, 3, 7.4]], Ly), view: { theta: -1.50, phi: 0.16 } }); G.draw(g, S, sc, { rect, bg: '#3A1E24' });
      const h = [3.4, -1, -(p.dcap / 2 + 0.3)]; G.handle(g, S, h, 'dcap', { r: 13 }); G.labels(g, S, [{ at: h, text: 'capillary ' + p.dcap.toFixed(1) + ' µm', sub: Ly.nar ? '' : 'drag to squeeze it', side: 'b', r: 14, colour: '#FFD36B' }, { at: [-6, -0.5, 6], text: 'air in the lung', sub: Ly.nar ? '' : 'oxygen, blue pairs', side: 't' }, !Ly.nar && { at: [-7.6, -2, 3.2], text: sh.tube > p.dcap && live ? 'stuck' : 'red blood cells', sub: !live ? 'waiting to go in' : sh.tube > p.dcap ? p.sph > 0.3 ? 'too round to fold' : 'too tight even folded' : 'dark, then bright with oxygen', side: 'l', colour: sh.tube > p.dcap && live ? '#FF8A80' : null }], { rect, avoid: av(S, Ly) });
      const tt = live ? (S.ts * 0.11 * p.transit * 1.4) % (p.transit * 1.5) : 0, stuck = sh.tube > p.dcap, tc = stuck ? 0 : Math.min(p.transit, tt), dep = Math.sqrt(4 * D_O2 * tc) * 1e6 * 0.9; S._ldo = [sh, dep]; hole(S, g, Ly, { id: 'cell', key: 'load', bg: '#24161C', cam: { theta: -1.44, phi: 0.30, dist: 17.5, target: [0, 1, 0] }, scene: { focus: [0, 0, 0], radius: 5, env: 0.6, key: 2.4 }, build: K => { const c = a3().cellLoading(K); return s => c.set(...s._ldo); } }); rim(g, Ly, live && stuck ? 'stuck outside: no new oxygen' : live ? early(S) ? 'cut open: oxygen going in' : 'cut open: ' + Math.round(loaded(sh, tc) * 100) + ' % full of oxygen' : 'one red cell, cut open', [5, Ly.R / 4.35, '5 µm']); return;
    }
    if (p.cell === 'neuron') {
      const Lm = Math.pow(10, p.llen), t1 = oneCell(Lm, p.diam, p.myelin), t2 = chainTime(Lm, p.diam, p.myelin, p.clen), k = t2 / t1, u = live ? S.race || 0 : 0; S._nvo = { one: u, chain: u / k, my: p.myelin, d: p.diam };
      const sc = G.scene(S, 'nerves', K => { K.fluid('#3A5C74', '#0C1824'); const c = a3().twoNerves(K); return s => c.set(s._nvo); }, { id: 'nerv', focus: [0, 0, 0], radius: 1.6, env: 0.6, key: 2.5, frame: wide([[-1.28, -0.1, Ly.mainH ? -1.0 : -0.74], [1.16, 0.1, 0.80]], Ly), view: { theta: -1.52, phi: 0.12 } }); G.draw(g, S, sc, { rect, bg: '#0C1824' }); const h = [-0.35, -0.06, 0.34]; G.handle(g, S, h, 'diam', { r: 13 });
      G.labels(g, S, [{ at: h, text: 'pull to thicken it', sub: Ly.nar ? '' : p.diam + ' µm across', side: 't', r: 14, colour: '#FFD36B' }, { at: [-1.0, -0.1, 0.24], text: 'one long cell', sub: live ? (u >= 1 ? 'there in ' + fmtMs(t1) : 'on its way') : lenT(Lm) + ' long', side: Ly.nar ? 't' : 'b' }, { at: [Ly.nar ? 0.15 : -0.45, -0.05, Ly.nar ? -0.56 : -0.40], text: Ly.nar ? 'a chain of short cells' : 'a chain of ' + sci(nCells(Lm, p.clen)) + ' short cells', sub: live ? 'got ' + Math.max(0.1, Math.min(100, u / k * 100)).toFixed(u / k > 0.1 ? 0 : 1) + ' % of the way' : 'a gap between each two', side: 'b' }, !Ly.nar && { at: [0.98, -0.1, 0.60], text: 'muscle', sub: 'pulls when the signal comes', side: 't' }], { rect, avoid: av(S, Ly) });
      hole(S, g, Ly, { id: 'syn', key: 'syn', bg: '#0E1C28', cam: { theta: -1.46, phi: 0.16, dist: 3.0, target: [0.10, 0, 0] }, scene: { focus: [0, 0, 0], radius: 1.1, env: 0.6, key: 2.4 }, build: K => { K.fluid('#33566A', '#0B1822'); const c = a3().synapse(K); return s => c.step(s.t || 0); } }); rim(g, Ly, 'at every gap: messengers cross, 0.5 ms'); return;
    }
    const sc = G.scene(S, 'root', K => { K.fluid('#6A4C34', '#1C120B'); const c = a3().rootHairs(K); S._rt = c; return s => c.set(s.p.hlen, s.p.hden, s.ran > 0 ? s.ts || 0 : 0); }, { id: 'root', focus: [0, 0, 0], radius: 2, env: 0.55, key: 2.6, light: [-0.4, -0.9, 0.7], frame: wide([[-1.32, -0.2, -1.05 - Math.max(0, p.hlen - 0.7) * 0.5], [1.32, 0.2, 1.42 + Math.max(0, p.hlen - 0.7) * 1.35]], Ly), view: { theta: -1.44, phi: 0.18 } }); G.draw(g, S, sc, { rect, bg: '#1C120B' }); const h = [0.2, -0.05, 0.25 + Math.max(0.05, p.hlen)], A = rootArea(p.hlen, p.hden); G.handle(g, S, h, 'hlen', { r: 13 });
    G.labels(g, S, [{ at: h, text: p.hden < 5 ? 'pull out hairs' : 'pull the hairs', sub: Ly.nar ? '' : p.hden < 5 ? 'it has none' : p.hlen.toFixed(2) + ' mm long', side: 't', r: 14, colour: '#FFD36B' }, { at: [-0.7, -0.25, 0], text: 'a root', sub: Ly.nar ? '' : 'half a millimetre thick', side: 'l', r: 20 }, !Ly.nar && { at: [1.0, 0.0, -0.75], text: 'a grain of soil', sub: 'wet with water', side: 'b' }], { rect, avoid: av(S, Ly) });
    hole(S, g, Ly, { id: 'hair', key: 'hair', bg: '#2A1C12', cam: { theta: -1.46, phi: 0.22, dist: 3.3, target: [0.12, 0, 0.03] }, scene: { focus: [0, 0, 0], radius: 1.2, env: 0.6, key: 2.4 }, build: K => { K.fluid('#7A5A3E', '#20140C'); const c = a3().hairCell(K); return s => c.step(s.t || 0); } }); rim(g, Ly, p.hden > 0 ? 'one hair is one cell, drawn out' : 'a hair from a healthy root, to compare');
  }

  /* ---------- 3 · tissues at work ---------- */
  const DIAL = [0.085, -0.075, 0.030], dialA = f => -2.2 + Math.log10(f / 0.5) / Math.log10(200) * 4.4, PZ = [0.105, 0, 0];
  function drawTissue(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0;
    if (p.tissue === 'muscle') {
      const F = live ? forceAt(S.tw || 0, p) : 0, fm = SPEC_T * Math.pow(10, p.lcsa), on = live && (S.tw || 0) < TRAIN && ((S.tw || 0) * p.freq) % 1 < Math.min(0.35, 0.09 * p.freq); S._mu = { f: F / fm, w: clamp(0.72 + 0.13 * (p.lcsa + 2), 0.5, 1.5), spark: on, F };
      const sc = G.scene(S, 'muscle', K => { K.lab({ w: 1.3, d: 0.8, turn: 0.4 }); const c = a3().muscleRig(K), b = K.group({ at: [0.085, -0.045, 0] }); K.box([0.090, 0.055, 0.056], 'plastic', { in: b, at: [0, 0, 0.028], bevel: 0.005, m: { color: '#DADFE6' } }); const dial = K.group({ in: b, at: [0, -0.029, 0.030] }); K.cyl(0.0125, 0.009, 'plastic', { in: dial, dir: [0, -1, 0], m: { color: '#22262D' } }); K.box([0.0022, 0.002, 0.009], 'matt', { in: dial, at: [0, -0.0098, 0.006], m: { color: '#FFB27A' } }); return s => { c.set(s._mu); c.fm.show(s._mu.F >= 1 ? s._mu.F.toFixed(1) : s._mu.F >= 0.01 ? s._mu.F.toFixed(2) : (s._mu.F * 1000).toFixed(1), s._mu.F >= 0.01 || s._mu.F === 0 ? 'N' : 'mN', '#7CF0B0'); dial.rotation.y = dialA(s.p.freq); }; }, { id: 'muscle', focus: [0, 0, 0.1], radius: 0.36, frame: wide([[-0.21, -0.05, 0], [0.145, 0.03, 0.255]], Ly), view: { theta: -1.46, phi: 0.20 } }); G.draw(g, S, sc, { rect, bg: '#141A24' });
      const a = dialA(p.freq), h = [0.085 + Math.sin(a) * 0.009, -0.086, 0.030 + Math.cos(a) * 0.009]; G.handle(g, S, h, 'freq', { r: 13 }); G.labels(g, S, [{ at: h, text: p.freq + (p.freq === 1 ? ' shock' : ' shocks') + ' a second', sub: Ly.nar ? '' : 'turn the dial', side: 'b', r: 14, colour: '#FFD36B' }, { at: [0.018, -0.02, 0.13], text: 'a frog’s calf muscle', sub: Ly.nar ? '' : 'kept alive in salt water', side: 'l', r: 22 }, !Ly.nar && { at: [0.066, -0.014, 0.120], text: 'its nerve', sub: 'on two wires', side: 't', r: 12 }, !Ly.nar && { at: [0.018, -0.012, 0.222], text: 'force gauge', side: 't', r: 10 }], { rect, avoid: av(S, Ly) });
      S._fb = [live ? recruit(p.volt) : 0, clamp(F / Math.max(1e-12, fMax(p)), 0, 1)]; hole(S, g, Ly, { id: 'fib', key: 'fib', bg: '#2A1418', cam: { theta: -1.42, phi: 0.24, dist: 2.1, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 1.1, env: 0.6, key: 2.4 }, build: K => { K.fluid('#7A3A3E', '#200C10'); const c = a3().fibreBundle(K); return s => c.set(...s._fb); } }); rim(g, Ly, live ? early(S) ? 'its fibres: the ones that got the message pull' : 'its fibres: ' + Math.round(recruit(p.volt) * 100) + ' in 100 get the message' : 'its fibres, and the nerve that wakes them', [50, Ly.R / 55, '50 µm']); return;
    }
    if (p.tissue === 'skin') {
      const J = live ? S.reading : tewl(0, p.rh, p.airTs), ns = live ? p.strips : 0; S._sk = [ns, J]; const sc = G.scene(S, 'arm', K => { K.lab({ w: 1.3, d: 0.8, turn: 0.5 }); const c = a3().arm(K); S._arm = c; return s => { c.set(s._sk[0], s._sk[1], s.t || 0); c.mt.show(s._sk[1].toFixed(1), '', '#7CF0B0'); }; }, { id: 'arm', focus: [0, 0, 0.05], radius: 0.42, frame: wide([[-0.235, -0.09, 0], [0.235, 0.09, 0.13]], Ly), view: { theta: -1.44, phi: 0.52 } }); G.draw(g, S, sc, { rect, bg: '#141A24' }); const h = S._arm.hand; G.handle(g, S, h, 'strips', { r: 14 });
      G.labels(g, S, [{ at: h, text: 'pull the tape', sub: Ly.nar ? '' : ns + ' strips so far', side: 't', r: 15, colour: '#FFD36B' }, { at: [0.022, -0.01, 0.115], text: 'water meter', sub: Ly.nar ? '' : 'grams from each m² an hour', side: 't', r: 12 }], { rect, avoid: av(S, Ly) }); S._sb = [layersLeft(ns), J]; hole(S, g, Ly, { id: 'skin', key: 'skinb', bg: '#1E2A36', cam: { theta: -1.44, phi: 0.16, dist: 2.75, target: [0, 0, -0.06] }, scene: { focus: [0, 0, 0], radius: 1, env: 0.6, key: 2.4 }, build: K => { K.fluid('#5C7A90', '#141E2A'); const c = a3().skinBlock(K); return s => c.set(s._sb[0], s._sb[1], s.t || 0); } }); if (!Ly.nar) { const cam = S._ph.skin; G.labels(g, S, [{ at: [-0.1, 0, 0.16 + 0.012 * layersLeft(ns)], text: 'dead, flat cells', side: 't' }, { at: [0.1, 0, 0.0], text: 'living cells', side: 'r' }, { at: [-0.1, 0, -0.5], text: 'blood, fibres', side: 'b' }], { cam, rect: box(Ly) }); } rim(g, Ly, 'the skin there: ' + layersLeft(ns).toFixed(0) + ' of 16 dead layers', [50, Ly.R / 105, '50 µm']); return;
    }
    const st = p.load / p.csaT, br = S.snap || st > utsOf(p.digest), e = br ? 0.06 : strainOf(st, p.digest); S._td = [e, br, clamp(Math.sqrt(p.csaT / 60), 0.5, 1.35)]; const sc = G.scene(S, 'puller', K => { K.lab({ w: 1.3, d: 0.8, turn: 0.45 }); const c = a3().puller(K); S._pl = c; return s => { c.set(...s._td); c.mt.show(s._td[1] ? 'SNAP' : String(Math.round(s.p.load)), s._td[1] ? '' : 'N', s._td[1] ? '#FF8A80' : '#7CF0B0'); }; }, { id: 'puller', focus: [0, 0, 0.2], radius: 0.42, frame: wide([[-0.225, -0.03, 0], [0.135, 0.03, 0.43]], Ly), view: { theta: -1.46, phi: 0.12 } }); G.draw(g, S, sc, { rect, bg: '#141A24' }); const h = S._pl.jaw || [0.1, 0, 0.29]; G.handle(g, S, h, 'load', { r: 14 });
    G.labels(g, S, [{ at: h, text: br ? 'it snapped' : 'pull up', sub: Ly.nar ? '' : br ? 'lower it for a new tendon' : 'the weight of ' + persons(p.load / 687), side: 'r', r: 15, colour: br ? '#FF8A80' : '#FFD36B' }, { at: [0, -0.008, 0.15], text: 'an Achilles tendon', sub: Ly.nar ? '' : 'heel to calf', side: 'l', r: 18 }], { rect, avoid: av(S, Ly) }); hole(S, g, Ly, { id: 'coll', key: 'coll', bg: '#2A2218', cam: { theta: -1.42, phi: 0.22, dist: 2.0, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 1, env: 0.6, key: 2.4 }, build: K => { K.fluid('#8A7450', '#221A10'); const c = a3().collagen(K); return s => c.set(s._td[0], s._td[1]); } }); if (!Ly.nar) G.labels(g, S, [{ at: [-0.15, -0.05, 0.25], text: 'collagen fibre', sub: br ? 'torn' : e < 0.004 ? 'wavy: slack' : e < 0.03 ? 'straightening' : 'straight: taut', side: 't' }], { cam: S._ph.coll, rect: box(Ly) }); rim(g, Ly, 'its fibres, and the cells that made them', [50, Ly.R / 75, '50 µm']);
  }

  /* ---------- 4 · the stomach, front taken away; its wall in the window ---------- */
  function drawStomach(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, E = effective(p), B = barrier(E.pHl, E.gel, E.hco3), M = S.meal, k = M && M.snaps ? clamp(Math.floor(S.ts / M.per), 0, M.snaps.length - 1) : 0, wv = E.waves > 0 && live ? ((S.t || 0) * E.waves / 18) % 1 : 0; S._st = { d: M.snaps[k], gone: M.gone[k], wave: 0.42 + 0.50 * wv, squeeze: E.waves > 0 && live ? E.muscle : 0, t: live ? S.t || 0 : 0, acid: clamp((7 - E.pHl) / 5.5, 0, 1) };
    const sc = G.scene(S, 'stomach', K => { K.fluid('#7A4A48', '#1E1014'); const c = a3().stomachOpen(K); return s => c.set(s._st); }, { id: 'stomach', focus: [0, 0, 0.1], radius: 1.3, env: 0.6, key: 2.5, light: [-0.35, -1, 0.55], frame: wide([[-0.86, -0.05, -0.66], [0.86, 0.05, 0.98]], Ly), view: { theta: -1.5, phi: 0.10 } }); G.draw(g, S, sc, { rect, bg: '#1E1014' });
    const left = Math.round((1 - M.at(S.ts / 60)) * 100); G.labels(g, S, [{ at: [0.31, 0, 0.90], text: 'food comes in', side: 'l' }, { at: [-0.62, 0, -0.10], text: 'the way out', sub: Ly.nar ? '' : 'only bits under 2 mm pass', side: 'l' }, { at: [0.62, 0, 0.22], text: 'muscle wall', sub: Ly.nar ? '' : p.knock === 'muscle' ? 'switched off' : 'a squeeze every ' + (E.waves ? Math.round(60 / E.waves) + ' s' : '— none'), side: 'r', colour: p.knock === 'muscle' ? '#FF8A80' : null }, { at: [0.10, -0.02, -0.30], text: left + ' % of the meal left', sub: Ly.nar ? '' : 'after ' + fmtH(S.ts), side: 'b' }], { rect, avoid: av(S, Ly) });
    const hide = !!Q(S) && !S._done && !Q(S).meal; S._sw = { gel: E.gel, prof: hide ? () => 4.4 : B.prof, key: [E.pHl, E.gel, E.hco3, hide].map(v => (+v).toFixed(2)).join(), front: hide ? 0.99 : E.gel > 0 ? B.xf / E.gel : 0, acid: clamp((7 - E.pHl) / 5.5, 0, 1), h: hide ? 0 : clamp(E.hco3 / 5, 0, 1), t: S.t || 0, knock: p.knock, hit: hide ? 0 : clamp(B.surfH / 12, 0, 1) };
    const cam = hole(S, g, Ly, { id: 'wall', key: 'stw', bg: '#1E1014', cam: { theta: -1.5, phi: 0.08, dist: 2.95, target: [0, 0, 0.06] }, scene: { focus: [0, 0, 0], radius: 1.1, env: 0.65, key: 2.3 }, build: K => { K.fluid('#8A5650', '#241216'); const c = a3().stomachWall(K); S._swo = c; return s => { s._swo = c; c.set(s._sw); }; } }), o = S._swo, h = [0.40, -0.02, o.top]; G.handle(g, S, h, 'gel', { cam, r: 12 });
    if (!Ly.nar) G.labels(g, S, [{ at: h, text: 'slime ' + Math.round(E.gel) + ' µm', side: 't', r: 13, colour: '#FFD36B' }, { at: [-0.35, -0.02, o.lin - 0.02], text: hide ? 'the lining: safe?' : B.surfH > 0 ? 'lining: burnt' : 'lining: safe', side: 'l', colour: hide ? null : B.surfH > 0 ? '#FF8A80' : '#8FE6B0' }, { at: [0.15, -0.02, -0.12], text: 'glands make acid', side: 'r' }, { at: [0, -0.01, -0.55], text: 'muscle', side: 'b' }], { cam, rect: box(Ly) }); rim(g, Ly, 'its wall: slime, lining, glands, muscle', [100, Ly.R * 0.62 / 300, '100 µm'].map((v, i) => i === 1 ? Ly.R / 0.79 * 0.62 / 300 : v));
  }
  const fmtH = s => s < 3600 ? (s / 60).toFixed(0) + ' min' : Math.floor(s / 3600) + ' h ' + String(Math.floor(s / 60) % 60).padStart(2, '0') + ' min';

  /* ---------- 5 · the whole body: switch one organ off ---------- */
  const TAPS = { lungs: 'lungs', heart: 'heart', liver: 'liver', kidneys: 'kidneys', gut: 'intestine', skin: 'skin' }, OCAM = { lungs: [[0, 0, 1.30], 0.62], heart: [[0.018, -0.03, 1.262], 0.40], liver: [[-0.03, 0, 1.125], 0.40], kidneys: [[0, 0.04, 1.055], 0.36], gut: [[0.01, -0.03, 0.98], 0.56], skin: [[0.19, -0.02, 1.33], 0.42] };
  function drawBody(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, off = live ? p.organ : 'none', A = Q(S), dead = S._done && A && A.t != null; S._bo = { off, dead };
    const mk = K => { K.fluid('#51647E', '#121A26'); const B = a3().body(K, {}); S._body = B; return s => { const o = s._bo, still = o.off === 'heart' || o.dead; B.set({ off: o.off, beat: still ? 0 : s.beat || 0, breath: o.off === 'lungs' || o.dead ? 0 : 0.5 - 0.5 * Math.cos((s.t || 0) * 1.6 * (s.p.act === 'run' ? 2.4 : 1)) }); }; };
    const sc = G.scene(S, 'body', mk, { id: 'body' + (Ly.mainH ? 'n' : ''), focus: [0, 0, 1.2], radius: 0.95, env: 0.62, key: 2.4, light: [-0.5, -0.9, 0.8], frame: wide(Ly.mainH ? [[-0.26, -0.1, 0.78], [0.26, 0.1, 1.46]] : Ly.nar ? [[-0.33, -0.1, 0.84], [0.44, 0.1, 1.62]] : [[-0.42, -0.1, 0.80], [0.42, 0.1, 1.80]], Ly), view: { theta: -1.46, phi: 0.05 } }); G.draw(g, S, sc, { rect, bg: '#121A26' }); const at = S._body.at, L = []; Object.keys(TAPS).forEach(k => { const q = at[TAPS[k]]; G.handle(g, S, q, 'org-' + k, { r: 11 }); const on = p.organ === k; L.push({ at: q, text: { lungs: 'lungs', heart: 'heart', liver: 'liver', kidneys: 'kidneys', gut: 'gut', skin: Ly.nar ? 'sweat' : 'sweat glands' }[k], sub: on && !Ly.nar ? live ? 'switched off' : 'about to stop' : '', side: { lungs: 'l', heart: 'r', liver: 'l', kidneys: 'r', gut: 'l', skin: 'r' }[k], r: Ly.nar ? k === 'skin' ? 16 : k === 'kidneys' ? 46 : 62 : k === 'skin' ? 30 : 84, colour: on ? '#FF9A8A' : '#FFD36B' }); }); if (!Ly.nar) L.push({ at: at.brain, text: dead ? 'the brain: lost' : 'the brain', sub: dead ? '' : 'needs oxygen every second', side: 'l', r: 60, colour: dead ? '#FF8A80' : null });
    G.labels(g, S, L, { rect, avoid: av(S, Ly).concat([{ x: 0, y: (Ly.mainH ? Ly.mainH + 42 : g.h) - 84, w: g.w, h: 84 }]) }); const key = p.organ === 'none' ? 'heart' : p.organ, [tg, d] = OCAM[key]; const kd = key === 'kidneys'; if (key === 'skin') hole(S, g, Ly, { id: 'org', key: 'sweat', bg: '#22303C', cam: { theta: -1.42, phi: 0.20, dist: 2.35, target: [0, 0, -0.10] }, scene: { focus: [0, 0, -0.1], radius: 0.7, env: 0.62, key: 2.4 }, build: K => { K.fluid('#6E8494', '#1A2430'); const w = a3().sweatSkin(K); return s => w.set(s._bo.off !== 'skin', s.t || 0); } }); else hole(S, g, Ly, { id: 'org', key: kd ? 'kidneys' : 'body', bg: '#121A26', cam: { theta: -1.40, phi: 0.10, dist: d * (kd ? 1.2 : 1.55), target: kd ? [0, 0.04, 1.0] : tg }, scene: { focus: [0, 0, 1.1], radius: 0.4, env: 0.62, key: 2.4 }, build: kd ? K => { K.fluid('#7A4A48', '#1E1014'); const B = a3().body(K, { skin: false, show: ['circ', 'exc'] }); return s => B.set({ off: s._bo.off, beat: s.beat || 0 }); } : mk }); rim(g, Ly, p.organ === 'none' ? 'the heart, at work' : live ? { heart: 'the heart: still', lungs: 'the lungs: no breath', liver: 'the liver: no sugar let out', kidneys: 'the kidneys: no urine made', gut: 'the gut: nothing taken in', skin: 'the skin: no sweat' }[p.organ] : ORGANS[p.organ].name + ', at work');
    // the clock, from a second to months
    const ctx = g.ctx, x0 = 14, w = Math.min(Ly.mainH ? Ly.W - 28 : Ly.bw * 0.94, 560), y = (Ly.mainH || g.h) - (Ly.mainH ? 26 : 66), lx = t => x0 + 10 + (w - 20) * clamp(Math.log10(Math.max(1, t)) / Math.log10(T_END), 0, 1); ctx.save(); ctx.fillStyle = 'rgba(8,11,19,.82)'; ctx.beginPath(); ctx.roundRect(x0, y - 12, w, 34, 8); ctx.fill(); ctx.strokeStyle = 'rgba(234,241,255,.35)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(lx(1), y); ctx.lineTo(lx(T_END), y); ctx.stroke(); ctx.font = '600 11px "IBM Plex Sans",sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#C3CFE6'; [[1, '1 s'], [60, '1 min'], [3600, '1 hour'], [86400, '1 day'], [604800 * 4.3, '1 month']].forEach(([t, s]) => { ctx.fillRect(lx(t) - 1, y - 4, 2, 8); ctx.fillText(s, clamp(lx(t), x0 + 16, x0 + w - 24), y + 16); }); if (live) { const X = lx(Math.pow(10, S.lt)); ctx.strokeStyle = dead ? '#FF8A80' : '#7CF0B0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(lx(1), y); ctx.lineTo(X, y); ctx.stroke(); ctx.fillStyle = dead ? '#FF8A80' : '#7CF0B0'; ctx.beginPath(); ctx.arc(X, y, 6, 0, TAU); ctx.fill(); } ctx.restore();
  }

  function drawStage(S, g) {
    const p = S.p, K = kit(), ctx = g.ctx; if (S._ask !== askKey(p)) setup(S); if (!K || !g3() || !a3() || g.w < 160 || g.h < 160) return; const Ly = lay(g, S), A = Q(S); ctx.fillStyle = '#07090E'; ctx.fillRect(0, 0, g.w, g.h);
    ({ hierarchy: drawDive, special: drawSpecial, tissues: drawTissue, organs: drawStomach, systems: drawBody })[p.setup](S, g, Ly); a3().ask.pills(S, g, Ly, A); const H = headerOf(S); K.header(g, H[0], H[1]);
  }

  /* ============================================================
     THE HEADLINE — the question, the watching, then the finding with its number
     ============================================================ */
  const ttl = S => ({ hierarchy: 'From a living thing down to a molecule', special: { rbc: 'A red blood cell and a narrow capillary', neuron: 'A long nerve cell against a chain of short ones', root: 'A root and its hairs' }[S.p.cell], tissues: { muscle: 'A muscle wired to a shock box', skin: 'Skin, layer by layer', tendon: 'An Achilles tendon in a pulling machine' }[S.p.tissue], organs: 'A stomach, its front taken away', systems: 'One body, every organ at work' })[S.p.setup];
  function headerOf(S) {
    const p = S.p, A = Q(S), k = said(S), join = (...a) => a.filter(Boolean).join(' · '), done = S._done, mine = '', you = '';
    if (p.setup === 'hierarchy') { const i = levelNow(p), lv = PATHS[p.path][i], now = lv.name.replace(/^[^:]*: /, ''), an = ANIMALS[p.animal]; if (k < 0) return [ttl(S), join('you are at: ' + now, 'answer, then drag the ring down')]; if (!done) return ['Go deeper: drag the ring down the ladder', join('you are at: ' + now, you)]; if (p.path === 'human' && p.animal !== 'human') return [an.name[0].toUpperCase() + an.name.slice(1) + ' has ' + (an.kg > 70 ? sci(an.kg / 70) + ' times as many cells as you' : sci(70 / an.kg) + ' times fewer cells than you'), join(mine, 'the size hardly changes: its red cells are ' + an.rbc + ' µm wide, ours 7.8')]; return [(i < 3 ? 'You can see an organ; its tissues need a microscope' : now[0].toUpperCase() + now.slice(1) + ', ' + lenT(lv.size) + (lv.size >= 0.4 ? ' tall' : ' across')), join(mine, 'seen with ' + lv.inst.split(' (')[0].split(';')[0], i ? (lv.inUp > 1 ? sci(lv.inUp) + ' ' : '') + lv.up : '')]; }
    if (p.setup === 'special') {
      if (p.cell === 'rbc') { const sh = rbcShape(p.sph); if (k < 0) return [ttl(S), 'nothing flows until you answer · its skin cannot stretch, only bend']; if (!done) return ['The blood flows: watch it squeeze in', you]; return [sh.tube > p.dcap ? 'Stuck: ' + (p.sph > 0.3 ? 'a cell this round' : 'even a folded disc') + ' needs ' + sh.tube.toFixed(1) + ' µm' : (sh.D <= p.dcap ? 'It slips through without folding, and fills ' : 'It folds and slips through, and fills ') + Math.round(loaded(sh, p.transit) * 100) + ' % with oxygen', join(mine, p.sph > 0.3 ? 'a ball has no spare skin to fold' : sh.tube > p.dcap ? 'its skin can bend but not stretch' : 'a disc has skin to spare: it could pass ' + sh.tube.toFixed(1) + ' µm')]; }
      if (p.cell === 'neuron') { const Lm = Math.pow(10, p.llen), a = oneCell(Lm, p.diam, p.myelin), b = chainTime(Lm, p.diam, p.myelin, p.clen); if (k < 0) return [ttl(S), 'the signals wait for your answer']; if (!done) return ['Off they go, slowed down so you can see', you]; return ['One long cell: ' + fmtMs(a) + '. The chain: ' + fmtMs(b) + ', ' + Math.round(b / a) + ' times as long', join(mine, 'every gap costs half a millisecond')]; }
      const R = rootArea(p.hlen, p.hden); if (k < 0) return [ttl(S), A.bald ? 'one changed gene, and its skin cells stay flat' : join(Math.round(R.n) + ' hairs on each centimetre', p.hlen.toFixed(2) + ' mm long')]; if (!done) return ['Water soaks in through every bit of surface', you]; if (A.bald) { const H = rootArea(0.7, 100); return ['Bald, it drinks ' + uptake(p.hlen, p.hden).toFixed(2) + ' µL an hour; with hairs, ' + uptake(0.7, 100).toFixed(2), join(mine, 'hairs give ' + (H.total / H.base).toFixed(1) + ' times the surface')]; } return ['The hairs give it ' + (R.total / R.base).toFixed(1) + ' times the surface, and ' + (R.total / R.base).toFixed(1) + ' times the water', join(mine, uptake(p.hlen, p.hden).toFixed(2) + ' µL an hour for each centimetre')];
    }
    if (p.setup === 'tissues') {
      if (p.tissue === 'muscle') { if (k < 0) return [ttl(S), 'the muscle waits for your answer']; if (!done) return ['Shocks go down the nerve: watch the gauge', join(you, 'shown at a quarter of its speed')]; return p.freq < 2 ? ['The shock reached ' + Math.round(recruit(p.volt) * 100) + ' in 100 fibres: a pull of ' + fmtN(peakForce(p)), join(mine, 'a weak shock reaches few fibres')] : ['At ' + p.freq + ' shocks a second it pulls ' + fmtN(peakForce(p)) + ', ' + A.k.toFixed(1) + ' times one twitch', join(mine, A.k > 1.3 ? 'each twitch starts before the last has ended' : 'each twitch has time to end')]; }
      if (p.tissue === 'skin') { const a = tewl(0, p.rh, p.airTs), b = tewl(p.strips, p.rh, p.airTs); if (k < 0) return [ttl(S), 'whole skin leaks ' + a.toFixed(1) + ' g of water from each square metre an hour']; if (!done) return p.strips < A.n ? ['Pull up the tape: ' + p.strips + ' of ' + A.n + ' strips', you] : ['The meter is settling…', you]; return [p.strips + ' strips off: ' + b.toFixed(1) + ' g an hour, ' + (b / a).toFixed(1) + ' times whole skin', join(mine, layersLeft(p.strips).toFixed(0) + ' of 16 dead layers left to hold water in')]; }
      const st = p.load / p.csaT, br = S.snap || st > utsOf(p.digest); if (k < 0) return [ttl(S), 'answer, then pull until it breaks']; if (!done) return ['Pull harder: ' + Math.round(p.load).toLocaleString('en-US') + ' N, the weight of ' + persons(p.load / 687), join(you, br ? '' : 'stretched ' + (strainOf(st, p.digest) * 100).toFixed(1) + ' %')]; return ['It snaps at ' + Math.round(utsOf(p.digest) * p.csaT).toLocaleString('en-US') + ' N: the weight of ' + persons(A.m), join(mine, p.digest ? 'without its collagen it is weak' : 'its cells made the collagen that carries the load')];
    }
    if (p.setup === 'organs') { const E = effective(p), B = barrier(E.pHl, E.gel, E.hco3), M = S.meal; if (k < 0) return [ttl(S), A.meal ? 'only bits smaller than 2 mm can leave' : 'answer first · then drag the slime thicker or thinner']; if (!done) return A.meal ? ['Squeezing and grinding: ' + fmtH(S.ts) + ' of 4 h', join(you, Math.round(M.at(S.ts / 60) * 100) + ' % has left')] : ['Acid soaks down into the slime…', you]; if (A.meal) return [M.left4h > 0.1 ? 'After 4 hours ' + Math.round(M.left4h * 100) + ' % is still in there' : 'Nearly all out: half was gone in ' + M.t50.toFixed(0) + ' min', join(mine, 'the muscle grinds food until bits under 2 mm can pass')]; return [B.surfH > 0 ? 'Acid gets through: the lining is at pH ' + B.pHs.toFixed(1) + ', an ulcer can start' : 'Safe: the acid is stopped ' + B.xf.toFixed(0) + ' µm above the lining, which stays at pH ' + B.pHs.toFixed(1), join(mine, B.surfH > 0 ? 'too little slime or too little of the blood’s antacid' : 'the slime holds an antacid the blood brings')]; }
    if (!A) return ['Every organ at work. Switch one off', 'tap a gold ring on the body']; const R = S.bodyR; if (k < 0) return [ttl(S), join(ORGANS[p.organ].what, 'tap another ring to choose')]; if (!done) return ['Time so far: ' + fmtDur(Math.pow(10, S.lt)), join(you, 'the clock speeds up as it goes')]; return A.ff ? ['Without ' + ORGANS[p.organ].name + ': ' + DANGER.find(d => d.k === A.ff).failName + ' after ' + fmtDur(A.t), join(mine, { heart: 'the brain holds only seconds of oxygen', lungs: 'the body holds a few minutes of oxygen', liver: 'the blood holds about an hour of sugar', kidneys: 'waste builds up in the blood', gut: 'no water gets in', skin: 'the heat cannot get out' }[p.organ])] : p.organ === 'none' ? ['Nothing fails: every organ does its part', 'tap a gold ring to switch one off'] : ['Nothing fails in 120 days', 'the others cover for it'];
  }

  /* ============================================================
     PLOTS
     ============================================================ */
  /* a graph drawn from the model would give the answer away: it waits for the evidence */
  const early = S => { const p = S.p; return !!Q(S) && !S._done && !S._free; };
  function plot1(S, g) {
    if (early(S)) return a3().ask.hold(g);
    const p = S.p, K = kit();
    if (p.setup === 'hierarchy') {
      const P0 = PATHS[p.path], Z = zoomAt(p.path, p.zoom), Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'one of it', box: true }, { c: 'rgba(143,180,255,.8)', label: 'the field you are looking at', dash: [4, 3] }]);
      const P = g.Plot({ xmin: -0.6, xmax: P0.length - 0.4, ymin: -9.5, ymax: 1, pad: { t: Kk.t, b: 30 }, xticks: P0.map((_, i) => i), xfmt: i => (P0[Math.round(i)] || { lv: '' }).lv.replace('organ system', 'system').replace('organelle', 'org’elle'), yticks: [-9, -6, -3, 0], yfmt: v => ({ '-9': '1 nm', '-6': '1 µm', '-3': '1 mm', '0': '1 m' })[String(v)] || '', ylabel: 'size (log)' }).frame();
      P.clip(() => { P0.forEach((lv, i) => P.bar(i, Math.log10(lv.size), 0.32, -9.5, i === (Z.t > 0.6 && Z.b ? Z.i + 1 : Z.i) ? '#FFD66B' : 'rgba(255,214,107,.35)')); P.hline(Math.log10(Z.W), 'rgba(143,180,255,.8)', [4, 3]); });
      Kk.draw(P); return;
    }
    if (p.setup === 'special') {
      if (p.cell === 'rbc') {
        const sh = rbcShape(p.sph), d0 = rbcShape(0), s1 = rbcShape(1), Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'this cell' }, { c: '#9FE0B8', label: 'normal disc', dash: [5, 3] }, { c: '#FF8A80', label: 'sphere', dash: [2, 3] }]);
        const ts = []; for (let i = 0; i <= 80; i++) ts.push(i / 80 * 1.2);
        const P = g.Plot({ xmin: 0, xmax: 1.2, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'seconds in a lung capillary', ylabel: 'oxygen loaded, %', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { P.line(ts.map(t => [t, loaded(d0, t) * 100]), '#9FE0B8', 1.5, [5, 3]); P.line(ts.map(t => [t, loaded(s1, t) * 100]), '#FF8A80', 1.5, [2, 3]); P.line(ts.map(t => [t, loaded(sh, t) * 100]), '#FFD66B', 2.5); P.vline(p.transit, 'rgba(201,212,234,.6)', [3, 3]); P.dot(p.transit, loaded(sh, p.transit) * 100, 5, '#FFD66B', '#0B0F18'); P.tag(p.transit, 12, 'transit ' + p.transit + ' s', '#C9D4EA', 'left', 0); });
        Kk.draw(P); return;
      }
      if (p.cell === 'neuron') {
        const Lm = Math.pow(10, p.llen), one = oneCell(Lm, p.diam, p.myelin), ch = chainTime(Lm, p.diam, p.myelin, p.clen), Kk = K.plotKey(g, [{ c: '#9FE0B8', label: 'one long cell' }, { c: '#FFB0A0', label: 'a chain of short cells' }]);
        const P = g.Plot({ xmin: 0, xmax: ch * 1.05 * 1000, ymin: 0, ymax: Lm * 100, pad: { t: Kk.t }, xlabel: 'ms after the start', ylabel: 'distance, cm', xfmt: v => v < 10 ? v.toFixed(1) : v.toFixed(0), yfmt: v => v < 1 ? v.toFixed(2) : v.toFixed(0) }).frame();
        P.clip(() => { P.line([[0, 0], [one * 1000, Lm * 100]], '#9FE0B8', 2.4); const n = nCells(Lm, p.clen), pts = [[0, 0]], seg = oneCell(Lm, p.diam, p.myelin) / n * 1000, step = Math.max(1, Math.floor(n / 200)); for (let k = 0; k < n; k += step) { const t0 = k * (seg + SYN * 1000); pts.push([t0 + seg * step, (k + step) / n * Lm * 100], [t0 + seg * step + SYN * 1000 * step, (k + step) / n * Lm * 100]); } P.line(pts, '#FFB0A0', 2); });
        Kk.draw(P); return;
      }
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: p.hden + ' hairs/mm²' }, { c: 'rgba(201,212,234,.5)', label: '50 · 200 /mm²', dash: [4, 3] }]);
      const xs = []; for (let i = 0; i <= 60; i++) xs.push(i / 60 * 1.5);
      const top = rootArea(1.5, 200).total * 1.08;
      const P = g.Plot({ xmin: 0, xmax: 1.5, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'root hair length, mm', ylabel: 'surface of 1 cm, mm²', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { [50, 200].forEach(d => P.line(xs.map(x => [x, rootArea(x, d).total]), 'rgba(201,212,234,.5)', 1.2, [4, 3])); P.line(xs.map(x => [x, rootArea(x, p.hden).total]), '#FFD66B', 2.4); P.hline(rootArea(0, 0).base, 'rgba(255,138,128,.7)', [3, 3]); P.tag(0.02, rootArea(0, 0).base, 'no hairs', '#FF8A80', 'left', -8); P.dot(p.hlen, rootArea(p.hlen, p.hden).total, 5, '#FFD66B', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'tissues') {
      if (p.tissue === 'muscle') {
        const F = Math.max(1e-9, fMax(p)), Kk = K.plotKey(g, [{ c: '#7CF0C0', label: 'force, this train' }, { c: 'rgba(201,212,234,.5)', label: 'one shock alone', dash: [4, 3] }, { c: 'rgba(255,214,107,.5)', label: 'shocks', box: true }]);
        const ts = []; for (let t = 0; t <= WIN; t += 0.004) ts.push(t);
        const P = g.Plot({ xmin: 0, xmax: WIN, ymin: 0, ymax: Math.max(F, 1e-9) * 1.08, pad: { t: Kk.t }, xlabel: 's', ylabel: 'force', xfmt: v => v.toFixed(1), yfmt: v => fmtN(v).replace(' ', '') }).frame();
        P.clip(() => { const one = Object.assign({}, p, { freq: 0.01 }); P.line(ts.map(t => [t, forceAt(t, one)]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); for (let t = 0; t <= TRAIN + 1e-9; t += 1 / p.freq) P.vline(t, 'rgba(255,214,107,.25)'); P.line(ts.map(t => [t, forceAt(t, p)]), 'rgba(124,240,192,.3)', 1.2); P.line((S.trace || []).map(q => [q[0], q[1]]), '#7CF0C0', 2.5); P.hline(F, 'rgba(255,138,128,.6)', [3, 3]); });
        Kk.draw(P); return;
      }
      if (p.tissue === 'skin') {
        const Kk = K.plotKey(g, [{ c: '#7CF0C0', label: 'the meter' }, { c: 'rgba(255,214,107,.7)', label: 'where it will settle', dash: [4, 3] }]);
        const H = S.hist, tmax = Math.max(60, S.ts * 1.05), top = Math.max(10, tewl(40, p.rh, p.airTs)) * 1.1;
        const P = g.Plot({ xmin: 0, xmax: tmax, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 's with the probe on', ylabel: 'g/m²/h', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { P.hline(tewl(p.strips, p.rh, p.airTs), 'rgba(255,214,107,.7)', [4, 3]); P.line(H.map(q => [q[0], q[1]]), '#7CF0C0', 2.4); });
        Kk.draw(P); return;
      }
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: p.digest ? 'digested tendon' : 'tendon' }, { c: 'rgba(201,212,234,.5)', label: p.digest ? 'healthy' : 'collagen digested', dash: [4, 3] }]);
      const curve = dig => { const pts = []; for (let s = 0; s <= utsOf(dig); s += utsOf(dig) / 60) pts.push([strainOf(s, dig) * 100, s]); return pts; };
      const st = p.load / p.csaT, br = st > utsOf(p.digest);
      const P = g.Plot({ xmin: 0, xmax: 12, ymin: 0, ymax: 110, pad: { t: Kk.t }, xlabel: 'stretch, %', ylabel: 'N on each mm²', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(curve(!p.digest), 'rgba(201,212,234,.5)', 1.3, [4, 3]); P.line(curve(p.digest), '#FFD66B', 2.5); P.vline(TEND.toe * 100, 'rgba(143,180,255,.4)', [2, 3]); P.tag(TEND.toe * 100, 100, 'the waves pulled straight', '#8FB4FF', 'left', 0); if (!br) P.dot(strainOf(st, p.digest) * 100, st, 5, '#FFD66B', '#0B0F18'); else P.tag(8, utsOf(p.digest), 'broken', '#FF8A80', 'left', -8); });
      Kk.draw(P); return;
    }
    if (p.setup === 'organs') {
      const M = S.meal, N0 = S.mealNormal, Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'this stomach' }, { c: 'rgba(201,212,234,.5)', label: 'healthy, same meal', dash: [4, 3] }, { c: 'rgba(255,138,128,.6)', label: 'more than 10 % left at 4 h: stuck', dash: [2, 3] }]);
      const P = g.Plot({ xmin: 0, xmax: GUT.hours * 60, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'minutes after the meal', ylabel: 'meal left, %', xticks: [0, 60, 120, 180, 240, 300], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(N0.curve.map(q => [q[0], 100 - q[1] * 100]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); P.line(M.curve.map(q => [q[0], 100 - q[1] * 100]), 'rgba(255,214,107,.35)', 1.4); P.line(M.curve.filter(q => q[0] <= S.ts / 60 + 1e-9).map(q => [q[0], 100 - q[1] * 100]), '#FFD66B', 2.6); P.vline(240, 'rgba(255,138,128,.6)', [2, 3]); P.hline(10, 'rgba(255,138,128,.4)', [2, 3]); P.dot(S.ts / 60, 100 - M.at(S.ts / 60) * 100, 5, '#FFD66B', '#0B0F18'); });
      Kk.draw(P); return;
    }
    const R = S.bodyR, Kk = K.plotKey(g, DANGER.filter(d => R.fails[d.k] != null || d.k === 'sat').slice(0, 4).map((d, i) => ({ c: DCOL[d.k], label: d.name.replace(/ \(.*\)/, '') })));
    const P = g.Plot({ xmin: 0, xmax: Math.log10(T_END), ymin: 0, ymax: 110, pad: { t: Kk.t }, xlabel: 'time (log)', ylabel: '% of the way to failure', xticks: [0, 1, 2, 3, 4, 5, 6, 7], xfmt: v => ['1 s', '10 s', '100 s', '17 min', '2.8 h', '28 h', '12 d', '116 d'][Math.round(v)] || '', yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { P.hline(100, 'rgba(255,138,128,.7)', [3, 3]); DANGER.forEach(d => { const pts = R.out.filter((_, i) => i % 3 === 0).map(r => [Math.log10(Math.max(1, r.t)), clamp(((d.k === 'sat' ? r.sat : r[d.k]) - d.normal) / (d.fail - d.normal) * 100, 0, 110)]); if (pts.some(q => q[1] > 1)) P.line(pts, DCOL[d.k], 2); }); P.vline(S.lt, 'rgba(255,214,107,.7)', [2, 3]); });
    Kk.draw(P);
  }
  const DCOL = { brain: '#FF6A9A', sat: '#FF8A80', glu: '#FFD66B', temp: '#FFB35C', water: '#8FD4FA', K: '#C89BFF', urea: '#9FE0B8', fat: '#E8C890' };
  function plot2(S, g) {
    if (early(S)) return a3().ask.hold(g);
    const p = S.p, K = kit();
    if (p.setup === 'hierarchy') {
      const N = ['mouse', 'cat', 'goat', 'human', 'horse', 'elephant'], Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'width of a red cell', box: true }, { c: '#FFD66B', label: 'number of cells', box: true }]);
      const P = g.Plot({ xmin: -0.6, xmax: 5.6, ymin: 0, ymax: 13, pad: { t: Kk.t, b: 30 }, xticks: N.map((_, i) => i), xfmt: i => N[Math.round(i)] || '', yticks: [0, 5, 10], yfmt: v => v + ' µm', ylabel: 'red cell' }).frame();
      P.clip(() => { N.forEach((k, i) => { const a = ANIMALS[k], on = k === p.animal, w = sci(cellsIn(a.kg)).split(' '); P.bar(i, a.rbc, 0.30, 0, on ? '#FF8A80' : 'rgba(255,138,128,.40)'); P.tag(i, 11.9, w[0], on ? '#FFD66B' : '#D9C48A', 'center', 0); P.tag(i, 10.9, w[1] || '', on ? '#FFD66B' : '#D9C48A', 'center', 0); }); });
      Kk.draw(P); return;
    }
    if (p.setup === 'special') {
      if (p.cell === 'rbc') {
        const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'narrowest tube it can pass' }, { c: '#8FB4FF', label: 'this capillary', dash: [4, 3] }]);
        const xs = []; for (let i = 0; i <= 50; i++) xs.push(i / 50);
        const P = g.Plot({ xmin: 95, xmax: 140, ymin: 2, ymax: 7, pad: { t: Kk.t }, xlabel: 'membrane area, µm² (volume fixed)', ylabel: 'tube width, µm', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { P.line(xs.map(s => { const q = rbcShape(s); return [q.A, q.tube]; }), '#FFD66B', 2.4); P.hline(p.dcap, '#8FB4FF', [4, 3]); const q = rbcShape(p.sph); P.dot(q.A, q.tube, 5.5, '#FFD66B', '#0B0F18'); P.tag(rbcShape(0).A, rbcShape(0).tube, 'normal: 3.0 µm', '#9FE0B8', 'right', -10); P.tag(rbcShape(1).A, rbcShape(1).tube, 'sphere: 5.6', '#FF8A80', 'left', -10); });
        Kk.draw(P); return;
      }
      if (p.cell === 'neuron') {
        const Kk = K.plotKey(g, [{ c: '#9FE0B8', label: 'one cell' }, { c: '#FFB0A0', label: 'chain of ' + p.clen + ' µm cells' }]);
        const xs = []; for (let i = 0; i <= 60; i++) xs.push(-3 + i / 60 * 3.3);
        const P = g.Plot({ xmin: -3, xmax: 0.3, ymin: -6, ymax: 2, pad: { t: Kk.t }, xlabel: 'length (log)', ylabel: 'time (log)', xticks: [-3, -2, -1, 0], xfmt: v => ['1 mm', '1 cm', '10 cm', '1 m'][v + 3], yticks: [-6, -3, 0], yfmt: v => ({ '-6': '1 µs', '-3': '1 ms', '0': '1 s' })[String(v)] }).frame();
        P.clip(() => { P.line(xs.map(x => [x, Math.log10(oneCell(Math.pow(10, x), p.diam, p.myelin))]), '#9FE0B8', 2.2); P.line(xs.map(x => [x, Math.log10(chainTime(Math.pow(10, x), p.diam, p.myelin, p.clen))]), '#FFB0A0', 2.2); P.dot(p.llen, Math.log10(oneCell(Math.pow(10, p.llen), p.diam, p.myelin)), 5, '#9FE0B8', '#0B0F18'); P.dot(p.llen, Math.log10(chainTime(Math.pow(10, p.llen), p.diam, p.myelin, p.clen)), 5, '#FFB0A0', '#0B0F18'); P.hline(Math.log10(0.1), 'rgba(255,214,107,.4)', [3, 3]); P.tag(-2.95, -1, 'a blink: 0.1 s', '#FFD66B', 'left', -8); });
        Kk.draw(P); return;
      }
      const Kk = K.plotKey(g, [{ c: '#8FD4FA', label: 'water in, µL an hour' }]);
      const P = g.Plot({ xmin: 0, xmax: rootArea(1.5, 200).total * 1.05, ymin: 0, ymax: uptake(1.5, 200) * 1.1, pad: { t: Kk.t }, xlabel: 'surface, mm²', ylabel: 'µL/h', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { P.line([[0, 0], [rootArea(1.5, 200).total * 1.05, rootArea(1.5, 200).total * 1.05 * ROOT.Lp]], 'rgba(143,212,250,.6)', 1.4, [4, 3]); [['no hairs', 0, 0], ['typical', 0.7, 100]].forEach(([n, l, d]) => { P.dot(rootArea(l, d).total, uptake(l, d), 4, '#C9D4EA'); P.tag(rootArea(l, d).total, uptake(l, d), n, '#C9D4EA', 'left', -9); }); P.dot(rootArea(p.hlen, p.hden).total, uptake(p.hlen, p.hden), 6, '#8FD4FA', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'tissues') {
      if (p.tissue === 'muscle') {
        const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'fast fibres' }, { c: '#FFB0A0', label: 'slow fibres' }]);
        const fs = []; for (let i = 0; i <= 40; i++) fs.push(Math.pow(10, -0.3 + i / 40 * 2.3));
        const rel = (ft, f) => peakForce(Object.assign({}, p, { ftype: ft, freq: f })) / Math.max(1e-12, fMax(p)) * 100;
        const P = g.Plot({ xmin: -0.3, xmax: 2, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'shocks a second (log)', ylabel: '% of its full pull', xticks: [0, 1, 2], xfmt: v => ['1', '10', '100'][v], yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { if (!S._fcurve || S._fcurve.key !== p.volt + '|' + p.lcsa) S._fcurve = { key: p.volt + '|' + p.lcsa, fast: fs.map(f => [Math.log10(f), rel('fast', f)]), slow: fs.map(f => [Math.log10(f), rel('slow', f)]) }; P.line(S._fcurve.fast, '#FFD66B', 2.2); P.line(S._fcurve.slow, '#FFB0A0', 2.2); P.dot(Math.log10(p.freq), rel(p.ftype, p.freq), 5.5, p.ftype === 'fast' ? '#FFD66B' : '#FFB0A0', '#0B0F18'); });
        Kk.draw(P); return;
      }
      if (p.tissue === 'skin') {
        const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'water lost' }, { c: 'rgba(143,212,250,.6)', label: 'dead layers left', dash: [4, 3] }]);
        const ns = []; for (let n = 0; n <= 40; n++) ns.push(n);
        const top = tewl(40, p.rh, p.airTs) * 1.1;
        const P = g.Plot({ xmin: 0, xmax: 40, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'tape strips', ylabel: 'g/m²/h', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { P.line(ns.map(n => [n, layersLeft(n) / 16 * top]), 'rgba(143,212,250,.6)', 1.3, [4, 3]); P.line(ns.map(n => [n, tewl(n, p.rh, p.airTs)]), '#FFD66B', 2.4); P.dot(p.strips, tewl(p.strips, p.rh, p.airTs), 5.5, '#FFD66B', '#0B0F18'); });
        Kk.draw(P); return;
      }
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'breaking force' }, { c: '#8FB4FF', label: 'your load', dot: true }]);
      const P = g.Plot({ xmin: 0, xmax: 100, ymin: 0, ymax: 11000, pad: { t: Kk.t }, xlabel: 'tendon cross-section, mm²', ylabel: 'force, N', xfmt: v => v.toFixed(0), yfmt: v => (v / 1000).toFixed(0) + 'k' }).frame();
      P.clip(() => { P.line([[0, 0], [100, utsOf(p.digest) * 100]], '#FFD66B', 2.4); if (p.digest) P.line([[0, 0], [100, utsOf(false) * 100]], 'rgba(201,212,234,.5)', 1.2, [4, 3]); P.dot(p.csaT, p.load, 6, '#8FB4FF', '#0B0F18'); P.tag(65, 6500, 'Achilles ≈ 65 mm²', '#C9D4EA', 'left', -10); });
      Kk.draw(P); return;
    }
    if (p.setup === 'organs') {
      const E = effective(p), Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'the lining, this stomach' }, { c: '#9FE0B8', label: 'healthy barrier', dash: [5, 3] }, { c: '#FF8A80', label: 'no gel', dash: [2, 3] }]);
      const xs = []; for (let i = 0; i <= 60; i++) xs.push(1 + i / 60 * 6);
      const P = g.Plot({ xmin: 1, xmax: 7, ymin: 1, ymax: 8, pad: { t: Kk.t }, xlabel: 'pH inside the stomach', ylabel: 'pH at the lining', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(xs.map(x => [x, barrier(x, 150, 3).pHs]), '#9FE0B8', 1.3, [5, 3]); P.line(xs.map(x => [x, barrier(x, 0, 3).pHs]), '#FF8A80', 1.3, [2, 3]); P.line(xs.map(x => [x, barrier(x, E.gel, E.hco3).pHs]), '#FFD66B', 2.4); P.dot(E.pHl, barrier(E.pHl, E.gel, E.hco3).pHs, 5.5, '#FFD66B', '#0B0F18'); P.hline(4, 'rgba(255,138,128,.4)', [2, 3]); P.tag(1.05, 3.8, 'below 4: the lining is digested', '#FF8A80', 'left', 0); });
      Kk.draw(P); return;
    }
    const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'first failure, each organ out', box: true }]);
    const names = ['heart', 'lungs', 'liver', 'skin', 'gut', 'kidneys'];
    if (!S._land || S._land.key !== landKey(p)) S._land = { key: landKey(p), v: names.map(k => { const R = bodyRun(Object.assign({}, p, { organ: k })), f = firstFail(R); return f ? R.fails[f] : T_END; }) };
    const P = g.Plot({ xmin: -0.6, xmax: names.length - 0.4, ymin: 0, ymax: Math.log10(T_END), pad: { t: Kk.t }, xticks: names.map((_, i) => i), xfmt: i => names[Math.round(i)] || '', yticks: [0, 1, 2, 3, 4, 5, 6, 7], yfmt: v => ['1 s', '10 s', '100 s', '17 m', '2.8 h', '28 h', '12 d', '116 d'][v], ylabel: 'time (log)' }).frame();
    P.clip(() => { S._land.v.forEach((v, i) => P.bar(i, Math.log10(Math.max(1, v)), 0.3, 0, names[i] === p.organ ? '#FF8A80' : 'rgba(255,138,128,.35)')); });
    Kk.draw(P);
  }
  const landKey = p => [p.act, p.pure, p.drink, p.meals, p.airT, p.mass, p.fatPct].join('|');

  /* ============================================================
     READOUTS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p, A = Q(S), k = !A || S._done || S._free, h = v => k ? v : '?', live = said(S) >= 0 || !A;
    if (p.setup === 'hierarchy') {
      const P = PATHS[p.path], i = levelNow(p), lv = P[i], a = ANIMALS[p.animal];
      return [{ label: 'Level', value: lv.lv, flag: 'accent', hint: (i + 1) + ' of ' + P.length }, { label: 'One of these', value: lenT(lv.size), hint: lv.unit + (lv.size >= 0.4 ? ', tall' : ', across') }, { label: 'View', value: lenT(Math.pow(10, p.zoom)), hint: 'how wide the scene is' }, { label: 'Seen with', value: h(lv.inst.split(' (')[0].split(';')[0].replace(/^an? /, '')), hint: k ? '' : 'you decide' }, { label: 'How many', value: i ? sci(lv.inUp) : '1', hint: i ? lv.up : 'the whole living thing' }].concat(p.path === 'human' ? [{ label: 'Cells in ' + a.name, value: h(sci(cellsIn(a.kg))), hint: k ? 'its mass sets the number' : 'predict first' }, { label: 'Its red cells', value: h(a.rbc.toFixed(1)), unit: k ? 'µm' : '', hint: 'ours are 7.8 µm' }] : [{ label: 'Chloroplasts in one leaf', value: sci(2.4e7 * 40), hint: 'the green makers of food' }]);
    }
    if (p.setup === 'special') {
      if (p.cell === 'rbc') { const sh = rbcShape(p.sph), L95 = loaded(sh, p.transit); return [{ label: 'Width of the cell', value: sh.D.toFixed(1), unit: 'µm', hint: 'thickest ' + sh.thick.toFixed(1) + ' µm' }, { label: 'Its skin', value: sh.A.toFixed(0), unit: 'µm²', hint: 'a healthy disc has 134' }, { label: 'Space inside', value: sh.V.toFixed(0), unit: 'µm³', hint: 'the same for disc and ball' }, { label: 'Capillary', value: p.dcap.toFixed(1), unit: 'µm', hint: 'real ones: 3 to 8 µm' }, { label: 'Tightest tube it can pass', value: h(sh.tube.toFixed(1)), unit: k ? 'µm' : '', flag: k ? sh.tube <= p.dcap ? 'ok' : 'crit' : '', hint: k ? sh.tube <= p.dcap ? 'it gets through' : 'it is stuck' : 'predict first' }, { label: 'Full of oxygen', value: h(sh.tube > p.dcap ? 'none' : Math.round(L95 * 100)), unit: k && sh.tube <= p.dcap ? '%' : '', flag: 'accent', hint: k && sh.tube > p.dcap ? 'it never reaches the air' : 'after ' + p.transit + ' s in the lung' }]; }
      if (p.cell === 'neuron') { const Lm = Math.pow(10, p.llen), one = oneCell(Lm, p.diam, p.myelin), ch = chainTime(Lm, p.diam, p.myelin, p.clen); return [{ label: 'Distance', value: lenT(Lm), hint: 'spine to toe is about 1 m' }, { label: 'Signal speed', value: speedOf(p.diam, p.myelin).toFixed(1), unit: 'm/s', hint: p.myelin ? 'thick and wrapped: fast' : 'no wrapping: slow' }, { label: 'Cells in the chain', value: sci(nCells(Lm, p.clen)), hint: p.clen + ' µm each' }, { label: 'One long cell takes', value: h(fmtMs(one)), flag: 'accent', hint: k ? 'no gaps to cross' : 'predict first' }, { label: 'The chain takes', value: h(fmtMs(ch)), flag: k ? 'crit' : '', hint: k ? Math.round(ch / one) + ' times as long' : 'half a millisecond a gap' }]; }
      const R = rootArea(p.hlen, p.hden); return [{ label: 'Hairs', value: Math.round(R.n).toLocaleString('en-US'), hint: 'on 1 cm of root, ' + p.hden + ' to each mm²' }, { label: 'Hair length', value: p.hlen.toFixed(2), unit: 'mm', hint: 'each one is a single cell' }, { label: 'Bald surface', value: R.base.toFixed(0), unit: 'mm²', hint: 'on 1 cm of root' }, { label: 'With the hairs', value: h(R.total.toFixed(0)), unit: k ? 'mm²' : '', hint: k ? '' : 'predict first' }, { label: 'More surface', value: h((R.total / R.base).toFixed(1)), unit: k ? 'times' : '', flag: 'accent', hint: '' }, { label: 'Water taken in', value: h(uptake(p.hlen, p.hden).toFixed(2)), unit: k ? 'µL an hour' : '', hint: 'by 1 cm of root' }];
    }
    if (p.setup === 'tissues') {
      if (p.tissue === 'muscle') return [{ label: 'Shocks', value: String(p.freq), unit: 'a second', hint: 'each ' + p.volt.toFixed(1) + ' volts' }, { label: 'Fibres reached', value: h(Math.round(recruit(p.volt) * 100)), unit: k ? 'in 100' : '', hint: 'stronger shocks reach more' }, { label: 'Pull now', value: live ? fmtN(forceAt(S.tw || 0, p)) : '0 N', hint: 'on the force gauge' }, { label: 'Hardest pull', value: h(fmtN(peakForce(p))), flag: 'accent', hint: k ? Math.round(peakForce(p) / Math.max(1e-12, fMax(p)) * 100) + ' % of all these fibres can do' : 'predict first' }, { label: 'One twitch lasts', value: (FIB[p.ftype].tc * 4000).toFixed(0), unit: 'ms', hint: p.ftype === 'fast' ? 'fast, pale fibres' : 'slow, red fibres' }, { label: 'Muscle thickness', value: Math.pow(10, p.lcsa).toPrecision(2), unit: 'cm²', hint: 'cut across; your biceps: 5' }];
      if (p.tissue === 'skin') return [{ label: 'Strips pulled', value: live ? String(p.strips) : '0', hint: live ? 'each takes 6 % of what is left' : p.strips + ' to pull' }, { label: 'Dead layers left', value: layersLeft(live ? p.strips : 0).toFixed(1), unit: 'of 16', hint: 'flat cells, stuck together' }, { label: 'Water lost', value: (live ? S.reading : tewl(0, p.rh, p.airTs)).toFixed(1), unit: 'g', flag: 'accent', hint: 'from 1 m² in an hour' }, { label: 'Whole skin loses', value: tewl(0, p.rh, p.airTs).toFixed(1), unit: 'g', hint: 'from 1 m² in an hour' }, { label: 'Air', value: p.rh + ' %', hint: 'damp, at ' + p.airTs + ' °C' }];
      const st = p.load / p.csaT, br = S.snap || st > utsOf(p.digest); return [{ label: 'Pull', value: Math.round(p.load).toLocaleString('en-US'), unit: 'N', flag: 'accent', hint: 'the weight of ' + persons(p.load / 687) }, { label: 'On each mm²', value: st.toFixed(0), unit: 'N', hint: 'the pull shared out' }, { label: 'Stretch', value: br ? 'snapped' : (strainOf(st, p.digest) * 100).toFixed(1), unit: br ? '' : '%', flag: br ? 'crit' : '', hint: 'first the waves straighten' }, { label: 'Thickness', value: String(p.csaT), unit: 'mm²', hint: 'a real Achilles: 50 to 70' }, { label: 'Snaps at', value: h(Math.round(utsOf(p.digest) * p.csaT).toLocaleString('en-US')), unit: k ? 'N' : '', hint: k ? (utsOf(p.digest) * p.csaT / 687).toFixed(1) + ' people' : 'pull it and see' }];
    }
    if (p.setup === 'organs') { const E = effective(p), B = barrier(E.pHl, E.gel, E.hco3), M = S.meal; return [{ label: 'Inside the stomach', value: 'pH ' + E.pHl.toFixed(1), hint: E.pHl < 3 ? 'strong acid' : E.pHl < 6 ? 'weak acid' : 'almost no acid' }, { label: 'Slime', value: E.gel.toFixed(0), unit: 'µm', hint: 'over the lining' }, { label: 'At the lining', value: h('pH ' + B.pHs.toFixed(1)), flag: k ? B.pHs < 4 ? 'crit' : 'ok' : '', hint: k ? B.surfH > 0 ? 'acid touches the cells' : '7 is neutral: safe' : 'predict first' }, { label: 'Meal gone', value: Math.round(M.at(S.ts / 60) * 100), unit: '%', hint: 'after ' + fmtH(S.ts) + ', ' + p.lapse + ' times faster than life' }, { label: 'Half gone at', value: h(isFinite(M.t50) ? M.t50.toFixed(0) : 'never'), unit: k && isFinite(M.t50) ? 'min' : '', flag: 'accent', hint: 'bites of ' + p.bite + ' mm' }, { label: 'Left at 4 hours', value: h(Math.round(M.left4h * 100)), unit: k ? '%' : '', flag: k ? M.left4h > 0.1 ? 'crit' : 'ok' : '', hint: 'a healthy stomach: under 10 %' }]; }
    const R = S.bodyR, ff = firstFail(R), row = rowAt(R, live ? Math.pow(10, S.lt) : 1);
    return [{ label: 'Switched off', value: ORGANS[p.organ].name.replace(/^the /, ''), flag: 'accent', hint: ACT[p.act].name }, { label: 'Fails first', value: h(ff ? DANGER.find(d => d.k === ff).failName : 'nothing'), flag: k && ff ? 'crit' : '', hint: k ? ff ? 'after ' + fmtDur(R.fails[ff]) : 'in 120 days' : 'predict first' }, { label: 'Oxygen in the blood', value: row.sat.toFixed(0), unit: '%', hint: 'you black out near 50' }, { label: 'Sugar in the blood', value: row.glu.toFixed(1), unit: 'mM', hint: (p.meals ? 'three meals a day' : 'no meals') + '; coma below 2.8' }, { label: 'Body heat', value: row.temp.toFixed(1), unit: '°C', hint: 'air at ' + p.airT + ' °C; heat stroke at 41' }, { label: 'Water lost', value: row.water.toFixed(1), unit: 'L', hint: (p.drink ? 'drinking' : 'not drinking') + '; 7 L is deadly' }, { label: 'Waste in the blood', value: row.urea.toFixed(0), unit: 'mM urea', hint: 'poison above 40' }, { label: 'Fat in store', value: row.fat.toFixed(1), unit: 'kg', hint: 'food for weeks' }, { label: 'Oxygen held', value: (R.T0 * 1000).toFixed(0), unit: 'mL', hint: p.pure ? 'lungs full of pure oxygen' : 'lungs and blood together' }];
  }

  function equation(S) {
    const p = S.p, E = early(S) ? a3().ask.blank(L.E) : L.E;
    if (p.setup === 'hierarchy') { const a = ANIMALS[p.animal]; return E.v('N') + E.sub('cells') + ' ' + E.op('=') + ' 3.72×10¹³ × ' + E.frac(E.n(a.kg, 'kg'), E.n(70, 'kg')) + ' ' + E.op('=') + ' ' + E.n(sci(cellsIn(a.kg)), '') + '   ·   field ' + E.op('=') + ' 10<sup>' + p.zoom.toFixed(2) + '</sup> m ' + E.op('=') + ' ' + E.n(lenT(Math.pow(10, p.zoom)), ''); }
    if (p.setup === 'special') {
      if (p.cell === 'rbc') { const sh = rbcShape(p.sph); return E.v('V') + ' ' + E.op('=') + ' ' + E.frac(E.v('r') + E.v('A'), '2') + ' − ' + E.frac('2π' + E.v('r') + '³', '3') + ' → ' + E.v('d') + E.sub('min') + ' ' + E.op('=') + ' 2' + E.v('r') + ' ' + E.op('=') + ' ' + E.n(sh.tube.toFixed(2), 'µm') + '   ·   loaded ' + E.op('=') + ' 1 − Σ' + E.frac('8', '(2n+1)²π²') + E.v('e') + '<sup>−(2n+1)²π²Dt/4z²</sup> ' + E.op('=') + ' ' + E.n(Math.round(loaded(sh, p.transit) * 100), '%'); }
      if (p.cell === 'neuron') { const Lm = Math.pow(10, p.llen); return E.v('t') + ' ' + E.op('=') + ' ' + E.frac(E.v('L'), E.v('v')) + ' + (' + E.v('n') + ' − 1) × 0.5 ms ' + E.op('=') + ' ' + E.frac(E.n(lenT(Lm), ''), E.n(speedOf(p.diam, p.myelin).toFixed(1), 'm/s')) + ' + ' + E.n(sci(nCells(Lm, p.clen) - 1), '') + ' × 0.5 ms ' + E.op('=') + ' ' + E.n(fmtMs(chainTime(Lm, p.diam, p.myelin, p.clen)), ''); }
      const A = rootArea(p.hlen, p.hden); return E.v('A') + ' ' + E.op('=') + ' 2π' + E.v('rL') + ' + ' + E.v('n') + ' × 2π' + E.v('r') + E.sub('h') + E.v('ℓ') + ' ' + E.op('=') + ' ' + E.n(A.base.toFixed(1), '') + ' + ' + E.n(Math.round(A.n), '') + ' × 2π × 0.006 × ' + E.n(p.hlen.toFixed(2), '') + ' ' + E.op('=') + ' ' + E.n(A.total.toFixed(1), 'mm²');
    }
    if (p.setup === 'tissues') {
      if (p.tissue === 'muscle') return E.v('F') + ' ' + E.op('=') + ' 22.5 N/cm² × ' + E.v('A') + ' × ' + E.v('f') + E.sub('rec') + ' × (1 − ' + E.v('e') + '<sup>−a/3.48</sup>),   ' + E.v('a') + ' ' + E.op('=') + ' Σ twitches ' + E.op('→') + ' peak ' + E.n(fmtN(peakForce(p)), '');
      if (p.tissue === 'skin') return E.v('J') + ' ' + E.op('=') + ' ' + E.frac('Δ' + E.v('c'), E.v('n') + E.v('r') + ' + ' + E.v('r') + E.sub('air')) + ' ' + E.op('=') + ' ' + E.frac(E.n((csat(32) - p.rh / 100 * csat(p.airTs)).toFixed(1), 'g/m³'), E.n(layersLeft(p.strips).toFixed(1), '') + ' × 683 + 780 s/m') + ' ' + E.op('=') + ' ' + E.n(tewl(p.strips, p.rh, p.airTs).toFixed(1), 'g/m²/h');
      return E.v('σ') + ' ' + E.op('=') + ' ' + E.frac(E.v('F'), E.v('A')) + ' ' + E.op('=') + ' ' + E.frac(E.n(p.load, 'N'), E.n(p.csaT, 'mm²')) + ' ' + E.op('=') + ' ' + E.n((p.load / p.csaT).toFixed(1), 'MPa') + ' ' + (p.load / p.csaT > utsOf(p.digest) ? E.op('>') + ' ' + utsOf(p.digest) + ' MPa → it breaks' : E.op('<') + ' ' + utsOf(p.digest) + ' MPa → it holds');
    }
    if (p.setup === 'organs') { const Ef = effective(p), B = barrier(Ef.pHl, Ef.gel, Ef.hco3); return E.v('J') + E.sub('needed') + ' ' + E.op('=') + ' ' + E.frac(E.v('D') + '(' + E.v('c') + E.sub('acid') + ' + ' + E.v('c') + E.sub('HCO₃')+ ')', E.v('L')) + ' ' + E.op('=') + ' ' + E.frac('2×10⁻¹¹ × (' + B.cL.toFixed(1) + ' + 20) mM', E.n(Ef.gel.toFixed(0), 'µm')) + ' ' + E.op('=') + ' ' + E.n(B.need.toFixed(2), 'µmol/cm²/h') + ' ' + (B.need <= Ef.hco3 ? E.op('≤') + ' ' + Ef.hco3.toFixed(1) + ' → the lining stays neutral' : E.op('>') + ' ' + Ef.hco3.toFixed(1) + ' → acid reaches the lining'); }
    const R = S.bodyR, ff = firstFail(R);
    if (p.organ === 'lungs') return E.v('t') + ' ' + E.op('=') + ' ' + E.frac('O₂ store − O₂ at blackout', 'O₂ used a minute') + ' ' + E.op('=') + ' ' + E.frac(E.n((R.T0 * 1000).toFixed(0), 'mL') + ' − ~590 mL', E.n((250 * p.mass / 70 * ACT[p.act].met).toFixed(0), 'mL/min')) + ' ' + E.op('=') + ' ' + E.n(fmtDur(R.fails.sat || Infinity), '');
    return 'first to fail ' + E.op('=') + ' the store that runs out soonest: ' + E.v('t') + ' ' + E.op('=') + ' ' + E.frac('store', 'rate of loss') + ' ' + E.op('→') + ' ' + (ff ? DANGER.find(d => d.k === ff).failName + ' at ' + fmtDur(R.fails[ff]) : 'none in 120 days');
  }
  const EQ_NOTE = S => {
    if (early(S)) return a3().ask.NOTE;
    const p = S.p;
    if (p.setup === 'hierarchy') return 'The count assumes every mammal is built from cells of about the same size, so the number scales with mass. The census of a 70 kg adult (Bianconi et al. 2013) is 3.72 × 10¹³ cells — 71 % of them red blood cells. An elephant’s cells are not bigger than a mouse’s: there are about 200 000 times as many.';
    if (p.setup === 'special') return p.cell === 'rbc' ? 'Oxygen gets into a red cell through its faces; each part of the cell fills in a time set by the square of its thickness. D here is the lab’s one assumed constant — the effective speed of the oxygen front while haemoglobin is soaking it up. What does not depend on D: the disc fills about 4 times faster than a sphere of the same volume, and only a cell with spare membrane can fold into a 3 µm tube.' : p.cell === 'neuron' ? 'A signal is fast inside one cell and slow at every gap between cells (a synapse costs about 0.5 ms). That is why the cells that carry signals far are a metre long rather than a chain of ordinary cells.' : 'Water enters a root through its surface. Root hairs are single cells grown sideways: they cost the plant very little volume and multiply the surface several times.';
    if (p.setup === 'tissues') return p.tissue === 'muscle' ? 'One fibre makes about half a millinewton; a muscle’s force is the fibres pulling side by side, so it grows with the cross-section (22.5 N per cm²). The nervous system grades force two ways: more fibres (recruitment) and faster shocks (summation, up to fused tetanus).' : p.tissue === 'skin' ? 'The outer 16 or so layers are dead, flattened cells packed with keratin and lipid. Each is a resistance in series, so removing layers one by one with tape lets water escape faster and faster — a tissue protects as a sheet, not as single cells.' : 'A tendon is mostly collagen made by a few cells. The wavy crimp straightens first (the soft “toe”), then the fibres themselves stretch until they tear at about 100 MPa — a 65 mm² Achilles tendon holds about 9 times body weight.';
    if (p.setup === 'organs') return 'Each layer has its own job: the glands make acid and pepsin, the gel and bicarbonate keep the acid off the lining, the blood brings the bicarbonate, the muscle grinds and pushes. D, the effective diffusion of acid in the gel, is the one calibrated constant; how the barrier fails — thinner gel, less bicarbonate, lower pH — is what the model shows.';
    return 'The body is a set of stores kept topped up by organs: oxygen by the lungs (a few minutes’ worth), glucose by the liver (an hour or so between meals), water by the gut (days), and the kidneys clear what builds up (a week). Every store needs the heart to move it — which is why its loss is felt in seconds.';
  };

  /* ============================================================
     DRAGGING
     ============================================================ */
  function onPointer() { return false; }
  function onDrag(S, e) {
    const p = S.p, id = e.id, st = e.phase === 'start', G = g3(), span = (a, b) => { const A = G.at(S, a), B = G.at(S, b); return Math.max(4, Math.hypot(A.x - B.x, A.y - B.y)); };
    if (id.indexOf('org-') === 0) { if (st) { p.organ = id.slice(4); p.pre = 1; setup(S); } return; }
    if (id === 'zoom') { if (S._lad) p.zoom = clamp(S._lad(e.y), ZMIN[p.path], ZMAX[p.path]); }
    else if (id === 'dcap') p.dcap = Math.round(clamp((S._dc = (st || S._dc == null ? p.dcap : S._dc) + 2 * e.dy / span([0, 0, 0], [0, 0, 1])), 2, 8) * 10) / 10;
    else if (id === 'diam') p.diam = Math.round(clamp((S._dm = (st || S._dm == null ? p.diam : S._dm) - e.dy * 0.12), 0.5, 20) * 2) / 2;
    else if (id === 'hlen' && p.hden < 5) { if (e.dy < 0) { p.hden = 100; p.hlen = 0.1; S._hl = 0.1; } } else if (id === 'hlen') p.hlen = Math.round(clamp((S._hl = (st || S._hl == null ? p.hlen : S._hl) - e.dy / span([0, 0, 0], [0, 0, 1])), 0, 1.5) * 20) / 20;
    else if (id === 'freq') { S._fq = clamp((st || S._fq == null ? Math.log10(p.freq) : S._fq) + (e.dx - e.dy) * 0.012, Math.log10(0.5), 2); const f = Math.pow(10, S._fq); p.freq = f < 5 ? Math.round(f * 2) / 2 : Math.round(f); }
    else if (id === 'strips') { S._sp = (st ? 0 : S._sp || 0) - e.dy; while (S._sp > 9 && p.strips < 40) { S._sp -= 9; p.strips++; } if (S._sp < -30 && p.strips > 0) { p.strips = 0; S._sp = 0; } }
    else if (id === 'load') p.load = Math.round(clamp(p.load - e.dy * 34, 0, 10000) / 50) * 50;
    else if (id === 'gel') p.gel = Math.round(clamp((S._gl = (st || S._gl == null ? p.gel : S._gl) - e.dy * 1.6), 0, 300) / 5) * 5;
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const R_ = true;
  L.register({
    id: 'g6b-levels',
    grade: 6, unit: '6B', topics: ['B3'],
    subject: 'biology',
    name: 'Levels of Organization',
    chapter: 'Cells, Bodies and Senses',
    exams: ['NGSS MS-LS1-3', 'NGSS MS-LS1-1', 'CAST'],
    weight: 'Bodies',
    is3D: true,
    autoplay: true,
    bloom: 0.06,
    stageHint: 'Drag or tap the gold rings',
    lede: 'Zoom from a whole body to a single <b>molecule</b> and count each level: 3.72 × 10¹³ cells make you, and an elephant’s are no bigger. See why a red cell is a <b>disc</b> and a nerve cell a metre long — the same genes, different ones switched on. ' +
      'Make <b>tissues</b> work: shock a muscle until its pulls add up, peel skin away layer by layer, pull a tendon until it tears. Open the <b>stomach</b> wall and knock each layer out. Then switch off one <b>organ</b> and time what fails first.',

    params: Object.assign(preset({}), { auto: 1 }),
    presets: [
      { name: 'A human, from body to molecule', params: preset({ path: 'human', zoom: Math.log10(2.2) }) },
      { name: 'Start at the heart and dive in', params: preset({ path: 'human', zoom: Math.log10(0.16) }) },
      { name: 'A bean plant, to its chlorophyll', params: preset({ path: 'plant', zoom: Math.log10(0.75) }) },
      { name: 'An elephant and its cells', params: preset({ path: 'human', animal: 'elephant', zoom: Math.log10(7e-4) }) },
      { name: 'A normal red cell in a 3 µm capillary', params: preset({ setup: 'special', cell: 'rbc', sph: 0, dcap: 3.2 }) },
      { name: 'A cell rounded up into a ball', params: preset({ setup: 'special', cell: 'rbc', sph: 1, dcap: 4, transit: 0.25 }) },
      { name: 'A metre of nerve: one cell or a chain?', params: preset({ setup: 'special', cell: 'neuron', llen: 0, diam: 10, myelin: true }) },
      { name: 'A root with no hairs', params: preset({ setup: 'special', cell: 'root', hden: 0 }) },
      { name: 'Muscle: one twitch', params: preset({ setup: 'tissues', tissue: 'muscle', freq: 1, volt: 8 }) },
      { name: 'Slow fibres, 50 shocks a second', params: preset({ setup: 'tissues', tissue: 'muscle', freq: 50, volt: 8, ftype: 'slow' }) },
      { name: 'Muscle: a weak shock', params: preset({ setup: 'tissues', tissue: 'muscle', freq: 50, volt: 3.5 }) },
      { name: 'Skin: 20 strips of tape', params: preset({ setup: 'tissues', tissue: 'skin', strips: 20 }) },
      { name: 'An Achilles tendon', params: preset({ setup: 'tissues', tissue: 'tendon', load: 700, csaT: 65 }) },
      { name: 'The stomach, every layer working', params: preset({ setup: 'organs', knock: 'none', pHl: 2 }) },
      { name: 'Aspirin and the slime', params: preset({ setup: 'organs', knock: 'mucus', pHl: 1.6 }) },
      { name: 'The stomach’s muscle switched off', params: preset({ setup: 'organs', knock: 'muscle' }) },
      { name: 'Swallowed whole: 15 mm bites', params: preset({ setup: 'organs', bite: 15 }) },
      { name: 'Stop breathing, at rest', params: preset({ setup: 'systems', organ: 'lungs', act: 'rest' }) },
      { name: 'Breathe pure oxygen first, then stop', params: preset({ setup: 'systems', organ: 'lungs', pure: true }) },
      { name: 'The heart stops', params: preset({ setup: 'systems', organ: 'heart' }) },
      { name: 'No kidneys, still drinking', params: preset({ setup: 'systems', organ: 'kidneys' }) },
      { name: 'Running with no sweat glands', params: preset({ setup: 'systems', organ: 'skin', act: 'run', airT: 25 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Investigation', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The zoom', when: is('hierarchy'), items: [
        { key: 'path', type: 'select', label: 'Follow', restructure: R_, rebuild: true, options: [{ value: 'human', label: 'a human, into the heart' }, { value: 'plant', label: 'a bean plant, into a leaf' }] },
        { key: 'zoom', label: 'Field of view (log)', min: -8.5, max: 0.35, step: 0.01, fmt: v => lenT(Math.pow(10, v)) },
        { key: 'animal', type: 'select', label: 'The animal counted', restructure: false, when: S => S.p.path === 'human', options: Object.keys(ANIMALS).map(k => ({ value: k, label: ANIMALS[k].name.replace(/^an? /, '') })) }] },
      { group: 'The cell', when: is('special'), items: [
        { key: 'cell', type: 'select', label: 'Cell', restructure: R_, rebuild: true, options: [{ value: 'rbc', label: 'red blood cell' }, { value: 'neuron', label: 'nerve cell' }, { value: 'root', label: 'root hair cell' }] },
        { key: 'sph', label: 'Membrane lost (0 disc → 1 sphere)', min: 0, max: 1, step: 0.01, when: S => S.p.cell === 'rbc', fmt: v => (rbcShape(v).A).toFixed(0) + ' µm² left' },
        { key: 'dcap', label: 'Capillary width', min: 2, max: 8, step: 0.1, unit: 'µm', when: S => S.p.cell === 'rbc', fmt: v => v.toFixed(1) },
        { key: 'transit', label: 'Time in a lung capillary', min: 0.1, max: 1.2, step: 0.05, unit: 's', when: S => S.p.cell === 'rbc', fmt: v => v.toFixed(2) },
        { key: 'llen', label: 'Distance to cover', min: -3, max: 0.3, step: 0.01, when: S => S.p.cell === 'neuron', fmt: v => lenT(Math.pow(10, v)) },
        { key: 'diam', label: 'Axon diameter', min: 0.5, max: 20, step: 0.5, unit: 'µm', when: S => S.p.cell === 'neuron' },
        { key: 'myelin', type: 'toggle', label: 'Myelin sheath', when: S => S.p.cell === 'neuron' },
        { key: 'clen', label: 'Length of each cell in a chain', min: 20, max: 500, step: 10, unit: 'µm', when: S => S.p.cell === 'neuron' },
        { key: 'hlen', label: 'Root hair length', min: 0, max: 1.5, step: 0.05, unit: 'mm', when: S => S.p.cell === 'root', fmt: v => v.toFixed(2) },
        { key: 'hden', label: 'Root hairs per mm²', min: 0, max: 200, step: 5, when: S => S.p.cell === 'root' }] },
      { group: 'The tissue', when: is('tissues'), items: [
        { key: 'tissue', type: 'select', label: 'Tissue', restructure: R_, rebuild: true, options: [{ value: 'muscle', label: 'muscle (with its nerve)' }, { value: 'skin', label: 'skin: an epithelium' }, { value: 'tendon', label: 'tendon: connective' }] },
        { key: 'freq', label: 'Shocks a second', min: 0.5, max: 100, step: 0.5, unit: 'Hz', restructure: R_, when: S => S.p.tissue === 'muscle' },
        { key: 'volt', label: 'Shock strength', min: 0, max: 10, step: 0.1, unit: 'V', when: S => S.p.tissue === 'muscle', fmt: v => v.toFixed(1) },
        { key: 'lcsa', label: 'Muscle cross-section', min: -4.7, max: 1.9, step: 0.05, when: S => S.p.tissue === 'muscle', fmt: v => { const c = Math.pow(10, v); return c < 0.01 ? (c * 100).toPrecision(2) + ' mm²' : c.toPrecision(2) + ' cm²'; } },
        { key: 'ftype', type: 'select', label: 'Fibres', restructure: R_, when: S => S.p.tissue === 'muscle', options: [{ value: 'fast', label: 'fast (white)' }, { value: 'slow', label: 'slow (red)' }] },
        { key: 'strips', label: 'Tape strips taken', min: 0, max: 40, step: 1, restructure: R_, when: S => S.p.tissue === 'skin' },
        { key: 'rh', label: 'Room humidity', min: 10, max: 90, step: 5, unit: '%', restructure: R_, when: S => S.p.tissue === 'skin' },
        { key: 'airTs', label: 'Room temperature', min: 15, max: 32, step: 1, unit: '°C', restructure: R_, when: S => S.p.tissue === 'skin' },
        { key: 'load', label: 'Load', min: 0, max: 10000, step: 50, unit: 'N', when: S => S.p.tissue === 'tendon' },
        { key: 'csaT', label: 'Tendon cross-section', min: 10, max: 100, step: 1, unit: 'mm²', when: S => S.p.tissue === 'tendon' },
        { key: 'digest', type: 'toggle', label: 'Digest the collagen (collagenase)', when: S => S.p.tissue === 'tendon' }] },
      { group: 'The stomach', when: is('organs'), items: [
        { key: 'knock', type: 'select', label: 'Knock out', restructure: R_, options: Object.keys(KNOCK).map(k => ({ value: k, label: { none: 'nothing', acid: 'acid cells', mucus: 'mucus (aspirin)', muscle: 'muscle', blood: 'blood supply' }[k] })) },
        { key: 'pHl', label: 'Acid in the lumen', min: 1, max: 7, step: 0.1, unit: 'pH', fmt: v => v.toFixed(1) },
        { key: 'gel', label: 'Mucus gel', min: 0, max: 300, step: 5, unit: 'µm' },
        { key: 'hco3', label: 'Bicarbonate secreted', min: 0, max: 6, step: 0.1, unit: 'µmol/cm²/h', fmt: v => v.toFixed(1) },
        { key: 'bite', label: 'Size of the bites swallowed', min: 1, max: 15, step: 0.5, unit: 'mm', restructure: R_ },
        { key: 'waves', label: 'Antral waves', min: 0, max: 5, step: 0.5, unit: '/min', restructure: R_ },
        { key: 'lapse', type: 'select', label: 'Time-lapse', restructure: false, options: [{ value: 60, label: '×60' }, { value: 300, label: '×300' }, { value: 900, label: '×900' }] }] },
      { group: 'The body', when: is('systems'), items: [
        { key: 'organ', type: 'select', label: 'Knock out', restructure: R_, options: Object.keys(ORGANS).map(k => ({ value: k, label: { none: 'nothing', heart: 'heart', lungs: 'lungs', liver: 'liver', kidneys: 'kidneys', gut: 'gut', skin: 'sweat glands' }[k] })) },
        { key: 'act', type: 'select', label: 'Doing', restructure: R_, options: Object.keys(ACT).map(k => ({ value: k, label: ACT[k].name })) },
        { key: 'pure', type: 'toggle', label: 'Breathed pure oxygen first', restructure: R_ },
        { key: 'drink', type: 'toggle', label: 'Drinking water', restructure: R_ },
        { key: 'meals', type: 'toggle', label: 'Eating three meals a day', restructure: R_ },
        { key: 'airT', label: 'Air temperature', min: 10, max: 40, step: 1, unit: '°C', restructure: R_ },
        { key: 'mass', label: 'Body mass', min: 30, max: 120, step: 1, unit: 'kg', restructure: R_ },
        { key: 'fatPct', label: 'Body fat', min: 5, max: 40, step: 1, unit: '%', restructure: R_ }] }
    ],

    setup, step, drawStage, onPointer, onDrag,
    plots: [
      { title: S => ({ hierarchy: 'How big is one of each level?', special: S.p.cell === 'rbc' ? 'Oxygen loaded while it crosses the lung' : S.p.cell === 'neuron' ? 'The signal’s journey' : 'Surface of 1 cm of root', tissues: S.p.tissue === 'muscle' ? 'Force, shock by shock' : S.p.tissue === 'skin' ? 'The water meter settling' : 'Pull on each mm², and the stretch', organs: 'The meal leaving the stomach', systems: 'What runs out first' })[S.p.setup], draw: plot1 },
      { title: S => ({ hierarchy: 'Six animals: how many cells, and how wide', special: S.p.cell === 'rbc' ? 'Why spare membrane matters' : S.p.cell === 'neuron' ? 'One cell against a chain, at every length' : 'More surface, more water', tissues: S.p.tissue === 'muscle' ? 'Faster shocks, a stronger pull' : S.p.tissue === 'skin' ? 'Water lost, strip by strip' : 'Thicker tendon, stronger tendon', organs: 'What the gel does for the lining', systems: 'What fails first, organ by organ' })[S.p.setup], draw: plot2 }
    ],
    readouts,
    equation,
    eqNote: EQ_NOTE,
predict: typeof window !== 'undefined' && window.A3_6B ? window.A3_6B.ask.predict(SETUPS.map(o => o.value), { Q, why: S => S._done ? headerOf(S)[1] : '', now: S => { const p = S.p, A = Q(S); return p.setup === 'hierarchy' ? 'Drag the gold ring down the ladder.' : p.setup === 'tissues' && p.tissue === 'skin' ? p.strips < A.n ? 'Pull the tape on the stage: ' + p.strips + ' of ' + A.n + ' strips.' : 'Let the meter settle.' : p.setup === 'tissues' && p.tissue === 'tendon' ? 'Pull the gold ring up until it snaps.' : ''; } }) : null,
    plain: S => S._lastS !== S.p.setup ? '' : ({ hierarchy: 'molecules build organelles, organelles build cells, then tissues, organs, systems and a whole living thing', special: 'a cell’s shape fits its job: a disc folds through, a long nerve has no gaps to cross, hairs add surface', tissues: 'many cells of one kind working together do what one cell cannot', organs: 'an organ needs all its tissues: slime protects, glands make acid, muscle grinds, blood supplies', systems: 'the first organ to matter is the one the body has the least store of: oxygen, then heat, then water, then food' })[S.p.setup],

    problems: [
      { source: 'CAST pattern · scale and proportion', params: preset({ setup: 'hierarchy', path: 'human', animal: 'mouse' }),
        q: 'An adult human of 70 kg is made of about 3.72 × 10¹³ cells. A mouse’s cells are about the same size as ours. About how many cells make a 25 g mouse?',
        predict: { label: 'Cells in a mouse', unit: 'billion', tol: 0.03 },
        measure: S => cellsIn(ANIMALS[S.p.animal].kg) / 1e9,
        working: 'Same-sized cells, so the count goes with mass: 3.72 × 10¹³ × 0.025 ÷ 70 ≈ <b>13.3</b> billion. An elephant (5 t) has about 200 000 times as many — not bigger ones.' },
      { source: 'CAST pattern · structure and function', params: preset({ setup: 'special', cell: 'rbc', sph: 0 }),
        q: 'A red blood cell is 7.8 µm wide. Folded up, it can squeeze through a tube only 3.0 µm wide. How many times wider than that tube is the cell?',
        predict: { label: 'Cell width ÷ tube width', unit: 'times', tol: 0.04 },
        measure: S => rbcShape(S.p.sph).D / rbcShape(S.p.sph).tube,
        working: '7.8 ÷ 3.0 = <b>2.6</b> times. It fits because a flat disc has skin to spare and can fold. A round ball of the same size could not.' },
      { source: 'CAST pattern · developing a model', params: preset({ setup: 'special', cell: 'neuron', llen: 0, diam: 10, myelin: true, clen: 100 }),
        q: 'A myelinated axon 10 µm across carries a signal at 60 m/s. How long does it take to cover 1 m from the spinal cord to the toe?',
        predict: { label: 'Time', unit: 'ms', tol: 0.02 },
        measure: S => oneCell(Math.pow(10, S.p.llen), S.p.diam, S.p.myelin) * 1000,
        working: 't = L ÷ v = 1 m ÷ 60 m/s ≈ <b>16.7 ms</b>. A chain of 100 µm cells would need 10 000 gaps × 0.5 ms = 5 s.' },
      { source: 'CAST pattern · analysing data', params: preset({ setup: 'tissues', tissue: 'muscle', lcsa: Math.log10(5), volt: 10, freq: 50 }),
        q: 'Muscle can pull with about 22.5 N for every cm² of its cross-section. A biceps is about 5 cm² across. With every fibre pulling at once, how hard can it pull?',
        predict: { label: 'Force', unit: 'N', tol: 0.03 },
        measure: S => fMax(S.p),
        working: 'F = 22.5 × 5 ≈ <b>112 N</b> (all fibres: 10 V recruits 99.9 %). A thigh muscle of 70 cm² makes over 1.5 kN — the force is the fibres side by side.' },
      { source: 'CAST pattern · cause and effect', params: preset({ setup: 'tissues', tissue: 'tendon', csaT: 65, load: 1000 }),
        q: 'Each square millimetre of tendon can hold about 100 N before it snaps. An Achilles tendon is 65 mm² thick. What load snaps it?',
        predict: { label: 'Breaking load', unit: 'N', tol: 0.02 },
        measure: S => utsOf(S.p.digest) * S.p.csaT,
        working: 'F = 100 N/mm² × 65 mm² = <b>6500 N</b> — about 9.5 times the weight of a 70 kg person.' },
      { source: 'CAST pattern · systems and system models', params: preset({ setup: 'systems', organ: 'lungs', act: 'rest' }),
        q: 'At rest you hold about 1.3 L of oxygen in your lungs and blood, and use 250 mL a minute. You black out when about 590 mL is left. How long after your last breath?',
        predict: { label: 'Time to blackout', unit: 'min', tol: 0.08 },
        measure: S => S.bodyR.fails.sat / 60,
        working: '(1316 − 590) ÷ 250 ≈ <b>2.9 min</b>. Breathe pure oxygen first and the lungs hold 2.1 L of it: about 10 minutes.' },
      { source: 'CAST pattern · using mathematics', params: preset({ setup: 'organs', knock: 'none', waves: 3 }),
        q: 'The stomach’s muscle squeezes in waves, about 3 every minute. A meal stays in it for about 4 hours. How many waves mix the meal?',
        predict: { label: 'Waves in 4 hours', unit: 'waves', tol: 0.02 },
        measure: S => effective(S.p).waves * 60 * 4,
        working: '3 waves a minute × 60 minutes × 4 hours = <b>720</b> waves. Muscle does the squeezing, nerves set the beat, blood feeds both: one organ, several tissues.' }
    ],

    walkthrough: [
      { title: 'Count the levels', ask: 'Zoom from the whole body into the heart. Which level is the first you need a microscope for?', reveal: '<b>The tissue.</b> Organs and organ systems are visible to the eye; cardiac muscle tissue is cells 0.1 mm long. Each level is made of many of the one below — 4 billion cells in one heart.', params: preset({ path: 'human', zoom: Math.log10(7e-4) }) },
      { title: 'Bigger animal, bigger cells?', ask: 'An elephant weighs 200 000 times as much as a mouse. Are its cells 200 000 times bigger?', reveal: '<b>No — about the same size.</b> Its red cells are 9 µm against the mouse’s 6.6; a goat’s are smaller than a cat’s. It has 200 000 times as many cells.', params: preset({ path: 'human', animal: 'elephant', zoom: Math.log10(1.4e-4) }) },
      { title: 'Why a disc?', ask: 'Turn the red cell into a sphere of the same volume. What goes wrong?', reveal: '<b>Two things.</b> It now needs a 5.6 µm tube and jams in a 4 µm capillary — and its middle is so far from its surface that in 0.25 s (running) it loads only 79 % of its oxygen. Same genes; the disc is the job.', params: preset({ setup: 'special', cell: 'rbc', sph: 1, dcap: 4, transit: 0.25 }) },
      { title: 'One pull, or many', ask: 'Shock the muscle once a second, then 50 times a second. Does it pull harder?', reveal: '<b>Yes, about four times harder.</b> With 50 shocks a second, each new pull starts before the last one has ended, so the pulls add up into one long, steady pull.', params: preset({ setup: 'tissues', tissue: 'muscle', freq: 50, ftype: 'slow' }) },
      { title: 'Why doesn’t the stomach digest itself?', ask: 'The stomach holds strong acid. Why is its own lining safe?', reveal: '<b>A layer of slime protects it.</b> The slime holds an antacid that cancels the acid before it gets to the living cells. Aspirin makes the slime thinner, and then the acid gets through.', params: preset({ setup: 'organs', knock: 'mucus', pHl: 1.6 }) },
      { title: 'What fails first?', ask: 'Knock out the heart, then the lungs, then the kidneys. Which fails fastest, and why?', reveal: '<b>The heart, in about 10 seconds.</b> The brain holds only a few seconds of oxygen and every store needs blood to move it. The lungs’ loss takes ~3 minutes (the body’s oxygen store), the kidneys’ a week (potassium builds up). Organs work as one system.', params: preset({ setup: 'systems', organ: 'heart' }) }
    ],

    quiz: [
      { q: 'Which list runs from smallest to largest?', options: ['tissue, cell, organ, organism, organ system', 'organ, tissue, cell, organism, organ system', 'cell, tissue, organ, organ system, organism', 'cell, organ, tissue, organ system, organism'], answer: 2, why: 'Each level is made of many of the level below it. Zoom out from a heart cell and you meet cardiac muscle tissue, then the heart, the circulatory system, the person.' },
      { q: 'An elephant has far more cells than a mouse because', options: ['it has many more cells of about the same size', 'each of its cells is much bigger', 'its cells divide faster', 'its cells have more DNA'], answer: 0, why: 'Cell size is set by what a cell must do (diffusion, signalling), not by the size of the animal. Look at the red cells in the table: 6.6 µm against 9.2 µm.' },
      { q: 'A nerve cell and a red blood cell from the same person', options: ['have completely different genes', 'have the same genes switched on', 'only differ in shape', 'have the same genes, but different genes switched on'], answer: 3, why: 'Every body cell carries the same genome. A red cell switches on haemoglobin; a nerve cell switches on sodium channels.' },
      { q: 'A muscle pulls harder when stimulated 50 times a second than once because', options: ['each fibre grows bigger', 'twitches add up before they relax', 'the muscle gets longer', 'the nerve sends stronger shocks'], answer: 1, why: 'Summation: a new twitch starts while the last is still pulling, up to a fused tetanus about four times a single twitch.' },
      { q: 'If the heart stops, a person loses consciousness in about', options: ['3 minutes', '1 hour', '10 seconds', '1 day'], answer: 2, why: 'The brain stores only seconds of oxygen. Without the heart no organ’s store can be delivered.' }
    ],

    notes: '<p><b>The hierarchy.</b> Cells make tissues (groups of similar cells doing one job), tissues make organs, organs work together as organ systems, and the systems together make an organism. A 70 kg adult is about 3.72 × 10¹³ cells (71 % red blood cells). Bigger animals have more cells, not bigger ones.</p>' +
      '<p><b>Specialised cells.</b> Every cell in a body has the same genes; different cells switch different genes on, and take the shape their job needs: a red cell is a thin disc (fast to fill with oxygen, foldable through capillaries), a nerve cell is long (one fast membrane instead of many slow gaps), a root hair cell is drawn out sideways (more surface for water).</p>' +
      '<p><b>Tissues and organs.</b> The four animal tissues — epithelium, connective, muscle and nervous — each work as a sheet or a bundle of cells. An organ like the stomach is several tissues layered together, each with a job: glands make acid and enzymes, mucus and bicarbonate protect, blood supplies, muscle churns.</p>' +
      '<p><b>Systems and the whole.</b> Each organ system keeps something topped up — oxygen, glucose, water — or clears something away. Knock one out and the store it keeps runs down: seconds without the heart, minutes without breathing, days without the kidneys.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Bigger animals have bigger cells” and “every body cell is the same apart from its shape.” Cells are about the same size in a mouse and an elephant; and cells differ in which genes are switched on, which is what makes their shapes and jobs different.</div>'
  });

  L.models = L.models || {};
  L.models['g6b-levels'] = { PATHS, zoomAt, CENSUS, CELLS_70, ANIMALS, cellsIn, rbcShape, minTube, loaded, t95, slabFrac, speedOf, oneCell, nCells, chainTime, rootArea, uptake, recruit, forceAt, peakForce, fMax, SPEC_T, FIB, tewl, layersLeft, csat, strainOf, utsOf, TEND, barrier, pepsin, effective, mealRun, bodyRun, firstFail, satFromStore, hill, BASE: () => preset({}) };
})(window.InsightLab);
