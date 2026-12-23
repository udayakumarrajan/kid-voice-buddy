import { ConnectionState, Room, RoomEvent, type Participant } from "livekit-client";
import type { CharacterId } from "../character/art";
import { SessionError, openSession } from "./api";
import { followCaptions, type CaptionWord } from "./captions";
import { Microphone } from "./microphone";
import { isMood } from "./mood";
import { MOOD, RPC } from "./protocol";
import type { VoiceEvents, VoiceSession, VoiceState } from "./types";
import { UnheardWatch } from "./unheard";
import { VoicePlayer } from "./voicePlayer";

const AGENT_STATE = "lk.agent.state";
const READY_WITHIN_MS = 20_000;
/** Give up waiting for something that was asked for. */
const ANSWER_MS = 20_000;
/** The last bit of sound, and its words, arrive just after the news that speech has ended. */
const TAIL_MS = 400;

const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** A hands-free chat with the real voice agent, which decides when the child has finished talking. */
export class LiveVoiceSession implements VoiceSession {
  private room: Room | null = null;
  private opening: Promise<void> | null = null;
  private player: VoicePlayer | null = null;
  private microphone: Microphone | null = null;
  private agent: string | null = null;
  private state: VoiceState = "idle";
  private words: CaptionWord[] = [];
  private waiting = 0;
  private ending = 0;
  private closed = false;
  /** True from waking until the first word, when the agent is not yet answering anything. */
  private greeting = false;
  private readonly watch: UnheardWatch;

