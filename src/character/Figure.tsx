import { memo, useId } from "react";
import { REST } from "../lipsync/visemes";
import type { CharacterArt } from "./art";
import { mouthPaths } from "./mouthPaths";

const ARM = "M -34 -8 C -46 50 -40 120 -6 142 C 32 150 50 110 44 58 C 42 22 32 -8 0 -22 Z";
const RESTING = mouthPaths(REST, 0.7);

function Eye({ side, x, art }: { side: "left" | "right"; x: number; art: CharacterArt }) {
  return (
    <g transform={art.eyes ? `translate(${500 + (x - 500) * 1.04} 466) scale(.9)` : `translate(${x} 452)`}>
      <g data-part={`eye-${side}`}>
        <ellipse rx="72" ry="80" fill="#fffaf0" stroke={art.colors.brow} strokeOpacity=".25" strokeWidth="5" />
        <g data-part={`pupil-${side}`}>
          {art.eyes && <circle r="58" fill={art.eyes.iris} />}
          {art.eyes && <path d="M -40 20 A 45 45 0 0 0 40 20 Q 0 38 -40 20 Z" fill={art.eyes.glow} />}
          <circle r={art.eyes ? 37 : 45} fill="#2b1838" />
          <circle cx="-14" cy="-17" r="15" fill="#fff" />
          <circle cx="16" cy="16" r="7" fill="#fff" opacity=".75" />
        </g>
        {art.eyes?.lashes && (
          <path transform={side === "left" ? undefined : "scale(-1 1)"} fill="none" stroke={art.colors.lid} strokeWidth="11" strokeLinecap="round"
            d="M -74 -8 C -66 -62 -34 -82 0 -82 C 34 -82 62 -64 71 -20 M -72 -22 L -96 -36 M -62 -48 L -82 -68" />
        )}
      </g>
      <path data-part={`shut-${side}`} fill="none" stroke={art.colors.lid} strokeWidth="13" strokeLinecap="round" />
      <path data-part={`brow-${side}`} transform="translate(0 -98)" d="M -42 0 Q 0 -20 42 0" fill="none"
        stroke={art.colors.brow} strokeWidth="15" strokeLinecap="round" />
    </g>
  );
}

function Mouth({ id, art }: { id: string; art: CharacterArt }) {
  return (
    <g transform="translate(500 628)">
      <defs><clipPath id={`${id}-mouth`}><path data-part="mouth-clip" /></clipPath></defs>
      <path data-part="mouth-hole" fill="#4a0f2a" />
      <g data-part="mouth-inside" clipPath={`url(#${id}-mouth)`}>
        <rect data-part="teeth-lower" x="-52" width="104" height="26" rx="12" fill="#f6e9dc" />
        <g data-part="tongue">
          <ellipse rx="68" ry="36" fill="#ff7f93" />
          <path d="M 0 -26 V 12" stroke="#e25f7a" strokeWidth="6" strokeLinecap="round" />
        </g>
        <g data-part="teeth-upper">
          <rect x="-92" y="-14" width="184" height="42" rx="17" fill="#fffaf0" />
          <path d="M 0 -12 V 25" stroke="#eadccf" strokeWidth="4" />
        </g>
      </g>
      <path data-part="lip-lower" d={RESTING.lowerLip} fill="none" stroke={art.colors.lipLower} strokeWidth="17" strokeLinecap="round" />
      <path data-part="lip-upper" d={RESTING.upperLip} fill="none" stroke={art.colors.lipUpper} strokeWidth="15" strokeLinecap="round" />
    </g>
  );
}

/** Draws a character standing still. The rig animates the `data-part` pieces. */
export const Figure = memo(function Figure({ art }: { art: CharacterArt }) {
  const id = `${art.id}${useId().replace(/\W/g, "")}`;
  const { colors, arms = { x: 274, y: 610, scale: 1, sleeve: "" } } = art;
  const sleeve = arms.sleeve && <ellipse cy="4" rx="58" ry="46" fill={arms.sleeve} />;
  return (
    <>
      {art.behind}
      <ellipse cx="396" cy="868" rx="82" ry="36" fill={colors.foot} />
      <ellipse cx="604" cy="868" rx="82" ry="36" fill={colors.foot} />
      {art.body(id)}
      <g data-part="face">
        <ellipse data-part="cheek-left" cx="300" cy="580" rx="50" ry="34" fill={colors.cheek} opacity=".4" />
        <ellipse data-part="cheek-right" cx="700" cy="580" rx="50" ry="34" fill={colors.cheek} opacity=".4" />
        <Eye side="left" x={398} art={art} />
        <Eye side="right" x={602} art={art} />
        {art.nose}
        <Mouth id={id} art={art} />
      </g>
      <g transform={`translate(${500 - arms.x} ${arms.y}) scale(${arms.scale})`}><path data-part="arm-left" d={ARM} fill={colors.limb} />{sleeve}</g>
      <g transform={`translate(${500 + arms.x} ${arms.y}) scale(${-arms.scale} ${arms.scale})`}><path data-part="arm-right" d={ARM} fill={colors.limb} />{sleeve}</g>
    </>
  );
});
