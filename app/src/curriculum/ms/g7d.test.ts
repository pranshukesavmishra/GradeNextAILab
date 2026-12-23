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
    expect(M.lakeAnswer(p({}))).toBe("B"); // 30 sacks without phosphorus against 16 with it
    expect(M.lakeAnswer(p({ NA: 5 }))).toBe("B"); // the real sacks of 1973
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
    const big = tube(["large"], [2], { bacteria: 1 }, 40, 10);
    expect(M.parLast(big).kind[0].n / (a * 10)).toBeCloseTo(1.05, 1); // the same food keeps about as many alive in the tube
    expect(smp(big) / a).toBeCloseTo(0.52, 1); // so half a millilitre of twice the water holds half as many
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
    [2002, 2003].forEach((y) => expect(Math.abs(M.rainAt(y))).toBeLessThan(10)); // the lab calls these years usual
    expect(M.PREDICT.data.why({ p: p({ y0: 2002, y1: 2003 }) })).toMatch(/not the only reason/);
  });
  it("St Matthew Island (Klein 1968): 29, 1,350, 6,000 and 42", () => {
    expect(Math.abs(herd({ landed: 29 }, 1957) - 1350)).toBeLessThan(70);
    expect(Math.abs(herd({ landed: 29 }, 1963) - 6000)).toBeLessThan(300);
    expect(Math.abs(herd({ landed: 29 }, 1966) - 42)).toBeLessThan(5);
  });
  it("a low hunting rule keeps a herd for fifty years; a high one only delays the crash", () => {
    expect(M.scarAnswer(p({ from: 1944, rule: 300 }))).toBe("steady");
    expect(M.scarAnswer(p({ from: 1944, rule: 2000 }))).toBe("crash");
    expect(M.scarAnswer(p({ from: 1944, rule: 500 }))).toBe("run"); // a level herd that is eating next year's food
    expect(M.scarAnswer(p({ from: 1963, rule: 100 }))).toBe("cut"); // shot, not starved
    expect(M.PREDICT.scarcity.why({ p: p({ from: 1963, rule: 100 }) })).not.toMatch(/ate the lichen faster/);
    expect(M.scarAnswer(p({ from: 1963, rule: 600 }))).toBe("crash");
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
  it("the jar (Harvey 1950, as quoted: 4 g standing): 0.45 g a day gives 164 g in a year, 0.5 g a day empties it in three weeks", () => {
    const at = (take: number, t: number) => M.jarAt(p({ setup: "pyramid" }), take, t);
    expect(at(0.45, 365).got).toBeCloseTo(164.25, 1); expect(at(0.45, 365).left).toBeCloseTo(4, 6); expect(at(0.45, 365).bare).toBe(false);
    expect(at(0.5, 365).bare).toBe(true); expect(at(0.5, 365).bareDay).toBeGreaterThan(20); expect(at(0.5, 365).bareDay).toBeLessThan(23); expect(at(0.5, 365).got).toBeLessThan(12);
    expect(at(4, 365).got).toBeLessThan(5); expect(at(0.4, 365).got).toBeCloseTo(146, 0);
  });
  it("one chick for a day eats about 80, five for 16 days about 8,000, ten nests about 80,000 (Tallamy: 390 to 570 a day for a brood)", () => {
    const n = (o: Any) => M.PREDICT.ten.answer({ p: p({ setup: "ten", ...o }) });
    expect([n({ brood: "one", nestDays: 1 }), n({ nestDays: 2 }), n({}), n({ brood: "ten" })]).toEqual(["a", "b", "c", "d"]);
  });
  it("the right answer to 'about how much' is within an eighth of the true number at every setting", () => {
    const near = (o: Any, truth: number) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], hit = q.options(S).find((x: Any) => x.v === q.answer(S)); expect(Math.abs(Number(hit.label.replace(/[^\d.]/g, "")) / truth - 1)).toBeLessThan(0.125); };
    ["one", "five", "ten"].forEach((brood) => { for (let d = 1; d <= 16; d++) near({ setup: "ten", brood, nestDays: d }, M.nestNeed({ brood }, d)); });
    for (let d = 5; d <= 365; d += 5) { near({ setup: "pyramid", days: d }, 0.45 * d); near({ setup: "pyramid", place: "springs", days: d }, 5 * d); }
  });
  it("the chamber is marked by the number the student reads: 45 units of leaf leave 5 of 100", () => {
    const S = { p: p({ setup: "ten", view: "chamber", leaf: 45 }) }; expect(M.tenGrains({ animal: "caterpillar", leaf: 45 }).growth).toBe(5); expect(M.PREDICT.ten.answer(S)).toBe("seventeen");
  });
  it("each of the four answers about the two domes is right in one of the four settings of light and food", () => {
    const q = (light: number, food: boolean) => M.PREDICT.roles.answer({ p: p({ light, food }) });
    expect([q(1, true), q(1, false), q(0, true), q(0, false)]).toEqual(["both", "L", "R", "none"]);
  });

  it("every prediction has its answer among the options, at the ends of the controls", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
    const sets: Any[] = [{}, { pair: "dead" }, { pair: "dead", bl: false }, { left: "kelp", right: "urchin", light: 0, food: true }, { setup: "web" }, { setup: "web", stars: true, otters: true, years: 6 }, { setup: "web", urchins: false }, { setup: "levels" }, { setup: "levels", m_whale: 1, m_otter: 2 }, { setup: "levels", sun: false }, { setup: "levels", lv: "dinner", m_you: 0 }, { setup: "levels", lv: "dinner", m_you: 3 }, { setup: "ten", view: "chamber", leaf: 0 }, { setup: "ten", view: "chamber", leaf: 200 }, { setup: "ten", view: "chamber", animal: "chickadee" }, { setup: "ten" }, { setup: "ten", brood: "ten" }, { setup: "ten", brood: "one", nestDays: 1 }, { setup: "pyramid" }, { setup: "pyramid", days: 5 }, { setup: "pyramid", place: "springs" }, { setup: "pyramid", pv: "tower", days: 65 }, { setup: "pyramid", pv: "tower", place: "springs", show: "energy" }];
    sets.forEach((o) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], ids = val(q.options, S).map((x: Any) => x.v); expect(ids).toContain(q.answer(S)); expect(val(q.ask, S)).not.toMatch(/undefined|NaN|null/); expect(q.why(S)).not.toMatch(/undefined|NaN|null/); });
  });
});

