import { describe, expect, it } from 'vitest';
import {
  computeCgpa,
  computeGpa,
  GRADE_POINTS,
  planGrades,
  predict,
  PLAN_GRADES,
  type CourseInput,
  type FutureCourseInput,
  type GpaGrade,
} from '../gpa';
import { floorTo } from '../numbers';

let n = 0;
const course = (credits: string, grade: GpaGrade, name = ''): CourseInput => ({ id: `c${n++}`, name, credits, grade });
const future = (credits: string, allowed: GpaGrade[] = [...PLAN_GRADES], name = ''): FutureCourseInput => ({
  id: `f${n++}`,
  name,
  credits,
  allowed,
});

describe('computeGpa', () => {
  it('weights grade points by credits, with F at 0', () => {
    // 4×10 + 3×9 + 3×8 + 2×0 = 91 over 12 credits
    const r = computeGpa([course('4', 'O'), course('3', 'A+'), course('3', 'A'), course('2', 'F')]);
    expect(r.totalCredits).toBe(12);
    expect(r.totalPoints).toBe(91);
    expect(r.gpa).toBeCloseTo(7.583333333, 8);
    expect(floorTo(r.gpa!)).toBe(7.58);
  });

  it('uses the grade scale O10 A+9 A8 B+7 B6 P5 F0', () => {
    expect(GRADE_POINTS).toEqual({ O: 10, 'A+': 9, A: 8, 'B+': 7, B: 6, P: 5, F: 0 });
    for (const g of Object.keys(GRADE_POINTS) as GpaGrade[]) expect(computeGpa([course('3', g)]).gpa).toBe(GRADE_POINTS[g]);
  });

  it('handles half credits', () => {
    const r = computeGpa([course('1.5', 'O'), course('0.5', 'P')]);
    expect(r.gpa).toBe(8.75); // (15 + 2.5) / 2
  });

  it('skips blank rows and flags rows with a name but no credits', () => {
    const named = course('', 'O', 'Physics');
    const r = computeGpa([course('', 'O'), named, course('4', 'A')]);
    expect(r.errors).toEqual([{ rowId: named.id, field: 'credits', message: 'Add the credits for this course' }]);
    expect(r.gpa).toBeNull();
    expect(computeGpa([course('', 'O'), course('4', 'A')]).gpa).toBe(8);
  });

  it('rejects zero, negative and non-numeric credits', () => {
    expect(computeGpa([course('0', 'O')]).errors[0].message).toBe('Credits have to be more than 0');
    expect(computeGpa([course('-3', 'O')]).errors[0].message).toBe('Enter credits as a number, like 3 or 1.5');
    expect(computeGpa([course('three', 'O')]).errors[0].message).toBe('Enter credits as a number, like 3 or 1.5');
  });

  it('has no GPA until a course has credits', () => {
    expect(computeGpa([course('', 'O')]).gpa).toBeNull();
  });
});

describe('computeCgpa', () => {
  it('combines previous and semester grade points over all credits, including failed credits', () => {
    const semester = computeGpa([course('1.5', 'O'), course('0.5', 'F')]);
    const r = computeCgpa({ currentCgpa: '8.2', completedCredits: '20' }, semester);
    expect(r.errors).toEqual({});
    expect(r.cgpa).toBeCloseTo(179 / 22, 8);
    expect(floorTo(r.cgpa!)).toBe(8.13);
  });

  it('uses the semester grade points before rounding the displayed GPA', () => {
    const semester = computeGpa([course('1', 'O'), course('2', 'A+')]);
    const r = computeCgpa({ currentCgpa: '8.24', completedCredits: '1' }, semester);
    expect(floorTo(semester.gpa!)).toBe(9.33);
    expect(r.cgpa).toBe(9.06);
  });

  it('accepts a first semester with zero previous credits and no previous CGPA', () => {
    const semester = computeGpa([course('3', 'F')]);
    expect(computeCgpa({ currentCgpa: '', completedCredits: '0' }, semester)).toEqual({ cgpa: 0, errors: {} });
  });

  it('requires previous CGPA when credits were completed and validates both fields', () => {
    const semester = computeGpa([course('3', 'O')]);
    expect(computeCgpa({ currentCgpa: '', completedCredits: '20' }, semester)).toEqual({
      cgpa: null,
      errors: { currentCgpa: 'Add your current CGPA' },
    });
    expect(computeCgpa({ currentCgpa: '11', completedCredits: '-1' }, semester)).toEqual({
      cgpa: null,
      errors: { currentCgpa: 'Enter a CGPA from 0 to 10', completedCredits: 'Enter credits as a number, like 80' },
    });
    expect(computeCgpa({ currentCgpa: '8.2', completedCredits: '' }, semester).errors.completedCredits).toBeDefined();
  });

  it('waits for semester credits and hides the result if a course has an error', () => {
    const history = { currentCgpa: '8.2', completedCredits: '20' };
    expect(computeCgpa(history, computeGpa([])).cgpa).toBeNull();
    expect(computeCgpa(history, computeGpa([course('3', 'O'), course('', 'A', 'Maths')])).cgpa).toBeNull();
  });
});

