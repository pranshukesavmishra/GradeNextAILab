import { describe, expect, it } from "vitest";
import { engine } from "./engine";

type P = Record<string, unknown>;

describe("8A-1 The Motion Track — the models", () => {
  type Rv = { s: number; x: number; y: number; h: number; v: number; stop: string | null; out: boolean; disp: number; t: number };
  type End = { s: number; disp: number; stop: string; t: number };
  type Road = { P: number[][]; len: number; steep: number; worst: number; at: (s: number) => { x: number; y: number; h: number } };
  type Lift = { t: number; z: number; v: number; a: number; stop: string | null; bump: number; lost: number; max: number; lag: number };
  type Ball = { t: number; x: number; z: number; X: number; Xt: number; vt: number; vx: number; vz: number; out: string | null; done: boolean };
  type Van = { t: number; you: { s: number; v: number; leg: string; t1: number | null }; ghost: { s: number; t1: number | null } };
  type Fall = { y: number; v: number; a: number; land: boolean; tl: number; vl: number; sec: number[] };
  type Drop = { t: number; l: Fall; r: Fall; gate: { l: number | null; r: number | null } };
  type Car = { x: number; v: number; a: number; phase: string; hitV: number | null; x1: number; t1: number };
  type Cars = { t: number; tree: number; start: number; a: Car; b: Car };
  type Block = { t0: number; v0: number; sign: number; share: number };
  const M = engine.InsightLab.models["g8a-motion-track"] as unknown as {
    MPH: number; PEGS: P; LIFT: { top: number }; POP: Record<string, number>; BRAKE: { light: Record<string, number> };
    marsZ: (x: number, y: number) => number; marsSlope: (x: number, y: number) => number; roadA: (p: P) => Road; roadB: () => Road;
    roverStart: (p: P) => { t: number; a: Rv; b: Rv }; roverStep: (R: { t: number; a: Rv; b: Rv }, p: P, dt: number) => { t: number; a: Rv; b: Rv }; roverEnd: (p: P) => { a: End; b: End };
    liftStart: (p: P) => Lift; liftStep: (L: Lift, p: P, dt: number) => Lift; legEnd: (p: P, k: number) => number; legTrue: (p: P, k: number) => number; slopes: (p: P) => number[]; legMark: (H: number[][], k: number) => { t0: number; t1: number; z0: number; z1: number; v: number; held: boolean; stop: string };
    areaV: (p: P, t: number) => number; areaZ: (p: P, t: number) => number; areaStart: (p: P) => Lift; areaStep: (L: Lift, p: P, dt: number) => Lift;
    areaEnd: (p: P) => { z: number; v: number; max: number; bump: number; lost: number; over: boolean; moving: boolean; ok: boolean }; blocks: (p: P) => Block[];
    popStart: (p: P) => Ball; popStep: (B: Ball, p: P, dt: number) => Ball; popEnd: (p: P) => { out: string; t: number; x: number; X: number; top: number };
    legs: (p: P) => { up: number; rest: number; down: number }; passTime: (p: P) => number; passAvg: (p: P) => number; passStart: (p: P) => Van; passStep: (S: Van, p: P, dt: number) => Van; downFor: (p: P, avg: number) => number;
    dropStart: (p: P) => Drop; dropStep: (D: Drop, p: P, dt: number) => Drop; dropEnd: (p: P) => Drop; gained: (p: P, who: string, n: number) => number | null; speedAt: (p: P, who: string, y: number) => number;
    stopping: (mph: number, react: number, road: string) => { think: number; brake: number; total: number }; fastest: (p: P) => number;
    brakeStart: (p: P) => Cars; brakeStep: (C: Cars, p: P, dt: number) => Cars; brakePress: (C: Cars, p: P) => Cars; brakeEnd: (p: P) => { tree: number; a: Car; b: Car };
    brakeOptions: (p: P) => { same: number; double: number; four: number; react: number };
    ANSWER: (p: P, which: string) => string;
  };
  const rover = { ...M?.PEGS, rv: 4.2, sun: 2, trip: "one" };
  const prog = { mode: "prog", v1: 4, v2: 1.5, v3: -5, hand: 0 };
  const pop = { vt: 20, pop: 4, along: 0, drv: 0 };
  const pass = { up: 5, rest: 0, down: 15, ghost: 10 };
  const area = { c0: 0, c1: 4, c2: 4, c3: 0, deck: 120 };
  const drop = { air: 100, place: "earth", objL: "bowling", objR: "shuttle", gate: 66 };
  const brake = { mph: 40, react: 0.67, road: "dry", lights: "low", tree: 60 };
  const thru = { a1x: 25, a1y: 0, a2x: 50, a2y: 0, a3x: 75, a3y: 0 };             // straight over the crater
  const finite = (o: unknown): boolean => typeof o === "number" ? !Number.isNaN(o) : o && typeof o === "object" ? Object.values(o).every(finite) : true;

  it("lays 190 m and 130 m of road to a rock 100 m away; the crater has a rim, a floor and walls no rover may take", () => {
    const A = M.roadA(rover), B = M.roadB(), E = M.roverEnd(rover);
    expect(A.len).toBeCloseTo(190, 0); expect(B.len).toBeCloseTo(130, 0);
    expect(A.worst).toBeLessThan(12); expect(B.worst).toBeLessThan(20);
    for (const e of [E.a, E.b]) { expect(e.stop).toBe("park"); expect(e.disp).toBeCloseTo(100, 6); expect(e.s).toBeGreaterThan(e.disp); }
    expect(Math.max(...A.P.map((q) => Math.hypot(q[0], q[1])))).toBeLessThan(100.01);  // so a rover caught by sunset has always the smaller displacement
    expect(E.a.t / 60).toBeCloseTo(75.4, 0);                                        // the sheet's 75 minutes
    for (const r of [A, B]) for (let i = 1; i < r.P.length; i++) {                  // evenly set down, and the marks are as far apart as the odometer says
      const d = Math.hypot(r.P[i][0] - r.P[i - 1][0], r.P[i][1] - r.P[i - 1][1]), s = r.P[i][2] - r.P[i - 1][2];
      expect(s).toBeCloseTo(0.5, 1); expect(d).toBeLessThanOrEqual(s + 1e-9); expect(d).toBeGreaterThan(s * 0.98);
    }
    expect(M.marsZ(50, 0)).toBeLessThan(-6); expect(M.marsZ(50, 0)).toBeGreaterThan(-8);
    let wall = 0, sand = 0;
    for (let x = -40; x <= 140; x += 2) for (let y = -110; y <= 110; y += 2) {
      const r = Math.hypot(x - 50, y), a = M.marsSlope(x, y);
      expect(Number.isFinite(M.marsZ(x, y))).toBe(true);
      if (r < 29) wall = Math.max(wall, a); else expect(a).toBeLessThan(25);
      if (r > 45) sand = Math.max(sand, a);
    }
    expect(wall).toBeGreaterThan(35); expect(sand).toBeLessThan(12);
  });

  it("stops the rover at sunset, on the crater wall, or never lets it start; home again means no displacement", () => {
    const wall = M.roverEnd({ ...rover, ...thru });
    expect(wall.a.stop).toBe("slope"); expect(wall.a.disp).toBeGreaterThan(20); expect(wall.a.disp).toBeLessThan(35); expect(wall.b.stop).toBe("park");
    const dark = M.roverEnd({ ...rover, sun: 1 });
    expect(dark.a.stop).toBe("sunset"); expect(dark.a.s).toBeCloseTo(151.2, 6); expect(dark.b.stop).toBe("park");
    const still = M.roverEnd({ ...rover, rv: 0 });
    expect(still.a).toMatchObject({ s: 0, disp: 0, stop: "still" });
    const home = M.roverEnd({ ...rover, trip: "back", sun: 3 });
    expect(home.a.s).toBeCloseTo(380, 0); expect(home.a.disp).toBeCloseTo(0, 6); expect(home.b.disp).toBeCloseTo(0, 6);
    expect(M.roverEnd({ ...rover, trip: "back", sun: 2 }).a.stop).toBe("sunset");  // two hours is too short for A to get home
    expect(4.2 / 100 * 3 * 3600).toBeGreaterThan(411.7);                              // the longest day's drive on Mars (JPL PIA26645) fits a 3 h drive at top speed
  });

  it("drives the same road whatever the step, the speed steady while the heading swings, the odometer never below the displacement", () => {
    for (const o of [{}, thru, { trip: "back", sun: 3 }, { rv: 0.5, sun: 0.5 }, { a1x: -40, a1y: -110, a2x: 140, a2y: 110, a3x: -40, a3y: 110 }, { a1x: 0, a1y: 0, a2x: 0, a2y: 0, a3x: 100, a3y: 0 }]) {
      const p = { ...rover, ...o }, R = M.roverStart(p), E = M.roverEnd(p), hs: number[] = [];
      for (let i = 0; i < 4000; i++) {
        M.roverStep(R, p, 3.7);
        for (const q of [R.a, R.b]) { expect(q.s).toBeGreaterThanOrEqual(q.disp - 1e-6); if (!q.stop) expect(q.v).toBe(p.rv / 100); }
        if (!R.a.stop) hs.push(R.a.h);
      }
      expect(finite(R)).toBe(true);
      for (const k of ["a", "b"] as const) { expect(R[k].s).toBeCloseTo(E[k].s, 6); expect(R[k].t).toBeCloseTo(E[k].t, 5); expect(R[k].stop).toBe(E[k].stop); }
      if (o && !Object.keys(o).length) expect(Math.max(...hs) - Math.min(...hs)).toBeGreaterThan(1.5);
    }
  });

  it("passes the two points that problem 3 names: 28 m at 9 s and 76 m at 21 s", () => {
    for (const [t, z] of [[9, 28], [21, 76]]) expect(M.liftStep(M.liftStart(prog), { ...prog, v1: 4, v2: 0, v3: -3 }, t).z).toBeCloseTo(z, 0);
  });

  it("writes on each leg the slope of the line where it is measured, and on a level leg that it stands still", () => {
    const run = (v1: number, v2: number, v3: number) => { const p = { mode: "prog", v1, v2, v3 }, L = M.liftStart(p), H = [[0, 0, 0]]; for (let i = 1; i <= 620; i++) { M.liftStep(L, p, 0.15); H.push([L.t, (L as unknown as { z: number }).z, (L as unknown as { v: number }).v]); } return H; };
    for (const plan of [[4, 1.5, -5], [5, 0, -3], [4, 0, -4], [4, 0, -3], [3, -5, 2], [2, 0, 0], [0.5, 0, 0], [0, 0, 0], [5, 1, -5]]) { const H = run(plan[0], plan[1], plan[2]); [0, 1, 2].forEach((k) => { const m = M.legMark(H, k); expect(m.v, `${plan} leg ${k + 1}`).toBeCloseTo(plan[k], 1); if (m.stop) return; expect(m.v, `${plan} leg ${k + 1}`).toBeCloseTo(plan[k], 2); expect(m.t1 - m.t0).toBeCloseTo(12, 6); expect(m.held).toBe(plan[k] === 0); }); }
    const top = M.legMark(run(5, 5, 5), 2); expect(top.v).toBeCloseTo(5, 1); expect(top.stop).toBe("top"); expect(top.t1 - top.t0).toBeLessThan(8); expect(top.z1).toBeLessThan(326);
    const pit = M.legMark(run(0, -3, 2), 1); expect(pit.v).toBe(0); expect(pit.held).toBe(true); expect(pit.stop).toBe("pit");
  });

  it("runs the lift's three legs at their own slopes; the gentle start moves the end by less than 13 m", () => {
    expect([1, 2, 3].map((k) => M.legEnd(prog, k))).toEqual([120, 165, 15]);
    M.slopes(prog).forEach((s, i) => expect(s).toBeCloseTo([4, 1.5, -5][i], 6));
    expect(M.legTrue(prog, 1)).toBeCloseTo(120 - 8 - 2.5 ** 2 / 8, 1);                // the start from rest costs v²/2 = 8 m; a join costs its own leg Δv²/8
    expect(M.legTrue(prog, 2)).toBeCloseTo(165 - 8 - 6.5 ** 2 / 8, 1);
    for (const v1 of [-5, -2, 0, 2, 5]) for (const v2 of [-5, 0, 3, 5]) for (const v3 of [-5, 0, 5]) {
      const p = { ...prog, v1, v2, v3 }, L = M.liftStart(p), K = M.liftStart(p);
      let v = 0, lo = 0, hi = 0, fast = 0, jerk = 0;
      for (let i = 0; i < 440; i++) {
        M.liftStep(L, p, 0.25);
        if (!(L.z >= lo)) lo = L.z; if (!(L.z <= hi)) hi = L.z; if (!(Math.abs(L.v) <= fast)) fast = Math.abs(L.v);
        if (!(Math.abs(L.v - v) <= jerk)) jerk = Math.abs(L.v - v); v = L.v;                  // never more than 1 m/s each second (the last centimetres into a station are a dead stop from under 5 cm/s)
      }
      expect(lo).toBeGreaterThanOrEqual(0); expect(hi).toBeLessThanOrEqual(326); expect(fast).toBeLessThanOrEqual(5); expect(jerk).toBeLessThan(0.25 + 0.05);
      for (let i = 0; i < 6600; i++) M.liftStep(K, p, 1 / 60);
      expect(Math.abs(K.z - L.z)).toBeLessThan(0.15); expect(L.bump).toBe(0); expect(L.v).toBe(0);
      expect(Math.abs(M.legTrue(p, 1) - M.legEnd(p, 1))).toBeLessThanOrEqual(25.01);        // worst case, +5 then −5: 12.5 m at the start, 12.5 m at the join
      if (v1 >= 2 && v2 >= 0 && v3 === 0) expect(M.legEnd(p, 3) - M.legTrue(p, 3)).toBeLessThanOrEqual(12.6);       // the join gives its metres back
    }
  });

  it("follows a hand, lags when it asks for more than 5 m/s, and crosses 326 m in about the lift's real 66 s", () => {
    const p = { ...prog, mode: "hand", hand: 326 }, L = M.liftStart(p);
    M.liftStep(L, p, 20);
    expect(L.v).toBeCloseTo(5, 6); expect(L.lag).toBeGreaterThan(200);
    let t = 20; while (L.z < 325 && t < 200) { M.liftStep(L, p, 0.1); t += 0.1; }
    expect(t).toBeGreaterThan(326 / 5); expect(t).toBeLessThan(75);
    M.liftStep(L, p, 10); expect(L.z).toBe(326); expect(L.stop).toBe("top");
    M.liftStep(L, { ...p, hand: 100 }, 80); expect(L.z).toBeCloseTo(100, 1); expect(Math.abs(L.v)).toBeLessThan(0.02);
    M.liftStep(L, { ...p, hand: 0 }, 60); expect(L.z).toBe(0); expect(L.stop).toBe("pit");
  });

  it("makes the area under the velocity line the height of the lift: 160 m at the opening, 120 m from 0, 3, 3, 0", () => {
    expect(M.areaEnd(area).z).toBeCloseTo(160, 9); expect(M.areaEnd(area).over).toBe(true);
    expect(M.areaEnd({ ...area, c1: 3, c2: 3 })).toMatchObject({ ok: true, z: 120 });
    expect(M.areaZ({ ...area, c0: 5, c1: 5, c2: 5 }, 40)).toBeCloseTo(200, 9);        // 5 m/s for 40 s
    expect(M.areaZ(area, 20)).toBeCloseTo(40, 9);                                     // half of 4 × 20
    const cs = [-5, -1.5, 0, 2, 5];
    for (const c0 of cs) for (const c1 of cs) for (const c2 of cs) for (const c3 of cs) {
      const p = { ...area, c0, c1, c2, c3 }, B = M.blocks(p), E = M.areaEnd(p), L = M.areaStart(p);
      expect(B.reduce((s, b) => s + b.sign * b.share * 10, 0)).toBeCloseTo(M.areaZ(p, 60), 8);
      for (const b of B) { expect(b.share).toBeGreaterThan(0); expect(b.share).toBeLessThanOrEqual(1 + 1e-12); }
      let lo = 0, hi = 0;                                                               // every step is watched, and asserted once a run: 340,000 expects took five seconds
      for (let i = 0; i < 270; i++) { M.areaStep(L, p, 0.23); if (!(L.z >= lo)) lo = L.z; if (!(L.z <= hi)) hi = L.z; }
      expect(lo).toBeGreaterThanOrEqual(0); expect(hi).toBeLessThanOrEqual(326);
      expect(L.z).toBeCloseTo(E.z, 6); expect(L.lost).toBeCloseTo(E.lost, 6); expect(L.bump).toBeCloseTo(E.bump, 5);
      expect(E.z).toBeCloseTo(M.areaZ(p, 60) + E.lost, 6);                              // height = area + what the pit refused
      expect(E.bump).toBeLessThanOrEqual(5); expect(finite(E)).toBe(true);
    }
    const pit = M.areaEnd({ ...area, c1: 2, c2: -4, c3: -4 });
    expect(pit.z).toBe(0); expect(pit.bump).toBeCloseTo(4, 6);
    expect(M.areaEnd({ ...area, c1: 0, c2: 0 }).z).toBe(0);
    expect(M.areaEnd({ ...area, c2: -4 })).toMatchObject({ bump: 0, moving: false }); expect(M.areaEnd({ ...area, c2: -4 }).z).toBeCloseTo(0, 6);   // up and back home, gently
  });

  it("drops the ball in the cup of a steady train: 0.8 m high, 0.8 s, an arch 16 m long at 20 m/s and 68 m at 83", () => {
    const e = M.popEnd(pop);
    expect(e.out).toBe("cup"); expect(e.top).toBeCloseTo(0.8, 1); expect(e.t).toBeCloseTo(2 * 4 / 9.8, 4); expect(e.X).toBeCloseTo(16.33, 1); expect(e.x).toBeCloseTo(0, 9);
    expect(M.popEnd({ ...pop, vt: 83 }).X).toBeCloseTo(67.8, 1);
    for (const vt of [0, 7, 83]) for (const up of [2, 3, 4, 4.8]) expect(M.popEnd({ ...pop, vt, pop: up }).out).toBe("cup");
    expect(M.popEnd({ ...pop, pop: 5 }).out).toBe("ceiling"); expect(M.popEnd({ ...pop, pop: 5 }).top).toBe(1.2);
    for (const up of [2, 3, 4, 4.8]) for (const vt of [5, 20, 83]) {
      expect(M.popEnd({ ...pop, pop: up, vt, drv: 0.7 }).out).toBe("behind"); expect(M.popEnd({ ...pop, pop: up, vt, drv: -0.7 }).out).toBe("front");
      expect(M.popEnd({ ...pop, pop: up, vt, along: 1 }).out).toBe("front"); expect(M.popEnd({ ...pop, pop: up, vt, along: -1 }).out).toBe("behind");
    }
    for (const along of [-15, 15]) expect(M.popEnd({ ...pop, along }).out).toBe("wall");
    expect(M.popEnd({ ...pop, vt: 0, drv: -0.7 }).out).toBe("cup");                    // a parked train cannot slow down
    const c = M.popStart({ ...pop, vt: 15, along: -15 });                             // cancelled: from the platform it goes straight up and down
    for (let i = 0; i < 70; i++) { M.popStep(c, { ...pop, vt: 15, along: -15 }, 0.01); expect(c.X).toBeCloseTo(0, 9); }
    for (const o of [{}, { drv: 0.7 }, { drv: -0.7, vt: 0.3 }, { along: 15 }, { along: 6, pop: 5 }]) {
      const p = { ...pop, ...o }, a = M.popStart(p), b = M.popStart(p);
      for (let i = 0; i < 8; i++) M.popStep(a, p, 0.25);
      for (let i = 0; i < 2000; i++) { M.popStep(b, p, 0.001); expect(b.vt).toBeGreaterThanOrEqual(0); expect(b.z).toBeLessThanOrEqual(1.2); expect(b.X - b.Xt).toBeCloseTo(b.x, 9); }
      expect(a.out).toBe(b.out); expect(a.done).toBe(true); expect(Math.abs(a.x - b.x)).toBeLessThan(0.01); expect(finite(a)).toBe(true);
    }
  });

  it("averages a pass by the clock: 7.5 m/s for 5 up and 15 down, 6.7 with a rest, and never 10", () => {
    expect(M.passAvg(pass)).toBeCloseTo(7.5, 9); expect(M.legs(pass).up).toBe(100); expect(M.legs(pass).down).toBeCloseTo(33.3, 1);
    expect(M.passAvg({ ...pass, up: 10, down: 10, rest: 50 })).toBeCloseTo(6.67, 2);
    expect(M.downFor(pass, 10)).toBe(Infinity); expect(M.downFor(pass, 7.5)).toBeCloseTo(15, 9);
    expect(M.passTime({ ...pass, up: 15, down: 5 })).toBeCloseTo(M.passTime(pass), 9);
    for (const o of [{ up: 0 }, { down: 0 }, { up: 0, down: 0 }]) { expect(M.passTime({ ...pass, ...o })).toBe(Infinity); expect(M.passAvg({ ...pass, ...o })).toBe(0); }
    for (const o of [{}, { up: 0 }, { down: 0 }, { rest: 120, up: 20, down: 25 }, { ghost: 1 }, { ghost: 25, up: 0.5 }]) for (const dt of [0.25, 0.017, 2000]) {
      const p = { ...pass, ...o }, S = M.passStart(p), T = M.passTime(p);
      for (let t = 0; t < 1500; t += dt) { M.passStep(S, p, dt); if (dt > 0.1) expect(finite(S)).toBe(true); }
      if (T < 1400) { expect(S.you.t1).toBeCloseTo(T, 5); expect(S.you.s).toBe(1000); } else { expect(S.you.t1).toBeNull(); expect(S.you.s).toBeLessThanOrEqual(500); }
      expect(S.ghost.t1).toBeCloseTo(1000 / p.ghost, 5);
    }
  });

  it("falls NASA Glenn's 132 m in 5.18 s with no air, every second gaining the same 9.8 m/s", () => {
    const v = { ...drop, air: 0 }, E = M.dropEnd(v);
    expect(Math.abs(E.l.tl / 5.18 - 1)).toBeLessThan(0.005); expect(E.l.vl).toBeCloseTo(50.9, 1); expect(E.r.tl).toBe(E.l.tl);
    for (let n = 1; n <= 5; n++) expect(M.gained(v, "r", n)).toBeCloseTo(9.8, 9);
    expect(M.gained(v, "r", 6)).toBeNull();
    const moon = { ...drop, place: "moon" };
    expect(M.dropEnd(moon).r.tl).toBeCloseTo(12.85, 1); expect(M.gained(moon, "r", 7)).toBeCloseTo(1.6, 9);       // the air slider counts for nothing there
    expect(M.dropEnd({ ...drop, place: "mars" }).l.tl).toBeCloseTo(Math.sqrt(264 / 3.7), 4);
  });

  it("gives the shuttlecock steps of 6.1, 0.7 and 0.04 m/s, a top speed of 6.8, and 99 % of it after 1.84 s and 9.2 m (Peastrel 1980)", () => {
    expect(M.gained(drop, "r", 1)).toBeCloseTo(6.1, 1); expect(M.gained(drop, "r", 2)).toBeCloseTo(0.7, 1); expect(M.gained(drop, "r", 3)).toBeCloseTo(0.04, 2);
    const D = M.dropStart(drop); while (D.r.v < 0.99 * 6.8) M.dropStep(D, drop, 0.01);
    expect(D.t).toBeCloseTo(1.84, 1); expect(D.r.y).toBeCloseTo(9.2, 0);
    M.dropStep(D, drop, 10); expect(D.r.a).toBeLessThan(1e-6); expect(D.r.v).toBeCloseTo(6.8, 6);
    expect(M.speedAt({ ...drop, air: 0 }, "l", 44.1)).toBeCloseTo(29.4, 2);
  });

  it("falls the same whatever the step; more air is never faster; every gate reads", () => {
    for (const objR of ["bowling", "tennis", "shuttle"]) {
      let last = 0;
      for (const air of [0, 1, 50, 100]) for (const gate of [1, 131]) {
        const p = { ...drop, objR, air, gate }, E = M.dropEnd(p), D = M.dropStart(p);
        for (let i = 0; i < 1300; i++) M.dropStep(D, p, 1 / 60);
        expect(D.r.tl).toBeCloseTo(E.r.tl, 4); expect(D.r.vl).toBeCloseTo(E.r.vl, 3); expect(D.gate.r).toBeCloseTo(E.gate.r as number, 3); expect(D.r.sec.length).toBe(E.r.sec.length);
        expect(E.r.tl).toBeGreaterThanOrEqual(last - 1e-6); last = E.r.tl; expect(finite(D)).toBe(true); expect(D.r.a).toBe(0);
        for (let n = 2; n < E.r.sec.length; n++) { const g = M.gained(p, "r", n) as number; expect(g).toBeGreaterThan(-1e-9); expect(g).toBeLessThanOrEqual((M.gained(p, "r", n - 1) as number) + 1e-9); }
      }
    }
  });

  it("reproduces all six rows of the Highway Code's table (rule 126, gov.uk) within a metre", () => {
    const rows = [[20, 6, 6, 12], [30, 9, 14, 23], [40, 12, 24, 36], [50, 15, 38, 53], [60, 18, 55, 73], [70, 21, 75, 96]];
    for (const [mph, think, stop, all] of rows) {
      const s = M.stopping(mph, 0.67, "dry");
      expect(Math.abs(s.think - think)).toBeLessThan(0.5); expect(Math.abs(s.brake - stop)).toBeLessThan(0.5); expect(Math.abs(s.total - all)).toBeLessThan(0.5);
    }
    expect(M.stopping(40, 1, "dry").brake / M.stopping(20, 1, "dry").brake).toBeCloseTo(4, 9); expect(M.stopping(60, 1, "dry").brake / M.stopping(20, 1, "dry").brake).toBeCloseTo(9, 9);
    expect(M.stopping(40, 1, "wet").brake / M.stopping(40, 1, "dry").brake).toBeCloseTo(2, 9); expect(M.stopping(40, 1, "ice").brake / M.stopping(40, 1, "dry").brake).toBeCloseTo(10, 9);
    expect(M.BRAKE.light.low).toBeCloseTo(100 * 0.3048, -0.5); expect(M.BRAKE.light.high).toBeCloseTo(350 * 0.3048, 0);
    expect(M.fastest(brake)).toBeCloseTo(35.6, 1); expect(M.stopping(M.fastest(brake), 0.67, "dry").total).toBeCloseTo(30, 6);
  });

  it("stops the car where the sum says, or writes the speed of the crash on the tree, at any step and any setting", () => {
    const E = M.brakeEnd(brake);
    expect(E.a.phase).toBe("stop"); expect(E.a.x).toBeCloseTo(12.09, 1);
    expect(E.b.phase).toBe("hit"); expect((E.b.hitV as number) / M.MPH).toBeCloseTo(20.5, 1);       // 40 mph on low lights: still 20 mph at the tree
    expect(M.brakeEnd({ ...brake, lights: "high" }).b).toMatchObject({ phase: "stop" });
    for (const mph of [30, 70]) for (const react of [0.4, 2.5]) for (const road of ["dry", "wet", "ice"]) for (const lights of ["low", "high"]) for (const tree of [20, 60, 150]) {
      const p = { ...brake, mph, react, road, lights, tree }, e = M.brakeEnd(p), C = M.brakeStart(p), s = M.stopping(mph, react, road), d = Math.min(tree, M.BRAKE.light[lights]);
      let x = C.b.x; expect(C.start).toBe(d - tree);
      for (let i = 0; i < 1200; i++) { M.brakeStep(C, p, 0.13); expect(C.b.x).toBeGreaterThanOrEqual(x); x = C.b.x; expect(C.b.v).toBeGreaterThanOrEqual(0); }
      expect(e.b.phase).toBe(s.total > d ? "hit" : "stop"); expect(e.b.x).toBeCloseTo(Math.min(s.total, d), 6);
      expect(C.b.phase).toBe(e.b.phase); expect(C.b.x).toBeCloseTo(e.b.x, 6); expect(C.b.t1).toBeCloseTo(e.b.t1, 5); expect(finite(C)).toBe(true);
      if (e.b.phase === "hit") { expect(e.b.hitV as number).toBeGreaterThan(0); expect(e.b.hitV as number).toBeLessThanOrEqual(mph * M.MPH + 1e-9); if (s.think < d) expect((e.b.hitV as number) ** 2).toBeCloseTo((mph * M.MPH) ** 2 * (1 - (d - s.think) / s.brake), 5); }
    }
    const far = { ...brake, tree: 150 }, C = M.brakePress(M.brakeStart(far), far); M.brakeStep(C, far, 100);
    expect(C.b.phase).toBe("stop"); expect(C.b.x - C.start).toBeCloseTo(36.39, 1);                                        // the pedal pressed at the start, in the dark
  });

  it("answers every prediction from the state, not from the preset", () => {
    const ask = (which: string, base: P, table: [P, string][]) => { for (const [o, a] of table) expect(M.ANSWER({ ...base, ...o }, which), which + JSON.stringify(o)).toBe(a); };
    ask("rover", rover, [[{}, "same"], [{ trip: "back", sun: 3 }, "zero"], [{ sun: 1 }, "B"], [{ sun: 1.2 }, "B"], [thru, "B"], [{ rv: 0 }, "zero"], [{ trip: "back", sun: 2 }, "A"]]);
    ask("ribbon", prog, [[{}, "l3"], [{ v1: 5, v3: -5 }, "tie"], [{ v1: 0, v2: 0, v3: 0 }, "tie"], [{ v1: -5, v3: 2 }, "l3"], [{ v1: 1, v2: 4, v3: -2 }, "l2"], [{ v1: 4.5, v3: -2 }, "l1"]]);
    ask("frames", pop, [[{}, "cup"], [{ drv: 0.7 }, "behind"], [{ drv: -0.7 }, "front"], [{ pop: 5 }, "hits"], [{ along: -15 }, "hits"], [{ vt: 0 }, "cup"], [{ vt: 0, drv: -0.7 }, "cup"], [{ along: 3 }, "front"]]);
    ask("pass", pass, [[{}, "ghost"], [{ ghost: 7.5 }, "tie"], [{ ghost: 5 }, "you"], [{ up: 10, down: 10 }, "tie"], [{ up: 0, ghost: 1 }, "ghost"], [{ down: 0 }, "ghost"], [{ up: 20, down: 25 }, "you"]]);
    ask("area", area, [[{}, "up"], [{ c3: -4 }, "turn"], [{ c2: -2, c3: -2 }, "down"], [{ c2: 0, c3: 0 }, "still"], [{ c1: -5, c2: -5, c3: -5 }, "still"], [{ c3: 5 }, "up"], [{ c0: 5, c1: 5, c2: 0, c3: -5 }, "down"]]);
    ask("drop", drop, [[{}, "none"], [{ air: 0 }, "same"], [{ objR: "tennis" }, "less"], [{ objR: "bowling" }, "less"], [{ place: "moon" }, "same"], [{ place: "mars" }, "same"], [{ air: 50 }, "none"]]);
    for (const mph of [30, 40, 55, 70]) for (const road of ["dry", "wet", "ice"]) {
      const p = { ...brake, mph, road, react: 2.5 }, o = M.brakeOptions(p);
      expect(o.four).toBeCloseTo(M.stopping(mph, 2.5, road).brake, 9);
      expect(o.same).toBeLessThan(o.double); expect(o.double).toBeLessThan(o.four);
    }
    ask("brake", { ...brake, react: 0.67, mph: 40, road: "dry" }, [[{ lights: "low", tree: 80 }, "A"], [{ lights: "low", tree: 80, mph: 35 }, "both"], [{ lights: "low", tree: 80, mph: 36 }, "A"], [{ lights: "low", tree: 80, mph: 30, road: "ice" }, "none"], [{ lights: "high", tree: 60 }, "four"], [{ lights: "high", tree: 60, road: "wet" }, "A"], [{ lights: "high", tree: 80, react: 2 }, "four"]]);
    expect(M.brakeOptions(brake).same).toBeCloseTo(6.1, 1); expect(M.brakeOptions(brake).four).toBeCloseTo(24.4, 1);
  });

  it("holds the sheet's problems and quiz to the numbers", () => {
    expect(Math.hypot(60, 80)).toBe(100); expect((48 + 48) / 0.04 / 60).toBeCloseTo(40, 9);
    expect(326 / 66).toBeCloseTo(4.9, 1);                                                      // Bailong Elevator
    expect(2.6 / 3.6).toBeCloseTo(0.72, 2); expect(300 / 3.6).toBeCloseTo(83.3, 1); expect(83 / 0.72).toBeCloseTo(115, 0);   // N700S
    expect(100 / 9.58).toBeCloseTo(10.4, 1);
  });
});

