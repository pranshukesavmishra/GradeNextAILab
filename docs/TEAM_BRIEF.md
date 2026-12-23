# Team brief — one unit, one chat, three pairs of eyes

*23 December 2026. The founder asked for about fifty agents at once, "quality at the best level, experiments
extraordinary for the student; think like a CTO and like a teacher". This file says how a lane's team works. It wins
over `LANE_BRIEF.md` and `PIPELINE.md` §7 where they differ. The quality bar has not moved: nine or more on all seven
lines of the critic, or the lab does not reach a student.*

## The team
You, the chat, are the **builder and the lead of your unit**. You may have **two helpers running at a time**, no more
(about eighteen chats run at once, on one shared allowance). Three roles, used when their work is due:

1. **The teacher** (one agent for the whole unit, kept and sent back to). A Grade N science teacher with twenty years in the room.
   - *Before you code a lab:* writes its design sheet (`PIPELINE.md` stage 1) from the subtopics in
     `app/src/curriculum/grade<N>.ts` and the lab's entry in `docs/BATCH_PLAN.md`. It stays one lab ahead of you.
   - *When the lab first plays:* takes it as a student would, every tab, and reports: where a 12-year-old would be lost,
     bored, or right for the wrong reason; every word above the grade; every prediction that is a giveaway or a trick.
2. **The scientist** (while you draw): writes and audits the model alone, in plain JS with no drawing: SI units, solved
   step by step, both ends of every slider, conservation, three or more published numbers as tests with their sources.
   It hands you functions and tests. Never let it make up a source: a number it cannot find is marked as an estimate.
3. **The critic** (a fresh agent who has seen neither your plans nor your opinion; the same one for all rounds of one lab):
   the prompt in `PIPELINE.md` §4. It never edits. You never argue a score up: you fix the lab.

Give each helper the files to read, what to hand back and where to write it. Helpers write only in the unit's own files
or your scratchpad; you do every commit. Only one browser check (`ship`, `studentchk`, critic pictures) at a time in one container.

## What "extraordinary" means: the four tests of a design sheet
A set-up that fails one of these is replaced before any code is written.
- **The impossible made real.** The student does or sees something no school bench can give: stands inside, slows a
  microsecond, drains a sea, runs ten thousand years, sees the field, follows one atom.
- **The hands decide.** The student builds, aims, pours, cuts or sets something on the stage itself, and a different choice
  gives a visibly different result. If it would play the same as a video, it fails.
- **The honest surprise.** The result overturns a wrong idea that students really hold, and the stage then shows *why*.
- **One picture.** One moment that makes a student call a friend over. Name it on the sheet; it is the picture you light best.

And as the engineer: real materials, true proportions, light and shadow that explain the shape, moving parts driven by the solved
equations; smooth on a school laptop and a phone (a step under 8 ms; heavy work sliced); nothing covered, cut off or
flashing; labels that hold still.

## Order of work
1. Set up (`LANE_BRIEF.md` §0). Read `docs/PIPELINE.md`, `docs/GL3_GUIDE.md`, this file, your unit in `docs/BATCH_PLAN.md`,
   and play `g6c-heat-transfer`, `g6c-specific-heat`, `g6d-water-cycle` and `g6f-climate-record`: the last three passed.
2. The teacher writes the sheet of lab 1 while you build the unit's shared apparatus in `smartlab/a3-g<u>.js` (`window.A3_<UNIT>`).
3. **Finish before you spread.** Your main effort goes to the lab nearest to 9. Others may be modelled and sheeted meanwhile, but no
   further lab is drawn while two drawn ones have not passed. What the critic finds in one lab is mended in all drawn labs that day. `smartlab/held.json` is the lead's; leave it alone.
4. Commit and push to your own branch at every stage, with the stage in the message. Unpushed work is lost with the container, and
   the shared allowance can run out at any minute: push at least every half hour.
5. When the lead says a new base is ready, merge it at your next stop: `git fetch origin claude/charming-faraday-7ofjq6 &&
   git merge --no-edit FETCH_HEAD`.
6. When a lab has nine or more on all seven lines: record the scores in `docs/labs/<u>.md`, push, and send the lead one
   message with the lab id, the commit, the scores, and any shared-code wish. The lead publishes. You never push to any branch but yours.

Report scores as they are given. After three rounds a lab goes back to its design sheet only if a line is still at 7 or below,
or the scores have stopped rising. At 8 and 9 and rising, go straight on to the next round with the same critic.

## Before the first look
Six labs passed in their 5th to 12th round, and most first looks give 5 to 7. Nearly the same faults come back in every unit.
Play your lab from the first tab to the last with this list, at 1300, 1280 and 390 px, **before** any critic sees it.

1. **Nothing tells before the student has guessed.** Look at the picture, headline, meters, readouts, graph, controls and labels while the question
   is open. (Found in 6A, 6B, 6C, 6D, 6E, 6F, 7B.)
2. **Nothing happens by itself that decides the answer.** The chisel does not strike, the months do not turn, the drop does not fall until the
   student does it. If the lab does the thinking (sorts, crosses out, names), give that job to the student.
3. **Every sentence is true at every setting.** One rule feeds the headline, the verdict, the picture, the meter and the graph; two rules for one
   thing always disagree somewhere. Try zero, equal, too weak, reversed, and the last second of the run.
4. **Every prediction can finish, in under 30 s, and each option can be the right one** at some setting the student can reach. One exception: the well-known wrong idea that
   the tab exists to test ("the tree is made of soil") stays, right or not; the verdict then answers that idea by name.
5. **The comparison is fair.** Change one thing, with its untouched twin beside it, starting alike. Say what was kept the same.
6. **The number is checked against the world, not against your own model.** One published number for each set-up, with its source, in the tests.
   Name the place a value belongs to (deep sea or shelf, today or the peak).
7. **Things stand on something, touch what they touch, and are the right size.** Nothing floats, cuts into its neighbour, or stands on land when it is a wave.
   Turn the camera left, right and up. If a size is stretched, the picture says so.
8. **Labels and meters are read on a phone.** Nothing covers the thing being taught, now or later in the run; nothing is cut at 1280 px or 390 px.
9. **Use it wrongly.** Pull each ring after the run, while paused, and twice; press Reset half-way; change tab half-way; press Next through all the steps.
   A score or a guess the student has made is never lost.
10. **The why is seen.** After the result, the picture itself shows what caused it (particles, forces, flows), not only words.
11. **Words of the grade**, short, one idea to a sentence; no name for a thing before the student has met the thing.
12. **One picture** that makes a student call a friend over. If you cannot name it, the lab is not ready for the critic.
