import { expect, it } from "vitest";
import { withFeeling, withLaugh, withoutMarks, type Voice } from "./expression.ts";

const pixie: Voice = { maker: "inworld", id: "Pixie", speed: 1 };
const LAUGH = '<expr type="sound" label="laugh"/>';

it("laughs after the punchline, and before a closing question", () => {
  expect(withLaugh("Why did it hop? Because it could!", "silly", pixie)).toBe(`Why did it hop? Because it could! ${LAUGH}`);
  expect(withLaugh("It was a dino snore! Want another?", "silly", pixie)).toBe(`It was a dino snore! ${LAUGH} Want another?`);
});
it("never laughs at anything else, or with a voice that cannot", () => {
  for (const mood of ["caring", "calm", "happy", "excited"] as const) expect(withLaugh("Oh dear.", mood, pixie)).toBe("Oh dear.");
  expect(withLaugh("Ha!", "silly", { ...pixie, maker: "cartesia" })).toBe("Ha!");
});
it("takes every mark out again", () => {
  expect(withoutMarks(withFeeling(withLaugh("Boing!", "silly", pixie), "silly", pixie))).toBe("Boing!");
});
