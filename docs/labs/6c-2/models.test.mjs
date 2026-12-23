/* 6C-2: checks of models.js. node models.test.mjs → one line per check; the exit code is the number of failures.
   [P] a published number · [C] conservation · [E] both ends of the sliders · [H] a hand sum · [T] time */
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), box = vm.createContext({});                         // a bare VM: no window, no document, no console
vm.runInContext(fs.readFileSync(path.join(here, 'models.js'), 'utf8') + '\n;this.G = G6C2;', box);
const G = box.G, { particles: P, brownian: B, phases: H, temperature: T, total: Q, thermometer: X } = G;
let bad = 0, n = 0; const f = v => typeof v === 'number' ? (Math.abs(v) >= 1e5 || (v !== 0 && Math.abs(v) < 1e-3) ? v.toExponential(3) : String(+v.toPrecision(5))) : String(v);
const ok = (pass, text) => { n++; if (!pass) bad++; console.log((pass ? 'ok   ' : 'FAIL ') + text); };
const near = (text, got, want, tol, abs) => ok(Math.abs(got - want) <= (abs ? tol : tol * Math.abs(want)), `${text}: ${f(got)} against ${f(want)} (within ${abs ? f(tol) : f(tol * 100) + ' %'})`);
const head = t => console.log('\n' + t);

head('1 particles');
near('[P] air at 0 °C and 1 atm, particles per m3 (Loschmidt, CODATA)', P.MAT.air.n * 293.15 / 273.15, 2.686780111e25, 1e-5);
near('[P] gold: neighbour distance from the crystal edge 407.86 pm, nm', P.MAT.gold.d * 1e9, 0.40786 / Math.SQRT2, 0.001);
near('[P] gold balls fill the closest packing, pi/sqrt 18', P.filled('gold'), Math.PI / Math.sqrt(18), 0.003);
near('[P] water at 20 °C, density (NIST 998.2)', G.rhoWater(20), 998.21, 1e-4);
near('[H] water particles in 0.05 mL', P.count('water'), 0.05 * 0.9982 / 18.015 * 6.02214e23, 1e-3);
ok(P.lastCut('water') === 70 && P.lastCut('gold') === 71 && P.lastCut('air') === 60, `[H] last cut: water ${P.lastCut('water')}, gold ${P.lastCut('gold')}, air ${P.lastCut('air')} (70, 71, 60)`);
near('[H] at cut 60 water has this many left', P.leftAt('water', 60), 1447, 0.001); ok(P.leftAt('air', 60) === 1, '[H] at cut 60 the same size of air holds 1');
near('[H] ten cuts make the piece this many times thinner', P.widthAt(0) / P.widthAt(10), 10, 0.01);
for (const m of ['water', 'gold', 'air']) { const L = P.lastCut(m), a = P.at(m, 0), b = P.at(m, L), c = P.at(m, L + 5); ok(a.left === Math.floor(P.count(m)) && !a.last && b.left === 1 && b.last && c.cuts === L && c.left === 1, `[E] ${m}: cut 0 whole, cut ${L} one left, more cuts change nothing`); let good = true; for (let k = 0; k < L; k++) { const x = P.leftAt(m, k), y = P.leftAt(m, k + 1); if (k > 20 && (y > x - y || x - 2 * y > 1)) good = false; } ok(good, `[C] ${m}: at each cut the two halves add up to the whole (an odd one goes with the half thrown away)`); }

