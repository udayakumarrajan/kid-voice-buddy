/** Settings from the environment. Values are never logged. */
export interface Config {
  production: boolean;
  port: number;
  livekit: { url: string; apiKey: string; apiSecret: string } | null;
  /** Grown-ups type this once per device, so strangers cannot use the app. */
  pin: string;
  /** The header where the host's proxy puts the visitor's address. Null means visitors connect directly. */
  visitorHeader: "x-forwarded-for" | "fly-client-ip" | null;
  maxSessionMinutes: number;
  maxSessionsPerDay: number;
  childAge: number;
  emergencyNumber: string;
  replyModel: string;
  reviewModel: string;
}

function wholeNumber(env: NodeJS.ProcessEnv, name: string, fallback: number, min: number, max: number): number {
  const raw = env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  return value;
}

export function readConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const production = env.NODE_ENV === "production";
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: apiKey, LIVEKIT_API_SECRET: apiSecret } = env;
  const livekit = url && apiKey && apiSecret ? { url, apiKey, apiSecret } : null;
  const pin = env.FAMILY_PIN ?? "";
  if (production && !livekit) throw new Error("Set LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET");
  if (livekit && !env.OPENAI_API_KEY) throw new Error("Set OPENAI_API_KEY");
  if (livekit && !/^\d{6,12}$/.test(pin)) throw new Error("Set FAMILY_PIN to 6 to 12 digits");
  const emergencyNumber = env.EMERGENCY_NUMBER ?? "";
  if (!/^\d{0,6}$/.test(emergencyNumber)) throw new Error("EMERGENCY_NUMBER must be digits only");
  return {
    production,
    port: wholeNumber(env, "PORT", production ? 8080 : 5199, 1, 65535),
    livekit,
    pin,
    visitorHeader: env.TRUST_PROXY === "1" ? "x-forwarded-for" : env.TRUST_PROXY === "fly" ? "fly-client-ip" : null,
    maxSessionMinutes: wholeNumber(env, "MAX_SESSION_MINUTES", 20, 1, 120),
    maxSessionsPerDay: wholeNumber(env, "MAX_SESSIONS_PER_DAY", 30, 1, 1000),
    childAge: wholeNumber(env, "CHILD_AGE", 5, 3, 12),
    emergencyNumber,
    replyModel: env.REPLY_MODEL || "gpt-realtime-2.1",
    reviewModel: env.REVIEW_MODEL || "gpt-6-luna",
  };
}
