# GL3 — drawing a lab in real 3D

`smartlab/gl3.js`, on three.js (`three.bundle.js`, made by `build-three.mjs`). Read next to
`sims-g6c-3.js`, the worked example. Metres, **Z up**, X to the right, −Y toward the student.

## 1. The shape of a stage function
```js
function drawRods(S, g) {
  const p = S.p, G = window.GL3, K0 = window.KITMS;
  const sc = G.scene(S, 'rods' + p.d, K => {          // key: everything that changes GEOMETRY
    K.lab();                                           // build once
    const rod = K.rod([0, 0, .1], [.5, 0, .1], p.d / 2000, 'copper');
    const m = K.meter('BATH', { at: [-.2, -.1, 0], rot: [0, 0, .3] });
    return s => {                                      // every frame: move, recolour, show
      m.show(s.T.toFixed(1), '°C', '#FFB27A');         // read s (the live state), never the captured S
    };
  }, { radius: .6,                                     // half-width the shadows must cover
       frame: [[-.25, -.15, 0], [.55, .1, .2]],        // the box that must fill the stage
       view: { theta: -1.4, phi: .4 } });              // home angle: −π/2 is straight on
  G.draw(g, S, sc, { bg: '#141A24' });
  G.handle(g, S, [x, y, z], 'rod');                    // gold ring → def.onDrag(S, { id, x, y })
  // a ring on a straight rail from a to b, in onDrag: S.u = clamp(GL3.along(S, e, a, b), 0, 1). Never share out the screen line
  // evenly: in perspective the ring then runs away from the finger
  G.labels(g, S, [{ at: [.5, 0, .1], text: 'copper', sub: '8.9 cm', side: 'r' }]);
  K0.header(g, 'The finding, with its number', 'the conditions');
}
```
Set `bloom: false` and `is3D: true` in the registration; `S.cam = L.Camera({...})` in `setup()` as
before (`frame` then aims it for any screen shape; the student's own orbit is never undone).

**Rules that save an hour each**
- The builder runs only when the key changes. A slider that changes a size belongs in the key; one
  that changes a position, colour or reading belongs in the update.
- Module scope must not touch `window.GL3` — tests load the file with no DOM.
- Never make geometry, materials or textures in the update. Many similar bodies = one `K.swarm`.
- `K.screen(...).paint(key, fn)` repaints only when `key` changes.
- Pale bench (the default) for objects and shadows; `top: 'slate', room: .1–.35` when the subject is
  light, flame or glow. Additive glows vanish on a bright background.
- Keep the scene 0.1–5 units across, whatever a unit stands for, and state the scale.
- Drag: `GL3.along` (above) for a ring on a rail. A paused stage must still obey the hand: step the lab a little in `onDrag`.
- A button on the stage that stands for a control of the deck: `L.set(S, key, value)`. It does all the control itself
  does (onChange, setup, the deck laid out again) and says false while that control rests.
- `off: S => S.running ? 'Wait until the ball has landed' : ''` on a control rests it while it cannot act, with its reason in
  sight. A control that does nothing and does not say so is a fault.
- `setup(S)` is also what Reset and "Predict again" call, while `S.p` keeps what the hand last moved. Put back there whatever
  would let the stage answer the new question already (a year, a place, a plug left in). studentchk AFRESH looks for it.
  During those two calls `S.afresh` is true (not when a tab or a "Try this" opens), if you need to tell them apart.
- `S.t` is the engine's own clock: it already counts. A lab that adds to it runs at the wrong speed and no check fails. Keep your
  clock under another name (`S.ta`).
- Give the tests nothing new: all randomness seeded, no `Date`, no `Math.random`.

## 2. Materials — `K.mat(name, overrides)` or the name itself
steel chrome aluminium iron castIron copper brass gold lead · plastic gloss rubber matt ceramic foam
paper · wood slate laminate tiles plaster soil stone · wax skin tissue leaf · glass liquid ice · glow
(unlit). A colour string `'#2F6FED'` is plastic of that colour. Pass changes as `m: { color, roughness, opacity, emissive, … }`.

## 3. The kit
Every call takes `{ at, rot, dir, in: group, m, cast, receive, order, temp }`; `temp` (°C) is what the
thermal camera sees (`G.draw(…, { ir: { lo, hi, room } })` paints it and its scale).
- **Solids** `box([w,d,h])` bevelled · `cyl(r,h,m,{r2})` · `sphere` · `lathe([[r,z]…])` anything turned ·
  `tube(points,r)` · `rod(a,b,r)` · `extrude([[x,y]…],depth)` · `plane` · `blob(r,(x,y,z)=>k)` soft body, `.set` · `mesh(geometry)`
- **Many** `swarm(n, radius|geometry, mat)`: `.at(i,x,y,z,scale,quat)`, `.tint(i,colour)`, `.done(count)`
- **Marks** `arrow(colour,r).set(a,b)` · `beam(colour,r).set(a,b).power(k)` · `track(n,colour).set(points)` · `field(nx,ny,w,h)` a computed picture · `screen(w,h).paint(key,fn)`
- **Soft** `puffs(n,{…})`: `.emit`, `.step(t)` steam, smoke, spray · `glow` · `lamp(colour,power,{at})` · `contact`
- **Glass** `beaker cylinderGrad conical roundFlask testTube jar tank vessel(profile)` — all `.fill(z, colour, alpha)`
- **Instruments** `meter(title).show(v,unit,colour,sub)` · `thermometer(len).read(T,lo,hi)` · `probe` · `cable` · `ruler` · `stand(h).clamp(z,reach)` · `burner().flame(power,air,t)` · `hotplate().heat(T)` · `balance().show(v)`
- **Cut** `K.cut(group, normal, d).at(d)` opens anything · **Keep** `K.keep(object,w,d,h)` labels stay off it (meters are kept already)

## 4. Places
`K.lab({ top, room, w, d, at, turn })` · `K.sky({ elevation, azimuth, clouds }).sun(el, az)` — moves the
real light too, day to night · `K.terrain(w,d,nx,ny,height(u,v),colour(u,v,z,slope),{ skirt })` · `K.water(w,d).step(t)` ·
`K.space()` with scene options `{ env: .04, key: 3.2 }` · `K.planet(r,key,paintMap,{ atmosphere, star })` · `K.fluid(inner,outer)`.
See them all: `node gl3-demo.mjs`.

## 5. What makes it look real
Bevels. Correct relative size. Contact with the ground: nothing floats. Something printed on it — a
scale, a maker's plate. Cables that sag. Liquid with a surface. One warm key light and shadows that
fall the same way. Three materials in a scene, not one. A camera low enough to see a horizon.

## 6. What the critic fails at once
Grey untextured primitives · a scene that fills less than half the stage · labels in mid-air · text
under 11 px · glowing arrows with no meaning · particles that do not obey the model · a cut-out
"X-ray" instead of `K.cut` · anything cartoon · an empty bench with a graph card over it.

## 7. Predict first, plain words (lab-core, Grades 3–8)
```js
predict: { conduction: {                       // one entry per set-up value
  ask: 'Which rod will melt its wax the furthest?',
  options: [{ v: 'copper', label: 'Copper' }, { v: 'steel', label: 'Steel' }],
  answer: S => 'copper',                       // read from the run, so it stays true at any setting
  done: S => S.ts > 300,                       // when the result can be seen
  why: S => 'Copper passes energy along 25 times better than steel.' } },
plain: S => 'energy each second = how well it conducts × thickness × temperature difference ÷ length',
```
`about` (optional, `S => string`) names what the question depends on: when it, the question or the options
change, the lab runs on and offers "Predict again". Put the numbers the answer depends on in the question itself. `now` (optional) says what the student must do before the result can show. Any entry may be a function
of S. The lab waits, asks above the stage, starts on the student's choice (or "Just run it"; a lab that waits for a release on the stage sets `skipWord: 'Skip the guess'`), and compares
the guess with the result when `done`. It asks again on Reset, a new set-up or a "Try this". The
harness switches it off; look at it with `pageshot.mjs`. `plain` (text, or a function of S) shows the
relation in words and folds the equation behind "Go deeper".

**Labels that crowd.** Give a set of parallel things (rods, tubes, plants) `col: true` on each label and
they line up in one column at the right, top to bottom in stage order. A label with no free place becomes a
number on the stage, named in a line under it, so nothing is lost on a phone. On a 390 px stage
(`g.w < 560`) leave out any label that repeats a readout: no label may cover a meter.
The narrow layout starts below **640 px of stage** (`o.frameN`): use that same number for your own narrow layout, never 560.
A small laptop (1280 px window) has a stage of 636 px, so it gets the narrow frame; `ship` takes a picture of every set-up there.

**`refit: true`** in a scene's options: when a slider can make the apparatus bigger, the new `frame` is fitted at the
angle the student has chosen. Without it the view is fitted once per tab, and a grown block runs off a phone.
A label's `side` may also be an angle in radians (−1.57 is up).

**Labels hold still.** A label keeps the place it has while that place is free, and moves to a better one only when that
has been free for 2.5 seconds. If something will appear later (an arrow, a flame), give its largest box to `avoid` from the start.
**`P.tag(x, y, text, colour, align, dy, off)`**: `off` is the radius of the dot being named, so the gap is the same on either side.
**Names under bars** (`xticks` + `xfmt`) break into lines or rows by themselves on a phone; never shorten them by hand.

**A control that hangs on another control** needs only its `when`: the deck lays itself out anew as soon as the answer changes,
also when the value was changed by a ring on the stage, and never while the student holds a slider. `rebuild: true` is not needed any more.

**A choice that changes the scene must open in frame.** The camera is fitted once for a set-up, then it is the student's. If a choice makes the
scene bigger or moves it, give `frame` for that choice and `refit: true`. `studentchk` clicks every choice and every idea under "Try this"
and reports a ring that opens outside the stage.
