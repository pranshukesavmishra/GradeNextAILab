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
type Blk = { x: number; y: number; z: number; l: number; w: number; h: number; ang: number; J: number };
type Piece = Blk & { state: string; to: number; F: number };
type Bf = { fx: number; fy: number; torque: number };
type Align = { m: number; order: number; jumps: number; patches: { a: number; th: number }[] };
type Car = { state: string; y: number; peak: number; tore: boolean; t: number; mag: number };
type Boat = { x: number; y: number; ang: number; F: number; torque: number };
type Eb = { B: number; tip: number; mlat: number; north: number; east: number; turn: number };
type Heat = { t: number; T: number; Tcore: number; open: boolean; smoke: boolean };
type Row = { turns: number; current: number; core: string; cells: number };
interface Magnets {
  blockB: (b: Blk, x: number, y: number, z: number, out?: number[]) => V3; blocksB: (b: Blk[], x: number, y: number, z: number, out?: number[]) => V3; blockForce: (a: Blk | Blk[], b: Blk) => Bf;
  cutBar: (c: number[], L?: number) => Piece[]; barPiece: (x: number, l: number) => Piece; faceStrength: (l: number) => number; strengthAt: (w: string, d: number) => number; pieceStep: (p: Piece[], i: number, dt: number) => Piece; barForce: (g: number, unlike?: boolean) => number;
  THINGS: { id: string; magnetic: boolean; keeps: boolean; massg: number }[]; pullOn: (t: string, h: number, s?: string, T?: number, m?: number) => number; shareOf: (t: string, h: number, s?: string, T?: number) => number; jumpHeight: (t: string, s?: string, T?: number) => number;
  alignStart: (n?: number, seed?: number) => Align; alignStep: (s: Align, H: number, T: number, Tc: number, hard: boolean, dt: number) => Align; alignHit: (s: Align) => Align; clipsHeld: (m: number) => number;
  wireShape: (b: number, t: number, n?: number) => V3[]; wireB: (p: V3[], I: number, x: number, y: number, z: number, out?: number[]) => V3; compassAngle: (I: number, d: number) => number; driftSpeed: (I: number, d: number) => number; heatStart: () => Heat; heatStep: (s: Heat, I: number, dt: number) => Heat;
  circuit: (p: P) => { I: number; R: number; len: number; power: number; short: boolean }; tipStrength: (p: P) => number; remanent: (p: P) => number; clips: (B: number) => number; smokeStart: () => Heat; smokeStep: (s: Heat, p: P, dt: number) => Heat;
  fairness: (r: Row[], a: string) => { solid: boolean; moved: string[] }[]; crane: (t: number, I: number) => { B: number; hold: number }; carStart: () => Car; carStep: (s: Car, p: P, dt: number) => Car;
  earthField: (la: number, lo: number, o?: P) => Eb; magneticPole: { lat: number; lon: number; year: number }; kmBetween: (a: P, b: P) => number; walkStart: (la: number, lo: number) => { lat: number; lon: number; tip: number; done: boolean; t: number }; stepWalk: (s: unknown, dt: number) => unknown;
  boatStart: (a?: number) => Boat; boatStep: (s: Boat, p: P, dt: number) => Boat; standoff: (v: number, n?: number) => number; auroraLat: (v: number) => number; spaceField: (x: number, y: number, z: number, p?: P, out?: number[]) => V3; insideField: (x: number, y: number, z: number, v: number) => boolean;
  coreTemps: { k: string; r: number; T: number }[];
}
const W = loadModel<Magnets>("g8c-magnets", "sims-g8c-12.js", "G8C_M2");
const mT = (b: number) => b * 1000, len3 = (v: number[]) => Math.hypot(v[0], v[1], v[2]);

