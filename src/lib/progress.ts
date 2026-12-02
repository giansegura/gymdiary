import type { Exercise, Session } from './types.ts';
import { LOCALE_TAG } from '../i18n/langs.ts';
import { DEFAULT_LOCALE, textsOf, type Locale } from '../i18n/locale.ts';
import { doneSets } from './history.ts';
import { displayWeight, fromKg, parseWeight, type Unit } from './units.ts';
import { setsInKg } from './session.ts';
import { countedSets, repsOf, type ExerciseEntry } from './exerciseHistory.ts';
import { entryRecord, entryRepsRecord } from './records.ts';
import { formatWeightGain } from './format.ts';

export type ProgressExercise = Pick<Exercise, 'id' | 'name' | 'reps'>;

export type Period = 'week' | 'month';
export type Metric = 'max' | 'volume';

type Point = { date: Date; weight: number; reps: number };

const PERIOD_COUNT: Record<Period, number> = { week: 8, month: 6 };

const numberFormat = (lang: Locale['lang']) =>
  new Intl.NumberFormat(LOCALE_TAG[lang], { useGrouping: 'always', maximumFractionDigits: 1 });

const parseReps = (reps: string | undefined) => parseInt(reps ?? '', 10);

const points = (entries: ExerciseEntry[]): Point[] => entries
  .flatMap(({ session, exerciseId }) => Object.values(countedSets(session, exerciseId))
    .map(set => ({ date: new Date(session.date), weight: parseWeight(set.weight), reps: parseReps(set.reps) })));

const unitFor = (sets: Point[], exercise: Pick<Exercise, 'reps'>) => {
  if (sets.some(s => s.weight > 0)) return 'kg';
  return /\d\s*s$/i.test(exercise.reps ?? '') ? 's' : 'reps';
};

export const exerciseUnit = (entries: ExerciseEntry[], exercise: Pick<Exercise, 'reps'>) =>
  unitFor(points(entries), exercise);

const startOfWeek = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));

const startOfMonth = (date: Date) => new Date(date.getFullYear(), date.getMonth(), 1);

const shift = (start: Date, period: Period, n: number) => (period === 'week'
  ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7 * n)
  : new Date(start.getFullYear(), start.getMonth() + n, 1));

const measure = (sets: Point[], unit: string, metric: Metric) => {
  const values = sets
    .filter(s => unit !== 'kg' || s.weight > 0)
    .map(s => {
      if (unit !== 'kg') return s.reps;
      return metric === 'max' ? s.weight : s.weight * s.reps;
    });
  if (values.length === 0) return 0;
  return metric === 'max' ? Math.max(...values) : values.reduce((sum, v) => sum + v, 0);
};

type SeriesOptions = { period: Period; metric: Metric; now: Date };

export const newestFirst = (a: Pick<Session, 'date'>, b: Pick<Session, 'date'>) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0);

type Figure = { from: Date; unit: string; value: number; displayUnit: Unit };

const isRecordFigure = (entries: ExerciseEntry[], history: ExerciseEntry[], { from, unit, value, displayUnit }: Figure) => {
  const holdsRecord = (entry: ExerciseEntry) => (unit === 'kg'
    ? entryRecord(entry, history, displayUnit) === 'weight'
    : entryRepsRecord(entry, history));
  const newest = history
    .filter(({ session }) => new Date(session.date) >= from)
    .sort((a, b) => newestFirst(a.session, b.session))
    .find(holdsRecord);
  if (!newest) return false;
  if (!entries.some(({ session, exerciseId }) => session === newest.session && exerciseId === newest.exerciseId)) return false;
  return unit === 'kg' || entryRepsRecord(newest, history, set => repsOf(set) === value);
};

export const progressSeries = (
  entries: ExerciseEntry[],
  exercise: Pick<Exercise, 'reps'>,
  { period, metric, now }: SeriesOptions,
) => {
  const sets = points(entries);
  const unit = unitFor(sets, exercise);
  const between = (from: Date, to: Date) => sets.filter(s => s.date >= from && s.date < to);
  const currentStart = period === 'week' ? startOfWeek(now) : startOfMonth(now);
  const count = PERIOD_COUNT[period];
  const periods = Array.from({ length: count }, (_, i) => {
    const start = shift(currentStart, period, i - (count - 1));
    return { start, value: measure(between(start, shift(start, period, 1)), unit, metric) };
  });
  return { unit, empty: sets.length === 0, periods };
};

