// Data format for a hole. Every hole in every course is described with these
// pieces, so new holes are data rather than code.
//
// Coordinates: x = east, y = up, z = south (towards the player at the tee).
// One unit is roughly one "minigolf foot"; the ball has radius BALL_RADIUS.

import type { PubPiece } from "./pubTypes";
import type { HauntedPiece } from "./hauntedTypes";
import type { WestPiece } from "./westTypes";
export type { WestPiece, WestDecorPiece } from "./westTypes";
import type { IslandPiece } from "./islandTypes";
import type { TheatrePiece } from "./theatreTypes";
import type { SpacePiece } from "./spaceTypes";
import type { HotelPiece } from "./hotelTypes";
export type { CatFlapPiece, PopperPiece, PubPiece, FlapPiece, CobwebPiece, SlickPiece, PocketPiece, PoolBallPiece, CuePiece, DogPiece, ChutePiece } from "./pubTypes";

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export type Theme = "wild-west" | "pub" | "haunted" | "island" | "theatre" | "space" | "hotel";

/** The six parts of the Pub course (three holes each), which pick the room dressing round a hole. */
export type PubArea = "front" | "bar" | "games" | "corner" | "cellar" | "garden";

/**
 * Pub floor surfaces. Each rolls at its own pace (see SURFACE_RESISTANCE in
 * ballRules): "carpet" (swirly pub carpet) rolls like felt, "rug" is slow like a soft bunker, "cushion" (velvet) a touch
 * slower than felt, "mat" (coir doormat) slowish, "stone" (flagstones) and
 * "oak" (polished wood) like felt, "slick" (spilt beer) has hardly any grip,
 * "steel" (kitchen counters) a little faster than felt,
 * "maple" (the polished skittle alley) is fast as glass.
 */
/** "bar": polished mahogany (a touch quicker than felt); "driptray": a steel grille; "towel": a bar towel (slow). */
export type PubSurface = "carpet" | "rug" | "cushion" | "mat" | "stone" | "oak" | "slick" | "bar" | "driptray" | "towel" | "baize" | "maple" | "steel" | "lawn";

/** The mansion's: "drive" (raked gravel), "moss" (the churchyard's clipped grass), "porch" (worn boards) "hall" (a red patterned carpet), "flags" (the great hall's stone), "cloth" (a tablecloth), "study" (the library's green carpet), "playroom" (the nursery's) and "parquet" (the ballroom floor). They all roll like felt. */
export type HauntedSurface = "drive" | "moss" | "porch" | "hall" | "flags" | "cloth" | "parquet" | "study" | "playroom" | "tombs" | "lab" | "attic" | "aisle" | "slates";

/** The island's: "beach" (raked dry sand) rolls like felt, "wetsand" is what the sea's been over, "trail" the jungle path, "mud" the river bank, "riverbed" smooth stone under ankle-deep water, "deck" a ship's planking. */
export type IslandSurface = "beach" | "wetsand" | "trail" | "mud" | "riverbed" | "deck" | "temple" | "ledge" | "basalt" | "crust";

/** The theatre's: "paving" (the pavement outside), "terrace" (its scrubbed top step), "plush" (red and gold carpet), "marble" (the foyer) and "counter" (polished mahogany, a touch quicker than felt). Past the stage door: "coir" (the traps' matting) is very slow, "wetblue" paint slippery and "wetred" sticky. */
export type TheatreSurface = "paving" | "terrace" | "plush" | "marble" | "counter" | "circle" | "pitboards" | "stage" | "forest" | "quay" | "stars" | "corridor" | "lino" | "shopfloor" | "cellar" | "coir" | "arena" | "treadmill" | "blackglass" | "catwalk" | "wetblue" | "wetred";

/** The station's: "lounge", "baggage" and "gravdeck" (each area's deck) and "airlock" (bare plating) roll like felt; "grip" is Velcro, and very slow. So are "matting" (rubber) and "compost". The ring's "canteen", "farm", "soil" and "cryo", and the hull's "hullplate" and "solar", roll like felt too. */
export type SpaceSurface = "lounge" | "baggage" | "gravdeck" | "airlock" | "grip" | "matting" | "compost" | "canteen" | "farm" | "soil" | "cryo" | "hullplate" | "solar" | "regolith" | "dust" | "pasture" | "saucer" | "disco" | "arcade" | "goo" | "asteroid" | "walkway" | "warp" | "flightdeck";

