# 8E-3 and 8E-4 · build notes (lane 8A)

Branch `claude/lane-8a`. Labs: `smartlab/sims-g8e-3.js` (`g8e-orbits`), `smartlab/sims-g8e-4.js`. New apparatus: `smartlab/a3-g8e-3.js` (`window.A3_8E3`).
The physics and the numbers come from lane 8E's sheets and scientist (`docs/labs/8e.md`). This file holds what was changed and why.

# 8E-3 · Orbits, from a Cannon to the Galaxy · design, version 2
**Why a new version.** In the first draft each tab was a small dark box beside a column of number panels, and things ran by themselves.
Now the thing itself fills the stage, the student's hand starts every event, and the numbers sit on the thing they belong to.

**One idea, seen six times.** A glass ghost flies on as if nothing pulled it. The real body leaves from the same place at the same speed.
At equal ticks a white thread joins the two: that thread is how far gravity has pulled it. Red arrow: the pull. Green arrow: the way it moves.

| Tab | Code | The hand | The moment of "wait, what?" |
|---|---|---|---|
| 1 `falling` · Newton's cannon | E3.2 | load the powder rod, aim, fire; every shot stays | each shot lands farther, until one never lands and comes back *behind* the cannon. The threads never stop growing: it fell all the way round |
| 2 `station` · Fall with the Space Station | E3.2 | let go of an apple; take away a tower 400 km high; give the cabin a sideways speed | on the tower the scales still read 9/10 of your weight, so gravity *is* there. Take the tower away and they read 0, with the same gravity |
| 3 `holding` · Switch gravity off | E3.1 | the switch, at a moment of your choice, to send the Moon through a gate | the Moon does not fly outward and does not drop: it goes straight on, sideways |
| 4 `sunmass` · Who pulls whom? | E3.3 | pour mass into Jupiter; weigh the Sun with sets of planets | the two pulls are always equal. Past about 80 Jupiters the planet lights up as a star; at 1,047 there are two suns, and no boss |
| 5 `small` · Throw a comet | E3.4 | place a lump of ice or rock, flick it, let go | on the way out the comet flies tail first |
| 6 `galaxy` · Find yourself in the Milky Way | E3.5 | carry a pin called You; pull out the black hole; pull all gravity | take away the giant black hole and the Sun's path hardly changes |

**Rules.** Nothing starts before the student has guessed and then acted (fire, cut, let go). No picture, meter or headline tells the answer first.
Question limits stay as in the sheet: asked only where a nudge of 3 % in speed or 2° in aim leaves the answer the same.
Every stretched size is stated on the picture. The full view comes first; the second view is a window in a corner, never half of the stage.

**Scientist's check (23 December):** 34 points, all mended. The worst: a ball that leaves Jupiter was said to have fallen in; a cabin at 10 km/s was said to leave;
the pull settings 1 to 3 % and 97 to 103 % had headlines and answers that disagreed (the slider now goes in tens, so each setting has one answer).

**Teacher's round (23 December):** 26 points, all mended. The worst: three answers were on the page before the question (the fall of the cabin, gravity off in the galaxy, the
speed for a circle in the graph). Now the lab holds still while a question is open, also when a stage button opens it. New: the window "In the first second" sets the 4.6 m that the
ball falls beside the drop of the round ground; the first question of `sunmass` is "which one pulls harder?"; You ride with the Sun until you carry the pin away.

## Critic, 8E-3 (one critic for all looks, who has not seen the code)
| look | commit | realism | composition | legibility | agency | science | teaching | wonder |
|---|---|---|---|---|---|---|---|---|
| 1 | 88d42dc | 6 | 6 | 6 | 5 | 6 | 5 | 6 |
| 2 | 36b8749 | 7 | 7 | 6 | 7 | 7 | 7 | 7 |
| 3 | 03d5c8e | 8 | 7 | 7 | 7 | 7 | 8 | 8 |
| 4 | 9981857 | 8 | 7 | 8 | 8 | 8 | 8 | 8 |
| 5 | 6834781 | 8 | 8 | 8 | 9 | 8 | 8 | 8 |
| 6 | 9885fa9 | 9 | 8 | 9 | 9 | 9 | 8 | 9 |

Sixth look: the critic passes it, with two lines at 8. The worst: old shots buried the small Earth when a shot leaves; a quick student was asked the galaxy's first question twice; a grey Jupiter; the
graph of the shots had no mark for those that never land. All six points mended.

Fifth look, the worst: the station's graph drew two readings for the same second; the galaxy asked its first question three times; the flight to Andromeda began at its end. Mended: one clock for the
graph; an answered question is not asked again; a flight of five seconds in which the Milky Way shrinks to a dot before Andromeda rises, with the question on arrival; a yellow middle and a dust ring.

Fourth look, the worst: at 80 % of the pull the headline said that the Moon left, though it comes back; on a phone two windows covered the cannon and You; a second glow hung in the day sky;
Andromeda's arms were ours. Mended: true words for 50 to 100 %; the phone's one-second window sits in the lower left corner and the galaxy keeps the whole stage while its clock runs; one sun;
Andromeda has tight, smooth arms and a big yellow middle, and the red button flies there; the station's graph shows the drop from 609 N to 0; Ceres keeps its whole path in the picture.

