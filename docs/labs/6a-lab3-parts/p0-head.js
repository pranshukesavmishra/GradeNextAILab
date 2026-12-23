/* ============================================================
   GRADE 6 · UNIT A · SYSTEMS AND SUBSYSTEMS
   6A-3  Earth's Four Spheres — Rock, Water, Air and Life
   (A4 Earth's subsystems)

   Five experiments on one planet, each with something left alone beside
   what the student changes:
     geo    — a seismometer on a rail round the globe: which waves come through? (A4.1)
     hydro  — two waters lifted off the Earth and rolled into balls (A4.2)
     atmo   — two weather balloons, one filled by the student (A4.3)
     bio    — a dome with a new climate beside a dome left alone (A4.4)
     links  — 71 black cubes of carbon, and a lid on the sea (A4.5, A4.6)
   The model comes first and never touches the page (the tests run it in a bare
   VM); the drawing uses GL3 and the apparatus of a3-g6a.js.
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;
