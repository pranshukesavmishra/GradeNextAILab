/* node smartlab/_m71.test.js — checks the model of lab 7A-1 (_m71.js) against published numbers, book-keeping and both ends of
   every control. One line per check: value, expected, source. Exit code 1 if any fails. */
import { readFileSync } from 'node:fs';
const box = { exports: {} };
new Function('module', readFileSync(new URL('./_m71.js', import.meta.url), 'utf8'))(box);
const M = box.exports;
let bad = 0, n = 0;
const show = v => typeof v === 'number' ? (v !== 0 && (Math.abs(v) < 1e-3 || Math.abs(v) >= 1e5) ? v.toExponential(3) : String(+v.toFixed(4))) : String(v);
const line = (ok, name, got, want, src) => { n++; if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + name + ' = ' + show(got) + '   expected ' + want + '   [' + src + ']'); };
const near = (name, got, want, rel, src) => line(Math.abs(got / want - 1) <= rel, name, got, show(want) + ' ±' + +(rel * 100).toFixed(2) + ' %', src);
const is = (name, ok, got, want, src) => line(!!ok, name, got, want, src || 'logic');
const run = (f, k) => { for (let i = 0; i < k; i++) f(i); };

console.log('--- 1 REVIEW');
near('D of bromine in air, 20 °C, cm²/s', M.Dgas(20, 1) * 1e4, 69 / 760, 0.03, 'Andrew 1955, 69 ± 3 Torr cm²/s at 293 K, in Tang et al., ACP 14, 9233 (2014)');
near('D at 25 °C, cm²/s', M.Dgas(25, 1) * 1e4, 81 / 760, 0.13, 'Lugg 1968, 81 ± 1 Torr cm²/s at 298 K, in Tang et al. (measurements themselves differ by 13 %)');
near('bromine vapour pressure 58.8 °C (its boiling point), atm', M.brVapour(58.8) / M.ATM, 1, 0.02, 'normal boiling point 58.8 °C, CRC');
is('bromine vapour pressure at 0 °C against the amount used, atm', M.brVapour(0) / M.ATM > 0.02, M.brVapour(0) / M.ATM, '> 0.02: all is gas');
near('mean speed 20 °C, m/s', M.vbar(20), 197.1, 0.001, '√(8RT/πM)');
near('half time, normal air, 20 °C, min', M.halfTime(20, 1) / 60, 15.6, 0.01, 'design sheet; D uncertain by 12 %, so 13.7–15.7 min in a real jar');
near('halving the air', M.halfTime(20, 0.5) / M.halfTime(20, 1), 0.5, 0.01, 'D ∝ 1/p');
near('a quarter of the air, min', M.halfTime(20, 0.25) / 60, 3.9, 0.01, 'design sheet');
near('0 °C against 60 °C', M.halfTime(0, 1) / M.halfTime(60, 1), Math.pow(333.15 / 273.15, 1.75), 0.001, 'D ∝ T^1.75 (Fuller 1966)');
for (const air of [1, 0.5, 0.25, 0.1, 0.01, 0.001, 0]) {
  const h = M.halfTime(20, air), G = M.gasNew({ Tc: 20, air }); let k = 0; while (M.topShare(G) < 0.5 && k < 2000) { M.gasAt(G, h / 200); k++; }
  near('stepped half time, air ' + air + ', s', G.t, h, 0.06, 'against the exact series / the rush');
  run(() => M.gasAt(G, Math.max(h, 1) / 2), 200); is('  bromine kept, air ' + air, Math.abs(M.gasAmount(G) - 0.5) < 1e-6, M.gasAmount(G), '0.5'); is('  even at the end, air ' + air, Math.abs(M.topShare(G) - 1) < 0.02 || air === 0, M.topShare(G), '1');
}
{ const G = M.gasNew({ air: 1 }); M.gasAt(G, 1e6); is('one giant step stays even', Math.abs(M.topShare(G) - 1) < 1e-6, M.topShare(G), '1'); }
{ const G = M.gasNew({ air: 1 }); run(() => M.gasAt(G, 1), 250); is('brown reach after 250 s (share of upper jar)', M.brownReach(G) > 0.27 && M.brownReach(G) < 0.37, M.brownReach(G), 'about a third', 'design sheet headline'); }
{ // the rush with visible bromine; and with a trace: free flight, against 60 000 molecules flown one by one in the 3-D jar
  const half = p => { const R = M.rushStart(20, p); while (R.t < 0.02) { M.rushStep(R); const a = R.rho.subarray(232); if (a.reduce((x, y) => x + y, 0) / 8 >= 0.25) return R.t; } };
  near('airless pair, half time, ms', half(0.02) * 1e3, M.rushTimes(20).half * 1e3, 0.10, 'kinetic solver, bromine hitting bromine');
  { const R = M.rushStart(20, 0.02); let last = 0; while (R.t < 0.05) { M.rushStep(R); if (Math.max(...R.rho) - Math.min(...R.rho) > 0.1) last = R.t; } near('airless pair, sloshing over (even to ±10 %), ms', last * 1e3, M.rushTimes(20).even * 1e3, 0.05, 'kinetic solver; the damping is approximate'); }
  const tMax = 4e-3, m = 40, cnt = new Float64Array(m), N = 60000, r = M.rng(5);
  for (let i = 0; i < N; i++) { const q = 0.03 * Math.sqrt(r()), F = M.flightNew({ seed: 100 + i, Tc: 20, pAir: 0, pBr: 0, jar: true, at: [q, 0, 0.15 * r()] }); let z0 = F.z, t0 = 0, k = 0; while (k < m) { M.flightNext(F); while (k < m && (k + 1) * tMax / m <= F.t) { const t = (k + 1) * tMax / m, z = z0 + (F.z - z0) * (t - t0) / (F.t - t0); if (z > 0.28) cnt[k]++; k++; } z0 = F.z; t0 = F.t; } }
  let k = 0; while (cnt[k] / N * 0.30 / 0.02 / 2 < 0.25) k++;
  near('trace of bromine, free flight: half time, ms', half(1e-9) * 1e3, (k + 0.7) * tMax / m * 1e3, 0.15, '60 000 molecules flown wall to wall in 3-D');
}
near('knocks a second, normal air', M.hits(20, 1, 0).all, 6.3e9, 0.35, 'n·π·(0.400 nm)²·mean relative speed, diameters of Svehla 1962; ours uses the diameter that gives the measured D');
near('path between knocks, nm', M.hits(20, 1, 0).path * 1e9, 27.5, 0.15, '24 (from D) to 31 (Svehla); NOT 60');
{ let s = 0, t = 0, f = 0, k = 0; for (let i = 0; i < 2000; i++) { const F = M.flightNew({ seed: i + 1, Tc: 20, pAir: 1 }); run(() => M.flightNext(F), 300); s += F.x ** 2 + F.y ** 2 + F.z ** 2; t += F.t; f += F.flown; k += F.knocks; }
  near('D of 2 000 followed molecules, cm²/s', s / 6 / t * 1e4, M.Dgas(20, 1) * 1e4, 0.06, 'must agree with the cloud'); near('their mean flight, nm', f / k * 1e9, M.hits(20, 1, 0).path * 1e9, 0.01, 'v̄/knock rate'); }
