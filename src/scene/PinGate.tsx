import { useState, type FormEvent } from "react";
import { signIn } from "../voice/api";

const MESSAGES = {
  wrong: "That PIN is not right. Please try again.",
  wait: "Too many tries. Please wait 15 minutes.",
  error: "Could not reach the server. Check the connection and try again.",
} as const;

/** Shown once per device. A grown-up enters the family PIN, so strangers cannot use the app. */
export function PinGate({ onDone }: { onDone(): void }) {
  const [pin, setPin] = useState("");
  const [problem, setProblem] = useState<keyof typeof MESSAGES | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const result = await signIn(pin);
    setBusy(false);
    if (result === "ok") return onDone();
    setPin("");
    setProblem(result);
  };

  return (
    <form className="pin-gate" onSubmit={submit}>
      <h1>For grown-ups</h1>
      <label htmlFor="pin">Enter the family PIN to set up this device.</label>
      <input id="pin" type="password" inputMode="numeric" autoComplete="off" maxLength={12} autoFocus value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} aria-describedby="pin-problem" />
      <p id="pin-problem" role="alert">{problem && MESSAGES[problem]}</p>
      <button type="submit" disabled={busy || pin.length < 6}>Start</button>
      <small>You will be talking to a computer character. The microphone stays on while the character is awake, and turns off when it falls asleep or you leave the app. What your child says is sent to the voice and AI services that make it work. This app does not save it.</small>
    </form>
  );
}
