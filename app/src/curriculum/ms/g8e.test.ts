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

  it("two photographs 29 or 30 days apart show the same shape; 10 days apart they do not", () => {
    expect(M.flags({ ...base, days: 60, flagA: 5, flagB: 35 }).same).toBe(true);
    expect(M.flags({ ...base, days: 60, flagA: 2, flagB: 12 }).same).toBe(false);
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

  it("snaps the two rings to photographs that have a Moon in them", () => {
    for (const hour of [7, 11, 14, 20]) for (const flagA of [1, 9, 20, 30]) {
      const f = M.flags({ ...base, hour, flagA, flagB: 60 });
      expect(f.a.seen && f.b.seen).toBe(true);
    }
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
    const r = (o: Any) => M.seaRange({ ...base, ...o }).range;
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

  it("never gives a number that is not one, at both ends of every slider", () => {
    for (const lat of [-89, 0, 89]) for (const lon of [-180, 0, 180]) for (const ecl of ["aug26", "mar26"]) {
      const v = M.local({ ...base, ecl, lat, lon });
      expect(Number.isFinite(v.cover) && v.cover >= 0 && v.cover <= 1 && v.full >= 0).toBe(true);
    }
    for (const mkm of [350, 410]) expect(Number.isFinite(M.event({ ...base, own: true, mkm }).t)).toBe(true);
  });
});
