import { memo } from "react";

/** Steady scatter: the same number always gives the same spot, 0 to 1. */
const scatter = (i: number) => {
  const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

const STARS = Array.from({ length: 34 }, (_, i) => ({
  x: scatter(i) * 1600, y: 20 + scatter(i + 50) * 440, r: 2 + ((i * 7) % 4), delay: (i * 0.37) % 4,
}));
const FIREFLIES = Array.from({ length: 12 }, (_, i) => ({
  x: 90 + scatter(i + 100) * 1420, y: 640 + scatter(i + 150) * 380, delay: (i * 0.83) % 6,
}));

/** Dusk meadow that fills the screen in either orientation. */
export const Meadow = memo(function Meadow() {
  return (
    <svg className="meadow" viewBox="0 0 1600 1200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop offset="0" stopColor="#123c52" />
          <stop offset=".45" stopColor="#1f6f78" />
          <stop offset=".75" stopColor="#7fb99a" />
        </linearGradient>
      </defs>
      <rect width="1600" height="1200" fill="url(#sky)" />
      {STARS.map((s, i) => (
        <circle key={i} className="star" cx={s.x} cy={s.y} r={s.r} fill="#fff3cf" style={{ animationDelay: `-${s.delay}s` }} />
      ))}
      <g>
        <circle cx="1080" cy="250" r="92" fill="#fff0c9" />
        <circle cx="1052" cy="226" r="17" fill="#f0dba6" />
        <circle cx="1108" cy="282" r="24" fill="#f0dba6" />
        <circle cx="1112" cy="212" r="10" fill="#f0dba6" />
      </g>
      <path d="M 0 760 Q 260 560 560 720 T 1130 690 T 1600 730 V 1200 H 0 Z" fill="#3c8a78" />
      <path d="M 0 880 Q 330 720 760 850 T 1600 820 V 1200 H 0 Z" fill="#256b62" />
      <path d="M 0 1010 Q 420 900 860 975 T 1600 960 V 1200 H 0 Z" fill="#174f4d" />
      {[180, 330, 520, 1070, 1260, 1450].map((x, i) => (
        <g key={x} transform={`translate(${x} ${1010 + (i % 3) * 34}) scale(${0.8 + (i % 2) * 0.35})`}>
          <path d="M 0 60 Q 6 24 0 0" stroke="#2f8a74" strokeWidth="7" fill="none" strokeLinecap="round" />
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cy="-17" rx="10" ry="16" transform={`rotate(${a})`} fill={i % 2 ? "#ffb7c5" : "#fff3cf"} />
          ))}
          <circle r="9" fill="#ff8a5c" />
        </g>
      ))}
      {FIREFLIES.map((f, i) => (
        <circle key={i} className="firefly" cx={f.x} cy={f.y} r="6" fill="#ffe88a" style={{ animationDelay: `-${f.delay}s` }} />
      ))}
    </svg>
  );
});
