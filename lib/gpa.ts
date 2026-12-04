import { clean, parseInput } from './numbers';

/**
 * GPA calculator.
 *
 * GPA = sum(credits * grade points) / sum(credits), over the courses entered. An F counts its credits at 0 points.
 * CGPA adds the previous CGPA's grade points and credits to those from the courses entered.
 *
 * Prediction: with a current CGPA over C completed credits, a target CGPA T, and future courses worth F credits,
 * the future courses must earn at least  T * (C + F) - CGPA * C  grade points, an average of that divided by F.
 * `planGrades` then finds the easiest grade combinations that reach it (see there).
 */

export type GpaGrade = 'O' | 'A+' | 'A' | 'B+' | 'B' | 'P' | 'F';

export const GRADE_POINTS: Record<GpaGrade, number> = { O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, P: 5, F: 0 };

/** Every grade, best first. */
export const GPA_GRADES: readonly GpaGrade[] = ['O', 'A+', 'A', 'B+', 'B', 'P', 'F'];

/** Grades a prediction may plan for, best first. A plan never asks for an F. */
export const PLAN_GRADES: readonly GpaGrade[] = ['O', 'A+', 'A', 'B+', 'B', 'P'];

export const MAX_POINTS = 10;

export interface CourseInput {
  id: string;
  name: string;
  credits: string;
  grade: GpaGrade;
}

export interface GpaFieldError {
  rowId: string;
  field: 'credits';
  message: string;
}

function parseCredits(raw: string, name: string): { value: number | null; error: string | null } {
  const v = parseInput(raw);
  if (v === null) return { value: null, error: name.trim() ? 'Add the credits for this course' : null };
  if (!Number.isFinite(v)) return { value: null, error: 'Enter credits as a number, like 3 or 1.5' };
  if (v <= 0) return { value: null, error: 'Credits have to be more than 0' };
  return { value: v, error: null };
}

export interface GpaResult {
  totalCredits: number;
  totalPoints: number;
  /** null when no course has credits yet. */
  gpa: number | null;
  courses: number;
  errors: GpaFieldError[];
}

/** Semester GPA from courses with a known grade. Blank rows are skipped. */
export function computeGpa(rows: CourseInput[]): GpaResult {
  const errors: GpaFieldError[] = [];
  let totalCredits = 0;
  let totalPoints = 0;
  let courses = 0;
  for (const row of rows) {
    const { value, error } = parseCredits(row.credits, row.name);
    if (error) errors.push({ rowId: row.id, field: 'credits', message: error });
    if (value === null) continue;
    totalCredits += value;
    totalPoints += value * GRADE_POINTS[row.grade];
    courses++;
  }
  totalCredits = clean(totalCredits);
  totalPoints = clean(totalPoints);
  return {
    totalCredits,
    totalPoints,
    gpa: totalCredits > 0 && errors.length === 0 ? clean(totalPoints / totalCredits) : null,
    courses,
    errors,
  };
}

interface CgpaInput {
  currentCgpa: string;
  completedCredits: string;
}

function parseCgpaHistory(input: CgpaInput) {
  const currentCgpa = parseInput(input.currentCgpa);
  const completedCredits = parseInput(input.completedCredits);
  const errors: Partial<Record<keyof CgpaInput, string>> = {};

  if (completedCredits === null) errors.completedCredits = 'Add the credits you’ve completed (0 if none)';
  else if (!Number.isFinite(completedCredits)) errors.completedCredits = 'Enter credits as a number, like 80';

  if (currentCgpa === null) {
    if (completedCredits !== 0) errors.currentCgpa = 'Add your current CGPA';
  } else if (Number.isNaN(currentCgpa) || currentCgpa > MAX_POINTS) errors.currentCgpa = 'Enter a CGPA from 0 to 10';

  return { currentCgpa, completedCredits, errors };
}

