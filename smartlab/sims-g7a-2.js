/* ============================================================
   GRADE 7 · UNIT A · ATOMS AND THE STRUCTURE OF MATTER
   7A-2  Inside the Atom
   (A2.1 Protons, neutrons and electrons; A2.2 Atomic number defines the
    element; A2.3 Mass number and isotopes; A2.4 Building the model — early
    evidence; A2.5 Building the model — from shells to a cloud; A2.6 Why the
    model kept changing)

   Nobody can look into an atom. Seven rooms, each with one way to find out:
     particles — pull a helium atom apart on a balance. Take both electrons
                 and the atom is gone from sight; its mass is not.
     number    — one piece in or out of a mercury atom. Only a proton makes
                 it another element: 79 protons are gold.
     isotopes  — a mass spectrometer with its lid off sorts neon atoms, all
                 with 10 protons, into three kinds.
     early     — fire at gold foil and swing the screen round it (Geiger and
                 Marsden, 1909). Aim at one atom, or ride a bullet through it.
     lamp      — hydrogen's pink light is four thin lines: the electron can
                 stand only on certain steps.
     cloud     — catch the one electron of hydrogen 5,000 times.
     changing  — five models, four tests, and the student's own stamp.
   The model (M) computes everything and draws nothing; it and the
   registration load without a page (the tests run them in a bare VM).
   ============================================================ */
