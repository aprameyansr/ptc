import { ceilTo, clean, floorTo, parseInput } from './numbers';

/**
 * Grade calculator: a course's marks are a weighted average of its assessments.
 *
 * Each assessment row has marks scored, the total it is out of, and its weight (% of the final grade).
 * Its contribution to the final grade is (scored / outOf) * weight.
 *
 * - Current grade = sum of contributions / sum of graded weights * 100, i.e. the weighted average of the
 *   assessments graded so far. When graded weight is 100%, that is the final grade.
 * - Needed on the rest, for a target grade T: (T - sum of contributions) / (100 - graded weight) * 100, the
 *   percentage to score on average across everything not graded yet.
 *
 * Grades are strict: an O needs 91.00 or more, so 90.99 is an A+.
 */

export type LetterGrade = 'O' | 'A+' | 'A' | 'B+' | 'B' | 'P' | 'F';

export interface GradeBand {
  grade: LetterGrade;
  /** Lowest percentage that earns this grade (inclusive). */
  min: number;
  /** Highest percentage shown for the band, for display only. */
  max: number;
}

export const GRADE_BANDS: readonly GradeBand[] = [
  { grade: 'O', min: 91, max: 100 },
  { grade: 'A+', min: 81, max: 90 },
  { grade: 'A', min: 71, max: 80 },
  { grade: 'B+', min: 61, max: 70 },
  { grade: 'B', min: 51, max: 60 },
  { grade: 'P', min: 41, max: 50 },
  { grade: 'F', min: 0, max: 40 },
];

/** The letter for a percentage. Strict boundaries: 90.99 is an A+, 91 is an O. */
export function letterFor(percent: number): LetterGrade {
  const p = clean(percent);
  for (const band of GRADE_BANDS) if (p >= band.min) return band.grade;
  return 'F';
}

export interface AssessmentInput {
  id: string;
  name: string;
  scored: string;
  outOf: string;
  weight: string;
}

export type FieldError = { rowId: string; field: 'scored' | 'outOf' | 'weight'; message: string };

export type GradeMode = 'current' | 'needed';

export interface Assessment {
  id: string;
  name: string;
  /** null when the row has no marks yet (an assessment still to come). */
  scored: number | null;
  outOf: number | null;
  weight: number;
}

export interface GradeSummary {
  /** Valid, non-empty rows. */
  assessments: Assessment[];
  /** Sum of every row's weight, graded or not. */
  totalWeight: number;
  /** Sum of the weights of graded rows. */
  gradedWeight: number;
  /** Points earned out of 100: sum of (scored / outOf) * weight over graded rows. */
  earned: number;
  /** Weighted average of graded rows, 0 to 100, or null when nothing is graded yet. */
  current: number | null;
  /** Weight not graded yet: 100 - gradedWeight (never below 0). */
  remainingWeight: number;
  /** Highest final grade still possible: earned + remainingWeight. */
  bestPossible: number;
  /** Final grade if every remaining assessment scores 0. */
  worstPossible: number;
  errors: FieldError[];
  /** A problem with the whole table, not one field. */
  tableError: string | null;
}

const WEIGHT_TOLERANCE = 1e-6;

function isBlank(row: AssessmentInput) {
  return row.scored.trim() === '' && row.outOf.trim() === '' && row.weight.trim() === '';
}

