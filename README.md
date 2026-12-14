# MEMGolf

Arcade 3D minigolf for mobile, inspired by *3D Ultra Minigolf Adventures*: themed courses, risky hole-in-one shortcuts, and power-ups for messing with your mates.

**Stack:** Next.js (App Router) · react-three-fiber + drei · Rapier physics · Zustand · Vercel (Neon later for saves/leaderboards)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 on your phone (same Wi‑Fi, use the Network URL) and turn it landscape.

## Modes

- **Solo** – just you, or you against up to 3 CPU golfers (Dusty, Tumble Tess, Old Pete) at Easy, Medium or Hard. CPUs test-putt in a copy of the physics world before every shot (spinners and carts included), judge risk at their own skill level, and use power-ups on you — including mid-roll bombs. Finish a round for a 🥇/🥈/🥉 medal (Gold = 6 under or better, Silver = par or better); your best round is saved on the device.
- **Pass & Play** – 2–4 players on one phone. Every ball is on the course at once and you take turns shot by shot (balls can knock each other — knock someone off the course and it's +1 to them; knock them in and it counts for them!). Tee order follows honours (best score on the last hole goes first). A hole stops at 10 strokes.
- Test shortcuts: `?hole=7` jumps to a hole, `?players=3` starts a 3-player game.

## Power-ups

Roll over a **?** crate to collect one (carry up to 2, kept between holes; crates come back after a couple of turns). Use **one per turn** from the tray by the dial — before you putt, or **while your ball is still rolling** (the tray glows: wait until you're right next to someone, then hit it).

| | Power-up | What it does |
|---|---|---|
| 💣 | Bomb | Explodes on your ball: anything right next to it is launched sky-high — maybe off the course (+1 to them) |
| ⚡ | Lightning | Zaps every opponent ball near yours away from you at speed |
| 🧊 | Freeze | Opponent's next putt is capped at half power |
| 🌫️ | Fog | Opponent can't see their aim arrow next turn |
| 🔄 | Swap | Swap places with an opponent's ball |
| 🛡️ | Shield | Put it up in advance: blocks attacks until your next turn |
| 🦘 | Spring | Use mid-roll to hop over trouble (or arm it before the shot for a JUMP button) |
| 🎈 | Ballgrow | Giant ball for this shot — bowls others over (too big for the cup!) |
| 🧲 | Magnet | The cup pulls your ball in hard this shot |
| 👻 | Ghost | Your ball goes straight through walls this shot |
| ⏪ | Rewind | Undo your shot — even mid-roll as it heads for the edge — stroke refunded, go again |

Solo games only give out the non-attack power-ups.

## Controls

- **Touch the ball and pull back** to aim. Further = harder. Let go to putt. Add a second finger to cancel.
- **One finger anywhere else** orbits the camera. **Two fingers** zoom.
- **Overview** flies up for a top-down look at the hole.

## Plan

| Phase | What | Status |
|---|---|---|
| 1 | Putting physics, touch controls, camera, one test hole (Wild West 1) | ✅ |
| 1b | Cartoon golfer (recolourable, swings with your power), behind-the-ball camera, chequered felt, sandstone walls, sky + clouds, strokes dial | ✅ |
| 2a | Course framework, hole sequence + scorecard, the 18 Wild West holes | ✅ |
| 2b | Pass-and-play for 2–4 players: setup menu, turn-by-turn play with every ball on the course, handover screen, multi-player scorecard | ✅ |
| 3 | Power-ups: Bomb, Lightning, Shield, Spring, Ballgrow + Magnet, Ghost, Freeze, Swap, Fog, Rewind | ✅ |
| 4 | Solo mode: CPU opponents (Easy/Medium/Hard) that use power-ups, medals, best round | ✅ |
| 5 | Online: live rooms (join code) and play-at-your-own-pace games | |
| 6 | The Pub and Space Station courses (18 holes each) | |
| 7 | Sound, music, menus, polish | |

### Design notes

- **Courses:** Wild West, The Pub (pool tables, dartboards, beer-mat bumpers), Space Station. More to come.
- **Shortcuts:** every hole has a risky route that can give a hole-in-one. Miss it and you're out of bounds (+1, back to where you were). You can still ace a hole the normal way.
- **Lightning:** zaps every ball within range of yours, flinging them away from your ball at speed — could send them out of bounds, further away, or (oops) closer to the hole.
- **Players:** up to 4 for now.
- **Determinism:** ball rules run on the fixed physics step (1/120 s), so a shot behaves the same on every device. Online play will send the shot and resting positions.

## Wild West (par 55)

| # | Hole | Par | Shortcut |
|---|---|---|---|
| 1 | Dead Man's Plank | 3 | Railless plank straight to the cup |
| 2 | Barrel Run | 2 | Thread the gap between the front barrels |
| 3 | Up the Mesa | 3 | Narrow plank climbing to the raised green |
| 4 | Rattlesnake Pass | 3 | Two planks across the S-bend on one line |
| 5 | Minecart Express | 3 | Open-pit mine: putt into a ride-on minecart that carries you across and tips you onto the green |
| 6 | Bank Job | 3 | Narrow slot in the vault wall |
| 7 | Canyon Leap | 3 | Kicker jump over the canyon |
| 8 | Tumbleweed Alley | 3 | Long diagonal through rolling tumbleweeds |
| 9 | High Noon | 4 | Long plank climb to the mesa green |
| 10 | The Mine Shaft | 3 | Plank spur into a mine shaft that pops out by the cup |
| 11 | Prickly Pear | 3 | One clear diagonal through the cactus garden |
| 12 | Boot Hill | 2 | Pace it over the hill |
| 13 | The Rapids | 3 | Log across a river whose current sweeps you to a waterfall |
| 14 | Horseshoe | 3 | Plank across the horseshoe gap |
| 15 | Saloon Brawl | 3 | Pinball bumpers on the saloon floor |
| 16 | Ghost Town | 4 | Mine shaft under the town |
| 17 | Dust Bowl | 3 | Half-pipe bowl that sends over-hit putts back |
| 18 | Showdown | 4 | Two kicker jumps over the canyon |

Jump to any hole for testing with `?hole=N`, or tap a hole number on the scorecard.

## Adding a hole

Holes are pure data — see `src/game/holes/types.ts` and `src/game/holes/wildWest01.ts`. Pieces: `floor`, `strip` (ramps / planks), `wall` (can slope up ramps), `post`, `spinner`, `mover` (minecarts / tumbleweeds), `ridecart` (ride-on minecarts), `current` (flowing water), `tunnel` (mine shafts), `decor`. Posts can be `cactus`, `barrel`, `bumper` or `rock`; floors can be felt, `water` or `boards`; `setting: "mine"` swaps the desert for an open-pit mine. `src/game/holes/build.ts` has helpers — e.g. `wall(a, b, { cut: [plank] })` cuts a gap wherever a plank passes through. Desert scenery and the Par sign are placed automatically.

Tuning for the putting feel lives in `src/game/constants.ts`.

The golfer (`src/game/Golfer.tsx`) is built from simple shapes so each player can have their own colours and hairstyle (`GolferLook`). Placeholder art is built from simple shapes; the plan is to bring in the free (CC0) Kenney Minigolf Kit models where they help.