describe("8C-2 Magnets and Electromagnets — the models", () => {
  describe("1 poles", () => {
    it("has the sheet's strengths: 145, 142, 111 and 77 mT at 2 mm; cube against plate 175 to 67 near, 1.2 to 29 far", () => {
      const near = (v: number, w: number, d = 1) => expect(Math.abs(mT(v) - w)).toBeLessThan(d);
      near(W.faceStrength(0.08), 145); near(W.faceStrength(0.04), 142); near(W.faceStrength(0.01), 111); near(W.faceStrength(0.005), 77);
      near(W.strengthAt("cube", 0.005), 175); near(W.strengthAt("plate", 0.005), 67.5); near(W.strengthAt("cube", 0.01), 59); near(W.strengthAt("plate", 0.01), 63); near(W.strengthAt("cube", 0.05), 1.2, 0.1); near(W.strengthAt("plate", 0.05), 28.8);
    });
    it("never leaves a single pole: as much field goes into every closed box as comes out, even through a cut", () => {
      const ps = W.cutBar([0.013, 0.05]); ps[1].x += 0.01; ps[2].x += 0.03; ps[2].y = 0.01; ps[2].ang = 0.4;
      const box = (cx: number, a: number) => { let s = 0, g = 0; const n = 200; for (let k = 0; k < 3; k++) for (const e of [-1, 1]) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const u = ((i + 0.5) / n - 0.5) * 2 * a, v = ((j + 0.5) / n - 0.5) * 2 * a, q = [0, 0, 0]; q[k] = e * a; q[(k + 1) % 3] = u; q[(k + 2) % 3] = v; const B = W.blocksB(ps, q[0] + cx, q[1], q[2])[k] * e; s += B; g += Math.abs(B); } return Math.abs(s) / g; };
      for (const [x, a] of [[-0.04, 0.012], [0.004, 0.02], [0.015, 0.0113], [0.05, 0.0287]]) expect(box(x, a)).toBeLessThan(0.02);
      const b = W.cutBar([]); expect(W.blocksB(b, 0, 0, 0)[0]).toBeGreaterThan(0.3); expect(W.blocksB(b, 0, 0.02, 0)[0]).toBeLessThan(0);      // through the magnet S to N, back outside N to S
      expect(W.blocksB(b, 0.0401, 0.001, 0.001)[0]).toBeCloseTo(W.blocksB(b, 0.0399, 0.001, 0.001)[0], 2);                                      // B crosses the end face unbroken
    });
    it("cuts add up to the whole, and far off a block is a plain two-pole magnet", () => {
      const whole = W.cutBar([]), cut = W.cutBar([0.01, 0.022, 0.05]); expect(cut.length).toBe(4); expect(cut.reduce((s, q) => s + q.l, 0)).toBeCloseTo(0.08, 12);
      for (const q of [[0.05, 0.01, 0], [0.013, 0.004, 0.002], [-0.1, 0.03, 0.02]] as V3[]) { const a = W.blocksB(whole, ...q), b = W.blocksB(cut, ...q); for (let k = 0; k < 3; k++) expect(a[k]).toBeCloseTo(b[k], 9); }
      const m = 0.38 * 0.08 * 0.015 * 0.015; expect(W.blockB(whole[0], 2, 0, 0)[0] / (2 * m / (4 * Math.PI * 8))).toBeCloseTo(1, 2); expect(W.blockB(whole[0], 0, 2, 0)[0] / (-m / (4 * Math.PI * 8))).toBeCloseTo(1, 2);
    });
    it("pulls 0.13 N at 5 cm, 0.84 at 2, 2.4 at 1, 6.4 at 3 mm, pushes just as hard N to N, and obeys action and reaction", () => {
      for (const [g, f] of [[0.1, 0.02], [0.05, 0.13], [0.02, 0.84], [0.01, 2.35], [0.003, 6.44]]) { expect(Math.abs(W.barForce(g) / f - 1)).toBeLessThan(0.25); expect(W.barForce(g, false)).toBeCloseTo(-W.barForce(g), 6); }
      const a = W.barPiece(0, 0.08), b = W.barPiece(0.09, 0.05); b.y = 0.03; b.ang = 0.7; const f = W.blockForce(a, b), r = W.blockForce(b, a);
      expect(f.fx + r.fx).toBeCloseTo(0, 5); expect(f.fy + r.fy).toBeCloseTo(0, 5); expect(f.torque + r.torque + b.x * f.fy - b.y * f.fx).toBeCloseTo(0, 5);
    });
    it("snaps N to S from inside 3 cm, lies still at 6 cm, and throws N and N apart", () => {
      const go = (gap: number, ang: number) => { const p = [W.barPiece(0, 0.08), W.barPiece(0.08 + gap, 0.08)]; p[1].ang = ang; for (let i = 0; i < 250; i++) W.pieceStep(p, 1, 0.016); return p[1]; };
      const s = go(0.03, 0); expect(s.state).toBe("snap"); expect(s.x).toBeCloseTo(0.08, 9); expect(s.to).toBe(0); const f = go(0.06, 0); expect(f.state).toBe("free"); expect(f.x).toBeCloseTo(0.14, 9);
      const n = go(0.01, Math.PI); expect(n.state).toBe("free"); expect(n.x).toBeGreaterThan(0.12); expect(Math.abs(n.ang - Math.PI)).toBeGreaterThan(1);
    });
  });

  describe("2 materials", () => {
    it("lifts iron, steel and nickel only: the nail jumps from 1.7 cm with a tenth of it in step; coin, copper, gold and can never", () => {
      for (const t of W.THINGS) { const h = W.jumpHeight(t.id); if (t.magnetic) { expect(h).toBeGreaterThan(0.01); expect(h).toBeLessThan(0.03); } else { expect(h).toBe(0); expect(Math.abs(W.pullOn(t.id, 0.01))).toBeLessThan(0.01 * t.massg * 0.00981); } }
      expect(W.THINGS.filter((t) => t.magnetic).map((t) => t.id)).toEqual(["nail", "needle", "tin", "nickel"]); expect(W.jumpHeight("nail")).toBeCloseTo(0.0173, 3); expect(W.shareOf("nail", W.jumpHeight("nail"))).toBeCloseTo(0.11, 2);
      expect(W.pullOn("nail", 0.15)).toBeLessThan(1e-5); expect(W.pullOn("nail", 0.003)).toBeLessThan(0.6 * W.pullOn("nail", 0));
      // the pull follows the share in step: half the share, half the pull; and heat takes both together
      expect(W.pullOn("nail", 0, "none", 20, 0.4) / W.pullOn("nail", 0, "none", 20, 0.8)).toBeCloseTo(0.5, 6); for (const T of [400, 608, 740]) expect(W.pullOn("nail", 0, "none", T) / W.pullOn("nail", 0)).toBeCloseTo(W.shareOf("nail", 0, "none", T) / W.shareOf("nail", 0), 6); expect(W.pullOn("nail", 0, "none", 740)).toBeLessThan(0.5 * W.pullOn("nail", 0));
    });
    it("pulls through card, glass and copper as if they were not there, hardly through steel; lets go at 770 and 354 °C", () => {
      for (const s of ["card", "glass", "copper"]) expect(W.pullOn("nail", 0.01, s)).toBe(W.pullOn("nail", 0.01)); expect(W.pullOn("nail", 0.01, "steel") / W.pullOn("nail", 0.01)).toBeLessThan(0.05);
      expect(W.jumpHeight("nail", "none", 760)).toBeGreaterThan(0.01); for (const T of [771, 900]) expect(W.jumpHeight("nail", "none", T)).toBe(0); expect(W.jumpHeight("nickel", "none", 340)).toBeGreaterThan(0.01); expect(W.jumpHeight("nickel", "none", 358)).toBe(0);
    });
    it("lines the crowd up in jumps; soft iron forgets, hard steel keeps, heat and hammer break it; the metal in the patches is never lost", () => {
      const run = (hard: boolean) => { const s = W.alignStart(150, 5), out = [s.m]; let jumps = 0; const go = (H: number, T: number, n = 150) => { for (let i = 0; i < n; i++) { W.alignStep(s, H, T, 770, hard, 0.02); jumps += s.jumps; expect(s.patches.reduce((q, p) => q + p.a, 0)).toBeCloseTo(1, 9); expect(s.m).toBeLessThanOrEqual(1); } out.push(s.m); }; go(1, 20); go(0, 20); W.alignHit(s); out.push(s.m); go(1, 20); go(1, 780); return { out, jumps }; };
      const soft = run(false), hard = run(true); expect(soft.out[0]).toBeLessThan(0.05); expect(soft.jumps).toBeGreaterThan(50);
      expect(soft.out[1]).toBeGreaterThan(0.85); expect(hard.out[1]).toBeGreaterThan(0.8); expect(soft.out[2]).toBeLessThan(0.35); expect(hard.out[2]).toBeGreaterThan(0.65);
      expect(W.clipsHeld(soft.out[2])).toBeLessThanOrEqual(1); expect(W.clipsHeld(hard.out[2])).toBeGreaterThanOrEqual(3); expect(hard.out[3]).toBeLessThan(0.6 * hard.out[2]); expect(soft.out[5]).toBe(0); expect(hard.out[5]).toBe(0);
    });
  });

  describe("3 current", () => {
    it("turns the needle 27°, 45°, 68° for 1, 2, 5 A at 2 cm, 3° at 20 cm, never 90°, and electrons creep at 1.1 mm/s", () => {
      expect(W.compassAngle(1, 0.02)).toBeCloseTo(26.6, 1); expect(W.compassAngle(2, 0.02)).toBeCloseTo(45, 6); expect(W.compassAngle(5, 0.02)).toBeCloseTo(68.2, 1); expect(W.compassAngle(1, 0.2)).toBeCloseTo(2.9, 1); expect(W.compassAngle(0, 0.02)).toBe(0);
      expect(W.compassAngle(10, 0.01)).toBeLessThan(90); expect(W.compassAngle(-2, 0.02)).toBeCloseTo(-45, 6); expect(W.driftSpeed(3, 0.5) * 1000).toBeCloseTo(1.12, 2);
    });
    it("bends one unbroken wire: circles round it when straight, 0.05 mT in one loop, 0.30 mT in ten turns, N one end", () => {
      const st = W.wireShape(0, 10); expect(mT(len3(W.wireB(st, 2, 0.02, 0, 0)))).toBeCloseTo(0.02, 4); const B = W.wireB(st, 2, 0.02, 0, 0.01); expect(B[0] * 0.02 + B[2] * 0.01).toBeCloseTo(0, 12); expect(B[1]).toBeCloseTo(0, 12);
      const one = W.wireB(W.wireShape(0.5, 10), 3, 0, 0, 0)[2]; expect(mT(one)).toBeCloseTo(0.0377, 3); for (const d of [0.02, 0.03, 0.06, 0.09, 0.125]) { const q = W.wireB(W.wireShape(0.5, 8, 181), 4, 0, 0, -d); expect(Math.atan2(Math.hypot(q[0], q[1]), Math.abs(q[2])) * 57.3).toBeLessThan(5); }            // the loop alone: its two leads run side by side and cancel
      const c = W.wireShape(1, 10), ten = W.wireB(c, 3, 0, 0, 0); expect(mT(ten[2])).toBeCloseTo(0.294, 2); expect(W.wireB(c, -3, 0, 0, 0)[2]).toBeCloseTo(-ten[2], 12); expect(len3(W.wireB(c, 0, 0, 0, 0))).toBe(0);
      expect(W.wireB(c, 3, 0, 0, 0.1)[2]).toBeGreaterThan(0); expect(W.wireB(c, 3, 0, 0, -0.1)[2]).toBeGreaterThan(0); expect(W.wireB(c, 3, -0.09, 0, 0)[2]).toBeLessThan(0);
      for (let b = 0; b <= 1; b += 0.02) { const p = W.wireShape(b, 7); expect(p.length).toBe(121); expect(p.every((q) => q.every(Number.isFinite))).toBe(true); let step = 0; for (let i = 10; i < 111; i++) step = Math.max(step, len3(p[i].map((v, k) => v - p[i - 1][k]))); expect(step).toBeLessThan(0.035); }
    });
    it("carries 5 A all day and opens the fuse after some seconds at 10 A", () => {
      const run = (I: number) => { const s = W.heatStart(); while (s.t < 300 && !s.open) W.heatStep(s, I, 0.05); return s; }; expect(run(5).open).toBe(false); expect(run(0).T).toBeCloseTo(20, 9); const f = run(10); expect(f.open).toBe(true); expect(f.t).toBeGreaterThan(3); expect(f.t).toBeLessThan(10);
    });
  });

  describe("4 build", () => {
    const at = (turns: number, o: P = {}) => { const c = W.circuit({ turns, cells: 1, knob: 1, hold: 0, ...o }); return { ...c, B: W.tipStrength({ turns, I: c.I, core: "iron" }) }; };
    it("sets the honest trap: 3.2, 2.3 and 1.5 A for 50, 100 and 200 turns, so 1.5 times and then 1.3 times, not double", () => {
      expect(at(50).I).toBeCloseTo(3.17, 1); expect(at(100).I).toBeCloseTo(2.31, 1); expect(at(200).I).toBeCloseTo(1.48, 1); expect(at(50, { cells: 4 }).I).toBeCloseTo(7.2, 1);
      expect(at(100).B / at(50).B).toBeCloseTo(1.45, 1); expect(at(200).B / at(100).B).toBeCloseTo(1.28, 1); expect(at(50, { cells: 4 }).B / at(50).B).toBeLessThan(2.5); expect(at(0).B).toBe(0); expect(at(50, { cells: 0 }).B).toBe(0);
    });
    it("gives 1, 2, 4 when the current is held, a straight line; iron 15 times a straw, aluminium no better", () => {
      const h = [50, 100, 200].map((t) => at(t, { hold: 1 })); for (const q of h) expect(q.I).toBe(1); expect(h[1].B / h[0].B).toBeCloseTo(2, 2); expect(h[2].B / h[0].B).toBeCloseTo(4, 1); expect(at(200, { hold: 1.5 }).short).toBe(true);
      const t = (core: string) => W.tipStrength({ turns: 100, I: 1, core }); expect(t("iron") / t("straw")).toBeGreaterThan(12); expect(t("iron") / t("straw")).toBeLessThan(18); expect(t("alu")).toBe(t("straw")); expect(t("steel")).toBeLessThan(t("iron")); expect(t("steel")).toBeGreaterThan(t("straw"));
      expect(W.tipStrength({ turns: 200, I: 1000, core: "iron" })).toBeLessThan(2.4);                                      // the core can only do so much
      const keep = (core: string) => W.clips(W.remanent({ turns: 200, I: 1, core })); expect([keep("iron"), keep("steel"), keep("straw")]).toEqual([0, 1, 0]);
      expect(W.clips(0.03) / W.clips(0.015)).toBeGreaterThan(3);                                                           // lift goes with strength squared
    });
    it("can be over-driven: a straw coil smokes in half a minute with 3 cells, the bolt soaks up the heat and lasts two minutes with 4; one or two cells are safe on iron", () => {
      const run = (core: string, turns: number, cells: number, T = 400) => { const I = W.circuit({ turns, cells }).I, s = W.smokeStart(); while (s.t < T && !s.smoke) W.smokeStep(s, { turns, I, core }, 0.05); return s; };
      expect(run("straw", 100, 3).t).toBeLessThan(40); const b = run("iron", 200, 4); expect(b.smoke).toBe(true); expect(b.t).toBeGreaterThan(80); expect(b.t).toBeLessThan(180); for (const n of [50, 100, 200]) for (const c of [1, 2]) expect(run("iron", n, c).smoke).toBe(false); expect(run("iron", 50, 0).T).toBeCloseTo(20, 9);
    });
    it("knows a fair row from an unfair one, and names what else moved", () => {
      const r = (turns: number, current: number, core = "iron", cells = 1): Row => ({ turns, current, core, cells }), R = [r(50, 1), r(100, 1.01), r(100, 1.8), r(200, 1, "straw"), r(50, 2, "iron", 2)];
      expect(W.fairness(R, "turns").map((q) => q.moved)).toEqual([[], [], ["current"], ["core"], ["current", "cells"]]); expect(W.fairness(R, "turns").map((q) => q.solid)).toEqual([true, true, false, false, false]); expect(W.fairness(R, "current").map((q) => q.solid)).toEqual([true, true, true, false, true]);
    });
    it("lifts 1,000 kg from about 3,550 turns x amps, safely from 4,200, and lets go the instant it is off", () => {
      expect(W.crane(355, 10).hold / 9.81).toBeCloseTo(1005, -1); expect(W.crane(700, 10).hold / W.crane(350, 10).hold).toBeGreaterThan(3.5); expect(W.crane(1000, 0).hold).toBe(0);
      const run = (NI: number) => { const s = W.carStart(), p = { turns: NI / 10, I: 10, on: true, lift: 0 }; for (let i = 0; i < 30; i++) W.carStep(s, p, 0.016); p.lift = 3; for (let i = 0; i < 400; i++) W.carStep(s, p, 0.016); return { s, p }; };
      expect(run(3400).s.peak).toBe(0); const m = run(4000).s; expect(m.tore).toBe(true); expect(m.peak).toBeGreaterThan(0.005); expect(m.peak).toBeLessThan(0.2); expect(m.state).toBe("ground");
      const g = run(7000); expect(g.s.y).toBeCloseTo(3, 1); g.p.on = false; const t0 = g.s.t; while (g.s.state !== "ground") W.carStep(g.s, g.p, 0.002); expect(g.s.t - t0).toBeCloseTo(Math.sqrt(2 * 3 / 9.81), 1); expect(g.s.tore).toBe(false);
    });
  });

  describe("5 earth", () => {
    it("tips 0, 36, 59, 74 and 90° at 0, 20, 40, 60 and 90° of magnetic latitude; 0.03 mT at the equator, 0.06 at the poles", () => {
      const p = W.magneticPole; for (const [m, tip] of [[0, 0], [20, 36.1], [40, 59.2], [60, 73.9], [90, 90]]) { const e = W.earthField(p.lat - 90 + m, p.lon); expect(e.mlat).toBeCloseTo(m, 6); expect(e.tip).toBeCloseTo(tip, 1); }
      expect(mT(W.earthField(p.lat - 90, p.lon).B)).toBeCloseTo(0.030, 3); expect(mT(W.earthField(p.lat, p.lon).B)).toBeCloseTo(0.059, 3); expect(W.earthField(-p.lat, p.lon - 180).tip).toBeCloseTo(-90, 6);
      expect(W.earthField(40, 0, { off: true }).B).toBe(0); expect(W.earthField(40, 0, { turned: true }).tip).toBeCloseTo(-W.earthField(40, 0).tip, 9);
    });
    it("leads every walker to the magnetic pole of 2025, 470 km from the North Pole, needle straight down", () => {
      expect(W.kmBetween(W.magneticPole, { lat: 90, lon: 0 })).toBeCloseTo(471, 0);
      for (const [a, b] of [[40, -105], [-34, 151], [52, 0]]) { const s = W.walkStart(a, b); while (!s.done && s.t < 100) W.stepWalk(s, 0.05); expect(s.done).toBe(true); expect(s.tip).toBeGreaterThan(89.9); expect(W.kmBetween(W.magneticPole, s)).toBeLessThan(3); }
    });
    it("turns the cork boat north but does not sail it: under a millionth of a metre in five minutes; a bar magnet does both", () => {
      const s = W.boatStart(0.3); for (let i = 0; i < 6000; i++) W.boatStep(s, { magnet: false }, 0.05); expect(s.ang).toBeCloseTo(Math.PI / 2, 3); expect(Math.hypot(s.x, s.y)).toBeGreaterThan(0); expect(Math.hypot(s.x, s.y)).toBeLessThan(1e-6);
      const b = W.boatStart(Math.PI / 2); for (let i = 0; i < 1200; i++) W.boatStep(b, { magnet: true, mx: 0.2, my: 0 }, 0.016); expect(b.x).toBeGreaterThan(0.03); expect(Math.abs(Math.sin(b.ang))).toBeLessThan(0.5);
    });
    it("squeezes the field from 10.4 to 6 Earth radii and brings the lights from 65° to 48°", () => {
      expect(W.standoff(400)).toBeCloseTo(10.4, 1); expect(W.standoff(900)).toBeCloseTo(5.94, 1); expect(W.standoff(400, 5)).toBeCloseTo(11.0, 1); expect(W.standoff(800, 5) / W.standoff(400, 5)).toBeCloseTo(Math.pow(4, -1 / 6), 6);
      expect(W.auroraLat(400)).toBeCloseTo(65, 0); expect(W.auroraLat(900)).toBeCloseTo(48, 6);
    });
    it("fills space with lines that never end: up at the equator, in at the Arctic, pressed by day, drawn out by night", () => {
      const f = (x: number, y: number, z: number, wind = 400) => W.spaceField(x, y, z, { wind }); expect(mT(f(1, 0, 0)[2])).toBeCloseTo(0.0297, 3); expect(f(0, 0, 1)[2]).toBeLessThan(0);
      for (const wind of [400, 900]) for (const q of [[5, 2, 1], [-8, 3, 4], [-20, -5, 2], [-14, 0, 12], [-35, 6, -3]] as V3[]) { const e = 1e-3; let div = 0; for (let k = 0; k < 3; k++) { const a = [...q] as V3, b = [...q] as V3; a[k] += e; b[k] -= e; div += (f(...a, wind)[k] - f(...b, wind)[k]) / (2 * e); } expect(Math.abs(div) / len3(f(...q, wind))).toBeLessThan(0.01); }
      expect(Math.abs(f(W.standoff(400), 3, 4)[0])).toBeLessThan(1e-9);                                                    // nothing crosses the sunward front
      expect(f(-30, 0, 5)[0]).toBeGreaterThan(1e-8); expect(f(-30, 0, -5)[0]).toBeLessThan(-1e-8); expect(W.insideField(8, 0, 0, 400)).toBe(true); expect(W.insideField(8, 0, 0, 900)).toBe(false); expect(W.insideField(-40, 0, 0, 900)).toBe(true);
      expect(len3(W.spaceField(3, 0, 0, { off: true }))).toBe(0);
      for (const c of W.coreTemps.filter((q) => q.k === "outer" || q.k === "inner")) expect(c.T).toBeGreaterThan(770);
    });
  });
});

