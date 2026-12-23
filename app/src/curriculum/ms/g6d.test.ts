import { describe, expect, it } from "vitest";
import { engine } from "./engine";

type P = Record<string, unknown>;

describe("6D-1 The Water Cycle Machine — the models", () => {
  type Ch = { t: number; Tw: number; Ta: number; drip: number; fog: number; film: number; wall: number; evap: number; salt: number; dishM: number; mv: number; Aw: number };
  type Tr = { t: number; run: number; rain: number; F: number; deep: number; h: number; I: number };
  type Lk = { t: number; V: number; C: number; salt: number; inn: number; out: number; ev: number };
  type Pot = { x: number; t: number; rh: number; cond: number; up: number; L: { E: number; Tl: number } };
  const M = engine.InsightLab.models["g6d-water-cycle"] as unknown as {
    es: (T: number) => number; rhoSat: (T: number) => number; dewOf: (e: number) => number;
    bottle: (p: P) => { mL: Record<string, number>; freshPct: number; rise: number };
    stopsOf: (p: P) => { k: string; mL: number }[];
    residence: (k: string) => number;
    chamberStart: (p: P) => Ch; chamberRun: (p: P, s: number) => Ch; chamberWater: (c: Ch) => number; dishNet: (c: Ch, p: P) => number; rhOf: (c: Ch) => number;
    ponding: (p: P, i: number) => { tp: number; Fp: number };
    trayRun: (p: P, mins: number) => Tr; trayWater: (t: Tr) => number; frontOf: (t: Tr, p: P) => number; SOILS: Record<string, unknown>;
    dropV: (D: number) => number;
    leafOf: (p: P) => { E: number; open: number; Tl: number }; raceRun: (p: P) => { a: Pot; b: Pot }; bubbleSpeed: (p: P) => number;
    worldStart: () => Record<string, number>; worldWater: (W: Record<string, number>) => number;
    worldStep: (W: Record<string, number>, o: P, y: number) => Record<string, number>;
    worldRates: (W: Record<string, number>, o: P) => Record<string, number>;
    lakeOf: (p: P) => { tauDye: number; tauWater: number }; lakeStart: (p: P) => Lk; lakeStep: (L: Lk, p: P, y: number) => Lk; LAKES: Record<string, { V: number; tau: number }>;
    W0: Record<string, number>;
  };
  const base = { power: 40, dish: 15, room: 20, roomRH: 50, lid: "ice", lidT: 0, fan: 0, salt: 35 };
  const rain = { soil: "loam", cover: "bare", wet: 30, rate: 40, dur: 30, slope: 5 };
  const leaf = { plant: "sunflower", vas: "none", lamp: true, lampD: 20, airT: 25, rh: 50, wind: 0.3, area: 150, bore: 0.75, bag: false };

  it("puts Gleick's inventory in a litre: 965 mL of ocean, 25.3 mL fresh, 9.7 days in the air", () => {
    const B = M.bottle({ view: "all" });
    expect(B.mL.ocean).toBeCloseTo(965.4, 1);
    expect(B.freshPct).toBeCloseTo(2.53, 2);
    expect(M.residence("air") * 365.25).toBeCloseTo(9.7, 1);
    expect(M.residence("ocean")).toBeGreaterThan(3200);
    for (const view of ["all", "fresh"]) expect(M.stopsOf({ view }).reduce((s, q) => s + q.mL, 0)).toBeCloseTo(1000, 6);   // the stops pour the whole litre
    expect((B.mL.lakeFresh + B.mL.river) / 0.05).toBeCloseTo(1.34, 1);                 // lakes and rivers: a drop or two
  });

  it("gets the vapour physics right: 2.34 kPa and 17.3 g/m³ at 20 °C, 101.3 kPa at 100 °C, dew point 9.3 °C at 50 %", () => {
    expect(M.es(20) / 1000).toBeCloseTo(2.34, 2);
    expect(M.es(100) / 1000).toBeCloseTo(101.3, 1);
    expect(M.rhoSat(20)).toBeCloseTo(17.3, 1);
    expect(M.dewOf(0.5 * M.es(20))).toBeCloseTo(9.3, 1);
  });

  it("keeps every gram of the tank's water and every joule of its dish, at both ends of every control", () => {
    const ends: P[] = [{}, { power: 0 }, { power: 80 }, { dish: 8 }, { dish: 20 }, { salt: 0 }, { salt: 200 }, { lidT: 20 }, { fan: 3 }, { room: 10 }, { room: 35, roomRH: 90 }, { roomRH: 10 }, { lid: "glass" }, { lid: "open" }, { power: 80, dish: 20, fan: 3 }];
    for (const o of ends) {
      const p = { ...base, ...o }, a = M.chamberStart(p), w0 = M.chamberWater(a), C = M.chamberRun(p, 7200);
      expect(Math.abs(M.chamberWater(C) - w0)).toBeLessThan(0.01);
      if (p.power > 0 && a.Tw < 99.9) expect(Math.abs(M.dishNet(a, p))).toBeLessThan(0.05);           // it starts where heat in = heat out
      expect(C.Tw).toBeGreaterThan(0); expect(C.Tw).toBeLessThanOrEqual(100);
      expect(M.rhOf(C)).toBeGreaterThan(0); expect(M.rhOf(C)).toBeLessThanOrEqual(100.01);
      for (const v of [C.mv, C.fog, C.film, C.wall, C.dishM]) expect(v).toBeGreaterThanOrEqual(0);
    }
  });

  it("makes rain in a box faster under a colder lid, distils salt water, and cools a dish that is not heated", () => {
    const cold = M.chamberRun(base, 5400), cool = M.chamberRun({ ...base, lidT: 12 }, 5400), plain = M.chamberRun({ ...base, lid: "glass" }, 5400), open = M.chamberRun({ ...base, lid: "open" }, 5400);
    expect(cold.drip).toBeGreaterThan(cool.drip); expect(cool.drip).toBeGreaterThan(plain.drip);
    expect(cold.drip).toBeGreaterThan(5); expect(plain.drip).toBeLessThan(2); expect(open.drip).toBe(0);
    expect(cold.fog).toBeGreaterThan(0); expect(open.fog).toBe(0);
    expect(cold.salt / cold.dishM * 1000).toBeGreaterThan(38);           // the dish gets saltier; what drips is fresh
    expect(M.chamberRun({ ...base, power: 0, lid: "open" }, 7200).Tw).toBeLessThan(20);
  });

  it("reproduces Chow, Maidment & Mays Example 4.4.1: silty clay ponds after 0.39 h at 1 cm/h and 0.042 h at 3 cm/h", () => {
    const p = { soil: "siltyClay", cover: "bare", wet: 40, slope: 5 };
    expect(M.ponding(p, 10).tp / 60).toBeCloseTo(0.39, 2);
    expect(M.ponding(p, 10).Fp).toBeCloseTo(3.9, 1);
    expect(M.ponding(p, 30).tp / 60).toBeCloseTo(0.042, 3);
  });

  it("accounts for every millimetre of rain on every soil at both ends of every control, inside a 16 cm tray", () => {
    for (const soil of Object.keys(M.SOILS)) for (const o of [{}, { rate: 5 }, { rate: 100, dur: 60 }, { wet: 0 }, { wet: 95 }, { slope: 1 }, { slope: 20 }, { cover: "grass" }, { cover: "mulch" }] as P[]) {
      const p = { ...rain, soil, ...o }, T = M.trayRun(p, (p.dur as number) + 15);
      expect(Math.abs(M.trayWater(T) - T.rain)).toBeLessThan(1e-6);
      expect(M.frontOf(T, p)).toBeLessThanOrEqual(160 + 1e-9);
      expect(T.run).toBeLessThanOrEqual(T.rain); expect(T.run).toBeGreaterThanOrEqual(0);
    }
    expect(M.trayRun({ ...rain, soil: "sand", rate: 100, dur: 60 }, 75).deep).toBeGreaterThan(40);   // a full sand tray drains through
  });

  it("orders runoff sand < loam < clay < pavement; grass, dry soil and a gentle slope take more in", () => {
    const run = (o: P) => M.trayRun({ ...rain, ...o }, 45).run;
    expect(run({ soil: "sand" })).toBe(0);
    expect(run({ soil: "loam" })).toBeLessThan(run({ soil: "clay" }));
    expect(run({ soil: "clay" })).toBeLessThan(run({ soil: "paved" }));
    expect(run({ soil: "paved" })).toBeGreaterThan(19.5);
    expect(run({ cover: "grass" })).toBeLessThan(0.5 * run({}));
    expect(run({ wet: 0 })).toBeLessThan(run({ wet: 90 }));
    expect(run({ slope: 1 })).toBeLessThan(run({ slope: 20 }));
    expect(M.dropV(2)).toBeCloseTo(6.55, 1);                             // Atlas: a 2 mm drop falls at 6.5 m/s
  });

  it("runs a fair race: like shoots tie, jelly slows the side with the pores, and a dark leaf is no warmer than the air", () => {
    const tie = M.raceRun({ ...leaf }), low = M.raceRun({ ...leaf, vas: "lower" }), up = M.raceRun({ ...leaf, vas: "upper" }), bag = M.raceRun({ ...leaf, bag: true });
    expect(tie.b.x).toBeCloseTo(tie.a.x, 9);
    expect(low.b.x).toBeLessThan(up.b.x); expect(up.b.x).toBeLessThan(up.a.x); expect(bag.b.x).toBeLessThan(0.7 * bag.a.x);
    expect(bag.b.rh).toBeLessThanOrEqual(100); expect(bag.b.cond).toBeGreaterThan(0);
    const E = (o: P) => M.leafOf({ ...leaf, ...o }).E, oakTop = M.raceRun({ ...leaf, plant: "oak", vas: "upper" });
    expect(oakTop.b.x).toBeCloseTo(oakTop.a.x, 9);                        // an oak leaf has no pores on top
    expect(E({ lamp: false })).toBeLessThan(0.3 * E({}));
    expect(M.leafOf({ ...leaf, lamp: false }).Tl).toBeLessThan(25);
    expect(E({ rh: 90 })).toBeLessThan(E({ rh: 20 })); expect(E({ wind: 4 })).toBeGreaterThan(E({ wind: 0 })); expect(E({ lampD: 10 })).toBeGreaterThan(E({ lampD: 45 }));
    expect(E({}) * 1000).toBeGreaterThan(1); expect(E({}) * 1000).toBeLessThan(8);     // a leaf transpires a few mmol/m²/s
  });

  it("keeps the world's water, stands still on Trenberth's fluxes, and stops with either driver off", () => {
    for (const o of [{ sun: 1, grav: 1, plants: 1 }, { sun: 0, grav: 1, plants: 1 }, { sun: 1.4, grav: 1.5, plants: 0 }, { sun: 1, grav: 0, plants: 1 }]) {
      const W = M.worldStart(), w0 = M.worldWater(W); M.worldStep(W, o, 20); expect(Math.abs(M.worldWater(W) - w0) / w0).toBeLessThan(1e-9);
      for (const k of ["air", "soil", "surf", "gw", "ice"]) expect(W[k]).toBeGreaterThanOrEqual(0);
    }
    const W = M.worldStart(), o = { sun: 1, grav: 1, plants: 1 }; M.worldStep(W, o, 50);
    expect(W.air).toBeCloseTo(12.9, 2); expect(W.soil).toBeCloseTo(16.5, 2); expect(W.surf).toBeCloseTo(104.6, 1);
    expect(M.worldRates(M.W0, o).energy).toBeCloseTo(74.4, 0); expect(M.worldRates(M.W0, o).river).toBeCloseTo(37.5, 6);
    const off = { sun: 0, grav: 1, plants: 1 }, dark = M.worldStart(); M.worldStep(dark, off, 1 / 12);
    expect(M.worldRates(dark, off).P).toBeLessThan(0.05 * 486);           // the rain has all but stopped in a month
    M.worldStep(dark, off, 1); const r = M.worldRates(dark, off).river; expect(r).toBeGreaterThan(10); expect(r).toBeLessThan(28);     // the rivers have fallen, not dried
    const none = { sun: 1, grav: 0, plants: 1 }, fl = M.worldStart(); M.worldStep(fl, none, 1); const q = M.worldRates(fl, none);
    expect(q.P).toBe(0); expect(q.river).toBe(0); expect(fl.air).toBeLessThan(2.01 * 12.9); expect(q.Eo).toBeLessThan(2);   // the air fills, and then nothing can rise
  });

  it("never shows a flow rising when its driver is switched off, from the first hour on", () => {
    const F = (M as unknown as { flowsNow: (s: unknown) => Record<string, number> }).flowsNow;
    for (const p of [{ sun: 0, grav: 1, plants: 100 }, { sun: 100, grav: 0, plants: 100 }]) {
      const o = { sun: p.sun / 100, grav: p.grav, plants: 1 }, w = M.worldStart(); let up = 486, down = 486;
      for (let h = 0; h < 60 * 24; h += 6) {
        const R = F({ p, w }); if (p.sun === 0) { expect(R.Eo + R.ET).toBeLessThanOrEqual(up + 1e-9); up = R.Eo + R.ET; } else { expect(R.P).toBeLessThanOrEqual(down + 1e-9); down = R.P; expect(w.air).toBeGreaterThanOrEqual(12.9 - 1e-9); }
        M.worldStep(w, o, 6 / 8766);
      }
      expect(p.sun === 0 ? up : down).toBe(0);
    }
  });

  it("flushes dye by the river out only, at the published rates; Mono Lake keeps it and grows salty", () => {
    expect(M.lakeOf({ lake: "erie", inflow: 100 }).tauDye).toBeCloseTo(2.6, 6);
    expect(M.lakeOf({ lake: "superior", inflow: 100 }).tauDye).toBeCloseTo(191, 6);
    expect(M.lakeStep(M.lakeStart({ lake: "erie" }), { lake: "erie", inflow: 100 }, 5.2).C).toBeCloseTo(13.5, 0);
    for (const lake of Object.keys(M.LAKES)) for (const inflow of [0, 50, 100, 200]) {
      const p = { lake, inflow }, L = M.lakeStep(M.lakeStart(p), p, 40);
      expect(Math.abs(L.inn - L.ev - L.out - (L.V - M.LAKES[lake].V)) / M.LAKES[lake].V).toBeLessThan(1e-6);
      expect(L.V).toBeGreaterThan(0); expect(L.salt).toBeLessThanOrEqual(320);
    }
    const mono = { lake: "mono", inflow: 100, fill: "new" }, L = M.lakeStep(M.lakeStart(mono), mono, 10600);
    expect(L.C).toBeCloseTo(100, 3); expect(L.salt).toBeGreaterThan(60); expect(L.salt).toBeLessThan(100);     // today about 80 g/L
    expect(M.lakeStart({ lake: "mono", inflow: 100, fill: "today" }).salt).toBe(80);
    const half = { lake: "mono", inflow: 50 }, H = M.lakeStep(M.lakeStart(half), half, 40);
    expect(H.V / 3.2).toBeGreaterThan(0.3); expect(H.V / 3.2).toBeLessThan(0.55);      // Los Angeles took the streams in 1941: by 1982 half the lake was gone
  });

  it("answers its predictions from the state: equal, extreme and nothing-happens settings", () => {
    type S = Record<string, unknown>; const def = engine.InsightLab as unknown as { models: Record<string, { PREDICT: Record<string, { answer: (s: S) => string; done: (s: S) => boolean }> }> };
    const Q = def.models["g6d-water-cycle"].PREDICT, d = { ...rain, soilB: "clay", coverB: "bare", wetB: 30 };
    expect(Q.rain.answer({ p: d })).toBe("B"); expect(Q.rain.answer({ p: { ...d, soilB: "loam" } })).toBe("same");
    expect(Q.rain.answer({ p: { ...d, soil: "sand", soilB: "sandyLoam", rate: 5 } })).toBe("same");
    expect(Q.transpire.answer({ p: { ...leaf, vas: "lower" } })).toBe("A"); expect(Q.transpire.answer({ p: leaf })).toBe("same"); expect(Q.transpire.answer({ p: { ...leaf, vas: "lower", lamp: false } })).toBe("same");
    expect(Q.evaporate.answer({ p: base })).toBe("fresh"); expect(Q.evaporate.answer({ p: { ...base, lid: "open" } })).toBe("none"); expect(Q.evaporate.answer({ p: { ...base, lid: "glass" } })).toBe("none"); expect(Q.evaporate.answer({ p: { ...base, power: 0 } })).toBe("none");
    const lake = (o: P) => ({ p: { lake: "erie", inflow: 100, fill: "today", ...o }, lk: M.lakeStart({ lake: "erie", ...o }), half: null, ta: 8 });
    expect(Q.residence.answer(lake({}))).toBe("yr"); expect(Q.residence.answer(lake({ inflow: 200 }))).toBe("mo"); expect(Q.residence.answer(lake({ inflow: 0 }))).toBe("never"); expect(Q.residence.done(lake({ inflow: 0 }))).toBe(true); expect(Q.residence.answer(lake({ lake: "mono" }))).toBe("never"); expect(Q.residence.answer(lake({ lake: "tahoe" }))).toBe("life");
    const world = (p: P, o: P, y: number) => { const w = M.worldStart(); M.worldStep(w, o, y); return { p, w }; };
    expect(Q.drivers.answer(world({ test: "sun", sun: 0, grav: 1, plants: 100 }, { sun: 0, grav: 1, plants: 1 }, 0.25))).toBe("rain");
    expect(Q.drivers.answer(world({ test: "grav", sun: 100, grav: 0, plants: 100 }, { sun: 1, grav: 0, plants: 1 }, 0.12))).toBe("up");
  });
});

