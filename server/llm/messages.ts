import type { Turn } from "../safety/responder.ts";

/** Enough for the friend to remember the chat, without sending a whole session every time. */
const REMEMBERED_TURNS = 24;

export function toMessages(turns: readonly Turn[]) {
  const recent = turns.slice(-REMEMBERED_TURNS);
  const first = recent.findIndex((t) => t.role === "user");
  return recent.slice(Math.max(first, 0)).map((t) => ({ role: t.role, content: t.text }));
}
