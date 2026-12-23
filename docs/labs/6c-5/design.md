# 6C-5 The Thermal Design Studio: design sheet for the rebuild (stage 1)

Lab `g6c-design-studio`, topic C5. Read from code and notes only; the old lab still has to be played once with `sheet.sh`.
**[S]** has a source (listed at the end). **[C]** worked out by me from sourced constants with a rough one-lump sum; the scientist's model replaces it. **[E]** estimate, to be settled.

## 1. What is weak in the old lab, from a student's chair

- **Nothing to build.** One handle (wall thickness); the rest is menus.
- **The end is told first.** The headline says how long the ice will last at 0 s. The redesign tab picks the repair itself and prints the gain. No predictions.
- **No design fails in a way worth talking about.** Thicker is always better, more ice is always better.
- **Two devices, neither the student's.** Nothing made in one tab is met again in the next.
- **Words for an engineer of 20:** U-values, W/m²K, k, R, even in tab names. **Cards lie over the box.**
- **Nobody needs it.** If the ice melts, the lemonade is warm.

## 2. The idea and the story

> **A good design controls how fast energy gets in or out, and only a fair test shows whether yours does.**

**The Box for the Long Road.** Some children live where no car can go. A health worker packs vaccine bottles in a cold box and walks; one in northern Ethiopia often walks more than six hours before she can start [S]. The bottles must not get warm. And, what almost nobody expects, **they must not freeze**; in real life the ice put in to protect them does this [S]. So the box can fail in two opposite ways, there are published tests to check against, and there is a reason to care. That is why I choose it over the picnic, a shelter or a cooker.

**One box, the student's own, travels through the lab:** (1) its wall is found, on a block of ice; (2) its job is found: how cold, how warm, how long; (3) it is cut, stacked, weighed and given a letter in coloured tape; (4) it is walked for 12 hours with thermometers inside; (5) it meets a rival on three roads; (6) it gets one repair and becomes box C, D, E …

**The shelf** stands at the back of the workshop with the same four boxes on every tab. Each has a **core** hanging from it (a palm-sized sample of its wall) and a paper tag: kilograms, coins, and hours, blank until that box has been tested. If a student opens tab 4, 5 or 6 first, two boxes tagged "borrowed" stand there.

**One place.** A repair workshop, 30 °C, with a **hot room** behind a big door at 43 °C, the temperature the World Health Organization (WHO) uses to test these boxes [S]. Pulling the door's bar is the release for tabs 1, 3 and 6.

## 3. The six set-ups

| # | Value | Tab name (gives nothing away) | Code · standard | Place |
|---|---|---|---|---|
| 1 | `materials` | A coat for the ice | C5.1 · MS-PS3-3 | Bench, then a dive into the wall |
| 2 | `define` | Which bottles go bad? | C5.2 · MS-ETS1-1 | Bench |
| 3 | `build` | Cut, stack, shut the lid | C5.3 · MS-PS3-3 | Machine, opened like a doll's house |
| 4 | `test` | Twelve hours on the road | C5.4 · MS-ETS1-3 | Machine in a landscape |
| 5 | `compare` | Two boxes, three roads | C5.5 · MS-ETS1-2 | Landscape table |
| 6 | `redesign` | One repair only | C5.6 · MS-ETS1-4 | Machine + thermal camera |

### Set-up 1 · A coat for the ice (C5.1)