describe("7D-3 Decomposers and Nutrient Cycles — the models", () => {
  const M = engine.InsightLab.models["g7d-cycles"] as Any;
  const p = (o: Any) => M.preset(o);

  it("a corked bottle weighs the same after ten years, to a hundredth of a gram, whatever grows inside", () => {
    [{ cork: true, living: true, light: 1, water: 300 }, { cork: true, living: false, light: 1, water: 300 }, { cork: true, living: true, light: 0, water: 500 }].forEach((q) => {
      const s = M.cycStep(M.cycNew(q), q, 10), b = M.cycBooks(s, q);
      expect(Math.abs(M.cycRead(s).change)).toBeLessThan(0.01);
      ["C", "O", "H", "N"].forEach((k) => expect(Math.abs(b[k])).toBeLessThan(1e-6));
      const a = M.cycRead(s).atoms;
      expect(a.air + a.plant + a.dead + a.compost).toBe(200);
    });
    expect(M.cycAfter({ cork: true, living: true, light: 1, water: 300 }, 10).plant).toBeGreaterThan(150);
    expect(M.cycAfter({ cork: true, living: false, light: 1, water: 300 }, 10).plant).toBeLessThan(10);
    expect(M.cycAnswer({ cork: false, living: true, light: 1, water: 300 }, 10)).toBe("less");
    /* two bottles in one window: each of the three answers is right for some choice of corks */
    const twin = (o: Any) => M.PREDICT.cycling.answer({ p: p(o) });
    expect([twin({}), twin({ corkL: false }), twin({ corkR: false }), twin({ livR: true }), twin({ corkL: false, corkR: false, livR: true })]).toEqual(["same", "R", "L", "same", "same"]);
  });
  it("leaves rot only where decomposers are; animals add about 27 % (Garcia-Palacios 2013); most goes to the air", () => {
    /* two bags, six months: every one of the four answers is right for something a student can do to the left bag */
    const twin = (o: Any) => M.PREDICT.decomposers.answer({ p: M.preset({ setup: "decomposers", ...o }) });
    expect([twin({}), twin({ bag: "fine" }), twin({ bag: "none" }), twin({ baked: true }), twin({ baked: true, bag: "none" }), twin({ warm: -5 }), twin({ damp: 0 }), twin({ warm: 22 })]).toEqual(["same", "less", "less", "same", "none", "none", "none", "more"]);
    const lost = (holes: string, o: Any = {}) => M.decLostAt({ holes, baked: false, damp: 0.7, warm: 10, ...o }, 12);
    expect(lost("none", { baked: true })).toBe(0);
    expect(lost("fine", { warm: -5 })).toBe(0);
    expect(lost("fine", { damp: 0 })).toBe(0);
    expect(lost("coarse") / lost("fine")).toBeCloseTo(1.27, 1);
    const q = { holes: "fine", baked: false, damp: 0.7, warm: 10 }, r = M.decRead(M.decStep(M.decNew(q), q, 12), q);
    expect(r.gas).toBeGreaterThan(2 * r.crumbs);
    expect(r.pieces.left + r.pieces.air + r.pieces.crumbs).toBe(100);
  });
  it("the Delta: Bacon Island's 7.2 and 2.9 cm a year (Deverel & Leighton 2010); tules build 4 cm a year (Miller 2008)", () => {
    const at = (y: number) => M.carChange({ water: -1, tules: false }, y);
    expect((100 * -at(32)) / 32).toBeCloseTo(7.2, 0);
    expect((100 * (at(32) - at(80))) / 48).toBeCloseTo(2.9, 0);
    expect(-at(100) / 0.3048).toBeGreaterThan(9); // islands lie 9 to 26 feet below sea level
    expect(-at(100) / 0.3048).toBeLessThan(26);
    expect(M.carAnswer({ water: 0.2, tules: false }, 100)).toBe("same");
  });
  it("spruce by a salmon stream: 24 % of its nitrogen from the sea; 86 years against 307 to 50 cm (Helfield & Naiman 2001)", () => {
    const with_ = { salmon: 1, bears: true, tree: "spruce", dist: 12.5 }, s = M.nitNew(with_), r = M.nitRead(s, with_);
    expect(r.atoms.sea).toBeGreaterThanOrEqual(22);
    expect(r.atoms.sea).toBeLessThanOrEqual(26);
    expect(Math.abs(r.yearsTo50cm - 86)).toBeLessThan(10);
    expect(M.nitAnswer({ ...with_, salmon: 0 }, 50)).toBe("slower");
    expect(M.nitAnswer({ ...with_, salmon: 0, tree: "alder" }, 50)).toBe("same");
    /* two twin trees, fish laid by hand: each answer is right for some choice, and an alder never needs the fish */
    const twin = (o: Any) => M.PREDICT.nitrogen.answer({ p: M.preset({ setup: "nitrogen", ...o }) });
    expect([twin({}), twin({ fl: 1 }), twin({ fl: 2 }), twin({ fl: 4 }), twin({ fr: 4 }), twin({ fl: 4, fr: 4 }), twin({ fl: 4, tree: "alder" }), twin({ bears: true }), twin({ bears: true, distL: 80 })]).toEqual(["same", "L", "L", "L", "R", "same", "same", "same", "R"]);
    expect(Math.abs(M.nitBooks(M.nitStep(s, { ...with_, salmon: 0.4 }, 60)))).toBeLessThan(1e-6);
  });
  it("Biosphere 2: 21 % to about 14 % oxygen in 16 months (Severinghaus 1994); too hot in 20 minutes without coolers", () => {
    const real = { compost: 1, plants: 1, cloud: 0, painted: false, cooling: true }, r = M.togAfter(real, 16);
    expect(r.oxygen).toBeGreaterThan(13.5);
    expect(r.oxygen).toBeLessThan(15);
    expect(M.togAnswer({ ...real, compost: 0 }, 16)).toBe("same");
    expect(M.togAnswer({ ...real, cooling: false }, 16)).toBe("heat");
    expect(Math.abs(M.togHotAfter({ cloud: 0 }) - 20)).toBeLessThan(8);
    const s = M.togStep(M.togNew(real), real, 12), b = M.togBooks(s);
    ["C", "O", "H"].forEach((k) => expect(Math.abs(b[k])).toBeLessThan(1e-5));
    expect(Math.abs(b.E) / s.light).toBeLessThan(1e-6);
  });
  it("every prediction has its answer among the options, at the ends of the controls", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
    const sets: Any[] = [{}, { corkL: false, water: 0 }, { livL: false, corkR: false, light: 0 }, { livR: true }, { setup: "decomposers" }, { setup: "decomposers", bag: "none", baked: true }, { setup: "decomposers", bag: "fine", warm: 30, damp: 0.7, months: 24 }, { setup: "decomposers", months: 1, warm: 1 }, { setup: "carbon" }, { setup: "carbon", wl: -0.05, years: 10 }, { setup: "carbon", wl: 0.3, tules: true, years: 150 }, { setup: "nitrogen" }, { setup: "nitrogen", fl: 4 }, { setup: "nitrogen", bears: true, distR: 100 }, { setup: "nitrogen", tree: "alder", nyears: 10, fr: 3 }, { setup: "together" }, { setup: "together", compost: 0, plants: 0, cloud: 0.8 }, { setup: "together", cooling: false, cloud: 0.8 }];
    sets.forEach((o) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], ids = val(q.options, S).map((x: Any) => x.v); expect(ids).toContain(q.answer(S)); expect(val(q.ask, S)).not.toMatch(/undefined|NaN|null/); expect(q.why(S)).not.toMatch(/undefined|NaN|null/); });
  });
});

