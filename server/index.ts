// Runs the whole package: the web app, its small API, and the voice agent beside it.
import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { getRequestListener } from "@hono/node-server";
import "./agentName.ts";
import { readConfig } from "./config.ts";
import { createApp } from "./http/app.ts";
import { printWithoutSpeech } from "./privateLog.ts";

const config = readConfig();
let agent: ChildProcess | null = null;
let stopping = false;

if (config.livekit) {
  agent = spawn(process.execPath, [fileURLToPath(new URL("./agent/main.ts", import.meta.url)), "start", "--log-level", process.env.AGENT_LOG_LEVEL ?? "warn"], { stdio: ["ignore", "pipe", "pipe", "ipc"] });
  printWithoutSpeech(agent.stdout!);
  printWithoutSpeech(agent.stderr!);
  agent.on("exit", (code) => {
    agent = null;
    if (stopping) return;
    console.error(JSON.stringify({ event: "agent_stopped", code }));
    // The host restarts the container, which brings back both halves together.
    if (config.production) process.exit(1);
  });
} else {
  console.log("No LiveKit settings found, so the app will use its recorded replies.");
}

const app = createApp({
  config,
  isAgentRunning: () => !config.livekit || agent !== null,
  webRoot: config.production ? fileURLToPath(new URL("../dist", import.meta.url)) : undefined,
});
const api = getRequestListener(app.fetch);
const server = createServer();

if (config.production) {
  server.on("request", api);
} else {
  const { createServer: createVite } = await import("vite");
  const vite = await createVite({ server: { middlewareMode: true, hmr: { server } }, appType: "spa" });
  server.on("request", (req, res) => {
    if (/^\/(api\/|healthz)/.test(req.url ?? "")) void api(req, res);
    else vite.middlewares(req, res);
  });
}

server.listen(config.port, () => console.log(`Ready on http://localhost:${config.port}`));

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    stopping = true;
    server.close();
    server.closeAllConnections();
    if (!agent) process.exit(0);
    // The agent lets a chat in progress finish; the host decides how long to wait.
    agent.once("exit", () => process.exit(0));
    agent.kill(signal);
  });
}