/* ------------------------------------------------------------------ 8C-3 */
type Rubble = { t: number; n: number; x: Float64Array; y: Float64Array; z: Float64Array; heat: Float64Array; lumps: number; biggest: number; share: number; spin: number; round: boolean; vImpact: number; lost: number; tHalf: number | null };
type Sums = { px: number; py: number; pz: number; L: number; kin: number; pot: number; hot: number; bind: number; m: number };
type Cabin = { h: number; v: number; state: string; scale: number; pull: number; tFall: number; vHit: number; t: number };
type Judge = { ok: boolean; missing: string | null; a: number | null; b: number | null };
type Cav = { t: number; ang: number; spot: number; F: number; T: number; hit: boolean };
type Orb = { state: string; near: number | null; far: number | null; year: number | null; r: number; E: number; turns: number; t: number };
type Dot = { year: number; x: number; y: number; z: number; au: number; hours: number; kms: number };
type Fall = { t: number; z: number; v: number; vmax: number; trips: number; trip: number | null };
type Sea = { thing: string; x: number; y: number; head: number };
type Night = { turned: boolean; twinTurned: boolean | null; trace: [number, number][]; twinTrace: [number, number][] | null };
type Ghost = { cause: string; dist: number; nights: Night[] };
type Fly = { state: string; before: number; after: number; r: number; near: number; turn: number; jupSlows: number; speedSun: number; speedJup: number; energy: { motion: number; stored: number; jupiter: number; sum: number } };
interface Grav {
  rubbleStart: (p: P) => Rubble; rubbleStep: (s: Rubble, p: P, h: number) => Rubble; rubbleSums: (s: Rubble) => Sums; addHandful: (s: Rubble, x: number, y: number, z: number, n: number) => number; pullsOn: (s: Rubble, i: number, k?: number) => [number, number, number, number][]; fallTime: (m: string) => number;
  gAt: (h: number, m?: number) => number; scaleReading: (p: P) => number; stationSpeed: (h: number) => number; cabinStart: (p: P) => Cabin; cabinStep: (s: Cabin, p: P, dt: number) => Cabin; judgePins: (p: P[], c: string) => Judge;
  cavStart: (seed?: number) => Cav; cavStep: (s: Cav, p: P, dt: number) => Cav; cavPull: (b: string, g: number) => number; PULLS: { id: string; N: number; g: number; salt: number }[];
  weigh: (w: string, kg: number) => number; springScale: (w: string, kg: number) => { N: number; stop: boolean }; kgFor: (w: string, kg: number) => number; balanceRead: (w: string, kg: number, b: number) => number | string; cartPeriod: (kg: number) => number; cartStart: (p: P) => { x: number; T: number | null; t: number; swings: number }; cartStep: (s: unknown, p: P, dt: number) => unknown; shove: (kg: number, N: number, s: number) => number;
  orbitStart: (p: P) => Orb; orbitStep: (s: Orb, dt: number) => Orb; dots: (n: string, y?: number[]) => Dot[]; starYear: (n: string) => number; fitPath: (p: P) => { misfit: number; verdict: string; near: number; path: V3[] }; judgeCentre: (e: P[], c: string) => { ok: boolean; missing: string | null };
  MASS: number; gInside: (r: number, u?: boolean) => number; fieldAt: (x: number, y: number, z: number) => V3; fallStart: (p?: P) => Fall; fallStep: (s: Fall, dt: number) => Fall;
  seaStart: (seed: number, t?: string) => Sea; magAt: (s: Sea, x: number, y: number, h: number) => number; gravAt: (s: Sea, x: number, y: number, h: number) => number; millionths: (m: number) => number; guessMap: (p: { x: number; y: number; v: number }[], nx: number, ny: number) => { v: Float64Array; u: Float64Array }; flagMiss: (s: Sea, x: number, y: number) => number;
  CAUSES: string[]; ghostStart: (seed: number) => Ghost; nightRun: (s: Ghost, p: P) => Night; suspects: (s: Ghost) => { nights: { struck: string[]; code: string; twin: string | null }[]; left: string[]; solved: string | null }; sourceTurn: (p: P) => number;
  flybyStart: (p: P) => Fly; flybyStep: (s: Fly, h: number) => Fly; sunEscape: () => number; FACTS: { ratio: number; onePercent: { N: number; earths: number } }; SCALES: { id: string; holds: string; off: Record<string, string> }[];
}
const V = loadModel<Grav>("g8c-gravity-fields", "sims-g8c-13.js", "G8C_M3");

