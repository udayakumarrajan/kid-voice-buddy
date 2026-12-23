import { initializeLogger, voice } from "@livekit/agents";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createResponder, type Turn } from "../safety/responder.ts";
import { REDIRECTS } from "../safety/lines.ts";
import { BuddyAgent, NoDirectModel } from "./buddyAgent.ts";
import { withoutMarks } from "./expression.ts";
import { PERSONAS } from "./personas.ts";

// Runs LiveKit's own session engine in text mode: no room, network or keys.
let session: voice.AgentSession | undefined;
beforeAll(() => {
  initializeLogger({ pretty: false, level: "silent" });
  vi.stubEnv("LIVEKIT_API_KEY", "test").stubEnv("LIVEKIT_API_SECRET", "test");
});
afterEach(async () => { await session?.close(); });

async function talk(reply: string, replyOk: boolean, said: string[]) {
  const seen: Turn[][] = [];
  const outcomes: string[] = [];
  const moods: string[] = [];
  const responder = createResponder({
    write: async function* (turns) { seen.push([...turns]); yield reply; },
    review: async () => ({ child_message: "fine", reply_ok: replyOk, problem: replyOk ? "none" : "false_fact", feeling: "silly" }),
    emergencyNumber: "",
  });
  const agent = new BuddyAgent({ persona: PERSONAS.pip, responder, greet: false, onPart: (part) => outcomes.push(part.outcome), onMood: (mood) => moods.push(mood) });
  session = new voice.AgentSession({ llm: new NoDirectModel(), vad: null, turnHandling: { turnDetection: null } });
  await session.start({ agent, record: false });
  const spoken: (string | undefined)[] = [];
  for (const userInput of said) {
    const result = session.run({ userInput });
    await result.wait();
    for (const e of result.events) if (e.type === "message" && e.item.role === "assistant") spoken.push(withoutMarks(e.item.textContent ?? ""));
  }
  return { seen, outcomes, moods, spoken };
}

describe("BuddyAgent in a LiveKit session", () => {
  it("speaks checked replies and remembers the chat", async () => {
    const { spoken, seen, moods } = await talk("Snails are slow!", true, ["Hi!", "Tell me more"]);
    expect(spoken).toEqual(["Snails are slow!", "Snails are slow!"]);
    expect(moods).toEqual(["silly", "silly"]);
    expect(seen[1]).toEqual([
      { role: "user", text: "Hi!" }, { role: "assistant", text: "Snails are slow!" }, { role: "user", text: "Tell me more" },
    ]);
  });
  it("never passes on a rejected reply, not even to its own memory", async () => {
    const { spoken, seen, outcomes } = await talk("The moon is cheese.", false, ["Moon?", "Why?"]);
    for (const line of spoken) expect(REDIRECTS).toContain(line);
    expect(spoken).toHaveLength(2);
    expect(outcomes).toEqual(["redirected", "redirected"]);
    expect(JSON.stringify(seen)).not.toContain("cheese");
  });
  it("has no direct route to a model", () => {
    expect(() => new NoDirectModel().chat()).toThrow("safety checks");
  });
});