describe('predict: hand-checked', () => {
  it('8.0 over 80 credits, aiming for 8.2 with four 4-credit courses', () => {
    // Needed: 8.2 × 96 − 8.0 × 80 = 147.2 points over 16 credits = 9.2 average.
    const p = predict({
      currentCgpa: '8.0',
      completedCredits: '80',
      targetCgpa: '8.2',
      courses: [future('4'), future('4'), future('4'), future('4')],
    });
    if (p.kind !== 'plans') throw new Error(`expected plans, got ${p.kind}`);
    expect(p.requiredPoints).toBe(147.2);
    expect(p.requiredAverage).toBe(9.2);
    // Points are in steps of 4, so 148 is the least that reaches 147.2.
    const plans = p.plans.map((pl) => Object.values(pl.grades).join(' '));
    expect(plans).toEqual(['O A+ A+ A+', 'O O A+ A', 'O O O B+']);
    expect(p.plans.every((pl) => pl.points === 148)).toBe(true);
    expect(p.plans[0].cgpa).toBeCloseTo((640 + 148) / 96, 9);
    expect(p.plans[0].cgpa).toBeGreaterThanOrEqual(8.2);
    expect(p.swappable).toHaveLength(1);
  });

  it('secured when the target is already met with zero points', () => {
    const p = predict({ currentCgpa: '9', completedCredits: '100', targetCgpa: '8', courses: [future('4')] });
    expect(p.kind).toBe('secured');
  });

  it('impossible when it needs more than 10 on average', () => {
    const p = predict({ currentCgpa: '6', completedCredits: '100', targetCgpa: '9', courses: [future('4')] });
    expect(p).toMatchObject({ kind: 'impossible' });
    if (p.kind === 'impossible') expect(p.bestCgpa).toBeCloseTo((600 + 40) / 104, 9);
  });

  it('constrained when the allowed grades can’t reach it', () => {
    const p = predict({
      currentCgpa: '8',
      completedCredits: '20',
      targetCgpa: '8.5',
      courses: [future('4', ['A', 'B+']), future('4', ['A', 'B'])],
    });
    expect(p).toMatchObject({ kind: 'constrained' });
    if (p.kind === 'constrained') expect(p.bestCgpa).toBeCloseTo((160 + 64) / 28, 9);
  });

  it('respects each course’s allowed grades', () => {
    const lab = future('2', ['O']);
    const p = predict({ currentCgpa: '7', completedCredits: '40', targetCgpa: '7.5', courses: [lab, future('4'), future('3')] });
    if (p.kind !== 'plans') throw new Error(p.kind);
    for (const pl of p.plans) expect(pl.grades[lab.id]).toBe('O');
  });

  it('a first-semester student can leave CGPA empty with 0 credits completed', () => {
    const p = predict({ currentCgpa: '', completedCredits: '0', targetCgpa: '9', courses: [future('4'), future('4')] });
    if (p.kind !== 'plans') throw new Error(p.kind);
    expect(p.requiredAverage).toBe(9);
    expect(Object.values(p.plans[0].grades).sort()).toEqual(['A+', 'A+']);
  });

  it('reports missing and invalid fields', () => {
    const bad = future('', ['O'], 'Maths');
    const none = future('3', []);
    const p = predict({ currentCgpa: '11', completedCredits: '', targetCgpa: '0', courses: [bad, none] });
    expect(p.kind).toBe('incomplete');
    if (p.kind !== 'incomplete') return;
    expect(p.errors.fields).toEqual({
      currentCgpa: 'Enter a CGPA from 0 to 10',
      completedCredits: 'Add the credits you’ve completed (0 if none)',
      targetCgpa: 'Enter a target from 0.01 to 10',
    });
    expect(p.errors.rows).toEqual([
      { rowId: bad.id, field: 'credits', message: 'Add the credits for this course' },
      { rowId: none.id, field: 'allowed', message: 'Pick at least one grade' },
    ]);
  });
});

/* -------------------------------------------------------------------------------------------------------------- */
/* Brute force: enumerate every grade combination and compare with the plan search.                              */
/* -------------------------------------------------------------------------------------------------------------- */

