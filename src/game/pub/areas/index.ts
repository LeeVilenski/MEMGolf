// Room dressing for each area of the Pub, drawn round the course by PubRoom.
// Each area lives in its own file (front.tsx, bar.tsx, ...) so the holes can be
// built side by side: add yours here.
import type { ComponentType } from "react";
import type { HoleDef, PubArea } from "../../holes/types";
import type { PubLook } from "../time";
import type { RoomFrame } from "../PubRoom";
import FrontDressing from "./front";
import BarDressing from "./bar";
import GamesDressing from "./games";
import CellarDressing from "./cellar";
import GardenDressing from "./garden";

export interface DressingProps {
  hole: HoleDef;
  look: PubLook;
  frame: RoomFrame;
}

export const AREA_DRESSING: Partial<Record<PubArea, ComponentType<DressingProps>>> = {
  front: FrontDressing,
  bar: BarDressing,
  games: GamesDressing,
  cellar: CellarDressing,
  garden: GardenDressing,
};
