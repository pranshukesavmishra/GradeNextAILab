/* Tests of model1.js. node test1.mjs   Every published or hand-worked number carries its source. */
import { readFileSync } from 'node:fs'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
const t00 = performance.now(), ctx = { Math, Float64Array, Uint8Array, Object, JSON, Number, Infinity, Array };
vm.createContext(ctx); vm.runInContext(readFileSync(fileURLToPath(new URL('./model1.js', import.meta.url)), 'utf8').replace(/typeof globalThis !== 'undefined' \? globalThis : this/, 'this'), ctx);   // a bare room: no page, no clock
const M = ctx.M7B1; let n = 0, bad = 0;
const ok = (name, c, got) => { n++; if (!c) { bad++; console.log('FAIL  ' + name + '   got ' + JSON.stringify(got)); } };
const near = (name, got, want, tol) => ok(name + ' = ' + want + ' ± ' + tol, Math.abs(got - want) <= tol, got);
const run = (k, s, o, T, each) => { for (let t = 0; t < T; t++) { M[k].step(s, typeof o === 'function' ? o(s, t) : o, 1); if (each) each(s, t); } return s; };
const sum = o => Object.values(o).reduce((a, b) => a + b, 0);

/* ---- A. published and hand-worked numbers ---- */
near('A1 mL of gas per mmol at 20 °C (ideal gas, R 8.314, 1 atm)', M.VM, 24.05, 0.01);
near('A2 0.10 g Mg: 0.10/24.305 × 24.05 = 98.9 mL of hydrogen, less what stays dissolved', M.chemRun('mg_hcl').gasEnd_mL, 98.6, 0.5);
near('A3 steam takes 1,670 times the room of water (steam tables: 0.5977 and 998.2 kg/m³)', M.boil.RATIO, 1670, 2);
near('A4 and its molecules are 11.9 times farther apart (cube root)', M.boil.SPACING, 11.9, 0.05);
near('A5 share of copper in the blue crystals (63.546/249.68)', M.nail.CU_SHARE, 0.2545, 0.0002);
near('A6 share of water in the blue crystals (90.08/249.68; Mettler TGA note reports 35.6 % measured)', 5 * 18.015 / M.SUB.cuso4_5.M, 0.3608, 0.0003);
near('A7 iron to sulfur in FeS by mass (55.845/32.06)', M.glow.RATIO, 1.742, 0.001);
near('A8 7.0 g iron + 4.0 g sulfur, mixed: 11.0/(7/7.87 + 4/2.07) = 3.90 g/mL', M.glow.before(4).density, 3.90, 0.02);
near('A9 acid + alkali: ΔH −55.84 kJ/mol (NBS); 2 mmol in 10 mL → +2.67 °C before losses', M.well.run({ bottle: 'acid', well: 'naoh', k: 1 }).dTideal, 2.67, 0.02);
near('A10 magnesium hydroxide + acid, 1.0 g: 17.15 mmol × 114.0 kJ/mol ÷ 433 J/K = +4.5 °C', M.pair.run('vanish').R.dT, 4.4, 0.15);
near('A11 it leaves 17.15 mmol of MgCl2·6H2O (203.3 g/mol) = 3.49 g', M.pair.run('vanish').R.dry_g, 3.49, 0.01);
near('A12 1.0 g of salt: 17.1 mmol × 3.88 kJ/mol ÷ 433 J/K = −0.15 °C', M.pair.run('vanish').L.dT, -0.15, 0.01);
near('A13 4.2 g baking soda in vinegar: 50 mmol × 31.1 (less 3.9 mmol kept dissolved) ÷ 433 J/K = −3.4 °C before losses', M.pair.run('bubbles').R.dT, -3.3, 0.2);
near('A14 water at 60 °C has vapour pressure 19.9 kPa (steam tables)', M.psat(60), 19.93, 0.15);
near('A15 carbon dioxide dissolves to 0.039 mol/L at 20 °C, 1 atm (CRC: 1.69 g/L)', M.co2Sat(20) * 44.009, 1.69, 0.06);
near('A16 blue crystals: vapour pressure 7.8–7.9 mmHg at 25 °C (from NBS ΔG)', M.pHyd(2, 25) / 0.133322, 7.9, 0.1);
{ const T1 = i => { let T = 50; while (M.pHyd(i, T) < 101.325) T += 0.1; return T; };
  near('A17 loses its first two waters at 1 atm near 100 °C', T1(2), 101, 3); near('A18 the next two near 109 °C (Wikipedia, CRC)', T1(1), 107, 4); near('A19 the last near 200 °C (Wikipedia)', T1(0), 209, 12); }
