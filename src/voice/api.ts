export interface Status {
  live: boolean;
  signedIn: boolean;
}

const post = (path: string, body: unknown) =>
  fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** `null` when there is no server, as with a plain static copy of the app. */
export async function getStatus(): Promise<Status | null> {
  try {
    const response = await fetch("/api/status");
    return response.ok ? ((await response.json()) as Status) : null;
  } catch {
    return null;
  }
}

export async function signIn(pin: string): Promise<"ok" | "wrong" | "wait" | "error"> {
  try {
    const { status } = await post("/api/sign-in", { pin });
    return status === 200 ? "ok" : status === 401 ? "wrong" : status === 429 ? "wait" : "error";
  } catch {
    return "error";
  }
}

export class SessionError extends Error {
  readonly problem: "sign_in" | "daily_limit" | "connection";
  constructor(problem: SessionError["problem"]) {
    super(problem);
    this.problem = problem;
  }
}

export async function openSession(): Promise<{ url: string; token: string }> {
  const response = await post("/api/session", {}).catch(() => null);
  if (response?.ok) return (await response.json()) as { url: string; token: string };
  throw new SessionError(response?.status === 401 ? "sign_in" : response?.status === 429 ? "daily_limit" : "connection");
}
