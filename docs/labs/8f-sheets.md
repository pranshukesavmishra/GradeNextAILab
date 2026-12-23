# Grade 8 · Unit F — design sheets (the teacher's file)

One sheet per lab, written before code. Subtopics: `grade8.ts`, Unit F. Build notes, scores and bugs go in `8f.md`.
"Checked" means the teacher ran it on the published sequence or data set on 23 December 2026; everything else is for the
scientist to confirm.

**The limit of the standards.** MS-LS3-1 does not test how a protein is made step by step, or the names of kinds of
mutation. MS-LS4-1 does not test names of species or of eras. So we show these things, but no headline, prediction or
problem *needs* them. "Silent, missense, nonsense, frameshift, codon, mRNA, allele, enhancer" live behind "Go deeper" only.

**Words used all through 8F-1.** *Letter* = one chemical step of DNA (A, C, G or T). *Working copy* = the copy of the gene
the cell reads. *Builder* = the machine that reads it (ribosome). *Bead* = one amino acid, the small part a protein chain is
made of. *Haemoglobin* = the red protein that carries oxygen in blood. *Mutation* = a change in the letters of DNA.
*Usual* = the most common version; never "normal", "healthy gene" or "wrong letter" about a person.

---

# 8F-1 · The Mutation Lab — `g8f-mutations` (F1.1–F1.5)

One story: one letter → one chain → one blood sample → a whole genome → a plate of bacteria → a family. The first three
set-ups use one real gene, the haemoglobin beta gene (HBB, 444 letters that spell 147 beads and a stop). **Checked** on the
reference sequence NM_000518.5: 1,332 different one-letter swaps are possible; 325 leave the chain the same (24 %), 957
change one bead (72 %), 34 stop it early (2.6 %, not the 4 % of our old plan), 9 spoil the start, 7 spoil the stop.

| Set-up | A student asks | They do | They see | Wrong idea caught | Picture |
|---|---|---|---|---|---|
| change · F1.1 · particle | What does one wrong letter actually do? | walk the ring along the gene, swap, drop or add a letter, start the builder | the bead chain is built at its true speed, comes out different, folds or fails | "Any change ruins it"; "it changes a trait directly" | the builder cut open, a two-coloured chain pouring out |
| outcomes · F1.2 · bench + particle | Is a mutation good or bad? | load two blood samples, drain the oxygen, add malaria | cells bend into hooks and jam; or parasites fail to grow in them | "Mutations are bad" | round cells turning to sickles beside cells that do not |
| neutral · F1.3 · machine + landscape | If I carry mutations, why am I fine? | aim at one bead of the folded protein and try to break it; then let 70 pins fall on a whole genome | most hits do nothing, a few near the iron wreck it; nearly all pins miss every gene | "A mutation always shows"; "only unlucky people have them" | 70 pins on 3,100 km of letters |
| source · F1.4 · bench | Do germs change *because* of the medicine? | press a velvet stamp on a plate of bacteria, print it on drug plates, then pick from the first plate | the same spots on every plate; a cell that never met the drug already resists it | "They mutate because they need to" | three plates laid over one another, spots on spots |
| trace · F1.5 · bench | Why can my friend drink milk and I can't? | test a family's breath, pull their DNA side by side, find the one letter that fits | columns fall away person by person; the letter left is outside the gene | "The change must be inside the gene" | twelve strands lined up, one column in step with the breath meters |

## 8F-1 a · `change` (F1.1) — "What does one wrong letter actually do?"
**Hands.** The student slides the gold ring along the gene and the camera walks with it, letters passing at arm's length.
They pull a letter out and snap another in, take 1, 2 or 3 letters out, or push one in. Then "Start the builder".
**Seen.** 0–2 s: the two DNA strands part and the working copy lifts off with the student's edit in it. 2–28 s: the copy runs
through the builder, three letters a click, one bead a click. This is the **true speed**: about 5.6 beads a second, so a whole
haemoglobin chain in about 26 s — say so on the stage ("your body does this in real time"). A ghost row of the usual beads
lies beside the new chain; beads that differ take a second colour. 28–33 s: the chain leaves the builder and folds to its real
shape around the iron-holding ring — or, if it is short or scrambled, stays a loose thread and the cell's shredder takes it.
**Place, scale.** Particle; 1 cm on the stage = 1 nm. DNA 2 nm wide, 0.34 nm a letter (the gene is 1.5 m long on the stage);
builder about 28 nm, **cut open** with `K.cut` so the 10 nm tunnel and the 30-odd beads inside it are seen; letters are flat
plates of four shapes with the letter engraved; the final fold uses the real atom positions of chain B in 2HHB. "Magnified 10
million times" stays on the picture.
**Why, not only that.** A three-letter frame clicks along the copy. Swap a letter: one frame reads differently. Remove one:
every frame after it slips, and the student sees the frame edges cut through the old words. Remove three: the frame slips and
falls back into step.
**Wrong idea.** "Any change ruins the protein"; "a letter is a trait". **Honest surprise.** Taking out **three** letters does
less harm than taking out **one**. **One picture.** The builder cut open, the chain pouring out in the usual colour and then,
from one click on, in the other.
**Predict.** "You will *swap letter 20, A for T*. The usual chain has 147 beads. What comes out?" · *The same chain* · *One
bead changed* · *All beads after that point change* · *The chain stops early* (and, only for letters 1–3, *No chain at all*).
Rule: translate both and compare — same string → same; a ±1 or ±2 letter edit → all after; a new stop word from a swap →
stops early; else one bead. A slip nearly always ends early as well; it counts as "all after" and the why says both. In the
stop word (442–444) the chain runs on to 168 beads, so there the options are *The same chain* / *A longer chain*. Why, by
case: "Three letters name one bead, and several words name the same bead, so …". Before the answer the new copy is never shown
translated, the bead counter reads 0 and no bead names appear ahead of the builder.
**Controls.** Letter 1–444 (**gold ring** on the strand) · Edit: swap / take out / put in · New letter A C G T · How many
out: 1, 2, 3 · Speed: true, ×3, one click at a time · Usual chain beside it: on/off. *Failure end:* letters 1–3, and one
letter out near the start.
**Try this.** "Letter 20: A to T" (one bead — the sickle change) · "Letter 9: T to C" (same chain; many healthy people carry
it) · "Letter 118: C to T" (stops after 39 beads) · "Take out letter 20" (6 right, 12 wrong, then stop: 18 beads) · "Take out
letters 19 to 21" (146 beads). **All five checked.**
**Guided step.** Ask: "Take out letter 20, then instead take out letters 19, 20 and 21. Which loses more of the chain?"
Reveal: "One letter out. The builder reads in threes, so one missing letter shifts every word after it and the chain ends at
bead 18. With three out the chain loses one bead and keeps step: 146."
**Problem.** "The counter shows the chain stopped at 39 beads instead of 147. About what part of the chain was built?"
39/147 ≈ 27 %, about a quarter.
**Simplified, say so.** The gene in the cell has two gaps (about 1,600 letters in all); we join the 444 that spell the chain.
The start bead is later clipped off, which is why books call the sickle bead number 6 and we count 7. The copy uses U for T.
A copy that stops early is usually destroyed, so little of the short chain is ever made. A lost start can sometimes begin
further on. A few "same chain" letters can still upset how the gaps are cut out.

## 8F-1 b · `outcomes` (F1.2) — "Is a mutation good or bad?"
**Hands.** Two glass channels under one microscope. The student picks a tube for each from a rack of four, clips it in, and
turns the **gas valve** that swaps oxygen for nitrogen. Then a second test on the same blood: a drop of malaria parasites, and
four days.
**The four tubes** (every person has two copies of the gene): *A + A*, the usual letter twice · *A + T*, one copy with the
sickle letter · *T + T*, two copies · *C + C*, **the same letter 20 changed to C instead of T** — a real version first found in
Makassar, Indonesia, with no known harm. One letter, three fates: that is the heart of the set-up.
**Seen.** *Flow test* (15–25 s): about 150 cells a channel, real discs 8 µm across, stream through a 6 µm neck. As the gauge
falls from 13 % (lung) past 5 % (resting tissue) to 2 % (hard-working muscle), T + T cells stiffen, stretch into hooks and
jam; turn the oxygen back up and most let go. A + T cells hold their shape until far lower. A + A and C + C never change. A
lens tile opens one cell: haemoglobins loose, or stuck end to end in long stiff ropes — the changed bead is the sticky patch.
*Malaria test* (15 s = 4 days): parasites of 1–2 µm enter, grow, burst; the counter shows infected cells per 1,000. At low
oxygen they stall in A + T cells.
**Place.** Bench: microscope with a real gas-mix chamber, valve, oxygen gauge, two channels; the view through the eyepiece
fills the stage (particle), the hand-sized chamber stays in the corner. "×1,500" on the picture.
**Wrong idea.** "Mutations are bad." **Honest surprise.** The one letter that jams blood also blocks a killer: one copy cut
severe malaria by almost 90 % among children in Kenya (Williams 2005). Whether it helps depends on *how many copies* and *where
you live*, not on the letter. **One picture.** Two channels at 3 % oxygen: one all hooks and stopped, one streaming.
**Predict.** Flow: "Channel 1 is *T + T*, channel 2 is *A + T*. Oxygen will fall from 13 % to *4 %*. Where will cells jam?" ·
*1* · *2* · *both* · *neither*. Malaria: "After 4 days at *3 %* oxygen, which blood holds fewer parasites?" · *1* · *2* ·
*about the same*. Rule: a channel counts as jammed when flow falls below half its start; "about the same" within 20 %. Why:
"Only the T version makes haemoglobin that sticks into ropes, and only once it has let go of its oxygen." Before the answer
the tubes carry only their letters — no "sickle", no colour code — and the lens tile is shut.
**Controls.** Tube 1 · Tube 2 · Oxygen 21–0 % (**gold ring** = the valve, notched "lung", "resting tissue", "working
muscle") · Test: flow / malaria · Parasites at the start 0–10 per 1,000 cells · Oxygen back on. *Failure end:* 0 %, where even
A + T cells bend.
**Try this.** "Two tubes in the lungs" (13 %: no difference) · "Two tubes in a working leg" · "The same letter, changed two
ways" (T + T against C + C) · "Malaria season" (A + A against A + T) · "A dry town with no malaria" (same tubes, no parasites:
the help is worth nothing).
**Guided step.** Ask: "A + T blood in a village with malaria, then in a city without it. Did the mutation change?" Reveal:
"No. The letter is the same; the place changed. Harmful, helpful or neither is a verdict about a change *in a place*."
**Problem.** "Read the counters: infected cells per 1,000 in A + A blood and in A + T blood after 4 days. How many times fewer
parasites in A + T?" (read two numbers, divide, round).
**Care.** Real people live with sickle cell disease: speak of blood and cells, never of deaths on the stage; one line in the
notes — "Medicines, transfusions and, since 2023, gene treatments help." **Simplified.** One neck stands for millions of
vessels; other haemoglobin versions are left out; T + T blood also slows the parasite, but the illness itself is severe.

