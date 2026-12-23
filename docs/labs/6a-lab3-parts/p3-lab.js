
  /* ============================================================
     THE LAB
     ============================================================ */
  const CAMS = { geo: 0.40, hydro: 0.40, atmo: 0.40, bio: 0.40, links: 0.36 };
  const window0 = () => (typeof window !== 'undefined' ? window : {});
  function setup(S) {
    const p = S.p;
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.57, phi: 0.16, dist: 4, target: [0, 0, 0.5], fov: CAMS[p.setup] }); S.cam.minDist = 0.6; S.cam.maxDist = 14; S.camFor = p.setup; }
    S.res = null; S.cam2 = null; S.dg = null; S._lid = null; S.op = 0; S.tr = null; S.after = 0; S.popAt = {}; if ((p.setup === 'geo' || p.setup === 'hydro') && window0().EARTH && !window.EARTH.ready()) window.EARTH.load();
    modelSetup(S);
    if (p.setup === 'links') { const l = S.ln; l.to = p.fossil === 'stop' ? 2100 : 2023; if (l.to > 2023) { l.mine = slabJob(p, 2100); l.real = slabJob(Object.assign({}, p, { shut: SHUT_NEVER, ocean: true, clearing: true, plants: true }), 2100); } while (!l.mine.done) l.mine.advance(60); while (!l.real.done) l.real.advance(60); l.ready = true; linksNow(S); }
  }
  /* the cubes follow the counts of the moment */
  function linksNow(S) { const l = S.ln; if (!l.cu) { l.cu = { mine: cubesStart(l.mine), real: cubesStart(l.real) }; l.rnd = { mine: lcg(11), real: lcg(29) }; } l.now = { mine: slabAt(l.mine, l.y), real: slabAt(l.real, l.y) }; ['mine', 'real'].forEach(k => cubesMove(l.cu[k], l.now[k].cubes, S.ta, l.rnd[k])); }
  const lcg = a => () => { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; };
  function step(S, dt) {
    if (S.p.setup === 'links') { const l = S.ln; S.ta += dt; l.y = Math.min(l.to, l.y + dt * LINK_RATE); linksNow(S); S.done = l.y >= l.to; return; }
    modelStep(S, dt);
    if (S.p.setup === 'hydro' && S.done) S.after = (S.after || 0) + dt;
    if (S.p.setup === 'geo') { if (S.done) { S.op = Math.min(1, (S.op || 0) + dt / 1.4); if (S.op >= 1) { const E1 = quakeEnd(S.p, S.p.station); S.tr = Math.min(E1, (S.tr || 0) + dt * E1 / 12); } } }
  }
  function onDrag(S, e) {
    const p = S.p, tiny = !!S._tiny, up = e.phase === 'end', G = window.GL3, along = (a, b) => { const q = G.at(S, a), r = G.at(S, b), dx = r.x - q.x, dy = r.y - q.y; return ((e.x - q.x) * dx + (e.y - q.y) * dy) / (dx * dx + dy * dy || 1); };
    if (e.id === 'fill') { if (up || e.phase === 'start' || !S._fillC || !S._fill) return; const u = (S._fill.x - S._fillC.x) / (p.fill / 2), v = clamp(Math.round((e.x - S._fillC.x) / u * 2 / 0.05) * 0.05, 1.0, 2.2), k = Math.round(v * 100) / 100; if (k !== p.fill) { p.fill = k; setup(S); } return; }
    if (e.id === 'station') { if (up || e.phase === 'start') return; const C = GLAY(tiny).c; let b = p.station, bd = 1e9; for (let a = STATION_MIN; a <= 180; a++) { const q = G.at(S, onGlobe(C, RAIL + 0.03, a)), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; b = a; } } if (b !== p.station) { p.station = b; setup(S); } return; }
    if (e.id === 'shut') { if (up || e.phase === 'start') return; const v = Math.round(clamp(1850 + 173 * along([YX(1850, tiny), -1.02, 0.045], [YX(2023, tiny), -1.02, 0.045]), 1850, 2023)); if (v !== p.shut) { p.shut = v; setup(S); } }
  }
  const PREDICT = {
    geo: { about: S => coreKey(S.p) + '|' + S.p.station, ask: 'x', options: [{ v: 'both', label: 'Both waves' }, { v: 'P', label: 'Only the push wave (P)' }, { v: 'S', label: 'Only the side-to-side wave (S)' }, { v: 'none', label: 'Neither: the pen stays still' }], answer: S => geoVerdict(S.p).ans, done: S => !!S.done, why: '' },
    hydro: { about: S => S.p.liftA + S.p.liftB, ask: 'x', options: [{ v: 'A', label: 'A' }, { v: 'B', label: 'P' }, { v: 'same', label: 'S' }], answer: S => hydroVerdict(S.p).ans, done: S => !!S.done, why: '' },
    atmo: { about: S => S.p.fill + S.p.site, ask: 'x', options: [{ v: 'mine', label: 'Mine' }, { v: 'partner', label: 'P' }, { v: 'same', label: 'S' }, { v: 'ground', label: 'G' }], answer: S => atmoVerdict(S.p).ans, done: S => !!S.done, why: '' },
    bio: { about: S => S.p.wet + S.p.place + S.p.warm, ask: 'x', options: [{ v: 'more', label: 'More' }, { v: 'less', label: 'P' }, { v: 'same', label: 'S' }], answer: S => bioVerdict(S.p).ans, done: S => !!S.done, why: '' },
    links: { about: S => S.p.shut + '|' + S.p.fossil, ask: S => 'From 1850 to 2023 people moved 71 cubes of carbon out of the ground and out of the forests, into the air. ' + (S.p.shut >= SHUT_NEVER ? 'On your Earth the sea stays open.' : 'On your Earth the sea stops taking any in from ' + S.p.shut + '.') + ' In 2023, how many of the 71 are still in your air?', options: [{ v: 'all', label: 'All 71' }, { v: 'more', label: 'More than half' }, { v: 'fewer', label: 'Fewer than half' }, { v: 'none', label: 'None' }], answer: S => linksVerdict(S.p).ans, done: S => S.ln.y >= 2023, now: 'Watch the cubes. Count them at the end.',
      why: S => { const v = linksVerdict(S.p); return v.key === 'never' ? 'Both Earths are the same: ' + v.n + ' in the air, ' + v.sea + ' in the sea, ' + v.land + ' in soil and plants. This is the real Earth.' : v.key === 'late' ? 'You shut the sea so late that little changed: ' + v.n + ' cubes against ' + v.realAir + ' on the real Earth.' : v.ans === 'more' ? v.n + ' of 71 stayed in your air. On the real Earth it is ' + v.realAir + ', because the sea took ' + v.realSea + '.' : v.n + ' of 71 stayed in the air. ' + v.sea + ' went into the sea and ' + v.land + ' into soil and plants.'; } }
  };
  function drawStage(S, g) { ({ geo: drawGeo, hydro: drawHydro, atmo: drawAtmo, bio: drawBio, links: drawLinks })[S.p.setup](S, g); }
  L.register({ id: 'g6a-four-spheres', grade: 6, unit: '6A', topics: ['A4'], subject: 'earth', name: 'Earth’s Four Spheres — Rock, Water, Air and Life', chapter: 'Systems and Subsystems', exams: ['CAST'], weight: 'Earth systems', is3D: true, autoplay: true, bloom: false, stageHint: 'x', lede: 'x', params: preset({ setup: 'links' }), presets: [], controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, options: [{ value: 'geo', label: 'Listen through the planet', teaches: ['A4.1'] }, { value: 'hydro', label: 'Lift the water off the Earth', teaches: ['A4.2'] }, { value: 'atmo', label: 'Race a weather balloon', teaches: ['A4.3'] }, { value: 'bio', label: 'A dome in the wild', teaches: ['A4.4'] }, { value: 'links', label: '71 black cubes', teaches: ['A4.5'] }] }] }, { group: 'x', items: [{ key: 'station', label: 'Seismometer', min: 12, max: 180, step: 1, restructure: true }, { key: 'shut', label: 'The sea shuts in', min: 1850, max: 2023, step: 1, restructure: true }] }], setup, step, drawStage, onDrag, plots: [], readouts: () => [], predict: PREDICT, plain: () => '', equation: () => '', problems: [], walkthrough: [], quiz: [], notes: '' });
  L.models = L.models || {}; L.models['g6a-four-spheres'] = MODEL;
})(window.InsightLab);
