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
    liftStart: (p: P) => Lift; liftStep: (L: Lift, p: P, dt: number) => Lift; legEnd: (p: P, k: number) => number; legTrue: (p: P, k: number) => number; slopes: (p: P) => number[];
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
      expect(M.ANSWER(p, "brake")).toBe("four"); expect(o.four).toBeCloseTo(M.stopping(mph, 2.5, road).brake, 9);
      expect(o.same).toBeLessThan(o.double); expect(o.double).toBeLessThan(o.four);
    }
    expect(M.brakeOptions(brake).same).toBeCloseTo(6.1, 1); expect(M.brakeOptions(brake).four).toBeCloseTo(24.4, 1);
  });

  it("holds the sheet's problems and quiz to the numbers", () => {
    expect(Math.hypot(60, 80)).toBe(100); expect((48 + 48) / 0.04 / 60).toBeCloseTo(40, 9);
    expect(326 / 66).toBeCloseTo(4.9, 1);                                                      // Bailong Elevator
    expect(2.6 / 3.6).toBeCloseTo(0.72, 2); expect(300 / 3.6).toBeCloseTo(83.3, 1); expect(83 / 0.72).toBeCloseTo(115, 0);   // N700S
    expect(100 / 9.58).toBeCloseTo(10.4, 1);
  });
});
