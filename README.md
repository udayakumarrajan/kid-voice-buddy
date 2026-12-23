# Voice buddies for kids

Full-screen talking characters for iPad, with a LiveKit voice agent. One Node package holds the web app,
its small API and the agent.

    npm install
    cp .env.example .env     # fill in the keys; without them the app plays recorded replies
    npm run dev              # http://localhost:5199
    npm test
    npm run safety           # tries difficult messages on the real models (costs a few cents)

## Talking to the character

One tap on "Wake up" starts the chat, and from then on it is hands-free: talk, listen, and talk again.
The microphone stays on while the character is awake. It turns off when the round button is tapped, when
the app is hidden, and when the character falls asleep after two quiet minutes. The child can cut in by
talking, except while the character is asking them to get a grown-up.

## Deploy
    docker build -t kid-voice-buddy .
    docker run --env-file .env -p 8080:8080 kid-voice-buddy

Run it on any host that keeps a container running (not a serverless one: the agent stays connected to
LiveKit). The iPad only allows the microphone over HTTPS, which most hosts add for you.
On Fly.io, `fly.toml` has the settings: `fly deploy --ha=false`. Keep it to one machine, because the PIN and
daily limits are counted in memory.
On the iPad: Safari, Share, Add to Home Screen. It then opens without the browser bars.

## How a reply is made safe
`server/safety/responder.ts` decides what is spoken. Only a checked reply or a hand-written line can come out.
1. Clear signs of danger in the child's words get a fixed "tell a grown-up" line at once.
2. OpenAI Realtime writes a reply under the rules in `prompt.ts`. It sends text and never speaks by itself.
3. A second model checks the reply (language, facts, safety, privacy) and the child's wellbeing.
   OpenAI's moderation service checks both too. The first sentence is checked and spoken while the rest is
   still being written; every later part is checked, together with what came before, before it is spoken.
4. A word filter blocks bad words, links and phone numbers.
5. If anything fails or times out, a hand-written line from `lines.ts` is used.

No check is perfect, so stay nearby, and try new prompts with `npm run safety`.
Logs say what happened, never what was said. The app stores no speech. The voice and AI providers handle it
under their own terms.

## Before a child uses it
OpenAI's [under-18 guidance](https://developers.openai.com/api/docs/guides/safety-checks/under-18-api-guidance)
says not to process personal data of children under 13 without zero data retention on the API account. OpenAI
has to approve that, so ask their sales team. This app sends `store: false`, but that is not the same thing:
without approval, OpenAI may keep requests for up to 30 days to check for misuse.

## How the lips move
`src/lipsync/`: recorded replies have word timings that choose each mouth shape, and the sound sets how far
it opens. Live replies use the sound alone. Try that on the recordings with `?lips=audio`.

## Characters
Pip, Dot, Bolt, Luna, Scout and Truffle live in `src/character/art/`, one file each. They share face positions and
moving parts, so lip-sync works for all of them. To add one: copy a file, list it in `art/index.ts`,
add its id to `CharacterId`, describe it in `server/agent/personas.ts`, give it a voice in `src/mock/script.json`, then run `npm run voice -- <id>`.

## Changing the mock replies
Edit `src/mock/script.json`, then run `npm run voice` (macOS only; it uses the built-in voices).
