/* ============================================================
   GRADE 6 · UNIT B · CELLS, BODIES AND SENSES
   6B-6  Stimulus, Signal, Response, Memory
   (B6.1 Sensory receptors and stimuli; B6.2 The path of a signal to the brain;
    B6.3 Processing information; B6.4 Voluntary and reflex responses;
    B6.5 Memory and stored information; B6.6 Stimulus to response to memory)

   Six benches, each a classic experiment of the senses and the nervous system:
     receptors — the two-point caliper on fingertip, lip, palm, forearm and back
                 (Weinstein 1968), receptive fields from receptor spacing, and
                 Weber's law for weights in the hand (a JND of ~5 % of the load).
     pathway   — a nerve conduction study: touch, sharp pain and dull pain race to
                 the brain at their real speeds (Aβ, Aδ, C fibres), cooled limbs
                 and damaged myelin slow them — the "first and second pain".
     processing— a choice-reaction board: Hick's law, RT = a + b·log₂(n + 1),
                 compatible mappings and practice.
     reflex    — the knee jerk and the withdrawal reflex against a voluntary kick;
                 the arc goes through the spinal cord, not the brain (cut the cord).
     memory    — a word list: the serial-position curve (primacy, recency, and a
                 delay that wipes recency), the DRM false memory, and Ebbinghaus's
                 forgetting curve with spaced reviews.
     together  — a ball thrown at you: every stage's time against its flight; can
                 you catch it, and what does practice buy?
   Registration and every model load without a page; only drawing uses GL3 and A3.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
  const kit = () => window.KITMS;
  function rng(seed) { let s = (seed >>> 0) || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003) / 1000003; }; }
  const lerp = (a, b, t) => a + (b - a) * t;
  const Phi = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2); const pr = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - pr : pr; };
  const gauss = r => { let u = 0; for (let i = 0; i < 6; i++) u += r(); return (u - 3) / Math.sqrt(0.5); };

  /* ============================================================
     B6.1 · RECEPTORS
     ============================================================ */
  /* two-point thresholds, mm (Weinstein 1968, men, rounded); receptive fields are about threshold ÷ 1.6 apart */
  const SITES = {
    finger: { name: 'index fingertip', T: 2.5, ridges: true, part: 'hand', at: [0.18, 0.0, 0.035] },
    lip: { name: 'upper lip', T: 5.5, ridges: false, part: 'face', at: [0.087, 0.0, 0.205] },
    palm: { name: 'palm', T: 10, ridges: true, part: 'hand', at: [0.07, 0.0, 0.046] },
    forearm: { name: 'forearm', T: 38, ridges: false, part: 'hand', at: [-0.12, 0.0, 0.074] },
    back: { name: 'middle of the back', T: 42, ridges: false, part: 'back', at: [0.0, 0.0, 0.165] }
  };
  const fieldSpacing = s => SITES[s].T / 1.6;                        // mm
  const density = s => Math.pow(10 / fieldSpacing(s), 2);            // fields per cm²
  const dens = s => { const d = density(s); return d < 10 ? d.toFixed(1) : String(Math.round(d)); };
  /* volunteers differ: each one's thresholds are the population's times a factor (volunteer 1 is typical) */
  const VOL = [1, 0.85, 1.2, 0.95, 1.1, 0.8, 1.25, 0.9, 1.05], vol = p => VOL[(Math.round(p.seed) - 1) % 9] || 1;
  const pTwo = (site, sep, f) => { const T = SITES[site].T * (f || 1); return Phi((sep - T) / (0.22 * T)); };
  const WEBER = 0.05;                                                 // just-noticeable difference ÷ load, lifted weights
  const pHeavier = (I, d, f) => Phi(d / (WEBER * (f || 1) * I) * 0.674);   // 2-choice: 75 % correct at Δ = 0.05·I
  function touchTrials(p) {
    const r = rng(300 + p.seed * 97), n = Math.round(p.trials), out = [];
    for (let i = 0; i < n; i++) { const pr = p.tmode === 'weight' ? pHeavier(p.base, p.added, vol(p)) : pTwo(p.site, p.sep, vol(p)); out.push(r() < (p.tmode === 'weight' ? 0.5 + 0.5 * (2 * pr - 1) : pr)); }
    return out;
  }
  /* receptor firing (Fechner's law at the nerve): impulses a second against pressure */
  const firing = (kPa, adapt, t) => Math.max(0, 8 + 22 * Math.log(1 + kPa / 5)) * (adapt ? Math.exp(-t / 0.25) + 0.05 : 1);

  /* ============================================================
     B6.2 · PATHWAY — conduction at real speeds
     ============================================================ */
  const FIBRES = {
    Ab: { name: 'touch (Aβ, myelinated)', v: 50, col: '#8FD4FA', my: true },
    Ad: { name: 'sharp pain (Aδ, thin myelin)', v: 15, col: '#FFD66B', my: true },
    C: { name: 'dull pain (C, unmyelinated)', v: 1, col: '#FF8A80', my: false }
  };
  const ROUTE = { toe: { name: 'big toe', limb: 1.0, cord: 0.45 }, finger: { name: 'fingertip', limb: 0.85, cord: 0.25 }, back: { name: 'the back', limb: 0.15, cord: 0.35 } };
  const SYN = 0.0007;                                                // s per synapse; two on the way (cord, thalamus)
  function arrival(p, f) {
    const R = ROUTE[p.from], k = p.height / 170, F = FIBRES[f];
    let v = F.v * Math.pow(1.6, (p.limbT - 37) / 10);                // a cold limb conducts slower (Q10 ≈ 1.6)
    if (F.my) v *= 1 - 0.65 * p.demy / 100;
    if (F.my && p.demy >= 85) return Infinity;                       // too much myelin lost: the signal fails
    return (R.limb * k) / v + (R.cord * k) / F.v + 2 * SYN;          // the limb's own nerve, then the spinal cord's tracts at their usual speed
  }
  const speedOf = (p, f) => { const F = FIBRES[f]; return F.v * Math.pow(1.6, (p.limbT - 37) / 10) * (F.my ? p.demy >= 85 ? 0 : 1 - 0.65 * p.demy / 100 : 1); };
  const STIM = { touch: ['Ab'], prick: ['Ab', 'Ad', 'C'], heat: ['Ad', 'C'] };

  /* ============================================================
     B6.3 · PROCESSING — Hick's law
     ============================================================ */
  const HICK = { a: 0.2, b: 0.15 };
  function hickRT(p, n) { const b = HICK.b * (p.compat ? 0.35 : 1) / (1 + 0.25 * (Math.round(p.practice) - 1)); return HICK.a + b * Math.log2(n + 1); }
  function choiceTrials(p) {
    const r = rng(700 + p.seed * 13), n = Math.round(p.n), m = hickRT(p, n), out = [];
    for (let i = 0; i < Math.round(p.ctrials); i++) { const light = Math.floor(r() * n), rt = Math.max(0.12, m * (1 + 0.12 * gauss(r))); out.push({ light, rt, wrong: r() < 0.02 * Math.log2(n + 1) * (p.compat ? 0.3 : 1) }); }
    return out;
  }

  /* ============================================================
     B6.4 · REFLEX — through the spinal cord, or round by the brain
     ============================================================ */
  const REFLEX = {
    knee: { name: 'knee jerk (one synapse)', fibre: 80, syn: 1, nmj: 0.001, emd: 0.008, path: 0.55 },
    withdraw: { name: 'withdrawal from heat (three synapses)', fibre: 15, syn: 3, nmj: 0.001, emd: 0.01, path: 0.55, motorV: 60 }
  };
  function reflexTimes(p) {
    const R = REFLEX[p.rx], k = p.height / 170, path = R.path * k, motorV = R.motorV || R.fibre;
    const reflex = path / R.fibre + path / motorV + R.syn * SYN + R.nmj + R.emd;
    const toBrain = path / R.fibre + 0.45 * k / R.fibre + 2 * SYN, felt = toBrain + 0.05;
    const voluntary = p.cut ? Infinity : toBrain + 0.1 + 0.45 * k / 60 + path / motorV + R.nmj + R.emd + 0.02;
    return { reflex, felt: p.cut ? Infinity : felt, voluntary, gain: (p.jend ? 2 : 1) * (p.cut ? 1.6 : 1) };
  }

  /* ============================================================
     B6.5 · MEMORY — serial position, false memory, forgetting
     ============================================================ */
  const RANDOM = ['river', 'candle', 'button', 'mirror', 'garden', 'pencil', 'ocean', 'ladder', 'violin', 'basket', 'planet', 'hammer', 'saddle', 'window', 'tiger', 'pocket', 'rocket', 'carpet', 'lemon', 'bridge', 'castle', 'needle', 'wallet', 'island', 'kettle', 'forest', 'helmet', 'anchor', 'feather', 'camera'];
  const DRM = ['bed', 'rest', 'awake', 'tired', 'dream', 'wake', 'snooze', 'blanket', 'doze', 'slumber', 'snore', 'nap', 'peace', 'yawn', 'drowsy', 'pillow', 'night', 'cot', 'quilt', 'lullaby', 'alarm', 'sheet', 'dozing', 'bedtime', 'siesta', 'restful', 'nod', 'hammock', 'mattress', 'pyjamas'];
  /* probability of recalling item i of N: an asymptote that rises with study time, primacy, and recency that a delay erases */
  function pRecall(p, i, N) {
    const asym = clamp(0.18 + 0.08 * Math.log2(p.rate / 0.5), 0.12, 0.5), prim = 0.38 * Math.exp(-(i) / 2.2), rec = 0.55 * Math.exp(-(N - 1 - i) / 1.8) * Math.exp(-p.delay / 10);
    return clamp(asym + prim + rec, 0, 0.98);
  }
  const LURE_P = 0.44;                                               // Roediger & McDermott 1995: the critical lure "sleep" recalled ~40–55 %
  function listRun(p) {
    const r = rng(900 + p.seed * 17), N = Math.round(p.N), words = (p.list === 'drm' ? DRM : RANDOM).slice(0, N), rec = words.map((_, i) => r() < pRecall(p, i, N));
    return { words, rec, lure: p.list === 'drm' && r() < LURE_P * (0.8 + 0.4 * Math.min(1, N / 15)) };
  }
  /* Ebbinghaus (1885): savings b = 100k / ((log t)^c + k), t in minutes, k = 1.84, c = 1.25 — gives 57 % at 20 min, 47 % at 1 h,
     30 % at 1 day, 25 % at 6 days, 21 % at 31 days against his 58, 44, 34, 25 and 21 %. A review resets it and multiplies its stability, more so
     the more had been forgotten (the spacing effect). */
  const ebb = tm => tm <= 1 ? 1 : Math.min(1, 1.84 / (Math.pow(Math.log10(tm), 1.25) + 1.84));
  const MEANING = 10, BOOST = 12;    // verse needed about a tenth of the repetitions of nonsense (Ebbinghaus); a review multiplies stability by 1 + 12 × (fraction forgotten)
  function forgetRun(p) {
    const meaning = p.meaning ? MEANING : 1, reviews = [];
    let S = 1, t0 = 0;                                  // reviews strengthen the memory; meaning makes every memory last longer
    for (let k = 1; k <= Math.round(p.reviews); k++) { const tr = k * p.gap * 60, R = ebb((tr - t0) / S); S *= 1 + BOOST * (1 - R); t0 = tr; reviews.push({ t: tr, R }); }
    const at = tm => { let s = 1, z = 0; for (const rv of reviews) { if (tm <= rv.t) break; s *= 1 + BOOST * (1 - rv.R); z = rv.t; } return ebb((tm - z) / (s * meaning)); };   // a test at the moment of a review comes before it
    return { at, reviews };
  }

  /* ============================================================
     B6.6 · TOGETHER — a ball thrown at you
     ============================================================ */
  const STAGES = [['retina', 0.025], ['eye to visual cortex', 0.03], ['judging where it goes', 0.09], ['deciding to catch', 0.05], ['brain to spinal cord', 0.015], ['nerve to the arm', 0.015], ['moving the hand', 0.12]];
  function budget(p) {
    const st = STAGES.map(([n, t]) => [n, t]);
    st[2][1] *= 1 - 0.5 * p.skill; st[3][1] *= 1 - 0.6 * p.skill;            // practice: the judgement comes from memory of past throws
    if (p.distract) st[3][1] += 0.08;
    st[6][1] *= p.hand === 'ready' ? 0.6 : 1;
    return { st, total: st.reduce((u, s) => u + s[1], 0) };
  }
  const flightOf = p => p.dist / (p.speed / 3.6);
  const pCatch = p => Phi((flightOf(p) * (p.view === 'late' ? 0.6 : 1) - budget(p).total) / 0.035);

  /* ============================================================
     SET-UPS AND PARAMETERS
     ============================================================ */
  const SETUPS = [
    { value: 'receptors', label: 'Receptors: how fine is your touch?', teaches: ['B6.1'] },
    { value: 'pathway', label: 'The path to the brain: first and second pain', teaches: ['B6.2'] },
    { value: 'processing', label: 'Processing: more choices, more time', teaches: ['B6.3'] },
    { value: 'reflex', label: 'Reflex or voluntary?', teaches: ['B6.4'] },
    { value: 'memory', label: 'Memory: what stays, what goes, what is made up', teaches: ['B6.5'] },
    { value: 'together', label: 'A ball thrown at you: every stage', teaches: ['B6.6'] }
  ];
  const is = v => S => S.p.setup === v;
  const BASE = {
    setup: 'receptors',
    tmode: 'twopoint', site: 'forearm', sep: 30, base: 200, added: 10, trials: 20, seed: 1,
    from: 'toe', stim: 'prick', height: 160, limbT: 37, demy: 0,
    n: 4, compat: false, practice: 1, ctrials: 20,
    rx: 'knee', jend: false, cut: false,
    mexp: 'list', list: 'random', N: 15, rate: 1.5, delay: 0, reviews: 0, gap: 24, meaning: false,
    speed: 60, dist: 10, skill: 0.3, distract: false, view: 'all', hand: 'ready',
    cwho: 'me', mwho: 'me', bwho: 'me'
  };
  function preset(o) { return Object.assign({}, BASE, o, { pre: 1 }); }

  /* ============================================================
     SETTING UP AND RUNNING
     ============================================================ */
  const vMin = d => Math.ceil(Math.sqrt(9.81 * d) * 3.6);           // km/h: thrown any slower, a ball falls short of the catcher (range = v² ÷ g at best)
  function setup(S) {
    S._places = null;                                   // a fresh start: the labels find their places again
    const p = S.p, fresh = p.pre; p.pre = 0; S._lastSetup = p.setup;
    if (p.setup === 'together') { p.dist = clamp(p.dist, 3, 20); p.speed = Math.max(p.speed, vMin(p.dist)); }
    S.ts = 0; S.touch = null; S.choice = null; S.list = null; S.forget = null;
    if (p.setup === 'receptors') S.touch = touchTrials(p);
    if (p.setup === 'processing') S.choice = choiceTrials(p);
    if (p.setup === 'memory') { S.list = listRun(p); S.forget = forgetRun(p); }
    const newSetup = S._lastS !== p.setup; S._lastS = p.setup; if (window.A3_6B) window.A3_6B.ask.sync(S, askKey(p), fresh || newSetup);     // a new question: a new prediction
    S.mine = []; S.throws = []; S.lp = null; S.bl = null; S.rxr = 0; S.mm = null; if (p.setup === 'memory' && p.mexp === 'list') memStart(S);
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.45, phi: 0.2, dist: 2, target: [0, 0, 0], fov: 0.62 }); S.cam.minDist = 0.05; S.cam.maxDist = 40; S.camFor = p.setup; }
  }
  function step(S, dt) {
    const p = S.p; if (S._ask !== askKey(p)) { setup(S); return; } if (window.A3_6B && window.A3_6B.ask.hold(S)) return; S.ts += dt;
    S.ran = (S.ran || 0) + dt;
    if (p.setup === 'reflex') S.rxr = (S.rxr || 0) + dt;
    else if (p.setup === 'processing') lampStep(S, dt);
    else if (p.setup === 'memory' && p.mexp === 'list') memStep(S, dt);
    else if (p.setup === 'together') ballStep(S, dt);
  }

  /* ============================================================
     THE QUESTION — asked first; nothing is touched, tapped or thrown until it is answered
     ============================================================ */
  const g3 = () => window.A3_6B ? window.A3_6B.GL() : null, a3 = () => window.A3_6B, GOLD = '#FFD36B', BAD = '#FF9A8A', OKC = '#7CF0B0';
  const askKey = p => [p.setup].concat({ receptors: p.tmode === 'weight' ? ['w', p.base, p.added, p.trials, p.seed] : [p.site, p.sep, p.trials, p.seed], pathway: [p.from, p.stim, p.height, p.limbT, p.demy], processing: [p.cwho, p.n, p.compat, p.practice, p.ctrials], reflex: [p.rx, p.jend, p.cut, p.height], memory: p.mexp === 'forget' ? ['f', p.reviews, p.gap, p.meaning] : [p.mwho, p.list, p.N, p.rate, p.delay, p.seed], together: [p.bwho, p.speed, p.dist, p.skill, p.distract, p.view, p.hand] }[p.setup]).join('|');
  const said = S => S.ran > 0 ? 0 : -1, ready = S => S._lastS === S.p.setup;
  const Q = S => a3() && ready(S) ? a3().ask.get(S, question, evidence) : null, wait = S => { const A = Q(S); return !!A && said(S) < 0; }, early = S => !!Q(S) && !S._done && !S._free;
  const WHERE = { finger: 'a fingertip', lip: 'the upper lip', palm: 'the palm', forearm: 'the forearm', back: 'the back' }, ON = { toe: 'your big toe', finger: 'your fingertip', back: 'your back' };
  const meanOf = a => a.length ? a.reduce((u, v) => u + v, 0) / a.length : 0, slowest = p => Math.max(...STIM[p.stim].map(f => arrival(p, f)).filter(isFinite), 0.05);
  function question(S) {
    const p = S.p;
    if (p.setup === 'receptors') { if (p.tmode === 'weight') { const h = pHeavier(p.base, p.added, vol(p)); return { q: 'Eyes shut, you hold ' + p.base + ' g, then ' + (p.base + p.added) + ' g. Can you tell which is heavier?', o: ['nearly always', 'more often than not', 'no, just a guess'], a: h > 0.9 ? 0 : h > 0.62 ? 1 : 2 }; } const h = pTwo(p.site, p.sep, vol(p)); return { q: 'Eyes shut. Two points ' + p.sep + ' mm apart touch ' + WHERE[p.site] + '. What do you feel?', o: ['one point', 'two points', 'sometimes one, sometimes two'], a: h < 0.2 ? 0 : h > 0.8 ? 1 : 2 }; }
    if (p.setup === 'pathway') { if (p.stim === 'touch') { const t = arrival(p, 'Ab'); return { q: 'Something brushes ' + ON[p.from] + (p.demy ? ', and ' + p.demy + ' % of the nerve’s wrapping is lost' : '') + '. How long until the brain gets the message?', o: ['under a tenth of a second', 'longer than that', 'it never arrives'], a: !isFinite(t) ? 2 : t < 0.1 ? 0 : 1 }; } if (p.demy >= 85) return { q: (p.stim === 'heat' ? 'Something hot touches ' : 'A pin pricks ') + ON[p.from] + ', and ' + p.demy + ' % of the nerve’s wrapping is lost. Which pain gets through?', o: ['the sharp one and the ache', 'only the dull ache', 'neither'], a: 1 }; const d = arrival(p, 'C') - (isFinite(arrival(p, 'Ad')) ? arrival(p, 'Ad') : 0); return { q: (p.stim === 'heat' ? 'Something hot touches ' : 'A pin pricks ') + ON[p.from] + (p.limbT < 33 ? ', cooled to ' + p.limbT + ' °C' : '') + '. How long after the sharp pain does the dull ache come?', o: ['at the same moment', 'under a second later', 'a second or more later'], a: d < 0.05 ? 0 : d < 1 ? 1 : 2 }; }
    if (p.setup === 'processing') { const n = Math.round(p.n); if (p.cwho === 'me') return { q: (n > 1 ? n + ' lamps. ' : '') + 'Tap the button with the same number as the lamp that lights. How long will you take?', o: ['under half a second', 'half to one second', 'over a second'], a: 0, me: 1 }; const k = hickRT(p, n) / hickRT(p, 1); return n < 2 ? { q: 'One lamp, one button. How long from the light to the press?', o: ['almost no time', 'about a third of a second', 'over a second'], a: 1 } : { q: n + ' lamps' + (p.compat ? ', each with its button right below' : ', and the buttons are mixed up') + '. How long does a person take, next to one lamp and one button?', o: ['much the same', 'up to twice as long', 'over twice as long'], a: k < 1.25 ? 0 : k <= 2 ? 1 : 2, k }; }
    if (p.setup === 'reflex') { const T = reflexTimes(p); return p.cut ? { q: 'The spinal cord is cut above these nerves. ' + (p.rx === 'knee' ? 'Tap below the knee' : 'The hand touches a hot plate') + ': what happens?', o: ['it still ' + (p.rx === 'knee' ? 'kicks' : 'pulls away'), 'nothing moves'], a: 0 } : { q: p.rx === 'knee' ? 'The hammer taps just below the knee. What happens first?' : 'A hand comes down on a hot plate. What happens first?', o: [p.rx === 'knee' ? 'the leg kicks' : 'the hand pulls away', 'you feel it', 'you decide to move'], a: T.reflex < T.felt ? 0 : 1 }; }
    if (p.setup === 'memory') { if (p.mexp === 'forget') { const k = S.forget.at(43200); return { q: 'You learn 100 ' + (p.meaning ? 'words of a poem' : 'made-up words') + ' by heart' + (p.reviews > 0 ? ', and go over them ' + (Math.round(p.reviews) === 1 ? 'once more' : Math.round(p.reviews) + ' more times') : ' and never look again') + '. How many are left after a month?', o: ['under 30', '30 to 70', 'over 70'], a: k < 0.3 ? 0 : k <= 0.7 ? 1 : 2, k }; } const N = Math.round(p.N); if (p.mwho === 'me') return p.list === 'drm' ? { q: N + ' words on one theme, one at a time. Later, will you pick a word that was never there?', o: ['no', 'yes'], a: 0, me: 1 } : { q: N + ' words, one at a time. Then 12 cards: 6 you saw, 6 you did not. How many will you sort right?', o: ['all 12', '9 to 11', '8 or fewer'], a: 0, me: 1 }; const m = [0, 1, 2].map(j => meanOf([0, 1, 2].map(i => pRecall(p, j === 0 ? i : j === 1 ? Math.floor(N / 2) - 1 + i : N - 3 + i, N)))), b = m.indexOf(Math.max(...m)); return { q: 'A person hears ' + N + ' words' + (p.delay > 4 ? ', counts backwards for ' + p.delay + ' s,' : '') + ' and says them back. Which will they remember best?', o: ['the first ones', 'the middle ones', 'the last ones'], a: b, m }; }
    const c = pCatch(p); return p.bwho === 'me' ? { q: 'A ball is thrown at you at ' + p.speed + ' km/h from ' + p.dist + ' m. Tap to close your hand on it. How many of 5 will you catch?', o: ['0 or 1', '2 or 3', '4 or 5'], a: 0, me: 1 } : { q: 'A ball comes at ' + p.speed + ' km/h from ' + p.dist + ' m' + (p.view === 'late' ? ', seen only late' : '') + '. Can ' + (p.skill < 0.2 ? 'a beginner' : p.skill > 0.75 ? 'an expert' : 'this player') + (p.distract ? ', distracted,' : '') + ' catch it?', o: ['yes, nearly always', 'now and then', 'no, hardly ever'], a: c > 0.8 ? 0 : c > 0.05 ? 1 : 2, c };
  }
  const ST = { TRIAL: 0.34 };
  function evidence(S, A) {
    const p = S.p, r = S.ran || 0;
    if (p.setup === 'receptors') return r > Math.round(p.trials) * ST.TRIAL + 0.6;
    if (p.setup === 'pathway') return pathT(S) >= slowest(p) + 0.12;
    if (p.setup === 'processing') { if (p.cwho === 'me') { const M = S.mine || []; if (M.length < 5) return false; const m = meanOf(M.map(q => q.rt)); A.a = m < 0.5 ? 0 : m <= 1 ? 1 : 2; return true; } return r > 1.4 * Math.min(6, S.choice.length); }
    if (p.setup === 'reflex') return rxT(S) >= (p.cut ? reflexTimes(p).reflex + 0.16 : reflexTimes(p).felt + 0.02);
    if (p.setup === 'memory') { if (p.mexp === 'forget') return forgetDay(S) >= 30; const m = S.mm; if (p.mwho === 'me') { if (!m || m.ph !== 'end') return false; A.a = p.list === 'drm' ? (m.picks[m.cards.indexOf(LURE)] ? 1 : 0) : m.right === 12 ? 0 : m.right >= 9 ? 1 : 2; return true; } return !!m && m.ph === 'end'; }
    if (p.bwho === 'me') { const T = S.throws || []; if (T.length < 5) return false; const n = T.slice(0, 5).filter(t => t.ok).length; A.a = n < 2 ? 0 : n < 4 ? 1 : 2; return true; } return (S.throws || []).length >= 1;
  }
  const SLOWP = 0.5, pathT = S => Math.max(0, (S.ran || 0) - 0.5) * SLOWP;            // the signals, shown at half their speed
  const RXS = 0.045, rxT = S => Math.max(0, (S.rxr || 0) - 0.7) * RXS;                 // the reflex, shown 22 times slower
  const forgetDay = S => Math.min(30, Math.pow(Math.max(0, (S.ran || 0) - 0.6) / 9, 2) * 30);
  const LURE = 'sleep';

  /* the memory test: words, a wait, then twelve cards */
  function memStart(S) { const p = S.p, W = S.list.words, N = W.length, r = rng(40 + p.seed * 11 + N), old = [0, 1, Math.floor(N / 2) - 1, Math.floor(N / 2), N - 2, N - 1].map(i => W[i]), pool = (p.list === 'drm' ? [LURE].concat(RANDOM) : RANDOM.slice(N).concat(DRM)).filter(w => !W.includes(w)), nw = p.list === 'drm' ? pool.slice(0, 6) : pool.slice(0, 6), all = old.concat(nw).map(w => [r(), w]).sort((a, b) => a[0] - b[0]).map(q => q[1]); S.mm = { ph: 'show', i: 0, tt: 0, cards: all, picks: all.map(() => false), right: 0 }; }
  function memStep(S, dt) { const p = S.p, m = S.mm, me = p.mwho === 'me', per = me ? p.rate : 0.35; if (!m || m.ph === 'end' || m.ph === 'test') return; m.tt += dt; if (m.ph === 'show') { m.i = Math.floor(m.tt / per); if (m.i >= S.list.words.length) { m.ph = p.delay > 0 ? 'wait' : me ? 'test' : 'back'; m.tt = 0; } } else if (m.ph === 'wait') { if (m.tt >= (me ? p.delay : Math.min(2, p.delay / 8))) { m.ph = me ? 'test' : 'back'; m.tt = 0; } } else if (m.ph === 'back' && m.tt > S.list.words.length * 0.12 + 0.4) m.ph = 'end'; }
  function memDone(S) { const m = S.mm; if (!m || m.ph !== 'test') return; m.right = m.cards.filter((w, i) => m.picks[i] === S.list.words.includes(w)).length; m.ph = 'end'; }
  /* lamps: a pause, a light, a press */
  function mapOf(p, n) { const a = Array.from({ length: n }, (_, i) => i); if (p.compat || n < 2) return a; const r = rng(17 + n * 5); for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } if (a.every((v, i) => v === i)) a.push(a.shift()); return a; }
  function lampStep(S, dt) { const p = S.p, n = Math.round(p.n), m = S.lp || (S.lp = { st: 'gap', w: 1.2, lit: -1, t: 0, r: rng(5 + n * 3), k: 0, down: -1 }); if (p.cwho === 'me') { if (m.st === 'gap') { m.w -= dt; if (m.w <= 0) { let q = Math.floor(m.r() * n); if (n > 1 && q === m.last) q = (q + 1) % n; m.lit = m.last = q; m.st = 'lit'; m.t = 0; m.down = -1; } } else m.t += dt; return; } m.t += dt; const C = S.choice, tr = C[m.k % C.length], u = m.t; m.lit = u > 0.25 && u < 0.25 + tr.rt ? tr.light : -1; m.down = u >= 0.25 + tr.rt && u < 1.2 ? mapOf(p, n).indexOf(tr.wrong && n > 1 ? (tr.light + 1) % n : tr.light) : -1; m.rt = u >= 0.25 + tr.rt ? tr.rt : u > 0.25 ? u - 0.25 : 0; if (u > 1.35) { m.k++; m.t = 0; } }
  function press(S, i) { const m = S.lp, p = S.p, n = Math.round(p.n); if (!m || p.cwho !== 'me' || wait(S)) return; if (m.st !== 'lit') { m.early = 1; return; } m.early = 0; const ok = mapOf(p, n)[i] === m.lit; S.mine.push({ rt: m.t, wrong: !ok }); m.rt = m.t; m.down = i; m.ok = ok; m.st = 'gap'; m.lit = -1; m.w = 0.9 + 1.3 * m.r(); }
  /* throws */
  const SLOWB = 5;
  function ballStep(S, dt) { const p = S.p, me = p.bwho === 'me', T = flightOf(p), b = S.bl || (S.bl = { t: -1.1, shut: 0, done: 0 }), k = me ? 1 : 1 / SLOWB; b.t += b.t < 0 ? dt : dt * k; if (me) { if (!b.done && b.t > T + 0.16) { b.done = 1; if (!b.shut) S.throws.push({ ok: false, off: null }); b.ok = !!b.ok; } } else if (!b.done) { const B = budget(p), see = T * (p.view === 'late' ? 0.4 : 0), at = see + B.total; if (b.t >= Math.min(at, T)) { b.shut = b.t >= at ? 1 : 0; if (b.t >= T || b.shut) { b.ok = at <= T; } } if (b.t > T + 0.05) { b.done = 1; b.shut = 1; S.throws.push({ ok: at <= T }); } } if (b.done) { b.w = (b.w || 0) + dt; if (b.w > 1.8 && (me ? S.throws.length < 40 : true)) S.bl = { t: -1.1, shut: 0, done: 0 }; } }
  function grab(S) { const b = S.bl, p = S.p; if (!b || p.bwho !== 'me' || wait(S) || b.shut || b.t < 0) return; const off = b.t - flightOf(p); b.shut = 1; b.off = off; b.ok = Math.abs(off) <= 0.075; S.throws.push({ ok: b.ok, off }); }

  /* ============================================================
     THE STAGE
     ============================================================ */
  const lay = g => a3().lay(g, 1, { over: 1 });
  const rim = (g, Ly, t, b) => a3().rim(g, Ly, 0, t, b), wide = (f, Ly) => a3().wide(f, Ly), av = (S, Ly) => a3().ask.avoid(S, Ly, Q(S)), box = Ly => ({ x: Ly.c[0][0] - Ly.R, y: Ly.c[0][1] - Ly.R, w: 2 * Ly.R, h: 2 * Ly.R });
  const hole = (S, g, Ly, o) => a3().porthole(S, g, Object.assign({ cx: Ly.c[0][0], cy: Ly.c[0][1], R: Ly.R }, o));
  const fmtMs = s => !isFinite(s) ? 'never' : s < 1 ? Math.round(s * 1000) + ' ms' : s.toFixed(2) + ' s', FOG = ['#51647E', '#121A26'], LIT = { env: 0.62, key: 2.4, light: [-0.5, -0.9, 0.8] };
  /* a body you can see through, its nerves inside, and lit roads through it */
  const GHOST = { emissive: '#4E6E8C', emissiveIntensity: 0.55, transparent: true, opacity: 0.22, depthWrite: false };
  const ghost = K => { const B = a3().body(K, { show: ['nerv'], open: { trunk: false, head: false }, h: 0.0085, skinM: GHOST }); B.skin.castShadow = false; B.skin.renderOrder = 6; return B; };
  const SPINE = [[0, 0.064, 1.10], [0, 0.070, 1.30], [0, 0.044, 1.48], [0, 0.028, 1.60], [0.01, 0.0, 1.70]], ROADS = {
    toe: [[0.110, -0.125, 0.030], [0.108, -0.04, 0.050], [0.102, 0.030, 0.10], [0.101, 0.026, 0.28], [0.098, 0.030, 0.48], [0.094, 0.010, 0.60], [0.086, -0.012, 0.76], [0.066, 0.004, 0.865], [0.030, 0.050, 0.94], [0, 0.066, 1.02]].concat(SPINE),
    finger: [[0.302, -0.03, 0.745], [0.292, -0.016, 0.83], [0.264, 0.004, 0.98], [0.222, 0.014, 1.14], [0.176, 0.014, 1.375], [0.13, 0.010, 1.416], [0.04, 0.040, 1.43], [0, 0.050, 1.45]].concat(SPINE.slice(2)),
    back: [[0.085, 0.095, 1.26], [0.05, 0.080, 1.28], [0, 0.070, 1.31]].concat(SPINE.slice(2)) };

  /* ---------- 1 · receptors: a caliper on a cut of skin, or two weights in the hand ---------- */
  function drawTouch(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, n = Math.round(p.trials), k = live ? Math.min(n, Math.floor((S.ran || 0) / ST.TRIAL)) : 0, u = ((S.ran || 0) / ST.TRIAL) % 1, more = live && k < n;
    if (p.tmode === 'weight') return drawWeigh(S, g, Ly, k, u, live);
    const press = !live ? 0 : more ? Math.sin(Math.PI * u) : 1; S._ts = { sep: p.sep, press: clamp(press * 1.6, 0, 1), fire: live ? (more ? clamp(press * 1.6 - 0.5, 0, 1) : 1) : 0, t: S.t || 0 }; const two = live && (more ? !!S.touch[k] : S.touch.filter(Boolean).length / n >= 0.5); Object.assign(S._ts, { one: live && !two, two, side: k & 1 ? 1 : -1 }); const gap = fieldSpacing(p.site), sk = SITES[p.site];
    const sc = G.scene(S, 'skin|' + p.site, K => { K.fluid('#6E7884', '#161A22'); const c = a3().touchSkin(K, { gap, ridges: sk.ridges, hair: p.site === 'forearm' || p.site === 'back', tone: p.site === 'lip' ? '#D98A80' : '#D9A486' }); S._sk = c; return s => c.set(s._ts); }, { id: 'skin', focus: [0, 0.5, 0.5], radius: 4, env: 0.6, key: 2.4, light: [-0.5, -0.8, 1.0], frame: wide([[-3.75, -0.1, -1.55], [3.75, 0.2, 2.85]], Ly), view: { theta: -1.44, phi: 0.30 } }); G.draw(g, S, sc, { rect, bg: '#161A22' });
    const c = S._sk, h = [p.sep / 20, 0.0, 2.35]; G.handle(g, S, h, 'sep', { r: 14 }); S._sepK = (() => { const a = G.at(S, [0, 0, 1]), b = G.at(S, [1, 0, 1]); return Math.max(4, Math.hypot(a.x - b.x, a.y - b.y)); })(); const near = c.near || [0, 0], X = c.X, mid = X[near[0]] || 0;
    G.labels(g, S, [{ at: h, text: p.sep + ' mm apart', sub: Ly.nar ? '' : 'drag the point', side: 'r', r: 16, colour: GOLD }, { at: [X[Math.min(X.length - 1, Math.floor(X.length * 0.80))], -0.05, -0.30], text: 'touch receptors', sub: Ly.nar || !S._done ? '' : gap.toFixed(1) + ' mm from one to the next', side: 'b', r: 20 }, !Ly.nar && { at: [-2.6, -0.05, -1.14], text: 'nerve', sub: 'to the brain', side: 'b' }, live && !more && !Ly.nar && { at: [mid, -0.05, -0.30], text: two ? 'felt as two: two patches answer' : 'felt as one: one patch answers', sub: S.touch.filter(Boolean).length % n ? 'in most tries' : '', side: 'l', r: 20, colour: GOLD }], { rect, avoid: av(S, Ly) });
    const SP = { finger: [0.300, -0.03, 0.76], lip: [0.012, -0.098, 1.612], palm: [0.292, -0.030, 0.85], forearm: [0.245, -0.03, 1.02], back: [0.03, 0.115, 1.25] }[p.site], bk = p.site === 'back'; const cam = hole(S, g, Ly, { id: 'where', key: 'who', bg: '#121A26', cam: { theta: bk ? 1.75 : -1.42, phi: 0.06, dist: p.site === 'lip' ? 0.95 : 1.9, target: p.site === 'lip' ? [0, 0, 1.60] : bk ? [0, 0, 1.30] : [0.10, 0, 1.12] }, scene: Object.assign({ focus: [0, 0, 1.2], radius: 0.9 }, LIT), build: K => { K.fluid(...FOG); a3().bodySkin(K, { open: { trunk: false, head: false } }); return () => { }; } }), q = G.at(S, SP, cam); if (q.ok) { const x = g.ctx; x.save(); x.strokeStyle = 'rgba(5,8,15,.6)'; x.lineWidth = 6; x.beginPath(); x.arc(q.x, q.y, 11, 0, TAU); x.stroke(); x.strokeStyle = GOLD; x.lineWidth = 2.6; x.stroke(); x.restore(); g.handle(q.x, q.y, 14, 'site'); } rim(g, Ly, 'touching ' + WHERE[p.site] + ' · tap for another place');
  }
  function drawWeigh(S, g, Ly, k, u, live) {
    const p = S.p, G = g3(), rect = Ly.rect, second = live && u > 0.5 && k < Math.round(p.trials) || S._done, m = second ? p.base + p.added : p.base; S._al = { angle: Math.PI / 2 + (live ? 0.03 * Math.sin((S.t || 0) * 3) : 0), ins: 0.04, bic: 0.15 + 0.5 * m / 1200, tri: 0, mass: 0.25 + 4.2 * m / 1200, mode: 'hold' };
    const sc = G.scene(S, 'weigh', K => { K.fluid(...FOG); const c = a3().armLever(K); S._ar = c; return s => c.set(s._al); }, Object.assign({ id: 'weigh', focus: [0.1, 0, 0.1], radius: 0.5, frame: wide([[-0.16, -0.05, -0.24], [0.42, 0.05, 0.40]], Ly), view: { theta: -1.50, phi: 0.08 } }, LIT)); G.draw(g, S, sc, { rect, bg: '#121A26' }); const o = S._ar, h = [o.load[0], -0.05, o.load[2]];
    G.handle(g, S, h, 'added', { r: 14 }); G.labels(g, S, [{ at: h, text: (second ? 'second: ' : 'first: ') + m + ' g', sub: Ly.nar ? '' : 'drag: add more or less', side: 'b', r: 16, colour: GOLD }, !Ly.nar && { at: o.biMid, text: 'muscle', sub: 'stretch receptors inside feel the pull', side: 'r', r: 40 }], { rect, avoid: av(S, Ly) });
    const f = firing(m / 20, false, 0) / 90; S._fw = { t: (S.t || 0) * (0.3 + 1.5 * f) }; hole(S, g, Ly, { id: 'fw', key: 'fibres', bg: '#0C1A26', cam: { theta: -1.50, phi: 0.06, dist: 9.6, target: [0, 0, 0.1] }, scene: { focus: [0, 0, 0], radius: 3.4, env: 0.6, key: 2.4 }, build: K => { K.fluid('#33586E', '#0C1A26'); const c = a3().fibres(K); return s => c.set({ on: [1, 0, 0], myelin: 1, t: s._fw ? s._fw.t : 0 }); } }); rim(g, Ly, 'the nerve: ' + (live ? firing(m / 20, false, 0).toFixed(0) + ' messages a second' : 'more weight, more messages'));
  }

  /* ---------- 2 · three messages race from the skin to the brain ---------- */
  const FC = { Ab: '#8FD4FA', Ad: '#FFD66B', C: '#FF6A5C' }, FN = { Ab: 'touch', Ad: 'sharp pain', C: 'dull ache' };
  function drawPath(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, t = live ? pathT(S) : 0; S._pt = STIM[p.stim].map(f => { const a = arrival(p, f); return { f, u: !live || t <= 0 ? 0 : isFinite(a) ? clamp(t / a, 0, 1) : clamp(t / 0.08, 0, 0.45), dead: !isFinite(a), a }; });
    const sc = G.scene(S, 'path|' + p.from, K => { K.fluid('#3E5470', '#0C1420'); const B = ghost(K), P = ROADS[p.from], c = a3().curveOf(K, P); K.tube(P, 0.0034, 'glow', { cast: false, steps: 160, m: { color: '#C9A24A' } }); const G2 = {}; ['Ab', 'Ad', 'C'].forEach(f => { G2[f] = [K.glow(FC[f], 0.17, { alpha: 1 }), K.sphere(0.012, 'glow', { cast: false, m: { color: FC[f] } })]; }); const br = K.glow('#FFE9A8', 0.5, { at: [0, -0.03, 1.70], alpha: 0 }); return s => { B.set({}); ['Ab', 'Ad', 'C'].forEach((f, i) => { const o = (s._pt || []).find(q => q.f === f), on = o && o.u > 0.001 && o.u < 0.999; G2[f].forEach((m, j) => { m.visible = !!on; if (on) { const q = c.getPointAt(o.u); m.position.set(q.x + (i - 1) * 0.010, q.y - 0.03, q.z); } if (!j) m.material.opacity = 1; }); }); br.material.opacity = (s._pt || []).some(o => o.u >= 0.999) ? 0.35 : 0; }; }, Object.assign({ id: 'path', focus: [0, 0, 0.9], radius: 1.1, frame: wide([[-0.40, -0.1, 0], [0.40, 0.1, Ly.mainH ? 1.80 : 1.93]], Ly), view: { theta: p.from === 'back' ? -0.95 : -1.46, phi: 0.05 } }, LIT)); G.draw(g, S, sc, { rect, bg: '#0C1420' });
    const AT = { toe: ROADS.toe[0], finger: ROADS.finger[0], back: ROADS.back[0] }, L = []; Object.keys(AT).forEach(k2 => { G.handle(g, S, AT[k2], 'from-' + k2, { r: 11 }); const on = p.from === k2; L.push({ at: AT[k2], text: on ? { touch: 'touched here', prick: 'pricked here', heat: 'burned here' }[p.stim] : { toe: 'toe', finger: 'fingertip', back: 'back' }[k2], side: k2 === 'toe' ? 'r' : k2 === 'finger' ? 'r' : 'l', r: k2 === 'back' ? 60 : 16, colour: on ? GOLD : null }); }); L.push({ at: [0, -0.06, 1.715], text: 'brain', sub: Ly.nar ? '' : S._pt.filter(o => o.u >= 0.999).map(o => FN[o.f]).join(', ') || 'no message yet', side: 'r', r: 40 }); if (!Ly.nar) L.push({ at: [0, 0.05, 1.10], text: 'spinal cord', side: 'l', r: 100 }); G.labels(g, S, L, { rect, avoid: av(S, Ly) });
    const on = ['Ab', 'Ad', 'C'].map(f => live && STIM[p.stim].includes(f) ? 1 : 0); S._fb = { on, myelin: p.demy >= 85 ? 0.08 : 1 - p.demy / 100, t: (S.t || 0) * 0.45 * Math.pow(1.6, (p.limbT - 37) / 10) }; const cam = hole(S, g, Ly, { id: 'fb', key: 'fibres2', bg: '#0C1A26', cam: { theta: -1.50, phi: 0.06, dist: 9.6, target: [0, 0, 0.1] }, scene: { focus: [0, 0, 0], radius: 3.4, env: 0.6, key: 2.4 }, build: K => { K.fluid('#33586E', '#0C1A26'); const c = a3().fibres(K); return s => c.set(s._fb || { on: [0, 0, 0], myelin: 1, t: 0 }); } }); if (!Ly.nar) G.labels(g, S, [{ at: [1.0, -0.6, 1.15], text: 'touch', sub: p.demy > 0 ? p.demy + ' % of its wrapping gone' : 'thick, wrapped' + (S._done ? ': ' + +speedOf(p, 'Ab').toFixed(1) + ' m/s' : ''), side: 't', r: 30, colour: FC.Ab }, { at: [1.0, -0.3, -0.15], text: 'sharp pain', sub: p.demy > 0 ? p.demy + ' % gone' : 'thin, wrapped' + (S._done ? ': ' + +speedOf(p, 'Ad').toFixed(1) + ' m/s' : ''), side: 'b', r: 12, colour: FC.Ad }, { at: [-1.0, -0.1, -1.05], text: 'dull ache', sub: 'no wrapping' + (S._done ? ': ' + +speedOf(p, 'C').toFixed(1) + ' m/s' : ''), side: 'b', r: 10, colour: FC.C }], { cam, rect: box(Ly) }); rim(g, Ly, 'inside the nerve: three kinds of fibre');
  }

  /* ---------- 3 · lamps and buttons ---------- */
  function drawBoard(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, n = Math.round(p.n), live = said(S) >= 0, m = S.lp || { lit: -1, down: -1 }, me = p.cwho === 'me', map = mapOf(p, n), show = m.rt ? String(Math.round(m.rt * 1000)) : '---'; S._bd = { lit: live ? m.lit : -1, down: m.down == null ? -1 : m.down, map, ms: live ? me && m.st === 'lit' ? String(Math.round(m.t * 1000)) : show : '---' }; const w = Math.max(0.16, n * 0.040 + 0.05) / 2;
    const sc = G.scene(S, 'board|' + n, K => { K.lab({ w: 1.4, d: 0.8, turn: 0.4 }); const c = a3().choiceBoard(K, n); S._cb = c; return s => c.set(s._bd); }, { id: 'board' + n, focus: [0, 0, 0.05], radius: 0.24, env: 0.6, key: 2.3, frame: wide([[-w - (Ly.mainH ? 0.12 : 0.15), -0.09, 0], [w + 0.02, 0.09, 0.115]], Ly), view: { theta: -1.52, phi: 0.72 } }); G.draw(g, S, sc, { rect, bg: '#141A24' }); const c = S._cb; if (me && live) for (let i = 0; i < n; i++) { const q = G.at(S, c.btnAt(i)); if (q.ok) g.handle(q.x, q.y, Math.max(16, (G.at(S, c.btnAt(Math.min(n - 1, i + 1))).x - G.at(S, c.btnAt(Math.max(0, i - 1))).x) / 4 || 22), 'btn-' + i); }
    const kn = [w + 0.004, -0.075, 0.03]; G.handle(g, S, kn, 'n', { r: 13 }); G.labels(g, S, [{ at: kn, text: n + (n === 1 ? ' lamp' : ' lamps'), sub: Ly.nar ? '' : 'drag: more or fewer', side: 'b', r: 15, colour: GOLD }, { at: c.lampAt(live && m.lit >= 0 ? m.lit : 0), text: live && m.lit >= 0 ? (me ? 'this one! press ' + (m.lit + 1) : 'lamp ' + (m.lit + 1)) : live && me ? m.early ? 'too soon: wait for the light' : m.ok === false && S.mine.length ? 'wrong button' : 'get ready…' : 'lamps', side: 't', r: 16, colour: live && m.lit >= 0 ? GOLD : null }, { at: c.btnAt(0), text: 'buttons', sub: Ly.nar ? '' : p.compat || n < 2 ? 'each below its lamp' : 'numbers mixed up', side: 'b', r: 34 }], { rect, avoid: av(S, Ly) });
    const u = live ? me ? m.st === 'lit' ? clamp(m.t / 0.6, 0, 0.98) : m.rt ? 1 : 0 : m.lit >= 0 ? clamp((m.t - 0.25) / 0.6, 0, 0.98) : 0 : 0; S._sig = u; drawBrain(S, g, Ly, live ? u > 0.3 && u < 0.98 ? 'the brain is choosing' : 'eye, brain, hand' : 'eye, brain, hand');
  }
  /* the round window: the road from the eye through the brain to the hand */
  function drawBrain(S, g, Ly, cap) {
    const C = [[0.033, -0.09, 1.682], [0.02, -0.03, 1.69], [0.0, 0.05, 1.70], [0.02, 0.0, 1.745], [0.0, -0.02, 1.735], [0, 0.028, 1.60], [0, 0.05, 1.44], [0.10, 0.02, 1.425], [0.17, 0.02, 1.38], [0.24, 0.03, 1.12], [0.29, 0.0, 0.85]]; const cam = hole(S, g, Ly, { id: 'nerv', key: 'nerv6', bg: '#0C1420', cam: { theta: -1.36, phi: 0.06, dist: 2.35, target: [0.10, 0, 1.34] }, scene: { focus: [0, 0, 1.2], radius: 0.8, env: 0.62, key: 2.3 }, build: K => { K.fluid('#3E5470', '#0C1420'); const B = ghost(K), c = a3().curveOf(K, C), p2 = K.glow('#FFF2A0', 0.18, { at: C[0], alpha: 1 }); K.tube(C, 0.0032, 'glow', { cast: false, m: { color: '#FFD36B' } }); return s => { const u = s._sig || 0, q = c.getPointAt(clamp(u, 0, 1)); p2.position.set(q.x, q.y - 0.02, q.z); p2.material.opacity = u > 0.001 && u < 0.999 ? 1 : 0; B.set({}); }; } }); if (!Ly.nar) g3().labels(g, S, [{ at: [0.0, -0.02, 1.73], text: 'brain', side: 't' }, { at: [0.28, 0, 0.88], text: 'hand', side: 'b' }], { cam, rect: box(Ly) }); rim(g, Ly, cap);
  }

  /* the round window of the memory tabs: where a memory is made, and where it is found again */
  function drawMind(S, g, Ly, store, recall, cap) {
    S._mb = { store, recall, t: S.t || 0 }; const cam = hole(S, g, Ly, { id: 'mind', key: 'mind', bg: '#141C2C', cam: { theta: -0.30, phi: 0.14, dist: 4.5, target: [0, 0, 0] }, scene: { focus: [0, 0, 0], radius: 1.2, env: 0.62, key: 2.3 }, build: K => { K.fluid('#46587A', '#141C2C'); const c = a3().memoryBrain(K); return s => c.set(s._mb); } });
    if (!Ly.nar) g3().labels(g, S, [{ at: [0.33, -0.10, -0.06], text: 'hippocampus', sub: store > 0.3 ? 'making the memory' : 'new memories start here', side: 'b', r: 26, colour: store > 0.3 ? GOLD : null }, { at: [0.1, -0.4, 0.62], text: 'the outer brain', sub: recall > 0.3 ? 'finding it again' : 'keeps it for years', side: 't', r: 14, colour: recall > 0.3 ? '#8FD4FA' : null }], { cam, rect: box(Ly) }); rim(g, Ly, cap);
  }

  /* ---------- 4 · a reflex: the cord answers, the brain hears later ---------- */
  function drawReflex(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, T = reflexTimes(p), R = REFLEX[p.rx], k = p.height / 170, path = R.path * k, tin = path / R.fibre, tout = path / (R.motorV || R.fibre), t = live ? rxT(S) : 0, brain = tin + 0.45 * k / R.fibre + 2 * SYN, seg = (a, b) => t <= 0 ? 0 : clamp((t - a) / Math.max(1e-6, b - a), 0, 1), kick = t > T.reflex ? Math.sin(Math.min(Math.PI, (t - T.reflex) / 0.15 * Math.PI)) : 0, vk = isFinite(T.voluntary) && t > T.voluntary ? Math.sin(Math.min(Math.PI, (t - T.voluntary) / 0.18 * Math.PI)) : 0, deg = 18 * T.gain * kick + 30 * vk; S._rx = { rx: p.rx, kick: deg * Math.PI / 180, tap: live ? clamp((S.rxr || 0) / 0.7, 0, 1) * (t > 0.03 ? clamp(1 - (t - 0.03) / 0.03, 0, 1) : 1) : 0, a: seg(0, tin), b: seg(tin + R.syn * SYN, tin + R.syn * SYN + tout), up: p.cut ? Math.min(0.42, seg(tin, brain)) * (seg(tin, brain) < 1 ? 1 : 0) : seg(tin, brain), down: p.cut ? 0 : seg(brain + 0.10, T.voluntary), pull: Math.max(kick, vk), cut: p.cut };
    const sc = G.scene(S, 'reflex', K => { K.fluid(...FOG); const c = a3().kneeArc(K); S._kn = c; return s => c.set(s._rx); }, Object.assign({ id: 'rx' + p.rx, focus: [0, 0, 0.6], radius: 0.85, frame: wide(p.rx === 'knee' ? [[-0.62, -0.1, -0.12], [0.76, 0.1, 1.34]] : [[-0.62, -0.1, 0.12], [0.62, 0.1, 1.34]], Ly), view: { theta: -1.48, phi: 0.08 } }, LIT)); G.draw(g, S, sc, { rect, bg: '#121A26' }); const c = S._kn, h = p.rx === 'knee' ? c.hamAt : c.hotAt; G.handle(g, S, h, 'tap', { r: 14 }); G.handle(g, S, c.cutAt, 'cut', { r: 11 });
    G.labels(g, S, [{ at: h, text: p.rx === 'knee' ? 'tap the knee' : 'touch the hot plate', sub: Ly.nar ? '' : live ? 'tap again to repeat' : 'answer first', side: p.rx === 'knee' ? 't' : 'r', r: 16, colour: GOLD }, { at: c.cutAt, text: p.cut ? 'cord cut' : 'cut the cord here', sub: Ly.nar ? '' : p.cut ? 'tap to mend it' : 'tap', side: 'r', r: 14, colour: p.cut ? BAD : GOLD }, { at: c.brainAt, text: 'brain', sub: Ly.nar ? '' : p.cut ? S._done ? 'hears nothing' : '' : S._done ? 'feels it after ' + fmtMs(T.felt) : '', side: 'r', r: 56 }, { at: [-0.50, -0.03, 0.66], text: 'spinal cord', sub: Ly.nar ? '' : 'cut across', side: 'l', r: 30 }, p.rx === 'knee' && !Ly.nar && { at: c.musAt, text: 'thigh muscle', sub: S._done ? 'pulls after ' + fmtMs(T.reflex) : '', side: 't', r: 24 }], { rect, avoid: av(S, Ly) });
    // the cord close to: the message crossing from one nerve cell to the next
    const cam = hole(S, g, Ly, { id: 'cord', key: 'reflex', bg: '#121A26', cam: { theta: -1.50, phi: 0.04, dist: 0.66, target: [-0.39, 0, 0.67] }, build: () => () => { } }); if (!Ly.nar) G.labels(g, S, [{ at: [-0.262, -0.05, 0.752], text: 'message in', side: 't', colour: '#8FD4FA' }, { at: [-0.30, -0.05, 0.605], text: 'message out', side: 'b', colour: '#FF9A8A' }, { at: [-0.372, -0.03, 0.625], text: R.syn > 1 ? 'crosses here: 3 gaps' : 'crosses here: 1 gap', side: 'l', r: 12 }], { cam, rect: box(Ly) }); rim(g, Ly, 'the spinal cord, close up' + (live && t > 0 ? ': ' + Math.round(Math.min(t, p.cut ? T.reflex + 0.15 : T.voluntary + 0.18) * 1000) + ' ms' : ''));
  }

  /* ---------- 5 · memory: your own words and cards, or a hundred cards falling over a month ---------- */
  function drawMemory(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0; if (p.mexp === 'forget') return drawForget(S, g, Ly, live);
    const m = S.mm || { ph: 'show', i: 0, tt: 0, cards: [], picks: [] }, W = S.list.words, N = W.length, me = p.mwho === 'me', test = me && (m.ph === 'test' || m.ph === 'end'), back = !me && (m.ph === 'back' || m.ph === 'end'), i = Math.min(N - 1, m.i), wordOn = live && m.ph === 'show' && (m.tt % (me ? p.rate : 0.35)) < (me ? p.rate - 0.12 : 0.30);
    S._cd = test ? m.cards.map((w, j) => ({ t: w, st: m.ph === 'end' ? (S.list.words.includes(w) ? m.picks[j] ? 'ok' : 'miss' : m.picks[j] ? 'bad' : 'up') : m.picks[j] ? 'on' : 'up' })) : W.map((w, j) => back ? { t: w, st: j * 0.12 > (m.ph === 'end' ? 1e9 : m.tt) ? 'hid' : S.list.rec[j] ? 'ok' : 'down' } : { t: '', st: live && (m.ph !== 'show' || j < m.i) ? 'hid' : 'hid' }); S._big = [{ t: !live ? N + ' words' : m.ph === 'show' ? wordOn ? W[i] : ' ' : m.ph === 'wait' ? 'count back' : ' ', st: 'up', lean: 0.10 }]; const cnt = test ? 12 : N, cols = test ? 4 : Math.min(8, Math.ceil(N / 3)), rows = Math.ceil(cnt / cols), big = !test && !back, ww = cols * 0.086 / 2;
    const sc = G.scene(S, 'cards|' + cnt + (big ? 'b' : ''), K => { K.lab({ w: 1.5, d: 0.9, top: 'wood', turn: 0.4 }); const c = a3().cards(K, big ? 1 : cnt, big ? { cols: 1, w: 0.30, h: 0.150 } : { cols, gy: 0.062 }); S._cs = c; return s => c.set(big ? s._big : s._cd); }, { id: 'cd' + cnt + (big ? 'b' : ''), focus: [0, 0, 0.05], radius: 0.3, env: 0.62, key: 2.2, frame: wide(big ? [[-0.20, -0.06, 0], [0.20, 0.06, 0.20]] : [[-ww - 0.01, -rows * 0.034, 0], [ww + 0.01, rows * 0.034, 0.06]], Ly), view: { theta: -1.55, phi: big ? 0.30 : 0.80 } }); G.draw(g, S, sc, { rect, bg: '#141A24' }); const c = S._cs;
    if (test && m.ph === 'test') { for (let j = 0; j < 12; j++) { const q = G.at(S, c.at[j]); if (q.ok) g.handle(q.x, q.y, 24, 'card-' + j); } const bx = Ly.mainH ? 60 : Ly.bw / 2, by = Ly.mainH ? Ly.mainH - 16 : g.h - 26; a3().ask.chip(g, bx, by, 'done: ' + m.picks.filter(Boolean).length + ' picked', 'mdone'); }
    if (big) G.labels(g, S, [{ at: [0, -0.02, 0.002], text: !live ? 'they come one at a time' : m.ph === 'show' ? 'word ' + (i + 1) + ' of ' + N : 'say it aloud: 97, 94, 91…', sub: Ly.nar ? '' : m.ph === 'wait' ? 'it stops you rehearsing' : live && me ? 'read each one once' : '', side: 'b', r: 8 }], { rect, avoid: av(S, Ly) });
    drawMind(S, g, Ly, live && m.ph === 'show' ? 1 : 0, live && (test || back) && !(m.ph === 'end') ? 1 : 0, !live ? 'where memory is made' : m.ph === 'show' ? 'storing the words' : m.ph === 'wait' ? 'busy with something else' : 'finding the words again');
  }
  function drawForget(S, g, Ly, live) {
    const p = S.p, G = g3(), rect = Ly.rect, day = live ? forgetDay(S) : 0, F = S.forget, keep = live ? F.at(Math.max(0.5, day * 1440)) : 1, r = S._fr || (S._fr = (() => { const q = rng(77), a = Array.from({ length: 100 }, (_, i) => [q(), i]).sort((x, y) => x[0] - y[0]), o = []; a.forEach(([, i], k) => { o[i] = k; }); return o; })()); S._cd = r.map(k => ({ st: k < Math.round(keep * 100) ? 'up' : 'down' })); const last = F.reviews.filter(v => v.t <= day * 1440).length;
    const sc = G.scene(S, 'hundred', K => { K.lab({ w: 1.6, d: 1.0, top: 'wood', turn: 0.4 }); const c = a3().cards(K, 100, { cols: 10, w: 0.034, h: 0.030, gx: 0.008, gy: 0.038, blank: true }), st = K.group({ at: [-0.31, -0.06, 0] }); K.box([0.075, 0.105, 0.02], 'plastic', { in: st, at: [0, 0, 0.010], bevel: 0.004, m: { color: '#B4483C' } }); K.box([0.068, 0.099, 0.022], 'matt', { in: st, at: [0.003, 0, 0.012], m: { color: '#FBF6E8' } }); const cv = K.box([0.078, 0.108, 0.004], 'plastic', { in: st, at: [0, 0, 0.026], bevel: 0.001, m: { color: '#C2533F' } }); void cv; const sk = K.screen(0.07, 0.05, { in: st, at: [0, 0.012, 0.0285], px: 128, lit: false }); return s => { c.set(s._cd); const n = Math.round(s.p.reviews); sk.paint(n, (x, w, h) => { x.fillStyle = '#C2533F'; x.fillRect(0, 0, w, h); x.fillStyle = '#FFF4DC'; x.textAlign = 'center'; x.font = '700 ' + h * 0.62 + 'px "IBM Plex Sans",sans-serif'; x.fillText(String(n), w / 2, h * 0.62); x.font = '600 ' + h * 0.24 + 'px "IBM Plex Sans",sans-serif'; x.fillText('reviews', w / 2, h * 0.92); }); }; }, { id: 'hund', focus: [0, 0, 0.02], radius: 0.36, env: 0.62, key: 2.2, frame: wide([[-0.35, -0.20, 0], [0.22, 0.20, 0.03]], Ly), view: { theta: -1.52, phi: 0.82 } }); G.draw(g, S, sc, { rect, bg: '#141A24' });
    const h = [-0.31, -0.08, 0.03]; G.handle(g, S, h, 'reviews', { r: 14 }); G.labels(g, S, [{ at: h, text: 'reviews: ' + Math.round(p.reviews), sub: Ly.nar ? '' : 'drag: more reviews', side: 'b', r: 18, colour: GOLD }, { at: [0.05, -0.19, 0.01], text: Math.round(keep * 100) + ' still standing', sub: Ly.nar ? '' : 'day ' + Math.floor(day) + ' of 30' + (last ? ', reviewed ' + last + '×' : ''), side: 'b', r: 10 }], { rect, avoid: av(S, Ly) }); const rv = live && F.reviews.some(v => { const d = day * 1440 - v.t; return d >= 0 && d < 1440 * 1.2; }); drawMind(S, g, Ly, live && (day < 1 || rv) ? 1 : 0, rv ? 1 : 0, rv ? 'a review: found again, made stronger' : 'each card is one memory');
  }

  /* ---------- 6 · a ball on its way ---------- */
  function drawCatch(S, g, Ly) {
    const p = S.p, G = g3(), rect = Ly.rect, live = said(S) >= 0, me = p.bwho === 'me', T = flightOf(p), b = live ? S.bl || { t: -1.1 } : { t: -1.1 }, u = clamp(b.t / T, 0, 1.12), HZ = 0.02, up = !me && p.hand === 'down' ? clamp((b.t - (T * (p.view === 'late' ? 0.4 : 0) + budget(p).total - budget(p).st[6][1])) / budget(p).st[6][1], 0, 1) : 1, hz = lerp(-0.20, -0.045, up), at = q => [0.0 - 0.32 * (1 - q) * 0.4 + 0.30 * (p.dist / 10) * (1 - q) * 0.0, p.dist * (1 - q), lerp(0.45, HZ, q) + 4 * (9.81 * T * T / 8) * q * (1 - q)], P = at(u), caught = b.shut && b.ok, over = b.done && !b.ok; const tr = []; for (let i = 1; i <= 12; i++) { const q = u - i * 0.02; if (q > 0 && u < 1) tr.push(at(q)); }
    S._bc = { x: caught ? -0.030 : P[0], y: caught ? 0.046 : P[1], z: caught ? hz + 0.074 : P[2], shut: !!b.shut, hand: [0, hz], dist: p.dist, trail: caught ? [] : tr, show: !(over && u >= 1.1) && !(p.view === 'late' && !me && u < 0.4 && live) };
    const cam = S._cc || (S._cc = Camera({ theta: -1.5708, phi: 0.07, dist: 0.50, target: [0.07, 0, 0.03], fov: 0.72 })); Object.assign(cam, { theta: -1.5708, phi: 0.07, dist: Ly.mainH ? 0.46 : 0.50, target: [Ly.mainH ? 0 : 0.085, 0, 0.04], fov: 0.72 }); const sc = G.scene(S, 'catch', K => { K.sky({}); const c = a3().catcher(K); return s => c.set(s._bc); }, { id: 'catch', focus: [0, 4, 0], radius: 5, env: 0.7, key: 2.4, light: [-0.4, -0.7, 1.2] }); G.draw(g, S, sc, { rect, bg: '#7FB4DC', cam });
    const h = [0, -0.02, hz + 0.02]; if (me && live) G.handle(g, S, h, 'grab', { r: Ly.nar ? 30 : 40, cam }); const far = [0, p.dist, 0.15]; G.handle(g, S, far, 'speed', { r: 13, cam }); const st = me ? b.t < 0 ? 'get ready…' : b.shut ? b.ok ? 'caught!' : b.off < 0 ? Math.round(-b.off * 1000) + ' ms too soon' : Math.round(b.off * 1000) + ' ms too late' : over ? 'missed it' : 'close your hand!' : live && b.done ? b.ok ? 'caught' : 'too late' : 'the hand';
    G.labels(g, S, [{ at: far, text: p.speed + ' km/h from ' + p.dist + ' m', sub: Ly.nar ? '' : 'drag: throw harder', side: 't', r: 30, colour: GOLD }, { at: h, text: st, sub: Ly.nar ? '' : me && live && b.t >= 0 && !b.shut && !over ? 'tap the ring as the ball arrives' : '', side: 'l', r: Ly.nar ? 32 : 44, colour: me && live ? GOLD : null }], { rect, avoid: av(S, Ly), cam });
    const B = budget(p), t = b.t - (p.view === 'late' ? T * 0.4 : 0); let k = -1, s0 = 0; B.st.forEach(([, d], i) => { if (t >= s0) k = i; s0 += d; }); S._sig = live && t > 0 && t < B.total ? t / B.total : 0; drawBrain(S, g, Ly, me ? 'eye, brain, hand' : live && t > 0 && t < B.total ? 'now: ' + B.st[k][0] : S._done ? 'eye, brain, hand: ' + fmtMs(B.total) : 'eye, brain, hand');
  }
  function drawStage(S, g) {
    const p = S.p, K = kit(), ctx = g.ctx; if (S._ask !== askKey(p)) setup(S); if (!K || !g3() || !a3() || !ready(S) || g.w < 160 || g.h < 160) return; const Ly = lay(g), A = Q(S); ctx.fillStyle = '#07090E'; ctx.fillRect(0, 0, g.w, g.h);
    ({ receptors: drawTouch, pathway: drawPath, processing: drawBoard, reflex: drawReflex, memory: drawMemory, together: drawCatch })[p.setup](S, g, Ly); a3().ask.pills(S, g, Ly, A); const H = headerOf(S); K.header(g, H[0], H[1]);
  }

  /* the headline: the question, then what is happening, then what was found */
  const ttl = S => ({ receptors: S.p.tmode === 'weight' ? 'Two weights, eyes shut' : 'Two points on the skin', pathway: 'From the skin to the brain', processing: 'Lamps and buttons', reflex: S.p.rx === 'knee' ? 'A tap below the knee' : 'A hand and a hot plate', memory: S.p.mexp === 'forget' ? 'A hundred words, one month' : 'A list of words', together: 'A ball on its way' })[S.p.setup];
  function headerOf(S) {
    const p = S.p, A = Q(S), k = said(S), done = !A || S._done, join = (...a) => a.filter(Boolean).join(' · '), mine = '', you = '';
    if (p.setup === 'receptors') { const T = S.touch, n = T.length, i = Math.min(n, Math.floor((S.ran || 0) / ST.TRIAL)), yes = T.filter(Boolean).length; if (k < 0) return [ttl(S), join('volunteer ' + Math.round(p.seed), n + ' tries', 'nothing touches until you answer')]; if (!done) return ['Try ' + Math.min(n, i + 1) + ' of ' + n + ': ' + T.slice(0, i).filter(Boolean).length + (p.tmode === 'weight' ? ' right so far' : ' felt as two so far'), you]; return p.tmode === 'weight' ? ['Right ' + yes + ' times in ' + n + ' (guessing gives half)', join(mine, 'to notice, ' + p.base + ' g needs about ' + (WEBER * vol(p) * p.base).toFixed(0) + ' g more: 5 in every 100')] : ['Felt as two points ' + (yes === 0 ? 'never' : yes === 1 ? 'once' : yes + ' times') + ' in ' + n + ' tries', join(mine, pTwo(p.site, p.sep, vol(p)) < 0.5 ? 'most tries, only one patch answers' : 'most tries, two patches answer')]; }
    if (p.setup === 'pathway') { const fs = STIM[p.stim], a = fs.map(f => arrival(p, f)); if (k < 0) return [ttl(S), join(p.height + ' cm tall', 'tap another ring for another place')]; if (!done) return ['On the way: ' + pathT(S).toFixed(2) + ' s', join(you, 'shown at half speed')]; return [fs.map((f, i) => FN[f][0].toUpperCase() + FN[f].slice(1) + ': ' + fmtMs(a[i])).join(' · '), join(mine, a.some(x => !isFinite(x)) ? 'too much wrapping is gone: the message dies on the way' : p.stim === 'touch' ? 'wrapped fibres are fast' : 'the ache crawls along bare fibres')]; }
    if (p.setup === 'processing') { const n = Math.round(p.n), me = p.cwho === 'me', C = me ? S.mine || [] : S.choice, m = meanOf(C.map(q => q.rt)), bad = C.filter(q => q.wrong).length; if (k < 0) return [ttl(S), me ? 'five tries make your average' : join(n + (n > 1 ? ' lamps' : ' lamp'), 'practised ' + Math.round(p.practice) + '×')]; if (!done) return [me ? 'Press as fast as you can: ' + C.length + ' of 5 done' : 'A person at the board: try ' + (((S.lp || {}).k || 0) + 1), you]; return [(me ? 'You take ' : 'They take ') + m.toFixed(2) + ' s with ' + n + (n > 1 ? ' lamps' : ' lamp') + (bad ? ', ' + bad + ' wrong' : ''), join(mine, me ? 'now change the number of lamps and try again' : n > 1 ? 'one lamp takes ' + hickRT(p, 1).toFixed(2) + ' s: the rest is choosing' : 'nothing to choose, so it is quick')]; }
    if (p.setup === 'reflex') { const T = reflexTimes(p); if (k < 0) return [ttl(S), join(p.height + ' cm tall', p.jend ? 'hands clenched tight' : '', 'it waits for your answer')]; if (!done) return ['Shown 22 times slower: ' + Math.round(rxT(S) * 1000) + ' ms', join(you, 'blue runs in, red runs out')]; return [(p.rx === 'knee' ? 'The leg kicks after ' : 'The hand pulls away after ') + fmtMs(T.reflex) + (p.cut ? '; the brain never knows' : '; you feel it after ' + fmtMs(T.felt)), join(mine, p.cut ? 'the spinal cord does it alone' : 'moving on purpose takes ' + fmtMs(T.voluntary))]; }
    if (p.setup === 'memory') {
      if (p.mexp === 'forget') { const F = S.forget, d = forgetDay(S); if (k < 0) return [ttl(S), 'they stand until you answer']; if (!done) return ['Day ' + Math.floor(d) + ': ' + Math.round(F.at(Math.max(0.5, d * 1440)) * 100) + ' of 100 left', join(you, 'most are lost in the first days')]; return ['After a month ' + Math.round(F.at(43200) * 100) + ' of 100 are left', join(mine, p.reviews > 0 ? 'each review makes the memory last longer' : p.meaning ? 'things that mean something stay longer' : 'a review or two would change this')]; }
      const L0 = S.list, N = L0.words.length, m = S.mm || {}, me = p.mwho === 'me'; if (k < 0) return [ttl(S), join(me ? p.rate + ' s for each word' : '', 'the first word waits for your answer')]; if (!done) return [m.ph === 'show' ? 'Word ' + Math.min(N, m.i + 1) + ' of ' + N : m.ph === 'wait' ? 'Count backwards in threes from 97' : m.ph === 'test' ? 'Tap every word you saw, then tap “done”' : 'What comes back?', you]; if (me) { const W = m.cards.filter((w, i) => m.picks[i] && !L0.words.includes(w)); const hit = m.cards.filter((w, i) => m.picks[i] && L0.words.includes(w)).length; return ['You remembered ' + hit + ' of 6' + (W.length ? ', and picked ' + W.length + ' never shown' : ', and picked none that were never shown'), join(mine, p.list === 'drm' ? W.includes(LURE) ? '“sleep” fits, so your brain filled it in' : '“sleep” was never there: about half of people pick it' : '', 'green: remembered', 'yellow: forgotten', W.length ? 'red: never shown' : '')]; } const f = L0.rec; return ['Many people, average: first words ' + Math.round(A.m[0] * 100) + ' %, middle ' + Math.round(A.m[1] * 100) + ' %, last ' + Math.round(A.m[2] * 100) + ' %', join(mine, 'this person: ' + f.filter(Boolean).length + ' of ' + N, p.delay > 4 ? 'counting pushed the last words out' : 'the last words are still in mind', L0.lure ? 'and “sleep”, which was never said' : '')];
    }
    const T = flightOf(p), me = p.bwho === 'me', H = S.throws || [], ok = H.filter(t => t.ok).length; if (k < 0) return [ttl(S), me ? 'it is in the air for ' + T.toFixed(2) + ' s' : 'the throw waits for your answer']; if (!done) return [me ? 'Throw ' + Math.min(5, H.length + 1) + ' of 5: ' + ok + ' caught' : 'Shown 5 times slower', you]; return me ? ['You caught ' + ok + ' of ' + H.length + '; each ball flew for ' + T.toFixed(2) + ' s', join(mine, 'you close early: the brain plans ahead from past throws')] : ['The ball takes ' + fmtMs(T) + '; seeing, deciding and moving take ' + fmtMs(budget(p).total), join(mine, 'caught about ' + Math.round(pCatch(p) * 100) + ' times in 100', p.skill > 0.7 ? 'practice makes the choice quick' : '')];
  }

  /* ============================================================
     PLOTS
     ============================================================ */
  function plot1(S, g) {
    const p = S.p, K = kit(); if (early(S) || !ready(S)) return a3().ask.hold(g);
    if (p.setup === 'processing' && p.cwho === 'me') { const C = S.mine || [], Kk = K.plotKey(g, [{ c: '#8FD4FA', label: 'your tries', dot: true }, { c: '#FF8A80', label: 'wrong button', dot: true }, { c: '#FFD66B', label: 'your average', dash: [4, 3] }]), P = g.Plot({ xmin: 0, xmax: Math.max(6, C.length + 1), ymin: 0, ymax: Math.max(1, ...C.map(q => q.rt)) * 1.1, pad: { t: Kk.t }, xlabel: 'try', ylabel: 'seconds', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => { C.forEach((q, i) => P.dot(i + 1, q.rt, 4.5, q.wrong ? '#FF8A80' : '#8FD4FA')); P.hline(meanOf(C.map(q => q.rt)), '#FFD66B', [4, 3]); }); Kk.draw(P); return; }
    if (p.setup === 'together' && p.bwho === 'me') { const C = S.throws || [], Kk = K.plotKey(g, [{ c: '#7CF0B0', label: 'caught', dot: true }, { c: '#FF8A80', label: 'missed', dot: true }]), P = g.Plot({ xmin: 0, xmax: Math.max(6, C.length + 1), ymin: -300, ymax: 300, pad: { t: Kk.t }, xlabel: 'throw', ylabel: 'ms early (−) or late (+)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(75, 'rgba(124,240,176,.5)', [3, 3]); P.hline(-75, 'rgba(124,240,176,.5)', [3, 3]); C.forEach((q, i) => P.dot(i + 1, q.off == null ? 290 : clamp(q.off * 1000, -290, 290), 4.5, q.ok ? '#7CF0B0' : '#FF8A80')); }); Kk.draw(P); return; }
    if (p.setup === 'receptors') {
      if (p.tmode === 'weight') { const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'right, % (guessing: 50)' }, { c: '#8FB4FF', label: 'your trials', dot: true }]); const P = g.Plot({ xmin: 0, xmax: Math.max(40, p.base * 0.2), ymin: 40, ymax: 100, pad: { t: Kk.t }, xlabel: 'added, g', ylabel: '%', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { const xs = []; for (let d = 0; d <= Math.max(40, p.base * 0.2); d += 0.5) xs.push(d); P.line(xs.map(d => [d, 50 + 50 * (2 * pHeavier(p.base, d, vol(p)) - 1)]), '#FFD66B', 2.4); P.hline(75, 'rgba(201,212,234,.4)', [3, 3]); P.vline(WEBER * p.base, 'rgba(201,212,234,.4)', [3, 3]); const T = S.touch; P.dot(p.added, T.filter(Boolean).length / T.length * 100, 5.5, '#8FB4FF', '#0B0F18'); }); Kk.draw(P); return; }
      const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'felt as two, % (' + SITES[p.site].name + ')' }, { c: '#8FB4FF', label: 'your trials', dot: true }]);
      const P = g.Plot({ xmin: 0, xmax: 60, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'points apart, mm', ylabel: '%', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { const xs = []; for (let d = 0; d <= 60; d += 0.25) xs.push(d); P.line(xs.map(d => [d, pTwo(p.site, d, vol(p)) * 100]), '#FFD66B', 2.4); P.hline(50, 'rgba(201,212,234,.4)', [3, 3]); const T = S.touch; P.dot(p.sep, T.filter(Boolean).length / T.length * 100, 5.5, '#8FB4FF', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'pathway') {
      const fs = STIM[p.stim], Kk = K.plotKey(g, fs.map(f => ({ c: FIBRES[f].col, label: FIBRES[f].name.split(' (')[0] })));
      const P = g.Plot({ xmin: 0, xmax: 2, ymin: 0, ymax: 1.1, pad: { t: Kk.t }, xlabel: 's after the stimulus', ylabel: 'signal at the cord', xfmt: v => v.toFixed(1), yfmt: () => '' }).frame();
      P.clip(() => fs.forEach(f => { const a = arrival(p, f); if (!isFinite(a)) return; const pts = []; for (let i = 0; i <= 400; i++) { const t = i / 200; pts.push([t, (f === 'C' ? 0.35 : 1) * Math.exp(-Math.pow((t - a) / (f === 'C' ? 0.12 : 0.012), 2))]); } P.line(pts, FIBRES[f].col, 2.2); P.tag(a, f === 'C' ? 0.42 : 1.03, fmtMs(a), FIBRES[f].col, 'left', 0); }));
      Kk.draw(P); return;
    }
    if (p.setup === 'processing') {
      const C = S.choice, m = C.reduce((u, q) => u + q.rt, 0) / C.length, Kk = K.plotKey(g, [{ c: '#8FD4FA', label: 'each trial', dot: true }, { c: '#FFD66B', label: 'mean', dash: [4, 3] }, { c: '#FF8A80', label: 'wrong button', dot: true }]);
      const P = g.Plot({ xmin: 0, xmax: C.length + 1, ymin: 0, ymax: Math.max(0.8, ...C.map(q => q.rt)) * 1.1, pad: { t: Kk.t }, xlabel: 'trial', ylabel: 's', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { C.forEach((q, i) => P.dot(i + 1, q.rt, 4, q.wrong ? '#FF8A80' : '#8FD4FA')); P.hline(m, '#FFD66B', [4, 3]); });
      Kk.draw(P); return;
    }
    if (p.setup === 'reflex') {
      const T = reflexTimes(p), Kk = K.plotKey(g, [{ c: '#9FE0B8', label: 'reflex kick (leg angle)' }, { c: '#FFB35C', label: 'kick on purpose', dash: [4, 3] }, { c: 'rgba(201,212,234,.6)', label: 'felt', dash: [2, 3] }]);
      const P = g.Plot({ xmin: 0, xmax: 0.5, ymin: 0, ymax: 40, pad: { t: Kk.t }, xlabel: 's after the tap', ylabel: 'degrees', xfmt: v => v.toFixed(1), yfmt: v => v.toFixed(0) }).frame();
      const kick = (t0, g0) => { const pts = []; for (let t = 0; t <= 0.5; t += 0.002) pts.push([t, t < t0 ? 0 : 18 * g0 * Math.sin(Math.min(Math.PI, (t - t0) / 0.15 * Math.PI))]); return pts; };
      P.clip(() => { P.line(kick(T.reflex, T.gain), '#9FE0B8', 2.4); if (isFinite(T.voluntary)) P.line(kick(T.voluntary, 1.6), '#FFB35C', 1.8, [4, 3]); if (isFinite(T.felt)) P.vline(T.felt, 'rgba(201,212,234,.6)', [2, 3]); });
      Kk.draw(P); return;
    }
    if (p.setup === 'memory') {
      if (p.mexp === 'forget') {
        const Fr = S.forget, Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'kept, with your reviews' }, { c: 'rgba(201,212,234,.5)', label: 'no reviews (Ebbinghaus)', dash: [4, 3] }, { c: '#8FB4FF', label: 'Ebbinghaus 1885', dot: true }]);
        const P = g.Plot({ xmin: 0, xmax: Math.log10(60 * 24 * 60), ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'time since learning (log)', ylabel: '% kept', xticks: [0, 1, 2, 3, 4, 5], xfmt: v => ['1 min', '10 min', '1.7 h', '17 h', '7 d', '69 d'][Math.round(v)], yfmt: v => v.toFixed(0) }).frame();
        P.clip(() => { const xs = []; for (let l = 0; l <= Math.log10(60 * 24 * 60); l += 0.02) xs.push(l); P.line(xs.map(l => [l, ebb(Math.pow(10, l) / (p.meaning ? MEANING : 1)) * 100]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); P.line(xs.map(l => [l, Fr.at(Math.pow(10, l)) * 100]), '#FFD66B', 2.4); [[20, 58.2], [60, 44.2], [526, 35.8], [1440, 33.7], [2880, 27.8], [8640, 25.4], [44640, 21.1]].forEach(q => P.dot(Math.log10(q[0]), q[1], 3.5, '#8FB4FF')); });
        Kk.draw(P); return;
      }
      if (p.mwho === 'me') { const m = S.mm || {}, W = S.list.words, own = (m.cards || []).map((w, i) => [W.indexOf(w), !!m.picks[i]]).filter(q => q[0] >= 0), fin = m.ph === 'end', Kk = K.plotKey(g, [{ c: '#8FE8B4', label: 'you remembered it', box: true }, { c: '#F2C46A', label: 'you forgot it', box: true }]); const P = g.Plot({ xmin: 0.5, xmax: W.length + 0.5, ymin: 0, ymax: 1.25, pad: { t: Kk.t }, xlabel: 'place of the word in the list', ylabel: '', xfmt: v => v.toFixed(0), yfmt: () => '' }).frame(); P.clip(() => { if (fin) own.forEach(([k, on]) => { P.bar(k + 1, 1, 0.32, 0, on ? '#8FE8B4' : '#F2C46A'); P.tag(k + 1, 1.08, W[k], '#C9D4EA', 'center', 0); }); }); Kk.draw(P); return; }
      const L0 = S.list, N = L0.words.length, Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'expected' }, { c: '#8FB4FF', label: 'this person', dot: true }, { c: 'rgba(201,212,234,.5)', label: 'after 30 s of counting', dash: [4, 3] }]);
      const P = g.Plot({ xmin: 0.5, xmax: N + 0.5, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'position in the list', ylabel: '% recalled', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { const d30 = Object.assign({}, p, { delay: 30 }); P.line(L0.words.map((_, i) => [i + 1, pRecall(d30, i, N) * 100]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); P.line(L0.words.map((_, i) => [i + 1, pRecall(p, i, N) * 100]), '#FFD66B', 2.4); L0.rec.forEach((r, i) => P.dot(i + 1, r ? 100 : 0, 3.5, r ? '#9FE0B8' : '#FF8A80')); });
      Kk.draw(P); return;
    }
    const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'your stages' }, { c: '#8FD4FA', label: 'ball’s flight', dash: [4, 3] }]);
    const sp = []; for (let v = 10; v <= 160; v += 2) sp.push(v);
    const P = g.Plot({ xmin: 10, xmax: 160, ymin: 0, ymax: 1.5, pad: { t: Kk.t }, xlabel: 'throw, km/h', ylabel: 's', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
    P.clip(() => { P.hline(budget(p).total, '#FFD66B', [0, 0]); P.line(sp.map(v => [v, p.dist / (v / 3.6) * (p.view === 'late' ? 0.6 : 1)]), '#8FD4FA', 2.2, [4, 3]); P.dot(p.speed, flightOf(p) * (p.view === 'late' ? 0.6 : 1), 5.5, '#8FD4FA', '#0B0F18'); });
    Kk.draw(P);
  }
  function plot2(S, g) {
    const p = S.p, K = kit(); if (early(S) || !ready(S)) return a3().ask.hold(g);
    if (p.setup === 'receptors') {
      const ks = Object.keys(SITES), Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'two-point threshold, mm', box: true }, { c: '#8FD4FA', label: 'fields per cm² (right, ÷10)', dot: true }]);
      const P = g.Plot({ xmin: -0.6, xmax: ks.length - 0.4, ymin: 0, ymax: 50, pad: { t: Kk.t }, xticks: ks.map((_, i) => i), xfmt: i => (ks[Math.round(i)] || ''), ylabel: 'mm', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => ks.forEach((k, i) => { P.bar(i, SITES[k].T, 0.3, 0, k === p.site ? '#FFD66B' : 'rgba(255,214,107,.4)'); P.dot(i, Math.min(49, density(k) / 10), 4.5, '#8FD4FA'); }));
      Kk.draw(P); return;
    }
    if (p.setup === 'pathway') {
      const Kk = K.plotKey(g, Object.keys(FIBRES).map(f => ({ c: FIBRES[f].col, label: FIBRES[f].name.split(' (')[0] })));
      const P = g.Plot({ xmin: 15, xmax: 37, ymin: 0, ymax: 2.5, pad: { t: Kk.t }, xlabel: 'limb temperature, °C', ylabel: 's to the brain', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { Object.keys(FIBRES).forEach(f => { const pts = []; for (let T = 15; T <= 37; T += 0.5) pts.push([T, Math.min(2.5, arrival(Object.assign({}, p, { limbT: T }), f))]); P.line(pts, FIBRES[f].col, 2); }); P.vline(p.limbT, 'rgba(201,212,234,.5)', [3, 3]); });
      Kk.draw(P); return;
    }
    if (p.setup === 'processing') {
      const me = p.cwho === 'me', C = me ? S.mine || [] : S.choice, Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'most people, buttons mixed' }, { c: 'rgba(201,212,234,.5)', label: 'each button below its lamp', dash: [4, 3] }, { c: '#8FB4FF', label: me ? 'your average' : 'this person', dot: true }]), top = Math.max(1, C.length ? meanOf(C.map(q => q.rt)) * 1.15 : 0);
      const P = g.Plot({ xmin: 0.5, xmax: 10.5, ymin: 0, ymax: top, pad: { t: Kk.t }, xlabel: 'number of lamps', ylabel: 'seconds', xticks: [1, 2, 4, 6, 8, 10], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame();
      P.clip(() => { const ns = []; for (let n = 1; n <= 10; n++) ns.push(n); P.line(ns.map(n => [n, hickRT(Object.assign({}, p, { compat: false, practice: 1 }), n)]), '#FFD66B', 2.4); P.line(ns.map(n => [n, hickRT(Object.assign({}, p, { compat: true }), n)]), 'rgba(201,212,234,.5)', 1.3, [4, 3]); if (C.length) P.dot(Math.round(p.n), meanOf(C.map(q => q.rt)), 5.5, '#8FB4FF', '#0B0F18'); });
      Kk.draw(P); return;
    }
    if (p.setup === 'reflex') {
      const Kk = K.plotKey(g, [{ c: '#9FE0B8', label: 'reflex' }, { c: 'rgba(201,212,234,.6)', label: 'felt' }, { c: '#FFB35C', label: 'on purpose' }]);
      const P = g.Plot({ xmin: 120, xmax: 200, ymin: 0, ymax: 0.4, pad: { t: Kk.t }, xlabel: 'height, cm', ylabel: 's', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(2) }).frame();
      P.clip(() => { const hs = []; for (let h = 120; h <= 200; h += 2) hs.push(h); P.line(hs.map(h => [h, reflexTimes(Object.assign({}, p, { height: h })).reflex]), '#9FE0B8', 2.4); if (!p.cut) { P.line(hs.map(h => [h, reflexTimes(Object.assign({}, p, { height: h })).felt]), 'rgba(201,212,234,.6)', 1.6); P.line(hs.map(h => [h, reflexTimes(Object.assign({}, p, { height: h })).voluntary]), '#FFB35C', 2); } P.vline(p.height, 'rgba(201,212,234,.4)', [3, 3]); });
      Kk.draw(P); return;
    }
    if (p.setup === 'memory') {
      if (p.mexp === 'forget') { const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'kept after 30 days, %' }]); const P = g.Plot({ xmin: 0, xmax: 5, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'reviews', ylabel: '%', xticks: [0, 1, 2, 3, 4, 5], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { for (let k = 0; k <= 5; k++) { const v = forgetRun(Object.assign({}, p, { reviews: k })).at(30 * 24 * 60) * 100; P.bar(k, v, 0.3, 0, k === Math.round(p.reviews) ? '#FFD66B' : 'rgba(255,214,107,.4)'); } }); Kk.draw(P); return; }
      const Kk = K.plotKey(g, [{ c: '#FF8A80', label: 'the lure “sleep”', box: true }, { c: '#9FE0B8', label: 'words really on the list', box: true }]);
      const P = g.Plot({ xmin: -0.6, xmax: 1.6, ymin: 0, ymax: 100, pad: { t: Kk.t }, xticks: [0, 1], xfmt: i => ['list words (mean)', 'never shown: “sleep”'][Math.round(i)] || '', ylabel: '% recalled', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { const N = Math.round(p.N), m = Array.from({ length: N }, (_, i) => pRecall(p, i, N)).reduce((u, v) => u + v, 0) / N; P.bar(0, m * 100, 0.3, 0, '#9FE0B8'); P.bar(1, p.list === 'drm' ? LURE_P * 100 : 0, 0.3, 0, '#FF8A80'); });
      Kk.draw(P); return;
    }
    const Kk = K.plotKey(g, [{ c: '#FFD66B', label: 'your practice' }, { c: 'rgba(201,212,234,.5)', label: 'beginner · expert', dash: [4, 3] }]);
    const sp = []; for (let v = 10; v <= 160; v += 2) sp.push(v);
    const P = g.Plot({ xmin: 10, xmax: 160, ymin: 0, ymax: 105, pad: { t: Kk.t }, xlabel: 'throw, km/h', ylabel: '% caught', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { [0, 1].forEach(s => P.line(sp.map(v => [v, pCatch(Object.assign({}, p, { speed: v, skill: s })) * 100]), 'rgba(201,212,234,.5)', 1.3, [4, 3])); P.line(sp.map(v => [v, pCatch(Object.assign({}, p, { speed: v })) * 100]), '#FFD66B', 2.4); P.dot(p.speed, pCatch(p) * 100, 5.5, '#FFD66B', '#0B0F18'); });
    Kk.draw(P);
  }

  /* ============================================================
     READOUTS, EQUATION
     ============================================================ */
  function readouts(S) {
    const p = S.p; if (!ready(S)) return [];
    const A = Q(S), k = !A || S._done || S._free, h = v => k ? v : '?', live = said(S) >= 0 || !A;
    if (p.setup === 'receptors') { const T = S.touch, n = T.length, i = live ? Math.min(n, Math.floor((S.ran || 0) / ST.TRIAL)) : 0, yes = T.slice(0, i).filter(Boolean).length; return p.tmode === 'weight' ? [
      { label: 'First, then second', value: p.base + ', ' + (p.base + p.added), unit: 'g', hint: p.added + ' g more' },
      { label: 'Right so far', value: String(yes), unit: 'of ' + n, flag: 'accent', hint: 'guessing gives about half' },
      { label: 'Smallest step noticed', value: h((WEBER * vol(p) * p.base).toFixed(1)), unit: k ? 'g' : '', hint: k ? 'about 5 in every 100' : 'predict first' },
      { label: 'Messages from the skin', value: h(firing(p.base / 20, false, 0).toFixed(0)), unit: k ? 'a second' : '', hint: 'for the first weight' },
      { label: 'Volunteer', value: String(Math.round(p.seed)), hint: 'of 9: people differ' }] : [
      { label: 'Points apart', value: String(p.sep), unit: 'mm', hint: 'on ' + WHERE[p.site] },
      { label: 'Felt as two so far', value: String(yes), unit: 'of ' + n, flag: 'accent', hint: 'try ' + i },
      { label: 'Feels two from', value: h((SITES[p.site].T * vol(p)).toFixed(1)), unit: k ? 'mm' : '', hint: k ? 'half the time or more' : 'predict first' },
      { label: 'Receptor to receptor', value: h(fieldSpacing(p.site).toFixed(1)), unit: k ? 'mm' : '', hint: 'the closer, the finer the touch' },
      { label: 'Receptors', value: h(dens(p.site)), unit: k ? 'on each cm²' : '', hint: k ? 'fingertip: ' + dens('finger') : '' },
      { label: 'Volunteer', value: String(Math.round(p.seed)), hint: 'of 9: people differ' }]; }
    if (p.setup === 'pathway') { const t = live ? pathT(S) : 0; return [{ label: 'Clock', value: Math.min(t, slowest(p) + 0.2).toFixed(2), unit: 's', hint: 'shown at half speed' }].concat(STIM[p.stim].map(f => ({ label: FN[f][0].toUpperCase() + FN[f].slice(1), value: live && t >= arrival(p, f) || k ? fmtMs(arrival(p, f)) : live && t > 0 ? 'coming' : '?', flag: f === 'C' ? 'warn' : 'accent', hint: 'to reach the brain' })), [{ label: 'The road', value: ((ROUTE[p.from].limb + ROUTE[p.from].cord) * p.height / 170).toFixed(2), unit: 'm', hint: 'in a body ' + p.height + ' cm tall' }, { label: 'Limb', value: String(p.limbT), unit: '°C', hint: p.limbT < 33 ? 'cooled' : 'warm' }, { label: 'Nerve wrapping', value: String(100 - p.demy), unit: '%', flag: p.demy ? 'warn' : '', hint: p.demy ? 'the rest is lost' : 'all there' }]); }
    if (p.setup === 'processing') { const me = p.cwho === 'me', C = me ? S.mine || [] : live ? S.choice.slice(0, (S.lp || {}).k || 0) : [], n = Math.round(p.n), v = C.map(q => q.rt); return [
      { label: 'Lamps', value: String(n), hint: p.compat || n < 2 ? 'button below its lamp' : 'buttons mixed up' },
      { label: 'Last try', value: v.length ? v[v.length - 1].toFixed(2) : '—', unit: v.length ? 's' : '', hint: me ? 'your own finger' : 'try ' + v.length + ' of ' + S.choice.length },
      { label: 'Average so far', value: v.length ? meanOf(v).toFixed(2) : '—', unit: v.length ? 's' : '', flag: 'accent', hint: me ? v.length < 5 ? 'five tries make a fair test' : v.length + ' tries' : '' },
      { label: 'Wrong buttons', value: String(C.filter(q => q.wrong).length), unit: 'of ' + C.length, hint: '' },
      { label: 'A typical person', value: h(hickRT(p, n).toFixed(2)), unit: k ? 's' : '', hint: 'practised ' + Math.round(p.practice) + '×' },
      { label: 'With one lamp', value: h(hickRT(p, 1).toFixed(2)), unit: k ? 's' : '', hint: 'nothing to choose' }]; }
    if (p.setup === 'reflex') { const T = reflexTimes(p); return [
      { label: 'Clock', value: String(live ? Math.round(Math.min(rxT(S), p.cut ? T.reflex + 0.15 : T.voluntary + 0.18) * 1000) : 0), unit: 'ms', hint: 'shown 22 times slower' },
      { label: p.rx === 'knee' ? 'The leg kicks' : 'The hand pulls away', value: h(fmtMs(T.reflex)), flag: 'accent', hint: k ? 'the spinal cord answers' : 'predict first' },
      { label: 'You feel it', value: h(fmtMs(T.felt)), hint: p.cut ? 'the road to the brain is cut' : 'when the brain gets it' },
      { label: 'Moving on purpose', value: h(fmtMs(T.voluntary)), hint: 'through the brain and back' },
      { label: p.rx === 'knee' ? 'Size of the kick' : 'The elbow bends by', value: h(((p.rx === 'knee' ? 18 : 18 * 1.18) * T.gain).toFixed(0)), unit: k ? '°' : '', hint: p.rx !== 'knee' ? 'the hand jerks back' : p.jend ? 'hands clenched tight' : 'hands loose' },
      { label: 'Height', value: String(p.height), unit: 'cm', hint: 'taller, longer nerves' }]; }
    if (p.setup === 'memory') { if (p.mexp === 'forget') { const F = S.forget, d = live ? forgetDay(S) : 0; return [
      { label: 'Day', value: String(Math.floor(d)), unit: 'of 30', hint: 'the first days pass slowly' },
      { label: 'Still remembered', value: String(live ? Math.round(F.at(Math.max(0.5, d * 1440)) * 100) : 100), unit: 'of 100', flag: 'accent', hint: p.meaning ? 'words of a poem' : 'made-up words' },
      { label: 'After 1 day', value: h(String(Math.round(F.at(1440) * 100))), hint: k ? 'of 100' : 'predict first' },
      { label: 'After 30 days', value: h(String(Math.round(F.at(43200) * 100))), hint: k ? 'of 100' : 'predict first' },
      { label: 'Reviews', value: String(Math.round(p.reviews)), hint: p.reviews > 0 ? p.gap + ' hours apart' : 'none' }]; }
      const L0 = S.list, N = L0.words.length, m = S.mm || {}, me = p.mwho === 'me', base = [{ label: 'Words', value: String(N), hint: p.list === 'drm' ? 'all on one theme' : 'nothing in common' }, { label: 'Each word stays', value: String(p.rate), unit: 's', hint: me ? 'on the card' : 'spoken' }, { label: 'Counting backwards', value: String(p.delay), unit: 's', hint: 'before the test' }]; return me ? base.concat([{ label: 'Right', value: h(String(m.right)), unit: k ? 'of 12' : '', flag: 'accent', hint: k ? '' : 'your own memory' }, { label: 'Picked', value: String((m.picks || []).filter(Boolean).length), hint: 'cards so far' }, { label: 'Word list', value: String(Math.round(p.seed)), hint: 'change it for new cards' }]) : base.concat([{ label: 'Recalled', value: h(String(L0.rec.filter(Boolean).length)), unit: k ? 'of ' + N : '', flag: 'accent', hint: 'volunteer ' + Math.round(p.seed) }, { label: 'Of the first 3', value: h(String(L0.rec.slice(0, 3).filter(Boolean).length)), hint: k ? 'said over and over' : '' }, { label: 'Of the last 3', value: h(String(L0.rec.slice(-3).filter(Boolean).length)), hint: k ? p.delay > 4 ? 'pushed out by counting' : 'still in mind' : '' }]); }
    const B = budget(p), T = flightOf(p), me = p.bwho === 'me', H = S.throws || []; return [
      { label: 'In the air', value: T.toFixed(2), unit: 's', hint: p.dist + ' m at ' + p.speed + ' km/h' }].concat(me ? [{ label: 'Caught', value: String(H.filter(t => t.ok).length), unit: 'of ' + H.length, flag: 'accent', hint: 'five throws make a fair test' }, { label: 'Last throw', value: H.length ? H[H.length - 1].off == null ? 'no tap' : Math.abs(H[H.length - 1].off * 1000).toFixed(0) : '—', unit: H.length && H[H.length - 1].off != null ? 'ms' : '', hint: H.length && H[H.length - 1].off != null ? H[H.length - 1].off < 0 ? 'too early' : 'too late' : '' }, { label: 'Close within', value: '75', unit: 'ms', hint: 'of the ball’s arrival' }] : [
      { label: 'Eye, brain and hand', value: h(fmtMs(B.total)), flag: 'accent', hint: 'hand ' + (p.hand === 'ready' ? 'up and ready' : 'at the side') }, { label: 'Time to spare', value: h(String(Math.round((T * (p.view === 'late' ? 0.6 : 1) - B.total) * 1000))), unit: k ? 'ms' : '', hint: p.view === 'late' ? 'seen only late' : 'seen all the way' }, { label: 'Judging and deciding', value: h(String(Math.round((B.st[2][1] + B.st[3][1]) * 1000))), unit: k ? 'ms' : '', hint: 'practice ' + Math.round(p.skill * 100) + ' %' + (p.distract ? ', distracted' : '') }, { label: 'Caught', value: h(String(Math.round(pCatch(p) * 100))), unit: k ? 'in 100' : '', hint: '' }]);
  }
  function equation(S) {
    const p = S.p, E = early(S) || !ready(S) ? a3().ask.blank(L.E) : L.E;
    if (p.setup === 'receptors') return p.tmode === 'weight' ? E.frac('Δ' + E.v('I'), E.v('I')) + ' ' + E.op('=') + ' ' + E.v('k') + ' ' + E.op('≈') + ' 0.05  →  Δ' + E.v('I') + ' ' + E.op('=') + ' 0.05 × ' + E.n(p.base, 'g') + ' ' + E.op('=') + ' ' + E.n((WEBER * p.base).toFixed(1), 'g') : 'two points feel like two when they fall on different receptive fields: threshold ' + E.op('≈') + ' 1.6 × spacing ' + E.op('=') + ' 1.6 × ' + E.n(fieldSpacing(p.site).toFixed(1), 'mm') + ' ' + E.op('=') + ' ' + E.n(SITES[p.site].T, 'mm');
    if (p.setup === 'pathway') return E.v('t') + ' ' + E.op('=') + ' ' + E.frac(E.v('L'), E.v('v')) + ' + synapses:  ' + STIM[p.stim].map(f => FN[f] + ' ' + E.n(fmtMs(arrival(p, f)), '')).join(',  ');
    if (p.setup === 'processing') return E.v('RT') + ' ' + E.op('=') + ' ' + E.v('a') + ' + ' + E.v('b') + ' log₂(' + E.v('n') + ' + 1) ' + E.op('=') + ' 0.20 + ' + (hickRT(p, 1) - HICK.a).toFixed(3) + ' × ' + Math.log2(Math.round(p.n) + 1).toFixed(2) + ' ' + E.op('=') + ' ' + E.n(hickRT(p, Math.round(p.n)).toFixed(3), 's');
    if (p.setup === 'reflex') { const T = reflexTimes(p); return E.v('t') + E.sub('reflex') + ' ' + E.op('=') + ' ' + E.frac(E.v('L') + E.sub('in'), E.v('v')) + ' + synapse + ' + E.frac(E.v('L') + E.sub('out'), E.v('v')) + ' + muscle ' + E.op('=') + ' ' + E.n(fmtMs(T.reflex), '') + '   ·   voluntary adds the brain: ' + E.n(fmtMs(T.voluntary), ''); }
    if (p.setup === 'memory') return p.mexp === 'forget' ? E.v('b') + ' ' + E.op('=') + ' ' + E.frac('1.84', '(log ' + E.v('t') + ')<sup>1.25</sup> + 1.84') + '   (Ebbinghaus 1885, ' + E.v('t') + ' in minutes) ' + E.op('→') + ' ' + E.n(Math.round(S.forget.at(1440) * 100), '%') + ' after a day' : E.v('P') + '(' + E.v('i') + ') ' + E.op('=') + ' asymptote + primacy·' + E.v('e') + '<sup>−i/2.2</sup> + recency·' + E.v('e') + '<sup>−(N−i)/1.8</sup>·' + E.v('e') + '<sup>−delay/10 s</sup>';
    return E.v('t') + E.sub('flight') + ' ' + E.op('=') + ' ' + E.frac(E.v('d'), E.v('v')) + ' ' + E.op('=') + ' ' + E.frac(E.n(p.dist, 'm'), E.n((p.speed / 3.6).toFixed(1), 'm/s')) + ' ' + E.op('=') + ' ' + E.n(fmtMs(flightOf(p)), '') + ' ' + (early(S) ? E.op('?') : flightOf(p) * (p.view === 'late' ? 0.6 : 1) > budget(p).total ? E.op('>') : E.op('<')) + ' stages ' + E.n(fmtMs(budget(p).total), '');
  }
  const EQ_NOTE = S => {
    if (early(S) || !ready(S)) return a3() ? a3().ask.NOTE : '';
    const p = S.p;
    if (p.setup === 'receptors') return 'A receptor only tells the brain “something here”. Two points feel like two only if they excite different receptors, so the fingertip, crowded with them, resolves 2–3 mm and the back about 4 cm. Weber: the brain compares by ratio, so the difference you notice grows with what you already hold.';
    if (p.setup === 'pathway') return 'Every signal is the same kind of impulse; what differs is the fibre. Thick myelinated fibres carry touch at ~50 m/s; thin ones carry the sharp first pain at ~15 m/s; bare C fibres bring the dull second pain at ~1 m/s — up to a second later from the toe. Cold and lost myelin slow them all.';
    if (p.setup === 'processing') return 'Each doubling of the choices adds the same time (one bit, ~150 ms): the brain is narrowing down possibilities. A button right under its light, or a lot of practice, makes the choice nearly free.';
    if (p.setup === 'reflex') return 'A reflex goes receptor → sensory neuron → spinal cord → motor neuron → muscle and never waits for the brain. The brain hears about it afterwards. Cut the cord above and the reflex still works — the person just does not feel it, and cannot kick on purpose.';
    if (p.setup === 'memory') return 'Memory is rebuilt each time, not played back. First words get rehearsed most; the last are still in mind unless a delay pushes them out; words that fit a theme can be “remembered” although they were never there. Forgetting is steep at first, then slow — and every review after some forgetting makes a memory last longer.';
    return 'Catching joins everything: receptors in the eye, nerves to the brain, a choice made faster by memory of past throws, signals down the cord to the arm. The ball does not wait: what can be caught is set by the slowest link.';
  };

  /* ============================================================
     DRAGGING
     ============================================================ */
  function onPointer() { return false; }
  function onDrag(S, e) {
    const p = S.p, id = e.id, st = e.phase === 'start', G = g3(), NEXT = { finger: 'palm', palm: 'forearm', forearm: 'back', back: 'lip', lip: 'finger' };
    if (id.indexOf('btn-') === 0) { if (st) press(S, +id.slice(4)); return; }
    if (id.indexOf('card-') === 0) { if (st && S.mm && S.mm.ph === 'test') { const i = +id.slice(5); S.mm.picks[i] = !S.mm.picks[i]; } return; }
    if (id.indexOf('from-') === 0) { if (st) p.from = id.slice(5); return; }
    if (id === 'mdone') { if (st) memDone(S); return; }
    if (id === 'grab') { if (st) grab(S); return; }
    if (id === 'site') { if (st) p.site = NEXT[p.site]; return; }
    if (id === 'tap') { if (st && !wait(S)) S.rxr = 0; return; }
    if (id === 'cut') { if (st) { p.cut = !p.cut; } return; }
    if (id === 'sep' && S._sepK) { S._sp = clamp((st || S._sp == null ? p.sep : S._sp) + 20 * e.dx / S._sepK, 0.5, 60); p.sep = Math.round(S._sp * 2) / 2; }
    else if (id === 'added') { S._ad = clamp((st || S._ad == null ? p.added : S._ad) + e.dy * 0.5, 0, 200); p.added = Math.round(S._ad); }
    else if (id === 'n') { S._nn = clamp((st || S._nn == null ? p.n : S._nn) + (e.dx - e.dy) * 0.05, 1, 10); p.n = Math.round(S._nn); }
    else if (id === 'reviews') { S._rv = clamp((st || S._rv == null ? p.reviews : S._rv) - e.dy * 0.04, 0, 5); p.reviews = Math.round(S._rv); }
    else if (id === 'speed') { S._vs = clamp((st || S._vs == null ? p.speed : S._vs) + (e.dx - e.dy) * 0.5, 10, 160); p.speed = Math.round(S._vs); }
  }

  /* ============================================================
     REGISTRATION
     ============================================================ */
  const R_ = true;
  L.register({
    id: 'g6b-senses',
    grade: 6, unit: '6B', topics: ['B6'],
    subject: 'biology',
    name: 'Stimulus, Signal, Response, Memory',
    chapter: 'Cells, Bodies and Senses',
    exams: ['NGSS MS-LS1-8', 'CAST'],
    weight: 'Senses',
    is3D: true,
    autoplay: true,
    bloom: 0.06,
    stageHint: 'Drag or tap the gold rings',
    lede: 'Find how fine your <b>touch</b> is with a two-point caliper, and how much weight you must add before you notice. Race touch, sharp pain and dull pain up a leg at their real <b>speeds</b>. ' +
      'Time a <b>choice</b> as the options double. Tap a knee and see a <b>reflex</b> beat the brain. Learn a list and watch <b>memory</b> keep, lose — and invent. Then catch a ball and add up every stage.',

    params: preset({}),
    presets: [
      { name: 'Two points 3 mm apart on a fingertip', params: preset({ site: 'finger', sep: 3 }) },
      { name: 'The same 3 mm on the forearm', params: preset({ site: 'forearm', sep: 3 }) },
      { name: '10 g added to 50 g', params: preset({ tmode: 'weight', base: 50, added: 10 }) },
      { name: '10 g added to 1 kg', params: preset({ tmode: 'weight', base: 1000, added: 10 }) },
      { name: 'Prick a toe', params: preset({ setup: 'pathway', from: 'toe', stim: 'prick' }) },
      { name: 'A cold foot at 20 °C', params: preset({ setup: 'pathway', from: 'toe', stim: 'prick', limbT: 20 }) },
      { name: 'A nerve’s wrapping damaged', params: preset({ setup: 'pathway', from: 'toe', stim: 'touch', demy: 60 }) },
      { name: 'One lamp: your turn', params: preset({ setup: 'processing', n: 1 }) },
      { name: 'Eight lamps: your turn', params: preset({ setup: 'processing', n: 8 }) },
      { name: 'Eight lamps, a person with buttons in order', params: preset({ setup: 'processing', n: 8, compat: true, cwho: 'them' }) },
      { name: 'Knee jerk', params: preset({ setup: 'reflex', rx: 'knee' }) },
      { name: 'The spinal cord cut', params: preset({ setup: 'reflex', rx: 'knee', cut: true }) },
      { name: 'Hand on a hot plate', params: preset({ setup: 'reflex', rx: 'withdraw' }) },
      { name: 'Fifteen words: your turn', params: preset({ setup: 'memory', mexp: 'list', delay: 0 }) },
      { name: 'A person counts backwards for 30 s first', params: preset({ setup: 'memory', mexp: 'list', delay: 30, mwho: 'them' }) },
      { name: 'Fifteen words on one theme: your turn', params: preset({ setup: 'memory', mexp: 'list', list: 'drm' }) },
      { name: 'A hundred words, no reviews', params: preset({ setup: 'memory', mexp: 'forget', reviews: 0 }) },
      { name: 'Three reviews a day apart', params: preset({ setup: 'memory', mexp: 'forget', reviews: 3, gap: 24 }) },
      { name: 'A gentle throw: your turn', params: preset({ setup: 'together', speed: 30 }) },
      { name: 'A cricket ball: 130 km/h', params: preset({ setup: 'together', bwho: 'them', speed: 130, dist: 18 }) },
      { name: '110 km/h from 7 m', params: preset({ setup: 'together', bwho: 'them', speed: 110, dist: 7 }) },
      { name: 'Same throw, hand at your side, distracted', params: preset({ setup: 'together', bwho: 'them', speed: 110, dist: 7, hand: 'down', distract: true }) },
      { name: 'Same throw, seen only late, but expert', params: preset({ setup: 'together', bwho: 'them', speed: 110, dist: 7, view: 'late', skill: 1 }) },
      { name: 'Two points 40 mm apart on the back', params: preset({ site: 'back', sep: 40 }) },
      { name: 'Upper lip at 6 mm', params: preset({ site: 'lip', sep: 6 }) },
      { name: 'Meaningful verse, reviewed once', params: preset({ setup: 'memory', mexp: 'forget', meaning: true, reviews: 1, gap: 24 }) }
    ],

    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Investigation', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'The touch test', when: is('receptors'), items: [
        { key: 'tmode', type: 'select', label: 'Test', restructure: R_, rebuild: true, options: [{ value: 'twopoint', label: 'two-point caliper' }, { value: 'weight', label: 'weights (Weber)' }] },
        { key: 'site', type: 'select', label: 'Where', restructure: R_, when: S => S.p.tmode !== 'weight', options: Object.keys(SITES).map(k => ({ value: k, label: SITES[k].name })) },
        { key: 'sep', label: 'Caliper points apart', min: 0.5, max: 60, step: 0.5, unit: 'mm', restructure: R_, when: S => S.p.tmode !== 'weight' },
        { key: 'base', label: 'First weight', min: 20, max: 1000, step: 10, unit: 'g', restructure: R_, when: S => S.p.tmode === 'weight' },
        { key: 'added', label: 'Added to the second', min: 0, max: 200, step: 1, unit: 'g', restructure: R_, when: S => S.p.tmode === 'weight' },
        { key: 'trials', label: 'Trials', min: 10, max: 40, step: 1, restructure: R_ },
        { key: 'seed', label: 'Another volunteer', min: 1, max: 9, step: 1, restructure: R_ }] },
      { group: 'The signal', when: is('pathway'), items: [
        { key: 'stim', type: 'select', label: 'Stimulus', restructure: R_, options: [{ value: 'touch', label: 'light touch' }, { value: 'prick', label: 'pin prick' }, { value: 'heat', label: 'hot probe' }] },
        { key: 'from', type: 'select', label: 'On the', restructure: R_, options: Object.keys(ROUTE).map(k => ({ value: k, label: ROUTE[k].name })) },
        { key: 'height', label: 'Height', min: 120, max: 200, step: 1, unit: 'cm', restructure: R_ },
        { key: 'limbT', label: 'Limb temperature', min: 15, max: 37, step: 0.5, unit: '°C', restructure: R_ },
        { key: 'demy', label: 'Myelin lost', min: 0, max: 90, step: 5, unit: '%', restructure: R_ }] },
      { group: 'The choice', when: is('processing'), items: [
        { key: 'cwho', type: 'select', label: 'Who presses', restructure: R_, options: [{ value: 'me', label: 'you' }, { value: 'them', label: 'a volunteer' }] },
        { key: 'n', label: 'Lamps and buttons', min: 1, max: 10, step: 1, restructure: R_ },
        { key: 'compat', type: 'toggle', label: 'Button right below its lamp', restructure: R_ },
        { key: 'practice', label: 'Practice sessions', min: 1, max: 10, step: 1, restructure: R_, when: S => S.p.cwho === 'them' },
        { key: 'ctrials', label: 'Tries', min: 10, max: 40, step: 1, restructure: R_, when: S => S.p.cwho === 'them' }] },
      { group: 'The reflex', when: is('reflex'), items: [
        { key: 'rx', type: 'select', label: 'Reflex', restructure: R_, options: [{ value: 'knee', label: 'knee jerk' }, { value: 'withdraw', label: 'withdrawal from heat' }] },
        { key: 'height', label: 'Height', min: 120, max: 200, step: 1, unit: 'cm', restructure: R_ },
        { key: 'jend', type: 'toggle', label: 'Clench the hands', restructure: R_ },
        { key: 'cut', type: 'toggle', label: 'Spinal cord cut above', restructure: R_ }] },
      { group: 'The memory test', when: is('memory'), items: [
        { key: 'mexp', type: 'select', label: 'Test', restructure: R_, rebuild: true, options: [{ value: 'list', label: 'learn a list' }, { value: 'forget', label: 'forgetting over weeks' }] },
        { key: 'mwho', type: 'select', label: 'Who remembers', restructure: R_, when: S => S.p.mexp === 'list', options: [{ value: 'me', label: 'you' }, { value: 'them', label: 'a volunteer' }] },
        { key: 'list', type: 'select', label: 'List', restructure: R_, when: S => S.p.mexp === 'list', options: [{ value: 'random', label: 'unrelated words' }, { value: 'drm', label: 'words about sleep' }] },
        { key: 'N', label: 'Words', min: 8, max: 30, step: 1, restructure: R_, when: S => S.p.mexp === 'list' },
        { key: 'rate', label: 'Seconds per word', min: 0.5, max: 4, step: 0.5, unit: 's', restructure: R_, when: S => S.p.mexp === 'list' },
        { key: 'delay', label: 'Counting backwards before recall', min: 0, max: 30, step: 1, unit: 's', restructure: R_, when: S => S.p.mexp === 'list' },
        { key: 'reviews', label: 'Reviews', min: 0, max: 5, step: 1, restructure: R_, when: S => S.p.mexp === 'forget' },
        { key: 'gap', label: 'Hours between reviews', min: 1, max: 96, step: 1, unit: 'h', restructure: R_, when: S => S.p.mexp === 'forget' && S.p.reviews > 0 },
        { key: 'meaning', type: 'toggle', label: 'Meaningful material (not nonsense)', restructure: R_, when: S => S.p.mexp === 'forget' },
        { key: 'seed', label: 'Another volunteer', min: 1, max: 9, step: 1, restructure: R_, when: S => S.p.mexp === 'list' }] },
      { group: 'The throw', when: is('together'), items: [
        { key: 'bwho', type: 'select', label: 'Who catches', restructure: R_, options: [{ value: 'me', label: 'you' }, { value: 'them', label: 'a player' }] },
        { key: 'speed', label: 'Throw (slower ones fall short)', min: 20, max: 160, step: 1, unit: 'km/h', restructure: R_ },
        { key: 'dist', label: 'Distance', min: 3, max: 20, step: 0.5, unit: 'm', restructure: R_ },
        { key: 'skill', label: 'Practice (memory of past throws)', min: 0, max: 1, step: 0.05, restructure: R_, fmt: v => Math.round(v * 100) + ' %', when: S => S.p.bwho === 'them' },
        { key: 'distract', type: 'toggle', label: 'Distracted', restructure: R_, when: S => S.p.bwho === 'them' },
        { key: 'view', type: 'select', label: 'You see', restructure: R_, options: [{ value: 'all', label: 'the whole flight' }, { value: 'late', label: 'only the last 60 %' }], when: S => S.p.bwho === 'them' },
        { key: 'hand', type: 'select', label: 'Hand', restructure: R_, options: [{ value: 'ready', label: 'up and ready' }, { value: 'down', label: 'at your side' }], when: S => S.p.bwho === 'them' }] }
    ],

    setup, step, drawStage, onPointer, onDrag,
    plots: [
      { title: S => ({ receptors: S.p.tmode === 'weight' ? 'Telling the heavier one' : 'One point or two: the psychometric curve', pathway: 'What reaches the spinal cord, and when', processing: 'Each trial’s reaction time', reflex: 'The leg after the tap', memory: S.p.mexp === 'forget' ? 'The forgetting curve' : 'Recall by position in the list', together: 'The ball’s flight against your stages' })[S.p.setup], draw: plot1 },
      { title: S => ({ receptors: 'Thresholds and receptor density, site by site', pathway: 'Arrival against limb temperature', processing: 'More lamps, more time', reflex: 'Times against body size', memory: S.p.mexp === 'forget' ? 'Kept after 30 days, by number of reviews' : 'Words recalled — and one that was never there', together: 'Chance of a catch against speed' })[S.p.setup], draw: plot2 }
    ],
    readouts,
    equation,
    eqNote: EQ_NOTE,
