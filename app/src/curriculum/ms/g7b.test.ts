import { describe, expect, it } from "vitest";
import { engine } from "./engine";

/* ------------------------------------------------------------------ *
 * 7B-1 The Change Detective: each model keeps the promises its text makes.
 * The longer audit (1,600 checks) is docs/labs/7b-models/test1.mjs.
 * ------------------------------------------------------------------ */
describe("7B-1 The Change Detective — the models", () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const M = engine.InsightLab.models["g7b-change-detective"] as any;
  const P = (o: object) => ({ ...M.BASE(), ...o });
  const near = (a: number, b: number, share: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(Math.abs(b) * share + 1e-9);

  it("tab 1: ice and water share 0 °C, the water boils at 100 °C, and the energy put in is all accounted for", () => {
    const s = M.boil.init({ ice_g: 40, water_g: 160 });
    for (let i = 0; i < 25; i++) M.boil.step(s, { W: 600, over: true, jacket: 0 }, 1);
    expect(s.ice).toBeGreaterThan(1); expect(s.T).toBeLessThan(0.1);
    for (let i = 0; i < 500; i++) M.boil.step(s, { W: 600, over: true, jacket: 0 }, 1);
    near(s.T, 100, 0.001);
    const a = M.boil.audit(s); expect(a).toBeTruthy();
    expect(M.boil.RATIO).toBeGreaterThan(1600); expect(M.boil.RATIO).toBeLessThan(1750);        // steam tables: 1.673 m³/kg at 100 °C
  });
  it("tab 1: a tube of gas from boiling water shrinks to the little air that was dissolved", () => {
    const c = M.collapse(P({ ice: 40 }));
    expect(c.from).toBeGreaterThan(20); expect(c.to).toBeLessThan(3); expect(c.to).toBeGreaterThan(0.5);
  });
  it("tab 2: copper is a quarter of the blue crystals, and every milligram on the nail has left the liquid", () => {
    near(M.nail.CU_SHARE, 0.2545, 0.002);                                                        // 63.55 ÷ 249.69
    const R = M.nail.run({ metal: "nail", g100: 4, depth_cm: 4 });
    for (const t of [0, 900, 3600, 7200]) { const r = R.at(t); near(r.cu_mg + r.cuLeft_mg, 152.7, 0.002); near(r.fe_mg, r.cu_mg * 55.845 / 63.546, 0.005); }
    expect(R.at(7200).dmetal_mg).toBeGreaterThan(0);                                              // the nail gains a little
    expect(M.nail.run({ metal: "wire", g100: 8, depth_cm: 5 }).at(7200).cu_mg).toBe(0);
    expect(M.nail.run({ metal: "nail", g100: 0, depth_cm: 5 }).at(7200).cu_mg).toBe(0);
    expect(M.nail.run({ metal: "nail", g100: 4, depth_cm: 0 }).at(7200).cu_mg).toBeLessThan(0.01);
  });
  it("tab 3: four of the twelve mixtures react, and exactly one of them shows nothing but warmth", () => {
    const s: Record<string, string> = {};
    for (const b of ["acid", "carb", "water"]) for (const w of ["soda", "cacl", "naoh", "cuso"]) s[b + w] = M.well.run({ bottle: b, well: w, k: 1 }).sign;
    expect(Object.values(s).filter((v) => v !== "none").length).toBe(4);
    expect(s.acidsoda).toBe("bubbles"); expect(s.carbcacl).toBe("solid"); expect(s.carbcuso).toBe("solid"); expect(s.acidnaoh).toBe("warm");
    near(M.well.run({ bottle: "acid", well: "naoh", k: 1 }).dT, 2.6, 0.03);                       // 55.8 kJ/mol × 2 mmol ÷ (10 mL × 4.18), less what the dish takes
    near(M.well.run({ bottle: "acid", well: "naoh", k: 0.5 }).dT * 2, M.well.run({ bottle: "acid", well: "naoh", k: 1 }).dT, 0.05);
  });
  it("tab 4: each pair has a test that splits it, and limewater never does", () => {
    for (const q of ["bubbles", "colour", "vanish"]) { expect(["thermo", "paper", "dry"].some((t) => M.pair.splits(q, t))).toBe(true); expect(M.pair.splits(q, "lime")).toBe(false); }
    const v = M.pair.run("vanish"); near(v.L.dry_g, 1, 0.01); near(v.R.dry_g, 203.3 / 58.32, 0.01);  // 1.0 g Mg(OH)₂ → 3.49 g MgCl₂·6H₂O
    expect(M.pair.run("bubbles").R.dT).toBeLessThan(-2.5); expect(v.R.dT).toBeGreaterThan(3.5);
  });
  it("tab 5: iron and sulfur join 7 : 4, spare iron is left for the magnet, and a flame taken away too soon does nothing", () => {
    const a = M.fullGlow(4); near(a.FeS_g, 11, 0.01); expect(a.pull).toBeLessThan(0.02); near(a.density, 4.84, 0.02);
    const b = M.fullGlow(2); near(b.Fe_g, 7 - 2 * 1.742, 0.01); expect(b.pull).toBeGreaterThan(0.2);
    const s = M.glow.init({ S_g: 4 }); for (let i = 0; i < 40; i++) M.glow.step(s, { burner: 1 }, 1); for (let i = 0; i < 200; i++) M.glow.step(s, { burner: 0 }, 1);
    expect(s.done).toBe(false); expect(s.front).toBeLessThan(0.02);
    const l = M.glow.init({ S_g: 4 }); let k = 0; while (!l.lit && k++ < 400) M.glow.step(l, { burner: 1 }, 0.5); for (let i = 0; i < 16; i++) M.glow.step(l, { burner: 1 }, 0.5); for (let i = 0; i < 200; i++) M.glow.step(l, { burner: 0 }, 0.5);
    expect(l.done).toBe(true);
  });
  it("tab 6: 12.5 g of blue crystals dry to 8.0 g, and water makes the powder blue and hot again", () => {
    const d = M.dish.init({ sample: "cuso4", N: 40 }); near(d.mass_g, 12.5, 0.001);
    for (let i = 0; i < 1000; i++) M.dish.step(d, { lamp: 1 }, 1);
    near(d.mass_g, 12.5 * 159.61 / 249.69, 0.01);
    for (let i = 0; i < 900; i++) M.dish.step(d, { lamp: 0 }, 1);
    M.dish.wet(d, 20, 20, 0.05); let hot = 0; for (let i = 0; i < 20; i++) { M.dish.step(d, { lamp: 0 }, 0.5); hot = Math.max(hot, d.dT[20 * 40 + 20]); }
    expect(d.w[20 * 40 + 20]).toBeGreaterThan(3); expect(hot).toBeGreaterThan(20); expect(hot).toBeLessThan(80);
  });
  it("tab 7: each case fits its own substance and its own story, and no other", () => {
    for (const c of [1, 2, 3, 4]) { const keys = Object.keys(M.TB).filter((k) => M.fits(c, k).ok); expect(keys).toEqual([M.CS[c].is]); expect(Object.keys(M.STO).filter((k) => M.fits(c, k).ok).length).toBe(1); }
    const S = (n: object, tests: object) => ({ p: P({ setup: "unknown", cs: 1, ...n }), tests7: tests, n7: {} });
    expect(M.named(S({ say: "caco3" }, { dissolve: true })).ok).toBe(false);                      // one test is not enough
    expect(M.named(S({ say: "caco3" }, { dissolve: true, density: true })).ok).toBe(true);
    expect(M.named(S({ say: "mgo" }, { dissolve: true, density: true })).ok).toBe(false);
  });
  it("tab 7: no single test ever leaves one row, all four always do, and the true row is never ruled out", () => {
    for (const c of [1, 2, 3, 4]) for (let n = 1; n <= 12; n++) {
      for (const t of ["look", "dissolve", "melt", "density"]) { const r = M.remaining(c, { [t]: n }); expect(r.length).toBeGreaterThan(1); expect(r).toContain(M.CS[c].is); }
      expect(M.remaining(c, { look: 1, dissolve: n, melt: n, density: n })).toEqual([M.CS[c].is]);
    }
  });
  it("tab 6: sugar turns black while most of its water is still in it, and the lamp cuts out for wax", () => {
    const s = M.dish.init({ sample: "sugar", N: 16 }); for (let t = 0; t < 600; t += 0.5) M.dish.step(s, { lamp: 1 }, 0.5); expect(s.gone).toBeGreaterThan(0.1); expect(s.gone).toBeLessThan(0.5); near(s.mass_g, 12.5 * (1 - 0.579 * s.gone), 0.01);
    const w = M.dish.init({ sample: "wax", N: 16 }); let top = 0; for (let t = 0; t < 900; t += 0.5) { M.dish.step(w, { lamp: 1 }, 0.5); top = Math.max(top, w.T); } expect(top).toBeGreaterThan(100); expect(top).toBeLessThan(122);
  });
  it("keeps every atom in every reaction on the bench", () => {
    for (const k of ["fe_cuso4", "hcl_naoh", "hcl_soda", "cacl_carb", "cuso_carb", "mgoh2_hcl", "mg_o2", "fe_s", "dehyd", "soda_vin"]) expect(M.atoms.balanced(k)).toBe(true);
  });
});

