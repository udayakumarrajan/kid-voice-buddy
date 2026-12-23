import { SMOOTH_BODY, type CharacterArt } from "./types";

const Ear = () => (
  <>
    <path d="M -30 10 C -76 -50 -72 -124 -34 -168 C 20 -138 56 -64 44 4 Z" fill="#e2d4fa" />
    <path d="M -14 -12 C -44 -54 -44 -100 -28 -128 C 6 -104 26 -56 22 -10 Z" fill="#ffb9d6" />
  </>
);

export const luna: CharacterArt = {
  id: "luna",
  name: "Luna",
  description: "a lilac unicorn with a candy-coloured mane",
  colors: {
    card: "#f6dcf0", limb: "#d8c6f6", foot: "#a184dc", brow: "#a184dc", lid: "#54377f", cheek: "#ff7fb0",
    lipUpper: "#a8326b", lipLower: "#bf437d",
  },
  behind: (
    <>
      <g transform="translate(728 780)">
        <g data-part="tail">
          <path d="M -20 40 C 90 60 180 0 170 -120 C 130 -70 70 -90 0 -60 Z" fill="#ff8fbd" />
          <path d="M -20 60 C 90 104 212 60 224 -44 C 160 -8 90 -20 0 -20 Z" fill="#7fd6d2" />
        </g>
      </g>
      <path d="M 330 330 C 220 330 150 430 176 540 C 130 600 150 700 216 742 C 230 620 290 480 400 360 Z" fill="#ff8fbd" />
      <path d="M 320 400 C 236 430 196 510 214 600 C 186 660 200 730 250 770 L 330 520 Z" fill="#7fd6d2" />
      <g transform="translate(352 356)"><g data-part="ear-left"><Ear /></g></g>
      <g transform="translate(648 356) scale(-1 1)"><g data-part="ear-right"><Ear /></g></g>
    </>
  ),
  body: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}-coat`} cx=".42" cy=".28" r=".8">
          <stop offset="0" stopColor="#fdfaff" />
          <stop offset=".65" stopColor="#ece1ff" />
          <stop offset="1" stopColor="#cdb8f2" />
        </radialGradient>
      </defs>
      <path d={SMOOTH_BODY} fill={`url(#${id}-coat)`} />
      <path d="M 458 302 L 500 112 L 542 302 Q 500 322 458 302 Z" fill="#ffc94d" />
      <path d="M 470 250 L 532 230 M 480 204 L 522 188 M 464 292 L 540 270" stroke="#e79f25" strokeWidth="9" strokeLinecap="round" />
      <path d="M 486 292 C 420 250 330 280 292 372 C 350 372 440 366 486 292 Z" fill="#ff8fbd" />
      <path d="M 500 290 C 470 344 420 372 362 372 C 440 400 520 372 532 292 Z" fill="#ffd35c" />
      <path d="M 520 290 C 572 262 652 282 690 356 C 630 366 550 352 520 290 Z" fill="#7fd6d2" />
      <path d="M 500 748 l 17 34 l 38 6 l -27 27 l 6 38 l -34 -18 l -34 18 l 6 -38 l -27 -27 l 38 -6 Z" fill="#ffc94d" stroke="#ffc94d" strokeWidth="10" strokeLinejoin="round" />
    </>
  ),
  nose: (
    <>
      <ellipse cx="482" cy="542" rx="8" ry="6" fill="#a184dc" />
      <ellipse cx="518" cy="542" rx="8" ry="6" fill="#a184dc" />
    </>
  ),
};
