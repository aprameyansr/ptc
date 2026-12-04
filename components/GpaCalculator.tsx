'use client';

import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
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
  computeCgpa,
  computeGpa,
  GPA_GRADES,
  GRADE_POINTS,
  nearestGradeAtOrAbove,
  PLAN_GRADES,
  predict,
  type GpaGrade,
  type PredictField,
} from '@/lib/gpa';
import { fixed, floorTo } from '@/lib/numbers';
import { isAlt } from '@/lib/keys';
import { rowId, usePersisted } from '@/lib/use-persisted';
import { focusCell, tableArrowKey } from '@/lib/table-nav';

type Mode = 'semester' | 'cgpa' | 'plan';
type Col = 'name' | 'credits' | 'grade' | 'allowed';
const MAX_ROWS = 20;

interface Course {
  id: string;
  name: string;
  credits: string;
  grade: GpaGrade;
  allowed: GpaGrade[];
}

interface State {
  v: 1;
  mode: Mode;
  currentCgpa: string;
  completedCredits: string;
  targetCgpa: string;
  courses: Course[];
}

const newCourse = (id: string): Course => ({ id, name: '', credits: '', grade: 'O', allowed: [...PLAN_GRADES] });

const INITIAL: State = {
  v: 1,
  mode: 'semester',
  currentCgpa: '',
  completedCredits: '',
  targetCgpa: '',
  courses: [0, 1, 2, 3].map((i) => newCourse(`c${i}`)),
};

function isState(v: unknown): v is State {
  const s = v as State;
  return (
    !!s && s.v === 1 && MODE_OPTIONS.some((o) => o.value === s.mode) &&
    [s.currentCgpa, s.completedCredits, s.targetCgpa].every((x) => typeof x === 'string') &&
    Array.isArray(s.courses) && s.courses.length <= MAX_ROWS &&
    s.courses.every(
      (c) => c && typeof c.id === 'string' && typeof c.name === 'string' && typeof c.credits === 'string' &&
        GPA_GRADES.includes(c.grade) && Array.isArray(c.allowed) && c.allowed.every((g) => PLAN_GRADES.includes(g)),
    )
  );
}

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'semester', label: 'Semester GPA' },
  { value: 'cgpa', label: 'CGPA' },
  { value: 'plan', label: 'Plan my CGPA' },
];

/** The grade an average sits at: 8.43 is an A average, 10 is O. */
function gradeAtOrBelow(avg: number): GpaGrade {
  for (const g of GPA_GRADES) if (avg >= GRADE_POINTS[g]) return g;
  return 'F';
}

const GPA_FIELDS: { key: PredictField; label: string; placeholder: string; inSentence: string }[] = [
  { key: 'currentCgpa', label: 'Current CGPA', placeholder: 'e.g. 8.2', inSentence: 'your current CGPA' },
  { key: 'completedCredits', label: 'Credits completed', placeholder: 'e.g. 80', inSentence: 'the credits you’ve completed' },
  { key: 'targetCgpa', label: 'Target CGPA', placeholder: 'e.g. 8.5', inSentence: 'your target CGPA' },
];

