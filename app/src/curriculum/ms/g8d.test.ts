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

type RGB = number[];
type Share = { back: number; thru: number; kept: number };
type Sea = { depth: number; lamp?: boolean; near?: number; dist?: number };
type Shot = { result: string; end: number[]; hit: boolean; miss: number; above: number; beyond: number };
type Scan = { reach: number; ground: number; diff: number; shows: boolean; onGround: Record<string, number>; onCharcoal: Record<string, number> };

describe("8D-2 Light Meets Matter — the models", () => {
  const M = engine.InsightLab.models["g8d-light-matter"] as unknown as {
    tally: (p: number[], q?: number) => number[]; shares: (s: string, tilt: number) => Share; meter: (phi: number, s: string, tilt: number) => { units: number; part: string; blocked: number };
    roomLight: (s: string, tilt: number) => { front: number; behind: number }; warm: (s: string, tilt: number, t: number) => { W: number; rise: number }; spill: (tilt: number, beam?: number) => number;
    skinRays: (s: string, tilt: number, n?: number) => { pts: number[][]; end: string }[];
    waterLeft: (d: number) => RGB; halfDistance: RGB; sponge: (o: Sea) => { look: string; byShare: string; q: number }; OBJ: Record<string, RGB>; seaLook: (c: RGB, o: Sea) => RGB; seaParts: (c: RGB, o: Sea) => { sky: number; lamp: number; all: number }[]; seaGain: (o: Sea) => number; veil: (depth: number, d: number) => RGB; seaChain: (c: RGB, o: Sea) => Record<string, number>[];
    THINGS: Record<string, RGB>; patch: (c: RGB, l: RGB) => { total: number; name: string }; colourAnswer: (t: string, l: RGB) => string; secretCard: (l: RGB) => { reads: string; left: number; right: number }; lookGap: (a: RGB, b: RGB, l: RGB) => number;
    snell: (deg: number, n1: number, n2: number) => number | null; criticalAngle: (n1: number, n2: number) => number | null; shoot: (o: object) => Shot; aimLower: (l: string, a: number) => number;
    scan: (s: string, coats: number, l: string) => Scan; bestLight: (s: string, coats: number) => string;
  };
  const SHEETS = ["mirror", "card", "velvet", "glass", "tracing"];
  const add = (a: number[]) => a.reduce((x, y) => x + y, 0);

  it("accounts for every one of the 100 units, on every sheet at every tilt", () => {
    for (const s of SHEETS) for (let t = 0; t <= 60; t += 5) {
      const q = M.shares(s, t);
      expect(q.back + q.thru + q.kept).toBeCloseTo(1, 12);
      expect(Math.min(q.back, q.thru, q.kept)).toBeGreaterThanOrEqual(0);
      expect(add(M.tally([q.back, q.thru, q.kept]))).toBe(100);
    }
    expect(M.spill(60)).toBeLessThan(1e-9);
  });

  it("Scheuten Float 4 mm data sheet (EN 410): 91 of 100 through, 8 sent back; more is sent back at a slant", () => {
    const g = M.shares("glass", 0);
    expect(Math.abs(100 * g.thru - 91)).toBeLessThan(0.6);
    expect(Math.abs(100 * g.back - 8)).toBeLessThan(0.5);
    expect(M.shares("glass", 60).back).toBeGreaterThan(1.8 * g.back);
  });

  it("sends a mirror's light one way, at twice the tilt, and a card's light every way", () => {
    expect(M.meter(60, "mirror", 30).units).toBeCloseTo(90, 6); // the window is as wide as the beam: the meter in the beam reads what the mirror sends
    expect(M.meter(90, "mirror", 30).units).toBe(0);
    for (const a of [-50, 0, 60, 100].map((x) => x + 15)) expect(M.meter(a, "card", 30).units).toBeGreaterThan(0.01);
    let u = 0; const n = 500;
    for (let i = 0; i < n; i++) { const th = ((i + 0.5) / n) * (Math.PI / 2), m = M.meter(150 + (th * 180) / Math.PI, "card", 150); u += ((m.units / (Math.PI * (0.03 / 0.4) ** 2)) * 2 * Math.PI * Math.sin(th) * Math.PI) / 2 / n; }
    expect(u).toBeCloseTo(85, 1);
    expect(M.roomLight("card", 30).front).toBeGreaterThan(10 * M.roomLight("mirror", 30).front);
  });

  it("warms the velvet by 35 °C and the mirror and the card by about 4 °C", () => {
    expect(M.warm("velvet", 30, 1e6).rise).toBeCloseTo(35, 0);
    for (const s of ["mirror", "card"]) expect(Math.abs(M.warm(s, 30, 1e6).rise - 4)).toBeLessThan(0.6);
  });

  it("draws 60 light paths that end in the same shares as the tally, the same every time", () => {
    for (const s of SHEETS) {
      const R = M.skinRays(s, 30), q = M.shares(s, 30), n = (e: string) => R.filter((r) => r.end === e).length;
      expect(R.length).toBe(60);
      expect(Math.abs(n("back") - 60 * q.back)).toBeLessThanOrEqual(1);
      expect(Math.abs(n("thru") - 60 * q.thru)).toBeLessThanOrEqual(1);
      expect(R.every((r) => r.pts.every((p) => p.every(Number.isFinite)))).toBe(true);
      expect(JSON.stringify(M.skinRays(s, 30))).toBe(JSON.stringify(R));
    }
  });

  it("Pope & Fry (Appl. Opt. 36, 8710, 1997): pure water halves red every 2.0 m, green every 12 m, blue every 75 m", () => {
    [2.0, 12, 75].forEach((h, i) => expect(Math.abs(M.halfDistance[i] / h - 1)).toBeLessThan(0.03));
    expect(100 * M.waterLeft(8)[0]).toBeCloseTo(6.6, 1);
  });

  it("dulls the sponge below 2.7 m and turns it dark below 7.2 m, where red is no longer the strongest, just as the share of red says", () => {
    for (let d = 0; d <= 40; d += 0.25) { const s = M.sponge({ depth: d }); expect(s.look).toBe(s.byShare); }
    expect(M.sponge({ depth: 2 }).look).toBe("red");
    expect(M.sponge({ depth: 5 }).look).toBe("dull");
    expect(M.sponge({ depth: 25 }).look).toBe("grey");
    const c7 = M.seaChain(M.OBJ.sponge, { depth: 7 }), c8 = M.seaChain(M.OBJ.sponge, { depth: 8 }); // the words and the bars must agree
    expect(c7[0].camera).toBeGreaterThan(Math.max(c7[1].camera, c7[2].camera));
    expect(c8[0].camera).toBeLessThan(Math.max(c8[1].camera, c8[2].camera));
  });

  it("splits the light at the camera into the lamp's share and the sky's", () => {
    for (const near of [1, 3, 5]) M.seaParts(M.OBJ.sponge, { depth: 25, lamp: true, near }).forEach((q) => expect(q.lamp + q.sky).toBeCloseTo(q.all, 9));
    const far = M.seaParts(M.OBJ.sponge, { depth: 25, lamp: true, near: 3 }), by = M.seaParts(M.OBJ.sponge, { depth: 25, lamp: true, near: 1 });
    expect(far[2].all).toBeGreaterThan(far[0].all); // 3 m away blue still wins, so the sponge looks blue-black
    expect(by[0].all).toBeGreaterThan(4 * by[2].all); // 1 m away red wins
  });

  it("brings the red back with a lamp 1 m away at any depth, and not with one 5 m away", () => {
    for (let d = 0; d <= 40; d += 5) expect(M.sponge({ depth: d, lamp: true, near: 1 }).look).toBe("red");
    expect(M.sponge({ depth: 25, lamp: true, near: 5 }).look).toBe("grey");
    for (let y = 0.5; y < 5.9; y += 0.25) expect(M.sponge({ depth: 25, lamp: true, near: y + 0.25 }).q).toBeLessThan(M.sponge({ depth: 25, lamp: true, near: y }).q);
  });

  it("fades far things to the blue of the water and never tints the white card's brightness", () => {
    const far = M.veil(10, 1e4), s = M.seaLook(M.OBJ.sponge, { depth: 10, dist: 200 });
    expect(far[2]).toBeGreaterThan(far[1]); expect(far[1]).toBeGreaterThan(far[0]);
    expect(Math.abs(s[2] / far[2] - 1)).toBeLessThan(0.1);
    for (const depth of [0, 10, 40]) expect(Math.max(...M.seaLook(M.OBJ.cardWhite, { depth })) * M.seaGain({ depth })).toBeCloseTo(0.9, 9);
  });

  it("follows red, green and blue down a chain that always adds to 100", () => {
    for (const o of [{ depth: 0 }, { depth: 8 }, { depth: 40 }, { depth: 25, lamp: true, near: 1 }]) M.seaChain(M.OBJ.sponge, o).forEach((c) => expect(c.surface + c.water + c.thing + c.waterBack + c.camera).toBeCloseTo(100, 9));
  });

  it("shows a tomato red whenever the lamps hold 25 % red or more, and almost black with none", () => {
    for (let r = 0; r <= 100; r += 25) for (let g = 0; g <= 100; g += 20) for (let b = 0; b <= 100; b += 20) expect(M.colourAnswer("tomato", [r / 100, g / 100, b / 100])).toBe(r ? "red" : "black");
    expect(M.patch(M.THINGS.tomato, [0.5, 0.5, 0]).total).toBeCloseTo(33, 9);
  });

  it("gives one secret card two opposite orders", () => {
    expect(M.secretCard([1, 0, 0]).reads).toBe("right");
    expect(M.secretCard([0, 1, 0]).reads).toBe("left");
    expect(M.secretCard([1, 1, 1]).reads).toBe("both");
    expect(M.secretCard([0, 0, 0]).reads).toBe("none");
    expect(M.lookGap(M.THINGS.tomato, M.THINGS.cloth, [0, 1, 0])).toBeLessThan(0.05);
  });

  it("OpenStax College Physics 2e, ch. 25: 30.0° bends to 22.0° in water and 11.9° in diamond; critical angle 48.6°", () => {
    expect(Math.abs((M.snell(30, 1, 1.333) as number) - 22.0)).toBeLessThan(0.1);
    expect(Math.abs((M.snell(30, 1, 2.419) as number) - 11.9)).toBeLessThan(0.05);
    expect(Math.abs((M.criticalAngle(1.333, 1) as number) - 48.6)).toBeLessThan(0.05);
    expect(M.snell(49, 1.333, 1)).toBeNull();
  });

  it("sends the spear over the fish by more the lower you look, and the laser always into it", () => {
    const at = (tool: string, liquid: string, angle: number, lower = 0) => M.shoot({ tool, liquid, angle, lower });
    expect(at("spear", "water", 30).beyond).toBeCloseTo(0.10, 2);
    expect(at("spear", "water", 50).beyond).toBeCloseTo(0.29, 2);
    expect(at("spear", "water", 50).above).toBeCloseTo(0.25, 2);
    for (let a = 0; a <= 65; a += 5) {
      expect(at("laser", "water", a).hit).toBe(true);
      expect(at("spear", "empty", a).hit).toBe(true);
      expect(at("spear", "water", a).result).toBe(a < 38 ? "hit" : "over"); // the drawn fish is 30 cm long: a spear that touches it is a hit
      expect(at("spear", "syrup", a).miss).toBeGreaterThanOrEqual(at("spear", "water", a).miss);
      if (a) expect(at("spear", "water", a, M.aimLower("water", a)).miss).toBeLessThan(1e-9);
    }
    for (const [a, l] of [[36, 0], [50, 0.14], [20, 0], [0, 0]]) { const s = at("spear", "water", a, l); expect(s.hit).toBe(true); expect((s.end[0] / 0.15) ** 2 + ((s.end[1] + 0.6) / 0.04) ** 2).toBeLessThan(1); } // a hit ends inside the fish
    expect(at("spear", "water", 50, 0.6).result).toBe("under");
    expect(at("laser", "water", 50, 0.25).result).toBe("under");
  });

  it("shows the drawing in infrared through up to 4 coats of sky, never through 5, and never under the black quay", () => {
    ([[1, 39], [2, 19], [3, 9], [5, 2]] as const).forEach(([c, d]) => expect(Math.abs(M.scan("sky", c, "infrared").diff - d)).toBeLessThan(0.5));
    expect(M.scan("sky", 2, "infrared").reach).toBeCloseTo(49, 9);
    for (let c = 1; c <= 5; c++) {
      expect(M.bestLight("sky", c)).toBe(c < 5 ? "infrared" : "none");
      expect(M.bestLight("roof", c)).toBe("infrared");
      expect(M.bestLight("quay", c)).toBe("none");
      for (const s of ["sky", "roof", "quay"]) for (const l of ["blue", "red", "infrared"]) { const q = M.scan(s, c, l); for (const h of [q.onGround, q.onCharcoal]) expect(add(Object.values(h))).toBeCloseTo(100, 9); expect(q.ground).toBeLessThan(100); }
    }
  });
});

