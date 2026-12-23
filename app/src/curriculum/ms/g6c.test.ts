import { describe, expect, it } from "vitest";
import { defs, engine } from "./engine";

type P = Record<string, unknown>;
type Row = Record<string, number>;

describe("6C-1 The Energy Chain Bench — the models", () => {
  const M = engine.InsightLab.models["g6c-energy-chain"] as unknown as {
    kettleRun: (o: P) => { t: number; ideal: number; eff: number };
    bikeRun: (o: P) => { KE0: number; Qb: number; Qa: number; Qr: number; dT: number };
    phoneRun: (o: P) => { Ein: number; Es: number; Qc: number; Qcab: number; Qb: number };
  };
  it("boils 1 L from 20 °C at 2 kW in about 3 minutes against mcΔT/P = 167 s", () => {
    const K = M.kettleRun({ P: 2000, V: 1, T0: 20, lid: true });
    expect(K.ideal).toBeCloseTo((4186 * 80) / 2000, 6);
    expect(K.t).toBeGreaterThan(170);
    expect(K.t).toBeLessThan(200);
    expect(K.eff).toBeGreaterThan(0.85);
  });

  it("stops an 80 kg rider from 8 m/s: 2560 J, the disc rotor about 35 K hotter", () => {
    const B = M.bikeRun({ m: 80, v0: 8, brake: "disc", decel: 4 });
    expect(B.KE0).toBe(2560);
    expect(B.Qb + B.Qa + B.Qr).toBeCloseTo(2560, 0);
    expect(B.dT).toBeGreaterThan(34);
    expect(B.dT).toBeLessThan(37);
  });

  it("charges a phone with every joule from the wall accounted for", () => {
    const R = M.phoneRun({ W: 20, cap: 15, charger: "std" });
    expect(Math.abs(R.Es + R.Qc + R.Qcab + R.Qb - R.Ein) / R.Ein).toBeLessThan(1e-9);
  });

  // the models of the rebuild (stage 2): the hand crank, the pile-driver and the heavy ball
  const N = engine.InsightLab.models["g6c-energy-chain"] as unknown as {
    DEVS: Record<string, unknown>; crankRun: (d: string, turns: number) => Record<string, number>;
    pileRun: (o: P) => { E: number; d: number; v: number }; ballRun: (o: P) => { rows: Row[]; turns: { t: number; x: number }[]; E0: number; plateT: number };
  };

  it("accounts for every joule of the hand crank: put to use or gone as warmth, and never gives back more than was stored", () => {
    Object.keys(N.DEVS).forEach((d) => [1, 20, 60].forEach((n) => { const r = N.crankRun(d, n); expect(r.use + r.warm).toBeCloseTo(r.E, 9); expect(r.back).toBeLessThanOrEqual(r.use); expect(r.warm).toBeGreaterThan(0); }));
    expect(N.crankRun("lift", 20).rise).toBeCloseTo(0.285, 3);                           // 14 J raises 5 kg by 0.285 m
    expect(N.crankRun("lamp", 20).back).toBe(0); expect(N.crankRun("cell", 20).back).toBeCloseTo(40 * 0.7 * 0.9 * 0.9 * 0.7, 0);      // out through the generator, in and out of the battery, back through the motor
  });

  it("drives the nail twice as far from twice the height or with twice the weight, and four times as far from twice the stretch", () => {
    const d = (o: P) => N.pileRun({ m: 1, h: 0.2, ...o }).d;
    expect(d({ h: 0.4 }) / d({})).toBeCloseTo(2, 6); expect(d({ m: 2 }) / d({})).toBeCloseTo(2.08, 2);
    const b = d({ way: "band", x: 0.2 }) / d({ way: "band", x: 0.1 }); expect(b).toBeGreaterThan(3.9); expect(b).toBeLessThan(4);      // the 100 g striker's own fall is counted: 4 % at 5 cm, 2 % at 10 cm
    [0.1, 0.6].forEach((h) => [0.5, 2].forEach((m) => { const r = N.pileRun({ m, h }); expect(r.d).toBeGreaterThan(0); expect(r.d).toBeLessThan(0.075); }));
  });

  it("brings the bowling ball back about 2 mm short of the glass, never beyond; a push of 0.3 m/s sends it 9.5 mm too far", () => {
    const back = (o: P) => { const R = N.ballRun({ x0: 0.6, tEnd: 3, ...o }); return (R.turns[1].x + 0.6) * 1000; };
    expect(back({})).toBeGreaterThan(1); expect(back({})).toBeLessThan(2.5);
    expect(back({ push: 0.3 })).toBeCloseTo(-9.5, 0);       // v²/2g = 4.6 mm higher, ÷ tan 22° = 11.3 mm further, less what the air takes
    expect(back({ sail: 0.03 })).toBeGreaterThan(4);
    for (const x0 of [0.2, 0.8]) for (const sail of [0, 0.09]) for (const brake of [0, 6]) expect(back({ sail, brake, x0 }) + (x0 - 0.6) * 1000).toBeGreaterThan(0);
    expect(N.ballRun({ x0: 0.6, tEnd: 3 }).turns[1].t).toBeCloseTo(2 * Math.PI * Math.sqrt(1.6 / 9.81), 0);      // 2.54 s, a little longer for a wide swing
  });

  it("takes the energy that breaks the glass from the ball, and only when a push carries the ball that far", () => {
    const run = (o: P) => N.ballRun({ x0: 0.6, tEnd: 30, glass: true, ...o }) as unknown as { rows: Row[]; E0: number; hit: number | null };
    [{}, { x0: 0.8 }, { push: 0.1 }, { push: 0.2 }, { push: 0.3, sail: 0.09 }].forEach((o) => { const R = run(o); expect(R.hit).toBeNull(); expect(R.rows[R.rows.length - 1].Qg).toBe(0); });
    const N2 = run({ push: 0.2 }) as unknown as { touch: number; nudge: number }; expect(N2.touch).toBeGreaterThan(2); expect(N2.nudge).toBeGreaterThan(0.001); expect(N2.nudge).toBeLessThan(0.02);
    [0.3, 0.5].forEach((push) => { const R = run({ push }), end = R.rows[R.rows.length - 1]; expect(R.hit).toBeGreaterThan(2); expect(R.hit).toBeLessThan(3); expect(end.Qg).toBe(0.15); R.rows.forEach((r) => expect(Math.abs((r.KE + r.PE + r.Qa + r.Qb + r.Qp + r.Qg) / R.E0 - 1)).toBeLessThan(1e-3)); });
  });

  it("warms the charger's case to a temperature a hand can judge, and lets it cool as the charging tapers", () => {
    const run = (charger: string, W: number) => O.phoneRun({ W, cap: 15, charger }) as unknown as { rows: Row[]; Tpk: number };
    [["old", 20], ["std", 20], ["std", 25], ["gan", 25], ["gan", 5]].forEach(([c, w]) => { const R = run(c as string, w as number); expect(R.Tpk).toBeGreaterThan(21); expect(R.Tpk).toBeLessThan(65); expect(R.rows[R.rows.length - 1].Tc).toBeLessThan(R.Tpk); });
  });

  it("keeps the ball's energy account for 30 s with sail, brake and push: movement + height + warmth = the start, within 0.1 %", () => {
    [{}, { sail: 0.03 }, { brake: 6 }, { push: 0.3 }, { x0: 1, brake: 1.5 }].forEach((o) => { const R = N.ballRun({ x0: 0.6, tEnd: 30, ...o }); R.rows.forEach((r) => expect(Math.abs((r.KE + r.PE + r.Qa + r.Qb + r.Qp) / R.E0 - 1)).toBeLessThan(1e-3)); });
  });

  // stage 2 audit: each kept or new model at both ends of its sliders
  const O = engine.InsightLab.models["g6c-energy-chain"] as unknown as {
    gliderRun: (o: P) => Record<string, number>; nightRun: (o: P) => Record<string, number> & { warm: Row };
    kettleRun: (o: P) => Record<string, number>; bikeRun: (o: P) => Record<string, number>; phoneRun: (o: P) => Record<string, number>;
  };

  it("dents the clay in proportion to the glider's mass, and four times as deep at twice the speed (within 4 %)", () => {
    const d = (m: number, v: number) => O.gliderRun({ m, v }).dent;
    expect(d(0.6, 1.2) / d(0.3, 1.2)).toBeGreaterThan(1.96); expect(d(0.6, 1.2) / d(0.3, 1.2)).toBeLessThan(2.08);
    expect(d(0.3, 2.4) / d(0.3, 1.2)).toBeGreaterThan(3.96); expect(d(0.3, 2.4) / d(0.3, 1.2)).toBeLessThan(4.08);
    [0.2, 0.6].forEach((m) => [0.8, 2.4].forEach((v) => { const r = O.gliderRun({ m, v }); expect(r.KE + r.way).toBeCloseTo(r.KE0, 12); expect(r.way / r.KE0).toBeLessThan(0.06); expect(r.dent).toBeGreaterThan(0.0014); expect(r.dent).toBeLessThan(0.045); }));
  });

  it("accounts for a day of sunlight link by link, and makes the panel's tilt and every link matter to the lamp", () => {
    const best = { G: 1000, tilt: 0, panel: "mono", batt: "liion", lamp: "led" }, run = (o: P) => O.nightRun({ ...best, ...o });
    for (const G of [200, 1000]) for (const tilt of [0, 80]) for (const panel of ["mono", "thin"]) for (const batt of ["liion", "nimh"]) for (const lamp of ["led", "filament"]) {
      const r = run({ G, tilt, panel, batt, lamp }); expect(r.warm.panel + r.warm.batt + r.warm.lamp + r.spilled + r.light + r.left).toBeCloseTo(r.sun, 9); expect(r.light).toBeLessThan(r.sun);
    }
    expect(run({}).lasts).toBeGreaterThan(10); expect(run({ tilt: 60 }).lasts).toBeCloseTo(run({}).lasts / 2, 6);
    expect(run({ lamp: "filament" }).lasts).toBeLessThan(2); expect(run({ G: 200 }).lasts).toBeLessThan(3);
  });

  it("closes the accounts of the kettle, the bicycle and the phone at both ends of every slider", () => {
    for (const P of [1000, 3000]) for (const V of [0.3, 1.7]) for (const lid of [true, false]) { const r = O.kettleRun({ P, V, T0: 5, lid }); expect((r.Ew + r.Eb + r.Eloss + r.Eevap) / r.Ein).toBeCloseTo(1, 3); expect(r.eff).toBeLessThan(1); }
    for (const m of [50, 110]) for (const v0 of [3, 12]) for (const decel of [1, 6]) for (const brake of ["disc", "rim"]) { const r = O.bikeRun({ m, v0, decel, brake }); expect((r.Qb + r.Qa + r.Qr) / r.KE0).toBeCloseTo(1, 3); expect(r.dT).toBeLessThan(120); }
    for (const W of [5, 65]) for (const cap of [10, 20]) for (const charger of ["old", "gan"]) { const r = O.phoneRun({ W, cap, charger }); expect((r.Qc + r.Qcab + r.Qb + r.Es) / r.Ein).toBeCloseTo(1, 3); }
  });

  it("marks every prediction by the same models that draw the result, at both ends of every slider", () => {
    const Q = engine.InsightLab.models["g6c-energy-chain"] as unknown as { BASE: () => P; PREDICT: Record<string, { answer: (S: { p: P }) => string; options: { v: string }[] | ((S: { p: P }) => { v: string }[]) }> };
    const ans = (setup: string, o: P) => { const S = { p: { ...Q.BASE(), setup, ...o } }, E = Q.PREDICT[setup], a = E.answer(S), L = typeof E.options === "function" ? E.options(S) : E.options; expect(L.map((q) => q.v)).toContain(a); return a; };
    expect(["lamp", "buzzer", "fan", "plate"].map((dev) => ans("forms", { dev }))).toEqual(["none", "none", "none", "none"]);
    expect(["lift", "cell"].map((dev) => ans("forms", { dev }))).toEqual(["some", "some"]);
    expect([{}, { v: 1.2, m: 0.6 }, { v: 1.2 }, { v: 0.8, m: 0.2 }, { v: 1.2, m: 0.4 }, { v: 2.0 }].map((o) => ans("kinetic", o))).toEqual(["four", "two", "same", "less", "half", "three"]);
    expect([{}, { g: "moon" }, { h: 0.5, w: 2 }, { h: 0.3 }, { way: "band", x: 0.1 }].map((o) => ans("potential", o))).toEqual(["two", "less", "four", "half", "two"]);
    expect([ans("chain", {}), ans("chain", { tilt: 20 }), ans("chain", { tilt: 25 }), ans("chain", { lamp: "filament", tilt: 0 })]).toEqual(["late", "yes", "late", "early"]);
    expect([ans("conserve", {}), ans("conserve", { push: 0.3 }), ans("conserve", { mag: "strong" }), ans("conserve", { push: 0.1 }), ans("conserve", { push: 0.2 })]).toEqual(["just", "hit", "short", "just", "bump"]);
    for (const x0 of [0.2, 0.8]) for (const push of [0, 0.5]) for (const sail of ["none", "big"]) ans("conserve", { x0, push, sail });
    for (const bm of [50, 110]) for (const bv of [3, 12]) for (const decel of [1, 6]) expect(ans("everyday", { bm, bv, decel })).toBe("brake");
    expect([ans("everyday", { device: "kettle" }), ans("everyday", { device: "phone" }), ans("everyday", { device: "phone", charger: "old" })]).toEqual(["most", "most", "half"]);
  });

  it("lets every choice that brings other controls rebuild the control deck", () => {
    const def = (engine.__REG as unknown as { id: string; params: P; controls: { when?: (S: { p: P }) => boolean; items: { key: string; type?: string; rebuild?: boolean; options?: { value: string }[]; when?: (S: { p: P }) => boolean }[] }[] }[]).find((d) => d.id === "g6c-energy-chain")!;
    const shown = (p: P) => def.controls.flatMap((c) => (c.when && !c.when({ p }) ? [] : c.items.filter((t) => !t.when || t.when({ p })).map((t) => t.key))).join();
    const items = def.controls.flatMap((c) => c.items), setups = items[0].options!.map((o) => o.value), changing = new Set<string>();
    setups.forEach((setup) => ["bike", "kettle", "phone"].forEach((device) => items.slice(1).filter((t) => t.options).forEach((t) => { const k = t.options!.map((o) => shown({ ...def.params, setup, device, [t.key]: o.value })); if (new Set(k).size > 1) changing.add(t.key); })));
    expect([...changing].sort()).toEqual(["charger", "device", "way"]);
    changing.forEach((k) => expect(items.find((t) => t.key === k)!.rebuild).toBe(true));
  });
});

