import { describe, expect, it } from "vitest";
import { engine } from "./engine";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

describe("8E-1 The Earth–Moon–Sun Orrery — the models", () => {
  const M = engine.InsightLab.models["g8e-orrery"] as Any, A = M.sky(), base = M.BASE();
  const near = (v: number, w: number, tol: number) => expect(Math.abs(v - w)).toBeLessThanOrEqual(tol);
  const minutes = (jd: number, y: number, m: number, d: number, h: number, mi: number) => Math.abs(jd - A.jd(y, m, d, h + mi / 60)) * 1440;

  it("gives USNO's new and full Moons of August 2026 within 2 minutes", () => {
    expect(minutes(A.newMoons(A.jd(2026, 8, 5), A.jd(2026, 8, 20))[0], 2026, 8, 12, 17, 37)).toBeLessThan(2);
    expect(minutes(A.fullMoons(A.jd(2026, 8, 20), A.jd(2026, 9, 1))[0], 2026, 8, 28, 4, 18)).toBeLessThan(2);
  });

  it("gives NASA's eclipse of 8 April 2024: total, greatest at 18:17 UT, gamma 0.343", () => {
    const e = M.event({ ...base, ecl: "apr24" });
    expect(e.kind).toBe("total");
    expect(minutes(e.t, 2024, 4, 8, 18, 17.3)).toBeLessThan(1);
    near(e.v.gamma, 0.3431, 0.001);
  });

  it("puts Indianapolis in the full shadow for nearly 4 minutes (USNO 231 s) and leaves Cincinnati just outside", () => {
    near(M.local({ ...base, ecl: "apr24", lat: 39.77, lon: -86.16 }).full, 230.8, 5);
    const c = M.local({ ...base, ecl: "apr24", lat: 39.1, lon: -84.51 });
    expect(c.full).toBe(0);
    expect(c.cover).toBeGreaterThan(0.995);
    expect(c.cover).toBeLessThan(1);
  });

  it("names the six eclipses as NASA does, and turns August 2026 into a ring when the Moon is moved out", () => {
    const kind = (ecl: string) => M.event({ ...base, ecl }).kind;
    expect(["aug26", "apr24", "oct23", "aug27", "mar26", "au28"].map(kind)).toEqual(["total", "total", "annular", "total", "total", "partial"]);
    expect(M.event({ ...base, own: true, mkm: 405 }).kind).toBe("annular");
    expect(M.event({ ...base, own: true, mkm: 360 }).kind).toBe("total");
  });

  it("has the Moon in about half of 30 photographs at any hour, and in none it could not be in", () => {
    for (let hour = 0; hour < 24; hour++) {
      const P = M.photos({ ...base, hour }), f = M.seenOf(P, P.length) / P.length;
      expect(f).toBeGreaterThan(0.25);
      expect(f).toBeLessThan(0.62);
    }
    const P = M.photos(base);
    expect(M.seenOf(P, 30)).toBeGreaterThanOrEqual(14);
    P.filter((q: Any) => q.seen).forEach((q: Any) => expect(q.el).toBeGreaterThanOrEqual(4));
  });

  it("brings the first Moon back after 29 or 30 days, and on no other day", () => {
    for (const hour of [7, 14, 20]) for (const where of ["la", "syd"]) {
      const p = { ...base, hour, where }, a = M.firstOf(p), good = Array.from({ length: 60 }, (_, d) => d).filter(d => M.backOf(p, d).same).map(d => d - a.d);
      expect(a.seen).toBe(true);
      expect(good.length).toBeGreaterThan(0);
      for (const d of good) { expect([29, 30]).toContain(d); expect(Math.abs(M.backOf(p, a.d + d).off)).toBeLessThan(12); }
    }
  });

  it("lights half the Moon's face a quarter turn from the Sun, whatever the tip; the shadow bites only at the far side", () => {
    for (const h of [0, 5]) near(M.made({ ...base, place: 90, height: h }).lit, 0.5, 0.01);
    expect(M.made({ ...base, place: 180, height: 0 }).dark).toBe(1);
    expect(M.made({ ...base, place: 180, height: 5 }).dark).toBe(0);
    for (const e of [0, 47, 90, 128, 230, 270, 313]) expect(M.made({ ...base, place: e, height: 0 }).dark).toBe(0);
  });

  it("shows a real bite of Earth's shadow in the guided step that asks for one, and gives the balls' problem the lab's own numbers", () => {
    const d = engine.__REG.find((q) => q.id === "g8e-orrery") as Any, step = d.walkthrough.find((w: Any) => w.title === "Shadow or phase?");
    const bite = M.made(step.params).dark;
    expect(bite).toBeGreaterThan(0.2);
    expect(bite).toBeLessThan(0.6);
    const q = d.problems.find((w: Any) => /Three balls/.test(w.q)).q;
    for (const v of M.fallen(base.dm * 1000, 3600)) expect(q).toContain(v.toFixed(1));
  });

  it("hangs each matched photograph and pins up the next, until all five make the month", () => {
    const def = engine.__REG.find(d => d.id === "g8e-orrery") as Any, S: Any = { p: { ...def.params, setup: "phases", photo: "half", place: 90 } };
    const play = (s: number) => { for (let t = 0; t < s; t += 0.05) def.step(S, 0.05); };
    def.setup(S);
    for (const place of [90, 47, 128, 180, 270]) { S.p.place = place; play(3); }
    expect(Object.keys(S.hung).sort()).toEqual(["cres", "full", "gib", "half", "last"]);
    expect(def.predict.phases.done(S)).toBe(true);
  });

  it("keeps a finished month: the shadow question shows its shadow, coming back brings a new question, and only Reset clears it", () => {
    const def = engine.__REG.find(d => d.id === "g8e-orrery") as Any, S: Any = { p: { ...def.params, setup: "phases", photo: "half", place: 90 } };
    const play = (s: number) => { for (let t = 0; t < s; t += 0.05) def.step(S, 0.05); }, hung = () => ["half", "cres", "gib", "full", "last"].filter(k => S.hung[k]).length;
    def.setup(S);
    for (const place of [90, 47, 128, 180, 270]) { S.p.place = place; play(3); }
    expect(hung()).toBe(5);
    Object.assign(S.p, { place: 176, height: 0, photo: "half", pre: 1 });
    def.setup(S);
    play(10);
    expect([S.shq, S.p.place, def.predict.phases.answer(S)]).toEqual([true, 176, "bite"]);   // the Moon stays in the shadow
    expect(M.made(S.p).dark).toBeGreaterThan(0.1);
    S.p.setup = "tides";
    def.setup(S);
    S.p.setup = "phases";
    def.setup(S);
    play(0.3);
    def.setup(S);                                            // the page sets up a second time when it asks
    expect([hung(), S.wheelQ, def.predict.phases.answer(S)]).toEqual([5, true, "left"]);
    expect(M.made(S.p).right).toBe(false);                    // lit on the left, as the answer says
    play(3);
    expect(def.predict.phases.done(S)).toBe(true);
    def.setup(S);
    expect(hung()).toBe(0);
  });

  it("counts a fall that began before midnight: 1.98 m to -0.32 m at San Francisco on 12 August 2026", () => {
    const D = M.dayOf({ ...base, port: "sanfrancisco", moonOn: true, sunOn: true, date: 12 }), b = M.bigFall(D), v = D.rows.filter((r: Any) => r[0] <= 6).map((r: Any) => r[1]);
    near(b.m, 2.3, 0.05);
    near(b.m, v[0] - Math.min(...v), 0.02);
    for (let date = 1; date <= 31; date++) { const Q = M.dayOf({ ...base, port: "sanfrancisco", moonOn: true, sunOn: true, date }), all = Q.rows.map((r: Any) => r[1]); expect(M.bigFall(Q).m).toBeLessThanOrEqual(Math.max(...all) - Math.min(...all) + 0.02); }
  });

  it("fires a shadow only for the months a student taps, then the rest on request; more months hit as the path is flattened", () => {
    const def = engine.__REG.find(d => d.id === "g8e-orrery") as Any, S: Any = { p: { ...def.params, setup: "notmonthly" } };
    const play = (s: number) => { for (let t = 0; t < s; t += 0.05) def.step(S, 0.05); };
    def.setup(S);
    play(20);
    expect(Object.keys(S.stamp)).toEqual([]);                // nothing flies before the first tap
    S.p.month = 5;
    play(3);
    expect(Object.keys(S.stamp)).toEqual(["4"]);
    expect(def.predict.notmonthly.done(S)).toBe(false);
    S.rest = true;
    play(12);
    expect(def.predict.notmonthly.done(S)).toBe(true);
    expect(def.predict.notmonthly.answer(S)).toBe("few");
    S.p.tip = 1;                                             // flattening the finished wave neither fires it again nor changes the question that was asked
    play(1);
    expect(Object.keys(S.stamp)).toHaveLength(12);
    expect(def.predict.notmonthly.answer(S)).toBe("few");
    expect([5.1, 4, 2, 1].map(tip => M.hitsOf({ ...base, year: 2026, who: "sun", tip }))).toEqual([2, 4, 7, 12]);
  });

  it("measures how far a pin stands from the edge of the strip: inside where it went fully dark, outside where it did not", () => {
    for (const [ecl, lat, lon] of [["aug26", 42.34, -3.7], ["aug26", 40.42, -3.7], ["apr24", 39.77, -86.16], ["apr24", 39.1, -84.51], ["aug27", 25.69, 32.64]] as const) {
      const p = { ...base, ecl, lat, lon };
      expect(M.edgeKm(p).km < 0).toBe(M.local(p).full > 0);
    }
    const cin = M.edgeKm({ ...base, ecl: "apr24", lat: 39.1, lon: -84.51 }).km;
    expect(cin).toBeGreaterThan(5);
    expect(cin).toBeLessThan(40);
  });

  it("each pinned photograph can be matched, and only from its own side", () => {
    for (const [photo, place] of [["cres", 47], ["half", 90], ["gib", 128], ["full", 180], ["last", 270]] as const) expect(M.matchOf({ ...base, photo, place }).ok).toBe(true);
    expect(M.matchOf({ ...base, photo: "half", place: 270 }).ok).toBe(false);
    expect(M.matchOf({ ...base, photo: "half", place: 180, height: 0 }).ok).toBe(false);
  });

  it("2026 has 12 new Moons: all hit with a flat path, 2 with the real one, none at 10°", () => {
    const hits = (tip: number) => M.hitsOf({ ...base, year: 2026, who: "sun", tip });
    expect(M.yearOf({ ...base, year: 2026, who: "sun", tip: 5.1 })).toHaveLength(12);
    expect([hits(0), hits(5.1), hits(10)]).toEqual([12, 2, 0]);
  });

  it("raises a 0.54 m lunar tide on an all-sea Earth, eight times as much from half as far, and nothing without a pull", () => {
    const r = (o: Any) => M.seaRange({ ...base, sunOn: false, ...o }).range;
    near(r({ dm: 384.4 }), 0.54, 0.01);
    const k = r({ dm: 200 }) / r({ dm: 400 });
    expect(k).toBeGreaterThan(7.7);
    expect(k).toBeLessThan(8.6);
    expect(r({ moonOn: false, sunOn: false })).toBe(0);
    near(r({ moonOn: false, sunOn: true }) / r({ dm: 384.4 }), 0.46, 0.01);
    expect(r({ sunOn: true, age: 0 })).toBeGreaterThan(2.4 * r({ sunOn: true, age: 7.38 }));
  });

  it("opens a gap of about 7 m on both sides of the middle ball in an hour", () => {
    const f = M.fallen(384400, 3600);
    near(f[1], 215, 0.5);
    near(f[0] - f[1], 7.3, 0.3);
    near(f[1] - f[2], 7.0, 0.3);
  });

  it("gives NOAA's 12 August 2026 at Anchorage: high at 7:16 am, then a fall of 10.4 m", () => {
    const D = M.dayOf({ ...base, port: "anchorage", moonOn: true, sunOn: true, date: 12 }), b = M.bigFall(D);
    near(b.a.hr, 7 + 16 / 60, 0.06);
    near(b.m, 10.42, 0.1);
    expect(D.high24).toBe(2);
  });

  it("asks about the shadow when the Moon starts in it, and never lets an old match settle a new prediction", () => {
    const def = engine.__REG.find(d => d.id === "g8e-orrery") as Any, S: Any = { p: { ...def.params, setup: "phases", photo: "half", place: 90 } };
    const play = (s: number) => { for (let t = 0; t < s; t += 0.05) def.step(S, 0.05); };
    def.setup(S);
    play(2);
    expect(def.predict.phases.done(S)).toBe(true);
    Object.assign(S.p, { place: 60 });
    def.setup(S);
    play(4);
    expect(def.predict.phases.done(S)).toBe(false);
    Object.assign(S.p, { place: 176.5, height: 0, pre: 1 });
    def.setup(S);
    expect(def.predict.phases.answer(S)).toBe("bite");
    play(4);
    expect(def.predict.phases.done(S)).toBe(true);
    def.setup(S);                                            // Reset, or coming back to the tab, leaves the shadow and its question
    expect(S.shq).toBe(false);
    expect(def.predict.phases.answer(S)).toBe("quarter");
  });

  it("keeps the photographs already hung when the student tries the shadow and comes back", () => {
    const def = engine.__REG.find(d => d.id === "g8e-orrery") as Any, S: Any = { p: { ...def.params, setup: "phases", photo: "half", place: 90 } };
    const play = (s: number) => { for (let t = 0; t < s; t += 0.05) def.step(S, 0.05); };
    def.setup(S);
    play(3);
    S.p.place = 47;
    play(3);
    Object.assign(S.p, { place: 176, height: 0, photo: "gib", pre: 1 });
    def.setup(S);
    def.setup(S);
    expect(Object.keys(S.hung).sort()).toEqual(["cres", "half"]);
  });

  it("moves the Moon live after a run: the clock holds at the darkest minute, the ring closes, and the question asked stays the same", () => {
    const def = engine.__REG.find(d => d.id === "g8e-orrery") as Any, S: Any = { p: { ...def.params, setup: "eclipses", ecl: "oct23", lat: 35.08, lon: -106.65, city: "abq" } };
    const play = (s: number) => { for (let t = 0; t < s; t += 0.05) def.step(S, 0.05); }, items = def.controls.flatMap((g: Any) => g.items);
    def.setup(S);
    play(60);
    expect(S.over).toBe(true);
    const asked = def.predict.eclipses.about(S), answer = def.predict.eclipses.answer(S);
    S.p.own = true;
    items.find((i: Any) => i.key === "own").onChange(S);
    near(S.p.mkm, 397, 1.5);                                 // the switch leaves the Moon where it really was
    play(0.2);
    expect(M.event(S.p).kind).toBe("annular");
    S.p.mkm = 365;
    play(0.2);
    expect(S.over).toBe(true);
    expect(M.event(S.p).kind).toBe("total");
    expect(M.local(S.p).full).toBeGreaterThan(0);
    near(S.clk, (M.local(S.p).at - M.event(S.p).t) * 1440, 0.2);
    expect([def.predict.eclipses.about(S), def.predict.eclipses.answer(S)]).toEqual([asked, answer]);
    // before the run is over, moving the Moon starts it afresh
    def.setup(S);
    play(3);
    S.p.mkm = 404;
    play(0.05);
    expect(S.over).toBe(false);
    expect(S.clk).toBeLessThan(-95);
  });

  it("gives each city its own clock on the day: 3:34 am in Los Angeles for the Moon eclipse at 11:34 UT, five days before summer time", () => {
    const at = (ecl: string, lat: number, lon: number) => { const p = { ...base, ecl, lat, lon }, ut = (M.event(p).t + 0.5) % 1 * 24; return (ut + M.zoneOf(p) + 24) % 24; };
    near(at("mar26", 34.05, -118.24), 3 + 34 / 60, 0.03);
    near(at("mar26", 40.71, -74.01), 6 + 34 / 60, 0.03);
    near(at("mar26", 51.51, -0.13), 11 + 34 / 60, 0.03);
    near(at("mar26", -33.87, 151.21), 22 + 34 / 60, 0.03);
  });

  it("gives civil twilight its real light: about 400 lux at sunset and 3 when the Sun is 6 degrees down", () => {
    near(M.luxOf(0, 0), 400, 1);
    near(M.luxOf(-6, 0), 3.4, 1);
    expect(M.luxOf(-3, 0)).toBeGreaterThan(50);
  });

  it("never gives a number that is not one, at both ends of every slider", () => {
    for (const lat of [-89, 0, 89]) for (const lon of [-180, 0, 180]) for (const ecl of ["aug26", "mar26"]) {
      const v = M.local({ ...base, ecl, lat, lon });
      expect(Number.isFinite(v.cover) && v.cover >= 0 && v.cover <= 1 && v.full >= 0).toBe(true);
    }
    for (const mkm of [350, 410]) expect(Number.isFinite(M.event({ ...base, own: true, mkm }).t)).toBe(true);
  });
});