near('A20 water added to the white powder: 79.1 kJ/mol (NBS)', M.hydHeat(5) / 1000, 79.1, 0.1);
near('A21 12.5 g of blue crystals dry to 7.99 g', run('dish', M.dish.init({ sample: 'cuso4', N: 40 }), { lamp: 1 }, 1500).mass_g, 7.99, 0.01);
near('A22 a salt solution full of salt boils at 108.7 °C (CRC)', Math.max(...M.physRun('salt', { solid_g: 20 }).rows.map(r => r.T)), 108.7, 0.3);
near('A23 magnesium gains 65.8 % on burning (40.304/24.305)', M.chemRun('mg_o2').rows.at(-1).m.MgO / 0.1, 1.658, 0.001);
near('A24 0.05 mol HCl + NaOH at 0.01 mol/L in a glass flask: 0.25 mmol × 55.84 ÷ 301 J/K = +0.046 °C', M.chemRun('hcl_naoh').dT, 0.046, 0.002);
near('A25 25 mL + 25 mL of 1.0 mol/L acid and alkali in the flask: +4.6 °C', M.chemRun('hcl_naoh', { c: 1, c2: 1 }).dT, 4.6, 0.1);
near('A26 100 mL of carbon dioxide weighs 183 mg', M.gasMass_mg('CO2', 100), 183, 0.5);
near('A27 4 g of crystals per 100 mL puts 0.153 g of copper in 15 mL', M.nail.run({ metal: 'nail', g100: 4, depth_cm: 4 }).cu0_mg, 152.7, 0.3);
{ const r = M.chemRun('mg_hcl', { m: 0.0312 }); near('A28 3 cm of ribbon in 1 mol/L acid, 60 s: 22 mL (Save My Exams results table)', r.at(60).gas_mL, 22, 2); near('A29 30 s: 15 mL (same table)', r.at(30).gas_mL, 15, 3); }

/* ---- B. atoms ---- */
for (const k of Object.keys(M.atoms.RX)) { ok('B atoms balance: ' + k, M.atoms.balanced(k), [M.atoms.before(k), M.atoms.after(k)]); ok('B counts equal: ' + k, JSON.stringify(Object.entries(M.atoms.before(k)).sort()) === JSON.stringify(Object.entries(M.atoms.after(k)).sort())); }
{ M.atoms.RX.wrong = { L: [[1, 'Mg'], [1, 'O2']], R: [[1, 'MgO']] }; ok('B the proof can fail: Mg + O2 → MgO is caught', !M.atoms.balanced('wrong')); delete M.atoms.RX.wrong; }