describe("6C-2 The Particle Box — the models", () => {
  /* eslint-disable @typescript-eslint/no-explicit-any */
  const Q = engine.InsightLab.models["g6c-particle-box"] as any, M = Q.G6C2, near = (a: number, b: number, tol: number) => expect(Math.abs(a / b - 1)).toBeLessThan(tol);

  it("comes down to one particle after 70 cuts of water, 71 of gold and 60 of air, and meets hair, cell, germ and virus on the way", () => {
    const P = M.particles;
    near(P.count("water"), 0.05 * 0.9982 / 18.015 * 6.022e23, 1e-3); near(P.count("air"), 1.25e18, 0.01);
    expect(["water", "gold", "air"].map((m) => P.lastCut(m))).toEqual([70, 71, 60]); expect(["water", "gold", "air"].map((m) => P.leftAt(m, P.lastCut(m)))).toEqual([1, 1, 1]);
    expect([60, 64, 66, 68].map((n) => P.leftAt("water", n))).toEqual([1447, 90, 22, 5]);
    expect(P.MARKS.map((q: Row) => +P.cutsTo(q.w).toFixed(1))).toEqual([17.5, 27.6, 36.5, 46.4]);
    near(P.widthAt(0) / P.widthAt(10), 10.08, 1e-3); near(P.count("water") / P.count("air"), 1334, 0.01);
    (["water", "gold", "air"] as const).forEach((m) => { expect(Q.heap(m).length).toBeGreaterThanOrEqual(P.leftAt(m, Q.LUMPS[m])); });      // every particle left has a place in the picture
  });

  it("lets the specks stray as Einstein's law says, whatever they are made of, and lets nothing but size and warmth change it", () => {
    const B = M.brownian, base = { slide: "pollen", size: 1, Tw: 20, lamp: 100, year: false }, film = (o: P) => Q.reel({ ...base, ...o }), law = (d: number, T: number) => B.meanDist(d, T, 10);
    near(law(1, 20), 3.7, 0.02); near(law(1, 2), 2.7, 0.03); near(law(1, 60), 5.7, 0.03); near(law(1, 20) / law(5, 20), Math.sqrt(5), 1e-6);
    [{}, { slide: "stone" }, { slide: "soot" }, { year: true }, { lamp: 20 }, { slide: "stone", size: 5 }, { Tw: 60 }, { Tw: 2, size: 0.5 }].forEach((o: P) => { const R = film(o), l = law((o.size as number) || 1, (o.Tw as number) || 20); expect(Math.abs(R.mean - l)).toBeLessThan(3.2 * R.err); });
    expect(film({ slide: "germs" }).mean).toBeGreaterThan(8 * law(1, 20)); expect(film({ slide: "germs", Tw: 60 }).mean).toBeLessThan(2 * law(1, 60));
    expect(Math.abs(B.knockAt(3))).toBeLessThan(0.1);                                     // a knock is over in three seconds
  });

  it("keeps the momentum and the energy of the particles that batter the speck", () => {
    const D = M.brownian.diveNew({ seed: 3 }); D.bath = 0; const p = () => [0, 1, 2].map((a) => { let s = D.ball.m * D.ball.v[a]; for (let i = 0; i < D.N; i++) s += D.v[3 * i + a]; return s; }), e0 = M.md.E(D), p0 = p(); M.brownian.diveStep(D, 150);
    near(M.md.E(D), e0, 2e-3); p().forEach((v, a) => expect(Math.abs(v - p0[a])).toBeLessThan(1e-6));
  });

  it("takes the balloon from gas to liquid to ice and back, with the litre returned and every joule counted", () => {
    const H = M.phases, B = H.balloonNew("ar"), at = (V: Row) => [V.gas, V.liquid, V.solid].map((v) => +(v * 1e6).toFixed(2)); const m0 = B.mass; near(m0 * 1e3, 1.66, 0.01);
    let T = 0, Wl = 0; while (B.l < 0.999 && T < 100) { H.balloonStep(B, -0.05, 0.5); T += 0.5; } expect(T).toBeLessThan(25); near(at(B.V)[1], 1.19, 0.02); while (B.s < 0.999 && T < 200) { H.balloonStep(B, -0.05, 0.5); T += 0.5; if (B.l > 0.999) Wl += 0.5; } expect(Wl).toBeLessThan(8); near(at(B.V)[2], 1.02, 0.03);
    for (let i = 0; i < 400; i++) H.balloonStep(B, 0.21, 1); near(at(B.V)[0], 1000, 0.02); expect(B.mass).toBe(m0); near(B.H - B.H0, B.heat, 1e-4);
    const He = H.balloonNew("he"); for (let i = 0; i < 100; i++) H.balloonStep(He, -0.05, 1); near(He.V.gas * 1e6, 264, 0.01); expect(He.s + He.l).toBe(0);
    const keep = H.balloonNew("ar"); for (let i = 0; i < 2000; i++) H.balloonStep(keep, 0.055, 1); expect(keep.l).toBeGreaterThan(0.999);      // the challenge can be done: hold the tip 5.5 cm above the liquid
  });

  it("shows ice whose atoms stay and shake, liquid whose atoms wander, and gas that is nearly empty", () => {
    const H = M.phases, box = (state: string, T: number) => { const b = H.boxNew({ state, T, seed: 5 }); while (!b.ready) H.boxRun(b, 200); H.mark(b); H.boxRun(b, 700); return b; }, ice = box("solid", 77.35), liq = box("liquid", 85.5);
    near(H.tempK(ice), 77.35, 0.06); near(H.tempK(liq), 85.5, 0.06); expect(H.strayed(ice).nm).toBeLessThan(0.08); expect(H.strayed(liq).nm).toBeGreaterThan(0.12);
    expect(H.crowd(ice).neighbours).toBeGreaterThan(11.5); expect(H.crowd(liq).neighbours).toBeGreaterThan(9); expect(H.inWindow(ice).length).toBe(784); near(H.inWindow(liq).length, 671, 0.02); near(H.expected("gas", 293.15, "ar"), 0.79, 0.03);
    near(M.temperature.mean("ar", -195.8) / M.temperature.mean("ar", 20), Math.sqrt(77.35 / 293.15), 1e-6);
  }, 30000);

  it("races the gas's own crowd of speeds: some cold atoms win, and three points and a ruler lead to about -273 °C", () => {
    const T = M.temperature; near(T.mean("ar", 20), 394, 0.005); near(T.mean("he", 20), 1245, 0.005); near(T.beats("ar", 20, "ar", 300), 0.30, 0.03); near(T.beats("ar", 20, "ar", 20), 0.5, 1e-9);
    const S = (o: P) => ({ p: { ...Q.BASE(), setup: "temperature", ...o }, log: { runs: (o.runs as number) || 0 } }), L = Q.lanesOf(S({})), wins = L.A.v.reduce((a: number, v: number, i: number) => a + (v > L.B.v[i] ? 1 : 0), 0) / L.A.v.length;
    expect(L.A.v.length).toBe(4000); near(wins, 0.30, 0.08); near(L.A.num, 1, 0.04); near(L.B.num, 573.15 / 293.15, 0.04); expect(Q.lanesOf(S({ runs: 1 })).A.v[0]).not.toBe(L.A.v[0]);
    let bad = 0; for (let r = 0; r < 12; r++) { const pts = [-100, 300].map((TB) => { const q = Q.lanesOf(S({ runs: r * 2 + (TB > 0 ? 1 : 0), TB })); return [{ Tc: TB, value: q.B.num }, { Tc: 20, value: q.A.num }]; }).flat(), z = T.ruler(pts).zero; if (z < -290 || z > -255) bad++; } expect(bad).toBe(0);
    const on = (rul: number[]) => ({ log: { rul, race: [-100, 20, 300].map((t) => ({ gas: "ar", T: t, num: T.number(t) })) } }), y = (t: number) => T.number(t); expect(Q.rulerZero(on([y(-385), y(530)]))).toBeCloseTo(-273.15, 0); expect(Q.rulerFits(on([y(-385), y(530)]))).toBe(true); expect(Q.rulerFits(on([1.6, 1.6]))).toBe(false);
  });

  it("melts more ice with 2 litres at 20 °C than with 200 mL at 95 °C, counts every joule, and lets the mug lead first", () => {
    const I = M.total, m = I.run({ vessel: "mug", V: 0.2, Tc: 95 }), b = I.run({ vessel: "bowl", V: 2, Tc: 20 }); near(m.end * 1000, 62, 0.02); expect(b.end).toBe(0); expect(m.at60).toBeLessThan(b.at60); const x = I.crossing(m, b); expect(x / 60).toBeGreaterThan(6); expect(x / 60).toBeLessThan(9.5);
    for (const V of [0.1, 0.25]) for (const Tc of [5, 95]) { const r = I.run({ vessel: "mug", V, Tc }); near(r.account.water + r.account.melting, r.account.start, 1e-6); expect(r.melted).toBeLessThanOrEqual(0.3); }
    [[1.2, 20], [0.6, 40], [0.3, 80]].forEach(([V, T]) => near(I.enough(T), V, 0.01)); near(I.could(0.2, 80), 0.2, 0.01);      // Joseph Black, 1762: water at 176 °F just melts its own weight of ice
  });

  it("makes a thermometer whose red climbs as the bulb and the tube allow, and cools a tiny drink", () => {
    const H = M.thermometer; expect([0.1, 0.3, 1].map((v) => [0.5, 0.7, 1].map((d) => H.fits(v, d)))).toEqual([["good", "flat", "flat"], ["good", "good", "good"], ["over", "over", "good"]]); near(H.rise(0.3, 0.5) * 1000, 1.5, 0.01); near(H.overAt(1, 0.5), 37, 0.02); near(H.stillFit(100), 910, 0.002);
    const D = H.dip({ V: 1, drink: 5, Tc: 70, T0: 20, UA: 0, tEnd: 600 }); near(D.account.gave, D.account.took, 1e-6); near(D.cools, 5.3, 0.03);
    // the student's own scale, made on the bench: marks taken too soon give a wrong scale, patience gives the drinks' temperatures
    const def = (engine.__REG as any[]).find((d) => d.id === "g6c-particle-box"), S: any = { p: { ...def.params, setup: "thermometer" } }; def.setup(S); const go = (bath: string, sec: number) => { S.p.bath = bath; S.xn = S.xw = 0; for (let i = 0; i < sec * 20; i++) def.step(S, 0.05); };
    go("ice", 60); Q.writeMark(S); go("boil", 60); Q.writeMark(S); (["a", "b", "c"] as const).forEach((k) => { go(k, 60); const r = Q.ownScale(S)(Q.redH(S)); expect(Math.abs(r - Q.BATHS[k].T)).toBeLessThan(k === "c" ? 3 : 0.7); });
  });

  it("can say its words on every tab before anything has been set up, as when a tab is opened by its link", () => {
    const def = (engine.__REG as any[]).find((d) => d.id === "g6c-particle-box"); Q.SETUPS.forEach((o: P) => { const S = { p: { ...def.params, setup: o.value } }; [def.plain, def.eqNote, def.stageHint, Q.PREDICT[o.value as string].answer].forEach((f: (S: unknown) => unknown) => expect(() => f(S)).not.toThrow()); });
  });

  it("counts a film as a test of one thing only when that thing alone was changed", () => {
    const f = (o: P) => ({ ...Q.REFB, mean: 1, err: 0.1, ...o }), t = (...L: P[]) => Object.keys(Q.fairTests({ log: { bars: L } })).sort(), say = (...L: P[]) => Q.PLAIN.brownian({ log: { bars: L } }) as string;
    expect(t(f({ size: 5, Tw: 2, lamp: 20 }))).toEqual([]); expect(say(f({ size: 5, Tw: 2, lamp: 20 }))).toContain("changed 3 things"); expect(say(f({ size: 5, Tw: 2, lamp: 20 }))).not.toContain("water itself");
    expect(t(f({ slide: "stone" }))).toEqual(["slide"]); expect(t(f({ slide: "stone" }), f({ slide: "stone", lamp: 20 }))).toEqual(["lamp", "slide"]);
    expect(say(f({ slide: "stone" }), f({ lamp: 20 }))).not.toContain("water itself"); expect(say(f({ slide: "stone" }), f({ lamp: 20 }), f({ year: true }))).toContain("water itself");
  });

  it("lets the needle rise once for every atom it crosses, and lets the particles in the bulb need a tenth more room", () => {
    expect([0, 1, 5].map((x) => Q.bump(x))).toEqual([1, 1, 1]); expect(Q.bump(0.5)).toBeCloseTo(Math.sqrt(0.75), 9); near(Q.redTop(100) - 0.35, 1.099 * (Q.redTop(0) - 0.35), 1e-6);
  });

  it("marks every prediction by the same models that draw the result, at both ends of every slider", () => {
    const ans = (setup: string, o: P) => { const S = { p: { ...Q.BASE(), setup, ...o }, log: {} }, E = Q.PREDICT[setup], a = E.answer(S), L = typeof E.options === "function" ? E.options(S) : E.options; expect(L.map((q: P) => q.v)).toContain(a); return a; };
    expect(["water", "gold", "air"].map((mat) => ans("particles", { mat }))).toEqual(["tens", "tens", "tens"]);
    expect([{}, { slide: "soot" }, { year: true }, { lamp: 20 }, { Tw: 2 }, { Tw: 60 }, { size: 5 }, { size: 0.5 }, { slide: "germs" }, { slide: "germs", Tw: 60 }].map((o) => ans("brownian", o))).toEqual(["same", "same", "same", "same", "less", "more", "less", "more", "swim", "more"]);
    expect([ans("phases", {}), ans("phases", { gas: "he" })]).toEqual(["shake", "gas"]);
    expect([{}, { TB: 20 }, { TB: -150 }, { gB: "he", TB: 20 }, { gA: "he", TB: 300 }, { gB: "xe", TB: 500 }].map((o) => ans("temperature", o))).toEqual(["B", "same", "A", "B", "A", "A"]);
    expect([{}, { bT: 5 }, { mV: 0.25, mT: 40, bV: 0.5, bT: 20 }, { mV: 0.25, bV: 3, bT: 95 }, { mV: 0.1, mT: 5, bV: 0.5, bT: 5 }].map((o) => ans("total", o))).toEqual(["bowl", "mug", "same", "same", "bowl"]);
    for (const mV of [0.1, 0.25]) for (const mT of [5, 95]) for (const bV of [0.5, 3]) for (const bT of [5, 95]) ans("total", { mV, mT, bV, bT }); expect(ans("thermometer", {})).toBe("room");
  });
});

