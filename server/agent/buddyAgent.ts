import { ReadableStream } from "node:stream/web";
import { type FlushSentinel, FlushSentinel as FLUSH, inference, llm, voice } from "@livekit/agents";
import type { Mood } from "../../src/voice/mood.ts";
import type { Part, Responder, Turn } from "../safety/responder.ts";
import { type Voice, withFeeling, withLaugh, withoutMarks } from "./expression.ts";
import type { Persona } from "./personas.ts";

/**
 * LiveKit wants a language model on the session before it will reply. Replies come from the
 * responder instead, so this one must never be used.
 */
export class NoDirectModel extends llm.LLM {
  label(): string {
    return "buddy.no-direct-model";
  }
  chat(): llm.LLMStream {
    throw new Error("Replies must go through the safety checks");
  }
}

function toTurns(chatCtx: llm.ChatContext): Turn[] {
  return chatCtx.items.flatMap((item) => {
    if (item.type !== "message" || (item.role !== "user" && item.role !== "assistant")) return [];
    const text = item.role === "assistant" ? withoutMarks(item.textContent ?? "") : item.textContent?.trim();
    return text ? [{ role: item.role, text }] : [];
  });
}

export interface BuddyAgentOptions {
  persona: Persona;
  responder: Responder;
  greet: boolean;
  /** Called just before each part is spoken, with the time taken to get it. */
  onPart(part: Part, ms: number, first: boolean): void;
  onMood(mood: Mood): void;
}

const createVoice = ({ maker, id, speed }: Voice) => maker === "inworld"
  ? new inference.TTS({ model: "inworld/inworld-tts-2", voice: id, language: "en", modelOptions: { speaking_rate: speed } })
  : new inference.TTS({ model: "cartesia/sonic-3", voice: id, language: "en", modelOptions: { speed } });

export class BuddyAgent extends voice.Agent {
  readonly persona: Persona;
  private readonly settings: BuddyAgentOptions;

  constructor(settings: BuddyAgentOptions) {
    const { persona } = settings;
    super({
      expressive: true,
      instructions: `Voice of ${persona.name}. Replies are written by the responder.`,
      tts: createVoice(persona.voice),
    });
    this.persona = persona;
    this.settings = settings;
  }

  override async onEnter(): Promise<void> {
    if (this.settings.greet) this.speak(this.persona.hello, "excited");
  }

  /** Says a hand-written line. */
  speak(text: string, mood: Mood, options: { addToChatCtx?: boolean; allowInterruptions?: boolean } = {}): voice.SpeechHandle {
    this.settings.onMood(mood);
    return this.session.say(withFeeling(withLaugh(text, mood, this.persona.voice), mood, this.persona.voice), options);
  }

  /** The only way a generated reply can reach the voice: in parts, each already checked. */
  override async llmNode(chatCtx: llm.ChatContext): Promise<ReadableStream<string | FlushSentinel>> {
    const { responder, onPart, onMood, persona: { voice: sound } } = this.settings;
    const stop = new AbortController();
    return new ReadableStream<string | FlushSentinel>({
      async start(controller) {
        try {
          const started = Date.now();
          let first = true;
          for await (const part of responder.respond(toTurns(chatCtx), stop.signal)) {
            onPart(part, Date.now() - started, first);
            if (first) onMood(part.mood);
            controller.enqueue(`${first ? "" : " "}${withFeeling(part.last ? withLaugh(part.text, part.mood, sound) : part.text, part.mood, sound)}`);
            // Speaks this part now instead of waiting to see what follows it.
            controller.enqueue(FLUSH);
            first = false;
          }
          controller.close();
        } catch (error) {
          // Only happens when the child stopped the turn; there is nothing left to say.
          if (!stop.signal.aborted) controller.error(error);
        }
      },
      cancel: () => stop.abort(),
    });
  }
}
