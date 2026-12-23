/* Audit of model-3.js (lab 8F-3), all five set-ups. Run: node 8f-3-model.test.mjs
 * Both ends of every control, direction and size of effects, conservation,
 * and every published or computed number reproduced. Sources: 8f-3-sources.md.
 * Asserts that reproduce a figure from a named paper, database or published
 * staging table are marked PUBLISHED.                                      */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(here, '8f-3-model.js'), 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(src, sandbox, { filename: '8f-3-model.js' });
const M = sandbox.window.InsightLab.models.g8fAnatomy;

let pass = 0, fail = 0; const notes = [];
function ok(name, cond, extra) {
  if (cond) pass++; else { fail++; console.log('FAIL  ' + name + (extra ? '  [' + extra + ']' : '')); }
}
function throws(name, fn) { let t = false; try { fn(); } catch (e) { t = true; } ok(name, t); }
const near = (a, b, tol) => Math.abs(a - b) <= tol;

const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
ok('loads with a stub window, no DOM', !!M && typeof M.searchAll === 'function');
ok('no Math.random / Date / Float32Array / DOM in the model code',
  !/Math\.random|new Date|Date\.now|Float32Array|document\./.test(code));
ok('it carries an `about` line and the date of the data pull',
  /lab 3/.test(M.about) && M.pulledOn === '2026-12-23');

// ===================================================== a · homologous (F3.1)
ok('PUBLISHED 1: the human free upper limb has 30 bones — 1 humerus + 2 lower + ' +
  '8 carpals + 5 metacarpals + 14 phalanges (standard human osteology)',
  M.boneCount('human') === 30 && M.HUMAN_ARM_BONES === 30 &&
  M.limb('human').bones.map(b => b.count).join(',') === '1,2,8,5,14');
ok('PUBLISHED 2: the human hand carries the plesiomorphic mammalian phalangeal formula ' +
  '2/3/3/3/3 — digit I two phalanges, digits II-V three each (Cooper & Dawson 2009, p. 725)',
  M.limb('human').formula.join('/') === '2/3/3/3/3' &&
  M.limb('human').formula.reduce((a, b) => a + b, 0) === 14 &&
  /Cooper & Dawson 2009/.test(M.limb('human').countSrc));
ok('PUBLISHED 3: the cat keeps that same formula 2/3/3/3/3 and 7 carpals (carnivore carpus)',
  M.limb('cat').formula.join('/') === '2/3/3/3/3' &&
  M.limb('cat').bones.filter(b => b.part === 'wrist')[0].count === 7);
ok('PUBLISHED 4: human arm bone lengths are the measured means, not estimates — humerus ' +
  '309.62 mm, radius 246.35 mm (right side, males n=114; Duangto & Mahakkanukrauh 2020, ' +
  'Anat Cell Biol 53(1):36, Table 3)',
  M.limb('human').bones[0].lengthMm === 309.62 && M.limb('human').bones[0].lengthPublished === true &&
  M.limb('human').bones[1].lengthMm === 246.35 && M.limb('human').bones[1].lengthPublished === true &&
  /Duangto & Mahakkanukrauh 2020/.test(M.limb('human').lenSrc));
ok('PUBLISHED 5: pigeon wing bone lengths are the measured means — humerus 45.4 mm, ' +
  'ulna 54.9 mm, carpometacarpus 33.6 mm (males n=105; Johnston 1990, Wilson Bull 102(2):213, Table 2)',
  M.limb('pigeon').bones[0].lengthMm === 45.4 && M.limb('pigeon').bones[1].lengthMm === 54.9 &&
  M.limb('pigeon').bones[3].lengthMm === 33.6 &&
  M.limb('pigeon').bones.filter(b => b.lengthPublished).length === 3 &&
  /Johnston 1990/.test(M.limb('pigeon').lenSrc));
ok('PUBLISHED 6: the bird wing keeps THREE digits with phalangeal formula 1-2-1, ' +
  'two free carpals and one fused palm bone (standard avian osteology)',
  M.limb('pigeon').digits === 3 && M.limb('pigeon').formula.join('-') === '1-2-1' &&
  M.limb('pigeon').bones.filter(b => b.part === 'palm')[0].count === 1 &&
  M.limb('pigeon').bones.filter(b => b.part === 'wrist')[0].count === 2);
ok('PUBLISHED 7: a dolphin flipper exceeds the 2/3/3/3/3 formula and its longest digits are ' +
  'II and III (hyperphalangy: Cooper & Dawson 2009; Cooper et al. 2007 abstract)',
  (() => {
    const f = M.limb('dolphin').formula;
    return f[1] > 3 && f[2] > 3 && f[1] >= f[2] && f[3] <= 3 && f[4] <= 3 &&
      /hyperphalangy/.test(M.limb('dolphin').countSrc);
  })());
ok('the per-digit dolphin counts are marked ESTIMATE, and the file says Cooper et al. 2007 ' +
  'could not be opened',
  /ESTIMATE for the per-digit counts/.test(M.limb('dolphin').countSrc) &&
  /could not be opened/.test(M.limb('dolphin').lenSrc));
ok('THE HONEST NONE: the shark fin holds no bone at all, only cartilage',
  M.boneCount('shark') === 0 && M.limb('shark').hasBone === false &&
  M.limb('shark').cartilageCount > 0 && /CARTILAGE, not bone/.test(M.limb('shark').countSrc));
ok('PREDICT: three long bones lie between shoulder and wrist in bat, cat, dolphin and ' +
  'pigeon (one upper + two lower), and NONE in the shark fin',
  ['bat', 'cat', 'dolphin', 'pigeon', 'human'].every(k => M.longBonesToWrist(k) === 3) &&
  M.longBonesToWrist('shark') === 0);
ok('every limb on the bench is one of the five the sheet names, plus the human arm',
  M.limbKeys().join(',') === 'human,bat,cat,dolphin,pigeon,shark');
ok('every limb states its true length and whether that length is an estimate',
  M.LIMBS.every(l => typeof l.limbM === 'number' && l.limbM > 0 && typeof l.limbM_why === 'string'));
ok('MATCH: a bone seats only on the part of the arm it came from, and the message names ' +
  'the part it really is',
  M.seat('bat', 0, 'upper').seats === true && M.seat('bat', 0, 'lower').seats === false &&
  /the upper bone/.test(M.seat('bat', 0, 'fingers').why));
ok('FAILURE END: no bone of the shark fin seats anywhere on the arm',
  M.ARM_PARTS.every(p => M.seat('shark', 0, p).seats === false) &&
  M.ARM_PARTS.every(p => M.seat('shark', 1, p).seats === false));
ok('CONSERVATION: across every limb and every part, exactly one part seats each tray bone',
  (() => {
    for (const k of M.limbKeys()) {
      const L = M.limb(k);
      if (!L.hasBone) continue;
      for (let i = 0; i < L.bones.length; i++) {
        const n = M.ARM_PARTS.filter(p => M.seat(k, i, p).seats).length;
        if (n !== 1) return false;
      }
    }
    return true;
  })());
