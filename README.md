# MEM Mini-Golf

Arcade 3D minigolf for mobile, inspired by *3D Ultra Minigolf Adventures*: themed courses, risky hole-in-one shortcuts, and power-ups for messing with your mates.

**Stack:** Next.js (App Router) · react-three-fiber + drei · Rapier physics · Zustand · Vercel (Neon later for saves/leaderboards)

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 on your phone (same Wi‑Fi, use the Network URL) and turn it landscape.

## Modes

- **Choosing holes** – after picking Single player or Pass & Play (or in an online lobby, for the host): a **full course**; a **random** round of 1–18 holes, dealt from the easy ones, the novel ones, the big pars or absolutely anything (`src/game/holes/mixes.ts` has the pools); or **your own pick** of any holes from any courses, as many as you like. Dealt or picked, holes can be moved up and down, dropped or shuffled before teeing off, and the last pick is remembered on the device (`src/game/holePick.ts`). In a mixed round holes are numbered by where they come in it.
- **Solo** – just you, or you against up to 3 CPU golfers (Dusty, Tumble Tess, Old Pete) at Easy, Medium or Hard. CPUs test-putt in a copy of the physics world before every shot (spinners, carts, doors and the other balls included), judge risk at their own skill level (and, like people, often miss a hole-out from a long way off: Hard sees about a third of them), go out of their way to grab crates, and use every kind of power-up — bombs and lightning when you're close, freeze and fog on the leader, ghost through walls, magnet near the cup, springs and rewinds mid-roll. Finish a round for a 🥇/🥈/🥉 medal (Gold = 6 under or better over 18 holes, and in proportion for other lengths; Silver = par or better); your best round on each full course is saved on the device.
- **Pass & Play** – 2–4 players on one phone. Every ball is on the course at once and you take turns shot by shot (balls can knock each other — knock someone off the course and it's +1 to them; knock them in and it counts for them!). Tee order follows honours (best score on the last hole goes first). Everyone tees off from the same spot; if a ball is sitting on the tee when the next player's turn starts, it's lifted and they get a clean tee. A hole stops at par + 10 strokes. Between turns a short banner shows whose go it is — no tapping needed.
- **Online** – 2–4 players, each on their own phone or computer. One hosts and sends the others the four-letter code (or a link, `?join=CODE`); they choose the holes and tee off. Turn by turn, as in Pass & Play, and you watch each other line up and putt as it happens. The host starts each hole. If somebody loses touch they get their place back when they return (or by joining with the code again), and the host can play on without them. The host has to keep the page open: the game runs through their device, and isn't saved.
- **Carry on:** a full round is saved on the device at the start of every turn and the end of every hole, so if the page is closed the menu offers to pick it up, balls where they lay (shut it mid-roll and that shot is taken again). Practice, one-off challenges and test links aren't saved, and a new round only replaces the saved one after its first putt.
- Test shortcuts: `?hole=7` jumps to a hole, `?players=3` starts a 3-player game.

## Power-ups

Roll over a crate to collect what's painted on it (carry up to 2, kept between holes; a collected crate comes back after the next shot). Every crate always holds the same power-up, so you can plan for it. Bombs and Lightning are the commonest and Shields the rarest (`npm run audit:powerups` counts them, course by course). Use them from the tray by the dial — **both in the same turn** if you like — before you putt, or **while your ball is still rolling**.

| | Power-up | What it does |
|---|---|---|
| 💣 | Bomb | Arm it, and it goes off where your shot stops: any ball caught in the small blast is blown all the way back to the tee |
| ⚡ | Lightning | Charges your ball for the rest of the shot: any ball it gets near is zapped and hurled away |
| 🧊 | Freeze | Opponent's ball is frozen in a block of ice: for their next putt the power meter races up and down three times as fast |
| 🌫️ | Fog | Thick fog rolls over the opponent's next turn: no aim arrow and they can barely see the course |
| 🔄 | Swap | Swap places with an opponent's ball, if it's within 5 units of yours |
| 🔥 | Fire | Your ball leaves a trail of flames that burns until your next turn: any other ball that rolls into it is blasted into the air (once a turn; a putt is safe for its first few hand-widths) |
| 🧴 | Glue | Your ball leaves a sticky trail that stays until your next turn: any other ball that rolls into it is stopped dead (a putt is safe for its first few hand-widths, as with Fire) |
| 🛡️ | Shield | Put it up in advance: blocks attacks until your next turn |
| 🦘 | Spring | Use mid-roll for a big hop over trouble (or arm it before the shot for a JUMP button) |
| 🎈 | Ballgrow | Giant ball for this shot — bowls others over (too big for the cup!) |
| 🧲 | Magnet | The cup pulls your ball in hard this shot |
| 👻 | Ghost | Your ball goes straight through walls this shot |
| ⏪ | Rewind | Undo your shot — even mid-roll as it heads for the edge — stroke refunded, go again (a rewound tee shot still counts, so it can't buy a hole-in-one) |

In solo games, attack crates hold something useful instead (a bomb crate gives a Spring, lightning a Magnet, freeze Ghost, fog Ballgrow, swap Rewind).

## Controls

- **Aim** by turning the view (one finger anywhere): the arrow shows where the ball goes. For an exact line, **drag out from the ball** towards where you want it to go.
- **HOLD to putt** (right-hand side): press and hold the button — the power meter climbs to full and falls back again — and let go to putt at the power shown. To cancel, slide your finger off the button and let go, or press Esc.
- **Replay** (after a shot): watch your last shot again, and turn the view to see it from any angle. Slow-mo and restart buttons along the bottom.
- **Keyboard:** ← → (or A D) turn the shot, slowly at first and with Shift held; ↑ ↓ tilt the view; hold Space to putt (Esc cancels), and Space again to jump with a Spring armed. 1 and 2 use power-ups, O is the overview, C the scorecard, Enter the next hole.
- **Background sound** changes with the place: desert wind with birds in the morning and crickets at sunset, the mine, the pub's fire, with pints being pulled, pool shots, darts and a quiet murmur (`pub/sounds.ts`), surf, jungle insects, a theatre audience, the space station's air conditioning. Things go by now and then too: a coyote, monkeys, stage-door slams, a garbled announcement (`music/passing.ts`). All synthesised (`ambience.ts`); it can be turned off on its own in the ☰ menu, and stops when the page is hidden.
- **Music:** every course has a tune of its own (`music/tunes.ts`), played differently in each place (`music/styles.ts`) by a synthesised band (`music/band.ts`). Out West it's harmonica and hoofbeats on the trail, whistling and guitar at high noon, a honky-tonk piano in the saloon; the pub has a jig, which you can hear through the cellar ceiling; the island a steel band, then jungle drums; the theatre a pit orchestra; the space station lounge music, then theremins. The Haunted Mansion's creeping tune, and the things that go bump over it, are in `haunted/score.ts`. A new hole gets its place from the lists at the top of `ambience.ts`.
- **Two fingers** zoom. The camera starts behind the ball, looking roughly (never exactly) towards the pin, and anything between it and the ball turns see-through.
- **Following the ball:** once a putt has been rolling a moment, the camera swings slowly round behind the way the ball is going, looks ahead of it and pulls back as it speeds up; near the cup it frames the ball and the cup together, looking along the line between them. Turning the view yourself while it rolls takes over.
- **Special shots:** a jump or a launch (a kicker, a jump pad, the giant gun, a powder keg, a horse's kick) is watched side-on; a ride (a minecart, the barmaid's tray, the yard of ale) from high up behind; and a ball heading into the cup at speed in slow motion, from down low beside the cup, with a *Lipped out!* if it rolls over the edge and out. Slow motion slows the physics (and the obstacles with it), not the camera or the replay.
- **Overview** flies up for a top-down look at the hole.
- **Flyover:** each new hole opens close in on the pin, and the camera draws back along the way the hole is meant to be played, looking up the hole all the way (from above outdoors; low along the course in the pub and the mansion, where the furniture towers over it), until it settles behind the ball. Tap, or press Space, Enter or Esc, to skip it; *Fly over the hole* in the ☰ menu plays it again. Restarting a hole skips it, as does `?flyover=0` (for tests). The route is the way round on foot (the computer player's distance map, with no rides down mine shafts or in carts and narrow planks counted the long way round), so it shows the hole rather than the hole-in-one; a hole can set its own with `flyover` waypoints.

## Plan

| Phase | What | Status |
|---|---|---|
| 1 | Putting physics, touch controls, camera, one test hole (Wild West 1) | ✅ |
| 1b | Cartoon golfer (recolourable, swings with your power), behind-the-ball camera, chequered felt, sandstone walls, sky + clouds, strokes dial | ✅ |
| 2a | Course framework, hole sequence + scorecard, the 18 Wild West holes | ✅ |
| 2b | Pass-and-play for 2–4 players: setup menu, turn-by-turn play with every ball on the course, handover screen, multi-player scorecard | ✅ |
| 3 | Power-ups: Bomb, Lightning, Shield, Spring, Ballgrow + Magnet, Ghost, Freeze, Swap, Fog, Rewind | ✅ |
| 4 | Solo mode: CPU opponents (Easy/Medium/Hard) that use power-ups, medals, best round | ✅ |
| 5a | Online: live games between devices, by join code | ✅ |
| 5b | Online: play-at-your-own-pace games | |
| 6a | The Pub: 18 holes, inside and out, with working pool tables, darts and skittles | ✅ |
| 6b | One Small Putt (space, 18 holes) | ✅ |
| 7 | Sound (synth effects ✅), music ✅, menus, polish | |

### Design notes

- **Courses:** Wild West, The Pub (pool tables, dartboards, beer-mat bumpers) and The Haunted Mansion (one night, dusk to daybreak, right through a haunted house) and Mulligan's Island (washed up at dawn, off the top of a volcano by midnight) and The Royal Albatross (a night at the theatre) are all playable, and so is One Small Putt (a space station, the Moon, a flying saucer and a black hole).
- **Shortcuts:** every hole has a risky route that can give a hole-in-one — but the game never points it out. Miss it and you're out of bounds (+1, back to where you were). You can still ace a hole the normal way.
- **Physics:** low-ish gravity, so balls get a little air off the top of a slope and a hard hit off a wall pops them up; walls, barrels, posts and doors bounce the ball away properly rather than deadening it; bunkers stop a ball quickly; ball-on-ball hits are near-elastic; the cup pulls in slow balls near the lip so they drop instead of stalling on the rim; a ball that has rolled for too long, or is stuck in a current, is stopped.
- **Lightning:** from the moment you use it until your shot stops, your ball zaps every ball that comes within range (once each), flinging it away — could send it out of bounds, further away, or (oops) closer to the hole.
- **Nothing through anything:** two flat surfaces never share a plane (they flicker): lift one a little, or give the painted-on one a polygon offset. Random crates keep clear of props, thick walls and fenced-off corners (`cratesFor` in `src/game/powerups.ts`); a sign beside a high wall stands on the kerb (`parSign.post`, and `side` to hang its board to one side). Someone built of several meshes is tagged `fadeWhole`, so they fade out of the camera's way in one piece.
- **Lettering:** the HUD is dressed by one `.lettering-*` class per course in `globals.css`: a display face for names, scores and buttons, a plainer one for anything to read, and the course's boards and colours. Signs and flags use the same faces (`faces.ts`). The menu has a lettering of its own (Nunito), whichever course is behind it; only the course names are in theirs.
- **Messages:** set pieces and lost balls are announced in the course's own lettering (`misses.ts` has what's said for holes with something to fall into; anywhere else is a plain OOB).
- **Corner banks:** where a Mansion hole turns a corner, there's a block with a brass rail across the outside of it to play the ball off (`holes/haunted/bank.ts`).
- **Ground:** the courses are set into the desert floor; rolling off onto the sand is out of bounds, and the risky lines cross ravines.
- **Time of day:** the sun moves across the round — a crisp morning for holes 1–6, dusty high noon for 7–12, and sunset for 13–18 (windows lit). The off-course desert is a muted ochre so the felt always reads at a glance.
- **Landing spot:** every ball has a dark spot straight under it on whatever it would land on, so you can judge where a ball in the air off a kicker or spring will come down.
- **Sound & feel:** every sound is synthesised with the Web Audio API (no audio files): putter clack, ball knocks, bounces that sound like what was hit (wood, stone, glass, brass, cushion, carpet), cup rattle, splashes, boings, bangs and zaps. Indoors, they echo: a little in the pub, a lot in a crypt. A good score or a hole-in-one is played by the course's own band. Phones that support it buzz on putts, knocks and holes, and bombs and the giant gun shake the camera. The 🔊 button turns sound and buzz off (remembered on the device).
- **Records:** your best score on every hole and how often you've aced it are kept on the device (`src/game/records.ts`) and shown after each hole, on the scorecard and on the menu. Rounds with one person playing count (with or without CPUs); practice and pass-and-play don't.
- **Challenges:** three stars on every hole: par or better, under par, and no walls or penalties (`src/game/challenges.ts`; three holes that need a bounce allow one; an ace always counts as clean). A course's aces are collected too (aces with a Magnet are marked as assisted and don't count). They're worked out from the hole records, so the same rounds count.
- **Badges:** things to do besides the stars, listed beside them under *Challenges* with how far along each one is (`src/game/badges.ts`): aces, streaks, seeing every course, medals, beating the Hard CPUs, a few daft ones and a couple of secrets. Most are worked out from the hole records and best rounds, so earlier play counts; the rest from tallies kept on the device (`memgolf.stats.v1`). A badge once earned is kept. As with the records, only games with one person playing count, and not practice.
- **Prizes:** outfits, hats, glasses (`src/game/avatar/outfits.ts`), putters (`src/game/Golfer.tsx`), ball designs (`src/game/ballDesigns.ts`) and ball trails (`src/game/BallTrail.tsx`, only for show). The list of what earns what is in `src/game/challenges.ts`: for stars from anywhere (up to all 324), for half of one course's stars, for acing all of a course, or with a badge. They're put on from *Golfer* on the menu, with a live preview (`src/game/GolferPreview.tsx`) where locked ones can be tried on; ball designs keep some of the player's colour.
- **Medals:** only a finished round counts for a medal, and only a full course, in order, as your best.
- **Hole-in-one:** confetti out of the cup, a fanfare, big gold letters and a longer celebration.
- **Players:** up to 4 for now.
- **Determinism:** ball rules run on the fixed physics step (1/120 s), so a shot behaves the same on every device. (Online doesn't lean on that: see *Online*.)

## Wild West (par 62)

Holes generally get longer as the round goes on. The courses are sunk into the desert, each in its own spot — a town street, a ranch with cattle and hay, a mine with prospectors and an old locomotive, a trail camp, Boot Hill — and each hole has its own walls (logs, fence boards, adobe, fieldstone, railway sleepers, riveted iron, sandstone).

| # | Hole | Par | What's there |
|---|---|---|---|
| 1 | Dead Man's Plank | 3 | L-shaped dogleg; a curving, steeply banked mine plank, roped off, cuts the corner — it needs real pace, and it flares wide at the far end to roll you down to the cup |
| 2 | Barrel Run | 2 | A barrel sits dead on the line: bank it off the right-hand wall, past the stretch that's fallen down, through the gap between two more, while the loose barrel's rolled out of the way |
| 3 | Up the Mesa | 4 | Three-tier switchback climb, the middle one's corners cut to bank a ball round; a lipped timber trail out round the cliff face — thread its narrow mouth and the ball hugs the lips all the way up and out by the cup. There's a knoll and a dip on the top, between the ramp and the flag. Not quite enough pace and a one-way flap at the first bend catches it on the way back; too much and it runs on past and off the crumbled back edge of the mesa |
| 4 | Rattlesnake Pass | 4 | Zig-zag canyon with rattlesnakes; planks over every drop on the straight line, and one more that cuts the last corner, past the last snake |
| 5 | Minecart Express | 4 | Underground, under the mine's timbers and lamps: drop into the ride-on minecart and it tips you out with the speed and line you came in with. The miners' walkway round the pit is slower but doesn't leave without you |
| 6 | Bank Job | 4 | Through the bank doors, past the teller windows, into the vault through two swinging vault doors, each with a clock over it (hand in the green: open) — or the dynamite hole. Stop between the doors and you're locked in and let out of the front. Hit the powder keg in there and it blows you into the cup |
| 7 | Canyon Leap | 4 | Kicker onto a ledge across the canyon, then a plank to a ridged green that's open at the back: a little too soft and there's a shelf to catch you, softer still and you're in the canyon, too hard and you're off the back. The long way round climbs a shelf past a windmill spinner |
| 8 | Tumbleweed Alley | 3 | Town street over two rises to a raised green; one slow tumbleweed, then two, blown by fans that gust and die (the shutters and signs stir first) — and the wind takes your ball too. Two humps on the green, with the way to the flag between them. Overshoot and it runs down the back past another |
| 9 | High Noon | 4 | Along Main Street past the stagecoach and up to the mesa, a narrow tilted plank over the canyon — or a firm putt into the very narrow mouth of a lipped gully, past four gunslingers (a lamp and a line of fire warn of each volley; anything under about 60% is shot clean off) into a giant gun, fired as the town clock strikes noon. Take a bullet on the way and it fires you wide of the cup |
| 10 | The Mine Shaft | 3 | U-shaped hole round a rocky ravine, with big corners to bank round; bank it off the angled corner behind the tee (somebody's painted an arrow there) and along a long, narrow, tilted rock ledge across the ravine into the mine shaft |
| 11 | Prickly Pear | 3 | Cactus garden with two sandy paths through it. Run into a cactus hard and the ball sticks on its spines: the next putt is capped at half power. A big scorpion patrols across the front of the cup |
| 12 | Boot Hill | 4 | Up into a graveyard of bare, slow dirt: thread the headstones, dodge the undertaker's hearse (it waits at each side before it sets off), jump the open grave off a coffin lid and climb to the summit by the chapel — too soft rolls back, the summit drops away behind |
| 13 | The Rapids | 3 | Island green between two fast streams — one runs right, one left, both over waterfalls into a gorge |
| 14 | Horseshoe | 3 | The hole is an iron horseshoe: the long way round the toe, or over the plank into the corral, off the hay bales and through the ranch gate to the horse. Roll it gently into his hooves and he just flicks his tail; hit him too hard and he kicks it over the cup; in between, he kicks it in |
| 15 | Saloon Brawl | 3 | Through the swinging batwing doors and between the tables — or up the plank through the smashed window and down the polished bar top, past a sliding glass and a stretch where the edge has been broken off |
| 16 | Ghost Town | 4 | Deserted town with the stagecoach still running. A Ghost crate sits on Main Street: roll over it, use it before you reach the back wall, and pass through where the glow is (it wanders, and so does the shaft behind it). Further along, a stretch of wall comes and goes, with a walkway to the green behind it |
| 17 | Dust Bowl | 3 | Down into a bowl of patchy grass where three big dust devils fling balls about, and an open mine vent waits just past the flag |
| 18 | Showdown | 4 | Kicker onto a knife-edge ledge, springboard onto the hill past a fan that kicks on and off, then judge the pace down to the cup with the horse trough behind it. The long way round waits for a corral gate. Two gunmen draw if you ace it |

## The Pub (par 61)

The Crooked Pheasant, from the front door at lunchtime to last orders: the front bar, the bar top, the games room, the corner with the machines, the cellar and kitchen, the garden, then the lock-in.

| # | Hole | Par | What's there |
|---|---|---|---|
| 1 | Wipe Your Feet | 2 | Round the end of the open inner door. Or through its cat flap, dead in line with the cup, when the draught blows it open (it trembles first), and between two posts |
| 2 | The Inglenook | 3 | Past the armchair and round, or along the curved brass fender across the front of the fire: too slow and you're in the ash, too quick and you're in the embers |
| 3 | The Settle | 3 | Up the footstool on to the seat, or firmly into the black cat's paws and she bats the ball up on to the seat. Too hard and it clears the cushions |
| 4 | Beer Mat Alley | 2 | Down the crowned bar top between the pints. Or stop dead in the spilt beer, and a regular's fan slides you along the trail to the cup |
| 5 | Pull a Pint | 4 | Round the corner of the bar, whose far end leans to the cup. Or up the brass foot rail, past a pint that keeps being put down on it, into the drip tray as the beer surges down the gutter |
| 6 | Round of Drinks | 4 | A breadboard, a bench and a walking stick laid as a bridge. Or a soft putt on to the barmaid's tray while she waits: she carries you over and tips you out by the cup |
| 7 | Pocket Rocket | 3 | A pool table with loose balls and pockets that pull. The ace banks off the right cushion, just short of the middle pocket, and back across the top of the rack |
| 8 | Chalk and Cue | 3 | A snooker table. Stop on the chalk mark and the regular plays you up the table: watch which way his cue is swaying |
| 9 | Under the Table | 3 | Past the pub dog and its tail. Or off the beer crate on to the table and into the far pocket, down the ball return and out into the cup |
| 10 | Double Top | 3 | Gap to gap through the wires of a fallen dartboard, or firmly up the lips outside them to hop over. Or up a leaning dart and over the treble wire. The board is cork: a ball landing on it digs in |
| 11 | One-Armed Bandit | 3 | Round the jukebox, or up the coin ramp into the slot. What pays depends on what the reels are showing as you go in |
| 12 | Skittle Alley | 3 | Up the gutter and round the side, or straight through nine skittles to the cup, between the regulars' balls, with the pit behind. Skittles that fall stay down for the hole |
| 13 | Down the Hatch | 3 | Down the draymen's slide while the hatch is open, then the water on the cellar floor has to carry you across to the cup. Weave through the kegs if it isn't |
| 14 | Cobwebs | 4 | Two racks of barrels with webs in the gaps, a drain on the line, and lightning to burn a way through (nothing else gets through a web) |
| 15 | Sunday Roast | 4 | Round the kitchen counters, or off the ladle and off the frying pan's handle, over the drop to the hotplate |
| 16 | The Beer Garden | 4 | Past the pond and the dog, over the lawn to a cup among three hillocks (she gets one go at each putt, and never noses it into the pond or the roses). Or pick up the Spring, and jump on to the picnic table and off its end at the cup, down a strip of lawn between two sunken rose beds |
| 17 | The Lock-In | 5 | Round two settles, or off a tipped crate over both and under the shutter. There's a gate through the first settle that opens and shuts. When the bell goes the lights drop; hit the shutter when it's down and it costs you |
| 18 | Time, Gentlemen, Please | 5 | Bank off the angled end of the bar and down into the room, then over to the front door: up on to the pool table, between the balls and off the end at the doormat; round past the barmaid's broom, off the settle in the corner; or round by the fire, over the humps and past the dog's tail. Or past the swinging clapper into the yard of ale at the far end of the bar: it carries you right across the pub. Too slow and it rolls you back on to the bar, too hard and you're out of the open front door |

## The Haunted Mansion

One real place, Bogey Manor, with every outdoor hole where it truly stands in the grounds (`src/game/holes/haunted/plan.ts`), so each can be seen from the others.

| # | Hole | Par | What's there |
|---|---|---|---|
| 1 | The Gates | 2 | Past the stone angel and two pairs of iron gates. Bank off the kerb and stop on Mr Bones's slab, and he'll climb out and whack it to the cup |
| 2 | Grave Mistake | 2 | Three open graves. The railed one with your name on it hands a very gentle ball to the cup; hit it too hard, or into the others, and it is shoved out on the long way round. They're filled in after your first putt |
| 3 | The Knocker | 3 | Up the porch steps, in at the coal hatch and round into the hall. Hit the sleeping knocker and he spits you back to the tee; bank off the boot scraper to ring the doorbell and he coughs the ball into the cup |
| 4 | Suits of Armour | 3 | Half past nine, in the great hall. The red carpet runs straight to the cup, over two trapdoors. Clang the ball off three shields in a zigzag past two swinging axes, and the third knight bats it in, if it meets the middle of his shield |
| 5 | Dinner Is Served | 3 | Pick up the Spring on the way up on to the long table, thread the floating plates and candlesticks, and jump at the very end: over the hound, into the butler's silver dish. Drop short and the hound takes the ball back to the tee. Or go round the side, minding the chairs |
| 6 | The Last Waltz | 3 | Eleven o'clock in the ballroom. Roll the ball gently, straight to the bride's feet as she passes the door, and she waltzes it round to the cup; the other ghosts kick it aside, and so does she if it's come off a wall or she's away from the door. When the clock strikes they all stand still. She only dances with your first putt |
| 7 | The Secret Passage | 4 | Bookcases on hinges that open while the clock strikes, a ladder that rolls by itself, and a bank in each of two corners to send the ball round them; the ace: one book on the far wall has a keyhole in its spine. Go off both banks, pick up the Spring between them, and jump to hit it: the bookcase spins round onto a hidden passage |
| 8 | The Portrait Gallery | 4 | Every portrait (in oils) watches the ball but one, which is a door, and the marble bust is its latch: off the right-hand wall, onto the bust, and into the door before it shuts. Any other way and it has hands like the rest, which send you down the laundry chute, back to the tee |
| 9 | The Nursery | 4 | A clockwork train, a rocking horse, and a jack-in-the-box who throws the ball down the dolls' house chimney if you catch him springing up. One chance |
| 10 | The Grand Staircase | 4 | Two flights of real steps from the bedrooms to the cellar, with a grand piano coming down after you. When the clock strikes they flatten into a slide. Hop on the brass banister and ride it down, round the bend, into the skull on the last post: he drops the ball out by the cup. Fall off the inside and it is a long way down |
| 11 | The Crypt | 4 | Round a bottomless crack, between the coffins and past the vampire. When the clock strikes, three coffin lids slide out over the crack one after another and stay a few seconds: hit straight across before they start to go back |
| 12 | The Ferryman | 4 | Over the underground river by the stone bridge, or down the jetty and into the ferry while it is in. Keep to the middle of the boat and he tips the ball into the cup; off to one side and it rolls out along the bank, or right at the edge it's in the river. Miss the boat and the river sweeps you down to the bridge. He only takes your first putt |
| 13 | The Laboratory | 5 | Round the benches, minding the lightning between the coils: it throws a ball back the way it came. Or take the plank up over the acid and stop dead on the operating table. The lightning brings the monster to life and throws the ball right over the room to the cup. Short or long, it dissolves |
| 14 | The Hall of Mirrors | 4 | Up in the attic: east, north, west and north again between the partitions, with a bank at every turn and something under a dust sheet in the way. Or into the hall itself: when the clock strikes, the two mirrors that turn stop in line, and a little moonlight falls on the first. The mirrors with nobody in them have nothing behind them, and a ball goes in and rolls out behind the tee |
| 15 | The Organ | 5 | Up the chapel aisle, across the keys (they sound) and round behind the pipes. When the clock strikes, one of the two pipes on the ends breathes in a little dust: play the ball in off the wall of the aisle, and it is blown out over the wall to the cup. The others blow it back to the tee |
| 16 | The Belfry | 5 | Railed beams round the top of the bell tower, a long way up. Or straight on, along a narrow beam with three great bells swinging across it in a wave: at the right pace you meet each one on its way out |
| 17 | Clockwork | 5 | Inside the clock, across three great turning wheels. Each carries the ball round and slings it on toward the next, and a firm putt that goes on the wheel's way comes off faster. Or straight over the first and off the spout just as the pendulum arrives, to be carried past the clock face to the cup |
| 18 | Daybreak | 5 | The roof at sunrise: round the walkways past three chimneys that puff, with gaps in the walls. A gargoyle sits across from the second, and opens his mouth to breathe in the smoke: get the ball blown in and he spits it over the roof to the cup. If his mouth's shut it's off his nose and down. The sky turns gold as you get nearer, and everyone you've met is there to wave you off |

Jump to any hole for testing with `?hole=N` (and `course=pub`, `players=1..4`, `cpus=1..3`, `cpu=easy|medium|hard`, `cpuonly`; four players at most, and anything out of range is pulled back in: see `src/game/testLink.ts`), or tap a hole number on the scorecard.

## Mulligan's Island

The fourth course, and the hardest (par 73). Like the mansion's grounds it's one real place: `src/game/holes/island/plan.ts` has the shore, the lagoon and where each hole stands, and `src/game/island/Island.tsx` draws the sea, the jungle and the volcano round them.

1. **Washed Up:** round your wrecked boat, or along the wet sand between it and the sea. The waves are real moving water: one coming in pushes the ball along the shore and up to the cup, one going out takes it with it.
2. **The Shell Game:** three hermit crabs, one with a pipe under its shell. Follow a fast shuffle, and roll gently into the right one once they've stopped: rush it, or come at it from behind, and it jumps and carries the ball back.
3. **Skipping Stones:** round the lagoon, or hard off the flat rock and skip across it to the surfboard.
4. **Pelican Pier:** down a jetty and back. Out through a gap in the rail there's a plank to a fish crate, and a pelican who dives into it every few seconds: be in it when she does and she'll carry the ball to the cup. A second or so early and the crate's tipped into the sea.
5. **X Marks the Spot:** across the diggings and round to the cup. The map joins up landmarks in pairs, a different set each round: stop where the two lines would cross and the ball drops into the treasure cave.
6. **All Hands:** along the deck of a galleon that rolls, and balls roll with it. Past the cargo and the open hold; a long putt at the right moment bends round the lot. (The deck stays flat: it's the rest of the world that tilts, `island/Heel.tsx`.)
7. **Monkey Business:** up to the treehouse by the ramps, or knock the leaning palm and be on the low end of the see-saw when its coconut lands on the other. First putt only.
8. **Let Sleeping Snakes Lie:** through the bamboo, or off the mossy log and gently into the python's mouth while he's yawning. Touch any bamboo on the way and he won't open it.
9. **Go With the Flow:** over a river by the log bridge, or in it: putt upstream and let the current bend the ball round to a calm pool that turns it out to the cup. There's a crocodile at the end of it.
10. **Follow the Sun:** round the temple court, or across a floor of signs to the altar door. Only the sign over the door (sun, moon or star, a different one each round) will hold a ball, and each has its own bank: the right-hand wall, the left-hand wall, or the leaning stone with a star on it. Anything else drops away and the stone face spits the ball back.
11. **The Stone Door:** a plate on one side of the hall opens the door at the end for a moment, for a first putt only, and sets off a boulder. Get under it with just a little to spare and the round room behind swings the ball down into the cup; too hard and it's out of the window. Or keep to the other side of the plate and go round.
12. **Floodgate:** up the terraces and round (or across) the pool, or off the left-hand wall, hard, on to the little red paddle and back across into the dry channel: the wheel turns, the gate opens, and the flood takes the ball up to the falls.
13. **Thar She Blows:** three blowholes go off in turn. With a first putt, be rolling gently over the first as it goes and it throws the ball to the second, that one to the third, and the third to the cup. After that they only blow you back.
14. **Trade Winds:** down four ledges. Or jump off the end with a Spring, through the ring of wind that's only there while the windsock's standing straight out, and it carries the ball round the sea stack to the bottom.
15. **The Glow:** round a pool in a grotto. A ball charged with Lightning wakes the jellyfish, and they bounce it one to the next to the island in the middle, unless it's hit so hard it goes straight through the first.
16. **Burning Bridges:** over a gorge by a rope bridge that bucks if it's taken too fast. Two ropes hold up a hollow log. A ball on fire that comes off the bank by one stake and glances off the wall by the other brings it down, and can roll in at its side branch if it isn't going too fast to wait for it.
17. **The Giants' Dominoes:** round a lake of lava, or knock down the first of nine stone giants and follow them over before they sink.
18. **Last Boat Out:** down the mountain to the raft, by the terraces or the stone slide; or keep the ball circling the crater. Go round enough times before it drops in and the mountain blows, and throws it there.

- **Each other:** loose boards that flip a ball (4), a hole left behind by every putt in the diggings (5), a bell that sends everyone else sliding (6), a monkey who carries a ball back a bend (7), a python and a crocodile who can be set on whoever's next (8 and 9), tiles that stay gone (10), a boulder that sweeps the hall (11), a weathervane that turns the wind on everyone else (14), jellyfish that sting whoever's near (15), a bridge that throws off whoever's on it (16, knock one of its posts), three loose stones to block the way with (17) and vents that throw a bomb at whoever's nearest the boat (18). See `island/mess.ts`.
- **Clockwork:** the waves, the shells, the pelican, the ship, the python, the blowholes, the wind, the jellyfish and the volcano run on physics time (`island/clock.ts`), so the game, the computer players' practice putts and the drawing agree. Computer players aren't told which shell it is, where the treasure is, that the stones can be crossed, or when the crater will blow. Everything from the tenth on is in `island/temple.ts`, `cliffs.ts` and `mountain.ts`.
- **Banks:** every bend has a log across its outside corner (`bank()` in `plan.ts`) that gives back nearly all of a ball's pace, placed so a putt down the middle of one lane comes off down the next.

## The Royal Albatross

The fifth course: one evening at a theatre, from the pavement outside, over the stage and under it, up into the flies and back down for the curtain call. The plan for all eighteen is in `docs/royal-albatross/`. `src/game/holes/theatre/plan.ts` has where each hole stands in the building, and `src/game/theatre/Theatre.tsx` draws the street, the front of the house, the box office and the foyer round 1 to 3. `House.tsx` draws the auditorium, the pit and the stage (with that hole's set on it) round 4 to 9, `Crowd.tsx` the audience, and `Acts.tsx` the machinery. For 10 to 18, `Rooms.tsx` draws the rooms behind and below the stage, `Scenes.tsx` act two's scenery, `Backstage.tsx` and `ActTwo.tsx` the machinery, and `LateProps.tsx` everything that's in the way. What those machines do to a ball is in `late.ts`.

1. **The Red Carpet:** along the pavement and up the luggage ramp to the doors. The three steps stop a ball dead, unless the red carpet's down: every 8 seconds two page boys unroll it and roll it up again, and a ball off the leaning theatre bill can go up behind the roll.
2. **Ka-Ching!:** round the box office on the carpet. The No Sale key's on an arm at the end of the first lane. Hit it, and 3.2 seconds later the drawer flies out and fires whatever's in front of it along the counter to the cup. Off centre, and it's over the counter.
3. **The Chandelier:** up either of the grand stairs and along the landing. For under 2 seconds in every 9 the chandelier's down on its mosaic to have its candles lit. A ball that stops on the platform slung under it rides up and is tipped off by the cup. While it's up, nothing can come to rest underneath.
4. **Standing Ovation:** down the raked stalls, round the ends of six rows of seats. Or straight through them: a standing wave runs from the back row to the front, and a ball goes under the seats of anybody who's on their feet. Go as the back row gets up.
5. **The Wrong End:** round the dress circle to the royal box, by the passage at the back. Go in at the big end of the Duchess's opera glasses (the gilt hand on the corner points the way, and its lamp's lit while they're straight) with a bit of pace, and the ball comes out tiny, and goes under the couch and the door. (Tiny balls: `Leg.size` in `haunted/rules.ts`.)
6. **The Pit:** in and out between the sections of the orchestra. On the last note the trombone's slide shoots across the pit, through the doors in all three rows of desks, and takes any ball in its way along on the end of it.
7. **He's Behind You!:** round the outside of the forest, or through the glade behind the wicked baron's back. He looks round three times, and each time the ball has to be in the shadow of a tree.
8. **Storm at Sea:** round the harbour, past the galleon's bowsprit and the lighthouse; or gently into the rowing boat while it waits at the quay, and over the wooden sea to the cup.
9. **Sawn in Half:** round the magician. What goes in at the head half of the box comes out at the feet half, wherever the assistant has wheeled it to.
10. **Farce:** three corridors of dressing rooms. A butler goes in at one of three doors and out at another, then through a third pair, holding each open just long enough for a ball to follow him. A vicar comes out of a wrong one, which leads back where you started.
11. **Quick Change:** round wardrobe, past the dummy and the steam press. Or pick up the Ballgrow crate and ride a pair of clothes rails over the stairwell: a giant ball sits on them, a proper one drops through. The pincushion at the end pops it back to its own size.
12. **Trompe l'Oeil:** three bridges over a gap, and two are paint on canvas. Which one is real is dealt afresh every time the hole's set up, and only its shadow swings with the lamp. Over it at nearly full power, and the curved backcloth gathers the ball to the cup.
13. **Star Trap:** right round the cellar and up the ramp; or stop dead on the trap whose lamp is red, and go up through the stage when it turns green.
14. **The Chariot Race:** round the arena, or up the treadmill and on to the tailboard of the middle chariot as it drops back. It surges to the front and throws the ball off at the cup.
15. **In the Limelight:** round the wings, or stay inside the follow spot all the way from the tee, off the mirror. The chorus line only parts for whoever's in the light.
16. **The Flying Albatrosses:** round the catwalks, 22 feet up. Or off the springboard with a Spring, to a flyer who only lets go if their partner's there to catch it (one swing in four).
17. **Cue Thunder:** down the gantries past the wind, rain and snow machines, or into the thunder run between two cannonballs. The points flip each time something goes over them, and one gap in four goes all the way.
18. **Curtain Call:** three times across the stage and up into the stalls. Or down the prompter's plank with Fire and along the footlights: light all twelve, reach the nest, and the Royal Albatross flies the ball round the house and into the cup.

- **Each other:** a flash from the photographer hides the next player's aim (1), the drawer clears out any ball in front of it, whoever rang it (2), and a knock on the winch drops the chandelier on whoever's underneath (3). Then an encore that knocks balls lying by the seats down the rake (4), two old gentlemen with tomatoes (5), cymbals that make every other ball jump (6), a shout from the prompter that sends the baron after somebody (7), a gale (8) and a magic wand (9). Then keys that lock a pair of doors (10), spilt pins that pop giant balls (11), a paint pot (12), a lever that fires all four traps (13), one that doubles the treadmill (14), a telephone that gets somebody dazzled (15), sandbags (16), an extra cannonball (17) and the house curtain (18). See `theatre/mess.ts`.
- **Clockwork:** the carpet, the drawer, the chandelier, the ovation, the opera glasses, the trombone, the baron, the boat and the box run on physics time (`theatre/clock.ts`), so the game, the computer players' practice putts and the drawing agree.
- **Banks:** small ones, tucked into the corner (`bank()` in `plan.ts`), so there's a choice of using one or going past it.
- **Nobody loses their place to the scenery:** the carpet never moves a ball at rest, and up at the doors it's lifted over one that's all but stopped (`carpetSpares` in `theatre/rules.ts`).

## One Small Putt

The sixth course, in space, and a touch harder than the mansion. Eighteen holes, par 74: 1 to 3 in Eagle Station's arrivals hall, 4 to 6 on the ring (canteen, farm and freezer), 7 to 9 outside on the hull, 10 to 12 on the Moon, 13 to 15 aboard a flying saucer, then an asteroid, a black hole and the bridge. `src/game/holes/space/plan.ts` has the outline of each deck, the Moon and where each hole stands, and `src/game/space/Station.tsx` draws the rest. What the machinery's doing at any moment is in `space/clock.ts`, what it does to a ball in `space/rules.ts` (and `space/far.ts` for the last nine, whose scenery is in `space/Far.tsx`).

1. **Mind the Doors:** round the lounge, or through the airlock. With a first putt, off the bottom rail and between the trolleys while the near door's open, to stop on the painted footprints inside: when the doors change over, the air blows the ball out of the door and it rolls to the cup. Off to one side it goes wide, and from too far back there isn't the puff. Hit the far door hard and it throws you back out.
2. **Nothing to Declare:** round baggage reclaim, or on to the belt. One of the six cases is empty, a different one each round, and the X-ray screen shows it two seconds before it gets to the hatch. Off the wedge on the left-hand wall and through the hatch as it goes by (first putt only), and it carries the ball round to the chute, which it rolls down and across to the cup. The others are full.
3. **Artificial Gravity:** round an open lift shaft, or off the gravity switch on the right-hand wall. With the gravity off the ball floats dead straight and loses no pace, so any with the pace to get across the shaft before it comes back will. There's always gravity on the green: it comes down there with a bump, and has to roll the last two feet. A board and a ring of lights round the shaft count down how long it's off for, and every 13 seconds the station tests it on the luggage, so you can see how long that is before you putt.
4. **Floating Lunch:** round the canteen, or through the serving hatch (open 2.6 seconds in every 8). A bubble of water dips to the floor every 6 seconds. Off the bottom wall, behind the dinner trolley, to be under it as slowly as you dare: it takes the ball across the galley and bursts on the fork over the cup. Too fast and the ball goes straight through.
5. **Crop Circle:** round the corn, which stops a ball dead. Somebody's flattened a way through it, though, from the tee to the cup off two panels, and it's one of three ways, picked afresh each round.
6. **Deep Freeze:** past (or through) the freezer pod, over a rubber mat and round to the heat lamp. A ball in the pod while the lid's up comes out as solid ice, and nothing slows it down: hardly any pace, dead straight, and the banks take it all the way round to thaw at the cup.
7. **Catch the Sun:** round the solar wing, or over the panels (mind the open edge). Three mirrors turn with the sun and line up at sunrise, every 20 seconds, when the light shines off them all and down to the tee. Hit the ball back up the beam, hard, while they're still.
8. **End of My Tether:** round the hole in the hull, or down the open jetty. An astronaut on a rope swings past the end of it every 6 seconds and takes the ball with him. If it got there at a jog (6.5 to 9 feet a second: there's a speed camera) he lets go of it pointing at the cup and as fast as it came, which gets it there; slower and it stops short, faster and it runs past. (Under 5 he drops it, and over 12 he can't let go.)
9. **Is There Anybody There?** Round to the dish the long way, or straight up the gangway. Anything that comes into the dish along its axis ends up at its focus, which is the cup, but it swings 17 degrees each way and there's a shield on the near side. Hit it so it gets there as the dish comes round to point down the gangway: the signal meter by the tee shows when.
10. **One Small Putt:** round the crater, or up the ramp and over it at a sixth of the usual gravity. The green's too short to stop on, but every 6 seconds the lander lets off steam and blows its flag round to face the ramp, where it lights up for a second or so: a ball that hits it then drops straight into the cup.
11. **Ignition:** round the launch site (there's a barrier to nip through). Or pick up the Fire on the way past it and use it, off the oil drums, up the gangway and under the rocket as the count gets to nothing. A ball on fire sets it off, and the exhaust blows it over the boulders to roll down the trench: straight at the cup from the target in the middle of the pad, and at more of an angle the further off that it was. Any other ball under there gets kicked out by the crew.
12. **Nothing to See Here:** round the long way, or across the dust. There's a flying saucer parked in it with its cloak on, in one of three places. Every 10 seconds a sprinkling of dust lands on it, and a line of footprints stops at it. The flat of its hull sends a ball straight to the cup. (The computer players can't see it either.)
13. **Holy Cow:** round the paddock. The tractor beam's only after cows, but off the water trough and through the oil a ball comes out black and white. Stop it where the beam comes back to every 9 seconds, and it's put down on the doormat, which is the cup.
14. **Close Encounter:** round the dance floor, or over it. The three bumpers light up in the order to play them (and have one, two and three lamps). Off all three without a wrong note and the door opens on the cup. There are three tunes.
15. **They Come in Rows:** round the outside, through the slime. Or pick up the Spring, up through the gap in the rows as they step aside, and jump as the red saucer goes over the top: it drops the ball by the cup. Anything they catch goes back to the first corner.
16. **Crack Shot:** round the asteroid, or by flying rock over the last corner. Or pick up the Bomb and use it, and off the drilling rig to stop on the soft bit in the middle. It goes off a second and a half later. The ball goes whichever way the crack's pointing by then: at the cup, on to some other bit of the course, or off it altogether (a penalty).
17. **Déjà Vu:** round the black hole the long way. Every 15 seconds you can watch the perfect shot, backwards, from the cup to the tee: it's a different one for each of the three places the hole can be. Get close and the ball's drawn on to the same way round. (Those shots are in `holes/space/ghosts.ts`, recorded from the game: change the layout or the pull and they need doing again.)
18. **Do Not Press:** round the bridge (the air duct's a short cut when the fan slows down). Every 10 seconds the cleaner lifts the cover off the big red button. Press it, hard, and the ball comes back off it to the escape hatch, which is open for two and a half seconds. The pod goes once round the bridge and lands with the ball in the cup.

Each hole has a way to upset everybody else, once a player: the button behind the first cup opens both airlock doors at once, the one behind the second sends a bag at whoever's nearest the cup, and the gravity switch goes off for everybody. From 4 to 6 the button leaves something for everybody else's next putt: ketchup on the floor (nothing stops), the sprinklers (everything does) or a sneeze from a sleeper that freezes the ball. From 7 to 9 it works at once: the wing shakes the others back, the astronaut makes off with the ball nearest the cup, or the dish plays them the radio. From 10 to 17 it's Moon dust, slime or oil on the last stretch for everybody else's next putt (a ball with oil on it gets mistaken for a cow), or everybody's shaken back the way they came. On the last there's only the one button, and it does it to anybody on the top corridor. (The buttons aren't there when you're playing alone, and a Shield's proof against all of it.) Something across each last stretch (a planter, a counter, a locker or a sticky strip) stops a hard putt round the banks from going in.

## Online

In `src/game/online/`. Devices are joined up directly over WebRTC with [PeerJS](https://peerjs.com), the host in the middle.

- **Who runs the game** (`role.ts`): one device at a time, the one whose turn it is (between holes, the host's). It plays the shot in its own physics as it would offline. Everybody else's balls go where they're told, so nobody's game can come out different.
- **What's sent** (`sync.ts`): a patch whenever the store changes, and where the balls are up to 30 times a second. It's played back 0.12 s behind to smooth over the network. Everybody's physics clock follows the sender's, so whatever moves on the course is in the same place for all. **A new moving piece** should take its time from `gameRefs.physTime`; one that remembers where it's got to instead (like the minecart) needs `useMirror`.
- **Getting together** (`session.ts`): PeerJS's free public server is used to find a game by its code, and its relay when two networks won't connect directly. Nothing's stored on either. To use your own ([`peer`](https://github.com/peers/peerjs-server)), set `NEXT_PUBLIC_PEER_SERVER` (e.g. `https://peer.example.com/`) when building.
- Raise `PROTOCOL` in `session.ts` if what's sent changes, so an old page and a new one don't play each other. (A change to any hole is noticed by itself.)

## Checks

- `npm run typecheck`
- `npm run audit:terrain` and `npm run audit:oob` (add `-- pub`, `-- wild-west`, `-- haunted`, `-- island`, `-- theatre` or `-- space` for one course): seams between surfaces, and where a ball may be played from.
- `npm run audit:shots` (add `-- pub:7,pub:9` for some holes): with a build running on port 3100 (`npm run build && npx next start -p 3100`), plays every hole from tee to cup in the real physics, rolls balls at every pool table pocket, and tries hole 9's crate jump.
- `npm run audit:stress` (add `-- pub:15,balls` for some of it), against the same server: hard putts all the way round from every tee and at everything that moves, checking that no ball goes through anything or is flung off at an impossible speed; balls knocked into each other; and one ball dropping while others still roll.
- `npm run audit:aces` (add `-- pub:7,pub:9` for some holes), against the same server: how often the ace on each hole goes in for somebody who knows it but is a little out each time, and what a miss costs. The aim is about one in three at best, and never so hard it can't be found. How far out a player is (`MISS` in `scripts/ace-odds.mjs`) is a guess.
- `npm run audit:cpu` (add `-- haunted 10` for one course and ten rounds), against the same server: what each level of CPU scores without power-ups, for tuning them (`NOISE` and `SPOTS` in `src/game/ai/planner.ts`).
- `npm run audit:online`: a whole online game between three browsers, with somebody losing touch and somebody leaving. It needs a build that uses a test server to get together (see the top of `scripts/online-audit.mjs`).
- `npm run audit:perf -- pub 1,9`: draw calls, triangles and script time per frame, against the same server.

GitHub runs all of these except the aces, CPU and performance audits on every push (`.github/workflows/checks.yml`). It builds the game once and shares the holes out between several machines (`-- part=2/5` plays the second fifth of them). The browser audits take their list of holes from the game's own courses (`scripts/hole-list.mjs`), so new holes are tested without adding them anywhere.

## Adding a hole

Holes are pure data — see `src/game/holes/types.ts` and `src/game/holes/wildWest.ts`. Pieces: `floor` (rectangles or any outline), `strip` (ramps / planks / kickers, can be banked), `path` (curving, banked planks or trails, optional lips), `wall` (can slope up ramps; `walls(..., { chamfer })` cuts corners for bank shots), `post`, `spinner`, `mover` (minecarts / tumbleweeds / scorpions / snakes / stagecoaches / cows), `ridecart` (ride-on minecarts), `wind` (fans that gust across a lane, in step with a tumbleweed, or a lone fan that switches on and off with `pulse`), `keg` (a powder keg that blasts the ball into the cup), `current` (flowing water), `tunnel` (mine shafts; `shaft: true` sinks the entrance into the ground), `sand` (bunkers), `jumppad`, `dustdevil`, `door` (swinging batwing or vault doors), `building` (scenery or open set pieces you play through), `decor`. A hole can also place its crates by hand (`powerups`) or fix what's in them (`fixedPowerups`). Posts can be `cactus`, `barrel`, `bumper` or `rock`; floors can be felt, `water` or `boards`; `setting: "mine"` swaps the desert for an open-pit mine. `src/game/holes/build.ts` has helpers — e.g. `wall(a, b, { cut: [plank] })` cuts a gap wherever a plank passes through. `pits` cut ravines into the ground, and `wallStyle` / `scenery` pick the walls and the surroundings. Desert scenery, buildings, props and the Par sign are placed automatically. Ball rules (rolling, sand, water, tunnels, pads, cup) live in `src/game/ballRules.ts`, shared by the real balls and the CPU's practice putts.

Where a plank, path or ramp meets a floor it should meet it flush: use `extend()` to tuck a plank's ends onto the floors (sloped strips keep level run-outs, `flat`), keep a banked path untilted where it lies on a floor (`unbanked`), and keep a path's points level until it has cleared the floor edge. `npm run audit:terrain` checks every hole for small unintended steps between surfaces (the kind that kick a rolling ball up or stop it dead).

Greens needn't be flat: a hole's `contours` build hills, hollows and banks into every floor at one height (`src/game/holes/contours.ts`), and the cup, bunkers, posts, critters and walls are fitted to them. They're there to be seen: `hill(middle, reach, height)` with a height of 0.2 to 0.4 and a reach of 1.3 to 2.2 reads from the tee, and the ground is shaded to match (`shade` in `Pieces.tsx`). Keep them off the cup itself and the line of the short cut, have them come to nothing where the floor meets a ramp or path, and on a floor at ground level only go up. A ball rolls down off the steep parts, and once it's stopped it stays put (`stayPut` in `Ball.tsx`). So far: Wild West 3, 8, 12, 13, 17 and 18; Pub 3, 9, 14 and 16; Haunted Mansion 2, 11, 14 and 18; Island 1, 3, 13, 14 and 17.

Tuning for the putting feel lives in `src/game/constants.ts`.

The golfer (`src/game/Golfer.tsx`) is built from simple shapes so each player can have their own colours and hairstyle (`GolferLook`). Placeholder art is built from simple shapes; the plan is to bring in the free (CC0) Kenney Minigolf Kit models where they help.