/** The hotel's: "setts" (the yard), "washroom" (the laundry's lino), "quarry" (kitchen tiles), "pass" (a steel-topped counter), "dock" (the loading bay's boards) and "drum" (bare steel); "foyer" (the lobby's marble), "forecourt" (the pavement outside) and "dining" (the breakfast room's parquet); upstairs, "runner", "bedside" and "shagpile" (carpets) and "creaky" (floorboards). "sundeck" and "poolside" (boards and tiles, by the pool), "warmstone" and "couch" (the spa's floor, and the massage table), "ballroom" and "dancefloor". Higher up: "landing" and "forgotten" (the same carpet, before and after), "suite" and "cornice" (stone, outside it), "evacuation" and "stairwell", "redcarpet" and "seal" (the President's), "roofing" and "helipad", and "topfloor", "treads", "grandhall" and "frontdesk" on the way down. They all roll like felt, but "frosted" (the minibar's glass shelf) is slick: see hotelDrag. */
export type HotelSurface = "setts" | "washroom" | "quarry" | "pass" | "dock" | "drum" | "foyer" | "forecourt" | "dining" | "runner" | "creaky" | "bedside" | "shagpile" | "frosted" | "sundeck" | "poolside" | "warmstone" | "couch" | "ballroom" | "dancefloor" | "landing" | "forgotten" | "suite" | "cornice" | "evacuation" | "stairwell" | "redcarpet" | "seal" | "roofing" | "helipad" | "topfloor" | "treads" | "grandhall" | "frontdesk";

/** Flat playing surface. `center.y` is the height of the top surface. */
export interface FloorPiece {
  kind: "floor";
  center: Vec3;
  size: Vec2; // [width (x), depth (z)]
  color?: string;
  /**
   * Top surface look. Default chequered felt. "dirt" is bare, packed earth
   * (a graveyard's paths): it rolls a little slower than felt.
   */
  surface?: "felt" | "water" | "boards" | "dirt" | PubSurface | HauntedSurface | IslandSurface | TheatreSurface | SpaceSurface | HotelSurface;
  /** A short cut with nothing along its edges: a way to go, but not the way to count on (for the computer players). */
  risky?: boolean;
  /** Oak boards with a coat of paint on them, so they show up on a pub floor that's oak as well. */
  painted?: boolean;
  /**
   * Rolling resistance relative to felt (1 = felt). A pool table's cloth is
   * quicker than felt (about 0.75), a snooker table's a touch slower.
   */
  roll?: number;
  /** Round holes right through the floor (x, z, radius): pockets. A ball over one has nothing under it. */
  holes?: [number, number, number][];
  /**
   * Optional outline (x, z points, either winding) for non-rectangular floors.
   * `center`/`size` should still give its bounding box.
   */
  shape?: Vec2[];
  /** Set when `shape` is just the rectangle with chamfered corners cut off (see squareCorners). */
  squared?: boolean;
  /**
   * A slab this thick (furniture: a bar top, a table, a bench seat) instead of
   * a plinth running all the way down to the ground. Its sides are wood.
   */
  thickness?: number;
  /** Its cup is ringed with even triangles, as a sloping green's is: no slivers for a slow ball to sink through, or be pushed back by. (Most of the older holes are fine, and tuned, without it.) */
  trued?: boolean;
  /** A warped top that falls away from a crown line (an old bar top): see Camber. */
  camber?: Camber;
  /** The slopes laid over it (put there by contours.ts, from the hole's `contours`). */
  land?: LieOfLand;
  /** The island: what colour of rock it stands on. */
  rock?: string;
  /** Outlines left undrawn, though a ball still rolls over them (an open grave: the hands are quicker than gravity). */
  cuts?: Vec2[][];
  /** Collision only: something else (a shared snooker table) draws the surface. The cup is still drawn. */
  invisible?: boolean;
}

/**
 * A crowned surface: highest along a crown line running north–south (along z)
 * at x = `crown`, falling away to both sides. The fall is `left`·d² to the west
 * and `right`·d² to the east, d being the distance from the crown (beyond a
 * level band `flat` wide either side of it), so it is gentle near the crown and
 * steepens towards the edges, like a warped old counter. The camber applies
 * fully between z = zRange[0] and zRange[1] and eases out over `fade` beyond,
 * so a green at either end can be level.
 */
