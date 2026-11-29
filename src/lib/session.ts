import type { Session, SetEntry } from './types.ts';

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
  return { date: session.date, sets: session.exercises[exerciseId], note: session.notes?.[exerciseId] };
};
