import type { Speech } from "../voice/types";
import { AudioFeatureReader, SILENCE, shapeFromAudio, type AudioFrame } from "./audioFeatures";
import { buildCues, shapeAt, wordIndexAt, type VisemeCue } from "./timeline";
import { REST, mix, type MouthShape } from "./visemes";

export interface LipFrame {
  mouth: MouthShape;
  level: number;
  wordIndex: number;
}

/** Lips start moving slightly before the sound does. */
const ANTICIPATION = 0.03;
/** How quickly the drawn mouth catches up with its target, in seconds. */
const EASE = 0.022;

/**
 * Combines two signals: word timings say which shape the lips make, and the live sound says how far
 * they open. Without word timings the sound does both jobs.
 */
export class LipSync {
  private speech: Speech | null = null;
  private reader: AudioFeatureReader | null = null;
  private cues: VisemeCue[] = [];
  private pending: { at: number; frame: AudioFrame }[] = [];
  private heard: AudioFrame = SILENCE;
  private mouth: MouthShape = REST;

  start(speech: Speech): void {
    this.speech = speech;
    this.reader = new AudioFeatureReader(speech.analyser);
    this.cues = buildCues(speech.words ?? []);
    this.pending = [];
    this.heard = SILENCE;
  }

  stop(): void {
    this.speech = null;
    this.reader = null;
  }

  update(dt: number): LipFrame {
    const speech = this.speech;
    if (!speech || !this.reader) {
      this.mouth = mix(this.mouth, REST, 1 - Math.exp(-dt / 0.05));
      return { mouth: this.mouth, level: 0, wordIndex: -1 };
    }
    const frame = this.hear(this.reader.read(), speech.analyser.context.currentTime, speech.latency());
    const time = speech.time();
    let target: MouthShape;
    if (this.cues.length) {
      const planned = shapeAt(this.cues, time + ANTICIPATION);
      // Quiet moments pull the mouth closed even when the timings are slightly off.
      const gate = Math.min(1, frame.level * 9);
      const drive = 0.55 + 0.6 * Math.sqrt(frame.level);
      target = { ...mix(REST, planned, gate), open: Math.min(1, planned.open * gate * drive) };
    } else {
      target = shapeFromAudio(frame);
    }
    this.mouth = mix(this.mouth, target, 1 - Math.exp(-dt / EASE));
    return { mouth: this.mouth, level: frame.level, wordIndex: wordIndexAt(speech.words ?? [], time) };
  }

  /** Holds each reading until its sound has left the speaker, which matters with Bluetooth headphones. */
  private hear(frame: AudioFrame, now: number, latency: number): AudioFrame {
    this.pending.push({ at: now + latency, frame });
    while (this.pending[0] && this.pending[0].at <= now) this.heard = this.pending.shift()!.frame;
    return this.heard;
  }
}
