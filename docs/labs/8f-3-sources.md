# 8F-3 Anatomy, Embryos and the Tree of Life — every number and where it comes from

Model: `model-3.js` · audit: `test-3.mjs` (152 asserts, 0 failed) · **all five set-ups**.
Data pulled and every web source read on **23 December 2026**. Same rule as 8F-1 and 8F-2: a number is
either *documented* (author, year, journal or URL) or marked **ESTIMATE** with its reasoning. Nothing is
quoted from memory, and where a source could not be read that is said plainly, in this file and in the
model's own comments.

The one thing worth saying up front: **the teacher's own computed numbers all reproduce.** The 945-tree
parsimony set (13 / 14×5 / 16 / 22, 2-against-4, 105 ties, 50/21/6) is exact to the last figure; the
drag table reproduces to within 1 N; the haemoglobin differences (12 / 20 / 20 / 23 / 65 / 81) reproduce
exactly from a fresh UniProt pull. The errors found are in the **embryo clock settings** and in two
wordings — see §7.

---

## 1 · `homologous` (F3.1) — the loose bones and the stretch

### Published and used

| Number | Value | Source |
|---|---|---|
| bones in the human free upper limb | **30** = 1 humerus + 2 lower + 8 carpals + 5 metacarpals + 14 phalanges | standard human osteology; it is also just the sum of the parts, and the model derives it |
| the plesiomorphic mammalian hand | phalangeal formula **2/3/3/3/3** — "digit I made of two phalanges and digits II–V made of three" | **Cooper LN & Dawson SD 2009**, *Zoological Journal of the Linnean Society* 155:722–735, p. 725. Read in full (PDF via Zenodo record 5444959). |
| cetacean hands exceed it | cetaceans "are the only mammals that display greater than the plesiomorphic number of phalanges per digit (hyperphalangy)", and in hyperphalangy "additional phalanges are added linearly at the tips of the digits" | same page, citing Howell 1930, Cooper et al. 2007, Richardson & Oelschläger 2002 |
| where the dolphin's extra phalanges are | greatest in **digits II and III** in toothed whales | **Cooper, Berta, Dawson & Reidenberg 2007**, *Anat. Rec.* 290:654, **abstract only** (see refusals) |
| human humerus / ulna / radius | **309.62 / 264.03 / 246.35 mm** (right side, adult males, n = 114, SD 13.61 / 12.05 / 12.05). Females in the same table: 282.75 / 237.04 / 219.44 | **Duangto P & Mahakkanukrauh P 2020**, "Sex estimation from upper limb bones in a Thai population", *Anatomy & Cell Biology* 53(1):36, Table 3. Maximum lengths, Buikstra & Ubelaker protocol. Read in full via Europe PMC (PMC7118256). |
| pigeon humerus / ulna / carpometacarpus | **45.4 / 54.9 / 33.6 mm** (males, n = 105, SD 1.78 / 2.29 / 1.84). Females: 43.5 / 52.6 / 32.3 | **Johnston RF 1990**, "Variation in size and shape in pigeons, *Columba livia*", *Wilson Bulletin* 102(2):213–225, Table 2. Sixteen bony variables, dial calipers to 0.01 mm, localities pooled. Read in full (BioStor 233465). |
| the bird wing | three digits, two free carpals, a fused carpometacarpus, manual phalangeal formula 1-2-1 | standard avian osteology |
| the carnivore carpus | 7 bones | standard veterinary osteology |
| a shark's pectoral fin | **no bone**: three basal cartilages (propterygium, mesopterygium, metapterygium), a row of radials, a fringe of horny ceratotrichia | standard chondrichthyan anatomy |

The derived bone counts the model reports: human 30, bat 27, cat 29, dolphin 34, pigeon 10, shark 0.
Only the human 30 and the pigeon 10 are counts the model would defend to a vet; see the estimates below.

### Could not be read, and so nothing is quoted from them
- **Cooper, Berta, Dawson & Reidenberg 2007**, *Anat. Rec.* 290:654 — the teacher's first ask, for dolphin
  finger-bone counts. The only full-text URL that search surfaces (biology.sdsu.edu/faculty/BERTA_files/
  Cooper_2007.pdf) returns **404**; nothing else was reachable. **No per-digit phalanx count for
  *Tursiops* is taken from it.** *Substitute, named in the model:* **Cooper & Dawson 2009** (above), which
  is open and gives both the plesiomorphic formula and the rule that cetaceans exceed it. The model's
  `2/8/7/2/1` is therefore an **ESTIMATE**; what is published is the ordering (II and III longest) and the
  fact that they exceed 3.
