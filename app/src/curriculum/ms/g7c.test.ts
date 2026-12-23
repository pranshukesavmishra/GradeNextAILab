import { describe, expect, it } from "vitest";
import { engine } from "./engine";

type P = Record<string, unknown>;

describe("7C-1 The Photosynthesis Chamber — the models", () => {
  type Leaf = { A: number; gross: number; Rd: number; ci: number; by: string; g: number };
  type Room = { t: number; co2: number; o2: number; start: number; startO2: number; co2pct: number; o2pct: number; net: number; sugar: number; own: number; in: number; back: number; water: number; out: number; made: number; used: number; breath: number; breathO2: number; open: number | null; light: boolean };
  type Spot = { on: number; front: number; back: number; absorbed: number; gross: number; use: number; net: number };
  type Bact = { t: number; n: number; x: number[]; y: number[]; z: number[]; awake: boolean[]; near1: number; near2: number; up: number };
  type Atoms = { in: Record<string, number>; out: Record<string, number>; sugars: number; o2: number; short: string[]; add: { co2: number; water: number }; waterBack: number; left: { co2: number; water: number }; red: { in: number; gas: number; sugar: number; water: number } | null; mass: Record<string, number> };
  type Now = { sugar: number; water: number; ciPct: number; short: string; tooHot: boolean; A: number; E: number };
  type Tree = { fresh: number; dryMass: number; weighed: number; soilDry: number; soilWeighed: number; soilWater: number; dust: number; litres: number; drawn: number; evap: number; over: number; store: number; fallen: number; alive: boolean; height: number; radius: number; leaf: number; rootShare: number };
  type Plant = { dry: number; gain: number; carbonIn: number; carbonOut: number; carbonInPlant: number; minerals: number; height: number; leafArea: number };
  type Fair = { t: number; A: Plant; B: Plant };
  type Run = { co2B: number; root: string; light: boolean; days: number; gainA: number; gainB: number };
  type Verdict = { status: string; runs: number[]; missing: P | null };
  const M = engine.InsightLab.models["g7c-photosynthesis"] as unknown as {
    leaf: (o: P) => Leaf;
    roomStart: (p: P) => Room; roomStep: (R: Room, p: P, h: number) => Room; roomRun: (p: P, h: number) => Room; roomAnswer: (p: P) => string; roomNeed: (p: P) => number | null;
    ribbonAt: (x: number, z: number, nm?: number) => number; spotSource: (p: P, k: number) => Spot; o2At: (p: P, x: number, y: number, z: number, t?: number) => number; probeAt: (p: P, k: number, t?: number) => number;
    bactStart: (p: P, n?: number) => Bact; bactStep: (B: Bact, p: P, dt: number) => Bact; bactRun: (p: P, s: number, n?: number) => Bact; bactBands: (B: Bact, w?: number) => number[]; spotAnswer: (p: P) => string; rainAnswer: (p: P) => string; tooDim: (p: P) => boolean; workAbs: (nm: number, alga?: string) => number; odOf: (nm: number) => number;
    SPOT0: P; CELL: Record<string, number>; GAS: Record<string, number>; SLIDE: Record<string, number>;
    atomsOf: (p: P) => Atoms; atomsAnswer: (p: P) => string;
    leafNow: (p: P) => Now; leafAnswer: (p: P) => string | null; leafAsk: (p: P) => string | null; poreG: (w: number) => number;
    willowAt: (p: P, y: number) => Tree; willowAnswer: (p: P) => string; willowLeaf: (t: number) => number; TREE: Record<string, number>;
    fairStart: (p: P) => Fair; fairStep: (F: Fair, p: P, d: number) => Fair; fairRun: (p: P) => Fair; fairAnswer: (p: P) => string; logOf: (p: P) => Run; changesOf: (r: Run) => string[]; verdicts: (r: Run[]) => Record<"soil" | "water" | "air" | "every", Verdict> & { mixed: number[] };
  };
  const std = (o: P) => M.leaf({ ca: 400, I: 500, T: 25, gs: 0.3, ...o });
  const room = { leaf: 1, lamp: 100, hours: 24, watered: true, person: true };
  const spot = M.SPOT0;
  const inside = { pore: 1, sun: 25, ca: 0.04, T: 25 };
  const tree = { tap: 60, years: 5, cover: true, dry: true, weigh: "fresh" };
  const fair = { co2B: 0, root: "soil", light: true, days: 28 };

  /* ---------- the leaf ---------- */
  it("is a C3 leaf: 12.1 µmol/m²/s in fresh air at 500 µmol, light compensation near 18, CO₂ compensation inside the C3 range of 40–100 µmol/mol (Krenzer et al. 1975; Taiz et al. 2015, as cited by Boujenna et al. 2022)", () => {
    expect(std({}).A).toBeCloseTo(12.14, 1);
    expect(std({ I: 18 }).A).toBeCloseTo(0, 0); expect(std({ I: 15 }).A).toBeLessThan(0); expect(std({ I: 25 }).A).toBeGreaterThan(0);
    expect(std({ ca: 40 }).A).toBeLessThan(0); expect(std({ ca: 60 }).A).toBeGreaterThan(0);
    const T = [5, 10, 15, 20, 25, 30, 35, 40, 45].map((t) => std({ T: t, I: 1000 }).A);
    expect(T.indexOf(Math.max(...T))).toBe(4); expect(T[8]).toBeLessThan(0);
  });

  it("solves pore and biochemistry together exactly at every corner, and a leaf with shut pores in the dark fills with its own CO₂", () => {
    for (const ca of [0, 20, 60, 400, 1000, 20000]) for (const I of [0, 5, 500, 2000]) for (const T of [5, 25, 45]) for (const gs of [0, 0.003, 0.05, 0.3]) {
      const L = M.leaf({ ca, I, T, gs });
      for (const v of [L.A, L.ci, L.gross]) expect(Number.isFinite(v)).toBe(true);
      expect(L.ci).toBeGreaterThanOrEqual(0);
      expect(Math.abs(L.A - L.g * (ca - L.ci))).toBeLessThan(1e-6 * Math.max(1, ca));                 // what the leaf uses is what the pores let in
      expect(Math.abs(M.leaf({ ci: L.ci, I, T }).A - L.A)).toBeLessThan(1e-6 * Math.max(1, ca));
      if (L.A < 0) expect(L.ci).toBeGreaterThan(ca);
    }
    expect(std({ I: 0, gs: 0 }).ci).toBeGreaterThan(1000);
  });

  /* ---------- 1 · the room ---------- */
  it("balances the room's carbon and oxygen to a part in a million at both ends of every control", () => {
    for (const o of [{}, { leaf: 0 }, { leaf: 40 }, { lamp: 0 }, { lamp: 30, leaf: 12 }, { hours: 0, leaf: 20 }, { hours: 12, leaf: 40 }, { hours: 7.3, leaf: 9 }, { watered: false, leaf: 40 }, { person: false, leaf: 40 }, { person: false, hours: 0, leaf: 40 }] as P[]) {
      const p = { ...room, ...o }, R = M.roomRun(p, 72);
      const C = R.co2 * 1000 / 44.009 + R.net / 180.156 * 6, C0 = R.start * 1000 / 44.009 + R.breath / 44.009;
      expect(Math.abs(C / C0 - 1)).toBeLessThan(1e-6);                                                      // air + sugar = start + breath
      expect(Math.abs((R.o2 * 1000 + R.breathO2 - (R.in - R.back) / 44.009 * 31.998) / (R.startO2 * 1000) - 1)).toBeLessThan(1e-6);
      expect(Math.abs(R.in + R.water - R.out - R.made)).toBeLessThan(1e-6 * Math.max(1, R.in));                // four pipes: CO₂ + water = oxygen + sugar
      expect(R.sugar - R.own).toBeCloseTo(R.net, 8);
      for (const v of [R.co2, R.o2, R.sugar, R.own, R.in, R.out, R.water]) expect(v).toBeGreaterThanOrEqual(0);
      expect(R.o2pct).toBeLessThan(20.9 + 0.041);                                                      // oxygen cannot pass its start by more than the CO₂ used
      expect(R.co2pct).toBeLessThan(2.01);
      if (R.open != null) { const t = R.t, c = R.co2; M.roomStep(R, p, 5); expect(R.t).toBe(t); expect(R.co2).toBe(c); }        // the door is open: the run is over
    }
  });

  it("gives the sheet's room: 1.9 % CO₂ alone, 1.8 % with 1 m² of leaves, near 0.8 % with 10, steady with 20; a square metre takes in about 62 g a day", () => {
    const at = (leaf: number) => M.roomRun({ ...room, leaf }, 24);
    expect(at(0).co2pct).toBeCloseTo(1.87, 2); expect(at(1).co2pct).toBeCloseTo(1.76, 2); expect(at(10).co2pct).toBeCloseTo(0.77, 2); expect(at(20).co2pct).toBeCloseTo(0.06, 2);
    expect(at(1).in).toBeGreaterThan(58); expect(at(1).in).toBeLessThan(65);
    expect(at(0).o2pct).toBeCloseTo(18.8, 1);
    expect(M.roomNeed(room)).toBeGreaterThan(18); expect(M.roomNeed(room)).toBeLessThan(22);
    expect(M.roomNeed({ ...room, lamp: 0 })).toBeNull(); expect(M.roomNeed({ ...room, person: false })).toBe(0);
    expect(M.roomNeed({ ...room, lamp: 50 })!).toBeGreaterThan(M.roomNeed(room)!);
    const open = M.roomRun({ ...room, leaf: 0 }, 48).open!; expect(open).toBeGreaterThan(24); expect(open).toBeLessThan(27);
  });

  it("does not depend on how the 24 hours are cut into steps", () => {
    const p = { ...room, leaf: 25, hours: 14 }, R = M.roomStart(p); for (let k = 0; k < 24 / 0.06; k++) M.roomStep(R, p, 0.06);
    expect(R.t).toBeCloseTo(24, 6); expect(R.co2pct).toBeCloseTo(M.roomRun(p, 24).co2pct, 2);
  });

  it("answers the room question at equal, none and extreme settings, and dry or dark plants hardly help", () => {
    expect(M.roomAnswer(room)).toBe("higher"); expect(M.roomAnswer({ ...room, leaf: 0 })).toBe("higher"); expect(M.roomAnswer({ ...room, leaf: 20 })).toBe("same"); expect(M.roomAnswer({ ...room, leaf: 40 })).toBe("lower");
    expect(M.roomAnswer({ ...room, leaf: 40, lamp: 0 })).toBe("higher"); expect(M.roomAnswer({ ...room, leaf: 40, watered: false })).toBe("higher"); expect(M.roomAnswer({ ...room, leaf: 40, hours: 0 })).toBe("higher");
    expect(M.roomAnswer({ ...room, leaf: 18 })).toBe("higher"); expect(M.roomAnswer({ ...room, leaf: 25 })).toBe("same"); expect(M.roomAnswer({ ...room, leaf: 15, lamp: 0, person: false })).toBe("higher");      // one rule, with a person or without: "the same" is what the meter reads as 0.04 to 0.06 %
    expect(M.roomAnswer({ ...room, leaf: 0, person: false })).toBe("same"); expect(M.roomAnswer({ ...room, leaf: 5, person: false })).toBe("lower");
    const dry = M.roomRun({ ...room, leaf: 10, watered: false }, 24).in, wet = M.roomRun({ ...room, leaf: 10 }, 24).in; expect(dry).toBeLessThan(0.1 * wet);
    const night = M.roomRun({ ...room, leaf: 10, hours: 0 }, 24); expect(night.sugar).toBe(0); expect(night.own).toBeGreaterThan(5); expect(night.co2pct).toBeGreaterThan(M.roomRun({ ...room, leaf: 0 }, 24).co2pct);
  });

  it("holds the air for one person with 20 to 25 m² (Wheeler, NASA: 'about 20-25 m2 of crops could supply the O2 for one human', NTRS 20140017323; whole crops there, single leaves facing the lamp here)", () => {
    // Judged on CO₂, the gas the room is steered by. Oxygen cannot be the test: sugar gives back 727 g of oxygen for 1,000 g of CO₂, and a person on mixed food uses 840 g.
    const area = (limit: number) => { let lo = 1, hi = 60; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (M.roomRun({ ...room, leaf: m }, 24).co2pct <= limit) hi = m; else lo = m; } return hi; };
    const steady = M.roomNeed(room)!, fresh = area(0.04);                 // within 0.02 points of fresh air, and as low as fresh air itself
    expect(steady).toBeGreaterThan(18); expect(steady).toBeLessThan(25); expect(fresh).toBeGreaterThan(steady); expect(fresh).toBeLessThan(27);
  });

  it("keeps CO₂ far below the door's 2 % with the 55 m² of Martin et al. 2012 (1,106,033 cm² counted on both faces; they saw 0.66 % at most)", () => {
    expect(M.roomRun({ ...room, leaf: 55, lamp: 20 }, 48).co2pct).toBeLessThan(0.66);
  });

  /* ---------- 2 · the light spot ---------- */
  it("has a ribbon with gaps clear of its near and far turns, and puts the two default spots on ribbon and in a gap", () => {
    expect(M.spotSource(spot, 1).on).toBe(1); expect(M.spotSource(spot, 2).on).toBe(0); expect(M.spotSource(spot, 2).net).toBe(0);
    let front = 0, clear = 0; const N = 3000;
    for (let i = 0; i < N; i++) { const f = M.ribbonAt(-75 + 150 * i / N, 0); if (f > 0) front++; else clear++; }
    expect(front / N).toBeCloseTo(0.4, 1); expect(clear / N).toBeGreaterThan(0.5);
    expect(M.ribbonAt(0, 30)).toBe(0); expect(M.ribbonAt(90, 0)).toBe(0);
    const behind = M.spotSource({ ...spot, x2: -5 }, 2); expect(behind.front).toBe(0); expect(behind.back).toBe(1);                 // the trap on the sheet: a gap in front, ribbon behind
    expect(M.spotAnswer({ ...spot, x2: -5 })).toBe("both");
  });

  it("colours follow the green alga Ulva (Britz & Seliger 1973): peaks in the blue-violet and near 680, a trough at 560 with under a tenth of the red", () => {
    let blue = 400, red = 600, low = 500; for (let nm = 400; nm <= 700; nm += 5) { if (nm < 500 && M.odOf(nm) > M.odOf(blue)) blue = nm; if (nm >= 600 && M.odOf(nm) > M.odOf(red)) red = nm; if (nm > 500 && nm < 600 && M.odOf(nm) < M.odOf(low)) low = nm; }
    expect(blue).toBe(440); expect(red).toBe(680); expect(low).toBe(560); expect(M.odOf(560) / M.odOf(680)).toBeLessThan(0.1); expect(M.odOf(560)).toBeGreaterThan(0);
    const net = (nm: number) => M.spotSource({ ...spot, nm }, 1).gross; expect(net(680)).toBeGreaterThan(net(440)); expect(net(440)).toBeGreaterThan(4 * net(550)); expect(net(550)).toBeGreaterThan(0);
  });

  it("spreads oxygen as diffusion does: about 0.1–0.3 mg/L at 25 µm, settled within seconds, never negative, Q/(4πDr) close to the source", () => {
    const y = 23.5, s = M.spotSource(spot, 1), at = (d: number, t?: number) => M.o2At(spot, spot.x1 as number, y + d, 0, t);
    expect(at(25)).toBeGreaterThan(0.08); expect(at(25)).toBeLessThan(0.35);
    expect(at(10) / (s.net * 31.998 / (4 * Math.PI * M.GAS.D * 10e-6))).toBeGreaterThan(0.8); expect(at(10) / (s.net * 31.998 / (4 * Math.PI * M.GAS.D * 10e-6))).toBeLessThan(1);
    expect(at(25, 0)).toBe(0); expect(at(25, 0.05)).toBeLessThan(at(25, 0.5)); expect(at(25, 3) / at(25)).toBeGreaterThan(0.95);
    for (const o of [{}, { bright: 0 }, { bright: 100 }, { nm: 400 }, { nm: 700 }, { cell: "boiled" }, { cell: "onion" }] as P[]) for (const d of [3, 30, 300]) for (const t of [0, 0.1, 100]) expect(M.o2At({ ...spot, ...o }, 0, y + d, 0, t)).toBeGreaterThanOrEqual(0);
    expect(M.probeAt(spot, 1)).toBeGreaterThan(20 * M.probeAt(spot, 2)); expect(M.probeAt({ ...spot, bright: 0 }, 1)).toBe(0);
    // the meter goes with the oxygen that is made, wherever the ring stands across the thread: no spot that makes less may read clearly more
    { const R: number[][] = []; for (const z1 of [-22, -12, 0, 12, 22]) for (const x1 of [-30, -20, 20, 45]) { const p = { ...spot, x1, z1, x2: -70, z2: 22 }; R.push([M.spotSource(p, 1).net, M.probeAt(p, 1)]); } for (const a of R) for (const b of R) if (a[0] > 1.35 * b[0]) expect(a[1]).toBeGreaterThan(b[1]); }
  });

  it("makes the crowd at the ribbon within 20 s, by swimming: none in the dark, with a boiled cell, or on onion skin", () => {
    const B0 = M.bactStart(spot), start = B0.near1, B = M.bactRun(spot, 10), C = M.bactRun(spot, 20);
    expect(start).toBeLessThan(12); expect(B0.up).toBe(0);
    expect(B.near1).toBeGreaterThan(5 * start); expect(C.near1).toBeGreaterThan(100); expect(C.near2).toBeLessThan(10);
    for (const o of [{ bright: 0 }, { cell: "boiled" }, { cell: "onion" }] as P[]) { const p = { ...spot, ...o }, D = M.bactRun(p, 20); expect(D.up).toBe(0); expect(D.near1).toBe(start); expect(M.spotAnswer(p)).toBe("none"); }
    const T = M.bactRun({ ...spot, x2: 70 }, 20); expect(T.near1).toBeGreaterThan(60); expect(T.near2).toBeGreaterThan(40);
    for (let i = 0; i < C.n; i++) { expect(Math.hypot(C.y[i], C.z[i])).toBeGreaterThanOrEqual(M.CELL.R); expect(Math.abs(C.y[i])).toBeLessThanOrEqual(M.SLIDE.y); expect(Math.abs(C.z[i])).toBeLessThanOrEqual(M.SLIDE.z); }
    expect(M.bactRun(spot, 20).near1).toBe(C.near1);                                                        // the same run every time
  });

  it("answers the spot question from the oxygen made, and the swimmers agree with it", () => {
    expect(M.spotAnswer(spot)).toBe("one"); expect(M.spotAnswer({ ...spot, x1: spot.x2, x2: spot.x1 })).toBe("two"); expect(M.spotAnswer({ ...spot, x2: -55 })).toBe("both"); expect(M.spotAnswer({ ...spot, x2: 70 })).toBe("more"); expect(M.spotAnswer({ ...spot, x1: 20, x2: -60, bright: 100 })).toBe("more");      // 122 and 74, 141 and 86: not "about equally" expect(M.spotAnswer({ ...spot, x1: 57.5 })).toBe("none"); expect(M.spotAnswer({ ...spot, x2: spot.x1 })).toBe("both");
    for (const o of [{ bright: 100 }, { bright: 20 }, { nm: 440 }, { nm: 660 }, { nm: 480 }] as P[]) { const p = { ...spot, ...o }, B = M.bactRun(p, 20); expect(M.spotAnswer(p)).toBe("one"); expect(B.near1).toBeGreaterThan(5 * Math.max(1, B.near2)); }
    // a rainbow too dim to wake anything draws no crowd; dim light and green light are told apart
    expect(M.rainAnswer({ ...spot, rainbow: true, bright: 5 })).toBe("none"); expect(M.bactRun({ ...spot, rainbow: true, bright: 5 }, 18, 300).up).toBe(0); expect(M.rainAnswer({ ...spot, rainbow: true, bright: 100 })).toBe("ends");
    // red algae (Haxo & Blinks 1950): the light that does work peaks near 495, 540 and 565 nm, and chlorophyll's red band does little
    const red = { ...spot, rainbow: true, bright: 100, alga: "red" } as P, work = (nm: number) => M.workAbs(nm, "red"); expect(M.rainAnswer(red)).toBe("green"); const tops: number[] = []; for (let n = 445; n < 665; n++) if (work(n) > work(n - 1) && work(n) >= work(n + 1)) tops.push(n); expect(tops.length).toBe(3); [495, 540, 565].forEach((n, i) => expect(Math.abs(tops[i] - n)).toBeLessThanOrEqual(2)); expect(M.rainAnswer({ ...red, bright: 5 })).toBe("none");
    for (const nm of [540, 565]) for (const other of [435, 620, 675]) expect(work(nm)).toBeGreaterThan(4 * work(other)); for (const n of [435, 675]) expect(work(n)).toBeLessThan(0.1 * work(565));
    { const b = M.bactBands(M.bactRun(red, 18, 300), 100), g = M.bactBands(M.bactRun({ ...red, alga: "green" }, 18, 300), 100); expect(b[1]).toBeGreaterThan(5 * (b[0] + b[2])); expect(g[0] + g[2]).toBeGreaterThan(5 * g[1]); }
    expect(M.tooDim({ ...spot, bright: 5 })).toBe(true); expect(M.tooDim({ ...spot, nm: 550 })).toBe(false); expect(M.tooDim(spot)).toBe(false); expect(M.tooDim({ ...spot, bright: 5, cell: "boiled" })).toBe(false);
    // whoever is named makes the oxygen, wherever the ring stands; two crowds of clearly different size are told as such
    for (let x2 = -70; x2 <= 70; x2 += 5) { const p = { ...spot, x2 }, a = M.spotAnswer(p), s1 = M.spotSource(p, 1).net, s2 = M.spotSource(p, 2).net; if (a === "one") expect(s1).toBeGreaterThan(s2); if (a === "two") expect(s2).toBeGreaterThan(s1); if (a === "both" || a === "more") expect(Math.min(s1, s2)).toBeGreaterThan(0); }
    expect(M.spotAnswer({ ...spot, x2: 23 })).toBe("more"); expect(M.spotAnswer({ ...spot, x2: 1, bright: 15 })).toBe("one"); expect(M.spotAnswer({ ...spot, x2: 50.5, bright: 15 })).toBe("one");      // 26 and 4 is not a crowd at both
    expect(M.spotAnswer({ ...spot, x2: -20 })).toBe("one"); expect(M.spotSource({ ...spot, x1: 46 }, 1).back).toBeGreaterThan(0.3); expect(M.spotSource({ ...spot, x1: 46 }, 1).front).toBe(0);
    // the word "crowd" always has a crowd behind it: at least 20 of 300, at every place the ring can reach (4 lay there before the light)
    for (const bright of [10, 20, 60]) for (let x1 = -70; x1 <= 70; x1 += 7) { const p = { ...spot, x1, bright }, a = M.spotAnswer(p), B = M.bactRun(p, 18, 300); if (a === "one") expect(B.near1).toBeGreaterThanOrEqual(20); const one = Math.abs(x1 - (spot.x2 as number)) < 12; if (a === "both") expect(one ? B.near1 + B.near2 : Math.max(B.near1, B.near2)).toBeGreaterThanOrEqual(20); if (a === "both" && !one) expect(Math.min(B.near1, B.near2)).toBeGreaterThanOrEqual(12); if (a === "more" && !one) expect(Math.min(B.near1, B.near2)).toBeGreaterThanOrEqual(20); if (a === "none") expect(one ? B.near1 + B.near2 : Math.max(B.near1, B.near2)).toBeLessThan(20); }       // spots on one another share one crowd
    for (const o of [{ bright: 3 }, { bright: 20, nm: 550 }] as P[]) { const p = { ...spot, ...o }; expect(M.spotAnswer(p)).toBe("none"); expect(M.bactRun(p, 20).near1).toBeLessThan(10); }
  });

  it("splits a rainbow along the thread into two crowds, blue-violet and red, with few in the green (Engelmann 1882)", () => {
    const h = M.bactBands(M.bactRun({ ...spot, rainbow: true }, 20), 50);                                     // 400-450, 450-500, … 650-700
    expect(h[0] + h[1]).toBeGreaterThan(5 * h[3]); expect(h[5]).toBeGreaterThan(5 * h[3]); expect(h[3]).toBeGreaterThanOrEqual(0);
  });

  /* ---------- 3 · atoms ---------- */
  it("neither makes nor loses an atom or a unit of mass, for all 169 loadings and both tags", () => {
    for (const tag of ["none", "water", "co2"]) for (let co2 = 0; co2 <= 12; co2++) for (let water = 0; water <= 12; water++) {
      const a = M.atomsOf({ co2, water, tag });
      for (const k of ["C", "H", "O"]) expect(a.out[k]).toBe(a.in[k]);
      expect(a.mass.out).toBe(a.mass.in);
      if (tag === "none") { expect(a.sugars).toBe(Math.min(Math.floor(co2 / 6), Math.floor(water / 6))); expect(a.short.length > 0).toBe(co2 < 6 || water < 6); if (a.sugars) expect(a.o2).toBe(6 * a.sugars); }
    }
  });

  it("weighs 264 + 108 = 180 + 192, is short of hydrogen with 4 waters, and sends all the water's oxygen into the gas (Ruben et al. 1941)", () => {
    const a = M.atomsOf({ co2: 6, water: 6, tag: "none" }); expect([a.mass.co2, a.mass.water, a.mass.sugar, a.mass.o2]).toEqual([264, 108, 180, 192]);
    const b = M.atomsOf({ co2: 6, water: 4, tag: "none" }); expect(b.sugars).toBe(0); expect(b.short).toEqual(["H"]); expect(b.in.H).toBe(8); expect(b.add).toEqual({ co2: 0, water: 2 });
    const w = M.atomsOf({ co2: 6, water: 6, tag: "water" }); expect(w.in.H).toBe(24); expect(w.waterBack).toBe(6); expect(w.o2).toBe(6); expect(w.red).toEqual({ in: 12, gas: 12, sugar: 0, water: 0 });
    { const heavy = (w.red!.gas / (2 * w.o2)) * 0.85 + (1 - w.red!.gas / (2 * w.o2)) * 0.61; expect(heavy).toBeGreaterThanOrEqual(0.84); expect(heavy).toBeLessThanOrEqual(0.86); }        // this checks the counting, not nature: the model is told that the gas comes from the water. Their water 0.85 % heavy, their CO₂ at most 0.61 %, their gas 0.84 to 0.86 %
    const c = M.atomsOf({ co2: 6, water: 6, tag: "co2" }); expect(c.red!.gas).toBe(0); expect(c.red!.sugar + c.red!.water).toBe(c.red!.in);
    expect(M.atomsAnswer({ co2: 6, water: 4 })).toBe("water"); expect(M.atomsAnswer({ co2: 4, water: 6 })).toBe("co2"); expect(M.atomsAnswer({ co2: 0, water: 0 })).toBe("both"); expect(M.atomsAnswer({ co2: 6, water: 6 })).toBe("enough"); expect(M.atomsAnswer({ co2: 12, water: 12 })).toBe("enough");
  });

  /* ---------- 4 · inside a leaf ---------- */
  it("matches the sheet's leaf: 5.5 mg/h at 1 µm and a quarter of the Sun, about 13 wide open, for some 200 times that weight of water", () => {
    const a = M.leafNow(inside), b = M.leafNow({ ...inside, pore: 8 });
    expect(a.sugar).toBeCloseTo(5.5, 1); expect(b.sugar).toBeCloseTo(12.9, 1); expect(a.water).toBeCloseTo(0.4, 1); expect(b.water).toBeCloseTo(2.6, 1);
    expect(b.water * 1000 / b.sugar).toBeGreaterThan(150); expect(b.water * 1000 / b.sugar).toBeLessThan(300);
    expect(a.short).toBe("co2"); expect(M.leafNow({ ...inside, pore: 8, sun: 2.5 }).short).toBe("light"); expect(M.leafNow({ ...inside, pore: 8, T: 8 }).short).toBe("heat"); expect(M.leafNow({ ...inside, pore: 8, T: 40 }).tooHot).toBe(true);
    expect(b.sugar / (b.A * 1e-6 * 0.01 * 3600 / 6 * 180156)).toBeCloseTo(1, 6);
  });

  it("answers the leaf question at both ends, and says when it cannot be asked", () => {
    expect(M.leafAnswer(inside)).toBe("same"); expect(M.leafAnswer({ ...inside, pore: 8, sun: 2.5 })).toBe("twice"); expect(M.leafAnswer({ ...inside, sun: 5 })).toBe("faster"); expect(M.leafAnswer({ ...inside, pore: 8, sun: 60 })).toBe("same");
    expect(M.leafAnswer({ ...inside, sun: 0 })).toBeNull(); expect(M.leafAnswer({ ...inside, sun: 100 })).toBeNull();
    expect(M.leafAsk({ ...inside, T: 45, pore: 8 })).toBe("change"); expect(M.leafAnswer({ ...inside, T: 45, pore: 8 })).toBe("same");
    for (const pore of [0, 1, 10]) for (const sun of [0, 1, 100]) for (const ca of [0, 0.04, 0.1]) for (const T of [5, 25, 45]) { const L = M.leafNow({ pore, sun, ca, T }); for (const v of [L.sugar, L.water, L.ciPct]) expect(Number.isFinite(v)).toBe(true); expect(L.water).toBeGreaterThan(0); expect(L.ciPct).toBeGreaterThan(0); if (!sun) expect(L.sugar).toBeLessThan(0); }
    let last = -99; for (let sun = 0; sun <= 100; sun += 5) { const s = M.leafNow({ ...inside, pore: 5, sun }).sugar; expect(s).toBeGreaterThanOrEqual(last); last = s; }
    last = -99; for (let pore = 0; pore <= 10; pore++) { const s = M.leafNow({ ...inside, pore }).sugar; expect(s).toBeGreaterThan(last); last = s; }
  });

  /* ---------- 5 · the willow ---------- */
  it("ends on van Helmont's weights (1648) within 0.5 %: 5 lb to 169 lb 3 oz of tree, two ounces less soil", () => {
    const a = M.willowAt(tree, 0), z = M.willowAt(tree, 5);
    expect(Math.abs(a.fresh / 2.268 - 1)).toBeLessThan(0.005); expect(Math.abs(z.fresh / 76.74 - 1)).toBeLessThan(0.005); expect(a.soilDry).toBeCloseTo(90.72, 2); expect((a.soilDry - z.soilDry) * 1000).toBeCloseTo(56.7, 0);
    expect(z.litres).toBeCloseTo(15600, 0); expect(z.litres / (z.dryMass - a.dryMass)).toBeGreaterThan(350); expect(z.litres / (z.dryMass - a.dryMass)).toBeLessThan(450);
    expect(z.dryMass / z.fresh).toBeCloseTo(0.5, 2);
    const falls = [1, 2, 3, 4, 5].filter((y) => M.willowLeaf(y - 0.01) > 0.9 && M.willowLeaf(Math.min(5, y + 0.09)) === 0).length; expect(falls).toBe(4);                  // four autumns; the fifth leaves are still on
  });

  it("keeps account of every litre and grows with water: half the water about 0.6 of the tree, none kills it", () => {
    let last = 0;
    for (const tap of [0, 1, 3, 10, 30, 60, 120]) for (const cover of [true, false]) {
      const w = M.willowAt({ ...tree, tap, cover }, 5), s = M.willowAt({ ...tree, tap, cover }, 0);
      expect(Math.abs(w.litres + s.soilWater - w.drawn - w.evap - w.over - w.soilWater)).toBeLessThan(1e-6 * Math.max(100, w.litres));
      for (const v of [w.fresh, w.dryMass, w.height, w.radius, w.soilWater]) expect(v).toBeGreaterThan(0);
      expect(w.dryMass).toBeLessThanOrEqual(w.fresh); expect(w.alive).toBe(tap >= (cover ? 3 : 10));
      if (cover && w.alive) { expect(w.fresh).toBeGreaterThan(last); last = w.fresh; }
    }
    const r = M.willowAt({ ...tree, tap: 30 }, 5).fresh / M.willowAt(tree, 5).fresh, d = M.willowAt({ ...tree, tap: 120 }, 5).fresh / M.willowAt(tree, 5).fresh;
    expect(r).toBeGreaterThan(0.5); expect(r).toBeLessThan(0.7); expect(d).toBeGreaterThan(1.3); expect(d).toBeLessThan(1.9);
    let m = 0; for (let y = 0; y <= 5; y += 0.25) { const h = M.willowAt(tree, y).height; expect(h).toBeGreaterThanOrEqual(m); m = h; } expect(m).toBeGreaterThan(3); expect(m).toBeLessThan(8);   // the height is an estimate: a bushy tree kept in a tub
  });

  it("answers the soil question for cover, drying, no years and no water", () => {
    expect(M.willowAnswer(tree)).toBe("little"); expect(M.willowAnswer({ ...tree, dry: false })).toBe("none"); expect(M.willowAnswer({ ...tree, cover: false })).toBe("none"); expect(M.willowAnswer({ ...tree, years: 0 })).toBe("none"); expect(M.willowAnswer({ ...tree, tap: 0 })).toBe("none"); expect(M.willowAnswer({ ...tree, tap: 120 })).toBe("little"); expect(M.willowAnswer({ ...tree, years: 1 })).toBe("little");
    const wet = M.willowAt({ ...tree, dry: false }, 5); expect(wet.soilWeighed - wet.soilDry).toBeGreaterThan(16); expect(wet.soilWeighed - wet.soilDry).toBeLessThan(22);
    expect(M.willowAt({ ...tree, weigh: "dried" }, 5).weighed).toBeCloseTo(M.willowAt(tree, 5).dryMass, 6);
  });

  /* ---------- 6 · the fair test ---------- */
  it("closes the carbon account of both plants to a part in a million at both ends of every control", () => {
    for (const co2B of [0, 10, 50, 100, 200]) for (const root of ["soil", "minerals", "plain", "dry"]) for (const light of [true, false]) for (const days of [7, 28]) {
      const F = M.fairRun({ co2B, root, light, days });
      for (const q of [F.A, F.B]) {
        expect(Math.abs(0.2 * 0.42 + q.carbonIn - q.carbonOut - q.carbonInPlant)).toBeLessThan(1e-6);
        expect(q.carbonInPlant / q.dry).toBeCloseTo(0.42, 6); expect(q.dry).toBeGreaterThan(0.1); expect(q.minerals / q.dry).toBeLessThan(0.16); expect(q.height).toBeGreaterThan(0); expect(q.leafArea).toBeGreaterThan(0);
      }
      expect(F.t).toBeCloseTo(days, 6);
      if (co2B === 100 && root === "soil" && light) expect(F.B.dry).toBe(F.A.dry);
    }
  });

  it("grows a 10 g seedling in 28 days, about half of it at half the CO₂ (Temme et al. 2013, 25 species: 47 ± 6 % less), and somewhat more at double", () => {
    const g = (o: P) => M.fairRun({ ...fair, co2B: 100, ...o }).B.gain, A = g({});
    expect(A).toBeGreaterThan(9); expect(A).toBeLessThan(11);
    expect(g({ co2B: 50 }) / A).toBeGreaterThan(0.41); expect(g({ co2B: 50 }) / A).toBeLessThan(0.59);
    expect(g({ co2B: 200 }) / A).toBeGreaterThan(1.15); expect(g({ co2B: 200 }) / A).toBeLessThan(1.5);
    expect(g({ root: "minerals" }) / A).toBeCloseTo(0.97, 2); expect(g({ root: "plain" })).toBeLessThan(1); expect(g({ root: "plain" })).toBeGreaterThan(0.1);
    for (const o of [{ co2B: 0 }, { light: false }, { root: "dry" }] as P[]) { expect(g(o)).toBeLessThan(0.05); expect(g(o)).toBeGreaterThan(-0.07); }
    let last = -9; for (let co2B = 20; co2B <= 200; co2B += 20) { const v = g({ co2B }); expect(v).toBeGreaterThan(last); last = v; }
    const F = M.fairStart({ ...fair, co2B: 60 }); for (let k = 0; k < 600; k++) M.fairStep(F, { ...fair, co2B: 60 }, 0.07); expect(F.t).toBeCloseTo(28, 6); expect(F.B.gain / g({ co2B: 60 })).toBeCloseTo(1, 2);
  });

  it("answers the plant question for each change", () => {
    const a = (o: P) => M.fairAnswer({ ...fair, co2B: 100, ...o });
    expect(M.fairAnswer(fair)).toBe("none"); expect(a({})).toBe("same"); expect(a({ root: "minerals" })).toBe("same"); expect(a({ co2B: 50 })).toBe("less"); expect(a({ co2B: 200 })).toBe("more"); expect(a({ root: "dry" })).toBe("none"); expect(a({ light: false })).toBe("none"); expect(a({ co2B: 50, days: 7 })).toBe("less");
  });

  it("judges each claim only on the runs a student has done", () => {
    const run = (o: P) => M.logOf({ ...fair, co2B: 100, ...o }), air = run({ co2B: 0 }), water = run({ root: "dry" }), soil = run({ root: "minerals" });
    const s = (r: Run[]) => { const v = M.verdicts(r); return [v.soil.status, v.water.status, v.air.status, v.every.status].join(); };
    expect(s([])).toBe("cant,cant,cant,cant"); expect(s([run({})])).toBe("cant,cant,cant,cant");
    expect(s([air])).toBe("cant,ruled,cant,cant"); expect(s([soil])).toBe("ruled,cant,cant,cant"); expect(s([water])).toBe("cant,cant,cant,cant"); expect(s([air, water])).toBe("cant,ruled,cant,cant");
    expect(s([air, water, soil])).toBe("ruled,ruled,supported,cant"); expect(s([soil, air, water])).toBe("ruled,ruled,supported,cant");
    const both = run({ co2B: 0, light: false }), v = M.verdicts([both]); expect(s([both])).toBe("cant,cant,cant,cant"); expect(v.mixed).toEqual([0]); expect(M.changesOf(both)).toEqual(["co2", "light"]);        // two things gone: no telling which
    expect(s([run({ light: false })])).toBe("cant,cant,cant,cant"); expect(s([both, run({ light: false })])).toBe("cant,cant,cant,cant"); expect(s([run({ co2B: 0, root: "dry" })])).toBe("cant,cant,cant,cant");
    expect(s([run({ co2B: 0, root: "minerals" })])).toBe("cant,cant,cant,cant"); expect(s([run({ co2B: 0, root: "minerals" }), soil])).toBe("ruled,ruled,cant,cant");        // but two B plants that differ only in CO₂ are a fair test
    expect(s([run({ co2B: 200, root: "minerals" })])).toBe("ruled,cant,cant,cant");                                     // two changes, yet it grew well with no soil at all
    expect(s([run({ root: "plain" })])).toBe("cant,cant,cant,cant");
    expect(M.verdicts([air]).air.missing).toMatchObject({ co2B: 100, root: "dry" }); expect(M.verdicts([air, water]).air.missing).toMatchObject({ root: "minerals" }); expect(M.verdicts([]).water.missing).toMatchObject({ co2B: 0, root: "soil", light: true });
    expect(s([air, water, soil].map((r) => r).concat(run({ days: 7 })))).toBe("ruled,ruled,supported,cant"); expect(s([run({ co2B: 0, days: 7 }), run({ root: "dry", days: 7 }), run({ root: "minerals", days: 7 })])).toBe("ruled,ruled,supported,cant");
  });

  it("is light enough for 20 steps a second", () => {
    const each = (n: number, f: () => void) => { for (let i = 0; i < 20; i++) f(); const t = Date.now(); for (let i = 0; i < n; i++) f(); return (Date.now() - t) / n; };
    const pr = { ...room, leaf: 30 }, R = M.roomStart(pr); expect(each(300, () => M.roomStep(R, pr, 0.06))).toBeLessThan(2);
    for (const o of [{}, { x2: 70, bright: 100 }, { rainbow: true }] as P[]) { const p = { ...spot, ...o }, B = M.bactStart(p); expect(each(300, () => M.bactStep(B, p, 0.05))).toBeLessThan(2); }
    const pf = { ...fair, co2B: 70 }, F = M.fairStart(pf); expect(each(300, () => M.fairStep(F, pf, 0.07))).toBeLessThan(2);
    expect(each(200, () => { M.willowAt(tree, 3.3); M.leafNow(inside); M.roomAnswer(room); M.fairAnswer(fair); M.spotAnswer(spot); })).toBeLessThan(2);
  });
});
