import { AGENT_NAME } from "../agentName.ts";
import { TokenVerifier } from "livekit-server-sdk";
import { describe, expect, it } from "vitest";
import { readConfig } from "../config.ts";
import { createApp } from "./app.ts";
import { FamilyPass, Limiter } from "./auth.ts";

const SECRET = "test-secret-that-is-long-enough-for-hs256";
const env = { NODE_ENV: "production", LIVEKIT_URL: "wss://demo.livekit.cloud", LIVEKIT_API_KEY: "test-key", LIVEKIT_API_SECRET: SECRET, FAMILY_PIN: "135790", OPENAI_API_KEY: "test", MAX_SESSIONS_PER_DAY: "2" };
const make = (extra: NodeJS.ProcessEnv = {}, running = true) => createApp({ config: readConfig({ ...env, ...extra }), isAgentRunning: () => running });
const from = (address: string) => ({ incoming: { socket: { remoteAddress: address, remotePort: 1, remoteFamily: "IPv4" } } });
const post = (app: ReturnType<typeof make>, path: string, body: unknown, cookie = "", address = "10.0.0.1") =>
  app.request(path, { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json", Cookie: cookie } }, from(address));

describe("web server", () => {
  it("needs the family PIN before it opens a session", async () => {
    const app = make();
    expect((await post(app, "/api/session", {})).status).toBe(401);
    expect((await post(app, "/api/sign-in", { pin: "000000" })).status).toBe(401);
    expect((await post(app, "/api/sign-in", { pin: 135790 })).status).toBe(401);
    const signIn = await post(app, "/api/sign-in", { pin: "135790" });
    const cookie = signIn.headers.get("set-cookie")!;
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/Secure/);
    expect(cookie).toMatch(/SameSite=Strict/);

    const session = await post(app, "/api/session", {}, cookie.split(";")[0]);
    const { url, token } = (await session.json()) as { url: string; token: string };
    expect(url).toBe("wss://demo.livekit.cloud");
    const claims = await new TokenVerifier("test-key", SECRET).verify(token);
    expect(claims.video).toMatchObject({ roomJoin: true, canPublishSources: ["microphone"] });
    expect(claims.video?.roomAdmin).toBeFalsy();
    expect(claims.roomConfig?.maxParticipants).toBe(2);
    expect(claims.roomConfig?.agents[0]?.agentName).toBe(AGENT_NAME);

    expect((await post(app, "/api/session", {}, cookie.split(";")[0])).status).toBe(200);
    expect((await post(app, "/api/session", {}, cookie.split(";")[0])).status).toBe(429);
  });
  it("slows down PIN guessing", async () => {
    const app = make();
    for (let i = 0; i < 5; i++) await post(app, "/api/sign-in", { pin: "000000" });
    expect((await post(app, "/api/sign-in", { pin: "135790" })).status).toBe(429);
    expect((await post(app, "/api/sign-in", { pin: "135790" }, "", "10.0.0.2")).status).toBe(200);
  });
  it("counts PIN tries by visitor on Fly.io, not by Fly's own address", async () => {
    const app = make({ TRUST_PROXY: "fly" });
    const attempt = (pin: string, visitor: string) => app.request("/api/sign-in", {
      method: "POST", body: JSON.stringify({ pin }),
      headers: { "Fly-Client-IP": visitor, "X-Forwarded-For": `${visitor}, 66.0.0.1` },
    }, from("172.16.0.1"));
    for (let i = 0; i < 5; i++) await attempt("000000", "203.0.113.5");
    expect((await attempt("135790", "203.0.113.5")).status).toBe(429);
    expect((await attempt("135790", "198.51.100.7")).status).toBe(200);
  });
  it("reports health and sets security headers", async () => {
    const healthy = await make().request("/healthz");
    expect(healthy.status).toBe(200);
    expect(healthy.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect((await make({}, false).request("/healthz")).status).toBe(503);
  });
});

describe("family pass", () => {
  const pass = new FamilyPass("135790", SECRET);
  it("rejects changed, expired and other-PIN passes", () => {
    const cookie = pass.issue(1000);
    expect(pass.verify(cookie, 2000)).toBe(true);
    expect(pass.verify(cookie, 1000 + 91 * 86_400_000)).toBe(false);
    expect(pass.verify(`9${cookie}`, 2000)).toBe(false);
    expect(new FamilyPass("246801", SECRET).verify(cookie, 2000)).toBe(false);
    expect(pass.verify(undefined)).toBe(false);
  });
  it("limits by window", () => {
    const limiter = new Limiter(1, 100);
    expect([limiter.take("a", 0), limiter.take("a", 50), limiter.take("a", 100)]).toEqual([true, false, true]);
  });
});

describe("settings", () => {
  it("refuses to start in production without keys or a proper PIN", () => {
    expect(() => readConfig({ NODE_ENV: "production" })).toThrow("LIVEKIT_URL");
    expect(() => readConfig({ ...env, OPENAI_API_KEY: "" })).toThrow("OPENAI_API_KEY");
    expect(() => readConfig({ ...env, FAMILY_PIN: "1234" })).toThrow("FAMILY_PIN");
  });
});