type Look = { b: Record<string, number>; wall: number; grey: boolean; band: string };
type Lane = { x: number; arrive: number | null; done: boolean; stopped: boolean };
type Wall = { t: number };

describe("8D-3 The Electromagnetic Spectrum — the models", () => {
  const M = engine.InsightLab.models["g8d-em-spectrum"] as unknown as {
    WHO: Record<string, unknown>; octaves: (w: string) => number; opened: (w: string) => { cm: number; keys: number; percent: number }; doors: (w: string) => number[]; keyLambda: (k: number) => number; townLook: (l: number) => Look; wienPeak: (T: number) => number; answerVisible: (w: string) => string;
    SENDERS: Record<string, { lambda: number; f: number; band: string }>; inWords: (n: number) => string; liftGate: (d: number) => number; gateLook: (id: string, g: number) => { waves: number; state: string; go: string }; orderRun: (a: string, b: string, t: number) => { a: number; b: number; rateA: number; rateB: number; done: boolean }; answerOrder: (a: string, b: string) => string;
    WAVES: Record<string, [string, number]>; JOBS: Record<string, string>; fresnelCS: (v: number) => number[]; bendOver: (v: number) => number; overRidge: (l: number) => { share: number; heard: boolean }; soupPools: (t: number) => { r: number; apart: number }; tryWave: (j: string, w: string, t?: number) => { works: boolean; effect: number }; film: (w: string) => { flesh: number; bone: number; contrast: number }; answerUses: (j: string) => string; optionsUses: (j: string) => string[];
    RACERS: Record<string, unknown>; ROAD: { moon: number; earth: number }; glassIndex: (l: number) => { n: number; group: number }; race: (a: string, b: string, road: string, far: number | null, t: number) => { a: Lane; b: Lane; gap: number; done: boolean }; mirrorRun: (t: number) => { T: number }; noteRow: (far: number) => { speed: number }; answerSpeed: (a: string, b: string, road: string) => string; optionsSpeed: (a: string, b: string, road: string) => string[];
    PENS: Record<string, unknown>; packet: (l: number) => number; weigh: (id: string) => { left: number; right: number; harms: boolean }; answerEnergy: (p: string, power: number) => string; glowNew: () => Wall; glowStep: (G: Wall, dt: number) => void; glowPen: (G: Wall, x0: number, y0: number, x1: number, y1: number, pen: string, power: number, dt: number) => void; glowField: (G: Wall) => Float64Array; glowRead: (G: Wall) => { stored: number; look: string }; starAt: (u: number) => number[];
  };
  const off = (v: number | null, want: number) => (v == null ? Infinity : Math.abs(v / want - 1));

  it("gives your eyes 10 keys of 600, one door of fifty, 13 cm and 1.6 % of the keyboard", () => {
    const e = M.opened("eyes");
    expect(e.keys).toBe(10);
    expect(M.doors("eyes").filter((d) => d > 0).length).toBe(1);
    expect(Math.round(e.cm)).toBe(13);
    expect(e.percent).toBeCloseTo(1.6, 1);
    expect(M.octaves("dish")).toBeCloseTo(5.06, 2);
    expect(M.octaves("all")).toBeCloseTo(43.2, 1);
    expect(Object.keys(M.WHO).map(M.answerVisible)).toEqual(["one", "five", "most"]);
  });

  it("shows the town in every band: the mast by radio, warm cows by infrared, nothing by X-rays, a faint kerb by gamma rays", () => {
    const top = (l: number) => Object.entries(M.townLook(l).b).sort((a, b) => b[1] - a[1])[0][0];
    expect(top(3)).toBe("mast"); expect(M.townLook(3).wall).toBeGreaterThan(0.8);
    expect(M.townLook(0.122).b.router).toBeGreaterThan(0.8);
    const I = M.townLook(1e-5).b;
    expect(I.cows).toBeGreaterThan(I.window); expect(I.window).toBeGreaterThan(I.wall); expect(I.engine).toBeGreaterThan(I.cows);
    expect(top(5.5e-7)).toBe("lamp"); expect(M.townLook(5.5e-7).grey).toBe(false);
    expect(Math.max(...Object.values(M.townLook(1e-9).b))).toBeLessThan(0.03);
    expect(top(1e-12)).toBe("kerb");
    for (let k = 0; k < 600; k++) { const T = M.townLook(M.keyLambda(k)); for (const v of [...Object.values(T.b), T.wall]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } }
  });

  it("counts crests: Wi-Fi 2.5 thousand million a second, a warm mug 30 million million; the shorter wave always more", () => {
    expect(M.inWords(M.SENDERS.A.f)).toBe("100 million");
    expect(M.inWords(M.SENDERS.B.f)).toBe("2.5 thousand million");
    expect(M.inWords(M.SENDERS.C.f)).toBe("30 million million");
    expect(Object.values(M.SENDERS).map((s) => s.band)).toEqual(["radio", "micro", "ir", "vis", "vis", "x", "gamma"]);
    for (const a in M.SENDERS) for (const b in M.SENDERS) { const q = M.orderRun(a, b, 10); expect(M.answerOrder(a, b)).toBe(q.a > q.b ? "a" : q.a < q.b ? "b" : "same"); expect(Math.max(q.rateA, q.rateB)).toBe(1); }
  });

  it("tells the lift which way to go, and fits one wave at the wave's own size", () => {
    for (const id in M.SENDERS) {
      const l = M.SENDERS[id].lambda;
      expect(M.gateLook(id, l).state).toBe("fit");
      expect(M.gateLook(id, 3 * l).go).toBe("down");
      expect(M.gateLook(id, l / 3).go).toBe("up");
    }
    expect(M.gateLook("E", 1e-6).waves).toBeCloseTo(2.5, 9);
  });

  it("lets exactly one wave do each of the seven jobs, and offers only waves that are right somewhere", () => {
    for (const j in M.JOBS) {
      expect(Object.keys(M.WAVES).filter((w) => M.tryWave(j, w, 60).works)).toEqual([M.answerUses(j)]);
      const o = M.optionsUses(j); expect(o.length).toBe(4); expect(o).toContain(M.answerUses(j));
      for (const w of o) expect(Object.values(M.JOBS)).toContain(w);
    }
  });

  it("bends 80 m waves over the ridge and not 12 cm waves (Fresnel's knife edge: a quarter gets by at the edge itself)", () => {
    expect(M.fresnelCS(1)[0]).toBeCloseTo(0.7799, 4); expect(M.fresnelCS(1)[1]).toBeCloseTo(0.4383, 4);
    expect(M.bendOver(0)).toBeCloseTo(0.25, 9);
    expect(M.overRidge(80).heard).toBe(true); expect(M.overRidge(0.1224).heard).toBe(false);
    expect(M.overRidge(80).share / M.overRidge(0.1224).share).toBeGreaterThan(300);
  });

  it("melts pools 6.1 cm apart after half a minute, and nothing in ten seconds", () => {
    expect(M.soupPools(10).r).toBe(0); expect(M.soupPools(30).r).toBeGreaterThan(0.005);
    expect(100 * M.soupPools(30).apart).toBeCloseTo(6.1, 1);
  });

  it("NIST attenuation tables: 60 keV X-rays make bone stand out from flesh; cobalt-like gamma rays hardly do", () => {
    expect(M.film("x").contrast).toBeGreaterThan(0.5); expect(M.film("gamma").contrast).toBeLessThan(0.1);
    expect(off(M.packet(M.WAVES.x[1]) / 1.602176634e-19, 60000)).toBeLessThan(0.005);
  });

  it("Schott N-BK7: index 1.5168 at 587.6 nm; red reaches Earth after 1.97 s and violet after 2.03 s, 11,000 km apart", () => {
    expect(M.glassIndex(587.6e-9).n).toBeCloseTo(1.5168, 4);
    const q = M.race("red", "violet", "glass", null, 1.9686);
    expect(q.a.arrive).toBeCloseTo(1.97, 2); expect(q.b.arrive).toBeCloseTo(2.03, 2);
    expect(q.gap / 1000).toBeGreaterThan(10900); expect(q.gap / 1000).toBeLessThan(11700);
  });

  it("runs every racer at one speed in empty space: 1.28 s from the Moon, 2.56 s there and back", () => {
    for (const a in M.RACERS) expect(M.race(a, "radio", "empty", null, 5).a.arrive).toBeCloseTo(1.28, 2);
    expect(M.mirrorRun(9).T).toBeCloseTo(2.56, 2);
    for (let d = 5e7; d < 3.85e8; d += 1e7) expect(M.noteRow(d).speed).toBe(300000);
  });

  it("answers the race as the clocks do, on both roads, with the right answer always among the options", () => {
    const seen = new Set<string>();
    for (const road of ["empty", "glass"]) for (const a in M.RACERS) for (const b in M.RACERS) {
      const q = M.race(a, b, road, null, 5), A = q.a.arrive, B = q.b.arrive, r = M.answerSpeed(a, b, road);
      expect(q.done).toBe(true);
      expect(r).toBe(A == null && B == null ? "none" : A == null ? "b" : B == null ? "a" : Math.abs(A - B) < 1e-9 ? "tie" : A < B ? "a" : "b");
      expect(M.optionsSpeed(a, b, road)).toContain(r); seen.add(r);
    }
    expect(seen.size).toBe(4);
  });

  it("balances packets: 1.6 reds to a violet, 2.5 to germ-killing ultraviolet, 6,500 to an X-ray, 650,000 to a gamma ray", () => {
    ([["violet", 1.6], ["uv", 2.5], ["x", 6500], ["gamma", 650000]] as const).forEach(([k, n]) => expect(M.weigh(k).right).toBe(n));
    expect(M.weigh("mug").left).toBe(15); expect(M.weigh("micro").left).toBe(185000);
    expect(M.weigh("violet").harms).toBe(false); expect(M.weigh("uv").harms).toBe(true);
  });

  it("leaves on the wall just what the answer says, for every pen, weak or strong, quick or slow", () => {
    const write = (pen: string, power: number, sec: number) => {
      const G = M.glowNew(), n = sec * 60; let a = M.starAt(0);
      for (let i = 1; i <= n; i++) { const b = M.starAt(i / n); M.glowStep(G, 1 / 60); M.glowPen(G, a[0], a[1], b[0], b[1], pen, power, 1 / 60); a = b; }
      M.glowStep(G, 3); return G;
    };
    const seen = new Set<string>();
    for (const pen in M.PENS) for (const power of [1, 5, 20, 100]) for (const sec of [2, 6]) { const G = write(pen, power, sec), r = M.glowRead(G); expect(r.look).toBe(M.answerEnergy(pen, power)); expect(Math.max(...M.glowField(G))).toBeLessThanOrEqual(1); seen.add(r.look); }
    expect(seen.size).toBe(3);
    expect(M.answerEnergy("red", 100)).toBe("dark"); expect(M.answerEnergy("violet", 5)).toBe("faint"); expect(M.answerEnergy("violet", 100)).toBe("bright");
  });
});

