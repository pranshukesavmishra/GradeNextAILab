# 6C-2 models: the scientist's report

`models.js` (one global, `G6C2`; loads in a bare VM, also `require`-able) and `models.test.mjs` (`node models.test.mjs`: 168 checks, all pass, about 75 s).
Source marks: **[O]** I opened the page or file; **[Q]** only a search summary, not opened; **[H]** standard handbook value or constant, from memory; **[E]** estimate.

The design sheet has no list headed "For the scientist to settle"; I took its **[E]** marks as that list. All are answered below (landmarks and gold's bumps in 1, mist and cooling rate in 3, melting minutes in 5, bulb heat and settling in 6).

## 0. Changes the design sheet needs

1. **Specks: the sheet's distances are not averages.** 4.1, 5.9, 2.9, 1.9, 3.1, 6.5 µm are root-mean-square values. The plain average a student measures is 11 % less: **3.7, 5.2, 2.6, 1.6, 2.7, 5.7 µm**. Use the second set, since the panel says "averaged".
2. **Forty specks are too few to show "all the same".** One average of 40 is uncertain by 8 %, so equal slides can easily look 10 to 20 % apart. Average 200 or more jumps (40 specks × five 10 s stretches: `meanOf(tracks, lag, true)`) and draw the uncertainty on the bar.
3. **Penguins: ties.** With a mug above 250 mL at 95 °C both penguins vanish and nobody "loses more". Limit the mug to 100–250 mL.
4. **Penguins: the water must be stirred.** In still water my model puts the overtaking at 20 minutes and the last grams take hours. With a slow paddle (0.1 m/s) in both vessels the sheet's story holds.
5. **Balloon: the whole balloon must go into the cold, not only the tube.** If only the tube is dipped, helium in the balloon stays warm and barely shrinks. The 264 mL needs all the gas at −196 °C. The flask needs a wide mouth.
6. **"Keep it liquid for 10 seconds" is not automatically hard or easy:** see set-up 3.
7. **Race: say that each atom is turned to face down the tunnel.** A real beam through an open gate favours fast atoms (average speed 18 % higher, average energy one third higher). The model shows the gas's own speeds.

## 1. `particles`

| Constant | Value | Source |
|---|---|---|
| Water, 20 °C | 998.2 kg/m³; 18.015 g/mol | [O] NIST WebBook fluid tables; [H] |
| Gold | 19,283 kg/m³; crystal edge 407.86 pm, so neighbours 0.2884 nm | [O] Wikipedia, "Gold" |
| Air | 2.6868 × 10²⁵ per m³ at 0 °C, scaled to 20 °C | [O] Wikipedia, "Loschmidt constant" (CODATA) |
| Drawn width of a particle | water 0.28 nm, air 0.37 nm | [H], rounded; nitrogen's kinetic diameter 0.364 nm [O] Wikipedia |
| Red blood cell | 7.7 µm | [O] BioNumbers 108239 |
| Hair 80 µm, germ 1 µm, virus 0.1 µm | typical; nature varies by a factor of about 2 | [E]; E. coli 0.25–1.0 µm across [O] Wikipedia; hair 80–100 µm and flu virus 80–120 nm [Q] |

**Results.** Water 1.668 × 10²¹ particles, 70 cuts. Gold 2.95 × 10²¹, 71. Air 1.25 × 10¹⁸, 60. Hair 17.5 cuts, blood cell 27.6, germ 36.5, virus 46.4. Water at cuts 64, 66, 68, 70: 90, 22, 5, 1. At cut 60, 1,447 particles of water, 1 of air.
**Hand check.** 0.05 × 0.9982 / 18.015 × 6.022 × 10²³ = 1.668 × 10²¹; log₂ = 70.5.
**How empty is air?** Centres are 3.42 nm apart, 9 particle widths. Particles fill 0.07 % of the space (1 part in 1,500).
**Sheet not confirmed:** blood cell 27.8 cuts becomes 27.6 (7.7 µm, not 7.5). All else confirmed.
**Needle over gold:** spacing 0.288 nm confirmed. Bump height about 0.015 to 0.02 nm [Q: SPECS note on Au(111); Phys. Rev. B 1990]: 15 to 20 times flatter than the spacing. If the bumps are drawn bigger, say so.
**Sliders.** Cuts 0 to 75 (extra cuts do nothing). Default water. Prediction "about 70" is right for water and gold; for air the answer is 60, so accept the same choice or ask only about water.

## 2. `brownian`

| Constant | Value | Source |
|---|---|---|
| Law | D = kT / (3π η d) | [H] Stokes–Einstein |
| Water's viscosity | Kestin, Sokolov and Wakeham (1978) formula | formula [H]; checked against [O] NIST WebBook at 1, 2, 21, 59, 95 °C: within 0.3 %. Replaces the old lab's cruder one |
| Einstein's example (1 µm, 17 °C, 1 s) | 0.8 µm, with his viscosity 1.35 mPa·s | [O] his paper in English (uconn.edu copy); model 0.794 |
| Germ speed | 30 ± 12 µm/s | [O] BioNumbers 109418, 108082 |
| Germs slower in the cold, none above 50 °C; run about 1 s, tumble 0.1 s | | shape of the temperature line [E]; run and tumble [Q] |
| Speck densities | stone 2,650 [H]; pollen specks 1,300, soot 1,800 kg/m³ | [E] |

**"Seal it for a year".** Nothing runs down. The specks get their movement from the water's particles and give it back, on average equally. In the model `year` gives another stretch of the same dance: same average distance, different path. Real evidence, better than an imagined year: particles sealed in tiny liquid pockets in quartz still dance; "these inclusions clearly demonstrate that the Brownian movements continue indefinitely, the gneiss beds from which the blue quartz originates belonging to the oldest geologic formations" (H. Bilgram, Proceedings of the Academy of Natural Sciences of Philadelphia [O], archive.org biostor-119567; the page header names October, I did not see the year). In a real sealed slide specks may sink or stick, so do not promise the student's own slide would do it.
**Why pushes must come all the time.** Without them a 1 µm speck would coast 0.0003 µm and stop in 0.06 millionths of a second (`coast`).
**How big before the dance cannot be seen?** Rule used: it must move a tenth of its own width while you watch. At 20 °C: **5 µm in 1 s, 11 µm in 10 s, 20 µm in a minute**. A whole 50 µm pollen grain drifts 0.5 µm in 10 s, a hundredth of its width. (The tenth is my choice [E]; with a fifth, 10 s gives 7 µm.)
**Doubt to state on the slide's label.** Stone sinks: a 1 µm stone speck falls 0.9 µm/s, pollen 0.16. In a minute or two stone lies near the glass, where it would really dance rather less (perhaps 10 to 20 % [E]). The model ignores this. Say "all specks kept in mid-water". Sinking is along the line of sight, so it is not seen as a drift.
**Knock:** all specks shift together up to about 10 µm and back within 3 s [E].
**Dive.** Ball **8 particles wide** (not 12), 1,417 particles, moved only by the hits; momentum and energy conserved. 0.2 to 0.7 ms a step here (the machine was busy). Run 8 to 16 steps a frame: at 16 it wanders about a twenty-fifth of its width a second, so slowly that arrows for the push (`M.push`) are needed. 12 wide costs two to three times as much and moves less. Label: "model speck, 8 particles wide; a real one is about 3,000".
**Sliders.** Size 0.5 to 5 µm (default 1), 2 to 60 °C (default 20), 10 s. Answer "none of them" holds everywhere: at 2 °C the dance is still 75 % as big.
**A good bonus:** cooling to 2 °C nearly stops the germs, not the specks.

## 3. `phases`

| Constant | Value | Source |
|---|---|---|
| Freezes 83.81 K, boils 87.30 K; melting takes 1.18 kJ/mol | | [O] Wikipedia, "Argon" |
| Boiling takes **6.44 kJ/mol** | at 1 atmosphere | [O] NIST WebBook (sheet: 6.53) |
| Liquid 1.417 to 1.395 g/mL; heat to warm it 44.6 J/(mol K); gas 21.0 | | [O] NIST WebBook |
| Solid's density, 60–83 K | 1.74974 + 4.349e-4 T − 2.338e-5 T² g/cm³ | [Q] abstract of a Simmons group X-ray paper; agrees with [O] SSHADE 1.622 at 83 K and Wikipedia's crystal edge |
| Heat to warm the solid 32 J/(mol K) | | [E], small effect |
| Force model: 0.3405 nm, 119.8 K | | [H], and the old lab's values |
| Model melts at 0.69455; densities 0.8454 and 0.9608 | | [O] Schultz and Kofke 2018, Table II (NSF copy) |
| 500 atoms freeze near 0.45, melt near 0.69 | | [O] arXiv 2404.18590; the same paper puts the true meeting point near 0.62 for its cut-off force |
| Liquid nitrogen −195.8 °C (77.35 K) | | [H]; [O] Wikipedia gives 77 K |
| Cold gas by height, heat flow, rubber and glass (8 J/K) | | [E], all of them |

**The atoms.** Window **3.81 × 3.81 × 2.18 nm** (7 × 7 × 4 crystal cells): 784 atoms solid, 671 liquid, on average 0.79 in warm gas, 2.7 in gas at the boiling point, 3.0 in helium at −196 °C. The three are separate boxes (`boxNew`), settled in slices (`boxRun(M, steps, ms, clock)`, `progress`). Solid needs 600 steps, liquid 1,800 (it is first shaken far too hot so that no trace of the crystal is left).
**Time.** 0.5 to 0.7 ms a step on this shared 2.1 GHz server, so **about 2 to 3 ms for the 4 steps of a frame**; getting ready about 0.35 s (solid) and 1.2 s (liquid) of work in all. Not measured on a phone. At 4 steps a frame, 60 frames a second, time runs about **400 thousand million times slower**.

| Measure | Solid | Liquid | Gas |
|---|---|---|---|
| Neighbours within 0.46 nm | 11.9 | 9.8 | 0 |
| Strayed in 10 s of screen time (26 ps) | 0.06 nm, no further ever | 0.53 nm, still growing | 10 nm, straight lines |
| `jumble` (0 = perfect rows) | 0.05 | 0.20 | – |
| Speed (rms) | 220 m/s | 231 | 428 at 20 °C |

"Distance strayed" separates the states best. The neighbour count is a poor meter but a good surprise: the liquid is nearly as crowded. In liquid the tagged atom needs 20 to 30 s on screen to wander two or three atom widths. Mixing speed in the liquid: 1.7 × 10⁻⁹ m²/s; measured 1.6 [O, quoted in arXiv 2301.13277] to 2.07 [Q].
**The box cannot change state.** Never warm one box into another; switch boxes when the tube's argon changes.

**The balloon.** 1 L at 20 °C = 1.66 g → **1.19 mL liquid → 1.01 mL ice**. Helium stops at **264 mL**. Lifted out, 1,000 mL again; mass never changes; energy adds up.
**Times** (heat flow [E], so within a factor of about 2): tip 5 cm under: first drops 5 s, all liquid 15 s, freezing 18 to 25 s. In the mist 1 cm above: 98 s, 5 min, 6 to 9 min. Lifted out: melting 5 to 9 s, boiling 11 to 20 s, warm after about 2 min. Suggest showing it 2 times faster under the liquid and 10 to 20 times in the mist, with the factor on the picture.
**Depth.** The mist's temperature is an exponential from −196 °C at the liquid to 20 °C at the lip, 20 cm up. Its form follows from cold gas streaming up while warmth leaks down; its length (5 cm) is [E], chosen partly so that the task can be done. Argon stays liquid for ever **4.8 to 6.2 cm above the liquid**, a band 1.4 cm tall (about 7 % of the travel; some 20 px on a phone, so allow fine dragging).
**Challenge.** Dipped and left, it is fully liquid for under 4 s. Frozen and pulled right out, under 3 s. "All liquid for 10 seconds" (real time) therefore needs the right depth or quick hands. Do not count "some liquid": that is 20 s without trying. If the clock is speeded up in the mist, count the balloon's own seconds or it becomes trivial.
**Sheet not confirmed:** the ice is 1.64 g/mL at −196 °C, not 1.62 (that is at melting): 1.01 mL, not 1.02, and 793, not 783, atoms in 4 × 4 × 2 nm. Boiling heat 6.44, not 6.53. **Confirmed:** 1.19 mL, 840 times, 264 mL, 428/233/220 m/s, 0.8 and 2.7 gas atoms, 673 liquid.
**Simplified:** rubber's own squeeze (a few %) left out; whole lump at one temperature. Argon *freezing* in such a balloon follows from the temperatures; I found liquid argon made this way at Iowa and UCLA [Q], but no page showing the ice.
**Sliders.** Tip from 5 cm under to 25 cm above. Boxes: solid at −196 to −189.4 °C, liquid −189.2 to −186, both tested at the ends.

## 4. `temperature`

Constants: k [H]; atom masses [H]; xenon boils at −108.1 °C and neon at −246.0 [O] Wikipedia. Law tested against OpenStax worked examples: nitrogen at 30 °C 519 m/s, oxygen at −23 °C 441 [O].

| Average speed, m/s (crossing at 4,000 times slower) | −150 °C | 20 °C | 300 °C | 500 °C |
|---|---|---|---|---|
| Helium | 807 (5.0 s) | 1,245 (3.2 s) | 1,741 (2.3 s) | 2,022 (2.0 s) |
| Neon | 359 (11.1 s) | 555 (7.2 s) | 775 (5.2 s) | 901 (4.4 s) |
| Argon | 255 (15.7 s) | 394 (10.1 s) | 551 (7.3 s) | 640 (6.2 s) |

**The colder atom wins** (exact formula; argon at 20 °C against argon hotter): 48 % at 40 °C, 42 % at 100, 35 % at 200, **30 % at 300**, 22 % at 500. At equal temperature neon beats argon 71 %, helium beats argon 95 %. Helium at 20 °C beats argon at 300 °C 89 % of the time: here the colder lane wins, so take the answer from `answer(A, B)`, never from the dials alone.
**Energy number:** 0.42, 1.00, 1.27, 1.96, 2.64: confirmed.
**The ruler.** Points at −100, 20, 300 °C with 1,000 atoms: 95 % of trials meet zero between −295 and −253 °C; the sheet's −290 to −255 would refuse about one honest student in ten. With **4,000 atoms**: −283 to −263. Use 4,000 and accept −290 to −255. Points only at 20, 60 and 100 °C give −328 to −231: insist on points at least 200 °C apart.
**Stragglers.** 4 % take over 3 times the average time, and the slowest of 100 about 5 times. End the race at 3 times and show the rest "still on the way"; count them in the average.
**Fair simplifications:** gravity drops an average argon atom 0.03 mm; a real tunnel needs a very good vacuum. Give every pull of the lever a new seed, or the heaps are copies.
**Sliders.** B from −150 to 500 °C (xenon from −100), A 20 °C, default 300. Within 15 °C of each other `answer` says "same".

## 5. `total`

| Constant | Value | Source |
|---|---|---|
| Ice melts at 334 J/g | 333.55 | [O] Wikipedia, "Enthalpy of fusion" |
| Water 4,186 J/(kg K) | 0 to 95 °C needs 398 kJ/kg | [O] NIST WebBook: within 0.2 % |
| Ice 0.917 g/mL | | [O] Wikipedia, "Ice" |
| Black, 1762: water at 176 °F (80 °C) just melts its own mass of ice | model 79.8 °C | [O] Wikipedia, "Latent heat" |
| Speed of melting | Churchill–Chu and flat-plate formulas [H] with 0.1 m/s stirring; skin of a plain post 11 cm tall, 0.027 m² | the result is [E], within about a third |

**Default (200 mL at 95 °C against 2 L at 20 °C).** After 1 min 176 g left against 247. The bowl overtakes at **7.7 min**. At the end **62 g against none**, finished after 17 and 19 min (35 to 40 s at 30 times faster). Water ends at 0 and 7.0 °C.
**Hand check.** 0.2 × 4,186 × 95 / 334 = 238 g. 2 × 4,186 × 20 / 334 = 501 g, more than 300.
**Where the answer flips.** Only (litres × °C) counts, and 23.9 of them melt the whole penguin (300 g). The mug's 200 mL at 95 °C is 19. So the bowl wins if litres × °C is above 19: **2 L above 9.5 °C**, 1 L above 19 °C, 3 L above 6.3 °C. At 2 L and 5 °C the mug wins (62 g left against 175). Exact amounts: 1.20 L at 20 °C, 0.60 at 40, 0.30 at 80, 0.25 at 95: all confirmed. `answer()` returns mug, bowl, same (under 5 g apart), both gone, or neither.
**Leaving out the room is honest only while it runs.** With an open mug losing 0.6 W/°C [E] the mug's penguin is at 48 g, not 63, after 17 min, and in the end melts entirely. Say "foam-lined, with lids" and stop the clock at the end.
**Sheet not confirmed:** its minutes were estimates; mine are 176/247 g (sheet 168/241) and 7.7 min (sheet 7), only with stirring.
**Volumes.** 200 mL of water *at 95 °C* weighs 192 g and melts 229 g. The model counts water measured cold: say "200 mL from the tap, then heated".
**Vessels.** Mug 9 cm across inside; the bowl must be deep: 17 cm across, 16 cm high, or the penguin stands half dry. 100 mL in the mug wets only a third of it (included).
**Penguins must be at 0 °C, dripping.** Straight from a −18 °C freezer each would first take 11 kJ.
**The spark** (old lab's 4 micrograms of iron [E] at 1,500 °C) carries 0.003 J and melts 0.008 mg of ice: "the ice does not notice" is right. Not in `models.js`.
**Sliders.** Mug 100–250 mL, 50–95 °C (default 200, 95). Bowl 0.5–3 L, 2–40 °C (default 2, 20). Let the challenge open both kettles to 95 °C. A bowl near the flip point takes long (2 L at 10 °C: 103 min to the end), so offer "to the end".

## 6. `thermometer`

| Constant | Value | Source |
|---|---|---|
| Kerosene grows 0.00099 per °C | | [O] Engineering ToolBox |
| Borosilicate glass 3.3 × 10⁻⁶ in length, 1 × 10⁻⁵ in volume | | [O] Wikipedia |
| Kerosene 2.01 kJ/(kg K), 0.145 W/(m K), 800 kg/m³; boils from about 150 °C | | [O] Engineering ToolBox (density 820 at 15.6 °C there), Wikipedia (0.78–0.81) |
| Mercury check: a bulb holds 6,222 degree-lengths of tube | the same law gives 6,400 | [O] NBS Monograph 150 |
| Bulb shape, wall 0.5 mm, 1 cm of stem wet, 1,500 W/(m² K) outside, cup losses | | [E] |

**Red's rise, mm per °C (where it stands at 100 °C in a 200 mm tube, 0 °C mark at 15 mm)**

| Bulb | 0.5 mm tube | 0.7 mm | 1.0 mm |
|---|---|---|---|
| 0.1 mL | 0.50 (65 mm) | 0.25 (40, hard to read) | 0.12 (27, hard to read) |
| 0.3 mL | **1.50 (165 mm)** | 0.76 (91) | 0.37 (52) |
| 1.0 mL | 4.99: out of the top at 37 °C | 2.55: out at 73 °C | 1.25 (140) |

Two combinations overflow, two are nearly flat, five work.
**Bulbs.** Heat for one °C: 0.61, 1.06, 2.47 J (sheet's 0.6, 1.0, 2.5 confirmed from a shape). Settling time constant 9, 15, 30 s [E]. Within half a degree of a 70 °C drink after about 40, 63, 119 s. A mercury thermometer in still water has 1.7 s [O] (Thomsen, Physics Teacher); kerosene is far slower because it conducts heat 60 times worse [H]. Real ones may be faster, as the kerosene stirs itself. Show 3 to 5 times faster.
**Cooling the drink.** 1.0 mL bulb: 5 mL at 70 °C drops 5.3 °C; 250 mL 0.12: confirmed. 0.1 mL bulb in 5 mL: 1.4.
**A tiny drink also cools by itself** (1 °C in 20 s [E]): the red climbs, then sinks, and never quite holds still. Use a lidded foam cup (`UA: 0` or small), or teach "read the highest point".
**Room it takes:** 1,000 particles when icy, 910 in the same space at 100 °C: confirmed.
**Even scale.** The model takes one growth number at all temperatures. NBS Monograph 150 [O] says organic liquids' expansion varies "quite rapidly" with temperature, so a real home-made scale is off by perhaps a degree or two in the middle [E]. Also, water boils at 100 °C only near sea level.
**Sliders.** Default 0.3 mL and 0.5 mm. Drinks 5 to 250 mL, 5 to 95 °C. Mystery drinks 8, 37, 62 °C read well.

## 7. Open doubts
- The mist's temperature by height, the balloon's times, the settling times and the melting minutes rest on estimated heat flows. The end states do not.
- Phone speed of the atom box is not measured. If it is over 8 ms, use 3 steps a frame.
- The University of Iowa page 4C30.30 did not open for me; I saw it only in a search summary.
- The old lab's tests cover the syringe, `perrin`, 2D box, `iceRun` and `thermoRun`; they will need replacing with the lab.
