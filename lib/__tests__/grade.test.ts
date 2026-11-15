import { describe, expect, it } from 'vitest';
import { letterFor, marksNeeded, requirementFor, summarize, type AssessmentInput } from '../grade';
import { ceilTo, floorTo, parseInput } from '../numbers';

let n = 0;
const row = (scored: string, outOf: string, weight: string, name = ''): AssessmentInput => ({
  id: `r${n++}`,
  name,
  scored,
  outOf,
  weight,
});

describe('parseInput', () => {
  it('reads plain numbers and decimals', () => {
    expect(parseInput('18')).toBe(18);
    expect(parseInput(' 18.5 ')).toBe(18.5);
    expect(parseInput('.5')).toBe(0.5);
    expect(parseInput('18.')).toBe(18);
    expect(parseInput('0')).toBe(0);
  });
  it('treats empty as null and rejects anything else', () => {
    expect(parseInput('')).toBeNull();
    expect(parseInput('   ')).toBeNull();
    for (const bad of ['-1', '1e3', '1,5', 'abc', '1.2.3', '.', '+4']) expect(parseInput(bad)).toBeNaN();
  });
});

describe('rounding for display', () => {
  it('never rounds a grade up across a boundary', () => {
    expect(floorTo(90.996)).toBe(90.99);
    expect(floorTo(90.99)).toBe(90.99);
    expect(floorTo(85.4)).toBe(85.4);
    expect(floorTo(100)).toBe(100);
  });
  it('rounds a requirement up so it is always enough', () => {
    expect(ceilTo(3.3333333)).toBe(3.34);
    expect(ceilTo(70)).toBe(70);
    expect(ceilTo(76.6)).toBe(76.6);
  });
});

describe('letterFor: strict boundaries', () => {
  it.each([
    [100, 'O'], [91, 'O'], [90.99, 'A+'], [81, 'A+'], [80.99, 'A'], [71, 'A'], [70.99, 'B+'],
    [61, 'B+'], [60.99, 'B'], [51, 'B'], [50.99, 'P'], [41, 'P'], [40.99, 'F'], [0, 'F'],
  ])('%d%% is %s', (p, g) => expect(letterFor(p)).toBe(g));

  it('is not fooled by floating point noise', () => {
    expect(letterFor(90.99999999999999)).toBe('O'); // 91 on paper
    expect(letterFor(91.00000000000001)).toBe('O');
    expect(letterFor(90.9999)).toBe('A+'); // genuinely below 91
  });
});

describe('summarize: the original site’s example', () => {
  // CIA 1 18/20 (10%), Mid sem 42/50 (30%), CIA 2 17/20 (10%), End sem not written yet (50%).
  const rows = [row('18', '20', '10'), row('42', '50', '30'), row('17', '20', '10'), row('', '100', '50')];

  it('averages the graded half', () => {
    const s = summarize(rows, 'current');
    expect(s.errors).toEqual([]);
    expect(s.tableError).toBeNull();
    expect(s.earned).toBe(42.7); // 9 + 25.2 + 8.5
    expect(s.gradedWeight).toBe(50);
    expect(s.current).toBe(85.4);
    expect(letterFor(s.current!)).toBe('A+');
    expect(s.remainingWeight).toBe(50);
    expect(s.bestPossible).toBe(92.7);
  });

  it('works out what each grade needs on the end sem', () => {
    const s = summarize(rows, 'needed');
    expect(requirementFor(91, s.earned, s.remainingWeight)).toEqual({ kind: 'needs', percent: 96.6, exact: 96.6 });
    expect(requirementFor(81, s.earned, s.remainingWeight)).toEqual({ kind: 'needs', percent: 76.6, exact: 76.6 });
    expect(requirementFor(71, s.earned, s.remainingWeight)).toEqual({ kind: 'needs', percent: 56.6, exact: 56.6 });
    expect(requirementFor(41, s.earned, s.remainingWeight)).toEqual({ kind: 'secured' });
    // 96.6% of an end sem out of 100 is 96.6 marks.
    expect(marksNeeded(96.6, 100)).toBe(96.6);
  });

  it('checks the requirement really reaches the target', () => {
    const s = summarize(rows, 'needed');
    const r = requirementFor(81, s.earned, s.remainingWeight);
    if (r.kind !== 'needs') throw new Error('expected needs');
    const final = s.earned + (r.percent / 100) * s.remainingWeight;
    expect(letterFor(final)).toBe('A+');
  });
});