  constructor(private character: CharacterId, private readonly events: VoiceEvents) {
    this.watch = new UnheardWatch(
      () => this.state === "listening", () => this.microphone?.talking() ?? false, () => this.send(RPC.unheard, {}),
    );
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  setCharacter(id: CharacterId): void {
    this.character = id;
  }

  wake(): void {
    // Created and resumed first, while the tap that iPadOS needs is still fresh.
    this.player ??= new VoicePlayer();
    this.microphone ??= new Microphone(this.player.context);
    this.microphone.muted = false;
    void this.player.context.resume();
    this.endSpeech();
    window.clearTimeout(this.waiting);
    this.greeting = true;
    this.setState("thinking");
    this.begin().catch((error: unknown) => this.failed(error));
  }

  private async begin(): Promise<void> {
    if (this.room?.state !== ConnectionState.Connected) {
      this.opening ??= this.open().finally(() => { this.opening = null; });
      await this.opening;
    }
    // Without a microphone the character can still say hello.
    void this.openMicrophone();
    await this.start();
    if (this.greeting) this.expectAnswer();
  }

  tickle(): void {
    this.send(RPC.tickle, {});
  }

  toggleMicrophone(): void {
    if (!this.microphone) return;
    this.microphone.muted = !this.microphone.muted;
    void this.openMicrophone();
    this.settle();
  }

  childLevel(): number {
    return this.state === "listening" ? this.microphone?.level() ?? 0 : 0;
  }

  interrupt(): void {
    this.endSpeech();
    this.settle();
    this.send(RPC.stop, {});
  }

  close(): void {
    this.closed = true;
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.clearTimeout(this.waiting);
    this.watch.close();
    this.endSpeech();
    void this.room?.disconnect();
    this.player?.close();
  }

  private readonly onVisibility = () => {
    if (!this.room) return;
    void this.openMicrophone();
    if (document.hidden) this.interrupt();
  };

  private async openMicrophone(): Promise<void> {
    try {
      await this.microphone?.refresh();
    } catch {
      if (this.closed || !this.microphone) return;
      this.microphone.muted = true;
      if (this.state === "listening") this.setState("idle");
      this.events.onProblem("microphone");
    }
  }

  private async open(): Promise<void> {
    const { url, token } = await openSession();
    const room = new Room({
      // Echo cancelling matters most: it stops the character hearing itself.
      audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      publishDefaults: { stopMicTrackOnMute: true },
    });
    room.on(RoomEvent.TrackSubscribed, (track) => this.player?.hear(track));
    room.on(RoomEvent.ParticipantAttributesChanged, (_, who) => this.follow(who));
    room.on(RoomEvent.Disconnected, () => this.ended(room));
    followCaptions(room, (words) => {
      this.words = words;
      if (this.state === "speaking") this.events.onWords(words);
    });
    await room.connect(url, token).catch(() => { throw new SessionError("connection"); });
    if (this.closed) return room.disconnect();
    this.room = room;
    this.microphone?.attach(room);
  }

  /** Wakes the character, trying until the agent has joined and is ready. */
  private async start(): Promise<void> {
    const until = Date.now() + READY_WITHIN_MS;
    while (Date.now() < until && this.room) {
      this.agent = [...this.room.remoteParticipants.values()].find((p) => p.isAgent)?.identity ?? null;
      if (this.agent) {
        try {
          return await this.call(RPC.start, { character: this.character });
        } catch {
          // The agent is in the room but still getting ready.
        }
      }
      await pause(300);
    }
    throw new SessionError("connection");
  }

  private follow(who: Participant): void {
    if (!who.isAgent) return;
    const { [AGENT_STATE]: agentState, [MOOD]: mood } = who.attributes;
    if (isMood(mood)) this.events.onMood(mood);
    if (agentState === "speaking") {
      this.startSpeech();
    } else if (agentState === "thinking") {
      this.watch.answered();
      this.endSpeech();
      this.expectAnswer();
    } else if (this.state === "speaking") {
      window.clearTimeout(this.ending);
      this.ending = window.setTimeout(() => {
        this.endSpeech();
        this.settle();
      }, TAIL_MS);
    } else if (this.state === "thinking" && !this.greeting) {
      this.settle();
    }
  }

  private startSpeech(): void {
    window.clearTimeout(this.ending);
    window.clearTimeout(this.waiting);
    this.greeting = false;
    if (this.state === "speaking" || !this.player?.analyser) return;
    const { analyser, context } = this.player;
    const from = context.currentTime;
    this.setState("speaking");
    this.events.onSpeechStart({ analyser, time: () => context.currentTime - from, latency: () => 0 });
    this.events.onWords(this.words);
  }

  private endSpeech(): void {
    window.clearTimeout(this.ending);
    this.words = [];
    if (this.state === "speaking") this.events.onSpeechEnd();
  }

  private expectAnswer(): void {
    this.setState("thinking");
    window.clearTimeout(this.waiting);
    this.waiting = window.setTimeout(() => this.settle(), ANSWER_MS);
  }

  /** Back to the child's turn. */
  private settle(): void {
    window.clearTimeout(this.waiting);
    this.greeting = false;
    this.setState(this.room && this.microphone && !this.microphone.muted ? "listening" : "idle");
  }

  private ended(room: Room): void {
    if (this.room !== room) return;
    this.room = null;
    this.agent = null;
    this.microphone?.attach(null);
    this.endSpeech();
    this.settle();
    if (!this.closed) this.events.onAsleep();
  }

  private async call(method: string, payload: object): Promise<void> {
    if (!this.room || !this.agent) throw new SessionError("connection");
    await this.room.localParticipant.performRpc({ destinationIdentity: this.agent, method, payload: JSON.stringify(payload) });
  }

  /** For small requests. If one is lost the chat carries on; a lost connection is noticed by the room. */
  private send(method: string, payload: object): void {
    if (this.agent) this.call(method, payload).catch(() => undefined);
  }

  /** Waking did not work: lets go of everything, so that the next tap starts afresh. */
  private failed(error: unknown): void {
    if (this.closed) return;
    const { room } = this;
    if (room) {
      this.ended(room);
      void room.disconnect();
    } else {
      this.settle();
      this.events.onAsleep();
    }
    this.events.onProblem(error instanceof SessionError ? error.problem : "connection");
  }

  private setState(state: VoiceState): void {
    if (state === this.state) return;
    this.state = state;
    this.events.onState(state);
  }
}
