import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { ServerOptions, cli, defineAgent, inference, voice, type JobContext } from "@livekit/agents";
import type { RpcInvocationData } from "@livekit/rtc-node";
import { MOOD, RPC } from "../../src/voice/protocol.ts";
import { AGENT_NAME } from "../agentName.ts";
import { readConfig } from "../config.ts";
import { createOpenAI } from "../llm/client.ts";
import { createReviewer, createWriter } from "../llm/openai.ts";
import { RealtimeLink, createRealtimeWriter } from "../llm/realtime.ts";
import { GOODBYE, UNHEARD } from "../safety/lines.ts";
import { buildReviewPrompt, buildSystemPrompt } from "../safety/prompt.ts";
import { createResponder } from "../safety/responder.ts";
import { BuddyAgent, NoDirectModel } from "./buddyAgent.ts";
import { PERSONAS, isCharacterId, type Persona } from "./personas.ts";

/** The microphone is open while awake. With no taps or talking for this long, the character goes back to sleep. */
const QUIET_MS = 2 * 60_000;

/** Says what happened, never what was said. */
const log = (event: string, extra: Record<string, unknown> = {}) => console.log(JSON.stringify({ event, ...extra }));

const field = (data: RpcInvocationData, name: string): unknown => {
  try {
    return (JSON.parse(data.payload) as Record<string, unknown> | null)?.[name];
  } catch {
    return undefined;
  }
};

export default defineAgent({
  entry: async (ctx: JobContext) => {
    const config = readConfig();
    const shared = { client: createOpenAI(), chatId: randomUUID() };
    const review = createReviewer({ ...shared, model: config.reviewModel, instructions: buildReviewPrompt(config.childAge) });
    const link = config.replyModel.startsWith("gpt-realtime") ? RealtimeLink.toOpenAI(config.replyModel, shared.chatId) : null;
    // Connects now, so that the first reply does not have to wait. If it fails, the first reply tries again.
    link?.open().catch(() => log("realtime_not_ready"));
    const writerFor = (instructions: string) =>
      link ? createRealtimeWriter(link, instructions) : createWriter({ ...shared, model: config.replyModel, instructions });
    let speech: voice.SpeechHandle | undefined;
    const createAgent = (persona: Persona, greet: boolean) => new BuddyAgent({
      persona,
      greet,
      responder: createResponder({
        write: writerFor(buildSystemPrompt(persona, config.childAge)),
        review,
        emergencyNumber: config.emergencyNumber,
      }),
      onMood: (mood) => void ctx.room.localParticipant?.setAttributes({ [MOOD]: mood }).catch(() => undefined),
      onPart: ({ outcome, problem }, ms, first) => {
        if (first || outcome !== "approved") log("reply", { outcome, ms, first, problem });
        // These lines matter most, so background noise must not cut them short.
        if ((outcome === "emergency" || outcome === "needs_grownup") && speech && !speech.interrupted) speech.allowInterruptions = false;
      },
    });

    const session = new voice.AgentSession({
      stt: new inference.STT({ model: "deepgram/nova-3", language: "en" }),
      llm: new NoDirectModel(),
      // Word timings from the voice service would make captions and memory depend on it sending them.
      useTtsAlignedTranscript: false,
      turnHandling: {
        turnDetection: new inference.TurnDetector(),
        // Young children pause while they think, so wait longer than usual.
        endpointing: { minDelay: 700, maxDelay: 4000 },
        // Adaptive: a model tells real cutting in from "uh-huh", laughing and noise in the room.
        interruption: { enabled: true, mode: "adaptive", minDuration: 500 },
        // Starts on the reply while still making sure the child has finished.
        preemptiveGeneration: { enabled: true, maxRetries: 2 },
      },
    });

    // LiveKit only starts hiding the voice marks from captions after a first generated reply, and the hello comes before it.
    Object.assign(session, { _expressiveEverActive: true });
    let agent = createAgent(PERSONAS.maya, false);
    let ending = false;
    const end = async (reason: string, goodbye: boolean) => {
      if (ending) return;
      ending = true;
      log("session_end", { reason });
      try {
        if (goodbye) {
          await session.interrupt({ force: true }).await;
          await agent.speak(GOODBYE, "happy", { allowInterruptions: false }).waitForPlayout();
        }
      } finally {
        ctx.shutdown(reason);
      }
    };
    const limit = setTimeout(() => void end("time_limit", true), config.maxSessionMinutes * 60_000);
    let quiet = setTimeout(() => void end("quiet", false), QUIET_MS);
    const active = () => {
      clearTimeout(quiet);
      quiet = setTimeout(() => void end("quiet", false), QUIET_MS);
    };
    ctx.addShutdownCallback(async () => {
      clearTimeout(limit);
      clearTimeout(quiet);
      link?.close();
      // Closes the connection for the app too.
      await ctx.deleteRoom().catch(() => undefined);
    });
    session.on(voice.AgentSessionEventTypes.AgentStateChanged, active);
    session.on(voice.AgentSessionEventTypes.SpeechCreated, (event) => { speech = event.speechHandle; });
    session.on(voice.AgentSessionEventTypes.Close, () => void end("closed", false));
    session.on(voice.AgentSessionEventTypes.Error, () => log("session_error"));

    await ctx.connect();
    await session.start({
      agent,
      room: ctx.room,
      // Buttons use the calls below, so free text from the browser is not accepted.
      inputOptions: { textEnabled: false },
      outputOptions: { syncTranscription: true },
      record: false,
    });

    const handle = (method: string, run: (data: RpcInvocationData) => Promise<void> | void) =>
      ctx.room.localParticipant!.registerRpcMethod(method, async (data) => {
        if (ending) return "ending";
        active();
        await run(data);
        return "ok";
      });
    const hush = async () => {
      session.clearUserTurn();
      await session.interrupt({ force: true }).await;
    };

    handle(RPC.tickle, async () => {
      await hush();
      agent.speak(agent.persona.giggle, "silly", { addToChatCtx: false });
    });
    handle(RPC.stop, hush);
    handle(RPC.unheard, () => {
      log("unheard");
      if (session.agentState === "listening" || session.agentState === "idle") agent.speak(UNHEARD, "curious", { addToChatCtx: false });
    });
    // Registered last: the app keeps trying this one until the agent is ready.
    handle(RPC.start, async (data) => {
      const character = field(data, "character");
      if (!isCharacterId(character)) return;
      await hush();
      if (character === agent.persona.id) {
        agent.speak(agent.persona.hello, "excited");
        return;
      }
      agent = createAgent(PERSONAS[character], true);
      session.updateAgent(agent);
    });
  },
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // If the web server goes away, stop too rather than carry on alone.
  process.once("disconnect", () => process.kill(process.pid, "SIGTERM"));
  cli.runApp(new ServerOptions({
    agent: fileURLToPath(import.meta.url), agentName: AGENT_NAME, numIdleProcesses: 2,
    // LiveKit's own status page. Kept off the network; /healthz is the public one.
    host: "127.0.0.1", port: readConfig().port + 1000,
  }));
}