export const lastWorkout = (
  entries: ExerciseEntry[],
  exercise: Pick<Exercise, 'reps'>,
  { metric, displayUnit = 'kg', history = entries }: { metric: Metric; displayUnit?: Unit; history?: ExerciseEntry[] },
) => {
  const unit = unitFor(points(entries), exercise);
  const bySession = new Map<Session, ExerciseEntry[]>();
  entries.forEach((entry) => {
    const own = bySession.get(entry.session);
    if (own) own.push(entry);
    else bySession.set(entry.session, [entry]);
  });
  const workouts = Array.from(bySession, ([session, own]) => ({ session, own, value: measure(points(own), unit, metric) }))
    .filter(workout => workout.value > 0)
    .sort((a, b) => newestFirst(a.session, b.session));
  const [last, before] = workouts;
  if (!last) return null;
  const record = metric === 'max'
    && isRecordFigure(last.own, history, { from: new Date(last.session.date), unit, value: last.value, displayUnit });
  return { unit, date: last.session.date, value: last.value, previous: before ? before.value : null, record };
};

export const progressDisplayValue = (value: number, unit: string, locale: Locale = DEFAULT_LOCALE, metric: Metric = 'volume') => {
  if (unit !== 'kg') return value;
  return metric === 'max' ? displayWeight(value, locale.unit) : fromKg(value, locale.unit);
};

export const progressUnitLabel = (unit: string, locale: Locale = DEFAULT_LOCALE, amount?: number) => {
  if (unit === 'kg') return locale.unit;
  return unit === 'reps' && amount === 1 ? textsOf(locale).progress.rep : unit;
};

export const formatProgressValue = (value: number, unit: string, locale: Locale = DEFAULT_LOCALE, metric: Metric = 'volume') => {
  const shown = progressDisplayValue(value, unit, locale, metric);
  return `${numberFormat(locale.lang).format(shown)} ${progressUnitLabel(unit, locale, shown)}`;
};

const roundOne = (value: number) => Math.round(value * 10) / 10;

export const formatDifference = (
  value: number,
  previous: number,
  unit: string,
  locale: Locale = DEFAULT_LOCALE,
  metric: Metric = 'volume',
): { trend: 'up' | 'down' | 'flat'; text: string | null } => {
  const flat = { trend: 'flat' as const, text: null };
  if (unit === 'kg' && metric === 'max') {
    const up = formatWeightGain(value, previous, locale);
    if (up) return { trend: 'up', text: `▲ ${up}` };
    const down = formatWeightGain(previous, value, locale);
    return down ? { trend: 'down', text: `▼ ${down}` } : flat;
  }
  const now = roundOne(progressDisplayValue(value, unit, locale, metric));
  const before = roundOne(progressDisplayValue(previous, unit, locale, metric));
  const diff = roundOne(now - before);
  if (diff === 0) return flat;
  const amount = `${numberFormat(locale.lang).format(Math.abs(diff))} ${progressUnitLabel(unit, locale, Math.abs(diff))}`;
  return { trend: diff > 0 ? 'up' : 'down', text: `${diff > 0 ? '▲' : '▼'} ${amount}` };
};

const sameMonth = (a: Date, b: Date | null | undefined) => !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

const shortDay = (date: Date, { lang }: Locale) => date.toLocaleDateString(LOCALE_TAG[lang], { day: 'numeric', month: 'short' });

export const periodLabel = (start: Date, previousStart: Date | null | undefined, period: Period, locale: Locale = DEFAULT_LOCALE) => {
  if (period === 'month') return start.toLocaleDateString(LOCALE_TAG[locale.lang], { month: 'short' });
  return sameMonth(start, previousStart) ? String(start.getDate()) : shortDay(start, locale);
};

export const periodAriaLabel = (start: Date, period: Period, locale: Locale = DEFAULT_LOCALE) => (period === 'month'
  ? start.toLocaleDateString(LOCALE_TAG[locale.lang], { month: 'long', year: 'numeric' })
  : textsOf(locale).progress.weekOf(shortDay(start, locale)));

export const recentSessions = (entries: ExerciseEntry[], limit = 10) => entries
  .filter(({ session, exerciseId }) => doneSets(session.exercises[exerciseId]).length > 0)
  .sort((a, b) => newestFirst(a.session, b.session))
  .slice(0, limit)
  .map(({ session, exerciseId }) => ({ session, exerciseId, date: session.date, sets: doneSets(setsInKg(session, exerciseId)) }));
