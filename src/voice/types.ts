import type { CharacterId } from "../character/art";
import type { TimedWord } from "../lipsync/timeline";
import type { Mood } from "./mood";

export type VoiceState = "idle" | "listening" | "thinking" | "speaking";

/** One spoken reply while it is playing. */
export interface Speech {
  analyser: AnalyserNode;
  /** Word timings, when the voice provides them. */
  words?: readonly TimedWord[];
  /** When known from the start. Live voices send it with `onMood`. */
  mood?: Mood;
  /** Seconds of this reply the child has heard so far. */
  time(): number;
  /** Seconds between audio leaving the app and reaching the ear. */
  latency(): number;
}

/** Things a child cannot fix alone, shown as a short message. */
export type Problem = "microphone" | "connection" | "daily_limit" | "sign_in";

export interface VoiceEvents {
  onState(state: VoiceState): void;
  onSpeechStart(speech: Speech): void;
  onSpeechEnd(): void;
  /** How the character feels about what it is saying. */
  onMood(mood: Mood): void;
  /** Words heard so far, for voices that send them as they are spoken. The last one is current. */
  onWords(words: readonly { text: string }[]): void;
  /** The session ended by itself, after a quiet spell or at the time limit. */
  onAsleep(): void;
  onProblem(problem: Problem): void;
}

/**
 * Everything the screen needs from a voice assistant. `LiveVoiceSession` talks to
 * the real agent; `MockVoiceSession` plays recorded replies when no agent is set up.
 */
export interface VoiceSession {
  /** Wakes the character, who says hello. Must be called from a tap: iPadOS only allows sound after one. */
  wake(): void;
  /** Changes who is talking, and so which voice is used, from the next `wake`. */
  setCharacter(id: CharacterId): void;
  /** Turns the child's microphone off or on. */
  toggleMicrophone(): void;
  /** How loud the child is right now, 0 to 1. */
  childLevel(): number;
  tickle(): void;
  /** Stops the reply under way. */
  interrupt(): void;
  close(): void;
}
