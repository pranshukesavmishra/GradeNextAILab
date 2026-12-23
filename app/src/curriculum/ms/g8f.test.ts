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
    /* One run of twenty cultures is itself a draw from a very wide distribution — a single
       seed can land anywhere from 1.8 to 102 — so the claim is tested on the median of 25 runs. */
    const median = (mode: "chance" | "induced") =>
      Array.from({ length: 25 }, (_, k) => M.luriaDelbruck("ld:" + (k + 1), { mode }).ratio as number)
        .sort((a2, b2) => a2 - b2)[12];
    const chanceRatio = median("chance"), inducedRatio = median("induced");
    expect(chanceRatio).toBeGreaterThan(5);                                    // mutations by chance: a few cultures hold jackpots
    expect(inducedRatio).toBeLessThan(2);                                      // caused by the drug: variance ≈ mean
    expect(chanceRatio).toBeGreaterThan(inducedRatio * 4);
    const chance = M.luriaDelbruck("ld:3", { mode: "chance" });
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

describe("8F-2 The Fossil Record — the model", () => {
  const M = engine.InsightLab.models["g8f-fossils"] as unknown as Record<string, Fn> & {
    LAKE: Record<string, number | string>; UNITS: Array<Record<string, never>>; FINS: Array<Record<string, never>>;
    TRAY: Array<Record<string, never>>; WALK: Record<string, number>; SEARCH: Record<string, number | number[]>;
    TRACKS: Record<string, number>; pulledOn: string;
  };

  it("counts the Green River varves the way the published lamina counts do", () => {
    expect(M.LAKE.varveMm).toBeCloseTo(0.18, 2);                                // 300 mm / 1,661 laminae
    expect(M.LAKE.varveMmCentre).toBeCloseTo(0.08, 2);                          // 100 mm / 1,238 laminae
    expect(M.laminaePairs(18, 0.18)).toBe(100000);                             // the sheet's own arithmetic
    expect(M.LAKE.floatAboveC).toBe(16);                                        // Elder & Smith 1988
  });

  it("opens and shuts the four gates in order, and a warm lake loses the fish", () => {
    const cold = { part: "bone", temp: 8, ox: 0.2, rate: 0.18, scav: "none", deep: 20 };
    expect(M.gates(cold).all).toBe(true);
    expect(M.gates({ ...cold, temp: 22 }).down).toBe(false);                    // decay gas floats it
    expect(M.gates({ ...cold, temp: 22 }).failed).toBe("down");
    expect(M.gates({ ...cold, part: "jelly" }).failed).toBe("hard");            // nothing hard to keep
    expect(M.gates({ ...cold, rate: 4 }).failed).toBe("split");                 // buried, but it will not split
    expect(M.per1000({ ...cold, temp: 22 })).toBe(0);
    expect(M.per1000(cold)).toBeGreaterThan(0);
  });

  it("holds the 18 rock units of the Colorado Plateau in their real order, with their real finds", () => {
    expect(M.UNITS.length).toBe(18);
    const u = (n: string) => M.unit(n) as unknown as Record<string, number>;
    expect(u("Bright Angel").finds).toBe(18);
    expect(M.groupCount("Bright Angel", "t")).toBe(10);
    expect(M.groupCount("Muav", "t")).toBe(34);
    expect(u("Kaibab").finds).toBe(641);
    expect(M.groupCount("Kaibab", "t")).toBe(31);                               // the last trilobites in this cliff
    expect(u("Moenkopi").finds).toBe(981);
    expect(M.groupCount("Chinle", "r")).toBe(610);
    expect(M.groupCount("Morrison", "m")).toBe(34);
    expect(M.groupCount("Kaiparowits", "r")).toBe(171);
    expect(M.groupCount("Kaiparowits", "m")).toBe(51);
    expect(M.groupCount("Claron", "d")).toBe(0);                                // not one dinosaur
    for (let i = 1; i < 9; i++) expect(M.UNITS[i].index).toBe(i);
  });

  it("stops the trilobites at the Kaibab, however long anyone digs above it", () => {
    const s = M.spanOf("t") as unknown as Record<string, string | number>;
    expect(s.firstUnit).toBe("Bright Angel");
    expect(s.lastUnit).toBe("Kaibab");
    expect(Math.round(s.spanMa as number)).toBe(238);                           // 507 - 269, the units’ published ages
    for (let i = 9; i < 18; i++) {
      const d = M.dig("t:" + i, { unit: i, hours: 500, sieve: "fine", hunting: "t" });
      expect(d.kinds).toBe(0);
    }
  });

  it("makes a short dig look empty and a coarse sieve lose the small animals", () => {
    const short = M.dig("s:1", { unit: 16, hours: 1, sieve: "fine", hunting: "all" });
    const long = M.dig("s:1", { unit: 16, hours: 40, sieve: "fine", hunting: "all" });
    expect(long.kinds).toBeGreaterThan(short.kinds * 2);
    let fine = 0, big = 0;
    for (let i = 0; i < 12; i++) {
      fine += M.dig("m:" + i, { unit: 13, hours: 40, sieve: "fine", hunting: "m" }).specimens;
      big += M.dig("m:" + i, { unit: 13, hours: 40, sieve: "big", hunting: "m" }).specimens;
    }
    expect(fine).toBeGreaterThan(0);
    expect(big).toBe(0);                                                        // mammals are small
  });

  it("keeps the three fins in the order the rocks give, and the Polish tracks older than all three", () => {
    expect(M.FINS.map((f: Record<string, number>) => f.ageMa)).toEqual([385, 375, 365]);
    expect(M.fin("tiktaalik").wrist).toBe(true);
    expect(M.fin("eusthenopteron").wrist).toBe(false);
    expect(M.fin("acanthostega").digits).toBe(8);
    expect(M.pushUp("tiktaalik", { elbow: 55, wrist: 40 }).holds).toBe(true);    // Shubin et al. 2006
    expect(M.pushUp("tiktaalik", { elbow: 10, wrist: 0 }).holds).toBe(false);
    expect(M.pushUp("eusthenopteron", { elbow: 25, wrist: 0 }).holds).toBe(false);
    expect(M.TRACKS.ageMa).toBe(395);
    expect(M.TRACKS.ageMa).toBeGreaterThan(385);
  });

  it("finds nothing outside the real search window, and about one season in five inside it", () => {
    const run = (o: Record<string, unknown>) => {
      let hit = 0;
      for (let i = 0; i < 200; i++) if (M.expedition("e:" + i, o).found) hit++;
      return hit / 200;
    };
    expect(run({ ageMa: 375, rock: "deep", exposure: "exposed", seasons: 8 })).toBe(0);
    expect(run({ ageMa: 300, rock: "river/delta", exposure: "exposed", seasons: 8 })).toBe(0);
    expect(run({ ageMa: 375, rock: "river/delta", exposure: "ice", seasons: 8 })).toBe(0);
    const good = run({ ageMa: 375, rock: "river/delta", exposure: "exposed", seasons: 5 });
    expect(good).toBeGreaterThan(0.4);
    expect(good).toBeLessThan(0.9);
    expect((M.SEARCH as Record<string, number>).foundInSeason).toBe(5);
  });

  it("lays the walk out at a metre for a million years, and crowds everything familiar into the last few", () => {
    expect(M.WALK.metres).toBeCloseTo(538.8, 1);
    expect(M.bandFor("human").widthM).toBeCloseTo(0.315, 3);
    expect(Math.round(M.bandFor("trilobite").widthM)).toBe(269);                // 900 times as long as people
    expect(M.bandFor("trilobite").widthM / M.bandFor("human").widthM).toBeGreaterThan(800);
    expect(M.flag("mammoth", 0.5).inside).toBe(true);
    expect(M.flag("mammoth", 60).errorMa).toBeCloseTo(55, 0);
    expect(M.periodAt(66.5).name).toBe("Cretaceous");
    expect(M.periodAt(230).name).toBe("Triassic");
  });

  it("counts the drawers the way the sheet does, and judges a die-off against its neighbours", () => {
    const o = { group: "all", minFinds: 3, perDrawer: 1 };
    const D = M.drawers(o);
    expect(D.length).toBe(102);
    const permian = M.drawerAt(252.5, o);
    expect(permian.percent).toBeGreaterThan(50);
    expect(permian.percent).toBeLessThan(60);
    const kpg = M.drawerAt(67, o);
    expect(Math.round(kpg.percent)).toBe(27);
    const nb = M.neighbours(kpg.name, o, 2);
    expect(nb.neighbourMean).toBeLessThan(11);
    expect(nb.timesNeighbours).toBeGreaterThan(3);                              // famous because of its neighbours
    const bg = M.background(o);
    expect(bg.median).toBeLessThan(20);                                          // an ordinary drawer loses far less
    expect(bg.quietDrawers).toBeGreaterThan(10);
    // the share barely moves when the "fewest finds" rule changes: it is not an artefact of rare kinds
    const at1 = M.drawerAt(252.5, { ...o, minFinds: 1 }).percent;
    const at10 = M.drawerAt(252.5, { ...o, minFinds: 10 }).percent;
    expect(Math.abs(at1 - permian.percent)).toBeLessThan(3);
    expect(Math.abs(at10 - permian.percent)).toBeLessThan(3);
  });

  it("says which copy of the database it is counting", () => {
    expect(M.pulledOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