/* ------------------------------------------------------------------ *
 * 7B-2 The Conservation of Mass Balance (the longer audit: docs/labs/7b-models/test2.mjs)
 * ------------------------------------------------------------------ */
describe("7B-2 The Conservation of Mass Balance — the models", () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const M = engine.InsightLab.models["g7b-mass-balance"] as any;
  const close = (a: number, b: number, d: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(d);
  const fizz = (o: object) => M.closed.run({ mix: "fizz", soda_g: 2.1, top: "cap", t: 200, ...o });

  it("sealed: 1.10 g of gas is made and the reading does not move; opened, it falls by less than that", () => {
    const a = fizz({}); close(a.made_g, 1.1, 0.02); close(a.shown, 0, 0.005);                    // 2.1 g ÷ 84.0 × 44.0
    const b = fizz({ openAt: 60 }); expect(b.shown).toBeLessThan(-0.6); expect(-b.shown).toBeLessThan(b.made_g);
  });
  it("a full balloon reads lighter by the air it pushes aside, and not at all inside the wall", () => {
    const a = fizz({ top: "balloon" }); close(-a.shown, (a.Vb / 1000) * 1.204, 0.02); expect(a.left_g).toBeLessThan(0.001);
    close(fizz({ top: "balloon", wall: true }).shown, 0, 0.005);
  });
  it("a new solid from two clear liquids changes nothing, with any top", () => { for (const top of ["cap", "none", "balloon"]) close(M.closed.run({ mix: "cloud", top, t: 200 }).shown, 0, 0.005); });
  it("steel wool gains the oxygen it catches, paper loses its gases, and inside the wall both read 0.00", () => {
    const w = M.open.run({ fuel: "wool", m_g: 3, fluff: 0.6, wall: "never" }); expect(w.shown).toBeGreaterThan(0.3); expect(w.shown).toBeLessThan(3 * 0.382); close(w.solid_g - 3, w.o2in_g, 0.01);
    const p = M.open.run({ fuel: "paper", m_g: 1, fluff: 0.6, wall: "never" }); expect(p.shown).toBeLessThan(-0.5); expect(p.solid_g).toBeGreaterThan(0);
    for (const fuel of ["wool", "paper"]) { const q = M.open.run({ fuel, m_g: 3, fluff: 1, wall: "before" }); close(q.shown, 0, 0.005); expect(q.o2).toBeLessThan(0.2095); expect(q.o2).toBeGreaterThan(0.05); }
  });
  it("a mould closes only on its own atoms, and no atom is ever made or lost", () => {
    const s = M.atoms.init({ rx: "water", n: [1, 1] }); expect(M.atoms.scoop(s, 0).closed).toBe(true); const r = M.atoms.scoop(s, 0); expect(r.closed).toBe(false); expect(r.gaps).toEqual({ H: 2 }); expect(M.atoms.bare(s)).toBe(false);
    expect(M.atoms.bring_more("water", [1, 1])).toEqual([1, 0]); M.atoms.bring(s, 0); expect(M.atoms.scoop(s, 0).closed).toBe(true); expect(M.atoms.bare(s)).toBe(true); expect(M.atoms.audit(s).ok).toBe(true);
  });
  it("what if atoms vanished: 1 in 1,000 of 102 g shows as 0.10 g, 1 in 100,000 does not show on a school balance", () => {
    close(M.why.world({ rule: "vanish", oneIn: 1000, balance: 0.01 }).shown, -0.1, 0.001); expect(M.why.world({ rule: "vanish", oneIn: 100000, balance: 0.01 }).seen).toBe(false); expect(M.why.world({ rule: "vanish", oneIn: 100000, balance: 0.0001 }).seen).toBe(true);
    expect(M.why.ATOMS).toBeGreaterThan(9e24); expect(M.why.ATOMS).toBeLessThan(1.1e25);
  });
  it("the book balances to 0.1 g for every reaction, amount and hidden part", () => {
    for (const [k, lo, hi, d] of [["dish", 0.2, 1, 0.1], ["green", 2, 10, 1], ["candle", 0.5, 2, 0.1]] as const) for (let a = lo; a <= hi + 1e-9; a += d) { const b = M.apply.book(k, a), sum = (l: { show: number }[]) => Math.round(l.reduce((t, q) => t + q.show, 0) * 10); expect(sum(b.ins)).toBe(sum(b.outs)); }
    close(M.apply.book("green", 10, "gases").hidden_g, 2.8, 0.05); close(M.apply.book("dish", 1, "crystals").hidden_g, 3.5, 0.05); close(M.apply.book("candle", 1, "co2").hidden_g, 3.1, 0.05);
  });
});