type C = { id: string; credits: number; allowed: GpaGrade[] };

function countsKey(grades: GpaGrade[]): number[] {
  return PLAN_GRADES.map((g) => grades.filter((x) => x === g).length);
}
function cmpCounts(a: number[], b: number[]) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function brute(courses: C[], required: number) {
  // Canonical form: interchangeable courses (same credits and allowed grades) sorted best first.
  const key = (c: C) => `${c.credits}|${c.allowed.join(',')}`;
  const order = PLAN_GRADES;
  const seen = new Set<string>();
  const found: { grades: GpaGrade[]; points: number }[] = [];
  const rec = (i: number, acc: GpaGrade[]) => {
    if (i === courses.length) {
      const points = acc.reduce((s, g, k) => s + courses[k].credits * GRADE_POINTS[g], 0);
      if (points < required - 1e-9) return;
      // minimal: no single course can drop one allowed step
      for (let k = 0; k < courses.length; k++) {
        const idx = courses[k].allowed.indexOf(acc[k]);
        if (idx === courses[k].allowed.length - 1) continue;
        const lower = courses[k].allowed[idx + 1];
        if (points - courses[k].credits * (GRADE_POINTS[acc[k]] - GRADE_POINTS[lower]) >= required - 1e-9) return;
      }
      const canon = [...acc];
      const groups = new Map<string, number[]>();
      courses.forEach((c, k) => groups.set(key(c), [...(groups.get(key(c)) ?? []), k]));
      for (const idxs of groups.values()) {
        const sorted = idxs.map((k) => acc[k]).sort((a, b) => order.indexOf(a) - order.indexOf(b));
        idxs.forEach((k, j) => (canon[k] = sorted[j]));
      }
      const sig = canon.join(' ');
      if (seen.has(sig)) return;
      seen.add(sig);
      found.push({ grades: canon, points });
      return;
    }
    for (const g of courses[i].allowed) rec(i + 1, [...acc, g]);
  };
  rec(0, []);
  found.sort((a, b) => cmpCounts(countsKey(a.grades), countsKey(b.grades)) || a.points - b.points);
  return found;
}

describe('planGrades matches brute force', () => {
  it('on 3000 random semesters', () => {
    let seed = 12345;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const creditChoices = [1, 2, 3, 4, 4, 3, 1.5, 0.5, 5];
    let compared = 0;
    for (let t = 0; t < 3000; t++) {
      const k = 1 + Math.floor(rand() * 6);
      const courses: C[] = [];
      for (let i = 0; i < k; i++) {
        let allowed = PLAN_GRADES.filter(() => rand() > 0.35);
        if (rand() < 0.5) allowed = [...PLAN_GRADES]; // most courses allow anything
        if (allowed.length === 0) allowed = [PLAN_GRADES[Math.floor(rand() * 6)]];
        courses.push({ id: `x${i}`, credits: creditChoices[Math.floor(rand() * creditChoices.length)], allowed });
      }
      const max = courses.reduce((s, c) => s + c.credits * GRADE_POINTS[c.allowed[0]], 0);
      const min = courses.reduce((s, c) => s + c.credits * GRADE_POINTS[c.allowed[c.allowed.length - 1]], 0);
      // Random requirement between a bit below the minimum and the maximum, with awkward decimals.
      const required = Math.round((min * 0.9 + rand() * (max - min * 0.9)) * 1000) / 1000;
      if (required <= 0) continue;

      const expected = brute(courses, required);
      const { plans } = planGrades(courses, required);

      // Every plan reaches the target and wastes nothing.
      for (const pl of plans) {
        const pts = courses.reduce((s, c) => s + c.credits * GRADE_POINTS[pl.grades[c.id]], 0);
        expect(pts).toBeGreaterThanOrEqual(required - 1e-9);
        expect(pl.points).toBeCloseTo(pts, 9);
        for (const c of courses) expect(c.allowed).toContain(pl.grades[c.id]);
      }
      // Same number of plans (up to 5) and the same ranking keys, in order.
      expect(plans.length).toBe(Math.min(5, expected.length));
      const got = plans.map((pl) => [...countsKey(courses.map((c) => pl.grades[c.id])), pl.points]);
      const want = expected.slice(0, 5).map((e) => [...countsKey(e.grades), e.points]);
      for (let i = 0; i < got.length; i++) {
        expect(got[i].slice(0, 6)).toEqual(want[i].slice(0, 6));
        expect(got[i][6]).toBeCloseTo(want[i][6], 9);
      }
      compared++;
    }
    expect(compared).toBeGreaterThan(2500);
  });
});
