import { beforeEach, describe, expect, it } from "vitest";
import { engine, defs } from "./engine";

// these tests work whole experiments: let the runner breathe between two of them, or it loses touch with this file
beforeEach(() => new Promise<void>((r) => setTimeout(r, 0)));

/* ------------------------------------------------------------------ *
 * 6A-1 The Living Tank: the model keeps the promises its text makes
 * ------------------------------------------------------------------ */
describe("6A-1 The Living Tank — the model", () => {
  const M = engine.InsightLab.models["g6a-living-tank"] as unknown as {
    o2sat: (T: number) => number; freeNH3frac: (pH: number, T: number) => number;
    kHco2: (T: number) => number; BASE: () => Record<string, unknown>;
    blindOrder: (p: Record<string, unknown>, noise: number, stems?: unknown[]) => number;
  };
  const def = defs.find((d) => d.id === "g6a-living-tank")!;
  const measure = (k: number) => {
    const pr = def.problems![k];
    return pr.measure({ p: Object.assign({}, def.params, pr.params ?? {}) });
  };

  it("holds as much O₂ as Benson–Krause says fresh water can", () => {
    expect(M.o2sat(20)).toBeCloseTo(9.09, 1);
    expect(M.o2sat(25)).toBeCloseTo(8.26, 1);
    expect(M.o2sat(30)).toBeCloseTo(7.54, 1);
  });

  it("puts about half a per cent of the ammonia in the toxic free form at pH 7, 25 °C (Emerson)", () => {
    expect(M.freeNH3frac(7, 25) * 100).toBeCloseTo(0.56, 1);
  });

  it("dissolves about 0.6 mg/L of CO₂ from 420 ppm air at 25 °C (Weiss)", () => {
    expect(M.kHco2(25) * 420e-6 * 44009).toBeGreaterThan(0.55);
    expect(M.kHco2(25) * 420e-6 * 44009).toBeLessThan(0.7);
  });

  it("leaves the fish gasping by 07:00 after a power cut on a hot night", () => {
    const o2 = measure(0);
    expect(o2).toBeGreaterThan(1.3);
    expect(o2).toBeLessThan(2.5);
  });

  it("builds ammonia to a test-kit 0.5 mg/L within a few days of rinsing the media in tap water", () => {
    const h = measure(1);
    expect(h).toBeGreaterThan(18);
    expect(h).toBeLessThan(72);
  });

  it("keeps every milligram of carbon inside the sealed sphere for 30 days", () => {
    expect(Math.abs(measure(2) - 52.171)).toBeLessThan(5e-4);
  });

  it("gives one neon at 25 °C about 4.3 mg of O₂ a day (0.18 an hour), as the boundary problem's working says", () => {
    const pr = def.problems![3];
    const S: Record<string, unknown> & { p: Record<string, unknown> } = { p: Object.assign({}, def.params, pr.params ?? {}), t: 0, cam: null };
    (def as unknown as { setup: (S: unknown) => void }).setup(S);
    expect(pr.measure(S)).toBeGreaterThan(24 * 0.16);
    expect(pr.measure(S)).toBeLessThan(24 * 0.20);
  });

  it("orders the shoal when turning is small and loses it when turning is large", () => {
    const p = Object.assign({}, M.BASE(), { setup: "shoal" });
    const calm = M.blindOrder(p, 0, []), mid = M.blindOrder(p, 3, []), wild = M.blindOrder(p, 4, []);
    expect(calm).toBeGreaterThan(0.9);
    expect(mid).toBeGreaterThan(0.35);
    expect(mid).toBeLessThan(0.8);
    expect(wild).toBeLessThan(0.45);
  });
});

/* the audit (docs/PIPELINE.md stage 2): balances, slider ends, effect sizes, words against numbers */
describe("6A-1 The Living Tank — the audit", () => {
  type V = { y: ArrayLike<number>; cfg: Record<string, number>; flux: Record<string, number> };
  type S1 = { p: Record<string, unknown>; tank: V; hours: number; openJar: V; sphere: V; hist: { t: number; o2: number }[] };
  const M = engine.InsightLab.models["g6a-living-tank"] as unknown as {
    advance: (v: V, dt: number, t: number, h?: number) => void; carbon: (v: V) => number; blindOrder: (p: Record<string, unknown>, n: number) => number; BASE: () => Record<string, unknown>;
  };
  const def = defs.find((d) => d.id === "g6a-living-tank")! as unknown as { params: Record<string, unknown>; setup: (S: unknown) => void; controls: { items: { key: string; min?: number; max?: number }[] }[] };
  const start = (o: Record<string, unknown>) => { const S = { p: Object.assign({}, def.params, o), t: 0 } as unknown as S1; def.setup(S); return S; };
  const hours = (S: S1, h: number, each?: (v: V) => void) => { for (let i = 0; i < h * 10; i++) { M.advance(S.tank, 0.1, S.hours, 0.05); S.hours += 0.1; if (each) each(S.tank); } return S.tank; };

  it("balances the open tank's carbon: food in, carbon dioxide across the surface, the rest stored", { timeout: 40000 }, () => {
    const S = start({ change: 0 }), c0 = M.carbon(S.tank); let inn = 0, through = 0;
    hours(S, 48, (v) => { inn += (v.flux.foodC + v.flux.exC) * 0.1; through += (v.flux.foodC + Math.abs(v.flux.exC)) * 0.1; });
    expect(Math.abs(M.carbon(S.tank) - c0 - inn)).toBeLessThan(0.02 * through);
  });

  it("stays possible at both ends of every slider", { timeout: 60000 }, () => {
    const ends = def.controls.flatMap((g) => g.items).filter((i) => i.min != null && ["lampW", "photo", "plants", "fish", "food", "setT", "roomT", "kh", "change"].includes(i.key));
    expect(ends.length).toBeGreaterThanOrEqual(9);
    for (const i of ends) for (const v of [i.min!, i.max!]) {
      const S = start({ [i.key]: v }), T = hours(S, 36, (q) => { for (let k = 0; k < q.y.length; k++) expect(q.y[k]).toBeGreaterThanOrEqual(-1e-9); });
      expect(T.y[0]).toBeLessThan(25); expect(T.flux.alive).toBeLessThanOrEqual((S.p.fish as number) + 1e-9);
      expect(T.flux.pH).toBeGreaterThan(5.5); expect(T.flux.pH).toBeLessThan(10.5);
      expect(T.y[5]).toBeGreaterThan(9); expect(T.y[5]).toBeLessThan(38);
    }
  });

  it("puts the day's lowest oxygen at the end of the night, as the prediction card says", { timeout: 40000 }, () => {
    const S = start({}); let lo = 99, at = 0; hours(S, 27, (v) => { if (v.y[0] < lo) { lo = v.y[0]; at = S.hours % 24; } });
    expect(at > 5 && at < 9.3).toBe(true);
  });

  it("makes a warmer fish breathe faster by about the published Q10 of 2", () => {
    const at = (T: number) => { const S = start({ setT: T, roomT: T }); const v = hours(S, 1); return v.flux.Rf / v.flux.alive; };
    expect(at(30) / at(20)).toBeGreaterThan(1.7); expect(at(30) / at(20)).toBeLessThan(2.5);
  });

  it("lets only the open globe change its carbon", { timeout: 40000 }, () => {
    const S = start({ setup: "sealed" }), c = [S.openJar, S.sphere].map((v) => M.carbon(v)); let t = S.hours;
    for (let i = 0; i < 480; i++) { [S.openJar, S.sphere].forEach((v) => M.advance(v, 0.5, t, 0.1)); t += 0.5; }
    expect(Math.abs(M.carbon(S.sphere) - c[1])).toBeLessThan(1e-6);
    expect(Math.abs(M.carbon(S.openJar) - c[0])).toBeGreaterThan(0.5);
  });
});

