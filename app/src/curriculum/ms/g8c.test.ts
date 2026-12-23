import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { engine } from "./engine";

vi.setConfig({ testTimeout: 40000 });                                  // whole worlds are solved here: slow on a busy machine

type P = Record<string, unknown>;
type V3 = [number, number, number];
type Hit = { hit: string; at: V3 | null; leader: V3[]; branches: V3[][]; up: V3[]; others: { from: string }[]; tDown: number; tUp: number; I: number; reach: number; burn: boolean; path: string };
type Rd = { d: number; qA: number; F: number; colour: string };
type Stone = { t: number; x: number; v: number; pad: number; F: number; fr: number; touch: boolean; left: number | null; gap: number; strip: [number, number][]; touches: number; impulse: number; rubbed: number; vmax: number; end: boolean };
type Bead = { t: number; x: number; z: number; vx: number; vz: number; ax: number; az: number; F: number; Fd: number; r: number; turns: number; state: string };
type Hang = { t: number; th: number; q: number; W: number; F: number; r: number; stuck: boolean; shared: boolean };
type Twist = { r: number; F: number; twist: number; t: number; a: number; q: number; knob: number };
type Float = { z: number; v: number; F: number; state: string; hold: number };
type Ball = { x: number; y: number; z: number; state: string; on?: number; t: number };
type Rub = { rod: number; mitt: number; total: number; crossed: number; each: number };
type Cloud = { q: number; strain: number; ready: boolean };
type Verdict = { ok: boolean; answer: string | null; why: string; loose?: string; idx: number[] };

interface Model {
  KE: number; QE: number; EAIR: number; F: (a: number, b: number, r: number) => number; nC: (q: number) => number; skinField: (q: number, R: number) => number;
  E: (Q: { x: number; y: number; z: number; q: number; r: number }[], x: number, y: number, z: number, out?: number[]) => V3;
  stoneStart: (p: P) => Stone; stoneStep: (s: Stone, p: P, dt: number, hand: number | null) => Stone; STONE: { m: number; end: number };
  beadStart: (p: P) => Bead; beadStep: (s: Bead, p: P, dt: number) => Bead; beadEnergy: (s: Bead, p: P) => number; orbitV: (p: P, r: number) => number; LAUNCH: { x: number; z: number; dir: number }; BEAD: { q: number; r: number };
  pairForce: (k: string, gap: number, air: number) => number & { drag: number; weight: number }; PAIRS: Record<string, { name: string; kind: string }>;
  hangOrder: (seed: number) => Record<string, number>; hangStart: (p: P) => Hang; hangStep: (s: Hang, p: P, dt: number) => Hang; imageForce: (W: number, q: number, r: number) => number;
  shiftFrac: (s: Hang) => number; shiftDots: (s: Hang) => number; surfaceDensity: (c: number, s: Hang) => number;
  globeField: (p: P, x: number, y: number, z: number, out?: number[]) => V3; testForce: (p: P, pos: number[]) => V3; testStart: (pos: number[]) => Ball; testStep: (s: Ball, p: P, dt: number) => Ball;
  RUB: { id: string; score: number }[]; rubStart: () => Rub; rubStep: (s: Rub, p: P, dt: number, m: number) => Rub; rubCharge: (p: P) => Rub; electrons: (q: number) => number; atomsPerElectron: (q: number) => number;
  cloudData: () => { readings: Rd[]; teams: Record<string, Rd[]> }; onSheet: (r: Rd[], k: P) => number[]; judge: (t: P, p?: P) => Verdict; robotRead: (d: number, q: number, k: number) => Rd;
  twistStart: (p: P) => Twist; twistStep: (s: Twist, p: P, dt: number) => Twist; twistFor: (r: number) => number; knobFor: (r: number) => number; linesThrough: (r: number) => number; COULOMB: { apart: number; twist: number; law: number }[];
  floatStart: (p: P) => Float; floatStep: (s: Float, p: P, dt: number) => Float; floatAt: (p: P) => number; pairsOf: (p: P) => { low: number; up: number; pairs: number; each: number; F: number }; scaleReading: (p: P, s: Float) => number;
  cloudStart: () => Cloud; cloudStep: (s: Cloud, p: P, dt: number) => Cloud; strainOf: (q: number) => number; strike: (p: P, seed: number) => Hit; storms: (p: P, n: number, seed?: number) => { hit: string; at: V3; burn: boolean }[]; soundDelay: (m: number) => number;
  sparkVolts: (g: number) => number; groundZ: (x: number, y: number) => number;
}

/** The registered lab's own model; until the lab is registered, the same file read straight from smartlab/. */
function loadModel<T>(id: string, file: string, name: string): T {
  const reg = engine.InsightLab.models[id] as unknown as T | undefined;
  if (reg) return reg;
  const ctx: Record<string, unknown> = {}; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(readFileSync(fileURLToPath(new URL("../../../../smartlab/" + file, import.meta.url)), "utf8"), ctx, { filename: file });
  return ctx[name] as T;
}
const M = loadModel<Model>("g8c-electric-force", "sims-g8c-11.js", "G8C_M1");
const deg = (a: number) => a * 180 / Math.PI;