near('flown in 1 s, m', M.flew(20, 1), 200, 0.02, 'design sheet'); near('ended away, mean, mm', M.wander(20, 1, 1) * 1e3, 7, 0.04, 'design sheet');
{ let s = 0; for (let i = 0; i < 3000; i++) { const W = M.roamNew({ seed: i + 1, at: [0, 0, 0.15] }); M.roamStep(W, 1); s += Math.hypot(W.x, W.y, W.z - 0.15); } near('thread: mean end distance after 1 s, mm', s / 3, M.wander(20, 1.01, 1) * 1e3, 0.03, 'same law'); }
is('gravity: top over bottom when settled', M.topOverBottom(20) > 0.999, M.topOverBottom(20), '> 0.999: heaviness does not hold it down');
is('starting colour, blue left / red left', M.brownRGB(1)[2] < 0.3 && M.brownRGB(1)[0] > 0.9, M.brownRGB(1).map(x => x.toFixed(2)).join(' '), 'brown-orange, visible', 'cross-sections Maric et al. 1994');

console.log('--- 2 SHARPER');
near('50 mL alcohol + 53.65 mL water, mL', M.mixOf('alcohol', 50, 53.65).V, 100, 0.001, 'alcohol-table rule: 100 mL of 50 % by volume, CRC');
near('250 + 250 mL, mL', M.mixOf('alcohol', 250, 250).V, 480, 0.01, 'Harvard Lecture Demonstrations, "Mixing ethanol and water"');
near('50 + 50 mL, mL', M.mixOf('alcohol', 50, 50).V, 96.5, 0.005, 'partial molar volumes 55 and 17.9 mL/mol: 96.5; bench ~97 (JMU ChemDemos)');
{ const nE = 0.4, nW = 0.6, m = nE * 46.069 + nW * 18.015, vE = m / M.rhoEW(nE * 46.069 / m) - nE * 46.069 / M.RHO_E - nW * 18.015 / M.RHO_W; is('excess volume at x = 0.4, mL/mol', vE > -1.2 && vE < -1.0, vE, '−1.0 to −1.2, the minimum near x = 0.4', 'shape: arXiv 2406.18707; size: Petek et al., 298 K'); }
near('70 mass % alcohol, g/mL', M.rhoEW(0.7), 0.86766, 1e-6, 'CRC');
near('gap at half and half, cool, cm', M.tubeAt({ turns: 1e3, cooled: 1 }).gap_cm, 3.5, 0.02, 'design sheet');
{ let b = 0, bs = 0; for (let s = 0; s <= 1; s += 0.01) { const g = M.tubeAt({ share: s }).gapEnd_cm; if (g > b) { b = g; bs = s; } } is('widest gap at share', bs > 0.45 && bs < 0.6, bs, '0.45–0.60 (0.53); the top is flat: 0.45–0.6 all within 0.1 cm'); }
near('warming of 250 + 250 mL, °C', M.mixWarm('alcohol', 250, 250, 0), 8, 0.15, 'Harvard: about 8 °C'); near('warming in the tube, 50 + 50, °C', M.tubeAt({ turns: 1e3 }).warm_C, 6.5, 0.15, 'bench: 22 → 28.5 °C with 95 % ethanol (Physics Forums 774099); 7 in the sheet');
near('mass before = after, g', M.tubeAt({ turns: 0 }).mass_g, M.tubeAt({ turns: 50 }).mass_g, 1e-12, 'conservation'); near('mass, g', M.tubeAt({}).mass_g, 89.4, 0.001, '50 × 0.7893 + 50 × 0.9982');
is('water + water gap, cm', M.tubeAt({ pair: 'water', turns: 20 }).gap_cm === 0, M.tubeAt({ pair: 'water', turns: 20 }).gap_cm, '0');
is('all water, all alcohol: no gap', M.tubeAt({ share: 0, turns: 20 }).gap_cm < 1e-9 && M.tubeAt({ share: 1, turns: 20 }).gap_cm < 1e-9, M.tubeAt({ share: 1, turns: 20 }).gap_cm, '0');
near('60 cm beads + 40 cm sand, gap cm', M.tubeAt({ pair: 'beads', share: 0.6, turns: 1e3 }).gap_cm, 22.8, 0.001, '38 % voids of random close packing'); near('90 beads + 10 sand, gap cm', M.tubeAt({ pair: 'beads', share: 0.9, turns: 1e3 }).gap_cm, 10, 0.001, 'all the sand hides');
{ const S = M.standNew(0.5), a = S.w.reduce((x, y) => x + y, 0); run(() => M.standStep(S, 86400), 30); is('left standing 30 days, gap cm', M.standGap(S) < 0.6 && M.standGap(S) > 0.2, M.standGap(S), 'about 0.4 of 3.5: turning matters', 'diffusion, D estimate'); near('  alcohol kept', S.w.reduce((x, y) => x + y, 0), a, 1e-9, 'conservation'); }