head('2 brownian');
for (const [t, e] of [[1, 1.73102], [2, 1.67506], [21, 0.977537], [59, 0.473172], [95, 0.297085]]) near(`[P] water at ${t} °C, viscosity mPa·s (NIST)`, B.etaWater(t) * 1e3, e, 0.004);
near('[P] Einstein 1905: 1 um speck, 17 °C, one direction, 1 s, um, with the viscosity he used (1.35 mPa·s)', Math.sqrt(2 * B.D(1, 17) * B.etaWater(17) / 1.35e-3) * 1e6, 0.8, 0.01);
near('[H] D of a 1 um speck at 20 °C, um2/s', B.D(1, 20) * 1e12, 1.380649e-23 * 293.15 / (6 * Math.PI * 1.002e-3 * 0.5e-6) * 1e12, 1e-3);
const mk = o => B.tracks({ slide: 'pollen', d: 1, Tc: 20, n: 1500, frames: 300, ...o });
for (const [d, t] of [[0.5, 20], [5, 20], [1, 2], [1, 60], [0.5, 60], [5, 2]]) near(`[E] ${d} um at ${t} °C, average distance in 10 s, tracks against the law, um`, B.meanOf(mk({ d, Tc: t }), 300).mean, B.meanDist(d, t, 10), 0.045);
const base = B.meanOf(mk({}), 300).mean; for (const [name, o] of [['stone', { slide: 'stone' }], ['soot', { slide: 'soot' }], ['sealed a year', { year: 1 }], ['lamp down', { lamp: 0.1 }]]) near(`[H] ${name}: the same dance as pollen, um`, B.meanOf(mk(o), 300).mean, base, 0.05);
{ const a = mk({ n: 40 }), b = mk({ n: 40, knock: 2 }), d = (k, i) => b[i][3 * k] - a[i][3 * k]; ok([0, 7, 39].every(i => Math.abs(d(63, i) - d(63, 0)) < 1e-9) && Math.abs(d(63, 0)) > 5 && Math.abs(d(300, 0)) < 0.01, `[H] a knock moves all specks together: ${f(d(63, 0))} um for each, 0 after a few seconds`); }
{ const g = B.meanOf(mk({ slide: 'germs', n: 300 }), 300).mean; ok(g > 10 * base, `[H] germs get ${f(g)} um away in 10 s, specks ${f(base)}`); near('[P] germs swim at, um/s, warm (BioNumbers 109418: 30 ± 12)', 27 * B.swimT(30), 30, 12, true); }
{ const s = B.tooBig(20, 10); near('[H] a speck this wide moves a tenth of itself in 10 s: check', B.meanDist(s, 20, 10) / s, 0.1, 1e-6); }
{ let k = 0, share = 1; const N = 70, J = 3; for (let j = 1; j <= J; j++) { const M = B.diveNew({ across: 5, seed: j }); share = 1 - M.ball.m / (M.ball.m + M.N); for (let i = 0; i < N; i++) { B.diveStep(M, 400); k += M.ball.m * M.ball.v.reduce((a, v) => a + v * v, 0) / N / J; } } near('[P] dive: the heavy ball has the same movement energy as one light particle, 3/2 kT (equipartition; less a little, as the box as a whole is at rest)', k / 2, 1.5 * share, 0.2);
  const M = B.diveNew({ across: 8, seed: 2 }), t0 = performance.now(); B.diveStep(M, 2000); ok(true, `[T] dive, ball 8 particles wide: ${M.N} particles, ${f((performance.now() - t0) / 2000)} ms a step`);
  const Z = B.diveNew({ across: 8, seed: 4 }); Z.bath = 0; const mom = () => [0, 1, 2].map(a => { let s = Z.ball.m * Z.ball.v[a]; for (let i = 0; i < Z.N; i++) s += Z.v[3 * i + a]; return s; }); const p0 = mom(), E0 = G.md.E(Z); B.diveStep(Z, 1500); const p1 = mom(); ok(p0.every((v, a) => Math.abs(v - p1[a]) < 1e-8), '[C] dive: what the ball gains the particles lose (total momentum steady to 1e-8)'); near('[C] dive: energy after 1,500 steps with no bath', G.md.E(Z), E0, 0.003); }

