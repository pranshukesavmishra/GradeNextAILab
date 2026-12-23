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
    expect([hung(), S.wheelQ, def.predict.phases.answer(S)]).toEqual([5, "old", "left"]);
    expect(S.p.photo).not.toBe("old");                       // the photograph on the wall is not the answer
    expect(M.made(S.p).right).toBe(false);                    // lit on the left, as the answer says
    play(3);
    expect(def.predict.phases.done(S)).toBe(true);
    for (const next of ["wane", "dark"]) {                    // each return asks for the next missing phase and keeps the ones already there
      S.p.setup = "cycle"; def.setup(S); S.p.setup = "phases"; def.setup(S);
      expect(S.wheelQ).toBe(next);
      play(3);
      expect(def.predict.phases.done(S)).toBe(true);
    }
    expect(Object.keys(S.hung)).toHaveLength(8);
    S.p.setup = "cycle"; def.setup(S); S.p.setup = "phases"; def.setup(S);
    def.setup(S);                                            // Reset while a question is open
    expect(Object.keys(S.hung)).toHaveLength(0);
  });

  it("calls the Sun covered only where there is at least a moment of full dark, down to half a kilometre from the edge", () => {
    for (const [ecl, a, b, lon] of [["aug26", 40, 40.6, -3], ["apr24", 39, 39.6, -84.5], ["aug27", 26.8, 27.3, 33]] as const) for (let i = 0; i <= 30; i++) {
      const p = { ...base, ecl, lat: a + (b - a) * i / 30, lon }, v = M.local(p);
      expect(v.cover >= 1 - 1e-9).toBe(v.full > 0);
    }
  });

  it("sends the Moon to a photograph chosen in the deck once the month is built, and wipes nothing", () => {
    const def = engine.__REG.find(d => d.id === "g8e-orrery") as Any, S: Any = { p: { ...def.params, setup: "phases", photo: "half", place: 90 } };
    const play = (s: number) => { for (let t = 0; t < s; t += 0.05) def.step(S, 0.05); }, deck = def.controls.flatMap((g: Any) => g.items).find((i: Any) => i.key === "photo");
    def.setup(S);
    for (const place of [90, 47, 128, 180, 270]) { S.p.place = place; play(3); }
    for (const [photo, place] of [["full", 180], ["cres", 47]] as const) {
      S.p.photo = photo; deck.onChange(S);
      play(3);
      expect([Object.keys(S.hung).length, S.p.place]).toEqual([5, place]);
    }
  });

  it("counts a fall that began before midnight: 1.98 m to -0.32 m at San Francisco on 12 August 2026", () => {
    const D = M.dayOf({ ...base, port: "sanfrancisco", moonOn: true, sunOn: true, date: 12 }), b = M.bigFall(D), v = D.rows.filter((r: Any) => r[0] <= 6).map((r: Any) => r[1]);
    near(b.m, 2.3, 0.05);
    near(b.m, v[0] - Math.min(...v), 0.02);
    // every day, every dock, every pull: the same as the longest unbroken drop found by walking along the day
    for (const port of ["anchorage", "sanfrancisco"]) for (const [moonOn, sunOn] of [[true, true], [true, false], [false, true]]) for (let date = 1; date <= 31; date++) {
      const Q = M.dayOf({ ...base, port, moonOn, sunOn, date }), day = Q.rows.filter((r: Any) => r[0] <= 24).map((r: Any) => r[1]);
      let best = 0, top = day[0];
      for (let i = 1; i < day.length; i++) { if (day[i] > day[i - 1]) top = day[i]; else best = Math.max(best, top - day[i]); }
      near(M.bigFall(Q).m, best, 0.06);
    }
    // from one day to the next the month graph never jumps: the size of the tide changes slowly
    for (const port of ["anchorage", "sanfrancisco"]) { const R = Array.from({ length: 31 }, (_, i) => M.dayRange(M.dayOf({ ...base, port, moonOn: true, sunOn: true, date: i + 1 }))), big = Math.max(...R); for (let i = 1; i < 31; i++) expect(Math.abs(R[i] - R[i - 1]) / big).toBeLessThan(0.2); }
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
    for (const setup of ["tilt", "angle", "hemispheres"]) expect(got(setup, {})).toBe(false);
    expect(got("tilt", { lean: 0 })).toBe(false);
    expect(got("tilt", { lean: 0, stretch: 20 })).toBe(true);
    expect(got("angle", { place: "free", lat: 64.8, date: D.dec })).toBe(true);
    expect(got("hemispheres", { date: D.mar })).toBe(true);
    const sun = (goal: string, o: Any) => L.GOAL[goal].got(P({ setup: "solstice", ...o }));
    expect(sun("overhead", { place: "free", lat: 23.4, date: D.jun })).toBe(true);
    expect(sun("overhead", { place: "free", lat: 0, date: D.jun })).toBe(false);
    expect(sun("circle", { place: "free", lat: 66, date: D.jun })).toBe(true);
    expect(sun("circle", { place: "utq", lat: 71.29, date: D.jun })).toBe(false);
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

  const val = (f: Any, S: Any) => (typeof f === "function" ? f(S) : f);
  const play = (S: Any, sec: number) => { for (let t = 0; t < sec; t += 0.05) L.step(S, 0.05); };
  const label = (setup: string, S: Any) => { const Q = L.PREDICT[setup], a = val(Q.answer, S); return val(Q.options, S).find((o: Any) => o.v === a)?.label; };

  it("gives the two pins an answer whose words are true at every pair of places and dates", () => {
    const h = (S: string) => { const m = /(\d+)(½)?/.exec(S)!; return +m[1] + (m[2] ? 0.5 : 0); };
    for (let lat = 0; lat <= 66; lat += 6) for (let south = -66; south <= 0; south += 6) for (const date of [0, 40, 60, 79, 100, 171, 240, 265, 300, 354]) {
      const p = P({ setup: "hemispheres", lat, south, date }), S = { p }, a = L.pinOf(p, lat).light, b = L.pinOf(p, south).light, t = label("hemispheres", S);
      expect(t).toBeTruthy();
      if (/Nearly/.test(t)) expect(Math.abs(a - b)).toBeLessThan(0.5);
      else if (/longer/.test(t)) expect(b - a).toBeGreaterThanOrEqual(0.5);
      else if (/shorter/.test(t)) expect(a - b).toBeGreaterThanOrEqual(0.5);
      else if (/About/.test(t)) near(b, 12, 0.5);
      else if (/Over/.test(t)) expect(b).toBeGreaterThan(h(t));
      else expect(b).toBeLessThan(h(t));
    }
  });

  it("asks where the midnight Sun is only where it does not set, and finds it on the side away from the equator", () => {
    const S = { p: P({ setup: "solstice", place: "utq", lat: 71.29, date: D.jun }) };
    expect(L.upAll(S.p)).toBe(true);
    expect(val(L.PREDICT.solstice.ask, S)).toMatch(/at midnight/);
    expect(label("solstice", S)).toMatch(/north/);
    expect(label("solstice", { p: P({ setup: "solstice", lat: -71.29, date: D.dec }) })).toMatch(/south/);
    expect(L.upAll(P({ setup: "solstice", lat: 34, date: D.jun }))).toBe(false);
  });

  it("asks of the real Earth in which month it is nearest, and the answer is January", () => {
    const S = { p: P({}) };
    expect(val(L.PREDICT.tilt.ask, S)).toMatch(/nearest/);
    expect(label("tilt", S)).toBe("January");
    expect(val(L.PREDICT.tilt.ask, { p: P({ lean: 0 }) })).toMatch(/How big will the gap/);
  });

  it("keeps a question, its answer and its reason once told, whatever the student changes next", () => {
    for (const [setup, change] of [["angle", { date: D.jun }], ["hemispheres", { date: D.mar }], ["solstice", { lat: 10 }], ["model", { g0: 90, g1: 90, g2: 90 }]] as Any[]) {
      const S: Any = { p: P({ setup, lamp: true }) }, Q = L.PREDICT[setup], say = () => [Q.ask, Q.answer, Q.why, Q.about].map((f) => val(f, S)).join("|");
      L.setup(S);
      play(S, 30);
      expect(Q.done(S)).toBe(true);
      const told = say();
      Object.assign(S.p, change);
      play(S, 1);
      expect(say()).toBe(told);
    }
  });

  it("compares a whole day's light with midsummer: under half in Los Angeles in December, more at the Pole than in Quito in June", () => {
    const S = (o: Any) => ({ p: P({ setup: "angle", dayrun: true, ...o }) });
    expect(label("angle", S({}))).toBe("Under half as much");
    expect(val(L.PREDICT.angle.ask, S({}))).toMatch(/21 June this jar caught 7\.3/);
    expect(label("angle", S({ date: D.jun, place: "pole", lat: 90, air: false }))).toBe("More");
    expect(val(L.PREDICT.angle.ask, S({ date: D.jun, place: "pole", lat: 90, air: false }))).toMatch(/Quito.*9\.2/);
    expect(label("angle", S({ date: D.mar }))).toBe("Less, but over half as much");
    expect(label("angle", S({ place: "utq", lat: 71.29 }))).toBe("None at all");
  });

  it("shows the noon Sun standing still at the solstice and climbing fast at the equinox", () => {
    const q = (date: number) => label("solstice", { p: P({ setup: "solstice", ask4: "week", date }) });
    expect(q(D.jun)).toBe("Almost the same height");
    expect(q(D.dec)).toBe("Almost the same height");
    expect(q(D.mar)).toBe("Clearly higher");
    expect(q(D.sep)).toBe("Clearly lower");
  });

  it("wants both equinoxes, found by hand, and counts neither solstice", () => {
    const S: Any = { p: P({ setup: "solstice" }) };
    L.setup(S);
    play(S, 12);
    for (const [d, n] of [[D.dec, 0], [D.mar, 1], [D.sep, 2]]) {
      S.p.date = d;
      play(S, 0.2);
      expect(Object.keys(S.eqs).length).toBe(n);
    }
    expect(L.GOAL.equinox.got(S.p, S)).toBe(true);
  });

  it("gives being 2,800 km nearer its true size: thousandths of a degree against 8", () => {
    const p = P({ setup: "hemispheres", ask3: "near" }), q = L.nearWarm(p);
    near(q.km, 2800, 60);
    near(q.dT, (288 / 2) * (q.km / 147.1e6), 1e-4);
    expect(q.gap).toBeGreaterThan(6);
    expect(label("hemispheres", { p })).toMatch(/hundredth/);
  });

  it("counts a sensor's hours only while it faces the lamp, and ends at the day it should", () => {
    const S: Any = { p: P({ setup: "model" }), hr: 0 };
    let last = 0, flat = 0;
    for (let h = 0; h <= 24; h++) {
      S.hr = h;
      const c = L.sensedSoFar(S, 1)[0];
      expect(c - last).toBeGreaterThanOrEqual(-1e-9);
      expect(c - last).toBeLessThanOrEqual(1.2);
      if (h && c - last < 0.05) flat++;
      last = c;
    }
    near(last, L.read(S.p)[1].c, 0.15);
    expect(flat).toBeGreaterThan(6);
  });

  it("keeps the thermometer to the latitudes it was checked for", () => {
    const air = (lat: number) => L.airOf(L.pinOf(P({ setup: "hemispheres" }), lat));
    expect(air(-90)).toBe("no data");
    expect(air(34.05)).toMatch(/°C/);
  });

  it("asks a new question of a finished build: Sydney's longest day comes in December", () => {
    const S = { p: P({ setup: "model", g0: 90, g1: 90, g2: 90, g3: 90 }) };
    expect(val(L.PREDICT.model.ask, S)).toMatch(/Sydney/);
    expect(label("model", S)).toBe("December");
    const r = L.read(S.p).map((q: Any) => q.s);
    expect(r[3]).toBe(Math.max(...r));
  });

  it("moves on to that question by itself when the student's build comes to match", () => {
    const S: Any = { p: P({ setup: "model" }) };
    L.setup(S);
    play(S, 10);
    expect(val(L.PREDICT.model.ask, S)).toMatch(/classmate/);
    Object.assign(S.p, { g0: 90, g1: 90, g2: 90, g3: 90 });
    play(S, 0.2);
    expect(val(L.PREDICT.model.ask, S)).toMatch(/Sydney/);
  });
});
