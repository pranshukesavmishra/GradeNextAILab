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

  it("bends every stream of air on its way into a storm: anticlockwise in the north, clockwise in the south, hardly at the equator, in a day or more", () => {
    const st = (engine.InsightLab.models["g6e-circulation"] as unknown as { streamIn: (lat: number) => { path: number[][]; hours: number; turned: number } }).streamIn;
    for (const lat of [15, 25, 45, 60]) { const n = st(lat), z = st(-lat); expect(n.turned).toBeGreaterThan(150); expect(z.turned).toBeCloseTo(-n.turned, 6); expect(n.hours).toBeGreaterThan(20); }
    const a = st(25).path; expect(a[0]).toEqual([330, 0]); expect(a[40][1]).toBeGreaterThan(0);                // aimed along −x, it bends to its right, which is +y
    expect(Math.abs(st(0).turned)).toBeLessThan(1e-6); expect(st(5).turned).toBeLessThan(60);
  });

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
    // every load carried warms 65°; the ice edge draws back from the fourth load on (the first loads also mix neighbours, which lets white ice spread a little)
    const E = [0, 4, 8, 11, 15].map((hand) => M.ebmSettled({ air: 0, sea: 0, hand })), back = E.map((e) => e.iceN);
    for (let i = 1; i < E.length; i++) { expect(E[i].t65).toBeGreaterThan(E[i - 1].t65); if (i > 1) expect(back[i]).toBeGreaterThanOrEqual(back[i - 1]); }
    // no frozen ring is left between two warm ones, however slowly the loads come
    for (const gap of [0.01, 1, 3, 8]) { const Q = M.ebmStart({}); for (const hand of [3, 6, 9, 12]) M.ebmStep(Q, { air: 0, sea: 0, hand }, gap); M.ebmStep(Q, { air: 0, sea: 0, hand: 12 }, 60); expect(Q.t65).toBeGreaterThan(0); }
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
    expect(a("cells", {})).toBe("fewer"); expect(a("cells", { goal: 10 })).toBe("more"); expect(a("cells", { goal: "warm" })).toBe("none"); expect(a("cells", { dT: 0 })).toBe("same"); expect(a("cells", { dT: 5 })).toBe("fewer");
    expect(a("coriolis", {})).toBe("behind"); expect(a("coriolis", { rpm: 0 })).toBe("hit"); expect(a("coriolis", { aim: 29 })).toBe("hit"); expect(a("coriolis", { rpm: -8 })).toBe("behind");
    expect(a("currents", {})).toBe("loop"); expect(a("currents", { land: "none" })).toBe("round"); expect(a("currents", { tauS: 0, tauN: 0 })).toBe("stays");
    expect(a("density", {})).toBe("left"); expect(a("density", { SR: 29.5, TR: 5 })).toBe("neither"); expect(a("density", { SL: 35, TL: 2, SR: 35, TR: 2, frz: 30 })).toBe("right");
    expect(a("heat", {})).toBe("apart");
  }, 30000);

  it("gives the flame its due: only a very small one adds little beside the ice", () => {
    const why = (o: object) => { const s = run(Object.assign({ setup: "convection" }, o)); return (M.PREDICT.convection as unknown as { why: (s: S) => string }).why(s); };
    expect(why({ power: 10 })).toMatch(/The ice does nearly all of it/); expect(why({})).toMatch(/Two things work together/); expect(why({ power: 400 })).toMatch(/Two things work together/); expect(why({ power: 50 })).toMatch(/Two things work together/);
  }, 60000);

  it("says straight up only of dye that lies over a flame, and close to today only of a planet that stays so", () => {
    for (const power of [20, 200, 400]) for (const dyeX of [0.05, 0.13, 0.9]) expect(a("convection", { power, dyeX })).not.toBe("up");
    expect(a("convection", { power: 200, dyeX: 0.5 })).toBe("up");
    for (const handTo of [10, 11, 12]) {
      const s = run({ setup: "heat", plan: "hand", air: 0, sea: 0, handTo }); s.p.hand = handTo; go(s, 60); const E = s.E as { tEq: number; t65: number }, was = s.was as number[];
      if (/stays close to today/.test((M.PREDICT.heat as unknown as { why: (s: S) => string }).why(s))) expect(Math.max(Math.abs(E.tEq - was[0]), Math.abs(E.t65 - was[2]))).toBeLessThan(3.5);
    }
  }, 60000);

  it("leaves white ice out of the reason when it is switched off, and offers still air when there is no wind", () => {
    const s = run({ setup: "heat", plan: "shut", airTo: 1, seaTo: 0, iceAlb: false, sun: 97 }); go(s, 24);
    expect((M.PREDICT.heat as unknown as { why: (s: S) => string }).why(s)).not.toMatch(/white ice grows|White ice melts/);
    const w = run({ setup: "cells", dT: 0 }), o = (M.PREDICT.cells as unknown as { options: (s: S) => { v: string; label: string }[] }).options(w); expect(o.find((q) => q.v === M.PREDICT.cells.answer(w))!.label).toBe("Stay still");
  }, 60000);

  it("reaches each result as the student would", () => {
    const c = run({ setup: "cells" }); go(c, 1); expect(M.PREDICT.cells.done(c)).toBe(false); c.p.day = 240; go(c, 14); expect(M.PREDICT.cells.done(c)).toBe(true);
    const t = run({ setup: "coriolis" }); go(t, 8); expect(M.PREDICT.coriolis.done(t)).toBe(true);
    const h = run({ setup: "heat" }); go(h, 2); expect(M.PREDICT.heat.done(h)).toBe(false); h.p.air = 0; h.p.sea = 0; go(h, 17); expect(M.PREDICT.heat.done(h)).toBe(true);
    const d = run({ setup: "density" }); d.p.gate = true; go(d, 10); expect(M.PREDICT.density.done(d)).toBe(true);
  }, 30000);

  it("moves the rain belt only part of the way with the Sun, and lets the loops die with the difference in warmth", () => {
    const s = run({ setup: "cells", goal: "sun" }), C = () => s.C as { n: number; middle: number };
    go(s, 1); expect(C().middle).toBe(0); expect(M.PREDICT.cells.done(s)).toBe(false); expect(M.PREDICT.cells.answer(s)).toBe("part");
    s.p.sunLat = 23; go(s, 6); expect(M.PREDICT.cells.done(s)).toBe(true); expect(C().middle).toBeGreaterThan(5); expect(C().middle).toBeLessThan(12); expect(C().n).toBe(3);
    const w = run({ setup: "cells", goal: "warm" }); go(w, 1); expect((w.C as { n: number }).n).toBe(3); expect(M.PREDICT.cells.answer(w)).toBe("none");
    w.p.dT = 0; go(w, 7); expect(M.PREDICT.cells.done(w)).toBe(true); expect((w.C as { n: number }).n).toBe(0);
  });

  it("drains a sink the way it was stirred, north and south alike, and leaves still water to chance", () => {
    for (const stir of [-5, -3, 3, 5]) expect(a("coriolis", { size: "sink", stir })).toBe(stir > 0 ? "anticlockwise" : "clockwise");
    expect(a("coriolis", { size: "sink", stir: 0 })).toBe("either");
    expect(a("coriolis", { size: "storm" })).toBe("anticlockwise"); expect(a("coriolis", { size: "storm", hemi: "S" })).toBe("clockwise");
  });

  it("judges ducks by what becomes of them, and heat by the equator and the poles each for itself", () => {
    expect(a("currents", { tauS: -1 })).toBe("two"); expect(a("currents", { turn: false })).toBe("loop"); expect(a("currents", { land: "none", drop: "sw" })).toBe("round");
    expect(a("heat", { plan: "three" })).toBe("together"); expect(a("heat", { plan: "hand" })).toBe("together"); expect(a("heat", { plan: "sea" })).toBe("apart");
    expect(a("heat", { plan: "three", sun: 110 })).toBe("hotter"); expect(a("heat", { plan: "air", sun: 90 })).toBe("colder");
  }, 60000);

  it("foretells what its own run then shows, for any plan and any way of moving the hand", () => {
    for (const goal of [6, 14, 48, 120, 4800]) for (const dT of [0, 5, 20, 50, 80]) {
      const s = run({ setup: "cells", goal, dT }), said = M.PREDICT.cells.answer(s), n0 = (s.C as { n: number }).n; go(s, 1); if (goal !== 14) expect(M.PREDICT.cells.done(s)).toBe(false);
      s.p.day = goal; go(s, 20); expect(M.PREDICT.cells.done(s)).toBe(true); const n1 = (s.C as { n: number }).n;
      expect(said).toBe(n1 === n0 ? "same" : n1 === 0 ? "none" : n1 > n0 ? "more" : "fewer");
    }
    for (const pace of [0.2, 1, 3]) { const h = run({ setup: "heat", plan: "hand", air: 0, sea: 0 }), said = M.PREDICT.heat.answer(h); for (let k = 0; k < 4; k++) { h.p.hand = 3 * (k + 1); go(h, pace); } go(h, 18); expect(M.PREDICT.heat.done(h)).toBe(true); expect(M.PREDICT.heat.answer(h)).toBe(said); }
  }, 60000);

  it("says left and right, not toward the burner, when no flame burns", () => {
    const P = M.PREDICT.convection as unknown as { options: (s: S) => { v: string; label: string }[]; answer: (s: S) => string };
    const words = (o: object) => P.options(run(o)).map((q) => q.label).join(" ");
    expect(words({ power: 0 })).not.toMatch(/burner/); expect(words({ two: true })).not.toMatch(/burner/); expect(words({})).toMatch(/toward the burner/);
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

  it("judges the two nests by the birds that sit on the twigs next spring", () => {
    for (const eA of [3, 9]) for (const eB of [6, 11, 14]) for (const food of [0.5, 1, 2]) for (const linA of [0, 4]) for (const night of [-4, 8]) {
      const s = run({ setup: "care", eA, eB, food, linA, night }), [x, y] = (s.box as { spring: number }[]).map((b) => b.spring), k = M.PREDICT.care.answer(s), d = x - y;
      expect(k).toBe(Math.abs(d) <= Math.max(1, 0.08 * Math.max(x, y)) ? "same" : d > 0 ? "A" : "B");
    }
    expect(M.PREDICT.care.answer(run({ setup: "care" }))).toBe("A"); expect(M.PREDICT.care.answer(run({ setup: "care", food: 2 }))).toBe("B");
  }, 60000);

  it("answers each prediction from the state, at the start, at the ends and when nothing can happen", () => {
    expect(a("courtship", {})).toBe("more"); expect(a("courtship", { tail: 25 })).toBe("fewer"); expect(a("courtship", { tail: 50 })).toBe("same"); expect(a("courtship", { kites: 3 })).toBe("fewer"); expect(a("courtship", { visits: 1, kites: 0 })).not.toBe("fewer");
    expect(a("care", {})).toBe("A"); expect(a("care", { eA: 9, eB: 9 })).toBe("same"); expect(a("care", { eA: 9, eB: 9, pB: 1 })).toBe("A"); expect(a("care", { eA: 9, eB: 9, night: -4, linB: 0 })).toBe("A");
    expect(a("flower", {})).toBe("tube"); expect(a("flower", { where: "petal" })).toBe("none"); expect(a("flower", { pollen: "other" })).toBe("none"); expect(a("flower", { grains: 0 })).toBe("none"); expect(a("flower", { noTip: true })).toBe("none"); expect(a("flower", { noPetals: true, noStamens: true })).toBe("tube");
    expect(a("pollinate", {})).toBe("open"); expect(a("pollinate", { plant: "grass" })).toBe("same"); expect(a("pollinate", { bees: 0 })).toBe("neither");
    expect(a("seeds", {})).toBe("far"); expect(a("seeds", { wind: 0 })).toBe("nowhere");
  }, 30000);

  it("shows at the end of each run what the prediction is judged by", () => {
    const c = run({}); go(c, 1); expect(M.PREDICT.courtship.done(c)).toBe(false); go(c, 29); expect(M.PREDICT.courtship.done(c)).toBe(true);
    expect((c.rows as number[])[1]).toBeGreaterThan((c.rows as number[])[0]);            // the new tail's plank holds more nests than his own tail's
    const n = run({ setup: "care" }); go(n, 26); expect(n.phase).toBe("spring"); const b = n.box as { spring: number }[]; expect(b[0].spring).toBeGreaterThan(b[1].spring);
    const f = run({ setup: "flower" }); go(f, 24); expect(M.PREDICT.flower.done(f)).toBe(true); expect(f.seeds).toBeGreaterThan(0);
    const g = run({ setup: "flower", where: "petal" }); go(g, 24); expect(M.PREDICT.flower.done(g)).toBe(true); expect(g.seeds).toBe(0);
    const w = run({ setup: "pollinate" }); go(w, 33); expect(M.PREDICT.pollinate.done(w)).toBe(true); const t = w.trayN as number[]; expect(t[1]).toBeGreaterThan(5 * t[0]);
    const s = run({ setup: "seeds" }); go(s, 24); expect(M.PREDICT.seeds.done(s)).toBe(true);
    const j = run({ setup: "seeds", seedKind: "acorn" }); let most = 0; for (let t = 0; t < 12; t += 0.05) { M.step(j, 0.05); most = Math.max(most, (j.birds as unknown[]).length); } expect(most).toBeGreaterThan(4);   // jays leave one after another, so they can be seen
  }, 60000);
});

