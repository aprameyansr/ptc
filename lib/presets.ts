/**
 * Course types for the grade calculator. Choosing one fills the table with its assessments, weights and, where it's
 * fixed, what each is out of (Mid sem 50, End sem 100, CIAs 20 in theory courses), so mostly only marks need typing.
 * Each preset's weights total 100.
 *
 * The End sem row is marked `final`: in "What I need" mode it is left out, because the remaining weight is exactly
 * what the calculator works out a requirement for.
 */
export type PresetId = 'theory' | 'theory-lab' | 'theory-assignment' | 'custom';

export interface PresetRow {
  name: string;
  weight: number;
  /** What the assessment is marked out of, when it's the same for every course of this type. */
  outOf?: number;
  final?: boolean;
}

export const PRESETS: Record<PresetId, { label: string; rows: PresetRow[] }> = {
  theory: {
    label: 'Theory',
    rows: [
      { name: 'CIA 1', weight: 10, outOf: 20 },
      { name: 'CIA 2', weight: 10, outOf: 20 },
      { name: 'Mid sem', weight: 30, outOf: 50 },
      { name: 'End sem', weight: 50, outOf: 100, final: true },
    ],
  },
  'theory-lab': {
    label: 'Theory + Lab',
    rows: [
      { name: 'CIA 1', weight: 5 },
      { name: 'CIA 2', weight: 5 },
      { name: 'Mid sem', weight: 20, outOf: 50 },
      { name: 'Lab', weight: 40 },
      { name: 'End sem', weight: 30, outOf: 100, final: true },
    ],
  },
  'theory-assignment': {
    label: 'Theory + Assignment',
    rows: [
      { name: 'CIA 1', weight: 7.5, outOf: 20 },
      { name: 'CIA 2', weight: 7.5, outOf: 20 },
      { name: 'Assignment', weight: 5 },
      { name: 'Mid sem', weight: 30, outOf: 50 },
      { name: 'End sem', weight: 50, outOf: 100, final: true },
    ],
  },
  custom: { label: 'Custom', rows: [] },
};

export const PRESET_ORDER: PresetId[] = ['theory', 'theory-lab', 'theory-assignment', 'custom'];