describe("8C-3 Gravity and Fields — the models", () => {
  describe("1 attractive", () => {
    const run = (p: P, hours: number, dt = 0.01) => { const q = { n: 1000, mat: "rock", size: 1700, stir: 0, seed: 3, ...p }, s = V.rubbleStart(q), a = V.rubbleSums(s); while (s.t < hours - 1e-9) V.rubbleStep(s, q, dt); return { s, a, b: V.rubbleSums(s) }; };
    it("pulls a still cloud into one lump in about 3 and a half hours, a hill or a moon alike", () => {
      expect(V.fallTime("rock")).toBeCloseTo(3.57, 2);
      const moon = run({}, 5).s, hill = run({ size: 10 }, 5).s; expect(moon.share).toBeGreaterThan(0.95); expect(moon.tHalf).toBeGreaterThan(3); expect(moon.tHalf).toBeLessThan(4); expect(hill.tHalf).toBe(moon.tHalf);
      expect(run({}, 1).s.share).toBeLessThan(0.02); expect(moon.vImpact).toBeGreaterThan(1200); expect(moon.vImpact).toBeLessThan(2600); expect(hill.vImpact).toBeLessThan(16);
      expect(moon.round).toBe(true); expect(hill.round).toBe(false); expect(Math.max(...moon.heat)).toBeGreaterThan(0.2); expect(Math.max(...hill.heat)).toBeLessThan(1e-3);
      expect(run({ mat: "iron" }, 5).s.tHalf as number).toBeLessThan(moon.tHalf as number);
    });
    it("keeps the mass, the momentum and the spin, and turns lost motion into heat, stirred or not", () => {
      for (const stir of [0, 40, 100, 150]) { const { a, b } = run({ stir, n: 500 }, 6); expect(b.m).toBeCloseTo(1, 9); expect(Math.hypot(b.px, b.py, b.pz)).toBeLessThan(1e-9); expect(Math.abs(b.L - a.L)).toBeLessThan(0.05 * Math.max(Math.abs(a.L), 0.02)); expect(b.hot).toBeGreaterThan(0); expect(Math.abs(b.kin + b.pot + b.hot - b.bind - a.kin - a.pot)).toBeLessThan(0.12 * (b.hot + b.bind)); }
    });
    it("makes a spinning world with leftovers when stirred, and loses the cloud past 100 %", () => {
      const a = run({ stir: 50 }, 8).s; expect(a.share).toBeGreaterThan(0.2); expect(a.share).toBeLessThan(0.95); expect(a.spin).toBeGreaterThan(0.1); expect(run({ stir: 0 }, 6).s.spin).toBeLessThan(0.05);
      const c = run({ stir: 150 }, 12).s; expect(c.share).toBeLessThan(0.1); expect(c.lost).toBeGreaterThan(0.4); expect(run({ stir: 50 }, 8).s.lost).toBeLessThan(0.05);
    });
    it("gives the same world every time and at every frame rate; takes a late handful; pulls only pull", () => {
      const a = run({ stir: 30, n: 400 }, 4, 0.01).s, b = run({ stir: 30, n: 400 }, 4, 0.0025).s; expect(b.share).toBe(a.share); expect(b.vImpact).toBe(a.vImpact);
      const p = { n: 300, mat: "ice", size: 500, stir: 0, seed: 1 }, s = V.rubbleStart(p); V.rubbleStep(s, p, 0.003); expect(V.addHandful(s, 1.5, 0, 0, 60)).toBe(60); expect(s.n).toBe(360); while (s.t < 20) V.rubbleStep(s, p, 0.02); expect(V.rubbleSums(s).m).toBeCloseTo(1.2, 9); expect(s.share).toBeGreaterThan(0.95);
      const q = V.rubbleStart(p), L = V.pullsOn(q, 5); expect(L.length).toBe(299); for (const [j, x, y, z] of L) expect(x * (q.x[j] - q.x[5]) + y * (q.y[j] - q.y[5]) + z * (q.z[j] - q.z[5])).toBeGreaterThan(0);
      const back = V.pullsOn(q, L[0][0]).find((k) => k[0] === 5) as number[]; expect(back[1] / L[0][1]).toBeCloseTo(-1, 9);
      for (const e of [{ n: 0 }, { n: 1 }, { n: 2000, size: 3500, stir: 150, mat: "iron" }]) { const w = run(e, 0.1).s; expect(w.x.every(Number.isFinite)).toBe(true); }
    });
  });

  it("2 massdistance: 9.8, 9.5, 8.7, 2.45, 1.1, 0.6 N; twice the load or the planet, twice the pull; a cut cabin reads 0 and is pulled as before", () => {
    const N = (h: number, o: P = {}) => V.scaleReading({ h, load: 1, planet: 1, ...o }); expect([0, 100, 400, 6371, 12742, 19000].map((h) => N(h).toFixed(2))).toEqual(["9.82", "9.52", "8.69", "2.46", "1.09", "0.62"]);
    expect(N(400, { load: 2 }) / N(400)).toBeCloseTo(2, 9); expect(N(0, { planet: 2 }) / N(0)).toBeCloseTo(2, 9); expect(N(400, { falling: true })).toBe(0); expect(V.stationSpeed(400) / 1000).toBeCloseTo(7.67, 2);
    const p = { h: 400, load: 2, planet: 1, cut: true }, s = V.cabinStart(p); V.cabinStep(s, p, 1); expect(s.scale).toBe(0); expect(s.pull).toBeCloseTo(2 * V.gAt(400), 1); while (s.state !== "ground") V.cabinStep(s, p, 1);
    expect(s.vHit).toBeCloseTo(Math.sqrt(2 * 3.986e14 * (1 / 6.371e6 - 1 / 6.771e6)), -1); expect(s.tFall).toBeCloseTo(300, -1); expect(s.scale).toBeGreaterThan(19);
    const pin = (h: number, load: number, planet = 1, falling = false) => ({ h, load, planet, falling, N: falling ? 0 : load * V.gAt(h, planet) });
    expect(V.judgePins([pin(0, 1), pin(400, 2), pin(0, 1, 2)], "planet")).toEqual({ ok: true, missing: null, a: 0, b: 2 }); expect(V.judgePins([pin(0, 1), pin(400, 2)], "distance").missing).toBe("also:load"); expect(V.judgePins([pin(0, 1), pin(400, 2)], "planet").missing).toBe("same");
    expect(V.judgePins([], "load").missing).toBe("none"); expect(V.judgePins([pin(0, 1)], "load").missing).toBe("one"); expect(V.judgePins([pin(0, 1), pin(6371, 1, 1, true)], "distance").missing).toBe("falling"); expect(V.judgePins([pin(0, 1), pin(400, 1)], "space")).toEqual({ ok: false, missing: "against", a: 0, b: 1 });
  });

  it("3 unnoticed: 1.5e-7 N turns Cavendish's beam 4 mm in minutes, toward; hollow shells and 40 cm hardly; an open door drowns it", () => {
    expect(V.cavPull("lead", 0.225) * 1e7).toBeCloseTo(1.52, 2);
    const run = (o: P, min: number) => { const p = { big: "lead", side: 1, gap: 22.5, door: false, ...o }, s = V.cavStart(2), tr: number[] = []; for (let i = 0; i < min * 20; i++) { V.cavStep(s, p, 3); tr.push(s.spot); } return { s, tr }; };
    const a = run({}, 180); expect(a.s.spot).toBeGreaterThan(3); expect(a.s.spot).toBeLessThan(4.5); expect(a.tr.indexOf(Math.max(...a.tr)) / 20).toBeCloseTo(7, 0); expect(a.tr[20 * 7]).toBeGreaterThan(1.4 * a.s.spot);
    expect(run({ side: -1 }, 180).s.spot).toBeCloseTo(-a.s.spot, 6); expect(run({ side: 0 }, 60).s.spot).toBe(0); expect(Math.abs(run({ big: "hollow" }, 60).s.spot)).toBeLessThan(0.25); expect(run({ gap: 40 }, 180).s.spot).toBeLessThan(1.3); expect(run({ big: "iron" }, 180).s.spot).toBeLessThan(a.s.spot);
    expect(Math.max(...run({ door: true }, 60).tr.map(Math.abs))).toBeGreaterThan(10);
    const g = Object.fromEntries(V.PULLS.map((q) => [q.id, q.g])); expect(g.everest).toBeGreaterThan(g.moon); expect(g.moon).toBeCloseTo(0.2, 2); expect(g.ship * 1000).toBeCloseTo(4, 0); expect(V.PULLS[0].salt).toBeLessThan(0.5); expect(g.earth / 1000).toBeCloseTo(60, 0);
  });

  it("4 massweight: the spring scale changes with the world, the balance and the cart do not; in the station only the cart works", () => {
    expect(["earth", "mars", "moon", "jupiter", "station"].map((w) => Math.round(V.weigh(w, 10)))).toEqual([98, 37, 16, 248, 0]); expect(V.springScale("jupiter", 40)).toEqual({ N: 500, stop: true }); expect(V.weigh("jupiter", 40)).toBeCloseTo(992, 0);
    for (const w of ["earth", "mars", "moon", "jupiter"]) { expect(V.balanceRead(w, 10, 10)).toBe(0); expect(V.balanceRead(w, 12, 10)).toBe(V.balanceRead("earth", 12, 10)); } expect(V.balanceRead("station", 10, 10)).toBe("cannot tell"); expect(V.kgFor("moon", 10)).toBeCloseTo(60.6, 1);
    expect([5, 10, 20].map((k) => V.cartPeriod(k).toFixed(2))).toEqual(["0.70", "0.99", "1.40"]); for (const world of ["earth", "station"]) { const s = V.cartStart({ pull: 10 }); while (s.t < 8) V.cartStep(s, { kg: 10, world }, 0.016); expect(s.T).toBeCloseTo(0.993, 2); expect(Math.abs(s.x)).toBeLessThan(0.1); } expect(V.shove(40, 100, 1)).toBe(2.5);
  });

  describe("5 apply", () => {
    it("keeps the Earth on its round for the same mass, pulls it in and lets it out again for twice, loses it for half", () => {
      const run = (mass: number, yr = 50) => { const s = V.orbitStart({ mass }), e = s.E; for (let i = 0; i < yr * 50; i++) V.orbitStep(s, 0.02); expect(Math.abs(s.E - e)).toBeLessThan(1e-4 * Math.max(1, Math.abs(e))); return s; };
      const one = run(1); expect(one.r).toBeCloseTo(1, 4); expect(one.turns).toBeCloseTo(50, 2); const two = run(2); expect(two.near).toBeCloseTo(1 / 3, 3); expect(two.far).toBeCloseTo(1, 3); expect(two.state).toBe("round"); expect(run(0.5).state).toBe("away"); expect(run(0.4).r).toBeGreaterThan(50); expect(run(0.7).state).toBe("round"); expect(run(0, 5).r).toBeCloseTo(Math.hypot(1, 10 * Math.PI), 3);
    });
    it("draws S2 as published: 16.0 years, 120 au, 17 light-hours, 7,700 km/s; only about 4.3 million Suns at the right place fit, for a second star too", () => {
      expect(V.starYear("S2")).toBeCloseTo(16.04, 1); expect(V.starYear("S55")).toBeCloseTo(12.25, 1); const q = V.dots("S2", [2018.3789])[0]; expect(q.au).toBeCloseTo(119.5, 0); expect(q.hours).toBeCloseTo(16.6, 1); expect(Math.abs(q.kms - 7700)).toBeLessThan(80);
      const f = (M: number, x = 0, y = 0, star = "S2") => V.fitPath({ M, x, y, star }).verdict; for (const star of ["S2", "S38", "S55"]) { expect(V.fitPath({ M: 4.3, x: 0, y: 0, star }).misfit).toBeLessThan(1e-5); expect(["light", "away"]).toContain(f(3, 0, 0, star)); expect(f(6, 0, 0, star)).toBe("heavy"); }
      expect(f(4.3)).toBe("fits"); expect(f(4)).toBe("light"); expect(f(4.6)).toBe("heavy"); expect(f(4.3, 0.03, 0)).toBe("place"); expect(f(0)).toBe("away"); expect(f(10)).toBe("heavy");
      expect(V.judgeCentre([{ k: "fit" }], "unseen").missing).toBe("close"); expect(V.judgeCentre([{ k: "fit" }, { k: "close" }], "unseen").ok).toBe(true); expect(V.judgeCentre([{ k: "close" }], "cluster").missing).toBe("against:close"); expect(V.judgeCentre([], "unseen").missing).toBe("none");
    });
  });

  it("6 field: PREM adds up to the Earth; 10.7 N/kg at the core, 0 at the centre; pole to pole in 38 min 11 s at 9.9 km/s, 42 min if even", () => {
    expect(V.MASS / 5.972e24).toBeCloseTo(1, 3); expect(V.gInside(6371)).toBeCloseTo(9.82, 2); expect(V.gInside(3480)).toBeCloseTo(10.69, 2); expect(V.gInside(3185)).toBeCloseTo(10.0, 1); expect(V.gInside(0)).toBe(0); expect(V.gInside(12742)).toBeCloseTo(2.455, 2); expect(V.gInside(3185.5, true)).toBeCloseTo(4.91, 2);
    let top = 0; for (let r = 0; r <= 6371; r += 5) { const g = V.gInside(r); top = Math.max(top, g); if (r >= 3480) expect(g).toBeGreaterThan(9.8); } expect(top / 9.82).toBeCloseTo(1.09, 2); const v = V.fieldAt(3000, -2000, 1000); expect(v[0]).toBeLessThan(0); expect(v[1]).toBeGreaterThan(0);
    for (const [uniform, min, vmax] of [[false, 38.18, 9.92], [true, 42.2, 7.91]] as [boolean, number, number][]) { const s = V.fallStart({ uniform }); while (s.trips < 5) V.fallStep(s, 5); expect((s.trip as number) / 60).toBeCloseTo(min, 1); expect(s.vmax / 1000).toBeCloseTo(vmax, 1); expect(Math.abs(s.z)).toBeLessThan(6371.5); expect(Math.abs(s.z)).toBeGreaterThan(6300); }
  });

  it("7 map: the ship shows a high beside a low and lies between; ore one bump, over itself; the wrong sensor nothing; the map knows what it does not know", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const s = V.seaStart(seed, "ship"); let hi = -1e9, lo = 1e9, a = [0, 0], b = [0, 0]; for (let x = -200; x <= 200; x += 5) for (let y = -200; y <= 200; y += 5) { const v = V.magAt(s, s.x + x, s.y + y, 50); if (v > hi) { hi = v; a = [x, y]; } if (v < lo) { lo = v; b = [x, y]; } }
      expect(hi).toBeGreaterThan(120); expect(hi).toBeLessThan(250); expect(-lo / hi).toBeGreaterThan(0.2); expect(a[0] * b[0] + a[1] * b[1]).toBeLessThan(0);
      const o = V.seaStart(seed, "ore"); expect(V.magAt(o, o.x, o.y, 50)).toBe(0); expect(V.gravAt(o, o.x, o.y, 50)).toBeGreaterThan(V.gravAt(o, o.x + 40, o.y, 50)); expect(V.millionths(V.gravAt(o, o.x, o.y, 70))).toBeCloseTo(1.43, 1); const c = V.seaStart(seed, "cave"); expect(V.gravAt(c, c.x, c.y, 50)).toBeLessThan(0); expect(Math.abs(V.gravAt(s, s.x, s.y, 50))).toBeLessThan(0.01);
      expect(Math.abs(V.magAt(s, s.x, s.y, 300)) / Math.abs(V.magAt(s, s.x, s.y, 50))).toBeLessThan(0.02);
    }
    const kinds = new Set(Array.from({ length: 30 }, (_, i) => V.seaStart(i).thing)); expect(kinds.size).toBe(3);
    const o = V.seaStart(4, "ore"), pins = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) { const x = (i - 2) * 300, y = (j - 1.5) * 375; pins.push({ x, y, v: V.gravAt(o, x, y, 50) }); }
    const m = V.guessMap(pins, 40, 40); let k = 0; m.v.forEach((v, i) => { if (v > m.v[k]) k = i; }); expect(V.flagMiss(o, ((k % 40) + 0.5) / 40 * 1500 - 750, (Math.floor(k / 40) + 0.5) / 40 * 1500 - 750)).toBeLessThan(150);
    const one = V.guessMap([{ x: 0, y: 0, v: 5 }], 41, 41), c = 20 * 41 + 20; expect(one.v[c]).toBeCloseTo(5, 2); expect(one.u[c]).toBeLessThan(0.02); expect(one.u[0]).toBeGreaterThan(0.99); expect(one.v[0]).toBeCloseTo(0, 3); expect(V.guessMap([], 4, 4).u[0]).toBe(1);
  });

  describe("8 evidence", () => {
    it("lets the magnet through wall and mesh, the charge through neither; steel cannot tell them apart; 3 m is lost in the wobble", () => {
      const t = (cause: string, cover = "none", dist = 1, flip = false) => V.sourceTurn({ cause, cover, dist, flip }); expect(t("magnet", "mesh")).toBe(t("magnet")); expect(t("magnet")).toBeGreaterThan(8); expect(t("magnet", "steel")).toBeLessThan(1); expect(t("plastic", "mesh")).toBe(0); expect(t("plastic", "steel")).toBe(0);
      expect(t("magnet", "none", 1, true)).toBe(-t("magnet")); expect(t("plastic", "none", 1, true)).toBe(t("plastic")); for (const c of ["magnet", "plastic"]) { expect(t(c, "none", 3)).toBeLessThan(1); expect(t(c, "none", 0.5)).toBeGreaterThan(t(c)); }
    });
    it("strikes off only what a night has shown, and never the true cause", () => {
      const sets: P[] = [{}, { feet: true }, { air: "out" }, { cover: "mesh" }, { cover: "steel" }, { twin: true }, { feet: true, air: "out" }, { feet: true, air: "out", cover: "steel", twin: true }];
      for (const cause of V.CAUSES) for (let seed = 0; seed < 25; seed++) { const s = V.ghostStart(seed); s.cause = cause; for (const p of sets) { V.nightRun(s, p); const z = V.suspects(s); expect(z.left).toContain(cause); } expect(V.suspects(s).solved).toBe(cause); }
      const one = (cause: string, p: P) => { const s = V.ghostStart(1); s.cause = cause; const n = V.nightRun(s, p), z = V.suspects(s); return [n.turned, n.twinTurned, z.nights[0].code, z.left.length]; };
      expect(one("magnet", {})).toEqual([true, null, "plain", 4]); expect(one("magnet", { cover: "steel" })).toEqual([false, null, "which", 2]); expect(one("draught", { feet: true, air: "out" })).toEqual([false, null, "which", 2]); expect(one("magnet", { twin: true })).toEqual([true, false, "plain", 1]); expect(one("draught", { air: "out" })).toEqual([false, null, "named", 1]);
      expect(new Set(Array.from({ length: 40 }, (_, i) => V.ghostStart(i).cause)).size).toBe(4);
    });
  });

  it("9 energy: behind Jupiter 11.2 becomes 22.7 km/s, in front less, held still the same; the three bars add up; Jupiter pays", () => {
    const run = (aim: number, held = false) => { const s = V.flybyStart({ aim, held }), e = s.energy.sum, k = s.energy.motion, v = s.speedJup; while (s.state !== "burnt" && !(s.state === "out" && s.r >= 150)) { V.flybyStep(s, 2); expect(Math.abs(s.energy.sum - e) / k).toBeLessThan(1e-4); } return { s, v }; };
    const b = run(5).s; expect(b.before / 1000).toBeCloseTo(11.2, 1); expect(b.after / 1000).toBeCloseTo(22.7, 1); expect(b.turn).toBeCloseTo(102.5, 0); expect(b.near).toBeCloseTo(5, 2); expect(b.jupSlows).toBeGreaterThan(5e-21); expect(b.jupSlows).toBeLessThan(8e-21); expect(b.after).toBeGreaterThan(V.sunEscape()); expect(b.speedSun).toBeGreaterThan(b.after);
    for (const a of [-4, -5, -10, -30]) expect(run(a).s.after).toBeLessThan(b.before); expect(run(-2).s.after).toBeGreaterThan(b.before);                       // so close in front that it swings right round
    for (const a of [1.2, 5, 30, -5]) { const q = run(a, true); expect(q.s.after).toBeCloseTo(q.s.before, 6); expect(q.s.speedJup / q.v).toBeCloseTo(1, 1); expect(q.s.jupSlows).toBe(0); } expect(run(0.8).s.state).toBe("burnt"); expect(run(1.2).s.state).toBe("out");
  });

  it("10 unify: 2.27e39 to 1; one electron in a hundred is near half the weight of an Earth", () => {
    expect(V.FACTS.ratio / 1e39).toBeCloseTo(2.27, 2); expect(V.FACTS.onePercent.N / 1e25).toBeCloseTo(2.5, 1); expect(V.FACTS.onePercent.earths).toBeCloseTo(0.43, 1);
    expect(V.SCALES.map((q) => [q.id, q.holds])).toEqual([["atom", "electric"], ["you", "electric"], ["earth", "gravity"], ["sun", "gravity"]]); expect(V.SCALES[0].off.gravity).toBe("none");
  });
});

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

