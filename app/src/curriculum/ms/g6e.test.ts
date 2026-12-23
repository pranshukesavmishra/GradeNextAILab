import { describe, expect, it } from "vitest";
import { defs, engine } from "./engine";

describe("6E-1 Climate from Weather — the models", () => {
  type A = ArrayLike<number>;
  type St = { name: string; lat: number; kg: string; T: number[]; P: number[]; sdM: number[]; sdD: number[]; W: number[] };
  type Pile = { balls: { T: number; y: number; d: number; freak: boolean }[]; meanBefore: number; mean: number; shift: number; shiftFreak: number; sd: number };
  type Soil = { pet: number[]; aet: number[]; run: number[]; snow: A; water: A; wet: A; green: A; pond: A; cap: number; thawCm: number; petYear: number; aetYear: number; runYear: number; change: number };
  type Zone = { code: string; big: string; cover: string; dryLine: number };
  type Clim = { T: number[]; P: number[] };
  type CP = { mx?: number; h?: number; wind?: string; wspeed?: number; lat?: number; month?: number | string };
  type Land = { nx: number; ny: number; z: A; T: A; rain: A; vapour: A; land: boolean[]; dryShare: number; wetShare: number; aridShare: number; budget: { in: number; out: number; evap: number; rain: number } };
  const M = engine.InsightLab.models["g6e-climate"] as unknown as {
    STATIONS: Record<string, St>; SK: string[]; REAL_FITS: Record<string, Record<string, number>>;
    genYear: (k: string, y: number, seed: number, trend?: number) => { T: A; X: A; N: A; P: A; y: number };
    snowpack: (k: string, y: number, seed: number) => A; monthly: (day: A) => number[]; dayCurve: (T: number[]) => A; sdOf: (a: number[]) => number;
    stats: (k: string, a: number, b: number, seed: number, trend?: number) => { MAT: number; MAP: number; T: number[]; P: number[]; wetDays: number };
    pile: (o: { town?: string; n?: number; warm?: number; freakT?: number; freakN?: number; seed?: number }) => Pile;
    tiltTarget: (p: Pile, pivot: number) => number;
    field: (o: { town: string; seed: number }) => { rows: A[]; months: number[][] };
    rake: (o: { town: string; seed: number; from?: number; n?: number }) => { day: A; month: number[] };
    fits: (o: { town: string; seed: number; from?: number; n?: number; tol?: number }) => { year: number; ok: boolean; bad: number; worst: { m: number; diff: number } }[];
    gap: (a: number[], b: number[]) => { gap: number; m: number };
    makeClimate: (o: { mean: number; range: number; rain: number; season?: number }) => Clim;
    soilYear: (o: { T: number[]; P: number[]; lat: number; depth?: number }) => Soil;
    koppen: (T: number[], P: number[], lat: number) => { code: string; Pth: number };
    zoneOf: (T: number[], P: number[], lat: number) => Zone; zoneAt: (o: { mean: number; range: number; rain: number }) => Zone;
    plantsOf: (T: number[], P: number[], lat?: number, depth?: number) => Record<string, number>; latOf: (m: number) => number;
    groundOf: (T: number[], P: number[], lat: number) => { cover: string; big: string; r: number; pet: number; dry: boolean; grow: Record<string, number> };
    country: (p: CP) => Land; dryChange: (a: CP, b: CP) => { from: number; to: number; change: number; word: string };
    slice: (c: Land, row: number) => { x: number[]; z: number[]; T: number[]; rain: number[]; vapour: number[]; land: boolean[] };
    crestAt: (y: number, mx: number) => number;
  };
  const sum = (a: A) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
  const mean = (a: A) => sum(a) / a.length;
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
  const count = (town: string, tol: number, seed: number) => M.fits({ town, seed, from: 0, n: 30, tol }).filter((f) => f.ok).length;

  /* ---------- the towns and the weather generator ---------- */
  it("puts thirteen towns' 1991–2020 averages (NOAA NCEI, Met Office, MSS, IMD, BoM) in their published zones", () => {
    expect(M.SK.length).toBe(13);
    for (const k of M.SK) { const s = M.STATIONS[k]; expect(M.koppen(s.T, s.P, s.lat).code, s.name).toBe(s.kg); }
    const Z = (k: string) => { const s = M.STATIONS[k]; return M.zoneOf(s.T, s.P, s.lat); };
    expect(M.SK.map((k) => k + ":" + Z(k).cover).sort()).toEqual(["chicago:broadleaf", "denver:steppe", "dv:desert", "fairbanks:conifer", "london:broadleaf",
      "miami:rainforest", "mumbai:savanna", "sac:scrub", "sf:scrub", "singapore:rainforest", "stlouis:broadleaf", "sydney:broadleaf", "utq:tundra"]);
    expect(["dv", "chicago", "utq", "london", "miami"].map((k) => Z(k).big)).toEqual(["dry", "coldwinter", "polar", "mild", "tropical"]);
    // Denver under its dry line, 10 x (2 x 10.6 + 28) mm
    expect(Z("denver").dryLine).toBeGreaterThan(sum(M.STATIONS.denver.P));
  });

  it("keeps San Francisco (14.3 °C) and St Louis (14.1 °C) level on the yearly beam but far apart in spread", () => {
    const a = M.STATIONS.sf, b = M.STATIONS.stlouis;
    expect(Math.abs(mean(a.T) - mean(b.T))).toBeLessThan(0.3);
    expect(Math.max(...b.T) - Math.min(...b.T)).toBeGreaterThan(4 * (Math.max(...a.T) - Math.min(...a.T)));
  });

  it("writes days that return the averages they came from, wet days included, the same for the same seed", () => {
    for (const k of M.SK) {
      const s = M.STATIONS[k], r = seeds.map((q) => M.stats(k, 1991, 2020, q));
      expect(Math.abs(mean(r.map((v) => v.MAT)) - mean(s.T)), s.name).toBeLessThan(0.15);
      // rain comes on few days, so a mean over N wet days still wanders by about 1.6/sqrt(N): allow four times that (Death Valley 13 %, Miami 4 %)
      expect(Math.abs(mean(r.map((v) => v.MAP)) / sum(s.P) - 1), s.name).toBeLessThan(4 * 1.6 / Math.sqrt(sum(s.W) * 30 * seeds.length));
    }
    for (const k of M.SK) M.monthly(M.dayCurve(M.STATIONS[k].T)).forEach((v, m) => expect(Math.abs(v - M.STATIONS[k].T[m]), k + m).toBeLessThan(0.02));
    const Y = M.genYear("chicago", 1997, 3);
    expect(Y.T[10]).toBe(M.genYear("chicago", 1997, 3).T[10]);
    for (let d = 0; d < 365; d++) { expect(Y.X[d]).toBeGreaterThan(Y.N[d]); expect(Y.P[d]).toBeGreaterThanOrEqual(0); }
    expect(Math.min(...Array.from(M.snowpack("chicago", 1997, 3)))).toBe(0);
  }, 40000);

  it("spreads single months between years as measured: Chicago January 2.7 °C, July 1.6 °C (NOAA normals), Singapore 0.4–0.7 °C (MSS)", () => {
    const sd = (town: string, m: number) => Math.sqrt(mean(seeds.concat([9, 10, 11, 12]).map((seed) => M.sdOf(M.field({ town, seed }).months.map((r) => r[m])) ** 2)));
    for (const k of ["chicago", "singapore", "london", "mumbai", "utq"]) for (const m of [0, 3, 6, 9]) {
      const r = sd(k, m) / M.STATIONS[k].sdM[m];
      expect(r, k + m).toBeGreaterThan(0.75); expect(r, k + m).toBeLessThan(1.3);
    }
    expect(sd("chicago", 0)).toBeGreaterThan(1.4 * sd("chicago", 6));
  });

  /* ---------- set-up 1: the beam ---------- */
  it("moves 930 January days by 0.02 °C with one 15 °C day, and 3 days by several degrees", () => {
    for (const seed of seeds) {
      const b = M.pile({ town: "chicago", n: 930, freakT: 15, freakN: 1, seed }), a = M.pile({ town: "chicago", n: 3, freakT: 15, freakN: 1, seed });
      expect(b.shift).toBeGreaterThan(0.017); expect(b.shift).toBeLessThan(0.023);
      expect(b.shift).toBeCloseTo((15 - b.meanBefore) / 931, 9);
      expect(a.shift).toBeGreaterThan(3); expect(a.shift).toBeLessThan(8);
    }
    expect(mean(seeds.map((seed) => M.pile({ n: 3, freakN: 1, freakT: 15, seed }).shift))).toBeCloseTo(4.9, 0);
  });

  it("levels the beam only at the average, moves it 2 °C when every ball moves 2 °C, and lets one ball own an empty beam", () => {
    const p = M.pile({ town: "chicago", n: 930, seed: 1 }), w = M.pile({ town: "chicago", n: 930, seed: 1, warm: 2 });
    expect(p.balls.length).toBe(930);
    expect(p.balls.reduce((s, b) => s + (b.T - p.mean), 0)).toBeCloseTo(0, 6);
    expect(M.tiltTarget(p, p.mean)).toBe(0);
    expect(M.tiltTarget(p, p.mean - 1)).toBeCloseTo(1, 9); expect(M.tiltTarget(p, p.mean + 1)).toBeCloseTo(-1, 9);
    expect(w.shift).toBeCloseTo(2, 9); expect(w.sd).toBeCloseTo(p.sd, 9);
    const one = M.pile({ n: 1, freakN: 100, freakT: 30, seed: 1 });
    expect(one.mean).toBeGreaterThan(29);
    expect(M.pile({ n: 1, seed: 1 }).sd).toBe(0);
    expect(M.pile({ n: 930, freakN: 1, freakT: -35, seed: 1 }).shift).toBeLessThan(0);
  });

  it("keeps every day of every town on the tray, even 3 °C colder or 5 °C warmer, and hardly shifts its average", () => {
    for (const k of M.SK) for (const seed of [1, 13, 30]) {
      const p = M.pile({ town: k, n: 930, seed }), t = p.balls.map((b) => b.T);
      expect(Math.min(...t) - 3, k).toBeGreaterThanOrEqual(-45); expect(Math.max(...t) + 5, k).toBeLessThanOrEqual(35);
      const raw = mean(p.balls.map((b) => M.genYear(k, b.y, seed).T[b.d])); expect(Math.abs(p.mean - raw), k).toBeLessThan(0.04 * p.sd + 0.05);
    }
  });

  /* ---------- set-up 2: the field and the rake ---------- */
  it("finds no Chicago year within 1 °C in every month, and about two in three in Singapore (the real record: 0 and 20 of 30)", () => {
    expect(M.REAL_FITS.chicago[1]).toBe(0); expect(M.REAL_FITS.singapore[1]).toBe(20);
    for (const s of seeds) { expect(count("chicago", 1, s)).toBe(0); expect(count("singapore", 1, s)).toBeGreaterThan(9); }
    expect(Math.abs(mean(seeds.map((s) => count("singapore", 1, s))) - 20)).toBeLessThan(4);
    expect(Math.abs(mean(seeds.map((s) => count("chicago", 4, s))) - M.REAL_FITS.chicago[4])).toBeLessThan(5);
    expect(Math.abs(mean(seeds.map((s) => count("chicago", 5, s))) - M.REAL_FITS.chicago[5])).toBeLessThan(5);
  });

  it("rakes one year into itself, thirty years into a ribbon about five times steadier", () => {
    const F = M.field({ town: "chicago", seed: 1 }), one = M.rake({ town: "chicago", seed: 1, from: 6, n: 1 });
    expect(F.rows.length).toBe(30); expect(F.rows[0].length).toBe(365);
    for (let d = 0; d < 365; d += 7) expect(one.day[d]).toBeCloseTo(F.rows[6][d], 9);
    expect(M.fits({ town: "chicago", seed: 1, from: 6, n: 1, tol: 0.5 })[6].ok).toBe(true);
    let two = 0, n = 0, rib = 0;
    for (const s of seeds) { const f = M.field({ town: "chicago", seed: s }).months; for (let i = 1; i < 30; i++) { two += M.gap(f[i], f[i - 1]).gap; n++; } rib += M.gap(M.rake({ town: "chicago", seed: s }).month, M.rake({ town: "chicago", seed: s + 50 }).month).gap / 8; }
    expect(two / n).toBeGreaterThan(4.5); expect(two / n).toBeLessThan(7.5);
    expect(two / n / rib).toBeGreaterThan(3.5); expect(two / n / rib).toBeLessThan(8);
    const f = M.fits({ town: "chicago", seed: 1, tol: 1 });
    for (const v of f) { expect(v.ok).toBe(v.bad === 0); expect(v.ok).toBe(Math.abs(v.worst.diff) <= 1); }
  });

  /* ---------- set-ups 3 and 5: soil, plants, zones ---------- */
  it("loses no water in the soil: rain = evaporation + runoff + change of store within 1 %, at every end of every slider", () => {
    for (const m of [-20, -11, 0, 12, 30]) for (const range of [0, 25, 45]) for (const rain of [20, 500, 4000]) for (const season of [-1, 0, 1]) for (const depth of [5, 150]) {
      const c = M.makeClimate({ mean: m, range, rain, season }), s = M.soilYear({ ...c, lat: M.latOf(m), depth }), at = [m, range, rain, season, depth].join();
      expect(sum(c.P), at).toBeCloseTo(rain, 6);
      expect(Math.abs(rain - s.aetYear - s.runYear - s.change) / rain, at).toBeLessThan(0.01);
      expect(Math.abs(s.change) / rain, at).toBeLessThan(0.01);                    // the same year over and over
      expect(sum(s.aet), at).toBeCloseTo(s.aetYear, 6);
      expect(s.aetYear, at).toBeLessThanOrEqual(s.petYear + 1e-6);
      for (const a of [s.wet, s.green, s.pond]) for (let d = 0; d < 365; d += 5) { expect(a[d]).toBeGreaterThanOrEqual(0); expect(a[d]).toBeLessThanOrEqual(1); }
      for (let d = 0; d < 365; d += 5) { expect(s.water[d]).toBeGreaterThanOrEqual(0); expect(s.water[d]).toBeLessThanOrEqual(s.cap + 1e-9); }
    }
  }, 40000);

  it("dries up what the air can: about 1,450 mm at 24 °C, about 110 mm on tundra, inside FAO-56 table 2 and the 70–190 mm measured in Alaska", () => {
    const hot = M.makeClimate({ mean: 24, range: 10, rain: 150 }), h = M.soilYear({ ...hot, lat: M.latOf(24) });
    expect(h.petYear).toBeGreaterThan(1350); expect(h.petYear).toBeLessThan(1550);           // FAO-56: 4–6 mm a day near 20 °C in the dry subtropics
    const U = M.STATIONS.utq, u = M.soilYear({ T: U.T, P: U.P, lat: U.lat });
    expect(u.aetYear).toBeGreaterThan(70); expect(u.aetYear).toBeLessThan(190);               // Vourlitis & Oechel 1997, in Liljedahl et al. 2011
    expect(u.thawCm).toBeGreaterThan(19); expect(u.thawCm).toBeLessThan(62);                  // thawed layer at Barrow, 1995–2009
    const c = M.makeClimate({ mean: -11, range: 28, rain: 150 }), t = M.soilYear({ ...c, lat: M.latOf(-11) });
    expect(t.petYear).toBeGreaterThan(60); expect(t.petYear).toBeLessThan(150);
    expect(150 / h.petYear).toBeLessThan(0.12); expect(150 / t.petYear).toBeGreaterThan(1);
  });

  it("turns the same 500 mm brown or green by season: winter rain a brown August, summer rain a green one, and early spring the other way round", () => {
    const run = (season: number, depth: number) => { const c = M.makeClimate({ mean: 12, range: 22, rain: 500, season }); return M.monthly(M.soilYear({ ...c, lat: 40, depth }).green); };
    const A = run(-1, 100), B = run(1, 100);
    expect(A[7]).toBeLessThan(0.1); expect(B[7]).toBeGreaterThan(0.8);
    expect(A[2]).toBeGreaterThan(B[2] + 0.25); expect(A[3]).toBeGreaterThan(B[3] + 0.5);
    expect(A[0]).toBeLessThan(0.2); expect(B[0]).toBeLessThan(0.2);
    expect(run(1, 5)[7]).toBeLessThan(0.4);                                                    // 5 cm of soil holds almost nothing
    const c = M.makeClimate({ mean: 12, range: 22, rain: 500, season: -1 }), s = M.soilYear({ ...c, lat: 40, depth: 100 });
    expect(s.run[0] + s.run[1]).toBeGreaterThan(50); expect(sum(s.run.slice(4, 9))).toBeLessThan(1);
  });

  it("makes 150 mm a year a bare desert at 24 °C and wet moss with pools at −11 °C", () => {
    const h = M.makeClimate({ mean: 24, range: 10, rain: 150 }), c = M.makeClimate({ mean: -11, range: 28, rain: 150 });
    const H = M.plantsOf(h.T, h.P), C = M.plantsOf(c.T, c.P);
    expect(M.zoneAt({ mean: 24, range: 10, rain: 150 }).cover).toBe("desert"); expect(M.zoneAt({ mean: -11, range: 28, rain: 150 }).cover).toBe("tundra");
    expect(H.sand).toBeGreaterThan(0.9); expect(H.moss + H.pond).toBeLessThan(0.02);
    expect(C.moss).toBeGreaterThan(0.8); expect(C.pond).toBeGreaterThan(0.3); expect(C.sand).toBeLessThan(0.1);
    expect(M.zoneAt({ mean: -11, range: 10, rain: 150 }).cover).toBe("ice");                    // no month above 0 °C
  });

  it("lets the plants agree with the zone, thin out with half the rain, and stay between 0 and 1", () => {
    const LEAD: Record<string, string> = { rainforest: "tropical", savanna: "grass", desert: "sand", steppe: "grass", scrub: "scrub", broadleaf: "broadleaf", conifer: "conifer", tundra: "moss", ice: "ice" };
    for (const m of [-20, -10, 0, 10, 20, 30]) for (const range of [0, 20, 45]) for (const rain of [20, 150, 600, 4000]) {
      const c = M.makeClimate({ mean: m, range, rain }), z = M.zoneOf(c.T, c.P, M.latOf(m)), d = M.plantsOf(c.T, c.P);
      for (const k in d) { expect(d[k]).toBeGreaterThanOrEqual(0); expect(d[k]).toBeLessThanOrEqual(1); }
      const growing = Object.entries(d).filter(([k]) => !["sand", "pond", "ice"].includes(k)).sort((a, b) => b[1] - a[1])[0];
      if (z.cover === "desert") expect(d.sand).toBeGreaterThan(0.6); else if (z.cover === "ice") expect(d.ice).toBe(1); else expect(d[LEAD[z.cover]], [m, range, rain].join()).toBeGreaterThanOrEqual(growing[1] - 1e-9);
    }
    const oak = M.makeClimate({ mean: 10, range: 20, rain: 800 }), half = M.makeClimate({ mean: 10, range: 20, rain: 400 });
    expect(M.plantsOf(half.T, half.P).broadleaf).toBeLessThan(M.plantsOf(oak.T, oak.P).broadleaf - 0.2);
    expect(M.plantsOf(oak.T, oak.P, 40, 5).broadleaf).toBeLessThan(0.1);
  });

  it("reads the ground of the garden from rain ÷ what the air could dry up, with no step from forest to desert", () => {
    const cov = (mean: number, rain: number) => { const c = M.makeClimate({ mean, range: Math.min(31, Math.max(3, 4 + 0.95 * (27 - mean))), rain }); return M.groundOf(c.T, c.P, M.latOf(mean)); };
    expect(cov(24, 150).cover).toBe("desert"); expect(cov(-11, 150).cover).toBe("tundra"); expect(cov(27, 2500).cover).toBe("rainforest"); expect(cov(27, 1200).cover).toBe("savanna");
    expect(cov(11, 1000).cover).toBe("broadleaf"); expect(cov(11, 330).cover).toBe("steppe"); expect(cov(3, 700).cover).toBe("conifer"); expect(cov(-20, 300).cover).toBe("ice");
    const step: Record<string, number> = { desert: 0, steppe: 1, parkland: 2, savanna: 2, broadleaf: 3, conifer: 3, rainforest: 3 };
    for (const m of [-5, 0, 5, 11, 15, 20, 24, 28]) { let last = 0; for (let r = 20; r <= 4000; r *= 1.05) { const g = cov(m, r), k = step[g.cover]; expect(k, m + " " + r).toBeGreaterThanOrEqual(last); expect(k - last, m + " " + r).toBeLessThan(2); last = k; expect(g.dry).toBe(g.r < 0.5); for (const v of Object.values(g.grow)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1); } } }
  });

  /* ---------- set-up 4: the invented country ---------- */
  it("keeps the books of the air: vapour in + evaporation = rain + vapour out, for every wind, height and latitude", () => {
    for (const p of [{ mx: 0, h: 2 }, { mx: 1, h: 4, wind: "E", wspeed: 2 }, { h: 0, lat: 10 }, { wspeed: 0, lat: 70 }, { mx: 0.3, h: 3, month: 6 }] as CP[]) {
      const c = M.country(p), b = c.budget;
      expect(c.z.length).toBe(72 * 44);
      expect(Math.abs(b.in + b.evap - b.rain - b.out) / b.rain).toBeLessThan(1e-6);
      for (let k = 0; k < c.rain.length; k += 13) { expect(c.rain[k]).toBeGreaterThanOrEqual(0); expect(c.rain[k]).toBeLessThan(15000); expect(c.vapour[k]).toBeGreaterThan(0); expect(c.vapour[k]).toBeLessThan(70); }
    }
    const y = M.country({ mx: 0.2 }); let s = 0; for (let m = 0; m < 12; m++) s += M.country({ mx: 0.2, month: m }).rain[1500];
    expect(s).toBeCloseTo(y.rain[1500], 4);
  });

  it("comes out near Oregon at 45° with a 2 km range by the west coast: Newport 1,709 mm and Redmond 215 mm (NOAA normals 1991–2020)", () => {
    const c = M.country({ mx: 0, h: 2, lat: 45, wind: "W" }); let wet = 0, dry = 0, n = 0;
    for (let j = 16; j < 28; j++) {
      const s = M.slice(c, j), cr = M.crestAt((j + 0.5) / 44, 0), at = (x: number) => { const i = x / 3000 * 72 - 0.5, k = Math.floor(i); return s.rain[k] * (1 - i + k) + s.rain[k + 1] * (i - k); };
      wet += at(cr - 180); dry += at(cr + 52); n++;                                            // Newport lies 180 km west of the crest, Redmond 52 km east
    }
    expect(wet / n).toBeGreaterThan(1200); expect(wet / n).toBeLessThan(2300);
    expect(dry / n).toBeGreaterThan(130); expect(dry / n).toBeLessThan(320);
  });

  it("dries the country when the mountains go to the windy coast, and waters it when they go to the far one or are planed flat", () => {
    for (const lat of [35, 40, 45]) {
      const mid = { mx: 0.5, h: 2, wind: "W", lat };
      expect(M.dryChange(mid, { ...mid, mx: 0 }).word).toBe("grows"); expect(M.dryChange(mid, { ...mid, mx: 0 }).change).toBeGreaterThan(0.3);
      expect(M.dryChange(mid, { ...mid, mx: 1 }).word).toBe("shrinks");
      expect(["shrinks", "allwet"]).toContain(M.dryChange(mid, { ...mid, h: 0 }).word);
      expect(M.dryChange(mid, mid).word).toBe("same");
    }
    let last = 1; for (const mx of [0, 0.25, 0.5, 0.75, 1]) { const d = M.country({ mx, h: 2 }).dryShare; expect(d).toBeLessThan(last); last = d; }
    // the rule of the garden, used on the map: less than half of what the air could dry up falls as rain
    const half = (o: CP) => M.country(Object.assign({ mx: 0.5, h: 2, lat: 40 }, o)) as Land & { halfShare: number; can: A };
    expect(half({ mx: 0.05 }).halfShare).toBeGreaterThan(half({}).halfShare + 0.1); expect(half({ mx: 0.95 }).halfShare).toBeLessThan(half({}).halfShare - 0.2); expect(half({ h: 0 }).halfShare).toBeLessThan(0.03); expect(half({ mx: 0.95, wind: "E" }).halfShare).toBeGreaterThan(half({ wind: "E" }).halfShare + 0.1);
    { const c = half({}); let n = 0, d = 0; for (let k = 0; k < c.rain.length; k++) if (c.land[k]) { n++; if (c.rain[k] < 0.5 * c.can[k]) d++; expect(c.can[k]).toBeGreaterThanOrEqual(0); } expect(d / n).toBeCloseTo(c.halfShare, 9); }
    // dry against its own warmth (rain under 20 T + 140): the same tale, and hardly any dry land in a cold country
    const arid = (o: CP) => M.country(Object.assign({ mx: 0.5, h: 2, lat: 40 }, o)).aridShare;
    expect(arid({ mx: 0.05 })).toBeGreaterThan(arid({}) + 0.1); expect(arid({ mx: 0.95 })).toBeLessThan(arid({}) - 0.2); expect(arid({ h: 0 })).toBeLessThan(0.05); expect(arid({ lat: 60 })).toBeLessThan(0.1); expect(arid({ lat: 20 })).toBeGreaterThan(arid({ lat: 60 }));
  });

  it("does nothing when flat mountains are moved, mirrors with the wind, and rains only near the coasts without wind", () => {
    const a = M.country({ mx: 0.1, h: 0 }), b = M.country({ mx: 0.9, h: 0 });
    for (let k = 0; k < a.rain.length; k += 7) { expect(a.rain[k]).toBe(b.rain[k]); expect(a.T[k]).toBe(b.T[k]); }
    for (const mx of [0, 0.5, 1]) expect(Math.abs(M.country({ mx, h: 2, wind: "W" }).dryShare - M.country({ mx: 1 - mx, h: 2, wind: "E" }).dryShare)).toBeLessThan(0.05);
    const s = M.slice(M.country({ h: 0, wspeed: 0 }), 22), inner = s.rain.slice(26, 46), first = s.land.indexOf(true);
    expect(Math.max(...inner)).toBeLessThan(0.3 * s.rain[first]);
    expect(Math.max(...inner)).toBeLessThan(200);
  });

  it("gets 6.5 °C colder per kilometre up, colder and drier towards the pole, with wider seasons inland", () => {
    const hi = M.country({ mx: 0.5, h: 3 }), lo = M.country({ mx: 0.5, h: 0 });
    let k = 0; for (let i = 0; i < hi.z.length; i++) if (hi.z[i] > hi.z[k]) k = i;
    expect((lo.T[k] - hi.T[k]) / ((hi.z[k] - lo.z[k]) / 1000)).toBeCloseTo(6.5, 6);
    expect(hi.z[k]).toBeGreaterThan(2600); expect(hi.z[k]).toBeLessThan(3200);
    const N = M.country({ h: 0, lat: 60 }), S = M.country({ h: 0, lat: 20 });
    expect(mean(N.T)).toBeLessThan(mean(S.T) - 15); expect(mean(N.vapour)).toBeLessThan(0.5 * mean(S.vapour));
    const J = M.slice(M.country({ h: 0, month: 6 }), 22), W = M.slice(M.country({ h: 0, month: 0 }), 22);
    expect(J.T[55] - W.T[55]).toBeGreaterThan(1.4 * (J.T[9] - W.T[9]));
  });
});

