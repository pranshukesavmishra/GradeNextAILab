  /* ============================================================
     THE LAB — set-ups, settings, the clock
     ============================================================ */
  const f0 = v => (+v).toLocaleString('en', { maximumFractionDigits: 0 });
  const SETUPS = [
    { value: 'roles', label: 'It looks like a flower', teaches: ['D2.1'] },
    { value: 'web', label: 'Who holds up the forest?', teaches: ['D2.2'] },
    { value: 'levels', label: 'What level is your dinner?', teaches: ['D2.3'] },
    { value: 'ten', label: 'Where 100 units go', teaches: ['D2.4'] },
    { value: 'pyramid', label: 'How 4 grams feed 21', teaches: ['D2.5'] }
  ];
  const BASE = { setup: 'roles', kind: 'anemone', light: 1, food: false, bacteria: true, stars: false, otters: false, urchins: true, years: 3, cords: 'all', who: 'you', m_you: 2, m_whale: 0, m_otter: 0, m_salmon: 0, sun: true, animal: 'caterpillar', leaf: 100, view: 'chamber', nestDays: 16, place: 'channel', show: 'grams', days: 365 };
  const preset = o => Object.assign({}, BASE, o);
  const NAMES = { seaweed: 'red seaweed', kelp: 'piece of kelp', anemone: 'clump of strawberry anemones', urchin: 'purple urchin', dead: 'heap of chopped dead kelp' }, FOODN = { anemone: 'krill', urchin: 'krill and kelp crumbs' };
  const EATER = { you: 'you', whale: 'blue whale', otter: 'sea otter', salmon: 'salmon' };
  const rolesP = p => ({ kind: p.kind, light: p.light, food: p.food, bacteria: p.bacteria }), webP = p => ({ stars: p.stars, otters: p.otters, urchins: p.urchins, kelp: true });
  const levelsP = p => ({ who: p.who, meal: p['m_' + p.who], meals: { you: p.m_you, whale: p.m_whale, otter: p.m_otter, salmon: p.m_salmon }, sun: p.sun }), tenP = p => ({ animal: p.animal, leaf: p.leaf, view: p.view }), pyrP = p => ({ place: p.place, show: p.show, days: p.days });
  const a_ = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w;

  /* ---------------- predictions: the answer is worked out from the settings ---------------- */
  const sayCare = p => (p.light > 0 ? (p.light >= .99 ? 'full light' : f0(p.light * 100) + ' % light') : 'no light') + ', clean sea water' + (p.kind === 'dead' ? (p.bacteria ? ' <b>with</b> bacteria' : ' <b>without</b> bacteria') : p.food ? ', and <b>food every day</b>' : ', and <b>nothing to eat</b>');
  function rolesWhy(p) {
    const r = rolesAnswer(rolesP(p)), k = ROLES.kinds[p.kind], m = rolesMassAt(rolesP(p), 30).toFixed(0);
    if (p.kind === 'dead') return p.bacteria ? 'Bacteria are decomposers. They feed on dead things, and only ' + m + ' g of the 50 g is left.' : 'Nothing was there to break it down. Dead things do not simply vanish: decomposers take them apart.';
    if (k.role === 'producer') return r === 'up' ? '50 g → ' + m + ' g. It ate nothing. A producer builds its own food from light, water and dissolved carbon dioxide.' : r === 'down' ? '50 g → ' + m + ' g. A producer needs light. In the dark it lives on what it has stored, and shrinks.' : 'It got just enough light to replace what it uses to stay alive.';
    return r === 'down' ? '50 g → ' + m + ' g. ' + (p.kind === 'anemone' ? 'It looks like a flower, but it is an animal: a consumer. ' : '') + 'Light does not feed it. It must eat.' : 'It ate, and only part of what it ate became new body. Consumers get their food from other living things.';
  }
  const gone = p => ['stars', 'otters', 'urchins'].filter(k => !p[k]), gn = { stars: 'sea stars', otters: 'sea otters', urchins: 'urchins' };
  const webAsk = p => { const G1 = gone(p); return (p.stars && p.otters && p.urchins ? 'Nothing is taken out of the bay. ' : 'This bay has <b>no ' + G1.map(k => gn[k]).join('</b> and <b>no ') + '</b>. ' + (p.stars ? '' : 'A disease killed the stars, and stars never ate kelp. ')) + 'After ' + p.years + (p.years === 1 ? ' year' : ' years') + ' the kelp forest is…'; };
  function webWhy(p) {
    const r = webAfter(webP(p), p.years), a = webAnswer(webP(p), p.years), n = f0(r.kelp0) + ' → ' + f0(r.kelp) + ' kelp plants. ';
    if (!p.urchins) return n + 'Nobody grazes the kelp down. But the otters and stars have lost most of their food.'; if (a === 'gone') return n + 'Nothing was left to eat the urchins. They went from ' + f0(r.urchins0) + ' to ' + f0(r.urchins) + ' and ate the forest. The stars never touched the kelp, yet it needed them.';
    if (!p.stars && p.otters) return n + 'One urchin-eater was left. The forest stands where the otters dive. A web with two paths can hold when one breaks.'; if (p.stars && !p.otters) return n + 'The stars still ate urchins, and that was enough. A second path held the web together.'; return n + 'With both urchin-eaters at work the forest keeps its size.';
  }
  const topOpts = [{ v: 'whale', label: 'Blue whale, 100 tonnes' }, { v: 'otter', label: 'Sea otter, 25 kg' }, { v: 'salmon', label: 'Salmon, 10 kg' }, { v: 'tie', label: 'Two or more share the top' }];
  const mealOf = (p, w) => { const L = lvLadder(w, p['m_' + w]); return L[L.length - 2].name; };
  const levelsAns = p => { const q = levelsAnswer(levelsP(p)); return q.id === 'same' ? 'tie' : q.id; };
  const tenOpts = p => [{ v: 'all', label: 'All 100' }, { v: 'half', label: 'About 50' }, { v: 'seventeen', label: 'About 17' }, { v: 'none', label: 'Almost none, or it shrinks' }];
  function tenWhy(p) { const q = tenGrains(tenP(p)), w = p.animal === 'chickadee' ? 'bird' : 'caterpillar'; if (!p.leaf) return 'It ate nothing, and still it burned its own body to stay alive.'; return 'Of 100: ' + q.droppings + ' left in droppings, ' + q.warmth + ' left as warmth, ' + q.growth + ' stayed as ' + w + '.' + (q.fromBody > 0 ? ' It also burned some of its own body: it ate too little to stay alive on.' : p.animal === 'chickadee' ? ' A bird burns most of its food to keep warm.' : ' Nothing was destroyed: the trays add up to 100.'); }
  const pyrSay = p => p.show === 'energy' ? 'energy' : 'grams';
  function pyrAsk(p) {
    const n = p.place === 'springs' ? 'Silver Springs, Florida' : 'the English Channel', L = pyrLevels(pyrP(p), 0), an = L.slice(1).reduce((s, l) => s + l.stand, 0), pl = p.place === 'springs' ? 'plants' : 'algae';
    return 'One square metre of ' + n + '. Today its animals weigh <b>' + (an >= 30 ? f0(an) : f0(an)) + ' g</b> and its ' + pl + ' <b>' + f0(L[0].stand) + ' g</b>. ' + (p.show === 'energy' ? 'Now count only the energy each one takes in over <b>' + p.days + ' days</b>.' : 'Now add everything each one grows in <b>' + p.days + ' days</b>.') + ' Which pile is bigger?';
  }
  function pyrWhy(p) { const T = pyrTotals(pyrP(p), p.days), a = pyramidAnswer(pyrP(p)), u = p.show === 'energy' ? ' food Calories' : ' g', c = pyrCrossDay(p.place), s = 'Producers ' + f0(T.algae) + u + ', animals ' + f0(T.animals) + u + '. '; return p.show !== 'energy' && p.place !== 'springs' ? s + (a === 'animals' ? 'Too few days: the algae have not caught up yet.' : a === 'same' ? 'About now the algae catch up.' : 'The algae are few but grow very fast, and are eaten almost as fast. They passed the animals after about ' + f0(c) + ' days.') : s + 'Each step up gets less, so the pile gets narrower.'; }
  const PREDICT = {
    roles: { ask: S => a_(NAMES[S.p.kind])[0].toUpperCase() + a_(NAMES[S.p.kind]).slice(1) + ', 50 g, goes into the dome. It gets ' + sayCare(S.p) + '. After 30 days its mass has…', options: [{ v: 'up', label: 'Gone up' }, { v: 'same', label: 'Stayed about the same' }, { v: 'down', label: 'Gone down' }], answer: S => rolesAnswer(rolesP(S.p)), done: S => S.v.done, why: S => rolesWhy(S.p) },
    web: { ask: S => webAsk(S.p), options: [{ v: 'thicker', label: 'Thicker' }, { v: 'same', label: 'About the same' }, { v: 'thinner', label: 'Thinner, but standing' }, { v: 'gone', label: 'Almost gone' }], answer: S => webAnswer(webP(S.p), S.p.years), done: S => S.v.done, why: S => webWhy(S.p) },
    levels: { ask: S => 'A blue whale eats <b>' + mealOf(S.p, 'whale') + '</b>, a sea otter eats <b>' + mealOf(S.p, 'otter') + '</b>, a salmon eats <b>' + mealOf(S.p, 'salmon') + '</b>. Which of the three feeds the most steps away from sunlight?', options: topOpts, answer: S => levelsAns(S.p), about: S => [S.p.sun].join(), done: S => S.v.done, why: S => { const q = levelsAnswer(levelsP(S.p)).levels; return 'Whale: level ' + q.whale + '. Otter: level ' + q.otter + '. Salmon: level ' + q.salmon + '. Size does not matter. Your level is one more than the level of what you eat.'; } },
    ten: { ask: S => S.p.view === 'nest' ? 'Two chickadees feed five chicks for 16 days, almost only with caterpillars. About how many caterpillars is that in all?' : (S.p.animal === 'chickadee' ? 'A grown chickadee eats caterpillars worth <b>' : 'A caterpillar eats leaf worth <b>') + S.p.leaf + ' units</b> of energy in a day. Out of every 100 units it eats, about how many stay as new ' + (S.p.animal === 'chickadee' ? 'bird' : 'caterpillar') + '?', options: S => S.p.view === 'nest' ? [{ v: 'a', label: 'About 80' }, { v: 'b', label: 'About 800' }, { v: 'c', label: 'About 8,000' }] : tenOpts(S.p), answer: S => S.p.view === 'nest' ? 'c' : tenAnswer(tenP(S.p)), done: S => S.v.done, why: S => S.p.view === 'nest' ? 'Each chick is fed again and again all day: ' + f0(nestEaten(16)) + ' in this run, and 6,000 to 9,000 by one estimate. So little passes on at each step that five small birds need a hill of caterpillars.' : tenWhy(S.p) },
    pyramid: { ask: S => pyrAsk(S.p), options: S => [{ v: 'animals', label: 'The animals' }, { v: 'algae', label: S.p.place === 'springs' ? 'The plants' : 'The algae' }, { v: 'same', label: 'About the same' }], answer: S => pyramidAnswer(pyrP(S.p)), done: S => S.v.done, why: S => pyrWhy(S.p) }
  };

  /* ---------------- the clock ---------------- */
  const HOME = { roles: [.20, 4.2], web: [.16, 5], levels: [.10, 5.4], ten: [.22, 1.6], pyramid: [.15, 4] };
  function sortGrains(p) { const q = tenGrains(tenP(p)), go = [], left = [q.droppings, q.warmth, q.growth], n = left.slice(), c = [0, 0, 0]; for (let i = 0; i < 100; i++) { let b = 0, bv = -1; for (let k = 0; k < 3; k++) { const w = n[k] ? left[k] / n[k] : 0; if (left[k] > 0 && w > bv + 1e-9) { bv = w; b = k; } } go.push({ tray: b, slot: c[b]++ }); left[b]--; } return { q, go }; }
  function setup(S) {
    const p = S.p, H = HOME[p.setup]; S.ta = 0; S.ts = 0; S.carry = null; S.pull = null;
    if (p.setup !== 'roles' || !S.log) S.log = S.log || {};
    if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -Math.PI / 2, phi: H[0], dist: H[1], target: [0, 0, .5], fov: .50 }); S.cam.minDist = H[1] * .15; S.cam.maxDist = H[1] * 3; S.camFor = p.setup; }
    if (!S.cords || S.cordsFor !== p.cords) { S.cords = {}; S.cordsFor = p.cords; if (p.cords === 'all') webLinks({}).forEach(l => { S.cords[l.join('>')] = 1; }); }
    if (p.setup === 'roles') S.R = rolesNew(rolesP(p)); if (p.setup === 'web') { S.W = webNew(webP(p)); S.rows = [webRead(S.W, webP(p))]; } if (p.setup === 'levels') S.L = levelsNew(levelsP(p)); if (p.setup === 'ten') { S.X = tenNew(tenP(p)); S.sorted = sortGrains(p); } if (p.setup === 'pyramid') S.Y = pyramidNew(pyrP(p));
    S.v = view(S);
  }
  const LV_T = 1.9, lvLong = p => Math.max(...['you', 'whale', 'otter', 'salmon'].map(w => lvLadder(w, p['m_' + w]).length)), lvEnd = p => LV_T * lvLong(p) + 2.2;
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'roles') { rolesStep(S.R, rolesP(p), dt * 2.5); S.ts = S.R.t; if (S.ts >= 30) { const m = S.R.m; S.log[p.kind] = '50 g → ' + f0(m) + ' g last time'; } }
    if (p.setup === 'web') { const w = Math.min(p.years - S.W.t, dt * .19); if (w > 0) { webStep(S.W, webP(p), w); if (S.W.t - S.rows[S.rows.length - 1].t > .04 || S.W.t >= p.years) S.rows.push(webRead(S.W, webP(p))); } S.ts = S.W.t; }
    if (p.setup === 'levels') { S.ts = Math.min(lvEnd(p), S.ts + dt); if (S.ts >= lvEnd(p) || !p.sun) levelsStep(S.L, levelsP(p), dt * 30); }
    if (p.setup === 'ten') { if (p.view === 'nest') { tenStep(S.X, tenP(p), Math.min(dt * 1.1, Math.max(0, p.nestDays - S.X.nestDay))); S.ts = S.X.nestDay; } else { S.ts = Math.min(1, S.ts + dt / 15); tenStep(S.X, tenP(p), Math.max(0, S.ts - S.X.t)); } }
    if (p.setup === 'pyramid') { pyramidStep(S.Y, pyrP(p), dt * Math.max(4, p.days / 15)); S.ts = S.Y.t; }
    S.v = view(S);
  }
  function view(S) {
    const p = S.p;
    if (p.setup === 'roles') {
      const m = S.R.m, day = S.R.t, done = day >= 30, k = ROLES.kinds[p.kind], n = NAMES[p.kind], v = { mass: m, day, done, name: n, eats: k.eats > 0, foodName: FOODN[p.kind] || '' }, g = m - 50, word = p.kind === 'dead' ? 'decomposers' : k.role;
      v.head = day < .01 ? 'A ' + n.replace(/^clump/, 'clump') + ', 50 g, in a clear dome on the sea floor' : done ? 'After 30 days: 50 g → ' + m.toFixed(0) + ' g. ' + (p.kind === 'dead' ? (p.bacteria ? 'Decomposers have been at work' : 'Without decomposers it has hardly changed') : g > 2.5 ? (k.role === 'producer' ? 'It made its own food from light: a producer' : 'It ate and grew: a consumer') : g < -2.5 ? (k.role === 'producer' ? 'Without enough light a producer shrinks' : 'Light does not feed it: a consumer must eat') : 'It held its mass') : 'Day ' + f0(day) + ': ' + m.toFixed(1) + ' g' + (Math.abs(g) < .3 ? '' : g > 0 ? ', and gaining' : ', and losing'); void word;
      v.sub = 'floor of a kelp forest, Monterey Bay, California · mass with its own water · small rates are estimates'; return v;
    }
    if (p.setup === 'web') {
      const r = webRead(S.W, webP(p)), t = S.W.t, done = t >= p.years - 1e-9, v = Object.assign({}, r, { done, day: t, out: r.outShare, alive: { kelp: r.kelp > .5, urchins: p.urchins && r.urchins > .5, stars: p.stars, otters: p.otters, snails: true, crabs: true }, count: { kelp: f0(r.kelp) + ' plants', urchins: f0(r.urchins) + ' counted', stars: p.stars ? f0(r.stars) + ' in view' : '', otters: p.otters ? f0(r.otters) + ' in view' : '' } });
      const c = r.kelp / r.kelp0; v.head = t < .01 ? 'A forest of ' + f0(r.kelp) + ' kelp plants, with ' + f0(r.urchins) + ' urchins in the cracks of the rock' : (done ? 'After ' + p.years + (p.years === 1 ? ' year: ' : ' years: ') : 'Year ' + t.toFixed(1) + ': ') + f0(r.kelp) + ' kelp plants, ' + f0(r.urchins) + ' urchins' + (c < .1 ? '. The forest is gone' : c < .93 && r.outShare > .3 ? '. Urchins are out of their cracks, eating' : done && c > 1.07 ? '. The forest is thicker' : '');
      v.sub = 'a model bay in Monterey, not a map · kelp and urchins on 20 square metres of reef · one otter drawn stands for 90'; return v;
    }
    if (p.setup === 'levels') {
      const t = S.ts, W = ['you', 'whale', 'otter', 'salmon'], n = W.map(w => lvLadder(w, p['m_' + w]).length), prog = clamp(t / LV_T, 0, 5), long = lvLong(p), settle = clamp((t - LV_T * long) / 1.6, 0, 1), done = t >= lvEnd(p), gd = levelsGoneDays(levelsP(p));
      const v = { t, levels: n, shown: n.map(m => Math.min(m, prog + .3)), settle: settle * settle * (3 - 2 * settle), lamp: clamp(prog / long, 0, 1) * (long - 1) / 4, done, sun: p.sun, left: S.L.left, dark: p.sun ? 0 : S.L.t, gone: gd }; const hi = Math.max(...n), who = W.filter((w, i) => n[i] === hi).map(w => EATER[w]);
      if (!p.sun) { const L = lvLadder(p.who, p['m_' + p.who]), e = S.L.left.filter(x => x <= 0).length; v.head = e === 0 ? 'The Sun is gone. ' + L[0].name[0].toUpperCase() + L[0].name.slice(1) + ' can make no more food' : e >= L.length ? 'Day ' + f0(S.L.t) + ' of dark: the whole ladder under “' + EATER[p.who] + '” is empty' : 'Day ' + f0(S.L.t) + ' of dark: ' + e + (e === 1 ? ' step is' : ' steps are') + ' empty, from the bottom up'; }
      else v.head = t < .05 ? 'Four eaters on a pier. What did each one’s food eat?' : done ? 'Each ladder stands on sunlight. Highest: ' + who.join(' and ') + ', level ' + hi : settle > 0 ? 'Now stand every ladder on level 1, where the sunlight goes in' : 'Going down: what did it eat, and what did that eat?';
      v.sub = 'one meal shown for each; real animals eat a mixture · every kind drawn at its own scale'; return v;
    }
    if (p.setup === 'ten') {
      if (p.view === 'nest') { const d = S.X.nestDay, c = nestEaten(d); return { day: d, cats: c, done: d >= p.nestDays - 1e-6, head: d < .02 ? 'Five chicks have hatched. The caterpillar tray is empty' : 'Day ' + f0(d) + ': the chicks have eaten ' + f0(c) + ' caterpillars', sub: 'one caterpillar drawn for each one eaten · 390 to 570 a day is an estimate for one brood · chicks and nest drawn large' }; }
      const { q, go } = S.sorted, sort = S.ts, count = [0, 0, 0]; if (p.leaf > 0) go.forEach((b, i) => { if (clamp((sort - i / 100 * .86) / .14, 0, 1) >= 1) count[b.tray]++; }); const done = S.ts >= 1, w = p.animal === 'chickadee' ? 'chickadee' : 'caterpillar', v = { grains: q, go, sort, count, eaten: tenRates(tenP(p)).eaten, body: S.X.body, fromBody: q.fromBody || (p.leaf ? 0 : 20), done, unit: q.unit };
      v.head = !p.leaf ? (done ? 'It ate nothing and burned ' + f0(100 - S.X.body) + ' units of its own body to stay alive' : 'No food today. The ' + w + ' must still stay alive') : S.ts < .005 ? 'The food holds 100 grains of energy. Where will they go?' : done ? 'Of 100: ' + q.droppings + ' left in droppings, ' + q.warmth + ' left as warmth, ' + q.growth + ' became ' + w + (q.fromBody ? ', and it lost some of its own body' : '') : 'So far: droppings ' + count[0] + ', warmth ' + count[1] + ', new body ' + count[2];
      v.sub = '100 grains stand for all the energy in one day’s food (' + f0(v.eaten) + ' units) · one grain is ' + (q.unit ? q.unit.toFixed(2).replace(/\.?0+$/, '') : '0') + (q.unit === 1 ? ' unit' : ' units'); return v;
    }
    const t = S.Y.t, P1 = pyrP(p), L = pyrLevels(P1, t), en = p.show === 'energy', U = unitOf_(p), T = pyrTotals(P1, t), done = t >= p.days - 1e-6, v = { t, done, totals: T, unit: U, slabs: L.map(l => { const q = en ? l.energy : l.grams; return { id: l.id, name: l.name, level: l.level, amount: q, n: q / U, said: (q >= 20 ? f0(q) : q.toFixed(1)) + (en ? ' Cal' : ' g') }; }) };
    const d = T.algae - T.animals, pr = p.place === 'springs' ? 'plants' : 'algae'; v.head = (t < .5 ? 'Today' : (t >= 364.5 ? 'After a year' : 'After ' + f0(t) + ' days')) + ': ' + (en && t < .5 ? 'no energy counted yet' : pr + ' ' + f0(T.algae) + (en ? ' Calories' : ' g') + ', all the animals ' + f0(T.animals) + (en ? ' Calories' : ' g') + (en ? '' : Math.abs(d) <= .1 * Math.max(T.algae, T.animals) ? '. The two are level' : d < 0 ? '. The pile stands upside down' : '. The pile stands like a pyramid'));
    v.sub = (p.place === 'springs' ? 'Silver Springs, Florida' : 'the English Channel') + ', under one square metre · one cube is ' + U + (en ? ' food Calories' : U === 1 ? ' gram' : ' grams') + ' · ' + (en ? 'energy taken in or grown since you started the clock' : 'what is there today, plus all that has grown since'); return v;
  }
  const unitOf_ = p => p.show === 'energy' ? (p.place === 'springs' ? 100 : 5) : p.place === 'springs' ? 20 : 1;

  function onDrag(S, e) {
    const p = S.p, set = (k, v) => { if (p[k] !== v) { p[k] = v; setup(S); } }, id = e.id;
    if (id.slice(0, 2) === 'k_') { const k = id.slice(2), D = DOME; if (e.phase === 'end') { const c = G3().at(S, [D.x, D.y, D.z + .15]), moved = S.carry && S.carry.far; S.carry = null; if (Math.hypot(e.x - c.x, e.y - c.y) < c.s * .5 || !moved) set('kind', k); } else { const i = WHO.findIndex(w => w.k === k), a = under(S, e.x, e.y, [D.sx(i), D.sy, D.sz + .07]); if (e.phase === 'start') S.pull0 = [e.x, e.y]; S.carry = { k, at: [a[0], a[1], a[2] - .07], far: Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 12 || (S.carry && S.carry.far) }; } return; }
    if (id.slice(0, 2) === 'w_') {
      const k = id.slice(2); if (e.phase === 'end') {
        const far = S.pull && S.pull.far, up = S.pull && S.pull.at[2] > BAY.top + .16; S.pull = null; if (LIFT.includes(k) && !p[k]) { set(k, true); return; } if (!far) return; if (up && LIFT.includes(k)) { set(k, false); return; }
        let best = null, bd = 60; Object.keys(NODES).forEach(n => { if (n === k) return; const q = G3().at(S, NODES[n].at), d = Math.hypot(q.x - e.x, q.y - e.y); if (d < bd) { bd = d; best = n; } }); if (!best) return; const ok = webLinks({}).some(l => l[0] === k && l[1] === best); if (ok) { const c = k + '>' + best; if (S.cords[c]) delete S.cords[c]; else S.cords[c] = 1; S.note = null; } else S.note = { t: S.ta, a: k, b: best }; return;
      }
      if (e.phase === 'start') S.pull0 = [e.x, e.y]; S.pull = { from: NODES[k].at, at: under(S, e.x, e.y, NODES[k].at), far: Math.hypot(e.x - S.pull0[0], e.y - S.pull0[1]) > 14 }; return;
    }
    if (e.phase !== 'move') return;
    if (id === 'light') { const D = DOME, u = along(S, [D.x, D.y, D.lamp(0)], [D.x, D.y, D.lamp(1)], e); set('light', Math.round(u * 20) / 20); }
    if (id === 'lamp') { const u = along(S, [LAD.rail, -.10, LAD.top + .06], [LAD.rail, -.10, LAD.top + .06 - LAD.dz * 4], e), n = lvLong(p); S.ts = Math.min(lvEnd(p), u * 4 / (n - 1) * LV_T * n); S.v = view(S); }
    if (id === 'leaf') { if (S.v0 == null || S.v0t !== S.dragN) { S.v0 = p.leaf; } set('leaf', clamp(p.leaf + Math.round(-e.dy / 3) * 5, 0, 200)); }
    if (id === 'day') { const d = along(S, [NEST.x0, NEST.y, NEST.z], [NEST.x1, NEST.y, NEST.z], e) * 16; S.X.nestDay = Math.min(d, p.nestDays); S.X.caterpillars = nestEaten(S.X.nestDay); S.v = view(S); }
    if (id === 'clock') { const d = Math.round(along(S, [PV.x0, PV.ry, PV.rz], [PV.x1, PV.ry, PV.rz], e) * 73) * 5; p.days = d; S.Y.t = d; S.v = view(S); }
  }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  function drawStage(S, g) { if (!S.v) S.v = view(S); DRAW[S.p.setup](S, g); }
