import { MAX_REPS, factorAt, isValidReps, isValidWeight } from './oneRepMax.ts';
import { loadStep } from './plates.ts';
import { roundTo, type Unit } from './units.ts';

export const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10] as const;

export const rir = (rpe: number) => 10 - rpe;

export const isValidRpe = (rpe: number) => (RPE_VALUES as readonly number[]).includes(rpe);

export const repsToFailure = (reps: number, rpe: number) => reps + rir(rpe);

export const isWithinFormulas = (reps: number, rpe: number) =>
  isValidReps(reps) && isValidRpe(rpe) && repsToFailure(reps, rpe) <= MAX_REPS;

export const oneRepMaxFromRpe = (weight: number, reps: number, rpe: number) => {
  if (!isValidWeight(weight) || !isWithinFormulas(reps, rpe)) return null;
  return weight * factorAt(repsToFailure(reps, rpe));
};

export const weightForRpe = (oneRepMax: number, reps: number, rpe: number, unit: Unit) => {
  if (!Number.isFinite(oneRepMax) || oneRepMax <= 0 || !isWithinFormulas(reps, rpe)) return null;
  return roundTo(oneRepMax / factorAt(repsToFailure(reps, rpe)), loadStep(unit));
};
