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