describe.skipIf(!engine.InsightLab.models["g8a-newton-bench"])("8A-2 Newton's Laws Bench — the models", () => {
  type Stone = { t: number; x: number; v: number; a: number; F: number; tile: number; stop: boolean; tl: number | null };
  type Piano = { t: number; z: number; v: number; a: number; T: number; phase: string; snap: number | null; hit: number | null; g: { z: number; v: number; on: boolean; gap: number; out: string | null } };
  type Glass = { t: number; x: number; v: number; F: number; y: number; on: string; out: string | null; tOut: number; xOut: number; vOut: number; tiltMax: number };
  type Pods = { t: number; a: { x: number; v: number; t1: number | null }; b: { x: number; v: number; t1: number | null } };
  type Sleds = { t: number; stop: boolean; lanes: { x: number; v: number; F: number; m: number }[] };
  type Lane = { F: number; m: number; a: number; plan: number; runs: number[]; log: string[]; mid: number; good: number | null; fair: number };
  type Ride = { t: number; x: number; v: number; d: { x: number; v: number; by: string | null }; b: { x: number; v: number } };
  type Row = { F: number; want: number; got: number; guess: number; gap: number; stuck: boolean };
  type Gap = { t: number; stop: boolean; flag: number; real: { x: number; v: number; net: number; back: number }; glass: { x: number } };
  type Rob = { start: boolean; robot: number[]; yours: number[]; worst: number; shape: string; claimOk: boolean; lanes: { over: boolean; F: number; m: number }[] };
  const M = engine.InsightLab.models["g8a-newton-bench"] as unknown as {
    SUM: Record<string, (...a: number[]) => number>; PIANO: Record<string, number>; CARD: string[];
    rinkStart: (p: P) => Stone; rinkStep: (R: Stone, p: P, dt: number) => Stone; rinkEnd: (p: P) => { stops: boolean; x: number; v: number; seams: number[] };
    rideStart: (p: P) => Ride; rideStep: (R: Ride, p: P, dt: number) => Ride; pianoPull: (a: number) => number; pianoDraw: (p: P) => { right: boolean; a: number; empty: boolean }; pianoStart: (p: P) => Piano; pianoStep: (K: Piano, p: P, dt: number) => Piano; pianoSnaps: (p: P) => boolean; pianoGentlest: (v: number) => number;
    clothStart: (p: P) => Glass; clothStep: (C: Glass, p: P, dt: number) => Glass; clothEnd: (p: P) => Glass; clothSlowest: (p: P) => number;
    podsStart: (p: P) => Pods; podsStep: (S: Pods, p: P, dt: number) => Pods; podsEnd: (p: P) => { a: { t: number; a: number }; b: { t: number; a: number } };
    sledsStart: (p: P, run?: number) => Sleds; sledsStep: (S: Sleds, p: P, dt: number) => Sleds; sledsEnd: (p: P) => Lane[]; sledsFair: (p: P) => boolean; shapeOf: (d: number[]) => string;
    gapHidden: (p: P) => number; gapTable: (p: P) => Row[]; gapMatch: (p: P) => boolean; gapStart: (p: P) => Gap; gapStep: (S: Gap, p: P, dt: number) => Gap;
    robotEnd: (p: P) => Rob; robotStart: (p: P) => { t: number; robot: number[] }; robotStep: (S: { t: number; robot: number[] }, p: P, dt: number) => { t: number; robot: number[] };
    ANSWER: (p: P, which: string) => string;
  };
  const floor = (...t: string[]) => Object.fromEntries(t.map((k, i) => ["t" + (i + 1), k]));
  const rink = { ...floor("ice", "ice", "air", "air", "air", "air"), rv: 2, rm: 20 };
  const piano = { pv: 2, ps: 2, dw: 4905, dt: 4905, df: 0 };
  const cloth = { cv: 3, cm: "cotton", cg: "tumbler", cfull: false, ce: 0.4 };
  const pods = { fa: 100, ma: 100, fb: 200, mb: 200 };
  const sleds = { vary: "force", src: "rack", n1: 1, n2: 2, n3: 3, n4: 4, n5: 5, m1: 400, m2: 600, m3: 800, m4: 1200, m5: 1600, stop: 4, rep: 1, door: 0 };
  const gap = { gf: 300, gm: 400, gw: "soft", hid: 0 };
  const card = { r_mass: true, r_same: true, r_force: true, r_unit: true, r_stop: true, r_surf: true, r_runs: true, claim: 2 };
  const near = (a: number[], b: number[], e: number) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= e);
  const clean = (o: unknown): boolean => typeof o === "number" ? !Number.isNaN(o) : o && typeof o === "object" ? Object.values(o).every(clean) : true;

  it("lets the stone coast for ever on air, stops it after 20.4 m of ice and 0.3 m of concrete, whatever its mass", () => {
    const ice = { ...rink, ...floor("ice", "ice", "ice", "ice", "ice", "ice") }, hard = { ...rink, t1: "concrete" };
    expect(M.rinkEnd(ice).x).toBeCloseTo(20.4, 1); expect(M.rinkEnd(hard).x).toBeCloseTo(0.31, 2); expect(M.rinkEnd({ ...ice, rm: 40 }).x).toBe(M.rinkEnd(ice).x);
    const e = M.rinkEnd(rink); expect(e.stops).toBe(false); expect(e.seams.slice(2).every((v) => v === e.v)).toBe(true);
    for (const p of [rink, ice, hard, { ...rink, rv: 0 }, { ...rink, rv: 4, rm: 40 }, { ...rink, ...floor("wood", "air", "wood", "ice", "air", "concrete"), rv: 4 }, { ...rink, rv: 0.1 }]) {
      const R = M.rinkStart(p), Q = M.rinkStep(M.rinkStart(p), p, 60), E = M.rinkEnd(p); let ok = true, last = p.rv;
      for (let i = 0; i < 600; i++) { M.rinkStep(R, p, 0.1); ok = ok && R.F <= 0 && R.v <= last + 1e-9 && R.v >= 0; last = R.v; }      // no push ever points forward, and it never gains speed
      expect(ok && clean(R)).toBe(true); expect(R.x).toBeCloseTo(Q.x, 6); expect(R.v).toBeCloseTo(E.v, 6); expect(R.stop).toBe(E.stops);
      if (E.stops) expect(R.x).toBeCloseTo(E.x, 6);
    }
    expect(M.rinkStart(rink).F).toBeCloseTo(-0.01 * 20 * 9.81, 9); expect(M.rinkStart({ ...rink, rm: 40 }).F).toBeCloseTo(-3.92, 2);
  });

  it("reads 4,905 N on the rope hanging or rising steadily, 5,405 N at +1 m/s², 4,405 N at −1, and snaps at 7,900", () => {
    expect(M.pianoPull(0)).toBeCloseTo(4905, 0); expect(M.pianoPull(1)).toBeCloseTo(5405, 0); expect(M.pianoPull(-1)).toBeCloseTo(4405, 0); expect(M.pianoPull(6)).toBeCloseTo(7905, 0);
    const K = M.pianoStart(piano), seen: Record<string, number> = {};
    for (let i = 0; i < 400; i++) { M.pianoStep(K, piano, 0.05); seen[K.phase] = K.T; }
    expect(seen.hang).toBeCloseTo(4905, 0); expect(seen.steady).toBeCloseTo(4905, 0); expect(Math.abs(seen.slow - 4405)).toBeLessThan(15); expect(K.z).toBeCloseTo(20, 2); expect(K.g.gap).toBe(0);
    const s = { ...piano, pv: 3, ps: 0.5 }, S = M.pianoStep(M.pianoStart(s), s, 10);
    expect(S.phase).toBe("mats"); expect(S.T).toBe(0); expect(S.hit).toBeCloseTo(Math.sqrt(2 * 9.81 * 15), 1); expect(M.pianoSnaps(s)).toBe(true); expect(M.pianoSnaps({ ...s, pv: -3 })).toBe(false);
    const g = M.pianoGentlest(3); expect(M.pianoSnaps({ ...s, ps: g * 1.01 })).toBe(false); expect(M.pianoSnaps({ ...s, ps: g * 0.99 })).toBe(true); expect(g).toBeCloseTo(1.37, 2);
    for (const pv of [-3, -1, 0, 3]) for (const ps of [1.5, 5]) {
      const p = { ...piano, pv, ps }, a = M.pianoStart(p), b = M.pianoStart(p); for (let i = 0; i < 80; i++) M.pianoStep(a, p, 0.25); for (let i = 0; i < 1250; i++) M.pianoStep(b, p, 0.016);
      expect(Math.abs(a.z - b.z)).toBeLessThan(0.02); expect(clean(a)).toBe(true); expect(a.z).toBeLessThanOrEqual(20.001); expect(a.z).toBeGreaterThanOrEqual(-13.001); expect(a.v).toBe(pv === -1 ? a.v : 0);
    }
  });

  it("obeys the drawing: the right one stays level, a 'force of motion' of 500 N runs away, gaining 1 m/s every second", () => {
    const at = (o: P, t: number) => { const p = { ...piano, ...o }; return M.pianoStep(M.pianoStart(p), p, t); };
    expect(M.pianoDraw(piano).right).toBe(true); expect(at({}, 8).g.gap).toBeCloseTo(0, 6);
    expect(at({ df: 500 }, 6).g.gap).toBeCloseTo(0.5 * 1 * 3 ** 2, 1);                // released at 3 s, one metre per second gained each second
    expect(at({ df: -500 }, 6).g.gap).toBeLessThan(-4); expect(at({ dt: 0 }, 8).g.out).toBe("down"); expect(M.pianoDraw({ ...piano, df: 500 }).right).toBe(false);
    expect(at({ dw: 0, dt: 0 }, 8).g.gap).toBeCloseTo(0, 6); expect(M.pianoDraw({ ...piano, dw: 0, dt: 0 })).toMatchObject({ right: false, empty: true });      // no forces at all also keeps a steady speed
  });

  it("pulls the cloth out in 0.143 s: 3 cm with it and 3 cm more, full or empty; 17 cm at 2 m/s; never out below 1.53", () => {
    const e = M.clothEnd(cloth);
    expect(e.out).toBe("stand"); expect(e.tOut).toBeCloseTo(0.143, 3); expect(e.xOut).toBeCloseTo(0.0303, 3); expect(e.x).toBeCloseTo(0.0606, 3); expect(e.vOut).toBeCloseTo(0.42, 2);
    expect(M.clothEnd({ ...cloth, cfull: true }).x).toBe(e.x); expect(M.clothEnd({ ...cloth, cv: 2 }).x).toBeCloseTo(0.175, 2); expect(M.clothSlowest(cloth)).toBeCloseTo(1.534, 3);
    expect(M.clothEnd({ ...cloth, cv: 1.5 }).out).toBe("leave"); expect(M.clothEnd({ ...cloth, cv: 1.6 }).out).toBe("off");
    const lin = { ...cloth, cm: "linen", cg: "wine", cfull: true };                  // rough linen: a slow pull tips the full wine glass, a fast one only rocks it
    expect(M.clothEnd({ ...lin, cv: 2.2 }).out).toBe("fall"); expect(M.clothEnd({ ...lin, cv: 3 }).out).toBe("stand"); expect(M.clothEnd({ ...lin, cv: 3 }).tiltMax).toBeGreaterThan(5);
    expect(M.clothEnd({ ...lin, cg: "tumbler", cv: 2.4 }).tiltMax).toBe(0);
    let ok = true;
    for (const cm of ["silk", "cotton", "linen"]) for (const cg of ["wine", "candle"]) for (const ce of [0.1, 0.5]) { let last = 9; for (const cv of [0.5, 2, 4, 6]) { const q = M.clothEnd({ ...cloth, cm, cg, ce, cv }); ok = ok && clean(q) && !!q.out && q.x > 0; if (q.out === "stand") { ok = ok && q.x < last; last = q.x; } } }
    expect(ok).toBe(true);
    const a = M.clothStart(cloth), b = M.clothStart(cloth); for (let i = 0; i < 4; i++) M.clothStep(a, cloth, 0.25); for (let i = 0; i < 3000; i++) M.clothStep(b, cloth, 1 / 3000);
    expect(a.x).toBeCloseTo(b.x, 4); expect(a.out).toBe("stand");
  });

  it("shares a push among the kilograms: equal newtons on each, equal times to the dock", () => {
    expect(M.podsEnd(pods).a.t).toBeCloseTo(Math.sqrt(40), 9); expect(M.podsEnd(pods).b.t).toBe(M.podsEnd(pods).a.t);
    expect(M.podsEnd({ ...pods, ma: 200 }).a.a).toBe(0.5); expect(M.podsEnd({ ...pods, ma: 200 }).a.t / M.podsEnd(pods).a.t).toBeCloseTo(Math.SQRT2, 9);
    for (const o of [{}, { fa: 0 }, { fa: 400, ma: 50 }, { fb: 10, mb: 800 }, { fa: 0, fb: 0 }]) {
      const p = { ...pods, ...o }, S = M.podsStart(p), E = M.podsEnd(p); for (let i = 0; i < 480; i++) M.podsStep(S, p, 0.25);
      for (const k of ["a", "b"] as const) if (E[k].t < 119) { expect(S[k].t1).toBeCloseTo(E[k].t, 6); expect(S[k].x).toBe(20); } else expect(S[k]).toMatchObject({ x: 0, v: 0, t1: null });
    }
    expect(M.SUM.accel(300, 150)).toBe(2); expect(M.SUM.massFrom(150, 0.5)).toBe(300);
  });

  it("makes the five noses the graph: straight when the mass is kept, bent from the rack, falling when the mass is changed", () => {
    const plan = (o: P) => M.sledsEnd({ ...sleds, ...o }).map((l) => l.plan);
    expect(near(plan({ src: "aboard" }), [2, 4, 6, 8, 10], 1e-9)).toBe(true); expect(near(plan({}), [4, 6.4, 8, 9.14, 10], 0.01)).toBe(true); expect(near(plan({ vary: "mass" }), [8, 5.33, 4, 2.67, 2], 0.01)).toBe(true);
    const L = M.sledsEnd(sleds); expect(L.map((l) => l.m)).toEqual([200, 250, 300, 350, 400]); expect(L[4].plan).toBe(L[4].fair); expect(L[0].plan).toBe(2 * L[0].fair);
    expect(M.sledsFair(sleds)).toBe(false); expect(M.sledsFair({ ...sleds, src: "aboard" })).toBe(true);
    for (const o of [{ src: "aboard" }, {}, { vary: "mass", stop: 2 }, { vary: "mass", stop: 5 }]) for (const l of M.sledsEnd({ ...sleds, ...o, rep: 5 })) {
      expect(l.runs.length).toBe(5); expect(Math.max(...l.runs.map((x) => Math.abs(x - l.plan)))).toBeLessThan(0.015 + 0.005 * l.plan + 1e-9); expect(new Set(l.runs).size).toBe(5);
    }
  });

  it("writes 'door open' beside the gusted run only, and the middle of three good runs hides it", () => {
    const one = M.sledsEnd({ ...sleds, src: "aboard", door: 3 }), three = M.sledsEnd({ ...sleds, src: "aboard", door: 3, rep: 3 });
    expect(one[2].mid).toBeLessThan(5.4); expect(one[2].log).toEqual(["door open"]); expect(one[2].good).toBeNull(); expect(one[1].log).toEqual([""]);
    expect(Math.abs(three[2].mid - 6)).toBeLessThan(0.06); expect(three[2].log).toEqual(["door open", "", ""]); expect(Math.abs((three[2].good as number) - 6)).toBeLessThan(0.05);
    const p = { ...sleds, door: 1 }, a = M.sledsStart(p), b = M.sledsStart(p); let back = false;
    for (let i = 0; i < 400; i++) { const x = a.lanes[0].x; M.sledsStep(a, p, 0.0123); back = back || a.lanes[0].x < x - 0.01; } M.sledsStep(b, p, 4);
    expect(near(a.lanes.map((l) => l.x), b.lanes.map((l) => l.x), 1e-9)).toBe(true); expect(a.stop).toBe(true); expect(a.t).toBe(4); expect(back).toBe(false);
  });

  it("keeps the gap at 1.57 m for every push and mass on soft wheels: one hidden force of 78 N", () => {
    expect(M.gapHidden(gap)).toBeCloseTo(78.5, 1);
    for (const gm of [200, 400]) for (const r of M.gapTable({ ...gap, gm })) expect(r.gap).toBeCloseTo(1.57, 2);
    expect(M.gapTable({ ...gap, gm: 800 })[0]).toMatchObject({ stuck: true, got: 0 });         // 800 kg on soft wheels holds back 157 N: 100 N cannot start it
    expect(M.gapTable({ ...gap, gw: "hover" }).every((r) => r.gap === 0)).toBe(true);
    expect(M.gapMatch({ ...gap, hid: 78 })).toBe(true); expect(M.gapMatch({ ...gap, hid: 80 })).toBe(true); expect(M.gapMatch({ ...gap, hid: 90 })).toBe(false); expect(M.gapMatch(gap)).toBe(false);
    for (const o of [{}, { gw: "flat", gf: 100 }, { gw: "flat", gm: 200, gf: 500 }, { hid: 400, gf: 100 }]) {
      const p = { ...gap, ...o }, S = M.gapStart(p); for (let i = 0; i < 300; i++) M.gapStep(S, p, 0.017);
      const r = M.gapTable(p).find((q) => q.F === p.gf) as Row; expect(S.real.x).toBeCloseTo(r.got, 6); expect(S.glass.x).toBeCloseTo(r.guess, 6); expect(S.real.net).toBeGreaterThanOrEqual(0); expect(S.t).toBe(4);
    }
    expect(300 - 80).toBe(220); expect(M.SUM.accel(220, 400)).toBeCloseTo(0.55, 9);
  });

  it("builds what the card says: each missing line has its own error", () => {
    const run = (o: P) => M.robotEnd({ ...card, ...o });
    expect(run({}).worst).toBeLessThan(0.1); expect(near(run({}).robot, [2, 4, 6, 8, 10], 0.1)).toBe(true);
    expect(near(run({ r_mass: false }).robot, [1, 2, 3, 4, 5], 0.1)).toBe(true); expect(near(run({ r_same: false }).robot, [4, 6.4, 8, 9.14, 10], 0.1)).toBe(true);
    expect(near(run({ r_surf: false }).robot, [0.43, 2.43, 4.43, 6.43, 8.43], 0.1)).toBe(true); expect(near(run({ r_stop: false }).robot, [1.125, 2.25, 3.375, 4.5, 5.625], 0.1)).toBe(true);
    const lb = run({ r_unit: false }); lb.robot.forEach((d, i) => expect(d / (2 * (i + 1))).toBeCloseTo(4.45, 1)); expect(lb.lanes.map((l) => l.over)).toEqual([false, false, true, true, true]);
    expect(run({ r_force: false }).shape).toBe("level"); expect(run({ r_runs: false }).robot[2]).toBeLessThan(5.3);
    for (let k = 0; k < 128; k++) { const p = { ...card, ...Object.fromEntries(M.CARD.map((c, i) => [c, !!(k >> i & 1)])) }, e = M.robotEnd(p); if (!clean(e) || e.robot.some((d) => d < 0) || e.start !== k > 0) throw new Error("card " + k); }
    const S = M.robotStart(card); for (let i = 0; i < 100; i++) M.robotStep(S, card, 0.05); expect(near(S.robot, run({}).robot, 1e-9)).toBe(true);
    expect([1, 2, 3, 4].map((claim) => run({ claim }).claimOk)).toEqual([false, true, false, false]);
  });

  it("lets the dummy keep its motion: only the seat, the belt or the dash slows it, and never faster than the van", () => {
    const van = { sv: 12, sa: 7, belt: false }, go = (o: P, t: number, dt = 0.01) => { const p = { ...van, ...o }, R = M.rideStart(p); for (let i = 0; i < Math.round(t / dt); i++) M.rideStep(R, p, dt); return R; };
    const a = go({}, 0.9); expect(a.v).toBeCloseTo(12 - 7 * 0.5, 2); expect(a.d.v).toBeCloseTo(12 - 0.3 * 9.81 * 0.5, 1); expect(a.b.v).toBeCloseTo(12, 6); expect(a.d.x).toBeCloseTo((7 - 2.943) * 0.125, 2);
    const e = go({}, 4); expect(e.d.by).toBe("dash"); expect(e.d.x).toBeCloseTo(0.55, 6); expect(e.d.v).toBe(0); expect(e.x).toBeCloseTo(12 * 0.4 + 144 / 14, 1);
    expect(go({ belt: true }, 4).d.x).toBeCloseTo(0.05, 6); expect(go({ sa: 2.5 }, 7).d.x).toBeCloseTo(0, 6); expect(go({ sa: 2.5 }, 7).d.by).not.toBe("dash");
    for (const sv of [5, 15]) for (const sa of [1, 4, 9]) for (const belt of [true, false]) { const x = go({ sv, sa, belt }, 3, 0.05), y = go({ sv, sa, belt }, 3, 0.02); expect(Math.abs(x.x - y.x)).toBeLessThan(0.05); expect(x.d.v).toBeGreaterThanOrEqual(x.v - 1e-9); expect(clean(x)).toBe(true); }
    expect([{}, { belt: true }, { sa: 2.5 }, { sa: 3 }, { sv: 5, sa: 3.5 }, { sv: 15, sa: 9 }].map((o) => M.ANSWER({ ...van, ...o }, "van"))).toEqual(["less", "with", "with", "less", "less", "less"]);
    for (const sv of [5, 9, 15]) for (const sa of [1, 2.9, 3, 3.5, 5, 9]) for (const belt of [true, false]) { const R = go({ sv, sa, belt }, 0.7), slid = go({ sv, sa, belt }, 20).d.x; expect(M.ANSWER({ ...van, sv, sa, belt }, "van"), `${sv} ${sa} ${belt}`).toBe(slid > 0.06 ? "less" : "with"); if (slid > 0.06) { expect(R.d.v).toBeLessThan(sv); expect(R.d.v).toBeGreaterThan(R.v); } }
  });

  it("answers every prediction from the state, not from the preset", () => {
    const ask = (which: string, base: P, table: [P, string][]) => { for (const [o, a] of table) expect(M.ANSWER({ ...base, ...o }, which), which + JSON.stringify(o)).toBe(a); };
    ask("rink", rink, [[{}, "keep"], [{ rv: 0 }, "stop"], [{ t1: "concrete" }, "stop"], [{ t6: "ice" }, "slow"], [floor("ice", "ice", "ice", "ice", "ice", "ice"), "slow"], [{ rm: 40 }, "keep"], [floor("wood", "wood", "wood", "wood", "wood", "wood"), "stop"]]);
    ask("piano", piano, [[{}, "same"], [{ pv: 0 }, "same"], [{ pv: -3, ps: 0.5 }, "same"], [{ pv: 3, ps: 0.5 }, "none"], [{ df: 2000 }, "same"]]);
    ask("cloth", cloth, [[{}, "stand"], [{ cv: 1 }, "leave"], [{ cv: 1.6 }, "leave"], [{ cm: "linen", cg: "wine", cfull: true, cv: 2.2 }, "fall"], [{ cm: "silk", cv: 6 }, "stand"], [{ cfull: true }, "stand"]]);
    ask("pods", pods, [[{}, "tie"], [{ fa: 200 }, "A"], [{ ma: 200 }, "B"], [{ fa: 0 }, "B"], [{ fa: 0, fb: 0 }, "none"], [{ fa: 400, ma: 800, mb: 400 }, "tie"]]);
    ask("sleds", sleds, [[{}, "bend"], [{ src: "aboard" }, "line"], [{ vary: "mass" }, "fall"], [{ n1: 3, n2: 3, n4: 3, n5: 3 }, "level"], [{ src: "aboard", n1: 5, n2: 4, n4: 2, n5: 1 }, "fall"], [{ stop: 2 }, "bend"], [{ vary: "mass", m1: 400, m2: 400, m3: 400, m4: 400, m5: 400 }, "level"], [{ n1: 5, n2: 1 }, "mixed"], [{ src: "aboard", door: 3 }, "line"]]);
    ask("gap", gap, [[{}, "short"], [{ gw: "hover" }, "at"], [{ gw: "hard" }, "short"], [{ gw: "flat", gf: 100 }, "still"], [{ gm: 800, gf: 100 }, "still"]]);
    const none = Object.fromEntries(M.CARD.map((c) => [c, false]));
    ask("robot", card, [[{}, "same"], [{ r_mass: false }, "line"], [{ r_same: false }, "bend"], [{ r_unit: false }, "far"], [{ r_stop: false }, "line"], [{ r_surf: false }, "line"], [{ r_force: false }, "line"], [{ r_runs: false }, "bend"], [none, "none"]]);
  });

  it("holds the sheet's problems to the numbers", () => {
    expect(M.SUM.stopTime(2, 0.1)).toBeCloseTo(20, 9); expect(M.SUM.stopTime(2, 0)).toBe(Infinity); expect(17 * 60).toBeGreaterThan(1000);     // Voyager 1: about 17 km/s (NASA)
    expect(M.SUM.weight(500)).toBeCloseTo(4905, 0); expect((5400 - 4900) / 500).toBe(1); expect(0.14 * 3).toBeCloseTo(0.42, 9);
    expect(M.SUM.from(M.SUM.accel(400, 400), 4) / M.SUM.from(M.SUM.accel(200, 400), 4)).toBe(2);
    expect(0.45359237 * 9.80665).toBeCloseTo(4.448, 3);                                       // one pound of force, the 4.45 of Mars Climate Orbiter
  });
});

