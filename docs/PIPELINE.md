# The pipeline — how every Smart Lab is built or rebuilt (Grades 3–8)

*Written 2026-12-23 on the founder's instruction: build the best procedure first, then follow it —
efficient, flexible, and the quality of the experiments the best. This file replaces
`FAST_BUILD_PLAN.md` where they differ. `GL3_GUIDE.md` is how to draw; `memory.md` §2 is still the
mandate; `docs/insightvis/memory.md` §14 is still the field-by-field lab specification.*

**The gold standard is `g6c-heat-transfer` (`smartlab/sims-g6c-3.js`).** Open it, turn it, read its
stage functions before you draw anything. Nothing ships that looks or plays worse than that lab.

## 0. What went wrong before, and what this fixes

| Old fault | Now |
|---|---|
| Good physics under a poor picture: flat polygons, no light, shadow or glass | Every stage is drawn in **GL3** (real-time 3D, physically based materials) |
| The builder judged its own work | **An independent critic scores every lab** (§3, stage 6); below the bar it goes back |
| Labels over apparatus, cards over the thing being taught | `GL3.labels` keeps off instruments, handles, the scale and each other; `frame` fills the stage |
| Six lanes ran, a usage window ended, nothing was finished | One lab at a time, **committed and pushed as soon as it passes** |
| Checks were slow, so they were skipped | `ship.mjs` runs its parts side by side: about a minute and a half, live sweep included |

## 1. Route — choose one per lab

- **REBUILD** (the 31 built labs still on the old drawing). The curriculum codes stay. **The model is
  suspect until audited (stage 2)**: passing tests only proves the numbers someone thought to test.
  Replace the whole drawing layer with GL3 stages, add drag handles, and fix what stage 1 finds weak
  in the experiment itself. A lab whose
  experiment is dull is redesigned, not repainted.
- **NEW** (the labs not built yet). All eight stages.
- **TOUCH** (a fault in a lab that already passed). Fix, `ship.mjs`, critic on the affected set-ups only.

## 2. Archetype — what kind of place is it? (decides the scene, camera and time)

| Archetype | Scene | Typical labs | Watch for |
|---|---|---|---|
| **Bench** | `K.lab` + apparatus + instruments | heat, forces, circuits, chemistry, optics | the reading must be on an instrument in the scene |
| **Particle** | `K.swarm` inside a real vessel, or a magnified inset beside the bench | states of matter, reactions, diffusion | say the magnification; the macroscopic thing stays visible |
| **Landscape** | `K.terrain` + `K.water` + `K.sky` | weather, erosion, rock cycle, watersheds, tides | true vertical exaggeration stated; the section face shows what is underground |
| **Space** | `K.space` + `K.planet` + `K.track` | seasons, phases, eclipses, orbits, gravity | sizes and distances cannot both be to scale: say which is not; a second view from the ground |
| **Living thing** | `K.blob`, `K.lathe`, `K.tube`, `K.cut` in `K.fluid` or on a bench | cells, organs, senses, organisms | anatomy from a real reference, never a cartoon; cutaway rather than X-ray |
| **Population / data** | the real habitat or sample, with the graph as the second witness | selection, inheritance, ecosystems, resources | individuals must be countable; never a page of charts |
| **Machine** | the real device, cut open where it matters | engines, generators, collision rigs, designs | parts move by the solved equations, not by a tween |

A lab may use different archetypes in different set-ups.

## 3. The eight stages

**1 · Design sheet** (in `docs/labs/<unit>.md`, 25 lines at most, *before code*). For each set-up:
the question a student would really ask; what they **do** with their hands (drag, pour, cut, aim);
what they see change; the wrong idea it catches; the subtopic codes it teaches; the archetype; the
one picture that would make someone stop and look. If a set-up has no good answer to "what does the
student do?", replace it. For a REBUILD, first play the old lab (`sheet.sh`) and write what is weak.

**2 · Model.** SI units, real constants, solved every step; three or more published numbers
reproduced in `app/src/curriculum/ms/g<unit>.test.ts`. Then **audit it — new or old — and turn each
line into a test**. (The first critic found a tank that made energy, ice melting by −67 % and a
"slow" liquid that was not slow, all in a lab with green tests.)
- **Conservation**: energy, mass, atoms, charge, people — in − out = stored, within 2 %, at the end of a long run.
- **Both ends of every slider**: nothing negative that cannot be, nothing over 100 %, no impossible temperature.
- **Order and ratio**: change one variable and check the direction *and the size* of the effect
  against the real world. A numerical fudge (eddy viscosity, damping) must not swamp the real effect.
