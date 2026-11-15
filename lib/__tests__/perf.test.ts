import { describe, expect, it } from 'vitest';
import { planGrades, PLAN_GRADES } from '../gpa';

const all = [...PLAN_GRADES];

describe('plan search stays fast on large inputs', () => {
  it.each([
    ['12 mixed courses', [4, 4, 3, 3, 3, 2, 1.5, 1, 4, 3, 2, 0.5]],
    ['20 courses, all 3 credits', Array(20).fill(3)],
    ['20 courses, varied', [4, 3, 2, 1, 1.5, 4, 3, 2, 1, 2.5, 4, 3, 2, 1, 1.5, 4, 3, 2, 1, 0.5]],
  ])('%s', (_, credits) => {
    const courses = (credits as number[]).map((c, i) => ({ id: `c${i}`, credits: c, allowed: all }));
    const total = courses.reduce((s, c) => s + c.credits, 0);
    for (const avg of [5.3, 7.77, 9.41]) {
      const t0 = performance.now();
      const { plans } = planGrades(courses, total * avg);
      const ms = performance.now() - t0;
      expect(plans.length).toBeGreaterThan(0);
      expect(ms).toBeLessThan(1500);
    }
  });
});