/* 7B-3 Heating Curves (the longer audit is docs/labs/7b-models/test3.mjs) */
describe("7B-3 Heating Curves and Particle Forces — the models", () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const M = engine.InsightLab.models["g7b-heating-curves"] as any;
  const close = (a: number, b: number, d: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(d);

  it("50 g of ice from −20 °C at 100 W: 21 s to warm, 167 s flat at 0 °C, 209 s to 100 °C, and no energy goes missing", () => {
    const s = M.bench.init({ sub: "water", m: 50, loss: 0, lag: 0.1 }); let t0 = 0, t1 = 0, t2 = 0;
    while (s.T < 99.99 && s.t < 900) { M.bench.step(s, { W: 100 }, 0.25); if (!t0 && s.liquid > 0) t0 = s.t; if (!t1 && s.solid <= 0) t1 = s.t; if (s.solid > 0 && s.liquid > 0) close(s.T, 0, 1e-6); } t2 = s.t;
    close(t0, 21, 1); close(t1 - t0, 167, 1); close(t2 - t1, 209, 1.5); expect(Math.abs(M.bench.audit(s).energyErr)).toBeLessThan(1e-6);
  });
  it("double the power halves the flat part and does not raise it", () => {
    const flat = (W: number) => { const s = M.bench.init({ sub: "water", m: 50, melted: 0, loss: 0 }); while (s.solid > 0) M.bench.step(s, { W }, 0.25); close(s.T, 0, 1.2); return s.t; }; close(flat(100) / flat(200), 2, 0.02);
  });
  it("boiling at any power stays at 100 °C, with real numbers all the way until the heater stops", () => {
    const s = M.bench.init({ sub: "water", m: 50, T0: 100 }); for (let i = 0; i < 4000; i++) { M.bench.step(s, { W: 400 }, 0.1); expect(Number.isFinite(s.probe)).toBe(true); if (s.boiling) close(s.T, 100, 1e-6); } expect(s.m).toBeGreaterThan(0);
  });
  it("faster means hotter: water molecules at −60, −5, 25 and 120 °C", () => { const v = [-60, -5, 25, 120].map((T) => M.speed.rms(T)); expect(v).toEqual([...v].sort((a, b) => a - b)); close(v[0], 543, 3); close(v[1], 609, 3); });
  it("a tray whose particles pull harder melts at a higher temperature", () => {
    const a = M.melted(0.5), b = M.melted(1); expect(b).toBeGreaterThan(a * 1.4); expect(M.melted(1.5)).toBeGreaterThan(b * 1.2);
  }, 60000);
  it("curves for new substances: the number and height of the flat parts", () => {
    const n = (sub: string) => M.curve({ sub }).flats.map((f: { T: number }) => Math.round(f.T)); expect(n("co2")).toHaveLength(1); close(n("co2")[0], -78, 1); expect(n("gallium")).toEqual([30]); expect(n("nitrogen")).toEqual([-210, -196]); expect(n("ethanol")).toHaveLength(2); expect(n("water")).toEqual([0, 100]);
    expect(M.score({ sub: "nitrogen" }, [{ T: -210 }, { T: -196 }], 5).all).toBe(true); expect(M.score({ sub: "co2" }, [{ T: 0 }, { T: 100 }], 5).number).toBe(false);
  });
});

