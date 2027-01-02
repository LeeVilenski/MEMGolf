// Under the stage, and act two on top of it: the trap room, the chariot race and the song and dance.
import type { HoleDef, Piece, Vec2 } from "../types";
import { hill } from "../contours";
import { AT, CELLAR, STAGE, at2, at3, bank, lay, mirrorRail, rail } from "./plan";
import { cue, thing } from "./house";

// ---------------------------------------------------------------- 13: Star Trap

/** The last lane's up on the stage itself. */
const TOP = CELLAR + 3;
const TRAPS = [10, 14, 18, 22];
/** Half the width of a trap's bay, and how far back it goes. */
const [BAY, DEEP] = [1.4, 21.6];

const starTrap: HoleDef = {
  id: "theatre-13",
  course: "theatre",
  number: 13,
  name: "Star Trap",
  // The stage is raked, down from the wings: a putt along it swings away from the wall.
  contours: { y: TOP, shapes: [hill([20, -309], [7, 5.5], 0.19)], tilted: 1 },
  par: 6,
  tee: at3(13, 4, 28, CELLAR),
  cup: at3(13, 27, 4, TOP),
  teeAim: at3(13, 18, 27, CELLAR),
  inSight: [at3(13, 14, 22.8, CELLAR)],
  wallStyle: "brick",
  noScenery: true,
  powerups: [at3(13, 27, 28, CELLAR), at3(13, 12.6, 16, CELLAR), at3(13, 9, 5.6, TOP)],
  parSign: { at: at3(13, 1.7, 30.2, CELLAR), rotation: 0.5 },
  shortcutHint: "Off the brick wall to come to rest on whichever star trap's lamp is red: when it turns green, up through the stage to the cup",
  pieces: [
    lay(13, 1, 24, 33, 31, CELLAR, "cellar"),
    lay(13, 28, 19, 33, 24, CELLAR, "cellar"),
    lay(13, 1, 13, 33, 19, CELLAR, "cellar"),
    lay(13, 1, 1, 33, 7, TOP, "stage"),
    ...TRAPS.map((x) => lay(13, x - BAY, DEEP, x + BAY, 24, CELLAR, "coir", { risky: true })),
    { kind: "strip", from: at3(13, 3.5, 13, CELLAR), to: at3(13, 3.5, 7, TOP), width: 5, style: "board", sided: true },
    ...rail(13, [[1, 19], [1, 13]], CELLAR),
    ...rail(13, [[1, 13], [1, 7]], CELLAR, { y2: TOP }),
    ...rail(13, [[6, 13], [6, 7]], CELLAR, { y2: TOP }),
    ...rail(13, [[6, 13], [33, 13], [33, 31], [1, 31], [1, 24], [TRAPS[0] - BAY, 24]], CELLAR),
    ...TRAPS.flatMap((x, i) => rail(13, [[x - BAY, 24], [x - BAY, DEEP], [x + BAY, DEEP], [x + BAY, 24], ...(i < 3 ? [[TRAPS[i + 1] - BAY, 24] as Vec2] : [[28, 24] as Vec2, [28, 19] as Vec2, [1, 19] as Vec2])], CELLAR)),
    ...rail(13, [[1, 7], [1, 1], [33, 1], [33, 7], [6, 7]], TOP, { style: "gilt" }),
    ...mirrorRail(13, 4.2, 9.8, 31, -1, CELLAR),
    ...bank(13, 33, 31, -1, -1, CELLAR),
    ...bank(13, 33, 13, -1, 1, CELLAR),
    ...bank(13, 1, 19, 1, -1, CELLAR),
    ...bank(13, 1, 1, 1, 1, TOP),
    { kind: "traps", at: TRAPS.map((x) => at3(13, x, 22.8, CELLAR)), half: [0.38, 0.38], every: 3.6, standby: 3, board: at3(13, 16, 20.4, CELLAR + 2.6) },
    { kind: "spinner", at: at3(13, 30.5, 21.6, CELLAR), radius: 1.5, arms: 4, speed: 0.8, look: "capstan" },
    ...thing("timber", 13, 24.5, 17.2, CELLAR, 0.4),
    ...thing("timber", 13, 20, 15.6, CELLAR, 0.4),
    ...thing("timber", 13, 15.5, 14.6, CELLAR, 0.4),
    { kind: "mover", from: at3(13, 9.4, 14.4, CELLAR), to: at3(13, 9.4, 17.6, CELLAR), period: 4.2, dwell: 0.2, style: "sandbags", size: [1.3, 1.2, 1] },
    ...thing("smoke", 13, 14, 4.2, TOP, 0.55, 0, "bumper"),
    ...cue("levered", 13, 25.4, 29.7, CELLAR, 0.35),
  ],
};

