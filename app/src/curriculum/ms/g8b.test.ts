import { describe, expect, it } from "vitest";
import { engine } from "./engine";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...a: any[]) => any;
type Row = Record<string, number>;

describe("8B-1 The Energy Launcher — the models", () => {
  const M = engine.InsightLab.models["g8b-launcher"] as unknown as Record<string, Fn> & {
    WORLD: Record<string, { g: number }>;
  };
  const near = (a: number, b: number, share: number) => expect(Math.abs(a / b - 1)).toBeLessThan(share);

  it("digs in step with mass, and with speed squared ('s Gravesande 1722), at 1 J for every 2 cm", () => {
    [0.02, 0.04, 0.06, 0.08].forEach((m, i) => near(M.clayShot({ m, v: 10 }).depth, 0.02 * (i + 1), 1e-6));
    [5, 10, 15, 20].forEach((v, i) => near(M.clayShot({ m: 0.04, v }).depth, 0.01 * (i + 1) ** 2, 1e-6));
    const out = M.clayShot({ m: 0.04, v: 25 });
    expect(out.through).toBe(true);
    near(out.KEexit, 12.5 - 50 * 0.2, 0.01);
    expect(M.launcher(25, 0.08).ok).toBe(true);
  });

  it("repeats 's Gravesande's own result: equal-sized balls dropped from heights in inverse ratio to their masses dig equally deep", () => {
    // 's Gravesande's clay experiments, 1722: 1, 2 and 3 parts of mass from 6, 3 and 2 parts of height leave the same hole
    const deep = [[1, 6], [2, 3], [3, 2]].map(([m, h]) => M.clayShot({ m: 0.01 * m, v: Math.sqrt(2 * 9.81 * h) }).depth);
    near(deep[1], deep[0], 1e-9);
    near(deep[2], deep[0], 1e-9);
  });

  it("stops the cart that is twice as fast in twice the time and four times the distance", () => {
    const r = M.brakePair({ v1: 2, v2: 4, F: 4 });
    near(r.one.tStop, 0.5, 1e-9); near(r.two.tStop, 1, 1e-9); near(r.one.d, 0.5, 1e-9); near(r.two.d, 2, 1e-9);
    near(r.vOther, 2, 1e-9);
  });

  it("matches the Highway Code's thinking distances at 0.67 s and stays within 15 % of its braking distances", () => {
    [[30, 9, 14], [50, 15, 38], [70, 21, 75]].forEach(([mph, think, brake]) => {
      const c = M.carStop({ mph, react: 0.67 });
      near(c.dReact, think, 0.04); near(c.dBrake, brake, 0.15);
    });
    const hit = M.carStop({ mph: 35, react: 1, road: "dry", gap: 26 });
    expect(M.carStop({ mph: 30, react: 1, road: "dry", gap: 26 }).stops).toBe(true);
    expect(hit.mphHit).toBeGreaterThan(20); expect(hit.mphHit).toBeLessThan(23);
  });

  it("uses NASA's surface gravities, and half the weight from twice the height is a draw", () => {
    expect(M.WORLD.moon.g).toBeCloseTo(1.62, 2); expect(M.WORLD.mars.g).toBeCloseTo(3.73, 2);
    const a = M.probeDrop({ m: 40, h: 1, world: "earth" }), b = M.probeDrop({ m: 20, h: 2, world: "earth" }), c = M.probeDrop({ m: 20, h: 12, world: "moon" });
    near(a.E0, b.E0, 1e-9); near(a.depth, b.depth, 0.06); near(c.depth, b.depth, 0.04);
    [a, b, c].forEach((r) => r.rows.forEach((q: Row) => expect(Math.abs(q.PE + q.KE + q.heat - r.E0)).toBeLessThan(r.E0 * 0.01)));
  });

  it("throws the capsule to floors 1, 4 and 9, and falls 110 m in the Bremen tower's 4.74 s", () => {
    expect([0.4, 0.8, 1.2].map((x) => Math.round(M.tower({ x }).floors))).toEqual([1, 4, 9]);
    near(Math.sqrt((2 * 110) / M.WORLD.earth.g), 4.74, 0.005);
    expect(M.tower({ x: 1.3 }).roof).toBe(true);
    expect(M.tower({ k: 78500, m: 800, x: 0.1 }).leaves).toBe(false);
  });

  it("gives the pair's store to whichever cart is let go, and shares it when both are", () => {
    const l = M.magnetPair({ which: "left" }), r = M.magnetPair({ which: "right" }), b = M.magnetPair({ which: "both" });
    near(r.v2, 0.52, 0.02); near(l.v1, r.v2, 1e-6); near(b.v1, r.v2 / Math.SQRT2, 0.02);
    expect(M.magnetPair({ kind: "plain" }).moves).toBe(false);
    near(M.magnetF(0.5) / M.magnetF(1), 16, 0.06); // far apart: the inverse fourth power of two dipoles
    r.rows.forEach((q: Row) => expect(Math.abs(q.U + q.KE1 + q.KE2 + q.heat - r.E0)).toBeLessThan(Math.abs(r.E0) * 0.01));
  });

  it("gives back all the speed after the invisible hill, and turns the cart back when the hill is worth more than its start", () => {
    const r = M.trackRun({ h0: 0.05, d: 0.03, kind: "repel" });
    near(r.vAfter, r.vBefore, 0.01); near(r.vMag, 0.42, 0.03); near(r.magH, 0.041, 0.02);
    expect(M.trackRun({ h0: 0.05, d: 0.025, kind: "repel" }).turnedAt).toBe("magnet");
    expect(M.trackRun({ h0: 0.05, hill: 0.06 }).turnedAt).toBe("hill");
    r.rows.forEach((q: Row) => expect(Math.abs(q.store + q.KE + q.heat - r.E0)).toBeLessThan(r.E0 * 0.01));
  });

  it("moves the sandbag fastest after the cord goes tight, and matches the published cord strain of 2.218 (Kockelman and Hubbard 2004)", () => {
    const r = M.bungee({ m: 70, L: 20 });
    near(r.lowest, 40, 0.005); near(r.vTaut, 19.8, 0.005); near(r.vFast, 21, 0.005); near(r.yFast, 25, 0.005);
    const k = M.bungee({ m: 86, L: 10, EA: (86 * 9.81) / 0.7644 });
    near(k.need / 10 - 1, 2.218, 0.005);
    r.rows.forEach((q: Row) => expect(Math.abs(q.total - r.E0)).toBeLessThan(r.E0 * 0.001));
  });
});

