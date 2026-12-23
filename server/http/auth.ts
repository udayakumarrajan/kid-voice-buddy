import { createHmac, timingSafeEqual } from "node:crypto";

const DAY = 86_400_000;
export const SIGN_IN_DAYS = 90;

const same = (a: Buffer, b: Buffer) => a.length === b.length && timingSafeEqual(a, b);

/** Signs a device in with the family PIN. Changing the PIN signs every device out. */
export class FamilyPass {
  private readonly key: Buffer;
  private readonly pinHash: Buffer;

  constructor(pin: string, secret: string) {
    this.key = createHmac("sha256", secret).update(`family-pass:${pin}`).digest();
    this.pinHash = this.sign(pin);
  }

  checkPin(pin: string): boolean {
    return same(this.sign(pin), this.pinHash);
  }

  issue(now = Date.now()): string {
    const expires = String(now + SIGN_IN_DAYS * DAY);
    return `${expires}.${this.sign(expires).toString("base64url")}`;
  }

  verify(cookie: string | undefined, now = Date.now()): boolean {
    const [expires, signature, ...rest] = (cookie ?? "").split(".");
    if (!expires || !signature || rest.length || !/^\d+$/.test(expires)) return false;
    return same(this.sign(expires), Buffer.from(signature, "base64url")) && Number(expires) > now;
  }

  private sign(value: string): Buffer {
    return createHmac("sha256", this.key).update(value).digest();
  }
}

/** Counts events per key in a time window. Kept in memory, so it resets when the server restarts. */
export class Limiter {
  private readonly seen = new Map<string, { count: number; resetAt: number }>();
  private readonly max: number;
  private readonly windowMs: number;

  constructor(max: number, windowMs: number) {
    this.max = max;
    this.windowMs = windowMs;
  }

  /** Records one event. False when the key is over its limit. */
  take(key: string, now = Date.now()): boolean {
    if (this.seen.size > 5000) for (const [k, v] of this.seen) if (v.resetAt <= now) this.seen.delete(k);
    const entry = this.seen.get(key);
    if (!entry || entry.resetAt <= now) {
      this.seen.set(key, { count: 1, resetAt: now + this.windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= this.max;
  }
}