export default function GpaCalculator() {
  const [state, setState] = usePersisted<State>('ptc:gpa:v1', INITIAL, isState);
  const { mode, courses } = state;
  const isPlan = mode === 'plan';
  const [toast, setToast] = useState<{ message: string; snapshot: State } | null>(null);
  const focusNext = useRef<{ id: string; col: Col | 'remove' } | null>(null);
  const addRef = useRef<HTMLButtonElement>(null);

  const update = useCallback((fn: (s: State) => State) => setState((s) => fn(s)), [setState]);
  const setCourse = (id: string, patch: Partial<Course>) =>
    update((s) => ({ ...s, courses: s.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)) }));

  const addRow = useCallback(() => {
    if (courses.length >= MAX_ROWS) return;
    const id = rowId('c');
    focusNext.current = { id, col: 'name' };
    update((s) => ({ ...s, courses: [...s.courses, newCourse(id)] }));
  }, [courses.length, update]);

  const removeRow = useCallback(
    (id: string) => {
      const i = courses.findIndex((c) => c.id === id);
      const next = courses[i + 1] ?? courses[i - 1];
      focusNext.current = next ? { id: next.id, col: 'remove' } : null;
      if (!next) requestAnimationFrame(() => addRef.current?.focus());
      update((s) => ({ ...s, courses: s.courses.filter((c) => c.id !== id) }));
    },
    [courses, update],
  );

  const setMode = useCallback((m: Mode) => update((s) => ({ ...s, mode: m })), [update]);

  function startOver() {
    const snapshot = state;
    update((s) => ({ ...INITIAL, mode: s.mode, courses: [0, 1, 2, 3].map(() => newCourse(rowId('c'))) }));
    setToast({ message: 'Everything cleared', snapshot });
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
  }, [courses]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return; // not behind the shortcuts dialog
      if (isAlt(e, 'KeyN')) {
        e.preventDefault();
        addRow();
      } else if (isAlt(e, 'KeyM')) {
        e.preventDefault();
        const i = MODE_OPTIONS.findIndex((o) => o.value === mode);
        setMode(MODE_OPTIONS[(i + 1) % MODE_OPTIONS.length].value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addRow, setMode, mode]);

  const cols: Col[] = ['name', 'credits', isPlan ? 'allowed' : 'grade'];
  const colClass = isPlan ? 'plan-cols' : 'gpa-cols';

  function onTableKey(e: React.KeyboardEvent<HTMLUListElement>) {
    const el = e.target as HTMLElement;
    const id = el.dataset.row;
    const col = el.dataset.col as Col | 'remove' | undefined;
    if (!id || !col) return;
    const i = courses.findIndex((c) => c.id === id);
    if (isAlt(e, 'Backspace')) {
      e.preventDefault();
      removeRow(id);
      return;
    }
    if (tableArrowKey(e, courses.map((c) => c.id), [...cols, 'remove'])) return;
    if (col === 'remove' || col === 'grade') return;
    const focusAt = (rowIdx: number, c: Col) => {
      const r = courses[rowIdx];
      if (!r) return false;
      e.preventDefault();
      const target = document.querySelector<HTMLElement>(`[data-row="${r.id}"][data-col="${c}"]`);
      if (target) focusCell(target);
      return true;
    };
    if (e.key === 'Enter' && el.tagName === 'INPUT') {
      e.preventDefault();
      if (i === courses.length - 1) {
        const nextCol = cols[cols.indexOf(col) + 1];
        if (nextCol) focusAt(i, nextCol);
        else addRow();
      } else focusAt(i + 1, col);
    }
  }

  /* ---------------------------------------------------------------- results */

  const semester = useMemo(() => computeGpa(courses), [courses]);
  const cumulative = computeCgpa(state, semester);
  const planInput = useDeferredValue(state);
  const prediction = useMemo(
    () =>
      isPlan ? predict({
        currentCgpa: planInput.currentCgpa,
        completedCredits: planInput.completedCredits,
        targetCgpa: planInput.targetCgpa,
        courses: planInput.courses.map((c) => ({ id: c.id, name: c.name, credits: c.credits, allowed: c.allowed })),
      }) : null,
    [isPlan, planInput],
  );
  const semesterErrors = new Map(semester.errors.map((e) => [e.rowId, e.message]));
  const planRowErrors = new Map<string, { field: string; message: string }[]>();
  if (prediction?.kind === 'incomplete') {
    for (const e of prediction.errors.rows) planRowErrors.set(e.rowId, [...(planRowErrors.get(e.rowId) ?? []), e]);
  }
  const fields = GPA_FIELDS.filter((f) => isPlan || f.key !== 'targetCgpa');
  const fieldErrors: Partial<Record<PredictField, string>> = mode === 'cgpa'
    ? cumulative.errors
    : prediction?.kind === 'incomplete' ? prediction.errors.fields : {};
  // Only flag a field once it holds something wrong; empty fields are listed in the note instead.
  const missingFields = fields.filter((f) => state[f.key].trim() === '' && fieldErrors[f.key]);

  const nameOf = (id: string, fallbackIndex?: number) => {
    const i = courses.findIndex((c) => c.id === id);
    return courses[i]?.name.trim() || `Course ${(fallbackIndex ?? i) + 1}`;
  };

  let caption: string;
  let figure: string | null = null;
  let figureLabel = '';
  let ring = '';
  let ringMuted = false;
  let note: React.ReactNode;
  let wordFigure: string | null = null;

  if (mode === 'semester') {
    caption = 'Semester GPA';
    if (semester.gpa !== null) {
      figure = fixed(floorTo(semester.gpa));
      ring = gradeAtOrBelow(semester.gpa);
      figureLabel = `GPA ${figure}`;
      note = (
        <>
          <strong className="num">{fixed(floorTo(semester.totalPoints), semester.totalPoints % 1 ? 2 : 0)}</strong> grade points over{' '}
          <strong className="num">{floorTo(semester.totalCredits)}</strong> credits, {semester.courses === 1 ? '1 course' : `${semester.courses} courses`}.
        </>
      );
    } else {
      ringMuted = true;
      note = semester.errors.length ? 'Fix the highlighted fields to see your GPA.' : 'Add each course’s credits and pick its grade.';
    }
  } else if (mode === 'cgpa') {
    caption = 'Cumulative GPA';
    if (cumulative.cgpa !== null && semester.gpa !== null) {
      figure = fixed(floorTo(cumulative.cgpa));
      ring = gradeAtOrBelow(cumulative.cgpa);
      figureLabel = `CGPA ${figure}`;
      note = (
        <>
          Includes this semester’s <strong className="num">{floorTo(semester.totalCredits)}</strong> credits at a GPA of{' '}
          <strong className="num">{fixed(floorTo(semester.gpa))}</strong>.
        </>
      );
    } else if (missingFields.some((f) => f.key === 'completedCredits')) {
      note = 'Enter the credits you completed before this semester. If this is your first semester, enter 0.';
    } else if (missingFields.length) {
      note = 'Enter your previous CGPA.';
    } else {
      note = semester.errors.length || Object.keys(fieldErrors).length
        ? 'Fix the highlighted fields to see your CGPA.'
        : 'Add each course’s credits and pick its grade.';
    }
  } else {
    caption = 'Average needed this semester';
    if (prediction?.kind === 'plans') {
      figure = fixed(Math.ceil(prediction.requiredAverage * 100 - 1e-7) / 100);
      ring = nearestGradeAtOrAbove(prediction.requiredAverage);
      figureLabel = `${figure} average needed`;
      note = (
        <>
          Across <strong className="num">{floorTo(prediction.futureCredits)}</strong> credits. {ring === 'A' || ring === 'A+' || ring === 'O' ? 'An' : 'A'}{' '}
          <strong>{ring}</strong> in every course would do it. The plans below get there with the fewest top grades.
        </>
      );
    } else if (prediction?.kind === 'secured') {
      wordFigure = 'Secured';
      ring = '✓';
      note = <>Your target is already safe: even a fail in every course keeps you there.</>;
    } else if (prediction?.kind === 'impossible' || prediction?.kind === 'constrained') {
      wordFigure = 'Out of reach';
      ring = '';
      ringMuted = true;
      note =
        prediction.kind === 'impossible' ? (
          <>
            It would take more than an O average. The best this semester can do is a CGPA of{' '}
            <strong className="num">{fixed(floorTo(prediction.bestCgpa))}</strong>.
          </>
        ) : (
          <>
            Not with the grades you’ve allowed. Their best is a CGPA of <strong className="num">{fixed(floorTo(prediction.bestCgpa))}</strong>; allow
            higher grades in some courses.
          </>
        );
    } else {
      ringMuted = true;
      note = missingFields.length
        ? `Fill in ${listJoin(missingFields.map((f) => f.inSentence))}, and each course’s credits.`
        : 'Fix the highlighted fields to see your plan.';
    }
  }

  const announce = useAnnounce(figure ? `${figureLabel}.` : wordFigure ?? (typeof note === 'string' ? note : ''));

  return (
    <MotionConfig reducedMotion="user">
      <div className="workspace">
        <section aria-labelledby="table-title">
          <h2 id="table-title" className="visually-hidden">
            Your courses
          </h2>
          <div className="controls">
            <div className="control control-mode gpa-modes">
              <span className="control-label">Calculate</span>
              <Segmented label="Calculate" options={MODE_OPTIONS} value={mode} onChange={setMode} />
            </div>
          </div>

          {mode !== 'semester' && (
            <div className={`gpa-inputs${isPlan ? ' gpa-inputs--plan' : ''}`}>
              {fields.map((f) => {
                const err = state[f.key].trim() ? fieldErrors[f.key] : undefined;
                return (
                  <div className="control" key={f.key}>
                    <label className="control-label" htmlFor={f.key}>
                      {mode === 'cgpa' && f.key === 'currentCgpa' ? 'Previous CGPA' : f.label}
                    </label>
                    <input
                      id={f.key}
                      className="input is-num"
                      inputMode="decimal"
                      autoComplete="off"
                      placeholder={f.placeholder}
                      value={state[f.key]}
                      aria-invalid={err ? true : undefined}
                      aria-describedby={err ? `${f.key}-err` : undefined}
                      onChange={(e) => update((s) => ({ ...s, [f.key]: e.target.value }))}
                    />
                    {err && (
                      <p className="field-error" id={`${f.key}-err`}>
                        <CircleAlert size={16} trigger="none" />
                        {err}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className={`sheet-head ${colClass}`} aria-hidden="true">
            <span>Course</span>
            <span className="is-num">Credits</span>
            <span>{isPlan ? 'Grades you could get' : 'Grade'}</span>
            <span />
          </div>
          <ul className="rows" onKeyDown={onTableKey} aria-label="Courses">
            <AnimatePresence initial={false} mode="popLayout">
              {courses.map((c, i) => {
                const name = c.name.trim() || `course ${i + 1}`;
                const creditError = semesterErrors.get(c.id);
                const errs = isPlan
                  ? planRowErrors.get(c.id) ?? []
                  : creditError ? [{ field: 'credits', message: creditError }] : [];
                const errFor = (f: string) => errs.find((e) => e.field === f);
                return (
                  <motion.li
                    key={c.id}
                    layout="position"
                    className={`row ${colClass}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
                    exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15, ease: [0.22, 1, 0.36, 1] } }}
                    transition={{ layout: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
                  >
                    <div className="row-field f-name">
                      <span className="field-label" aria-hidden="true">Course</span>
                      <input
                        className="input"
                        data-row={c.id}
                        data-col="name"
                        aria-label={`Course name, row ${i + 1}`}
                        placeholder={`Course ${i + 1}`}
                        value={c.name}
                        maxLength={40}
                        autoComplete="off"
                        onChange={(e) => setCourse(c.id, { name: e.target.value })}
                      />
                    </div>
                    <div className="row-field">
                      <span className="field-label" aria-hidden="true">Credits</span>
                      <input
                        className="input is-num"
                        data-row={c.id}
                        data-col="credits"
                        inputMode="decimal"
                        enterKeyHint="next"
                        autoComplete="off"
                        aria-label={`Credits, ${name}`}
                        aria-invalid={errFor('credits') ? true : undefined}
                        aria-describedby={errFor('credits') ? `${c.id}-credits-err` : undefined}
                        placeholder="e.g. 3"
                        value={c.credits}
                        onChange={(e) => setCourse(c.id, { credits: e.target.value })}
                      />
                    </div>
                    {!isPlan ? (
                      <div className="row-field">
                        <span className="field-label" aria-hidden="true">Grade</span>
                        <div className="select-wrap">
                          <select
                            className="select"
                            data-row={c.id}
                            data-col="grade"
                            aria-label={`Grade, ${name}`}
                            value={c.grade}
                            onChange={(e) => setCourse(c.id, { grade: e.target.value as GpaGrade })}
                          >
                            {GPA_GRADES.map((g) => (
                              <option key={g} value={g}>
                                {g} ({GRADE_POINTS[g]})
                              </option>
                            ))}
                          </select>
                          <Chevron />
                        </div>
                      </div>
                    ) : (
                      <div className="row-field f-allowed">
                        <span className="field-label" aria-hidden="true">Grades you could get</span>
                        <GradeChips
                          rowId={c.id}
                          name={name}
                          allowed={c.allowed}
                          invalid={!!errFor('allowed')}
                          describedBy={errFor('allowed') ? `${c.id}-allowed-err` : undefined}
                          onChange={(allowed) => setCourse(c.id, { allowed })}
                        />
                      </div>
                    )}
                    <button
                      type="button"
                      className="icon-btn row-remove"
                      data-row={c.id}
                      data-col="remove"
                      aria-label={`Remove ${name}`}
                      title="Remove row (Alt+Backspace)"
                      onClick={() => removeRow(c.id)}
                      data-kubai-trigger
                    >
                      <Trash size={20} trigger="parent" />
                    </button>
                    {errs.length > 0 && (
                      <div className="row-errors">
                        {errs.map((e) => (
                          <p className="field-error" key={e.field} id={`${c.id}-${e.field}-err`}>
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

          <div className="sheet-foot">
            <div className="left">
              <button ref={addRef} type="button" className="btn" onClick={addRow} disabled={courses.length >= MAX_ROWS} data-kubai-trigger aria-keyshortcuts="Alt+N">
                <PlusSquare size={20} trigger="parent" />
                Add course
                <kbd className="kbd">Alt N</kbd>
              </button>
              <button type="button" className="btn btn--quiet" onClick={startOver} data-kubai-trigger>
                <RotateCcw size={20} trigger="parent" />
                Start over
              </button>
            </div>
            <p className="hint">
              {isPlan ? 'Untick grades a course can’t realistically get' : 'O 10, A+ 9, A 8, B+ 7, B 6, P 5, F 0'}
            </p>
          </div>
          {courses.length >= MAX_ROWS && <p className="hint" style={{ marginTop: 8 }}>That’s the most courses the table takes.</p>}
        </section>

        <aside className="result" aria-labelledby="result-title" id="result">
          <div className="result-card">
            <h2 id="result-title" className="result-caption">
              {caption}
            </h2>
            <div className="result-figure-row">
              <p className={`result-figure${figure ? '' : ' is-empty'}`}>
                {figure ? (
                  <Odometer value={figure} label={figureLabel} />
                ) : wordFigure ? (
                  <span className="figure-word">{wordFigure}</span>
                ) : (
                  <span className="figure-word">No result yet</span>
                )}
              </p>
              {ring && (
                <PenRing value={`${mode}${ring}`} muted={ringMuted}>
                  {ring}
                </PenRing>
              )}
            </div>
            <p className="result-note">{note}</p>

            {prediction?.kind === 'plans' && (
              <>
                <ol className="plans" aria-label="Grade plans, easiest first">
                  {prediction.plans.map((p, pi) => (
                    <li className="plan" key={pi}>
                      <div className="plan-head">
                        <strong>Plan {pi + 1}</strong>
                        <span>CGPA {fixed(floorTo(p.cgpa))}</span>
                      </div>
                      <ul className="plan-grades">
                        {courses
                          .filter((c) => p.grades[c.id])
                          .map((c) => (
                            <li key={c.id}>
                              {nameOf(c.id)}
                              <b>
                                <span className="visually-hidden">grade </span>
                                {p.grades[c.id]}
                              </b>
                            </li>
                          ))}
                      </ul>
                    </li>
                  ))}
                </ol>
                {prediction.swappable.length > 0 && (
                  <p className="hint" style={{ marginTop: 12 }}>
                    Courses with the same credits and grade options can swap grades with each other.
                  </p>
                )}
              </>
            )}
            {prediction?.kind === 'secured' && (
              <p className="status status--in">
                <CircleCheck size={18} trigger="none" /> The target CGPA is already locked in.
              </p>
            )}
          </div>
        </aside>
      </div>

      <MobileBar
        targetId="result"
        label={caption}
        value={figure ?? wordFigure}
        extra={figure && ring ? ring : undefined}
      />
      <UndoToast message={toast?.message ?? null} onUndo={undo} onDismiss={dismiss} returnFocusTo={addRef} />
      {announce}
    </MotionConfig>
  );
}

function listJoin(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/**
 * Toggle chips for the grades a course could get. One tab stop: arrow keys move between chips, Space or Enter toggles.
 */
function GradeChips({
  rowId: id,
  name,
  allowed,
  invalid,
  describedBy,
  onChange,
}: {
  rowId: string;
  name: string;
  allowed: GpaGrade[];
  invalid: boolean;
  describedBy?: string;
  onChange: (a: GpaGrade[]) => void;
}) {
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  function onKeyDown(e: React.KeyboardEvent) {
    let next = -1;
    if (e.key === 'ArrowRight') next = active + 1;
    else if (e.key === 'ArrowLeft') next = active - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = PLAN_GRADES.length - 1;
    // Past the first or last chip, the arrow carries on to the neighbouring cell (handled by the table).
    if (next < 0 || next >= PLAN_GRADES.length) return;
    e.preventDefault();
    e.stopPropagation();
    setActive(next);
    ref.current?.querySelectorAll<HTMLButtonElement>('button')[next]?.focus();
  }

  return (
    <div
      className="chips"
      role="group"
      aria-label={`Grades ${name} could get`}
      data-invalid={invalid || undefined}
      aria-describedby={describedBy}
      ref={ref}
      onKeyDown={onKeyDown}
    >
      {PLAN_GRADES.map((g, gi) => {
        const on = allowed.includes(g);
        return (
          <button
            key={g}
            type="button"
            className="chip"
            aria-pressed={on}
            tabIndex={gi === active ? 0 : -1}
            data-row={gi === active ? id : undefined}
            data-col={gi === active ? 'allowed' : undefined}
            onFocus={() => setActive(gi)}
            onClick={() => onChange(on ? allowed.filter((x) => x !== g) : PLAN_GRADES.filter((x) => x === g || allowed.includes(x)))}
          >
            {g}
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