describe("8B-2 Where the Energy Goes — the models", () => {
  const M = engine.InsightLab.models["g8b-energy-goes"] as unknown as Record<string, Fn>;
  const near = (a: number, b: number, share: number) => expect(Math.abs(a / b - 1)).toBeLessThan(share);
  const adds = (run: { rows: Row[]; E0: number }, stores: string[]) =>
    run.rows.forEach((q) => expect(Math.abs(stores.reduce((t, k) => t + q[k], 0) - run.E0)).toBeLessThan(run.E0 * 0.01));

  it("never cancels opposite motions: 2 J and 2 J become 4 J of warmth, bent metal and sound", () => {
    const r = M.converted({});
    near(r.E0, 4, 1e-9); near(r.gone, 4, 0.001); near(r.dT, 1.6, 0.05);
    adds(r, ["KE", "warm", "bent", "sound"]);
    adds(M.converted({ v1: 3, v2: 1, m1: 2 }), ["KE", "warm", "bent", "sound"]);
  });

  it("holds the energy in the spring at the frozen instant, but not in the tin", () => {
    const s = M.elastic({ kind: "spring" }), t = M.elastic({ kind: "tin" });
    expect(Math.abs(s.mid.KE)).toBeLessThan(1e-3); expect(Math.abs(t.mid.KE)).toBeLessThan(1e-3);
    near(s.mid.spring, 1.8, 0.02); expect(t.mid.spring).toBeLessThan(0.05);
    [s, t].forEach((r) => adds(r, ["KE", "spring", "warm", "bent", "sound"]));
    expect(M.elastic({ kind: "spring", v: 3 }).clank).toBe(true);
  });

  it("matches the measured 35 mph wall test: about 95 ms on the wall and 2.4 % in the roll back (NHTSA)", () => {
    const r = M.crash({});
    near(r.E0, 147e3, 0.01); near(r.tEnd, 0.093, 0.1); near(r.roll, 0.024, 0.15);
    expect(r.metal).toBeGreaterThan(0.96); expect(r.wall).toBeLessThan(0.001);
    near(M.crash({ mph: 17.5 }).E0, r.E0 / 4, 1e-6);
    adds(r, ["KE", "warm", "bent", "spring", "sound"]);
  });

  it("passes the bicycle-helmet limit of 300 times its weight only with the middle foam", () => {
    const [a, b, c] = ["soft", "middle", "hard"].map((foam) => M.safety({ foam }));
    expect([a.pass, b.pass, c.pass]).toEqual([false, true, false]);
    near(a.E0, 98.1, 0.001); near(b.E0, a.E0, 1e-9); near(b.v, 6.26, 0.01);
    expect(M.safety({ T: 0 }).pass).toBe(false);
    adds(b, ["KE", "warm", "bent", "spring"]);
  });

  it("reproduces Joule 1850: 20 falls of 26 kg through 1.6 m warm 6 kg of water by about 0.31 °C", () => {
    const r = M.conserved({}), bare = M.conserved({ wrapped: false });
    near(r.dT, 0.31, 0.02); expect(r.found).toBeGreaterThan(0.98); near(bare.found, 0.92, 0.02);
    near(M.conserved({ M: 26, falls: 10 }).dT * 2, r.dT, 0.03);
    adds(bare, ["weights", "swirl", "water", "can", "air"]);
  });

  it("bounces a tennis ball inside the ITF rule: 254 cm back to 135–147 cm, the same share every time", () => {
    const r = M.bounce({});
    expect(r.tops[1]).toBeGreaterThan(1.35); expect(r.tops[1]).toBeLessThan(1.47);
    near(r.tops[2] / r.tops[1], r.tops[1] / r.tops[0], 1e-9);
    adds(r, ["PE", "KE", "warm"]);
  });

  it("lifts the twin block by the product of the shares, whatever the order, and refuses joints that do not fit", () => {
    const r = M.multistep({ links: ["gear", "gen", "motor"] });
    near(r.top, 5.76, 0.001); near(M.multistep({ links: ["gen", "motor", "gear"] }).top, r.top, 1e-9);
    expect(M.multistep({ links: ["gen", "gear"] }).works).toBe(false);
  });

  it("keeps all 9,000 J in a sealed room while the lamp goes out", () => {
    const r = M.dissipation({});
    near(r.E0, 9000, 0.02); near(r.inRoom, 1, 1e-6); expect(r.tDark).toBeGreaterThan(60); near(r.dTair, 0.15, 0.05);
    expect(M.dissipation({ disc: 1 }).lit).toBe(false); expect(M.dissipation({ open: true }).inRoom).toBeLessThan(0.5);
    adds(r, ["KE", "disc", "air", "street"]);
  });

  it("stops the over-balanced wheel with every bearing, and gives back exactly what was put in", () => {
    const [a, b, c] = ["plain", "ball", "magnetic"].map((bearing) => M.claim({ bearing, air: bearing !== "magnetic" }));
    expect(a.turns).toBeLessThan(b.turns); expect(b.turns).toBeLessThan(c.turns); expect(c.turns).toBeLessThan(500);
    [a, b, c].forEach((r) => near(r.warm, 10, 0.01));
    expect(M.bird({ bell: 10 }).tStop).toBeGreaterThan(0); expect(M.bird({}).tStop).toBeNull();
  });
});