describe("8C-2 — as a student plays it", () => {
  it("8C-2: a test with the current held is called fair, and the old row with another current is the odd one", () => {
    const row = (turns: number, current: number, B: number) => ({ turns, current, core: "iron", cells: 1, B }), R = [row(50, 3.17, 0.0207), row(100, 1, 0.0131), row(150, 1, 0.0196), row(200, 1, 0.0261)];
    expect(W.fairness(R, "turns").map((q) => q.solid)).toEqual([false, true, true, true]); expect(W.fairness(R, "turns")[0].moved).toEqual(["current"]); expect(W.fairness(R.slice(0, 2), "turns").map((q) => q.solid)).toEqual([true, false]);
  });
  it("8C-2: the curve of the nail’s pull crosses its weight where the worked problem says", () => {
    const lab = labOf("g8c-magnets"), S = start(lab, { ...lab.params, setup: "materials", thing: "nail" }); run(lab, S, 14); const P = S.pullRec as number[][], w = 0.0079 * 9.81, i = P.findIndex((q) => q[1] > w);
    expect(i).toBeGreaterThan(3); const g = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * (w - P[i - 1][1]) / (P[i][1] - P[i - 1][1]); expect(Math.abs(g - 1.73)).toBeLessThan(0.05); expect((S.mt as { stuck: boolean }).stuck).toBe(true);
  });
  it("8C-2: a nail that has let go cools on the bench; a needle’s turn stays within half a turn; with no field it stays put", () => {
    const lab = labOf("g8c-magnets"), S = start(lab, { ...lab.params, setup: "materials", thing: "nail", heat: 820 }); let hot = 0; for (let i = 0; i < 1500; i++) { lab.step(S, 1 / 30); hot = Math.max(hot, (S.mt as { T: number }).T); } const o = S.mt as { T: number; fell: boolean }; expect(o.fell).toBe(true); expect(hot).toBeLessThan(780); expect(o.T).toBeLessThan(80);
    for (const thing of ["nail", "needle", "nickel"]) { const Z = start(lab, { ...lab.params, setup: "materials", thing, heat: 820 }), z = Z.mt as { fell: boolean; al: { m: number } }; let after = 0, most = 0; for (let i = 0; i < 1500; i++) { lab.step(Z, 1 / 30); if (z.fell) { after++; most = Math.max(most, z.al.m); } } expect(after, thing).toBeGreaterThan(200); expect(most, thing).toBeLessThan(0.10); }
    for (const amps of [4, -4]) { const Q = start(lab, { ...lab.params, setup: "current", shield: true, amps }); run(lab, Q, 12); expect(Math.abs(Q.cang as number)).toBeCloseTo(90, 0); Q.p.amps = 0; run(lab, Q, 5); expect(Math.abs(Q.cang as number)).toBeCloseTo(90, 0); }
  });
  it("8C-2: the boat sails to the bar magnet and stops clear of it", () => {
    const lab = labOf("g8c-magnets"), S = start(lab, { ...lab.params, setup: "earth", view5: "ground", town: 3, bar5: true }); let t = 0; while (t < 40 && (S.bt as { state: string }).state !== "edge") { run(lab, S, 0.5); t += 0.5; } const b = S.bt as { x: number; y: number }; expect(t).toBeLessThan(20); expect(Math.hypot(b.x, b.y) + 0.037).toBeLessThan((S.bar as number[])[0] - 0.04);
  });
  it("8C-2: a piece brought nearer by hand keeps to the line, pulls harder, and stops at its neighbour’s face", () => {
    type Pc = { x: number; y: number; l: number; ang: number }; const move = (engine.InsightLab.models["g8c-magnets"] as unknown as { movePiece: (q: Pc[], i: number, x: number, y: number) => V3 }).movePiece;
    const Q = W.cutBar([0.04]); Q[0].x = -0.03; Q[1].x = 0.03; const pull = () => Math.abs((W.blockForce(Q[0], Q[1])).fx), f0 = pull();
    const near = move(Q, 1, 0.022, 0.009); expect(near[1]).toBe(0); expect(near[0]).toBeCloseTo(0.022, 6); Q[1].x = near[0]; expect(pull()).toBeGreaterThan(f0 * 1.3); const hit = move(Q, 1, -0.02, 0); expect(hit[0] - Q[0].x).toBeGreaterThan(0.0399); const aside = move(Q, 1, 0.02, 0.05); expect(aside[1]).toBeCloseTo(0.05, 6);
  });
});

