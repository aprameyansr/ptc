'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PlusSquare from 'kubai-icons-react/icons/plus-square';
import RotateCcw from 'kubai-icons-react/icons/rotate-ccw';
import Trash from 'kubai-icons-react/icons/trash';
import CircleAlert from 'kubai-icons-react/icons/circle-alert';
import CircleCheck from 'kubai-icons-react/icons/circle-check';
import Odometer from './Odometer';
import PenRing from './PenRing';
import Segmented from './Segmented';
import UndoToast from './UndoToast';
import MobileBar from './MobileBar';
import { useAnnounce } from './useAnnounce';
import {
  GRADE_BANDS,
  letterFor,
  marksNeeded,
  requirementFor,
  summarize,
  type AssessmentInput,
  type GradeMode,
  type Requirement,
} from '@/lib/grade';
import { fixed, floorTo } from '@/lib/numbers';
import { PRESETS, PRESET_ORDER, type PresetId, type PresetRow } from '@/lib/presets';
import { focusCell, tableArrowKey } from '@/lib/table-nav';
import { isAlt } from '@/lib/keys';
import { rowId, usePersisted } from '@/lib/use-persisted';

type Row = AssessmentInput & { final?: boolean };
type Col = 'name' | 'scored' | 'outOf' | 'weight';
const COLS: Col[] = ['name', 'scored', 'outOf', 'weight'];
const NAV_COLS: (Col | 'remove')[] = [...COLS, 'remove'];
const MAX_ROWS = 20;

interface State {
  v: 1;
  preset: PresetId;
  mode: GradeMode;
  /** Target grade's lower bound, e.g. 81 for an A+. */
  target: number;
  rows: Row[];
}

const emptyRow = (id: string, name = '', weight = '', final?: boolean, outOf = ''): Row => ({ id, name, scored: '', outOf, weight, final });

const presetRow = (id: string, r: PresetRow): Row => emptyRow(id, r.name, String(r.weight), r.final, r.outOf === undefined ? '' : String(r.outOf));

function rowsFor(preset: PresetId, mode: GradeMode, makeId: (i: number) => string): Row[] {
  if (preset === 'custom') return [0, 1, 2].map((i) => emptyRow(makeId(i)));
  return PRESETS[preset].rows
    .filter((r) => !(mode === 'needed' && r.final))
    .map((r, i) => presetRow(makeId(i), r));
}

const INITIAL: State = { v: 1, preset: 'theory', mode: 'current', target: 81, rows: rowsFor('theory', 'current', (i) => `g${i}`) };

function isState(v: unknown): v is State {
  const s = v as State;
  return (
    !!s && s.v === 1 && PRESET_ORDER.includes(s.preset) && (s.mode === 'current' || s.mode === 'needed') &&
    GRADE_BANDS.some((b) => b.min === s.target) && Array.isArray(s.rows) && s.rows.length <= MAX_ROWS &&
    s.rows.every((r) => r && typeof r.id === 'string' && ['name', 'scored', 'outOf', 'weight'].every((k) => typeof r[k as keyof Row] === 'string'))
  );
}

const MODE_OPTIONS: { value: GradeMode; label: string }[] = [
  { value: 'current', label: 'My grade so far' },
  { value: 'needed', label: 'What I need' },
];

const hasMarks = (rows: Row[]) => rows.some((r) => r.scored.trim());
const fmtPct = (x: number) => `${fixed(floorTo(x))}%`;
/** A weight as typed: 50% stays 50%, 7.5% stays 7.5%. */
const pct = (x: number) => `${floorTo(x)}%`;

