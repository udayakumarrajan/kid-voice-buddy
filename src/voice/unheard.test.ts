import { expect, it, vi } from "vitest";
import { UnheardWatch } from "./unheard";

vi.stubGlobal("window", globalThis);

it("asks once when talking gets no answer, and again only after a real answer", () => {
  const ask = vi.fn();
  const watch = new UnheardWatch(() => true, () => false, ask);
  const run = (talkTicks: number, quietTicks: number) => {
    for (let i = 0; i < talkTicks; i++) watch.tick(true, true);
    for (let i = 0; i < quietTicks; i++) watch.tick(true, false);
  };
  run(3, 100);
  watch.tick(false, false);
  expect(ask).toHaveBeenCalledTimes(0);
  run(10, 60);
  expect(ask).toHaveBeenCalledTimes(0);
  run(0, 20);
  expect(ask).toHaveBeenCalledTimes(1);
  run(10, 100);
  expect(ask).toHaveBeenCalledTimes(1);
  watch.answered();
  run(10, 100);
  expect(ask).toHaveBeenCalledTimes(2);
  watch.close();
});
