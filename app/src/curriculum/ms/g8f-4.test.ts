import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { engine } from "./engine";

vi.setConfig({ testTimeout: 40000 });                                  // whole islands are run here, many times: slow on a busy machine

type P = Record<string, unknown>;
type Bird = { id: number; depth: number; sex: string; from: [number, number] | null };
type Bench = { gen: number; n: number; spread: number; seed: number; nextId: number; birds: Bird[] };
type Gen = {
  birds: (Bird & { lives: boolean; mate: number | null; chance: number })[]; young: Bird[]; left: number; pairs: number; avgAll: number | null; avgBred: number | null; avgYoung: number | null; expected: number | null; moved: number | null;
  luck: number; bar: number; says: string | null; byLuck: boolean; links: { differ: boolean; matters: boolean; like: boolean }; ended: string | null; fewer: boolean; next: Bench;
};
type Isle = {
  month: number; when: string; rain: number; green: number; soft: number; hard: number; seeds: number; sizeHard: number; hardness: number; n: number; left: number; young: number; avg: number | null; avgLeft: number | null; avgYoung: number | null; startAvg: number;
  birds: { id: number; depth: number; sex: string; alive: boolean; gone: number | null; born: number | null; from: number[] | null }[];
};
type Catch = { beaks: { id: number; depth: number; mm: number }[]; n: number; mean: number | null; spread: number; min: number | null; max: number | null; miss: number | null };
type Moth = { id: number; kind: string; x: number; y: number; eaten: boolean };
type Wood = { year: number; n: number; moths: Moth[]; share?: number | null; exact?: number | null; says?: string | null; ended?: string | null };
type Count = { pale: number; dark: number; n: number; share: number | null };
type Rod = { id: number; depth: number; from: number; to: number; alive: boolean; hatched: number | null; origin: string; bred: boolean; bredIn: number[] };
type Avg = { mean: number | null; n: number; spread: number };
type Land = { id: number; name: string; cause: string; graph: number[]; ringed: number[]; birds: { depth: number; ring: string | null }[]; n: number };
type Recatch = { n: number; left: number; ringed: number; avgRinged: number; avgBefore: number | null; changed: number | null; tooFew: boolean };
type Swap = { n: number; young: { depth: number; laidBy: number; fedBy: number; borrowed: boolean }[]; toLaid: number | null; tooFew: boolean; says: string; gain: number | null; grewMore: boolean | null };
type Verdict = { may: string | null; ruledOut: string[]; needs: { test: string; say: string }[]; missing: string | null; tooFew: boolean; say: string };

interface Model {
  DATA: {
    drought: { when: string; month: number; birds: number | null; seeds: number | null; hardness: number | null }[]; ringed: { month: number; n: number; depth: number }[]; rain: Record<string, number>; spread: number;
    catches: Record<string, { n: number; mean: number }>; selection: Record<string, number>; likeness: { slope: number }; moths: { years: { year: number; darkWild: number; pale?: number; dark?: number; paleEaten?: number; darkEaten?: number }[]; all: Record<string, number> };
  };
  USUAL: number; force: (d: number) => number; needs: (h: number) => number; gaugeOpens: (d: number, h: number, m: number) => number;
  bench: { start: (p: P) => Bench; next: (s: Bench, p: P) => Gen };
  island: { END: number; label: (m: number) => string; start: (p: P) => Isle; step: (s: Isle, m: number) => Isle; ten: (d: number) => { opened: number; got: boolean[] }; tries: (d: number, h: number) => { needs: number; gives: number; opens: boolean }; catch: (s: Isle, n: number, seed: number, p?: P) => Catch; young: (s: Isle) => { n: number; mean: number | null }; says: (s: Isle) => string | null };
  moth: {
    N: number; CAMBRIDGE: number; start: (p: P) => Wood; seen: (k: string, soot: number) => number; birdHunt: (s: Wood, soot: number | null, n: number, seed: number) => { eaten: number[]; tray: Count }; eat: (s: Wood, ids: number[]) => Count; left: (s: Wood) => Count; next: (p: P) => Wood;
    expect: (p: P) => { share: number | null; paleEaten: number; darkEaten: number };
  };
  rods: { YEARS: number[]; there: (b: Rod, y: number) => boolean; begin: (p: P) => P; advance: (j: P, m: number) => Rod[] | null; build: (p: P) => Rod[]; average: (b: Rod[], y: number, who?: string | number[]) => Avg; measure: (b: Rod, y: number, e: number, seed: number) => { caught: boolean; mm: number | null; why: string | null } };
  isles: {
    CAUSES: string[]; deal: (seed: number) => Land[]; recatch: (i: Land, n: number, seed: number) => Recatch; swapEggs: (i: Land, n: number, seed: number) => Swap; sift: (i: Land) => { soft: number; hard: number; rain: number[]; food: string }; newcomers: (i: Land, n: number, seed: number) => { n: number; unringed: number; tooFew: boolean };
    runOn: (i: Land, y: number) => { year: number; mean: number }[]; judge: (e: P) => Verdict; check: (i: Land, pin: string) => boolean; eggRule: (i: Land) => string;
  };
}

/** The registered lab's own model; until the lab is registered, the same file read straight from smartlab/. */
function loadModel<T>(id: string, file: string, name: string): T {
  const reg = engine.InsightLab.models[id] as unknown as T | undefined;
  if (reg) return reg;
  const ctx: Record<string, unknown> = {}; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(readFileSync(fileURLToPath(new URL("../../../../smartlab/" + file, import.meta.url)), "utf8"), ctx, { filename: file });
  return ctx[name] as T;
}
const M = loadModel<Model>("g8f-selection", "sims-g8f-14.js", "G8F_M4");
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
const seeds = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
/** Every number anywhere inside a result is a real, finite one; keys named here may be below zero. */
function sound(x: unknown, path = "", below = /moved|expected|changed|turn|toLaid|gain|born|month|carry/): void {
  if (typeof x === "number") { if (!Number.isFinite(x)) throw new Error("not a number at " + path); if (x < 0 && !below.test(path)) throw new Error("below zero at " + path + ": " + x); return; }
  if (Array.isArray(x)) x.forEach((v, i) => sound(v, path + "[" + i + "]", below)); else if (x && typeof x === "object") Object.entries(x).forEach(([k, v]) => sound(v, path + "." + k, below));
}