describe("8C-3 — as a student plays it", () => {
  /* a click on the deck, as the engine does it: a select starts the lab again unless it says it need not */
  const click = (lab: Lab, S: State, key: string, value: unknown) => { const it = (lab as unknown as { controls: { items: { key: string; type?: string; restructure?: boolean; display?: boolean }[] }[] }).controls.flatMap((g) => g.items).find((i) => i.key === key); if (!it) throw new Error("no control " + key); S.p[key] = value; if (it.restructure || (it.type === "select" && !(it.display || it.restructure === false))) lab.setup(S); };
  it("8C-3: the tower’s claim can be proved by clicking: the pins stay when the planet or the load is changed", () => {
    const lab = labOf("g8c-gravity-fields"), X = V as unknown as { judgePins: (q: unknown, c: string) => { ok: boolean } };
    for (const [claim, key, value] of [["planet", "planet", 2], ["load", "load", 5]] as const) { const S = start(lab, { ...lab.params, setup: "massdistance", h: 400 }); run(lab, S, 14); lab.onDrag(S, { id: "pin", phase: "start", x: 0, y: 0, dx: 0, dy: 0 }); lab.onDrag(S, { id: "pin", phase: "end", x: 0, y: 0, dx: 0, dy: 0 }); click(lab, S, "claim", claim); click(lab, S, key, value); run(lab, S, 1); lab.onDrag(S, { id: "pin", phase: "start", x: 0, y: 0, dx: 0, dy: 0 }); lab.onDrag(S, { id: "pin", phase: "end", x: 0, y: 0, dx: 0, dy: 0 }); expect(X.judgePins(S.pins2, claim).ok, claim).toBe(true); }
  });
  it("8C-3: the second star agrees, the museum’s nights add up, and the sea’s pins are read again by the other sensor", () => {
    const lab = labOf("g8c-gravity-fields"), X = V as unknown as { judgeCentre: (q: unknown, c: string) => { ok: boolean; also: string | null } };
    const A = start(lab, { ...lab.params, setup: "apply", where5: "galaxy", M5: 4.3 }); run(lab, A, 4); click(lab, A, "star", "S55"); run(lab, A, 4); click(lab, A, "claim5", "unseen"); const J = X.judgeCentre(A.ev5, "unseen"); expect(J.ok).toBe(true); expect(J.also).toBe(null);
    const B = start(lab, { ...lab.params, setup: "evidence" }); run(lab, B, 12); const nights = () => (B.gh as { nights: unknown[] }).nights.length, n0 = nights(); expect(n0).toBeGreaterThan(0); click(lab, B, "air8", "out"); run(lab, B, 12); expect(nights()).toBe(n0 + 1); click(lab, B, "cover", "mesh"); run(lab, B, 12); expect(nights()).toBeGreaterThanOrEqual(n0 + 1);
    const C = start(lab, { ...lab.params, setup: "map" }); run(lab, C, 16); const pins = (C.pins7 as unknown[]).length; expect(pins).toBeGreaterThan(8); click(lab, C, "sensor", "grav"); run(lab, C, 1); expect((C.pins7 as unknown[]).length).toBeGreaterThanOrEqual(pins);
  });
  it("8C-3: the night's question tells what differs from the night before, and the ball at the centre weighs nothing", () => {
    const lab = labOf("g8c-gravity-fields"), P = (lab.predict as unknown as Record<string, { ask: (s: State) => string; answer: (s: State) => string }>), S = start(lab, { ...lab.params, setup: "evidence" }); run(lab, S, 10);
    expect(P.evidence.ask(S)).toMatch(/Ghost Club/); S.n08 = 2; S.l08 = { feet: false, air: "in", cover: "mesh", twin: false }; Object.assign(S.p, { cover: "mesh", air8: "out" });
    expect(P.evidence.ask(S)).toBe("For night 3 you pump the air out of the case. The copper mesh stays in place. You now shut out two things at once. The needle will…");
    S.l08 = { feet: false, air: "out", cover: "mesh", twin: false }; S.p.twin = true; expect(P.evidence.ask(S)).toMatch(/^For night 3 you hang a brass twin beside the needle\. The air pump and the copper mesh stay in place\. The needle/);
    const B = start(lab, { ...lab.params, setup: "field", r6: 0, ball: 5 }); run(lab, B, 6); const R = (lab as unknown as { readouts: (s: State) => { label: string; value: string }[] }).readouts(B); expect(R.find((q) => q.label === "Pull on the ball")?.value).toMatch(/^0(\.0+)?$/);
  });
  it("8C-3: a mystery is judged by the sensor that feels it, whichever sensor is on", () => {
    const lab = labOf("g8c-gravity-fields"), P = (lab.predict as unknown as Record<string, { answer: (s: State) => string }>), seen: Record<string, string> = {};
    for (let n = 1; n <= 12; n++) for (const sensor of ["mag", "grav"]) { const S = start(lab, { ...lab.params, setup: "map", thing7: "mystery", plan7: "grid", sea7: n, sensor }), k = (S.sea as { thing: string }).thing; expect(P.map.answer(S), k + sensor + n).toBe({ ship: "two", ore: "one", cave: "dip" }[k]); seen[k] = k; }
    expect(Object.keys(seen).length).toBeGreaterThan(1);
  });
});

