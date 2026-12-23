import { describe, expect, it } from "vitest";
import { engine } from "./engine";

type P = Record<string, unknown>;

describe("7E-1 The Rock Cycle Machine — the models", () => {
  type Batch = { size: number; glass: boolean; set: boolean; setAt: number; X: number; T: number[]; mixed: boolean; big: number; fine: number };
  type Layer = { kind: string; thick: number; gaps: number; cement: number; g: number; glue: number; w: number; glueOwn: number; g0: number; stands: boolean; why: string };
  type Core = { layers: Layer[]; out: number };
  type Block = { T: number; grade: string; quality: string; order: number; short: number; long: number; grain: number; lie: number; melt: number };
  type World = { t: number; mean: number; meanWear: number; worn: number; onShelf: number; accreted: number; stuck: boolean; c: { x: number; y: number; below: number; mode: string }; passport: { t: number; home: string; paidBy: string | null }[]; h: number[] };
  const M = engine.InsightLab.models["g7e-rock-cycle"] as unknown as {
    ig: { start: (p: P) => Batch; step: (b: Batch, h: P, s: number) => Batch; run: (p: P) => Batch; clock: (t: number) => { t: number } };
    sed: { start: (c: string[]) => Core; step: (c: Core, h: P, t: number) => Core; run: (c: string[], h: P, t: number) => Core; target: (k: string, z: number) => number };
    met: { run: (p: P) => Block; split: (q: Block) => { kind: string; way: string | null; angle: number | null }; strike: (q: Block, tap: number) => { opens: boolean } };
    idn: { ROCKS: { name: string; made: string; density: number }[]; best: (c: string) => number; count: (t: P) => number };
    wld: { start: (p: P) => World; step: (w: World, k: P, t: number) => World; facts: { ratio: number } };
    bestPlan: (c: string) => P;
    igEnd: (p: P, k: string) => { size: number; glass: boolean; t: number; dry?: boolean };
    PREDICT: Record<string, { answer: (S: { p: P }) => string }>; BASE: P;
  };
  const YR = 3.156e7, home = (depth: number, medium = "air") => ({ depth, medium });
  const batch = (melt: string, thick: number, depth: number, medium = "air") => ({ melt, thick, depth, medium });
  const say = (setup: string, o: P) => M.PREDICT[setup].answer({ p: { ...M.BASE, setup, ...o } });

  it("sets one melt as glass in the open air and as coarse rock deep down, by the times rock really takes", () => {
    const A = M.ig.run(batch("pale", 5, 0)), B = M.ig.run(batch("pale", 1000, 6));
    expect(A.glass).toBe(true); expect(B.glass).toBe(false);
    expect(B.size).toBeGreaterThan(3); expect(B.size).toBeLessThan(10);                     // granite: 2 to 10 mm
    expect(A.setAt / 86400).toBeGreaterThan(10); expect(A.setAt / 86400).toBeLessThan(60);
    expect(B.setAt / YR).toBeGreaterThan(10000); expect(B.setAt / YR).toBeLessThan(25000);
    const lake = M.ig.run(batch("dark", 100, 0)).setAt / YR; expect(lake).toBeGreaterThan(25); expect(lake).toBeLessThan(80);   // Kilauea Iki, 115 m: about 35 years
  });

  it("makes size follow time, not depth: a small deep batch is finer than a large shallow one", () => {
    expect(M.ig.run(batch("dark", 1, 5)).size).toBeLessThan(M.ig.run(batch("dark", 100, 0)).size / 3);
    const s = [1, 10, 100, 1000].map((t) => M.ig.run(batch("dark", t, 6)).size); for (let i = 1; i < 4; i++) { expect(s[i] / s[i - 1]).toBeGreaterThan(2); expect(s[i] / s[i - 1]).toBeLessThan(4); }
    expect(M.ig.run(batch("dark", 0.05, 0, "water")).glass).toBe(true);
  });

  it("gives the same crystals however the clock is cut, and never warms a cooling batch above its melt", () => {
    for (const q of [batch("pale", 1000, 6), batch("dark", 100, 0)]) for (const dt of [0.0167, 0.1]) {
      const B = M.ig.start(q); for (let t = 0; t < 27 && !B.set; t += dt) { M.ig.step(B, home(q.depth, q.medium), M.ig.clock(t + dt).t - M.ig.clock(t).t); expect(Math.max(...B.T)).toBeLessThanOrEqual(q.melt === "pale" ? 850.5 : 1200.5); }
      expect(B.set).toBe(true); expect(Math.abs(B.size / M.ig.run(q).size - 1)).toBeLessThan(0.05);
    }
  });

  it("squeezes mud and sand by the well measurements of Sclater and Christie, and loses no grain or water", () => {
    expect(100 * M.sed.target("mud", 2)).toBeCloseTo(22.7, 0); expect(100 * M.sed.target("sand", 2)).toBeCloseTo(28.6, 0);
    for (const water of ["plain", "lime", "silica", "iron"]) for (const depth of [0, 2, 6]) {
      const C = M.sed.run(["gravel", "sand", "mud", "shells"], { depth, water }, 20); let thick = 0;
      C.layers.forEach((l) => { thick += l.thick; expect(l.g + l.glueOwn).toBeCloseTo(l.g0, 6); expect(l.w).toBeGreaterThanOrEqual(0); expect(l.gaps).toBeLessThan(64); });
      expect(C.layers.reduce((s, l) => s + l.w, 0) + C.out).toBeCloseTo(4 * 10 * 0 + C.layers.reduce((s, l) => s + (10 - l.g0), 0), 4);      // water left + water out = water poured in
      expect(thick).toBeLessThanOrEqual(40.0001);
    }
  });

  it("needs glue for sand and only squeezing for mud", () => {
    const st = (depth: number, water: string) => Object.fromEntries(M.sed.run(["sand", "mud"], { depth, water }, 10).layers.map((l) => [l.kind, l.stands]));
    expect(st(2, "plain")).toEqual({ sand: false, mud: true }); expect(st(2, "lime")).toEqual({ sand: true, mud: true }); expect(st(0, "plain")).toEqual({ sand: false, mud: false });
    expect(say("sedimentary", {})).toBe("mud"); expect(say("sedimentary", { water: "lime" })).toBe("all"); expect(say("sedimentary", { depth: 0 })).toBe("none");
  });

  it("turns mudstone to slate, schist and banded gneiss with heat, splits it across the push, and keeps its volume", () => {
    const q = (o: P) => M.met.run({ rock: "mudstone", depth: 12, extra: 0, squeeze: "strong", angle: 0, t: 10, ...o });
    expect([12, 18, 24].map((depth) => q({ depth }).grade)).toEqual(["slate", "schist", "gneiss"]);
    for (const angle of [0, 30, 60, 90]) { const Q = q({ angle }), s = M.met.split(Q); expect(Q.short * Q.long).toBeCloseTo(1, 3); const off = Math.abs((((s.angle as number) - angle - 90) % 180 + 270) % 180 - 90); expect(off).toBeLessThan(3); }
    expect(q({}).long / q({}).short).toBeCloseTo(4, 0);
    expect(q({ squeeze: "none", depth: 18 }).quality).toBe("lumps"); expect(q({ depth: 5 }).grade).toBe("unchanged"); expect(q({ depth: 30 }).grade).toBe("melting");
    expect(q({ rock: "limestone", depth: 18 }).grade).toBe("marble"); expect(q({ rock: "limestone", depth: 18 }).quality).toBe("lumps");
    expect(say("metamorphic", {})).toBe("across"); expect(say("metamorphic", { aim: 90 })).toBe("along"); expect(say("metamorphic", { squeeze: "none" })).toBe("lumps"); expect(say("metamorphic", { mdepth: 32 })).toBe("melt");
  });

  it("lets colour place three stones of nine, the window eight, two clues nine", () => {
    for (const [c, n] of [["colour", 3], ["weight", 5], ["window", 8], ["window+acid", 9], ["window+nail", 9]] as const) { expect(M.idn.best(c)).toBe(n); expect(M.idn.count(M.bestPlan(c))).toBeGreaterThanOrEqual(n); }
    M.idn.ROCKS.forEach((r) => { expect(r.density).toBeGreaterThan(2.3); expect(r.density).toBeLessThan(3.1); });
  });

  it("holds the land up with inside heat and wears it down with the Sun; every move of the crystal is joined to the last", () => {
    const run = (x: number, heat: number, sun: number, t = 200) => { const W = M.wld.start({ x, z: 0 }); let px = W.c.x, py = W.c.y, far = 0; for (let k = 0; k < t / 0.2; k++) { M.wld.step(W, { heat, sun }, 0.2); far = Math.max(far, Math.hypot(W.c.x - px, W.c.y - py)); px = W.c.x; py = W.c.y; } expect(far).toBeLessThan(45); return W; };
    expect(M.wld.facts.ratio).toBeCloseTo(3681, 0);
    const now = run(530, 100, 100), dead = run(100, 0, 100, 100), dark = run(100, 100, 0, 100);
    expect(now.mean).toBeGreaterThan(780); expect(now.mean).toBeLessThan(920); expect(now.meanWear).toBeCloseTo(0.06, 2);
    expect(dead.mean).toBeLessThan(0.55 * 861); expect(dark.mean).toBeGreaterThan(1.3 * 861); expect(dark.passport.map((q) => q.home)).toEqual(["peak"]);
    expect(now.passport.some((q) => q.home === "melted")).toBe(true);
    const near = run(430, 100, 100, 60); expect(near.passport.some((q) => q.home === "melted")).toBe(false); expect(near.passport.some((q) => q.home === "scraped on to land")).toBe(true);
    expect(say("energy", { cut: "heat" })).toBe("low"); expect(say("energy", { cut: "sun" })).toBe("up"); expect(say("energy", { cut: "none", px: 530 })).toBe("melts"); expect(say("energy", { cut: "none", px: 530, pz: 5 })).toBe("melts"); expect(say("energy", { cut: "none", px: 530, pz: 15 })).toBe("down");
  }, 30000);

  it("lets time decide crystal size for one melt in one kind of place, however thick; pale melt in the open dries out and stays fine; a batch that breaks out half set has two sizes", () => {
    for (const melt of ["pale", "dark"]) {
      for (const homes of melt === "pale" ? [[0], [4, 10]] : [[0, 4, 10]]) {
        const all = [1, 20, 1000].flatMap((th) => homes.map((d) => M.igEnd({ ...M.BASE, melt, dA: d, tA: th }, "A"))).sort((a, b) => a.t - b.t);
        const wrong = all.flatMap((a, i) => all.slice(i + 1).filter((b) => b.t > a.t * 1.05 && b.size < a.size * 0.97 - 0.03)); expect(wrong).toEqual([]);
      }
    }
    const open = M.igEnd({ ...M.BASE, melt: "pale", dA: 0, tA: 1000 }, "A"); expect(open.dry).toBe(true); expect(open.size).toBeLessThan(0.2);
    const fast = M.igEnd({ ...M.BASE, lift: 50 }, "B"), slow = M.igEnd(M.BASE, "B"); expect(fast.t).toBeLessThan(slow.t / 2);
  }, 30000);

  it("opens a block only when the chisel stands along its sheets", () => {
    for (const aim of [0, 30, 60, 90]) {
      const Q = M.met.run({ rock: "mudstone", depth: 12, extra: 0, squeeze: "strong", angle: aim, t: 10 }), lie = ((Q.lie % 180) + 180) % 180;
      expect(M.met.strike(Q, lie).opens).toBe(true); expect(M.met.strike(Q, lie + 45).opens).toBe(false); expect(M.met.strike(Q, lie + 90).opens).toBe(false);
    }
    expect(M.met.strike(M.met.run({ rock: "limestone", depth: 18, extra: 0, squeeze: "strong", angle: 0, t: 10 }), 90).opens).toBe(false);
  });

  it("lets two crystals 100 km apart live two stories, and credits the Sun with nothing once it is off", () => {
    const tale = (x: number, sun: number, t: number) => { const W = M.wld.start({ x, z: 0 }); for (let k = 0; k < t; k++) M.wld.step(W, { heat: 100, sun: k < 3 ? 100 : sun }, 1); return W.passport; };
    expect(tale(530, 100, 40).some((q) => q.home === "melted")).toBe(true); expect(tale(430, 100, 40).some((q) => q.home === "melted")).toBe(false);
    expect(say("energy", { cut: "none", pair: "two", px: 530, px2: 430 })).toBe("red");
    expect(tale(100, 0, 60).filter((q) => q.t > 3.05 && q.paidBy === "sun")).toEqual([]);
    const orders = new Map<string, number>(); for (let x = 100; x < 590; x += 25) { const k = tale(x, 100, 60).map((q) => q.home).join(">"); orders.set(k, (orders.get(k) || 0) + 1); }
    expect(Math.max(...orders.values())).toBeLessThanOrEqual(8); expect(orders.size).toBeGreaterThan(6);
  }, 30000);

  it("answers the first prediction from the state: larger, equal, or none", () => {
    expect(say("igneous", {})).toBe("B"); expect(say("igneous", { dA: 6, tA: 100, dB: 6, tB: 100 })).toBe("same"); expect(say("igneous", { tA: 5, tB: 5, dB: 0 })).toBe("none"); expect(say("igneous", { melt: "dark", dA: 5, tA: 1, dB: 0, tB: 100 })).toBe("B");
    const l = M.igEnd({ ...M.BASE, lift: 50 }, "B"); expect(l.glass).toBe(false);
  });
});

