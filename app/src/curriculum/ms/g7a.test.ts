import { describe, expect, it } from "vitest";
import { engine } from "./engine";

/* eslint-disable @typescript-eslint/no-explicit-any */
type M = any;
const near = (v: number, want: number, share: number) => { expect(v).toBeGreaterThan(want * (1 - share)); expect(v).toBeLessThan(want * (1 + share)); };

describe("7A-1 The Particle Detective — the models", () => {
  const m: M = engine.InsightLab.models["g7a-particle-detective"];

  it("review: bromine spreads in air as measured (Andrew 1955: 69 ± 3 Torr·cm²/s) and fills the pair in about a quarter of an hour", () => {
    near(m.Dfuller(20, 1) * 1e4 * 760, 69, 0.045);
    near(m.halfTime(20, 1) / 60, 15.6, 0.01);
    near(m.halfTime(20, 0.5) / m.halfTime(20, 1), 0.5, 0.01);
    near(m.halfTime(0, 1) / m.halfTime(60, 1), 1.42, 0.02);
    near(m.vbar(20), 197, 0.01);
    near(m.wander(20, 1.01, 1) * 1000, 6.8, 0.02);
    expect(m.halfTime(20, 0)).toBeLessThan(1e-3);
  });

  it("review: no bromine is lost at any air pressure, the stepped run agrees with the exact series, and both ends come out even", () => {
    for (const air of [1, 0.1, 0.01, 0.001, 0]) {
      const G = m.gasNew({ Tc: 20, air });
      const h = m.halfTime(20, air);
      let t = 0;
      while (m.topShare(G) < 0.5 && t < 5 * h) { m.gasAt(G, h / 200); t += h / 200; }
      if (air >= 0.1) near(t, h, 0.06);
      for (let k = 0; k < 40; k++) m.gasAt(G, Math.max(h, 1));          // the last thin layer of air needs some 10 s, long after the half time
      near(m.gasAmount(G), 0.5, 0.002);
      near(m.topShare(G), 1, 0.02);
    }
  });

  it("sharper: 50 mL + 50 mL of alcohol and water give 96.5 mL and 89.4 g; Harvard's 250 + 250 give 480 mL; water on water gives no gap", () => {
    const q = m.mixOf("alcohol", 50, 50);
    near(q.V, 96.47, 0.001); near(q.m, 89.38, 0.001);
    near(m.mixOf("alcohol", 250, 250).V, 480, 0.01);
    near(m.mixOf("alcohol", 50, 53.65).V, 100, 0.003);
    near(m.mixWarm("alcohol", 250, 250, 0), 8, 0.2);
    expect(m.tubeAt({ pair: "water", share: 0.5, turns: 12 }).gapEnd_cm).toBeCloseTo(0, 9);
    for (let n = 0; n <= 12; n++) expect(m.tubeAt({ pair: "alcohol", share: 0.5, turns: n }).mass_g).toBeCloseTo(q.m, 9);
    near(m.mixOf("beads", 60, 40).V, 77.2, 0.001);
  });

  it("evidence: glycerol 50 % is 6.0 mPa·s (Segur & Oberstar 1951); hops go as 1/√width; a seeded walk gives Avogadro's number", () => {
    near(m.eta(20, 0) * 1000, 1.002, 0.01); near(m.eta(20, 0.5) * 1000, 6.0, 0.03);
    near(m.meanHop_um(20, 1, 0, 30), 6.35, 0.01);
    near(m.meanHop_um(20, 0.5, 0, 30) / m.meanHop_um(20, 2, 0, 30), 2, 0.001);
    const W = m.walkNew({ seed: 3, n: 40, Tc: 20, width_um: 1, g: 0, every: 30 });
    while (W.hops.length < 4000) m.walkStep(W, 7);
    near(m.avogadro(W), 6.022e23, 0.04);
  });

  it("atoms: Faraday's 2 to 1, every atom and electron accounted for, no bubbles below 1.23 V or without salt", () => {
    const S = m.voltNew({ Tc: 20, salt: 1 });
    for (let k = 0; k < 40; k++) m.voltStep(S, 30, 12);
    near(S.madeH / S.madeO, 2, 1e-9); near(S.water_g, S.H2_g + S.O2_g, 1e-3); near(S.electrons_mol, 2 * S.madeH, 1e-9);
    expect(S.H_mL / S.O_mL).toBeGreaterThan(2); expect(S.H_mL / S.O_mL).toBeLessThan(2.3);
    expect(m.current(1.2, 0.5, 20)).toBe(0); expect(m.current(12, 0, 20)).toBeLessThan(1e-5);
    near(m.pull.bond, 11.3, 0.01); near(m.boil_kJ_g(100), 2.257, 0.001);
  });

  it("scale: Langmuir's 1917 film (11.2 Å for oleic acid, 13.0 for olive oil); four drops are twice as wide; Franklin's teaspoon covers half an acre", () => {
    near(m.layer("oleic") * 1e10, 11.2, 0.03); near(m.layer("olive") * 1e10, 13.0, 0.03);
    const d = (n: number) => m.filmOf({ oil: "oleic", drops: n, dilution: 1000 }).d;
    near(d(1), 0.15, 0.01); near(d(4) / d(1), 2, 1e-6);
    near(m.filmOf({ oil: "olive", place: "pond" }).d, 50.8, 0.01);
    const pond = (mL: number) => m.filmOf({ oil: "olive", place: "pond", spoon_mL: mL });
    near(pond(10).area / pond(5).area, 2, 1e-9); near(pond(10).thick, pond(5).thick, 1e-9);        // more oil: wider, not deeper
    expect(m.filmOf({ oil: "paraffin", drops: 1 }).d).toBeLessThan(0.002);
  });

  it("cut: 30 cuts take 28 cm of gold, copper or iron to one atom; 25, 38 and 57 for 1 cm, 100 m and the Earth", () => {
    near(m.METALS.gold * 1e9, 0.2884, 0.001);
    for (const k of ["gold", "copper", "iron"]) expect([0.01, 0.28, 100, 4e7].map((L) => m.lastCut(L, k, 0.5))).toEqual([25, 30, 38, 57]);
    expect([27, 28, 29, 30, 31].map((n) => m.atomsAlong(0.28, "gold", n))).toEqual([7, 4, 2, 1, 1]);
    expect(m.cutBelow(0.28, 7e-5)).toBe(12);
  });

  it("predict first: a changed setting puts the hands back, a guided step starts before its event, and only the student's own reading measures the film", () => {
    const { setup, step } = m.defs;
    const make = (o: M) => { const S: M = { p: { ...m.BASE(), ...o, pre: 1 }, t: 0, cam: { minDist: 0 } }; S.camFor = "x"; setup(S); return S; };
    const run = (S: M, s: number) => { for (let k = 0; k < s * 20; k++) { step(S, 0.05); S.t += 0.05; } };
    const a = make({ setup: "review", plate: "out" }); run(a, 2); a.p.air = 3; setup(a); expect(a.p.plate).toBe("in");
    const b = make({ setup: "sharper", pair: "water", turns: 10, live: 1 }); expect(b.turned).toBe(0);
    const c = make({ setup: "scale", drops: 4, live: 1 }); expect(c.fell).toBe(1); run(c, 12); expect(c.fell).toBe(4);
    const d = make({ setup: "scale", drops: 1, ruler: "across" }); run(d, 3); expect(d.known).toBe(false);
    d.p.mark = 8; run(d, 1); expect(d.known).toBe(false); d.p.mark = 15; run(d, 1); expect(d.known).toBe(true);
    const e = make({ setup: "atoms", tube: "cold", live: 1 }); run(e, 1); expect(e.steam).toBeGreaterThan(13); run(e, 8); expect(e.steam).toBeLessThan(0.35);
  });

  it("the run: every tab steps from both ends of its controls without a broken number", () => {
    const { setup, step } = m.defs;
    const runs = [{ setup: "review", plate: "out", air: 6, film: "slow" }, { setup: "review", plate: "out", air: 0, TB: 60 }, { setup: "sharper", turns: 12, share: 90 }, { setup: "sharper", pair: "beads", share: 10, turns: 12 }, { setup: "evidence", auto: "auto", wid: 5, gly: 60, Tw: 5 }, { setup: "atoms", tube: "cold" }, { setup: "atoms", machine: "electric", volts: 12, salt: 0 }, { setup: "scale", drops: 8, dil: 500 }, { setup: "scale", place: "pond", drops: 1, spoon: 10 }, { setup: "cut", strip: "earth", cuts: 60 }];
    for (const r of runs) {
      const S: M = { p: { ...m.BASE(), ...r, pre: 1 }, t: 0, cam: { minDist: 0 } }; S.camFor = r.setup;
      setup(S); for (let k = 0; k < 200; k++) { step(S, 0.05); S.t += 0.05; }
      for (const v of [S.ts, S.ta, S.patch ?? 0, S.turned ?? 0, S.Hv ?? 0, S.steam ?? 0, S.cut?.L ?? 1]) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); }
      if (r.setup === "cut") expect(S.cut.n).toBe(57);
    }
  });
});

