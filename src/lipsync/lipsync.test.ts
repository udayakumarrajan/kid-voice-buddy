import { describe, expect, it } from "vitest";
import voices from "../mock/replies.json";
import { shapeFromAudio } from "./audioFeatures";
import { wordToVisemes } from "./textToVisemes";
import { buildCues, shapeAt, wordIndexAt } from "./timeline";

const replies = Object.entries(voices).flatMap(([who, lines]) => lines.map((l) => ({ ...l, id: `${who}/${l.id}` })));

describe("wordToVisemes", () => {
  it("closes the lips for m, b and p", () => {
    for (const w of ["moon", "banana", "Pip.", "I'm", "time,"]) expect(wordToVisemes(w)).toContain("PP");
  });
  it("tucks the lip for f and v", () => {
    for (const w of ["five", "friend!", "very", "love"]) expect(wordToVisemes(w)).toContain("FF");
  });
  it("handles silent e and vowel pairs", () => {
    expect(wordToVisemes("time")).toEqual(["DD", "aa", "I", "PP"]);
    expect(wordToVisemes("moon")).toEqual(["PP", "U", "nn"]);
  });
  it("always returns a shape, even for unknown text", () => {
    for (const w of ["", "42", "constructor", "ñ"]) expect(wordToVisemes(w).every(Boolean)).toBe(true);
  });
});

describe("timeline for every mock line", () => {
  for (const reply of replies) {
    it(reply.id, () => {
      const cues = buildCues(reply.words);
      cues.forEach((c, i) => {
        expect(c.end).toBeGreaterThan(c.start);
        if (i) expect(c.start).toBeGreaterThanOrEqual(cues[i - 1]!.end - 1e-6);
      });
      expect(cues.at(-1)!.end).toBeLessThanOrEqual(reply.duration);
      for (const c of cues.filter((c) => c.viseme === "PP")) {
        expect(shapeAt(cues, (c.start + c.end) / 2).open).toBeLessThan(0.05);
      }
      // Every word of the line has a timing, so none is missing from the caption or the lips.
      expect(reply.words.map((w) => w.text).join(" ")).toBe(reply.text);
      reply.words.forEach((w, i) => expect(wordIndexAt(reply.words, w.start + 0.001)).toBe(i));
    });
  }
  it("rests after the last word", () => {
    const cues = buildCues(replies[0]!.words);
    expect(shapeAt(cues, 999).open).toBe(0);
  });
});

describe("shapeFromAudio", () => {
  it("is closed in silence, open for loud vowels and narrow for hiss", () => {
    expect(shapeFromAudio({ level: 0, hiss: 0, bright: 0.5 }).open).toBe(0);
    expect(shapeFromAudio({ level: 1, hiss: 0, bright: 0.4 }).open).toBeGreaterThan(0.9);
    expect(shapeFromAudio({ level: 0.5, hiss: 0.8, bright: 0.5 }).open).toBeLessThan(0.3);
  });
});