export interface Camber {
  /** x of the crown line at z = 0. */
  crown: number;
  /** How far the crown line moves in x per unit of z (0 = it runs due north). */
  lean?: number;
  left: number;
  right: number;
  flat?: number;
  zRange?: [number, number];
  fade?: number;
  /**
   * A lean along the length too: the top falls `drop` in a straight line from
   * x = `from` (level) to x = `to` (and stays there beyond), so things on it
   * run downhill that way (beer along the back of a bar, towards the cup).
   */
  tilt?: { from: number; to: number; drop: number };
  /** Not a crown but a round bowl: `center.y` is the bottom of it, and it climbs smoothly to `rise` at `radius` (and stays there beyond). */
  bowl?: { at: Vec2; radius: number; rise: number };
}


/**
 * A strip of surface between two points (top surface goes from `from` to `to`).
 * Use for ramps, bridges and the narrow risky shortcut planks.
 */
export interface StripPiece {
  kind: "strip";
  from: Vec3;
  to: Vec3;
  width: number;
  /** "brass" (a polished foot rail), "board" (a breadboard) and "stick" (a walking stick) stand on nothing: no legs. "hidden": collision only (something else, like a ladle, is drawn there). */
  style?: "felt" | "plank" | "rail" | "brass" | "board" | "stick" | "hidden" | "runner";
  /** Not a way to count on (the computer players go round it). */
  risky?: boolean;
  /** Sideways tilt in radians (positive = right-hand edge, looking from→to, is higher). */
  bank?: number;
  /** A kicker: the ball is allowed to take off from its far end. */
  launch?: boolean;
  /** Collision only (something else, like a giant dart, is drawn there). */
  hidden?: boolean;
  /** Its sides are solid down to the floor (a kicker's always are). */
  sided?: boolean;
  /** What a "felt" slope is really covered in (looks only): a padded cushion, a bar towel, or bare wood. */
  cover?: "cushion" | "towel" | "wood";
  /**
   * Length (along the strip) kept level at each end before a sloped strip
   * starts to climb, so its ends can tuck flush onto the floors it joins.
   */
  flat?: number;
}

/**
 * A curved strip: a smooth ribbon through `points` (top-surface centre line),
 * optionally banked. Used for curving planks and chutes.
 */
export interface PathPiece {
  kind: "path";
  points: Vec3[];
  /** Width (the widest it gets, if `widths` is given). */
  width: number;
  /** Optional width at each point (eases between them), for a path that flares out. */
  widths?: number[];
  /** Tilt across the ribbon in radians (positive = right-hand edge higher). */
  bank?: number;
  /** Not drawn (something else is there to see), and only there to roll on some of the time. */
  invisible?: boolean;
  /** "rock": a natural sandstone fin rising out of the ravine floor, instead of a timber walk on legs. */
  /** "brass": a polished brass fender rail (the Pub). */
  /** "steel": a polished steel chute (the Pub cellar's barrel slide). */
  /** "banister": a brass handrail on turned balusters (the mansion). */
  style?: "felt" | "plank" | "rock" | "brass" | "steel" | "banister";
  /** Low lips along both edges (height above the surface). 0 / omitted = none. */
  lip?: number;
  /** The lip on one side is broken off for a stretch (`from`..`to`, 0..1 of the length): run into it there and you're off. */
  lipGap?: { side: "left" | "right"; from: number; to: number };
  /** A polished chute: hardly any rolling resistance, so a gentle fall keeps the ball running. */
  slick?: boolean;
  /** The ball hugs it, however sharply it falls away: no flying off over the bends. (It can still go over the side.) */
  grip?: boolean;
  /**
   * Length kept untilted at the [start, end] of a banked path (where it lies on
   * a floor), so it meets the floor flush. Default: the bank eases in over the
   * first and last fifth of the path.
   */
  unbanked?: [number, number];
}

/** Sand bunker: an ellipse on a floor that grabs the ball. */
export interface SandPiece {
  kind: "sand";
  at: Vec3;
  /** Half-widths (x, z) of the ellipse. */
  radii: Vec2;
  rotation?: number;
  /** What it looks like: a sand bunker (default) or the Pub's glass washer run-off. */
  look?: "sand" | "glasswasher" | "popcorn";
  /**
   * How deep the bunker is dug into the floor (a smooth bowl). Default 0.14;
   * 0 = a flat patch of sand (e.g. where the grass has worn away).
   */
  depth?: number;
  /** The slopes of the floor it's in (put there by contours.ts). */
  land?: LieOfLand;
}

