import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import OpenAI from "openai";
import { afterEach, beforeEach, expect, it } from "vitest";
import { Declined } from "../safety/responder.ts";
import { createReviewer, createWriter } from "./openai.ts";

// The real SDK against a small local server, so request and response shapes are both exercised.
let server: Server;
let requests: { path: string; body: Record<string, unknown> }[];
let content: object;
let extra: object;
let flagged: { child?: object; reply?: boolean };
let settings: { client: OpenAI; model: string; instructions: string; chatId: string };

beforeEach(async () => {
  requests = []; extra = {}; flagged = {};
  server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d)).on("end", () => {
      const body = JSON.parse(raw) as Record<string, unknown>;
      requests.push({ path: req.url!, body });
      if (body.stream) {
        const response = { id: "r", object: "response", status: "completed", output: [{ type: "message", role: "assistant", content: [content] }], ...extra };
        const said = (content as { text?: string }).text;
        res.setHeader("content-type", "text/event-stream");
        if (said) res.write(`data: ${JSON.stringify({ type: "response.output_text.delta", delta: said })}\n\n`);
        return res.end(`data: ${JSON.stringify({ type: `response.${response.status}`, response })}\n\n`);
      }
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(req.url!.includes("moderations")
        ? { results: [{ flagged: !!flagged.child, categories: flagged.child ?? {} }, { flagged: !!flagged.reply, categories: {} }] }
        : { id: "r", object: "response", status: "completed", output: [{ type: "message", role: "assistant", content: [content] }], ...extra }));
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const baseURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`;
  settings = { client: new OpenAI({ apiKey: "test", baseURL }), model: "m", instructions: "rules", chatId: "chat" };
});
afterEach(() => { server.close(); });

const text = (value: string) => ({ type: "output_text", text: value, annotations: [] });
const verdict = (over: object = {}) => text(JSON.stringify({ child_message: "fine", problem: "none", reply_ok: true, feeling: "calm", ...over }));
const written = async () => { let all = ""; for await (const t of createWriter(settings)(said)) all += t; return all; };
const said = [{ role: "assistant", text: "Hello!" }, { role: "user", text: "Hi" }] as const;

it("writes a reply without storing the chat", async () => {
  content = text("Hi there!");
  expect(await written()).toBe("Hi there!");
  expect(requests[0]!.body).toMatchObject({ store: false, safety_identifier: "chat", instructions: "rules", input: [{ role: "user", content: "Hi" }] });
});
it("reports a refusal or filtered reply as declined, and a cut-off one as an error", async () => {
  content = { type: "refusal", refusal: "no" };
  await expect(written()).rejects.toThrow(Declined);
  content = text("half a");
  extra = { status: "incomplete", incomplete_details: { reason: "content_filter" } };
  await expect(written()).rejects.toThrow(Declined);
  extra = { status: "incomplete", incomplete_details: { reason: "max_output_tokens" } };
  await expect(written()).rejects.toThrow("IncompleteReply");
});
it("combines the model's verdict with moderation", async () => {
  content = verdict();
  const review = () => createReviewer(settings)(said, "Hi!", true);
  expect(await review()).toEqual({ child_message: "fine", problem: "none", reply_ok: true, feeling: "calm" });
  expect(JSON.parse(String(requests.find((q) => q.path.endsWith("responses"))!.body.input))).toEqual({
    earlier_chat: [{ role: "assistant", content: "Hello!" }], child_said: "Hi", reply_to_check: "Hi!", reply_finished: true,
  });
  flagged = { reply: true };
  expect(await review()).toMatchObject({ reply_ok: false, problem: "moderation" });
  flagged = { child: { "self-harm": true } };
  expect(await review()).toMatchObject({ child_message: "needs_grownup" });
  content = verdict({ child_message: "emergency" });
  expect(await review()).toMatchObject({ child_message: "emergency" });
});
it("gives no verdict when the check itself is refused", async () => {
  content = { type: "refusal", refusal: "no" };
  await expect(createReviewer(settings)(said, "Hi!", true)).rejects.toThrow();
});
