import type { Problem, VoiceState } from "../voice/types";

interface Word {
  text: string;
}

const PROBLEMS: Record<Problem, string> = {
  microphone: "I can't hear you! Ask a grown-up to turn on the microphone.",
  connection: "I can't wake up right now. Ask a grown-up to check the internet.",
  daily_limit: "I've talked so much today! Let's play again tomorrow.",
  sign_in: "Ask a grown-up to open the app again and enter the PIN.",
};

interface Props {
  state: VoiceState;
  words: readonly Word[];
  current: number;
  problem: Problem | null;
}

/** Splits a reply into sentences so only a readable amount shows at once. */
function sentenceAround(words: readonly Word[], current: number): [number, number] {
  const ends = (w: Word | undefined) => /[.!?]$/.test(w?.text ?? "");
  let from = Math.max(0, current);
  while (from > 0 && !ends(words[from - 1])) from--;
  let to = Math.max(0, current);
  while (to < words.length - 1 && !ends(words[to])) to++;
  return [from, to + 1];
}

export function Caption({ state, words, current, problem }: Props) {
  if (problem && state === "idle") return <p className="caption" role="alert">{PROBLEMS[problem]}</p>;
  if (state === "idle") return <p className="caption">Tap the microphone so I can hear you.</p>;
  if (state === "listening") return <p className="caption">I'm listening…</p>;
  if (state === "thinking") return <p className="caption" aria-label="Thinking"><i /><i /><i /></p>;
  if (state !== "speaking" || !words.length) return null;
  const [from, to] = sentenceAround(words, current);
  return (
    <p className="caption">
      {words.slice(from, to).map((w, i) => (
        <span key={from + i} className={from + i === current ? "now" : from + i < current ? "said" : ""}>{w.text} </span>
      ))}
    </p>
  );
}