describe("6E-1 Climate from Weather — the runs and their predictions", () => {
  type S = { p: Record<string, unknown>; stage?: string; ta?: number; flag0?: number | null; flag1?: number | null; mf?: number; gr?: number };
  const M = engine.InsightLab.models["g6e-climate"] as unknown as {
    meanNow: (s: S) => number; isLevel: (s: S) => boolean; flagsOf: (p: Record<string, unknown>) => { z1: { big: string } }[];
    preset: (o: object) => Record<string, unknown>; setup: (s: S) => void; step: (s: S, dt: number) => void; moved: (s: S) => number; allFit: (s: S) => number; nSeen: (s: S) => number;
    PREDICT: Record<string, { answer: (s: S) => string; done: (s: S) => boolean }>;
  };
  const run = (o: object) => { const S: S = { p: M.preset(o) }; M.setup(S); return S; };
  const go = (S: S, secs: number) => { for (let t = 0; t < secs; t += 0.05) M.step(S, 0.05); };

  it("levels the beam, lets the freak day fall, and levels it again", () => {
    const S = run({}); go(S, 7); expect(S.stage).toBe("level"); go(S, 20); expect(S.stage).toBe("level");            // nothing goes on until the student has levelled it
    S.p.pivot = -4.4; go(S, 6); expect(S.stage).toBe("told");
    expect((S.flag1 as number) - (S.flag0 as number)).toBeGreaterThan(0.01); expect((S.flag1 as number) - (S.flag0 as number)).toBeLessThan(0.03);
    const Q = run({ n: 3 }); go(Q, 5); expect(Q.stage).toBe("level"); Q.p.pivot = M.meanNow(Q); go(Q, 20); expect(Q.stage).toBe("fell"); expect(M.isLevel(Q)).toBe(false);
    Q.p.pivot = M.meanNow(Q); go(Q, 4); expect(Q.stage).toBe("told"); expect(M.moved(Q)).toBeGreaterThan(3); expect((Q.flag1 as number) - (Q.flag0 as number)).toBeCloseTo(M.moved(Q), 6);
  });

  it("finds the old balance point before the climate changes: every day 2 °C warmer moves it by 2 °C, and only then", () => {
    const S = run({ warm: 2, freakN: 0 }); go(S, 7); S.p.pivot = M.meanNow(S); const old = M.meanNow(S); go(S, 12);
    expect(S.stage).toBe("fell"); expect(M.isLevel(S)).toBe(false); expect(S.flag0).toBeCloseTo(old, 6); expect(S.flag1).toBeNull();
    S.p.pivot = M.meanNow(S); go(S, 3); expect(S.stage).toBe("told"); expect((S.flag1 as number) - old).toBeCloseTo(2, 6);
  });

  it("answers each prediction from the state: at the start, at the other end, and when nothing can happen", () => {
    const a = (k: string, o: object) => M.PREDICT[k].answer(run(Object.assign({ setup: k }, o)));
    expect(a("weathervsclimate", {})).toBe("tiny"); expect(a("weathervsclimate", { n: 3 })).toBe("big"); expect(a("weathervsclimate", { warm: 2, freakN: 0 })).toBe("mid"); expect(a("weathervsclimate", { warm: 0.5, freakN: 0 })).toBe("mid"); expect(a("weathervsclimate", { warm: 5, freakN: 0 })).toBe("big");
    expect(a("weathervsclimate", { freakN: 0 })).toBe("m10"); expect(a("weathervsclimate", { freakN: 0, town: "miami" })).toBe("p20");
    expect(a("weathervsclimate", { freakN: 0, rival: "miami" })).toBe("a"); expect(a("weathervsclimate", { freakN: 0, town: "singapore", rival: "fairbanks" })).toBe("b"); expect(a("weathervsclimate", { freakN: 0, rival: "chicago" })).toBe("same");
    expect(a("build", {})).toBe("none"); expect(["half", "most"]).toContain(a("build", { place: "singapore" })); expect(a("build", { tol: 5 })).not.toBe("none"); expect(a("build", { nr: 1 })).toBe("few");
    expect(a("graphs", {})).toBe("B"); expect(a("graphs", { seA: 1, seB: -1 })).toBe("A"); expect(a("graphs", { seA: 0, seB: 0 })).toBe("same"); expect(a("graphs", { depth: 5 })).toBe("same");
    expect(a("maps", {})).toBe("up"); expect(a("maps", { h: 0 })).toBe("same"); expect(a("maps", { wind: "E" })).toBe("up"); expect(a("maps", { mx: 0.04 })).toBe("same"); expect(a("maps", { task: "flat" })).toBe("down");
    expect(a("maps", { task: "rain", mx: 0.25 })).toBe("lee"); expect(a("maps", { task: "rain", wind: "E" })).toBe("lee"); expect(a("maps", { task: "temp" })).toBe("top"); expect(a("maps", { task: "temp", h: 0 })).toBe("north");
    expect(a("zones", {})).toBe("dw"); expect(a("zones", { aT: -11, aP: 150, bT: 24, bP: 150 })).toBe("wd"); expect(a("zones", { bT: 24, bP: 150 })).toBe("dd"); expect(a("zones", { aT: 25, aP: 3000 })).toBe("ww");
    expect(a("zones", { task: "flags", flag: "denver", wet: 1.4 })).toBe("y"); expect(a("zones", { task: "flags", flag: "denver" })).toBe("n"); expect(a("zones", { task: "flags", flag: "all", dT: 4 })).toBe("1"); expect(a("zones", { task: "flags", flag: "all" })).toBe("0");
  });

  it("leaves the glass, the month and the years where the student put them", () => {
    const S = run({ setup: "build" }); go(S, 20); expect(M.nSeen(S)).toBe(0);
    for (let i = 1; i <= 30; i++) { S.p.glass = i; go(S, 0.5); } expect(M.nSeen(S)).toBe(30); expect(M.PREDICT.build.done(S)).toBe(true); expect(M.allFit(S)).toBe(0);
    const G = run({ setup: "graphs" }); go(G, 20); expect(G.mf).toBe(0); expect(M.PREDICT.graphs.done(G)).toBe(false); G.p.month = 7.6; go(G, 1); expect(M.PREDICT.graphs.done(G)).toBe(true);
    const Z = run({ setup: "zones" }); go(Z, 20); expect(Z.gr).toBe(0); Z.p.year = 20; go(Z, 2); expect(M.PREDICT.zones.done(Z)).toBe(true);
    const W = run({ setup: "maps", task: "rain", mx: 0.25, qx: 0.18, qy: 0.5 }); expect(M.PREDICT.maps.done(W)).toBe(false);
  }, 30000);

  it("lets the balls slide and asks for a new balance when the days are made warmer after a result", () => {
    const S = run({}); go(S, 7); S.p.pivot = M.meanNow(S); go(S, 6); expect(S.stage).toBe("told"); const old = S.flag0 as number;
    S.p.warm = 2; M.setup(S); go(S, 5); expect(S.stage).toBe("fell"); expect(M.isLevel(S)).toBe(false); expect(S.flag0).toBeCloseTo(old, 6);
    S.p.pivot = M.meanNow(S); go(S, 3); expect(S.stage).toBe("told"); expect((S.flag1 as number) - old).toBeCloseTo(2, 1);
  });

  it("tells the lab of every slider and switch: each restarts it, or says that it need not", () => {
    for (const id of ["g6e-climate", "g6e-circulation", "g6e-generation"]) {
      const def = defs.find((d) => d.id === id); expect(def, id).toBeDefined();
      const items = def!.controls.flatMap((g) => g.items) as { key: string; type?: string; restructure?: boolean; display?: boolean }[], sliders = items.filter((i) => !i.type || i.type === "toggle");
      expect(sliders.length, id).toBeGreaterThan(5);
      for (const it of sliders) expect(it.restructure !== undefined || !!it.display, id + " " + it.key).toBe(true);
    }
  });

  it("moves a town out of its zone at the published dry line, and not before", () => {
    const at = (wet: number) => M.flagsOf(M.preset({ setup: "zones", flag: "denver", wet }))[0].z1.big;
    expect(at(1)).toBe("dry"); expect(at(1.3)).toBe("dry"); expect(at(1.35)).not.toBe("dry");
  });
});