/* ---- C. tab 1 ---- */
for (const W of [0, 100, 300, 600]) for (const ice of [0, 40, 100]) {
  const s = M.boil.init({ ice_g: ice, water_g: 160 }); let low = 1e9, high = -1e9, good = true;
  run('boil', s, (q, t) => ({ W, over: t % 900 < 700, jacket: t % 600 > 450 ? 1 : 0 }), 3600, q => { low = Math.min(low, q.T, q.Ttube, q.Tcol); high = Math.max(high, q.T, q.Ttube, q.Tcol); if (!(q.gas_mL >= -1e-9 && q.gas_mL <= 25.001 && q.water >= 0 && q.ice >= 0 && q.col >= 0 && q.air >= 0 && q.stm >= 0)) good = false; });
  const a = M.boil.audit(s), id = ' at ' + W + ' W, ' + ice + ' g ice'; ok('C mass' + id, Math.abs(a.massErr) < 1e-6, a); ok('C energy within 2 %' + id, Math.abs(a.energyErr) < 0.02, a); ok('C air' + id, Math.abs(a.airErr) < 1e-6, a); ok('C 0–100 °C' + id, low > -0.01 && high < 100.01, [low, high]); ok('C tube 0–25 mL' + id, good);
}
{ const s = M.boil.init({ ice_g: 40, water_g: 160 }); let held = true; run('boil', s, { W: 300, over: true, jacket: 0 }, 900, q => { if (q.ice > 0.5 && q.T > 0.01) held = false; }); ok('C stays at 0 °C while ice is left', held); const full = s.gas_mL, air = s.air_mL; ok('C tube is full at the boil', full > 24.9, full); run('boil', s, { W: 300, over: true, jacket: 1 }, 25); ok('C jacket: at least 20 mL vanishes, 1–2.5 mL of air stays', full - s.gas_mL > 20 && s.gas_mL > 1 && s.gas_mL < 2.5, s.gas_mL); ok('C the air that stays is the air that was there', Math.abs(s.air_mL / air - 293 / 373) < 0.25, [air, s.air_mL]);
  const c = M.boil.init({ ice_g: 40, water_g: 160 }); while (c.T < 60) M.boil.step(c, { W: 300, over: true, jacket: 0 }, 1); const g = c.gas_mL; run('boil', c, { W: 0, over: false, jacket: 1 }, 40); ok('C gas caught at 60 °C stays (over 70 % of it)', g > 0.5 && c.gas_mL / g > 0.7, [g, c.gas_mL]); }
{ const a = M.boil.init({ ice_g: 40, water_g: 160 }), b = M.boil.init({ ice_g: 40, water_g: 160 }), o = { W: 600, over: true, jacket: 0 }; for (let t = 0; t < 300; t++) M.boil.step(a, o, 1); for (let t = 0; t < 18000; t++) M.boil.step(b, o, 1 / 60); near('C step size does not matter (1 s against 1/60 s), °C', a.T, b.T, 0.3); }

/* ---- D. tab 2 ---- */
for (const metal of ['nail', 'wool', 'wire']) for (const g100 of [0, 0.5, 4, 8]) for (const depth_cm of [0, 0.5, 5]) {
  const r = M.nail.run({ metal, g100, depth_cm }); let prev = -1, good = true; for (let t = 0; t <= 7200; t += 100) { const q = r.at(t); if (q.cu_mg < prev - 1e-9 || q.cuLeft_mg < -1e-9 || q.blue < -1e-9 || q.blue > 1 + 1e-9 || Math.abs(q.cu_mg + q.cuLeft_mg - r.cu0_mg) > 1e-6 || Math.abs(q.cu_mg / 63.546 - q.fe_mg / 55.845) > 1e-9) good = false; prev = q.cu_mg; }
  ok('D copper only moves; one iron atom out for each copper in: ' + [metal, g100, depth_cm], good); const e = r.at(7200); ok('D nothing where nothing can happen: ' + [metal, g100, depth_cm], metal !== 'wire' && g100 > 0 && depth_cm > 0 ? e.cu_mg > 1 : e.cu_mg === 0, e.cu_mg);
}
{ const f = (m, g, d, t) => M.nail.run({ metal: m, g100: g, depth_cm: d }).at(t).cu_mg; near('D half the crystals, half the copper', f('nail', 2, 4, 7200) / f('nail', 4, 4, 7200), 0.5, 0.02); ok('D steel wool is at least 5 times faster', f('wool', 4, 4, 300) > 5 * f('nail', 4, 4, 300)); ok('D a nail’s liquid is paler, not colourless, after 1 h', M.nail.run({ metal: 'nail', g100: 4, depth_cm: 5 }).at(3600).blue > 0.4); ok('D the nail gains', M.nail.run({ metal: 'nail', g100: 4, depth_cm: 5 }).at(3600).dmetal_mg > 0); near('D 0.09 g on the nail after 2 h (the sheet’s problem)', f('nail', 4, 4, 7200), 91, 5); }