- **Words against numbers**: every preset name, headline, problem and quiz answer is true of what the model does.
- **Instruments read what is at the instrument**, not an average that is easier to compute.

**3 · Assets.** Build each piece of apparatus as a function in `smartlab/a3-<unit>.js`
(`window.A3.<name> = (K, o) => group`), at its real size in metres. Look for an existing one first:
`grep -n "A3\.\w* =" smartlab/a3-*.js`. Look at it from four sides (`glshot.mjs … --orbit`).
Detail that makes it real: bevels, seams, screws, feet, cables, a printed scale, liquid meniscus.

**4 · Experiment.** One `G.scene` per set-up, `frame` and `view` set, every number that matters on
an instrument or a label, at least one gold-ring handle on the primary variable, controls grouped
by apparatus. The headline states *what is happening now, with its number*: never the answer before it
has happened, never a sentence the meters contradict.
- **Predict first.** Each set-up has an entry in `def.predict` (GL3_GUIDE §7): the stage asks, the student
  commits, the run starts, and the end compares the guess with the result.
- **Slow enough to watch.** The change being taught lasts 8 to 30 s at normal speed, and starts after any pouring or placing.
- **Show why, not only that**: the particles, the density, the force — whatever makes the effect happen.
- **Words for the grade.** `def.plain` says the relation in words; symbols go behind "Go deeper". No
  symbol or term above the grade in a readout, label or headline.
- **What the second critic round taught** (check each one before you call the critic):
  - Work the lab **as a student does**: click every tab, then change a control *after* answering the
    prediction. The guess must stay the student's own words, and the answer must fit the new setting.
  - Every prediction needs an option for "nothing happens / the same" wherever the controls allow it.
  - No live reading inside `ask`: a value that drifts by 0.01 changes the question and throws the guess away.
    `now` may be live (it is redrawn when its words change). A verdict once told stays; if a control can change the
    answer, name that control in `about(S)`.
    Work the answer out from the state, never from the preset.
  - Set both sides **equal**, and set the driver **too weak**: the headline, arrow, bar and meters must agree.
  - A result once reached is never taken back: keep it, then say what follows it.
  - Two readings of one thing agree: a finger on a block at 12 °C cannot read 20 °C.
  - Verbs follow the sign: warms or cools, rises or sinks, gains or loses.
  - A magnified or exaggerated picture says so **on the picture**, in words that stay on at 390 px.
  - Rewording a problem is not enough if the sum is above the standard's limit: ask for a reading, a
    comparison, a graph or a design choice instead, or mark it "Stretch".
  - The lab opens on its first tab, and the first walkthrough step is about that tab.
  - One symbol, one meaning: a gold ring is a handle, so nothing else is a gold ring.
- **What the third critic round taught:**
  - **Look at every tab before answering.** The picture, headline, meters, readouts and graphs must not
    give the answer away. Best is a stage where nothing has happened yet: blocks apart, the can above the
    water. Hold the clock (`S.ts`) until the parts have met.
    "The idea in words" now waits for the result by itself (engine).
  - Measure the thing you teach **before** another effect can spoil it: skin on two blocks at one
    temperature first, ice after.
  - Look at **every thermal view at 390 px**: nothing covered, and each colour agrees with its label.
  - A held step says "It runs when you reveal ours, or when you press Play." If Play only wakes your lab, give your own words: `stepWait: 'Press Play, then use the gold ring.'` on the lab, or `wait: '…'` on one step.
  - A walkthrough step sets the stage itself, so its words must not tell the student to do what is done.
  - At 0 s, and at a 1 °C difference, every sentence on the stage must still be true.
- **What the fourth round taught:**
  - A guided step with `ask` now holds the lab still until the student reveals or plays (engine). Give a step
    `live: true` only when the student must do something on a running lab to answer it.
  - If the question states a reading, the paused instruments must show that reading.
  - In the thermal view nothing glows unless it touches something hot: `userData.temp` on a group reaches the
    cable and the handle too, so put it on the wet or touching part only.
  - A lead between a moving part and a fixed one: rebuild it from its two ends (`drape` in 6C-3), never move it whole.
  - Look at the start at every corner of the sliders (100 and 300 g with 50 and 200 g), wide and at 390 px.
  - Open each tab by its **tab button** as well as by `glshot`: state left from the tab before shows only there.
