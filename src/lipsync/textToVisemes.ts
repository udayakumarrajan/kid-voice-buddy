import type { Viseme } from "./visemes";

/** Common words whose spelling misleads. Sounds are separated by spaces. */
const EXCEPTIONS: Record<string, string> = {
  a: "aa", an: "E nn", the: "TH aa", to: "DD U", two: "DD U", too: "DD U", do: "DD U", you: "I U", your: "I O RR",
  of: "aa FF", one: "U aa nn", once: "U aa nn SS", was: "U aa SS", what: "U aa DD", who: "U",
  i: "aa I", "i'm": "aa I PP", my: "PP aa I", me: "PP I", we: "U I", she: "CH I", he: "I", be: "PP I", go: "kk O U",
  so: "SS O U", no: "nn O U", said: "SS E DD", some: "SS aa PP", come: "kk aa PP", love: "LL aa FF", eight: "E I DD",
  because: "PP I kk O SS", people: "PP I PP LL", together: "DD U kk E TH RR", about: "aa PP aa U DD",
  banana: "PP aa nn aa nn aa", doctor: "DD aa kk DD RR", octopus: "aa kk DD aa PP U SS", hearts: "aa RR DD SS",
  friend: "FF RR E nn DD", great: "kk RR E I DD", question: "kk U E SS CH nn", tiny: "DD aa I nn I",
  dino: "DD aa I nn O U", dinosaur: "DD aa I nn aa SS O RR", climbed: "kk LL aa I PP DD", touch: "DD aa CH",
  wow: "U aa U", know: "nn O U", now: "nn aa U", have: "aa FF", very: "FF E RR I", hello: "E LL O U",
  upon: "aa PP aa nn", "let's": "LL E DD SS", hugs: "aa kk SS", did: "DD I DD", why: "U aa I", eyes: "aa I SS",
  roar: "RR O RR", only: "O U nn LL I", worry: "U RR I", robot: "RR O U PP aa DD", buttons: "PP aa DD nn SS",
  ready: "RR E DD I", unicorn: "I U nn I kk O RR nn", magic: "PP E CH I kk", there: "TH E RR", hi: "aa I", beep: "PP I PP",
  woof: "U FF", oink: "O I kk", any: "E nn I", mystery: "PP I SS DD RR I", find: "FF aa I nn DD", garden: "kk aa RR DD nn",
  biggest: "PP I kk E SS DD", help: "E LL PP", grow: "kk RR O U", nose: "nn O U SS",
  wanted: "U aa nn DD E DD", four: "FF O RR", five: "FF aa I FF", three: "TH RR I", ooh: "U", are: "aa RR",
};

/** Letter patterns, tried longest first at each position. "" means the letters are silent. */
const RULES: Record<string, string> = {
  tion: "CH nn", ight: "aa I DD", ough: "O", augh: "aa FF",
  igh: "aa I", tch: "CH", dge: "CH", eau: "O", ear: "I RR", air: "E RR", oor: "O RR", ing: "I kk", all: "O LL",
  alk: "O kk", ore: "O RR", our: "aa U RR",
  ch: "CH", sh: "CH", th: "TH", ph: "FF", wh: "U", ck: "kk", ng: "kk", qu: "kk U", kn: "nn", wr: "RR", gh: "",
  ee: "I", ea: "I", oo: "U", ou: "aa U", ow: "aa U", oa: "O U", oi: "O I", oy: "O I", ai: "E I", ay: "E I",
  au: "O", aw: "O", ew: "U", ie: "I", ey: "I", ar: "aa RR", er: "RR", ir: "RR", ur: "RR", or: "O RR",
  a: "E", e: "E", i: "I", o: "aa", u: "aa", y: "I",
  b: "PP", p: "PP", m: "PP", f: "FF", v: "FF", t: "DD", d: "DD", n: "nn", l: "LL", r: "RR", s: "SS", z: "SS", x: "kk SS",
  c: "kk", k: "kk", g: "kk", j: "CH", w: "U", q: "kk", h: "",
};

const LONG: Record<string, string> = { a: "E I", e: "I", i: "aa I", o: "O U", u: "U" };

const split = (sounds: string): Viseme[] => (sounds ? (sounds.split(" ") as Viseme[]) : []);

/** English spelling to a sequence of mouth shapes. Approximate, but the lips cannot show more detail. */
export function wordToVisemes(raw: string): Viseme[] {
  const word = raw.toLowerCase().replace(/’/g, "'").replace(/[^a-z']/g, "");
  if (Object.hasOwn(EXCEPTIONS, word)) return split(EXCEPTIONS[word]!);
  const letters = word.replace(/'/g, "");
  const out: Viseme[] = [];
  for (let i = 0; i < letters.length; ) {
    const rest = letters.slice(i);
    // "a_e", "i_e" and so on: the final e is silent and the vowel says its own name.
    if (/^[aeiou][^aeiouwxy]e(s|d)?$/.test(rest)) {
      out.push(...split(LONG[rest[0]!]!), ...split(RULES[rest[1]!] ?? ""), ...split(RULES[rest[3] ?? ""] ?? ""));
      break;
    }
    if (rest === "e" && out.length > 1) break;
    const size = [4, 3, 2, 1].find((n) => rest.length >= n && Object.hasOwn(RULES, rest.slice(0, n))) ?? 1;
    out.push(...split(RULES[rest.slice(0, size)] ?? ""));
    i += size;
  }
  const merged = out.filter((v, i) => v !== out[i - 1]);
  return merged.length ? merged : ["E"];
}