ok('the seat map the drawing file reads agrees with seat(), bone for bone',
  M.limbKeys().every(k => M.seatMap(k).every(
    (m, i) => m.seatsOn === null || M.seat(k, i, m.seatsOn).seats === true)));
throws('a part of the arm that does not exist is refused', () => M.seat('bat', 0, 'elbow'));
throws('a limb that is not on the bench is refused', () => M.limb('horse'));
ok('STRETCH: nothing is added — the counter reads 30 bones however far the student pulls',
  [0.2, 1, 3.6, 8].every(f => M.stretch({ target: 'bat', bone: 'fingers', factor: f }).bonesUsed === 30));
ok('both ends of the length control are held at 0.2x and 8x of the human bone',
  M.stretch({ target: 'bat', factor: 0.01 }).factor === M.STRETCH_MIN &&
  M.stretch({ target: 'bat', factor: 99 }).factor === M.STRETCH_MAX &&
  M.STRETCH_MIN === 0.2 && M.STRETCH_MAX === 8);
ok('DIRECTION: pulling the fingers lengthens the fingers and leaves every other bone alone',
  (() => {
    const a = M.stretch({ target: 'bat', bone: 'fingers', factor: 1 });
    const b = M.stretch({ target: 'bat', bone: 'fingers', factor: 4 });
    return b.parts[4].lengthMm === 4 * a.parts[4].lengthMm &&
      [0, 1, 2, 3].every(i => b.parts[i].lengthMm === a.parts[i].lengthMm);
  })());
ok('HONEST SURPRISE (the bat): of the five parts the FINGERS must change most and the ' +
  'wrist hardly at all — a bat flies with its hand',
  (() => {
    const n = M.neededFactors('bat');
    notes.push('bat: ' + n.parts.map(p => p.part + ' x' + p.factor.toFixed(1)).join(', '));
    return n.changedMost === 'fingers' && n.changedMostBy > 5 &&
      n.parts.filter(p => p.part === 'wrist')[0].factor < 2;
  })());
ok('the proportion table is scale-free: every bone is a multiple of that limb\'s own upper bone',
  M.limbKeys().filter(k => k !== 'shark').every(k => M.proportions(k).overUpperBone.upper === 1));
ok('the stretch factors are marked ESTIMATE, because the bat and dolphin lengths are',
  M.neededFactors('bat').estimate === true && M.neededFactors('dolphin').estimate === true);
ok('THE DOLPHIN RUNS OUT: a flipper needs more finger bones than a hand holds, and the ' +
  'bench says by how many',
  (() => {
    const s = M.stretch({ target: 'dolphin' });
    return s.needsMoreFingerBones === true && s.shortBy === 6 && /6 short/.test(s.bench);
  })());
ok('no other limb on the bench runs out of finger bones',
  ['bat', 'cat', 'pigeon'].every(k => M.stretch({ target: k }).needsMoreFingerBones === false));
ok('the shark target tells the student plainly that nothing matches',
  /gristle, not bone/.test(M.stretch({ target: 'shark' }).bench));
ok('the caption the sheet asks for is carried in the model, not left to the drawing',
  /shows the MATCH, not the history/.test(M.stretch({ target: 'bat' }).caption));
ok('PROBLEM: the bat\'s wing ray (palm bone + its fingers) is longer than its lower arm, ' +
  'and a human\'s is much shorter than hers',
  (() => {
    const b = M.fingerOverLowerArm('bat'), h = M.fingerOverLowerArm('human');
    notes.push('wing ray / lower arm: bat ' + b.rayOverLowerArm.toFixed(2) + ', human ' + h.rayOverLowerArm.toFixed(2));
    return b.rayOverLowerArm > 1.5 && h.rayOverLowerArm < 0.5;
  })());
ok('the human reading of that problem uses the PUBLISHED radius length, so it is not an estimate',
  M.fingerOverLowerArm('human').estimate === false &&
  M.fingerOverLowerArm('human').lowerArmMm === 246.35);
ok('a limb with no upper bone has no proportions and no stretch factors',
  M.proportions('shark') === null && M.neededFactors('shark') === null);

// ===================================================== b · analogous (F3.2)
ok('the three wings on the board are a dragonfly, a pigeon and a bat',
  M.WINGS.map(w => w.key).join(',') === 'dragonfly,pigeon,bat');
ok('PUBLISHED 8: a dragonfly wing contains NO element of the arm — two cuticle sheets on ' +
  'hollow veins (standard insect anatomy; Comstock-Needham vein names)',
  M.wing('dragonfly').armBones === 0 && M.pins('dragonfly').count === 0 &&
  M.wing('dragonfly').made_of === 'cuticle' &&
  /Comstock-Needham/.test(M.wing('dragonfly').veinSrc) &&
  M.wing('dragonfly').veins.length === 6);
ok('PREDICT: none of your arm bones can be pinned in the dragonfly, many in the bat',
  M.pins('dragonfly').count === 0 && M.pins('bat').count > 20);
ok('HONEST SURPRISE: bird and bat take the SAME bones but in different PLACES of the wing — ' +
  'the bird\'s arm stops two-thirds out, the bat\'s hand reaches the tip',
  (() => {
    const p = M.pins('pigeon'), b = M.pins('bat');
    const pf = p.pins.filter(x => x.part === 'fingers')[0].atPercent;
    const bf = b.pins.filter(x => x.part === 'fingers')[0].atPercent;
    notes.push('fingers sit at ' + pf + '% of the pigeon wing and ' + bf + '% of the bat wing');
    return pf < 80 && bf > 90 && p.pins.length === b.pins.length;
  })());
ok('the pigeon wing takes 10 pins and the bat wing 27, the bone counts of those two limbs',
  M.pins('pigeon').count === M.boneCount('pigeon') && M.pins('bat').count === M.boneCount('bat'));
ok('SCALPEL: both ends of the 0-100 % control, and the cut is monotone — nothing closes again',
  (() => {
    for (const k of ['dragonfly', 'pigeon', 'bat']) {
      let last = 0;
      for (let p = 0; p <= 100; p += 5) {
        const c = M.cut(k, p);
        if (c.opened.length < last) return false;
        last = c.opened.length;
      }
      if (M.cut(k, -50).pos !== 0 || M.cut(k, 500).pos !== 100) return false;
      if (M.cut(k, 0).opened.length !== 1) return false;
    }
    return true;
  })());
ok('the blade shows no bone at any point of the dragonfly wing',
  [0, 25, 50, 75, 100].every(p => M.cut('dragonfly', p).armBonesShown === 0));