describe("6E-4 Nature and Nurture Growth Chambers — the models", () => {
  type P = Record<string, number | string | boolean | number[]>;
  type Day = { day: number; height: number; stand: number; thick: number; green: number; leafArea: number; root: number; store: number; mass: number; gained: number; used: number; lean: number; up: boolean; alive: boolean; fallen: boolean };
  type Pot = { plants: { days: { mass: number; height: number; green: number; brown: number; alive: boolean }[] }[]; salt: number[]; drinks: number; mean: number; sd: number; expected: number; meanHeight: number };
  type Pea = { height: number; joints: number; spacing: number; pods: number; thick: number; green: number; lengths: number[] };
  type Yarrow = { height: number; full: number; survives: boolean; alive: boolean; flowers: boolean; ripeSeed: number; measured: number };
  type Coat = { length: number; colour: number; word: string; skin: number; parts: Record<string, { skin: number; colour: number; word: string }> };
  const M = engine.InsightLab.models["g6e-nurture"] as unknown as {
    seedling: (p: P) => { days: Day[]; deadOn: number | null; seedMass: number }; seedlingAt: (p: P, d: number) => Day; whichTaller: (p: P, d: number) => string; whichHeavier: (p: P, d: number) => string;
    testRun: (p: P) => { pots: Pot[]; best: { pot: number | string; ties: number[] }; tag: string[]; seen: { pot: number; sure: boolean; enough: boolean } }; whichPot: (p: P) => number | string; differs: (p: P) => string[]; fair: (p: P) => string; saltHarm: (ec: number) => number;
    peaAt: (p: P, d: number) => Pea; catchUp: (a: P, b: P) => string;
    yarrow: (origin: string, garden: string, o?: P) => Yarrow; plots: (o?: P) => Record<string, Record<string, Yarrow>>; bestIn: (g: string, o?: P) => string; tallestIn: (g: string, o?: P) => string; mystery: (k: string, g: string, t?: number) => { found: number[]; end: number[]; answer: string; tells: boolean };
    coat: (p: P) => Coat; newHair: (p: P) => string; skin: (part: string, hutch: number) => number; earSkin: (T: number) => number; coolest: (h: number) => [string, number][];
  };
  const G3 = ["coast", "mid", "top"];

  // Díaz-Ruiz et al. 1999, 2008: a dark bean stem grows up to 5.2 cm a day; the store is empty by day 18
  it("stretches the bean in the dark to twice the height, with less dried mass than the seed had", () => {
    const l = M.seedlingAt({ box: 0 }, 10), d = M.seedlingAt({ box: 1 }, 10), D = M.seedling({ box: 1 }).days;
    expect(d.height / l.height).toBeGreaterThan(1.7); expect(d.height / l.height).toBeLessThan(2.5);
    expect(d.mass).toBeLessThan(0.8 * 0.4); expect(l.mass).toBeGreaterThan(0.4);
    expect(d.green).toBe(0); expect(l.green).toBeGreaterThan(0.6); expect(d.thick).toBeLessThan(0.7 * l.thick); expect(d.root).toBeLessThan(l.root);
    for (let i = 1; i <= 30; i++) expect(D[i].height - D[i - 1].height).toBeLessThanOrEqual(5.2 + 1e-9);
    expect(M.seedling({ box: 0 }).days[18].store).toBeLessThan(0.05 * 0.4);
    expect(M.whichTaller({ box: 1 }, 10)).toBe("dark"); expect(M.whichHeavier({ box: 1 }, 10)).toBe("light");
  });

  it("lets the dark bean fall and die within the month, while the half-closed one leans and lives", () => {
    const D = M.seedling({ box: 1 }), end = D.days[30];
    expect(D.deadOn).toBeGreaterThan(18); expect(D.deadOn).toBeLessThanOrEqual(30); expect(end.alive).toBe(false); expect(end.fallen).toBe(true);
    expect(M.whichTaller({ box: 1 }, 30)).toBe("light");
    const h = M.seedling({ box: 0.5 }).days[30]; expect(h.alive).toBe(true); expect(h.lean).toBeGreaterThan(20);
    expect(M.seedlingAt({ box: 0 }, 10).lean).toBe(0); expect(M.seedlingAt({ box: 1 }, 10).lean).toBeCloseTo(0, 6);
    expect(M.whichTaller({ box: 0 }, 10)).toBe("same"); expect(M.whichTaller({ box: 1 }, 0)).toBe("none"); expect(M.whichTaller({ box: 1, air: 2 }, 10)).toBe("none");
  });

  it("keeps the dried mass in balance, and kills at both ends of the water slider", () => {
    for (const seed of ["bean", "corn"]) for (const box of [0, 0.5, 1]) for (const water of [0, 30, 100]) for (const air of [2, 24, 38]) {
      const S = M.seedling({ seed, box, water, air });
      S.days.forEach((x, i) => {
        expect(S.seedMass + x.gained - x.used).toBeCloseTo(x.mass, 9);
        if (box === 1) expect(x.gained).toBe(0);
        for (const v of [x.height, x.stand, x.thick, x.leafArea, x.root, x.store, x.mass]) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); }
        expect(x.green).toBeLessThanOrEqual(1); if (i) expect(x.height).toBeGreaterThanOrEqual(S.days[i - 1].height);
      });
    }
    for (const seed of ["bean", "corn"]) { expect(M.seedling({ seed, water: 0 }).days[30].alive).toBe(false); expect(M.seedling({ seed, water: 100 }).days[30].alive).toBe(false); expect(M.seedling({ seed, water: 30 }).days[30].alive).toBe(true); }
  });

  // Maas & Hoffman 1977: bean yield whole to 1.0 dS/m of soil salt, then 19 % less for each dS/m
  it("feeds four pots 0, 1, 3 and 10 spoons: the third wins, the fourth scorches", () => {
    expect(M.saltHarm(1)).toBe(1); expect(M.saltHarm(3)).toBeCloseTo(0.62, 6);
    const p = { food: [0, 1, 3, 10] }, R = M.testRun(p), e = R.pots.map((q) => q.expected);
    expect(R.best.pot).toBe(2); expect(M.fair(p)).toBe("fair"); expect(R.tag).toEqual(["food"]);
    expect(e[1]).toBeGreaterThan(1.5 * e[0]); expect(e[3]).toBeLessThan(0.5 * e[2]);
    expect(R.pots[3].plants[0].days[28].brown).toBeGreaterThan(0.4); expect(R.pots[2].plants[0].days[28].brown).toBe(0); expect(R.pots[3].drinks).toBeLessThan(R.pots[0].drinks);
    expect(M.whichPot({ food: [10, 3, 1, 0] })).toBe(1); expect(M.whichPot({ food: [0, 0, 0, 12] })).not.toBe(3);
  });

  it("says 'the same' for equal pots, and turns the tag red when two things differ", () => {
    for (const d of [0, 3, 12]) { expect(M.whichPot({ food: [d, d, d, d] })).toBe("same"); expect(M.testRun({ food: [d, d, d, d], batch: 4 }).pots.every((q) => Math.abs(q.mean / q.expected - 1) < 0.4)).toBe(true); }
    const spoilt = { food: [0, 1, 3, 10], heater: true };
    expect(M.differs(spoilt)).toEqual(["food", "warmth"]); expect(M.fair(spoilt)).toBe("not fair");
    expect(M.fair({ food: 2, heater: true })).toBe("tests warmth"); expect(M.fair({ food: 2, water: [5, 20, 40, 100], what: "water" })).toBe("fair"); expect(M.fair({ food: 2, light: [0, 0.3, 0.6, 1], what: "light" })).toBe("fair"); expect(M.fair({ food: 2 })).toBe("nothing tested");
    expect(M.whichPot({ food: 2, water: [0, 15, 40, 100] })).toBe(2); expect(M.whichPot({ food: 2, light: [0, 0.3, 0.6, 1] })).toBe(3);
    expect(M.testRun({ food: [0, 1, 3, 10], plants: 1 }).seen.enough).toBe(false);
    // the same seeds whatever is poured: a batch can be sown again
    expect(M.testRun({ food: [1, 1, 1, 1], batch: 7 }).pots[0].mean).toBe(M.testRun({ food: [1, 2, 3, 4], batch: 7 }).pots[0].mean);
  });

  it("holds at both ends of every pot control", () => {
    for (const food of [0, 12]) for (const water of [0, 100]) for (const light of [0, 1]) for (const plants of [1, 6]) for (const heater of [true, false]) {
      const R = M.testRun({ food, water, light, plants, heater });
      R.pots.forEach((q) => { expect(q.plants.length).toBe(plants); q.plants.forEach((x) => { expect(x.days.length).toBe(29); const e = x.days[28]; expect(e.mass).toBeGreaterThan(0); expect(e.height).toBeLessThan(80); expect(e.green).toBeGreaterThanOrEqual(0); expect(e.green).toBeLessThanOrEqual(1); expect(e.brown).toBeLessThanOrEqual(1); }); if (!water || !light) expect(q.plants[0].days[28].alive).toBe(false); });
    }
  });

  // Mendel 1866: tall 6–7 ft (1.8–2.1 m), short 3/4–1 1/2 ft (0.23–0.46 m). PMC64864: 184 against 63 mm at 12 days
  it("keeps the short pea short in the best care, with as many joints but short spaces", () => {
    const tall = M.peaAt({ seed: "tall", care: 1 }, 60), short = M.peaAt({ seed: "short", care: 1 }, 60), ord = M.peaAt({ seed: "short", care: 0.5 }, 60), poor = M.peaAt({ seed: "tall", care: 0 }, 60);
    expect(tall.height).toBeGreaterThan(180); expect(tall.height).toBeLessThan(215); expect(short.height).toBeGreaterThan(23); expect(short.height).toBeLessThanOrEqual(46);
    expect(short.joints).toBe(tall.joints); expect(tall.spacing / short.spacing).toBeGreaterThan(3);
    expect(short.height - ord.height).toBeLessThan(8); expect(short.pods).toBeGreaterThan(1.4 * ord.pods); expect(short.thick).toBeGreaterThan(ord.thick); expect(short.green).toBeGreaterThan(ord.green);
    expect(poor.height).toBeGreaterThan(2 * short.height);
    expect(M.catchUp({ seed: "short", care: 1 }, { seed: "tall", care: 0.5 })).toBe("healthier"); expect(M.catchUp({ seed: "short", care: 0.5 }, { seed: "tall", care: 0.5 })).toBe("nochange"); expect(M.catchUp({ seed: "tall" }, { seed: "tall" })).toBe("catches");
    const a = M.peaAt({ seed: "tall" }, 12).height, b = M.peaAt({ seed: "short" }, 12).height; expect(a / b).toBeGreaterThan(2.5); expect(a / b).toBeLessThan(5);
  });

  // Brian & Hemming 1955: gibberellin makes dwarf peas grow like tall ones; Radley 1956: tall kinds answer much less
  it("lengthens the short pea with the stretch signal, and the tall one much less", () => {
    const h = (seed: string, drops: number) => M.peaAt({ seed, care: 0.5, drops }, 60).height;
    expect(h("short", 1) / h("short", 0)).toBeGreaterThan(3); expect(h("tall", 1) / h("tall", 0)).toBeLessThan(1.25);
    for (let d = 0; d < 3; d++) expect(h("short", d + 1)).toBeGreaterThan(h("short", d));
    expect(M.catchUp({ seed: "short", care: 0.5, drops: 1 }, { seed: "tall", care: 0.5 })).toBe("catches");
    for (const seed of ["tall", "short"]) for (const care of [0, 1]) for (const drops of [0, 3]) for (const d of [0, 1, 30, 60]) { const x = M.peaAt({ seed, care, drops }, d); expect(x.lengths.reduce((s, v) => s + v, 0) === 0 ? 0 : x.height).toBeGreaterThanOrEqual(0); expect(x.height).toBeLessThan(240); expect(x.joints).toBeLessThanOrEqual(20); }
    expect(M.peaAt({ seed: "tall" }, 0).height).toBe(0);
  });

  // Clausen, Keck & Hiesey 1948: heights read off the redrawn figure (±3 cm); lowland plants died at Timberline
  it("carries the yarrows up the mountain with their measured heights", () => {
    const cm: Record<string, (number | null)[]> = { coast: [105, 55, 22], mid: [51, 49, 17], top: [null, 27, 29] }, Q = M.plots({ exact: true });
    for (const g of G3) G3.forEach((a, i) => { const v = cm[g][i]; if (v === null) { expect(Q[g][a].survives).toBe(false); expect(Q[g][a].height).toBe(0); } else expect(Q[g][a].height).toBeCloseTo(v, 6); });
    expect(G3.map((g) => M.bestIn(g))).toEqual(["coast", "mid", "top"]); expect(M.tallestIn("coast")).toBe("coast"); expect(M.tallestIn("mid")).toBe("same");
    // one plant's cuttings differ little, seeds of one place differ a lot
    const sd = (from: string) => { const h = Array.from({ length: 40 }, (_, i) => M.yarrow("mid", "coast", { from, plant: i + 1 }).height), m = h.reduce((a, b) => a + b, 0) / 40; return Math.sqrt(h.reduce((s, x) => s + (x - m) ** 2, 0) / 39) / m; };
    expect(sd("cuttings")).toBeLessThan(0.07); expect(sd("seeds")).toBeGreaterThan(0.14);
  });

  it("makes summer matter at the top, and solves both mystery pairs in one garden", () => {
    expect(M.yarrow("mid", "top", { summer: 0.6 }).survives).toBe(false); expect(M.yarrow("top", "top", { summer: 0.6 }).survives).toBe(true); expect(M.yarrow("mid", "top", { summer: 1.6 }).ripeSeed).toBeGreaterThan(M.yarrow("mid", "top", { summer: 1 }).ripeSeed);
    for (const summer of [0.6, 1, 1.6]) for (const g of G3) for (const a of G3) for (const from of ["cuttings", "seeds"]) { let h = 0; for (let t = 0; t <= 1.001; t += 0.1) { const y = M.yarrow(a, g, { summer, from, t }); expect(y.height).toBeGreaterThanOrEqual(0); expect(y.height).toBeLessThan(200); if (y.alive) { expect(y.height).toBeGreaterThanOrEqual(h - 1e-9); h = y.height; } } }
    const A = M.mystery("A", "coast"), B = M.mystery("B", "coast");
    expect(A.found[1]).toBeLessThan(0.6 * A.found[0]); expect(B.found[1]).toBeLessThan(0.6 * B.found[0]);   // both pairs look alike when found
    expect(A.end[0]).toBeCloseTo(A.end[1], 6); expect(A.answer).toBe("place"); expect(B.end[1]).toBeLessThan(0.5 * B.end[0]); expect(B.answer).toBe("genes");
    expect(M.mystery("B", "top").tells).toBe(false);             // at the top both are short: this garden cannot tell
  });

  // Rabbit ear skin: about 15 °C at 5 °C, and 23, 28.7, 36.2 °C in rooms of 15, 20, 25 °C
  it("grows black hair under a cool pack on the white back, and white hair under a warm pack on the ear", () => {
    expect(M.earSkin(5)).toBeCloseTo(15, 6); expect(M.earSkin(20)).toBeCloseTo(28.7, 6); expect(M.earSkin(25)).toBeCloseTo(36.2, 6);
    const now = M.coat({ place: "none", hutch: 20, weeks: 6 });
    for (const k of ["ear", "nose", "paw", "tail"]) expect(now.parts[k].word).toBe("black"); expect(now.parts.back.word).toBe("white"); expect(now.word).toBe("white");
    expect(M.newHair({ place: "back", pack: 15 })).toBe("black"); expect(M.newHair({ place: "back", pack: 40 })).toBe("white"); expect(M.newHair({ place: "ear", pack: 40 })).toBe("white"); expect(M.newHair({ place: "ear", pack: 15 })).toBe("black");
    expect(M.coat({ place: "back", pack: 15, weeks: 10 }).parts.back.word).toBe("white");   // only the cooled place changes
    expect(M.coolest(20)[0][0]).toBe("ear"); expect(M.coolest(20)[4][0]).toBe("back");
  });

  it("does nothing to the all-white and all-black kinds, and shows no hair before it has grown", () => {
    for (const pack of [5, 40]) for (const hutch of [0, 35]) for (const place of ["back", "ear", "none"]) {
      expect(M.newHair({ kind: "white", pack, hutch, place })).toBe("white"); expect(M.newHair({ kind: "black", pack, hutch, place })).toBe("black");
      for (const weeks of [0, 10]) { const c = M.coat({ pack, hutch, place, weeks }); expect(c.colour).toBeGreaterThanOrEqual(0); expect(c.colour).toBeLessThanOrEqual(1); expect(c.skin).toBeGreaterThan(4); expect(c.skin).toBeLessThan(40.5); }
    }
    expect(M.newHair({ place: "back", pack: 15, weeks: 0 })).toBe("none"); expect(M.coat({ weeks: 0 }).length).toBe(0);
    expect(M.coat({ weeks: 3 }).length).toBeLessThan(M.coat({ weeks: 6 }).length); expect(M.coat({ weeks: 10 }).length).toBeLessThanOrEqual(28);
  });
});