export default function GradeCalculator() {
  const [state, setState] = usePersisted<State>('ptc:grade:v1', INITIAL, isState);
  const { preset, mode, target, rows } = state;
  const [toast, setToast] = useState<{ message: string; snapshot: State } | null>(null);
  const focusNext = useRef<{ id: string; col: Col | 'remove' } | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  const summary = useMemo(() => summarize(rows, mode), [rows, mode]);
  const errorsByRow = useMemo(() => {
    const m = new Map<string, { field: string; message: string }[]>();
    for (const e of summary.errors) m.set(e.rowId, [...(m.get(e.rowId) ?? []), e]);
    return m;
  }, [summary.errors]);
  const valid = summary.errors.length === 0 && !summary.tableError;

  /* ---------------------------------------------------------------- updates */

  const update = useCallback((fn: (s: State) => State) => setState((s) => fn(s)), [setState]);

  const setField = (id: string, col: Col, value: string) =>
    update((s) => ({
      ...s,
      // Renaming or reweighting a row means the table no longer matches the preset.
      preset: col === 'name' || col === 'weight' ? 'custom' : s.preset,
      rows: s.rows.map((r) => (r.id === id ? { ...r, [col]: value } : r)),
    }));

  const addRow = useCallback(() => {
    if (rows.length >= MAX_ROWS) return;
    const id = rowId('g');
    focusNext.current = { id, col: 'name' };
    update((s) => ({ ...s, preset: 'custom', rows: [...s.rows, emptyRow(id)] }));
  }, [rows.length, update]);

  const removeRow = useCallback(
    (id: string) => {
      const i = rows.findIndex((r) => r.id === id);
      const next = rows[i + 1] ?? rows[i - 1];
      focusNext.current = next ? { id: next.id, col: 'remove' } : null;
      if (!next) requestAnimationFrame(() => addRef.current?.focus());
      update((s) => ({ ...s, preset: 'custom', rows: s.rows.filter((r) => r.id !== id) }));
    },
    [rows, update],
  );

  const setMode = useCallback(
    (m: GradeMode) =>
      update((s) => {
        if (s.mode === m) return s;
        let nextRows = s.rows;
        if (s.preset !== 'custom') {
          if (m === 'needed') {
            // The end sem is what's left to plan for; drop it unless it already has marks.
            nextRows = s.rows.filter((r) => !(r.final && !r.scored.trim()));
          } else if (!s.rows.some((r) => r.final)) {
            const fin = PRESETS[s.preset].rows.find((r) => r.final);
            if (fin) nextRows = [...s.rows, presetRow(rowId('g'), fin)];
          }
        }
        return { ...s, mode: m, rows: nextRows };
      }),
    [update],
  );

  function choosePreset(p: PresetId) {
    const snapshot = state;
    const fresh = rowsFor(p, mode, () => rowId('g'));
    // Keep marks already typed for assessments with the same name.
    const byName = new Map(rows.filter((r) => r.name.trim()).map((r) => [r.name.trim().toLowerCase(), r]));
    const merged = fresh.map((r) => {
      const old = byName.get(r.name.toLowerCase());
      // The new preset's "out of" wins; without one, keep the old row's if marks were typed against it.
      return old ? { ...r, scored: old.scored, outOf: r.outOf || (old.scored.trim() ? old.outOf : '') } : r;
    });
    update((s) => ({ ...s, preset: p, rows: merged }));
    if (hasMarks(rows)) setToast({ message: `Switched to ${PRESETS[p].label}`, snapshot });
  }

  function startOver() {
    const snapshot = state;
    update((s) => ({ ...s, rows: rowsFor(s.preset, s.mode, () => rowId('g')) }));
    setToast({ message: 'Table cleared', snapshot });
  }

  const undo = useCallback(() => {
    if (!toast) return;
    setState(toast.snapshot);
    setToast(null);
  }, [toast, setState]);
  const dismiss = useCallback(() => setToast(null), []);

  /* ---------------------------------------------------------------- focus + keyboard */

  useEffect(() => {
    const f = focusNext.current;
    if (!f) return;
    focusNext.current = null;
    document.querySelector<HTMLElement>(`[data-row="${f.id}"][data-col="${f.col}"]`)?.focus();
  }, [rows]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return; // not behind the shortcuts dialog
      if (isAlt(e, 'KeyN')) {
        e.preventDefault();
        addRow();
      } else if (isAlt(e, 'KeyM')) {
        e.preventDefault();
        setMode(mode === 'current' ? 'needed' : 'current');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addRow, setMode, mode]);

  function onTableKey(e: React.KeyboardEvent<HTMLUListElement>) {
    const el = e.target as HTMLElement;
    const id = el.dataset.row;
    const col = el.dataset.col as Col | 'remove' | undefined;
    if (!id || !col) return;
    const i = rows.findIndex((r) => r.id === id);
    if (isAlt(e, 'Backspace')) {
      e.preventDefault();
      removeRow(id);
      return;
    }
    if (tableArrowKey(e, rows.map((r) => r.id), NAV_COLS)) return;
    if (col === 'remove' || e.key !== 'Enter') return;
    // Enter: down a row in the same column; on the last row, along the row, then a new row.
    e.preventDefault();
    const cell = (rid: string, c: string) => document.querySelector<HTMLElement>(`[data-row="${rid}"][data-col="${c}"]`);
    if (i < rows.length - 1) {
      const el2 = cell(rows[i + 1].id, col);
      if (el2) focusCell(el2);
    } else if (col === COLS[COLS.length - 1]) addRow();
    else {
      const el2 = cell(id, COLS[COLS.indexOf(col) + 1]);
      if (el2) focusCell(el2);
    }
  }

  /* ---------------------------------------------------------------- result */

  const requirements = useMemo(
    () => new Map(GRADE_BANDS.filter((b) => b.grade !== 'F').map((b) => [b.min, requirementFor(b.min, summary.earned, summary.remainingWeight)])),
    [summary.earned, summary.remainingWeight],
  );
  const targetBand = GRADE_BANDS.find((b) => b.min === target)!;
  const req = requirements.get(target)!;

  let caption: string;
  let figure: string | null = null;
  let figureLabel = '';
  let ringValue = '';
  let ringMuted = false;
  let note: React.ReactNode = null;

  if (mode === 'current') {
    caption = summary.gradedWeight >= 100 ? 'Final grade' : 'Grade so far';
    if (valid && summary.current !== null) {
      figure = fixed(floorTo(summary.current));
      ringValue = letterFor(summary.current);
      figureLabel = `${caption}: ${figure} percent, ${ringValue}`;
      note =
        summary.gradedWeight >= 100 ? (
          <>Every assessment is graded.</>
        ) : (
          <>
            Based on the <strong>{pct(summary.gradedWeight)}</strong> of the course graded so far. Switch to “What I
            need” to see what the rest needs.
          </>
        );
    } else {
      ringMuted = true;
      note = summary.errors.length || summary.tableError ? 'Fix the highlighted fields to see your grade.' : 'Type your marks and what each is out of.';
    }
  } else {
    caption = `Needed on the remaining ${pct(summary.remainingWeight)}`;
    ringValue = targetBand.grade;
    if (!valid) {
      ringMuted = true;
      note = 'Fix the highlighted fields to see what you need.';
    } else if (req.kind === 'needs') {
      figure = fixed(req.percent);
      figureLabel = `${req.percent} percent needed for ${targetBand.grade}`;
      note = (
        <>
          Average at least <strong>{fixed(req.percent)}%</strong> across everything not graded yet to finish with{' '}
          <strong>{targetBand.grade}</strong>. The best you can still reach is {fmtPct(summary.bestPossible)} ({letterFor(summary.bestPossible)}).
        </>
      );
    } else {
      ringMuted = req.kind !== 'secured';
      note =
        req.kind === 'secured' ? (
          <>
            You’ve secured <strong>{targetBand.grade}</strong>: even a 0 on everything left keeps you at {fmtPct(summary.worstPossible)}.
          </>
        ) : req.kind === 'missed' ? (
          <>Everything is graded and the course ended at {fmtPct(summary.earned)} ({letterFor(summary.earned)}).</>
        ) : (
          <>
            Out of reach: full marks on everything left would end at {fmtPct(summary.bestPossible)} ({letterFor(summary.bestPossible)}).
          </>
        );
    }
  }

  // Per-assessment marks for what's left, when the target is reachable.
  const upcoming = summary.assessments.filter((a) => a.scored === null);
  const listedUpcoming = upcoming.reduce((s, a) => s + a.weight, 0);
  const unlisted = Math.max(0, Math.round((summary.remainingWeight - listedUpcoming) * 1e6) / 1e6);

  const announce = useAnnounce(
    figure ? `${figureLabel}.` : typeof note === 'string' ? note : req.kind === 'secured' ? `${targetBand.grade} secured.` : req.kind === 'out-of-reach' ? `${targetBand.grade} is out of reach.` : '',
  );

  const meterState = summary.totalWeight > 100 + 1e-6 ? 'over' : Math.abs(summary.totalWeight - 100) < 1e-6 ? 'full' : 'part';

  return (
    <MotionConfig reducedMotion="user">
      <div className="workspace">
        <section aria-labelledby="table-title">
          <h2 id="table-title" className="visually-hidden">
            Your assessments
          </h2>
          <div className="controls">
            <div className="control control-mode">
              <span className="control-label" id="mode-label">
                Show
              </span>
              <Segmented label="Show" options={MODE_OPTIONS} value={mode} onChange={setMode} />
            </div>
            <div className="control control-preset">
              <label className="control-label" htmlFor="preset">
                Course type
              </label>
              <div className="select-wrap">
                <select id="preset" className="select" value={preset} onChange={(e) => choosePreset(e.target.value as PresetId)}>
                  {PRESET_ORDER.map((p) => (
                    <option key={p} value={p}>
                      {PRESETS[p].label}
                    </option>
                  ))}
                </select>
                <Chevron />
              </div>
            </div>
          </div>

          <div className="sheet-head grade-cols" aria-hidden="true">
            <span>Assessment</span>
            <span className="is-num">Marks</span>
            <span className="is-num">Out of</span>
            <span className="is-num">Weight %</span>
            <span />
          </div>
          <ul className="rows" onKeyDown={onTableKey} aria-label="Assessments">
            <AnimatePresence initial={false} mode="popLayout">
              {rows.map((r, i) => {
                const errs = errorsByRow.get(r.id) ?? [];
                const name = r.name.trim() || `row ${i + 1}`;
                const errFor = (f: string) => errs.find((e) => e.field === f);
                const describe = (f: string) => (errFor(f) ? `${r.id}-${f}-err` : undefined);
                return (
                  <motion.li
                    key={r.id}
                    layout="position"
                    className="row grade-cols"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
                    exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } }}
                    transition={{ layout: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
                  >
                    <div className="row-field f-name">
                      <span className="field-label" aria-hidden="true">Assessment</span>
                      <input
                        className="input"
                        data-row={r.id}
                        data-col="name"
                        aria-label={`Assessment name, row ${i + 1}`}
                        placeholder={`Assessment ${i + 1}`}
                        value={r.name}
                        maxLength={40}
                        autoComplete="off"
                        onChange={(e) => setField(r.id, 'name', e.target.value)}
                      />
                    </div>
                    {(['scored', 'outOf', 'weight'] as const).map((col) => (
                      <div className="row-field" key={col}>
                        <span className="field-label" aria-hidden="true">
                          {col === 'scored' ? 'Marks' : col === 'outOf' ? 'Out of' : 'Weight %'}
                        </span>
                        <input
                          className="input is-num"
                          data-row={r.id}
                          data-col={col}
                          inputMode="decimal"
                          enterKeyHint={i === rows.length - 1 && col === 'weight' ? 'done' : 'next'}
                          autoComplete="off"
                          aria-label={`${col === 'scored' ? 'Marks scored' : col === 'outOf' ? 'Out of' : 'Weight in percent'}, ${name}`}
                          aria-invalid={errFor(col) ? true : undefined}
                          aria-describedby={describe(col)}
                          placeholder={col === 'scored' ? (mode === 'needed' ? 'Not yet' : '') : ''}
                          value={r[col]}
                          onChange={(e) => setField(r.id, col, e.target.value)}
                        />
                      </div>
                    ))}
                    <button
                      type="button"
                      className="icon-btn row-remove"
                      data-row={r.id}
                      data-col="remove"
                      aria-label={`Remove ${name}`}
                      title="Remove row (Alt+Backspace)"
                      onClick={() => removeRow(r.id)}
                      data-kubai-trigger
                    >
                      <Trash size={20} trigger="parent" />
                    </button>
                    {errs.length > 0 && (
                      <div className="row-errors">
                        {errs.map((e) => (
                          <p className="field-error" key={e.field} id={`${r.id}-${e.field}-err`}>
                            <CircleAlert size={16} trigger="none" />
                            {e.message}
                          </p>
                        ))}
                      </div>
                    )}
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>

          {summary.tableError && (
            <p className="table-error" role="alert">
              <CircleAlert size={18} trigger="none" />
              {summary.tableError}
            </p>
          )}

          <div className="sheet-foot">
            <div className="left">
              <button ref={addRef} type="button" className="btn" onClick={addRow} disabled={rows.length >= MAX_ROWS} data-kubai-trigger aria-keyshortcuts="Alt+N">
                <PlusSquare size={20} trigger="parent" />
                Add assessment
                <kbd className="kbd">Alt N</kbd>
              </button>
              <button type="button" className="btn btn--quiet" onClick={startOver} data-kubai-trigger>
                <RotateCcw size={20} trigger="parent" />
                Start over
              </button>
            </div>
            <div className="meter" data-state={meterState}>
              <span className="meter-text num">
                Weights <strong>{pct(summary.totalWeight)}</strong> of 100%
              </span>
              <span className="meter-track" aria-hidden="true">
                <span className="meter-fill" style={{ transform: `scaleX(${Math.min(1, summary.totalWeight / 100)})` }} />
              </span>
            </div>
          </div>
          {rows.length >= MAX_ROWS && <p className="hint" style={{ marginTop: 8 }}>That’s the most rows the table takes.</p>}
        </section>

        <aside className="result" aria-labelledby="result-title" id="result">
          <div className="result-card">
            <h2 id="result-title" className="result-caption">
              {caption}
            </h2>
            <div className="result-figure-row">
              <p className={`result-figure${figure ? '' : ' is-empty'}`}>
                {figure ? (
                  <>
                    <Odometer value={figure} label={figureLabel} />
                    <span className="unit" aria-hidden="true">%</span>
                  </>
                ) : mode === 'needed' && valid && req.kind === 'secured' ? (
                  <span className="figure-word">Secured</span>
                ) : mode === 'needed' && valid && (req.kind === 'out-of-reach' || req.kind === 'missed') ? (
                  <span className="figure-word">Out of reach</span>
                ) : (
                  <span className="figure-word">No result yet</span>
                )}
              </p>
              {ringValue && (
                <PenRing value={`${mode}${ringValue}`} muted={ringMuted}>
                  {ringValue}
                </PenRing>
              )}
            </div>
            <p className="result-note">{note}</p>

            {mode === 'needed' && valid && req.kind === 'needs' && (upcoming.length > 0 || unlisted > 0) && (
              <ul className="needs-list" aria-label="Marks needed on each remaining assessment">
                {upcoming.map((a) => (
                  <li key={a.id}>
                    <span>{a.name || 'Unnamed assessment'}</span>
                    <span>{a.outOf !== null ? `${fixed(marksNeeded(req.exact, a.outOf))} of ${a.outOf}` : `${fixed(req.percent)}%`}</span>
                  </li>
                ))}
                {unlisted > 0 && (
                  <li>
                    <span>{preset !== 'custom' ? 'End sem' : 'Not in the table'} ({pct(unlisted)})</span>
                    <span>{fixed(req.percent)}%</span>
                  </li>
                )}
              </ul>
            )}

            <div className="scale">
              <h3 className="scale-title" id="scale-title">
                {mode === 'needed' ? 'Aiming for' : 'Grade scale'}
              </h3>
              {mode === 'needed' ? (
                <TargetPicker requirements={requirements} target={target} valid={valid} onChange={(t) => update((s) => ({ ...s, target: t }))} />
              ) : (
                <ul className="scale-list" aria-labelledby="scale-title">
                  {GRADE_BANDS.map((b) => {
                    const here = valid && summary.current !== null && letterFor(summary.current) === b.grade;
                    return (
                      <li key={b.grade} className={`scale-row${here ? ' is-here' : ''}`}>
                        <span className="g">{b.grade}</span>
                        <span className="band">{b.grade === 'F' ? 'Below 41' : `${b.min} to ${b.max}`}</span>
                        <span className="val">{here && <span className="tag tag--in">You’re here</span>}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        </aside>
      </div>

      <MobileBar
        targetId="result"
        label={caption}
        value={figure ? `${figure}%` : mode === 'needed' && valid && req.kind === 'secured' ? 'Secured' : null}
        extra={figure ? ringValue : undefined}
      />
      <UndoToast message={toast?.message ?? null} onUndo={undo} onDismiss={dismiss} returnFocusTo={addRef} />
      {announce}
    </MotionConfig>
  );
}

function TargetPicker({
  requirements,
  target,
  valid,
  onChange,
}: {
  requirements: Map<number, Requirement>;
  target: number;
  valid: boolean;
  onChange: (t: number) => void;
}) {
  const bands = GRADE_BANDS.filter((b) => b.grade !== 'F');
  const ref = useRef<HTMLDivElement>(null);

  function onKeyDown(e: React.KeyboardEvent) {
    const i = bands.findIndex((b) => b.min === target);
    let next = -1;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = Math.min(bands.length - 1, i + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = Math.max(0, i - 1);
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = bands.length - 1;
    if (next < 0) return;
    e.preventDefault();
    onChange(bands[next].min);
    ref.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  }

  return (
    <div className="scale-list" role="radiogroup" aria-labelledby="scale-title" ref={ref} onKeyDown={onKeyDown}>
      {bands.map((b) => {
        const r = requirements.get(b.min)!;
        const on = b.min === target;
        return (
          <button
            key={b.grade}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className="scale-row"
            onClick={() => onChange(b.min)}
          >
            <span className="g">{b.grade}</span>
            <span className="band">{`${b.min} to ${b.max}`}</span>
            <span className="val">
              {!valid ? null : r.kind === 'secured' ? (
                <span className="tag tag--in">
                  <CircleCheck size={14} trigger="none" /> Secured
                </span>
              ) : r.kind === 'needs' ? (
                <span className="num">Needs {fixed(r.percent)}%</span>
              ) : (
                <span className="tag tag--out">Out of reach</span>
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Chevron() {
  return (
    <svg className="chev" width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
