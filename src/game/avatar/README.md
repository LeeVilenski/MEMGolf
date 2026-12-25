# Golfers: the table tennis game's characters

The golfers are the characters from MEM Table Tennis (LeeVilenski/MEM-TT), copied
from its commit bbffa6a:

| Here | There |
| --- | --- |
| `body.ts`, `detail.ts`, `dimensions.ts`, `face.ts`, `hair.ts`, `hand.ts`, `head.ts`, `index.ts`, `looks.ts`, `rig.ts`, `shapes.ts`, `skin.ts` | `src/render/avatar/` |
| `fabric.ts` (the painted shirts) | `src/render/fabric.ts` |
| `styles.ts` | cut down from `src/game/styles.ts`: only each character's name and bat hand |

Imports point at the local copies. Otherwise the code is unchanged, apart from a few
additions for golf, each marked MEMGolf:

- `rig.ts`: `shapeArm`, `solveLeg`, `look`, `swingTail` and `hipX` are protected
  rather than private, so the golf rig can reuse them.
- `index.ts`: `Avatar` takes a look as well as a character (the golf game's own
  players), and a rig to build on (the golf rig). `posed()` updates the joints and
  foot shadows after posing the rig directly.
- `looks.ts`, `body.ts`: `golfGrip` builds both hands round a golf club's grip,
  each hand joint's frame the club's (as the bat hand's is the bat's).
- `hand.ts`: a `GOLF` hand pose (all four fingers wrapped round the grip, the thumb
  down the shaft) and `golfGrips()`: where each hand sits on the grip. The grip runs
  diagonally across the fingers, index finger lowest; the trail palm faces the
  target and the lead hand's back does, each turned a little forward so the wrists
  aren't bent too far.

New for golf:

- `golfRig.ts`: `GolfRig`, the same skeleton given a whole pose each frame: knees and
  hips, the upper body's lean and twist, the feet, the gaze, the bat hand on the
  putter and the free hand on its grip above it (or posed, a loose fist). Poses are written for a
  right-hander and mirrored for a left-hander.
- `golfPoses.ts`: the putting stance and stroke (a pendulum from the shoulders; side-on
  in a wheelchair), and the celebrations, picked by the score: a leap and spin for a
  hole in one, a fist pump or the putter raised high under par, a salute at par, a
  shrug one over, a slump worse than that.
- `outfits.ts`: unlocked outfits (shirt, legs, shoes and a hat), and hats and glasses on their own, worn over any golfer.
- `golfer.ts`: builds a golfer: one of the characters, or a look made from the setup
  screen's colours and haircut.

`../Golfer.tsx` draws the golfer in the course's toon shading (`?shading=real` keeps the
characters' own materials), with a putter in the hand.