describe("7D-4 Interactions Among Organisms — the models", () => {
  const M = engine.InsightLab.models["g7d-interactions"] as Any;
  const p = (o: Any) => M.preset(o);

  it("Connell 1961: a quarter of the little barnacles die alone, about four in five beside the big ones, and roofs let the big ones win higher up", () => {
    const alone = M.cmpAfter({ height: 0.8, scraped: true }), beside = M.cmpAfter({ height: 0.8 });
    expect(1 - alone.littleShare).toBeCloseTo(0.25, 1);
    expect(1 - beside.littleShare).toBeCloseTo(0.79, 1);
    expect(M.cmpAnswer({ height: 2.7 })).toBe("alive");
    expect(M.cmpAnswer({ height: 2.7, shade: true })).toBe("crowded");
    const d = beside.died;
    expect(beside.littles + d.over + d.lifted + d.crushed + d.other).toBe(40); // every one is accounted for
  });
  it("three guests on a pine: no change, a thief that needs a heavy load to show, and a partner", () => {
    expect(M.symAnswer({ guest: "lichen" })).toBe("same");
    expect(M.symAnswer({ guest: "mistletoe", load: 2 })).toBe("same");
    expect(M.symAnswer({ guest: "mistletoe", load: 6 })).toBe("bigger");
    expect(M.symAnswer({ guest: "fungus" })).toBe("smaller");
  });
  it("McKeon and Moore 2014: 8 of 45 corals with crabs attacked, 29 without; no enemy, no attack", () => {
    expect(M.patCount({ side: "coral", guards: 1, enemy: true }).hit).toBe(8);
    expect(M.patCount({ side: "coral", guards: 0, enemy: true }).hit).toBe(29);
    expect(M.patCount({ side: "tree", guards: 0, enemy: false }).hit).toBe(0);
    [0, 0.2, 0.4, 0.6, 0.8, 1].forEach((g) => { const r = M.patRead({ t: 1 }, { side: "coral", guards: g, enemy: true }); expect(r.hosts).toHaveLength(45); expect(r.hit).toBe(M.patCount({ side: "coral", guards: g, enemy: true }).hit); });
  });
  it("the saguaro needs shade while it is small and harms the tree when it is big", () => {
    const u = { where: "under", cut: "none", rain: "usual" };
    expect(M.shiAfter({ where: "open", cut: "none", rain: "usual" }, 1).cactusUp).toBe(false); // Turner 1966: none of 1,200 lived a year
    expect(M.shiAfter(u, 100).cactus).toBeCloseTo(9.4, 1);
    expect(M.shiAnswer(u)).toBe("worse");
    expect(M.shiAnswer({ where: "open", cut: "none", rain: "usual" })).toBe("same");
    expect(M.shiAfter({ where: "under", cut: "tree", cutYear: 5, rain: "usual" }, 100).cactusUp).toBe(false);
    expect(M.shiAfter({ where: "under", cut: "tree", cutYear: 60, rain: "usual" }, 100).cactusUp).toBe(true);
  });
  it("Kluane: the hares crash in every square, with or without fence and food", () => {
    [[false, false], [true, false], [false, true], [true, true]].forEach(([fence, food]) => expect(M.popAnswer({ fence, food })).toBe("crash"));
    expect(M.popCrash("none").times).toBeCloseTo(19, 0);
  });
  it("no answer is there only to be wrong: each option is right for something the student can set", () => {
    const all = (setup: string, sets: Any[]) => [...new Set(sets.map((o) => M.PREDICT[setup].answer({ p: p({ setup, ...o }) })))].sort();
    expect(all("compete", [{}, { snails: true }, { scraped: true }])).toEqual(["few", "most", "some"]);
    expect(all("pattern", [{ enemy: false }, {}, { guards: 0.6 }, { guards: 0 }])).toEqual(["eight", "none", "thirty", "twenty"]);
    expect(all("shift", [{ cut: "none" }, { cutYear: 60 }, { cut: "none", where: "open" }, {}])).toEqual(["both", "cactus", "none", "tree"]);
    expect(all("populations", [{}, { a1: "fence" }, { a1: "both" }])).toEqual(["few", "many", "some"]);
    /* the student's own net: whichever 20 corals it passes, the count is the measured one */
    const mask: Any = {}; for (let i = 0; i < 20; i++) mask[(i * 7) % 45] = 1;
    const r = M.patRead({ t: 1 }, { side: "coral", guards: 25 / 45, enemy: true, mask });
    expect(r.hosts.filter((h: Any) => !h.guard)).toHaveLength(20);
    expect(r.hit).toBe(M.patCount({ side: "coral", guards: 25 / 45, enemy: true }).hit);
  });
  it("every prediction has its answer among the options, at the ends of the controls", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f), sets: Any[] = [];
    [0, 1.5, 2.7, 3].forEach((height) => [true, false].forEach((scraped) => [true, false].forEach((shade) => [true, false].forEach((snails) => sets.push({ height, scraped, shade, snails })))));
    ["lichen", "mistletoe", "fungus"].forEach((guest) => [0, 3, 6].forEach((load) => sets.push({ setup: "symbiosis", guest, load })));
    ["tree", "coral"].forEach((side) => [0, 0.4, 1].forEach((guards) => [true, false].forEach((enemy) => sets.push({ setup: "pattern", side, guards, enemy }))));
    ["open", "under"].forEach((where) => ["none", "tree", "cactus"].forEach((cut) => [0, 60, 120].forEach((cutYear) => ["dry", "usual", "wet"].forEach((rainy) => sets.push({ setup: "shift", where, cut, cutYear, rainy })))));
    ["none", "fence", "food", "both"].forEach((a3) => [1993, 1996].forEach((yto) => sets.push({ setup: "populations", a3, mine: 3, yto })));
    sets.forEach((o) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], ids = val(q.options, S).map((x: Any) => x.v); expect(ids).toContain(q.answer(S)); expect(val(q.ask, S)).not.toMatch(/undefined|NaN|null/); expect(q.why(S)).not.toMatch(/undefined|NaN|null/); });
  });
});

