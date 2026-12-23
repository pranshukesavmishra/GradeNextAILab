import { describe, expect, it } from "vitest";
import { engine } from "./engine";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

describe("7D-1 Populations and Limits — the models", () => {
  const M = engine.InsightLab.models["g7d-populations"] as Any;
  const p = (o: Any) => M.preset(o);
  const lake = (c: number, n: number, q: number) => { const J = M.lakeStart(); M.lakeTo(J, { c, n, p: q }, 140); return J; };
  const tube = (kinds: string[], starts: number[], food: Any, days = 16, vol = 5) => { const T = M.parStart(kinds, starts, { vol }); M.parTo(T, food, days); return T; };
  const smp = (T: Any, i = 0) => M.parLast(T).kind[i].sample as number;
  const herd = (o: Any, y: number) => M.reinAt(M.reinRun(o, 1994), y).herd as number;

  it("Lake 226 (Schindler 1974): only the half given phosphorus turns green", () => {
    expect(M.lakeTurnedGreen(lake(10, 5, 1))).toBe(true);
    expect(M.lakeTurnedGreen(lake(10, 5, 0))).toBe(false);
    expect(lake(0, 0, 0).A).toBeGreaterThan(1); // untouched lakes there hold 1–5 mg/m³
    expect(lake(0, 0, 0).A).toBeLessThan(5);
    expect(M.LAKE_REAL.sacksPerWeek.n).toBeCloseTo(5, 0);
    expect(M.LAKE_REAL.sacksPerWeek.p).toBeCloseTo(1, 0);
  });
  it("the scarcest thing rules: 20 sacks of nitrogen do nothing without phosphorus, and the books balance", () => {
    expect(lake(10, 20, 0).A / lake(0, 0, 0).A).toBeCloseTo(1, 2);
    expect(lake(0, 20, 2).A / lake(0, 20, 1).A).toBeGreaterThan(1.75);
    expect(M.lakeLook(lake(10, 20, 4)).limitWeek).toBe("light");
    const b = M.lakeBalance(lake(10, 20, 4));
    ["N", "P", "C"].forEach((k) => expect(Math.abs(b[k].err)).toBeLessThan(1e-6));
  });
  it("Gause 1934, counts in 0.5 mL: about 58 large, 246 small alone; the large kind is gone about day 16 together", () => {
    expect(smp(tube(["large"], [2], { bacteria: 1 }))).toBeGreaterThan(53);
    expect(smp(tube(["large"], [2], { bacteria: 1 }))).toBeLessThan(63);
    expect(Math.abs(smp(tube(["small"], [2], { bacteria: 1 })) - 246)).toBeLessThan(20);
    const lost = M.parLostDay(tube(["small", "large"], [2, 2], { bacteria: 1 }, 30), 1);
    expect(lost).toBeGreaterThanOrEqual(13);
    expect(lost).toBeLessThanOrEqual(17);
  });
  it("carrying capacity follows the food, not the start and not the room", () => {
    const a = smp(tube(["large"], [2], { bacteria: 1 })), b = smp(tube(["large"], [200], { bacteria: 1 }));
    expect(Math.abs(a - b) / a).toBeLessThan(0.03);
    expect(smp(tube(["large"], [2], { bacteria: 2 })) / a).toBeCloseTo(2, 1);
    expect(smp(tube(["large"], [2], { bacteria: 1 }, 40, 10)) / a).toBeCloseTo(1, 1); // the same number of animals in the tube
    const d = M.parLast(tube(["large"], [2], { bacteria: 1 }, 40)).kind[0];
    expect(d.births).toBeCloseTo(d.deaths + d.removed, 0);
  });
  it("two foods let two kinds stay; no food lets nobody stay", () => {
    expect(M.compAnswer(p({ partner: "bursaria", bact: 1, yeast: 1 }))).toBe("both");
    expect(M.compAnswer(p({ bact: 1, yeast: 0 }))).toBe("s");
    expect(M.compAnswer(p({ n1: 2, n2: 50 }))).toBe("s");
    expect(M.compAnswer(p({ n1: 40, n2: 40, bact: 0, yeast: 0 }))).toBe("none");
  });
  it("the Park Service's counts: 82 → 205, 540 → 286, none in 2010; dry years hurt only the large herd", () => {
    expect(M.elkChange(1987, 1992).change).toBe(123);
    expect(M.elkChange(2012, 2014).change).toBe(-254);
    expect(M.elkAt(2010)).toBeNull();
    const d = M.elkDryYears(250);
    expect(d.small.grew).toBe(6);
    expect(d.small.fell).toBe(0);
    expect(d.large.fell).toBe(9);
    expect(M.dataAnswer(p({ y0: 2012, y1: 2014 }))).toBe("half");
    expect(M.dataAnswer(p({ y0: 1987, y1: 1992 }))).toBe("up");
    expect(M.dataAnswer(p({ y0: 2009, y1: 2010 }))).toBe("none");
  });
  it("St Matthew Island (Klein 1968): 29, 1,350, 6,000 and 42", () => {
    expect(Math.abs(herd({ landed: 29 }, 1957) - 1350)).toBeLessThan(70);
    expect(Math.abs(herd({ landed: 29 }, 1963) - 6000)).toBeLessThan(300);
    expect(Math.abs(herd({ landed: 29 }, 1966) - 42)).toBeLessThan(5);
  });
  it("a low hunting rule keeps a herd for fifty years; a high one only delays the crash", () => {
    expect(M.scarAnswer(p({ from: 1944, rule: 300 }))).toBe("steady");
    expect(M.scarAnswer(p({ from: 1944, rule: 2000 }))).toBe("crash");
    expect(M.scarAnswer(p({ from: 1944, rule: 0, land: 5 }))).toBe("crash");
    expect(M.scarAnswer(p({ from: 1963, rule: 0, hard: true }))).toBe("few");
  });
  it("every prediction has its answer among the options, at the ends of the controls", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
    const sets: Any[] = [{}, { PA: 4, PB: 4, NA: 0, NB: 0 }, { PA: 1, NA: 20 }, { setup: "capacity" }, { setup: "capacity", foodA: 0, foodB: 0 }, { setup: "capacity", startA: 0, foodB: 3, vol: 10 }, { setup: "data", y0: 2009, y1: 2010 }, { setup: "data", y0: 1978, y1: 2023 }, { setup: "scarcity" }, { setup: "scarcity", from: 1944, land: 2, rule: 20 }, { setup: "scarcity", from: 1944, land: 200, rule: 3000, hard: false }, { setup: "competition", n1: 0, n2: 0 }, { setup: "competition", partner: "bursaria", bact: 2, yeast: 0 }];
    sets.forEach((o) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], ids = val(q.options, S).map((x: Any) => x.v); expect(ids).toContain(q.answer(S)); expect(val(q.ask, S)).not.toMatch(/undefined|NaN|null/); expect(q.why(S)).not.toMatch(/undefined|NaN|null/); });
  });
});

