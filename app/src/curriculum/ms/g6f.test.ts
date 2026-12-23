import { describe, expect, it } from "vitest";
import { engine } from "./engine";

type P = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...a: any[]) => any;

describe("6F-2 Reading the Climate Record — the models", () => {
  const M = engine.InsightLab.models["g6f-climate-record"] as unknown as Record<string, Fn>;
  const all = { w_air: true, w_ocean: true, w_sea: true, w_ice: true, w_glacier: true, w_blossom: true };

  it("reads the ice as published: about 190 ppm in the last ice age, 275–287 in the last warm period, never above 300", () => {
    expect(M.iceRead({ core: "domec", depth: 620, n: 12 }).true).toBeCloseTo(189, -1);
    const warm = M.iceRead({ core: "domec", depth: 1700, n: 12 });
    expect(warm.iceKa).toBeCloseTo(125, 0);
    expect(warm.iceKa - warm.ka).toBeGreaterThan(2);
    expect(warm.iceKa - warm.ka).toBeLessThan(3);
    expect(warm.true).toBeGreaterThan(272);
    for (let d = 100; d <= 3190; d += 10) expect(M.iceRead({ core: "domec", depth: d, n: 1 }).true).toBeLessThan(301);
    expect(M.iceRead({ core: "lawdome", depth: 200, n: 1 }).true).toBeCloseTo(278, -0.5);
  });

  it("finds Caillon's lag at Termination III: CO₂ 800 ± 200 years after Antarctica", () => {
    const lag = M.lagOf(228, 252).lag;
    expect(lag).toBeGreaterThan(600);
    expect(lag).toBeLessThan(1000);
  });

  it("gives the published trends: 0.20 °C a decade, −0.78 million km² of September ice, 2.4 ppm a year", () => {
    expect(M.chart({ series: "temp", a: 1975, b: 2024 }).dec).toBeCloseTo(0.2, 2);
    expect(M.chart({ series: "ice", a: 1979, b: 2024 }).dec).toBeCloseTo(-0.78, 2);
    expect(M.growth(2018)).toBeCloseTo(2.44, 1);
    expect(M.chart({ series: "temp", a: 1998, b: 2008 }).sure).toBe(false);
    expect(M.gtAt(2024)).toBe(1.28);
  });

  it("reproduces NOAA's tide gauges: San Francisco ≈ +2, Galveston ≈ +6.5, Juneau ≈ −13.3 mm a year", () => {
    expect(Math.abs(M.gaugeRun("sf", "year").f.b * 1000 - 2)).toBeLessThan(0.3);
    expect(Math.abs(M.gaugeRun("galveston", "year").f.b * 1000 - 6.5)).toBeLessThan(0.4);
    expect(Math.abs(M.gaugeRun("juneau", "year").f.b * 1000 + 13.3)).toBeLessThan(0.4);
    expect(M.gaugeRun("sf", "one").f.se).toBeGreaterThan(5 * M.gaugeRun("sf", "year").f.se);
  });

  it("melts floating ice without raising fresh water, and land ice by its own volume (Archimedes)", () => {
    const o = { mice: 1000, T0: 4, salt: 0 };
    expect(Math.abs(M.tankLevel(o, "sea", 0, 4) - M.tankLevel(o, "sea", 1, 4)) * 1000).toBeLessThan(0.02);
    expect((M.tankLevel(o, "land", 0, 4) - M.tankLevel(o, "land", 1, 4)) * 1000).toBeCloseTo(19.4, 0);
    expect(M.rhoW(15, 35)).toBeCloseTo(1026, -0.5);
  });

  it("keeps the tank real: even the strongest lamp leaves the water well below boiling, and melts all the ice", () => {
    const o = { mice: 1200, T0: 8, salt: 35, lamp: 250, dist: 0.08 }, K = M.tankStart(o);
    M.tankStep(K, o, 36000);
    expect(K.ice).toBe(0);
    expect(K.T).toBeLessThan(35);
  });

  it("has the right breath: about 6–7 ppm at Mauna Loa, 15–18 at Barrow, 1–2 at the South Pole", () => {
    expect(M.seasonSpan("maunaloa")).toBeGreaterThan(5.5);
    expect(M.seasonSpan("maunaloa")).toBeLessThan(7.2);
    expect(M.seasonSpan("barrow")).toBeGreaterThan(14.5);
    expect(M.seasonSpan("southpole")).toBeLessThan(2);
  });

  it("tells the Sun from greenhouse gases, and a spread network from a crowded one", () => {
    expect(M.verdict({ ghg: 1, ozone: 1, sun: 0, dust: 0 }).ok).toBe(10);
    expect(M.verdict({ ghg: 0, ozone: 0, sun: 0.4, dust: 0 }).ok).toBeLessThan(7);
    expect(M.rival("stamp").f.r).toBeGreaterThan(0.9);
    expect(Math.abs(M.rival("sun").f.r)).toBeLessThan(0.3);
    expect(M.network({ where: "even", n: 60 }).rms).toBeLessThan(0.05);
    expect(M.network({ where: "one", n: 60 }).rms).toBeGreaterThan(0.3);
  }, 30000);

  it("keeps the case when one instrument breaks, and judges the claims by number", () => {
    expect(M.agree({ a: 1980, len: 44, bad: "none", ...all }).luck).toBeCloseTo(1 / 64, 6);
    const b = M.agree({ a: 1980, len: 44, bad: "air", ...all });
    expect(b.warm).toBe(5);
    expect(["pause", "fair", "boil", "recover", "drown", "small"].map((k) => M.judge(k).kind)).toEqual(["contradicted", "supported", "overstated", "contradicted", "overstated", "understated"]);
  });
});

