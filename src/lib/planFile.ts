import type { Day, Exercise, ParsedPlanFile, Plan, PlanFile, PlanHistoryEntry, PlanHistoryExercise, Session } from './types.ts';
import { CURRENT_VERSION } from './migrate.ts';
import type { Lang } from '../i18n/langs.ts';
import { DEFAULT_LOCALE, textsOf, type Locale } from '../i18n/locale.ts';
import { deletedDay, deletedExercise, doneSets, localDate, localTime, noteText, setText } from './history.ts';
import { MAX_REST, MIN_REST, parseRest, nextColor } from './plan.ts';
import { APP_NAME, isAppName, isObject, isValidPlan } from './schema.ts';
import { setsInKg } from './session.ts';

export const PLAN_FILE_KIND = 'plan';

export const planInstructions = (lang: Lang) => textsOf({ ...DEFAULT_LOCALE, lang }).planFile.instructions(MIN_REST, MAX_REST);

export const PLAN_INSTRUCTIONS = planInstructions('es');

const byDate = (a: Session, b: Session) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

const historyExercise = (ex: Pick<Exercise, 'id' | 'name'>, session: Session, locale: Locale): PlanHistoryExercise[] => {
  const sets = doneSets(setsInKg(session, ex.id)).map(set => setText(set, locale));
  if (sets.length === 0) return [];
  const note = noteText(session.notes?.[ex.id]);
  return [{ id: ex.id, name: ex.name, sets, ...(note ? { note } : {}) }];
};

const sessionExercises = (day: Pick<Day, 'exercises'>, session: Session, known: Map<string, Exercise>, locale: Locale) => {
  const inDay = new Set(day.exercises.map(ex => ex.id));
  const others = Object.keys(session.exercises)
    .filter(id => !inDay.has(id))
    .map(id => known.get(id) ?? deletedExercise(id, locale));
  return [...day.exercises, ...others];
};

const historyEntry = (plan: Plan, session: Session, known: Map<string, Exercise>, locale: Locale): PlanHistoryEntry => {
  const day = plan.days.find(d => d.id === session.dayId) ?? deletedDay(locale);
  const date = new Date(session.date);
  return {
    date: `${localDate(date)} ${localTime(date)}`,
    day: day.label,
    dayId: session.dayId,
    exercises: sessionExercises(day, session, known, locale).flatMap(ex => historyExercise(ex, session, locale)),
  };
};

export const planHistory = (plan: Plan, sessions: Session[], locale: Locale = DEFAULT_LOCALE) => {
  const known = new Map(plan.days.flatMap(d => d.exercises.map(ex => [ex.id, ex])));
  return sessions
    .filter(s => s.planId === plan.id)
    .sort(byDate)
    .map(s => historyEntry(plan, s, known, locale));
};

export const createPlanFile = (plan: Plan, sessions: Session[], now: Date, locale: Locale = DEFAULT_LOCALE): PlanFile => ({
  app: APP_NAME,
  kind: PLAN_FILE_KIND,
  version: CURRENT_VERSION,
  exportedAt: now.toISOString(),
  instructions: planInstructions(locale.lang),
  plan,
  history: planHistory(plan, sessions, locale),
});

const slug = (name: string) => name
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '') || 'plan';

export const planFileName = (plan: Pick<Plan, 'name'>, now: Date) => `gymdiary-plan-${slug(plan.name)}-${localDate(now)}.json`;

const INVALID = { ok: false, reason: 'invalid' } as const;
const NEWER = { ok: false, reason: 'newer' } as const;
const BACKUP = { ok: false, reason: 'backup' } as const;

const isVersion = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1;

const unwrap = (text: string) => {
  const trimmed = text.replace(/^\uFEFF/, '').trim();
  if (!trimmed.startsWith('```')) return trimmed;
  const lines = trimmed.split('\n');
  const end = lines.length > 1 && lines.at(-1)!.trim().startsWith('```') ? -1 : undefined;
  return lines.slice(1, end).join('\n');
};

const idOf = (value: unknown) => (typeof value === 'string' ? value : crypto.randomUUID());

const setsOf = (value: unknown) => (typeof value === 'string' && /^\s*\d+\s*$/.test(value) ? Number(value) : value);

const repsOf = (value: unknown) => (typeof value === 'number' ? String(value) : value);

const isBlank = (value: unknown) => value === undefined || value === null || value === '';

const restOf = (value: unknown) => (isBlank(value) ? undefined : parseRest(value) ?? value);

const supersetOf = (value: unknown) => {
  if (isBlank(value)) return undefined;
  const text = typeof value === 'number' ? String(value) : value;
  return typeof text === 'string' ? text.trim() || undefined : text;
};

const optional = (key: string, value: unknown) => (value === undefined ? {} : { [key]: value });

const normalizeExercise = (ex: unknown) => {
  if (!isObject(ex)) return ex;
  return {
    id: idOf(ex.id),
    name: ex.name,
    sets: setsOf(ex.sets),
    reps: repsOf(ex.reps),
    allowBW: ex.allowBW === undefined ? false : !!ex.allowBW,
    notes: ex.notes ?? '',
    ...optional('rest', restOf(ex.rest)),
    ...optional('superset', supersetOf(ex.superset)),
  };
};

const normalizeDay = (day: unknown, previous: { color?: unknown }[]) => {
  if (!isObject(day)) return day;
  const exercises = day.exercises === undefined ? [] : day.exercises;
  return {
    id: idOf(day.id),
    label: day.label,
    color: typeof day.color === 'string' ? day.color : nextColor(previous),
    exercises: Array.isArray(exercises) ? exercises.map(normalizeExercise) : exercises,
  };
};

const normalizeDays = (days: unknown): unknown => {
  if (days === undefined) return [];
  if (!Array.isArray(days)) return days;
  return days.reduce<unknown[]>((list, day) => [...list, normalizeDay(day, list.filter(isObject))], []);
};

const normalizePlan = (plan: Record<string, unknown>) => ({
  id: idOf(plan.id),
  name: plan.name,
  days: normalizeDays(plan.days),
});

export const parsePlanFile = (text: string): ParsedPlanFile => {
  let data: unknown;
  try {
    data = JSON.parse(unwrap(text));
  } catch {
    return INVALID;
  }
  if (!isObject(data) || !isAppName(data.app)) return INVALID;
  if (data.kind !== PLAN_FILE_KIND) return isObject(data.plans) && Array.isArray(data.sessions) ? BACKUP : INVALID;
  if (!isVersion(data.version)) return INVALID;
  if (data.version > CURRENT_VERSION) return NEWER;
  if (!isObject(data.plan)) return INVALID;
  const plan = normalizePlan(data.plan);
  return isValidPlan(plan) ? { ok: true, plan } : INVALID;
};

export const readPlanFile = async (file: Pick<Blob, 'text'>): Promise<ParsedPlanFile> => {
  try {
    return parsePlanFile(await file.text());
  } catch {
    return INVALID;
  }
};
