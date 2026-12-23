import { SMOOTH_BODY, type CharacterArt } from "./types";

/** Back plates fan out over the head: x, y, angle, size. */
const PLATES = [
  [316, 372, -46, 0.82], [396, 306, -24, 1], [500, 280, 0, 1.16], [604, 306, 24, 1], [684, 372, 46, 0.82],
] as const;
const SPOTS = [[286, 700, 24], [258, 640, 14], [330, 772, 16], [716, 706, 22], [746, 650, 13], [560, 326, 18], [604, 346, 11]] as const;

export const dot: CharacterArt = {
  id: "dot",
  name: "Dot",
  description: "a round lime-green dinosaur with purple plates",
  colors: {
    card: "#e4f3b8", limb: "#94c13a", foot: "#7da92d", brow: "#6d9626", lid: "#3d4f14", cheek: "#ff8d5c",
    lipUpper: "#8f2b4a", lipLower: "#a83a58",
  },
  behind: (
    <>
      <g transform="translate(730 800)">
        <g data-part="tail">
          <path d="M -40 54 C 90 80 170 30 196 -96 C 128 -60 90 -70 10 -72 Z" fill="#94c13a" />
          <path d="M 118 -44 l 44 -34 l -2 58 Z M 74 -66 l 26 -46 l 22 50 Z" fill="#8a5fd0" />
        </g>
      </g>
      {PLATES.map(([x, y, angle, size]) => (
        <path key={x} transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}
          d="M -52 30 C -48 -30 -24 -76 0 -98 C 24 -76 48 -30 52 30 Z" fill="#8a5fd0" stroke="#7349bb" strokeWidth="7" strokeLinejoin="round" />
      ))}
    </>
  ),
  body: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}-skin`} cx=".4" cy=".28" r=".8">
          <stop offset="0" stopColor="#cdea70" />
          <stop offset=".6" stopColor="#b1d94c" />
          <stop offset="1" stopColor="#8fbd38" />
        </radialGradient>
      </defs>
      <path d={SMOOTH_BODY} fill={`url(#${id}-skin)`} />
      {SPOTS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#8fbd38" />)}
      <path d="M 500 738 C 600 738 660 774 652 818 C 630 850 570 862 500 862 C 430 862 370 850 348 818 C 340 774 400 738 500 738 Z" fill="#fbf5c4" />
      <path d="M 372 790 Q 500 806 628 790 M 368 826 Q 500 842 632 826" stroke="#e4dc97" strokeWidth="7" fill="none" strokeLinecap="round" />
    </>
  ),
  nose: (
    <>
      <ellipse cx="480" cy="540" rx="8" ry="11" fill="#5b7d1c" transform="rotate(14 480 540)" />
      <ellipse cx="520" cy="540" rx="8" ry="11" fill="#5b7d1c" transform="rotate(-14 520 540)" />
    </>
  ),
};