describe("8F-4 Natural Selection — the models", () => {
  it("ships no page code and no chance of its own", () => {
    const src = readFileSync(fileURLToPath(new URL("../../../../smartlab/sims-g8f-14.js", import.meta.url)), "utf8");
    expect(src).not.toMatch(/Math\.random|\bDate\b|document\.|THREE|console\./);
  });

  describe("0 one rule for beaks and seeds", () => {
    it("gives the push of the published line: hardest seed preferred, ln kgf = 3.0 ln mm - 5.3 (Schluter & Grant 1984, fig. 2)", () => {
      for (const [mm, ln] of [[10.18, 1.66], [6.7, 0.41], [15, 2.82]]) expect(Math.log(M.force(mm) / 9.80665)).toBeCloseTo(ln, 1);     // the medium finches of the paper sit near ln 2.32, 1.7
      expect(M.needs(0)).toBeCloseTo(10, 5); expect(M.needs(1)).toBeCloseTo(74.3, 5);
    });
    it("one beak opens a seed exactly when it can give the push; a deeper beak never opens fewer", () => {
      for (let h = 0; h <= 1.001; h += 0.05) { let was = false; for (let d = 5; d <= 14; d += 0.1) { const t = M.island.tries(d, h); expect(t.opens).toBe(t.gives >= t.needs); expect(was && !t.opens).toBe(false); was = t.opens; } }
      expect(M.island.tries(9.42, 0.2).opens).toBe(true); expect(M.island.tries(9.42, 0.7).opens).toBe(false); expect(M.island.tries(11, 0.7).opens).toBe(true);
    });
    it("hard seeds suit deep beaks, very soft ones shallow beaks, and with matter 0 every beak is alike", () => {
      expect(M.gaugeOpens(11, 0.7, 1)).toBeGreaterThan(5 * M.gaugeOpens(8.4, 0.7, 1)); expect(M.gaugeOpens(8.4, 0, 1)).toBeGreaterThan(2 * M.gaugeOpens(10.4, 0, 1));
      for (const h of [0, 0.3, 1]) expect(M.gaugeOpens(7, h, 0)).toBe(M.gaugeOpens(12, h, 0));
      for (const d of [-5, 0, 6, 9.42, 40, NaN]) for (const h of [-1, 0, 0.5, 1, 9]) for (const m of [0, 0.5, 1]) { const g = M.gaugeOpens(d, h, m); expect(g).toBeGreaterThanOrEqual(0); expect(g).toBeLessThanOrEqual(1); }
    });
  });

  describe("1 bench", () => {
    const go = (o: P, p: P) => M.bench.next(M.bench.start(o), p);
    const usual = { hardness: 0.7, matter: 1, likeness: 0.72 };
    it("needs all three links: take one away and the average stays, however many birds are lost", () => {
      for (const seed of seeds(60)) {
        const all = go({ n: 200, spread: 1, seed }, usual); expect(all.says).toBe("deeper"); expect(all.moved).toBeGreaterThan(0.3); expect(all.links).toEqual({ differ: true, matters: true, like: true });
        const like = go({ n: 200, spread: 1, seed }, { ...usual, likeness: 0 }); expect(like.links.like).toBe(false); expect(Math.abs(like.moved!)).toBeLessThan(1e-9); expect(like.left).toBeLessThan(90); expect(like.avgBred! - like.avgAll!).toBeGreaterThan(0.3);
        const same = go({ n: 200, spread: 0, seed }, usual); expect(same.links.differ).toBe(false); expect(Math.abs(same.moved!)).toBeLessThan(1e-9);
        const none = go({ n: 200, spread: 1, seed }, { ...usual, matter: 0 }); expect(none.links.matters).toBe(false); expect(none.says).toBe("same"); expect(Math.abs(none.moved!)).toBeLessThan(5 * none.luck);
      }
    });
    it("can answer deeper, shallower and the same at settings a student can reach", () => {
      const tally = (p: P) => seeds(40).map((seed) => go({ n: 200, spread: 1, seed }, p).says);
      expect(tally(usual).every((s) => s === "deeper")).toBe(true); expect(tally({ ...usual, hardness: 0 }).filter((s) => s === "shallower").length).toBeGreaterThan(32); expect(tally({ ...usual, likeness: 0 }).every((s) => s === "same")).toBe(true);
    });
    it("moves by likeness x (average that bred - average of all); the sheet's sum 9.4, 9.9, 0.7 gives 9.75", () => {
      expect(9.4 + 0.7 * (9.9 - 9.4)).toBeCloseTo(9.75, 5);
      for (const seed of seeds(30)) for (const likeness of [0, 0.3, 0.72, 1]) { const g = go({ n: 200, spread: 1, seed }, { ...usual, likeness }); expect(Math.abs(g.moved! - likeness * (g.avgBred! - g.avgAll!))).toBeLessThan(0.05); }
    });
    it("the Grants' own check: selection +0.63 of a spread and likeness 0.72 move the island's beak by about 4 % (Grant 1992)", () => {
      const step = M.DATA.selection["1976-77"] * M.DATA.likeness.slope * M.DATA.spread; expect(step / M.USUAL).toBeGreaterThan(0.035); expect(step / M.USUAL).toBeLessThan(0.045);
    });
    it("tells honest luck: with matter 0 the averages scatter by the luck it states, more with few birds", () => {
      for (const n of [200, 60]) { const r = seeds(300).map((seed) => go({ n, spread: 1, seed }, { ...usual, matter: 0 })).filter((g) => g.moved !== null), sd = Math.sqrt(mean(r.map((g) => g.moved! ** 2))), said = mean(r.map((g) => g.luck)); expect(sd / said).toBeGreaterThan(0.8); expect(sd / said).toBeLessThan(1.25); }
      const few = mean(seeds(100).map((seed) => go({ n: 20, spread: 1, seed }, usual).luck)), many = mean(seeds(100).map((seed) => go({ n: 200, spread: 1, seed }, usual).luck)); expect(few).toBeGreaterThan(2.5 * many);
    });
    it("keeps the count, the parents and the family tree true for ten generations", () => {
      let s = M.bench.start({ n: 200, spread: 1, seed: 7 }); const ids = new Set<number>();
      for (let k = 0; k < 10; k++) {
        const g = M.bench.next(s, usual), by = new Map(g.birds.map((b) => [b.id, b])); expect(g.birds.map((b) => b.id)).toEqual(s.birds.map((b) => b.id)); expect(g.young.length).toBe(200); expect(g.ended).toBeNull();
        g.birds.forEach((b) => { expect(ids.has(b.id)).toBe(false); ids.add(b.id); if (b.mate !== null) { const m = by.get(b.mate)!; expect(m.mate).toBe(b.id); expect(m.sex).not.toBe(b.sex); expect(b.lives && m.lives).toBe(true); } });
        g.young.forEach((y) => { const [a, c] = y.from!; expect(by.get(a)!.mate).toBe(c); }); sound(g); s = g.next;
      }
      expect(mean(s.birds.map((b) => b.depth))).toBeGreaterThan(11);
    });
    it("holds at every end: nobody, one bird, all alike, one sex, gauge at both stops", () => {
      for (const n of [0, 1, 2, 3, 20, 200]) for (const spread of [0, 1.5]) for (const hardness of [0, 1]) for (const matter of [0, 1]) for (const likeness of [0, 1]) for (const seed of [1, 2, 3]) {
        let s = M.bench.start({ n, spread, seed }); for (let k = 0; k < 4; k++) { const g = M.bench.next(s, { hardness, matter, likeness }); sound(g); expect(g.young.length).toBeLessThanOrEqual(Math.min(n, g.pairs * 20)); if (!g.pairs) { expect(g.ended).not.toBeNull(); expect(g.says).toBeNull(); expect(g.next.birds.length).toBe(0); } s = g.next; }
      }
      const s = M.bench.start({ n: 50, spread: 1, seed: 1 }); s.birds.forEach((b) => { b.sex = "m"; }); const g = M.bench.next(s, { hardness: 0.2, matter: 1, likeness: 0.7 }); expect(g.left).toBeGreaterThan(20); expect(g.ended).toBe("no pair left");
      expect(M.bench.next(M.bench.start({ n: 100, seed: 5 }), usual)).toEqual(M.bench.next(M.bench.start({ n: 100, seed: 5 }), usual));
    });
  });

  describe("2 island", () => {
    const run = (rain: number, seed: number, to: number) => { const s = M.island.start({ rain, seed }); return M.island.step(s, to); };
    it("lives through the drought as the Grants counted it: 1,200 birds, 180 left, the seeds, the hardness (their data file 04-05)", () => {
      const n: number[][] = [], T: number[][] = [], H: number[][] = [], marks = M.DATA.drought.filter((d) => d.month > 0 && d.month <= 24);
      for (const seed of seeds(12)) { const s = M.island.start({ rain: 24, seed }); expect(s.n).toBe(1200); expect(s.seeds).toBeCloseTo(12.5, 5); expect(s.sizeHard).toBeCloseTo(3.8, 5); marks.forEach((m, i) => { M.island.step(s, m.month - s.month); (n[i] ??= []).push(s.n); (T[i] ??= []).push(s.seeds); (H[i] ??= []).push(s.sizeHard); }); }
      const miss = [2, 1.5, 1.5, 0.6, 0.6, 0.9], slack = [0.12, 0.12, 0.12, 0.06, 1, 0.1];                                                     // miss: the file's own standard errors of the seeds
      marks.forEach((m, i) => { if (m.birds) expect(Math.abs(mean(n[i]) / m.birds - 1)).toBeLessThan(slack[i]); expect(Math.abs(mean(T[i]) - m.seeds!)).toBeLessThan(2.4 * miss[i]); expect(Math.abs(mean(H[i]) - m.hardness!)).toBeLessThan(0.55); });
      n[3].forEach((x) => { expect(x).toBeGreaterThan(160); expect(x).toBeLessThan(200); });                                                    // 180, give or take 20
    });
    it("moves the average of the birds that were left as the ringed birds moved: 9.42, 9.93 and 10.03 mm (file 04-06); 0.60 to 0.63 of a spread", () => {
      const s18: number[] = [], s24: number[] = [], young: number[] = [];
      for (const seed of seeds(12)) { const s = run(24, seed, 18); expect(s.avgLeft!).toBeGreaterThan(9.85); expect(s.avgLeft!).toBeLessThan(10.02); s18.push(s.avgLeft!); M.island.step(s, 6); s24.push(s.avgLeft!); young.push(M.island.young(s).mean!); }
      expect(Math.abs(mean(s18) - 9.929)).toBeLessThan(0.04); expect(Math.abs(mean(s24) - 10.025)).toBeLessThan(0.05);
      const pull = (mean(s18) - 9.42) / M.DATA.spread; expect(pull).toBeGreaterThan(0.58); expect(pull).toBeLessThan(0.67);
      const kept = (mean(young) - 9.42) / 9.42; expect(kept).toBeGreaterThan(0.035); expect(kept).toBeLessThan(0.055);                       // the next generation: about 4 % deeper (Grant 1992)
      expect(mean(young)).toBeLessThan(mean(s24) - 0.1);                                                                                         // young a little less deep than the birds that were left
    });
    it("with the rain of 1976 or 1978 the average moves by less than 0.1 mm; great rains favour smaller beaks", () => {
      for (const seed of seeds(12)) {
        for (const rain of [135, 137]) { const s = run(rain, seed, 24); expect(Math.abs(s.avg! - 9.42)).toBeLessThan(0.1); expect(Math.abs(s.avgLeft! - 9.42)).toBeLessThan(0.1); expect(M.island.says(s)).toBe("same"); expect(s.n).toBeGreaterThan(900); expect(s.n).toBeLessThan(1700); }
        const wet = run(1359, seed, 24); expect(M.island.says(wet)).toBe("shallower"); expect(M.island.says(run(24, seed, 24))).toBe("deeper");
      }
    });
    it("after great rains the pull is near the published -0.16 of a spread, with about 64 % lost (1984-86; Grant 1992)", () => {
      const a: number[] = [], lost: number[] = []; for (const seed of seeds(8)) { const s = run(1359, seed, 9), n = s.left, d = s.avgLeft!; M.island.step(s, 14); a.push((s.avgLeft! - d) / M.DATA.spread); lost.push(1 - s.left / n); }
      expect(mean(lost)).toBeGreaterThan(0.55); expect(mean(lost)).toBeLessThan(0.75); expect(mean(a)).toBeLessThan(-0.1); expect(mean(a)).toBeGreaterThan(-0.26);
    });
    it("nothing grows on a living bird, and nobody comes back", () => {
      const s = M.island.start({ rain: 24, seed: 3 }), d = s.birds.map((b) => b.depth); const gone = new Map<number, number>();
      for (let m = 0; m < 31; m++) { M.island.step(s, 1); s.birds.forEach((b, i) => { if (i < 1200) expect(b.depth).toBe(d[i]); if (gone.has(b.id)) { expect(b.alive).toBe(false); expect(b.gone).toBe(gone.get(b.id)); } else if (!b.alive) gone.set(b.id, b.gone!); if (b.from) b.from.forEach((p) => expect(s.birds[p]).toBeDefined()); }); expect(s.n).toBe(s.birds.filter((b) => b.alive).length); }
      const at18 = run(24, 3, 18); expect(at18.young).toBe(0);                                                                                   // in 1977 almost nothing hatched
    });
    it("gives the same run in one step, in months or in shreds, and stops at January 1979", () => {
      const a = run(24, 9, 24), b = M.island.start({ rain: 24, seed: 9 }); for (let i = 0; i < 240; i++) M.island.step(b, 0.1); expect(b.n).toBe(a.n); expect(b.avg).toBeCloseTo(a.avg!, 9); expect(b.seeds).toBeCloseTo(a.seeds, 9);
      M.island.step(a, 500); expect(a.month).toBe(M.island.END); expect(a.when).toBe("January 1979"); expect(M.island.label(0)).toBe("June 1976"); expect(M.island.label(18)).toBe("December 1977");
    });
    it("counts the rain and the green: 24 mm by June 1977, brown by December, green again in March 1978", () => {
      const s = run(24, 1, 12); expect(s.rain).toBeCloseTo(24, 5); M.island.step(s, 6); expect(s.green).toBeLessThan(0.1); expect(run(135, 1, 9).green).toBeGreaterThan(0.7); M.island.step(s, 3); expect(s.green).toBeGreaterThan(0.7); expect(s.rain).toBeCloseTo(68.5, 5); M.island.step(s, 3); expect(s.rain).toBeCloseTo(137, 5);
    });
    it("holds at every rain from none to 3,000 mm, and never passes 2,200 birds", () => {
      for (const rain of [0, 10, 24, 60, 135, 500, 1359, 3000, NaN, -5]) { const s = M.island.start({ rain, seed: 2 }); let was = s.month; while (s.month < 31) { M.island.step(s, 1); expect(s.month).toBeGreaterThan(was); was = s.month; expect(s.n).toBeLessThan(2200); expect(s.n).toBeGreaterThan(50); expect(s.green).toBeLessThanOrEqual(1); } sound(s); }
      const dry = seeds(8).map((seed) => run(0, seed, 18).n); expect(mean(dry)).toBeLessThan(mean(seeds(8).map((seed) => run(24, seed, 18).n)));
    });
    it("catches living birds only; ten birds miss by a few tenths, 89 by about 0.09 mm", () => {
      const s = run(24, 4, 18), true18 = s.avg!, off = (n: number) => Math.sqrt(mean(seeds(200).map((k) => (M.island.catch(s, n, k).mean! - true18) ** 2)));
      expect(off(10)).toBeGreaterThan(0.18); expect(off(10)).toBeLessThan(0.33); expect(off(89)).toBeLessThan(0.1);
      const c = M.island.catch(s, 89, 1); expect(c.beaks.every((b) => s.birds[b.id].alive && Math.abs(b.mm - b.depth) <= 0.1501)).toBe(true); expect(new Set(c.beaks.map((b) => b.id)).size).toBe(89);
      const big = M.island.catch(M.island.start({ rain: 24, seed: 4 }), 89, 1); expect(big.miss).toBeGreaterThan(0.07); expect(big.miss).toBeLessThan(0.11);
      expect(M.island.catch(s, 1e5, 1).n).toBe(s.n); sound(M.island.catch(s, 0, 1)); expect(M.island.catch(s, 0, 1).mean).toBeNull(); sound(M.island.catch(s, 1, 1));
    });
    it("keeps the published record itself: two catches 0.67 mm apart, 640 ringed and 97 left, 15 %", () => {
      expect(M.DATA.catches[1978].mean - M.DATA.catches[1976].mean).toBeCloseTo(0.67, 5); expect(180 / 1200).toBeCloseTo(0.15, 5);
      expect(M.DATA.ringed[4].n / M.DATA.ringed[0].n).toBeCloseTo(0.15, 2); expect(M.DATA.rain[1977]).toBe(24); expect(M.DATA.rain[1983]).toBe(1359);
    });
  });

  describe("3 moths", () => {
    const years = M.DATA.moths.years;
    it("adds up as the paper's table does: 4,864 let out, 963 of 4,522 pale and 100 of 342 dark taken (Cook and others 2012, table 2)", () => {
      const sum = (k: "pale" | "dark" | "paleEaten" | "darkEaten") => years.reduce((a, y) => a + (y[k] ?? 0), 0); expect([sum("pale"), sum("paleEaten"), sum("dark"), sum("darkEaten")]).toEqual([4522, 963, 342, 100]); expect(sum("pale") + sum("dark")).toBe(4864);
      expect(963 / 4522).toBeCloseTo(0.213, 3); expect(100 / 342).toBeCloseTo(0.292, 3); expect(years[0].darkWild).toBe(0.12); expect(years[6].darkWild).toBe(0.01);
    });
    it("on lichen leaves 64 % of pale and 43 % of dark moths, as after 48 hours in the field (Walton & Stevens 2018)", () => {
      const e = M.moth.expect({ share: 0.5, soot: 0, eaten: 1 - (0.64 + 0.43) / 2 }); expect(1 - e.paleEaten).toBeCloseTo(0.64, 1); expect(1 - e.darkEaten).toBeCloseTo(0.43, 1);
    });
    it("near Cambridge takes 21 % of pale and 29 % of dark, and six such years bring 12 % down to about 1 %", () => {
      const e = M.moth.expect({ share: 342 / 4864, soot: M.moth.CAMBRIDGE, eaten: 1063 / 4864 }); expect(e.paleEaten).toBeCloseTo(0.213, 2); expect(e.darkEaten).toBeCloseTo(0.292, 1);
      let share = 0.12; for (let y = 0; y < 6; y++) share = M.moth.expect({ share, soot: M.moth.CAMBRIDGE, eaten: 0.63 }).share!; expect(share).toBeGreaterThan(0.005); expect(share).toBeLessThan(0.02);          // 0.63 a year is our estimate
    });
    it("hides the pale moth on lichen and the dark one on bare bark, with a bark between where both are alike", () => {
      expect(M.moth.seen("dark", 0) / M.moth.seen("pale", 0)).toBeCloseTo(1.89, 1); expect(M.moth.seen("pale", 1)).toBeGreaterThan(1.5 * M.moth.seen("dark", 1)); expect(M.moth.seen("pale", 0.435)).toBeCloseTo(M.moth.seen("dark", 0.435), 2);
      for (const k of ["pale", "dark"]) for (let s = 0; s <= 1; s += 0.05) { expect(M.moth.seen(k, s)).toBeGreaterThan(0); expect(M.moth.seen(k, s)).toBeLessThanOrEqual(1); }
    });
    it("lets each answer be right, and eyes closed gives half and half", () => {
      const go = (soot: number | null, k: number) => { const says = seeds(120).map((seed) => { const w = M.moth.start({ share: 0.5, seed }); const left = M.moth.eat(w, M.moth.birdHunt(w, soot, k, seed).eaten); return M.moth.next({ paleLeft: left.pale, darkLeft: left.dark, eggsPale: 200, eggsDark: 200, seed }).says; }); return (x: string) => says.filter((s) => s === x).length / 120; };
      expect(go(0, 24)("pale")).toBeGreaterThan(0.65); expect(go(1, 24)("dark")).toBeGreaterThan(0.6); const shut = go(null, 12); expect(shut("half")).toBeGreaterThan(shut("pale")); expect(Math.abs(shut("pale") - shut("dark"))).toBeLessThan(0.15);
    });
    it("counts living and breeding: twice the life, a quarter of the eggs, and the pale ones win; no eggs, gone next year", () => {
      expect(M.moth.next({ paleLeft: 10, darkLeft: 20, eggsPale: 400, eggsDark: 100, seed: 1 })).toMatchObject({ says: "pale", exact: 1 / 3 });
      const none = M.moth.next({ paleLeft: 30, darkLeft: 5, eggsPale: 0, eggsDark: 100, seed: 1 }); expect(none.share).toBe(1); expect(none.moths.every((m) => m.kind === "dark")).toBe(true);
      const odd = seeds(4000).map((seed) => M.moth.next({ paleLeft: 39, darkLeft: 1, eggsPale: 200, eggsDark: 100, seed, n: 40 }).share!); expect(mean(odd)).toBeCloseTo(100 / 7900, 2);
    });
    it("holds at every end: no moths, nothing eaten, everything eaten, no eggs at all", () => {
      const w = M.moth.start({ share: 0.5, seed: 1 }); expect(w.moths.length).toBe(40); expect(M.moth.birdHunt(w, 0, 0, 1).eaten).toEqual([]); const all = M.moth.birdHunt(w, 0, 99, 1).eaten; expect(new Set(all).size).toBe(40); expect(M.moth.eat(w, all)).toEqual({ pale: 0, dark: 0, n: 0, share: null });
      for (const p of [{ paleLeft: 0, darkLeft: 0 }, { paleLeft: 9, darkLeft: 9, eggsPale: 0, eggsDark: 0 }]) { const n = M.moth.next({ ...p, seed: 1 }); sound(n); expect(n.moths).toEqual([]); expect(n.ended).toBe("no eggs"); expect(n.says).toBeNull(); }
      for (const share of [0, 1, 0.05, 0.95]) sound(M.moth.start({ share, seed: 2 })); expect(M.moth.start({ n: 0 }).moths).toEqual([]); sound(M.moth.expect({ share: 0.5, soot: 1, eaten: 1 })); sound(M.moth.expect({ share: 0, soot: 0, eaten: 0 }));
      w.moths.forEach((a, i) => w.moths.forEach((b, j) => { if (i < j) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.05); }));
    });
  });

  describe("4 rods", () => {
    const B = seeds(8).map((seed) => M.rods.build({ rain1977: 24, seed }));
    it("shows about 1,000 birds, 640 of them ringed in June 1976 (Grant 1992), and the drought as a wall", () => {
      B.forEach((b) => { expect(b.length).toBeGreaterThan(900); expect(b.length).toBeLessThan(1050); expect(M.rods.average(b, 1976, "all").n).toBe(640); const end = b.filter((r) => r.to >= 1976.5 && r.to < 1978); expect(end.length / 640).toBeGreaterThan(0.75); });
    });
    it("leans by what the ringed birds showed: 9.42 mm in 1976, 10.0 in 1978 for the grown ones (files 04-06 and 11-04: +0.5 to +0.6)", () => {
      const rise = B.map((b) => M.rods.average(b, 1978, "grown").mean! - M.rods.average(b, 1976, "all").mean!); expect(mean(rise)).toBeGreaterThan(0.48); expect(mean(rise)).toBeLessThan(0.68); B.forEach((b) => expect(M.rods.average(b, 1978, "all").mean! - M.rods.average(b, 1976, "all").mean!).toBeGreaterThan(0.3));
      seeds(5).forEach((seed) => { const b = M.rods.build({ rain1977: 135, seed }); expect(Math.abs(M.rods.average(b, 1978, "all").mean! - M.rods.average(b, 1976, "all").mean!)).toBeLessThan(0.12); });
    });
    it("keeps every rod level: a reading is never further off than the caliper's error", () => {
      const b = B[0].filter((r) => M.rods.there(r, 1976) && M.rods.there(r, 1978)); expect(b.length).toBeGreaterThan(30);
      b.forEach((r) => { for (const y of M.rods.YEARS) for (const e of [0, 0.1, 0.3]) { const m = M.rods.measure(r, y, e, 1); if (m.caught) expect(Math.abs(m.mm! - r.depth)).toBeLessThanOrEqual(e + 1e-9); } });
      const wild = b.flatMap((r) => [1976, 1977, 1978].map((y) => M.rods.measure(r, y, 0.3, 1).mm! - r.depth)); expect(Math.max(...wild)).toBeGreaterThan(0.25); expect(Math.min(...wild)).toBeLessThan(-0.25); expect(Math.abs(mean(wild))).toBeLessThan(0.04);
    });
    it("says so when a bird is not there, and never makes up a reading", () => {
      const lost = B[0].find((r) => r.to < 1977.9 && r.to > 1976.5)!, late = B[0].find((r) => r.hatched === 1978)!; expect(M.rods.measure(lost, 1978, 0.1, 1)).toEqual({ caught: false, mm: null, why: "not caught again" }); expect(M.rods.measure(late, 1976, 0.1, 1).why).toBe("not there yet"); expect(M.rods.average(B[0], 1978, [lost.id])).toEqual({ mean: null, n: 0, spread: 0 });
    });
    it("is the same built whole or in slices, for any rain", () => {
      const j = M.rods.begin({ rain1977: 24, seed: 1 }); let b: Rod[] | null = null, k = 0; while (!b && k++ < 99) b = M.rods.advance(j, 1); expect(k).toBe(31); expect(b).toEqual(B[0]);
      for (const rain1977 of [0, 135, 1359]) { const r = M.rods.build({ rain1977, seed: 3 }); expect(r.length).toBeLessThan(2500); r.forEach((x) => { expect(x.to).toBeGreaterThan(x.from); expect(x.depth).toBeGreaterThan(4); expect(x.to).toBeLessThanOrEqual(1979); }); sound(r); }
    });
  });

  describe("5 four islands", () => {
    const D = seeds(40).map((s) => M.isles.deal(s));
    const look = (i: Land, n: number, nests: number, seed: number) => ({ recatch: M.isles.recatch(i, n, seed), swap: M.isles.swapEggs(i, nests, seed), sift: M.isles.sift(i), newcomers: M.isles.newcomers(i, n, seed) });
    it("deals one of each cause, in changing order, all with the same rise from 9.4 to 9.9 mm", () => {
      const first = new Set<string>(); D.forEach((d) => { expect(d.map((i) => i.cause).sort()).toEqual([...M.isles.CAUSES].sort()); first.add(d[0].cause); d.forEach((i) => { expect(mean(i.ringed)).toBeCloseTo(9.4, 2); expect(mean(i.birds.map((b) => b.depth))).toBeCloseTo(9.9, 1); expect(i.graph).toEqual(d[0].graph); expect(i.n).toBe(i.birds.length); }); }); expect(first.size).toBe(4);
    });
    it("no grown bird's beak changes on any island", () => { D.forEach((d) => d.forEach((i) => expect(Math.abs(M.isles.recatch(i, 40, 1).changed!)).toBeLessThan(0.08))); });
    it("gives different evidence: every chick follows the parents that laid it, and only on the food island are all chicks deeper than their own parents", () => {
      const to: Record<string, number[]> = {}; D.forEach((d, s) => d.forEach((i) => (to[i.cause] ??= []).push(M.isles.swapEggs(i, 40, s).toLaid!)));
      for (const c of M.isles.CAUSES) { expect(mean(to[c])).toBeGreaterThan(0.6); expect(mean(to[c])).toBeLessThan(0.85); }
      D.forEach((d, s) => d.forEach((i) => { const w = M.isles.swapEggs(i, 40, s); expect(w.grewMore, i.cause + s).toBe(i.cause === "food"); if (i.cause === "food") expect(w.gain!).toBeGreaterThan(0.4); }));
      const isl = (c: string) => D[0].find((i) => i.cause === c)!; expect(M.isles.newcomers(isl("newcomers"), 40, 1).unringed).toBeGreaterThan(5); expect(M.isles.newcomers(isl("selection"), 40, 1).unringed).toBe(0); expect(M.isles.recatch(isl("luck"), 40, 1).left).toBe(6); expect(M.isles.sift(isl("selection")).food).toBe("hard");
    });
    it("run on at the old weather, food's gain falls away and selection's mostly stays", () => {
      const isl = (c: string) => M.isles.runOn(D[0].find((i) => i.cause === c)!, 3); expect(isl("food")[3].mean).toBeLessThan(9.5); expect(isl("selection")[3].mean).toBeGreaterThan(9.8); for (const c of M.isles.CAUSES) expect(isl(c)[0].mean).toBeCloseTo(9.9, 9); expect(M.isles.runOn(D[0][0], 0).length).toBe(1);
    });
    it("finds each cause from enough evidence, never pins a wrong one, and never rules out the true one", () => {
      const right: Record<string, number> = {}; D.forEach((d, s) => d.forEach((i) => { for (const [n, nests] of [[40, 40], [20, 20], [8, 4]]) { const v = M.isles.judge(look(i, n, nests, s + 1)); if (v.may) { expect(M.isles.check(i, v.may)).toBe(true); if (n === 40) right[i.cause] = (right[i.cause] ?? 0) + 1; } else expect(v.missing).toBeTruthy(); expect(v.ruledOut).not.toContain(i.cause); } }));
      for (const c of M.isles.CAUSES) expect(right[c]).toBeGreaterThan(34);
    });
    it("two nests are too few to say, and natural selection needs all three links", () => {
      const i = D[0].find((x) => x.cause === "selection")!; for (const s of seeds(30)) expect(M.isles.swapEggs(i, 2, s).says).toBe("too few to say");
      const e = look(i, 40, 40, 1); expect(M.isles.judge(e).may).toBe("selection"); expect(M.isles.judge({ recatch: e.recatch, sift: e.sift })).toMatchObject({ may: null, needs: [{ test: "swap" }, { test: "newcomers" }] }); expect(M.isles.judge({ swap: e.swap }).needs[0].test).toBe("recatch");
      expect(M.isles.judge({}).may).toBeNull(); expect(M.isles.judge({}).needs.length).toBe(3); expect(M.isles.judge({ sift: e.sift }).may).toBeNull();
    });
    it("holds at every end: no nests, one nest, no birds", () => { D[0].forEach((i) => { for (const n of [0, 1, 2, 3, 400]) { const e = look(i, n, n, 1); sound(e); sound(M.isles.judge(e)); sound(M.isles.runOn(i, n)); expect(e.swap.n).toBeLessThanOrEqual(40); } }); });
  });

  it("is quick: a month of the island, a generation, a hunt and a deal each well under one picture's time", () => {
    const time = (f: () => void) => { const t: number[] = []; for (let i = 0; i < 15; i++) { const a = performance.now(); f(); t.push(performance.now() - a); } return t.sort((x, y) => x - y)[3]; };
    const s = M.island.start({ rain: 1359, seed: 1 }); expect(time(() => M.island.step(s, 1))).toBeLessThan(8); const b = M.bench.start({ n: 200, spread: 1, seed: 1 }); expect(time(() => M.bench.next(b, { hardness: 0.7, matter: 1, likeness: 0.7 }))).toBeLessThan(8);
    expect(time(() => M.isles.deal(3))).toBeLessThan(8); expect(time(() => M.moth.start({ seed: 3 }))).toBeLessThan(8); expect(time(() => M.island.start({ rain: 24, seed: 1 }))).toBeLessThan(8);
  });
});