/** Validates rows and adds them up. Pure: the same rows always give the same summary. */
export function summarize(rows: AssessmentInput[], mode: GradeMode): GradeSummary {
  const errors: FieldError[] = [];
  const assessments: Assessment[] = [];

  for (const row of rows) {
    if (isBlank(row)) continue;
    const scored = parseInput(row.scored);
    const outOf = parseInput(row.outOf);
    const weight = parseInput(row.weight);
    let ok = true;
    const err = (field: FieldError['field'], message: string) => {
      errors.push({ rowId: row.id, field, message });
      ok = false;
    };

    if (Number.isNaN(scored)) err('scored', 'Enter marks as a number, like 18 or 18.5');
    if (Number.isNaN(outOf)) err('outOf', 'Enter the total as a number, like 20');
    else if (outOf !== null && outOf <= 0) err('outOf', 'The total has to be more than 0');
    if (Number.isNaN(weight)) err('weight', 'Enter the weight as a number, like 10');
    else if (weight === null) err('weight', 'Add how much this counts, in %');
    else if (weight > 100) err('weight', 'A weight can’t be more than 100%');

    if (scored !== null && !Number.isNaN(scored) && outOf === null) err('outOf', 'Add what the marks are out of');
    if (
      scored !== null && !Number.isNaN(scored) &&
      outOf !== null && !Number.isNaN(outOf) && outOf > 0 &&
      clean(scored) > clean(outOf)
    ) err('scored', 'Marks can’t be more than the total');
    // A row with a weight but no marks yet is an assessment still to come. It is valid in both modes.

    if (ok) {
      assessments.push({
        id: row.id,
        name: row.name.trim(),
        scored: scored as number | null,
        outOf: outOf as number | null,
        weight: weight as number,
      });
    }
  }

  let totalWeight = 0;
  let gradedWeight = 0;
  let earned = 0;
  for (const a of assessments) {
    totalWeight += a.weight;
    if (a.scored !== null && a.outOf !== null) {
      gradedWeight += a.weight;
      earned += (a.scored / a.outOf) * a.weight;
    }
  }
  totalWeight = clean(totalWeight);
  gradedWeight = clean(gradedWeight);
  earned = clean(earned);

  let tableError: string | null = null;
  if (errors.length === 0) {
    if (gradedWeight > 100 + WEIGHT_TOLERANCE) {
      tableError = `Graded weights add up to ${floorTo(gradedWeight)}%. They can’t go over 100%.`;
    } else if (mode === 'current' && assessments.length > 0 && Math.abs(totalWeight - 100) > WEIGHT_TOLERANCE) {
      tableError = `Weights add up to ${floorTo(totalWeight)}%. They need to total 100%.`;
    } else if (mode === 'needed' && totalWeight > 100 + WEIGHT_TOLERANCE) {
      tableError = `Weights add up to ${floorTo(totalWeight)}%. They can’t go over 100%.`;
    }
  }

  const remainingWeight = clean(Math.max(0, 100 - gradedWeight));
  return {
    assessments,
    totalWeight,
    gradedWeight,
    earned,
    current: gradedWeight > 0 ? clean((earned / gradedWeight) * 100) : null,
    remainingWeight,
    bestPossible: clean(earned + remainingWeight),
    worstPossible: earned,
    errors,
    tableError,
  };
}

export type Requirement =
  | { kind: 'secured' }
  | { kind: 'needs'; percent: number; exact: number }
  | { kind: 'out-of-reach' }
  | { kind: 'missed' };

/**
 * What a target final grade (a percentage such as 81 for an A+) needs on the remaining assessments.
 * - secured: reached even with 0 on everything left.
 * - needs: the average percentage needed across the remaining weight, rounded up to 2 decimals.
 * - out-of-reach: more than 100% would be needed.
 * - missed: nothing is left to grade and the target wasn't reached.
 */
export function requirementFor(target: number, earned: number, remainingWeight: number): Requirement {
  const shortfall = clean(target - earned);
  if (shortfall <= 0) return { kind: 'secured' };
  if (remainingWeight <= 0) return { kind: 'missed' };
  const percent = clean((shortfall / remainingWeight) * 100);
  if (percent > 100) return { kind: 'out-of-reach' };
  return { kind: 'needs', percent: ceilTo(percent), exact: percent };
}

/**
 * Marks needed on one remaining assessment that is out of `outOf`, given the exact required percentage, rounded up
 * to 2 decimals so that scoring exactly this many is always enough.
 */
export function marksNeeded(percent: number, outOf: number): number {
  return ceilTo((percent / 100) * outOf);
}