console.log('--- 3 EVIDENCE');
near('water 20 °C, mPa·s', M.eta(20) * 1e3, 1.0016, 0.005, 'ISO/TR 3666, IAPWS'); near('water 5 °C', M.eta(5) * 1e3, 1.518, 0.005, 'IAPWS'); near('water 80 °C', M.eta(80) * 1e3, 0.3544, 0.006, 'IAPWS');
near('glycerol 50 % 20 °C', M.eta(20, 0.5) * 1e3, 6.00, 0.03, 'Segur & Oberstar 1951'); near('glycerol 60 % 20 °C', M.eta(20, 0.6) * 1e3, 10.8, 0.03, 'Segur & Oberstar 1951');
near('1 µm grain, 17 °C, one axis, 1 s, at Einstein\'s viscosity, µm', 1e6 * Math.sqrt(2 * M.grainD(17, 1, 0) * M.eta(17) / 1.35e-3), 0.8, 0.02, 'Einstein 1905: 0.8 µm'); near('  in a minute, µm', 1e6 * Math.sqrt(120 * M.grainD(17, 1, 0) * M.eta(17) / 1.35e-3), 6, 0.04, 'Einstein 1905: about 6 µm');
for (const [w, x] of [[0.5, 9], [1, 6.4], [2, 4.5], [5, 2.8]]) near('mean hop in 30 s, ' + w + ' µm', M.meanHop_um(20, w, 0, 30), x, 0.02, 'design sheet');
{ const W = M.walkNew({ seed: 3, n: 40, Tc: 20, width_um: 1 }); run(() => M.walkStep(W, 0.37), 5000); near('stepped mean hop of 40 grains, µm', M.meanStep_um(W), M.meanHop_um(20, 1, 0, 30), 0.03, 'same law'); near('Avogadro from the marks', M.avogadro(W), M.NA, 0.05, 'CODATA; Perrin 1909 found 6.5–7.2e23');
  const A = M.walkNew({ seed: 9 }), B = M.walkNew({ seed: 9 }); run(() => { M.walkStep(A, 1); M.walkStep(B, 1); }, 90); is('same seed, same path', A.grains[0].x === B.grains[0].x, A.grains[0].x, 'equal'); is('marks in 90 s', A.grains[0].marks.length === 4, A.grains[0].marks.length, '4 (start + 3)'); }