describe("6E-4 Nature and Nurture Growth Chambers — the runs and their predictions", () => {
  type S = { p: Record<string, unknown>; now?: number; act?: number; look?: number; [k: string]: unknown };
  const M = engine.InsightLab.models["g6e-nurture"] as unknown as {
    preset: (o: object) => Record<string, unknown>; setup: (s: S) => void; step: (s: S, dt: number) => void;
    PREDICT: Record<string, { answer: (s: S) => string; done: (s: S) => boolean }>;
  };
  const run = (o: object) => { const S: S = { p: M.preset(o) }; M.setup(S); return S; };
  const go = (S: S, secs: number) => { for (let t = 0; t < secs; t += 0.05) M.step(S, 0.05); };
  const a = (k: string, o: object) => M.PREDICT[k].answer(run(Object.assign({ setup: k }, o)));

  it("judges the four pots by the weights over them, and the peas by height and pods", () => {
    const G = M as unknown as { testRun: (o: object) => { pots: { plants: { days: { mass: number }[] }[] }[] }; peaAt: (o: object, d: number) => { height: number; pods: number } };
    for (const plants of [1, 3, 6]) for (const d4 of [0, 4, 10]) for (const batch of [1, 7]) {
      const s = run({ setup: "test", plants, d4, batch }), m = G.testRun({ food: [0, 1, 3, d4], plants, water: s.p.wet, heater: false, what: "food", batch }).pots.map((q) => q.plants.reduce((a, l) => a + l.days[28].mass, 0) / q.plants.length), top = Math.max(...m), k = M.PREDICT.test.answer(s), lead = m.filter((v) => v >= 0.95 * top).length;
      if (k === "same") expect(Math.min(...m)).toBeGreaterThan(0.87 * top); else if (k === "tie") expect(lead).toBeGreaterThan(1); else { expect(lead).toBe(1); expect(m[+k]).toBe(top); }
    }
    for (const seedR of ["short", "tall"]) for (const careR of [0, 0.4, 1]) for (const drops of [0, 1, 3]) {
      const s = run({ setup: "genes", seedR, careR, drops }), a = G.peaAt({ seed: "tall", care: 0.5, drops: 0 }, 60), b = G.peaAt({ seed: seedR, care: careR, drops }, 60), r = b.height / a.height;
      expect(M.PREDICT.genes.answer(s)).toBe(r > 1.12 ? "taller" : r > 0.88 ? "catches" : b.pods > a.pods ? "healthier" : "poorer");
    }
  }, 60000);

  it("answers each prediction from the state, at the start, at the ends and when nothing can happen", () => {
    expect(a("environment", {})).toBe("dark"); expect(a("environment", { till: 24 })).toBe("light"); expect(a("environment", { box: 0 })).toBe("same"); expect(a("environment", { box: 0.5 })).toBe("light"); expect(a("environment", { air: 2 })).toBe("none"); expect(a("environment", { water: 100 })).toBe("none");
    expect(a("test", {})).toBe("2"); expect(a("test", { d1: 3, d2: 3, d3: 3, d4: 3 })).toBe("same"); expect(a("test", { d1: 12, d2: 11, d3: 12, d4: 3 })).toBe("3");
    expect(a("genes", {})).toBe("healthier"); expect(a("genes", { careR: 0.5, drops: 1 })).toBe("catches"); expect(a("genes", { careR: 0 })).toBe("poorer"); expect(a("genes", { seedL: "short", seedR: "tall", careR: 0 })).toBe("taller");
    expect(a("compare", {})).toBe("top"); expect(a("compare", { pair: "A", garden: "coast" })).toBe("alike"); expect(a("compare", { pair: "B", garden: "coast" })).toBe("differ"); expect(a("compare", { pair: "B", garden: "top" })).toBe("alike");
    expect(a("coat", {})).toBe("black"); expect(a("coat", { pack: 40 })).toBe("white"); expect(a("coat", { place: "ear", pack: 38 })).toBe("white"); expect(a("coat", { place: "none", hutch: 0 })).toBe("black"); expect(a("coat", { place: "none", hutch: 30 })).toBe("white"); expect(a("coat", { kind: "white" })).toBe("white"); expect(a("coat", { kind: "black", pack: 40 })).toBe("black");
  });

  it("reaches every result, and shows none before the box, the tray or the pack has been moved", () => {
    for (const k of ["environment", "test", "genes", "compare", "coat"]) { const S = run({ setup: k }); go(S, 0.5); expect(M.PREDICT[k].done(S), k).toBe(false); go(S, 18); expect(M.PREDICT[k].done(S), k).toBe(true); }
    const S = run({}); go(S, 6); expect(S.look).toBe(0); expect(M.PREDICT.environment.done(S)).toBe(false);
  });
});

