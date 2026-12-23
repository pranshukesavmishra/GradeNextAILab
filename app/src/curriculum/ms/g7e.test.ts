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

