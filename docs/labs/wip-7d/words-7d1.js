  /* ============================================================
     PREDICT FIRST — the answer is always worked out from the settings
     ============================================================ */
  const amount = (n, w) => n ? n + ' ' + w : '';
  const loadSaid = L => [amount(L.C, 'sugar'), amount(L.N, 'nitrogen'), amount(L.P, 'phosphorus')].filter(Boolean).join(', ') || 'nothing';
  const PREDICT = {
    limits: { ask: S => 'Sacks for each week. <b>Left half:</b> ' + loadSaid(loadOf(S.p, 'A')) + '. <b>Right half:</b> ' + loadSaid(loadOf(S.p, 'B')) + '. After 20 weeks, which half turns green?', options: [{ v: 'A', label: 'The left half' }, { v: 'B', label: 'The right half' }, { v: 'both', label: 'Both' }, { v: 'none', label: 'Neither' }],
      answer: S => lakeAnswer(S.p), done: S => S.v.week >= 20, why: S => lakeWhy(S.p) },
    capacity: { ask: S => 'In each sample, tube A starts with <b>' + S.p.startA + '</b> and tube B with <b>' + S.p.startB + '</b>. Each day A gets <b>' + scoop(S.p.foodA) + '</b> of food and B gets <b>' + scoop(S.p.foodB) + '</b>. After 16 days, which tube has more?', options: [{ v: 'A', label: 'Tube A' }, { v: 'B', label: 'Tube B' }, { v: 'same', label: 'About the same' }, { v: 'none', label: 'Both are empty' }],
      answer: S => capAnswer(S.p), done: S => S.v.done, why: S => capWhy(S.p) },
    data: { ask: S => dataAsk(S.p), options: S => dataOptions(S.p), answer: S => dataAnswer(S.p), done: S => S.v.done, why: S => dataWhy(S.p) },
    scarcity: { ask: S => scarAsk(S.p), options: S => scarOptions(S.p), answer: S => scarAnswer(S.p), done: S => S.v.done, why: S => scarWhy(S.p) },
    competition: { ask: S => 'The middle tube gets <b>' + S.p.n1 + ' ' + (S.p.partner === 'bursaria' ? 'green' : 'small') + '</b> and <b>' + S.p.n2 + ' large</b> in each sample. Its food: ' + foodSaid(S.p) + '. Who is still there after ' + COMPD + ' days?', options: S => [{ v: 'both', label: 'Both kinds' }, { v: 's', label: S.p.partner === 'bursaria' ? 'Only the green kind' : 'Only the small kind' }, { v: 'l', label: 'Only the large kind' }, { v: 'none', label: 'Neither' }],
      answer: S => compAnswer(S.p), done: S => S.v.done, why: S => compWhy(S.p) }
  };
  const PLAIN = {
    limits: 'growth goes on only while <b>every</b> needed thing is there. The one that runs out first stops it, and only more of <b>that</b> one starts it again',
    capacity: 'the food that comes each day ÷ the food one animal needs each day = how many can live there. This number is the <b>carrying capacity</b>',
    data: 'change in the herd = count at the end − count at the start. One graph can show <b>what</b> changed; you need a second record, such as rain, to look for a reason',
    scarcity: 'lichen next year = lichen now + what grows back − what is eaten. While more is eaten than grows back, the herd is living on borrowed food',
    competition: 'two kinds, one scarce food: the kind that can live on <b>less</b> food stays, the other is lost, without any fight'
  };
  const is = (...k) => S => k.includes(S.p.setup);
  const f0 = v => fmt(v), sacks = (key, name, max) => ({ key, label: name, min: 0, max, step: 1, unit: 'sacks a week', fmt: f0 });
  L.register({
    id: 'g7d-populations', grade: 7, unit: '7D', topics: ['D1'], subject: 'biology', chapter: 'Matter and Energy in Ecosystems',
    name: 'Populations and Limits', exams: ['NGSS MS-LS2-1', 'NGSS MS-LS2-A', 'CAST'], weight: 'Unit anchor', is3D: true, bloom: false, autoplay: true,
    stageHint: S => ({ limits: 'Drag a sack from the dock to either half · pull the disk down', capacity: 'Gold rings: animals at the start, food each day', data: 'Drag the two flags along the fence', scarcity: 'Gold rings: move the shovel, set the hunters’ rule', competition: 'Gold rings: how many of each kind to start with' })[S.p.setup] + ' · drag to turn',
    lede: 'How many living things can one place hold? Cut <b>a real lake</b> in two and turn one half green. Dive into a drop of pond water where animals crowd until the <b>food runs short</b>. Read forty years of counts of a wild herd in California. Try to keep <b>reindeer alive on a lonely island</b> for fifty years. Then put two kinds on one food, and see who is left.',
    predict: PREDICT, plain: S => PLAIN[S.p.setup],
    params: preset({}),
    presets: [
      { name: 'The real experiment of 1973', params: preset({}) },
      { name: 'A flood of nitrogen, both sides', params: preset({ NA: 20, NB: 20, PB: 0 }) },
      { name: 'Phosphorus in both halves', params: preset({ NA: 7, PA: 1, NB: 7, PB: 1 }) },
      { name: 'Four times the phosphorus on the right', params: preset({ NA: 7, PA: 1, NB: 20, PB: 4 }) },
      { name: 'Start with 2, start with 200', params: preset({ setup: 'capacity' }) },
      { name: 'Twice the food in tube B', params: preset({ setup: 'capacity', startB: 2, foodB: 2 }) },
      { name: 'No food in tube A', params: preset({ setup: 'capacity', startA: 60, startB: 60, foodA: 0 }) },
      { name: 'Bigger tubes, the same food', params: preset({ setup: 'capacity', vol: 10 }) },
      { name: 'The dry years 2012 to 2014', params: preset({ setup: 'data' }) },
      { name: 'The dry years 1987 to 1992', params: preset({ setup: 'data', y0: 1987, y1: 1992 }) },
      { name: 'A fall after a wet year', params: preset({ setup: 'data', y0: 1998, y1: 2000 }) },
      { name: 'The whole record', params: preset({ setup: 'data', y0: 1978, y1: 2022 }) },
      { name: 'Winter is coming, 1963', params: preset({ setup: 'scarcity' }) },
      { name: 'From the landing, no hunting', params: preset({ setup: 'scarcity', from: 1944 }) },
      { name: 'Hunt down to 300', params: preset({ setup: 'scarcity', from: 1944, rule: 300 }) },
      { name: 'Hunt down to 2,000', params: preset({ setup: 'scarcity', from: 1944, rule: 2000 }) },
      { name: 'Only 5 reindeer land', params: preset({ setup: 'scarcity', from: 1944, land: 5 }) },
      { name: 'Small against large', params: preset({ setup: 'competition' }) },
      { name: 'Give the large kind a head start', params: preset({ setup: 'competition', n1: 2, n2: 50 }) },
      { name: 'A green partner and two foods', params: preset({ setup: 'competition', partner: 'bursaria', bact: 1, yeast: 1 }) },
      { name: 'No food at all', params: preset({ setup: 'competition', n1: 40, n2: 40, bact: 0, yeast: 0 }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: SETUPS }] },
      { group: 'Left half of the lake', when: is('limits'), items: [sacks('CA', 'Sugar', 10), sacks('NA', 'Nitrogen', 20), sacks('PA', 'Phosphorus', 4)] },
      { group: 'Right half of the lake', when: is('limits'), items: [sacks('CB', 'Sugar', 10), sacks('NB', 'Nitrogen', 20), sacks('PB', 'Phosphorus', 4)] },
      { group: 'The white disk', when: is('limits'), items: [{ key: 'disk', label: 'Lowered to', min: 0, max: 10, step: .5, unit: 'm', fmt: v => v.toFixed(1) }] },
      { group: 'Tube A', when: is('capacity'), items: [{ key: 'startA', label: 'Animals at the start', min: 0, max: 300, step: 1, unit: 'a sample', fmt: f0, restructure: true }, { key: 'foodA', label: 'Food each day', min: 0, max: 3, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }] },
      { group: 'Tube B', when: is('capacity'), items: [{ key: 'startB', label: 'Animals at the start', min: 0, max: 300, step: 1, unit: 'a sample', fmt: f0, restructure: true }, { key: 'foodB', label: 'Food each day', min: 0, max: 3, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }] },
      { group: 'Both tubes', when: is('capacity'), items: [{ key: 'vol', type: 'select', label: 'Water in each tube', restructure: true, options: [{ value: 5, label: '5 mL' }, { value: 10, label: '10 mL, the same food' }] }] },
      { group: 'Your two flags', when: is('data'), items: [{ key: 'y0', label: 'From', min: 1978, max: 2021, step: 1, unit: '', fmt: v => String(v), restructure: true }, { key: 'y1', label: 'To', min: 1979, max: 2022, step: 1, unit: '', fmt: v => String(v), restructure: true }] },
      { group: 'Show', when: is('data'), items: [{ key: 'rain', type: 'toggle', label: 'Rain on the hills', display: true }, { key: 'line', type: 'toggle', label: 'The herd lined up by year', display: true }] },
      { group: 'The herd', when: is('scarcity'), items: [{ key: 'from', type: 'select', label: 'Begin in', restructure: true, options: [{ value: 1944, label: '1944, when the ship lands' }, { value: 1963, label: '1963, before the hard winter' }] }, { key: 'land', label: 'Reindeer landed in 1944', min: 2, max: 200, step: 1, unit: '', fmt: f0, restructure: true, when: S => S.p.from === 1944 }] },
      { group: 'The hunters', when: is('scarcity'), items: [{ key: 'rule', label: 'Every autumn, hunt down to', min: 0, max: 3000, step: 20, unit: '', fmt: v => v ? f0(v) : 'no hunting', restructure: true }] },
      { group: 'The weather', when: is('scarcity'), items: [{ key: 'hard', type: 'toggle', label: 'Hard winter of 1963', restructure: true }] },
      { group: 'The shovel', when: is('scarcity'), items: [{ key: 'sx', label: 'Along the island', min: -1.4, max: 1.4, step: .05, unit: '', display: true, fmt: v => v < -.45 ? 'west' : v > .45 ? 'east' : 'middle' }, { key: 'sy', label: 'Shore to hills', min: -.7, max: .5, step: .05, unit: '', display: true, fmt: v => v < -.3 ? 'near shore' : v > .2 ? 'hills' : 'plain' }] },
      { group: 'Who goes in', when: is('competition'), items: [{ key: 'partner', type: 'select', label: 'The other kind', restructure: true, options: [{ value: 'aurelia', label: 'the small kind' }, { value: 'bursaria', label: 'the green kind' }] }, { key: 'n1', label: 'Start of that kind', min: 0, max: 50, step: 1, unit: 'a sample', fmt: f0, restructure: true }, { key: 'n2', label: 'Start of the large kind', min: 0, max: 50, step: 1, unit: 'a sample', fmt: f0, restructure: true }] },
      { group: 'The food each day', when: is('competition'), items: [{ key: 'bact', label: 'Bacteria (float)', min: 0, max: 2, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }, { key: 'yeast', label: 'Yeast (sinks)', min: 0, max: 2, step: .25, unit: 'scoops', fmt: v => v.toFixed(2), restructure: true }] }
    ],
    setup, step, drawStage, onDrag, onPointer,
    plots: [
      { title: S => ({ limits: 'Algae in each half', capacity: 'The daily counts', data: 'The herd, year by year', scarcity: 'The herd and its lichen', competition: 'The middle tube' })[S.p.setup], draw: plot1 },
      { title: S => ({ limits: 'What is left over in the water', capacity: 'Food and carrying capacity', data: 'Rain, year by year', scarcity: 'How many can the island keep?', competition: 'Each kind alone' })[S.p.setup], draw: plot2 }
    ],
    readouts, equation, eqNote: S => EQ_NOTE[S.p.setup],
    problems: [
      { source: 'NGSS MS-LS2-1 · CAST pattern: ratios', params: preset({}), q: 'Algae use 7 kg of nitrogen for every 1 kg of phosphorus. One part of a lake holds 70 kg of nitrogen and 5 kg of phosphorus. The phosphorus runs out first. How many kilograms of nitrogen are left over?', predict: { label: 'Nitrogen left', unit: 'kg', tol: .02 }, measure: () => 70 - 7 * 5, working: '5 kg of phosphorus needs 7 × 5 = 35 kg of nitrogen. So 70 − 35 = <b>35 kg</b> of nitrogen is left, and it does nothing: phosphorus is what is missing.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: sampling', params: preset({ setup: 'capacity' }), q: 'One sample is 0.5 mL, one tenth of the 5 mL tube. A sample holds 60 animals. How many are in the whole tube?', predict: { label: 'In the tube', unit: 'animals', tol: .01 }, measure: S => 60 * (S.p.vol / .5), working: 'The tube holds 5 ÷ 0.5 = 10 samples, and 10 × 60 = <b>600</b> animals.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: births and losses', params: preset({ setup: 'capacity' }), q: 'A tube stays at 60 animals in each sample. Each day one tenth of them is taken out to be counted. How many new animals must be born in each sample every day?', predict: { label: 'Born each day', unit: 'animals', tol: .01 }, measure: () => 60 / 10, working: 'One tenth of 60 is 6. The count stays level only if births fill the gap, so <b>6</b> are born each day. A level line does not mean that nothing happens.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: reading a graph', params: preset({ setup: 'data' }), q: 'Read the two flags: the herd in 2012 and in 2014. How many fewer elk were there in 2014?', predict: { label: 'Fewer elk', unit: 'elk', tol: .01 }, measure: S => ELKN[S.p.y0 - 1978] - ELKN[S.p.y1 - 1978], working: '540 − 286 = <b>254</b> fewer. 286 is 53 % of 540, so only about half the herd was left.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: evidence', params: preset({ setup: 'data', y0: 1987, y1: 1992 }), q: 'From 1987 to 1992 most years were dry. The herd went from 82 to 205 elk. How many times larger did it become?', predict: { label: 'Times larger', unit: '×', tol: .03 }, measure: S => ELKN[S.p.y1 - 1978] / ELKN[S.p.y0 - 1978], working: '205 ÷ 82 = <b>2.5</b> times. So the claim “dry years always shrink a herd” is false. A small herd had food to spare.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: doubling', params: preset({ setup: 'scarcity', from: 1944 }), q: 'An island has food for 400 reindeer. 50 land, and the herd doubles every 3 years. After how many years is the island full?', predict: { label: 'Years until full', unit: 'years', tol: .01 }, measure: () => 3 * Math.log2(400 / 50), working: '50 → 100 → 200 → 400 is three doublings, and 3 × 3 = <b>9 years</b>. One doubling later there would be 800, twice what the food can feed.' },
      { source: 'NGSS MS-LS2-1 · CAST pattern: sharing a food', params: preset({ setup: 'competition' }), q: 'A day’s food can feed 240 small animals or 60 large ones. 120 small ones already live in the tube. How many large ones can the rest of the food feed?', predict: { label: 'Large ones', unit: 'animals', tol: .01 }, measure: () => 60 * (1 - 120 / 240), working: '120 of 240 small animals use half of the food. The other half feeds half of 60, which is <b>30</b> large animals. As the small kind goes on growing, even that is taken.' }
    ],
    walkthrough: [
      { title: 'One missing thing', ask: 'Both halves of the lake now get 20 sacks of nitrogen a week, and no phosphorus. Will all that nitrogen turn the lake green?', reveal: '<b>No. Both halves stay clear.</b> Nitrogen was not the missing thing. Now drag <b>one</b> sack of phosphorus onto the right half and press Reset.', params: preset({ NA: 20, NB: 20, PB: 0 }) },
      { title: 'From above and from below', ask: 'Tube A starts with 2 animals in a sample, tube B with 200. Both get one scoop of food a day. What will happen to tube B?', reveal: '<b>It shrinks</b>, until its number fits the food. Tube A climbs to the same number. That number is the <b>carrying capacity</b>.', params: preset({ setup: 'capacity' }) },
      { title: 'Room or food?', ask: 'These two tubes hold twice as much water, but the food is the same as before. Will each tube now hold twice as many animals?', reveal: '<b>No.</b> The same food keeps about the same number alive in the whole tube, so each sample holds half as many. Food sets the limit here, not room.', params: preset({ setup: 'capacity', vol: 10 }) },
      { title: 'Break a claim', ask: 'Someone says: “Dry years always shrink a herd.” The flags stand at 1987 and 1992, five mostly dry years. Did the herd shrink?', reveal: '<b>No, it grew from 82 to 205.</b> One good counterexample breaks an “always”. Now drag the flags to 1998 and 2000: a fall that came after a very wet year.', params: preset({ setup: 'data', y0: 1987, y1: 1992 }) },
      { title: 'Borrowed food', ask: 'The herd lands in 1944 with nobody hunting. Lichen grows back very slowly. In 1957 the herd is large and healthy. Is it safe?', reveal: '<b>No.</b> Watch the block of ground: more lichen is eaten each year than grows back. The herd is full of life while its food is running out.', params: preset({ setup: 'scarcity', from: 1944 }) },
      { title: 'A quiet loss', ask: 'The large kind gets a head start: 50 against 2. Will that save it?', reveal: '<b>No, it is only lost later.</b> The small kind can live on less food. It goes on splitting when the large kind no longer can.', params: preset({ setup: 'competition', n1: 2, n2: 50 }) }
    ],
    quiz: [
      { q: 'Algae have plenty of light, sugar and nitrogen but have stopped growing. You add more nitrogen. What happens?', options: ['They grow twice as fast', 'Almost nothing: something else is missing', 'They die', 'They turn into another kind'], answer: 1, why: 'Growth is held back by the one thing in shortest supply. More of anything else does not help.' },
      { q: 'A tube settles at 60 animals in a sample. You put in 200 more. After two weeks, with the same food each day, there are…', options: ['about 260', 'about 200', 'about 60 again', 'none'], answer: 2, why: 'The food that comes each day sets the number that can live there.' },
      { q: 'What does “carrying capacity” mean?', options: ['How many animals can squeeze in', 'How many the place can keep going, year after year', 'How many were there at the start', 'How strong an animal is'], answer: 1, why: 'It is set by what runs short, often food. If the food changes, the carrying capacity changes too.' },
      { q: 'The elk herd fell in 1999, after a very wet year. What does this show?', options: ['The counts are wrong', 'Rain harms elk', 'A herd can fall for a reason other than drought', 'Elk cannot be counted'], answer: 2, why: 'The herd was very large by then. One graph shows what happened; finding out why needs more evidence.' },
      { q: 'On St Matthew Island, why did the herd crash instead of levelling off?', options: ['Wolves arrived', 'It had eaten the lichen faster than it grows back', 'The reindeer swam away', 'The island got smaller'], answer: 1, why: 'By the time food ran short there were thousands of mouths and almost no lichen left.' },
      { q: 'Two kinds need the same scarce food. Neither ever attacks the other. What is the likely end?', options: ['Both stay for ever', 'The larger one always wins', 'The one that can live on less food stays', 'They become one kind'], answer: 2, why: 'Competition is about taking up the food first and needing less of it, not about fighting.' }
    ],
