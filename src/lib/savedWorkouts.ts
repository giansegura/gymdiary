import type { Day, Exercise, Plan, Session, SetEntry } from './types.ts';
import { DEFAULT_LOCALE, textsOf, type Locale } from '../i18n/locale.ts';
import { nameResolver } from './exerciseHistory.ts';
import { deletedDay, deletedExercise } from './history.ts';
import { newestFirst } from './progress.ts';
import { editableSets } from './session.ts';

type LoggedExercise = { exercise: Exercise; sets: SetEntry[] };

type Month = { start: Date; workouts: Session[] };

export const sessionPlan = (session: Session, plans: Plan[]): Plan =>
  plans.find(plan => plan.id === session.planId) ?? { id: session.planId ?? '', name: '', days: [] };

export const dayName = (day: Day | undefined, locale: Locale = DEFAULT_LOCALE) =>
  (day ? day.label || textsOf(locale).common.unnamed : deletedDay(locale).label);

export const workoutPlace = (session: Session, plans: Plan[], locale: Locale = DEFAULT_LOCALE) => {
  const { common, history } = textsOf(locale);
  const plan = sessionPlan(session, plans);
  const day = plan.days.find(d => d.id === session.dayId);
  return {
    day,
    planName: plans.includes(plan) ? plan.name || common.unnamed : history.deletedPlan,
    dayLabel: dayName(day, locale),
  };
};

export const workoutExercises = (session: Session, plans: Plan[], locale: Locale = DEFAULT_LOCALE): LoggedExercise[] => {
  const planned = sessionPlan(session, plans).days.flatMap(day => day.exercises);
  const resolveName = nameResolver(plans, session.planId);
  const shownName = (id: string) => {
    const name = resolveName(id, session.names?.[id]);
    if (name === undefined) return deletedExercise(id, locale).name;
    return name.trim() ? name : textsOf(locale).common.unnamed;
  };
  return Object.keys(session.exercises).flatMap((id) => {
    const sets = Object.values(editableSets(session, id));
    if (sets.length === 0) return [];
    const known = planned.find(exercise => exercise.id === id) ?? { id, sets: sets.length, reps: '' };
    return [{ exercise: { ...known, name: shownName(id) }, sets: sets.filter(set => set.done) }];
  });
};

export const workoutsByMonth = (sessions: Session[]) => {
  const months = new Map<number, Month>();
  [...sessions].sort(newestFirst).forEach((session) => {
    const date = new Date(session.date);
    const start = new Date(date.getFullYear(), date.getMonth(), 1);
    const month = months.get(start.getTime()) ?? { start, workouts: [] };
    month.workouts.push(session);
    months.set(start.getTime(), month);
  });
  return [...months.values()];
};
