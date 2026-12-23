import type { Mood } from "../voice/mood";

export interface Face {
  smile: number;
  /** How far the eyebrows rise, and how far their inner ends rise above the outer ones, in degrees. */
  brow: number;
  worry: number;
  /** One eyebrow higher than the other, for a cheeky or wondering look. */
  quirk: number;
  /** 1 is a normal open eye. */
  eyes: number;
  cheeks: number;
  tilt: number;
  /** How big the bounces and arm swings are. */
  bounce: number;
}

export const FACES: Record<Mood, Face> = {
  happy: { smile: 0.8, brow: 4, worry: 0, quirk: 0, eyes: 1, cheeks: 0.5, tilt: 0, bounce: 1 },
  excited: { smile: 1, brow: 18, worry: 0, quirk: 0, eyes: 1.09, cheeks: 0.75, tilt: 0, bounce: 1.5 },
  silly: { smile: 1, brow: 8, worry: -4, quirk: 14, eyes: 0.88, cheeks: 0.8, tilt: 5, bounce: 1.3 },
  curious: { smile: 0.55, brow: 10, worry: 2, quirk: 20, eyes: 1.04, cheeks: 0.45, tilt: -7, bounce: 0.8 },
  surprised: { smile: 0.5, brow: 30, worry: 3, quirk: 0, eyes: 1.14, cheeks: 0.55, tilt: 0, bounce: 1.1 },
  calm: { smile: 0.6, brow: 0, worry: 3, quirk: 0, eyes: 0.86, cheeks: 0.45, tilt: 2, bounce: 0.45 },
  caring: { smile: 0.35, brow: 6, worry: 15, quirk: 0, eyes: 0.95, cheeks: 0.4, tilt: 6, bounce: 0.35 },
};