/** Springboard: rolling over it launches the ball up (and on) in its direction of travel. */
export interface JumpPadPiece {
  kind: "jumppad";
  at: Vec3;
  /** Upward launch speed. */
  lift: number;
  /** Minimum forward speed after the launch. */
  push?: number;
  /** If set, the pad also turns the ball to roll this way (x, z). */
  dir?: Vec2;
}

/** Dust devil: a spinning whirlwind wandering between two points that swirls balls around. */
export interface DustDevilPiece {
  kind: "dustdevil";
  from: Vec3;
  to: Vec3;
  period: number;
  phase?: number;
  radius: number;
  /** Swirl speed at the edge. */
  strength: number;
}

/** Hinged door (saloon batwings, bank vault): swings open and shut on a timer. */
export interface DoorPiece {
  kind: "door";
  /** Hinge position (x, y, z). */
  hinge: Vec3;
  /** Length of the door leaf, and the direction (x, z) it points when shut. */
  length: number;
  closedDir: Vec2;
  /** Angle it swings through (radians, sign = which way). */
  swing: number;
  period: number;
  phase?: number;
  height?: number;
  style?: "batwing" | "vault" | "ranch" | "iron";
}

/** Western building used as scenery or as a set piece (no collision: give it walls). */
export interface BuildingPiece {
  kind: "building";
  at: Vec3;
  size: Vec3; // width (x), height, depth (z) before rotation
  rotation?: number;
  sign?: string;
  /** Hollow set piece you play through: just facade, side walls and roof beams. */
  open?: boolean;
  colour?: string;
  /** An open building's front window, smashed out (centre x and bottom y, local to the building; width, height). */
  brokenWindow?: { x: number; y: number; w: number; h: number };
}

/** Bumper wall between two points on the ground (x, z). */
export interface WallPiece {
  kind: "wall";
  from: Vec2;
  to: Vec2;
  y?: number; // base height at `from`, default 0
  y2?: number; // base height at `to` (for walls running up a ramp), default = y
  height?: number; // default 0.45
  thickness?: number; // default 0.34
  /** Look of the wall (defaults to the hole's `wallStyle`). */
  style?: WallStyle;
  /** Collision only (something else, like an upturned table, is drawn there). */
  hidden?: boolean;
  /** Restitution, overriding the bumper default (a snooker pocket's dead back). */
  bounce?: number;
  /** There's a lip to hop it by on the side away from the cup: the CPU needn't go round. */
  hop?: boolean;
  /** The face of a step down, under the edge of the floor above: a ball coming the right way goes over it, so the CPU can too. */
  step?: boolean;
}

/** What a hole's bumper walls are made of. */
/** "spring" is a padded rubber rail that bounces the ball off harder than it came in. */
/** "oak" is dark polished pub woodwork (skirting, settle backs); "brass" a polished brass rail. */
export type WallStyle = "sandstone" | "logs" | "planks" | "adobe" | "stone" | "sleepers" | "iron" | "spring" | "oak" | "brass" | "cushion" | "brick" | "hedge" | "graveyard" | "ebony" | "shield" | "driftwood" | "gilt" | "hull" | "kerb" | "tiles" | "lobby" | "dado";
/** "graveyard" is mossy old stone, "ebony" the mansion's near-black woodwork. "shield": a suit of armour's, which gives back nearly all a ball brings. */
/** "gilt" is the theatre's mahogany and gold leaf. */
/** "cushion" is a pool table cushion: cloth-covered rubber, bouncier than a wall but much softer than "spring". */