describe("7E-2 The Stream Table — the models", () => {
  type Crack = { opened: number; split: boolean; day: number | null; turns: number; pushes: number; mass: number; pieces: number[]; ice: number[]; T: number[] };
  type Hill = { room: number; spring: number; gone: number; carried: number; skin: number };
  type Table = { pots: { gravel: number; sand: number; mud: number; total: number }[]; z: number[]; t: number };
  type Strip = { mid: number; foot: number; trough: number; gap: number; made: number; lost: number; cells: { cm: number; dark: number; clay: number; broken: number }[] };
  const M = engine.InsightLab.models["g7e-stream-table"] as unknown as {
    phy: { run: (p: P, h: P, d?: number) => Crack; pushes: (f: number) => boolean };
    che: { run: (p: P, h: P, y?: number) => Hill };
    age: { startWater: (d: number) => number; startWind: (d: number) => number; movers: (s: number, h: P) => string[]; start: (p: P) => { lanes: Record<string, { x: number; arrived: number | null; how: string }[]> }; step: (a: unknown, h: P, dt: number) => unknown };
    dep: { run: (p: P, k: P, m: number) => Table; books: (d: Table) => Record<string, { fed: number; stored: number; out: number; moving: number }>; where: (d: Table) => { newLand: number; pond: number }; section: (d: Table, a: number, b: number, c: number, e: number, n: number) => { z0: number; z1: number; gravel: number; sand: number; mud: number }[][] };
    soi: { run: (p: P, k: P, y: number) => { wild: Strip; yours: Strip }; yearsToMake: (cm: number, under: number) => number; comeBack: (q: unknown, cm: number, cover: number) => number };
    LAYS: Record<string, number[][]>; cutsSay: (a: number[][]) => string; cutsOf: (p: P) => unknown[];
    PREDICT: Record<string, { answer: (S: { p: P }) => string }>; BASE: P;
  };
  const say = (setup: string, o: P) => M.PREDICT[setup].answer({ p: { ...M.BASE, setup, ...o } });
  const full = { rock: "granite", fill: 100, topup: true, agent: "water" }, mild = { day: 6, night: -4 }, bitter = { day: -5, night: -20 };

  it("splits the boulder that keeps crossing 0 °C, not the colder one, and loses no rock", () => {
    const A = M.phy.run(full, bitter), B = M.phy.run(full, mild);
    expect(A.split).toBe(false); expect(A.turns).toBe(0); expect(A.opened).toBeLessThan(0.1);
    expect(B.split).toBe(true); expect(B.day!).toBeLessThan(150); expect(B.pieces.reduce((s, v) => s + v, 0)).toBeCloseTo(B.mass, 6);
    expect(B.mass / 1000).toBeCloseTo(4.7, 1);                                             // 1.5 m of granite
    B.ice.forEach((v) => { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); });
  });

  it("pushes only when the crack is more than about 92 % full, and not when dry or never frozen", () => {
    expect(M.phy.pushes(91)).toBe(false); expect(M.phy.pushes(93)).toBe(true);
    for (const o of [{ fill: 80 }, { fill: 0 }]) expect(M.phy.run({ ...full, ...o }, mild).opened).toBeLessThan(0.02);
    expect(M.phy.run(full, { day: 10, night: 2 }).opened).toBeLessThan(0.02);
    expect(M.phy.run({ ...full, agent: "root" }, { day: 15, night: 5 }, 15 * 365).split).toBe(true); expect(M.phy.run({ ...full, agent: "root" }, { day: 15, night: 5 }, 5 * 365).split).toBe(false);
    const cold = M.phy.run(full, { day: 12, night: -18 }), just = M.phy.run(full, { day: 5, night: -3 }); expect(cold.turns).toBe(just.turns); expect(just.pushes).toBeGreaterThan(5 * cold.pushes); expect(just.opened).toBeGreaterThan(5 * cold.opened);
    expect(say("physical", {})).toBe("B"); expect(say("physical", { dayB: -5, nightB: -20 })).toBe("none"); expect(say("physical", { dayA: 6, nightA: -4 })).toBe("same"); expect(say("physical", { fillA: 0, fillB: 0 })).toBe("none");
  });

  it("grows a cave only in limestone, carries out exactly what the hill loses, and more under a forest", () => {
    const run = (o: P, rain = 1000) => M.che.run({ rock: "limestone", cover: "grass", cracks: M.cutsOf(M.BASE), ...o }, { rain }, 100000), g = run({}), b = run({ cover: "bare" }), f = run({ cover: "forest" });
    for (const h of [g, b, f, run({ rock: "granite" })]) expect(Math.abs(h.gone / h.carried - 1)).toBeLessThan(0.01);
    expect(g.room).toBeGreaterThan(3); expect(g.room).toBeLessThan(8); expect(f.room).toBeGreaterThan(g.room); expect(b.room).toBeLessThan(g.room);
    expect(g.spring).toBeGreaterThan(150); expect(g.spring).toBeLessThan(300);                 // limestone springs: 150 to 300 mg a litre
    expect(f.spring / b.spring).toBeGreaterThan(4); expect(run({ rock: "granite" }).room).toBeLessThan(0.001); expect(run({ rock: "granite" }).skin).toBeGreaterThan(1); expect(run({}, 0).gone).toBe(0);
    expect(say("chemical", {})).toBe("water"); expect(say("chemical", { hill: "granite" })).toBe("little"); expect(say("chemical", { rain: 0 })).toBe("empty");
  }, 30000);

  it("starts grains at the measured speeds, and lets only ice bring the big stone at the lab's settings", () => {
    expect(M.age.startWater(0.0003)).toBeGreaterThan(0.2); expect(M.age.startWater(0.0003)).toBeLessThan(0.4); expect(M.age.startWater(0.01)).toBeCloseTo(1.05, 1);   // Hjulström
    expect(M.age.startWater(2)).toBeCloseTo(0.18 * Math.pow(2000, 0.487), 1);                 // Costa 1983
    expect(M.age.startWater(1e-5)).toBeGreaterThan(M.age.startWater(0.0003));                 // settled mud clings
    expect(say("agents", {})).toBe("ice"); expect(say("agents", { ice: 0 })).toBe("none"); expect(say("agents", { river: 8 })).toBe("many");
    const A = M.age.start({ stone: 2 }); for (let k = 0; k < 125; k++) M.age.step(A, { river: 3, wind: 30, ice: 0.5 }, 86400); expect(A.lanes.ice[4].arrived! / 86400).toBeCloseTo(120, 0); expect(A.lanes.river[4].x).toBe(0);
  });

  it("builds a delta out of nothing but running water: every gram accounted for, gravel near, mud far", () => {
    const D = M.dep.run({ nx: 96, ny: 48, channel: [[0, 0.5], [0.55, 0.5]], tilt: 2, sea: 5, mix: { gravel: 1, sand: 1, mud: 1 } }, { flow: 1.5, feed: 60 }, 60), b = M.dep.books(D);
    Object.values(b).forEach((q) => expect(Math.abs(q.fed - q.stored - q.out - q.moving) / q.fed).toBeLessThan(0.002));
    const share = (k: number) => D.pots[k].mud / Math.max(1e-6, D.pots[k].total); expect(share(2)).toBeGreaterThan(share(0)); const grit = (k: number) => D.pots[k].gravel / Math.max(1e-6, D.pots[k].total); expect(grit(0)).toBeGreaterThan(grit(1)); expect(grit(0)).toBeGreaterThan(grit(2)); expect(M.dep.where(D).newLand).toBeGreaterThan(300);
    const dry = M.dep.run({ nx: 96, ny: 48, tilt: 1, sea: 5 }, { flow: 0, feed: 60 }, 20); expect(dry.pots.every((q) => q.total < 0.01)).toBe(true);
    M.dep.section(D, 0, 0.5, 1, 0.5, 40).forEach((c) => c.forEach((l) => { expect(l.z1).toBeGreaterThanOrEqual(l.z0); expect(l.gravel + l.sand + l.mud).toBeCloseTo(1, 6); }));
  }, 60000);

  it("makes soil from below at the measured speed, and keeps the books of both strips", () => {
    expect(M.soi.yearsToMake(2.5, 0)).toBeGreaterThan(140); expect(M.soi.yearsToMake(2.5, 0)).toBeLessThan(200); expect(M.soi.yearsToMake(2.5, 40)).toBeCloseTo(470, -1);   // Heimsath 1997
    for (const o of [{}, { slope: 25 }, { slope: 0 }, { rock: "basalt" }, { rain: 0 }]) for (const cover of [0, 95]) { const Q = M.soi.run({ slope: 8, rock: "granite", rain: 1000, soil: 40, cover, ...o }, {}, 300); [Q.wild, Q.yours].forEach((s) => { expect(Math.abs(s.gap)).toBeLessThan(1); s.cells.forEach((c) => { expect(c.cm).toBeGreaterThanOrEqual(0); expect(c.dark + c.clay + c.broken).toBeCloseTo(c.cm, 4); }); }); }
    const Q = M.soi.run({ slope: 8, rock: "granite", rain: 1000, soil: 40, cover: 0 }, {}, 300); expect(Q.wild.mid).toBeGreaterThan(38); expect(Q.yours.mid).toBeLessThan(10);
    const L = M.soi.run({ slope: 8, rock: "granite", rain: 1000, soil: 40, cover: 0 }, { cover: 0 }, 8), back = M.soi.comeBack(L, 2.5, 95); expect(back).toBeGreaterThan(500); expect(back).toBeLessThan(660);   // plants on: made again, less what still creeps away
    expect(say("soil", {})).toBe("cent"); expect(say("soil", { begin: "bare" })).toBe("below"); expect(say("soil", { begin: "bare", wet: 0 })).toBe("none");
  });
});