describe("6D-2 The Atmosphere Column — the models", () => {
  type Col = { at: (z: number) => { T: number; P: number } };
  type Jar = { rise: number; n: number; x: Record<string, number>; burning: boolean };
  type Gas = { n: number; liq: number; T: number; V: number; P: number; t: number };
  type Bal = { z: number; v: number; Tin: number; t: number; ground: boolean; vent: boolean };
  const M = engine.InsightLab.models["g6d-atmosphere"] as unknown as {
    airOf: (p: P) => { x: Record<string, number>; M: number; rho: number };
    air0: (p: P) => { x: Record<string, number> }; moleculesOf: (p: P, t: number) => Record<string, number>; co2Left: (p: P, t: number) => number;
    jarOf: (p: P, t: number) => Jar; jarEnd: (p: P) => number; countsOf: (x: Record<string, number>, n: number) => Record<string, number>;
    column: (p: P) => Col; boundaries: (C: unknown) => { z: number; T: number }[]; wxRadius: (C: Col, z: number) => number; uvOf: (p: P) => number; namesOf: (C: unknown) => string[]; layerAt: (C: unknown, z: number) => number;
    baroOf: (p: P) => { P: number; h: number; len: number }; hgOf: (p: P) => { h: number; len: number; full: boolean }; TUBE: number;
    flaskOf: (p: P, out: number) => { mAir: number; mNow: number }; canOf: (p: P, out: number) => { dP: number; push: number; crush: number };
    SYR: { A: number }; syrStart: (p: P) => Gas; syrStep: (g: Gas, p: P, dt: number) => Gas; syrRho: (g: Gas) => number;
    balStart: (p: P) => Bal; balStep: (B: Bal, p: P, dt: number) => Bal; liftOff: (p: P) => number | null;
    atmRho: (p: P, z: number) => number; atmP: (p: P, z: number) => number; tempToFloat: (p: P, z: number) => number; RD: number;
    PREDICT: Record<string, { answer: (s: P) => string; done: (s: P) => boolean }>;
  };
  const std = { lat: "mid", dTs: 0, ozone: 100, sun: "average", P0: 1013.25 }, table = { alt: 0, wx: 0, fluid: "mercury", tilt: 0, flask: 1000 };
  const jar = { absorber: "iron", co2: 420, T: 20 }, syr = { v0: 2000, Tb: 80, load: 0, pout: 1013.25, clamp: false, bath: "water" }, fly = { vol: 2800, mass: 600, Tg: 15, burner: 1000 };

  it("gives dry air 28.97 g/mol and 1.204 kg/m³ at 20 °C, and makes damp air lighter", () => {
    const dry = M.airOf({ co2: 420, hum: 0, T: 20, press: 1013.25 });
    expect(dry.M).toBeCloseTo(28.97, 2);
    expect(dry.rho).toBeCloseTo(1.204, 3);
    expect(dry.x.O2).toBeCloseTo(0.2095, 4);
    expect(M.airOf({ co2: 420, hum: 100, T: 30, press: 1013.25 }).rho).toBeLessThan(dry.rho);
  });

  it("raises the water by the oxygen's share and no more, at any room temperature, and hardly at all for carbon dioxide", () => {
    for (const T of [5, 20, 35]) { const p = { ...jar, T }, e = M.jarOf(p, 1e7); expect(e.rise * 100).toBeCloseTo(20.95, 1); expect(e.x.O2).toBeLessThan(1e-6); }
    expect(M.jarEnd({ ...jar, T: 5 })).toBeGreaterThan(2.5 * M.jarEnd(jar));                  // cold wool rusts slowly
    for (const co2 of [180, 420, 1000]) { const r = M.jarOf({ ...jar, absorber: "soda", co2 }, 1e7).rise * 1e6; expect(r).toBeGreaterThan(co2 * 0.97); expect(r).toBeLessThan(co2 * 1.03); }
    for (const absorber of ["iron", "soda", "candle"]) for (const t of [0, 20, 200, 1e5]) { const J = M.jarOf({ ...jar, absorber }, t); expect(Object.values(J.x).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9); expect(J.rise).toBeGreaterThanOrEqual(0); }
    for (const T of [5, 20, 35]) { const c = M.moleculesOf({ ...jar, T }, 0); expect([c.N2, c.O2, c.Ar, c.CO2]).toEqual([78, 21, 1, 0]); }      // the numbers in every book, however damp the jar
    const c1 = M.moleculesOf(jar, 1e7); expect([c1.N2, c1.O2, c1.Ar]).toEqual([78, 0, 1]);        // the nitrogen is never touched
    expect(M.co2Left(jar, 0)).toBeCloseTo(420, 6); expect(M.co2Left(jar, 1e7)).toBeCloseTo(420, 6);                                    // and rust makes no carbon dioxide
  });

  it("puts out the candle with about 16 % oxygen left, the water rising mostly as the air cools", () => {
    const end = M.jarOf({ ...jar, absorber: "candle" }, 1e6);
    expect(end.x.O2).toBeGreaterThan(0.15);
    expect(end.x.O2).toBeLessThan(0.165);
    expect(end.rise).toBeGreaterThan(0.10);
    expect(end.rise).toBeLessThan(0.20);
    expect(M.jarOf({ ...jar, absorber: "candle" }, 20).rise).toBeLessThan(0.02);              // little happens until the flame dies
  });

  it("reproduces the U.S. Standard Atmosphere 1976: 226.32 hPa at 11 km, 54.75 at 20, 8.680 at 32, 1.109 at 47", () => {
    const C = M.column(std);
    expect(C.at(11).T).toBeCloseTo(216.65, 2);
    expect(C.at(11).P / 100).toBeCloseTo(226.32, 1);
    expect(C.at(20).P / 100).toBeCloseTo(54.75, 1);
    expect(C.at(32).P / 100).toBeCloseTo(8.680, 2);
    expect(C.at(47).P / 100).toBeCloseTo(1.109, 2);
    expect(M.boundaries(C).map((b) => +b.z.toFixed(2))).toEqual([11, 47, 84.85]);           // tropopause, stratopause, mesopause
    for (const [z, T, P] of [[100, 195.1, 3.20e-4], [110, 240.0, 7.10e-5], [120, 360.0, 2.54e-5]]) {   // and up to the edge of space
      expect(Math.abs(C.at(z).T - T)).toBeLessThan(1); expect(C.at(z).P / 100 / P).toBeGreaterThan(0.93); expect(C.at(z).P / 100 / P).toBeLessThan(1.07);
    }
    for (let z = 86; z < 119; z++) expect(C.at(z + 1).T).toBeGreaterThanOrEqual(C.at(z).T - 1e-9);          // no false turn on the way up
    expect(M.wxRadius(C, 0)).toBeCloseTo(0.9, 6);
    expect(M.wxRadius(C, 33)).toBeGreaterThan(4);                                             // a weather balloon swells to about 8 m across
    expect(M.wxRadius(C, 33)).toBeLessThan(4.7);
  });

  it("loses the stratosphere without ozone, lets the sunburning rays through, and lifts the tropopause to 17 km over the tropics", () => {
    const bare = M.column({ ...std, ozone: 0 }); expect(M.boundaries(bare).length).toBe(2);
    expect([5, 40, 120].map((z) => M.namesOf(bare)[M.layerAt(bare, z)])).toEqual(["troposphere", "long, even middle (too little ozone to warm it)", "thermosphere"]);
    for (const lat of ["tropics", "mid", "polar"]) for (const sun of ["quiet", "active"]) for (let ozone = 0; ozone <= 150; ozone += 5) expect(M.boundaries(M.column({ ...std, lat, sun, ozone })).length).toBe(ozone * (lat === "mid" ? 54 : lat === "polar" ? 57 : 81) / 100 > 3 ? 3 : 2);
    const now = M.column(std); expect([5, 12, 48, 90].map((z) => M.namesOf(now)[M.layerAt(now, z)])).toEqual(["troposphere", "stratosphere", "mesosphere", "thermosphere"]);
    expect(M.boundaries(M.column({ ...std, lat: "tropics" }))[0].z).toBeCloseTo(17, 1);
    expect(M.boundaries(M.column({ ...std, lat: "polar" }))[0].z).toBeCloseTo(8, 1);
    expect(M.uvOf({ ozone: 100 })).toBe(1);
    expect(M.uvOf({ ozone: 0 })).toBeCloseTo(4.95, 1);
    expect(M.column({ ...std, sun: "active" }).at(119).T).toBeGreaterThan(M.column({ ...std, sun: "quiet" }).at(119).T + 25);
  });

  it("holds up 760 mm of mercury at sea level and 236 on Everest; a tilted tube is longer but no higher, until it is full", () => {
    expect(M.baroOf(table).h * 1000).toBeCloseTo(760.0, 1);
    expect(M.baroOf({ ...table, alt: 8849 }).h * 1000).toBeCloseTo(235.8, 0);
    expect(M.baroOf({ ...table, fluid: "water" }).h).toBeCloseTo(10.11, 2);
    const t = M.hgOf({ ...table, tilt: 30 });
    expect(t.full).toBe(false); expect(t.h * 1000).toBeCloseTo(760, 0); expect(t.len / t.h).toBeCloseTo(1 / Math.cos(Math.PI / 6), 6);
    for (const wx of [-50, 0, 40]) for (const tilt of [0, 20, 45]) { const q = M.hgOf({ ...table, wx, tilt }); expect(q.len).toBeLessThanOrEqual(M.TUBE + 1e-9); if (tilt === 0) expect(q.full).toBe(false); }
    expect(M.hgOf({ ...table, tilt: 45 }).full).toBe(true);
  });

  it("weighs 1.225 g of air in a litre at sea level, and crushes the can only when enough air is gone", () => {
    expect(M.flaskOf(table, 0).mAir).toBeCloseTo(1.225, 3);
    const f = M.flaskOf({ ...table, flask: 5000 }, 0.95); expect(f.mAir - f.mNow).toBeCloseTo(5.82, 2);
    expect(M.canOf(table, 0).push).toBe(0); expect(M.canOf(table, 0.2).crush).toBe(0);
    expect(M.canOf(table, 0.41).crush).toBeGreaterThan(0.3);
    expect(M.canOf(table, 1).push).toBeCloseTo(101325 * 0.16 * 0.24, 0);
    for (const wx of [-50, 40]) expect(M.canOf({ ...table, wx, alt: 8849 }, 1).crush).toBe(0);                             // on Everest too little air is left to do it
  });

  it("keeps PV = nRT and the mass under the piston at both ends of every control", () => {
    const run = (o: P) => { const p = { ...syr, ...o }; return M.syrStep(M.syrStart(p), p, 600); };
    expect(run({}).V).toBeCloseTo(2000 * 353.15 / 293.15, 2);
    expect(run({ clamp: true }).P / 1000).toBeCloseTo(122.06, 1);
    expect(run({ Tb: 20, load: 60 }).V).toBeCloseTo(2000 * 101325 / (101325 + 60 * 9.80665 / M.SYR.A), 0);
    for (const Tb of [0, 95]) for (const load of [0, 60]) for (const v0 of [1200, 2200]) for (const pout of [800, 1040]) for (const clamp of [false, true]) {
      const g = run({ Tb, load, v0, pout, clamp });
      expect(g.P * g.V * 1e-6 / (g.n * g.T)).toBeCloseTo(8.3145, 3);
      expect(g.n).toBeCloseTo(101325 * v0 * 1e-6 / (8.314462 * 293.15), 8);                  // sealed in: no air is gained or lost
      expect(M.syrRho(g) * g.V * 1e-6).toBeCloseTo(g.n * 0.0289647, 6);
      expect(g.V * 1e-6 / M.SYR.A).toBeLessThan(0.185);                                       // the piston stays in its cylinder
    }
  });

  it("turns two litres of air into 2.8 mL of liquid in liquid nitrogen, and loses none of it", () => {
    const p = { ...syr, bath: "ln2" }, g = M.syrStart(p), n = g.n; let last = g.V; M.syrStep(g, p, 5);
    for (let t = 0; t < 40; t++) { M.syrStep(g, p, 5); expect(g.V).toBeLessThanOrEqual(last + 1e-9); expect(g.liq).toBeGreaterThanOrEqual(0); expect(g.liq).toBeLessThanOrEqual(g.n); expect(g.T).toBeGreaterThan(77.3); if (g.liq === 0) { expect(g.T).toBeGreaterThan(81.6); expect(g.P * g.V * 1e-6 / (g.n * g.T)).toBeCloseTo(8.3145, 3); } last = g.V; }
    expect(g.n).toBe(n); expect(g.liq).toBe(n); expect(g.V).toBeCloseTo(2.77, 2); expect(M.syrRho(g)).toBeCloseTo(870, 0);       // 2.41 g at 870 g a litre
    const q = { ...p, clamp: true }, h = M.syrStep(M.syrStart(q), q, 400); expect(h.liq).toBe(0); expect(h.P / 100).toBeCloseTo(267, 0);             // pinned, the push is too weak for it to turn liquid
    for (const o of [{ load: 60 }, { v0: 1200 }, { v0: 2200, pout: 800 }]) { const w = { ...p, ...o }, z = M.syrStep(M.syrStart(w), w, 200); expect(z.liq).toBe(z.n); }
  });

  it("lifts 781 kg with 2,800 m³ at 100 °C on a 15 °C day, needs hotter air on a hot day, and never passes the fabric's limit", () => {
    expect(2800 * (M.atmRho(fly, 0) - M.atmP(fly, 0) / (M.RD * 373.15))).toBeCloseTo(781, 0);
    expect(M.tempToFloat(fly, 0)).toBeCloseTo(76.1, 1);
    expect(M.tempToFloat({ ...fly, Tg: 35 }, 0)).toBeGreaterThan(M.tempToFloat({ ...fly, Tg: 5 }, 0) + 25);
    expect(M.liftOff(fly)).toBeGreaterThan(120); expect(M.liftOff(fly)).toBeLessThan(260);
    for (const o of [{ mass: 1200 }, { vol: 1200 }, { burner: 300 }]) expect(M.liftOff({ ...fly, ...o })).toBeNull();
    for (const burner of [0, 1500]) for (const Tg of [-10, 40]) { const p = { ...fly, burner, Tg }, B = M.balStep(M.balStart(p), p, 1500); expect(B.Tin - 273.15).toBeLessThanOrEqual(120.001); expect(B.z).toBeGreaterThanOrEqual(0); if (!burner) expect(B.z).toBe(0); }
  });

  it("works each prediction out from the state: at the usual, the equal and the nothing-happens settings", () => {
    const Q = M.PREDICT, C = (o: P): P => ({ p: o });
    expect(Q.composition.answer(C(jar))).toBe("fifth");
    expect(Q.composition.answer(C({ ...jar, absorber: "soda", co2: 1000 }))).toBe("no");
    expect(Q.composition.answer(C({ ...jar, absorber: "candle" }))).toBe("more");
    const T = { ...table, flask: 5000, pump: 95 }, D = (o: P, s: P): P => ({ p: { ...T, ...o }, at: 0, tl: 0, out: 0, ta: 9, kind: "weigh", ...s });
    expect(Q.pressure.answer(D({}, { out: 0.95 }))).toBe("less"); expect(Q.pressure.answer(D({ pump: 0 }, {}))).toBe("same"); expect(Q.pressure.done(D({ pump: 0 }, {}))).toBe(true);
    expect(Q.pressure.answer(D({ alt: 8849 }, { at: 8849, kind: "carry" }))).toBe("less"); expect(Q.pressure.done(D({ alt: 8849 }, { at: 4000, kind: "carry" }))).toBe(false); expect(Q.pressure.answer(D({}, { kind: "carry" }))).toBe("same");
    expect(Q.pressure.answer(D({ tilt: 30 }, { tl: 30, kind: "tilt" }))).toBe("same"); expect(Q.pressure.answer(D({ tilt: 45 }, { tl: 45, kind: "tilt" }))).toBe("less");
    expect(Q.ptrho.answer(C(syr))).toBe("more"); expect(Q.ptrho.answer(C({ ...syr, Tb: 20 }))).toBe("same"); expect(Q.ptrho.answer(C({ ...syr, load: 60 }))).toBe("less"); expect(Q.ptrho.answer(C({ ...syr, bath: "ln2" }))).toBe("none"); expect(Q.ptrho.answer(C({ ...syr, bath: "ln2", clamp: true }))).toBe("less");
    expect(Q.ptrho.answer(C({ ...syr, clamp: true, Tb: 0 }))).toBe("less"); expect(Q.ptrho.answer(C({ ...syr, clamp: true, load: 60 }))).toBe("more");
    const B = M.balStart(fly); expect(Q.rise.answer({ p: fly, B, lift: null, b0: 1000 })).toBe("warm"); expect(Q.rise.answer({ p: { ...fly, mass: 1200 }, B, lift: null, b0: 1000 })).toBe("never");
    const weak = { ...fly, burner: 300 }; expect(Q.rise.done({ p: weak, B: M.balStep(M.balStart(weak), weak, 430), lift: null })).toBe(true);    // it can always finish
    expect(Q.rise.answer({ p: { ...fly, burner: 200 }, B: { ...B, t: 200 }, lift: { t: 180, T: 76 }, b0: 1000 })).toBe("warm");                  // working the burner takes nothing back
    for (const [ozone, want] of [[0, "mid"], [150, "mid"], [100, "turn"]] as const) { const L = { rode0: true, p: { ...std, ozone }, C: M.column({ ...std, ozone }), top: 119 }; expect(Q.layers.answer(L)).toBe(want); expect(Q.layers.done(L)).toBe(true); }
    expect(Q.layers.answer({ p: { ...std, ozone: 0 }, C: M.column({ ...std, ozone: 0 }), top: 119 })).toBe("turn");                         // before today's air has been ridden through, the plain question
    const can = (alt: number, crushed: unknown) => D({ alt }, { at: alt, out: 0.95, kind: "can", crushed }); expect(Q.pressure.answer(can(8849, null))).toBe("hold"); expect(Q.pressure.answer(can(3500, { dP: 40000 }))).toBe("crush");
    const V = D({}, { out: 0.95 }); expect(Q.pressure.done(V)).toBe(true); Object.assign(V, { out: 0 }); (V.p as P).pump = 0; expect(Q.pressure.done(V)).toBe(true); expect(Q.pressure.answer(V)).toBe("less");      // a verdict, once given, stands
  });
});

