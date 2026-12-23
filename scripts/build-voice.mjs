// Renders every mock line in every character's voice to public/voice/<character>/<id>.wav and writes word timings to src/mock/replies.json.
// macOS only. Run with: npm run voice, or for some characters only: npm run voice -- scout truffle
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const run = promisify(execFile);
const root = new URL("..", import.meta.url).pathname;
const script = JSON.parse(await readFile(join(root, "src/mock/script.json"), "utf8"));
const work = await mkdtemp(join(tmpdir(), "voice-"));
const timer = join(work, "word-times");
await run("swiftc", [join(root, "scripts/word-times.swift"), "-o", timer]);

const FRAME = 0.01;

/** Loudness per 10 ms, relative to the loudest frame. */
function loudness(samples, rate) {
  const size = Math.round(rate * FRAME);
  const out = [];
  for (let i = 0; i + size <= samples.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += samples[j] ** 2;
    out.push(Math.sqrt(sum / size));
  }
  const peak = Math.max(...out);
  return out.map((v) => v / peak);
}

function readWav(buf) {
  let at = 12;
  while (buf.toString("ascii", at, at + 4) !== "data") at += 8 + buf.readUInt32LE(at + 4);
  const start = at + 8;
  const count = Math.floor(Math.min(buf.readUInt32LE(at + 4), buf.length - start) / 2);
  return Float32Array.from({ length: count }, (_, i) => buf.readInt16LE(start + i * 2) / 32768);
}

function writeWav(samples, rate) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write("RIFF", 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write("data", 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2));
  return buf;
}

/**
 * Some voices skip the timing of a word, mostly the first one after a pause. Place it where the sound
 * comes back after that pause, or share the time by word length when there is no pause.
 */
function fillMissing(starts, tokens, total, voiced) {
  for (let i = 1; i < starts.length; i++) {
    if (starts[i] !== undefined) continue;
    const from = starts[i - 1];
    let next = i + 1;
    while (next < starts.length && starts[next] === undefined) next++;
    const to = starts[next] ?? total;
    let onset;
    let quiet = 0;
    for (let f = Math.ceil((from + 0.1) / FRAME); f * FRAME < to - 0.03; f++) {
      if (voiced(f)) {
        if (quiet * FRAME >= 0.08 && onset === undefined) onset = f * FRAME;
        quiet = 0;
      } else quiet++;
    }
    const letters = tokens.slice(i - 1, next).reduce((n, t) => n + t.text.length, 0);
    starts[i] = onset ?? from + ((to - from) * tokens[i - 1].text.length) / letters;
  }
}

async function render(who, reply) {
  const wav = join(work, `${who.id}-${reply.id}.wav`);
  const rate = String(who.wordsPerMinute);
  const [, timed] = await Promise.all([
    run("say", ["-v", who.voice, "-r", rate, "-o", wav, "--data-format=LEI16@22050", reply.text]),
    run(timer, [who.voiceId, rate, reply.text]),
  ]);
  const samples = readWav(await readFile(wav));
  const loud = loudness(samples, 22050);
  const voiced = (i) => (loud[i] ?? 0) > 0.03;
  const marks = JSON.parse(timed.stdout);
  const tokens = [...reply.text.matchAll(/\S+/g)].map((m) => ({
    text: m[0], at: marks.find((k) => k.loc >= m.index && k.loc < m.index + m[0].length)?.at,
  }));
  if (tokens[0].at === undefined) throw new Error(`${who.id}/${reply.id}: no timing for the first word`);

  // The live run has a start-up delay, so line its first word up with the first sound in the file.
  const offset = tokens[0].at - loud.findIndex((_, i) => voiced(i)) * FRAME;
  const starts = tokens.map((t) => (t.at === undefined ? undefined : t.at - offset));
  const total = loud.length * FRAME;
  fillMissing(starts, tokens, total, voiced);
  const words = tokens.map(({ text }, i) => {
    const start = starts[i];
    const limit = starts[i + 1] ?? total;
    let last = Math.min(loud.length - 1, Math.floor(limit / FRAME));
    while (last * FRAME > start + 0.06 && !voiced(last)) last--;
    return { text, start, end: Math.min(limit, (last + 1) * FRAME) };
  });

  // Playing the file slightly fast makes the voice higher and more childlike; times shrink to match.
  const k = who.speedUp;
  await writeFile(join(root, `public/voice/${who.id}/${reply.id}.wav`), writeWav(samples, Math.round(22050 * k)));
  const round = (v) => Math.round((v / k) * 1000) / 1000;
  return {
    ...reply, audio: `/voice/${who.id}/${reply.id}.wav`, duration: round(samples.length / 22050),
    words: words.map((w) => ({ text: w.text, start: round(w.start), end: round(w.end) })),
  };
}

const only = process.argv.slice(2);
const unknown = only.filter((id) => !script.characters.some((c) => c.id === id));
if (unknown.length) throw new Error(`Unknown character: ${unknown.join(", ")}`);
const cast = script.characters.filter((c) => !only.length || only.includes(c.id));
const jobs = cast.flatMap((who) => {
  const hello = { id: "hello", topic: "hello", mood: "happy", text: who.hello };
  return [hello, ...script.replies].map((reply) => ({ who, reply }));
});
const target = join(root, "src/mock/replies.json");
const replies = only.length ? JSON.parse(await readFile(target, "utf8")) : {};
for (const who of cast) {
  replies[who.id] = [];
  await mkdir(join(root, "public/voice", who.id), { recursive: true });
}
// A few at a time: the timing pass runs live, and an overloaded Mac would skew it.
const queue = jobs.map((job, i) => ({ ...job, i }));
const done = [];
await Promise.all(Array.from({ length: 5 }, async () => {
  for (let job = queue.shift(); job; job = queue.shift()) done[job.i] = await render(job.who, job.reply);
}));
jobs.forEach((job, i) => replies[job.who.id].push(done[i]));
await writeFile(target, JSON.stringify(replies, null, 1) + "\n");
console.log(`Rendered ${jobs.length} lines`);
