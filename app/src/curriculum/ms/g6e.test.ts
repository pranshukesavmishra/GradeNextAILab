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
    expect(a("maps", { task: "rain", mx: 0.25 })).toBe("e"); expect(a("maps", { task: "rain", wind: "E" })).toBe("w"); expect(a("maps", { task: "rain", wspeed: 0 })).toBe("even"); expect(a("maps", { task: "temp" })).toBe("top"); expect(a("maps", { task: "temp", h: 0 })).toBe("north"); for (const h of [0.3, 0.5, 1, 4]) expect(a("maps", { task: "temp", h }), "h " + h).toBe("top");
    for (const mx of [0.1, 0.25, 0.75]) expect(a("maps", { task: "rain", wspeed: 0, mx })).toBe("even");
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
    for (const id of ["g6e-climate", "g6e-circulation", "g6e-generation", "g6e-nurture", "g6e-heredity"]) {
      const def = defs.find((d) => d.id === id); expect(def, id).toBeDefined();
      const items = def!.controls.flatMap((g) => g.items) as { key: string; type?: string; restructure?: boolean; display?: boolean }[], sliders = items.filter((i) => !i.type || i.type === "toggle");
      expect(sliders.length, id).toBeGreaterThan(5);
      for (const it of sliders) expect(it.restructure !== undefined || !!it.display, id + " " + it.key).toBe(true);
    }
  });

  it("keeps the month when a slider is moved after a result, and starts again in January on Predict again", () => {
    const M2 = engine.InsightLab.models["g6e-climate"] as unknown as { setup: (s: S) => void; step: (s: S, dt: number) => void; preset: (o: object) => Record<string, unknown> };
    const s = { p: M2.preset({ setup: "graphs" }), t: 0 } as unknown as S & { t: number }; M2.setup(s); s.p.month = 7.6; for (let i = 0; i < 60; i++) { M2.step(s, 0.05); s.t += 0.05; }
    s.p.depth = 20; M2.setup(s); expect(s.p.month).toBe(7.6); M2.step(s, 0.05); s.t = 0; M2.setup(s); expect(s.p.month).toBe(0); expect(s.p.depth).toBe(20);
  });

  it("moves a town out of its zone at the published dry line, and not before", () => {
    const at = (wet: number) => M.flagsOf(M.preset({ setup: "zones", flag: "denver", wet }))[0].z1.big;
    expect(at(1)).toBe("dry"); expect(at(1.3)).toBe("dry"); expect(at(1.35)).not.toBe("dry");
  });
});

/* a release leaves this group out while any lab named in its title is still held */

