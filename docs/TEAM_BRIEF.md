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
3. One lab to the end of stage 7 before the next is drawn. `smartlab/held.json` is the lead's; leave it alone.
4. Commit and push to your own branch at every stage, with the stage in the message. Unpushed work is lost with the container, and
   the shared allowance can run out at any minute: push at least every half hour.
5. When the lead says a new base is ready, merge it at your next stop: `git fetch origin claude/charming-faraday-7ofjq6 &&
   git merge --no-edit FETCH_HEAD`.
6. When a lab has nine or more on all seven lines: record the scores in `docs/labs/<u>.md`, push, and send the lead one
   message with the lab id, the commit, the scores, and any shared-code wish. The lead publishes. You never push to any branch but yours.

Report scores as they are given. A lab that will not pass after three rounds goes back to its design sheet.