head('3 phases: the atoms');
near('[P] solid argon at 83 K, g/cm3 (SSHADE 1.622)', H.rhoSolid(83) / 1000, 1.622, 0.003);
near('[P] crystal edge at the melting point, pm (Wikipedia 546.91)', Math.cbrt(4 * 39.948e-3 / (6.02214076e23 * H.rhoSolid(83.81))) * 1e12, 546.91, 0.001);
near('[P] density in the force model’s units at melting, liquid (Schultz & Kofke 0.8454)', 1416.8 / 39.948e-3 * 6.02214076e23 * 0.3405e-9 ** 3, 0.84535, 0.01);
near('[P] and solid (0.9608)', H.rhoSolid(83.81) / 39.948e-3 * 6.02214076e23 * 0.3405e-9 ** 3, 0.960765, 0.01);
near('[P] model melting point 0.69455 × 119.8 K against real argon, K', 0.69455 * 119.8, 83.8058, 0.01);
const run = (state, TK, seed, gas) => { const M = H.boxNew({ state, T: TK, seed, gas }); H.boxRun(M, M.need); let v = 0, w = 0, j = 0, c = 0; const K = 20; for (let i = 0; i < K; i++) { H.boxRun(M, 100); v += H.speed(M) / K; w += H.inWindow(M).length / K; } return { M, v, w, c: H.crowd(M), s: H.strayed(M), j: H.jumble(M) }; };
for (const [T0, seed] of [[77.35, 1], [77.35, 2], [83.7, 3]]) { const R = run('solid', T0, seed); ok(R.c.neighbours > 11.8 && R.c.neighbours < 12.1 && R.s.nm < 0.09 && R.j < 0.09, `[E] solid at ${T0} K, seed ${seed}: ${R.M.N} atoms, neighbours ${f(R.c.neighbours)}, strayed ${f(R.s.nm)} nm in ${f(R.s.ps)} ps, jumble ${f(R.j)}`); near('     its speed, m/s', R.v, H.vrms('ar', T0), 0.02); }
let Dl = 0; for (const [T0, seed] of [[83.9, 1], [85.5, 2], [87.2, 3], [85.5, 4]]) { const R = run('liquid', T0, seed); if (T0 < 86) Dl += R.s.nm ** 2 * 1e-18 / (6 * R.s.ps * 1e-12) / 3; ok(R.c.neighbours > 9 && R.c.neighbours < 11.2 && R.s.nm > 0.3 && R.j > 0.17, `[E] liquid at ${T0} K, seed ${seed}: ${R.M.N} atoms, neighbours ${f(R.c.neighbours)}, strayed ${f(R.s.nm)} nm in ${f(R.s.ps)} ps, jumble ${f(R.j)}`); near('     its speed, m/s', R.v, H.vrms('ar', T0), 0.02); }
near('[P] how fast liquid argon mixes, 1e-9 m2/s (measured near 84 K: 1.6 to 2.1)', Dl * 1e9, 1.8, 0.35);
for (const [T0, gas] of [[293.15, 'ar'], [88, 'ar'], [293.15, 'he'], [77.35, 'he']]) { let w = 0; const S = 6; let nb = 0; for (let s = 1; s <= S; s++) { const M = H.boxNew({ state: 'gas', T: T0, gas, seed: s }); for (let i = 0; i < 60; i++) { H.boxRun(M, 200); w += H.inWindow(M).length / 60 / S; } nb = Math.max(nb, H.crowd(M).neighbours); } near(`[E] ${gas} gas at ${T0} K: atoms in the window, on average`, w, H.expected('gas', T0, gas), 0.25); }
near('[P] argon gas at 87.3 K, atoms in the window from the NIST density 5.7736 g/L', H.expected('gas', 87.302), 5.7736e3 / 39.948 * 6.02214e23 * H.winV, 0.04);
{ const M = H.boxNew({ state: 'liquid', T: 85.5, seed: 6 }); H.boxRun(M, M.need); M.bath = 0; const E0 = H.energy(M), K0 = 1.5 * M.N * M.Ts; for (let i = 0; i < 2000; i++) H.step(M); ok(Math.abs(H.energy(M) - E0) / K0 < 0.02, `[C] liquid, 2,000 steps with no bath: energy drifts by ${f(Math.abs(H.energy(M) - E0) / K0 * 100)} % of the movement energy`); let p = 0; for (let a = 0; a < 3; a++) { let s = 0; for (let i = 0; i < M.N; i++) s += M.v[3 * i + a]; p = Math.max(p, Math.abs(s)); } ok(p < 1e-8, '[C] and the box as a whole stays at rest'); }
{ const a = H.boxNew({ state: 'liquid', T: 85, seed: 9 }), b = H.boxNew({ state: 'liquid', T: 85, seed: 9 }); H.boxRun(a, 300); for (let i = 0; i < 60; i++) H.boxRun(b, 5); ok(a.x.every((v, i) => v === b.x[i]), '[H] the same seed gives the same atoms, however the work is sliced'); }
for (const st of ['solid', 'liquid']) { const M = H.boxNew({ state: st, T: st === 'solid' ? 77.35 : 85.5 }), t0 = performance.now(); H.boxRun(M, M.need); const t1 = performance.now(); H.boxRun(M, 1000); const ms = (performance.now() - t1) / 1000; ok(ms * 4 < 8, `[T] ${st}: getting ready ${f(t1 - t0)} ms in all, then ${f(ms)} ms a step, ${f(ms * 4)} ms for the 4 steps of a frame`); }

