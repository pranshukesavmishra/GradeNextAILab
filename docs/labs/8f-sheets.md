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
**Wrong idea.** "A mutation always shows"; "mutants are rare". **Honest surprise.** You carry about 70 new ones yourself. And
it is *hard* to break haemoglobin on purpose unless you know where to aim. **One picture.** 70 pins across a continent of
letters, two of them near anything gold.
**Predict.** One shot: "Bead *122* sits *on the outside*. After the change, how much oxygen will the protein carry?" · *about
as before* · *clearly less* · *almost none*. Hundred: "100 copies of this gene, one random letter changed in each. In how many
is the **chain** exactly the same?" · *none* · *about 5* · *about 25* · *about 75*. Newborn: "This baby has *70* new letters.
How many land where letters spell a protein?" · *none to 3* · *about 10* · *about half* · *nearly all*. Rule: from the drawn
sample, nearest option (expected 24 in 100; about 1 in 70). Why: the sieve that did it. Before the answer: no grey or red on
the model, no "pocket" label, the gold strand unlit.
**Controls.** Target · Bead (**gold ring** on the model) · New letter · Shots: 1, 10, 100 · Father's age 18–60 (more copying,
more new letters: about 1.5 a year, mother about 0.4 a year, about 70 on average) · Show: all beads / only the outside / cut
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
the block and the printed pattern turns with it). 12–22 s = 18 h of growth: nearly a billion cells per plate stop, and about
ten spots grow. Slide the plates together: spots fall on spots. Pick where the spots are: it grows on the drug. Pick anywhere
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
   both parents' ages (Jónsson 2017: 1.51 a year from the father, 0.37 from the mother; about 70 in all).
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
| transitional · F2.3 · bench + landscape | Is there really a fish with a wrist? | lay three fins side by side, bend each joint, then choose rock age and rock type on a map and dig | the same bones, lengthening, until an elbow and a wrist appear; the dig succeeds or finds nothing | "A missing link is half one animal, half another" | three fins at real size, one pushing up on the mud |
| timescale · F2.4 · landscape | How long is "millions of years" really? | walk a timeline 538 m long and plant a flag for each fossil in hand | the real range lights up; everything familiar is crowded into the last few metres | "Dinosaurs and the first life are roughly the same age" | a human jaw's flag at 0.2 m, with 538 m of rock behind it |
| analyze · F2.5 · bench (collection) | How do we know five big die-offs happened? | set the time bin, the group and the minimum specimens, and count the drawers | first and last appearances counted from real specimens; five notches appear, and a sixth you did not expect | "The pattern was obvious"; "a gap is the same as a death" | a collection room, drawer after drawer, five of them nearly empty |

