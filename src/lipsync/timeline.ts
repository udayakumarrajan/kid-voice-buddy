import { wordToVisemes } from "./textToVisemes";
import { REST, SHAPES, VOWELS, mix, type MouthShape, type Viseme } from "./visemes";

export interface TimedWord {
  text: string;
  /** Seconds from the start of the audio. */
  start: number;
  end: number;
}

export interface VisemeCue {
  viseme: Viseme;
  start: number;
  end: number;
}

const weight = (v: Viseme) => (VOWELS.has(v) ? 1.7 : v === "PP" || v === "FF" ? 1.1 : 0.9);

/** Spreads each word's mouth shapes over the time the word is spoken. */
export function buildCues(words: readonly TimedWord[]): VisemeCue[] {
  const cues: VisemeCue[] = [];
  for (const word of words) {
    const visemes = wordToVisemes(word.text);
    const total = visemes.reduce((sum, v) => sum + weight(v), 0);
    let at = word.start;
    for (const viseme of visemes) {
      const end = at + ((word.end - word.start) * weight(viseme)) / total;
      cues.push({ viseme, start: at, end });
      at = end;
    }
  }
  return cues;
}

const smooth = (t: number) => t * t * (3 - 2 * t);

/** Longest time a mouth takes to move between two sounds, in seconds. */
const BLEND = 0.09;

/** The mouth shape at a moment. Neighbouring sounds flow into each other, as they do in real speech. */
export function shapeAt(cues: readonly VisemeCue[], time: number): MouthShape {
  const i = cues.findIndex((c) => time < c.end);
  if (i < 0) return REST;
  const cue = cues[i]!;
  const next = cues[i + 1];
  const prev = cues[i - 1];
  if (time < cue.start) {
    // In a pause: get ready just before the next word.
    const lead = cue.start - time;
    return lead < BLEND ? mix(REST, SHAPES[cue.viseme], smooth(1 - lead / BLEND) * 0.5) : REST;
  }
  const half = Math.min(BLEND / 2, (cue.end - cue.start) / 2);
  const here = SHAPES[cue.viseme];
  if (time < cue.start + half) {
    const before = prev && cue.start - prev.end < 0.02 ? SHAPES[prev.viseme] : REST;
    return mix(before, here, 0.5 + 0.5 * smooth((time - cue.start) / half));
  }
  if (time > cue.end - half) {
    const after = next && next.start - cue.end < 0.02 ? SHAPES[next.viseme] : REST;
    return mix(here, after, 0.5 * smooth((time - (cue.end - half)) / half));
  }
  return here;
}

export function wordIndexAt(words: readonly TimedWord[], time: number): number {
  let found = -1;
  words.forEach((w, i) => { if (time >= w.start) found = i; });
  return found;
}
