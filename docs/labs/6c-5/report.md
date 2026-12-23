# 6C-5 models: the scientist's report

`models.js` (one global, `G6C5`; loads in a bare VM, also `require`-able) and `models.test.mjs` (`node models.test.mjs`: 137 checks, all pass, about 15 s).
Source marks: **[O]** I opened the document and read the number; **[O*]** the page was opened by a reading tool and I saw its answer, not the page; **[Q]** only a search summary; **[H]** handbook value from memory; **[E]** estimate; **[F]** fitted. In `models.js`, [O] covers [O] and [O*].

## 0. Changes the design sheet needs

1. **Painted metal does not melt ice faster.** The sign hangs on how well the sheet touches the ice: pressed tight, 3 in 100 less ice left than bare; with a film of half a millimetre, 6 more; loose, 14 more. Too doubtful to teach. The honest lesson is stronger: *a metal coat is no coat at all*. Answer: "no real difference". Use one thin sheet (1 mm); a thick plate brings its own stored warmth. Widen "no real difference" to **8 in 100** (tea: 4 °C).
2. **Squashed wool is not worse stuff.** Per centimetre it is slightly *better* [O*]. It saves less because the coat is *thinner*. Never say "less air, so it insulates worse". The pair that proves "air that cannot move" is foam against solid plastic.
3. **The pass must be colder and longer.** At −10 °C rested ice needs 26 to 28 h to freeze hard again, not 6½ to 8½. Make it **−20 °C and 24 h**: every taped foam box with rested ice then fails, at hour 3 to 22.
4. **Use fridge-cold water (5 °C) on the pass, not room-temperature water.** Water at 18 °C starts above the brief's own +10 °C limit. Cool water keeps every taped foam box with 4 or more packs and walls of 4 cm or more safe for all 24 h (3 cm with 4 packs fails at hour 23, thin card boxes earlier).
5. **The seams.** 0.30 W/K needs a gap of **3.4 mm**, not 0.4. The chimney sum left out rubbing inside a gap 8 cm deep; 0.4 mm gives 0.0005 W/K. "Loose" is now a 2 mm gap ("a coin fits in"), "taped" 0.2 mm.
6. **Give the box a plug lid and make it 32 × 32 × 32 cm.** With lid and walls alike in a 36 cm box, 11 cm of warm air lies over the packs and costs 6 to 11 hours. Listed carriers have a thick lid reaching down to the packs. In the model the hollow is always 17 cm high; the lid takes the rest (11 cm at a 4 cm wall).
7. **The published tests end at different temperatures.** Cool water ends at **+20 °C**, warm water at **0 °C**, only ice at +10 °C [O]. That was a large part of the gap you found.
8. **"The middle one" can never be spoiled first.** Ask instead: *spoiled by frost / by warmth / one of each / none*. All four can be right.
9. **Hours are longer than your sums:** 42.7 h, not 28, for 4 cm and 12 packs. In the desert every taped foam box with 4 or more packs and walls of 3 cm or more arrives. Let students build for the **30 h forest**.
10. **"8 cm: no pack fits" is true only while the basket hangs in the middle.** Say so on the stage, or a sharp student will push it into a corner and fit two.
11. **Thermal camera:** the scale −5 to 45 °C is too short for a dark lid in the sun (82 °C under the lamp, about 90 on the road). Use −5 to 95, or grey out "hotter than the scale".
12. **Resting:** let the slider run 0 to 30 minutes with a default of 5. See set-up 4.

**Your claims, checked**

| Claim | Verdict |
|---|---|
| Cliff between 4 and 5 cm | True: 42.7 to 26.5 h. The count changes at 33, 43, 50, 67 and 77 mm |
| 8 cm fails within the hour | True: 25 minutes |
| A repair's worth changes once seams are shut | True, more mildly: one more centimetre +2.9 h before, +4.5 h after; sealing +5.3 h |
| Two boxes change places | True for *which you would send*. True for hours only with a pair chosen for it (set-up 5) |
| Frost first in the desert | True: 16 minutes in the 5 cm box |
| No box wins on everything | True: 27 of the boxes tried pass the forest under 8 kg; longest, lightest and cheapest are three different boxes |
| Every box can fail | True: all 27 fail the desert with cool water. Hard-frozen packs spoil a bottle in 24; the other three are panel boxes with only two packs |

## 1. `materials`

