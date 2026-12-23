import { REST, SHAPES, mix, type MouthShape } from "./visemes";

export interface AudioFrame {
  /** Loudness 0 to 1, adjusted to how loud this voice usually is. */
  level: number;
  /** Share of hissing sound (s, sh, f), 0 to 1. */
  hiss: number;
  /** Tone of the voice: 0 is dark and round ("oo"), 1 is bright and wide ("ee"). */
  bright: number;
}

export const SILENCE: AudioFrame = { level: 0, hiss: 0, bright: 0.5 };

/** Reads loudness and tone from an analyser. Works for a mock clip and for a live LiveKit track alike. */
export class AudioFeatureReader {
  private readonly wave: Float32Array<ArrayBuffer>;
  private readonly bins: Float32Array<ArrayBuffer>;
  private peak = 0.05;

  constructor(private readonly analyser: AnalyserNode) {
    this.wave = new Float32Array(analyser.fftSize);
    this.bins = new Float32Array(analyser.frequencyBinCount);
  }

  read(): AudioFrame {
    this.analyser.getFloatTimeDomainData(this.wave);
    // Only the newest 20 ms, so the mouth does not lag behind the sound.
    const size = Math.min(this.wave.length, Math.round(this.analyser.context.sampleRate * 0.02));
    let sum = 0;
    for (let i = this.wave.length - size; i < this.wave.length; i++) sum += this.wave[i]! ** 2;
    const rms = Math.sqrt(sum / size);
    this.peak = Math.max(rms, this.peak * 0.9985, 0.02);
    const level = Math.min(1, Math.max(0, rms / this.peak - 0.03) * 1.15);
    if (level === 0) return SILENCE;

    this.analyser.getFloatFrequencyData(this.bins);
    const low = this.power(250, 900);
    const mid = this.power(1500, 3200);
    const high = this.power(4500, 9000);
    return { level, hiss: high / (low + mid + high + 1e-12), bright: Math.min(1, (mid / (low + mid + 1e-12)) * 3) };
  }

  private power(from: number, to: number): number {
    const width = this.analyser.context.sampleRate / this.analyser.fftSize;
    let sum = 0;
    for (let i = Math.floor(from / width); i < Math.min(this.bins.length, to / width); i++) {
      sum += 10 ** (this.bins[i]! / 10);
    }
    return sum;
  }
}

/** Mouth shape from sound alone, for speech that arrives without word timings. */
export function shapeFromAudio(frame: AudioFrame): MouthShape {
  if (frame.level < 0.04) return REST;
  if (frame.hiss > 0.5) return SHAPES.SS;
  const vowel = frame.bright < 0.4
    ? mix(SHAPES.O, SHAPES.aa, frame.bright / 0.4)
    : mix(SHAPES.aa, SHAPES.I, (frame.bright - 0.4) / 0.6);
  return mix(REST, vowel, Math.min(1, 0.25 + frame.level));
}