describe("7E-3 Fast and Slow Earth — the models", () => {
  type Hole = { crater: boolean; D: number; ratio: number; times: number; depth: number; burst: number; megatons: number };
  type Land = { summit: number; liftedTop: number; wornTop: number; summitShell: string; t: number };
  type Bed = { kind: string; thick: number; t0: number; t1: number };
  type Floor = { layers: Bed[]; t: number; thick: number };
  type Block = { hits: number; showing: number; large: number; stopped: number; buried: number };
  type Core = { ground: number; column: { key: string; from: number; to: number }[]; ledge: number | null };
  const M = engine.InsightLab.models["g7e-fast-slow"] as unknown as {
    fst: { run: (p: P) => Hole; at: (f: Hole, t: number) => { holeR: number; holeDepth: number } };
    slo: { run: (p: P, o: P, y: number) => Land; brush: (x: number, y: number, a: number, b: number, m?: Float64Array | null) => Float64Array };
    lay: { play: (m: unknown[]) => Floor; ribbon: (l: Floor) => { kind: string; share: number; years: number }[]; match: (l: Floor) => number };
    com: { run: (p: P, o: P, t?: number, dt?: number) => { moon: Block; earth: Block } };
    scl: { drill: (x: number, y: number, d?: number) => Core; dip: (x: number, y: number) => { deg: number; perKm: number }; FROM: Record<string, [number, number]>; score: (h: { x: number; y: number; z: number }[]) => number };
    PLAN: Record<string, [string, number][]>; PREDICT: Record<string, { answer: (S: { p: P }) => string }>; BASE: P;
  };
  const say = (setup: string, o: P) => M.PREDICT[setup].answer({ p: { ...M.BASE, setup, ...o } }), rock = (o: P) => M.fst.run({ angle: 45, size: 50, speed: 17, kind: "iron", air: true, ...o });

  it("digs Meteor Crater with a 50 m iron, round from every path but the lowest, and bursts small stones in the air", () => {
    const F = rock({}); expect(F.D / 1186).toBeCloseTo(1, 1); expect(F.depth).toBeGreaterThan(150); expect(F.depth).toBeLessThan(230); expect(F.times).toBeGreaterThan(20);
    for (let angle = 15; angle <= 90; angle += 5) expect(rock({ angle, size: 300 }).ratio).toBeLessThan(1.05); expect(rock({ angle: 8, size: 300 }).ratio).toBeGreaterThan(1.3);
    const S = rock({ kind: "stone", size: 20, speed: 19 }); expect(S.crater).toBe(false); expect(S.burst).toBeGreaterThan(15000);
    let was = 0; for (const size of [1, 3, 5, 10, 20, 30, 40, 50, 100, 300]) { const H = rock({ size }); expect(H.crater).toBe(true); expect(H.D).toBeGreaterThan(was); was = H.D; }      // iron always lands
    expect(say("fast", {})).toBe("round"); expect(say("fast", { angle: 8, size: 300 })).toBe("long"); expect(say("fast", { made: "stone", size: 20 })).toBe("none");
  });

  it("levels a range off while it still rises, wears it down once the lift stops, and puts shells on a summit only from the right depth", () => {
    expect(say("slow", {})).toBe("level"); expect(say("slow", { rate: 0 })).toBe("none"); expect(say("slow", { my: 20, stop: 10 })).toBe("down");
    const map = M.slo.brush(42, 14, 17, 11.9, M.slo.brush(32, 9, 17, 11.9, M.slo.brush(20, 11, 17, 11.9))), end = (shellDepth: number) => M.slo.run({ shellDepth }, { lift: map, rate: 1 }, 1e7);
    const Q = end(6.8); expect(Q.summitShell).toBe("showing"); expect(Q.summit).toBeGreaterThan(2500); expect(Q.liftedTop / 1000).toBeCloseTo(10, 1); expect(end(3).summitShell).toBe("worn away"); expect(end(9).summitShell).toBe("buried");
  }, 40000);

  it("lays a metre of sand in about a day and ten centimetres of mud in 2,000 years; a copy of the cliff fits it", () => {
    const L = M.lay.play([["slide", 1], ["mud", 10, 0.05]]), [a, b] = L.layers; expect((a.t1 - a.t0) * 365).toBeLessThan(2); expect(b.t1 - b.t0).toBeCloseTo(2000, -1); expect(M.lay.ribbon(L).reduce((s, r) => s + r.share, 0)).toBeCloseTo(1, 6);
    expect(say("layers", {})).toBe("mud"); expect(say("layers", { begin: "cliff" })).toBe("gap"); expect(M.lay.match(M.lay.play(M.PLAN.cliff.map((q) => (q[0] === "current" ? [q[0], q[1], 0.004] : q))))).toBeGreaterThan(90);
  });

  it("hits Moon and Earth alike and keeps the large holes only where nothing wears them; air has no say in it", () => {
    const run = (o: P) => M.com.run({ n: 48 }, { wear: 3, air: false, water: true, lift: true, ...o }, 4000, 8), now = run({}), still = run({ wear: 0, air: true });
    expect(now.moon.hits).toBe(now.earth.hits); expect(now.earth.stopped).toBe(0); expect(now.moon.showing).toBeGreaterThan(3000); expect(now.earth.large).toBeLessThan(0.05 * now.moon.large);
    expect(still.earth.showing).toBeLessThan(0.2 * still.moon.showing); expect(still.earth.large).toBeGreaterThan(0.8 * still.moon.large);      // air stops the small ones only
    expect(say("combine", {})).toBe("few"); expect(say("combine", { wl: 0, cover: "on" })).toBe("same");
  }, 60000);

  it("hides the Niagara ledge about 3 km under the middle of Michigan, from a tilt of half a degree at the cliff", () => {
    const C = M.scl.drill(0, 0, 5000), d = M.scl.dip(...M.scl.FROM["Door County, Wisconsin"]); expect(C.ledge as number).toBeGreaterThan(2500); expect(C.ledge as number).toBeLessThan(3500); expect(d.deg).toBeGreaterThan(0.3); expect(d.deg).toBeLessThan(0.7);
    C.column.forEach((c, i) => { if (i) expect(c.from).toBeCloseTo(C.column[i - 1].to, 6); }); expect(M.scl.drill(0, 0, 1000).ledge).toBeNull(); expect(say("scale", {})).toBe("deep");
  });
});

