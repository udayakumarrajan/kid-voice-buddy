import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { Character } from "./character/Character";
import { CHARACTERS, type CharacterId } from "./character/art";
import type { RigInput } from "./character/rig";
import { LipSync } from "./lipsync/LipSync";
import { Caption } from "./scene/Caption";
import { Controls } from "./scene/Controls";
import { FriendsButton, FriendsPicker } from "./scene/Friends";
import { Meadow } from "./scene/Meadow";
import { PinGate } from "./scene/PinGate";
import { getStatus } from "./voice/api";
import { LiveVoiceSession } from "./voice/liveSession";
import { MockVoiceSession } from "./voice/mockSession";
import type { Problem, VoiceEvents, VoiceSession, VoiceState } from "./voice/types";

const SAVED = "buddy-character";

function savedCharacter(): CharacterId {
  const id = localStorage.getItem(SAVED);
  return id && Object.hasOwn(CHARACTERS, id) ? (id as CharacterId) : "maya";
}

const seconds = () => performance.now() / 1000;

export function App() {
  const [state, setState] = useState<VoiceState>("idle");
  const [character, setCharacter] = useState<CharacterId>(savedCharacter);
  const [picking, setPicking] = useState(false);
  const [awake, setAwake] = useState(false);
  const [words, setWords] = useState<readonly { text: string }[]>([]);
  const [current, setCurrent] = useState(-1);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [mode, setMode] = useState<"loading" | "pin" | "live" | "mock">("loading");
  const session = useRef<VoiceSession | null>(null);

  const rig = useMemo<RigInput>(() => ({
    lips: new LipSync(), state: "idle", mood: "happy", asleep: true, look: { x: 0, y: 0, at: -99 },
    pokedAt: -99, pettedAt: -99, onWord: setCurrent, childLevel: () => session.current?.childLevel() ?? 0,
    calmMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  }), []);

  const checkStatus = useCallback(async () => {
    const status = await getStatus();
    setMode(!status?.live ? "mock" : status.signedIn ? "live" : "pin");
  }, []);
  useEffect(() => void checkStatus(), [checkStatus]);

  useEffect(() => {
    if (mode !== "live" && mode !== "mock") return;
    // Add ?lips=audio to the address to try lip-sync without word timings.
    const audioOnly = new URLSearchParams(window.location.search).get("lips") === "audio";
    const events: VoiceEvents = {
      onState: (next) => {
        rig.state = next;
        setState(next);
        if (next === "listening") setProblem(null);
      },
      onSpeechStart: (speech) => {
        if (speech.mood) rig.mood = speech.mood;
        rig.lips.start(speech);
        setCurrent(-1);
        setWords(speech.words ?? []);
      },
      onSpeechEnd: () => rig.lips.stop(),
      onMood: (mood) => { rig.mood = mood; },
      onWords: (spoken) => { setWords(spoken); setCurrent(spoken.length - 1); },
      onAsleep: () => { rig.asleep = true; setAwake(false); },
      onProblem: setProblem,
    };
    const voice: VoiceSession = mode === "live"
      ? new LiveVoiceSession(savedCharacter(), events)
      : new MockVoiceSession(savedCharacter(), events, { audioOnly });
    session.current = voice;
    return () => voice.close();
  }, [rig, mode]);

  const wake = () => {
    setProblem(null);
    rig.asleep = false;
    rig.pokedAt = seconds();
    setAwake(true);
    session.current?.wake();
  };

  const pick = (id: CharacterId) => {
    setPicking(false);
    if (id === character && awake) return;
    localStorage.setItem(SAVED, id);
    session.current?.setCharacter(id);
    setCharacter(id);
    // The new friend wakes up and says hello.
    wake();
  };

  const openPicker = () => {
    session.current?.interrupt();
    setPicking(true);
  };

  const talk = () => {
    if (state === "thinking" || state === "speaking") return session.current?.interrupt();
    session.current?.toggleMicrophone();
  };

  const poke = () => {
    if (!awake) return wake();
    rig.pokedAt = seconds();
    // A tickle never cuts off a reply that is already under way.
    if (state === "idle" || state === "listening") session.current?.tickle();
  };

  const pet = useCallback(() => { if (!rig.asleep) rig.pettedAt = seconds(); }, [rig]);

  const look = (e: PointerEvent) => {
    rig.look = {
      x: (e.clientX / window.innerWidth) * 2 - 1, y: (e.clientY / window.innerHeight) * 2 - 1, at: seconds(),
    };
  };

  const art = CHARACTERS[character];
  if (mode === "loading" || mode === "pin") {
    return <main className="stage"><Meadow />{mode === "pin" && <PinGate onDone={() => void checkStatus()} />}</main>;
  }
  return (
    <main className="stage" data-state={state} onPointerDown={look} onPointerMove={look}>
      <Meadow />
      <div className="caption-area">{(awake || problem) && <Caption state={state} words={words} current={current} problem={problem} />}</div>
      <Character key={character} art={art} input={rig} onPoke={poke} onPet={pet} />
      {awake
        ? <Controls name={art.name} state={state} childLevel={rig.childLevel} onTalk={talk} />
        : <button type="button" className="wake" onClick={wake}>Wake up {art.name}</button>}
      <FriendsButton art={art} onClick={openPicker} />
      {picking && <FriendsPicker current={character} onPick={pick} onClose={() => setPicking(false)} />}
    </main>
  );
}
