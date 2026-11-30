import type { Exercise, Plan, Session, SetEntry } from './types.ts';
import { exercisesFor } from './plans.ts';
import { isObject } from './schema.ts';
import { isSetKey, setsInKg } from './session.ts';
import { parseWeight } from './units.ts';

export type ExerciseEntry = { session: Session; exerciseId: string };

export type LastTime = { date: string; sets: Record<number, SetEntry> };

export type LastNote = { date: string; text: string };

export type Fill = Record<number, { weight: string; reps: string }>;

export const repsOf = (set: SetEntry | undefined) => parseInt(String(set?.reps ?? ''), 10);

export const hasReps = (set: SetEntry | undefined) => repsOf(set) > 0;

const counts = ([n, set]: [string, unknown]) => isSetKey(n) && isObject(set) && !!set.done && hasReps(set);

export const countedSets = (session: Pick<Session, 'exercises' | 'unit'>, exerciseId: string): Record<number, SetEntry> => {
  const sets: unknown = setsInKg(session, exerciseId);
  return isObject(sets) ? Object.fromEntries(Object.entries(sets).filter(counts)) as Record<number, SetEntry> : {};
};

const isEmpty = (sets: Record<number, SetEntry>) => Object.keys(sets).length === 0;

const comparable = (name: unknown) =>
  (typeof name === 'string' ? name.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase() : '');

const currentNames = (plans: Plan[]) =>
  new Map([...exercisesFor({ plans }, undefined)].reverse().map(exercise => [exercise.id, exercise.name]));

export const nameResolver = (plans: Plan[], planId: string | undefined) => {
  const own = currentNames(plans.filter(p => p.id === planId));
  const others = currentNames(plans.filter(p => p.id !== planId));
  return (id: string, saved: string | undefined) =>
    own.get(id) ?? (planId === undefined ? others.get(id) ?? saved : saved ?? others.get(id));
};

const hasSets = (session: Session, exerciseId: string) => !!session.exercises?.[exerciseId];

const namedEntries = (sessions: Session[], plans: Plan[], name: string) => {
  const byPlan = new Map<string | undefined, ReturnType<typeof nameResolver>>();
  const resolverFor = (planId: string | undefined) => {
    const resolve = byPlan.get(planId) ?? nameResolver(plans, planId);
    byPlan.set(planId, resolve);
    return resolve;
  };
  return sessions.flatMap(session => Object.keys(session.exercises)
    .filter(id => hasSets(session, id) && comparable(resolverFor(session.planId)(id, session.names?.[id])) === name)
    .map(exerciseId => ({ session, exerciseId })));
};

const ownEntries = (sessions: Session[], planId: string | undefined, exerciseId: string): ExerciseEntry[] => sessions
  .filter(session => session.planId === planId && hasSets(session, exerciseId))
  .map(session => ({ session, exerciseId }));

const sameNameEntries = (sessions: Session[], plans: Plan[], exercise: Pick<Exercise, 'name'>) => {
  const name = comparable(exercise.name);
  return name ? namedEntries(sessions, plans, name) : [];
};

export const exerciseEntries = (
  sessions: Session[],
  plans: Plan[],
  planId: string | undefined,
  exercise: Pick<Exercise, 'id' | 'name'>,
): ExerciseEntry[] => {
  const own = ownEntries(sessions, planId, exercise.id);
  if (own.some(({ session, exerciseId }) => !isEmpty(countedSets(session, exerciseId)))) return own;
  const named = sameNameEntries(sessions, plans, exercise);
  return named.length > 0 ? named : own;
};

export const allEntries = (
  sessions: Session[],
  plans: Plan[],
  planId: string | undefined,
  exercise: Pick<Exercise, 'id' | 'name'>,
): ExerciseEntry[] => [...ownEntries(sessions, planId, exercise.id), ...sameNameEntries(sessions, plans, exercise)];

export const lastTime = (entries: ExerciseEntry[]) =>
  entries.reduce<LastTime | null>((latest, { session, exerciseId }) => {
    if (latest && session.date <= latest.date) return latest;
    const sets = countedSets(session, exerciseId);
    return isEmpty(sets) ? latest : { date: session.date, sets };
  }, null);

const fillWeight = (weight: string | undefined) => {
  if (weight === 'PC') return weight;
  const value = parseWeight(weight);
  return Number.isNaN(value) ? '' : String(value);
};

export const fillSets = (last: LastTime | null, count: number): Fill => {
  const filled: Fill = {};
  if (!last) return filled;
  const later = Object.keys(last.sets).map(Number).filter(n => n > 1);
  let source: SetEntry | undefined = last.sets[1] ?? last.sets[Math.min(...later)];
  for (let n = 1; n <= count && source; n++) {
    source = last.sets[n] ?? source;
    filled[n] = { weight: fillWeight(source.weight), reps: String(source.reps) };
  }
  return filled;
};

const noteOf = ({ session, exerciseId }: ExerciseEntry) => String(session.notes?.[exerciseId] ?? '').trim();

export const lastNote = (entries: ExerciseEntry[]): LastNote | null => {
  const notes = new Map<Session, string>();
  entries.forEach(entry => notes.set(entry.session, notes.get(entry.session) || noteOf(entry)));
  const newest = [...notes].sort(([a], [b]) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const from = newest.findIndex(([, text]) => text);
  if (from === -1) return null;
  const [, text] = newest[from];
  const older = newest.slice(from);
  const changed = older.findIndex(([, other]) => other !== text);
  const [first] = older[(changed === -1 ? older.length : changed) - 1];
  return { date: first.date, text };
};