describe("7E-4 The Evidence for Moving Plates — the models", () => {
  type At = { lon: number; lat: number; twist: number };
  type Floor = { made: number; needle: number; done: boolean };
  const M = engine.InsightLab.models["g7e-evidence"] as unknown as {
    coasts: { gauge: (d: number, at: At) => { average: number | null; joined: boolean }; best: (d: number) => { at: At; average: number }; rocks: (at: At) => { carry: number; reach: number }; table: () => { depth: number; average: number }[] };
    floor: { run: (p: P) => Floor; stripes: (S: Floor) => { from: number; to: number }[]; drill: (S: Floor, x: number) => { old: boolean; age: number }; oldest: (S: Floor) => string; OCEANS: Record<string, { side: number; now: number }> };
    data: { station: (lon: number, lat: number) => object; speedOf: (s: object, a: string) => { mm: number; toward: number }; enough: (mm: number) => number };
    history: { atlantic: (s: number) => Record<string, string>; witnesses: (s: number) => { lit: number }; DATES: { opened: number }[]; jam: (s: number | Record<string, number>) => { gap: number; overlap: number; ok: boolean }; spans: (t: number, f: object) => { now: number; then: number }[] };
    PREDICT: Record<string, { answer: (S: { p: P }) => string }>; BASE: P;
  };
  const say = (setup: string, o: P) => M.PREDICT[setup].answer({ p: { ...M.BASE, setup, ...o } });

  it("fits the drowned edges better than the beaches, and carries the old rocks across", () => {
    const T = M.coasts.table(), at = (d: number) => T.find((q) => q.depth === d)!.average; expect(at(1000)).toBeLessThan(60); expect(at(0)).toBeGreaterThan(2 * at(1000)); expect(at(4000)).toBeGreaterThan(at(1000));   // Bullard 1965: best near 900 m
    const b = M.coasts.best(1000), G = M.coasts.gauge(1000, b.at); expect(G.joined).toBe(true); expect(G.average!).toBeLessThan(60); expect(M.coasts.rocks(b.at)).toMatchObject({ carry: 3, reach: 3 }); expect(say("coasts", {})).toBe("edge");
  });

  it("breaks each rival explanation: too weak, then too good", () => {
    expect(say("fossils", { sdays: 5 })).toBe("few"); expect(say("fossils", {})).toBe("many"); expect(say("fossils", { width: 0, sdays: 5 })).toBe("fits");
  }, 30000);

  it("records the pulling in mirror stripes, with the oldest floor farthest out", () => {
    const S = M.floor.run({ speed: 25, flips: true }); expect(S.made).toBeCloseTo(125, 6); expect(M.floor.stripes(S)[0].to).toBeCloseTo(25 * 0.773, 1); expect(M.floor.drill(S, 50).age).toBeCloseTo(2, 2); expect(M.floor.drill(S, -50).age).toBeCloseTo(2, 2); expect(M.floor.drill(S, 200).old).toBe(true); expect(M.floor.oldest(S)).toBe("edges");
    Object.values(M.floor.OCEANS).forEach((o) => expect(Math.abs(o.now - o.side) / o.side).toBeLessThan(0.15));   // stripes and satellites agree
  });

  it("needs a year or two of dots, and gives the Pacific its measured speed", () => {
    const v = M.data.speedOf(M.data.station(-119.5, 33.25), "North America"); expect(v.mm).toBeGreaterThan(46); expect(v.mm).toBeLessThan(52); expect(v.toward).toBeGreaterThan(310); expect(v.toward).toBeLessThan(330); const d = M.data.enough(v.mm); expect(d).toBeGreaterThan(250); expect(d).toBeLessThan(900);
    expect(say("data", {})).toBe("year"); expect(say("data", { place: 2 })).toBe("never");
  });

  it("opens the Atlantic like a zip, and lights four witnesses at 200 million years", () => {
    expect(M.history.atlantic(100)).toEqual({ south: "open", middle: "open", north: "shut" }); expect(M.history.atlantic(150)).toEqual({ south: "shut", middle: "open", north: "shut" }); expect(M.history.witnesses(0).lit).toBe(0); expect(M.history.witnesses(200).lit).toBe(4);
    expect(M.history.jam({ south: 130, middle: 0, north: 0, indian: 0 }).ok).toBe(false); expect(M.history.jam(150).ok).toBe(true); const s = M.history.spans(50, {}); expect(s[0].then).toBeGreaterThan(s[0].now); expect(s[2].then).toBeLessThan(s[2].now); expect(say("history", {})).toBe("part"); expect(say("history", { back: 200 })).toBe("shut");
  });
});