| Constant | Value | Source |
|---|---|---|
| Melting ice 333.55 kJ/kg | | [O] Wikipedia |
| Sheep's wool | 0.05916 − 0.0009406ρ + 0.00000856ρ² W/(m·K), ρ from 20 to 60 kg/m³ | [O*] *Materials* 2024, 17, 3339 |
| White foam | 0.034 at 10 °C | [O*] 0.030 to 0.033 in tables; [Q] 0.037 for light foam |
| Warmer foam, wool, card pass 0.4 % more per °C | | [Q] |
| Solid polystyrene 0.14 | 0.10 to 0.13 [O*] | your 0.14 |
| Cardboard 0.065 | panels 0.05 to 0.12 | [Q] Čekon 2017 |
| Vacuum panel 0.0075 with edges; pricked max(0.026, 3.8 t) + 0.9 t (0.094 at 2 cm): ours is hollow steel, so the air in it turns round | middle 0.0034 to 0.006; the pricked 0.0228 and 0.0230 of the source are for panels with a powder core, not for a hollow one | edges [Q]; rest [O] *Energies* 2015, 8, 2528 |
| Glow: foil 0.04, ice 0.966, paint 0.92 to 0.96, paper 0.93 | | [O*] Engineering ToolBox |
| Slow air on an upright face | 1.42 (ΔT/L)^¼ | [H] |
| Film between coat and ice 65 W/m²K | | [E], decides the metal case |

**Ice left after 1½ h in 43 °C, out of 100** (2 cm coats; hours to melt in brackets): bare 36 (2.8), panel 96 (72), pricked 73, foam 88 (18), wool 85 (14), card 79 (10), foil 66 (5.9), solid plastic 60 (5.7), metal 43 (3.3). Wool 4 cm 90; squashed to 1.3 cm 84. Bare melts more slowly than in your sum because the block shrinks. Tea from 90 °C: bare 44 °C, 2 cm wool 74 °C.

**Foil** does well for its weight, by stopping the glow. True only in a really dry room: at 43 °C dew forms on ice above about 7 % humidity. Keep "dry room" on the door.
**A pricked panel** falls below cardboard (73 against 79): nothing in it holds the air still. Corrected after critic round 4.
**Lens sizes.** Foam bubbles 0.06 to 0.2 mm [Q]. Wool fibres 22 to 35 µm [Q], which at 20 kg/m³ leaves gaps of about 0.2 mm [E].
**Sliders.** 1 to 4 cm (default 2); squash 1 to 3 times; 90 minutes. Metal and foil ignore the thickness slider. Clearest surprise: 2 cm wool.

## 2. `define`

Sticker: needle kind 30 days at 37 °C, 193 at 25; polio drops 2 at 37, 225 at 5 [O] WHO/PQS/E006/IN05.4. Between and beyond, the Arrhenius law through those points: 45 °C gives 9.4 and 0.7 days, 20 °C gives 21.6 for polio drops. Your numbers are confirmed. Even darkening is [E].

**Frost.** Similar vaccines freeze in 110 to 130 min at −10 °C and cool to −1.6 to −2.6 °C before they snap to ice [O] WHO/IVB/06.10. Hepatitis B did not freeze at −4 °C or warmer, but froze within an hour at −6 °C when shaken [Q]. My rule: ice forms when (degrees below −2) × hours reaches 2 [E]. The −5 °C hole is the least certain; after a day I expect ice.
All four answers can be right. One day at 45 °C does not spoil the needle kind.
**Shake test.** A clear layer grows with a 4-minute time constant if frozen, 120 if not [E]; the real test takes 5 to 15 minutes (your source).

## 3. `packing`, `seams`, `box`

**Packing.** Packs stand upright on the floor, one layer; the 10 × 10 cm basket hangs in the middle. Ring 1 hugs the walls, ring 2 stands inside it. At 1 to 8 cm: **18, 14, 14, 12, 6, 6, 4, 0**. `slots` gives each place (`x`, `y` in metres from the middle, `turn`, `ring`, `side`); `clash` says why a pack does not fit.
A 0.4 L pack holds **354 g of water, not 400**, in a 78 g shell [O] WHO entry E005-005.

**What the box model holds.** Lid, floor and sides, each in layers; two rings of packs, each cut in four; low and high air; bottles as an outer part, a middle and a top; one small bottle leaning on a pack. Each energy path is kept apart and adds up to rounding error.

**Closing the gap you found.** No fudge factor was needed for the ice test. Three facts did it:
- *Shape.* The 40 h box is 30 cm tall outside but its hollow is only 16.5 cm [O]. Lid and floor together are 13.5 cm thick, not 7.5.
- *End points* (change 7), and the test starts with a box warmed to 43 °C.
- *Freezing helps.* In the −20 °C test the water starts to freeze and gives out heat, which holds it near 0 °C.