/** Kinematic obstacle (minecart) sliding back and forth between two points. */
export interface MoverPiece {
  kind: "mover";
  from: Vec3;
  to: Vec3;
  period: number; // seconds for a full there-and-back
  phase?: number; // 0..1 offset
  /** Waits this long at each end before setting off again (seconds, out of `period`). */
  dwell?: number;
  size?: Vec3; // default minecart [1.1, 0.55, 0.8]
  style?: "whiskey" | "minecart" | "tumbleweed" | "scorpion" | "snake" | "stagecoach" | "cow" | "hearse" | "dog" | "cat" | "barcloth" | "mouse" | "barrel" | "landlord" | "sweeper" | "clapper" | "pintarm" | "porter" | "paperboy" | "latecomer" | "carpetroll" | "usher" | "icecream" | "champagne" | "bow" | "panto" | "bowsprit" | "cards" | "bishop" | "barrelman" | "costumes" | "press" | "painter" | "sandbags" | "net" | "mirrorball" | "lightstairs" | "sandbag" | "flown" | "rainbox" | "cradle" | "weight" | "company" | "waves" | "curtain";
  /**
   * Scorpions only: a sting. A ball that touches it is flung away from the
   * cup at this speed (instead of just being batted out of its lane). A
   * stinging scorpion keeps time with the game's physics clock, so the CPU's
   * practice putts see it too.
   */
  sting?: number;
  /** The slopes of the ground it goes over (put there by contours.ts). */
  land?: LieOfLand;
}

/**
 * A hollow minecart whose rim is level with the course. Putt the ball into it
 * and it carries the ball along the track, then tips it out onto the next
 * section at the far end.
 */
export interface RideCartPiece {
  kind: "ridecart";
  /** Pick-up end: cart top-centre (y = rim height = course height). */
  from: Vec3;
  /** Drop-off end. */
  to: Vec3;
  /** World direction (x, z) the cart tips the ball out at `to`. */
  dumpDir: Vec2;
  travel: number; // seconds one way
  wait?: number; // seconds parked at each end
  /**
   * A serving tray carried by a barmaid instead of a minecart: shallow, at
   * hand height, and it tips the ball gently out along `dumpDir` at `pour`
   * speed (rather than with the speed it came in with).
   */
  style?: "minecart" | "tray";
  /** Scales its length and width (a smaller tray is harder to stop on). */
  small?: number;
  /** Fixed release speed along `dumpDir` (default: keep the entry speed). */
  pour?: number;
  /** Trays: how far out from the tray the barmaid stands (default 4.2); negative puts her on the other side. */
  stand?: number;
  /** Trays: how much of the tray's journey she walks (1 = all of it); she reaches out for the rest. */
  stride?: number;
}

/** Flowing water: carries the ball along `dir` while it's in the water. */
export interface CurrentPiece {
  kind: "current";
  from: Vec2; // rectangle corners (x, z)
  to: Vec2;
  /** Water surface height. */
  y: number;
  dir: Vec2;
  speed: number; // flow speed the ball is dragged towards
  /** How strongly the water grips the ball (per second). Default 1.4. */
  drag?: number;
  /**
   * A surge that comes and goes (beer gushing from a pump) instead of a steady
   * stream: it flows for `on` seconds out of every `period`, starting `phase`
   * (0..1) of the way into the cycle. Off, the channel is just surface.
   */
  period?: number;
  on?: number;
  phase?: number;
  /** How it's drawn: water (default) or beer. */
  look?: "water" | "beer" | "puddle";
  /**
   * Beer surges: a big glass standing here (on a ledge above the channel's
   * upstream end) that wobbles, tips over to start each surge and is stood
   * back up when it ends.
   */
  glass?: Vec3;
}

/**
 * Mine shaft: a ball that rolls into the entrance pops out of the exit,
 * heading in `exitDir` at a fraction of its entry speed.
 */
export interface TunnelPiece {
  kind: "tunnel";
  entrance: Vec3;
  /** Direction the entrance faces (the way the ball rolls in), on the ground. */
  entranceDir: Vec2;
  exit: Vec3;
  exitDir: Vec2;
  speedFactor?: number; // default 0.8
  /** Roll into the exit by mistake and it takes you back out of the entrance. */
  twoWay?: boolean;
  /** How close to the middle of the entrance a ball has to pass to go in (default 0.32). */
  mouth?: number;
  /** The way in wanders from side to side (across `entranceDir`), this far each way, once every `period` seconds. */
  drift?: { by: number; period: number };
  /** The entrance is a shaft sunk straight down into the ground (flush with the ground, hidden behind whatever is in front of it), not a portal in a rock face. */
  shaft?: boolean;
}

/** Round obstacle (cactus, barrel, post). */
export interface PostPiece {
  kind: "post";
  at: Vec3;
  radius: number;
  height: number;
  /** Its spines hold a ball that runs into it hard enough, and the next putt off them is a feeble one. */
  spines?: boolean;
  style?: "table" | "pricklypear" | "barrelcactus" | "hay" | "tyre" | "cactus" | "barrel" | "post" | "bumper" | "rock" | "tombstone" | "beermat" | "pint" | "peanuts" | "pump" | "till";
  /** Collision only (something else is drawn there, like a chair leg or a pint glass). */
  hidden?: boolean;
  /** Which way a tombstone faces (radians about y). */
  rotation?: number;
}