is('hits a second on a 1 µm grain', M.waterHits(20, 1e-6) > 5e18 && M.waterHits(20, 1e-6) < 5e19, M.waterHits(20, 1e-6), 'about 1e19 (order of size)', 'n·v̄/4·area');
{ const V = M.diveNew({ seed: 4 }), N = 4000; let L = 0, s = 0, up = 0; run(() => { M.diveStep(V); L += V.fromLeft + V.fromRight + V.fromBelow + V.fromAbove; s += V.dx ** 2; if ((V.fromLeft - V.fromRight) * V.dx >= 0) up++; }, N); near('hits a frame on the 5 nm grain', L / N, M.waterHits(20, 5e-9) * 1e-10, 0.01, 'count kept'); near('its D, m²/s', s / N / 2 / 1e-10, M.grainD(20, 0.005, 0), 0.06, 'Stokes–Einstein'); is('goes where it is hit more', up / N > 0.99, up / N, '1');
  const need = Math.sqrt(2 * M.KB * 293.15 * 3 * Math.PI * M.eta(20) * 5e-9 * 1e-10), give = Math.sqrt(M.waterHits(20, 5e-9) * 1e-10 * 8 / 3 * 0.018015 / M.NA * M.KB * 293.15); is('push of the uneven hits / push the drag law needs', give / need > 0.4 && give / need < 2, give / need, '0.4–2 (order of size)'); }