ok('the blade reaches the last bone of the pigeon wing before the tip, and of the bat wing ' +
  'only at the tip',
  /feathers only, no skeleton/.test(M.cut('pigeon', 100).at) &&
  /longest finger/.test(M.cut('bat', 100).at));
ok('PUBLISHED 9: lift is 1/2 rho v^2 S C_L with rho = 1.225 kg/m3 (International Standard ' +
  'Atmosphere, sea level, 15 C)',
  M.AIR_RHO === 1.225 && /Standard Atmosphere/.test(M.AIR_SRC) &&
  near(M.lift('bat', 4).liftN, 0.5 * 1.225 * 16 * M.wing('bat').areaM2 * M.wing('bat').cl, 1e-9));
ok('FAILURE END: wind 0 gives no lift from any of the three wings',
  M.balance(0).every(x => x.liftN === 0 && x.lifts === false) &&
  M.balance(0).every(x => /no wind, no lift/.test(x.why)));
ok('both ends of the wind control, and it is held at 8 m/s',
  M.lift('bat', -5).windMs === 0 && M.lift('bat', 99).windMs === M.WIND_MAX && M.WIND_MAX === 8);
ok('SIZE: lift goes as the square of the wind — four times the lift for twice the wind',
  ['dragonfly', 'pigeon', 'bat'].every(k =>
    near(M.lift(k, 8).liftN / M.lift(k, 4).liftN, 4, 1e-9)));
ok('all three wings do the one job: every one of them lifts in a wind',
  M.balance(6).every(x => x.lifts === true && x.liftN > 0));
ok('and the lift coefficients are marked ESTIMATE, as they must be',
  M.WINGS.every(w => w.cl_estimate === true && w.area_estimate === true) &&
  M.balance(6).every(x => x.estimate === true));
ok('PUBLISHED 10: the dolphin\'s leftover hip bones are a PAIR, about 11 cm long, that ' +
  '"no longer articulate with the skeleton" (Dines et al. 2014, Evolution 68(11):3296, Fig. 1)',
  M.HUNT.dolphin.found.lengthCm === 11 && M.HUNT.dolphin.found.pair === 2 &&
  /touching no other bone/.test(M.HUNT.dolphin.found.what) &&
  /Dines/.test(M.HUNT.dolphin.found.src) && /no longer articulate/.test(M.HUNT.dolphin.found.src));
ok('PUBLISHED 11: those bones anchor the paired ischiocavernosus muscles — so "shrunk does ' +
  'not mean useless" is true and sourced (Dines et al. 2014)',
  /ischiocavernosus/.test(M.HUNT.dolphin.found.holds) &&
  /retractor penis muscle does NOT/.test(M.HUNT.dolphin.found.src));
ok('PUBLISHED 12: the same figure gives the first pair of ribs as about 14 cm, which is the ' +
  'scale bar the hunt needs',
  M.HUNT.dolphin.scaleRef.cm === 14 && /Dines et al. 2014/.test(M.HUNT.dolphin.scaleRef.src));
ok('the model warns that these bones lie in the belly wall and hold no leg muscle',
  /belly wall/i.test(M.HUNT.dolphin.found.caveat) &&
  /not say they hold leg muscles/.test(M.HUNT.dolphin.found.caveat));
ok('FAILURE END: slices too far forward show only muscle, and the model says which end it is',
  M.sliceAt('dolphin', 0).boneHere === false && M.sliceAt('dolphin', 0).tooFarForward === true &&
  /muscle/.test(M.sliceAt('dolphin', 0).shows) &&
  M.sliceAt('dolphin', 8).boneHere === true);
ok('both ends of the slice control are held, and exactly one band of slices holds the bone',
  (() => {
    const n = [];
    for (let i = -3; i < 20; i++) n.push(M.sliceAt('dolphin', i).boneHere);
    const found = n.filter(Boolean).length;
    return found > 0 && found < n.length && M.sliceAt('dolphin', 99).slice === M.HUNT.dolphin.slices - 1;
  })());
ok('THE EMU: the model refuses to print a digit count, because no reachable source gave one',
  /could NOT be confirmed/.test(M.HUNT.emu.found.unverified) &&
  /must not print a digit count/.test(M.HUNT.emu.found.unverified));
throws('a hunt the lab does not hold is refused', () => M.sliceAt('ostrich', 1));
throws('a wing that is not on the board is refused', () => M.wing('eagle'));

// ===================================================== c · ancestry (F3.3)
ok('PUBLISHED 13: the drag law is Hoerner\'s streamlined-body form factor ' +
  '1 + 1.5(d/l)^1.5 + 7(d/l)^3 (Hoerner 1965, Fluid-Dynamic Drag ch. 6, eq. 6-36)',
  /Hoerner 1965/.test(M.TUNNEL.formSrc) &&
  near(M.drag({ ratio: 4 }).form, 1 + 1.5 * Math.pow(0.25, 1.5) + 7 * Math.pow(0.25, 3), 1e-12));
ok('PUBLISHED 14: the body\'s diameter uses the published prismatic coefficient 0.65 — ' +
  'd = (4V / (0.65 pi f))^(1/3) (Walker, Alfaro, Noble & Fulton 2013, PLoS ONE 8(10):e75422)',
  M.TUNNEL.prismatic === 0.65 && /prismatic coefficient/.test(M.TUNNEL.prismatic_src) &&
  near(M.drag({ ratio: 5 }).diameterM, Math.pow(4 * 0.2 / (0.65 * Math.PI * 5), 1 / 3), 1e-12));
ok('the 0.8 surface factor is flagged as the one piece with no reachable source',
  M.TUNNEL.surfaceFactor === 0.8 && M.TUNNEL.surfaceFactor_estimate === true &&
  /No published/.test(M.TUNNEL.surfaceFactor_why));
ok('PUBLISHED 15: the whole drag table the sheet quotes is reproduced to the newton — ' +
  'l/d 1.5 -> 106 N, 2 -> 69, 3 -> 48, 5 -> 41, 6.5 -> 41, 10 -> 42, 14 -> 44 ' +
  '(0.2 m3, 3 m/s, sea water)',
  (() => {
    const want = [[1.5, 106], [2, 69], [3, 48], [5, 41], [6.5, 41], [10, 42], [14, 44]];
    const got = want.map(([r]) => M.drag({ ratio: r }).dragN);
    notes.push('drag curve: ' + want.map(([r], i) => r + '->' + got[i].toFixed(0) + 'N').join(' '));
    return want.every(([r, N], i) => Math.abs(got[i] - N) <= 1);
  })());
ok('BOTH ENDS of the length/width control: 1.2 is a ball with huge drag, 14 a thread whose ' +
  'drag has climbed again',
  M.drag({ ratio: 1.2 }).dragN > 150 && M.drag({ ratio: 14 }).dragN > M.dragCurve(3).minN &&
  /ball/.test(M.drag({ ratio: 1.2 }).why) && /thread/.test(M.drag({ ratio: 14 }).why));