head('3 phases: the balloon');
near('[P] speed at 20 °C, rms, m/s (hand: 428)', H.vrms('ar', 293.15), 428, 0.003); near('[H] at −196 °C', H.vrms('ar', 77.35), 220, 0.003);
{ const m = H.balloonNew('ar').mass; near('[P] 1 L of argon at 20 °C, g (NIST 1.6617 g/L)', m * 1e3, 1.6617, 0.002); near('[P] as liquid at its boiling point, mL', m / H.rhoLiquid(87.302) * 1e6, 1.6617 / 1.3954, 0.002); near('[H] as solid at −196 °C, mL', m / H.rhoSolid(77.35) * 1e6, 1.6607 / 1.6435, 0.002); near('[H] helium at −196 °C, mL', (() => { const b = H.balloonNew('he'); H.balloonStep(b, -0.05, 200); return b.V.all * 1e6; })(), 1000 * 77.35 / 293.15, 0.002); }
near('[P] energy to boil + warm the gas to 20 °C, kJ/mol (NIST enthalpies)', (H.AR.Lb + H.AR.cpG * (293.15 - 87.30)) / 1000, 6.0850 + 4.69469, 0.005);
for (const [gas, h] of [['ar', -0.05], ['ar', -0.01], ['ar', 0.01], ['ar', 0.055], ['ar', 0.2], ['he', -0.05], ['he', 0.2]]) {
  const b = H.balloonNew(gas); let worst = 0, mass = 0; for (let i = 0; i < 24000; i++) { H.balloonStep(b, h, 0.1); worst = Math.max(worst, Math.abs(b.heat - (b.H - b.H0))); if (gas === 'ar') { const V = b.V, m = V.liquid * H.rhoLiquid(b.T) + V.solid * H.rhoSolid(Math.min(b.T, 83.81)) + V.gas * H.rhoGas('ar', b.T); mass = Math.max(mass, Math.abs(m / b.mass - 1)); } }
  ok(worst < 1e-6 && mass < 1e-9, `[C] ${gas}, tip ${f(h * 100)} cm from the liquid: heat out = energy lost, nothing used up; ends at ${f(b.T - 273.15)} °C, ${f(b.V.all * 1e6)} mL (${b.g === 1 ? 'gas' : b.s === 1 ? 'solid' : b.l === 1 ? 'liquid' : 'mixed'})`);
  near('     it ends at the cold around it, K', b.T, H.mistT(h), 0.5, true); for (let i = 0; i < 3000; i++) H.balloonStep(b, 0.3, 0.1); near('     lifted out, the balloon is full again, mL', b.V.all * 1e6, 1000, 0.002);
}
ok(H.mistT(H.heightFor(85)) - 85 < 1e-9 && H.heightFor(87.3) > H.heightFor(83.81), `[H] argon stays liquid between ${f(H.heightFor(83.81) * 100)} and ${f(H.heightFor(87.3) * 100)} cm above the liquid nitrogen`);