/** Rotating turnstile / wagon wheel that sweeps the floor. */
export interface SpinnerPiece {
  kind: "spinner";
  at: Vec3;
  radius: number;
  arms: number;
  speed: number; // radians per second, negative = clockwise
  /** A wagon wheel, unless it says. */
  look?: "tickets" | "rings" | "dummy" | "winch" | "capstan" | "lion" | "drum" | "sawnbox";
}

/**
 * A big six-shooter beside a gully. Every `period` seconds it fans the hammer
 * for `volley` seconds, spraying bullets across the gully along `dir`: a ball
 * caught in the line of fire is knocked up and off.
 */
export interface RevolverPiece {
  kind: "revolver";
  /** Muzzle, at ball height. */
  at: Vec3;
  /** Which way it fires (x, z). */
  dir: Vec2;
  /** How far the bullets reach across the gully. */
  reach: number;
  period: number;
  phase?: number;
  /** How long each volley lasts (seconds). */
  volley?: number;
  /** A ball slower than the first of these is shot clean off; one faster than the second rides it out (default 4 and 9). */
  tough?: [number, number];
}

/**
 * A giant gun at the end of a gully. A ball that rolls into its breech (`at`)
 * is loaded, then fired from the muzzle in a huge arc that always drops it in
 * the cup.
 */
export interface CannonPiece {
  kind: "cannon";
  /** Breech opening, on the surface the ball arrives on. */
  at: Vec3;
  /** Direction (x, z) the ball rolls in. */
  inDir: Vec2;
  /** End of the barrel. */
  muzzle: Vec3;
  /** Going slower than this into the breech, or shot at on the way, it's fired wide: to `wide`, instead of the cup. */
  clean?: number;
  wide?: Vec3;
  /** Its fuse: it goes off once every so many seconds, whenever the ball got there. */
  fuse?: number;
}

/**
 * A powder keg: touch it and it blows, lobbing the ball that set it off in a
 * high arc straight into the cup. It's gone for a few seconds afterwards.
 */
export interface KegPiece {
  kind: "keg";
  at: Vec3;
  radius: number;
}

/**
 * A gusty lane: big fans at each end take turns blowing along it, in step with
 * the tumbleweed that rolls along the same lane (same from/to/period/phase as
 * its mover). A rolling ball in the lane is pushed the way the wind blows.
 */
export interface WindPiece {
  kind: "wind";
  from: Vec3;
  to: Vec3;
  /** Width of the windy strip across the lane. */
  width: number;
  /** How far past each end of the lane the wind still reaches. */
  overhang?: number;
  period: number;
  phase?: number;
  /** Push on the ball (units/s²) at the height of a gust. */
  strength: number;
  /** How much of each half of the cycle is dead calm (0 = it only dies for a moment). */
  calm?: number;
  /** Where the fans stand (one beyond each end), on the ground. A `pulse` lane has just the one, at `from`'s end. */
  fans: [Vec3] | [Vec3, Vec3];
  /**
   * A single fan that switches on and off instead of two taking turns: it
   * blows from→to for this fraction of each period, then stands idle.
   */
  pulse?: number;
  /** "flame": a gas ring on a hob that flares (no fans drawn; the flames show the push). "handfan": a regular fanning himself with a paper fan (`fans[0]` is where the fan is held). */
  look?: "fans" | "flame" | "handfan" | "rotor";
  /** What there is to shelter behind: where it is, how far to either side of that it keeps the wind off, and how far downwind. ("rotor": the wash off a helicopter, so no fans.) */
  lee?: { at: Vec2; r: number; long: number }[];
  /**
   * Only on spilt beer (a slick patch), and it moves a ball lying still there
   * too: the draught is too weak to shift a ball on the dry bar, but on the
   * spill it slides one along.
   */
  slickOnly?: boolean;
}

/**
 * A bad-tempered horse. Roll the ball up behind it, into its hind hooves, and
 * it bucks and kicks the ball in a high arc that drops it straight in the cup.
 */
