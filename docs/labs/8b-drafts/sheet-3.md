# Design sheet: Lab 3, The Trebuchet Studio (g8b-trebuchet) · B5 · MS-ETS1-4
Five tabs, one story: model (B5.1), round1 (B5.2), modify (B5.3), tradeoff (B5.4), round2 (B5.5). The student's own machine and **every throw they have made travel from tab to tab**.
Idea of the lab: **a machine you can test again and again is a model; the scatter, the film and the energy account tell you what to change next.**
## The job, in the students' words (pinned on the gym wall)
- **The job**: "Throw the soft ball into the laundry basket at the other end of the gym."
- **What counts as good (criteria)**: "It lands in the basket (60 cm wide, 8 m away). It does it again and again, not once by luck. It uses as little weight as we can."
- **What we must stick to (constraints)**: "The arm is 60 cm. No more than 2.5 kg of counterweight. The axle cracks above 250 N. Nobody in front of *or behind* the rope."
- **Score, five throws**: 10 points in the basket, 5 within 1 m, 0 for the rest. Plus 1 point for each 250 g of weight not used. A cracked axle or a tipped frame ends the round at 0.
## The machine: numbers to aim at
I ran a **rough model of my own** (flat, hinged counterweight, sling, ball sliding on the trough, air drag): /tmp/claude-0/s/080636746625/scratchpad/g8b/teach3/treb.mjs. Every distance and share below comes from it. **The engineer's model replaces all of them**; what must survive is the pattern. If a pattern does not, tell me: the tab needs a new question.
- Start machine: wooden arm 60 cm, 0.15 kg; axle 42 cm up; hanger 10 cm; sling 42 cm; ball 40 g, 4.5 cm; counterweight 1.5 kg; arm split 4 to 1 (throwing side to weight side). A throw takes 0.4 s to let go: show it 25 times slower (10 s), flight near real speed.
- **Release setting** = how many degrees *before* the sling lines up with the arm it slips off the pin. On stage the student bends the pin; the label says "lets go early / late", with the degrees small.
- **Scatter**: the pin slips 3 degrees either way, sling 4 mm (estimates). Nothing else is random. New throws are new every time; Reset does not replay the same luck.

| Start machine, one thing changed | Lands at | What is seen |
|---|---|---|
| nothing: 1.5 kg, 4 to 1, release 40 | **4.9 m** | leaves at 71 degrees, nearly straight up |
| release 15 (later) | **8.1 m** | same energy, better aimed |
| release 90 (very early) | 5.3 m **behind** the machine | ball sails backwards |
| release 0 | never lets go | ball whips round and slams the floor |
| sling 20 cm | 2.8 m behind | far too short |
| counterweight 0.75 / 2.0 kg | 0.7 m behind / 9.7 m | feeble flop / long and high |
| arm split 6 / 5 / 3 to 1 | 0.6 / 2.3 / 9.9 m | 6 to 1 nearly lands on itself |
| 2.5 to 1 with 2.0 kg | axle takes about 420 N | **it cracks** |
## 1. `model` (B5.1) · gym floor, machine in parts · "Same machine, same throw: will it land in the same place?"
- **Hands**: build it: slot the arm on the axle, hang the counterweight box, tie the sling, lay the ball in the trough, winch down, **pull the long cord from behind the rope**. Then throw five times, changing nothing. **Seen**: slow-motion film with a flash every 1/50 s: arm, sling and ball leave a fan of ghosts. Five flags in the floor, spread over about 1 m.
- **Wrong idea**: "one good throw proves the design"; "a model has to look like a real castle machine". **Surprise**: the same machine misses itself by a metre. **One picture**: the strobe fan, sling cracking open like a whip, ball at the tip.
- **PREDICT**: "You throw the ball five times. You change nothing at all. Where do the five balls land?"
  All in exactly the same spot | **Near each other, spread over about a metre** | A bit further each time, as the machine loosens up | Anywhere in the gym.
  Why: "The sling never slips off the pin at quite the same instant, so every throw is a little different."