- **Sears, Behringer, Rasweiler & Niswander 2006**, *PNAS* 103:6581 — the teacher's second ask, for bat
  wing-digit lengths. This one **is** open (PMC1458926) and **was read in full**: it contains **no table of
  bat bone lengths at all**. Its only metric limb numbers are growth-plate changes in cultured embryos
  (metacarpal +239 µm with Bmp2, −183 µm with Noggin). It cannot supply a bat bone table and is not cited
  for one. The teacher's request #1 is therefore **unmet on both papers**.
- **Felis catus** long-bone lengths in mm: the papers with them (Kartal et al. 2026 *Medycyna
  Weterynaryjna*; Boonsri et al. 2019 *Anatomical Science International*; the 2021 VCOT feline reference
  database) are all paywalled or returned only abstracts. The cat lengths are **ESTIMATE**.

### ESTIMATE in part 1, each flagged in the code
- **Every bone length except the five published ones** (human humerus and radius, pigeon humerus, ulna
  and carpometacarpus). They are built from one stated whole-limb length per animal and a proportion table
  that is the lab's own. `LIMBS[k].lenSrc` says so for every limb.
- **Per-digit phalanx counts** for the bat and the dolphin, and therefore the bat's 27 and the dolphin's 34.
  Published and used instead: which digits carry the membrane (bat III–V), that digit I is short, clawed and
  free of it, that the bat ulna is reduced and partly fused to the radius, that *Tursiops* carries a sixth
  accessory carpal, and the hyperphalangy ordering.
- **Whole-limb lengths**: bat 0.60 m, cat 0.21 m, dolphin 0.40 m, pigeon 0.21 m, shark 0.12 m. Only the
  pigeon's is assembled mostly from published bone lengths. See §7 for the bat.
- **`seat()`'s staging** — which tray bone the student lifts first — is the lab's.

---

## 2 · `analogous` (F3.2) — three wings and the hunt

### Published and used

| Number | Value | Source |
|---|---|---|
| dolphin leftover hip bones | a **pair**, "approximately 11 cm long", that "no longer articulate with the skeleton", in an adult male of approximately 3 m | **Dines, Otárola-Castillo, Ralph, Alas, Daly, Smith & Dean 2014**, "Sexual selection targets cetacean pelvic bones", *Evolution* 68(11):3296–3306, Fig. 1A and 1C. Read in full (author PDF, dornsife.usc.edu). |
| what they hold | the **paired ischiocavernosus muscles** — they "insert deeply toward the distal end of the penis" in males, and in females "originate on the pelvic bone, but insert instead on the clitoris" | same paper, pp. 3297–3299 |
| what they do **not** hold | "Despite recent reports, the retractor penis muscle does **not** attach to the pelvic bone" | same paper, Fig. 1 caption |
| scale bar for the hunt | the anterior-most pair of ribs of the same animal, "approximately 14 cm long" | same paper, Fig. 1D |
| other leftovers | "some cetacean species retain internal vestiges of femora and/or tibiae" | same paper, p. 3299, citing Struthers 1881, Howell 1970, Omura 1980 |
| still argued | which of the three fused bones of the land ancestor (ilium, ischium, pubis) the cetacean pelvic bone derives from | same paper |
| air density | **1.225 kg m⁻³** at sea level, 15 °C | International Standard Atmosphere |
| lift | **L = ½ ρ v² S C_L** | textbook lift equation |
| dragonfly wing | no bone of any kind: two cuticle sheets on a frame of hollow veins; vein names costa, subcosta, radius, media, cubitus, anal, with the nodus and pterostigma | standard insect anatomy, Comstock–Needham venation |

### ESTIMATE in part 2
- **Every lift coefficient** (dragonfly 0.95, pigeon 1.00, bat 1.05) and **every wing area**. What is
  published is only that all three wings make lift. The model marks `cl_estimate` and `area_estimate` on
  all three and returns `estimate: true` from `lift()`.
- **Wing spans**: dragonfly 0.095 m and pigeon 0.33 m rest on tertiary encyclopaedia figures for wingspan
  (about 0.09–0.11 m for a green darner; 0.62–0.72 m for a rock dove); **no measured span table was reached**.
  The pigeon's three wing **bones** are published; its span is not.