export interface KickHorsePiece {
  kind: "kickhorse";
  /** Where it stands (the middle of its four hooves), on the ground. */
  at: Vec3;
  /** The way its head points (x, z); the kick goes out the back. */
  facing: Vec2;
  /** Size (1 = a full-size prop horse). */
  scale?: number;
  /** Speeds at its hooves: below the first it can't be bothered; above the second it kicks the ball clean over the cup, to `over`. */
  temper?: [number, number];
  over?: Vec3;
}

/** Purely decorative (no collision). */
export interface DecorPiece {
  kind: "decor";
  at: Vec3;
  item:
    | "mesa"
    | "cactus"
    | "sign"
    | "arch"
    | "water"
    /** Running out to the horizon like the river: a stage road (ruts and all), a railway line, a dry wash. size = width, length. */
    | "road"
    | "railway"
    | "wash"
    | "dune"
    | "cliff"
    | "pitfloor"
    | "lantern"
    | "timber"
    | "minearch"
    | "rockwall"
    | "tombstone"
    | "cross"
    | "skull"
    | "wagon"
    | "watertower"
    | "windmill"
    | "fence"
    | "rocks"
    | "building"
    | "cow"
    | "horse"
    | "miner"
    | "outhouse"
    | "well"
    | "hay"
    | "campfire"
    | "train"
    | "anvil"
    | "wanted"
    | "hitch"
    | "chicken"
    | "boardwalk"
    | "minecartdecor"
    | "pickaxe"
    | "goldpan"
    | "crates"
    | "waterfall"
    /** A faint ghostly glow on a wall face (size = width, height). */
    | "wallglow"
    /** A wooden horse trough set flush into the ground (size = length, width), water just below the rim. */
    | "trough"
    | "pool"
    | "upturnedtable"
    | "chair"
    | "brokenchair"
    | "bottles"
    | "hat"
    | "cards"
    | "backbar";
  scale?: number;
  rotation?: number;
  text?: string;
  /** For water / cliffs / pit floor: width/depth. */
  size?: Vec2;
  /** For cliffs: height. */
  height?: number;
}

export type Piece =
  | FloorPiece
  | StripPiece
  | WallPiece
  | PostPiece
  | SpinnerPiece
  | MoverPiece
  | RideCartPiece
  | CurrentPiece
  | TunnelPiece
  | PathPiece
  | SandPiece
  | JumpPadPiece
  | DustDevilPiece
  | DoorPiece
  | BuildingPiece
  | RevolverPiece
  | CannonPiece
  | KegPiece
  | WindPiece
  | KickHorsePiece
  | DecorPiece
  | PubPiece
  | WestPiece
  | HauntedPiece
  | IslandPiece
  | TheatrePiece
  | SpacePiece
  | HotelPiece;

/**
 * One slope, hump or hollow. Near a cup keep it to 2-4 in 100 (0.02-0.04): on
 * felt a ball never stops on more than 5, and quicker surfaces hold less.
 */
export type Contour =
  /** Level before `from` and after `to` (x, z), climbing `rise` between them (falling, if it's below 0). About a third steeper in the middle than rise over length. */
  | { shape: "bank"; from: Vec2; to: Vec2; rise: number }
  /** A round or oval hump (a hollow, if `rise` is below 0), level again at its edge. Steepest halfway out, at 1.57 x rise / radius. */
  | { shape: "mound"; at: Vec2; radii: Vec2; rise: number }
  /**
   * A level top over `over` (x1, z1, x2, z2), with a slope down on each side as long as its `ease` (west, north, east, south).
   * An ease of 0 stops dead at the edge, for a side with no floor beyond the wall. A lane's worth of hill, or a whole end of a hole raised up.
   * Steepest at 1.33 x rise / ease.
   */
  | { shape: "terrace"; over: [number, number, number, number]; ease: [number, number, number, number]; rise: number };

/** Slopes for every floor whose top is at `y` (see HoleDef.contours). */
export interface Contours {
  y: number;
  shapes: Contour[];
  tilted?: number;
}

/** What the contours come to: with the cup, which has level ground round its rim. */
export interface LieOfLand {
  contours: Contour[];
  cup: Vec2;
  /** Drawn with a shadow at the foot of the slope and light along the top (see HoleDef.contours). */
  tilted?: number;
}

