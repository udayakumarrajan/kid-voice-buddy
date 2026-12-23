import { furPath } from "./fur";
import type { CharacterArt } from "./types";

const BODY = furPath(500, 570, 292, 296, 46, 17);
const BELLY = furPath(500, 786, 168, 74, 26, 9);

const Ear = () => (
  <>
    <path d="M 0 0 C -70 -40 -96 -150 -40 -236 C 36 -196 74 -92 46 -6 Z" fill="#ee6048" />
    <path d="M -4 -24 C -48 -62 -62 -138 -36 -192 C 12 -156 38 -88 24 -26 Z" fill="#ffc9a8" />
  </>
);

export const pip: CharacterArt = {
  id: "pip",
  name: "Pip",
  description: "a fuzzy orange creature",
  colors: {
    card: "#ffd9c2", limb: "#ee6048", foot: "#c9432f", brow: "#c9432f", lid: "#5c1f33", cheek: "#ff4f6d",
    lipUpper: "#a02238", lipLower: "#b52c40",
  },
  behind: (
    <>
      <g transform="translate(336 372)"><g data-part="ear-left"><Ear /></g></g>
      <g transform="translate(664 372) scale(-1 1)"><g data-part="ear-right"><Ear /></g></g>
    </>
  ),
  body: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}-fur`} cx=".4" cy=".3" r=".8">
          <stop offset="0" stopColor="#ff9d78" />
          <stop offset=".6" stopColor="#fb7355" />
          <stop offset="1" stopColor="#dd4f3f" />
        </radialGradient>
      </defs>
      <path d={BODY} fill={`url(#${id}-fur)`} />
      <path d={BELLY} fill="#ffd2b0" />
      <path d="M 470 292 C 440 236 452 206 480 186 C 482 218 494 226 502 176 C 524 206 520 226 546 206 C 556 244 552 300 536 330 Q 500 350 462 330 C 466 310 474 300 470 292 Z" fill="#ff8c69" />
    </>
  ),
  nose: (
    <>
      <ellipse cx="500" cy="540" rx="27" ry="19" fill="#8c2340" />
      <ellipse cx="492" cy="534" rx="9" ry="5" fill="#fff" opacity=".5" />
    </>
  ),
};