## 8F-2 a · `formation` (F2.1) — "Why aren't there bones everywhere?"
**Hands.** The lake is cut open like an aquarium with the far wall of rock removed. The student drags a dead fish (a *Knightia*,
10 cm, the real Green River species) to any depth and lets go; sets the bottom's oxygen with a **dial on the sonde**, the water
temperature, the mud rate and the scavengers; starts the clock. When the rock is made, they take the hammer and **split it**.
**Seen.** 0–4 s: the fish sinks, settling slowly. 4–10 s, if the water is warmer than about 16 °C: gas from decay swells it, it
rises, and at the surface the birds and the waves take it to pieces — nothing is left to bury. In cold, airless bottom water it
stays down, fins spread, and nothing comes to eat it. 10–22 s = 100,000 years: the clock runs; pale and dark layers stack a
pair a year, a mean of 0.18 mm; a depth scale beside the wall shows 18 m of mud over the fish; the squeeze turns mud to rock and
flattens the body to a film. 22–30 s: the cliff rises and the student's hammer taps the slab — it opens along one of those pale
layers and the fish lies in the rock, bone for bone, or there is nothing on the face but mud cracks.
**Place, scale.** Landscape cut open: a lake 20 m deep in a basin with a real bench in the foreground for the slab. The clock
and the mud scale are instruments in the scene, not cards. State "vertical height not exaggerated; 1 s = 4,500 years".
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
rock. Bright Angel and Muav, the two oldest beds: trilobites, 10 of the 18 and 34 of the 45 specimens the database holds there.
Kaibab, 299–252 Ma: shells, sea lilies, a shark's tooth, and the last trilobites — 31 of 641. Above the Kaibab the trilobite
tray stays **empty for ever**, however long the student digs. Moenkopi and Chinle: no trilobites, but amphibians and the first
reptiles, then Chinle's 610 reptile specimens with the first dinosaurs among them. Morrison: big dinosaurs, and 34 small
mammal specimens beside them. Kaiparowits, 77–75 Ma: 171 reptiles, 51 mammals. Claron, 56–51 Ma: mammals and snails, and not one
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
**Problem.** "Trilobite specimens: 10 in Bright Angel (515–487 Ma) and 31 in Kaibab (299–252 Ma). For about how many million
years are trilobites in this cliff?" About 515 − 252 = 263 million years, "and the last layer they are in is their last
appearance here, not necessarily on Earth."
**Simplified, say so.** The 18 layers are real and in their real order, but are not all at one place: the Grand Canyon's stack
is drawn below the Grand Staircase's, as geologists do. Specimen counts are what the database holds, not all that exists.
Thicknesses are true to each other; a few thin layers are shown at least 1 cm so they can be clicked, and the stage says so.

## 8F-2 c · `transitional` (F2.3) — "Is there really a fish with a wrist?"
**Hands.** Three fins on a black bench at their real size, each a real specimen: *Eusthenopteron* (385 Ma), *Tiktaalik*
(375 Ma), *Acanthostega* (365 Ma). The student turns any of them, **drags each joint** through its real range and watches the
limb try to hold the body up, and drags the matching bone of one fin onto another to see whether it fits. Then the second half:
a geological map, on which the student sets the **age of the rock, the kind of rock and the exposure** and sends a dig. Finally
they may run the dig that was actually made.
**Seen.** Bones first: the same three at the shoulder end in every one — one upper bone, two below it — then the differences.
In *Eusthenopteron* the fin rays begin at once; in *Tiktaalik* the bones beyond the elbow spread into a wrist and the fin can
hold a push-up in the shallows, with the rays still on the end; in *Acanthostega* the rays are gone and there are eight digits.
Each joint bends only as far as the real joint allowed, and the body lifts or sags on the mud accordingly (8–20 s). Then the map:
pick 420–360 Ma, river or delta rock, bare of plants and ice, and the dig finds skulls like the one that stuck out of the cliff
on Ellesmere Island in 2004; pick ocean-floor rock, or rock 250 Ma, and five field seasons come back with nothing.
**Why.** A bar beside the bench shows that the ages lie in the same order as the bodies. The map carries the real reason the
search worked: rocks of that age, laid down in rivers, exposed at the surface.
**Wrong idea.** "A missing link is half of one animal stuck onto half of another"; "no transitional fossils have been found".
**Honest surprise.** Footprints with digits in Poland are about 390 million years old — **older** than all three — so the
walking foot is older than the best fin we have. The series is real; the story is not a neat ladder, and the lab says so.
**One picture.** The three fins side by side at real size, the middle one propped up on its wrist in the mud.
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
about 230 m, flowers, grasses. Flags go in and bands light. Then the end of the walk: take the lens to the last 10 m and the
flags crowd — dinosaurs end at 66 m, the mammoth tooth at 0.015 m, the human jaw within the last 0.3 m. At real scale the whole
of human history is thinner than the printed line at the end of the walkway, and the stage says so with the line drawn.
**Why.** Each band is "where this kind is found in rock", so a wide band means a long run and a narrow one a short one; the
student reads their own error as a length they have just walked.
**Wrong idea.** "The first life, the dinosaurs and the mammoths are all 'long ago' and roughly the same age"; "humans have been
here for a large part of Earth's history." **Honest surprise.** The trilobite's band is **270 m** wide — trilobites lived for
more than a thousand times as long as people have existed so far. The oldest thing in the tray is not the one that lasted
longest.
**One picture.** The student at the far end, 538 m of coloured rock behind them, and the human flag a hand's width from zero.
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
of the walk says how much further it would run: another 7.5 km.

