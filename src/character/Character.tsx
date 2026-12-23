import { useEffect, useRef, type PointerEvent } from "react";
import { Figure } from "./Figure";
import type { CharacterArt } from "./art";
import { CharacterRig, type RigInput } from "./rig";

interface Props {
  art: CharacterArt;
  input: RigInput;
  onPoke(): void;
  onPet(): void;
}

/** Pointer travel, in pixels, that counts as a stroke rather than a tap. */
const PET_DISTANCE = 120;

/** The live, animated character. Give it a `key` per character so the rig starts fresh on a switch. */
export function Character({ art, input, onPoke, onPet }: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const stroke = useRef({ distance: 0, x: 0, y: 0, down: false, petted: false });

  useEffect(() => {
    const rig = new CharacterRig(svg.current!, input);
    let last = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      rig.update(now / 1000, Math.min(0.05, Math.max(0.001, (now - last) / 1000)));
      last = now;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [input]);

  const down = (e: PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    stroke.current = { distance: 0, x: e.clientX, y: e.clientY, down: true, petted: false };
  };
  const move = (e: PointerEvent) => {
    const s = stroke.current;
    if (!s.down) return;
    s.distance += Math.hypot(e.clientX - s.x, e.clientY - s.y);
    s.x = e.clientX;
    s.y = e.clientY;
    if (s.distance > PET_DISTANCE) {
      s.petted = true;
      s.distance = 0;
      onPet();
    }
  };
  const up = () => {
    if (stroke.current.down && !stroke.current.petted) onPoke();
    stroke.current.down = false;
  };
  const cancel = () => { stroke.current.down = false; };

  return (
    <svg ref={svg} className="buddy" viewBox="60 80 880 860" role="img" aria-label={`${art.name}, ${art.description}`}>
      <ellipse data-part="shadow" cx="500" cy="890" rx="250" ry="26" fill="#0c3238" opacity=".35" />
      <g data-part="all" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
        <Figure art={art} />
      </g>
    </svg>
  );
}