One number was fitted, on the 40 h test alone: polyurethane at 0.0222 W/(m·K). A laboratory value for fresh foam is about 0.0216 [Q, my conversion].

| Check | Model | Published |
|---|---|---|
| 40 h box, ice [F] | 40.05 h | 40 h 02 [O] |
| Same box, warm water at −20 °C | 18.1 h | 15 h 52 [O] |
| Same box, cool water | 10.1 h | 7 h 48 [O] |
| Seven other listed boxes, ice, model ÷ published | 0.88 to 1.22, mean 1.08 | [O] |
| All eight, warm water / cool water | mean 1.24 / 1.32 | [O] |
| Figure 3, touching bottle, coldest [F] | −11.9 °C | −11.3 [O] |
| Figure 3, bottle next to the pack, coldest [F] | −6.7 °C | −7.0 |
| Figure 3, back above 0 °C | 3.3 h | 3.35 h |
| Figure 2, middle, rested packs, 5 to 20 h | 0.9 °C | 3.0 to 3.4 |

I digitised the figures from the drawing itself, not by eye. **Not closed:** cool and warm water last a quarter too long, and the middle bottle runs about 2 °C too cold while there is ice. I tried 350 other ways of joining up the inside; none cured the first. So hours with *water* packs are probably 20 to 30 % too long; hours with *ice* are good to about 20 %.

**Seams** (still air, hollow at 6 °C, room at 43 °C)

| Gap, mm | 0.2 | 0.4 | 1 | 2 | 3 |
|---|---|---|---|---|---|
| Leak, W/K | 0.00006 | 0.0005 | 0.008 | 0.064 | 0.21 |

Twice the gap leaks eight times as much. Below 1 mm a seam hardly matters; at 3 mm the bottles under the lid are lost within the first hours. Walking adds a little wind pressure [E]. Damp air also brings the heat of its dew, which matters in the forest.

**Results, hot room, foam, taped, filled, rested ice**

| Wall, cm | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Packs | 18 | 14 | 14 | 12 | 6 | 6 | 4 | 0 |
| Hours | 23.3 | 28.4 | 38.6 | **42.7** | 26.5 | 32.2 | 26.5 | 0.4 |
| kg | 10.5 | 8.8 | 8.8 | 7.9 | 5.3 | 5.3 | 4.5 | 2.8 |

Four packs only: 8.8, 14.9, 22.1 h at 2, 4, 6 cm.
**Which wall?** "Fill it": 4. "Four packs": 6. "Four packs, small 8 cm basket": **8**. Panel, four packs, 8 kg at most: 2. No packs: no difference. The small basket is a real choice (fewer bottles) and gives option 8 its chance; add it.
"Hours" means the warmest bottle has been above 10 °C for a whole hour; the time given is when it crossed. This stops the first minutes in a warm box from counting as failure.

**Mass** [E]: plastic skins 1.4 and 0.9 kg/m². The 4 cm box with 12 packs weighs 7.92 kg, so it passes by a hair; if the lab's numbers change, check it again. **Coins** [E], made up: foam 0.8 a litre, wool 1.0, card 0.4, panel 5, solid plastic 2; one a pack; skin 8, tape 2, white lid 1. **Offer foam, wool, card, solid plastic and panel as walls, not metal or foil:** the box model has not been checked for thin sheets.

## 4. The road and `rest`

**Desert** 28 to 43 °C, sun to 950 W/m², 12 h; **forest** 24 to 32 °C, 85 % humidity, 30 h; **pass** −22 to −18 °C, 24 h. All [E].

**Hard-frozen packs, 5 cm box, desert:** the bottle on the pack is ice after 16 minutes. A logger set to 4 hours reads 5, 0.5, 0.7, 0.6 °C: all well. This works in the 5 and 7 cm boxes and in 3 cm with 8 packs. In the 4 cm box with 12 packs the bottle still reads −3.6 °C at 4 h, so use the **5 cm box** as default.
**Rested:** no frost, no warmth. **Cool water:** too warm after 2.3 h. **Thin box, 4 hard-frozen packs:** one of each.
**Lid.** A 20-second look melts 0.7 g and costs half a minute. An hour with the lid off costs 88 g and 1 h, but the bottles under the lid reach 15 °C.

### What the packs lie on

30 °C room, 0.4 L packs from −20 °C, four to a plate or tub.

