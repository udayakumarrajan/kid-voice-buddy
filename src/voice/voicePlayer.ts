import { Track, type RemoteTrack } from "livekit-client";

/** Plays the character's voice, and lets the lips watch it. */
export class VoicePlayer {
  readonly context = new AudioContext({ latencyHint: "interactive" });
  analyser: AnalyserNode | null = null;
  private tap: MediaStreamAudioSourceNode | null = null;
  private element: HTMLMediaElement | null = null;

  hear(track: RemoteTrack): void {
    if (track.kind !== Track.Kind.Audio) return;
    // The element plays the voice; the analyser only watches it.
    this.element?.remove();
    this.element = track.attach();
    document.body.append(this.element);
    this.tap?.disconnect();
    this.tap = this.context.createMediaStreamSource(new MediaStream([track.mediaStreamTrack]));
    this.analyser = this.context.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0;
    this.tap.connect(this.analyser);
  }

  close(): void {
    this.element?.remove();
    void this.context.close();
  }
}