- **Where the bone sits along each wing** (`PART_AT`): the lab's staging. The *pattern* — a bird's arm along
  the front edge stopping short of the tip, a bat's hand reaching the tip — is standard comparative anatomy.
- **Which slice of the flank the bone lies in** (`sliceAt`): the lab's staging. That the bone is there, how
  big it is and what it holds is published.

### Not obtained — the lab must not print it
- **How many digits the emu wing keeps.** The sheet says "one digit". Nothing reachable confirms a digit
  count for *Dromaius novaehollandiae*; search returned only encyclopaedia accounts of a wing "around 20 cm"
  long "with a small claw at the tip". The model carries `HUNT.emu.found.unverified`, which forbids printing
  a count, and the test asserts that it does. **"A reduced wing with a claw at its tip" is all that is safe.**

---

## 3 · `ancestry` (F3.3) — the water tunnel and the beads

### The drag law: source confirmed, and the teacher's shape factor turns out to be published

The teacher asked: "Confirm the source and range". It is confirmed, and better than expected.

| Piece | Value | Source |
|---|---|---|
| form factor | **1 + 1.5 (d/l)^1.5 + 7 (d/l)³** on wetted area | **Hoerner SF 1965**, *Fluid-Dynamic Drag*, ch. 6 (eq. 6-36 in the numbering used by Walker et al.) |
| diameter from volume | **d = (4V / (0.65 π f))^⅓**, "where 0.65 is the **prismatic coefficient**" | **Walker JA, Alfaro ME, Noble MM & Fulton CJ 2013**, "Body fineness ratio as a predictor of maximum prolonged-swimming speed in coral reef fishes", *PLoS ONE* 8(10):e75422. Read in full (PMC3799785). |
| fineness | "the ratio of length to maximum cross sectional diameter" | same paper |
| transitional friction | C_f = 0.427 (log₁₀Re − 0.407)^−2.64 | same paper |
| the optimum | "it is commonly stated that the optimal fineness for endurance swimming is **4.5**"; "Blake noted that f_opt is 4.5, which is true for the transitional regime, volume-specific equation (Hoerner eq. 6-36)". Their own derivation: **4.6**. Their parameterised transitional model: **6.2 to 6.3** | same paper |
| how flat the valley is | "the function is very flat above f = 3"; "only small differences (**less than 10 %**) in drag occur between **3 and 7**" | same paper |
| also named | Ahlborn, Blake & Chan 2009, "Optimal fineness ratio for minimum drag in large whales" | cited by Walker et al.; **not read here** |

**The teacher's "0.65 volume" is the published prismatic coefficient**, used in exactly the same expression.
The teacher's **"0.8 surface" has no reachable source** and stays an ESTIMATE: wetted area is taken as
0.8 · π d l. Its only defence is geometry (a spindle has less side area than a cylinder of the same l and d).

**The valley, reported as asked.** At 0.2 m³ and 3 m/s in sea water (ρ = 1025, ν = 1.05 × 10⁻⁶ m² s⁻¹),
with ITTC-1957 friction:

| l ÷ d | 1.2 | 1.5 | 2 | 3 | 4 | 5 | 6.5 | 8 | 10 | 14 |
|---|---|---|---|---|---|---|---|---|---|---|
| drag (N) | 160 | **105** | **69** | **48** | 43 | **41** | **41** | 41 | **43** | **45** |

Bold cells are the sheet's own figures: every one reproduces (1.5 reads 105 against the sheet's 106 —
a rounding difference of 1 N). **The minimum is 41.0 N at l ÷ d = 6.1**, close to Walker et al.'s 6.2–6.3.
**Within 5 % of the minimum: l ÷ d from 4.0 to 10.9** — exactly the sheet's "anywhere from 4 to 10".
Within 10 %: 3.5 to beyond 14. Switching to the Walker transitional friction law moves the minimum by
0.01 and every reading by about 1 %.

### Refused — so the lab must not print a measured fineness ratio
The teacher asked for "measured length ÷ width of a dolphin and a shark". Every route refused:
- **Fish FE 1993**, *J. Exp. Biol.* 185:179 (the morphometrics of five bottlenose dolphins): **403** from
  cob.silverchair.com for both the PDF and the split HTML; **404** from both wcupa.edu mirrors.