describe("6D-3 The Weather Station — the models", () => {
  const M = engine.InsightLab.models["g6d-weather-station"] as unknown as {
    es: (T: number) => number; dewOf: (e: number) => number;
    weather: (p: P, t: number) => { T: number; Td: number; Psl: number; u10: number; dir: number; R: number; S: number };
    radErr: (p: P, w: P, u: number) => number;
    wetBulb: (T: number, Td: number, P: number, A: number) => number;
    fromBulbs: (T: number, Tw: number, P: number) => { rh: number; Td: number };
    PSY: { whirled: number; still: number };
    stationP: (P: number, z: number, T: number) => number; toSeaLevel: (P: number, z: number, T: number) => number;
    catchEff: (p: P, u: number, snow: boolean) => number;
    cupRPM: (u: number) => number; beaufort: (u: number) => number; windAt: (u: number, z: number, z0: number) => number;
    stationStart: (p: P) => { tips: number; rain: number; caught: number };
    stationStep: (St: unknown, p: P, h: number) => { tips: number; rain: number; caught: number };
    TF: number;
  };

  it("reads 13.8 °C on a whirled wet bulb at 20 °C and 50 %, and a still one reads high", () => {
    const Td = M.dewOf(0.5 * M.es(20));
    expect(M.wetBulb(20, Td, 101325, M.PSY.whirled)).toBeCloseTo(13.8, 1);
    expect(M.wetBulb(20, Td, 101325, M.PSY.still)).toBeGreaterThan(M.wetBulb(20, Td, 101325, M.PSY.whirled) + 0.8);
    expect(M.fromBulbs(20, 14, 101325).rh).toBeCloseTo(51.2, 1);
  });

  it("puts a sunlit thermometer 3.5 °C high, a screened one within a few tenths, and less in wind", () => {
    const sun = { sensor: "glass", expose: "sun" }, scr = { sensor: "glass", expose: "screen" };
    expect(M.radErr(sun, { S: 800 }, 1)).toBeCloseTo(3.52, 2);
    expect(M.radErr(scr, { S: 800 }, 1)).toBeLessThan(0.3);
    expect(M.radErr(sun, { S: 800 }, 6)).toBeLessThan(M.radErr(sun, { S: 800 }, 1));
    expect(M.radErr({ sensor: "black", expose: "sun" }, { S: 800 }, 1)).toBeGreaterThan(10);
  });

  it("reduces Denver's 840 hPa to 1,013 hPa at sea level", () => {
    expect(M.toSeaLevel(840, 1609, 15)).toBeCloseTo(1013.1, 0);
    expect(M.toSeaLevel(M.stationP(1020, 2000, 10), 2000, 10)).toBeCloseTo(1020, 6);
  });

  it("drops the pressure into the front, veers the wind and rains, then clears colder and drier", () => {
    const p = { pattern: "front" }, before = M.weather(p, M.TF - 12), at = M.weather(p, M.TF - 0.5), after = M.weather(p, M.TF + 12);
    expect(at.Psl).toBeLessThan(before.Psl);
    expect(after.Psl).toBeGreaterThan(at.Psl + 8);
    expect(at.R).toBeGreaterThan(5);
    expect(after.dir).toBeGreaterThan(270);
    expect(before.dir).toBeLessThan(240);
    expect(after.Td).toBeLessThan(before.Td - 5);
  });

  it("catches 40 % of snow at 3 m/s unshielded (WMO), a few per cent less rain, and counts 0.2 mm tips", () => {
    expect(100 * M.catchEff({ rim: 10, site: "grass", shield: false }, 3, true)).toBeCloseTo(39.9, 1);
    expect(M.catchEff({ rim: 10, site: "grass", shield: false }, 3, false)).toBeGreaterThan(0.95);
    const p = { pattern: "front", sensor: "glass", expose: "screen", alt: 0, whirl: true, rim: 0.5, site: "grass", shield: false, t0: 0, mast: 10 };
    const St = M.stationStart(p); M.stationStep(St, p, 96);
    expect(St.tips).toBe(Math.floor(St.caught / 0.2));
    expect(St.caught).toBeLessThan(St.rain);
  });

  it("turns the cups at 254 rpm in 5 m/s, gives Beaufort 5 for 10 m/s, and slows the wind near rough ground", () => {
    expect(M.cupRPM(5)).toBeCloseTo(254.5, 0);
    expect(M.cupRPM(0.2)).toBe(0);
    expect(M.beaufort(10)).toBe(5);
    expect(M.windAt(10, 2, 0.03)).toBeCloseTo(7.23, 2);
    expect(M.windAt(10, 2, 1.5)).toBeLessThan(M.windAt(10, 2, 0.03));
  });
});