| | |
|---|---|
| **Question** | If I wrap ice in a warm coat, will it melt sooner? |
| **Hands** | Two equal ice blocks; one stays bare. Close slabs round the other: **wool blanket, white foam, clear solid plastic (the foam's own plastic, without bubbles), cardboard, painted metal, shiny foil, a flat steel panel "with nothing inside"**. Pull the coat 1 to 4 cm thick. **Squash** the wool with a clamp; **prick** the panel with an awl (hiss). Pull the bar: both roll into the hot room. |
| **A different choice changes** | Wool, foam and card save the ice; painted metal melts it *faster* than no coat; squashed wool saves less; a pricked panel falls from best to worse than cardboard. |
| **They see** | Clear ice, 19 × 12 × 3.4 cm, each block draining into its own tall measuring glass: two blue columns that race. A corner of the coat is cut away so the ice stays in view. After the answer, pull the lens to the coat: we stand among wool fibres or inside foam bubbles as big as rooms, full of air that cannot get out. In solid plastic there is no room at all. |
| **Wrong idea** | "Coats make things warm, so the ice melts sooner." "Metal feels cold, so it keeps ice cold." |
| **How the stage overturns it** | The bare block loses most of its ice, the wrapped one little. Second blow: swap the ice for **cans of hot tea**, and the same coat keeps the tea hot. A coat does not warm or cool; it slows. |
| **Prediction** | "After 1½ hours, which ice will be bigger?" the bare one / the one in the coat / no real difference (within 5 in 100). Worked out from coat, thickness, squash and prick; painted metal makes "the bare one" right. With tea: "which is hotter?" |
| **Measured** | Water in each glass; ice left, out of 100. |
| **Graphs** | (a) Ice left against time, bare and wrapped. (b) The student's own strips: ice left after 1½ hours, one per coat tried. |
| **Found by trial 2 or 3** | Foam against solid plastic, fluffy against squashed wool: same stuff, less air. What works is **air that cannot move**, and best of all nothing at all. |
| **At 390 px** | Blocks one behind the other, glasses side by side in front, coats in one sliding row. The dive fills the stage. |
| **Model** | In: ice or tea, coat, thickness, squash, prick. Out: ice melted or tea temperature, every surface temperature. Law: energy flows faster through thin coats and through stuff that passes heat well; slow air and the glow from the walls act on the outside. Both thickness ends fit; "no coat" is the other block. |
| **Must reproduce** | Heat passed, W/(m·K): foam 0.030 to 0.038, solid polystyrene 0.14, sheep's wool 0.039, softwood 0.12, aluminium 237, still air 0.026 [S]; foam is 98 % air [S]; vacuum panel 0.006 to 0.008, pricked above 0.020 [S]. Hours to melt in dry 43 °C air, 2 cm coats [C]: bare 1.9, wool 7.2, foam 8.1, solid plastic 2.7, card 4.8, panel 37, pricked 14; painted metal (5 mm) 1.6; wool 4 cm 10.4, squashed to 1 cm 5.6. Ice left at 1½ h: bare 20, wool 79, solid plastic 45 [C]. Tea from 90 °C at 30 °C, 1½ h: bare 41 °C, 2 cm wool 71 °C [C]. |
| **Watch** | Foil alone does well (64 left [C]) by blocking the *glow*. True in dry air only, for dew spoils it: write "dry room" on the door. |

(6C-3 asks why metal *feels* cold. This is a different question.)

### Set-up 2 · Which bottles go bad? (C5.2)

| | |
|---|---|
| **Question** | How cold is cold enough, and can it be too cold? |
| **Hands** | A steel block has twelve holes, each at its own temperature: −15, −10, −5, 2, 5, 8, 15, 20, 25, 30, 37, 45 °C. The student has only **six bottles** and drops them where they want to know. Choose the vaccine: **needle kind** (hepatitis B) or **polio drops**. Turn the calendar, 1 to 28 days. Pull the cover down to start. Then lift each bottle, shake it, stand it down. |
| **A different choice changes** | The places decide what can be known. Needle kind, 1 day: only frozen ones are lost; 14 days: both ends. Polio drops: only warm ones, and far more of them. |
| **They see** | Glass bottles with rubber stoppers. Each wears the real heat sticker, a pale square in a purple ring that darkens with warmth and time. At the cold end the liquid turns solid white. The **shake test**, a real one [S]: a bottle that was frozen falls into flakes and clears; a good one stays milky. |
| **Wrong idea** | "The colder the better": peas, meat, ice cream. |
| **How the stage overturns it** | The bottle from −15 °C, which looked best kept, is full of flakes, and its heat sticker still looks perfect. One sensor cannot see both dangers. |
| **Prediction** | "Which of your six will be spoiled?" only the coldest / only the hottest / some at both ends / none. Worked out from places, vaccine and days. |
| **Measured** | Good or spoiled, bottle by bottle. |
| **Graphs** | (a) A tall thermometer with a peg per bottle: the safe band appears between pegs, only as narrow as the student's own tests. (b) Days until spoiled against temperature. |
| **Then, the brief** | Slide two clamps on a big thermometer to the limits *your* bottles support. The office's rule is stamped beneath: **never below 0 °C, never above 10 °C** (WHO's test limits [S]; the everyday rule is 2 to 8 °C [S]). Pick a road. The brief hangs on the shelf's edge, never over the stage: safe band, hours, "8 kg at most", coins. The student sorts its lines into wishes (criteria) and walls (constraints). |
| **Found by trial 2 or 3** | Put all six between −5 and 8 to narrow the band. Heat is a slow thief, frost a hammer: weeks or days against two hours. |
| **At 390 px** | The block stands upright like a thermometer, cold end down, six holes in view; it slides. |
| **Model** | In: places, vaccine, days. Out: darkness of the sticker (faster when warmer), frozen or not. At 1 day the needle kind is safe even at 45 °C. No hole between −5 and 2 °C: there freezing is a matter of luck. |
| **Must reproduce** | Sticker's end: needle kind (VVM30) 30 days at 37 °C, 193 at 25 °C; polio drops (VVM2) 2 days at 37 °C, 225 at 5 °C [S]. Between and beyond [C]: 45 °C 9.4 and 0.7 days; polio drops 10.4 days at 25 °C, 22 at 20 °C. Hepatitis B freezes at about −0.5 °C; similar vaccines take 110 to 130 min at −10 °C and stay liquid to about −2 °C before they snap to ice [S]. Shake test: 5 to 15 min [S]. Polio drops may travel with frozen packs [S]. |

