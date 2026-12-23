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
  type Bulb = { T: number; t: number; Qsun: number; Qair: number; Qir: number; E: number };
  type Can = { t: number; mw: number; Tw: number; Ts: number; ice: number[]; dew: number; ran: number; came: number; cubes: number; Qair: number; Qdew: number; Qran: number; first: number | null; fogAt: { t: number; T: number } | null };
  type Wet = { dry: number; wet: number; t: number; spun: number };
  type Wx = { T: number; Td: number; rh: number; Psl: number; u: number; dir: number; cloud: number; rain: number; sun: number; el: number; az: number };
  type Clue = { trend: number; turn: number; cooled: number; gap: number };
  const M = engine.InsightLab.models["g6d-weather-station"] as unknown as {
    es: (T: number) => number; dewOf: (e: number) => number; rhOf: (T: number, Td: number) => number; vapOf: (T: number, rh: number) => number; dewAt: (T: number, rh: number) => number;
    BULB: { C: number }; bulbState: (p: P) => { T: number; over: number; tau: number; settle: number; sun: number; airW: number; ir: number };
    bulbStart: (p: P) => Bulb; bulbStep: (b: Bulb, p: P, dt: number) => Bulb; flows: (p: P, T: number) => { sun: number; air: number; ir: number; net: number }; wireOver: (p: P) => number;
    tempAnswer: (p: P) => string; tempDone: (b: Bulb, p: P) => boolean;
    stationP: (P: number, z: number, T: number) => number; storm: (p: P, t: number) => { P: number; x: number; y: number; r: number; u: number; dir: number; cloud: number; rain: number };
    swell: (P: number) => number; needle: (P: number) => number; wordOf: (P: number) => string; baroAnswer: (p: P) => string; baroMove: (p: P) => number;
    TIN: { h: number; max: number; cube: number }; canStart: (p: P) => Can; canDrop: (C: Can) => Can; canStep: (C: Can, p: P, dt: number, stir?: number) => Can; canHeat: (C: Can) => number; canDew: (C: Can) => number; fogOf: (C: Can) => number; wetH: (C: Can) => number;
    canAnswer: (p: P) => string; canDone: (C: Can, p: P) => boolean;
    psyA: (u: number) => number; slingU: (n: number) => number; wetAim: (p: P, n: number) => number; wetTau: (p: P, n: number) => number; wetStart: (p: P) => Wet; wetStep: (W: Wet, p: P, n: number, dt: number) => Wet; dewFrom: (dry: number, wet: number) => number; wetAnswer: (p: P) => string; wetDone: (W: Wet, p: P) => boolean;
    catchOf: (u: number, snow: boolean) => number; rimWind: (p: P) => number; catchB: (p: P) => number; caught: (p: P, f?: number) => { A: number; B: number; spill: number; rain: number; litres: number; missed: number }; rainAnswer: (p: P) => string;
    dropSpeed: (D: number, snow: boolean) => number; dropPath: (p: P, x0: number, o?: P) => { pts: number[][]; into: boolean; t: number };
    cupRate: (u: number) => number; beaufort: (u: number) => number; pointOf: (d: number) => string; goesTo: (p: P) => string; vaneStart: (a: number) => { a: number; w: number }; vaneStep: (V: { a: number; w: number }, dir: number, u: number, dt: number) => { a: number; w: number };
    balloonPath: (p: P, spot: number, t: number) => number[]; hoopOf: (p: P, spot: number, r?: number) => { miss: number; hit: boolean; t: number | null; gone: number }; windAnswer: (p: P) => string;
    weatherDay: (d: string, h: number) => Wx; answerOf: (d: string, h: number) => string; cluesOf: (d: string, h: number) => Clue; callFrom: (k: Clue) => string; OPEN: Record<string, number[]>;
  };
  const lawn = { air: 25, sun: 900, wind: 1, bulb: "black", place: "sun" }, over = (o: P) => M.bulbState({ ...lawn, ...o }).over;
  const finite = (o: unknown): boolean => (typeof o === "number" ? Number.isFinite(o) : o && typeof o === "object" ? Object.values(o).every(finite) : true);

  it("gives the dew points and whirled wet bulbs of a 25 °C room, and 23 g of vapour in a full cubic metre", () => {
    for (const [rh, Td, Tw] of [[20, 0.5, 12.6], [30, 6.2, 14.5], [50, 13.9, 17.9], [70, 19.1, 21.0], [90, 23.2, 23.7]]) {
      expect(M.dewAt(25, rh)).toBeCloseTo(Td, 1); expect(M.wetAim({ room: 25, rh }, 3)).toBeCloseTo(Tw, 1); expect(M.rhOf(25, M.dewAt(25, rh))).toBeCloseTo(rh, 6);
    }
    expect(M.vapOf(25, 100)).toBeCloseTo(23.0, 1); expect(M.vapOf(25, 50)).toBeCloseTo(11.5, 1); expect(M.es(100)).toBeGreaterThan(101000);
  });

  it("heats a bulb by sunlight and not by air: 8 °C over the air painted black, 2.4 clear, 2.0 white in 1 m/s; the thin wire keeps to the published 0.07 °C for 100 W/m²", () => {
    expect(over({})).toBeCloseTo(7.9, 1); expect(over({ bulb: "clear" })).toBeCloseTo(2.4, 1); expect(over({ bulb: "white" })).toBeCloseTo(2.0, 1);
    for (const wind of [1.1, 2, 5, 8]) for (const sun of [200, 600, 1000]) expect(M.wireOver({ ...lawn, wind, sun })).toBeLessThan(0.07 * sun / 100);                    // WMO-No. 8, I, ch. 2
    expect(M.wireOver({ ...lawn, wind: 0.2, sun: 1000 })).toBeLessThan(1);
    for (const bulb of ["clear", "white", "black"]) expect(M.bulbState({ ...lawn, bulb, sun: 1000, wind: 0.2 }).over).toBeLessThan(25);                                 // WMO: up to 25 °C "under extremely unfavourable conditions"
    for (const air of [0, 25, 40]) expect(over({ air, sun: 1000, wind: 0.2, place: "screen", bulb: "clear" })).toBeLessThan(0.87);                                       // Harrison 2010: at most 0.87 °C in a calm
  });

  it("balances the watts at the steady reading and the joules on the way there, at every corner", () => {
    for (const air of [0, 40]) for (const sun of [0, 1000]) for (const wind of [0.2, 8]) for (const bulb of ["clear", "white", "black"]) for (const place of ["sun", "shade", "screen"]) {
      const p = { air, sun, wind, bulb, place }, s = M.bulbState(p); expect(finite(s)).toBe(true); expect(Math.abs(s.sun - s.airW - s.ir)).toBeLessThan(1e-9);
      const b = M.bulbStep(M.bulbStart(p), p, 1200); expect(b.Qsun - b.Qair - b.Qir).toBeCloseTo((b.T - air) * M.BULB.C, 6); expect(b.T).toBeCloseTo(s.T, 1); expect(M.tempDone(b, p)).toBe(true);
      if (sun === 0) expect(Math.abs(s.over)).toBeLessThan(0.001); expect(s.over).toBeGreaterThan(-0.001); expect(s.tau).toBeGreaterThan(20); expect(s.tau).toBeLessThan(place === "screen" ? 190 : 130);
    }
    const p = { ...lawn, wind: 1 }, s = M.bulbState(p), b = M.bulbStep(M.bulbStart(p), p, s.settle); expect((b.T - 25) / s.over).toBeGreaterThan(0.93); expect(s.settle).toBeGreaterThan(150); expect(s.settle).toBeLessThan(240);
  });

  it("reads higher in more sunlight, lower in more wind, black over clear over white; a fan does nothing in thick cloud", () => {
    for (const place of ["sun", "shade", "screen"]) for (const bulb of ["clear", "white", "black"]) {
      for (let sun = 0; sun < 1000; sun += 100) expect(over({ place, bulb, sun: sun + 100 })).toBeGreaterThan(over({ place, bulb, sun }));
      for (let wind = 0.2; wind < 7.9; wind += 0.4) { expect(over({ place, bulb, wind: wind + 0.4 })).toBeLessThan(over({ place, bulb, wind })); expect(Math.abs(over({ place, bulb, sun: 0, wind }))).toBeLessThan(0.001); }
    }
    for (const wind of [0.2, 1, 8]) { expect(over({ wind })).toBeGreaterThan(over({ wind, bulb: "clear" })); expect(over({ wind, bulb: "clear" })).toBeGreaterThan(over({ wind, bulb: "white" })); }
  });

  it("answers the thermometer's prediction from the state: the shade and the screen always the same as the air, never below", () => {
    const seen = new Set<string>();
    for (let air = 0; air <= 40; air += 10) for (let sun = 0; sun <= 1000; sun += 100) for (const wind of [0.2, 0.5, 1, 2, 3, 5, 8]) for (const bulb of ["clear", "white", "black"]) for (const place of ["sun", "shade", "screen"]) {
      const a = M.tempAnswer({ air, sun, wind, bulb, place }); seen.add(a); if (place !== "sun" || sun === 0) expect(a).toBe("same"); if (bulb !== "black" && !(sun === 1000 && wind === 0.2 && air === 40)) expect(a).not.toBe("lot");                                        // a clear bulb reaches 5.2 in that one corner
    }
    expect([...seen].sort()).toEqual(["bit", "lot", "same"]);
    expect(M.tempAnswer(lawn)).toBe("lot"); expect(M.tempAnswer({ ...lawn, wind: 5 })).toBe("bit"); expect(M.tempAnswer({ ...lawn, bulb: "clear" })).toBe("bit"); expect(M.tempAnswer({ ...lawn, bulb: "white", wind: 0.2 })).toBe("bit");
  });

  it("follows the U.S. Standard Atmosphere up the hill: 978 hPa at 300 m, 834 at Denver's 1,609 m; the box swells by less than a hair", () => {
    expect(M.stationP(1013.25, 300, 15)).toBeCloseTo(977.7, 1); expect(M.stationP(1013.25, 1609, 15)).toBeCloseTo(834.3, 0); expect(M.stationP(1013.25, 11000, 15)).toBeCloseTo(226.3, 0);
    expect(1013.25 - M.stationP(1013.25, 100, 15)).toBeCloseTo(12, 0);
    for (let H = 0; H < 500; H += 50) expect(M.stationP(1015, H + 50, 15)).toBeLessThan(M.stationP(1015, H, 15));
    expect(M.swell(985)).toBeCloseTo(0.06, 6); expect(M.swell(M.stationP(1015, 500, 15))).toBeLessThan(0.13); expect(M.needle(1000)).toBe(0); expect(M.needle(950)).toBeCloseTo(-135, 6);
    for (const P of [M.stationP(1015, 500, 15), 960, 1035]) expect(Math.abs(M.needle(P))).toBeLessThan(135);                                                               // on the dial at every setting
    expect([M.wordOf(M.stationP(1015, 300, 15)), M.wordOf(M.stationP(1015, 500, 15)), M.wordOf(1015)]).toEqual(["RAIN", "STORMY", "FAIR"]);
  });

  it("sends a smooth low past: down and all the way back, wind anticlockwise and turned inward, rain only under thick cloud", () => {
    for (const Pc of [960, 985, 1010, 1015, 1020, 1035]) for (const d of [0, 100, 600, 1500]) for (const side of ["north", "south"]) {
      const p = { Pc, d, side }; expect(M.storm(p, -24).P).toBeCloseTo(M.storm(p, 24).P, 9);
      for (let t = -24; t < 24; t += 0.5) {
        const a = M.storm(p, t), b = M.storm(p, t + 0.5); expect(finite(a)).toBe(true); expect(Math.abs(a.P - b.P)).toBeLessThan(2.2); expect(a.u).toBeLessThan(30); expect(a.cloud).toBeGreaterThanOrEqual(0); expect(a.cloud).toBeLessThanOrEqual(1);
        if (a.rain > 0) expect(a.cloud).toBeGreaterThan(0.6); if (Pc >= 1015) expect(a.rain).toBe(0); if (t < 0 && Pc < 1015) expect(b.P).toBeLessThanOrEqual(a.P); if (t < 0 && Pc > 1015) expect(b.P).toBeGreaterThanOrEqual(a.P);
        if (a.r > 1 && Pc !== 1015) { const to = (a.dir + 180) * Math.PI / 180, inn = (Math.sin(to) * a.x + Math.cos(to) * a.y) / a.r, turn = (-a.x * Math.cos(to) + a.y * Math.sin(to)) / a.r; expect(inn * (Pc < 1015 ? 1 : -1)).toBeCloseTo(Math.sin(25 * Math.PI / 180), 6); expect(turn * (Pc < 1015 ? 1 : -1)).toBeGreaterThan(0.9); }
      }
    }
    const w = (t: number) => M.storm({ Pc: 985, d: 200, side: "north" }, t).dir; expect(w(-10)).toBeGreaterThan(135); expect(w(-10)).toBeLessThan(200); expect(w(10)).toBeGreaterThan(270);      // it passes to the north: the wind goes round from south to north-west
    for (let d = 0; d < 1500; d += 100) expect(M.storm({ Pc: 985, d: d + 100 }, 0).P).toBeGreaterThan(M.storm({ Pc: 985, d }, 0).P);
  });

  it("answers both barometer jobs from the state, at the usual, far, flat and nothing-happens settings", () => {
    const S = (Pc: number, d: number) => M.baroAnswer({ job: "storm", Pc, d }), H = (h: number) => M.baroAnswer({ job: "hill", H: h });
    expect([S(985, 100), S(960, 0), S(1035, 0), S(1015, 0), S(985, 1500), S(960, 1500), S(1035, 1500), S(1012, 0)]).toEqual(["dip", "dip", "bump", "still", "still", "still", "still", "still"]);
    expect([H(0), H(20), H(30), H(300), H(500)]).toEqual(["still", "still", "stay", "stay", "stay"]);
    for (let Pc = 960; Pc <= 1035; Pc += 5) for (let d = 0; d <= 1500; d += 50) expect(["dip", "bump", "still"]).toContain(S(Pc, d));
  });

  const cool = (p: P, cubes: number, gap: number, secs: number, stir = 1) => { const C = M.canStart(p); let k = 0; for (let t = 0; t < secs; t++) { if (k < cubes && t >= k * gap) { M.canDrop(C); k++; } M.canStep(C, p, 1, stir); } return C; };
  it("keeps every joule and every gram in the can, at all corners, stirred or not, and never freezes or overflows it", () => {
    for (const room of [15, 25, 35]) for (const rh of [10, 50, 100]) for (const cubes of [0, 1, 16]) for (const stir of [0, 1]) {
      const p = { room, rh }, C0 = M.canStart(p), h0 = M.canHeat(C0), C = cool(p, cubes, 5, 900, stir), ice = C.ice.reduce((a, b) => a + b, 0), k = C.cubes * M.TIN.cube;
      expect(finite(C)).toBe(true); expect(Math.abs(M.canHeat(C) - (h0 - k * 334000 + C.Qair + C.Qdew - C.Qran))).toBeLessThan(5);                // of tens of thousands of joules
      expect(C.mw + ice + C.dew + C.ran).toBeCloseTo(0.3 + k + C.came, 9); expect(C.Tw).toBeGreaterThanOrEqual(0); expect(C.Ts).toBeGreaterThanOrEqual(0); expect(C.Ts).toBeLessThanOrEqual(room + 1e-9); expect(M.wetH(C)).toBeLessThan(M.TIN.h - 0.01);
      if (!cubes) { expect(C.Tw).toBeCloseTo(room, 6); expect(C.fogAt).toBeNull(); }
    }
    expect(cool({ room: 25, rh: 50 }, 4, 0, 60, 1).Tw).toBeLessThan(cool({ room: 25, rh: 50 }, 4, 0, 60, 0).Tw - 1);                         // stirring melts the ice faster
  });

  it("starts the dew at the dew point, shows fog a degree or two later, sooner with more ice and in damper air, and dries again", () => {
    for (const rh of [40, 50, 70, 90]) { const p = { room: 25, rh }, C = cool(p, 12, 60, 720), Td = M.dewAt(25, rh); expect(Math.abs(C.first! - Td)).toBeLessThan(0.2); expect(C.fogAt!.T).toBeLessThan(Td); expect(C.fogAt!.T).toBeGreaterThan(Td - 3); }
    const t = (rh: number, gap: number) => cool({ room: 25, rh }, 12, gap, 720).fogAt!.t; expect(t(50, 0)).toBeLessThan(t(50, 40)); expect(t(70, 40)).toBeLessThan(t(50, 40)); expect(t(50, 40)).toBeLessThan(t(35, 40));
    const p = { room: 25, rh: 50 }, C = cool(p, 8, 5, 400); expect(M.fogOf(C)).toBeGreaterThan(0.9); const wet = M.canDew(C); C.mw = 0.38; C.ice = []; C.Tw = 25; M.canStep(C, p, 7200, 1); expect(M.canDew(C)).toBeLessThan(wet * 0.05);       // warm water poured in: the fog goes back into the air
  });

  it("answers the can's prediction as the can behaves, and can always finish", () => {
    const A = (room: number, rh: number) => M.canAnswer({ room, rh }); expect([A(25, 10), A(25, 19), A(25, 50), A(25, 80), A(25, 85), A(25, 100), A(35, 10), A(15, 35)]).toEqual(["never", "never", "many", "many", "once", "once", "never", "never"]);
    for (const room of [15, 20, 25, 30, 35]) for (const rh of [10, 14, 18, 22, 26, 30, 36, 42, 60, 84, 100]) {
      const p = { room, rh }, a = M.canAnswer(p), C = cool(p, 16, 5, 900); expect(["once", "many", "never"]).toContain(a); expect(M.canDone(C, p)).toBe(true); if (a !== "never") expect(C.fogAt).not.toBeNull(); else expect(C.fogAt === null || C.fogAt.t > 300).toBe(true);
    }
  });

  it("whirls the wet bulb down to the psychrometer's answer: 6.6 × 10⁻⁴ fast, 11 × 10⁻⁴ still; quicker when faster, never to 0 °C", () => {
    expect(M.psyA(4)).toBeCloseTo(6.62e-4, 6); expect(M.psyA(0)).toBeCloseTo(11.12e-4, 6); expect(M.psyA(0)).toBeLessThan(12e-4);                 // Harrison & Wood 2012: 11.3 ± 0.4; WMO: up to 12
    expect(M.slingU(4)).toBeCloseTo(8.8, 1);
    const p = { room: 25, rh: 50 }; expect(M.wetAim(p, 0)).toBeGreaterThan(M.wetAim(p, 2) + 0.8); for (const n of [0, 0.5, 1, 2, 3]) expect(M.wetTau(p, n + 0.5)).toBeLessThan(M.wetTau(p, n));
    for (const room of [15, 25, 35]) for (const rh of [10, 50, 90, 100]) { const q = { room, rh }, W = M.wetStart(q); let last = room; for (let t = 0; t < 60; t++) { M.wetStep(W, q, 2, 1); expect(W.wet).toBeLessThanOrEqual(last + 1e-9); last = W.wet; } expect(M.wetDone(W, q)).toBe(true); expect(W.wet).toBeGreaterThan(3); expect(W.wet - M.wetAim(q, 2)).toBeLessThan(0.5); expect(M.dewFrom(room, M.wetAim(q, 2))).toBeCloseTo(M.dewAt(room, rh), 1); }
    expect([10, 50, 90, 98, 100].map((rh) => M.wetAnswer({ room: 25, rh }))).toEqual(["stop", "stop", "stop", "same", "same"]);
  });

  const rain = { fall: 20, w: 40, shape: "straight", h: 0.3, wind: 0, snow: false };
  it("stands as deep in a wide vessel as in a narrow one, ten times as deep in the funnel's tube, and spills after 2 inches", () => {
    for (const w of [5, 20, 60]) { const c = M.caught({ ...rain, w }); expect(c.B).toBeCloseTo(20, 9); expect(c.litres).toBeCloseTo(20 * Math.PI * w * w / 40000, 9); }
    expect(M.caught({ ...rain, shape: "funnel" }).B).toBeCloseTo(200, 9);
    const big = M.caught({ ...rain, fall: 305, shape: "funnel" }); expect(big.B).toBe(508); expect(big.B * 0.1 + big.spill * 0.9).toBeCloseTo(305, 6);                 // Holt, Missouri, 22 June 1947: 305 mm. Tube and can together give it all back
    for (const f of [0, 0.3, 1]) for (const fall of [5, 300]) for (const w of [5, 60]) for (const h of [0.3, 2]) for (const wind of [0, 8]) for (const snow of [false, true]) for (const shape of ["straight", "funnel"]) { const c = M.caught({ fall, w, h, wind, snow, shape }, f); expect(finite(c)).toBe(true); expect(c.rain + c.missed).toBeCloseTo(fall * f, 9); expect(c.rain).toBeGreaterThanOrEqual(0); expect(c.missed).toBeGreaterThanOrEqual(0); expect(shape === "funnel" ? c.B * 0.1 + c.spill * 0.9 : c.B).toBeCloseTo(c.rain, 6); }
  });

  it("loses snow and rain as real gauges do: 53 % of snow caught at 3 m/s, 94 and 87 % of rain at 0.3 and 1 m", () => {
    expect(100 * M.catchOf(3, true)).toBeCloseTo(52, 0); const hellmann = (u: number) => 100 + 1.13 * u * u - 19.45 * u, spice = (u: number) => 100 * (0.86 * Math.exp(-0.371 * u) + 0.229);       // Goodison et al. 1998, as given by Adam & Lettenmaier 2002; Kochendorfer et al. 2017
    for (const u of [1, 2, 3, 4]) { expect(Math.abs(100 * M.catchOf(u, true) - hellmann(u))).toBeLessThan(8); expect(Math.abs(100 * M.catchOf(u, true) - spice(u))).toBeLessThan(8); }
    const at = (z: number) => 2.22 * Math.log(z / 0.03) / Math.log(2 / 0.03); expect(100 * M.catchOf(at(0.305), false)).toBeCloseTo(93.7, 0); expect(Math.abs(100 * M.catchOf(at(1), false) - 87.3)).toBeLessThan(3.5);      // Muchan & Dixon 2019, wind 2.22 m/s at 2 m
    for (const snow of [false, true]) { for (let wind = 0; wind < 8; wind++) expect(M.catchB({ ...rain, snow, wind: wind + 1 })).toBeLessThan(M.catchB({ ...rain, snow, wind })); for (let h = 0.3; h < 1.95; h += 0.1) expect(M.catchB({ ...rain, snow, wind: 5, h: h + 0.1 })).toBeLessThan(M.catchB({ ...rain, snow, wind: 5, h })); }
    for (const h of [0.3, 1, 2]) for (const wind of [1, 4, 8]) expect(M.catchB({ ...rain, h, wind, snow: true })).toBeLessThan(M.catchB({ ...rain, h, wind }));
    expect(M.catchB({ ...rain, h: 2, wind: 8, snow: true })).toBeGreaterThan(0.15);
  });

  it("answers the rain's prediction at the usual, windy, snowy and overflowing settings", () => {
    const A = (o: P) => M.rainAnswer({ ...rain, ...o }); expect([A({}), A({ w: 5 }), A({ w: 60 }), A({ shape: "funnel" }), A({ fall: 300, shape: "funnel" }), A({ wind: 1 }), A({ snow: true, wind: 5, h: 2 }), A({ snow: true }), A({ wind: 8 }), A({ snow: true, wind: 8, h: 2, shape: "funnel", fall: 300 })]).toEqual(["same", "same", "same", "deeper", "deeper", "same", "less", "same", "less", "deeper"]);
  });

  it("carries drops down through the wind at their own speed, into the mouth in still air, and lets flakes blow past", () => {
    expect(M.dropSpeed(1, false)).toBeCloseTo(4.0, 1); expect(M.dropSpeed(3, false)).toBeCloseTo(7.95, 1);
    expect(M.dropPath(rain, 0.1).into).toBe(true); expect(M.dropPath(rain, 0.25).into).toBe(false); expect(M.dropPath(rain, 0.1).pts[0][0]).toBeCloseTo(0.1, 6);
    const share = (p: P, D: number) => { let k = 0; for (let i = 0; i < 80; i++) k += M.dropPath(p, -0.6 + (i + 0.5) / 80, { D, n: 4 }).into ? 1 : 0; return k / 80 / 0.4; };
    const snow = { ...rain, snow: true, wind: 4, h: 1 }; expect(Math.abs(share(snow, 1) - M.catchB(snow))).toBeLessThan(0.08); expect(share({ ...rain, wind: 4, h: 1 }, 3)).toBeGreaterThan(0.9);
    for (const snowy of [false, true]) for (const wind of [0, 8]) for (const h of [0.3, 2]) for (const w of [5, 60]) for (const x0 of [-0.3, 0, 0.3]) { const d = M.dropPath({ ...rain, snow: snowy, wind, h, w }, x0); expect(finite(d.pts)).toBe(true); expect(d.t).toBeLessThan(10); expect(d.pts[d.pts.length - 1][1]).toBeLessThanOrEqual(h + 1e-9); }
  });

  it("points the vane into the wind, turns the cups in step with it, and names the winds by the Beaufort table", () => {
    for (const [from, to] of [[0, 270], [350, 10], [90, 91]]) for (const u of [2, 5, 15]) { const V = M.vaneStep(M.vaneStart(from), to, u, 30 / u); expect(Math.abs(((V.a - to + 540) % 360) - 180)).toBeLessThan(2); }
    const still = M.vaneStep(M.vaneStart(40), 270, 0, 60); expect(still.a).toBeCloseTo(40, 9);
    expect(M.cupRate(0)).toBe(0); expect(M.cupRate(10) / M.cupRate(5)).toBeCloseTo(2, 9); expect(5 / (M.cupRate(5) * 2 * Math.PI * 0.612)).toBeCloseTo(2.6, 6);
    expect([0, 0.2, 0.3, 1.6, 5, 10, 15].map(M.beaufort)).toEqual([0, 0, 1, 2, 3, 5, 7]);
    expect([0, 45, 90, 270, 337.5, 359].map(M.pointOf)).toEqual(["north", "north-east", "east", "west", "north-north-west", "north"]);
  });

  it("takes the balloon through the hoop only from the wind's own side: 100 m in 20 s at 5 m/s, 12.5 s at 8", () => {
    const w = { from: 270, u: 5 }; expect(M.hoopOf(w, 270)).toMatchObject({ hit: true, t: 20 }); expect(M.hoopOf({ ...w, u: 8 }, 270).t).toBeCloseTo(12.5, 9); expect(M.hoopOf(w, 90).hit).toBe(false); expect(M.hoopOf(w, 285).hit).toBe(false); expect(M.hoopOf(w, 285).miss).toBeCloseTo(25.9, 1);
    for (let from = 0; from < 360; from += 22.5) for (const u of [0, 1, 15]) { const p = { from, u }, h = M.hoopOf(p, from), end = M.balloonPath(p, from, h.gone); expect(finite(end)).toBe(true); expect(Number.isFinite(h.gone)).toBe(true); expect(h.hit).toBe(u > 0); if (u) { const [x, y] = M.balloonPath(p, from, h.t!); expect(Math.hypot(x, y)).toBeLessThan(1e-6); } expect(M.windAnswer(p)).toBe(u ? "away" : "nowhere"); }
    const [x] = M.balloonPath(w, 270, 40); expect(x).toBeCloseTo(100, 6); expect(M.goesTo(w)).toBe("east");
  });

  it("makes four days that hang together: dew point under temperature, rain only from thick cloud, everything smooth", () => {
    for (const d of ["A", "B", "C", "D"]) for (let h = 6; h < 60; h += 0.1) {
      const w = M.weatherDay(d, h), n = M.weatherDay(d, h + 0.1); expect(finite(w)).toBe(true); expect(w.Td).toBeLessThan(w.T); expect(w.rh).toBeLessThan(100); expect(w.cloud).toBeGreaterThanOrEqual(0); expect(w.cloud).toBeLessThanOrEqual(8); expect(w.rain).toBeGreaterThanOrEqual(0); expect(w.u).toBeGreaterThan(0.3); expect(w.sun).toBeLessThan(1000);
      if (w.rain > 0.5) { expect(w.cloud).toBeGreaterThan(6); expect(w.T - w.Td).toBeLessThan(10); if (M.weatherDay(d, h - 1.5).rain > 5) expect(w.T - w.Td).toBeLessThan(3); } if (w.el < 0) expect(w.sun).toBe(0); expect(Math.abs(w.T - n.T)).toBeLessThan(1.2); expect(Math.abs(w.Psl - n.Psl)).toBeLessThan(0.5); expect(["fine", "coming", "pour", "cleared"]).toContain(M.answerOf(d, h));
    }
    const A = (h: number) => M.weatherDay("A", h); expect(A(37).T).toBeCloseTo(22.0, 1); expect(A(43).T).toBeCloseTo(10.0, 1); expect(A(39).Psl).toBeCloseTo(1002.2, 1); expect(A(52).Psl).toBeCloseTo(1020.7, 0); expect(A(42).el).toBeGreaterThan(5); expect(A(42).az).toBeGreaterThan(270);         // the clearing sky is lit from the west
    for (const [d, f] of [["A", 39], ["D", 31], ["C", 41]] as const) { let lo = 0, P0 = 1e9, turn = 0, fast = 0, drop = 0, cold = 0; for (let h = f - 8; h < f + 8; h += 0.1) { const a = M.weatherDay(d, h), b = M.weatherDay(d, h + 0.5); if (a.Psl < P0) { P0 = a.Psl; lo = h; } if (b.dir - a.dir > turn) { turn = b.dir - a.dir; fast = h + 0.25; } if (a.T - b.T > drop) { drop = a.T - b.T; cold = h + 0.25; } } for (const x of [lo, fast, cold]) expect(Math.abs(x - f)).toBeLessThan(0.8); }       // the needle's lowest, the wind's turn and the cold: one hour
  });

  it("opens the shutters only when the sky is plain: an hour from every border, all four answers, and needle with wind together decide", () => {
    const got: Record<string, Clue[]> = {};
    for (const d of ["A", "B", "C", "D"]) for (const h of M.OPEN[d]) {
      const a = M.answerOf(d, h); for (let k = -0.95; k <= 0.96; k += 0.05) expect(M.answerOf(d, h + k)).toBe(a);
      const k = M.cluesOf(d, h), w = M.weatherDay(d, h); expect(M.callFrom(k)).toBe(a); (got[a] ||= []).push(k); expect(h - 12).toBeGreaterThanOrEqual(0);
      if (a === "pour") expect(w.rain).toBeGreaterThan(5); if (a === "fine") { expect(w.cloud).toBeLessThan(3); for (let j = 0; j < 12; j++) expect(M.weatherDay(d, h + j).rain).toBe(0); } if (a === "coming") { expect(w.cloud).toBeGreaterThan(4); expect(w.rain).toBe(0); } if (a === "cleared") { expect(w.cloud).toBeLessThan(3); expect(k.cooled).toBeGreaterThan(1); }
    }
    expect(Object.keys(got).sort()).toEqual(["cleared", "coming", "fine", "pour"]); for (const a of Object.keys(got)) expect(got[a].length).toBeGreaterThan(3);
    const near = (key: "trend" | "turn", a: string, b: string) => Math.min(...got[a].flatMap((x) => got[b].map((y) => Math.abs(x[key] - y[key])))); expect(near("trend", "fine", "pour")).toBeLessThan(0.6); expect(near("turn", "fine", "coming")).toBeLessThan(3); expect(near("turn", "pour", "cleared")).toBeLessThan(5);       // one clue alone is not enough
  });
});