describe("7D-5 Disruption and Succession — the models", () => {
  const M = engine.InsightLab.models["g7d-disruption"] as Any;
  const p = (o: Any) => M.preset(o);

  it("Stephenson 2024: a low fire is followed by about 153,000 seedlings a hectare, then 35,000; a fierce one kills giants and leaves few", () => {
    const low = { wood: 0.3, damp: 0.45, wind: 8, dir: 0, fire: true }, hot = { wood: 1, damp: 0.05, wind: 34, dir: 0, fire: true };
    expect(Math.abs(M.phyAfter(low, 1).seedlings - 153278)).toBeLessThan(500);
    expect(Math.abs(M.phyAfter(low, 2).seedlings - 34870)).toBeLessThan(500);
    expect(M.phyAfter(low, 1).giants).toBe(12);
    expect(M.phyAfter(hot, 1).giants).toBeLessThan(4);
    expect(M.phyAnswer(hot)).toBe("thousands");
    expect(M.phyAnswer({ ...low, damp: 1 })).toBe("none");
    expect(M.phyAnswer({ ...low, fire: false })).toBe("none");
  });
  it("Guam: eight kinds of forest bird are gone in the years they were last seen, and searching half the crates only delays the snake", () => {
    const g = M.bioAfter({ search: 0, act: null, tool: "none", season: "wet" }, 2020);
    expect(g.kinds).toBe(3);
    expect(M.bioAnswer({ search: 0, act: null, tool: "none", season: "wet" }, 2020)).toBe("forty");
    expect(M.bioAnswer({ search: 0, act: null, tool: "none", season: "dry" }, 2020)).toBe("twice");
    expect(M.bioAnswer({ search: 0.5, act: null, tool: "none", season: "wet" }, 2020)).toBe("forty");
    expect(M.bioAnswer({ search: 1, act: null, tool: "none", season: "wet" }, 2020)).toBe("same");
  });
  it("the foxes: the count alone proves nothing; five findings leave one claim, a different one on each island", () => {
    expect(M.argAnswer({ island: "cruz", found: ["count"] })).toBe("cannot");
    expect(M.argAnswer({ island: "cruz", found: M.ARG_IDS })).toBe("hunter");
    expect(M.argAnswer({ island: "catalina", found: M.ARG_IDS })).toBe("disease");
  });
  it("Surtsey: 74 kinds found and 64 alive in 2015; without birds nothing new after 1985", () => {
    const r = M.sucAfter({}, 2015);
    expect([r.found, r.alive]).toEqual([74, 64]);
    expect(M.sucAnswer({})).toBe("many");
    expect(M.sucAnswer({ birds: false })).toBe("none");
  });
  it("Elwha: hardly any insects in the mud years, as many as before by 2017, but not yet all the kinds", () => {
    expect(M.timAnswer({ steps: 10, year: 2012.6 })).toBe("five");
    expect(M.timAnswer({ steps: 10, year: 2017.6 })).toBe("before");
    expect(M.timAfter({ steps: 10, year: 2017.6 }).kinds).toBeLessThan(33);
  });
  it("no answer is there only to be wrong, and the two tests decide what the sources let them decide", () => {
    const all = (setup: string, sets: Any[]) => sets.map((o) => M.PREDICT[setup].answer({ p: p({ setup, ...o }) }));
    const wild = { wood: 1, damp: 0.05, wind: 34 };
    expect(all("physical", [{ fire: false }, { ...wild }, { ...wild, dir: 180 }, {}])).toEqual(["none", "thousands", "huge", "huge"]);
    expect(M.phyAfter({ ...wild, dir: 0, fire: true }, 1).giants).toBeLessThan(3);
    expect(M.phyAfter({ ...wild, dir: 180, fire: true }, 1).giants).toBe(12);
    expect(all("biological", [{ live: false, act: 1960 }, { tool: "none", season: "dry" }, { live: false, act: 1975 }, {}])).toEqual(["same", "twice", "ten", "forty"]);
    expect(all("succession", [{ sea: false, wind2: false, birds: false }, { birds: false }, {}])).toEqual(["none", "few", "many"]);
    /* "I cannot tell yet" is a thing one can sign: the rules must not trip over it */
    expect(M.argSign({ island: "cruz", found: ["count", "blood"], claim: "cannot" }).result).toBe("empty");
    const two = (island: string, e1: string, e2: string) => M.PREDICT.argue.answer({ p: p({ setup: "argue", island, e1, e2 }) });
    expect([two("cruz", "count", "newcomer"), two("cruz", "count", "blood"), two("cruz", "blood", "food"), two("cruz", "carcass", "blood")]).toEqual(["three", "three", "two", "one"]);
    expect([two("catalina", "count", "food"), two("catalina", "count", "newcomer"), two("catalina", "count", "blood"), two("catalina", "carcass", "food")]).toEqual(["three", "two", "one", "one"]);
  });
  it("every prediction has its answer among the options, at the ends of the controls", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f), sets: Any[] = [];
    [0, 0.6, 1].forEach((wood) => [0, 0.5, 1].forEach((damp) => [0, 20, 40].forEach((wind) => [0, 180].forEach((dir) => [true, false].forEach((fire) => sets.push({ wood, damp, wind, dir, fire }))))));
    [0, 0.5, 1].forEach((search) => ["none", "fence", "traps", "mice"].forEach((tool) => [1945, 1975, 2020].forEach((act) => ["wet", "dry"].forEach((season) => sets.push({ setup: "biological", search, tool, act, season })))));
    ["cruz", "catalina"].forEach((island) => sets.push({ setup: "argue", island }));
    [true, false].forEach((sea) => [true, false].forEach((wind2) => [true, false].forEach((birds) => sets.push({ setup: "succession", sea, wind2, birds }))));
    [1, 2, 3, 4, 5, 6, 7].forEach((look) => sets.push({ setup: "timescales", look }));
    sets.forEach((o) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], ids = val(q.options, S).map((x: Any) => x.v); expect(ids).toContain(q.answer(S)); expect(val(q.ask, S)).not.toMatch(/undefined|NaN|null/); expect(q.why(S)).not.toMatch(/undefined|NaN|null/); });
  }, 20000);
});

