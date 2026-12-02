import { MAX_LOAD, loadStep } from './plates.ts';
import { roundTo, type Unit } from './units.ts';

export const MAX_REPS = 12;

export const FORMULA_IDS = ['epley', 'brzycki', 'lander', 'lombardi', 'mayhew', 'oconner', 'wathen'] as const;

export type FormulaId = (typeof FORMULA_IDS)[number];

const FACTORS: Record<FormulaId, (reps: number) => number> = {
  epley: reps => 1 + reps / 30,
  brzycki: reps => 36 / (37 - reps),
  lander: reps => 100 / (101.3 - 2.67123 * reps),
  lombardi: reps => reps ** 0.1,
  mayhew: reps => 100 / (52.2 + 41.9 * Math.E ** (-0.055 * reps)),
  oconner: reps => 1 + reps / 40,
  wathen: reps => 100 / (48.8 + 53.8 * Math.E ** (-0.075 * reps)),
};

export const formulaFactor = (id: FormulaId, reps: number) => (reps <= 1 ? 1 : FACTORS[id](reps));

const meanFactor = (reps: number) =>
  FORMULA_IDS.reduce((sum, id) => sum + FACTORS[id](reps), 0) / FORMULA_IDS.length;

export const factorAt = (reps: number) => {
  if (reps <= 1) return 1;
  if (reps < 2) return 1 + (reps - 1) * (meanFactor(2) - 1);
  return meanFactor(reps);
};

export const MIN_WEIGHT = 1;

export const isValidWeight = (weight: number) => Number.isFinite(weight) && weight >= MIN_WEIGHT && weight <= MAX_LOAD;

export const isValidReps = (reps: number) => Number.isInteger(reps) && reps >= 1 && reps <= MAX_REPS;

export type Estimate = {
  average: number;
  formulas: { id: FormulaId; value: number }[];
  min: number;
  max: number;
};

export const estimateOneRepMax = (weight: number, reps: number): Estimate | null => {
  if (!isValidWeight(weight) || !isValidReps(reps)) return null;
  const formulas = FORMULA_IDS.map(id => ({ id, value: weight * formulaFactor(id, reps) }));
  const values = formulas.map(formula => formula.value);
  return { average: weight * factorAt(reps), formulas, min: Math.min(...values), max: Math.max(...values) };
};

export const weightFor = (oneRepMax: number, reps: number) => oneRepMax / factorAt(reps);

export const repsAt = (fraction: number) => {
  const target = 1 / fraction;
  if (factorAt(MAX_REPS) < target) return null;
  let low = 1;
  let high = MAX_REPS;
  for (let step = 0; step < 40; step += 1) {
    const middle = (low + high) / 2;
    if (factorAt(middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
};

export const PERCENTAGES = [100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50] as const;

export type PercentageRow = { percent: number; weight: number | null; reps: number | null };

export const percentageRows = (oneRepMax: number, unit: Unit): PercentageRow[] | null => {
  if (!isValidWeight(oneRepMax)) return null;
  return PERCENTAGES.map(percent => {
    const reps = repsAt(percent / 100);
    const rounded = reps === null ? null : Math.round(reps);
    const weight = roundTo(oneRepMax * (percent / 100), loadStep(unit));
    return {
      percent,
      weight: weight > 0 ? weight : null,
      reps: rounded === null || rounded > MAX_REPS ? null : rounded,
    };
  });
};

export type WeightedEstimate = { total: Estimate; ballast: number; ballastFormulas: { id: FormulaId; value: number }[] };

export const estimateWeighted = (bodyWeight: number, ballast: number, reps: number): WeightedEstimate | null => {
  if (!isValidWeight(bodyWeight) || !Number.isFinite(ballast) || ballast < 0) return null;
  const total = estimateOneRepMax(bodyWeight + ballast, reps);
  if (!total) return null;
  return {
    total,
    ballast: total.average - bodyWeight,
    ballastFormulas: total.formulas.map(({ id, value }) => ({ id, value: value - bodyWeight })),
  };
};