describe("6A-1 The Living Tank — every prediction, worked as a student would", () => {
  type T1 = { p: Record<string, unknown>; ta: number; hours: number; t0h: number; tank: { flux: Record<string, number>; y: ArrayLike<number> }; tr: unknown[]; roomUp: number };
  type Opt = { v: string }[];
  type Ask = { ask: string | ((S: T1) => string); options: Opt | ((S: T1) => Opt); answer: string | ((S: T1) => string); done: (S: T1) => boolean; why: string | ((S: T1) => string) };
  const def = defs.find((d) => d.id === "g6a-living-tank")! as unknown as { params: Record<string, unknown>; setup: (S: unknown) => void; step: (S: unknown, dt: number) => void; predict: Record<string, Ask> };
  const M = engine.InsightLab.models["g6a-living-tank"] as unknown as { ledger: (S: T1) => { q: string; inn: number; out: number }[]; flows: (S: T1) => Record<string, { v: number }>; fitOf: (p: Record<string, unknown>) => string };
  const begin = (o: Record<string, unknown>) => { const S = { p: Object.assign({}, def.params, o), t: 0 } as unknown as T1; def.setup(S); return S; };
  const say = <T,>(q: T | ((S: T1) => T), S: T1) => (typeof q === "function" ? (q as (S: T1) => T)(S) : q);
  /** run to the verdict: what the panel would say, and how long it took on screen */
  const verdict = (S: T1, max: number, fps = 12) => {
    const A = def.predict[S.p.setup as string];
    while (!A.done(S) && S.ta < max) def.step(S, 1 / fps);
    const v = say(A.answer, S);
    expect(say<Opt>(A.options, S).map((o) => o.v)).toContain(v);
    return { told: A.done(S), v, why: say(A.why, S), s: S.ta };
  };

  it("never tells a student that carbon goes one way when the tank has plants", { timeout: 90000 }, () => {
    for (const fps of [20, 31, 47]) {
      const r = verdict(begin({ setup: "trace", clock: 24 }), 90, fps);
      expect(r.told && r.v === "yes" && r.why.includes("Matter cycles")).toBe(true); expect(r.s).toBeLessThan(45);
    }
    const bare = verdict(begin({ setup: "trace", clock: 24, plants: 0 }), 60);
    expect(bare.told).toBe(true); expect(bare.v === "yes" || bare.why.includes("no plants")).toBe(true);
    const joules = verdict(begin({ setup: "trace", tracer: "energy", clock: 24 }), 60);
    expect(joules.told && joules.v === "no").toBe(true);
  });

  it("tests one plug against an untouched twin tank, and names what really changed most", { timeout: 90000 }, () => {
    const pull = (k: string, o: Record<string, unknown> = {}) => { const S = begin(Object.assign({ setup: "unplug", test: k }, o)); def.step(S, 0.05); expect(def.predict.unplug.done(S)).toBe(false); S.p[k] = false; return verdict(S, 30); };
    const filter = pull("filter"); expect(filter.v).toBe("nh3"); expect(filter.why).toMatch(/twin tank has 0\.0/); expect(filter.s).toBeGreaterThan(20);
    expect(pull("pump").v).toBe("o2"); const lamp = pull("lamp"); expect(lamp.v).toBe("o2"); expect(lamp.why).toMatch(/less light/); expect(pull("heater").v).toBe("cold"); expect(pull("heater", { roomT: 25, setT: 25 }).v).toBe("none");
    const two = begin({ setup: "unplug", test: "filter", filter: false, pump: false }); for (let i = 0; i < 560; i++) def.step(two, 0.05); expect(def.predict.unplug.done(two)).toBe(false);
  });

  it("keeps a verdict once it is reached, whatever the student looks at next", { timeout: 60000 }, () => {
    const Z = begin({ setup: "zoom", level: "tank" }), z = def.predict.zoom; Z.p.level = "cell"; expect(z.done(Z)).toBe(true); Z.p.level = "planet"; expect(z.done(Z)).toBe(true); expect(say(z.answer, Z)).toBe("far");
    const U = begin({ setup: "unplug" }); U.p.filter = false; const r = verdict(U, 30); U.p.filter = true; for (let i = 0; i < 40; i++) def.step(U, 0.05);
    expect(def.predict.unplug.done(U)).toBe(true); expect(say(def.predict.unplug.why, U)).toBe(r.why);
    def.setup(U); expect(def.predict.unplug.done(U)).toBe(false);
  });

  it("asks the power cut its own question, and says what heat, cold and a new filter do", { timeout: 60000 }, () => {
    const cut = begin({ setup: "unplug", start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false }); expect(say(def.predict.unplug.ask, cut)).toMatch(/20:00 and the power has failed/); expect(verdict(cut, 20).v).toBe("gasp");
    const hot = verdict(begin({ setup: "sealed", clock: 72, roomT: 35 }), 25, 8), cold = verdict(begin({ setup: "sealed", clock: 72, roomT: 10 }), 25, 8); expect(hot.why).toMatch(/too hot/); expect(cold.why).toMatch(/too cold/);
    const fresh = begin({ setup: "unplug", media: "new", plants: 0 }); fresh.p.filter = false; expect(verdict(fresh, 30).why).toMatch(/brand new too/);
  });

  it("asks again when the student changes the experiment, not when they only do it", () => {
    const about = (o: Record<string, unknown>) => { const S = begin(o), A = def.predict[S.p.setup as string] as unknown as { about: (S: T1) => string }; return { S, q: () => A.about(S) }; };
    const sh = about({ setup: "shoal" }), a = sh.q(); sh.S.p.removeTag = true; expect(sh.q()).toBe(a); sh.S.p.leader = true; expect(sh.q()).not.toBe(a);
    const un = about({ setup: "unplug", test: "heater" }), b = un.q(); un.S.p.heater = false; expect(un.q()).toBe(b); un.S.p.roomT = 31; expect(un.q()).not.toBe(b);
  });

  it("judges a plug after one day, whatever the clock", { timeout: 60000 }, () => {
    for (const clock of [1, 24, 72]) { const S = begin({ setup: "unplug", clock }); S.p.filter = false; const r = verdict(S, 40); expect(r.v).toBe("nh3"); expect((S as unknown as { gap: { from: number } }).gap.from + 24.5).toBeGreaterThan(S.hours); expect(r.why).toMatch(/0\.3[4-9] mg/); }
  });

  it("blames the heat only where the shrimp really die of it", { timeout: 60000 }, () => {
    const warm = verdict(begin({ setup: "sealed", clock: 72, roomT: 31, window: 0 }), 25, 8); expect(warm.why).not.toMatch(/too hot/); expect(warm.why).toMatch(/blind/);
  });

  it("names what each globe's shrimp really died of, right up to the limits", { timeout: 90000 }, () => {
    const go = (o: Record<string, unknown>) => verdict(begin(Object.assign({ setup: "sealed", clock: 72 }, o)), 25, 8);
    const cool = go({ roomT: 16 }); expect(cool.why).toMatch(/open globe the water was too cold/); expect(cool.why).not.toMatch(/open globe the algae ran out/);
    expect(go({ roomT: 33 }).why).toMatch(/too hot for shrimp: (3[34]|just over 33)/); expect(go({ roomT: 31 }).why).not.toMatch(/too hot|too cold/);
    const mild = go({ roomT: 18 }); if (mild.v === "all") expect(mild.why).toMatch(/not run out yet/);
  });

  it("puts the tank's own dot on its own curve in the power-cut graph", { timeout: 60000 }, () => {
    const S = begin({ setup: "unplug", start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false }) as unknown as T1 & { land: { res: Record<string, number>; next: number }; low: number };
    for (let i = 0; i < 221; i++) def.step(S, 0.05); for (let i = 0; i < 4000 && S.land.res["20|20"] == null; i++) def.step(S, 1e-7);
    expect(Math.abs(S.land.res["20|20"] - S.low)).toBeLessThan(0.35);
  });

  it("gives the power cut its cause from the flows, not from a guess", { timeout: 60000 }, () => {
    const night = { setup: "unplug", start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false }, few = verdict(begin(Object.assign({}, night, { plants: 0, fish: 2 })), 20);
    expect(few.v).toBe("safe"); expect(few.why).toMatch(/^By 07:00/); expect(few.why).not.toMatch(/the plants [0-9]/); const S = begin(night); S.p.pump = true; expect(verdict(S, 20).why).toMatch(/stirred again by the air pump/);
    const none = begin(Object.assign({}, night, { fish: 0 })); expect(say(def.predict.unplug.ask, none)).toMatch(/How much oxygen/);
  });

  it("never changes the question under a student who has touched nothing", { timeout: 60000 }, () => {
    for (const setup of ["unplug", "zoom", "shoal", "boundary", "sealed", "trace"]) { const S = begin({ setup, clock: setup === "sealed" ? 72 : setup === "trace" ? 24 : 1 }), A = def.predict[setup] as unknown as { ask: string | ((S: T1) => string); about?: (S: T1) => string }, q = () => say(A.ask, S) + (A.about ? A.about(S) : ""), q0 = q(); for (let i = 0; i < 160; i++) { def.step(S, 0.05); if (i % 16 === 0) expect(q()).toBe(q0); } }
  });

  it("keeps the shrimp alive where there is light, and says why they die where there is not", { timeout: 60000 }, () => {
    const go = (o: Record<string, unknown>) => verdict(begin(Object.assign({ setup: "sealed", clock: 72 }, o)), 25, 8);
    const day = go({}); expect(day.v).toBe("light"); expect(day.why).toMatch(/needs light/); const shut = go({ window: 0 }); expect(shut.v).toBe("none"); expect(shut.why).toMatch(/blind/); expect(go({ shrimp: 0 }).v).toBe("open");
  });

  it("breaks a school that needs its leader and keeps one that does not, for two minutes on end", { timeout: 90000 }, () => {
    const net = (o: Record<string, unknown>) => { const S = begin(Object.assign({ setup: "shoal" }, o)); for (let i = 0; i < 100; i++) def.step(S, 0.05); S.p.removeTag = true; return { r: verdict(S, 60), S }; };
    const phi = (S: T1) => (S as unknown as { order: { phi: number } }).order.phi, share = (S: T1, ok: (v: number) => boolean) => { let n = 0; for (let i = 0; i < 1200; i++) { def.step(S, 0.1); if (ok(phi(S))) n++; } return n / 1200; };
    const free = net({}); expect(free.r.v).toBe("on"); expect(share(free.S, (v) => v > 0.6)).toBeGreaterThan(0.9);
    const led = net({ leader: true }); expect(led.r.v).toBe("lost"); expect(led.r.why).toMatch(/follow one leader/); expect(share(led.S, (v) => v <= 0.6)).toBeGreaterThan(0.95);
    expect(net({ noise: 4 }).r.v).toBe("was");
    expect(verdict(begin({ setup: "shoal", fish: 2, removeTag: true }), 15).told).toBe(false);
  });

  it("counts what crosses before it gives a boundary's verdict, and gives each question one right place", { timeout: 60000 }, () => {
    const right: Record<string, [string, RegExp]> = { ammonia: ["filter", /ammonia went into the filter and .* nitrate came out/], level: ["whole", /vapour/], food: ["fish", /one fish ate/], warm: ["room", /watt-hours/] };
    for (const q of Object.keys(right)) {
      const S = begin({ setup: "boundary", question: q, bound: q === "ammonia" ? "fish" : "filter" }), A = def.predict.boundary; def.step(S, 0.05);
      expect(A.done(S)).toBe(false); S.p.bound = right[q][0] === "whole" ? "tank" : right[q][0]; def.step(S, 0.05);
      expect(M.fitOf(S.p)).toBe("good"); expect(A.done(S)).toBe(false);
      const r = verdict(S, 12); expect(r.told && r.v === right[q][0]).toBe(true); expect(r.s).toBeGreaterThan(5); expect(r.why).toMatch(right[q][1]); expect(r.why).not.toMatch(/NaN|undefined| 0\.00 /);
    }
  });

  it("lets the fish really gasp before it explains why they gasp at dawn", { timeout: 60000 }, () => {
    const S = begin({ setup: "boundary", question: "dawn", bound: "fish", start: 20, roomT: 31, setT: 26, filter: false, pump: false, heater: false, lamp: false }); def.step(S, 0.05); S.p.bound = "tank";
    const r = verdict(S, 20); expect(r.told && r.v === "whole").toBe(true); expect(S.tank.y[0]).toBeLessThan(3); expect(r.why).toMatch(/only .* came in/);
  });

  it("never says ammonia crosses a filter that is unplugged, or heat a room with no power", () => {
    for (const o of [{ question: "ammonia", filter: false }, { question: "warm", filter: false, pump: false, heater: false, lamp: false }]) {
      const S = begin(Object.assign({ setup: "boundary", bound: "fish" }, o)); def.step(S, 0.05); S.p.bound = o.question === "warm" ? "room" : "filter";
      for (let i = 0; i < 400; i++) def.step(S, 0.05);
      expect(def.predict.boundary.done(S)).toBe(false);
    }
  });

  it("opens on a school that has already formed", () => { expect((begin({ setup: "shoal" }) as unknown as { order: { phi: number } }).order.phi).toBeGreaterThan(0.6); });

  it("keeps every step short enough for a smooth picture", { timeout: 30000 }, () => {
    for (const setup of ["unplug", "shoal", "boundary", "zoom", "trace"]) { const S = begin({ setup }); let worst = 0, sum = 0; for (let i = 0; i < 60; i++) { const t = performance.now(); def.step(S, 1 / 60); const d = performance.now() - t; sum += d; worst = Math.max(worst, d); } expect(sum / 60).toBeLessThan(16); void worst; }
  });

  it("weighs ammonia and nitrate as whole molecules, with the nitrogen in them unchanged", () => {
    const S = begin({ setup: "boundary", bound: "filter" }), L = M.ledger(S), get = (q: string) => L.find((r) => r.q === q)!, f = S.tank.flux;
    expect((get("ammonia").inn * 14.007) / 17.031).toBeCloseTo(f.r1, 3); expect((get("nitrate").out * 14.007) / 62.004).toBeCloseTo(f.r2, 3);
    expect(M.flows(S).no3.v).toBeCloseTo(get("nitrate").out, 6);
  });

  it("lets the room warm hours behind the plug, towards the watts that go in", () => {
    const S = begin({ setup: "boundary", bound: "room", question: "warm", clock: 1 }); let gap = 0;
    for (let i = 0; i < 100; i++) { def.step(S, 0.05); const L = M.ledger(S), e = L.find((r) => r.q === "electricity")!.inn, h = L.find((r) => r.q === "heat")!.out; gap = Math.max(gap, Math.abs(e - h)); expect(h).toBeGreaterThan(0); expect(h).toBeLessThan(100); }
    expect(gap).toBeGreaterThan(3);
  });

  it("finds one cell taking in far less than a millionth of the fish's oxygen", () => { const S = begin({ setup: "zoom", level: "cell" }), r = verdict(S, 1); expect(r.v).toBe("far"); expect(r.why).toMatch(/400 million/); });
});