describe("7D-6 Biodiversity and Ecosystem Services — the models", () => {
  const M = engine.InsightLab.models["g7d-biodiversity"] as Any;
  const p = (o: Any) => M.preset(o);
  const none = { pens: null, eagles: null, pigs: null, bald: null, vaccine: null, land: null };

  it("almonds: without bees under half a crop; by hand it costs many times what the crop is worth", () => {
    expect(M.svcAnswer({ bees: false, owls: true, roots: true, workers: 0, days: 21 })).toBe("less");
    expect(M.svcAnswer({ bees: true, owls: true, roots: true, workers: 0, days: 21 })).toBe("same");
    const hand = M.svcAfter({ bees: false, owls: true, roots: true, workers: 200, days: 28 }, 6);
    expect(hand.total).toBeGreaterThan(20 * hand.crop);
  });
  it("Soulé 1988: one piece keeps more kinds than eight, strips close the gap, and nothing is lost on the first day", () => {
    expect(M.thrAnswer({ blocks: 8, strips: false, cats: false })).toBe("A");
    expect(M.thrAnswer({ blocks: 8, strips: true, cats: false })).toBe("same");
    expect(M.thrAfter({ blocks: 8, strips: false, cats: false }, 0).kinds).toBe(8);
    [0, 5, 20, 50].forEach((t) => expect(M.thrAfter({ blocks: 8, cats: false }, t).kinds).toBeLessThanOrEqual(M.thrAfter({ blocks: 1, cats: false }, t).kinds));
  });
  it("the foxes: release alone fails, pigs first is worse, and the real order brings back over a thousand", () => {
    expect(M.solAnswer({ ...none, pens: 2000 }, 2012)).toBe("none");
    expect(M.solAfter({ ...none, pigs: 2000 }, 2006).foxes).toBeLessThan(M.solAfter({ ...none }, 2006).foxes + 1);
    expect(M.solAnswer({ land: 2000, eagles: 2000, pens: 2002, bald: 2002, vaccine: 2004, pigs: 2005 }, 2012)).toBe("many");
  });
  it("Benson 2016: cut off, nearly every run ends without lions; one newcomer every two years saves nearly every run", () => {
    expect(M.evlMany({ choice: "none", every: 0, harm: "grows", seed: 25 }, 20).alive).toBeLessThan(5);
    expect(M.evlMany({ choice: "truck", every: 2, harm: "grows", seed: 25 }, 20).alive).toBeGreaterThan(15);
    expect(M.evlMany({ choice: "bridge", every: 0, harm: "grows", seed: 25 }, 20).alive).toBe(M.evlMany({ choice: "none", every: 0, harm: "grows", seed: 25 }, 20).alive);
  });
  it("rice: the same water brings sandpipers when it is spread thin, and none when it is deep; a late drain costs the planting", () => {
    expect(M.ricAnswer({ split: 8, deep: 40 })).toBe("shallow");
    expect(M.ricFill(4, 1)).toBe(400);
    expect(M.ricPlan({ fields: 8, depth: 5, start: 26, end: 40, water: null, money: null }).planting).toBe("too late");
    expect(M.ricPlan({ fields: 20, depth: 50, start: 20, end: 30, water: 200000, money: null }).fields).toBeLessThan(2);
  });
  it("no answer is there only to be wrong, and each plan wins on somebody's tests", () => {
    const all = (setup: string, sets: Any[]) => sets.map((o) => M.PREDICT[setup].answer({ p: M.preset({ setup, ...o }) }));
    expect(all("services", [{}, { workers: 100 }, { net: false }])).toEqual(["less", "fewer", "same"]);
    expect(all("threats", [{ blocks: 1 }, { blocks: 3 }, { blocks: 8 }, { blocks: 8, strips: true }, { blocks: 8, cats: true }])).toEqual(["seven", "seven", "five", "seven", "four"]);
    expect(all("evaluate", [{ choice: "none" }, { choice: "tunnel", every: 10 }, { choice: "bridge" }])).toEqual(["few", "half", "most"]);
    const best = (rank: string[]) => ["bridge", "tunnel", "truck"].map((choice) => [choice, M.evlScore({ choice, every: 2, harm: "grows", seed: 25 }, rank).total]).sort((a: Any, b: Any) => b[1] - a[1])[0][0];
    expect([best(["cost", "helps", "lasts", "soon"]), best(["helps", "lasts", "cost", "soon"]), best(["lasts", "cost", "helps", "soon"])]).toEqual(["truck", "bridge", "tunnel"]);
  });
  it("every prediction has its answer among the options, at the ends of the controls", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f), sets: Any[] = [];
    [true, false].forEach((bees) => [0, 5, 100, 200].forEach((workers) => [14, 28].forEach((bloomDays) => sets.push({ bees, workers, bloomDays }))));
    [1, 2, 5, 10].forEach((blocks) => [true, false].forEach((strips) => [true, false].forEach((cats) => sets.push({ setup: "threats", blocks, strips, cats }))));
    [1999, 2000, 2008].forEach((pens) => [1999, 2000, 2008].forEach((eagles) => [1999, 2000, 2008].forEach((pigs) => sets.push({ setup: "solutions", pens, eagles, pigs }))));
    ["none", "bridge", "truck"].forEach((choice) => [0, 5, 0.2].forEach((every) => sets.push({ setup: "evaluate", choice, every })));
    [0, 20].forEach((fields) => [0, 5, 50].forEach((depth) => [[0, 1], [20, 30], [42, 43]].forEach(([start, end]) => sets.push({ setup: "real", fields, depth, start, end }))));
    sets.forEach((o) => { const S = { p: p(o) }, q = M.PREDICT[S.p.setup], ids = val(q.options, S).map((x: Any) => x.v); expect(ids).toContain(q.answer(S)); expect(val(q.ask, S)).not.toMatch(/undefined|NaN|null/); expect(q.why(S)).not.toMatch(/undefined|NaN|null/); });
  }, 30000);
});