(function (L) {
  'use strict';
  const { clamp, TAU, Camera } = L;


  /* ============================================================
     THE MODEL — no drawing, no page, no clock, no unseeded chance. SI inside unless the name says otherwise
     (_fm, _nm, _cm, _u, _eV, _MeV, _um). Z = protons, N = neutrons.
     "estimate" = no published number opened for it; do not quote it to a student as a fact.
     Opened and read for this file: IAEA LiveChart ground-state table (masses AME2020, half-lives and decays ENSDF, isotope shares, nuclear charge
     radii Angeli & Marinova 2013); NIST Handbook of Basic Atomic Spectroscopic Data (H, He, Ne, Hg lines); Geiger & Marsden 1909 and 1913;
     Rutherford 1911; SCHOTT F2 glass (refractiveindex.info); CERN/ALICE news May 2025; abstract of Sherr, Bainbridge & Anderson 1941.
     Quoted from memory (standard; check before printing one as a citation): CODATA 2018 constants, NIST ionisation energies, hydrogen
     transition rates (Wiese & Fuhr 2009), Fraunhofer lines, CRC densities and atom sizes, Molière's screening function.
     ============================================================ */
  const M = (() => {
  var M = {};
  const TAU = 2 * Math.PI, DEG = Math.PI / 180, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  /* CODATA 2018 */
  const QE = 1.602176634e-19, ME = 9.1093837015e-31, U = 1.66053906660e-27, C = 299792458, NA = 6.02214076e23, A0 = 5.29177210903e-11, RINF = 10973731.568160, G0 = 9.80665;
  const MU = { p: 1.007276466621, n: 1.00866491595, e: 5.48579909065e-4 };   // mass units (u)
  const KE = 1.43996448;                                          // e²/4πε₀ in MeV·fm (= eV·nm)
  Object.assign(M, { QE, ME, U, C, NA, A0, MU, KE });

  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gauss(r) { let u = 0; while (u < 1e-12) u = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * r()); }
  function poisson(r, m) { if (m > 60) return Math.max(0, Math.round(m + Math.sqrt(m) * gauss(r))); let k = 0, p = Math.exp(-m), s = p, u = r(); while (u > s && k < 400) { k++; p *= m / k; s += p; } return k; }
  M.rng = rng; M.gauss = gauss; M.poisson = poisson;

  /* ============================================================
     THE NUCLEI — every known one for Z = 1–20 and 74–82; copper and silver: the stable ones.
     IAEA LiveChart of Nuclides, ground states, extracted from ENSDF / AME2020 (nds.iaea.org, API v1). Entry: neutrons, mass of the
     neutral ATOM in u, then 's' + share in % for a stable one, or half-life in seconds + what it does + share if found in nature:
     b β⁻ (a neutron becomes a proton) · e electron taken in or β⁺ (a proton becomes a neutron) · a throws out a helium nucleus ·
     p, n, P, M throws out 1 proton, 1 neutron, 2 protons, 2 neutrons · B, E double beta · ? not known. Half-life 0 = not measured.
     ============================================================ */
  const NUC = {
    1: '0 1.00783 s99.9855,1 2.01410 s0.0145,2 3.01605 3.89e8b,3 4.02643 0n,4 5.03531 8.61e-23M,5 6.04496 2.94e-22?,6 7.05275 5.07e-21?',
    2: '1 3.01603 s0.0002,2 4.00260 s99.9998,3 5.01206 7.04e-22n,4 6.01889 0.807b,5 7.02799 3.04e-21n,6 8.03393 0.119b,7 9.04395 0n,8 10.05282 1.52e-21n',
    3: '1 4.02719 0p,2 5.01254 3.71e-22p,3 6.01512 s4.85,4 7.01600 s95.15,5 8.02249 0.84b,6 9.02679 0.178b,7 10.03548 0n,8 11.04372 0.00875b,9 12.05261 0n',
    4: '2 6.01973 4.96e-21a,3 7.01693 4.6e6e,4 8.00531 8.19e-17a,5 9.01218 s100,6 10.01353 4.77e13b,7 11.02166 13.8b,8 12.02692 0.0215b,9 13.03613 2.7e-21n,10 14.04289 0.00435b,11 15.05349 7.87e-22n,12 16.06167 5.7e-22n',
    5: '2 7.02971 5.7e-22p,3 8.02461 0.77e,4 9.01333 8.45e-19p,5 10.01294 s19.65,6 11.00931 s80.35,7 12.01435 0.0202b,8 13.01778 0.0173b,9 14.02540 0.0125b,10 15.03109 0.00993b,11 16.03984 4.56e-21n,12 17.04693 0.00508b,13 18.05560 0n,14 19.06417 0.00292b,15 20.07451 9.12e-22n,16 21.08415 7.6e-22M',
    6: '2 8.03764 3.51e-21P,3 9.03104 0.127e,4 10.01685 19.3e,5 11.01143 1.22e3e,6 12.00000 s98.94,7 13.00335 s1.06,8 14.00324 1.8e11b,9 15.01060 2.45b,10 16.01470 0.747b,11 17.02258 0.193b,12 18.02675 0.092b,13 19.03480 0.0463b,14 20.04026 0.0163b,16 22.05755 0.0061b',
    7: '3 10.04165 1.82e-22p,4 11.02616 5.5e-22p,5 12.01861 0.011e,6 13.00574 598e,7 14.00307 s99.6205,8 15.00011 s0.3795,9 16.00610 7.13b,10 17.00845 4.17b,11 18.01408 0.619b,12 19.01702 0.336b,13 20.02337 0.134b,14 21.02709 0.084b,15 22.03410 0.023b,16 23.03942 0.0141b,17 24.05039 5.2e-8n',
    8: '3 11.05125 3.51e-22P,4 12.03437 6.34e-21P,5 13.02482 0.00858e,6 14.00860 70.6e,7 15.00307 122e,8 15.99491 s99.757,9 16.99913 s0.03835,10 17.99916 s0.2045,11 19.00358 26.9b,12 20.00408 13.5b,13 21.00865 3.42b,14 22.00997 2.25b,15 23.01570 0.097b,16 24.01986 0.072b,17 25.02934 0n,18 26.03721 4.5e-12M',
    9: '4 13.04512 4.52e-22?,5 14.03432 5.01e-22?,6 15.01779 6.91e-22p,7 16.01146 1.14e-20p,8 17.00210 64.5e,9 18.00094 6.59e3e,10 18.99840 s100,11 19.99998 11.1b,12 20.99995 4.16b,13 22.00300 4.23b,14 23.00353 2.23b,15 24.00810 0.382b,16 25.01217 0.08b,17 26.02005 0.0082b,18 27.02698 0.005b,19 28.03586 4.6e-20n,20 29.04310 0.0025b,21 30.05256 0n,22 31.06102 0b',
    10: '5 15.04317 7.73e-22P,6 16.02575 5.7e-21P,7 17.01771 0.109e,8 18.00571 1.67e,9 19.00188 17.2e,10 19.99244 s90.48,11 20.99385 s0.27,12 21.99139 s9.25,13 22.99447 37.2b,14 23.99361 203b,15 24.99781 0.602b,16 26.00052 0.197b,17 27.00757 0.0315b,18 28.01213 0.02b,19 29.01975 0.015b,20 30.02499 0.0073b,21 31.03347 0.0034b,22 32.03972 0.0035b,23 33.04952 1.8e-7n,24 34.05673 6e-8b',
    11: '6 17.03727 0?,7 18.02688 2.28e-21p,8 19.01388 1.14e-20p,9 20.00735 0.448e,10 20.99765 22.5e,11 21.99444 8.21e7e,12 22.98977 s100,13 23.99096 5.38e4b,14 24.98995 59.1b,15 25.99263 1.07b,16 26.99408 0.301b,17 27.99894 0.0305b,18 29.00288 0.0441b,19 30.00910 0.048b,20 31.01315 0.017b,21 32.02001 0.0132b,22 33.02553 0.008b,23 34.03401 0.0055b,24 35.04061 0.0018b,25 36.04928 1.8e-7n,26 37.05704 6e-8b',
    12: '7 19.03418 4e-12P,8 20.01876 0.0904e,9 21.01171 0.122e,10 21.99957 3.88e,11 22.99412 11.3e,12 23.98504 s78.965,13 24.98584 s10.011,14 25.98259 s11.025,15 26.98434 567b,16 27.98388 7.53e4b,17 28.98861 1.3b,18 29.99047 0.335b,19 30.99665 0.27b,20 31.99911 0.086b,21 33.00533 0.0905b,22 34.00894 0.02b,23 35.01679 0.0113b,24 36.02188 0.0076b,25 37.03029 0.008n,26 38.03658 0b,27 39.04592 1.8e-7n,28 40.05319 0b',
    13: '8 21.02908 3.5e-8p,9 22.01954 0.0911e,10 23.00724 0.446e,11 23.99995 2.05e,12 24.99043 7.18e,13 25.98689 2.26e13e,14 26.98154 s100,15 27.98191 135b,16 28.98045 394b,17 29.98297 3.62b,18 30.98395 0.644b,19 31.98808 0.033b,20 32.99088 0.0417b,21 33.99678 0.0563b,22 34.99976 0.0383b,23 36.00639 0.09b,24 37.01053 0.0107b,25 38.01768 0.009b,26 39.02307 0.0076b,27 40.03094 2.6e-7b,28 41.03713 0b,29 42.04508 1.7e-7b,30 43.05182 1.7e-7b',
    14: '8 22.03611 0.029e,9 23.02571 0.0423e,10 24.01154 0.141e,11 25.00411 0.22e,12 25.99233 2.25e,13 26.98670 4.15e,14 27.97693 s92.2545,15 28.97649 s4.672,16 29.97377 s3.0735,17 30.97536 9.43e3b,18 31.97415 4.95e9b,19 32.97798 6.11b,20 33.97854 2.77b,21 34.98455 0.78b,22 35.98665 0.45b,23 36.99295 0.09b,24 37.99552 0.063b,25 39.00249 0.0475b,26 40.00608 0.033b,27 41.01417 0.02b,28 42.01808 0.0125b,29 43.02612 6e-8b,30 44.03147 3.6e-7b',
    15: '10 25.02167 3e-8p,11 26.01178 0.0437e,12 26.99929 0.26e,13 27.99233 0.27e,14 28.98180 4.14e,15 29.97831 150e,16 30.97376 s100,17 31.97391 1.23e6b,18 32.97173 2.19e6b,19 33.97365 12.4b,20 34.97331 47.3b,21 35.97826 5.6b,22 36.97961 2.31b,23 37.98430 0.64b,24 38.98629 0.28b,25 39.99126 0.15b,26 40.99465 0.101b,27 42.00117 0.0485b,28 43.00541 0.0365b,29 44.01193 0.0185b,30 45.01713 2e-7b,31 46.02452 0b',
    16: '10 26.02972 7.9e-8p,11 27.01878 0.0155e,12 28.00437 0.125e,13 28.99668 0.188e,14 29.98491 1.18e,15 30.97956 2.55e,16 31.97207 s94.850,17 32.97146 s0.763,18 33.96787 s4.365,19 34.96903 7.55e6b,20 35.96708 s0.0158,21 36.97113 303b,22 37.97116 1.02e4b,23 38.97513 11.5b,24 39.97548 8.8b,25 40.97959 1.99b,26 41.98107 1.02b,27 42.98691 0.265b,28 43.99012 0.1b,29 44.99641 0.068b,30 46.00069 0.05b,32 48.01330 0b',
    17: '12 29.01505 2e-8p,13 30.00502 3e-8p,14 30.99245 0.19e,15 31.98568 0.298e,16 32.97745 2.51e,17 33.97376 1.53e,18 34.96885 s75.80,19 35.96831 9.51e12b,20 36.96590 s24.20,21 37.96801 2.23e3b,22 38.96801 3.37e3b,23 39.97042 81b,24 40.97068 38.4b,25 41.97334 6.8b,26 42.97406 3.13b,27 43.97801 0.56b,28 44.98039 0.413b,29 45.98525 0.232b,30 46.98971 0.101b,31 47.99540 0b,32 49.00079 1.7e-7b,33 50.00827 0b,34 51.01534 0b,35 52.02400 0b',
    18: '12 30.02369 1e-11P,13 31.01216 0.015e,14 31.99764 0.098e,15 32.98993 0.173e,16 33.98027 0.844e,17 34.97526 1.78e,18 35.96755 s0.3336,19 36.96678 3.02e6e,20 37.96273 s0.0629,21 38.96431 8.46e9b,22 39.96238 s99.6035,23 40.96450 6.58e3b,24 41.96305 1.04e9b,25 42.96564 322b,26 43.96492 712b,27 44.96804 21.5b,28 45.96804 8.4b,29 46.97277 1.23b,30 47.97600 0.416b,31 48.98168 0.17b,32 49.98580 0.106b,33 50.99303 0b,34 51.99852 0b,35 53.00729 6.2e-7b',
    19: '12 31.03678 1e-11p,14 33.00809 2.5e-8p,15 33.99869 2.5e-8p,16 34.98801 0.178e,17 35.98130 0.341e,18 36.97338 1.23e,19 37.96908 459e,20 38.96371 s93.2581,21 39.96400 3.94e16b0.0117,22 40.96183 s6.7302,23 41.96240 4.45e4b,24 42.96073 8.03e4b,25 43.96159 1.33e3b,26 44.96069 1.07e3b,27 45.96198 105b,28 46.96166 17.5b,29 47.96534 6.8b,30 48.96821 1.26b,31 49.97238 0.472b,32 50.97583 0.365b,33 51.98160 0.11b,34 52.98680 0.03b,35 53.99447 0.01b,36 55.00050 0b,37 56.00857 0b',
    20: '14 34.01599 3.5e-8p,15 35.00557 0.0257e,16 35.99307 0.101e,17 36.98590 0.181e,18 37.97632 0.444e,19 38.97071 0.86e,20 39.96259 s96.941,21 40.96228 3.14e12e,22 41.95862 s0.647,23 42.95877 s0.135,24 43.95548 s2.086,25 44.95619 1.4e7b,26 45.95369 s0.004,27 46.95454 3.92e5b,28 47.95252 9.15e26B0.187,29 48.95566 523b,30 49.95750 13.4b,31 50.96100 10b,32 51.96321 4.6b,33 52.96845 0.461b,34 53.97299 0.107b,35 54.97998 0.022b,36 55.98550 0.011b,37 56.99296 6.2e-7b,38 57.99836 6.2e-7b',
    29: '34 62.92960 s69.15,36 64.92779 s30.85',
    47: '60 106.9051 s51.839,62 108.9048 s48.161',
    74: '83 156.9789 0.275e,84 157.9746 0.00125a,85 158.9727 0.0073a,86 159.9685 0.091a,87 160.9672 0.409a,88 161.9635 1.19e,89 162.9625 2.67e,90 163.9590 6.3e,91 164.9583 5.1e,92 165.9550 19.2e,93 166.9548 19.9e,94 167.9518 50.9e,95 168.9518 74e,96 169.9492 145e,97 170.9495 143e,98 171.9473 396e,99 172.9477 456e,100 173.9461 1.99e3e,101 174.9467 2.11e3e,102 175.9456 9e3e,103 176.9466 7.94e3e,104 177.9459 1.87e6e,105 178.9471 2.22e3e,106 179.9467 5.68e25a0.12,107 180.9482 1.05e7e,108 181.9482 s26.50,109 182.9502 2.11e28a14.31,110 183.9509 s30.64,111 184.9534 6.49e6b,112 185.9544 s28.43,113 186.9572 8.57e4b,114 187.9585 6.03e6b,115 188.9616 696b,116 189.9631 1.8e3b,117 190.9665 0?,118 191.9682 0b,119 192.9719 0b,120 193.9738 0b,121 194.9777 1.6e-7b,122 195.9799 1.6e-7b,123 196.9840 1.6e-7b',
    75: '84 158.9841 0?,85 159.9819 0.000612p,86 160.9776 0.00044p,87 161.9759 0.107a,88 162.9721 0.39e,89 163.9705 0.7a,90 164.9671 1.6e,91 165.9658 2.25e,92 166.9626 5.9e,93 167.9616 4.4e,94 168.9588 8.1e,95 169.9582 9.2e,96 170.9557 15.2e,97 171.9554 15e,98 172.9532 119e,99 173.9531 144e,100 174.9514 353e,101 175.9516 318e,102 176.9503 840e,103 177.9510 792e,104 178.9500 1.17e3e,105 179.9508 148e,106 180.9501 7.16e4e,107 181.9512 2.31e5e,108 182.9508 6.05e6e,109 183.9525 3.06e6e,110 184.9530 s37.40,111 185.9550 3.21e5b,112 186.9558 1.37e18b62.60,113 187.9581 6.12e4b,114 188.9592 8.75e4b,115 189.9618 180b,116 190.9631 588b,117 191.9661 16b,118 192.9675 0?,119 193.9707 5b,120 194.9726 6b,121 195.9760 3b,122 196.9782 1.6e-7b,123 197.9818 1.6e-7b,124 198.9842 1.6e-7b',
    76: '85 160.9891 0.00064a,86 161.9844 0.0021a,87 162.9825 0.0055a,88 163.9781 0.021a,89 164.9767 0.071a,90 165.9727 0.213a,91 166.9716 0.81a,92 167.9678 2.1e,93 168.9670 3.43e,94 169.9636 7.37e,95 170.9632 8.3e,96 171.9600 19.2e,97 172.9598 22.4e,98 173.9571 44e,99 174.9569 84e,100 175.9548 216e,101 176.9550 180e,102 177.9533 300e,103 178.9538 390e,104 179.9524 1.29e3e,105 180.9532 6.3e3e,106 181.9521 7.86e4e,107 182.9531 4.68e4e,108 183.9525 1.77e21E0.02,109 184.9540 8.09e6e,110 185.9538 6.31e22a1.59,111 186.9557 s1.96,112 187.9558 s13.24,113 188.9581 s16.15,114 189.9584 s26.26,115 190.9609 1.33e6b,116 191.9615 s40.78,117 192.9641 1.07e5b,118 193.9652 1.89e8b,119 194.9683 390b,120 195.9696 2.09e3b,121 196.9731 168b,122 197.9747 0b,123 198.9782 5b,124 199.9801 6b,125 200.9841 0b,126 201.9865 1.6e-7b,127 202.9922 0b',
    77: '87 163.9920 0e,88 164.9876 1e-6p,89 165.9857 0.0105a,90 166.9817 0.0352a,91 167.9800 0.222a,92 168.9763 0.353a,93 169.9751 0.87e,94 170.9716 3.2e,95 171.9706 4.4e,96 172.9675 9e,97 173.9669 7.9e,98 174.9641 9e,99 175.9636 8.7e,100 176.9613 29.8e,101 177.9611 12e,102 178.9591 79e,103 179.9592 90e,104 180.9576 294e,105 181.9581 900e,106 182.9568 3.48e3e,107 183.9575 1.11e4e,108 184.9567 5.18e4e,109 185.9579 5.99e4e,110 186.9575 3.78e4e,111 187.9588 1.49e5e,112 188.9587 1.14e6e,113 189.9605 1.02e6e,114 190.9606 s37.3,115 191.9626 6.38e6b,116 192.9629 s62.7,117 193.9651 6.9e4b,118 194.9660 8.24e3b,119 195.9684 52b,120 196.9697 348b,121 197.9724 8b,122 198.9738 6b,123 199.9768 3e-7b,124 200.9787 21b,125 201.9821 11b,126 202.9846 0b,127 203.9897 1.6e-7b,128 204.9940 0b',
    78: '87 164.9997 0.00026a,88 165.9949 0.0003a,89 166.9928 0.0007a,90 167.9882 0.00202a,91 168.9866 0.007a,92 169.9825 0.0138a,93 170.9812 0.0455a,94 171.9773 0.0976a,95 172.9764 0.382a,96 173.9728 0.889a,97 174.9724 2.53a,98 175.9689 6.33e,99 176.9685 10e,100 177.9656 20.7e,101 178.9654 21.2e,102 179.9630 56e,103 180.9631 52e,104 181.9612 160e,105 182.9616 390e,106 183.9599 1.04e3e,107 184.9606 4.25e3e,108 185.9594 7.56e3e,109 186.9606 8.46e3e,110 187.9594 8.78e5e,111 188.9608 3.91e4e,112 189.9599 1.57e19a0.012,113 190.9617 2.45e5e,114 191.9610 s0.782,115 192.9630 1.58e9e,116 193.9627 s32.864,117 194.9648 s33.775,118 195.9650 s25.211,119 196.9673 7.16e4b,120 197.9679 s7.356,121 198.9706 1.85e3b,122 199.9714 4.54e4b,123 200.9745 148b,124 201.9756 1.58e5b,125 202.9791 22b,126 203.9811 10.3b,127 204.9862 0b,128 205.9901 1.6e-7b,129 206.9956 0b,130 207.9995 0b',
    79: '91 169.9960 0.00029p,92 170.9919 2.2e-5p,93 171.9900 0.022a,94 172.9862 0.0263a,95 173.9849 0.12a,96 174.9813 0a,97 175.9801 0?,98 176.9769 1.5e,99 177.9761 2.6e,100 178.9732 7.1e,101 179.9725 8.4e,102 180.9701 13.7e,103 181.9696 15.5e,104 182.9676 42.8e,105 183.9675 20.6e,106 184.9658 255e,107 185.9660 642e,108 186.9645 498e,109 187.9652 530e,110 188.9639 1.72e3e,111 189.9648 2.57e3e,112 190.9637 1.14e4e,113 191.9648 1.78e4e,114 192.9641 6.35e4e,115 193.9654 1.37e5e,116 194.9650 1.61e7e,117 195.9666 5.33e5e,118 196.9666 s100,119 197.9682 2.33e5b,120 198.9688 2.71e5b,121 199.9708 2.9e3b,122 200.9717 1.56e3b,123 201.9739 28.4b,124 202.9752 60b,125 203.9781 39.8b,126 204.9801 32b,127 205.9848 40b,128 206.9886 3e-7b,129 207.9937 0b,130 208.9976 3e-7b,131 210.0029 3e-7b',
    80: '90 170.0058 8e-5a,91 171.0036 5.9e-5a,92 171.9989 0.000231a,93 172.9971 0.0008a,94 173.9929 0.0021a,95 174.9914 0.0106a,96 175.9873 0.0203a,97 176.9863 0.117a,98 177.9825 0.267a,99 178.9818 1.05a,100 179.9783 2.59e,101 180.9778 3.6e,102 181.9747 10.8e,103 182.9744 9.4e,104 183.9717 30.9e,105 184.9719 49.1e,106 185.9694 82.8e,107 186.9698 114e,108 187.9676 195e,109 188.9682 456e,110 189.9663 1.2e3e,111 190.9672 2.94e3e,112 191.9656 1.75e4e,113 192.9667 1.37e4e,114 193.9654 1.41e10e,115 194.9667 3.79e4e,116 195.9658 s0.15,117 196.9672 2.31e5e,118 197.9668 s10.04,119 198.9683 s16.94,120 199.9683 s23.14,121 200.9703 s13.17,122 201.9706 s29.74,123 202.9729 4.03e6b,124 203.9735 s6.82,125 204.9761 308b,126 205.9775 499b,127 206.9823 174b,128 207.9858 2.46e3b,129 208.9908 36b,130 209.9943 0?,131 210.9996 3e-7b,132 212.0032 0b,133 213.0088 0b,134 214.0126 0b,135 215.0184 0b,136 216.0225 3e-7b',
    81: '95 176.0006 0.0052p,96 176.9964 0.018a,97 177.9950 0.254a,98 178.9911 0.23a,99 179.9899 1.09e,100 180.9863 3.2a,101 181.9857 3.1e,102 182.9822 6.9e,103 183.9819 10.1e,104 184.9788 19.5e,105 185.9787 3.4a,106 186.9759 51e,107 187.9760 71e,108 188.9736 138e,109 189.9738 156e,110 190.9718 0?,111 191.9722 576e,112 192.9705 1.3e3e,113 193.9711 1.98e3e,114 194.9698 4.18e3e,115 195.9705 6.62e3e,116 196.9696 1.02e4e,117 197.9704 1.91e4e,118 198.9699 2.67e4e,119 199.9710 9.4e4e,120 200.9708 2.63e5e,121 201.9721 1.06e6e,122 202.9723 s29.515,123 203.9739 1.19e8b,124 204.9744 s70.485,125 205.9761 252b,126 206.9774 286b,127 207.9820 183b,128 208.9854 130b,129 209.9901 78b,130 210.9935 88b,131 211.9983 30.9b,132 213.0019 23.8b,133 214.0069 11b,134 215.0108 9.7b,135 216.0160 3e-7b,136 217.0200 0b',
    82: '96 178.0038 0.00012a,97 179.0022 0.0035a,98 179.9979 0.0041a,99 180.9967 0.045a,100 181.9927 0.055a,101 182.9919 0.535a,102 183.9881 0.49a,103 184.9876 6.3a,104 185.9842 4.81e,105 186.9839 15.2e,106 187.9809 25.5e,107 188.9808 39e,108 189.9781 71e,109 190.9782 79.8e,110 191.9758 210e,111 192.9761 0e,112 193.9740 642e,113 194.9745 900e,114 195.9728 2.22e3e,115 196.9734 486e,116 197.9720 8.64e3e,117 198.9729 5.4e3e,118 199.9718 7.74e4e,119 200.9729 3.36e4e,120 201.9722 1.66e12e,121 202.9734 1.87e5e,122 203.9730 4.42e24a1.4,123 204.9745 5.36e14e,124 205.9745 s24.1,125 206.9759 s22.1,126 207.9767 s52.4,127 208.9811 1.16e4b,128 209.9842 7.01e8b,129 210.9887 2.17e3b,130 211.9919 3.82e4b,131 212.9966 612b,132 213.9998 1.62e3b,133 215.0047 147b,134 216.0081 3e-7b,135 217.0132 19.9b,136 218.0168 15b,137 219.0221 0b,138 220.0259 3e-7b'
  };
  const EL = {                                                    // symbol, name, state at 20 °C, sample colour, glow colour in a tube (gases, mercury), density g/cm³ at 20 °C (CRC), how it looks. Colours are for painting (estimate).
    1: ['H', 'hydrogen', 'gas', '#ffffff', '#e8648c', 8.4e-5, 'a clear gas; glows pink'], 2: ['He', 'helium', 'gas', '#ffffff', '#ffd9a0', 1.66e-4, 'a clear gas; glows pale yellow-pink'],
    3: ['Li', 'lithium', 'solid', '#c9c9c4', '', 0.534, 'a soft silvery metal, kept under oil'], 4: ['Be', 'beryllium', 'solid', '#9aa0a3', '', 1.85, 'a hard grey metal'], 5: ['B', 'boron', 'solid', '#2b2523', '', 2.34, 'a dark brown-black solid'],
    6: ['C', 'carbon', 'solid', '#33363a', '', 2.2, 'graphite: soft, dark grey'], 7: ['N', 'nitrogen', 'gas', '#ffffff', '#b98ad9', 1.165e-3, 'a clear gas; glows violet-pink'], 8: ['O', 'oxygen', 'gas', '#ffffff', '#c9c4d8', 1.331e-3, 'a clear gas; glows pale lilac'],
    9: ['F', 'fluorine', 'gas', '#f3f1c4', '', 1.58e-3, 'a pale yellow gas, very fierce'], 10: ['Ne', 'neon', 'gas', '#ffffff', '#ff5a1f', 8.39e-4, 'a clear gas; glows orange-red'], 11: ['Na', 'sodium', 'solid', '#d2d2cc', '', 0.97, 'a soft silvery metal, kept under oil'],
    12: ['Mg', 'magnesium', 'solid', '#c4c7c9', '', 1.74, 'a light silvery metal'], 13: ['Al', 'aluminium', 'solid', '#d3d7da', '', 2.70, 'a light silvery metal'], 14: ['Si', 'silicon', 'solid', '#5d6670', '', 2.33, 'a shiny blue-grey crystal'],
    15: ['P', 'phosphorus', 'solid', '#8e2f22', '', 2.2, 'red phosphorus: a dark red powder'], 16: ['S', 'sulfur', 'solid', '#f0d731', '', 2.07, 'a yellow crystal'], 17: ['Cl', 'chlorine', 'gas', '#d6e26a', '', 2.95e-3, 'a yellow-green gas, poisonous'],
    18: ['Ar', 'argon', 'gas', '#ffffff', '#a78bea', 1.661e-3, 'a clear gas; glows violet'], 19: ['K', 'potassium', 'solid', '#c6c6c2', '', 0.89, 'a soft silvery metal, kept under oil'], 20: ['Ca', 'calcium', 'solid', '#cfccbf', '', 1.54, 'a silvery metal that dulls in air'],
    29: ['Cu', 'copper', 'solid', '#c8734a', '', 8.96, 'a red-brown metal'], 47: ['Ag', 'silver', 'solid', '#e3e4e4', '', 10.5, 'a white shiny metal'],
    74: ['W', 'tungsten', 'solid', '#a3a5a8', '', 19.3, 'a hard grey metal'], 75: ['Re', 'rhenium', 'solid', '#b3b4b4', '', 20.8, 'a grey-white metal'], 76: ['Os', 'osmium', 'solid', '#9ea8b5', '', 22.59, 'a blue-grey metal, the densest'],
    77: ['Ir', 'iridium', 'solid', '#dcdcd6', '', 22.56, 'a white metal'], 78: ['Pt', 'platinum', 'solid', '#d5d4cf', '', 21.5, 'a grey-white metal'], 79: ['Au', 'gold', 'solid', '#e6b422', '', 19.3, 'a yellow metal'],
    80: ['Hg', 'mercury', 'liquid', '#d0d3d6', '#a8c8ff', 13.53, 'a silvery liquid metal'], 81: ['Tl', 'thallium', 'solid', '#b9bab8', '', 11.8, 'a soft grey metal, poisonous'], 82: ['Pb', 'lead', 'solid', '#7e848b', '', 11.3, 'a soft dull grey metal'],
    73: ['Ta', 'tantalum', 'solid', '#8f9499', '', 16.4, 'a grey metal'], 83: ['Bi', 'bismuth', 'solid', '#c9b9b4', '', 9.79, 'a pinkish-white metal']
  };
  const element = Z => { const e = EL[Z]; return e ? { Z, sym: e[0], name: e[1], state: e[2], colour: e[3], glow: e[4], density: e[5], look: e[6] } : null; };
  M.element = element;
  const DO = { b: [1, -1], e: [-1, 1], a: [-2, -2], p: [-1, 0], n: [0, -1], P: [-2, 0], M: [0, -2], B: [2, -2], E: [-2, 2] };
  const SAY = { b: 'one neutron turns into a proton', e: 'one proton turns into a neutron', a: 'throws out a helium nucleus', p: 'throws out a proton', n: 'throws out a neutron', P: 'throws out two protons', M: 'throws out two neutrons', B: 'two neutrons turn into protons', E: 'two protons turn into neutrons', '?': 'falls apart' };
  const _n = {};
  function table(Z) {
    if (_n[Z]) return _n[Z]; const t = {}; if (!NUC[Z]) return _n[Z] = t;
    for (const s of NUC[Z].split(',')) { const q = s.split(' '), o = { Z, N: +q[0], A: Z + +q[0], mass_u: +q[1], stable: false, share: 0, half_s: Infinity, does: '' };
      if (q[2][0] === 's') { o.stable = true; o.share = +q[2].slice(1); } else { const m = /^(\d[\d.]*(?:e-?\d+)?)([a-zA-Z?])([\d.]*)$/.exec(q[2]); o.half_s = +m[1] || NaN; o.does = m[2]; o.share = +m[3] || 0; }
      t[o.N] = o; }
    return _n[Z] = t;
  }
  /* a half-life in words a child can read */
  function clock(s) {
    if (s === Infinity) return 'for ever'; if (!(s > 0)) return 'too short to have been measured'; const Y = 31556926, f = (v, u) => { const x = v >= 100 ? Math.round(v) : v >= 10 ? +v.toFixed(v < 20 ? 1 : 0) : +v.toFixed(1); return x + ' ' + u + (x === 1 ? '' : 's'); };
    if (s >= 1e9 * Y) return s >= 1e12 * Y ? 'more than a thousand billion years' : f(s / Y / 1e9, 'billion year'); if (s >= 1e6 * Y) return f(s / Y / 1e6, 'million year'); if (s >= Y) return f(s / Y, 'year'); if (s >= 172800) return f(s / 86400, 'day'); if (s >= 7200) return f(s / 3600, 'hour'); if (s >= 120) return f(s / 60, 'minute'); if (s >= 1) return f(s, 'second'); if (s >= 1e-3) return f(s * 1e3, 'thousandth') .replace(/s?$/, 's') + ' of a second'; if (s >= 1e-6) return f(s * 1e6, 'millionth').replace(/s?$/, 's') + ' of a second';
    return 'less than a millionth of a second';
  }
  /* nuclide(Z, N) → {known, stable, mass_u (neutral atom), share %, half_s, does, says, becomes:{Z,N,sym}, clock, lasts:'stable'|'ages'|'falls apart'|'no'} */
  function nuclide(Z, N) {
    const o = table(Z)[N], el = element(Z); if (!o) return { Z, N, A: Z + N, known: false, stable: false, share: 0, mass_u: NaN, half_s: 0, does: '?', says: 'does not hold together', becomes: null, clock: '', lasts: 'no', sym: el ? el[0] : '', name: el ? el.name : '' };
    const d = DO[o.does], b = d ? { Z: Z + d[0], N: N + d[1] } : null; if (b) b.sym = b.Z === 0 ? 'n' : (element(b.Z) || { sym: '?' }).sym;
    const lasts = o.stable ? 'stable' : o.half_s > 1e9 * 31556926 ? 'ages' : !(o.half_s >= 1e-12) && Z <= 20 ? 'no' : 'falls apart';
    return Object.assign({ known: true, says: o.stable ? 'stays as it is' : SAY[o.does], becomes: b, clock: clock(o.half_s), lasts, sym: el.sym, name: el.name }, o);
  }
  const isotopes = Z => Object.values(table(Z)).filter(o => o.share > 0).map(o => nuclide(Z, o.N));
  const averageMass = Z => { let m = 0, s = 0; for (const o of isotopes(Z)) { m += o.mass_u * o.share; s += o.share; } return s ? m / s : NaN; };
  const commonest = Z => isotopes(Z).reduce((a, b) => b.share > a.share ? b : a);
  Object.assign(M, { nuclide, isotopes, averageMass, commonest, clock, nuclei: Z => Object.keys(table(Z)).map(Number) });

  /* ============================================================
     SIZES — an atom has no edge, so "size" needs a stated meaning:
     hydrogen: the Bohr radius; helium 31 pm (calculated, Clementi 1967); solids: half the distance between touching atoms (CRC cell
     edges); carbon half a single bond. The nucleus: root-mean-square charge radius (Angeli & Marinova 2013; proton 0.8414 fm, CODATA 2018)
     × √(5/3) = the radius of an even ball with that spread; the proton is quoted as it stands.
     ============================================================ */
  const SIZE = { H: [53, 0.8414], He: [31, 1.6755], Li: [152, 2.4440], C: [77, 2.4702], Ne: [38, 3.0055], Al: [143.2, 3.0610], Cu: [127.8, 3.8823], Ag: [144.5, 4.5454], Au: [144.2, 5.4371], Hg: [150, 5.4648], Pb: [175, 5.5012] };
  function sizeOf(sym) { const s = SIZE[sym]; if (!s) return null; const nuc_fm = s[1] * (sym === 'H' ? 1 : Math.sqrt(5 / 3)); return { atom_pm: s[0], nucleus_fm: nuc_fm, ratio: s[0] * 1000 / nuc_fm }; }
  /* the stadium: how wide the atom is, m, if its nucleus is a ball `pea` m wide */
  const stadium = (sym, pea) => pea * sizeOf(sym).ratio;
  Object.assign(M, { SIZE, sizeOf, stadium });

  /* ============================================================
     1. PARTICLES — take an atom apart
     Energies to pull electrons off one after another, eV: NIST ASD ionisation energies. To pull a proton or a neutron out of the nucleus:
     from the masses above (E = Δm c²), 931.494 MeV per u.
     ============================================================ */
  const ION = { 1: [13.5984], 2: [24.5874, 54.4178], 3: [5.3917, 75.6400, 122.4544], 6: [11.2603, 24.3845, 47.8878, 64.4935, 392.0905, 489.9932] };
  const UMEV = 931.49410242;
  /* state of what is left. atomOf(Z,N,e) → balance in u (real, with the energy of binding), sum of the loose pieces, charge, width */
  function atomOf(Z, N, e) {
    const nu = Z === 0 ? { known: N === 1, mass_u: MU.n } : nuclide(Z, N), nuc_u = Z === 0 ? MU.n * N : nu.mass_u - Z * MU.e, el = element(Z), s = el && SIZE[el.sym];
    const mass_u = nuc_u + e * MU.e, left = e > 0;
    /* one electron left: the hydrogen cloud drawn in Z times. Two: the helium cloud drawn in by its variational charge, Z − 5/16. More: the neutral atom
       shrunk by √(first pull / present pull), as size goes with the pull on the outermost electron (estimate). */
    const L = ION[Z], shrink = L && Z - e > 0 && L[Z - e] ? Math.sqrt(L[0] / L[Z - e]) : 1;
    const width_pm = left ? 2 * (e === 1 && Z ? 53 / Z : e === 2 && Z > 2 ? 31 * 1.6875 / (Z - 0.3125) : (s ? s[0] : 100) * shrink) : (Z + N === 1 ? 2 * 0.8414 : 2 * (s ? s[1] * Math.sqrt(5 / 3) : 1.2 * Math.cbrt(Z + N))) * 1e-3;
    return { Z, N, e, name: el ? el.name : 'neutrons', charge: Z - e, mass_u, shown_u: Math.round(mass_u * 10) / 10, pieces_u: Z * MU.p + N * MU.n + e * MU.e, width_pm, holds: nu };
  }
  /* pull needed for the next piece, eV: kind 'e' | 'p' | 'n' */
  function pullOff(Z, N, e, kind) {
    if (kind === 'e') { const L = ION[Z]; if (!e) return NaN; return L && Z - e < L.length ? L[Z - e] : NaN; }
    const a = nuclide(Z, N); if (kind === 'n') { if (N < 1) return NaN; const b = nuclide(Z, N - 1); return 1e6 * UMEV * (b.mass_u + MU.n - a.mass_u); }
    if (Z < 1 || Z + N < 2) return NaN; const bm = Z === 1 ? N * MU.n : nuclide(Z - 1, N).mass_u; return 1e6 * UMEV * (bm + MU.p + MU.e - a.mass_u);
  }
  /* Between the plates: a piece of charge q (in e) and mass m_u starts at rest in the middle. PLATES: gap 0.10 m, off 0 V, weak 10 V, strong 1000 V
     (this lab's choice). m from the middle after t s, + towards the MINUS plate; the time to arrive. The neutron only falls. Nothing else is
     modelled: vacuum, no magnet. The electron wins by √1836 = 43 times over the proton. */
  const PLATES = { gap: 0.10, off: 0, weak: 10, strong: 1000 };
  const pushOf = (q, m_u, V) => q * QE * V / PLATES.gap / (m_u * U);            // m/s²
  const plateAt = (q, m_u, V, t) => clamp(pushOf(q, m_u, V) * t * t / 2, -PLATES.gap / 2, PLATES.gap / 2);
  const plateTime = (q, m_u, V) => { const a = Math.abs(pushOf(q, m_u, V)); return a > 0 ? Math.sqrt(PLATES.gap / a) : Infinity; };
  const fallTime = () => Math.sqrt(PLATES.gap / G0);            // 0.1 s to fall 5 cm: 100 000 times longer than a proton's crossing at 1000 V
  Object.assign(M, { ION, atomOf, pullOff, PLATES, pushOf, plateAt, plateTime, fallTime });

  /* ============================================================
     2. NUMBER — one piece in or out
     The atom on the stage starts as mercury-198 (a tenth of all mercury). Then a proton out leaves gold-197, the one lasting kind of gold; most other
     mercury atoms would leave radioactive gold (Hg-202 → Au-201, half gone in 26 min).
     ============================================================ */
  const START = { heavy: [80, 118, 80], light: [6, 6, 6] };
  /* change(state, {p,n,e}) → new state with what the bead is, its charge, and how many electrons it will hold when left alone */
  function change(s, d) { const Z = clamp(s.Z + (d.p || 0), 1, 83), N = Math.max(0, s.N + (d.n || 0)), e = Math.max(0, s.e + (d.e || 0)); return numberOf(Z, N, e); }
  function numberOf(Z, N, e) { const el = element(Z), nu = nuclide(Z, N); return { Z, N, e, name: el ? el.name : '(not on this shelf)', sym: el ? el.sym : '?', el, charge: Z - e, massNumber: Z + N, nucleus: nu, settle: Z - e, onShelf: !!NUC[Z] && Z !== 29 && Z !== 47 }; }
  /* a real amount: atoms in a bead of `mm` width */
  const atomsInBead = (Z, mm) => element(Z).density * 1e6 * Math.PI / 6 * Math.pow(mm * 1e-3, 3) / averageMass(Z) * NA;
  /* history of lead and mercury into gold, for the note (sources in the header) */
  M.GOLD = { y1941: 'mercury hit by fast neutrons: three radioactive kinds of gold reported, half-lives 48 min, 65 h and 78 h (Sherr, Bainbridge & Anderson, Phys. Rev. 60, 473)', y2025: 'lead beams at CERN: about 86 billion gold nuclei in 2015–2018, 29 million-millionths of a gram (ALICE, May 2025)' };
  Object.assign(M, { START, change, numberOf, atomsInBead });

  /* ============================================================
     3. ISOTOPES — the atom scale
     A singly charged atom (mass m) falls through V volts, then the magnet (B) bends it round a half circle: r = √(2mV/e)/B; it lands 2r from the slit.
     ============================================================ */
  const landing_cm = (mass_u, V, B) => 200 * Math.sqrt(2 * (mass_u - MU.e) * U * V / QE) / B;
  const magnetFor = (mass_u, V, cm) => landing_cm(mass_u, V, 1) / cm;            // T to steer that mass into a cup `cm` from the slit
  const massFrom = (cm, V, B) => Math.pow(cm / 200 * B, 2) * QE / (2 * V) / U + MU.e;   // what a spot says, u
  /* spread of a spot: slit 0.5 mm and ±2 eV of source heat (estimate): s.d. about 1 mm */
  const spotWidth_cm = (cm, V) => Math.hypot(0.05, cm * 0.5 * 2 / V);
  /* beamNew({Z, seed, only: N}) → S; beamFire(S, n, V, B) lands n atoms drawn by their shares (or all of the one built kind); S.hits last landings [cm, N]
     (at most 400 kept), S.count per N. Chlorine and copper are taken as single atoms; a real source also makes pairs. */
  function beamNew(o) { return { r: rng(o.seed || 1), Z: o.Z, only: o.only == null ? null : o.only, kinds: isotopes(o.Z), count: {}, total: 0, hits: [] }; }
  function beamFire(S, n, V, B) {
    const sum = S.kinds.reduce((a, k) => a + k.share, 0); S.fresh = [];
    for (let i = 0; i < n; i++) { let k; if (S.only != null) k = nuclide(S.Z, S.only); else { let u = S.r() * sum, j = 0; while (j < S.kinds.length - 1 && u >= S.kinds[j].share) u -= S.kinds[j++].share; k = S.kinds[j]; } if (!k.known) continue; const x = landing_cm(k.mass_u, V, B), h = [x + spotWidth_cm(x, V) * gauss(S.r), k.N]; S.fresh.push(h); S.count[k.N] = (S.count[k.N] || 0) + 1; S.total++; }
    S.hits = S.hits.concat(S.fresh).slice(-400); return S;
  }
  const beamMean = S => { let m = 0; for (const N in S.count) m += nuclide(S.Z, +N).mass_u * S.count[N]; return S.total ? m / S.total : NaN; };
  /* flight time round the half circle, s, and the path for drawing (cm, from the slit at 0,0; curls to +x) */
  const turnTime = (mass_u, B) => Math.PI * mass_u * U / (QE * B);
  const arcAt = (mass_u, V, B, f) => { const r = landing_cm(mass_u, V, B) / 2; return [r * (1 - Math.cos(Math.PI * f)), r * Math.sin(Math.PI * f)]; };
  Object.assign(M, { landing_cm, magnetFor, massFrom, spotWidth_cm, beamNew, beamFire, beamMean, turnTime, arcAt });

  /* ============================================================
     4. EARLY — bullets at a foil
     Bullets: alpha particles of americium-241, 5.486 MeV (NuDat). Geiger & Marsden used radium C′, 7.69 MeV.
     Atoms per m³ from density and mass (CRC); one layer = distance between close-packed planes (0.816 atom widths).
     Slowing in the foil at 5.5 MeV, MeV per µm: gold 0.43, silver 0.33, aluminium 0.16 (rounded, NIST ASTAR; estimate), growing as E^−0.6.
     ============================================================ */
  const ALPHA = { E: 5.486, ErC: 7.687, mass_u: 4.001506 };
  const FOIL = { gold: { Z: 79, A: 196.967, rho: 19.3, R_pm: 144.2, slow: 0.43 }, silver: { Z: 47, A: 107.868, rho: 10.5, R_pm: 144.5, slow: 0.33 }, aluminium: { Z: 13, A: 26.9815, rho: 2.70, R_pm: 143.2, slow: 0.16 }, platinum: { Z: 78, A: 195.08, rho: 21.45, R_pm: 138.7, slow: 0.46 } };
  for (const k in FOIL) { const f = FOIL[k]; f.name = k; f.n = f.rho * 1e6 / f.A * NA; f.layer_m = 2 * f.R_pm * 1e-12 * Math.sqrt(2 / 3); f.screen_fm = 0.88534 * A0 * 1e15 / Math.cbrt(f.Z); }   // screen: Thomas–Fermi length, 11 pm for gold
  const layers = (metal, um) => um * 1e-6 / FOIL[metal].layer_m;
  const energyAt = (metal, um, E0) => { const E = E0 || ALPHA.E, q = Math.pow(E, 1.6) - 1.6 * FOIL[metal].slow * Math.pow(5.5, 0.6) * um; return q > 0 ? Math.pow(q, 1 / 1.6) : 0; };
  const cmEnergy = (metal, E) => E * FOIL[metal].A / (FOIL[metal].A + 4.0015);
  /* aim (distance from the line through the centre) that turns a bullet by 90° about the common centre of mass, fm; twice this is how near a head-on bullet gets */
  const b90_fm = (metal, E) => KE * FOIL[metal].Z / cmEnergy(metal, E || ALPHA.E);
  const closest_fm = (metal, E) => 2 * b90_fm(metal, E);
  /* angle in the room from the angle about the centre of mass: a light target atom recoils and takes part of the turn away */
  const toLab = (metal, th) => Math.atan2(Math.sin(th), Math.cos(th) + 4.0015 / FOIL[metal].A);
  /* angle (rad, room) for an aim b_fm at a bare nucleus: Rutherford 1911, tan(θ/2) = b90/b; and the aim that gives an angle */
  const angleFor = (metal, b, E) => toLab(metal, 2 * Math.atan2(b90_fm(metal, E), Math.abs(b)));
  function aimFor(metal, deg, E) { let a = 1e-6, b = FOIL[metal].R_pm * 1e3; for (let k = 0; k < 70; k++) { const m = Math.sqrt(a * b); if (angleFor(metal, m, E) > deg * DEG) a = m; else b = m; } return a; }
  /* ---------- one bullet, one atom, solved step by step ----------
     shoot({metal, b_fm, E, model:'nucleus'|'pudding'}) → {angle (rad, room), points [[x,y] fm] in the atom's own frame, closest_fm, touches}.
     'nucleus': Coulomb push of +Ze, weakened by the electrons (Molière's fit to the Thomas–Fermi atom). 'pudding': +Ze spread evenly
     through a ball as wide as the atom, nothing outside it (the electrons cancel it there; their own tiny kicks are left out here, ≤ 0.016° each).
     Runge–Kutta 4, step 1/30 of the distance to the centre; energy is kept to 1 in 10⁵ (tested). Only the electric push is in: if `touches` is true
     the bullet met the nucleus itself, and the real answer needs the nuclear force (aluminium head-on; gold never at 5.5 MeV). */
  function shoot(o) {
    const f = FOIL[o.metal || 'gold'], E = cmEnergy(f.name, o.E || ALPHA.E), R = f.R_pm * 1e3, K = 2 * f.Z * KE / (2 * E), pud = o.model === 'pudding', a = f.screen_fm, b = o.b_fm;
    /* units: fm, speed far away = 1, so acceleration = −(1/2E) dV/dr; K = 2Ze²/2E in fm */
    const acc = r => { if (pud) return r < R ? K * r / (R * R * R) : 0; const x = r / a, e1 = 0.35 * Math.exp(-0.3 * x), e2 = 0.55 * Math.exp(-1.2 * x), e3 = 0.10 * Math.exp(-6 * x); return K / r * ((e1 + e2 + e3) / r + (0.3 * e1 + 1.2 * e2 + 6 * e3) / a); };
    const L = R * 1.001, z0 = -Math.sqrt(Math.max(0, L * L - b * b)); let x = z0, y = b, vx = 1, vy = 0, near = Infinity, k = 0; const P = [[x, y]]; let lx = x, ly = y;
    while (k++ < 6000) {
      const r = Math.hypot(x, y), h = (pud ? R / 200 : Math.max(0.05, r / 30));
      const g = (px, py) => { const q = Math.hypot(px, py) || 1e-9, A = acc(q) / q; return [A * px, A * py]; };
      const k1 = g(x, y), k2 = g(x + h / 2 * vx, y + h / 2 * vy), k3 = g(x + h / 2 * vx + h * h / 4 * k1[0], y + h / 2 * vy + h * h / 4 * k1[1]), k4 = g(x + h * vx + h * h / 2 * k2[0], y + h * vy + h * h / 2 * k2[1]);
      x += h * vx + h * h / 6 * (k1[0] + k2[0] + k3[0]); y += h * vy + h * h / 6 * (k1[1] + k2[1] + k3[1]); vx += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); vy += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
      const q = Math.hypot(x, y); if (q < near) near = q; if (Math.hypot(x - lx, y - ly) > q / 12) { P.push([x, y]); lx = x; ly = y; }
      if (q > L && x * vx + y * vy > 0) break;
    }
    P.push([x, y]); const th = Math.atan2(vy, vx);
    return { angle: toLab(f.name, Math.abs(th)) * (th < 0 ? -1 : 1), points: P, closest_fm: near, speedOut: Math.hypot(vx, vy), touches: !pud && near < 1.2 * (Math.cbrt(f.A) + Math.cbrt(4)) };
  }
  /* ---------- the whole foil ----------
     share of bullets turned by more than `deg` in the room by ONE close meeting, foil um thick, slowing included */
  function shareBeyond(metal, um, deg, E0, model) {
    if (model === 'pudding') return Math.pow(10, puddingLog(metal, um, deg, E0)); const f = FOIL[metal], n = 40; let s = 0;
    for (let i = 0; i < n; i++) { const E = energyAt(metal, (i + 0.5) / n * um, E0); if (E <= 0.5) break; const b = aimFor(metal, deg, E) * 1e-15; s += Math.PI * b * b * f.n * um * 1e-6 / n; } return Math.min(1, s);
  }
  /* pudding foil: many tiny turns add up like a wander: from the soft + ball (r.m.s. turn (2b90/R)·0.408 at each atom) and from single electrons
     (each at most 2 mₑ/m_α = 0.0157°). r.m.s. turn of the whole foil, rad; and log₁₀ of the share beyond `deg` (e^−(θ/rms)²) */
  function puddingRms(metal, um, E0) {
    const f = FOIL[metal], E = energyAt(metal, um / 2, E0), nt = f.n * um * 1e-6, R = f.R_pm * 1e-12, one = 2 * b90_fm(metal, E) * 1e-15 / R, ball = nt * Math.PI * R * R * one * one / 6;
    const k = 2 * KE * 1e-15 / E, bmin = k / 2.742e-4, bmax = R / Math.cbrt(f.Z); return Math.sqrt(ball + nt * f.Z * Math.PI * k * k * 2 * Math.log(bmax / bmin));
  }
  const puddingLog = (metal, um, deg, E0) => -Math.pow(deg * DEG / puddingRms(metal, um, E0), 2) * Math.LOG10E;
  /* flashes: share of bullets landing on a small screen: per steradian at `deg` for a real atom (one meeting; good beyond ~10°) */
  function perSteradian(metal, um, deg, E0) { const h = 0.5; return Math.abs(shareBeyond(metal, um, deg - h, E0) - shareBeyond(metal, um, deg + h, E0)) / (TAU * Math.abs(Math.cos((deg - h) * DEG) - Math.cos((deg + h) * DEG))); }
  /* a stream: streamNew({seed, metal, um, model, E}); streamFire(S, n) → S.fired, S.back (turned > 90°), S.hist[0…179] by whole degrees, S.fresh = the big turns
     of this call [{deg, az}]. In each foil a bullet meets some two dozen nuclei near enough to be nudged: the two strongest on average are drawn one by one, the
     rest as one small Gaussian turn. 2 500 bullets a call take about 1 ms. */
  function streamNew(o) { return { r: rng(o.seed || 1), metal: o.metal || 'gold', um: o.um == null ? 1 : o.um, model: o.model || 'nucleus', E: o.E || ALPHA.E, fired: 0, back: 0, hist: new Array(180).fill(0), fresh: [] }; }
  function streamFire(S, n) {
    const r = S.r, f = FOIL[S.metal]; S.fresh = [];
    if (S._k !== S.metal + S.um + S.model + S.E) {
      S._k = S.metal + S.um + S.model + S.E; S.rms = puddingRms(S.metal, S.um, S.E);
      const a = f.screen_fm * 1e-15; S.meet = f.n * S.um * 1e-6 * Math.PI * a * a; S.uc = Math.min(1, 2 / S.meet); S.inv = []; let v = 0;
      for (let i = 0; i < 20; i++) { const t = b90_fm(S.metal, Math.max(0.5, energyAt(S.metal, (i + 0.5) / 20 * S.um, S.E))) * 1e-15 / a; S.inv.push(t); v += t * t / 20; }
      S.core = S.uc < 1 ? Math.sqrt(S.meet * 4 * v * (Math.log(1 / S.uc) - 1 + S.uc) / 2) : 0; S.m0 = Math.exp(-S.meet * S.uc);
    }
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0, z = 1;
      if (S.model === 'pudding') { x = S.rms * Math.SQRT1_2 * gauss(r); y = S.rms * Math.SQRT1_2 * gauss(r); }
      else {
        if (S.core) { x = S.core * gauss(r); y = S.core * gauss(r); const q = 1 / Math.sqrt(1 + x * x + y * y); x *= q; y *= q; z = q; }
        let p = r(); while (p > S.m0) { p *= r(); const u = Math.max(1e-15, r() * S.uc), th = toLab(S.metal, 2 * Math.atan(S.inv[(r() * 20) | 0] * Math.sqrt(1 / u - 1))), ph = TAU * r(), s = Math.sin(th), c = Math.cos(th), sp = s * Math.cos(ph), sq = s * Math.sin(ph), d = Math.sqrt(x * x + y * y); if (d < 1e-9) { x = sp; y = sq; z = c * z; } else { const X = x * c + (x * z * sp - y * sq) / d, Y = y * c + (y * z * sp + x * sq) / d; z = z * c - d * sp; x = X; y = Y; } }
      }
      const deg = Math.min(179.999, Math.atan2(Math.sqrt(x * x + y * y), z) / DEG); S.hist[deg | 0]++; S.fired++; if (deg > 90) S.back++; if (deg > 15 && S.fresh.length < 300) S.fresh.push({ deg, az: Math.atan2(y, x) });
    }
    return S;
  }
  /* the ride: aims (fm) of a bullet at the atoms it crosses. First `n` ordinary ones, then the one that throws it back */
  function ride(o) { const r = rng(o.seed || 1), f = FOIL[o.metal || 'gold'], L = []; for (let i = 0; i < (o.n || 3); i++) L.push({ b_fm: Math.max(0.02, Math.sqrt(r())) * f.R_pm * 1e3, az: TAU * r() }); L.push({ b_fm: (0.1 + 0.7 * r()) * aimFor(f.name, 90, o.E), az: TAU * r(), hit: true }); return L; }
  /* Geiger & Marsden 1913, Table II, gold: angle, scintillations counted (corrected). Second series is for the thinner gold foil. */
  const GM1913 = [[150, 33.1], [135, 43.0], [120, 51.9], [105, 69.5], [75, 211], [60, 477], [45, 1435], [37.5, 3300], [30, 7800], [22.5, 27300], [15, 132000]], GM1913silver = [[150, 22.2], [135, 27.4], [120, 33.0], [105, 47.3], [75, 136], [60, 320], [45, 989], [37.5, 1760], [30, 5260], [22.5, 20300], [15, 105400]];
  Object.assign(M, { ALPHA, FOIL, layers, energyAt, b90_fm, closest_fm, angleFor, aimFor, shoot, shareBeyond, puddingRms, puddingLog, perSteradian, streamNew, streamFire, ride, GM1913, GM1913silver });
  /* Thomson's tube (tab 7, "every metal gives the same tiny − bits"): electrons fall through Va, pass plates L long, gap d apart with Vp across, and hit a screen D
     further on. The shift does not contain e/m at all when Va is electric; a magnet (B) that brings the spot back gives e/m = (Vp/d)²/(2 Va B²). The metal of the cathode
     never enters. Tube sizes are this lab's choice, close to his 1897 tube (plates 5 cm × 1.5 cm). */
  const TUBE = { L: 0.05, d: 0.015, D: 0.30 };
  function thomson(o) { const v = Math.sqrt(2 * QE * o.Va / ME), ey = QE * (o.Vp / TUBE.d) / ME, by = QE * v * (o.B || 0) / ME, a = ey - by, t = TUBE.L / v; return { v, shift_m: a * t * t / 2 + a * t * TUBE.D / v, Bzero: o.Vp / TUBE.d / v, eOverM: o.B ? Math.pow(o.Vp / TUBE.d, 2) / (2 * o.Va * o.B * o.B) : NaN }; }
  M.TUBE = TUBE; M.thomson = thomson;

  /* ============================================================
     5. LAMP — lines of light
     Wavelengths in air, nm, and relative strengths: NIST Handbook of Basic Atomic Spectroscopic Data. Strengths were taken in different runs and are
     only a guide; `w` is squeezed for drawing. Hydrogen's strengths here are the summed components.
     Sun: dark lines (Fraunhofer); D₃ (helium, 587.56) shows as a BRIGHT line only at the Sun's rim.
     ============================================================ */
  const LINES = {
    hydrogen: [[656.28, 300], [486.13, 100], [434.05, 30], [410.17, 15]],
    helium: [[388.86, 500], [402.62, 50], [447.15, 225], [471.31, 34], [492.19, 20], [501.57, 100], [587.56, 870], [667.82, 200], [706.52, 180]],
    neon: [[540.06, 200], [576.44, 70], [585.25, 200], [588.19, 100], [594.48, 50], [597.55, 60], [603.00, 100], [607.43, 100], [609.62, 30], [614.31, 100], [616.36, 100], [621.73, 100], [626.65, 100], [632.82, 30], [633.44, 100], [638.30, 100], [640.22, 200], [650.65, 150], [659.90, 100], [667.83, 50], [692.95, 1000], [702.41, 300], [703.24, 800]],
    mercury: [[404.66, 400], [434.75, 100], [435.83, 1000], [546.07, 500], [576.96, 50], [579.07, 60]],
    sunlight: [[393.37, 1], [396.85, 1], [410.17, 0.5], [430.78, 0.6], [434.05, 0.5], [486.13, 0.7], [517.27, 0.5], [518.36, 0.6], [527.0, 0.5], [589.00, 0.7], [589.59, 0.6], [656.28, 0.8], [686.7, 0.6]]
  };
  const SOLAR = { 393.37: 'calcium', 396.85: 'calcium', 410.17: 'hydrogen', 430.78: 'iron and calcium', 434.05: 'hydrogen', 486.13: 'hydrogen', 517.27: 'magnesium', 518.36: 'magnesium', 527.0: 'iron', 589.00: 'sodium', 589.59: 'sodium', 656.28: 'hydrogen', 686.7: 'oxygen in our own air' };
  const TUBES = { hydrogen: ['hydrogen'], helium: ['helium'], neon: ['neon'], mercury: ['mercury'], unknownA: ['neon'], unknownB: ['hydrogen', 'helium'] };
  /* spectrum(tube) → {kind:'lines'|'full'|'dark lines', lines:[{nm, w 0…1, gas, rgb}]} */
  function spectrum(tube) {
    if (tube === 'bulb') return { kind: 'full', lines: [] }; if (tube === 'sunlight') return { kind: 'dark lines', lines: LINES.sunlight.map(l => ({ nm: l[0], w: l[1], gas: SOLAR[l[0]], rgb: rgbOf(l[0]) })) };
    const out = []; for (const g of TUBES[tube] || []) { const top = Math.max(...LINES[g].map(l => l[1])); for (const l of LINES[g]) out.push({ nm: l[0], w: Math.pow(l[1] / top, 0.4), gas: g, rgb: rgbOf(l[0]) }); } return { kind: 'lines', lines: out.sort((a, b) => a.nm - b.nm) };
  }
  /* which barcodes fit wholly inside a set of lines (nm), to 0.5 nm. Only lines the telescope can reach count: 400 to 700 nm */
  const identify = nms => ['hydrogen', 'helium', 'neon', 'mercury'].filter(g => LINES[g].filter(l => l[0] >= 400 && l[0] <= 700).every(l => nms.some(x => Math.abs(x - l[0]) < 0.5)));
  /* colour of one wavelength on a screen: CIE 1931 observer, fit of Wyman, Sloan & Shirley (2013), to sRGB, clipped, brightest channel 1 */
  function rgbOf(nm) {
    if (nm > 645) return [Math.max(0.35, 1 - (nm - 645) / 130), 0, 0];                       // the fit turns back to orange there; the eye sees red, only fainter
    const g = (m, a, b) => { const t = (nm - m) * (nm < m ? a : b); return Math.exp(-t * t / 2); };
    const X = 1.056 * g(599.8, 0.0264, 0.0323) + 0.362 * g(442.0, 0.0624, 0.0374) - 0.065 * g(501.1, 0.0490, 0.0382), Y = 0.821 * g(568.8, 0.0213, 0.0247) + 0.286 * g(530.9, 0.0613, 0.0322), Z = 1.217 * g(437.0, 0.0845, 0.0278) + 0.681 * g(459.0, 0.0385, 0.0725);
    let c = [3.2406 * X - 1.5372 * Y - 0.4986 * Z, -0.9689 * X + 1.8758 * Y + 0.0415 * Z, 0.0557 * X - 0.2040 * Y + 1.0570 * Z].map(v => Math.max(0, v)); const m = Math.max(...c) || 1; return c.map(v => Math.pow(v / m, 1 / 2.2));
  }
  /* the spectroscope: a 60° prism of SCHOTT F2 flint glass set for least turn at 550 nm. armAngle(nm) = how far the light is turned, degrees.
     Red 656 to violet 410: 3.1° apart, so a slit image 0.05° wide keeps the lines clear, 1° wide smears neighbours together. */
  const glassN = nm => { const L = nm * nm * 1e-6; return Math.sqrt(1 + 1.34533359 * L / (L - 0.00997743871) + 0.209073176 * L / (L - 0.0470450767) + 0.937357162 * L / (L - 111.886764)); };
  const PRISM_IN = Math.asin(glassN(550) * 0.5);
  const armAngle = nm => { const n = glassN(nm), r1 = Math.asin(Math.sin(PRISM_IN) / n); return (PRISM_IN + Math.asin(n * Math.sin(60 * DEG - r1))) / DEG - 60; };
  Object.assign(M, { LINES, TUBES, SOLAR, spectrum, identify, rgbOf, glassN, armAngle, LINE_NAMES: { 656.28: 'red', 486.13: 'blue-green', 434.05: 'violet', 410.17: 'violet' } });
  /* hydrogen's steps: E(n) = −13.598 eV/n² (Rydberg constant for a real proton); a fall from a to b gives light of 1/λ = R_H(1/b² − 1/a²). In air, n(air) = 1.000277 */
  const RH = RINF / (1 + ME / (MU.p * U)), EION = 13.598434;
  const level_eV = n => EION * (1 - 1 / (n * n));                  // height above step 1; n → ∞: 13.6, out of the atom
  const fall_nm = (a, b) => { const v = 1e9 / (RH * (1 / (b * b) - 1 / (a * a))); return v > 200 ? v / 1.000277 : v; };
  /* a kick (from a flying electron) of `eV`: it can lift the atom's electron to any step up to that energy, never part of the way; what is not used stays with the flying electron.
     (With LIGHT it is different: the packet must fit a step exactly.) → {out, top: highest step} */
  function kick(eV) { if (eV >= EION) return { out: true, top: Infinity }; let n = 1; while (n < 40 && level_eV(n + 1) <= eV) n++; return { out: false, top: n }; }
  /* chance of each fall, from the rates 10⁶/s averaged over sub-levels (Wiese & Fuhr 2009) */
  const FALL = { 2: [469.9], 3: [55.75, 44.10], 4: [12.78, 8.419, 8.986], 5: [4.125, 2.530, 2.201, 2.699], 6: [1.644, 0.9732, 0.7783, 0.7711, 1.025] };
  /* cascade(r, n): the falls from step n to step 1, seeded → [{from, to, nm, seen}] */
  function cascade(r, n) { const out = []; n = Math.min(n, 6); while (n > 1) { const w = FALL[n], s = w.reduce((a, b) => a + b, 0); let u = r() * s, k = 0; while (k < w.length - 1 && u >= w[k]) u -= w[k++]; const nm = fall_nm(n, k + 1); out.push({ from: n, to: k + 1, nm, seen: nm > 380 && nm < 750 }); n = k + 1; } return out; }
  /* one kick: picks one of the steps it can reach (equal chances: estimate) and lets it fall */
  function kickOnce(r, eV) { const k = kick(eV); if (k.out) return { out: true, step: Infinity, falls: [] }; if (k.top < 2) return { out: false, step: 1, falls: [] }; const n = 2 + Math.floor(r() * (Math.min(6, k.top) - 1)); return { out: false, step: n, falls: cascade(r, n) }; }
  Object.assign(M, { RH, EION, level_eV, fall_nm, kick, kickOnce, cascade });

  /* ============================================================
     6. CLOUD — catch the electron
     Hydrogen (exact): 1s, 2s, 2p. Helium: two electrons, each in a 1s cloud drawn in by 27/16 = 1.6875 (the textbook variational answer), so 1.7 times tighter.
     nm throughout.
     ============================================================ */
  const a0 = A0 * 1e9, scaleOf = atom => atom === 'helium' ? a0 / 1.6875 : a0;
  function catchOne(r, atom, state) {                              // → [x, y, z] nm from the nucleus
    const a = scaleOf(atom), g = k => { let p = 1; for (let i = 0; i < k; i++) p *= Math.max(1e-300, 1 - r()); return -Math.log(p); }; let q, c = 2 * r() - 1;
    if (state === '2s') { do q = (r() < 0.25 ? g(3) : g(5)) * a; while (r() * 1 > accept2s(q / a)); }
    else if (state === '2p') { q = g(5) * a; do c = 2 * r() - 1; while (r() > c * c); }            // dumb-bell along z
    else q = g(3) * a / 2;
    const s = Math.sqrt(1 - c * c), p = TAU * r(); return [q * s * Math.cos(p), q * s * Math.sin(p), q * c];
  }
  /* 2s by rejection: target ∝ x²(2−x)²e^−x = (4x² − 4x³ + x⁴)e^−x ≤ (4x² + x⁴)e^−x ∝ ¼·gamma(3) + ¾·gamma(5) */
  const accept2s = x => (2 - x) * (2 - x) / (4 + x * x);
  /* density at a place, per nm³, of ONE electron */
  function density(atom, state, x, y, z) { const a = scaleOf(atom), q = Math.sqrt(x * x + y * y + z * z) / a, v = 1 / (Math.PI * a * a * a); if (state === '2s') return v / 32 * (2 - q) * (2 - q) * Math.exp(-q); if (state === '2p') return v / 32 * (z / a) * (z / a) * Math.exp(-q); return v * Math.exp(-2 * q); }
  /* share of catches within R nm of the nucleus */
  function within(atom, state, R) { const x = R / scaleOf(atom); if (state === '2s') return 1 - Math.exp(-x) * (1 + x + x * x / 2 + x * x * x * x / 8); if (state === '2p') return 1 - Math.exp(-x) * (1 + x + x * x / 2 + x * x * x / 6 + x * x * x * x / 24); return 1 - Math.exp(-2 * x) * (1 + 2 * x + 2 * x * x); }
  /* chance of a click for a round net of radius w nm centred at (x, y, z): the density added up over the net (Gauss points in shells, 1 296 of them). For helium: at least one of the two electrons */
  const GX = [-0.9324695142, -0.6612093865, -0.2386191861, 0.2386191861, 0.6612093865, 0.9324695142], GW = [0.1713244924, 0.3607615730, 0.4679139346, 0.4679139346, 0.3607615730, 0.1713244924];
  function netChance(atom, state, x, y, z, w) {
    let s = 0; const d = Math.sqrt(x * x + y * y + z * z); if (d + w <= 0) return 0;
    if (d < 1e-12) s = within(atom, state, w);
    else { // shells about the nucleus: for the round clouds only the share of each shell that lies in the net matters; exact for 1s, 2s; for 2p the angle is averaged over that cap
      const lo = Math.max(0, d - w), hi = d + w, a = scaleOf(atom), cz = z / d, n = 60; if (w > d) s = within(atom, state, w - d);
      const l0 = w > d ? w - d : lo; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const q = l0 + (hi - l0) * (i + 0.5 + GX[j] / 2) / n, c = clamp((q * q + d * d - w * w) / (2 * q * d), -1, 1), dq = (hi - l0) / n * GW[j] / 2; if (state === '2p') { const m2 = (1 - c * c * c) / 3, t = cz * cz * m2 + (1 - cz * cz) / 2 * ((1 - c) - m2); s += TAU * q * q * Math.pow(q / a, 2) * Math.exp(-q / a) / (32 * Math.PI * a * a * a) * t * dq; } else s += TAU * q * q * (1 - c) * density(atom, state, 0, 0, q) * dq; }
    }
    s = clamp(s, 0, 1); return atom === 'helium' ? 1 - (1 - s) * (1 - s) : s;
  }
  const inNet = (r, atom, state, x, y, z, w) => r() < netChance(atom, state, x, y, z, w);      // one try with the trigger, on a fresh atom
  Object.assign(M, { catchOne, density, within, netChance, inNet, cloudScale_nm: scaleOf });

  /* ============================================================
     7. CHANGING — which atom survives?
     The planet atom of 1911, treated with the laws it was built on: a charge that goes round gives off light (Larmor), so it spirals in:
     r³ = r₀³(1 − t/T), T = r₀³/(4 r_e² c) = 1.56 × 10⁻¹¹ s from the size of hydrogen (Olsen & McDonald, Princeton). It makes 2T/T_orbit = 205 000 turns on the way.
     Its light has the frequency of the turning. Hydrogen at its real size turns 6.6 × 10¹⁵ times a second: 46 nm, far ULTRAVIOLET, and it only gets
     shorter: such an atom never glows in any colour an eye sees. Only an atom started 6 times too wide (0.33 nm) would slide through red to violet: from 0.1 to 2.6 billionths of a second after the start.
     ============================================================ */
  const RE = 2.8179403262e-15;
  const lifeOf = r0 => Math.pow(r0, 3) / (4 * RE * RE * C);
  const turnRate = r => Math.sqrt(KE * 1e-9 * QE / ME / Math.pow(r, 3)) / TAU;     // turns a second at radius r (m)
  function planetAt(t, r0) { r0 = r0 || A0; const T = lifeOf(r0), s = clamp(1 - t / T, 0, 1), r = r0 * Math.cbrt(s), gone = r <= 0.8414e-15; return { r: gone ? 0 : r, gone, turns: 2 * T * turnRate(r0) * (1 - Math.sqrt(s)), nm: gone ? 0 : C / turnRate(r) * 1e9 }; }
  /* when its light has the wavelength nm, s after a start at r0 (NaN if never) */
  const planetGlow = (nm, r0) => { r0 = r0 || A0; const r = A0 * Math.pow(nm / (C / turnRate(A0) * 1e9), 2 / 3); return r > r0 ? NaN : lifeOf(r0) * (1 - Math.pow(r / r0, 3)); };
  const MODELS = [{ key: 'ball', name: 'solid ball', who: 'Dalton', year: 1803 }, { key: 'pudding', name: 'pudding', who: 'Thomson', year: 1904 }, { key: 'planets', name: 'planets', who: 'Rutherford', year: 1911 }, { key: 'rings', name: 'rings with steps', who: 'Bohr', year: 1913 }, { key: 'cloud', name: 'cloud', who: 'Schrödinger, Born', year: 1926 }];
  /* tests: metal = every metal gives the same tiny − bits; foil = gold foil; light = left alone, hydrogen lives and gives four lines; net = catch the electron; gas = a gas fills its jar.
     The solid ball fails all four atom tests: `gas` is the test it passes. */
  const PASS = { ball: 'gas', pudding: 'gas metal', planets: 'gas metal foil', rings: 'gas metal foil light', cloud: 'gas metal foil light net' };
  const TESTS = ['gas', 'metal', 'foil', 'light', 'net'];
  const fits = (model, test) => PASS[model].split(' ').indexOf(test) >= 0;
  /* what the machine shows: the model's own prediction beside nature */
  const verdict = (model, test) => { const says = { gas: ['a gas fills its jar', 'a gas fills its jar'], metal: [model === 'ball' ? 'nothing comes out: a ball has no parts' : 'tiny − bits, the same from every metal', 'tiny − bits, the same from every metal'], foil: [model === 'ball' ? 'every bullet stops or bounces: gold is solid' : model === 'pudding' ? 'no bullet turns more than a degree or two' : 'about 1 in 12,000 comes back', 'about 1 in 12,000 comes back'], light: [model === 'ball' ? 'no light at all' : model === 'pudding' ? 'one smudge of light, not four lines' : model === 'planets' ? 'it falls in and is gone in 16 million-millionths of a second' : 'it lasts, and gives four lines', 'it lasts, and gives four lines'], net: [model === 'cloud' ? 'a round ball of dots, thickest in the middle' : model === 'rings' ? 'every dot on one ring' : model === 'planets' ? 'dots along the path of the electron' : model === 'pudding' ? 'dots only at the electron\'s resting place' : 'no dots: there is no electron', 'a round ball of dots, thickest in the middle']}[test]; return { model: says[0], nature: says[1], fits: fits(model, test) }; };
  Object.assign(M, { lifeOf, turnRate, planetAt, planetGlow, MODELS, TESTS, fits, verdict });
    return M;
  })();

  /* ============================================================
     SET-UPS AND STATE
     ============================================================ */
  const SETUPS = [
    { value: 'particles', label: 'Take an atom apart', teaches: ['A2.1'] },
    { value: 'number', label: 'Mercury into gold', teaches: ['A2.2'] },
    { value: 'isotopes', label: 'The atom scale', teaches: ['A2.3'] },
    { value: 'early', label: 'Bullets at gold foil', teaches: ['A2.4'] },
    { value: 'lamp', label: 'Light through a prism', teaches: ['A2.5'] },
    { value: 'cloud', label: 'Catch the electron', teaches: ['A2.5'] },
    { value: 'changing', label: 'Break the model', teaches: ['A2.6'] }
  ];
  const ATOMS = { H: [1, 0], He: [2, 2], Li: [3, 4], C: [6, 6] };
  const OPEN = {
    particles: { atom: 'He', take: 'e', oe: 0, op: 0, on: 0, volt: 'strong', truth: false },
    number: { shelf: 'heavy', goal: 'element', dp: 0, dn: 0, lp: 0, ln: 0, de: 0 },
    isotopes: { el: 'Ne', volts: 1000, mag: 96.5, beam: 'off', only: 'mix' },
    early: { look: 'room', metal: 'gold', um: 1, model: 'nucleus', gun: 'off', arm: 45, aim: 0.5, zoom: 0 },
    lamp: { tube: 'hydrogen', lamp: 'off', eye: 700, kick: 12.9, slit: 'thin' },
    cloud: { catom: 'hydrogen', step: '1s', catches: 0, nx: 0.10, nz: 0.03, nw: 0.05, cut: false },
    changing: { mod: 'planets', test: 'light', slow: 1 }
  };
  const BASE = Object.assign({ setup: 'particles', pre: 0, live: 0, show: 0, ghost: 0 }, ...SETUPS.map(s => OPEN[s.value]));
  const preset = o => Object.assign({}, BASE, o, { pre: 1 });
  const is = (...v) => S => v.indexOf(S.p.setup) >= 0;
  /* what the hands have done; Reset puts it back */
  const REST = { oe: 0, op: 0, on: 0, dp: 0, dn: 0, lp: 0, ln: 0, de: 0, beam: 'off', gun: 'off', arm: 45, lamp: 'off', eye: 700, catches: 0 }, handOf = p => Object.keys(REST).map(k => p[k]).join();
  const viewOf = p => p.setup + (p.setup === 'early' ? p.look : ''), camFit = S => { const v = viewOf(S.p); if (!S.cam || S.camFor !== v) { S.cam = Camera({ theta: -1.5, phi: 0.2, dist: 0.9, target: [0, 0, 0.1], fov: 0.62 }); S.cam.minDist = 0.05; S.cam.maxDist = 6; S.camFor = v; } };
  /* what a run is made with: change any of it by hand and the run starts again from nothing done, so it can be predicted first */
  const MAKE = { particles: ['atom', 'take'], number: ['shelf', 'goal'], isotopes: ['el', 'only'], early: ['look', 'metal', 'um', 'model'], lamp: ['tube'], cloud: ['catom', 'step'], changing: [] }, makeOf = p => p.setup + MAKE[p.setup].map(k => p[k]).join();
  function setup(S) {
    const p = S.p;
    if (!p.pre && S.cam && S._su !== undefined && S._su !== p.setup) Object.assign(p, OPEN[p.setup]);
    else if (!p.pre && !S.t && S._su === p.setup && S._hand === handOf(p)) Object.assign(p, REST);
    else if (!p.pre && S.cam && S._su === p.setup && S._make !== makeOf(p)) Object.assign(p, REST);
    S.log = S.log || { iso: {}, early: {}, stamps: {}, seen: {}, places: {} }; if (p.setup === 'early' && p.look === 'ride') p.model = 'nucleus'; S.live = !!p.live || !!p.pre && !p.show; S.show = !!p.show; p.live = 0; p.pre = 0; p.show = 0; S._su = p.setup; S._make = makeOf(p); S._hand = handOf(p); S.ts = 0; S.ta = 0; S.hist = [];
    ({ particles: setParticles, number: setNumber, isotopes: setIsotopes, early: setEarly, lamp: setLamp, cloud: setCloud, changing: setChanging })[p.setup](S);
    camFit(S);
  }
  const stepper = { particles: stepParticles, number: stepNumber, isotopes: stepIsotopes, early: stepEarly, lamp: stepLamp, cloud: stepCloud, changing: stepChanging };
  function step(S, dt) { S.ta += dt; stepper[S.p.setup](S, dt); S._hand = handOf(S.p); const k = seenKey(S.p); if (!S.log.seen[k] && ASK[S.p.setup](S).done(S)) S.log.seen[k] = 1; }
  const seenKey = p => viewOf(p) + (p.setup === 'lamp' ? p.tube : p.setup === 'cloud' ? p.catom + p.step : p.setup === 'changing' ? p.mod + p.test : p.setup === 'early' ? p.model : p.setup === 'number' ? p.shelf + p.goal : '');
  const seen = S => !!S.log && !!S.log.seen[seenKey(S.p)];              // has the student watched this one to its end?

  /* ---------- 1. particles ---------- */
  const EKG = { e: 1, p: 2, n: 3 };
  function setParticles(S) {
    const p = S.p, [Z, N] = ATOMS[p.atom]; if (!N && p.take === 'n') p.take = 'e'; p.oe = clamp(Math.round(p.oe), 0, Z); p.op = clamp(Math.round(p.op), 0, Z); p.on = clamp(Math.round(p.on), 0, N);
    const q0 = S.live ? { oe: 0, op: 0, on: 0 } : p; S.at = { Z: Z - q0.op, N: N - q0.on, e: Z - q0.oe }; S.gone = { e: q0.oe, p: q0.op, n: q0.on }; S.fly = null; S.plate = null; S.dive = S.at.e ? 0 : 1; S.cloud = S.at.e ? 1 : 0; S.settled = q0.oe + q0.op + q0.on ? 2 : 0; S.seen = {}; S.pull1 = M.pullOff(Z, N, Z, 'e'); const E = Z - q0.oe; if (q0.oe) S.seen.e = M.pullOff(Z, N, E + 1, 'e'); if (q0.op) S.seen.p = M.pullOff(Z - q0.op + 1, N, E, 'p'); if (q0.on && q0.op < Z) S.seen.n = M.pullOff(Z - q0.op, N - q0.on + 1, E, 'n'); S.last = null; lastPull(S); weighNow(S); S.shown = S.mass;
  }
  /* the pull that took the last piece out, worked out from the atom on the stage and never from an earlier one */
  function lastPull(S) { const a = S.at, k = S.last && S.gone[S.last] ? S.last : ['n', 'p', 'e'].find(q => S.gone[q]) || null; S.last = k; S.loose = k === 'n' && a.Z === 0; S.pullNow = k ? M.pullOff(a.Z + (k === 'p' ? 1 : 0), a.N + (k === 'n' ? 1 : 0), a.e + (k === 'e' ? 1 : 0), k) : NaN; }
  /* what is left on the balance, mass units: the real atom where the nucleus is known, the sum of its pieces where it is not */
  function weighNow(S) { const a = S.at, q = a.Z + a.N > 0 ? M.atomOf(a.Z, a.N, a.e) : null; S.mass = a.Z + a.N === 0 ? a.e * M.MU.e : q && q.holds.known && (q.holds.stable || q.holds.half_s > 1) && isFinite(q.mass_u) ? q.mass_u : a.Z + a.N + a.e * M.MU.e; }
  function stepParticles(S, dt) {
    const p = S.p, [Z, N] = ATOMS[p.atom], cap = { e: Z, p: Z, n: N }, want = { e: Math.min(cap.e, p.oe), p: Math.min(cap.p, p.op), n: Math.min(cap.n, p.on) }; S.ts += dt;
    ['e', 'p', 'n'].forEach(k => { if (S.gone[k] > want[k] && !S.fly) { const d = S.gone[k] - want[k]; S.gone[k] = want[k]; if (k === 'e') S.at.e += d; if (k === 'p') S.at.Z += d; if (k === 'n') S.at.N += d; lastPull(S); weighNow(S); } });
    if (!S.fly) { const k = ['e', 'p', 'n'].find(q => S.gone[q] < want[q]); if (k) { const pull = M.pullOff(S.at.Z, S.at.N, S.at.e, k); S.fly = { k, u: 0 }; S.last = k; S.pullNow = pull; S.loose = k === 'n' && S.at.Z === 0; if (isFinite(pull) && pull > 0 && !S.loose) S.seen[k] = pull; S.gone[k]++; if (k === 'e') S.at.e--; if (k === 'p') S.at.Z--; if (k === 'n') S.at.N--; weighNow(S); S.settled = 0; } }
    if (S.fly) { S.fly.u += dt / 0.9; if (S.fly.u >= 1) { S.plate = { k: S.fly.k, t: 0 }; S.fly = null; } }
    /* between the plates: the true push, slowed so that the proton takes 3 s at the strong setting. The electron is 43 times quicker, so its flight is a flash */
    if (S.plate) { S.plate.t += dt; }
    S.shown += (S.mass - S.shown) * (1 - Math.exp(-dt * 6)); if (!S.fly && Math.abs(S.shown - S.mass) < 0.004) S.settled += dt;
    const no = S.at.e === 0; S.cloud += clamp((no ? 0 : 1) - S.cloud, -dt / 0.8, dt / 0.8); S.empty = no && S.cloud < 0.02 ? (S.empty || 0) + dt : 0; if (S.empty > 1.4) S.dive += clamp(1 - S.dive, 0, dt / 2.4); else if (!no) S.dive += clamp(0 - S.dive, -dt / 0.8, 0);
  }
  const PLSLOW = 3 / 3.2e-7;                                                // a proton at 1000 V crosses in 320 billionths of a second: shown in 3 s

  /* ---------- 2. number ---------- */
  const startOf = p => M.START[p.shelf], nowOf = p => { const s = startOf(p), h = p.shelf === 'heavy', Z = clamp(s[0] + Math.round(h ? p.dp : p.lp), h ? 74 : 1, h ? 82 : 20), N = Math.max(0, s[1] + Math.round(h ? p.dn : p.ln)); return M.numberOf(Z, N, Math.max(0, Z + Math.round(p.de))); };
  function setNumber(S) { const p = S.live ? Object.assign({}, S.p, { dp: 0, dn: 0, lp: 0, ln: 0, de: 0 }) : S.p; S.now = nowOf(p); S.mid = { Z: S.now.Z, N: S.now.N, e: S.now.e }; S.old = S.now; S.dish = S.was = S.now.Z; S.flash = 0; S.move = null; S.wait = null; S.since = 0; S.did = handMoves(p) ? handMoves(p) : null; S.way = p.shelf === 'heavy' ? p.dp || p.dn || p.de : p.lp || p.ln || p.de; S.drift = 0; }
  const handMoves = p => { const h = p.shelf === 'heavy', a = h ? p.dp : p.lp, b = h ? p.dn : p.ln; return a ? 'p' : b ? 'n' : p.de ? 'e' : null; };
  function stepNumber(S, dt) {
    const w = nowOf(S.p), n = S.now, end = to => { S.now = to; S.mid = { Z: to.Z, N: to.N, e: to.e }; S.move = S.wait = null; S.drift = 0; S.since = 0; if (to.Z !== S.dish) { S.was = S.dish; S.dish = to.Z; S.flash = 1; } };
    S.ts += dt; S.since += dt; S.flash = Math.max(0, S.flash - dt / 0.9);
    if (!S.move && !S.wait && (w.Z !== n.Z || w.N !== n.N || w.e !== n.e)) { const k = w.Z !== n.Z ? 'p' : w.N !== n.N ? 'n' : 'e', f = { p: 'Z', n: 'N', e: 'e' }[k], d = w[f] - n[f]; S.did = k; S.way = d; S.since = 0; S.move = { k, d, u: 0, to: k === 'p' ? w : M.numberOf(k === 'n' ? n.Z : n.Z, k === 'n' ? w.N : n.N, k === 'e' ? w.e : n.e) }; if (d < 0) S.mid[f] += d; }
    if (S.move) { S.move.u += dt / 0.8; if (S.move.u >= 1) { const m = S.move, f = { p: 'Z', n: 'N', e: 'e' }[m.k]; if (m.d > 0) S.mid[f] = m.to[f]; if (m.k === 'p' && m.to.e !== S.mid.e) { S.old = S.now; S.now = M.numberOf(m.to.Z, m.to.N, S.mid.e); S.move = null; S.since = 0; S.wait = { u: 0, to: m.to }; } else end(m.to); } }
    if (S.wait) { S.wait.u += dt / 1.1; S.drift = 1 - S.wait.u; if (S.wait.u >= 0.5) S.mid.e = S.wait.to.e; if (S.wait.u >= 1) end(S.wait.to); }
  }

  /* ---------- 3. isotopes ---------- */
  const ELS = { Ne: 10, Cl: 17, B: 5, Al: 13 }, CUP = 41, CUPW = 0.45, BT = p => p.mag / 1000;
  const kindOf = p => p.only === 'mix' || p.el !== 'Ne' ? null : +p.only;
  function setIsotopes(S) { const p = S.p; if (p.el !== 'Ne') p.only = 'mix'; S.B = M.beamNew({ Z: ELS[p.el], seed: 21, only: kindOf(p) }); S.bins = {}; S.inCup = 0; S.cupKind = null; S.dots = []; S.on = 0; S.ghost = p.ghost || 0; p.ghost = 0; S.due = 0; S.magAt = S.mag0 = p.mag; S.voltAt = p.volts; S.beamT = 0; }
  /* a new pull needs a clean plate, also while the lab is paused */
  function wipePlate(S) { const p = S.p; if (Math.abs(p.mag - S.magAt) > 0.01 || p.volts !== S.voltAt) { if (S.beamT > 0.7 && Math.abs(p.mag - S.magAt) > 0.01) S.ghost = S.magAt; S.on = 0; S.magAt = p.mag; S.voltAt = p.volts; S.B.count = {}; S.B.total = 0; S.B.hits = []; S.inCup = 0; S.cupKind = null; S.dots = []; S.beamT = 0; } }
  function stepIsotopes(S, dt) {
    const p = S.p; S.ts += dt; wipePlate(S);
    if (p.beam !== 'on') return; S.beamT += dt;if (S.beamT < 0.7 || S.B.total >= 6000) return; S.due += dt * 170; const n = Math.floor(S.due); if (!n) return; S.due -= n;
    M.beamFire(S.B, n, p.volts, BT(p)); S.B.fresh.forEach(h => { if (h[0] > 6 && h[0] < 58) S.on++; if (S.dots.length < 1400) S.dots.push([h[0], (S.dots.length * 0.61803 % 1), h[1]]); if (Math.abs(h[0] - CUP) < CUPW) { S.inCup++; S.cupKind = h[1]; } }); if (S.inCup >= 5 && S.cupKind != null) S.log.iso[p.el + S.cupKind] = [p.el, S.cupKind, ELS[p.el]];
    if (!S.hist.length || S.B.total - S.hist[S.hist.length - 1][0] >= 40) S.hist.push([S.B.total, M.beamMean(S.B)]);
  }

  /* one rule for a spot, used by the headline, the enlarged plate and the globes: at least three atoms of one kind, on the plate */
  const FILM = 2.6, FILMW = 6.5, spotsOf = S => { const p = S.p, ks = S.B.only != null ? [M.nuclide(ELS[p.el], S.B.only)] : S.B.kinds; return ks.filter(k => k.known && (S.B.count[k.N] || 0) >= 3).map(k => ({ k, x: M.landing_cm(k.mass_u, p.volts, BT(p)) })).filter(o => o.x > 6 && o.x < 58).sort((a, b) => a.x - b.x); };
  const weighed = (S, N) => !!S.log.iso[S.p.el + N];
  /* ---------- 4. early ---------- */
  const HALF = 45, RATE = 20000, MOST = 400000;                             // a glass ring 90 degrees wide, all the way round the beam: it misses nothing at its place
  const inFront = p => p.arm <= HALF;                                       // past the foil: the straight bullets land on it
  const behind = p => p.arm >= 135;                                         // half a ball between gun and foil: it catches every bullet that comes back
  /* a count belongs to the place where the glass stood: the moment it is moved, by ring or slider, running or paused, it starts again */
  const wipe = S => { if (S.p.setup === 'early' && Math.abs(S.p.arm - S.armAt) > 0.5) { S.armAt = S.p.arm; S.count = 0; S.n0 = S.G.fired; S.spots = []; S.flash = []; S.backs = []; } return S; };
  const placeKey = p => p.metal + '|' + p.um + '|' + p.model;
  function setEarly(S) { const p = S.p; S.G = M.streamNew({ seed: 12, metal: p.metal, um: p.um, model: p.model }); S.spots = []; S.count = 0; S.n0 = 0; S.look = {}; S.flash = []; S.shots = []; S.shot = null; S.rideT = 0; S.R = M.ride({ metal: p.metal, seed: 4, n: 3 }); S.armAt = p.arm; S.backs = []; }
  function stepEarly(S, dt) {
    const p = S.p, G = S.G, r = G.r; S.ts += dt; if (p.look === 'ride') { S.rideT += dt; return; }
    wipe(S);      // a moved glass is wiped clean
    S.flash = S.flash.filter(f => (f.t += dt) < 0.5); S.backs = S.backs.filter(f => (f.t += dt) < 1.6);
    if (p.look === 'atom') { if (S.shot) { S.shot.u += dt / 1.3; if (S.shot.u >= 1) { S.shots.push(S.shot); if (S.shots.length > 24) S.shots.shift(); S.shot = null; } } return; }
    if (p.gun !== 'on' || G.fired - S.n0 >= MOST) return; const n = Math.round(dt * RATE), a = Math.max(0, p.arm - HALF), b = p.arm + HALF, h0 = a < 15 ? G.hist.slice(0, 15) : null; M.streamFire(G, n);
    const hit = []; if (h0) { let k = 0; for (let d = Math.ceil(a); d < 15; d++) k += G.hist[d] - h0[d]; S.count += k; for (let i = 0; i < Math.min(k, 9); i++) hit.push({ deg: a + (15 - a) * Math.sqrt(r()) * 0.7, az: 6.2832 * r() }); }
    G.fresh.forEach(f => { if (f.deg < a || f.deg > b) return; S.count++; hit.push({ deg: f.deg, az: f.az }); if (f.deg > 90) S.backs.push({ deg: f.deg, az: f.az, t: 0 }); });
    hit.forEach(q => { if (S.spots.length < 900) S.spots.push(q); S.flash.push({ deg: q.deg, az: q.az, t: 0 }); }); if (S.flash.length > 14) S.flash.splice(0, S.flash.length - 14);
    const L = S.log.places[placeKey(p)] = S.log.places[placeKey(p)] || {}; L[Math.round(p.arm)] = [S.count, G.fired - S.n0]; S.log.early[placeKey(p)] = [p.metal, p.um, p.model, G.fired, G.back];
  }
  /* one aimed shot at one atom: the path solved step by step */
  function shootOne(S) { const p = S.p, R = M.FOIL[p.metal].R_pm * 1e3, b = p.aim / Math.pow(10, p.zoom) * R; S.shot = Object.assign(M.shoot({ metal: p.metal, b_fm: Math.max(0.01, Math.abs(b)), model: p.model }), { u: 0, b, sg: b < 0 ? -1 : 1 }); S.nShots = (S.nShots || 0) + 1; }

  /* ---------- 5. lamp ---------- */
  function setLamp(S) { const p = S.p; S.sp = M.spectrum(p.tube); S.found = {}; S.eyeAt = p.eye; S.warm = p.lamp === 'on' && !S.live ? 1 : 0; S.lad = { n: 1, at: 1, q: [], t: 0, say: '', fly: null }; S.kr = M.rng(8); S.wave = null; S.cross = false; S.lo = S.hi = p.eye; S.lit = false; if (S.show && p.lamp === 'on') { S.lit = true; S.lo = 400; S.hi = 700; S.cross = true; S.sp.lines.forEach(l => { if (l.nm > 397 && l.nm < 703) S.found[l.nm] = l; }); } }
  function stepLamp(S, dt) {
    const p = S.p; S.ts += dt; S.warm += clamp((p.lamp === 'on' ? 1 : 0) - S.warm, -dt / 0.4, dt / 0.6);
    if (S.warm > 0.6 && !S.lit) { S.lit = true; S.lo = S.hi = S.eyeAt = p.eye; } if (S.warm > 0.6) { const a = Math.min(S.eyeAt, p.eye) - 3, b = Math.max(S.eyeAt, p.eye) + 3; S.sp.lines.forEach(l => { if (l.nm > a && l.nm < b) S.found[l.nm] = l; }); S.lo = Math.min(S.lo, p.eye); S.hi = Math.max(S.hi, p.eye); if (S.lo <= 402 && S.hi >= 690) S.cross = true; } S.eyeAt = p.eye;
    const l = S.lad; l.t += dt;
    if (l.up) { l.up.u += dt / 0.7; if (l.up.u >= 1) { const e = l.up; l.up = null; if (e.miss) { l.at = 1; } else if (e.out) { l.at = 99; l.t = 0; } else { l.at = e.to; l.q = e.falls.slice(); l.t = 0; } } }
    else if (l.at === 99) { if (l.t > 2.2) { l.at = 1; l.say = ''; } }
    else if (l.q.length && l.t > 0.8) { const f = l.q[0]; if (!l.down) l.down = { u: 0, f }; l.down.u += dt / 0.6; if (l.down.u >= 1) { l.at = f.to; l.q.shift(); l.down = null; l.t = 0; l.ray = { f, t: 0 }; l.say = f.seen ? 'from step ' + f.from + ' to step ' + f.to + ': ' + nameOf(f.nm) + ' light' : 'from step ' + f.from + ' to step ' + f.to + ': light no eye can see'; S.fell = S.fell || {}; S.fell[Math.round(f.nm)] = f; } }
    if (l.ray && (l.ray.t += dt) > 2.4) l.ray = null;
  }
  const nameOf = nm => nm > 620 ? 'red' : nm > 590 ? 'orange' : nm > 565 ? 'yellow' : nm > 505 ? 'green' : nm > 475 ? 'blue-green' : nm > 440 ? 'blue' : 'violet';
  /* a kick lifts the electron as high as it can reach, and there it waits: the student chooses where it falls */
  function kickIt(S) { const l = S.lad; if (l.up || l.down || l.q.length || l.at !== 1) return; const e = S.p.kick, k = M.kick(e), to = Math.min(6, k.top); l.kicks = (l.kicks || 0) + 1; l.up = k.out ? { u: 0, out: true } : to < 2 ? { u: 0, miss: true } : { u: 0, to, falls: [] }; l.say = k.out ? 'too hard: the electron leaves the atom' : to < 2 ? 'too weak for the first step: it does not climb at all' : 'on step ' + to + ': tap a lower step to let it fall'; S.kicked = l.up; }
  function fallTo(S, k) { const l = S.lad; if (l.up || l.down || l.q.length || l.at === 99 || !(k < l.at)) return; const nm = M.fall_nm(l.at, k); l.q = [{ from: l.at, to: k, nm, seen: nm > 380 && nm < 750 }]; l.t = 1; }

  /* ---------- 6. cloud ---------- */
  const MANY = 6000;
  function setCloud(S) { const p = S.p; S.cr = M.rng(17); S.dots = []; S.tries = 0; S.clicks = 0; S.click = 0; S.pulse = 0; S.due = 0; while (!S.live && S.dots.length < Math.min(MANY, p.catches)) S.dots.push(M.catchOne(S.cr, p.catom, p.step)); S.mine = []; S.netLog = []; S.last = 0; S.pulls = 0; S.nwAt = p.nw; { const R = NETR(p), q = Math.hypot(p.nx, p.nz); if (q > R) { p.nx *= R / q; p.nz *= R / q; } } }
  function stepCloud(S, dt) {
    const p = S.p; S.ts += dt; S.pulse = Math.max(0, S.pulse - dt / 0.7); const want = Math.min(MANY, Math.round(p.catches)); if (S.dots.length > want) S.dots.length = want;
    if (S.dots.length < want) { const n = S.dots.length; S.due += dt * (n < 12 ? 3.2 : n < 120 ? 40 : 1200); while (S.due >= 1 && S.dots.length < want) { S.due -= 1; S.dots.push(M.catchOne(S.cr, p.catom, p.step)); } if (S.dots.length === want) S.due = 0; }
  }
  const NETR = p => (p.catom === 'helium' ? 0.135 : p.step === '1s' ? 0.21 : p.step === '2s' ? 0.62 : 0.80) * 0.62;                       // a new atom never leaves the net outside the glass
  const BURST = 500;
  /* pulls can be compared only with the same net: another size starts a clean picture; a second pull in one place replaces the first */
  const netSame = S => { if (S.nwAt !== S.p.nw) { S.nwAt = S.p.nw; S.mine = []; S.last = 0; S.tries = S.clicks = 0; S.pulls = 0; } return S; };
  /* one pull of the trigger: 500 fresh atoms, one look at each. Every electron that is inside the net at that moment clicks and leaves a dot */
  function tryNet(S) {
    netSame(S); const p = S.p, two = p.catom === 'helium', at = [p.nx, p.nz]; S.mine = S.mine.filter(q => Math.hypot(q[3] - at[0], q[4] - at[1]) > 0.012 * (p.step === '1s' ? 1 : 3)); let k = 0; for (let i = 0; i < BURST; i++) { let got = null; for (let j = 0; j < (two ? 2 : 1); j++) { const q = M.catchOne(S.cr, p.catom, p.step); if (Math.hypot(q[0] - p.nx, q[1], q[2] - p.nz) < p.nw) got = q; } if (got) { k++; if (S.mine.length < 4000) S.mine.push([got[0], got[1], got[2], at[0], at[1]]); } }
    S.pulls++; S.tries += BURST; S.clicks += k; S.last = k; S.pulse = 1; S.click = k ? 1 : -1; const d = Math.hypot(p.nx, p.nz), e = S.netLog.find(q => Math.abs(q[0] - d) < 0.006 && q[3] === p.nw); if (e) { e[1] += BURST; e[2] += k; } else S.netLog.push([d, BURST, k, p.nw]);
  }

  /* ---------- 7. changing ---------- */
  const RUNT = 7, SLOWT = r0 => M.lifeOf(r0);
  function setChanging(S) { S.go = 0; S.stamp = null; S.done = false; S.pt = { r: 1, turns: 0, gone: false }; S.ang = 0; S.trail = []; S.say = M.verdict(S.p.mod, S.p.test); S.stampT = 0; }
  function stepChanging(S, dt) {
    const p = S.p; S.ts += dt; S.go += dt; if (S.stampT > 0) S.stampT = Math.max(0, S.stampT - dt / 0.5);
    if (p.mod === 'planets' && p.test === 'light') { const T = M.lifeOf(M.A0), u = clamp(S.go / (RUNT * p.slow), 0, 1); S.pt = M.planetAt(u * T, M.A0); S.ang += dt * 7 / Math.pow(Math.max(0.12, S.pt.r / M.A0), 1.5); S.age = u * T; if (S.pt.gone || u >= 1) { S.pt.gone = true; S.done = true; } } else { S.ang += dt * 5; if (S.go > 4) S.done = true; }
  }
  function stampIt(S, yes) { if (!S.done) return; const p = S.p, right = M.fits(p.mod, p.test); S.stamp = { yes, ok: yes === right }; S.stampT = 1; S.log.stamps[p.mod + p.test] = { yes, ok: yes === right }; }

  /* ============================================================
     THE STAGES — GL3 (docs/GL3_GUIDE.md); the apparatus is in a3-g7a.js and a3-g7a-2.js. Each scene is
     built once per geometry and moved every frame from the run.
     ============================================================ */
  const BG = '#0C121C', kit = () => window.KITMS, A7 = () => window.A3_7A, nar = g => g.w < 480;
  const hsh = (i, k) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), lerp = (a, b, k) => a + (b - a) * k;
  const cap = t => t[0].toUpperCase() + t.slice(1), many = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
  const NAMES = { H: 'hydrogen', He: 'helium', Li: 'lithium', C: 'carbon' }, PIECE = { e: 'electron', p: 'proton', n: 'neutron' };
  /* a big number in words */
  const words = v => { if (v < 1e6) { const k = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return (Math.round(v / k) * k).toLocaleString('en-US'); } const U = [[1e15, ' million billion'], [1e12, ' thousand billion'], [1e9, ' billion'], [1e6, ' million']]; for (const [k, w] of U) if (v >= k) { const x = v / k; return (x >= 100 ? Math.round(x / 10) * 10 : x >= 10 ? Math.round(x) : +x.toFixed(1)) + w; } };
  const COLN = 'colour is only paint';

  /* names with a fixed place: a label with a box stands outside that box, on the first of its sides (l r t b) that is free, and never
     over the things in `clear`. If no side is free it is left to the engine, or dropped when `drop` is set. */
  function names(g, S, list, clear) {
    if (g.labels === false) return; const G = window.GL3, ctx = g.ctx, fs = g.w < 640 ? 11 : 12.5, top = 62, F = 'px "IBM Plex Sans",sans-serif', out = [];
    const flat = B => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { const q = G.at(S, [B[i & 1][0], B[i >> 1 & 1][1], B[i >> 2 & 1][2]]); if (!q.ok) return null; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); } return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; };
    const hit = (u, v) => u.x < v.x + v.w && u.x + u.w > v.x && u.y < v.y + v.h && u.y + u.h > v.y, taken = (clear || []).map(flat).filter(Boolean).concat([{ x: 0, y: 0, w: g.w, h: top }, { x: 0, y: g.h - 36, w: Math.min(g.w, 460), h: 36 }]), rest = []; ctx.save();
    list.forEach(l => {
      if (!l.box || !l.text) { rest.push(l); return; } const R = flat(l.box); if (!R) return; const cl = (v, a, b) => Math.max(a, Math.min(b, v)), x0 = cl(R.x, 0, g.w), x1 = cl(R.x + R.w, 0, g.w), y0 = cl(R.y, top, g.h), y1 = cl(R.y + R.h, top, g.h), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      ctx.font = '600 ' + fs + F; let w = ctx.measureText(l.text).width; if (l.sub) { ctx.font = '500 ' + (fs - 1.5) + F; w = Math.max(w, ctx.measureText(l.sub).width); } w += 16; const h = l.sub ? fs * 2.5 + 7 : fs + 10; let b = null;
      find: for (const s of l.side) for (const d of [12, 26, 96]) for (const k of [0, -0.5, 0.5, -1, 1]) { const c = s === 't' ? { x: mx - w / 2 + k * w, y: y0 - d - h } : s === 'b' ? { x: mx - w / 2 + k * w, y: y1 + d } : s === 'l' ? { x: x0 - d - w, y: my - h / 2 + k * h * 1.4 } : { x: x1 + d, y: my - h / 2 + k * h * 1.4 }; c.w = w; c.h = h; if (c.x < 6 || c.x + w > g.w - 6 || c.y < top + 2 || c.y + h > g.h - 6 || taken.some(t => hit(c, t))) continue; b = c; b.s = s; break find; }
      if (!b) { if (!l.drop) rest.push(Object.assign({}, l, { side: l.side[0] })); return; } taken.push(b); let P = null; if (l.to) { const q = G.at(S, l.to); if (q.ok) P = [q.x, q.y]; } if (!P) P = b.s === 't' || b.s === 'b' ? [cl(b.x + w / 2, x0, x1), b.s === 't' ? y0 : y1] : [b.s === 'l' ? x0 : x1, cl(b.y + h / 2, y0, y1)]; out.push([l, b, P]);
    });
    out.forEach(([l, b, P]) => { const c = l.colour || '#E7EDFB', tx = Math.max(b.x + 6, Math.min(b.x + b.w - 6, P[0])), ty = Math.max(b.y, Math.min(b.y + b.h, P[1])); ctx.strokeStyle = 'rgba(5,8,15,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(P[0], P[1]); ctx.lineTo(tx, ty); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(P[0], P[1], 2.6, 0, TAU); ctx.fill(); });
    out.forEach(([l, b]) => { const c = l.colour || '#E7EDFB'; ctx.fillStyle = 'rgba(9,13,23,.86)'; ctx.strokeStyle = 'rgba(150,170,210,.28)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 6); ctx.fill(); ctx.stroke(); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.font = '600 ' + fs + F; ctx.fillText(l.text, b.x + 8, b.y + (l.sub ? fs * 0.5 + 6 : b.h / 2)); if (l.sub) { ctx.fillStyle = '#A9B6D0'; ctx.font = '500 ' + (fs - 1.5) + F; ctx.fillText(l.sub, b.x + 8, b.y + fs * 1.5 + 9); } }); ctx.restore();
    G.labels(g, S, rest, { avoid: out.map(o => o[1]) });
  }

  /* ---------- 1. an atom on a balance, and two charged plates ---------- */
  const GX = -0.115, GR = 0.080, PX = 0.205, PH = 0.115, GZ = 0.0555 + 0.052 + GR;
  function atomParts(S) { const a = S.at, t = S.ta, out = []; for (let i = 0; i < a.e; i++) out.push(electronAt(i, S)); return out; }
  /* where each electron is drawn this moment: a new likely place several times a second, never a path */
  function electronAt(i, S) { const [Z] = ATOMS[S.p.atom], tick = Math.floor(S.ta * 2.2 + i * 0.37), q = k => hsh(tick * 7 + i * 131, k), R = GR * 0.52 * (Z > 2 && i < 2 ? 0.28 : 1), c = 2 * q(1) - 1, s = Math.sqrt(1 - c * c), a = TAU * q(2), r = R * (0.35 + 0.75 * q(3)); return [Math.cos(a) * s * r, Math.sin(a) * s * r, c * r]; }
  /* how wide the atom still is, against the whole one: one rule for the glow, the sparks and the readout */
  const widthLeft = S => { const a = S.at, w = ATOMS[S.p.atom], R = (Z, N) => M.atomOf(Z, N, a.e).width_pm; return !a.e ? 0 : !a.Z ? 1 : Math.min(1, Math.max(R(a.Z, a.N), a.Z < a.e ? R(a.e, a.N) : 0) / M.atomOf(w[0], w[1], w[0]).width_pm); };      // fewer protons than electrons: they are held more loosely, so it is never drawn narrower than the whole atom of so many electrons
  function drawParticles(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), a = S.at;
    const sc = G.scene(S, 'particles' + n, K => {
      K.lab({ w: 1.1, d: 0.6, top: 'slate', room: 0.5 }); const ba = K.balance({ at: [GX, 0, 0] }), gl = A.globe(K, GR, { at: [GX, 0.02, 0.0555] }), hz = A.haze(K, GR * 0.985, '#5EA8FF', { in: gl.in }), nu = A.nucleus(K, 14, { in: gl.in }), el = [0, 1, 2, 3, 4, 5].map(() => A.spark(K, 0.0058, { in: gl.in })), nl = K.lamp('#FF9C7A', 0, { in: gl.in, at: [0, -0.02, 0], range: 0.3 });
      const pl = A.plates(K, 0.130, PH, { at: [PX, 0, 0] }), fe = A.spark(K, 0.0075), fp = K.sphere(0.0085, 'gloss', { m: { color: A.PAINT.p, roughness: 0.3 } }), fn = K.sphere(0.0085, 'gloss', { m: { color: A.PAINT.n, roughness: 0.3 } }), tr = A.ribbon(K, 40, 0.0014, '#FFFFFF', {}), mt = K.meter(n ? 'PULL' : 'PULL (1st ELECTRON = 1)', { at: [0.072, -0.110, 0], w: 0.104, h: 0.056, tilt: 0.5 }), wt = K.meter('BALANCE', { at: [GX, -0.150, 0], w: 0.104, h: 0.056, tilt: 0.55 });
      return s => {
        const q = s.at, d = ease(s.dive), A0 = q.Z + q.N; { const wr = widthLeft(s) * (q.Z ? 1 : 1.6); hz.set(GR * 0.40 * wr, (q.Z ? 1.15 : 0.35) * s.cloud, '#5EA8FF'); } const r0 = s.p.truth && s.cloud > 0.02 ? 0.00006 : 0.0030, r1 = A0 > 1 ? Math.min(0.0200, 0.042 / Math.cbrt(A0)) : 0.022, r = s.cloud > 0.02 ? r0 : r1 * d; nu.visible = r > 1e-5; if (nu.visible) nu.show(q.Z, q.N, r, s.ta, 0.05 + 0.10 * d); nl.intensity = 0.02 * d;
        el.forEach((e, i) => { const on = i < q.e; e.visible = on; if (on) { const u = s.ta * 2.2 + i * 0.37, f = u - Math.floor(u); { const wr = widthLeft(s) * (q.Z ? 1 : 1.6), P = electronAt(i, s); e.position.set(P[0] * wr, P[1] * wr, P[2] * wr); } e.power(Math.sin(Math.PI * f)); } });
        gl.plate.write(s.p.truth ? ['TRUE SCALE', 'magnified ' + words(magOf(s)) + ' times'] : [q.Z ? NAMES[s.p.atom].toUpperCase() + (q.Z !== ATOMS[s.p.atom][0] ? ', once' : '') : '– –', 'magnified ' + words(magOf(s)) + ' times']);
        ba.show(' ', ' '); wt.show(s.shown.toFixed(1), 'units', '#7CF0B0', ''); const k = s.last, u = s.pullNow / s.pull1; mt.show(!k ? '– –' : s.loose ? 'none' : u > 0 ? (u < 100 ? String(+u.toFixed(u < 9.95 ? 1 : 0)) : words(u)) : '– –', !k || s.loose || !(u > 0) || Math.abs(u - 1) < 0.05 ? '' : 'times', k === 'e' ? '#8FE0FF' : '#FFB27A', '');
        const v = s.p.volt === 'off' ? 0 : s.p.volt === 'weak' ? 1 : 2; pl.volt(v); pl.field(v); fe.visible = fp.visible = fn.visible = tr.visible = false;
        if (s.fly) { const u = ease(s.fly.u), o = { e: fe, p: fp, n: fn }[s.fly.k], P = mix([GX, 0, GZ], [PX, -0.002, pl.mid], u); P[2] += 0.05 * Math.sin(Math.PI * u); o.visible = true; o.position.set(...P); if (s.fly.k === 'e') fe.power(1); }
        else if (s.plate) { const w = plateNow(s), o = { e: fe, p: fp, n: fn }[s.plate.k]; o.visible = true; o.position.set(PX, -0.002, w.z); if (s.plate.k === 'e') fe.power(1); if (Math.abs(w.y) > 0.001 && s.plate.k !== 'n') { tr.visible = true; tr.set([[PX, 0.006, pl.mid], [PX, 0.006, w.z]]); } }
      };
    }, { env: 0.34, key: 1.5, focus: [0.02, 0, 0.12], radius: 0.42, frame: [[-0.230, -0.175, 0], [0.290, 0.07, 0.272]], frameN: n ? [[-0.210, -0.175, 0], [0.285, 0.06, 0.272]] : null, view: { theta: -1.5, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG });
    const Z0 = ATOMS[p.atom][0], N0 = ATOMS[p.atom][1], hid = !a.e && S.dive < 0.4, free = !S.fly && !hid, gz = GZ, big = S.dive > 0.95 ? 0.040 : 0.010;
    if (free && a.e) G.handle(g, S, [GX - 0.040, -0.01, gz + 0.036], 'e'); if (free && a.Z) G.handle(g, S, [GX - big - 0.012, -0.02, gz - 0.010 - big * 0.4], 'p', { r: 11 }); if (free && a.N) G.handle(g, S, [GX + big + 0.012, -0.02, gz - 0.010 - big * 0.4], 'n', { r: 11 });
    const w = S.plate && !S.fly ? plateNow(S) : null;
    names(g, S, [{ at: [GX - 0.040, -0.01, gz + 0.036], text: a.e ? 'electron −' : null, side: 'l', r: 6, colour: '#8FE0FF' }, { at: [GX - big - 0.012, -0.02, gz - 0.010 - big * 0.4], text: a.Z && !hid ? 'proton +' : null, side: 'l', r: 6, colour: '#FFB3A0' }, { at: [GX + big + 0.012, -0.02, gz - 0.010 - big * 0.4], text: a.N && !hid ? 'neutron' : null, side: 'r', r: 6, colour: '#C9D5E8' },
      { at: [GX + 0.030, 0, gz + 0.072], text: !a.Z && a.N && a.e ? (a.N === 1 ? 'a loose neutron, drawn far too large' : 'loose neutrons, drawn far too large') : a.Z + a.N === 0 && a.e ? 'no nucleus: nothing holds ' + (a.e === 1 ? 'it' : 'them') : p.truth && S.cloud > 0.5 ? (n ? 'true scale: too small to see' : 'true scale: the nucleus is far too small to see') : S.cloud > 0.5 ? 'nucleus drawn ' + words(tooBig(p.atom)) + ' times too large' : a.Z + a.N ? (S.dive < 0.03 ? 'it looks empty' : S.dive < 0.9 ? 'moving in' : a.Z + a.N === 1 && !a.Z ? 'one loose neutron' : 'the nucleus, at last') : 'nothing is left', sub: S.cloud > 0.5 ? COLN : a.Z + a.N && S.dive < 0.03 ? 'the nucleus is still there, far too small to see' : 'magnified ' + words(magOf(S)) + ' times', side: 't' },
      { box: [[PX - 0.080, -0.035, 0], [PX + 0.080, 0.035, 0.150]], to: [PX, -0.002, w ? w.z : 0.075], at: [PX, -0.002, w ? w.z : 0.075], text: w ? (S.plate.k === 'n' ? (n ? 'neutron: no pull' : 'neutron: neither plate pulls it') : PIECE[S.plate.k] + (p.volt === 'off' ? ': nothing pulls it' : w.done ? (S.plate.k === 'e' ? ': at the + plate' : ': at the − plate') : ': on its way')) : null, sub: w && w.sub, side: n ? 't' : 'rt' }], [[[GX - GR * 0.9, -0.02, GZ - GR * 0.9], [GX + GR * 0.9, 0.02, GZ + GR * 0.9]]]);
    const out = Z0 - a.e, left = a.Z + a.N, bal = 'The balance ' + (S.gone.p + S.gone.n ? 'reads ' + S.mass.toFixed(1) : 'has not moved');
    K0.header(g, S.gone.e + S.gone.p + S.gone.n === 0 ? cap(NAMES[p.atom]) + (n ? '' : p.atom === 'H' ? ': 1 proton and 1 electron' : ': ' + many(Z0, 'proton') + ', ' + many(N0, 'neutron') + ', ' + many(Z0, 'electron')) + (n ? ': t' : '. T') + 'ake the ' + PIECE[p.take] + ((p.take === 'n' ? N0 : Z0) === 1 ? '' : 's') + ' out' :
      S.gone.p + S.gone.n === 0 && a.e > 0 ? (out === 1 ? 'One electron out. ' : out + ' electrons out. ') + bal : a.e === 0 && left && S.gone.p + S.gone.n === 0 ? (S.dive < 0.5 ? 'The last electron is out, and the atom has vanished' : 'The electrons gave the atom its size. The nucleus gives it its mass') :
      left ? 'Left: ' + [a.Z && many(a.Z, 'proton'), a.N && many(a.N, 'neutron'), a.e && many(a.e, 'electron')].filter(Boolean).join(', ') + '. The balance reads ' + S.mass.toFixed(1) : a.e ? 'Only ' + many(a.e, 'electron') + ' left, and nothing to hold ' + (a.e === 1 ? 'it' : 'them') : 'Every piece is out. An atom is nothing but these',
      seen(S) ? 'a proton weighs 1 unit, a neutron 1, an electron about 1/1,800' : S.gone.e + S.gone.p + S.gone.n ? 'at the start the whole atom weighed ' + M.atomOf(Z0, N0, Z0).mass_u.toFixed(1) + ' units' : (n ? p.atom === 'H' ? '1 proton, 1 electron · ' : many(Z0, 'proton') + ', ' + many(N0, 'neutron') + ', ' + many(Z0, 'electron') + ' · ' : '') + 'the whole atom weighs ' + M.atomOf(Z0, N0, Z0).mass_u.toFixed(1) + (n ? '' : ' units, and a hydrogen atom 1.0'));
  }
  const drawnR = { H: 53, He: 31, Li: 152, C: 77 };
  /* how much the globe magnifies: the atom to fill it, then, once the electrons are gone, the nucleus */
  function magOf(S) { const w = drawnR[S.p.atom] * 1e-12, m0 = GR * 0.80 / w, A = Math.max(1, S.at.Z + S.at.N), m1 = 0.034 / (1.2e-15 * Math.cbrt(A)); return Math.pow(10, lerp(Math.log10(m0), Math.log10(m1), ease(S.dive))); }
  const tooBig = k => { const [Z, N] = ATOMS[k], s = M.sizeOf(k); return 0.0030 * Math.cbrt(Z + N) * 1.15 / (GR * 0.80 / s.ratio); };
  /* the piece between the plates: true push, slowed so that a proton takes 3 s at the strong setting */
  function plateNow(S) { const q = { e: -1, p: 1, n: 0 }[S.plate.k], m = { e: M.MU.e, p: M.MU.p, n: M.MU.n }[S.plate.k], V = M.PLATES[S.p.volt], t = S.plate.t / PLSLOW, y = M.plateAt(q, m, V, t), z0 = 0.016 + PH / 2 + 0.004, h = PH / 2 - 0.012; return { y, z: z0 - y / 0.05 * h, done: Math.abs(y) >= 0.0499, sub: S.plate.k === 'n' ? 'it has no charge' : !V ? 'the plates are off' : S.plate.k === 'e' ? '43 times quicker than a proton' : 'slowed 9 million times' }; }

  /* ---------- 2. one piece in or out of a mercury atom ---------- */
  const NG = 0.092, NX = 0.055, SX = -0.150, BX = 0.225;
  function drawNumber(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), w = S.now, hv = p.shelf === 'heavy';
    const sc = G.scene(S, 'number' + n, K => {
      K.lab({ w: 1.1, d: 0.6, top: 'slate', room: 0.5 }); const sm = A.sample(K, { at: [SX, 0, 0] }); sm.scale.setScalar(1.35); const gl = A.globe(K, NG, { at: [NX, 0.02, 0] }), hz = A.haze(K, NG * 0.985, '#5EA8FF', { in: gl.in }), nu = A.nucleus(K, 230, { in: gl.in }), el = []; for (let i = 0; i < 24; i++) el.push(A.spark(K, 0.0034, { in: gl.in }));
      const bl = A.block(K, 0.115, { at: [BX, 0.02, 0], rot: [0, 0, -0.22] }), mv = { p: K.sphere(0.0072, 'gloss', { m: { color: A.PAINT.p } }), n: K.sphere(0.0072, 'gloss', { m: { color: A.PAINT.n } }), e: A.spark(K, 0.006) }, fl = K.glow('#FFFFFF', 0.34, { at: [SX, -0.03, 0.05], alpha: 0 }), dr = A.spark(K, 0.006);
      K.box([0.130, 0.040, 0.006], 'steel', { at: [NX, -0.135, 0.003], bevel: 0.002 }); [['p', -0.042], ['n', 0], ['e', 0.042]].forEach(([k, x]) => k === 'e' ? A.spark(K, 0.006, { at: [NX + x, -0.135, 0.016] }).power(0.9) : K.sphere(0.0085, 'gloss', { at: [NX + x, -0.135, 0.0145], m: { color: A.PAINT[k] } }));
      return s => {
        const q = s.now, m = s.mid, A0 = m.Z + m.N, R = A0 > 60 ? 0.0060 : 0.0060 + 0.0035 * (1 - A0 / 60); nu.show(m.Z, m.N, R, s.ta, 0.04); hz.set(NG * 0.36, 1.0 * clamp(0.35 + m.e / 40, 0.35, 1.2), '#5EA8FF');
        el.forEach((e, i) => { const on = i < Math.min(m.e, 24); e.visible = on; if (!on) return; const u = s.ta * 1.7 + i * 0.29, f = u - Math.floor(u), tk = Math.floor(u), h = k => hsh(tk * 7 + i * 131, k), c = 2 * h(1) - 1, sn = Math.sqrt(1 - c * c), a = TAU * h(2), r = NG * (0.42 + 0.46 * h(3)); e.position.set(Math.cos(a) * sn * r, Math.sin(a) * sn * r, c * r); e.power(Math.sin(Math.PI * f) * 0.9); });
        const E = M.element(s.flash > 0.5 ? s.was : s.dish); sm.show(E); fl.material.depthTest = false; fl.renderOrder = 20; fl.material.opacity = Math.pow(Math.sin(Math.PI * clamp(s.flash, 0, 1)), 0.6); fl.material.color.set('#FFFFFF');
        bl.visible = !n; bl.show(q.Z, q.sym, q.name, q.e === q.Z ? 0 : q.Z - q.e, q.nucleus.known ? many(q.N, 'neutron') + ' · ' + many(q.e, 'electron') : 'does not hold together');
        gl.plate.write([q.name.toUpperCase() + ', ONE ATOM', 'nucleus drawn thousands of times too large']);
        Object.keys(mv).forEach(k => { mv[k].visible = !!s.move && s.move.k === k; }); if (s.move) { const u = ease(s.move.u), home = [NX, 0, gl.zc], tray = [NX + { p: -0.042, n: 0, e: 0.042 }[s.move.k], -0.135, 0.018], v = s.move.d < 0 ? mix(home, tray, u) : mix(tray, home, u); v[2] += 0.04 * Math.sin(Math.PI * u); mv[s.move.k].position.set(...v); if (s.move.k === 'e') mv.e.power(1); }
        dr.visible = s.drift > 0 && s.drift < 1 && !!s.wait; if (dr.visible) { const u = 1 - s.drift, o = s.way < 0 ? u : 1 - u; dr.position.set(NX + 0.05 + 0.16 * o, -0.02, gl.zc + 0.05 + 0.10 * o); dr.power(1 - o * 0.6); }
      };
    }, { env: 0.42, key: 1.8, focus: [0.02, 0, 0.1], radius: 0.45, frame: [[-0.235, -0.165, 0], [0.295, 0.07, 0.245]], frameN: n ? [[-0.225, -0.165, 0], [0.155, 0.07, 0.250]] : null, view: { theta: -1.5, phi: 0.20 } });
    G.draw(g, S, sc, { bg: BG });
    const zc = 0.052 + NG, Hs = [['p', -0.032, 0.004, 'proton'], ['n', 0.012, -0.046, 'neutron'], ['e', -0.045, 0.052, 'electron']]; if (!S.move && !S.wait) { Hs.forEach(([k, x, z]) => { if (k === 'n' ? w.N : k === 'e' ? w.e : w.Z > (hv ? 74 : 1)) G.handle(g, S, [NX + x, -0.045, zc + z], k + '-', { r: 11 }); }); [['p', -0.042], ['n', 0], ['e', 0.042]].forEach(([k, x]) => { if (S.did) G.handle(g, S, [NX + x, -0.135, 0.015], k + '+', { r: 10 }); }); }
    const dz = S.flash > 0.5 ? S.was : S.dish, dl = M.element(dz), nm = w.name, was = S.did && S.since < 60, nu = w.nucleus, odd = !nu.known ? 'such a nucleus does not hold together' : nu.lasts === 'stable' ? 'this nucleus lasts for ever' : 'this kind falls apart: half of it is gone in ' + nu.clock;
    names(g, S, Hs.map(([k, x, z, t]) => ({ box: [[NX + x - 0.001, -0.046, zc + z - 0.001], [NX + x + 0.001, -0.044, zc + z + 0.001]], at: [NX + x, -0.045, zc + z], text: k === 'n' && !w.N ? null : (n && S.did ? k : t) + (k === 'p' ? ' +' : k === 'e' ? ' −' : ''), side: G.at(S, [NX + x, -0.045, zc + z]).x < G.at(S, [NX, 0, zc]).x ? 'lbt' : 'rbt', r: 6, colour: { p: '#FFB3A0', n: '#C9D5E8', e: '#8FE0FF' }[k] })).concat([{ box: [[SX - 0.055, -0.02, 0], [SX + 0.055, 0.02, dl.state === 'gas' ? (n ? 0.152 : 0.160) : 0.085]], to: dl.state === 'gas' ? [SX, 0, 0.152] : undefined, at: [SX, -0.02, 0.085], text: (n ? dz + ' ' + dl.sym + ' · ' : '') + dl.name + (dl.state === 'gas' && !n ? ', a gas' : ''), sub: n && dl.state === 'gas' ? (dl.glow ? 'a glowing gas' : 'a gas') : dl.look.replace(/; glows.*/, dl.glow ? ', glowing in a tube' : ''), side: 'tlb' }, { box: [[NX - 0.066, -0.155, 0], [NX + 0.066, -0.115, 0.025]], at: [NX, -0.155, 0.006], text: 'spare pieces', sub: S.did ? 'tap to push one in' : null, side: 'lb' }]), [[[NX - 0.035, -0.035, zc - 0.035], [NX + 0.035, 0.035, zc + 0.035]], [[BX - 0.05, -0.02, 0], [BX + 0.05, 0.02, 0.12]]]);
    const aim = p.shelf === 'heavy' ? 'gold' : 'boron', busy = S.move || S.wait;
    K0.header(g, !S.did || S.ts <= 0 ? 'An atom of ' + nm + '. ' + ((p.shelf === 'heavy' ? p.dp : p.lp) > 0 ? 'Push protons in' : p.goal === 'element' ? 'Make ' + aim + ' of it' : p.goal === 'light' ? 'Make it lighter, but still ' + nm : 'Give it a + charge') : S.wait ? w.Z + (w.Z === 1 ? ' proton: ' : ' protons: ') + (n ? nm + '!' : 'this is ' + nm + ' now. ' + (S.way < 0 ? 'One electron too many: it drifts away' : 'An electron comes to match')) : S.move ? 'A' + (S.did === 'e' ? 'n electron' : S.did === 'p' ? ' proton' : ' neutron') + (S.way < 0 ? ' comes out' : ' goes in') : S.did === 'p' ? w.Z + (w.Z === 1 ? ' proton: ' : ' protons: ') + nm + '. The number of protons is the element' : S.did === 'n' ? 'A neutron ' + (S.way > 0 ? 'in' : 'out') + ': still ' + nm + ', a trace ' + (S.way > 0 ? 'heavier' : 'lighter') : 'An electron ' + (S.way > 0 ? 'in' : 'out') + ': still ' + nm + (w.Z === w.e ? ', with no charge again' : ', now a charged atom'),
      !S.did || S.ts <= 0 ? w.Z + ' protons, ' + w.N + ' neutrons, ' + w.e + ' electrons · the dish shows what many such atoms look like' : busy ? 'the dish shows what many such atoms look like' : (S.did === 'p' && w.Z === w.e ? (Math.abs(S.way) > 1 ? 'electrons ' + (S.way < 0 ? 'drifted away' : 'joined') + ' by themselves' : 'an electron ' + (S.way < 0 ? 'drifted away' : 'joined') + ' by itself') + ', to match · ' : 'if every atom in the dish were changed the same way · ') + odd);
  }

  /* ---------- 3. the atom scale ---------- */
  const SS = 0.0066, SPAN = 58, IX = -0.200, IY = -0.035, WX = -0.055, WZ = 0.045, WGEAR = 5;
  /* the magnet's wheel spins about its own axle, five units of magnet for each radian: where the marked point of its rim stands */
  const wheelAt = S => Math.PI / 2 - (S.p.mag - S.mag0) / WGEAR, rimAt = a => [WX + 0.0364 * Math.cos(a), -0.160, WZ + 0.0364 * Math.sin(a)];
  function drawIsotopes(S, g) {
    wipePlate(S); const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), El = M.element(ELS[p.el]), kinds = S.B.only != null ? [M.nuclide(ELS[p.el], S.B.only)] : S.B.kinds;
    const sc = G.scene(S, 'iso' + n, K => {
      K.lab({ w: 1.3, d: 0.9, top: 'slate', room: 0.42 }); const sp = A.spectro(K, SS, SPAN, { at: [IX, IY, 0] }), z = sp.z, bm = ['#FFC46A', '#FF9A8A', '#FF7FB4'].map(c => A.ribbon(K, 64, 0.0016, c, { in: sp })), gh = A.ribbon(K, 64, 0.0012, '#6FA8FF', { in: sp }), dt = K.swarm(1400, 0.0011, 'glow', { in: sp, seg: 6, cast: false, m: { color: '#1C2B44' } }), bl = K.swarm(60, 0.0019, 'glow', { in: sp, seg: 8, cast: false, m: { color: '#FFE2B8' } });
      const cx = CUP * SS, cu = K.group({ in: sp, at: [cx, -0.012, z] }); [-1, 1].forEach(q => K.box([0.0016, 0.012, 0.030], 'brass', { in: cu, at: [q * CUPW * SS * 1.6, 0.006, 0], bevel: 0 })); K.box([CUPW * SS * 5, 0.004, 0.036], 'brass', { in: cu, at: [0, -0.004, -0.002], bevel: 0.0006 }); const arrow = K.lathe([[0, 0], [0.005, 0.010], [0, 0.010]], 'glow', { in: cu, at: [0, -0.002, 0.024], m: { color: '#FFD36B' } });
      const wh = K.group({ at: [WX, -0.150, WZ] }); wh.scale.setScalar(1.4); K.box([0.076, 0.034, 0.026], 'castIron', { at: [WX, -0.118, 0.013] }); const wl = K.group({ in: wh }); wl.rotation.x = Math.PI / 2; K.mesh(new K.T.TorusGeometry(0.026, 0.0040, 12, 48), 'gloss', { in: wl, m: { color: '#C8412F' } }); [0, 1, 2].forEach(i => { const a = i * TAU / 3; K.rod([0, 0, 0], [Math.cos(a) * 0.026, Math.sin(a) * 0.026, 0], 0.0024, 'chrome', { in: wl }); }); K.cyl(0.006, 0.010, 'chrome', { in: wl, at: [0, 0, -0.005] }); K.cyl(0.0042, 0.013, 'brass', { in: wl, at: [0.026, 0, 0] });
      const big = K.group({ at: [-0.108, 0.205, 0.172], rot: [-0.10, 0, 0] }); K.box([0.312, 0.010, 0.176], 'plastic', { in: big, at: [0, 0.007, 0], m: { color: '#1B222D' }, bevel: 0.003 }); [-1, 1].forEach(q => K.cyl(0.005, 0.12, 'steel', { at: [-0.108 + q * 0.12, 0.220, 0] })); const film = K.screen(0.300, 0.164, { in: big, at: [0, 0.0010, 0], rot: [Math.PI / 2, 0, 0], px: 1500 }); K.keep(big, 0.312, 0.02, 0.176); const bd = A.beadBoard(K, 0.214, 0.176, { at: [0.166, 0.205, 0.172], rot: [-0.10, 0, 0] }); [-1, 1].forEach(q => K.cyl(0.005, 0.12, 'steel', { at: [0.166 + q * 0.07, 0.220, 0] }));
      return s => {
        const q = s.p, Z = ELS[q.el], kk = s.B.only != null ? [M.nuclide(Z, s.B.only)] : s.B.kinds, on = q.beam === 'on', f = clamp(s.beamT / 0.7, 0, 1); sp.glow(M.element(Z).glow || { Cl: '#CBE07A', B: '#8FE6B0', Al: '#BFD4FF' }[q.el]); wl.rotation.z = wheelAt(s); const mxs = Math.max(...kk.map(k => k.share), 1e-6);
        bm.forEach((b, i) => { const k = kk[i]; b.visible = on && !!k && k.known; if (!b.visible) return; const P = [[0, -0.040, z]]; const lim = 2 * sp.R / SS; for (let j = 0; j <= 50 * f; j++) { const a = M.arcAt(k.mass_u, q.volts, BT(q), j / 50); if (Math.hypot(a[0] * SS - sp.cx, a[1] * SS) > sp.R + 0.013) break; P.push([a[0] * SS, a[1] * SS, z]); } b.set(P); b.material.transparent = true; b.material.opacity = s.B.only != null ? 0.95 : 0.40 + 0.55 * Math.pow(k.share / mxs, 0.3); }); { const k = kk.filter(q2 => q2.known).slice().sort((u, v) => v.share - u.share)[0]; gh.visible = on && !!s.ghost && !!k; if (gh.visible) { const P = [[0, -0.040, z]]; for (let j = 0; j <= 50; j++) { const a = M.arcAt(k.mass_u, q.volts, s.ghost / 1000, j / 50); if (Math.hypot(a[0] * SS - sp.cx, a[1] * SS) > sp.R + 0.013) break; P.push([a[0] * SS, a[1] * SS, z]); } gh.set(P); gh.material.transparent = true; gh.material.opacity = 0.55; } }
        let c = 0; if (on) for (let i = 0; i < 40; i++) { const k = kk.length === 1 ? kk[0] : pickKind(kk, hsh(i, 9)); if (!k || !k.known) continue; const u = (s.ta * 0.55 + i / 40) % 1; if (u > f) continue; const a = M.arcAt(k.mass_u, q.volts, BT(q), u); if (Math.hypot(a[0] * SS - sp.cx, a[1] * SS) > sp.R + 0.013) continue; bl.at(c++, a[0] * SS, a[1] * SS, z); } bl.done(c);
        let d = 0; s.dots.forEach(h => { const x = h[0] * SS; if (x > 0.032 && x < 2 * sp.R) dt.at(d++, x, sp.plateY, z - 0.0090 + h[1] * 0.018); }); dt.done(d);
        paintFilm(film, s, kk);
        bd.show(kk.filter(k => k.known && (weighed(s, k.N) || spotsOf(s).some(o => o.k.N === k.N))).map(k => weighed(s, k.N) ? { title: String(k.A), Z, N: k.N } : { title: '?', Z: 0, N: 0 }));
      };
    }, { env: 0.36, key: 1.6, focus: [0, 0, 0.03], radius: 0.5, frame: [[-0.252, -0.165, 0], [0.268, 0.170, 0.272]], frameN: n ? [[-0.262, -0.175, 0], [0.272, 0.205, 0.268]] : null, view: { theta: -1.555, phi: n ? 0.55 : 0.42 } });
    G.draw(g, S, sc, { bg: BG });
    G.handle(g, S, rimAt(wheelAt(S)), 'wheel'); if (p.beam !== 'on') G.handle(g, S, [IX, IY - 0.085, 0.052], 'beam');
    const spots = spotsOf(S); names(g, S, [{ box: [[IX - 0.020, IY - 0.090, 0.02], [IX + 0.020, IY - 0.04, 0.07]], at: [IX, IY - 0.050, 0.055], text: p.beam === 'on' ? (n ? null : El.name + ' atoms') : 'open the source', sub: n ? null : 'pushed by ' + p.volts.toLocaleString('en-US') + ' volts', side: n ? 'bl' : 'ltbr' }, { box: [[IX + CUP * SS - 0.006, IY - 0.02, 0.02], [IX + CUP * SS + 0.006, IY, 0.04]], at: [IX + CUP * SS, IY - 0.012, 0.080], text: 'cup', side: 'b' }, { box: [[WX - 0.056, -0.156, 0.004], [WX + 0.056, -0.150, 0.08]], at: [WX, -0.150, 0.070], text: n && p.beam !== 'on' ? null : 'magnet: ' + p.mag, side: 'lbr' }], [[[IX + 0.01, IY + 0.012, 0.05], [IX + 0.36, IY + 0.19, 0.055]]]);
    const nk = spots.length, bad = S.B.only != null && kinds[0] && !kinds[0].stable, left = spots.filter(o => !weighed(S, o.k.N)).length, all = S.B.only == null && kinds.filter(k => k.known).every(k => weighed(S, k.N)), nAll = kinds.filter(k => k.known).length;
    K0.header(g, S.B.total === 0 ? (p.beam === 'on' ? 'The beam is on its way round' : 'Every atom in this tube is ' + El.name + ', ' + El.Z + ' protons each') : !nk ? (S.B.total < 200 ? 'The first atoms are landing' : 'The beam misses the plate. Change the magnet') : bad && S.B.total > 500 ? cap(El.name) + '-' + kinds[0].A + ' reaches the plate, but it does not last: half is gone in ' + kinds[0].clock : S.B.total < 1000 ? S.on.toLocaleString('en-US') + ' atoms on the plate. ' + (nk === 1 ? 'One spot so far' : nk + ' spots are growing') :
      S.B.only != null ? 'One kind of ' + El.name + ' makes one spot' : all ? (nAll === 1 ? 'One spot: every ' + El.name + ' atom has the same mass' : cap(El.name) + ' comes in ' + ['', 'one', 'two', 'three'][nAll] + ' kinds: the same ' + El.Z + ' protons, different neutrons') : left ? (nk === 1 ? 'One spot. ' : nk + ' spots, all ' + El.name + '. ') + (n ? (nk === 1 ? 'Weigh it' : 'Weigh them') + ': turn the wheel' : 'Weigh ' + (nk === 1 ? 'it' : 'each one') + ': turn the wheel until it falls into the cup') : S.B.only == null && nk < nAll ? 'Another kind is rare: let more atoms land' : nk === 1 ? 'One spot: every ' + El.name + ' atom has the same mass' : cap(El.name) + ' comes in ' + ['', 'one', 'two', 'three'][nk] + ' kinds: the same ' + El.Z + ' protons, different neutrons',
      S.ghost ? 'blue: the beam before you turned the wheel' : (seen(S) ? 'the magnet bends a light atom more than a heavy one' : 'the magnet bends the beam into a half circle') + (n ? '' : ' · beams drawn far brighter than they are'));
  }
  /* the plate as the eye would see it with a magnifier: 6.5 cm of it, round the cup. Every dot is an atom that landed */
  function paintFilm(sc, s, kk) {
    const B = s.B, t = Math.floor(B.total / 40), q = s.p, Z = ELS[q.el]; sc.paint([q.el, q.only, q.mag, q.volts, q.beam, t, s.inCup, s.B.total > 25, Object.keys(s.log.iso).join('|')].join(), (x, W, H) => {
      const F = '"IBM Plex Sans",sans-serif', a = CUP - FILM, X = c => W * (0.18 + 0.82 * (c - a) / FILMW), top = H * 0.30, h = H * 0.44; x.fillStyle = '#060A12'; x.fillRect(0, 0, W, H); x.fillStyle = '#10192A'; x.fillRect(0, top, W, h); x.fillStyle = 'rgba(255,211,107,.16)'; x.fillRect(X(CUP - CUPW), top, X(CUP + CUPW) - X(CUP - CUPW), h);
      x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#FFD36B'; x.font = '600 ' + H * 0.085 + 'px ' + F;  x.fillStyle = '#9FB2D4'; x.strokeStyle = '#9FB2D4'; x.lineWidth = 3; for (let c = Math.ceil(a); c < a + FILMW; c++) { x.beginPath(); x.moveTo(X(c), top + h); x.lineTo(X(c), top + h + H * (c % 2 ? 0.03 : 0.05)); x.stroke(); if (c % 1 === 0) x.fillText(String(c), X(c), H * 0.88); }
      x.textAlign = 'left'; x.fillText('cm', 14, H * 0.88); x.textAlign = 'center';
      x.save(); x.beginPath(); x.rect(0, top, W, h); x.clip(); s.dots.forEach(d => { const c = X(d[0]); if (c < 0.175 * W || c > W + 9) return; x.fillStyle = 'rgba(255,214,160,.55)'; x.beginPath(); x.arc(c, top + h * (0.08 + 0.84 * d[1]), 4.2, 0, TAU); x.fill(); }); x.restore(); { const t = s.inCup ? 'cup: ' + s.inCup : 'cup'; x.font = '600 ' + H * 0.085 + 'px ' + F; const w = x.measureText(t).width + 20; x.fillStyle = 'rgba(6,10,18,.88)'; x.fillRect(X(CUP) - w / 2, top + h - H * 0.115, w, H * 0.105); x.fillStyle = '#FFD36B'; x.fillText(t, X(CUP), top + h - H * 0.06); }
      const Sx = spotsOf(s).map(o => ({ k: o.k, c: X(o.x) })), inF = Sx.filter(o => o.c > 0.17 * W && o.c < W);
      if (inF.length) { x.textAlign = 'left'; x.fillStyle = '#9FB2D4'; x.font = '600 ' + H * 0.10 + 'px ' + F; x.fillText('mass', 14, H * 0.09); x.fillText('%', 14, H * 0.22); x.textAlign = 'center'; const T = inF.map(o => { const t = weighed(s, o.k.N) ? String(o.k.A) : '?', pc = (Math.round((B.count[o.k.N] || 0) / B.total * 1000) / 10).toFixed(1); x.font = '700 ' + H * 0.145 + 'px ' + F; let w = x.measureText(t).width; x.font = '500 ' + H * 0.086 + 'px ' + F; w = Math.max(80, w, x.measureText(pc).width); return { o, t, pc, w, cx: o.c }; }), GAP = 44; let edge = 0.178 * W; T.forEach(q => { q.cx = Math.max(q.cx, edge + q.w / 2); edge = q.cx + q.w / 2 + GAP; }); edge = W - 8; T.slice().reverse().forEach(q => { q.cx = Math.min(q.cx, edge - q.w / 2); edge = q.cx - q.w / 2 - GAP; }); T.forEach(({ o, t, pc, cx }) => { x.font = '500 ' + H * 0.086 + 'px ' + F; x.fillStyle = '#C8D4EA'; x.fillText(pc, cx, H * 0.22); x.fillStyle = '#FFD9A8'; x.font = '700 ' + H * 0.145 + 'px ' + F; x.fillText(t, cx, H * 0.09); x.strokeStyle = '#FFD9A8'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, H * 0.27); x.lineTo(o.c, top + 6); x.stroke(); }); }
      else if (Sx.length) { x.fillStyle = '#FFD9A8'; x.font = '600 ' + H * 0.105 + 'px ' + F; x.fillText(Sx[0].c < 0.17 * W ? '← they land nearer the slit' : 'they land farther out →', W / 2, H * 0.13); }
      else { x.fillStyle = '#7E8DAB'; x.font = '600 ' + H * 0.105 + 'px ' + F; x.fillText(q.beam === 'on' ? B.total > 200 ? 'nothing lands here' : 'the atoms are on their way' : 'nothing has landed yet', W / 2, H * 0.13); }
    });
  }
  const pickKind = (kk, u) => { const s = kk.reduce((a, k) => a + k.share, 0); let v = u * s; for (const k of kk) { if (v < k.share) return k; v -= k.share; } return kk[0]; };


  /* ---------- 4. bullets at a foil: the room, one atom, and the ride ---------- */
  function drawEarly(S, g) { ({ room: drawRoom, atom: drawAim, ride: drawRide })[S.p.look](S, g); }
  const DR = 0.165, DX = 0, GNX = DX - DR * 0.93, archAt = (d, az) => { const t = d * Math.PI / 180, R = DR * 0.76; return [DX + R * Math.cos(t), R * Math.sin(t) * Math.cos(az), 0.150 + R * Math.sin(t) * Math.sin(az)]; };
  const caughtSay = S => S.count.toLocaleString('en-US') + ' of ' + (Math.round((S.G.fired - S.n0) / 1000) * 1000).toLocaleString('en-US');
  function drawRoom(S, g) {
    wipe(S); const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), H = S.G, pud = p.model === 'pudding';
    const sc = G.scene(S, 'room' + n, K => {
      K.lab({ w: 1.0, d: 0.62, top: 'slate', room: 0.26 }); const dr = A.drum(K, DR, { at: [DX, 0, 0], arch: true }), z = dr.z, bu = K.swarm(90, 0.0020, 'glow', { seg: 8, cast: false, m: { color: '#FFD9A0' } }), sp = K.swarm(900, 0.0016, 'glow', { seg: 6, cast: false, m: { color: '#62F29A' } }), fl = Array.from({ length: 14 }, () => K.glow('#8CFFB8', 0.034, { alpha: 0 })), bk = [0, 1, 2].map(() => A.ribbon(K, 2, 0.0030, '#FFE08A', {}));
      const m1 = K.meter('FLASHES ON THE GLASS', { at: n ? [0.075, -0.235, 0] : [0.205, -0.150, 0], rot: [0, 0, n ? 0 : -0.14], w: 0.120, h: 0.066, tilt: 0.5 }), m2 = K.meter('BULLETS FIRED', { at: n ? [-0.075, -0.235, 0] : [-0.205, -0.150, 0], rot: [0, 0, n ? 0 : 0.14], w: 0.120, h: 0.066, tilt: 0.5 }); K.lamp('#FFE3BC', 0.10, { at: [-0.16, -0.16, 0.24], range: 0.8 });
      return s => {
        const q = s.p, on = q.gun === 'on' && s.G.fired - s.n0 < MOST && s.ts > 0; dr.metal(q.metal); dr.arch(q.arm, HALF); const pudq = q.model === 'pudding';
        let k = 0; if (on) for (let i = 0; i < 60; i++) { const u = (hsh(i, 1) + s.ta * 1.5) % 1, x0 = DX + dr.gunX, x1 = DX + DR * (q.arm <= HALF ? 0.755 : 1.0), x = x0 + u * (x1 - x0), f = Math.max(0, x - DX) * (pudq ? 0.02 : 0.09); bu.at(k++, x, 0.0022 * (hsh(i, 2) - 0.5) + f * (hsh(i, 3) - 0.5), z + 0.0022 * (hsh(i, 4) - 0.5) + f * (hsh(i, 5) - 0.5), 1); } bu.done(k);
        k = 0; s.spots.forEach(o => { const P = archAt(o.deg, o.az); sp.at(k++, P[0], P[1], P[2], o.deg > 90 ? 1.7 : 1); }); sp.done(k);
        fl.forEach((f, i) => { const o = s.flash[s.flash.length - 1 - i]; f.visible = !!o; if (o) { f.position.set(...archAt(o.deg, o.az)); f.material.opacity = 1 - o.t / 0.5; f.scale.setScalar(o.deg > 90 ? 0.075 : 0.030); } });
        bk.forEach((b, i) => { const o = s.backs[s.backs.length - 1 - i]; b.visible = !!o; if (o) { const P = archAt(o.deg, o.az), u = clamp(o.t / 0.3, 0, 1); b.set([[DX, 0, z], [DX + (P[0] - DX) * u, P[1] * u, z + (P[2] - z) * u]]); } });
        m1.show(s.count.toLocaleString('en-US').replace(',', ' '), '', '#7CF0B0', ''); m2.show((s.G.fired - s.n0).toLocaleString('en-US').replace(',', ' '), '', '#FFD27A', '');
      };
    }, { env: 0.34, key: 1.25, focus: [0, 0, 0.06], radius: 0.38, frame: [[-0.235, -0.165, 0], [0.225, 0.08, 0.278]], frameN: n ? [[-0.185, -0.250, 0], [0.185, 0.12, 0.285]] : null, view: { theta: -1.22, phi: 0.30 } });
    G.draw(g, S, sc, { bg: '#0A0F17' });
    G.handle(g, S, archAt(p.arm, Math.PI / 2), 'arm'); if (p.gun !== 'on') G.handle(g, S, [GNX, -0.022, 0.150], 'gun');
    const f = H.fired - S.n0, c = S.count, bh = behind(p), who = p.metal + ' foil';
    names(g, S, [{ box: [[GNX - 0.022, -0.02, 0.128], [GNX + 0.022, 0.02, 0.172]], at: [GNX, 0, 0.172], text: p.gun === 'on' ? (n ? null : 'gun') : 'open the gun', sub: n ? null : 'heavy bits of atoms', side: n ? 'bl' : 'lb' }, { box: [[DX - 0.004, -0.004, 0.128], [DX + 0.004, 0.004, 0.172]], at: [DX, 0, 0.172], text: S.G.fired ? null : who, sub: n ? null : (Math.round(M.layers(p.metal, p.um) / 100) * 100).toLocaleString('en-US') + ' atoms deep', side: 'tb' }, { box: [archAt(p.arm, Math.PI / 2).map(v => v - 0.004), archAt(p.arm, Math.PI / 2).map(v => v + 0.012)], at: archAt(p.arm, Math.PI / 2), text: n ? 'glass' : 'glass ring', sub: n ? null : 'it flashes where a bullet lands', side: p.arm > 100 ? 'lt' : 'rt', drop: true }]);
    K0.header(g, !S.G.fired ? (n ? 'Bullets at a thin foil. Do any bounce back?' : 'A gun, and foil thinner than a hair. Do any bullets bounce back?') : !f ? 'The glass is clean again' :
      inFront(p) ? (n ? 'Past the foil: ' + caughtSay(S) : 'The glass stands past the foil: ' + caughtSay(S) + ' bullets land there') : !bh ? (n ? 'At the side: ' : 'The glass stands at the side: ') + caughtSay(S) + (n ? '' : ' were turned this way') :
      c ? (n ? 'Back at the gun: ' : 'Back on the gun’s side: ') + caughtSay(S) + ' came back' : f < 60000 ? 'On the gun’s side now. Wait for a flash' : (Math.round(f / 10000) * 10000).toLocaleString('en-US') + ' fired, and not one has come back',
      pud ? 'pretend atoms: their + charge is spread out evenly' : !S.G.fired ? 'slide the glass ring along the beam: it flashes where a bullet lands' : seen(S) && c && bh ? 'so an atom is almost empty, with a tiny, heavy, + centre' : bh ? 'half a ball of glass between gun and foil: the bullets that come back must hit it' : inFront(p) ? 'nearly all fly straight on · now slide the glass back to the gun’s side' : 'slide it on, to the gun’s side of the foil');
  }
  /* one atom, and an aim. zoom = powers of ten towards its centre */
  const AR = 0.125, AZ = 0.165;
  function drawAim(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), Rf = M.FOIL[p.metal].R_pm * 1e3, z10 = Math.pow(10, p.zoom), k = AR / (Rf / z10), pud = p.model === 'pudding';
    const sc = G.scene(S, 'aim' + p.model + p.metal + n, K => {
      K.lab({ w: 1.2, d: 0.62, top: 'slate', room: 0.10 }); const hz = A.haze(K, AR * 3, pud ? '#FF9A5C' : '#5EA8FF', { at: [0, 0, AZ], even: pud }), sp = K.glow('#FFD08A', 0.030, { at: [0, 0, AZ], alpha: 0.9 }), F = M.FOIL[p.metal], nu = A.nucleus(K, 200, { at: [0, 0, AZ] }), Zm = F.Z, Nm = Math.round(F.A) - F.Z; const tr = K.swarm(1500, new K.T.BoxGeometry(1, 1, 1), new K.T.MeshBasicMaterial({ color: '#FFFFFF', toneMapped: false }), { cast: false, receive: false }), hd = A.spark(K, 0.007), gun = K.group({ at: [-0.262, 0, AZ] }); K.box([0.040, 0.032, 0.026], 'brass', { in: gun, bevel: 0.002, m: { roughness: 0.4 } }); K.cyl(0.003, 0.004, 'matt', { in: gun, at: [0.0195, 0, 0], dir: [1, 0, 0], m: { color: '#05070A' } }); K.cyl(0.004, 0.36, 'steel', { at: [-0.262, 0.020, 0] }); K.cyl(0.030, 0.008, 'castIron', { at: [-0.262, 0.020, 0] });
      const X = new K.T.Vector3(1, 0, 0), v = new K.T.Vector3(), q = new K.T.Quaternion();
      return s => {
        const Rf = F.R_pm * 1e3, z1 = Math.pow(10, s.p.zoom), k = AR / (Rf / z1), pud = s.p.model === 'pudding'; hz.scale.setScalar(1); if (pud) { const R = Math.min(AR * 3, AR * z1); hz.scale.setScalar(R / (AR * 3)); hz.set(AR * 3, 1.1); } else hz.set(Math.min(40, AR * 0.62 * z1), z1 > 30 ? 0.04 : 0.9);
        const rn = 0.95 * k; nu.visible = !pud && rn > 0.0004; if (nu.visible) nu.show(Zm, Nm, rn, s.ta * 0.4, 0.03); sp.visible = !pud; sp.scale.setScalar(rn * 12 > 0.03 ? 0.03 + rn * 20 : 0.026); sp.material.opacity = rn > 0.002 ? 0.25 : 0.9; gun.position.z = AZ + s.p.aim * AR;
        let c = 0; const put = (o, upto) => { const col = o.angle && Math.abs(o.angle) > 0.17 ? '#FFD36B' : '#9FB6DC'; let px = null, len = 0; const lim = 0.244; for (let i = 0; i < o.points.length && c < 1500; i++) { const x = o.points[i][0] * k, zz = o.points[i][1] * o.sg * k; const P = [x, zz]; if (px) { let a = px, b = P; const inn = w => Math.abs(w[0]) < lim && w[1] < 0.19 && w[1] > -0.155; if (inn(a) || inn(b) || (a[0] < 0 && b[0] > 0)) { const cut = (u, w) => { let t = 1; if (Math.abs(w[0]) > lim) t = Math.min(t, (Math.sign(w[0]) * lim - u[0]) / (w[0] - u[0])); if (w[1] > 0.19) t = Math.min(t, (0.19 - u[1]) / (w[1] - u[1])); if (w[1] < -0.155) t = Math.min(t, (-0.155 - u[1]) / (w[1] - u[1])); return [u[0] + (w[0] - u[0]) * t, u[1] + (w[1] - u[1]) * t]; }; if (!inn(a) && !inn(b)) { const m = [0, a[1] + (b[1] - a[1]) * (-a[0]) / (b[0] - a[0])]; if (!inn(m)) { px = P; continue; } a = cut(m, a); b = cut(m, b); } else if (!inn(a)) a = cut(b, a); else if (!inn(b)) b = cut(a, b); v.set(b[0] - a[0], 0, b[1] - a[1]); const l = v.length(); if (l > 1e-6 && len < upto) { const f = Math.min(1, (upto - len) / l); q.setFromUnitVectors(X, v.clone().divideScalar(l)); tr.at(c, a[0] + (b[0] - a[0]) * f / 2, 0, AZ + a[1] + (b[1] - a[1]) * f / 2, [l * f + 0.0014, 0.0016, 0.0016], q); tr.tint(c++, col); len += l; if (f < 1) { hd.position.set(a[0] + (b[0] - a[0]) * f, 0, AZ + a[1] + (b[1] - a[1]) * f); } } } } px = P; } };
        s.shots.forEach(o => put(o, 9)); hd.visible = !!s.shot; if (s.shot) put(s.shot, s.shot.u * 0.60); tr.done(c);
      };
    }, { env: 0.18, key: 0.8, focus: [0, 0, 0.12], radius: 0.45, frame: [[-0.300, -0.02, 0.02], [0.265, 0.02, 0.345]], view: { theta: -1.57, phi: 0.05 } });
    G.draw(g, S, sc, { bg: '#070B11' });
    if (!S.shot) G.handle(g, S, [-0.232, -0.01, AZ + p.aim * AR], 'aim');
    const last = S.shots[S.shots.length - 1], deg = last ? Math.abs(last.angle) * 180 / Math.PI : 0, big = S.shots.filter(o => Math.abs(o.angle) > 0.17).length, size = Rf / z10;
    names(g, S, [{ at: [-0.250, 0, AZ + p.aim * AR + 0.012], text: 'aim, then let go to fire', side: 't' }, { at: [0, 0, AZ], text: pud ? 'pudding: + charge everywhere' : S.shots.length || p.zoom > 0 ? 'nucleus' : null, sub: pud ? null : z10 < 300 ? 'a spark marks it: it is far too small to see' : 'true size', side: -0.7, r: 8 }]);
    K0.header(g, S.shot ? 'Away it goes' : !last ? (pud ? 'A pretend atom: the + charge is spread through all of it. Fire at it' : 'One ' + p.metal + ' atom, as nature makes it. Aim anywhere you like, and fire') : deg > 90 ? 'It came back! Turned by ' + deg.toFixed(0) + '°' : deg > 10 ? 'Turned aside by ' + deg.toFixed(0) + '°' : 'Straight through' + (deg > 0.1 ? ', turned by ' + deg.toFixed(1) + '°' : '') + '. ' + (S.shots.length > 1 ? S.shots.length + ' shots, ' + (big ? big + ' turned aside' : 'not one turned aside') : ''),
      pud ? (seen(S) ? 'nothing here is small and heavy enough to throw a bullet back' : 'a pretend atom, soft all through') : z10 < 30 ? 'move in towards the centre with “zoom” and aim again' : '+ pushes + away: the closer the aim, the harder the push');
  }
  /* the camera sits on the bullet. Three atoms at true emptiness, then the one that hits */
  const RT = [1.9, 3.8, 5.7], RIN = 4.2, ROUT = 3.2;                          // seconds: one atom each, then the way in, then the way out
  function rideAt(S) {                                                     // where the eye is, one atom = 1 across; the last nucleus is the origin
    const t = S.rideT % (RT[2] + RIN + ROUT + 2.5), near = 41 / 144200 * 0.5; if (t < RT[2]) return { x: -3.5 + 3 * t / RT[2], phase: 'pass', k: Math.min(2, Math.floor(t / 1.9)), t };
    const u = (t - RT[2]) / RIN; if (u < 1) { const e = Math.pow(u, 0.8); return { x: -Math.exp(lerp(Math.log(0.5), Math.log(near), Math.min(1, e * 1.05))), phase: 'in', t }; }
    const w = clamp((t - RT[2] - RIN) / ROUT, 0, 1); return { x: -Math.exp(lerp(Math.log(near), Math.log(0.5), Math.pow(w, 1.4))), phase: 'out', t, w };
  }
  const RS = 1000;                                                          // drawn a thousand times up, so that the eye can come within a hair of the nucleus
  const rideOdds = p => { const v = 1 / M.shareBeyond(p.metal, p.um, 90); const k = Math.pow(10, Math.floor(Math.log10(v)) - 1); return (Math.round(v / k) * k).toLocaleString('en-US'); };
  function drawRide(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), q = rideAt(S), F = M.FOIL[p.metal], fm = 0.5 / (F.R_pm * 1e3), pud = p.model === 'pudding';
    const sc = G.scene(S, 'ride' + p.metal + p.model, K => {
      K.root.scale.setScalar(RS); const hz = [], sp = [], cols = pud ? '#FF9A5C' : '#4F92F0'; S.R.forEach((r, i) => { const x = i === 3 ? 0 : i - 3, y = i === 3 ? 0 : r.b_fm * fm * Math.cos(r.az), z = i === 3 ? 0 : r.b_fm * fm * Math.sin(r.az) * 0.8; const h = A.haze(K, 0.5, cols, { at: [x, y, z], even: pud }); h.set(pud ? 0.5 : 0.24, pud ? 0.55 : 0.10); hz.push(h); const s = K.glow('#FFD9A0', 0.02, { at: [x, y, z], alpha: 1 }); s.visible = !pud; sp.push([s, x, y, z]); });
      const nu = A.nucleus(K, 200, {}), dust = K.swarm(420, 1, 'glow', { seg: 6, cast: false, m: { color: '#7FC4FF', transparent: true, opacity: 0.8 } });
      return s => { const e = rideAt(s), ex = e.x; hz.forEach((h, i) => h.set(pud ? 0.5 : 0.24, (pud ? 0.55 : 0.10) * (i === 3 && !pud ? clamp((-ex - 0.012) / 0.06, 0, 1) : 1))); sp.forEach(([o, x, y, z]) => { const d = Math.hypot(x - ex, y, z); o.scale.setScalar(clamp(d * 0.05, 1e-7, 0.05)); o.material.opacity = 0.95; }); nu.visible = !pud; if (!pud) nu.show(F.Z, Math.round(F.A) - F.Z, 0.95 * fm, s.ta * 0.5, 0.03);
        /* electrons: brief points of light, here and gone */ let k = 0; for (let i = 0; i < 260; i++) { const u = s.ta * 0.9 + i * 0.71, tk = Math.floor(u), f = u - tk, h = j => hsh(tk * 7 + i * 131, j), a = i % 4, X0 = S.R[a], cx = a === 3 ? 0 : a - 3, cy = a === 3 ? 0 : X0.b_fm * fm * Math.cos(X0.az), cz = a === 3 ? 0 : X0.b_fm * fm * Math.sin(X0.az) * 0.8, c = 2 * h(1) - 1, sn = Math.sqrt(1 - c * c), w = TAU * h(2), r = 0.06 + 0.40 * h(3), P = [cx + Math.cos(w) * sn * r, cy + Math.sin(w) * sn * r, cz + c * r], d = Math.hypot(P[0] - ex, P[1], P[2]); dust.at(k++, P[0], P[1], P[2], clamp(d * 0.0022, 1e-7, 0.0018) * Math.sin(Math.PI * f)); } dust.done(k); };
    }, { env: 0.5, key: 1.2, focus: [0, 0, 0], radius: 40, light: [-1, -0.4, 0.5] });
    const c = S.cam, d = q.phase === 'pass' ? 0.5 : -q.x; c.minDist = 1e-7; c.theta = Math.PI; c.phi = 0.0; c.dist = d * RS; c.target = [(q.x + d) * RS, 0, 0];
    G.draw(g, S, sc, { bg: '#02040A' });
    const nm = ['one', 'two', 'three'][q.k || 0], times = Math.round(0.5 / -q.x);
    G.labels(g, S, q.phase === 'pass' ? [] : [{ at: [0, 0, 0], text: times > 12 ? null : q.phase === 'in' ? 'the nucleus, dead ahead' : 'the nucleus, behind you', side: -0.9, r: 14 }]);
    K0.header(g, S.rideT <= 0 ? 'You sit on the bullet. Ahead is the foil: ' + p.metal + ' atoms, ' + (Math.round(M.layers(p.metal, p.um) / 100) * 100).toLocaleString('en-US') + ' deep' : q.phase === 'pass' ? 'Atom ' + nm + (q.t % 1.9 > 1.1 ? ': through it, and nothing touched you' : ': here it comes') : q.phase === 'in' ? (g.w < 480 ? 'Aimed at the centre: the + pushes harder' : 'This time you are aimed at the centre. The + ahead pushes harder and harder') : q.w < 1 ? (g.w < 480 ? 'Thrown back into the emptiness' : 'Thrown back, and the emptiness is behind you again') : 'About 1 bullet in ' + rideOdds(p) + ' has this ride' + (g.w < 480 ? '' : '. The others never notice'), q.phase !== 'pass' && times > 1 ? (times > 1500 ? Math.round(times / 100) * 100 : times).toLocaleString('en-US') + ' times nearer the centre than the edge of the atom is · sizes true' : 'you sit on the bullet · sizes true · blue sparks: electrons, here and gone · slowed ' + words(1.9 / (2 * F.R_pm * 1e-12 / 1.63e7)) + ' times');
  }

  /* ---------- 5. light, a prism and a staircase ---------- */
  const LX = -0.265, PRX = -0.085, FAN = 11, SPW = 0.400, SPX = -0.030, STX = 0.235, STH = 0.165, UVE = [0.020, -0.145, 0.012];
  const TUBECOL = { hydrogen: '#FF7FB0', helium: '#FFDDAA', neon: '#FF5A1F', mercury: '#A8D0FF', bulb: '#FFF1D8', sunlight: '#FFF6E0', unknownA: '#FF6A2A', unknownB: '#FF9FB8' }, TUBENAME = { hydrogen: 'hydrogen', helium: 'helium', neon: 'neon', mercury: 'mercury', bulb: 'a white bulb', sunlight: 'sunlight', unknownA: 'unknown A', unknownB: 'unknown B' };
  const css = c => 'rgb(' + c.map(v => Math.round(v * 255)).join() + ')', nmX = nm => 0.13 + 0.87 * (nm - 390) / (710 - 390), stepZ = nn => 0.020 + M.level_eV(nn) / M.EION * STH;
  /* the staircase explains hydrogen's lines, so it comes in when hydrogen's lines have been seen */
  const made = S => Object.values(S.fell || {}).filter(f => f.seen && f.to === 2 && f.nm > 400).length;
  const stairs = S => S.p.tube === 'hydrogen' && seen(S);
  function drawLamp(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), l = S.lad, full = S.sp.kind === 'full', sun = S.sp.kind === 'dark lines';
    const sc = G.scene(S, 'lamp' + n, K => {
      K.lab({ w: 1.1, d: 0.62, top: 'slate', room: 0.16 }); const tb = A.tubeLamp(K, { at: [LX, -0.02, 0] }), wb = A.wireBulb(K, { at: [LX, -0.02, 0] }), su = A.sunSlit(K, { at: [LX, -0.02, 0] }), pr = A.prism(K, 0.034, { at: [PRX, -0.045, 0] }), z = pr.z; K.box([0.060, 0.034, 0.034], 'plastic', { at: [-0.195, -0.030, z], m: { color: '#222A36' }, bevel: 0.002 }); K.cyl(0.006, z - 0.015, 'steel', { at: [-0.195, -0.030, 0] }); K.cyl(0.020, 0.006, 'castIron', { at: [-0.195, -0.030, 0] }); const slit = K.box([0.001, 0.003, 0.020], 'glow', { at: [-0.1645, -0.030, z], bevel: 0 });
      const b0 = K.beam('#FFFFFF', 0.0016, { add: true }), rays = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(() => K.beam('#FFFFFF', 0.0011, { add: true })), arm = K.group({ at: [PRX, -0.045, 0] }); K.box([0.125, 0.012, 0.007], 'steel', { in: arm, at: [0.095, 0, 0.034], bevel: 0.001 }); K.cyl(0.0045, z - 0.048, 'steel', { in: arm, at: [0.125, 0, 0.036] }); K.lathe([[0.0085, 0], [0.0100, 0.002], [0.0100, 0.052], [0.0125, 0.055], [0.0125, 0.066], [0, 0.066]], 'brass', { in: arm, at: [0.095, 0, z], dir: [1, 0, 0] });
      // the spectrum as the telescope shows it: a dark plate, uncovered only where the arm has been
      const fr = K.group({ at: [SPX, 0.090, 0.163] }); fr.rotation.x = -0.10; K.box([SPW + 0.020, 0.010, 0.114], 'plastic', { in: fr, at: [0, 0.007, 0], m: { color: '#1B222D' }, bevel: 0.003 }); [-1, 1].forEach(q => K.cyl(0.0045, 0.104, 'steel', { at: [SPX + q * SPW * 0.4, 0.105, 0] })); const sc1 = K.screen(SPW, 0.100, { in: fr, at: [0, 0.0015, 0], rot: [Math.PI / 2, 0, 0], px: 1400 }), cur = K.box([0.0012, 0.0014, 0.084], 'glow', { in: fr, at: [0, 0, -0.008], bevel: 0, m: { color: '#FFD36B' } }); const un = K.swarm(13, 1, 'glow', { seg: 12, cast: false, m: { color: '#B4BECF', transparent: true, opacity: 0.95 } }), ht = K.box([0.012, 0.0012, 0.062], 'glow', { in: fr, at: [0, 0.0005, 0.016], bevel: 0, m: { color: '#FFFFFF', transparent: true, opacity: 0.35 } }), hg = K.glow('#fff', 0.075, { in: fr, at: [0, -0.004, 0.016], alpha: 0 }); hg.material.depthTest = false; K.keep(fr, SPW, 0.02, 0.11);
      // the staircase: glass shelves at the true heights of hydrogen's steps
      const st = K.group({ at: [STX, 0.02, 0] }); K.box([0.120, 0.060, 0.010], 'castIron', { in: st, at: [0, 0, 0.005], bevel: 0.002 }); [-0.056, 0.056].forEach(x => K.cyl(0.0032, STH + 0.036, 'chrome', { in: st, at: [x, 0.018, 0.010] })); const sh = [1, 2, 3, 4, 5, 6].map(k => K.box([0.108, 0.036, 0.0026], 'glass', { in: st, at: [0, 0, stepZ(k) - 0.0013], bevel: 0, order: 6, m: { opacity: 0.55, color: '#8FC4FF', side: K.T.FrontSide } })), topL = K.box([0.108, 0.036, 0.0010], 'glow', { in: st, at: [0, 0, 0.020 + STH], bevel: 0, m: { color: '#FF7A5A', transparent: true, opacity: 0.55 } }), el = A.spark(K, 0.0085, { in: st }), kb = K.beam('#FFD36B', 0.0026, { in: st, add: true }), ry = K.beam('#FFFFFF', 0.0022, { add: true }); K.keep(st, 0.12, 0.04, 0.42);
      return s => {
        const q = s.p, w = s.warm; st.visible = stairs(s); { const k = q.tube === 'bulb' ? 1 : q.tube === 'sunlight' ? 2 : 0; tb.visible = k === 0; wb.visible = k === 1; su.visible = k === 2; if (k === 1) wb.light(w); else if (k === 2) su.light(w); else tb.light(TUBECOL[q.tube], w); } b0.material.color.set(TUBECOL[q.tube]); slit.material.color.set(TUBECOL[q.tube]); slit.material.opacity = 1; slit.scale.y = q.slit === 'thin' ? 0.4 : 2.4; const src = [LX + 0.005, -0.022, z], i0 = [-0.1645, -0.030, z], pc = [PRX - 0.010, -0.043, z]; b0.set(i0, pc); b0.power(w * 0.9);
        const ang = nm => (M.armAngle(nm) - M.armAngle(550)) * FAN * Math.PI / 180 + 0.02, ls = s.sp.kind === 'lines' ? Object.values(s.found).sort((a, b) => b.w - a.w).slice(0, 14) : [690, 640, 610, 590, 575, 560, 545, 530, 510, 490, 470, 450, 430, 410].filter(v => v > s.lo - 4 && v < s.hi + 4).map(v => ({ nm: v, w: 0.6, rgb: M.rgbOf(v) }));
        rays.forEach((b, i) => { const L0 = ls[i]; b.visible = !!L0 && w > 0.05; if (!b.visible) return; const a = -ang(L0.nm); b.material.color.setRGB(...L0.rgb); b.set([PRX + 0.012, -0.045, z], [PRX + 0.012 + Math.cos(a) * 0.17, -0.045 + Math.sin(a) * 0.17, z]); b.power(w * (0.35 + 0.6 * L0.w)); }); arm.rotation.z = -ang(q.eye);
        cur.position.x = (nmX(q.eye) - 0.5) * SPW; paintSpectrum(sc1, s);
        const h = s.lad, kh = M.level_eV(1); let zz = stepZ(1), out = 1, x = 0; if (h.up) { const u = h.up.u, e = q.kick / M.EION * STH; if (h.up.miss) zz = stepZ(1); else if (h.up.out) { zz = 0.020 + (STH + 0.05) * ease(u); out = 1 - 0.7 * u; } else zz = lerp(stepZ(1), stepZ(h.up.to), ease(u)); } else if (h.at === 99) { zz = 0.02 + STH + 0.05; out = 0; } else if (h.down) zz = lerp(stepZ(h.at), stepZ(h.down.f.to), ease(h.down.u)); else zz = stepZ(h.at); el.position.set(x, -0.004, zz + 0.0085); el.power(out);
        kb.visible = !!h.up; if (h.up) { const top = 0.020 + Math.min(1.05, q.kick / M.EION) * STH; kb.set([-0.040, -0.012, 0.012], [-0.040, -0.012, lerp(0.013, top, clamp(h.up.u * 2.5, 0, 1))]); kb.power(1 - h.up.u * 0.7); }
        ry.visible = !!h.ray && stairs(s); if (h.ray) { const f = h.ray.f, c = f.seen ? M.rgbOf(f.nm) : [0.62, 0.65, 0.74], u = Math.min(1, h.ray.t / 1.1), a = f.seen ? [STX, 0.016, stepZ(f.to) + 0.02] : [STX - 0.050, -0.022, stepZ(f.to) + 0.012], b = f.seen ? [SPX + (nmX(f.nm) - 0.5) * SPW, 0.085, 0.150] : UVE; ry.material.color.setRGB(...c); const u0 = clamp(u * 1.4 - 0.3, 0, 1), u1 = clamp(u * 1.4, 0, 1); ry.set(mix(a, b, u0), mix(a, b, Math.max(u1, u0 + 0.02))); ry.power(f.seen ? 1 : 0); let k = 0; if (!f.seen && stairs(s)) for (let i = 0; i < 13; i++) { const v = (i + 0.5) / 13; if (v < u1 || h.ray.t > 1) { const P = mix(a, b, v); un.at(k++, P[0], P[1], P[2], 0.0038); } } un.done(k); } else un.done(0); { const hr = h.ray && h.ray.f.seen && h.ray.t > 0.5; ht.visible = hg.visible = !!hr && stairs(s); if (hr) { ht.position.x = hg.position.x = (nmX(h.ray.f.nm) - 0.5) * SPW; const u = Math.sin(Math.min(1, (h.ray.t - 0.5) / 1.9) * Math.PI); hg.material.opacity = u; hg.material.color.setRGB(...M.rgbOf(h.ray.f.nm)); } }
      };
    }, { env: 0.22, key: 0.9, focus: [0, 0, 0.09], radius: 0.45, frame: [[-0.300, -0.165, 0], [0.310, 0.11, 0.235]], frameN: n ? [[-0.285, -0.13, 0], [0.325, 0.11, 0.245]] : null, view: { theta: -1.53, phi: 0.36 }, refit: true });
    const big = stairs(S); sc.o.frame = n ? (big ? [[-0.285, -0.13, 0], [0.325, 0.11, 0.245]] : [[-0.300, -0.13, 0], [0.140, 0.11, 0.245]]) : big ? [[-0.300, -0.165, 0], [0.310, 0.11, 0.235]] : [[-0.300, -0.10, 0], [0.180, 0.11, 0.225]]; sc.o.frameN = n ? sc.o.frame : null;
    G.draw(g, S, sc, { bg: '#070B11' });
    const ang = -((M.armAngle(p.eye) - M.armAngle(550)) * FAN * Math.PI / 180 + 0.02); G.handle(g, S, [PRX + Math.cos(ang) * 0.165, -0.045 + Math.sin(ang) * 0.165, 0.102], 'eye'); if (p.lamp !== 'on') G.handle(g, S, [LX + 0.018, -0.050, 0.013], 'switch'); if (stairs(S) && S.warm > 0.5 && !l.up && !l.down && !l.q.length) { if (l.at === 1) G.handle(g, S, [STX - 0.040, -0.014, 0.014], 'kick', { r: 11 }); else if (l.at < 9) for (let k = 1; k < Math.min(4, l.at); k++) G.handle(g, S, [STX + (k === 3 ? 0.014 : 0.044), -0.002, stepZ(k) + (k === 3 ? 0.003 : k === 2 ? -0.003 : 0)], 'fall' + k, { r: 9 }); }
    const F = Object.values(S.found).sort((a, b) => b.nm - a.nm), cols = F.map(f => nameOf(f.nm)).filter((c, i, a) => a.indexOf(c) === i), who = M.identify(F.map(f => f.nm));
    names(g, S, [Object.assign({ at: [LX, -0.02, p.tube === 'bulb' ? 0.142 : 0.205], text: n && p.tube === 'bulb' ? 'Bulb' : cap(TUBENAME[p.tube]), side: 't' }, p.tube === 'bulb' ? { box: [[LX - 0.034, -0.05, 0], [LX + 0.034, 0.01, 0.144]] } : null)].concat(!stairs(S) ? [] : [1, 2, 3].map(k => ({ box: [[STX - 0.056, 0, stepZ(k) - 0.002], [STX + 0.056, 0, stepZ(k) + 0.002]], at: [STX + 0.056, 0, stepZ(k)], text: n ? String(k) : 'step ' + k, side: 'r' })).concat([{ at: [0, 0, 0], text: null }, { box: [[STX - 0.054, -0.018, 0.020 + STH], [STX + 0.054, 0.018, 0.022 + STH]], drop: true, to: [STX - 0.04, -0.01, 0.020 + STH + 0.004], at: [STX - 0.04, -0.01, 0.020 + STH + 0.004], text: n || l.at > 3 ? null : 'above this it is free', side: 'tr', colour: '#FFB3A0' }, { box: [UVE.map(v => v - 0.004), UVE.map(v => v + 0.004)], at: UVE, text: l.ray && !l.ray.f.seen ? (l.ray.f.nm < 400 ? 'ultraviolet' : 'infrared') : null, sub: 'no eye sees it', side: 'lbt', colour: '#C2CAD8' }, { box: [[STX - 0.012, 0.0, stepZ(Math.min(6, l.at)) + 0.002], [STX + 0.012, 0.0, stepZ(Math.min(6, l.at)) + 0.018]], at: [STX, 0, stepZ(Math.min(6, l.at)) + 0.01], text: l.at > 3 && l.at < 9 && !l.up && !l.down ? 'on step ' + l.at : null, side: 't', colour: '#8FE0FF' }, { box: [[STX - 0.060, -0.03, 0], [STX + 0.060, 0.03, 0.012]], at: [STX, 0.0, 0.004], text: 'hydrogen’s electron', sub: n && l.say ? (q => /^(from|too weak)/.test(l.say) ? q[0] : q[1] || q[0])(l.say.split(': ')) : l.say || 'tap the ring to kick it', side: 'b' }])), [[[SPX - SPW / 2 - 0.01, 0.06, 0.105], [SPX + SPW / 2 + 0.01, 0.10, 0.222]]]);
    K0.header(g, S.warm < 0.3 ? (p.lamp === 'on' ? 'What is hidden in ' + (p.tube === 'sunlight' ? 'sunlight' : 'the light of ' + TUBENAME[p.tube]) + '?' : p.tube === 'sunlight' ? 'Open the shutter, then swing the telescope across the light' : 'Switch the lamp on, then swing the telescope across its light') : full ? (S.cross ? 'The bulb gives every colour, with no gap: a full rainbow' : 'Colour runs into colour. Keep swinging the telescope') : sun ? (S.cross ? 'Sunlight: a rainbow with thin dark lines, the fingerprints of gases in the Sun' : 'A rainbow, but look for thin gaps in it') : !F.length ? 'Black so far. Swing the telescope on' : !S.cross ? many(F.length, 'line') + ' so far: ' + cols.join(', ') + ', and black between' : p.tube === 'hydrogen' ? 'Four lines, always the same four: hydrogen’s fingerprint' : /unknown/.test(p.tube) ? 'Its lines fit ' + (who.length ? who.join(' and ') : 'no gas on the chart') : many(F.length, 'line') + ', always in the same places: the fingerprint of ' + TUBENAME[p.tube],
      p.tube === 'hydrogen' && S.cross ? (made(S) ? made(S) + ' of 4 lines made by your own falls' + (made(S) < 4 ? ' · try another kick' : ': every line is one fall to step 2') : n ? 'now make a line: kick the electron, let it fall' : 'now make these lines yourself: kick the electron, then let it fall to step 2') : n ? 'the fan of colours is drawn ' + FAN + ' times wider than it is' : 'the prism bends each colour by its own amount · the fan of colours is drawn ' + FAN + ' times wider than it is');
  }
  function paintSpectrum(sc, s) {
    const q = s.p, f = Object.keys(s.found).length; sc.paint([q.tube, f, Math.round(s.lo / 2), Math.round(s.hi / 2), q.slit, s.warm > 0.6, s.cross].join(), (x, W, H) => {
      x.fillStyle = '#05070B'; x.fillRect(0, 0, W, H); const top = H * 0.15, h = H * 0.44, X = nm => nmX(nm) * W, on = s.warm > 0.6, a = Math.max(0, X(s.lo - 3)), b = Math.min(W, X(s.hi + 3)), wd = q.slit === 'thin' ? 5 : 34;
      x.fillStyle = '#12161E'; x.fillRect(0, top, W, h); x.save(); x.beginPath(); x.rect(a, top, b - a, h); x.clip(); x.fillStyle = '#000'; x.fillRect(0, top, W, h);
      if (on && s.sp.kind !== 'lines') { for (let i = Math.floor(X(390)); i < W; i += 2) { const nm = 390 + (i / W - 0.13) / 0.87 * 320, c = M.rgbOf(nm), d = nm < 420 ? (nm - 380) / 40 : nm > 680 ? (720 - nm) / 40 : 1; x.fillStyle = css(c.map(v => v * clamp(d, 0, 1))); x.fillRect(i, top, 2.5, h); } if (s.sp.kind === 'dark lines') s.sp.lines.forEach(l => { x.fillStyle = 'rgba(0,0,0,' + (0.4 + 0.6 * l.w) + ')'; x.fillRect(X(l.nm) - 2, top, q.slit === 'thin' ? 4 : 14, h); }); }
      if (on && s.sp.kind === 'lines') Object.values(s.found).forEach(l => { const gr = x.createLinearGradient(X(l.nm) - wd * 2, 0, X(l.nm) + wd * 2, 0), c = l.rgb.map(v => Math.round(v * 255)).join(); gr.addColorStop(0, 'rgba(' + c + ',0)'); gr.addColorStop(0.5, 'rgba(' + c + ',' + (0.35 + 0.65 * l.w) + ')'); gr.addColorStop(1, 'rgba(' + c + ',0)'); x.globalCompositeOperation = 'lighter'; x.fillStyle = gr; x.fillRect(X(l.nm) - wd * 2, top, wd * 4, h); x.fillStyle = 'rgba(' + c + ',' + (0.55 + 0.45 * l.w) + ')'; x.fillRect(X(l.nm) - wd / 2, top, wd, h); x.globalCompositeOperation = 'source-over'; });
      x.restore(); x.fillStyle = '#9FB2D4'; x.font = '600 ' + H * 0.115 + 'px "IBM Plex Sans",sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(on ? 'what the telescope has seen' : 'no light yet', 10, H * 0.075);
      /* the known barcodes, small, to lay beside an unknown one */ const known = /unknown/.test(q.tube) ? ['hydrogen', 'helium', 'neon'] : []; if (known.length && s.cross) known.forEach((k, i) => { const y = H * (0.62 + i * 0.128), hh = H * 0.112; x.fillStyle = '#000'; x.fillRect(0, y, W, hh); M.spectrum(k).lines.filter(l => l.nm >= 400 && l.nm <= 700).forEach(l => { x.fillStyle = css(l.rgb); x.globalAlpha = 0.4 + 0.6 * l.w; x.fillRect(X(l.nm) - 2, y, 4, hh); x.globalAlpha = 1; }); x.fillStyle = '#E7EDFB'; x.fillText(k, 10, y + hh / 2); }); else { x.textAlign = 'center'; [['violet', 418, '#B48CFF'], ['blue', 462, '#6FA0FF'], ['green', 528, '#7CF07C'], ['yellow', 570, '#FFE25A'], ['orange', 617, '#FFA24A'], ['red', 665, '#FF7A6A']].forEach(([t, nm, c]) => { x.fillStyle = c; x.fillText(t, X(nm), H * 0.70); }); }
    });
  }


  /* ---------- 6. catch the electron ---------- */
  const CR = 0.130, CZ = 0.052 + CR;
  const cScale = p => CR * 0.94 / (p.catom === 'helium' ? 0.135 : p.step === '1s' ? 0.21 : p.step === '2s' ? 0.62 : 0.80);      // metres on the stage for each nanometre
  const WIDE = [0.274, -0.060, 0], TRG = n => n ? [-0.150, -0.205, 0] : [-0.268, -0.060, 0];
  function drawCloud(S, g) {
    netSame(S); const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), k = cScale(p), N = S.dots.length;
    const sc = G.scene(S, 'cloud' + p.catom + p.step + n, K => {
      K.lab({ w: 1.1, d: 0.62, top: 'slate', room: 0.10 }); const gl = A.globe(K, CR, { at: [0, 0.02, 0] }), dt = K.swarm(MANY, 1, new K.T.MeshBasicMaterial({ color: '#8FE0FF', toneMapped: false, transparent: true, opacity: 0.85 }), { in: gl.in, seg: 6, cast: false, receive: false }), my = K.swarm(4000, 1, new K.T.MeshBasicMaterial({ color: '#FFD36B', toneMapped: false, transparent: true, opacity: 0.9 }), { in: gl.in, seg: 6, cast: false, receive: false }), tb = K.group({ at: TRG(n) }), nu = K.glow('#FFB08A', 0.012, { in: gl.in, alpha: 1 }), net = A.net(K, { in: gl.in }), fl = K.glow('#FFF2C0', 0.05, { in: gl.in, alpha: 0 });
      K.box([0.040, 0.040, 0.016], 'plastic', { in: tb, at: [0, 0, 0.008], bevel: 0.003, m: { color: '#2A313C' } }); K.cyl(0.0130, 0.008, 'gloss', { in: tb, at: [0, 0, 0.016], m: { color: '#D8432F' } }); if (!n) { const wb = K.group({ at: WIDE }); K.box([0.040, 0.040, 0.016], 'plastic', { in: wb, at: [0, 0, 0.008], bevel: 0.003, m: { color: '#2A313C' } }); K.cyl(0.0130, 0.008, 'gloss', { in: wb, at: [0, 0, 0.016], m: { color: '#2F86D8' } }); } const k = cScale(p), rings = (p.catom === 'helium' ? [0.05, 0.1] : p.step === '1s' ? [0.1, 0.2] : [0.3, 0.6]).map(r => { const t = K.mesh(new K.T.TorusGeometry(r * k, 0.0006, 6, 120), 'glow', { in: gl.in, cast: false, m: { color: '#FFD36B', transparent: true, opacity: 0.7 } }); t.rotation.x = Math.PI / 2; return t; });
      gl.plate.write([p.catom.toUpperCase() + ' × ' + words(k * 1e9 / 1e6 * 1).replace(/ .*/, '') + ' MILLION'.replace('MILLION', k * 1e9 >= 1e9 ? 'BILLION' : 'MILLION'), 'every dot: one catch, in a fresh atom']); const mt = K.meter('DOTS', { at: n ? [0.110, -0.205, 0] : [0.180, -0.055, 0], rot: [0, 0, n ? -0.08 : -0.3], w: 0.100, h: 0.056 }), m2 = K.meter('CLICKS', { at: n ? [-0.030, -0.205, 0] : [-0.180, -0.055, 0], rot: [0, 0, n ? 0.08 : 0.3], w: 0.100, h: 0.056 });
      gl.plate.visible = !n;
      return s => {
        const q = s.p; let c = 0; const r = s.dots.length > 1500 ? 0.0011 : s.dots.length > 200 ? 0.0015 : 0.0024; for (let i = 0; i < s.dots.length; i++) { const d = s.dots[i]; if (q.cut && d[1] < 0) continue; const x = d[0] * k, y = d[1] * k, z = d[2] * k; if (x * x + y * y + z * z > CR * CR * 0.98) continue; const last = i === s.dots.length - 1 && s.dots.length < 130; dt.at(c++, x, y, z, last ? r * 2.2 : r); } dt.done(c); c = 0; if (q.catches === 0) s.mine.forEach(d => { const x = d[0] * k, y = d[1] * k, z = d[2] * k; if (x * x + y * y + z * z < CR * CR * 0.98) my.at(c++, x, y, z, s.mine.length > 1200 ? 0.0013 : 0.0019); }); my.done(c);
        rings.forEach(t => { const a = s.cam.theta, f = s.cam.phi; t.quaternion.setFromUnitVectors(new K.T.Vector3(0, 0, 1), new K.T.Vector3(Math.cos(f) * Math.cos(a), Math.cos(f) * Math.sin(a), Math.sin(f))); t.visible = s.dots.length >= 100 || s.mine.length >= 60 && q.catches === 0; }); net.visible = q.catches === 0; net.scale.setScalar(q.nw * k); net.position.set(q.nx * k, 0, q.nz * k); fl.visible = s.pulse > 0 && net.visible; if (fl.visible) { fl.position.copy(net.position); fl.material.color.set(s.click > 0 ? '#9CFFC0' : '#6A7690'); fl.material.opacity = s.pulse * (s.click > 0 ? 1 : 0.5); fl.scale.setScalar(q.nw * k * (s.click > 0 ? 4 : 2.5)); }
        mt.show((s.p.catches ? s.dots.length : s.mine.length).toLocaleString('en-US').replace(',', ' '), '', s.p.catches ? '#8FE0FF' : '#FFD36B', ''); m2.show(s.tries && !s.p.catches ? String(s.last) : '– –', '', s.click > 0 && s.pulse > 0 ? '#7CF0B0' : '#FFD27A', '');
      };
    }, { env: 0.22, key: 0.9, focus: [0, 0, 0.12], radius: 0.40, frame: [[-0.292, -0.095, 0], [0.300, 0.06, 0.316]], frameN: n ? [[-0.176, -0.235, 0], [0.170, 0.10, 0.322]] : null, view: { theta: -1.5, phi: 0.14 } });
    G.draw(g, S, sc, { bg: '#070B11' });
    const c = [0, 0.02, CZ], at = [c[0] + p.nx * k, c[1], c[2] + p.nz * k]; if (p.catches === 0) { G.handle(g, S, at, 'net'); } G.handle(g, S, [TRG(n)[0], TRG(n)[1], 0.024], 'fire', { r: 13 }); if (!n && p.catches < MANY) G.handle(g, S, [WIDE[0], WIDE[1], 0.024], 'wide', { r: 13 });
    const R0 = p.catom === 'helium' ? 0.05 : p.step === '1s' ? 0.1 : 0.3, inside = N ? S.dots.filter(d => Math.hypot(...d) < R0).length : 0, share = N ? Math.round(inside / N * 100) : 0;
    const glass = [[-CR * 0.72, 0.02 - CR * 0.72, CZ - 0.02], [CR * 0.72, 0.02 + CR * 0.72, CZ + 0.02]]; names(g, S, [{ box: glass, to: [c[0] + R0 * k * 0.72, 0.02, CZ + R0 * k * 0.72], at: [c[0] + R0 * k * 0.72, 0.02, CZ + R0 * k * 0.72], text: N < 100 || n ? null : R0 + ' nanometres from the centre', sub: N >= 100 ? share + ' % of the dots are nearer than this' : null, side: n ? 't' : 'r', colour: '#FFD36B' }, { box: glass, to: [0, 0.02, CZ], at: [0, 0.02, CZ], text: N > (n ? 0 : 400) || n && !N && S.mine.length >= 60 ? null : 'nucleus', sub: 'far too small to see', side: n ? 't' : 'l' }, { box: [TRG(n).map((v, i) => v - (i < 2 ? 0.02 : 0)), TRG(n).map((v, i) => v + (i < 2 ? 0.02 : 0.026))], to: TRG(n).map((v, i) => i === 2 ? 0.026 : v), at: TRG(n), text: p.catches === 0 ? 'trigger' : n ? 'small net' : 'trigger', sub: n ? null : p.catches ? 'the small net again' : '500 atoms', side: n ? 't' : 'tlbr', drop: !n }, { box: [WIDE.map((v, i) => v - (i < 2 ? 0.02 : 0)), WIDE.map((v, i) => v + (i < 2 ? 0.02 : 0.026))], to: [WIDE[0], WIDE[1], 0.026], at: WIDE, text: n ? null : 'net wide open', sub: p.catches >= MANY ? '6,000 catches: full' : '500 more catches', side: 'trbl', drop: true }], [[[-CR * 0.7, 0.02 - CR * 0.7, CZ - CR * 0.7], [CR * 0.7, 0.02 + CR * 0.7, CZ + CR * 0.7]], n ? [[-0.085, -0.24, 0], [0.165, -0.17, 0.066]] : [[-0.236, -0.09, 0], [-0.125, -0.02, 0.066]]].concat(n ? [] : [[[0.125, -0.09, 0], [0.236, -0.02, 0.066]]]));
    const el = p.catom === 'helium' ? 'two electrons' : 'one electron';
    K0.header(g, !N ? (S.tries ? S.last + ' of 500 clicked here. ' + (S.pulls < 3 ? (n ? 'Move the net' : 'Move the net and compare') : S.pulls < 6 ? 'Where are the clicks thickest?' : (n ? 'Now slide “catches”' : 'Now open the net wide: the blue button')) : cap(p.catom) + ' has ' + el + (n || p.catches ? '. Where is it?' : '. Where is it? Put the net somewhere and pull the trigger')) : N < 100 ? many(N, 'catch').replace('catchs', 'catches') + '. ' + (N < 30 ? 'No pattern yet' : 'Is that a shape?') : N < 1000 ? N + ' catches. ' + (p.step === '2p' ? (N < 500 ? 'Is that a shape?' : 'Two lobes, and an empty waist') : 'A shape is forming, thickest near the centre') : n ? N.toLocaleString('en-US') + ' catches: where it is likely to be' : N.toLocaleString('en-US') + ' catches, ' + (p.catom === 'helium' ? 'two electrons' : 'one electron') + '. We cannot say where it is, only where it is likely',
      n && N >= 100 ? share + ' % of the dots lie within ' + R0 + ' nanometres (gold ring)' : N ? 'each dot is one catch in a fresh atom · nothing here shows a path' : S.tries ? (n ? 'same net, one pull for each place' : 'same net, one pull for each place, so that you can compare · each dot is a fresh atom') : p.catches ? 'each catch is made in a fresh atom, and leaves one dot' : 'one pull looks once into each of 500 fresh atoms · a click leaves a dot');
  }

  /* ---------- 7. five models, four tests, one stamp ---------- */
  const QN = { metal: 'heat a metal', foil: 'fire at gold foil', light: 'leave it alone, read its light', net: 'catch the electron', gas: 'let it fill a jar' };
  const NM = { ball: 'solid ball', pudding: 'pudding', planets: 'planet', rings: 'ring', cloud: 'cloud' };
  const MX = i => -0.180 + i * 0.090, CGR = 0.082, CGZ = 0.052 + CGR;
  function modelParts(K, A, r, key, o) {                                     // one of the five models inside a globe of radius r; .step(t, S)
    const g = K.group(o), T = K.T, r1 = r * 0.72; if (key === 'ball') { K.sphere(r1, 'wood', { in: g, m: { color: '#C79A5E' } }); return { g, step() {} }; }
    if (key === 'pudding') { K.sphere(r1, 'wax', { in: g, m: { color: '#E39A5A', transparent: true, opacity: 0.55, roughness: 0.5 } }); const e = K.swarm(13, r * 0.055, 'gloss', { in: g, seg: 14, m: { color: '#4FA8E0' } }); for (let i = 0; i < 13; i++) { const z = 1 - 2 * (i + 0.5) / 13, a = i * 2.4, s = Math.sqrt(1 - z * z), q = r1 * 0.80; e.at(i, Math.cos(a) * s * q, Math.sin(a) * s * q, z * q); } e.done(); return { g, step(t) { g.rotation.z = t * 0.15; } }; }
    const nu = K.sphere(r * 0.06, 'gloss', { in: g, m: { color: A.PAINT.p } }), gl = K.glow('#FFB08A', r * 0.5, { in: g, alpha: 0.6 }); void nu; void gl;
    if (key === 'cloud') { const h = A.haze(K, r * 0.98, '#5EA8FF', { in: g }); h.set(r * 0.42, 1.2); return { g, step() {} }; }
    if (key === 'rings') { const R = [0.26, 0.52, 0.86].map(k => k * r); R.forEach(q => { const t = K.mesh(new T.TorusGeometry(q, r * 0.008, 8, 90), 'glow', { in: g, cast: false, m: { color: '#7F97C4' } }); t.rotation.x = 1.15; }); const e = A.spark(K, r * 0.07, { in: g }); return { g, step(t) { const u = t * 0.35, k = [0, 2, 1][Math.floor(u) % 3], k0 = [0, 2, 1][(Math.floor(u) + 2) % 3], f = u - Math.floor(u), q = f < 0.12 ? lerp(R[k0], R[k], f / 0.12) : R[k], a = t * 5 / (k + 1); e.position.set(Math.cos(a) * q, Math.sin(a) * q * Math.cos(1.15), Math.sin(a) * q * Math.sin(1.15)); } }; }
    const e = A.spark(K, r * 0.08, { in: g }), tr = A.ribbon(K, 160, r * 0.016, '#7FC8F0', { in: g }), P = []; return { g, step(t, S) { if (S && S.go < 0.2) P.length = 0; const q = S ? clamp(S.pt.r / M.A0, 0, 1) : 1, a = S ? S.ang : t * 4, R = r * 0.86 * q, p = [Math.cos(a) * R, Math.sin(a) * R * 0.42, Math.sin(a) * R * 0.90]; e.visible = tr.visible = !(S && S.pt.gone); e.position.set(...p); P.push(p); while (P.length > 160) P.shift(); while (P.length < 160) P.unshift(p); tr.set(P); } };
  }
  function drawChanging(S, g) {
    const p = S.p, G = window.GL3, K0 = kit(), A = A7(), n = nar(g), m = M.MODELS.find(q => q.key === p.mod), v = S.say;
    const sc = G.scene(S, 'changing' + p.mod + n, K => {
      K.lab({ w: 1.3, d: 0.7, top: 'wood', room: 0.5 }); const gl = A.globe(K, CGR, { at: [0, -0.02, 0] }), mp = modelParts(K, A, CGR, p.mod, { in: gl.in }), fl = K.glow('#CFE4FF', 0.3, { in: gl.in, alpha: 0 }); gl.plate.write([m.name.toUpperCase(), m.who + ', ' + m.year]);
      // the shelf of models
      K.box([0.460, 0.070, 0.010], 'wood', { at: [0, 0.120, 0.232] }); [-0.215, 0.215].forEach(x => K.box([0.010, 0.060, 0.228], 'wood', { at: [x, 0.120, 0.114] })); const small = M.MODELS.map((q, i) => { const s = A.globe(K, 0.028, { at: [MX(i), 0.116, 0.237] }), w = modelParts(K, A, 0.028, q.key, { in: s.in }); s.plate.write([q.name, q.year]); s.visible = true; return w; });
      const sign = K.screen(0.452, 0.030, { at: [0, 0.083, 0.222], rot: [Math.PI / 2, 0, 0], px: 1600, lit: false }); sign.paint('s', (x, W, H) => { x.fillStyle = '#3A2414'; x.fillRect(0, 0, W, H); x.fillStyle = '#FFF1D8'; x.font = '700 ' + H * 0.62 + 'px "IBM Plex Sans",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; ['ball', 'pudding', 'planets', 'rings', 'cloud'].forEach((t, i) => x.fillText(t, (MX(i) / 0.452 + 0.5) * W, H * 0.54)); });
      const scr = [[-0.216, 0.12, 'MODEL SAYS'], [0.216, -0.12, 'REAL ATOMS']].map(([x, r, t]) => { const b = K.group({ at: [x, 0.010, 0.118], rot: [-0.10, 0, r] }); K.box([0.236, 0.012, 0.196], 'plastic', { in: b, at: [0, 0.007, 0], m: { color: '#1E2631' }, bevel: 0.003 }); K.box([0.09, 0.05, 0.006], 'castIron', { in: b, at: [0, 0.012, -0.114] }); K.cyl(0.006, 0.03, 'steel', { in: b, at: [0, 0.012, -0.118] }); K.keep(b, 0.236, 0.02, 0.196); const s = K.screen(0.228, 0.188, { in: b, at: [0, 0, 0], rot: [Math.PI / 2, 0, 0], px: 640 }); return { s, t }; });
      const stamp = [[-0.098, '#2F9E5A', 'FITS'], [0.098, '#C8412F', 'BREAKS']].map(([x, c, t]) => { const q = K.group({ at: [x, -0.150, 0] }); K.box([0.052, 0.026, 0.010], 'rubber', { in: q, at: [0, 0, 0.005], m: { color: c } }); K.lathe([[0.0, 0], [0.012, 0], [0.007, 0.012], [0.006, 0.024], [0.0125, 0.034], [0.009, 0.046], [0, 0.048]], 'wood', { in: q, at: [0, 0, 0.010], m: { color: '#A8632F' } }); const s = K.screen(0.050, 0.009, { in: q, at: [0, -0.0135, 0.005], rot: [Math.PI / 2, 0, 0], px: 256 }); s.paint(t, (x2, W, H) => { x2.fillStyle = c; x2.fillRect(0, 0, W, H); x2.fillStyle = '#fff'; x2.font = '700 ' + H * 0.9 + 'px "IBM Plex Sans",sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText(t, W / 2, H * 0.55); }); return q; });
      return s => {
        mp.step(s.ta, s.p.mod === 'planets' && s.p.test === 'light' ? s : null); small.forEach(w => w.step(s.ta)); const c = s.p.mod === 'planets' && s.p.test === 'light' && s.pt.gone ? clamp(1 - (s.go - RUNT * s.p.slow) / 0.8, 0, 1) : 0; fl.visible = c > 0; fl.material.opacity = c;
        const pl2 = s.p.mod === 'planets' && s.p.test === 'light'; scr.forEach((q, i) => paintTest(q.s, q.t, !s.done && (!i || pl2) ? 'wait' : i ? 'cloud' : s.p.mod, s.p.test, i ? shortSay('cloud', s.p.test) : shortSay(s.p.mod, s.p.test), s)); stamp.forEach((q, i) => { const on = s.stamp && s.stamp.yes === !i ? s.stampT : 0; q.position.z = 0.05 * Math.sin(Math.PI * on); });
      };
    }, { env: 0.40, key: 1.7, focus: [0, 0, 0.12], radius: 0.5, frame: [[-0.330, -0.205, 0], [0.330, 0.13, 0.350]], frameN: n ? [[-0.325, -0.170, 0], [0.325, 0.13, 0.345]] : null, view: { theta: -1.57, phi: 0.16 } });
    G.draw(g, S, sc, { bg: BG });
    if (S.done) { G.handle(g, S, [-0.098, -0.150, 0.050], 'fits', { r: 12 }); G.handle(g, S, [0.098, -0.150, 0.050], 'breaks', { r: 12 }); } M.MODELS.forEach((q, i) => { if (q.key !== p.mod) G.handle(g, S, [MX(i), 0.080, 0.262], 'm:' + q.key, { r: 9 }); });
    const pl = p.mod === 'planets' && p.test === 'light', st = S.stamp;
    names(g, S, [{ box: [[-0.126, -0.165, 0], [-0.072, -0.135, 0.05]], at: [-0.098, -0.150, 0.03], text: S.done && !S.stamp ? 'it fits' : null, side: 'l', colour: '#8BE8B0' }, { box: [[0.072, -0.165, 0], [0.126, -0.135, 0.05]], at: [0.098, -0.150, 0.03], text: S.done && !S.stamp ? 'it breaks' : null, side: 'r', colour: '#FFA79C' }]);
    K0.header(g, st ? (st.ok ? (st.yes ? 'You say it fits, and it does' : 'You say it breaks, and it does') : (st.yes ? 'Look again: the two screens do not agree' : 'Look again: the two screens agree')) + '. The ' + NM[p.mod] + ' model against “' + QN[p.test] + '”' : pl ? (S.pt.gone ? 'Gone. The planet atom fell in after 16 million-millionths of a second' : S.go <= 0 ? (n ? 'The planet atom of 1911. Leave it alone' : 'The planet atom of 1911: an electron circles the nucleus. Leave it alone') : S.pt.r > 0.86 * M.A0 ? (n ? 'Going round, it gives off light' : 'A charge that goes round gives off light, and so loses energy') : n ? 'It loses energy, and it is falling in' : 'It gives off light and loses energy, and so it is falling in') : S.done ? 'Compare the two screens, then stamp: does the ' + NM[p.mod] + ' model fit?' : n ? cap(NM[p.mod]) + ' model, ' + m.year + ': ' + QN[p.test] : 'The ' + NM[p.mod] + ' model (' + m.who + ', ' + m.year + ') meets the test: ' + QN[p.test],
      pl && S.go <= 0 ? 'watch its electron' : pl ? (n ? '' : (Math.round(S.pt.turns / 100) * 100).toLocaleString('en-US') + ' turns · ') + 'clock: ' + ((S.age || 0) * 1e12).toFixed(1) + ' million-millionths of a second' + (n ? '' : ' · slowed about ' + words(4.5e11 * p.slow) + ' times') : 'sizes are not to scale in any of the five models');
  }
  /* what a test shows on its screen: worked out from each model's own rule, not chosen by hand */
  const shortSay = (m, t) => ({ gas: 'fills its jar', metal: m === 'ball' ? 'nothing comes out' : 'the same − bits each time', foil: m === 'ball' ? 'every bullet is stopped' : m === 'pudding' ? 'none comes back' : '1 in 12,000 comes back', light: m === 'ball' ? 'no light at all' : m === 'pudding' ? 'one smudge of light' : m === 'planets' ? 'falls in at once' : 'lasts, and gives 4 lines', net: m === 'cloud' ? 'a fuzzy ball of dots' : m === 'rings' ? 'dots on one ring' : m === 'planets' ? 'dots along a path' : m === 'pudding' ? 'dots in one place' : 'no electron, no dots' })[t];
  function paintTest(sc, title, mod, test, words2, s) {
    if (mod === 'wait') { const k = Math.floor(s.ta * 2) % 3; sc.paint([title, 'wait', k].join(), (x, W, H) => { const F = '"IBM Plex Sans",sans-serif'; x.fillStyle = '#0A111B'; x.fillRect(0, 0, W, H); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#9FB2D4'; x.font = '700 56px ' + F; x.fillText(title, W / 2, 40); for (let i = 0; i < 3; i++) { x.fillStyle = i === k ? '#FFD36B' : '#33415A'; x.beginPath(); x.arc(W / 2 + (i - 1) * 70, H * 0.47, 16, 0, TAU); x.fill(); } x.fillStyle = '#C6D4F0'; x.font = '600 48px ' + F; x.fillText('testing', W / 2, H * 0.89); }); return; }
    const run = test === 'light' && mod === 'planets' ? (s.pt.gone ? 'gone' : 'on' + Math.floor(s.ta * 8)) : ''; sc.paint([title, mod, test, run, !!s.stamp].join(), (x, W, H) => {
      const F = '"IBM Plex Sans",sans-serif', h = hsh; x.fillStyle = '#0A111B'; x.fillRect(0, 0, W, H); x.fillStyle = '#9FB2D4'; x.font = '700 56px ' + F; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(title, W / 2, 40); const cx = W / 2, cy = H * 0.47, dot = (a, b, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); };
      if (test === 'foil') { x.strokeStyle = '#FFCB5C'; x.lineWidth = 7; x.beginPath(); x.moveTo(cx, cy - 120); x.lineTo(cx, cy + 120); x.stroke(); for (let i = 0; i < 15; i++) { const y = cy + (i - 7) * 15; x.strokeStyle = '#FFE3B0'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(60, y); x.lineTo(cx - 4, y); if (mod === 'ball') { x.lineTo(cx - 60 - 60 * h(i, 1), y + (h(i, 2) - 0.5) * 120); } else { const d = mod === 'pudding' ? (h(i, 3) - 0.5) * 6 : i === 9 ? null : (h(i, 3) - 0.5) * 26; if (d == null) x.lineTo(110, y - 105); else x.lineTo(W - 60, y + d); } x.stroke(); } }
      if (test === 'foil') { x.fillStyle = '#FFE3B0'; x.font = '600 40px ' + F; x.fillText(mod === 'ball' ? 'fired 12,000 · through 0' : 'fired 12,000 · came back ' + (mod === 'pudding' ? 0 : 1), cx, H * 0.755); }
      if (test === 'light') { x.fillStyle = '#000'; x.fillRect(50, cy - 60, W - 100, 120); const X = nm => 50 + (nm - 390) / 320 * (W - 100); if (mod === 'rings' || mod === 'cloud') M.spectrum('hydrogen').lines.forEach(l => { x.fillStyle = 'rgb(' + l.rgb.map(v => Math.round(v * 255)).join() + ')'; x.fillRect(X(l.nm) - 3, cy - 60, 7, 120); }); else if (mod === 'pudding') { const g = x.createLinearGradient(X(560), 0, X(700), 0); g.addColorStop(0, 'rgba(255,90,60,0)'); g.addColorStop(0.5, 'rgba(255,90,60,.7)'); g.addColorStop(1, 'rgba(255,90,60,0)'); x.fillStyle = g; x.fillRect(X(560), cy - 60, X(700) - X(560), 120); } else if (mod === 'planets') { x.fillStyle = '#C6D4F0'; x.font = '600 44px ' + F; x.fillText(run === 'gone' ? 'the atom is gone' : 'only light we cannot see', cx, cy, W - 120); } }
      if (test === 'net') { x.strokeStyle = '#33415A'; x.lineWidth = 2; const r = M.rng(5); if (mod === 'cloud') for (let i = 0; i < 700; i++) { const q = M.catchOne(r, 'hydrogen', '1s'); dot(cx + q[0] * 640, cy + q[2] * 640, 2.6, '#8FE0FF'); } else if (mod === 'rings') for (let i = 0; i < 260; i++) { const a = TAU * r(); dot(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84, 3, '#8FE0FF'); } else if (mod === 'planets') for (let i = 0; i < 260; i++) { const a = TAU * r(); dot(cx + Math.cos(a) * 110, cy + Math.sin(a) * 62, 3, '#8FE0FF'); } else if (mod === 'pudding') for (let i = 0; i < 60; i++) dot(cx + M.gauss(r) * 7, cy + M.gauss(r) * 7, 3, '#8FE0FF'); }
      if (test === 'metal') { [['#C9CED4', 'iron'], ['#E08A5B', 'copper'], ['#FFCB5C', 'gold']].forEach(([c, t], i) => { const X0 = 130 + i * 190; x.fillStyle = c; x.fillRect(X0 - 50, cy + 60, 100, 26); x.fillStyle = '#9FB2D4'; x.font = '500 24px ' + F; x.fillText(t, X0, cy + 106); if (mod !== 'ball') for (let j = 0; j < 9; j++) { const a = X0 + (h(j + i * 9, 1) - 0.5) * 90, b = cy + 40 - h(j + i * 9, 2) * 140; dot(a, b, 9, '#4FA8E0'); x.fillStyle = '#fff'; x.font = '700 20px ' + F; x.fillText('−', a, b + 1); } }); }
      if (test === 'gas') { x.strokeStyle = '#BFE0DE'; x.lineWidth = 5; x.strokeRect(cx - 150, cy - 110, 300, 210); for (let i = 0; i < 34; i++) dot(cx + (h(i, 1) - 0.5) * 270, cy - 5 + (h(i, 2) - 0.5) * 180, 9, '#E8C38A'); }
      let px = 62; const T = cap(words2), ws = T.split(' '), fit = p => { x.font = '600 ' + p + 'px ' + F; const L = []; let l = ''; ws.forEach(w => { if (l && x.measureText(l + ' ' + w).width > W - 30) { L.push(l); l = w; } else l = l ? l + ' ' + w : w; }); L.push(l); return L; }; let L = fit(px); while (L.length > 1 && px > 50) L = fit(--px); if (L.length > 1) L = fit(px = 48); x.fillStyle = '#F3F6FD'; (s.stamp ? L : []).slice(0, 2).forEach((t, i) => x.fillText(t, cx, H * (L.length > 1 ? 0.86 : 0.89) + (i - (L.length - 1) / 2) * px * 1.1));
    });
  }
  /* the results so far, by the student's own stamps: five models down, four tests across */
  function drawChart(S, g) {
    const x = g.ctx, W = g.w, H = g.h, L = S.log.stamps, T = M.TESTS.filter(t => t !== 'gas'), F = 'px "IBM Plex Sans",sans-serif', x0 = Math.min(118, W * 0.28), cw = (W - x0 - 10) / 4, y0 = 40, rh = (H - y0 - 8) / 5; x.clearRect(0, 0, W, H); x.save(); x.textBaseline = 'middle'; x.fillStyle = g.theme['text-2']; x.textAlign = 'center'; x.font = '600 12' + F; ['heat metal', 'gold foil', 'its light', 'the net'].forEach((t, i) => x.fillText(t, x0 + cw * (i + 0.5), 22));
    M.MODELS.forEach((m, j) => { const y = y0 + rh * j; if (m.key === S.p.mod) { x.fillStyle = 'rgba(255,196,80,.16)'; x.fillRect(4, y, W - 8, rh); } x.textAlign = 'left'; x.fillStyle = g.theme['text-2']; x.font = '600 13' + F; x.fillText(m.name.replace(' with steps', ''), 10, y + rh * 0.38); x.fillStyle = g.theme['text-3']; x.font = '500 11' + F; x.fillText(m.year, 10, y + rh * 0.74); T.forEach((t, i) => { const X = x0 + cw * i, now = m.key === S.p.mod && t === S.p.test; x.strokeStyle = now ? '#FFD36B' : 'rgba(150,170,210,.30)'; x.lineWidth = now ? 1.8 : 1; x.strokeRect(X + 2, y + 2, cw - 4, rh - 4); const k = L[m.key + t]; if (!k) return; x.save(); x.translate(X + cw / 2, y + rh / 2); x.rotate(-0.06 + 0.12 * hsh(i * 7 + j, 1)); x.textAlign = 'center'; x.fillStyle = x.strokeStyle = !k.ok ? '#F0B84A' : k.yes ? '#6FE0A0' : '#FF8E80'; x.lineWidth = 1.8; x.font = '700 12' + F; const w = k.ok ? (k.yes ? 'FITS' : 'BREAKS') : 'look again', tw = x.measureText(w).width; x.strokeRect(-tw / 2 - 5, -10, tw + 10, 20); x.fillText(w, 0, 1); x.restore(); }); }); x.restore();
  }


  function drawStage(S, g) { S.nar = nar(g); camFit(S); ({ particles: drawParticles, number: drawNumber, isotopes: drawIsotopes, early: drawEarly, lamp: drawLamp, cloud: drawCloud, changing: drawChanging })[S.p.setup](S, g); }

  /* the gold rings */
  function onDrag(S, e) {
    const p = S.p, G = window.GL3, dn = e.phase === 'start', up = e.phase === 'end'; if (dn) { S.dx = 0; S.dy = 0; } else { S.dx += e.dx || 0; S.dy += e.dy || 0; }
    if (p.setup === 'particles' && up) { const k = { e: 'oe', p: 'op', n: 'on' }[e.id], [Z, N] = ATOMS[p.atom]; if (k) p[k] = Math.min(e.id === 'n' ? N : Z, Math.round(p[k]) + 1); }
    if (p.setup === 'number' && up) { const d = e.id[1] === '-' ? -1 : 1, h = p.shelf === 'heavy', k = e.id[0]; if (k === 'e') p.de = clamp(Math.round(p.de) + d, -3, 3); else if (k === 'p') { if (h) p.dp = clamp(Math.round(p.dp) + d, -6, 2); else p.lp = clamp(Math.round(p.lp) + d, -5, 14); } else if (h) p.dn = clamp(Math.round(p.dn) + d, -8, 8); else p.ln = clamp(Math.round(p.ln) + d, -6, 16); }
    if (e.id === 'beam' && up) p.beam = 'on'; if (e.id === 'gun' && up) p.gun = 'on'; if (e.id === 'switch' && up) p.lamp = 'on';
    if (e.id === 'wheel') {                                                    // the rim follows the hand round the axle
      if (dn) { S.wa = null; S.wm = p.mag; } else if (!up) { const o = G.at(S, [WX, -0.160, WZ]), a = G.at(S, rimAt(0)), b = G.at(S, rimAt(Math.PI / 2)), ax = a.x - o.x, ay = a.y - o.y, bx = b.x - o.x, by = b.y - o.y, D = ax * by - ay * bx, f = (x, y) => { const u = x - o.x, v = y - o.y; return Math.atan2((ax * v - ay * u) / D, (u * by - v * bx) / D); };
        if (Math.abs(D) > 40 && e.x != null) { const t = f(e.x, e.y); if (S.wa == null) S.wa = f(e.x - (e.dx || 0), e.y - (e.dy || 0)); S.wm -= Math.atan2(Math.sin(t - S.wa), Math.cos(t - S.wa)) * WGEAR; S.wa = t; } else S.wm += (e.dx || 0) * 0.1; S.wm = clamp(S.wm, 60, 200); p.mag = Math.round(S.wm * 10) / 10; }
    }
    if (e.id === 'arm' && !dn && !up) { let best = 1e9, k = p.arm; for (let a = 0; a <= 135; a += 15) { const q = G.at(S, archAt(a, Math.PI / 2)), v = Math.hypot(q.x - e.x, q.y - e.y); if (v < best) { best = v; k = a; } } p.arm = k; }
    if (e.id === 'aim') { const a = G.at(S, [-0.232, -0.01, AZ - AR]), b = G.at(S, [-0.232, -0.01, AZ + AR]); if (!dn && !up) p.aim = clamp(Math.round((e.y - a.y) / (b.y - a.y) * 200 - 100) / 100, -1, 1); if (up) shootOne(S); }
    if (e.id === 'eye' && !dn && !up) { const c = G.at(S, [PRX, -0.045, 0.102]), f = nm => { const a = -((M.armAngle(nm) - M.armAngle(550)) * FAN * Math.PI / 180 + 0.02), q = G.at(S, [PRX + Math.cos(a) * 0.165, -0.045 + Math.sin(a) * 0.165, 0.102]); return Math.atan2(q.y - c.y, q.x - c.x); }, t = Math.atan2(e.y - c.y, e.x - c.x), A0 = f(700), A1 = f(400); let lo = 400, hi = 700; for (let k = 0; k < 14; k++) { const m = (lo + hi) / 2; if ((f(m) - t) * (A0 - A1) > 0) hi = m; else lo = m; } p.eye = clamp(Math.round((lo + hi) / 2), 400, 700); }
    if (e.id === 'kick' && up) kickIt(S); if (e.id.slice(0, 4) === 'fall' && up) fallTo(S, +e.id[4]);
    if (e.id === 'net' && !dn && !up) { const k = cScale(p), o = G.at(S, [0, 0.02, CZ]), s = o.s || 1000, R = CR * 0.9 / k; p.nx += (e.dx || 0) / s / k; p.nz -= (e.dy || 0) / s / k; const d = Math.hypot(p.nx, p.nz); if (d > R) { p.nx *= R / d; p.nz *= R / d; } }
    if (e.id === 'fire' && up) { if (p.catches) { p.catches = 0; S.dots = []; S.due = 0; } else tryNet(S); } if (e.id === 'wide' && up) p.catches = Math.min(MANY, Math.round(p.catches / 10) * 10 + 500);
    if ((e.id === 'fits' || e.id === 'breaks') && up) stampIt(S, e.id === 'fits'); if (e.id.slice(0, 2) === 'm:' && up) { p.mod = e.id.slice(2); setup(S); }
  }

  /* ============================================================
     GRAPHS — what has been measured, never what will be
     ============================================================ */
  const CA = '#FFB27A', CB = '#7CC8FF', bars = (P, g, V) => P.clip(() => V.forEach(([i, v, c]) => P.area([[i - 0.32, v], [i + 0.32, v]], 0, g.alpha(c, 0.85))));
  function plot1(S, g) {
    const p = S.p, K = kit(), T = g.theme;
    const later = (x, y) => { const P = g.Plot({ xmin: 0, xmax: 1, ymin: 0, ymax: 1, pad: { t: 14 }, xlabel: x, ylabel: y, xfmt: () => '', yfmt: () => '' }).frame(); P.tag(0.5, 0.5, 'fills in when you have seen the result', T['text-3'], 'center'); };
    if (p.setup === 'particles' && !seen(S)) { later('what is left', 'mass (units)'); return; }
    if (p.setup === 'lamp' && !stairs(S)) { later('step', 'kick needed'); return; }
    if (p.setup === 'particles') { const [Z, N] = ATOMS[p.atom], a = S.at, V = [[0, a.Z * M.MU.p, '#E2553D'], [1, a.N * M.MU.n, '#8FA0B8'], [2, a.e * M.MU.e, '#6FD0FF']], ym = Math.max(1, Math.max(Z, N) * 1.25), P = g.Plot({ xmin: -0.5, xmax: 2.5, ymin: 0, ymax: ym, pad: { t: 14 }, xlabel: 'what is left', ylabel: 'mass (units)', xticks: [0, 1, 2], xfmt: v => ['protons', 'neutrons', 'electrons'][Math.round(v)] || '', yfmt: v => v.toFixed(ym < 3 ? 1 : 0) }).frame(); bars(P, g, V); V.forEach(v => P.tag(v[0], v[1] + ym * 0.05, v[0] === 2 ? (a.e ? (a.e * M.MU.e).toFixed(4) : '0') : v[1].toFixed(1), T['text-2'], 'center')); return; }
    if (p.setup === 'number') { const w = S.now, P = g.Plot({ xmin: -0.5, xmax: 2.5, ymin: 0, ymax: Math.max(10, Math.max(w.N, w.Z) * 1.2), pad: { t: 14 }, xlabel: 'pieces in the atom', ylabel: 'how many', xticks: [0, 1, 2], xfmt: v => ['protons', 'neutrons', 'electrons'][Math.round(v)] || '', yfmt: v => v.toFixed(0) }).frame(); bars(P, g, [[0, w.Z, '#E2553D'], [1, w.N, '#8FA0B8'], [2, w.e, '#6FD0FF']]); [w.Z, w.N, w.e].forEach((v, i) => P.tag(i, v + P.cfg.ymax * 0.04, String(v), T['text-2'], 'center')); return; }
    if (p.setup === 'isotopes') { wipePlate(S); const Z = ELS[p.el], av = Math.round(M.averageMass(ELS[p.el])), ks = (S.B.only != null ? [M.nuclide(Z, S.B.only)] : S.B.kinds).filter(k => k.known), lo = Math.min(av - 4, ...ks.map(k => k.A)) - 0.6, hi = Math.max(av + 4, ...ks.map(k => k.A)) + 0.6, mx = Math.max(10, ...ks.map(k => S.B.count[k.N] || 0)) * 1.15, P = g.Plot({ xmin: lo, xmax: hi, ymin: 0, ymax: mx, pad: { t: 14 }, xlabel: 'protons + neutrons', ylabel: 'atoms on the plate', xticks: Array.from({ length: Math.round(hi - lo) }, (_, i) => Math.ceil(lo) + i), xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => ks.forEach(k => { const v = S.B.count[k.N] || 0; P.area([[k.A - 0.3, v], [k.A + 0.3, v]], 0, g.alpha(CA, 0.85)); })); if (!S.B.total) P.tag((lo + hi) / 2, mx / 2, 'a bar for each mass that lands', T['text-3'], 'center'); return; }
    if (p.setup === 'early') { const L = S.log.places[placeKey(p)] || {}, P = g.Plot({ xmin: -8, xmax: 143, ymin: -0.6, ymax: 5.6, pad: { t: 14, l: 62 }, xlabel: 'where the glass stood (degrees)', ylabel: '', xticks: [0, 45, 90, 135], yticks: [0, 1, 2, 3, 4, 5], xfmt: v => v.toFixed(0), yfmt: v => ['1', '10', '100', '1,000', '10,000', '100,000'][Math.round(v)] || '' }).frame(); const k = Object.keys(L).filter(a => L[a][1] >= 10000); P.clip(() => k.forEach(a => { const v = L[a][0] / L[a][1] * 1e5; P.dot(+a, v > 0 ? Math.log10(Math.max(0.3, v)) : -0.35, 5, v > 0 ? CA : '#7E8AA3', '#05080F'); })); P.tag(141, 5.25, 'flashes for every 100,000 bullets', T['text-3'], 'right'); if (!k.length) P.tag(68, 2.6, 'a dot for every place you try', T['text-3'], 'center'); return; }
    if (p.setup === 'lamp') { const f = Object.values(S.fell || {}), P = g.Plot({ xmin: 0.4, xmax: 6.6, ymin: 0, ymax: 15, pad: { t: 14 }, xlabel: 'step', ylabel: 'kick needed', xticks: [1, 2, 3, 4, 5, 6], xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { P.hline(M.EION, '#FF7A5A', [4, 3]); for (let k = 1; k <= 6; k++) P.line([[k - 0.35, M.level_eV(k)], [k + 0.35, M.level_eV(k)]], CB, 3); f.forEach((q, i) => P.line([[q.from - 0.1 + i * 0.03, M.level_eV(q.from)], [q.to + 0.1, M.level_eV(q.to)]], q.seen ? 'rgb(' + M.rgbOf(q.nm).map(v => Math.round(v * 255)).join() + ')' : '#7E8AA3', 2)); }); P.tag(0.5, M.EION + 0.7, 'free', T['text-3'], 'left'); return; }
    if (p.setup === 'cloud') { const k = cloudR(p), n = 12, H = new Array(n).fill(0); S.dots.forEach(d => { const i = Math.floor(Math.hypot(...d) / k * n); if (i < n) H[i]++; }); const pts = H.map((v, i) => { const a = i / n * k, b = (i + 1) / n * k; return [(a + b) / 2, v / (b * b * b - a * a * a)]; }), mx = Math.max(1e-9, pts[0][1], pts[1][1]), P = g.Plot({ xmin: 0, xmax: k, ymin: 0, ymax: 1.1, pad: { t: 14 }, xlabel: 'distance from the nucleus (nm)', ylabel: 'how crowded the dots are', xfmt: v => v.toFixed(2), yfmt: () => '' }).frame(); P.clip(() => pts.forEach(q => P.area([[q[0] - k / n * 0.42, q[1] / mx], [q[0] + k / n * 0.42, q[1] / mx]], 0, g.alpha(CB, 0.8)))); if (S.dots.length < 30) P.tag(k / 2, 0.55, 'needs more catches', T['text-3'], 'center'); return; }
    drawChart(S, g);
  }
  const cloudR = p => p.catom === 'helium' ? 0.14 : p.step === '1s' ? 0.24 : 0.84;
  function plot2(S, g) {
    const p = S.p, K = kit(), T = g.theme;
    if (p.setup === 'particles') { const V = [['e', 0], ['p', 1], ['n', 2]].filter(q => S.seen[q[0]]).map(q => [q[1], Math.log10(S.seen[q[0]] / S.pull1 * 10), q[0] === 'e' ? '#6FD0FF' : q[0] === 'p' ? '#E2553D' : '#8FA0B8']), P = g.Plot({ xmin: -0.5, xmax: 2.5, ymin: 0, ymax: 8, pad: { t: 14, l: 66 }, xlabel: 'the piece you pulled', ylabel: '', xticks: [0, 1, 2], yticks: [1, 3, 5, 7], xfmt: v => ['electron', 'proton', 'neutron'][Math.round(v)] || '', yfmt: v => ({ 1: '1', 3: '100', 5: '10,000', 7: '1 million' })[Math.round(v)] || '' }).frame(); bars(P, g, V); if (!V.length) P.tag(1, 4, 'how hard each piece holds on', T['text-3'], 'center'); return; }
    if (p.setup === 'number') { const w = S.now, L0 = p.shelf === 'heavy' ? 74 : 1, L1 = p.shelf === 'heavy' ? 82 : 20, pts = []; for (let z = L0; z <= L1; z++) M.isotopes(z).filter(o => o.stable).forEach(o => pts.push([z, o.N])); const ys = pts.map(q => q[1]), P = g.Plot({ xmin: L0 - 1, xmax: L1 + 1, ymin: Math.min(...ys) - 3, ymax: Math.max(...ys, w.N) + 3, pad: { t: 14 }, xlabel: 'protons', ylabel: 'neutrons', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => { pts.forEach(q => P.dot(q[0], q[1], 2.6, '#7E8AA3')); P.dot(w.Z, w.N, 6, '#FFD36B', '#05080F'); }); P.tag(L0 - 0.6, Math.max(...ys) + 1, 'grey: every atom that lasts · gold: yours', T['text-3'], 'left'); return; }
    if (p.setup === 'isotopes') { const h = S.hist, av = h.length ? h[h.length - 1][1] : ELS[p.el] * 2, P = g.Plot({ xmin: 0, xmax: 6000, ymin: av - 0.8, ymax: av + 0.8, pad: { t: 14 }, xlabel: 'atoms counted', ylabel: 'average mass', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(1) }).frame(); P.clip(() => P.line(h, CB, 2.2)); P.tag(3000, av + 0.55, h.length ? 'an average, not the mass of any one atom' : 'the average of all that landed', T['text-3'], 'center'); return; }
    if (p.setup === 'early') { const V = Object.values(S.log.early).filter(q => q[3] >= 20000 && q[2] === 'nucleus' && q[0] === p.metal), ym = Math.max(20, ...V.map(q => q[4] / q[3] * 1e5 * 1.2)), P = g.Plot({ xmin: 0, xmax: 4.2, ymin: 0, ymax: ym, pad: { t: 14 }, xlabel: 'thickness of the ' + p.metal + ' (µm)', ylabel: 'came back, of 100,000', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => V.forEach(q => P.dot(q[1], q[4] / q[3] * 1e5, 5, CA, '#05080F'))); if (!V.length) P.tag(2.1, ym / 2, 'a dot for every foil you test', T['text-3'], 'center'); return; }
    if (p.setup === 'lamp') { const F = Object.values(S.found), P = g.Plot({ xmin: 390, xmax: 710, ymin: 0, ymax: 1.1, pad: { t: 14 }, xlabel: 'place in the rainbow, violet to red', ylabel: 'brightness', xfmt: () => '', yfmt: () => '' }).frame(); P.clip(() => F.forEach(l => P.line([[l.nm, 0], [l.nm, l.w]], 'rgb(' + l.rgb.map(v => Math.round(v * 255)).join() + ')', 3))); if (!F.length) P.tag(550, 0.55, S.sp.kind === 'full' ? (S.cross ? 'no lines: every colour is there' : 'what the telescope finds') : 'what the telescope finds', T['text-3'], 'center'); return; }
    if (p.setup === 'cloud') { const L = (S.netLog || []).filter(q => q[3] === p.nw), k = cloudR(p), P = g.Plot({ xmin: 0, xmax: k, ymin: 0, ymax: 40, pad: { t: 14 }, xlabel: 'net’s distance from the nucleus (nm)', ylabel: 'clicks in 100 tries', xfmt: v => v.toFixed(2), yfmt: v => v.toFixed(0) }).frame(); P.clip(() => L.forEach(q => P.dot(q[0], q[2] / q[1] * 100, 4.5, CA, '#05080F'))); if (!L.length) P.tag(k / 2, 20, 'your own tries with the net', T['text-3'], 'center'); return; }
    const pts = []; for (let i = 0; i <= 60; i++) { const q = M.planetAt(i / 60 * M.lifeOf(M.A0), M.A0); pts.push([i / 60 * M.lifeOf(M.A0) * 1e12, q.r / M.A0 * 0.053]); } const P = g.Plot({ xmin: 0, xmax: 17, ymin: 0, ymax: 0.06, pad: { t: 14 }, xlabel: 'time (million-millionths of a second)', ylabel: 'planet atom, radius (nm)', xfmt: v => v.toFixed(0), yfmt: v => v.toFixed(2) }).frame(); const now = p.mod === 'planets' && p.test === 'light' ? (S.age || 0) * 1e12 : -1; P.clip(() => P.line(pts.filter(q => q[0] <= now + 1e-9), CB, 2.4)); if (now < 0) P.tag(8.5, 0.03, 'leave the planet atom alone to draw this', T['text-3'], 'center');
  }

  /* ============================================================
     READOUTS, WORDS, EQUATIONS
     ============================================================ */
  function readouts(S) {
    const p = S.p;
    if (p.setup === 'particles') { const a = S.at, m0 = M.atomOf(...ATOMS[p.atom], ATOMS[p.atom][0]).mass_u, w = widthLeft(S), none = a.Z + a.N === 0; return [{ label: 'Left of the ' + NAMES[p.atom] + ' atom', value: a.Z + ' p · ' + a.N + ' n · ' + a.e + ' e', flag: 'accent', hint: 'protons · neutrons · electrons' }, { label: 'Balance', value: S.mass.toFixed(1), unit: 'units' }, { label: 'Mass left', value: (v => v === '100.00' ? 'over 99.99' : v === '0' && a.e ? 'less than 0.1' : v)((S.mass / m0 * 100).toFixed(S.mass / m0 > 0.99 && a.e < ATOMS[p.atom][0] ? 2 : 0)), unit: '%' }, { label: 'Charge', value: (a.Z - a.e > 0 ? '+' : a.Z - a.e < 0 ? '−' : '') + Math.abs(a.Z - a.e), hint: 'protons minus electrons' }, { label: 'Width left', value: none || a.e > a.Z ? '–' : a.e ? 'about ' + Math.min(100, Math.round(w * 100)) : 'less than 0.01', unit: none || a.e > a.Z ? '' : '%', hint: none ? '' : a.e > a.Z ? (a.Z ? 'more electrons than protons: loosely held' : 'no proton is left to hold them') : a.e ? '' : a.Z ? 'only the nucleus is left' : 'loose neutrons are left' }, { label: 'Pull for the last piece', value: !S.last ? '–' : S.loose ? 'none' : S.pullNow > 0 ? (v => v < 100 ? String(+v.toFixed(v < 9.95 ? 1 : 0)) : words(v))(S.pullNow / S.pull1) : '–', unit: S.last && !S.loose && S.pullNow > 0 && Math.abs(S.pullNow / S.pull1 - 1) > 0.05 ? 'times' : '', hint: S.last && Math.abs(S.pullNow / S.pull1 - 1) < 0.05 ? 'all other pulls are measured against this one' : S.loose ? 'loose neutrons do not hold together' : 'against this atom’s first electron' }]; }
    if (p.setup === 'number') { const w = S.now; return [{ label: 'Element', value: w.name, flag: 'accent' }, { label: seen(S) ? 'Protons = atomic number' : 'Protons', value: String(w.Z) }, { label: 'Neutrons', value: String(w.N) }, { label: 'Electrons', value: String(w.e), hint: w.e === w.Z ? 'as many as protons' : 'the atom is charged' }, { label: 'Does the nucleus last?', value: !w.nucleus.known ? 'no' : w.nucleus.lasts === 'stable' ? 'for ever' : w.nucleus.clock, hint: w.nucleus.known && !w.nucleus.stable ? 'until half have fallen apart' : '' }, ].concat(p.goal === 'element' && (p.shelf === 'heavy' ? p.dp : p.lp) > 0 ? [] : [{ label: 'Your aim', value: { element: p.shelf === 'heavy' ? 'gold' : 'boron', light: 'same, but lighter', charge: 'a + charge' }[p.goal], hint: ASK.number(S).done() || p.goal === 'element' && w.Z === startOf(p)[0] - 1 ? 'reached' : 'not yet' }]); }
    if (p.setup === 'isotopes') wipePlate(S); if (p.setup === 'isotopes') return [{ label: 'Atoms on the plate', value: String(S.on), flag: 'accent' }, { label: 'Mass in the cup', value: S.inCup >= 5 ? String(ELS[p.el] + S.cupKind) : '–', hint: S.inCup >= 5 ? 'units' : 'steer a beam into it' }, { label: 'Protons in every atom', value: String(ELS[p.el]) }, ].concat(!seen(S) ? [] : [{ label: 'Neutrons', value: S.inCup >= 5 ? 'you work it out' : '–', hint: 'mass − protons, or count the beads' }, { label: 'Average mass so far', value: S.B.total > 30 ? M.beamMean(S.B).toFixed(2) : '–', unit: S.B.total > 30 ? 'units' : '' }]);
    if (p.setup === 'early' && p.look === 'room') { wipe(S); const f = S.G.fired - S.n0; return [{ label: 'Fired since you moved the glass', value: f.toLocaleString('en-US'), flag: 'accent' }, { label: 'Flashes on the glass', value: S.count.toLocaleString('en-US') }, { label: 'The glass stands', value: behind(p) ? 'on the gun’s side' : inFront(p) ? 'past the foil' : 'at the side', hint: Math.round(p.arm) + '°' }, { label: 'That is one in', value: S.count && f / S.count < 1.05 ? 'nearly all' : S.count && f > 5000 ? (v => v < 10 ? v.toFixed(1) : Math.round(v / Math.pow(10, Math.floor(Math.log10(v)) - 1)) * Math.pow(10, Math.floor(Math.log10(v)) - 1))(f / S.count).toLocaleString('en-US') : '–' }, { label: 'Foil', value: (Math.round(M.layers(p.metal, p.um) / 100) * 100).toLocaleString('en-US'), unit: 'atoms deep' }]; }
    if (p.setup === 'early') { const l = S.shots[S.shots.length - 1]; return p.look === 'atom' ? [{ label: 'Shots', value: String(S.shots.length), flag: 'accent' }, { label: 'Moved in', value: p.zoom < 0.05 ? 'not yet' : words(Math.pow(10, p.zoom)), unit: p.zoom < 0.05 ? '' : 'times' }, { label: 'Last one turned by', value: l ? (Math.abs(l.angle) * 180 / Math.PI).toFixed(Math.abs(l.angle) < 0.17 ? 2 : 0) : '–', unit: '°' }].concat(!seen(S) || p.model === 'pudding' ? [] : [{ label: 'Atom ÷ nucleus', value: (Math.round(M.sizeOf({ gold: 'Au', silver: 'Ag', aluminium: 'Al' }[p.metal]).ratio / 100) * 100).toLocaleString('en-US'), hint: 'times wider' }, { label: 'To come back, aim within', value: '1/' + (Math.round(M.FOIL[p.metal].R_pm * 1e3 / M.aimFor(p.metal, 90) / 100) * 100).toLocaleString('en-US'), hint: 'of the way from centre to edge' }]) : [{ label: 'You are on', value: 'a bullet', flag: 'accent', hint: 'an alpha particle: the nucleus of a helium atom' }, { label: 'Atoms in this foil', value: (Math.round(M.layers(p.metal, p.um) / 100) * 100).toLocaleString('en-US'), hint: 'one behind another' }]; }
    if (p.setup === 'lamp') { const n = Object.keys(S.found).length, k = M.kick(p.kick); return [S.cross ? { label: 'Lines found', value: S.sp.kind === 'full' ? 'none: every colour' : String(n), flag: 'accent' } : { label: 'Rainbow searched', value: String(Math.round((S.hi - S.lo) / 3)), unit: '%', flag: 'accent' }, { label: 'Telescope at', value: nameOf(p.eye) }].concat(!stairs(S) ? [] : [{ label: 'Kick', value: p.kick.toFixed(1), hint: k.out ? 'enough to free the electron' : k.top === 1 ? 'less than the first step, 10.2' : k.top >= 6 ? 'lifts it to step 6 or higher: six are shown' : 'can lift it as far as step ' + k.top }, { label: 'Lines you have made', value: made(S) + ' of 4' }]); }
    if (p.setup === 'cloud') { const N = S.dots.length, R = p.catom === 'helium' ? 0.05 : p.step === '1s' ? 0.1 : 0.3, i = S.dots.filter(d => Math.hypot(...d) < R).length; return [{ label: 'Catches', value: N.toLocaleString('en-US'), flag: 'accent' }, { label: 'Electrons in the atom', value: p.catom === 'helium' ? '2' : '1' }, { label: 'Dots within ' + R + ' nm', value: N ? Math.round(i / N * 100) + '' : '–', unit: N ? '%' : '' }, { label: 'Your net: last pull', value: S.tries && !p.catches ? S.last + ' / 500' : '–', hint: p.catches ? (S.tries ? 'put away while the net is wide open' : '') : S.tries ? S.mine.length.toLocaleString('en-US') + ' dots in the picture' : '' }]; }
    const L = S.log.stamps, done = Object.values(L); return [{ label: 'Model', value: NM[p.mod], flag: 'accent' }, { label: 'Stamps on the chart', value: String(done.length) }, { label: 'To look at again', value: String(done.filter(q => !q.ok).length) }, { label: 'Planet atom lasts', value: p.mod === 'planets' && p.test === 'light' && S.pt.gone ? '16' : '–', unit: p.mod === 'planets' && p.test === 'light' && S.pt.gone ? 'million-millionths of a second' : '' }];
  }
  const PLAIN = {
    particles: 'An atom has three kinds of piece. Protons (+) and neutrons (no charge) sit together in the nucleus and make up nearly all the mass. Electrons (−) are about 1,800 times lighter, stay outside and make up nearly all the size.',
    number: 'atomic number = number of protons. It decides which element an atom is. Another neutron makes the atom heavier, another electron gives it a charge, but it is still the same element.',
    isotopes: 'mass number = protons + neutrons. Atoms of one element all have the same number of protons, but they can have different numbers of neutrons. Those different kinds are called isotopes.',
    early: 'Most bullets fly straight through, so an atom is mostly empty. A very few come back, so there must be something tiny, heavy and + in the middle. This is how Ernest Rutherford found the nucleus in 1911.',
    lamp: 'An electron in an atom can stand only on certain steps. When it falls from one step to a lower one, it gives off light of one colour. A bigger fall gives bluer light. Every gas has its own set of steps, so its own set of lines.',
    cloud: 'Nobody can say where the electron is at a given moment, only where it is likely to be. Thousands of catches build up a cloud: crowded near the nucleus, thinning out, with no edge.',
    changing: 'A model is kept while it fits the evidence. When a test breaks it, scientists mend it and keep what worked. The cloud passes every test we have so far.'
  };
  const BEFORE = {
    particles: 'An atom is built from three kinds of piece: protons (+), neutrons (no charge) and electrons (−). Pull it apart on a balance and see which pieces have the mass.',
    number: 'Every atom is built from protons, neutrons and electrons. Move one piece at a time and watch what the atom becomes.',
    isotopes: 'A magnet bends a beam of charged atoms and sorts them. The plate shows where they land.',
    early: 'Nobody can see into an atom. So fire something at it, and look where the bullets go.',
    lamp: 'A prism spreads light into its colours. The telescope lets you look at one colour at a time.',
    cloud: 'A net can answer only one question: is the electron in here, or not? Ask it many times.',
    changing: 'Five pictures of the atom stand on the shelf. Test each one, compare it with what real atoms do, and stamp it.'
  };
  function equation(S) {
    if (!seen(S)) return 'The rule appears here when you have seen the result';
    const p = S.p, E = L.E, eq = ' ' + E.op('=') + ' ';
    if (p.setup === 'particles') return 'charge' + eq + 'protons − electrons'; if (p.setup === 'number') return E.v('Z') + eq + 'number of protons'; if (p.setup === 'isotopes') return E.v('A') + eq + E.v('Z') + ' + ' + E.v('N');
    if (p.setup === 'early') return 'push' + eq + E.frac(E.v('k') + ' × (+2) × (+' + M.FOIL[p.metal].Z + ')', 'distance²'); if (p.setup === 'lamp') return 'height of step ' + E.v('n') + eq + '13.6 × (1 − ' + E.frac('1', E.v('n') + '²') + ')';
    if (p.setup === 'cloud') return 'crowding' + eq + E.frac('1', 'π' + E.v('a') + '³') + ' × e<sup>−2' + 'r/a</sup>'; return 'life of a planet atom' + eq + E.frac(E.v('r') + '³', '4 ' + E.v('r') + E.sub('e') + '² ' + E.v('c'));
  }
  const EQ_NOTE = {
    particles: 'Four loose pieces of helium’s nucleus would weigh a little more than the nucleus does, about 4.03 against 4.00. The balance shows one decimal, so you will not see it here. That small difference is the energy that holds a nucleus together.',
    number: 'Z is the atomic number. Every atom with Z = 79 is gold, whatever its neutrons and electrons. In 1941 a machine turned a few mercury atoms into gold, mostly kinds that fall apart. No chemistry can do it.',
    isotopes: 'A is the mass number, N the number of neutrons. The machine bends a beam with a magnet. For the same pull, a heavier atom swings in a wider half circle.',
    early: 'Close to the nucleus the push grows very fast: half the distance, four times the push. The paths in “one atom” are solved step by step from this law. In 1909 Hans Geiger and Ernest Marsden saw about 1 bullet in 8,000 bounce off platinum.',
    lamp: 'The number 13.6 is the kick that frees the electron, in the units physicists use for atoms. Falls to step 2 give the four lines you see. Falls to step 1 give ultraviolet. A real hydrogen tube also shows faint light from whole molecules, left out here.',
    cloud: 'a is 0.053 nm for hydrogen. The net clicks most often when it sits at the centre. A thin shell round the nucleus holds most dots at 0.053 nm, because a bigger shell has more room. Both are true.',
    changing: 'With the laws of 1911 a planet atom of hydrogen makes about 205,000 turns and falls in after 0.000 000 000 016 seconds. Real hydrogen lasts, so the electron cannot be a little planet.'
  };

  /* ============================================================
     PREDICT FIRST
     ============================================================ */
  const ASK = {
    particles: S => {
      const p = S.p, [Z, N] = ATOMS[p.atom], nm = NAMES[p.atom], t = p.take, c = t === 'n' ? N : Z, w = PIECE[t], share = t === 'e' ? 1 : t === 'p' ? (N * M.MU.n + Z * M.MU.e) / (Z + N) : Z / (Z + N), all = c === 1 ? 'the ' + w : c === 2 ? 'both ' + w + 's' : 'all ' + c + ' ' + w + 's';
      return { ask: () => cap(nm) + ' has ' + many(Z, 'proton') + ', ' + (N ? many(N, 'neutron') : 'no neutrons') + ' and ' + many(Z, 'electron') + '. You take ' + all + ' away. How much of its mass is left?', options: [{ v: 'all', label: 'Nearly all of it' }, { v: 'third', label: 'About two thirds' }, { v: 'half', label: 'About half' }, { v: 'none', label: 'Nearly none' }], answer: share > 0.9 ? 'all' : share > 0.1 ? 'half' : 'none', about: () => p.atom + t,
        done: () => S.gone[t] === c && S.settled > 0.5 && (S.at.e || S.dive > 0.95) && ['e', 'p', 'n'].every(k => k === t || !S.gone[k]), now: 'Tap the gold ring marked “' + w + '” until ' + (c === 1 ? 'it is' : 'they are') + ' out. Leave the other pieces in.',
        why: () => t === 'e' ? 'More than 99.9 % is left. The electrons gave the atom its size: without them the globe looks empty, and you must dive in to find the nucleus. The nucleus has the mass.' : share < 0.1 ? 'Hydrogen’s nucleus is one single proton. Without it only an electron is left, about 1,800 times lighter.' : 'A proton and a neutron weigh almost the same, 1 unit each, and electrons hardly count. So ' + (t === 'p' ? N : Z) + ' of ' + (Z + N) + ' units are left.' };
    },
    number: S => {
      const p = S.p, h = p.shelf === 'heavy', nm = h ? 'mercury' : 'carbon', to = h ? 'gold' : 'boron', q = p.goal, w = S.now, s0 = startOf(p);
      return { ask: () => 'You may take one piece out of a ' + nm + ' atom. Which piece ' + (q === 'element' ? 'makes it ' + to : q === 'light' ? 'makes it one whole unit lighter, but still ' + nm : 'gives it a + charge') + '?', options: [{ v: 'e', label: 'An electron' }, { v: 'n', label: 'A neutron' }, { v: 'p', label: 'A proton' }, { v: 'any', label: 'Any of the three will do' }], answer: { element: 'p', light: 'n', charge: 'e' }[q], about: () => p.shelf + q,
        done: () => !S.move && !S.wait && (q === 'element' ? w.Z === s0[0] - 1 : w.Z === s0[0] && (q === 'light' ? w.N === s0[1] - 1 : w.Z - w.e === 1)), now: 'Take a piece out: tap one of the gold rings. If it does not do it, push it back in and try another.',
        why: () => q === 'element' ? 'The number of protons is the element. It decides how many electrons the atom holds, and they give ' + to + ' its look and its chemistry.' : q === 'light' ? 'A neutron weighs 1 unit and has no charge. The protons and electrons are the same as before, so it is still ' + nm + '.' : 'One − has gone, so one + is left over. A proton would not do: an electron drifts away with it, and the atom is another element.' };
    },
    isotopes: S => { const El = M.element(ELS[S.p.el]), only = S.B.only != null, one = only || S.B.kinds.length === 1; return { ask: () => only ? 'You built one kind of neon atom: 10 protons and ' + S.B.only + ' neutrons. The magnet bends the beam. On the plate you will see…' : 'Every atom in this tube is ' + El.name + ', with ' + El.Z + ' protons. The magnet bends the beam. On the plate you will see…', options: [{ v: 'one', label: 'One spot' }, { v: 'few', label: 'A few separate spots' }, { v: 'smear', label: 'One long smear' }], answer: one ? 'one' : 'few', about: () => S.p.el + S.p.only, done: () => S.B.total >= 1000, now: () => S.p.beam === 'on' ? 'Watch the plate: the atoms need a moment to come round.' : 'Open the source: tap its gold ring.', why: () => one ? 'Only one kind of atom came round, so there is one spot. Now try the natural mixture of neon.' : 'Same protons, different neutrons, so different masses. The magnet bends the lighter ones more. Now weigh each spot: turn the wheel until it falls into the cup.' }; },
    early: S => { const p = S.p, pud = p.model === 'pudding'; return p.look !== 'room' ? { ask: () => p.look === 'ride' ? 'You ride on a bullet into a wall of ' + p.metal + ' atoms. What will you meet?' : 'You aim one bullet at one ' + (pud ? 'pretend atom, soft as a pudding' : p.metal + ' atom') + ', somewhere between its centre and its edge. What will most likely happen?', options: p.look === 'ride' ? [{ v: 'empty', label: 'Almost nothing, atom after atom' }, { v: 'wall', label: 'A solid wall at once' }, { v: 'elec', label: 'A crowd of electrons that stops you' }] : [{ v: 'empty', label: 'It goes straight through' }, { v: 'wall', label: 'It bounces back' }, { v: 'elec', label: 'It gets stuck' }], answer: 'empty', about: () => p.look + p.model, done: () => p.look === 'ride' ? S.rideT > 5.6 : S.shots.length >= 3, now: () => p.look === 'ride' ? 'Look ahead.' : 'Drag the gold ring to aim, let go to fire. Fire three times.', why: () => pud ? 'Its + charge is spread through the whole atom, so nowhere is the push strong enough to turn a fast bullet round. Aim anywhere you like: none comes back. Real gold atoms do throw some back.' : 'An atom is almost all empty space. The nucleus is so small that you have to aim thousands of times closer to the centre to hit it.' + (p.look === 'atom' ? ' Move in with “zoom” and try.' : '') } : {
      ask: () => pud ? 'Suppose atoms were soft puddings, with their + charge spread evenly. Would any bullets bounce back from the foil?' : 'The bullets are heavy, fast bits of atoms. The ' + p.metal + ' foil is far thinner than a hair. Do any bounce back?', options: [{ v: 'none', label: 'No, not one in the whole run' }, { v: 'few', label: 'A very few do' }, { v: 'half', label: 'About half do' }, { v: 'all', label: 'All do: metal is solid' }], answer: () => behind(p) && S.count ? 'few' : 'none', about: () => p.look + p.model + p.metal + p.um, done: () => { wipe(S); return behind(p) && (S.count >= 3 || S.G.fired - S.n0 >= (pud ? 100000 : 300000)); }, now: () => (p.gun === 'on' ? 'Drag' : 'Open the gun: tap its ring. Then drag') + ' the glass ring back over the foil until it stands on the gun’s side, and wait.', why: () => { const f = Math.round((S.G.fired - S.n0) / 1000) * 1000, odds = rideOdds(p); return pud ? 'Nothing in a pudding atom is small and heavy enough to throw a fast bullet back. Real gold does throw some back, so real atoms are not puddings.' : !S.count ? 'None in this run of ' + f.toLocaleString('en-US') + '. ' + cap(p.metal) + '’s nucleus has ' + M.FOIL[p.metal].Z + ' + (gold has 79)' + (p.um < 1 ? ' and the foil is very thin' : '') + ', so only about 1 in ' + odds + ' would come back. Try thick gold.' : S.count + ' of ' + f.toLocaleString('en-US') + ' came back. Rutherford said it was as if you fired a big shell at tissue paper and it came back and hit you. Nearly all pass, so atoms are mostly empty; a few bounce, so there is a tiny, heavy, + centre.'; } }; },
    lamp: S => { const p = S.p, k = S.sp.kind; return { ask: () => /unknown/.test(p.tube) ? 'This tube has no label. You will lay its light beside the known gases. How many gases could be hiding in it?' : (p.tube === 'bulb' ? 'A bulb with a hot wire looks white.' : cap(TUBENAME[p.tube]) + (p.tube === 'hydrogen' ? ' glows pink.' : p.tube === 'sunlight' ? ' looks white.' : ' glows in its own colour.')) + ' Spread the light with a prism. What will you see?', options: /unknown/.test(p.tube) ? [{ v: 1, label: 'One' }, { v: 2, label: 'Two' }, { v: 3, label: 'Three' }] : [{ v: 'full', label: 'A full rainbow, no gaps' }, { v: 'one', label: p.tube === 'hydrogen' ? 'Only pink' : 'Only one colour' }, { v: 'lines', label: 'Separate thin lines on black' }, { v: 'dark', label: 'A rainbow with thin dark lines' }], answer: () => /unknown/.test(p.tube) ? M.TUBES[p.tube].length : { full: 'full', lines: 'lines', 'dark lines': 'dark' }[k], about: () => p.tube, done: () => S.cross, now: () => p.lamp === 'on' ? 'Drag the telescope’s ring from red to violet.' : (p.tube === 'sunlight' ? 'Open the shutter (gold ring)' : 'Switch the lamp on (gold ring)') + ', then drag the telescope’s ring from red to violet.', why: () => k === 'full' ? 'A hot wire sends out every colour. Only separate atoms, far apart in a gas, give thin lines.' : k === 'dark lines' ? 'The hot Sun sends out every colour, but cool gases round it take out their own lines. That is how we know what the Sun is made of.' : /unknown/.test(p.tube) ? 'Every line fits ' + M.TUBES[p.tube].join(' and ') + '. A gas cannot hide its lines.' : (p.tube === 'hydrogen' ? 'The electron' : 'An electron in this gas') + ' can stand only on certain steps. Each fall from step to step gives one colour, and nothing in between.' }; },
    cloud: S => { const p = S.p, two = p.catom === 'helium', d = p.step === '2p', s2 = p.step === '2s'; return { ask: () => d ? 'Now the electron stands on step 2, in its second shape. You catch it 1,000 times. The dots make…' : (two ? 'Helium has two electrons.' : 'Hydrogen has one electron.') + (s2 ? ' It stands on step 2.' : '') + ' You catch ' + (two ? 'an electron' : 'it') + ' 1,000 times, each time in a fresh atom, and mark each place. The dots make…', options: [{ v: 'ring', label: 'A ring, like an orbit' }, { v: 'ball', label: s2 ? 'A fuzzy ball inside a fuzzy shell' : 'A fuzzy ball, thickest in the middle' }, { v: 'even', label: 'Dots spread evenly everywhere' }, { v: 'spot', label: 'One single spot' }].concat(d ? [{ v: 'bell', label: 'Two lobes, like a dumb-bell' }] : []), answer: d ? 'bell' : 'ball', about: () => p.catom + p.step, done: () => S.dots.length >= 1000, now: () => p.catches ? (S.nar ? 'Slide “catches” up to 1,000 or more.' : 'Press the blue button until you have 1,000 catches or more.') : S.nar ? 'Put the net in a few places and pull the trigger. Then slide “catches” up to 1,000 or more.' : 'Put the net in a few places and pull the trigger. Then open it wide with the blue button until you have 1,000 catches or more.', why: () => 'No ring and no path. ' + (two ? 'Two electrons, ' : 'One electron, ') + 'caught ' + S.dots.length.toLocaleString('en-US') + ' times: the picture shows where it is likely to be. ' + (d ? 'On step 2 the cloud can have two lobes with an empty waist.' : s2 ? 'There is a small, thick ball and a wide, thin shell round it, with no edge.' : 'It thins out slowly and has no edge.') }; },
    changing: S => { const p = S.p, nm = NM[p.mod], pl = p.mod === 'planets' && p.test === 'light'; return pl ? { ask: () => 'In a planet atom the electron circles the nucleus. But a charge that goes round gives off light, and so loses energy. Leave the atom alone. How long will it last?', options: [{ v: 'ever', label: 'For ever, like the Earth round the Sun' }, { v: 'year', label: 'About a year' }, { v: 'blink', label: 'Far less than a blink' }], answer: 'blink', about: () => p.mod + p.test, done: () => S.pt.gone, now: 'Watch the electron. The film is slowed hundreds of billions of times.', why: 'It spirals in and is gone in 16 million-millionths of a second. Real hydrogen lasts. So does this model fit, or does it break? You decide: use a stamp.' } : {
      ask: () => 'Test: ' + QN[p.test] + '. Will the ' + nm + ' model show what real atoms do?', options: [{ v: 'yes', label: 'Yes, it will fit' }, { v: 'no', label: 'No, it will break' }], answer: () => M.fits(p.mod, p.test) ? 'yes' : 'no', about: () => p.mod + p.test, done: () => !!S.stamp && S.stamp.ok, now: 'Compare the two screens, then use one of the stamps.', why: () => 'The model says: ' + S.say.model + '. Real atoms: ' + S.say.nature + '.' }; }
  };
  const PREDICT = {}; Object.keys(ASK).forEach(k => { const f = q => S => { const v = ASK[k](S)[q]; return typeof v === 'function' ? v(S) : v; }; PREDICT[k] = { ask: f('ask'), options: f('options'), answer: f('answer'), done: f('done'), why: f('why'), now: f('now'), about: S => String(f('about')(S) || '') }; });


  /* ============================================================
     REGISTRATION
     ============================================================ */
  const pc = v => v.toFixed(0), sg = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(Math.round(v));
  const HINT = S => { const p = S.p; return ({ particles: 'Tap a gold ring: that piece comes out', number: 'Tap a gold ring to move one piece', isotopes: p.beam === 'on' ? 'Gold ring: turn the magnet' : 'Tap the ring to open the source', early: p.look === 'ride' ? 'Just look ahead' : p.look === 'atom' ? 'Drag the ring to aim, let go to fire' : p.gun === 'on' ? 'Drag the ring: move the glass' : 'Tap the ring to open the gun', lamp: p.lamp !== 'on' ? (p.tube === 'sunlight' ? 'Tap the ring: open the shutter' : 'Tap the ring: lamp on') : stairs(S) ? 'Kick, then choose the fall' : 'Drag the ring from red to violet', cloud: p.catches >= MANY ? 'Tap the ring: the small net' : p.catches ? 'Slide “catches” for more' : 'Drag the net, tap the trigger', changing: S.done ? 'Tap one of the two stamps' : S.go > 0 ? 'The test is running' : 'Watch what the model does' })[p.setup]; };
  L.register({
    id: 'g7a-inside-atom',
    grade: 7, unit: '7A', topics: ['A2'],
    subject: 'chemistry',
    chapter: 'Atoms and the Structure of Matter',
    name: 'Inside the Atom — How We Found Out What Nobody Can See',
    exams: ['NGSS MS-PS1-1', 'CAST'],
    weight: 'Core model',
    is3D: true, autoplay: true, bloom: false,
    stageHint: S => S.nar ? HINT(S) : (S.p.setup === 'early' && S.p.look === 'ride' ? 'You are on the bullet: just look ahead' : 'Drag to turn the view · scroll to zoom · ' + ({ particles: 'tap a gold ring to pull that piece out', number: 'tap a gold ring to move one piece', isotopes: S.p.beam === 'on' ? 'turn the wheel by its gold ring' : 'tap the ring to open the source', early: S.p.look === 'room' ? (S.p.gun === 'on' ? 'drag the gold ring to slide the glass' : 'tap the ring on the gun to open it') : 'drag the ring to aim, let go to fire', lamp: S.p.lamp === 'on' ? (stairs(S) ? 'rings by the stairs: kick, then choose the fall' : 'drag the telescope’s ring from red to violet') : S.p.tube === 'sunlight' ? 'tap the ring to open the shutter' : 'tap the ring to switch the lamp on', cloud: S.p.catches >= MANY ? 'the trigger brings the small net back' : S.p.catches ? 'the blue button gives more catches' : 'drag the net, tap the trigger', changing: 'tap a small model to test it' })[S.p.setup]),
    skipWord: 'Skip the guess',
    predict: PREDICT,
    plain: S => seen(S) ? PLAIN[S.p.setup] : BEFORE[S.p.setup],
    lede: 'Nobody can look into an atom. So pull one apart on <b>a balance</b>, turn <b>mercury into gold</b>, weigh atoms with <b>a magnet</b>, fire at gold foil and <b>ride the bullet</b>, read the barcode in a lamp’s light, and try to <b>catch an electron</b>. Then decide which picture of the atom survives.',
    params: Object.assign({}, BASE),
    presets: [
      { name: 'Both electrons out of helium', params: preset({ setup: 'particles', oe: 2 }) },
      { name: 'The nucleus at its true size', params: preset({ setup: 'particles', truth: true }) },
      { name: 'Carbon, six of each', params: preset({ setup: 'particles', atom: 'C' }) },
      { name: 'One proton out', params: preset({ setup: 'number', dp: -1 }) },
      { name: 'One neutron out', params: preset({ setup: 'number', dn: -1 }) },
      { name: 'One electron out', params: preset({ setup: 'number', de: -1 }) },
      { name: 'The light shelf: carbon into boron', params: preset({ setup: 'number', shelf: 'light', lp: -1 }) },
      { name: 'Neon', params: preset({ setup: 'isotopes', beam: 'on' }) },
      { name: 'Chlorine', params: preset({ setup: 'isotopes', el: 'Cl', mag: 127.7, beam: 'on' }) },
      { name: 'Aluminium', params: preset({ setup: 'isotopes', el: 'Al', mag: 111.9, beam: 'on' }) },
      { name: 'Build a neon atom: 10 p + 9 n', params: preset({ setup: 'isotopes', only: '9', beam: 'on' }) },
      { name: 'Gold foil, gun open', params: preset({ setup: 'early', gun: 'on', arm: 90 }) },
      { name: 'The same foil, if atoms were puddings', params: preset({ setup: 'early', gun: 'on', model: 'pudding', arm: 90 }) },
      { name: 'Aim at one gold atom', params: preset({ setup: 'early', look: 'atom' }) },
      { name: 'Aim close to the centre, magnified 3,000 times', params: preset({ setup: 'early', look: 'atom', zoom: 3.5, aim: 0.3 }) },
      { name: 'Ride the bullet', params: preset({ setup: 'early', look: 'ride' }) },
      { name: 'Hydrogen, lamp on', params: preset({ setup: 'lamp', lamp: 'on' }) },
      { name: 'A white bulb', params: preset({ setup: 'lamp', tube: 'bulb', lamp: 'on' }) },
      { name: 'What is in unknown B?', params: preset({ setup: 'lamp', tube: 'unknownB', lamp: 'on' }) },
      { name: 'Ten catches', params: preset({ setup: 'cloud', catches: 10 }) },
      { name: 'Five thousand catches', params: preset({ setup: 'cloud', catches: 5000 }) },
      { name: 'Step 2, the second shape', params: preset({ setup: 'cloud', step: '2p', catches: 5000 }) },
      { name: 'Leave the planet atom alone', params: preset({ setup: 'changing' }) },
      { name: 'Pudding against gold foil', params: preset({ setup: 'changing', mod: 'pudding', test: 'foil' }) },
      { name: 'The cloud against the net', params: preset({ setup: 'changing', mod: 'cloud', test: 'net' }) }
    ],
    controls: [
      { group: 'Set-up', items: [{ key: 'setup', type: 'select', label: 'Room', restructure: true, options: SETUPS }] },
      { group: 'The atom', when: is('particles'), items: [
        { key: 'atom', type: 'select', label: 'Atom', restructure: true, options: [{ value: 'H', label: 'Hydrogen' }, { value: 'He', label: 'Helium' }, { value: 'Li', label: 'Lithium' }, { value: 'C', label: 'Carbon' }], onChange: S => { Object.assign(S.p, { oe: 0, op: 0, on: 0 }); } },
        { key: 'take', type: 'select', label: 'You will take out', restructure: true, when: S => S.p.atom !== 'H', options: [{ value: 'e', label: 'The electrons' }, { value: 'p', label: 'The protons' }, { value: 'n', label: 'The neutrons' }] },
        { key: 'take', type: 'select', label: 'You will take out', restructure: true, when: S => S.p.atom === 'H', options: [{ value: 'e', label: 'The electron' }, { value: 'p', label: 'The proton' }] },
        { key: 'oe', label: 'Electrons taken out', min: 0, max: 6, step: 1, fmt: pc }, { key: 'op', label: 'Protons taken out', min: 0, max: 6, step: 1, fmt: pc }, { key: 'on', label: 'Neutrons taken out', min: 0, max: 6, step: 1, fmt: pc, when: S => S.p.atom !== 'H' },
        { key: 'volt', type: 'select', label: 'Charge on the plates', restructure: false, options: [{ value: 'off', label: 'Off' }, { value: 'weak', label: 'Weak' }, { value: 'strong', label: 'Strong' }] },
        { key: 'truth', type: 'toggle', label: 'Show the nucleus at its true size', display: true }] },
      { group: 'One atom', when: is('number'), items: [
        { key: 'shelf', type: 'select', label: 'Shelf', restructure: true, rebuild: true, options: [{ value: 'heavy', label: 'Heavy: tungsten to lead' }, { value: 'light', label: 'Light: hydrogen to calcium' }] },
        { key: 'goal', type: 'select', label: 'Your aim', restructure: true, options: [{ value: 'element', label: 'Another element' }, { value: 'light', label: 'The same element, lighter' }, { value: 'charge', label: 'A + charge' }] },
        { key: 'dp', label: 'Protons, in or out', min: -6, max: 2, step: 1, fmt: sg, when: S => S.p.shelf === 'heavy' }, { key: 'dn', label: 'Neutrons, in or out', min: -8, max: 8, step: 1, fmt: sg, when: S => S.p.shelf === 'heavy' },
        { key: 'lp', label: 'Protons, in or out', min: -5, max: 14, step: 1, fmt: sg, when: S => S.p.shelf === 'light' }, { key: 'ln', label: 'Neutrons, in or out', min: -6, max: 16, step: 1, fmt: sg, when: S => S.p.shelf === 'light' },
        { key: 'de', label: 'Electrons, in or out', min: -3, max: 3, step: 1, fmt: sg }] },
      { group: 'The machine', when: is('isotopes'), items: [
        { key: 'el', type: 'select', label: 'Source', restructure: true, rebuild: true, options: [{ value: 'Ne', label: 'Neon' }, { value: 'Cl', label: 'Chlorine' }, { value: 'B', label: 'Boron' }, { value: 'Al', label: 'Aluminium' }], onChange: S => { S.p.mag = { Ne: 96.5, Cl: 127.7, B: 71.6, Al: 111.9 }[S.p.el]; S.p.volts = 1000; } },
        { key: 'beam', type: 'select', label: 'Beam', restructure: true, options: [{ value: 'off', label: 'Shut' }, { value: 'on', label: 'Open' }] },
        { key: 'mag', label: 'Magnet', min: 60, max: 200, step: 0.1, fmt: v => v.toFixed(1) }, { key: 'volts', label: 'Push at the start', min: 500, max: 2000, step: 50, unit: 'volts', fmt: pc },
        { key: 'only', type: 'select', label: 'Fire', restructure: true, when: S => S.p.el === 'Ne' && (seen(S) || S.p.only !== 'mix'), options: [{ value: 'mix', label: 'Neon as it comes' }].concat([9, 10, 11, 12, 13, 14].map(k => ({ value: String(k), label: '10 p + ' + k + ' n' }))) }] },
      { group: 'Look', when: is('early'), items: [{ key: 'look', type: 'select', label: 'Look at', restructure: true, rebuild: true, options: [{ value: 'room', label: 'The dark room' }, { value: 'atom', label: 'One atom' }, { value: 'ride', label: 'Ride a bullet' }] }] },
      { group: 'Gun and foil', when: is('early'), items: [
        { key: 'gun', type: 'select', label: 'Gun', restructure: true, when: S => S.p.look === 'room', options: [{ value: 'off', label: 'Shut' }, { value: 'on', label: 'Open' }] },
        { key: 'arm', label: 'Glass ring stands at', min: 0, max: 135, step: 15, unit: '°', fmt: pc, when: S => S.p.look === 'room' }, { key: 'um', label: 'Foil', min: 0.2, max: 4, step: 0.2, unit: 'µm', fmt: v => v.toFixed(1), restructure: true, when: S => S.p.look === 'room' },
        { key: 'aim', label: 'Aim, from the centre', min: -1, max: 1, step: 0.01, fmt: v => (v * 100).toFixed(0) + ' %', when: S => S.p.look === 'atom' }, { key: 'zoom', label: 'Zoom in on the centre', min: 0, max: 4, step: 0.1, fmt: v => Math.round(Math.pow(10, v)).toLocaleString('en-US') + ' ×', when: S => S.p.look === 'atom', onChange: S => { S.shots = []; S.shot = null; } },
        { key: 'metal', type: 'select', label: 'Metal', restructure: true, options: [{ value: 'gold', label: 'Gold' }, { value: 'silver', label: 'Silver' }, { value: 'aluminium', label: 'Aluminium' }] },
        { key: 'model', type: 'select', label: 'Atoms', restructure: true, options: [{ value: 'nucleus', label: 'As they are' }, { value: 'pudding', label: 'If they were puddings' }], when: S => S.p.look !== 'ride' }] },
      { group: 'Lamp and telescope', when: is('lamp'), items: [
        { key: 'tube', type: 'select', label: 'Light from', restructure: true, options: Object.keys(TUBENAME).map(k => ({ value: k, label: cap(TUBENAME[k]) })) },
        { key: 'lamp', type: 'select', label: 'Lamp', restructure: false, options: [{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }] },
        { key: 'eye', label: 'Telescope, violet to red', min: 400, max: 700, step: 1, fmt: v => nameOf(v) }, { key: 'slit', type: 'select', label: 'Slit', display: true, options: [{ value: 'thin', label: 'Narrow' }, { value: 'wide', label: 'Wide' }] },
        { key: 'kick', label: 'Kick for the electron', min: 1, max: 15, step: 0.1, fmt: v => v.toFixed(1), when: S => stairs(S) }] },
      { group: 'The electron', when: is('cloud'), items: [
        { key: 'catom', type: 'select', label: 'Atom', restructure: true, rebuild: true, onChange: S => { if (S.p.catom === 'helium') S.p.step = '1s'; S.p.nw = S.p.catom === 'helium' ? 0.03 : 0.05; S.p.nx = Math.min(0.12, S.p.nx); }, options: [{ value: 'hydrogen', label: 'Hydrogen' }, { value: 'helium', label: 'Helium' }] },
        { key: 'step', type: 'select', label: 'Standing on', restructure: true, when: S => S.p.catom === 'hydrogen', options: [{ value: '1s', label: 'Step 1' }, { value: '2s', label: 'Step 2, first shape' }, { value: '2p', label: 'Step 2, second shape' }] },
        { key: 'catches', label: 'Catches, net wide open', min: 0, max: MANY, step: 10, fmt: pc }, { key: 'nw', label: 'Size of the small net', min: 0.02, max: 0.08, step: 0.005, unit: 'nm', fmt: v => v.toFixed(3), when: S => S.p.catches === 0 },
        { key: 'cut', type: 'toggle', label: 'Cut the cloud in half', display: true, when: S => S.p.catches > 0 }] },
      { group: 'The test bench', when: is('changing'), items: [
        { key: 'mod', type: 'select', label: 'Model', restructure: true, options: M.MODELS.map(m => ({ value: m.key, label: cap(m.name) + ', ' + m.year })) },
        { key: 'test', type: 'select', label: 'Test', restructure: true, options: ['gas', 'metal', 'foil', 'light', 'net'].map(k => ({ value: k, label: cap(QN[k]) })) },
        { key: 'slow', label: 'Slow motion', min: 0.5, max: 3, step: 0.1, unit: '×', fmt: v => v.toFixed(1), restructure: true, when: S => S.p.mod === 'planets' && S.p.test === 'light' }] }
    ],
    setup, step, drawStage, onDrag,
    onPointer(S, x, y, down, type) { if (type === 'pointerdown' && window.KITMS) window.KITMS.chipHit(S, x, y); },
    plots: [
      { title: S => ({ particles: 'Where the mass is', number: 'The pieces in this atom', isotopes: 'Atoms on the plate, by mass', early: 'How far the bullets were turned', lamp: 'Kicks and falls of the electron', cloud: 'Your catches, by distance from the nucleus', changing: 'Your stamps so far' })[S.p.setup], draw(S, g) { plot1(S, g); } },
      { title: S => ({ particles: 'How hard each piece holds on', number: 'Which atoms last', isotopes: 'Average mass, as you count', early: 'Your foils', lamp: 'Your lines', cloud: 'Your tries with the net', changing: 'A planet atom, watched' })[S.p.setup], draw(S, g) { plot2(S, g); } }
    ],
    readouts, equation, eqNote: S => seen(S) ? EQ_NOTE[S.p.setup] : '',
    problems: [
      { source: 'NGSS MS-PS1-1 · CAST pattern: using a model', q: 'A lithium atom has 3 protons, 4 neutrons and 3 electrons. You take out all the electrons. To the nearest whole unit, what does the balance read?', params: preset({ setup: 'particles', atom: 'Li', oe: 3 }), predict: { label: 'balance', unit: 'units', tol: 0.01 }, measure: S => { const [Z, N] = ATOMS[S.p.atom]; return Math.round(M.atomOf(Z - S.p.op, N - S.p.on, Z - S.p.oe).mass_u); }, working: '3 protons + 4 neutrons = <b>7 units</b>. The three electrons together weigh less than a six-hundredth of a unit, so nobody misses them.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: designing a change', q: 'Lead has 82 protons and gold has 79. How many protons must come out of a lead atom to make it gold? Try it on the heavy shelf.', params: preset({ setup: 'number', dp: 2 }), predict: { label: 'protons out', unit: '', tol: 0.01 }, measure: S => nowOf(S.p).Z - 79, working: '82 − 79 = <b>3 protons</b>. The neutrons do not matter for the name.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: reading data', q: 'An atom has 16 protons, 18 neutrons and 18 electrons. What is its atomic number?', params: preset({ setup: 'number', shelf: 'light', lp: 10, ln: 12, de: 2 }), predict: { label: 'atomic number', unit: '', tol: 0.01 }, measure: S => nowOf(S.p).Z, working: 'Only the protons count: the atomic number is <b>16</b>, which is sulfur. The two extra electrons give it a charge, not a new name.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: averages', q: 'Of ten neon atoms, nine weigh 20 units and one weighs 22. What is their average mass?', params: preset({ setup: 'isotopes', beam: 'on' }), predict: { label: 'average', unit: 'units', tol: 0.005 }, measure: S => { const c = S.B.kinds; return (9 * c[0].A + c[2].A) / 10; }, working: '9 × 20 = 180, and 180 + 22 = 202. Divided by 10 that is <b>20.2 units</b>. No single atom weighs 20.2.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: reading an instrument', q: 'Chlorine has 17 protons. One of its spots on the plate is at mass 37. How many neutrons do those atoms have?', params: preset({ setup: 'isotopes', el: 'Cl', mag: 127.7, beam: 'on' }), predict: { label: 'neutrons', unit: '', tol: 0.01 }, measure: S => S.B.kinds.find(k => k.A === 37).N, working: 'mass number = protons + neutrons, so 37 − 17 = <b>20 neutrons</b>.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: scale', q: 'A gold atom is about 20,000 times as wide as its nucleus. If the nucleus were a pea 7 mm wide, how wide would the atom be, in metres?', params: preset({ setup: 'early', look: 'atom' }), predict: { label: 'width', unit: 'm', tol: 0.04 }, measure: () => 0.007 * 20000, working: '7 mm × 20,000 = 140,000 mm, and that is <b>140 m</b>: a pea in the middle of a stadium.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: rates', q: 'About 1 bullet in 12,000 comes back from this foil. You fire 60,000. About how many come back?', params: preset({ setup: 'early', gun: 'on' }), predict: { label: 'bullets', unit: '', tol: 0.15 }, measure: S => Math.round(60000 * M.shareBeyond('gold', S.p.um, 90)), working: '60,000 ÷ 12,000 = <b>5 bullets</b>. Each run gives a slightly different number, because each bullet’s aim is a matter of chance.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: reading a model', q: 'Step 2 needs a kick of 10.2 and step 3 a kick of 12.1. The red line comes from a fall from step 3 to step 2. How big is that fall?', params: preset({ setup: 'lamp', lamp: 'on' }), predict: { label: 'fall', unit: '', tol: 0.02 }, measure: () => M.level_eV(3) - M.level_eV(2), working: '12.1 − 10.2 = <b>1.9</b>. It is the smallest fall you can see, so it gives the reddest light.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: evidence from data', q: 'You catch hydrogen’s electron 1,000 times. 730 dots lie within 0.1 nanometres of the nucleus. What percentage is that?', params: preset({ setup: 'cloud', catches: 1000 }), predict: { label: 'share', unit: '%', tol: 0.03 }, measure: () => M.within('hydrogen', '1s', 0.1) * 100, working: '730 ÷ 1,000 = 0.73, which is <b>73 %</b>. The electron is mostly close in, but never only there.' },
      { source: 'NGSS MS-PS1-1 · CAST pattern: comparing models', q: 'Put the planet model through these four tests: heat a metal, gold foil, its light, the net. How many does it pass?', params: preset({ setup: 'changing', test: 'foil' }), predict: { label: 'tests passed', unit: '', tol: 0.01 }, measure: S => ['metal', 'foil', 'light', 'net'].filter(t => M.fits(S.p.mod, t)).length, working: 'It gives the − bits and it throws back a few bullets, but it falls in, and it puts the electron on a path. It passes <b>2</b> of the 4.' }
    ],
    walkthrough: [
      { title: 'What rubs off?', ask: 'Rub a balloon on wool and both get a charge. Which pieces of the atoms have moved?', reveal: '<b>Electrons.</b> They are outside and come off easily. A proton in the nucleus holds on about 800,000 times harder, so rubbing never moves one.', params: preset({ setup: 'particles', oe: 1, live: 1 }) },
      { title: 'Between carbon and nitrogen', ask: 'Carbon has 6 protons and nitrogen has 7. Could there be an unknown element between them?', reveal: '<b>No.</b> There is no such thing as half a proton. That is why scientists could be sure that no element was missing there.', params: preset({ setup: 'number', shelf: 'light', lp: 1, ln: 1, live: 1 }) },
      { title: 'Turn the magnet up', ask: 'You make the magnet stronger. Will the beam curl into a tighter half circle, or a wider one?', reveal: '<b>Tighter.</b> A stronger pull bends the beam more, so the spots move toward the slit. That is how each kind can be steered into the cup, one after another.', params: preset({ setup: 'isotopes', beam: 'on', mag: 104, ghost: 88, show: 1 }) },
      { title: 'What “straight through” tells you', ask: 'Most bullets go straight through thousands of layers of atoms. What does that alone tell you?', reveal: '<b>Atoms are mostly empty.</b> The rare ones that come back tell you the rest: something in the middle is tiny, heavy and +.', params: preset({ setup: 'early', gun: 'on', arm: 0 }) },
      { title: 'Found in the Sun first', ask: 'These are helium’s lines. In 1868 a yellow line like this was seen in sunlight, and no gas known on Earth had it. What had the astronomers found?', reveal: '<b>A new element.</b> Its lines fitted no other gas, so it had to be one nobody knew. It was named after the Sun, helios. Helium was found on Earth 27 years later, in 1895.', params: preset({ setup: 'lamp', tube: 'helium', lamp: 'on', eye: 588, show: 1 }) },
      { title: 'Did the lamp lie?', ask: 'The lamp says the electron stands only on certain steps. The net says it is in a cloud. Can both be right?', reveal: '<b>Yes.</b> The steps are steps of <i>energy</i>. The cloud is about <i>place</i>. It is the same electron.', params: preset({ setup: 'cloud', catches: 3000 }) },
      { title: 'What would change the cloud?', ask: 'The cloud model passes every test on the chart. What would make scientists change it?', reveal: '<b>A test that it fails.</b> That is a strength of science: a model must be open to being broken. What works in it would be kept.', params: preset({ setup: 'changing', mod: 'cloud', test: 'net' }) }
    ],
    quiz: [
      { q: 'Nobody can look inside an atom. How can scientists find out what is in it?', options: ['They cannot, so they guess', 'They test it, and keep only the picture that fits every test', 'They wait for a stronger magnifying glass', 'They ask who had the idea first'], answer: 1, why: 'Weigh it, shoot at it, read its light. A picture that fails a test is mended or dropped.' },
      { q: 'You take both electrons out of a helium atom. What have you lost?', options: ['Most of its mass', 'Nearly all of its size, and almost none of its mass', 'Half of its mass', 'Nothing at all'], answer: 1, why: 'The nucleus holds more than 99.9 % of the mass. The electrons fill nearly all the space.' },
      { q: 'What makes an atom gold and not mercury?', options: ['Its colour', 'Its mass', 'Having 79 protons', 'Having fewer electrons'], answer: 2, why: 'The number of protons decides the element. Neutrons change the mass, electrons the charge.' },
      { q: 'Neon-20 and neon-22 are both neon because they have…', options: ['the same number of protons', 'the same number of neutrons', 'the same mass', 'no electrons'], answer: 0, why: 'Both have 10 protons. One has 10 neutrons, the other 12.' },
      { q: 'A few bullets bounced straight back from gold foil. This showed that an atom has…', options: ['a hard skin', 'a tiny, heavy, + centre', 'electrons that throw bullets back', '+ charge spread all through it'], answer: 1, why: 'Electrons are thousands of times too light, and a spread-out charge is too weak. Only a tiny heavy centre can do it.' },
      { q: 'Hydrogen’s light has only four visible lines. This is evidence that…', options: ['hydrogen has four electrons', 'the electron can stand only on certain steps', 'the prism is broken', 'the electron runs in circles'], answer: 1, why: 'Each line is one fall between two steps. If any height were allowed there would be a full rainbow.' },
      { q: 'A picture of hydrogen’s cloud has 5,000 dots. How many electrons does it show?', options: ['5,000', 'About 100', 'Four', 'One, caught 5,000 times'], answer: 3, why: 'Each dot is one catch in a fresh atom. The cloud shows where the electron is likely to be.' },
      { q: 'Why did scientists give up the planet model?', options: ['It was ugly', 'An electron going round would give off light and fall in at once', 'It had no nucleus', 'It failed the gold foil test'], answer: 1, why: 'It passes the foil test. But such an atom would last only 16 million-millionths of a second, and real atoms last.' }
    ],
    notes: '<b>Who found out.</b><ul><li><b>J. J. Thomson (1897)</b> found that every metal gives the same tiny − bits: electrons.</li><li><b>Hans Geiger and Ernest Marsden (1909)</b>, working for Ernest Rutherford, counted flashes in a dark room for months. Rutherford worked out the nucleus in 1911.</li><li><b>Francis Aston (1919)</b> sorted neon atoms by mass.</li><li><b>Cecilia Payne (1925)</b> read the lines in starlight and found that stars are made mostly of hydrogen and helium.</li></ul>' +
      '<b>What the lab leaves out.</b> Wherever nucleus and electrons are seen together the nucleus is drawn thousands of times too large. Protons and neutrons have no colour. The spare pieces and the pull-apart globe are thought experiments: no tweezers can hold one proton. By the stairs the electron waits for you; a real one falls by itself, after about a hundred-millionth of a second. The pudding, planet and ring atoms are old models, shown so that you can break them. In the foil room the lens and the count of bullets are true to a few parts in a hundred.' +
      '<div class="pyq"><em>Misconception to catch</em> “Electrons go round like planets”, “an atom is a solid ball”, “heavier atoms are other elements.” The electron has a cloud and no path; the atom is mostly empty; and only the number of protons makes the element.</div>'
  });

  L.models = L.models || {};
  L.models['g7a-inside-atom'] = Object.assign({}, M, { SETUPS, BASE: () => preset({}), spotsOf, inFront, widthLeft, defs: { setup, step, onDrag, readouts, predict: PREDICT } });
})(window.InsightLab);
