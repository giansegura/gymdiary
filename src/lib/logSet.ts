import type { Exercise, SetEntry, Workout } from './types.ts';
import { hasReps } from './exerciseHistory.ts';
import { isObject } from './schema.ts';
import { isSetKey } from './session.ts';
import { isWeight, sameShownWeight, type Unit } from './units.ts';

export type Logged = { workout: Workout; baseline: Workout };

export type Field = 'weight' | 'reps';

export const missingFields = (set: SetEntry | undefined, weightless: boolean): Field[] => [
  ...(weightless || isWeight(set?.weight) ? [] : ['weight' as const]),
  ...(hasReps(set) ? [] : ['reps' as const]),
];

const numbered = (sets: unknown): [number, SetEntry][] => (isObject(sets)
  ? Object.entries(sets).flatMap(([n, set]): [number, SetEntry][] => (isSetKey(n) && isObject(set) ? [[Number(n), set]] : []))
  : []);

const withSet = (workout: Workout, exerciseId: string, n: number, set: SetEntry): Workout =>
  ({ ...workout, [exerciseId]: { ...workout[exerciseId], [n]: set } });

const place = ({ workout, baseline }: Logged, exerciseId: string, n: number, set: SetEntry, weight: string): Logged => ({
  workout: withSet(workout, exerciseId, n, set),
  baseline: withSet(baseline, exerciseId, n, { weight }),
});

const hadWeightOf = (set: SetEntry, base: string | undefined, previous: string, unit: Unit) =>
  (previous === '' ? !set.weight && base === '' : sameShownWeight(set.weight, previous, unit));

const carry = (logged: Logged, exerciseId: string, previous: string | undefined, weight: string, unit: Unit) => {
  if (previous === undefined || !isWeight(weight) || sameShownWeight(weight, previous, unit)) return logged;
  return numbered(logged.workout[exerciseId])
    .filter(([n, set]) => !set.done && hadWeightOf(set, logged.baseline[exerciseId]?.[n]?.weight, previous, unit))
    .reduce((next, [n, set]) => place(next, exerciseId, n, { ...set, weight }, weight), logged);
};

export const settleWeights = (logged: Logged, exerciseId: string, unit: Unit) =>
  numbered(logged.workout[exerciseId]).reduce((current, [n, set]) => {
    const previous = current.baseline[exerciseId]?.[n]?.weight;
    const { weight = '' } = set;
    if (!set.done || !isWeight(weight) || sameShownWeight(weight, previous, unit)) return current;
    return place(carry(current, exerciseId, previous, weight, unit), exerciseId, n, set, weight);
  }, logged);

const copyToNext = (logged: Logged, { id, sets }: Pick<Exercise, 'id' | 'sets'>, n: number) => {
  const next = logged.workout[id]?.[n + 1];
  if (n >= sets || next?.done || next?.weight || next?.reps) return logged;
  const { weight = '', reps = '' } = logged.workout[id][n];
  return place(logged, id, n + 1, { ...next, weight, reps, done: false }, weight);
};

export const markSet = (logged: Logged, exercise: Pick<Exercise, 'id' | 'sets'>, n: number, unit: Unit) => {
  const { id } = exercise;
  const settled = settleWeights(logged, id, unit);
  const set = { ...settled.workout[id]?.[n], done: true };
  const { weight = '' } = set;
  const carried = carry(settled, id, settled.baseline[id]?.[n]?.weight, weight, unit);
  return copyToNext(place(carried, id, n, set, weight), exercise, n);
};

export const unmarkSet = (logged: Logged, exerciseId: string, n: number): Logged => {
  const set = logged.workout[exerciseId]?.[n];
  return set?.done ? { ...logged, workout: withSet(logged.workout, exerciseId, n, { ...set, done: false }) } : logged;
};

export const baselineOf = (workout: Workout): Workout => Object.fromEntries(
  Object.entries(isObject(workout) ? workout : {}).map(([exerciseId, sets]) => [
    exerciseId,
    Object.fromEntries(numbered(sets)
      .filter(([, set]) => set.weight || set.reps)
      .map(([n, set]) => [n, { weight: set.weight ?? '' }])),
  ]),
);
