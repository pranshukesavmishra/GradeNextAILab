/* ============================================================
   GRADE 8 · UNIT F · LAB 2 — The Fossil Record (F2.1–F2.5)

   One story: one dead fish → one cliff → three fins → the whole of deep time → a museum's drawers.
     formation     drop a fish into a cut-open lake, run a hundred thousand years, split the rock
     order         dig 18 real rock units of the Colorado Plateau, layer by layer, and watch a kind stop
     transitional  three real fins on a bench, and the search that found the middle one
     timescale     538.8 m of rock, a metre for every million years, and a flag to plant
     analyze       a museum's drawers, one for each slice of time, and the kinds that never appear above

   The model below is the unit scientist's, embedded whole. Its data were frozen on 23 December 2026 from
   the Paleobiology Database, Macrostrat and the named papers; what is an estimate says so in the model and
   on the stage. Drawing: window.A3_8F (a3-g8f.js) on GL3. Design sheet: docs/labs/8f-sheets.md §8F-2.
   ============================================================ */
(function () {
  'use strict';
  const L = window.InsightLab, Camera = L.Camera, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const kit = () => window.KITMS;
  const hsh = (i, j, k) => { let h = Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263) + Math.imul((k || 0) | 0, 1440662683) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  /* ============================================================
     MODEL — the unit scientist's model-2, whole and unaltered.
     ============================================================ */
  /* Lab 8F-2 "The Fossil Record" — model only, no drawing, no DOM.
   * Deterministic: no Date, no Math.random, no Float32Array.
   * Every published number is listed with its source in sources-2.md.
   *
   * REVISED 2026-12-23 after a data review. Five faults fixed, each of which
   * had reached a student:
   *   1 the units' ages were read from the span the database dates their FINDS
   *     to, which gave the Hermit a 107 Myr range and printed ages that ran
   *     backwards at 8 of the 17 boundaries. AGE_LIT now carries a published
   *     range for all 18 units, and spanOf() uses them too.
   *   2 PBDB nests Synapsida inside Osteichthyes, so 70 cynodont, dicynodont
   *     and mammaliaform records in 5 units were binned as FISH. New group
   *     letter 'y', mammal relatives; see SYNAPSID_ORDERS.
   *   3 FIRST_APPEARANCES was the database pull drawn as fact; five of its ten
   *     rows were wrong, one of them contradicting this lab's own 8F-2 c.
   *     Every row now has a src, and disputed rows a caveat.
   *   4 the published cross-check the sheet asks for was missing, and the
   *     sheet misquotes its own source. See END_PERMIAN_CHECK.
   *   5 the mud gauge was reading a scene-space drawing constant, so it said
   *     9.5 cm and 528 layers where the clock said 100,000 years — out by
   *     190x. Use mudGauge(); the varve rate now cites Bradley 1929, which
   *     also settles what LAKE used to call an open question.
   * window.InsightLab.models.g8fFossil
   *
   * Parts in this file:
   *   1 formation — the four gates between a dead animal and a hammer
   *   2 order     — the 18 rock units of the Grand Canyon and Grand Staircase,
   *                 with a frozen copy of the Paleobiology Database pull
   */
  (function (root) {
    'use strict';

    // ------------------------------------------------- seeded randomness
    function rng(seed) {
      var a = (typeof seed === 'string') ? hash(seed) : (seed | 0) >>> 0;
      a = (a + 0x6D2B79F5) >>> 0;
      return function () {
        a = (a + 0x6D2B79F5) >>> 0;
        var t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }
    function hash(s) {
      var h = 2166136261, i;
      for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    }
    function poisson(r, mean) {
      if (mean <= 0) return 0;
      if (mean > 30) {
        var u = 1 - r(), v = r();
        var g = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
        return Math.max(0, Math.round(mean + Math.sqrt(mean) * g));
      }
      var L = Math.exp(-mean), k = 0, p = 1;
      do { k++; p *= r(); } while (p > L);
      return k - 1;
    }

    // =============================================================== part 1
    /* Fossil Lake, Wyoming (Green River Formation, about 52 million years old).
     * PRIMARY SOURCE, read: Bradley, W.H., 1929, "The varves and climate of the
     * Green River epoch", USGS Professional Paper 158-E, p. 87-110. From its
     * abstract and its section on the varved rocks:
     *   "The average thickness of the varves, weighted according to the quantity
     *    of each type of rock in the formation, is about 0.18 millimeter."
     *   "One type of varve predominates. This consists of a PAIR of laminae, one
     *    of which is distinctly richer in organic matter than the other."
     *   "The average thickness of 268 varves measured in four different beds of
     *    organic marlstone from localities in Colorado and Wyoming is 0.167
     *    millimeter."   <- the organic marlstone is the rock that holds the fish
     *
     * THIS SETTLES WHAT THIS MODEL USED TO CALL AN OPEN QUESTION. The earlier
     * comment here said "whether ONE lamina is one year is not settled" and
     * carried `laminaePerYear: 1`. Bradley is explicit: one varve = one year =
     * one PAIR of laminae, and 0.18 mm is the thickness of the PAIR. So
     * 0.18 mm a year is right as this lab uses it, and `laminaePerVarve: 2`
     * replaces the guess.
     *
     * Church & Buchheim 2002 (GSA Abstracts with Programs 34(6):321, paper
     * 45063) is demoted to a caveat: it is a conference abstract, and what it
     * actually shows is that lamina COUNTS between the same two tuffs differ
     * from place to place — a caveat on the rate, not the rate itself.      */
    var LAKE = {
      varveMm: 0.18,                 // one varve = one year = one pair of laminae
      varveMmMarlstone: 0.167,       // the organic marlstone beds that hold the fish
      varveMmMin: 0.014,             // richest oil shale
      varveMmMax: 9.8,               // fine-grained limy sandstone
      /* kept from the earlier reading, and still the slowest rate the lab can
       * cite: 100 mm / 1,238 laminae at the basin centre (Church & Buchheim
       * 2002). It is a LAMINA thickness, not a varve thickness — see
       * varveCaveat — so it is not comparable with varveMm above. */
      varveMmCentre: 0.08,
      laminaePerVarve: 2,            // Bradley 1929: a varve is a pair of laminae
      varveSrc: 'Bradley, W.H., 1929, "The varves and climate of the Green River epoch", ' +
        'USGS Professional Paper 158-E, p. 87-110: "The average thickness of the varves, ' +
        'weighted according to the quantity of each type of rock in the formation, is about ' +
        '0.18 millimeter"; "One type of varve predominates. This consists of a pair of ' +
        'laminae". For the organic marlstone that holds the fish: "The average thickness of ' +
        '268 varves measured in four different beds of organic marlstone from localities in ' +
        'Colorado and Wyoming is 0.167 millimeter"',
      varveCaveat: 'Church & Buchheim 2002, GSA Abstracts with Programs 34(6):321 (paper ' +
        '45063), count 1,661 laminae in 30 cm at the basin margin and 1,238 in 10 cm at the ' +
        'centre between the same two tuffs — the counts differ from place to place, so no one ' +
        'rate is right everywhere in the lake',
      fishLayerM: 1.8,               // the "split fish layer"
      fishLayerSrc: 'the split fish layer of the Fossil Butte Member, laminated lime mud about 6 ft (1.8 m) thick',
      /* 1.8 m at the published mean rate. COMPUTED, not quoted: 1800 / 0.18.
       * The sheet's "roughly 4,000 years" for this layer could NOT be sourced —
       * the 6 ft / 4,000 year pairing appears only in a tertiary source, with
       * no citation attached, while the 0.18 mm beside it cites Bradley 1929.
       * 4,000 years for 1.8 m would require 0.45 mm a year: inside Bradley's
       * published range (0.014-9.8 mm) but not his mean, and nothing published
       * points at that rate for this layer. So the thickness stands and the
       * duration is recomputed. McGrew 1975 (NPS Occasional Paper 3, quoting
       * Bradley 1948:645) confirms the fish layer is varved marlstone in which
       * "each varve or annual deposit" is a year, which is the rule used here. */
      fishLayerYears: 10000,
      fishLayerYears_computed: true,
      fishLayerYearsNote: 'computed from the published thickness and the published mean rate ' +
        '(1.8 m / 0.18 mm a year = 10,000 years); about 10,800 years at the 0.167 mm measured ' +
        'for organic marlstone specifically. The sheet\'s "roughly 4,000 years" has no source ' +
        'I could find and is not consistent with either rate',
      ageMa: 52, depthM: 20,
      floatAboveC: 16,
      floatSrc: 'Elder & Smith 1988, Palaeogeogr Palaeoclimatol Palaeoecol 62:577: above about 16 C ' +
        '(depending on depth and pressure) most carcasses are made buoyant by bacterial decay gases; ' +
        'Elder 1985 gives 15 C, and depths over 10 m can delay or prevent floating',
      floatDepthM: 10, floatNeverBelowM: 50, floatDepth_estimate: true,
      anoxiaSrc: 'Elder & Smith 1988: no oxygen does not stop decay, but it stops scavenging'
    };

    // What died. `hard` is how much there is to fossilise at all; `decay` is how
    // fast it comes apart compared with a fish (ESTIMATE, ordering only).
    var PARTS = {
      bone: { name: 'a fish: bones and scales', hard: 1, decay: 1, floats: true },
      shell: { name: 'a shell', hard: 1.9, decay: 0.35, floats: false },
      jelly: { name: 'a jellyfish: no hard parts at all', hard: 0, decay: 3.2, floats: true }
    };

    /* GATE 2. A carcass floats when decay gas lifts it. Temperature decides,
     * and depth works against it (Elder & Smith 1988; Elder 1985). A shell
     * never floats. */
    function floats(p) {
      if (!PARTS[p.part].floats) return false;
      if (p.temp <= LAKE.floatAboveC) return false;
      // deep water works against it: over about 10 m flotation is delayed, and
      // in a deep lake it is prevented altogether. ESTIMATE: Elder 1985 gives
      // the 10 m, not the depth at which it stops; 50 m is this lab's line.
      var depth = p.deep === undefined ? LAKE.depthM : p.deep;
      return depth <= LAKE.floatNeverBelowM;
    }

    /* GATE 3a. How long the skeleton holds together on the bottom, in years.
     * ESTIMATE, built from three published directions: decay runs faster when
     * it is warmer (a Q10 of about 2.5 is the usual range for microbial decay),
     * oxygen lets scavengers and burrowers work, and no oxygen stops scavenging
     * but not decay (Elder & Smith 1988). The number of years is a teaching
     * figure; the ORDER of the three effects is what is published.          */
    var Q10 = 2.5;
    function holdsTogetherYears(p) {
      var sc = p.scav === 'many' ? 3.4 : p.scav === 'few' ? 1.5 : 1;
      var warm = Math.pow(Q10, (p.temp - 10) / 10);
      var oxy = 0.03 + Math.pow(Math.max(0, p.ox) / 8, 0.7) * 1.6;
      var base = 20 / PARTS[p.part].decay;           // years, cold airless water
      return base / (warm * oxy * (p.ox < 0.5 ? 1 : sc));
    }
    /* GATE 3b. How long the mud takes to cover the body. A 10 cm fish needs
     * about 2 cm of mud over it to be out of reach of currents and scavengers
     * (ESTIMATE). */
    var COVER_MM = 20;
    function coverYears(p) { return p.rate > 0 ? COVER_MM / p.rate : Infinity; }

    /* GATE 4. The rock has to split along a layer. Fine mud laid down slowly
     * makes fissile shale; fast, coarse mud does not (ESTIMATE of where the
     * line sits; the direction is standard sedimentology). */
    var SPLITS_BELOW_MM_YR = 1.2;

    function gates(p) {
      var g1 = PARTS[p.part].hard > 0;
      var g2 = !floats(p);
      var g3 = g2 && coverYears(p) < holdsTogetherYears(p);
      var g4 = g3 && p.rate <= SPLITS_BELOW_MM_YR;
      return {
        hard: g1, down: g2, covered: g3, split: g4, all: !!(g1 && g2 && g3 && g4),
        failed: !g1 ? 'hard' : !g2 ? 'down' : !g3 ? 'covered' : !g4 ? 'split' : null,
        coverYears: coverYears(p), holdsYears: holdsTogetherYears(p)
      };
    }

    /* "Of 1,000 fish like this one, how many reach a hammer." ESTIMATE, and
     * the lab says so on the stage. Basis: all four gates must pass; then the
     * chance is set by how much margin gate 3 had (covered how many times over
     * before it came apart) and by how much hard material there was. The scale
     * is chosen so that the best case in this lake is a few tens in a thousand,
     * which is the order of magnitude the Green River fish beds suggest; no
     * published per-carcass survival figure was found.                      */
    function per1000(p) {
      var G = gates(p);
      if (!G.all) return 0;
      var margin = Math.min(40, G.holdsYears / Math.max(0.02, G.coverYears));
      return Math.max(1, Math.round(Math.min(60, margin * PARTS[p.part].hard * 1.1)));
    }

    var mudOverM = function (p, years) { return p.rate * years / 1000; };
    var yearsForMud = function (p, metres) { return p.rate > 0 ? metres * 1000 / p.rate : Infinity; };
    function laminaePairs(metres, mmPerLamina) {
      return Math.round(metres * 1000 / (mmPerLamina || LAKE.varveMm));
    }

    /* THE MUD GAUGE. One call that gives the stage every number it needs about
     * the mud, so the clock and the mud gauge cannot tell two different stories
     * about the same run.
     *
     * What went wrong before: the stage computed its own thickness as
     *     Math.min(LK.mud, mudOverM(p, years))
     * where LK.mud = 0.095 is a SCENE-SPACE height for the mud box (the lake is
     * drawn 0.60 x 0.30 of stage, not of lake). That drawing cap then went into
     * both instruments, so 100,000 years at 0.18 mm a year read "9.5 cm" and
     * "528 layers" instead of 18.0 m and 100,000. 18 / 0.095 = 189.5 — the 190x.
     * And the layer count was passed the CONSTANT LAKE.varveMm, so a student who
     * set a different mud rate still got 528.
     *
     * The invariant this function keeps, at every rate and every run length the
     * controls allow: VARVES === YEARS. A varve is a year (Bradley 1929), so
     * counting layers and reading the clock must give the same answer. That is
     * the whole point of the set-up, and it is what the sheet's problem asks.
     *
     * THE CAP IS REAL, AND IT IS THE LAKE, NOT THE DRAWING. A 20 m lake cannot
     * hold 18 m of mud and stay a lake, and at 5 mm a year — the top of this
     * lab's own control range — 100,000 years is 500 m of mud, which is not a
     * lake at all. So cap at LAKE.depthM and SAY so (CAP_SAY). Scene-space
     * clamping stays in the drawing code, where `sceneHeight` serves it, and
     * never reaches a gauge.
     *
     *   p     {rate}  mm a year, the student's dial
     *   years run length
     *   opt   {depthM, sceneMax} both optional                              */
    var CAP_SAY = 'The mud has filled the lake. In a real basin the floor sinks as the mud ' +
      'piles up, which is how the Green River beds got to be hundreds of metres thick — this ' +
      'lake does not sink, so it stops here. The clock keeps running; the gauge does not.';
    var CAP_SAY_SHORT = 'The mud has filled the lake. A real basin sinks as it fills; this one ' +
      'does not, so the gauge stops here while the clock runs on.';

    function mudGauge(p, years, opt) {
      var o = opt || {};
      var rate = p.rate;
      var depthM = o.depthM === undefined ? LAKE.depthM : o.depthM;
      var sceneMax = o.sceneMax === undefined ? 0.095 : o.sceneMax;
      var trueM = mudOverM(p, years);
      var capped = trueM > depthM;
      var shownM = capped ? depthM : trueM;
      var varves = rate > 0 ? laminaePairs(shownM, rate) : 0;
      return {
        metres: shownM,                 // what the gauge reads, in metres of LAKE
        trueMetres: trueM,              // what it would read with no cap
        text: shownM >= 1 ? shownM.toFixed(1) : (shownM * 100).toFixed(1),
        unit: shownM >= 1 ? 'm' : 'cm',
        varves: varves,                 // === years whenever the cap has not bitten
        laminae: varves * LAKE.laminaePerVarve,
        sub: varves.toLocaleString('en') + (varves === 1 ? ' layer' : ' layers'),
        capped: capped,
        say: capped ? CAP_SAY : null,
        sayShort: capped ? CAP_SAY_SHORT : null,
        // for the drawing only: how tall to make the box on the stage
        sceneHeight: Math.min(sceneMax, shownM / depthM * sceneMax)
      };
    }

    /* Mud squeezed to rock. ESTIMATE: no published mud-to-shale thickness
     * factor was found, so it is computed from porosity, which is published:
     * thickness ratio = (1 - porosity when laid down) / (1 - porosity in rock).
     * 0.70 is the primary porosity used for marine mud by McNeill et al. 2019
     * (AAPG Annual Convention, article 90350); 0.15 is the porosity left in a
     * deeply buried mudstone after mechanical compaction. Both can be changed. */
    function compaction(porosity0, porosity1) {
      var a = porosity0 === undefined ? 0.70 : porosity0;
      var b = porosity1 === undefined ? 0.15 : porosity1;
      return { ratio: (1 - a) / (1 - b), thinnedBy: (1 - b) / (1 - a), estimate: true };
    }

    // =============================================================== part 2
    /* The cliff: 18 real rock units, oldest first — the Grand Canyon's stack
     * below the Grand Staircase's, as geologists draw them.
     *
     * FROZEN DATA PULL — Paleobiology Database, 23 December 2026:
     *   paleobiodb.org/data1.2/occs/list.csv?strat=<unit>&state=Utah,Arizona&show=strat,class,loc
     * One row below per unit: [name, oldest find Ma, youngest find Ma,
     * Macrostrat base Ma, Macrostrat top Ma, rock, thickness m, finds,
     * finds by group, kinds]. "Finds by group" is every record in the pull,
     * including those not named to a kind; `kinds` is "Genus:findsGroupLetter"
     * for the records that were, commonest first.
     * A FIND is one database record (one kind reported from one place), never
     * one bone. Ages are the span the database dates those finds to; the rock
     * unit's own age and thickness come from Macrostrat (macrostrat.org/api,
     * same date), which is a compilation of published columns.
     *
     * TEMPLE BUTTE AND COCONINO HOLD 0 FINDS, NOT 1. Their frozen CSVs contain
     * one line reading "THIS REQUEST RETURNED NO RECORDS" — the API saying the
     * query matched nothing — and that message line had been counted as a
     * fossil find and binned as 'other'. A dig there always found nothing (the
     * dig draws from `kinds`, which was empty), but the stage's group tally
     * showed one 'other' find that does not exist, in the two units whose whole
     * job is to be the honest zero. Corrected against the CSVs.            */
    var PULLED_ON = '2026-12-23';
    /* GROUP LETTERS. Derived from the pull's `class`, EXCEPT that the four
     * PBDB orders in SYNAPSID_ORDERS below are taken from `order` instead:
     * PBDB nests Synapsida inside Osteichthyes (bony vertebrates), so `class`
     * reads "Osteichthyes" for cynodonts, dicynodonts and mammaliaforms and
     * only `order` carries the real group. Reading `class` alone filed 70
     * records in 5 units as FISH: Kayentatherium, Dinnebitodon, Oligokyphus,
     * Morganucodon, Dinnetherium and Brasilichnium (Kayenta); Placerias,
     * Kataigidodon, Kraterokheirodon, Pentasauropus and Colognathus (Chinle);
     * Therapsipus (Moenkopi); Brasilichnium (Navajo); Docodon and
     * Cifellilestes (Morrison).
     *   They go to 'y', not 'm': Placerias is a dicynodont and Kayentatherium a
     * tritylodont, neither a mammal. Keeping 'm' = PBDB class Mammalia exactly
     * also leaves the cliff's mammal counts where the data put them, and gives
     * the truer story: mammal RELATIVES appear low in the cliff and true
     * mammals at the Morrison.
     *   Colognathus is in 'y' because that is where PBDB files it; it was
     * described as a fish and is now usually read as an archosauromorph. It is
     * not a fish either way.                                                */
    var SYNAPSID_ORDERS = {
      Cotylosauria: 1,          // tritylodontid + traversodontid cynodonts, Haramiyidae
      Kannemeyeriiformes: 1,    // Placerias, a dicynodont
      Dicynodontia: 1,          // Pentasauropus and Therapsipus trackways
      Morganucodonta: 1,        // Morganucodon, Dinnetherium, Cifellilestes
      Docodonta: 1              // Docodon
    };
    var GROUP_NAMES = {
      t: 'trilobites', s: 'shells', a: 'ammonites and their kin', c: 'sea lilies',
      e: 'sea urchins and their kin', k: 'corals', b: 'moss animals', r: 'reptiles',
      d: 'dinosaurs', m: 'mammals', p: 'amphibians', f: 'fish', l: 'plants',
      i: 'insects', x: 'other arthropods', w: 'worms', v: 'birds', o: 'other',
      y: 'mammal relatives'
    };
    var GROUP_LONG = {
      y: 'mammal relatives: cynodonts, dicynodonts and the first mammal-like animals'
    };
    /* what a coarse sieve throws away: the small-bodied kinds. 'y' is in because
     * 53 of its 70 records are small (tritylodonts cat-sized, morganucodonts and
     * docodonts mouse-sized) — but see SMALL_NOTES.y for the exception. */
    var SMALL = { m: 1, p: 1, f: 1, i: 1, x: 1, w: 1, o: 1, l: 1, y: 1 };
    var SMALL_NOTES = {
      y: 'most mammal relatives here are small, but Placerias (11 finds in the Chinle) was ' +
        'about 3 m long and a coarse sieve would still find it'
    };
    var UNIT_ROWS = [
      ['Bright Angel', 515.3, 486.85, 518.0, 497.9, 'shale', 110, 18, 't10 s5 o2 e1', 'Nisusia:2s Hyolithes:2o Antagmus:1t Olenellus:1t Acrocephalops:1t Alokistocare:1t Anoria:1t Clavaspidella:1t Elrathia:1t Glossopleura:1t Glyphaspis:1t Pachyaspis:1t Gogia:1e Lingulella:1s Paterina:1s Dictyonina:1s'],
      ['Muav', 506.5, 486.85, 503.5, 491.1, 'limestone', 150, 45, 't34 s8 o3', 'Solenopleurella:7t Glyphaspis:6t Kootenia:5t Anoria:3t Hyolithes:3o Lingulella:3s Clavaspidella:3t Glossopleura:2t Paterina:2s Bolaspis:2t Alokistocare:1t Elrathia:1t Kochina:1t Parehmania:1t Ptarmigania:1t Solenopleura:1t Jamesella:1s Protoconchoides:1s Nisusia:1s'],
      ['Temple Butte', null, null, 379.8, 358.9, 'limestone', 30, 0, '', ''],
      ['Redwall', 351.9, 342.9, 358.9, 335, 'limestone', 240, 6, 's6', 'Euomphalus:2s Straparollus_(Straparollus):1s Rhineoderma:1s Baylea:1s Pseudozygopleura:1s'],
      ['Hermit', 358.86, 251.902, 286.2, 280.1, 'shale', 312, 100, 'o60 l36 i4', 'Supaia:25o Callipteris:12l Walchia:8o Taeniopteris:4l Brachyphyllum:4l Brongniartites:4o Voltzia:4l Cyclocarpon:4o Sphenophyllum:3l Rivularites:3l Yakia:2o Neuropteridium:2l Spermopteris:2o Psygmophyllum:2o Ullmannia:2o Paleotaxites:2o Taxites:2l Pagiophyllum:2l Carpolithus:2o Eltovaria:2o Tupus:2i Scoyenia:1o Walpia:1o Hastimima:1o'],
      ['Coconino', null, null, 285.8, 271.9, 'sandstone (dune)', 200, 0, '', ''],
      ['Kaibab', 298.9, 251.902, 294.7, 251.9, 'limestone', 180, 641, 's447 b51 c38 t31 a24 f23 e13 k10 o4', 'Peniculauris:69s Bellerophon:16s Composita:15s Aviculopecten:15s Schizodus:14s Dyoros_(Dyoros):14s Archaeocidaris:13e Echinauris:13s Dyoros:13s Delaria:12t Squamularia:12s Plagioglypta:11s Derbyia:11s Euphemites:10s Rugatia:9s Bicorbis:9b Euomphalus:8s Glabrocingulum:8s Permophorus:8s Waagenoconcha:8s Astartella:7s Allorisma:7s Stearoceras:7a Meekella:7s Novoameura:7t Donaldospira:6s Orthonema:6s Anisopyge:6t Tainoceras:6a Spiriferina:6s Lophophyllum:6k Meekospira:5s Leptodesma:5s Kaibabvenator:5f Timaniella:4s Meekopora:4b Naticopsis:4s Cosmetodon:4s Nuculavus:4s Kaibabella:4s Myalina:4s Marginifera:4s Vidria:4t Glikmanius:4f Bransonella:4f Promytilus:3s Glyptospira:3s Worthenia:3s Bakevellia:3s Edmondia:3s Naiadopsis:3s Polidevcia:3s Prodentalium:3s Murchisonia:3s Nuculopsis:3s Aulametacoceras:3a Domatoceras:3a Bradyospira:3s Rhabdomeson:3b Girtypora:3b Neosaivodus:3f Lissochonetes:3s Pugnoides:3s Lepetopsis:2s Ptychomphalina:2s Retispira:2s Wilkingia:2s Girtyspira:2s Orthopinna:2s Manzanella:2s Sanguinolites:2s Acharax:2s Platyworthenia:2s Parallelodon:2s Solemya:2s Dictyoclostus:2s Metacoceras:2a Megactenopetalus:2f Stenodiscus:2b Fistulipora:2b Scaphellina:2s Nanoskalme:2f Kutorginella:2s Juresania:1s Glabrocingulum_(Glabrocingulum):1s Stegocoelia:1s Strianematina:1s Goniasma:1s Acanthopecten:1s Alula:1s Myalina_(Myalinella):1s Aclisina:1s Apachella:1s Sallya:1s Cylindritopsis:1s Warthia:1s Rimmyjimina:1s Soleniscus:1s Solenomorpha:1s Chonetes:1s Baylea:1s Nuculana:1s Euconospira:1s Pernotrochus:1s Hustedia:1s Phricodothyris:1s Wellerella:1s Pseudomonotis_(Trematiconcha):1s Streblotrypa:1b Altudoceras:1a Eoastarte:1s Heteropecten:1s Phestia:1s Planotectus:1s Heslerodus:1f Saivodus:1f Cymatochiton:1s Diablodontus:1f Spiriferellina:1s Ditomopyge:1t Productus:1s'],
      ['Moenkopi', 250.8, 241.464, 251.9, 202.5, 'shale and siltstone', 350, 981, 's780 r56 c32 o29 e21 p21 a18 f13 y7 l3 x1', 'Bakevellia:68s Promyalina:65s Leptochondria:62s Eumorphotis:45s Unionites:39s Permophorus:37s Protogusarella:34s Holocrinus:29c Nudirostralina:26s Coelostylina:23s Neoschizodus:23s Pleuronectites:22s Myalina_(Myalinella):20s Chartronella:18s Microconchus:18o Naticopsis:16s Worthenia:15s Lenticidaris:15e Chirotherium:13r Trigonodus:11s Omphaloptychia:10s Strobeus:9s Myalina:8s Naticopsis_(Naticopsis):8s Pseudocorbula:7s Rhynchosauroides:7r Obnixia:7s Battenizyga:6s Eocyclotosaurus:6p Entolioides:6s Myoconcha:6s Arizonasaurus:5r Abrekopsis:5s Myophoria:5s Heminajas:5s Miocidaris:4e Soleniscus:4s Zygopleura:4s Lingularia:4s Elegantinia:4s Ammorhynchus:4r Chlamys:4s Cylindrobullina:3s Germanonautilus:3a Therapsipus:3y Wellesaurus:3p Rotodactylus:3r Isochirotherium:3r Hybodus:2f Anisodontosaurus:2r Neritaria:2s Ampezzopleura:2s Pseudotritonium:2s Claraia:2s Crittendenia:2s Sinbadiella:2s Plagioglypta:2s Entolium:2s Pernopecten:2s Pleuronautilus:2a Rogerella:2o Arcomya:2s Pleuromya:2s Stanocephalosaurus:2p Quasicyclotosaurus:2p Synaptichnium:2r Moenkopia:2f Vigilius:2p Parallelodon:2s Rhynchonella:1s Boreosomus:1f Hadrokkosaurus:1p Rhadalognathus:1p Calamites:1l Wortheniella:1s Boutillieria:1s Ladinaticella:1s Natiria:1s Naticopsis_(Vernelia):1s Pachyomphalus:1s Omphaloptycha:1s Promathildia:1s Isocrinus:1c Mytilus:1s Costatoria:1s Diplochilus:1s Pseudomyoconcha:1s Hoernesia:1s Unicardium:1s Idahocolumbites:1a Ussurites:1a Discinisca:1s Placopsilina:1o Homomya:1s Modiolus:1s Pegmavalvula:1s Cosgriffius:1p Wasatchites:1a Parotosuchus:1p Procolophonichnium:1r Protopis:1s Sementiconcha:1s Grallator:1r Eubrontes:1r Kouphichnium:1o'],
      ['Chinle', 237.0, 201.4, 242.3, 201.4, 'shale and siltstone', 130, 1021, 'r610 f172 p114 l30 d29 o27 y20 s15 x4', 'Anaschisma:60p Leptosuchus:55r Typothorax:52r Calyptosuchus:36r Arganodus:36f Machaeroprosopus:33r Apachesaurus:26p Smilosuchus:20r Postosuchus:20r Araucarioxylon:17l Vancleavea:16r Shuvosaurus:14r Paratypothorax:13r Placerias:11y Poposaurus:11r Grallator:11r Revueltosaurus:10r Turseodus:8f Acaenasuchus:8r Triodus:7f Trilophosaurus:7r Desmatosuchus:6r Lasalichthys:6f Semionotus:6f Hesperosuchus:6r Rhynchosauroides:6r Chinlea:6f Zamites:5o Lonchidion:5f Cionichthys:5f Brachychirotherium:5r Rutiodon:5r Acrodus:5f Scutarx:4r Crosbysaurus:4r Lophionotus:4f Tecovasuchus:4r Equisetites:3l Podozamites:3o Australosomus:3f Reticulodus:3f Pseudotetrasauropus:3d Stagonolepis:3r Unio:3s Cladophlebis:2l Brachyphyllum:2l Ceratodus:2f Tanytrachelos:2r Krzyzanowskisaurus:2d Apatopus:2r Gwyneddichnium:2r Eubrontes:2r Antediplodon:2s Dromomeron:2r Doswellia:2r Kraterokheirodon:2y Hemicalypterus:2f Palacrodon:2r Tanaocrossus:2f Puercosuchus:2o Phlebopteris:1l Cynepteris:1o Pagiophyllum:1l Eoginkgoites:1l Nilssoniopteris:1o Dinophyton:1o Nilsonia:1l Selaginella:1l Dechellyia:1o Masculostrobus:1o Camposaurus:1r Parasuchus:1r Phoebodus:1f Gyrolepis:1f Chindesaurus:1d Tecovasaurus:1r Coelophysis:1r Lepidotes:1f Pentasauropus:1y Triasamnicola:1s Barrancapus:1d Lissodus:1f Acallosuchus:1r Colognathus:1y Protome:1r Pravusuchus:1r Rioarribasuchus:1r Uatchitodon:1r Adamanasuchus:1r Angistorhinus:1r Aricycas:1l Ancistronychus:1r Kataigidodon:1y Skybalonyx:1r Saurichthys:1f Eoanomoepus:1d Syntomiprosopus:1r Enoploclytia:1x Evazoum:1d Eosauropus:1d Funcusvermis:1p Microzemiotes:1r Eotephradactylus:1r Proganochelys:1r Sonselasuchus:1r'],
      ['Kayenta', 201.4, 184.2, 200.0, 181.8, 'sandstone', 99, 238, 'r132 d52 y34 f8 p6 o3 s2 x1', 'Scutellosaurus:23d Eubrontes:17r Dilophosaurus:13r Anomoepus:13d Grallator:12r Kayentachelys:12r Kayentatherium:10y Syntarsus:6r Kayentapus:6r Dinnebitodon:6y Oligokyphus:4y Edentosuchus:3r Eopneumatosuchus:2r Dilophosauripus:2r Sarahsaurus:2d Rhamphinion:1r Anchisauripus:1r Brasilichnium:1y Calsoyasuchus:1r Dinnetherium:1y Morganucodon:1y Kayentavenator:1r Eocaecilia:1p Prosalirus:1p Kayentasuchus:1r Unio:1s Batrachopus:1r Navajosphenodon:1r'],
      ['Navajo', 205.7, 174.7, 204.6, 166.0, 'sandstone (dune)', 605, 121, 'r80 d32 y5 o2 f1 s1', 'Grallator:24r Eubrontes:22r Anomoepus:15d Otozoum:7d Brasilichnium:4y Anchisauripus:3r Segisaurus:2r Navahopus:2d Batrachopus:2r Seitaad:1d Unio:1s Brachychirotherium:1r Eosauropus:1d Lacertipus:1r Kayentapus:1r Planolites:1o'],
      ['Carmel', 174.7, 161.5, 177.1, 161.5, 'limestone', 160, 761, 's681 c34 b18 e9 k8 r4 a3 w3 o1', 'Camptonectes:113s Liostrea:62s Pronoella:59s Vaugonia:52s Trigonia:50s Plagiostoma:32s Isognomon:19s Modiolus:16s Cossmannea:16s Rhabdocolpus:15s Cylindrobullina:15s Lyosoma:13s Tylostoma:11s Astarte:9s Pholadomya:9s Thracia:8s Microeciella:7b Lopha:7s Plicatula:7s Neocrassina_(Coelastarte):7s Neritina:7s Nucula:6s Myacites_(Pleuromya):6s Quenstedtia:5s Ostrea_(Liostrea):5s Patulopora:4b Mytilus:4s Globularia:4s Oncousoecia:3b Grammatodon:3s Mactromya:3s Gervillaria:3s Hamulus:3w Pinna:3s Tancredia:3s Cucullaea_(Idonearca):3s Carmelopodus:2r Tethyaster:2e Myophorella:2s Anomia:2s Lucina:2s Cercomya:2s Pseudomelania:2s Teinostomopsis:2s Pleurotomaria:2s Nododelphinula:2s Ooliticia:2s Stomatopora:1b Hyporosopora:1b Entalophora:1b Isocrinus:1c Goniomya:1s Myophorella_(Haidaia):1s Amberleya:1s Symmetrocapulus:1s Neridomus:1s Procerithium:1s Simplicidium:1b Stentorina:1s'],
      ['Morrison', 165.3, 143.1, 162.4, 143.1, 'shale and sandstone', 90, 301, 'd106 r99 m34 o23 l13 p9 f6 y4 s6 i1', 'Allosaurus:17r Camarasaurus:16d Apatosaurus:12d Stegosaurus:11d Camptosaurus:8d Glyptops:7r Dryosaurus:7d Diplodocus:5d Ceratosaurus:5r Barosaurus:5d Opisthias:4r Goniopholis:4r Pteraichnus:4r Czekanowskia:3l Amblotherium:3m Dryolestes:3m Brontopodus:3d Paramacellodus:3r Carpolithus:3o Callialasporites:2o Araucariacites:2l Marshosaurus:2r Stokesosaurus:2r Coelurus:2r Dinochelys:2r Triconolestes:2m Euthlastus:2m Eutretauranosuchus:2r Brachiosaurus:2d Glirodon:2m Haplocanthosaurus:2d Docodon:1y Equisetum:1l Coniopteris:1l Cladophlebis:1l Nilsonia:1l Brachyphyllum:1l Cerebropollenites:1o Exesipollenites:1o Microcachrydites:1o Dystrophaeus:1d Nanosaurus:1d Preprismatoolithus:1d Hoplosuchus:1r Latochara:1o Amplovalvata:1s Tanycolagreus:1r Dinehichnus:1d Cteniogenys:1r Schillerosaurus:1r Torvosaurus:1r Dorsetisaurus:1r Priacodon:1m Ctenacodon:1m Herpetairus:1m Araeodon:1m Rhadinosteus:1p Enneabatrachus:1p Theretairus:1r Therangospodus:1r Iridotriton:1p Stegopodus:1d Brontosaurus:1d Hispanosauropus:1r Valvata:1s Viviparus:1s Aclistochara:1o Stellatochara:1o Fruitadens:1d Fruitafossor:1m Hatcherichnus:1r Planolites:1o Behuninia:1l Jensensispermum:1o Sequoia:1o Hillistrobus:1l Morrisonnepa:1i Cifellilestes:1y Mymoorapelta:1d Athenar:1d'],
      ['Dakota', 143.1, 93.9, 133.7, 90.8, 'sandstone', 60, 609, 'r154 s120 m116 d99 f46 o32 a13 p11 l7 b4 x3 i1 e1 v1 k1', 'Cedaromys:17m Paracimexomys:15m Eolambia:12d Macroelongatoolithus:12r Bicuspidon:8r Serpula:8o Bryceomys:7m Spalacotheridium:7m Soleniscostrea:7s Spalacolestes:6m Dakotadens:6m Janumys:6m Sinbadelphys:6m Astroconodon:5m Corviconodon:5m Ameribaatar:5m Bernissartia:5r Caryocorbula:5s Cuspidaria:5s Fulpia:5s Parvilucina:5s Gryphaeostrea:5s Rhynchostreon:5s Culicolestes:5m Jugulator:4m Pseudohypolophus:4f Primaderma:4r Utahraptor:4r Membranipora:4b Lingula:4s Nuculana:4s Metoicoceras:4a Tenontosaurus:4d Tempskya:4l Adelodelphys:4m Hybodus:3f Lepidotes:3f Dimekodontosaurus:3r Gastonia:3d Ceratodus:3f Anatimya:3s Anomia:3s Craginia:3s Cymbophora:3s Flemingostrea:3s Neritina:3s Scalpellum:3x Spirorbis:3o Camptonectes:3s Phelopteria:3s Costagyra:3s Granocardium:3s Lopha:3s Cunningtoniceras:3a Richardoestesia:3r Cedarpelta:3d Fona:3d Spheroolithus:3d Albanerpeton:2p Bothriagenys:2r Harmodontosaurus:2r Moabosaurus:2d Cedarosaurus:2d Paronychodon:2r Sauropelta:2d Falcarius:2r Nedcolbertia:2r Barbatia:2s Modiolus:2s Pyrgulifera:2s Opis:2s Turritella:2s Aphrodina:2s Gyrodes:2s Pinna:2s Plicatula:2s Lepisosteus:2f Iguanacolossus:2d Yurgovuchia:2r Deinonychus:2r Continuoolithus:2r Scapanorhynchus:2f Squalicorax:2f Mesodma:1m Kokopellia:1m Cretorectolobus:1f Enchodus:1f Hypostylos:1r Animantarx:1d Naomichelys:1r Venenosaurus:1d Planicoxa:1d Nucula:1s Arca:1s Cucullaea_(Idonearca):1s Brachiodontes:1s Mytilus:1s Admetopsis:1s Voysa:1s Senis:1s Kummelonautilus:1a Corbula:1s Eulima:1s Eunaticina:1s Gervillia:1s Graphidula:1s Mecaster:1e Inoceramus_(Inoceramus):1s Limatula:1s Pseudocalycoceras:1a Yezoites:1a Calycoceras_(Calycoceras):1a Cyprimeria:1s Pholadomya:1s Plicatula_(Plicatula):1s Peloroplites:1d Polydora:1o Cyclorisma:1s Lima:1s Pseudoptera:1s Hoplitosaurus:1d Cedrorestes:1d Dicothodon:1r Abydosaurus:1d Brontomerus:1d Brontopodus:1d Hippodraco:1d Polyacrodus:1f Cycadeoidea:1o Mesembrioxylon:1o Palaeopiceoxylon:1o Icacinoxylon:1l Paraphyllanthoxylon:1l Pariadens:1m Geminiraptor:1r Siats:1r Semionotus:1f Amia:1f Glyptops:1r Toxolophosaurus:1r Dakotasuchus:1r Mierasaurus:1d Cifelliodon:1m Moros:1r Acrocanthosaurus:1r Iani:1d Aquatilavipes:1v Pycnodonte:1s Exogyra:1s Calycoceras:1a Calycoceras_(Proeucalycoceras):1a Undulatoolithus:1r Mycomorphoolithus:1r Cretodus:1f Cretalamna:1f Leptostyrax:1f Cretoxyrhina:1f Ischyrhiza:1f Chiloscyllium:1f'],
      ['Tropic', 100.5, 89.8, 95.5, 93.9, 'shale', 300, 468, 's344 a76 o21 f13 r10 k3 x1', 'Lucina:30s Pycnodonte:26s Drepanocheilus:24s Inoceramus_(Inoceramus):21s Turritella:20s Corbula:18s Phelopteria:16s Exogyra:15s Sciponoceras:14a Neocardioceras:13a Inoceramus:12s Camptonectes:10s Euspira:10s Metoicoceras:9a Mytiloides:9s Astarte:6s Gryphaeostrea:5s Serpula:5o Solemya:5s Euomphaloceras:5a Plicatula:5s Placenticeras:5a Ostrea:5s Liopistha_(Psilomya):4s Ptychodus:4f Allocrioceras:3a Pholadomya:3s Nemodon:3s Worthoceras:3a Trochocyathus_(Platycyathus):3k Kamerunoceras:3a Stomohamites:3a Cymbophora:2s Pseudoptera:2s Legumen:2s Liopistha:2s Cerithiopsis:2s Pseudocalycoceras:2a Pseudaspidoceras:2a Anomia:2s Scalamagnus:2r Brachauchenius:2r Alzadites:2a Pycnodonte_(Phygraea):2s Arrhoges:2s Paranomotodon:2f Plesiopinna:1s Gervillia:1s Protocardia:1s Syncyclonema:1s Aucellina:1s Lima:1s Mesostoma:1o Cylichna:1s Perissoptera:1s Anchura:1s Eunaticina:1s Neocrioceras:1a Anisomyon:1s Trinacromerum:1r Pseudomelania:1s Nymphalucina:1s Chondrites:1o Borissjakoceras:1a Rhynchostreon:1s Planolites:1o Calycoceras_(Calycoceras):1a Plicatula_(Plicatula):1s Thalassinoides:1o Nuculana:1s Geltena:1s Parmicorbula:1s Sexta:1s Larma:1s Dentalium:1s Nothronychus:1r Proplacenticeras:1a Mammites:1a Eopolycotylus:1r Palmulasaurus:1r Gillicus:1f Sarabosaurus:1r Drepanochilus:1s Watinoceras:1a Xiphactinus:1f'],
      ['Wahweap', 83.6, 72.2, 86.7, 84.1, 'sandstone', 350, 232, 'm87 r49 d28 f24 p23 s9 o9 x2 l1', 'Cimolodon:11m Symmetrodontoides:7m Cimolomys:6m Mesodma:5m Alphadon:5m Varalphadon:4m Anchistodelphys:4m Scotiophryne:4p Meniscoessus:3m Paracimexomys:3m Picopsis:3m Cimexomys:3m Iugomortiferum:3m Paranyctoides:3m Turgidodon:3m Chiloscyllium:3f Cristomylus:3f Cedaromys:3m Protalphadon:3m Nezpercius:3p Contogenys:2r Chamops:2r Compsemys:2r Eoalphadon:2m Diabloceratops:2d Melvius:2f Campeloma:2s Lepidosteus:2f Bryceomys:1m Pediomys:1m Iqualadelphis:1m Litakis:1r Odaxosaurus:1r Meniscognathus:1r Leptochamops:1r Naomichelys:1r Parasaniwa:1r Columbusia:1f Texatrygon:1f Amia:1f Scapherpeton:1p Filikomys:1m Aenigmadelphys:1m Apistodon:1m Aquiladelphis:1m Zygiocuspis:1m Acristavus:1d Adelolophus:1d Machairoceratops:1d Arvinachelys:1r Denazinemys:1r Neurankylus:1r Basilemys:1r Elliptio_(Plesielliptio):1s Goniobasis:1s Opisthotriton:1p Hadrosauropodus:1d Cantioscyllium:1f Hybodus:1f Paralbula:1f Sequoia:1o Araucaria:1l Lythronax:1r Viviparus:1s Physa:1s Cercidiphyllum:1o'],
      ['Kaiparowits', 83.6, 72.2, 84.1, 66, 'sandstone and mudstone', 675, 331, 'r171 m51 d38 p34 f23 s9 o3 l1 x1', 'Denazinemys:12r Adocus:12r Utahceratops:9d Neurankylus:9r Compsemys:9r Cimolodon:6m Mesodma:5m Turgidodon:5m Alphadon:5m Helopanoplia:5r Basilemys:5r Paracimexomys:4m Gypsonictops:4m Peneteius:4r Gryposaurus:4d Albanerpeton:4p Boremys:4r Theatonius:4p Opisthotriton:4p Avitotherium:3m Paranyctoides:3m Chamops:3r Palaeoscincosaurus:3r Teratophoneus:3r Odaxosaurus:3r Scotiophryne:3p Cimolomys:2m Cimexomys:2m Varalphadon:2m Aenigmadelphys:2m Parasaurolophus:2d Leptochamops:2r Iqualadelphis:2m Kosmoceratops:2d Arvinachelys:2r Exostinus:2r Aspideretoides:2r Scapherpeton:2p Myledaphus:2f Deinosuchus:2r Coriops:2f Estesesox:2f Meniscoessus:1m Symmetrodontoides:1m Hagryphus:1r Osteocallis:1o Ornithomimus:1r Tripennaculus:1r Eodelphis:1m Meniscognathus:1r Nasutoceratops:1d Talos:1r Leidyosuchus:1r Bothriagenys:1r Parasaniwa:1r Lutemys:1r Lisserpeton:1p Akainacephalus:1d Mirarce:1r Thescelus:1r Melvius:1f Lepisosteus:1f Hutchemys:1r Gilmoremys:1r Viviparus:1s Chiloscyllium:1f Habrosaurus:1p Prodesmodon:1p Brachychampsa:1r Chelonia:1r'],
      ['Claron', 56.0, 51.1, 54.0, 27.3, 'limestone', 325, 18, 's5 m5 f3 r2 o2 p1', 'Knightomys:2m Peradectes:1m Peratherium:1m'],
    ];

    /* ======================= THE UNITS' PUBLISHED AGES =======================
     * THE AGE THE STAGE PRINTS. Every one of the 18 units now has a published
     * age range here, and nothing on the stage may print `ageBase`/`ageTop`,
     * which are something else entirely (see below).
     *
     * WHY. `ageBase`/`ageTop` are the span the Paleobiology Database dates a
     * unit's FINDS to, and PBDB bins an occurrence to the coarsest interval its
     * collection is resolved to. One Permian-wide record therefore stretched the
     * Hermit to 358.86-251.902 Ma — 107 Myr for a unit that is about 6 Myr — and
     * a cliff read bottom to top printed ages that ran BACKWARDS at EIGHT of the
     * seventeen boundaries: Bright Angel->Muav, Redwall->Hermit, Hermit->
     * Coconino, Coconino->Kaibab, Kayenta->Navajo, Carmel->Morrison,
     * Dakota->Tropic and Wahweap->Kaiparowits. Macrostrat's `unitBaseMa`/
     * `unitTopMa` is no better: also eight inversions, a different eight (it
     * adds Moenkopi->Chinle and Navajo->Carmel and keeps five of the others).
     * Neither field can be shown as a unit's age. Both are kept because both are
     * honest data about something — what the finds are dated to, and what the
     * published columns compile to — but only AGE_LIT is an age.
     *
     * `estimate: true` means no published range for the UNIT ITSELF was found;
     * `from` then says exactly what the bounds were read off. Sources marked
     * [read] were opened; [cited] are from a search result I could quote.
     *
     * Reading up the cliff these are non-increasing at sixteen of the seventeen
     * boundaries. The one overlap is real, not an error — see OVERLAPS and
     * OVERLAP_SAY.                                                          */
    var AGE_LIT = {
      'Bright Angel': { base: 507.0, top: 502.0,
        src: 'Karlstrom, Mohr, Schmitz, Sundberg, Rowland, Hagadorn, Foster, Crossey, Dehler & ' +
          'Blakey 2020, Geology 48:425-430 [read]: "the Bright Angel Formation contains ' +
          'Olenellus, Glossopleura, and Ehmaniella biozones and is ca. 507-502 Ma", bracketed ' +
          'by CA-ID-TIMS detrital-zircon maximum depositional ages of <=508.19+/-0.39 Ma ' +
          '(eastern Grand Canyon) and <=506.64+/-0.32 Ma. The NPS compilation (Karlstrom, ' +
          'Crossey, Mathis & Bowman 2021, NPS/GRCA/NRR-2021/2246, Table 8) gives 506 Ma, ' +
          'range 505-507 [read]' },
      Muav: { base: 502.0, top: 499.0,
        src: 'Karlstrom et al. 2020, Geology 48:425-430 [read]: "the Muav Formation contains ' +
          'Bolaspidella and Cedaria biozones and is ca. 502-499 Ma". NPS 2021 Table 8: 504 Ma, ' +
          'range 503-505 [read]. The whole Tonto Group is about 4 Myr (ca. 508-504 Ma), not ' +
          'the 40-60 Myr of McKee & Resser 1945' },
      'Temple Butte': { base: 385.0, top: 375.0,
        src: 'NPS 2021 (Karlstrom, Crossey, Mathis & Bowman, Telling Time at Grand Canyon ' +
          'National Park: 2020 Update, NPS/GRCA/NRR-2021/2246) Table 8 [read]: Middle-Late ' +
          'Devonian, 385 Ma, range 375-385' },
      Redwall: { base: 340.0, top: 335.0, estimate: true,
        from: 'the NPS table gives the point age 340 Ma but an "age range" of 335-338 Ma, ' +
          'which does not contain its own point age. I have taken 340-335 as the span its two ' +
          'figures bracket, and marked it an estimate rather than silently pick one',
        src: 'NPS 2021 Table 8 [read]: Late Early-Middle Mississippian, 340 Ma, range given ' +
          'as 335-338 Ma' },
      Hermit: { base: 290.0, top: 284.0,
        src: 'NPS 2021 Table 8 [read]: Early Permian, 285 Ma, range 284-290. Replaces the ' +
          'database find-span of 358.86-251.902 Ma, which was 107 Myr of a ~6 Myr unit' },
      Coconino: { base: 282.0, top: 276.0,
        src: 'NPS 2021 Table 8 [read]: Early Permian, 280 Ma, range 276-282; the same page ' +
          'notes tetrapod traces "from the Early Permian biochron (approximately 280 Ma)"' },
      Kaibab: { base: 273.0, top: 269.0,
        src: 'NPS 2021 Table 8 [read]: Early Middle Permian (Roadian), 270 Ma, range 269-273. ' +
          'Replaces the database find-span 298.9-251.902 Ma. This is the change that moves ' +
          'the trilobite arithmetic — see TRILOBITE_SPAN' },
      Moenkopi: { base: 246.8, top: 241.5,
        src: 'Haque, Kent, Olsen, Lepre, Mundil, Rasmussen, Irmis & Gehrels 2021 [cited], ' +
          'magnetostratigraphy of the Moenkopi Formation from the Colorado Plateau Coring ' +
          'Project core: "The MF spans, at most, the earliest Anisian (Aegean) to latest ' +
          'Anisian (Illyrian)/earliest Ladinian stages (ca. 246.8 to 241.5 Ma)", with a ' +
          'CA-TIMS date of 241.38+/-0.43 Ma in the uppermost magnetozone. Supersedes ' +
          'McKee 1954 (USGS PP 197), which read the unit as Early Triassic' },
      Chinle: { base: 227.6, top: 205.0,
        src: 'Ramezani, Hoke, Fastovsky, Bowring, Therrien, Dworkin, Atchley & Nordt 2011, ' +
          'GSA Bulletin 123:2142 [cited]: ID-TIMS U-Pb on nine tuffaceous beds; base of the ' +
          'Blue Mesa Member ca. 225 Ma, Black Forest Bed 209.93+/-0.26 Ma, top of the ' +
          'Petrified Forest Member <=208 Ma. Atchley et al. 2013 and a later revision put the ' +
          'start of deposition shortly before 227.604+/-0.082 Ma. Rasmussen et al. 2021, GSA ' +
          'Bulletin 133:539 (PFNP-1A core): under both of their age models none of the ' +
          'preserved Chinle at Petrified Forest is Carnian (>227 Ma)',
        caveat: 'the age of the lowest Chinle is argued over: Kent et al. 2019 find the ' +
          'published U-Pb dates run several million years older than the magnetochronology' },
      Kayenta: { base: 201.5, top: 200.5, estimate: true,
        from: 'no published radioisotopic range for the Kayenta was found. These bounds are ' +
          'read off its neighbours: below the Navajo\'s oldest dated carbonate (200.5+/-1.5 Ma) ' +
          'and above the top of the Chinle. Parrish et al. 2019 report that "the Wingate, ' +
          'Kayenta, and lower Navajo near Moab were deposited quickly, possibly in about a ' +
          'million years or less", which is where the 1 Myr span comes from',
        src: 'bracketed from Parrish, Rasbury, Chan & Hasiotis 2019, Geology 47:1015-1019 ' +
          '[cited]; a 2019 GSA abstract notes the Kayenta "has yielded very different results ' +
          'depending on location", so a single range for it is not yet publishable',
        caveat: 'the Kayenta has no dated ash bed of its own; this range is read off the ' +
          'rocks above and below it' },
      Navajo: { base: 200.5, top: 195.0,
        src: 'Parrish, Rasbury, Chan & Hasiotis 2019, Geology 47:1015-1019 [cited]: U-Pb on ' +
          'interdune carbonates in southeastern Utah give 200.5+/-1.5 Ma (Hettangian) about ' +
          '65 m above the base and 195.0+/-7.7 Ma (Sinemurian) — "the first reported from the ' +
          'Navajo erg and the oldest ages reported for this formation"',
        caveat: 'these dates are much older than the Sinemurian-Toarcian age the Navajo was ' +
          'long given, and the base of the erg is time-transgressive, getting younger westward' },
      Carmel: { base: 170.0, top: 164.0, estimate: true,
        from: 'one dated ash inside the unit (166.3+/-0.8 Ma) plus its stage assignment (late ' +
          'Bajocian to early Callovian). The bounds are rounded out from that ash and from ' +
          'the Temple Cap below it (177.8-171.4 Ma; Harris Wash Member ash 171.09+/-0.49 Ma)',
        src: 'Kowallis, Christiansen & Deino 1993 [cited] (altered volcanic ash beds, Middle ' +
          'Jurassic, southwestern Utah): sanidine single-crystal laser-probe 40Ar/39Ar on bed ' +
          'GUN-F near Gunlock, Utah = 166.3+/-0.8 Ma (2 sigma); stage assignment from USGS ' +
          'Geolex (late Bajocian-early Callovian)' },
      Morrison: { base: 157.0, top: 149.0,
        src: 'Trujillo & Kowallis 2015, Geology of the Intermountain West 2:1-8, ' +
          'doi:10.31711/giw.v2.pp1-8 [read]: nine recalibrated 40Ar/39Ar ages spanning ' +
          '156.84+/-0.59 Ma (lowest, Tidwell Member) to 149.74+/-0.64 Ma (highest, Brushy ' +
          'Basin Member), recalibrated to current decay constants so they can be compared ' +
          'with U-Pb' },
      Dakota: { base: 98.0, top: 95.0, estimate: true,
        from: 'one dated bentonite in the middle of the unit near Tropic (96.06+/-0.30 Ma) ' +
          'plus the late Cenomanian age of its uppermost, marine beds. The bounds are rounded ' +
          'out from that single ash',
        src: 'Elder (USGS) [cited]: sanidine 40Ar/39Ar laser fusion on a bentonite about ' +
          '2 miles south of Tropic, Utah = 96.06+/-0.30 Ma, late early Cenomanian; a USGS ' +
          'field-trip guide gives 95.97+/-0.22 Ma for the same area. Grand Staircase-Escalante ' +
          'NM: "the oldest marine fossils occur in the upper beds of the Dakota Formation, ' +
          'which are of late Cenomanian age"' },
      Tropic: { base: 95.0, top: 91.5, estimate: true,
        from: 'the unit\'s ammonite zones rather than a dated bed inside it: latest Cenomanian ' +
          '(Neocardioceras juddii) at its base through the middle Turonian. Anchored on the ' +
          'Cenomanian-Turonian boundary, placed at 93.1+/-0.3 Ma by Kowallis et al. 1995 from ' +
          'bentonites bracketing it (juddii-zone bentonite 93.33+/-0.50 Ma; basal-Turonian ' +
          'bentonite immediately above the first Mytiloides 93.46+/-0.60 Ma)',
        src: 'Kowallis, Christiansen, Deino, Zhang & Everett 1995 [cited] (age of the ' +
          'Cenomanian-Turonian boundary in the Western Interior); USGS Geolex assigns the ' +
          'Tropic Shale a latest Cenomanian age on Neocardioceras juddii' },
      Wahweap: { base: 81.0, top: 76.0,
        src: 'Jinnah, Roberts, Deino, Larsen, Link & Fanning 2009, Cretaceous Research ' +
          '30:287-299 [cited]: a devitrified ash about 40 m above the base gives 40Ar/39Ar = ' +
          '80.1+/-0.3 Ma, and with detrital-zircon U-Pb they bracket deposition between about ' +
          '81 and 76 Ma',
        caveat: 'later work argues these dates are too young: Albright & Titus 2016 ' +
          '(magnetostratigraphy) and Beveridge et al. (CA-ID-TIMS) put a marker horizon more ' +
          'than a million years older. This is the least settled figure in the table, and it ' +
          'is the one that overlaps the Kaiparowits' },
      Kaiparowits: { base: 76.6, top: 74.5,
        src: 'Roberts, Sampson, Deino, Bowring & Buchwaldt 2013 [cited] (recalibrated ash ' +
          'beds, ~76.6-74.5 Ma); the first dating, Roberts, Deino & Chan 2005, Cretaceous ' +
          'Research 26:307-318, gave ca. 76.1-74.0 Ma' },
      Claron: { base: 56.0, top: 40.0, estimate: true,
        from: 'no dated ash bed and no U-Pb depositional age for the Claron was found — the ' +
          'published U-Pb work on it is detrital-zircon PROVENANCE, which dates its sources, ' +
          'not its deposition. The bounds are the Eocene epoch as its fossils place it: a 2018 ' +
          'GSA abstract calls the Claron below the uppermost white limestone "most likely ' +
          'early Eocene" on fossil mammals, charophytes and ostracods (the charophytes alone ' +
          'allow late Paleocene). Davis & Pollock 2000 note it is Eocene at Bryce Canyon but ' +
          'ranges regionally from Paleocene to middle Oligocene',
        src: 'fossil mammals, charophytes and ostracods (2018 GSA Rocky Mountain/Cordilleran ' +
          'abstract 313654); Davis & Pollock 2000 via USGS [cited]',
        caveat: 'the Claron has no dated ash; its age comes from fossils, and its uppermost ' +
          'white limestone is the least certain part' }
    };

    /* The one place two neighbouring published ranges overlap. It is not an
     * error: the two ranges come from two different dating campaigns on two
     * different units, and the Wahweap's young bound is the one later work says
     * is too young. The stage must not hide it. */
    var OVERLAPS = [{ lower: 'Wahweap', upper: 'Kaiparowits', byMa: 0.6 }];

    /* The sentence the stage prints when two neighbouring ranges overlap. The
     * rocks' ORDER is seen; the NUMBERS are measured, and measurements carry a
     * margin that the order does not. */
    var OVERLAP_SAY = 'These two ages overlap, and the rocks do not: the Kaiparowits lies on ' +
      'top of the Wahweap everywhere you can see them touch, so it is younger. The ages ' +
      'overlap because each one was measured separately, from a different ash bed, with its ' +
      'own margin of error — and a formation is not laid down everywhere at once. Which rock ' +
      'is on top is something you can see; how many million years old it is, is something we ' +
      'measure, and measurements come with a margin.';
    var OVERLAP_SAY_SHORT = 'The ages overlap; the rocks do not. We can SEE which layer is on ' +
      'top. The numbers are measured from different ash beds, and each carries its own margin ' +
      'of error.';

    /* Consequence of putting the Kaibab at its published age. The sheet's 8F-2 b
     * Problem used two FIND SPANS (515-487 and 299-252) and got 515 - 252 = 263.
     * With the units' published ages the same question is 507 - 269 = 238. The
     * teaching point is untouched; only the arithmetic moves. */
    var TRILOBITE_SPAN = {
      oldestUnit: 'Bright Angel', oldestMa: 507.0,
      youngestUnit: 'Kaibab', youngestMa: 269.0,
      spanMa: 238.0, wasSpanMa: 263.0,
      say: 'About 507 - 269 = 238 million years, and the last layer they are in is their last ' +
        'appearance here, not necessarily on Earth.',
      note: 'the old 263 Myr came from the database find spans (515-487 and 299-252), not ' +
        'from the units\' published ages'
    };

    var UNITS = UNIT_ROWS.map(function (row, i) {
      var kinds = row[9] ? row[9].split(' ').map(function (s) {
        var m = /^(.+):(\d+)([a-z])$/.exec(s);
        return { genus: m[1].replace(/_/g, ' '), finds: +m[2], group: m[3] };
      }) : [];
      var byGroup = {}, finds = 0, k, m;
      (row[8] ? row[8].split(' ') : []).forEach(function (s) {
        m = /^([a-z])(\d+)$/.exec(s); byGroup[m[1]] = +m[2];
      });
      for (k = 0; k < kinds.length; k++) finds += kinds[k].finds;
      return {
        index: i, name: row[0], ageTop: row[2], ageBase: row[1],
        unitBaseMa: row[3], unitTopMa: row[4], rock: row[5],
        thicknessM: row[6] || null, finds: row[7], kinds: kinds,
        findsWithGenus: finds, byGroup: byGroup,
        kindCount: kinds.length,
        ageLit: AGE_LIT[row[0]] || null,
        /* THE AGE. Every unit has a published range now, so this is always the
         * published one. `ageBase`/`ageTop` above are the span the database
         * dates the FINDS to and `unitBaseMa`/`unitTopMa` are Macrostrat's
         * compilation — neither is this unit's age, and neither may be printed
         * as one. See the comment on AGE_LIT. */
        ageMaBase: AGE_LIT[row[0]] ? AGE_LIT[row[0]].base : null,
        ageMaTop: AGE_LIT[row[0]] ? AGE_LIT[row[0]].top : null,
        ageEstimate: !!(AGE_LIT[row[0]] && AGE_LIT[row[0]].estimate),
        ageCaveat: (AGE_LIT[row[0]] && AGE_LIT[row[0]].caveat) || null,
        midMa: AGE_LIT[row[0]]
          ? (AGE_LIT[row[0]].base + AGE_LIT[row[0]].top) / 2
          : (row[1] === null ? null : (row[1] + row[2]) / 2)
      };
    });
    var BY_NAME = {};
    UNITS.forEach(function (u) { BY_NAME[u.name] = u; });

    function unit(nameOrIndex) {
      if (typeof nameOrIndex === 'number') return UNITS[nameOrIndex] || null;
      return BY_NAME[nameOrIndex] || null;
    }
    function groupCount(u, g) { return (unit(u).byGroup[g] || 0); }

    /* Where a group is found in this cliff, by the frozen data: the lowest and
     * highest unit holding it. This is a FIRST and LAST APPEARANCE IN THIS
     * CLIFF, not on Earth.
     *   The Ma figures come from the units' PUBLISHED ages. They used to come
     * from ageBase/ageTop, the find spans, which is the same fault that made
     * the cliff print ages out of order — a span bar drawn from them was as
     * wrong as the labels were. `firstMaFinds`/`lastMaFinds` keep the old
     * figures for anything that genuinely wants the find span.             */
    function spanOf(group) {
      var lo = -1, hi = -1, i;
      for (i = 0; i < UNITS.length; i++) if (UNITS[i].byGroup[group]) { if (lo < 0) lo = i; hi = i; }
      if (lo < 0) return null;
      return {
        group: group, name: GROUP_NAMES[group], longName: GROUP_LONG[group] || GROUP_NAMES[group],
        firstUnit: UNITS[lo].name, lastUnit: UNITS[hi].name,
        firstMa: UNITS[lo].ageMaBase, lastMa: UNITS[hi].ageMaTop,
        spanMa: UNITS[lo].ageMaBase - UNITS[hi].ageMaTop,
        firstMaFinds: UNITS[lo].ageBase, lastMaFinds: UNITS[hi].ageTop,
        estimate: UNITS[lo].ageEstimate || UNITS[hi].ageEstimate,
        unitsFrom: lo, unitsTo: hi
      };
    }

    /* dig(seed, {unit, hours, sieve, hunting})
     * A dig of so many hours. ESTIMATE: FINDS_PER_HOUR is a teaching rate, not
     * a measured one. Everything else is the frozen data: the dig draws records
     * from that unit's own list, so more hours find more kinds, a short dig can
     * make a kind look absent, and a coarse sieve loses the small animals.  */
    var FINDS_PER_HOUR = 1.2;
    function dig(seed, o) {
      o = o || {};
      var u = unit(o.unit === undefined ? 0 : o.unit);
      if (!u) throw new Error('no such rock unit');
      var hours = Math.max(0, o.hours === undefined ? 10 : o.hours);
      var sieve = o.sieve || 'fine', hunting = o.hunting || 'all';
      var r = rng(seed + ':' + u.name + ':' + sieve + ':' + hunting);
      var pool = [], i, j, k;
      for (i = 0; i < u.kinds.length; i++) {
        k = u.kinds[i];
        if (sieve === 'big' && SMALL[k.group]) continue;
        if (hunting !== 'all' && k.group !== hunting) continue;
        for (j = 0; j < k.finds; j++) pool.push(k);
      }
      // the share of the unit's records this dig could reach at all
      var reachable = pool.length / Math.max(1, u.findsWithGenus);
      var n = poisson(r, FINDS_PER_HOUR * hours * reachable), found = {}, order = [], got;
      for (i = 0; i < n; i++) {
        k = pool[Math.floor(r() * pool.length)];
        if (!k) break;
        if (!found[k.genus]) { found[k.genus] = { genus: k.genus, group: k.group, finds: 0 }; order.push(found[k.genus]); }
        found[k.genus].finds++;
      }
      got = order.slice().sort(function (a, b) { return b.finds - a.finds; });
      var groups = {};
      got.forEach(function (x) { groups[x.group] = (groups[x.group] || 0) + x.finds; });
      return {
        unit: u.name, hours: hours, sieve: sieve, hunting: hunting,
        specimens: n, kinds: got.length, found: got, byGroup: groups,
        kindsInUnit: u.kinds.length,
        share: u.kinds.length ? got.length / u.kinds.length : 0,
        says: got.length === 0
          ? 'nothing found - and nothing found is not nothing there'
          : got.length + ' kinds in ' + hours + ' hours of work',
        estimate: 'the rate of ' + FINDS_PER_HOUR + ' finds an hour is an estimate; the list dug from is the real one'
      };
    }


    // =============================================================== part 3
    /* Three fins, 20 million years apart. The bones are described from the
     * published accounts; the lengths are ESTIMATES scaled to the published
     * body sizes, because the bone-by-bone measurements are in papers that
     * could not be opened here (Nature and PNAS both refused). What IS
     * published and used: which bones are present, in what order, and what the
     * joints could do. Any length below is marked estimate; nothing here is
     * presented as a measurement.                                          */
    var FINS = [
      {
        key: 'eusthenopteron', name: 'Eusthenopteron', ageMa: 385,
        ageSrc: 'Escuminac Formation, Miguasha, late Frasnian; the sheet\'s 385 Ma',
        bodyLengthM: 1.0, bodyLength_estimate: true,
        bones: ['humerus', 'ulna', 'radius', 'two short radials', 'fin rays'],
        raysStartAfter: 3,            // fin rays begin right after the forearm
        digits: 0, wrist: false,
        canPushUp: false,
        says: 'one upper bone, two below it, then the fin rays begin at once',
        src: 'Andrews & Westoll 1970, Trans R Soc Edinb 68:207 (not opened here; ' +
          'bone list as given in every later description)'
      },
      {
        key: 'tiktaalik', name: 'Tiktaalik', ageMa: 375,
        ageSrc: 'Fram Formation, Ellesmere Island, late Frasnian; Daeschler, Shubin & Jenkins 2006, Nature 440:757',
        bodyLengthM: 2.0, bodyLength_estimate: true,
        bones: ['humerus', 'ulna', 'radius', 'ulnare', 'intermedium', 'wrist radials', 'fin rays'],
        raysStartAfter: 6, digits: 0, wrist: true,
        canPushUp: true,
        says: 'the bones beyond the elbow spread into a wrist, and the fin rays are still on the end',
        src: 'Shubin, Daeschler & Jenkins 2006, Nature 440:764: the fin is "morphologically and ' +
          'functionally transitional", and could adopt a limb-like substrate-supported stance with ' +
          'the shoulder and elbow flexed and the distal skeleton extended'
      },
      {
        key: 'acanthostega', name: 'Acanthostega', ageMa: 365,
        ageSrc: 'Britta Dal Formation, East Greenland, Famennian; the sheet\'s 365 Ma',
        bodyLengthM: 0.6, bodyLength_estimate: true,
        bones: ['humerus', 'ulna', 'radius', 'ulnare', 'intermedium', 'wrist bones', 'eight digits'],
        raysStartAfter: null, digits: 8, wrist: true,
        canPushUp: false,             // a limb, but not one that held the body up on land
        says: 'the fin rays are gone and there are eight digits - a leg that still worked in water',
        src: 'Coates & Clack 1990, Nature 347:66 (eight digits); Coates 1996, Trans R Soc Edinb 87:363'
      }
    ];
    /* Joint ranges. ESTIMATE: no published angle-by-angle range was readable
     * here. The ordering is what the published functional claims support:
     * the elbow and wrist of Tiktaalik bend far enough to prop the body, the
     * fin of Eusthenopteron does not, and Acanthostega's limb bends further
     * still but its shoulder could not hold it up on land.                 */
    var JOINTS = {
      eusthenopteron: { shoulder: [-20, 35], elbow: [0, 25], wrist: [0, 0], estimate: true },
      tiktaalik: { shoulder: [-25, 55], elbow: [0, 65], wrist: [0, 45], estimate: true },
      acanthostega: { shoulder: [-30, 60], elbow: [0, 90], wrist: [0, 70], estimate: true }
    };
    function fin(key) {
      var i;
      for (i = 0; i < FINS.length; i++) if (FINS[i].key === key || FINS[i].name === key) return FINS[i];
      return null;
    }
    /* Can this fin hold the body up, with the joints set where the student put
     * them? The published claim is about Tiktaalik only; the others follow
     * from whether a wrist exists at all. */
    function pushUp(key, angles) {
      var f = fin(key), j = JOINTS[f.key], a = angles || {};
      var elbow = a.elbow === undefined ? j.elbow[1] : a.elbow;
      var wrist = a.wrist === undefined ? j.wrist[1] : a.wrist;
      var ok = f.canPushUp && elbow >= 30 && wrist >= 20;
      return {
        holds: ok, elbow: elbow, wrist: wrist,
        says: ok ? 'the fin props the body clear of the mud'
          : (!f.wrist ? 'no wrist: the fin bends, but the body stays down'
            : 'the joints are not set far enough to take the weight'),
        estimate: true
      };
    }

    /* The real search. Rocks of the right age, laid down in rivers or a delta,
     * and now bare at the surface. Ellesmere Island, Nunavut: the team worked
     * the Fram Formation from 1999 and found Tiktaalik in 2004.            */
    var SEARCH = {
      windowMa: [420, 360], bestMa: [385, 365],
      rockWanted: 'river/delta', exposureWanted: 'exposed',
      seasonsBefore: 4, foundInSeason: 5,
      seasons: '1999, 2000, 2002 and 2004 field seasons on Ellesmere Island; Tiktaalik was found in 2004',
      src: 'Daeschler, Shubin & Jenkins 2006, Nature 440:757 (Fram Formation, Ellesmere Island, Nunavut)',
      hitRatePerSeason: 0.2, hitRate_estimate: true,
      hitRate_why: 'ESTIMATE from the one real sequence: four seasons without, found in the fifth'
    };
    var TRACKS = {
      where: 'Zachelmie quarry, Swietokrzyskie Mountains, Poland',
      ageMa: 395, ageRange: [395, 390],
      says: 'footprints with digits, older than all three fins: the walking foot is older than the best fin we have',
      src: 'Niedzwiedzki, Szrek, Narkiewicz, Narkiewicz & Ahlberg 2010, Nature 463:43 (Wojciechowice Formation, Eifelian)',
      argument: 'Lucas 2015 argued they are fish nests or feeding traces; Qvarnstrom et al. 2018 and ' +
        'Ahlberg 2019 defend the tetrapod reading. The argument is not settled, and the lab says so.'
    };
    /* dig(seed, {ageMa, rock, exposure, seasons}) — does the expedition find
     * anything? Only the right age, the right rock and bare ground work.   */
    function expedition(seed, o) {
      o = o || {};
      var r = rng(seed + ':' + o.ageMa + ':' + o.rock + ':' + o.exposure);
      var seasons = Math.max(1, Math.min(8, o.seasons === undefined ? 1 : o.seasons));
      var inWindow = o.ageMa <= SEARCH.windowMa[0] && o.ageMa >= SEARCH.windowMa[1];
      var inBest = o.ageMa <= SEARCH.bestMa[0] && o.ageMa >= SEARCH.bestMa[1];
      var rightRock = o.rock === SEARCH.rockWanted;
      var exposed = (o.exposure || 'exposed') === SEARCH.exposureWanted;
      var p = (inWindow && rightRock && exposed) ? (inBest ? SEARCH.hitRatePerSeason : SEARCH.hitRatePerSeason / 2) : 0;
      var found = 0, firstSeason = null, s;
      for (s = 1; s <= seasons; s++) if (!found && r() < p) { found = 1; firstSeason = s; }
      return {
        ageMa: o.ageMa, rock: o.rock, exposure: o.exposure || 'exposed', seasons: seasons,
        chancePerSeason: p, found: !!found, foundInSeason: firstSeason,
        why: !inWindow ? 'rock of this age holds nothing of this kind'
          : !rightRock ? 'this kind lived in rivers and deltas; this rock was laid down somewhere else'
            : !exposed ? 'the rock is there, but it is buried or under ice'
              : (found ? 'a skull in the cliff face' : 'five field seasons can come back with nothing'),
        estimate: true
      };
    }

    // =============================================================== part 4
    /* The walk: 1 metre for every million years, 538.8 m long (the base of the
     * Cambrian, ICS/PBDB timescale). Period boundaries are the frozen copy of
     * paleobiodb.org/data1.2/intervals/list.csv?scale=1 (23 December 2026). */
    var WALK = { metres: 538.8, metresPerMa: 1, earthMa: 4540, earthSrc: 'the Earth is about 4,540 million years old' };
    var PERIODS = [                                   // oldest first, as the walk runs
      ['Cambrian', 538.8, 486.9], ['Ordovician', 486.9, 443.1], ['Silurian', 443.1, 419.6],
      ['Devonian', 419.6, 358.9], ['Carboniferous', 358.9, 298.9], ['Permian', 298.9, 251.9],
      ['Triassic', 251.9, 201.4], ['Jurassic', 201.4, 143.1], ['Cretaceous', 143.1, 66],
      ['Paleogene', 66, 23.03], ['Neogene', 23.03, 2.58], ['Quaternary', 2.58, 0]
    ].map(function (p) { return { name: p[0], baseMa: p[1], topMa: p[2] }; });

    /* What is in the tray. `from`/`to` are in millions of years.
     * basis 'database' = the frozen Paleobiology Database pull (the span the
     * kind is CERTAIN to cover: the youngest date its oldest find could have,
     * to the youngest date its youngest find could have).
     * basis 'published' = a dated paper, because the database's own record is
     * contaminated or coarser than the lab needs. Each says which.         */
    var TRAY = [
      { key: 'trilobite', name: 'a trilobite', from: 521, to: 251.9, basis: 'database',
        src: 'PBDB Trilobita: oldest find 538.8-521 Ma, youngest 254.1-251.9 Ma' },
      { key: 'ammonite', name: 'an ammonite', from: 410.6, to: 66, basis: 'published',
        src: 'PBDB Ammonoidea gives the oldest find at 419.6-410.6 Ma; its youngest records are ' +
          'Paleocene and disputed, so the last appearance is set at the Cretaceous-Paleogene ' +
          'boundary, 66.0 Ma (ICS/PBDB timescale)' },
      { key: 'tiktaalik', name: 'a Tiktaalik skull', from: 375, to: 375, basis: 'published',
        src: 'Daeschler, Shubin & Jenkins 2006, Nature 440:757; the database bins it to 382.3-372.1 Ma' },
      { key: 'knightia', name: 'a Knightia slab', from: 52, to: 52, basis: 'published',
        src: 'Fossil Lake, Fossil Butte Member of the Green River Formation, about 52 Ma; the ' +
          'database record for the name Knightia is contaminated by a homonym and is not used' },
      { key: 'trex', name: 'a Tyrannosaurus tooth', from: 72.2, to: 66, basis: 'database',
        src: 'PBDB Tyrannosaurus: youngest find 72.2-66.0 Ma; published occurrences are 68-66 Ma' },
      { key: 'mammoth', name: 'a mammoth tooth', from: 5, to: 0.004, basis: 'published',
        src: 'the last mammoths, Wrangel Island, about 4,000 years ago (Vartanyan, Garutt & Sher 1993, ' +
          'Nature 362:337); the database\'s first appearance for Mammuthus, 23 Ma, is too old' },
      { key: 'human', name: 'a human jaw', from: 0.315, to: 0, basis: 'published',
        src: 'the oldest Homo sapiens fossils, Jebel Irhoud, about 315,000 years (Hublin et al. 2017, Nature 546:289)' },
      { key: 'crinoid', name: 'a sea lily', from: 504.5, to: 0, basis: 'database',
        src: 'PBDB Crinoidea: oldest find 508.2-504.5 Ma, still alive' }
    ];
    /* First appearances marked along the walk.
     *
     * THESE ARE NO LONGER THE DATABASE PULL. The pull dated an oldest FIND to
     * the youngest date its interval allowed, and for first appearances that
     * produced figures that were drawn as fact and were wrong: reptiles at
     * 379 Ma (60 Myr before any amniote, and the same number the pull gave for
     * Tetrapoda — the giveaway that both came from one coarse interval);
     * flowering plants at 205.7 Ma (the disputed Triassic record, while the
     * row's own src said the undisputed record is Early Cretaceous); insects at
     * 469.1 Ma (Middle Ordovician, before any land animal at all); grasses at
     * 119.6 Ma; and four-legged animals at 379 Ma, which contradicted this very
     * lab — 8F-2 c tells the student the Zachelmie trackways at about 395 Ma
     * are OLDER than all three fins, while the walk drew 379.
     *
     * Every row now carries `src`. Every row whose date is genuinely argued
     * over carries `caveat`, a short string for the stage to print beside the
     * name. `estimate: true` marks a date not pinned to a source I could quote;
     * `from` says what it rests on. `was` keeps what the row used to say, and
     * `whyChanged` why, so this is auditable against the old stage.
     * Sources marked [read] were opened; [cited] are from a quotable search
     * result.                                                               */
    var FIRST_APPEARANCES = [
      { name: 'hard-shelled animals', ma: 521,
        src: 'PBDB Trilobita, oldest find 521 Ma (Cambrian Stage 3) [frozen pull]',
        caveat: 'smaller shelled animals are older still, from the start of the Cambrian ' +
          'about 539 million years ago' },

      { name: 'fish with jaws', ma: 439,
        src: 'Andreev, Sansom, Li, Zhao, Wang, Wang, Peng, Jia, Qiao & Zhu 2022, Nature ' +
          '609:969 [cited]: Fanjingshania renovata, Rongxi Formation, Chongqing, China, ' +
          'lower Silurian, about 439 Ma — roughly 15 Myr older than the oldest jawed fish ' +
          'known before it',
        caveat: 'jawless fish are far older, from the Early Cambrian',
        was: { name: 'fish', ma: 438.6, src: 'PBDB Osteichthyes' },
        whyChanged: 'the row was labelled simply "fish" for a date taken from Osteichthyes, ' +
          'the BONY fish — which leaves out the sharks and every jawless fish. Relabelled to ' +
          'what the date actually marks. 439 is within half a million years of the old 438.6, ' +
          'so the flag barely moves on the walk; the label and the source are what change' },

      { name: 'insects', ma: 407, estimate: true,
        from: 'the Rhynie chert, Aberdeenshire — the oldest rock with undisputed terrestrial ' +
          'arthropod body fossils. 407 Ma is the published age of the chert, not a date on an ' +
          'insect bed',
        src: 'Rhynie chert, Pragian, about 407 Ma [cited]; the oldest claimed insect, ' +
          'Rhyniognatha hirsti, comes from it',
        caveat: 'argued over: Rhyniognatha has been read as a myriapod rather than an insect ' +
          '(Haug & Haug 2017), and the oldest undoubted insects are younger',
        was: { name: 'insects', ma: 469.1, src: 'PBDB Insecta' },
        whyChanged: '469.1 Ma is Middle Ordovician, about 60 Myr before there were any land ' +
          'animals to be an insect. A database misassignment, drawn as fact' },

      { name: 'four-legged animals', ma: 395,
        src: 'Niedzwiedzki, Szrek, Narkiewicz, Narkiewicz & Ahlberg 2010, Nature 463:43 ' +
          '[cited — already the lab\'s own source for TRACKS]: trackways with digits, ' +
          'Wojciechowice Formation, Zachelmie quarry, Poland, Eifelian, about 395 Ma',
        caveat: 'these are footprints, not bones, and the argument is not settled: Lucas 2015 ' +
          'read them as fish nests or feeding traces; Qvarnstrom et al. 2018 and Ahlberg 2019 ' +
          'defend the tetrapod reading. The oldest four-legged BONES are about 373 Ma',
        was: { name: 'four-legged animals', ma: 379, src: 'PBDB Tetrapoda' },
        whyChanged: 'the walk was drawing 379 Ma while the bench in 8F-2 c was telling the ' +
          'student the Polish tracks at about 395 Ma are older than all three fins. The lab ' +
          'contradicted itself' },

      { name: 'reptiles', ma: 318,
        src: 'Hylonomus lyelli, Joggins Formation, Nova Scotia (Carroll 1964); Bashkirian, ' +
          'about 318 Ma [cited]. A 2015 Palaeontology paper on the Joggins fishes argues for ' +
          'an early Langsettian age, tightening the constraint; footprints attributed to ' +
          'Hylonomus in New Brunswick are about 315 Ma',
        caveat: 'where Hylonomus sits in the reptile family tree is argued over — it may be a ' +
          'stem amniote rather than a reptile proper',
        was: { name: 'reptiles', ma: 379, src: 'PBDB Reptilia' },
        whyChanged: '379 Ma is about 60 Myr before any amniote, and it was the same number ' +
          'the pull gave for Tetrapoda. The first amniotes are usually given as 318-320 Ma' },

      { name: 'dinosaurs', ma: 231,
        src: 'oldest undisputed dinosaurs, Ischigualasto Formation, Argentina [cited]: the ' +
          'base of the formation is dated 231.4+/-0.3 Ma (revised to 230.23 +1.88/-0.86 Ma by ' +
          'a 2020 Nature study), with Herrerasaurus and Eoraptor in it',
        caveat: 'Nyasasaurus, from Tanzania, would be about 243 million years old, but whether ' +
          'it is a dinosaur at all is contested',
        was: { name: 'dinosaurs', ma: 241.5,
          src: 'PBDB Dinosauria (the sheet\'s "about 230" is the usual published figure)' },
        whyChanged: 'the row already knew its own figure disagreed with the sheet and drew the ' +
          'database one anyway. 231 Ma matches the sheet\'s "about 230 Ma" and has a dated ' +
          'section behind it' },

      { name: 'mammals', ma: 225, estimate: true,
        from: 'the first mammaliaforms, not crown mammals: Adelobasileus cromptoni from the ' +
          'Chinle Formation of Texas (Lucas & Hunt 1990), late Carnian. 225 Ma is the Chinle\'s ' +
          'age at that level, not a date on the fossil itself',
        src: 'Adelobasileus cromptoni, Chinle Formation, Texas (Lucas & Hunt 1990); Chinle ' +
          'ages from Ramezani et al. 2011 [cited]',
        caveat: 'the first animals on the mammal line are not the first mammals: these are ' +
          'mammaliaforms, and this lab digs their relatives out of the Chinle and the Kayenta',
        was: { name: 'mammals', ma: 237, src: 'PBDB Mammalia' },
        whyChanged: 'the database date sits inside the Carnian and almost certainly comes from ' +
          'a cynodont record — the same confusion as the group letters. This ties the walk to ' +
          'the cliff: the "mammal relatives" in the Chinle and Kayenta trays are these animals' },

      { name: 'birds', ma: 150.5,
        src: 'Archaeopteryx, Solnhofen Limestone, Bavaria, Tithonian, about 150.5 Ma [cited]',
        caveat: 'whether Archaeopteryx is the first bird or a feathered dinosaur next to the ' +
          'line is argued over, and the answer depends on where you draw "bird"',
        was: { name: 'birds', ma: 154.8, src: 'PBDB Aves' },
        whyChanged: 'the pull\'s 154.8 Ma has no named specimen behind it; Archaeopteryx does' },

      { name: 'flowering plants', ma: 134,
        src: 'the earliest broadly accepted angiosperm pollen: reticulate monosulcate grains ' +
          'of Valanginian to early Hauterivian age from Italy and Israel (Gubeli et al. 1984; ' +
          'Trevisan 1988; Brenner 1996), about 135-130 Ma. The earliest confident macrofossil, ' +
          'Archaefructus liaoningensis, is about 125 Ma [cited]',
        caveat: 'argued over: angiosperm-like pollen has been reported from the Middle ' +
          'Triassic of Switzerland (Anisian, 247-242 Ma), but its describers place it on a ' +
          'stem group, not among the flowering plants proper, and the record is not continuous ' +
          'until the Barremian',
        was: { name: 'flowering plants', ma: 205.7,
          src: 'PBDB Magnoliophyta - but its oldest records are Triassic and disputed; the ' +
            'undisputed record is Early Cretaceous' },
        whyChanged: 'the row\'s own src said the Triassic records are disputed and the date it ' +
          'drew WAS the disputed Triassic record. This is the undisputed one, with the ' +
          'Triassic claim moved into the caveat where the student can see it argued' },

      { name: 'grasses', ma: 67,
        src: 'Prasad, Stromberg, Alimohammadian & Sahni 2005, Science 310:1177 [cited]: grass ' +
          '(Poaceae) phytoliths in titanosaur coprolites from the Maastrichtian (67-65 Ma) ' +
          'Lameta Formation, India — at least five taxa from living grass subclades',
        was: { name: 'grasses', ma: 119.6, src: 'PBDB Poaceae' },
        whyChanged: 'before this work grasses were thought to date from about 55 Ma; 119.6 Ma ' +
          'is an Early Cretaceous database record with nothing published behind it. 67 Ma also ' +
          'lands the flag where the lab wants it, in the crowded last few metres of the walk' }
    ];
    function trayItem(key) {
      var i; for (i = 0; i < TRAY.length; i++) if (TRAY[i].key === key) return TRAY[i];
      return null;
    }
    function bandFor(key) {
      var t = trayItem(key);
      if (!t) throw new Error('nothing like that in the tray');
      return { fromM: t.from * WALK.metresPerMa, toM: t.to * WALK.metresPerMa, widthM: (t.from - t.to) * WALK.metresPerMa };
    }
    /* The student plants a flag at so many metres. How far out are they? */
    function flag(key, metres) {
      var b = bandFor(key), t = trayItem(key);
      var inside = metres <= b.fromM && metres >= b.toM;
      var errorM = inside ? 0 : (metres > b.fromM ? metres - b.fromM : b.toM - metres);
      return {
        specimen: t.name, plantedAtM: metres, plantedAtMa: metres / WALK.metresPerMa,
        band: b, inside: inside, errorM: errorM, errorMa: errorM / WALK.metresPerMa,
        says: inside ? 'inside the band' : 'out by ' + errorM.toFixed(1) + ' m, which is ' +
          (errorM / WALK.metresPerMa).toFixed(1) + ' million years'
      };
    }
    function periodAt(ma) {
      var i; for (i = 0; i < PERIODS.length; i++) if (ma <= PERIODS[i].baseMa && ma > PERIODS[i].topMa) return PERIODS[i];
      return null;
    }

    // =============================================================== part 5
    /* Frozen stage table, Paleobiology Database, 2026-12-23: every stage of the
     * Phanerozoic, oldest first, with the Pridoli epoch added because the
     * database's stage list has no named stage there. For each drawer and each
     * group: kinds present and kinds ending, at 1, 3 and 10 finds. */
    var STAGE_ROWS = [
      ['Fortunian', 538.8, 529.0, 'A:10/2 9/1 5/0|S:5/0 5/0 4/0|T:5/2 4/1 1/0|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Stage 2', 529.0, 521.0, 'A:42/9 35/6 25/0|S:31/8 26/5 19/0|T:10/0 8/0 6/0|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Stage 3', 521.0, 514.5, 'A:258/129 168/50 96/9|S:66/21 50/8 41/2|T:187/107 114/42 55/7|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Stage 4', 514.5, 506.5, 'A:516/302 365/163 207/68|S:95/47 78/32 56/22|T:387/233 270/124 148/46|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Wuliuan', 506.5, 504.5, 'A:379/143 298/72 175/30|S:63/14 56/7 39/4|T:291/120 226/65 130/26|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Drumian', 504.5, 500.5, 'A:511/263 398/166 234/59|S:80/29 71/22 47/7|T:375/188 296/119 178/46|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Guzhangian', 500.5, 497.0, 'A:376/156 306/97 207/43|S:59/9 55/7 44/3|T:306/146 244/90 159/40|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Paibian', 497.0, 494.2, 'A:370/51 332/29 248/7|S:67/6 62/3 54/1|T:283/39 256/24 185/6|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Jiangshanian', 494.2, 491.0, 'A:600/274 513/198 359/124|S:97/29 84/18 69/12|T:468/233 407/178 276/111|C:7/0 6/0 2/0|R:0/0 0/0 0/0'],
      ['Stage 10', 491.0, 486.85, 'A:401/197 347/151 249/98|S:77/11 70/6 59/6|T:288/170 255/140 177/91|C:16/14 7/5 2/1|R:0/0 0/0 0/0'],
      ['Tremadocian', 486.85, 477.1, 'A:905/348 756/215 523/109|S:242/49 217/29 165/14|T:381/195 327/144 229/82|C:124/55 97/28 51/10|R:15/12 4/2 1/0'],
      ['Floian', 477.1, 471.3, 'A:1023/302 867/174 619/73|S:347/71 302/33 228/14|T:334/112 291/77 223/41|C:133/63 109/43 57/11|R:13/8 5/0 2/0'],
      ['Dapingian', 471.3, 469.4, 'A:862/78 788/35 599/17|S:331/37 302/16 232/7|T:252/14 240/10 200/8|C:74/3 69/1 47/0|R:13/8 6/1 2/0'],
      ['Darriwilian', 469.4, 458.2, 'A:1739/605 1458/373 1073/188|S:613/204 538/137 414/68|T:411/155 358/113 284/69|C:179/86 142/51 85/21|R:59/16 40/2 22/0'],
      ['Sandbian', 458.2, 452.8, 'A:1782/454 1573/289 1162/130|S:617/118 567/78 453/40|T:356/100 320/76 256/46|C:151/50 135/37 80/11|R:95/44 65/16 34/1'],
      ['Katian', 452.8, 445.2, 'A:1896/943 1646/717 1216/431|S:691/298 621/238 486/145|T:340/203 304/167 245/120|C:139/84 116/64 73/34|R:93/65 69/43 40/23'],
      ['Hirnantian', 445.2, 443.1, 'A:1030/196 982/171 820/129|S:422/78 407/72 358/53|T:140/37 140/37 128/32|C:60/17 52/11 39/9|R:37/6 31/2 19/1'],
      ['Rhuddanian', 443.1, 440.5, 'A:1046/75 988/49 819/32|S:430/31 415/26 367/20|T:130/9 127/6 112/4|C:52/0 49/0 32/0|R:59/12 38/2 24/1'],
      ['Aeronian', 440.5, 438.6, 'A:1064/84 1002/51 808/26|S:432/32 415/26 359/16|T:134/10 133/9 113/5|C:57/4 52/2 33/2|R:66/18 44/3 23/0'],
      ['Telychian', 438.6, 432.9, 'A:1412/324 1251/201 956/106|S:530/92 487/65 413/44|T:169/41 157/32 123/13|C:100/37 78/19 42/5|R:111/40 81/15 43/3'],
      ['Sheinwoodian', 432.9, 430.6, 'A:1252/67 1174/37 915/16|S:511/29 481/20 405/13|T:145/4 140/3 120/1|C:71/9 63/4 38/0|R:92/7 77/1 44/0'],
      ['Homerian', 430.6, 426.7, 'A:1435/280 1280/173 964/85|S:575/72 526/42 430/24|T:164/42 148/29 125/18|C:73/9 68/8 42/4|R:110/39 91/25 45/2'],
      ['Gorstian', 426.7, 425.0, 'A:1214/81 1144/56 891/34|S:538/33 507/20 415/10|T:125/8 122/7 107/5|C:70/8 62/5 38/2|R:72/0 66/0 43/0'],
      ['Ludfordian', 425.0, 422.7, 'A:1307/272 1191/197 905/107|S:565/109 527/83 425/45|T:141/51 127/39 108/29|C:75/23 59/13 36/4|R:86/10 77/7 46/3'],
      ['Pridoli', 422.7, 419.62, 'A:1141/211 1053/150 827/97|S:484/58 463/48 394/36|T:91/21 89/20 80/17|C:65/28 48/13 32/7|R:87/27 74/16 45/9'],
      ['Lochkovian', 419.62, 413.02, 'A:1338/229 1206/137 905/63|S:610/75 565/46 453/22|T:120/15 113/11 88/4|C:43/11 39/8 27/5|R:101/33 81/16 43/7'],
      ['Pragian', 413.02, 410.62, 'A:1381/200 1247/115 921/56|S:678/111 603/57 464/30|T:157/36 146/30 107/14|C:45/11 38/4 26/2|R:84/12 73/6 37/2'],
      ['Emsian', 410.62, 393.47, 'A:1838/596 1538/354 1061/151|S:825/269 707/172 521/92|T:211/83 181/61 123/25|C:97/48 73/26 43/8|R:115/53 90/32 41/4'],
      ['Eifelian', 393.47, 387.95, 'A:1527/371 1367/259 998/147|S:699/181 625/123 484/73|T:165/87 146/71 104/47|C:68/30 59/23 40/13|R:71/15 60/9 37/2'],
      ['Givetian', 387.95, 382.31, 'A:1577/675 1355/475 971/244|S:701/260 614/181 470/99|T:90/56 83/50 60/33|C:85/54 65/35 41/17|R:85/35 67/20 42/8'],
      ['Frasnian', 382.31, 372.15, 'A:1146/386 1034/298 787/179|S:555/178 500/131 395/81|T:56/38 52/35 32/20|C:68/35 61/29 39/14|R:57/11 51/8 35/2'],
      ['Famennian', 372.15, 358.86, 'A:1158/425 1012/306 763/156|S:509/138 473/109 383/57|T:66/42 54/31 33/14|C:142/117 108/84 63/43|R:85/38 65/22 43/8'],
      ['Tournaisian', 358.86, 346.7, 'A:1225/321 1052/182 812/96|S:502/101 464/70 395/51|T:92/45 69/27 38/9|C:94/49 78/35 48/17|R:135/54 103/28 73/13'],
      ['Visean', 346.7, 330.3, 'A:1355/375 1178/235 906/129|S:576/107 524/65 434/36|T:73/61 50/39 33/23|C:132/39 115/26 82/13|R:133/75 103/50 72/33'],
      ['Serpukhovian', 330.3, 323.4, 'A:1135/219 1033/147 833/80|S:516/51 494/38 422/23|T:16/6 11/1 10/1|C:145/77 122/58 87/36|R:62/19 54/15 40/8'],
      ['Bashkirian', 323.4, 315.2, 'A:1126/138 1049/95 855/57|S:524/29 505/19 434/10|T:11/0 11/0 10/0|C:131/56 118/46 85/31|R:101/28 79/13 48/8'],
      ['Moscovian', 315.2, 307.0, 'A:1198/123 1102/68 887/31|S:603/46 571/24 486/11|T:17/4 14/2 12/2|C:104/32 92/22 62/9|R:99/18 77/7 42/4'],
      ['Kasimovian', 307.0, 303.7, 'A:1153/61 1084/33 885/16|S:571/8 556/6 480/5|T:13/0 12/0 10/0|C:91/14 83/9 62/6|R:101/24 81/12 43/3'],
      ['Gzhelian', 303.7, 298.9, 'A:1204/54 1143/30 942/19|S:628/25 608/15 524/12|T:13/0 12/0 10/0|C:98/16 90/10 68/6|R:78/4 69/2 40/0'],
      ['Asselian', 298.9, 293.52, 'A:1398/101 1305/45 1055/15|S:730/26 703/13 595/3|T:19/2 17/1 14/1|C:114/24 99/11 73/6|R:86/13 71/4 42/0'],
      ['Sakmarian', 293.52, 290.1, 'A:1499/99 1423/64 1141/24|S:807/38 777/24 653/4|T:19/0 18/0 13/0|C:109/11 104/9 79/4|R:94/15 80/7 49/5'],
      ['Artinskian', 290.1, 283.3, 'A:1701/225 1565/132 1233/56|S:888/49 851/31 721/12|T:21/0 19/0 14/0|C:144/35 124/17 93/9|R:155/78 114/42 50/11'],
      ['Kungurian', 283.3, 274.4, 'A:1730/252 1623/184 1294/94|S:981/105 942/79 795/41|T:26/3 23/2 16/1|C:152/47 135/33 99/19|R:86/26 74/17 39/5'],
      ['Roadian', 274.4, 266.9, 'A:1645/234 1545/177 1253/99|S:972/111 929/83 791/48|T:26/7 23/6 15/4|C:141/38 124/28 88/13|R:63/16 57/13 34/5'],
      ['Wordian', 266.9, 264.28, 'A:1578/230 1456/153 1200/85|S:966/113 913/84 782/51|T:23/7 19/4 11/1|C:120/38 106/28 78/16|R:54/14 46/7 29/2'],
      ['Capitanian', 264.28, 259.857, 'A:1450/282 1363/230 1150/160|S:918/166 869/133 757/96|T:17/7 15/5 10/4|C:93/19 86/16 65/9|R:43/8 39/5 27/3'],
      ['Wuchiapingian', 259.857, 254.14, 'A:1391/458 1268/360 1059/264|S:831/225 796/201 692/156|T:11/5 10/4 6/2|C:163/75 123/40 87/22|R:42/39 34/32 24/22'],
      ['Changhsingian', 254.14, 251.902, 'A:1071/617 1001/558 847/455|S:675/385 638/354 557/302|T:6/6 6/6 4/4|C:141/107 123/90 91/63|R:3/1 2/0 2/0'],
      ['Induan', 251.902, 250.8, 'A:581/95 556/82 476/68|S:330/42 322/40 286/36|T:0/0 0/0 0/0|C:108/29 97/20 77/13|R:4/1 3/0 3/0'],
      ['Olenekian', 250.8, 247.0, 'A:797/287 730/232 583/146|S:357/56 342/47 296/29|T:0/0 0/0 0/0|C:303/222 259/180 184/116|R:8/0 8/0 7/0'],
      ['Anisian', 247.0, 241.464, 'A:1002/252 895/165 718/97|S:523/86 470/43 399/23|T:0/0 0/0 0/0|C:267/132 231/100 177/64|R:22/2 22/2 16/2'],
      ['Ladinian', 241.464, 237.0, 'A:942/160 869/106 709/69|S:538/52 503/30 422/18|T:0/0 0/0 0/0|C:187/80 170/64 136/47|R:23/6 23/6 15/2'],
      ['Carnian', 237.0, 227.3, 'A:1147/369 1015/268 782/150|S:665/173 597/122 474/58|T:0/0 0/0 0/0|C:204/137 171/109 123/71|R:20/11 19/10 13/6'],
      ['Norian', 227.3, 205.7, 'A:1048/288 942/208 727/102|S:603/109 559/77 466/41|T:0/0 0/0 0/0|C:163/124 130/93 75/46|R:12/2 11/1 8/0'],
      ['Rhaetian', 205.7, 201.4, 'A:838/213 793/185 666/135|S:538/114 519/104 452/85|T:0/0 0/0 0/0|C:53/31 45/24 34/17|R:11/4 10/4 8/2'],
      ['Hettangian', 201.4, 199.5, 'A:767/57 725/36 612/20|S:489/15 475/11 410/6|T:0/0 0/0 0/0|C:60/19 53/14 43/10|R:10/1 8/0 8/0'],
      ['Sinemurian', 199.5, 192.9, 'A:914/94 856/60 715/39|S:552/30 530/20 449/12|T:0/0 0/0 0/0|C:135/53 114/36 98/26|R:9/0 8/0 8/0'],
      ['Pliensbachian', 192.9, 184.2, 'A:1063/196 976/134 798/80|S:628/80 587/51 486/23|T:0/0 0/0 0/0|C:150/61 136/49 118/36|R:11/1 9/0 8/0'],
      ['Toarcian', 184.2, 174.7, 'A:1048/190 1000/171 837/143|S:605/69 586/64 499/50|T:0/0 0/0 0/0|C:168/90 157/81 140/74|R:15/2 13/1 10/1'],
      ['Aalenian', 174.7, 170.9, 'A:982/78 938/64 774/38|S:593/34 570/28 482/13|T:0/0 0/0 0/0|C:118/36 111/30 93/22|R:13/1 12/1 9/0'],
      ['Bajocian', 170.9, 168.2, 'A:1145/158 1063/114 852/64|S:648/63 612/46 512/24|T:0/0 0/0 0/0|C:155/68 141/57 110/37|R:14/1 13/0 10/0'],
      ['Bathonian', 168.2, 165.3, 'A:1219/157 1108/86 891/52|S:687/54 643/31 541/18|T:0/0 0/0 0/0|C:142/60 120/40 100/31|R:22/5 18/1 11/1'],
      ['Callovian', 165.3, 161.5, 'A:1308/233 1202/163 954/98|S:716/98 666/67 556/43|T:0/0 0/0 0/0|C:200/94 178/75 135/48|R:24/2 21/0 10/0'],
      ['Oxfordian', 161.5, 154.8, 'A:1326/206 1228/147 968/87|S:684/80 650/61 544/37|T:0/0 0/0 0/0|C:181/70 166/59 132/42|R:28/5 24/2 12/0'],
      ['Kimmeridgian', 154.8, 149.2, 'A:1273/153 1181/97 942/46|S:664/67 618/36 525/20|T:0/0 0/0 0/0|C:183/47 165/35 124/16|R:25/5 23/3 12/0'],
      ['Tithonian', 149.2, 143.1, 'A:1319/244 1216/170 968/110|S:653/74 624/58 530/47|T:0/0 0/0 0/0|C:240/118 198/79 142/51|R:23/7 21/6 12/2'],
      ['Berriasian', 143.1, 137.05, 'A:1204/117 1147/90 921/53|S:625/34 601/24 507/12|T:0/0 0/0 0/0|C:167/64 158/58 119/38|R:23/6 20/4 11/1'],
      ['Valanginian', 137.05, 132.6, 'A:1263/129 1191/97 962/64|S:665/43 639/35 534/21|T:0/0 0/0 0/0|C:158/58 144/47 113/31|R:18/2 16/1 10/1'],
      ['Hauterivian', 132.6, 125.77, 'A:1279/129 1210/100 973/62|S:675/50 646/37 538/21|T:0/0 0/0 0/0|C:153/56 141/47 114/33|R:18/4 16/4 10/1'],
      ['Barremian', 125.77, 121.4, 'A:1352/157 1242/96 987/55|S:692/51 655/31 542/17|T:0/0 0/0 0/0|C:166/73 138/52 106/36|R:15/2 12/0 9/0'],
      ['Aptian', 121.4, 113.2, 'A:1493/225 1382/157 1079/85|S:788/96 742/69 599/33|T:0/0 0/0 0/0|C:185/81 155/54 116/32|R:14/0 13/0 9/0'],
      ['Albian', 113.2, 100.5, 'A:1680/327 1541/241 1191/129|S:845/109 788/78 646/37|T:0/0 0/0 0/0|C:260/135 230/106 171/62|R:23/10 18/6 10/1'],
      ['Cenomanian', 100.5, 93.9, 'A:1706/308 1569/236 1243/145|S:898/105 842/86 705/53|T:0/0 0/0 0/0|C:219/105 193/82 157/58|R:16/4 14/3 11/2'],
      ['Turonian', 93.9, 89.8, 'A:1574/172 1467/126 1188/78|S:874/58 816/39 693/22|T:0/0 0/0 0/0|C:180/67 162/52 130/36|R:15/5 13/3 10/1'],
      ['Coniacian', 89.8, 85.7, 'A:1476/58 1399/44 1151/32|S:850/10 806/5 692/4|T:0/0 0/0 0/0|C:143/37 134/31 114/24|R:11/0 11/0 9/0'],
      ['Santonian', 85.7, 83.6, 'A:1567/99 1469/65 1193/34|S:912/33 859/21 732/14|T:0/0 0/0 0/0|C:129/23 121/17 102/10|R:14/2 14/2 11/1'],
      ['Campanian', 83.6, 72.2, 'A:1843/258 1681/172 1347/108|S:1108/117 1021/76 852/44|T:0/0 0/0 0/0|C:141/58 126/45 106/33|R:18/1 16/0 14/0'],
      ['Maastrichtian', 72.2, 66.0, 'A:1945/595 1752/476 1378/313|S:1171/347 1078/292 895/201|T:0/0 0/0 0/0|C:92/78 87/74 76/64|R:22/9 21/8 16/5'],
      ['Danian', 66.0, 61.66, 'A:1753/175 1601/112 1307/74|S:1152/79 1068/52 906/42|T:0/0 0/0 0/0|C:18/3 17/3 15/3|R:14/0 14/0 12/0'],
      ['Selandian', 61.66, 59.24, 'A:1684/58 1582/36 1306/22|S:1171/44 1097/26 932/17|T:0/0 0/0 0/0|C:15/0 14/0 12/0|R:15/0 15/0 13/0'],
      ['Thanetian', 59.24, 56.0, 'A:1726/76 1630/56 1341/38|S:1213/50 1144/36 964/25|T:0/0 0/0 0/0|C:16/3 14/2 11/0|R:15/0 15/0 13/0'],
      ['Ypresian', 56.0, 48.07, 'A:2006/120 1843/62 1475/32|S:1403/75 1303/44 1071/21|T:0/0 0/0 0/0|C:16/1 15/1 12/0|R:19/2 16/0 13/0'],
      ['Lutetian', 48.07, 41.03, 'A:2255/142 2056/70 1611/27|S:1604/94 1472/51 1181/14|T:0/0 0/0 0/0|C:18/4 15/2 12/2|R:19/0 17/0 13/0'],
      ['Bartonian', 41.03, 37.71, 'A:2301/166 2128/108 1654/55|S:1646/123 1522/89 1216/46|T:0/0 0/0 0/0|C:15/5 13/4 10/3|R:18/2 17/2 13/1'],
      ['Priabonian', 37.71, 33.9, 'A:2418/218 2228/160 1721/98|S:1692/143 1574/114 1263/73|T:0/0 0/0 0/0|C:11/4 9/3 7/2|R:16/3 14/3 11/3'],
      ['Rupelian', 33.9, 27.3, 'A:2373/125 2227/94 1734/49|S:1681/70 1578/53 1275/30|T:0/0 0/0 0/0|C:9/3 6/1 5/1|R:11/1 11/1 8/0'],
      ['Chattian', 27.3, 23.04, 'A:2418/86 2272/62 1775/39|S:1743/53 1632/36 1312/22|T:0/0 0/0 0/0|C:6/1 5/1 4/1|R:18/7 15/6 8/3'],
      ['Aquitanian', 23.04, 20.45, 'A:2437/37 2290/16 1784/6|S:1771/23 1660/10 1329/4|T:0/0 0/0 0/0|C:5/0 4/0 3/0|R:7/0 7/0 5/0'],
      ['Burdigalian', 20.45, 15.98, 'A:2792/202 2548/124 1927/61|S:2015/132 1858/87 1444/44|T:0/0 0/0 0/0|C:6/0 4/0 3/0|R:10/3 7/2 5/1'],
      ['Langhian', 15.98, 13.82, 'A:2553/59 2412/43 1859/18|S:1861/21 1763/15 1401/7|T:0/0 0/0 0/0|C:8/2 6/1 3/0|R:4/0 4/0 3/0'],
      ['Serravallian', 13.82, 11.63, 'A:2645/130 2452/96 1879/42|S:1952/87 1818/66 1426/29|T:0/0 0/0 0/0|C:6/2 5/2 3/1|R:5/1 4/1 3/1'],
      ['Tortonian', 11.63, 7.246, 'A:2601/171 2390/119 1854/84|S:1954/117 1784/75 1411/51|T:0/0 0/0 0/0|C:4/0 3/0 2/0|R:2/0 2/0 1/0'],
      ['Messinian', 7.246, 5.333, 'A:2346/49 2208/37 1727/15|S:1778/33 1680/27 1340/12|T:0/0 0/0 0/0|C:4/1 3/1 2/1|R:2/0 2/0 1/0'],
      ['Zanclean', 5.333, 3.6, 'A:2429/94 2241/65 1728/46|S:1850/62 1718/43 1349/32|T:0/0 0/0 0/0|C:3/0 2/0 1/0|R:0/0 0/0 0/0'],
      ['Piacenzian', 3.6, 2.58, 'A:2272/93 2110/75 1628/41|S:1811/84 1676/67 1298/34|T:0/0 0/0 0/0|C:2/0 1/0 1/0|R:0/0 0/0 0/0'],
      ['Gelasian', 2.58, 1.8, 'A:2012/23 1902/18 1509/10|S:1569/18 1482/14 1188/7|T:0/0 0/0 0/0|C:2/0 1/0 1/0|R:0/0 0/0 0/0'],
      ['Calabrian', 1.8, 0.774, 'A:2058/63 1892/49 1482/33|S:1608/49 1479/39 1172/25|T:0/0 0/0 0/0|C:2/0 1/0 1/0|R:1/0 0/0 0/0'],
      ['Chibanian', 0.774, 0.129, 'A:1680/18 1561/11 1255/4|S:1360/15 1264/9 1026/4|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:0/0 0/0 0/0'],
      ['Late Pleistocene', 0.129, 0.0117, 'A:1577/67 1415/38 1151/24|S:1290/59 1154/31 944/18|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:1/0 0/0 0/0'],
      ['Greenlandian', 0.0117, 0.0082, 'A:747/0 710/0 614/0|S:590/0 563/0 488/0|T:0/0 0/0 0/0|C:2/0 1/0 1/0|R:0/0 0/0 0/0'],
      ['Northgrippian', 0.0082, 0.0042, 'A:772/25 711/16 614/10|S:607/18 564/12 488/9|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:0/0 0/0 0/0'],
      ['Meghalayan', 0.0042, 0.0, 'A:0/0 0/0 0/0|S:0/0 0/0 0/0|T:0/0 0/0 0/0|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
    ];
    var MERGED_2 = [
      ['Fortunian + Stage 2', 538.8, 521.0, 'A:44/11 36/7 25/0|S:31/8 26/5 19/0|T:12/2 9/1 6/0|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Stage 3 + Stage 4', 521.0, 506.5, 'A:645/431 415/213 216/77|S:116/68 86/40 58/24|T:494/340 312/166 155/53|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Wuliuan + Drumian', 506.5, 500.5, 'A:654/406 470/238 264/89|S:94/43 78/29 51/11|T:495/308 361/184 204/72|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Guzhangian + Paibian', 500.5, 494.2, 'A:526/207 429/126 291/50|S:76/15 69/10 57/4|T:429/185 346/114 225/46|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Jiangshanian + Stage 10', 494.2, 486.85, 'A:675/471 545/349 373/222|S:106/40 88/24 71/18|T:521/403 433/318 288/202|C:16/14 7/5 2/1|R:0/0 0/0 0/0'],
      ['Tremadocian + Floian', 486.85, 471.3, 'A:1371/650 1082/389 728/182|S:396/120 331/62 242/28|T:529/307 435/221 305/123|C:188/118 137/71 67/21|R:25/20 7/2 2/0'],
      ['Dapingian + Darriwilian', 471.3, 458.2, 'A:1817/683 1493/408 1090/205|S:650/241 554/153 421/75|T:425/169 368/123 292/77|C:182/89 143/52 85/21|R:67/24 41/3 22/0'],
      ['Sandbian + Katian', 458.2, 445.2, 'A:2354/1397 1937/1006 1346/561|S:809/416 699/316 526/185|T:440/303 380/243 291/166|C:189/134 153/101 84/45|R:137/109 85/59 41/24'],
      ['Hirnantian + Rhuddanian', 445.2, 440.5, 'A:1242/271 1159/220 948/161|S:508/109 487/98 420/73|T:167/46 164/43 144/36|C:69/17 60/11 41/9|R:65/18 40/4 25/2'],
      ['Aeronian + Telychian', 440.5, 432.9, 'A:1496/408 1302/252 982/132|S:562/124 513/91 429/60|T:179/51 166/41 128/18|C:104/41 80/21 44/7|R:129/58 84/18 43/3'],
      ['Sheinwoodian + Homerian', 432.9, 426.7, 'A:1502/347 1317/210 980/101|S:604/101 546/62 443/37|T:168/46 151/32 126/19|C:82/18 72/12 42/4|R:117/46 92/26 45/2'],
      ['Gorstian + Ludfordian', 426.7, 422.7, 'A:1389/353 1248/253 940/141|S:599/142 548/103 436/55|T:149/59 134/46 113/34|C:83/31 64/18 38/6|R:86/10 77/7 46/3'],
      ['Pridoli + Lochkovian', 422.7, 413.02, 'A:1549/440 1356/287 1002/160|S:668/133 613/94 489/58|T:141/36 133/31 105/21|C:71/39 52/21 34/12|R:128/60 97/32 52/16'],
      ['Pragian + Emsian', 413.02, 393.47, 'A:2038/796 1653/469 1117/207|S:936/380 764/229 551/122|T:247/119 211/91 137/39|C:108/59 77/30 45/10|R:127/65 96/38 43/6'],
      ['Eifelian + Givetian', 393.47, 382.31, 'A:1949/1046 1615/734 1119/391|S:883/441 738/304 544/172|T:177/143 154/121 107/80|C:115/84 88/58 54/30|R:100/50 76/29 44/10'],
      ['Frasnian + Famennian', 382.31, 358.86, 'A:1544/811 1310/604 942/335|S:687/316 604/240 464/138|T:104/80 89/66 53/34|C:177/152 137/113 77/57|R:96/49 73/30 45/10'],
      ['Tournaisian + Visean', 358.86, 330.3, 'A:1677/696 1360/417 1002/225|S:678/208 594/135 485/87|T:118/106 77/66 42/32|C:181/88 150/61 99/30|R:187/129 131/78 85/46'],
      ['Serpukhovian + Bashkirian', 330.3, 315.2, 'A:1345/357 1196/242 935/137|S:575/80 543/57 457/33|T:17/6 12/1 11/1|C:208/133 176/104 121/67|R:120/47 94/28 56/16'],
      ['Moscovian + Kasimovian', 315.2, 303.7, 'A:1276/184 1152/101 916/47|S:617/54 580/30 491/16|T:17/4 14/2 12/2|C:123/46 105/31 71/15|R:119/42 88/19 47/7'],
      ['Gzhelian + Asselian', 303.7, 293.52, 'A:1453/155 1335/75 1074/34|S:756/51 718/28 607/15|T:19/2 17/1 14/1|C:130/40 109/21 79/12|R:90/17 73/6 42/0'],
      ['Sakmarian + Artinskian', 293.52, 283.3, 'A:1800/324 1629/196 1257/80|S:926/87 875/55 725/16|T:21/0 19/0 14/0|C:155/46 133/26 97/13|R:170/93 121/49 55/16'],
      ['Kungurian + Roadian', 283.3, 266.9, 'A:1897/486 1729/361 1347/193|S:1077/216 1008/162 832/89|T:29/10 25/8 16/5|C:188/85 157/61 107/32|R:89/42 74/30 39/10'],
      ['Wordian + Capitanian', 266.9, 259.857, 'A:1680/512 1516/383 1235/245|S:1031/279 953/217 808/147|T:24/14 19/9 11/5|C:131/57 114/44 81/25|R:57/22 46/12 29/5'],
      ['Wuchiapingian + Changhsingian', 259.857, 251.902, 'A:1530/1075 1361/918 1111/719|S:900/610 839/555 713/458|T:11/11 10/10 6/6|C:216/182 163/130 113/85|R:42/40 34/32 24/22'],
      ['Induan + Olenekian', 251.902, 247.0, 'A:892/382 812/314 651/214|S:399/98 382/87 332/65|T:0/0 0/0 0/0|C:332/251 279/200 197/129|R:9/1 8/0 7/0'],
      ['Anisian + Ladinian', 247.0, 237.0, 'A:1196/412 1034/271 806/166|S:624/138 546/73 445/41|T:0/0 0/0 0/0|C:319/212 270/164 200/111|R:25/8 25/8 17/4'],
      ['Carnian + Norian', 237.0, 205.7, 'A:1421/657 1211/476 878/252|S:777/282 681/199 524/99|T:0/0 0/0 0/0|C:300/261 239/202 146/117|R:23/13 21/11 14/6'],
      ['Rhaetian + Hettangian', 205.7, 199.5, 'A:980/270 910/221 747/155|S:603/129 579/115 495/91|T:0/0 0/0 0/0|C:91/50 77/38 60/27|R:14/5 12/4 10/2'],
      ['Sinemurian + Pliensbachian', 199.5, 184.2, 'A:1157/290 1036/194 837/119|S:658/110 607/71 498/35|T:0/0 0/0 0/0|C:203/114 172/85 144/62|R:11/1 9/0 8/0'],
      ['Toarcian + Aalenian', 184.2, 170.9, 'A:1174/268 1110/235 918/181|S:662/103 634/92 532/63|T:0/0 0/0 0/0|C:208/126 192/111 167/96|R:15/3 13/2 10/1'],
      ['Bajocian + Bathonian', 170.9, 165.3, 'A:1383/315 1224/200 956/116|S:751/117 689/77 565/42|T:0/0 0/0 0/0|C:211/128 178/97 138/68|R:23/6 18/1 11/1'],
      ['Callovian + Oxfordian', 165.3, 154.8, 'A:1562/439 1393/310 1068/185|S:784/178 719/128 589/80|T:0/0 0/0 0/0|C:275/164 241/134 180/90|R:30/7 24/2 12/0'],
      ['Kimmeridgian + Tithonian', 154.8, 143.1, 'A:1473/397 1314/267 1014/156|S:720/141 660/94 550/67|T:0/0 0/0 0/0|C:287/165 233/114 158/67|R:28/12 24/9 12/2'],
      ['Berriasian + Valanginian', 143.1, 132.6, 'A:1380/246 1281/187 1015/117|S:699/77 663/59 546/33|T:0/0 0/0 0/0|C:222/122 202/105 151/69|R:24/8 20/5 11/2'],
      ['Hauterivian + Barremian', 132.6, 121.4, 'A:1485/286 1344/196 1050/117|S:743/101 693/68 564/38|T:0/0 0/0 0/0|C:222/129 185/99 139/69|R:20/6 16/4 10/1'],
      ['Aptian + Albian', 121.4, 100.5, 'A:1909/552 1700/398 1277/214|S:943/205 859/147 680/70|T:0/0 0/0 0/0|C:341/216 284/160 203/94|R:23/10 18/6 10/1'],
      ['Cenomanian + Turonian', 100.5, 89.8, 'A:1892/480 1709/362 1335/223|S:983/163 905/125 747/75|T:0/0 0/0 0/0|C:285/172 244/134 188/94|R:19/9 16/6 12/3'],
      ['Coniacian + Santonian', 89.8, 83.6, 'A:1625/157 1513/109 1225/66|S:922/43 864/26 736/18|T:0/0 0/0 0/0|C:166/60 152/48 126/34|R:14/2 14/2 11/1'],
      ['Campanian + Maastrichtian', 83.6, 66.0, 'A:2211/853 1929/648 1491/421|S:1291/464 1157/368 942/245|T:0/0 0/0 0/0|C:150/136 132/119 109/97|R:24/10 21/8 16/5'],
      ['Danian + Selandian', 66.0, 59.24, 'A:1882/233 1702/148 1384/96|S:1261/123 1153/78 975/59|T:0/0 0/0 0/0|C:18/3 17/3 15/3|R:15/0 15/0 13/0'],
      ['Thanetian + Ypresian', 59.24, 48.07, 'A:2096/196 1907/118 1517/70|S:1467/125 1347/80 1100/46|T:0/0 0/0 0/0|C:19/4 17/3 12/0|R:19/2 16/0 13/0'],
      ['Lutetian + Bartonian', 48.07, 37.71, 'A:2477/308 2210/178 1686/82|S:1761/217 1581/140 1232/60|T:0/0 0/0 0/0|C:19/9 15/6 12/5|R:19/2 17/2 13/1'],
      ['Priabonian + Rupelian', 37.71, 27.3, 'A:2647/343 2410/254 1840/147|S:1848/213 1702/167 1354/103|T:0/0 0/0 0/0|C:13/7 9/4 7/3|R:16/4 14/4 11/3'],
      ['Chattian + Aquitanian', 27.3, 20.45, 'A:2551/123 2366/78 1829/45|S:1847/76 1708/46 1357/26|T:0/0 0/0 0/0|C:6/1 5/1 4/1|R:18/7 15/6 8/3'],
      ['Burdigalian + Langhian', 20.45, 13.82, 'A:2869/261 2600/167 1945/79|S:2064/153 1893/102 1461/51|T:0/0 0/0 0/0|C:8/2 6/1 3/0|R:10/3 7/2 5/1'],
      ['Serravallian + Tortonian', 13.82, 7.246, 'A:2848/301 2564/215 1924/126|S:2112/204 1903/141 1462/80|T:0/0 0/0 0/0|C:6/2 5/2 3/1|R:5/1 4/1 3/1'],
      ['Messinian + Zanclean', 7.246, 3.6, 'A:2529/143 2312/102 1760/61|S:1912/95 1764/70 1371/44|T:0/0 0/0 0/0|C:4/1 3/1 2/1|R:2/0 2/0 1/0'],
      ['Piacenzian + Gelasian', 3.6, 1.8, 'A:2292/116 2121/93 1631/51|S:1826/102 1685/81 1301/41|T:0/0 0/0 0/0|C:2/0 1/0 1/0|R:0/0 0/0 0/0'],
      ['Calabrian + Chibanian', 1.8, 0.129, 'A:2098/81 1906/60 1483/37|S:1634/64 1487/48 1173/29|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:1/0 0/0 0/0'],
      ['Late Pleistocene + Greenlandian', 0.129, 0.0082, 'A:1577/67 1415/38 1151/24|S:1290/59 1154/31 944/18|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:1/0 0/0 0/0'],
      ['Northgrippian + Meghalayan', 0.0082, 0.0, 'A:772/25 711/16 614/10|S:607/18 564/12 488/9|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:0/0 0/0 0/0'],
    ];
    var MERGED_4 = [
      ['Fortunian + Stage 4', 538.8, 506.5, 'A:656/442 422/220 216/77|S:124/76 91/45 58/24|T:496/342 313/167 155/53|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Wuliuan + Paibian', 506.5, 494.2, 'A:932/613 667/364 380/139|S:119/58 98/39 68/15|T:737/493 530/298 297/118|C:0/0 0/0 0/0|R:0/0 0/0 0/0'],
      ['Jiangshanian + Floian', 494.2, 471.3, 'A:1842/1121 1431/738 950/404|S:436/160 355/86 260/46|T:932/710 753/539 507/325|C:202/132 142/76 68/22|R:25/20 7/2 2/0'],
      ['Dapingian + Katian', 471.3, 445.2, 'A:3037/2080 2345/1414 1551/766|S:1050/657 852/469 601/260|T:609/472 503/366 368/243|C:278/223 205/153 105/66|R:161/133 88/62 41/24'],
      ['Hirnantian + Telychian', 445.2, 432.9, 'A:1767/679 1522/472 1143/293|S:671/233 611/189 502/133|T:225/97 209/84 164/54|C:121/58 91/32 53/16|R:147/76 88/22 45/5'],
      ['Sheinwoodian + Ludfordian', 432.9, 422.7, 'A:1737/700 1459/463 1041/242|S:701/243 611/165 473/92|T:195/105 166/78 132/53|C:101/49 76/30 42/10|R:132/56 103/33 48/5'],
      ['Pridoli + Emsian', 422.7, 393.47, 'A:2478/1236 1940/756 1277/367|S:1069/513 858/323 609/180|T:283/155 242/122 158/60|C:147/98 98/51 57/22|R:187/125 128/70 59/22'],
      ['Eifelian + Famennian', 393.47, 358.86, 'A:2591/1857 2045/1338 1334/726|S:1129/757 909/544 637/310|T:247/223 210/187 133/114|C:261/236 195/171 107/87|R:146/99 102/59 55/20'],
      ['Tournaisian + Bashkirian', 358.86, 315.2, 'A:2042/1053 1613/659 1160/362|S:784/288 678/192 544/120|T:123/112 78/67 43/33|C:296/221 237/165 151/97|R:249/176 172/106 102/62'],
      ['Moscovian + Asselian', 315.2, 293.52, 'A:1638/339 1436/176 1121/81|S:811/105 748/58 623/31|T:23/6 19/3 16/3|C:176/86 140/52 94/27|R:132/59 92/25 49/7'],
      ['Sakmarian + Roadian', 293.52, 266.9, 'A:2221/810 1925/557 1427/273|S:1164/303 1063/217 848/105|T:29/10 25/8 16/5|C:234/131 183/87 120/45|R:182/135 123/79 55/26'],
      ['Wordian + Changhsingian', 266.9, 251.902, 'A:2042/1587 1744/1301 1356/964|S:1179/889 1056/772 860/605|T:25/25 19/19 11/11|C:273/239 207/174 138/110|R:64/62 46/44 29/27'],
      ['Induan + Ladinian', 251.902, 237.0, 'A:1578/794 1348/585 1020/380|S:722/236 633/160 510/106|T:0/0 0/0 0/0|C:570/463 470/364 329/240|R:26/9 25/8 17/4'],
      ['Carnian + Hettangian', 237.0, 199.5, 'A:1641/927 1387/697 1000/407|S:886/411 778/314 594/190|T:0/0 0/0 0/0|C:352/311 279/240 177/144|R:27/18 23/15 16/8'],
      ['Sinemurian + Aalenian', 199.5, 170.9, 'A:1465/558 1304/429 1037/300|S:772/213 705/163 567/98|T:0/0 0/0 0/0|C:322/240 277/196 229/158|R:16/4 13/2 10/1'],
      ['Bajocian + Oxfordian', 170.9, 154.8, 'A:1884/754 1596/510 1185/301|S:902/295 796/205 631/122|T:0/0 0/0 0/0|C:404/292 339/231 249/158|R:36/13 25/3 13/1'],
      ['Kimmeridgian + Valanginian', 154.8, 132.6, 'A:1779/643 1549/454 1171/273|S:840/218 757/153 613/100|T:0/0 0/0 0/0|C:387/287 316/219 218/136|R:36/20 29/14 13/4'],
      ['Hauterivian + Albian', 132.6, 100.5, 'A:2207/838 1899/594 1396/331|S:1045/306 928/215 719/108|T:0/0 0/0 0/0|C:470/345 383/259 272/163|R:30/16 22/10 11/2'],
      ['Cenomanian + Santonian', 100.5, 83.6, 'A:2117/637 1883/471 1451/289|S:1089/206 992/151 812/93|T:0/0 0/0 0/0|C:339/232 287/182 220/128|R:23/11 20/8 14/4'],
      ['Campanian + Selandian', 83.6, 59.24, 'A:2773/1086 2373/796 1818/517|S:1730/587 1524/446 1223/304|T:0/0 0/0 0/0|C:154/139 136/122 112/100|R:26/10 23/8 18/5'],
      ['Thanetian + Bartonian', 59.24, 37.71, 'A:2716/504 2343/296 1764/152|S:1910/342 1672/220 1285/106|T:0/0 0/0 0/0|C:23/13 18/9 12/5|R:22/4 17/2 13/1'],
      ['Priabonian + Aquitanian', 37.71, 20.45, 'A:2979/466 2663/332 1995/192|S:2096/289 1894/213 1472/129|T:0/0 0/0 0/0|C:14/8 9/5 7/4|R:24/11 19/10 11/6'],
      ['Burdigalian + Tortonian', 20.45, 7.246, 'A:3250/562 2814/382 2036/205|S:2345/357 2054/243 1532/131|T:0/0 0/0 0/0|C:8/4 6/3 3/1|R:11/4 7/3 5/2'],
      ['Messinian + Gelasian', 7.246, 1.8, 'A:2677/259 2393/195 1785/112|S:2048/197 1841/151 1394/85|T:0/0 0/0 0/0|C:4/1 3/1 2/1|R:2/0 2/0 1/0'],
      ['Calabrian + Greenlandian', 1.8, 0.0082, 'A:2186/148 1916/98 1483/61|S:1708/123 1495/79 1173/47|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:2/0 0/0 0/0'],
      ['Northgrippian + Meghalayan', 0.0082, 0.0, 'A:772/25 711/16 614/10|S:607/18 564/12 488/9|T:0/0 0/0 0/0|C:3/0 1/0 1/0|R:0/0 0/0 0/0'],
    ];

    /* The drawers. One drawer = one stage (or 2 or 4 stages together).
     * THE RULE, stated once and used everywhere:
     *  - a kind's first and last appearance are each put at the MIDDLE of the
     *    interval the database dates that find to;
     *  - a kind whose last find is dated only to within 20 million years or
     *    more is left out altogether (457 of 24,485 kinds);
     *  - a kind is PRESENT in a drawer when its first appearance is older than
     *    the drawer's top and its last appearance younger than the drawer's base;
     *  - it ENDS there when its last appearance falls inside the drawer and the
     *    kind is not alive today.
     * Change the rule and the numbers move: see sources-2.md.              */
    var DRAWER_RULE = 'last appearance placed at the middle of its dated interval; ' +
      'kinds dated only to within 20 Ma or more left out; a kind ends in the drawer ' +
      'holding its last appearance, unless it is alive today';
    var GROUP_CODE = { all: 'A', shell: 'S', trilobite: 'T', ammonite: 'C', crinoid: 'R' };
    var GROUP_SAYS = {
      all: 'all sea animals with hard parts', shell: 'shelled animals',
      trilobite: 'trilobites', ammonite: 'ammonites and their kin', crinoid: 'sea lilies'
    };
    var MINFINDS = [1, 3, 10];

    function parseStages(rows) {
      return rows.map(function (row, i) {
        var cells = {}, parts = row[3].split('|'), k, m, g;
        for (k = 0; k < parts.length; k++) {
          m = parts[k].split(':');
          g = m[0];
          cells[g] = m[1].split(' ').map(function (s) {
            var pe = s.split('/');
            return { present: +pe[0], ending: +pe[1] };
          });
        }
        return { index: i, name: row[0], baseMa: row[1], topMa: row[2], cells: cells };
      });
    }
    var STAGES = parseStages(STAGE_ROWS);
    var STAGES_2 = parseStages(MERGED_2);
    var STAGES_4 = parseStages(MERGED_4);

    /* drawers({group, minFinds, perDrawer}) — the whole wall, oldest first. */
    function drawers(o) {
      o = o || {};
      var group = o.group || 'all', minFinds = o.minFinds === undefined ? 3 : o.minFinds;
      var per = o.perDrawer || 1;
      if (!GROUP_CODE[group]) throw new Error('group must be all, shell, trilobite, ammonite or crinoid');
      var slot = MINFINDS.indexOf(minFinds);
      if (slot < 0) throw new Error('minFinds must be 1, 3 or 10');
      var src = per === 4 ? STAGES_4 : per === 2 ? STAGES_2 : STAGES;
      if (per !== 1 && per !== 2 && per !== 4) throw new Error('perDrawer must be 1, 2 or 4');
      return src.map(function (s) {
        var c = s.cells[GROUP_CODE[group]][slot];
        return {
          name: s.name, baseMa: s.baseMa, topMa: s.topMa,
          present: c.present, ending: c.ending,
          share: c.present ? c.ending / c.present : 0,
          percent: c.present ? Math.round(1000 * c.ending / c.present) / 10 : 0
        };
      });
    }
    function drawerAt(ma, o) {
      var all = drawers(o), i;
      for (i = 0; i < all.length; i++) if (ma <= all[i].baseMa && ma > all[i].topMa) return all[i];
      return null;
    }
    function drawerNamed(name, o) {
      var all = drawers(o), i;
      for (i = 0; i < all.length; i++) if (all[i].name === name) return all[i];
      return null;
    }
    /* The lesson of the set-up: a drop is judged against its neighbours. */
    function neighbours(name, o, howMany) {
      var all = drawers(o), i, k = howMany || 2, at = -1;
      for (i = 0; i < all.length; i++) if (all[i].name === name) at = i;
      if (at < 0) return null;
      var here = all[at], near = all.slice(Math.max(0, at - k), at).concat(all.slice(at + 1, at + 1 + k));
      var sum = 0;
      near.forEach(function (d) { sum += d.percent; });
      return {
        drawer: here, neighbours: near, neighbourMean: near.length ? sum / near.length : 0,
        timesNeighbours: near.length && sum ? here.percent / (sum / near.length) : null
      };
    }
    /* How ordinary is ordinary? Every drawer loses some kinds. */
    function background(o) {
      var all = drawers(o), pcs = all.map(function (d) { return d.percent; }).sort(function (a, b) { return a - b; });
      return {
        drawers: all.length, median: pcs[Math.floor(pcs.length / 2)],
        quarterLow: pcs[Math.floor(pcs.length / 4)], quarterHigh: pcs[Math.floor(3 * pcs.length / 4)],
        biggest: all.slice().sort(function (a, b) { return b.percent - a.percent; }).slice(0, 8)
          .map(function (d) { return { name: d.name, percent: d.percent }; }),
        quietDrawers: pcs.filter(function (p) { return p <= 10; }).length
      };
    }

    /* THE PUBLISHED CROSS-CHECK the design sheet asks for in 8F-2 e: the
     * end-Permian figure counted here, beside one published estimate of the
     * same quantity.
     *
     * Stanley 2016 was read. Its genus-level estimate for the terminal Permian
     * is about 62 %: "The new estimate of ~62% provided here for terminal
     * Permian extinction at the genus level" (range 61.8-62.4 %). At species
     * level he gives about 81 % after adjusting for clustering (85 % before),
     * and argues the long-quoted 88-96 % was inflated by combining the Middle
     * and Late Permian events; he puts the late Guadalupian crisis separately
     * at 33-35 % of genera, "only slightly more than half the percentage
     * estimated for the Changhsingian crisis".
     *
     * THE SHEET MISQUOTES ITS OWN SOURCE. docs/labs/8f-sheets.md 8F-2 e says
     * "one published estimate for the same group size is 56 to 69 % (Stanley
     * 2016, as cited in a later review)". That range is the later review's
     * reading of SEPKOSKI's genus data at substage and stage level, not
     * Stanley's estimate. Stanley's own figure is ~62 %, and the sheet should
     * cite him directly for it.                                             */
    var END_PERMIAN_CHECK = {
      countedHere: 55,                    // % of marine kinds, >=3 finds, this pull
      countedHereSay: 'counted here',
      publishedPct: 62,
      publishedRange: [61.8, 62.4],
      publishedSpeciesPct: 81,
      src: 'Stanley, S.M. 2016, "Estimates of the magnitudes of major marine mass extinctions ' +
        'in earth history", Proc. Natl. Acad. Sci. USA 113(42):E6325-E6334, ' +
        'doi:10.1073/pnas.1613094113 [read]: "The new estimate of ~62% provided here for ' +
        'terminal Permian extinction at the genus level" (61.8-62.4 %); about 81 % of marine ' +
        'species after adjusting for clustering; the late Guadalupian crisis separately at ' +
        '33-35 % of genera',
      sheetCorrection: 'the sheet\'s "56 to 69 % (Stanley 2016, as cited in a later review)" ' +
        'is the review\'s reading of Sepkoski\'s data, not Stanley\'s estimate. Stanley 2016\'s ' +
        'own genus-level figure is about 62 %',
      say: 'We counted 55 % here. One published estimate of the same thing — the share of ' +
        'marine animal kinds lost at the end of the Permian — is about 62 % (Stanley 2016). He ' +
        'counted the same kind of thing a different way, from a different copy of the record, ' +
        'and got a number close to ours but not the same. That is what agreement looks like in ' +
        'this subject.',
      sayShort: 'Counted here: 55 %. Published: about 62 % (Stanley 2016). Two counts of the ' +
        'same event, close but not identical — that is what agreement looks like here.',
      /* The counted figure moves with the pull and with the >=finds setting, so
       * the stage should build the sentence from the number it actually has
       * rather than print a frozen 55. The sheet's headline is 913/498 = 54.5 %;
       * the frozen stage table reads 1001/558 = 55.7 % for all marine animals in
       * the Changhsingian drawer. Both round to 55 %, and both sit below
       * Stanley's 62 %, so the comparison holds either way. */
      sayFor: function (countedPct) {
        return 'We counted ' + countedPct.toFixed(0) + ' % here. One published estimate of ' +
          'the same thing — the share of marine animal kinds lost at the end of the Permian — ' +
          'is about 62 % (Stanley 2016). He counted the same kind of thing a different way, ' +
          'from a different copy of the record, and got a number close to ours but not the ' +
          'same. That is what agreement looks like in this subject.';
      },
      /* Do not print 81 beside 55 without this: they are not the same quantity. */
      speciesNote: 'Stanley also gives about 81 % of marine SPECIES. That is a bigger number ' +
        'for the same event because a kind can lose most of its species and still have one ' +
        'left. Our 55 % and his 62 % both count kinds.'
    };

    // =============================================================== export
    var M = {
      about: 'Grade 8 Unit F lab 2 — the fossil record (all five set-ups)',
      pulledOn: PULLED_ON,
      // 1 — how a fossil forms
      LAKE: LAKE, PARTS: PARTS, Q10: Q10, COVER_MM: COVER_MM, SPLITS_BELOW_MM_YR: SPLITS_BELOW_MM_YR,
      floats: floats, holdsTogetherYears: holdsTogetherYears, coverYears: coverYears,
      gates: gates, per1000: per1000, mudOverM: mudOverM, yearsForMud: yearsForMud,
      laminaePairs: laminaePairs, compaction: compaction,
      mudGauge: mudGauge, CAP_SAY: CAP_SAY, CAP_SAY_SHORT: CAP_SAY_SHORT,
      // 2 — the cliff
      UNITS: UNITS, GROUP_NAMES: GROUP_NAMES, GROUP_LONG: GROUP_LONG,
      SMALL: SMALL, SMALL_NOTES: SMALL_NOTES, SYNAPSID_ORDERS: SYNAPSID_ORDERS,
      FINDS_PER_HOUR: FINDS_PER_HOUR,
      unit: unit, groupCount: groupCount, spanOf: spanOf, dig: dig, AGE_LIT: AGE_LIT,
      OVERLAPS: OVERLAPS, OVERLAP_SAY: OVERLAP_SAY, OVERLAP_SAY_SHORT: OVERLAP_SAY_SHORT,
      TRILOBITE_SPAN: TRILOBITE_SPAN,
      // 3 — the three fins and the real search
      FINS: FINS, JOINTS: JOINTS, SEARCH: SEARCH, TRACKS: TRACKS,
      fin: fin, pushUp: pushUp, expedition: expedition,
      // 4 — the 538 m walk
      WALK: WALK, PERIODS: PERIODS, TRAY: TRAY, FIRST_APPEARANCES: FIRST_APPEARANCES,
      trayItem: trayItem, bandFor: bandFor, flag: flag, periodAt: periodAt,
      // 5 — the museum drawers
      STAGES: STAGES, DRAWER_RULE: DRAWER_RULE, GROUP_SAYS: GROUP_SAYS, MINFINDS: MINFINDS,
      drawers: drawers, drawerAt: drawerAt, drawerNamed: drawerNamed,
      neighbours: neighbours, background: background,
      END_PERMIAN_CHECK: END_PERMIAN_CHECK,
      rng: rng, poisson: poisson
    };
    var w = (typeof window !== 'undefined' && window) ? window
      : (root.window = root.window || {});
    w.InsightLab = w.InsightLab || {};
    w.InsightLab.models = w.InsightLab.models || {};
    w.InsightLab.models.g8fFossil = M;
    if (typeof module !== 'undefined' && module.exports) module.exports = M;
  })(typeof globalThis !== 'undefined' ? globalThis : this);

  const M2 = window.InsightLab.models.g8fFossil;
  L.models['g8f-fossils'] = M2;

  /* ---- shorthands into the model ---- */
  const UNITS = M2.UNITS, GN = M2.GROUP_NAMES, PARTS = M2.PARTS, WALK = M2.WALK, TRAY = M2.TRAY, FINS = M2.FINS;
  const gates = M2.gates, per1000 = M2.per1000, VARVE = M2.LAKE.varveMm;
  const mudOver = (p, y) => M2.mudOverM(p, y);
  const NU = UNITS.length;
  /* a unit's age, from the dated publication where there is one, else from the span its finds are dated to */
  const ageOf = u => u.ageLit ? [u.ageLit.base, u.ageLit.top] : u.ageBase == null ? [u.unitBaseMa, u.unitTopMa] : [u.ageBase, u.ageTop];
  const ageSay = u => { const a = ageOf(u); return a[0].toFixed(a[0] < 100 ? 1 : 0) + '–' + a[1].toFixed(a[1] < 100 ? 1 : 0); };
  const GCOL = { t: '#8A7A5E', s: '#D6CBB2', a: '#C4A882', c: '#DCD2BC', e: '#C9B49A', k: '#D6B894', b: '#BFB49A', r: '#8E7E66', d: '#AE8A62', m: '#C09A74', y: '#B08A5E', p: '#7E8A6A', f: '#B9A47E', l: '#6E7F52', i: '#8A8460', x: '#9A8E7A', w: '#A89A86', v: '#C0A8A0', o: '#9A9484' };
  const GGEO = { t: 'trilo', s: 'shell', a: 'coil', c: 'stem', e: 'ball', k: 'cone', b: 'plate', r: 'bone', d: 'bone', m: 'tooth', y: 'tooth', p: 'bone', f: 'fish', l: 'leaf', i: 'bug', x: 'bug', w: 'stem', v: 'bone', o: 'ball' };
  const GSHP = { t: [1.5, 1.0, .45], s: [1.1, 1.1, .50], a: [1.3, 1.3, .50], c: [.50, .50, 1.7], e: [1.0, 1.0, .90], k: [1.0, 1.0, .80], b: [1.2, 1.2, .35], r: [1.7, .70, .60], d: [2.1, .70, .60], m: [1.1, .60, .50], y: [1.3, .65, .55], p: [1.3, .70, .50], f: [1.5, .60, .50], l: [1.5, 1.1, .25], i: [.90, .70, .40], x: [1.0, .80, .45], w: [1.9, .40, .40], v: [1.1, .60, .50], o: [1.0, 1.0, .60] };
  const HUNTABLE = ['t', 's', 'd', 'r', 'm', 'f', 'l'];
  const nOf = (n, one, many) => n + ' ' + (n === 1 ? one : many);

  /* ============================================================
     THE PREDICTION COMES FIRST — nothing on the page answers the question while the bar is open
     ============================================================ */
  const asking = S => { const R = window.__R; return !!(R && R.S === S && R.ask && R.ask.P && (R.ask.state === 'ask' || R.ask.state === 'run')); };
  const hush = (S, list) => asking(S) ? list.map(q => q.later ? { label: q.label, value: '—', hint: 'after your prediction' } : q) : list;
  function waitPlot(g, why) { const x = g.ctx; if (!x) return; x.clearRect(0, 0, g.w, g.h); x.fillStyle = '#8FA0BC'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 ' + Math.max(12, Math.round(g.w * .018)) + 'px "IBM Plex Sans",system-ui,sans-serif'; x.fillText(why || 'You will see this once you have made your prediction.', g.w / 2, g.h / 2); }

  /* ============================================================
     STATE
     ============================================================ */
  const RUN = [0, 4, 10, 22, 30];                                   // formation: sink · float or stay · mud · the slab
  function setup(S) {
    const p = S.p; if (!S.cam || S.camFor !== p.setup) { S.cam = Camera({ theta: -1.57, phi: .12, dist: 40, target: [0, 0, 6], fov: .72 }); S.camFor = p.setup; S.cam.minDist = 6; S.cam.maxDist = 120; }
    S.ta = 0; S.z = p.drop; S.split = 0; S.dug = {}; S.planted = null; S.lift = 0; S.pulled = 0;
  }
  function step(S, dt) {
    const p = S.p; S.ta += dt;
    if (p.setup === 'formation') { const G = gates(p);
      if (S.ta < RUN[1]) S.z = Math.max(0, p.drop - p.drop * sm(0, RUN[1], S.ta));
      else if (G.down === false && S.ta < RUN[2]) S.z = lerp(0, p.deep, sm(RUN[1], RUN[2], S.ta));
      if (S.ta > RUN[3]) S.split = Math.min(1, S.split + dt * .8); }
    if (p.setup === 'transitional') S.lift = clamp(S.lift + (p.prop && M2.pushUp(p.fin, { elbow: p.elbow, wrist: p.wrist }).holds ? dt * 1.4 : -dt * 2.2), 0, 1);
    if (p.setup === 'timescale' && S.ta > 2.2 && S.planted === null) S.planted = p.flag;
    if (p.setup === 'analyze') S.pulled = clamp(S.pulled + (S.ta > 2.4 ? dt * .9 : -dt), 0, 1);
  }

  /* ============================================================
     1 · FORMATION — the floor of the lake, cut open, at the fish's own size (metres)
     The water column is drawn broken: 20 m of water above, shown as 0.9 m, and the stage says so.
     ============================================================ */
  const LK = { w: .60, d: .30, mud: .095, water: .22, bench: 0, by: -.34 };
  function drawFormation(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85, Gt = gates(p);
    const SLAB = S.ta > RUN[3] - .4;      // the slab is open: the bench is the whole stage
    const sc = G.scene(S, 'lake' + p.part + nar + (tall ? 'T' : 'W') + (SLAB ? 'S' : ''), K => {
      const T = K.T; K.fluid('#2C5F74', '#0C1A22');
      const rockM = { color: '#8A7F6C', roughness: .96, map: K.tex.stone(), bumpMap: K.tex.stone(), bumpScale: 2 };
      K.box([LK.w, LK.d, .11], 'matt', { at: [0, LK.d * .2, -.055 - .002], m: rockM, bevel: .004 });
      const mud = K.box([LK.w, LK.d, 1], 'matt', { at: [0, LK.d * .2, 0], bevel: 0, m: { color: '#6B6250', roughness: 1, map: K.tex.soil(), bumpMap: K.tex.soil(), bumpScale: 1.4 } });
      const lam = K.screen(LK.w, 1, { at: [0, -LK.d * .3 - .004, 0], rot: [Math.PI / 2, 0, 0], px: 1400, lit: false, receive: false });
      K.plane(LK.w, LK.d, 'liquid', { at: [0, LK.d * .2, LK.water], order: 5, m: { color: '#A8DCEA', opacity: .30, side: T.DoubleSide } });
      const brk = K.screen(LK.w, .055, { at: [0, -LK.d * .3 - .006, LK.water * .78], rot: [Math.PI / 2, 0, 0], px: 1200, lit: false, clear: true });
      brk.paint('b', (x, W, H) => { x.strokeStyle = '#DCE8F4'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 60; i++) { const u = i / 60 * W, v = H * (.42 + .16 * (i % 2)); i ? x.lineTo(u, v) : x.moveTo(u, v); } x.stroke(); x.fillStyle = '#DCE8F4'; x.font = '700 ' + H * .36 + 'px ' + A.SANS; x.textAlign = 'center'; x.fillText('20 m of water · drawn broken', W / 2, H * .88); });
      /* what settles is what the student chose: a fish, a shell, or a jellyfish with no hard parts at all */
      let fish; if (p.part === 'shell') fish = A.shell(K, { s: .088 });
      else if (p.part === 'jelly') { fish = K.group(); K.sphere(.092, 'liquid', { in: fish, m: { color: '#DCEAF2', transparent: true, opacity: .50, roughness: .25 } }); fish.scale.set(1, 1, .30); }
      else fish = A.knightia(K, { len: .20 });
      const bits = K.swarm(14, new T.SphereGeometry(.004, 8, 6), 'matt', { m: { color: '#C9B48A' } });
      const bz = -.015; K.box([.42, .26, .022], 'wood', { at: [LK.bench, LK.by, bz - .012], m: { color: '#7A5E3C' }, bevel: .004 });
      const slab = [0, 1].map(() => { const h = K.group(); K.box([.30, .19, .028], 'matt', { in: h, at: [LK.bench, LK.by, bz + .014], m: { color: '#9C907A', roughness: .95, map: K.tex.stone(), bumpMap: K.tex.stone(), bumpScale: 2.4 }, bevel: .003 }); return h; });
      const inRock = p.part === 'shell' ? A.shell(K, { in: slab[1], s: .044, at: [LK.bench, LK.by, bz + .030], m: { color: '#4E4330', roughness: .9 } })
        : p.part === 'jelly' ? (() => { const q = K.group({ in: slab[1], at: [LK.bench, LK.by, bz + .030] }); K.plane(.075, .060, 'matt', { in: q, m: { color: '#5A5340', roughness: .95 } }); return q; })()
        : A.knightia(K, { in: slab[1], len: .10, at: [LK.bench, LK.by, bz + .030], flat: 1, m: { color: '#4E4330', roughness: .9 }, boneColour: '#2A2218' });
      const ham = A.hammer(K, { at: [LK.bench + .20, LK.by - .085, bz + .030], rot: [1.52, 0, .78], len: .20 });
      const MP = SLAB ? [[LK.bench - .125, LK.by + .105, .002], [LK.bench + .125, LK.by + .105, .002]] : tall ? [[-.115, .33, .002], [.115, .33, .002]] : [[-.33, -.30, .002], [.40, -.30, .002]];
      const MW = SLAB ? .13 : .20, MH = SLAB ? .068 : .105;
      MP.forEach(q => K.cyl(.006, Math.max(.004, q[2] + .055), 'steel', { at: [q[0], q[1], (q[2] + .055) / 2 - .002], m: { color: '#8A96A4' } }));
      const clock = K.meter('', { at: [MP[0][0], MP[0][1], MP[0][2] + .055], w: MW, h: MH, tilt: .30 }), dep = K.meter('', { at: [MP[1][0], MP[1][1], MP[1][2] + .055], w: MW, h: MH, tilt: .30 });
      return s => {
        const p2 = s.p, G2 = gates(p2), yr = Math.pow(10, p2.years) * clamp(sm(RUN[2], RUN[3], s.ta), 0, 1), MG = M2.mudGauge(p2, yr), m2 = MG.sceneHeight;
        const h = Math.max(.004, m2); mud.scale.z = h; mud.position.z = -h / 2; lam.scale.y = h; lam.position.z = -h / 2;
        lam.paint(Math.round(h * 400) + p2.rate, (x, W, H) => { const pairs = Math.max(1, MG.laminae), n = Math.min(90, pairs); for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? '#5F5848' : '#A8997C'; x.fillRect(0, i / n * H, W, H / n + .8); } });
        const sunk = sm(0, RUN[1], s.ta), up = G2.down ? 0 : sm(RUN[1], RUN[2], s.ta);
        fish.visible = s.ta < RUN[3] - .2; fish.position.set(-.03, 0, lerp(p2.drop / 20 * LK.water, 0, sunk) + .010 + (G2.down ? 0 : up * (LK.water - .05)));
        fish.rotation.x = up > .5 ? Math.PI : 0; fish.rotation.z = -.1 + up * .3;
        let nb = 0; if (up > .8) { for (let i = 0; i < 14; i++) { const t2 = (s.ta - RUN[2]) * .5 + i / 14; bits.at(nb, -.03 + (hsh(i, 1, 2) - .5) * .22 * t2, (hsh(i, 2, 2) - .5) * .12, LK.water - .012 - t2 * .01 * hsh(i, 3, 2), 1); nb++; } } bits.done(nb);
        const sh = s.ta > RUN[3] - .5; slab.forEach(q => { q.visible = sh; }); ham.visible = sh; inRock.visible = G2.all;
        slab[0].position.z = s.split * .105; slab[0].position.y = -s.split * .135; slab[0].rotation.x = -s.split * .62; ham.rotation.y = sh && s.split < .4 ? Math.sin(s.ta * 11) * .45 : 0;
        clock.show(yr >= 1000 ? (yr / 1000).toFixed(yr < 1e4 ? 1 : 0) + 'k' : yr.toFixed(0), '', '#FFD9A0', 'of ' + Math.pow(10, p2.years).toLocaleString('en'));
        dep.show(MG.text, MG.unit, MG.capped ? '#FFC65C' : '#9FD8E8', MG.sub);
      };
    }, { radius: .6, focus: SLAB ? [LK.bench, LK.by - .02, .012] : [.02, tall ? -.10 : -.14, .04], light: [-.4, -.8, 1], refit: true,
      frame: SLAB ? [[LK.bench - .19, LK.by - .17, -.02], [LK.bench + .19, LK.by + .14, .07]]
        : tall ? [[-.33, -.50, -.08], [.33, .40, .24]] : [[-.52, -.46, -.08], [.56, .18, .24]], view: { theta: -1.55, phi: SLAB ? .72 : .50 } });
    G.draw(g, S, sc, { bg: '#16242E' });
    const L2 = [];
    if (S.ta < RUN[3] - .5) L2.push({ at: [-.03, 0, .016], text: p.part === 'jelly' ? 'a jellyfish, 10 cm' : p.part === 'shell' ? 'a shell, 4 cm' : 'Knightia, 10 cm', sub: nar ? null : p.part === 'jelly' ? 'no hard parts at all' : p.part === 'shell' ? 'a clam shell, all hard part' : 'a real fish of Fossil Lake, Wyoming', side: 't' });
    const MGN = M2.mudGauge(p, Math.pow(10, p.years));
    if (!nar && !SLAB) L2.push({ at: [.10, -LK.d * .3, -.03], text: 'the mud, layer by layer', sub: p.rate + ' mm a year' + (Math.abs(p.rate - VARVE) < 1e-9 ? ', counted between two ash beds' : ', as you set it'), side: 'b' });
    if (MGN.capped) L2.push({ at: [0, 0, LK.water * .55], text: 'the lake has filled', sub: nar ? null : MGN.sayShort || 'the mud has reached the surface: the clock runs on, the gauge does not', side: 't', colour: '#FFC65C', key: 7 });
    if (SLAB) L2.push({ at: [LK.bench, LK.by - .085, .018], text: Gt.all ? 'the ' + (p.part === 'jelly' ? 'jellyfish' : p.part === 'shell' ? 'shell' : 'fish') + ', in the rock' : Gt.covered ? 'the slab broke across it' : 'the slab: nothing in it', sub: Gt.all ? 'bone for bone, 52 million years after it died' : null, side: 'b', tells: true });
    G.labels(g, S, L2); G.handle(g, S, [-.03, 0, S.ta < 1 ? p.drop / 20 * LK.water + .02 : .035], 'drop');
    const PART = p.part === 'jelly' ? 'jellyfish' : p.part === 'shell' ? 'shell' : 'fish', SPY = Math.round(Math.pow(10, p.years) / (RUN[3] - RUN[2])).toLocaleString('en');
    K0.header(g, S.ta < RUN[1] ? (nar ? 'A dead ' + PART + ' settles to the lake floor' : 'A dead ' + PART + ' settles to the floor of the lake') : !Gt.down ? (nar ? 'It floats back up and is taken to pieces' : 'Gas from decay has floated it back to the surface, where the waves and the birds take it to pieces') : S.ta < RUN[3] ? (nar ? 'On the airless bottom the mud buries it' : 'On the airless bottom it lies still while the mud stacks a hair a year') : Gt.all ? (nar ? 'The slab opens: the ' + PART + ' is in the rock' : 'The hammer opens the slab along a layer: the ' + PART + ' is in the rock, ' + (p.part === 'bone' ? 'bone for bone' : p.part === 'shell' ? 'shell and all' : 'as a film on the stone')) : Gt.covered ? (nar ? 'The slab breaks across the ' + PART : 'The rock is too coarse to split along a layer: the slab breaks across the ' + PART) : 'The hammer opens the slab: nothing but mud',
      nar ? 'the block is 30 cm of lake floor at twice life size · 1 s = about ' + SPY + ' years'
      : 'the meters read years since it died and the mud over it · 1 second = about ' + SPY + ' years · 30 cm of lake floor at twice life size');
  }

  /* ============================================================
     2 · ORDER — a cliff of 18 real rock units, dug layer by layer (metres on a bench-sized cliff)
     ============================================================ */
  const ROCKC = ['#C9A978', '#8E9478', '#BDB29A', '#A8A08C', '#C2A280', '#E0C9A2', '#C8BBA0', '#B05E4A', '#9E7F6A', '#E6D3AC', '#C9BC9C', '#A9A58E', '#C6B48E', '#8E9A94', '#B6A98C', '#6E7A74', '#C6AE88', '#E2D2BA'];
  const CL = { w: 1.20, d: .34, H: .70, step: .017 };
  const digOf = (p, hours) => M2.dig('cliff:' + p.seed, { unit: clamp(Math.round(p.layer), 0, NU - 1), hours: Math.max(0, hours), sieve: p.sieve, hunting: p.hunt });
  function drawOrder(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85, i = clamp(Math.round(p.layer), 0, NU - 1);
    const tT = UNITS.reduce((a2, b) => a2 + Math.pow(b.thicknessM || 30, .45), 0), hOf = b => Math.pow(b.thicknessM || 30, .45) / tT * CL.H;
    const zOf = k => { let z = 0; for (let j = 0; j < k; j++) z += hOf(UNITS[j]); return z; };
    const BY = -CL.d / 2 - .30, TW = CL.w * 1.02 / NU;
    /* on a tall stage the row of eighteen small trays goes, and the one tray in front grows to take its place */
    const FW = tall ? .82 : .54, FH = tall ? .27 : .17, FY = BY - (tall ? .13 : .215);
    const sc = G.scene(S, 'cliff' + nar + (tall ? 'T' : 'W'), K => {
      const T = K.T; K.sky({ elevation: 28, azimuth: 140, clouds: .2 });
      K.terrain(6, 5, 60, 50, (u, v) => .02 * Math.sin(u * 9) + .04 * Math.max(0, v - .7), () => '#8C7F66', { at: [0, 1.6, -.004], skirt: -.4 });
      UNITS.forEach((b, k) => { const h = hOf(b), z = zOf(k), hard = (k * 7 % 5) / 5, back = k * CL.step, tex = K.tex.stone();
        const n = 3, step = h / n; for (let j = 0; j < n; j++) { const jag = .010 * (1 - hard) + .010 * (hsh(k, j, 9) - .5);
          K.box([CL.w, CL.d, step * 1.03], 'matt', { at: [0, back + jag, z + (j + .5) * step], m: { color: ROCKC[k % ROCKC.length], roughness: .97, map: tex, bumpMap: tex, bumpScale: 2.2 }, bevel: .0012 }); }
        K.box([CL.w + .004, CL.step * 1.2, Math.max(.0025, h * .06)], 'matt', { at: [0, back - CL.d / 2 + CL.step * .6, z + h], m: { color: '#A99C84', roughness: 1 }, bevel: 0 }); });
      const scree = K.swarm(200, new T.DodecahedronGeometry(.009, 0), 'matt', { m: { color: '#9C8E76', roughness: 1 } });
      for (let i2 = 0; i2 < 200; i2++) { const u = hsh(i2, 1, 7), v = hsh(i2, 2, 7); scree.at(i2, (u - .5) * CL.w * 1.04, -CL.d / 2 - .01 - v * .12, .003 + .016 * (1 - v) * hsh(i2, 4, 7), .3 + .8 * hsh(i2, 3, 7)); } scree.done(200);
      if (!tall) K.box([CL.w * 1.06, .16, .018], 'wood', { at: [0, BY, -.009], m: { color: '#6B5235' }, bevel: .003 });
      const trays = tall ? [] : UNITS.map((b, k) => { const gq = K.group({ at: [-CL.w * .51 + (k + .5) * TW, BY, .004], rot: [-.14, 0, 0] });
        K.box([TW * .88, .095, .0035], 'wood', { in: gq, m: { color: '#C9B48E' }, bevel: .001 });
        [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a2, b2]) => K.box([a2 ? .0030 : TW * .88, b2 ? .0030 : .095, .008], 'wood', { in: gq, at: [a2 * TW * .44, b2 * .0475, .005], m: { color: '#8A6B46' }, bevel: .0008 }));
        /* an age under every third tray, wide enough to be read, instead of eighteen labels at four pixels */
        if (k % 3 === 0) { const lb = K.screen(TW * 2.5, .030, { in: gq, at: [0, -.066, .0012], px: 900, lit: false, clear: true });
          lb.paint('t', (x, W, H) => { const a = ageOf(b); x.fillStyle = '#E8DCC4'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .54 + 'px ' + A.SANS; x.fillText(a[0].toFixed(0) + '–' + a[1].toFixed(0) + ' Ma', W / 2, H * .5); }); }
        return gq; });
      const geo = new T.SphereGeometry(.0105, 12, 8);
      const sws = {}; if (!tall) Object.keys(GCOL).forEach(k => { sws[k] = K.swarm(60, geo, 'matt', { m: { color: GCOL[k], roughness: .9 } }); });
      /* the tray in front: what this dig brought out, at a size a student can count */
      K.box([FW + .03, FH + .03, .010], 'wood', { at: [0, FY, .005], m: { color: '#6B5235' }, bevel: .003 });
      K.box([FW, FH, .004], 'wood', { at: [0, FY, .011], m: { color: '#C9B48E' }, bevel: .001 });
      [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([a2, b2]) => K.box([a2 ? .005 : FW, b2 ? .005 : FH, .013], 'wood', { at: [a2 * FW / 2, FY + b2 * FH / 2, .0165], m: { color: '#8A6B46' }, bevel: .001 }));
      /* one figure a group, so a shell is not a reptile at fifteen pixels */
      const R0 = tall ? .0205 : .0150, GEO = {
        ball: () => new T.SphereGeometry(R0, 14, 10),
        shell: () => new T.SphereGeometry(R0, 16, 8, 0, Math.PI * 2, 0, Math.PI * .55).rotateX(Math.PI / 2),
        coil: () => new T.TorusGeometry(R0 * .72, R0 * .34, 8, 20),
        trilo: () => new T.SphereGeometry(R0, 16, 10).scale(1, 1, .42),
        stem: () => new T.CylinderGeometry(R0 * .34, R0 * .34, R0 * 2.6, 10).rotateX(Math.PI / 2),
        cone: () => new T.ConeGeometry(R0 * .85, R0 * 1.9, 12).rotateX(Math.PI / 2),
        plate: () => new T.CylinderGeometry(R0 * .95, R0 * .95, R0 * .34, 14).rotateX(Math.PI / 2),
        bone: () => new T.CapsuleGeometry(R0 * .42, R0 * 1.8, 4, 10).rotateZ(Math.PI / 2),
        tooth: () => new T.ConeGeometry(R0 * .62, R0 * 1.6, 10),
        fish: () => new T.SphereGeometry(R0, 14, 10).scale(1.5, .55, .75),
        leaf: () => new T.SphereGeometry(R0, 12, 8).scale(1.4, .95, .16),
        bug: () => new T.SphereGeometry(R0, 10, 8).scale(1.0, .62, .46) };
      const big = {}; Object.keys(GCOL).forEach(k => { big[k] = K.swarm(40, (GEO[GGEO[k]] || GEO.ball)(), 'matt', { m: { color: GCOL[k], roughness: .85 } }); });
      const flab = K.screen(FW, .030, { at: [0, FY - FH / 2 - .022, .002], px: 1024, lit: false, clear: true });
      const ham = A.hammer(K, { at: [-CL.w * .30, -.10, .04], rot: [1.15, 0, .4], len: .20 });
      return s => {
        const p2 = s.p, i2 = clamp(Math.round(p2.layer), 0, NU - 1), done = sm(1, 9, s.ta), R = digOf(p2, p2.hours * done);
        ham.position.set(-CL.w * .28 + .012 * Math.sin(s.ta * 7) * (done < 1 ? 1 : 0), i2 * CL.step - CL.d / 2 - .004, zOf(i2) + hOf(UNITS[i2]) + .012);
        if (done >= 1) s.dug[i2] = R.byGroup;
        /* the front tray: every kind this dig found, laid out in rows */
        { const got = R.found.slice(0, 40), cols = tall ? 7 : 8;
          Object.keys(GCOL).forEach(k => { let m2 = 0; got.forEach((q, j) => { if (q.group !== k) return; const c = j % cols, r2 = Math.floor(j / cols), sh = GSHP[k];
              big[k].at(m2++, (c - (cols - 1) / 2) * FW / cols, FY + (1.5 - r2) * FH / 4.4, .018, 1); }); big[k].done(m2); });
          flab.paint(p2.layer + ':' + p2.hours + ':' + p2.sieve + ':' + p2.hunt + ':' + (done >= 1 ? 1 : 0), (x, W, H) => {
            x.fillStyle = '#D6C7A8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .50 + 'px ' + A.SANS;
            x.fillText(got.length ? got.length + (got.length === 1 ? ' kind found' : ' kinds found') + ' in ' + p2.hours + ' hours' : 'nothing found \u2014 which is not the same as nothing there', W / 2, H * .5); }); }
        const now = {}; Object.keys(GCOL).forEach(k => { now[k] = 0; });
        if (!tall) Object.keys(GCOL).forEach(k => { const sw = sws[k]; let n = 0;
          UNITS.forEach((b, kk) => { const got = kk === i2 ? (R.byGroup[k] || 0) : ((s.dug[kk] && s.dug[kk][k]) || 0), m = Math.min(10, got), t2 = trays[kk];
            for (let j = 0; j < m && n < 60; j++) { const dx = ((j % 4) - 1.5) * (TW * .21) + (hsh(kk, j, 5) - .5) * .003, dy = (Math.floor(j / 4) - 1) * .026, c = Math.cos(.14), s2 = Math.sin(.14), q = GSHP[k], big = kk === i2 ? 1.25 : 1;
              sw.at(n++, t2.position.x + dx, t2.position.y + dy * c, t2.position.z - dy * s2 + .008, [q[0] * big, q[1] * big, q[2] * big], undefined); } });
          sw.done(n); });
      };
    }, { radius: 1.2, focus: [0, tall ? -.24 : -.30, CL.H * .30], light: [-.5, -.8, .9], frame: [[-CL.w / 2 - .05, tall ? FY - FH / 2 - .055 : -CL.d / 2 - .66, 0], [CL.w / 2 + .05, NU * CL.step - CL.d / 2 + .06, CL.H + .06]], view: { theta: -1.51, phi: .40 } });
    G.draw(g, S, sc, { bg: '#20262E' });
    const b = UNITS[i], R = digOf(p, p.hours), ks = Object.keys(R.byGroup).sort((x, y) => R.byGroup[y] - R.byGroup[x]);
    const KN = {}; R.found.forEach(q => { KN[q.group] = (KN[q.group] || 0) + 1; });
    const kk = Object.keys(KN).sort((x, y) => KN[y] - KN[x]), nk = R.found.length;
    const L2 = [{ at: [(tall ? .46 : -.40) * CL.w, i * CL.step - CL.d / 2, zOf(i) + hOf(b) * .5], text: b.name, sub: tall ? ageSay(b) + ' Ma · ' + b.rock.split(' ')[0] : ageSay(b) + ' million years ago · ' + b.rock, side: tall ? 'r' : 'l' }];
    if (!nar && !tall) L2.push({ at: [-CL.w * .51 + (i + .5) * TW, BY + .048, .012], text: 'this layer’s tray', sub: 'the eighteen trays stay in rock order, oldest at the left', side: 't', key: 6 });
    L2.push({ at: [tall ? 0 : -.30, tall ? FY + FH / 2 + .02 : FY - FH / 2 - .055, .012], text: 'what this dig brought out', sub: nar ? (R.found.length ? Math.min(40, R.found.length) + ' kinds, one of each' : 'nothing — which is not the same as nothing there') : 'one of each kind the hammer found, at a size you can count', side: tall ? 't' : 'l', tells: true });
    G.labels(g, S, L2); G.handle(g, S, [-CL.w * .28, i * CL.step - CL.d / 2 - .004, zOf(i) + hOf(b) + .012], 'layer');
    K0.header(g, S.ta < 1.2 ? (nar ? b.name + ': ' + ageSay(b) + ' million years old' : 'The hammer goes to the ' + b.name + ', ' + ageSay(b) + ' million years old') : nk ? p.hours + (nar ? ' h in the ' : ' hours in the ') + b.name + ': ' + nk + (nk === 1 ? ' kind' : ' kinds') + ' — ' + kk.slice(0, nar ? 2 : 3).map(k => KN[k] + ' ' + GN[k]).join(', ') : nar ? p.hours + ' h in the ' + b.name + ': the tray is empty' : p.hours + ' hours in the ' + b.name + ' and the tray is empty — nothing found is not the same as nothing there',
      nar ? 'a find is one database record · ' + NU + ' units in their real order'
      : NU + ' rock units in their real order · thicknesses drawn to a scale that keeps thin beds visible · a find is one database record · how fast a dig turns them up is an estimate');
  }

  /* ============================================================
     3 · TRANSITIONAL — three real fins on a black bench, and the search that found the middle one
     ============================================================ */
  const FX = [-.33, .01, .35], FY = [.30, 0, -.30], MAP = { w: 1.12, d: .62, z: .006 };   // in a row on a wide stage, in a column on a tall one
  const finOf = k => M2.fin(k) || FINS[1];
  const ROCKS = [{ v: 'river/delta', c: '#B98A52', n: 'river and delta' }, { v: 'shallow', c: '#79A89C', n: 'shallow sea' }, { v: 'deep', c: '#41617E', n: 'deep sea floor' }, { v: 'dune', c: '#D9BE86', n: 'desert dune' }];
  function drawTrans(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85, big = p.target === 'search';
    const sc = big ? searchScene(S, G, A, nar) : benchScene(S, G, A, nar, tall);
    G.draw(g, S, sc, { bg: big ? '#0E1620' : '#0B1018' });
    if (big) { const E = M2.expedition('dig:' + p.seed, { ageMa: p.age, rock: p.rock, exposure: p.expose, seasons: p.seasons });
      G.labels(g, S, [{ at: [0, -MAP.d * .42, .10], text: p.age + ' million-year rock', sub: (ROCKS.find(q => q.v === p.rock) || ROCKS[0]).n + ' · ' + (p.expose === 'exposed' ? 'bare at the surface' : p.expose === 'ice' ? 'under ice' : 'buried') + ' · ' + nOf(p.seasons, 'field season', 'field seasons'), side: 'b', tells: true }]
        .concat(nar || !E.found ? [] : [{ at: [.22, .04, .055], text: 'a skull in the cliff face', sub: 'found in season ' + E.foundInSeason, side: 't' }]));
      K0.header(g, S.ta < 2 ? (nar ? 'Choose the ground, then dig' : 'Choose the ground: how old, what kind of rock, and whether it is bare') : E.found ? (nar ? 'Season ' + E.foundInSeason + ': a flat-headed skull' : 'Season ' + E.foundInSeason + ': a skull with a flat head weathering out of the cliff') : nar ? 'Nothing, after ' + nOf(p.seasons, 'season', 'seasons') : 'Nothing, after ' + nOf(p.seasons, 'season', 'seasons') + ' — ' + E.why,
        nar ? 'the chance a season brings one is an estimate'
        : 'the real search worked the Fram Formation on Ellesmere Island in 1999, 2000, 2002 and 2004, and found Tiktaalik in the fifth season · the chance per season here is an estimate from that one sequence');
      return; }
    const f = finOf(p.fin), U = M2.pushUp(p.fin, { elbow: p.elbow, wrist: p.wrist });
    const kf = Math.max(0, FINS.indexOf(f));
    /* propped, the stage holds one fin only, so only that one is named */
    const L2 = FINS.map((q, k) => tall ? ({ at: [.13, FY[k], .012], text: q.name + ' · ' + q.ageMa + ' Ma', sub: null, side: 'r', key: 9 - k })
      : ({ at: [FX[k] + .02, -.07, .012], text: q.name + ' · ' + q.ageMa + ' Ma', sub: q.key === p.fin && !nar ? q.says : null, side: 'b', key: 9 - k }))
      .filter((_, k) => !p.prop || k === kf);
    if (tall && !p.prop) L2.push({ at: [-.13, FY[2] - .22, .012], text: 'footprints with digits, ' + M2.TRACKS.ageMa + ' Ma', sub: 'older than all three', side: 'b', colour: '#F6C64A', key: 2 });
    if (p.prop) L2.push({ at: [(tall ? -.11 : FX[kf] - .11) - .06, tall ? FY[kf] : 0, .052], text: 'the body it must hold up', sub: nar ? null : 'about ' + f.bodyLengthM.toFixed(1) + ' m long — an estimate', side: 't', key: 7 });
    G.labels(g, S, L2); G.handle(g, S, tall ? [-.055, FY[kf], .022] : [FX[kf] + .055, 0, .022], 'elbow');
    K0.header(g, S.ta < 2 ? 'Three fins, 20 million years apart' : p.prop ? (nar ? (U.holds ? f.name + ' holds the push-up' : f.name + ' cannot hold it') : (U.holds ? f.name + ' holds the push-up: ' + U.says : f.name + ' cannot: ' + U.says)) : nar ? 'The same three bones in all three' : 'The same three bones at the shoulder end of all three: one upper bone, then two below it',
      nar ? 'drawn nearer in size than they were · cousins near the line, not one the ancestor of the next'
      : 'the animals were about 1 m, 2 m and 0.6 m long, drawn nearer in size than that · the bones are the published list; the lengths and the joint ranges are estimates · cousins near the line: none of the three is the ancestor of the next');
  }
  function benchScene(S, G, A, nar, tall) {
    const PX = k => tall ? -.11 : FX[k] - .11, PY = k => tall ? FY[k] : 0;
    /* with the prop on, the stage closes in on the fin being asked to hold the body up:
       the lift is 26 mm of a bench a metre wide, and across the whole bench it cannot be seen */
    const kSel = Math.max(0, FINS.findIndex(q => q.key === S.p.fin)), PROP = !!S.p.prop;
    return G.scene(S, 'fins' + nar + (tall ? 'T' : 'W') + (PROP ? 'P' + kSel : ''), K => {
      const T = K.T; K.lab({ w: tall ? .62 : 1.10, d: tall ? 1.00 : .56, top: 'slate', room: .30 });
      const LOF = f => .075 + f.bodyLengthM * .095;
      const limbs = FINS.map((f, k) => A.finLimb(K, { at: [PX(k), PY(k), .014 + LOF(f) * .50], L: LOF(f), wrist: f.wrist, digits: f.digits, rays: f.digits ? 0 : 1 }));
      /* the body the fin belongs to: a tapered, flat-headed silhouette, not a block.
         Drawn to the same length as the box it replaces, and kept faint: the bones are the subject. */
      const ghost = FINS.map((f, k) => { const BL = f.bodyLengthM * .085;
        const b = K.blob(.5, x => { const u = clamp((x + 1) / 2, 0, 1); return .18 + .82 * Math.pow(Math.sin(Math.PI * Math.pow(u, .46)), .62); },
          'matt', { at: [PX(k) - .06, PY(k), .014 + LOF(f) * .50], seg: 54, m: { color: '#35424F', roughness: .9, transparent: true, opacity: .70 } });
        b.scale.set(BL, .052, .024); return b; });
      const mud = K.box(tall ? [.46, .86, .005] : [1.04, .26, .005], 'matt', { at: [tall ? -.06 : 0, 0, .0045], m: { color: '#42392A', roughness: 1 }, bevel: .001 });
      const bar = tall ? null : K.screen(1.00, .068, { at: [0, .132, .103], rot: [Math.PI / 2, 0, 0], px: 2048, lit: false, clear: true });
      if (bar)
      bar.paint('ages', (x, W, H) => { x.fillStyle = '#6B7E9C'; x.fillRect(W * .05, H * .56, W * .90, 4); x.textAlign = 'center'; x.textBaseline = 'middle';
        const UX = ma => W * (.05 + .90 * (398 - ma) / 36);
        FINS.forEach(f => { const u = UX(f.ageMa); x.fillStyle = '#DCE8FA'; x.fillRect(u - 2.5, H * .42, 5, H * .28); x.font = '700 ' + H * .30 + 'px ' + A.SANS; x.fillText(f.ageMa + ' Ma', u, H * .88); });
        const t = UX(M2.TRACKS.ageMa); x.fillStyle = '#F6C64A'; x.fillRect(t - 2.5, H * .42, 5, H * .28); x.font = '700 ' + H * .28 + 'px ' + A.SANS; x.textAlign = 'left'; x.fillText('footprints with digits, ' + M2.TRACKS.ageMa + ' Ma \u2014 older than all three', t + 8, H * .20); });
      return s => { const p = s.p, k = FINS.findIndex(q => q.key === p.fin), U = M2.pushUp(p.fin, { elbow: p.elbow, wrist: p.wrist });
        limbs.forEach((lb, j) => { const mine = j === k, J = M2.JOINTS[FINS[j].key], z0 = .014 + LOF(FINS[j]) * .50, up2 = mine && p.prop && U.holds ? s.lift * .026 : 0;
          lb.pose(mine ? p.shoulder : J.shoulder[1] * .5, mine ? p.elbow : J.elbow[1] * .5, mine ? p.wrist : J.wrist[1] * .5);
          ghost[j].position.z = z0 + up2; lb.position.z = z0 + up2; });
        mud.visible = !!s.p.prop; };
    }, { radius: .7, focus: PROP ? [(tall ? -.11 : FX[kSel] - .11) + .02, tall ? FY[kSel] : 0, .050] : [tall ? -.04 : 0, -.01, .045], light: [-.4, -.8, .9], env: .40, refit: true,
      frame: PROP ? (c => [[c[0] - .150, c[1] - .085, 0], [c[0] + .150, c[1] + .070, .120]])([(tall ? -.11 : FX[kSel] - .11) + .02, tall ? FY[kSel] : 0])
        : tall ? [[-.26, -.46, 0], [.26, .46, .105]] : [[-.52, -.16, 0], [.52, .14, .145]], view: { theta: -1.53, phi: PROP ? .16 : tall ? .40 : .22 } });
  }
  function searchScene(S, G, A, nar) {
    return G.scene(S, 'map' + nar, K => {
      const T = K.T; K.lab({ w: 1.30, d: .80, top: 'slate', room: .30 });
      const sheet = K.box([MAP.w, MAP.d, .004], 'matt', { at: [0, 0, MAP.z], m: { color: '#E8E0CE', roughness: .9 }, bevel: .002 });
      const paint = K.screen(MAP.w, MAP.d, { at: [0, 0, MAP.z + .0025], px: 2048, lit: false, clear: true });
      const flag = A.flagPin(K, { at: [0, 0, MAP.z + .004], h: .055, colour: '#F25CB8' });
      const camp = K.group(); K.box([.030, .024, .016], 'matt', { in: camp, at: [0, 0, .008], m: { color: '#E86A3A' }, bevel: .003 });
      const skull = A.pebble(K, [0, 0, 0], [.022, .014, .007], { seed: 5, m: { color: '#CBBC9A' } });
      const ice = K.plane(MAP.w, MAP.d, new T.MeshBasicMaterial({ color: '#DCEAF4', transparent: true, opacity: .62, toneMapped: false }), { at: [0, 0, MAP.z + .006], cast: false });
      return s => {
        const p = s.p, E = M2.expedition('dig:' + p.seed, { ageMa: p.age, rock: p.rock, exposure: p.expose, seasons: p.seasons }), shown = s.ta > 2;
        paint.paint(p.age + p.rock + (shown ? 1 : 0), (x, W, H) => {
          /* NOT a map of real ground, and it does not pretend to be: a chart of the choice.
             Eight 50-million-year columns against the four kinds of rock, with the one square
             the real search was looking for marked on it. */
          const GX0 = W * .225, GX1 = W * .975, GY0 = H * .185, GY1 = H * .905, CW = (GX1 - GX0) / 8, RH = (GY1 - GY0) / ROCKS.length;
          x.textBaseline = 'middle';
          x.fillStyle = '#1C2430'; x.font = '800 ' + H * .046 + 'px ' + A.SANS; x.textAlign = 'left';
          x.fillText('WHERE TO LOOK', W * .025, H * .060);
          x.fillStyle = '#5A6271'; x.font = '600 ' + H * .034 + 'px ' + A.SANS;
          x.fillText('the age and the kind of rock you have chosen \u2014 a chart, not a map of real ground', W * .025, H * .115);
          x.textAlign = 'center'; x.fillStyle = '#20262E'; x.font = '700 ' + H * .034 + 'px ' + A.SANS;
          for (let i = 0; i < 8; i++) x.fillText((500 - i * 50) + '\u2013' + (450 - i * 50), GX0 + (i + .5) * CW, GY0 - H * .030);
          x.textAlign = 'right'; x.font = '700 ' + H * .036 + 'px ' + A.SANS;
          ROCKS.forEach((r, j) => { x.fillStyle = '#20262E'; x.fillText(r.n, GX0 - W * .012, GY0 + (j + .5) * RH); });
          for (let i = 0; i < 8; i++) for (let j = 0; j < ROCKS.length; j++) {
            x.fillStyle = ROCKS[j].c; x.globalAlpha = .34; x.fillRect(GX0 + i * CW + 2, GY0 + j * RH + 2, CW - 4, RH - 4); x.globalAlpha = 1; }
          /* the square the Tiktaalik search was looking for: 375 Ma, river and delta */
          const TI = 2, TJ = 0;
          x.strokeStyle = '#2E7D46'; x.lineWidth = Math.max(3, H * .006); x.setLineDash([H * .018, H * .012]);
          x.strokeRect(GX0 + TI * CW + 2, GY0 + TJ * RH + 2, CW - 4, RH - 4); x.setLineDash([]);
          x.fillStyle = '#2E7D46'; x.font = '700 ' + H * .030 + 'px ' + A.SANS; x.textAlign = 'center';
          x.fillText('Tiktaalik, 375 Ma', GX0 + (TI + .5) * CW, GY0 + (TJ + .5) * RH);
          /* the square you have picked */
          const mi = clamp(Math.floor((500 - p.age) / 50), 0, 7), mj = Math.max(0, ROCKS.findIndex(r => r.v === p.rock));
          const win = mi === TI && mj === TJ;
          x.fillStyle = win ? 'rgba(124,240,176,.45)' : 'rgba(246,198,74,.22)';
          x.fillRect(GX0 + mi * CW + 2, GY0 + mj * RH + 2, CW - 4, RH - 4);
          x.strokeStyle = win ? '#7CF0B0' : '#F6C64A'; x.lineWidth = Math.max(4, H * .009);
          x.strokeRect(GX0 + mi * CW + 2, GY0 + mj * RH + 2, CW - 4, RH - 4);
          x.fillStyle = '#1C2430'; x.font = '700 ' + H * .030 + 'px ' + A.SANS;
          x.fillText(p.age + ' Ma', GX0 + (mi + .5) * CW, GY0 + (mj + .5) * RH + (win ? H * .038 : 0));
        });
        const GU = clamp(Math.floor((500 - p.age) / 50), 0, 7), GV = Math.max(0, ROCKS.findIndex(r => r.v === p.rock));
        const fx = -MAP.w / 2 + MAP.w * (.225 + (GU + .5) / 8 * .750), fy = MAP.d / 2 - MAP.d * (.185 + (GV + .5) / ROCKS.length * .720);
        flag.position.set(fx, fy, MAP.z + .004);
        camp.position.copy(flag.position); camp.visible = s.ta > 1.2; skull.visible = E.found && s.ta > 2.4; skull.position.set(fx + .03, flag.position.y, MAP.z + .008);
        ice.visible = p.expose === 'ice';
      };
    }, { radius: .8, focus: [0, 0, .02], light: [-.35, -.85, .9], env: .40, frame: [[-MAP.w / 2 - .03, -MAP.d / 2 - .03, 0], [MAP.w / 2 + .03, MAP.d / 2 + .03, .07]], view: { theta: -1.52, phi: .74 } });
  }

  /* ============================================================
     4 · TIMESCALE — 538.8 m of rock, a metre for every million years, drawn at 1 : 450 on a bench
     ============================================================ */
  const WK = { x0: -.56, x1: .56, y: .02, w: .130 };                       // the walk, drawn
  const WX = m => lerp(WK.x1, WK.x0, clamp(m, 0, WALK.metres) / WALK.metres);   // 0 m (today) at the right, 538.8 m at the left
  const fmtMa = v => { if (v >= 1) return v.toFixed(v < 10 ? 1 : 0) + ' million years ago'; if (v === 0) return 'today';
    const y = v * 1e6, r = y >= 10000 ? Math.round(y / 100) * 100 : Math.round(y);      // a million years is a million years, not a thousand
    return r.toLocaleString('en') + ' years ago'; };
  const PCOL = { Cambrian: '#7FA056', Ordovician: '#4DA58C', Silurian: '#B3E1B6', Devonian: '#CB8C37', Carboniferous: '#67A599', Permian: '#E8553B', Triassic: '#9A5BA8', Jurassic: '#34B2C9', Cretaceous: '#8FCB5E', Paleogene: '#FD9A52', Neogene: '#F5D63A', Quaternary: '#F7F7A0' };
  /* on a tall stage the same 538.8 m is folded into three rows, so a metre is three times as wide */
  const TRN = 3, TRG = .215, trM = () => WALK.metres / TRN;
  const trow = m => { const mm = clamp(+m || 0, 0, WALK.metres), R = trM(), r = Math.min(TRN - 1, Math.floor(mm / R)), f = (mm - r * R) / R;
    return { r, x: WK.x1 - f * (WK.x1 - WK.x0), y: WK.y + (TRN - 1) / 2 * TRG - r * TRG }; };
  const trY = r => WK.y + (TRN - 1) / 2 * TRG - r * TRG, TLY = () => trY(TRN - 1) - .235;      // the lens, under the last row
  const WPX = (t, m) => t ? trow(m).x : WX(m), WPY = (t, m) => t ? trow(m).y : WK.y;
  function drawTime(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85;
    const item = M2.trayItem(p.spec) || TRAY[0], band = M2.bandFor(p.spec), shown = S.ta > 2.2;
    const LW = WK.x1 - WK.x0, LX = (WK.x0 + WK.x1) / 2, lensY = tall ? TLY() : WK.y + .255;
    const sc = G.scene(S, 'walk' + nar + (tall ? 'T' : 'W') + p.lens, K => {
      const T = K.T; K.lab({ w: 1.40, d: tall ? 1.30 : .70, top: 'slate', room: .34 });
      const rows = tall ? TRN : 1, faces = [], marks = [];
      for (let r = 0; r < rows; r++) { const y = tall ? trY(r) : WK.y;
        K.box([LW, WK.w, .006], 'matt', { at: [LX, y, .003], m: { color: '#2E3744', roughness: .95 }, bevel: .002 });
        faces.push(K.screen(LW, WK.w, { at: [LX, y, .0062], px: 2048, lit: false, clear: true }));
        marks.push(K.screen(LW, tall ? .070 : .124, { at: [LX, y - WK.w / 2 - (tall ? .044 : .071), .001], px: 2048, lit: false, clear: true })); }
      const lens = K.box([LW, .130, .005], 'matt', { at: [LX, lensY, .0025], m: { color: '#121A26', roughness: .9 }, bevel: .002 });
      const lface = K.screen(LW, .130, { at: [LX, lensY, .0055], px: 2048, lit: false, clear: true });
      const lrim = [-1, 1].map(() => K.box([.005, .148, .013], 'brass', { at: [0, lensY, .0075], bevel: .001 }));
      const flag = A.flagPin(K, { at: [0, WK.y, .006], h: .060, colour: '#F25CB8' });
      const show = K.group({ at: [0, tall ? lensY - .150 : WK.y - .215, .004] });
      const fish = A.knightia(K, { in: show, len: .160 }), tri = A.trilobite(K, { in: show, s: .090 }), tth = A.tooth(K, { in: show, s: .075 }), cri = A.crinoid(K, { in: show, s: .075 }), shl = A.shell(K, { in: show, s: .075 });
      const bone = A.pebble(K, [0, 0, .016], [.060, .036, .020], { in: show, seed: 9, m: { color: '#D8C9A6' } });
      return s => {
        const p2 = s.p, it = M2.trayItem(p2.spec) || TRAY[0], b = M2.bandFor(p2.spec), see = s.ta > 2.2, R = trM();
        faces.forEach((fc, r) => { const lo = tall ? r * R : 0, hi = tall ? (r + 1) * R : WALK.metres;
          fc.paint(p2.spec + (see ? 1 : 0) + p2.marks + r, (x, W, H) => { const ux = ma => (hi - clamp(ma, lo, hi)) / (hi - lo) * W;
            M2.PERIODS.forEach(q => { if (q.topMa >= hi || q.baseMa <= lo) return; const u0 = ux(q.baseMa), u1 = ux(q.topMa);
              x.fillStyle = PCOL[q.name] || '#6B7A8C'; x.fillRect(u0, 0, u1 - u0, H);
              /* the name is printed whole, or shortened, or not at all — never cut off mid-word */
              const bw = Math.abs(u1 - u0); if (bw > W * .02) { x.save(); x.translate((u0 + u1) / 2, H * .52); x.fillStyle = 'rgba(18,24,34,.84)'; x.textAlign = 'center'; x.textBaseline = 'middle';
                let put = ''; for (const [f, t] of [[tall ? .30 : .26, q.name], [tall ? .26 : .22, q.name], [tall ? .26 : .22, q.name.slice(0, 4) + '.'], [tall ? .22 : .19, q.name.slice(0, 4) + '.']]) { x.font = '700 ' + H * f + 'px ' + A.SANS; if (x.measureText(t).width < bw * .92) { put = t; break; } }
                if (put) x.fillText(put, 0, 0); x.restore(); } });
            if (see && b.toM < hi && b.fromM > lo) { const u0 = ux(b.fromM), u1 = ux(b.toM);
              x.fillStyle = 'rgba(255,255,255,.90)'; x.fillRect(Math.min(u0, u1), H * .06, Math.max(1.5, Math.abs(u1 - u0)), H * .18); x.fillRect(Math.min(u0, u1), H * .76, Math.max(1.5, Math.abs(u1 - u0)), H * .18); }
          }); });
        marks.forEach((mk, r) => { const lo = tall ? r * R : 0, hi = tall ? (r + 1) * R : WALK.metres;
          mk.paint(p2.marks + (see ? 1 : 0) + r, (x, W, H) => { const ux = m => (hi - m) / (hi - lo) * W, step = tall ? 20 : 100;
            x.textBaseline = 'middle'; x.fillStyle = '#AFC0DC'; x.font = '600 ' + H * (tall ? .46 : .22) + 'px ' + A.SANS; x.textAlign = 'center';
            for (let m = Math.ceil(lo / step) * step; m <= hi + .001; m += step) { if (m > WALK.metres) break; x.fillRect(ux(m) - 1, 0, 2, H * .14); if (!tall || m % 60 === 0) x.fillText(m + ' m', clamp(ux(m), W * .04, W * .96), H * .14); }
            if (p2.marks !== 'periods') { x.fillStyle = '#E8DCC4'; x.font = '700 ' + H * (tall ? .42 : .25) + 'px ' + A.SANS; x.textAlign = 'center';
              const rows = [[], [], []], ROWY = tall ? [.80, .80, .80] : [.42, .67, .92];
              M2.FIRST_APPEARANCES.slice().sort((a2, b2) => b2.ma - a2.ma).forEach(q => { if (q.ma >= hi || q.ma <= lo) return;
                const u = ux(q.ma), t = q.name + (q.caveat ? ' *' : ''), w2 = x.measureText(t).width, a3 = clamp(u, w2 / 2 + 3, W - w2 / 2 - 3);
                let r = -1; for (let k = 0; k < 3; k++) if (!rows[k].some(v => Math.abs(v[0] - a3) < v[1] + w2 / 2 + 7)) { r = k; break; }
                if (r < 0) return; rows[r].push([a3, w2 / 2]); x.fillRect(u - 1, H * .26, 2, H * .10); x.fillText(t, a3, H * ROWY[r]); }); }
          }); });
        const C = p2.lensAt, half = 5;                                       // the lens: ten metres of the walk across the whole stage
        lface.paint(p2.lens + C + p2.spec + (see ? 1 : 0), (x, W, H) => {
          if (!p2.lens) { x.fillStyle = '#9FB0C8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 ' + H * .30 + 'px ' + A.SANS; x.fillText('the lens is off', W / 2, H / 2); return; }
          const lo = Math.max(0, C - half), hi = lo + 2 * half, ux = m => (hi - m) / (hi - lo) * W;
          M2.PERIODS.forEach(q => { const u0 = ux(Math.min(q.baseMa, hi)), u1 = ux(Math.max(q.topMa, lo)); if (q.topMa > hi || q.baseMa < lo) return;
            x.fillStyle = PCOL[q.name] || '#6B7A8C'; x.fillRect(u0, 0, u1 - u0, H * .72); x.fillStyle = 'rgba(18,24,34,.80)'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .22 + 'px ' + A.SANS; if (u1 - u0 > W * .06) x.fillText(q.name, (u0 + u1) / 2, H * .36); });
          if (see) { const u0 = ux(Math.min(b.fromM, hi)), u1 = ux(Math.max(b.toM, lo)); if (b.toM <= hi && b.fromM >= lo) { x.fillStyle = 'rgba(255,255,255,.92)'; x.fillRect(Math.min(u0, u1), H * .04, Math.max(2, Math.abs(u1 - u0)), H * .10); } }
          x.fillStyle = '#C8D6EE'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '700 ' + H * .22 + 'px ' + A.SANS;
          for (let m = Math.ceil(lo); m <= hi; m++) { const u = ux(m); x.fillRect(u - 1, H * .74, 2, H * .10); if (m % 2 === 0) x.fillText(m + ' m', u, H * .92); }
        });
        lens.visible = lrim[0].visible = lrim[1].visible = true;
        /* the two brass edges stand on the walk itself, at the ten metres the lens is showing */
        lrim.forEach((q, k) => { const lm = clamp(p2.lensAt + (k ? 5 : -5), 0, WALK.metres); q.position.set(WPX(tall, lm), WPY(tall, lm), .0075); });
        flag.position.set(WPX(tall, p2.flag), WPY(tall, p2.flag), .006);
        [fish, tri, tth, cri, shl, bone].forEach(q => { q.visible = false; });
        const pick = { knightia: fish, trilobite: tri, trex: tth, crinoid: cri, ammonite: shl, mammoth: tth, human: bone, tiktaalik: bone }[p2.spec] || bone;
        pick.visible = true; show.position.x = tall ? clamp(WPX(tall, p2.flag), WK.x0 + .10, WK.x1 - .10) : WX(p2.flag);
      };
    }, { radius: .9, focus: [0, tall ? (trY(0) + lensY) / 2 : WK.y + .02, .02], light: [-.35, -.85, .9], env: .42,
      frame: tall ? [[WK.x0 - .03, lensY - .215, 0], [WK.x1 + .03, trY(0) + WK.w / 2 + .05, .07]] : [[WK.x0 - .05, -.30, 0], [WK.x1 + .05, .34, .07]], view: { theta: -1.52, phi: tall ? .80 : .66 } });
    G.draw(g, S, sc, { bg: '#0D131C' });
    const err = M2.flag(p.spec, p.flag);
    G.labels(g, S, [{ at: [tall ? clamp(WPX(tall, p.flag), WK.x0 + .10, WK.x1 - .10) : WX(p.flag), tall ? lensY - .150 : WK.y - .215, .02], text: item.name, sub: shown ? (nar ? 'found from ' + err.band.fromM.toFixed(1) + ' m to ' + err.band.toM.toFixed(1) + ' m' : 'found from ' + fmtMa(item.from) + ' to ' + fmtMa(item.to) + ' · the model is not to the walk’s scale') : 'plant its flag, then look', side: 'b', tells: true }]
      .concat(nar ? [] : [{ at: [WX(0), WK.y - WK.w / 2, .008], text: 'today', sub: null, side: 'b', key: 4 },
        { at: [WX(WALK.metres), WK.y - WK.w / 2, .008], text: WALK.metres + ' m', sub: 'the oldest hard parts', side: 'b', key: 3 },
        { at: [0, WK.y + .255 + .075, .008], text: 'the lens', sub: 'ten metres, stretched across the bench', side: 't', key: 5 }])
      .concat(!tall ? [] : [{ at: [WK.x1, trY(0) + WK.w / 2, .008], text: 'today', side: 't', key: 4 }]));
    G.handle(g, S, [WPX(tall, p.flag), WPY(tall, p.flag), .030], 'flag');
    K0.header(g, S.ta < 2.2 ? (nar ? 'Walk out and plant the flag for ' + item.name : 'You are holding ' + item.name + '. Walk out and plant its flag.') : nar ? (err.inside ? 'Your flag is inside the band for ' + item.name : 'Out by ' + err.errorMa.toFixed(1) + ' million years') : 'Your flag: ' + p.flag.toFixed(1) + ' m · ' + item.name + ' is found from ' + err.band.fromM.toFixed(1) + ' m to ' + err.band.toM.toFixed(1) + ' m · ' + (err.inside ? 'your flag is inside that band' : 'you were out by ' + err.errorMa.toFixed(1) + ' million years'),
      nar ? WALK.metres + ' m, a metre a million years · the band can move as more is dug'
      : 'the band is where this kind is found in rock, and it can move as more is dug · a metre a million years · the Earth is ' + WALK.earthMa.toLocaleString('en') + ' Ma');
  }

  /* ============================================================
     5 · ANALYZE — a long cabinet, one drawer for every slice of time, oldest at the left
     ============================================================ */
  const CB = { x0: -.58, x1: .58, y: 0, d: .105, barH: .42 };
  const drawersOf = p => M2.drawers({ group: p.group, minFinds: p.minFinds, perDrawer: p.perDrawer });
  /* on a tall stage the cabinet is cut into three shelves, so a drawer is ten pixels wide instead of three */
  const CROWS = 3, CGAP = .48, CBH = t => t ? .17 : CB.barH;
  function drawAnalyze(S, g) {
    const p = S.p, K0 = kit(), G = window.GL3, A = window.A3_8F, nar = S._nar = g.w < K0.NARROW, tall = S._tall = g.h > g.w * .85;
    const D = drawersOf(p), n = D.length, k = clamp(Math.round(p.drawer), 0, n - 1), d = D[k];
    const PER = tall ? Math.ceil(n / CROWS) : n, DW = (CB.x1 - CB.x0) / PER;
    const XD = i => CB.x0 + ((tall ? i % PER : i) + .5) * DW, YD = i => CB.y + (tall ? (CROWS - 1) / 2 * CGAP - Math.floor(i / PER) * CGAP : 0);
    const sc = G.scene(S, 'cab' + nar + (tall ? 'T' : 'W') + p.group + p.minFinds + p.perDrawer, K => {
      const T = K.T; K.lab({ w: 1.40, d: tall ? 1.40 : .80, top: 'slate', room: .28 });
      for (let r = 0; r < (tall ? CROWS : 1); r++) K.box([CB.x1 - CB.x0 + .03, CB.d + .02, .052], 'wood', { at: [0, CB.y + (tall ? (CROWS - 1) / 2 * CGAP - r * CGAP : 0), .026], m: { color: '#3A2E22', roughness: .85 }, bevel: .003 });
      const fr = K.swarm(n, new T.BoxGeometry(DW * .86, CB.d * .96, .030), 'matt', { m: { color: '#FFFFFF', roughness: .8 } });
      for (let i = 0; i < n; i++) { fr.at(i, XD(i), YD(i), .036); fr.tint(i, i % 2 ? '#6A5640' : '#5E4C38'); } fr.done(n);
      const bars = K.swarm(n, new T.BoxGeometry(DW * .70, .012, 1), 'gloss', { m: { color: '#FFFFFF', roughness: .4 } });
      const open = A.drawer(K, { at: [0, CB.y - CB.d * .5 - .075, .004], w: tall ? .44 : .70, d: tall ? .15 : .26, cap: 160, tokenR: tall ? .0082 : .0125 });
      const lamp = K.lamp('#FFE9C8', 1.4, { at: [0, CB.y - .10, .40], range: 1.3 });

      return s => {
        const p2 = s.p, D2 = drawersOf(p2), k2 = clamp(Math.round(p2.drawer), 0, D2.length - 1), see = s.ta > 1.4;
        for (let i = 0; i < D2.length; i++) { const q = D2[i], h = Math.max(.001, q.percent / 100 * CBH(tall)), lit = i === k2, hid = see ? 0 : (i > k2 ? 1 : 0);
          bars.at(i, XD(i), YD(i) + CB.d * .5 + .055, .002 + (hid ? .0005 : h) / 2, [1, 1, Math.max(.002, hid ? .001 : h)]);
          bars.tint(i, hid ? '#232C38' : lit ? '#FFD36A' : q.percent >= 40 ? '#E8603C' : q.percent >= 20 ? '#D89A4A' : '#5E7FA6'); }
        bars.done(D2.length);
        const q2 = D2[k2]; open.position.x = clamp(XD(k2), CB.x0 + (tall ? .24 : .37), CB.x1 - (tall ? .24 : .37)); open.position.y = YD(k2) - CB.d * .5 - .075; open.open(s.pulled);
        /* one token a kind while they fit in the tray; past that, 150 tokens in the drawer's own proportion,
           and the label says which of the two it is, so a student who counts is never misled */
        const tok = [], gcl = GCOL[p2.group === 'trilobite' ? 't' : p2.group === 'ammonite' ? 'a' : p2.group === 'crinoid' ? 'c' : 's'];
        const NT = Math.min(150, q2.present), down = NT === q2.present ? Math.min(q2.ending, NT) : Math.round(NT * q2.percent / 100);
        open.label(q2.name + p2.group + NT + down, q2.name, NT === q2.present ? q2.present + ' kinds, one token each · ' + down + ' face down' : '150 tokens for ' + q2.present + ' kinds · ' + down + ' face down');
        const idx = []; for (let i = 0; i < NT; i++) idx.push(i);
        idx.sort((a, b) => hsh(a, k2, 29) - hsh(b, k2, 29));
        const flag = []; for (let i = 0; i < NT; i++) flag.push(0); for (let i = 0; i < down; i++) flag[idx[i]] = 1;
        for (let i = 0; i < NT; i++) tok.push([gcl, flag[i] && s.pulled > .5 && see ? 1 : 0]);
        open.tokens(tok);
      };
    }, { radius: .9, focus: [0, CB.y + (tall ? .10 : -.09), .10], light: [-.3, -.9, .8], env: .34, frame: tall ? [[CB.x0 - .05, CB.y - (CROWS - 1) / 2 * CGAP - .30, 0], [CB.x1 + .05, CB.y + (CROWS - 1) / 2 * CGAP + CB.d * .5 + .05, .26]] : [[CB.x0 - .03, CB.y - .40, 0], [CB.x1 + .03, CB.y + CB.d * .5 + .02, .47]], view: { theta: -1.53, phi: tall ? .78 : .60 } });
    G.draw(g, S, sc, { bg: '#0B1018' });
    const NB = M2.neighbours(d.name, { group: p.group, minFinds: p.minFinds, perDrawer: p.perDrawer }, 2);
    G.labels(g, S, [{ at: [XD(k), YD(k) - CB.d * .5 - (tall ? .20 : .06), .030], text: d.baseMa.toFixed(1) + '–' + d.topMa.toFixed(1) + ' Ma', sub: S.ta <= 1.4 ? 'pull the drawer and count' : 'face down = no drawer above holds it', side: tall ? 'b' : 'l', tells: true }]
      .concat(nar ? [] : [{ at: [CB.x0, CB.y + CB.d * .5 + .06, .01], text: 'oldest', side: 'l', key: 3 }, { at: [CB.x1, CB.y + CB.d * .5 + .06, .01], text: 'today', side: 'r', key: 3 }])
      .concat(!tall ? [] : [{ at: [CB.x0, CB.y + (CROWS - 1) / 2 * CGAP + CB.d * .5 + .06, .01], text: 'oldest', side: 'l', key: 3 }, { at: [CB.x1, CB.y - (CROWS - 1) / 2 * CGAP + CB.d * .5 + .06, .01], text: 'today', side: 'r', key: 3 }])
      .concat((tall ? [300, 100] : [400, 300, 200, 100]).map(ma => { let best = -1; for (let i2 = 0; i2 < n; i2++) { if (best < 0 || Math.abs((D[i2].baseMa + D[i2].topMa) / 2 - ma) < Math.abs((D[best].baseMa + D[best].topMa) / 2 - ma)) best = i2; }
        return best < 0 ? null : { at: [XD(best), YD(best) - CB.d * .5 - .004, .052], text: ma + ' Ma', sub: null, side: 'b', key: 2 }; }).filter(Boolean)));
    G.handle(g, S, [XD(k), YD(k) - CB.d * .5 - .012, .052], 'drawer');
    K0.header(g, S.ta < 1.4 ? (nar ? 'One drawer a slice of time: pull one' : 'One drawer for every slice of time, oldest at the left: pull the one you want to count') : nar ? d.name + ': ' + d.ending + ' of ' + d.present + ' kinds end here' : d.percent >= 40 ? 'The ' + d.name + ' drawer: ' + d.ending + ' of its ' + d.present + ' kinds are never seen again — ' + d.percent + ' %' : 'The ' + d.name + ' drawer: ' + d.ending + ' of ' + d.present + ' kinds end here, ' + d.percent + ' %' + (NB && NB.timesNeighbours ? ', against ' + NB.neighbourMean.toFixed(1) + ' % next door' : ''),
      nar ? 'gone = no drawer above holds it · ' + d.percent + ' % of this drawer'
      : M2.GROUP_SAYS[p.group] + ' · gone = no drawer above holds it · one copy of the Paleobiology Database, ' + M2.pulledOn + ' · at least ' + p.minFinds + ' ' + (p.minFinds === 1 ? 'find' : 'finds') + ' a kind');
  }

  function drawStage(S, g) { ({ formation: drawFormation, order: drawOrder, transitional: drawTrans, timescale: drawTime, analyze: drawAnalyze })[S.p.setup](S, g); }

  /* ============================================================
     THE HANDS — every gold ring on the stage moves something
     ============================================================ */
  function along(S, a, b, e) { const G = window.GL3, p = G.at(S, a), q = G.at(S, b), dx = q.x - p.x, dy = q.y - p.y; return clamp(((e.x - p.x) * dx + (e.y - p.y) * dy) / (dx * dx + dy * dy || 1), 0, 1); }
  function onPointer(S, x, y, down, type) { if (type === 'pointerdown' && kit()) kit().chipHit(S, x, y); }
  function onDrag(S, e) {
    const p = S.p;
    /* the fish: dragged up and down the water column before it is let go */
    if (p.setup === 'formation' && e.id === 'drop') { const u = along(S, [-.03, 0, .012], [-.03, 0, LK.water], e), v = Math.round(u * 20 * 2) / 2;
      if (v !== p.drop) { p.drop = clamp(v, 0, 20); if (S.ta > 1) setup(S); } }
    /* the hammer: dragged up and down the cliff face to choose a layer */
    if (p.setup === 'order' && e.id === 'layer') { const tT = UNITS.reduce((a2, b) => a2 + Math.pow(b.thicknessM || 30, .45), 0), H = CL.H;
      const u = along(S, [-CL.w * .28, -CL.d / 2, 0], [-CL.w * .28, NU * CL.step - CL.d / 2, H], e);
      let z = u * H, acc = 0, k = 0; for (let i = 0; i < NU; i++) { const h = Math.pow(UNITS[i].thicknessM || 30, .45) / tT * H; if (z >= acc && z < acc + h) { k = i; break; } acc += h; k = i; }
      if (k !== p.layer) { p.layer = k; setup(S); } }
    /* the elbow of the fin being held */
    if (p.setup === 'transitional' && e.id === 'elbow') { const J = M2.JOINTS[finOf(p.fin).key], k = FINS.findIndex(q => q.key === p.fin);
      const a0 = S._tall ? [-.13, FY[k], .012] : [FX[k] - .02, 0, .012], a1 = S._tall ? [.02, FY[k], .012] : [FX[k] + .13, 0, .012];
      const u = along(S, a0, a1, e), v = Math.round(lerp(J.elbow[0], J.elbow[1], u));
      p.elbow = v; }                                     // the joint moves without restarting the push-up
    /* the flag, anywhere along 538.8 m of walk */
    if (p.setup === 'timescale' && e.id === 'flag') { const u = along(S, [WK.x1, WK.y, .006], [WK.x0, WK.y, .006], e), v = Math.round(u * WALK.metres * 10) / 10;
      if (v !== p.flag) { p.flag = clamp(v, 0, 538); S.planted = null; setup(S); } }
    /* the drawer handle, along the cabinet */
    if (p.setup === 'analyze' && e.id === 'drawer') { const D = drawersOf(p), n = D.length, tall = S._tall, PER = tall ? Math.ceil(n / CROWS) : n, DW = (CB.x1 - CB.x0) / PER;
      const r = tall ? clamp(Math.floor(clamp(Math.round(p.drawer), 0, n - 1) / PER), 0, CROWS - 1) : 0, ry = CB.y + (tall ? (CROWS - 1) / 2 * CGAP - r * CGAP : 0);
      const u = along(S, [CB.x0 + DW / 2, ry - CB.d * .5, .05], [CB.x1 - DW / 2, ry - CB.d * .5, .05], e), v = clamp(r * PER + Math.round(u * (PER - 1)), 0, n - 1);
      if (v !== p.drawer) { p.drawer = v; setup(S); } }
  }

  /* ============================================================
     PLAIN WORDS AND THE ARITHMETIC EACH SET-UP RESTS ON
     ============================================================ */
  const PLAIN = {
    formation: 'Almost nothing that dies becomes a fossil. Four things have to go right, in order: it must have hard parts; it must stay on the bottom instead of floating back up; mud must cover it before it falls apart; and the rock it ends in must split along a layer, where a hammer can open it. Change the water by a few degrees and the first fish is gone.',
    order: 'The rock of a cliff was laid down from the bottom up, so the lowest layer is the oldest. Dig each layer and the kinds you find change as you climb — and once a kind stops appearing, no amount of digging in the layers above brings it back. That is what extinct means, read straight off the rock.',
    transitional: 'A fin and a leg are not two different things with a gap between them. The same three bones sit at the shoulder end of all three animals here; what changes is what comes after the elbow. And a fossil can only be found where rock of the right age was laid down in the right place and is now bare at the surface — which is why the search for this one worked.',
    timescale: 'Lay a metre of walkway down for every million years and the whole record of hard-shelled animals is 538.8 m long. Everything you have heard of is crowded into the last few steps: the big dinosaurs end 66 m back, the last mammoths four millimetres back, and all of human history is thinner than the line printed at the end.',
    analyze: 'A die-off is not obvious in the rock; it is counted. Take every kind of sea animal in one slice of time and count how many never appear in any slice above it. Every slice loses some. What makes one famous is not its size but its neighbours: the drawer that ends 66 million years ago loses four times what the drawers on either side of it lose.'
  };
  const EQ = S => EQV[S.p.setup];
  const EQV = {
    formation: 'years of mud = thickness ÷ rate',
    order: 'how long a kind lasts here = age of its lowest layer − age of its highest',
    transitional: 'share of the record = span of the three fins ÷ 538.8 million years',
    timescale: 'metres walked = millions of years',
    analyze: 'share that ends here = kinds never seen above ÷ kinds in the drawer'
  };
  const EQN = {
    formation: '18 m of mud at 0.18 mm a year is 100,000 years — and the gauge counts the pale and dark layers to check it.',
    order: M2.TRILOBITE_SPAN.say,
    transitional: '20 ÷ 538.8 = 3.7 %: the whole step from a fin with rays to a leg with eight digits takes under four per cent of the record.',
    timescale: '1 m = 1 million years, so 0.315 m of walk is the whole of Homo sapiens. A first appearance marked * is argued over: ' + M2.FIRST_APPEARANCES.filter(q => q.caveat).map(q => q.name + ' — ' + q.caveat).join('; ') + '.',
    analyze: '558 ÷ 1,001 = 55.7 % at the end of the Permian; the drawers next door lose about a fifth of that.'
  };
  const NOTES2 = 'Every count comes from one frozen copy of the Paleobiology Database (' + M2.pulledOn + '), with Macrostrat for the rock units and the named papers for the dated ages. A find is one database record — one kind reported from one place — not one bone. The 18 rock units are real and in their real order but are not all at one place: the Grand Canyon\u2019s stack is drawn below the Grand Staircase\u2019s, as geologists do, and thin beds are drawn thicker so they can be reached. The decay and burial figures in the first set-up, the finds-an-hour rate in the cliff, the bone lengths and joint ranges of the three fins and the chance a field season finds something are estimates, and the stage says so wherever they are used.';


  /* ============================================================
     THE PAGE
     ============================================================ */
  const DEF = { setup: 'formation', seed: 3,
    part: 'bone', temp: 8, ox: 0.2, rate: 0.18, scav: 'none', years: 5, drop: 2, deep: 20,
    layer: 7, hours: 10, sieve: 'fine', hunt: 'all',
    target: 'bones', fin: 'tiktaalik', shoulder: 20, elbow: 45, wrist: 30, prop: true, age: 375, rock: 'river/delta', expose: 'exposed', seasons: 5,
    spec: 'trilobite', flag: 200, lens: true, lensAt: 5, marks: 'both',
    group: 'all', minFinds: 3, perDrawer: 1, drawer: 0 };
  const preset = o => Object.assign({}, DEF, o), is = v => S => S.p.setup === v;
  const DRAWER_OF = (ma, p) => { const D = M2.drawers({ group: p.group, minFinds: p.minFinds, perDrawer: p.perDrawer }); for (let i = 0; i < D.length; i++) if (ma <= D[i].baseMa && ma > D[i].topMa) return i; return 0; };

  const PREDICT = {
    formation: { ask: S => 'Bottom water: ' + S.p.ox.toFixed(1) + ' mg/L of oxygen. Water: ' + S.p.temp + ' °C. Mud: ' + S.p.rate.toFixed(2) + ' mm a year. What is in the rock after ' + Math.pow(10, S.p.years).toLocaleString('en') + ' years?',
      about: S => [S.p.part, S.p.temp, S.p.ox, S.p.rate, S.p.scav, S.p.years, S.p.deep].join(),
      options: [{ v: 'whole', label: 'a whole fish' }, { v: 'bones', label: 'a few scattered bones' }, { v: 'none', label: 'nothing at all' }, { v: 'smear', label: 'the fish, but crushed to a smear' }],
      answer: S => { const G = gates(S.p); return !G.hard || !G.down ? 'none' : !G.covered ? 'bones' : !G.split ? 'smear' : 'whole'; },
      done: S => S.ta > RUN[3] + 2, now: 'Watch the four gates: hard parts, down not up, covered in time, and a rock that splits along a layer.',
      why: S => { const G = gates(S.p); return G.all ? 'All four gates passed: there were hard parts, it stayed down, the mud covered it in ' + G.coverYears.toFixed(0) + ' years while it held together for about ' + G.holdsYears.toFixed(0) + ', and mud this slow makes a rock that splits along a layer.' : G.failed === 'hard' ? 'There was nothing hard to keep: gate one.' : G.failed === 'down' ? 'Above about 16 °C the gas of decay lifts the body back to the surface, and nothing floating is buried (Elder & Smith 1988).' : G.failed === 'covered' ? 'The mud took ' + (isFinite(G.coverYears) ? G.coverYears.toFixed(0) + ' years' : 'for ever') + ' to cover it and it only held together for about ' + G.holdsYears.toFixed(0) + '.' : 'It was buried, but mud laid down that fast makes a rock that breaks across the fish, not along a layer.'; }, },
    order: { ask: S => { const i = clamp(Math.round(S.p.layer), 0, NU - 1); return 'You are about to dig the ' + UNITS[i].name + ', ' + ageSay(UNITS[i]) + ' million years old. In this cliff trilobites run from the Bright Angel up to the Kaibab. Will this layer hold any?'; },
      about: S => [S.p.layer].join(),
      options: [{ v: 'some', label: 'yes, some' }, { v: 'above', label: 'none: this layer is above their last' }, { v: 'below', label: 'none: this layer is below their first' }],
      answer: S => { const i = clamp(Math.round(S.p.layer), 0, NU - 1), sp = M2.spanOf('t');
        if (i < sp.unitsFrom) return 'below'; if (i > sp.unitsTo) return 'above';
        return (UNITS[i].byGroup.t || 0) ? 'some' : i <= (sp.unitsFrom + sp.unitsTo) / 2 ? 'below' : 'above'; },
      done: S => S.ta > 10, now: 'The tray fills as the hours of work go by.',
      why: S => { const i = clamp(Math.round(S.p.layer), 0, NU - 1), t = UNITS[i].byGroup.t || 0, sp = M2.spanOf('t');
        return t ? 'The frozen data lists ' + t + ' trilobite finds here. In this cliff trilobites run from the ' + sp.firstUnit + ' up to the ' + sp.lastUnit + ' and no further.' : 'Not one. The last trilobite finds in this cliff are the ' + sp.lastUnit + '\u2019s ' + (UNITS[sp.unitsTo].byGroup.t) + ', and once a kind\u2019s last appearance is passed no amount of digging brings it back \u2014 which is what extinct means.'; }, },
    transitional: { ask: S => S.p.target === 'search' ? 'You want an animal between a fin and a leg. Your map is set to ' + S.p.age + '-million-year rock, laid down in ' + (ROCKS.find(q => q.v === S.p.rock) || ROCKS[0]).n + ', ' + (S.p.expose === 'exposed' ? 'bare at the surface' : S.p.expose === 'ice' ? 'under ice' : 'buried') + '. Will ' + nOf(S.p.seasons, 'season', 'seasons') + ' find anything?'
        : 'You are holding ' + finOf(S.p.fin).name + ', ' + finOf(S.p.fin).ageMa + ' million years old, with the elbow at ' + S.p.elbow + '° and the wrist at ' + S.p.wrist + '°. Try the push-up. What happens?',
      about: S => [S.p.target, S.p.fin, S.p.elbow, S.p.wrist, S.p.age, S.p.rock, S.p.expose, S.p.seasons].join(),
      options: S => S.p.target === 'search' ? [{ v: 'yes', label: 'yes, and most likely in the first few' }, { v: 'nokind', label: 'no: this ground holds nothing of the kind' }, { v: 'hidden', label: 'no: the rock is right but hidden' }] : [{ v: 'props', label: 'it props the body clear of the mud' }, { v: 'sags', label: 'the fin bends, but the body stays down' }, { v: 'nojoint', label: 'nothing moves: there is no joint to bend' }],
      answer: S => { if (S.p.target === 'search') { const E = M2.expedition('dig:' + S.p.seed, { ageMa: S.p.age, rock: S.p.rock, exposure: S.p.expose, seasons: S.p.seasons });
          return E.chancePerSeason > 0 ? 'yes' : S.p.expose !== 'exposed' ? 'hidden' : 'nokind'; }
        const U = M2.pushUp(S.p.fin, { elbow: S.p.elbow, wrist: S.p.wrist });
        return U.holds ? 'props' : M2.JOINTS[finOf(S.p.fin).key].wrist[1] === 0 && S.p.wrist === 0 && S.p.elbow === 0 ? 'nojoint' : 'sags'; },
      done: S => S.ta > 6, now: 'Watch the body, not the bones.',
      why: S => S.p.target === 'search' ? 'A fossil can only be found where rock of the right age was laid down in the right place and is now bare at the surface. ' + M2.SEARCH.seasons + ' — four seasons found nothing, and the fifth gave them Tiktaalik.'
        : M2.pushUp(S.p.fin, { elbow: S.p.elbow, wrist: S.p.wrist }).says + '. Only Tiktaalik\u2019s fin is described as able to take a limb-like stance on the bottom (Shubin, Daeschler & Jenkins 2006); the joint angles here are estimates, and their order is what the papers support.', },
    timescale: { ask: S => 'You are holding ' + (M2.trayItem(S.p.spec) || TRAY[0]).name + '. The walk is 538.8 m long, a metre for every million years, with today at your feet. Where will the band this kind is found in light up?',
      about: S => [S.p.spec].join(),
      options: [{ v: 'last1', label: 'within the last metre' }, { v: 'm1to100', label: 'between 1 and 100 m' }, { v: 'm100to300', label: 'between 100 and 300 m' }, { v: 'past300', label: 'past 300 m' }],   // the band's middle decides, which is what the flag is marked against
      answer: S => { const b = M2.bandFor(S.p.spec), m = (b.fromM + b.toM) / 2; return m < 1 ? 'last1' : m < 100 ? 'm1to100' : m < 300 ? 'm100to300' : 'past300'; },
      done: S => S.ta > 3, now: 'The band lights where this kind is found in rock.',
      why: S => { const t = M2.trayItem(S.p.spec) || TRAY[0], b = M2.bandFor(S.p.spec);
        return t.name.charAt(0).toUpperCase() + t.name.slice(1) + ' is found from ' + b.fromM.toFixed(b.fromM < 10 ? 3 : 1) + ' m to ' + b.toM.toFixed(b.toM < 10 ? 3 : 1) + ' m: a band ' + b.widthM.toFixed(b.widthM < 10 ? 3 : 1) + ' m wide. Everything you have heard of is crowded into the last few steps of a walk more than five hundred metres long.'; }, },
    analyze: { ask: S => { const D = drawersOf(S.p), d = D[clamp(Math.round(S.p.drawer), 0, D.length - 1)];
        return 'You will count last appearances in the ' + d.name + ' drawer, ' + d.baseMa.toFixed(1) + ' to ' + d.topMa.toFixed(1) + ' million years, for ' + M2.GROUP_SAYS[S.p.group].replace(/^[a-z]/, c => c) + ' with ' + S.p.minFinds + ' or more finds. What share of its kinds are never seen above it?'; },
      about: S => [S.p.drawer, S.p.group, S.p.minFinds, S.p.perDrawer].join(),
      options: [{ v: 'p0', label: 'under 10 %' }, { v: 'p1', label: 'between 10 and 30 %' }, { v: 'p2', label: 'between 30 and 60 %' }, { v: 'p3', label: 'more than 60 %' }],
      answer: S => { const D = drawersOf(S.p), d = D[clamp(Math.round(S.p.drawer), 0, D.length - 1)];
        return d.percent < 10 ? 'p0' : d.percent < 30 ? 'p1' : d.percent < 60 ? 'p2' : 'p3'; },
      done: S => S.ta > 4, now: 'The tokens turn as the drawer opens.',
      why: S => { const D = drawersOf(S.p), k = clamp(Math.round(S.p.drawer), 0, D.length - 1), d = D[k], NB = M2.neighbours(d.name, { group: S.p.group, minFinds: S.p.minFinds, perDrawer: S.p.perDrawer }, 2), BG = M2.background({ group: S.p.group, minFinds: S.p.minFinds, perDrawer: S.p.perDrawer });
        const base = d.ending + ' of the ' + d.present + ' kinds in the ' + d.name + ' drawer never appear above it: ' + d.percent + ' %. Next door they lose ' + (NB ? NB.neighbourMean.toFixed(1) : '?') + ' %, and an ordinary drawer loses ' + BG.median + ' %.';
        /* the end-Permian drawer carries the published cross-check the design sheet asks for */
        return base + (/Changhsingian/i.test(d.name) ? ' ' + M2.END_PERMIAN_CHECK.sayFor(d.percent) : ' Try the drawer at the end of the Permian.'); } }
  };

  function readouts0(S) {
    const p = S.p;
    if (p.setup === 'formation') { const G = gates(p); return [
      { label: 'Hard parts', value: G.hard ? 'yes' : 'none', later: true },
      { label: 'Stayed on the bottom', value: G.down ? 'yes' : 'no: gas floated it', later: true },
      { label: 'Covered before it came apart', value: G.covered ? 'yes: ' + G.coverYears.toFixed(0) + ' years to cover, about ' + G.holdsYears.toFixed(0) + ' to come apart' : 'no: ' + (isFinite(G.coverYears) ? G.coverYears.toFixed(0) : 'never') + ' years to cover, about ' + G.holdsYears.toFixed(0) + ' to come apart', later: true },
      { label: 'Splits along a layer', value: G.split ? 'yes' : 'no: too fast and too coarse', later: true },
      { label: 'Mud over it', value: (MG => MG.text + ' ' + MG.unit + ' \u00b7 ' + MG.sub + (MG.capped ? ' \u00b7 the lake has filled' : ''))(M2.mudGauge(p, Math.pow(10, p.years))), later: true },
      { label: 'Squeezed to rock, that is', value: (q => (q.m >= 1 ? q.m.toFixed(1) + ' m' : (q.m * 100).toFixed(1) + ' cm') + ' \u00b7 an estimate from porosity, 70 % to 15 %')((MG => ({ m: MG.metres * M2.compaction().ratio }))(M2.mudGauge(p, Math.pow(10, p.years)))), later: true },
      { label: 'Of 1,000 like it, how many reach a hammer', value: per1000(p) + ' (an estimate)', later: true }]; }
    if (p.setup === 'order') { const i = clamp(Math.round(p.layer), 0, NU - 1), u = UNITS[i], R = digOf(p, p.hours), ks = Object.keys(R.byGroup).sort((a, b) => R.byGroup[b] - R.byGroup[a]);
      const tr = M2.spanOf('t'); return [
      { label: 'Layer', value: u.name + ' · ' + ageSay(u) + ' Ma' },
      { label: 'Finds the database lists here', value: u.finds.toLocaleString('en') + ' from ' + u.kinds.length + ' kinds' },
      { label: 'Your dig', value: R.kinds + ' kinds in ' + p.hours + ' hours', later: true },
      { label: 'What came out', value: ks.length ? ks.slice(0, 5).map(k => R.byGroup[k] + ' ' + GN[k]).join(', ') : 'nothing — and nothing found is not nothing there', later: true },
      { label: 'Trilobites in this cliff', value: tr ? tr.firstUnit + ' up to the ' + tr.lastUnit + ', about ' + Math.round(tr.spanMa) + ' million years' : '—', later: true }]; }
    if (p.setup === 'transitional') { const f = finOf(p.fin), U = M2.pushUp(p.fin, { elbow: p.elbow, wrist: p.wrist }), E = M2.expedition('dig:' + p.seed, { ageMa: p.age, rock: p.rock, exposure: p.expose, seasons: p.seasons });
      if (p.target === 'search') return [
        { label: 'Rock age', value: p.age + ' million years' },
        { label: 'Where it was laid down', value: (ROCKS.find(q => q.v === p.rock) || ROCKS[0]).n },
        { label: 'Chance a season finds something', value: Math.round(E.chancePerSeason * 100) + ' % (an estimate from the one real search)', later: true },
        { label: 'After ' + p.seasons + ' seasons', value: E.found ? 'found, in season ' + E.foundInSeason : 'nothing', later: true },
        { label: 'Why', value: E.why, later: true }];
      return [
        { label: 'Specimen', value: f.name + ' · ' + f.ageMa + ' million years' },
        { label: 'Its bones, shoulder outwards', value: f.bones.join(', ') },
        { label: 'Wrist', value: f.wrist ? 'yes' : 'no' }, { label: 'Digits', value: f.digits ? String(f.digits) : 'none: fin rays' },
        { label: 'Holds a push-up', value: U.holds ? 'yes — ' + U.says : 'no — ' + U.says, later: true }]; }
    if (p.setup === 'timescale') { const it = M2.trayItem(p.spec), e = M2.flag(p.spec, p.flag); return [
      { label: 'In your hand', value: it.name },
      { label: 'Your flag', value: p.flag.toFixed(1) + ' m = ' + p.flag.toFixed(1) + ' million years ago' },
      { label: 'Its real range', value: e.band.toM.toFixed(1) + ' to ' + e.band.fromM.toFixed(1) + ' m along the walk', later: true },
      { label: 'Out by', value: e.inside ? 'nothing: the flag is inside the band' : e.errorMa.toFixed(1) + ' million years, which is ' + e.errorM.toFixed(1) + ' m of this walk', later: true },
      { label: 'How long this kind lasted', value: (it.from - it.to).toFixed(1) + ' million years: a band ' + (it.from - it.to).toFixed(1) + ' m wide', later: true }]; }
    const D = drawersOf(p), k = clamp(Math.round(p.drawer), 0, D.length - 1), d = D[k], NB = M2.neighbours(d.name, { group: p.group, minFinds: p.minFinds, perDrawer: p.perDrawer }, 2), BG = M2.background({ group: p.group, minFinds: p.minFinds, perDrawer: p.perDrawer });
    return [
      { label: 'Drawer', value: d.name + ' · ' + d.baseMa.toFixed(1) + '–' + d.topMa.toFixed(1) + ' Ma' },
      { label: 'Kinds in the drawer', value: String(d.present), later: true },
      { label: 'Never seen above it', value: d.ending + ' — ' + d.percent + ' %', later: true },
      { label: 'The drawers next door', value: NB ? NB.neighbourMean.toFixed(1) + ' % on average' + (NB.timesNeighbours ? ', so this one is ' + NB.timesNeighbours.toFixed(1) + '×' : '') : '—', later: true },
      { label: 'An ordinary drawer', value: BG.median + ' % · ' + BG.drawers + ' drawers in all', later: true }];
  }
  function readouts(S) { return hush(S, readouts0(S)); }

  function plot1(S, g) {
    const p = S.p, K = kit(); if (asking(S)) return waitPlot(g);
    if (p.setup === 'formation') { const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'years to cover the body', box: 1 }, { c: '#FF8A7A', label: 'years it holds together', box: 1 }], 'a gate passes when the cover bar is shorter');
      const G = gates(p), hi = Math.max(G.coverYears === Infinity ? 1 : G.coverYears, G.holdsYears) * 1.35;
      const P = g.Plot({ xmin: .4, xmax: 2.6, ymin: 0, ymax: hi, pad: { t: Kk.t }, xlabel: '', ylabel: 'years', xticks: [], yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.bar(1, Math.min(hi, G.coverYears), .30, 0, '#7CC7FF'); P.bar(2, G.holdsYears, .30, 0, '#FF8A7A');
        P.tag(1, Math.min(hi, G.coverYears), isFinite(G.coverYears) ? G.coverYears.toFixed(0) + ' to cover' : 'never covered', '#EAF1FB', 'center', -8); P.tag(2, G.holdsYears, G.holdsYears.toFixed(0) + ' to come apart', '#EAF1FB', 'center', -8); }); Kk.draw(P); return; }
    if (p.setup === 'order') { const Kk = K.plotKey(g, HUNTABLE.map(k => ({ c: GCOL[k], label: GN[k], box: 1 })), 'where each kind is found in this cliff, from the frozen data');
      const P = g.Plot({ xmin: 0, xmax: NU, ymin: -.5, ymax: HUNTABLE.length - .5, pad: { t: Kk.t }, xlabel: 'rock unit, oldest at the left', ylabel: '', xticks: [0, 4, 8, 12, 16], yticks: [], xfmt: v => UNITS[clamp(Math.round(v), 0, NU - 1)].name }).frame();
      const i = clamp(Math.round(p.layer), 0, NU - 1);
      P.clip(() => { HUNTABLE.forEach((k, r) => { const s = M2.spanOf(k); if (!s) return; const to = Math.min(s.unitsTo, i);
          if (to >= s.unitsFrom) { P.ctx.fillStyle = GCOL[k]; P.ctx.fillRect(P.X(s.unitsFrom + .1), P.Y(r + .26), P.X(to + .9) - P.X(s.unitsFrom + .1), P.Y(r - .26) - P.Y(r + .26)); }
          P.tag(s.unitsFrom + .15, r, GN[k], '#0B111B', 'left', 0); });
        P.vline(i + .5, '#FFD36A', [4, 3]); }); Kk.draw(P); return; }
    if (p.setup === 'transitional') { const Kk = K.plotKey(g, [{ c: '#9FD8E8', label: 'how far the elbow bends', box: 1 }, { c: '#FFC65C', label: 'how far the wrist bends', box: 1 }], 'published ranges are estimates; the order is what the papers support');
      const P = g.Plot({ xmin: .4, xmax: 3.6, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: '', ylabel: 'degrees', xticks: [1, 2, 3], xfmt: v => FINS[clamp(Math.round(v) - 1, 0, 2)].name, yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => FINS.forEach((f, k) => { const J = M2.JOINTS[f.key]; P.bar(k + 1 - .16, J.elbow[1], .14, 0, '#9FD8E8'); P.bar(k + 1 + .16, J.wrist[1], .14, 0, '#FFC65C');
        if (f.key === p.fin) { P.dot(k + 1 - .16, p.elbow, '#F25CB8', 5); P.dot(k + 1 + .16, p.wrist, '#F25CB8', 5); } })); Kk.draw(P); return; }
    if (p.setup === 'timescale') { const Kk = K.plotKey(g, [{ c: '#8FA7C8', label: 'where each kind is found', box: 1 }, { c: '#F25CB8', label: 'your flag', box: 1 }], 'in millions of years; the walk is one metre for each');
      const P = g.Plot({ xmin: 0, xmax: WALK.metres, ymin: -.5, ymax: TRAY.length - .5, pad: { t: Kk.t }, xlabel: 'millions of years ago', ylabel: '', xticks: [0, 100, 200, 300, 400, 500], yticks: [], xfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { TRAY.forEach((t, r) => { P.ctx.fillStyle = t.key === p.spec ? '#C9DCF6' : '#55687F'; P.ctx.fillRect(P.X(t.to), P.Y(r + .26), Math.max(2, P.X(t.from) - P.X(t.to)), P.Y(r - .26) - P.Y(r + .26)); P.tag(Math.min(WALK.metres - 4, t.from + 6), r, t.name, '#C8D6EE', 'left', 0); });
        P.vline(p.flag, '#F25CB8', [4, 3]); }); Kk.draw(P); return; }
    const D = drawersOf(p), k = clamp(Math.round(p.drawer), 0, D.length - 1), BG = M2.background({ group: p.group, minFinds: p.minFinds, perDrawer: p.perDrawer });
    const Kk = K.plotKey(g, [{ c: '#E8603C', label: 'the drawer you pulled', box: 1 }, { c: '#5E7FA6', label: 'every other drawer', box: 1 }], 'the ordinary drawer loses ' + BG.median + ' %');
    const P = g.Plot({ xmin: 0, xmax: 541, ymin: 0, ymax: Math.max(60, BG.biggest[0].percent * 1.2), pad: { t: Kk.t }, xlabel: 'millions of years ago', ylabel: 'kinds that end here, %', xticks: [0, 100, 200, 300, 400, 500], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => { D.forEach((q, i) => { const mid = (q.baseMa + q.topMa) / 2, w = Math.max(.8, (q.baseMa - q.topMa) / 2 * .9); P.bar(mid, q.percent, w, 0, i === k ? '#E8603C' : '#5E7FA6'); });
      P.hline(BG.median, '#9FD8E8', [6, 5]); P.tag(520, BG.median, 'an ordinary drawer', '#9FD8E8', 'right', -8); }); Kk.draw(P);
  }

  function plot2(S, g) {
    const p = S.p, K = kit(); if (asking(S)) return waitPlot(g, 'This one too: predict first, then look.');
    if (p.setup === 'formation') { const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'of 1,000 that die here, how many reach a hammer', box: 1 }, { c: '#F6C64A', label: 'your lake' }], 'an estimate: no published per-carcass figure was found');
      const pts = []; for (let t = 4; t <= 30; t += .5) pts.push([t, M2.per1000(Object.assign({}, p, { temp: t }))]);
      const hi = Math.max(6, ...pts.map(q => q[1])) * 1.25;
      const P = g.Plot({ xmin: 4, xmax: 30, ymin: 0, ymax: hi, pad: { t: Kk.t }, xlabel: 'water temperature, °C', ylabel: 'of 1,000', xticks: [4, 10, 16, 22, 30], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(pts, '#7CC7FF', 2.4); P.vline(M2.LAKE.floatAboveC, 'rgba(246,198,74,.45)', [3, 3]); P.dot(p.temp, M2.per1000(p), 4.5, '#F6C64A', '#0B0F18'); });
      P.tag(M2.LAKE.floatAboveC, hi * .9, 'above 16 °C it floats', '#F6C64A', 'left', 0); Kk.draw(P); return; }
    if (p.setup === 'order') { const i = clamp(Math.round(p.layer), 0, NU - 1), u = UNITS[i], R = digOf(p, p.hours);
      const gs = Object.keys(u.byGroup).sort((a2, b2) => u.byGroup[b2] - u.byGroup[a2]).slice(0, 8);
      const Kk = K.plotKey(g, [{ c: '#55687F', label: 'finds the database lists here', box: 1 }, { c: '#FFD36A', label: 'what your dig brought out', box: 1 }], u.finds.toLocaleString('en') + ' finds in all, from ' + u.kinds.length + ' kinds');
      const hi = Math.max(4, ...gs.map(k => u.byGroup[k])) * 1.25;
      const P = g.Plot({ xmin: .4, xmax: Math.max(2, gs.length) + .6, ymin: 0, ymax: hi, pad: { t: Kk.t }, xlabel: '', ylabel: 'finds', xticks: gs.map((_, j) => j + 1), xfmt: v => GN[gs[clamp(Math.round(v) - 1, 0, gs.length - 1)]] || '', yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => gs.forEach((k, j) => { P.bar(j + 1 - .16, u.byGroup[k], .14, 0, '#55687F'); P.bar(j + 1 + .16, R.byGroup[k] || 0, .14, 0, '#FFD36A'); })); Kk.draw(P); return; }
    if (p.setup === 'transitional') { const E = M2.expedition('dig:' + p.seed, { ageMa: p.age, rock: p.rock, exposure: p.expose, seasons: 8 }), q = E.chancePerSeason;
      const Kk = K.plotKey(g, [{ c: '#7CC7FF', label: 'chance of having found something by this season' }, { c: '#F6C64A', label: 'the real search' }], q > 0 ? Math.round(q * 100) + ' % a season on this ground (an estimate)' : 'nothing on this ground, however many seasons');
      const pts = []; for (let k = 0; k <= 8; k++) pts.push([k, (1 - Math.pow(1 - q, k)) * 100]);
      const P = g.Plot({ xmin: 0, xmax: 8, ymin: 0, ymax: 100, pad: { t: Kk.t }, xlabel: 'field seasons', ylabel: 'chance of a find, %', xticks: [0, 2, 4, 6, 8], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { P.line(pts, '#7CC7FF', 2.4); P.vline(p.seasons, 'rgba(246,198,74,.45)', [3, 3]); P.dot(5, (1 - Math.pow(1 - M2.SEARCH.hitRatePerSeason, 5)) * 100, 4.5, '#F6C64A', '#0B0F18'); });
      P.tag(5, 96, 'Tiktaalik: the fifth season', '#F6C64A', 'right', 0); Kk.draw(P); return; }
    if (p.setup === 'timescale') { const Kk = K.plotKey(g, [{ c: '#8FA7C8', label: 'where each kind is found', box: 1 }], 'the last ten metres of the walk, at ten times the scale');
      const P = g.Plot({ xmin: 0, xmax: 10, ymin: -.5, ymax: TRAY.length - .5, pad: { t: Kk.t }, xlabel: 'metres from today', ylabel: '', xticks: [0, 2, 4, 6, 8, 10], yticks: [], xfmt: v => v.toFixed(0) }).frame();
      P.clip(() => { TRAY.forEach((t, r) => { if (t.to > 10) { P.tag(9.8, r, t.name + ': off this plot', '#55687F', 'right', 0); return; }
          P.ctx.fillStyle = t.key === p.spec ? '#C9DCF6' : '#55687F'; P.ctx.fillRect(P.X(t.to), P.Y(r + .26), Math.max(2, P.X(Math.min(10, t.from)) - P.X(t.to)), P.Y(r - .26) - P.Y(r + .26));
          P.tag(Math.min(9.4, t.from + .2), r, t.name, '#C8D6EE', 'left', 0); });
        if (p.flag <= 10) P.vline(p.flag, '#F25CB8', [4, 3]); }); Kk.draw(P); return; }
    const D = drawersOf(p), k = clamp(Math.round(p.drawer), 0, D.length - 1), o = { group: p.group, minFinds: p.minFinds, perDrawer: p.perDrawer };
    const Kk = K.plotKey(g, [{ c: '#E8603C', label: 'the drawer you pulled', box: 1 }, { c: '#5E7FA6', label: 'the two drawers on each side', box: 1 }], 'a die-off is judged against its neighbours');
    const NB = M2.neighbours(D[k].name, o, 2), near = NB ? NB.neighbours : [], all = near.slice(0, 2).concat([D[k]]).concat(near.slice(2));
    const hi = Math.max(10, ...all.map(q => q.percent)) * 1.3;
    const P = g.Plot({ xmin: .4, xmax: all.length + .6, ymin: 0, ymax: hi, pad: { t: Kk.t }, xlabel: '', ylabel: 'kinds that end here, %', xticks: all.map((_, j) => j + 1), xfmt: v => (all[clamp(Math.round(v) - 1, 0, all.length - 1)] || {}).name || '', yfmt: v => v.toFixed(0) }).frame();
    P.clip(() => all.forEach((q, j) => { P.bar(j + 1, q.percent, .32, 0, q.name === D[k].name ? '#E8603C' : '#5E7FA6'); P.tag(j + 1, q.percent, q.percent + ' %', '#EAF1FB', 'center', -8); }));
    if (NB && NB.timesNeighbours) P.tag(all.length, hi * .92, D[k].percent >= 1 ? NB.timesNeighbours.toFixed(1) + '× its neighbours' : '', '#FFD36A', 'right', 0);
    Kk.draw(P);
  }

  const PROBLEMS = [
    { source: 'NGSS MS-LS4-1 · reading two instruments', params: preset({ setup: 'formation', rate: .18, years: 5 }),
      q: 'Run the lake. The depth gauge shows the mud over the fish and the mud dial reads 0.18 mm a year. If 18 m of mud lie over it, how many years is that?',
      predict: { label: 'Years of mud', unit: 'years', tol: .02 }, measure: () => 18 * 1000 / 0.18,
      working: '18 m is 18,000 mm. 18,000 ÷ 0.18 mm a year = <b>100,000 years</b>, and the gauge counts the pale and dark layers to check it.' },
    { source: 'NGSS MS-LS4-1 · first and last appearance', params: preset({ setup: 'order', layer: 6, hours: 30 }),
      q: 'Trilobites are found from the base of the Bright Angel, 507 million years old, to the top of the Kaibab, 269 million years old. For about how many million years are trilobites in this cliff?',
      predict: { label: 'Trilobites in this cliff', unit: 'million years', tol: .02 }, measure: () => { const sp = M2.spanOf('t'); return sp.spanMa; },
      working: '507 − 269 = <b>238</b> million years — and the Kaibab is their last appearance <i>here</i>, not necessarily on Earth.' },
    { source: 'CAST pattern · subtracting dates', params: preset({ setup: 'transitional', fin: 'tiktaalik' }),
      q: 'Read the three ages on the bench: 385, 375 and 365 million years. How many million years from the first fin to the eight digits?',
      predict: { label: 'From fin to digits', unit: 'million years', tol: .01 }, measure: () => FINS[0].ageMa - FINS[2].ageMa,
      working: '385 − 365 = <b>20</b> million years, which is about 3.7 % of the 538.8-million-year record of hard-shelled animals.' },
    { source: 'NGSS MS-LS4-1 · a share of the whole', params: preset({ setup: 'timescale', spec: 'tiktaalik', flag: 375 }),
      q: 'Those 20 million years are what share of the whole 538.8 m walk? Give it as a percentage.',
      predict: { label: 'Share of the walk', unit: '%', tol: .03 }, measure: () => (FINS[0].ageMa - FINS[2].ageMa) / WALK.metres * 100,
      working: '20 ÷ 538.8 = 0.0371, so about <b>3.7 %</b> — twenty paces out of five hundred and thirty-nine.' },
    { source: 'CAST pattern · reading an error', params: preset({ setup: 'timescale', spec: 'trex', flag: 150 }),
      q: 'Your flag is planted at 150 m and the band for a Tyrannosaurus tooth lights from 72.2 m to 66 m. By how many millions of years were you out?',
      predict: { label: 'Out by', unit: 'million years', tol: .02 }, measure: S => M2.flag('trex', 150).errorMa,
      working: '150 − 72.2 = <b>77.8</b> million years, and on this walk that is 77.8 m — most of the way back to the dinosaurs you were aiming at.' },
    { source: 'NGSS MS-LS4-1 · counting a die-off', params: preset({ setup: 'analyze', group: 'all', minFinds: 3, drawer: DRAWER_OF(252.5, { group: 'all', minFinds: 3, perDrawer: 1 }) }),
      q: 'Pull the drawer that ends 251.9 million years ago. The counters read how many kinds are in it and how many never appear above it. What percentage of its kinds end there?',
      predict: { label: 'Kinds that end here', unit: '%', tol: .02 }, measure: () => M2.drawerAt(252.5, { group: 'all', minFinds: 3, perDrawer: 1 }).percent,
      working: 'Divide the second counter by the first: 558 ÷ 1,001 = <b>55.7 %</b>. One more find of a "missing" kind in a higher drawer would move it by about a tenth of a percentage point — which is why collectors keep going back.' }
  ];

  const STEPS = [
    { title: 'Two fish, one day', when: is('formation'), ask: 'Two fish die on the same day. One lies on a reef in warm shallow water, one on the cold airless bottom of this lake. Which one do we find?', reveal: 'The one that stayed down and was covered. Above about 16 °C the gas of decay lifts a carcass to the surface, where the waves and the birds take it apart. Being common matters far less than where you die.', params: preset({ setup: 'formation', temp: 22 }) },
    { title: 'One hour, then forty', when: is('order'), ask: 'Dig the Kaiparowits for 1 hour, then for 40. What changed about the list — and about the layer?', reveal: 'The layer did not change. More work found more kinds, including small ones. A short dig makes a kind look absent, and "nothing found" is not the same as "nothing there".', params: preset({ setup: 'order', layer: 16, hours: 1 }) },
    { title: 'What the sieve throws away', when: is('order'), ask: 'Set the sieve to big bones only and dig the Morrison for forty hours. Where did its 34 mammal finds go?', reveal: 'A coarse sieve loses the small animals. The record you get depends on how you collect it, not only on what is in the rock.', params: preset({ setup: 'order', layer: 12, hours: 40, sieve: 'big' }) },
    { title: 'Order them by their bones', when: is('transitional'), ask: 'Cover the ages. Put the three in order by their bones alone — fin rays, then a wrist, then digits. Now show the ages.', reveal: 'The order you chose from the bones is the order of the rock ages: 385, 375, 365. Nobody arranged that; it is a prediction the rocks could fail, and do not. Footprints in Poland at about 395 million years are older than all three, so the story is not a neat ladder, and the lab says so.', params: preset({ setup: 'transitional', prop: false }) },
    { title: 'Who was here longer?', when: is('timescale'), ask: 'Plant the trilobite\u2019s flag, then the human jaw\u2019s. Which kind was on Earth for longer, and by how much?', reveal: 'The trilobite\u2019s band is about 269 m wide and the human\u2019s is 31 cm: more than eight hundred times as long. Older does not mean shorter-lived.', params: preset({ setup: 'timescale', spec: 'trilobite', flag: 300 }) },
    { title: 'Famous, or just large?', when: is('analyze'), ask: 'The drawer that ends 66 million years ago loses about 27 %. Some Cambrian drawers lose more than 40 %. Why is the first one famous?', reveal: 'Look at the neighbours. Around 66 million years ago the drawers next door lose about 6 to 10 %, so that drawer stands out more than four times over. In the Cambrian the neighbours lose as much again, so a big loss there is ordinary. A die-off is judged against its neighbours, not by its size alone.', params: preset({ setup: 'analyze', drawer: DRAWER_OF(67, { group: 'all', minFinds: 3, perDrawer: 1 }) }) }
  ];

  const QUIZ = [
    { q: 'A jellyfish and a clam die in the same airless mud. Which is more likely to be in the rock?', options: ['the clam', 'the jellyfish', 'both equally', 'neither'], answer: 0, why: 'Hard parts are the first gate, and a jellyfish has none. It can still leave a print, but only very rarely.' },
    { q: 'Warm water makes a dead fish less likely to become a fossil mainly because', options: ['gas from decay floats it back to the surface', 'warm water dissolves bone', 'warm lakes have no mud', 'fish do not die in warm water'], answer: 0, why: 'Above about 16 °C bacterial decay gas makes most carcasses buoyant (Elder & Smith 1988), and nothing floating gets buried.' },
    { q: 'You dig a layer for one hour and find no trilobites. What follows?', options: ['nothing yet: a short dig can make a kind look absent', 'trilobites were extinct by then', 'the layer is younger than trilobites', 'trilobites never lived there'], answer: 0, why: 'Nothing found is not the same as nothing there. Forty hours in the same layer finds far more kinds, including small ones.' },
    { q: 'Footprints with digits in Poland are about 395 million years old; the three fins are 385, 375 and 365. This shows that', options: ['the walking foot is older than the best fin we have', 'the fins must be fakes', 'the footprints must be wrong', 'nothing at all'], answer: 0, why: 'The series is real, but it is not a ladder of ancestors. The Polish tracks are also still argued over, and the lab says so.' },
    { q: 'On a walk of 538.8 m, one metre for each million years, humans occupy', options: ['the last 0.3 m', 'the last 30 m', 'the last 100 m', 'half the walk'], answer: 0, why: 'The oldest Homo sapiens fossils are about 315,000 years old: 0.315 m — thinner than the line printed at the end of the walk.' },
    { q: 'Why is a 27 % loss famous while a 44 % loss in the Cambrian is not?', options: ['because the drawers next door lost far less', 'because 27 is larger than 44', 'because it is more recent', 'because more people study it'], answer: 0, why: 'Every drawer loses some kinds. A die-off is judged against its neighbours; what is rare is losing so many at once when the drawers on either side do not.' }
  ];

  const PRESETS = [
    { name: 'Cold water, no oxygen', params: preset({}) },
    { name: 'Warm water: the fish floats', params: preset({ temp: 22 }) },
    { name: 'A jellyfish in the same lake', params: preset({ part: 'jelly' }) },
    { name: 'A shell instead of a fish', params: preset({ part: 'shell' }) },
    { name: 'Mud ten times faster', params: preset({ rate: 1.8 }) },
    { name: 'Scavengers everywhere', params: preset({ temp: 14, ox: 6, scav: 'many' }) },
    { name: 'The two oldest layers', params: preset({ setup: 'order', layer: 1, hours: 20 }) },
    { name: 'Just above the last trilobite', params: preset({ setup: 'order', layer: 7, hours: 20 }) },
    { name: 'Fifty hours in one layer', params: preset({ setup: 'order', layer: 16, hours: 50 }) },
    { name: 'One hour in the same layer', params: preset({ setup: 'order', layer: 16, hours: 1 }) },
    { name: 'Hunt for mammals', params: preset({ setup: 'order', layer: 12, hours: 40, hunt: 'm' }) },
    { name: 'Big bones only in the Morrison', params: preset({ setup: 'order', layer: 12, hours: 40, sieve: 'big' }) },
    { name: 'The three fins at once', params: preset({ setup: 'transitional', prop: false }) },
    { name: 'Tiktaalik holds the push-up', params: preset({ setup: 'transitional', fin: 'tiktaalik', prop: true, elbow: 55, wrist: 40 }) },
    { name: 'Eusthenopteron tries', params: preset({ setup: 'transitional', fin: 'eusthenopteron', prop: true, elbow: 25, wrist: 0 }) },
    { name: 'Acanthostega: eight digits', params: preset({ setup: 'transitional', fin: 'acanthostega', prop: true, elbow: 80, wrist: 60 }) },
    { name: 'Search 375-million-year river rock', params: preset({ setup: 'transitional', target: 'search', age: 375, rock: 'river/delta', seasons: 5 }) },
    { name: 'Search the deep sea floor', params: preset({ setup: 'transitional', target: 'search', age: 375, rock: 'deep', seasons: 8 }) },
    { name: 'Search under the ice', params: preset({ setup: 'transitional', target: 'search', age: 375, rock: 'river/delta', expose: 'ice', seasons: 8 }) },
    { name: 'A trilobite on the walk', params: preset({ setup: 'timescale', spec: 'trilobite', flag: 300 }) },
    { name: 'The human jaw', params: preset({ setup: 'timescale', spec: 'human', flag: 40 }) },
    { name: 'A mammoth tooth', params: preset({ setup: 'timescale', spec: 'mammoth', flag: 60 }) },
    { name: 'The last ten metres', params: preset({ setup: 'timescale', spec: 'human', flag: 2, lens: true, lensAt: 5 }) },
    { name: 'Only first appearances', params: preset({ setup: 'timescale', spec: 'crinoid', flag: 500, marks: 'first' }) },
    { name: 'One stage a drawer, all animals', params: preset({ setup: 'analyze', drawer: 0 }) },
    { name: 'Count every kind, even a single find', params: preset({ setup: 'analyze', minFinds: 1, drawer: 0 }) },
    { name: 'Trilobites only', params: preset({ setup: 'analyze', group: 'trilobite', drawer: 0 }) },
    { name: 'Four stages to a drawer', params: preset({ setup: 'analyze', perDrawer: 4, drawer: 0 }) }
  ];

  L.register({
    id: 'g8f-fossils', grade: 8, unit: '8F', topics: ['F2'], subject: 'biology', name: 'The Fossil Record',
    chapter: 'Evolution and Sustaining Biodiversity', exams: ['NGSS MS-LS4-1'], weight: 'Unit anchor',
    is3D: true, bloom: false, autoplay: true,
    lede: 'Bury a fish, split the rock, dig a cliff, hold three fins, walk deep time.',
    params: preset({}), presets: PRESETS,
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Experiment', restructure: true, rebuild: true, options: [
        { value: 'formation', label: 'How a fossil forms', teaches: ['F2.1'] },
        { value: 'order', label: 'Dig a cliff, layer by layer', teaches: ['F2.2'] },
        { value: 'transitional', label: 'Three fins and a wrist', teaches: ['F2.3'] },
        { value: 'timescale', label: 'A walk through deep time', teaches: ['F2.4'] },
        { value: 'analyze', label: 'The museum\'s drawers', teaches: ['F2.5'] }] }] },
      { group: 'The animal', when: is('formation'), items: [
        { key: 'part', type: 'select', label: 'What died', restructure: true, options: Object.keys(PARTS).map(k => ({ value: k, label: PARTS[k].name })) }] },
      { group: 'The lake', when: is('formation'), items: [
        { key: 'temp', label: 'Water', min: 4, max: 30, step: 1, unit: '°C', restructure: true },
        { key: 'ox', label: 'Oxygen at the bottom', min: 0, max: 8, step: .2, unit: 'mg/L', restructure: true, fmt: v => v.toFixed(1) },
        { key: 'rate', label: 'Mud', min: .01, max: 5, step: .01, unit: 'mm a year', restructure: true, fmt: v => v.toFixed(2) },
        { key: 'scav', type: 'select', label: 'Scavengers', restructure: true, when: S => S.p.ox >= .5, options: [{ value: 'none', label: 'none' }, { value: 'few', label: 'a few' }, { value: 'many', label: 'many' }] },
        { key: 'years', label: 'Run for', min: 3, max: 6, step: .5, unit: '', restructure: true, fmt: v => Math.pow(10, v).toLocaleString('en') + ' years' }] },
      { group: 'The dig', when: is('order'), items: [
        { key: 'layer', label: 'Layer', min: 0, max: NU - 1, step: 1, unit: '', restructure: true, fmt: v => UNITS[clamp(Math.round(v), 0, NU - 1)].name },
        { key: 'hours', label: 'Hours of digging', min: 1, max: 50, step: 1, unit: 'h', restructure: true },
        { key: 'sieve', type: 'select', label: 'Sieve', restructure: true, options: [{ value: 'big', label: 'big bones only' }, { value: 'fine', label: 'everything down to teeth' }] },
        { key: 'hunt', type: 'select', label: 'Hunt for', restructure: true, options: [{ value: 'all', label: 'anything' }].concat(HUNTABLE.map(k => ({ value: k, label: GN[k] }))) }] },
      { group: 'The bench', when: S => S.p.setup === 'transitional' && S.p.target === 'bones', items: [
        { key: 'fin', type: 'select', label: 'In your hand', restructure: true, options: FINS.map(f => ({ value: f.key, label: f.name + ' · ' + f.ageMa + ' Ma' })) },
        { key: 'shoulder', label: 'Shoulder', min: -30, max: 60, step: 1, unit: '°', restructure: true },
        { key: 'elbow', label: 'Elbow', min: 0, max: 90, step: 1, unit: '°', restructure: true },
        { key: 'wrist', label: 'Wrist', min: 0, max: 70, step: 1, unit: '°', restructure: true },
        { key: 'prop', type: 'toggle', label: 'Try a push-up', restructure: true }] },
      { group: 'The search', when: S => S.p.setup === 'transitional' && S.p.target === 'search', items: [
        { key: 'age', label: 'Rock age', min: 100, max: 500, step: 5, unit: 'Ma', restructure: true },
        { key: 'rock', type: 'select', label: 'Laid down in', restructure: true, options: ROCKS.map(r => ({ value: r.v, label: r.n })) },
        { key: 'expose', type: 'select', label: 'The ground', restructure: true, options: [{ value: 'exposed', label: 'bare at the surface' }, { value: 'buried', label: 'buried' }, { value: 'ice', label: 'under ice' }] },
        { key: 'seasons', label: 'Field seasons', min: 1, max: 8, step: 1, unit: '', restructure: true }] },
      { group: 'Which half', when: is('transitional'), items: [
        { key: 'target', type: 'select', label: 'Look at', restructure: true, rebuild: true, options: [{ value: 'bones', label: 'the three fins' }, { value: 'search', label: 'the search for them' }] }] },
      { group: 'The walk', when: is('timescale'), items: [
        { key: 'spec', type: 'select', label: 'In your hand', restructure: true, options: TRAY.map(t => ({ value: t.key, label: t.name })) },
        { key: 'flag', label: 'Your flag', min: 0, max: 538, step: .1, unit: 'm', restructure: true, fmt: v => v.toFixed(1) },
        { key: 'marks', type: 'select', label: 'Show', restructure: true, options: [{ value: 'both', label: 'periods and first appearances' }, { value: 'periods', label: 'periods only' }] },
        { key: 'lens', type: 'toggle', label: 'The lens', restructure: true, rebuild: true },
        { key: 'lensAt', label: 'The lens sits at', min: 5, max: 533, step: 1, unit: 'm', restructure: true }] },
      { group: 'The drawers', when: is('analyze'), items: [
        { key: 'drawer', label: 'Drawer', min: 0, max: 101, step: 1, unit: '', restructure: true, fmt: v => { const D = M2.drawers({ group: 'all', minFinds: 3, perDrawer: 1 }); const q = D[clamp(Math.round(v), 0, D.length - 1)]; return q ? q.name : '—'; } },
        { key: 'group', type: 'select', label: 'Group', restructure: true, rebuild: true, options: [{ value: 'all', label: 'all marine animals' }, { value: 'shell', label: 'shelled animals' }, { value: 'trilobite', label: 'trilobites' }, { value: 'ammonite', label: 'ammonites and their kin' }, { value: 'crinoid', label: 'sea lilies' }] },
        { key: 'minFinds', type: 'select', label: 'Fewest finds a kind must have', restructure: true, rebuild: true, options: [{ value: 1, label: '1' }, { value: 3, label: '3' }, { value: 10, label: '10' }] },
        { key: 'perDrawer', type: 'select', label: 'Stages to a drawer', restructure: true, rebuild: true, options: [{ value: 1, label: 'one' }, { value: 2, label: 'two' }, { value: 4, label: 'four' }] }] }
    ],
    setup, step, drawStage, onDrag, onPointer, predict: PREDICT, readouts,
    plain: S => PLAIN[S.p.setup], equation: EQ, eqNote: S => EQN[S.p.setup],
    stageHint: S => ({ formation: 'Gold ring: the depth the animal is let go at', order: 'Gold ring: the hammer · slide it up and down the cliff', transitional: S.p.target === 'search' ? 'Gold ring: the dig · set the age and the rock first' : 'Gold ring: the elbow of the fin you are holding', timescale: 'Gold ring: your flag · slide it along the walk', analyze: 'Gold ring: the drawer handle · slide it along the cabinet' })[S.p.setup] + ' · drag to turn',
    plots: [{ title: S => ({ formation: 'The two clocks of gate three', order: 'Where each kind is found in this cliff', transitional: 'How far each joint bends', timescale: 'Where each kind in the tray is found', analyze: 'Every drawer, and the one you pulled' })[S.p.setup], draw: plot1 },
      { title: S => ({ formation: 'Of 1,000 like it, how many reach a hammer', order: 'What this layer holds, group by group', transitional: 'Five seasons on the ground you chose', timescale: 'The last ten metres, at ten times the scale', analyze: 'Every drawer against its neighbours' })[S.p.setup], draw: plot2 }],
    problems: PROBLEMS, walkthrough: STEPS, quiz: QUIZ,
    notes: NOTES2, notesOld: 'Every count in this lab comes from one copy of the Paleobiology Database, frozen on ' + M2.pulledOn + ', with Macrostrat for the rock units and the named papers for the dated ages. A find is one database record — one kind reported from one place — not one bone. The 18 rock units are real and in their real order, but they are not all at one place: the Grand Canyon\'s stack is drawn below the Grand Staircase\'s, as geologists do, and thin beds are drawn thicker so they can be reached. The decay and burial figures in the first set-up, the finds-an-hour rate in the cliff, the joint ranges of the three fins and the chance a field season finds something are estimates, and the stage says so wherever they are used.'
  });
})();
