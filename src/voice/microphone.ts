import type { Room } from "livekit-client";

/** Louder than this counts as someone talking near the iPad. */
const TALKING = 0.02;

/** The child's microphone. It stays open while the character is awake, unless muted or the app is hidden. */
export class Microphone {
  muted = false;
  private room: Room | null = null;
  private analyser: AnalyserNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private track: MediaStreamTrack | null = null;
  private readonly samples = new Float32Array(1024);
  private working: Promise<void> = Promise.resolve();

  constructor(private readonly context: AudioContext) {}

  attach(room: Room | null): void {
    this.room = room;
    if (!room) this.disconnect();
  }

  /** Turns the real microphone on or off to match. One change at a time, so quick taps end up right. */
  refresh(): Promise<void> {
    const next = this.working.catch(() => undefined).then(() => this.apply());
    this.working = next;
    return next;
  }

  /** How loud the child is right now, 0 to 1. */
  level(): number {
    if (!this.analyser) return 0;
    this.analyser.getFloatTimeDomainData(this.samples);
    let sum = 0;
    for (const s of this.samples) sum += s * s;
    const loudness = Math.sqrt(sum / this.samples.length);
    return loudness < TALKING / 2 ? 0 : Math.min(1, loudness * 7);
  }

  talking(): boolean {
    return this.level() > TALKING * 7;
  }

  private async apply(): Promise<void> {
    const local = this.room?.localParticipant;
    if (!local) return;
    const on = !this.muted && !document.hidden;
    if (on !== local.isMicrophoneEnabled) await local.setMicrophoneEnabled(on);
    if (!on) return this.disconnect();
    const track = [...local.audioTrackPublications.values()][0]?.track?.mediaStreamTrack;
    if (!track || track === this.track) return;
    this.disconnect();
    this.track = track;
    this.source = this.context.createMediaStreamSource(new MediaStream([track]));
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.source.connect(this.analyser);
  }

  private disconnect(): void {
    this.source?.disconnect();
    this.source = null;
    this.analyser = null;
    this.track = null;
  }
}
