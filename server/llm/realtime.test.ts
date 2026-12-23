import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, it } from "vitest";
import { WebSocketServer, type WebSocket } from "ws";
import { Declined } from "../safety/responder.ts";
import { RealtimeLink, createRealtimeWriter } from "./realtime.ts";

// A small local stand-in for OpenAI Realtime. `answer` decides what it does with each request.
interface Asked { type: string; event_id: string; response_id?: string; response: { metadata: { key: string }; [k: string]: unknown } }
let server: WebSocketServer;
let link: RealtimeLink;
let asked: Asked[];
let answer: (socket: WebSocket, id: string, request: Asked) => void;
const send = (socket: WebSocket, event: object) => socket.send(JSON.stringify(event));

beforeEach(async () => {
  asked = [];
  server = new WebSocketServer({ port: 0, host: "127.0.0.1" });
  await new Promise((done) => server.once("listening", done));
  server.on("connection", (socket) => socket.on("message", (raw) => {
    const request = JSON.parse(String(raw)) as Asked;
    asked.push(request);
    if (request.type !== "response.create") return;
    const id = `r${asked.length}`;
    send(socket, { type: "response.created", response: { id, metadata: request.response.metadata } });
    answer(socket, id, request);
  }));
  link = new RealtimeLink(`ws://127.0.0.1:${(server.address() as AddressInfo).port}`, {});
});
afterEach(() => { link.close(); for (const c of server.clients) c.terminate(); server.close(); });

const ask = async (text = "Hi", signal?: AbortSignal) => {
  let all = "";
  for await (const piece of createRealtimeWriter(link, "rules")([{ role: "user", text }], signal)) all += piece;
  return all;
};
const reply = (status = "completed", reason?: string) => (socket: WebSocket, id: string, request: Asked) => {
  const said = JSON.stringify(request.response.input).includes("two") ? ["B", "b"] : ["A", "a"];
  for (const delta of said) send(socket, { type: "response.output_text.delta", response_id: id, delta });
  send(socket, { type: "response.done", response: { id, status, status_details: { reason } } });
};

it("writes text only, keeps nothing in the session, and never mixes up two replies", async () => {
  answer = reply();
  expect(await Promise.all([ask("one"), ask("two")])).toEqual(["Aa", "Bb"]);
  expect(asked[0]!.response).toMatchObject({ conversation: "none", output_modalities: ["text"], instructions: "rules" });
  expect(server.clients.size).toBe(1);
});
it("tells a filtered reply from a cut-off one", async () => {
  answer = reply("incomplete", "content_filter");
  await expect(ask()).rejects.toThrow(Declined);
  answer = reply("incomplete", "max_output_tokens");
  await expect(ask()).rejects.toThrow("IncompleteReply");
});
it("fails the reply when the line drops, and connects again for the next one", async () => {
  answer = (socket) => socket.terminate();
  await expect(ask()).rejects.toThrow("LinkLost");
  answer = reply();
  expect(await ask()).toBe("Aa");
});
it("cancels a reply the child cut short", async () => {
  const stop = new AbortController();
  answer = () => setTimeout(() => stop.abort(), 20);
  await expect(ask("Hi", stop.signal)).rejects.toThrow("AbortError");
  await expect.poll(() => asked.at(-1)).toMatchObject({ type: "response.cancel", response_id: "r1" });
});