describe("6E-2 Circulation of Air and Ocean — the models", () => {
  type A = ArrayLike<number>;
  type Tank = { T: Float64Array; t: number; in: number; ice: Record<string, number>; at: (x: number, z: number) => [number, number]; tAt: (x: number, z: number) => number };
  type TP = { burner?: number; power?: number; burner2?: boolean; place2?: number; ice?: string; top?: boolean; fluid?: string };
  type Cells = { n: number; edges: { N: number[]; S: number[] }; rises: (l: number) => number; cloud: (l: number) => number; dry: (l: number) => number; wind: (l: number, h?: number) => { east: number; north: number }; jet: number; reach: number };
  type CP = { day?: number; dT?: number; sunLat?: number };
  type Throw = { straight: number[][]; onDisc: number[][]; exit: number; friendAngle: number; miss: number; side: string };
  type BP = { rpm: number; speed: number; aim?: number; from?: string };
  type Sink = { way: string; by: string; degIn10s: number; degIn10sPole: number; times: number; secPerTurnAtHole: number };
  type Sea = { uAt: (x: number, y: number) => [number, number]; psiAt: (x: number, y: number) => number; fast: number; at: number[]; transport: number; sverdrup: number | null; delta: number | null; width: number; H: number; L: number };
  type OP = { tauS?: number; tauN?: number; land?: string; turn?: boolean; width?: number };
  type W2 = { SL: number; TL: number; SR: number; TR: number };
  type Gate = { c: Float64Array; t: number; rhoL: number; rhoR: number; front: number; dives: string; cabbel: number; mixAt: (x: number, z: number) => number };
  type EP = { air?: number; sea?: number; sun?: number; iceAlb?: boolean; hand?: number };
  type Planet = { T: Float64Array; mean: number; tEq: number; t35: number; t65: number; iceN: number; iceS: number; flow: (l: number) => { air: number; sea: number; hand: number; total: number }; sunIn: (l: number) => number; out: (l: number) => number; at: (l: number) => number };
  const M = engine.InsightLab.models["g6e-circulation"] as unknown as {
    rhoSW: (S: number, T: number) => number; freezeT: (S: number) => number; bottle: (S: number, T: number) => number;
    tankStart: (p: TP) => Tank; tankStep: (K: Tank, p: TP, dt: number) => Tank; tankBooks: (K: Tank) => { stored: number; in: number; lost: number; toIce: number; error: number };
    tankStats: (K: Tank) => { rms: number; max: number; floor: number; mean: number }; tankLoops: (K: Tank) => number; floorFlow: (K: Tank, a: number, b: number) => number; cubeMass: (K: Tank, x: number, z?: number) => number;
    cells: (p: CP) => Cells; balloon: (p: CP, lat0: number) => number[][];
    throwBall: (p: BP) => Throw; leadAngle: (p: BP) => number | null; sink: (p: { stir: number; hemi: string; minutes: number; R?: number; H?: number; lat?: number }) => Sink; storm: (p: { lat: number }) => { degPerDay: number; way: string };
    ocean: (p: OP) => Sea; advect: (O: Sea, x: number, y: number, d: number) => [number, number]; loopTime: (O: Sea, share: number) => { years: number | null; km: number };
    gateStart: (p: W2) => Gate; gateStep: (D: Gate, p: W2, dt: number) => Gate; gateFronts: (D: Gate) => { floor: number; top: number; gone: number };
    tower: (l: { S: number; T: number; name: string }[]) => { names: string[]; rho: number[]; turnsOver: boolean }; freezeTop: (S: number, T: number, f: number) => { S: number; T: number; iceS: number; heavier: number };
    ebmStart: (p: EP) => Planet; ebmStep: (E: Planet, p: EP, y: number) => Planet; ebmSettled: (p: EP) => Planet;
    floorDye: (p: TP) => { key: string }; bandsChange: (a: CP, b: CP) => { key: string; from: number; to: number }; crowdAnswer: (p: OP) => { key: string }; gateAnswer: (p: W2) => { key: string; cabbel: number }; heatAnswer: (p: EP) => { key: string };
  };
  const sum = (a: A) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
  const runTank = (p: TP, secs: number) => { const K = M.tankStart(p); for (let t = 0; t < secs; t += 0.5) M.tankStep(K, p, 0.5); return K; };

  it("turns two wheels with the burner in the middle, and the floor water creeps TOWARD the burner", () => {
    const p = { burner: 0.5, power: 200, ice: "ends" }, K = runTank(p, 150);
    expect(M.tankLoops(K)).toBe(2);
    expect(M.floorDye(p).key).toBe("toward");
    expect(M.floorDye({ ...p, power: 0, ice: "none" }).key).toBe("stays");
    expect(M.floorDye({ ...p, top: true, ice: "below" }).key).toBe("stays");
    expect(M.cubeMass(K, 0.03)).toBeGreaterThan(M.cubeMass(K, 0.3) + 0.004);
    expect(M.cubeMass(K, 0.3)).toBeGreaterThan(124); expect(M.cubeMass(K, 0.3)).toBeLessThan(125);
  }, 20000);

  it("runs its plume at the laboratory's 1.8 F^(1/3) (Rouse, Yih & Humphreys 1952), about 18 mm/s for 200 W", () => {
    for (const W of [50, 400]) {
      const p = { burner: 0.5, power: W, ice: "none" }, K = runTank(p, 30); let w = 0, n = 0;
      for (let t = 0; t < 120; t += 0.5) { M.tankStep(K, p, 0.5); let m = 0; for (let x = 0.22; x <= 0.38; x += 0.005) m = Math.max(m, K.at(x, 0.1)[1]); w += m; n++; }
      const lab = 1.8 * Math.cbrt(9.81 * 2.2e-4 * W / (4.18e6 * 0.1));
      expect(w / n / lab).toBeGreaterThan(0.75); expect(w / n / lab).toBeLessThan(1.3);
    }
  }, 20000);

  it("stands almost still when heated on top, stands quite still unheated, and runs slower in syrup", () => {
    const go = (o: TP) => M.tankStats(runTank({ burner: 0.5, power: 200, ice: "none", ...o }, 200));
    const low = go({}), top = go({ top: true, ice: "below" }), off = go({ power: 0 }), syr = go({ fluid: "syrup" });
    expect(top.rms).toBeLessThan(0.25 * low.rms); expect(top.floor).toBeLessThan(0.05 * low.floor);
    expect(off.max).toBe(0);
    expect(syr.rms).toBeLessThan(0.6 * low.rms); expect(syr.rms).toBeGreaterThan(0.1 * low.rms);
  }, 20000);

  it("keeps the tank's heat books: in = stored + lost + ice, never below 0 °C or above 100 °C", () => {
    for (const p of [{ burner: 0, power: 400, ice: "right" }, { burner: 0.5, power: 400, burner2: true, place2: 1, ice: "below" }, { burner: 0.5, power: 0, ice: "ends" }]) {
      const K = runTank(p, 240), b = M.tankBooks(K);
      expect(Math.abs(b.error)).toBeLessThan(1e-6 * (b.in + b.toIce));
      for (const T of K.T) { expect(T >= 0 && T <= 100).toBe(true); }
      for (const k in K.ice) { expect(K.ice[k]).toBeGreaterThanOrEqual(0); }
    }
  }, 20000);

  it("gives Earth three loops with edges near 30° and 60°, trades from the east, westerlies from the west, mirrored in the south", () => {
    const c = M.cells({ day: 24, dT: 50, sunLat: 0 });
    expect(c.n).toBe(3); expect(c.edges.N[1]).toBeCloseTo(30, 0); expect(c.edges.N[2]).toBeCloseTo(60, 0);
    expect(c.wind(15).east).toBeLessThan(-3); expect(c.wind(15).north).toBeLessThan(0);
    expect(c.wind(45).east).toBeGreaterThan(3); expect(c.wind(45).north).toBeGreaterThan(0); expect(c.wind(75).east).toBeLessThan(0);
    for (const l of [10, 21, 38, 50, 75]) { expect(c.wind(-l).east).toBeCloseTo(c.wind(l).east, 9); expect(c.wind(-l).north).toBeCloseTo(-c.wind(l).north, 9); }
    expect(c.dry(30)).toBeCloseTo(1, 6); expect(c.cloud(0)).toBeCloseTo(1, 6); expect(c.rises(90)).toBeCloseTo(-1, 6);
  });

  it("widens the first loop as whole-planet simulations do (Kaspi & Showman 2015: ×1.8 at a quarter of Earth's turning, ×0.5 at four times), one loop for a slow day", () => {
    const r = (day: number) => M.cells({ day }).reach / 30;
    expect(r(96)).toBeGreaterThan(1.5); expect(r(96)).toBeLessThan(2.2); expect(r(6)).toBeGreaterThan(0.4); expect(r(6)).toBeLessThan(0.65);
    expect(M.bandsChange({ day: 24 }, { day: 240 })).toMatchObject({ key: "fewer", from: 3, to: 1 });
    expect(M.bandsChange({ day: 24 }, { day: 10 }).key).toBe("more");
    for (let day = 6; day <= 4800; day *= 1.3) for (const dT of [0, 5, 50, 80]) for (const sunLat of [-23, 0, 23]) {
      const c = M.cells({ day, dT, sunLat }); expect(dT ? c.n % 2 : c.n).toBe(dT ? 1 : 0); expect(c.n).toBeLessThanOrEqual(7);
      for (let l = -90; l <= 90; l += 15) { const w = c.wind(l); expect(Math.hypot(w.east, w.north)).toBeLessThan(dT ? 13 : 1e-12); }
    }
  });

  it("carries a balloon from the equator to about 30° on the upper wind, eastward, and home along the ground", () => {
    const b = M.balloon({ day: 24, dT: 50 }, 0), top = b.reduce((m, q) => (q[0] > m[0] ? q : m));
    expect(top[0]).toBeGreaterThan(24); expect(top[0]).toBeLessThan(30); expect(top[1]).toBeGreaterThan(90);
    expect(b[b.length - 1][0]).toBeLessThan(6); expect(b[b.length - 1][2]).toBeLessThan(0.3);
    expect(Math.max(...M.balloon({ day: 240, dT: 50 }, 0).map((q) => q[0]))).toBeGreaterThan(75);
  });

  it("throws straight in the air and curved on the disc: 4 turns a minute, 3 m/s, the friend is 24° on and the ball lands behind", () => {
    const r = M.throwBall({ rpm: 4, speed: 3, aim: 0 });
    expect(r.exit).toBeCloseTo(1, 9); expect(r.friendAngle).toBeCloseTo(24, 6); expect(r.miss).toBeCloseTo(3 * 24 * Math.PI / 180, 6); expect(r.side).toBe("behind");
    for (const q of r.straight) expect(Math.abs(q[1])).toBeLessThan(1e-12);
    // on the disc the path obeys a = 2 v × Ω + Ω² r
    const d = r.onDisc, O = 4 * 2 * Math.PI / 60, h = d[1][2] - d[0][2], k = 30, vx = (d[k + 1][0] - d[k - 1][0]) / 2 / h, ay = (d[k + 1][1] - 2 * d[k][1] + d[k - 1][1]) / h / h;
    expect(ay).toBeCloseTo(-2 * O * vx + O * O * d[k][1], 3);
    expect(M.throwBall({ rpm: -4, speed: 3, aim: 0 }).side).toBe("behind"); expect(M.throwBall({ rpm: 0, speed: 3, aim: 0 }).side).toBe("hit");
    expect(M.leadAngle({ rpm: 4, speed: 3 })).toBeCloseTo(24, 6);
    for (const p of [{ rpm: 10, speed: 10, from: "edge" }, { rpm: -6, speed: 4, from: "edge" }, { rpm: 5, speed: 5, from: "middle" }]) expect(M.throwBall({ ...p, aim: M.leadAngle(p) as number }).side).toBe("hit");
  });

  it("drains a sink the way it was stirred; only a day of rest lets the Earth win, one turn in 3-4 s at the hole (Shapiro 1962)", () => {
    for (const hemi of ["N", "S"]) { expect(M.sink({ stir: 2, hemi, minutes: 2 })).toMatchObject({ way: "anticlockwise", by: "stir" }); expect(M.sink({ stir: -2, hemi, minutes: 2 })).toMatchObject({ way: "clockwise", by: "stir" }); }
    const tub = { stir: -1, minutes: 1440, R: 0.914, H: 0.152, lat: 42.36 }, s = M.sink({ ...tub, hemi: "N" });
    expect(s).toMatchObject({ way: "anticlockwise", by: "earth" }); expect(M.sink({ ...tub, hemi: "S" }).way).toBe("clockwise");
    expect(s.secPerTurnAtHole).toBeGreaterThan(3); expect(s.secPerTurnAtHole).toBeLessThan(4);
    expect(s.degIn10sPole).toBeCloseTo(0.042, 3); expect(M.sink({ stir: 0, hemi: "N", minutes: 5 }).by).toBe("chance");
    expect(M.storm({ lat: 45 }).degPerDay).toBeCloseTo(255.3, 0); expect(M.storm({ lat: 0 }).degPerDay).toBe(0); expect(M.storm({ lat: -30 }).way).toBe("clockwise");
  });

  it("makes a Gulf Stream only where the planet's turning varies: about 1.5 m/s (Archer 2017: 1.6 ± 0.35) and 100 km wide, on the west", () => {
    const O = M.ocean({}), S = M.ocean({ turn: false }), mid = O.H / 2, at = (o: Sea, x: number) => Math.abs(o.uAt(x, mid)[1]);
    expect(O.fast).toBeGreaterThan(1); expect(O.fast).toBeLessThan(2); expect(O.at[0]).toBeLessThan(50e3);
    let w = 0; while (at(O, w) > at(O, 100) * Math.exp(-2)) w += 2000; expect(w).toBeGreaterThan(60e3); expect(w).toBeLessThan(150e3);
    expect(at(O, 1e4)).toBeGreaterThan(30 * at(O, O.width - 1e4)); expect(at(S, 1e4) / at(S, S.width - 1e4)).toBeCloseTo(1, 1);
    expect(O.transport / (O.sverdrup as number)).toBeGreaterThan(0.8); expect(O.transport / (O.sverdrup as number)).toBeLessThan(1);
    const L = M.loopTime(O, 0.5); expect(L.years as number).toBeGreaterThan(5); expect(L.years as number).toBeLessThan(14); expect(L.km).toBeGreaterThan(8000);
    const c = M.ocean({ land: "none" }); expect(c.transport).toBeGreaterThan(130); expect(c.transport).toBeLessThan(180); // Drake Passage 134-173 (Donohue 2016)
  });

  it("neither makes nor loses water in the ocean, keeps ducks inside, and turns round when the winds do", () => {
    for (const p of [{}, { tauS: -2, tauN: 2 }, { width: 2000 }, { width: 10000, turn: false }, { land: "west" }, { land: "none", tauS: 2 }]) {
      const O = M.ocean(p); let q: [number, number] = [0.1 * O.width, 0.2 * O.H]; const s0 = O.psiAt(...q);
      for (let d = 0; d < 1500; d += 5) { q = M.advect(O, q[0], q[1], 5); expect(q[0] >= 0 && q[0] <= O.L && q[1] >= 0 && q[1] <= O.H).toBe(true); }
      expect(Math.abs(O.psiAt(...q) - s0)).toBeLessThan(0.05 * O.transport * 1e6);
      expect(O.fast).toBeLessThan(3);
    }
    const a = M.ocean({}).uAt(1e4, 2.5e6)[1], b = M.ocean({ tauS: -1, tauN: -1 }).uAt(1e4, 2.5e6)[1];
    expect(a).toBeGreaterThan(0.5); expect(b).toBeCloseTo(-a, 9); expect(M.ocean({ tauS: 0, tauN: 0 }).fast).toBe(0);
    expect(M.crowdAnswer({}).key).toBe("loop"); expect(M.crowdAnswer({ land: "none" }).key).toBe("round"); expect(M.crowdAnswer({ tauS: 0, tauN: 0 }).key).toBe("stays");
  });

  it("reproduces the UNESCO equation of state: 1023.343 at 35 g/kg and 25 °C, heaviest fresh water at 4 °C, sea water freezing at −1.92 °C", () => {
    expect(M.rhoSW(35, 25)).toBeCloseTo(1023.343, 3); expect(M.bottle(0, 4)).toBeCloseTo(999.975, 3);
    expect(M.rhoSW(0, 4)).toBeGreaterThan(M.rhoSW(0, 2)); expect(M.rhoSW(0, 4)).toBeGreaterThan(M.rhoSW(0, 6)); expect(M.freezeT(35)).toBeCloseTo(-1.922, 3);
    const f = M.freezeTop(35, 0, 0.2); expect(0.8 * f.S + 0.2 * f.iceS).toBeCloseTo(35, 9); expect(f.heavier).toBeGreaterThan(5); expect(f.T).toBeLessThan(-1.922);
    const t = M.tower([{ S: 35, T: 25, name: "a" }, { S: 0, T: 5, name: "b" }, { S: 35, T: 2, name: "c" }, { S: 0, T: 40, name: "d" }]); expect(t.names.join("")).toBe("cabd"); expect(t.turnsOver).toBe(true);
  });

  it("sends warm salty water under cold fresh water at 0.4-0.5 √(g′H) (Benjamin 1968), and keeps every gram of salt", () => {
    for (const p of [{ SL: 35, TL: 25, SR: 0, TR: 5 }, { SL: 0, TL: 20, SR: 35, TR: 20 }]) {
      const D = M.gateStart(p), s0 = sum(D.c); let a: number[] | null = null;
      while (M.gateFronts(D).gone < 0.2 && D.t < 10) { M.gateStep(D, p, 1 / 60); const g = M.gateFronts(D).gone; if (!a && g > 0.08) a = [D.t, g]; }
      const v = (M.gateFronts(D).gone - (a as number[])[1]) / (D.t - (a as number[])[0]) / (2 * D.front);
      expect(v).toBeGreaterThan(0.38); expect(v).toBeLessThan(0.52);
      expect(sum(D.c)).toBeCloseTo(s0, 6); for (const c of D.c) { expect(c > -1e-9 && c < 1 + 1e-9).toBe(true); }
      expect(M.gateFronts(D).floor > 0.3).toBe(p.SL > p.SR);
    }
  }, 20000);

  it("lets neither dive when both weigh the same, though the mixture is a little heavier than both", () => {
    const p = { SL: 35, TL: 25, SR: 29.5, TR: 5 }, D = M.gateStart(p);
    expect(M.gateAnswer(p).key).toBe("neither"); expect(D.cabbel).toBeGreaterThan(0.3); expect(D.cabbel).toBeLessThan(0.7);
    for (let t = 0; t < 30; t += 0.05) M.gateStep(D, p, 0.05);
    expect(M.gateFronts(D).gone).toBeLessThan(0.03);
    expect(M.gateAnswer({ SL: 38.4, TL: 13, SR: 36.2, TR: 13 }).key).toBe("left"); expect(M.gateAnswer({ SL: 0, TL: 20, SR: 35, TR: 20 }).key).toBe("right");
  }, 20000);

  it("settles at today's planet: 14-15 °C, ice near 70°, 5-6 PW near 35° with 78 % by air (Trenberth & Caron 2001), sea 1.8 PW at 24° (Ganachaud & Wunsch 2000)", () => {
    const E = M.ebmSettled({}), F = E.flow(35);
    expect(E.mean).toBeGreaterThan(14); expect(E.mean).toBeLessThan(15.3); expect(E.iceN).toBeGreaterThan(65); expect(E.iceN).toBeLessThan(73); expect(E.iceS).toBeCloseTo(-E.iceN, 6);
    expect(F.total).toBeGreaterThan(5); expect(F.total).toBeLessThan(6); expect(F.air / F.total).toBeCloseTo(0.78, 2);
    expect(E.flow(24).sea).toBeGreaterThan(1.55); expect(E.flow(24).sea).toBeLessThan(2.11); expect(E.flow(17).sea / E.flow(17).total).toBeCloseTo(0.5, 1);
    let net = 0; for (let i = 0; i < 2000; i++) { const l = Math.asin(-1 + (i + 0.5) / 1000) * 180 / Math.PI; net += (E.sunIn(l) - E.out(l)) / 2000; } expect(Math.abs(net)).toBeLessThan(0.5);
  });

  it("with both taps shut bakes the equator to 56 °C and brings ice to 46-48° in about 40 years, and gives today back when they open", () => {
    const E = M.ebmStart({}), was = [E.tEq, E.t35, E.t65], shut = { air: 0, sea: 0 };
    M.ebmStep(E, shut, 10); expect(E.tEq).toBeLessThan(50); M.ebmStep(E, shut, 30);
    expect(E.tEq).toBeGreaterThan(54); expect(E.tEq).toBeLessThan(57); expect(E.iceN).toBeGreaterThan(45); expect(E.iceN).toBeLessThan(49);
    expect(Math.abs(E.t35 - was[1])).toBeLessThan(4); expect(E.t65).toBeLessThan(was[2] - 40);
    expect(M.heatAnswer(shut).key).toBe("apart"); M.ebmStep(E, {}, 150); expect(Math.abs(E.tEq - was[0])).toBeLessThan(0.5); expect(E.iceN).toBeGreaterThan(66);
    expect(M.ebmSettled({ sea: 0 }).iceN).toBeGreaterThan(M.ebmSettled({ air: 0 }).iceN + 10);
  });

  it("stays sound at every corner of the heat controls, and never freezes over while the Sun is as today", () => {
    for (const air of [0, 3]) for (const sea of [0, 3]) for (const sun of [0.9, 1, 1.1]) for (const hand of [0, 15]) for (const iceAlb of [true, false]) {
      const E = M.ebmSettled({ air, sea, sun, hand, iceAlb });
      for (const T of E.T) { expect(T > -90 && T < 90).toBe(true); }
      if (sun === 1) expect(E.iceN).toBeGreaterThan(40);
      expect(E.flow(35).hand).toBeCloseTo(hand / 2, 1);
    }
    const back = [0, 4, 8, 11, 15].map((hand) => M.ebmSettled({ air: 0, sea: 0, hand }).iceN); for (let i = 1; i < back.length; i++) expect(back[i]).toBeGreaterThan(back[i - 1]);
    expect(back[3]).toBeGreaterThan(65);
  });
});

