/* Lab 8F-3 "Anatomy, Embryos and the Tree of Life" — model only, no drawing, no DOM.
 * Deterministic: no Date, no Math.random, no Float32Array.
 * Every published number is listed with its source in sources-3.md.
 * window.InsightLab.models.g8fAnatomy
 *
 * Parts in this file:
 *   1 homologous — the loose bones, the human arm, and the stretch
 *   2 analogous  — three wings cut open, the balance, and the hunt for leftovers
 *   3 ancestry   — the water tunnel, and the haemoglobin bead strings
 *   4 embryos    — four staging tables on four clocks
 *   5 tree       — eleven features, 945 trees, and the cheapest one
 */
(function (root) {
  'use strict';

  var PULLED_ON = '2026-12-23';   // UniProt pull and every web source read for this file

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
  function clamp(x, lo, hi) { return x < lo ? lo : (x > hi ? hi : x); }

  // =============================================================== part 1
  /* THE LIMBS.
   *
   * The plan every tetrapod front limb is built on, and the only thing the
   * student has to read off the bench: ONE upper bone, TWO lower bones, a
   * WRIST, a PALM, FINGERS. A shark's pectoral fin is not built that way and
   * has no bone in it at all; that is the honest "none" of this set-up.
   *
   * WHAT IS PUBLISHED AND USED HERE
   *  - Human arm: right side, adult males, n = 114 — humerus 309.62 mm (SD 13.61),
   *    ulna 264.03 (12.05), radius 246.35 (12.05). Duangto & Mahakkanukrauh 2020,
   *    Anatomy & Cell Biology 53(1):36, Table 3 (maximum lengths, Buikstra &
   *    Ubelaker protocol). Females in the same table: 282.75 / 237.04 / 219.44.
   *  - Pigeon wing: males, n = 105 — humerus 45.4 mm (SD 1.78), ulna 54.9 (2.29),
   *    carpometacarpus 33.6 (1.84). Johnston 1990, Wilson Bulletin 102(2):213-225,
   *    Table 2 (dial calipers to 0.01 mm; 16 variables; localities pooled).
   *  - The plesiomorphic mammalian hand: phalangeal formula 2/3/3/3/3 — digit I
   *    two phalanges, digits II-V three each. Cooper & Dawson 2009, Zoological
   *    Journal of the Linnean Society 155:722-735, p. 725.
   *  - Cetaceans are "the only mammals that display greater than the
   *    plesiomorphic number of phalanges per digit (hyperphalangy)", and the
   *    extra phalanges "are added linearly at the tips of the digits"
   *    (same page, citing Howell 1930, Cooper et al. 2007, Richardson &
   *    Oelschlager 2002). In toothed whales the greatest hyperphalangy is in
   *    digits II and III (Cooper, Berta, Dawson & Reidenberg 2007, Anat. Rec.
   *    290:654, abstract — the paper itself could not be opened here, see below).
   *  - The human free upper limb has 30 bones: humerus 1, radius 1, ulna 1,
   *    carpals 8, metacarpals 5, phalanges 14. Standard human osteology; it is
   *    also just 3 + 8 + 5 + (2+3+3+3+3).
   *
   * COULD NOT BE READ HERE (and so nothing is quoted from them)
   *  - Cooper et al. 2007, Anat. Rec. 290:654 — the teacher's first ask. The
   *    SDSU copy 404s and no other full text was reachable. No per-digit
   *    phalanx count for Tursiops is taken from it. SUBSTITUTE: Cooper & Dawson
   *    2009 (above), which is open and gives the plesiomorphic formula and the
   *    rule that cetaceans exceed it.
   *  - Sears, Behringer, Rasweiler & Niswander 2006, PNAS 103:6581 — the
   *    teacher's second ask. It IS open (PMC1458926) and was read: it contains
   *    NO table of bat bone lengths. Its only metric limb numbers are growth-
   *    plate changes in cultured embryos. So it cannot supply a bat bone table
   *    and is not cited for one.
   *
   * ESTIMATE in this part: every bone length except the human humerus/radius/
   * ulna and the three pigeon wing bones. The lengths below are built from one
   * stated whole-limb length per animal and a proportion table that is the
   * lab's own. What IS published is the ORDER of the bones, the counts marked
   * `countSrc`, and which parts carry the wing or paddle.                   */

  // The map on the bench: the human arm, in the order a cut runs.
  var ARM_PARTS = ['upper', 'lower', 'wrist', 'palm', 'fingers'];
  var PART_NAMES = {
    upper: 'the upper bone', lower: 'the two lower bones', wrist: 'the wrist',
    palm: 'the palm', fingers: 'the fingers'
  };
  var REAL_NAMES = {
    upper: 'humerus', lower: 'radius and ulna', wrist: 'carpals',
    palm: 'metacarpals', fingers: 'phalanges'
  };

  /* bones: [part, plain name, real name, count, length mm, lengthIsPublished]
   * `length` is the length of ONE bone of that kind, the longest where they
   * differ (the middle finger's bones in a hand, digit III in a wing).      */
  var LIMB_ROWS = [
    {
      key: 'human', name: 'a human arm', species: 'Homo sapiens',
      limbM: 0.734, limbM_estimate: true,
      limbM_why: 'humerus 309.6 + radius 246.4 (published) + a hand of about 178 mm (ESTIMATE)',
      bones: [
        ['upper', 'the upper bone', 'humerus', 1, 309.62, true],
        ['lower', 'the two lower bones', 'radius / ulna', 2, 246.35, true],
        ['wrist', 'wrist bones', 'carpals', 8, 12, false],
        ['palm', 'palm bones', 'metacarpals', 5, 65, false],
        ['fingers', 'finger bones', 'phalanges', 14, 45, false]
      ],
      formula: [2, 3, 3, 3, 3], digits: 5, fingerRaysLongest: 1.0,
      countSrc: '30 bones in the free upper limb: 1 + 2 + 8 + 5 + 14 (standard human osteology); ' +
        'phalangeal formula 2/3/3/3/3 (Cooper & Dawson 2009, p. 725)',
      lenSrc: 'humerus 309.62 mm, ulna 264.03, radius 246.35 — right side, males n=114, ' +
        'Duangto & Mahakkanukrauh 2020, Anat Cell Biol 53(1):36, Table 3',
      flesh: 'skin', wingFrom: null,
      says: 'one upper bone, two lower, a wrist, a palm and five fingers'
    },
    {
      key: 'bat', name: "a bat's wing", species: 'Pteropus, a flying fox',
      limbM: 0.60, limbM_estimate: true,
      limbM_why: 'ESTIMATE: about three times a published flying-fox forearm of roughly 0.20 m. ' +
        'The sheet\'s "bat about 0.2 m" is the FOREARM, the measurement bat biologists publish, ' +
        'not the whole limb; a limb of 0.2 m belongs to a noctule- or serotine-sized bat ' +
        '(forearm about 0.05 m). Both are offered: set limbM.',
      bones: [
        ['upper', 'the upper bone', 'humerus', 1, 120, false],
        ['lower', 'the two lower bones', 'radius (the ulna is reduced)', 2, 200, false],
        ['wrist', 'wrist bones', 'carpals', 7, 7, false],
        ['palm', 'palm bones', 'metacarpals', 5, 180, false],
        ['fingers', 'finger bones', 'phalanges', 12, 170, false]
      ],
      formula: [2, 2, 3, 2, 3], digits: 5, fingerRaysLongest: 3.6,
      countSrc: 'ESTIMATE. Published and used: the wing membrane is carried on digits III, IV and V; ' +
        'digit I (the thumb) is short, clawed and free of the membrane; the ulna is reduced and ' +
        'partly fused to the radius. The per-digit phalanx counts are the lab\'s own and vary ' +
        'between bat families (digit II carries one phalanx in some, two in flying foxes).',
      lenSrc: 'ESTIMATE throughout. Sears et al. 2006 (PNAS 103:6581), the table the teacher asked ' +
        'for, was read and contains no bone lengths.',
      flesh: 'wing membrane', wingFrom: 'fingers',
      says: 'the same five parts, but the fingers are the longest things on the bench'
    },
    {
      key: 'cat', name: "a cat's front leg", species: 'Felis catus',
      limbM: 0.21, limbM_estimate: true,
      limbM_why: 'ESTIMATE for a 4 kg domestic cat',
      bones: [
        ['upper', 'the upper bone', 'humerus', 1, 92, false],
        ['lower', 'the two lower bones', 'radius / ulna', 2, 86, false],
        ['wrist', 'wrist bones', 'carpals', 7, 7, false],
        ['palm', 'palm bones', 'metacarpals', 5, 32, false],
        ['fingers', 'finger bones', 'phalanges', 14, 10, false]
      ],
      formula: [2, 3, 3, 3, 3], digits: 5, fingerRaysLongest: 0.30,
      countSrc: 'the carnivore carpus has 7 bones; phalangeal formula 2/3/3/3/3, the plesiomorphic ' +
        'mammalian formula (Cooper & Dawson 2009, p. 725)',
      lenSrc: 'ESTIMATE. No reachable open table of Felis catus humerus/radius/ulna lengths in mm ' +
        'was found; the papers that have one are behind paywalls (see sources-3.md).',
      flesh: 'skin and fur', wingFrom: null,
      says: 'the same five parts, all of them shorter than yours'
    },
    {
      key: 'dolphin', name: "a bottlenose dolphin's flipper", species: 'Tursiops truncatus',
      limbM: 0.40, limbM_estimate: true,
      limbM_why: 'ESTIMATE for the flipper of an adult of about 2.5-3 m; Dines et al. 2014 ' +
        'illustrate an adult male of approximately 3 m',
      bones: [
        ['upper', 'the upper bone', 'humerus', 1, 70, false],
        ['lower', 'the two lower bones', 'radius / ulna', 2, 95, false],
        ['wrist', 'wrist bones', 'carpals', 6, 22, false],
        ['palm', 'palm bones', 'metacarpals', 5, 45, false],
        ['fingers', 'finger bones', 'phalanges', 20, 22, false]
      ],
      formula: [2, 8, 7, 2, 1], digits: 5, fingerRaysLongest: 0.42,
      countSrc: 'ESTIMATE for the per-digit counts. Published and used: cetaceans are the only ' +
        'mammals with MORE phalanges per digit than the plesiomorphic 2/3/3/3/3, and the extra ones ' +
        'are added at the TIPS (Cooper & Dawson 2009, p. 725); in toothed whales the greatest ' +
        'hyperphalangy is in digits II and III (Cooper et al. 2007, abstract). Tursiops carries a ' +
        'sixth, accessory carpal. The ORDERING (II and III longest, IV and V short) is published; ' +
        'the numbers 8 and 7 are the lab\'s.',
      lenSrc: 'ESTIMATE. Cooper et al. 2007, the paper with the counts, could not be opened here.',
      flesh: 'flipper flesh', wingFrom: 'fingers',
      says: 'the same five parts, with far more finger bones than a hand has'
    },
    {
      key: 'pigeon', name: "a pigeon's wing", species: 'Columba livia',
      limbM: 0.21, limbM_estimate: true,
      limbM_why: 'humerus 45.4 + ulna 54.9 + carpometacarpus 33.6 (all published) + a hand end of ' +
        'about 75 mm (ESTIMATE): 0.21 m from shoulder to wing tip',
      bones: [
        ['upper', 'the upper bone', 'humerus', 1, 45.4, true],
        ['lower', 'the two lower bones', 'ulna / radius', 2, 54.9, true],
        ['wrist', 'wrist bones', 'carpals (two free)', 2, 6, false],
        ['palm', 'palm bones', 'carpometacarpus (fused)', 1, 33.6, true],
        ['fingers', 'finger bones', 'phalanges', 4, 30, false]
      ],
      formula: [1, 2, 1], digits: 3, fingerRaysLongest: 0.12,
      countSrc: 'the bird wing keeps THREE digits; two free carpals and a fused carpometacarpus; ' +
        'manual phalangeal formula 1-2-1 (alular 1, major 2, minor 1). Standard avian osteology.',
      lenSrc: 'humerus 45.4 mm, ulna 54.9, carpometacarpus 33.6 — males n=105, Johnston 1990, ' +
        'Wilson Bull 102(2):213-225, Table 2. No radius or phalanx length is given there.',
      flesh: 'skin and feathers', wingFrom: 'lower',
      says: 'the same plan, but only three fingers, and the feathers do the rest'
    },
    {
      key: 'shark', name: "a shark's pectoral fin", species: 'Squalus acanthias, the spiny dogfish',
      limbM: 0.12, limbM_estimate: true,
      limbM_why: 'ESTIMATE for a dogfish of about 0.9 m',
      bones: [],                       // the honest none
      cartilage: [
        ['basals', 'three stubby blocks at the root', 'propterygium, mesopterygium, metapterygium', 3],
        ['radials', 'a row of short rods', 'radials', 18],
        ['rays', 'a fringe of horny threads', 'ceratotrichia', 120]
      ],
      formula: [], digits: 0, fingerRaysLongest: 0,
      countSrc: 'a shark\'s fin skeleton is CARTILAGE, not bone: three basal cartilages, a row of ' +
        'radials, and a fringe of horny ceratotrichia. There is no humerus, no pair of lower bones, ' +
        'no wrist, no palm and no fingers. Standard chondrichthyan anatomy.',
      lenSrc: 'ESTIMATE',
      flesh: 'skin', wingFrom: null,
      says: 'no bone of any kind, and nothing that matches a human arm'
    }
  ];

  var LIMBS = LIMB_ROWS.map(function (r) {
    var bones = (r.bones || []).map(function (b) {
      return {
        part: b[0], name: b[1], real: b[2], count: b[3], lengthMm: b[4],
        lengthPublished: !!b[5], lengthEstimate: !b[5]
      };
    });
    var total = 0, i;
    for (i = 0; i < bones.length; i++) total += bones[i].count;
    var cart = 0;
    (r.cartilage || []).forEach(function (c) { cart += c[3]; });
    var o = {
      key: r.key, name: r.name, species: r.species,
      limbM: r.limbM, limbM_estimate: !!r.limbM_estimate, limbM_why: r.limbM_why,
      bones: bones, cartilage: r.cartilage || null,
      boneCount: total, cartilageCount: cart,
      formula: r.formula, digits: r.digits,
      fingerRaysLongest: r.fingerRaysLongest,
      countSrc: r.countSrc, lenSrc: r.lenSrc,
      flesh: r.flesh, wingFrom: r.wingFrom, says: r.says,
      hasBone: total > 0
    };
    return o;
  });
  var LIMB_BY_KEY = {};
  LIMBS.forEach(function (l) { LIMB_BY_KEY[l.key] = l; });
  function limb(key) {
    if (!LIMB_BY_KEY[key]) throw new Error('no such limb: ' + key);
    return LIMB_BY_KEY[key];
  }
  function limbKeys() { return LIMBS.map(function (l) { return l.key; }); }

  /* The counter beside the bench. */
  var HUMAN_ARM_BONES = 30;
  function boneCount(key) { return limb(key).boneCount; }

  /* "How many long bones lie between shoulder and wrist?" — the Predict.
   * Three in every tetrapod limb on this bench (one upper + two lower);
   * none in the shark, which has no bone at all. */
  function longBonesToWrist(key) {
    var L = limb(key), n = 0;
    L.bones.forEach(function (b) { if (b.part === 'upper' || b.part === 'lower') n += b.count; });
    return n;
  }

  /* STAGE 1, MATCH. A tray bone is lifted and laid on a part of the human arm.
   * It seats when the part it came from is the part it is laid on. Every bone
   * of the shark fin rocks and lifts off wherever it is put: the failure end. */
  function seat(key, boneIndex, part) {
    var L = limb(key);
    if (!L.hasBone) {
      var c = (L.cartilage || [])[boneIndex] || (L.cartilage || [])[0];
      return {
        seats: false, part: part, from: c ? c[1] : 'a piece of gristle',
        why: 'this is cartilage, not bone, and it is not built on the arm\'s plan: nothing seats'
      };
    }
    var b = L.bones[boneIndex];
    if (!b) throw new Error('no bone ' + boneIndex + ' in ' + key);
    if (ARM_PARTS.indexOf(part) < 0) throw new Error('no such arm part: ' + part);
    return {
      seats: b.part === part, part: part, from: b.name, real: b.real, count: b.count,
      belongsTo: b.part,
      why: b.part === part ? 'it seats: same part of the same plan'
        : 'it rocks and lifts off: this is ' + PART_NAMES[b.part] + ', not ' + PART_NAMES[part]
    };
  }
  /* Every seating the tray allows, for the drawing file. */
  function seatMap(key) {
    var L = limb(key), out = [];
    if (!L.hasBone) {
      (L.cartilage || []).forEach(function (c, i) { out.push({ boneIndex: i, from: c[1], seatsOn: null }); });
      return out;
    }
    L.bones.forEach(function (b, i) { out.push({ boneIndex: i, from: b.name, seatsOn: b.part }); });
    return out;
  }

  /* STAGE 2, STRETCH. The student pulls one bone of the human arm. Its
   * neighbours follow at the joints; nothing is added and nothing is removed
   * unless the target needs more finger bones than a hand has, and then the
   * bench says so.
   *   o = { bone: 'fingers'|'upper'|..., factor: 0.2..8, thickness: 0.2..4,
   *         target: 'bat'|'dolphin'|... }
   * Returns the arm as it now stands, bone by bone, with how close each part
   * is to the target's own proportions. Pure, cheap, safe to call per frame. */
  var STRETCH_MIN = 0.2, STRETCH_MAX = 8;
  function stretch(o) {
    o = o || {};
    var human = limb('human');
    var tgtKey = o.target || 'bat';
    var tgt = limb(tgtKey);
    var pulled = o.bone || 'fingers';
    if (ARM_PARTS.indexOf(pulled) < 0) throw new Error('no such arm part: ' + pulled);
    var f = clamp(o.factor === undefined ? 1 : o.factor, STRETCH_MIN, STRETCH_MAX);
    var th = clamp(o.thickness === undefined ? 1 : o.thickness, 0.2, 4);
    // how long each part is now, in mm, and what the target's own part is
    var parts = [], used = 0, i, b, tb, want, got, fit, worst = 0, worstPart = null;
    for (i = 0; i < human.bones.length; i++) {
      b = human.bones[i];
      tb = null;
      for (var j = 0; j < tgt.bones.length; j++) if (tgt.bones[j].part === b.part) tb = tgt.bones[j];
      // the target's proportion, scaled to the human arm's own size
      want = tb ? tb.lengthMm * (human.limbM / tgt.limbM) : null;
      got = b.lengthMm * (b.part === pulled ? f : 1);
      fit = (want === null) ? null : got / want;
      used += b.count;
      if (want !== null && Math.abs(Math.log(fit)) > worst) { worst = Math.abs(Math.log(fit)); worstPart = b.part; }
      parts.push({
        part: b.part, name: b.name, real: b.real, count: b.count,
        lengthMm: got, thickness: b.part === pulled ? th : 1,
        wantMm: want, fit: fit,
        matched: want !== null && fit > 0.8 && fit < 1.25,
        pulled: b.part === pulled
      });
    }
    // does the target need more finger bones than a hand holds?
    var tgtPhal = 0, humPhal = 0;
    tgt.bones.forEach(function (x) { if (x.part === 'fingers') tgtPhal = x.count; });
    human.bones.forEach(function (x) { if (x.part === 'fingers') humPhal = x.count; });
    var shortBy = Math.max(0, tgtPhal - humPhal);
    return {
      target: tgtKey, targetName: tgt.name, pulled: pulled, factor: f, thickness: th,
      parts: parts, bonesUsed: used, bonesInHumanArm: HUMAN_ARM_BONES,
      matchedParts: parts.filter(function (p) { return p.matched; }).length,
      partsToMatch: parts.filter(function (p) { return p.wantMm !== null; }).length,
      changedMost: worstPart,
      needsMoreFingerBones: shortBy > 0, shortBy: shortBy,
      bench: shortBy > 0
        ? 'this limb needs ' + tgtPhal + ' finger bones and a hand holds ' + humPhal +
          ': you are ' + shortBy + ' short'
        : (tgt.hasBone ? 'every bone of this limb has a partner in your arm'
          : 'nothing here matches your arm: a shark fin is gristle, not bone'),
      estimate: true,
      caption: 'stretching shows the MATCH, not the history: no human arm ever turned into a wing'
    };
  }

  /* Every bone of a limb as a multiple of its OWN upper bone. This is the only
   * scale-free way to compare two limbs, and it is the comparison the Guided
   * step wants ("which part had to change most?"). `neededFactors(target)`
   * then says what each part of the human arm must be multiplied by. */
  function proportions(key) {
    var L = limb(key), up = null, out = {};
    L.bones.forEach(function (b) { if (b.part === 'upper') up = b.lengthMm; });
    if (!up) return null;
    L.bones.forEach(function (b) { out[b.part] = b.lengthMm / up; });
    return { limb: key, overUpperBone: out, upperBoneMm: up };
  }
  function neededFactors(target) {
    var h = proportions('human'), t = proportions(target);
    if (!t) return null;
    var out = [], worst = 0, worstPart = null, least = Infinity, leastPart = null, i, p, f;
    for (i = 0; i < ARM_PARTS.length; i++) {
      p = ARM_PARTS[i];
      if (h.overUpperBone[p] === undefined || t.overUpperBone[p] === undefined) continue;
      f = t.overUpperBone[p] / h.overUpperBone[p];
      out.push({ part: p, name: PART_NAMES[p], factor: f });
      if (f > worst) { worst = f; worstPart = p; }
      if (Math.abs(Math.log(f)) < Math.abs(Math.log(least))) { least = f; leastPart = p; }
    }
    return {
      target: target, parts: out, changedMost: worstPart, changedMostBy: worst,
      changedLeast: leastPart, changedLeastBy: least,
      estimate: true,
      estimate_why: 'every bat, cat and dolphin length in this model is an ESTIMATE, so these ' +
        'factors show the lab\'s own proportion table, not a measured skeleton'
    };
  }

  /* The Problem: "in the bat, the longest finger and the lower arm. How many
   * times longer is the finger? Do the same on your own arm."
   * Both readings come off the same table, so the lab can print both. */
  function fingerOverLowerArm(key) {
    var L = limb(key), fingers = 0, lower = 0, palm = 0;
    L.bones.forEach(function (b) {
      if (b.part === 'fingers') fingers = b.lengthMm;
      if (b.part === 'lower') lower = b.lengthMm;
      if (b.part === 'palm') palm = b.lengthMm;
    });
    if (!lower) return null;
    return {
      limb: key, fingerMm: fingers, palmMm: palm, lowerArmMm: lower,
      fingerOnly: fingers / lower,                  // the longest phalanx alone
      rayOverLowerArm: (palm + fingers) / lower,    // palm bone + its fingers, the wing ray
      estimate: !(L.bones.length && L.bones[0].lengthPublished)
    };
  }

  // =============================================================== part 2
  /* THREE WINGS, ONE JOB.
   *
   * PUBLISHED and used:
   *  - the pigeon's three wing bones (Johnston 1990, as in part 1);
   *  - air density 1.225 kg/m3 at sea level, 15 C (International Standard
   *    Atmosphere) and the textbook lift equation L = 1/2 rho v^2 S C_L;
   *  - the dolphin's leftover hip bones: a PAIR, "approximately 11 cm long",
   *    which "no longer articulate with the skeleton", in an adult male of
   *    approximately 3 m; they anchor the paired ISCHIOCAVERNOSUS muscles
   *    (which move the penis in males and insert on the clitoris in females);
   *    the retractor penis muscle does NOT attach to them. Dines, Otarola-
   *    Castillo, Ralph, Alas, Daly, Smith & Dean 2014, Evolution 68(11):3296-
   *    3306, Fig. 1 and pp. 3297-3299. Some cetaceans also keep internal
   *    vestiges of femora and/or tibiae (same paper, citing Struthers 1881).
   *  - the dragonfly wing has no bone in it at all: two thin cuticle sheets on
   *    a frame of hollow veins (standard insect anatomy; the vein names below
   *    are the Comstock-Needham system).
   *
   * ESTIMATE, flagged: every lift coefficient, every wing area, the dragonfly's
   * span, the bat's span, and what each slice of the hunt shows at which depth.
   * What is published is that all three wings make lift and that a dragonfly's
   * wing contains no element of the arm.                                   */
  var AIR_RHO = 1.225;       // kg/m3, ISA sea level, 15 C
  var AIR_SRC = 'International Standard Atmosphere, sea level, 15 C';
  var LIFT_SRC = 'L = 1/2 rho v^2 S C_L (textbook lift equation)';

  var WINGS = [
    {
      key: 'dragonfly', name: "a dragonfly's wing", species: 'Anax junius, the green darner',
      spanM: 0.095, spanM_estimate: true,
      spanM_why: 'ESTIMATE: one wing of a green darner, from a stated wingspan of about 0.09-0.11 m ' +
        '(tertiary sources only; no measured table was reached)',
      areaM2: 0.00075, area_estimate: true,
      armBones: 0,
      inside: [
        [0, 'the root: a thick leading vein and the hinge, no bone'],
        [25, 'two cuticle sheets, a few microns apart, on hollow veins'],
        [50, 'the nodus, a hinge in the leading edge where the veins cross'],
        [72, 'the pterostigma, a heavy dark cell near the tip that damps flutter'],
        [100, 'the tip: veins thin to nothing; still no bone']
      ],
      veins: ['costa', 'subcosta', 'radius', 'media', 'cubitus', 'anal'],
      veinSrc: 'Comstock-Needham vein names, standard odonate wing venation',
      cl: 0.95, cl_estimate: true,
      pins: 0,
      says: 'no bone at all: two sheets of cuticle on a frame of hollow veins',
      made_of: 'cuticle'
    },
    {
      key: 'pigeon', name: "a pigeon's wing", species: 'Columba livia',
      spanM: 0.33, spanM_estimate: true,
      spanM_why: 'ESTIMATE: one wing, about half a stated wingspan of 0.62-0.72 m. The three ' +
        'BONE lengths are published (Johnston 1990); the span is not.',
      areaM2: 0.030, area_estimate: true,
      armBones: 10,
      inside: [
        [0, 'the shoulder and the upper bone, close to the leading edge'],
        [20, 'the upper bone (humerus, 45.4 mm) runs along the front'],
        [40, 'the two lower bones (ulna 54.9 mm, with the radius beside it)'],
        [58, 'the wrist: two free bones, then one fused palm bone'],
        [72, 'the fused palm bone (carpometacarpus, 33.6 mm) and three small fingers'],
        [100, 'past the last finger bone: feathers only, no skeleton at all']
      ],
      veins: [],
      cl: 1.0, cl_estimate: true,
      pins: 10,
      says: 'an arm runs along the FRONT edge and stops two-thirds of the way out; ' +
        'feathers make the rest of the wing',
      made_of: 'bone and feather'
    },
    {
      key: 'bat', name: "a bat's wing", species: 'Pteropus, a flying fox',
      spanM: 0.60, spanM_estimate: true,
      spanM_why: 'ESTIMATE, the same limb length as part 1',
      areaM2: 0.055, area_estimate: true,
      armBones: 27,
      inside: [
        [0, 'the shoulder and a short upper bone'],
        [18, 'the long lower bone (the radius; the ulna is reduced beside it)'],
        [34, 'the wrist, barely changed from yours'],
        [50, 'the palm bones fan out into the wing'],
        [75, 'finger bones, still going'],
        [100, 'the tip of the longest finger, at the very edge of the wing']
      ],
      veins: [],
      cl: 1.05, cl_estimate: true,
      pins: 27,
      says: 'the HAND is spread through the whole wing: it flies on its fingers',
      made_of: 'bone and skin'
    }
  ];
  var WING_BY_KEY = {};
  WINGS.forEach(function (w) { WING_BY_KEY[w.key] = w; });
  function wing(key) {
    if (!WING_BY_KEY[key]) throw new Error('no such wing: ' + key);
    return WING_BY_KEY[key];
  }

  /* THE SCALPEL. pos is 0-100 % from root to tip. Returns what has been opened
   * so far and what the blade is in now. Cheap: a scan of at most six rows. */
  function cut(key, pos) {
    var w = wing(key), p = clamp(pos === undefined ? 0 : pos, 0, 100), i, here = w.inside[0], opened = [];
    for (i = 0; i < w.inside.length; i++) {
      if (w.inside[i][0] <= p) { here = w.inside[i]; opened.push(w.inside[i][1]); }
    }
    return {
      wing: key, name: w.name, pos: p, at: here[1], opened: opened,
      fractionOpen: p / 100, armBonesShown: Math.round(w.armBones * p / 100),
      armBonesInWing: w.armBones, says: w.says
    };
  }

  /* THE COLOURED PINS. A pin goes on a part of the wing that matches a part of
   * the human arm. The dragonfly takes none. The bird and the bat take pins in
   * different PLACES of the wing: that is the whole honest surprise. */
  function pins(key) {
    var w = wing(key);
    if (key === 'dragonfly') {
      return {
        wing: key, pins: [], count: 0, total: 0,
        where: 'nowhere', says: 'not one bone of your arm is in this wing'
      };
    }
    var L = limb(key === 'pigeon' ? 'pigeon' : 'bat');
    var out = L.bones.map(function (b) {
      return {
        part: b.part, name: b.name, real: b.real, count: b.count,
        // where along the wing, root to tip, this part sits (0-100 %)
        atPercent: wherePart(key, b.part)
      };
    });
    var n = 0; out.forEach(function (x) { n += x.count; });
    return {
      wing: key, pins: out, count: n, total: n,
      where: key === 'pigeon' ? 'along the FRONT edge, stopping two-thirds out'
        : 'spread through the WHOLE wing, out to the very tip',
      says: w.says
    };
  }
  var PART_AT = {
    pigeon: { upper: 15, lower: 40, wrist: 57, palm: 68, fingers: 76 },
    bat: { upper: 12, lower: 28, wrist: 36, palm: 58, fingers: 92 }
  };
  function wherePart(wingKey, part) {
    var m = PART_AT[wingKey];
    return m && m[part] !== undefined ? m[part] : null;
  }

  /* THE BALANCE. A fan blows and the pan reads the lift. One fixed wing, not a
   * flapping one, and the lab says so. Wind 0 gives no lift from any wing:
   * the failure end.                                                        */
  var WIND_MAX = 8;
  function lift(key, windMs) {
    var w = wing(key), v = clamp(windMs === undefined ? 0 : windMs, 0, WIND_MAX);
    var N = 0.5 * AIR_RHO * v * v * w.areaM2 * w.cl;
    return {
      wing: key, name: w.name, windMs: v, areaM2: w.areaM2, cl: w.cl, rho: AIR_RHO,
      liftN: N, liftGrams: N / 9.80665 * 1000,
      lifts: N > 0,
      why: v === 0 ? 'no wind, no lift: a wing does nothing in still air'
        : 'all three wings lift; a dragonfly, a pigeon and a bat solve the same problem',
      estimate: true,
      estimate_why: 'the lift COEFFICIENT and the wing AREA are the lab\'s; the equation and the ' +
        'air density are published (' + LIFT_SRC + '; ' + AIR_SRC + ')'
    };
  }
  /* All three on the balance at one wind, for the "All three in the wind" try. */
  function balance(windMs) {
    return WINGS.map(function (w) { return lift(w.key, windMs); });
  }

  /* THE HUNT. A block of flank is cut slice by slice. Slices too far forward
   * show only muscle: the other failure end.
   * The dolphin's leftover is published (Dines et al. 2014); the emu's wing is
   * only partly so — see `EMU.unverified`.                                  */
  var HUNT = {
    dolphin: {
      key: 'dolphin', name: "the dolphin's flank, where its hind legs would be",
      slices: 9, firstBoneSlice: 6, lastBoneSlice: 8,
      found: {
        what: 'a pair of slim bones, about 11 cm long, touching no other bone',
        lengthCm: 11, pair: 2,
        holds: 'the paired ischiocavernosus muscles, which move the penis in a male and ' +
          'run to the clitoris in a female',
        src: 'Dines, Otarola-Castillo, Ralph, Alas, Daly, Smith & Dean 2014, Evolution ' +
          '68(11):3296-3306, Fig. 1: paired pelvic bones "approximately 11 cm long" that ' +
          '"no longer articulate with the skeleton", in an adult male of approximately 3 m; ' +
          'they anchor the ischiocavernosus muscles. The retractor penis muscle does NOT ' +
          'attach to them.',
        alsoPublished: 'some cetacean species keep internal vestiges of femora and/or tibiae ' +
          '(same paper, citing Struthers 1881, Howell 1970, Omura 1980)',
        notSettled: 'which of the three fused bones of a land ancestor (ilium, ischium, pubis) ' +
          'the cetacean pelvic bone comes from is still argued (same paper)',
        caveat: 'these bones lie in the BELLY wall, beside the genital slit, not on the side; ' +
          'the lab must not say they hold leg muscles or help with swimming'
      },
      scaleRef: { what: 'the first pair of ribs of the same animal', cm: 14, src: 'Dines et al. 2014, Fig. 1D' }
    },
    emu: {
      key: 'emu', name: "the emu's wing", species: 'Dromaius novaehollandiae',
      slices: 6, firstBoneSlice: 2, lastBoneSlice: 5,
      found: {
        what: 'a short upper bone, two short lower bones, and a claw at the tip',
        lengthCm: 20, pair: 1,
        holds: 'the small muscles that fold it against the body',
        src: 'wing about 20 cm long with a small claw at the tip — tertiary sources only ' +
          '(encyclopaedia accounts); no measured osteology table was reached',
        unverified: 'HOW MANY DIGITS the emu wing keeps could NOT be confirmed from any ' +
          'reachable source. The sheet says "one digit". The lab must not print a digit ' +
          'count until someone reads an osteology of Dromaius; "a reduced wing with a claw ' +
          'at its tip" is all that is safe.',
        holds_estimate: true
      },
      scaleRef: null
    }
  };
  /* sliceAt(which, i) — what cut number i shows. i counts from the outside in. */
  function sliceAt(which, i) {
    var H = HUNT[which];
    if (!H) throw new Error('no such hunt: ' + which);
    var n = clamp(i === undefined ? 0 : Math.round(i), 0, H.slices - 1);
    var hit = n >= H.firstBoneSlice && n <= H.lastBoneSlice;
    return {
      hunt: which, slice: n, slices: H.slices, boneHere: hit,
      shows: hit ? H.found.what : 'muscle, and more muscle',
      tooFarForward: n < H.firstBoneSlice,
      pastIt: n > H.lastBoneSlice,
      holds: hit ? H.found.holds : null,
      src: hit ? H.found.src : null,
      estimate: true,
      estimate_why: 'WHICH slice the bone lies in is the lab\'s staging; that the bone is there, ' +
        'how big it is and what it holds is published for the dolphin'
    };
  }

  // =============================================================== part 3
  /* THE WATER TUNNEL.
   *
   * The drag law is Hoerner's streamlined-body form, exactly as the teacher
   * wrote it:   C_D(wetted) = C_f * (1 + 1.5 (d/l)^1.5 + 7 (d/l)^3)
   * from Hoerner SF 1965, "Fluid-Dynamic Drag", chapter 6 (eq. 6-36 in the
   * numbering used by Walker, Alfaro, Noble & Fulton 2013, PLoS ONE 8(10):
   * e75422, which was read in full here and is the source for everything in
   * this paragraph). That paper also gives the two pieces the teacher's rough
   * shape factors stand for:
   *    diameter    d = (4 V / (0.65 pi f))^(1/3)   -- 0.65 is the PRISMATIC
   *                COEFFICIENT, i.e. exactly the teacher's "0.65 volume"
   *    fineness    f = length / maximum diameter
   *    friction    C_f = 0.427 (log10 Re - 0.407)^-2.64   (transitional)
   * and it says of the drag minimum: "the function is very flat above f = 3",
   * and "only small differences (less than 10%) in drag occur between 3 and 7".
   * It reports f_opt = 4.5 for the volume-specific Hoerner equation (Blake),
   * its own derivation f_opt = 4.6, and 6.2-6.3 for its parameterised
   * transitional model. This model's own minimum falls at f = 6.1.
   *
   * The teacher's "0.8 surface" has NO published backing that was reachable:
   * it is the fraction of a cylinder's side area that a spindle of the same
   * length and diameter actually has. It is kept and marked ESTIMATE.
   *
   * REFUSED HERE, and so not quoted: Fish FE 1993, J Exp Biol 185:179 (403
   * from cob.silverchair.com, 404 from both wcupa.edu mirrors), which holds
   * the measured fineness ratios of five bottlenose dolphins; Fish & Rohr
   * 1999, SPAWAR TR 1801 (403 from apps.dtic.mil); Fish & Hui 1991, Mammal
   * Review 21:181 (404). The measured dolphin and shark fineness ratios the
   * teacher asked for therefore come from NO source this model can name, and
   * `MEASURED_FINENESS` says so.                                          */
  var TUNNEL = {
    volumeM3: 0.2, speedMs: 3, speedMax: 8,
    rho: 1025, rho_src: 'sea water',
    nu: 1.05e-6, nu_src: 'kinematic viscosity of sea water near 20 C, m2/s',
    prismatic: 0.65,
    prismatic_src: 'Walker, Alfaro, Noble & Fulton 2013, PLoS ONE 8(10):e75422: ' +
      'd = (4V (0.65 pi f))^-1/3, "where 0.65 is the prismatic coefficient"',
    surfaceFactor: 0.8, surfaceFactor_estimate: true,
    surfaceFactor_why: 'ESTIMATE: the wetted area is taken as 0.8 * pi * d * l. No published ' +
      'value for this factor was reachable; the direction (a spindle has less side area than a ' +
      'cylinder of the same l and d) is geometry.',
    formSrc: 'Hoerner 1965, Fluid-Dynamic Drag, ch. 6 (eq. 6-36 as cited by Walker et al. 2013): ' +
      'form factor 1 + 1.5 (d/l)^1.5 + 7 (d/l)^3',
    ratioMin: 1.2, ratioMax: 14
  };
  /* Two friction laws are carried. 'ittc' (ITTC-1957, C_f = 0.075/(log10 Re - 2)^2)
   * is the one that reproduces the teacher's table to the newton; 'ps' is the
   * transitional law Walker et al. print. They differ by about 1 %.        */
  function frictionCf(Re, law) {
    if (law === 'ps') return 0.427 * Math.pow(Math.log(Re) / Math.LN10 - 0.407, -2.64);
    return 0.075 / Math.pow(Math.log(Re) / Math.LN10 - 2, 2);
  }
  /* drag(o) — o = { ratio, speed, volume, law }. Pure and cheap: no loops. */
  function drag(o) {
    o = o || {};
    var f = clamp(o.ratio === undefined ? 5 : o.ratio, TUNNEL.ratioMin, TUNNEL.ratioMax);
    var U = clamp(o.speed === undefined ? TUNNEL.speedMs : o.speed, 0, TUNNEL.speedMax);
    var V = o.volume === undefined ? TUNNEL.volumeM3 : o.volume;
    var law = o.law || 'ittc';
    var d = Math.pow(4 * V / (TUNNEL.prismatic * Math.PI * f), 1 / 3);
    var l = f * d;
    var S = TUNNEL.surfaceFactor * Math.PI * d * l;
    var dd = 1 / f;
    var form = 1 + 1.5 * Math.pow(dd, 1.5) + 7 * Math.pow(dd, 3);
    if (U === 0) {
      return {
        ratio: f, speed: 0, diameterM: d, lengthM: l, wettedM2: S, Re: 0, cf: 0,
        form: form, dragN: 0, springMm: 0,
        why: 'still water: no reading to follow, and the body does not change',
        estimate: false
      };
    }
    var Re = U * l / TUNNEL.nu;
    var cf = frictionCf(Re, law);
    var N = 0.5 * TUNNEL.rho * U * U * S * cf * form;
    return {
      ratio: f, speed: U, diameterM: d, lengthM: l, wettedM2: S, Re: Re, cf: cf,
      form: form, dragN: N,
      springMm: N * 0.4,                 // the balance's travel; staging, not physics
      why: f < 2 ? 'a ball: the dye thread tears into eddies behind it'
        : (f > 11 ? 'a thread: so much skin now that the drag climbs again'
          : 'a slim spindle: the thread lies smooth along it'),
      estimate: false
    };
  }
  /* The valley. Scans the whole slider at a fixed step and reports where the
   * lowest reading sits and how wide the flat bottom is. Called once per speed
   * setting, not per frame.                                                 */
  function dragCurve(speed, step, law) {
    var s = step || 0.01, U = speed === undefined ? TUNNEL.speedMs : speed, pts = [], f, D;
    for (f = TUNNEL.ratioMin; f <= TUNNEL.ratioMax + 1e-9; f += s) {
      D = drag({ ratio: f, speed: U, law: law }).dragN;
      pts.push([Math.round(f * 1000) / 1000, D]);
    }
    var best = pts[0], i;
    for (i = 1; i < pts.length; i++) if (pts[i][1] < best[1]) best = pts[i];
    function band(mult) {
      var lo = null, hi = null, j;
      for (j = 0; j < pts.length; j++) {
        if (pts[j][1] <= best[1] * mult) { if (lo === null) lo = pts[j][0]; hi = pts[j][0]; }
      }
      return [lo, hi];
    }
    return {
      speed: U, points: pts, minN: best[1], minRatio: best[0],
      within5pc: band(1.05), within10pc: band(1.10),
      says: 'a broad valley, not a point: say SIMILAR, never identical'
    };
  }
  /* The two bodies the student starts from. Whichever they start from, the
   * lowest reading is at the same shape: that is the point of the set-up. */
  var BODIES = [
    { key: 'landMammal', tag: 'land mammal', name: 'a stout land-mammal trunk', startRatio: 1.5 },
    { key: 'lizard', tag: 'lizard', name: 'a long lizard trunk', startRatio: 14 }
  ];
  function bodyKeys() { return BODIES.map(function (b) { return b.key; }); }
  /* Where the student's hunt ends if they follow the spring down from a start. */
  function settle(startKey, speed, law) {
    var c = dragCurve(speed, 0.01, law);
    var b = null, i;
    for (i = 0; i < BODIES.length; i++) if (BODIES[i].key === startKey) b = BODIES[i];
    if (!b) throw new Error('no such body: ' + startKey);
    if ((speed === undefined ? TUNNEL.speedMs : speed) === 0) {
      return { body: b.key, tag: b.tag, startRatio: b.startRatio, endRatio: b.startRatio,
        moved: false, why: 'water still: no reading to follow, so nothing changes' };
    }
    return {
      body: b.key, tag: b.tag, startRatio: b.startRatio, endRatio: c.minRatio,
      moved: true, dragStartN: drag({ ratio: b.startRatio, speed: speed, law: law }).dragN,
      dragEndN: c.minN, valley5pc: c.within5pc,
      why: 'both bodies end as the same slim spindle, and their tags still read ' +
        '"land mammal" and "lizard"'
    };
  }
  /* The one thing this set-up cannot say. */
  var MEASURED_FINENESS = {
    dolphin: null, shark: null,
    published: {
      optimum: 4.5,
      optimum_src: 'Walker et al. 2013 (read here): "it is commonly stated that the optimal ' +
        'fineness for endurance swimming is 4.5"; "Blake noted that f_opt is 4.5, which is true ' +
        'for the transitional regime, volume-specific equation (Hoerner eq. 6-36)". Their own ' +
        'derivation gives 4.6, their parameterised transitional model 6.2-6.3.',
      flat: 'Walker et al. 2013: "the function is very flat above f = 3"; "only small differences ' +
        '(less than 10%) in drag occur between 3 and 7"',
      definition: 'Walker et al. 2013: "fineness, f, is the ratio of length to maximum cross ' +
        'sectional diameter"',
      alsoSee: 'Ahlborn, Blake & Chan 2009, "Optimal fineness ratio for minimum drag in large ' +
        'whales" (cited by Walker et al.; not read here)'
    },
    missing: 'A MEASURED fineness ratio for a bottlenose dolphin or a shark is NOT in this model. ' +
      'Fish 1993 (J Exp Biol 185:179) has it for five dolphins and refused every route tried ' +
      '(403 and 404). The lab must not print a measured dolphin or shark fineness ratio.'
  };

  /* WHAT IS INSIDE. The outside says one thing, the inside says another. */
  var INSIDE = {
    shark: {
      name: 'spiny dogfish', group: 'a fish with a gristle skeleton',
      shows: ['gill slits, five of them, open to the water', 'a skeleton of gristle, not bone',
        'a fin of gristle rods and horny threads', 'no lung, no arm bone']
    },
    dolphin: {
      name: 'bottlenose dolphin', group: 'a mammal',
      shows: ['one blowhole, and lungs under it', 'a bony skeleton',
        'an arm inside the flipper: one upper bone, two lower, a wrist, a hand',
        'a pair of leftover hip bones in the belly wall, touching nothing']
    }
  };

  /* THE BEAD STRINGS — haemoglobin beta.
   *
   * FROZEN PULL from UniProt, 23 December 2026:
   *   https://rest.uniprot.org/uniprotkb/<accession>.fasta
   * P68871 human, P02070 cow, P18990 bottlenose dolphin, P18984 minke whale,
   * P19016 hippopotamus, P02129 Nile crocodile, P07409 spiny dogfish,
   * P11342 rock pigeon. All eight returned 200.
   *
   * The human entry carries its initiator methionine (147 residues); the
   * MATURE chain is 146, and that is what is stored and compared, as every
   * textbook globin alignment does.
   *
   * The rows below are a frozen EIGHT-WAY alignment anchored on the dolphin,
   * built from pairwise Needleman-Wunsch (BLOSUM62, gap open -11, extend -1)
   * against the dolphin and merged. Two gap columns exist: one in cow at the
   * second position, one in every non-shark row where the shark has an extra
   * residue. Reading any pair out of this block reproduces that pair's own
   * pairwise alignment exactly, with ONE exception: shark against crocodile
   * reads 92 here and 91 aligned on its own. Every pair the lab offers
   * against the dolphin is exact.                                          */
  var BEAD_ORDER = ['shark', 'crocodile', 'pigeon', 'cow', 'hippo', 'human', 'minke', 'dolphin'];
  var BEAD_ROWS = {
    shark: 'VHWTGEEKALVNAVWTKTDHQAVVAKALERLFVVYPWTKTYFVKFNGKFHASDST-----VQTHAGKVVSALTVAYNHIDDVKPHFVELSKKHYEELHVDPENFKLLANCLEVELGHALHKEFTPEVQAAWSKFSNVVVDALSKGYH',
    crocodile: 'ASFDPHEKQLIGDLWHKVDVAHCGGEALSRMLIVYPWKRRYFENF-GDISNAQAIMHNEKVQAHGKKVLASFGEAVCHLDGIRAHFANLSKLHCEKLHVDPENFKLLGDIIIIVLAAHYPKDFGLECHAAYQKLVRQVAAALAAEYH',
    pigeon: 'VHWSAEEKQLITSIWGKVNVADCGAEALARLLIVYPWTQRFFSSF-GNLSSATAISGNPNVKAHGKKVLTSFGDAVKNLDNIKGTFAQLSELHCDKLHVDPENFRLLGDILVIILAAHFGKDFTPECQAAWQKLVRVVAHALARKYH',
    cow: 'M-LTAEEKAAVTAFWGKVKVDEVGGEALGRLLVVYPWTQRFFESF-GDLSTADAVMNNPKVKAHGKKVLDSFSNGMKHLDDLKGTFAALSELHCDKLHVDPENFKLLGNVLVVVLARNFGKEFTPVLQADFQKVVAGVANALAHRYH',
    hippo: 'VHLTAEEKDAVLGLWGKVNVQEVGGEALGRLLVVYPWTQRFFESF-GDLSSADAVMNNPKVKAHGKKVLDSFADGLKHLDNLKGTFAALSELHCDQLHVDPENFRLLGNELVVVLARTFGKEFTPELQAAYQKVVAGVANALAHRYH',
    human: 'VHLTPEEKSAVTALWGKVNVDEVGGEALGRLLVVYPWTQRFFESF-GDLSTPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKLHVDPENFRLLGNVLVCVLAHHFGKEFTPPVQAAYQKVVAGVANALAHKYH',
    minke: 'VHLTAEEKSAVTALWAKVNVEEVGGEALGRLLVVYPWTQRFFEAF-GDLSTADAVMKNPKVKAHGKKVLASFSDGLKHLDDLKGTFATLSELHCDKLHVDPENFRLLGNVLVIVLARHFGKEFTPELQAAYQKVVAGVANALAHKYH',
    dolphin: 'VHLTGEEKSAVTALWGKVNVEEVGGEALGRLLVVYPWTQRFFESF-GDLSTADAVMKNPNVKKHGQKVLASFGEGLKHLDDLKGTFAALSELHCDKLHVDPENFRLLGNVLVVVLARHFGKEFTPELQSAYQKVVAGVATALAHKYH'
  };
  var BEAD_META = {
    shark: { acc: 'P07409', animal: 'spiny dogfish', latin: 'Squalus acanthias', chain: 142 },
    crocodile: { acc: 'P02129', animal: 'Nile crocodile', latin: 'Crocodylus niloticus', chain: 146 },
    pigeon: { acc: 'P11342', animal: 'rock pigeon', latin: 'Columba livia', chain: 146 },
    cow: { acc: 'P02070', animal: 'cow', latin: 'Bos taurus', chain: 145 },
    hippo: { acc: 'P19016', animal: 'hippopotamus', latin: 'Hippopotamus amphibius', chain: 146 },
    human: { acc: 'P68871', animal: 'human', latin: 'Homo sapiens', chain: 146 },
    minke: { acc: 'P18984', animal: 'minke whale', latin: 'Balaenoptera acutorostrata', chain: 146 },
    dolphin: { acc: 'P18990', animal: 'bottlenose dolphin', latin: 'Tursiops truncatus', chain: 146 }
  };
  function beadRow(k) {
    if (!BEAD_ROWS[k]) throw new Error('no such bead string: ' + k);
    return BEAD_ROWS[k];
  }
  /* beadDiff(a, b) — every place two strings differ. A place where both have a
   * gap is not a place at all and is not counted. O(147): safe per frame. */
  function beadDiff(a, b) {
    var A = beadRow(a), B = beadRow(b), i, x, y, at = [], compared = 0;
    for (i = 0; i < A.length; i++) {
      x = A.charAt(i); y = B.charAt(i);
      if (x === '-' && y === '-') continue;
      compared++;
      if (x !== y) at.push({ place: compared, col: i, a: x, b: y, gap: (x === '-' || y === '-') });
    }
    return {
      a: a, b: b, animalA: BEAD_META[a].animal, animalB: BEAD_META[b].animal,
      accA: BEAD_META[a].acc, accB: BEAD_META[b].acc,
      differ: at.length, places: compared, same: compared - at.length,
      percentSame: (compared - at.length) / compared * 100,
      at: at,
      pulledOn: PULLED_ON
    };
  }
  /* The whole table, for the readout. 8 x 8 = 28 pairs of 147 = cheap. */
  function beadMatrix() {
    var out = {}, i, j;
    for (i = 0; i < BEAD_ORDER.length; i++) {
      out[BEAD_ORDER[i]] = {};
      for (j = 0; j < BEAD_ORDER.length; j++) {
        out[BEAD_ORDER[i]][BEAD_ORDER[j]] = i === j ? 0 : beadDiff(BEAD_ORDER[i], BEAD_ORDER[j]).differ;
      }
    }
    return out;
  }
  /* Which of a set of animals is closest to one of them. The Predict needs it. */
  function closestTo(key, among) {
    var list = (among || BEAD_ORDER).filter(function (k) { return k !== key; });
    var best = null;
    list.forEach(function (k) {
      var d = beadDiff(key, k).differ;
      if (best === null || d < best.differ) best = { key: k, differ: d };
      else if (d === best.differ) best.tied = true;
    });
    return best;
  }
  /* The warning the sheet is right to print. */
  var BEAD_CAVEAT = 'One protein cannot settle fine questions. On this one the dolphin is as far ' +
    'from a human (20) as from a hippo (20), and the MINKE WHALE is closer to a human (14) than ' +
    'to a hippo (17), though whole-genome studies put whales with the hippo. Do not offer hippo ' +
    'against human, or hippo against human for the whale, as a prediction.';

  // =============================================================== part 4
  /* FOUR EMBRYOS, FOUR CLOCKS.
   *
   * PUBLISHED and used:
   *  - ZEBRAFISH: Kimmel, Ballard, Kimmel, Ullmann & Schilling 1995, Dev Dyn
   *    203:253-310, as served by ZFIN (the stage pages were read here).
   *    Hours post fertilisation at 28.5 C, somites and embryo length come
   *    straight off those pages, including: 5-9 somites 11 2/3 h, about
   *    0.8 mm; 14-19 somites 16 h, about 0.9 mm; 20-25 somites 19 h, 1.4 mm;
   *    26+ somites 22 h, 1.6 mm; prim-5 24 h, about 30 somites, 1.9 mm;
   *    prim-15 30 h, 2.5 mm; prim-25 36 h, 2.7 mm; high-pec 42 h, 2.9 mm;
   *    pec-fin 60 h. Also quoted there: the pectoral fin "buds first appear as
   *    mounds by 28-29 h"; at 36 h each bud is "a dome-shaped mound raised
   *    about three-fourths as high as its width"; at 42 h "the mandibular and
   *    hyoid arches (the first and second pharyngeal arches) are well defined";
   *    at 30 h "a distinctive tail bud is no longer present"; the final somite
   *    count is 30-34 pairs.
   *  - CHICK: Hamburger & Hamilton 1951, J Morphol 88:49-92, through the
   *    Embryo Project encyclopaedia entry, which was read here: stage 10 ten
   *    somite pairs; 12 at 45-49 h, sixteen pairs; 13 nineteen pairs; 14 at
   *    50-53 h, twenty-two pairs, "the branchial arches and clefts begin to
   *    form"; 16 at 51-56 h, "the wing and tail bud are visible"; 17 at 52-64 h,
   *    "the limb buds are visible"; 18 at 65-69 h, "the leg buds appear larger
   *    than the wing buds"; 19 at 68-72 h, "the tail bud curves towards the
   *    head"; 24 at four and a half days, limb buds longer than wide;
   *    25 "a digital plate in the wings"; 30 at six and a half to seven days,
   *    "the feathers germinate".
   *  - MOUSE and HUMAN together: the published stage-equivalence table of the
   *    Cornell veterinary school ("Species comparison of stages", read here)
   *    sets Theiler 17 = 10.5 dpc = Carnegie 14, TS18 = 11 dpc = CS15,
   *    TS19 = 11.5 = CS16, TS20 = 12 = CS17, TS21 = 13 = CS18, TS22 = 14 =
   *    CS20-23, TS23 = 15 dpc = past CS23.
   *  - HUMAN: Carnegie stage days, read here: CS10 about 28 days (pharyngeal
   *    arches 1 and 2), CS12 about 30 (upper limb buds), CS13 about 32,
   *    CS15 about 36 (early hand plate), CS21 about 51 (digital rays),
   *    CS22 about 53 (separated digits), CS23 about 56.
   *
   * COULD NOT BE READ HERE: the eMouseAtlas Theiler stage-definition table
   * (404 from two URLs) and the eLife paper on human tail development
   * (elifesciences.org 88584; both the HTML and the PDF are behind a script
   * gate). So MOUSE somite counts and MOUSE limb-bud days are ESTIMATES
   * pinned to the Cornell equivalences, and no number about the human tail is
   * quoted from eLife. The human tail is carried only as present/absent.
   *
   * ESTIMATE in this part, and the lab must say so: every "first day" and
   * "last day" not listed above; the mouse somite counts; the HUMAN sizes
   * (no size table was reachable); and all four "best match" days, which are
   * computed here from the feature table, not taken from the sheet.
   * Days are averages at normal warmth; a fish in colder water runs slower.  */
  var EMBRYO_DAY_NOTE = 'days are averages at normal warmth: 28.5 C for the fish, 38 C in the egg, ' +
    '37 C in the mother. Outside form only, no organs.';

  /* rows: [day, stage, lengthMm, somites, featureString]
   * features: t tail, f throat folds (pharyngeal arches), b back blocks
   * (somites), l limb buds, h hair or feathers, d separate fingers or toes.
   * A letter is present when the thing can be SEEN from outside at that day. */
  var EMBRYO_ROWS = {
    fish: {
      name: 'zebrafish', latin: 'Danio rerio', clockUnit: 'day', clockMax: 5,
      src: 'Kimmel et al. 1995, Dev Dyn 203:253-310, via the ZFIN stage pages (read 23 Dec 2026)',
      finalSomites: 32, finalSomites_src: 'ZFIN: final total 30-34 pairs',
      rows: [
        [0.43, '1-4 somites', null, 3, 'tb', true],
        [0.49, '5-9 somites', 0.8, 7, 'tb', true],
        [0.67, '14-19 somites', 0.9, 16, 'tb', true],
        [0.79, '20-25 somites', 1.4, 22, 'tb', true],
        [0.92, '26+ somites', 1.6, 28, 'tb', true],
        [1.00, 'prim-5', 1.9, 30, 'tb', true],
        [1.21, 'prim-15 (fin buds are up)', 2.5, 30, 'tbl', true],
        [1.50, 'prim-25', 2.7, 30, 'tbfl', true],
        [1.75, 'high-pec', 2.9, 32, 'tbfl', true],
        [2.50, 'pec-fin', 3.5, 32, 'tfl', false],
        [5.00, 'a swimming larva', 4.5, 32, 'tf', false]
      ],
      notes: {
        l: 'ZFIN: the pectoral fin buds "first appear as mounds by 28-29 h" (1.2 days); at 36 h ' +
          'each is "a dome-shaped mound raised about three-fourths as high as its width"',
        f: 'ZFIN at 42 h: "the mandibular and hyoid arches (the first and second pharyngeal ' +
          'arches) are well defined"',
        t: 'the tail is formed and free; ZFIN at 30 h: "a distinctive tail bud is no longer present"',
        b: 'somites, in pairs along the back',
        d: 'a fish never grows separate fingers; its fin rays appear instead',
        h: 'a fish never grows hair or feathers'
      }
    },
    chick: {
      name: 'chick', latin: 'Gallus gallus', clockUnit: 'day', clockMax: 21,
      src: 'Hamburger & Hamilton 1951, J Morphol 88:49-92, through the Embryo Project ' +
        'encyclopaedia entry (read 23 Dec 2026)',
      finalSomites: 52, finalSomites_estimate: true,
      rows: [
        [1.00, 'HH 7-9, the first somites', null, 7, 'b', true],
        [1.60, 'HH 10, ten somite pairs', null, 10, 'b', true],
        [1.96, 'HH 12, sixteen somite pairs', null, 16, 'b', true],
        [2.10, 'HH 14, the branchial arches begin', null, 22, 'bf', true],
        [2.23, 'HH 16, wing bud and tail bud visible', null, 26, 'tbfl', true],
        [2.40, 'HH 17, the limb buds are visible', null, 29, 'tbfl', true],
        [2.80, 'HH 18, leg buds larger than wing buds', null, 32, 'tbfl', true],
        [3.00, 'HH 19-20, the tail bud curves to the head', null, 36, 'tbfl', true],
        [4.50, 'HH 24, limb buds longer than wide', null, 44, 'tfl', false],
        [5.00, 'HH 25-26, a digital plate, then three toes', null, 48, 'tfld', false],
        [6.75, 'HH 30, the feathers germinate', null, 52, 'tldh', false],
        [21.00, 'HH 46, hatching', null, 52, 'ldh', false]
      ],
      notes: {
        f: 'Hamburger & Hamilton stage 14: "the branchial arches and clefts begin to form"; ' +
          'stage 15: "the third branchial arch, and cleft are fully formed"',
        l: 'stage 16: "the wing and tail bud are visible"; stage 17: "the limb buds are visible"',
        t: 'stage 16 the tail bud appears; stage 19: "the tail bud curves towards the head"',
        d: 'stage 25 "a digital plate in the wings"; stage 26 "the embryo has three toes"',
        h: 'stage 30: "the feathers germinate"'
      }
    },
    mouse: {
      name: 'mouse', latin: 'Mus musculus', clockUnit: 'day', clockMax: 19,
      src: 'Theiler stages, pinned to the published stage-equivalence table of the Cornell ' +
        'veterinary school (TS17 = 10.5 dpc = Carnegie 14, TS18 = 11 = CS15, TS19 = 11.5 = CS16, ' +
        'TS20 = 12 = CS17, TS21 = 13 = CS18, TS22 = 14 = CS20-23, TS23 = 15 dpc)',
      srcGap: 'the eMouseAtlas stage-definition table, which carries the somite counts and the ' +
        'limb-bud days, 404d here: those numbers are ESTIMATES',
      finalSomites: 65, finalSomites_estimate: true,
      rows: [
        [8.0, 'TS 12, the first somites', 1.4, 5, 'b', true],
        [8.5, 'TS 13, the arches begin', 1.7, 12, 'bf', true],
        [9.0, 'TS 14, the tail bud', 1.9, 18, 'tbf', true],
        [9.5, 'TS 15, the forelimb bud', 2.2, 24, 'tbfl', true],
        [10.0, 'TS 16, both limb buds', 2.8, 30, 'tbfl', true],
        [10.5, 'TS 17, the tail lengthens and thins', 3.4, 36, 'tbfl', true],
        [11.5, 'TS 19', 5.0, 46, 'tfl', false],
        [13.0, 'TS 21, a hand plate', 8.0, 58, 'tfld', false],
        [15.0, 'TS 23, fingers and toes apart', 12.0, 65, 'tldh', false],
        [19.0, 'TS 26, birth', 22.0, 65, 'ldh', false]
      ],
      notes: {
        l: 'ESTIMATE of the DAY. The ORDER (fore limb bud before hind) is standard.',
        b: 'ESTIMATE of the somite counts: the eMouseAtlas table could not be read here',
        t: 'the mouse keeps its tail; it does not sink away'
      },
      estimate: true
    },
    human: {
      name: 'human', latin: 'Homo sapiens', clockUnit: 'day', clockMax: 60,
      src: 'Carnegie stages, days read here (CS10 about 28 d, pharyngeal arches 1 and 2; CS12 ' +
        'about 30 d, upper limb buds; CS13 about 32 d; CS15 about 36 d, early hand plate; CS21 ' +
        'about 51 d, digital rays; CS22 about 53 d, separated digits; CS23 about 56 d)',
      srcGap: 'no reachable table gave Carnegie SIZES or somite counts; both are ESTIMATES. The ' +
        'eLife paper on human tail development would not open, so nothing about the tail is ' +
        'quoted from it.',
      finalSomites: 38, finalSomites_estimate: true,
      rows: [
        [23.0, 'CS 8, the first somites', 1.4, 4, 'b', true],
        [25.0, 'CS 9, three somite pairs', 1.8, 3, 'b', true],
        [28.0, 'CS 10, the first two throat folds', 2.5, 10, 'bf', true],
        [30.0, 'CS 12, the upper limb buds', 3.5, 24, 'tbfl', true],
        [32.0, 'CS 13, thirty somite pairs', 4.5, 30, 'tbfl', true],
        [33.0, 'CS 14', 5.5, 34, 'tbfl', true],
        [36.0, 'CS 15, an early hand plate', 7.5, 38, 'tbfl', true],
        [41.0, 'CS 17', 12.0, 38, 'tfl', false],
        [51.0, 'CS 21, digital rays', 22.0, 38, 'tfld', false],
        [56.0, 'CS 23, hands and feet turned in', 30.0, 38, 'ld', false],
        [60.0, 'past CS 23: the tail has sunk away', 33.0, 38, 'ldh', false]
      ],
      notes: {
        t: 'a human embryo has a tail, and it sinks away: the LAST row above is where it is gone. ' +
          'The exact day is an ESTIMATE (the eLife paper that measures it would not open here).',
        f: 'Carnegie stage 10: "pharyngeal arches #1 and #2". The same fold becomes part of the ' +
          'jaw and the ear; a human embryo never has gills.',
        b: 'ESTIMATE of the somite counts except CS13, where thirty pairs is the standard mark',
        h: 'hair comes long after the last row here'
      },
      estimate: true,
      care: 'drawn from photographs or a museum model, plain and calm: the anatomy and nothing else'
    }
  };
  var EMBRYO_KEYS = ['fish', 'chick', 'mouse', 'human'];
  var PIN_NAMES = {
    t: 'a tail', f: 'throat folds', b: 'blocks along the back', l: 'limb buds',
    h: 'hair or feathers', d: 'separate fingers or toes'
  };
  var PINS = ['t', 'f', 'b', 'l'];        // the four the bench offers

  var EMBRYOS = {};
  EMBRYO_KEYS.forEach(function (k) {
    var s = EMBRYO_ROWS[k];
    EMBRYOS[k] = {
      key: k, name: s.name, latin: s.latin, clockUnit: s.clockUnit, clockMax: s.clockMax,
      src: s.src, srcGap: s.srcGap || null, notes: s.notes,
      finalSomites: s.finalSomites, estimate: !!s.estimate, care: s.care || null,
      rows: s.rows.map(function (r) {
        return {
          day: r[0], stage: r[1], lengthMm: r[2], somites: r[3],
          features: r[4], earlyEnough: r[5],
          has: (function (f) { var o = {}; for (var i = 0; i < f.length; i++) o[f.charAt(i)] = true; return o; })(r[4])
        };
      })
    };
  });

  /* atDay(key, day) — the row whose clock setting the student has landed on.
   * The clock steps between rows; the lab says so. O(11): per-frame safe. */
  function atDay(key, day) {
    var E = EMBRYOS[key];
    if (!E) throw new Error('no such embryo: ' + key);
    var d = clamp(day, 0, E.clockMax), i, row = null;
    for (i = 0; i < E.rows.length; i++) if (E.rows[i].day <= d) row = E.rows[i];
    if (!row) {
      return {
        key: key, name: E.name, day: d, stage: 'a disc or a ball of cells', lengthMm: null,
        somites: 0, has: {}, features: '', nothingYet: true,
        says: 'nothing yet: no blocks, no folds, no tail'
      };
    }
    return {
      key: key, name: E.name, day: d, stage: row.stage, lengthMm: row.lengthMm,
      somites: row.somites, has: row.has, features: row.features, nothingYet: false,
      rowDay: row.day, says: row.stage
    };
  }
  /* sharedAt(days) — the pins that go on ALL FOUR at these clock settings.
   * days = { fish: 1, chick: 3, mouse: 10, human: 28 }                      */
  function sharedAt(days) {
    var d = days || {}, at = {}, i, p, all = [], none = [];
    EMBRYO_KEYS.forEach(function (k) { at[k] = atDay(k, d[k] === undefined ? 0 : d[k]); });
    for (i = 0; i < PINS.length; i++) {
      p = PINS[i];
      var n = 0;
      EMBRYO_KEYS.forEach(function (k) { if (at[k].has[p]) n++; });
      if (n === 4) all.push(p); else if (n === 0) none.push(p);
    }
    // the two the Predict offers as wrong answers
    var hairOnAny = 0, fingersOnAny = 0;
    EMBRYO_KEYS.forEach(function (k) {
      if (at[k].has.h) hairOnAny++;
      if (at[k].has.d) fingersOnAny++;
    });
    return {
      days: d, at: at, shared: all, sharedNames: all.map(function (p) { return PIN_NAMES[p]; }),
      sharedCount: all.length, onNone: none,
      hairOnAny: hairOnAny, fingersOnAny: fingersOnAny,
      allFourShowHair: hairOnAny === 4, allFourShowFingers: fingersOnAny === 4,
      nothingInCommon: all.length === 0,
      onlyDiscs: EMBRYO_KEYS.filter(function (k) { return at[k].nothingYet; }).length,
      says: all.length === 0 ? 'nothing in common at these settings'
        : 'all four show ' + all.map(function (p) { return PIN_NAMES[p]; }).join(', ')
    };
  }
  /* bestMatch() — the model's own answer, not the sheet's. For every row of
   * every dish it asks: at these four settings, how many of the four pins go
   * on all four? The first (earliest) setting that shares the most wins.
   * 11 x 12 x 10 x 11 = 14,520 combinations of four rows, each a cheap test:
   * about 15 ms once, and the result is cached. Never call it per frame.   */
  var _bestMatch = null;
  function bestMatch() {
    if (_bestMatch) return _bestMatch;
    var best = null, i, j, k, m;
    var F = EMBRYOS.fish.rows, C = EMBRYOS.chick.rows, M = EMBRYOS.mouse.rows, H = EMBRYOS.human.rows;
    for (i = 0; i < F.length; i++) for (j = 0; j < C.length; j++)
      for (k = 0; k < M.length; k++) for (m = 0; m < H.length; m++) {
        var n = 0, p, q;
        for (q = 0; q < PINS.length; q++) {
          p = PINS[q];
          if (F[i].has[p] && C[j].has[p] && M[k].has[p] && H[m].has[p]) n++;
        }
        // prefer the EARLIEST set of settings among those that share the most
        var spread = F[i].day + C[j].day + M[k].day + H[m].day;
        if (!best || n > best.count || (n === best.count && spread < best.spread)) {
          best = {
            count: n, spread: spread,
            days: { fish: F[i].day, chick: C[j].day, mouse: M[k].day, human: H[m].day },
            stages: { fish: F[i].stage, chick: C[j].stage, mouse: M[k].stage, human: H[m].stage }
          };
        }
      }
    var s = sharedAt(best.days);
    _bestMatch = {
      days: best.days, stages: best.stages, shared: s.shared, sharedNames: s.sharedNames,
      sharedCount: best.count,
      sheetSays: { fish: 1, chick: 3, mouse: 10, human: 28 },
      sheetShares: sharedAt({ fish: 1, chick: 3, mouse: 10, human: 28 }).shared,
      note: '"most alike" is the student\'s judgement, not a measured score; this is the model\'s ' +
        'own earliest setting at which the most pins go on all four'
    };
    return _bestMatch;
  }
  /* The Problem: "how many times slower is the human than the chick?" */
  function clockRatio(a, b, days) {
    var d = days || bestMatch().days;
    return { of: a, over: b, dayA: d[a], dayB: d[b], times: d[a] / d[b] };
  }
  /* true size against same length, for the "Size" control. */
  function sizeBar(days) {
    var d = days || bestMatch().days;
    return EMBRYO_KEYS.map(function (k) {
      var r = atDay(k, d[k]);
      return {
        key: k, name: r.name, day: d[k], lengthMm: r.lengthMm, stage: r.stage,
        // the fish lengths are Kimmel's own; the mouse and human ones are the lab's;
        // no chick length table was reachable at all, so the chick has none
        lengthPublished: k === 'fish' && r.lengthMm !== null,
        lengthEstimate: (k === 'mouse' || k === 'human') && r.lengthMm !== null,
        lengthMissing: r.lengthMm === null
      };
    });
  }
  var HAECKEL = {
    what: 'the old textbook drawings (Haeckel, 1874) made embryos look more alike than they are',
    shown: 'Richardson and co-workers, 1997, photographed the real embryos and showed the drawings wrong',
    rule: 'ours must be drawn from photographs, one at a time, WITH their real differences: ' +
      'the chick\'s huge eye, the fish\'s yolk',
    neverSay: 'we do not go through a fish stage or a reptile stage; a human embryo never has gills'
  };

  // =============================================================== part 5
  /* THE BRASS TREES.
   *
   * Nothing here is a measurement: the whole set-up is a COMPUTATION, and every
   * number below is reproduced by this file and checked in test-3.mjs. The
   * scores are the teacher's reading of seven trays and are the lab's own
   * data, not a published matrix; the lab says so. What IS standard is the
   * method (Fitch parsimony: for each feature, the fewest changes that explain
   * the scores on that tree, added up) and the count of trees: the number of
   * rooted trees on 6 taxa is (2n-3)!! = 9!! = 945, which is also the number
   * of unrooted trees on all 7.                                            */
  var TAXA = ['shark', 'salmon', 'frog', 'lizard', 'pigeon', 'bat', 'human'];
  var INGROUP = ['salmon', 'frog', 'lizard', 'pigeon', 'bat', 'human'];
  var FEATURES = [
    { key: 'bone', name: 'bony skeleton', scores: '0111111' },
    { key: 'digits', name: 'limbs with fingers or toes', scores: '0011111' },
    { key: 'amnion', name: 'young grows in its own bag of water', scores: '0001111' },
    { key: 'hair', name: 'hair', scores: '0000011' },
    { key: 'feathers', name: 'feathers', scores: '0000100' },
    { key: 'earbones', name: 'three tiny ear bones', scores: '0000011' },
    { key: 'milk', name: 'milk', scores: '0000011' },
    { key: 'wings', name: 'wings', scores: '0000110' },
    { key: 'warm', name: 'warm body', scores: '0000111' },
    { key: 'skullholes', name: 'two holes in the skull behind the eye', scores: '0001100' },
    { key: 'legscales', name: 'hard scales on the legs', scores: '0001100' }
  ];
  var FEATURE_KEYS = FEATURES.map(function (f) { return f.key; });
  var TRAY_CARDS = {
    skullholes: 'the pigeon\'s two holes have merged with the eye socket and other openings; ' +
      'they are scored yes because the bird skull is built from that plan',
    feathers: 'feathers are scored on the pigeon alone',
    wings: 'a wing here means a front limb that carries a flying surface',
    warm: 'warm body means the animal makes and holds its own heat'
  };
  var TREE_RULES = {
    method: 'Fitch parsimony: for each feature, the fewest changes that explain the scores on ' +
      'that tree; add them up; do it for every tree with the shark at the root',
    equalWeight: 'every change counts the same; real studies use thousands of features and DNA',
    noAncestors: 'lizard and pigeon are cousins, not parent and child: no living animal on this ' +
      'tree is the ancestor of another',
    treeCount: 'rooted trees on 6 taxa = (2n-3)!! = 9!! = 945'
  };

  // ---- tree shapes. Leaves are indexes into INGROUP. Built once, then frozen.
  function _grow(labels) {
    if (labels.length === 1) return [labels[0]];
    var rest = _grow(labels.slice(1)), first = labels[0], out = [], i, j;
    for (i = 0; i < rest.length; i++) {
      var spots = _spots(rest[i]);
      for (j = 0; j < spots.length; j++) out.push(_graft(rest[i], spots[j], first));
    }
    return out;
  }
  function _spots(t, path) {
    var p = path || [], out = [p], i, j, sub;
    if (typeof t !== 'number') {
      for (i = 0; i < t.length; i++) {
        sub = _spots(t[i], p.concat([i]));
        for (j = 0; j < sub.length; j++) out.push(sub[j]);
      }
    }
    return out;
  }
  function _graft(t, path, leaf) {
    if (!path.length) return [t, leaf];
    var i = path[0], out = [], j;
    for (j = 0; j < t.length; j++) out.push(j === i ? _graft(t[j], path.slice(1), leaf) : t[j]);
    return out;
  }
  var _trees = null;
  function trees() {
    if (!_trees) {
      var ids = [], i;
      for (i = 0; i < INGROUP.length; i++) ids.push(i);
      _trees = _grow(ids);
    }
    return _trees;
  }
  function newick(t) {
    if (typeof t === 'number') return INGROUP[t];
    var parts = [], i;
    for (i = 0; i < t.length; i++) parts.push(newick(t[i]));
    parts.sort();
    return '(' + parts.join(',') + ')';
  }
  function treeIndex(nwk) {
    var T = trees(), i;
    for (i = 0; i < T.length; i++) if (newick(T[i]) === nwk) return i;
    return -1;
  }
  /* Is a beside b on this tree? (Are they each other's only neighbour?) */
  function areSisters(t, a, b) {
    if (typeof t === 'number') return false;
    var kids = [], i;
    for (i = 0; i < t.length; i++) kids.push(newick(t[i]));
    if (kids.length === 2 && ((kids[0] === a && kids[1] === b) || (kids[0] === b && kids[1] === a))) return true;
    for (i = 0; i < t.length; i++) if (typeof t[i] !== 'number' && areSisters(t[i], a, b)) return true;
    return false;
  }
  /* Who sits beside this animal? null if its neighbour is a group, not one animal. */
  function neighbourOf(t, who) {
    if (typeof t === 'number') return null;
    var i, kids = [];
    for (i = 0; i < t.length; i++) kids.push(newick(t[i]));
    if (kids.length === 2) {
      if (kids[0] === who) return typeof t[1] === 'number' ? kids[1] : null;
      if (kids[1] === who) return typeof t[0] === 'number' ? kids[0] : null;
    }
    for (i = 0; i < t.length; i++) {
      if (typeof t[i] !== 'number') { var r = neighbourOf(t[i], who); if (r) return r; }
    }
    return null;
  }

  // ---- scoring. states are bit masks: 1 = {no}, 2 = {yes}, 3 = {no, yes}
  function _states(scoreString) {
    var m = {}, i;
    for (i = 0; i < TAXA.length; i++) m[TAXA[i]] = scoreString.charAt(i) === '1' ? 2 : 1;
    return m;
  }
  /* Fitch up-pass: intersect the children; if nothing is shared, take the
   * union and count one change. */
  function fitchUp(t, st, box) {
    if (typeof t === 'number') return st[INGROUP[t]];
    var sets = [], i, inter;
    for (i = 0; i < t.length; i++) sets.push(fitchUp(t[i], st, box));
    inter = sets[0];
    for (i = 1; i < sets.length; i++) inter = inter & sets[i];
    if (inter) return inter;
    var uni = 0;
    for (i = 0; i < sets.length; i++) uni = uni | sets[i];
    box.n++;
    return uni;
  }
  /* The cost of ONE feature on ONE tree, with the shark at the root. */
  function featureCost(t, scoreString) {
    var st = _states(scoreString), box = { n: 0 };
    var sharkSet = st.shark;
    var inSet = fitchUp(t, st, box);
    if (!(sharkSet & inSet)) box.n++;
    return box.n;
  }
  /* The counter on the bench. `scores` is optional: a map key -> score string
   * (so the student can change any score), and `only` an optional list of
   * feature keys (the "features counted, 0-11" control). Pure and cheap. */
  function treeCost(t, o) {
    o = o || {};
    var only = o.only || null, scores = o.scores || null, tot = 0, i, f, s;
    for (i = 0; i < FEATURES.length; i++) {
      f = FEATURES[i];
      if (only && only.indexOf(f.key) < 0) continue;
      s = (scores && scores[f.key]) || f.scores;
      tot += featureCost(t, s);
    }
    return tot;
  }
  /* Where the collars go. A down-pass picks one reading for every node, then a
   * collar goes on every branch whose two ends read differently. The number of
   * collars always equals the cost of that feature on that tree.            */
  function collars(t, featureKey, o) {
    o = o || {};
    var f = null, i;
    for (i = 0; i < FEATURES.length; i++) if (FEATURES[i].key === featureKey) f = FEATURES[i];
    if (!f) throw new Error('no such feature: ' + featureKey);
    var s = (o.scores && o.scores[featureKey]) || f.scores;
    var st = _states(s);
    // up pass, keeping each node's set
    var nodes = [];
    function up(node, parentId) {
      var id = nodes.length;
      nodes.push({ id: id, parent: parentId, kids: [], set: 0, leaf: typeof node === 'number',
        name: typeof node === 'number' ? INGROUP[node] : null, state: 0 });
      if (typeof node === 'number') { nodes[id].set = st[INGROUP[node]]; return id; }
      var kid, j, inter = -1, uni = 0;
      for (j = 0; j < node.length; j++) {
        kid = up(node[j], id);
        nodes[id].kids.push(kid);
        inter = inter < 0 ? nodes[kid].set : (inter & nodes[kid].set);
        uni = uni | nodes[kid].set;
      }
      nodes[id].set = inter ? inter : uni;
      return id;
    }
    var rootId = nodes.length;
    nodes.push({ id: rootId, parent: null, kids: [], set: 0, leaf: false, name: null, state: 0 });
    var sharkId = nodes.length;
    nodes.push({ id: sharkId, parent: rootId, kids: [], set: st.shark, leaf: true, name: 'shark', state: 0 });
    var inId = up(t, rootId);
    nodes[rootId].kids = [sharkId, inId];
    var ri = nodes[sharkId].set & nodes[inId].set;
    nodes[rootId].set = ri ? ri : (nodes[sharkId].set | nodes[inId].set);
    // down pass
    nodes[rootId].state = (nodes[rootId].set & 1) ? 1 : 2;     // prefer "no" at the root
    var order = [rootId], q, n, c, j2;
    while (order.length) {
      q = order.shift(); n = nodes[q];
      for (j2 = 0; j2 < n.kids.length; j2++) {
        c = nodes[n.kids[j2]];
        c.state = (c.set & n.state) ? n.state : ((c.set & 1) ? 1 : 2);
        order.push(c.id);
      }
    }
    var out = [];
    for (i = 0; i < nodes.length; i++) {
      n = nodes[i];
      if (n.parent === null) continue;
      if (nodes[n.parent].state !== n.state) {
        out.push({
          onBranchTo: n.name || ('a group of ' + _leavesUnder(nodes, n.id).join(' and ')),
          leaves: n.name ? [n.name] : _leavesUnder(nodes, n.id),
          from: nodes[n.parent].state === 2 ? 'yes' : 'no',
          to: n.state === 2 ? 'yes' : 'no'
        });
      }
    }
    return { feature: featureKey, name: f.name, scores: s, collars: out, count: out.length };
  }
  function _leavesUnder(nodes, id) {
    var out = [], stack = [id], n, i;
    while (stack.length) {
      n = nodes[stack.pop()];
      if (n.leaf) out.push(n.name);
      else for (i = 0; i < n.kids.length; i++) stack.push(n.kids[i]);
    }
    return out.sort();
  }

  /* "TRY THEM ALL". 945 trees, every one scored. About 10 ms, and the answer
   * is cached on the settings that asked for it. Never per frame.          */
  var _searchCache = {};
  function searchAll(o) {
    o = o || {};
    var only = o.only || FEATURE_KEYS;
    var scores = o.scores || {};
    var sig = only.slice().sort().join(',') + '|' +
      FEATURE_KEYS.map(function (k) { return scores[k] || ''; }).join(',');
    if (_searchCache[sig]) return _searchCache[sig];
    var T = trees(), costs = new Array(T.length), i, best = Infinity, worst = -Infinity, dist = {};
    for (i = 0; i < T.length; i++) {
      costs[i] = treeCost(T[i], { only: only, scores: scores });
      if (costs[i] < best) best = costs[i];
      if (costs[i] > worst) worst = costs[i];
      dist[costs[i]] = (dist[costs[i]] || 0) + 1;
    }
    var bestAt = [], nextBest = Infinity;
    for (i = 0; i < T.length; i++) {
      if (costs[i] === best) bestAt.push(i);
      else if (costs[i] < nextBest) nextBest = costs[i];
    }
    var r = {
      trees: T.length, featuresCounted: only.length, best: best, worst: worst,
      bestCount: bestAt.length, bestIndexes: bestAt,
      bestNewick: bestAt.map(function (i2) { return newick(T[i2]); }),
      unique: bestAt.length === 1,
      nextBest: nextBest === Infinity ? null : nextBest,
      nextBestCount: nextBest === Infinity ? 0 : dist[nextBest],
      distribution: dist, costs: costs,
      nothingCanBeSaid: only.length === 0
    };
    _searchCache[sig] = r;
    return r;
  }
  /* The Predict: who sits beside the bat on the cheapest tree? */
  function besideOnBest(who, o) {
    var r = searchAll(o), T = trees(), set = {}, i, n;
    if (r.nothingCanBeSaid) return { who: who, answer: null, ties: r.trees,
      says: 'no features: all 945 trees cost 0 and nothing can be said' };
    for (i = 0; i < r.bestIndexes.length; i++) {
      n = neighbourOf(T[r.bestIndexes[i]], who);
      set[n === null ? '(a group)' : n] = true;
    }
    var keys = [];
    for (var k in set) if (set.hasOwnProperty(k)) keys.push(k);
    return {
      who: who, ties: r.bestCount, best: r.best,
      answer: keys.length === 1 && keys[0] !== '(a group)' ? keys[0] : null,
      candidates: keys.sort(),
      says: keys.length === 1 && keys[0] !== '(a group)'
        ? 'every best tree puts ' + keys[0] + ' beside the ' + who
        : 'it cannot be decided: the best trees disagree'
    };
  }
  /* The cheapest tree that puts two named animals side by side. */
  function cheapestWith(a, b, o) {
    var r = searchAll(o), T = trees(), best = null, i;
    for (i = 0; i < T.length; i++) {
      if (!areSisters(T[i], a, b)) continue;
      if (best === null || r.costs[i] < best.cost) best = { index: i, cost: r.costs[i], newick: newick(T[i]) };
    }
    if (!best) return null;
    var n = 0;
    for (i = 0; i < T.length; i++) if (areSisters(T[i], a, b)) n++;
    return { a: a, b: b, cost: best.cost, newick: best.newick, index: best.index, treesWithThisPair: n };
  }
  /* Feature by feature, what a tree costs — the Guided step reads this. */
  function breakdown(t, o) {
    o = o || {};
    var only = o.only || FEATURE_KEYS, out = [], i, f, s, c, tot = 0;
    for (i = 0; i < FEATURES.length; i++) {
      f = FEATURES[i];
      if (only.indexOf(f.key) < 0) continue;
      s = (o.scores && o.scores[f.key]) || f.scores;
      c = featureCost(t, s);
      tot += c;
      out.push({ key: f.key, name: f.name, scores: s, changes: c, twice: c > 1 });
    }
    return { total: tot, features: out, newick: newick(t) };
  }
  /* A WRONG SCORE. One box ticked the wrong way: what does the counter do?
   * There are 11 x 7 = 77 of them. `slip(featureKey, taxon)` reports one;
   * `allSlips()` walks all 77 and is the number the sheet quotes.          */
  function slipScores(featureKey, taxon) {
    var i, f = null, ti = TAXA.indexOf(taxon);
    for (i = 0; i < FEATURES.length; i++) if (FEATURES[i].key === featureKey) f = FEATURES[i];
    if (!f) throw new Error('no such feature: ' + featureKey);
    if (ti < 0) throw new Error('no such animal: ' + taxon);
    var s = f.scores.split('');
    s[ti] = s[ti] === '1' ? '0' : '1';
    var o = {};
    o[featureKey] = s.join('');
    return o;
  }
  function slip(featureKey, taxon) {
    var trueR = searchAll({});
    var trueIndex = trueR.bestIndexes[0];
    var scores = slipScores(featureKey, taxon);
    var r = searchAll({ scores: scores });
    var T = trees();
    var onTrue = treeCost(T[trueIndex], { scores: scores });
    return {
      feature: featureKey, animal: taxon, scores: scores[featureKey],
      best: r.best, bestCount: r.bestCount, bestNewick: r.bestNewick,
      trueTreeCosts: onTrue, wasBest: trueR.best,
      counterMoves: onTrue - trueR.best,
      trueTreeStillBest: onTrue === r.best,
      trueTreeStillOnlyBest: onTrue === r.best && r.bestCount === 1,
      says: onTrue === trueR.best
        ? 'the counter does not move: this slip is invisible to it'
        : 'the counter reads ' + onTrue + ' instead of ' + trueR.best,
      bench: 'look at the tray again'
    };
  }
  var _allSlips = null;
  function allSlips() {
    if (_allSlips) return _allSlips;
    var up = 0, same = 0, down = 0, lostUnique = 0, stillAmongBest = 0, list = [], i, j;
    for (i = 0; i < FEATURES.length; i++) {
      for (j = 0; j < TAXA.length; j++) {
        var s = slip(FEATURES[i].key, TAXA[j]);
        if (s.counterMoves > 0) up++; else if (s.counterMoves === 0) same++; else down++;
        if (!s.trueTreeStillOnlyBest) lostUnique++;
        if (s.trueTreeStillBest) stillAmongBest++;
        list.push(s);
      }
    }
    _allSlips = {
      slips: list.length, addOne: up, addNone: same, takeOne: -down ? down : 0,
      takeOneAway: down, noLongerTheOneTreeAlone: lostUnique,
      alwaysAmongTheBest: stillAmongBest === list.length,
      caught: up + down, missed: same,
      list: list,
      says: 'the counter shows most slips, not all; the lab says "look at the tray again", never "wrong"'
    };
    return _allSlips;
  }

  // =============================================================== export
  var M = {
    about: 'Grade 8 Unit F lab 3 — anatomy, embryos and the tree of life (all five set-ups)',
    pulledOn: PULLED_ON,
    // 1 — how a wing can be an arm
    LIMBS: LIMBS, ARM_PARTS: ARM_PARTS, PART_NAMES: PART_NAMES, REAL_NAMES: REAL_NAMES,
    HUMAN_ARM_BONES: HUMAN_ARM_BONES, STRETCH_MIN: STRETCH_MIN, STRETCH_MAX: STRETCH_MAX,
    limb: limb, limbKeys: limbKeys, boneCount: boneCount, longBonesToWrist: longBonesToWrist,
    seat: seat, seatMap: seatMap, stretch: stretch, fingerOverLowerArm: fingerOverLowerArm,
    proportions: proportions, neededFactors: neededFactors,
    // 2 — three wings and the hunt
    WINGS: WINGS, AIR_RHO: AIR_RHO, AIR_SRC: AIR_SRC, LIFT_SRC: LIFT_SRC, WIND_MAX: WIND_MAX,
    HUNT: HUNT, PART_AT: PART_AT,
    wing: wing, cut: cut, pins: pins, wherePart: wherePart, lift: lift, balance: balance,
    sliceAt: sliceAt,
    // 3 — the water tunnel and the bead strings
    TUNNEL: TUNNEL, BODIES: BODIES, MEASURED_FINENESS: MEASURED_FINENESS, INSIDE: INSIDE,
    BEAD_ORDER: BEAD_ORDER, BEAD_ROWS: BEAD_ROWS, BEAD_META: BEAD_META, BEAD_CAVEAT: BEAD_CAVEAT,
    drag: drag, dragCurve: dragCurve, frictionCf: frictionCf, settle: settle, bodyKeys: bodyKeys,
    beadRow: beadRow, beadDiff: beadDiff, beadMatrix: beadMatrix, closestTo: closestTo,
    // 4 — four embryos
    EMBRYOS: EMBRYOS, EMBRYO_KEYS: EMBRYO_KEYS, PINS: PINS, PIN_NAMES: PIN_NAMES,
    EMBRYO_DAY_NOTE: EMBRYO_DAY_NOTE, HAECKEL: HAECKEL,
    atDay: atDay, sharedAt: sharedAt, bestMatch: bestMatch, clockRatio: clockRatio, sizeBar: sizeBar,
    // 5 — the brass trees
    TAXA: TAXA, INGROUP: INGROUP, FEATURES: FEATURES, FEATURE_KEYS: FEATURE_KEYS,
    TRAY_CARDS: TRAY_CARDS, TREE_RULES: TREE_RULES,
    trees: trees, newick: newick, treeIndex: treeIndex, areSisters: areSisters,
    neighbourOf: neighbourOf, featureCost: featureCost, treeCost: treeCost, collars: collars,
    searchAll: searchAll, besideOnBest: besideOnBest, cheapestWith: cheapestWith,
    breakdown: breakdown, slip: slip, slipScores: slipScores, allSlips: allSlips,
    rng: rng
  };
  var w = (typeof window !== 'undefined' && window) ? window
    : (root.window = root.window || {});
  w.InsightLab = w.InsightLab || {};
  w.InsightLab.models = w.InsightLab.models || {};
  w.InsightLab.models.g8fAnatomy = M;
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
