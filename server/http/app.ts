import { serveStatic } from "@hono/node-server/serve-static";
import { getConnInfo } from "@hono/node-server/conninfo";
import { Hono, type Context } from "hono";
import { getCookie, setCookie } from "hono/cookie";
import type { Config } from "../config.ts";
import { FamilyPass, Limiter, SIGN_IN_DAYS } from "./auth.ts";
import { createRoomToken } from "./token.ts";

const COOKIE = "family_pass";
const MINUTE = 60_000;

interface Options {
  config: Config;
  /** False once the voice agent has stopped, so the host can restart the package. */
  isAgentRunning(): boolean;
  /** Built web app to serve. Left out in development, where Vite serves it. */
  webRoot?: string;
}

export function createApp({ config, isAgentRunning, webRoot }: Options): Hono {
  const app = new Hono();
  const { livekit } = config;
  const pass = livekit ? new FamilyPass(config.pin, livekit.apiSecret) : null;
  const pinTries = new Limiter(5, 15 * MINUTE);
  // A cap across all addresses too, so a PIN cannot be guessed from many places at once.
  const allPinTries = new Limiter(50, 60 * MINUTE);
  const sessions = new Limiter(config.maxSessionsPerDay, 24 * 60 * MINUTE);

  const signedIn = (c: Context) => pass?.verify(getCookie(c, COOKIE)) ?? false;
  const caller = (c: Context) =>
    (config.visitorHeader ? c.req.header(config.visitorHeader)?.split(",").at(-1)?.trim() : undefined)
    || getConnInfo(c).remote.address || "unknown";

  app.use(async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Referrer-Policy", "no-referrer");
    c.header("Permissions-Policy", "microphone=(self), camera=(), geolocation=()");
    if (!config.production) return;
    c.header("Strict-Transport-Security", "max-age=31536000");
    const socket = livekit?.url.replace(/^http/, "ws").replace(/\/$/, "") ?? "";
    const voice = socket.endsWith(".livekit.cloud") ? "wss://*.livekit.cloud https://*.livekit.cloud" : `${socket} ${socket.replace(/^ws/, "http")}`;
    c.header("Content-Security-Policy", [
      "default-src 'self'", `connect-src 'self' ${voice}`, "media-src 'self' blob:", "img-src 'self' data:",
      "style-src 'self' 'unsafe-inline'", "object-src 'none'", "base-uri 'none'", "frame-ancestors 'none'",
    ].join("; "));
  });
  app.use("/api/*", async (c, next) => {
    c.header("Cache-Control", "no-store");
    await next();
  });

  app.get("/healthz", (c) => (isAgentRunning() ? c.text("ok") : c.text("voice agent stopped", 503)));
  app.get("/api/status", (c) => c.json({ live: livekit !== null, signedIn: signedIn(c) }));

  app.post("/api/sign-in", async (c) => {
    if (!pass) return c.json({ error: "not_configured" }, 503);
    if (!pinTries.take(caller(c)) || !allPinTries.take("all")) return c.json({ error: "too_many_tries" }, 429);
    const body: unknown = await c.req.json().catch(() => null);
    const pin = body && typeof body === "object" && "pin" in body ? body.pin : undefined;
    if (typeof pin !== "string" || !pass.checkPin(pin)) return c.json({ error: "wrong_pin" }, 401);
    setCookie(c, COOKIE, pass.issue(), {
      httpOnly: true, sameSite: "Strict", secure: config.production, path: "/", maxAge: SIGN_IN_DAYS * 86_400,
    });
    return c.json({ ok: true });
  });

  app.post("/api/session", async (c) => {
    if (!livekit) return c.json({ error: "not_configured" }, 503);
    if (!signedIn(c)) return c.json({ error: "sign_in_needed" }, 401);
    if (!sessions.take("all")) return c.json({ error: "daily_limit" }, 429);
    return c.json({ url: livekit.url, token: await createRoomToken(livekit) });
  });

  app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
  if (webRoot) {
    app.use("*", async (c, next) => {
      await next();
      // Built files have a new name in every version. Everything else is checked, so updates reach the iPad.
      const lasting = c.res.ok && c.req.path.startsWith("/assets/");
      c.header("Cache-Control", lasting ? "public, max-age=31536000, immutable" : "no-cache");
    });
    app.use("*", serveStatic({ root: webRoot }));
  }
  app.onError((error, c) => {
    console.error(JSON.stringify({ event: "request_error", path: c.req.path, name: error.name }));
    return c.json({ error: "server_error" }, 500);
  });
  return app;
}