## 8F-2 e · `analyze` (F2.5) — "How do we know five big die-offs happened?"
**Hands.** A museum collection room, drawers from floor to ceiling, one drawer per slice of time, oldest at the bottom. The
student sets **how thick a slice of time each drawer holds**, which group of animals it holds, and how many specimens a kind
must have before it is counted; then they pull drawers and the counters by the door keep the tally: kinds present, kinds whose
last appearance is in this drawer, kinds whose first appearance is in it. A sorting table takes the specimens out of a drawer
so they can be counted by hand.
**Seen.** 12–25 s: drawers slide, specimens laid out, the two counters climbing. Near 252 million years the "last appearance"
counter jumps: 498 of the 913 kinds in that drawer are never in a drawer above it — **55 %** on the teacher's count of marine
animals with three or more specimens. Four other drawers stand out: 443 Ma 45 %, 372 Ma 24 %, 201 Ma 24 %, 66 Ma 26 %. The far
wall carries the counts as a column of bars beside the drawers themselves, so the shape is read off the collection, not off a
chart.
**Honest surprise, and the point of the set-up.** With all kinds counted, the deepest drawers of all — in the Cambrian, about
514 to 507 million years ago — lose **69 %**, more than the end of the Permian; and the Ordovician drawers lose half. Set the
minimum to 1 specimen and the drops get deeper everywhere; set it to 10 and they shrink. Where the collection is thin, the
record exaggerates. The five drops survive every honest setting; the Cambrian one is largely the thinness of the drawers, and
the lab shows the student how to tell those two cases apart — by how many specimens the drawer holds.
**Wrong idea.** "An extinction is obvious in the rock"; "a gap means everything died"; "the data speak for themselves".
**One picture.** The wall of open drawers with five of them nearly bare, and the sorting table under a lamp with the last
ammonites on it.
**Predict.** "You will count *last appearances* in the drawers around *252 million years*, for *marine animals* with *3 or
more* specimens. What share of the kinds in that drawer are never seen above it?" · *about 5 %* · *about 25 %* · *about 55 %* ·
*about 95 %*. And: "Change the minimum to *1 specimen*. Does the share go up, down, or stay the same?" (the "no difference"
option is real: for a well-stocked drawer it barely moves). Rule: counted from the loaded data at the current settings. Why:
"Counting kinds, not animals — and a kind counts as gone when no drawer above holds it." Before the answer the bars on the wall
are drawn only up to the drawer being counted and the drawer fronts carry ages, not names.
**Controls.** Slice of time 1–20 million years a drawer · Group: all marine animals / shelled animals / trilobites / ammonites
and their kin / sea lilies · Minimum specimens 1–10 · Counter: first appearances / last appearances / kinds present · Drawer
(**gold ring** = the drawer handle) · Only kinds found on two or more continents: on/off. *Failure end:* 20-million-year
drawers, where the Triassic and Jurassic drops merge into one and nothing can be said about order.
**Try this.** "Five-million-year drawers, all animals" · "The same, counting kinds with one specimen" · "Trilobites only" ·
"Ammonites and their kin across 66 million years" · "Twenty-million-year drawers" (the pattern blurs).
**Guided step.** Ask: "Set the minimum to 1 specimen, then to 10, and watch the 66-million-year drawer." Reveal: "Rare kinds
leave gaps, and a gap counts as a last appearance. Raise the bar and the drop shrinks. The five big ones stay at every
setting — that is why we believe them."
**Problem.** "The counters read 913 kinds in the drawer and 498 of them never appear above it. What percentage is that, and
what would one more specimen of a 'missing' kind in a higher drawer do to the figure?" 55 %; it would lower it by about 0.1
percentage points — "and this is why collectors keep going back."
**Simplified, say so.** Kinds are counted, not individuals, and only sea animals with hard parts — the group the record holds
best. Counts come from one copy of the Paleobiology Database, frozen on a stated date; a different pull gives slightly
different numbers, and the headline says which copy is loaded. Published figures for the end-Permian are higher (about 62 % of
sea-animal kinds) because specialists correct for thin sampling; our figure is the raw count and is labelled "counted here".