describe("6C-3 The Heat Transfer Bench — the models", () => {
  const M = engine.InsightLab.models["g6c-heat-transfer"] as unknown as {
    MAT: Record<string, { k: number }>; ROD: { dip: number }; RODS: string[];
    blocksRun: (o: P) => { rows: { TA: number; TB: number; q: number }[]; Tmix: number };
    rodsRun: (o: P) => Record<string, { frames: { x: number }[]; xSteady: number }>;
    tankNew: (o: P) => { T: Float64Array; heat: number }; tankStep: (K: unknown, dt: number) => void;
    tankStats: (K: unknown) => { top: number; bot: number; mean: number; umax: number; C: number };
    leslie: (o: P) => { mV: number; M: number };
    contactT: (a: unknown, TA: number, b: unknown, TB: number) => number;
    iceBlock: (o: P) => { tMelt: number | null; mIce: number; out: number; air: number; gave: number; rows: { melted: number; Ttop: number }[] };
    mixRun: (o: P) => { Tideal: number; rows: { TH: number; TC: number; lostH: number; gainC: number; toRoom: number }[] };
  };

  it("sends heat from hot to cold whichever block is which, and meets at ΣmcT/Σmc = 59.0 °C", () => {
    const a = M.blocksRun({ mA: 0.5, TA: 80, matA: "alu", mB: 0.5, TB: 10, matB: "copper", contact: "paste" });
    const b = M.blocksRun({ mA: 0.5, TA: 10, matA: "alu", mB: 0.5, TB: 80, matB: "copper", contact: "paste" });
    expect(a.Tmix).toBeCloseTo(58.98, 2);
    a.rows.forEach((r) => expect(Math.sign(r.q) === Math.sign(r.TA - r.TB) || Math.abs(r.q) < 1e-9).toBe(true));
    expect(b.rows[1].q).toBeLessThan(0);
  });

  it("reproduces Ingen-Housz: the rods' melted lengths in the order of k, copper/steel lengths² near the k ratio 25", () => {
    const R = M.rodsRun({ Tb: 95, d: 6, h: 10, Tw: 58, tEnd: 1800 }), len = (k: string) => R[k].frames[R[k].frames.length - 1].x - M.ROD.dip;
    const order = ["copper", "alu", "brass", "iron", "steel", "glass", "wood"];
    for (let i = 1; i < order.length; i++) expect(len(order[i])).toBeLessThan(len(order[i - 1]));
    expect((R.copper.xSteady - M.ROD.dip) * 100).toBeCloseTo(16.7, 1);
    const ratio = (len("copper") / len("steel")) ** 2;
    expect(ratio / (401 / 16)).toBeGreaterThan(0.95);
    expect(ratio / (401 / 16)).toBeLessThan(1.15);
  });

  type Tank = { heat: number; lost: number; dye: [number, number][]; ev: { top?: number; loop?: number } };
  const tank = (o: P, secs: number) => { const K = M.tankNew(o) as unknown as Tank; for (let i = 0; i < secs * 10; i++) M.tankStep(K, 0.1); return { K, s: M.tankStats(K) }; };

  it("turns the tank over when heated from below, and leaves it lying in layers when heated from the top", { timeout: 40000 }, () => {
    const low = tank({ liq: "water", P: 30, pos: "left" }, 130), top = tank({ liq: "water", P: 30, pos: "top" }, 130);
    expect(low.K.ev.loop).toBeGreaterThan(40);
    expect(top.K.ev.loop).toBeUndefined();
    expect(top.s.top - top.s.bot).toBeGreaterThan(1);
    expect(Math.min(...top.K.dye.map((d) => d[1]))).toBeGreaterThan(0.12);
  });

  it("keeps the tank's energy: warmer by exactly what the heater gave less what the surface lost", { timeout: 40000 }, () => {
    for (const o of [{ liq: "water", P: 60, pos: "centre" }, { liq: "glycerol", P: 30, pos: "left" }]) {
      const { K, s } = tank(o, 150);
      expect((s.mean - 20) / ((K.heat - K.lost) / s.C)).toBeCloseTo(1, 4);
    }
  });

  it("moves syrupy glycerol more slowly than water", { timeout: 40000 }, () => {
    const w = tank({ liq: "water", P: 30, pos: "left" }, 110), g = tank({ liq: "glycerol", P: 30, pos: "left" }, 110);
    expect(g.s.umax).toBeLessThan(0.65 * w.s.umax);
    expect(g.K.ev.loop).toBeUndefined();
  });

  it("gives Leslie's cube at 90 °C the readings in the ratio of ε: black 5.73 mV, white 5.49, polished 0.30", () => {
    const r = (f: string) => M.leslie({ Tw: 90, face: f, d: 0.1 }).mV;
    expect(r("black")).toBeCloseTo(5.727, 2);
    expect(r("white") / r("black")).toBeCloseTo(0.91 / 0.95, 6);
    expect(r("shiny")).toBeCloseTo(0.301, 2);
  });

  it("lowers skin to 20.6 °C on aluminium and 30.2 °C on wood, and melts ice far faster on aluminium than acrylic", () => {
    expect(M.contactT(M.MAT.skin, 33, M.MAT.alu, 20)).toBeCloseTo(20.6, 1);
    expect(M.contactT(M.MAT.skin, 33, M.MAT.wood, 20)).toBeCloseTo(30.2, 1);
    const melt = (mat: string) => M.iceBlock({ mat, Troom: 20, tEnd: 1200 });
    const a = melt("alu"), st = melt("steel"), ac = melt("acrylic");
    expect(a.tMelt).toBeGreaterThan(60); expect(a.tMelt).toBeLessThan(150);
    expect((st.tMelt as number) / (a.tMelt as number)).toBeGreaterThan(2);
    expect(ac.tMelt).toBeNull();
    expect(ac.rows[ac.rows.length - 1].melted / ac.mIce).toBeLessThan(0.3);
  });

  it("keeps the block's energy, and never melts less than nothing or more than the cube", () => {
    for (const mat of ["copper", "steel", "wood"]) for (const Troom of [5, 32]) {
      const r = M.iceBlock({ mat, Troom, tEnd: 1200 });
      expect(Math.abs(r.out - r.air - r.gave)).toBeLessThan(0.01 * r.out);
      r.rows.forEach((q) => { expect(q.melted).toBeGreaterThanOrEqual(0); expect(q.melted).toBeLessThanOrEqual(r.mIce); expect(q.Ttop).toBeLessThanOrEqual(Troom + 1e-9); });
    }
  });

  it("mixes 100 g at 80 °C with 100 g at 20 °C to 50.2 °C, and balances the ledger: lost = gained + leaked", () => {
    const X = M.mixRun({ mH: 0.1, TH: 80, add: "cold", mC: 0.1, TC: 20, cup: "foam" }), e = X.rows[X.rows.length - 1];
    expect(X.Tideal).toBeCloseTo(50.21, 2);
    expect(Math.abs(e.lostH - e.gainC - e.toRoom)).toBeLessThan(1e-6 * e.lostH);
  });

  /* what the critic found by hand: the prediction bar must be right at every setting, not only the first */
  type Pr = { answer: unknown; options: unknown; why: unknown };
  const def = engine.__REG.find((d) => d.id === "g6c-heat-transfer") as unknown as { params: P; predict: Record<string, Pr>; setup: (S: unknown) => void };
  const ask = (p: P) => {
    const S = { p: { ...def.params, ...p }, t: 0 } as Record<string, unknown>; def.setup(S);
    const q = def.predict[p.setup as string], v = (f: unknown) => (typeof f === "function" ? f(S) : f);
    return { answer: v(q.answer) as string, options: (v(q.options) as { v: string }[]).map((o) => o.v), why: v(q.why) as string };
  };

  it("predicts nothing where nothing happens: equal blocks, and wax that cannot melt", () => {
    expect(ask({ setup: "direction", TA: 50, TB: 50 }).answer).toBe("none");
    expect(ask({ setup: "direction", TA: 10, TB: 80 }).answer).toBe("heat");
    expect(ask({ setup: "conduction", Tb: 60, wax: 63 }).answer).toBe("none");
    expect(ask({ setup: "conduction" }).answer).toBe("copper");
  });

  it("always answers with one of the options it offered", () => {
    const all: P[] = [{ setup: "convection", pos: "top" }, { setup: "convection", pos: "centre", liq: "glycerol" }, { setup: "radiation" }];
    for (const TA of [-20, 20, 100]) for (const TB of [-20, 20, 100]) all.push({ setup: "direction", TA, TB });
    for (const mat1 of ["copper", "steel", "glass"]) for (const mat2 of ["foam", "glass", "steel"]) all.push({ setup: "materials", mat1, mat2 });
    for (const add of ["cold", "iron", "alu"]) for (const cup of ["foam", "glass", "steel"]) all.push({ setup: "equilibrium", add, cup, mH: 0.3, mC: 0.05 });
    all.forEach((p) => { const r = ask(p); expect(r.options).toContain(r.answer); expect(r.why).not.toMatch(/undefined|NaN/); });
  });

  it("asks about the cube that is really there: a cube as warm as the room gives nothing from either face", () => {
    const r = ask({ setup: "radiation", Tw: 20, Troom: 20 });
    expect(r.answer).toBe("nil"); expect(r.options).toContain("nil");
    expect(ask({ setup: "radiation" }).answer).toBe("same");
  });

  it("does nothing before the clock starts: blocks apart, ice in the air, can above the water", () => {
    const full = engine.__REG.find((d) => d.id === "g6c-heat-transfer") as unknown as { params: P; setup: (S: unknown) => void; step: (S: unknown, dt: number) => void };
    for (const [setup, wait] of [["direction", 0.9], ["materials", 5.8], ["equilibrium", 1.8]] as [string, number][]) {
      const S = { p: { ...full.params, setup }, t: 0, ts: 0 }; full.setup(S);
      for (let t = 0; t < wait - 0.1; t += 0.05) full.step(S, 0.05);
      expect(S.ts, setup).toBe(0);
      for (let t = 0; t < 1; t += 0.05) full.step(S, 0.05);
      expect(S.ts, setup).toBeGreaterThan(0);
    }
  });

  it("reaches equilibrium in every cup, so the lab can keep the result: iron in the steel mug meets at 65.6 °C, the water down 14 °C", () => {
    for (const add of ["cold", "iron", "granite"]) for (const cup of ["foam", "glass", "steel"]) {
      expect((M.mixRun({ mH: 0.3, TH: 80, add, mC: 0.05, TC: 20, cup, tEnd: 900 }) as unknown as { tEq: number | null }).tEq).not.toBeNull();
    }
    const r = M.mixRun({ mH: 0.1, TH: 80, add: "iron", mC: 0.2, TC: 20, cup: "steel", tEnd: 900 }) as unknown as { tEq: number; rows: { t: number; TH: number; TC: number }[] };
    const at = r.rows.filter((q) => q.t <= r.tEq).pop() as { TH: number; TC: number };
    expect((at.TH + at.TC) / 2).toBeCloseTo(65.6, 0);
    expect(80 - at.TH).toBeGreaterThan(12);
  });
});

