import type { MouthShape } from "../lipsync/visemes";

export interface MouthPaths {
  opening: string;
  upperLip: string;
  lowerLip: string;
  teethY: number;
  teethOpacity: number;
  lowerTeethY: number;
  tongueY: number;
  tongueScale: number;
}

const n = (v: number) => v.toFixed(1);

/** Turns a mouth shape into SVG paths centred on 0,0. `smile` lifts the corners, 0 to 1. */
export function mouthPaths(shape: MouthShape, smile: number): MouthPaths {
  const { open, wide, tuck } = shape;
  const half = 92 + (wide > 0 ? wide * 34 : wide * 48);
  // Corners rise with a smile, less so when the lips are puckered.
  const lift = smile * 26 * (1 - Math.max(0, -wide) * 0.8);
  const corner = -lift;
  const top = 6 - open * 34;
  const bottom = 6 + open * 96 - tuck * 12;
  // Puckered lips are rounder; stretched lips are flatter.
  const bend = half * (wide < 0 ? 0.78 : 0.6);
  const upper = `C ${n(-bend)} ${n(top * 1.25)} ${n(bend)} ${n(top * 1.25)} ${n(half)} ${n(corner)}`;
  const lower = `C ${n(bend)} ${n(bottom * 1.3)} ${n(-bend)} ${n(bottom * 1.3)} ${n(-half)} ${n(corner)}`;
  const start = `M ${n(-half)} ${n(corner)}`;
  return {
    opening: `${start} ${upper} ${lower} Z`,
    upperLip: `${start} ${upper}`,
    lowerLip: `M ${n(half)} ${n(corner)} ${lower}`,
    teethY: top - 24,
    teethOpacity: Math.min(1, shape.teeth * 1.4),
    lowerTeethY: bottom - 4,
    tongueY: bottom - 8 - shape.tongue * open * 60,
    tongueScale: 0.75 + wide * 0.15,
  };
}
