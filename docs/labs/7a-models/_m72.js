/* ============================================================
   7A-2 "Inside the Atom" — THE MODEL, alone. No drawing, no page, no clock, no unseeded chance.
   Seven blocks: 1 PARTICLES · 2 NUMBER · 3 ISOTOPES · 4 EARLY · 5 LAMP · 6 CLOUD · 7 CHANGING.
   SI inside unless the name says otherwise (_fm, _nm, _cm, _u, _eV, _MeV, _um). Z = protons, N = neutrons.
   "estimate" = no published number opened for it; do not quote it to a student as a fact.
   Opened and read for this file: IAEA LiveChart ground-state table (masses AME2020, half-lives and decays ENSDF, isotope shares, nuclear charge
   radii Angeli & Marinova 2013); NIST Handbook of Basic Atomic Spectroscopic Data (H, He, Ne, Hg lines); Geiger & Marsden 1909 and 1913;
   Rutherford 1911; SCHOTT F2 glass (refractiveindex.info); CERN/ALICE news May 2025; abstract of Sherr, Bainbridge & Anderson 1941.
   Quoted from memory (standard; check before printing one as a citation): CODATA 2018 constants, NIST ionisation energies, hydrogen
   transition rates (Wiese & Fuhr 2009), Fraunhofer lines, CRC densities and atom sizes, Molière's screening function.
   ============================================================ */
(function () {
  'use strict';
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

  if (typeof module !== 'undefined') module.exports = M;
})();