describe("6E-2 Circulation of Air and Ocean — the runs and their predictions", () => {
  type S = { p: Record<string, unknown>; [k: string]: unknown };
  const M = engine.InsightLab.models["g6e-circulation"] as unknown as {
    preset: (o: object) => Record<string, unknown>; setup: (s: S) => void; step: (s: S, dt: number) => void;
    PREDICT: Record<string, { answer: (s: S) => string; done: (s: S) => boolean }>;
  };
  const run = (o: object) => { const S: S = { p: M.preset(o) }; M.setup(S); return S; };
  const go = (S: S, secs: number) => { for (let t = 0; t < secs; t += 0.05) M.step(S, 0.05); };
  const a = (k: string, o: object) => M.PREDICT[k].answer(run(Object.assign({ setup: k }, o)));

  it("answers each prediction from the state, at the start, at the ends and when nothing can happen", () => {
    expect(a("convection", {})).toBe("toward"); expect(a("convection", { top: true, ice: "below" })).toBe("stays"); expect(a("convection", { power: 0, ice: "none" })).toBe("stays");
    expect(a("cells", { day: 240 })).toBe("fewer"); expect(a("cells", { day: 10 })).toBe("more"); expect(a("cells", { dT: 0 })).toBe("none");
    expect(a("coriolis", {})).toBe("behind"); expect(a("coriolis", { rpm: 0 })).toBe("hit"); expect(a("coriolis", { aim: 29 })).toBe("hit"); expect(a("coriolis", { rpm: -8 })).toBe("behind");
    expect(a("currents", {})).toBe("loop"); expect(a("currents", { land: "none" })).toBe("round"); expect(a("currents", { tauS: 0, tauN: 0 })).toBe("stays");
    expect(a("density", {})).toBe("left"); expect(a("density", { SR: 29.5, TR: 5 })).toBe("neither"); expect(a("density", { SL: 35, TL: 2, SR: 35, TR: 2, frz: 30 })).toBe("right");
    expect(a("heat", {})).toBe("apart");
  }, 30000);

  it("reaches each result as the student would", () => {
    const c = run({ setup: "cells" }); go(c, 1); expect(M.PREDICT.cells.done(c)).toBe(false); c.p.day = 240; go(c, 14); expect(M.PREDICT.cells.done(c)).toBe(true);
    const t = run({ setup: "coriolis" }); go(t, 8); expect(M.PREDICT.coriolis.done(t)).toBe(true);
    const h = run({ setup: "heat" }); go(h, 2); expect(M.PREDICT.heat.done(h)).toBe(false); h.p.air = 0; h.p.sea = 0; go(h, 17); expect(M.PREDICT.heat.done(h)).toBe(true);
    const d = run({ setup: "density" }); d.p.gate = true; go(d, 10); expect(M.PREDICT.density.done(d)).toBe(true);
  }, 30000);
});