describe("6D-4 Air Masses and Fronts — the models", () => {
  const M = engine.InsightLab.models["g6d-fronts"] as unknown as {
    airStart: (p: P) => { T: number; Td: number; snow: number; lake: number };
    airStep: (A: unknown, p: P, d: number) => { T: number; Td: number; snow: number; lake: number };
    geostrophic: (dP: number, dn: number, lat: number) => number;
    windAt: (p: P, x: number, y: number) => { u: number; v: number; ug: number; vg: number };
    divAt: (p: P, x: number, y: number) => number;
    margules: (p: P) => number; LCL: (T: number, Td: number) => number;
    frontOf: (p: P) => { slope: number; lift: number; R: number; hours: number; unstable: boolean };
    arrival: (p: P, k: number) => number;
  };
  const run = (o: P) => { const p = { speed: 10, ...o }, A = M.airStart(p); M.airStep(A, p, 10); return A; };

  it("grows lake-effect snow from winter cP air over the Great Lakes, but not in summer", () => {
    const w = run({ path: "lakes", season: "winter" }), s = run({ path: "lakes", season: "summer" });
    expect(w.lake).toBeGreaterThanOrEqual(13);
    expect(w.snow).toBeGreaterThan(10);
    expect(s.snow).toBe(0);
  });

  it("turns Gulf air to fog going north in winter, and wrings Pacific air dry over the Rockies", () => {
    const mt = run({ path: "mtnorth", season: "winter" });
    expect(mt.T - mt.Td).toBeLessThan(0.5);
    const mp = run({ path: "mprockies", season: "winter" });
    expect(mp.Td).toBeLessThan(-8);
  });

  it("gives a 10.8 m/s geostrophic wind for 4 hPa per 300 km at 45° N", () => {
    expect(M.geostrophic(4, 300, 45)).toBeCloseTo(10.77, 2);
  });

  it("spins air anticlockwise and inward round a northern low, the other way in the south, and lifts it there", () => {
    const base = { lx: -600, ly: 0, hx: 700, hy: 0, low: 990, high: 1030, lat: 45, surface: "land" };
    const n = M.windAt({ ...base, hemi: "north" }, -600, 300), s = M.windAt({ ...base, hemi: "south" }, -600, 300);
    expect(n.u).toBeLessThan(0);                                         // north of a northern low the wind blows west
    expect(s.u).toBeGreaterThan(0);
    expect(n.v).toBeLessThan(0);                                         // and in toward the low
    expect(M.divAt({ ...base, hemi: "north" }, -450, 0)).toBeLessThan(0);
    expect(M.divAt({ ...base, hemi: "north" }, 700, 0)).toBeGreaterThan(0);
  });

  it("slopes a cold front 1:117 by Margules and lifts warm air faster than a warm front's 1:189", () => {
    const cold = { setup: "cold", Tw: 18, Tdw: 15, Tc: 4, shear: 40, fspeed: 12, lapse: 7.5 }, warm = { setup: "warm", Tw: 16, Tdw: 13, Tc: 2, shear: 25, fspeed: 7, lapse: 4.5 };
    expect(1 / M.margules(cold)).toBeCloseTo(117.2, 0);
    expect(1 / M.margules(warm)).toBeCloseTo(188.6, 0);
    const C = M.frontOf(cold), Wf = M.frontOf(warm);
    expect(C.lift).toBeGreaterThan(2 * Wf.lift);
    expect(C.R).toBeGreaterThan(Wf.R);
    expect(Wf.hours).toBeGreaterThan(5 * C.hours);
    expect(M.LCL(18, 15)).toBe(375);
  });

  it("times the front between stations: 300 km in 7.5 h is 40 km/h", () => {
    const p = { x0: -200, trackSpeed: 40, spacing: 300 };
    expect(M.arrival(p, 2) - M.arrival(p, 1)).toBeCloseTo(7.5, 6);
  });
});