describe("6E-5 The Heredity Lab — the models", () => {
  type O = Record<string, unknown>;
  type Rod = { pair: number; from: number; parts: [number, number, number][] };
  type Grain = { index: number; n: number; rods: Rod[] };
  type Pup = { B: string; E: string; colour: string; nose: string; ribbon: { mother: number[]; father: number[] }; fromMother: number; fromFather: number };
  type Colours = { black: number; chocolate: number; yellow: number };
  type Pair = { copies: number; mixed: number };
  type Crop = { healthyYear: number; thisYear: number; all: number };
  type Field = { plants: { half: string; x: number; y: number; lock: number; sick: number; dead: number }[]; leaves: unknown[]; days: number; alive: Pair; harvest: { copies: Crop; mixed: Crop } };
  type Branch = { child: number; state: string; why: string; gap: { from: number; bead: string }[] };
  type Tag = (string | null)[] | null;
  const M = engine.InsightLab.models["g6e-heredity"] as unknown as {
    LETTERS: { tall: string; short: string; at: number; first: number; letter: number; total: number; word: string[] }; FULL_DAYS: number;
    genes: (o: O) => { signal: number[]; total: number; enough: boolean; full: number; height: number; look: string; answer: string; letters: string[]; seed: string }; growCurve: (o: O) => number[]; beadOf: (l: string) => string | null;
    kinds: (o: O) => { grains: number; seeds: number; selfed: number; more: boolean; answer: number | string }; wallPlace: (i: number, n: number) => { col: number; row: number; cols: number; rows: number };
    grainOf: (i: number, n: number) => Grain; deal: (o: O) => { index: number; other: number; kind: number; otherKind: number; halves: Grain[]; four: Grain[]; swaps: unknown[]; rods: number };
    grains: (o: O) => { index: number[]; hits: number[]; fresh: boolean[]; different: number; kinds: number; expected: number | null }; join: (e: Grain, g: Grain) => { rods: number; number: number; pairs: { mother: Rod; father: Rod }[] };
    canBe: (m: string, f: string) => { share: Colours; colours: string[]; answer: string }; litter: (o: O) => { pups: Pup[]; count: Colours }; match: (a: Pup, b: Pup) => { places: number; mother: number; father: number; both: number; share: number }; onlyBlackChance: (m: string, f: string, n: number) => number;
    trunksAt: (t: number) => { seed: boolean; trunks: number; hectares: number }; wood: (s: number) => Float64Array; forest: (o: O) => { trunks: { x: number; z: number; birth: number; parent: number; plant: number }[]; roots: { a: number; b: number }[]; plants: number; answer: string };
    BARS: number; compareTrunks: (o: O) => { same: number; places: number; match: boolean; diff: number[] }; copyStrand: (l: string, slip?: number) => { first: string; second: string; other: string; differences: number };
    field: (o: O) => Field; onDay: (f: Field, d: number) => { state: string[]; count: Record<string, { healthy: number; sick: number; dead: number }> }; answerField: (o: O, runs?: number) => { answer: string; chance: Record<string, number>; meanAlive: Pair };
    FAMILIES: Record<string, { true: string[] }>; infer: (f: number, t?: Tag[]) => { ways: number; can: string[][] }; check: (f: number, t: Tag[]) => { branches: Branch[]; solved: boolean; wrong: number }; carriers: (f: number) => { answer: string }; morePups: (o: O) => { pups: { pair: string }[]; chocolate: number; chance: number };
    square: (o: O) => { cells: { pair: string; shows: string }[]; yes: number; share: number; pairs: Record<string, number>; names: string[] }; pots: (o: O) => { pots: { seeds: unknown[]; yes: number; no: number }[]; exact: number[]; hits: number; expected: number; usual: number[]; table: number[] };
    answerPots: (o: O) => { expected: number; answer: string }; bed: (o: O) => { seeds: unknown[]; quarter: number[]; yes: number; no: number; share: number; expected: number }; TRAIT: Record<string, { mendel: number[] }>;
  };
  const sum = (a: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i]; return s; };
  const mean = (a: number[]) => sum(a) / a.length;
  const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

  /* ---------- 1 genes ---------- */
  it("grows a tall-short seed as tall as a tall-tall one (Mendel 1866: 6 to 7 1/2 ft), two short genes under 1 1/2 ft", () => {
    const h = (b1: string, b2: string) => M.genes({ b1, b2 }).full;
    expect(h("T", "t")).toBe(h("t", "T")); expect(h("T", "t") / h("T", "T")).toBeGreaterThan(0.97);
    expect(h("T", "t")).toBeGreaterThan(1.83); expect(h("T", "T")).toBeLessThan(2.14);
    expect(h("t", "t")).toBeGreaterThan(0.23); expect(h("t", "t")).toBeLessThan(0.46);
    expect(["TT", "Tt", "tT", "tt"].map((g) => M.genes({ b1: g[0], b2: g[1] }).answer)).toEqual(["Tall", "Tall", "Tall", "Short"]);
    const g = M.genes({ b1: "T", b2: "t" }); expect(g.signal[0] + g.signal[1]).toBe(g.total); expect(g.enough).toBe(true); expect(M.genes({ b1: "t", b2: "t" }).enough).toBe(false);
    const c = M.growCurve({ b1: "T", b2: "t" }); expect(c[0]).toBe(0); expect(c[M.FULL_DAYS]).toBeCloseTo(g.full, 9); for (let d = 1; d < c.length; d++) expect(c[d]).toBeGreaterThanOrEqual(c[d - 1]);
    expect(M.genes({ s1: "R", s2: "r" }).seed).toBe("round"); expect(M.genes({ s1: "r", s2: "r" }).seed).toBe("wrinkled");
  });

  it("changes one real letter, number 685 of 1,125, G to A, block 229 of the enzyme (GenBank AF001219, AF010167; Lester 1997, Martin 1997)", () => {
    const L = M.LETTERS, d = [...L.tall].map((c, i) => (c !== L.short[i] ? i : -1)).filter((i) => i >= 0);
    expect(d).toEqual([L.at]); expect(L.tall.length).toBe(L.short.length); expect(L.first + L.at).toBe(L.letter); expect(Math.ceil(L.letter / 3)).toBe(229); expect((L.letter - 1) % 3).toBe(0);
    expect([L.tall.slice(L.at, L.at + 3), L.short.slice(L.at, L.at + 3)]).toEqual(["GCC", "ACC"]);
    expect([M.beadOf("G"), M.beadOf("A"), M.beadOf("C")]).toEqual(["T", "t", null]);
  });

  /* ---------- 2 sexual ---------- */
  it("doubles the wall with each pair, 2 to 128, and makes 16,384 seeds with another plant's eggs", () => {
    expect(upTo(7).map((n) => M.kinds({ n }).grains)).toEqual([2, 4, 8, 16, 32, 64, 128]);
    expect(M.kinds({ n: 7 }).seeds).toBe(16384); expect(M.kinds({ n: 7 }).selfed).toBe(2187);
    expect(M.kinds({ n: 7, alike: true }).grains).toBe(1); expect(M.kinds({ n: 7, alike: true, swap: true }).more).toBe(false); expect(M.kinds({ n: 7, swap: true }).more).toBe(true);
    for (const n of upTo(7)) { const at = new Set(Array.from({ length: 1 << n }, (_, i) => { const p = M.wallPlace(i, n); expect(p.row).toBeLessThan(p.rows); expect(p.col).toBeLessThan(p.cols); return p.row * 100 + p.col; })); expect(at.size).toBe(1 << n); }
  });

  it("deals opposite halves that always add up to the full set, for every one of the 128 deals", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 128; i++) {
      const d = M.deal({ n: 7, flips: Array.from({ length: 7 }, (_, k) => i >> k & 1) }); seen.add(d.index);
      expect(d.index).toBe(i); expect(d.index + d.other).toBe(127); expect(d.halves.map((h) => h.rods.length)).toEqual([7, 7]);
      for (let k = 0; k < 7; k++) expect(d.halves[0].rods[k].from + d.halves[1].rods[k].from).toBe(1);
      expect(d.four.map((g) => g.index)).toEqual([i, i, 127 - i, 127 - i]);
    }
    expect(seen.size).toBe(128);
    const a = M.deal({ n: 5, seed: 3, alike: true }); expect(a.kind).toBe(0); expect(a.otherKind).toBe(0);
  });

  it("swaps pieces without losing any: at each spot two of the four grains carry each grandparent, about 16 swaps a cell", () => {
    let n = 0;
    for (const seed of upTo(200)) {
      const d = M.deal({ n: 7, swap: true, seed }); n += d.swaps.length;
      for (let p = 0; p < 7; p++) for (const x of [0.01, 0.31, 0.62, 0.99]) { let s = 0; for (const g of d.four) { const q = g.rods[p].parts.find((v) => x >= v[0] && x < v[1]); expect(q).toBeDefined(); s += q![2]; } expect(s).toBe(2); }
      for (const g of d.four) for (const r of g.rods) expect(sum(r.parts.map((q) => q[1] - q[0]))).toBeCloseTo(1, 9);
    }
    expect(n / 200).toBeGreaterThan(15); expect(n / 200).toBeLessThan(17.5);
  });

  it("covers the wall as chance says: 128 random grains find about 81 places, 1,000 find nearly all", () => {
    const m = mean(upTo(200).map((seed) => M.grains({ n: 7, count: 128, seed }).different));
    expect(Math.abs(m - 128 * (1 - Math.pow(127 / 128, 128)))).toBeLessThan(1.2);
    const g = M.grains({ n: 7, count: 1000, seed: 1 }); expect(sum(g.hits)).toBe(1000); expect(g.different).toBeGreaterThan(123); expect(g.fresh.filter(Boolean).length).toBe(g.different);
    expect(M.grains({ n: 1, count: 1000 }).different).toBe(2); expect(M.grains({ n: 7, count: 1 }).different).toBe(1); expect(M.grains({ n: 7, count: 0 }).different).toBe(0);
    for (const swap of [false, true]) expect(M.grains({ n: 7, count: 1000, alike: true, swap }).different).toBe(1);
    expect(M.grains({ n: 7, count: 1000, swap: true }).different).toBeGreaterThan(990);
    const z = M.join(M.grainOf(127, 7), M.grainOf(5, 7)); expect(z.rods).toBe(14); expect(z.number).toBe(127 * 128 + 5); for (const p of z.pairs) { expect(p.mother.from).toBeGreaterThan(1); expect(p.father.from).toBeLessThan(2); }
  });

  /* ---------- 3 resemble ---------- */
  it("answers the pups' colours from the parents: all three, only black, black and yellow", () => {
    const A = M.canBe("hidden", "hidden"); expect([A.share.black, A.share.chocolate, A.share.yellow].map((v) => v * 16)).toEqual([9, 3, 4]);
    expect(["hidden", "none", "yellow"].map((f) => M.canBe("hidden", f).answer)).toEqual(["Black, chocolate and yellow", "Only black", "Black and yellow"]);
    expect(M.canBe("yellow", "yellow").answer).toBe("Only yellow");
    expect(M.onlyBlackChance("hidden", "hidden", 8)).toBeCloseTo(0.01, 3);
  });

  it("gives every pup half of its places from each parent, litters that follow the chances, and siblings alike by half", () => {
    const c: Colours = { black: 0, chocolate: 0, yellow: 0 }; let both = 0, share = 0; const N = 400;
    for (const seed of upTo(N)) {
      const L = M.litter({ mother: "hidden", father: "hidden", n: 12, seed }); expect(L.pups.length).toBe(12); expect(sum(Object.values(L.count))).toBe(12);
      for (const k of ["black", "chocolate", "yellow"] as const) c[k] += L.count[k] / N / 12;
      for (const p of L.pups) { expect(p.ribbon.mother.length).toBe(p.ribbon.father.length); expect(p.fromMother).toBe(p.fromFather); expect(p.colour).toBe(p.E === "ee" ? "yellow" : p.B === "bb" ? "chocolate" : "black"); }
      const m = M.match(L.pups[0], L.pups[1]); both += m.both / N; share += m.share / N;
    }
    expect(Math.abs(c.black - 9 / 16)).toBeLessThan(0.03); expect(Math.abs(c.chocolate - 3 / 16)).toBeLessThan(0.025); expect(Math.abs(c.yellow - 1 / 4)).toBeLessThan(0.025);
    expect(both).toBeCloseTo(2, 0); expect(share).toBeCloseTo(0.5, 1);
    for (const seed of upTo(60)) { expect(M.litter({ mother: "hidden", father: "none", n: 12, seed }).count.black).toBe(12); expect(M.litter({ mother: "hidden", father: "yellow", n: 12, seed }).count.chocolate).toBe(0); }
    expect(M.litter({ n: 1 }).pups.length).toBe(1); const p = M.litter({ n: 2 }).pups[0]; expect(M.match(p, p).both).toBe(8);
  });

  /* ---------- 4 asexual ---------- */
  it("grows 47,000 trunks on 43 ha from one seed (Kemperman & Barnes 1976, an estimate; 43.6 ha DeWoody 2008), all on one web", () => {
    expect(M.trunksAt(0)).toMatchObject({ seed: true, trunks: 0, hectares: 0 }); expect(M.trunksAt(0.001).trunks).toBe(1); expect(M.trunksAt(1)).toMatchObject({ trunks: 47000, hectares: 43 });
    let last = 0; for (let t = 0; t <= 1.001; t += 0.05) { const n = M.trunksAt(t).trunks; expect(n).toBeGreaterThanOrEqual(last); last = n; }
    const W = M.wood(1); expect(W.length).toBe(4 * 47000);
    for (const t of [0.1, 0.5]) { let n = 0; for (let i = 0; i < 47000; i++) if (W[i * 4 + 3] < t) n++; expect(Math.abs(n - M.trunksAt(t).trunks)).toBeLessThanOrEqual(1); }
    const F = M.forest({ kind: "one", near: 300 }); expect(F.trunks.length).toBe(300); expect(F.roots.length).toBe(299); expect(F.plants).toBe(1); expect(F.answer).toBe("One");
    for (let i = 1; i < 300; i++) { let k = i, s = 0; while (k > 0 && s++ < 300) { expect(F.trunks[F.trunks[k].parent].birth).toBeLessThanOrEqual(F.trunks[k].birth); k = F.trunks[k].parent; } expect(k).toBe(0); }
    const S = M.forest({ kind: "seeds", near: 300 }); expect(S.roots.length).toBe(0); expect(S.plants).toBe(300); expect(new Set(S.trunks.map((t) => t.plant)).size).toBe(300);
    expect(M.forest({ near: 1 }).roots.length).toBe(0);
  });

  it("matches the strips of any two trunks of one plant, and of no two seed-grown trees", () => {
    const diff = (kind: string, slips: string) => mean(upTo(100).map((k) => { const c = M.compareTrunks({ kind, slips, a: k * 2, b: 47000 - k }); expect(c.same + c.diff.length).toBe(c.places); return c.diff.length; }));
    expect(diff("one", "none")).toBe(0); expect(diff("one", "real")).toBeLessThan(0.6);
    expect(diff("one", "many")).toBeGreaterThan(4); expect(diff("one", "many")).toBeLessThan(12);
    for (const s of ["none", "real", "many"]) expect(diff("seeds", s)).toBeGreaterThan(30);
    expect(M.compareTrunks({ kind: "one", slips: "many", a: 7, b: 7 }).match).toBe(true); expect(M.compareTrunks({ kind: "seeds", a: 7, b: 7 }).match).toBe(true);
  });

  it("copies a strand so that both halves carry the same letters, one slip apart at most", () => {
    const L = M.LETTERS.tall, c = M.copyStrand(L); expect(c.second).toBe(L); expect(c.differences).toBe(0); expect(c.other).not.toBe(L); expect(M.copyStrand(c.other).other).toBe(L);
    expect(M.copyStrand(L, 5).differences).toBe(1); expect(M.copyStrand("", 0).differences).toBe(0);
  });

  /* ---------- 5 compare ---------- */
  it("keeps count of all 240 plants on every day, and never makes a plant with another lock sick", () => {
    for (const o of [{}, { kinds: 1 }, { kinds: 20, spacing: 0.3 }, { where: "none" }, { strength: 0.2, spacing: 2 }] as O[]) {
      const f = M.field(o); expect(f.plants.length).toBe(240); expect(f.plants.filter((p) => p.half === "copies").every((p) => p.lock === 0)).toBe(true);
      let last = 240; for (let d = 0; d <= f.days + 1; d++) { const c = M.onDay(f, d).count; for (const h of ["copies", "mixed"]) expect(c[h].healthy + c[h].sick + c[h].dead).toBe(120); const n = c.copies.healthy + c.mixed.healthy; expect(n).toBeLessThanOrEqual(last); last = n; }
      const e = M.onDay(f, f.days).count; expect(e.copies.sick + e.mixed.sick).toBe(0); expect(e.copies.healthy).toBe(f.alive.copies); expect(e.mixed.healthy).toBe(f.alive.mixed);
      for (const p of f.plants) if (p.sick >= 0) expect(p.lock).toBe(0);
    }
  });

  it("loses the copies and keeps the mixture, by the chance over many fields; equal when there is one kind or no disease", () => {
    expect(M.answerField({ where: "both", kinds: 10 }).answer).toBe("The mixed ones"); expect(M.answerField({ where: "both", kinds: 2 }).answer).toBe("The mixed ones");
    expect(M.answerField({ where: "both", kinds: 1 }).answer).toBe("None alive in either");
    for (const o of [{ where: "none" }, { where: "both", strength: 0 }] as O[]) { const a = M.answerField(o); expect(a.answer).toBe("Both the same"); expect(a.meanAlive).toEqual({ copies: 120, mixed: 120 }); }
    const a = M.answerField({ where: "both", kinds: 10 }); expect(a.meanAlive.copies).toBeLessThan(5); expect(a.meanAlive.mixed).toBeGreaterThan(105); expect(sum(Object.values(a.chance))).toBeCloseTo(1, 9);
    let last = -1; for (const kinds of [1, 2, 4, 10, 20]) { const m = M.answerField({ where: "both", kinds }).meanAlive.mixed; expect(m).toBeGreaterThan(last); expect(m).toBeGreaterThanOrEqual(120 - 120 / kinds - 1e-9); last = m; }
  });

  it("saves the copies by planting them far apart or by a weak disease, and lets the copies win in healthy years", () => {
    const alive = (o: O) => M.answerField({ where: "both", kinds: 10, ...o }).meanAlive.copies;
    expect(alive({ spacing: 0.3 })).toBeLessThan(5); expect(alive({ spacing: 2 })).toBeGreaterThan(105); expect(alive({ spacing: 1.5 })).toBeGreaterThan(alive({ spacing: 1 }));
    expect(alive({ spacing: 0.7, strength: 0.1 })).toBeGreaterThan(alive({ spacing: 0.7, strength: 1 }) + 30);
    const H = (o: O) => M.field({ kinds: 10, ...o }).harvest, h = H({ where: "none", years: 10 });
    expect(h.copies.all).toBeCloseTo(11 * 120, 6); expect(h.copies.all).toBeGreaterThan(1.1 * h.mixed.all);
    expect(H({ years: 0 }).copies.all).toBeLessThan(0.1 * H({ years: 0 }).mixed.all); expect(H({ years: 10 }).copies.all).toBeGreaterThan(H({ years: 10 }).mixed.all);
    const one = H({ kinds: 1, where: "none" }); expect(one.copies.all).toBeCloseTo(one.mixed.all, 9);
  });

  /* ---------- 6 diagrams ---------- */
  it("runs every branch of the true tags, and works out who carried the hidden gene from the colours", () => {
    for (const f of [1, 2, 3, 4]) { const t = M.FAMILIES[f].true.map((g) => [...g]), c = M.check(f, t); expect(c.solved, "family " + f).toBe(true); expect(c.wrong).toBe(0); expect(M.infer(f, t).ways).toBe(1); const b = M.check(f, []); expect(b.solved).toBe(false); expect(b.wrong).toBe(0); expect(M.infer(f).ways).toBeGreaterThan(1); }
    expect([1, 2, 3, 4].map((f) => M.carriers(f).answer)).toEqual(["Both", "Both", "Father only", "Both"]);
    expect(M.infer(1).can[8]).toEqual(["bb"]); expect(M.infer(4).can[9]).toEqual(["BB", "Bb", "bb"]);
  });

  it("stops the branch that cannot be true and names the missing gene", () => {
    const blank = (): Tag[] => new Array(10).fill(null), wrong = (t: Tag[]) => M.check(1, t).branches.filter((b) => b.state === "false");
    const one = blank(); one[4] = ["B", "B"]; expect(wrong(one).map((b) => b.child)).toEqual([8]); expect(wrong(one)[0].gap).toMatchObject([{ from: 4, bead: "b" }]);
    const two = blank(); two[4] = ["B", "B"]; two[5] = ["B", "B"]; expect(wrong(two)[0].gap.map((g) => g.from)).toEqual([4, 5]);
    const col = blank(); col[6] = ["b", "b"]; expect(wrong(col)).toMatchObject([{ child: 6, why: "colour" }]);
    const half = blank(); half[4] = ["B", null]; expect(wrong(half).length).toBe(0);
  });

  it("adds pups up to 20 without changing the first ones: one in four chocolate from two carriers, never from one", () => {
    const n = upTo(300).map((seed) => M.morePups({ family: 1, n: 20, seed }).chocolate); expect(mean(n)).toBeGreaterThan(4.6); expect(mean(n)).toBeLessThan(5.4);
    for (const seed of upTo(100)) expect(M.morePups({ family: 3, n: 20, seed }).chocolate).toBe(0);
    expect(M.morePups({ family: 3, n: 20 }).chance).toBe(0); expect(M.morePups({ family: 1, n: 4 }).pups).toEqual(M.morePups({ family: 1, n: 20 }).pups.slice(0, 4)); expect(M.morePups({ family: 1, n: 0 }).pups.length).toBe(0); expect(M.morePups({ family: 1, n: 50 }).pups.length).toBe(20);
  });

  /* ---------- 7 punnett ---------- */
  it("fills the square: 3 of 4 tall, half and half, all tall, none; and stands close to Mendel's counts", () => {
    const y = (a: string, b: string) => M.square({ mother: a, father: b }).yes;
    expect([y("Tt", "Tt"), y("Tt", "tt"), y("TT", "tt"), y("tt", "tt"), y("TT", "TT")]).toEqual([3, 2, 4, 0, 4]);
    expect(M.square({ mother: "Tt", father: "Tt" }).pairs).toEqual({ TT: 1, Tt: 2, tt: 1 }); expect(M.square({ mother: "tT", father: "Tt" }).pairs).toEqual({ TT: 1, Tt: 2, tt: 1 });
    expect(M.square({ mother: "Rr", father: "rr", trait: "seed" })).toMatchObject({ yes: 2, names: ["round", "wrinkled"] });
    for (const k of ["height", "seed"]) { const [a, b] = M.TRAIT[k].mendel; expect(Math.abs(a / (a + b) - 0.75)).toBeLessThan(0.02); }
  });

  it("finds exactly three tall in about 42 pots of 100, usually 32 to 52, and judges the answer by the chance", () => {
    const e = M.pots({ perPot: 4 }); expect(e.expected).toBeCloseTo(42.1875, 6); expect(e.usual).toEqual([32, 52]); expect(M.answerPots({ perPot: 4 }).answer).toBe("About 40");
    const h = upTo(400).map((seed) => M.pots({ perPot: 4, seed }).hits); expect(Math.abs(mean(h) - 42.19)).toBeLessThan(1); expect(h.filter((v) => v >= 32 && v <= 52).length / 400).toBeGreaterThan(0.92);
    for (const perPot of [1, 4, 12]) { const p = M.pots({ perPot, seed: 3 }); expect(p.pots.length).toBe(100); expect(sum(p.exact)).toBe(100); expect(sum(p.table)).toBeCloseTo(100, 9); for (const q of p.pots) expect(q.yes + q.no).toBe(perPot); }
    expect(M.pots({ perPot: 1 }).hits).toBe(0); expect(M.answerPots({ perPot: 2 }).answer).toBe("None"); expect(M.answerPots({ perPot: 3, mother: "TT", father: "tt" }).answer).toBe("All 100"); expect(M.answerPots({ perPot: 4, mother: "TT", father: "tt" }).answer).toBe("None");
  });

  it("settles the big bed near three in four, closer with more seeds, and gives about 20 short in 40 from Tt x tt", () => {
    const off = (n: number) => mean(upTo(200).map((seed) => Math.abs(M.bed({ n, seed }).share - 0.75)));
    expect(off(1000)).toBeLessThan(0.02); expect(off(4)).toBeGreaterThan(5 * off(1000));
    for (const n of [4, 1000]) { const b = M.bed({ n }); expect(b.yes + b.no).toBe(n); expect(sum(b.quarter)).toBe(n); expect(b.seeds.length).toBe(n); }
    expect(mean(upTo(300).map((seed) => M.bed({ n: 40, seed, mother: "Tt", father: "tt" }).no))).toBeCloseTo(20, 0);
    expect(M.bed({ n: 1000, mother: "TT", father: "tt" }).share).toBe(1); expect(M.bed({ n: 1000, mother: "tt", father: "tt" }).yes).toBe(0);
  });
});