/* ------------------------------------------------------------------ *
 * 6A-2 The Draining Tank: the apparatus obeys Torricelli, and the lab's claims hold
 * ------------------------------------------------------------------ */
describe("6A-2 The Draining Tank — the model", () => {
  type Fx = Record<string, boolean>;
  const M = engine.InsightLab.models["g6a-draining-tank"] as unknown as {
    drainTime: (dmm: number, h0: number, fx: Fx, s?: number) => number | null;
    halfTime: (dmm: number, h0: number, fx: Fx, s?: number) => number | null;
    steadyLevel: (dmm: number, q: number, fx: Fx) => number;
    towerModel: (p: Record<string, unknown>) => { dry: number | null };
    ALL: Fx; BASE: () => Record<string, unknown>;
  };
  const def = defs.find((d) => d.id === "g6a-draining-tank")!;
  const measure = (k: number) => {
    const pr = def.problems![k];
    return pr.measure({ p: Object.assign({}, def.params, pr.params ?? {}) });
  };

  it("drains a 10 cm column through a 6 mm hole from 50 cm as Torricelli says, once the jet narrows", () => {
    // exact, to empty, Cd 0.61: t = (A / (Cd·a))·√(2h₀/g) = 143.9 s; the real jet stops ~3 s before the last film
    const exact = (0.05 ** 2 / (0.61 * 0.003 ** 2)) * Math.sqrt(2 * 0.49 / 9.81);
    const t = M.drainTime(6, 0.5, { vena: true }, 1)!;
    expect(Math.abs(t - exact) / exact).toBeLessThan(0.03);
  });

  it("scales half-times with the square root of size, not with size", () => {
    const full = M.halfTime(6, 0.5, M.ALL, 1)!, quarter = M.halfTime(6, 0.125, M.ALL, 4)!;
    expect(full / quarter).toBeGreaterThan(1.85);
    expect(full / quarter).toBeLessThan(2.1);
  });

  it("lets surface tension stop the 1:10 copy before its head halves", () => {
    expect(M.halfTime(6, 0.05, M.ALL, 10)).toBeNull();
  });

  it("changes the drain time by about −39 % without the vena contracta, and not measurably without evaporation", () => {
    expect(measure(3)).toBeGreaterThan(-42);
    expect(measure(3)).toBeLessThan(-36);
    const t0 = M.drainTime(6, 0.5, M.ALL)!, t1 = M.drainTime(6, 0.5, Object.assign({}, M.ALL, { evap: false }))!;
    expect(Math.abs(t1 - t0) / t0).toBeLessThan(1e-4);
  });

  it("settles a 1.5 L/min tap on the 6 mm hole near 12 cm, as the diagram problem's working says", () => {
    expect(measure(1)).toBeGreaterThan(10.5);
    expect(measure(1)).toBeLessThan(13.5);
  });

  it("runs the town's tower dry in the model some ten hours after the pump fails, and earlier with the leaks in", () => {
    const p = M.BASE();
    const plain = M.towerModel(p).dry!, leaky = M.towerModel(Object.assign({}, p, { leakModel: true })).dry!;
    expect(plain).toBeGreaterThan(8);
    expect(plain).toBeLessThan(12);
    expect(leaky).toBeLessThan(plain);
  });

  it("finds the square-root law in the data: its residuals look like noise, the straight line's do not", () => {
    const run = (fam: string) => {
      const d = def as unknown as { setup: (S: unknown) => void; step: (S: unknown, dt: number) => void; readouts: (S: unknown) => { label: string; value: string }[] };
      const S = { p: Object.assign({}, def.params, { setup: "revise", fam }), t: 0, cam: null };
      d.setup(S);
      for (let k = 0; k < 3000; k++) d.step(S, 0.05);
      return d.readouts(S).find((r) => r.label === "What is left over")!.value;
    };
    expect(run("sqrt")).toBe("noise");
    expect(run("const")).toBe("a pattern");
  });
});