// ---------------------------------------------------------------- 14: The Chariot Race

const Y = STAGE;

const chariots: HoleDef = {
  id: "theatre-14",
  course: "theatre",
  number: 14,
  name: "The Chariot Race",
  catches: 0.5,
  par: 6,
  tee: at3(14, 6, 35, Y),
  cup: at3(14, 15, 5, Y),
  teeAim: at3(14, 6, 20, Y),
  inSight: [at3(14, 6, 27, Y + 0.6)],
  wallStyle: "stone",
  noScenery: true,
  lostBelow: Y - 0.1,
  powerups: [at3(14, 19.6, 36.8, Y), at3(14, 24.6, 27, Y), at3(14, 25.2, 7.2, Y)],
  parSign: { at: at3(14, 1.8, 37.6, Y), rotation: 0.4 },
  shortcutHint: "Up the treadmill on to the tailboard of the middle chariot as it drops back: it surges to the front and throws the ball off to the cup",
  pieces: [
    lay(14, 1, 31.5, 29, 38.5, Y, "arena"),
    lay(14, 23, 30, 29, 31.5, Y, "arena"),
    lay(14, 11.5, 24, 29, 30, Y, "arena"),
    lay(14, 11.5, 21.5, 17.5, 24, Y, "arena"),
    lay(14, 11.5, 15.5, 29, 21.5, Y, "arena"),
    lay(14, 23, 8.5, 29, 15.5, Y, "arena"),
    lay(14, 1, 1.5, 29, 8.5, Y, "arena"),
    lay(14, 2, 8.5, 10, 31.5, Y, "treadmill", { risky: true }),
    ...rail(14, [[2, 31.5], [1, 31.5], [1, 38.5], [29, 38.5], [29, 24], [17.5, 24], [17.5, 21.5], [29, 21.5], [29, 1.5], [1, 1.5], [1, 8.5], [23, 8.5], [23, 15.5], [11.5, 15.5], [11.5, 30], [23, 30], [23, 31.5], [10, 31.5], [10, 8.5]], Y),
    ...rail(14, [[2, 8.5], [2, 31.5]], Y),
    ...bank(14, 29, 38.5, -1, -1, Y),
    ...bank(14, 29, 24, -1, 1, Y),
    ...bank(14, 11.5, 30, 1, -1, Y),
    ...bank(14, 11.5, 15.5, 1, 1, Y),
    ...bank(14, 29, 21.5, -1, -1, Y),
    ...bank(14, 29, 1.5, -1, 1, Y),
    { kind: "chariots", belt: { x1: 2 + AT[14][0], z1: 8.5 + AT[14][1], x2: 10 + AT[14][0], z2: 31.5 + AT[14][1], y: Y }, speed: 3, middle: { x: 6 + AT[14][0], back: 27.6 + AT[14][1], front: 14 + AT[14][1] }, period: 8, sides: [at2(14, 3.3, 14.4), at2(14, 8.7, 20)], gentle: 4, true: 0.14 },
    ...thing("column", 14, 20.6, 28.2, Y, 0.55),
    ...thing("column", 14, 18.4, 25.8, Y, 0.55),
    { kind: "spinner", at: at3(14, 14.5, 22.6, Y), radius: 1.5, arms: 1, speed: 1, look: "lion" },
    { kind: "mover", from: at3(14, 24.4, 12, Y), to: at3(14, 27.6, 12, Y), period: 6, dwell: 0.6, style: "net", size: [2, 0.7, 0.7] },
    ...thing("laurels", 14, 20.5, 5.8, Y, 0.65, 0, "bumper"),
    ...cue("whipped", 14, 12.6, 37.3, Y, 0.35),
  ],
};

