import type { Mood } from "../../src/voice/mood.ts";

export interface Voice {
  /** Browse Inworld's or Cartesia's voice library and swap the id to change how a character sounds. */
  maker: "inworld" | "cartesia";
  id: string;
  speed: number;
}

/** Each voice's own way of naming a feeling. Inworld takes plain directions; Cartesia has a fixed list. */
const DELIVERY: Record<Voice["maker"], Record<Mood, string>> = {
  inworld: {
    happy: "warm and cheerful", excited: "bright, full of excitement", silly: "playful and giggly", curious: "curious, full of wonder",
    surprised: "amazed, wide-eyed", calm: "soft and calm", caring: "gentle and caring",
  },
  cartesia: {
    happy: "happy", excited: "excited", silly: "joking/comedic", curious: "curious", surprised: "amazed", calm: "calm", caring: "sympathetic",
  },
};

const LAUGH = '<expr type="sound" label="laugh"/>';

/** Adds the marks that tell the voice how to say something. They are never read aloud or shown. */
export const withFeeling = (text: string, mood: Mood, { maker }: Voice): string =>
  `<expr type="expression" label="${DELIVERY[maker][mood]}"/> ${text}`;

/**
 * Laughs at the end of something silly, so never before the punchline. When a question comes last,
 * the laugh goes before it. Voices that cannot laugh leave it out.
 */
export function withLaugh(text: string, mood: Mood, { maker }: Voice): string {
  if (mood !== "silly" || maker !== "inworld") return text;
  const question = /(?<=[.!?]["'”’]?)\s+[^.!?]+\?$/.exec(text);
  // In "Why did ...? Because ...!" the question is not last, so the laugh still follows the punchline.
  return question ? `${text.slice(0, question.index)} ${LAUGH}${question[0]}` : `${text} ${LAUGH}`;
}

export const withoutMarks = (text: string): string => text.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