console.log('--- 4 ATOMS');
{ const S = M.voltNew({}); S.I = 1; const m = 3600 / (2 * M.FAR); near('1 A for 1 h: dry hydrogen at 0 °C, mL', m * 22414, 418, 0.002, 'Faraday'); near('oxygen, mg per coulomb', 31.9988 / 4 / M.FAR * 1e3, 0.08291, 0.001, 'electrochemical equivalent, CRC'); }
near('water vapour pressure 20 °C, kPa', M.pWater(20) / 1e3, 2.339, 0.003, 'steam tables'); near('at 40 °C', M.pWater(40) / 1e3, 7.384, 0.003, 'steam tables');
near('sodium sulfate 5 % (0.367 mol/L), mS/cm, 20 °C', M.kappa(0.367, 20) * 10, 42.7, 0.01, 'CRC'); near('10 % (0.767 mol/L)', M.kappa(0.767, 20) * 10, 71.3, 0.01, 'CRC');
near('oxygen in water under air, 20 °C, mg/L', M.canHold('O', 20, 0) * 0.2095 * (1 - M.pWater(20) / M.ATM) * 32000, 9.09, 0.03, 'USGS dissolved-oxygen tables');
is('1.5 V, bubbles?', M.current(1.5, 0.5) < 1e-5, M.current(1.5, 0.5), 'none (< 0.01 mA)', 'decomposition ≈ 2.20 V, Le Blanc 1891'); is('0 V and 1.2 V', M.current(0, 0.5) === 0 && M.current(1.2, 0.5) === 0, M.current(1.2, 0.5), '0'); is('no salt, 12 V, A', M.current(12, 0) < 1e-5, M.current(12, 0), '< 1e-5'); is('12 V, full salt, A', M.current(12, 0.5) > 0.05 && M.current(12, 0.5) < 0.2, M.current(12, 0.5), '0.05–0.2 (school voltameter)', 'estimate');
is('more volts, more current; more salt, more current; warmer, more', M.current(6, 0.5) < M.current(12, 0.5) && M.current(12, 0.1) < M.current(12, 0.5) && M.current(12, 0.5, 10) < M.current(12, 0.5, 40), true, 'true');
{ const S = M.voltNew({}); let t = 0; while (!(S.H_mL >= 10) && t++ < 4000) M.voltStep(S, 1, 12); is('at 10 mL hydrogen: oxygen, mL', S.O_mL > 4.5 && S.O_mL < 5, S.O_mL, '4.5–5: a little under half'); is('  time, min', S.t > 300 && S.t < 1800, S.t / 60, '5–30'); near('  mass water = hydrogen + oxygen, g', S.H2_g + S.O2_g, S.water_g, 1e-5, 'conservation'); near('  hydrogen gas + dissolved = made', S.inH + S.wetH, S.madeH, 1e-9, 'conservation'); near('  electrons = 2 per H₂ = 4 per O₂', S.electrons_mol, 4 * S.madeO, 1e-9, 'conservation'); near('  mass ratio O : H', S.O2_g / S.H2_g, 7.94, 0.001, 'atomic masses'); run(() => M.voltStep(S, 60, 12), 400); is('  a full tube stops', S.full && S.H_mL < 51, S.H_mL, '50 mL'); near('  long-run ratio H : O', S.H_mL / S.O_mL, 2, 0.06, 'Avogadro: 2 : 1'); }
{ const S = M.voltNew({}); run(() => M.voltStep(S, 60, 2.0), 20); is('2.0 V for 20 min: gas in the tube, mL', S.H_mL < 0.05, S.H_mL, 'none to see: it stays in the water'); }
near('splitting 1 g, kJ', M.SPLIT_kJ_g, 15.87, 0.002, '285.83 kJ/mol, CODATA key values'); near('boiling 1 g from 100 °C, kJ', M.boil_kJ_g(100), 2.257, 0.001, 'steam tables'); near('bond over neighbours', M.PULL.bondMean / M.PULL.molecule, 10.5, 0.02, '461.5 / 44.0 kJ/mol; 11.3 for the first bond');
is('50 mL steam cooled leaves water, mL', M.steamToWater_mL(50) < 0.04, M.steamToWater_mL(50), '0.03');