export interface HoleDef {
  id: string;
  course: Theme;
  number: number;
  name: string;
  /** It's locked until you've this many stars (The Grand Bogey: see keys.ts). */
  stars?: number;
  par: number;
  tee: Vec3;
  cup: Vec3;
  pieces: Piece[];
  /**
   * Slopes laid over every floor whose top is at `y`. They must come to nothing where such a
   * floor meets a ramp, plank or path. The cup, bunkers, posts and critters go up and down with
   * the ground. On a floor at ground level only go up (the desert is just underneath).
   * More than one level can have its own: list them.
   * `tilted`: a long gentle slope rather than a hump, so it's shaded by height, or you'd never see it. How strongly: 1, or more on a floor so bright the shadow's lost.
   */
  contours?: Contours | Contours[];
  /** How much help the cup gives a first putt (constants.ts): 1 (if left out) stops a quick ball dead in it, 0 is an ordinary cup, for an ace that would otherwise be too easy. More than 1 reaches further out and forgives more pace (up to 2.2 or so: past that, flat out will do). */
  catches?: number;
  /** Point the camera looks towards for the first shot (defaults to the cup). */
  teeAim?: Vec3;
  /**
   * Places to keep in sight from the tee (the cup, the start of the short cut). Anyone or
   * anything tagged `userData.fadeAhead` that's in the way of one turns see-through for the
   * first putt, and so does your golfer.
   */
  inSight?: Vec3[];
  /**
   * Waypoints for the flyover at the start of the hole (tee to cup). By default it
   * follows the route on foot round the walls (see flyover.ts): set this where
   * that isn't the way the hole is meant to be played.
   */
  flyover?: Vec3[];
  /**
   * How close in on the pin the flyover starts, as a share of its full height and
   * distance (0.45). Set it where something stands or swings just where the camera would be.
   */
  flyClose?: number;
  /** Where the wooden "Par N" sign stands. Placed automatically up ahead of the tee, beside the fairway, if omitted. */
  parSign?: { at: Vec3; rotation?: number; /** How tall its post is (2.5), for one stood up on a wall. */ post?: number; /** Its board hangs out to one side (-1 its left), where there's a wall behind. */ side?: -1 | 1 };
  /** Skip the automatically generated desert scenery around the hole. */
  noScenery?: boolean;
  /** Surroundings: open desert (default), an open-pit mine, or a dark room of the mansion. */
  setting?: "desert" | "mine" | "manor";
  /** The mansion: one of the rooms that open into each other (see haunted/plan.ts), so the ones next to it are seen through the doors. */
  throughRoom?: boolean;
  /** The mansion: which floor it's on (0: ground). Rooms are only seen from their own. */
  storey?: number;
  /** Short description of the risky hole-in-one shortcut (for the README / designers; never shown in game). */
  shortcutHint?: string;
  /** Hand-placed power-up crates (otherwise placed automatically on open felt). */
  powerups?: Vec3[];
  /** Crates that always hold this power-up (e.g. a Spring on Showdown's ledge). */
  fixedPowerups?: { at: Vec3; kind: "spring" | "fire" | "bomb" | "lightning" | "magnet" | "ghost" | "freeze" | "fog" | "swap" | "shield" | "ballgrow" | "rewind"; keep?: boolean; /** Leans its ring to lie on a ramp (radians about x). */ tilt?: number }[];
  /**
   * Ravines and canyons cut into the desert (x, z outlines). Everywhere else
   * the desert is level with the course, and a ball that rolls off the course
   * onto it is out of bounds.
   */
  pits?: Vec2[][];
  /** High up: a ball that falls below this is lost, without waiting for it to land. */
  lostBelow?: number;
  /** What the bumper walls are made of (default sandstone). */
  wallStyle?: WallStyle;
  /** What surrounds the hole (defaults by hole number). */
  scenery?: "town" | "ranch" | "mine" | "trail" | "graveyard";
  /** Pub course: which room this hole is in (defaults by hole number: 1-3 front, 4-6 bar, ...). Picks the room dressing. */
  pubArea?: PubArea;
  /**
   * Pub: pin the room round this hole instead of centring it (cx, cz: the
   * room's centre), and/or open a doorway in the south wall (x: its centre
   * along the wall, w and h its size) in place of the shut front door.
   */
  room?: { cx?: number; cz?: number; doorway?: { x: number; w: number; h: number } };
  /** Pub: played outside (the beer garden), under the sky, instead of inside the room. */
  outdoors?: boolean;
}
