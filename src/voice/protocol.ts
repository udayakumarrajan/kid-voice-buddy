/** Names shared by the app and the voice agent. */
/** An attribute of the agent: how it feels about what it is saying. */
export const MOOD = "buddy.mood";

export const RPC = {
  /** Wakes a character, or switches to another one. Payload: { character }. */
  start: "buddy.start",
  tickle: "buddy.tickle",
  stop: "buddy.stop",
  /** The child spoke but no words were recognised, so ask them to try again. */
  unheard: "buddy.unheard",
} as const;