### Set-up 3 · Cut, stack, shut the lid (C5.3)

| | |
|---|---|
| **Question** | The outside of my box cannot grow. How thick should its walls be? |
| **Hands** | The box, 32 × 32 × 36 cm outside, always, for it must sit in the carrying frame. Pull a wall inwards, 1 to 8 cm; choose its stuff from set-up 1. Drop real **ice-packs** (16.3 × 9.4 × 3.4 cm, 0.4 L [S]) round the bottle basket, one by one; what does not fit does not go in. Shut the lid; run tape along the seams, or not. Hang the box on the strap scale. Pull the bar. |
| **A different choice changes** | Thin walls: many packs, quick melt. Thick walls: few packs or none. Too many: the strap creaks, the needle stands in the red above 8 kg. |
| **They see** | The knife leaves foam crumbs. In the hot room the front wall turns to glass: ice cores shrink and rattle in their packs, an hour passes every second, a flag drops when the warmest bottle reaches 10 °C. |
| **Wrong idea** | "The thicker the wall, the longer it stays cold." |
| **How the stage overturns it** | At 8 cm the walls are superb and there is no room for one pack: the box fails in the first hour. The best is in the middle. |
| **Prediction** | "Same outside, as many packs as fit. Which wall keeps cold longest?" 2 / 4 / 6 / 8 cm / no real difference. Worked out from material and pack rule: "fill it" gives 4 cm, "only four packs" gives 6 cm. Then the student builds *their* box; the question returns only if material or rule changes. |
| **Measured** | Hours to 10 °C, kilograms, coins: written on the tag. |
| **Graphs** | (a) Hours against wall thickness, one dot per box built. (b) Hours against kilograms, with the brief's two lines from tab 2. |
| **Found by trial 2 or 3** | The cliff: from 4 to 5 cm of foam the box *loses* hours, because the second ring of packs no longer fits. |
| **At 390 px** | Box alone, open towards the student; wall, packs and lid as three steps under the thumb. Scale shown as its dial. |
| **Model** | In: material, thickness, packs, tape. Out: ice left, bottle temperatures, hours, mass, coins. Laws: energy gets in through six walls and the seams; ice stays at 0 °C while it melts. Fit is geometry. Zero packs must run and fail honestly. |
| **Must reproduce** | A real box: 24 × 24 × 30 cm, polyurethane 3.5 to 4 cm, four 0.4 L packs, 2.22 kg empty, 4.36 kg full, 11.50 dollars: 40 h with ice at 43 °C, 7 h 48 min with cool water, 15 h 52 min with warm water at −20 °C [S]. My rough sum gives 29 to 34 h with ice: come within 20 %, or say why not. WHO asks for 15 h (short range) or 30 h (long), at most 7.0 or 8.0 kg [S]. Our foam box, taped, filled [C]: 2 cm, 12 packs, 15 h; 3 cm, 12, 21 h; 4 cm, 12, 28 h, 8.0 kg; 5 cm, 6, 18 h; 6 cm, 6, 22 h; 8 cm, none, half an hour. Four packs only: 5, 9, 15 h at 2, 4, 6 cm [C]. |