describe("8E-2 Seasons — the models", () => {
  const L = engine.InsightLab.models["g8e-seasons"] as Any, M = L.M(), P = L.preset, D = L.D();
  const near = (v: number, w: number, tol: number) => expect(Math.abs(v - w)).toBeLessThanOrEqual(tol);

  it("puts the Earth nearest the Sun on 3 January 2026 at 147.1 million km and farthest on 6 July at 152.1 (USNO)", () => {
    const m = M.marks({});
    near(m.near, M.dayOf(1, 3, 17), 0.1);
    near(m.far, M.dayOf(7, 6, 17), 0.1);
    near(M.sun(m.near, {}).km, 147.1, 0.05);
    near(M.sun(m.far, {}).km, 152.09, 0.05);
  });

  it("sets a task after each verdict that is open at the start and can be done with the lab's own controls", () => {
    const got = (setup: string, o: Any) => L.GOAL[setup].got(P({ setup, ...o }));
    for (const setup of ["tilt", "angle", "hemispheres", "solstice"]) expect(got(setup, {})).toBe(false);
    expect(got("tilt", { lean: 0 })).toBe(false);
    expect(got("tilt", { lean: 0, stretch: 20 })).toBe(true);
    expect(got("angle", { place: "free", lat: 64.8, date: D.dec })).toBe(true);
    expect(got("hemispheres", { date: D.mar })).toBe(true);
    expect(got("solstice", { place: "free", lat: 23.4, date: D.jun })).toBe(true);
    expect(got("solstice", { place: "free", lat: 0, date: D.jun })).toBe(false);
  });

  it("gives USNO's day lengths: Los Angeles 9 h 53 min and 14 h 25 min, Utqiaġvik none and all day", () => {
    const light = (lat: number, d: number) => M.dayLength(lat, M.sun(d + 0.5, {}).dec);
    near(light(34.05, D.dec), 9 + 53 / 60, 0.03);
    near(light(34.05, D.jun), 14 + 25 / 60, 0.03);
    expect(light(71.29, D.dec)).toBe(0);
    expect(light(71.29, D.jun)).toBe(24);
    for (const lat of [0, 34, 60, -45]) near(light(lat, D.mar), 12.1, 0.2);
  });

  it("spreads one square metre of noon light over 1.02 m² in June and 1.86 m² in December in Los Angeles", () => {
    near(L.lightOf(P({ setup: "angle", date: D.jun })).area, 1.02, 0.005);
    const q = L.lightOf(P({ setup: "angle" }));
    near(q.area, 1.86, 0.01);
    near(q.flat, 439, 3);
    near(q.flat * q.area, q.beam, 1e-6);
  });

  it("catches a third as much light in a December day as in a June one, and more at the Pole than at Quito above the air in June", () => {
    const j = L.lightOf(P({ setup: "angle", date: D.jun })).day, d = L.lightOf(P({ setup: "angle" })).day;
    near(j, 7.3, 0.1);
    near(d / j, 1 / 3, 0.02);
    const pole = L.lightOf(P({ setup: "angle", date: D.jun, lat: 90, air: false })).day, quito = L.lightOf(P({ setup: "angle", date: D.jun, lat: -0.18, air: false })).day;
    near(pole, 12.6, 0.15);
    near(quito, 9.2, 0.15);
  });

  it("fits today's Chicago, then all but loses its seasons without the lean: about 1.5 °C, warm end in the cold half of the year", () => {
    near(L.gapOf(P({})).range, 27.9, 1.5);
    const g = L.gapOf(P({ lean: 0 }));
    expect(g.range).toBeLessThan(2.5);
    expect(g.jan).toBeGreaterThan(g.jul);
    expect(L.gapOf(P({ lean: 45 })).range).toBeGreaterThan(1.4 * L.gapOf(P({})).range);
  });

  it("makes both halves warm in the same month when only distance is left", () => {
    const p = P({ lean: 0, stretch: 20 });
    expect(L.temp(p, "chicago", 20)).toBeGreaterThan(L.temp(p, "chicago", 200) + 10);
    expect(L.temp(p, "sydney", 20)).toBeGreaterThan(L.temp(p, "sydney", 200) + 5);
  });

  it("gives mirror pins opposite days that add up to a little over 24 hours", () => {
    for (const lat of [10, 34, 60]) {
      const p = P({ setup: "hemispheres", lat, south: -lat }), t = L.pinOf(p, lat).light + L.pinOf(p, -lat).light;
      expect(t).toBeGreaterThan(24);
      expect(t).toBeLessThan(24.8);
    }
    const s = L.pinOf(P({ setup: "hemispheres" }), -33.87);
    expect(s.from).toBe("north");
    near(s.shadow, 0.18, 0.01);
  });

  it("stands the noon Sun at 79.4° over Los Angeles in June, overhead at Quito in March, and hardly moves it round the solstice", () => {
    near(L.trailOf(34.05, D.jun).noon, 79.4, 0.05);
    expect(L.trailOf(-0.18, D.mar).noon).toBeGreaterThan(89);
    near(L.trailOf(34.05, D.jun + 7).noon, L.trailOf(34.05, D.jun).noon, 0.3);
    expect(L.trailOf(34.05, D.mar + 7).noon - L.trailOf(34.05, D.mar).noon).toBeGreaterThan(2.5);
  });

  it("matches all eight readings only when every globe leans at the board wall", () => {
    const wall = (d: number) => P({ setup: "model", g0: d, g1: d, g2: d, g3: d });
    expect(L.matches(wall(90))).toBe(8);
    for (let d = 0; d < 360; d += 15) if (d !== 90) expect(L.matches(wall(d))).toBeLessThan(8);
    expect(L.matches(P({ setup: "model" }))).toBe(2);
    L.read(P({ setup: "model" })).forEach((q: Any) => near(q.c, 15.2, 0.1));
  });

  it("answers every prediction with one of its options, at both ends of every slider", () => {
    const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
    const tries: Any[] = [];
    for (const lean of [0, 10, 23.4, 45, 98]) for (const stretch of [0, 1.7, 20]) tries.push({ setup: "tilt", lean, stretch });
    for (const lat of [-90, -34, 0, 34, 71, 90]) for (const date of [0, 79, 171, 354]) tries.push({ setup: "angle", lat, date }, { setup: "solstice", lat, date }, { setup: "hemispheres", lat: Math.abs(lat), south: -Math.abs(lat), date });
    for (const g of [0, 90, 200]) for (const mlean of [0, 23.4, 45]) tries.push({ setup: "model", g0: g, g1: 90, g2: 10, g3: g, mlean });
    for (const t of tries) {
      const S = { p: P(t), hr: 24, ta: 9, adv: 366 }, q = L.PREDICT[t.setup], a = val(q.answer, S);
      expect(val(q.options, S).map((o: Any) => o.v)).toContain(a);
      expect(String(val(q.ask, S) + val(q.why, S))).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});

describe("8E-3 Orbits, from a Cannon to the Galaxy — the models", () => {
  const R = engine.InsightLab.models["g8e-orbits"] as Any, M = R.M();
  const def = ((engine as Any).__REG || (globalThis as Any).__REG || []).find((d: Any) => d.id === "g8e-orbits") as Any;
  const near = (v: number, w: number, tol: number) => expect(Math.abs(v - w)).toBeLessThanOrEqual(tol);
  const lab = (o: Any) => { const S: Any = { p: R.preset(o), t: 0, cam: null }; def.setup(S); return S; };
  const run = (S: Any, s: number, until?: (S: Any) => boolean) => { for (let i = 0; i < s * 20 && !(until && until(S)); i++) { def.step(S, 0.05); S.t += 0.05; } return S; };
  const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
  const ask = (S: Any) => { const q = def.predict[S.p.setup]; return { options: val(q.options, S).map((o: Any) => o.v), answer: val(q.answer, S), done: () => q.done(S) }; };

  it("lands Newton's level shots where the closed orbit says, step by step and in one formula", () => {
    for (const v of [1, 2, 4, 6, 7.5]) { const k = M.shot(200, v, 0), s = M.shotInit({ h: 200, v, aim: 0 }); for (let i = 0; i < 4000 && s.state === "flying"; i++) M.shotStep(s, 5); expect(k.kind).toBe("falls"); near(s.km, k.landKm, k.landKm * 0.001 + 1); }
    expect(M.shot(200, 7.79, 0).kind).toBe("round"); near(M.shot(200, 7.79, 0).lapMin, 88.4, 0.4); expect(M.shot(200, 7.72, 0).kind).toBe("falls"); expect(M.shot(200, 11.1, 0).kind).toBe("leaves");
  });
  it("keeps the energy of a shot over three laps", () => {
    const s = M.shotInit({ h: 200, v: 9, aim: 0 }), E = () => (s.kms * s.kms) / 2 - M.C.GM.earth / (M.C.R.earth + s.up), e0 = E(); for (let i = 0; i < 9000; i++) M.shotStep(s, 5); near(E() / e0, 1, 1e-6);
  });
  it("gives the Space Station NASA's 7.66 km/s and about 92 minutes, and 8.7 N on each kilogram", () => {
    near(M.circle(400), 7.66, 0.02); near(M.lapMin(400), 92.5, 0.6); near(M.grav(400), 8.69, 0.02); near(M.grav(0), 9.8, 0.03); near(M.grav(400) / M.grav(0), 0.89, 0.005);
  });
  it("shows on the tower nine tenths of the ground weight, and 0 as soon as the tower is gone, at any sideways speed", () => {
    const up = run(lab({ setup: "station" }), 3), read = (S: Any) => def.readouts(S)[0].value; expect(Number(read(up))).toBeGreaterThan(600); expect(Number(read(up))).toBeLessThan(615);
    for (const cv of [0, 3, 7.67, 11.5]) { const S = run(lab({ setup: "station", tower: false, cv }), 4); expect(read(S)).toBe("0"); expect(M.grav(S.cab.up)).toBeGreaterThan(cv > 11 ? 3 : 8); }
  });
  it("lets the apple fall on the tower in 0.6 s and leaves it where it is once the cabin falls", () => {
    const S = run(lab({ setup: "station" }), 2); S.ap.let = true; run(S, 2); near(S.ap.down, Math.sqrt((2 * (1.62 - 0.045)) / M.grav(400)), 0.06); const F = run(lab({ setup: "station", tower: false }), 3); F.ap.let = true; run(F, 4); near(F.ap.z, 1.62, 0.05);
  });
  it("stops the falling cabin where the air begins and brings the Station round", () => {
    const S = run(lab({ setup: "station", tower: false, cv: 0 }), 60, (q) => !!q.cabEnd); expect(S.cabEnd).toBe("air"); near(S.cab.up, 100, 6); const T = run(lab({ setup: "station", tower: false, cv: 7.67 }), 60, (q) => q.cab.laps >= 1); expect(T.cab.laps).toBe(1); near(T.cab.t / 60, 92.5, 2);
  });
  it("sends the Moon straight on at 1.02 km/s when the pull is cut: 0.88 million km in 10 days", () => {
    const h = M.holdInit({ sys: "moon" }); near(h.kms, 1.02, 0.01); M.holdCut(h, 0); const x = h.x, y = h.y; M.holdStep(h, 10 * 86400); near(Math.hypot(h.x - x, h.y - y), 885000, 3000); near(h.kms, 1.02, 0.01);
  });
  it("makes the two pulls equal at every mass, and gives the Sun 12.5 m/s for the real Jupiter", () => {
    near(M.pair(1).sunKms * 1000, 12.5, 0.1); near(M.pair(1).newtons / 1e23, 4.2, 0.05); for (const k of [1, 10, 50, 300, 1047]) { const q = M.pair(k); near((q.sunKms * 1047.35) / (q.jupKms * k), 1, 0.002); } near(M.pair(1047).sunKms, M.pair(1047).jupKms, 0.01); near(M.setsToTip(), 745, 2);
  });
  it("brings Halley's twin back after 75 years, 0.57 AU from the Sun when nearest", () => {
    const s = M.smallInit({ round: "sun", ice: true, r: 35, v: 0.9, ang: 0 }); near(s.orbit.near, 0.57, 0.02); near(s.orbit.lap, 75, 1); expect(M.smallAsk({ round: "sun", ice: true, r: 35, v: 0.9 })).toBe("ahead"); expect(M.smallAsk({ round: "sun", ice: false, r: 35, v: 0.9 })).toBe("none");
  });
  it("points the tail away from the Sun on the way in and on the way out", () => {
    const S = run(lab({ setup: "small", go: true }), 60, (q) => q.sm.tail.on > 0.6 && q.sm.out && q.sm.r > 1); const s = S.sm, t = s.tail; expect(s.out).toBe(true); expect((t.x * s.x + t.y * s.y) / s.r).toBeGreaterThan(0.95); expect(t.x * s.vx + t.y * s.vy).toBeGreaterThan(0);
  });
  it("takes the Sun round the Milky Way in about 220 million years, and hardly notices the black hole", () => {
    near(M.galLap(26700), 218, 8); near(M.galKms(26700), 230, 4); near(M.galKms(26700, 0) / M.galKms(26700, 1), 1, 0.0002);
  });
  it("never calls a long oval a flight away: only from 10.85 km/s does the cabin leave, and a ball that leaves Jupiter stops the run", () => {
    for (const cv of [10.01, 10.5, 10.8]) { const S = run(lab({ setup: "station", tower: false, cv }), 40, (q) => !!q.cabEnd); expect(S.cabEnd).not.toBe("leaves"); expect(S.cabFast).toBeLessThanOrEqual(4000); } expect(run(lab({ setup: "station", tower: false, cv: 11 }), 60, (q) => !!q.cabEnd).cabEnd).toBe("leaves");
    for (const vj of [25, 40, 60]) { const S = run(lab({ setup: "small", go: true, round: "jupiter", vj }), 40); expect(S.sm.state).toBe("going"); expect(Number.isFinite(S.sm.r)).toBe(true); expect(S.done).toBe(true); }
  });
  it("brings every held body back to its own start, and asks about the tail only where it will fly tail first", () => {
    for (const o of [{ vs: 0.9 }, { r: 5, vs: 18 }, { round: "jupiter", vj: 24 }, { round: "jupiter", vj: 17.3 }]) { const S = run(lab(Object.assign({ setup: "small", go: true }, o)), 200, (q) => q.done), r0 = S.sm.round === "sun" ? S.p.r : S.p.rj * 1000; near(S.sm.r / r0, 1, 0.01); }
    for (let r = 2; r <= 40; r += 2) for (const f of [0.1, 0.3, 0.5, 0.7, 0.9, 1]) { const S = lab({ setup: "small", go: true, r, vs: Math.min(20, Math.round(f * M.circleAt(r, "sun") * 100) / 100) }), a = ask(S); if (a.answer !== "ahead") continue; run(S, 60, () => a.done()); expect(a.done(), "r " + r + " f " + f).toBe(true); }
  });
  it("sends the Moon through the hoop when gravity goes at the right moment, and says how many days too late or early it went", () => {
    const best = R.GATE.dir - Math.PI / 2, go = (late: number) => { const S = lab({ setup: "holding" }); for (let i = 0; i < 4000; i++) { def.step(S, 0.02); const a = Math.atan2(S.h.y, S.h.x) - best - late; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.01) break; } S.p.cutNow = true; def.step(S, 0.02); return run(S, 40, (q) => q.hit != null); };
    expect(go(0).hit).toBe(true); expect(go(0.08).hit).toBe(true); const late = go(0.45), early = go(-0.45); expect(late.hit).toBe(false); expect(late.off).toBeGreaterThan(0.4); expect(early.hit).toBe(false); expect(early.off).toBeLessThan(-0.4);
  });
  it("marks the fall all the way round: fourteen marks, and the falls close the ring", () => {
    const S = run(lab({ setup: "falling", go: true, v: 7.79 }), 3); expect(S.poly).toBe(true); expect(S.gh.length).toBe(14); const e = S.gh[13].b, a = S.gh[0].c; expect(Math.hypot(e[0] - a[0], e[1] - a[1])).toBeLessThan(120); S.gh.forEach((g: Any) => expect(Math.abs(g.km / S.gh[0].km - 1)).toBeLessThan(0.05));
  });
  it("starts nothing before the student acts: no shot, no cut, no throw", () => {
    const a = run(lab({ setup: "falling" }), 6), b = run(lab({ setup: "holding" }), 6), c = run(lab({ setup: "small" }), 6), d = run(lab({ setup: "galaxy" }), 6); expect(a.ball).toBe(null); expect(b.free).toBe(false); expect(c.sm.t).toBe(0); expect(d.gt).toBe(0);
  });
  it("offers the right answer among the choices at every setting, and reaches it in under 30 s", () => {
    const Q: Any[] = []; for (const v of [2, 4, 7.5, 7.79, 8.5, 10, 11.6]) for (const aim of [0, 45]) Q.push({ setup: "falling", go: true, v, aim }); Q.push({ setup: "falling", go: true, h: 35786, v: 3.07 }); for (const tower of [true, false]) Q.push({ setup: "station", tower }); for (const pull of [0, 50, 60, 100, 200]) for (const sys of ["moon", "earth"]) Q.push({ setup: "holding", go: true, pull, sys });
    for (const k of [0, 1, 10, 50, 300, 1047]) Q.push({ setup: "sunmass", k }); Q.push({ setup: "sunmass", act: "real" }); for (const vs of [0, 0.9, 5.03, 8]) for (const made of ["ice", "rock"]) Q.push({ setup: "small", go: true, vs, made }); for (const vj of [0, 17.3, 30]) Q.push({ setup: "small", go: true, round: "jupiter", vj }); for (const o of [{}, { z: 40000 }, { R: 800 }, { z: 2500000, R: 0 }, { spin: true, bh: false }, { spin: true, grav: false }]) Q.push(Object.assign({ setup: "galaxy" }, o));
    const bad: string[] = []; for (const o of Q) { const S = lab(o), a = ask(S); if (!a.options.includes(a.answer)) bad.push(JSON.stringify(o) + " answer " + a.answer); run(S, 30, () => a.done()); if (!a.done()) bad.push(JSON.stringify(o) + " not done in 30 s"); const b = ask(S); if (b.answer !== a.answer) bad.push(JSON.stringify(o) + " answer changed " + a.answer + " to " + b.answer); } expect(bad).toEqual([]);
  });
});

describe("8E-4 The Scale of the Solar System — the models", () => {
  const R = engine.InsightLab.models["g8e-scale"] as Any, M = R.M(), VR = 0.042;
  const def = ((engine as Any).__REG || (globalThis as Any).__REG || []).find((d: Any) => d.id === "g8e-scale") as Any;
  const near = (v: number, w: number, tol: number) => expect(Math.abs(v - w)).toBeLessThanOrEqual(tol);
  const lab = (o: Any) => { const S: Any = { p: R.preset(o), t: 0, cam: null }; def.setup(S); return S; };
  const run = (S: Any, s: number, until?: (S: Any) => boolean) => { for (let i = 0; i < s * 20 && !(until && until(S)); i++) { def.step(S, 0.05); S.t += 0.05; } return S; };
  const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
  const day = (y: number, m: number, d: number) => R.dayOf(y, m, d);

  it("needs 5.6 minutes for a hello to Mars on 19 February 2027 and 19 minutes on 3 March 2026", () => {
    near(M.hello("mars", R.JD(day(2027, 2, 19))).up / 60, 5.6, 0.1); near(M.hello("mars", R.JD(day(2026, 3, 3))).up / 60, 19.4, 0.3); near(M.hello("moon", R.JD(day(2026, 6, 1))).up, 1.3, 0.12);
  });
  it("finds one AU from one echo off Venus, within half a percent of 149.6 million km", () => {
    near(M.auFromVenus(R.JD(day(2026, 10, 24))).au / 1e6, 149.6, 0.75);
  });
  it("rolls the rover on through both waits: a STOP at 30 m saves it with 1.5 m to spare, one at 27 m does not", () => {
    const go = (edge: number, d: number) => run(lab({ setup: "rover", go: true, edge, day: d }), 60, (q) => q.done).rv;
    const a = go(30, day(2027, 2, 19)); expect(a.stopT).not.toBe(null); near(a.roll, 28.4, 0.2); near(a.seen0 - a.late - VR * a.stopT, 1.6, 0.4); const b = go(27, day(2027, 2, 19)); expect(b.over).toBe(true); expect(b.lost).toBe(false);
    const c = go(30, day(2026, 3, 3)); expect(c.over).toBe(true); near(c.roll, 98, 1);
  });
  it("lets the rover go over the edge while the screen still shows ground ahead, if nobody presses STOP", () => {
    const S = run(lab({ setup: "rover" }), 60, (q) => q.rv.over); expect(S.rv.over).toBe(true); near(S.rv.seen0 - VR * S.rv.overT, S.rv.late, 0.01); expect(S.done).toBe(false); expect(run(S, 20).done).toBe(true); expect(def.predict.rover.done(S)).toBe(false);
  });
  it("says what really happened when the rover is lost, and lets the screen show the fall one light time later", () => {
    const q = def.predict.rover, a = run(lab({ setup: "rover", go: true, edge: 20 }), 60, (x) => x.done), b = run(lab({ setup: "rover" }), 60, (x) => x.done); expect(a.done && b.done).toBe(true); expect(val(q.why, a)).toContain("You pressed at 20 m, and it needed 28 m"); expect(q.done(a)).toBe(true); expect(q.done(b)).toBe(false); expect(b.rv.t - b.rv.overT).toBeGreaterThan(b.rv.h.down);
  });
  it("keeps what the student has measured when the telescope turns, and the night team waits to be asked", () => {
    const S = lab({ setup: "data" }); run(S, 1); const touch = () => { S.p.gap = (S.v.seen / S.eye.f) * 100; run(S, 1.5); }; touch(); S.p.planet = "jupiter"; run(S, 0.2); touch(); expect(S.meas.venus.by).toBe("you"); expect(S.meas.jupiter.by).toBe("you"); run(S, 20); expect(Object.keys(S.meas).length).toBe(3); S.p.team = true; run(S, 9); expect(def.predict.data.done(S)).toBe(true);
  });
  it("sets the clock so that every hello lands within fifteen seconds of SEND, and sends nothing before", () => {
    for (const to of ["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune", "voyager", "moon"]) { const S = lab({ setup: "au" }); S.p.to = to; def.setup(S); run(S, 5); expect(S.tm).toBe(0); S.gone = true; let t = 0; while (!def.predict.au.done(S) && t < 60) { def.step(S, 0.05); t += 0.05; } expect(t, to).toBeLessThan(17); expect(val(def.predict.au.options, S).map((o: Any) => o.v)).toContain(val(def.predict.au.answer, S)); }
  });
  it("gives a walker at least two and a half seconds between the first four planets, whatever the Sun", () => {
    for (const sun of [10, 84, 200]) { const S = lab({ setup: "build", go: true, sun, fast: sun === 10 ? 20 : 90 }), f = M.bridge(sun / 100).flags; let t = 0, last = 0; for (const n of ["mercury", "venus", "earth", "mars"]) { while (S.x < f[n]) { def.step(S, 0.05); t += 0.05; } expect(t - last, n + sun).toBeGreaterThan(2.5); last = t; } }
  });
  it("jumps 40 cm on the Earth, 106 cm on Mars and 17 cm on Jupiter at the same take-off speed of 2.8 m/s", () => {
    const h = (n: string) => (2 * 9.8 * 0.4) / 2 / M.W[n].pull; near(h("mars"), 1.06, 0.01); near(h("jupiter"), 0.17, 0.005); near(Math.sqrt(2 * 9.8 * 0.4), 2.8, 0.001);
  });
  it("offers four different distances for the rover on every date, and the true one is among them", () => {
    for (let d = 0; d <= 4016; d += 73) { const S = lab({ setup: "rover", day: d }), q = def.predict.rover, o = val(q.options, S); expect(new Set(o.map((x: Any) => x.label)).size).toBe(4); expect(val(q.answer, S)).toBe("two"); near(S.rv.roll, (S.rv.h.up + S.rv.h.down) * VR, 1e-9); }
  });
  it("gives NASA's widths when the lines touch: Venus 12,104 km and Jupiter 142,984 km", () => {
    for (const [n, w] of [["venus", 12104], ["jupiter", 142984]] as [string, number][]) { const v = M.view(n, R.JD(day(2026, 11, 20))); near(M.screw(v.seen, v, n).foundKm, w, w * 0.002); near(M.screw(v.seen * 1.1, v, n).foundKm, w * 1.1, w * 0.003); }
  });
  it("shrinks Earth below a hair in a 10 m classroom and needs 925 m for a Mercury of 1 mm", () => {
    near(M.scale({ neptuneM: 10 }).mm.earth, 0.0283, 0.0003); near((4515e6 / 4879) / 1000, 925, 1); near(M.scale({ earthMm: 16 }).m.neptune, 5660, 30);
  });
  it("drops a ball 2 m in 0.64 s on Earth, 1.04 s on Mars and 0.42 s at Jupiter", () => {
    near(M.dropS("earth", 2), 0.64, 0.01); near(M.dropS("mars", 2), 1.04, 0.01); near(M.dropS("jupiter", 2), 0.42, 0.01);
  });
  it("plants Earth at 90 m and Neptune at 2,726 m for an 84 cm Sun, 30 times as far at every scale", () => {
    const b = M.bridge(0.84); near(b.flags.earth, 90, 0.6); near(b.flags.neptune, 2726, 6); for (const s of [0.1, 0.84, 3]) { const q = M.bridge(s); near(q.flags.neptune / q.flags.earth, 30.2, 0.2); }
  });
  it("has every right answer among its choices, on every tab", () => {
    const bad: string[] = []; for (const o of [{ setup: "rover" }, { setup: "au" }, { setup: "au", to: "moon" }, { setup: "au", to: "neptune" }, { setup: "au", echo: true }, { setup: "data" }, ...["classroom", "gym", "field", "street", "town"].map((place) => ({ setup: "impossible", place })), { setup: "impossible", by: "ball" }, { setup: "impossible", by: "poster" }, ...["temp", "pull", "day", "year", "speed"].map((read) => ({ setup: "compare", read })), { setup: "compare", act: "race" }, { setup: "compare", act: "race", left: "mars", right: "mars" }, { setup: "build" }, { setup: "build", sun: 200 }] as Any[]) { const S = lab(o), q = def.predict[S.p.setup]; if (!val(q.options, S).some((x: Any) => x.v === val(q.answer, S))) bad.push(JSON.stringify(o)); } expect(bad).toEqual([]);
  });
});
