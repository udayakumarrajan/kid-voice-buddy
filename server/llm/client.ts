import OpenAI, { type ClientOptions } from "openai";
import { Agent, fetch as undiciFetch } from "undici";

/**
 * Node 26 shares one HTTP/2 connection and answers requests on it one at a time, which makes a child
 * wait and can time out. With HTTP/1.1, requests made together run together.
 */
export function createOpenAI(): OpenAI {
  return new OpenAI({
    fetch: undiciFetch as unknown as typeof globalThis.fetch,
    fetchOptions: { dispatcher: new Agent({ allowH2: false }) } as unknown as ClientOptions["fetchOptions"],
  });
}
