'use client';

import { useEffect, useState } from 'react';

/**
 * On phones and tablets the result sits below the table. This bar keeps the answer on screen while the result is
 * scrolled out of view; tapping it jumps to the full result.
 */
export default function MobileBar({ targetId, label, value, extra }: { targetId: string; label: string; value: string | null; extra?: string }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = document.getElementById(targetId);
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [targetId]);

  const visible = show && value !== null;
  return (
    <div className="mobile-bar" data-show={visible} aria-hidden={!visible}>
      <a href={`#${targetId}`} tabIndex={visible ? 0 : -1}>
        <span className="mb-label">{label}</span>
        <span className="mb-value">
          {value}
          {extra && <small>{extra}</small>}
        </span>
      </a>
    </div>
  );
}
