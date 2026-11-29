import type { Day, Exercise, Plan, PlansState, Session, SetEntry } from './types.ts';
import { supersetPartners } from './superset.ts';

const MISSING = '—';
const DELETED_PLAN: Pick<Plan, 'name'> & { days?: Day[] } = { name: 'Plan eliminado' };
export const DELETED_DAY: Pick<Day, 'label' | 'exercises'> = { label: 'Día eliminado', exercises: [] };

const pad = (n: number) => String(n).padStart(2, '0');

export const localDate = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const localTime = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

const weekday = (date: Date) => date.toLocaleDateString('es-ES', { weekday: 'long' });

const byDate = (a: Session, b: Session) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);

export const historyFileName = (now: Date) => `reps-historial-${localDate(now)}.md`;

const countLine = (sessions: Session[]) => {
  if (sessions.length === 0) return 'Entrenos: 0';
  const first = localDate(new Date(sessions[0].date));
  const last = localDate(new Date(sessions.at(-1)!.date));
  return `Entrenos: ${sessions.length} (del ${first} al ${last})`;
};

const header = (sessions: Session[], now: Date) => [
  '# Historial de entrenamientos · Reps',
  '',
  `Exportado: ${localDate(now)} ${localTime(now)}`,
  countLine(sessions),
  'Pesos en kg. «PC» = peso corporal, sin carga añadida.',
  'Solo se incluyen las series marcadas como hechas. Formato: peso × repeticiones.',
];

type DayExercises = Pick<Day, 'exercises'>;

const supersetText = (day: DayExercises, ex: Exercise) => {
  const partners = supersetPartners(day.exercises, ex.id).map(partner => partner.name);
  return partners.length > 0 ? `, superserie con ${partners.join(' y ')}` : '';
};

const exerciseSummary = (day: DayExercises, ex: Exercise) => `${ex.name} (${ex.sets}×${ex.reps}${supersetText(day, ex)})`;

const dayLine = (day: Day) => `- ${day.label}: ${day.exercises.map(ex => exerciseSummary(day, ex)).join(', ')}`;

const plansSection = (plansState: PlansState) => [
  '## Planes',
  ...plansState.plans.flatMap(plan => ['', `### ${plan.name}`, ...plan.days.map(dayLine)]),
];

const weightText = (weight: string | undefined) => {
  const raw = String(weight ?? '').trim();
  if (raw === '') return MISSING;
  if (raw === 'PC') return 'PC';
  return `${raw.replace(',', '.')} kg`;
};

const repsText = (reps: string | undefined) => {
  const raw = String(reps ?? '').trim();
  return raw === '' ? MISSING : raw;
};

export const setText = (set: SetEntry) => `${weightText(set.weight)} × ${repsText(set.reps)}`;

export const doneSets = (exData: Record<number, SetEntry> = {}) => Object.keys(exData)
  .map(Number)
  .sort((a, b) => a - b)
  .map(n => exData[n])
  .filter(set => set?.done);

export const noteText = (note: string | undefined) => (note ?? '').split(/\s*\n+\s*/).map(part => part.trim()).filter(Boolean).join(' / ');

const exerciseLines = (ex: Pick<Exercise, 'name'>, exData: Record<number, SetEntry> | undefined, note: string | undefined) => {
  const sets = doneSets(exData);
  if (sets.length === 0) return [];
  const lines = [`- ${ex.name}: ${sets.map(setText).join(', ')}`];
  const text = noteText(note);
  if (text) lines.push(`  Nota: "${text}"`);
  return lines;
};

export const deletedExercise = (id: string) => ({ id, name: `Ejercicio eliminado (${id.slice(0, 8)})` });

const findDay = (plansState: PlansState, session: Session) => {
  const plan = plansState.plans.find(p => p.id === session.planId) ?? DELETED_PLAN;
  const day = plan.days?.find(d => d.id === session.dayId) ?? DELETED_DAY;
  return { plan, day };
};

const sessionExercises = (plan: Pick<Plan, 'days'> | { days?: Day[] }, day: DayExercises, session: Session) => {
  const inDay = new Set(day.exercises.map(ex => ex.id));
  const elsewhere = new Map((plan.days ?? []).flatMap(d => d.exercises.map(ex => [ex.id, ex])));
  const others = Object.keys(session.exercises)
    .filter(id => !inDay.has(id))
    .map(id => elsewhere.get(id) ?? deletedExercise(id));
  return [...day.exercises, ...others];
};

const sessionBlock = (plansState: PlansState, session: Session) => {
  const { plan, day } = findDay(plansState, session);
  const date = new Date(session.date);
  return [
    '',
    `### ${localDate(date)} · ${weekday(date)} ${localTime(date)} · ${plan.name} › ${day.label}`,
    ...sessionExercises(plan, day, session)
      .flatMap(ex => exerciseLines(ex, session.exercises[ex.id], session.notes?.[ex.id])),
  ];
};

const sessionsSection = (plansState: PlansState, sessions: Session[]) => [
  '## Entrenos',
  ...sessions.flatMap(s => sessionBlock(plansState, s)),
];

export const renderHistory = (plansState: PlansState, sessions: Session[], now: Date) => {
  const ordered = [...sessions].sort(byDate);
  const parts = [...header(ordered, now), '', ...plansSection(plansState), '', ...sessionsSection(plansState, ordered)];
  return `${parts.join('\n')}\n`;
};
