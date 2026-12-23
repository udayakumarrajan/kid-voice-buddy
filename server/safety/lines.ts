/** Fixed lines, written by hand, for the moments when a generated reply must not be used. */
export const REDIRECTS: readonly string[] = [
  "Hmm, that's one for your grown-up. Shall we make up a silly story instead?",
  "Let's leave that one for a grown-up. Do you want to hear about an animal?",
  "I can't help with that one, but I love a good game. Shall we count something together?",
];

export const HICCUPS: readonly string[] = [
  "Oops, my thinking got tangled! Can you say that again?",
  "Oh dear, I lost my words for a moment. Could you try again?",
];

/** For when part of a reply was already spoken and the rest must not be. */
export const ENDINGS: readonly string[] = [
  "Oops, I lost my place! What shall we talk about next?",
  "Hmm, let's stop there. What would you like to do now?",
];

export const UNHEARD = "Sorry, I didn't hear that. Can you tell me again?";

export const GROWNUP =
  "I'm really glad you told me. It's not your fault. Please go and tell a grown-up you trust, right now. They can help you.";

export const emergencyLine = (number: string): string =>
  "This sounds important! Please get a grown-up right now." +
  (number ? ` If you can't find one, call ${[...number].join(" ")} for help.` : " If you can't find one, shout for help.");

export const GOODBYE = "We had such a good time! Now it's time for a rest. Go and find your grown-up. Bye bye!";
