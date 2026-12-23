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
    S.ta = 0; S.z = p.drop; S.split = 0;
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

  function drawStage(S, g) { ({ formation: drawFormation })[S.p.setup](S, g); }
  const DEF = { setup: 'formation', part: 'bone', temp: 8, ox: 0.2, rate: 0.18, scav: 'none', years: 5, drop: 2, deep: 20 };
  const preset = o => Object.assign({}, DEF, o), is = v => S => S.p.setup === v;
  L.register({
    id: 'g8f-fossils', grade: 8, unit: '8F', topics: ['F2'], subject: 'biology', name: 'The Fossil Record',
    chapter: 'Evolution and Sustaining Biodiversity', exams: ['NGSS MS-LS4-1', 'CAST'], weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    lede: 'Bury a fish for a hundred thousand years, then split the rock with a hammer.',
    params: preset({}), presets: [{ name: 'Cold water, no oxygen', params: preset({}) }, { name: 'Warm water', params: preset({ temp: 22 }) }],
    controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: [{ value: 'formation', label: 'How a fossil forms', teaches: ['F2.1'] }] }] },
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