describe("7E-5 Plate Boundaries — the models", () => {
  type Slab = { valley: number; crust: number; e: number; melt: number; parted: boolean; tally: { made: number; lost: number } };
  type Meet = { under: string | null; byItself: boolean; trench: number; peak: number; root: number; crust: number; arcOn: boolean; lift: number };
  type Fault = { bend: number; creek: number; quakes: { slip: number; seconds: number }[] };
  type Cut = { n: number; shape: string; deepest: number; deepShare: number; overall: number | null; quakes: unknown[] };
  const M = engine.InsightLab.models["g7e-boundaries"] as unknown as {
    div: { run: (p: P) => Slab; meltsAt: (t: number) => number }; con: { run: (p: P) => Meet; RATIO: number; plate: (k: string, a?: number) => { excess: number; heavy: boolean } };
    tra: { run: (p: P) => Fault; post: (s: Fault, x: number) => number }; map: { stretches: (p: P) => { kind: string; across: number; along: number }[]; REAL: { name: string; kind: string; mm: number }[] };
    haz: { CUTS: Record<string, P>; slice: (h: unknown, c: P) => Cut }; PREDICT: Record<string, { answer: (S: { p: P }) => string }>; BASE: P;
  };
  const say = (setup: string, o: P) => M.PREDICT[setup].answer({ p: { ...M.BASE, setup, ...o } });

  it("sinks a continent as it is pulled thin, melts deep rock only when the load is off, and parts it", () => {
    const a = M.div.run({ pull: 60, speed: 20 }), b = M.div.run({ pull: 500, speed: 20 }); expect(a.valley).toBeGreaterThan(0.6); expect(a.valley).toBeLessThan(1.3); expect(a.crust).toBeCloseTo(23.3, 1); expect(a.melt).toBeLessThan(0.05);   // McKenzie 1978
    expect(b.parted).toBe(true); expect(b.tally.made).toBeCloseTo(140, 0); expect(b.e).toBeLessThan(-2); expect(M.div.meltsAt(1350)).toBeGreaterThan(65); expect(M.div.meltsAt(1350)).toBeLessThan(90);                                     // Katz 2003
    expect(say("divergent", {})).toBe("down"); expect(say("divergent", { pull: 0 })).toBe("down");   // nothing pulled yet: the question is about the first 60 km
    expect(say("divergent", { pull: 500 })).toBe("sea");
  }, 30000);

  it("sends down the plate that is heavier for its size, and roots a mountain range six times deeper than it stands", () => {
    expect(M.con.plate("land").heavy).toBe(false); expect(M.con.plate("ocean", 100).heavy).toBe(true); expect(M.con.plate("ocean", 5).heavy).toBe(false);
    const s = M.con.run({ left: "ocean", right: "land", age: 100, push: 800, speed: 50 }), dry = M.con.run({ left: "ocean", right: "land", age: 100, push: 800, speed: 50, water: false }), m = M.con.run({ left: "land", right: "land", push: 900, speed: 50 });
    expect(s.under).toBe("left"); expect(s.trench).toBeGreaterThan(7); expect(s.trench).toBeLessThan(11); expect(s.arcOn).toBe(true); expect(dry.arcOn).toBe(false); expect(m.under).toBeNull(); expect(m.crust).toBeCloseTo(70, 0); expect(m.root / m.lift).toBeCloseTo(6, 0);
    expect(say("convergent", {})).toBe("left"); expect(say("convergent", { left: "land" })).toBe("neither"); expect(say("convergent", { left: "land", right: "ocean" })).toBe("right"); expect(say("convergent", { right: "ocean", age: 20, age2: 120 })).toBe("right");
  });

  it("bends the land across a stuck fault and unbends it in the quake", () => {
    const Q = M.tra.run({ years: 150, speed: 35, grip: 6, lock: 15, seed: 1 }); expect(Q.bend).toBeCloseTo(5.25, 6); expect(M.tra.post(Q, 1)).toBeCloseTo(0.11, 2); expect(M.tra.post(Q, 20)).toBeCloseTo(1.55, 2); expect(M.tra.post(Q, 100)).toBeCloseTo(2.38, 2);   // Savage & Burford 1973
    const R = M.tra.run({ years: 400, speed: 35, grip: 6, lock: 15, seed: 1 }); expect(R.quakes.length).toBeGreaterThan(0); expect(R.creek + R.bend).toBeCloseTo(14, 6);
    expect(say("transform", {})).toBe("bent"); expect(say("transform", { grip: 0 })).toBe("cut"); expect(say("transform", { rate: 0 })).toBe("straight"); expect(say("transform", { wind: 300 })).toBe("both");
  });

  it("gives one stiff plate three kinds of edge from one push, and slides California past", () => {
    const k = new Set(M.map.stretches({ dir: 315, speed: 50 }).map((q) => q.kind)); expect(k.size).toBe(3); M.map.stretches({ dir: 315, speed: 50 }).forEach((q) => expect(Math.hypot(q.across, q.along)).toBeCloseTo(50, 6));
    const at = (n: string) => M.map.REAL.find((r) => r.name === n)!; expect(at("central California").kind).toBe("past"); expect(at("Gulf of California").kind).toBe("apart"); expect(at("eastern Aleutians").kind).toBe("together"); expect(at("central California").mm).toBeGreaterThan(44); expect(at("central California").mm).toBeLessThan(54);
    expect(say("map", {})).toBe("three"); expect(say("map", { mspeed: 0 })).toBe("none"); expect(say("map", { where: "real" })).toBe("past");
  });

  it("knows the shape of every ready cut before the list of quakes has been fetched", () => {
    expect(say("hazards", {})).toBe("sheet"); expect(say("hazards", { cutat: "atlantic" })).toBe("thin"); expect(say("hazards", { cutat: "middle" })).toBe("none"); expect(say("hazards", { cutat: "along" })).toBe("all");
  });
});