/* a release leaves this group out while any lab named in its title is still held */
describe("8C-1, 8C-2 and 8C-3 together — every experiment runs and can be predicted", () => {
  for (const id of ["g8c-electric-force", "g8c-magnets", "g8c-gravity-fields"]) it(id + ": every “Try this” runs with real numbers, and its prediction has an answer on offer", () => {
    const lab = labOf(id);
    for (const q of lab.presets) {
      const S = start(lab, q.params); run(lab, S, 12); const e0 = lab.predict[String(S.p.setup)] as unknown, E = (typeof e0 === "function" ? (e0 as (s: State) => Lab["predict"][string])(S) : e0) as Lab["predict"][string];
      const opts = (typeof E.options === "function" ? (E.options as (s: State) => { v: string }[])(S) : E.options) as { v: string }[];
      const of = (f: unknown) => (typeof f === "function" ? (f as (s: State) => string)(S) : String(f)); expect(opts.map((o) => o.v), q.name).toContain(of(E.answer)); expect(of(E.ask) + of(E.why), q.name).not.toMatch(/NaN|undefined/); expect(new Set(opts.map((o) => (o as unknown as { label: string }).label)).size, q.name).toBe(opts.length);
      for (const r of lab.readouts(S)) expect(String(r.value), q.name).not.toMatch(/NaN|undefined|Infinity/);
    }
  }, 60000);
});