describe('summarize: validation', () => {
  it('demands weights total 100% for the current grade', () => {
    const s = summarize([row('18', '20', '40'), row('30', '50', '50')], 'current');
    expect(s.tableError).toBe('Weights add up to 90%. They need to total 100%.');
  });

  it('accepts 33.3 + 33.3 + 33.4 as exactly 100', () => {
    const s = summarize([row('10', '10', '33.3'), row('10', '10', '33.3'), row('10', '10', '33.4')], 'current');
    expect(s.tableError).toBeNull();
    expect(s.current).toBe(100);
  });

  it('lets the "needed" mode leave assessments unlisted, but not exceed 100', () => {
    expect(summarize([row('18', '20', '40')], 'needed').tableError).toBeNull();
    expect(summarize([row('18', '20', '60'), row('', '', '50')], 'needed').tableError).toBe(
      'Weights add up to 110%. They can’t go over 100%.',
    );
  });

  it('reports bad fields on the row they belong to and leaves the row out', () => {
    const r1 = row('25', '20', '10');
    const r2 = row('18', '', '10');
    const r3 = row('18', '20', '');
    const r4 = row('x', '0', '120');
    const s = summarize([r1, r2, r3, r4], 'current');
    expect(s.errors).toEqual([
      { rowId: r1.id, field: 'scored', message: 'Marks can’t be more than the total' },
      { rowId: r2.id, field: 'outOf', message: 'Add what the marks are out of' },
      { rowId: r3.id, field: 'weight', message: 'Add how much this counts, in %' },
      { rowId: r4.id, field: 'scored', message: 'Enter marks as a number, like 18 or 18.5' },
      { rowId: r4.id, field: 'outOf', message: 'The total has to be more than 0' },
      { rowId: r4.id, field: 'weight', message: 'A weight can’t be more than 100%' },
    ]);
    expect(s.assessments).toEqual([]);
    expect(s.tableError).toBeNull(); // field errors come first
  });

  it('skips blank rows and names', () => {
    const s = summarize([row('', '', '', 'Quiz'), row('45', '50', '100', 'Final')], 'current');
    expect(s.errors).toEqual([]);
    expect(s.current).toBe(90);
    expect(letterFor(s.current!)).toBe('A+');
  });

  it('allows full marks and zero marks', () => {
    expect(summarize([row('20', '20', '100')], 'current').current).toBe(100);
    expect(summarize([row('0', '20', '100')], 'current').current).toBe(0);
  });

  it('has no current grade until something is graded', () => {
    const s = summarize([row('', '50', '100')], 'needed');
    expect(s.current).toBeNull();
    expect(requirementFor(91, s.earned, s.remainingWeight)).toEqual({ kind: 'needs', percent: 91, exact: 91 });
  });
});

describe('requirementFor: edges', () => {
  it('out of reach when more than 100% is needed', () => {
    expect(requirementFor(91, 20, 50)).toEqual({ kind: 'out-of-reach' });
  });
  it('exactly 100% is still reachable', () => {
    expect(requirementFor(91, 41, 50)).toEqual({ kind: 'needs', percent: 100, exact: 100 });
  });
  it('missed when nothing is left', () => {
    expect(requirementFor(91, 85, 0)).toEqual({ kind: 'missed' });
    expect(requirementFor(81, 85, 0)).toEqual({ kind: 'secured' });
  });
  it('rounds up, never down', () => {
    // 1 point short over 30% remaining = 3.333…%
    const r = requirementFor(71, 70, 30);
    expect(r).toMatchObject({ kind: 'needs', percent: 3.34 });
    if (r.kind === 'needs') expect(marksNeeded(r.exact, 50)).toBe(1.67);
  });
  it('a target exactly equal to the points earned is secured', () => {
    expect(requirementFor(81, 81, 20)).toEqual({ kind: 'secured' });
  });
});

describe('random cross-check against a direct formula', () => {
  it('current grade equals the weighted average, and the requirement lands on the target', () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let t = 0; t < 2000; t++) {
      const k = 1 + Math.floor(rand() * 5);
      const rows: AssessmentInput[] = [];
      let weightLeft = 100;
      let earnedDirect = 0;
      let gradedDirect = 0;
      for (let i = 0; i < k; i++) {
        const outOf = [10, 20, 25, 50, 100][Math.floor(rand() * 5)];
        const scored = Math.round(rand() * outOf * 2) / 2; // half marks
        const w = i === k - 1 ? weightLeft : Math.max(1, Math.floor(rand() * (weightLeft / 2)));
        weightLeft -= w;
        const graded = rand() > 0.3;
        rows.push(row(graded ? String(scored) : '', String(outOf), String(w)));
        if (graded) {
          earnedDirect += (scored * w) / outOf;
          gradedDirect += w;
        }
      }
      const s = summarize(rows, 'needed');
      expect(s.errors).toEqual([]);
      expect(s.earned).toBeCloseTo(earnedDirect, 9);
      if (gradedDirect > 0) expect(s.current!).toBeCloseTo((earnedDirect / gradedDirect) * 100, 9);
      for (const target of [91, 81, 71, 61, 51, 41]) {
        const r = requirementFor(target, s.earned, s.remainingWeight);
        if (r.kind === 'needs') {
          // Scoring the shown percentage reaches the target; 0.01 less than the exact need does not.
          expect(letterFor(s.earned + (r.percent / 100) * s.remainingWeight)).toBe(letterFor(target));
          expect(s.earned + (r.percent / 100) * s.remainingWeight).toBeGreaterThanOrEqual(target - 1e-9);
          expect(s.earned + ((r.exact - 0.01) / 100) * s.remainingWeight).toBeLessThan(target);
          expect(r.percent - r.exact).toBeLessThan(0.01 + 1e-9);
        } else if (r.kind === 'secured') {
          expect(s.earned).toBeGreaterThanOrEqual(target - 1e-9);
        } else if (r.kind === 'out-of-reach') {
          expect(s.bestPossible).toBeLessThan(target);
        }
      }
    }
  });
});