/* ---- E. tab 3 ---- */
{ const want = { acid: { soda: 'bubbles', cacl: 'none', naoh: 'warm', cuso: 'none' }, carb: { soda: 'none', cacl: 'solid', naoh: 'none', cuso: 'solid' }, water: { soda: 'none', cacl: 'none', naoh: 'none', cuso: 'none' } }; let re = 0;
  for (const b in want) for (const w in want[b]) for (const k of [1, 0.5, 0.25]) { const r = M.well.run({ bottle: b, well: w, k }); ok('E sign ' + [b, w, k], r.sign === want[b][w], [r.sign, r.dT]); if (k === 1 && r.reacts) re++; for (let t = 0; t <= 300; t += 5) { const q = r.at(t); if (!(q.bub >= 0 && q.bub <= 1 && q.cloud >= 0 && q.cloud <= 1 && q.gas_mL >= 0 && q.T > 18 && q.T < 24)) ok('E range ' + [b, w, k, t], false, q); } }
  ok('E four of the twelve react', re === 4, re); const g = k => M.well.run({ bottle: 'acid', well: 'soda', k }); ok('E full strength cools, quarter strength hardly fizzes', g(1).dT < -0.3 && g(0.25).faint && !g(1).faint && g(0.25).maxGas_mLps < 0.05 * g(1).maxGas_mLps, [g(1).dT, g(0.25).maxGas_mLps]);
  near('E gas at full strength: (2.00 − 0.378 mmol kept) × 24.05', g(1).at(300).gas_mL, 39.0, 0.6); near('E the probe peaks a little below 2.67 °C', M.well.run({ bottle: 'acid', well: 'naoh', k: 1 }).dT, 2.55, 0.08); ok('E acid on copper SULFATE would cool by about half a degree', M.well.run({ bottle: 'acid', well: 'cuso', k: 1, salt: 'sulfate' }).dT < -0.3); }

/* ---- F. tab 4 ---- */
{ const b = M.pair.run('bubbles'); ok('F both glasses fizz at first', b.L.at(5).bub > 0.5 && b.R.at(5).bub > 0.5, [b.L.at(5).bub, b.R.at(5).bub]); near('F fizzy water stays near room temperature', b.L.dT, -0.25, 0.12); near('F 50 mmol of sodium acetate = 4.10 g', b.R.dry_g, 4.10, 0.01);
  const c = d => M.pair.run('colour', { drops: d }).L; ok('F green from 2 to 10 drops, blue at 0', !c(0).green && [2, 3, 5, 8, 10].every(d => c(d).green), c(1)); for (let d = 1; d <= 10; d++) ok('F more vinegar, less blue ' + d, c(d).yellow > c(d - 1).yellow);
  ok('F each pair is split by exactly one tool', ['bubbles', 'colour', 'vanish'].every(p => ['lime', 'thermo', 'paper', 'dry'].filter(t => M.pair.splits(p, t)).length === 1)); }