## 8F-1 c · `neutral` (F1.3) — "If I carry mutations, why am I fine?"
**Two targets, one idea: where a change lands decides.** The tab opens on target 1.
**Target 1 · "Try to break it".** The folded haemoglobin stands on the bench as a turned model 40 cm across, like Perutz's
(real 2HHB atoms; four chains, four iron rings; one chain in full colour). The student turns it, puts the gold ring on **any
of its 146 beads**, picks the new letter and fires. The changed bead swells, shrinks or changes charge; neighbours are pushed;
the gauge "oxygen carried, % of usual" settles. On the outside: nothing. In the pocket that holds the iron: the ring tips out
and the red goes brown. The pin stays, on the model and on the 444-letter strand below — grey = as usual, amber = weaker,
red = fails. After five shots: "Fire 100 at random" (12 s).
**Target 2 · "A newborn".** The camera draws back: one letter becomes 1 mm and the whole genome becomes a strand **3,100 km**
long — as far as Los Angeles to Detroit — laid across a night landscape with 23 marks; the letters that spell proteins glow
gold, truly 1 to 2 % of it. A handful of pins falls: the new letters in one baby that neither parent has. The student clicks a
pin and dives from the sky to the letter. Almost always it is dark strand between genes. Haemoglobin's 444 letters are in
there: 44 cm in 3,100 km.
**Why.** Three sieves, met by hand in turn: most DNA spells no protein → a quarter of spelling changes name the same bead →
most beads sit where a small change does not matter.
**Wrong idea.** "A mutation always shows"; "mutants are rare". **Honest surprise.** You carry about 65 new ones yourself. And
it is *hard* to break haemoglobin on purpose unless you know where to aim. **One picture.** 65 pins across a continent of
letters, two of them near anything gold.
**Predict.** One shot: "Bead *122* sits *on the outside*. After the change, how much oxygen will the protein carry?" · *about
as before* · *clearly less* · *almost none*. Hundred: "100 copies of this gene, one random letter changed in each. In how many
is the **chain** exactly the same?" · *none* · *about 5* · *about 25* · *about 75*. Newborn: "This baby has *70* new letters.
How many land where letters spell a protein?" · *none to 3* · *about 10* · *about half* · *nearly all*. Rule: from the drawn
sample, nearest option (expected 24 in 100; about 1 in 70). Why: the sieve that did it. Before the answer: no grey or red on
the model, no "pocket" label, the gold strand unlit.
**Controls.** Target · Bead (**gold ring** on the model) · New letter · Shots: 1, 10, 100 · Father's age 18–60 (more copying,
more new letters: about 1.5 a year, mother about 0.4 a year; 65 at this lab's default parents of 30 and 28) · Show: all beads / only the outside / cut
open. *Failure end:* the two histidines that hold the iron (beads 63 and 92 in the book's count).
**Try this.** "Five shots on the outside" · "Five shots beside the iron" · "A hundred at random" · "A baby with a father of
20" · "A baby with a father of 55".
**Guided step.** Ask: "Find one bead whose change ruins the protein and one that does nothing. What is different about where
they sit?" Reveal: "The first touches the iron or is packed inside; the second faces the water. Shape and place, not bad luck."
**Problem.** "Of 100 random changes the counters show 24 left the chain the same and 3 stopped it early. What fraction did
neither?" 73 % — then: "does that mean 73 % are harmful? Read the oxygen gauge count beside it."
**Simplified, say so.** The effect of each bead is an *estimate* from where it sits and how different the new bead is, tested
against known human versions; a pin outside a gene usually does nothing, but not always (two tabs on, one such letter decides
a trait); "neutral" here means no difference *that this lab can measure*.

## 8F-1 d · `source` (F1.4) — "Do germs change because of the medicine?"
**The real experiment** of Esther and Joshua Lederberg, 1952: velvet on a wooden block.
**Hands.** The student (1) spreads bacteria on a plain plate and lets them grow overnight to a pale lawn; (2) lowers the
**velvet block** (gold ring) onto it and presses three plates *with* the drug in turn, one night of growth each; (3) lays the
three plates over one another on the light box; (4) takes a toothpick, picks a point on the **first** plate — which never met
the drug — and streaks it on a drug plate.
**Seen.** 0–6 s: the lawn grows. 6–12 s: the velvet presses, lifts, prints; a notch on the rim keeps the plates in line (turn
the block and the printed pattern turns with it). 12–22 s = 18 h of growth: on each drug plate nearly every printed cell stops, and about
a dozen spots grow (the published plate averages 31.5 resistant families in the lawn, of which the velvet lifts most of
the big ones and about half the pairs). Slide the plates together: spots fall on spots. Pick where the spots are: it grows on the drug. Pick anywhere
else: nothing.
**Why** (offered after the answer): "Rewind the first night". The lawn runs backwards at the magnified point until one cell is
left — the copy in which a letter changed, hours before any drug existed on the bench. Its family is coloured as the night runs
forward again.
**Place.** Bench: glass plates 9 cm across, agar the colour of straw, a cork-ringed velveteen block, flame, light box,
incubator clock. Spots are countable.
**Wrong idea.** "Bacteria mutate because they need to." **Honest surprise.** You can pull a resistant strain out of a plate
that has never seen the drug. The medicine did not make it; it only uncovered it. **One picture.** Three plates stacked on the
light box, spots exactly on spots.
**Predict.** "Three drug plates will be printed from one plate. Copying mistakes: *usual rate*. Where will bacteria grow?" ·
*In the same places on all three* · *In different places on each* · *All over every plate* · *Nowhere*. Rule: expected
resistant families below 0.5 and none drawn → nowhere; otherwise compare positions within 3 mm, most matched → same places.
Why: "If the drug caused the change, each plate would make its own spots in its own places. They match because the changed
cells were already there." Until then the first plate shows an even lawn: no tint, no hint.
**Controls.** Velvet block (**gold ring**: lower it, and turn it 0–90°) · Copying mistakes: none (imagined) / usual / ×10 (a
real strain that cannot repair its mistakes) · Cells grown 10⁶–10⁹ · Drug: none / weak / full · Toothpick point on the first
plate · Plates printed 1–4. *Failure end:* no copying mistakes → every drug plate stays empty for ever; the block turned → the
spots turn with it.
**Try this.** "Print three plates" · "Turn the block a quarter turn" · "A strain that never makes a mistake" · "Only a million
cells" · "Print on plates with no drug".
**Guided step.** Ask: "Set copying mistakes to none and print again. What does the drug have to work with?" Reveal: "Nothing.
Choosing can only use versions that already exist. Every new version began as a copying change."
**Problem.** "About 1,000,000,000 cells grew and the plate shows 10 spots. That is one resistant family per how many cells?"
100,000,000 (powers of ten; calculator allowed), then "Why is a big population safer for the germ?"
**Simplified.** Spots are counted as families, each from one change; velvet carries only part of the cells (10–30 %), so a very
small family can miss a plate — keep that, it is real. Stress can raise the number of mistakes, but it does not aim them. If a
modern drug has a better-known rate than the one the Lederbergs used, use it and say which.

## 8F-1 e · `trace` (F1.5) — "Why can my friend drink milk and I can't?"
**The real case**: how a team in Finland found the milk letter in 2002 (nine families, then 236 people).
**Hands.** A long bench: a family of 12, each person a labelled place with a glass, a breath meter and a DNA strand on a reel.
No figures and no faces; a family tree in brass rods joins the places. The student (1) gives each the drink and reads the
breath meter; (2) sorts them into two groups; (3) pulls the strands forward so they lie side by side; (4) slides the **frame**
(gold ring) along 47,000 letters, stopping at each of the eight places where these people differ, and asks "does this letter go
with the meter?"; (5) adds more people until one place is left; (6) swaps that letter in a dish of gut cells to test whether it
is the *cause*.
**Seen.** Breath test, 10 s = 3 h: where milk sugar is not digested, gut bacteria feed on it and make hydrogen, and the meter
climbs past 20 parts per million; the others stay flat. Then the columns: identical letters roll past like a road, then a
column where the family differs lights in two shades. Places that fail for one person drop away. With the family alone **two**
places still fit; among 236 people one of those two breaks in 7 of them. The survivor lies 13,910 letters *before* the lactase
gene starts: the camera walks there and back — at 1 cm a letter, 139 m. Last, the dish: with C the switch leaves the gene dim,
with T it glows brighter.
**Why.** The letter is in a switch, not in the recipe. Everyone's lactase is the same; in most of the world's adults it is
turned down after childhood, and in some people it stays on.
**Wrong idea.** "The change must be in the gene for the trait"; "not digesting milk is the mutation." **Honest surprise.** Two:
*drinking* milk as an adult is the newer version, and herders in East Africa have the same ability from a **different** letter.
**One picture.** Twelve strands on the bench, one column in perfect step with twelve breath meters.
**Predict.** "You have tested *12* people. At 8 places their letters differ. How many of those places match the breath test in
**every** person?" · *none* · *one* · *two* · *three or more*. Rule: counted from the state. Why: "Each extra person can only
knock places out. A match in a few people may be luck; 236 are hard to fool." Before the answer the columns are grey and no
place is scored or named for the gene it sits near.
**Controls.** Position of the frame (**gold ring**) · People tested 2–236 · Who: Finnish families / East African herders ·
Person to test · Drink: milk sugar / water (a check: nobody rises) · Dish letter C / T. *Failure end:* 2 people → five or six
places "fit" and nothing can be concluded; a three-year-old digests milk whatever the letters, because the switch turns down
later.
**Try this.** "Two sisters only" · "The whole family" · "236 people" · "Cattle herders of East Africa" · "The three-year-old".
**Guided step.** Ask: "Where do you expect the letter — in the part that spells lactase, or outside it?" Reveal: "Outside,
13,910 letters away. The recipe is the same in everyone; the letter turns a switch."
**Problem.** "Read the family: one copy of T is enough to digest milk. Two parents are each C + T and both digest milk. Can a
child not digest it?" Yes — a child who gets C from both: about 1 in 4. (Grade 6 Punnett square, no further.)
**Simplified, say so.** The family is built to fit the published pattern; it is not a real family's private data. Eight places
stand for all that vary. The bench order is not to scale between the marks. Some people digest milk with no known letter, and
feeling unwell after milk has other causes: this is not a test for anyone.

## 8F-1 · What the model needs (for the scientist)
1. **Gene**: NM_000518.5 letters 1–444 and the tail after the stop (for run-on chains), the standard code table; the five
   presets above as tests, and the counts 325 / 957 / 34 / 9 / 7 out of 1,332.
2. **Builder speed** about 5.6 beads/s (ribosome profiling, Ingolia 2011); ribosome and tunnel sizes; how many beads the
   tunnel hides.
3. **Fold**: 2HHB chain B bead positions (146), all four chains for the outline, the haem and its iron. Per bead: how buried,
   whether it touches the haem (teacher's count from 2HHB: 16 beads within 0.4 nm) and whether it touches another chain (27).
4. **Effect of a swapped bead**: a rule from burial, haem and chain contact, size and charge change → % working. Test against
   at least 20 known human versions (harmless, e.g. G-Makassar; harmful, e.g. Hb Köln, Hb M types, Hb Hammersmith) from HbVar
   or ClinVar. Report the hit rate; mark the rule an estimate.
5. **Sickling**: share of cells bent against oxygen for T + T and A + T, the delay before bending, flow against oxygen (the
   2019 microfluidic study PMC6604607: T + T flow starts to fall between 38 and 19 mmHg, that is about 5 to 2.5 % oxygen;
   A + T far lower). A + T blood holds about 40 % sickle haemoglobin.
6. **Malaria**: 48 h cycle, growth per cycle in A + A, and in A + T against oxygen (Archer 2018; Pasvol 1978). Protection:
   almost 90 % against severe malaria (Williams 2005, J Infect Dis), odds ratio 0.14 (Uyoga 2019).
7. **Genome**: 3.1 billion letters, the share that spells protein (1–2 %, choose and cite one), new letters per baby against
   both parents' ages (Jónsson 2017: 1.51 a year from the father, 0.37 from the mother. The two published numbers do
   not meet: the cohort average is 70.3 at parents averaging 30.1 years, while the fitted lines give 66.3 there and 65.3
   at a father of 30 and a mother of 28. The lab draws from the lines, so a student sees 65, and the sheet says 65).
8. **Bacteria**: resistance per division for the drug chosen, families per plate and their sizes (Luria–Delbrück 1943), velvet
   transfer 10–30 % (Lederberg & Lederberg 1952, PMC169282 — confirm in the text), a repair-deficient strain ×10 to ×100.
9. **Lactase**: Enattah 2002 (−13,910 fits all 236 people; −22,018 fits 229); hydrogen cut-off 20 ppm and the dose (50 g of
   milk sugar); the strength of the switch with C and with T in cultured cells; the East African −14,010 letter (Tishkoff
   2007); six other places that vary, two of them inside the gene; a pedigree of 12 in which exactly two places still fit.

---

# 8F-2 · The Fossil Record — `g8f-fossils` (F2.1–F2.5)

One story: one dead fish → one cliff → three fins → the whole of deep time → a museum's drawers. Every fossil named here is a
real species from a real rock unit, and the counts in `order` and `analyze` come from the Paleobiology Database (pulled and
counted by the teacher, 23 December 2026; the scientist re-pulls them and freezes a copy with the date).

**Words used all through 8F-2.** *Layer* = one bed of rock. *Ma* = millions of years ago (write "million years ago" in
headlines). *First appearance* / *last appearance* = the oldest and youngest layer a kind is found in — never "when it
evolved" or "when it died out", and the lab shows exactly why those are not the same. *Cast* = rock that filled a shell's
space. Say "kind of animal" for genus; "rock unit" for formation, with the real name beside it.

| Set-up | A student asks | They do | They see | Wrong idea caught | Picture |
|---|---|---|---|---|---|
| formation · F2.1 · landscape + bench | Why aren't there bones everywhere? | drop a dead fish into a cut-open lake, set the bottom, run 100,000 years, then split the rock | the carcass bloats and floats, or is buried; mud stacks a hair a year; the hammer opens it | "Anything dead becomes a fossil" | a hammer tap opening a 50-million-year-old fish, whole |
| order · F2.2 · landscape | Is the bottom layer really the oldest? | dig a real cliff layer by layer with hammer and brush, and tally the tray | trilobites stop at one layer and never return; dinosaurs stop higher; mammals appear late | "They are all jumbled"; "humans lived with dinosaurs" | one cliff face, every layer's tray on its own ledge |
| transitional · F2.3 · bench + landscape | Is there really a fish with a wrist? | lay three fins side by side, bend each joint, then choose rock age and rock kind on a chart and dig | the same bones, lengthening, until an elbow and a wrist appear; the dig succeeds or finds nothing | "A missing link is half one animal, half another" | three fins side by side, one pushing up on the mud, the stage closing in on it |
| timescale · F2.4 · landscape | How long is "millions of years" really? | walk a timeline 538 m long and plant a flag for each fossil in hand | the real range lights up; everything familiar is crowded into the last few metres | "Dinosaurs and the first life are roughly the same age" | a human jaw's flag at 0.3 m, with 538 m of rock behind it |
| analyze · F2.5 · bench (collection) | How do we know that great die-offs happened? | choose the group and the fewest finds a kind must have, pull the drawers, count | last appearances counted drawer by drawer; two drops nobody could miss, others that need a careful eye | "It is obvious"; "extinction only happens in disasters" | a wall of drawers, two of them half emptied for ever |

## 8F-2 a · `formation` (F2.1) — "Why aren't there bones everywhere?"
**Hands.** The lake is cut open like an aquarium with the far wall of rock removed. The student drags a dead fish (a *Knightia*,
10 cm, the real Green River species) to any depth and lets go; sets the bottom's oxygen with a **dial on the sonde**, the water
temperature, the mud rate and the scavengers; starts the clock. When the rock is made, they take the hammer and **split it**.
**Seen.** 0–4 s: the fish sinks, settling slowly. 4–10 s, if the water is warmer than about 16 °C: gas from decay swells it, it
rises, and at the surface the birds and the waves take it to pieces — nothing is left to bury. In cold, airless bottom water it
stays down, fins spread, and nothing comes to eat it. 10–22 s = 100,000 years: the clock runs; pale and dark layers stack a
pair a year, a mean of 0.18 mm; a depth scale beside the wall shows 18 m of mud over the fish, which the squeeze turns into about 6 m of rock — an
estimate from porosity, 70 % when laid down to 15 % in rock — and flattens the body to a film. 22–30 s: the cliff rises and the student's hammer taps the slab — it opens along one of those pale
layers and the fish lies in the rock, bone for bone, or there is nothing on the face but mud cracks.
**Place, scale.** Landscape cut open: a lake 20 m deep in a basin with a real bench in the foreground for the slab. The clock
and the mud scale are instruments in the scene, not cards. State "vertical height not exaggerated; 1 s = about 8,300 years".
**Why, not only that.** Four gates in order, each lit as it is passed or failed: hard parts · down, not up (temperature) ·
covered before it comes apart (mud rate against decay) · survives the squeeze and reaches a face a hammer can reach. A counter
reads "of 1,000 fish like this one, how many reach a hammer".
**Wrong idea.** "Anything dead becomes a fossil, and a fossil is the animal's bones themselves." **Honest surprise.** Warm
water loses the fossil — the carcass *floats*. **One picture.** A single tap opening a slab on a whole fish that no one has
seen since the Eocene.
**Predict.** "Bottom water: *no oxygen*. Water: *22 °C*. Mud: *0.2 mm a year*. What is in the rock after 100,000 years?" · *a
whole fish* · *a few scattered bones* · *nothing at all* · *the fish, but crushed to a smear*. Rule: read the four gates from
the state. Why: names the gate that failed, in the student's own setting. Nothing in the picture gives it away: the clock reads
0, the water is clear, and the rock face is not drawn until the run ends.
**Controls.** Hard parts: bones and scales / shell / jelly-bodied (**the honest zero**: a jellyfish leaves nothing but a rare
print) · Water temperature 4–30 °C · Oxygen at the bottom 0–8 mg/L · Mud 0.01–5 mm a year · Scavengers none/few/many · Years
10³–10⁶ (**gold ring** = the depth the fish is released at, and it is also what the hammer later splits). *Failure end:* 30 °C
with many scavengers → the slab is blank; 5 mm a year of mud → buried, but the fish is in a mudstone that splits across it.
**Try this.** "Warm water, no oxygen" · "Cold water, no oxygen" · "A jellyfish in the same lake" · "Mud ten times faster" ·
"A shell instead of a fish".
**Guided step.** Ask: "Two fish die on the same day. One lies on a reef in warm shallow water, one in the cold airless bottom
of this lake. Which one do we find?" Reveal: "The one that stayed down and was covered. Being common matters far less than
where you die."
**Problem.** "The scale shows 18 m of mud over the fish and the counter says 0.18 mm a year. How many years is that?"
100,000. (Read two instruments, divide; metres to millimetres.)
**Simplified, say so.** One fish stands for a shoal; decay, floating and burial follow published ranges, not a full chemical
model; the lake is Fossil Lake (Wyoming), about 52 million years old, with its real layer thickness; the "of 1,000 fish" count
is an estimate and says so on the stage.

## 8F-2 b · `order` (F2.2) — "Is the bottom layer really the oldest?"
**Hands.** A cliff in southern Utah, 2 km of rock from bottom to top, drawn from the real stack of the Grand Staircase. The
student picks a layer, takes the hammer to its bench, and brushes out what is there; each find goes into that layer's tray on a
ledge beside it, and the trays stay on the stage, oldest at the bottom. Then they may **split one layer in two** and dig again
at finer steps, or hunt for a particular kind and watch where it stops.
**Seen.** Each dig lasts 8–12 s: the brush uncovers a specimen at a time, countable, at its real size, the right way up in the
rock. Bright Angel and Muav, the two oldest beds: trilobites, 10 of the 18 and 34 of the 45 finds the database lists there.
Kaibab, 299–252 Ma: shells, sea lilies, a shark's tooth, and the last trilobites — 31 of 641. Above the Kaibab the trilobite
tray stays **empty for ever**, however long the student digs. Moenkopi and Chinle: no trilobites, but amphibians and the first
reptiles, then Chinle's 610 reptile finds with the first dinosaurs among them. Morrison: big dinosaurs, and 34 small
mammal finds beside them. Kaiparowits, 77–75 Ma: 171 reptiles, 51 mammals. Claron, 56–51 Ma: mammals and snails, and not one
dinosaur. The one thing never found anywhere in the cliff: a human bone.
**Why.** A side view of the cliff keeps two columns: the span of each kind as a bar that *starts and stops at the layers where
it was actually found*, and the layer the student is in, so the bars grow as the digging goes on. The student is making the
record, not reading a finished chart.
**Wrong idea.** "Fossils are jumbled through the rock"; "people and dinosaurs lived together". **Honest surprise.** Keep digging
one rich layer and a kind's bar **grows downward too** — its first appearance moves older as the collection grows. We never find
the first of anything; we find the oldest one we have dug.
**One picture.** The whole cliff face with a filled tray on every ledge, the trilobite trays stacked low and empty above.
**Predict.** "You are about to dig the *Moenkopi*, which lies *above* the layer where the last trilobite was found. What is in
the tray?" · *trilobites and shells* · *shells but no trilobites* · *nothing at all* · *dinosaur bones*. Rule: from the layer's
real list. Why: "Once a kind's last appearance is passed, no amount of digging brings it back — and that is what 'extinct'
means." Before the answer the trays above the current layer are shut, and the span bars are drawn only up to the layer dug.
**Controls.** Layer, 18 of them (**gold ring** = the hammer's bench on the cliff face) · Dig time 1–50 hours of work · Sieve
size: big bones only / everything down to teeth · Hunt for: all / trilobites / dinosaurs / mammals / shells · Show the cliff's
ages on/off. *Failure end:* 1 hour in a thin layer gives an empty tray, and the stage says so: "nothing found is not nothing
there".
**Try this.** "The two oldest layers" · "Just above the last trilobite" · "Fifty hours in one layer" · "Hunt for mammals from
bottom to top" · "Big bones only, everywhere" (the small animals vanish from the record).
**Guided step.** Ask: "Dig the Kaiparowits for 1 hour, then for 40. What changed about the list — and about the layer?" Reveal:
"The layer did not change. More work found more kinds, including small ones. A short dig makes a kind look absent."
**Problem.** "Trilobite finds: 10 in Bright Angel (515–487 Ma) and 31 in Kaibab (299–252 Ma). For about how many million
years are trilobites in this cliff?" About 515 − 252 = 263 million years, "and the last layer they are in is their last
appearance here, not necessarily on Earth."
**Simplified, say so.** The 18 layers are real and in their real order, but are not all at one place: the Grand Canyon's stack
is drawn below the Grand Staircase's, as geologists do. A *find* is one database record: one kind reported from one place, not one bone. Say "finds", never
"specimens", for these counts.
Thicknesses are true to each other; a few thin layers are shown at least 1 cm so they can be clicked, and the stage says so.

## 8F-2 c · `transitional` (F2.3) — "Is there really a fish with a wrist?"
**Hands.** Three fins on a black bench, each a real specimen — drawn nearer in size than they were (about 1 m, 2 m and
0.6 m long), because at their true relative sizes the smallest would be unreadable, and the lab says so in its caption: *Eusthenopteron* (385 Ma), *Tiktaalik*
(375 Ma), *Acanthostega* (365 Ma). The student turns any of them, **drags each joint** through its real range and watches the
limb try to hold the body up, and drags the matching bone of one fin onto another to see whether it fits. Then the second half:
a chart of age against rock kind — not a map of real ground, and labelled as a chart — on which the student sets the **age of
the rock, the kind of rock and the exposure** and sends a dig. Finally
they may run the dig that was actually made.
**Seen.** Bones first: the same three at the shoulder end in every one — one upper bone, two below it — then the differences.
In *Eusthenopteron* the fin rays begin at once; in *Tiktaalik* the bones beyond the elbow spread into a wrist and the fin can
hold a push-up in the shallows, with the rays still on the end; in *Acanthostega* the rays are gone and there are eight digits.
Each joint bends only as far as the real joint allowed, and the body lifts or sags on the mud accordingly (8–20 s). Then the chart:
pick 420–360 Ma, river or delta rock, bare of plants and ice, and the dig finds skulls like the one that stuck out of the cliff
on Ellesmere Island in 2004; pick ocean-floor rock, or rock 250 Ma, and five field seasons come back with nothing.
**Why.** A bar beside the bench shows that the ages lie in the same order as the bodies. The chart carries the real reason the
search worked, with the square the 1999–2004 expedition was looking for marked on it: rocks of that age, laid down in rivers,
exposed at the surface.
**Wrong idea.** "A missing link is half of one animal stuck onto half of another"; "no transitional fossils have been found".
**Honest surprise.** Footprints with digits in Poland are about 390 million years old — **older** than all three — so the
walking foot is older than the best fin we have. The series is real; the story is not a neat ladder, and the lab says so.
**One picture.** The three fins side by side, and then, when the prop is asked for, the stage closing in on the one fin being
asked to hold its body up out of the mud.
**Predict.** "You want an animal between a fin and a leg. *Eusthenopteron* is 385 and *Acanthostega* is 365 million years old.
Which rocks should the expedition search?" · *about 375 million years, from rivers* · *about 375 million years, deep sea floor*
· *about 300 million years, from rivers* · *the oldest rocks you can find*. And then: "How many field seasons before something
is found?" · *1* · *about 5* · *20*. Rule: the dig succeeds only inside the real age window and rock type, with a hit rate taken
from the real expedition. Why: "A fossil can only be found where rock of the right age was laid down in the right place and is
now exposed." Before the answer the map shows ages only, no highlight and no 'good ground' colour.
**Controls.** Specimen on the bench · Joint angles (**gold ring** on the elbow of the fin being held) · Push-up: on/off · Rock
age 500–100 Ma · Rock type: river/delta, shallow sea, deep sea, desert dune · Exposure: buried / exposed / under ice ·
Seasons 1–8. *Failure end:* deep sea rock of any age, and 500 Ma, give nothing however many seasons are spent.
**Try this.** "The three fins at once" · "Bend only the elbow" · "Search 375-million-year river rock" · "Search the deep sea
floor" · "Search where the Poland footprints are" (390 Ma, shallow sea mud: tracks, no bones).
**Guided step.** Ask: "Cover the labels. Put the three in order by their bones alone. Now show the ages." Reveal: "The order
you chose from the bones is the order of the rock ages. Nobody arranged that; it is a prediction the rocks can fail and
do not."
**Problem.** "Read the ages: 385, 375 and 365 million years. How many million years from the first fin to the eight digits, and
what share of the whole 538-million-year record is that?" 20 million years, about 4 %.
**Simplified, say so.** The fins are drawn from published descriptions and are shown as clean bone; the real specimens are
partly crushed and incomplete, and a ghost outline marks what is reconstructed. Joint ranges are the published estimates. None
of the three is the ancestor of the next: they are cousins near the line, and the stage says so in those words.

## 8F-2 d · `timescale` (F2.4) — "How long is 'millions of years' really?"
**Hands.** A walkway of rock 538 m long runs away across the ground, 1 m for every million years, with a metre scale printed on
it. The student is handed one specimen at a time from a tray — a trilobite, a *Tiktaalik* skull, an ammonite, a *Knightia*
slab, a mammoth tooth, a human jaw — carries it along the walk (the camera travels with them) and **plants a flag** where they
think it belongs. On the flag going in, the real range lights up as a band on the walkway, and the error is read out in millions
of years. A **lens** can stretch any 10 m of the walk to the whole stage.
**Seen.** The walk is not blank: it is the record itself, the rock of each period in its own colour with the first appearance of
each big group marked where it really is — hard-shelled animals at 538 m, fish, land plants, insects, reptiles, dinosaurs at
about 230 m, flowers, grasses. Flags go in and bands light. Then the end of the walk: the
flags crowd — the big dinosaurs end at 66 m, the last mammoths at 0.004 m, the human jaw within the last 0.3 m. At real scale the whole
of human history is thinner than the printed line at the end of the walkway, and the stage says so with the line drawn.
**Why.** Each band is "where this kind is found in rock", so a wide band means a long run and a narrow one a short one; the
student reads their own error as a length they have just walked.
**Wrong idea.** "The first life, the dinosaurs and the mammoths are all 'long ago' and roughly the same age"; "humans have been
here for a large part of Earth's history." **Honest surprise.** The trilobite's band is **270 m** wide — trilobites lived for
about 900 times as long as people have existed so far. The oldest thing in the tray is not the one that lasted
longest.
**One picture.** The student at the far end, 538 m of coloured rock behind them, and the human flag a forearm's length from zero.
**Predict.** "You hold a *mammoth tooth*. The walkway is *538 m* long, 1 m for each million years. Where does its flag go?" ·
*within the last metre* · *about 60 m along* · *about 200 m along* · *past 400 m*. Rule: from the specimen's published range.
Why: gives the real range and compares it with the guess in metres walked. Before the answer no band is lit and the specimen
carries no date, only its name and what it is.
**Controls.** Specimen in hand, 8 of them · Flag position 0–538 m (**gold ring** = the flag) · Lens: off, or a 10 m window
anywhere · Show: periods / first appearances / both · Units: millions of years / metres walked. *Failure end:* the lens on
0–10 m, where everything familiar sits in one tenth of the stage and the periods cannot be told apart.
**Try this.** "Trilobite and human jaw together" · "Everything in the tray" · "The last ten metres" · "The first hundred
metres" (almost nothing to hold: hard parts are young) · "Only first appearances".
**Guided step.** Ask: "Plant the trilobite's flag, then the mammoth's. Which kind was on Earth for longer?" Reveal: "The
trilobite's band is about 270 m wide, the mammoth's about 5 m. Older does not mean shorter-lived."
**Problem.** "The flag you planted reads 150 million years and the band lights at 66 to 72 million years. By how much were you
out, in millions of years and in metres of this walk?" (About 80; 80 m. Reading two instruments and subtracting.)
**Simplified, say so.** Ranges are published first and last appearances, which can move as more is dug — this lab has already
shown that; before 538 million years there is far more time (the Earth is about 4,540 million years old) and a sign at the end
of the walk says how much further it would run: another 4.0 km.

## 8F-2 e · `analyze` (F2.5) — "How do we know that great die-offs happened?"
**Hands.** A museum collection room, drawers from floor to ceiling, one drawer for each *stage* (the slices geologists use, 1 to 22
million years each), oldest at the bottom. The student chooses the group of animals and how many finds a kind must have before it is
counted, then pulls drawers. Tokens for the kinds present lie in the drawer; kinds that no drawer above holds turn face down.
**Seen.** 12–25 s: drawers slide, tokens turn, two counters climb. The drawer that ends 252 million years ago: 913 kinds come in, 498
are never seen again — **55 %**. The one that ends 445 million years ago: 45 %. Nobody could miss those two. At 66 million years ago
26 %, at 201 million 24 % — no record sizes, yet the drawers just before and after lose 8 to 10 % and 3 to 16 %. The Late Devonian is a smear:
33, 24 and 22 % across three drawers in a row, and scientists still argue about it. A column of bars grows beside the drawers as they are pulled.
**Honest surprise.** *Every* drawer loses some kinds: a quiet stage loses 1 to 10 %. Dying out is ordinary; what is rare is so many at
once. And size alone does not settle it: before about 487 million years ago four drawers in seven lose about half their kinds or more, so a big loss there is not
unusual. A die-off is judged **against its neighbours**. (**Checked** at 1, 3 and 10 finds: the end-Permian drop is 54, 55, 54 %, the
end-Cretaceous 26, 26, 23 %; the Givetian and Carnian stages match or beat 24 %, so the lab never says "these five and no others".)
**Wrong idea.** "An extinction is obvious in the rock"; "a gap means everything died"; "the data speak for themselves".
**One picture.** The wall of open drawers under one lamp, the 252-million-year drawer with more than half its tokens face down.
**Predict.** "You will count *last appearances* in the drawers around *252 million years*, for *marine animals* with *3 or
more* finds. What share of the kinds in that drawer are never seen above it?" · *about 5 %* · *about 25 %* · *about 55 %* ·
*about 95 %*. And: "Change the fewest finds to *1*. Does the share go up, go down, or stay about the same?" ("about the same" is the
right answer there: 54 against 55 %). Rule: counted from the loaded data at the current settings. Why:
"Counting kinds, not animals — and a kind counts as gone when no drawer above holds it." Before the answer the bars on the wall
are drawn only up to the drawer being counted and the drawer fronts carry ages, not names.
**Controls.** Drawer: one stage / two stages together / four · Group: all marine animals / shelled animals / trilobites / ammonites
and their kin / sea lilies · Fewest finds 1–10 · Counter: first appearances / last appearances / kinds present · Drawer
(**gold ring** = the drawer handle) · Only kinds found on two or more continents: on/off. *Failure end:* four
stages to a drawer, where separate drops run together.
**Try this.** "One stage a drawer, all animals" · "Count every kind, even a single find" · "Trilobites only" ·
"Ammonites and their kin across 66 million years" · "Four stages to a drawer" (the pattern blurs).
**Guided step.** Ask: "The 66-million-year drawer lost 26 %. A Cambrian drawer lost 69 %. Why is the first one famous?" Reveal: "Look at
the neighbours. Around 66 million years ago other drawers lose about 8 to 10 %. In the Cambrian, four drawers in seven lose about half or more."
**Problem.** "The counters read 913 kinds in the drawer and 498 of them never appear above it. What percentage is that, and
what would one more find of a 'missing' kind in a higher drawer do to the figure?" 55 %; it would lower it by about 0.1
percentage points — "and this is why collectors keep going back."
**Simplified, say so.** Kinds are counted, not individuals, and only sea animals with hard parts — the group the record holds
best. Counts come from one copy of the Paleobiology Database, frozen on a stated date; a different pull gives slightly
different numbers, and the headline says which copy is loaded. Our 55 % is a raw count and is
labelled "counted here"; one published estimate for the same group size is 56 to 69 % (Stanley 2016, as cited in a later review). Kinds whose last find is dated only
to within 20 million years or more are left out, and "never seen again" is not proof of the exact day a kind died out.

## 8F-2 · What the model needs (for the scientist)
1. **Preservation**: four gates with published rates — flotation against water temperature (Elder & Smith 1988: above about
   16 °C decay gases lift most carcasses); decay against burial rate; Fossil Lake varves, mean 0.18 mm a year, the fish layer
   about 2 m for roughly 4,000 years; compaction of mud to shale (the teacher has no source for the ratio: find one). The "of 1,000, how many" counter is an
   estimate: give its basis or mark it an estimate.
2. **The cliff**: the 18 rock units, their ages and their specimen lists, from the database — Bright Angel 515–487 (18 finds,
   10 trilobites), Muav (45, 34 trilobites), Temple Butte, Redwall 352–343, Hermit, Coconino, Kaibab 299–252 (641; 31
   trilobites, the last), Moenkopi 251–241 (981), Chinle 237–201 (1,021; 610 reptiles), Kayenta, Navajo, Carmel, Morrison
   165–143 (301; 34 mammals), Dakota, Tropic, Wahweap, Kaiparowits 77–75 (331), Claron 56–51 (18). Also each unit's real
   thickness and rock type, and a find-rate per hour of digging (an estimate) that reproduces "more work, more kinds".
3. **The three fins**: bone-by-bone measurements and joint ranges for *Eusthenopteron*, *Tiktaalik* (Shubin, Daeschler &
   Jenkins 2006, Nature 440: 764) and *Acanthostega*; ages 385, 375, 365 Ma; the Fram Formation's rock type and the real
   expedition's seasons (1999–2004) and hit rate; the Zachełmie trackways, about 390 Ma, with the current argument about them
   stated in one line.
4. **The timescale**: period boundaries from the current chart (Cambrian base 538.8 Ma; dinosaurs' first appearance about
   230 Ma; Cretaceous–Paleogene 66.0 Ma), and published first and last appearances for the eight specimens in the tray,
   trilobites 521–252 Ma included.
5. **The collection**: a frozen pull of marine animal kinds with their first and last appearances (the teacher's: about 24,000
   kinds with usable ranges), binned by stage; the share ending per stage at 1, 3 and 10 finds. Teacher's counts at 3 finds:
   Katian (ends 445 Ma) 45 %, Hirnantian 18, Givetian 33, Frasnian 24, Famennian 22, Changhsingian (252) 55, Carnian 25, Rhaetian (201) 24,
   Maastrichtian (66) 26, Cambrian Stage 4 69. Each last find is placed at the middle of its dated interval; if the scientist changes that rule
   the numbers move, so state the rule and re-check every sentence of the sheet. Read Stanley 2016 itself before quoting it.
6. **How the teacher's two pulls were made** (reproduce, then freeze a copy with its date in the lane's own data file):
   `paleobiodb.org/data1.2/occs/list.csv?strat=<unit>&state=Utah,Arizona&show=strat,class,loc` for the cliff, and
   `paleobiodb.org/data1.2/occs/taxa.csv?base_name=Bivalvia,Cephalopoda,Gastropoda,Brachiopoda,Trilobita,Anthozoa,Echinodermata,Bryozoa,Ostracoda,Graptolithina&rank=genus&envtype=marine&show=app`
   for the collection, with stage boundaries from `intervals/list.csv?scale=1`. A kind counts as present in a drawer when its
   first appearance is older than the drawer's top and its last appearance younger than the drawer's base; as ending there when
   its last appearance falls inside it and it is not alive today. The gene sequence came from NCBI `efetch` on NM_000518.5 and
   the fold from RCSB entry 2HHB.

---

# 8F-3 · Anatomy, Embryos and the Tree of Life — `g8f-ancestry` (F3.1–F3.5)

One story: bones that match → wings that only look alike → a shape the water makes → embryos on their clocks → one tree that fits
everything at the least cost. MS-LS4-2 asks for likenesses and differences in **gross anatomy**; MS-LS4-3 for **pictures** of
embryos compared. No bone name is needed for any answer: say "upper bone, two lower bones, wrist, palm, fingers"; the real name
stands small beside it. "Homologous", "analogous", "vestigial" and "convergence" are taught once each, *after* the student has
met the thing, always with their meaning in the same line.

| Set-up | A student asks | They do | They see | Wrong idea caught | Picture |
|---|---|---|---|---|---|
| homologous · F3.1 · bench | How can a wing be an arm? | lay loose bones on their own arm's map, then stretch the arm bone by bone | a human arm becomes a bat's wing with no bone added | "A wing is a new thing, made from nothing" | a human arm pulled out into a bat's wing |
| analogous · F3.2 · bench | Both fly, so aren't their wings the same? | draw a scalpel along three wings; hunt a dolphin's side for loose bones | veins in one, an arm in another, a hand in the third | "Same job, same origin" | three wings cut open side by side |
| ancestry · F3.3 · water tunnel | A dolphin looks like a shark. Are they cousins? | shape two very different bodies for least drag, then compare what is inside | both end as the same spindle; the inside does not change | "Looks alike, so closely related" | two bodies pulled into one shape in the same stream |
| embryos · F3.4 · bench, magnified | Did I once have a tail? | turn four embryos' clocks until they look most alike | tails, throat folds and limb buds appear on all, days apart, at different sizes | "We replay fish, then reptile"; "they are identical" | four embryos in a row, one of them ours |
| tree · F3.5 · bench | Who decides who is related to whom? | score seven trays, then hang the animals on a brass tree | a counter of changes falls as the tree fits better; 945 trees are tried | "Trees are opinions"; "bats go with birds" | a floor of 945 little brass trees, one lit |

## 8F-3 a · `homologous` (F3.1) — "How can a wing be an arm?"
**Hands.** (1) *Match*: a tray holds the loose bones of one unknown front limb. A human arm lies finished on the bench. The student lifts
each bone and lays it on the part of the arm it matches; a good match seats, a poor one rocks and lifts off. (2) *Stretch*: they pick
any bone of the human arm and **pull its end** (gold ring). Its neighbours follow at the joints. A pale outline of the chosen target lies
under the arm. (3) *Cover*: skin or flipper flesh closes over the result.
**Seen.** 10–25 s of real work. For the bat: lower arm out, wrist hardly changed, then **the palm and the fingers**: pull, pull, pull, until they are the
longest things on the bench (scale-free factors from a human arm to a flying fox's: lower arm ×2.1, wrist ×1.5, **palm ×7.1**, fingers ×9.7 — the ordering is what to trust, the sizes are the scientist's estimates), and the skin drops over them like an umbrella. For the dolphin: the arm bones shrink to thick blocks and the
hand becomes a paddle; here the fingers need **more finger bones**, and the bench says so when the student runs out.
**Place.** Bench, the finished human arm, brass scale; every limb drawn to one hand-length with its true length stated (**a flying fox's whole forelimb is about 0.6 m** — the 0.2 m the scientist found in the literature is the *forearm*, the bone bat biologists publish; dolphin about 0.4 m).
**Why.** A counter shows "bones used" beside "bones in the human arm: 30". Colour follows the bone, not the shape, but only once it has been seated.
**Wrong idea.** "A wing is a new invention." **Honest surprise.** A bat flies with its *hand*: the wing is mostly fingers.
**One picture (light this best).** The human arm at full stretch over the bat's outline, one second before the skin comes down.
**Predict.** "This is a *dolphin's flipper*, whole. You will cut it from shoulder to tip. How many long bones lie between shoulder and wrist?"
· *none* · *one* · *three, as in your arm* · *more than ten*. Rule: read from the limb: bat, cat, dolphin and pigeon → three; shark fin → none.
Why: "One upper bone, two lower, then a wrist and fingers: the same plan as yours, because we had an ancestor with that plan." Before the
answer the limb is closed, tray bones are unlabelled and uncoloured, and the shark is not marked as the odd one.
**Controls.** Limb: bat / cat / bottlenose dolphin / pigeon / shark fin (**the honest none**) · Bone in hand · Its length 0.2–8 × human (**gold ring**) ·
Its thickness · Flesh: on / off / cut open · Human arm beside it. *Failure end:* the shark fin: no bone seats anywhere.
**Try this.** "Tray 1" · "Tray 2" · "Tray 3" · "The arm, only the fingers pulled" · "The limb with no match".
**Guided step.** Ask: "Stretch the arm to the bat. Which part had to change most?" Reveal: "The fingers. The wrist hardly moved. Same parts,
new sizes: that is a *homologous* structure, one body part inherited from one ancestor and reshaped."
**Problem.** "Read the ruler: in the bat, the longest finger and the lower arm. How many times longer is the finger? Do the same on your own
arm." (Two readings, one division, twice.)
**Simplified.** Lengths are of one published skeleton each. Small wrist bones are fused or fewer in the cat, bat and pigeon; the pigeon keeps three
fingers. Stretching shows the *match*, not the history: no human arm ever turned into a wing, and the caption says so.
*Draw: re-use the arm; no new animal, only bone sets and one skin.*

## 8F-3 b · `analogous` (F3.2) — "Both fly, so aren't their wings the same?"
**Hands.** Three wings are pinned on a board, whole: a dragonfly's, a pigeon's, a bat's. The student draws the **scalpel** (gold ring) along each
from root to tip and the wing opens behind it. Then a small balance: a fan blows, each wing lifts, the pan reads the lift. Then *the hunt*: a block of
a dolphin's side, where its hind legs would be; the student cuts slice by slice.
**Seen.** 8–20 s. Dragonfly: no bone at all, two thin sheets with hollow veins. Pigeon: an arm near the front edge, feathers do the rest.
Bat: the hand spread through the whole wing. The balance shows all three doing one job. In the dolphin: muscle, muscle, then two slim bones that touch no other bone.
**Why.** Once all three are open, the student drops coloured pins on parts that match the human arm. The dragonfly takes none; the bird and the bat take pins in different *places* of the wing.
**Wrong idea.** "Same job, so same origin." **Honest surprise.** Bird and bat are both answers at once: as **arms** they match; as **wings** they do not, because each built the
flying surface from a different part. **One picture (this one).** The three wings opened under one lamp: veins, arm, hand.
**Predict.** "You will open the *dragonfly* wing and the *bat* wing. How many bones of your arm can you pin in *each*?" · *none in either* · *none in the dragonfly, many in the bat* ·
*many in both* · *many in the dragonfly, none in the bat*. Hunt: "What will the cuts through the dolphin's side show?" · *only muscle* · *a small bone joined to nothing* · *a whole
leg*. Rule: from the two chosen specimens. Why: "A likeness that comes from the job is *analogous*. A likeness that comes from the family is homologous."
**Controls.** Wing 1 and wing 2, of three · Scalpel position 0–100 % (**gold ring**) · Wind 0–8 m/s · Pins on/off · Hunt: which slice · Hunt in: dolphin's side / emu's wing.
*Failure end:* wind 0 → no lift from any wing; slices too far forward → only muscle.
**Try this.** "Dragonfly and bat" · "Pigeon and bat" · "All three in the wind" · "Slice the dolphin" · "The emu's wing".
*Scientist's corrections, applied:* the **emu's digit count is unsupportable** from anything reachable — say "a reduced wing with a claw at its tip" and rest the step on its three long bones. The dolphin's leftover hip bones are **in the ventral body wall beside the genital slit**, not loose in the flank; the one published attachment is the paired **ischiocavernosus** muscle (Dines et al. 2014), and the retractor penis explicitly does *not* attach — the stage must not drift to "leg muscles" or "helps it swim".
**Guided step.** Ask: "The emu cannot fly, yet you found the same bones in its tiny wing. Why would they be there?" Reveal: "They were inherited. A part that has shrunk and lost its old main job is called
*vestigial*. Shrunk does not mean useless: the dolphin's hip bones still hold muscles."
**Problem.** "A student says: 'Wings prove birds, bats and dragonflies are one family.' Use two things you cut open to answer." (Claim and evidence, no sum.)
**Simplified.** Wings drawn to one length, true spans stated; lift is measured on a fixed wing, not a flapping one.
*Draw: the new form is the dragonfly wing. The dolphin is a block of flank, not an animal.*

## 8F-3 c · `ancestry` (F3.3) — "A dolphin looks like a shark. Are they cousins?"
**Hands.** Two soft bodies of the *same volume* hang in a water tunnel: one starts as a stout land-mammal trunk, one as a long lizard trunk. The student **pulls the nose** (gold ring) to make each
longer or fatter, reads the drag on a spring balance, and hunts the lowest reading for both. Then "what is inside": they open the two, and lay blood-protein bead strings side by side.
**Seen.** 10–20 s. Dye threads break into eddies behind the fat body and lie smooth along the slim one; the spring shortens. Whichever body they start from, they stop at a similar slim
spindle. Then shark and dolphin at that shape, opened: gill slits and gristle; lungs and an arm. Beads: every difference drops a pin.
**Why.** Water rewards one shape, whatever family the animal comes from. Shape records the *place*; the inside records the *family*.
**The numbers.** **Checked** by the teacher with a textbook drag formula at one volume (0.2 m³, 3 m/s): length ÷ width of 1.5 → **105 N** (the teacher's 106 was a rounding), 2 → 69, 3 → 48, 5 → 41, 6.5 → 41, 10 → 42, 14 → 44. A broad valley,
not a point: anywhere from 4 to 10 counts as "a slim spindle", so say *similar*, never *identical*. **Checked** on UniProt haemoglobin beta, places that differ from the dolphin's: minke whale 12, cow 23, crocodile 65, dogfish shark 81 (about 146 places).
**Wrong idea.** "Looks alike, so closely related." **Honest surprise.** On this protein a dolphin differs from a *cow* in 23 places and from a shark in 81.
**One picture (this one).** Both bodies in one stream, now the same shape, their tags still reading "land mammal" and "lizard".
**Predict.** "Body 1 starts *1.5 times as long as it is wide*, body 2 *14 times*. You bring each to its lowest drag. How will the shapes end?" · *both a slim spindle* · *body 1 still much fatter* · *body 2 still much longer and thinner* · *both unchanged*. Beads: "Whose string will
differ from the dolphin's in the *fewest* places?" · *shark* · *cow* · *crocodile* · *all the same*. Rule: from the drag curve (water still, 0 m/s → unchanged, no reading to follow); from the loaded strings. Why: "The water shaped the outside. The protein was inherited."
**Controls.** Start body 1, 2 · Length ÷ width 1.2–14 (**gold ring**) · Water speed 0–8 m/s · Open / closed · Bead strings: any two of shark, crocodile, pigeon, cow, minke whale, dolphin, human. *Failure end:* ratio 1.2: a ball, the thread torn to eddies.
**Try this.** "Fat start and thin start" · "Shark and dolphin, closed" · "The same two, opened" · "Dolphin and cow" · "Dolphin and minke whale".
**Guided step.** Ask: "The outside says shark. The beads say cow. Which do you trust for family, and why?" Reveal: "The beads. Many small likenesses with no job in common are hard to get twice. One body shape is easy to get twice: that is *convergence*."
**Problem.** "Of about 146 beads, 23 differ for cow and dolphin, 81 for shark and dolphin. What fraction is the *same* in each pair?" (84 % and 45 %.)
**Simplified.** One protein cannot settle fine questions: on this one the dolphin is as far from a human (20) as from a hippo (20), though whole-genome studies put it with the hippo. Do **not** offer hippo against human as a prediction. The body is a smooth spindle; real skin and tails add more.
*Draw: one lathe body with fins that change; shark and dolphin are two settings of it.*

## 8F-3 d · `embryos` (F3.4) — "Did I once have a tail?"
**Hands.** Four dishes under one microscope: zebrafish, chick, mouse, human, each with its **own clock** (gold ring on the chosen dish). They start at different points, unlabelled. The student turns each clock until the four look most alike,
then drops pins on what they share. Then all clocks run on together to the finished young animal.
**Seen.** 12–25 s. Blocks appear in pairs along the back; the throat folds; a tail curls; small paddles bud where limbs will be (fins in the fish). The best match comes at about *one day* for the fish, *three* for the chick, *ten* for the mouse, *four weeks* for the human.
Running on, the same fold becomes gills in one and part of the jaw and ear in another; our tail sinks away.
**Why.** A bench strip shows each clock with a mark where the student stopped it: same order of events, different speeds.
**Wrong idea.** "We go through a fish stage and a reptile stage"; "embryos are identical". **Honest surprise.** You had a tail, and folds in your throat that a fish builds gills from — but you were never a fish: you never had gills.
**One picture (this one).** Four embryos in a row at their best match, lit from below, true sizes on one scale bar.
**Predict.** "Four embryos, clocks at *1.5, 3, 10 and 30 days*, names covered. Which of these will **all four** show?" · *a tail* · *hair or feathers* · *fingers* · *nothing in common*. Rule: from the feature table at the clock settings. Early clocks → *nothing yet*. Why: "They build the same
basic body first, using instructions they inherited; the differences come later." Names and finished animals stay hidden until then.
**Controls.** Clock of each dish, from first cells to young (**gold ring**) · Names on/off · Light: from above / through · Size: true / same length · Pins: tail, throat folds, back blocks, limb buds. *Failure end:* all clocks at day 1: three of the four are only a disc or a ball of cells.
**Try this.** "Every clock at 3 days" · "One, three, ten, twenty-eight days" · "All near the end" · "True sizes" · "Chick and mouse, limb buds".
**Guided step.** Ask: "Set all four clocks to 10 days. Do they look alike?" Reveal: "No. The fish is already swimming. Compare the same *step*, not the same day."
**Problem.** "Read the clocks at your best match. About how many times slower is the human than the chick?" (**30 ÷ 3, about 10.**)
*Scientist's correction, applied:* at the sheet's original 1/3/10/28 days only **one** pin — blocks along the back — goes on all four, and that was not among the options. Zebrafish fin buds are mounds only by 28–29 h and the throat folds are not well defined until 42 h (ZFIN/Kimmel 1995), and a human at 28 days is Carnegie 10, whose landmark is the first two arches; the tail is a feature from about Carnegie 12, around 30 days. At **1.5 / 3 / 10 / 30** all four pins go on all four embryos and "a tail" is true. Chick and mouse keep the teacher's settings.
**Care and honesty.** Old textbook drawings (Haeckel, 1874) made embryos look more alike than they are; Richardson 1997 showed it. Ours must be drawn from photographs, one at a time, **with their real differences** (the chick's huge eye, the fish's yolk). Human embryo
as a museum model shows it, plain and calm; no birth, no loss, no comment beyond the anatomy.
**Simplified, say so.** Days are averages at normal warmth (a fish in colder water runs slower); outside form only, no organs; "most alike" is the student's judgement, not a measured score.
*Draw: one embryo form with changing proportions, four settings. This is the hardest drawing of the lab: if time is short, do the match stage and one stage either side, and let the clock step between them, saying so.*

## 8F-3 e · `tree` (F3.5) — "Who decides who is related to whom?"
**Hands.** Seven trays: shark, salmon, frog, lizard, pigeon, bat, human. Each holds things to handle: a front limb, a skull from behind, ear bones, a pinch of covering (hair, feather or scale), an egg or its picture card. For each of up to eleven features the student **looks and scores** yes or no.
Then they hang the seven animals on a brass tree by **dragging branches** (gold ring on the branch in hand). A collar slides onto a branch wherever a feature must have changed, and a counter adds the collars.
**Seen.** 10–30 s of building; each move changes the count at once. Then "Try them all": 945 little brass trees rise from the floor, each as tall as its number of changes; the shortest lights up.
**How it is computed** (**checked**): for each feature, the fewest changes that explain the scores on that tree; add them up; do it for all 945 trees with the shark at the root. With all eleven features scored as below: best **13**, and only one tree has it: ((lizard, pigeon), (bat, human)) with frog, salmon, shark outside. Next best 14 (5 trees); worst 22.
The tree that puts bat with pigeon costs **16**. Wings must arise twice (2 collars) and so must a warm body (2); the other nine need one each.
**The scores** (shark, salmon, frog, lizard, pigeon, bat, human): bony skeleton 0111111 · limbs with fingers or toes 0011111 · young grows in its own bag of water 0001111 · hair 0000011 · feathers 0000100 · three tiny ear bones 0000011 · milk 0000011 · wings 0000110 · warm body 0000111 · two holes in the skull behind the eye 0001100 · hard scales on the legs 0001100.
**A wrong score** (**checked**, all 77 single slips): 50 of them add one change to the true tree, 21 add none, 6 take one away; in 30 the answer is no longer that one tree alone, though it is always among the best. So the counter shows most slips, **not all**; the lab says "look at the tray again", never "wrong". Use a slip that shows: *feathers on the bat* → 14.
**Wrong idea.** "Bats go with birds"; "a tree is an opinion." **Honest surprise.** Score only the two things everyone notices, wings and a warm body, and the machine agrees with the wrong idea: bat beside pigeon, at 2 changes against the 4 the right tree costs **on those two features alone** (the cheapest bat-beside-human tree on two features is 3, so never say "2 against 4" without naming which tree the 4 belongs to). More features turn it round.
**One picture (this one).** The floor of 945 trees in low light, one of them glowing.
**Predict.** "You have scored *wings and warm body* only. Which animal will sit beside the bat on the cheapest tree?" · *pigeon* · *human* · *shark* · *cannot be decided*. Rule: search all 945 at the current scores; if every best tree puts the same single animal beside the bat, that one; else "cannot be decided". (Wings and warmth: 15 trees tie, and all 15 say pigeon.) Why: names the features that paid for it.
**Controls.** Features counted, 0–11 · Any score yes/no · Branch in hand (**gold ring**) · Try them all · Show collars of one feature. *Failure end:* no features → all 945 trees cost 0 and nothing can be said.
**Try this.** "Wings and warmth" · "Wings only" (105 trees tie) · "All eleven" · "All eleven, with feathers scored on the bat" · "No features".
**Guided step.** Ask: "Build the tree with bat beside pigeon, then with bat beside human. Read both counters." Reveal: "16 against 13. Bat beside pigeon saves two changes (wings, warm body) but costs five: hair, milk, ear bones, skull holes and leg scales each need a second change."
**Problem.** "Your tree reads 15 and the best is 13. Move one branch and lower it. Which feature stopped costing twice?" (Read collars.)
**Simplified.** Every change counts the same; real studies use thousands of features and DNA. The pigeon's two holes have merged with the eye socket and other openings; the tray card says so. Lizard and pigeon are cousins, not parent and child: no living animal on the tree is the ancestor of another.
*Draw: no new animal: skulls and small parts in trays. The limb of `homologous` serves four of them.*

## 8F-3 · What the model needs (for the scientist)
1. **Limbs**: bone lengths and widths of one named skeleton each for human, a bat (choose one species with a full table), cat, bottlenose dolphin, pigeon: every finger bone counted. The teacher did **not** find these tables: Cooper 2007 (Anat. Rec. 290: 654) for dolphin finger-bone counts, Sears 2006 (PNAS 103: 6581) for bats. Human count 30 to confirm.
2. **Wings**: pigeon and dragonfly spans, vein layout, a lift formula with a source; the emu's wing (**no digit count: none is reachable**); dolphin hip bones, size and the one muscle pair published for them.
3. **Drag**: the formula used was Hoerner's streamlined-body form, turbulent skin friction × (1 + 1.5 (d/l)^1.5 + 7 (d/l)³), with the teacher's rough shape factors (0.65 volume, 0.8 surface). Confirm the source and range; report the valley's width. Measured length ÷ width of a dolphin and a shark.
4. **Beads**: UniProt P68871 human, P02070 cow, P18990 dolphin, P18984 minke, P19016 hippo, P02129 crocodile, P07409 dogfish, P11342 pigeon; align and reproduce 12 / 20 / 20 / 23 / 65 / 81 from the dolphin.
5. **Embryos**: for zebrafish (Kimmel 1995), chick (Hamburger–Hamilton), mouse (Theiler) and human (Carnegie): day, length, pairs of back blocks, and first and last day of tail, throat folds, limb buds, eye colour. The four "best match" days here are the teacher's and unchecked. No lengths are given because none were confirmed.
6. **Tree**: the table above, all 945 trees, the counts 13 / 14 (×5) / 16 / 22, "wings and warmth" 2 against 4 with 15 ties, "wings only" 105 ties, and the 77 slips (50 / 21 / 6) as tests. Any changed score changes every number in this set-up.

---

# 8F-4 · Natural Selection — `g8f-selection` (F4.1–F4.5)

One story: what a change needs → the drought that supplied it → moths and the student's own beak → birds that never change while their
kind does → a detective case that needs all of it. One bird, *Geospiza fortis*, the medium ground finch of Daphne Major, serves four set-ups.

**The real numbers** (from the Grants' own published data files, Zenodo record 5016741, and the CRAN package `Sleuth3`, `case0201`; read by the teacher 23 December 2026).
| When | Birds | Seeds | Size-and-hardness of the seeds left | Rain in the year (mm) |
|---|---|---|---|---|
| June 1976 | 1,200 | 12.5 | 3.8 | 135 (1976) |
| December 1976 | 850 | 8.3 | 5.7 | |
| March 1977 | 625 | 7.9 | 6.3 | 24 (1977) |
| June 1977 | 400 | 6.4 | 6.2 | |
| December 1977 | 180 | 2.5 | 6.0 | 137 (1978) |

Beak depth of birds caught: 1976, 89 birds, mean **9.47 mm** (6.2 to 11.7, spread 1.04); 1978, 89 birds, mean **10.14 mm** (7.1 to 11.7, spread 0.91). These are **two catches**, not one group followed through.
Children against parents, 413 families: 0.72 of any extra depth in the parents shows in the young. Selection on depth 1976–77: +0.63 of a spread; 1984–86, after the great rains of 1983 (1,359 mm): −0.16.

**Rules for the unit.** Say "birds with deeper beaks *left more young*", never "the birds adapted" or "needed". Birds vanish from a perch; no bodies and no blood. **The birds in the lab are made up to match these figures**, and the stage says "made-up birds, real averages"; the 178 real beaks are shown only as two catches.

| Set-up | A student asks | They do | They see | Wrong idea caught | Picture |
|---|---|---|---|---|---|
| vsh · F4.1 · bench | What does it take for a kind to change? | set three things — spread, how much the beak matters, likeness of young to parents — and take one away | the row of birds shifts only when all three are there | "The strongest survive, so the kind improves" | birds perched along a giant ruler, a living graph |
| case · F4.2 · landscape | Did anyone ever see it happen? | set the rain, live through 1977, catch and measure | small seeds go, birds go, the average beak moves in two years | "Evolution is too slow to see" | an island in drought with every bird on it |
| differential · F4.3 · landscape | Is it only about staying alive? | be the bird: peck moths off a bark; set how many eggs each kind lays | their own pecks change next year's moths | "Survival is all"; "nature chooses on purpose" | a trunk you have searched and the moth you missed |
| populations · F4.4 · particle (time) | Did the birds grow bigger beaks? | ring some birds, follow each year by year | each life is a straight rod; the whole bundle leans | "Individuals adapt by trying" | a thousand straight rods, a leaning bundle |
| explain · F4.5 · landscape + bench | How would I prove it? | test four islands with the same shift and different causes | the evidence, not the shift, tells them apart | "Any change is natural selection" | an egg from one nest hatching in another |

## 8F-4 a · `vsh` (F4.1) — "What does it take for a kind to change?"
**Hands.** 200 finches perch along a **giant ruler of beak depth**, stacked where many share a depth: a graph made of birds. The student drags the **seed gauge** (gold ring), a steel nutcracker that fixes how hard the only seeds left are. Birds that cannot open enough of them fly off.
The rest pair up, and their young land on the ruler. Repeat for up to ten generations.
**Seen.** 8–20 s a generation: birds leave, gaps open, pairs meet, chicks land near their parents, or far from them if likeness is set low. A brass pointer stands at the average; the old one leaves a mark.
**Why.** Three brass links hang in a chain under the ruler: *they differ* · *the difference decides who breeds* · *young take after parents*. Set any one to nothing and its link opens; the pointer stands still however many birds were lost.
**Wrong idea.** "If the weak die, the kind must improve." **Honest surprise.** Lose 85 % of the birds and *nothing* changes, if young do not take after their parents.
**One picture (this one).** The ruler seen from one end, birds heaped over 9 mm, the pointer's shadow falling on last generation's mark.
**Predict.** "Spread *1.0 mm*, the beak matters *a lot*, likeness of young to parents *0*. After one generation, the average beak will be…" · *deeper* · *shallower* · *the same*. Rule: change = likeness × (average of the birds that bred − average of all); under 0.05 mm is "the same". Why: names the open link.
Before the answer the links are all shown closed; none is marked.
**Controls.** Spread 0–1.5 mm · How much the beak matters: none to all · Seeds left: soft to hard (**gold ring**) · Likeness 0–1 (the island's is about 0.7) · Generations 1–10 · Birds 20–200. *Failure end:* spread 0: two hundred identical birds.
**Try this.** "Hard seeds, usual birds" · "Every bird alike" · "Beaks make no difference" · "Young unlike their parents" · "Soft seeds only".
**Guided step.** Ask: "Set likeness to 0 and run hard seeds. Many birds are lost. Why does the pointer come back?" Reveal: "The survivors did have deeper beaks, but their young did not take after them. *Natural selection* needs all three links."
**Problem.** "All birds average 9.4 mm. Those that bred average 9.9 mm. Young keep 0.7 of the difference. What will the young average?" (0.5 × 0.7 = 0.35, so about 9.8 mm. Mark "Stretch"; the words, not the symbols.)
**Simplified.** Generations do not overlap; one trait at a time; with 20 birds luck alone can move the pointer. Say so: that is real.
*Draw: the finch, once, well. Everything after uses it.*

## 8F-4 b · `case` (F4.2) — "Did anyone ever see it happen?"
**Hands.** Daphne Major, June 1976. The student sets **the rain for 1977** (gold ring on the cloud's gauge), lets eighteen months run, and does the fieldwork: sift a square metre for seeds, string a mist net, close the calipers on each beak caught.
**Seen.** 20–30 s. With 24 mm: green goes to brown; the small soft seeds are eaten first and none are set; what is left is large and hard. 1,200 birds on the rock become 180, each a bird the student can point at. The two catches of calipers stand as two rows of beaks.
**Why.** A seed tray keeps pace: soft seeds vanish, spiny *Tribulus* stays. Tap one bird: it tries the seed; the beak opens it or gives up.
**Wrong idea.** "Evolution is too slow to see." **Honest surprise.** Two years. And in 1977 nearly nothing bred: the drought did not make deep beaks, it left them.
**One picture (this one).** The whole tuff cone from the air in December 1977, brown, and 180 birds you can count.
**Predict.** "1977 will bring *24 mm* of rain (1976 had 135). In 1978 the average beak will be…" · *deeper* · *shallower* · *the same*. And "Of 1,200 birds, how many are left?" · *about 1,000* · *about 600* · *about 200*. Rule: from the run at the chosen rain. Why: "Little rain, few new seeds; the soft ones went first; deep beaks can crack the rest."
Before the answer no 1978 figure, brown island or empty perch is on screen.
**Controls.** Rain in 1977, 0–1,359 mm (**gold ring**) · Month · Birds caught 10–89 · What to measure: beak depth / seeds / both · Show the real catches. *Failure end:* 0 mm (a "what if"): so few birds left that their average cannot be trusted.
**Try this.** "The rain that really fell" · "The same rain as 1976" · "The rain of 1983" · "Catch only ten birds" · "Open the Grants' notebook" (the 178 real beaks).
**Guided step.** Ask: "Catch ten birds, then 89. Which average would you publish?" Reveal: "The larger catch. Ten birds can miss by several tenths of a millimetre; the whole change is under one."
**Problem.** "Read the two rows: 9.47 mm in 1976 and 10.14 mm in 1978. By how much did the average change? What part of the birds was left, 180 of 1,200?" (0.67 mm; 15 %.)
**Simplified, say so.** Only the 24 mm run is history; every other rain is the model's answer and is labelled "what if". One published summary gives 9.2 mm before, 9.9 for the survivors that bred and 9.7 for their young: show survivors and young as separate rows.
*Draw: the island (terrain), cactus and seed plants as one swarm; the finch again.*

## 8F-4 c · `differential` (F4.3) — "Is it only about staying alive?"
**Hands.** The student **is the bird**. Real peppered moths, pale and dark, 40 on a trunk. They have 20 seconds; each click is a peck (gold ring = the beak). They choose the bark, lichen-pale or soot-dark, beforehand. The moths left lay eggs; next year's 40 are on the trunk. Play five years.
Second half: hand over the pecking, and set how many eggs each kind lays.
**Seen.** 20 s a year of real searching; then the trunk is re-dressed and the count of pale to dark reads out. A tray keeps every moth eaten and shows where it sat.
**Why.** After the year, "show me what I missed": the light slides across the trunk and the hidden ones throw a shadow.
**Wrong idea.** "Nature picks on purpose"; "only survival counts". **Honest surprise.** You did it, without meaning to. And a moth that lives all year and leaves no eggs counts for nothing.
**One picture (this one).** A pale moth on lichen, wings flat, right under the pointer, missed.
**Predict.** "Bark: *soot-dark*. Half the moths are pale. After you hunt, which kind will be the larger share next year?" · *pale* · *dark* · *about half and half*. Eggs: "Dark moths live twice as long, pale moths lay *four times* the eggs. Next year?" · same three. Rule: share × (survived) × (eggs), from the **student's own** pecks; within 5 points = half and half. Why: reads back their tray.
If the student pecks at random or not at all, the answer is "about half and half", and that is the best run of the class.
**The real check.** Majerus let out 4,864 moths near Cambridge, 2001–2007 (**checked** against the paper's table): birds took 963 of 4,522 pale (21 %) and 100 of 342 dark (29 %), and dark moths fell from 12 % of the wild ones in 2001 to 1 % in 2007.
**Controls.** Bark 0–100 % soot · Who hunts: you / a real bird's record / nobody · Beak (**gold ring**) · Eggs, pale and dark 0–400 · Share at the start 5–95 % · Years 1–10. *Failure end:* one kind lays no eggs: gone next year, however well hidden.
**Try this.** "Lichen bark" · "Sooty bark" · "Close your eyes and click" · "Long life, few eggs" · "Cambridge, 2001".
**Guided step.** Ask: "Hunt on lichen, then set eggs so the kind you ate most still grows. What did you have to do?" Reveal: "Give it more young. What counts is how many young grow up: living *and* breeding."
**Problem.** "Read the tray: 21 of 100 pale and 29 of 100 dark were eaten. Of 100 of each, how many are left to lay eggs?" (79 and 71.)
**Simplified.** Colour is set by one gene, dark winning over pale; the lab makes young copy the parents' shares. Real moths often rest high on branches, not on trunks. The moths are drawn from museum specimens at true size, about 4 to 6 cm across.
*Draw: the new form is the moth, flat; two paint jobs.* **Phone:** 20 moths, each at least a fingertip wide.

## 8F-4 d · `populations` (F4.4) — "Did the birds grow bigger beaks?"
**Hands.** The student **slips a leg ring** on any of the birds (gold ring on the stage: the bird in hand), up to eight, and measures each; then moves the year on and tries to catch the same ones again.
**Seen.** 12–25 s. Time runs away from the student like a floor from 1975 to 1979, height is beak depth. Every bird is a thin glass rod from the year it is full-grown to the year it is last seen. Short rods and long; the drought ends most of them at one wall; new ones start higher. The ringed birds' rods are lit, with the caliper reading at each year written on.
**Why.** Stand at one rod's end and look along it: dead level. Step back: the bundle leans. A brass strip follows the average.
**Wrong idea.** "They ate hard seeds, so their beaks grew." **Honest surprise.** *Nobody's beak changed.* The average moved because of who was still there and who was born.
**One picture (the best of the lab; light this one).** A thousand level rods, seen from the side, and the slope of the whole.
**Predict.** "This bird's beak measures *9.1 mm* in 1976. It cracks hard seeds all through 1977. If it is caught in 1978 it will measure…" · *more* · *less* · *the same, within a tenth*. Then: "And the average of *all* birds in 1978?" · *more* · *less* · *the same*. Rule: the rod is level (measuring error 0.1 mm); the average from the run, so with rain set to 1976's it is "the same".
Why: "A grown beak is bone in a horny case; its depth is set before the bird leaves its first year. Kinds change; birds do not." Before the answer only the ringed bird's first reading is drawn.
**Controls.** Bird in hand (**gold ring**) · Year 1975–1979 · Rain in 1977 · Birds shown: ringed / all / breeding · Caliper error 0–0.3 mm · Follow: grown birds / young too. *Failure end:* follow only birds that died in 1977: nothing to measure in 1978, and the lab says "not caught again".
**Try this.** "Ring one small beak" · "Ring eight at random" · "All rods" · "The same rain as 1976" · "A careless caliper" (0.3 mm: rods *seem* to wobble).
**Guided step.** Ask: "Look at the careless caliper. The bird went 9.1, 9.4, 9.0. Did its beak change?" Reveal: "No. It goes up *and* down by the size of the error. Measure twice."
**Problem.** "Four birds measure 8.8, 9.0, 10.2 and 10.4. The first two die. What was the average before, and what is it now? Whose beak grew?" (9.6; 10.3; nobody's.)
**Simplified.** Beak *length* does shift a little with the season as the tip wears; depth is used here because it is steadier (the scientist checks by how much). Birds that leave the island also end a rod.
*Draw: rods only, one swarm; the finch in hand is the one already made.*

## 8F-4 e · `explain` (F4.5) — "How would I prove it?"
**Hands.** Four islands, numbered. On every one the average beak rose by the same 0.5 mm in three years. The student has **six days** and chooses what to do with them: (1) catch *ringed* birds again; (2) **swap eggs** between a deep-beaked nest and a shallow one (gold ring on the egg) and measure the young; (3) sift seeds and read the rain book; (4) look for unringed newcomers; then pins one cause on each island.
**The hidden causes.** *Selection* (hard seeds, deep beaks bred more) · *Food* (a rich year: all young grow larger; not passed on) · *Newcomers* (larger birds flew in) · *Luck* (12 birds left after a storm that took no notice of beaks). Dealt afresh each time.
**Seen.** 15–30 s an island. The best test is the egg: in a borrowed nest the chick grows the beak of the parents that **laid** it, or, on the food island, of the table it was fed at. Each result lands as a real object on the student's case board: egg card, seed vial, ring, page. Then "run three more years at the old weather": selection's gain mostly stays, food's gain falls straight back.
**Wrong idea.** "Any change in a kind is natural selection." **Honest surprise.** Four islands, one identical graph, four causes. A graph of the average cannot tell you why.
**One picture (this one).** Two nests side by side in the cactus, one odd egg in each.
**Predict.** "On island *2* you swap eggs. The chick from the *deep-beaked* parents grows up in the *shallow-beaked* nest. Its beak will be nearer to…" · *the parents that laid it* · *the parents that fed it* · *halfway* · *cannot tell yet*. The island's food card is face up, so it can be reasoned. Rule: from that island's cause. Why: what the swap separates.
**Controls.** Island 1–4 · Test · Egg swapped (**gold ring**) · Birds or nests used 2–40 · Years run on 0–5 · Pin a cause. *Failure end:* two nests only: the answer card reads "too few to say".
**Try this.** "Island 1" · "Island 2" · "All four, same graph" · "Swap two eggs only" · "Daphne, 1984 to 1986".
**The real close.** After the rains of 1983 small soft seeds lay everywhere (about 1,800 to 300 for large by 1984) and selection ran the *other way*, −0.16. "Better" depended on the seeds.
**Guided step.** Ask: "Which three pieces of evidence must you have before you may say 'natural selection'?" Reveal: "The birds differed; the difference was passed on; and it changed who left young. The same three links as in the first tab."
**Problem.** "Write it in three sentences for island 3: what changed, your two best pieces of evidence, why the other causes fail." (Marked against a short list, not by a sum.)
**Simplified, say so.** The islands are invented. Nobody swapped eggs on Daphne, which is protected; the test was done with song sparrows in Canada (Smith & Dhondt 1980; later reviews say it ruled out upbringing as the cause of the likeness; the scientist reads the paper itself for the design and the beak figures).
*Draw: two nests and eggs; the island and finch again. No other animal.*

## 8F-4 · What the model needs (for the scientist)
1. **Files**: Zenodo 5016741 (Grants' book data): Fig. 04-05 (birds, seeds, hardness by month), 04-13 (small and large seeds by year), 04-14 (selection on six traits), 03-01, 03-02 and 03-03 (young against parents), 07-01 (rain); `Sleuth3::case0201` (178 beaks). Check units and captions in the book: the teacher read numbers, **not the captions**. The seed column is probably grams per square metre; confirm before printing a unit. Check the licence.
2. **Likeness**: slope 0.72 from 413 families (1976 alone 0.78). Slope and spread go into `vsh`.
3. **Who survives**: a curve of survival against beak depth and seed hardness that gives 15 % survival. Published accounts disagree on the shift: +0.63 of a spread (Grants' file); 9.2 → 9.9 mm among adults, 9.7 for young (Open University page); 9.47 → 10.14 in the two catches; 9.42 → 9.96 on teaching sites (primary not seen). Read Boag & Grant 1981 (Science 214: 82) and choose one, with the reason.
4. **Rain to seeds to birds**: fit 24 mm; treat all other rains as a "what if", with a run at 137 mm that changes the beak by less than 0.1 mm and a wet run that favours small beaks.
5. **Moths**: Cook, Grant, Saccheri & Mallet 2012 (Biol. Lett. 8: 609, PMC3391436), Table 1, totals as above (they add to 4,864); 9 % lower daily survival of dark moths; eggs per female.
6. **Rods**: life spans of birds; how steady grown beak depth is from year to year; error of a caliper.
7. **Egg swap**: size of the parent–young likeness with eggs exchanged, song sparrows; a food effect strong enough to give 0.5 mm; test that the four islands really give the same three-year rise and different test results.

---

# 8F-5 · Artificial Selection and Adaptation — `g8f-breeding` (F5.1–F5.5)

One story: the student picks the ears → the same thing happens with nobody picking → three ways to move one gene → a hundred years of
picking, generation by generation → what the next ten years will give. Two real series carry the lab: **teosinte to maize** and the
**Illinois experiment, begun 1896 and still running**.

**The Illinois numbers** (Dudley 2007, *Crop Sci.* 47: S20–S31, read by the teacher 23 December 2026; the scientist reads it too).
Begun 1896 by C. G. Hopkins on the maize variety Burr's White, about **4.7 % oil** and **10.9 % protein**. Four lines: high oil, low oil, high
protein, low protein. Each generation the breeder keeps **about one ear in five** (lately 12 ears of 60). By 2005: **106 generations** of
picking for high oil. Oil in the high line, generation 65 to 100: **16.1 % → 22.4 %**. Gain a generation in the high-oil line: **+0.22 % in
generations 0–9**, still **+0.16 % in generations 59–100**. The low-oil line: **−0.21 % a generation at first**, then **−0.01 %, which is no
change at all** — it stopped. How much of the ear-to-ear difference is passed on fell from **0.50** in the first nine generations to **0.08** by
generation 88. Difference between the high and low oil lines: 4.7 % at 10 generations, 8.4 % at 28, 14.4 % at 50.

**Words.** *Version of a gene* = allele; say "the high-oil version". *How much is passed on* = heritability; never the word itself in a
readout. *Breeding* = choosing which plants or animals become parents.

| Set-up | A student asks | They do | They see | Wrong idea caught | Picture |
|---|---|---|---|---|---|
| breeding · F5.1 · bench + field | Who made corn? | walk a field of teosinte and pick the ears to sow again, year after year | a grassy spike with 7 hard-cased seeds becomes a cob | "Corn has always been corn"; "farmers designed it" | the teosinte spike and the cob of maize, in one hand |
| same · F5.2 · field, two halves | Is breeding different from nature? | pick in one field; let drought pick in the other; set both to take the same share | the two lines move together, step for step | "Artificial selection is not real evolution" | two fields, one graph, two lines on top of each other |
| technology · F5.3 · bench | Can we not just put the gene in? | move one known gene three ways: cross, read the seedlings' DNA, edit the letter | years and plants counted; what else came along is shown | "Gene editing changes the whole plant" | one seedling's DNA read in a tray of 400 |
| track · F5.4 · field + store | How far can picking go? | be the breeder of 1896: keep 12 ears of 60, a hundred times | oil climbs for a century; the low line stops dead | "Selection goes on for ever"; "it must stop soon" | a hundred glass jars of kernels, 1896 to 2005 |
| predict · F5.5 · bench | What will the next ten years give? | set the share kept and how alike the young are, then predict | their line against the real one; the floor of the low line | "A prediction is a guess" | the student's drawn line laid over a century of dots |

## 8F-5 a · `breeding` (F5.1) — "Who made corn?"
**Hands.** A field of **teosinte** in the Balsas valley of Mexico. The student walks between the plants, and each year **picks ears into a
basket** (gold ring: the ear in hand); only what they pick is sown next year. Eight to ten rounds, each 8–12 s. They may also split the basket:
"pick the biggest" / "pick the ones whose seeds I can get out".
**Seen.** Year 0: a many-branched grass; each spike holds about **7 to 12 seeds in two ranks**, each sealed in a stony case the student's thumb
cannot open; a stone and a hand-mill on the bench crack them. Pick for loose seed and within a few rounds the cases open; pick for size and the
spike lengthens and the ranks double, then double again. The plant also draws in: many tillers become one stalk. By round ten, a cob the student
can hold against the first spike. A tally keeps every ear's seed count, so the change is counted, not asserted.
**Why.** Two cards on the bench, turned over only when their change appears: *the case opened* (the gene **tga1**: between maize and teosinte there
are **seven fixed letter differences in a 1,000-letter stretch**, one of which changes a bead; Wang & Doebley 2005, *Nature* 436: 714) and *one
stalk instead of many* (**tb1**). Each shows the share of plants carrying the version, rising round by round.
**Wrong idea.** "Corn was always corn", and "people invented it on purpose." **Honest surprise.** Nobody planned it: each year somebody simply
sowed the seed that was easiest to eat. And it is still **the same species** — maize and teosinte cross and give fertile young.
**One picture (light this).** The hand holding both: a 7-seed teosinte spike the size of a finger, and a cob.
**Predict.** "You will sow only the ears whose seeds come out *easily*, for *ten* rounds. The hard case is in about *half* the plants now. After
ten rounds it will be in…" · *about half, as now* · *fewer than one in ten* · *none at all* · *more than now*. Rule: from the share in the model at
round 10. Why: "You chose the parents; the cases they carried are what the field inherits." Before the answer the cards are face down and no
share is drawn.
**Controls.** What you pick for: seeds that come out / biggest ear / most ears / nothing (**the honest none**: pick at random) · Ears kept of 60,
3–60 · Rounds 1–12 · Field 200–2,000 plants · Show: the plants / the two gene cards / both. *Failure end:* pick at random, or keep all 60: ten
rounds and the field is as it was.
**Try this.** "Pick for seeds that come out" · "Pick for the biggest ear" · "Pick at random" · "Keep only 3 ears of 60" · "Nine thousand years in
ten rounds".
**Guided step.** Ask: "Pick at random for ten rounds. Why does nothing happen, when just as many plants were thrown away?" Reveal: "Throwing
plants away is not choosing. Only picking *by a difference* moves the field."
**Problem.** "Read the tally: the first spike held 8 seeds, the cob holds 480. How many times more seed, and how many rounds did it take?"
(60 times; read the counter.)
**Simplified, say so.** Ten rounds stand for about **9,000 years** and hundreds of generations; the stage says so on the clock. Five regions of the
genome carry most of the difference, not two; we draw the two that can be seen. Real teosinte seeds vary; ours follow the published range.
*Draw: the new form is the teosinte plant and its spike; the cob is the same form at another setting.*

## 8F-5 b · `same` (F5.2) — "Is breeding different from nature?"
**Hands.** One field cut in two by a fence, the same plants on both sides. **Left:** the student picks the ears to sow. **Right:** nobody picks —
the student instead sets what the weather does (a dry year, or birds that take the seeds that lie loose). A dial sets **the share that becomes
parents on each side**, and the student is asked to make the two sides match.
**Seen.** 10–20 s a round. Left: a basket, a hand. Right: plants wither and are not sown, or birds work the rows. Under each field a bar shows
the share of plants carrying the loose-seed version; one graph holds both lines. When the shares kept match, **the two lines lie on top of each
other** and the student can no longer tell which field is which from the graph alone.
**Why.** Three brass links again, as in 8F-4: *they differ · the difference decides who becomes a parent · the young take after their parents.*
Only the third box on a card differs: "who does the choosing — a person, or the weather".
**Wrong idea.** "Breeding is not evolution"; "nature chooses what is best, people choose what they like." **Honest surprise.** The graph cannot
tell them apart. What differs is the *reason*, not the machinery — and a breeder can choose something that would kill a wild plant (a cob whose
seeds cannot fall off at all: maize cannot sow itself, and the stage shows a cob left in the ground doing nothing).
**One picture (this one).** The fence, the two fields, and one line where the student expected two.
**Predict.** "You keep *1 in 5* on the left. On the right the drought leaves *1 in 5* alive, and it takes the same kind of plants. After five
rounds the two sides will be…" · *the same* · *the left much further on* · *the right much further on*. Rule: compare the two shares; within
3 points = the same. Why: "Same spread, same share kept, same likeness — so the same move." Before the answer only one round is drawn.
**Controls.** Share kept, left 1–60 of 60 · What the right-hand field faces: drought / birds / nothing · Share the right field leaves · Rounds
1–10 · What the student picks for. *Failure end:* "nothing" on the right: the right line stays flat while the left climbs — the control that shows
the choosing is what matters.
**Try this.** "Both one in five" · "The student keeps more" · "Drought alone" · "Nobody picks on either side" · "A cob that cannot drop its seed".
**Guided step.** Ask: "Make the two fields move together. What did you have to match?" Reveal: "The share that became parents. Choosing is
choosing, whoever does it. We call it *artificial* selection when a person is the chooser."
**Problem.** "The left field kept 12 ears of 60 and the right lost all but 12 plants in 60. What share became parents in each? Should their
lines differ?" (Both 20 %; no.)
**Simplified.** One trait, one gene, no overlap of generations; the weather's choosiness is set by the student, which real weather is not.
*Draw: no new form; the teosinte field twice, a fence, a basket, birds as a small swarm.*

## 8F-5 c · `technology` (F5.3) — "Can we not just put the gene in?"
**Hands.** One job, three benches. A known version of a gene — resistance to a leaf disease — sits in a wild relative; the student must get it
into the farm variety. They pick a bench and run it. **Bench 1, cross and sow:** cross, then cross the young back to the farm variety, over and
over; each round the student chooses which seedlings go on, by **looking** at the leaves. **Bench 2, read the DNA:** the same crossing, but a
tray of 400 seedlings is read and the student picks by what the reading says (gold ring: the tray). **Bench 3, edit:** change the letters in the
farm variety itself.
**Seen.** 10–25 s a round. A bar beside each bench counts **years** and **plants grown**. The telling picture is a strip of the chromosome under
each seedling: with crossing, the wanted gene arrives **with a long stretch of its wild neighbours still attached**, and that stretch shrinks only
slowly, round after round (a small cob, a bitter leaf, comes with it). Reading the DNA lets the student find the one seedling in hundreds whose
stretch is already short: six years instead of fifteen. Editing changes the letters and nothing travels with them — but it needs the exact letters
to be known first, and the bench shows the gene being found by the other two methods in the first place.
**Wrong idea.** "Gene editing rewrites the whole plant"; "crossing is natural, so it is a small change." **Honest surprise.** Ordinary crossing
moves **far more** DNA than editing does.
**One picture (this one).** Four hundred seedlings in a tray, each with its own chromosome strip lit beneath it, one of them short and bright.
**Predict.** "You will take the gene across by *crossing and looking*, for *six* rounds. How much of the wild plant's DNA will still be in the
farm variety?" · *none* · *a short stretch beside the gene* · *about a tenth of everything* · *half of everything*. Rule: from the model's
stretch length at that round. Why: "DNA travels in blocks. What sits beside the gene comes with it until a break falls between them."
**Controls.** Method · Rounds or years 1–20 · Seedlings grown per round 20–2,000 · What you can measure: the leaf only / the DNA · Cost shown:
years / plants / both. *Failure end:* 20 seedlings a round with DNA reading: no short stretch is ever found, so the cheap test is wasted.
**Try this.** "Cross and look" · "Cross and read the DNA" · "Edit the letters" · "Twenty seedlings only" · "All three side by side".
**Guided step.** Ask: "Bench 3 is the quickest. Why could nobody have used it in 1896?" Reveal: "You must know which letters to change. Reading
DNA at all is about fifty years old; the first maize genome was read in 2009."
**Problem.** "Read the counters: years and plants for each bench. Which costs least in years, and which in plants? Are they the same bench?"
(Two readings each, compared.)
**Care.** This set-up says what each tool *does*, not whether it should be used; the notes carry one line that countries decide this differently
and that both the gains and the worries are real. No brand names.
**Simplified, say so.** Block lengths follow a textbook rule for how often DNA breaks between neighbours, not a real genome map; disease
resistance is drawn as one gene when many are several.
*Draw: seedlings in a tray (one small plant form, repeated), a chromosome strip, a bench. No new animal.*

## 8F-5 d · `track` (F5.4) — "How far can picking go?"
**Hands.** The student takes Hopkins's place in 1896. A bench of **60 ears**, each with its oil reading on a card beside it; the student **lifts 12
into the keep-tray** (gold ring: the ear in hand) and turns the year. A store behind them fills with one glass jar of kernels a generation. They may
run the low line as well, picking the 12 *lowest*. "Run on to 1996" plays the rest at speed.
**Seen.** 8–20 s a generation. The ears of each new year come up a little oilier; the spread of the 60 narrows as the years pass, and after fifty
generations the student has to look hard to find 12 that differ. The pointer on the wall chart climbs: 4.7 % at the start, 16.1 % by generation 65,
**22.4 % by generation 100** — and it is still climbing. The low line falls to about 1 % and then **stops**, however carefully the student picks;
its ears are all alike.
**Why.** A counter beside the chart shows how much of the ear-to-ear difference is passed on: **0.50** at the start, **0.08** by generation 88. A
rack of version-counters shows the high-oil versions going from few to nearly all — and when they are all at the top, picking has nothing left to
work with. That is why the low line stopped: at nearly zero oil there is no lower to go, and the versions that would take it there are gone.
**Wrong idea.** "Selection must run out quickly"; "it can go on for ever." **Honest surprise.** Both are wrong, in the same experiment: after **more
than a hundred generations** the high line is still rising, and the low line stopped more than fifty years ago.
**One picture (this one).** The store: a hundred labelled jars, 1896 at one end and 2005 at the other, the kernels visibly oilier along the row.
**Predict.** "Oil is now *16.1 %* at generation *65*. You keep the 12 oiliest ears of 60 for *35* more generations. Oil will then be…" · *about
16 %, it has stopped* · *about 22 %* · *about 40 %* · *it will fall back*. And for the low line at generation 65: same options, with *about 1 %,
it has stopped* right. Rule: from the line's run. Why: gives the gain a generation and whether versions were left.
**Controls.** Line: high oil / low oil / high protein / low protein · Ears kept of 60, 1–30 (**gold ring** on the ear) · Generations 1–110 ·
Show: the ears / the version rack / the store · Start again from Burr's White. *Failure end:* keep all 60: a flat line for a century.
**Try this.** "Keep the 12 oiliest" · "Keep all sixty" · "The low-oil line" · "Keep only the single best ear" (quick at first, then the plants
are too alike and ill) · "A hundred years at speed".
**Guided step.** Ask: "Run the low-oil line to generation 100. You are picking as hard as ever. Why has it stopped?" Reveal: "Look at the rack:
the versions that lower oil are already in every plant. Picking can only sort what is there — and oil cannot go below nothing."
**Problem.** "Read the chart: 16.1 % at generation 65 and 22.4 % at generation 100. How much is that per generation?" (6.3 ÷ 35 ≈ 0.18 % a
generation.)
**Simplified, say so.** One ear's reading stands for a whole plant; the real experiment also had years lost to weather and changes of method, and
the plants became closely related (inbred) as the years passed, which the version rack shows but the model keeps simple.
*Draw: ears and kernels on a bench, jars on a shelf. The field of `breeding` serves behind.*

## 8F-5 e · `predict` (F5.5) — "What will the next ten years give?"
**Hands.** The chart from `track`, but the line stops at a generation the student chooses. They read two numbers off the bench — **the average of
the 60** and **the average of the 12 they kept** — set a dial for **how much the young take after their parents**, then **drag a straight rule**
(gold ring) out across the next ten generations to say where they think it goes. The real dots are then laid over it.
**Seen.** 10–20 s. The student's line and the real one; the gap between them is read in oil per cent. Run it at generation 5 and the rule fits
well. Run it at generation 90 with the same dial and it runs far above the dots — because by then the young take after their parents much less.
Set the dial to what the counter says now (0.08) and the fit comes back.
**Why.** The prediction is three readings and one multiplication, shown in words: *what you gain = how much is passed on × how much better the ones
you kept were.* The equation goes behind "Go deeper".
**Wrong idea.** "You cannot predict evolution"; "the same rule works for ever." **Honest surprise.** You can predict it — ten generations ahead,
in a real experiment — but only if you measure how alike parents and young are *now*.
**One picture (this one).** The straight rule laid across a century of real dots, meeting them, or sailing over them.
**Predict.** "At generation *90* the 60 ears average *20.6 %* and the 12 you kept average *22.6 %*. The young take after their parents by *0.08*.
What will the next generation average?" · *about 20.6 %, no change* · *about 20.8 %* · *about 22.6 %* · *about 24 %*. Rule: average + dial ×
(kept − average), rounded. (0.08 × 2.0 = 0.16, so 20.8 %.) Why: "Only part of what made those ears oilier is passed on; the rest was sun, soil and
luck." Before the answer the rule is not drawn and the next dot is hidden.
**Controls.** Generation to start from 1–100 · Ears kept of 60 · Dial, 0–1 · Generations ahead 1–20 · Line · Show the real dots: on/off.
*Failure end:* dial at 0: the rule lies flat and the real dots climb away from it, which is the honest "no difference" case.
**Try this.** "Predict from generation 5" · "Predict from generation 90" · "Use the dial the counter shows" · "Twenty generations ahead" ·
"The low-oil line at generation 90".
**Guided step.** Ask: "Use 0.50 at generation 90. How far out are you after ten generations, and why?" Reveal: "Far too high. 0.50 was true in
1900. The plants are much more alike now, so less of each ear's advantage is passed on."
**Problem.** "A breeder keeps ears averaging 1.5 % above the field, and 0.2 of that is passed on. How much will the next generation gain, and how
many generations to gain 1 %?" (0.3 %; about three or four. Mark "Stretch".)
**Simplified, say so.** The straight-rule method is exact only for one trait and one generation at a time; the lab tells the student that real
breeders redo this sum every year for just that reason.
*Draw: a chart board, a brass rule, the bench. Nothing new.*

## 8F-5 · What the model needs (for the scientist)
1. **Illinois**: Dudley 2007 (*Crop Sci.* 47: S20) and Dudley & Lambert 2004. Reproduce as tests: start 4.7 % oil and 10.9 % protein; high-oil
   gain +0.22 %/generation at generations 0–9 and +0.16 % at 59–100; low-oil −0.21 % then −0.01 % (stopped); oil 16.1 → 22.4 % from generation 65
   to 100; how much is passed on 0.50 → 0.08; high−low oil difference 4.7 % at 10 generations, 8.4 % at 28, 14.4 % at 50; 106 generations by 2005.
   The ear-by-ear raw data, 1896–2004, is published by the University of Illinois: use it if the licence allows, else fit to these means.
2. **A picking model** that gives all of the above from one mechanism: many small-effect versions (the paper estimates 54 for oil), their
   frequencies rising, variation and so heritability falling, and a floor at zero oil. It must also reproduce "keep all 60 → no change" and
   "keep 1 of 60 → faster, then stuck".
3. **Teosinte**: ear seed counts and ranks for teosinte and maize, plant height and number of tillers, seed-case hardness; **tga1** (Wang &
   Doebley 2005, *Nature* 436: 714: one gene, a 1 kb region, seven fixed differences) and **tb1**; the Balsas date, about 9,000 years.
4. **The three methods**: how fast the stretch beside a gene shrinks with backcrossing (a standard genetics rule, cited), typical years and plant
   numbers for crossing, marker-assisted selection and editing. Mark every cost figure an estimate unless a source is found.
5. **The straight rule**: gain = (how much is passed on) × (kept average − field average); test it against the Illinois series at generations 5,
   40 and 90, and report where it fails.


---

# 8F-6 · Population, Consumption and Impact — `g8f-impact` (F6.1–F6.5)

One story: how many of us → how much each of us uses → what the two together do → what that costs other species → what can be done, and what each
choice costs. MS-ESS3-4 asks for evidence that rising population **and** per-person use both matter. Nothing here is about blame: every set-up
names a trade-off, and the student makes the choice.

**The real numbers** (World Bank open data, read by the teacher 23 December 2026; the scientist re-pulls and freezes them).
World population passed **3 billion in 1960, 4 in 1975, 5 in 1987, 6 in 1999, 7 in 2010, 8 in 2023**; **8.14 billion in 2024**. Carbon dioxide per
person in 2023 (tonnes a year): **world 4.68 · United States 13.71 · China 9.23 · India 2.10 · Nigeria 0.55**. Populations in 2023: United States
337 million, China 1,411 million, India 1,438 million, Nigeria 228 million. Multiplied out: world about **37.7 billion tonnes** a year; the United
States holds **4.2 %** of the world's people and Nigeria **2.8 %**, and the United States releases about **37 times** as much as Nigeria in all.

**Words.** *Per person* for per-capita; *how much each person uses* for affluence; *how much is used to make one thing* for technology. "I = P × A × T"
appears only behind "Go deeper"; on the stage it is three dials and a tower of blocks.

| Set-up | A student asks | They do | They see | Wrong idea caught | Picture |
|---|---|---|---|---|---|
| population · F6.1 · bench (counting hall) | How many people are there really? | pour and count beads, one for each million, year by year | a trough fills to 8,140 beads; the doubling times shorten, then stretch | "It keeps doubling for ever" | 8,140 beads in a trough, countable, one lifetime's worth added |
| consumption · F6.2 · bench | Isn't it just that there are too many of us? | build each country's tower: people × use each · set the dials | 337 million people out-top 1,438 million | "Impact is only about numbers" | two towers: a short, fat country beside a tall, thin one |
| argue · F6.3 · bench | How do I argue this without shouting? | pick three pieces of evidence from a drawer for a claim; the other side answers | a claim stands or falls on the stage, not on who says it | "Any number supports any claim" | one claim card with three real data cards pinned under it |
| biodiversity · F6.4 · landscape | If we leave a park, is that enough? | cut the forest and keep a reserve of your chosen size, then wait 25 years | birds counted, one by one, leaving the small reserve | "Any reserve saves the species in it" | a 1-hectare square of trees with the birds counted out of it |
| manage · F6.5 · landscape + bench | What should we actually do? | spend a fixed budget on four options and run thirty years | every gain shows its cost; nothing is free | "There is a right answer with no cost" | the four dials set, and the one thing the student gave up |

## 8F-6 a · `population` (F6.1) — "How many people are there really?"
**Hands.** A counting hall: a long brass trough with a scale along it, and a hopper. **One bead = one million people.** The student turns the
**year wheel** (gold ring) and the hopper pours the beads for that year; they can stop at any year and count a section by eye (the trough is ruled
in hundreds). A second, shorter trough holds **one country** at the same scale.
**Seen.** 10–25 s. 1804: a single bead and a mark. 1927: two. 1960: three. Then the pouring quickens — 1975 four, 1987 five, 1999 six, 2010 seven,
2023 eight — and the student can see the gaps between marks **shortening** (123 years, then 33, 15, 12, 12, 11, 13). After 2023 the hopper slows:
the pour to the next billion is taking longer than the last. A tape beside the trough shows the years between billions as lengths, so the slowing is
read, not stated.
**Why.** A side panel shows what is actually happening: **how many children a woman has** falling in almost every country, while **how long people
live** rises, so the number still grows for decades after the first falls. Two taps, in and out, feed the trough.
**Wrong idea.** "It doubles for ever"; "the growth is all from more babies being born." **Honest surprise.** The world's growth **rate** peaked
about 1963 and has been falling ever since — while the number kept climbing. A falling rate and a rising number at the same time.
**One picture (this one).** The full trough: 8,140 beads, with the 1,000 or so poured since the student's parents were born lit a different colour.
**Predict.** "It took *123* years to go from 1 billion to 2, then *33*, *15*, *12*, *12*, *11*. How long will the step from 8 billion to 9 take?"
· *about 6 years* · *about 12 years* · *about 15 years* · *it will never reach 9*. Rule: from the loaded projection at the current settings. Why:
"The steps stopped shortening around 1990. Fewer children per family is now pulling the other way." Before the answer the trough is poured only to
the chosen year and the tape beyond it is blank.
**Controls.** Year 1800–2100 (**gold ring** on the wheel) · Country or world · Children per woman 1.0–6.0 · How long people live 40–90 years ·
Beads: 1 = 1 million / 1 = 10 million · Show the two taps. *Failure end:* about 2.1 children per woman and the trough stops filling — the honest
"no growth" case, which several countries are already at.
**Try this.** "1800 to today" · "The years between billions" · "Two children per family from now" · "One country" · "What the United Nations expects".
**Guided step.** Ask: "Set children per woman to 2 — about replacing the parents — from today. Does the trough stop filling at once?" Reveal:
"No. It fills for another fifty years or so: there are so many young people already alive that births outnumber deaths for a long time yet."
**Problem.** "Read the marks: 1 billion in 1804, 8 billion in 2023. How many years, and how many times more people?" (219 years; 8 times.)
**Simplified, say so.** Dates before 1950 are estimates with real disagreement (1804 is the usual figure, give or take years); future years are a
projection, labelled as such on the trough; the beads are drawn as a swarm but the count on the scale is exact.
*Draw: beads (one swarm), a brass trough, a hopper, a wheel. No new form.*

## 8F-6 b · `consumption` (F6.2) — "Isn't it just that there are too many of us?"
**Hands.** A bench with four tower-builders side by side, one per country. Each tower is built from three dials the student can turn: **how many
people** (beads from the last set-up), **how much each person uses**, and **how much is used to make one thing**. The tower that results is the
country's impact, and a pan balance at the end weighs any two against each other. Gold ring: the middle dial.
**Seen.** 8–20 s. The student loads the real figures and the towers build block by block, each block a fixed amount of carbon dioxide. India and
China have nearly the same number of people (1,438 and 1,411 million) and very different towers (3.0 against 13.0 billion tonnes). The United
States, with **a quarter** of India's people, builds a tower **one and a half times** India's. Nigeria, with 228 million people, builds a tower so
short that 37 of them would be needed to match the United States.
**Why.** Each tower is openly three dials multiplied: the stage shows the three numbers and the product, and turning any one dial changes the tower
in front of the student's eyes. Halving people and halving use each do the same thing to the tower — which is the whole point.
**Wrong idea.** "Impact is just population"; "if everyone used less it would be solved whatever the numbers" (both halves of the same error).
**Honest surprise.** More people does not have to mean more impact, and fewer people does not have to mean less: Nigeria's 228 million and
America's 337 million are not far apart in number, and 37 times apart in effect.
**One picture (this one).** The short wide tower and the tall narrow one on the pan balance, tipping the way nobody expects.
**Predict.** "India has *1,438* million people and each releases *2.1* tonnes a year. The United States has *337* million, each releasing *13.7*.
Whose total is larger?" · *India* · *the United States* · *about the same*. Then: "Which would cut the world's total more: India's people using
*one tonne less each*, or America's using *one tonne less each*?" · *India* · *the United States* · *about the same*. Rule: multiply at the current
settings; within 10 % = about the same. Why: shows both products. (The second answer is India, 1.44 against 0.34 billion tonnes — and the first is
also worth saying aloud: 3.0 against 4.6.) Before the answer no tower is built and the readouts show the dials only.
**Controls.** Country, four · People (millions) · Use per person 0–20 tonnes (**gold ring**) · How much is used to make one thing, 0.2–2 × today ·
What is counted: carbon dioxide / water / land · Compare: any two countries. *Failure end:* use per person at 0: a tower of no blocks, whatever the
number of people.
**Try this.** "The real figures for all four" · "India and the United States" · "Nigeria thirty-seven times" · "Everyone at the world average" ·
"Cleaner ways of making things".
**Guided step.** Ask: "Set every country to the world average of 4.68 tonnes a person. What happens to the world's total?" Reveal: "It barely
moves — the same people are still there. Three dials: the number of people, what each uses, and how cleanly it is made. The total needs all three."
**Problem.** "Read the dials: 337 million people at 13.71 tonnes each. What is the total, in billions of tonnes?" (4.6 billion. Then: how many
Nigerias?)
**Simplified, say so.** Only carbon dioxide from fuel and cement is counted, not everything a country does; goods made in one country for another
are counted where they are made, and the stage says so in one line, because it changes who looks worst.
*Draw: blocks (one swarm), dials, a pan balance. No new form.*

## 8F-6 c · `argue` (F6.3) — "How do I argue this without shouting?"
**Hands.** A claim card is set on the stand — for example, *"The world's impact is rising only because there are more people."* A drawer below
holds **fifteen real data cards** (each a graph or a figure the student has already met in tabs 1 and 2, with its source printed on it). The
student **pins three** under the claim (gold ring: the card in hand). The bench then does two things: it checks whether each card is **about** the
claim, and it lets the other side pin two cards of its own.
**Seen.** 8–20 s. A pinned card lights green when it bears on the claim, amber when it is true but about something else (a favourite trap: a card
showing the population rising is true and does *not* support this claim on its own), red when it contradicts the claim the student is defending.
The answering cards swing a beam balance above the stand. The student may then **re-word the claim** from a short list to make it one the evidence
can carry: *"…because there are more people **and** because each person uses more."*
**Why.** The lab makes the standard of argument visible: claim · evidence · why the evidence bears on the claim. The beam settles, it is not
declared.
**Wrong idea.** "Any number supports any claim"; "an argument is won by the strongest feeling." **Honest surprise.** The student's own first claim
usually cannot be defended with the real cards — and the fix is to narrow the claim, not to find louder numbers.
**One picture (this one).** The claim on the stand with three data cards pinned under it and the beam just tipping.
**Predict.** "You will defend *'the rise is only about numbers'* with the card *'world population tripled since 1960'*. How will the bench mark
that card?" · *it supports the claim* · *it is true but does not settle it* · *it argues against the claim* · *it is not true*. Rule: from the card
and claim at hand. Why: "Population tripled and the total rose more than that: the extra must come from somewhere else." Before the answer no card
is lit and the beam is held level.
**Controls.** Claim, five of them · Cards pinned 1–3 · The other side: silent / answers · Which drawer: population / use per person / species /
energy · Re-word the claim. *Failure end:* three amber cards: the beam will not move at all, and the readout says "nothing here is about your
claim".
**Try this.** "Only numbers" · "Only rich countries" · "Both together" · "Let the other side answer" · "Re-word until it stands".
**Guided step.** Ask: "Pin the three best cards you can find for 'only numbers'. Can you make the beam settle on your side?" Reveal: "No, and that
is the result. A claim the evidence cannot carry has to change. The one that stands is: both the number of people and what each person uses."
**Problem.** "Your claim is marked 'not supported'. Write the one change to the claim that the cards you pinned would support." (Marked against a
short list.)
**Simplified.** Every card carries a real source and a date; the bench's marking is a stored judgement by the writers, and the stage says so, with
the reason shown for each card so a student can disagree with it out loud.
*Draw: cards, a stand, a beam balance, a drawer. No new form; the graphs are the ones already drawn.*

## 8F-6 d · `biodiversity` (F6.4) — "If we leave a park, is that enough?"
**Hands.** A square of Amazon forest north of Manaus, drawn from the **Biological Dynamics of Forest Fragments Project** (begun 1979): the real
experiment in which **11 patches — five of 1 hectare, four of 10, two of 100 —** were left standing as the forest around them was cleared. The
student **drags the edges of the reserve** (gold ring on a corner) to set its size, clears the rest, and runs 25 years. Before and after, they
**count the birds** with a mist net at a station in the reserve: real captures, one bird at a time, each identified and tallied.
**Seen.** 15–30 s. The clearing happens in seconds; the reserve stands. Then the years run: the edge dries and the big trees along it fall; the
understorey birds that follow army ants are the first to go — the counter ticks down one species at a time, and the stage names each one as its
last individual leaves. In 1 hectare, **over 30 %** of species are gone, up to 70 % by 25 years in the smallest; in 100 hectares, under about
**10 %**. Some return when young forest grows back between the patches, and the counter goes up again — which the student can turn on and off.
**Why.** A second panel draws the rule the counts obey: **species kept = (share of area kept) raised to about one quarter**. Keep a tenth of the
forest and you keep a little over half the species; keep a hundredth and you keep about a third. The student's own counts land as dots on that
curve.
**Wrong idea.** "A reserve keeps whatever was in it"; "the species die when the trees are cut." **Honest surprise.** The losses come **after** the
cutting, slowly, for decades — the small reserve looks fine on the day it is made. (Ferraz and colleagues, 2003: to slow the loss tenfold you need
a reserve **a thousand times** larger.)
**One picture (this one).** The 1-hectare square standing in cleared ground, with the birds counted out of it one by one.
**Predict.** "You keep *1 hectare* of the forest and clear the rest. After *25* years, how many of its bird species are still there?" · *all of
them* · *about nine in ten* · *about half* · *almost none*. Rule: from the run at that size. Why: names what the small reserve could not hold.
Before the answer the forest is whole, no counter has moved, and the curve panel is blank.
**Controls.** Reserve size 1–10,000 hectares (**gold ring**) · Years 0–40 · What grows between the patches: nothing / young forest · Shape: square
/ long strip · Hunting at the edge: none to heavy · Count: birds / trees. *Failure end:* keep the whole forest: nothing is lost, and the counter
proves it.
**Try this.** "One hectare" · "A hundred hectares" · "Ten thousand hectares" · "One hectare with young forest around it" · "A long strip of the
same area".
**Guided step.** Ask: "Compare one hectare and a hundred, both left for 25 years. How much bigger is the reserve, and how much better the result?"
Reveal: "A hundred times the land, and the loss falls from most of the species to under a tenth. The gain is real, but it is slow to arrive —
bigger helps far less than a hundred times."
**Problem.** "Your counts: 55 species before, 38 after 25 years in a 10-hectare reserve. What share was lost? Use the rule to check what the curve
expects." (31 %; compare.)
**Simplified, say so.** One mist-net station stands for the whole reserve; birds are drawn as the real species of that forest, at true size, with
their names, but one bird on the stage stands for several; the quarter-power rule is an average of many studies and real values run from about
0.15 to 0.35, which the panel shows as a band, not a line.
*Draw: the forest as a tree swarm with a cut edge; birds as one small form with several paint jobs; a mist net and a tally board.*

## 8F-6 e · `manage` (F6.5) — "What should we actually do?"
**Hands.** The same country, 30 years ahead, and a **fixed budget of 100 counters** in a tray. Four options, each a slider the counters pay for:
**protect land · farm the same land better · cleaner energy · support for smaller families** (schooling and health care). The student
spends every counter (gold ring: the tray), and runs the thirty years. They may run it again with the counters spent differently.
**Seen.** 15–30 s. The land, the towers of tab 2 and the bird counter of tab 4 all stand on the stage at once, and each moves as the years run.
Every gain pulls something: protect land and the same food must come off less ground, so the farming dial has to rise or the food counter falls;
clean energy cuts the towers but takes 15 of the 30 years to show; support for families barely moves the beads before year 20 and moves them a
great deal by year 40 — longer than the run, so the student sees a choice whose pay-off arrives after the window closes.
**Why.** A ledger beside the stage names, for each choice, **what was given up**. There is no best row: three different spendings reach similar
totals by different routes, and the lab says so.
**Wrong idea.** "There is one right answer"; "we just have to try harder." **Honest surprise.** The option that does most for species is often not
the one that does most for the towers — and the student has to say which they chose and why.
**One picture (this one).** The ledger at year 30: four gains in one column and, beside each, what it cost.
**Predict.** "You put *all 100* counters into cleaner energy. After *30* years, what will have happened to the bird count in the forest?" · *it
rises a lot* · *it rises a little* · *it is about the same* · *it falls*. Rule: from the run. Why: "Clean energy does not stop the clearing. Each
lever moves the thing it is attached to." Before the answer the ledger is empty and no dial but the student's is set.
**Controls.** Counters on each of the four options (they must total 100) · Years 10–40 · Whose figures: a high-use country / a fast-growing one ·
Show: towers / birds / food / all three. *Failure end:* all 100 on one option: every time, something else on the stage falls.
**Try this.** "All on protecting land" · "All on cleaner energy" · "Spread evenly" · "Nothing at all" (the honest zero) · "Your own mix, twice".
**Guided step.** Ask: "Spend all 100 on protecting land, then all 100 on better farming. Why does the first one cost food and the second does
not?" Reveal: "The food has to come from somewhere. Taking land out of farming raises what the rest must grow — which is exactly what better
farming pays for. Options interact."
**Problem.** "Read the ledger for your run: the change in the towers, in the bird count, and in food. Write which single option you would give the
next 100 counters to, and the cost you accept." (Claim, evidence and trade-off; marked against a short list, not a sum.)
**Care.** No country is named as the villain; the two settings are described by what they use, not by name, and the notes say that the real choices
are made by governments with people disagreeing in good faith.
**Simplified, say so.** The whole model is a teaching one: the four levers are real kinds of policy, but the sizes and delays are rounded
estimates, and the stage carries that sentence permanently. Thirty years is short for some of these levers, which is itself the lesson.
*Draw: counters in a tray, the ledger board; the landscape and towers already exist.*

## 8F-6 · What the model needs (for the scientist)
1. **Population**: World Bank `SP.POP.TOTL` (or the UN World Population Prospects, if the licence allows), 1950–2024 plus a projection to 2100;
   the pre-1950 milestones (1 billion about 1804, 2 billion about 1927) with their source and their uncertainty. Reproduce as tests: 3 billion
   1960, 4 in 1975, 5 in 1987, 6 in 1999, 7 in 2010, 8 in 2023, 8.14 billion in 2024; the growth rate peaking about 1963; the gaps 123, 33, 15,
   12, 12, 11, 13 years.
2. **A simple births-and-deaths model** that shows population still rising for decades after children per woman reaches about 2.1, and that can
   run one country as well as the world.
3. **Consumption**: World Bank `EN.GHG.CO2.PC.CE.AR5` for 2023 — world 4.68, United States 13.71, China 9.23, India 2.10, Nigeria 0.55 tonnes a
   person — with the matching populations, and the products: world about 37.7, China 13.0, United States 4.6, India 3.0, Nigeria 0.13 billion
   tonnes. Check whether the per-person figures are production-based (they are) and print that on the stage. Water and land per person need their
   own sources or must be dropped.
4. **The fifteen evidence cards**: each a figure already in the lab, with source and date, and a stored judgement (supports / true but not about
   this / argues against) for each of the five claims, with the reason written out.
5. **Species and area**: the Biological Dynamics of Forest Fragments Project — 11 fragments (5 × 1 ha, 4 × 10 ha, 2 × 100 ha) near Manaus,
   isolated from 1980; Ferraz et al. 2003 (*PNAS*) for the loss-rate scaling (a tenfold slower loss needs a thousandfold larger area) and the
   bird losses by size (over 30 % at 1 ha, about 5–10 % at 100 ha, up to 70 % at 1 ha after 25 years). The curve: species kept = (share of area
   kept)^z, with z about 0.25 and a band of 0.15 to 0.35 — reproduce 0.5 → 16 % lost, 0.1 → 44 %, 0.01 → 68 %. Real species names and sizes for
   the birds drawn.
6. **The four levers**: a defensible size and delay for each, each one sourced or openly marked an estimate, and a test that no spending of the
   100 counters makes every meter rise at once.
