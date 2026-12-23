import { furPath } from "./fur";
import type { CharacterArt } from "./types";

const BODY = furPath(500, 572, 290, 294, 30, 13);

export const scout: CharacterArt = {
  id: "scout",
  name: "Scout",
  description: "a chocolate-brown explorer puppy with a mint scarf",
  colors: {
    card: "#d5f0e2", limb: "#7f5238", foot: "#f3e6d2", brow: "#5b3726", lid: "#432619", cheek: "#ff8f7a",
    lipUpper: "#7c2a3a", lipLower: "#96384a",
  },
  behind: (
    <>
      <g transform="translate(736 760)">
        <g data-part="tail">
          <path d="M -30 50 C 60 60 120 0 116 -88 C 112 -128 160 -128 164 -84 C 176 40 90 120 -20 104 Z" fill="#7f5238" />
          <path d="M 116 -88 C 112 -128 160 -128 164 -84 L 164 -60 Q 140 -44 116 -62 Z" fill="#f3e6d2" />
        </g>
      </g>
      {/* One ear stands up and the other flops over. */}
      <g transform="translate(340 372)">
        <g data-part="ear-left">
          <path d="M -34 10 C -92 -60 -96 -160 -58 -214 C 6 -190 62 -100 54 0 Z" fill="#7f5238" />
          <path d="M -20 -18 C -58 -72 -64 -138 -48 -172 C -6 -146 30 -80 28 -20 Z" fill="#dba583" />
        </g>
      </g>
      <g transform="translate(660 372) scale(-1 1)">
        <g data-part="ear-right">
          <path d="M -34 10 C -80 -40 -84 -110 -44 -142 C 10 -130 58 -70 54 0 Z" fill="#7f5238" />
          <path d="M -44 -142 C 0 -134 14 -112 2 -94 C -50 -84 -100 -50 -126 14 C -160 -30 -124 -124 -44 -142 Z" fill="#613c28" />
        </g>
      </g>
    </>
  ),
  body: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}-coat`} cx=".4" cy=".28" r=".8">
          <stop offset="0" stopColor="#b98360" />
          <stop offset=".6" stopColor="#9c6848" />
          <stop offset="1" stopColor="#7f5238" />
        </radialGradient>
      </defs>
      <path d={BODY} fill={`url(#${id}-coat)`} />
      <path d="M 500 286 C 526 340 520 420 540 480 C 640 500 690 560 676 636 C 660 720 584 738 500 738 C 416 738 340 720 324 636 C 310 560 360 500 460 480 C 480 420 474 340 500 286 Z" fill="#f3e6d2" />
      <ellipse cx="602" cy="452" rx="104" ry="112" fill="#613c28" transform="rotate(-12 602 452)" />
      <path d="M 232 716 Q 500 800 768 716 L 758 772 Q 500 856 242 772 Z" fill="#4fc6a0" />
      <path d="M 436 800 L 564 800 L 500 864 Z" fill="#3aa984" />
      {[[310, 768], [400, 792], [600, 792], [690, 768], [500, 822]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="9" fill="#fff6d8" />
      ))}
    </>
  ),
  nose: (
    <>
      <path d="M 466 528 Q 500 512 534 528 Q 536 556 500 566 Q 464 556 466 528 Z" fill="#4a2a2c" />
      <ellipse cx="488" cy="530" rx="10" ry="5" fill="#fff" opacity=".5" />
    </>
  ),
};
