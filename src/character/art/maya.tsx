import type { CharacterArt } from "./types";

const HAIR = "#4a2a3a";
const SHINE = "#7a4658";

/** A bunch of wavy hair with a bow. It swings like the other characters' ears. */
const Bunch = () => (
  <>
    <path d="M -8 -30 C -96 -52 -158 20 -140 110 C -130 164 -166 196 -150 248 C -138 290 -92 300 -66 268 C -36 230 -52 190 -28 140 C -8 96 34 40 14 -14 Z" fill={HAIR} />
    <path d="M -52 6 C -104 40 -104 96 -96 140 M -78 176 C -98 206 -104 226 -100 248" fill="none" stroke={SHINE} strokeWidth="12" strokeLinecap="round" />
    <path d="M -10 -14 C -50 -66 -92 -56 -84 -14 C -80 20 -42 18 -10 -8 Z M -10 -14 C -6 -72 36 -88 50 -48 C 58 -14 22 2 -10 -8 Z" fill="#ff7f9c" />
    <circle cx="-12" cy="-14" r="16" fill="#ffd35c" />
  </>
);

const Flower = ({ x, y, size }: { x: number; y: number; size: number }) => (
  <g transform={`translate(${x} ${y}) scale(${size})`}>
    {[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cy="-13" r="10" fill="#fff6e2" transform={`rotate(${turn})`} />)}
    <circle r="8" fill="#ffc94d" />
  </g>
);

export const maya: CharacterArt = {
  id: "maya",
  name: "Maya",
  description: "a cartoon girl with wavy brown hair and a sunny dress",
  colors: {
    card: "#ffe3d3", limb: "#f3bd98", foot: "#e8567c", brow: "#8a4f5f", lid: "#3b2030", cheek: "#ff7d86",
    lipUpper: "#c4405c", lipLower: "#dc5a72",
  },
  eyes: { iris: "#80502f", glow: "#d39a58", lashes: true },
  arms: { x: 116, y: 782, scale: 0.62, sleeve: "#ffc54f" },
  behind: (
    <>
      <path d="M 500 214 C 300 206 196 344 206 520 C 212 624 250 716 322 752 L 678 752 C 750 716 788 624 794 520 C 804 344 700 206 500 214 Z" fill={HAIR} />
      <g transform="translate(262 442)"><g data-part="ear-left"><Bunch /></g></g>
      <g transform="translate(738 442) scale(-1 1)"><g data-part="ear-right"><Bunch /></g></g>
    </>
  ),
  body: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}-skin`} cx=".45" cy=".35" r=".75">
          <stop offset="0" stopColor="#ffdcc0" />
          <stop offset=".7" stopColor="#f8c9a5" />
          <stop offset="1" stopColor="#edb088" />
        </radialGradient>
        <linearGradient id={`${id}-dress`} x2="0" y2="1">
          <stop offset="0" stopColor="#ffd35c" />
          <stop offset="1" stopColor="#ffb545" />
        </linearGradient>
      </defs>
      <path d="M 452 716 H 548 V 780 H 452 Z" fill="#e9ab84" />
      <path d="M 414 762 Q 500 800 586 762 C 612 790 648 826 672 862 Q 500 900 328 862 C 352 826 388 790 414 762 Z" fill={`url(#${id}-dress)`} />
      <path d="M 414 762 Q 500 800 586 762 L 596 776 Q 500 822 404 776 Z" fill="#fff6e2" />
      <Flower x={420} y={840} size={0.8} />
      <Flower x={500} y={852} size={0.8} />
      <Flower x={580} y={840} size={0.8} />
      <path d="M 500 258 C 658 258 750 356 750 500 C 750 652 636 756 500 756 C 364 756 250 652 250 500 C 250 356 342 258 500 258 Z" fill={`url(#${id}-skin)`} />
      <path d="M 500 218 C 336 212 224 318 232 500 C 252 452 268 400 300 346 C 384 348 470 322 536 264 C 574 316 640 344 700 348 C 730 396 744 452 768 500 C 776 318 664 212 500 218 Z" fill={HAIR} />
      <path d="M 330 320 C 372 276 426 256 476 254 M 600 268 C 646 284 680 312 702 346" fill="none" stroke={SHINE} strokeWidth="14" strokeLinecap="round" />
      <Flower x={668} y={300} size={1.7} />
    </>
  ),
  nose: <path d="M 486 544 Q 500 558 514 544" fill="none" stroke="#d98d68" strokeWidth="9" strokeLinecap="round" />,
};