console.log('--- 5 SCALE');
near('one layer of oleic acid, nm', M.layer('oleic') * 1e9, 1.12, 0.03, 'Langmuir 1917, Table I'); near('one layer of olive oil, nm', M.layer('olive') * 1e9, 1.30, 0.03, 'Langmuir 1917: triolein 13.0 Å; Rayleigh 1890 measured 1.63 for olive oil');
near('1 drop, 1 in 1000: width, cm', M.filmOf({ drops: 1 }).d * 100, 15, 0.01, 'design sheet'); near('4 drops', M.filmOf({ drops: 4 }).d * 100, 30, 0.01, 'design sheet'); near('8 drops', M.filmOf({ drops: 8 }).d * 100, 42, 0.01, 'design sheet');
near('an unthinned drop, m²', M.filmOf({ drops: 1, dilution: 1 }).V / M.layer('oleic'), 17, 0.04, 'design sheet');
{ const f = M.filmOf({ place: 'pond', oil: 'olive' }); near('teaspoon over half an acre, nm', f.thick * 1e9, 2.5, 0.02, '5 mL over 2 000 m² (RSC, "Franklin\'s teaspoon of oil")'); is('  layers', f.layers > 1.7 && f.layers < 2.1, f.layers, 'about two with 5 mL; one (0.8) with 2 mL'); }
{ const f = M.filmOf({ drops: 2 }); near('thickness from a ruler, nm', M.thickFromRuler(f.V, f.d * 100) * 1e9, 1.14, 0.05, 'volume / area'); }
{ const f = M.filmOf({ oil: 'paraffin', drops: 8 }); is('paraffin stays a lens: width, thickness mm', f.d < 2e-3 && f.thick < f.d, (f.d * 1e3).toFixed(2) + ' × ' + (f.thick * 1e3).toFixed(2), 'wider than thick, under 2 mm'); }
{ const f = M.filmOf({ drops: 8, dilution: 500 }); is('too much oil: the tray fills and the film thickens', f.full && f.thick > M.layer('oleic'), f.thick * 1e9, '> 1.14 nm'); is('no drops', M.filmOf({ drops: 0 }).d === 0, M.filmOf({ drops: 0 }).d, '0'); }

console.log('--- 6 CUT');
near('gold atom to atom, nm', M.METALS.gold * 1e9, 0.2884, 0.001, 'CRC / Kittel 2.88 Å'); near('copper', M.METALS.copper * 1e9, 0.2556, 0.001, 'Kittel 2.56'); near('aluminium', M.METALS.aluminium * 1e9, 0.2863, 0.001, 'Kittel 2.86'); near('iron', M.METALS.iron * 1e9, 0.2482, 0.001, 'Kittel 2.48'); near('lead', M.METALS.lead * 1e9, 0.3500, 0.001, 'Kittel 3.50');
near('density of gold from its atoms, g/cm³', 4 * 196.96657 / M.NA / Math.pow(4.0782e-8, 3), 19.3, 0.003, 'CRC 19.3');
[25, 30, 38, 57].forEach((k, i) => is('gold strip ' + M.STRIPS[i] + ' m: cuts to one atom', M.lastCut(M.STRIPS[i]) === k, M.lastCut(M.STRIPS[i]), k, 'design sheet')); is('28 cm keeping a tenth', M.lastCut(0.28, 'gold', 0.1) === 9, M.lastCut(0.28, 'gold', 0.1), 9, 'design sheet');
is('atoms after cuts 28, 29, 30, 31', [28, 29, 30, 31].map(k => M.atomsAlong(0.28, 'gold', k)).join() === '4,2,1,1', [28, 29, 30, 31].map(k => M.atomsAlong(0.28, 'gold', k)).join(), '4,2,1,1');
is('copper and iron 30, lead 29', M.lastCut(0.28, 'copper') === 30 && M.lastCut(0.28, 'iron') === 30 && M.lastCut(0.28, 'lead') === 29, M.lastCut(0.28, 'lead'), 'lead is the odd one (1.49 atoms after 29)');
is('nearest cuts: nail hair red cell bacterium virus DNA', ['nail', 'hair', 'redcell', 'bacterium', 'virus', 'dna'].map(k => M.cutNear(0.28, M.THINGS.find(t => t.key === k).size)).join() === '5,12,15,17,21,27', ['nail', 'hair', 'redcell', 'bacterium', 'virus', 'dna'].map(k => M.cutNear(0.28, M.THINGS.find(t => t.key === k).size)).join(), '5,12,15,17,21,27', 'design sheet');

