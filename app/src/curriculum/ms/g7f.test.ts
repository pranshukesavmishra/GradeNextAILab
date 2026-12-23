import { describe, expect, it } from "vitest";
import { engine, defs } from "./engine";

type P = Record<string, unknown>;
type Any = (...a: unknown[]) => unknown;
/* a value published as v, matched within a share of it */
const near = (got: number, v: number, share: number) => { expect(got).toBeGreaterThan(v * (1 - share)); expect(got).toBeLessThan(v * (1 + share)); };

/* 7F-1 — sources are listed in docs/labs/7f.md under "Sources of 7F-1" by the marks S1, S2 … */
describe("7F-1 Hazards and Their Reach — the models", () => {
  type Flood = { peakH: number; peakQ: number; tAfterRainH: number; rises: boolean; flooded: boolean; balance: number };
  type HZ = {
    pgvCms: (M: number, d: number, s?: string) => number; pgaG: (M: number, d: number, s?: string | number) => number; softFactor: (M: number, d: number) => number; mmiFromPgv: (v: number) => number; energyRatio: (d: number) => number;
    runoffMm: (p: number, cn: number) => number; flood: (o: P) => Flood; bankfullQ: () => number; spreadRate: (o: P) => number; fireArrival: (o: P) => { t: Float64Array };
    newmarkCm: (ac: number, a: number, M: number) => number; landslide: (o: P) => { fs: number; slides: boolean };
  };
  type Wave = { e: Float64Array; u: Float64Array; t: number; pk: Float64Array };
  const M = engine.InsightLab.models["g7f-hazards"] as unknown as {
    HZ: HZ; pgvAt: (m: number, x: number) => number; pgvRock: (m: number, d: number) => number; pgvMud: (m: number, d: number) => number; mmiOf: (v: number) => number;
    record: (m: number, x: number) => Float64Array; arrivals: (x: number) => { p: number; s: number }; RECN: number; crack: (m: number) => { L: number; W: number };
    seaOf: () => { h: Float64Array; n: number; row: number; harb: number; edge: number; shore: number; dt: number; depth: (x: number) => number }; SEA: { nx: number; ny: number; dx: number };
    waveNew: (p: P) => Wave; waveStep: (w: Wave) => void; readAt: (w: Wave, x: number, f: string) => number; xOf: (i: number) => number; speedAt: (x: number) => number;
    valley: (p: P) => { R: Flood; area: number; town: number; beads: unknown[] }; CA: { towns: Record<string, { name: string; c: Record<string, number> }> }; topOf: (t: string) => string; caOf: (t: string) => { quake: number[] };
    RE: Record<string, { w: number; d: number }>; spanAt: (h: string, t: number) => number; judge: (h: string, w: number, t: number) => string; timeSay: (t: number) => string; spanSay: (w: number) => string;
    PREDICT: Record<string, { ask: Any; options: unknown; answer: Any; done: Any; why: Any }>;
  };
  const H = M.HZ, def = defs.find((d) => d.id === "g7f-hazards")! as unknown as { params: P; setup: (S: P) => void; step: (S: P, dt: number) => void };
  const run = (p: P, secs: number) => { const S: P = { p: { ...def.params, ...p }, t: 0 }; def.setup(S); for (let k = 0; k < secs * 20; k++) def.step(S, 0.05); return S; };

  it("shaking: the published equations, checked against OpenQuake's code and the 1989 bay records", () => {
    near(H.pgvCms(6.9, 20, "rock"), 11.2, 0.03);
    near(H.pgvCms(6.9, 40, "mud"), 18.6, 0.03);
    near(H.pgaG(6.9, 81.6, 130) / H.pgaG(6.9, 79.3, 880), 0.16 / 0.06, 0.15);       // Treasure Island over Yerba Buena, 1989 (S4)
    near(H.energyRatio(1), 31.6, 0.01);                                              // one magnitude step (S7)
    for (const s of ["rock", "mud"]) for (let m = 4.5; m <= 8; m += 0.5) for (let d = 5; d < 100; d += 5) expect(H.pgvCms(m, d + 5, s)).toBeLessThan(H.pgvCms(m, d, s));
    for (let d = 5; d < 100; d += 5) { expect(H.softFactor(6.9, d)).toBeGreaterThan(1); expect(H.softFactor(6.9, d + 5)).toBeGreaterThanOrEqual(H.softFactor(6.9, d) - 1e-9); }
  });

  it("the pens draw what the numbers say: peak, arrival, and quiet before the first wave", () => {
    for (const [m, x] of [[4.5, -12], [6.9, -20], [6.9, 40], [8, 60]]) {
      const D = M.record(m, x), a = M.arrivals(x); let pk = 0, early = 0; D.forEach((v, i) => { pk = Math.max(pk, Math.abs(v)); if (i * 0.02 < a.p - 0.3) early = Math.max(early, Math.abs(v)); });
      expect(pk).toBeCloseTo(M.pgvAt(m, x), 6); expect(early).toBeLessThan(0.05 * pk); expect(D.length).toBe(M.RECN);
    }
  });

  it("damage waits for the shaking that causes it, and is the same for the same shaking on either ground", () => {
    const X = M as unknown as { harmOf: (I: number, i: number) => number; crossT: (R: Float64Array, I: number) => number };
    for (const [m, x] of [[6.9, -16], [7.6, 32], [8, -14]]) { const R = M.record(m, x), top = M.mmiOf(M.pgvAt(m, x)); let last = 0;
      for (let I = 3; I < top; I += 0.5) { const t = X.crossT(R, I); expect(t).toBeGreaterThanOrEqual(last); expect(t).toBeGreaterThan(M.arrivals(x).p - 0.3); let pk = 0; for (let j = 0; j < Math.round(t / 0.02); j++) pk = Math.max(pk, Math.abs(R[j])); if (pk > 0.05) expect(M.mmiOf(pk)).toBeLessThan(I); last = t; }
      expect(X.crossT(R, top + 0.05)).toBe(Infinity); }
    expect(X.harmOf(6.8, 0)).toBe(0); expect(X.harmOf(7.8, 0)).toBeCloseTo(1, 9); expect(X.harmOf(7.4, 2)).toBeLessThan(X.harmOf(7.4, 0));
  });

  it("two hillsides: water loosens the grip, dry ground holds, and the drawn soil keeps its volume", () => {
    const X = M as unknown as { hillOf: (p: P, k: number) => { fs: number; cm: number; slides: boolean; go: number }; soilAt: (u: number) => { X: number[]; w: number; moved: number[] } };
    const at = (m: number, d: number, wet: number) => X.hillOf({ M: m, dh: d, wetA: wet, wetB: 0 }, 0);
    near(at(6.9, 10, 0).fs, 1.59, 0.02); near(at(6.9, 10, 100).fs, 1.04, 0.02);
    expect(at(6.9, 10, 0).slides).toBe(false); expect(at(6.9, 10, 100).slides).toBe(true);
    for (const m of [4.5, 6, 6.9, 8]) for (const d of [5, 10, 30, 60]) {
      let grip = Infinity, slip = -1; for (let w = 0; w <= 100; w += 10) { const o = at(m, d, w); expect(Number.isFinite(o.cm)).toBe(true); expect(o.fs).toBeLessThanOrEqual(grip); expect(o.cm).toBeGreaterThanOrEqual(slip); grip = o.fs; slip = o.cm; }
      expect(at(m, d, 0).slides).toBe(false);
    }
    let last = X.soilAt(0).moved; expect(Math.max(...last.map(Math.abs))).toBeLessThan(1e-9);
    for (let u = 0.05; u <= 1.0001; u += 0.05) { const z = X.soilAt(u); expect(z.X.length).toBe(80); z.moved.forEach((v, i) => expect(v).toBeGreaterThanOrEqual(last[i] - 1e-9)); last = z.moved; }
    for (const [wetB, want] of [[0, "none"], [100, "B"]] as [number, string][]) expect(M.PREDICT.geologic.answer(run({ setup: "geologic", geo: "hills", wetB }, 0.1))).toBe(want);
  });

  it("California: each town's own nearest fault, and a post never rises before its hazard arrives", () => {
    const X = M as unknown as { caOf: (t: string) => { x: number; y: number; quake: number[]; M: number; F: { name: string; under?: number; buried?: number } }; arriveAt: (t: string, k: string) => number };
    /* km from the state copy of the USGS 2023 fault model (C6 in docs/labs/7f.md), measured by a second program */
    const KM: Record<string, [string, number]> = { eureka: ["Little Salmon", 7.1], redding: ["Hat Creek", 84.1], santarosa: ["Rodgers Creek", 1.9], sacramento: ["Great Valley", 44.3], sanfrancisco: ["San Andreas", 12.3], placerville: ["Genoa", 84.5], fresno: ["Great Valley", 64.8], mammoth: ["Hilton Creek", 7.4], losangeles: ["Upper Elysian Park", 1.9], sanbernardino: ["San Jacinto", 3.0], sandiego: ["Rose Canyon", 0.7] };
    for (const [t, [name, km]] of Object.entries(KM)) { const c = X.caOf(t); expect(c.F.name).toContain(name); expect(Math.abs(c.quake[0] - km)).toBeLessThan(1 + 0.04 * km); }
    expect(X.caOf("crescent").F.under).toBe(1);
    for (const t of Object.keys(M.CA.towns)) for (const k of ["quake", "flood", "fire", "tsunami", "volcano"]) { const a = X.arriveAt(t, k); expect(a).toBeGreaterThanOrEqual(0.05); expect(a).toBeLessThanOrEqual(0.88); }
    const order = ["crescent", "eureka", "sanfrancisco", "losangeles", "sandiego"].map((t) => X.arriveAt(t, "tsunami")); for (let i = 1; i < order.length; i++) expect(order[i]).toBeGreaterThan(order[i - 1]);
    expect(X.arriveAt("placerville", "quake")).toBeGreaterThan(X.arriveAt("sacramento", "quake"));
  });

  it("round 2: ash stops short of a town the maps leave out, and every run ends in 30 s", () => {
    const X = M as unknown as { ashReach: (t: string) => number; caOf: (t: string) => { volcano: number[] } };
    for (const [t, q] of Object.entries(M.CA.towns)) if (!q.c.volcano) expect(X.ashReach(t)).toBeLessThan(0.7 * X.caOf(t).volcano[0]);
    const sets: P[] = [{}, { M: 7.8 }, { xa: 30, xb: 30 }, { geo: "hills" }, { geo: "hills", dh: 60 }, { setup: "weather" }, { setup: "weather", burn: true }, { setup: "weather", hrs: 6 }, { setup: "weather", hrs: 6, burn: true, soil: "wet" }, { setup: "weather", hrs: 6, burn: true, sx: 3 }, { M: 8, xa: 60, xb: 60 }, { setup: "tsunami" }, { setup: "tsunami", from: "japan" }, { setup: "california", wake: "all" }, { setup: "california", wake: "fire" }];
    for (const p of sets) { const S = run(p, 0), q = M.PREDICT[(S.p as P).setup as string]; let k = 0; while (k < 900 && !q.done(S)) { def.step(S, 0.05); k++; } expect([JSON.stringify(p), k * 0.05 <= 30.01]).toEqual([JSON.stringify(p), true]); }
  }, 60000);

  /* Round 3 sent this lab back to its sheet because sentences written for the default run were shown at other settings. These two tests sweep what is SAID. */
  it("what the tsunami tab says is true for every lift: never a height below zero, taller toward the shore, and the finding comes after the first wave's highest water", () => {
    const X = M as unknown as { track: (S: P) => { h: number | null; y: number } | null; saySea: (S: P, h: boolean, t: unknown) => string; seaEnd: (p: P) => number };
    const s0 = M.seaOf(), xh = M.xOf(s0.harb), Q = M.PREDICT.tsunami;
    for (const p of [-5, -4, -3, -2, -1, 1, 2, 3, 4, 5].map((lift) => ({ lift }) as P).concat([{ from: "japan" }, { lift: 0, side: 5 }, { lift: 0, side: 0 }])) {
      const S = run({ setup: "tsunami", ...p }, 0), W = S.W2 as Wave, tag = JSON.stringify(p); let last = 0, said = "", shown = 0;
      for (let k = 0; k < 640; k++) { def.step(S, 0.05); const t = X.track(S); said = X.saySea(S, false, t); expect(said, tag).not.toMatch(/[-\u2212]\d|NaN|undefined/); if (t && t.h != null) { expect(t.h, tag).toBeGreaterThan(0); expect(t.h, tag + " at " + W.t).toBeGreaterThanOrEqual(last); expect(Math.abs(t.h - t.y), tag + " at " + W.t).toBeLessThan(0.05 + 0.16 * t.h); last = t.h; shown++; } if (/only|grows/.test(said)) expect(t && t.h != null && t.h > 0, tag).toBe(true); }
      expect(Q.done(S), tag).toBe(true);
      const top = M.readAt(W, xh, "pk"), ship = M.readAt(W, (S.p as P).ship as number, "pk");
      if (p.from || p.lift) { expect(Q.answer(S)).toBe("slow"); expect(top, tag).toBeGreaterThan(1.2 * ship); expect(said).toContain(top.toFixed(1)); const w = M.waveNew(S.p as P), end = X.seaEnd(S.p as P); while (w.t < end) M.waveStep(w); const then = M.readAt(w, xh, "pk"); expect(M.readAt(w, xh, "e"), tag + " still rising").toBeLessThan(then); while (w.t < end + 240) M.waveStep(w); expect(M.readAt(w, xh, "pk"), tag).toBeLessThan(1.03 * then); if (!p.from) expect(said).toContain("Later waves can be higher"); } else { expect(Q.answer(S)).toBe("none"); /* 5 m sideways lifts the harbour a twentieth of what 5 m upward does */ const w = M.waveNew({ setup: "tsunami", from: "floor", lift: 5, side: 0, ship: -150 }); while (w.t < 1620) M.waveStep(w); expect(top).toBeLessThan(M.readAt(w, xh, "pk") / 20); }
      if (p.from || (p.lift as number) > 0) expect(shown, tag).toBeGreaterThan(40);
    }
  }, 120000);

  it("what the weather tab says is true wherever the storm stands: who gets rain, how far off the town is, and what the river did", () => {
    const X = M as unknown as { townMm: (p: P) => number; rainAt: (p: P) => { hills: boolean; town: boolean; on: string; km: number }; sayWeather: (S: P, h: boolean) => string }, Q = M.PREDICT.weather, wt = (H as unknown as { stormWeight: (s: P, x: number, y: number) => number }).stormWeight, seen = new Set<string>();
    for (const burn of [false, true]) for (const mm of [0, 60, 150]) for (let sx = 3; sx <= 38; sx += burn ? 7 : 1) for (const sy of burn ? [-4, 0, 4] : [-4, -3, -2, -1, 0, 1, 2, 3, 4]) {
      const S = run({ setup: "weather", sx, sy, mm, burn }, 0.1), p = S.p as P, V = S.V as { R: Flood & { h: Float64Array } }, st = { x: sx, y: sy, rKm: 7 }, tag = JSON.stringify([burn, mm, sx, sy]), T0 = Math.max(...[34.6, 36, 37.5, 39.5].flatMap((x) => [-1.7, 0, 1.7].map((y) => wt(st, x, y)))) * mm, all: string[] = [];
      for (const stH of [0, 0.4, 1.9, 2.1, 4, 6, 9, 12]) for (const hush of [true, false]) { S.ts = 5; S.stH = stH; all.push(X.sayWeather(S, hush)); }
      all.push(String(Q.ask(S)), String(Q.why(S)));
      for (const q of all) {
        expect(q, tag).not.toMatch(/NaN|undefined|-\d/);
        if (/sky is clear|not a drop/.test(q)) expect(T0, tag + q).toBeLessThan(1.5 + 0.02 * mm);
        const mmT = X.townMm(p); if (/on the town|and the town/.test(q) && !/cloud stands/.test(q)) expect(Math.round(mmT), tag + q).toBeGreaterThanOrEqual(1); if (mm > 0 && /It rains on/.test(q) && !/town/.test(q)) expect(Math.round(mmT), tag + q).toBe(0); if (mm === 0) expect(q, tag).not.toMatch(/It rains|storm stands|0 mm/);
        if (/hills stay dry|they stayed dry/.test(q)) expect(X.rainAt(p).hills, tag + q).toBe(false);
        if (/over its bank/.test(q)) expect(V.R.peakH, tag).toBeGreaterThan(3); if (/inside its bank/.test(q)) expect(V.R.peakH, tag).toBeLessThanOrEqual(3);
        const km = q.match(/town, (\d+) km away/); if (km) expect(Math.abs(+km[1] - Math.hypot(37 - sx, sy)), tag).toBeLessThan(0.51);
        seen.add(q.replace(/[\d.]+/g, "#")); }
    }
    expect(seen.size).toBeGreaterThan(20);
  }, 120000);

  it("what the earthquake, hillside and California headlines say is true at every moment of every setting", () => {
    const X = M as unknown as { sayTowns: (S: P, h: boolean) => string; sayHills: (S: P, h: boolean) => string; sayCal: (S: P, h: boolean) => string; hillOf: (p: P, k: number) => { slides: boolean; go: number }; arriveAt: (t: string, k: string) => number; caOf: (t: string) => { quake: number[]; volcano: number[]; F: { name: string } } };
    for (const m of [4.5, 6, 6.9, 8]) for (const [xa, xb] of [[14, 12], [16, 32], [30, 30], [60, 12], [60, 60]]) {
      const S = run({ setup: "geologic", M: m, xa, xb }, 0), Q = M.PREDICT.geologic, a = M.pgvAt(m, -xa), b = M.pgvAt(m, xb), tag = [m, xa, xb].join(); let q = "", k = 0;
      expect(X.sayTowns(S, true)).toContain("about to strike");
      for (; k < 620 && !Q.done(S); k++) { def.step(S, 0.05); q = X.sayTowns(S, false); const t = Math.max(0, ((S.ts as number) - 1) * 2); expect(q, tag).not.toMatch(/NaN|undefined/); if (!Q.done(S)) expect(q, tag).not.toMatch(/harder|equally/); const out = q.match(/are (\d+) km out/); if (out) expect(+out[1], tag).toBeLessThanOrEqual(Math.min(xa, xb) + 0.5); if (/Both towns are shaking/.test(q)) expect(t, tag).toBeGreaterThan(M.arrivals(Math.max(xa, xb)).s - 6); }
      q = X.sayTowns(S, false); const ans = Q.answer(S); if (/Town B shook|the mud still/.test(q)) { expect(ans, tag).toBe("B"); expect(b).toBeGreaterThan(1.1 * a); } else if (/Town A shook|the rock still/.test(q)) { expect(ans, tag).toBe("A"); expect(a).toBeGreaterThan(1.1 * b); } else expect(ans, tag + q).toBe("same");
    }
    for (const m of [4.5, 6.9, 8]) for (const dh of [5, 30, 60]) for (const [wetA, wetB] of [[0, 0], [0, 100], [100, 0], [100, 100], [80, 90]]) {
      const S = run({ setup: "geologic", geo: "hills", M: m, dh, wetA, wetB }, 0), [A, B] = [0, 1].map((i) => X.hillOf(S.p as P, i)); for (let k = 0; k < 620; k++) { def.step(S, 0.05); const q = X.sayHills(S, false); if ((S.ts as number) - 1 < A.go) expect(q).not.toMatch(/loose|hold/); }
      const q = X.sayHills(S, false); expect(q).toBe(A.slides && B.slides ? "Both hillsides have broken loose" : A.slides ? "Hill A has broken loose; Hill B holds" : B.slides ? "Hill B has broken loose; Hill A holds" : "Both hillsides hold");
    }
    for (const [town, T] of Object.entries(M.CA.towns)) for (const wake of ["quake", "flood", "fire", "tsunami", "volcano", "all"]) {
      const S = run({ setup: "california", town, wake }, 0), Q = M.PREDICT.california, seen: string[] = []; for (let k = 0; k < 620 && !Q.done(S); k++) { def.step(S, 0.05); const q = X.sayCal(S, false), u = ((S.ts as number) - (S.t0 as number)) / 4.4, cur = S.cur as string; seen.push(q); expect(q, town).not.toMatch(/NaN|undefined/);
        if (/has reached/.test(q)) { expect(u, town + cur).toBeGreaterThanOrEqual(X.arriveAt(town, cur) - 1e-9); expect(cur === "tsunami" ? T.c.tsunami : 1, town).toBeGreaterThan(0); }
        if (/inland sea/.test(q)) expect(town).toBe("sacramento"); if (/far from/.test(q)) expect(T.c.tsunami, town).toBe(0); if (/can fall on/.test(q)) expect(T.c.volcano, town).toBeGreaterThan(1); if (/edge of/.test(q)) expect(T.c.fire, town).toBe(3); if (/low ground round/.test(q)) expect((T as unknown as { z: number }).z, town).toBeLessThan(500); if (/only the creeks/.test(q)) expect((T as unknown as { z: number }).z, town).toBeGreaterThan(500); expect(q).not.toMatch(/ and .* and /); if (/stands above the water/.test(q)) expect(T.c.flood, town).toBe(0); const km = q.match(/is (\d+) km away/); if (km) expect(Math.abs(+km[1] - X.caOf(town).volcano[0])).toBeLessThan(0.51); }
      const end = X.sayCal(S, false); if (wake === "all") { const b = M.topOf(town); expect(end, town).toMatch(b === "none" ? /stand level at the top/ : /stands highest/); expect(Q.answer(S)).toBe(b); } else expect(end, town).toContain(["not on the map", "low", "medium", "high"][T.c[wake]]);
    }
  }, 120000);

  it("quiet means quiet for good: said once, never taken back, and only after that town's highest swing (120 pairs)", () => {
    const X = M as unknown as { sayTowns: (S: P, h: boolean) => string; quietAt: (R: Float64Array) => number }; let said = 0;
    for (const m of [5, 6, 6.9, 7.8, 8]) for (const xa of [14, 25, 45, 60]) for (const xb of [12, 20, 30, 40, 50, 60]) {
      const S: P = { p: { ...def.params, setup: "geologic", M: m, xa, xb }, rA: M.record(m, -xa), rB: M.record(m, xb) }, tag = [m, xa, xb].join(), R = [S.rA, S.rB] as Float64Array[], pk = R.map((r) => r.reduce((a, v) => Math.max(a, Math.abs(v)), 0)), top = R.map((r, i) => r.findIndex((v) => Math.abs(v) >= pk[i] - 1e-12) * 0.02); let stage = 0;
      for (let ts = 1; ts < 38; ts += 0.1) { S.ts = ts; const q = X.sayTowns(S, false), t = (ts - 1) * 2; if (!/quiet|Both towns are shaking/.test(q)) { if (stage) break; continue; } const now = /Both towns are quiet/.test(q) ? 2 : /quiet/.test(q) ? 1 : 0; expect(now, tag + " at " + t).toBeGreaterThanOrEqual(stage); stage = now;
        if (now) { said++; const k = /Town A is quiet/.test(q) ? 0 : 1, from = Math.round(t / 0.02); expect(t, tag).toBeGreaterThan(top[k]); for (let j = from; j < R[k].length; j += 5) if (Math.abs(R[k][j]) >= 0.25 * pk[k]) throw Error(tag + " swings again at " + j * 0.02); } }
    }
    expect(said).toBeGreaterThan(100);
  }, 60000);

  it("with a finger on a phone every event can be photographed: at least 6 px of the clock's rail hold each good moment", () => {
    const X = M as unknown as { clockAt: (h: string, raw: number) => number }, px = 7.5 / 250;   // 4 px of drag moved the clock by 0.12: the critic's measure at 390 px
    for (const h of Object.keys(M.RE)) { let run = 0, best = 0, last = -1; for (let i = 0; i <= 250; i++) { const l = X.clockAt(h, i * px); expect(l, h).toBeGreaterThanOrEqual(last - 0.021); last = l; expect(Math.abs(l - i * px), h).toBeLessThan(0.2); if (M.judge(h, M.RE[h].w * 1.5, 10 ** l) === "good") { run++; best = Math.max(best, run); } else run = 0; } expect(best, h).toBeGreaterThanOrEqual(6); }
  });

  it("every sum in Go deeper works out from the numbers it prints, for all towns, storms, ships and widths", () => {
    const X = M as unknown as { equation: (S: P) => string; caOf: (t: string) => { quake: number[]; F: { under?: number } } }, plain = (h: string) => h.replace(/<small>.*?<\/small>/g, " ").replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\u2212/g, "-").replace(/,(?=\d{3})/g, "").replace(/\s+/g, " ");
    const nums = (h: string) => (plain(h).match(/\d+(\.\d+)?/g) || []).map(Number), at = (p: P, secs = 40) => { const S = run(p, 0); for (let k = 0; k < secs * 20; k++) def.step(S, 0.05); return X.equation(S); }, ok = (q: string, got: number, shown: number, tag: string) => { expect(Math.abs(got - shown), tag + " " + plain(q)).toBeLessThan(/\u2248/.test(q) ? 0.03 * shown + 0.06 : 0.5001 * 10 ** -(String(shown).split(".")[1] || "").length); };   // "=" only where the printed result is the rounded sum
    for (const town of Object.keys(M.CA.towns)) { const q = at({ setup: "california", town, wake: "quake" }, 8), c = X.caOf(town); if (c.F.under) { expect(q).toContain("slopes down under"); expect(q).not.toMatch(/\d/); } else { const [km, v, t] = nums(q); expect(km, town).toBe(Math.round(c.quake[0])); expect(v).toBe(3.5); ok(q, km / v, t, town); } }
    for (const m of [4.5, 6, 6.9, 8]) for (const xb of [12, 32, 60]) { const q = at({ setup: "geologic", M: m, xb }), [r, k, b] = nums(q); ok(q, r * k, b, m + "/" + xb); }
    for (const sx of [3, 14, 28, 38]) for (const mm of [10, 60, 150]) for (const soil of ["dry", "wet"]) { const q = at({ setup: "weather", sx, mm, soil }), [f, i, o] = nums(q); expect(Math.abs(f - i - o), plain(q)).toBeLessThan(0.0501); }
    for (const ship of [-190, -150, -105, -60, -30]) { const q = at({ setup: "tsunami", ship }, 32), n = nums(q); ok(q, Math.sqrt(9.8 * n[1]), n[2], "ship " + ship); ok(q, n[2] * 3.6, n[3], "ship " + ship); }
  }, 120000);

  it("every number in the guided steps is the model's", () => {
    const W = (def as unknown as { walkthrough: { title: string; ask: string; reveal: string; params: P }[] }).walkthrough, step = (t: string) => W.find((q) => q.title === t)!, X = M as unknown as { rainAt: (p: P) => { km: number }; quietAt: (R: Float64Array) => number }, s0 = M.seaOf();
    const near60 = step("How far must the mud town move?"); expect(near60.reveal).toContain("near 60 km"); const eq = (x: number) => M.PREDICT.geologic.answer(run({ ...near60.params, xb: x }, 0.1)); expect(eq(60)).toBe("same"); expect(eq(50)).toBe("B"); expect(eq(46)).toBe("B");
    const w = step("How long does the water take?"), wp = { ...def.params, ...w.params }; expect(w.ask).toContain("stands " + X.rainAt(wp).km + " km up"); expect(w.ask).toContain("lasts " + wp.hrs + " hours"); expect(w.reveal).toContain("three and a half"); expect(Math.abs(M.valley(wp).R.tAfterRainH - 3.5)).toBeLessThan(0.35);
    const f = M.valley({ ...def.params, ...step("After the fire").params }), g = M.valley({ ...def.params, setup: "weather" }); expect(H.runoffMm(60, 90) / 60).toBeGreaterThan(0.5); expect(f.R.peakH).toBeGreaterThan(g.R.peakH); expect(f.R.tAfterRainH).toBeLessThan(g.R.tAfterRainH);
    const ship = run({ ...def.params, ...step("Where is a ship safest?").params }, 0); for (let k = 0; k < 640; k++) def.step(ship, 0.05); const up = M.readAt(ship.W2 as Wave, -160, "pk"); expect(up).toBeGreaterThan(0.8); expect(up).toBeLessThan(2.3); expect(M.readAt(ship.W2 as Wave, M.xOf(s0.harb), "pk")).toBeGreaterThan(2 * up);
    const side = step("Sideways"); expect(side.ask).toContain((side.params.side as number) + " m sideways");
    expect(M.CA.towns.crescent.c).toMatchObject({ quake: 3, tsunami: 3 }); expect(M.CA.towns.crescent.c.flood).toBeLessThan(M.CA.towns.sacramento.c.flood); expect(M.topOf("sacramento")).toBe("flood");
    expect(M.RE.quake.w / 2).toBeGreaterThan(300); expect(Math.abs(M.RE.quake.w / 2 / 3.3 - 100)).toBeLessThan(8);
  }, 60000);

  it("the board's line never asks for a photograph that already hangs", () => {
    const X = M as unknown as { sayBoard: (S: P) => string }, all = Object.keys(M.RE);
    for (const haz of all) { const p = { ...def.params, setup: "reach", haz, lw: Math.log10(M.RE[haz].w * 1.5), lt: Math.log10(M.RE[haz].d * 0.99) }; expect(X.sayBoard({ p, shots: {} })).toContain("press the shutter"); expect(X.sayBoard({ p, shots: { [haz]: {} } })).toMatch(/choose the next event . 1 of 6/); expect(X.sayBoard({ p, shots: Object.fromEntries(all.map((h) => [h, {}])) })).toContain("all six are on the board"); expect(X.sayBoard({ p: { ...p, lt: 0 }, shots: {} })).not.toMatch(/^0 /); }
  });

  it("the line under the photo board says what the shutter will do", () => {
    const X = M as unknown as { sayShot: (h: string, w: number, t: number) => string };
    for (const h of Object.keys(M.RE)) for (let l = 0; l <= 7.5; l += 0.1) for (const w of [0.3, 3, 40, 700, 9000, 25000]) expect(/press the shutter/.test(X.sayShot(h, w, 10 ** l)), h + l + "/" + w).toBe(M.judge(h, w, 10 ** l) === "good");
  });

  it("a photograph is good only at the event's full width, and each event leaves at least four steps of the slider to catch it", () => {
    for (const h of Object.keys(M.RE)) { let good = 0; for (let l = 0; l <= 7.5; l += 0.02) { const t = 10 ** l, j = M.judge(h, M.RE[h].w * 1.5, t); if (j === "good") { good++; expect(M.spanAt(h, t), h).toBeGreaterThanOrEqual(0.95 * M.RE[h].w); } if (M.spanAt(h, t) < 0.9 * M.RE[h].w && t < M.RE[h].d) expect(j, h).toBe("early"); } expect(good, h).toBeGreaterThanOrEqual(4); }
  });

  it("flood: NRCS runoff, Manning's river, water kept, and the peak hours after the rain", () => {
    near(H.runoffMm(60, 60), 3.5, 0.03); near(H.runoffMm(60, 90), 35.8, 0.01);          // S11, S12
    near(H.bankfullQ(), 120 * (120 / 46) ** (2 / 3) * Math.sqrt(0.0006) / 0.035, 1e-6);
    const all = new Float64Array(400).fill(1);
    for (const burnt of [null, all]) for (const mm of [10, 60, 150]) for (const hours of [1, 2, 6]) for (const x of [3, 14, 26]) for (const y of [-4, 0, 4]) {
      const r = H.flood({ burnt, storm: { x, y, mm, hours } }); near(r.balance, 1, 0.02); if (r.flooded) expect(r.tAfterRainH).toBeGreaterThan(1.5);
    }
    expect(H.flood({}).flooded).toBe(false); expect(H.flood({ burnt: all }).flooded).toBe(true);
  });

  it("the month before: wet soil sheds more and lifts the river higher, dry soil drinks more, and the panes agree with the river", () => {
    const peak = (soil: string, burn = false) => M.valley({ ...def.params, setup: "weather", soil, burn }).R;
    for (const b of [false, true]) { const [d, n, w] = ["dry", "normal", "wet"].map((q) => peak(q, b).peakH); expect(n).toBeGreaterThanOrEqual(d); expect(w).toBeGreaterThan(n); }
    const cn = (H as unknown as { cnWet: (c: number, s: string) => number }).cnWet;
    for (const c of [60, 90]) { expect(cn(c, "normal")).toBe(c); expect(cn(c, "dry")).toBeLessThan(c); expect(cn(c, "wet")).toBeGreaterThan(c); expect(cn(c, "wet")).toBeLessThan(100); }
    expect(H.runoffMm(60, cn(60, "wet"))).toBeGreaterThan(3 * H.runoffMm(60, 60));
  });

  it("fire: Anderson's published spread rates, faster with the wind and uphill", () => {
    const ch = 20.1168 / 3600;
    for (const [fuel, e] of [["grass", 78], ["chaparral", 75], ["forest", 7.9]] as [string, number][]) near(H.spreadRate({ fuel, mDead: 0.08, mLive: 1, wind: 5 * 0.44704 }) / ch, e, 0.06);
    const F = H.fireArrival({ nx: 80, ny: 80, dx: 100, height: (_: number, j: number) => j * 40, windKmh: 0, ignite: [[40, 40]] });
    expect(F.t[30 * 80 + 40] / F.t[50 * 80 + 40]).toBeGreaterThan(2);
    const calm = M.valley({ ...def.params, burn: true, wind: 0 }), wild = M.valley({ ...def.params, burn: true, wind: 60 }); expect(wild.area).toBeGreaterThan(calm.area); expect(wild.area).toBeLessThanOrEqual(300);
  });

  it("tsunami: water kept, the right speed, slower and taller on the shelf, none from a sideways slip", () => {
    const s = M.seaOf(), W = M.waveNew({ lift: 3, side: 0, from: "floor" }), vol = () => { let v = 0; for (let k = 0; k < s.n; k++) if (s.h[k]) v += W.e[k]; return v; }, v0 = vol();
    while (W.t < 60) M.waveStep(W); near(vol(), v0, 0.02);
    near(M.speedAt(-105), Math.sqrt(9.81 * s.depth(-105)) * 3.6, 1e-9); expect(M.speedAt(-105)).toBeGreaterThan(550); expect(M.speedAt(-105)).toBeLessThan(700);
    while (W.t < 27 * 60) M.waveStep(W); const deep = M.readAt(W, -45, "pk"), harb = M.readAt(W, M.xOf(s.harb), "pk");
    expect(deep).toBeGreaterThan(1); expect(deep).toBeLessThan(3); expect(harb).toBeGreaterThan(1.8 * deep); expect(harb).toBeLessThan(15);
    const first = (p: P) => { const W = M.waveNew(p); let hi = 0, t = 0; while (W.t < 27 * 60) { M.waveStep(W); const v = M.readAt(W, M.xOf(s.harb), "e"); if (v > hi) { hi = v; t = W.t / 60; } } return [hi, t]; };
    const up = first({ lift: 5, side: 0, from: "floor" }), over = first({ lift: 0, side: 5, from: "floor" }); expect(over[0]).toBeLessThan(0.12 * up[0]); near(up[1], 25, 0.12);      // published: first crest from Cascadia about 25 min after the slip
    const still = M.waveNew({ lift: 0, side: 0, from: "floor" }); for (let k = 0; k < 50; k++) M.waveStep(still); expect(Math.max(...still.e.map(Math.abs))).toBe(0);
  });

  it("California and the six events: every class is 0 to 3, and every hazard can be caught whole", () => {
    for (const t of Object.values(M.CA.towns)) for (const h of ["quake", "flood", "fire", "tsunami", "volcano"]) expect([0, 1, 2, 3]).toContain(t.c[h]);
    expect(M.topOf("sacramento")).toBe("flood");
    for (const h of Object.keys(M.RE)) { const e = M.RE[h]; expect(M.judge(h, Math.min(25000, e.w * 1.5), e.d * 0.98), h).toBe("good"); expect(M.judge(h, e.w * 1.5, e.d * 1.2), h).toBe("over"); expect(M.judge(h, e.w * 0.3, e.d * 0.98), h).toBe("close"); }
    expect([M.timeSay(3600), M.timeSay(60), M.timeSay(86400), M.spanSay(0.5), M.spanSay(16000)]).toEqual(["1 hour", "1 minute", "1 day", "500 m", "16,000 km"]);
  });

  it("every prediction has a true answer among its options, at the ends of its controls", () => {
    const sets: P[] = [{}, { M: 4.5, xa: 12, xb: 14 }, { M: 8, xa: 60, xb: 60 }, { xa: 12, xb: 58 }, { setup: "weather" }, { setup: "weather", mm: 0 }, { setup: "weather", mm: 150, hrs: 6 }, { setup: "weather", sx: 38 }, { setup: "weather", burn: true }, { setup: "weather", burn: true, mm: 0 },
      { setup: "tsunami" }, { setup: "tsunami", lift: 0, side: 5 }, { setup: "tsunami", lift: 0, side: 0 }, { setup: "tsunami", from: "japan" }, { setup: "california" }, { setup: "california", town: "mammoth" }, { setup: "california", wake: "fire" }, { setup: "reach" }];
    for (const p of sets) { const S = run(p, 0.1), q = M.PREDICT[S.p ? String((S.p as P).setup) : ""], o = (typeof q.options === "function" ? (q.options as Any)(S) : q.options) as { v: unknown }[]; expect(o.map((x) => x.v), JSON.stringify(p)).toContain(q.answer(S)); for (const t of [q.ask(S), q.why(S)]) expect(String(t)).not.toMatch(/undefined|NaN|null/); }
  });
});