### Set-up 4 · Twelve hours on the road (C5.4): the flagship

| | |
|---|---|
| **Question** | Which bottle is in danger first, and how would I know? |
| **Hands** | Take a box from the shelf. (1) **Rest the packs**: from the freezer at −20 °C, 0 to 120 minutes on the bench; shake one: a dull block, or a core that rattles in water. Or take **cool water** packs (5 °C). (2) **Place three thermometers**: against a pack, in the middle, under the lid. (3) Set the logger: every 10 minutes, hour, or 4 hours. (4) Pull the strap: the walk begins. (5) At three villages lift the lid; it stays open as long as it is held. |
| **A different choice changes** | No rest: the bottle against a pack freezes. Cool water: no frost, but too warm long before evening. A thermometer in the wrong place, or a reading every 4 hours, says "all well" over a ruined bottle. |
| **They see** | The box, cut in half, on its frame on a stony road; shadows swing as the sun crosses. One half as eyes see it, the other as the thermal camera sees it. |
| **Wrong idea** | "In the desert, heat is the danger." "More cold is safer." "One thermometer tells you how the box is doing." |
| **How the stage overturns it** | At 43 °C, under the sun, the first bottle lost is lost to **frost**, soon after leaving home. By the 4-hour reading everything looks fine again. |
| **Prediction** | "Before evening, which bottle is spoiled first, if any?" the one against the pack, by frost / the one under the lid, by warmth / the middle one / none. Worked out from box, rest, packs and hours. |
| **Measured** | Three temperatures, as often as chosen; at the end, the shake test. The logger's verdict and the bottles' truth stand side by side. |
| **Graphs** | (a) Temperature against time: only the student's own dots, with their two clamps as lines; the full curves appear after the shake test. (b) One dot per run: minutes rested across, coldest moment up. |
| **Found by trial 2 or 3** | A good rest saves the bottles and costs little time at the far end. A quick look under the lid costs almost nothing: the new air can melt less than 1 g of ice [C], for cold air lies in the box like water in a bowl. A long chat with the lid off does cost. |
| **At 390 px** | Camera half on top, eyes half below; the road is a strip behind; three thermometers are three numbers in one row. |
| **Model** | In: box, packs, rest, probe places, logger step, openings, sun. Out: three bottle temperatures, pack state, energy in by path. Laws: a −20 °C pack must take in energy to reach 0 °C and takes it from its neighbours; then it holds 0 °C until melted; then all warms. Bottles freeze when they stay below about −2 °C [E]. Rest 0 (hard frozen) and 120 min (partly melted) both make sense. |
| **Must reproduce** | Rest needed: at least 30 to 45 min in hot weather, 90 to 120 at 20 °C [S]. In a carrier at 35 °C, a bottle touching a −25 °C pack falls to about −11 °C within minutes and stays below 0 for about 3 h; one next to it, about −7 °C at 1 h (WHO Figure 3 [S]). In the middle, at 43 °C: with rested packs about 2 to 4 °C for a day, past 10 °C at about 35 h; with cool water past 20 °C at about 8 h (Figure 2 [S]). |
| **Say** | "Real vaccines are packed by trained health workers." No sick child, no needle, no named country. |

### Set-up 5 · Two boxes, three roads (C5.5)

