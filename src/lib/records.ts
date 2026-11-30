import type { SetEntry } from './types.ts';
import { countedSets, repsOf, type ExerciseEntry } from './exerciseHistory.ts';
import { parseWeight, weightGain, type Unit } from './units.ts';

export type RecordKind = 'weight' | 'reps';

const loadsOf = (sets: SetEntry[]) => sets.map(set => parseWeight(set.weight)).filter(load => load > 0);

const mostReps = (sets: SetEntry[]) => Math.max(...sets.map(repsOf));

const isWeightRecord = (sets: SetEntry[], earlier: SetEntry[], unit: Unit) => {
  const loads = loadsOf(sets);
  const earlierLoads = loadsOf(earlier);
  if (loads.length === 0 || earlierLoads.length === 0) return false;
  const top = Math.max(...loads);
  return earlierLoads.every(load => weightGain(top, load, unit) > 0);
};

const isRepsRecord = (sets: SetEntry[], earlier: SetEntry[]) => {
  const weighted = loadsOf(sets).length > 0 || loadsOf(earlier).length > 0;
  const bodySets = (list: SetEntry[]) => (weighted ? list.filter(set => set.weight === 'PC') : list);
  const now = bodySets(sets);
  const before = bodySets(earlier);
  return now.length > 0 && before.length > 0 && mostReps(now) > mostReps(before);
};

export const recordKind = (sets: SetEntry[], earlier: SetEntry[], unit: Unit): RecordKind | null => {
  if (isWeightRecord(sets, earlier, unit)) return 'weight';
  return isRepsRecord(sets, earlier) ? 'reps' : null;
};

export const entrySets = ({ session, exerciseId }: ExerciseEntry) => Object.values(countedSets(session, exerciseId));

const setsBefore = ({ session }: ExerciseEntry, history: ExerciseEntry[]) =>
  history.filter(other => other.session.date < session.date).flatMap(entrySets);

export const entryRecord = (entry: ExerciseEntry, history: ExerciseEntry[], unit: Unit) =>
  recordKind(entrySets(entry), setsBefore(entry, history), unit);

export const entryRepsRecord = (
  entry: ExerciseEntry,
  history: ExerciseEntry[],
  include: (set: SetEntry) => boolean = () => true,
) => isRepsRecord(entrySets(entry).filter(include), setsBefore(entry, history));
