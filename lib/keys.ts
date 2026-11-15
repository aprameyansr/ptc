/** True when a key event comes from a place where the person is typing text. */
export function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  if (!t) return false;
  return t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT';
}

/** Alt (Option on a Mac) plus a key, matched on the physical key so Option's special characters don't get in the way. */
export function isAlt(e: KeyboardEvent | React.KeyboardEvent, code: string): boolean {
  return e.altKey && !e.ctrlKey && !e.metaKey && e.code === code;
}