/* ---- G. tab 5 ---- */
for (const S of [1, 2, 3, 4, 5, 6]) {
  let g = M.glow.init({ S_g: S }), ig = 0; while (!g.lit && ig < 400) { M.glow.step(g, { burner: 1 }, 1); ig++; } ok('G lights in 40–120 s, S ' + S, ig > 40 && ig < 120, ig);
  let lit = 0; run('glow', g, { burner: 0 }, 300, q => { if (q.lit) lit++; }); const a = M.glow.after(g), au = M.glow.audit(g); ok('G burner gone, it runs to the end, 8–30 s, S ' + S, g.done && lit >= 8 && lit <= 30, lit); ok('G mass and heat kept, S ' + S, Math.abs(au.massErr) < 1e-9 && Math.abs(au.energyErr) < 0.02, au);
  const fe = Math.max(0, 7 - 1.7419 * S); near('G iron left over, S ' + S, a.Fe_g, fe, 0.05); ok('G magnet: nothing worth seeing at 4 g or more, some below, S ' + S, S >= 4 ? a.pull < 0.01 : a.pull > 0.1, a.pull);
  const e = run('glow', M.glow.init({ S_g: S }), (q, t) => ({ burner: t < ig - 12 ? 1 : 0 }), 300), b = M.glow.before(S), x = M.glow.after(e); ok('G taken away too soon: still the mixture, S ' + S, e.never && e.front < 0.01 && Math.abs(x.pull / b.pull - 1) < 0.02, [e.front, x.pull, b.pull]);
}
near('G product with 4 g of sulfur, g/mL', M.glow.after(run('glow', M.glow.init({ S_g: 4 }), { burner: 1 }, 200)).density, 4.84, 0.03);

/* ---- H. tab 6 ---- */
for (const lamp of [0, 0.3, 0.6, 1]) { const s = run('dish', M.dish.init({ sample: 'cuso4', N: 40 }), { lamp }, 3600), a = M.dish.audit(s); let good = true; s.w.forEach((w, k) => { if (s.on[k] && !(w >= 0 && w <= 5)) good = false; }); ok('H mass and heat kept, lamp ' + lamp, Math.abs(a.massErr) < 1e-6 && Math.abs(a.energyErr) < 0.02, a); ok('H 0–5 waters, 20–251 °C, lamp ' + lamp, good && s.T > 19.9 && s.T < 251, s.T); if (lamp === 0) ok('H blue crystals keep in room air', s.mass_g > 12.49, s.mass_g); }
{ const s = run('dish', run('dish', M.dish.init({ sample: 'cuso4', N: 40 }), { lamp: 1 }, 1200), { lamp: 0 }, 900); M.dish.wet(s, 20, 20, 0.05); let pk = 0; run('dish', s, { lamp: 0 }, 12, q => { pk = Math.max(pk, ...q.dT); }); let blue = 0, far = 0; s.w.forEach((w, k) => { if (w > 4) blue++; }); far = s.w[5 * 40 + 20]; ok('H one drop: a small blue spot, hot, the rest stays white', blue >= 8 && blue <= 16 && pk > 25 && pk < 80 && far < 0.5, [blue, pk, far]);
  for (let q = 0; q < 95; q++) { const r = 18 * Math.sqrt(q / 95), a = q * 2.39996; M.dish.wet(s, Math.round(20 + r * Math.sin(a)), Math.round(20 + r * Math.cos(a)), 0.05); M.dish.step(s, { lamp: 0 }, 0.5); } run('dish', s, { lamp: 0 }, 20); ok('H 4.8 mL of water makes it blue again, near 12.5 g', s.wMean > 4.4 && Math.abs(s.mass_g - 12.5) < 0.4, [s.wMean, s.mass_g]); for (let c = 0; c < 3; c++) { run('dish', s, { lamp: 1 }, 1500); near('H dried again ' + c, s.mass_g, 7.99, 0.02); M.dish.wet(s, 12, 20, 3); run('dish', s, { lamp: 0 }, 300); } const a = M.dish.audit(s); ok('H still balanced after three rounds', Math.abs(a.massErr) < 1e-6 && Math.abs(a.energyErr) < 0.02, a); }
{ const go = (sample, l) => run('dish', M.dish.init({ sample, N: 40 }), { lamp: l }, 1200), cool = s => run('dish', s, { lamp: 0 }, 1200); const w = go('wax', 0.5); ok('H wax melts, and sets again', w.wMean > 0.99 && cool(w).wMean < 0.01 && w.mass_g === 12, w.wMean); const s = go('sugar', 1); ok('H sugar blackens and stays black', s.wMean > 0.95 && cool(s).wMean > 0.95, s.wMean); ok('H sugar at 135 °C has hardly browned', go('sugar', 0.5).wMean < 0.1); const c = M.dish.init({ sample: 'chalk', N: 40 }); for (let q = 0; q < 1600; q++) M.dish.grind(c, q % 40, (q / 40) | 0); ok('H chalk grinds to powder and stays, same mass', cool(c).wMean > 0.99 && c.mass_g === 10, c.wMean); }