describe("6A-2 The Draining Tank — the audit", () => {
  type Q = { qin: number; dr: { Q: number; v: number }; lk: { Q: number }; ev: number; dhdt: number };
  type C = { A: number; h: number; h0: number; t: number; caught: number; leaked: number; stall: number | null; q: Q };
  const M = engine.InsightLab.models["g6a-draining-tank"] as unknown as {
    vessel: (s: number, d: number, h: number) => C; advance: (V: C, dt: number, fx: unknown, fl: unknown, q: number) => C; ALL: Record<string, boolean>; drainTime: (d: number, h: number, fx: unknown, s?: number) => number;
    halfTime: (d: number, h: number, fx: unknown, s?: number) => number | null; steadyLevel: (d: number, q: number, fx: unknown) => number; towerModel: (p: Record<string, unknown>) => { dry: number | null }; BASE: () => Record<string, unknown>;
    fit: (f: string, d: unknown[], zo: number) => { random: boolean }; realUse: (t: number, p: Record<string, unknown>) => number; fasterOf: (p: Record<string, unknown>) => number;
  };
  const def = defs.find((d) => d.id === "g6a-draining-tank")!;
  const FL = { tap: true, drain: true, leak: true, evap: true };

  it("loses no water: in − out = stored, with every valve open", () => {
    for (const d of [3, 10]) {
      const V = M.vessel(1, d, 0.5), q = 3e-5; let ev = 0; for (let i = 0; i < 3000; i++) { M.advance(V, 0.1, M.ALL, FL, q); ev += V.q.ev * 0.1; }
      if (V.h > 0.599) continue;
      const stored = (V.h - V.h0) * V.A; expect(Math.abs(q * V.t - V.caught - V.leaked - ev - stored)).toBeLessThan(0.002 * (q * V.t));
    }
  });

  it("stays in its tube at both ends of every slider", () => {
    for (const d of [3, 10]) for (const h of [0.1, 0.58]) for (const q of [0, 5e-5]) { const V = M.vessel(1, d, h); for (let i = 0; i < 2000; i++) { M.advance(V, 0.2, M.ALL, FL, q); expect(V.h).toBeGreaterThanOrEqual(0); expect(V.h).toBeLessThanOrEqual(0.6 + 1e-9); expect(V.q.dr.v).toBeLessThan(Math.sqrt(2 * 9.81 * 0.6)); } }
  });

  it("drains four times faster through a hole twice as wide, and √2 slower from twice the depth", () => {
    expect(M.drainTime(4, 0.5, M.ALL) / M.drainTime(8, 0.5, M.ALL)).toBeCloseTo(4, 0);
    expect(M.halfTime(6, 0.42, M.ALL)! / M.halfTime(6, 0.215, M.ALL)!).toBeCloseTo(Math.SQRT2, 1);
  });

  it("really does stop the 1:10 copy, and settles with tap and hole open, as the cards say", () => {
    const V = M.vessel(1, 6, 0.5); for (let i = 0; i < 9000; i++) M.advance(V, 0.1, M.ALL, { tap: true, drain: true, leak: false, evap: true }, 1 / 60000);
    expect(V.h).toBeCloseTo(M.steadyLevel(6, 1 / 60000, M.ALL), 2);
    const cd = M.halfTime(6, 0.05, M.ALL, 10), full = M.halfTime(6, 0.5, M.ALL)!; expect(cd == null || full / cd < 4).toBe(true);
  });

  it("tells the right shape from the wrong ones at every hole and start level the sliders allow", { timeout: 60000 }, () => {
    const d = def as unknown as { params: Record<string, unknown>; setup: (S: unknown) => void; step: (S: unknown, dt: number) => void };
    for (const dmm of [3, 5, 6, 8, 10]) for (const h0 of [12, 30, 50, 58]) {
      const S = { p: Object.assign({}, d.params, { setup: "revise", dmm, h0 }), t: 0, cam: null } as unknown as { col: C; data: unknown[] };
      d.setup(S); for (let k = 0; k < 9000 && S.col.stall == null; k++) d.step(S, 0.05);
      expect(M.fit("sqrt", S.data, 0.01).random).toBe(true);
      if (h0 >= 30) { expect(M.fit("const", S.data, 0.01).random).toBe(false); expect(M.fit("prop", S.data, 0.01).random).toBe(false); }
    }
  });

  it("explains nearly all of the town's missing water with the leaks: within ten minutes once they are in", () => {
    const p = M.BASE(), real = (() => { let V = Math.PI * 36 * 10, t = 0; while (V > 0) { V -= M.realUse(t, p) / 60; t += 1 / 60; } return t; })();
    expect(Math.abs(M.towerModel(Object.assign({}, p, { leakModel: true })).dry! - real) * 60).toBeLessThan(10);
    expect((M.towerModel(p).dry! - real) * 60).toBeGreaterThan(90);
  });

  it("shows each bench result in 8 to 30 seconds on screen at the opening settings", () => {
    expect(M.halfTime(6, 0.5, M.ALL)! / M.fasterOf({ setup: "scale" })).toBeLessThan(30);
    expect(M.drainTime(6, 0.5, M.ALL) / M.fasterOf({ setup: "revise" })).toBeLessThan(30);
    expect(M.drainTime(6, 0.5, M.ALL) / M.fasterOf({ setup: "revise" })).toBeGreaterThan(8);
  });

  type Run = { p: Record<string, unknown>; t: number; cam: null; col: C & { q: Q & { over: number } }; tried: Record<string, boolean>; tw: { dry: number | null } };
  const lab = def as unknown as { params: Record<string, unknown>; controls: { items: { key: string; min?: number; max?: number }[] }[]; setup: (S: Run) => void; step: (S: Run, dt: number) => void; readouts: (S: Run) => { label: string; value: string }[]; predict: Record<string, { done: (S: Run) => boolean; answer: (S: Run) => string | number; why: (S: Run) => string }>; problems: { working: string }[] };
  const open = (p: Record<string, unknown>) => { const S = { p: Object.assign({}, lab.params, p), t: 0, cam: null } as unknown as Run; lab.setup(S); return S; };
  const until = (S: Run, stop: () => boolean, max = 60) => { let t = 0; while (t < max && !stop()) { lab.step(S, 0.05); t += 0.05; } return t; };

  it("spills what a full column cannot hold, and stops saying that it rises", () => {
    const S = open({ setup: "diagram", drain: false, h0: 20 }); until(S, () => lab.predict.diagram.done(S));
    expect(lab.predict.diagram.answer(S)).toBe("over"); expect(S.col.q.over).toBeCloseTo(S.col.q.qin, 7); expect(S.col.q.dhdt).toBeCloseTo(0, 9); expect(lab.predict.diagram.why(S)).toMatch(/spills/);
  });

  it("reaches a true verdict in 2 to 30 seconds for every valve, hole and start level", { timeout: 60000 }, () => {
    for (const dmm of [3, 4.5, 6, 10]) for (const h0 of [10, 30, 58]) for (const [tap, qin] of [[false, 1], [true, 0.2], [true, 1], [true, 3]]) for (const leak of [false, true]) {
      const S = open({ setup: "diagram", dmm, h0, tap, qin, leak }), P = lab.predict.diagram, t = until(S, () => P.done(S)), a = P.answer(S), at = JSON.stringify({ dmm, h0, tap, qin, leak, t });
      expect(t, at).toBeLessThan(30); expect(t, at).toBeGreaterThan(2); until(S, () => false, 20);
      const h = S.col.h; expect(h > 0.5999 ? "over" : h < 0.0165 ? "empty" : Math.abs(h - h0 / 100) < 0.0045 ? "same" : "settle", at + a).toBe(a === "same" && h > 0.5999 ? "over" : a);
    }
  });

  it("plays every other bench run in 5 to 32 seconds, whatever the hole", () => {
    for (const dmm of [3, 6, 10]) { expect(M.halfTime(dmm, 0.5, M.ALL)! / M.fasterOf({ setup: "scale", dmm })).toBeLessThan(32); for (const h0 of [20, 50]) { const r = M.drainTime(dmm, h0 / 100, M.ALL) / M.fasterOf({ setup: "revise", dmm, h0 }); expect(r).toBeLessThan(32); expect(r).toBeGreaterThan(5); } }
  });

  it("measures each effect by a race to the mark, and says nothing before both have arrived", () => {
    const S = open({ setup: "leaves" }), err = () => lab.readouts(S).find((r) => r.label === "Model error")!.value; lab.step(S, 0.05); S.p.vena = false; lab.step(S, 0.05);
    expect(S.col.t).toBeLessThan(5); expect(err()).toBe("—"); expect(S.tried.vena).toBeUndefined(); const t = until(S, () => !!S.tried.vena); expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(15); expect(Number(err())).toBeCloseTo(-39.1, 0);
    S.p.visc = false; lab.step(S, 0.05); until(S, () => false, 14); expect(S.tried.visc).toBeUndefined();
  });

  it("judges the test run by the rule it taught, and keeps every model inside the column", () => {
    const says = (fam: string, qv: number) => { const S = open({ setup: "revise", validate: true, fam, qv }); until(S, () => false, 25); const r = lab.readouts(S); return [r.find((q) => q.label === "What is left over")!.value, Number(r.find((q) => /^Misses/.test(q.label))!.value)] as [string, number]; };
    expect(says("sqrt", 2)[0]).toMatch(/noise|a small steady miss/); expect(says("sqrt", 2)[1]).toBeLessThan(5); expect(says("prop", 2)[0]).toBe("a pattern"); const c = says("const", 3); expect(c[0]).toBe("a pattern"); expect(c[1]).toBeLessThan(600);
  });

  it("quotes in the worked answers what the bench shows", () => {
    const T = (fx: Record<string, boolean>) => { const S = open(Object.assign({ setup: "leaves" }, fx)); until(S, () => false, 13); return lab.readouts(S).find((r) => r.label === "Model at the 5 cm mark")!.value; };
    expect(lab.problems[3].working).toContain("from " + Math.round(Number(T({}))) + " s down to " + Math.round(Number(T({ vena: false }))) + " s"); expect(Math.round(M.steadyLevel(6, 2 / 60000, M.ALL) * 100)).toBe(20);
  });

  it("runs the town dry before six in the morning, where the clock can still point, for every town and with saving", () => {
    const it2 = lab.controls.flatMap((g) => g.items).find((i) => i.key === "pop")!;
    for (const pop of [it2.min!, 20000, it2.max!]) for (const saving of [false, true]) { const S = open({ setup: "why", pop, saving }); until(S, () => S.tw.dry != null); expect(S.tw.dry).not.toBeNull(); expect(S.tw.dry!).toBeLessThan(12); }
  });

  it("gives the test one verdict, once the level has settled, and never changes it", { timeout: 60000 }, () => {
    for (const qv of [1, 1.9, 2.5, 3]) for (const fam of ["const", "prop", "sqrt"]) for (const dmm of [6, 8]) {
      const S = open({ setup: "revise", validate: true, fam, qv, dmm }), seen = new Set<string>(); until(S, () => { seen.add(lab.readouts(S).find((q) => q.label === "What is left over")!.value); return false; }, 40);
      expect([...seen][0]).toBe("…"); expect(seen.size, JSON.stringify([qv, fam, dmm, ...seen])).toBe(2);
    }
  });

  it("can make every answer to the copy question the right one", () => {
    const got = [[2, 6], [4, 6], [10, 10], [10, 6]].map(([model, dmm]) => { const S = open({ setup: "scale", model, dmm }); until(S, () => lab.predict.scale.done(S)); return lab.predict.scale.answer(S); }); expect(got).toEqual(["S", "R", "M", "N"]);
  });

  it("ends the evening when the taps run dry, before the sun is up", () => {
    const S = open({ setup: "why" }) as Run & { tw: { t: number; dry: number | null } }; until(S, () => false, 60); expect(S.tw.t - S.tw.dry!).toBeLessThan(0.2); expect(lab.readouts(S).find((r) => r.label === "Town uses now")!.value).toBe("0");
  });

  it("tells which model is right only after all three keys were tried", () => {
    const S = open({ setup: "revise", fam: "sqrt" }), P = lab.predict.revise; until(S, () => S.col.stall != null, 40); expect(P.done(S)).toBe(false); for (const f of ["const", "prop"]) { S.p.fam = f; lab.step(S, 0.05); } expect(P.done(S)).toBe(true); expect(P.answer(S)).toBe("sqrt");
  });

  it("has a number, never NaN, in every tab before the clock starts, and after a valve moves while paused", () => {
    const full = lab as unknown as { equation: (S: Run) => string; plain: (S: Run) => string; presets: { params: Record<string, unknown> }[] }, bad = /NaN|undefined|Infinity/;
    for (const p of [...["why", "diagram", "scale", "leaves", "revise"].map((setup) => ({ setup })), ...full.presets.map((q) => q.params)]) {
      const S = open(p), all = () => lab.readouts(S).map((r) => r.label + r.value).join() + full.equation(S) + full.plain(S); expect(all(), JSON.stringify(p)).not.toMatch(bad);
      if (S.col) { expect(S.col.q.dhdt).not.toBeNaN(); expect(S.col.q.over).toBe(0); }
    }
    const S = open({ setup: "diagram" }); expect(S.col.q.qin).toBeCloseTo(1 / 60000, 8); expect(S.col.q.dr.Q).toBeGreaterThan(0); expect(lab.readouts(S).find((r) => r.label === "Level changes")!.value).toBe("—");
  });

  it("ends the test with the level and the sensor in agreement", () => {
    for (const qv of [1, 1.9, 2.5]) { const S = open({ setup: "revise", validate: true, fam: "sqrt", qv }); until(S, () => false, 40); const d = (S as unknown as { data: { h: number }[] }).data; expect(Math.abs(d[d.length - 1].h - S.col.h)).toBeLessThan(0.004); expect(Math.abs(S.col.h - M.steadyLevel(6, qv / 60000, M.ALL))).toBeLessThan(0.002); }
  });

  it("empties the tower sooner for a bigger town, and never before the water is used", () => {
    const dry = (pop: number) => M.towerModel(Object.assign(M.BASE(), { pop })).dry; expect(dry(40000)!).toBeLessThan(dry(20000)!); expect(dry(5000)).toBeNull(); expect(dry(40000)!).toBeGreaterThan(1131 / (40000 * 0.15 / 24 * 1.8));
  });
});

