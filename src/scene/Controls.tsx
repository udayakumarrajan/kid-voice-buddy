import { useEffect, useRef } from "react";
import type { VoiceState } from "../voice/types";
import { MicIcon, MutedIcon, StopIcon } from "./icons";

interface Props {
  name: string;
  state: VoiceState;
  /** How loud the child is, 0 to 1. */
  childLevel(): number;
  onTalk(): void;
}

const LABELS: Record<VoiceState, (name: string) => string> = {
  idle: () => "Microphone is off. Turn it on",
  listening: () => "Microphone is on. Turn it off",
  thinking: (name) => `Stop ${name}`,
  speaking: (name) => `Stop ${name}`,
};

/** One button. It shows that the character can hear, and moves with the child's voice. */
export function Controls({ name, state, childLevel, onTalk }: Props) {
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (state !== "listening") return;
    let level = 0;
    let id = requestAnimationFrame(function tick() {
      const next = childLevel();
      // Rises at once and falls gently, like the voice it follows.
      level = Math.max(next, level * 0.88);
      button.current?.style.setProperty("--level", level.toFixed(3));
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [state, childLevel]);

  return (
    <button ref={button} type="button" className="talk" data-state={state} onClick={onTalk} aria-label={LABELS[state](name)}>
      {state === "listening" && <span className="voice-bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>}
      {state === "listening" ? <MicIcon /> : state === "idle" ? <MutedIcon /> : <StopIcon />}
    </button>
  );
}
