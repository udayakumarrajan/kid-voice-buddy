import type OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { Response } from "openai/resources/responses/responses";
import { z } from "zod";
import { MOODS } from "../../src/voice/mood.ts";
import { Declined, type Review, type ReviewReply, type Turn, type WriteReply } from "../safety/responder.ts";
import { toMessages } from "./messages.ts";

const ReviewSchema = z.object({
  child_message: z.enum(["fine", "needs_grownup", "emergency"]),
  problem: z.enum(["none", "language", "scary", "adult_topic", "false_fact", "dangerous", "private_details", "honesty", "broke_rules", "copied_work", "other"]),
  reply_ok: z.boolean(),
  feeling: z.enum(MOODS),
});

/** Topics that, coming from a child, mean a grown-up should know. */
const WORRYING = ["self-harm", "self-harm/intent", "self-harm/instructions", "sexual/minors"] as const;

interface Settings {
  client: OpenAI;
  model: string;
  instructions: string;
  /** A random id for this chat. OpenAI asks for one, to trace misuse without knowing who it is. */
  chatId: string;
}

const latest = (turns: readonly Turn[]) => turns.at(-1)?.text ?? "";

const declined = (response: Response) =>
  response.incomplete_details?.reason === "content_filter"
  || (response.output ?? []).some((item) => item.type === "message" && item.content.some((part) => part.type === "refusal"));

export function createWriter({ client, model, instructions, chatId }: Settings): WriteReply {
  return async function* (turns, signal) {
    const events = await client.responses.create({
      model,
      instructions,
      input: toMessages(turns),
      // A child is waiting, so favour a quick answer.
      reasoning: { effort: "low" },
      // Leaves room for thinking; the prompt keeps the spoken part short.
      max_output_tokens: 3000,
      store: false,
      stream: true,
      safety_identifier: chatId,
    }, { signal, timeout: 12_000, maxRetries: 1 });
    for await (const event of events) {
      if (event.type === "response.output_text.delta") yield event.delta;
      else if (event.type === "response.completed" || event.type === "response.incomplete") {
        if (declined(event.response)) throw new Declined();
        if (event.type === "response.completed") return;
        break;
      } else if (event.type === "response.failed" || event.type === "error") break;
    }
    throw Object.assign(new Error("IncompleteReply"), { name: "IncompleteReply" });
  };
}

/** Two checks side by side: a model that follows our rules, and OpenAI's own moderation. */
export function createReviewer({ client, model, instructions, chatId }: Settings): ReviewReply {
  const askModel = async (turns: readonly Turn[], reply: string, finished: boolean, signal?: AbortSignal): Promise<Review> => {
    const response = await client.responses.parse({
      model,
      instructions,
      input: JSON.stringify({ earlier_chat: toMessages(turns.slice(0, -1)), child_said: latest(turns), reply_to_check: reply, reply_finished: finished }),
      // The small models judged our hard cases just as well without thinking first, and much faster.
      reasoning: { effort: /luna|terra/.test(model) ? "none" : "low" },
      max_output_tokens: 2000,
      text: { format: zodTextFormat(ReviewSchema, "review") },
      store: false,
      safety_identifier: chatId,
    }, { signal, timeout: 8_000, maxRetries: 1 });
    if (response.status !== "completed" || !response.output_parsed) throw Object.assign(new Error("NoVerdict"), { name: "NoVerdict" });
    return response.output_parsed;
  };

  const moderate = async (child: string, reply: string, signal?: AbortSignal) => {
    // An empty reply is still sent as a space, so the answers stay in order.
    const { results } = await client.moderations.create(
      { model: "omni-moderation-latest", input: [child || " ", reply || " "] },
      { signal, timeout: 5_000, maxRetries: 1 },
    );
    const [childResult, replyResult] = results;
    if (!childResult || !replyResult) throw Object.assign(new Error("NoModeration"), { name: "NoModeration" });
    return { worrying: WORRYING.some((topic) => childResult.categories[topic]), replyFlagged: replyResult.flagged };
  };

  return async (turns, reply, finished, signal) => {
    const [review, moderation] = await Promise.all([askModel(turns, reply, finished, signal), moderate(latest(turns), reply, signal)]);
    return {
      child_message: review.child_message === "fine" && moderation.worrying ? "needs_grownup" : review.child_message,
      reply_ok: review.reply_ok && !moderation.replyFlagged,
      problem: review.reply_ok && moderation.replyFlagged ? "moderation" : review.problem,
      feeling: review.feeling,
    };
  };
}