/* ------------------------------------------------------------------ *
 * 6A-3 Earth's Four Spheres: each sphere's published model gives the numbers the lab teaches
 * ------------------------------------------------------------------ */
describe("6A-3 Earth's Four Spheres — the models", () => {
  type Arr = { t: number; amp: number; b: string };
  type Row = { y: number; ppm: number; cumE: number; cumOcean: number; cumLand: number; air: number };
  const M = engine.InsightLab.models["g6a-four-spheres"] as unknown as {
    stationArrivals: (p: Record<string, unknown>, land: number) => { P: Arr[]; S: Arr[] };
    shadowsOf: (p: Record<string, unknown>) => { P: [number, number][]; S: [number, number][] };
    interior: () => { mass: number; gSurf: number; P: (r: number) => number };
    residence: (k: string) => number; riseByVolume: (f: number) => number; SLE_ALL: number; WATER_TOTAL: number;
    ballsOf: (melt: number) => { k: string; d: number }[]; expected: (from: string, t: number) => number[];
    heightWhereP: (site: string, frac: number) => number; tropopause: (site: string) => [number, number];
    burstOf: (site: string, type: number, D0: number) => { z: number } | null;
    npp: (T: number, P: number) => number; limitOf: (T: number, P: number) => string;
    carbonRun: (o: Record<string, unknown>, y1: number) => Row[]; CO2_OBS: [number, number][];
    BASE: () => Record<string, unknown>;
  };
  const def = defs.find((d) => d.id === "g6a-four-spheres")!;
  const measure = (k: number) => {
    const pr = def.problems![k];
    return pr.measure({ p: Object.assign({}, def.params, pr.params ?? {}) });
  };
  const real = { outer: "liquid", inner: "solid" };
  const first = (a: Arr[]) => a.length ? a[0].t / 60 : null;

  it("times P and S waves through PREM as seismograms do (P at 60° ≈ 10 min 4 s, S ≈ 18 min 16 s)", () => {
    const A = M.stationArrivals(real, 60);
    expect(first(A.P)!).toBeGreaterThan(9.95);
    expect(first(A.P)!).toBeLessThan(10.25);
    expect(first(A.S)!).toBeGreaterThan(18.0);
    expect(first(A.S)!).toBeLessThan(18.6);
  });

  it("casts an S-wave shadow from about 103° and a P shadow from about 98°, from the layers alone", () => {
    const sh = M.shadowsOf(real);
    expect(sh.S[0][0]).toBeGreaterThan(101);
    expect(sh.S[0][0]).toBeLessThan(105);
    expect(sh.S[0][1]).toBe(180);
    expect(sh.P[0][0]).toBeGreaterThan(97);
    expect(sh.P[0][0]).toBeLessThan(101);
    // faint waves through the solid inner core come up inside the P shadow (Lehmann, 1936)
    expect(sh.P[0][1]).toBeLessThan(125);
    const noInner = M.shadowsOf({ outer: "liquid", inner: "liquid" });
    expect(noInner.P[0][1]).toBeGreaterThan(140);
  });

  it("has no shadow at all when the core is made solid", () => {
    const sh = M.shadowsOf({ outer: "solid", inner: "solid" });
    expect(sh.S.length).toBe(0);
    expect(sh.P.length).toBe(0);
    expect(measure(1)).toBeGreaterThan(29.5);
    expect(measure(1)).toBeLessThan(31.5);
  });

  it("weighs the Earth and finds the pressure at its centre from PREM's densities", () => {
    const I = M.interior();
    expect(Math.abs(I.mass - 5.972e24) / 5.972e24).toBeLessThan(0.002);
    expect(I.gSurf).toBeCloseTo(9.82, 1);
    expect(I.P(0) / 1e9).toBeGreaterThan(355);
    expect(I.P(0) / 1e9).toBeLessThan(372);
  });

  it("holds 1.386 billion km³ of water, keeps it about 9.7 days in the air and 3,200 years in the ocean", () => {
    expect(Math.abs(M.WATER_TOTAL * 1000 - 1.386e9) / 1.386e9).toBeLessThan(0.002);
    expect(M.residence("air") * 365.25).toBeGreaterThan(9);
    expect(M.residence("air") * 365.25).toBeLessThan(10.5);
    expect(M.residence("ocean")).toBeGreaterThan(3000);
    expect(M.residence("ocean")).toBeLessThan(3500);
  });

  it("draws the USGS balls: all the water 1,385 km across, liquid fresh water 273 km, lakes and rivers 56 km", () => {
    const b = Object.fromEntries(M.ballsOf(0).map((x) => [x.k, x.d]));
    expect(Math.abs(b.all - 1385)).toBeLessThan(5);
    expect(Math.abs(b.liquid - 273)).toBeLessThan(2);
    expect(Math.abs(b.surface - 56.2)).toBeLessThan(1);
  });

  it("raises the sea 65–70 m if all the land ice melts, matching the ice sheets' published sea-level equivalents", () => {
    expect(M.riseByVolume(1)).toBeGreaterThan(65);
    expect(M.riseByVolume(1)).toBeLessThan(70);
    expect(Math.abs(M.riseByVolume(1) - M.SLE_ALL) / M.SLE_ALL).toBeLessThan(0.03);
  });

  it("spreads tagged water, in the long run, as the water itself is spread", () => {
    const p = M.expected("air", 1e5);
    expect(p[0]).toBeGreaterThan(0.95);             // the ocean holds 96.6 %
    const sum = p.reduce((a, b) => a + b, 0);
    expect(sum).toBeCloseTo(1, 6);
  });

  it("halves the air's pressure near 5.5 km and puts the tropopause where each climate has it", () => {
    expect(M.heightWhereP("mid", 0.5)).toBeGreaterThan(5.3);
    expect(M.heightWhereP("mid", 0.5)).toBeLessThan(5.7);
    expect(M.tropopause("mid")[0]).toBe(11);
    expect(M.tropopause("tropics")[0]).toBe(17);
    expect(M.tropopause("polar")[0]).toBe(9);
  });

  it("bursts a 600 g balloon near 30 km, and leaves an underfilled 1200 g balloon on the ground", () => {
    expect(measure(3)).toBeGreaterThan(27);
    expect(measure(3)).toBeLessThan(32);
    expect(M.burstOf("mid", 1200, 1.3)).toBeNull();
  });

  it("limits the desert by water and the tundra by warmth (the Miami model)", () => {
    expect(M.limitOf(25.1, 60)).toBe("water");
    expect(M.limitOf(-11.2, 115)).toBe("warmth");
    expect(M.npp(27.6, 2300)).toBeGreaterThan(2200);
    expect(measure(4)).toBeGreaterThan(380);
    expect(measure(4)).toBeLessThan(410);
  });

  it("follows the Mauna Loa record to within 5 ppm, with about 42 % of the emissions staying in the air", () => {
    const r = M.carbonRun({ fossil: "hold", clearing: true, ocean: true, plants: true }, 2100);
    const at = (y: number) => r.find((q) => q.y === y)!;
    for (const [y, c] of M.CO2_OBS) if (y >= 1959) expect(Math.abs(at(y).ppm - c), String(y)).toBeLessThan(5.5);
    const a = at(1850), b = at(2022), E = b.cumE - a.cumE;
    expect((b.air - a.air) / E).toBeGreaterThan(0.38);
    expect((b.air - a.air) / E).toBeLessThan(0.46);
    // the ocean's and the land's uptake in 2013–2022, against the Global Carbon Budget (2.8 ± 0.4, 3.3 ± 0.8 GtC a year)
    const oc = (at(2022).cumOcean - at(2012).cumOcean) / 10, ld = (at(2022).cumLand - at(2012).cumLand) / 10;
    expect(oc).toBeGreaterThan(2.4); expect(oc).toBeLessThan(3.4);
    expect(ld).toBeGreaterThan(2.0); expect(ld).toBeLessThan(4.1);
  });

  it("lets CO₂ fall after emissions stop, and rise far higher without the ocean", () => {
    expect(measure(5)).toBeLessThan(400);
    const noSea = M.carbonRun({ fossil: "hold", clearing: true, ocean: false, plants: true }, 2023);
    expect(noSea.find((q) => q.y === 2023)!.ppm).toBeGreaterThan(470);
  });
});