type Blow = { sounds: { id: string; at: number; x: number }[]; bangs: { at: number }[]; gap: number };
type Echo = { dB: number; over: number; heard: boolean; time: number };

describe("8D-4 The Sound Lab — the models", () => {
  const M = engine.InsightLab.models["g8d-sound"] as unknown as {
    jar: (a: number, b: boolean) => { clock: number; meter: number }; answerMedium: (a: number, b: boolean) => string; playable: (f: number) => boolean;
    NOTES: { n: number; hz: number; gap: number }[]; flames: (hz: number, vol: number) => Float64Array; tubeMeter: (v: number) => number; energyTimes: (dB: number) => number; answerPitch: (o: object) => string;
    airSpeed: (t: number) => number; blow: (o: object, t?: number) => Blow; answerPipe: (o: object) => string;
    HEARER: Record<string, object>; noteAt: (x: number, w: string) => number; placeOf: (f: number, w: string) => number; loss: (w: string, f: number) => number; earRange: (w: string, dB: number) => { low: number; high: number }; hears: (w: string, f: number, dB: number) => boolean; earLook: (w: string, f: number, dB: number) => { nerve: boolean; why: string }; reedsLeft: (w: string, x: number) => number; answerEar: (w: string, f: number, dB: number) => string;
    soak: (f: number, t?: number, rh?: number) => number; mothEcho: (f: number, d: number) => Echo; wallEcho: (f: number) => Echo; answerEcho: (f: number, d: number) => string; barnCall: (f: number, moth: number[], t: number) => { things: { id: string; heard: boolean }[] }; strike: (g: number, d: number) => { caught: boolean; twice: boolean };
  };
  const near = (v: number, want: number, tol: number) => expect(Math.abs(v - want)).toBeLessThanOrEqual(tol);

  it("loses 20 dB for each tenth part of the air left, and gets 50 dB back through the steel", () => {
    ([[1, 75], [0.1, 55], [0.01, 35], [0.001, 15]] as const).forEach(([a, d]) => near(M.jar(a, false).clock, d, 1e-9));
    near(M.jar(0.001, true).meter, 50, 0.1);
    expect([M.answerMedium(1, false), M.answerMedium(0.01, false), M.answerMedium(0.001, false), M.answerMedium(0.001, true)]).toEqual(["same", "less", "none", "less"]);
  });

  it("stands n humps in the fire, 2.0 m ÷ n apart, and louder makes them taller and never moves them", () => {
    expect(M.NOTES.length).toBe(11);
    for (const q of M.NOTES) {
      const tops = (v: number) => { const H = M.flames(q.hz, v), t: number[] = []; for (let i = 1; i < 99; i++) if (H[i] >= H[i - 1] && H[i] > H[i + 1]) t.push(i); return { t, max: Math.max(...H), min: Math.min(...H) }; };
      const a = tops(0.3), b = tops(0.9);
      expect(a.t.length).toBe(q.n); expect(b.t.length).toBe(q.n); a.t.forEach((v, i) => near(b.t[i], v, 1));   // a hump midway between two holes may sit on either
      expect(b.max).toBeGreaterThan(a.max); expect(b.min).toBeLessThan(a.min);
    }
    const flat = M.flames(257, 0); expect(Math.max(...flat) - Math.min(...flat)).toBeLessThan(1e-12);
    expect(M.energyTimes(20)).toBeCloseTo(100, 9);
  });

  it("answers the flame question by what the flames do", () => {
    const o = { note: 257, to: 257, vol: 0.3, vol2: 0.3 };
    expect([M.answerPitch({ ...o, to: 514 }), M.answerPitch({ ...o, to: 128 }), M.answerPitch({ ...o, vol2: 0.9 }), M.answerPitch({ ...o, vol2: 0 }), M.answerPitch({ ...o, vol2: 0.1 }), M.answerPitch(o)]).toEqual(["close", "wide", "tall", "flat", "low", "same"]);
  });

  it("Biot, Journal des Mines 24 (1808): 951 m of iron pipe, two sounds 2.5 s apart, 0.26 s through the iron", () => {
    const B = M.blow({ dist: 951, fill: "air", temp: 15 });
    near(B.gap, 2.5, 0.05); near(B.sounds[0].at, 0.26, 0.006); near(M.airSpeed(0), 331, 0.5); near(M.airSpeed(40), 355, 0.5);
  });

  it("records one, two or three bangs by distance and filling", () => {
    const at = (dist: number, fill: string) => M.answerPipe({ dist, fill, temp: 15 });
    expect([at(10, "air"), at(18, "air"), at(19, "air"), at(951, "air"), at(60, "water"), at(951, "water"), at(10, "water")]).toEqual(["one", "one", "two", "two", "two", "three", "one"]);
    for (let d = 5; d <= 951; d += 7) expect(at(d, "water")).toBe(["one", "two", "three"][M.blow({ dist: d, fill: "water", temp: 15 }).bangs.length - 1]);
  });

  it("Greenwood's map: 513 Hz sits 10 mm from the far end of a 35 mm walkway", () => {
    near(M.noteAt(1 - 10 / 35, "you"), 513, 1);
    expect(M.placeOf(8000, "you")).toBeLessThan(M.placeOf(500, "you"));
  });

  it("Heffner: dogs hear 67 Hz to about 45,000 Hz at 60 dB; ISO 7029: a median loss of about 50 dB at 8,000 Hz by age 70", () => {
    const d = M.earRange("dog", 60); near(d.low, 67, 3); near(d.high, 44500, 900);
    near(M.loss("old", 8000), 50.5, 0.1);
    const o = M.earRange("old", 60); near(o.high, 8000, 300);
    near(M.earRange("you", 60).high, 18000, 300); near(M.earRange("drummer", 60).high, 12000, 300);
  });

  it("answers for the ear as the nerve does, for every listener, note and level", () => {
    const seen: Record<string, Set<string>> = {};
    for (const w in M.HEARER) { seen[w] = new Set(); for (let k = 0; k <= 60; k++) for (const dB of [0, 30, 60, 80]) { const f = 10 * Math.pow(5000, k / 60), a = M.answerEar(w, f, dB); seen[w].add(a); expect(a === "none").toBe(!M.earLook(w, f, dB).nerve); } expect(seen[w].size).toBe(4); }
    expect([M.answerEar("old", 12000, 60), M.answerEar("you", 12000, 60), M.answerEar("dog", 23000, 60), M.answerEar("you", 23000, 60), M.answerEar("drummer", 5000, 30)]).toEqual(["none", "high", "high", "none", "none"]);
    expect(M.earLook("drummer", 5000, 30).why).toBe("worn"); expect(M.reedsLeft("you", M.placeOf(5000, "you"))).toBe(1);
  });

  it("ISO 9613-1: air soaks up 4.7 dB a kilometre at 1 kHz (20 °C, 50 %), and over a decibel a metre at 40 kHz", () => {
    near(1000 * M.soak(1000, 20, 50), 4.7, 0.1);
    expect(M.soak(40000)).toBeGreaterThan(1); expect(M.soak(120000)).toBeGreaterThan(3);
  });

  it("loses the moth to a low call and the wall to a very high one", () => {
    expect([M.answerEcho(2000, 3), M.answerEcho(40000, 3), M.answerEcho(120000, 3), M.answerEcho(120000, 9)]).toEqual(["wall", "both", "moth", "none"]);
    for (let d = 1; d <= 9; d++) { expect(M.mothEcho(2000, d).heard).toBe(false); for (const k of [2, 10, 40, 80, 120]) { const m = M.mothEcho(k * 1000, d).heard, w = M.wallEcho(k * 1000).heard; expect(M.answerEcho(k * 1000, d)).toBe(m && w ? "both" : m ? "moth" : w ? "wall" : "none"); } }
    const low = M.barnCall(2000, [3, 0, 0], 0.07).things.filter((q) => q.heard).map((q) => q.id);
    expect(low).toContain("cart"); expect(low).not.toContain("rope"); expect(low).not.toContain("moth");
    expect(M.mothEcho(40000, 3.4).time).toBeCloseTo(0.02, 9);
    expect(M.strike(3.4, 3.4).caught).toBe(true); expect(M.strike(6.8, 3.4).twice).toBe(true);
  });

  it("plays aloud only what a small speaker can make", () => { expect([M.playable(100), M.playable(257), M.playable(4000), M.playable(12000)]).toEqual([false, true, true, false]); });
});