describe("6C-4 The Specific Heat Investigation — the models", () => {
  type Cup = { rows: { t: number; T: number; Th: number; Tp: number; E: number; lost: number }[]; C: number; T0: number };
  type Beach = { rows: { h: number; sand: number[]; sea: number; air: number }[]; balance: { in: number; out: number; stored: number } };
  const M = engine.InsightLab.models["g6c-specific-heat"] as unknown as {
    MATS: Record<string, { c: number; liquid?: boolean }>; FIVE: string[]; HEATER: { C: number };
    ATOMS: Record<string, { n: number; u: number }>;
    cupRun: (o: P) => Cup; riseOf: (R: Cup) => number; rowAt: (r: Cup["rows"], t: number) => Cup["rows"][0];
    known: (p: P) => { k: string; slope: number }[]; verdict: (p: P) => string; BASE: () => P;
    judge: (S: unknown) => { ok: boolean | null; text: string }; rulerState: (S: unknown) => string; advice: (S: unknown) => string; nearest: (p: P) => string;
    fit: (L: { t: number; T: number }[]) => { slope: number; a: number }; slack: (b: number) => number; canReads: (S: unknown) => { t: number; T: number }[]; CANS: Record<string, string>;
    fallen: (p: P, h: number) => number; storedSand: (B: Beach, p: P, h: number) => { E: number }; storedSea: (B: Beach, p: P, h: number) => number;
    runOf: (S: unknown, k?: string) => Cup; CTH: { lo: number; hi: number }; mHi: (p: P) => number;
    beachDay: (o: P) => Beach; swing: (v: number[]) => number;
  };
  const run = (mat: string, m: number, E: number, more: P = {}) => M.cupRun({ mat, m, P: 50, tOn: E / 50, tEnd: E / 50 + 60, ...more });

  it("keeps the energy account: heater in = stored in sample, cup and heater + lost to the room, within 0.1 %, at every slider end", () => {
    M.FIVE.forEach((mat) => [0.2, 0.3, 0.6, 0.8].forEach((m) => ["double", "glass"].forEach((cup) => [2000, 14000].forEach((E) => [15, 35].forEach((T0) => {
      const R = run(mat, m, E, { cup, T0 }), r = R.rows[R.rows.length - 1], stored = (r.T - T0) * R.C + (r.Th - T0) * M.HEATER.C;
      expect(Math.abs((stored + r.lost) / r.E - 1)).toBeLessThan(1e-3);
    })))));
  });

  it("never heats a sample past its thermometer's scale, nor water near boiling, with the largest energy in the smallest mass", () => {
    M.FIVE.forEach((mat) => expect(Math.max(...run(mat, 0.3, 12000).rows.map((r) => r.Tp))).toBeLessThan(100));
    expect(20 + M.riseOf(run("water", 0.2, 14000))).toBeLessThan(40);
    expect(20 + M.riseOf(run("oil", 0.2, 14000))).toBeLessThan(55);
    ["water", "oil"].forEach((mat) => ["double", "glass"].forEach((cup) => expect(Math.max(...run(mat, 0.2, 24000, { P: 80, tOn: 300, tEnd: 340, T0: 35, cup }).rows.map((r) => r.T))).toBeLessThan(mat === "water" ? 62 : 95)));
  });

  it("orders the five materials by their specific heat: 500 g with 10 kJ warm 4.7, 9.7, 20, 37 and 42 °C", () => {
    const rise = M.FIVE.map((k) => M.riseOf(run(k, 0.5, 10000)));
    [4.7, 9.7, 20.1, 36.6, 41.6].forEach((v, i) => expect(rise[i]).toBeCloseTo(v, 0));
    // against ΔT = Q/(mc) with nothing lost: within the cup's, the heater's and the room's share
    M.FIVE.forEach((k, i) => { const ideal = 10000 / (0.5 * M.MATS[k].c); expect(rise[i] / ideal).toBeLessThan(1); expect(rise[i] / ideal).toBeGreaterThan(0.78); });
  });

  it("halves the warming when the mass doubles (within 4 %), and makes equal cups equal", () => {
    expect(M.riseOf(run("water", 0.3, 12000)) / M.riseOf(run("water", 0.6, 12000))).toBeCloseTo(1.96, 1);
    expect(M.riseOf(run("oil", 0.4, 12000))).toBe(M.riseOf(run("oil", 0.4, 12000)));
  });

  it("spoils the test so that oil seems to warm less than water, and mends it so that oil warms about twice as much", () => {
    const five = (mat: string, m: number, P: number) => M.riseOf(M.cupRun({ mat, m, P, tOn: 300, tEnd: 340 })), A = five("water", 0.3, 50);
    expect(five("oil", 0.6, 30)).toBeLessThan(A);
    expect(five("oil", 0.3, 50) / A).toBeCloseTo(2.03, 1);
    const p = M.BASE();
    expect(M.verdict(p)).toBe("mixed");
    expect(M.verdict({ ...p, bM: 0.3, bP: 50 })).toBe("fair");
    expect(M.verdict({ ...p, bM: 0.3, bP: 50, quest: "mass" })).toBe("other");
    expect(M.verdict({ ...p, bM: 0.3, bP: 50, bMat: "water" })).toBe("none");
  });

  it("lets the thermometer climb 0.9 °C more after switch-off, for about half a minute, then cool slowly", () => {
    const R = M.cupRun({ mat: "water", m: 0.2, P: 100, tOn: 180, tEnd: 480 }), at = (t: number) => M.rowAt(R.rows, t).Tp, top = Math.max(...R.rows.map((r) => r.Tp)), when = R.rows.find((r) => r.Tp === top)!.t;
    expect(top - at(180)).toBeCloseTo(0.93, 1);
    expect(when - 180).toBeGreaterThan(20); expect(when - 180).toBeLessThan(40);
    expect((at(240) - at(480)) / 4).toBeLessThan(0.3);                                  // °C a minute, against 6.8 while heating
  });

  it("separates the known materials by the steepness of their lines, at every mass on offer", () => {
    const s = M.known({ aM: 0.5 }).map((q) => q.slope);
    [1.4, 2.9, 6.0, 10.9, 12.3].forEach((v, i) => expect(s[i]).toBeCloseTo(v, 0));
    [0.4, 0.6, 0.8].forEach((aM) => { const k = M.known({ aM }).map((q) => q.slope); for (let i = 1; i < 5; i++) expect(k[i] / k[i - 1]).toBeGreaterThan(1.1); });
  });

  it("shows the same tiny mass of each on the cards, and 25 J/K for every mole of atoms in the metals", () => {
    Object.values(M.ATOMS).forEach((a) => expect(Math.abs((a.n * a.u) / 2540 - 1)).toBeLessThan(0.02));
    ["alu", "iron", "copper"].forEach((k) => expect((M.MATS[k].c * M.ATOMS[k].u) / 1000).toBeCloseTo(24.7, 0));
  });

  it("settles into a day at the beach: sand 48 °C at 1 pm, the 5 m sea changing by 0.6 °C, the day's heat gone by 27 cm", () => {
    const B = M.beachDay({ S: 900, mix: 5 }), top = B.rows.map((r) => r.sand[0]), hot = Math.max(...top);
    expect(hot).toBeCloseTo(48, 0);
    expect(B.rows[top.indexOf(hot)].h).toBeGreaterThan(12); expect(B.rows[top.indexOf(hot)].h).toBeLessThan(14);
    expect(M.swing(B.rows.map((r) => r.sea))).toBeCloseTo(0.62, 1);
    expect(M.swing(B.rows.map((r) => r.sand[26]))).toBeGreaterThan(1); expect(M.swing(B.rows.map((r) => r.sand[28]))).toBeLessThan(1);
  });

  it("balances the sand's day and stays believable at every end: no sand past 60 °C, none below 10 °C, more waves a steadier sea", () => {
    [300, 1100].forEach((S) => [0.5, 10].forEach((mix) => ["dry", "wet"].forEach((sand) => {
      const B = M.beachDay({ S, mix, sand }), all = B.rows.flatMap((r) => r.sand), b = B.balance;
      expect(Math.abs(b.in - b.out - b.stored) / b.in).toBeLessThan(0.02);
      expect(Math.max(...all)).toBeLessThan(60); expect(Math.min(...all)).toBeGreaterThan(10);
      expect(Math.abs(B.rows[0].sea - B.rows[B.rows.length - 1].sea)).toBeLessThan(0.1);
    })));
    const sea = (mix: number) => M.swing(M.beachDay({ S: 900, mix }).rows.map((r) => r.sea));
    expect(sea(0.5)).toBeGreaterThan(5 * sea(5));
  });

  type Lab = { params: P; setup: (S: unknown) => void; predict: Record<string, Record<string, unknown>>; controls: { items: { key: string; min?: number; max?: number }[] }[] };
  const def = (engine.__REG as unknown as (Lab & { id: string })[]).find((d) => d.id === "g6c-specific-heat") as Lab;
  const state = (p: P) => { const S = { p: { ...def.params, ...p }, t: 0 } as unknown as { p: P; ts: number; pins: P[] }; try { def.setup(S); } catch { /* the camera needs a page */ } return S; };
  const ask = (p: P) => { const S = state(p), q = def.predict[p.setup as string], v = (f: unknown) => (typeof f === "function" ? f(S) : f); return { answer: v(q.answer) as string, options: (v(q.options) as { v: string }[]).map((o) => o.v), text: [v(q.ask), v(q.why)].join(" ") }; };

  it("names what is in a can only when the line follows its readings: at the limits of a fitting line the name is still right", () => {
    ["X", "Y", "Z"].forEach((can) => [0.4, 0.5, 0.6, 0.7, 0.8].forEach((aM) => {
      const S = state({ setup: "analyze", can, aM }), L = M.canReads(S).filter((q) => q.t >= 30), f = M.fit(L), mid = f.a + (f.slope * 2.25);
      [-1, 0, 1].forEach((side) => { const b = f.slope + side * 0.98 * M.slack(f.slope), r0 = mid - b * 2.25; Object.assign(S.p, { r0, r1: r0 + 4 * b }); expect(["fits", "near"]).toContain(M.rulerState(S)); if (side === 0) expect(M.rulerState(S)).toBe("fits"); expect(M.nearest(S.p)).toBe(M.CANS[can]); });
    }));
    expect(M.rulerState(state({ setup: "analyze", can: "Y", r0: 21.5, r1: 30 }))).toBe("shallow");      // the critic's line, which used to be called water
    // following the advice one ring at a time always arrives, from any start, for every can
    ["X", "Y", "Z"].forEach((can) => [[15, 75], [75, 15], [18, 31.5], [30, 30], [15, 40]].forEach(([r0, r1]) => { const S = state({ setup: "analyze", can, r0, r1 }); let n = 0; while (M.rulerState(S) !== "fits" && n++ < 1300) { const a = M.advice(S), k = a.includes("left") ? "r0" : "r1"; S.p[k] = +((S.p[k] as number) + (a.startsWith("raise") ? 0.1 : -0.1)).toFixed(1); } expect(M.rulerState(S)).toBe("fits"); }));
    expect(M.rulerState(state({ setup: "analyze", can: "X", r0: 19, r1: 42.8 }))).toBe("near");          // every point on one side: nothing is named yet
    expect(M.rulerState(state({ setup: "analyze", can: "Y", r0: 25, r1: 36.5 }))).toBe("high");
  });

  it("accepts an explanation only when claim, evidence and reasoning belong together, and weighs it for this beach", () => {
    const hand = (p: P, pins: P[] = []) => { const S = state({ setup: "explain", hand: true, ...p }); S.pins = pins; return M.judge(S); }, good = [{ h: 13, d: 0, T: 48, ds: 0, sea: 22 }, { h: 13, d: 30, T: 28, ds: 30, sea: 22 }];
    expect(hand({ claim: "depth", evid: "pins", why: "less" }, good).ok).toBe(true);
    expect(hand({ claim: "depth", evid: "pins", why: "less" }).ok).toBe(false);
    expect(hand({ claim: "needs", evid: "pins", why: "kind" }, good).ok).toBe(false);                     // depth evidence says nothing about energy for each degree
    expect(hand({ claim: "needs", evid: "cups", why: "kind" }).ok).toBe(false);                          // nobody tested sand in the five cups
    const deep = hand({ claim: "needs", evid: "table", why: "kind" }); expect(deep.ok).toBe(true); expect(deep.text).toMatch(/bigger reason/);
    expect(hand({ claim: "needs", evid: "table", why: "kind", mix: 0.5 }).text).not.toMatch(/bigger reason/);
    expect(hand({ claim: "depth", evid: "pins", why: "less" }, good).text).toMatch(/top 8 cm/); expect(hand({ claim: "depth", evid: "pins", why: "less", sand: "wet" }, good).text).toMatch(/top 13 cm/);
    expect(hand({ claim: "depth", evid: "pins", why: "less" }, [{ h: 17, d: 3, T: 27, ds: 3, sea: 22 }, { h: 17, d: 15, T: 25.5, ds: 15, sea: 22 }]).text).toMatch(/nearer 1 pm/);
    ["takes", "conduct"].forEach((claim) => ["pins", "cups", "table", "light"].forEach((evid) => ["less", "kind", "more"].forEach((why) => expect(hand({ claim, evid, why }, good).ok).toBe(false))));
    expect(hand({ claim: "depth", evid: "pins", why: "less" }, good.map((k) => ({ ...k, ds: 5 }))).text).toMatch(/blue probe/); expect(hand({ claim: "depth", evid: "pins", why: "less" }, good.map((k) => ({ ...k, ds: 30 }))).ok).toBe(false);
    expect(hand({ claim: "depth", evid: "pins", why: "less", mix: 0.5 }, good.map((k, i) => ({ ...k, ds: i ? 70 : 5 }))).text).toMatch(/inside the stirred water/);
    const far = [{ h: 10, d: 0, T: 43, ds: 5, sea: 20.6 }, { h: 17, d: 30, T: 28, ds: 40, sea: 25.1 }]; expect(hand({ claim: "depth", evid: "pins", why: "less", mix: 0.5 }, far).text).toMatch(/The clock waits/);      // readings seven hours apart compare nothing
         // a pin in the still water below shows no sharing      // half the claim is about the water
    expect(deep.text).toMatch(/water needs 5 times/); expect(hand({ claim: "needs", evid: "table", why: "kind", sand: "wet" }).text).toMatch(/water needs 3 times/);   // 4186 ÷ 830 and 4186 ÷ 1300, as in the table
    let right = 0; ["depth", "needs", "takes", "conduct"].forEach((claim) => ["pins", "cups", "table", "light"].forEach((evid) => ["less", "kind", "more"].forEach((why) => { if (hand({ claim, evid, why }, good).ok) right++; }))); expect(right).toBe(2);
  });

  it("never keeps more grains than fell, on sand or sea, at any hour and setting; by 1 pm the dry sand has kept 1 part in 7", () => {
    for (const S of [300, 900, 1100]) for (const mix of [0.5, 5, 10]) for (const sand of ["dry", "wet"]) { const p = { S, mix, sand }, B = M.beachDay(p); for (let h = 7; h <= 24; h++) { const f = M.fallen(p, h); expect(M.storedSand(B, p, h).E).toBeLessThan(f); expect(M.storedSea(B, p, h)).toBeLessThan(0.93 * f); } }
    const p = { S: 900, mix: 5, sand: "dry" }, B = M.beachDay(p); expect(M.fallen(p, 13) / M.storedSand(B, p, 13).E).toBeGreaterThan(6); expect(M.fallen(p, 13) / M.storedSand(B, p, 13).E).toBeLessThan(8);
  });

  it("keeps every red column on its printed scale, with the strongest heater in the least liquid", () => {
    const top = (p: P, k?: string) => Math.max(...M.runOf(state(p), k).rows.map((r) => r.Tp));
    expect(top({ setup: "collect", cMat: "oil", cM: 0.2, cP: 100, cOn: 4 })).toBeLessThan(M.CTH.hi);
    expect(top({ setup: "plan", bMat: "oil", bM: 0.2, bP: 80, bT: 35 }, "B")).toBeLessThan(90);
    ["water", "oil"].forEach((liq) => expect(top({ setup: "mass", liq, mA: 0.2, Em: 14 })).toBeLessThan(M.mHi({ liq })));
  });

  it("answers every prediction from the state, with one of its options, at equal, extreme and nothing-happens settings", () => {
    expect(ask({ setup: "mass", mA: 0.4, mB: 0.4 }).answer).toBe("same"); expect(ask({ setup: "mass", mA: 0.6, mB: 0.3 }).answer).toBe("more"); expect(ask({ setup: "mass" }).answer).toBe("less");
    expect(ask({ setup: "explain" }).answer).toBe("none"); expect(ask({ setup: "explain", mix: 0.5 }).answer).toBe("half");
    const all: P[] = [{ setup: "material", m: 0.6, E: 2 }, { setup: "plan", bMat: "water", bM: 0.3, bP: 50 }, { setup: "analyze", can: "Z" }];
    for (const cM of [0.2, 0.6]) for (const cP of [40, 100]) for (const cOn of [1, 4]) for (const cMat of ["water", "oil"]) all.push({ setup: "collect", cM, cP, cOn, cMat });
    for (const S of [300, 1100]) for (const mix of [0.5, 10]) for (const sand of ["dry", "wet"]) all.push({ setup: "explain", S, mix, sand });
    all.forEach((p) => { const r = ask(p); expect(r.options).toContain(r.answer); expect(r.text).not.toMatch(/undefined|NaN/); });
  });
});

