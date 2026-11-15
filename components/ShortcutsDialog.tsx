'use client';

import { useEffect, useRef, useSyncExternalStore } from 'react';
import CircleX from 'kubai-icons-react/icons/circle-x';
import { isTyping } from '@/lib/keys';

const ALT = 'Alt';

const KEYS: { label: string; keys: string[] }[] = [
  { label: 'Add a row', keys: [ALT, 'N'] },
  { label: 'Remove the row you’re in', keys: [ALT, '⌫'] },
  { label: 'Switch mode', keys: [ALT, 'M'] },
  { label: 'Move between cells in the table', keys: ['←', '↑', '↓', '→'] },
  { label: 'Next row; on the last row, add one', keys: ['Enter'] },
  { label: 'Undo clearing the table', keys: [ALT, 'Z'] },
  { label: 'Show these shortcuts', keys: ['?'] },
];

const noopSubscribe = () => () => {};
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

/** The "?" button and the keyboard shortcuts dialog. A native <dialog> traps focus and closes on Escape. */
export default function ShortcutsDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const mac = useSyncExternalStore(noopSubscribe, isMac, () => false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '?' && !isTyping(e) && !ref.current?.open) {
        e.preventDefault();
        ref.current?.showModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <button
        type="button"
        className="icon-btn shortcuts-btn"
        aria-label="Keyboard shortcuts"
        aria-keyshortcuts="Shift+?"
        title="Keyboard shortcuts (?)"
        onClick={() => ref.current?.showModal()}
      >
        <span className="kbd">?</span>
      </button>
      <dialog
        ref={ref}
        className="dialog"
        aria-labelledby="shortcuts-title"
        onClick={(e) => {
          if (e.target === ref.current) ref.current.close();
        }}
      >
        <div className="dialog-head">
          <h2 id="shortcuts-title">Keyboard shortcuts</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current?.close()} data-kubai-trigger>
            <CircleX size={22} trigger="parent" />
          </button>
        </div>
        <div className="dialog-body">
          <dl className="keys">
            {KEYS.map((k) => (
              <div key={k.label} style={{ display: 'contents' }}>
                <dt>{k.label}</dt>
                <dd>
                  {k.keys.map((key) => (
                    <kbd className="kbd" key={key}>
                      {key === ALT && mac ? '⌥' : key}
                    </kbd>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </dialog>
    </>
  );
}
