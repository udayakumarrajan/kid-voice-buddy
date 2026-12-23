import { SMOOTH_BODY, type CharacterArt } from "./types";

const Ear = () => (
  <>
    <path d="M -44 10 C -110 -30 -130 -110 -96 -150 C -20 -150 50 -90 54 -4 Z" fill="#f0a274" />
    <path d="M -30 -8 C -78 -40 -94 -92 -76 -118 C -24 -114 24 -68 28 -14 Z" fill="#c9694f" />
  </>
);

export const truffle: CharacterArt = {
  id: "truffle",
  name: "Truffle",
  description: "an apricot piglet gardener with a sprout on top",
  colors: {
    card: "#fbeeb6", limb: "#f0a274", foot: "#7a4a3a", brow: "#a85f41", lid: "#6d3527", cheek: "#ff6b5e",
    lipUpper: "#94303f", lipLower: "#ad4150",
  },
  behind: (
    <>
      <g transform="translate(752 740)">
        <g data-part="tail">
          <path d="M 0 20 C 60 40 96 0 70 -26 C 46 -46 24 -10 58 4 C 96 18 128 -10 126 -46" fill="none" stroke="#e58f61" strokeWidth="20" strokeLinecap="round" />
        </g>
      </g>
      <g transform="translate(336 366)"><g data-part="ear-left"><Ear /></g></g>
      <g transform="translate(664 366) scale(-1 1)"><g data-part="ear-right"><Ear /></g></g>
      <path d="M 500 290 C 496 256 498 232 504 206" fill="none" stroke="#5c9a3a" strokeWidth="13" strokeLinecap="round" />
      <path d="M 504 216 C 440 222 414 184 412 146 C 466 142 502 168 504 216 Z" fill="#7cc04c" />
      <path d="M 504 216 C 508 160 546 136 596 142 C 592 194 556 220 504 216 Z" fill="#66ab3b" />
    </>
  ),
  body: (id) => (
    <>
      <defs>
        <radialGradient id={`${id}-skin`} cx=".4" cy=".28" r=".8">
          <stop offset="0" stopColor="#ffd3ae" />
          <stop offset=".6" stopColor="#fbb98a" />
          <stop offset="1" stopColor="#ec9a6c" />
        </radialGradient>
        <clipPath id={`${id}-shape`}><path d={SMOOTH_BODY} /></clipPath>
      </defs>
      <path d={SMOOTH_BODY} fill={`url(#${id}-skin)`} />
      <g clipPath={`url(#${id}-shape)`}>
        <path d="M 180 330 C 280 270 330 330 336 400 C 330 490 260 520 170 500 Z" fill="#8d5642" />
        <path d="M 590 250 C 660 262 720 310 724 350 C 680 372 610 340 590 250 Z" fill="#8d5642" />
        <path d="M 150 760 Q 500 716 850 760 V 900 H 150 Z" fill="#4c7fb8" />
        <path d="M 160 762 Q 500 718 840 762" fill="none" stroke="#dce9f7" strokeWidth="6" strokeDasharray="18 12" transform="translate(0 16)" />
      </g>
      <path d="M 440 786 h 120 v 30 q 0 30 -30 30 h -60 q -30 0 -30 -30 Z" fill="#3b689c" />
      <path d="M 484 788 q -6 -36 -24 -44 M 512 788 q 2 -34 20 -44" stroke="#5c9a3a" strokeWidth="7" fill="none" strokeLinecap="round" />
      <circle cx="458" cy="742" r="13" fill="#ffd35c" />
      <circle cx="534" cy="742" r="13" fill="#ff8a7a" />
    </>
  ),
  nose: (
    <>
      <rect x="442" y="504" width="116" height="70" rx="35" fill="#e58561" />
      <ellipse cx="478" cy="539" rx="9" ry="14" fill="#8a3f30" />
      <ellipse cx="522" cy="539" rx="9" ry="14" fill="#8a3f30" />
    </>
  ),
};