| Laid on | First melting | Core rattles (15 % melted) | All water |
|---|---|---|---|
| folded blanket | 24 min | 60 min | over 4 h |
| wooden bench | 18 min | 49 min | over 4 h |
| metal plate, aluminium 40 × 30 × 1 cm, 3.2 kg | 7 min | 25 min | 157 min |
| tub, 10 L at 30 °C, stirred now and then | 1¼ min | 3 min | 23 min |

**Checks.** One number fitted: cold air lying round the packs cuts slow air to 0.40 of its usual heat [F], on PATH's 2019 test (0.6 L packs, −25 °C, about 21.5 °C room, on cardboard: about 39 min to first melting [O]; model 38). Then, untouched, the core rattles after 80 to 95 min at 20 °C (WHO: 90 to 120 [O]) and 31 to 42 min at 35 to 43 °C (WHO: 30 to 45 [O]).

**Metal is not "hardly better".** It is about twice as fast as wood, and the difference is honest:
- *It needs mass.* A 1 mm sheet cools at once and the rattle still takes 35 min; 1 cm is right; 2 cm gives 21. After 10 minutes the plate itself is at 15 °C.
- *It needs contact.* With a 1 mm air gap in place of 0.4, the rattle comes at 34 min in place of 25.
- *Blanket against wood is a small difference* (a fifth). Do not hang a question on it alone.
- **Water beats all**, for it touches every side. It is also the trap: after 10 minutes 61 % has melted and the 4 cm box drops from 53 to 23 h; after 25 minutes the vaccine is lost to warmth.

**The clear, honest difference is at 5 minutes.** 4 cm box, 12 packs, then the desert: blanket *frost*, wood *frost*, metal *safe*, tub *safe*. This result stays the same under five different frost rules. At 10 minutes only the blanket fails, and that does depend on the rule. From 20 minutes blanket, wood and metal are all safe.
**Say on the stage:** "In our model this is enough. Real health workers wait until the core rattles, to be sure." On metal after 5 minutes the bottle still touches −3.4 °C: below the brief's 0 °C line, though it does not turn to ice. Show both facts.

**Your point 10.** On wood at 30 °C, 13, 34 and 48 % has melted after 45, 90 and 120 minutes; at 20 °C, 4, 17 and 25 %. A pack reaches 0 °C well before its core moves; WHO's rule waits for the core.

## 5. Two boxes, three roads

Default pair, same walls: 4 cm with 4 packs (4.5 kg, 33 coins) and with 10 (7.1 kg, 39 coins, white lid). Desert: both arrive, so the light one wins. Forest: the light one fails at hour 24. Pass with rested ice: frost at 10.6 and 19.5 h, neither arrives. Pass with cool water: both.
A pair that truly swaps in *hours*: 3 cm, 10 packs, loose seams, white lid against 4 cm, 4 packs, taped, dark lid. Desert 19 and 15 h; forest 18 and 24 h. Sun on a dark lid decides the first, damp air through a gap the second.
Equal boxes tie (within half an hour).

## 6. One repair

Default: foam 5 cm, 6 packs, loose seams, dark lid, lamp 600 W/m²: 17.4 h. Seams +5.3, one more centimetre +2.9, white cover +1.3, two packs do not fit. After sealing: one more centimetre +4.5, white +2.2.
Every answer can be right: *seams* (default); *wall* (same box, taped); *packs* (4 cm, 8 packs, taped); *white* (6 cm, taped); *same* (8 cm). An extra centimetre that would push packs out counts as "does not fit".
Skins in the 43 °C room: 5 cm foam 41.5 °C, 2 cm 39.7, line along a loose seam 26, along a taped one 43. The seam line is [E].
Energy in, default box, first 12 h: sides 46 %, seams 21, floor 13, sun 11, lid 9.

## 7. What is only an estimate, and how far off

| Estimate | Could be off by |
|---|---|
| Loose gap, 2 mm | the largest doubt. 1.5 mm: 20.0 h; 2.5 mm: 14.5 h; 3 mm: 1.2 h |
| Hours with ice | 20 %; with water packs 20 to 30 % too long |
| Frost rule | first frost between 9 and 37 minutes; who freezes first does not change |
| Coldest touching bottle | 2 °C |
| Middle bottle on rested ice | about 2 °C too cold |
| Dark lid in the sun | perhaps 10 °C too hot: the cold of the open sky is left out |
| Resting times | a quarter; metal hangs on contact |
| Coins, bottles' mass, roads | free choices |

Left out: the walker's shaking, sun on the sides, water that cools below 0 °C before it freezes.

