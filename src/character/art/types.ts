import type { ReactNode } from "react";

export type CharacterId = "maya" | "pip" | "dot" | "bolt" | "luna" | "scout" | "truffle";

/**
 * One character's look. Every character shares the same face positions and moving parts, so the
 * lip-sync and gestures work for all of them. Drawn on a 1000 by 1000 canvas, feet near y = 880.
 */
export interface CharacterArt {
  id: CharacterId;
  name: string;
  description: string;
  colors: {
    /** Background of the picker card. */
    card: string;
    limb: string;
    foot: string;
    brow: string;
    lid: string;
    cheek: string;
    lipUpper: string;
    lipLower: string;
  };
  /** Ears, tail and anything else behind the body. */
  behind: ReactNode;
  /** Receives a unique prefix, because gradient ids must not clash between copies on one page. */
  body: (id: string) => ReactNode;
  nose: ReactNode;
  /** Coloured eyes. Plain dark ones when left out. */
  eyes?: { iris: string; glow: string; lashes: boolean };
  /** For smaller bodies: distance from the middle, height and size of the arms. */
  arms?: { x: number; y: number; scale: number; sleeve: string };
}

export const SMOOTH_BODY =
  "M 500 274 C 690 274 802 420 802 604 C 802 792 690 868 500 868 C 310 868 198 792 198 604 C 198 420 310 274 500 274 Z";