type Copies = { an: Float64Array[]; di: Float64Array[]; dA: number[]; dD: number[] };
type Road = { power: number; mast?: number };
type Try = { wave: string; code: string; checks: boolean; mast: number | null; power: number; off?: number };

describe("8D-5 Analog and Digital Signals — the models", () => {
  const M = engine.InsightLab.models["g8d-signals"] as unknown as {
    tailQ: (x: number) => number; answerEncode: (r: number, s: number) => string; toneGap: (r: number, s: number) => number; seems: (r: number) => number;
    testPic: (k: string) => Float64Array; makeCopies: (p: Float64Array, o: object) => Copies; answerCopies: (c: Copies) => string; balls: (d: number, n: number, u: number) => { analog: number; digital: number };
    picTiles: (s: string) => boolean[]; layChecks: (p: boolean[]) => boolean[]; counts: (g: boolean[]) => { oddRows: number[]; oddCols: number[] }; stormHits: (n: number, seed: number, checks: boolean) => number[]; turnTiles: (g: boolean[], h: number[]) => boolean[]; receive: (g: boolean[], checks: boolean) => { verdict: string; tile: number | null }; answerNoise: (n: number, c: boolean) => string; tileNo: (k: number) => number;
    brokenBlocks: (km: number, w: number) => number; snowAt: (km: number, w: number) => number; reach: (d: string, o: Road) => { clear: number; usable: number }; answerRoad: (d: string, o: Road) => string; testSheet: (d: string, o: Road) => { meets: boolean; fails: string[] }; mastsFor: (km: number) => number;
    path8: (m: number | null) => { ok: boolean }; snapMast: (x: number) => number; onRim: (x: number) => boolean; send: (o: Try) => { result: string; why: string; time: number; energy: number; meets: boolean }; answerDevice: (o: Try) => string;
  };

  it("uses a bell curve that matches the printed tables: 0.1587, 0.0228 and 0.00135 beyond 1, 2 and 3", () => {
    expect(M.tailQ(1)).toBeCloseTo(0.158655, 5); expect(M.tailQ(2)).toBeCloseTo(0.02275, 5); expect(M.tailQ(3)).toBeCloseTo(0.00135, 5);
  });

  it("rebuilds the tone well, roughly, or as another tone, just as the gap says", () => {
    expect([M.answerEncode(2000, 4), M.answerEncode(20000, 64), M.answerEncode(500, 256), M.answerEncode(20000, 256), M.answerEncode(2000, 256)]).toEqual(["rough", "same", "other", "same", "rough"]);
    for (const s of [4, 16, 64, 256]) for (const r of [900, 2000, 4000, 8000, 20000]) expect(M.answerEncode(r, s)).toBe(M.toneGap(r, s) > 0.04 ? "rough" : "same");
    for (let r = 300; r < 880; r += 10) expect(M.seems(r)).toBeLessThan(440);
    expect(M.seems(500)).toBeCloseTo(60, 9);
  });

  it("lets differences grow in the analog copy (10 after 4 copies, about 20 after 16) and not in the digital one", () => {
    const C = M.makeCopies(M.testPic("tiger"), { copies: 30, dust: 0.05, tones: 16 });
    expect(Math.abs(C.dA[3] - 10)).toBeLessThan(0.5); expect(Math.abs(C.dA[15] - 20)).toBeLessThan(1.5);
    expect(C.dD[29]).toBeCloseTo(C.dD[0], 9); expect(C.dD[29]).toBeLessThan(3);
  });

  it("reaches all four answers in the gallery", () => {
    const p = M.testPic("tiger"), a = (dust: number, copies: number, tones: number) => M.answerCopies(M.makeCopies(p, { dust, copies, tones }));
    expect([a(0.05, 30, 16), a(0.01, 30, 16), a(0.3, 30, 16), a(0.05, 1, 2)]).toEqual(["di", "both", "no", "an"]);
    const now = M.balls(0.05, 9, 0), then = M.balls(0.05, 9, 1);
    expect(then.digital).toBe(0); expect(now.digital).not.toBe(0); expect(then.analog).toBe(now.analog);
  });

  it("mends one turned tile, warns of two, and misses four at the corners, in every storm", () => {
    for (const pic of ["heart", "arrow"]) {
      const G = M.layChecks(M.picTiles(pic)), c = M.counts(G);
      expect(c.oddRows.length + c.oddCols.length).toBe(0);
      for (let seed = 0; seed < 40; seed++) {
        const one = M.stormHits(1, seed, true), r = M.receive(M.turnTiles(G, one), true);
        expect(r.verdict).toBe("one"); expect(r.tile).toBe(one[0]);
        expect(M.receive(M.turnTiles(G, M.stormHits(2, seed, true)), true).verdict).toBe("odd");
        expect(M.receive(M.turnTiles(G, M.stormHits(4, seed, true)), true).verdict).toBe("even");
      }
    }
    expect([M.answerNoise(0, true), M.answerNoise(1, true), M.answerNoise(2, true), M.answerNoise(4, true), M.answerNoise(1, false), M.answerNoise(0, false)]).toEqual(["fine", "fix", "warn", "blind", "blind", "fine"]);
    expect(M.tileNo(3 * 6 + 1)).toBe(20);
  });

  it("takes every distance on the road from one noise model: analog 12 and 45 km, digital 30 and gone by 33", () => {
    const a = M.reach("analog", { power: 1 }), d = M.reach("digital", { power: 1 });
    expect(a.clear).toBeCloseTo(12, 0); expect(a.usable).toBeCloseTo(45, 0); expect(Math.abs(d.clear - 30)).toBeLessThan(0.5);
    expect(M.brokenBlocks(33, 1)).toBeGreaterThan(0.95);
    expect(M.brokenBlocks(60, 4)).toBeCloseTo(M.brokenBlocks(30, 1), 9); expect(M.snowAt(24, 4)).toBeCloseTo(M.snowAt(12, 1), 9);
  });

  it("answers for every radio, power and mast", () => {
    for (const power of [1, 4]) { expect(M.answerRoad("analog", { power })).toBe("fade"); for (let mast = 5; mast <= 50; mast++) expect(M.answerRoad("relay", { power, mast })).toBe(power === 4 || (mast >= 20 && mast <= 30) ? "fine" : "cliff"); }
    expect(M.answerRoad("digital", { power: 1 })).toBe("cliff"); expect(M.answerRoad("digital", { power: 4 })).toBe("fine");
    expect(M.testSheet("relay", { power: 1, mast: 25 }).meets).toBe(true); expect(M.testSheet("digital", { power: 4 }).meets).toBe(false);
    expect(M.mastsFor(100)).toBe(3);
  });

  it("gets the photo out of the crater only over a mast on the rim", () => {
    const o: Try = { wave: "radio", code: "digital", checks: true, mast: 3000, power: 1 };
    expect(M.path8(null).ok).toBe(false); expect(M.path8(1500).ok).toBe(false); expect(M.path8(0).ok).toBe(false);
    for (let x = 2800; x <= 3200; x += 10) if (M.onRim(x)) expect(M.path8(M.snapMast(x)).ok).toBe(true);
    expect(M.send({ ...o, mast: null })).toMatchObject({ result: "none", why: "rock" });
    expect(M.send({ ...o, wave: "speaker" })).toMatchObject({ result: "none", why: "air" });
    expect(M.send({ ...o, wave: "infrared", off: 2 })).toMatchObject({ result: "none", why: "aim" });
    expect(M.send({ ...o, code: "analog" }).result).toBe("bad");
    expect(M.send({ ...o, power: 0.5, checks: false }).result).toBe("bad"); expect(M.send({ ...o, power: 0.5 }).result).toBe("all");
    for (const power of [1, 2, 4]) for (const checks of [true, false]) expect(M.answerDevice({ ...o, power, checks })).toBe("all");
    const r = M.send(o); expect(r.time).toBeCloseTo(53.3, 1); expect(r.energy).toBeCloseTo(53.3, 1); expect(r.meets).toBe(true);
    expect(M.send({ ...o, checks: false }).time).toBeCloseTo(40, 9);
  });
});