/* 7B-4 The Materials Refinery (the longer audit is docs/labs/7b-models/test4.mjs) */
describe("7B-4 The Materials Refinery — the models", () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const M = engine.InsightLab.models["g7b-materials-refinery"] as any;
  const close = (a: number, b: number, d: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(d);

  it("the tower keeps every gram, and higher trays hold shorter molecules", () => {
    const s = M.tower.init(); for (let i = 0; i < 1500; i++) M.tower.step(s, { heat: 1, tap: 1 }, 1); expect(Math.abs(M.tower.audit(s).massErr)).toBeLessThan(1e-9); close(M.tower.mean(s.flask), M.tower.about(1).carbons, 1.5);
    const c = [0, 1, 2, 3, 4].map((j) => M.tower.about(j).carbons); expect(c).toEqual([...c].sort((a, b) => a - b));
  });
  it("only length changes: gas, liquid, wax, tough; no question is asked near a border", () => {
    expect([2, 8, 32, 5000].map((n) => M.chain.answer(n))).toEqual(["gas", "liquid", "wax", "tough"]); expect(M.chain.answer(1000)).toBeNull();
    const wax = M.chain.init(32); M.chain.step(wax, { pull: 0.1 }, 0.1); expect(wax.broken).toBe(true); const tough = M.chain.init(8000); M.chain.step(tough, { pull: 0.5 }, 0.1); expect(tough.broken).toBe(false);
  });
  it("charcoal frees copper, the same heat without it does not, and aluminium never comes", () => {
    const run = (ore: string, bellows: number, charcoal: boolean) => { const s = M.furnace.init({ ore, ore_g: 20 }); for (let i = 0; i < 900; i++) M.furnace.step(s, { bellows, charcoal }, 1); expect(Math.abs(M.furnace.audit(s).massErr)).toBeLessThan(1e-9); return s; };
    expect(run("malachite", 1, true).state).toBe("bead"); expect(run("malachite", 1, false).metal_g).toBe(0); expect(run("bauxite", 1, true).metal_g).toBe(0); expect(run("malachite", 0.35, true).state).toBe("copper grains");
  });
  it("tin makes copper harder, then brittle", () => { expect([0, 10, 25].map((t) => M.alloy.answer(t))).toEqual(["same", "harder", "snaps"]); close(M.alloy.at(10).force, 2.3, 0.15); });
  it("thread: thinner when faster, snaps above 30 cm/s, stronger when stretched", () => { expect(M.thread.dia(20)).toBeLessThan(M.thread.dia(5)); const s = M.thread.init(); M.thread.step(s, { v: 35 }, 0.1); expect(s.snapped).toBe(true); close(M.thread.drawn(4).force, 2.64, 0.02); expect(M.pill.match("copy").same).toBe(true); expect(M.pill.match("aspirin").added).toEqual({ C: 2, H: 2, O: 1 }); });
  it("cucumbers, bags and trips: the numbers the text prints", () => {
    expect([[5, "cool"], [10, "cool"], [16, "cool"], [3, "hot"], [6, "hot"]].map(([d, room]) => M.cuke.answer(d, { room }))).toEqual(["neither", "bare", "wrapped", "bare", "wrapped"]); const f = M.film(100, "river"); expect(f.known).toBe(false); expect(f.hi).toBeGreaterThan(f.lo);
    const wet = M.bags.init("paper"); for (let i = 0; i < 300; i++) M.bags.step(wet, { water: 1 }, 0.1); M.bags.step(wet, { add: 5 }, 0.1); expect(wet.broken).toBe(false); M.bags.step(wet, { add: 5 }, 0.1); expect(wet.broken).toBe(true);
    expect(M.bags.catches("cotton", { cotton: 200 }, "none")).toBe(131); expect(M.bags.catches("cotton", { cotton: 200, thin: 2 }, "none")).toBeNull(); expect(M.bags.answer(1, {}, "none")).toBe("thin"); expect(M.bags.answer(200, {}, "none")).toBe("cotton");
    expect(M.dayOf(M.uOf(10))).toBeCloseTo(10, 6); expect(M.dayOf(1)).toBeCloseTo(36500, 0);
  });
});