describe("6F-2 — every prediction answered from its settings, at both ends of the controls", () => {
  const D = engine.InsightLab.models["g6f-climate-record"] as unknown as Record<string, Fn> & { ASK: Record<string, { answer: unknown; o: unknown; q: unknown; why: unknown }> };
  const base: P = { core: "domec", archive: "tree", site: "cold", trees: 1, nst: 60, port: "sf", mice: 1000, T0: 8, salt: 35, claim: "pause", series: "temp", bad: "none", aa: 1980, len: 44, w_air: true, w_ocean: true, w_sea: true, w_ice: true, w_glacier: true, w_blossom: true };
  const val = (f: unknown, S: { p: P }) => (typeof f === "function" ? (f as Fn)(S) : f);
  const ans = (k: string, p: P = {}) => {
    const S = { p: { ...base, ...p } }, a = val(D.ASK[k].answer, S) as string, o = (val(D.ASK[k].o, S) as string[][]).map((x) => x[0]);
    expect(o).toContain(a);
    expect(String(val(D.ASK[k].q, S)) + String(val(D.ASK[k].why, S))).not.toMatch(/undefined|NaN|Infinity/);
    return a;
  };

  it("finds no old air above today's in either core, and a thin ring for 1816 only where trees feel the cold", () => {
    expect(ans("icecore")).toBe("less");
    expect(ans("icecore", { core: "lawdome", dl: 200 })).toBe("less");
    [1, 10, 30].forEach((trees) => expect(ans("rings", { trees })).toBe("thin"));
    expect(ans("rings", { trees: 30, site: "dry" })).toBe("same");
    expect(ans("rings", { archive: "coral" })).toBe("warm");
  });

  it("prefers spread-out stations once there are enough of them, and never throws at one or four hundred", () => {
    [20, 60, 200, 400].forEach((nst) => expect(ans("thermo", { nst })).toBe("even"));
    [1, 2, 5].forEach((nst) => ans("thermo", { nst }));
  }, 30000);

  it("reads each port's own sea against its own land", () => {
    expect(["sf", "galveston", "stockholm", "juneau"].map((port) => ans("sealevel", { port }))).toEqual(["up", "up", "down", "down"]);
  });

  it("raises the water only for ice on the rock, for the least and most ice, fresh or salty, cold or warm", () => {
    [200, 1200].forEach((mice) => [0, 40].forEach((salt) => [1, 25].forEach((T0) => expect(ans("melt", { mice, salt, T0 })).toBe("land"))));
  });

  it("never lets a brighter Sun cool the high air, and judges each claim against the long record", () => {
    expect(ans("cause")).toBe("warm");
    expect(["pause", "fair", "boil", "recover", "small", "drown"].map((claim) => ans("graphs", { claim }))).toEqual(["contradicted", "supported", "overstated", "contradicted", "understated", "overstated"]);
    expect(["temp", "co2", "ice", "sea"].map((series) => ans("graphs", { claim: "none", series }))).toEqual(["up", "up", "down", "up"]);
    expect(ans("agree")).toBe("64");
    ["air", "ocean", "sea", "ice", "glacier", "blossom"].forEach((bad) => expect(ans("agree", { bad })).toBe("stands"));
    expect(ans("agree", { bad: "air", aa: 1880, len: 20 })).toBe("falls");
    expect(ans("keeling")).toBe("plants");
  });

  it("draws the trend at its true slope and on the paper, for every record, window and stretch", () => {
    for (const [series, y0] of [["temp", 1880], ["co2", 1959], ["ice", 1979], ["sea", 1900]] as [string, number][]) for (const zoom of [1, 1.5, 2, 4, 8]) for (const [a, b] of [[y0, 2024], [1998, 2008], [1985, 2024], [2020, 2024]]) {
      const p = { series, zoom, a, b }, g = D.rulerSeg(p), c = D.chart(p);
      expect(g).not.toBeNull();
      expect((g.vb - g.va) / (g.b - g.a) / c.f.b).toBeCloseTo(1, 6);
      [g.va, g.vb].forEach((v: number) => { expect(v).toBeGreaterThanOrEqual(g.ax[0] - 1e-6); expect(v).toBeLessThanOrEqual(g.ax[1] + 1e-6); });
    }
  });

  it("keeps the melting tank inside nature at both ends of every slider: no lost ice, no boiling, no frozen sea", () => {
    for (const mice of [200, 1200]) for (const lamp of [0, 250]) for (const dist of [0.08, 0.24]) for (const T0 of [1, 25]) {
      const o = { mice, lamp, dist, T0, salt: 35 }, K = D.tankStart(o) as { ice: number; T: number; t: number };
      let last = K.ice;
      for (let i = 0; i < 120; i++) { D.tankStep(K, o, 300); expect(K.ice).toBeLessThanOrEqual(last + 1e-12); last = K.ice; expect(K.T).toBeGreaterThan(-0.5); expect(K.T).toBeLessThan(60); }
      expect(K.ice).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("6F-3 Living Systems Under Warming — the models", () => {
  const M = engine.InsightLab.models["g6f-living-systems"] as unknown as Record<string, Fn>;

  it("moves every belt of life up 154 m for each degree, and empties the lowest peak first", () => {
    expect(M.zOf(6.4, 1) - M.zOf(6.4, 0)).toBeCloseTo(153.8, 0);
    const R = M.mountain({ by: 2100, warm: 2, climb: 60 });
    expect(R[150].N[2]).toBe(0);
    expect(R[150].N[0]).toBeGreaterThan(20);
    const still = M.mountain({ by: 2100, warm: 0, climb: 60 });
    expect(still[150].N[0]).toBeCloseTo(still[0].N[0], 6);
  });

  it("loses 10–20 % of April snow per degree and brings the melt forward, with the same yearly water", () => {
    const o = { rainK: 1, shade: 0.2, take: 0.3 }, a = M.river({ ...o, w: 0 }), b = M.river({ ...o, w: 2 });
    const per = 1 - Math.sqrt(b.apr / a.apr);
    expect(per).toBeGreaterThan(0.1);
    expect(per).toBeLessThan(0.2);
    expect(a.half - b.half).toBeGreaterThan(7);
    expect(Math.abs(b.tot / a.tot - 1)).toBeLessThan(0.03);
    expect(b.aug).toBeLessThan(a.aug);
  });

  it("gives wheat −6 % per degree (Zhao 2017) and +13–18 % at 550 ppm (FACE); maize gains almost nothing", () => {
    const y = (T: number, co2: number, crop = "wheat") => M.grow({ crop, T, co2, water: 1 }).yield;
    expect(1 - y(20, 420) / y(19, 420)).toBeGreaterThan(0.04);
    expect(1 - y(20, 420) / y(19, 420)).toBeLessThan(0.075);
    expect(y(19, 550) / y(19, 390)).toBeGreaterThan(1.13);
    expect(y(19, 550) / y(19, 390)).toBeLessThan(1.18);
    expect(y(24, 700, "maize") / y(24, 420, "maize")).toBeLessThan(1.05);
  });

  it("opens buds several days sooner per degree while day-length birds stay put", () => {
    const a = M.spring({ w: 0, tcue: 0 }), b = M.spring({ w: 2, tcue: 0 });
    expect((a.bud - b.bud) / 2).toBeGreaterThan(4);
    expect((a.bud - b.bud) / 2).toBeLessThan(6.5);
    expect((a.cat - b.cat) / 2).toBeLessThan(6);
    expect(b.need).toBeCloseTo(a.need, 6);
    expect(a.chicks).toBeGreaterThan(8);
    expect(b.chicks).toBeLessThan(6);
    expect(a.gap - b.gap).toBeGreaterThanOrEqual(-12);
    expect(b.gap).toBeGreaterThanOrEqual(8);
    expect(M.spring({ w: 2, tcue: 0.8 }).chicks).toBeGreaterThan(8);
  });

  it("moves a climate 2.9 km a year at 0.2 °C a decade; a corridor saves the butterfly but not the oak", () => {
    const run = (who: string, link: string) => { const c = M.chase({ who, rate: 0.2, link, carry: false }); return c.rows[150].tot / c.rows[0].tot; };
    expect(M.chase({ who: "oak", rate: 0.2, link: "none", carry: false }).v).toBeCloseTo(2.9, 1);
    expect(run("butterfly", "none")).toBeLessThan(0.1);
    expect(run("butterfly", "stones")).toBeGreaterThan(0.6);
    expect(run("oak", "corridor")).toBeLessThan(0.3);
  });

  it("takes the lizard past Sinervo's 3.85 hours, and bleaches coral between 4 and 8 °C-weeks (NOAA)", () => {
    expect(M.lizardDay({ w: 0, shade: 0.3 }).lost).toBe(false);
    expect(M.lizardDay({ w: 4, shade: 0.3 }).lost).toBe(true);
    const base = { weeks: 8, kind: "staghorn", adapt: 0, w: 0 };
    expect(M.reef({ ...base, peak: 0 }).dmax).toBe(0);
    const hot = M.reef({ ...base, peak: 2 });
    expect(hot.dmax).toBeGreaterThan(8);
    expect(hot.live).toBeLessThan(0.6);
    expect(M.reef({ ...base, peak: 2, kind: "brain" }).live).toBeGreaterThan(hot.live);
  });
});

describe("6F-3 — the numbers on the page agree with each other", () => {
  const M = engine.InsightLab.models["g6f-living-systems"] as unknown as Record<string, Fn> & { ASK: Record<string, { why: Fn }> };
  const base = engine.__REG.find((d) => d.id === "g6f-living-systems")!.params;
  const why = (setup: string, p: P) => M.ASK[setup].why({ p: { ...base, setup, ...p } }) as string;

  it("counts the gap in the same whole days as the two dates: 3 June − 24 May = 10", () => {
    const Q = M.spring({ w: 2, tcue: 0 });
    expect([M.cal(Q.need), M.cal(Q.cat), Q.gap]).toEqual(["3 June", "24 May", 10]);
  });

  it("whitens staghorn from about 4 °C-weeks, not before, and boulder coral later", () => {
    const min = (o: P) => Math.min(...(M.reef(o).rows as { alg: number }[]).map((r) => r.alg));
    [1, 2, 4, 6, 10].forEach((weeks) => [0.6, 1.2, 1.5, 2.1, 3].forEach((peak) => ["staghorn", "brain"].forEach((kind) => {
      const o = { w: 0, peak, weeks, kind, adapt: 0 }, d = M.reef(o).dmax as number, at = kind === "brain" ? 7.5 : 4;
      if (d < at) expect(min(o)).toBeGreaterThan(0.35);
      if (d > at + 3.5) expect(min(o)).toBeLessThan(0.35);
    })));
  });

  it("lets white coral live below 8 °C-weeks, and gives both crops a best temperature", () => {
    for (const weeks of [1, 2, 3, 4]) { const R = M.reef({ w: 1, peak: 1, weeks, kind: "staghorn", adapt: 0 }); if (R.dmax < 8) expect(R.live).toBeGreaterThan(0.95); }
    const best = (crop: string) => [10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30].reduce((a, T) => (M.grow({ crop, T, co2: 420, water: 1 }).yield > M.grow({ crop, T: a, co2: 420, water: 1 }).yield ? T : a), 10);
    expect(best("wheat")).toBe(16);
    expect(best("maize")).toBe(22);
  });

  it("never makes faster warming safer: the hardest moment of the run is what counts", () => {
    const low = (who: string, link: string, rate: number) => { const R = M.chase({ who, rate, link, carry: false }).rows as { tot: number }[]; return Math.min(...R.slice(0, 101).map((r) => r.tot / R[0].tot)); };
    ["butterfly", "beetle", "oak", "tern"].forEach((who) => ["none", "stones", "corridor"].forEach((link) => [0.05, 0.2, 0.4, 0.6].reduce((a, b) => { expect(low(who, link, b)).toBeLessThan(low(who, link, a) + 0.03); return b; })));
    expect(why("ranges", { who: "tern", rrate: 0.6 })).toMatch(/only if there is a way/);
  }, 30000);

  it("blames the forest only when it climbed, and weighs no grain that never ripened", () => {
    expect(why("habitat", { rock: 3, climb: 0 })).not.toMatch(/forest/);
    expect(M.grow({ crop: "maize", T: 12, co2: 420, water: 1 }).yield).toBe(0);
  });

  it("names what limits the pikas: heat by default, the forest when boulders hold cold air", () => {
    const a = M.mountain({ warm: 2, by: 2100, climb: 60, rock: 0 }), b = M.mountain({ warm: 2, by: 2100, climb: 60, rock: 2 });
    a.forEach((r: { line: number; tree: number }) => expect(r.line).toBeGreaterThanOrEqual(r.tree));
    b.forEach((r: { line: number; tree: number }) => expect(r.tree).toBeGreaterThan(r.line));
    expect(why("habitat", {})).toMatch(/cool ground/);
    expect(why("habitat", { rock: 2 })).toMatch(/forest/);
  });

  it("explains what happened at the ends of the sliders, not the default story", () => {
    expect(why("growth", { crop: "maize", TA: 10, TB: 10 })).toMatch(/Neither.*too cold/);
    expect(why("growth", { TA: 40, TB: 40 })).toMatch(/Neither.*too hot/);
    expect(why("ranges", { rrate: 0.05 })).toMatch(/moves only/);
    expect(why("lizard", { lshade: 0 })).toMatch(/With no shade/);
    expect(why("timing", { tcue: 1 })).toMatch(/so do the eggs/);
    expect(why("coral", { cw: 0, peak: 0 })).toMatch(/never got/);
  });
});

describe("6F-1 Earth's Energy Balance — the models", () => {
  const M = engine.InsightLab.models["g6f-energy-balance"] as unknown as Record<string, Fn> & { EG0: () => number };
  const today: P = { S0: 1361, cloud: 0.67, ice: 0.06, land: "today", co2: 280, air: "today", wv: true, mix: 70 };

  it("reproduces CERES's planet: albedo 0.29, clear-sky 0.15, cloud effect −48 in sunlight and +28 in heat", () => {
    const f = M.fluxes(today, 287);
    expect(f.A.ap).toBeCloseTo(0.29, 2);
    expect(f.A.clr).toBeCloseTo(0.15, 2);
    expect(f.asr).toBeGreaterThan(239);
    expect(f.asr).toBeLessThan(244);
    expect(f.cloudSW).toBeGreaterThan(-50);
    expect(f.cloudSW).toBeLessThan(-45);
    expect(f.cloudLW).toBeGreaterThan(26);
    expect(f.cloudLW).toBeLessThan(30);
  });

  it("gives the textbook 255 K (−18 °C) for a planet with no infrared absorbers, and 33 K of greenhouse warming", () => {
    const Tn = M.budgetEq({ ...today, air: "none" });
    expect(Tn).toBeGreaterThan(254);
    expect(Tn).toBeLessThan(256.5);
    expect(M.budgetEq(today) - Tn).toBeGreaterThan(30);
    expect(M.budgetEq(today) - Tn).toBeLessThan(34);
  });

  it("warms 1.1–1.2 K for doubled CO₂ without feedbacks (3.71 ÷ 3.22) and within AR6's likely 2.5–4 K with them", () => {
    const base = { transport: true, ice: true, wv: true, clouds: true, sun: 100, co2: 280 };
    expect(M.ecsOf({ ...base, ice: false, wv: false, clouds: false })).toBeCloseTo(3.708 / 3.22, 2);
    const ecs = M.ecsOf(base);
    expect(ecs).toBeGreaterThan(2.5);
    expect(ecs).toBeLessThan(4);
    const b = M.ebmBase(true);
    expect(b.mean).toBeGreaterThan(13);
    expect(b.mean).toBeLessThan(15);
  });

  it("freezes into a snowball as the Sun dims and needs more sunlight to thaw (hysteresis)", () => {
    const H = M.hysteresis({ transport: true, ice: true, wv: true, clouds: true, sun: 100, co2: 280 });
    expect(H.snowAt).toBeLessThan(H.thawAt);
    expect(H.snowAt).toBeGreaterThan(80);
    expect(H.snowAt).toBeLessThan(100);
  });

  it("follows Tyndall (1861): nitrogen stops nothing, N₂O about twice CO₂ at an inch of mercury, glass blocks the heat", () => {
    const at = (gas: string, win = "salt") => M.tube({ gas, p: 1 / 29.92, len: 1.2, src: 100, win });
    expect(at("N2").frac).toBe(0);
    const r = at("N2O").frac / at("CO2").frac;
    expect(r).toBeGreaterThan(1.75);
    expect(r).toBeLessThan(2.05);
    expect(at("CO2", "glass").reach).toBeLessThan(0.005);
  });

  it("gives methane a GWP-100 of 27.0 from its forcing per ppb and its 11.8-year lifetime (AR6)", () => {
    expect(M.gwpOf("CH4", 100)).toBeCloseTo(27.0, 0);
  });

  it("shows the jar measures stopped convection: Wood's glass box ≈ 55 °C in sunlight, lid matters far more than CO₂", () => {
    const sun = { src: "sun" };
    const wood = M.jarRun(sun, { gas: "air", lid: true, wall: "glass" }, 1800).a - 273.15;
    expect(wood).toBeGreaterThan(52);
    expect(wood).toBeLessThan(58);
    const lamp = { src: "lamp", dist: 0.3, watts: 150 };
    const r = (gas: string, lid: boolean) => M.jarRun(lamp, { gas, lid, wall: "glass" }, 1800).a - 293.15;
    expect(r("air", true) - r("air", false)).toBeGreaterThan(3 * (r("co2", true) - r("air", true)));
  });

  it("runs 1750–2023 to the record: CO₂ ≈ 410 ppm in 2019, N₂O ≈ 332 ppb, human warming 2010–2019 = 1.07 °C (AR6)", () => {
    const o = { fossil: true, cement: true, farming: true, clearing: true, haze: true, other: true, sun: true, volcano: true, wobble: false, seed: 1, ecs: 3, gamma: 0.73, aer: 1.1 };
    const R = M.causesRun(o), r19 = R.rows.find((r: { y: number }) => r.y === 2019);
    expect(r19.C / 410).toBeGreaterThan(0.98);
    expect(r19.C / 410).toBeLessThan(1.03);
    expect(r19.N).toBeCloseTo(332, -1);
    expect(r19.M / 1866).toBeGreaterThan(0.97);
    const hum = ["co2Fossil", "co2Cement", "co2Land", "ch4", "n2o", "other", "aerosol", "albedo"].reduce((s, k) => s + M.meanYears(R.rows, R.per[k], 2010, 2019), 0);
    expect(hum).toBeCloseTo(1.07, 1);
    const nat = M.causesRun({ ...o, fossil: false, cement: false, farming: false, clearing: false, haze: false, other: false });
    expect(Math.abs(M.meanYears(nat.rows, nat.T, 2011, 2020))).toBeLessThan(0.15);
  });

  it("keeps about a fifth of a CO₂ pulse in the air after 1,000 years and peaks its warming about a decade after", () => {
    expect(M.irf(1000)).toBeGreaterThan(0.2);
    expect(M.irf(1000)).toBeLessThan(0.25);
    const R = M.kickRun({ kick: "pulse", gtc: 1000, ecs: 3 });
    expect(R.peakT).toBeGreaterThan(5);
    expect(R.peakT).toBeLessThan(20);
    const V = M.kickRun({ kick: "volcano", aod: 0.15, ecs: 3 });
    expect(V.peak).toBeLessThan(-0.2);
    expect(Math.abs(M.kickAt(V, 20)[1])).toBeLessThan(0.05);
  });
});