/** Cumulative GPA once this semester's courses are included. */
export function computeCgpa(input: CgpaInput, semester: GpaResult) {
  const { currentCgpa, completedCredits, errors } = parseCgpaHistory(input);
  if (Object.keys(errors).length > 0 || completedCredits === null || semester.gpa === null) return { cgpa: null, errors };

  const totalCredits = completedCredits + semester.totalCredits;
  const cgpa = clean((currentCgpa ?? 0) * (completedCredits / totalCredits) + semester.totalPoints / totalCredits);
  return { cgpa, errors };
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Prediction                                                                                                   */
/* ------------------------------------------------------------------------------------------------------------ */

export interface FutureCourseInput {
  id: string;
  name: string;
  credits: string;
  /** Grades this course could realistically get. Empty means none selected (an error). */
  allowed: GpaGrade[];
}

export interface PredictInput extends CgpaInput {
  targetCgpa: string;
  courses: FutureCourseInput[];
}

export type PredictField = keyof CgpaInput | 'targetCgpa';

export interface PredictErrors {
  fields: Partial<Record<PredictField, string>>;
  rows: { rowId: string; field: 'credits' | 'allowed'; message: string }[];
}

export interface Plan {
  /** Grade for each course id. */
  grades: Record<string, GpaGrade>;
  /** Grade points the plan earns across the future courses. */
  points: number;
  /** CGPA the plan ends on. */
  cgpa: number;
}

export type Prediction =
  | { kind: 'incomplete'; errors: PredictErrors }
  /** Target reached even with 0 points in every future course. */
  | { kind: 'secured'; requiredAverage: number; cgpaIfAllMin: number }
  /** Needs more than an O in every course. */
  | { kind: 'impossible'; requiredAverage: number; bestCgpa: number }
  /** Possible in principle, but not within the grades allowed for each course. */
  | { kind: 'constrained'; requiredAverage: number; bestCgpa: number }
  | {
      kind: 'plans';
      requiredAverage: number;
      requiredPoints: number;
      futureCredits: number;
      plans: Plan[];
      /** Course ids that share credits and allowed grades, so their grades in a plan can swap. */
      swappable: string[][];
    };

const ORDER_INDEX: Record<GpaGrade, number> = { O: 0, 'A+': 1, A: 2, 'B+': 3, B: 4, P: 5, F: 6 };

export function predict(input: PredictInput): Prediction {
  const { currentCgpa: cur, completedCredits: done, errors: fields } = parseCgpaHistory(input);
  const errors: PredictErrors = { fields, rows: [] };
  const target = parseInput(input.targetCgpa);

  if (target === null) errors.fields.targetCgpa = 'Add the CGPA you’re aiming for';
  else if (Number.isNaN(target) || target > MAX_POINTS || target <= 0) {
    errors.fields.targetCgpa = 'Enter a target from 0.01 to 10';
  }

  const courses: { id: string; credits: number; allowed: GpaGrade[] }[] = [];
  for (const row of input.courses) {
    const { value, error } = parseCredits(row.credits, row.name);
    if (error) errors.rows.push({ rowId: row.id, field: 'credits', message: error });
    if (value === null) continue;
    const allowed = PLAN_GRADES.filter((g) => row.allowed.includes(g));
    if (allowed.length === 0) {
      errors.rows.push({ rowId: row.id, field: 'allowed', message: 'Pick at least one grade' });
      continue;
    }
    courses.push({ id: row.id, credits: value, allowed });
  }

  if (Object.keys(errors.fields).length > 0 || errors.rows.length > 0 || courses.length === 0) {
    return { kind: 'incomplete', errors };
  }

  const C = done as number;
  const curPoints = clean((cur ?? 0) * C);
  const F = clean(courses.reduce((s, c) => s + c.credits, 0));
  const requiredPoints = clean((target as number) * (C + F) - curPoints);
  const requiredAverage = clean(requiredPoints / F);
  const cgpaOf = (futurePoints: number) => clean((curPoints + futurePoints) / (C + F));

  const minPoints = clean(courses.reduce((s, c) => s + c.credits * GRADE_POINTS[c.allowed[c.allowed.length - 1]], 0));
  const maxPoints = clean(courses.reduce((s, c) => s + c.credits * GRADE_POINTS[c.allowed[0]], 0));

  if (requiredPoints <= 0) return { kind: 'secured', requiredAverage, cgpaIfAllMin: cgpaOf(minPoints) };
  if (requiredAverage > MAX_POINTS) return { kind: 'impossible', requiredAverage, bestCgpa: cgpaOf(clean(F * MAX_POINTS)) };
  if (requiredPoints > maxPoints) return { kind: 'constrained', requiredAverage, bestCgpa: cgpaOf(maxPoints) };

  const { plans, swappable } = planGrades(courses, requiredPoints);
  return {
    kind: 'plans',
    requiredAverage,
    requiredPoints,
    futureCredits: F,
    plans: plans.map((p) => ({ ...p, cgpa: cgpaOf(p.points) })),
    swappable,
  };
}

/* ------------------------------------------------------------------------------------------------------------ */
/* Plan search                                                                                                  */
/* ------------------------------------------------------------------------------------------------------------ */

function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

interface Group {
  ids: string[];
  unit: number;
  allowed: GpaGrade[];
}

interface Choice {
  /** Grades for the group's courses, best first. */
  grades: GpaGrade[];
  points: number;
  cost: number;
  /** Smallest number of points lost by dropping one course in the group one allowed step (Infinity: none can drop). */
  drop: number;
}

/** Every multiset of `size` grades drawn from `allowed` (best first), as sorted arrays. */
function multisets(allowed: GpaGrade[], size: number): GpaGrade[][] {
  const out: GpaGrade[][] = [];
  const cur: GpaGrade[] = [];
  const rec = (from: number) => {
    if (cur.length === size) {
      out.push([...cur]);
      return;
    }
    for (let i = from; i < allowed.length; i++) {
      cur.push(allowed[i]);
      rec(i);
      cur.pop();
    }
  };
  rec(0);
  return out;
}

interface Entry {
  cost: number;
  choice: number;
  prevKey: string;
  prevIndex: number;
}

/** A search state: points so far and the smallest single-step drop available so far. */
const keyOf = (points: number, drop: number) => `${points}|${drop}`;

const MAX_PLANS = 5;

/**
 * Finds the easiest grade plans that earn at least `requiredPoints` across the courses.
 *
 * "Easiest" keeps the ranking from the original calculator: a plan with fewer O grades always wins; on a tie, fewer
 * A+ grades wins, then fewer A, B+ and B. Only plans that waste no effort are returned: in every plan, dropping any
 * one course by one allowed grade would miss the target.
 *
 * It is exact, not a sample. The search is a k-best dynamic program over integer credit units whose state is
 * (points so far, smallest one-step drop so far). A plan wastes no effort exactly when its points are at least the
 * target and less than the target plus that drop, so partial plans that can never satisfy this are cut early, and the
 * 5 cheapest ways into each state are enough to give the 5 cheapest plans overall.
 *
 * Courses with the same credits and the same allowed grades are interchangeable, so they are planned as a group,
 * and their grades are listed best first in row order.
 */
export function planGrades(
  courses: { id: string; credits: number; allowed: GpaGrade[] }[],
  requiredPoints: number,
): { plans: Omit<Plan, 'cgpa'>[]; swappable: string[][] } {
  // Integer arithmetic: credits in hundredths, divided by their common factor.
  const scaled = courses.map((c) => Math.round(c.credits * 100));
  const g = scaled.reduce((a, b) => gcd(a, b));
  const need = Math.max(0, Math.ceil(clean((requiredPoints * 100) / g) - 1e-6));

  // Group interchangeable courses.
  const groupMap = new Map<string, Group>();
  courses.forEach((c, i) => {
    const unit = scaled[i] / g;
    const key = `${unit}|${c.allowed.join(',')}`;
    const group = groupMap.get(key) ?? { ids: [], unit, allowed: c.allowed };
    group.ids.push(c.id);
    groupMap.set(key, group);
  });
  const groups = [...groupMap.values()];

  // Lexicographic cost: an O outweighs any number of A+, and so on. P costs 1. Exact in floating point for up to
  // ~1000 courses, far beyond any semester.
  const base = courses.length + 1;
  const weight = (grade: GpaGrade) => base ** (5 - ORDER_INDEX[grade]);

  const choicesPerGroup: Choice[][] = groups.map((grp) =>
    multisets(grp.allowed, grp.ids.length).map((grades) => {
      let drop = Infinity;
      for (const grade of new Set(grades)) {
        const idx = grp.allowed.indexOf(grade);
        if (idx < grp.allowed.length - 1) {
          drop = Math.min(drop, grp.unit * (GRADE_POINTS[grade] - GRADE_POINTS[grp.allowed[idx + 1]]));
        }
      }
      return {
        grades,
        points: grades.reduce((s, gr) => s + grp.unit * GRADE_POINTS[gr], 0),
        cost: grades.reduce((s, gr) => s + weight(gr), 0),
        drop,
      };
    }),
  );

  // layers[i]: state key -> up to MAX_PLANS cheapest ways to reach it after i groups.
  type Layer = Map<string, { points: number; drop: number; entries: Entry[] }>;
  let layer: Layer = new Map([[keyOf(0, Infinity), { points: 0, drop: Infinity, entries: [{ cost: 0, choice: -1, prevKey: '', prevIndex: -1 }] }]]);
  const layers: Layer[] = [layer];

  for (let gi = 0; gi < groups.length; gi++) {
    const next: Layer = new Map();
    const choices = choicesPerGroup[gi];
    for (const [key, state] of layer) {
      for (let ci = 0; ci < choices.length; ci++) {
        const ch = choices[ci];
        const points = state.points + ch.points;
        const drop = Math.min(state.drop, ch.drop);
        // Points only grow and the drop only shrinks, so this branch can never end in a plan that wastes nothing.
        if (points >= need + drop) continue;
        const nk = keyOf(points, drop);
        let slot = next.get(nk);
        if (!slot) next.set(nk, (slot = { points, drop, entries: [] }));
        for (let ei = 0; ei < state.entries.length; ei++) {
          const cost = state.entries[ei].cost + ch.cost;
          if (!insertBounded(slot.entries, { cost, choice: ci, prevKey: key, prevIndex: ei })) break;
        }
      }
    }
    layer = next;
    layers.push(layer);
  }

  // Finished plans: at least the target (and, by the cut above, under target + drop).
  const finals: { key: string; index: number; cost: number; points: number }[] = [];
  for (const [key, state] of layer) {
    if (state.points < need) continue;
    state.entries.forEach((e, index) => finals.push({ key, index, cost: e.cost, points: state.points }));
  }
  finals.sort((a, b) => a.cost - b.cost || a.points - b.points);

  const plans: Omit<Plan, 'cgpa'>[] = finals.slice(0, MAX_PLANS).map((f) => {
    const picks: GpaGrade[][] = new Array(groups.length);
    let key = f.key;
    let index = f.index;
    for (let gi = groups.length; gi >= 1; gi--) {
      const e = layers[gi].get(key)!.entries[index];
      picks[gi - 1] = choicesPerGroup[gi - 1][e.choice].grades;
      key = e.prevKey;
      index = e.prevIndex;
    }
    const grades: Record<string, GpaGrade> = {};
    groups.forEach((grp, gi) => grp.ids.forEach((id, k) => (grades[id] = picks[gi][k])));
    return { grades, points: clean((f.points * g) / 100) };
  });

  return { plans, swappable: groups.filter((grp) => grp.ids.length > 1).map((grp) => grp.ids) };
}

/** Inserts in cost order, keeping at most MAX_PLANS. Returns false when the entry (and any costlier one) didn't fit. */
function insertBounded(list: Entry[], cand: Entry): boolean {
  if (list.length === MAX_PLANS && cand.cost >= list[MAX_PLANS - 1].cost) return false;
  let i = list.length;
  while (i > 0 && list[i - 1].cost > cand.cost) i--;
  list.splice(i, 0, cand);
  if (list.length > MAX_PLANS) list.pop();
  return true;
}

/** The letter grade a GPA-style average maps to, for labelling (O for 10, A+ for 9 and above, ...). */
export function nearestGradeAtOrAbove(average: number): GpaGrade {
  const a = clean(average);
  for (let i = PLAN_GRADES.length - 1; i >= 0; i--) if (GRADE_POINTS[PLAN_GRADES[i]] >= a) return PLAN_GRADES[i];
  return 'O';
}
