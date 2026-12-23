# 6C-2 The Particle Box: design sheet for the rebuild (stage 1)

Read from the code and the notes only. I ran no browser and there are no saved pictures of the old lab, so it still has to be played with `sheet.sh` once (stage 1 asks for that).
Marks: **[S]** has a source (listed at the end). **[C]** worked out by me from sourced constants. **[E]** estimate: the scientist must settle it.

## 1. What is weak in the old lab, from a student's chair

- **Nothing to do.** Every experiment is sliders. No handle on the stage at all.
- **Three set-ups are a flat box of balls.** Movement in solids, liquids and gases is shown with dots in two dimensions, in argon at 70 K. Nobody in Grade 6 has met kelvin or seen argon.
- **It is written for Grade 11.** "D = kT/6πηr", "Neighbours within 1.5σ", "emissivity", "Q = mcΔT". All six problems are calculations; one asks for Avogadro's number.
- **The results are told.** Tabs say "Two gases, one temperature" and "A thermometer changes what it measures". There is no prediction anywhere.
- **It repeats other grades.** The syringe is the Grade 5 example (5-PS1-1 names it) [S]. The bead count is Perrin's, which Grade 7 does in `g7a-particle-detective`.
- **The main surprise is hidden.** Atoms in a frozen solid still move at about 220 m/s. The lab only says so in a readout.

## 2. The one idea

> **Everything is made of particles that never stop moving: temperature tells how much movement energy each one has on average, and thermal energy tells how much they all have together.**

The set-ups follow the sentence: particles exist (1), they never stop (2), how they move (3), each one's share (4), all together (5), how we read it (6).

**Shared look.** One new instrument, the **atom window**: a brass-ringed glass on a jointed arm, showing a small 3D block of real moving atoms. Its rim always carries the scale ("this window is 4 nm wide; time runs … times slower"). It stays capped until the prediction is answered. The big real object stays in view beside it.

## 3. The six set-ups

| # | Value | Tab name (gives nothing away) | Code | Place |
|---|---|---|---|---|
| 1 | `particles` | Cut a drop in half | C2.1 | Bench, then a dive |
| 2 | `brownian` | The dancing specks | C2.2 | Bench, then a dive |
| 3 | `phases` | A balloon in the cold | C2.3 | Bench + atom window |
| 4 | `temperature` | The atom race | C2.4 | Machine |
| 5 | `total` | Two ice penguins | C2.5 | Bench |
| 6 | `thermometer` | A thermometer with no numbers | C2.6 | Bench + atom window |

### Set-up 1 · Cut a drop in half (C2.1): NEW, replaces the syringe

| | |
|---|---|
| **Question** | If I keep cutting a drop of water in half, does it ever end? |
| **Hands** | Drag a steel blade down through the drop: one cut, one half kept. Holding the blade down keeps cutting, about 3 cuts a second. Before starting, slide four flags along a counting rail: "as thin as a hair / a blood cell / a germ / a virus after … cuts". Choose what to cut: **water, gold, or a bubble of air**, all 0.05 mL. |
| **What a different choice changes** | Air runs out about 10 cuts sooner, and the last pieces of air are nearly all empty. Gold ends as a neat stack, water as a jumble. |
| **They see** | A 4.6 mm drop on a glass slide, a ruler and a hair beside it. The piece always looks the same size; the **world grows**. The hair becomes a tree trunk, a red blood cell a sofa, then a germ, then a virus. For about 55 cuts the water looks perfectly smooth. In the last dozen the edge turns lumpy, then it is 90 balls, 22, 5, 1. The blade will not cut the last one: "cut this and it is not water any more". |
| **Wrong idea** | "You can go on for ever", or "it would take millions of cuts". Also "a particle is a tiny wet drop". |
| **How the stage overturns it** | It ends, and after only 70 cuts. The last piece has no surface and no wetness; it is one particle. |
| **Prediction** | "How many cuts until one particle is left?" about 7 / **about 70** / about 7,000 / more than a million / it never ends. Tempting: "never ends" and "more than a million". The rail must not show a total length: let it unroll like a tape. |
| **Measured** | Cuts made; width of the piece; particles left (only once they can be seen). |
| **Panels** | (a) Width of the piece against cuts, on a ladder where each rung is 10 times smaller, with the student's flags and the true crossings. (b) Three strips: cuts needed for water, gold and air, filled in as each is tried. |
| **Found by trial 2 or 3** | Every 10 cuts make it 10 times thinner. And air: at cut 60 a piece of water holds about 1,450 particles, the same size piece of air holds 1. So air is mostly nothing. |
| **At 390 px** | Piece in the middle, blade ring above, one landmark at a time with its name. Rail becomes one line: "cut 27". |
| **Model** | New and small: a halving counter plus a list of landmarks. No motion simulation; draw a still cluster for the last 12 cuts. |
| **Must reproduce [C]** | Water 1.67 × 10²¹ particles, 70 cuts to the last one. Gold 2.95 × 10²¹, 71 cuts. Air at 20 °C 1.25 × 10¹⁸, 60 cuts. From a 4.57 mm drop: hair (0.08 mm) at 17.5 cuts, blood cell (7.5 µm) 27.8, germ (1 µm) 36.5, virus (0.1 µm) 46.4. At cut 60, 1,447 particles of water. Landmark sizes are typical values [E]. |
| **If time allows** | On gold, drag a needle across the last surface: the line on paper goes bump, bump, 0.29 nm apart. This is how real needle microscopes "see" atoms, and it is the set-up's only real *evidence*. Do it if the critic says the lab only asserts atoms. Bump spacing: gold's usual spacing 0.288 nm [C]; bump height [E]. |

