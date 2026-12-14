# MEMGolf

Arcade 3D minigolf for mobile, inspired by *3D Ultra Minigolf Adventures*: themed courses, risky hole-in-one shortcuts, and power-ups for messing with your mates.

**Stack:** Next.js (App Router) · react-three-fiber + drei · Rapier physics · Zustand · Vercel (Neon later for saves/leaderboards)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 on your phone (same Wi‑Fi, use the Network URL) and turn it landscape.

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
| 2b | Pass-and-play for 2–4 players | |
| 3 | Power-ups: Bomb, Lightning, Shield, Spring, Ballgrow + Magnet, Ghost, Freeze, Swap, Fog, Rewind | |
| 4 | Solo mode: CPU opponents that use power-ups, medals | |
| 5 | Online: live rooms (join code) and play-at-your-own-pace games | |
| 6 | The Pub and Space Station courses (18 holes each) | |
| 7 | Sound, music, menus, polish | |

### Design notes

- **Courses:** Wild West, The Pub (pool tables, dartboards, beer-mat bumpers), Space Station. More to come.
- **Shortcuts:** every hole has a risky route that can give a hole-in-one. Miss it and you're out of bounds (+1, back to where you were). You can still ace a hole the normal way.
- **Lightning:** zaps every ball within range of yours, flinging them away from your ball at speed — could send them out of bounds, further away, or (oops) closer to the hole.
- **Players:** up to 4 for now.
- **Determinism:** ball rules run on the fixed physics step (1/120 s), so a shot behaves the same on every device. Online play will send the shot and resting positions.

## Neon Wild West (par 54)

A six-stop sunset carnival adventure. Every hole has a safe, intended route and a riskier shortcut.

| # | Hole | Par | Shortcut |
|---:|---|---:|---|
| 1 | The Welcome Mat | 3 | Diagonal saloon-door plank |
| 2 | The Tipsy Saloon | 3 | Polished lane between the barrels |
| 3 | The Great Escape | 3 | Jump the stable pen |
| 4 | Prickly Business | 3 | Thread the cactus garden |
| 5 | The Wobbly Crossing | 3 | Kicker jump across the ravine |
| 6 | The Last Chance Waterfall | 3 | Cave tunnel behind the falls |
| 7 | The Mine Shaft | 3 | Narrow timber chute to the lower green |
| 8 | Fool's Gold | 3 | Hidden tunnel past the sorting wheel |
| 9 | The Gold Rush Express | 3 | Jump the ore-cart transfer |
| 10 | The Wanted Man | 3 | Straight shot through the sheriff's office |
| 11 | The Bandit's Ambush | 3 | Cannon-ramp launch over the barricades |
| 12 | The Jailbreak | 3 | Escape through the cell-wall gap |
| 13 | The Ringmaster's Challenge | 3 | Elevated centre-ring line |
| 14 | The Ferris Wheel | 3 | Narrow shot through the wheel supports |
| 15 | Bumper Ball Boulevard | 3 | Direct line through the bumper arena |
| 16 | All Aboard! | 3 | Plank shortcut over the carriage route |
| 17 | The Trestle of Terror | 3 | Central kicker across the ravine |
| 18 | Sunset Showdown | 3 | Full-length diagonal plank |

### The six districts

1. **Dusty Gulch** — saloon, stable yard and timber town.
2. **Cactus Canyon** — prickly slaloms, ravines and waterfall cave.
3. **Gold Rush** — mine shaft, gold sorting and ore-cart machinery.
4. **Outlaw Territory** — sheriff's office, bandit camp and jail.
5. **The Carnival** — circus rings, Ferris wheel and bumper cars.
6. **The Last Train** — railway station, trestle bridge and sunset finale.

The environment uses a warm neon-sunset palette, layered red-rock mesas, a distant saloon, mine headframe, windmills and a lit-up Ferris wheel. The automatic desert dressing adds per-hole mesas, dunes and cacti around the playable footprint.

Jump to any hole for testing with `?hole=N`, or tap a hole number on the scorecard.

## Adding a hole



Holes are pure data — see `src/game/holes/types.ts` and `src/game/holes/wildWest01.ts`. Pieces: `floor`, `strip` (ramps / planks), `wall` (can slope up ramps), `post`, `spinner`, `mover` (minecarts / tumbleweeds), `ridecart` (ride-on minecarts), `current` (flowing water), `tunnel` (mine shafts), `decor`. Posts can be `cactus`, `barrel`, `bumper` or `rock`; floors can be felt, `water` or `boards`; `setting: "mine"` swaps the desert for an open-pit mine. `src/game/holes/build.ts` has helpers — e.g. `wall(a, b, { cut: [plank] })` cuts a gap wherever a plank passes through. Desert scenery and the Par sign are placed automatically.

Tuning for the putting feel lives in `src/game/constants.ts`.

The golfer (`src/game/Golfer.tsx`) is built from simple shapes so each player can have their own colours and hairstyle (`GolferLook`). Placeholder art is built from simple shapes; the plan is to bring in the free (CC0) Kenney Minigolf Kit models where they help.