/* ---------------- the lab itself, played without a page ---------------- */
type State = { p: P; t: number } & Record<string, unknown>;
type Card = { ask: unknown; options: unknown; answer: unknown; done?: unknown; why: unknown };
interface Lab { id: string; params: P; presets: { name: string; params: P }[]; predict: Record<string, Card>; readouts: (s: State) => { label: string; value: unknown }[]; setup: (s: State) => void; step: (s: State, dt: number) => void; onDrag: (s: State, e: P) => void; problems: { measure: (s: State) => number; working: string }[]; plain: (s: State) => string; equation: (s: State) => string; eqNote: (s: State) => string }
const lab = engine.__REG.find((d) => d.id === "g8f-selection") as unknown as Lab;
const start = (over: P) => { const S = { p: { ...lab.params, ...over }, t: 0 } as State; lab.setup(S); return S; };
const run = (S: State, sec: number) => { for (let i = 0; i < sec / 0.05; i++) { lab.step(S, 0.05); S.t += 0.05; } };
const tap = (S: State, id: string) => { lab.onDrag(S, { id, phase: "start", x: 0, y: 0, dx: 0, dy: 0 }); lab.onDrag(S, { id, phase: "end", x: 0, y: 0, dx: 0, dy: 0 }); };
const of = (f: unknown, S: State): unknown => (typeof f === "function" ? (f as (s: State) => unknown)(S) : f);
const answer = (S: State) => String(of(lab.predict[String(S.p.setup)].answer, S));