- **Fish FE & Rohr JJ 1999**, SPAWAR Technical Report 1801: **403** from apps.dtic.mil, by curl and by fetch.
- **Fish FE & Hui CA 1991**, *Mammal Review* 21:181: **404**.
- **Fish FE 2006**, "Gray's paradox": **404**.

`MEASURED_FINENESS.dolphin` and `.shark` are therefore **`null`**, with the reason stored beside them, and
the test asserts they stay null. What the model *does* carry is the published **optimum** of 4.5 and the
published statement that the valley is flat. **The stage may say "a slim spindle"; it may not say "a
dolphin measures 4.5".**

### The bead strings — a fresh UniProt pull that reproduces the sheet exactly

**Frozen pull, 23 December 2026**: `https://rest.uniprot.org/uniprotkb/<accession>.fasta`, all eight 200.

| Animal | Accession | UniProt entry | Mature chain |
|---|---|---|---|
| human | P68871 | HBB_HUMAN | 146 (147 with the initiator methionine, which is dropped) |
| cow | P02070 | HBB_BOVIN | 145 |
| bottlenose dolphin | P18990 | HBB_TURTR | 146 |
| minke whale | P18984 | HBB_BALAC | 146 |
| hippopotamus | P19016 | HBB_HIPAM | 146 |
| Nile crocodile | P02129 | HBB_CRONI | 146 |
| spiny dogfish | P07409 | HBB_SQUAC | 142 |
| rock pigeon | P11342 | HBB_COLLI | 146 |

**Method.** Each sequence was aligned to the dolphin's with Needleman–Wunsch (BLOSUM62, gap open −11,
extend −1), and the eight pairwise alignments were merged into one 147-column block, which the model stores.
Two gap columns exist: one in the cow at the second position, and one in every non-shark row where the
shark has an extra residue. Reading any pair out of the block reproduces that pair's own pairwise alignment
exactly, **with one exception**: shark against crocodile reads 92 in the block and 91 aligned on its own.
Every pair measured **against the dolphin** — which is every pair the set-up's prediction uses — is exact.
A place where both strings have a gap is not counted as a place.

**Differences from the dolphin** (the sheet's figures in bold):

| | minke | hippo | human | cow | pigeon | crocodile | dogfish |
|---|---|---|---|---|---|---|---|
| differs in | **12** | **20** | **20** | **23** | 45 | **65** | **81** |
| of places | 146 | 146 | 146 | 146 | 146 | 146 | 147 |
| same | 92 % | 86 % | 86 % | **84 %** | 69 % | 55 % | **45 %** |

Every number the sheet quotes reproduces. The pigeon, which the sheet offers as a control but never
numbers, is **45**. The Problem's answers (84 % and 45 %) are confirmed.

**The sheet's caveat is true, and there is a second one.** On this protein the dolphin is exactly as far
from a human (20) as from a hippo (20) — so "hippo against human" must not be offered as a prediction, as
the sheet says. The model also carries a second trap the sheet does not mention: **the minke whale is
closer to a human (14) than to a hippo (17)**, though whole-genome studies put whales with the hippo. And
**the crocodile is the most divergent of all eight strings** — further from the shark (92) than the shark
is from any mammal — so "distance from the shark" is not a clean ordering on one protein either. All three
are asserted in the test.

---

## 4 · `embryos` (F3.4) — four clocks

### Published and used

**Zebrafish — Kimmel CB, Ballard WW, Kimmel SR, Ullmann B & Schilling TF 1995**, "Stages of embryonic
development of the zebrafish", *Dev. Dyn.* 203:253–310, as ZFIN serves it (the segmentation, pharyngula
and overview stage pages were read on 23 December 2026). Hours post fertilisation at 28.5 °C:

| stage | hpf | somites | length |
|---|---|---|---|
| 1–4 somites | 10⅓ h | 1–4 | — |
| 5–9 somites | 11⅔ h | 5–9 | ≈0.8 mm |
| 9-somite | 13.5 h | 9 | — |
| 14–19 somites | 16 h | 14–19 | ≈0.9 mm |
| 18-somite | 18 h | 18 | — |
| 20–25 somites | 19 h | 20–25 | 1.4 mm |
| 26+ somites | 22 h | 26+ | 1.6 mm |
| prim-5 | 24 h | about 30 | 1.9 mm |
| prim-15 | 30 h | | 2.5 mm |
| prim-25 | 36 h | | 2.7 mm |
| high-pec | 42 h | | 2.9 mm |
| pec-fin | 60 h | | |