Third look, the worst: the red button broke the guided steps; "has caught fire" is false for a star; the 1,047-Jupiter star was dark at first; windows covered the Sun, the Earth and the gate.
Mended: while a guided step waits, the button reads REVEAL AND RUN and does that; "has lit up", because hydrogen turns into helium; a window looks for a free corner; Earth and Moon are drawn
smaller when they come near; the comet keeps its tail until the headline says that it fades; five graphs; a flight to Andromeda, whose disc fills the view with the whole Milky Way far below.

Second look, the worst: the star question was answered by its own picture; "it has fallen all the way" read as nonsense; the telescope window hid the Sun; the speed ring was too coarse. Mended:
Jupiter × 100 catches fire after the guess, small and red; new headlines; a fixed telescope; 0.01 km/s for each pixel near orbit speed; the Milky Way has its bar, dust and pink clouds;
a dark nucleus with jets that start on it; the question comes back when the experiment is changed after a skipped guess.

First look, the worst: the gate called visible hits missed; headlines answered open questions; FIRE before a guess froze the lab; Ceres was the comet's lump; the push
sideways had no question. Mended: the gate is a hoop judged where it is drawn, and says how many days too early or late; fall marks go all the way round the Earth (Newton's own
drawing); the dummy floats; corner windows step aside; Ceres, asteroid and comet are three bodies; the balance and the real wobble follow on the big button; Andromeda stands at its true distance.

# 8E-4 · The Scale of the Solar System · design, version 2
**New first tab, `rover` · Stop the rover! (E4.1).** A test rover rolls toward the edge of a crater on Mars and the student holds the STOP button. The solid rover is
where it really is, the glass one is where the screen shows it. The picture is minutes old and the STOP needs minutes too, so the rover rolls on through both waits:
28 m on 19 February 2027, 98 m on 3 March 2026. If nobody presses, the rover is over the edge while the screen still shows 14 m of ground. Speed 4.2 cm/s: NASA, Perseverance.
**Changed in the draft's five tabs:** the scene fills the stage, the second view is a window in a corner, the number panels are gone, one red button for the student's act.
**Fifth tab, `compare` · Jump on eight worlds (E4.4).** You jump on each world beside a glass figure of yourself that jumps on the Earth; each landing adds one column to the chart
(temperature, pull, day, year or speed). Same take-off speed everywhere, 2.8 m/s: 106 cm on Mars, 17 cm on Jupiter. The two drop tubes stay as a second choice.

**Scientist's check (23 December):** 25 points, all mended. The worst: "the same push" was wrong (with the same leg force you would not leave a deck on Jupiter; it is the same take-off
*speed*); the verdict of a lost rover spoke of a STOP that nobody had sent; "nothing here" was said while the walker stood where Jupiter belongs. The top speed of the rover, 152 m an hour,
is on NASA's page *Perseverance rover components*.

**Teacher's round, 8E-4 (23 December):** 18 points, all mended. The worst: own measurements were wiped when the telescope turned; the night team did the student's work; the walk ran away
before anything could be planted. Now the STOP is pressed blind and the run is shown again with the real rover; rods of 1 AU are laid to the planet; each jump starts with a guess of its height;
the walker stands until WALK is pressed and passes the first four planets in 15 s.

## Critic, 8E-4 (one critic for all looks, who has not seen the code)
| look | commit | realism | composition | legibility | agency | science | teaching | wonder |
|---|---|---|---|---|---|---|---|---|
| 1 | 927c94f | 6 | 5 | 5 | 7 | 7 | 5 | 6 |
| 2 | 7c5b84a | 7 | 6 | 6 | 8 | 7 | 7 | 7 |
| 3 | c71b0d2 | 7 | 7 | 7 | 8 | 7 | 8 | 8 |

First look, the worst: the ball could not be found in the magnifier; each reading needed eight new jumps; flags were planted behind the walker's back; the chart had tiny figures. Mended at 7c5b84a:
a second, stronger glass; one landing records all five readings; flags drop in front of the walker and a table compares you with the truth; one rod seen close up as 1 AU; a poster, a gym and a town.

Second look, the worst: a flag was recorded 5 m ahead of the walker, so a right answer was called wrong; "it had 28 m, and needed 28 m"; a second rover hung on the cliff; the full chart was a heap of
labels; four of the five readings were only bars. Mended: you walk behind a figure of yourself and its own metres count; the wreck lies on the slope and the numbers get a decimal; the finished chart
fills the stage with names printed on it; every reading has its own sight (thermometer, the Sun crossing the sky, a turning model, two balls on rails) and the reading before stands above it;
the first rod is laid alone; Voyager's line crosses the whole stage; the poster fills the stage while its question is open.

Third look, the worst: the bridge's headline told the student when to plant; guided step 3 locked the ring that it asked for; the year model and the poster's Sun were out of scale without a word; labels
still collided on the finished chart; the sights on Neptune and Jupiter were careless. Mended: a neutral headline with the planet's distance in AU, so that the student works it out; step 3 is open to the
hand; "times to scale, rings not", and the Sun's true edge on the poster; the walker has a stride; night falls on every sky; "1.2 s there + 1.2 s back = 2.4 s: twice as long"; the map comes close for the
first rod and draws back for the rest; the wreck is shown close up.
