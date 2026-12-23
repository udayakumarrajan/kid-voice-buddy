import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

/** Scrolls by touch as usual, with a big bar that is always visible: iPads hide their own. */
export function ScrollArea({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  const grabbed = useRef<{ y: number; top: number } | null>(null);
  const [needed, setNeeded] = useState(false);

  const place = () => {
    const { scrollTop, scrollHeight, clientHeight } = area.current!;
    setNeeded(scrollHeight > clientHeight + 1);
    thumb.current!.style.height = `${(clientHeight / scrollHeight) * 100}%`;
    thumb.current!.style.top = `${(scrollTop / scrollHeight) * 100}%`;
  };

  useEffect(() => {
    const watch = new ResizeObserver(place);
    watch.observe(area.current!);
    watch.observe(area.current!.firstElementChild!);
    return () => watch.disconnect();
  }, []);

  const grab = (e: PointerEvent<HTMLDivElement>) => {
    const { scrollHeight, clientHeight } = area.current!;
    if (e.target !== thumb.current) {
      // A tap on the track jumps there, and the same finger can carry on dragging.
      const at = (e.clientY - e.currentTarget.getBoundingClientRect().top) / clientHeight;
      area.current!.scrollTop = at * scrollHeight - clientHeight / 2;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    grabbed.current = { y: e.clientY, top: area.current!.scrollTop };
  };
  const drag = (e: PointerEvent) => {
    if (!grabbed.current) return;
    const { scrollHeight, clientHeight } = area.current!;
    area.current!.scrollTop = grabbed.current.top + ((e.clientY - grabbed.current.y) * scrollHeight) / clientHeight;
  };
  const release = () => { grabbed.current = null; };

  return (
    <div className="scroll-box">
      <div ref={area} className="scroll-area" onScroll={place}>{children}</div>
      <div className="scroll-track" hidden={!needed} aria-hidden="true"
        onPointerDown={grab} onPointerMove={drag} onPointerUp={release} onPointerCancel={release}>
        <div ref={thumb} className="scroll-thumb" />
      </div>
    </div>
  );
}