| | |
|---|---|
| **Question** | Which is the better box? |
| **Hands** | A relief table, 1.6 m long, with three roads: **desert** (43 °C, sun, 12 h), **river forest** (32 °C, shade, 30 h), **mountain pass** (−10 °C, 10 h) [E]. Set two boxes from the shelf at the start of one road; give each its packs, rested ice or water at room temperature. Lift the gate. Then lay three pebbles on what matters to *this* walker, hours to spare, kilograms or coins, and hang the strap on the box you would send. |
| **A different choice changes** | Road and packs change the winner. So do the pebbles, once both have arrived. |
| **They see** | Two thumb-sized boxes walk side by side while day and night pass over the table. Where a box's first bottle is lost, it stops and plants a flag. Haze in the desert, mist on the river, snow on the pass. |
| **Wrong idea** | "There is one best design." "Insulation keeps things cold." |
| **How the stage overturns it** | In the desert both arrive, so the light, cheap one is the better choice. In the forest it fails at hour 24 and the heavy one wins. On the pass, ice freezes the bottles, while *the same walls* round plain warm water keep them well. |
| **Prediction** | "Which box keeps its bottles safe further along this road?" the first / the second / both arrive / neither arrives. Worked out from boxes, packs and road. |
| **Measured** | Hours safe, hours to spare, kilograms, coins. |
| **Graphs** | (a) Two bars along the road's own length, the village as a line. (b) Hours to spare against kilograms, all runs, a dot shape per road. |
| **Found by trial 2 or 3** | First throw out what breaks a rule, then weigh the wishes. The same two boxes change places when the road changes. |
| **At 390 px** | One road at a time, running up the screen, tags left and right; pebbles as a second step. |
| **Model** | Set-up 4's, twice, with outside temperature changing by the hour; solved at the gate, then played. Two equal boxes must tie. |
| **Must reproduce** | Foam, taped, 43 °C [C]: 4 cm with 10 packs 7.1 kg, 23 h; 7 cm with 4 packs 4.2 kg, 18 h. In the forest 32 and 24 h. On the pass, rested ice (a tenth melted) is frozen hard again after 8½ and 6½ h [C]. WHO advises water packs at about 18 °C, 24 at most, in freezing weather [S]. |

### Set-up 6 · One repair only (C5.6)

| | |
|---|---|
| **Question** | I have coins for one repair. Where should it go? |
| **Hands** | A box from the shelf stands in the hot room with its last result on the tag. Sweep the **thermal camera** round it, lid, walls, floor, and stick up to three paper arrows where cold leaks out. Make *one* repair: seal the seams, one more centimetre of wall, two more packs, a white cover, or nothing (repeat the test). Pull the bar: old and new run side by side. |
| **A different choice changes** | On a box with loose seams sealing gives hours and the thicker wall one hour. On a sealed thin box thicker walls win. Extra packs may not fit; then they stay in the hand. |
| **They see** | The hot room glows; the box is a little cooler than the room. Along its bottom seam runs a dark blue line: cold, heavy air pours out below while warm air slips in under the lid. Seal it and the line goes out, and now the *walls* are the coolest thing left. |
| **Wrong idea** | "To improve it, make everything thicker." "Change several things at once." |
| **How the stage overturns it** | One centimetre of foam gives about 1 hour before the seams are shut, and nearly 4 after. The same repair, a different worth. |
| **Prediction** | "Which one repair adds the most hours to *this* box?" seams / thicker wall / two packs / white cover / all about the same. Worked out from the box; a repair that cannot be fitted counts as nothing. |
| **Measured** | Hours before and after, coins spent. The new box takes the next letter. |
| **Graphs** | (a) A staircase: hours for A, B, C …, the repair named on each step, down as well as up. (b) Where the energy came in (seams, walls, sunny lid), before and after; shown only after the run. |
| **Found by trial 2 or 3** | The biggest leak moves. If a student changes two things, the lab lets them, then asks "which of the two did it?", and nobody can say. |
| **At 390 px** | The camera's screen is the stage and the thumb sweeps it; a small outline shows where we look. |
| **Model** | Set-up 3's, each energy path kept apart, true temperatures on the skin; arrows are judged against the coldest places. At 8 cm nothing can be added. |
| **Must reproduce [C]** | Borrowed box: foam 5 cm, 6 packs, loose seams, dark lid in sun, 9.4 h. Seams +6.5 h; one more centimetre +1.2; white cover +0.4; two packs +3.1 *if they fitted*. After the seams, one more centimetre +3.8. Skin in 43 °C air: 5 cm foam 41 °C, 2 cm foam 38, 2 cm metal about 25. The seams' share is [E], and all these move with it. |