describe("6E-2 Circulation of Air and Ocean — the models", () => {
  type P = Record<string, unknown>;
  const M = engine.InsightLab.models["g6e-circulation"] as unknown as {
    rhoSW: (S: number, T: number) => number; freezeT: (S: number) => number; lockSpeed: (a: number, b: number, H: number) => number;
    hadleyLat: (dayH: number, dT: number) => number; cellsOf: (p: P) => { n: number; phH: number }; uM: (Om: number, lat: number) => number; OMEGA: number;
    crossing: (p: P) => { miss: number; t: number }; rossby: (k: string) => number; coriolisF: (lat: number) => number;
    stommel: (p: P) => { sverdrup: number | null; delta: number | null }; boundary: (m: unknown) => { vmax: number; at: number; transport: number };
    ebmSteady: (p: P) => Float64Array; ebmSummary: (T: Float64Array, D: number) => { mean: number; eq: number; pole: number; peak: number; peakLat: number };
    convRun: (p: P, secs: number) => { umax: number; Tl: number; Tr: number };
  };

  it("reproduces the UNESCO equation of state: 1023.343 kg/m³ at 35 g/kg and 25 °C, fresh water densest near 4 °C, seawater freezing at −1.92 °C", () => {
    expect(M.rhoSW(35, 25)).toBeCloseTo(1023.343, 3);
    expect(M.rhoSW(0, 4)).toBeCloseTo(999.975, 3);
    expect(M.rhoSW(0, 4)).toBeGreaterThan(M.rhoSW(0, 2));
    expect(M.rhoSW(0, 4)).toBeGreaterThan(M.rhoSW(0, 6));
    expect(M.freezeT(35)).toBeCloseTo(-1.922, 3);
  });

  it("runs a lock-exchange front at ½√(g′H): 11.4 cm/s for fresh against 35 g/kg water 20 cm deep", () => {
    expect(M.lockSpeed(M.rhoSW(35, 20), M.rhoSW(0, 20), 0.2)).toBeCloseTo(0.1142, 3);
  });

  it("puts Earth's Hadley edge at 28.8° (Held & Hou 1980), halves it for a 12 h day, and reaches the pole on a slow planet", () => {
    expect(M.hadleyLat(24, 96)).toBeCloseTo(28.8, 0);
    expect(M.hadleyLat(12, 96) / M.hadleyLat(24, 96)).toBeCloseTo(0.5, 2);
    expect(M.cellsOf({ dayH: 24, dT: 96, sunLat: 0 }).n).toBe(3);
    expect(M.cellsOf({ dayH: 2400, dT: 96, sunLat: 0 }).n).toBe(1);
    expect(M.uM(M.OMEGA, 30)).toBeCloseTo(134, 0);
    expect(M.coriolisF(45)).toBeCloseTo(1.031e-4, 6);
  });

  it("bends a straight puck path on a turning disc by RΩt (18.4 cm at 10 rpm, 1 m/s) and not at all on a still one", () => {
    const c = M.crossing({ rpm: 10, sense: "ccw", speed: 1, aim: 0 });
    expect(Math.abs(c.miss)).toBeCloseTo(0.30 * (10 * 2 * Math.PI / 60) * c.t, 3);
    expect(c.miss).toBeLessThan(0);
    expect(M.crossing({ rpm: 10, sense: "cw", speed: 1, aim: 0 }).miss).toBeGreaterThan(0);
    expect(Math.abs(M.crossing({ rpm: 0, sense: "ccw", speed: 1, aim: 0 }).miss)).toBeLessThan(1e-9);
    expect(M.rossby("sink")).toBeGreaterThan(1000);
    expect(M.rossby("gyre")).toBeLessThan(0.01);
  });

  it("intensifies the gyre on the west only with β (Stommel 1948) and carries Sverdrup's 18.4 Sv", () => {
    const base = { width: 6000, logR: -6, tau: 0.1 };
    const W = M.stommel({ ...base, beta: 1 }), B = M.boundary(W);
    expect((W.sverdrup ?? 0) / 1e6).toBeCloseTo(18.39, 1);
    expect(B.transport / ((W.sverdrup ?? 1) / 1e6)).toBeGreaterThan(0.85);
    expect(B.at).toBeLessThan(200e3);
    expect(B.vmax).toBeGreaterThan(0);
    const B0 = M.boundary(M.stommel({ ...base, beta: 0 }));
    expect(Math.abs(B.vmax)).toBeGreaterThan(2 * Math.abs(B0.vmax));
    expect(W.delta).toBeCloseTo(50e3, -3);
  });

  it("balances the planet's energy (North 1975): a 15 °C world moving ~5 PW poleward near 35°, a 56 °C equator without transport", () => {
    const s = M.ebmSummary(M.ebmSteady({ Dt: 0.55, S0: 1361, iceAlb: true }), 0.55);
    expect(s.mean).toBeGreaterThan(14); expect(s.mean).toBeLessThan(17);
    expect(s.peak).toBeGreaterThan(4.5); expect(s.peak).toBeLessThan(6);
    expect(s.peakLat).toBeGreaterThan(30); expect(s.peakLat).toBeLessThan(40);
    const s0 = M.ebmSummary(M.ebmSteady({ Dt: 0, S0: 1361, iceAlb: true }), 0);
    expect(Math.abs(s0.eq - (340.25 * (1 + 0.482 / 2) * (1 - 0.24) - 203.3) / 2.09)).toBeLessThan(0.5);
  });

  it("drives a convection cell that runs faster with more heat, and still turns over in syrup, more slowly", () => {
    const p = { ice: false, heatAt: "end", fluid: "water", waterT: 20 };
    const a = M.convRun({ ...p, power: 30 }, 60), b = M.convRun({ ...p, power: 120 }, 60), s = M.convRun({ ...p, power: 120, fluid: "syrup" }, 60);
    expect(b.umax).toBeGreaterThan(a.umax);
    expect(s.umax).toBeGreaterThan(0);
    expect(s.umax).toBeLessThan(b.umax);
    expect(b.Tl).toBeGreaterThan(20);
  }, 30000);
});

