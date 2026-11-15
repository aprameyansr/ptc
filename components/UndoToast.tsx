'use client';

import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { isAlt } from '@/lib/keys';

/**
 * A short message with an Undo button. It closes after 8 seconds, but the timer waits while the pointer is over it or
 * it has keyboard focus (WCAG 2.2.1). Alt+Z undoes from anywhere. If it closes while focused, focus moves to
 * `returnFocusTo` instead of being lost.
 */
export default function UndoToast({
  message,
  onUndo,
  onDismiss,
  returnFocusTo,
}: {
  message: string | null;
  onUndo: () => void;
  onDismiss: () => void;
  returnFocusTo?: React.RefObject<HTMLElement | null>;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const paused = hovered || focused;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!message) return;
    const onKey = (e: KeyboardEvent) => {
      if (isAlt(e, 'KeyZ')) {
        e.preventDefault();
        onUndo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [message, onUndo]);

  useEffect(() => {
    if (!message || paused) return;
    const timer = window.setTimeout(onDismiss, 8000);
    return () => window.clearTimeout(timer);
  }, [message, paused, onDismiss]);

  // Reset after closing (focus is handed back in onExitComplete below).
  useEffect(() => {
    if (message) return;
    // Clear the pause flags once the toast has closed, ready for the next one.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHovered(false);
    setFocused(false);
  }, [message]);

  function undo() {
    const hadFocus = !!ref.current?.contains(document.activeElement);
    onUndo();
    if (hadFocus) requestAnimationFrame(() => returnFocusTo?.current?.focus());
  }

  return (
    <div className="toast-region" role="status" aria-live="polite">
      <AnimatePresence
        onExitComplete={() => {
          if (document.activeElement === document.body) returnFocusTo?.current?.focus();
        }}
      >
        {message && (
          <motion.div
            ref={ref}
            className="toast"
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, y: 4, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } }}
            onPointerEnter={() => setHovered(true)}
            onPointerLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
            }}
          >
            <span>{message}</span>
            <button type="button" className="btn" onClick={undo}>
              Undo
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