describe("8B-3 The Trebuchet Studio — the models", () => {
  const M = engine.InsightLab.models["g8b-trebuchet"] as unknown as Record<string, Fn>;
  const near = (a: number, b: number, share: number) => expect(Math.abs(a / b - 1)).toBeLessThan(share);
  const start = { M: 1.5, split: 4, sling: 0.42, release: 40 };
  const stores = ["left", "cwMove", "armLift", "armMove", "ballLift", "ballMove", "warm"];

  it("keeps the counterweight's energy in the account at every step of the swing and the flight", () => {
    [start, { ...start, split: 3, M: 2, release: 68.5 }, { ...start, split: 6 }].forEach((d) => {
      const r = M.throwOne(d, -1);
      r.rows.forEach((q: Row) => expect(Math.abs(stores.reduce((t, k) => t + q[k], 0) - r.E0)).toBeLessThan(r.E0 * 0.01));
    });
  });

  it("throws shortest with the longest throwing side, because its counterweight hardly drops", () => {
    const [a, b, c] = [3, 4, 6].map((split) => M.throwOne({ ...start, split }, -1, { rows: false }));
    expect(a.x).toBeGreaterThan(b.x); expect(b.x).toBeGreaterThan(c.x);
    near(a.drop, 0.28, 0.03); near(c.drop, 0.15, 0.04);
    expect(a.x).toBeLessThan(2 * (1.5 / 0.04) * a.drop); // the ceiling of any trebuchet: 2 (M/m) h
  });

  it("adds 2.5 m by letting go later, with the same energy to the ball", () => {
    const a = M.throwOne(start, -1, { rows: false }), b = M.throwOne({ ...start, release: 20 }, -1, { rows: false });
    near(b.x - a.x, 2.5, 0.05); near(b.ballJ, a.ballJ, 0.05); expect(a.climb).toBeGreaterThan(b.climb + 10);
  });

  it("puts more of Orange's balls than Blue's into a basket both reach on average", () => {
    const o = M.machine({ ...start, release: 20 }).odds(20, 8), b = M.machine({ M: 2, split: 3, sling: 0.42, release: 68.5 }).odds(68.5, 8);
    near(o.mean, 8, 0.03); near(b.mean, 8, 0.05); expect(o.hit).toBeGreaterThan(0.8); expect(b.hit).toBeLessThan(0.4);
  });

  it("moves the best release when the arm changes, and cracks the axle above 250 N", () => {
    expect(M.machine({ ...start, split: 3 }).best().r).toBeGreaterThan(M.machine(start).best().r + 5);
    expect(M.throwOne({ ...start, split: 2, M: 2.5 }, -1).kind).toBe("crack");
    expect(M.throwOne({ ...start, release: 90 }, -1).x).toBeLessThan(0);
  });

  it("gives different luck to every throw, and the same luck to the same throw", () => {
    const a = M.throwMany(start, 5, { seed: 3 }), b = M.throwMany(start, 5, { seed: 3 });
    expect(a.mean).toBe(b.mean); expect(a.spread).toBeGreaterThan(0.2); expect(a.spread).toBeLessThan(2.5);
  });
});