describe("6D-3 The Weather Station — the lab as a student runs it", () => {
  type St = P & { p: P; ta: number; fin: { a: string; w: string; p: P } | null };
  const M = engine.InsightLab.models["g6d-weather-station"] as unknown as { setup: (S: St) => void; step: (S: St, dt: number) => void; preset: (p: P) => P; VISITS: Record<string, number[]>; answerOf: (d: string, h: number) => string; weatherDay: (d: string, h: number) => { el: number };
    PREDICT: Record<string, { ask: (S: St) => string; options: { v: string }[] | ((S: St) => { v: string }[]); about: (S: St) => string; answer: (S: St) => string; done: (S: St) => boolean; why: (S: St) => string }> };
  const start = (o: P): St => { const S = { p: M.preset(o) } as St; M.setup(S); return S; };
  const run = (o: P, secs = 60): St => { const S = start(o); for (let t = 0; t < secs && !S.fin; t += 0.05) M.step(S, 0.05); return S; };
  const words = (S: St) => { const Q = M.PREDICT[String(S.p.setup)], all = [Q.ask(S), Q.why(S), ...(typeof Q.options === "function" ? Q.options(S) : Q.options).map((o) => JSON.stringify(o))].join(" "); expect(all).not.toMatch(/undefined|NaN|null|Infinity|\ba (east|8|11)/); return all; };

  it("gives every experiment an answer that is one of its options, at usual, extreme and nothing-happens settings, whether or not the student predicts", () => {
    const cases: [P, string][] = [
      [{}, "lot"], [{ place: "shade" }, "same"], [{ place: "screen", wind: 0.2, sun: 1000 }, "same"], [{ sun: 0, wind: 8 }, "same"], [{ bulb: "white" }, "bit"], [{ air: 0, sun: 1000, wind: 0.2 }, "lot"],
      [{ setup: "barometer" }, "dip"], [{ setup: "barometer", d: 1200 }, "still"], [{ setup: "barometer", Pc: 1015 }, "still"], [{ setup: "barometer", Pc: 1032 }, "bump"], [{ setup: "barometer", Pc: 960, d: 0 }, "dip"], [{ setup: "barometer", job: "hill" }, "stay"], [{ setup: "barometer", job: "hill", H: 10 }, "still"], [{ setup: "barometer", job: "hill", H: 500 }, "stay"],
      [{ setup: "humidity" }, "many"], [{ setup: "humidity", rh: 90, cubes: 3 }, "once"], [{ setup: "humidity", rh: 100, cubes: 1 }, "once"], [{ setup: "humidity", rh: 10, cubes: 16 }, "never"], [{ setup: "humidity", tool: "whirl" }, "stop"], [{ setup: "humidity", tool: "whirl", rh: 100 }, "same"],
      [{ setup: "precipitation" }, "same"], [{ setup: "precipitation", w: 5 }, "same"], [{ setup: "precipitation", shape: "funnel", h: 0.7 }, "deeper"], [{ setup: "precipitation", shape: "funnel", h: 0.7, fall: 305 }, "deeper"], [{ setup: "precipitation", snow: true, gust: 5, h: 1.5 }, "less"], [{ setup: "precipitation", snow: true }, "same"],
      [{ setup: "wind" }, "away"], [{ setup: "wind", u: 0 }, "nowhere"], [{ setup: "wind", u: 1, from: 337.5 }, "away"], [{ setup: "wind", u: 15, from: 90 }, "away"], [{ setup: "station" }, "pour"], [{ setup: "station", day: "A", visit: 3 }, "coming"], [{ setup: "station", day: "A", visit: 6 }, "cleared"], [{ setup: "station", day: "B", visit: 4 }, "fine"]];
    for (const [o, want] of cases) {
      const S = run(o), Q = M.PREDICT[String(S.p.setup)]; expect([JSON.stringify(o), S.fin?.a]).toEqual([JSON.stringify(o), want]);
      expect((typeof Q.options === "function" ? Q.options(S) : Q.options).map((q) => q.v)).toContain(want); words(S);
    }
  });

  it("asks and answers at each visit of all four days, and never tells the answer in the question", () => { expect([...new Set(["A", "B", "C", "D"].flatMap((d) => M.VISITS[d].map((h) => M.answerOf(d, h))))].sort()).toEqual(["cleared", "coming", "fine", "pour"]);
    for (const day of ["A", "B", "C", "D"]) for (let visit = 1; visit <= M.VISITS[day].length; visit++) { const S = run({ setup: "station", day, visit }), h = S.h0 as number; expect(h).toBe(M.VISITS[day][visit - 1]); expect(M.weatherDay(day, h).el).toBeGreaterThan(-1.5); expect(S.fin!.a).toBe(M.answerOf(day, h)); expect(words(S)).toMatch(/needle/); expect(M.PREDICT.station.ask(S)).not.toMatch(/rain on|pouring|cleared|front/i); }
  });

  it("offers a new question when the thermometer is carried on after its answer", () => { const S = run({}), Q = M.PREDICT.temperature, was = Q.about(S); S.p.place = "shade"; expect(Q.about(S)).not.toBe(was); expect(Q.answer(S)).toBe("lot"); });

  it("keeps a verdict once it is given: more fan, more ice, another launch change neither the question nor the answer", () => {
    for (const [o, then] of [[{}, { wind: 8 }], [{ setup: "barometer", job: "hill" }, { H: 0 }], [{ setup: "humidity" }, { cubes: 16 }], [{ setup: "wind" }, { spot: 270 }]] as [P, P][]) {
      const S = run(o), Q = M.PREDICT[String(S.p.setup)], was = [Q.ask(S), Q.about(S), Q.answer(S), Q.why(S)]; Object.assign(S.p, then); for (let t = 0; t < 8; t += 0.05) M.step(S, 0.05); expect(Q.done(S)).toBe(true); expect([Q.ask(S), Q.about(S), Q.answer(S), Q.why(S)]).toEqual(was);
    }
  });

  it("damps the air by no more than evaporating rain can: the dew point never climbs past the wet-bulb temperature the air had before the rain, and falls behind the front", () => {
    const W = engine.InsightLab.models["g6d-weather-station"] as unknown as { weatherDay: (d: string, h: number) => { T: number; Td: number }; wetBulb: (T: number, Td: number, P: number, A: number) => number };
    for (const [d, f, before] of [["A", 39, 2], ["C", 41, 1.5], ["D", 31, 2.4]] as const) { const a = W.weatherDay(d, f - before), top = W.wetBulb(a.T, a.Td, 101325, 6.62e-4); for (let h = f - before; h < f + 8; h += 0.1) expect(W.weatherDay(d, h).Td).toBeLessThan(top + 0.1); expect(W.weatherDay(d, f + 5).Td).toBeLessThan(a.Td - 5); }
  });

  it("times the cup wheel for ten seconds at its own pace, one turn for each metre a second, and tells the wind only when the student has given a count", () => {
    const W = engine.InsightLab.models["g6d-weather-station"] as unknown as { onDrag: (S: St, e: P) => void; measured: (S: St) => boolean; sayCount: (S: St) => void }, press = (S: St) => W.onDrag(S, { id: "watch", phase: "start", x: 0, y: 0, dx: 0, dy: 0 });
    for (const u of [0, 1, 5, 15]) {
      const S = start({ setup: "wind", u }), go = (t0: number) => { for (let t = 0; t < t0 - 1e-9; t += 0.05) M.step(S, 0.05); }; go(3); expect(S.clock).toBe(0);
      const a = S.spin as number; press(S); go(10.1); expect(S.clock).toBe(10); expect(S.turns as number).toBeCloseTo(u, 1); expect(((S.spin as number) - a) / 2 / Math.PI).toBeCloseTo(u * 1.01, 1);
      expect(W.measured(S)).toBe(false); S.mine = u + 3; W.sayCount(S); expect(W.measured(S)).toBe(false);                 // a first wrong count is not told the number
      press(S); expect([S.clock, S.mine]).toEqual([0, 0]); go(10.1); S.mine = u + 3; W.sayCount(S); expect(W.measured(S)).toBe(true);                    // after a second try it is
      M.setup(S); expect([S.tries, S.known]).toEqual([0, false]); go(1); press(S); go(10.1); S.mine = u; W.sayCount(S); expect(W.measured(S)).toBe(true);
    }
  });

  it("lets the headline follow what the student did last: through the hoop first, then timing, a wrong count, a right one, and a new launch", () => {
    const W = engine.InsightLab.models["g6d-weather-station"] as unknown as { onDrag: (S: St, e: P) => void; sayCount: (S: St) => void; countSay: (S: St) => string | null };
    const S = start({ setup: "wind", spot: 270 }), go = (t0: number) => { for (let t = 0; t < t0 - 1e-9; t += 0.05) M.step(S, 0.05); }, press = () => W.onDrag(S, { id: "watch", phase: "start", x: 0, y: 0, dx: 0, dy: 0 });
    go(9); expect(S.won).toBe(true); expect(W.countSay(S)).toBeNull(); press(); go(1); expect(W.countSay(S)).toMatch(/^Count the turns/); go(9.2); expect(W.countSay(S)).toMatch(/How many turns/);
    S.mine = 2; W.sayCount(S); expect(W.countSay(S)).toMatch(/^Not quite/); expect(W.countSay(S)).not.toMatch(/5/); press(); go(10.1); S.mine = 5; W.sayCount(S); expect(W.countSay(S)).toBe("You counted 5 turns in 10 s: the wind blows at 5 m/s");
    S.p.spot = 90; go(0.2); go(0.2); expect(W.countSay(S)).toBeNull(); press(); go(0.2); expect(W.countSay(S)).toMatch(/^Count/);
    S.p.spot = 180; go(0.3); go(10); S.mine = 2; W.sayCount(S); expect(S.last).toBe("count"); expect(W.countSay(S)).toMatch(/^You counted 2, and the wheel/);                  // launched again in the middle of a count: handing it in is still answered
  });

  it("scores a launch only when the balloon has flown, and wins only from the wind's side", () => {
    const S = start({ setup: "wind", from: 0, spot: 180 }), go = (t0: number) => { for (let t = 0; t < t0; t += 0.05) M.step(S, 0.05); }; go(2); expect(S.shots).toEqual([]); go(10); expect((S.shots as unknown[]).length).toBe(1); expect(S.won).toBe(false); S.p.spot = 0; go(9); expect(S.won).toBe(true); expect((S.shots as unknown[]).length).toBe(2);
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