predict: typeof window !== 'undefined' && window.A3_6B ? window.A3_6B.ask.predict(SETUPS.map(o => o.value), { Q, why: S => S._done ? headerOf(S)[1] : '', now: S => { const p = S.p, m = S.mm || {}; return p.setup === 'processing' && p.cwho === 'me' ? 'Press the button with the lamp’s number: ' + Math.min(5, (S.mine || []).length) + ' of 5 done.' : p.setup === 'memory' && p.mexp === 'list' && p.mwho === 'me' ? m.ph === 'test' ? 'Tap every word you saw, then “done”.' : 'Read each word once.' : p.setup === 'together' && p.bwho === 'me' ? 'Tap the gold ring as the ball arrives: ' + Math.min(5, (S.throws || []).length) + ' of 5 throws.' : ''; } }) : null,
    plain: S => !ready(S) ? '' : ({ receptors: 'two touches feel like two only if they land on different receptors; the nearer the receptors, the finer the touch', pathway: 'time = length of the road ÷ speed of the fibre; wrapped fibres are fast, bare ones slow', processing: 'time to answer = time for the nerves + time to choose; more choices, more choosing', reflex: 'a reflex turns round in the spinal cord, so it is over before the brain hears of it', memory: 'a memory is stored, fades, and is built again each time; going over it makes it last', together: 'you catch it if seeing + deciding + moving takes less time than the ball' })[S.p.setup],

    problems: [
      { source: 'CAST pattern · analysing data', params: preset({ tmode: 'weight', base: 400, added: 10 }),
        q: 'Weber found the smallest change in a lifted weight a person notices is about 5 % of the weight. Holding 400 g, what is the smallest extra weight they will notice?',
        predict: { label: 'Just-noticeable difference', unit: 'g', tol: 0.02 },
        measure: S => WEBER * S.p.base,
        working: '5 % of 400 g = <b>20 g</b>. On 50 g, just 2.5 g would do — the brain compares by ratio, not by difference.' },
      { source: 'CAST pattern · using mathematics', params: preset({ setup: 'pathway', from: 'toe', stim: 'prick', height: 170, limbT: 37 }),
        q: 'Dull pain travels in C fibres at about 1 m/s. From the big toe to the brain is about 1.45 m. Roughly how long after stubbing the toe does the dull pain arrive?',
        predict: { label: 'Dull pain arrives', unit: 's', tol: 0.03 },
        measure: S => arrival(S.p, 'C'),
        working: 't = 1.45 m ÷ 1 m/s ≈ <b>1.45 s</b> — while the sharp first pain (Aδ, 15 m/s) arrived after about a tenth of a second.' },
      { source: 'CAST pattern · developing a model', params: preset({ setup: 'processing', n: 7, compat: false, practice: 1 }),
        q: 'Hick’s law: RT = 0.20 s + 0.15 s × log₂(n + 1). With 7 lights and buttons, what is the reaction time?',
        predict: { label: 'Reaction time', unit: 's', tol: 0.01 },
        measure: S => hickRT(S.p, Math.round(S.p.n)),
        working: 'log₂ 8 = 3 bits: 0.20 + 0.15 × 3 = <b>0.65 s</b> — three times the single-light 0.35 s.' },
      { source: 'CAST pattern · cause and effect', params: preset({ setup: 'reflex', rx: 'knee', height: 170 }),
        q: 'In a knee jerk the signal runs about 0.55 m to the spinal cord and 0.55 m back at 80 m/s, crosses one synapse (0.7 ms), and the muscle takes ~9 ms to start. What is the reflex time?',
        predict: { label: 'Reflex latency', unit: 'ms', tol: 0.04 },
        measure: S => reflexTimes(S.p).reflex * 1000,
        working: '1.1 m ÷ 80 m/s = 13.75 ms, + 0.7 + 9 ≈ <b>23 ms</b>. A kick on purpose takes ~0.2 s: the reflex never waits for the brain.' },
      { source: 'CAST pattern · analysing data', params: preset({ setup: 'together', speed: 60, dist: 10, skill: 0.3, distract: false, view: 'all', hand: 'ready' }),
        q: 'A ball is thrown at 90 km/h from 10 m. How long is it in the air? Then drag the thrower to 90 km/h and see.',
        predict: { label: 'Flight time', unit: 's', tol: 0.01 },
        measure: S => flightOf(Object.assign({}, S.p, { speed: 90 })),
        working: '90 km/h = 25 m/s; 10 ÷ 25 = <b>0.40 s</b> — just enough for a practised catcher’s ~0.3 s of stages.' },
      { source: 'CAST pattern · analysing data', params: preset({ setup: 'memory', mexp: 'forget', reviews: 0 }),
        q: 'Someone learns 100 new words and never looks at them again. A day later about 30 % are left. How many words have been forgotten?',
        predict: { label: 'Words forgotten', unit: 'words', tol: 0.03 },
        measure: S => 100 * (1 - forgetRun(S.p).at(1440)),
        working: '30 % of 100 is 30 words left, so 100 − 30 = <b>70</b> are forgotten. Most of them go in the first hour; a review the next day slows the loss.' }
    ],

    walkthrough: [
      { title: 'Where is touch finest?', ask: 'Put two points 3 mm apart on a fingertip, then on the forearm. One point or two?', reveal: '<b>Two on the fingertip, one on the forearm.</b> The fingertip has ~40 receptive fields per cm²; the forearm under 1. Two points feel like two only if they fall on different receptors.', params: preset({ site: 'forearm', sep: 3 }) },
      { title: 'Weber’s law', ask: 'Add 10 g to 50 g, then to 1 kg. Can you tell in both cases?', reveal: '<b>Only with 50 g.</b> The difference you notice is ~5 % of what you hold: 2.5 g on 50 g, 50 g on 1 kg.', params: preset({ tmode: 'weight', base: 1000, added: 10 }) },
      { title: 'First pain, second pain', ask: 'Stub your toe. Why does the ache come after the sharp pain?', reveal: '<b>Two kinds of fibre.</b> Thin myelinated Aδ fibres bring the sharp pain in ~0.1 s; bare C fibres bring the dull ache at 1 m/s — about 1.4 s from the toe.', params: preset({ setup: 'pathway', from: 'toe', stim: 'prick' }) },
      { title: 'Choosing takes time', ask: 'Go from 1 light to 8. How much slower are you?', reveal: '<b>About a third of a second slower</b> — 0.35 s → 0.68 s. Each doubling of the choices adds ~150 ms: the time goes into deciding, not into the nerves.', params: preset({ setup: 'processing', n: 8 }) },
      { title: 'Does a reflex go through the brain?', ask: 'Cut the spinal cord above the knee’s nerves and tap the knee. Does it kick?', reveal: '<b>Yes — even harder.</b> The arc runs receptor → spinal cord → muscle. The brain only hears about it later, and cannot now send a kick of its own.', params: preset({ setup: 'reflex', rx: 'knee', cut: true }) },
      { title: 'Is memory a recording?', ask: 'Learn the 15 words about sleep and then tap the cards you saw. Was “sleep” on the list?', reveal: '<b>No, but nearly half of people say it was.</b> Memory fills in what fits the theme.', params: preset({ setup: 'memory', mexp: 'list', list: 'drm' }) },
      { title: 'Can you catch it?', ask: 'A cricket ball at 130 km/h from 18 m. Is there time?', reveal: '<b>Yes.</b> 0.50 s of flight against ~0.28 s of stages. Now try 110 km/h from 7 m: 0.23 s. A beginner almost always misses. An expert remembers past throws, decides faster, and catches it far more often.', params: preset({ setup: 'together', speed: 130, dist: 18 }) }
    ],

    quiz: [
      { q: 'Two caliper points 5 mm apart feel like one point on the back because', options: ['both press inside the same receptive field', 'the back has no receptors', 'the brain ignores the back', 'skin on the back is thicker'], answer: 0, why: 'Receptors on the back are ~25 mm apart; both points excite the same one.' },
      { q: 'You feel a stubbed toe as a sharp pain and then a dull ache because', options: ['the toe sends two separate injuries', 'the brain repeats the message', 'the signals travel in fibres of different speeds', 'the ache comes from the heart'], answer: 2, why: 'Aδ fibres (~15 m/s) then C fibres (~1 m/s).' },
      { q: 'In the knee-jerk reflex, the signal goes', options: ['to the brain and back', 'only along the skin', 'through the heart', 'to the spinal cord and straight back to the muscle'], answer: 3, why: 'One synapse in the spinal cord. Cut the cord above and it still works.' },
      { q: 'With more choices to pick from, reaction time', options: ['stays the same', 'rises by about the same amount each time the choices double', 'falls', 'doubles each time one choice is added'], answer: 1, why: 'Hick’s law: time ∝ log₂(choices + 1).' },
      { q: 'Remembering a word that was never on a list shows that memory', options: ['is a perfect recording', 'stores only the first word', 'is rebuilt from meaning, not replayed', 'cannot hold words'], answer: 2, why: 'The DRM effect: the theme “sleep” is filled in.' }
    ],

    notes: '<p><b>Receptors</b> turn a stimulus into nerve impulses; each kind answers one stimulus (touch, pressure, vibration, heat, pain) and each covers a small patch of skin. The more receptors, the finer the sense.</p>' +
      '<p><b>Signals</b> travel along sensory neurons to the spinal cord and brain at speeds set by the fibre: up to ~100 m/s in thick myelinated fibres, ~1 m/s in bare ones.</p>' +
      '<p><b>The brain processes</b> the signal, decides, and sends a response down motor neurons to muscles. Deciding takes most of the time.</p>' +
      '<p><b>Reflexes</b> are automatic responses that go through the spinal cord without waiting for the brain; voluntary responses go through the brain and are slower.</p>' +
      '<p><b>Memory</b> stores information so it can change later responses; it fades fast and then slowly, is strengthened by spaced practice, and is rebuilt each time it is recalled.</p>' +
      '<div class="pyq"><em>Misconception to catch</em> “Reflexes pass through the brain”, “the hand does the feeling”, and “memory is a recording”. Reflexes are answered in the spinal cord; the hand only detects — feeling happens in the brain; and memory rebuilds, sometimes adding what was never there.</div>'
  });

  L.models = L.models || {};
  L.models['g6b-senses'] = { SITES, VOL, vol, fieldSpacing, density, pTwo, pHeavier, WEBER, touchTrials, firing, FIBRES, ROUTE, arrival, STIM, HICK, hickRT, choiceTrials, REFLEX, reflexTimes, pRecall, listRun, LURE_P, ebb, forgetRun, budget, flightOf, pCatch, BASE: () => preset({}) };
})(window.InsightLab);