/* ---- I. tab 7 ---- */
for (let c = 1; c <= 4; c++) { const st = Object.keys(M.STORIES).filter(k => M.fits(c, k).ok), su = M.table.map(q => q.key).filter(k => M.fits(c, k).ok); ok('I one story and one substance fit case ' + c, st.length === 1 && st[0] === M.cases[c].story && su.length === 1 && su[0] === M.cases[c].solid, [st, su]);
  const v = []; for (let i = 0; i < 300; i++) { const q = M.measure(c, 'density', i); v.push(q.value); if (Math.abs(q.value / M.SUB[M.cases[c].solid].rho - 1) > 0.1) ok('I density within 10 %', false, q); ok('I density row found', M.identify({ rho: q.value }).best === M.cases[c].solid, [c, q.value]); } ok('I readings scatter, and repeat for the same n', new Set(v).size > 2 && M.measure(c, 'density', 7).value === M.measure(c, 'density', 7).value, v.slice(0, 6)); }
ok('I the clear liquid of case 1 dries to salt', M.fits(1, 'nacl', 'dried').ok && !M.fits(1, 'caco3', 'dried').ok); ok('I looks alone do not name a white solid', M.table.filter(q => M.fits(1, q.key).matches.includes('look')).length === 4);
ok('I gas tests: only one gas each', M.gasFits('lit', 'pop').join() === 'H2' && M.gasFits('glow', 'relights').join() === 'O2' && M.gasFits('lime', 'milky').join() === 'CO2' && M.gasTest('air', 'lit') === 'burns on');
ok('I density 4.5 fits nothing in the table', M.identify({ rho: 4.5 }).none);

