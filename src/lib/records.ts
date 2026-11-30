import type { SetEntry } from './types.ts';
import { countedSets, repsOf, type ExerciseEntry } from './exerciseHistory.ts';
import { parseWeight, weightGain, type Unit } from './units.ts';

export type RecordKind = 'weight' | 'reps';

const loadsOf = (sets: SetEntry[]) => sets.map(set => parseWeight(set.weight)).filter(load => load > 0);

const mostReps = (sets: SetEntry[]) => Math.max(...sets.map(repsOf));

export const recordKind = (sets: SetEntry[], earlier: SetEntry[], unit: Unit): RecordKind | null => {
  const loads = loadsOf(sets);
  const earlierLoads = loadsOf(earlier);
  if (loads.length > 0) {
    const top = Math.max(...loads);
    const beatsAll = earlierLoads.length > 0 && earlierLoads.every(load => weightGain(top, load, unit) > 0);
    return beatsAll ? 'weight' : null;
  }
  const bodySets = (list: SetEntry[]) => (earlierLoads.length > 0 ? list.filter(set => set.weight === 'PC') : list);
  const now = bodySets(sets);
  const before = bodySets(earlier);
  return now.length > 0 && before.length > 0 && mostReps(now) > mostReps(before) ? 'reps' : null;
};

export const entrySets = ({ session, exerciseId }: ExerciseEntry) => Object.values(countedSets(session, exerciseId));

export const entryRecord = (
  entry: ExerciseEntry,
  history: ExerciseEntry[],
  unit: Unit,
  include: (set: SetEntry) => boolean = () => true,
) => recordKind(
  entrySets(entry).filter(include),
  history.filter(({ session }) => session.date < entry.session.date).flatMap(entrySets),
  unit,
);
