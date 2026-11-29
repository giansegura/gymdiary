import type { Exercise, Session, SetEntry, Workout } from './types.ts';
import { isObject } from './schema.ts';
import { toKgWeight, toUnitWeight, type Unit } from './units.ts';

export const appendSession = (sessions: Session[], session: Session) => [...sessions, session];

export const latestSession = (sessions: Session[], planId: string | undefined, dayId: string) =>
  sessions.reduce<Session | undefined>(
    (latest, s) => (s.planId === planId && s.dayId === dayId && (!latest || s.date > latest.date) ? s : latest),
    undefined,
  );

type SessionFilter = { planId?: string; dayId?: string };

const matches = (session: Session, { planId, dayId }: SessionFilter) =>
  (planId === undefined || session.planId === planId) && (dayId === undefined || session.dayId === dayId);

export const countSessions = (sessions: Session[], filter: SessionFilter) => sessions.filter(s => matches(s, filter)).length;

const hasValues = (sets: Record<number, SetEntry> | undefined) => !!sets && Object.values(sets).some(set => set && (set.weight || set.reps));

const hasDone = (sets: Record<number, SetEntry> | undefined) => !!sets && Object.values(sets).some(set => set?.done);

type ConvertWeight = (weight: string | undefined, unit: Unit) => string | undefined;

const mapEntries = <T>(value: T, convert: (entry: unknown) => unknown) =>
  (isObject(value) ? Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, convert(entry)])) as T : value);

const convertSet = (set: unknown, convert: ConvertWeight, unit: Unit) =>
  (isObject(set) && 'weight' in set ? { ...set, weight: convert((set as SetEntry).weight, unit) } : set);

const convertSets = <T>(sets: T, convert: ConvertWeight, unit: Unit) =>
  mapEntries(sets, set => convertSet(set, convert, unit));

const convertWorkout = (workout: Workout, convert: ConvertWeight, unit: Unit) =>
  (unit === 'kg' ? workout : mapEntries(workout, sets => convertSets(sets, convert, unit)));

export const workoutInKg = (workout: Workout, unit: Unit) => convertWorkout(workout, toKgWeight, unit);

export const workoutInUnit = (workout: Workout, unit: Unit) => convertWorkout(workout, toUnitWeight, unit);

export const setsInKg = (session: Pick<Session, 'exercises' | 'unit'>, exerciseId: string) => {
  const sets = session.exercises[exerciseId];
  return session.unit === 'lb' ? convertSets(sets, toKgWeight, session.unit) : sets;
};

export const workoutTotals = (workout: unknown) => {
  const done = (isObject(workout) ? Object.values(workout) : [])
    .map(sets => (isObject(sets) ? Object.values(sets).filter(set => isObject(set) && set.done).length : 0))
    .filter(count => count > 0);
  return { exercises: done.length, sets: done.reduce((sum, count) => sum + count, 0) };
};

const withDotWeight = (set: SetEntry) =>
  (set.weight === undefined ? set : { ...set, weight: String(set.weight ?? '').replace(',', '.') });

const isSetKey = (key: string) => String(Number(key)) === key;

export const editableSets = (session: Pick<Session, 'exercises' | 'unit'>, exerciseId: string): Record<number, SetEntry> => {
  const sets: unknown = setsInKg(session, exerciseId);
  if (!isObject(sets)) return {};
  return Object.fromEntries(
    Object.entries(sets).flatMap(([n, set]) => (isSetKey(n) && isObject(set) ? [[n, withDotWeight(set)]] : [])),
  );
};

const correctSet = (stored: SetEntry, shown: SetEntry, draft: SetEntry, unit: Unit): SetEntry => {
  if (stored.done && !draft.done) return { ...stored, weight: '', reps: '', done: false };
  const changes: SetEntry = {
    ...(draft.weight !== shown.weight ? { weight: toUnitWeight(draft.weight, unit) } : {}),
    ...(draft.reps !== shown.reps ? { reps: draft.reps } : {}),
    ...(!!draft.done !== !!stored.done ? { done: draft.done } : {}),
  };
  return Object.keys(changes).length > 0 ? { ...stored, ...changes } : stored;
};

export const correctSession = (session: Session, exerciseId: string, draft: Record<number, SetEntry>): Session => {
  const shown = editableSets(session, exerciseId);
  const entries = Object.entries(session.exercises[exerciseId] ?? {}).map(([n, stored]) => {
    const key = Number(n);
    const editable = isSetKey(n) && shown[key] && draft[key];
    const next = editable ? correctSet(stored, shown[key], draft[key], session.unit ?? 'kg') : stored;
    return { n, stored, next };
  });
  if (entries.every(entry => entry.next === entry.stored)) return session;
  const sets = Object.fromEntries(entries.map(entry => [entry.n, entry.next]));
  return { ...session, exercises: { ...session.exercises, [exerciseId]: sets } };
};

export const exerciseNames = (exercises: Pick<Exercise, 'id' | 'name'>[], workout: Workout): Record<string, string> =>
  Object.fromEntries(Object.keys(workout).flatMap((id) => {
    const name = exercises.find(ex => ex.id === id)?.name;
    return name?.trim() ? [[id, name]] : [];
  }));

export const latestExerciseEntry = (
  sessions: Session[],
  planId: string | undefined,
  exerciseId: string,
  { onlyDone = false }: { onlyDone?: boolean } = {},
) => {
  const counts = onlyDone ? hasDone : hasValues;
  const session = sessions.reduce<Session | undefined>(
    (latest, s) => (
      s.planId === planId && counts(s.exercises?.[exerciseId]) && (!latest || s.date > latest.date) ? s : latest
    ),
    undefined,
  );
  if (!session) return null;
  return { date: session.date, sets: setsInKg(session, exerciseId), note: session.notes?.[exerciseId] };
};