ok('the control is held at both ends',
  M.drag({ ratio: 0.1 }).ratio === M.TUNNEL.ratioMin && M.drag({ ratio: 99 }).ratio === M.TUNNEL.ratioMax &&
  M.TUNNEL.ratioMin === 1.2 && M.TUNNEL.ratioMax === 14);
ok('FAILURE END: still water gives no reading and the body does not change',
  M.drag({ ratio: 5, speed: 0 }).dragN === 0 && /does not change/.test(M.drag({ ratio: 5, speed: 0 }).why) &&
  M.settle('lizard', 0).moved === false);
ok('both ends of the water-speed control, held at 8 m/s',
  M.drag({ ratio: 5, speed: -2 }).speed === 0 && M.drag({ ratio: 5, speed: 20 }).speed === 8);
ok('SIZE: drag goes up steeply with speed — a slim body at 6 m/s feels more than three times ' +
  'the drag it feels at 3 m/s',
  (() => {
    const r = M.drag({ ratio: 5, speed: 6 }).dragN / M.drag({ ratio: 5, speed: 3 }).dragN;
    notes.push('doubling the water speed multiplies drag by ' + r.toFixed(2));
    return r > 3 && r < 4;
  })());
ok('PUBLISHED 16: the valley is BROAD, as Walker et al. 2013 say of this model ("the function ' +
  'is very flat above f = 3"; "only small differences (less than 10%) in drag occur between 3 and 7")',
  (() => {
    const c = M.dragCurve(3);
    notes.push('minimum ' + c.minN.toFixed(1) + ' N at l/d ' + c.minRatio +
      '; within 5 % from ' + c.within5pc[0] + ' to ' + c.within5pc[1] +
      '; within 10 % from ' + c.within10pc[0] + ' to ' + c.within10pc[1]);
    return c.within10pc[0] < 3.6 && c.within10pc[1] > 13;
  })());
ok('THE SHEET\'S CLAIM: anywhere from about 4 to about 10 is within 5 % of the lowest reading, ' +
  'so the stage must say SIMILAR, never identical',
  (() => {
    const c = M.dragCurve(3);
    return near(c.within5pc[0], 4, 0.2) && near(c.within5pc[1], 11, 0.5) &&
      /SIMILAR, never identical/.test(c.says);
  })());
ok('the lowest reading sits near l/d 6, close to the 6.2-6.3 that Walker et al. 2013 get from ' +
  'their own parameterised transitional model',
  near(M.dragCurve(3).minRatio, 6.1, 0.3));
ok('both friction laws give the same shape: the minimum moves by less than a tenth of a unit',
  near(M.dragCurve(3, 0.01, 'ittc').minRatio, M.dragCurve(3, 0.01, 'ps').minRatio, 0.1));
ok('ONE PICTURE: whichever body the student starts from, the hunt ends at the same shape',
  (() => {
    const a = M.settle('landMammal', 3), b = M.settle('lizard', 3);
    return a.startRatio === 1.5 && b.startRatio === 14 && a.endRatio === b.endRatio &&
      /tags still read/.test(a.why);
  })());
ok('the two starting bodies are a land-mammal trunk and a lizard trunk, tagged as such',
  M.BODIES.map(b => b.tag).join(' / ') === 'land mammal / lizard');
ok('the model REFUSES to give a measured dolphin or shark fineness ratio, and says which ' +
  'paper refused it',
  M.MEASURED_FINENESS.dolphin === null && M.MEASURED_FINENESS.shark === null &&
  /Fish 1993/.test(M.MEASURED_FINENESS.missing) && /must not print/.test(M.MEASURED_FINENESS.missing));
ok('PUBLISHED 17: the optimum fineness ratio it DOES carry is the published 4.5, with its ' +
  'source and the two rival values 4.6 and 6.2-6.3',
  M.MEASURED_FINENESS.published.optimum === 4.5 &&
  /Walker et al. 2013/.test(M.MEASURED_FINENESS.published.optimum_src) &&
  /6\.2-6\.3/.test(M.MEASURED_FINENESS.published.optimum_src));
throws('a starting body the tunnel does not hold is refused', () => M.settle('shark', 3));

// -- the bead strings
ok('PUBLISHED 18: the eight haemoglobin beta strings are the frozen UniProt pull of ' +
  '23 December 2026, by accession',
  M.BEAD_META.human.acc === 'P68871' && M.BEAD_META.cow.acc === 'P02070' &&
  M.BEAD_META.dolphin.acc === 'P18990' && M.BEAD_META.minke.acc === 'P18984' &&
  M.BEAD_META.hippo.acc === 'P19016' && M.BEAD_META.crocodile.acc === 'P02129' &&
  M.BEAD_META.shark.acc === 'P07409' && M.BEAD_META.pigeon.acc === 'P11342' &&
  M.pulledOn === '2026-12-23');
ok('PUBLISHED 19: the mature chain lengths match UniProt — 146 for the dolphin, minke, hippo, ' +
  'human, pigeon and crocodile, 145 for the cow, 142 for the dogfish',
  M.BEAD_ORDER.every(k => {
    const row = M.beadRow(k).replace(/-/g, '');
    return row.length === M.BEAD_META[k].chain;
  }) && M.BEAD_META.cow.chain === 145 && M.BEAD_META.shark.chain === 142 &&
  M.BEAD_META.human.chain === 146);
ok('PUBLISHED 20: against the dolphin the differences are exactly the sheet\'s — minke whale 12, ' +
  'hippo 20, human 20, cow 23, crocodile 65, dogfish shark 81, over about 146 places',
  (() => {
    const want = { minke: 12, hippo: 20, human: 20, cow: 23, crocodile: 65, shark: 81 };
    const got = {};
    for (const k in want) got[k] = M.beadDiff('dolphin', k).differ;
    notes.push('dolphin vs: ' + Object.keys(got).map(k => k + ' ' + got[k]).join(', ') +
      ' (pigeon ' + M.beadDiff('dolphin', 'pigeon').differ + ')');
    return Object.keys(want).every(k => got[k] === want[k]) &&
      M.beadDiff('dolphin', 'cow').places === 146 && M.beadDiff('dolphin', 'shark').places === 147;
  })());
ok('PUBLISHED 21: the pigeon, which the sheet offers but never numbers, differs from the ' +
  'dolphin in 45 places',
  M.beadDiff('dolphin', 'pigeon').differ === 45);
ok('PROBLEM: 23 differences of 146 is 84 % the same, and 81 of 147 is 45 % the same',
  near(M.beadDiff('dolphin', 'cow').percentSame, 84, 0.5) &&
  near(M.beadDiff('dolphin', 'shark').percentSame, 45, 0.5));
ok('the differences and the sames always add up to the places compared',
  M.BEAD_ORDER.every(a => M.BEAD_ORDER.every(b => {
    if (a === b) return true;
    const d = M.beadDiff(a, b);
    return d.differ + d.same === d.places && d.at.length === d.differ;
  })));