describe("8C-1 The Electric Force Bench — the models", () => {
  it("keeps one set of numbers: 40 nC and 40 nC push with 1.0 mN at 12 cm, 0.25 at 24, 4.0 at 6; no ball outdoes the air", () => {
    const f = (a: number, b: number, cm: number) => M.F(M.nC(a), M.nC(b), cm / 100) * 1000;
    expect(f(40, 40, 12)).toBeCloseTo(1.0, 2); expect(f(40, 40, 24)).toBeCloseTo(0.25, 2); expect(f(40, 40, 6)).toBeCloseTo(4.0, 1); expect(f(20, 40, 12)).toBeCloseTo(0.5, 2);
    expect(f(40, -40, 12)).toBeLessThan(0);
    expect(M.electrons(1) / 1e9).toBeCloseTo(6.24, 2);                                         // 1 nC, about 6 billion electrons
    for (const [q, R] of [[60, 0.015], [240, 0.04], [300, 0.10], [M.BEAD.q * 1e9, M.BEAD.r]]) expect(M.skinField(M.nC(q), R)).toBeLessThan(M.EAIR);
    expect(M.skinField(M.nC(60), 0.015) / 1e6).toBeCloseTo(2.4, 1);
  });

  describe("1 contact", () => {
    const run = (p: P, secs = 60, dt = 0.016) => { const s = M.stoneStart(p); let after = 0; while (s.t < secs) { M.stoneStep(s, p, dt, null); if (!s.touch && s.left !== null) after = Math.max(after, s.F); } return { s, after }; };
    it("pushes only while it touches: 40 N for 0.8 s sends the stone 16 m with the dial at 0", () => {
      const { s, after } = run({ push: 40, floor: "ice" });
      expect(after).toBe(0); expect(s.touches).toBe(1); expect(s.v).toBe(0); expect(s.end).toBe(false);
      expect(s.vmax).toBeCloseTo(1.56, 1); expect(s.x).toBeGreaterThan(15); expect(s.x).toBeLessThan(17);
      const late = s.strip.filter(([t]) => t > 1.81); expect(late.length).toBeGreaterThan(10); expect(late.every(([, F]) => F === 0)).toBe(true);
      expect(s.strip.filter(([t]) => t > 1.1 && t < 1.79).every(([, F]) => Math.abs(F - 40) < 1)).toBe(true);
    });
    it("follows the published ice law: a curling stone at 2 m/s goes about 28 m, hog line to button, in about 24 s", () => {
      const p = { push: 0, floor: "ice" }, s = M.stoneStart(p); s.v = 2; s.t = 5; M.stoneStep(s, p, 0.001, null); const x0 = s.x, t0 = s.t;
      while (s.v > 0) M.stoneStep(s, p, 0.05, null);
      expect(s.x - x0).toBeGreaterThan(27); expect(s.x - x0).toBeLessThan(30); expect(s.t - t0).toBeGreaterThan(22); expect(s.t - t0).toBeLessThan(26);
    });
    it("has honest ends: no push no motion, the mat holds against 120 N, work in = motion + rubbing, dt does not matter", () => {
      expect(run({ push: 0, floor: "ice" }, 5).s.x).toBe(0); expect(run({ push: 0, floor: "ice" }, 5).s.touches).toBe(0);
      const mat = run({ push: 120, floor: "mat" }, 5).s; expect(mat.x).toBe(0); expect(mat.touches).toBe(1);
      const wood = run({ push: 60, floor: "wood" }, 10).s; expect(wood.x).toBeGreaterThan(0.3); expect(wood.x).toBeLessThan(1);
      expect(run({ push: 40, floor: "wood" }, 10).s.x).toBe(0);                                // 52 N would be needed
      const p = { push: 40, floor: "wood" }, s = M.stoneStart(p); let work = 0; p.push = 100;
      while (s.t < 1.9) { const x = s.x, F = s.F; M.stoneStep(s, p, 1e-4, null); work += (F + s.F) / 2 * (s.x - x); }
      expect(work / (0.5 * M.STONE.m * s.v * s.v + s.rubbed)).toBeCloseTo(1, 2);
      expect(run({ push: 40, floor: "ice" }, 40, 0.05).s.x / run({ push: 40, floor: "ice" }, 40, 0.005).s.x).toBeCloseTo(1, 2);
    });
    it("lets a hand chase the stone and touch it twice; the ring's lead sets the push", () => {
      const p = { push: 40, floor: "ice" }, s = M.stoneStart(p); let peak = 0;
      while (s.t < 9) { const h = s.t < 0.5 ? -0.05 : s.t < 1.5 ? s.pad + 0.15 : s.t < 3 ? s.pad - 0.1 : s.pad + 0.5; M.stoneStep(s, p, 0.016, h); if (s.t > 0.6 && s.t < 1.5) peak = Math.max(peak, s.F); expect(s.gap > 0 && s.F > 0).toBe(false); }
      expect(s.touches).toBeGreaterThanOrEqual(2); expect(peak).toBeGreaterThan(25); expect(peak).toBeLessThan(40);
    });
  });

  describe("2 noncontact", () => {
    const base = { rubs: 6, v: 0.19, aim: 0, air: "out" };
    const run = (o: P, secs = 30) => { const p = { ...base, ...o }, s = M.beadStart(p); while (s.t < secs && s.state === "fly") M.beadStep(s, p, 0.016); return s; };
    it("circles the rod at 0.19 m/s, 5 cm out, a lap in about 1.7 s, and for ever once the air is gone", () => {
      expect(M.orbitV(base, 0.05)).toBeCloseTo(0.19, 2);
      const s = M.beadStart(base), e0 = M.beadEnergy(s, base); let lap = 0, rmin = 1, rmax = 0;
      while (s.t < 60) { M.beadStep(s, base, 0.016); if (!lap && s.turns >= 1) lap = s.t; rmin = Math.min(rmin, s.r); rmax = Math.max(rmax, s.r); }
      expect(lap).toBeCloseTo(1.67, 1); expect(rmin).toBeGreaterThan(0.049); expect(rmax).toBeLessThan(0.052);
      expect(Math.abs(M.beadEnergy(s, base) / e0 - 1)).toBeLessThan(1e-5);
    });
    it("is slowed by air, which carries none of the pull: drag a tenth of it, about 7 laps, then the rod", () => {
      const p = { ...base, air: "in" }, s = M.beadStep(M.beadStart(p), p, 0.001); expect(s.Fd / s.F).toBeGreaterThan(0.08); expect(s.Fd / s.F).toBeLessThan(0.15);
      expect(s.F).toBeCloseTo(M.beadStep(M.beadStart(base), base, 0.001).F, 9);
      const a = run({ air: "in" }); expect(a.state).toBe("rod"); expect(a.turns).toBeGreaterThan(5); expect(a.turns).toBeLessThan(9);
      let e = M.beadEnergy(M.beadStart(p), p); const q = M.beadStart(p); while (q.state === "fly") { M.beadStep(q, p, 0.016); if (q.state !== "fly") break; const n = M.beadEnergy(q, p); expect(n).toBeLessThanOrEqual(e + 1e-15); e = n; }
    });
    it("goes straight past an unrubbed rod, sticks when slow, only bends when fast, and always feels a pull toward the rod", () => {
      const s = run({ rubs: 0 }); expect(s.state).toBe("wall"); expect(s.z).toBeCloseTo(M.LAUNCH.z, 12);
      const slow = run({ rubs: 10, v: 0.05, air: "in" }); expect(slow.state).toBe("rod"); expect(slow.t).toBeLessThan(0.5);
      const fast = run({ v: 0.6 }); expect(fast.state).toBe("wall"); expect(fast.z).toBeLessThan(M.LAUNCH.z); expect(fast.turns).toBeLessThan(0.5);
      const b = M.beadStep(M.beadStart(base), base, 0.4); expect(b.ax * b.x + b.az * b.z).toBeLessThan(0); expect(Math.abs(b.ax * b.z - b.az * b.x)).toBeLessThan(1e-9);
      const bend = [2, 5, 10].map((rubs) => run({ rubs, v: 0.6 }).z); expect(bend[0]).toBeGreaterThan(bend[1]); expect(bend[1]).toBeGreaterThan(bend[2]);
      for (const v of [0, 0.05, 0.6]) for (const aim of [-30, 30]) for (const rubs of [0, 10]) expect(Number.isFinite(run({ v, aim, rubs }, 5).x)).toBe(true);
    });
  });

  it("3 sort: rope a cliff, magnet a fast fall, Earth flat; the air matters only to what the air was touching", () => {
    expect(Object.keys(M.PAIRS)).toEqual(["rope", "fan", "magnet", "balloon", "earth", "chute"]);
    expect(M.pairForce("rope", 0, 1)).toBe(5); expect(M.pairForce("rope", 0.001, 1)).toBe(0);
    expect(M.pairForce("fan", 0.1, 1)).toBeCloseTo(0.20, 2); expect(M.pairForce("fan", 0.1, 0)).toBe(0); expect(M.pairForce("fan", 0.2, 0)).toBe(0);
    expect(M.pairForce("magnet", 0.02, 1)).toBeCloseTo(1.0, 1); expect(M.pairForce("magnet", 0.04, 1)).toBeLessThan(0.15); expect(M.pairForce("magnet", 1, 1)).toBeGreaterThan(0);
    expect(M.pairForce("balloon", 0.02, 1) * 1000).toBeCloseTo(0.5, 1);
    expect(M.pairForce("earth", 0, 1)).toBeCloseTo(0.50, 2); expect(M.pairForce("earth", 1, 1) / M.pairForce("earth", 0, 1)).toBeCloseTo(1, 5);
    for (const k of ["magnet", "balloon", "earth"]) expect(M.pairForce(k, 0.1, 0)).toBe(M.pairForce(k, 0.1, 1));
    for (const k of ["fan", "magnet", "balloon"]) for (let g = 0; g < 1; g += 0.05) expect(M.pairForce(k, g + 0.05, 1)).toBeLessThan(M.pairForce(k, g, 1));
    const a = M.pairForce("chute", 0.5, 1), v = M.pairForce("chute", 0.5, 0); expect(a.drag).toBe(a.weight); expect(v.drag).toBe(0); expect(v.weight).toBeCloseTo(0.5, 2);
  });

  describe("4 attract", () => {
    const order = 1, O = M.hangOrder(order), which = (q: number) => Object.keys(O).find((k) => O[k] === q) as string;
    const near = (q: number, wand: number, to: number, tip = "plastic") => { const p = { wand, d: 25, tip, which: which(q), order }, s = M.hangStart(p); while (p.d > to && !s.stuck) { p.d -= 0.005; M.hangStep(s, p, 0.02); } for (let i = 0; i < 400; i++) M.hangStep(s, p, 0.016); return { p, s }; };
    it("shuffles one +4, one -4 and one 0 on every reset", () => {
      const seen = new Set<string>(); for (let i = 0; i < 60; i++) { const v = Object.values(M.hangOrder(i)); expect([...v].sort()).toEqual([-4, 0, 4]); seen.add(v.join()); } expect(seen.size).toBe(6);
    });
    it("leans as the sheet says: the like ball 3.2° away at 8 cm; the opposite 3.9° in at 10 and stuck by 8; the plain one 1.8° at 7 and stuck by 6", () => {
      expect(deg(near(4, 40, 8).s.th)).toBeCloseTo(-3.2, 1); expect(deg(near(-4, 40, 10).s.th)).toBeCloseTo(3.9, 1); expect(near(-4, 40, 8).s.stuck).toBe(true);
      expect(deg(near(0, 40, 7).s.th)).toBeCloseTo(1.8, 1); expect(near(0, 40, 6).s.stuck).toBe(true);
    });
    it("pulls the plain ball for either sign, just the same; only the like ball is ever pushed, up to 60 nC at the 6 cm stop", () => {
      expect(near(0, 40, 7.2).s.th).toBeCloseTo(near(0, -40, 7.2).s.th, 9); expect(near(0, 40, 7.2).s.th).toBeGreaterThan(0);
      for (const w of [20, 40, 60]) { const { s } = near(4, w, 6); expect(s.stuck).toBe(false); expect(s.th).toBeLessThan(0); expect(near(-4, -w, 6).s.th).toBeCloseTo(s.th, 9); }
      for (const q of [4, -4, 0]) expect(Math.abs(near(q, 0, 6).s.th)).toBeLessThan(1e-9);
      expect(Math.abs(deg(near(0, 60, 25).s.th))).toBeLessThan(0.05);
    });
    it("moves charge about the ball but makes none, and the near side is the opposite one", () => {
      for (const q of [0, 4]) { const { s } = near(q, 40, 7.2); let sum = 0; const n = 4000; for (let i = 0; i < n; i++) sum += M.surfaceDensity(-1 + (2 * i + 1) / n, s) / n; expect(sum).toBeCloseTo(q / 4, 3); expect(M.surfaceDensity(1, s)).toBeLessThan(M.surfaceDensity(-1, s)); }
      const { s } = near(0, 40, 7.2); expect(M.surfaceDensity(1, s)).toBeLessThan(0); expect(M.surfaceDensity(-1, s)).toBeGreaterThan(0); expect(M.shiftDots(s)).toBeGreaterThan(15); expect(M.shiftDots(s)).toBeLessThan(60);
      expect(M.shiftFrac(s)).toBeGreaterThan(0.3); expect(M.shiftFrac(s)).toBeLessThanOrEqual(1);
      expect(M.imageForce(4e-8, 4e-9, 2)).toBeCloseTo(M.F(4e-8, 4e-9, 2), 8);                  // far off, the plain two-charge law
    });
    it("frees a stuck ball when the wand is put to 0; a metal tip shares the charge and the ball springs away", () => {
      const { p, s } = near(0, 40, 6); p.wand = 0; for (let i = 0; i < 600; i++) M.hangStep(s, p, 0.016); expect(s.stuck).toBe(false); expect(Math.abs(s.th)).toBeLessThan(0.001);
      for (const q of [0, -4]) { const m = near(q, 40, 6, "metal").s; expect(m.shared).toBe(true); expect((m.q + m.W) * 1e9).toBeCloseTo(40 + q, 9); expect(m.th).toBeLessThan(-0.05); }
    });
  });

  it("5 field: 0.15 mN at 60 cm from one globe, double between opposites, nothing between equal likes, no force from its own shell inside", () => {
    const L = [-0.6, 1.5, 0], R = [0.6, 1.5, 0], mid = [0, 1.5, 0], f = (qL: number, qR: number, at = mid) => M.testForce({ qL, qR, L, R }, at)[0] * 1000;
    expect(f(300, 0)).toBeCloseTo(0.15, 3); expect(f(300, -300)).toBeCloseTo(0.30, 3); expect(Math.abs(f(300, 300))).toBeLessThan(1e-12); expect(f(0, 0)).toBe(0);
    expect(f(300, 150)).toBeGreaterThan(0); expect(f(300, 150)).toBeLessThan(f(300, 0));
    expect(M.globeField({ qL: 300, qR: 0, L, R }, -0.55, 1.5, 0)).toEqual([0, 0, 0]);
    expect(M.globeField({ qL: 300, qR: -300, L, R }, -0.55, 1.5, 0)[0]).toBeGreaterThan(0);    // the other globe still counts in there
    // Gauss: the field through a closed ball round one globe counts exactly that globe's charge
    let flux = 0; const n = 20000, a = 0.3; for (let i = 0; i < n; i++) { const c = 1 - (2 * i + 1) / n, s = Math.sqrt(1 - c * c), h = i * 2.399963; const e = M.globeField({ qL: 300, qR: -200, L, R }, L[0] + a * s * Math.cos(h), L[1] + a * c, a * s * Math.sin(h)); flux += (e[0] * s * Math.cos(h) + e[1] * c + e[2] * s * Math.sin(h)) * 4 * Math.PI * a * a / n; }
    expect(flux / (4 * Math.PI * M.KE) * 1e9).toBeCloseTo(300, 0);
    const p = { qL: 300, qR: -300, L, R }, s = M.testStart([0, 1.5, 0]); while (s.state === "fly" && s.t < 60) M.testStep(s, p, 0.03);
    expect(s.state).toBe("globe"); expect(s.on).toBe(1); expect(s.x).toBeCloseTo(0.485, 3);
    const still = M.testStart(mid); for (let i = 0; i < 100; i++) M.testStep(still, { qL: 300, qR: 300, L, R }, 0.05); expect(still.x).toBeCloseTo(0, 9);
  });

  it("6 charge: rubbing makes none. -32 and +32, signs by the published list, 1 atom in 360,000", () => {
    const c = (rod: string, mitt: string, strokes = 10, damp = 40) => M.rubCharge({ rod, mitt, strokes, damp });
    expect(M.RUB.map((m) => m.id)).toEqual(["glass", "hair", "nylon", "wool", "paper", "rubber", "pvc", "teflon"]);
    expect(c("rubber", "wool").rod).toBeCloseTo(-32, 0); expect(c("rubber", "wool").mitt).toBeCloseTo(32, 0); expect(c("glass", "paper").rod).toBeGreaterThan(0);
    for (const a of M.RUB) for (const b of M.RUB) for (const n of [0, 1, 30]) for (const damp of [20, 90]) { const s = c(a.id, b.id, n, damp); expect(s.total).toBe(0); expect(Math.abs(s.rod)).toBeLessThanOrEqual(50); expect(Math.sign(s.rod) || 0).toBe(a.id === b.id || n === 0 ? 0 : Math.sign(a.score - b.score)); }
    const up = [5, 10, 20, 30].map((n) => -c("rubber", "wool", n, 20).rod); for (let i = 1; i < 4; i++) expect(up[i]).toBeGreaterThan(up[i - 1]); expect(up[3]).toBeGreaterThan(46); expect(up[3] - up[2]).toBeLessThan(6);
    expect(M.atomsPerElectron(50) / 1000).toBeCloseTo(362, 0);
    const p = { rod: "rubber", mitt: "wool", damp: 90 }, s = M.rubStart(); for (let i = 0; i < 100; i++) M.rubStep(s, p, 0.01, 0.1); const q = s.rod; for (let i = 0; i < 200; i++) M.rubStep(s, p, 0.05, 0); expect(s.rod / q).toBeLessThan(0.06); expect(s.total).toBe(0);
  });

  it("7 questions: forty readings; Team A cannot tell, Team B can; colour changes nothing; two changes at once are refused", () => {
    const D = M.cloudData(); expect(D.readings.length).toBe(40); expect(M.cloudData()).toEqual(D);
    for (const o of D.readings) { expect(Math.abs(o.F / (M.F(M.nC(o.qA), M.nC(40), o.d / 100) * 1000) - 1)).toBeLessThanOrEqual(0.03); expect(o.F).toBeLessThan(6.2); }
    expect(D.teams.A.map((o) => [o.d, o.qA, o.F.toFixed(1)])).toEqual([[6, 10, "1.0"], [9, 30, "1.3"], [12, 60, "1.5"]]); expect(D.teams.B.map((o) => o.F.toFixed(1))).toEqual(["4.0", "1.8", "1.0"]);
    const on = M.onSheet(D.readings, { across: "charge", at: 40, turn: 0 }); expect(on.length).toBe(10); expect(on.every((i) => D.readings[i].qA === 40)).toBe(true);
    expect(M.onSheet(D.readings, { across: "distance", at: 12 }).every((i) => D.readings[i].d === 12)).toBe(true); expect(M.onSheet(D.readings, { across: "charge", at: 55 }).length).toBe(0);
    const tilt = M.onSheet(D.readings, { across: "charge", at: 40, turn: 50 }).map((i) => D.readings[i]); expect(new Set(tilt.map((o) => o.qA)).size).toBeGreaterThan(1); expect(new Set(tilt.map((o) => o.d)).size).toBeGreaterThan(1);
    const j = (change: string, keep: unknown, p?: P) => { const v = M.judge({ change, keep }, p); return [v.ok, v.answer, v.why]; };
    expect(j("distance", "charge")).toEqual([true, "weaker", "ok"]); expect(j("charge", "distance")).toEqual([true, "stronger", "ok"]); expect(j("colour", "both")).toEqual([true, "none", "ok"]);
    expect(j("distance", "charge", { team: "A" })).toEqual([false, null, "nodata"]); expect(j("distance", "charge", { team: "B" })).toEqual([true, "weaker", "ok"]);
    expect(j("distance", "colour")).toEqual([false, null, "two"]); expect(j("colour", "distance")).toEqual([false, null, "two"]); expect(j("charge", "charge")).toEqual([false, null, "same"]);
    expect(j("distance", "charge", { team: "A", extra: [M.robotRead(12, 10, 1)] })).toEqual([true, "weaker", "ok"]);          // one more reading mends Team A's plan
  });

  describe("8 distance", () => {
    it("holds the balls 12, 6, 24 and 4 cm apart with 36°, 149°, 7.5° and 338° of twist, and settles there", () => {
      const T = [[0.12, 36, 1.0], [0.06, 149, 4.0], [0.24, 7.5, 0.25], [0.04, 338, 9.0]]; for (const [r, tw] of T) expect(Math.abs(M.twistFor(r) - tw)).toBeLessThan(0.6);
      const p = { knob: 0, damp: 0 }, s = M.twistStart(p); expect(s.r).toBeCloseTo(0.12, 2);
      for (const [r, tw, mN] of T) { p.knob = M.knobFor(r); for (let i = 0; i < 700; i++) M.twistStep(s, p, 0.02); expect(s.r).toBeCloseTo(r, 4); expect(s.F * 1000).toBeCloseTo(mN, 1); expect(Math.abs(s.twist - tw)).toBeLessThan(0.7); }
      p.knob = -90; for (let i = 0; i < 700; i++) M.twistStep(s, p, 0.05); expect(s.r).toBeGreaterThan(0.29); expect(s.F).toBeGreaterThan(1.5e-4);
      p.knob = 330; for (let i = 0; i < 700; i++) M.twistStep(s, p, 0.05); expect(s.r).toBeCloseTo(0.04, 3);
    });
    it("sets Coulomb's own readings of 1785 beside the law: 36, 144, 575.5 against 36, 146, 656, his closest one 12 % short", () => {
      expect(M.COULOMB.map((c) => c.twist)).toEqual([36, 144, 575.5]); expect(M.COULOMB.map((c) => Math.round(c.law))).toEqual([36, 146, 656]);
      for (const c of M.COULOMB) expect(Math.abs(c.twist / c.law - 1)).toBeLessThan(0.13);
    });
    it("counts 32, 8 and 2 of 400 lines through the same frame, and loses force in damp air only", () => {
      expect([0.06, 0.12, 0.24].map(M.linesThrough)).toEqual([32, 8, 2]); expect(M.linesThrough(0.01)).toBe(400);
      const run = (damp: number) => { const p = { knob: M.knobFor(0.06), damp }, s = M.twistStart(p); while (s.t < 120) M.twistStep(s, p, 0.05); return s; };
      expect(run(0).r).toBeCloseTo(0.06, 4); expect(run(0).q).toBe(40e-9); expect(run(1).r).toBeLessThan(0.05); expect(run(1).F).toBeLessThan(0.7 * M.F(40e-9, 40e-9, run(1).r));
    });
  });

  it("9 magnitude: double one, double the push; double both, four times. It floats at the mark and the balance feels every newton", () => {
    const rest = (qLow: number, qUp: number, rings: number) => { const p = { qLow, qUp, rings }, s = M.floatStart(p); let top = 0; for (let i = 0; i < 700; i++) { M.floatStep(s, p, 0.02); top = Math.max(top, s.z); } return { p, s, top }; };
    for (const [l, u, k, mN] of [[80, 20, 0, 1], [160, 20, 1, 2], [160, 40, 3, 4]]) { const { p, s } = rest(l, u, k); expect(s.state).toBe("float"); expect(s.z).toBeCloseTo(0.121, 3); expect(M.pairsOf(p).F * 1000).toBeCloseTo(mN, 1); expect(M.scaleReading(p, s)).toBeCloseTo(0.1 * (k + 1), 3); }
    const q = M.pairsOf({ qLow: 160, qUp: 40 }); expect([q.low, q.up, q.pairs]).toEqual([8, 2, 16]); expect(q.each * 1000).toBeCloseTo(0.25, 3);
    const hi = rest(240, 60, 0); expect(hi.s.z).toBeCloseTo(0.363, 3); expect(hi.top).toBeLessThanOrEqual(0.60);
    for (const [l, u, k] of [[0, 0, 0], [240, 0, 8], [20, 20, 8]]) { const { p, s } = rest(l, u, k); expect(s.state).toBe("sit"); expect(M.scaleReading(p, s)).toBeCloseTo(0.1 * (k + 1), 3); }          // sitting or floating, its weight reaches the balance
    expect(M.pairsOf({ qLow: 80, qUp: 90 }).up).toBe(3);                                       // the air takes what is over 60 nC
  });

  describe("10 lightning", () => {
    const base = { lift: 20, rodH: 20, rodX: 0, rodY: 0, wire: 1 };
    it("needs enough charge: never in gentle air, ready at 20 C, 40 C at the most", () => {
      const run = (lift: number) => { const s = M.cloudStart(); let last = 0; for (let i = 0; i < 2000; i++) { M.cloudStep(s, { lift }, 0.05); expect(s.q).toBeGreaterThanOrEqual(last); last = s.q; } return s; };
      expect(run(0).q).toBe(0); expect(run(10).ready).toBe(false); expect(run(15).q).toBeCloseTo(20, 2); expect(run(15).ready).toBe(true); expect(run(30).q).toBeCloseTo(40, 2);
      expect(M.strainOf(16.7)).toBeCloseTo(1, 2); expect(M.strike({ ...base, lift: 10 }, 1).hit).toBe("none"); expect(M.storms({ ...base, lift: 10 }, 20)).toEqual([]);
    });
    it("comes down 1 km in about 5 ms, in steps no longer than 50 m, and lights up from below in about 13 µs, at a third of the speed of light", () => {
      let d = 0, u = 0; const n = 200;
      for (let i = 1; i <= n; i++) {
        const s = M.strike(base, i); d += s.tDown / n; u += s.tUp / n; expect(s).toEqual(M.strike(base, i));
        expect(s.leader[0][2]).toBe(1000); const end = s.leader[s.leader.length - 1]; expect(s.up[0]).toEqual(s.at); expect(s.up[s.up.length - 1]).toEqual(end);
        for (let k = 1; k < s.leader.length; k++) expect(Math.hypot(...s.leader[k].map((v, j) => v - s.leader[k - 1][j]))).toBeLessThan(65);
        const at = s.at as V3; expect(Math.max(Math.abs(at[0]), Math.abs(at[1]))).toBeLessThan(200); expect(s.reach).toBeGreaterThan(28);
        for (const b of s.branches) for (const v of b) expect(v[2]).toBeGreaterThan(M.groundZ(v[0], v[1]));
      }
      expect(d * 1000).toBeGreaterThan(4.5); expect(d * 1000).toBeLessThan(7); expect(u * 1e6).toBeGreaterThan(10); expect(u * 1e6).toBeLessThan(16);
    });
    it("guards about its own height and more, never the whole farm; a rod does not call down more flashes", () => {
      const near = (h: number) => Math.min(...M.storms({ ...base, rodH: h }, 1500).filter((s) => s.hit === "ground").map((s) => Math.hypot(s.at[0], s.at[1])));
      for (const h of [10, 20, 30]) { expect(near(h)).toBeGreaterThanOrEqual(0.95 * h); expect(near(h)).toBeLessThan(5 * h); }
      const share = (p: P, k: string) => M.storms(p, 1000).filter((s) => s.hit === k).length / 1000, barn = { ...base, rodX: -45, rodY: 20 };
      expect(share({ ...base, rodH: 0 }, "rod")).toBe(0); expect(share({ ...base, rodH: 0 }, "barn")).toBeGreaterThan(0.08); expect(share(barn, "barn")).toBeLessThan(0.01); expect(share(base, "ground")).toBeGreaterThan(0.3);
      expect(share({ ...base, rodH: 30 }, "rod")).toBeGreaterThan(share({ ...base, rodH: 10 }, "rod")); expect(M.storms(base, 500).length).toBe(500);
      expect(M.storms(barn, 300).some((s) => s.burn)).toBe(false); expect(M.storms({ ...barn, wire: 0 }, 300).some((s) => s.burn && s.hit === "rod")).toBe(true);
    });
    it("lets the thunder follow 3 s a kilometre, and a door-knob spark take 12,000 V", () => { expect(M.soundDelay(1000)).toBeCloseTo(2.9, 1); expect(M.sparkVolts(0.004)).toBeCloseTo(12000, 6); });
  });
});