head('4 temperature');
near('[P] rms speed law: nitrogen at 30 °C, m/s (OpenStax 519)', Math.sqrt(3 * G.R * 303 / 0.028), 519, 0.002); near('[P] oxygen at −23 °C (OpenStax 441)', Math.sqrt(3 * G.R * 250 / 0.032), 441, 0.002);
near('[P] absolute zero from two exact points, °C', T.ruler([{ Tc: -150, value: T.number(-150) }, { Tc: 500, value: T.number(500) }]).zero, -273.15, 1e-9);
near('[H] argon at 20 °C, average, m/s', T.mean('ar', 20), 394, 0.003); near('[H] helium', T.mean('he', 20), 1245, 0.003); near('[H] argon at 300 °C', T.mean('ar', 300), 551, 0.003);
for (const [t, k] of [[-150, 0.42], [100, 1.27], [300, 1.96], [500, 2.64]]) near(`[H] energy number at ${t} °C`, T.number(t), k, 0.005, true);
for (const g of ['he', 'ne', 'ar', 'xe']) for (const t of [T.GAS[g].min, 500]) { const v = T.speeds(g, t, 40000, 7), m = v.reduce((a, b) => a + b, 0) / v.length, k = T.runNumber(g, v); ok(Math.abs(m / T.mean(g, t) - 1) < 0.01 && Math.abs(k.value / T.number(t) - 1) < 0.015, `[E] ${g} at ${t} °C, 40,000 atoms: average ${f(m)} m/s (law ${f(T.mean(g, t))}), energy number ${f(k.value)} (law ${f(T.number(t))}), crossing in ${f(1000 / m)} ms`); }
near('[H] 20 against 300 °C: the colder atom wins', T.beats('ar', 20, 'ar', 300), 0.30, 0.01, true); near('[H] equal ovens: nobody', T.beats('ar', 20, 'ar', 20), 0.5, 1e-9);
for (const [a, ta, b, tb] of [['ar', 20, 'ar', 500], ['ar', 20, 'ar', -150], ['he', 20, 'ar', 300], ['ne', 20, 'ar', 20]]) { const p = T.speeds(a, ta, 60000, 3), q = T.speeds(b, tb, 60000, 4); let c = 0; for (let i = 0; i < p.length; i++) if (p[i] > q[i]) c++; near(`[E] ${a} ${ta} °C beats ${b} ${tb} °C, 60,000 pairs against the exact answer`, c / p.length, T.beats(a, ta, b, tb), 0.008, true); }
near('[H] half the atoms are slower than the middle speed: share below the average', T.share('ar', 20, T.mean('ar', 20)), 0.533, 0.002, true);

head('5 total');
near('[P] ice at 0 °C needs an equal mass of water at this temperature, °C (Black 1762: 176 °F = 80 °C)', Q.enough(1) / Q.ICE, 80, 0.01);
near('[P] energy to melt ice, J/g (333.55)', Q.LF / 1000, 333.55, 0.002); near('[P] energy in water from 0 to 95 °C, kJ/kg (NIST 7.1719 kJ/mol)', Q.C * 95 / 1000, 7.17191 / 18.0153 * 1000, 0.003);
near('[H] 200 mL at 95 °C melts, g', Q.could(0.2, 95) * 1000, 238, 0.003); near('[H] 2 L at 20 °C could melt, g', Q.could(2, 20) * 1000, 501, 0.003); near('[H] and ends at, °C', Q.final(2, 20).T, 7.0, 0.05, true);
for (const [t, v] of [[20, 1.20], [40, 0.60], [80, 0.30], [95, 0.25]]) near(`[H] litres at ${t} °C that just melt 300 g`, Q.enough(t), v, 0.01);
for (const [ves, V, t] of [['mug', 0.1, 95], ['mug', 0.4, 95], ['mug', 0.1, 5], ['mug', 0.4, 5], ['bowl', 0.2, 2], ['bowl', 0.2, 95], ['bowl', 3, 2], ['bowl', 3, 95]]) { const R = Q.run({ V, Tc: t, vessel: ves, every: 30 }), a = R.account, m = R.rows[R.rows.length - 1].ice; ok(Math.abs(a.water + a.melting - a.start) < 1e-6 && Math.abs(m - R.end) < 0.0025, `[C][E] ${ves} ${V} L at ${t} °C: energy adds up to 1e-6 J; ice left ${f(m * 1000)} g, from the energy sum alone ${f(R.end * 1000)}; finished in ${R.done == null ? 'over 120' : f(R.done / 60)} min`); }
{ const a = Q.run({ V: 0.2, Tc: 95, vessel: 'mug' }), b = Q.run({ V: 2, Tc: 20, vessel: 'bowl' }), c = Q.crossing(a, b); ok(a.at60 < b.at60 && a.end > b.end && c > 120, `[H] the surprise happens: after 1 min ${f(a.at60 * 1000)} g against ${f(b.at60 * 1000)}; the bowl overtakes at ${f(c / 60)} min; at the end ${f(a.end * 1000)} against ${f(b.end * 1000)} g`); }
{ const M = { V: 0.2, Tc: 95 }, got = [[2, 5], [2, 20], [2, 9.5], [2, 0]].map(([V, Tc]) => Q.answer(M, { V, Tc })).join(','); ok(got === 'mug,bowl,same,mug', `[E] answers for a bowl of 2 L at 5, 20, 9.5, 0 °C: ${got}; both big and hot: ${Q.answer({ V: 0.4, Tc: 95 }, { V: 3, Tc: 20 })}`); }

