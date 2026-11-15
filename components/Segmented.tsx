'use client';

import { useEffect, useRef } from 'react';

/**
 * A segmented control built as a radio group: Tab reaches the selected option, arrow keys move and select, Home and
 * End jump to the ends. Pressing a segment squishes its neighbours (see .seg in globals.css).
 */
export default function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  id,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  // iOS Safari only applies :active when a touch listener exists.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const noop = () => {};
    el.addEventListener('touchstart', noop, { passive: true });
    return () => el.removeEventListener('touchstart', noop);
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    const i = options.findIndex((o) => o.value === value);
    let next = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (i + 1) % options.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (i - 1 + options.length) % options.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = options.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(options[next].value);
    ref.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  }

  return (
    <div className="seg" role="radiogroup" aria-label={label} ref={ref} onKeyDown={onKeyDown} id={id}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
