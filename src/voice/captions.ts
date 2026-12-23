import type { Room } from "livekit-client";

export interface CaptionWord {
  text: string;
}

/** Marks such as `<expr .../>` steer the voice, and are not words. The last one may still be arriving. */
const toWords = (text: string): CaptionWord[] => text.replace(/<[^>]*(?:>|$)/g, " ").split(/\s+/).filter(Boolean).map((word) => ({ text: word }));

/** Passes on the character's words as they are spoken. */
export function followCaptions(room: Room, onWords: (words: CaptionWord[]) => void): void {
  let latest = 0;
  room.registerTextStreamHandler("lk.transcription", async (reader, { identity }) => {
    // The child's own words come through here too. They are not shown or kept.
    if (identity === room.localParticipant.identity) return;
    const segment = ++latest;
    let text = "";
    for await (const piece of reader) {
      text += piece;
      if (segment !== latest) return;
      onWords(toWords(text));
    }
  });
}
