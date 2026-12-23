import { createInterface } from "node:readline";
import type { Readable } from "node:stream";

/** LiveKit marks anything a person said with this prefix. */
const PRIVATE = "lk.pii";

/** Removes a person's words from one line of the agent's log. */
export function withoutSpeech(line: string): string {
  if (!line.includes(PRIVATE)) return line;
  try {
    return JSON.stringify(JSON.parse(line, (key, value: unknown) => (key.startsWith(PRIVATE) ? undefined : value)));
  } catch {
    return '{"event":"log_line_removed"}';
  }
}

export function printWithoutSpeech(stream: Readable): void {
  createInterface({ input: stream }).on("line", (line) => console.log(withoutSpeech(line)));
}
