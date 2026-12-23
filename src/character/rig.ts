import type { LipSync } from "../lipsync/LipSync";
import type { Mood } from "../voice/mood";
import type { VoiceState } from "../voice/types";
import { FACES, type Face } from "./faces";
import { mouthPaths } from "./mouthPaths";

/** Live values the rig reads every frame. Kept outside React so animation never waits for a render. */
export interface RigInput {
  lips: LipSync;
  state: VoiceState;
  mood: Mood;
  asleep: boolean;
  /** Where the child is pointing, -1 to 1 from the middle of the screen. */
  look: { x: number; y: number; at: number };
  /** Times of the last poke and pet, in seconds. */
  pokedAt: number;
  pettedAt: number;
  calmMotion: boolean;
  onWord(index: number): void;
  /** How loud the child is, 0 to 1, while the character listens. */
  childLevel(): number;
}

const ease = (from: number, to: number, dt: number, tau: number) => from + (to - from) * (1 - Math.exp(-dt / tau));

export class CharacterRig {
  private readonly parts = new Map<string, SVGElement>();
  private now = { lookX: 0, lookY: 0, ear: 0, arm: 0, armRight: 0, smile: 0.6, tilt: 0, shut: 1, brow: 0, energy: 0, child: 0, attend: 0, slow: 0, beat: 0 };
  /** The face now, which slides towards the face for the current feeling. */
  private readonly face: Face = { ...FACES.happy };
  /** Which way the body swings on the next spoken beat: 1 or -1. */
  private side = 1;
  private blinkAt = 2;
  private word = -1;

  constructor(root: SVGSVGElement, private readonly input: RigInput) {
    root.querySelectorAll<SVGElement>("[data-part]").forEach((el) => this.parts.set(el.dataset.part!, el));
  }

  update(t: number, dt: number): void {
    const { input, now } = this;
    const lips = input.lips.update(dt);
    if (lips.wordIndex !== this.word) {
      this.word = lips.wordIndex;
      input.onWord(this.word);
    }
    const { state } = input;
    const speaking = state === "speaking";
    const listening = state === "listening";
    const thinking = state === "thinking";
    const sincePoke = t - input.pokedAt;
    const petted = t - input.pettedAt < 1.4;
    const giggle = speaking && input.mood === "silly" ? 1 : 0;
    const sway = input.calmMotion ? 0.2 : 1;

    now.energy = ease(now.energy, lips.level, dt, 0.08);
    now.child = ease(now.child, listening ? input.childLevel() : 0, dt, 0.09);
    now.attend = ease(now.attend, listening ? 1 : 0, dt, 0.22);
    // The feeling stays a moment after speaking, but gives way while the child talks.
    const wanted = FACES[input.asleep || listening || thinking ? "happy" : input.mood];
    for (const key of Object.keys(wanted) as (keyof Face)[]) this.face[key] = ease(this.face[key], wanted[key], dt, 0.16);
    const { face } = this;
    this.keepBeat(speaking ? lips.level : 0, dt);
    now.smile = ease(now.smile, thinking ? 0.1 : input.asleep ? 0.35 : petted ? 1 : face.smile, dt, 0.15);
    now.ear = ease(now.ear, input.asleep ? -34 : listening ? 16 + now.child * 14 : thinking ? -8 : 0, dt, 0.12);
    now.arm = ease(now.arm, speaking ? 18 + now.energy * 30 + (this.side > 0 ? now.beat * 62 * face.bounce : 0) : listening ? 146 : 6, dt, 0.11);
    now.armRight = ease(now.armRight, thinking ? 118 : speaking ? 18 + now.energy * 26 + (this.side < 0 ? now.beat * 62 * face.bounce : 0) : 6, dt, 0.13);
    now.tilt = ease(now.tilt, listening ? -7 : thinking ? 4 : speaking ? face.tilt + this.side * now.beat * 5 * face.bounce : 0, dt, 0.16);
    now.brow = ease(now.brow, listening ? 14 + now.child * 16 : thinking ? 10 : speaking ? face.brow + now.energy * 14 : 0, dt, 0.1);
    this.moveEyes(t, dt, thinking);

    const breath = Math.sin(t * (input.asleep ? 1.3 : 2.1));
    const wobble = sincePoke < 0.9 ? Math.sin(sincePoke * 22) * Math.exp(-sincePoke * 5) * 0.09 * sway : 0;
    const squash = breath * 0.009 + wobble + now.energy * 0.012 + now.beat * 0.02 * sway;
    const hop = speaking ? -Math.abs(Math.sin(t * 4.2)) * (8 + giggle * 6) * face.bounce * sway * Math.min(1, now.energy * 2) : 0;
    const lean = (now.tilt + Math.sin(t * 1.1) * 1.3 + (speaking ? Math.sin(t * 2.7) * 1.8 : 0)) * sway;
    // Comes a little closer to listen.
    const near = 1 + now.attend * 0.035;
    this.set("all", "transform",
      `translate(500 ${880 + hop}) rotate(${lean}) scale(${(1 - squash) * near} ${(1 + squash) * near}) translate(-500 -880)`);
    this.set("shadow", "opacity", String(0.35 + hop * 0.006));
    // Small nods while the child talks say "go on, I can hear you".
    const nod = now.attend * Math.sin(t * 6.5) * Math.min(1, now.child * 3) * 11 * sway - now.beat * 7 * sway;
    this.set("face", "transform", `translate(${now.lookX * 13} ${now.lookY * 9 + nod})`);

    this.set("ear-left", "transform", `rotate(${now.ear * 1.1 + Math.sin(t * 1.7) * 2 - now.energy * 5})`);
    this.set("ear-right", "transform", `rotate(${now.ear + Math.sin(t * 1.7 + 0.6) * 2 - now.energy * 5})`);
    this.set("arm-left", "transform", `rotate(${now.arm + Math.sin(t * 5) * now.energy * 9})`);
    this.set("arm-right", "transform", `rotate(${now.armRight + Math.sin(t * 5 + 1) * now.energy * 9})`);
    this.set("tail", "transform", `rotate(${(Math.sin(t * 2.6) * 5 + Math.sin(t * 9) * now.energy * 6) * sway})`);
    this.set("glow", "opacity", String(thinking ? 0.35 + 0.3 * Math.sin(t * 6) : 0.15 + now.energy * 0.6));
    const glow = String(petted ? 0.8 : face.cheeks);
    this.set("cheek-left", "opacity", glow);
    this.set("cheek-right", "opacity", glow);

    this.drawEyelids(t, dt, petted || (sincePoke < 0.7 && !input.asleep));
    this.drawMouth(lips.mouth);
  }

