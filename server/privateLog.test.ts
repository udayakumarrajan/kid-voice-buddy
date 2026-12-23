import { expect, it } from "vitest";
import { withoutSpeech } from "./privateLog.ts";

it("keeps what a child said out of the logs", () => {
  expect(withoutSpeech('{"msg":"skipping","lk.pii.user_input":"my name is"}')).toBe('{"msg":"skipping"}');
  expect(withoutSpeech('{"a":{"lk.pii.x":"my name is"}}')).toBe('{"a":{}}');
  expect(withoutSpeech("lk.pii.user_input: my name is")).not.toContain("my name");
  expect(withoutSpeech('{"event":"reply"}')).toBe('{"event":"reply"}');
});