describe.skipIf(!engine.InsightLab.models["g8a-collisions"])("8A-3 Collisions and the Third Law — the models", () => {
  type Shot = { t: number; x: number; v: number; M: number; left: number; shot: boolean; F: number; Fb: number; rail: number; end: boolean; balls: { x: number; z: number; vx: number; vl: number | null; land: boolean; m: number }[] };
  type Arrow = { on: string; by: string; F: number };
  type Pair = { kind: string; a: Arrow; b: Arrow };
  type Lasso = { inside: string[]; list: Arrow[]; within: Pair[]; net: number; mass: number; a: number };
  type Side = { x: number; v: number; a: number; F: number; g: number };
  type Ram = { t: number; met: boolean; done: boolean; F: number; J: number; c: number; L: Side; R: Side };
  type RamEnd = { met: boolean; t: number[]; F: number[]; peak: number; mean: number; time: number; J: number; dvL: number; dvR: number; vL: number; vR: number; gL: number; gR: number; crush: number };
  type Crash = { t: number; x: number; v: number; F: number; g: number; J: number; peak: number; used: number; left: number; folds: number[]; bottomed: boolean; stop: boolean; tStop: number };
  type Run = { t: number[]; x: number[]; v: number[]; F: number[]; fold: number[]; peak: number; clip: number; used: number; left: number; total: number; tStop: number; bottomed: boolean; J: number };
  type Front = string | { strength: number; length: number };
  const M = engine.InsightLab.models["g8a-collisions"] as unknown as {
    JOB: { P: string; Q: string; R: string }; BLOCK: Record<string, { F: number }>; SUM: Record<string, (...a: number[]) => number>;
    throwWays: (p: P) => { ball: string; cart: string }; throwStart: (p: P) => Shot; throwStep: (S: Shot, p: P, dt: number) => Shot; throwEnd: (p: P) => { v: number; gains: number[]; ball: number; first: number }; throwStroke: (p: P) => number;
    trainForces: (p: P) => { F: number; a: number; grip: number; slip: boolean; pull: number[] }; trainPairs: (p: P) => Pair[]; lassoOf: (p: P, which?: string) => Lasso;
    coupleStart: (p: P) => { t: number; x: number; v: number; rim: number }; coupleStep: (S: { t: number; x: number; v: number; rim: number }, p: P, dt: number) => { t: number; x: number; v: number; rim: number };
    ramStart: (p: P) => Ram; ramStep: (S: Ram, p: P, dt: number) => Ram; ramEnd: (p: P) => RamEnd;
    crashRun: (d: Front, mph: number) => Run; crashStart: (d: Front, mph: number, gap?: number) => Crash; crashStep: (C: Crash, dt: number) => Crash; fastestSafe: (d: Front, dial?: number) => number; gentlest: (len: number, mph: number) => number;
    press: (d: string, squeeze: number) => { F: number; fold: number[]; order: number[]; now: number; flat: boolean; len: number }; legform: (d: string) => { F: number; ok: boolean }; bill: (d: string) => number; mass: (d: string) => number; lengthOf: (d: string) => number; foldOf: (d: string) => number;
    limits: (p: P, d: string, mph?: number) => { what: string; ok: boolean; value: number }[]; marks: (p: P) => { rows: { k: string; total: number; ok: boolean; marks: Record<string, number> }[]; winner: string | null }; trialCount: (p: P, mph: number) => number;
    mapOf: (d: string[], mph?: number) => { design: string; edge: boolean; len: number; g: number }[]; promiseEnd: (p: P) => { signed: boolean; checks: { what: string; ok: boolean }[]; fastest: number };
    ANSWER: (p: P, which: string) => string; WAIT: (p: P, which: string) => string | null;
  };
  const gun = { tF: 1000, tm: 5, tn: 10, tc: 100, tair: false, taim: 0 };
  const train = { cF: 120, cw: 1, oil: false, lasso: "loco" };
  const ram = { mL: 10, mR: 1, vL: 10, vR: 10 };
  const nose = { sA: 800, lA: 0.8, sB: 100, lB: 0.8, cv: 35 };
  const stack = { b1: "alu", b2: "tube", b3: "foam", b4: "alu", b5: "none", b6: "none" };
  const job = { door: 1.2, purse: 700, needle: 40, bv: 35, tv: 35, wG: 1, wS: 1, wC: 1, wL: 1 };
  const word = { ...job, pick: "P", who: "long", say: 40, evid: 35, gave: "none" };
  const clean = (o: unknown): boolean => typeof o === "number" ? !Number.isNaN(o) : o && typeof o === "object" ? Object.values(o).every(clean) : true;
  const mps = (mph: number) => mph * 0.44704;
  const area = (t: number[], F: number[]) => t.reduce((s, q, i) => i ? s + (F[i] + F[i - 1]) / 2 * (q - t[i - 1]) : 0, 0);

  it("names the two directions of the push the same way everywhere, and never back or forward when it is aimed down", () => {
    type Lab = { id: string; readouts: (S: unknown) => { label: string; unit: string }[]; predict: Record<string, { ask: (S: unknown) => string }> };
    const def = ((engine as unknown as { __REG?: Lab[] }).__REG || (globalThis as unknown as { __REG?: Lab[] }).__REG || []).find((d) => d.id === "g8a-collisions") as Lab; expect(def, "the lab itself is loaded").toBeTruthy();
    for (const taim of [0, 15, 30, 45, 60, 75, 90]) {
      const w = M.throwWays({ ...gun, taim }); expect([w.ball, w.cart]).toEqual(taim <= 15 ? ["back", "forward"] : taim <= 60 ? ["back and down", "forward and up"] : ["down", "up"]);
      { const p = { ...gun, setup: "throw", taim }, S = { p, T: M.throwStart(p) }; const text = def.readouts(S).map((q) => q.unit).join(" ") + def.predict.throw.ask(S); if (taim > 60) expect(text).not.toMatch(/back|forward/); else expect(text).toMatch(/back/); }
    }
  });

  it("drives the cart to 8.3 m/s with ten balls and no air: every ball and the cart push each other equally, and the pushes sum to nought", () => {
    const e = M.throwEnd(gun); expect(e.v).toBeCloseTo(8.28, 2); expect(e.gains[0]).toBeCloseTo(100 / 145, 9); expect(e.gains[9]).toBe(1); expect(e.ball).toBe(20); expect(e.first).toBe(145);
    for (const o of [{}, { tF: 0 }, { tF: 2000, tm: 1 }, { tm: 10, tc: 400 }, { tn: 1 }, { taim: 60 }, { taim: 90 }]) {
      const p = { ...gun, ...o }, S = M.throwStart(p), all = p.tc + p.tn * p.tm; let worst = 0, pair = true, low = 0;
      for (let i = 0; i < 500 && !S.end; i++) {
        M.throwStep(S, p, 0.0137);
        const sum = S.end ? 0 : S.M * S.v + S.balls.reduce((s, b) => s + b.m * (b.land ? b.vl as number : b.vx), 0);
        worst = Math.max(worst, Math.abs(sum)); pair = pair && S.F === S.Fb && (S.F === 0 || S.F === p.tF); low = Math.min(low, S.v, ...S.balls.map((b) => b.z));
        pair = pair && Math.abs(S.M + S.balls.length * p.tm - all) < 1e-9;
      }
      expect(worst).toBeLessThan(1e-6 * 1000); expect(pair).toBe(true); expect(low).toBeGreaterThanOrEqual(-1e-9); expect(clean(S)).toBe(true);
      if (!S.end) expect(S.v).toBeCloseTo(M.throwEnd(p).v, 9);
    }
    expect(M.throwEnd({ ...gun, taim: 90 }).v).toBeCloseTo(0, 9); expect(M.throwEnd({ ...gun, tF: 0 }).v).toBe(0);
    const S = M.throwStep(M.throwStart({ ...gun, taim: 90 }), { ...gun, taim: 90 }, 0.45); expect(S.rail).toBe(1000);       // aimed down, the ball still pushes back just as hard: the rail holds the cart
  });

  it("gains nothing from the air: with air in, the cart ends a little slower, at any step", () => {
    for (const o of [{}, { tm: 1 }, { tc: 400 }, { tF: 2000 }]) { const p = { ...gun, ...o }, dry = M.throwEnd(p).v, wet = M.throwEnd({ ...p, tair: true }).v; expect(wet).toBeLessThan(dry); expect(wet).toBeGreaterThan(0.85 * dry); }
    const p = { ...gun, tair: true }, a = M.throwStep(M.throwStart(p), p, 3), b = M.throwStart(p); for (let i = 0; i < 180; i++) M.throwStep(b, p, 1 / 60);
    expect(a.x).toBeCloseTo(b.x, 2); expect(a.v).toBeCloseTo(b.v, 3);
    const h = M.throwEnd({ ...gun, tm: 10, tn: 1 }).gains[0], l = M.throwEnd({ ...gun, tm: 1, tn: 1 }).gains[0]; expect(h).toBe(l);          // the same push for the same time, whatever the ball
  });

  it("pulls 40 and 40 kN in the coupling, and every lasso gives the same 1 m/s each second", () => {
    const L = ["loco", "wagons", "all"].map((w) => M.lassoOf(train, w));
    expect(L.map((l) => l.net)).toEqual([80000, 40000, 120000]); expect(L.map((l) => l.a)).toEqual([1, 1, 1]); expect(L[2].within.length).toBe(1);
    expect(M.trainForces({ ...train, oil: true }).F).toBeCloseTo(39240, 6); expect(M.trainForces({ ...train, oil: true }).slip).toBe(true); expect(M.trainForces({ ...train, cF: 200 }).slip).toBe(true); expect(M.trainForces({ ...train, cF: 190 }).slip).toBe(false);
    for (const cF of [0, 30, 120, 200]) for (const cw of [1, 2, 3, 4]) for (const oil of [true, false]) {
      const p = { ...train, cF, cw, oil }, f = M.trainForces(p); let ok = true;
      for (const q of M.trainPairs(p)) ok = ok && q.a.F === -q.b.F && q.a.on === q.b.by && q.a.by === q.b.on;
      for (const w of ["loco", "wagons", "all"]) { const l = M.lassoOf(p, w); ok = ok && Math.abs(l.a - f.a) < 1e-12 && l.list.every((r) => l.inside.includes(r.on) && !l.inside.includes(r.by)); }
      const S = M.coupleStart(p); for (let i = 0; i < 40; i++) M.coupleStep(S, p, 0.25); expect(S.v).toBeCloseTo(f.a * 10, 9); expect(S.x).toBeCloseTo(f.a * 50, 6); expect(S.rim > 0).toBe(f.slip); expect(ok).toBe(true);
    }
  });

  it("gives truck and car one force curve, about 180 kN for 0.1 s: 1.8 m/s for the truck, 18.2 for the car, dials ten to one", () => {
    const e = M.ramEnd(ram);
    expect(Math.abs(e.mean / 180e3 - 1)).toBeLessThan(0.05); expect(e.time).toBeCloseTo(0.1, 1); expect(e.peak).toBeLessThan(215e3); expect(e.vL).toBeCloseTo(8.18, 2); expect(e.vR).toBeCloseTo(8.18, 2);
    expect(e.dvL).toBeCloseTo(-1.82, 2); expect(e.dvR).toBeCloseTo(18.18, 2); expect(e.gR / e.gL).toBeCloseTo(10, 6); expect(e.J).toBeCloseTo(18182, -1);
    for (const o of [{}, { vR: 0 }, { mR: 10 }, { mL: 20, mR: 20, vL: 20, vR: 20 }, { mL: 1, mR: 20, vL: 0 }, { vL: 0.2, vR: 0.2 }, { mR: 0.00006 }, { mR: 0.00006, vL: 20, vR: 20 }, { mR: 0.5, mL: 20, vL: 20, vR: 20 }]) {
      const p = { ...ram, ...o }, mL = p.mL * 1000, mR = p.mR * 1000, S = M.ramStart(p), p0 = mL * p.vL - mR * p.vR, size = mL * p.vL + mR * p.vR, q = M.ramEnd(p); let ok = true;
      for (let i = 0; i < 900; i++) { M.ramStep(S, p, 0.00037); ok = ok && S.L.F === -S.R.F + 0 && S.F >= 0 && Math.abs(mL * S.L.v + mR * S.R.v - p0) <= 1e-9 * size; }
      expect(ok && clean(S)).toBe(true); expect(S.done).toBe(true); expect(S.L.v).toBeCloseTo(q.vL, 3); expect(Math.abs(S.R.v - q.vR)).toBeLessThan(0.05); expect(q.vL).toBeLessThanOrEqual(q.vR + 1e-9);
      if (p.mR > 0.01) { expect(q.vL).toBe(q.vR); expect(Math.abs(area(q.t, q.F) / q.J - 1)).toBeLessThan(0.02); }
    }
    const ball = M.ramEnd({ ...ram, mR: 0.00006 }); expect((ball.vR - ball.vL) / 20).toBeCloseTo(0.75, 2); expect(ball.time).toBeLessThan(0.006);
    expect(M.ramEnd({ ...ram, vL: 0, vR: 0 }).met).toBe(false); expect(M.ramStep(M.ramStart({ ...ram, vL: 0, vR: 0 }), { ...ram, vL: 0, vR: 0 }, 5).F).toBe(0);
  });

  it("holds the same slab of force × time, 21,900 N·s at 35 mph, for every front", () => {
    const fronts: Front[] = [{ strength: 800, length: 0.8 }, { strength: 100, length: 0.8 }, { strength: 290, length: 0.8 }, { strength: 50, length: 0.2 }, { strength: 1000, length: 1.2 }, M.JOB.P, M.JOB.Q, M.JOB.R, "solid", ""];
    for (const d of fronts) for (const mph of [10, 35, 50]) {
      const c = M.crashRun(d, mph); expect(c.J).toBeCloseTo(1400 * mps(mph), 6); expect(area(c.t, c.F) / c.J).toBeCloseTo(1, 2);
      expect(c.used + c.left).toBeCloseTo(c.total, 9); expect(c.left).toBeGreaterThanOrEqual(0); expect(c.fold.reduce((s, x) => s + x, 0)).toBeCloseTo(c.used, 9); expect(c.v[c.v.length - 1]).toBe(0); expect(clean(c)).toBe(true); expect(c.peak).toBeLessThan(219);
    }
    expect(1400 * mps(35)).toBeCloseTo(21905, 0);
    const A = M.crashRun(fronts[0], 35), B = M.crashRun(fronts[1], 35), good = M.crashRun(fronts[2], 35);
    expect(A.tStop * 1000).toBeCloseTo(27.4, 1); expect(A.peak).toBeCloseTo(58.2, 1); expect(B.bottomed).toBe(true); expect(B.peak).toBeGreaterThan(200);
    expect(good.bottomed).toBe(false); expect(good.peak).toBeCloseTo(21.1, 1); expect(good.tStop * 1000).toBeCloseTo(75.5, 1); expect(M.gentlest(0.8, 35)).toBeCloseTo(285.6, 1);
    expect(M.crashRun({ strength: 280, length: 0.8 }, 35).bottomed).toBe(true);                       // just too weak for 60 cm: the cabin touches the wall
    expect(M.crashRun({ strength: 280, length: 0.9 }, 35).tStop * 1000).toBeCloseTo(78.2, 1);
  });

  it("reproduces the hand numbers of P, Q and R, near real cars: 96 ms and 0.81 m against 117 ms (Glass 2002) and 0.56 m", () => {
    const at = (d: string, mph: number) => M.crashRun(d, mph), P35 = at(M.JOB.P, 35), P40 = at(M.JOB.P, 40);
    expect(P35.used).toBeCloseTo(0.81, 2); expect(P35.peak).toBeCloseTo(18.2, 1); expect(P35.clip).toBe(P35.peak); expect(P35.tStop * 1000).toBeCloseTo(95.7, 1); expect(P40.bottomed).toBe(true); expect(P40.clip).toBeGreaterThan(200);
    expect(P40.v[P40.F.findIndex((f) => f > 2e6)] / 0.44704).toBeCloseTo(14.7, 1);                      // the speed left when the front is gone
    expect(at(M.JOB.Q, 35).used).toBeCloseTo(0.34, 2); expect(at(M.JOB.Q, 40).used).toBeCloseTo(0.45, 2); expect(at(M.JOB.Q, 40).peak).toBeCloseTo(36.4, 1);
    expect(at(M.JOB.R, 35).used).toBeCloseTo(0.48, 2); expect(at(M.JOB.R, 40).used).toBeCloseTo(0.59, 2); expect(at(M.JOB.R, 40).bottomed).toBe(false);
    expect([M.JOB.P, M.JOB.Q, M.JOB.R].map((d) => Math.round(M.fastestSafe(d) * 10) / 10)).toEqual([37.2, 40.1, 40.6]); expect(M.fastestSafe("solid")).toBe(0);
    for (const d of [M.JOB.P, M.JOB.Q, M.JOB.R]) { const v = M.fastestSafe(d); expect(at(d, v - 0.05).bottomed).toBe(false); expect(at(d, v + 0.05).bottomed).toBe(true); }
    for (const d of [M.JOB.P, M.JOB.R, "solid", "foam,solid,alu"]) for (const dt of [0.25, 0.0007]) {        // the live crash ends as the finished one, at any step
      const C = M.crashStart(d, 40, 3), e = at(d, 40); for (let i = 0; i < 3000 && !C.stop; i++) M.crashStep(C, dt); expect(C.tStop).toBeCloseTo(e.tStop, 9); expect(C.used).toBeCloseTo(e.used, 9); expect(C.peak).toBe(e.peak); expect(C.J).toBeCloseTo(e.J, 5);
    }
  });

  it("folds the weakest block first wherever it sits, with one force through the whole stack", () => {
    const d = "alu,tube,foam,alu", q = M.press(d, 0.1); expect(q.order).toEqual([2, 0, 3, 1]); expect(q.fold).toEqual([0, 0, 0.1, 0]); expect(q.F).toBe(40e3); expect(q.now).toBe(2);
    expect(M.press("tube,alu,alu,foam", 0.01).now).toBe(3); expect(M.press(d, 9)).toMatchObject({ flat: true, F: 3000e3 }); expect(M.press(d, 0).F).toBe(0); expect(M.press("solid", 0.1)).toMatchObject({ flat: true, now: -1 });
    let last = 0, up = true; for (let s = 0.001; s < 0.7; s += 0.001) { const r = M.press(d, s); up = up && r.F >= last && Math.abs(r.fold.reduce((a, b) => a + b, 0) - Math.min(s, 0.6)) < 1e-9; last = r.F; } expect(up).toBe(true);
    expect(["foam,tube", "paper", "alu", "solid,foam", ""].map((s) => M.legform(s).ok)).toEqual([true, true, false, false, false]);
    expect([M.JOB.P, M.JOB.Q, M.JOB.R].map((s) => [M.lengthOf(s).toFixed(1), M.bill(s), M.mass(s)])).toEqual([["1.2", 620, 16], ["0.6", 180, 24], ["0.8", 200, 25]]);
    expect(M.lengthOf("none,foam,none,alu")).toBeCloseTo(0.4, 9);
  });

  it("flags every line crossed, and tips the beam as the weights move", () => {
    const bad = (d: string, o: P = {}) => M.limits({ ...job, ...o }, d).filter((q) => !q.ok).map((q) => q.what);
    expect(bad(M.JOB.P)).toEqual([]); expect(bad(M.JOB.Q)).toEqual(["leg"]); expect(bad(M.JOB.R)).toEqual([]); expect(bad(M.JOB.P, { door: 1 })).toEqual(["length"]);        // the sheet's first problem: R only
    expect(bad("alu,alu,alu,alu,alu,alu")).toEqual(["cost", "leg"]); expect(bad("tube,tube,tube,tube,tube,tube", { door: 1 })).toEqual(["length", "leg"]); expect(bad("solid")).toEqual(["dial", "leg"]); expect(bad("")).toContain("dial");
    const m = M.marks(job); expect(m.winner).toBe("R"); expect(m.rows[1].total).toBeGreaterThan(m.rows[2].total);                                // Q has the most marks, but a red flag
    expect(M.marks({ ...job, wG: 3 }).winner).toBe("P"); expect(M.marks({ ...job, wS: 3 }).winner).toBe("R"); expect(M.marks({ ...job, wG: 0, wS: 0, wC: 0, wL: 0 }).winner).toBe("tie"); expect(M.marks({ ...job, needle: 5 }).winner).toBeNull();
    for (const r of m.rows) for (const v of Object.values(r.marks)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(10); }
    const map = M.mapOf([M.JOB.P, M.JOB.Q, M.JOB.R, "tube,tube,tube,tube", "alu,alu,alu"]); expect(map.map((a) => a.edge)).toEqual([true, true, false, false, false]);
  });

  it("signs an honest promise and sends the others back", () => {
    const why = (o: P) => M.promiseEnd({ ...word, ...o }).checks.filter((c) => !c.ok).map((c) => c.what);
    expect(M.promiseEnd({ ...word, say: 35, gave: "cost" }).signed).toBe(true); expect(M.promiseEnd({ ...word, pick: "R", who: "rescue", evid: 40, gave: "gentle" }).signed).toBe(true); expect(M.promiseEnd({ ...word, pick: "R", who: "city", say: 35, gave: "gentle" }).signed).toBe(true);
    expect(why({ gave: "length" })).toEqual(["held", "evidence"]); expect(why({ say: 36, gave: "length" })).toEqual(["evidence"]); expect(why({ say: 35, evid: 0, gave: "length" })).toEqual(["evidence"]);
    expect(why({ say: 35 })).toEqual(["price"]); expect(why({ say: 35, gave: "gentle" })).toEqual(["price"]); expect(why({ pick: "Q", who: "city", say: 35, gave: "gentle" })).toEqual(["leg"]); expect(why({ who: "city", say: 35, gave: "cost" })).toEqual(["length"]);
  });

  it("answers every prediction from the state, not from the preset", () => {
    const ask = (which: string, b: P, table: [P, string][]) => { for (const [o, a] of table) expect(M.ANSWER({ ...b, ...o }, which), which + JSON.stringify(o)).toBe(a); };
    ask("throw", gun, [[{}, "same"], [{ tair: true }, "same"], [{ taim: 90 }, "same"]]); ask("couple", train, [[{}, "same"], [{ oil: true, cw: 4 }, "same"]]); ask("ram", ram, [[{}, "same"], [{ vR: 0 }, "same"], [{ mR: 0.00006 }, "same"]]);
    ask("crumple", nose, [[{}, "A"], [{ sB: 290 }, "B"], [{ sB: 800, lB: 1.2 }, "same"], [{ cv: 15 }, "B"], [{ sA: 50, lA: 0.2 }, "same"], [{ sA: 100, sB: 800 }, "B"]]);
    ask("build", stack, [[{}, "weakest"], [{ b1: "solid", b2: "solid", b3: "none", b4: "none" }, "none"], [{ b1: "none", b2: "none", b3: "none", b4: "none" }, "none"]]);
    ask("trial", job, [[{}, "two"], [{ tv: 20 }, "all"], [{ tv: 40 }, "none"], [{ tv: 45 }, "none"], [{ needle: 30 }, "none"], [{ needle: 30, tv: 30 }, "one"], [{ dQ: "alu" }, "one"]]);
    ask("promise", word, [[{}, "many"], [{ say: 37 }, "same"], [{ say: 15 }, "same"], [{ pick: "R" }, "same"], [{ pick: "R", say: 50 }, "many"], [{ evid: 45, say: 30 }, "less"], [{ dP: "foam,paper,paper,paper,paper,alu", evid: 15, say: 28 }, "many"]]);
    expect([M.WAIT({ ...gun, tF: 0 }, "throw"), M.WAIT({ ...train, cF: 0 }, "couple"), M.WAIT({ ...ram, vL: 0, vR: 0 }, "ram"), M.WAIT({ ...word, say: 35 }, "promise")]).toEqual(["push", "throttle", "meet", "speed"]);
    expect([gun, train, ram, stack, word].map((b, i) => M.WAIT(b, ["throw", "couple", "ram", "build", "promise"][i]))).toEqual([null, null, null, null, null]);
    expect([{ b1: "foam", b3: "tube" }, { b3: "tube", b4: "foam" }, { b2: "alu", b3: "alu" }, { b1: "none", b2: "none", b3: "none", b4: "solid" }].map((o) => M.WAIT({ ...stack, ...o }, "build"))).toEqual(["outer", "inner", "equal", "nofold"]);
  });

  it("holds the sheet's problems to the numbers", () => {
    expect(M.SUM.change(1000, 0.1, 5) / M.SUM.change(1000, 0.1, 100)).toBeCloseTo(20, 9); expect(M.SUM.change(180e3, 0.1, 10e3)).toBeCloseTo(1.8, 9); expect(M.SUM.change(180e3, 0.1, 1e3)).toBeCloseTo(18, 9);
    expect(M.SUM.accel(40e3, 40e3)).toBe(1); expect(M.SUM.accel(80e3, 80e3)).toBe(1); expect(M.SUM.together(10, 10, 1, -10)).toBeCloseTo(8.18, 2);
    expect(15.6 / 0.078 / 9.81).toBeCloseTo(20.4, 1); expect(15.6 / 0.027 / 9.81).toBeCloseTo(58.9, 1); expect(36.4 / 18.2).toBe(2);
  });
});