## 4. The one picture

**Set-up 4, noon.** The box cut in half on the stony road. In the thermal half everything burns orange, sky, stones, strap, but for a blue-black heart behind five centimetres of foam. In the other half, plain daylight, one small glass bottle leans against an ice-pack, frozen solid. The thermometer on the strap: 43 °C. *The bottle that froze in the desert.* One hard sun, short shadows, a cool glow from the ice.
Runner-up: standing inside a foam bubble as big as a room.

## 5. Traps, named for these set-ups

| Lesson from the docs | Where it will bite here |
|---|---|
| **Answer given away** | 1: thermal view or lens before the answer. 2: a coloured band on the thermometer; stickers already dark. 3: ghost packs that show the best fit; hours not yet earned. 4: a probe below 0 before the walk. 5: flags left from the same boxes. 6: energy strips before the run. Also presets, first problem, headline. |
| **Shelf shows the answer while asking** (6C-1) | A box just like the one asked about hides its hours. "Predict again" never empties the shelf. |
| **It fires by itself** (6C-1) | Releases only: hot-room bar (1, 3, 6), cover (2), strap (4), gate (5). Test them in guided steps and in a paused lab. |
| **State between tabs** | Shelf, brief and letters must survive a new tab and a preset. A preset may add a "borrowed" box, never overwrite the student's. |
| **Evidence that does not test the claim** | 1: "air that cannot move" needs both pairs; until then the lab says "so far". 2: a sticker cannot show frost. 5: comparing walls needs the same packs. |
| **Readings from different conditions** | Hot-room hours and road hours never on one graph. |
| **"No difference" missing** | Equal boxes in 5; no bottle spoiled in 2; "nothing" as repair in 6. |
| **A result taken back** | 4: a bottle once frozen stays spoiled, though it reads 4 °C later. Keep its mark. |
| **Exaggeration not stated** | Size of the bubble (1), clock speed (all), boxes far too big for the hills (5): on the picture, also at 390 px. |
| **Words above the grade** | Keep: conductor, insulator, criteria, constraint, thermal energy. Out: U-value, conductivity, latent, "conditioned" (say "rested"), VVM (say "heat sticker"). |
| **Sums** | Readings, comparisons, graphs, choices. At most one energy sum, marked "Stretch". |
| **Gold rings** | Lens rim, bottle caps and buckles must not be gold. |
| **Thermal camera** | One fixed scale, −5 to 45 °C, in 4 and 6; colour, label and probe agree. |
| **Care** | A frozen vaccine no longer protects well; it is not a poison. True of the needle kind here, not of every vaccine. |

## 6. Where effort pays most

| Rank | Set-up | Why |
|---|---|---|
| 1 | 4 Road | The one picture, the best surprise, and *how you measure* decides what you believe. |
| 2 | 3 Build | The box itself; every later tab uses it. The cliff must feel real. |
| 3 | 6 Repair | Camera in the hand, engineering in its purest form; cheap once 3 exists. |
| 4 | 1 Coat | The most common wrong idea of the topic, and the dive. |
| 5 | 2 Bottles | Gives the brief its reason. Small to build. |
| 6 | 5 Roads | Beautiful, no new physics. Must not become a film: packs and pebbles are essential. |

**Build order:** 3 with the shelf → 4 → 6 → 1 → 2 → 5 (three road strips, if time runs short).
**Reuse after audit:** wall layers in a row, the ice account. **Drop:** hot-plate rig, design-space plot, automatic repair, decision card, cooker.