  /** Turns the louder syllables into swings and gestures, one side and then the other. */
  private keepBeat(level: number, dt: number): void {
    const { now } = this;
    if (level > now.slow + 0.14 && now.beat < 0.25) {
      now.beat = 1;
      this.side = -this.side;
    }
    now.slow = ease(now.slow, level, dt, 0.18);
    now.beat = ease(now.beat, 0, dt, 0.24);
  }

  private moveEyes(t: number, dt: number, thinking: boolean): void {
    const { look } = this.input;
    let x = Math.sin(t * 0.7) * 0.15;
    let y = Math.sin(t * 0.9) * 0.08;
    if (thinking) { x = 0.55; y = -0.8; }
    else if (t - look.at < 2.5) { x = look.x; y = look.y; }
    this.now.lookX = ease(this.now.lookX, x, dt, 0.09);
    this.now.lookY = ease(this.now.lookY, y, dt, 0.09);
    for (const side of ["left", "right"]) {
      this.set(`pupil-${side}`, "transform", `translate(${this.now.lookX * 22} ${this.now.lookY * 24}) scale(${1 + this.now.attend * 0.09})`);
      this.set(`brow-${side}`, "transform", `translate(0 ${-98 - this.now.brow - (side === "left" ? this.face.quirk : 0)}) rotate(${side === "left" ? -this.face.worry : this.face.worry})`);
    }
  }

  private drawEyelids(t: number, dt: number, happy: boolean): void {
    if (t > this.blinkAt + 0.13) this.blinkAt = t + 1.8 + Math.random() * 3.2;
    const blinking = t > this.blinkAt;
    const shut = this.input.asleep || happy || blinking;
    this.now.shut = ease(this.now.shut, shut ? 1 : 0, dt, 0.028);
    const curve = happy ? -34 : 26;
    for (const side of ["left", "right"]) {
      this.set(`eye-${side}`, "transform", `scale(${Math.max(1, this.face.eyes)} ${Math.max(0.02, (1 - this.now.shut) * this.face.eyes)})`);
      this.set(`eye-${side}`, "opacity", this.now.shut > 0.9 ? "0" : "1");
      this.set(`shut-${side}`, "d", `M -52 0 Q 0 ${curve} 52 0`);
      this.set(`shut-${side}`, "opacity", this.now.shut > 0.8 ? "1" : "0");
    }
  }

  private drawMouth(shape: Parameters<typeof mouthPaths>[0]): void {
    const m = mouthPaths(shape, this.now.smile);
    this.set("mouth-hole", "d", m.opening);
    this.set("mouth-clip", "d", m.opening);
    // Closed lips meet, so nothing inside the mouth may peek through.
    this.set("mouth-inside", "opacity", shape.open < 0.05 ? "0" : "1");
    this.set("lip-upper", "d", m.upperLip);
    this.set("lip-lower", "d", m.lowerLip);
    this.set("teeth-upper", "transform", `translate(0 ${m.teethY + 14})`);
    this.set("teeth-upper", "opacity", String(m.teethOpacity));
    this.set("teeth-lower", "y", String(m.lowerTeethY));
    this.set("tongue", "transform", `translate(0 ${m.tongueY}) scale(${m.tongueScale} 1)`);
  }

  private set(part: string, name: string, value: string): void {
    this.parts.get(part)?.setAttribute(name, value);
  }
}
