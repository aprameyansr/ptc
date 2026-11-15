import { describe, expect, it } from 'vitest';
import { PRESETS, PRESET_ORDER } from '../presets';
import { requirementFor, summarize, type AssessmentInput } from '../grade';

describe('course presets', () => {
  it('match the agreed weightages', () => {
    // name, weight %, out of (blank when it varies by course)
    const table = (id: keyof typeof PRESETS) => PRESETS[id].rows.map((r) => `${r.name} ${r.weight} /${r.outOf ?? ''}`);
    expect(table('theory')).toEqual(['CIA 1 10 /20', 'CIA 2 10 /20', 'Mid sem 30 /50', 'End sem 50 /100']);
    expect(table('theory-lab')).toEqual(['CIA 1 5 /', 'CIA 2 5 /', 'Mid sem 20 /50', 'Lab 40 /', 'End sem 30 /100']);
    expect(table('theory-assignment')).toEqual([
      'CIA 1 7.5 /20', 'CIA 2 7.5 /20', 'Assignment 5 /', 'Mid sem 30 /50', 'End sem 50 /100',
    ]);
    expect(PRESETS.custom.rows).toEqual([]);
  });

  it.each(PRESET_ORDER.filter((p) => p !== 'custom'))('%s totals exactly 100%% and ends on one final row', (id) => {
    const rows = PRESETS[id].rows;
    const rowsIn: AssessmentInput[] = rows.map((r, i) => ({ id: `${i}`, name: r.name, scored: '', outOf: '', weight: String(r.weight) }));
    const s = summarize(rowsIn, 'current');
    expect(s.tableError).toBeNull();
    expect(s.totalWeight).toBe(100);
    expect(rows.filter((r) => r.final).map((r) => r.name)).toEqual(['End sem']);
  });

  it('leaving End sem out in "What I need" mode gives the same requirement', () => {
    // Theory + Lab with everything but the end sem graded at 80%: the end sem (30%) is what's left either way.
    const graded = PRESETS['theory-lab'].rows.filter((r) => !r.final);
    const rowsIn: AssessmentInput[] = graded.map((r, i) => ({ id: `${i}`, name: r.name, scored: '40', outOf: '50', weight: String(r.weight) }));
    const without = summarize(rowsIn, 'needed');
    const withRow = summarize([...rowsIn, { id: 'x', name: 'End sem', scored: '', outOf: '100', weight: '30' }], 'needed');
    expect(without.remainingWeight).toBe(30);
    expect(requirementFor(81, without.earned, without.remainingWeight)).toEqual(
      requirementFor(81, withRow.earned, withRow.remainingWeight),
    );
    // 56 earned of 70; A+ needs 25 more of 30 = 83.34% (83.333… rounded up)
    expect(requirementFor(81, without.earned, without.remainingWeight)).toMatchObject({ kind: 'needs', percent: 83.34 });
  });
});
