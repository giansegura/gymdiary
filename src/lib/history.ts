import type { Day, Exercise, Plan, PlansState, Session, SetEntry } from './types.ts';
import { LOCALE_TAG } from '../i18n/langs.ts';
import { DEFAULT_LOCALE, textsOf, type Locale } from '../i18n/locale.ts';
import { setsInKg } from './session.ts';
import { supersetPartners } from './superset.ts';
import { displayWeight, toFieldWeight } from './units.ts';

const MISSING = '—';
const deletedPlan = (locale: Locale): Pick<Plan, 'name'> & { days?: Day[] } => ({ name: textsOf(locale).history.deletedPlan });
export const deletedDay = (locale: Locale = DEFAULT_LOCALE): Pick<Day, 'label' | 'exercises'> => ({
  label: textsOf(locale).history.deletedDay,
  exercises: [],
});

const pad = (n: number) => String(n).padStart(2, '0');

export const localDate = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const localTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

const weekday = (date: Date, { lang }: Locale) => date.toLocaleDateString(LOCALE_TAG[lang], { weekday: 'long' });

const byDate = (a: Session, b: Session) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

export const historyFileName = (now: Date) => `gymdiary-historial-${localDate(now)}.md`;

const countLine = (sessions: Session[], locale: Locale) => {
  const { history } = textsOf(locale);
  if (sessions.length === 0) return history.noWorkouts;
  const first = localDate(new Date(sessions[0].date));
  const last = localDate(new Date(sessions.at(-1)!.date));
  return history.workouts(sessions.length, first, last);
};

const header = (sessions: Session[], now: Date, locale: Locale) => {
  const { history } = textsOf(locale);
  return [
    `# ${history.title}`,
    '',
    `${history.exported}: ${localDate(now)} ${localTime(now)}`,
    countLine(sessions, locale),
    history.weights(locale.unit),
    history.onlyDone,
  ];
};

type DayExercises = Pick<Day, 'exercises'>;

const supersetText = (day: DayExercises, ex: Exercise, locale: Locale) => {
  const { history, common } = textsOf(locale);
  const partners = supersetPartners(day.exercises, ex.id).map(partner => partner.name);
  return partners.length > 0 ? history.supersetWith(partners.join(` ${common.and} `)) : '';
};

const exerciseSummary = (day: DayExercises, ex: Exercise, locale: Locale) =>
  `${ex.name} (${ex.sets}×${ex.reps}${supersetText(day, ex, locale)})`;

const dayLine = (day: Day, locale: Locale) =>
  `- ${day.label}: ${day.exercises.map(ex => exerciseSummary(day, ex, locale)).join(', ')}`;

const plansSection = (plansState: PlansState, locale: Locale) => [
  `## ${textsOf(locale).history.plansHeading}`,
  ...plansState.plans.flatMap(plan => ['', `### ${plan.name}`, ...plan.days.map(day => dayLine(day, locale))]),
];

const weightText = (weight: string | undefined, locale: Locale) => {
  const raw = String(weight ?? '').trim();
  if (raw === '') return MISSING;
  if (raw === 'PC') return textsOf(locale).common.bodyWeight;
  const typed = raw.replace(',', '.');
  if (locale.unit === 'kg') return `${toFieldWeight(typed, 'kg')} kg`;
  const kg = parseFloat(typed);
  return `${Number.isNaN(kg) ? typed : displayWeight(kg, 'lb')} lb`;
};

const repsText = (reps: string | undefined) => {
  const raw = String(reps ?? '').trim();
  return raw === '' ? MISSING : raw;
};

export const setText = (set: SetEntry, locale: Locale = DEFAULT_LOCALE) =>
  `${weightText(set.weight, locale)} × ${repsText(set.reps)}`;

export const doneSets = (exData: Record<number, SetEntry> = {}) => Object.keys(exData)
  .map(Number)
  .sort((a, b) => a - b)
  .map(n => exData[n])
  .filter(set => set?.done);

export const noteText = (note: string | undefined) => (note ?? '').split(/\s*\n+\s*/).map(part => part.trim()).filter(Boolean).join(' / ');

const exerciseLines = (
  ex: Pick<Exercise, 'name'>,
  exData: Record<number, SetEntry> | undefined,
  note: string | undefined,
  locale: Locale,
) => {
  const sets = doneSets(exData);
  if (sets.length === 0) return [];
  const lines = [`- ${ex.name}: ${sets.map(set => setText(set, locale)).join(', ')}`];
  const text = noteText(note);
  if (text) lines.push(textsOf(locale).history.note(text));
  return lines;
};

export const deletedExercise = (id: string, locale: Locale = DEFAULT_LOCALE) =>
  ({ id, name: textsOf(locale).history.deletedExercise(id.slice(0, 8)) });

const findDay = (plansState: PlansState, session: Session, locale: Locale) => {
  const plan = plansState.plans.find(p => p.id === session.planId) ?? deletedPlan(locale);
  const day = plan.days?.find(d => d.id === session.dayId) ?? deletedDay(locale);
  return { plan, day };
};

const sessionExercises = (plan: Pick<Plan, 'days'> | { days?: Day[] }, day: DayExercises, session: Session, locale: Locale) => {
  const inDay = new Set(day.exercises.map(ex => ex.id));
  const elsewhere = new Map((plan.days ?? []).flatMap(d => d.exercises.map(ex => [ex.id, ex])));
  const others = Object.keys(session.exercises)
    .filter(id => !inDay.has(id))
    .map(id => elsewhere.get(id) ?? deletedExercise(id, locale));
  return [...day.exercises, ...others];
};

const sessionBlock = (plansState: PlansState, session: Session, locale: Locale) => {
  const { plan, day } = findDay(plansState, session, locale);
  const date = new Date(session.date);
  return [
    '',
    `### ${localDate(date)} · ${weekday(date, locale)} ${localTime(date)} · ${plan.name} › ${day.label}`,
    ...sessionExercises(plan, day, session, locale)
      .flatMap(ex => exerciseLines(ex, setsInKg(session, ex.id), session.notes?.[ex.id], locale)),
  ];
};

const sessionsSection = (plansState: PlansState, sessions: Session[], locale: Locale) => [
  `## ${textsOf(locale).history.workoutsHeading}`,
  ...sessions.flatMap(s => sessionBlock(plansState, s, locale)),
];

export const renderHistory = (plansState: PlansState, sessions: Session[], now: Date, locale: Locale = DEFAULT_LOCALE) => {
  const ordered = [...sessions].sort(byDate);
  const parts = [
    ...header(ordered, now, locale),
    '',
    ...plansSection(plansState, locale),
    '',
    ...sessionsSection(plansState, ordered, locale),
  ];
  return `${parts.join('\n')}\n`;
};