describe("6E-3 Making the Next Generation — the models", () => {
  type P = Record<string, unknown>;
  const M = engine.InsightLab.models["g6e-generation"] as unknown as {
    courtExpected: (p: P, n: number) => { nests: number; alive: number }[]; tailFitness: (p: P, L: number) => { total: number };
    brood: (n: number, f: number, parents: number) => { D: number; recruits: number; mean: number; fledged: number };
    bestClutch: (f: number, parents: number) => number; settle: (k: string) => number; reynolds: (k: string) => number;
    terminal: (k: string, wing: number) => number; meadowRun: (p: P, secs: number) => { A: number; B: number; het: number };
    disperse: (p: P) => { median: number; p95: number; v: number };
  };
  const court = { shortTo: 14, add: 25, risk: 1, display: 10, choosy: 4, females: 36 };

  it("repeats Andersson (1982): lengthened males win the most nests, shortened the fewest, the two controls alike", () => {
    const E = M.courtExpected(court, 120);
    expect(E[3].nests).toBeGreaterThan(1.3 * E[2].nests);
    expect(E[0].nests).toBeLessThan(0.5 * E[2].nests);
    expect(Math.abs(E[1].nests - E[2].nests)).toBeLessThan(0.15);
  });

  it("moves the best tail shorter as predation grows — showier is not always better", () => {
    const best = (risk: number) => { let b = [0, -1]; for (let L = 5; L <= 100; L += 2.5) { const v = M.tailFitness({ ...court, risk }, L).total; if (v > b[1]) b = [L, v]; } return b[0]; };
    expect(best(0)).toBeGreaterThan(best(1));
    expect(best(1)).toBeGreaterThan(best(4));
    expect(best(4)).toBeGreaterThan(best(8));
  });

  it("finds Lack's most productive clutch near the great tit's 8–9 eggs, fewer in a poor spring or with one parent", () => {
    expect(M.bestClutch(1, 2)).toBe(9);
    expect(M.bestClutch(0.4, 2)).toBeLessThan(9);
    expect(M.bestClutch(2, 2)).toBeGreaterThan(9);
    expect(M.bestClutch(1, 1)).toBeLessThan(9);
    expect(M.brood(14, 1, 2).recruits).toBeLessThan(0.5 * M.brood(9, 1, 2).recruits);
    expect(M.brood(9, 1, 2).D).toBeCloseTo(286.7, 0);
  });

  it("drops pollen at Stokes' speed: grass 3.7 cm/s, ragweed 1.6 cm/s, all with Re below 1", () => {
    expect(M.settle("grass") * 100).toBeCloseTo(3.68, 1);
    expect(M.settle("rag") * 100).toBeCloseTo(1.56, 1);
    for (const k of ["lily", "sun", "grass", "pine", "rag"]) expect(M.reynolds(k)).toBeLessThan(1);
  });

  it("gives a samara its measured 1 m/s and a dandelion its 0.39 m/s, and carries them about H·U/v", () => {
    expect(M.terminal("maple", 3.5)).toBeCloseTo(0.96, 1);
    expect(M.terminal("dandelion", 0)).toBeCloseTo(0.39, 2);
    const d = M.disperse({ stype: "maple", wing: 3.5, wind: 6, turb: 1, relH: 12, nSeeds: 300, jay: 250, gut: 25, seed: 1 });
    expect(d.median).toBeGreaterThan(35); expect(d.median).toBeLessThan(80);
    const calm = M.disperse({ stype: "maple", wing: 3.5, wind: 1, turb: 1, relH: 12, nSeeds: 300, jay: 250, gut: 25, seed: 1 });
    expect(calm.median).toBeLessThan(d.median / 3);
  });

  it("wastes pollen on the wrong species when bees are fickle, and sets more seed when they are faithful", () => {
    const base = { bees: 8, fracB: 0.3, nFlowers: 60, carry: 0.25, mode: "bees", pesticide: false, seed: 1 };
    const faithful = M.meadowRun({ ...base, constancy: 0.9 }, 1800), fickle = M.meadowRun({ ...base, constancy: 0.1 }, 1800);
    expect(fickle.het).toBeGreaterThan(2 * faithful.het);
    expect(faithful.B).toBeGreaterThan(fickle.B);
  }, 30000);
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