describe("6E-5 The Heredity Lab — the runs and their predictions", () => {
  type S = { p: Record<string, unknown>; tags?: (string[] | null)[]; [k: string]: unknown };
  const M = engine.InsightLab.models["g6e-heredity"] as unknown as {
    preset: (o: object) => Record<string, unknown>; setup: (s: S) => void; step: (s: S, dt: number) => void; familyDone: (s: S) => boolean;
    PREDICT: Record<string, { answer: (s: S) => string; done: (s: S) => boolean; options: unknown }>;
  };
  const run = (o: object) => { const S: S = { p: M.preset(o) }; M.setup(S); return S; };
  const go = (S: S, secs: number) => { for (let t = 0; t < secs; t += 0.05) M.step(S, 0.05); };
  const a = (k: string, o: object) => M.PREDICT[k].answer(run(Object.assign({ setup: k }, o)));
  const keys = (k: string, o: object) => { const q = M.PREDICT[k].options, s = run(Object.assign({ setup: k }, o)); return ((typeof q === "function" ? (q as (s: S) => { v: string }[])(s) : q) as { v: string }[]).map((e) => e.v); };

  it("says of the field what its last day shows, for any distance and any mixture", () => {
    const n = (S: S, k: string) => { const F = S.F as { plants: { half: string }[] }, D = (M as unknown as { onDay: (f: unknown, d: number) => { state: string[] } }).onDay(F, S.dd as number); return D.state.filter((s, i) => F.plants[i].half === k && s !== "dead" && s !== "sick").length; };
    for (const spacing of [0.4, 0.9, 1.2, 1.4, 1.8]) for (const kindsN of [1, 2, 10, 20]) for (const fseed of [1, 5]) {
      const s = run({ setup: "compare", spacing, kindsN, fseed }), c = n(s, "copies"), m = n(s, "mixed");
      expect(M.PREDICT.compare.answer(s)).toBe(Math.max(c, m) < 4 ? "none" : Math.abs(c - m) <= 6 ? "same" : c > m ? "copies" : "mixed");
    }
  }, 30000);

  it("answers each prediction from the state, and always offers the right answer", () => {
    expect(a("genes", {})).toBe("tall"); expect(a("genes", { b1: "t", b2: "T" })).toBe("tall"); expect(a("genes", { b1: "t" })).toBe("short");
    for (let n = 1; n <= 7; n++) { expect(a("sexual", { n })).toBe(String(2 ** n)); expect(keys("sexual", { n })).toContain(String(2 ** n)); expect(a("sexual", { n, alike: true })).toBe("1"); expect(keys("sexual", { n, alike: true })).toContain("1"); }
    expect(a("resemble", {})).toBe("bcy"); expect(a("resemble", { father: "none" })).toBe("b"); expect(a("resemble", { father: "yellow" })).toBe("by");
    expect(a("asexual", {})).toBe("one"); expect(a("asexual", { wood: "seeds" })).toBe("some");
    expect(a("compare", {})).toBe("mixed"); expect(a("compare", { kindsN: 1 })).toBe("none"); expect(a("compare", { drop: "none", strength: 0 })).toBe("copies"); expect(a("compare", { spacing: 2 })).toBe("same");
    expect(a("diagrams", {})).toBe("b"); expect(a("diagrams", { family: 2 })).toBe("b"); expect(a("diagrams", { family: 3 })).toBe("f");
    for (let perPot = 1; perPot <= 12; perPot++) expect(keys("punnett", { perPot })).toContain(a("punnett", { perPot }));
    expect(a("punnett", {})).toBe("e"); { const q = (M.PREDICT.punnett.options as (s: S) => { v: string; label: string }[])(run({ setup: "punnett" })); expect(q.find((o) => o.v === "e")!.label).toBe("In about 40"); expect(new Set(q.map((o) => o.label)).size).toBe(q.length); } expect(a("punnett", { perPot: 2 })).toBe("none"); expect(a("punnett", { m2: "T", f1: "t" })).toBe("none"); expect(a("punnett", { m2: "T", f1: "t", perPot: 3 })).toBe("all");
  }, 60000);

  it("reaches every result as a student would", () => {
    for (const k of ["genes", "sexual", "resemble", "asexual", "compare", "diagrams", "punnett"]) { const S = run({ setup: k }); go(S, 0.5); expect(M.PREDICT[k].done(S), k).toBe(false); go(S, 14); expect(M.PREDICT[k].done(S), k).toBe(true); }
    for (const family of [1, 2, 3, 4]) { const S = run({ setup: "diagrams", family }); expect(M.familyDone(S)).toBe(false); go(S, 10); expect(M.familyDone(S), String(family)).toBe(true); }
  }, 60000);
});