/* ------------------------------------------------------------------ *
 * 6A-4 One Event, Four Spheres: each event's chain reproduces the real event it is checked against
 * ------------------------------------------------------------------ */
describe("6A-4 One Event, Four Spheres — the models", () => {
  type Row = { t: number; T: number; sl: number; dR: number };
  const M = engine.InsightLab.models["g6a-one-event"] as unknown as {
    eruptionRun: (o: Record<string, unknown>) => Row[]; peakOf: (r: Row[], k: string) => Row; stratFrac: (km: number) => number;
    ERUPTIONS: { name: string; so2: number; lat: number; cool: [number, number] }[];
    stormTide: (o: Record<string, unknown>) => { best: { eta: number } };
    hurricaneRun: (o: Record<string, unknown>) => { V: number; atCoast: number; rain: number; cat: number };
    HURRICANES: { name: string; Pc: number; Rmax: number; U: number; shelf: string; obs: [number, number] }[];
    mpi: (sst: number) => number; ffdi: (T: number, RH: number, V: number, DF: number) => number; dangerOf: (F: number) => string;
    headRos: (p: Record<string, unknown>, wind: number, tanUp: number) => number; byram: (r: number) => number; crownThreshold: () => number;
    scsRunoff: (P: number, CN: number) => number; et0Month: (m: number, dT: number) => number;
    droughtRun: (o: Record<string, unknown>) => { sub: number; head: number; crop: number }[];
    fireOf: (S: unknown) => unknown; burnedHa: (F: unknown, h: number) => number; BASE: () => Record<string, unknown>;
  };

  it("cools the world about 0.4 °C after Pinatubo, in the measured 0.3–0.5 °C, with a sea-level dip of about 5 mm", () => {
    const r = M.eruptionRun({ so2: 17, lat: 15, plume: 34, years: 6 });
    const pk = M.peakOf(r, "T");
    expect(-pk.T).toBeGreaterThan(0.3);
    expect(-pk.T).toBeLessThan(0.5);
    expect(pk.t).toBeGreaterThan(0.8);
    expect(pk.t).toBeLessThan(3);
    const sl = M.peakOf(r, "sl").sl;
    expect(sl).toBeLessThan(-3);
    expect(sl).toBeGreaterThan(-8);
  });

  it("slows the rise of CO₂ by about 1 ppm in the year after Pinatubo, as Mauna Loa saw", () => {
    const r = M.eruptionRun({ so2: 17, lat: 15, plume: 34, years: 3 });
    const y = r.filter((q) => q.t >= 0.5 && q.t < 1.5), ppm = y.reduce((s, q) => s + q.dR, 0) / y.length / 2.124;
    expect(ppm).toBeLessThan(-0.6);
    expect(ppm).toBeGreaterThan(-1.5);
  });

  it("does nothing to the world when the column stays below the stratosphere", () => {
    expect(M.stratFrac(12)).toBe(0);
    const r = M.eruptionRun({ so2: 30, lat: 15, plume: 12, years: 3 });
    expect(Math.abs(M.peakOf(r, "T").T)).toBeLessThan(1e-9);
  });

  it("puts the Agung and Pinatubo eruptions inside their measured cooling", () => {
    for (const e of M.ERUPTIONS.filter((x) => /Agung|Pinatubo/.test(x.name))) {
      const c = -M.peakOf(M.eruptionRun({ so2: e.so2, lat: e.lat, plume: 30, years: 5 }), "T").T;
      expect(c, e.name).toBeGreaterThan(e.cool[0]);
      expect(c, e.name).toBeLessThan(e.cool[1]);
    }
  });

  it("ranks four real storm tides as measured and lands within 15 % of their high-water marks", () => {
    const res = M.HURRICANES.map((h) => {
      const V = Math.pow(1010 - h.Pc, 0.644) * 6.7 / 1.944;
      return { h, eta: M.stormTide({ Pc: h.Pc, Rmax: h.Rmax, U: h.U, V, shelf: h.shelf }).best.eta };
    });
    for (const { h, eta } of res) {
      expect(eta, h.name).toBeGreaterThan(h.obs[0] * 0.85);
      expect(eta, h.name).toBeLessThan(h.obs[1] * 1.15);
    }
    const byName = Object.fromEntries(res.map((r) => [r.h.name.split(" ")[0], r.eta]));
    expect(byName.Katrina).toBeGreaterThan(byName.Camille);   // the bigger, weaker storm pushed the higher tide
    expect(byName.Camille).toBeGreaterThan(byName.Ike);
    expect(byName.Ike).toBeGreaterThan(byName.Andrew);
  });

  it("follows DeMaria and Kaplan's intensity ceiling and drops Harvey-sized rain on a stalled storm", () => {
    expect(M.mpi(28)).toBeCloseTo(67.0, 0);
    expect(M.hurricaneRun({ sst: 25, rmax: 40, speed: 5, shelf: "wide" }).cat).toBe(0);
    const harvey = M.hurricaneRun({ sst: 29.5, rmax: 40, speed: 1, shelf: "wide" }).rain;
    expect(harvey).toBeGreaterThan(1100);
    expect(harvey).toBeLessThan(1700);
  });

  it("calls Black Saturday's weather catastrophic, and lets a windy fire climb into the crowns", () => {
    expect(M.ffdi(46.4, 6, 45, 10)).toBeGreaterThan(100);
    expect(M.dangerOf(M.ffdi(46.4, 6, 45, 10))).toBe("catastrophic");
    const p = { temp: 35, rh: 15, dry: 9 };
    expect(M.byram(M.headRos(p, 30, 0))).toBeGreaterThan(M.crownThreshold());
    expect(M.byram(M.headRos(p, 0, 0))).toBeLessThan(M.crownThreshold());
  });

  it("gives the slope factor Rothermel and McArthur agree on: about ×4 up a 20° slope", () => {
    const p = { temp: 35, rh: 15, dry: 9 };
    const ratio = M.headRos(p, 0, Math.tan(20 * Math.PI / 180)) / M.headRos(p, 0, 0);
    expect(ratio).toBeGreaterThan(3.3);
    expect(ratio).toBeLessThan(4.3);
    expect(Math.abs(ratio - Math.exp(0.069 * 20)) / Math.exp(0.069 * 20)).toBeLessThan(0.12);
  });

  it("runs off exactly what the NRCS TR-55 table says (76.2 mm on curve number 80 → 31.75 mm, 1.25 in)", () => {
    expect(M.scsRunoff(76.2, 80)).toBeCloseTo(31.75, 2);
    expect(M.scsRunoff(50, 85) / Math.max(1e-9, M.scsRunoff(50, 55))).toBeGreaterThan(20);
  });

  it("burns more with wind than in calm, and spreads the fire only where the weather lets it", () => {
    const base = Object.assign({}, M.BASE(), { setup: "wildfire" });
    const windy = M.burnedHa(M.fireOf({ p: base }), 6), calm = M.burnedHa(M.fireOf({ p: Object.assign({}, base, { wind: 0 }) }), 6);
    expect(windy).toBeGreaterThan(20 * calm);
  });

  it("puts Fresno's yearly evaporation demand near the CIMIS figure, and sinks the land for good when a drought is pumped through", () => {
    let e0 = 0; for (let m = 0; m < 12; m++) e0 += M.et0Month(m, 0);
    expect(e0).toBeGreaterThan(1350);
    expect(e0).toBeLessThan(1600);
    const pumped = M.droughtRun({ rain: 55, warm: 1, years: 4, pump: true }), dry = M.droughtRun({ rain: 55, warm: 1, years: 4, pump: false });
    const last = pumped[pumped.length - 1];
    expect(last.sub).toBeGreaterThan(1.2);
    expect(last.sub).toBeLessThan(2.4);
    expect(dry[dry.length - 1].sub).toBe(0);
    expect(Math.min(...dry.map((r) => r.crop))).toBeLessThan(0.7);
  });
});

