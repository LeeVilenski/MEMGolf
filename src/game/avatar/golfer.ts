import { Avatar, type Who } from './index';
import { LOOKS, type Look } from './looks';
import { STYLES, type StyleId } from './styles';
import { GolfRig } from './golfRig';
import type { HairStyle } from './hair';
import type { Detail } from './detail';
import { dressUp } from './outfits';
import type { HatId, OutfitId, SpecsId } from '../players';

/**
 * MEMGolf: golfers built as the table tennis game's characters. A player either is one of
 * those characters, or has a look of their own (the golf game's setup screen: colours and
 * one of three haircuts), made up here as a table tennis look.
 */

/** A golfer's look as the setup screen stores it (players.ts GolferLook). */
export interface GolferColours {
  skin: string;
  hair: string;
  hairStyle: 'quiff' | 'spiky' | 'bun';
  shirt: string;
  sleeve: string;
  trousers: string;
  shoes: string;
  /** Play as one of the table tennis characters instead. */
  character?: StyleId;
  /** An outfit to wear over either (outfits.ts). */
  outfit?: OutfitId;
  hat?: HatId;
  specs?: SpecsId;
}

/** The table tennis characters, in the order to offer them. */
export const CHARACTERS: { id: StyleId; name: string }[] = (Object.keys(STYLES) as StyleId[]).map((id) => ({ id, name: STYLES[id].character }));

const hex = (c: string) => parseInt(c.replace('#', ''), 16);

const HAIRCUTS: Record<GolferColours['hairStyle'], HairStyle> = {
  quiff: { thickness: 0.009, top: 0.014, tousled: 0.8 },
  spiky: { thickness: 0.005, top: 0.004, spikes: true },
  bun: { thickness: 0.006, top: 0.004, ponytail: { tie: 0x1f2937 } },
};

/** A look of the player's own, as a table tennis look: a polo in their colours, trousers and trainers. */
export function customLook(c: GolferColours): Look {
  return {
    shirt: hex(c.shirt),
    sleeves: hex(c.sleeve),
    legs: { kind: 'trousers', color: hex(c.trousers) },
    skin: hex(c.skin),
    hair: hex(c.hair),
    shoes: hex(c.shoes),
    hairStyle: HAIRCUTS[c.hairStyle],
    face: { mouth: 'smile', cheeks: 0xe79a8a },
    golfGrip: true,
  };
}

/** Who to build for a look: the character, or the player's own look. */
export function golferWho(c: GolferColours): Who {
  if (c.character && LOOKS[c.character]) return { look: dressUp({ ...LOOKS[c.character], golfGrip: true, bottle: undefined }, c.outfit, c.hat, c.specs), leftHanded: STYLES[c.character].leftHanded };
  return { look: dressUp(customLook(c), c.outfit, c.hat, c.specs) };
}

/** Build a golfer (on the golf rig). */
export function buildGolfer(c: GolferColours, detail: Detail = 2) {
  const avatar = new Avatar(golferWho(c), 1, undefined, detail, (o) => new GolfRig(o));
  return { avatar, rig: avatar.rig as GolfRig };
}