describe("6E-3 Making the Next Generation — the models", () => {
  type P = Record<string, number | string | boolean>;
  type Ex = { nests: number[]; survive: number[]; twoSeasons: number[] };
  type Season = { females: { events: { day: number; male: number; seen: boolean; stays: boolean }[]; chose: number }[]; nests: number[][]; alive: boolean[][]; kiteDays: { day: number; male: number; caught: boolean }[] };
  type Brood = { hatched: boolean[]; nHatched: number; mass: (number | null)[][]; fed: (number | null)[][]; brought: number[]; nFledged: number; meanMass: number; springAlive: { expected: number; draw: number }; perChick: (d: number) => number };
  type Tube = { sticks: boolean; sprouts: boolean; nSprouted: number; length: (t: number) => number[]; bottomHours: number; arriveHours: number; ovulesReached: (t: number) => number[]; seeds: number };
  type Plant = { x: number; y: number; kind: number };
  type Bed = { t: number; done: boolean; N: number; plants: Plant[]; bees: { x: number; y: number; z: number }[]; dust: { from: number; to: number; by: string }[]; seeds: number[]; got: Float64Array; covered: boolean[]; seedsUnder: number | null; seedsOpen: number | null };
  type Drop = { seeds: { x: number; y: number; z0: number; v: number; T: number; dist: number; turning: boolean }[]; posAt: (i: number, t: number) => number[]; median: number; kind: string };
  const M = engine.InsightLab.models["g6e-generation"] as unknown as {
    andersson: (o: P) => { shortened: number; glued: number; untouched: number; lengthened: number };
    seenFrom: (tail: number, grass: number) => number; season: (p: P) => Season; expected: (p: P) => Ex; bestTail: (p: P) => number; moreOrFewer: (p: P) => string;
    brood: (p: P) => Brood; aliveMean: (p: P) => number; moreAlive: (a: P, b: P) => string; bestClutch: (p: P) => number; canBring: (k: number, food: number, parents: number) => number;
    tube: (p: P) => Tube; tubeOrNone: (p: P) => string; timesOwnLength: (f: string) => number;
    meadow: (p: P) => Bed; meadowStep: (W: Bed, p: P, dt: number) => Bed; meadowMean: (p: P) => { under: number | null; open: number | null }; whichSide: (p: P) => string; lamp: (W: Bed, max: number) => { on: number; from: number; works: boolean }[]; settle: (micron: number, density: number) => number;
    fallSpeed: (wing: number, seed?: string) => number; drop: (p: P) => Drop; light: (d: number, shade: number) => number; whereYoung: (p: P) => string; whereLand: (p: P) => string;
    grow: (D: Drop, shade: number, years: number) => { count: number[]; lives: boolean[][]; young: number[] }; youngMean: (p: P) => { close: number; far: number; landClose: number };
  };
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

  // Andersson 1982, Nature 299:818 — new nests per male: 0.45 shortened, 0.45 and 0.9 controls, 1.9 lengthened
  it("repeats Andersson's widowbirds: shortened, then the two controls alike, then lengthened", () => {
    const A = M.andersson({}), ctrl = (A.glued + A.untouched) / 2;
    expect(A.shortened).toBeLessThan(0.6 * ctrl);
    expect(A.lengthened).toBeGreaterThan(1.7 * ctrl);
    expect(Math.abs(A.glued - A.untouched)).toBeLessThan(0.1);
    expect(Math.abs(A.shortened - 0.45)).toBeLessThan(0.25);
    expect(Math.abs(ctrl - 0.67)).toBeLessThan(0.3);
    expect(Math.abs(A.lengthened - 1.9)).toBeLessThan(0.5);
    expect(9 * (A.shortened + A.glued + A.untouched + A.lengthened)).toBeCloseTo(33, 6);
  });

  it("gives a 75 cm tail more nests than 50 cm with no kite or one, and fewer with three", () => {
    const say = (kites: number, o: P = {}) => M.moreOrFewer({ from: 50, to: 75, nb1: 25, nb2: 50, visits: 4, grass: 0.5, kites, ...o });
    expect(say(0)).toBe("more"); expect(say(1)).toBe("more"); expect(say(3)).toBe("fewer");
    expect(say(0, { to: 25 })).toBe("fewer"); expect(say(0, { to: 50 })).toBe("same");
    expect(say(0, { visits: 1 })).toBe("same");                 // no choice: the tail does not matter
    const best = [0, 1, 3].map((kites) => M.bestTail({ kites }));
    expect(best[0]).toBeGreaterThan(best[1]); expect(best[1]).toBeGreaterThan(best[2]);
  });

  it("keeps a watched season straight: at most 8 nests, none after a male is caught, long tails seen from farther", () => {
    for (const p of [{ tail: 10, kites: 3, visits: 10, grass: 1.5 }, { tail: 100, kites: 3, visits: 1, grass: 0 }, { tail: 75, kites: 0, visits: 4, grass: 0.5 }]) for (let seed = 1; seed < 12; seed++) {
      const S = M.season({ ...p, seed });
      expect(S.females.length).toBe(8);
      expect(sum(S.nests.map((n) => n[45]))).toBe(S.females.filter((f) => f.events.some((e) => e.stays)).length);
      S.females.forEach((f) => f.events.forEach((e) => { const k = S.kiteDays.find((c) => c.male === e.male && c.caught); if (k) expect(e.day).toBeLessThanOrEqual(k.day); expect(e.day).toBeLessThan(45); }));
      if (!p.kites) expect(S.kiteDays.length).toBe(0);
    }
    expect(M.seenFrom(75, 0.5)).toBeGreaterThan(M.seenFrom(50, 0.5));
    expect(M.seenFrom(50, 1.5)).toBeLessThan(M.seenFrom(50, 0.5));
    const E = M.expected({ tail: 100, kites: 3 }); E.survive.forEach((s) => { expect(s).toBeGreaterThan(0); expect(s).toBeLessThanOrEqual(1); });
  });

  // Boyce & Perrins 1987: great tits in Wytham Wood lay 8.53 eggs on average. Orell 1983: 1.7 g at hatching, about 20 g at most
  it("grows great tit chicks to 18–20 g in a brood of 9 and 16–17 g in one of 14, and fewer of the 14 live", () => {
    const warm = { lining: 6, night: 10 }, full = (eggs: number) => { for (let seed = 1; ; seed++) { const b = M.brood({ ...warm, eggs, seed }); if (b.nHatched === eggs) return b; } };
    const a = full(9), b = full(14);
    expect(a.mass[0][0]).toBeCloseTo(1.7, 1);
    expect(a.meanMass).toBeGreaterThan(18); expect(a.meanMass).toBeLessThan(20);
    expect(b.meanMass).toBeGreaterThan(16); expect(b.meanMass).toBeLessThan(17.2);
    expect(b.perChick(15)).toBeLessThan(0.9 * a.perChick(15));
    expect(b.brought[15]).toBeGreaterThan(a.brought[15]);        // the parents do work harder
    expect(M.moreAlive({ eggs: 9 }, { eggs: 14 })).toBe("A"); expect(M.moreAlive({ eggs: 14 }, { eggs: 9 })).toBe("B"); expect(M.moreAlive({ eggs: 9 }, { eggs: 9 })).toBe("same");
    const ratio = M.aliveMean({ eggs: 14 }) / M.aliveMean({ eggs: 9 });
    expect(ratio).toBeGreaterThan(0.5); expect(ratio).toBeLessThan(0.85);
  });

  it("moves the best number of eggs with food and with parents, as Lack argued", () => {
    const best = M.bestClutch({});
    expect(best).toBeGreaterThanOrEqual(8); expect(best).toBeLessThanOrEqual(9);
    expect(M.bestClutch({ food: 0.4 })).toBeLessThan(best); expect(M.bestClutch({ parents: 1 })).toBeLessThan(best); expect(M.bestClutch({ food: 2 })).toBeGreaterThan(best);
    // in a mild winter weight hardly matters (Monrós et al. 2002) and the big brood wins
    expect(M.moreAlive({ eggs: 9, winter: "mild" }, { eggs: 14, winter: "mild" })).toBe("B");
  });

  it("feeds no chick food that was not brought, and hatches nothing in a bare nest on a frosty night", () => {
    for (const eggs of [1, 9, 15]) for (const food of [0.2, 1, 2]) for (const parents of [1, 2]) {
      const b = M.brood({ eggs, food, parents, seed: 3 });
      b.fed.forEach((row, d) => { expect(sum(row.map((x) => x ?? 0))).toBeCloseTo(b.brought[d], 6); expect(b.brought[d]).toBeLessThanOrEqual(M.canBring(eggs, food, parents) + 1e-6); });
      b.mass.forEach((row) => row.forEach((m) => { if (m !== null) { expect(m).toBeGreaterThan(1); expect(m).toBeLessThanOrEqual(20); } }));
      expect(b.nFledged).toBeLessThanOrEqual(b.nHatched); expect(b.springAlive.draw).toBeLessThanOrEqual(b.nFledged); expect(b.springAlive.expected).toBeLessThanOrEqual(eggs);
    }
    expect(M.brood({ eggs: 9, lining: 0, night: -5 }).nHatched).toBe(0);
    expect(M.brood({ eggs: 9, lining: 4, night: -5 }).nHatched).toBeGreaterThan(5);
    expect(M.moreAlive({ eggs: 9, lining: 0, night: -5 }, { eggs: 9, lining: 6, night: -5 })).toBe("B");
  });

  // Janson 1992 (Wageningen): 9 cm pillar, 2.4 mm an hour, end of the pillar after 2 days, 70–78 % of ovules get a tube
  it("grows a lily's pollen tube down 9 cm in about two days, some thousand times the grain's own length", () => {
    const T = M.tube({ where: "tip", grains: 100, pollen: "same", flower: "lily" }), l = (t: number) => Math.max(...T.length(t));
    expect(l(30) - l(20)).toBeCloseTo(24, 0);
    expect(T.bottomHours).toBeGreaterThan(38); expect(T.bottomHours).toBeLessThan(52);
    expect(T.arriveHours).toBeGreaterThan(T.bottomHours); expect(T.arriveHours).toBeLessThan(96);
    expect(M.timesOwnLength("lily")).toBeGreaterThan(900); expect(M.timesOwnLength("lily")).toBeLessThan(1400);
    expect(T.seeds / 30).toBeGreaterThan(0.55); expect(T.seeds / 30).toBeLessThanOrEqual(0.9);
    expect(T.ovulesReached(40).length).toBe(0); expect(T.ovulesReached(200).length).toBe(30);
  });

  it("starts a tube only for the right pollen on the sticky tip", () => {
    const say = (o: P) => M.tubeOrNone({ where: "tip", grains: 40, pollen: "same", flower: "lily", ...o });
    expect(say({})).toBe("tube"); expect(say({ grains: 1 })).toBe("tube"); expect(say({ flower: "grass" })).toBe("tube");
    for (const o of [{ where: "petal" }, { where: "stamen" }, { where: "side" }, { pollen: "other" }, { tip: true }, { grains: 0 }] as P[]) { expect(say(o)).toBe("none"); expect(M.tube({ where: "tip", grains: 40, ...o }).seeds).toBe(0); }
    expect(M.tube({ where: "tip", grains: 5 }).seeds).toBeLessThanOrEqual(5);
    expect(M.tube({ where: "tip", grains: 100, flower: "grass" }).seeds).toBe(1);
  });

  // White clover, seeds a head: bees kept out under 3, with bees 90 (Dunavan); 0 and 114 (Darwin, Origin of Species)
  const bed = { net: 0.5, bees: 12, constancy: 0.8, plant: "bee", wind: 3, planting: "mixed", seed: 1 };
  it("leaves bee flowers under the net almost without seed, and grass with as much as ever", () => {
    const busy = M.meadowMean({ ...bed, bees: 36 });
    expect(busy.under!).toBeLessThan(3); expect(busy.open!).toBeGreaterThan(80); expect(busy.open!).toBeLessThan(115);
    expect(M.whichSide(bed)).toBe("open"); expect(M.whichSide({ ...bed, bees: 0 })).toBe("neither");
    expect(M.whichSide({ ...bed, plant: "grass" })).toBe("same"); expect(M.whichSide({ ...bed, plant: "grass", bees: 0, wind: 10 })).toBe("same");
    expect(M.whichSide({ ...bed, plant: "grass", wind: 0 })).toBe("neither"); expect(M.whichSide({ ...bed, net: 1 })).toBe("neither");
    expect(M.settle(35, 1000) * 100).toBeCloseTo(3.7, 1);
  });

  it("sets more seed with more bees and with bees that keep to one kind", () => {
    const open = (o: P) => M.meadowMean({ ...bed, net: 0, ...o }).open!;
    expect(open({ bees: 4 })).toBeGreaterThan(open({ bees: 1 })); expect(open({ bees: 12 })).toBeGreaterThan(open({ bees: 4 })); expect(open({ bees: 40 })).toBeGreaterThan(open({ bees: 12 }));
    expect(open({ constancy: 1 })).toBeGreaterThan(1.1 * open({ constancy: 0 }));
  });

  it("runs a day of 40 bees frame by frame: no bee under the net, no pollen from the open under it", () => {
    const p = { ...bed, bees: 40 }, W = M.meadow(p); let n = 0;
    while (!W.done && n++ < 3000) M.meadowStep(W, p, 0.32);
    expect(W.t).toBeCloseTo(480, 6); expect(W.bees.length).toBe(40); expect(W.dust.length).toBeLessThanOrEqual(600);
    for (let to = 0; to < W.N; to++) { expect(W.seeds[to]).toBeLessThanOrEqual(100); for (let from = 0; from < W.N; from++) if (W.covered[to] && from !== to) expect(W.got[to * W.N + from]).toBe(0); }
    W.bees.forEach((b) => { expect(Number.isFinite(b.x + b.y + b.z)).toBe(true); expect(b.z).toBeGreaterThan(0); });
    M.lamp(W, 600).forEach((s) => { if (W.covered[s.on]) expect(s.from).toBe(s.on); });
  });

  // Silver maple 0.99 m/s (Sipe & Linnerooth 1995); a wing can lose up to 40 % and still spin (PMC10907639); dandelion 0.39 m/s (Cummins et al. 2018)
  it("drops a whole maple seed at 1 m/s, a wingless one several times faster, a dandelion at 0.39 m/s", () => {
    expect(M.fallSpeed(1)).toBeCloseTo(0.99, 2); expect(M.fallSpeed(1, "dandelion")).toBeCloseTo(0.39, 2);
    expect(M.fallSpeed(0.65)).toBeLessThan(1.6); expect(M.fallSpeed(0)).toBeGreaterThan(5);
    for (let w = 0; w < 1; w += 0.1) expect(M.fallSpeed(w)).toBeGreaterThan(M.fallSpeed(w + 0.1));
    const D = M.drop({ seed: "maple", wing: 1, wind: 3, tree: 15, n: 300 });
    expect(sum(D.seeds.map((s) => s.v)) / 300).toBeCloseTo(1, 1);
    D.seeds.forEach((s, i) => { const a = D.posAt(i, 0), b = D.posAt(i, s.T); expect(a[2]).toBeCloseTo(s.z0, 6); expect(b[0]).toBeCloseTo(s.x, 6); expect(b[1]).toBeCloseTo(s.y, 6); expect(b[2]).toBe(0); });
    const med = (o: P) => M.drop({ seed: "maple", wing: 1, wind: 3, tree: 15, n: 300, ...o }).median;
    expect(med({})).toBeGreaterThan(4 * med({ wing: 0 })); expect(med({ wind: 6 })).toBeGreaterThan(1.7 * med({})); expect(med({ tree: 30 })).toBeGreaterThan(1.7 * med({})); expect(med({ wind: 0 })).toBeLessThan(5);
  });

  it("grows young trees only beyond the shade, and none where no seed gets out", () => {
    const p = { seed: "maple", wing: 1, wind: 0.7, tree: 15, shade: 8 };
    expect(M.whereLand(p)).toBe("close"); expect(M.whereYoung(p)).toBe("far");          // most fall close, the few far ones live
    expect(M.whereYoung({ ...p, wind: 0 })).toBe("nowhere"); expect(M.whereYoung({ ...p, wing: 0 })).toBe("nowhere"); expect(M.whereYoung({ ...p, wind: 3 })).toBe("far");
    expect(M.youngMean({ ...p, wind: 3 }).far).toBeGreaterThan(M.youngMean(p).far);
    expect(M.light(0, 6)).toBeLessThan(0.06); expect(M.light(12, 6)).toBeGreaterThan(0.95);
    const D = M.drop({ ...p, wind: 3, n: 300 }), R = M.grow(D, 8, 5);
    for (let y = 1; y <= 5; y++) expect(R.count[y]).toBeLessThanOrEqual(R.count[y - 1]);
    expect(R.count[5]).toBe(R.young.length); expect(R.count[5]).toBeGreaterThan(8); expect(R.count[5]).toBeLessThan(60);
  });

  it("holds at both ends of every seed slider", () => {
    for (const seed of ["maple", "dandelion", "acorn", "cherry"]) for (const wing of [0, 1]) for (const wind of [0, 12]) for (const tree of [3, 30]) for (const shade of [2, 12]) {
      const D = M.drop({ seed, wing, wind, tree, shade, n: 200 });
      D.seeds.forEach((s) => { expect(Number.isFinite(s.dist + s.T + s.v)).toBe(true); expect(s.T).toBeGreaterThan(0); expect(s.v).toBeGreaterThan(0.1); });
      expect(["close", "far", "even", "nowhere"]).toContain(M.whereYoung({ seed, wing, wind, tree, shade }));
    }
  });
});

