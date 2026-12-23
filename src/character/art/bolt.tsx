import type { CharacterArt } from "./types";

const Ear = () => (
  <>
    <rect x="-52" y="-34" width="70" height="116" rx="24" fill="#f5b83d" />
    <rect x="-38" y="-10" width="18" height="68" rx="9" fill="#d99a22" />
  </>
);

export const bolt: CharacterArt = {
  id: "bolt",
  name: "Bolt",
  description: "a friendly blue robot with a glowing antenna",
  colors: {
    card: "#cfeafb", limb: "#4b9fcb", foot: "#36779b", brow: "#36779b", lid: "#1f4860", cheek: "#ff9a76",
    lipUpper: "#7d2f55", lipLower: "#96406a",
  },
  behind: (
    <>
      <g transform="translate(226 460)"><g data-part="ear-left"><Ear /></g></g>
      <g transform="translate(774 460) scale(-1 1)"><g data-part="ear-right"><Ear /></g></g>
      <path d="M 500 300 V 204" stroke="#36779b" strokeWidth="18" strokeLinecap="round" />
      <circle data-part="glow" cx="500" cy="180" r="62" fill="#ffe27a" opacity=".2" />
      <circle cx="500" cy="180" r="36" fill="#f5b83d" />
      <circle cx="488" cy="168" r="10" fill="#fff" opacity=".8" />
    </>
  ),
  body: (id) => (
    <>
      <defs>
        <linearGradient id={`${id}-metal`} x2=".5" y2="1">
          <stop offset="0" stopColor="#93d3f3" />
          <stop offset="1" stopColor="#4fa6d3" />
        </linearGradient>
      </defs>
      <rect x="212" y="276" width="576" height="592" rx="128" fill={`url(#${id}-metal)`} />
      <rect x="258" y="330" width="484" height="402" rx="96" fill="#e9f7fd" />
      <path d="M 262 758 H 738" stroke="#3f8fba" strokeWidth="8" strokeLinecap="round" />
      <rect x="372" y="784" width="256" height="58" rx="29" fill="#36779b" />
      <circle cx="418" cy="813" r="17" fill="#ff7a6b" />
      <circle cx="472" cy="813" r="17" fill="#ffd35c" />
      <circle cx="526" cy="813" r="17" fill="#8fe09f" />
      <path d="M 562 813 h 40" stroke="#93d3f3" strokeWidth="12" strokeLinecap="round" />
      {[[270, 800], [730, 800]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="13" fill="#3f8fba" />)}
    </>
  ),
  nose: <path d="M 484 528 h 32 l -16 24 Z" fill="#f5b83d" stroke="#f5b83d" strokeWidth="12" strokeLinejoin="round" />,
};