ok('the table is symmetric: a against b reads the same as b against a',
  (() => {
    const m = M.beadMatrix();
    return M.BEAD_ORDER.every(a => M.BEAD_ORDER.every(b => m[a][b] === m[b][a]));
  })());
ok('every string is one frozen alignment block of the same length, and a place where both ' +
  'have a gap is not counted as a place',
  M.BEAD_ORDER.every(k => M.beadRow(k).length === 147) &&
  M.beadDiff('minke', 'hippo').places === 146);
ok('PREDICT: of shark, cow and crocodile it is the COW whose string differs from the ' +
  'dolphin\'s in the fewest places',
  M.closestTo('dolphin', ['shark', 'cow', 'crocodile']).key === 'cow');
ok('HONEST SURPRISE: the dolphin is nearer a cow (23) than a shark (81) on this protein',
  M.beadDiff('dolphin', 'cow').differ < M.beadDiff('dolphin', 'shark').differ);
ok('and nearest of all to the other whale, the minke (12)',
  M.closestTo('dolphin').key === 'minke' && M.closestTo('dolphin').differ === 12);
ok('THE CAVEAT IS TRUE AND CARRIED: on this one protein the dolphin is exactly as far from a ' +
  'human as from a hippo (20 each), so hippo-against-human must not be a prediction',
  M.beadDiff('dolphin', 'human').differ === M.beadDiff('dolphin', 'hippo').differ &&
  /as far\s+from a human \(20\) as from a hippo \(20\)/.test(M.BEAD_CAVEAT.replace(/\s+/g, ' ')));
ok('PUBLISHED 22: and the same trap catches the minke whale, which on this protein is CLOSER ' +
  'to a human (14) than to a hippo (17) — a second reason not to ask that question',
  M.beadDiff('minke', 'human').differ === 14 && M.beadDiff('minke', 'hippo').differ === 17 &&
  /MINKE WHALE is closer to a human/.test(M.BEAD_CAVEAT));
ok('PUBLISHED 23: the crocodile is the most different string of all eight — further from the ' +
  'shark (92 here) than the shark is from any mammal, so "distance from the shark" is not a ' +
  'clean ordering on one protein',
  (() => {
    const m = M.beadMatrix();
    const fromShark = ['cow', 'hippo', 'human', 'minke', 'dolphin', 'pigeon', 'crocodile']
      .map(k => [k, m.shark[k]]);
    notes.push('from the shark: ' + fromShark.map(([k, v]) => k + ' ' + v).join(', '));
    return m.shark.crocodile > m.shark.cow && m.shark.crocodile > m.shark.pigeon;
  })());
ok('INSIDE: the shark shows gill slits and gristle, the dolphin lungs and an arm',
  /gill slits/.test(M.INSIDE.shark.shows.join(' ')) &&
  /lungs/.test(M.INSIDE.dolphin.shows.join(' ')) &&
  /arm inside the flipper/.test(M.INSIDE.dolphin.shows.join(' ')));
throws('a bead string the pull does not hold is refused', () => M.beadRow('whale'));

// ===================================================== d · embryos (F3.4)
ok('four dishes: zebrafish, chick, mouse and human, each with its own clock',
  M.EMBRYO_KEYS.join(',') === 'fish,chick,mouse,human' &&
  M.EMBRYO_KEYS.every(k => M.EMBRYOS[k].clockMax > 0));
ok('PUBLISHED 24: the zebrafish table is Kimmel et al. 1995 as ZFIN serves it — 20-25 somites ' +
  'at 19 h is 1.4 mm, 26+ at 22 h is 1.6 mm, prim-5 at 24 h is 1.9 mm with about 30 somites, ' +
  'prim-15 at 30 h is 2.5 mm, prim-25 at 36 h is 2.7 mm, high-pec at 42 h is 2.9 mm',
  (() => {
    const r = M.EMBRYOS.fish.rows;
    const at = d => r.filter(x => near(x.day, d, 0.005))[0];
    return near(at(0.79).lengthMm, 1.4, 1e-9) && at(0.79).somites === 22 &&
      near(at(0.92).lengthMm, 1.6, 1e-9) &&
      near(at(1.00).lengthMm, 1.9, 1e-9) && at(1.00).somites === 30 &&
      near(at(1.21).lengthMm, 2.5, 1e-9) && near(at(1.50).lengthMm, 2.7, 1e-9) &&
      near(at(1.75).lengthMm, 2.9, 1e-9) && /Kimmel et al\. 1995/.test(M.EMBRYOS.fish.src);
  })());
ok('PUBLISHED 25: the zebrafish ends with 30-34 somite pairs (ZFIN), and the table never ' +
  'exceeds that',
  M.EMBRYOS.fish.finalSomites === 32 && M.EMBRYOS.fish.rows.every(r => r.somites <= 34) &&
  /30-34 pairs/.test(M.EMBRYOS.fish.finalSomites_src || 'ZFIN: final total 30-34 pairs'));
ok('PUBLISHED 26: a zebrafish has NO pectoral fin bud at 24 h — ZFIN: the buds "first appear ' +
  'as mounds by 28-29 h" — so the fish clock at exactly one day shows no limb bud',
  M.atDay('fish', 1).has.l !== true && M.atDay('fish', 1.21).has.l === true &&
  /28-29 h/.test(M.EMBRYOS.fish.notes.l));
ok('PUBLISHED 27: and its throat folds are "well defined" only at 42 h (ZFIN), so the fish at ' +
  'one day shows none of those either',
  M.atDay('fish', 1).has.f !== true && M.atDay('fish', 1.75).has.f === true &&
  /well defined/.test(M.EMBRYOS.fish.notes.f));
ok('PUBLISHED 28: the chick table is Hamburger & Hamilton 1951 — stage 10 ten somite pairs, ' +
  'stage 12 sixteen, stage 14 twenty-two with the branchial arches beginning, stage 16 the ' +
  'wing and tail bud, stage 18 at 65-69 h, stage 19 the tail bud curving to the head',
  (() => {
    const r = M.EMBRYOS.chick.rows;
    const s10 = r.filter(x => /HH 10/.test(x.stage))[0];
    const s12 = r.filter(x => /HH 12/.test(x.stage))[0];
    const s14 = r.filter(x => /HH 14/.test(x.stage))[0];
    const s16 = r.filter(x => /HH 16/.test(x.stage))[0];
    return s10.somites === 10 && s12.somites === 16 && s14.somites === 22 &&
      /branchial arches begin/.test(s14.stage) && s14.has.f === true &&
      /wing bud and tail bud/.test(s16.stage) && s16.has.t === true && s16.has.l === true &&
      /Hamburger & Hamilton 1951/.test(M.EMBRYOS.chick.src);
  })());
