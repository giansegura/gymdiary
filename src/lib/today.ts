import type { Day, Session } from './types.ts';

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

type Suggestion = { doneToday: Day | null; next: Day | null };

export const suggestDay = (
  days: Day[],
  sessions: Session[],
  planId: string | undefined,
  now: Date,
): Suggestion => {
  const trainable = days.filter(d => d.exercises.length > 0);
  if (trainable.length === 0) return { doneToday: null, next: null };
  const ids = new Set(trainable.map(d => d.id));
  const last = sessions.reduce<Session | undefined>(
    (latest, s) => (s.planId === planId && ids.has(s.dayId) && (!latest || s.date > latest.date) ? s : latest),
    undefined,
  );
  if (!last) return { doneToday: null, next: trainable[0] };
  const index = trainable.findIndex(d => d.id === last.dayId);
  return {
    doneToday: sameDay(new Date(last.date), now) ? trainable[index] : null,
    next: trainable[(index + 1) % trainable.length],
  };
};