- **Headline**, running: "Arm swinging: sling has not let go yet". End: "Five throws: middle 4.9 m, spread 1.0 m".
- **Controls**: build steps; throws 1-10; counterweight 1-2 kg. **Failure** (built in): ball put in the wrong way round the sling, or no trough: it drops out; feet not locked: the frame rocks and tips.
- **Try this**: "Ten throws" (the middle settles down). "One throw each" (this machine against one set 3 degrees later: the wrong one often wins; five throws each sorts it out).
- **Problem**: "Five throws: 4.4, 4.9, 5.4, 4.7, 5.1 m. Find the middle (average) and the spread." 24.5 / 5 = **4.9 m; 1.0 m**.
- **plain**: "one throw = the design + a bit of luck; many throws show the design". Board: what the model keeps (lengths, weights, sling) and leaves out (size, wind, paint).
## 2. `round1` (B5.2) · gym · "Longer throwing arm: longer throw?"
- **Hands**: slide the axle along the arm to three positions, three throws each; the flags stay. Then pick one other part and test three settings of it. **Seen**: 6 to 1: arm sweeps lazily, ball goes up and nearly lands on the machine (0.6 m). 4 to 1: 4.9 m. 3 to 1: 9.9 m, over the basket.
- **Wrong idea**: "the longer the throwing arm, the further it goes"; "nothing reached the basket, so round one failed". **Surprise**: the longest arm throws shortest: the weight side is so short that the counterweight hardly falls. **One picture**: three machines' ghosts laid over each other, one tall counterweight drop, one tiny one.
- **PREDICT**: "The arm is 60 cm long. You can put the axle so that the throwing side is 3, 4 or 6 times as long as the weight side. Same 1.5 kg. Which throws the furthest?"
  **3 times** | 4 times | 6 times: longest arm, fastest tip | All the same: same weight, same energy.
  Why: "With a short weight side the counterweight falls only a little, so it has little energy to give." (Drop 28, 22, 15 cm: read it on the ruler beside the weight.)
- **Headline**, running: "Throw 5 of 9: 4 to 1". End: "3 to 1: 9.9 m. 4 to 1: 4.9 m. 6 to 1: 0.6 m. Nobody in the basket yet: now we know which way to go".
- **Controls**: arm split 2-6 to 1; counterweight 0.5-2.5 kg; sling 20-60 cm; release 0-100. **Failure**: backwards, on itself, crack, slam: each gets a flag and a name in the log; none is deleted.
- **Try this**: "Shortest sling" (backwards). "Too much of everything" (2 to 1, 2.5 kg: crack).
- **Problem**: "The 1.5 kg counterweight drops 15 cm at 6 to 1 and 28 cm at 3 to 1. How many times more energy can it give at 3 to 1?" 28 / 15 = **about 1.9 times**.
- **plain**: "energy ready to use goes up with weight and with how far it drops" (lab 1, the probe tower).
## 3. `modify` (B5.3) · film desk beside the machine · "It fell short. What does the film tell me to change?"
- **Hands**: scrub the slow film to the instant the sling opens; lay a protractor on the ball's path; then change **one** thing and throw three. A second-change drawer is open, not locked: if they change two things the log prints "2 changes: we cannot tell which one did it". Evidence, not a rule. **Seen**: the ball leaves almost straight up; with a later release it leaves at 50 degrees, lower and much further.
- **Wrong idea**: "too short means it needs more power". **Surprise**: 3 m further for no extra energy: the ball leaves at the same speed, 9 m/s, only aimed better. **One picture**: the two paths as strings of white balls, steep and short, low and long, from one machine.
- **PREDICT**: "Your ball left at 71 degrees, nearly straight up, and landed at 4.9 m. You bend the pin so the sling lets go later. Same weight, same arm. What happens to the distance?"
  Shorter: it does not go as high | Same: same energy, same distance | **Longer** | It hits the floor in front. Compute from the setting (at release 0 the last one is right).
  Why: "The ball gets the same energy, but more of its speed now points along the gym."
