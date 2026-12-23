import { describe, expect, it } from "vitest";
import { engine } from "./engine";

type Drive = ((t: number) => number) | number;
type Line = { L: number; n: number; dx: number; c: number; t: number; out: number; y: Float64Array };
type Probe = { t1: number | null; T: number | null; n: number; max: number; min: number };
type Pt = { x: number; y: number };
type Wave = { k: number; lambda: number; c: number; cg: number };
type Flume = { t: number; in: number; duck: number; beach: number; E0: number; full: number; lampW: number };
type Bay = { bay: number; T: number; outer: Wave; hidden: Wave };
type Row = { dist: number; waves: number; n: number; one: boolean; skew: number; speed: number; depth: number | null; across: number | null };

describe("8D-1 Waves on a Rope, a Spring and a Tank — the models", () => {
  const M = engine.InsightLab.models["g8d-waves"] as unknown as {
    ropeNew: (o: object) => Line; ropeStep: (R: Line, dt: number, d: Drive) => void; ropeEnergy: (R: Line) => { E: number; in: number; lost: number; out: number };
    probe: (R: Line, x: number, o?: object) => Probe; clock: (a: Probe, b: Probe) => number | null; shaker: (o: object) => (t: number) => number;
    topTimes: (t: number[], y: number[], th: number) => number[];
    waveOn: (R: Line, a: number, b: number) => number | null;
    crests: (y: Float64Array, dx: number) => Pt[]; spacing: (c: Pt[]) => number | null; lineAt: (R: Line, x: number) => number; lineSlope: (R: Line, x: number) => number;
    cordSpeed: (T: number, mu: number) => number; cordPower: (mu: number, A: number, f: number, v: number) => number; steepness: (A: number, f: number, v: number) => { slope: number; over: number };
    springNew: (o?: object) => { along: Line; across: Line; t: number }; springStep: (S: object, dt: number, a?: Drive, b?: Drive) => void; springSpeeds: (o?: object) => { along: number; across: number }; springCoils: (S: object) => Float64Array; squeezes: (S: object) => { X: number }[];
    water: (T: number, h: number) => Wave; depthFrom: (c: number, T: number) => number | null; waterPower: (A: number, T: number, h: number, rho?: number) => number; orbit: (A: number, T: number, h: number, z: number, x: number, t: number) => number[];
    flumeNew: (o?: object) => Flume; flumeStep: (F: Flume, dt: number, A?: number, duck?: boolean) => void; flumeStored: (F: Flume) => number; flumeAmp: (F: Flume, x: number) => number; flumeRead: (F: Flume) => { arriving: number; electric: number; lamps: number; behind: number; past: number };
    bayNew: (o: object) => Bay; bayTau: (B: Bay, x: number, y: number) => number; bayEta: (B: Bay, x: number, y: number, t: number) => number; snapCrest: (B: Bay, x: number, y: number, t: number) => (Pt & { n: number }) | null; flagRow: (B: Bay, a: Pt, b: Pt) => Row;
    shipPath: (bay: number, xm: number) => Pt[]; shipRun: (bay: number, P: Pt[], d: number) => { ok: boolean; least: number; stop: Pt | null };
  };
  const FR = 1 / 60;
  const off = (v: number | null, want: number) => (v == null ? Infinity : Math.abs(v / want - 1));
  const race = (o: { T: number; mu: number; A: number; f: number; L?: number }, dt = FR / 30) => {
    const R = M.ropeNew({ T: o.T, mu: o.mu, L: o.L }), a = M.probe(R, 0, { A: o.A }), b = M.probe(R, R.L, { A: o.A }), s = M.shaker({ A: o.A, f: o.f });
    while (b.t1 == null && R.t < 60) M.ropeStep(R, dt, s);
    return M.clock(a, b);
  };
  const power = (o: { T: number; mu: number; A: number; f: number; L?: number }) => {
    const R = M.ropeNew({ T: o.T, mu: o.mu, L: o.L }), s = M.shaker({ A: o.A, f: o.f }), t0 = (1.5 * R.L) / R.c + 1 / o.f;
    const to = (t: number) => { while (R.t < t - 1e-9) M.ropeStep(R, Math.min(FR / 10, t - R.t), s); };
    to(t0); const a = R.out; to(t0 + 4 / o.f);
    return ((R.out - a) * o.f) / 4;
  };

  it("reads one steady wavelength off the cord and the spring, whatever the moment", () => {
    for (const [T, mu, f] of [[2, 0.02, 5], [2, 0.045, 5], [2, 0.02, 10]] as const) {
      const R = M.ropeNew({ T, mu }), s = M.shaker({ A: 0.05, f, n: 0 }); M.ropeStep(R, 2.5, s);
      for (let i = 0; i < 60; i++) { M.ropeStep(R, 0.005, s); expect(M.waveOn(R, 0.05, 3.95)! / (R.c / f)).toBeCloseTo(1, 2); }
    }
  });
  it("times the period of the ribbon to 1 % at every frequency, and counts a flat-topped shake once", () => {
    for (const f of [3, 5, 8, 10]) {
      const R = M.ropeNew({ T: 2, mu: 0.02 }), s = M.shaker({ A: 0.05, f }), p = M.probe(R, 2, { A: 0.05, every: 0.002, keep: 1200 }) as Probe & { t: number[]; y: number[] };
      for (let i = 0; i < 300; i++) M.ropeStep(R, 1 / 300, s);
      const u = M.topTimes(p.t, p.y, 0.015); expect(u.length).toBeGreaterThan(1); expect((u[u.length - 1] - u[u.length - 2]) * f).toBeCloseTo(1, 2);
    }
    const t = Array.from({ length: 400 }, (_, i) => i / 200), y = t.map((v) => Math.max(-0.05, Math.min(0.05, 0.09 * Math.sin(2 * Math.PI * 2 * v)))), u = M.topTimes(t, y, 0.015);
    expect(u.length).toBe(4); expect(u[1] - u[0]).toBeCloseTo(0.5, 2);
  });
  it("runs a front along the cord at √(T/μ), within 1 %, for every weight, cord, height and shake rate", () => {
    for (const mu of [0.02, 0.005]) for (const T of [2, 8]) for (const A of [0.02, 0.1]) for (const f of [3, 10]) expect(off(race({ T, mu, A, f }), 4 / Math.sqrt(T / mu))).toBeLessThan(0.01);
  });

  it("calls a tie a tie: neither a higher nor a quicker shake arrives sooner", () => {
    const white = race({ T: 2, mu: 0.02, A: 0.04, f: 5 }) as number;
    expect(off(white, 0.4)).toBeLessThan(0.01);
    for (const A of [0.02, 0.1]) for (const f of [3, 10]) expect(off(race({ T: 2, mu: 0.02, A, f }), white)).toBeLessThan(0.02);
    expect(off(race({ T: 2, mu: 0.02, A: 0.04, f: 5 }, FR), white)).toBeLessThan(1e-6);
  });

  it("measures crest spacing × frequency = wave speed: 2.0 m at 5 Hz, 1.0 m at 10 Hz", () => {
    for (const f of [5, 10]) {
      const R = M.ropeNew({ T: 2, mu: 0.02 }), s = M.shaker({ A: 0.04, f });
      while (R.t < 0.75) M.ropeStep(R, FR / 10, s);
      expect(off(M.spacing(M.crests(R.y, R.dx)), 10 / f)).toBeLessThan(0.015);
    }
  });

  it("bobs the ribbon once per shake and leaves it where it began", () => {
    for (const n of [1, 3, 6]) {
      const R = M.ropeNew({ T: 2, mu: 0.02 }), s = M.shaker({ A: 0.06, f: 5, n }), p = M.probe(R, 2, { A: 0.06 });
      while (R.t < 2.2) M.ropeStep(R, FR / 10, s);
      expect(p.n).toBe(n);
      expect(p.max).toBeCloseTo(0.06, 3);
      expect(Math.abs(M.lineAt(R, 2))).toBeLessThan(2e-4);
    }
  });

  it("keeps the cord's energy account over a minute: in = stored + lost + delivered", () => {
    for (const o of [{}, { gamma: 0.5 }, { end: "fixed", gamma: 0.5 }, { end: "free", gamma: 1 }]) {
      const R = M.ropeNew({ T: 2, mu: 0.02, ...o }), s = M.shaker({ A: 0.06, f: 5 });
      while (R.t < 60) M.ropeStep(R, FR, s);
      const e = M.ropeEnergy(R);
      expect(e.in).toBeGreaterThan(0);
      expect(off(e.E + e.lost + e.out, e.in)).toBeLessThan(1e-6);
    }
  });

  it("delivers energy as amplitude squared: 1 : 4 : 9, measured at the far end", () => {
    const P = [0.01, 0.02, 0.03].map((A) => power({ T: 2, mu: 0.02, A, f: 5 }));
    expect(off(P[1] / P[0], 4)).toBeLessThan(0.01);
    expect(off(P[2] / P[0], 9)).toBeLessThan(0.01);
    expect(off(P[1], M.cordPower(0.02, 0.02, 5, 10))).toBeLessThan(0.01);
  });

  it("is not broken by a hand that jumps about", () => {
    const R = M.ropeNew({ T: 2, mu: 0.02 }); let u = 12345, top = 0;
    for (let i = 0; i < 6000; i++) { if (i % 7 === 0) u = (u * 1103515245 + 12345) % 2147483648; M.ropeStep(R, FR / 10, (u / 2147483648 - 0.5) * 3); top = Math.max(top, Math.abs(M.lineAt(R, 1))); }
    expect(top).toBeLessThan(0.16);
    const e = M.ropeEnergy(R); expect(off(e.E + e.out, e.in)).toBeLessThan(1e-6);
  });

  it("OpenStax University Physics 1, Example 16.5: a 3.09e-4 kg/m string at 56.40 N carries waves at 427.23 m/s", () => {
    expect(M.cordSpeed(56.4, 3.09e-4)).toBeCloseTo(427.23, 1);
    expect(off(race({ T: 56.4, mu: 3.09e-4, A: 0.001, f: 330, L: 0.65 }, 1e-5), 0.65 / 427.23)).toBeLessThan(0.01);
  });

  it("OpenStax University Physics 1, Example 16.6: 35 g/m, 90 N, 60 Hz, 4 cm carries 201.59 W", () => {
    expect(off(power({ T: 90, mu: 0.035, A: 0.04, f: 60, L: 2 }), 201.59)).toBeLessThan(0.005);
  });

  it("sends the same speed, 6 m/s, along and across the long spring, and no two coils touch at 12 cm", () => {
    const v = M.springSpeeds();
    expect(v.along).toBeCloseTo(6, 6);
    expect(off(v.across, 6)).toBeLessThan(0.02);
    for (const dir of ["along", "across"] as const) {
      const S = M.springNew(), a = M.probe(S[dir], 0, { A: 0.12 }), b = M.probe(S[dir], 3, { A: 0.12 }), s = M.shaker({ A: 0.12, f: 4 }); let gap = 1;
      while (S.t < 1.56) { if (dir === "along") M.springStep(S, FR / 10, s); else M.springStep(S, FR / 10, 0, s); const c = M.springCoils(S); for (let i = 1; i < 90; i++) gap = Math.min(gap, c[2 * i] - c[2 * i - 2]); }
      expect(off(M.clock(a, b), 3 / v[dir])).toBeLessThan(0.01);
      expect(gap).toBeGreaterThan(0.002);
      if (dir === "along") { const q = M.squeezes(S); expect(q.length).toBeGreaterThan(1); expect(off(q[1].X - q[0].X, 1.5)).toBeLessThan(0.015); }
    }
  });

  it("Cross & Wheatland (Am. J. Phys. 80, 1051, 2012): a 215.5 g, 0.69 N/m slinky swings with a period near the observed 2.18 s", () => {
    const S = M.springNew({ end: "free", L: 1.26, m: 0.2155, k: 0.69, coils: 86, L0: 0.058 }), up: number[] = []; let was = 0;
    const push = (t: number) => (t < 0.3 ? 0.0025 * (1 - Math.cos((2 * Math.PI * t) / 0.6)) : 0.005);
    while (S.t < 24) { M.springStep(S, FR, push); const y = M.lineAt(S.along, 1.26) - 0.005; if (was < 0 && y >= 0) up.push(S.t - (FR * y) / (y - was)); was = y; }
    expect(off((up[up.length - 1] - up[0]) / (up.length - 1), 2.18)).toBeLessThan(0.05);
  });

  it("USACE Coastal Engineering Manual, Example II-1-1: 10 s waves are 156 m long over 200 m and 53.2 m long over 3 m of water", () => {
    expect(off(M.water(10, 200).lambda, 156)).toBeLessThan(0.005);
    expect(off(M.water(10, 3).lambda, 53.2)).toBeLessThan(0.005);
    expect(off(M.water(10, 3).c, 5.32)).toBeLessThan(0.005);
  });

  it("gives about 36 kW per metre of crest for a 3 m, 8 s deep-water swell (ρg²H²T/64π)", () => {
    expect(off(M.waterPower(3 / Math.sqrt(8), 8, 4000, 1025), 36000)).toBeLessThan(0.03);
  });

  it("lights n² lamps for waves n times as high, and lets a tenth of the energy past the duck", () => {
    expect(M.water(2, 2).lambda).toBeCloseTo(6.05, 2);
    expect(M.water(2, 2).cg).toBeCloseTo(1.71, 2);
    for (let n = 0; n <= 5; n++) {
      const F = M.flumeNew({ A: 0.05 }); while (F.t < 20) M.flumeStep(F, FR, n * 0.05);
      const r = M.flumeRead(F);
      expect(r.lamps).toBe(n * n);
      expect(off(r.arriving + 1, 20.98 * n * n + 1)).toBeLessThan(0.002);
      if (n) expect(r.past).toBeCloseTo(0.1, 6);
    }
  });

  it("carries the flume's energy at the group speed and accounts for all of it", () => {
    const F = M.flumeNew({ duck: false }); let hit = 0;
    while (F.t < 12) { M.flumeStep(F, FR, 0.15); if (!hit && M.flumeAmp(F, 7.3) > 0.0015) hit = F.t; }
    expect(off(hit, 7.3 / 1.711)).toBeLessThan(0.02);
    const G = M.flumeNew({ A: 0.05 });
    while (G.t < 60) M.flumeStep(G, FR, [0.25, 0.05, 0.15, 0][Math.floor(G.t / 15) % 4], G.t < 30);
    expect(off(M.flumeStored(G) + G.duck + G.beach, G.E0 + G.in)).toBeLessThan(0.02);
  });

  it("moves surface water round a loop: forward at a crest, 1.03 times as wide as high in the flume", () => {
    expect(M.orbit(0.1, 2, 2, 0, 0, 0.01)[0]).toBeGreaterThan(M.orbit(0.1, 2, 2, 0, 0, 0)[0]);
    expect(M.orbit(0.1, 2, 2, 0, -6.052 / 4, 0)[0] / 0.1).toBeCloseTo(1.03, 2);
  });

  it("reproduces the bay's chart: spacing and speed for 8 s waves, and depth back from speed", () => {
    ([[8, 64.9], [4, 48.0], [2.5, 38.6], [20, 88.8]] as const).forEach(([h, L]) => expect(off(M.water(8, h).lambda, L)).toBeLessThan(0.002));
    ([[5, 2.7], [6, 4], [7, 5.6], [8, 7.7]] as const).forEach(([c, h]) => expect(off(M.depthFrom(c, 8), h)).toBeLessThan(0.02));
    expect(M.depthFrom(13, 8)).toBeNull();
  });

  it("crowds the crests over a bar, spreads them over a trench, and keeps one every T seconds everywhere", () => {
    ([[1, 150], [2, 450], [3, 300]] as const).forEach(([bay, x]) => {
      const B = M.bayNew({ bay, T: 8 }), half = B.hidden.lambda / 2, t = M.bayTau(B, x, 190 - half) + 24;
      const a = M.snapCrest(B, x, 190 - half, t), b = M.snapCrest(B, x, 190 + half, t);
      expect(a && b).toBeTruthy();
      const r = M.flagRow(B, a as Pt, b as Pt);
      expect(r.one).toBe(true);
      expect(off(r.dist, B.hidden.lambda)).toBeLessThan(0.025);
      expect(off(r.depth, [2.5, 4, 20][bay - 1])).toBeLessThan(0.05);
      expect(M.bayEta(B, x, 190, 60)).toBeCloseTo(M.bayEta(B, x, 190, 68), 6);
      expect(M.bayEta(B, x, 300, 1)).toBe(0);
    });
  });

  it("stops the ship on the bar and lets it through the gap", () => {
    const go = (bay: number, x: number, d: number) => M.shipRun(bay, M.shipPath(bay, x), d);
    expect(go(1, 300, 3).ok).toBe(false);
    expect(go(1, 400, 3).ok).toBe(true);
    expect(go(2, 300, 3).ok).toBe(true);
    expect(go(2, 300, 5).ok).toBe(false);
    expect(go(2, 190, 5).ok).toBe(true);
    expect(go(3, 300, 6).ok).toBe(true);
    expect(go(1, 300, 3).least).toBeCloseTo(2.5, 6);
  });

  it("knows where its gentle-slope equation stops being true: 1 % at a slope of 0.2, over 9 % at 10 cm and 10 Hz", () => {
    expect(M.steepness(0.2 / (2 * Math.PI), 1, 1).over).toBeCloseTo(0.01, 3);
    expect(M.steepness(0.1, 10, 10).over).toBeGreaterThan(0.09);
  });
});