describe("8F-4 Natural Selection — as a student plays it", () => {
  it("every “Try this” runs with real numbers, and its prediction has an answer on offer", () => {
    for (const q of lab.presets) {
      const S = start(q.params), c = lab.predict[String(S.p.setup)], ask0 = String(of(c.ask, S)); run(S, 36);
      if (S.p.setup === "populations") { S.p.yr = 1978; run(S, 6); } if (S.p.setup === "explain") { S.go5 = true; run(S, 6); }
      const opts = of(c.options, S) as { v: string; label: string }[]; expect(opts.map((o) => o.v), q.name).toContain(answer(S)); expect(new Set(opts.map((o) => o.label)).size).toBe(opts.length);
      expect(ask0 + String(of(c.why, S)), q.name).not.toMatch(/NaN|undefined|null/); if (S.p.who !== "you" || S.p.setup !== "differential") expect(Boolean(of(c.done, S)), q.name).toBe(true);
      for (const r of lab.readouts(S)) expect(String(r.value), q.name).not.toMatch(/NaN|undefined|Infinity/);
      for (const t of [lab.plain(S), lab.equation(S), lab.eqNote(S)]) expect(t.length).toBeGreaterThan(20);
    }
  }, 60000);
  it("headline sums: the verdict of the ruler agrees with its own readout, at every corner of the sliders", () => {
    for (const n of [20, 60, 200]) for (const gens of [1, 3, 6]) for (const hard of [0, 0.3, 0.7, 1]) for (const [matter, like, spread] of [[100, 0.7, 1], [0, 0.7, 1], [100, 0, 1], [100, 0.7, 0], [30, 1, 1.5]]) {
      const S = start({ n, gens, hard, matter, like, spread }); run(S, 40); const b = S.b1 as { marks: number[]; ended: string | null; gen: number; log: Gen[] }; if (b.ended) { expect(answer(S)).toBe("same"); continue; } expect(b.gen).toBe(gens);
      const d = b.marks[b.marks.length - 1] - b.marks[0], a = answer(S), w = [n, gens, hard, matter, like, spread].join(); if (a === "deeper") expect(d, w).toBeGreaterThan(0.05); if (a === "shallower") expect(d, w).toBeLessThan(-0.05); if (a === "same" && like > 0 && matter > 0 && spread > 0) expect(Math.abs(d), w).toBeLessThan(Math.max(0.05, 2.5 * Math.sqrt(b.log.reduce((q, g) => q + g.luck ** 2, 0))) + 1e-9); if (like === 0 || spread === 0) expect(Math.abs(d), w).toBeLessThan(0.05);
      expect(String(lab.readouts(S).find((r) => r.label === "Change in all")?.value)).toBe(Math.abs(d) < 0.005 ? "0.00" : (d > 0 ? "+" : "−") + Math.abs(d).toFixed(2));
    }
  }, 60000);
  it("the pointer visits the birds that are left before the young come, even when nothing is passed on", () => {
    const S = start({ like: 0 }); let far = 0; for (let i = 0; i < 280; i++) { run(S, 0.05); far = Math.max(far, (S.b1 as { show: number }).show); } expect(far).toBeGreaterThan(10); run(S, 3); expect((S.b1 as { show: number }).show).toBeCloseTo(9.42, 1);
  });
  it("one rule for hard seeds: a deeper beak opens more of the ten, the usual beak some, and both tabs use it", () => {
    const ten = (d: number) => M.island.ten(d).opened; expect(ten(8)).toBe(0); expect(ten(9.2)).toBeGreaterThan(1); expect(ten(9.2)).toBeLessThan(5); expect(ten(9.95)).toBeGreaterThan(ten(9.2)); expect(ten(11.5)).toBe(10);
  });
  it("one open link is enough to hold the average", () => {
    const go = (o: P) => { const S = start(o); run(S, 12); return answer(S); };
    expect(go({})).toBe("deeper"); expect(go({ spread: 0 })).toBe("same"); expect(go({ matter: 0 })).toBe("same"); expect(go({ like: 0 })).toBe("same");
  });
  it("the drought leaves about 200 birds and deeper beaks; the rain of 1976 does not; the great rain turns it round", () => {
    const go = (o: P) => { const S = start({ setup: "case", ...o }); run(S, 26); return answer(S); };
    expect(go({ q2: "left" })).toBe("few"); expect(go({})).toBe("deeper"); expect(go({ rain: 134 })).toBe("same"); expect(go({ rain: 1360 })).toBe("shallower");
  });
  it("the hidden kind can still lose when it leaves few young", () => {
    const S = start({ setup: "differential", who: "bird" }); run(S, 24); expect(answer(S)).toBe("pale"); const T = start({ setup: "differential", who: "bird", eggsP: 50 }); run(T, 24); expect(answer(T)).toBe("dark");
    const Z = start({ setup: "differential" }); run(Z, 1); const w = Z.w3 as { wood: Wood; tray: Moth[]; gone: P }; w.wood.moths.forEach((m) => { w.gone[m.id] = 1; w.tray.push(m); }); run(Z, 4); expect(answer(Z)).toBe("none"); expect(String(of(lab.predict.differential.why, Z))).toMatch(/no eggs/);
    const N = start({ setup: "differential", who: "none" }); run(N, 24); expect(answer(N)).toBe("half");
  });
  it("one bird keeps its beak through the drought while the average of all climbs", () => {
    const S = start({ setup: "populations", yr: 1978 }); run(S, 5); expect(answer(S)).toBe("same"); S.p.q4 = "all"; expect(answer(S)).toBe("more");
  });
  it("six days: each test costs one, a cause is proved only by evidence, and another island starts with its egg at home", () => {
    const S = start({ setup: "explain" }), X = () => S.x5 as { days: number; ev: Record<number, P>; isles: { cause: string }[] }; expect(X().days).toBe(6); const proved = () => String(lab.readouts(S).find((r) => r.label === "Causes shown")?.value);
    S.p.pin5 = X().isles[0].cause; run(S, 0.2); expect(proved()).toBe("0"); S.go5 = true; run(S, 5); expect(X().days).toBe(5); tap(S, "t5recatch"); tap(S, "t5sift"); tap(S, "t5newcomers"); tap(S, "t5newcomers"); expect(X().days).toBe(2); expect(proved()).toBe("1");
    S.p.isle = 2; run(S, 3); expect(X().days).toBe(2); expect(X().ev[2].swap).toBeUndefined(); expect(S.p.pin5).toBe("none");
  });
  it("the problems’ answers are the numbers in their working", () => {
    for (const q of lab.problems) { const v = q.measure(start({})); expect(q.working.replace(/[,\s]/g, ""), q.working).toContain(String(Math.round(v * 100) / 100)); }
  });
});