/* ------------------------------------------------------------------ 8C-2 */

/* ------------------------------------------------------------------ 8C-3 */

/* ------------------------------------------------------------------ the labs themselves, played without a page */
type State = Record<string, unknown> & { p: P };
interface Lab { id: string; params: P; presets: { name: string; params: P }[]; setup: (S: State) => void; step: (S: State, dt: number) => void; onDrag: (S: State, e: P) => void; readouts: (S: State) => { value: string }[]; predict: Record<string, { ask: (S: State) => string; options: unknown; answer: (S: State) => string; done: (S: State) => boolean; why: (S: State) => string }> }
const labOf = (id: string) => engine.__REG.find((d) => d.id === id) as unknown as Lab;
const start = (lab: Lab, params: P): State => { const S = { p: { ...params } } as State; lab.setup(S); return S; };
const run = (lab: Lab, S: State, secs: number) => { for (let i = 0; i < secs * 30; i++) lab.step(S, 1 / 30); };

describe("8C-1 — as a student plays it", () => {
  it("8C-1: the bead leaves at the speed and aim that the hand has set", () => {
    const lab = labOf("g8c-electric-force"), S = start(lab, { ...lab.params, setup: "noncontact", rubs: 0, air: "out" }); run(lab, S, 5);
    const at = (phase: string, x: number, y: number, dx = 0, dy = 0) => lab.onDrag(S, { id: "shoot", phase, x, y, dx, dy });
    const v0 = Number(S.p.v); at("start", 300, 200); at("move", 300 - 3 * (40 - v0), 200, -3 * (40 - v0), 0); expect(S.p.v).toBe(40); at("end", 0, 0);
    run(lab, S, 0.6); const b = S.b as { vx: number; vz: number }; expect(Math.hypot(b.vx, b.vz)).toBeCloseTo(0.40, 3);
  });
  it("8C-1: the field lines drawn are even-handed: as many out of + as into −, mirror images, none lost", () => {
    type Line = { P: V3[]; from: number | null; to: number | null }; const lines = (qL: number, qR: number) => (M as unknown as { fieldLines: (p: P) => Line[] }).fieldLines({ qL, qR, L: [-0.6, 0, 1.62], R: [0.6, 0, 1.62] });
    const n = (L: Line[], f: number | null, to: number | null) => L.filter((l) => l.from === f && l.to === to).length;
    const O = lines(300, -300); expect(n(O, 0, 1)).toBeGreaterThan(10); expect(n(O, 0, null)).toBe(n(O, null, 1)); expect(n(O, 0, null)).toBeGreaterThan(5); expect(n(O, 1, 0)).toBe(0);
    for (const q of [300, -300]) { const T = lines(q, q); expect(T.length).toBe(72); const [a, b] = q > 0 ? [n(T, 0, null), n(T, 1, null)] : [n(T, null, 0), n(T, null, 1)]; expect(a).toBe(b); for (const l of T) expect(l.P.every((u) => (u[0] < 0.02) === (l.P[q > 0 ? 0 : l.P.length - 1][0] < 0) || Math.abs(u[0]) < 0.02)).toBe(true); }
    for (const l of O) for (let i = 1; i < l.P.length - 1; i++) { const e = M.E([{ x: -0.6, y: 0, z: 1.62, q: 300e-9, r: 0.1 }, { x: 0.6, y: 0, z: 1.62, q: -300e-9, r: 0.1 }], ...l.P[i]), d = l.P[i + 1].map((v, k) => v - l.P[i][k]); expect(e[0] * d[0] + e[1] * d[1] + e[2] * d[2]).toBeGreaterThan(0); }
    expect(lines(0, 0).length).toBe(0);
  });
  it("8C-1: tags are set by tapping the cards, and the covers come off only when all three are tagged", () => {
    const lab = labOf("g8c-electric-force"), S = start(lab, { ...lab.params, setup: "attract" }), tap = (id: string) => { lab.onDrag(S, { id, phase: "start", x: 0, y: 0, dx: 0, dy: 0 }); lab.onDrag(S, { id, phase: "end", x: 0, y: 0, dx: 0, dy: 0 }); };
    tap("tagA"); expect(S.p.tagA).toBe("+"); tap("tagA"); expect(S.p.tagA).toBe("-"); tap("tagA"); expect(S.p.tagA).toBe("0"); tap("tagA"); expect(S.p.tagA).toBe("+"); tap("covers"); expect(S.p.covers).toBe("on"); tap("tagB"); tap("tagC"); tap("covers"); expect(S.p.covers).toBe("on");                              // a guess is not a test
    for (const k of ["A", "B", "C"]) for (const w of [40, -40]) { S.p.ball = k; S.p.wand = w; S.p.wd = 9; run(lab, S, 14); S.p.wd = 25; run(lab, S, 3); } tap("covers"); expect(S.p.covers).toBe("off");
  });
  it("8C-1: every ball, tested with both signs from 6 to 9 cm and flipped where it hangs, gives true evidence", () => {
    const lab = labOf("g8c-electric-force"), q0 = { ...lab.params, setup: "attract" }, order: Record<string, number> = { A: -4, B: 0, C: 4 };
    for (const k of ["A", "B", "C"]) for (const d of [6, 7, 8, 9]) for (const first of [40, -40]) {
      const S = start(lab, { ...q0, ball: k, wand: first, wd: d }), id = "flip"; run(lab, S, 14); lab.onDrag(S, { id, phase: "start", x: 0, y: 0, dx: 0, dy: 0 }); lab.onDrag(S, { id, phase: "end", x: 0, y: 0, dx: 0, dy: 0 }); expect(S.p.wand).toBe(-first); run(lab, S, 10); S.p.wd = d; run(lab, S, 14);
      const seen = (S.seen4 as Record<string, Record<string, number>>)[k], c = order[k], name = [k, c, d, first].join(" "); expect(seen["1"], name).toBe(c > 0 ? -1 : 1); expect(seen["-1"], name).toBe(c < 0 ? -1 : 1);
    }
  }, 60000);
  it("8C-1: the leap onto the wand is slowed, and still ends stuck", () => {
    const lab = labOf("g8c-electric-force"), S = start(lab, { ...lab.params, setup: "attract", wd: 4 }); let slow = 0; for (let i = 0; i < 300; i++) { lab.step(S, 1 / 30); if (S.slow4) slow++; } expect((S.hg as Hang).stuck).toBe(true); expect(slow).toBeGreaterThan(8); expect(slow).toBeLessThan(90);
  });
  it("8C-1: the slow parting never shows a gap below nothing, and the push ends as the gap opens", () => {
    const s = M.stoneStart({}); let end = -1; while (s.t < 3) { M.stoneStep(s, { push: 40, floor: "ice" }, 1e-4, null); expect(s.gap).toBeGreaterThanOrEqual(0); if (end < 0 && s.left !== null && s.left > 0 && s.touches === 1 && s.t > 1.7) end = s.gap; }
    expect(end).toBeGreaterThanOrEqual(0); expect(end).toBeLessThan(2e-5);
  });
});

/* a release leaves this group out while any lab named in its title is still held */
