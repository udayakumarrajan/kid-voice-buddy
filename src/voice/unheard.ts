const TICK_MS = 100;
/** Enough talking to expect an answer. */
const TALKED_MS = 800;
const PATIENCE_MS = 7_000;

/** Notices when a child has talked but nothing happened, so they are never left with silence. */
export class UnheardWatch {
  private talked = 0;
  private quiet = 0;
  private asked = false;
  private readonly timer: number;

  constructor(isListening: () => boolean, isTalking: () => boolean, private readonly onUnheard: () => void) {
    this.timer = window.setInterval(() => this.tick(isListening(), isTalking()), TICK_MS);
  }

  tick(listening: boolean, talking: boolean): void {
    if (!listening) {
      this.talked = this.quiet = 0;
      return;
    }
    if (talking) {
      this.talked += TICK_MS;
      this.quiet = 0;
    } else if (this.talked >= TALKED_MS) {
      this.quiet += TICK_MS;
      if (this.quiet < PATIENCE_MS) return;
      this.talked = this.quiet = 0;
      // Asks once only, so a noisy room does not make the character keep asking.
      if (!this.asked) this.onUnheard();
      this.asked = true;
    }
  }

  answered(): void {
    this.asked = false;
  }

  close(): void {
    window.clearInterval(this.timer);
  }
}