Also quoted exactly, and load-bearing for §7: the pectoral fin "buds first appear as mounds **by 28–29 h**";
at 36 h each bud "is a dome-shaped mound raised about three-fourths as high as its width"; at 42 h "the
mandibular and hyoid arches (the first and second pharyngeal arches) are **well defined**"; at 30 h "a
distinctive tail bud is no longer present"; final somite count **30–34 pairs**; at 24 h "pigment formation
begins in the retinal epithelium and in melanophores".

**Chick — Hamburger V & Hamilton HL 1951**, *J. Morphol.* 88:49–92, through the Embryo Project
encyclopaedia entry (embryo.asu.edu), read on 23 December 2026: stage 10 ten somite pairs; 12 at 45–49 h,
sixteen pairs; 13 nineteen pairs; 14 at 50–53 h, twenty-two pairs, "the branchial arches and clefts begin
to form"; 15 after 50–55 h, "the third branchial arch, and cleft are fully formed"; 16 at 51–56 h, "the wing
and tail bud are visible"; 17 at 52–64 h, "the limb buds are visible"; 18 at 65–69 h, "the leg buds appear
larger than the wing buds"; 19 at 68–72 h, "the tail bud curves towards the head"; 24 at four and a half
days, limb buds longer than wide; 25 "a digital plate in the wings"; 26 after five days, "three toes";
30 after six and a half to seven days, "the feathers germinate"; 46 after twenty-one days, hatching.

**Mouse and human, pinned together** — the published stage-equivalence table of the Cornell University
College of Veterinary Medicine ("Species comparison of stages", read on 23 December 2026): Theiler 17 =
**10.5 dpc** = Carnegie 14; TS18 = 11 dpc = CS15; TS19 = 11.5 = CS16; TS20 = 12 = CS17; TS21 = 13 = CS18;
TS22 = 14 = CS20–23; TS23 = 15 dpc = past CS23.