describe("7D-2 Food Webs and Energy Flow — the models", () => {
  const M = engine.InsightLab.models["g7d-food-webs"] as Any;
  const p = (o: Any) => M.preset(o);

  it("producers live on light, consumers must eat, decomposers clear up; the books balance", () => {
    const run = (o: Any) => M.rolesMassAt({ light: 1, food: false, bacteria: true, ...o }, 30);
    expect(run({ kind: "seaweed" })).toBeCloseTo(65, 0);
    expect(run({ kind: "seaweed", light: 0 })).toBeLessThan(50);
    expect(run({ kind: "anemone" })).toBeCloseTo(45, 0);
    expect(run({ kind: "anemone", food: true })).toBeGreaterThan(50);
    expect(run({ kind: "dead" })).toBeLessThan(10); // crumbs of kelp: half gone in 10 days (Stuart, Lucas & Newell 1981)
    expect(run({ kind: "dead", bacteria: false })).toBeGreaterThan(47);
    const q = { kind: "urchin", light: 0.5, food: true, bacteria: true }, s = M.rolesNew(q);
    for (let i = 0; i < 300; i++) M.rolesStep(s, q, 0.1);
    expect(Math.abs(M.rolesBooks(s))).toBeLessThan(1e-9);
  });
  it("the reef: over 90 % of the kelp is lost only when both urchin-eaters are gone (Rogers-Bennett & Catton 2019)", () => {
    const bay = (stars: boolean, otters: boolean, urchins = true) => M.webAfter({ stars, otters, urchins, kelp: true }, 3);
    const none = bay(false, false);
    expect(none.kelp / none.kelp0).toBeLessThan(0.1);
    expect(none.perM2).toBeGreaterThan(9.2);
    expect(none.perM2).toBeLessThan(24.1);
    expect(bay(false, true).kelp).toBeGreaterThan(15);
    expect(bay(true, false).kelp).toBeGreaterThan(40);
    expect(bay(true, true, false).kelp).toBeGreaterThan(bay(true, true).kelp);
    expect(M.webLinks({}).length).toBe(8);
  });
  it("levels: one more than the food's, whatever the size (Pauly 1998: whale 3.2, otter 3.4)", () => {
    expect(M.lvOf("whale", 0)).toBe(3);
    expect(M.lvOf("otter", 0)).toBe(3);
    expect(M.lvOf("salmon", 0)).toBe(4);
    expect(M.lvOf("you", 0)).toBe(2);
    expect(M.lvOf("you", 3)).toBe(5);
  });
  it("a caterpillar's 100 units: 50 + 33 + 17, and too little leaf makes it shrink; a brood eats 6,000 to 9,000", () => {
    const g = M.tenGrains({ animal: "caterpillar", leaf: 100 });
    expect([g.droppings, g.warmth, g.growth]).toEqual([50, 33, 17]);
    for (let l = 5; l <= 200; l += 5) { const q = M.tenGrains({ animal: "chickadee", leaf: l }); expect(q.droppings + q.warmth + q.growth).toBe(100); }
    expect(M.tenRates({ animal: "caterpillar", leaf: 20 }).growth).toBeLessThan(0);
    expect(M.nestEaten(16)).toBeGreaterThan(6000);
    expect(M.nestEaten(16)).toBeLessThan(9120);
  });
  it("Silver Springs (Odum 1957): 16, 11 and 5 in 100 pass on; the Channel's pile turns over after about two months", () => {
    const f = M.pyrPassedOn().map((x: number) => Math.round(x * 100));
    expect(f).toEqual([16, 11, 5]);
    expect(M.pyrCrossDay("channel")).toBeGreaterThan(55);
    expect(M.pyrCrossDay("channel")).toBeLessThan(80);
    expect(M.pyramidAnswer({ place: "channel", show: "grams", days: 10 })).toBe("animals");
    expect(M.pyramidAnswer({ place: "channel", show: "grams", days: 365 })).toBe("algae");
  });
  it("every prediction has its answer among the options, at the ends of the controls", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
    const sets: Any[] = [{}, { kind: "dead", bacteria: false }, { kind: "kelp", light: 0 }, { setup: "web" }, { setup: "web", stars: true, otters: true, years: 6 }, { setup: "web", urchins: false }, { setup: "levels" }, { setup: "levels", m_whale: 1, m_otter: 2 }, { setup: "ten", leaf: 0 }, { setup: "ten", leaf: 200 }, { setup: "ten", animal: "chickadee" }, { setup: "ten", view: "nest" }, { setup: "pyramid", days: 65 }, { setup: "pyramid", place: "springs", show: "energy" }];
    sets.forEach((o) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], ids = val(q.options, S).map((x: Any) => x.v); expect(ids).toContain(q.answer(S)); expect(val(q.ask, S)).not.toMatch(/undefined|NaN|null/); expect(q.why(S)).not.toMatch(/undefined|NaN|null/); });
  });
});