- **What the fifth round taught:**
  - Press **Next** through the guided steps and read the whole page, not the stage alone: "The idea in words" and
    "Why this is asked" now stay shut until Reveal (engine), but a graph or readout can still tell.
  - Push each quantity to its end and ask whether the set-up is still possible: 300 g of hot water stood above the
    rim of the open can. Size a vessel from what it must hold and stand in.
  - Place small parts as a share of the thing they sit in (a probe in a 50 g block), never at a fixed distance.

**5 · Self-check.** `node ship.mjs <id>` → SHIP-CLEAN; look at **every tile** of every sheet; the
orbit shots; then the type-check, tests and app build (§5). Then ask once, seriously: *what would
make this extraordinary?* — do that, and check again.

**6 · Independent critic.** The builder never grades its own work. Start a fresh agent with the
prompt in §4, the lab id and the sheet paths — not your opinion of it. Every line must score
**9 or 10**. Fix everything it lists, re-ship, send it back (same agent). After three rounds
with a line still at 7 or below, or scores that no longer rise, the design is wrong: return to stage 1.
Before the first look, play the lab with the list at the end of `TEAM_BRIEF.md`.

**7 · Land.** Exact files in one commit (`Grade 7 Unit A, lab 2: … (GL3)`), pushed at once. Update
the lab's lines in `docs/labs/<unit>.md`: critic scores, bugs found, what is left.

**8 · Integrate.** The lead merges the lanes, runs the whole gate, looks at a contact sheet of
every lab touched. The founder has said: publish what passes. `smartlab/held.json` lists the labs the
critic has not passed; `smartlab/release.mjs` makes the live tree without them. A lab under rework goes into
that list, and leaves it with 9 or more on every line.

## 4. The critic's prompt (copy it, fill in the blanks)

> You are the quality critic for a school-science 3D lab used by students of Grade N. Be severe: you
> are paid to find faults, and "good enough" fails. Lab `<id>`, topics `<codes and names>`. Read the
> design sheet in `docs/labs/<unit>.md` and the topic's subtopics in `app/src/curriculum/grade<N>.ts`.
> Open every contact sheet `smartlab/sheet-<id>-*.png`. Also run, from `smartlab/`,
> `node glshot.mjs <id> --orbit` and one `--p` of your own choosing at an extreme setting, and look.
> The standard to compare with: `node sheet.sh g6c-heat-transfer`. Score each 1–10 with the evidence:
> 1. **Realism** — would a scientist recognise every object as the real thing? Light, material, scale, detail.
> 2. **Composition** — apparatus fills the stage; nothing covered, clipped, floating or empty, wide and at 390 px.
> 3. **Legibility** — every number and label readable; the headline states the finding.
> 4. **Agency** — the student does a real experiment: can predict, act, fail, measure. Not a film.
> 5. **Science** — numbers, units, directions and orders of magnitude right; simplifications stated. Check three by hand.
> 6. **Teaching** — each claimed subtopic is truly taught; the misconception is confronted; words fit the grade.
> 7. **Wonder** — would a student call a friend over to look? 9 means yes.
> Reply: seven scores, then a numbered list of faults, worst first, each with set-up, what is seen, and the fix. No praise.

## 5. The gate (run the independent parts at the same time)

```bash
cd smartlab && node ship.mjs <labId>
```
```bash
cd app && (npx tsc -b --noEmit & npx vitest run & wait) && npm run build && cd ../smartlab && (node sitechk.mjs & node studentchk.mjs & wait)   # the site loads each lab on its own: open them all
```

`tsc` and `vitest` must both be green, then the build. After a change to `gl3.js`, `lab-core.js`,
`kit-ms.js` or `index.html` also run `node gl3-demo.mjs` and look at the picture.

## 6. Tools

