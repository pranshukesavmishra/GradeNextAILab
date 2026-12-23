import { describe, expect, it } from "vitest";
import { engine } from "./engine";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Fn = (...a: any[]) => any;

describe("8F-1 The Mutation Lab — the model", () => {
  const M = engine.InsightLab.models["g8f-mutations"] as unknown as Record<string, Fn> & {
    GENE: { cds: string; protein: string }; GENOME: Record<string, number>; BACTERIA: Record<string, number>;
  };

  it("holds the published haemoglobin beta gene: 444 letters that spell the 147 beads of NP_000509", () => {
    expect(M.GENE.cds.length).toBe(444);
    expect(M.GENE.protein.length).toBe(147);
    expect(M.GENE.protein).toBe(
      "MVHLTPEEKSAVTALWGKVNVDEVGGEALGRLLVVYPWTQRFFESFGDLSTPDAVMGNPKVKAHGKKVLGAFSDGLAHLDNLKGTFATLSELHCDKLHVDPENFRLLGNVLVCVLAHHFGKEFTPPVQAAYQKVVAGVANALAHKYH",
    );
  });

  it("sorts every one of the 1,332 one-letter swaps: 325 leave the chain the same, 34 stop it early", () => {
    const s = M.survey();
    expect(s.total).toBe(1332);
    expect(s.counts.silent).toBe(325);
    expect(s.counts.missense).toBe(957);
    expect(s.counts.nonsense).toBe(34);
    expect(s.counts.startLost).toBe(9);
    expect(s.counts.stopLost).toBe(7);
    expect(s.shares.silent).toBeCloseTo(0.244, 2);
  });

  it("reproduces five documented changes to this gene", () => {
    const e = (p: Record<string, unknown>) => M.edit({ kind: "swap", pos: 20, base: "T", nOut: 1, ...p });
    expect(e({})).toMatchObject({ cls: "one", first: 6, n: 147 });            // Hb S: bead 7, glutamic acid → valine
    expect(e({ pos: 9, base: "C" })).toMatchObject({ cls: "same", n: 147 });   // a silent change healthy people carry
    expect(e({ pos: 118, base: "T" })).toMatchObject({ cls: "early", n: 39 }); // codon 39 nonsense, beta-zero thalassaemia
    expect(e({ kind: "out", pos: 20, nOut: 1 })).toMatchObject({ cls: "after", n: 18 });   // codon 6 −A
    expect(e({ kind: "out", pos: 19, nOut: 3 })).toMatchObject({ cls: "short", n: 146 });  // one whole bead out, frame kept
  });

  it("gives the measured sickling curves (Henry 2020): T + T bends, one copy hardly ever", () => {
    expect(M.sickled(0, "SS", "slow")).toBeCloseTo(0.677, 2);
    expect(M.sickled(50, "SS", "equilibrium")).toBeCloseTo(0.797, 2);
    expect(M.sickled(0, "AS", "slow")).toBeLessThan(0.03);
    expect(M.sickled(0, "AA", "slow")).toBe(0);
    expect(M.oxygenSaturation(28.5)).toBeCloseTo(0.5, 2);          // p50 = 28.5 torr
  });

  it("protects a carrier against severe malaria by about 90 %, as the Kenyan cohorts found", () => {
    expect(M.malariaProtection("AS", "severe").protection).toBeCloseTo(0.9, 2);
    expect(M.malariaProtection("AA", "severe").protection).toBe(0);
    const aa = M.parasiteGrowth({ oxygenPercent: 3, genotype: "AA", cycles: 2, startPer1000: 5 }).infectedPer1000;
    const as = M.parasiteGrowth({ oxygenPercent: 3, genotype: "AS", cycles: 2, startPer1000: 5 }).infectedPer1000;
    expect(as).toBeLessThan(aa / 5);
  });

  it("drops a newborn's own 60–80 new letters on a genome that is 1.2 % protein-coding", () => {
    expect(M.GENOME.bases).toBe(3055000000);
    expect(M.GENOME.codingExonShare).toBeCloseTo(0.012, 3);
    expect(M.deNovoMean(30, 28)).toBeGreaterThan(60);
    expect(M.deNovoMean(30, 28)).toBeLessThan(80);
    expect(M.deNovoMean(55, 53)).toBeGreaterThan(M.deNovoMean(20, 18) + 40);   // an older father, more new letters
    const b = M.newborn("baby:5:30", 30, 28);
    expect(b.counts.coding + b.counts.control + b.counts.neither).toBe(b.n);   // every letter is accounted for
    expect(b.counts.coding).toBeLessThan(b.n * 0.1);
  });

  it("prints the Lederbergs' result: colonies in the same places on every plate, and none without copying mistakes", () => {
    const r = M.replicaPlate("plate:5", { cultureCells: 3.2e9, plates: 3 });
    expect(r.spotsOnEveryPlate).toBeGreaterThan(0);
    expect(r.spotsPerPlate.every((v: number) => v > 0)).toBe(true);
    expect(M.replicaPlate("plate:5", { cultureCells: 3.2e9, plates: 3, rate: 0 }).spotsPerPlate)
      .toEqual([0, 0, 0]);
    const chance = M.luriaDelbruck("ld:3", { mode: "chance" });
    const induced = M.luriaDelbruck("ld:3", { mode: "induced" });
    expect(chance.ratio).toBeGreaterThan(5);                                   // mutations by chance: a few cultures hold jackpots
    expect(induced.ratio).toBeLessThan(3);                                     // caused by the drug: variance ≈ mean
    expect(chance.rateFromP0).toBeGreaterThan(1e-10);
    expect(chance.rateFromP0).toBeLessThan(1e-8);
  });

  it("finds the milk letter: two places fit one family, one place fits 236 people", () => {
    const t = M.tracePanel(5);
    expect(t.people.length).toBe(12);
    expect(t.fitting).toEqual([0, 1]);                                          // −13910 and its neighbour −22018
    expect(t.places[0]).toContain("-13910");
    expect(t.withPeople(236).fitting).toBe(1);
    expect(M.digestsMilk("CC", 30)).toBe(false);
    expect(M.digestsMilk("CT", 30)).toBe(true);                                 // one T is enough
  });
});