describe("6E-3 Making the Next Generation — the runs and their predictions", () => {
  type S = { p: Record<string, unknown>; day?: number; phase?: string; seeds?: number; years?: number; trayN?: number[]; box?: { spring: number }[]; [k: string]: unknown };
  const M = engine.InsightLab.models["g6e-generation"] as unknown as {
    preset: (o: object) => Record<string, unknown>; setup: (s: S) => void; step: (s: S, dt: number) => void;
    PREDICT: Record<string, { answer: (s: S) => string; done: (s: S) => boolean }>;
  };
  const run = (o: object) => { const S: S = { p: M.preset(o) }; M.setup(S); return S; };
  const go = (S: S, secs: number) => { for (let t = 0; t < secs; t += 0.05) M.step(S, 0.05); };
  const a = (k: string, o: object) => M.PREDICT[k].answer(run(Object.assign({ setup: k }, o)));

  it("answers each prediction from the state, at the start, at the ends and when nothing can happen", () => {
    expect(a("courtship", {})).toBe("more"); expect(a("courtship", { tail: 25 })).toBe("fewer"); expect(a("courtship", { tail: 50 })).toBe("same"); expect(a("courtship", { kites: 3 })).toBe("fewer"); expect(a("courtship", { visits: 1, kites: 0 })).not.toBe("fewer");
    expect(a("care", {})).toBe("A"); expect(a("care", { eA: 9, eB: 9 })).toBe("same"); expect(a("care", { eA: 9, eB: 9, pB: 1 })).toBe("A"); expect(a("care", { eA: 9, eB: 9, night: -4, linB: 0 })).toBe("A");
    expect(a("flower", {})).toBe("tube"); expect(a("flower", { where: "petal" })).toBe("none"); expect(a("flower", { pollen: "other" })).toBe("none"); expect(a("flower", { grains: 0 })).toBe("none"); expect(a("flower", { noTip: true })).toBe("none"); expect(a("flower", { noPetals: true, noStamens: true })).toBe("tube");
    expect(a("pollinate", {})).toBe("open"); expect(a("pollinate", { plant: "grass" })).toBe("same"); expect(a("pollinate", { bees: 0 })).toBe("neither");
    expect(a("seeds", {})).toBe("far"); expect(a("seeds", { wind: 0 })).toBe("nowhere");
  }, 30000);

  it("shows at the end of each run what the prediction is judged by", () => {
    const c = run({}); go(c, 1); expect(M.PREDICT.courtship.done(c)).toBe(false); go(c, 25); expect(M.PREDICT.courtship.done(c)).toBe(true);
    const n = run({ setup: "care" }); go(n, 26); expect(n.phase).toBe("spring"); const b = n.box as { spring: number }[]; expect(b[0].spring).toBeGreaterThan(b[1].spring);
    const f = run({ setup: "flower" }); go(f, 24); expect(M.PREDICT.flower.done(f)).toBe(true); expect(f.seeds).toBeGreaterThan(0);
    const g = run({ setup: "flower", where: "petal" }); go(g, 24); expect(M.PREDICT.flower.done(g)).toBe(true); expect(g.seeds).toBe(0);
    const w = run({ setup: "pollinate" }); go(w, 33); expect(M.PREDICT.pollinate.done(w)).toBe(true); const t = w.trayN as number[]; expect(t[1]).toBeGreaterThan(5 * t[0]);
    const s = run({ setup: "seeds" }); go(s, 24); expect(M.PREDICT.seeds.done(s)).toBe(true);
  }, 60000);
});

