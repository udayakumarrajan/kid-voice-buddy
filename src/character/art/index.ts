import { bolt } from "./bolt";
import { dot } from "./dot";
import { luna } from "./luna";
import { maya } from "./maya";
import { pip } from "./pip";
import { scout } from "./scout";
import { truffle } from "./truffle";
import type { CharacterArt, CharacterId } from "./types";

export type { CharacterArt, CharacterId } from "./types";

export const CHARACTERS: Record<CharacterId, CharacterArt> = { maya, pip, dot, bolt, luna, scout, truffle };
export const CHARACTER_LIST: readonly CharacterArt[] = Object.values(CHARACTERS);