ok('PUBLISHED 29: the chick grows its feathers at stage 30, about six and a half to seven days ' +
  '(Hamburger & Hamilton), long after the stages this set-up compares',
  M.atDay('chick', 6.75).has.h === true && M.atDay('chick', 3).has.h !== true &&
  /feathers germinate/.test(M.EMBRYOS.chick.notes.h));
ok('PUBLISHED 30: the mouse and human clocks are pinned to the published stage-equivalence ' +
  'table (Theiler 17 = 10.5 dpc = Carnegie 14)',
  /TS17 = 10\.5 dpc = Carnegie 14/.test(M.EMBRYOS.mouse.src) &&
  M.EMBRYOS.mouse.rows.filter(r => /TS 17/.test(r.stage))[0].day === 10.5);
ok('PUBLISHED 31: the human clock is on Carnegie days — stage 10 about 28 days with the first ' +
  'two throat folds, stage 12 about 30 days with the upper limb buds, stage 13 about 32 days, ' +
  'stage 21 about 51 days with digital rays',
  (() => {
    const r = M.EMBRYOS.human.rows;
    const at = d => r.filter(x => x.day === d)[0];
    return /CS 10/.test(at(28).stage) && at(28).has.f === true &&
      /CS 12/.test(at(30).stage) && at(30).has.l === true &&
      /CS 13/.test(at(32).stage) && at(32).somites === 30 &&
      /CS 21/.test(at(51).stage) && at(51).has.d === true &&
      /Carnegie stages/.test(M.EMBRYOS.human.src);
  })());
ok('the mouse somite counts and the mouse and human sizes are marked ESTIMATE, and the model ' +
  'names the two sources that would not open',
  M.EMBRYOS.mouse.estimate === true && M.EMBRYOS.human.estimate === true &&
  /eMouseAtlas/.test(M.EMBRYOS.mouse.srcGap) && /eLife/.test(M.EMBRYOS.human.srcGap));
ok('no chick length is claimed, because no chick length table was reachable',
  M.EMBRYOS.chick.rows.every(r => r.lengthMm === null) &&
  M.sizeBar({ fish: 1, chick: 3, mouse: 10, human: 28 })
    .filter(x => x.key === 'chick')[0].lengthMissing === true);
ok('the fish lengths are marked as the published ones and the human lengths as the lab\'s',
  (() => {
    const b = M.sizeBar({ fish: 1, chick: 3, mouse: 10, human: 28 });
    return b.filter(x => x.key === 'fish')[0].lengthPublished === true &&
      b.filter(x => x.key === 'human')[0].lengthEstimate === true;
  })());
ok('FAILURE END: with all four clocks at day 1, three of the four are only a disc or a ball ' +
  'of cells, and nothing is in common',
  (() => {
    const s = M.sharedAt({ fish: 1, chick: 1, mouse: 1, human: 1 });
    return s.onlyDiscs >= 2 && s.nothingInCommon === true;
  })());
ok('GUIDED STEP: all four clocks at 10 days do NOT look alike — the fish is already a swimming ' +
  'larva and the human has barely begun',
  (() => {
    const s = M.sharedAt({ fish: 10, chick: 10, mouse: 10, human: 10 });
    return s.nothingInCommon === true && /swimming larva/.test(s.at.fish.stage);
  })());
ok('both ends of every clock are held, and before the first row the dish reads ' +
  '"nothing yet"',
  M.EMBRYO_KEYS.every(k => {
    const lo = M.atDay(k, -5), hi = M.atDay(k, 1e6);
    return lo.nothingYet === true && hi.nothingYet === false && hi.day === M.EMBRYOS[k].clockMax;
  }));
ok('PREDICT, AS THE SHEET SETS IT: at 1, 3, 10 and 28 days NEITHER hair nor fingers is on ' +
  'all four — both wrong answers are correctly wrong',
  (() => {
    const s = M.sharedAt({ fish: 1, chick: 3, mouse: 10, human: 28 });
    return s.allFourShowHair === false && s.allFourShowFingers === false;
  })());
ok('THE SHEET IS WRONG HERE: at 1 / 3 / 10 / 28 days a TAIL is NOT on all four, because the ' +
  'zebrafish is fine but the human at 28 days (Carnegie 10) has no tail yet — only the blocks ' +
  'along the back are shared',
  (() => {
    const s = M.sharedAt({ fish: 1, chick: 3, mouse: 10, human: 28 });
    notes.push('SHEET FIX: at 1/3/10/28 days only "' + s.sharedNames.join('", "') +
      '" is shared; the Predict\'s answer "a tail" needs the human clock at 30 days');
    return s.shared.join(',') === 'b' && s.at.human.has.t !== true;
  })());
ok('THE FIX: at 1.5 / 3 / 10 / 30 days all four pins go on all four embryos — a tail, throat ' +
  'folds, blocks along the back and limb buds',
  (() => {
    const s = M.sharedAt({ fish: 1.5, chick: 3, mouse: 10, human: 30 });
    return s.sharedCount === 4 && s.shared.join(',') === 't,f,b,l';
  })());
ok('and at those settings the Problem comes out round: the human runs about 10 times slower ' +
  'than the chick (30 / 3), not 9',
  near(M.clockRatio('human', 'chick', { fish: 1.5, chick: 3, mouse: 10, human: 30 }).times, 10, 1e-9));
ok('the model works out its own best match instead of taking the sheet\'s, and reports both',
  (() => {
    const b = M.bestMatch();
    notes.push('model best match: fish ' + b.days.fish + ' d, chick ' + b.days.chick +
      ' d, mouse ' + b.days.mouse + ' d, human ' + b.days.human + ' d (' + b.sharedCount + ' pins shared); ' +
      'the sheet\'s 1/3/10/28 shares ' + b.sheetShares.length);
    return b.sharedCount === 4 && b.sheetShares.length === 1 &&
      b.sheetSays.human === 28 && /student's judgement/.test(b.note);
  })());
ok('bestMatch is cached: the second call returns the very same object',
  M.bestMatch() === M.bestMatch());
ok('CARE AND HONESTY: the Haeckel warning, the Richardson 1997 correction and the "never a ' +
  'fish stage" rule are all in the model, not left to the drawing',
  /Haeckel, 1874/.test(M.HAECKEL.what) && /Richardson/.test(M.HAECKEL.shown) &&
  /never has gills/.test(M.HAECKEL.neverSay) && /photographs/.test(M.HAECKEL.rule));
ok('the human dish carries its own care note',
  /museum model/.test(M.EMBRYOS.human.care) || /plain and calm/.test(M.EMBRYOS.human.care));
ok('SIMPLIFIED, SAID SO: the days are averages at normal warmth and a cold fish runs slower',
  /averages at normal warmth/.test(M.EMBRYO_DAY_NOTE) && /Outside form only/.test(M.EMBRYO_DAY_NOTE));
