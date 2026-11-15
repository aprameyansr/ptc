'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * State saved to localStorage under `key`. The first render uses `initial` (so server and client HTML match), then
 * the saved value is loaded. `validate` guards against old or hand-edited data: anything it rejects is ignored.
 * Storage that is blocked or full is ignored too; the calculator still works, it just won't remember.
 */
export function usePersisted<T>(key: string, initial: T, validate: (v: unknown) => v is T) {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const validateRef = useRef(validate);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        // Loading saved data once after mount is the point of this hook.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        if (validateRef.current(parsed)) setValue(parsed);
      }
    } catch {
      /* unreadable: start fresh */
    }
    setLoaded(true);
  }, [key]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage blocked or full */
    }
  }, [key, value, loaded]);

  return [value, setValue, loaded] as const;
}

let counter = 0;
/** A short unique id for a new table row. */
export function rowId(prefix: string) {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}
