'use client';

import { useEffect, useState } from 'react';

/**
 * A polite live region for results that change as you type. It waits until typing pauses, so a screen reader hears
 * the settled result once instead of every keystroke.
 */
export function useAnnounce(text: string, delay = 900) {
  const [spoken, setSpoken] = useState('');
  useEffect(() => {
    const t = window.setTimeout(() => setSpoken(text), delay);
    return () => window.clearTimeout(t);
  }, [text, delay]);
  return (
    <p className="visually-hidden" aria-live="polite" aria-atomic="true">
      {spoken}
    </p>
  );
}