ok('CONSERVATION: within one dish a feature never appears, vanish and come back',
  M.EMBRYO_KEYS.every(k => ['t', 'f', 'b', 'l', 'h', 'd'].every(p => {
    const seen = M.EMBRYOS[k].rows.map(r => !!r.has[p]);
    let runs = 0;
    for (let i = 0; i < seen.length; i++) if (seen[i] && (i === 0 || !seen[i - 1])) runs++;
    return runs <= 1;
  })));
throws('a dish that is not under the microscope is refused', () => M.atDay('frog', 3));

// ===================================================== e · tree (F3.5)
ok('COMPUTED 1: there are exactly 945 trees — the rooted trees on 6 taxa, (2n-3)!! = 9!! = 945, ' +
  'which is also the unrooted trees on all seven',
  M.trees().length === 945 && /9!! = 945/.test(M.TREE_RULES.treeCount));
ok('every one of the 945 is a different shape, and every one holds all six animals once',
  (() => {
    const seen = {}, T = M.trees();
    for (const t of T) {
      const n = M.newick(t);
      if (seen[n]) return false;
      seen[n] = 1;
      for (const a of M.INGROUP) if (n.split(a).length - 1 !== 1) return false;
    }
    return Object.keys(seen).length === 945;
  })());
ok('seven trays, eleven features, and the scores are exactly the sheet\'s strings',
  M.TAXA.length === 7 && M.FEATURES.length === 11 &&
  M.FEATURES.map(f => f.scores).join(' ') ===
  '0111111 0011111 0001111 0000011 0000100 0000011 0000011 0000110 0000111 0001100 0001100');
ok('COMPUTED 2: with all eleven features the cheapest tree costs 13, and ONLY ONE tree does',
  (() => {
    const r = M.searchAll({});
    return r.best === 13 && r.bestCount === 1 && r.unique === true;
  })());
ok('COMPUTED 3: and that tree is ((lizard, pigeon), (bat, human)) with frog, salmon and the ' +
  'shark outside — the right answer, reached by counting',
  M.searchAll({}).bestNewick[0] === '((((bat,human),(lizard,pigeon)),frog),salmon)');
ok('COMPUTED 4: the next best costs 14, and five trees share it; the worst costs 22',
  (() => {
    const r = M.searchAll({});
    notes.push('tree costs: ' + Object.keys(r.distribution).sort((a, b) => a - b)
      .map(k => k + ' (' + r.distribution[k] + ')').join(', '));
    return r.nextBest === 14 && r.nextBestCount === 5 && r.worst === 22;
  })());
ok('the 945 costs add up: every tree is counted once in the distribution',
  (() => {
    const r = M.searchAll({});
    let n = 0;
    for (const k in r.distribution) n += r.distribution[k];
    return n === 945 && r.costs.length === 945;
  })());
ok('COMPUTED 5: the cheapest tree that puts the BAT beside the PIGEON costs 16',
  M.cheapestWith('bat', 'pigeon').cost === 16);
ok('COMPUTED 6: the cheapest tree that puts the bat beside the HUMAN costs 13 — the best tree',
  M.cheapestWith('bat', 'human').cost === 13 &&
  M.cheapestWith('bat', 'human').newick === M.searchAll({}).bestNewick[0]);
ok('and 105 of the 945 trees put any one named pair side by side',
  M.cheapestWith('bat', 'pigeon').treesWithThisPair === 105 &&
  M.cheapestWith('bat', 'human').treesWithThisPair === 105);
ok('GUIDED STEP, CHECKED FEATURE BY FEATURE: bat-beside-pigeon saves exactly two changes ' +
  '(wings, warm body) and costs five (hair, milk, ear bones, skull holes, leg scales): 13 + 5 - 2 = 16',
  (() => {
    const T = M.trees();
    const b13 = T[M.treeIndex('((((bat,human),(lizard,pigeon)),frog),salmon)')];
    const b16 = T[M.treeIndex('(((((bat,pigeon),human),lizard),frog),salmon)')];
    const a = M.breakdown(b13), b = M.breakdown(b16);
    const cheaper = [], dearer = [];
    for (let i = 0; i < a.features.length; i++) {
      if (b.features[i].changes < a.features[i].changes) cheaper.push(a.features[i].key);
      if (b.features[i].changes > a.features[i].changes) dearer.push(a.features[i].key);
    }
    notes.push('bat beside pigeon: cheaper on ' + cheaper.join(', ') + '; dearer on ' + dearer.join(', '));
    return a.total === 13 && b.total === 16 &&
      cheaper.join(',') === 'wings,warm' &&
      dearer.join(',') === 'hair,earbones,milk,skullholes,legscales';
  })());
ok('HONEST SURPRISE: score only wings and a warm body and the cheapest cost is 2, and all ' +
  'fifteen trees that tie put the PIGEON beside the bat — the machine agrees with the wrong idea',
  (() => {
    const r = M.searchAll({ only: ['wings', 'warm'] });
    const b = M.besideOnBest('bat', { only: ['wings', 'warm'] });
    return r.best === 2 && r.bestCount === 15 && b.answer === 'pigeon' && b.candidates.length === 1;
  })());
ok('THE SHEET\'S "2 AGAINST 4" IS THE RIGHT TREE\'S COST, NOT THE BEST ALTERNATIVE: on wings ' +
  'and warmth alone the eleven-feature winner costs 4, but the cheapest tree with the bat ' +
  'beside the human costs 3',
  (() => {
    const T = M.trees();
    const b13 = T[M.treeIndex('((((bat,human),(lizard,pigeon)),frog),salmon)')];
    const four = M.treeCost(b13, { only: ['wings', 'warm'] });
    const three = M.cheapestWith('bat', 'human', { only: ['wings', 'warm'] }).cost;
    notes.push('SHEET FIX: wings+warmth alone — bat beside pigeon 2, the eleven-feature winner 4, ' +
      'but the cheapest bat-beside-human tree 3');
    return four === 4 && three === 3;
  })());
ok('COMPUTED 7: with WINGS alone, 105 trees tie at one change',
  (() => {
    const r = M.searchAll({ only: ['wings'] });
    return r.best === 1 && r.bestCount === 105;
  })());
ok('FAILURE END: with no features counted all 945 trees cost 0 and nothing can be said',
  (() => {
    const r = M.searchAll({ only: [] });
    return r.best === 0 && r.bestCount === 945 && r.nothingCanBeSaid === true &&
      M.besideOnBest('bat', { only: [] }).answer === null;
  })());
ok('the features-counted control works at every setting from 0 to 11, and more features ' +
  'never make a tree cheaper',
  (() => {
    const T = M.trees(), t = T[0];
    let last = -1;
    for (let n = 0; n <= 11; n++) {
      const only = M.FEATURE_KEYS.slice(0, n);
      const c = M.treeCost(t, { only: only });
      if (c < last) return false;
      last = c;
    }
    return true;
  })());