describe("6D-5 Unequal Heating — the models", () => {
  type Tr = { t: number; sand: number[]; water: number; E: number };
  const M = engine.InsightLab.models["g6d-unequal-heating"] as unknown as {
    dailyInsolation: (lat: number, day: number) => number; noonElev: (lat: number, day: number) => number;
    airMass: (e: number) => number; beamAtGround: (e: number) => number;
    cardTemp: (a: number, I: number, Ta: number, h: number, wet?: boolean) => number;
    traysStart: (p: P) => Tr; traysStep: (T: Tr, p: P, dt: number) => Tr; sandAt: (T: Tr, cm: number) => number;
    tempAt: (p: P, z: number) => number; freezingLevel: (p: P) => number;
    patchSteady: (s: string, I: number, Ta: number) => number;
    dayOf: (p: P, k: string) => number[][]; rangeOf: (r: number[][]) => number;
    SAND: { c: number }; WATER: { c: number };
  };
  const trays = { room: 20, lampI: 600, lampMin: 30, fan: 0, rh: 50, wetSand: false };

  it("gives 436 W/m² a day at the equinox equator, 524 at the June pole, and none at the December pole", () => {
    expect(M.dailyInsolation(0, 80)).toBeCloseTo(436, 0);
    expect(M.dailyInsolation(90, 172)).toBeCloseTo(524, 0);
    expect(M.dailyInsolation(90, 355)).toBe(0);
    expect(M.dailyInsolation(45, 172)).toBeGreaterThan(M.dailyInsolation(45, 355) * 4);
    expect(M.noonElev(0, 80)).toBeCloseTo(90, 0);
  });

  it("doubles the air at 30° sun (Kasten–Young) and cools a card that turns away from the lamp", () => {
    expect(M.airMass(30)).toBeCloseTo(1.99, 2);
    expect(M.beamAtGround(30)).toBeLessThan(M.beamAtGround(90) / 2);
    const t0 = M.cardTemp(0.05, 900, 20, 6.8), t60 = M.cardTemp(0.05, 450, 20, 6.8);
    expect(t0).toBeGreaterThan(t60 + 20);
    expect(M.cardTemp(0.8, 900, 20, 6.8)).toBeLessThan(t60);
  });

  it("heats sand's surface 16.6 °C and water 3.4 °C in 30 minutes, the heat staying near the sand's top", () => {
    const T = M.traysStep(M.traysStart(trays), trays, 1800);
    expect(T.sand[0] - 20).toBeCloseTo(16.6, 0);
    expect(T.water - 20).toBeCloseTo(3.4, 0);
    expect(M.sandAt(T, 4) - 20).toBeLessThan((T.sand[0] - 20) / 5);
    expect(M.WATER.c / M.SAND.c).toBeCloseTo(5.04, 2);
    M.traysStep(T, trays, 1800);
    expect(T.sand[0]).toBeLessThan(T.water + 5);
  });

  it("puts Kilimanjaro's summit at −13.3 °C and the freezing level at 3.85 km", () => {
    const p = { T0: 25, lapseKind: "standard" };
    expect(M.tempAt(p, 5.895)).toBeCloseTo(-13.3, 1);
    expect(M.freezingLevel(p)).toBeCloseTo(3.85, 2);
    expect(M.tempAt({ T0: 25, lapseKind: "dry" }, 1)).toBeCloseTo(15.2, 1);
  });

  it("orders the patches by albedo, with water cooled below the curve by evaporation", () => {
    const s = ["snow", "sand", "grass", "soil", "asphalt"].map(k => M.patchSteady(k, 600, 20));
    for (let i = 1; i < s.length; i++) expect(s[i]).toBeGreaterThan(s[i - 1]);
    expect(M.patchSteady("water", 600, 20)).toBeLessThan(M.patchSteady("sand", 600, 20));
  });

  it("swings a desert 44 °C day to night, grass 23, forest 18, the ocean under 1, and cloud damps it", () => {
    const p = { lat: 35, day: 172, cloud: 1, airT: 25 };
    expect(M.rangeOf(M.dayOf(p, "desert"))).toBeCloseTo(44.6, 0);
    expect(M.rangeOf(M.dayOf(p, "grass"))).toBeGreaterThan(20);
    expect(M.rangeOf(M.dayOf(p, "forest"))).toBeLessThan(M.rangeOf(M.dayOf(p, "grass")));
    expect(M.rangeOf(M.dayOf(p, "ocean"))).toBeLessThan(1);
    expect(M.rangeOf(M.dayOf({ ...p, cloud: 7 }, "desert"))).toBeLessThan(30);
    expect(M.dayOf(p, "desert").length).toBe(96);
  });
});

