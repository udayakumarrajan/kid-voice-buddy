import { randomUUID } from "node:crypto";
import { WebSocket } from "undici";
import { Declined, type WriteReply } from "../safety/responder.ts";
import { toMessages } from "./messages.ts";

const ANSWER_WITHIN_MS = 12_000;

interface ServerEvent {
  type: string;
  response_id?: string;
  delta?: string;
  response?: { id: string; status?: string; status_details?: { reason?: string } | null; metadata?: { key?: string } | null };
  error?: { code?: string | null; event_id?: string | null };
}

interface Waiting {
  id?: string;
  push(text: string): void;
  finish(error?: Error): void;
}

const named = (name: string) => Object.assign(new Error(name), { name });

/** One open line to OpenAI Realtime, kept for the whole chat so that no reply waits for a connection. */
export class RealtimeLink {
  private opening: Promise<WebSocket> | null = null;
  private socket: WebSocket | null = null;
  private readonly waiting = new Map<string, Waiting>();
  private closed = false;

  private readonly url: string;
  private readonly headers: Record<string, string>;

  constructor(url: string, headers: Record<string, string>) {
    this.url = url;
    this.headers = headers;
  }

  static toOpenAI(model: string, chatId: string): RealtimeLink {
    return new RealtimeLink(`wss://api.openai.com/v1/realtime?model=${encodeURIComponent(model)}`, {
      authorization: `Bearer ${process.env.OPENAI_API_KEY ?? ""}`, "openai-safety-identifier": chatId,
    });
  }

  open(): Promise<WebSocket> {
    if (this.closed) return Promise.reject(named("LinkClosed"));
    this.opening ??= new Promise<WebSocket>((resolve, reject) => {
      const socket = new WebSocket(this.url, { headers: this.headers });
      const lost = () => {
        reject(named("LinkLost"));
        if (this.opening && (this.socket === socket || !this.socket)) this.socket = this.opening = null;
        for (const one of [...this.waiting.values()]) one.finish(named("LinkLost"));
      };
      const timer = setTimeout(() => { socket.close(); lost(); }, 5_000);
      socket.addEventListener("open", () => {
        clearTimeout(timer);
        this.socket = socket;
        resolve(socket);
      });
      socket.addEventListener("message", ({ data }) => this.receive(JSON.parse(String(data)) as ServerEvent));
      socket.addEventListener("error", () => { clearTimeout(timer); lost(); });
      socket.addEventListener("close", () => { clearTimeout(timer); lost(); });
    });
    return this.opening;
  }

  close(): void {
    this.closed = true;
    this.socket?.close();
  }

  /** Asks for one written reply. The whole chat is sent each time, so nothing is kept in the session. */
  async *write(response: object, signal?: AbortSignal): AsyncGenerator<string> {
    const socket = await this.open();
    signal?.throwIfAborted();
    const key = randomUUID();
    const ready: string[] = [];
    let done = false;
    let failure: Error | undefined;
    let wake = () => {};
    const waiting: Waiting = {
      push: (text) => { ready.push(text); wake(); },
      finish: (error) => { done = true; failure ??= error; wake(); },
    };
    this.waiting.set(key, waiting);
    const abort = () => waiting.finish(named("AbortError"));
    signal?.addEventListener("abort", abort, { once: true });
    const timer = setTimeout(() => waiting.finish(named("TimeoutError")), ANSWER_WITHIN_MS);
    let complete = false;
    try {
      socket.send(JSON.stringify({
        type: "response.create", event_id: key,
        response: { ...response, conversation: "none", output_modalities: ["text"], metadata: { key } },
      }));
      while (true) {
        if (failure) throw failure;
        const text = ready.shift();
        if (text !== undefined) { yield text; continue; }
        if (done) { complete = true; return; }
        await new Promise<void>((resolve) => { wake = resolve; });
      }
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      this.waiting.delete(key);
      if (!complete && waiting.id && socket.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({ type: "response.cancel", response_id: waiting.id }));
      }
    }
  }

  private receive(event: ServerEvent): void {
    if (event.type === "error") {
      this.waiting.get(event.error?.event_id ?? "")?.finish(named("RealtimeError"));
    } else if (event.type === "response.created") {
      const one = this.waiting.get(event.response?.metadata?.key ?? "");
      if (one) one.id = event.response!.id;
    } else if (event.type === "response.output_text.delta") {
      this.find(event.response_id)?.push(event.delta ?? "");
    } else if (event.type === "response.done") {
      const { status, status_details } = event.response!;
      const filtered = status_details?.reason === "content_filter";
      this.find(event.response!.id)?.finish(status === "completed" ? undefined : filtered ? new Declined() : named("IncompleteReply"));
    }
  }

  private find(id: string | undefined): Waiting | undefined {
    return id === undefined ? undefined : [...this.waiting.values()].find((one) => one.id === id);
  }
}

export function createRealtimeWriter(link: RealtimeLink, instructions: string): WriteReply {
  return (turns, signal) => link.write({
    instructions,
    max_output_tokens: 1200,
    input: toMessages(turns).map(({ role, content }) => ({
      type: "message", role, content: [{ type: role === "user" ? "input_text" : "output_text", text: content }],
    })),
  }, signal);
}