describe("7E-6 Where Resources Are — the models", () => {
  type Ore = { where: string; rich: number; peak: { z: number; heat: number } | null; dropFrom: number; dropTo: number; taken: number; left: number; lost: number };
  type Oil = { where: string; oil: number; gas: number; tar: number; at: number | null; heat: number };
  type Town = { first: string | null; empty: Record<string, number | null> };
  type Land = { holes: number; right: number; open: boolean };
  const M = engine.InsightLab.models["g7e-resources"] as unknown as {
    min: { run: (p: P, y: number) => Ore; PRESET: number[][][] }; oil: { run: (p: P, t: number) => Oil; drill: (s: Oil, p: P, x: number, m: number) => { cup: { oil: number; gas: number; water: number; rock: number } }; kitchen: (g: number) => number[] };
    gnd: { well: (l: number, m: number, y: number) => number }; use: { run: (p: P, y: number) => Town; lasts: (s: number, a: number, b?: number, c?: number) => number };
    land: { start: (i: number) => Land; hammer: (g: Land, x: number) => { sign: string }; thump: (g: Land, a: number, b: number, s?: number, h?: number) => { traces: { x: number; echoes: { t: number }[] }[]; deepest: number }; drill: (g: Land, x: number, m?: number) => { hit: string[] } | null; flag: (g: Land, k: string, x: number) => Land; open: (g: Land) => Land; depthOf: (s: number, v: number) => number };
    PREDICT: Record<string, { answer: (S: { p: P; [k: string]: unknown }) => string }>; BASE: P;
  };
  const say = (setup: string, o: P) => M.PREDICT[setup].answer({ p: { ...M.BASE, setup, ...o } , min: { t: 0 }, oil: { t: 0 }, gnd: { t: 0 }, use: { t: 0 }, ta: 0 });

  it("gathers copper part of the way up, only where hot salty water has a crack to climb", () => {
    const p = { cracks: M.min.PRESET, heat: 800, water: "much", salt: "salty", wear: 0 }, a = M.min.run(p, 120000), none = M.min.run({ ...p, cracks: [] }, 120000), fresh = M.min.run({ ...p, salt: "fresh" }, 120000);
    expect(a.where).toBe("between"); expect(a.rich).toBeGreaterThan(3000); expect(a.dropFrom).toBeLessThan(430); expect(a.dropTo).toBeGreaterThan(310); expect(a.left + a.lost).toBeCloseTo(a.taken, 0);   // Landtwing 2005: about 425 to 320 C
    expect(none.where).toBe("same"); expect(none.rich).toBeLessThan(60); expect(fresh.rich).toBeLessThan(1000);
    expect(say("minerals", {})).toBe("between"); expect(say("minerals", { net: "none" })).toBe("same"); expect(say("minerals", { water: "none" })).toBe("same");
  }, 60000);

  it("hangs oil under the arch only when it is cooked, can climb, and is stopped", () => {
    const p = { bend: [-0.5, 0.7, -0.6], kind: "bend", mud: 3, grad: 30, seal: "whole", plants: "sea" }, a = M.oil.run(p, 20), c = M.oil.drill(a, p, 10, 20).cup;
    expect(a.where).toBe("trap"); expect(a.at).toBeCloseTo(10, 0); expect(c.oil).toBeCloseTo(30, 0); expect(c.rock).toBeCloseTo(160, 0); expect(M.oil.drill(a, p, 15, 20).cup.oil).toBe(0); expect(M.oil.kitchen(30)).toEqual([1.5, 3.5]);
    expect(say("energy", {})).toBe("high"); expect(say("energy", { seal: "none" })).toBe("out"); expect(say("energy", { plants: "swamp" })).toBe("stay"); const deep = M.oil.run({ ...p, mud: 5.5 }, 20); expect(deep.gas).toBeGreaterThan(100 * deep.oil);
  }, 60000);

  it("gives the water back after thirty years of rest, but not the ground above soft clay", () => {
    expect(say("groundwater", {})).toBe("lower"); expect(say("groundwater", { clay: 0 })).toBe("still"); expect(say("groundwater", { d1: 80, d2: 80, rain: 0 })).toBe("none");
    [[50, 5.5], [200, 3.3], [500, 1.8], [1000, 0.9]].forEach(([m, d]) => expect(M.gnd.well(50, m, 1)).toBeCloseTo(d, 0));   // Theis 1935
  }, 60000);

  it("empties a forest cut too fast before the copper, and keeps one that is cut slowly", () => {
    expect(say("renewable", {})).toBe("wood"); expect(say("renewable", { tw: 1 })).toBe("copper"); expect(say("renewable", { tw: 1, tc: 0.2 })).toBe("none"); expect(M.use.lasts(100, 1, 0.75, 0)).toBe(400); expect(M.use.lasts(6000, 100, 0, 40)).toBe(100);
  });

  it("lets a student who reads the clues win every land in five holes, and tells nothing before the knife", () => {
    for (let i = 0; i < 4; i++) {
      const g = M.land.start(i), seen: Record<string, number> = {}; for (let x = 2; x <= 398; x += 4) { const s = M.land.hammer(g, x).sign; if (s === "green stains") seen.copper = x; if (s === "salty spring" && seen.salt == null) seen.salt = x + 8; if (s === "round pebbles") seen.water = seen.water ?? x + 6; }
      Object.entries(seen).forEach(([k, x]) => M.land.flag(g, k, x)); expect(g.right ?? 0).toBe(0); M.land.open(g); expect(g.right).toBe(3); expect(say("explain", { land: String(i) })).toBe(["plain", "stump", "plain", "plain"][i]);
    }
    expect(M.land.depthOf(2, 2500)).toBe(2500);
  });
});