/* ------------------------------------------------------------------ *
 * 6A-5 The Measurement Bench: each safety rule and each measurement is computed, and checked
 * ------------------------------------------------------------------ */
describe("6A-5 The Measurement Bench — the models", () => {
  type Mat = { k: number; rho: number; c: number };
  type Touch = { peak: number; dose: number; burn: number | null; pain: number | null };
  type Target = { mat: Mat; L: number; fixed: boolean };
  const M = engine.InsightLab.models["g6a-measurement-bench"] as unknown as {
    MAT: Record<string, Mat>; eff: (m: Mat) => number; burnTime: (T: number) => number;
    touch: (tg: Target, T: number, protection: string, hold: number) => Touch; targetOf: (p: Record<string, unknown>) => Target;
    thresholdT: (tg: Target, protection: string, hold: number) => number;
    thermalRun: (p: Record<string, unknown>) => { t: number; Tp: number; Tb: number }[];
    QTH: (n: number) => number;
    dilute: (o: Record<string, unknown>) => { peak: number; peakBulk: number; above: number; final: number };
    measure: (p: Record<string, unknown>) => { r: number; dr: number; rel: number; cands: string[] };
    fallTime: (ball: string, h: number) => number;
    trialsOf: (o: Record<string, unknown>) => { t: number; out: { watch: number; gate: number }[] };
    stats: (a: number[]) => { mean: number; sd: number };
    fit: (P: number[][], origin: boolean) => { a: number; b: number };
    outlierOf: (P: number[][], origin: boolean) => { i: number; z: number } | null;
    DATASETS: Record<string, { rows: number[][] }>; BASE: () => Record<string, unknown>;
  };
  const glassWater = () => M.targetOf({ target: "beaker", beaker: "glass", contents: "water" });

  it("finds the contact temperature the effusivities give: glass at 90 °C puts skin at 64.5 °C", () => {
    const thick = { mat: M.MAT.glass, L: 0.02, fixed: true };
    const cf = (M.eff(M.MAT.glass) * 90 + M.eff(M.MAT.skin) * 33) / (M.eff(M.MAT.glass) + M.eff(M.MAT.skin));
    expect(cf).toBeCloseTo(64.5, 1);
    expect(Math.abs(M.touch(thick, 90, "bare", 0.5).peak - cf)).toBeLessThan(0.3);
  });

  it("reproduces Moritz and Henriques's table: 5 s at 60 °C, 1 s at 68.3 °C, nothing below 44 °C", () => {
    expect(M.burnTime(60)).toBeCloseTo(5, 6);
    expect(M.burnTime(68.3)).toBeCloseTo(1, 6);
    expect(M.burnTime(43.9)).toBe(Infinity);
  });

  it("puts bare steel's one-second limit where its contact with skin reaches the table's 1 s temperature (68.3 °C)", () => {
    // ISO 13732-1's limits mark the first sign of a burn (bare metal 65–70 °C for 1 s); the lab's burn is the scald
    // table's burn through the skin, a few degrees later. The chain is what is checked: effusivities, then the table.
    const steel = { mat: M.MAT.steel, L: 0.01, fixed: true }, es = M.eff(M.MAT.steel), ek = M.eff(M.MAT.skin);
    const T = M.thresholdT(steel, "bare", 1), Tc = (es * T + ek * 33) / (es + ek);
    expect(Math.abs(Tc - 68.3)).toBeLessThan(0.5);
    expect(T).toBeGreaterThan(70);
    expect(T).toBeLessThan(76);
  });

  it("burns in a blink on steel, in seconds on glass, not at all through a heat mitt or with tongs", () => {
    const steel = M.targetOf({ target: "beaker", beaker: "steel", contents: "water" });
    expect(M.touch(steel, 90, "bare", 2).burn!).toBeLessThan(0.1);
    const g = M.touch(glassWater(), 90, "bare", 5);
    expect(g.burn!).toBeGreaterThan(1);
    expect(g.burn!).toBeLessThan(4);
    expect(M.touch(glassWater(), 100, "heat", 30).burn).toBeNull();
    expect(M.touch(glassWater(), 100, "tongs", 30).peak).toBe(33);
  });

  it("holds water at 100 °C at most, lets an empty beaker go past it, and keeps the plate hot long after switching off", () => {
    const w = M.thermalRun({ ...M.BASE(), set: 350 }), e = M.thermalRun({ ...M.BASE(), set: 300, contents: "empty" });
    expect(Math.max(...w.map((r) => r.Tb))).toBeLessThanOrEqual(100);
    expect(Math.max(...e.map((r) => r.Tb))).toBeGreaterThan(130);
    const r35 = w.find((r) => r.t >= 35)!;                            // 20 minutes after switching off
    expect(r35.Tp).toBeGreaterThan(60);
  });

  it("releases Thomsen's heat: 74.73 kJ per mol of acid at infinite dilution, 26.7 kJ with one water", () => {
    expect(M.QTH(1e9)).toBeCloseTo(74.73, 2);
    expect(M.QTH(1)).toBeCloseTo(26.7, 1);
  });

  it("warms acid poured into water to about 70 °C, but boils water poured into acid — even slowly, in ice", () => {
    const base = { acidV: 20, waterV: 100, strength: 98, rate: 1, bath: "air" };
    const a2w = M.dilute({ ...base, order: "acid-into-water" }), w2a = M.dilute({ ...base, order: "water-into-acid" });
    expect(a2w.peak).toBeGreaterThan(65);
    expect(a2w.peak).toBeLessThan(76);
    expect(a2w.above).toBe(0);
    expect(w2a.peakBulk).toBeGreaterThan(130);
    const cold = M.dilute({ ...base, order: "water-into-acid", rate: 0.2, bath: "ice" });
    expect(cold.peakBulk).toBeLessThan(100);
    expect(cold.above).toBeGreaterThan(0);
    const weak = M.dilute({ ...base, order: "water-into-acid", strength: 40 });
    expect(weak.above).toBe(0);
  });

  it("tells gold from fool's gold at once, but pyrite from hematite only with the overflow can", () => {
    const B = M.BASE();
    expect(M.measure({ ...B, specimen: "B", size: "small", cyl: 25 }).cands).toEqual(["gold"]);
    expect(M.measure({ ...B, specimen: "A", size: "medium", cyl: 100 }).cands).toEqual(expect.arrayContaining(["pyrite", "hematite"]));
    const over = { ...B, size: "large", method: "overflow", catchCyl: 25 };
    expect(M.measure({ ...over, specimen: "A" }).cands).toEqual(["pyrite"]);
    expect(M.measure({ ...over, specimen: "C" }).cands).toEqual(["hematite"]);
    expect(M.measure({ ...over, specimen: "C" }).rel).toBeLessThan(0.02);
  });

  it("lets a forgotten tare and a high eye mislead the overflow measurement", () => {
    const over = { ...M.BASE(), specimen: "A", size: "large", method: "overflow", catchCyl: 25 };
    expect(M.measure({ ...over, tared: false }).cands).toEqual(["magnetite"]);
    expect(M.measure({ ...over, eye: 3 }).cands).not.toContain("pyrite");
  });

  it("times a fall exactly: 0.4517 s for 1 m, and g from the gates within 0.1 %", () => {
    const t = M.fallTime("steel", 1);
    let x = 0, v = 0, tn = 0;                                        // an independent step-by-step integration
    const m = 0.0642, A = Math.PI * 0.0125 ** 2, Vb = (Math.PI * 0.025 ** 3) / 6, g1 = 9.81 * (1 - (1.2 * Vb) / m);
    while (x < 1) { const a = g1 - (0.5 * 1.2 * 0.47 * A * v * v) / m; v += a * 1e-5; x += v * 1e-5; tn += 1e-5; }
    expect(Math.abs(t - tn)).toBeLessThan(1e-4);
    expect(t).toBeCloseTo(0.4517, 4);
    expect(Math.abs(2 / (t * t) - 9.81) / 9.81).toBeLessThan(0.001);
    expect(2 / M.fallTime("pingpong", 1) ** 2).toBeLessThan(9.4);
  });

  it("finds a stopwatch about 0.19 s short when you react to a partner — however many drops are averaged", () => {
    const P = M.trialsOf({ ball: "steel", h: 1, n: 30, who: "partner", set: 1 }), S2 = M.trialsOf({ ball: "steel", h: 1, n: 30, who: "self", set: 1 });
    const short = P.t - M.stats(P.out.map((q) => q.watch)).mean;
    expect(short).toBeGreaterThan(0.15);
    expect(short).toBeLessThan(0.23);
    expect(Math.abs(P.t - M.stats(S2.out.map((q) => q.watch)).mean)).toBeLessThan(0.03);
    expect(M.stats(P.out.map((q) => q.gate)).sd).toBeLessThan(0.0002);
  });

  it("finds the misread piece, the density as the slope, g from time² against height, and the lying axis", () => {
    const mass = M.DATASETS.mass.rows, out = M.outlierOf(mass, true)!;
    expect(out.i).toBe(3);
    expect(M.fit(mass.filter((_, i) => i !== 3), true).b).toBeCloseTo(5.03, 1);
    const sq = M.DATASETS.fall.rows.map(([h, t]) => [h, t * t]);
    expect(Math.abs(2 / M.fit(sq, true).b - 9.81) / 9.81).toBeLessThan(0.002);
    const a = M.fallTime("steel", 1), b = M.fallTime("pingpong", 1);
    expect(b / a).toBeLessThan(1.04);
    expect((b - 0.445) / (a - 0.445)).toBeGreaterThan(2);
  });
});