describe("7A-2 Inside the Atom — the models", () => {
  const m: M = engine.InsightLab.models["g7a-inside-atom"];
  const deg = Math.PI / 180;

  it("particles: helium without its electrons keeps 99.97 % of its mass; its proton holds on 800,000 times harder than its electron", () => {
    near(m.atomOf(2, 2, 0).mass_u / m.atomOf(2, 2, 2).mass_u, 0.99973, 2e-5);
    near(m.pullOff(2, 2, 2, "e"), 24.587, 1e-3); near(m.pullOff(2, 2, 0, "p") / m.pullOff(2, 2, 2, "e"), 8e5, 0.01);
    near(m.sizeOf("Au").ratio, 20500, 0.02); near(m.MU.p / m.MU.e, 1836.15, 1e-4);
  });

  it("number: one proton out of mercury is gold and lasts; a neutron or an electron changes nothing but mass or charge", () => {
    const hg = m.numberOf(...m.START.heavy), au = m.change(hg, { p: -1 });
    expect(hg.name).toBe("mercury"); expect(au.name).toBe("gold"); expect(au.nucleus.stable).toBe(true);
    expect(m.change(hg, { n: -1 }).name).toBe("mercury"); expect(m.change(hg, { e: -1 }).name).toBe("mercury");
    expect(m.numberOf(16, 18, 18).name).toBe("sulfur");
  });

  it("isotopes: neon lands at 40.7 and 42.7 cm, in the measured shares, with an average of 20.18", () => {
    near(m.landing_cm(m.nuclide(10, 10).mass_u, 1000, 0.1), 40.7, 0.001); near(m.landing_cm(m.nuclide(10, 12).mass_u, 1000, 0.1), 42.7, 0.001);
    near(m.averageMass(10), 20.18, 0.0003); near(m.averageMass(17), 35.45, 0.0005);
    const B = m.beamNew({ Z: 10, seed: 7 }); for (let k = 0; k < 200; k++) m.beamFire(B, 100, 1000, 0.1);
    near(B.count[10] / B.total, 0.905, 0.01); near(m.beamMean(B), 20.18, 0.001);
  });

  it("early: the solved path agrees with Rutherford's formula; about 1 bullet in 12,000 comes back from 1 µm of gold, none from puddings", () => {
    for (const b of [2, 20.7, 60, 200]) near(m.shoot({ b_fm: b }).angle / deg, m.angleFor("gold", b) / deg, 0.03);
    near(1 / m.shareBeyond("gold", 1, 90), 12000, 0.1);
    const S = m.streamNew({ seed: 11 }); for (let k = 0; k < 200; k++) m.streamFire(S, 2500);
    near(S.back / S.fired, m.shareBeyond("gold", 1, 90), 0.35);
    const P = m.streamNew({ seed: 11, model: "pudding" }); for (let k = 0; k < 40; k++) m.streamFire(P, 2500);
    expect(P.back).toBe(0);
  });

  it("lamp: hydrogen's four lines, the first step at 10.2, and unknown B is hydrogen with helium", () => {
    for (const [n, nm] of [[3, 656.28], [4, 486.13], [5, 434.05], [6, 410.17]]) near(m.fall_nm(n, 2), nm, 1e-4);
    near(m.level_eV(2), 10.2, 1e-3); expect(m.kick(10.1).top).toBe(1); expect(m.kick(13.7).out).toBe(true);
    expect(m.identify(m.spectrum("unknownB").lines.map((l: M) => l.nm)).join()).toBe("hydrogen,helium");
  });

  it("cloud: 73 % of hydrogen's catches lie within 0.1 nm; the net clicks most often at the centre", () => {
    const r = m.rng(5); let k = 0; for (let i = 0; i < 20000; i++) if (Math.hypot(...(m.catchOne(r, "hydrogen", "1s") as number[])) < 0.1) k++;
    near(k / 20000, 0.73, 0.02); near(m.within("hydrogen", "1s", 0.1), 0.73, 0.005);
    expect(m.netChance("hydrogen", "1s", 0, 0, 0, 0.02)).toBeGreaterThan(m.netChance("hydrogen", "1s", 0.03, 0, 0, 0.02));
  });

  it("changing: a planet atom falls in after 16 million-millionths of a second; the models pass 0, 1, 2, 3 and 4 of the four tests", () => {
    near(m.lifeOf(m.A0), 1.6e-11, 0.03);
    expect(m.MODELS.map((q: M) => m.TESTS.slice(1).filter((t: string) => m.fits(q.key, t)).length)).toEqual([0, 1, 2, 3, 4]);
  });

  it("the run: every room steps from both ends of its controls; a changed setting puts the hands back", () => {
    const { setup, step } = m.defs;
    const make = (o: M) => { const S: M = { p: { ...m.BASE(), ...o, pre: 1 }, t: 0, cam: { minDist: 0 } }; setup(S); return S; };
    for (const r of [{ setup: "particles", atom: "C", oe: 6, op: 6, on: 6 }, { setup: "particles", atom: "H", oe: 1 }, { setup: "number", dp: -6, dn: -8, de: -3 }, { setup: "number", shelf: "light", lp: 14, ln: 16 }, { setup: "isotopes", beam: "on", mag: 60, volts: 2000 }, { setup: "isotopes", only: "9", beam: "on" }, { setup: "early", gun: "on", um: 4 }, { setup: "early", look: "atom", zoom: 4 }, { setup: "early", look: "ride" }, { setup: "lamp", lamp: "on", tube: "sunlight" }, { setup: "cloud", step: "2p", catches: 6000 }, { setup: "changing", slow: 0.5 }]) {
      const S = make(r); for (let k = 0; k < 200; k++) { step(S, 0.05); S.t += 0.05; }
      for (const v of [S.ts, S.ta, S.mass ?? 0, S.B?.total ?? 0, S.G?.fired ?? 0, S.pt?.r ?? 0]) { expect(Number.isFinite(v)).toBe(true); expect(v).toBeGreaterThanOrEqual(0); }
    }
    const a = make({ setup: "early", gun: "on" }); for (let k = 0; k < 40; k++) { step(a, 0.05); a.t += 0.05; } a.p.um = 2; setup(a); expect(a.p.gun).toBe("off");
    const b = make({ setup: "particles", oe: 1, live: 1 }); expect(b.at.e).toBe(2);
  });

  it("predict first: whatever the student chooses to take out or to aim for, the run ends in the declared answer", () => {
    const { setup, step, predict } = m.defs, N: M = { H: [1, 0], He: [2, 2], Li: [3, 4], C: [6, 6] };
    const run = (o: M, act: (S: M) => void) => { const S: M = { p: { ...m.BASE(), ...o, pre: 1 }, t: 0, cam: { minDist: 0 } }; setup(S); act(S); const q = predict[S.p.setup]; let t = 0; while (t < 30 && !q.done(S)) { step(S, 0.05); S.t += 0.05; t += 0.05; } expect(t).toBeLessThan(30); expect(q.options(S).map((v: M) => v.v)).toContain(q.answer(S)); return [S, q.answer(S)] as [M, string]; };
    for (const atom of Object.keys(N)) for (const take of ["e", "p", "n"]) {
      if (take === "n" && !N[atom][1]) continue;
      const [S, a] = run({ setup: "particles", atom, take }, S2 => { S2.p[{ e: "oe", p: "op", n: "on" }[take] as string] = N[atom][take === "n" ? 1 : 0]; });
      const left = S.mass / m.atomOf(N[atom][0], N[atom][1], N[atom][0]).mass_u; expect(a).toBe(left > 0.99 ? "all" : left > 0.4 && left < 0.6 ? "half" : left < 0.01 ? "none" : "?");
    }
    for (const shelf of ["heavy", "light"]) for (const [goal, key, want] of [["element", "p", "p"], ["light", "n", "n"], ["charge", "e", "e"]]) { const [, a] = run({ setup: "number", shelf, goal }, S2 => { S2.p[key === "e" ? "de" : (shelf === "heavy" ? "d" : "l") + key] -= 1; }); expect(a).toBe(want); }
    const behind = (o: M) => run({ setup: "early", gun: "on", ...o }, S2 => { S2.p.arm = 135; });
    const [au, few] = behind({}); expect(few).toBe("few"); expect(au.count).toBeGreaterThanOrEqual(3);
    const [al, none] = behind({ metal: "aluminium" }); expect(none).toBe("none"); expect(predict.early.why(al)).toMatch(/None in this run.*about 1 in \d/); expect(behind({ model: "pudding" })[1]).toBe("none");
    // one bounce number everywhere: the glass round the gun counts what the model, the ride and the problem say
    const S3 = run({ setup: "early", gun: "on" }, S2 => { S2.p.arm = 135; })[0]; for (let k = 0; k < 330; k++) step(S3, 0.05); const want = m.shareBeyond("gold", 1, 90) * (S3.G.fired - S3.n0); expect(Math.abs(S3.count - want)).toBeLessThan(4 * Math.sqrt(want));
  });

  it("one atom at a time: pull and width come from the atom on the stage, by either route, and never from an earlier one", () => {
    const { setup, step } = m.defs, N: M = { H: [1, 0], He: [2, 2], Li: [3, 4], C: [6, 6] }, zero = { oe: 0, op: 0, on: 0 };
    const S: M = { p: { ...m.BASE(), setup: "particles", atom: "C", oe: 6, pre: 1, show: 1 }, t: 0, cam: { minDist: 0 } }; setup(S); near(S.pullNow / S.pull1, 43.5, 0.01);
    Object.assign(S.p, m.BASE(), { atom: "He", oe: 2, pre: 1, show: 1 }); setup(S); near(S.pullNow / S.pull1, 2.21, 0.01);
    Object.assign(S.p, m.BASE(), { atom: "C", oe: 6, pre: 1, show: 1 }); setup(S); Object.assign(S.p, m.BASE(), { atom: "Li", oe: 3, pre: 1 }); setup(S); expect(S.last).toBe(null);
    for (let k = 0; k < 200; k++) step(S, 0.05); near(S.pullNow / S.pull1, 22.7, 0.01);
    for (const atom of Object.keys(N)) for (let oe = 0; oe <= N[atom][0]; oe++) for (let op = 0; op <= N[atom][0]; op++) for (const on of [0, N[atom][1]]) {
      const A: M = { p: { ...m.BASE(), setup: "particles", atom, oe, op, on, pre: 1, show: 1 }, t: 0, cam: { minDist: 0 } }; setup(A);
      const B: M = { p: { ...m.BASE(), setup: "particles", atom, ...zero, pre: 1, show: 1 }, t: 0, cam: { minDist: 0 } }; setup(B); Object.assign(B.p, { oe, op, on }); for (let k = 0; k < 420; k++) step(B, 0.05);
      expect(B.last).toBe(A.last); expect(B.loose).toBe(A.loose); if (Number.isFinite(A.pullNow)) near(B.pullNow, A.pullNow, 1e-9); else expect(Number.isFinite(B.pullNow)).toBe(false);
      const w = m.widthLeft(A); if (!oe) expect(w).toBe(1); if (oe === N[atom][0]) expect(w).toBe(0); expect(w).toBeLessThanOrEqual(1);      // the electrons give the size: no electron out, no narrower
    }
    // a new pull cleans the plate, also while the lab is paused: every drawing and reading asks for it
    const I: M = { p: { ...m.BASE(), setup: "isotopes", beam: "on", pre: 1 }, t: 0, cam: { minDist: 0 } }; setup(I); for (let k = 0; k < 100; k++) step(I, 0.05); expect(m.spotsOf(I).length).toBeGreaterThan(0); I.p.mag = 104; m.defs.readouts(I); expect(I.dots).toHaveLength(0); expect(m.spotsOf(I)).toHaveLength(0);
  });

  it("one rule for one thing: the gas names, the spots on the plate and the clicks of the net", () => {
    const { setup, step } = m.defs, make = (o: M) => { const S: M = { p: { ...m.BASE(), ...o, pre: 1 }, t: 0, cam: { minDist: 0 } }; setup(S); return S; };
    for (const [tube, gases] of Object.entries(m.TUBES) as [string, string[]][]) { const S = make({ setup: "lamp", tube, lamp: "on" }); for (let k = 0; k < 30; k++) step(S, 0.05); for (let e = 700; e >= 400; e -= 5) { S.p.eye = e; step(S, 0.05); } expect(m.identify(Object.keys(S.found).map(Number)).sort()).toEqual([...gases].sort()); }
    { // a telescope swung in the dark has searched nothing
      const S = make({ setup: "lamp", tube: "unknownB" }); for (let e = 700; e >= 400; e -= 5) { S.p.eye = e; step(S, 0.05); } S.p.lamp = "on"; for (let k = 0; k < 40; k++) step(S, 0.05); expect(S.cross).toBe(false); expect(Object.keys(S.found).length).toBeLessThanOrEqual(1);
      for (let e = 400; e <= 700; e += 5) { S.p.eye = e; step(S, 0.05); } expect(S.cross).toBe(true); expect(m.identify(Object.keys(S.found).map(Number)).sort()).toEqual(["helium", "hydrogen"]);
      // the student's own falls: 13.3 lifts the electron to step 6, and each fall to step 2 makes one line
      const H = make({ setup: "lamp", lamp: "on", show: 1 }); for (const [kick, nm] of [[12.1, 656], [12.8, 486], [13.1, 434], [13.3, 410]]) { H.p.kick = kick; m.defs.onDrag(H, { id: "kick", phase: "end" }); for (let k = 0; k < 40; k++) step(H, 0.05); m.defs.onDrag(H, { id: "fall2", phase: "end" }); for (let k = 0; k < 40; k++) step(H, 0.05); near(H.lad.ray ? H.lad.ray.f.nm : 0, nm, 0.002); m.defs.onDrag(H, { id: "fall1", phase: "end" }); for (let k = 0; k < 90; k++) step(H, 0.05); expect(H.lad.at).toBe(1); }
    }
    const lost = make({ setup: "isotopes", beam: "on", mag: 60, volts: 2000 }); for (let k = 0; k < 200; k++) step(lost, 0.05); expect(lost.on).toBe(0); expect(m.spotsOf(lost)).toHaveLength(0);
    const ne = make({ setup: "isotopes", beam: "on" }); for (let k = 0; k < 200; k++) step(ne, 0.05); expect(ne.inCup).toBeLessThan(5); ne.p.mag = 99.3; for (let k = 0; k < 60; k++) step(ne, 0.05); expect(ne.cupKind).toBe(10); expect(ne.log.iso.Ne10).toBeTruthy(); ne.p.mag = 101.8; for (let k = 0; k < 700; k++) step(ne, 0.05); expect(ne.log.iso.Ne11).toBeTruthy();
    const [r1, g1, b1] = m.rgbOf(692.95), [r2, g2] = m.rgbOf(656.28); expect(g1 + b1 + g2).toBe(0); expect(r2).toBeGreaterThan(r1);
    for (const arm of [0, 15, 30, 45, 60, 90, 120]) { const S = make({ setup: "early", gun: "on" }); S.p.arm = arm; for (let k = 0; k < 60; k++) step(S, 0.05); expect(S.count > 0.2 * (S.G.fired - S.n0)).toBe(m.inFront(S.p)); }
    const net = make({ setup: "cloud", nx: 0, nz: 0, nw: 0.05 }); for (let k = 0; k < 40; k++) m.defs.onDrag(net, { id: "fire", phase: "end" }); near(net.clicks / net.tries, m.within("hydrogen", "1s", 0.05), 0.03);

  });
});