## 7. For the scientist to settle

1. **The seams.** I used 0.05 W/K taped, 0.30 loose. Set-up 6 stands on it. Cold air leaves only if there is a gap low down *and* one at the lid; a loose lid alone, on top, loses little. A rough chimney sum says 0.30 needs gaps of about 0.4 mm all round.
2. Why my sum gives 29 to 34 h for the real box published at 40, and 9 h for the warm-water test published at nearly 16.
3. How well a bottle is joined to pack, air and lid: fit to WHO's Figures 2 and 3. How long below −2 °C before it freezes.
4. Air and glow on the outside (I used 10 W/m²K for boxes; 4 plus the glow for the ice).
5. Packs that truly fit at each thickness: 12, 6, 0 were counted on paper.
6. Squashed wool: scaled from glass wool (6¼ inches pressed to 3½ falls from R-19 to R-13 [S]); no source for sheep's wool.
7. Masses (panel 200 kg/m³, shells, basket) and all coin prices; no design may win on everything.
8. The three roads: hours, temperatures, night, sun. Check that water packs pass the mountain and rested ice does not.
9. Sun on the lid: 600 W/m² on average, dark takes in 85 in 100, white 30 (tables: 80 to 90 and 25 to 40 [S]).
10. How much of a pack has melted after 45, 90, 120 minutes. My sum reaches 0 °C sooner than WHO's rule, which waits until the core moves.
11. Look of the sticker before its end; speed of settling flakes; size of foam bubbles and wool gaps.
12. A lid held open: how fast warm air gets in.
13. Painted metal melting ice *faster* than no coat (32 W against 27 W): a prediction hangs on it. Cardboard: I used 0.065; found 0.05 for paper, 0.05 to 0.12 for corrugated panels.

## 8. Decided by the lead (23 Dec 2026)

- **Title:** "The Thermal Design Studio — A Box for the Long Road". No topic text, catalogue line or guided step may still promise a cooker.
- **The word is "vaccine".** Keep to the engineering; say nothing on who should be vaccinated; keep the word in one place in the code.
- **Heat passed fast, once.** MS-PS3-3 speaks of making the transfer small *or* large: in set-up 4 the student has little time to rest the packs, so
  they choose what to lay them on: a folded blanket, the wooden bench, a thick metal plate, or a tub of water. The best conductor is now the friend.
- **Every box can fail**, and several quite different boxes pass.

## Sources

**Read directly.** WHO/PQS/E004/VC01.2, vaccine carriers (43 °C, +10 °C, −20 °C, 15 and 30 h, 7.0 and 8.0 kg, warm packs). WHO prequalified devices, entry E004-008 (the 40 h box). WHO/IVB/15.03, *How to use passive containers and coolant-packs*, 2015 (pack sizes; resting, Annex 3; Figures 2 and 3, read off by eye to about 1 °C and 1 h; 2 to 8 °C; frozen packs for polio drops; poor resting "a major cause of vaccine freezing"). WHO/PQS/E006/IN05.4 (heat stickers). WHO/IVB/06.10, *Temperature sensitivity of vaccines* (freezing; which sticker on which vaccine). PAHO *Immunization Newsletter*, April 2010 (shake test).
**From a search summary or a page read by a tool; check the page.** WHO E004/VC02 (must stay above 0 °C). Engineering ToolBox (foam, wool, softwood, air, sunlight absorbed). MakeItFrom (solid polystyrene). Wikipedia, "List of thermal conductivities", "Vacuum insulated panel"; a US patent (pricked panel). University of Salford repository (98 % air). Building-trade articles (pressed glass wool). Corrugated panels 0.05 to 0.12: a search summary only, page not identified, so treat as [E]. Global Citizen (the health worker in Amhara). The coat idea: Naylor and Keogh, *The Snowman's Overcoat*; I found classroom reports, no count of how many children hold it.
**A true ending to tell:** a real box, the Arktek, has a vacuum wall and keeps vaccine cold for 35 days on one load of ice; it weighs 22 kg empty (WHO entry E004-041, UNICEF catalogue; search summary).
