/** How a reply feels. The checker picks one, then the voice and the face both follow it. */
export const MOODS = ["happy", "excited", "silly", "curious", "surprised", "calm", "caring"] as const;
export type Mood = (typeof MOODS)[number];

export const isMood = (value: unknown): value is Mood => MOODS.includes(value as Mood);
