/* ============================================================
   GRADE 8 · UNIT E · LAB 1 — The Earth–Moon–Sun Orrery (E1, MS-ESS1-1)
   A true sky for true dates (sims-g8e-0.js): a month photographed from a school field, phases made by hand,
   the Moon's shadow crossing the Earth, twelve new Moons fired at the Earth, and the sea at a dock.
   ============================================================ */
(function (L) {
  'use strict';
  const A = window.ASTRO8E, PI = Math.PI, RAD = PI / 180, TAU = 2 * PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
  const mod = (x, n) => x - n * Math.floor(x / n), wrap = x => mod(x + 180, 360) - 180, len = a => Math.hypot(a[0], a[1], a[2]), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const f0 = v => v.toFixed(0), f1 = v => v.toFixed(1), mn = (v, d) => (v <= -.5 * Math.pow(10, -d) ? '−' : '') + Math.abs(v).toFixed(d), thou = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('en-US'), s1 = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const RE = 6371, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const day = (j, tz) => { const d = A.date(j + (tz || 0) / 24); return d.d + ' ' + MON[d.m - 1]; }, dayY = (j, tz) => { const d = A.date(j + (tz || 0) / 24); return d.d + ' ' + MONTH[d.m - 1] + ' ' + d.y; };
  const hm = h => { let m = Math.round(mod(h, 24) * 60) % 1440; const H = Math.floor(m / 60); return (H % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (H < 12 ? ' am' : ' pm'); }, clockAt = (j, tz) => hm(A.date(j + tz / 24 + 1e-7).h), oc = h => h === 0 ? 'midnight' : h === 12 ? 'noon' : (h % 12 || 12) + (h < 12 ? ' am' : ' pm');
  /* plain names for the eight shapes */
  const SHAPE = { 'New Moon': 'new', 'Waxing Crescent': 'growing crescent', 'First Quarter': 'half, growing', 'Waxing Gibbous': 'more than half, growing', 'Full Moon': 'full', 'Waning Gibbous': 'more than half, shrinking', 'Last Quarter': 'half, shrinking', 'Waning Crescent': 'shrinking crescent' };

  /* ============================================================
     1 · A CAMERA THAT TAKES ONE PHOTOGRAPH A DAY
     ============================================================ */
  const GARDEN = { la: { name: 'Los Angeles', lat: 34.05, lon: -118.24, tz: -7, look: 180 }, syd: { name: 'Sydney', lat: -33.87, lon: 151.21, tz: 10, look: 0 } }, LOW = 5, NEAR = 12;
  const START = { new: [2026, 8, 13], full: [2026, 8, 28] };
  const PH = {};
  function photos(p) {
    const n = Math.max(1, Math.floor(Math.round(p.days) / Math.round(p.every))), k = [p.hour, p.every, n, p.from, p.where].join(); if (PH[k]) return PH[k];
    const g = GARDEN[p.where], s = START[p.from], out = [];
    for (let i = 0; i < n; i++) { const d = i * Math.round(p.every), j = A.jd(s[0], s[1], s[2] + d, Math.round(p.hour) - g.tz), q = A.sky(j, g.lat, g.lon), m = q.moon, near = q.phase.sep < NEAR; out.push({ i, d, j, el: m.alt, az: m.az, sel: q.sun.alt, saz: q.sun.az, lit: q.phase.lit, elong: q.phase.elong, name: SHAPE[q.phase.name], grow: q.phase.waxing, up: m.alt >= LOW, near, seen: m.alt >= LOW && !near }); }
    const ks = Object.keys(PH); if (ks.length > 60) delete PH[ks[0]]; return (PH[k] = out);
  }
  const rateOf = p => Math.max(1, photos(p).length / 30), shotsOf = S => Math.min(photos(S.p).length, Math.floor(S.ta * rateOf(S.p) + 1e-9)), seenOf = (P, n) => P.slice(0, n).filter(q => q.seen).length;
  /* the two flags: the days between two photographs, and how alike the Moons are */
  function flags(p) { const P = photos(p), a = P[clamp(Math.round(p.flagA) - 1, 0, P.length - 1)], b = P[clamp(Math.round(p.flagB) - 1, 0, P.length - 1)], r = Math.abs(wrap(b.elong - a.elong)); return { a, b, days: Math.abs(b.d - a.d), off: r, same: r < 7 }; }

  /* ============================================================
     2 · THE MOON, HELD IN THE HAND
     ============================================================ */
  const PZ = 15, MR = A.C.R_MOON / RE, SUNR = A.C.R_SUN / RE, SUND = A.C.AU / RE;          // the Moon drawn at 15 Earth radii; sizes true
  const PHOTO = { cres: { name: 'Crescent, lit on the right', e: 47 }, half: { name: 'Half, lit on the right', e: 90 }, gib: { name: 'More than half', e: 128 }, full: { name: 'Full', e: 180 }, last: { name: 'Half, lit on the left', e: 270 } };
  /* where the Moon stands (Earth radii): the Sun is far away along −x, the level path is z = 0, the tipped path is highest on the far side */
  const moonAt = (e, h) => { const b = -h * Math.cos(e * RAD) * RAD, a = e * RAD; return [-Math.cos(a) * Math.cos(b) * PZ, -Math.sin(a) * Math.cos(b) * PZ, Math.sin(b) * PZ]; };
  const litOf = m => { const s = [-SUND - m[0], -m[1], -m[2]], v = [-m[0], -m[1], -m[2]]; return (1 + dot(s, v) / len(s) / len(v)) / 2; };
  /* how much of the Moon's face lies in the Earth's full shadow, and in its part shadow */
  function inShadow(m) { if (m[0] <= 0) return { d: Math.hypot(m[1], m[2]), umb: 0, pen: 0, ru: 1, rp: 1 }; const c = A.cone(A.C.R_EQ, A.C.AU, m[0] * RE), ru = c.umbra / RE, rp = c.penumbra / RE, d = Math.hypot(m[1], m[2]), ov = (a, b) => { const n = 24; let h = 0, t = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + .5) / n * 2 - 1, y = (j + .5) / n * 2 - 1; if (x * x + y * y > 1) continue; t++; if (Math.hypot(a + x * MR, y * MR) < b) h++; } return h / t; }; return { d, umb: d < ru + MR ? ov(d, ru) : 0, pen: d < rp + MR ? ov(d, rp) : 0, ru, rp }; }
  const PHC = {};
  function made(p) { const k = p.place.toFixed(1) + '|' + p.height.toFixed(2); if (PHC.k === k) return PHC.v; const m = moonAt(p.place, p.height), lit = litOf(m), sh = inShadow(m); PHC.k = k; return (PHC.v = { m, lit, sh, dark: sh.umb, right: mod(p.place, 360) < 180 }); }
  function matchOf(p) { const q = made(p), t = PHOTO[p.photo], L0 = litOf(moonAt(t.e, 5)), side = L0 > .97 || (t.e < 180) === q.right; return { target: L0, off: Math.abs(q.lit - L0), ok: Math.abs(q.lit - L0) < .05 && side && q.dark < .01, side }; }

  /* ============================================================
     3 · THE MOON'S SHADOW ON THE EARTH
     ============================================================ */
  const ECL = {
    aug26: { label: '12 Aug 2026', d: [2026, 8, 12, 17.6], sun: 1, pin: [42.34, -3.70] }, apr24: { label: '8 Apr 2024', d: [2024, 4, 8, 18.3], sun: 1, pin: [39.77, -86.16] }, oct23: { label: '14 Oct 2023', d: [2023, 10, 14, 18], sun: 1, pin: [35.08, -106.65] }, aug27: { label: '2 Aug 2027', d: [2027, 8, 2, 10.1], sun: 1, pin: [25.69, 32.64] },
    mar26: { label: '3 Mar 2026, the Moon', d: [2026, 3, 3, 11.6], sun: 0, pin: [34.05, -118.24] }, au28: { label: '28 Aug 2026, the Moon', d: [2026, 8, 28, 4.2], sun: 0, pin: [34.05, -118.24] } };
  const CITY = { burgos: ['Burgos, Spain', 42.34, -3.70, 2], ind: ['Indianapolis', 39.77, -86.16, -4], cin: ['Cincinnati', 39.10, -84.51, -4], miami: ['Miami', 25.76, -80.19, -4], dallas: ['Dallas', 32.78, -96.80, -5], abq: ['Albuquerque', 35.08, -106.65, -6], la: ['Los Angeles', 34.05, -118.24, -7], nyc: ['New York', 40.71, -74.01, -4], luxor: ['Luxor, Egypt', 25.69, 32.64, 3], london: ['London', 51.51, -.13, 1], rey: ['Reykjavik', 64.15, -21.94, 0], syd: ['Sydney', -33.87, 151.21, 10] };
  const near = (la, lo) => { let b = null, bd = 1e9; for (const k in CITY) { const c = CITY[k], d = Math.hypot(c[1] - la, wrap(c[2] - lo) * Math.cos(la * RAD)); if (d < bd) { bd = d; b = k; } } return bd < .35 ? b : null; };
  const where = (la, lo) => { const c = near(la, lo); return c ? CITY[c][0] : mn(Math.abs(la), 1) + '° ' + (la < 0 ? 'S' : 'N') + ', ' + mn(Math.abs(lo), 1) + '° ' + (lo < 0 ? 'W' : 'E'); };
  const EC = {};
  /* one eclipse, at the distance the student has set for the Moon: every number the stage shows */
  function event(p) {
    const mk = p.own ? p.mkm : 0, k = p.ecl + '|' + mk; if (EC[k]) return EC[k]; const e = ECL[p.ecl], t0 = A.jd(e.d[0], e.d[1], e.d[2], e.d[3]), real = A.state(t0).moon.dist, o = mk > 0 ? { dist: mk * 1000 / real } : null, nm = e.sun ? A.newMoons(t0 - 1, t0 + 1)[0] : A.fullMoons(t0 - 1, t0 + 1)[0];
    const v = e.sun ? A.solarEclipse(nm, o) : A.lunarEclipse(nm, o); const ks = Object.keys(EC); if (ks.length > 40) delete EC[ks[0]]; return (EC[k] = { k, sun: !!e.sun, o, t: v.jd, kind: v.kind, v, real: real / 1000, dist: A.state(v.jd, o).moon.dist / 1000 });
  }
  const LC = {};
  function local(p) {
    const E = event(p), k = E.k + '|' + p.lat.toFixed(2) + '|' + p.lon.toFixed(2); if (LC.k === k) return LC.v; let v;
    if (E.sun) { const q = A.localEclipse(p.lat, p.lon, E.t, E.o); v = { at: q.jd, cover: q.kind === 'none' ? 0 : q.cover, seen: q.seen, full: q.kind === 'total' && q.alt > -.8 ? q.duration : 0, ring: q.kind === 'annular' && q.alt > -.8 ? q.duration : 0, c2: q.c2, c3: q.c3, alt: q.alt }; }
    else { const s = A.sky(E.t, p.lat, p.lon, E.o); v = { at: E.t, cover: clamp(E.v.mag, 0, 1), seen: s.moon.alt > 0 ? clamp(E.v.mag, 0, 1) : 0, full: s.moon.alt > 0 ? E.v.totalMin * 60 : 0, ring: 0, alt: s.moon.alt }; }
    LC.k = k; return (LC.v = v);
  }
  /* light on level ground, lux: about 100,000 under a clear high Sun; in totality only the glow round the horizon and the corona, a few lux (estimate) */
  const luxOf = (alt, cover) => { const s = clamp((alt + 6) / 12, 0, 1), day = alt > 0 ? 105000 * Math.pow(Math.sin(alt * RAD), 1.15) + 400 : 400 * Math.pow(10, alt / 6 * 2.0); return Math.max(day * (1 - cover) * s + 5 * Math.min(1, s) * cover, .002); };
  function sayWho(E) { return E.sun ? (E.kind === 'total' || E.kind === 'hybrid' ? 'strip' : 'none') : (E.kind === 'total' ? 'half' : 'none'); }

  /* ============================================================
     4 · TWELVE NEW MOONS, FIRED AT THE EARTH
     ============================================================ */
  const YR = {};
  /* every new Moon (or full Moon) of a year with the path tipped by `tip`: how far the middle of the shadow passes from the middle of its target, in km */
  function yearOf(p) {
    const k = p.year + '|' + p.tip.toFixed(1) + '|' + p.who; if (YR[k]) return YR[k]; const o = { tilt: p.tip }, a = A.jd(p.year, 1, 1, 0), b = A.jd(p.year + 1, 1, 1, 0), sun = p.who === 'sun';
    const R = (sun ? A.newMoons(a, b) : A.fullMoons(a, b)).map((t, i) => { const v = sun ? A.solarEclipse(t, o) : A.lunarEclipse(t, o), hit = sun ? v.kind !== 'none' : v.kind === 'total' || v.kind === 'partial', S = A.state(v.jd, o); return { i, t: v.jd, miss: v.axisKm * Math.sign(v.gamma), hit, kind: v.kind, dist: S.moon.dist, lat: S.moon.lat, lon: S.sun.lon, reach: sun ? v.penumbraKm + RE : v.umbraKm + A.C.R_MOON, umbra: v.umbraKm }; });
    const ks = Object.keys(YR); if (ks.length > 40) delete YR[ks[0]]; return (YR[k] = R);
  }
  const hitsOf = p => yearOf(p).filter(q => q.hit).length, FIRE = 2.0;                 // seconds for one shadow

  /* ============================================================
     5 · THE SEA
     ============================================================ */
  const PORT = { sea: { name: 'an Earth that is all sea' }, anchorage: { name: 'Anchorage, Alaska', tz: -8 }, sanfrancisco: { name: 'San Francisco', tz: -7 }, honolulu: { name: 'Honolulu, Hawaii', tz: -10 } };
  const T0 = A.jd(2026, 8, 12, 0);
  /* the all-sea Earth: Moon at angle 0 in the plane of the picture, the Sun turned from it by the day of the cycle. Heights in metres at an angle a from the Moon */
  const GMR = { m: A.C.GM_MOON / A.C.GM_EARTH, s: A.C.GM_SUN / A.C.GM_EARTH };
  const liftA = (q, D, a) => { const r = RE / D, c = Math.cos(a * RAD); return q * RE * RE / D * (1 / Math.sqrt(1 - 2 * r * c + r * r) - 1 - r * c) * 1000; };
  const seaAt = (p, a) => (p.moonOn ? liftA(GMR.m, p.dm * 1000, a) : 0) + (p.sunOn ? liftA(GMR.s, A.C.AU, a - sunAng(p)) : 0), sunAng = p => -p.age / A.C.SYNODIC * 360;
  const seaRange = p => { let a = -9, b = 9; for (let q = 0; q < 360; q += 3) { const h = seaAt(p, q); a = Math.max(a, h); b = Math.min(b, h); } return { hi: a, lo: b, range: a - b }; };
  /* three steel balls let go together, held 6,371 km apart in a line with the Moon: metres fallen after t seconds under the Moon's pull alone */
  const PULL = D => [D - RE, D, D + RE].map(d => A.C.GM_MOON * 1000 / (d * d)), fallen = (D, t) => PULL(D).map(a => a * t * t / 2);
  const tideM = (p, j) => A.portTide(p.port, j, { moon: !!p.moonOn, sun: !!p.sunOn }) + (A.PORTS[p.port].mllw || 0);

  /* ============================================================
     RUNNING IT
     ============================================================ */
  const BASE = { setup: 'cycle', hour: 20, every: 1, days: 30, from: 'new', where: 'la', view: 'garden', flagA: 1, flagB: 30,
    place: 300, height: 5, photo: 'half', cone: true, win: 'garden',
    ecl: 'aug26', lat: 42.34, lon: -3.70, city: 'burgos', clk: -100, own: false, mkm: 384, look: 'earth',
    month: 1, year: 2026, tip: 5.1, who: 'sun', cam: 'side', all: true,
    port: 'sea', act: 'dock', dm: 384, moonOn: true, sunOn: false, age: 0, spin: true, date: 12 };
  const preset = o => Object.assign({}, BASE, o);
  function whole(S) { const p = S.p; for (const k in BASE) if (p[k] === undefined) p[k] = BASE[k]; return p; }
  function setup(S) {
    const p = whole(S); S.t = 0; S.ta = 0; S.pull = p.view === 'sky' ? 1 : 0; S.free = false; S.yaw = null; S.matched = 0; S.bit = 0; S.slew = null;
    p.days = clamp(Math.round(p.days), 10, 60);
    if (p.setup === 'eclipses') { const e = ECL[p.ecl]; if (S.was && S.was !== p.ecl && !p.pre) { p.lat = e.pin[0]; p.lon = e.pin[1]; p.city = near(p.lat, p.lon) || 'pin'; } else if (S.city !== undefined && S.city !== p.city && CITY[p.city]) { p.lat = CITY[p.city][1]; p.lon = CITY[p.city][2]; } S.was = p.ecl; S.city = p.city; S.clk = p.pre || S.keepClk == null ? -100 : -100; p.clk = S.clk; S.dark = 0; S.gone = false; }
    if (p.setup === 'notmonthly') { S.stamp = {}; S.n = 0; S.fire = 0; S.shown = null; if (p.all) p.month = 1; S.mo = p.month; }
    if (p.setup === 'tides') { S.hr = 0; S.spun = 0; S.trace = []; S.fall = 0; S.seenFar = false; }
    p.pre = 0;
    if (!S.cam && L.Camera) S.cam = L.Camera({ theta: PI / 2, phi: -.2, dist: .02, target: [0, 0, .17], fov: 1.2 });
    if (S.cam && S.camFor !== p.setup) { S.camFor = p.setup; S.cam._fit = null; S.cam.fov = .62; S.cam.minDist = .05; S.cam.maxDist = 20; }
  }
  /* minutes of eclipse time for each second of watching: quick while nothing happens, slow while the pin is in the full shadow */
  function rateNow(S) { const p = S.p, v = local(p), E = event(p), m = (E.t - v.at) * 1440 + S.clk, on = E.sun && (v.full > 0 || v.ring > 0), half = on ? (v.full || v.ring) / 120 : 0, d = Math.max(0, Math.abs(m) - half); return on ? lerp(Math.max(.12, half * 2 / 7), 9, clamp((d - .2) / 14, 0, 1)) : 9; }
  function step(S, dt) {
    const p = whole(S); S.ta += dt;
    if (p.setup === 'cycle') { const P = photos(p); if (shotsOf(S) >= P.length && S.ta * rateOf(p) > P.length + .6) S.pull = Math.min(1, S.pull + dt / 3.2); }
    if (p.setup === 'phases') { const m = matchOf(p); S.matched = m.ok ? S.matched + dt : 0; if (m.ok && S.matched > .35) S.snap = p.photo; const q = made(p); S.bit = Math.max(S.bit, q.dark); }
    if (p.setup === 'eclipses') { const v = local(p), E = event(p), r = rateNow(S); if (Math.abs(S.clk - p.clk) > .3) { S.clk = p.clk; S.held = true; } if (S.clk < 110) { S.clk = Math.min(110, S.clk + r * dt); p.clk = Math.round(S.clk * 10) / 10; } if (S.clk > (v.at - E.t) * 1440 + v.full / 120 + .4) S.gone = true; }
    if (p.setup === 'notmonthly') {
      const Y = yearOf(p); if (p.month !== S.mo) { S.mo = p.month; S.fire = 0; }
      const i = clamp(Math.round(p.month), 1, Y.length) - 1; S.fire += dt; if (S.fire > FIRE * .72) S.stamp[i] = 1; if (S.fire > FIRE && p.all && Object.keys(S.stamp).length < Y.length) { p.month = i + 2 > Y.length ? 1 : i + 2; S.mo = p.month; S.fire = 0; }
    }
    if (p.setup === 'tides') {
      if (p.act === 'balls') S.fall = Math.min(3600, S.fall + dt * 400);
      else { S.hr += dt * (p.port === 'sea' ? 1.6 : 1) * (p.spin ? 1 : 0); if (p.port === 'sea') { const a = harbourAt(S); if (Math.abs(wrap(a - 180)) < 8) S.seenFar = true; } }
    }
  }
  const harbourAt = S => mod(60 + S.hr * (360 / 24.84), 360);                     // the harbour's angle from the Moon: once round in a lunar day

  /* ============================================================
     THE STAGE
     ============================================================ */
  const kit = () => window.KITMS, A3 = () => window.A3_8E, UP = [PI / 2, 0, 0], NAR = g => g.w < 640;
  const hdr = (g, more) => ({ avoid: [{ x: 0, y: 0, w: g.w, h: kit().HDR }].concat(more || []) });
  /* what is and what is not to scale, on every picture and at every width */
  function scaleNote(g, text, r) {
    const c = g.ctx, n = NAR(g), fs = n ? 10.5 : 12; r = r || { x: 0, w: g.w }; c.save(); c.font = '600 ' + fs + 'px "IBM Plex Sans",sans-serif'; c.textBaseline = 'middle'; const mw = r.w - 20, words = text.split(' '), rows = ['']; words.forEach(w => { const t = rows[rows.length - 1] ? rows[rows.length - 1] + ' ' + w : w; if (c.measureText(t).width > mw - 16 && rows[rows.length - 1]) rows.push(w); else rows[rows.length - 1] = t; });
    const w = Math.max(...rows.map(t => c.measureText(t).width)) + 16, h = rows.length * (fs + 4) + 7, x = r.x + 10, y = kit().HDR + (n ? 2 : 8); c.fillStyle = 'rgba(9,13,23,.78)'; c.strokeStyle = 'rgba(255,214,140,.40)'; c.lineWidth = 1; c.beginPath(); c.roundRect(x, y, w, h, 6); c.fill(); c.stroke(); c.fillStyle = '#FFDFA6'; rows.forEach((t, i) => c.fillText(t, x + 8, y + 5 + (i + .5) * (fs + 4))); c.restore(); return { x, y, w, h };
  }
  /* the Moon's face as a flat drawing, for the tablet, the strip and the stamps: elong from the Sun, turn = which way its north points */
  function face2D(c, x, y, r, elong, turn, dim) {
    const e = mod(elong, 360), k = Math.cos(e * RAD), right = e < 180; c.save(); c.translate(x, y); c.rotate(turn || 0); c.fillStyle = dim || '#262C39'; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.fillStyle = '#F2EBDA'; c.beginPath(); c.arc(0, 0, r, -PI / 2, PI / 2, !right); c.ellipse(0, 0, Math.abs(k) * r, r, 0, PI / 2, -PI / 2, (k > 0) === right); c.fill();
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = .20; c.fillStyle = '#6E6A62'; [[-.30, -.34, .26], [.18, -.40, .20], [.40, -.10, .17], [-.48, .06, .24], [-.16, .02, .16], [.62, -.30, .10]].forEach(q => { c.beginPath(); c.arc(q[0] * r, q[1] * r, q[2] * r, 0, TAU); c.fill(); }); c.restore();
  }
  const COMPASS = a => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(mod(a, 360) / 45) % 8];

  /* ---------- 1 · the month ---------- */
  function drawCycle(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), P = photos(p), n = shotsOf(S), loc = GARDEN[p.where], done = n >= P.length, cur = P[Math.max(0, n - 1)], BIG = 8, D = 15, nar = NAR(g), sg = p.where === 'la' ? -1 : 1;
    const north = [0, Math.cos(loc.lat * RAD), Math.sin(loc.lat * RAD)];
    const sc = G.scene(S, 'field' + p.where, K => {
      const Q = A3(), hv = Q.heaven(K, { r: 19, half: true }), st = Q.starField(K, { r: 18.4, k: .9 }), ld = K.group({ rot: [0, 0, sg < 0 ? PI : 0] }), fl = Q.field(K, { in: ld, low: true }), M0 = [], T = K.T; st.rotation.order = 'ZYX';
      for (let i = 0; i < 60; i++) { const m = Q.moon(K, { r: Math.tan(.2595 * BIG * RAD) * D, seg: 48, add: 1, order: 3 }); m.visible = false; M0.push(m); }
      const rg = K.group(), rig = Q.camRig(K, { in: rg, at: [.040, .090, .148], s: 1.15 }), dl = Q.dial24(K, { in: rg, at: [-.040, .090, .150], R: .0125 }), sunD = Q.eclipseSun(K, { r: Math.tan(.2665 * BIG * RAD) * D * 1.0 }); sunD.set({ off: [9, 9], k: 1, cover: 0 });
      const edge = K.mesh(new T.CylinderGeometry(17, 16.4, 1.5, 96, 1, true).rotateX(PI / 2), 'soil', { at: [0, 0, -.72], cast: false });
      return (s, gg) => {
        const q = s.p, PP = photos(q), k = shotsOf(s), c = PP[Math.max(0, k - 1)], nr = NAR(gg), up = s.pull; const sd = A3().dir(c.sel, c.saz);
        hv.sun(c.sel, c.saz, 0, c.up ? c.lit * .5 : 0); const d = Q.daylight(K, { el: c.sel, az: c.saz }, { el: c.el, az: c.az }, c.lit, 0); st.bright(clamp((-c.sel - 5) / 8, 0, 1) * .95); fl.lights(d > .25 ? 0 : clamp(1 - d * 4, 0, 1));
        { const a = A.altaz(0, 90, loc.lat, loc.lon, c.j), z = A.altaz(0, 0, loc.lat, loc.lon, c.j), zx = Q.dir(z.alt, z.az), zz = Q.dir(a.alt, a.az), y = cross(zz, zx); st.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(...zx), new T.Vector3(...y), new T.Vector3(...zz))); }
        for (let i = 0; i < 60; i++) { const m = M0[i], w = PP[i]; m.visible = i < k && !!w && w.seen; if (!m.visible) continue; const u = Q.dir(w.el, w.az); m.position.set(u[0] * D, u[1] * D, u[2] * D + .17); Q.face(m, [0, 0, .17], north); const v = Q.dir(w.sel, w.saz); m.sun([v[0] * 5e4, v[1] * 5e4, v[2] * 5e4], 1); m.u.amb.value = c.sel < -6 ? .02 : 0; const age = Math.min(1, (s.ta * rateOf(q) - i) * 1.6), fl0 = i === k - 1 && k < PP.length + 0 ? 1 : .86; m.u.gain.value = fl0 * lerp(1.7, 1, clamp(age, 0, 1)) * (q.flagA - 1 === i || q.flagB - 1 === i ? 1.12 : 1); }
        sunD.visible = c.sel > -1; if (sunD.visible) { sunD.position.set(sd[0] * D, sd[1] * D, sd[2] * D + .17); sunD.lookAt(0, 0, .17); sunD.set({ off: [9, 9], k: 1, cover: 0, low: clamp(1 - c.sel / 12, 0, 1) }); }
        rg.rotation.z = -(s.yaw == null ? loc.look : s.yaw) * RAD; rg.visible = up < .02; rig.position.x = nr ? .021 : .040; dl.position.x = nr ? -.021 : -.040; rig.position.y = dl.position.y = nr ? .088 : .090; dl.set(q.hour); rig.aim(c.el > 0 ? c.el : 20, c.up ? wrap(c.az - (s.yaw == null ? loc.look : s.yaw)) * .8 : 0);
        const full = k >= PP.length, ct = seenOf(PP, k); rig.screen.paint([k, full, q.hour, q.where, q.from].join(), (x, W, H) => {
          const bg = x.createLinearGradient(0, 0, 0, H); if (c.sel > 0) { bg.addColorStop(0, '#2F62A8'); bg.addColorStop(1, '#9CC1E4'); } else if (c.sel > -14) { bg.addColorStop(0, '#23305A'); bg.addColorStop(1, '#8B6A6E'); } else { bg.addColorStop(0, '#070B18'); bg.addColorStop(1, '#151C33'); } x.fillStyle = bg; x.fillRect(0, 0, W, H);
          if (k === 0) { x.fillStyle = '#FFF'; x.font = '700 64px ' + Q.f.SANS; x.textAlign = 'center'; x.fillText('Ready', W / 2, H * .55); return; }
          if (c.seen) { const lim = Math.atan2(Math.cos(c.sel * RAD) * Math.sin(wrap(c.saz - c.az) * RAD), Math.sin(c.sel * RAD) * Math.cos(c.el * RAD) - Math.cos(c.sel * RAD) * Math.sin(c.el * RAD) * Math.cos(wrap(c.saz - c.az) * RAD)); face2D(x, W * .30, H * .44, H * .30, c.grow ? c.elong : 360 - c.elong, lim - PI / 2, c.sel > -2 ? 'rgba(255,255,255,.05)' : '#1C2233'); if (0) x.stroke(); }
          x.fillStyle = '#FFFFFF'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = '700 60px ' + Q.f.SANS; x.fillText(day(c.j, loc.tz), W * .56, H * .28); x.font = '600 44px ' + Q.f.SANS; x.fillText(oc(q.hour), W * .56, H * .40); x.font = '600 42px ' + Q.f.SANS; if (c.seen) { x.fillText(f0(c.lit * 100) + ' % lit', W * .56, H * .55); x.fillText(f0(c.el) + '° high', W * .56, H * .65); } else { x.fillText('No Moon', c.near && c.up ? W * .08 : W * .08, H * .40); x.font = '500 36px ' + Q.f.SANS; x.fillText(c.up ? 'too close' : c.el > 0 ? 'too low' : 'it is below', W * .08, H * .52); x.fillText(c.up ? 'to the Sun' : c.el > 0 ? 'in the trees' : 'the ground', W * .08, H * .61); }
          x.fillStyle = 'rgba(6,10,18,.86)'; x.fillRect(0, H * .76, W, H * .24); x.fillStyle = '#8FE8C0'; x.font = '700 58px ' + Q.f.MONO; x.fillText(full ? 'Moon in ' + ct + ' of ' + PP.length : 'photo ' + k + ' of ' + PP.length, W * .05, H * .92);
        });
      };
    }, { radius: 3.4, env: .3, light: [0, 0, 1] });
    /* the camera: the student's eyes on the field, then (when the run is over) far enough back to see the whole sky */
    const cam = S.cam, want = cur.up ? loc.look + clamp(wrap(cur.az - loc.look), -52, 52) : (S.yaw == null ? loc.look + (cur.az && !done ? 0 : 0) : S.yaw); S.yaw = S.yaw == null ? want : S.yaw + clamp(wrap(want - S.yaw), -1, 1) * Math.min(1, (g.dt || .016) * 60) * .55; if (g.dt == null || S.jump !== n && window.__FX && window.__FX.pin) S.yaw = want; S.jump = n;
    const u = ease(S.pull), key = p.view + p.where; if (S.aimK !== key) { S.aimK = key; S.free = false; } const th = PI / 2 * 1, base = (90 - S.yaw) * RAD + PI, o1 = { theta: base, phi: nar ? -.20 : -.235, dist: .02, fov: nar ? 1.12 : 1.16, tz: .17 }, o2 = { theta: (90 - loc.look) * RAD + PI + .30, phi: .36, dist: nar ? 46 : 38, fov: .86, tz: nar ? 4.4 : 5.2 };
    if (S.last && (Math.abs(cam.theta - S.last[0]) > 1e-4 || Math.abs(cam.phi - S.last[1]) > 1e-4) && S.last[2] === key) S.free = true; if (u > 0 && u < 1) S.free = false;
    if (!S.free) { let dth = mod(o2.theta - o1.theta + PI, TAU) - PI; cam.theta = o1.theta + dth * u; cam.phi = lerp(o1.phi, o2.phi, u); } cam.dist = u <= 0 ? .02 : u < 1 ? .02 * Math.pow(o2.dist / .02, Math.pow(u, .45)) : S.free ? cam.dist : (cam.dist > 1 && S.zoomed ? cam.dist : o2.dist); cam.fov = lerp(o1.fov, o2.fov, u); cam.target = [0, 0, lerp(.17, o2.tz, u)]; cam.minDist = u >= 1 ? 8 : .02; cam.maxDist = u >= 1 ? 60 : .02; if (u >= 1) S.zoomed = true; else S.zoomed = false; cam.home = { theta: cam.theta, phi: cam.phi, dist: cam.dist }; S.last = [cam.theta, cam.phi, key];
    G.draw(g, S, sc, { bg: '#0A0E18' });
    const nt = scaleNote(g, 'The Moon is drawn 8 times too wide. Its path across the sky is true.'), lab = [], at = (el, az, r) => A3().dir(el, az).map((v, i) => v * (r || D) + (i === 2 ? .17 : 0));
    if (u < .02) { const y = -S.yaw * RAD, rot = (x, yy, z) => [x * Math.cos(y) - yy * Math.sin(y), x * Math.sin(y) + yy * Math.cos(y), z], R = .0125, a = PI + p.hour / 24 * TAU, dx = nar ? -.021 : -.040, dy = nar ? .088 : .090; const tip = rot(dx + Math.sin(a) * R * .80, dy - .0015, .150 + Math.cos(a) * R * .80); S._dial = rot(dx, dy, .150); G.handle(g, S, tip, 'hour'); }
    else { S._dial = null; }
    [['N', 0], ['E', 90], ['S', 180], ['W', 270]].forEach(([t, a]) => { if (u > .9) lab.push({ at: at(.5, a, 16.4), text: ({ N: 'north', E: 'east', S: 'south', W: 'west' })[t], side: 'b' }); });
    if (u > .9) { const q = P.filter(w => w.seen); if (q.length) { const a = q[0], b = q[q.length - 1]; lab.push({ at: at(a.el, a.az), text: day(a.j, loc.tz) + ', ' + f0(a.lit * 100) + ' % lit', r: 16 }); if (b !== a) lab.push({ at: at(b.el, b.az), text: day(b.j, loc.tz) + ', ' + f0(b.lit * 100) + ' % lit', r: 16 }); } }
    else if (n && cur.seen) lab.push({ at: at(cur.el, cur.az), text: cur.name[0].toUpperCase() + cur.name.slice(1) + (cur.name.includes('Moon') ? '' : ' Moon'), sub: 'in the ' + COMPASS(cur.az), r: 26, side: 't' }); const F = flags(p); if (u > .9 && done && !nar) [[F.a, 'first flag'], [F.b, 'second flag']].forEach(([q, t]) => { if (q.seen && q !== P.filter(w => w.seen)[0]) lab.push({ at: at(q.el, q.az), text: t, r: 16, colour: '#FFC94D' }); });
    G.labels(g, S, lab, hdr(g, [nt]));
    const T = oc(p.hour), ct = seenOf(P, n); K0.header(g, n === 0 ? 'The camera is ready: one photo a day, always at ' + T : done ? P.length + ' photos at ' + T + ': the Moon is in ' + ct + ' of them' : 'Photo ' + n + ', ' + day(cur.j, loc.tz) + ' at ' + T + ': ' + (cur.seen ? (cur.name === 'new' ? 'a new Moon' : /^half|^more/.test(cur.name) ? 'the Moon is ' + cur.name : cur.name === 'full' ? 'a full Moon' : 'a ' + cur.name) + ', ' + f0(cur.el) + '° up in the ' + COMPASS(cur.az) : 'no Moon, ' + (cur.up ? 'it is too close to the Sun' : cur.el > 0 ? 'it is down among the trees' : 'it is below the ground')), loc.name + ' · each Moon stays where it was photographed · turn the gold ring to change the hour');
  }

  /* ---------- 2 · phases ---------- */
  const U2 = .12;                                                                     // scene units for one Earth radius
  const split = g => NAR(g) ? { a: { x: 0, y: 0, w: g.w, h: Math.round(g.h * .60) }, b: { x: 8, y: Math.round(g.h * .60) + 4, w: g.w - 16, h: g.h - Math.round(g.h * .60) - 32 } } : { a: { x: 0, y: 0, w: Math.round(g.w * .62), h: g.h }, b: { x: Math.round(g.w * .62) + 6, y: kit().HDR + 8, w: g.w - Math.round(g.w * .62) - 16, h: g.h - kit().HDR - 48 } };
  function frameBox(g, r, title, col) { const c = g.ctx; c.save(); c.strokeStyle = col || 'rgba(150,170,210,.45)'; c.lineWidth = 1.5; c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 8); c.stroke(); if (title) { c.font = '700 ' + (NAR(g) ? 10.5 : 12) + 'px "IBM Plex Sans",sans-serif'; const w = c.measureText(title).width + 14; c.fillStyle = 'rgba(9,13,23,.86)'; c.beginPath(); c.roundRect(r.x + 6, r.y + 6, w, NAR(g) ? 18 : 21, 5); c.fill(); c.fillStyle = '#DCE6FA'; c.textBaseline = 'middle'; c.fillText(title, r.x + 13, r.y + (NAR(g) ? 15.5 : 17)); } c.restore(); }
  /* a small lit readout in the look of an instrument's display */
  function lcd(g, x, y, w, h, label, value, col) { const c = g.ctx; c.save(); c.fillStyle = '#0A1512'; c.strokeStyle = '#39465A'; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, w, h, 5); c.fill(); c.stroke(); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#9FB2C8'; c.font = '600 ' + (h < 40 ? 9.5 : 11) + 'px "IBM Plex Sans",sans-serif'; c.fillText(label, x + w / 2, y + (h < 40 ? 12 : 16)); let fs = h < 40 ? 15 : 22; do { c.font = '700 ' + fs + 'px "IBM Plex Mono",monospace'; } while (c.measureText(value).width > w - 10 && --fs > 9); c.fillStyle = col || '#8FE8C0'; c.fillText(value, x + w / 2, y + h - (h < 40 ? 6 : 10)); c.restore(); }
  function inWindow(S, g, sc, r, cam) { const c = g.ctx; c.save(); c.beginPath(); c.roundRect(r.x, r.y, r.w, r.h, 8); c.clip(); window.GL3.draw(g, S, sc, { rect: r, cam, bg: '#05070D' }); c.restore(); }
  const side = (S, k, o) => { S.side = S.side || {}; return S.side[k] || (S.side[k] = L.Camera(o)); };
  /* the Sun's direction as someone on Earth sees it when they face the Moon: right, away, up */
  const facing = m => { const f = unit(m), r = unit(cross(f, [0, 0, 1])), u = cross(r, f), s = unit([-SUND - m[0], -m[1], -m[2]]); return [dot(s, r), dot(s, f), dot(s, u)]; };
  function moonScene(S, name) {
    return window.GL3.scene(S, name, K => { const Q = A3(), st = Q.starField(K, { r: 30, k: .55, band: .6 }); st.rotation.set(1.1, .2, .7); const m = Q.moon(K, { r: 1 }), F = K.group(); m.rotation.z = -PI / 2; m.u.amb.value = .008;
      return s => { const q = s._face, d = facing(q); m.sun(d.map(v => v * SUND / MR), SUNR / MR); const e = -len(q) / MR; m.shade(0, [0, e, 0], 1 / MR, [.36, .105, .035]); m.u.earthlit.value.set(.30, .36, .46); m.u.el.value = 0; }; }, { env: .03, radius: 2 });
  }
  function drawPhases(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), Q = made(p), R = split(g), nar = NAR(g), k = U2, M = matchOf(p), pos = Q.m.map(v => v * k), far = moonAt(180, p.height).map(v => v * k);
    const sc = G.scene(S, 'space2', K => {
      const X = A3(); X.space(K, { r: 30 }); const e = X.earth(K, { r: k }), m = X.moon(K, { r: MR * k, seg: 64 }), ax = K.group(), lev = K.track(181, '#5C6E93'), tip = K.track(181, '#E8C67A'), post = K.track(2, '#E8C67A'), cn = X.shadowCone(K, { umbra: '#8792AC', ua: .40, pen: '#6F7B97', pa: .10 }); e.rotation.x = 23.4 * RAD; e.u.amb.value = .02; e.sun([-SUND * k, 0, 0], SUNR * k);
      lev.set(Array.from({ length: 181 }, (_, i) => [Math.cos(i / 90 * PI) * PZ * k, Math.sin(i / 90 * PI) * PZ * k, 0])); const sunL = []; for (let i = 0; i < 7; i++) { const a = K.arrow('#FFD37A', .0055); const y = -1.5 + i * .5; a.set([-2.75, y, 0], [-2.35, y, 0]); sunL.push(a); }
      const you = K.sphere(.011, 'glow', { in: K.root, m: { color: '#FF6B5E' } });
      return s => { const q = s.p, w = made(q), a = w.m.map(v => v * k); m.position.set(a[0], a[1], a[2]); A3().face(m, [0, 0, 0], [0, 0, 1]); m.sun([-SUND * k, 0, 0], SUNR * k); m.shade(0, [0, 0, 0], k, [.36, .105, .035]); tip.set(Array.from({ length: 181 }, (_, i) => moonAt(i * 2, q.height).map(v => v * k))); post.set([[a[0], a[1], 0], a]); cn.visible = !!q.cone; const L0 = PZ * k * 1.25; cn.set([0, 0, 0], [1, 0, 0], k, A.C.R_EQ / ((A.C.R_SUN - A.C.R_EQ) / A.C.AU) / RE * k, L0, (SUNR + 1) / SUND); const u = unit(w.m); you.position.set(u[0] * k, u[1] * k, u[2] * k); e.rotation.set(23.4 * RAD, 0, 0); e.ball.rotation.z = s.ta * .02; };
    }, { env: .05, radius: 2.4, frame: nar ? [[-2.0, -1.9, -.05], [2.0, 1.9, .2]] : [[-2.6, -1.85, -.1], [2.15, 1.85, .3]], view: { theta: -PI / 2, phi: .66 } });
    G.draw(g, S, sc, { rect: R.a, bg: '#05070D' }); const main = S._gl3;
    const nt = scaleNote(g, 'The Moon is drawn 4 times too close. Sizes are true.', R.a);
    /* the lens that rides with the Moon */
    const c0 = G.at(S, pos), lr = nar ? 26 : 44, dir = unit([c0.x - (R.a.x + R.a.w / 2), c0.y - (R.a.y + R.a.h * .55), 0]), lx = clamp(c0.x + dir[0] * lr * 1.9, R.a.x + lr + 6, R.a.x + R.a.w - lr - 6), ly = clamp(c0.y + dir[1] * lr * 1.9, K0.HDR + (nar ? 24 : 40) + lr, R.a.y + R.a.h - lr - 34), dx = lx - c0.x, dy = ly - c0.y, dd = Math.hypot(dx, dy) || 1;
    { const cm = side(S, 'lens', { theta: 0, phi: 0, dist: 1, fov: .62, target: [0, 0, 0] }); cm.theta = S.cam.theta; cm.phi = S.cam.phi; cm.target = pos; cm.dist = MR * k * 3.65; const c = g.ctx; c.save(); c.strokeStyle = 'rgba(200,214,240,.55)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(c0.x + dx / dd * 6, c0.y + dy / dd * 6); c.lineTo(lx - dx / dd * lr, ly - dy / dd * lr); c.stroke(); c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.clip(); G.draw(g, S, sc, { rect: { x: lx - lr, y: ly - lr, w: lr * 2, h: lr * 2 }, cam: cm, bg: '#05070D' }); c.restore(); c.save(); c.strokeStyle = '#B9C6E2'; c.lineWidth = 2.5; c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.stroke(); c.restore(); }
    S._gl3 = main; S._drag2 = { k, z: pos[2] };
    const up = [pos[0], pos[1], pos[2] + .0]; G.handle(g, S, pos, 'place', { r: nar ? 14 : 15 }); const ph = [far[0], far[1], far[2]]; G.handle(g, S, ph, 'height', { r: 10 });
    G.labels(g, S, [{ at: [-2.35, .5, 0], text: 'sunlight', side: 'b', colour: '#FFD37A' }, { at: [0, 0, k * .9], text: 'Earth', side: 't', r: 6 }, p.cone ? { at: [PZ * k * 1.12, 0, 0], text: 'Earth’s shadow', side: 'b', r: 10 } : null, { at: ph, text: f1(p.height) + '° above the level', side: 't', r: 6, colour: '#E8C67A' }, nar ? null : { at: moonAt(62, p.height).map(v => v * k), text: 'the Moon’s path', side: 'b' }], { rect: R.a, avoid: [{ x: 0, y: 0, w: g.w, h: K0.HDR }, nt, { x: lx - lr - 3, y: ly - lr - 3, w: lr * 2 + 6, h: lr * 2 + 6 }, { x: R.b.x, y: R.b.y, w: R.b.w, h: R.b.h }] });
    /* the right side: the photograph pinned up, and the live window */
    const b = R.b, lh = nar ? 38 : 50, half = nar ? { p: { x: b.x, y: b.y, w: b.w * .38, h: b.h }, v: { x: b.x + b.w * .38 + 6, y: b.y, w: b.w * .62 - 6, h: b.h } } : { p: { x: b.x, y: b.y, w: b.w, h: b.h * .34 }, v: { x: b.x, y: b.y + b.h * .34 + 8, w: b.w, h: b.h * .66 - 8 } }, cm = side(S, 'face', { theta: -PI / 2, phi: 0, dist: 3.9, fov: .62, target: [0, 0, 0] });
    { const c = g.ctx, r = half.p, s = Math.min(r.w - 24, r.h - (nar ? 46 : 40)), x = r.x + (r.w - s) / 2, y = r.y + (nar ? 26 : 10); c.save(); c.fillStyle = '#F4EFE2'; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 12; c.shadowOffsetY = 3; const pw = nar ? r.w - 8 : s + 20, px = r.x + (r.w - pw) / 2; c.beginPath(); c.roundRect(px, r.y + 2, pw, r.h - 6, 4); c.fill(); c.shadowBlur = 0; c.shadowOffsetY = 0; c.fillStyle = '#C0392B'; c.beginPath(); c.arc(r.x + r.w / 2, r.y + 7, 4.5, 0, TAU); c.fill(); c.restore(); S._face = moonAt(PHOTO[p.photo].e, 5); inWindow(S, g, moonScene(S, 'faceA'), { x, y, w: s, h: s }, cm); c.save(); c.fillStyle = '#2A2F38'; c.textAlign = 'center'; c.textBaseline = 'middle'; let fs = nar ? 10.5 : 13; const t = 'Your photo: ' + f0(M.target * 100) + ' % lit'; do { c.font = '700 ' + fs + 'px "IBM Plex Sans",sans-serif'; } while (c.measureText(t).width > pw - 8 && --fs > 8); c.fillText(t, r.x + r.w / 2, y + s + (r.y + r.h - 4 - y - s) / 2); c.restore(); }
    const v = half.v, vw = { x: v.x, y: v.y, w: v.w, h: v.h - lh - 6 }; S._face = Q.m;
    if (p.win === 'moon') inWindow(S, g, earthrise(S), vw, side(S, 'rise', { theta: -PI / 2 + .0, phi: -.10, dist: 3, fov: .80, target: [0, 0, .75] })); else { cm.dist = 4.1; inWindow(S, g, moonScene(S, 'faceB'), vw, cm); }
    const ok = M.ok, bitten = Q.dark > .003; frameBox(g, vw, p.win === 'moon' ? 'Standing on the Moon, looking at Earth' : 'The Moon from your garden', ok ? '#5FE0A0' : null); S._gl3 = main; const lw = (v.w - 6) / 2, ly2 = v.y + v.h - lh;
    lcd(g, v.x, ly2, lw, lh, p.win === 'moon' ? 'EARTH, SHARE LIT' : 'MOON, SHARE LIT', p.win === 'moon' ? f0((1 - Q.lit) * 100) + ' %' : bitten ? 'in shadow' : f0(Q.lit * 100) + ' %', bitten && p.win !== 'moon' ? '#FF9B7A' : null); lcd(g, v.x + lw + 6, ly2, lw, lh, ok ? 'MATCH' : 'NO MATCH YET', f0(mod(p.place, 360)) + '° round', ok ? '#5FE0A0' : '#FFC26B');
    K0.header(g, headPhase(S), 'drag the Moon round the Earth · the small ring raises and lowers its path');
  }
  const FRAC = e => { e = mod(e, 360); return e < 22 || e > 338 ? 'on the Sun’s side' : Math.abs(e - 180) < 22 ? 'on the far side from the Sun' : Math.abs(e - 90) < 22 || Math.abs(e - 270) < 22 ? 'a quarter of the way round from the Sun' : e < 90 || e > 270 ? 'near the Sun’s side' : 'past the quarter, toward the far side'; };
  function headPhase(S) { const p = S.p, Q = made(p), M = matchOf(p); if (Q.dark >= .999) return 'All of the Moon is in Earth’s full shadow: dark copper red, not a phase'; if (Q.dark > .003) return 'Earth’s shadow takes a round bite out of a full Moon. That is no phase'; if (M.ok) return 'It matches: the Moon is ' + FRAC(p.place) + ', and ' + f0(Q.lit * 100) + ' % of its face is lit'; return 'The Moon is ' + FRAC(p.place) + ': you see ' + f0(Q.lit * 100) + ' % of its face lit'; }
  function earthrise(S) {
    return window.GL3.scene(S, 'rise', K => { const Q = A3(), st = Q.starField(K, { r: 30, k: .8 }); st.rotation.set(.4, .9, .2); const e = Q.earth(K, { r: .62, at: [0, 9, 3.0], seg: 96 }), tl = K.group({ in: K.root }); Q.moonland(K, { at: [0, 2.5, -.62] }); e.u.amb.value = .012;
      return s => { const d = facing(s._face), v = [-d[0], -d[1], d[2]]; e.sun([v[0] * SUND * .62, v[1] * SUND * .62 + 9, v[2] * SUND * .62], SUNR * .62); e.rotation.set(23.4 * RAD, 0, 0); e.ball.rotation.z = 1.9 + s.ta * .05; const L1 = [v[0], v[1], Math.max(.16, Math.abs(v[0]) * .22 + .14)], q = unit(L1); K.sc.sun.position.set(q[0] * 24, q[1] * 24, q[2] * 24); K.sc.sun.intensity = 3.2; K.sc.scene.environmentIntensity = .05; }; }, { env: .05, radius: 6, rim: 0 });
  }
  const DRAW = { cycle: drawCycle, phases: drawPhases };
  L.register({ id: 'g8e-orrery', grade: 8, unit: '8E', topics: ['E1'], subject: 'earth', chapter: 'Space Systems and Deep Time', name: 'The Earth–Moon–Sun Orrery', exams: ['NGSS MS-ESS1-1', 'CAST'], is3D: true, autoplay: true, bloom: false, params: preset({}), presets: [], controls: [{ group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'E', restructure: true, options: [{ value: 'cycle', label: 'c' }, { value: 'phases', label: 'p' }] }] }], setup, step, drawStage(S, g) { whole(S); DRAW[S.p.setup](S, g); }, onDrag() {}, plots: [], readouts: () => [], equation: () => '', problems: [], walkthrough: [], quiz: [], notes: '' });
})(window.InsightLab);
