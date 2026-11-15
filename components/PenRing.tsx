'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The signature: a grade circled in pen, the way a marker rings it on an answer sheet. The ring redraws whenever the
 * grade changes. Decorative; the grade itself is announced by the result text.
 */
export default function PenRing({
  children,
  value,
  muted,
  drawOnMount,
  loop,
}: {
  children: React.ReactNode;
  value: string;
  muted?: boolean;
  /** Draw the ring as the page loads (CSS only, so it runs before any script). */
  drawOnMount?: boolean;
  /** Keep drawing it: draw, hold, erase, repeat (CSS only; still under reduced motion). */
  loop?: boolean;
}) {
  const [drawing, setDrawing] = useState(!!drawOnMount);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setDrawing(false);
    const id = requestAnimationFrame(() => setDrawing(true));
    return () => cancelAnimationFrame(id);
  }, [value]);

  return (
    <span className={`ring${loop ? ' is-looping' : drawing ? ' is-drawing' : ''}${muted ? ' is-muted' : ''}`} aria-hidden="true">
      <svg viewBox="0 0 96 84" preserveAspectRatio="none">
        {/* One hand-drawn loop that overshoots its start, as a pen does. */}
        <path
          pathLength={1}
          d="M62 9 C 38 4, 9 16, 7 41 C 5 64, 30 79, 54 77 C 78 75, 92 58, 89 37 C 86 16, 64 5, 41 9 C 33 10.5, 26 15, 21 22"
        />
      </svg>
      <span className="ring-letter">{children}</span>
    </span>
  );
}