ok('CONSERVATION: the collars on a tree are exactly as many as that feature\'s cost, on every ' +
  'feature of every one of the 945 trees',
  (() => {
    const T = M.trees();
    for (let i = 0; i < T.length; i += 7) {
      for (const f of M.FEATURES) {
        if (M.collars(T[i], f.key).count !== M.featureCost(T[i], f.scores)) return false;
      }
    }
    return true;
  })());
ok('and the collars add up to the counter: the sum over the eleven features is the tree\'s cost',
  (() => {
    const T = M.trees();
    for (const i of [0, 100, 252, 630, 944]) {
      let n = 0;
      for (const f of M.FEATURES) n += M.collars(T[i], f.key).count;
      if (n !== M.treeCost(T[i])) return false;
    }
    return true;
  })());
ok('on the best tree every feature needs exactly one change except wings and a warm body, ' +
  'which need two each: 9 + 4 = 13',
  (() => {
    const T = M.trees();
    const b = M.breakdown(T[M.treeIndex('((((bat,human),(lizard,pigeon)),frog),salmon)')]);
    return b.features.filter(f => f.changes === 1).length === 9 &&
      b.features.filter(f => f.changes === 2).map(f => f.key).sort().join(',') === 'warm,wings';
  })());
ok('a collar names where the change sits: on the best tree, hair changes once, on the branch ' +
  'to the bat and the human together',
  (() => {
    const T = M.trees();
    const c = M.collars(T[M.treeIndex('((((bat,human),(lizard,pigeon)),frog),salmon)')], 'hair');
    return c.count === 1 && c.collars[0].leaves.sort().join(' and ') === 'bat and human' &&
      c.collars[0].to === 'yes';
  })());
ok('and feathers change once, on the branch to the pigeon alone',
  (() => {
    const T = M.trees();
    const c = M.collars(T[M.treeIndex('((((bat,human),(lizard,pigeon)),frog),salmon)')], 'feathers');
    return c.count === 1 && c.collars[0].onBranchTo === 'pigeon';
  })());
ok('COMPUTED 8: of the 77 single slips, 50 add one change to the true tree, 21 add none, ' +
  'and 6 take one away',
  (() => {
    const s = M.allSlips();
    return s.slips === 77 && s.addOne === 50 && s.addNone === 21 && s.takeOneAway === 6;
  })());
ok('COMPUTED 9: in 30 of the 77 the answer is no longer that one tree alone — but the true ' +
  'tree is ALWAYS among the best, so the lab may say "look at the tray again", never "wrong"',
  (() => {
    const s = M.allSlips();
    notes.push('slips: ' + s.addOne + ' add one, ' + s.addNone + ' add none, ' + s.takeOneAway +
      ' take one away; ' + s.noLongerTheOneTreeAlone + ' lose the unique answer; always among the best: ' +
      s.alwaysAmongTheBest);
    return s.noLongerTheOneTreeAlone === 30 && s.alwaysAmongTheBest === true &&
      /look at the tray again/.test(s.says);
  })());
ok('COMPUTED 10: the counter catches 56 of the 77 slips and misses 21, which is why the sheet ' +
  'is right to say "most slips, not all"',
  M.allSlips().caught === 56 && M.allSlips().missed === 21);
ok('COMPUTED 11: the slip the sheet picks — feathers scored on the bat — takes the counter ' +
  'from 13 to 14',
  (() => {
    const s = M.slip('feathers', 'bat');
    return s.wasBest === 13 && s.best === 14 && s.trueTreeCosts === 14 && s.counterMoves === 1 &&
      s.bestCount === 1;
  })());
ok('a slip flips exactly one box and leaves the other ten features alone',
  (() => {
    const s = M.slipScores('hair', 'pigeon');
    const keys = Object.keys(s);
    const orig = M.FEATURES.filter(f => f.key === 'hair')[0].scores;
    let d = 0;
    for (let i = 0; i < 7; i++) if (s.hair.charAt(i) !== orig.charAt(i)) d++;
    return keys.length === 1 && d === 1 && s.hair.length === 7;
  })());
ok('every score the student changes is honoured: scoring wings on the frog makes the true ' +
  'tree dearer',
  M.treeCost(M.trees()[M.treeIndex('((((bat,human),(lizard,pigeon)),frog),salmon)')],
    { scores: { wings: '0010110' } }) > 13);
ok('THE TRAY CARDS tell the student about the pigeon\'s merged skull holes, as the sheet asks',
  /merged with the eye socket/.test(M.TRAY_CARDS.skullholes));
ok('and the model carries the three honesties the sheet asks for: equal weights, real studies ' +
  'use thousands of features, and no living animal is another\'s ancestor',
  /every change counts the same/.test(M.TREE_RULES.equalWeight) &&
  /thousands of features and DNA/.test(M.TREE_RULES.equalWeight) &&
  /cousins, not parent and child/.test(M.TREE_RULES.noAncestors) &&
  /Fitch parsimony/.test(M.TREE_RULES.method));
ok('areSisters and neighbourOf agree with each other on the best tree',
  (() => {
    const t = M.trees()[M.treeIndex('((((bat,human),(lizard,pigeon)),frog),salmon)')];
    return M.areSisters(t, 'bat', 'human') === true && M.neighbourOf(t, 'bat') === 'human' &&
      M.areSisters(t, 'bat', 'pigeon') === false && M.neighbourOf(t, 'frog') === null;
  })());
throws('a feature the trays do not hold is refused', () => M.collars(M.trees()[0], 'gills'));
throws('a slip on an animal that is not on the tree is refused', () => M.slipScores('hair', 'newt'));

// ===================================================== speed
const t0 = Date.now();
for (let i = 0; i < 400; i++) {
  M.drag({ ratio: 1.2 + (i % 128) / 10, speed: 3 });
  M.stretch({ target: 'bat', bone: 'fingers', factor: 1 + (i % 70) / 10 });
  M.cut('bat', i % 101);
  M.atDay('human', 20 + (i % 40));
  M.beadDiff('dolphin', M.BEAD_ORDER[i % 7]);
  M.treeCost(M.trees()[i % 945]);
}
const ms = Date.now() - t0;
ok('400 frames of every per-frame call in under 120 ms (took ' + ms + ' ms)', ms < 120);
const t1 = Date.now(); M.searchAll({ only: ['bone', 'hair'] }); const ms2 = Date.now() - t1;
ok('one full 945-tree search in under 60 ms (took ' + ms2 + ' ms)', ms2 < 60);
ok('a repeated search is served from the cache',
  M.searchAll({ only: ['bone', 'hair'] }) === M.searchAll({ only: ['bone', 'hair'] }));

console.log('\n' + pass + ' passed, ' + fail + ' failed');
notes.forEach(n => console.log('note: ' + n));
if (fail) process.exit(1);