- **Headline**, running: "Sling open: 9.2 m/s at 50 degrees". End: "One change, release 40 to 15: 4.9 m to 8.1 m. Same energy to the ball: 2.1 J".
- **Energy account** (glass column from lab 2): counterweight could give 3.2 J; ball 2.1 J, two thirds; the rest: weight not yet fully down and still swinging, arm lifted, axle warmed.
- **Controls**: one or more of counterweight, split, sling, release; film time. **Failure**: a change that makes it worse is logged as useful: "now we know".
- **Try this**: "Add weight instead" (1.85 kg: 8.3 m too, but see the next tab). "Longer sling" (55 cm: no better, 4.0 m).
- **Problem**: "Which test shows that the *sling* made the difference? A: sling 42 to 50, nothing else. B: sling 42 to 50 and 0.5 kg more." **A**. In B, say why you cannot tell.
- **plain**: "look at how it failed, change one thing, test again".
## 4. `tradeoff` (B5.4) · two machines side by side · "Both throw 8 metres. Which one do I trust?"
- **The heart of the lab.** *Blue*: 2.0 kg, 3 to 1, release 67. *Orange*: 1.5 kg, 4 to 1, release 15. Both land at 8 m on average. Ten throws each: Orange puts about **8** in the basket, Blue about **2 or 3**.
- **Hands**: load both, throw ten each; then hang two tags on every change made so far, **"what we gained"** and **"what we paid"**, from a tray (distance, steadiness, weight, axle load, height, spare reach). A tag with no evidence in the log falls off. **Seen**: ten flags in a tight clump, ten flags strewn over 3 m; Blue's balls near the roof at 8 m, axle needle at 207 N against 40 N.
- **Wrong idea**: "more power is better"; "same average, same quality"; "a good change costs nothing". **Surprise**: the machine with less energy wins. **One picture**: both clouds of landing marks on the gym floor, one like a coin, one like a carpet.
- **PREDICT**: "Two machines both throw 8 m on average. Blue uses 2.0 kg and lets go early. Orange uses 1.5 kg and lets go late. Ten throws each: which puts more balls in the 60 cm basket?"
  Blue: more power | **Orange** | About the same: both average 8 m | Neither will hit it at all. Answer from the model's spreads, not from ten lucky throws (if luck reverses it, say so and offer ten more).
  Why: "At Orange's setting a small slip of the sling hardly changes the distance; at Blue's setting the same slip costs a metre."
  Then show it: slide the release on each by 3 degrees: Orange moves about 0.2 m, Blue about 1 m.