// ---------------------------------------------------------------- 15: In the Limelight

/** The mirrored panel: a ball turns this far in front of the wall it's on. */
const GLASS = 25 - 0.252;

const limelight: HoleDef = {
  id: "theatre-15",
  course: "theatre",
  number: 15,
  name: "In the Limelight",
  catches: 1.8,
  par: 6,
  tee: at3(15, 10, 28.5, Y),
  cup: at3(15, 10, 11.5, Y),
  teeAim: at3(15, 22, 22, Y),
  inSight: [at3(15, 24.6, 20, Y + 0.5)],
  wallStyle: "gilt",
  noScenery: true,
  lostBelow: Y - 0.1,
  powerups: [at3(15, 29, 30, Y), at3(15, 28.4, 14.6, Y), at3(15, 16.4, 2.3, Y)],
  parSign: { at: at3(15, 8.3, 30.6, Y), rotation: 0.5 },
  shortcutHint: "Set off with the follow spot, off the mirrored panel, and keep in its light all the way: the chorus line only parts for a star",
  pieces: [
    lay(15, 7.5, 8, 25, 31.5, Y, "blackglass"),
    lay(15, 25, 27, 33, 31.5, Y, "blackglass"),
    lay(15, 27, 6, 33, 27, Y, "blackglass"),
    lay(15, 1, 1, 33, 6, Y, "blackglass"),
    lay(15, 1, 6, 6, 14, Y, "blackglass"),
    lay(15, 6, 9, 7.5, 14, Y, "blackglass"),
    ...rail(15, [[7.5, 31.5], [33, 31.5], [33, 1], [1, 1], [1, 14], [7.5, 14], [7.5, 31.5]], Y),
    ...rail(15, [[25, 27], [27, 27], [27, 6], [6, 6], [6, 9], [7.5, 9], [7.5, 8], [25, 8], [25, 27]], Y),
    { kind: "wall", from: at2(15, 24.92, 17.9), to: at2(15, 24.92, 22.1), y: Y, height: 0.9, thickness: 0.2, hidden: true, style: "shield" } as Piece,
    { kind: "houseprop", item: "mirrorglass", at: at3(15, 24.82, 20, Y), size: 4.2 },
    ...bank(15, 33, 31.5, -1, -1, Y),
    ...bank(15, 33, 1, -1, 1, Y),
    ...bank(15, 1, 1, 1, 1, Y),
    ...bank(15, 1, 14, 1, -1, Y),
    { kind: "limelight", way: [at3(15, 10, 28.5, Y), at3(15, GLASS, 20, Y), at3(15, 10, 11.5, Y)], speed: 18, radius: 3.5, period: 6, line: { x1: 7.5 + AT[15][0], x2: 25 + AT[15][0], z: 16 + AT[15][1] } },
    { kind: "mover", from: at3(15, 28.6, 21.4, Y), to: at3(15, 31.4, 21.4, Y), period: 5.6, dwell: 0.2, style: "mirrorball", size: [1.8, 1.8, 1.8] },
    { kind: "mover", from: at3(15, 28.65, 10.8, Y), to: at3(15, 31.35, 10.8, Y), period: 7, dwell: 1, style: "lightstairs", size: [2.4, 0.9, 1] },
    ...thing("fan", 15, 21, 2.7, Y, 0.6),
    ...thing("fan", 15, 12, 4.2, Y, 0.6),
    ...thing("coupe", 15, 3.6, 8.4, Y, 0.55, 0, "bumper"),
    ...cue("dialled", 15, 23.4, 29.8, Y, 0.35),
  ],
};

export const ACT_TWO_HOLES: HoleDef[] = [starTrap, chariots, limelight];
