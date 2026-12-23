/* ============================================================
   GRADE 8 · UNIT F · LAB 2 — The Fossil Record (F2.1–F2.5)

   One story: one dead fish → one cliff → three fins → the whole of deep time → a museum's drawers.
     formation  drop a fish into a cut-open lake, run a hundred thousand years, split the rock
   Drawing: window.A3_8F (a3-g8f.js) on GL3. Design sheet: docs/labs/8f-sheets.md §8F-2.
   ============================================================ */
(function () {
  'use strict';
  const L = window.InsightLab, Camera = L.Camera, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const kit = () => window.KITMS;
  const hsh = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  /* ============================================================
     MODEL — what has to happen to a dead animal before a hammer can find it.
     Numbers and their sources are listed in docs/labs/8f.md; what is an estimate says so.
     ============================================================ */
  const VARVE = 0.18;                            // mm of mud a year at Fossil Lake, Wyoming (a pale and a dark layer each year)
  const FLOAT_T = 16;                            // °C: warmer than this, decay gas floats a fish before it can be buried
  const PARTS = {
    bone: { name: 'bones and scales', hard: 1, decay: 1, say: 'a fish: bones and scales' },
    shell: { name: 'a shell', hard: 1.9, decay: .35, say: 'a shell' },
    jelly: { name: 'a jellyfish', hard: 0, decay: 3.2, say: 'a jellyfish: no hard parts at all' }
  };
  /* how long a carcass holds together on the bottom, in years: cold airless water is a slow place */
  function fallApart(p) {
    const T = p.temp, ox = p.ox, sc = p.scav === 'many' ? 3.4 : p.scav === 'few' ? 1.5 : 1;
    const q10 = Math.pow(2.6, (T - 10) / 10);                       // decay roughly doubles and a half with every 10 °C
    const oxy = .03 + Math.pow(ox / 8, .7) * 1.6;                   // with no oxygen at the bottom almost nothing lives there to take it apart
    const base = 20 / PARTS[p.part].decay;                          // years for a fish in cold water, undisturbed
    return base / (q10 * oxy * (ox < .5 ? 1 : sc));
  }
  const floats = p => p.part !== 'shell' && p.temp > FLOAT_T;       // a shell never floats; a soft body does
  const buryYears = p => (p.rate > 0 ? 0.012 / (p.rate / 1000) : 1e9);   // years to put 12 mm of mud over a body
  /* the four gates, in order, each true when it is passed */
  function gates(p) {
    const g1 = PARTS[p.part].hard > 0 || hsh(1, 1, 1) < 0;          // hard parts (a jelly body leaves only the rarest print)
    const g2 = !floats(p);                                          // it stays on the bottom
    const g3 = g2 && buryYears(p) < fallApart(p);                   // covered before it comes apart
    const g4 = g3 && p.rate <= 1.2;                                 // fine mud splits along a layer; fast sandy mud does not
    return { hard: g1, down: g2, covered: g3, split: g4, all: g1 && g2 && g3 && g4 };
  }
  /* of 1,000 fish like this one, how many reach a hammer. An ESTIMATE: the gates are real, the number is a teaching figure */
  function per1000(p) {
    const G = gates(p); if (!G.all) return 0;
    const slow = clamp(fallApart(p) / Math.max(.02, buryYears(p)), 0, 40);
    return Math.max(1, Math.round(clamp(slow * (PARTS[p.part].hard) * 1.1, 0, 60)));
  }
  const mudOver = (p, years) => p.rate * years / 1000;              // metres of mud over the body after so many years
  const yearsOf = p => Math.pow(10, p.years);
  L.models = L.models || {};
  L.models['g8f-fossils'] = { VARVE, FLOAT_T, PARTS, fallApart, floats, buryYears, gates, per1000, mudOver };

  /* ============================================================
     STATE
     ============================================================ */
  const RUN = [0, 4, 10, 22, 30];                                   // the seconds at which the story turns: sink · float or stay · mud · the slab
  function setup(S) {
    const p = S.p; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.57, phi: .12, dist: 40, target: [0, 0, 6], fov: .72 }); S.camFor = p.setup; S.cam.minDist = 6; S.cam.maxDist = 120; }
    S.ta = 0; S.z = p.drop; S.split = 0; S.dug = {};
  }
  function step(S, dt) {
    const p = S.p; S.ta += dt; const G = gates(p);
    if (S.ta < RUN[1]) S.z = Math.max(0, p.drop - (p.drop) * sm(0, RUN[1], S.ta));            // it settles to the bottom
    else if (G.down === false && S.ta < RUN[2]) S.z = lerp(0, p.deep, sm(RUN[1], RUN[2], S.ta));   // gas floats it to the surface
    if (S.ta > RUN[3]) S.split = Math.min(1, S.split + dt * .8);
  }

  /* ============================================================
     1 · FORMATION — the floor of the lake, cut open, at the fish's own size (metres)
     The water column is drawn broken: 20 m of water above, shown as 0.9 m, and the stage says so.
     ============================================================ */
  const LK = { w: .60, d: .30, mud: .095, water: .22, bench: 0, by: -.34 };
  function drawFormation(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, Gt = gates(p);
    const sc = G.scene(S, 'lake' + p.part + nar, K => {
      const T = K.T; K.fluid('#2C5F74', '#0C1A22');
      const rockM = { color: '#8A7F6C', roughness: .96, map: K.tex.stone(), bumpMap: K.tex.stone(), bumpScale: 2 };
      K.box([LK.w, LK.d, .11], 'matt', { at: [0, LK.d * .2, -.055 - .002], m: rockM, bevel: .004 });                       // the rock the lake sits in
      const mud = K.box([LK.w, LK.d, 1], 'matt', { at: [0, LK.d * .2, 0], bevel: 0, m: { color: '#6B6250', roughness: 1, map: K.tex.soil(), bumpMap: K.tex.soil(), bumpScale: 1.4 } });
      const lam = K.screen(LK.w, 1, { at: [0, -LK.d * .3 - .004, 0], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false, receive: false });   // the cut face: pale and dark layers
      // the water, and the lake's surface far above, drawn broken
      K.plane(LK.w, LK.d, 'liquid', { at: [0, LK.d * .2, LK.water], order: 5, m: { color: '#A8DCEA', opacity: .30, side: T.DoubleSide } });
      const brk = K.screen(LK.w, .055, { at: [0, -LK.d * .3 - .006, LK.water * .78], rot: [Math.PI / 2, 0, 0], px: 1200, lit: false, clear: true });
      brk.paint('b', (x, W, H) => { x.strokeStyle = '#DCE8F4'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60 * W, v = H * (.42 + .16 * (i % 2)); i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); x.fillStyle = '#DCE8F4'; x.font = '700 ' + H * .36 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.fillText('20 m of water · drawn broken', W / 2, H * .88); });
      const fish = A.knightia(K, { len: .10 }), gull = K.group(); const bits = K.swarm(14, new T.SphereGeometry(.004, 8, 6), 'matt', { m: { color: '#C9B48A' } });
      // the bench with the slab, at the same size as the fish
      const bz = -.015; K.box([.42, .26, .022], 'wood', { at: [LK.bench, LK.by, bz - .012], m: { color: '#7A5E3C' }, bevel: .004 });
      const slab = [0, 1].map(k => { const h = K.group(); K.box([.30, .19, .028], 'matt', { in: h, at: [LK.bench, LK.by, bz + .014], m: { color: '#9C907A', roughness: .95, map: K.tex.stone(), bumpMap: K.tex.stone(), bumpScale: 2.4 }, bevel: .003 }); return h; });
      const inRock = A.knightia(K, { in: slab[1], len: .10, at: [LK.bench, LK.by, bz + .030], flat: 1, m: { color: '#4E4330', roughness: .9 }, boneColour: '#2A2218' });
      const ham = A.hammer(K, { at: [LK.bench + .26, LK.by - .06, bz + .02], rot: [1.25, 0, .9], len: .22 });
      const clock = K.meter('YEARS SINCE IT DIED', { at: [.42, -.22, .002], w: .19, h: .10, tilt: .35 }), dep = K.meter('MUD OVER THE FISH', { at: [.42, .06, .002], w: .19, h: .10, tilt: .35 });
      return s => {
        const p = s.p, G2 = gates(p), yr = Math.pow(10, p.years) * clamp(sm(RUN[2], RUN[3], s.ta), 0, 1), m2 = Math.min(LK.mud, mudOver(p, yr));
        const h = Math.max(.004, m2); mud.scale.z = h; mud.position.z = -h / 2; lam.scale.y = h; lam.position.z = -h / 2;
        lam.paint(Math.round(h * 400), (x, W, H) => { const pairs = Math.max(1, Math.round(h * 1000 / VARVE)), n = Math.min(90, pairs); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#5F5848' : '#A8997C'; x.fillRect(0, i / n * H, W, H / n + .8); } });
        const sunk = sm(0, RUN[1], s.ta), up = G2.down ? 0 : sm(RUN[1], RUN[2], s.ta);
        fish.visible = s.ta < RUN[3] - .2; fish.position.set(-.03, 0, lerp(p.drop / 20 * LK.water, 0, sunk) + .010 + (G2.down ? m2 * .0 : up * (LK.water - .05)));
        fish.rotation.x = up > .5 ? Math.PI : 0; fish.rotation.z = -.1 + up * .3;
        let nb = 0; if (up > .8) { for (let i = 0; i < 14; i++) { const t2 = (s.ta - RUN[2]) * .5 + i / 14; bits.at(nb, -.03 + (hsh(i, 1, 2) - .5) * .22 * t2, (hsh(i, 2, 2) - .5) * .12, LK.water - .012 - t2 * .01 * hsh(i, 3, 2), 1); nb++; } } bits.done(nb);
        const sh = s.ta > RUN[3] - .5; slab.forEach(q => { q.visible = sh; }); ham.visible = sh; inRock.visible = G2.all;
        slab[0].position.z = s.split * .12; slab[0].position.y = -s.split * .09; ham.rotation.y = sh && s.split < .4 ? Math.sin(s.ta * 11) * .45 : 0;
        clock.show(yr >= 1000 ? (yr / 1000).toFixed(yr < 1e4 ? 1 : 0) + 'k' : yr.toFixed(0), '', '#FFD9A0', 'of ' + Math.pow(10, p.years).toLocaleString('en'));
        dep.show((m2 * 100).toFixed(1), 'cm', '#9FD8E8', Math.round(m2 * 1000 / VARVE).toLocaleString('en') + ' pairs of layers');
      };
    }, { radius: .6, focus: [.02, -.14, .04], light: [-.4, -.8, 1], frame: [[-.36, -.52, -.10], [.56, .20, .24]], view: { theta: -1.55, phi: .52 } });
    G.draw(g, S, sc, { bg: '#16242E' });
    const L2 = [];
    if (S.ta < RUN[3] - .5) L2.push({ at: [-.03, 0, .016], text: p.part === 'jelly' ? 'a jellyfish, 10 cm' : p.part === 'shell' ? 'a shell, 4 cm' : 'Knightia, 10 cm', sub: nar ? null : 'a real fish of Fossil Lake, Wyoming', side: 't' });
    if (!nar) L2.push({ at: [.10, -LK.d * .3, -.03], text: 'the mud, layer by layer', sub: '0.18 mm a year: one pale and one dark each year', side: 'b' });
    if (S.ta > RUN[3] - .4) L2.push({ at: [LK.bench, LK.by, .04], text: Gt.all ? 'the slab, split open' : 'the slab: nothing in it', side: 't' });
    G.labels(g, S, L2); G.handle(g, S, [-.03, 0, S.ta < 1 ? p.drop / 20 * LK.water + .02 : .035], 'drop');
    K0.header(g, S.ta < RUN[1] ? 'A dead ' + (p.part === 'jelly' ? 'jellyfish' : p.part === 'shell' ? 'shell' : 'fish') + ' settles to the floor of the lake' : !Gt.down ? 'Gas from decay has floated it back to the surface, where the waves and the birds take it to pieces' : S.ta < RUN[3] ? 'On the airless bottom it lies still while the mud stacks a hair a year' : Gt.all ? 'The hammer opens the slab along a layer: the fish is in the rock, bone for bone' : Gt.covered ? 'The rock is too coarse to split along a layer: the slab breaks across the fish' : 'The hammer opens the slab: nothing but mud',
      '1 second = about ' + Math.round(Math.pow(10, p.years) / (RUN[3] - RUN[2])).toLocaleString('en') + ' years · the water is drawn broken; nothing else is exaggerated');
  }

  /* ============================================================
     2 · ORDER — a cliff of 18 real rock units, dug layer by layer
     INTERIM DATA: ages and thicknesses from the published stacks of the Grand Canyon and the Grand
     Staircase, counts from the teacher's Paleobiology Database pull of 23 December 2026. The unit's
     scientist is re-pulling and freezing them; nothing here ships until that lands.
     ============================================================ */
  const BEDS = [
    { n: 'Tapeats Sandstone', a: [525, 515], t: 70, f: { shell: 6, trilo: 2 } },
    { n: 'Bright Angel Shale', a: [515, 505], t: 110, f: { trilo: 10, shell: 6, other: 2 } },
    { n: 'Muav Limestone', a: [510, 500], t: 140, f: { trilo: 34, shell: 8, other: 3 } },
    { n: 'Redwall Limestone', a: [345, 325], t: 150, f: { shell: 120, crinoid: 90, fish: 8 } },
    { n: 'Supai Group', a: [320, 285], t: 300, f: { shell: 40, amphib: 6, track: 20 } },
    { n: 'Hermit Formation', a: [285, 280], t: 90, f: { plant: 70, track: 14 } },
    { n: 'Coconino Sandstone', a: [280, 275], t: 95, f: { track: 60 } },
    { n: 'Toroweap Formation', a: [275, 270], t: 80, f: { shell: 55, crinoid: 12 } },
    { n: 'Kaibab Limestone', a: [299, 252], t: 110, f: { shell: 420, crinoid: 120, trilo: 31, tooth: 70 } },
    { n: 'Moenkopi Formation', a: [247, 242], t: 150, f: { amphib: 48, reptile: 30, track: 40 } },
    { n: 'Chinle Formation', a: [227, 208], t: 160, f: { reptile: 610, plant: 120, fish: 60 } },
    { n: 'Navajo Sandstone', a: [195, 180], t: 500, f: { reptile: 26, track: 55 } },
    { n: 'Carmel Formation', a: [170, 165], t: 120, f: { shell: 180, crinoid: 20 } },
    { n: 'Morrison Formation', a: [157, 148], t: 120, f: { reptile: 520, mammal: 34, plant: 30 } },
    { n: 'Dakota Formation', a: [100, 94], t: 60, f: { shell: 90, plant: 40, reptile: 25 } },
    { n: 'Tropic Shale', a: [94, 90], t: 180, f: { shell: 240, reptile: 18, tooth: 40 } },
    { n: 'Kaiparowits Formation', a: [77, 75], t: 850, f: { reptile: 171, mammal: 51, plant: 22 } },
    { n: 'Claron Formation', a: [56, 51], t: 220, f: { mammal: 40, shell: 95, plant: 18 } }
  ];
  const KIND = { trilo: { s: 'trilobites', one: 'trilobite', c: '#8A7A5E' }, shell: { s: 'shells', one: 'shell', c: '#CFC4AE' }, crinoid: { s: 'sea lilies', one: 'sea lily', c: '#D2C7B2' },
    tooth: { s: 'teeth', one: 'tooth', c: '#3A3630' }, fish: { s: 'fish', one: 'fish', c: '#B9A47E' }, amphib: { s: 'amphibians', one: 'amphibian', c: '#7E8A6A' },
    reptile: { s: 'reptiles', one: 'reptile', c: '#8E7E66' }, mammal: { s: 'mammals', one: 'mammal', c: '#A08A6E' }, plant: { s: 'plants', one: 'plant', c: '#6E7F52' },
    track: { s: 'footprints', one: 'footprint', c: '#9A8E7A' } };
  const say = (k, n) => n + ' ' + (n === 1 ? KIND[k].one : KIND[k].s);
  const ROCKC = ['#C9A978', '#8E9478', '#BDB29A', '#A8A08C', '#C2A280', '#B05E4A', '#E0C9A2', '#C8BBA0', '#CFC2A4', '#B4664E', '#9E7F6A', '#E6D3AC', '#C9BC9C', '#A9A58E', '#C6B48E', '#8E9A94', '#B6A98C', '#E2D2BA'];
  /* a dig of so many hours: how many of each kind come out. More hours find more kinds, and the small
     ones only come out when the sieve is fine. A short dig can make a kind look absent — which is the lesson. */
  function dig(i, hours, sieve, hunt) {
    const b = BEDS[i], out = {}; let n = 0;
    Object.keys(b.f).forEach(k => { if (hunt !== 'all' && hunt !== k) return;
      const small = k === 'mammal' || k === 'tooth' || k === 'crinoid', rate = b.f[k] / 640 * (small && sieve === 'big' ? .04 : 1);
      const found = Math.round(rate * hours * (1 - Math.exp(-hours / 18)) * 2.2);
      if (found > 0) { out[k] = found; n += found; } });
    return { out, n };
  }
  const firstLast = k => { let lo = null, hi = null; BEDS.forEach(b => { if (b.f[k]) { hi = hi == null ? b.a[0] : Math.max(hi, b.a[0]); lo = lo == null ? b.a[1] : Math.min(lo, b.a[1]); } }); return [hi, lo]; };

  const CL = { w: 1.20, d: .34, H: .72, tray: .075, step: .012 };   // a wide face that steps back as it climbs: the staircase it really is
  function drawOrder(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, i = clamp(Math.round(p.layer), 0, BEDS.length - 1);
    const tT = BEDS.reduce((a2, b) => a2 + Math.pow(b.t, .45), 0), hOf = b => Math.pow(b.t, .45) / tT * CL.H;
    const zOf = k => { let z = 0; for (let j = 0; j < k; j++) z += hOf(BEDS[j]); return z; };
    const sc = G.scene(S, 'cliff' + nar, K => {
      const T = K.T; K.sky({ elevation: 28, azimuth: 140, clouds: .2 });
      K.terrain(6, 5, 60, 50, (u, v) => .02 * Math.sin(u * 9) + .04 * Math.max(0, v - .7), () => '#8C7F66', { at: [0, 1.6, -.004], skirt: -.4 });
      /* the face is eaten back: a hard bed stands out, a soft one is cut in, and every bed is notched where it has weathered */
      BEDS.forEach((b, k) => { const h = hOf(b), z = zOf(k), hard = (k * 7 % 5) / 5, back = k * CL.step, tex = K.tex.stone();
        const n = 3, step = h / n; for (let j = 0; j < n; j++) { const jag = .004 * (1 - hard) + .006 * (hsh(k, j, 9) - .5);
          K.box([CL.w, CL.d, step * 1.03], 'matt', { at: [0, back + jag, z + (j + .5) * step], m: { color: ROCKC[k % ROCKC.length], roughness: .97, map: tex, bumpMap: tex, bumpScale: 2.2 }, bevel: .0012 }); }
        K.box([CL.w + .004, CL.step * 1.2, Math.max(.0025, h * .06)], 'matt', { at: [0, back - CL.d / 2 + CL.step * .6, z + h], m: { color: '#A99C84', roughness: 1 }, bevel: 0 }); });
      // scree below the face, and two distant mesas for a horizon
      const scree = K.swarm(200, new T.DodecahedronGeometry(.009, 0), 'matt', { m: { color: '#9C8E76', roughness: 1 } });
      for (let i2 = 0; i2 < 200; i2++) { const u = hsh(i2, 1, 7), v = hsh(i2, 2, 7), x = (u - .5) * CL.w * 1.04, y = -CL.d / 2 - .01 - v * .12, sc2 = .3 + .8 * hsh(i2, 3, 7); scree.at(i2, x, y, .003 + .016 * (1 - v) * hsh(i2, 4, 7), sc2); } scree.done(200);
      
      // the trays: one ledge for every layer, on the right, oldest at the bottom
      /* the trays stand on a rack beside the cliff, tilted toward the student so the finds show */
      /* the trays stand on a bench in front of the cliff, in the order the rock holds them: oldest at the left */
      const BY = -CL.d / 2 - .30, TW = CL.w * 1.02 / 18;
      K.box([CL.w * 1.06, .16, .018], 'wood', { at: [0, BY, -.009], m: { color: '#6B5235' }, bevel: .003 });
      const trays = BEDS.map((b, k) => { const gq = K.group({ at: [-CL.w * .51 + (k + .5) * TW, BY, .004], rot: [-.14, 0, 0] });
        K.box([TW * .88, .095, .0035], 'wood', { in: gq, at: [0, 0, 0], m: { color: '#C9B48E' }, bevel: .001 });
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a2, b2]) => K.box([a2 ? .0030 : TW * .88, b2 ? .0030 : .095, .008], 'wood', { in: gq, at: [a2 * TW * .44, b2 * .0475, .005], m: { color: '#8A6B46' }, bevel: .0008 }));
        const lb = K.screen(TW * .86, .018, { in: gq, at: [0, -.0565, .0012], px: 384, lit: false, clear: true }); lb.paint('t', (x, W, H) => { x.fillStyle = '#20262E'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .50 + 'px ' + A.SANS; x.fillText(b.a[0] + '–' + b.a[1], W / 2, H * .30); x.font = '600 ' + H * .38 + 'px ' + A.SANS; x.fillText('million years', W / 2, H * .74); });
        return gq; });
      const finds = [], cap = 26;
      Object.keys(KIND).forEach(k => { finds.push({ k, sw: K.swarm(cap, new T.SphereGeometry(.0075, 12, 8), 'matt', { m: { color: KIND[k].c, roughness: .9 } }) }); });
      const ham = A.hammer(K, { at: [-CL.w * .30, -.10, .04], rot: [1.15, 0, .4], len: .20 });
      return s => {
        const p = s.p, i2 = clamp(Math.round(p.layer), 0, BEDS.length - 1), done = sm(1, 9, s.ta), R = dig(i2, p.hours * done, p.sieve, p.hunt);
        ham.position.set(-CL.w * .28 + .012 * Math.sin(s.ta * 7) * (done < 1 ? 1 : 0), i2 * CL.step - CL.d / 2 - .004, zOf(i2) + hOf(BEDS[i2]) + .012);
        const seen2 = {}; finds.forEach(q => { let n = 0; BEDS.forEach((b, k) => { const got = k === i2 ? (R.out[q.k] || 0) : (s.dug[k] && s.dug[k][q.k]) || 0, m = Math.min(8, got);
            for (let j = 0; j < m && n < 26; j++) { const t2 = trays[k], dx = ((j % 3) - 1) * (TW * .26) + (hsh(k, j, 5) - .5) * .004, dy = (Math.floor(j / 3) - 1.1) * .021; n++; q.sw.at(n - 1, t2.position.x + dx, t2.position.y + dy * Math.cos(.14) + .002, t2.position.z + dy * Math.sin(.14) + .005, k === i2 ? [1.5, 1.5, .75] : [1.1, 1.1, .55]); } }); q.sw.done(n); });
        if (done >= 1) s.dug[i2] = R.out;
      };
    }, { radius: 1.1, focus: [0, -.22, CL.H * .34], light: [-.5, -.8, .9], frame: [[-CL.w / 2 - .04, -CL.d / 2 - .40, 0], [CL.w / 2 + .04, 18 * CL.step - CL.d / 2 + .06, CL.H + .05]], view: { theta: -1.50, phi: .30 } });
    G.draw(g, S, sc, { bg: '#20262E' });
    const b = BEDS[i], R = dig(i, p.hours, p.sieve, p.hunt), kinds = Object.keys(R.out);
    const L2 = [{ at: [-CL.w * .40, i * CL.step - CL.d / 2, zOf(i) + hOf(b) * .5], text: b.n, sub: b.a[0] + '–' + b.a[1] + ' million years ago', side: 'l' }];
    if (!nar) L2.push({ at: [-CL.w * .51 + (i + .5) * (CL.w * 1.02 / 18), -CL.d / 2 - .30, .03], text: 'what this layer held', side: 'b', tells: true });
    G.labels(g, S, L2); G.handle(g, S, [-CL.w * .28, i * CL.step - CL.d / 2 - .004, zOf(i) + hOf(b) + .012], 'layer');
    K0.header(g, S.ta < 1.2 ? 'The hammer goes to the ' + b.n + ', ' + b.a[0] + ' to ' + b.a[1] + ' million years old' : kinds.length ? p.hours + ' hours in the ' + b.n + ': ' + kinds.map(k => say(k, R.out[k])).join(', ') : p.hours + ' hours in the ' + b.n + ' and the tray is empty — nothing found is not the same as nothing there',
      '18 rock units in their real order · thicknesses drawn to a scale that keeps thin beds visible · ' + (p.sieve === 'big' ? 'big bones only' : 'everything down to teeth'));
  }

  function drawStage(S, g) { ({ formation: drawFormation, order: drawOrder })[S.p.setup](S, g); }
  const DEF = { setup: 'formation', layer: 8, hours: 10, sieve: 'fine', hunt: 'all', part: 'bone', temp: 8, ox: 0.2, rate: 0.18, scav: 'none', years: 5, drop: 2, deep: 20 };
  const preset = o => Object.assign({}, DEF, o), is = v => S => S.p.setup === v;
  L.register({
    id: 'g8f-fossils', grade: 8, unit: '8F', topics: ['F2'], subject: 'biology', name: 'The Fossil Record',
    chapter: 'Evolution and Sustaining Biodiversity', exams: ['NGSS MS-LS4-1', 'CAST'], weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    lede: 'Bury a fish for a hundred thousand years, then split the rock with a hammer.',
    params: preset({}), presets: [{ name: 'Cold water, no oxygen', params: preset({}) }, { name: 'Warm water', params: preset({ temp: 22 }) }],
    controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: [{ value: 'formation', label: 'How a fossil forms', teaches: ['F2.1'] }, { value: 'order', label: 'Dig a cliff, layer by layer', teaches: ['F2.2'] }] }] },
      { group: 'The dig', when: is('order'), items: [
        { key: 'layer', label: 'Layer', min: 0, max: 17, step: 1, unit: '', restructure: true, fmt: v => BEDS[clamp(Math.round(v), 0, 17)].n },
        { key: 'hours', label: 'Hours of digging', min: 1, max: 50, step: 1, unit: 'h', restructure: true },
        { key: 'sieve', type: 'select', label: 'Sieve', restructure: true, options: [{ value: 'big', label: 'big bones only' }, { value: 'fine', label: 'everything down to teeth' }] },
        { key: 'hunt', type: 'select', label: 'Hunt for', restructure: true, options: [{ value: 'all', label: 'anything' }].concat(Object.keys(KIND).map(k => ({ value: k, label: KIND[k].s }))) }] },
      { group: 'The animal', when: is('formation'), items: [
        { key: 'part', type: 'select', label: 'What died', restructure: true, options: Object.keys(PARTS).map(k => ({ value: k, label: PARTS[k].say })) }] },
      { group: 'The lake', when: is('formation'), items: [
        { key: 'temp', label: 'Water', min: 4, max: 30, step: 1, unit: '°C', restructure: true },
        { key: 'ox', label: 'Oxygen at the bottom', min: 0, max: 8, step: .2, unit: 'mg/L', restructure: true, fmt: v => v.toFixed(1) },
        { key: 'rate', label: 'Mud', min: .01, max: 5, step: .01, unit: 'mm a year', restructure: true, fmt: v => v.toFixed(2) },
        { key: 'scav', type: 'select', label: 'Scavengers', restructure: true, options: [{ value: 'none', label: 'none' }, { value: 'few', label: 'a few' }, { value: 'many', label: 'many' }] },
        { key: 'years', label: 'Run for', min: 3, max: 6, step: .5, unit: '', restructure: true, fmt: v => Math.pow(10, v).toLocaleString('en') + ' years' }] }],
    setup, step, drawStage, plots: [], readouts: S => { const G = gates(S.p); return [
      { label: 'Hard parts', value: G.hard ? 'yes' : 'none' }, { label: 'Stayed on the bottom', value: G.down ? 'yes' : 'no: it floated' },
      { label: 'Covered before it came apart', value: G.covered ? 'yes' : 'no' }, { label: 'Splits along a layer', value: G.split ? 'yes' : 'no' },
      { label: 'Of 1,000 like it, how many reach a hammer', value: per1000(S.p) + ' (an estimate)' }]; }, problems: [], walkthrough: [], quiz: [], notes: ''
  });
})();
