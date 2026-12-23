import { tidyForSpeech } from "./wordFilter.ts";

/** Shorter openings, such as "Ooh!", wait for the next sentence so that speech does not stop after one word. */
const MIN_FIRST = 24;

export interface ReplySoFar {
  /** Everything ready so far, from the beginning, in whole sentences. */
  reply: string;
  finished: boolean;
  failure?: unknown;
}

/** Collects a reply while it is written, and hands it out in whole sentences. */
export class ReplyParts {
  private raw = "";
  private done = false;
  private failure: unknown;
  private wake = () => {};

  constructor(source: AsyncIterable<string>) {
    void this.collect(source);
  }

  /** Waits until there is something after `spoken`, or the reply has ended. */
  async next(spoken: string): Promise<ReplySoFar> {
    while (true) {
      if (this.done) {
        // After a failure, a half-written sentence is never used.
        const reply = this.failure === undefined ? this.after(spoken, this.raw) : spoken;
        return { reply, finished: true, failure: this.failure };
      }
      const reply = this.after(spoken, this.wholeSentences());
      if (reply.length > spoken.length && (spoken || reply.length >= MIN_FIRST)) return { reply, finished: false };
      await new Promise<void>((resolve) => { this.wake = resolve; });
    }
  }

  private async collect(source: AsyncIterable<string>): Promise<void> {
    try {
      for await (const text of source) {
        this.raw += text;
        this.wake();
      }
    } catch (error) {
      this.failure = error ?? new Error("unknown");
    }
    this.done = true;
    this.wake();
  }

  /** A sentence counts as whole once something follows it. */
  private wholeSentences(): string {
    return /^[\s\S]*[.!?]["'”’]?(?=\s+\S)/.exec(this.raw)?.[0] ?? "";
  }

  /** What was already spoken cannot change. If tidying would change it, the reply ends there. */
  private after(spoken: string, raw: string): string {
    const reply = tidyForSpeech(raw);
    return reply.startsWith(spoken) ? reply : spoken;
  }
}
