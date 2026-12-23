import type { CharacterId } from "../character/art";
import type { TimedWord } from "../lipsync/timeline";
import data from "../mock/replies.json";
import type { Mood } from "./mood";
import type { VoiceEvents, VoiceSession, VoiceState } from "./types";

type Topic = "hello" | "tickle" | "chat";

interface Reply {
  id: string;
  topic: string;
  mood: string;
  audio: string;
  words: TimedWord[];
}

const REPLIES: Record<CharacterId, readonly Reply[]> = data;
const LISTEN_MS = 3500;
const THINK_MS = 1100;

export interface MockOptions {
  /** Drops word timings, to try lip-sync from sound alone. */
  audioOnly?: boolean;
}

/** Used when no voice agent is set up: pretends to listen, then plays a recorded reply. */
export class MockVoiceSession implements VoiceSession {
  private context: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private source: AudioBufferSourceNode | null = null;
  private timer = 0;
  private state: VoiceState = "idle";
  /** Grows with every new turn, so a slow load from an old turn is ignored. */
  private turn = 0;
  private readonly clips = new Map<string, Promise<AudioBuffer>>();
  private readonly used = new Map<Topic, number>();

  constructor(
    private character: CharacterId,
    private readonly events: VoiceEvents,
    private readonly options: MockOptions = {},
  ) {}

  wake(): void {
    this.reset();
    void this.speak("hello");
  }

  private async connect(): Promise<void> {
    if (!this.context) {
      // Lets sound play even when the iPad is in silent mode.
      const session = (navigator as { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "playback";
      this.context = new AudioContext({ latencyHint: "interactive" });
      this.analyser = this.context.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0;
      this.analyser.connect(this.context.destination);
      this.preload();
    }
    if (this.context.state !== "running") await this.context.resume();
  }

  setCharacter(id: CharacterId): void {
    if (id === this.character) return;
    this.interrupt();
    this.character = id;
    this.used.clear();
    if (this.context) this.preload();
  }

  /** There is no real microphone here, so this pretends to hear a question. */
  toggleMicrophone(): void {
    if (this.state === "listening") return this.think("chat");
    this.reset();
    this.setState("listening");
    this.timer = window.setTimeout(() => this.think("chat"), LISTEN_MS);
  }

  childLevel(): number {
    const t = performance.now() / 1000;
    return this.state === "listening" ? Math.max(0, Math.sin(t * 9) * Math.sin(t * 2.3)) * 0.7 : 0;
  }

  tickle(): void {
    this.reset();
    void this.speak("tickle");
  }

  interrupt(): void {
    this.reset();
    this.setState("idle");
  }

  close(): void {
    this.reset();
    void this.context?.close();
    this.context = null;
  }

  private think(topic: Topic): void {
    this.reset();
    this.setState("thinking");
    this.timer = window.setTimeout(() => void this.speak(topic), THINK_MS);
  }

  private async speak(topic: Topic): Promise<void> {
    const turn = this.turn;
    const reply = this.nextReply(topic);
    try {
      await this.connect();
      const buffer = await this.load(reply);
      if (turn !== this.turn || !this.context || !this.analyser) return;
      this.play(buffer, reply, this.context, this.analyser);
    } catch (error) {
      console.error("Could not play the reply", error);
      if (turn === this.turn) this.setState("idle");
    }
  }

  private play(buffer: AudioBuffer, reply: Reply, context: AudioContext, analyser: AnalyserNode): void {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(analyser);
    const startAt = context.currentTime + 0.05;
    const latency = () => context.outputLatency || context.baseLatency || 0;
    source.onended = () => {
      if (this.source !== source) return;
      this.reset();
      this.setState("idle");
    };
    source.start(startAt);
    this.source = source;
    this.setState("speaking");
    this.events.onSpeechStart({
      analyser,
      words: this.options.audioOnly ? undefined : reply.words,
      mood: reply.mood as Mood,
      time: () => context.currentTime - startAt - latency(),
      latency,
    });
  }

  private reset(): void {
    this.turn += 1;
    window.clearTimeout(this.timer);
    const source = this.source;
    this.source = null;
    if (!source) return;
    source.stop();
    source.disconnect();
    this.events.onSpeechEnd();
  }

  private setState(state: VoiceState): void {
    if (state === this.state) return;
    this.state = state;
    this.events.onState(state);
  }

  private nextReply(topic: Topic): Reply {
    const options = REPLIES[this.character].filter((r) => (topic === "chat" ? r.topic !== "hello" && r.topic !== "tickle" : r.topic === topic));
    const count = this.used.get(topic) ?? 0;
    this.used.set(topic, count + 1);
    return options[count % options.length]!;
  }

  private preload(): void {
    for (const reply of REPLIES[this.character]) this.load(reply).catch(() => undefined);
  }

  private load(reply: Reply): Promise<AudioBuffer> {
    let clip = this.clips.get(reply.audio);
    if (!clip) {
      clip = this.fetchClip(reply.audio);
      this.clips.set(reply.audio, clip);
      // A failed download may be retried on the next turn.
      clip.catch(() => this.clips.delete(reply.audio));
    }
    return clip;
  }

  private async fetchClip(url: string): Promise<AudioBuffer> {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} returned ${response.status}`);
    return this.context!.decodeAudioData(await response.arrayBuffer());
  }
}