head('6 thermometer');
{ const V = X.LIQ.kerosene.b; near('[P] kerosene, growth per °C (Engineering ToolBox)', V, 0.00099, 1e-9); near('[P] the same law for mercury: a bulb holds this many degree-lengths (NBS Monograph 150: 6,222)', 1 / (0.00018 - 3 * 7.9e-6), 6222, 0.04); near('[P] borosilicate glass, volume growth per °C (3 × 3.3e-6, Wikipedia)', X.GLASS.g, 9.9e-6, 0.02); }
for (const [v, d, r] of [[0.3, 0.5, 1.5], [0.3, 0.7, 0.78], [1, 0.5, 5], [0.1, 1, 0.126]]) near(`[H] ${v} mL bulb, ${d} mm tube: mm per °C`, X.rise(v, d) * 1e3, r, 0.03);
for (const v of X.BULBS) for (const d of X.TUBES) { const h0 = X.heightAt(v, d, 0), h1 = X.heightAt(v, d, 100), grow = (h1 - h0) * X.area(d) * 1e9, want = v * 1000 * 0.098; ok(Math.abs(grow / want - 1) < 1e-9 && Math.abs(X.reading(X.heightAt(v, d, 37), h0, h1) - 37) < 1e-9, `[C][E] ${v} mL, ${d} mm: the extra ${f(want)} mm3 is all in the tube; at 100 °C the red stands ${f(h1 * 1000)} mm up a 200 mm tube: ${X.fits(v, d)}${X.fits(v, d) === 'over' ? ', out of the top at ' + f(X.overAt(v, d)) + ' °C' : ''}`); }
near('[H] 1.0 mL bulb in 5 mL at 70 °C cools it by, °C', X.dip({ V: 1, drink: 5, Tc: 70 }).cools, 5.3, 0.1, true); near('[H] in 250 mL, °C', X.dip({ V: 1, drink: 250, Tc: 70 }).cools, 0.12, 0.01, true);
for (const [V, drink, Tc] of [[0.1, 5, 95], [0.1, 250, 5], [1, 5, 95], [1, 250, 95], [1, 5, 0]]) { const R = X.dip({ V, drink, Tc }), a = R.account; ok(Math.abs(a.gave - a.took - a.room) < 1e-7, `[C][E] ${V} mL bulb in ${drink} mL at ${Tc} °C: energy adds up; within half a degree of the drink after ${R.still == null ? 'over 180' : f(R.still)} s (tau ${f(R.tau)} s)`); }
near('[H] particles that still fit at 100 °C, of 1,000', X.stillFit(100), 910, 0.001);
console.log(`\n${n - bad} of ${n} checks passed`); process.exitCode = bad;