/* 7B-5 Hand Warmer and Cold Pack Design (the longer audit is docs/labs/7b-models/test5.mjs) */
describe("7B-5 Hand Warmer and Cold Pack Design — the models", () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const M = engine.InsightLab.models["g7b-pack-design"] as any;
  const close = (a: number, b: number, d: number) => expect(Math.abs(a - b)).toBeLessThanOrEqual(d);
  const noor = { chem: "cacl2", solid_g: 17, water_g: 60, layer: "felt" };

  it("harm needs temperature and time: 46 °C in under an hour, 50 °C in minutes, and unsafe flags are refused", () => {
    expect(M.burnTime(46)).toBeGreaterThan(1500); expect(M.burnTime(46)).toBeLessThan(3600); expect(M.burnTime(50)).toBeLessThan(200); expect(M.burnTime(50)).toBeGreaterThan(100);
    expect(M.hold.flags("warm", 38, 45, 20).ok).toBe(true); expect(M.hold.flags("warm", 38, 52, 20).ok).toBe(false); expect(M.hold.flags("cold", 2, 15, 15).ok).toBe(false);
  });
  it("cups: the signs and sizes the text prints; soda with acid bursts a sealed pouch; unknown mixtures are refused", () => {
    close(M.chg2("cacl2", 10), 31.7, 0.3); close(M.chg2("urea", 10), -10.5, 0.3); expect(M.chg2("mgso4", 10)).toBeGreaterThan(25); expect(M.chg2("epsom", 10)).toBeLessThan(0); expect(Math.abs(M.chg2("nacl", 10))).toBeLessThan(3);
    expect(M.cup.check(["cacl2", "citric"]).ok).toBe(false); expect(M.cup.run({ water_g: 50, sealed: true, powders: [{ chem: "citric", g: 20 }] }).burst).toBe(true);
  });
  it("the click: setting gives the heat, and only full melting makes it ready again", () => {
    const s = M.clicker.init({ solid_g: 50 }); M.clicker.step(s, { click: true }, 30); expect(s.T).toBeGreaterThan(50); expect(s.x).toBeGreaterThan(0.3); expect(s.x).toBeLessThan(0.6);
    expect(M.clicker.round({ boilMin: 1 }).ready).toBe(false); expect(M.clicker.round({ boilMin: 15 }).ready).toBe(true);
  });
  it("the two failed packs fail, the default passes, and one change mends in the promised direction", () => {
    expect(M.run(M.FAILED.warm, "warm").pass).toBe(false); expect(M.run(M.FAILED.cold, "cold").pass).toBe(false); expect(M.run(noor, "warm").pass).toBe(true);
    expect(M.versus(M.FAILED.warm, { ...M.FAILED.warm, solid_g: 20 }, "warm").answer).toBe("colder"); expect(M.versus(M.FAILED.cold, { ...M.FAILED.cold, side: "back" }, "cold").answer).toBe("colder");
    expect(M.versus(M.FAILED.warm, { ...M.FAILED.warm, solid_g: 20, layer: "felt" }, "warm").answer).toBe("more than one change");
  });
  it("a look every ten minutes misses the peak of a bare pack; the weather can beat a good pack", () => {
    const p = { ...M.BASE(), g: 15, layer: "none" }; expect(M.ex3(p, 600)).toBeGreaterThan(2); expect(M.ex3(p, 60)).toBeLessThan(1);
    expect(M.weather(noor, "warm", { room: 5, wind: false, pocket: true }).result).toBe("yes"); expect(M.weather(noor, "warm", { room: 5, wind: true, pocket: false }).result).not.toBe("yes");
    for (const who of ["warm", "cold"]) for (const t of ["A", "B"]) expect(M.run(M.TEAMS[who][t], who).pass).toBe(true);
  });
});