describe("6D-6 California's Weather Machine — the models", () => {
  type Row = { x: number; z: number; T: number; Td: number; year: number; rate: number };
  const M = engine.InsightLab.models["g6d-california"] as unknown as {
    stationT: (k: string, m: number, o?: P) => number; stationDay: (k: string, m: number, hr: number, o?: P) => number;
    annual: (k: string, o?: P) => { mean: number; range: number; warmest: number };
    NORMALS: Record<string, { T?: number[]; P: number }>; STN: Record<string, { x: number }>;
    seaT: (m: number, o?: P) => { off: number; coast: number };
    parcelRun: (s: P, o?: P) => Row[]; rainAt: (r: Row[], x: number) => Row;
    fogPt: (p: P, k: string, hr: number) => { T: number; fog: boolean; cloud: boolean; marine: boolean };
    FOG: P; moistLapse: (T: number, z: number) => number;
    valleyAir: (p: P, z: number, hr: number) => number; DV: Record<string, number>;
  };
  const rms = (k: string) => { const N = M.NORMALS[k].T as number[]; let e = 0; N.forEach((v, m) => { e += (M.stationT(k, m) - v) ** 2; }); return Math.sqrt(e / 12); };

  it("matches the NOAA 1991–2020 monthly normals within 1.5 °C rms at San Francisco, Sacramento and Death Valley", () => {
    expect(rms("sf")).toBeLessThan(0.7);
    expect(rms("sac")).toBeLessThan(1.3);
    expect(rms("dv")).toBeLessThan(1.5);
    expect(M.stationT("dv", 6)).toBeCloseTo(38.7, 1);
  });

  it("gives San Francisco a small swing peaking in September, the interior a large one peaking in July", () => {
    const sf = M.annual("sf"), sac = M.annual("sac"), dv = M.annual("dv");
    expect(sf.warmest).toBe(8);
    expect(sac.warmest).toBe(6);
    expect(sf.range).toBeLessThan(8);
    expect(sac.range).toBeGreaterThan(14);
    expect(dv.range).toBeGreaterThan(26);
    expect(M.annual("sf", { ocean: false }).range).toBeGreaterThan(15);
  });

  it("cools the coastal sea by upwelling in spring and early summer", () => {
    const s = M.seaT(4);
    expect(s.off - s.coast).toBeGreaterThan(2);
    expect(M.seaT(8).off).toBeGreaterThan(M.seaT(2).off + 2);
  });

  it("rains the storm out on the Sierra's windward slope: annual totals within 15 % of the five stations' records", () => {
    const R = M.parcelRun({});
    for (const k of ["sf", "sac", "blue", "bishop", "dv"]) {
      const v = M.rainAt(R, M.STN[k].x).year, n = M.NORMALS[k].P;
      expect(Math.abs(Math.log(v / n))).toBeLessThan(0.15);
    }
    expect(M.rainAt(R, M.STN.bishop.x).T).toBeGreaterThan(M.rainAt(R, M.STN.blue.x).T);
    expect(M.moistLapse(10, 0)).toBeLessThan(6);
  });

  it("keeps fog on the beach while the sun burns it off inland", () => {
    const p = { ...M.FOG };
    expect(M.fogPt(p, "beach", 6).fog).toBe(true);
    expect(M.fogPt(p, "beach", 14).cloud).toBe(true);
    expect(M.fogPt(p, "valley", 14).cloud).toBe(false);
    expect(M.fogPt({ ...p, sst: 16 }, "beach", 6).cloud).toBe(false);
  });

  it("puts Badwater 9.8 °C/km × 3.45 km = 33.8 °C above Telescope Peak on a July afternoon", () => {
    const d = { dmonth: 6, sink: 0, zi: 4, surface: "gravel", dwind: 2 };
    expect(M.valleyAir(d, M.DV.floor, 15) - M.valleyAir(d, M.DV.telescope, 15)).toBeCloseTo(33.8, 1);
    expect(M.stationDay("sac", 6, 15)).toBeGreaterThan(M.stationDay("sf", 6, 15) + 12);
  });
});
