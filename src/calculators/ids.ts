export const CALCULATOR_KEY = {
  'one-rep-max': 'oneRepMax',
  percentages: 'percentages',
  rpe: 'rpe',
  plates: 'plates',
} as const;

export type CalculatorId = keyof typeof CALCULATOR_KEY;

export const CALCULATOR_IDS = Object.keys(CALCULATOR_KEY) as CalculatorId[];