### Set-up 2 · The dancing specks (C2.2): keep the physics, new experiment

| | |
|---|---|
| **Question** | These specks never keep still. Is something alive in there? |
| **Hands** | Be the detective. Drag a glass slide from a wooden tray on to the microscope: **pollen dust, ground stone, soot, live germs**. Then pull one handle at a time: warm or cool the stage, dim the lamp, knock the table, seal the slide and spin the calendar on a year. |
| **What a different choice changes** | Knocking moves all specks *together*. Germs swim in runs. Everything else dances, each speck its own way. Bigger specks dance less, warm water more. |
| **They see** | A real brass-and-black microscope with a camera, and its round picture on a bench monitor. The picture has depth: specks 1 µm wide drift in and out of focus in a thin layer of water. Two tagged specks leave coloured paths. After the answer, pull the eyepiece ring: the camera falls into the water and stands beside one speck while water particles batter it from every side, unevenly. |
| **Wrong idea** | "It is alive", "it is a current", "the lamp or the table does it". |
| **How the stage overturns it** | Each idea has its own test, and each fails: stone dances like pollen; a year sealed changes nothing; two neighbours go different ways, which no current can do. Then the dive shows the cause. |
| **Prediction** | "Which of these will stop the dance?" Use stone, not pollen / Seal it for a year / Turn the lamp down / Cool it to 2 °C / **None of them**. Only the pollen slide is seen before the answer. (Say "specks from inside pollen": whole grains are far too big to dance.) |
| **Measured** | How far a speck gets from its start in 10 s, averaged over about 40 specks. |
| **Panels** | (a) Paths of the two tagged specks, from one starting dot: together or apart? (b) The student's own bars: distance in 10 s for each test. |
| **Found by trial 2 or 3** | Pollen, stone and soot *of the same size* give the same bar: the stuff does not matter, so the push comes from the water. Then size and warmth do change it. |
| **At 390 px** | Monitor picture fills the stage; the microscope is a small object at the corner. One control row, one tray. |
| **Model** | Reuse `beadTracks`, `Dof`, `etaWater`. Drop glycerol and `perrin` (Grade 7's). New: a drift added to all specks for the knock; a swimmer for the germs; a 3D box of particles hitting one ball for the dive, its motion computed from the hits. |
| **Must reproduce** | 1 µm speck at 20 °C: 4.1 µm in 10 s; 0.5 µm: 5.9; 2 µm: 2.9; 5 µm: 1.9; and 1 µm at 2 °C 3.1, at 60 °C 6.5 [C, from the lab's own formula]. Germs (*E. coli*) about 25 to 30 µm/s [S]. Brown himself tried ground minerals, "a fragment of the Sphinx being one of the specimens" [S, his 1828 paper]: use it on the stone slide's label. |
| **Say on the picture** | "Model speck, 12 particles wide. A real one is about 3,000 wide." |

### Set-up 3 · A balloon in the cold (C2.3): NEW scene, the flagship

| | |
|---|---|
| **Question** | Can you freeze a gas? And what are its atoms doing then? |
| **Hands** | Drag a clear glass tube, with a full balloon on its neck, down into a flask of liquid nitrogen (−196 °C). Depth sets the cold: high in the mist, or right under. Lift it to undo everything. Drag the atom window to the balloon, the liquid or the solid. |
| **What a different choice changes** | Balloon gas: **argon** or **helium** (later carbon dioxide, which makes snow and never a liquid). Too deep and the liquid freezes; too high and it boils off. |
| **They see** | A 1 litre balloon (12 cm) over a silver flask pouring white mist. It sags, wrinkles and hangs empty. In the tube is **a quarter of a teaspoon of clear liquid**, which then turns to white ice. Lifted out, the ice melts, boils, and the balloon stands up again. In the window: gas, usually empty space with an atom flying through now and then; liquid, about 670 atoms touching and sliding past each other; solid, about 780 in rows, each shaking in its place. |
| **Wrong idea** | "In a solid the particles stop." Also "liquid is halfway: medium gaps", and "the gas is used up". |
| **How the stage overturns it** | The window's speed reading in the ice is not zero: about 220 m/s, half the speed in the warm balloon. Tag one atom: it shakes in place. The liquid is as crowded as the solid, nearly. The balloon fills again, so nothing was lost. |
| **Prediction** | "The argon will freeze solid. What will its atoms do then?" Stop moving / **Keep shaking, each in its own place** / Fly about as before / Shrink. Window capped until answered. Second question, as a guided step: "One litre of gas becomes how much liquid?" half a litre / a cupful / **less than a teaspoon** / nothing. |
| **Measured** | Temperature on a probe in the tube; space taken; atoms in the window; average speed. |
| **Panels** | (a) Temperature against time as the student moves the tube: two flat steps, where the state changes. (b) Path of one tagged atom, three small prints side by side: crossing, wandering, shaking. |
| **Found by trial 2 or 3** | Helium shrinks to about a quarter and stops: still a gas. And the challenge, "keep it liquid for 10 seconds": argon is liquid only in a band 3.5 °C wide, so the student must learn the depth. |
| **At 390 px** | Balloon, tube, flask in one tall column (this suits a phone); window below right, one state at a time. |
| **Model** | New: one lump of argon with its own cooling, condensing and freezing, volume at room pressure. New: 3D version of `mdNew`/`mdStep`, 4 × 4 × 2 nm. Drop the 2D melting fudge. |
| **Must reproduce** | Argon freezes at −189.3 °C, boils at −185.8 °C; liquid 1.395 g/mL; heat to melt 1.18 and to boil 6.53 kJ/mol [S]; solid 1.62 g/mL [S]. 1 L at 20 °C is 1.66 g → 1.19 mL liquid → 1.02 mL solid, 840 times smaller [C]. Typical (rms) speeds 428 m/s at 20 °C, 233 at boiling, 220 at −196 °C [C]. Atoms in the window: 0.8 warm gas, 2.7 cold gas, 673 liquid, 783 solid [C]. Helium at −196 °C: 264 mL [C]. Argon's force model in 3D melts at 0.694 × 119.8 = 83 K, against the real 83.8 K [S for 0.694], with liquid and solid densities within 2 % [C]. |
| **Builder's warnings** | A small box of atoms will not freeze on cue: published runs of 500 atoms freeze near 0.45 and melt near 0.69 [S]. Prepare gas, liquid and solid separately at the tube's own temperature. Cooling rate and the mist's temperature by height are [E]. Do **not** weigh the balloon to show "same mass": a shrinking balloon loses about 1.2 g of lift from the air, so a real balance would change. Show that it refills instead. Say "done by a trained adult with gloves and goggles". |

### Set-up 4 · The atom race (C2.4): NEW, replaces the two-gas box

| | |
|---|---|
| **Question** | In hot air, is every atom faster than in cold air? |
| **Hands** | Turn the oven dial on lane B from −150 to 500 °C (lane A stays at 20 °C). Pull the lever: both gates open for an instant and the atoms race down a 1 m empty glass tunnel. Tap one atom in each lane to back it. Choose each lane's gas. |
| **What a different choice changes** | Hotter: B's crowd arrives sooner, more spread out. Same temperature: the two heaps match. Helium against argon: helium far ahead, though both ovens read the same. |
| **They see** | Two steel ovens with dials, two long glass tubes with brass rings and a pump, and at the far end a rack of slots. Atoms fly down like marathon runners, some far ahead, some dawdling, and drop into slots by speed. The heaps are real things on the bench. "Clock 4,000 times slower, atoms drawn 12 million times too big." Argon at 20 °C takes about 10 s to cross. |
| **Wrong idea** | "All particles at one temperature move at one speed"; "hot means every particle is fast". |
| **How the stage overturns it** | Some cold atoms beat some hot ones, every time. So one atom has no temperature: it belongs to the crowd's average. |
| **Prediction** | "Same gas, 20 °C against 300 °C. When the gates open…" every hot atom beats every cold one / **most hot ones win, but some cold ones beat some hot ones** / they all arrive together / the cold ones win. Racks empty until answered. When the dials are equal, the right answer becomes "no real difference": work it out from the dials. |
| **Measured** | Average speed, and average movement energy per atom as a plain number with 1.00 at 20 °C. |
| **Panels** | (a) The two heaps, atoms against speed, laid over each other. (b) Average movement energy against temperature: one point per oven setting, and a ruler with two handles to lay through them. |
| **Found by trial 2 or 3** | After three temperatures or more, the student's ruler points to **zero movement at about −273 °C**. Coldest possible! And helium's point lands on argon's line: different speeds, same average energy at the same temperature. |
| **At 390 px** | Tunnels run away from the viewer, one above the other, racks nearest. Panel (b) opens after the second run. |
| **Model** | New, light: draw random speeds for a gas at that temperature (`gauss` on three directions, `GASES`, `vrms3` reused) and fly them straight. Draw 100 atoms, count 1,000, and say so. |
| **Must reproduce [C]** | Average speed at 20 °C: argon 394 m/s, helium 1,245, xenon 217. Argon at 300 °C 551. Energy number: 0.42 at −150 °C, 1.27 at 100, 1.96 at 300, 2.64 at 500. A cold atom beats a hot one (20 against 300 °C) in 30 of 100 pairs. One run of 1,000 is good to about 3 %, so a ruler through −100, 20 and 300 °C lands between about −290 and −255 °C: accept that, and let more runs tighten it. |
| **Stretch** | Why helium is faster at the same temperature. |

### Set-up 5 · Two ice penguins (C2.5): NEW, replaces the ice calorimeter

| | |
|---|---|
| **Question** | Which melts more ice: a mug of nearly boiling water, or a bowl of cold tap water? |
| **Hands** | Pull the water level in each vessel (mug 100 to 400 mL, bowl 0.2 to 3 L). Slide each kettle's temperature. Then drag the bar that lowers both penguins at once. |
| **What a different choice changes** | Which penguin survives, and how much of it. |
| **They see** | Two identical carved ice penguins, 300 g and 11 cm tall, on tongs over a steaming mug (200 mL, 95 °C) and a still bowl (2 L, 20 °C). The mug's penguin melts fast at first: after one minute 168 g is left against 241 g. Then it slows. After about 7 minutes the bowl overtakes. In the end the bowl's penguin is gone and the mug's still stands, 62 g, in water at 0 °C. (Final amounts [C]; the minutes and the one-minute amounts are [E], from an assumed melting speed.) |
| **Wrong idea** | "Hotter always has more heat", "temperature is the amount of heat". |
| **How the stage overturns it** | The early lead makes the student sure, then the mug runs out. Shared dots of energy show why: each hot particle carries more, but the bowl has ten times as many particles. |
| **Prediction** | "200 mL at 95 °C or 2 L at 20 °C: which penguin loses more ice in the end?" the mug's / the bowl's / both the same / neither melts. Ask with the penguins hanging, dry. Answer from the state: at 2 L and 5 °C the mug wins (62 g left against 175 g). |
| **Measured** | Ice left, on a balance after lifting out; water temperature. |
| **Panels** | (a) Ice left against time, both penguins: the lines cross. (b) The student's map: temperature across, amount up, a cross for "penguin gone", a dot for "some left". No line drawn until they have five trials. |
| **Found by trial 2 or 3** | The map grows an edge: a little hot water does the same job as a lot of cool water. Challenge: "Melt it with none to spare, twice, in two different ways." |
| **At 390 px** | Mug and bowl side by side, one number under each, penguins large. Map replaces the time graph once the run ends. |
| **Model** | Extend `iceRun`: water and ice at one mixed temperature, melting in time (speed of melting [E]; shown 30 times faster). Keep the energy account. Ice melts at 334 J/g as in the old lab. Foam-lined vessels, so losses to the room are left out: say so. |
| **Must reproduce [C]** | 200 mL at 95 °C melts 238 g. 2 L at 20 °C could melt 501 g: all 300 g go and it ends at 7.0 °C. Just enough for 300 g: 1.20 L at 20 °C, 0.60 L at 40, 0.30 L at 80, 0.25 L at 95. |
| **Words** | "Energy it could give before reaching 0 °C", never "all its heat": water at 0 °C still has thermal energy. |
| **Extra** | A sparkler's spark (over 1,000 °C, a speck of steel) beside the penguin: the ice does not notice. Keep as a "Try this". |

### Set-up 6 · A thermometer with no numbers (C2.6): keep the idea, rebuild as making one

| | |
|---|---|
| **Question** | Who decided where the numbers go? Can I make my own? |
| **Hands** | Pick a glass bulb (0.1, 0.3 or 1.0 mL) and a tube (fine 0.5, middle 0.7, wide 1.0 mm). Dip it in melting ice, slide a marker to the top of the red, tap: 0. Dip it in boiling water, mark 100. The space between is ruled into 100 parts. Then measure three mystery drinks. |
| **What a different choice changes** | Big bulb with fine tube: the red shoots out of the top. Small bulb with wide tube: it hardly moves. |
| **They see** | A plain glass thermometer in a stand, red liquid, a bare white board behind it, a jar of crushed ice, a boiling beaker, three cups. The atom window goes *inside the bulb*: hot water particles jostle the glass, the glass jostles the red liquid's particles, and these need more room. |
| **Wrong idea** | "Heat rises and pulls the red up"; "the particles swell"; "it reads the drink at once". |
| **How the stage overturns it** | In the window the balls stay the same size but fewer fit: 1,000 when icy, about 910 when boiling. And the thermometer only ever tells *its own* temperature. |
| **Prediction** | "In hot water the red climbs. What happened in the bulb?" more red liquid is made / its particles swell / **its particles move more and take more room** / heat rises and pulls it up. |
| **Measured** | Height of the red; the student's own scale; how long until it holds still. |
| **Panels** | (a) Height against temperature: two marks, a straight line, three drinks read off it. (b) Reading against time after dipping. |
| **Found by trial 2 or 3** | Read too soon and it is wrong. And a big bulb in a tiny 5 mL drink at 70 °C cools the drink by about 5 °C; in a 250 mL mug by 0.1 °C. The best thermometer depends on the job. |
| **At 390 px** | Thermometer upright and tall, one bath at a time slides in under it. Bulb and tube as two rows of three buttons. |
| **Model** | Reuse `thermoRun` (two temperatures) with heat capacity from the bulb chosen. New: red height = liquid's extra room ÷ tube area. Drop the infrared gun and emissivity. |
| **Must reproduce** | Expansion per °C: kerosene 0.00099, alcohol 0.00109, mercury 0.00018 [S]. Use kerosene: alcohol boils at 78 °C, so an alcohol thermometer must not be marked in boiling water. Red moves, per °C: 0.3 mL bulb with 0.5 mm tube 1.5 mm; with 0.7 mm 0.8 mm; 1.0 mL with 0.5 mm 5 mm (0.5 m for 100 °C, so it overflows); 0.1 mL with 1.0 mm 0.13 mm [C]. Bulb heat capacities 0.6, 1.0, 2.5 J/°C and settling times [E]. |

## 4. The one picture

**Set-up 3.** A limp, wrinkled balloon hangs over a silver flask that pours white mist across a dark bench. In the glass tube is a quarter-teaspoon of clear liquid: the whole balloon. Beside it, in the brass-ringed window, hundreds of atoms shiver, packed together. Light this one best: dark slate bench, cold blue light from the mist, one warm lamp on the balloon.
Runner-up: the penguin still standing in the mug of "boiling" water while the one in cold tap water has vanished.

## 5. Traps, named for these set-ups

| Lesson from the docs | Where it will bite here |
|---|---|
| **Answer given away** | 1: a rail 70 marks long. 2: the stone slide already dancing in the tray. 3: the window or speed meter live before the answer. 4: old heaps left in the racks on "Predict again". 5: energy dots or a "could melt" readout before the drop. 6: a ready-made scale on the board. Also the presets, first problem and headline of each tab. |
| **Evidence that does not test the claim** | 1: drawing atoms does not prove them; say "what we now know", and let set-up 2 carry the evidence. 2: "pollen stops when dead" cannot be tested, "stone dances too" can. 5: use water in both vessels, or the material is a second difference (that is C4). |
| **Readings from different conditions** | 2: compare only specks of the same size, temperature and 10 s. 4: average only runs at the same oven setting. 5: compare ice left at the end, not at the same second; while it is running the headline says "so far". 6: wait until the red holds still. |
| **"No difference" missing, or right by preset** | 4 with equal dials, 5 with equal vessels, 5 with bowl water near 0 °C. Answers come from the state. |
| **A result taken back** | 5: the mug leads for 7 minutes. Say "ahead so far", never "melts more". |
| **Exaggeration not stated** | Atom sizes and slowed clocks in 2, 3, 4 and 6, on the picture, also at 390 px. A gas window with nothing in it needs its line: "mostly empty; wait for one". |
| **Fudge that changes the science** | 3: do not show 20 gas atoms to look busy; truth is one or none. 6: the extra room is only 10 %; show it as a count, do not inflate the gaps. |
| **Slider ends** | 3: tube right out, or 0 s under. 4: argon at −150 °C is still a gas, so stop there; xenon is not, so limit it to −100 °C. 5: the vessel must hold the water *and* the penguin. 6: the red must not leave the bulb or the tube without the picture showing it. |
| **Words above the grade** | Use: particle, atom, movement energy (kinetic energy), average, thermal energy, melts, boils, freezes. Keep out of labels: kelvin, rms, viscosity, molar, emissivity, specific heat, condensation curve. Use °C throughout. |
| **Sums** | Problems ask for readings, comparisons, graphs or choices. Only one, on set-up 5, may be a sum, marked "Stretch". |
| **Gold rings** | The atom window's rim is brass. Make it dull and dark, or it looks like a handle. |
| **Speed on a phone** | Only one atom window runs at a time, at most about 800 atoms, 3 or 4 steps a frame. |

## 6. Where effort pays most

| Rank | Set-up | Why |
|---|---|---|
| 1 | 3 Balloon | The unit's biggest topic, the best picture, true 3D atoms with real numbers. |
| 2 | 4 Atom race | The hardest idea made visible, and students discover −273 °C themselves. |
| 3 | 5 Penguins | The best story and the cheapest to build. Build it first if time is short. |
| 4 | 2 Specks | The only real evidence that particles move. The physics exists; the detective work is new. |
| 5 | 1 Cut a drop | Great scale; weakest on evidence. Must not become a film: flags and three materials are essential. |
| 6 | 6 Thermometer | Solid, honest making. Least wonder, but it closes the story. |

**Replace outright:** the syringe (Grade 5's experiment, and set-up 3 shows the empty space far better); the two-gas box (a flat box, and it shows an average without letting anyone find one); the ice calorimeter (a sum in disguise). **Rebuild around the same physics:** specks and thermometer. **Drop:** Avogadro's number, glycerol, emissivity, the heating curve in kJ/mol, bulk modulus.

**Build order I would choose:** penguins → balloon (with the atom window) → race → thermometer (reuses the window) → specks → drop.

## Sources
Argon's melting and boiling points, liquid density, heats: Wikipedia, "Argon". Solid argon 1.6239 g/cm³ at 83.8 K: NIST reprint srd.nist.gov/jpcrdreprint/1.555829.pdf (from a search summary; check the page). Melting of the 3D force model, 0.694: Schultz and Kofke 2018 (0.69455), and arXiv 2404.18590 for 500 atoms freezing late (both from search summaries). Balloons of helium, argon and carbon dioxide in liquid nitrogen: University of Iowa demonstration 4C30.30, which confirms shrinking, refilling and "some liquid … depending on the gas"; argon *freezing* follows from the temperatures, I found no page showing it. Brown's Sphinx: his 1828 paper, read directly. *E. coli* speed: BioNumbers 108082 and neighbours. Expansion: Engineering ToolBox, "Volumetric expansion coefficients". Syringe in Grade 5: NGSS 5-PS1-1 clarification. The rest are standard constants worked out by me.