- **Headline**, running: "Orange 4 of 5, Blue 1 of 5". End: "Same average. Orange 8 in 10, Blue 2 in 10".
- **Be fair to Blue**: ask for 11 m and Orange cannot reach at any release (its best is 8.4 m); Blue can, by letting go later (release about 58). *That* is the trade: steady against spare reach. Never say "Orange is best"; say "best for this job".
- **Controls**: both machines' weight, split, sling, release; basket 4-14 m. **Failure**: Blue at 2.5 to 1: crack; Blue with narrow feet: tips.
- **Try this**: "Move the basket to 11 m". "Make Blue steady" (keep 2 kg: a 5.7 to 1 arm let go very late lands at 8.1 m and hardly moves with a slip: it is the *setting*, not the weight, that scatters).
- **Problem**: "Orange: 8 baskets, 2 within 1 m, 1.5 kg. Blue: 2 baskets, 4 within 1 m, 2.0 kg. Ten throws each, 10 and 5 points, plus 1 for each 250 g under 2.5 kg. Who wins?" 80 + 10 + 4 = **94**; 20 + 20 + 2 = 42.
- **plain**: "every gain is paid for somewhere: say what you gained and what you paid".
## 5. `round2` (B5.5) · gym with the design map · "We hit it. Why do another round?"
New job: the basket moves to **12 m**. Round one's winner tops out at 8.4 m.
- **The map**: a table-top landscape: left-right = release, front-back = counterweight, **height = distance**. It starts in fog. Each design the student has thrown stands as a pin with its own spread bar and clears the fog round it; changing the split or sling swaps the whole landscape. A painted line shows "12 m". Fog never clears by itself.
- **Hands**: plant a peg on the map to choose the next design; the real machine rebuilds itself; throw three; the pin rises. **Seen**: hills and slopes. On a steep slope the pins have long spread bars; on a hilltop, short ones.
- **Wrong idea**: "once I have found the best setting, it stays the best"; "a second round is only for people who failed". **Surprise**: change the arm and the best release moves; and the steadiest design sits on a **hilltop**, where a slip in any direction hardly matters. **One picture**: the landscape rising out of the fog, the student's pins across it, the machine standing behind.
- **PREDICT**: "With the 4 to 1 arm and 1.5 kg, the longest throws came from letting go very late, about 5 degrees before straight. You fit the 3 to 1 arm. Is 5 degrees still the best release?"
  Yes: best is best | **No, it should now let go earlier** | No, even later: it should never quite let go | Release stops mattering.
  Why: "The new arm swings differently, so the ball points the right way at a different moment: about 20 degrees, 11.8 m instead of 10.7 m."
- **Headline**, running: "Design 7: 3 to 1, 1.5 kg, release 20: 11.8 m". End: "Round 1 best: 0 of 5 at 12 m. Round 2 best: 5 of 5, spread 20 cm". (1.525 kg, 3 to 1, release 20: 12.1 m.)
- **Controls**: weight (25 g washers), split, sling, release; basket 8, 10 or 12 m. **Failure**: 12 designs only (a term's gym time): fog stays where they never looked, and they must say so.
- **Try this**: "Start from the best of round 1". "Start somewhere wild" (2.5 to 1): does it reach the same hill?
- **Problem**: "At release 17, 20 and 23 design A lands at 11.7, 11.8, 11.7 m. Design B at 42, 45, 48 lands at 12.7, 12.1, 11.4 m. The basket is at 12 m, and the pin slips 3 degrees. Which would you choose, and what one small thing would you still change?" **A**, plus a little more weight. (A: 1.5 kg, B: 1.75 kg, both 3 to 1.)
- **plain**: "test, learn, change, test again: the best design is found by going round, not by guessing once". End card: their round 1 and round 2 scores, both films, their own gain-and-pay tags.
## Flags, worst first
1. **The lab stands on three patterns**: 4 to 1 throws too steeply at release 40; Orange beats Blue at one average; the best release moves with the split. Check them in the real model, with sideways scatter as well, before drawing `tradeoff`.
2. **Giveaway**: never show the full map, the best release, or "hilltop" before `round2` ends. In `tradeoff` do not print the spreads first. Do not name a machine "Big" or "Careful" on stage or in the question: call them **Blue** (2.0 kg) and **Orange** (1.5 kg).
3. **Boring risk**: 60-odd throws. First one slow; repeats at 3 times speed with "throw 3" and "throw 5" buttons.
4. **Safety look**: soft ball, laundry basket, rope line, long cord, nobody in front or behind (backward throws are real). No castle, no enemy, no "weapon".
5. **Trick risk**: "early" and "late" must be shown on the film before they are used in a question. "4 to 1" always comes with the picture of the two sides.
6. **Honest numbers**: the log keeps every throw; averages always show how many throws they come from. Axle limit and slip are ours: say "we chose".
7. A steady hilltop needs only the slip to be random; if the engine also varies ball weight or trough friction, recheck the 20 cm.