/* 7F-2 — sources are listed in docs/labs/7f.md under "Sources of 7F-2" by the marks S1, S2 … */
describe("7F-2 Forecasting and Early Warning", () => {
  type Pred = { ask: Any; options: unknown; answer: Any; done: Any; why: Any };
  type W = { tSensor: number; tAlert: number; tTown: number; lead: number; warned: boolean };
  type FC = {
    count: (a: number, b: number) => { n: Record<number, number>; perYear: Record<number, number> }; bValue: () => { b: number; ratio: number }; shareEmpty: (y: number, k: number) => number;
    chance: (g: number, y: number) => number; futures: (o: P) => number[][]; sideNote: () => { steady: number; renewal: number; low: number; high: number };
    fault: (o: P) => P; howOften: (p: P, f: P[]) => { per5000: number }; runYears: (f: P[], s: number, y: number) => P[]; tally: (r: P[], f: P[], p: P) => number[];
    warn: (o: P) => W; noWarningKm: (s: number) => number; HELENS: { erupts: number; quakes: number[] };
    rainChance: (mm: number) => number; rainMm: (p: number) => number; heightFor: (p: number, b?: number) => number; topInWinters: (m: number, n: number, f: boolean) => number; play: (m: number, o: P) => { over: number[] }; winters: () => { m: number }[];
  };
  const M = engine.InsightLab.models["g7f-forecast"] as unknown as { FC: FC; PREDICT: Record<string, Pred>; SAY: Record<string, Any>; warnOf: (p: P) => W; wallOf: (p: P) => { over: number[]; chance: number }; mapOf: (p: P) => { hits: number[][] }; litAt: (p: P, y: number) => number; countOf: (a: number, b: number) => { n: Record<number, number> }; equation: Any; sayClose: Any; worstOf: (p: P) => { m: number }; hundred: (p: P) => { n: number }; leastWall: (f: boolean) => number; rateAt: (x: number, y: number) => number; realOf: (p: P) => { name: string; n: number }[]; realAnswer: Any; HAZ20: number[][]; faultLines: () => number[][][]; nearShare: (p: P) => number[]; quiet06: (a?: number, b?: number) => number; preset: (o: P) => P };
  const F = M.FC, def = defs.find((d) => d.id === "g7f-forecast")! as unknown as { params: P; setup: (S: P) => void; step: (S: P, dt: number) => void; readouts: (S: P) => { label: string; value: string }[] };
  const words = /NaN|undefined|null|Infinity|\s[-−]\d/, seen = { n: 0, bad: [] as string[] };
  /* one full run: every sentence at every moment is read, and the run must end within 30 s */
  const play = (p: P) => {
    const S: P = { p: { ...def.params, ...p }, t: 0 }; def.setup(S); const k = (S.p as P).setup as string, Q = M.PREDICT[k], say = M.SAY[k], L = [Q.ask(S), Q.why(S), say(S, true)] as string[]; let i = 0;
    while (!Q.done(S) && i < 640) { def.step(S, 0.05); i++; L.push(say(S, false) as string); }
    L.push(M.equation(S) as string, ...def.readouts(S).map((r) => r.label + " " + r.value)); L.forEach((q) => { seen.n++; if (words.test(q)) seen.bad.push(JSON.stringify(p) + " " + q); });
    const opt = (typeof Q.options === "function" ? (Q.options as Any)(S) : Q.options) as { v: unknown }[], a = Q.answer(S); if (!opt.some((o) => o.v === a) || opt.length < 3) seen.bad.push(JSON.stringify(p) + " answer " + a + " is not offered"); if (i * 0.05 > 30) seen.bad.push(JSON.stringify(p) + " runs " + i * 0.05 + " s");
    return { S, a, end: say(S, false) as string };
  };

  it("the record: the real list of the USGS, and the law of tenths comes out of it", () => {
    const c = F.count(1957, 2027).n; expect([c[5], c[6], c[7]]).toEqual([353, 39, 7]); near(F.bValue().ratio, 10.5, 0.24); expect(F.count(2025, 2027).n[6]).toBe(0); near(F.shareEmpty(2, 6), 0.35, 0.3); expect(1 / F.count(1850, 1e9).perYear[7]).toBeGreaterThan(8);
  });
  it("chance: 18 % in 30 years at a gap of 150, 63 % in 150, never certain; the other model is named beside it", () => {
    near(F.chance(150, 30), 0.1813, 0.002); near(F.chance(150, 150), 0.632, 0.002); expect(F.chance(50, 300)).toBeLessThan(1);
    let lit = 0; for (let s = 1; s <= 100; s++) lit += F.futures({ gap: 150, n: 1000, seed: s, span: 30 }).filter((t) => t.length).length; near(lit / 100, 181.3, 0.03); const q = F.sideNote(); near(q.renewal, 0.3355, 0.05); expect(q.low).toBeLessThan(q.renewal); expect(q.high).toBeGreaterThan(q.renewal);
  });
  it("maps: the farther school by the busy fault shakes hard more often, and mud adds to it", () => {
    const f = [{ x: -60, y: 0, M: 7.5, gap: 3000 }, { x: 60, y: 0, M: 7.5, gap: 150 }].map(F.fault), A = { x: -65, y: 0, site: "rock" }, B = { x: 30, y: 0, site: "rock" }; near(F.howOften(A, f).per5000, 1.62, 0.1); near(F.howOften(B, f).per5000, 8.9, 0.1); expect(F.howOften({ ...B, site: "mud" }, f).per5000).toBeGreaterThan(2 * F.howOften(B, f).per5000);
    let n = 0; for (let s = 1; s <= 200; s++) n += F.tally(F.runYears(f, s, 5000), f, B).length; near(n / 200, 8.9, 0.08);
  });
  it("warning: 11.6 s at 60 km, none within 18 km, 20 s for San Francisco in 1989; the volcano gave weeks of signs", () => {
    near(F.warn({ sensorKm: 5, townKm: 60 }).lead, 11.62, 0.01); near(F.noWarningKm(5), 17.9, 0.02); near(F.warn({ sensorKm: 5, townKm: 90 }).lead, 21, 0.15); expect(F.HELENS.quakes[10]).toBe(46); near(F.HELENS.erupts, 63.6, 0.01);
  });
  it("wall: the rain law of NOAA Atlas 14, and 26 % in 30 winters for a 1 in 100 height", () => {
    near(F.rainMm(0.01), 187, 0.01); near(F.rainChance(F.rainMm(0.01)), 0.01, 0.01); const h = F.heightFor(0.01); near(h, 3.81, 0.03); near(F.topInWinters(h, 30, false), 0.26, 0.02); expect(F.topInWinters(h, 30, true)).toBeGreaterThan(0.3); expect(F.winters().filter((w) => w.m > 3).length).toBe(6);
    let top = 0; for (let s = 1; s <= 600; s++) if (F.play(h, { n: 30, seed: s }).over.length) top++; near(top / 600, 0.26, 0.2);
  });

  it("the town's rule: 4.1 m is the lowest wall that keeps it, in every deal of a hundred towns; 4.0 m is not enough", () => {
    expect(M.leastWall(false)).toBe(4.1); expect(M.leastWall(true)).toBe(4.2);
    for (let set = 1; set <= 20; set++) { expect(M.hundred({ ...def.params, setup: "inform", top: 4.1, play: set }).n).toBeLessThanOrEqual(10); near(M.hundred({ ...def.params, setup: "inform", top: 3.8, play: set }).n, 26.8, 0.2); }
  });
  it("the bands: a tenth of the map holds over 8 in 10 of the beads, and 8 in 10 lie within 15 km of a State fault", () => {
    const Q = (F as unknown as { Q: { rows: number[][] } }).Q.rows.filter((q) => q[0] >= 1957), km = (a: number, b: number) => [(a + 119.5) * 111.32 * Math.cos((b * Math.PI) / 180), (b - 37.2) * 111.13], C: Record<string, number> = {}, at = Q.map((q) => km(q[1], q[2])).filter((q) => Math.abs(q[1]) < 566);
    at.forEach((q) => { const k = Math.floor(q[0] / 20) + "|" + Math.floor(q[1] / 20); C[k] = (C[k] || 0) + 1; }); const top = Object.values(C).sort((a, b) => b - a).slice(0, 245).reduce((a, b) => a + b, 0) / at.length; expect(top).toBeGreaterThan(0.8);
    const L = M.faultLines().map((l) => l.map((a) => km(a[0], a[1]))), d = (p: number[], a: number[], b: number[]) => { const x = b[0] - a[0], y = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(p[0] - a[0] - u * x, p[1] - a[1] - u * y); };
    near(at.filter((q) => L.some((l) => l.some((a, i) => i > 0 && d(q, l[i - 1], a) < 15))).length / at.length, 0.82, 0.04);
  });

  it("every sentence is true and whole at every setting, every answer is offered, every run ends in time: past and futures", () => {
    for (const [y0, y1] of [[1932, 2027], [1957, 2027], [1997, 2027], [2024, 2026], [2025, 2027], [2025, 2026], [1994, 1995], [2016, 2027]]) for (const sieve of [4, 5, 6, 7]) { const r = play({ y0, y1, sieve }), n = [4, 5, 6, 7].filter((k) => k >= sieve).reduce((a, k) => a + M.countOf(y0, y1).n[k], 0); expect(r.end.startsWith(n ? n.toLocaleString("en-US") + " earthquake" : "Not one")).toBe(true); }
    for (const gap of [50, 150, 500]) for (const ahead of [1, 10, 30, 150, 300]) for (const pull of [0, 412, 999]) { const r = play({ setup: "probability", gap, ahead, pull }); expect(r.end).toContain(M.litAt(r.S.p as P, ahead).toLocaleString("en-US") + " of 1,000"); }
    expect(seen.bad).toEqual([]);
  });
  /* the share of beads near a fault (9 in 10, thrown blindly 4 in 10) needs the land's outline, which this test machine cannot unpack; it is checked where the lab is built */
  it("the 1906 break is quiet north of San Francisco: a handful of earthquakes since 1932", () => {
    expect(M.quiet06()).toBe(5); expect(M.quiet06(1957, 2027)).toBe(3); expect(play({ old: true }).end).toContain("3 earthquakes in 70 years");
  });
  it("the official numbers of the towns are the ones asked at the towns, and the coloured sheet passes through them", () => {
    const n = (ta: string) => M.realOf(M.preset({ setup: "maps", land: "real", ta }))[0].n; near(n("sanbernardino"), 45.6, 0.01); near(n("sacramento"), 2.6, 0.02); near(n("mammoth"), 25.3, 0.01); near(n("losangeles"), 26.6, 0.01);
  });
  it("futures: nothing is pulled for the student; the tally is counted anew for other years, and cleared for another fault", () => {
    const S: P = { p: M.preset({ setup: "probability" }), t: 0 }, run = () => { let i = 0; while (!S.over && i++ < 300) { def.step(S, 0.05); S.t = (S.t as number) + 0.05; } return i * 0.05; }, val = (k: string) => def.readouts(S).find((q) => q.label === k)!; def.setup(S); run(); expect(val("Your pulls").value).toBe("0"); expect(val("Your future").value).toBe("none pulled");
    for (let i = 1; i <= 5; i++) { (S.p as P).pull = 100 * i; (S.p as P).luck = 3 + i; def.setup(S); expect(run()).toBeLessThan(5); } expect(val("Your pulls").value).toBe("5"); const M5 = S.mine as number[], had = (y: number) => M5.filter((t) => t <= y).length; expect((val("Your pulls") as P).hint).toBe("it came in " + had(30));
    (S.p as P).ahead = 300; def.setup(S); expect((val("Your pulls") as P).hint).toBe("it came in " + had(300)); expect(had(300)).toBeGreaterThan(had(30)); (S.p as P).gap = 50; def.setup(S); expect(S.mine).toEqual([]);
  });
  it("… maps, warnings and walls", () => {
    for (const g1 of [100, 3000, 0]) for (const g2 of [150, 1000, 0]) for (const [ax, bx] of [[-65, 30], [30, 30], [-100, -20]]) for (const sb of ["rock", "mud"]) { const r = play({ setup: "maps", g1, g2, ax, bx, sb }), h = M.mapOf(r.S.p as P).hits.map((q) => q.length); if (h[0] !== h[1]) expect(r.end).toContain("School " + (h[0] > h[1] ? "A" : "B") + " shook hard"); }
    for (const sen of [0, 5, 20, 40, 60]) for (const town of [5, 15, 18, 20, 40, 60, 80]) { const r = play({ setup: "warning", sen, town }), w = M.warnOf(r.S.p as P); expect(/warning came/.test(r.end)).toBe(w.lead >= 0.45); if (w.lead < 0.45) expect(/sensor stands too far/.test(r.end)).toBe(sen > 5 && F.warn({ sensorKm: 5, townKm: town }).lead >= 0.95); }
    for (const [ax, ay, bx, by, sa, sb, why] of [[30, 0, 90, 0, "rock", "mud", "mud makes"], [-65, 0, 30, 0, "rock", "rock", "not only how near"], [50, 0, 20, 0, "rock", "rock", "stands nearer"]]) { const r = play({ setup: "maps", ax, ay, bx, by, sa, sb }); expect(M.PREDICT.maps.why(r.S)).toContain(why); }
    for (const close of [1, 40, 62, 63, 64, 70]) { play({ setup: "warning", what: "volcano", close }); expect(M.sayClose({ close })).not.toMatch(words); }
    for (const top of [3.2, 3.5, 3.8, 4.1, 4.2, 5.5]) for (const fire of [false, true]) for (const set of [1, 2, 3, 5]) { const r = play({ setup: "inform", top, fire, play: set }), q = M.wallOf(r.S.p as P), n = M.hundred(r.S.p as P).n; expect(M.worstOf(r.S.p as P).m > top).toBe(q.over.length > 0); expect(r.end.startsWith("Topped in " + n + " of 100")).toBe(true); expect(/more than the 10/.test(r.end)).toBe(q.chance > 0.1); }
    expect(seen.bad).toEqual([]); expect(seen.n).toBeGreaterThan(20000);
  });
});

