/**
 * Spreadsheet-style arrow keys for the calculator tables. Every cell carries data-row (the row id) and data-col (its
 * column); the table's onKeyDown calls `tableArrowKey`.
 *
 * - Up / Down: same column, previous or next row. A <select> keeps Up/Down for choosing its option.
 * - Left / Right: previous or next cell in the row. Inside a text field this only happens when the caret is at that
 *   edge, or when the whole value is selected, so arrows still move through text being edited.
 * - Arriving in a text field selects its contents, so typing replaces the value and the next arrow moves on at once.
 */
export function tableArrowKey<Col extends string>(
  e: React.KeyboardEvent,
  rowIds: string[],
  cols: Col[],
): boolean {
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return false;
  const el = e.target as HTMLElement;
  const id = el.dataset.row;
  const col = el.dataset.col as Col | undefined;
  if (!id || !col) return false;
  const r = rowIds.indexOf(id);
  const c = cols.indexOf(col);
  if (r < 0 || c < 0) return false;

  let toRow = r;
  let toCol = c;
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    if (el.tagName === 'SELECT') return false;
    toRow = r + (e.key === 'ArrowDown' ? 1 : -1);
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    if (el instanceof HTMLInputElement && !atEdge(el, e.key === 'ArrowLeft' ? 'start' : 'end')) return false;
    toCol = c + (e.key === 'ArrowRight' ? 1 : -1);
  } else {
    return false;
  }
  if (toRow < 0 || toRow >= rowIds.length || toCol < 0 || toCol >= cols.length) {
    // At the edge of the table: swallow the key in non-text cells so a select doesn't change value.
    if (!(el instanceof HTMLInputElement)) e.preventDefault();
    return false;
  }
  const target = document.querySelector<HTMLElement>(`[data-row="${rowIds[toRow]}"][data-col="${cols[toCol]}"]`);
  if (!target) return false;
  e.preventDefault();
  focusCell(target);
  return true;
}

function atEdge(input: HTMLInputElement, edge: 'start' | 'end'): boolean {
  const { selectionStart: s, selectionEnd: t, value } = input;
  if (s === null || t === null) return true;
  if (s === 0 && t === value.length) return true; // everything selected (or empty)
  return edge === 'start' ? t === 0 : s === value.length;
}

/** Focuses a cell; a text field gets its contents selected. */
export function focusCell(el: HTMLElement) {
  el.focus();
  if (el instanceof HTMLInputElement) el.select();
}
