/** Outline of a soft furry ball: an ellipse whose edge is broken into small curved tufts. */
export function furPath(cx: number, cy: number, rx: number, ry: number, tufts: number, depth: number): string {
  const point = (i: number, grow: number) => {
    const a = (i / tufts) * Math.PI * 2 - Math.PI / 2;
    // A little heavier at the bottom, like a beanbag.
    const sag = 1 + 0.07 * Math.sin(a);
    return [cx + Math.cos(a) * (rx * sag + grow), cy + Math.sin(a) * (ry + grow)] as const;
  };
  const fmt = (p: readonly [number, number]) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
  let d = `M ${fmt(point(0, 0))}`;
  for (let i = 0; i < tufts; i++) {
    const size = depth * (0.7 + 0.5 * Math.abs(Math.sin(i * 2.4)));
    d += ` Q ${fmt(point(i + 0.35, size * 0.9))} ${fmt(point(i + 0.72, size))}`;
    d += ` Q ${fmt(point(i + 0.8, size * 0.2))} ${fmt(point(i + 1, 0))}`;
  }
  return `${d} Z`;
}