## 8F-2 · What the model needs (for the scientist)
1. **Preservation**: four gates with published rates — flotation against water temperature (Elder & Smith 1988: above about
   16 °C decay gases lift most carcasses); decay against burial rate; Fossil Lake varves, mean 0.18 mm a year, the fish layer
   about 2 m for roughly 4,000 years; compaction of mud to shale (roughly tenfold). The "of 1,000, how many" counter is an
   estimate: give its basis or mark it an estimate.
2. **The cliff**: the 18 rock units, their ages and their specimen lists, from the database — Bright Angel 515–487 (18 specimens,
   10 trilobites), Muav (45, 34 trilobites), Temple Butte, Redwall 352–343, Hermit, Coconino, Kaibab 299–252 (641; 31
   trilobites, the last), Moenkopi 251–241 (981), Chinle 237–201 (1,021; 610 reptiles), Kayenta, Navajo, Carmel, Morrison
   165–143 (301; 34 mammals), Dakota, Tropic, Wahweap, Kaiparowits 77–75 (331), Claron 56–51 (18). Also each unit's real
   thickness and rock type, and a find-rate per hour of digging that reproduces "more work, more kinds".
3. **The three fins**: bone-by-bone measurements and joint ranges for *Eusthenopteron*, *Tiktaalik* (Shubin, Daeschler &
   Jenkins 2006, Nature 440: 764) and *Acanthostega*; ages 385, 375, 365 Ma; the Fram Formation's rock type and the real
   expedition's seasons (1999–2004) and hit rate; the Zachełmie trackways, about 390 Ma, with the current argument about them
   stated in one line.
4. **The timescale**: period boundaries from the current chart (Cambrian base 538.8 Ma; dinosaurs' first appearance about
   230 Ma; Cretaceous–Paleogene 66.0 Ma), and published first and last appearances for the eight specimens in the tray,
   trilobites 521–252 Ma included.
5. **The collection**: a frozen pull of marine animal kinds with their first and last appearances (the teacher's: about 24,000
   kinds with usable ranges), binned by stage; survivorship per boundary at minimum specimens 1, 3 and 10. Teacher's counts
   with a 3-specimen minimum: end-Ordovician 45 %, Frasnian–Famennian 24 %, end-Permian 55 %, end-Triassic 24 %, end-Cretaceous
   26 %, and Cambrian Stage 4 69 %. Reproduce these to the nearest percentage point in the tests, and keep published values
   beside them (end-Permian about 62 % of kinds after correction) so the difference can be explained rather than hidden.
6. **How the teacher's two pulls were made** (reproduce, then freeze a copy with its date in the lane's own data file):
   `paleobiodb.org/data1.2/occs/list.csv?strat=<unit>&state=Utah,Arizona&show=strat,class,loc` for the cliff, and
   `paleobiodb.org/data1.2/occs/taxa.csv?base_name=Bivalvia,Cephalopoda,Gastropoda,Brachiopoda,Trilobita,Anthozoa,Echinodermata,Bryozoa,Ostracoda,Graptolithina&rank=genus&envtype=marine&show=app`
   for the collection, with stage boundaries from `intervals/list.csv?scale=1`. A kind counts as present in a drawer when its
   first appearance is older than the drawer's top and its last appearance younger than the drawer's base; as ending there when
   its last appearance falls inside it and it is not alive today. The gene sequence came from NCBI `efetch` on NM_000518.5 and
   the fold from RCSB entry 2HHB.