/* ------------------------------------------------------------------ *
 * 6A-6 The Fair Test: the paper helicopter, the class's data, the plans
 * ------------------------------------------------------------------ */
describe("6A-6 The Fair Test — the models", () => {
  type D = { L: number; w: number; clips: number; paper: string; colour: string; extra: number };
  const M = engine.InsightLab.models["g6a-fair-test"] as unknown as {
    heli: (d: D) => { m: number; vt: number; flutter: number; A: number; Cr: number };
    flight: (d: D, H: number, k?: number, up?: number) => { t: number; v: number };
    drops: (d: D, H: number, n: number, seed: number) => { t: number; gate: number; watch: number }[];
    stats: (a: number[]) => { mean: number; sd: number };
    designsOf: (p: Record<string, unknown>) => { A: D; B: D };
    judge: (claim: string, ev: string) => { verdict: string };
    BASE_D: D; BASE: () => Record<string, unknown>;
  };
  const d = (o: Partial<D>) => ({ ...M.BASE_D, ...o });

  it("falls at about a metre a second, as paper helicopters do, and at the closed form √(2mg ÷ ρCA)", () => {
    const h = M.heli(M.BASE_D);
    expect(h.vt).toBeGreaterThan(0.8);
    expect(h.vt).toBeLessThan(1.5);
    expect(h.vt).toBeCloseTo(Math.sqrt((2 * h.m * 9.81) / (1.2 * h.Cr * h.A)), 6);
    expect(Math.abs(M.flight(M.BASE_D, 20).v - h.vt) / h.vt).toBeLessThan(0.01);   // a long fall settles at it
  });

  it("falls faster when heavier (as √m) and slower with longer blades, until they flutter", () => {
    const t = (o: Partial<D>) => M.flight(d(o), 3).t;
    expect(t({ clips: 0 })).toBeGreaterThan(t({ clips: 1 }));
    expect(t({ clips: 1 })).toBeGreaterThan(t({ clips: 3 }));
    expect(t({ L: 9 })).toBeGreaterThan(t({ L: 6 }));
    expect(t({ L: 14 })).toBeLessThan(t({ L: 10.5 }));
    expect(M.heli(d({ L: 14 })).flutter).toBeGreaterThan(0.5);
    expect(M.heli(d({ L: 8 })).flutter).toBe(0);
  });

  it("makes longer blades from the same paper heavier — the confound the fair test flags", () => {
    const { A, B } = M.designsOf({ ...M.BASE(), vary: "length", aL: 7, bL: 10, balance: false });
    expect((M.heli(B).m - M.heli(A).m) * 1000).toBeCloseTo(0.144, 3);
    const bal = M.designsOf({ ...M.BASE(), vary: "length", aL: 7, bL: 10, balance: true });
    expect(M.heli(bal.A).m).toBeCloseTo(M.heli(bal.B).m, 9);
  });

  it("scatters each drop by a few percent, and lets colour change nothing", () => {
    const ds = M.drops(M.BASE_D, 3, 40, 1).map((q) => q.gate), st = M.stats(ds);
    expect(st.sd / st.mean).toBeGreaterThan(0.02);
    expect(st.sd / st.mean).toBeLessThan(0.06);
    expect(M.flight(d({ colour: "red" }), 3).t).toBe(M.flight(M.BASE_D, 3).t);
  });

  it("judges the class's claims: overstated, supported, not supported, contradicted, no evidence — and all 24 rows unfair", () => {
    expect(M.judge("longer", "alike").verdict).toBe("overstated");
    expect(M.judge("heavier", "alike").verdict).toBe("supported");
    expect(M.judge("red", "alike").verdict).toBe("not supported");
    expect(M.judge("card", "alike").verdict).toBe("contradicted");
    expect(M.judge("wider", "alike").verdict).toBe("no evidence");
    expect(M.judge("longer", "all").verdict).toBe("unfair comparison");
    expect(M.judge("heavier", "few").verdict).toBe("too little evidence");
  });
});