**Human — Carnegie stage days**, read on 23 December 2026: CS10 ≈ 28 days ("pharyngeal arches #1 and #2");
CS12 ≈ 30 ("upper limb buds"); CS13 ≈ 32; CS15 ≈ 36 ("early foot and hand plates"); CS21 ≈ 51 ("digital rays
beginning to separate"); CS22 ≈ 53 ("hand plate with separated digits"); CS23 ≈ 56.

### Could not be read
- **eMouseAtlas Theiler stage-definition table** — the table that carries the mouse somite counts and
  limb-bud days: **404** from both `emouseatlas.org/...` URLs search surfaces. The mouse somite counts in
  the model are therefore **ESTIMATES** and `EMBRYOS.mouse.srcGap` says so.
- **Santos, Greene et al., eLife 88584**, "Spinal neural tube formation and tail development in human
  embryos" — the paper that would date the human tail. Both the HTML and the `.pdf` URL return a 3 KB
  script gate; nothing readable came back. **No number about the human tail is quoted from it.** The human
  tail is carried only as present/absent, with the day of its loss marked ESTIMATE.
- **No Carnegie size or somite table** was reachable (embryology.med.unsw.edu.au returned 503 throughout;
  PMC's browser check blocked the two table URLs). Human sizes and somite counts are **ESTIMATES**, except
  the thirty somite pairs at CS13, which is the standard mark.
- **No chick length table** was reachable at all. The model claims **no chick length**: every chick row has
  `lengthMm: null` and `sizeBar` reports `lengthMissing: true`. The test asserts this.

### ESTIMATE in part 4
Every "first day" and "last day" not in the lists above; all mouse somite counts; all mouse and human
lengths; the day the human tail is gone. `EMBRYO_DAY_NOTE` carries the sheet's "simplified, say so":
*days are averages at normal warmth (28.5 °C for the fish, 38 °C in the egg, 37 °C in the mother); outside
form only, no organs; "most alike" is the student's judgement, not a measured score.*

**Not built: eye pigment.** The sheet's model list asks for "eye colour" as well. It is not one of the four
pins the sheet's own Controls offer (tail, throat folds, back blocks, limb buds), so it is not a feature in
the table; the zebrafish retinal-pigment times are quoted above if the drawing wants them.

---

## 5 · `tree` (F3.5) — 945 brass trees

Nothing here is a measurement. The **scores are the teacher's reading of seven trays** and are the lab's
own data, not a published matrix; the model says so and the lab must. What is standard is the **method**
(Fitch parsimony) and the **count**: the rooted trees on 6 taxa number (2n−3)!! = 9!! = **945**, which is
also the number of unrooted trees on all seven.

Everything below is **computed by `model-3.js` and re-computed independently in Python before the model was
written**. Both agree, and both agree with the sheet.

| The sheet says | The model computes | |
|---|---|---|
| 945 trees | 945, all distinct, each holding all six animals once | ✓ |
| best **13**, and only one tree has it | 13, **unique** | ✓ |
| that tree is ((lizard, pigeon), (bat, human)) with frog, salmon, shark outside | `((((bat,human),(lizard,pigeon)),frog),salmon)` | ✓ |
| next best **14 (5 trees)** | 14, 5 trees | ✓ |
| worst **22** | 22 (336 trees) | ✓ |
| bat with pigeon costs **16** | 16 | ✓ |
| "saves two changes (wings, warm body) but costs five: hair, milk, ear bones, skull holes and leg scales" | exactly those two cheaper and exactly those five dearer; 13 + 5 − 2 = 16 | ✓ |
| on the best tree "wings must arise twice (2) and so must a warm body (2); the other nine need one each" | nine features at 1, wings and warm body at 2 | ✓ |
| wings and warmth only: **15 trees tie, and all 15 say pigeon** | best 2, 15 ties, every one puts the pigeon beside the bat | ✓ |
| wings only: **105 trees tie** | best 1, 105 ties | ✓ |
| no features: all 945 cost 0 and nothing can be said | 0, 945, `nothingCanBeSaid` | ✓ |
| 77 single slips: **50 add one, 21 add none, 6 take one away** | 50 / 21 / 6 | ✓ |
| "in 30 the answer is no longer that one tree alone, though it is always among the best" | 30; and the true tree is among the best under **every** one of the 77 | ✓ |
| "feathers on the bat → **14**" | best 14, one tree, the true tree costs 14 | ✓ |
| 105 trees put any named pair side by side | 105 for bat+pigeon and for bat+human | ✓ |

Full cost distribution over the 945: 13 (×1), 14 (×5), 15 (×15), 16 (×23), 17 (×33), 18 (×86), 19 (×108),
20 (×172), 21 (×166), 22 (×336).

Derived and worth printing: the counter **catches 56 of the 77 slips and misses 21**, which is the honest
version of the sheet's "most slips, not all". `collars()` is checked against `featureCost()` on every
feature of a seventh of the 945 trees: the number of collars always equals the cost.

---

## 6 · Speed

Every per-frame call is pure and allocation-light. 400 frames of `drag` + `stretch` + `cut` + `atDay` +
`beadDiff` + `treeCost` together run in **about 16 ms** on this container — 0.04 ms a frame for all six
calls at once (the test's budget is 120 ms).
One full 945-tree search — "Try them all" — runs in **about 7 ms** and is cached on its settings.
`bestMatch()` (14,520 combinations of embryo rows) runs in **about 5 ms** and is cached. `allSlips()` runs
77 full searches in about 250 ms and is cached; it is a readout, not a frame.

---

## 7 · Where the design sheet is wrong or unsupported

Seven findings, worst first.

### 7.1 `embryos` — the Predict's answer is wrong at the Predict's own clock settings · **must fix**
The sheet sets the four clocks at **1, 3, 10 and 28 days**, asks "which of these will **all four** show?",
offers *a tail* / *hair or feathers* / *fingers* / *nothing in common*, and answers **a tail**.

At 1 / 3 / 10 / 28 the model finds that **only one** of the four pins goes on all four, and it is **blocks
along the back** — which is not among the four options. Two published facts break the setting:
- **The fish at exactly one day has no limb buds and no clear throat folds.** ZFIN/Kimmel: the pectoral fin
  buds "first appear as mounds **by 28–29 h**", and the first two arches are "well defined" only at **42 h**.
  At 24 h the zebrafish has a tail and somites and nothing else on the pin list.
- **The human at 28 days is Carnegie stage 10**, whose landmark is the first two pharyngeal arches. The tail
  (caudal eminence) is a feature from about **CS12, 30 days**. (That reading is the model's own staging
  judgement, not a quoted measurement: the paper that dates the human tail would not open. It is flagged.)

**The fix, which the model computes and the test asserts: move the clocks to 1.5 / 3 / 10 / 30 days.**
Then **all four pins go on all four embryos** — a tail, throat folds, blocks along the back and limb buds —
the Predict's answer "a tail" becomes true, and the Problem comes out round: the human runs **30 ÷ 3 = about
10 times** slower than the chick, not 9. The chick and the mouse keep the teacher's settings. The model's own
unconstrained best match is 1.5 / 2.23 / 9.5 / 30.

### 7.2 `homologous` — "bat about 0.2 m" is the forearm, not the limb · **fix the caption**
0.2 m is the right order for a **flying fox's forearm**, which is the measurement bat biologists publish;
the whole forelimb of a flying fox is about three times that. A limb of 0.2 m belongs to a noctule- or
serotine-sized bat (forearm about 0.05 m). The model carries the flying fox at 0.60 m and says so in
`limbM_why`; the lab should either name a medium bat or raise the caption to 0.6 m. (The dolphin's 0.4 m is
fine.) The sheet's "every limb drawn to one hand-length with its true length stated" is the right design.

### 7.3 `homologous` — the stretch leaves out the palm · **add one word**
The sheet's "For the bat: lower arm out, wrist hardly changed, then the fingers" is right in direction but
drops a part. Scale-free (each bone over its own upper bone), a human arm has to be multiplied by: lower arm
**×2.1**, wrist **×1.5**, **palm ×7.1**, fingers **×9.7**. The **palm bones grow almost as much as the
fingers**, and the student will see them go. Say "the palm and the fingers". (These factors come from the
lab's own proportion table, since no bat bone table exists — so the *ordering* is what to trust, and the
ordering does support the honest surprise: a bat flies with its hand.)

### 7.4 `tree` — "2 changes against 4" compares against the winner, not the best alternative · **re-word**
The sheet's honest surprise reads "bat beside pigeon, at 2 changes against 4". With only wings and a warm
body scored: bat beside pigeon = **2**; the tree that all eleven features pick = **4**; but the **cheapest
tree that puts the bat beside the human = 3**. So "2 against 4" is true of the *right* tree, not of the best
rival. Write it as "2 against the 4 that the right tree costs on these two features alone", or the student
who searches honestly will find 3 and think the machine is broken. (Everything else in this set-up is exact.)

### 7.5 `analogous` — the emu's digit count is not supportable · **drop the number**
The sheet writes "emu wing (one digit)". Nothing reachable confirms a digit count for *Dromaius*. Say "a
reduced wing with a claw at its tip" and let the Guided step rest on the three long bones, which is all the
argument needs. The model refuses to print a count and the test enforces that.

### 7.6 `analogous` — the dolphin's leftover bones are in the belly wall, and what they hold is specific
The sheet puts the hunt in "a block of a dolphin's side, where its hind legs would be". Dines et al. 2014
place the pair in the **ventral body wall beside the genital slit**, not on the flank. And the Guided step's
"the dolphin's hip bones still hold muscles" is true and well sourced — the paired **ischiocavernosus**
muscles — but that is the *only* published attachment, and the retractor penis explicitly does **not**
attach. The lab must not drift into "they hold leg muscles" or "they help it swim". The tactful Grade-8
wording the sheet already uses is fine; the drawing and the voice-over must not add a function.

### 7.7 `ancestry` — one rounding and one caveat the sheet could add
- At l ÷ d = 1.5 the model reads **105 N** where the sheet says 106. A rounding difference; the other six
  figures match to the newton. Not worth changing, but the sheet's numbers are reproducible either way.
- The sheet's "Simplified" paragraph names one trap (dolphin 20 from human = 20 from hippo). There are two
  more, and both are the same lesson: the **minke whale is closer to a human (14) than to a hippo (17)**, and
  the **crocodile is the most divergent string of all eight** (92 from the shark, which is further than any
  mammal). Adding one of them would strengthen the Guided step, which already says one protein is not enough.

### What the sheet got right that was worth checking
Every computed claim in `tree` (fourteen separate figures), the whole drag table and the width of its
valley, every haemoglobin difference, the "three long bones" rule for all five limbs plus the shark's honest
none, the 30 bones of the human arm, the pigeon's three fingers, the fused or reduced wrists of cat, bat and
pigeon, and the Haeckel/Richardson warning. The teacher's own arithmetic in `tree` is exact to the last
figure — 945 trees scored eleven ways and 77 slips walked, and not one number off.