/* a release leaves this group out while any lab named in its title is still held */
describe("6E-1, 6E-2, 6E-3, 6E-4 and 6E-5 together — what every lab of the unit keeps to", () => {
  type S = { p: Record<string, unknown> };

  it("builds the deck again whenever a choice shows or hides other controls, so none is dead and none is missing", () => {
    type It = { key: string; type?: string; min?: number; max?: number; options?: { value: unknown }[]; rebuild?: boolean; when?: (s: S) => boolean };
    type Gr = { when?: (s: S) => boolean; items: It[] };
    const bad = new Set<string>();
    for (const id of ["g6e-climate", "g6e-circulation", "g6e-generation", "g6e-nurture", "g6e-heredity"]) {
      const def = defs.find((d) => d.id === id) as unknown as { presets: { params: Record<string, unknown> }[]; controls: Gr[] }, L = engine.InsightLab.models[id] as unknown as { setup: (s: S) => void };
      const shown = (p: Record<string, unknown>) => { const s = { p: { ...p } } as unknown as S; L.setup(s); return def.controls.filter((g) => !g.when || g.when(s)).flatMap((g) => g.items.filter((i) => !i.when || i.when(s))); };
      for (const pr of def.presets) { const base = shown(pr.params), names = base.map((i) => i.key).join();
        for (const it of base) { if (it.key === "setup" || it.rebuild) continue;
          for (const v of it.options ? it.options.map((o) => o.value) : it.type === "toggle" ? [true, false] : [it.min, it.max]) if (shown({ ...pr.params, [it.key]: v }).map((i) => i.key).join() !== names) bad.add(id + " " + it.key); } }
    }
    expect([...bad]).toEqual([]);
  }, 60000);

  it("starts afresh on Reset and Predict again: whatever the hand moved is back, and no open question is answered already", () => {
    type It = { key: string; type?: string; min?: number; max?: number; restructure?: boolean; when?: (s: S) => boolean };
    const bad = new Set<string>();
    for (const id of ["g6e-climate", "g6e-circulation", "g6e-generation", "g6e-nurture", "g6e-heredity"]) {
      const def = defs.find((d) => d.id === id) as unknown as { presets: { name: string; params: Record<string, unknown> }[]; controls: { when?: (s: S) => boolean; items: It[] }[] };
      const L = engine.InsightLab.models[id] as unknown as { setup: (s: S) => void; step: (s: S, dt: number) => void; PREDICT: Record<string, { done: (s: S) => boolean }> };
      for (const pr of def.presets) for (const end of ["max", "min"] as const) {
        const s = { p: { ...pr.params } } as unknown as S, D = L.PREDICT[String(pr.params.setup)]; L.setup(s); if (D.done(s)) bad.add(id + ": " + pr.name + " (at once)");
        const free = def.controls.filter((g) => !g.when || g.when(s)).flatMap((g) => g.items.filter((i) => !i.type && i.restructure === false && (!i.when || i.when(s))));
        for (const i of free) (s.p as Record<string, unknown>)[i.key] = i[end]; for (let k = 0; k < 40; k++) L.step(s, 0.05);
        L.setup(s); L.step(s, 0.02); if (D.done(s)) bad.add(id + ": " + pr.name + " (Reset)");
      }
    }
    expect([...bad]).toEqual([]);
  }, 90000);

  it("does not always put the right quiz answer in the same place", () => {
    for (const id of ["g6e-climate", "g6e-circulation", "g6e-generation", "g6e-nurture", "g6e-heredity"]) {
      const q = (defs.find((d) => d.id === id) as unknown as { quiz: { options: string[]; answer: number }[] }).quiz; expect(new Set(q.map((x) => x.answer)).size, id).toBeGreaterThan(2); for (const x of q) expect(x.options[x.answer], id).toBeDefined();
    }
  });

  it("never asks two ready-made experiments of a lab in the same words", () => {
    for (const id of ["g6e-climate", "g6e-circulation", "g6e-generation", "g6e-nurture", "g6e-heredity"]) {
      const def = defs.find((d) => d.id === id)!, L = engine.InsightLab.models[id] as unknown as { setup: (s: S) => void; PREDICT: Record<string, { ask: unknown }> }, seen: Record<string, string> = {};
      for (const pr of (def as unknown as { presets: { name: string; params: Record<string, unknown> }[] }).presets) {
        const s = { p: { ...pr.params } } as unknown as S; L.setup(s); const ask = L.PREDICT[String(pr.params.setup)].ask, q = String(typeof ask === "function" ? ask(s) : ask);
        expect(seen[q], id + ": " + pr.name).toBeUndefined(); seen[q] = pr.name;
      }
    }
  });
});