| Command (from `smartlab/`) | What it gives |
|---|---|
| `./sheet.sh <id>` | every set-up in one picture, in about 25 s — the working loop |
| `node glshot.mjs <id> --setup a,b --p '{"key":1}' --t 6 --orbit --w 390` | chosen set-ups, settings, moments, angles, phone width |
| `node ship.mjs <id> [--no-live]` | problems, controls, every preset, phone; contact sheets |
| `node studentchk.mjs [id]` | every tab opens its own controls; every prediction keeps the student's words ; every problem is marked the same from every tab; every ring on the stage is pulled before and after a run, and nothing breaks (`ship` runs it) |
| `node pageshot.mjs <id>/<setup> out.png 1440 900` | the whole page |
| `node gl3-demo.mjs` | every kind of place GL3 can draw |

## 7. Lanes — many chats at once

- One lane = one unit = one branch. It edits only: `smartlab/sims-g<u>-*.js`, `smartlab/art-g<u>*.js`,
  `smartlab/a3-g<u>.js`, its own block in `smartlab/index.html`, `app/src/curriculum/ms/g<u>.ts` and
  `.test.ts`, `docs/labs/<u>.md`.
- **Shared files** (`gl3.js`, `lab-core.js`, `kit-ms.js`, the harness) are the lead's. A lane that
  needs something puts it in its own `a3-` file and writes the wish in its report.
- One lab at a time, to the end of stage 7, nearest-to-done first. Pushed work survives anything.
- Helpers: see `docs/TEAM_BRIEF.md` (teacher, scientist, critic; two at a time). Read with `grep` and ranges.
- Report at the end: labs passed with critic scores, labs left, engine wishes.

Lessons of 23 December (lead):
- Test a size slider by moving the real slider on a freshly opened page, at 390 px. A picture made by setting the values
  and starting afresh also refits the camera, and hides a frame that is too small. (`refit: true`, GL3 guide.)
- Two units must never share a global name: each has `window.A3_<unit>`. The merged tree goes through the whole gate
  again, because a lab that is clean in its own lane can be broken by another lane's file.
- Line colours in a graph are chosen to be told apart, not to look like the thing: white paint and polished metal are both white.
- The guided steps and the worked problem follow the open tab until the student has begun one. A tab's first problem is
  therefore the first one a student sees there: it is kept shut while the tab's prediction waits, because its numbers
  often give the answer. Every tab should own at least one step and one problem.
- On a fast clock a day-and-night scene can flash several times a second: hold one steady light instead.
- Work done ahead for a graph runs in slices of a few milliseconds, never all in one step.

What took the three labs of Unit 8A from 5s and 6s to 9s in four or five rounds:
- **Play before the critic does.** A helper in the role of a teacher played each new lab and listed 33 to 40 faults; all but a few were
  mended before the first score. The first scores were still 5 to 8, so this does not replace a critic.
- **Keep the same critic for all rounds of a lab**, and give it every change made since it last looked, also those it did not ask for.
- **Mend the cause, then look for its relatives.** Most faults of rounds 2 to 4 were made by the repairs before: a slope written on a level line,
  two true options, a headline against its meters. One function now feeds label, readout, headline, question and answer.
- **Turn each fault of science into a sweep**, not one example: 27,783 legs of a graph, every setting of the van, seven aims of a throw.
  A sweep finds the corner that a critic would find next.
- **Two things to compare get a strip each**: one scene, two or three cameras, one above the other. This ended "one car hides the other".
- **Look at the middle and the end of every run**, at 1500, 1280 and 390 px, not only the start. The contact sheets show the start; the faults sit at the end.
- **On a phone, write small captions on the picture** (canvas text at 11 px or more); words painted on an object 50 px wide are a blur.
- **One heavy browser check at a time.** Three "not deterministic" failures were only a busy machine.

## More that worked (23 December 2026)

- **Open every "Try this" and every slide while the question is open**, and compare headline, readouts, labels and names with the
  right option (a unit test can do it: lane 6B). Lane 8C found answers told in four of 35, lane 6B in four slides.
- **When a label is reported missing or wrong, find out why before you move it.** Lane 8F spent three rounds rewording a label layer
  that threw an error on every frame. Look for an error, a dead branch, an empty `if`, an anchor set in one of two branches.
- **A readout must agree with the stage in the very first picture**, before the lab has run a step: start eased values at their target.
- **The critic scores these seven lines and no others**: realism, composition, legibility, agency, science, teaching, wonder.
- **Verdicts are at most three short sentences**: what happened, why, what to try next. No papers named on the stage, in labels or in
  readouts; sources live in the notes and under "Go deeper". A readout is a number with a unit, or two or three words.
- **A tab's title must not answer its own question.**
