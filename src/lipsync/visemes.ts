/** A viseme is the mouth shape a speech sound makes. */
export type Viseme =
  | "sil" | "PP" | "FF" | "TH" | "DD" | "kk" | "CH" | "SS" | "nn" | "LL" | "RR"
  | "aa" | "E" | "I" | "O" | "U";

/** What the character's mouth can do. All values run 0 to 1, except `wide` (-1 puckered, 1 stretched). */
export interface MouthShape {
  open: number;
  wide: number;
  /** Upper teeth showing. */
  teeth: number;
  /** Tongue raised towards the teeth. */
  tongue: number;
  /** Lower lip tucked under the upper teeth, as in "f". */
  tuck: number;
}

const shape = (open: number, wide: number, teeth = 0, tongue = 0, tuck = 0): MouthShape =>
  ({ open, wide, teeth, tongue, tuck });

export const REST: MouthShape = shape(0, 0.15);

export const SHAPES: Record<Viseme, MouthShape> = {
  sil: REST,
  PP: shape(0, -0.05),
  FF: shape(0.16, 0.1, 1, 0, 1),
  TH: shape(0.26, 0.15, 0.7, 1),
  DD: shape(0.26, 0.2, 0.8, 0.8),
  kk: shape(0.32, 0.15, 0.5, 0.2),
  CH: shape(0.28, -0.55, 0.9),
  SS: shape(0.17, 0.5, 1),
  nn: shape(0.24, 0.2, 0.7, 0.8),
  LL: shape(0.38, 0.15, 0.5, 1),
  RR: shape(0.3, -0.5, 0.4, 0.3),
  aa: shape(1, 0.15, 0.5),
  E: shape(0.62, 0.55, 0.6, 0.15),
  I: shape(0.36, 0.9, 0.8, 0.2),
  O: shape(0.72, -0.6),
  U: shape(0.36, -1),
};

export const VOWELS: ReadonlySet<Viseme> = new Set<Viseme>(["aa", "E", "I", "O", "U"]);

export function mix(a: MouthShape, b: MouthShape, t: number): MouthShape {
  const m = (x: number, y: number) => x + (y - x) * t;
  return {
    open: m(a.open, b.open), wide: m(a.wide, b.wide), teeth: m(a.teeth, b.teeth),
    tongue: m(a.tongue, b.tongue), tuck: m(a.tuck, b.tuck),
  };
}