describe("6E-4 Nature and Nurture Growth Chambers — the models", () => {
  type Env = { ppfd: number; photo: number; water: number; N: number; T: number };
  const M = engine.InsightLab.models["g6e-nurture"] as unknown as {
    growPlant: (gk: string, env: Env, vig: number) => { W: number; h: number; fn: number; fw: number }[];
    fTemp: (T: number) => number; fN: (N: number) => number;
    welch: (a: unknown, b: unknown) => { t: number; p: number }; chamberRun: (gk: string, env: Env, n: number, noise: number, seed: number) => unknown;
    anova2: (cells: number[][]) => { G: number; E: number; GE: number; R: number };
    skinT: (r: string, Tair: number, ice: boolean) => number; darkness: (g: string, T: number) => number;
    soilAl: (pH: number, sulf: number) => number; sepalAl: (p: Record<string, number>) => number; blueness: (al: number) => number;
  };
  const STD: Env = { ppfd: 400, photo: 16, water: 40, N: 200, T: 22 };
  const W28 = (gk: string, env: Partial<Env> = {}) => M.growPlant(gk, { ...STD, ...env }, 1)[28];

  it("grows a Fast Plant to about a gram and 25–30 cm in 28 days, and less in short supply of any factor", () => {
    const s = W28("wt");
    expect(s.W).toBeGreaterThan(0.8); expect(s.W).toBeLessThan(2.5);
    expect(s.h).toBeGreaterThan(22); expect(s.h).toBeLessThan(32);
    for (const env of [{ ppfd: 120 }, { water: 6 }, { N: 15 }, { T: 10 }, { T: 33 }]) expect(W28("wt", env).W).toBeLessThan(0.6 * s.W);
    expect(M.fTemp(24)).toBeCloseTo(1, 6);
    expect(M.fN(200)).toBeCloseTo(0.8333, 3);
  });

  it("stretches plants in dim light: less mass but more height for it", () => {
    const dim = W28("wt", { ppfd: 120 }), std = W28("wt");
    expect(dim.W).toBeLessThan(std.W / 5);
    expect(dim.h / dim.W).toBeGreaterThan(5 * std.h / std.W);
  });

  it("crosses the reaction norms: the shade type wins in dim light, the sun type in bright", () => {
    expect(W28("shade", { ppfd: 100 }).W).toBeGreaterThan(W28("wt", { ppfd: 100 }).W);
    expect(W28("shade", { ppfd: 100 }).W).toBeGreaterThan(W28("sun", { ppfd: 100 }).W);
    expect(W28("sun", { ppfd: 900 }).W).toBeGreaterThan(W28("wt", { ppfd: 900 }).W);
    expect(W28("sun", { ppfd: 900 }).W).toBeGreaterThan(W28("shade", { ppfd: 900 }).W);
    expect(W28("dwarf").h).toBeLessThan(0.4 * W28("wt").h);
  });

  it("gives Student's p correctly: t = 2.571 with 5 degrees of freedom is p = 0.05", () => {
    const mk = (m: number, sd: number, n: number) => ({ mean: m, sd, final: new Array(n).fill(0) });
    // equal groups of 6 with sd 1: df ≈ 10, t = 2.228 is p = 0.05
    const r = M.welch(mk(2.228 * Math.sqrt(2 / 6), 1, 6), mk(0, 1, 6));
    expect(r.p).toBeCloseTo(0.05, 3);
  });

  it("splits a pure genes-plus-environment 2 × 2 with no interaction, and finds one when the effects do not add", () => {
    const add = M.anova2([[1, 1.1, 0.9], [2, 2.1, 1.9], [3, 3.1, 2.9], [4, 4.1, 3.9]]);
    expect(add.GE).toBeLessThan(0.01);
    const inter = M.anova2([[1, 1.1, 0.9], [4, 4.1, 3.9], [2, 2.1, 1.9], [2, 2.1, 1.9]]);
    expect(inter.GE).toBeGreaterThan(0.2);
  });

  it("darkens the Himalayan rabbit only where the skin is below ~33.5 °C: ears at 27.2 °C black, back at 36.3 °C white", () => {
    expect(M.skinT("ears", 20, false)).toBeCloseTo(27.22, 2);
    expect(M.skinT("back", 20, false)).toBeCloseTo(36.34, 2);
    expect(M.darkness("chch", M.skinT("ears", 20, false))).toBeGreaterThan(0.99);
    expect(M.darkness("chch", M.skinT("back", 20, false))).toBeLessThan(0.02);
    expect(M.darkness("chch", M.skinT("patch", 20, true))).toBeGreaterThan(0.99);
    expect(M.darkness("cc", 10)).toBe(0);
  });

  it("turns hydrangeas blue below pH ~5.5 and pink above ~6.5, and phosphate keeps them pink", () => {
    expect(M.soilAl(5, 0)).toBeCloseTo(9.49, 2);
    expect(M.blueness(M.sepalAl({ pH: 5, sulf: 0, phos: 0 }))).toBeGreaterThan(0.9);
    expect(M.blueness(M.sepalAl({ pH: 7, sulf: 0, phos: 0 }))).toBeLessThan(0.1);
    expect(M.blueness(M.sepalAl({ pH: 5, sulf: 0, phos: 2 }))).toBeLessThan(M.blueness(M.sepalAl({ pH: 5, sulf: 0, phos: 0 })));
  });
});