/* ---- J. whole runs: conservation and both ends ---- */
for (const [k, list] of Object.entries({ mg_hcl: [{}, { m: 0 }, { c: 0 }, { m: 0.5, c: 2 }, { m: 0.5, c: 0.1 }], soda_vin: [{}, { m: 0.1 }, { m: 20 }], fe_cuso4: [{}, { m: 0.01 }, { m: 4, c: 1 }], cacl_carb: [{}, { c: 2, c2: 0.01 }], hcl_naoh: [{}, { c: 2, c2: 2 }], mg_o2: [{}, { m: 0.5 }], fe_o2: [{}] })) for (const o of list) {
  const r = M.chemRun(k, o), a = r.rows[0], z = r.rows.at(-1), id = k + JSON.stringify(o); ok('J mass ' + id, Math.abs(sum(z.m) - sum(a.m)) <= 1e-3 * Math.max(0.01, sum(a.m)), [sum(a.m), sum(z.m)]); ok('J heat ' + id, Math.abs(r.stored - r.Q + r.lost) <= 0.02 * Math.max(0.5, Math.abs(r.Q)), [r.stored, r.Q, r.lost]); ok('J no negative amounts ' + id, r.rows.every(q => q.extent >= 0 && q.extent <= 1 + 1e-9 && Object.entries(q.m).every(([f, v]) => v > -1e-9 || f === 'O2'))); ok('J change no bigger than the heat allows ' + id, Math.abs(r.dT) <= Math.abs(r.dTideal) + 0.02, [r.dT, r.dTideal]); }
{ const d = c => M.chemRun('mg_hcl', { c }).doneAt; ok('J twice the acid: about twice as fast, same gas', d(1) / d(2) > 1.7 && d(1) / d(2) < 2.6 && Math.abs(M.chemRun('mg_hcl', { c: 2 }).gasEnd_mL - M.chemRun('mg_hcl').gasEnd_mL) < 0.5, [d(1), d(2)]); ok('J baking soda and vinegar cools; the other wet ones named here warm', M.chemRun('soda_vin').dT < 0 && M.chemRun('mg_hcl').dT > 0 && M.chemRun('fe_cuso4').dT > 0); }
for (const [k, o] of [['ice', {}], ['ice', { W: 600, t: 3600 }], ['salt', {}], ['salt', { solid_g: 40, W: 600 }], ['salt', { W: 0 }], ['sugar', {}], ['wax', {}]]) { const r = M.physRun(k, o); ok('J physRun balanced ' + k + JSON.stringify(o), Math.abs(r.audit.massErr) < 1e-6 && Math.abs(r.audit.energyErr) < 0.02, r.audit); }
ok('J salt comes back, all of it', Math.abs(M.physRun('salt').rows.at(-1).solid - 10) < 1e-6 && M.physRun('salt').ev.back > 0); ok('J boiling sugar water right down burns it', M.physRun('sugar').burnt && !M.physRun('sugar', { W: 15, t: 40000 }).burnt && M.physRun('sugar', { W: 15, t: 40000 }).ev.back > 0, [M.physRun('sugar').ev, M.physRun('sugar', { W: 15, t: 40000 }).ev]);
{ const r = M.revRun(); near('J 2.5 g of blue crystals lose 0.902 g', r.water_g, 0.902, 0.002); ok('J water back: blue again and warmer', r.warmed > 15 && r.at(900).blue === 1 && Math.abs(r.at(900).mass_g - 2.5) < 0.03, [r.warmed, r.at(900)]); const g = M.revRun({ flame: 0.3, heat_s: 200 }); ok('J a gentle flame takes only part', g.water_g > 0.1 && g.water_g < 0.8, g.water_g); ok('J no flame, no change', M.revRun({ flame: 0 }).water_g === 0); }
{ const r = M.propRun({ S_g: 3.2, hold_s: 90 }); near('J 7.0 g iron + 3.2 g sulfur → 8.77 g FeS', r.after.FeS_g, 8.77, 0.02); near('J and 1.43 g of iron left', r.after.Fe_g, 1.43, 0.02); }

/* ---- K. speed (after a warm-up; mean of 100) ---- */
{ const time = (name, max, f) => { for (let i = 0; i < 30; i++) f(i); const t = performance.now(); for (let i = 0; i < 100; i++) f(1000 + i); const ms = (performance.now() - t) / 100; ok('K ' + name + ' under ' + max + ' ms', ms < max, ms); console.log('   ' + name.padEnd(14) + ms.toFixed(3) + ' ms'); };
  const d = M.dish.init({ sample: 'cuso4', N: 40 }); time('dish.step 1 s', 3, () => M.dish.step(d, { lamp: 1 }, 1)); time('dish.wet', 3, i => M.dish.wet(d, i % 40, 20, 0.05)); const b = M.boil.init({ ice_g: 40, water_g: 160 }); time('boil.step 1 s', 3, () => M.boil.step(b, { W: 600, over: true, jacket: 0 }, 1)); time('glow.step 1 s', 3, i => M.glow.step(M.glow.init({ S_g: 4 }), { burner: 1 }, 1));
  time('nail.run', 3, i => M.nail.run({ metal: 'wool', g100: 1 + i / 1000, depth_cm: 3 })); time('well.run', 3, i => M.well.run({ bottle: 'acid', well: 'soda', k: 0.3 + i / 1e4 })); time('pair.run', 3, i => M.pair.run('bubbles', { drops: i / 1e4 })); time('chemRun', 15, i => M.chemRun('mg_hcl', { c: 0.3 + i / 1e4 })); time('physRun', 15, i => M.physRun('salt', { solid_g: 10 + i / 1e4 })); time('propRun', 15, i => M.propRun({ S_g: 3 + i / 1e4 })); }
console.log((bad ? bad + ' FAILED of ' : 'all pass: ') + n + ' checks in ' + ((performance.now() - t00) / 1000).toFixed(1) + ' s'); process.exit(bad ? 1 : 0);