## 8. Guide to the functions

Lengths in metres, temperatures in °C, `hours` in hours. Full input lists stand above each function.

| Function | In | Out |
|---|---|---|
| `materials.run(o)` | `coat` (`'none'`, `'wool'`, `'foam'`, `'plastic'`, `'card'`, `'metal'`, `'foil'`, `'panel'`), `thick`, `squash`, `prick`, `tea`, `minutes` | `left` (0 to 1), `water` (mL), `teaT`, `skin`, `layers`, `rows` each minute |
| `materials.race(o)` | the same | `bare`, `coat`, `gap`, `answer`: `'coat'`, `'bare'`, `'same'` |
| `define.tray(o)` | `kind` (`'needle'`, `'polio'`), six `places`, `days` | `bottles`, `answer`: `'cold'`, `'hot'`, `'both'`, `'none'`; `band` |
| `define.daysTo(kind, T)`, `clearAt(frozen, min)` | | days to the sticker's end; clear share |
| `packing.slots(t, {basket})`, `most`, `clash(list, t)` | wall | places in filling order; how many; reason or `null` |
| `seams.flow(gap, deep, long, high, Tin, Tout, wind)` | | `litres` per s, `watt`, `perK` |
| `box.run(o)` | `stuff`, `wall`, `packs`, `basket`, `seam` (`'taped'`, `'loose'` or metres), `lid`, `state`, `out`, `sun` (numbers or functions of hours), `rh`, `wind`, `hours`, `open: [{at, sec}]`, `stop`, `rows: false` | `rows` (three bottles, air, packs, skins, inner faces), `bottles`, `hours`, `firstFrost`, `path` (J), `kg`, `coins`, `at` (pack places) |
| `box.parts(o)` | the same | mass, coins, fit, without running |
| `rest.run(o)` | `pack`, `on` (`'blanket'`, `'wood'`, `'metal'`, `'tub'`), `room`, `minutes`, `packs`, `rh` | `face` (below), `back` (top), `mean`, `melted`, `rattles`, `base` (what it lies on), `rows`, `start` |
| `rest.times(o)` | the same | minutes to `firstMelt`, `rattle`, `gone` |
| `roads.walk(o, road)` | box, `'desert'`, `'forest'`, `'pass'` | `box.run` plus `safe`, `why`, `spare`, `arrives` |
| `predict.wall`, `first`, `compare`, `repair` | see comments | `answer` and the runs behind it |
| `predict.logger(run, place, step)` | `'touch'`, `'middle'`, `'lid'`; hours | the student's dots and the logger's verdict |

**From resting to the box:** `box.run({ ..., state: { layers: rest.run({ on: 'metal', minutes: 5 }).start } })`. Other states: `'frozen'`, `'cool'`, `'warm'`, `{ melted: 0.15 }`. For the hot room spread `roads.HOT` into the settings.

**Speed.** 60 h of a 12-pack box with its time line: 9 to 13 ms here; without the time line and stopped at 12 °C, 6 to 8; a 12 h road, 2 to 4. Halving the step changes hours by less than 0.03. Not measured on a phone. A road-by-road comparison or a repair needs 2 to 5 runs.

**Sliders.** Wall 1 to 8 cm in half centimetres (default 5); rest 0 to 30 min (default 5); lid open 0 to 60 min; logger 10 min, 1 h, 4 h. All ends run and make sense.

## Sources

**Opened [O].** WHO/PQS/E004/VC01-VP.2 (test protocol). WHO prequalified devices, E004 list (E004-008, -020, -021, -029, -040, -043, -053, -054) and E005 list. WHO/IVB/15.03 (Table 1, Figures 2 and 3, Annex 3). WHO/PQS/E006/IN05.4. WHO/IVB/06.10, section 5.2. PATH, *Study of separation distance during ice-pack conditioning*, 2019. *Energies* 2015, 8, 2528 (panels). Wikipedia, "Enthalpy of fusion".
**Through a reading tool [O*].** *Materials* 2024, 17, 3339 (wool). Engineering ToolBox (conductivity, glow, sunlight taken in: white paint 0.25 to 0.40, matt black 0.95; I use 0.30 and 0.85). Wikipedia, "List of thermal conductivities".
**Search summary only [Q].** Oak Ridge report on cyclopentane foam; *Human Vaccines* 2009 (hepatitis B at −4 and −6 °C); Čekon 2017 (cardboard); an Australian foam data table (change with warmth); Techniques de l'Ingénieur (bubble size); a Lithuanian wool study (fibres).