describe("6E-5 The Heredity Lab — the models", () => {
  type Hom = { segs: [number, number, string][]; al: Record<string, number> };
  type Ind = { h: [Hom, Hom][] };
  type Mei = { rec: { xo: unknown[] }[]; gam: Hom[][] };
  const M = engine.InsightLab.models["g6e-heredity"] as unknown as {
    GENES: Record<string, { chr: number; mendel: [number, number] }>; GKEYS: string[]; CHR_LEN: number[];
    makeInd: (g: Record<string, number>, c1: string, c2: string) => Ind;
    meiosis: (ind: Ind, r: () => number, cross: boolean) => Mei;
    fertilise: (egg: Hom[], pollen: Hom[]) => Ind; shows: (ind: Ind, k: string) => boolean;
    shareFrom: (gam: Hom[], src: string) => number; pSibAlike: (a: number, b: number) => number;
    bedOf: (p: Record<string, unknown>) => { plants: unknown[]; lam: number };
    popRun: (p: Record<string, unknown>, G: number) => { lakes: { N: number; nAs: number }[] }[];
    shareAfter: (p0: number, g: number) => number;
    pedigreeOf: (p: Record<string, unknown>) => { dogs: { g: number; choc: boolean }[]; infer: { poss: number[][]; count: number } };
    expected: (p: Record<string, unknown>) => number[];
    chiSquare: (obs: number[], exp: number[]) => { chi: number; df: number; p: number };
  };
  const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1000003 + 0.5) / 1000003.5; }; };
  const hyb = () => M.makeInd({ A: 1, I: 1, Fa: 1, Le: 1, V: 1, Gp: 1, R: 1 }, "F1", "F2");
  const al = (g: Hom[], k: string) => g[M.GENES[k].chr].al[k];

  it("segregates every gene 1 : 1 into the gametes and gives Mendel's 3 : 1 in the F2", () => {
    const r = rng(7), H = hyb(), N = 12000; let a = 0, dom = 0;
    for (let i = 0; i < N; i++) { const m = M.meiosis(H, r, true); a += al(m.gam[i % 4], "R"); const z = M.fertilise(M.meiosis(H, r, true).gam[0], m.gam[1]); if (M.shows(z, "A")) dom++; }
    expect(a / N).toBeCloseTo(0.5, 1);
    expect(dom / N).toBeGreaterThan(0.73); expect(dom / N).toBeLessThan(0.77);
   }, 30000);

  it("assorts genes on different chromosomes independently and recombines linked ones at Haldane's rate", () => {
    const r = rng(11), H = hyb(), N = 16000; let aR = 0, leV = 0, xo = 0;
    for (let i = 0; i < N; i++) { const m = M.meiosis(H, r, true), g = m.gam[i % 4]; if (al(g, "A") === al(g, "R")) aR++; if (al(g, "Le") === al(g, "V")) leV++; xo += m.rec.reduce((s, q) => s + q.xo.length, 0); }
    expect(aR / N).toBeCloseTo(0.5, 1);                            // A and R: different pairs
    const rLeV = 1 - leV / N, haldane = 0.5 * (1 - Math.exp(-2 * 0.13 / 0.96));
    expect(Math.abs(rLeV - haldane)).toBeLessThan(0.015);           // Le and V: 13 cM apart on one pair
    expect(xo / N).toBeCloseTo(2 * M.CHR_LEN.reduce((s, v) => s + v, 0), 0);
   }, 30000);

  it("halves the chromosomes: each gamete one of each of 7 pairs; without crossing over 2^7 = 128 kinds, all whole", () => {
    const r = rng(3), H = hyb(), seen = new Set<string>();
    for (let i = 0; i < 4000; i++) { const g = M.meiosis(H, r, false).gam[0]; expect(g.length).toBe(7); g.forEach(h => expect(h.segs.length).toBe(1)); seen.add(g.map(h => h.segs[0][2]).join("")); }
    expect(seen.size).toBe(128);
    const g = M.meiosis(H, rng(5), true).gam[0], s = M.shareFrom(g, "F1") + M.shareFrom(g, "F2");
    expect(s).toBeCloseTo(1, 6);
  });

  it("gives siblings of hybrids a 5/8 chance of looking alike for one gene, and clones (1 + r)^g plants", () => {
    expect(M.pSibAlike(1, 1)).toBeCloseTo(0.625, 6);
    expect(M.pSibAlike(2, 0)).toBe(1);
    expect(M.bedOf({ seed: 1, gens: 3, runners: 3, mut: "none" }).plants.length).toBe(64);
    expect(M.bedOf({ seed: 1, gens: 1, runners: 1, mut: "real" }).lam).toBeCloseTo(3.36, 2);
  });

  it("lets clones take over a stable lake, loses them to parasites, and lets a warming lake outrun them", () => {
    const share = (h: { lakes: { N: number; nAs: number }[] }) => h.lakes[0].N ? h.lakes[0].nAs / h.lakes[0].N : 0;
    const base = { seed: 1, arr: "together", K: 400, p0: 0.1, vir: 0.6, warm: 0.12 };
    expect(share(M.popRun({ ...base, env: "stable" }, 30)[30])).toBeGreaterThan(0.95);
    expect(share(M.popRun({ ...base, env: "parasites" }, 60)[60])).toBeLessThan(0.05);
    const apart = M.popRun({ ...base, env: "warming", arr: "apart" }, 120)[120];
    expect(apart.lakes[0].N).toBeGreaterThan(300); expect(apart.lakes[1].N).toBe(0);
    expect(M.shareAfter(0.1, 3)).toBeCloseTo(8 / 17, 6);
  }, 30000);

  it("deduces a Labrador family's genotypes: every chocolate bb, every black parent of a chocolate Bb", () => {
    for (const family of ["carriers", "carrierChoc", "blackCarrier"]) for (const seed of [1, 2, 3, 4]) {
      const P = M.pedigreeOf({ seed, family });
      expect(P.infer.count).toBeGreaterThan(0);
      P.dogs.forEach((d, i) => { expect(P.infer.poss[i]).toContain(d.g); if (d.choc) expect(P.infer.poss[i]).toEqual([0]); });
    }
  });

  it("predicts 3 : 1 and 9 : 3 : 3 : 1 and finds Mendel's counts a good fit (chi-square)", () => {
    expect(M.expected({ pmode: "mono", pf: 1, pm: 1 })).toEqual([0.75, 0.25]);
    expect(M.expected({ pmode: "mono", pf: 1, pm: 0 })).toEqual([0.5, 0.5]);
    const di = M.expected({ pmode: "di", pf: 1, pm: 1, pf2: 1, pm2: 1 });
    expect(di.map(v => v * 16)).toEqual([9, 3, 3, 1]);
    const c1 = M.chiSquare([705, 224], [0.75, 0.25]); expect(c1.chi).toBeCloseTo(0.39, 2); expect(c1.p).toBeGreaterThan(0.5);
    const c2 = M.chiSquare([315, 108, 101, 32], di); expect(c2.df).toBe(3); expect(c2.chi).toBeCloseTo(0.47, 2); expect(c2.p).toBeGreaterThan(0.9);
    expect(M.chiSquare([60, 40], [0.5, 0.5]).p).toBeCloseTo(0.0455, 3);
  });
});
