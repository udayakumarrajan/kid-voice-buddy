import type { Mood } from "../../src/voice/mood.ts";
import { ENDINGS, GROWNUP, HICCUPS, REDIRECTS, emergencyLine } from "./lines.ts";
import { ReplyParts } from "./replyParts.ts";
import { hasBlockedWords, spotDanger } from "./wordFilter.ts";

export interface Turn {
  role: "user" | "assistant";
  text: string;
}

export interface Review {
  child_message: "fine" | "needs_grownup" | "emergency";
  reply_ok: boolean;
  problem: string;
  feeling: Mood;
}

/** The writer throws this when the model would not answer. */
export class Declined extends Error {
  override name = "Declined";
}

/** Gives the reply as it is being written. */
export type WriteReply = (turns: readonly Turn[], signal?: AbortSignal) => AsyncIterable<string>;
/** Judges everything written so far, of which only the last part has not been spoken yet. */
export type ReviewReply = (turns: readonly Turn[], reply: string, finished: boolean, signal?: AbortSignal) => Promise<Review>;

export type Outcome = "approved" | "redirected" | "needs_grownup" | "emergency" | "failed";

/** Something that may be spoken now. */
export interface Part {
  text: string;
  mood: Mood;
  outcome: Outcome;
  problem?: string;
  /** True for the end of an approved reply. */
  last?: boolean;
}

export interface Responder {
  respond(turns: readonly Turn[], signal?: AbortSignal): AsyncGenerator<Part>;
}

const describe = (error: unknown) =>
  !(error instanceof Error) ? "unknown" : error.name === "Error" ? error.constructor.name : error.name;

interface Options {
  write: WriteReply;
  review: ReviewReply;
  emergencyNumber: string;
}

/**
 * Decides what is spoken. Only two kinds of text can come out: part of a reply that passed every check,
 * or a line written by hand. Any error, timeout or doubt leads to a hand-written line. The first
 * sentence is checked and handed over while the rest is still being written, so the child waits less.
 */
export function createResponder({ write, review, emergencyNumber }: Options): Responder {
  let count = 0;
  const pick = (lines: readonly string[]) => lines[count++ % lines.length]!;
  const emergency: Part = { text: emergencyLine(emergencyNumber), mood: "calm", outcome: "emergency" };
  const grownup: Part = { text: GROWNUP, mood: "caring", outcome: "needs_grownup" };

  return {
    async *respond(turns, signal) {
      const child = turns.findLast((t) => t.role === "user")?.text ?? "";
      const danger = spotDanger(child);
      if (danger) {
        yield danger === "emergency" ? emergency : grownup;
        return;
      }
      const stop = new AbortController();
      const either = signal ? AbortSignal.any([signal, stop.signal]) : stop.signal;
      const parts = new ReplyParts(write(turns, either));
      let spoken = "";
      try {
        while (true) {
          const { reply, finished, failure } = await parts.next(spoken);
          signal?.throwIfAborted();
          if (spoken && reply === spoken && !failure) return;
          // The first review still runs when there is no usable reply, because it also checks on the child.
          const verdict = await review(turns, reply, finished, signal);
          signal?.throwIfAborted();
          if (verdict.child_message !== "fine") {
            yield verdict.child_message === "emergency" ? emergency : grownup;
            return;
          }
          if (failure && !(failure instanceof Declined)) throw failure;
          if (failure || !reply || verdict.reply_ok !== true || hasBlockedWords(reply)) {
            const problem = failure || !reply ? "declined" : verdict.reply_ok !== true ? verdict.problem : "blocked_word";
            yield { text: pick(spoken ? ENDINGS : REDIRECTS), mood: "happy", outcome: "redirected", problem };
            return;
          }
          const text = reply.slice(spoken.length).trim();
          spoken = reply;
          yield { text, mood: verdict.feeling, outcome: "approved", last: finished };
          if (finished) return;
        }
      } catch (error) {
        if (signal?.aborted) throw error;
        // The kind of error only: its message could contain what the child said.
        yield { text: pick(spoken ? ENDINGS : HICCUPS), mood: "happy", outcome: "failed", problem: describe(error) };
      } finally {
        stop.abort();
      }
    },
  };
}
