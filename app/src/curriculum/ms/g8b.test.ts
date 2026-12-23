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