describe("6C-5 The Thermal Design Studio — the models", () => {
  const lab = defs.find((d) => d.id === "g6c-design-studio") as unknown as {
    problems: { params: P; measure: (S: unknown) => number; working: string }[]; plain: (S: unknown) => string; eqNote: (S: unknown) => string; stageHint: (S: unknown) => string;
    walkthrough: { ask: string; reveal: string }[]; lede: string; notes: string; name: string; readouts: (S: unknown) => { value: string }[];
  };
  type Box = { stuff: string; wall: number; np: number; basket: number; seam: string; lid: string; id?: string };
  type Pred = { ask: unknown; options: unknown; answer: (S: unknown) => string; why: unknown; about: (S: unknown) => string };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const M = engine.InsightLab.models["g6c-design-studio"] as any, G = M.G6C5;
  const box = (o: Partial<Box> = {}): Box => ({ stuff: "foam", wall: 0.04, np: 12, basket: 0.1, seam: "taped", lid: "white", ...o });
  const state = (o: P) => ({ p: { ...M.BASE(), ...o }, log: { own: [], hot: {}, coats: [], trays: [], walks: [], roads: [], fixes: [], races: [], put: [0, 2, 3, 5, 8, 11], ord: { lo: -10, hi: 35, sort: {} as P, seen: false, ok: false, say: "" } }, ts: 0, tg: 0, go: false, done: false, shk: 0, rep: null, bin: {} });
  const answer = (o: P) => (M.PREDICT[state(o).p.setup] as Pred).answer(state(o));

  it("accounts for all the energy that enters a box, and stays within 20 % of the real box of 40 h", () => {
    const r = G.box.run({ ...G.roads.HOT, stuff: "foam", wall: 0.04, packs: 12, basket: 0.1, seam: "taped", lid: "white", state: G.roads.RESTED, hours: 30 });
    expect(Math.abs(r.balance)).toBeLessThan(1e-3 * Math.abs(r.gain));
    expect(M.hotHours(box())).toBeGreaterThan(32); expect(M.hotHours(box())).toBeLessThan(48);
  });

  it("gives the best hours to a wall in the middle, because at 8 cm no pack fits", () => {
    const h = [0.02, 0.04, 0.06, 0.08].map((wall) => M.hotHours(box({ wall, np: G.packing.most(wall, { basket: 0.1 }) })));
    expect(Math.max(...h)).toBe(h[1]); expect(h[3]).toBeLessThan(1); expect(h[2]).toBeGreaterThan(h[0]);
    expect(G.packing.most(0.08, { basket: 0.1 })).toBe(0);
  });

  it("changes the answer of the four-box race with the packs: 4 cm when full, 6 cm with four each", () => {
    expect(answer({ setup: "build", fit: 18 })).toBe("w4"); expect(answer({ setup: "build", fit: 4 })).toBe("w6");
    for (const stuff of ["foam", "wool", "card", "plastic", "panel"]) for (const fit of [2, 4, 8, 18]) expect(["w2", "w4", "w6", "w8", "same"]).toContain(answer({ setup: "build", stuff, fit }));
  });

  it("asks for a real choice: thin and full or thick and light for the far village, only cardboard for the near one, and the starting box fails both", () => {
    const thin = box({ wall: 0.03, np: 12 }), thick = box({ wall: 0.06, np: 6 }), card = box({ stuff: "card", wall: 0.07, np: 4 });
    expect(M.passes(thin, "far")).toBe(true); expect(M.passes(thick, "far")).toBe(true); expect(M.weight(thin).kg.all).toBeGreaterThan(M.weight(thick).kg.all + 2);
    expect(M.passes(card, "near")).toBe(true); expect(M.passes(card, "far")).toBe(false);
    for (let w = 1; w <= 8; w++) for (let np = 0; np <= G.packing.most(w / 100, { basket: 0.1 }); np++) expect(M.passes(box({ wall: w / 100, np }), "near")).toBe(false);
    for (const o of ["near", "far"]) { expect(M.passes(box({ wall: 0.03, np: 4 }), o)).toBe(false); expect(M.passes(box({ wall: 0.08, np: 0 }), o)).toBe(false); }
    expect(M.passes(box(), "far")).toBe(false);            // 42.7 h, but 41 coins
  });

  it("runs every box until its bottles are warm: the empty panel lasts days, and no result is cut off", () => {
    const h = [0.02, 0.04, 0.06].map((wall) => M.hotHours(box({ stuff: "panel", wall, np: G.packing.most(wall, { basket: 0.1 }) })));
    h.forEach((x) => { expect(x).toBeGreaterThan(90); expect(x).toBeLessThan(200); }); expect(answer({ setup: "build", stuff: "panel" })).toBe("w4");
  });

  it("holds the order to the student's own bottles, and sorts criteria from constraints", () => {
    const S = state({ setup: "define", dv: "order" }), T = G.define.tray({ kind: "needle", places: [-15, -5, 2, 8, 25, 45], days: 14 }); S.log.ord.sort = Object.fromEntries(M.LINES.map((l: { k: string; c: string }) => [l.k, l.c]));
    expect(M.limitCheck(S).ok).toBe(false); (S.log.trays as unknown[]).push({ kind: "needle", days: 14, b: T.bottles });
    M.checkOrder(S); expect(S.log.ord.ok).toBe(false); expect(S.log.ord.say).toMatch(/−5 °C froze/); S.log.ord.lo = 0; S.log.ord.hi = 30; M.checkOrder(S); expect(S.log.ord.ok).toBe(true); S.log.ord.hi = 20; M.checkOrder(S); expect(S.log.ord.say).toMatch(/25 °C was good: the upper limit is too strict/); S.log.ord.hi = 48; M.checkOrder(S); expect(S.log.ord.say).toMatch(/45 °C spoiled/); S.log.ord.hi = 30;
    const D = state({ setup: "define", dv: "order" }); (D.log.trays as unknown[]).push({ kind: "needle", days: 1, b: G.define.tray({ kind: "needle", places: [-15, -5, 2, 8, 25, 45], days: 1 }).bottles }); for (const [lo, hi] of [[-4, -3], [0, 1], [2, 3], [0, 50]]) { D.log.ord.lo = lo; D.log.ord.hi = hi; expect(M.limitCheck(D).ok).toBe(false); } D.log.ord.lo = 0; D.log.ord.hi = 45; expect(M.limitCheck(D).ok).toBe(true);
    S.log.ord.lo = 11; M.checkOrder(S); expect(S.log.ord.say).toMatch(/2 °C was good/); S.log.ord.lo = 0;
    S.log.ord.sort.kg = "crit"; M.checkOrder(S); expect(S.log.ord.say).toBe("One line in the wrong place");
  });

  it("uses one rule for the heat sticker: a hot day in the box hardly darkens it", () => {
    const r = M.walkOf(M.LENT[0], state({ setup: "test", on: "tub", rest: 30 }).p).run; expect(r.bottles.lid.max).toBeGreaterThan(20); expect(M.sticker(r.rows, "lid", 12)).toBeLessThan(0.02);
  });

  it("names the true cause when a bottle gets warm: ice still there and the lid was open, or loose seams, or no ice at all", () => {
    const why = (id: number, o: P) => M.warmWords(M.LENT[id], state({ setup: "test", ...o }).p) as string;
    expect(why(0, { rest: 15, open: 3 })).toMatch(/still ice.*open lid/); expect(why(1, { rest: 15 })).toMatch(/still ice.*(seams|dark lid)/); expect(why(0, { on: "tub", rest: 30 })).toMatch(/all their ice was gone/); expect(why(0, { pk: "cool" })).toMatch(/Water at 5/);
    expect(M.packSays(state({ on: "tub", rest: 30 }).p)).toBe("all water now"); expect(M.packSays(state({ rest: 0 }).p)).toBe("solid");
  });

  it("agrees with the real rule for resting: about 45 minutes on a board until the ice rattles, and 5 minutes are enough only in water", () => {
    expect(M.rattleMin("wood")).toBeGreaterThan(40); expect(M.rattleMin("wood")).toBeLessThan(55); expect(M.rattleMin("tub")).toBeLessThan(5);
    expect(answer({ setup: "test", rest: 5, on: "wood" })).toBe("frost"); expect(M.packSays(state({ rest: 30 }).p)).toBe("solid"); expect(M.packSays(state({ rest: 5, on: "tub" }).p)).toBe("it rattles");
    expect(M.luck(state({ rest: 5, on: "tub" }).p)).toBe(""); expect(M.luck(state({ rest: 15 }).p)).toMatch(/did not rattle/);
  });

  it("gives an honest verdict in the corners: water on the pass in a leaky box, polio in the frost, a repair that cannot be made", () => {
    const S = state({ setup: "compare", road: "pass", pk2: "cool", b1: "B", b2: "B" }); expect(M.PREDICT.compare.answer(S)).toBe("neither"); expect(M.PREDICT.compare.why(S)).toMatch(/seams|walls|water/); expect(M.PREDICT.compare.why(S)).not.toMatch(/What if the packs held water/);
    const T = G.define.tray({ kind: "polio", places: [-15, -5, 2, 8, 25, 45], days: 28 }).bottles; expect(T[0].ice).toBe(true); expect(T[0].good).toBe(true);
    expect(M.noFit(M.LENT[0], "seams")).toMatch(/taped seams already/); expect(M.noFit(M.LENT[1], "packs")).toMatch(/No room/);
    expect(M.PREDICT.compare.ask(state({ setup: "compare", b1: "A", b2: "B" }))).toMatch(/loose seams, dark lid/);
    expect(M.PREDICT.compare.why(state({ setup: "compare", b1: "B", b2: "B" }))).toMatch(/seams are loose, and walking pushes warm air/); expect(M.PREDICT.compare.why(state({ setup: "compare", b1: "A", b2: "A" }))).toMatch(/Two equal boxes/);
    expect(M.PREDICT.build.why(state({ setup: "build", fit: 8 }))).not.toMatch(/same few packs/); expect(M.PREDICT.redesign.why(state({ setup: "redesign", fix: "white" }))).toMatch(/won nothing/);
  });

  it("hides the frost from a thermometer in the middle that writes every four hours, which is how the lab begins", () => {
    const p = state({ setup: "test" }).p, W = M.walkOf(M.LENT[0], p); expect(W.answer).toBe("frost"); [0, 4, 8, 12].forEach((h) => { const r = W.run.rows.reduce((a: Row, b: Row) => (Math.abs(b.h - h) < Math.abs(a.h - h) ? b : a)); expect(r.middle).toBeGreaterThan(0); expect(r.middle).toBeLessThan(10); });
  });

  it("saves ice with foam, wool and card, hardly with painted metal, and best with an empty panel", () => {
    const left = (o: P) => 100 * G.materials.race({ thick: 0.02, ...o }).coat.left, bare = 100 * G.materials.race({ coat: "wool", thick: 0.02 }).bare.left;
    expect(bare).toBeGreaterThan(30); expect(bare).toBeLessThan(42);
    expect(left({ coat: "foam" })).toBeGreaterThan(left({ coat: "plastic" }) + 20);
    expect(left({ coat: "panel" })).toBeGreaterThan(left({ coat: "panel", prick: true })); expect(left({ coat: "panel" })).toBeGreaterThan(left({ coat: "foam" }));
    expect(left({ coat: "wool", thick: 0.04 })).toBeGreaterThan(left({ coat: "wool", thick: 0.04, squash: 3 }));
    expect(answer({ coat: "metal" })).toBe("same"); expect(answer({})).toBe("coat"); expect(answer({ tea: true })).toBe("coat"); expect(answer({ thick: 0.01 })).toBe("coat"); expect(answer({ thick: 0.04 })).toBe("coat");
  });

  it("keeps the published end points of the heat stickers: 30 days at 37 °C and 193 at 25 °C, 2 days for polio drops", () => {
    expect(G.define.daysTo("needle", 37)).toBeCloseTo(30, 6); expect(G.define.daysTo("needle", 25)).toBeCloseTo(193, 6); expect(G.define.daysTo("polio", 37)).toBeCloseTo(2, 6);
    expect(G.define.hoursToIce(-10)).toBeGreaterThan(110 / 60 - 0.1); expect(G.define.hoursToIce(-10)).toBeLessThan(130 / 60 + 0.1);
  });

  it("finds each of the four answers with six bottles", () => {
    expect(answer({ setup: "define", days: 1 })).toBe("cold"); expect(answer({ setup: "define", days: 14 })).toBe("both");
    expect(answer({ setup: "define", kind: "polio", days: 1 })).toBe("hot");
    const S = state({ setup: "define", days: 1 }); S.log.put = [3, 4, 5, 6, 7, 8]; expect(M.PREDICT.define.answer(S)).toBe("none");
  });

  it("freezes a bottle in the desert with unrested packs, and saves it with rest or with metal under the packs", () => {
    expect(answer({ setup: "test" })).toBe("frost"); expect(answer({ setup: "test", pk: "cool" })).toBe("warmth"); expect(answer({ setup: "test", rest: 30 })).toBe("none");
    expect(answer({ setup: "test", rest: 5, on: "blanket" })).toBe("frost"); expect(answer({ setup: "test", rest: 5, on: "metal" })).toBe("none"); expect(answer({ setup: "test", rest: 5, on: "tub" })).toBe("none");
    const cold = ["blanket", "wood", "metal", "tub"].map((on) => M.walkOf(M.LENT[0], state({ setup: "test", rest: 5, on }).p).run.bottles.touch.min);
    expect(cold.slice().sort((a: number, b: number) => a - b)).toEqual(cold);          // the better the way for energy, the warmer the coldest bottle
  });

  it("changes the winner with the road: both in the desert, only the heavy box in the forest, neither on the pass unless it carries water", () => {
    expect(answer({ setup: "compare", road: "desert" })).toBe("both"); expect(answer({ setup: "compare", road: "forest" })).toBe("second");
    expect(answer({ setup: "compare", road: "forest", b1: "D", b2: "C" })).toBe("first"); expect(answer({ setup: "compare", road: "pass" })).toBe("neither"); expect(answer({ setup: "compare", road: "pass", pk2: "cool" })).toBe("both");
    const r = M.pairOf(state({ setup: "compare", b1: "C", b2: "C" })); expect(r.a.safe).toBeCloseTo(r.b.safe, 9);
  });

  it("makes tape the best buy on box B, and a thicker wall worth more once it is taped", () => {
    const B = M.LENT[1], gain = (b: Box, k: string, sun: boolean) => M.labHours(M.fixed(b, k), sun) - M.labHours(b, sun), T = M.fixed(B, "seams");
    expect(gain(B, "seams", true)).toBeGreaterThan(gain(B, "wall", true) + 1); expect(gain(T, "wall", true)).toBeGreaterThan(gain(B, "wall", true) + 1);
    expect(gain(B, "white", true)).toBeGreaterThan(0.5); expect(Math.abs(gain(B, "white", false))).toBeLessThan(0.5);
    expect(M.fits(B, "packs")).toBe(false); expect(gain(B, "none", true)).toBe(0);
    expect(M.fixCost(B, "wall")).toBeGreaterThan(M.fixCost(B, "seams")); expect(gain(B, "seams", false) / M.fixCost(B, "seams")).toBeGreaterThan(gain(B, "wall", false) / M.fixCost(B, "wall"));
    expect([answer({ setup: "redesign", fix: "none" }), answer({ setup: "redesign", fix: "wall" }), answer({ setup: "redesign", fix: "seams" })]).toEqual(["none", "some", "lots"]);
  });

  it("offers every answer it can give, in words, at both ends of every slider, also when a tab is opened by its link", () => {
    const val = (x: unknown, S: unknown) => (typeof x === "function" ? (x as (s: unknown) => unknown)(S) : x);
    const cases: P[] = [{ thick: 0.01 }, { thick: 0.04, squash: 3 }, { coat: "foil" }, { coat: "panel", prick: true }, { setup: "define", days: 60, kind: "polio" }, { setup: "build", fit: 2 }, { setup: "build", mw: "mine", wall: 0.01, np: 18 }, { setup: "build", mw: "mine", wall: 0.08, np: 0 }, { setup: "test", rest: 5 }, { setup: "test", box: "C", rest: 15, open: 3 }, { setup: "test", rest: 0 }, { setup: "test", rest: 30, open: 3 }, { setup: "test", box: "B", pk: "cool" }, { setup: "compare", b1: "A", b2: "B", road: "pass" }, { setup: "redesign", rbox: "D", fix: "packs" }, { setup: "redesign", rbox: "C", fix: "white", lamps: false }];
    for (const o of cases) { const S = state(o), Q = M.PREDICT[S.p.setup as string] as Pred, ids = (val(Q.options, S) as { v: string }[]).map((x) => x.v); expect(ids).toContain(Q.answer(S)); expect(String(val(Q.ask, S))).not.toMatch(/undefined|NaN/); expect(String(val(Q.why, S))).not.toMatch(/undefined|NaN/); }
    for (const s of M.SETUPS as { value: string }[]) { const S = { p: { ...M.BASE(), setup: s.value } }; expect(lab.plain(S).length).toBeGreaterThan(20); expect(lab.eqNote(S).length).toBeGreaterThan(20); expect(lab.stageHint(S)).not.toMatch(/undefined/); }
  });

  it("prints the measured answer in every worked problem", () => {
    lab.problems.forEach((q) => { const v = Math.abs(q.measure(state(q.params))), n = (q.working.replace(/,(?=\d{3})/g, "").match(/\d+(\.\d+)?/g) || []).map(Number); expect(n.some((x) => Math.abs(x - v) <= Math.max(0.05 * v, 0.02)), q.working + " | " + v).toBe(true); });
  });

  it("lets a pricked panel fall below cardboard, because loose air turns round in it", () => {
    const left = (o: P) => G.materials.race({ thick: 0.02, ...o }).coat.left; expect(left({ coat: "panel", prick: true })).toBeLessThan(left({ coat: "card" })); expect(left({ coat: "panel", prick: true })).toBeGreaterThan(left({ coat: "foil" }));
    expect(M.PREDICT.materials.why(state({ coat: "foil" }))).toMatch(/glow/); expect(M.PREDICT.materials.why(state({ coat: "panel", prick: true }))).toMatch(/Air got in/);
  });

  it("walks every box on until it loses a bottle, so the hours to spare are true ones", () => {
    const d = M.pairOf(state({ setup: "compare", b1: "D", b2: "A", road: "pass", pk2: "cool" })); for (const r of [d.a, d.b]) { expect(r.arrives).toBe(true); expect(Math.min(r.hours ?? Infinity, r.firstFrost)).toBeLessThan(Infinity); expect(r.safe).toBeGreaterThan(55); }
    expect(Math.abs(d.a.safe - d.b.safe)).toBeGreaterThan(5); const S = { ...state({ setup: "compare", b1: "D", b2: "A", road: "pass", pk2: "cool" }), sent: 0 }; expect(M.sentWords(S)).toMatch(/hours to spare/);
  });

  it("counts a bottle as warm the moment it passes 10 °C, by one rule everywhere", () => {
    const p = state({ setup: "test", rest: 30, open: 3 }).p, W = M.walkOf(M.LENT[0], p), first = W.run.rows.find((r: Row) => Math.max(r.middle, r.lid) >= 10) as Row; expect(first).toBeTruthy(); expect(["warmth", "both"]).toContain(W.answer);
    expect(Math.min(...["middle", "lid"].map((k) => W.run.bottles[k].warmAt ?? 99))).toBeLessThanOrEqual(first.h + 0.1);
  });

  it("gives a cause for every lost box, and says only what is so", () => {
    const why = (o: P) => M.PREDICT.compare.why(state({ setup: "compare", ...o })) as string, short = (id: number, o: P) => M.lossShort(M.LENT[id], state({ setup: "compare", ...o }).p) as string;
    expect(short(2, { road: "forest" })).toBe("its ice ran out"); expect(short(1, { road: "desert" })).toMatch(/seams/); expect(short(0, { road: "pass" })).toMatch(/froze hard/); expect(short(1, { road: "pass", pk2: "cool" })).toMatch(/leaked out/); expect(short(0, { pk2: "cool" })).toMatch(/water/);
    expect(why({ road: "forest", b1: "B", b2: "D" })).toMatch(/ran out too soon: walking/); expect(why({ road: "pass", pk2: "cool", b1: "A", b2: "B" })).toMatch(/kept warm/);
    const S = state({ setup: "redesign", rbox: "A", fix: "wall" }); expect(M.PREDICT.redesign.why(S)).not.toMatch(/now that the gaps are shut/);
    expect(M.rattleMin("blanket")).toBeGreaterThan(60); expect(M.packSays(state({ on: "blanket", rest: 60 }).p)).toBe("solid"); expect(M.packSays(state({ on: "blanket", rest: 75 }).p)).toBe("it rattles");
    const pl = (roads: P[]) => { const Q = state({ setup: "compare" }); (Q.log.roads as unknown[]).push(...roads); return M.PLAIN.compare(Q) as string; }; expect(pl([{ id: "A", road: "pass", pk: "ice", ok: false }, { id: "D", road: "pass", pk: "cool", ok: true }])).not.toMatch(/The same box with water/); expect(pl([{ id: "A", road: "pass", pk: "ice", ok: false }, { id: "A", road: "pass", pk: "cool", ok: true }])).toMatch(/The same box with water/);
  });

  it("says vaccine and never promises a cooker", () => {
    const all = lab.name + lab.lede + lab.notes + lab.walkthrough.map((w) => w.ask + w.reveal).join(" "); expect(all).toMatch(/vaccine/); expect(all).not.toMatch(/cooker|oven/i);
  });
});
