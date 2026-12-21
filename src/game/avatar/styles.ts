/**
 * MEMGolf: the table tennis game's characters by their style id (the key LOOKS uses),
 * keeping only what the avatar needs from its PlayStyle: who it is, and which hand
 * holds the bat (here, the hand at the top of the putter grip).
 */
export type StyleId = 'allround' | 'looper' | 'chopper' | 'blocker' | 'penhold' | 'pusher' | 'patient' | 'wheelchair' | 'attacker';

export interface PlayStyle {
  character: string;
  /** Holds the bat in the left hand. */
  leftHanded?: boolean;
}

export const STYLES: Record<StyleId, PlayStyle> = {
  allround: { character: 'Lee' },
  looper: { character: 'Ryan' },
  chopper: { character: 'Sysadmin' },
  blocker: { character: 'Ed' },
  penhold: { character: 'Will' },
  pusher: { character: 'Dan' },
  patient: { character: 'Paul' },
  wheelchair: { character: 'Bryony', leftHanded: true },
  attacker: { character: 'George' },
};
