import { randomUUID } from "node:crypto";

/**
 * Each running copy of the app has its own name for its voice agent, passed down to it through the
 * environment. Otherwise LiveKit could give a chat to another copy, such as one left running at home.
 */
export const AGENT_NAME: string = (process.env.BUDDY_AGENT_NAME ??= `kid-voice-buddy-${randomUUID().slice(0, 8)}`);
