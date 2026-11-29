import type { Day, Exercise } from './types.ts';

export const PALETTE = [
  '#22c55e', '#eab308', '#f97316', '#3b82f6',
  '#a855f7', '#ec4899', '#14b8a6', '#ef4444',
];

export const MAX_SETS = 100;

export const DEFAULT_REST = 120;
export const MIN_REST = 15;
export const MAX_REST = 900;
export const REST_STEP = 15;

export const parseRest = (value: unknown): number | null => {
  const n = typeof value === 'string' && /^\s*\d+\s*$/.test(value) ? Number(value) : value;
  return typeof n === 'number' && Number.isInteger(n) && n >= MIN_REST && n <= MAX_REST ? n : null;
};

export const restOf = (exercise: Pick<Exercise, 'rest'>) => exercise.rest ?? DEFAULT_REST;

export const stepRest = (rest: number, direction: number) =>
  Math.min(MAX_REST, Math.max(MIN_REST, rest + direction * REST_STEP));

export const parseSets = (value: string) => {
  const n = Number(value);
  return value !== '' && Number.isInteger(n) && n >= 1 && n <= MAX_SETS ? n : null;
};

export const nextColor = (plan: { color?: unknown }[]) => {
  const used = new Set(plan.map(d => d.color));
  return PALETTE.find(c => !used.has(c)) || PALETTE[plan.length % PALETTE.length];
};

const nextDayLabel = (plan: Day[]) => `Día ${plan.length + 1}`;

export const createDay = (plan: Day[]): Day => ({
  id: crypto.randomUUID(),
  label: nextDayLabel(plan),
  color: nextColor(plan),
  exercises: [],
});

export const createExercise = (): Exercise => ({
  id: crypto.randomUUID(),
  name: '',
  sets: 3,
  reps: '',
  allowBW: false,
  notes: '',
});

export const addDay = (plan: Day[], day: Day) => [...plan, day];

export const removeDay = (plan: Day[], dayId: string) => plan.filter(d => d.id !== dayId);

export const updateDay = (plan: Day[], dayId: string, patch: Partial<Day>) =>
  plan.map(d => (d.id === dayId ? { ...d, ...patch } : d));

const move = <T>(list: T[], index: number, delta: number): T[] => {
  const target = index + delta;
  if (index < 0 || target < 0 || target >= list.length) return list;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
};

export const moveDay = (plan: Day[], dayId: string, delta: number) =>
  move(plan, plan.findIndex(d => d.id === dayId), delta);

const mapExercises = (plan: Day[], dayId: string, fn: (list: Exercise[]) => Exercise[]) =>
  plan.map(d => (d.id === dayId ? { ...d, exercises: fn(d.exercises) } : d));

export const addExercise = (plan: Day[], dayId: string, exercise: Exercise) =>
  mapExercises(plan, dayId, list => [...list, exercise]);

export const updateExercise = (plan: Day[], dayId: string, exId: string, patch: Partial<Exercise>) =>
  mapExercises(plan, dayId, list =>
    list.map(e => (e.id === exId ? { ...e, ...patch } : e)));
