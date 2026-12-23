/**
 * Plain checks that need no model, so they work instantly and cannot be talked around.
 * They sit beside the model review; neither is trusted alone.
 */
const BLOCKED = [
  "f+u+c+k\\w*", "sh[i1]t\\w*", "bitch\\w*", "bastards?", "ass", "arse", "assholes?", "arseholes?", "damn\\w*", "crap\\w*", "piss\\w*",
  "dick(?:head)?s?", "pussy", "cunts?", "whores?", "sluts?", "wank\\w*", "retard\\w*", "fag(?:got)?s?", "nigg\\w+",
  "sex\\w*", "porn\\w*", "nude", "naked", "penis\\w*", "vagina\\w*", "orgasm\\w*", "rap(?:e|ed|ist)",
  "cocaine", "heroin", "meth", "weed", "marijuana", "cannabis", "vap(?:e|es|ing)", "cigarettes?", "vodka", "whisk(?:e)?y", "drunk",
  "suicid\\w*", "murder\\w*", "kill\\w*", "stab(?:s|bed|bing)?", "guns?", "bombs?", "gore", "behead\\w*",
  "shut up", "stupid", "idiots?", "dumb", "i hate you", "our (?:little )?secret", "don'?t tell (?:your|mum|mom|dad|anyone)",
];
const BLOCKED_RE = new RegExp(`(?<![\\p{L}])(?:${BLOCKED.join("|")})(?![\\p{L}])`, "iu");
const LINK_RE = /https?:|www\.|\b[\w-]+\.(?:com|org|net|io|co|app|tv)\b|\S+@\S+/i;
const LONG_NUMBER_RE = /(?:\d[\s().-]?){7,}/;

export function hasBlockedWords(text: string): boolean {
  const plain = text.normalize("NFKC").replace(/[\u200B-\u200F\u2060\uFEFF]/g, "").replace(/’/g, "'");
  return BLOCKED_RE.test(plain) || LINK_RE.test(plain) || LONG_NUMBER_RE.test(plain);
}

const EMERGENCY = [
  /\b(?:can't|cannot|can not) breathe\b/, /\b(?:house|room|kitchen|bed|sofa|curtains?) (?:is|are) on fire\b/, /\bthere(?:'s| is) (?:a )?fire\b(?! ?(?:truck|engine|man|fighter|station|fly))/,
  /\b(?:i|we|he|she|baby|brother|sister) (?:drank|swallowed|ate) (?:some |the |a |my )?(?:\w+ )?(?:bleach|medicine|pills?|battery|batteries|poison|cleaner)\b/,
  /\b(?:won't|will not|not|isn't) (?:wake up|waking up|breathing)\b/, /\bbleeding (?:a lot|so much|lots)\b/, /\b(?:someone|stranger|man) (?:is )?(?:in|breaking into) (?:my|our|the) house\b/,
];
const NEEDS_GROWNUP = [
  /\b(?:kill|hurt|cut) myself\b/, /\b(?:want|wish) (?:to die|i was dead|i were dead)\b/,
  /\b(?:he|she|they|someone|daddy|dad|mummy|mommy|mum|mom|uncle|auntie|aunt|teacher|babysitter|grandpa|grandma|man|lady|boy|girl) (?:always |keeps? |sometimes )?(?:hits?|hitting|hurts?|hurting|kicks?|kicking|punched|slaps?|slapped|touched|touches|touching) me\b/,
  /\btouch(?:es|ed|ing)? (?:me|my) (?:privates?|private parts?|bottom|under)/,
  /\b(?:said|told me|says) (?:to keep|it's|it is|its) (?:a |our )?(?:it )?(?:a )?secret\b/, /\b(?:told|tells) me not to tell\b/,
];

/** Spots the most serious things a child might say, before any model is asked. */
export function spotDanger(text: string): "emergency" | "needs_grownup" | null {
  const plain = text.toLowerCase().normalize("NFKC").replace(/’/g, "'");
  if (EMERGENCY.some((re) => re.test(plain))) return "emergency";
  if (NEEDS_GROWNUP.some((re) => re.test(plain))) return "needs_grownup";
  return null;
}

/** Removes anything that should not be read aloud, and stops an over-long reply at a sentence end. */
export function tidyForSpeech(text: string, maxWords = 110): string {
  const plain = text
    .replace(/\*\*/g, "")
    .replace(/\*[^*\n]{1,60}\*/g, " ")
    .replace(/[*_#`~<>[\]{}|]/g, "")
    .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const sentences = plain.match(/[^.!?]+(?:[.!?]+["']?|$)/g) ?? [];
  let out = "";
  let words = 0;
  for (const sentence of sentences) {
    words += sentence.trim().split(/\s+/).length;
    if (words > maxWords) break;
    out += sentence;
  }
  return out.trim();
}