console.log('--- ENDS OF EVERY CONTROL, AND SPEED');
{ let ok = true, c = 0; const t = (...v) => { c++; if (!v.every(x => isFinite(x) && x >= 0)) ok = false; };
  for (const Tc of [0, 5, 20, 40, 60, 80]) { for (const air of [0, 1e-6, 1e-4, 1e-3, 1]) { const G = M.gasNew({ Tc, air }); M.gasAt(G, 1e-5); M.gasAt(G, 1e-3); M.gasAt(G, 1); t(M.halfTime(Tc, air), ...G.c, M.hits(Tc, air, 0.02).path); if (Math.abs(M.gasAmount(G) - 0.5) > 1e-6) ok = false; } for (const w of [0.5, 5]) for (const g of [0, 0.6]) t(M.meanHop_um(Tc, w, g, 30), M.eta(Tc, g)); }
  for (const pair of ['alcohol', 'water', 'beads']) for (const share of [0, 0.01, 0.5, 0.99, 1]) for (const turns of [0, 1, 50]) { const q = M.tubeAt({ pair, share, turns }); t(q.gap_cm, q.mass_g, q.warm_C); if (q.gap_cm > 100) ok = false; }
  for (const V of [0, 2, 12, 24]) for (const salt of [0, 0.02, 1]) for (const Tc of [10, 40]) { const S = M.voltNew({ Tc, salt }); M.voltStep(S, 600, V); t(S.H_mL, S.O_mL, S.I, S.wetH, S.wetO); }
  for (const oil of ['oleic', 'olive', 'paraffin']) for (const drops of [1, 8]) for (const dilution of [500, 4000]) for (const place of ['tray', 'pond']) { const f = M.filmOf({ oil, drops, dilution, place }); t(f.d, f.thick, f.area, M.patchAt(f, 0.1), M.patchTime(f)); }
  is('nothing negative, nothing broken', ok, c + ' states', 'all finite, ≥ 0'); }
{ const time = (name, make, f) => { const a = []; const s = make(); run(() => f(s), 30); run(() => { const t0 = performance.now(); f(s); a.push(performance.now() - t0); }, 60); a.sort((x, y) => x - y); is('ms a call, ' + name, a[30] < 2, a[30], '< 2 (middle of 60 calls)', 'this machine'); };
  time('gasAt, air, ×60', () => M.gasNew({ air: 1 }), G => M.gasAt(G, 1)); time('gasAt, 1/1000 air, 1 s', () => M.gasNew({ air: 0.001 }), G => M.gasAt(G, 1)); { const a = []; run(() => { const G = M.gasNew({ air: 0 }); M.gasAt(G, 1e-5); const t0 = performance.now(); M.gasAt(G, 7e-4); a.push(performance.now() - t0); }, 40); a.sort((x, y) => x - y); is('ms a call, gasAt, no air, 0.7 ms at once', a[20] < 2, a[20], '< 2', 'this machine'); }
  time('walkStep, 40 grains, 1 s', () => M.walkNew({ n: 40 }), W => M.walkStep(W, 1)); time('voltStep, 60 s', () => M.voltNew({}), S => M.voltStep(S, 60, 3)); time('standStep, 1 day', () => M.standNew(0.5), S => M.standStep(S, 86400)); time('100 flights', () => M.flightNew({ pAir: 1 }), F => run(() => M.flightNext(F), 100)); }
console.log(bad ? bad + ' of ' + n + ' FAILED' : 'all ' + n + ' passed'); process.exit(bad ? 1 : 0);