/* 7F-3 — sources are listed in docs/labs/7f.md under "Sources of 7F-3" */
describe("7F-3 The Shake-Table Engineering Studio", () => {
  type Pred = { ask: Any; options: unknown; answer: Any; done: Any; why: Any };
  type Mo = { leanMax: number; joltMax: number; joltTop: number; hits: number; footCm: number; cost: number; leanBy: Float64Array };
  const M = engine.InsightLab.models["g7f-shake-table"] as unknown as { Q: { run: Any; quake: Any; jan1994: Any; swayTimes: (a: number, b: number, z: number) => number; MEASURED: unknown[][]; live: Any }; SAY: Record<string, Any>; PREDICT: Record<string, Pred>; preset: (o: P) => P; motionOf: (d: P, g: string, s: number) => Mo; groundOf: (g: string) => { pk: number; kept: number }; CAND: (p: P) => Record<string, P>; threeOf: (p: P) => Mo[]; netAt: (p: P) => { green: number; best: { o: { i: number; j: number }; M: Mo } | null }; roundOf: (a: P, b: P) => { lean: number; top: number; A: Mo; B: Mo }; gainsOf: (r: unknown) => { gain: string[]; pay: string[] }; goalOf: (m: Mo) => { lean: boolean; top: boolean; money: boolean }; caseOf: (p: P) => { text: string; good: boolean; weak: boolean }; briefRight: (p: P) => number; ranOf: (d: P, g: string, s: number) => Mo & { stopT: number | null }; mixes: (p: P) => { any: boolean; asBuilt: boolean }; dropPeg: (S: P, i: number) => void; markSay: (p: P) => { v: string; text: string }; orderOf: (p: P) => { key: string; dial: number }[]; mostOf: (t: number, l: number[]) => { n: number; by: number }; winOf: (p: P) => { key: string; v: number[] }; OPEN: P; equation: Any };
  const def = defs.find((d) => d.id === "g7f-shake-table")! as unknown as { params: P; setup: (S: P) => void; step: (S: P, dt: number) => void; readouts: (S: P) => { label: string; value: string; hint?: string }[] };
  const words = /NaN|undefined|null|Infinity|(^|\s)[-−]\d/, bad: string[] = []; let count = 0; const met: Record<string, Set<unknown>> = {};
  const play = (p: P, prev?: P) => {
    const S: P = { p: { ...def.params, ...p }, t: 0 }; def.setup(S); if (prev) S.prev = { ...def.params, ...p, ...prev }; const k = (S.p as P).setup as string, Q = M.PREDICT[k], O = (typeof Q.options === "function" ? (Q.options as Any)(S) : Q.options) as { v: unknown }[], L = [Q.ask(S), Q.why(S), M.SAY[k](S, true)] as string[], a = Q.answer(S); (met[k] ||= new Set()).add(a); if (!O.some((o) => o.v === a)) bad.push(k + " " + a);
    let i = 0; while (!Q.done(S) && i < 640) { def.step(S, 0.05); i++; if (i % 5 === 0) L.push(M.SAY[k](S, false) as string); } if (i * 0.05 > 30) bad.push(JSON.stringify(p) + " runs too long"); L.push(M.SAY[k](S, false) as string, M.equation(S) as string, ...def.readouts(S).map((r) => r.label + " " + r.value + " " + (r.hint || ""))); if (k === "problem") L.push(M.markSay(S.p as P).text); L.forEach((q) => { count++; if (words.test(q) && !/≈|jolt on top/.test(q)) bad.push(q); }); return M.SAY[k](S, false) as string;
  };

  it("the grounds: 18 s that hold nearly all of the shaking; the 1994 records reach their measured peaks", () => { near(M.groundOf("usc").pk, 0.49, 0.03); near(M.groundOf("sylmar").pk, 0.843, 0.03); expect(M.groundOf("rock").kept).toBeGreaterThan(0.95); expect(M.groundOf("mud").kept).toBeGreaterThan(0.6); });
  it("the beat: 6 storeys dance at 0.6 s, 12 at 1.2 s, and hardly the others", () => { expect(M.mostOf(0.6, [3, 6, 12])).toMatchObject({ n: 6 }); expect(M.mostOf(0.6, [3, 6, 12]).by).toBeGreaterThan(10); expect(M.mostOf(1.2, [3, 6, 12]).n).toBe(12); near(M.Q.swayTimes(0.6, 0.6, 0.03), 1 / 0.06, 0.001); });
  it("three designs: braces cut the lean and raise the jolt, on rock and on mud; feet cut both while they have room", () => {
    for (const ground of ["rock", "mud"]) { const [a, b, c] = M.threeOf(M.preset({ ground, gap: 40 })); expect(b.leanMax).toBeLessThan(0.7 * a.leanMax); expect(b.joltTop).toBeGreaterThan(1.15 * a.joltTop); expect(c.joltTop).toBeLessThan(0.3 * a.joltTop); expect(c.hits).toBe(0); }
    expect(M.threeOf(M.preset({ ground: "mud", cd: 5, gap: 20 }))[2].hits).toBeGreaterThan(0);
  });
  it("the hall: braces move the trouble upstairs, braces upstairs do not help it, the oil brake helps both", () => { const P0 = M.preset({ setup: "rounds", ...M.OPEN }), r = (o: P) => M.roundOf(M.OPEN, { ...P0, ...o }); expect(r({ hallB: true }).lean).toBeLessThan(-0.6); expect(r({ hallB: true }).top).toBeGreaterThan(0.2); expect(r({ upB: true }).lean).toBeGreaterThan(0); expect(r({ oil: true }).lean).toBeLessThan(-0.6); expect(r({ oil: true }).top).toBeLessThan(0); });
  it("twenty-five: the best lies inside the field for every gap, and each finer net gains less or nothing", () => {
    for (const ground of ["rock", "mud"]) for (const gap of [20, 30, 40]) { const P = (o: P) => M.preset({ setup: "optimize", ground, gap, ...o }), one = M.netAt(P({})).best!.o, n2 = { net: 2, f2: one.i + 1, b2: one.j + 1 }, two = M.netAt(P(n2)).best!, B = [M.netAt(P({})).best!, two, M.netAt(P({ ...n2, net: 3, f3: two.o.i + 1, b3: two.o.j + 1 })).best!]; expect(one.i).toBeGreaterThan(0); expect(one.i).toBeLessThan(4); expect(one.j).toBeLessThan(4); expect(B[1].M.joltMax).toBeLessThanOrEqual(B[0].M.joltMax + 1e-9); expect(B[2].M.joltMax).toBeLessThanOrEqual(B[1].M.joltMax + 1e-9); expect(B[0].M.joltMax - B[1].M.joltMax + 0.012).toBeGreaterThan(B[1].M.joltMax - B[2].M.joltMax); }
  });
  it("nets the student lays: a second net laid round poor feet is no better than the first; without the storm mark the softest feet win", () => { const b = (o: P) => M.netAt(M.preset({ setup: "optimize", ...o })).best; expect(b({ net: 2, f2: 1, b2: 1 })).toBeNull(); expect(b({ net: 2, f2: 2, b2: 3 })!.M.joltMax).toBeGreaterThan(b({})!.M.joltMax); expect(b({ wind: false })!.o.i).toBe(4); });
  it("the brief has four criteria and two constraints; a case stands only on a reading that is inside its mark", () => {
    expect(M.briefRight(M.preset({ k0: 1, k1: 1, k2: 2, k3: 1, k4: 1, k5: 2 }))).toBe(6); expect(M.briefRight(M.preset({ k0: 2, k1: 1 }))).toBe(1);
    const c = (pick: string, why: string, but: string) => M.caseOf(M.preset({ setup: "recommend", pick, why, but })); expect(c("feet", "jolt", "price")).toMatchObject({ good: true, weak: true }); expect(c("braced", "jolt", "price").good).toBe(false); expect(c("plain", "price", "price").weak).toBe(false); expect(c("braced", "lean", "jolt").text).toContain("although its floors jolt 1.15 g");
  });
  it("rounds: every gain is paid for; feet are over the money, the oil brake keeps lean and price; a lost frame ends the test and the numbers stop with it", () => {
    const P0 = M.preset({ setup: "rounds", ...M.OPEN }), r = (o: P) => M.roundOf(M.OPEN, { ...P0, ...o }); expect(M.gainsOf(r({ hallB: true }))).toEqual({ gain: ["lean"], pay: ["top", "price"] }); expect(M.gainsOf(r({ feet: true })).pay).toEqual(["price", "room"]); expect(M.goalOf(r({ feet: true }).B).money).toBe(false); expect(M.goalOf(r({ oil: true }).B)).toMatchObject({ lean: true, money: true });
    const open = { type: "school", soft: 0.25 }, m = M.motionOf(open, "mud", 5) as Mo & { stopT: number | null }, c = M.ranOf(open, "mud", 5); expect(m.stopT).not.toBeNull(); expect(c.leanMax).toBeLessThanOrEqual(m.leanMax); near(c.leanMax, 2, 0.15);
  });
  it("a finished round is what the next is compared with, whether by ring or by deck; predict again takes back only the last", () => {
    const S: P = { p: M.preset({ setup: "rounds", ...M.OPEN, hallB: true }), t: 0 }, run = () => { for (let i = 0; i < 420; i++) { def.step(S, 0.05); S.t = (S.t as number) + 0.05; } }; def.setup(S); run(); expect((S.log as unknown[]).length).toBe(1);
    (S.p as P).hallB = false; def.setup(S); expect((S.prev as P).hallB).toBe(true); run(); (S.p as P).oil = true; def.setup(S); expect((S.prev as P).hallB).toBe(false); run(); expect((S.log as { what: string }[]).map((e) => e.what)).toEqual(["put in braces in the hall", "taken out braces in the hall", "put in an oil brake in the hall"]);
    S.t = 0; S.afresh = true; def.setup(S); S.afresh = false; expect((S.log as unknown[]).length).toBe(2); expect((S.prev as P).oil).toBe(false);
  });
  it("two rounds are compared over the same seconds: a school that is lost at 3.7 s is not set against 18 s of the next", () => {
    const P0 = M.preset({ setup: "rounds", rcd: 3, ...M.OPEN }), R = M.roundOf(M.OPEN, { ...P0, hallB: true }) as unknown as { first: number | null; lostA: number | null; A: Mo; B: Mo; C: Mo; top: number }; expect(R.lostA).not.toBeNull(); near(R.first!, 3.7, 0.1); expect(R.C.joltTop).toBeLessThan(R.B.joltTop); near(R.top, (+R.C.joltTop.toFixed(2) - +R.A.joltTop.toFixed(2)) / +R.A.joltTop.toFixed(2), 1e-9);
  });
  it("a lost school gets a reason of its own, no percentage and no gain", () => {
    const S = (o: P): P => { const q: P = { p: M.preset({ setup: "rounds", rcd: 3, ...M.OPEN, ...o }), t: 0 }; def.setup(q); return q; }, Q = M.PREDICT.rounds, a = S({ hallB: true }), b = S({ upB: true });
    expect(Q.answer(a)).toBe("lost"); expect(Q.why(a)).toMatch(/gave way after 3\.7 s: too little to compare/); expect(Q.why(a)).not.toMatch(/upstairs/); expect(M.gainsOf(M.roundOf(M.OPEN, a.p as P)).gain).toEqual(["lean"]); expect(Q.why(b)).toMatch(/has gained nothing/); expect(M.gainsOf(M.roundOf(M.OPEN, b.p as P)).gain).toEqual([]); const g = M.gainsOf(M.roundOf({ ...M.OPEN, hallB: true }, S({}).p as P)); expect(g.pay).toContain("lean"); expect(g.gain).toEqual(["price"]);
  });
  it("the rounds open on a task that can be won, and the lab knows where it cannot", () => { const m = (rg: string, rcd: number) => M.mixes(M.preset({ setup: "rounds", rg, rcd })); expect(m("mud", 1)).toMatchObject({ any: true, asBuilt: false }); expect(m("rock", 1).asBuilt).toBe(true); expect(m("rock", 3).any).toBe(false); });
  it("a peg is the student's word: refused while an old swing dies away and for a tower that does not dance", () => {
    const S: P = { p: M.preset({ setup: "beat", tg: 0.6 }), t: 0 }, run = (n: number) => { for (let i = 0; i < n; i++) { def.step(S, 0.02); S.t = (S.t as number) + 0.02; } }; def.setup(S); run(600); M.dropPeg(S, 0); expect(S.pegs).toEqual([]);
    (S.p as P).tg = 1.2; def.setup(S); run(75); M.dropPeg(S, 1); expect(S.pegs).toEqual([]); run(900); M.dropPeg(S, 2); expect(S.pegs).toEqual([[12, 1.2]]);
  });
  it("marks: 0.5 and 0.6 g fit a hospital, let pipes part when looser, and are too strict for a shed", () => { const v = (who: string, markL: number, markJ: number) => M.markSay(M.preset({ who, markL, markJ })).v; expect(v("hospital", 0.5, 0.6)).toBe("fit"); expect(v("hospital", 1, 1.2)).toBe("loose"); expect(v("hospital", 0.8, 0.6)).toBe("close"); expect(v("shed", 0.5, 0.6)).toBe("strict"); expect(M.orderOf(M.preset({}))[0].key).toBe("tiles"); });
  it("every sentence is whole at every setting, every answer is offered, every run ends in time", () => {
    for (const who of ["hospital", "school", "shed", "hall"]) for (const ground of ["rock", "mud"]) for (const dial of [0.5, 2.25, 5]) for (const [markL, markJ] of [[0.1, 0.1], [0.5, 0.6], [2.5, 2.5]]) play({ who, ground, dial, markL, markJ });
    for (let i = 0; i <= 36; i++) play({ setup: "beat", tg: +(0.2 + i * 0.05).toFixed(2), build: 2 + (i % 19) });
    for (const ground of ["rock", "mud"]) for (const cd of [1, 3, 5]) for (const brace of [1, 3, 6]) for (const foot of [2.5, 3.5]) for (const gap of [10, 30, 60]) play({ setup: "candidates", ground, cd, brace, foot, gap });
    for (const test of ["usc", "sylmar"]) for (const pick of ["plain", "braced", "feet"]) for (const gap of [10, 60]) for (const wO of [0, 3]) play({ setup: "recommend", test, pick, gap, wO });
    for (const ground of ["rock", "mud"]) for (const hallB of [false, true]) for (const oil of [false, true]) for (const feet of [false, true]) for (const prev of [undefined, { hallB: !hallB }, { feet: !feet }]) play({ setup: "rounds", rg: ground, rcd: 1, hallB, oil, feet }, prev);
    for (const ground of ["rock", "mud"]) for (const gap of [10, 30, 60]) for (const net of [1, 2, 3]) for (const wind of [true, false]) play({ setup: "optimize", ground, gap, net, wind, near: net > 1, f2: 4, b2: 2 }); play({ what: "brief" });
    expect(bad).toEqual([]); expect(count).toBeGreaterThan(10000); expect([...met.candidates].sort()).toEqual(["braced", "feet", "more", "none"]); expect(met.beat.size).toBe(4); expect(met.rounds.size).toBe(3); expect(met.problem.has("walls")).toBe(true);
  });
});
