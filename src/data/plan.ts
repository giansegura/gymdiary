import type { Day, PlansState } from '../lib/types.ts';
import type { Lang } from '../i18n/langs.ts';
import { messages, type Messages } from '../i18n/messages.ts';

type Reps = string | ((t: Messages) => string);

type Row = [id: keyof Messages['defaultPlan']['exercises'], sets: number, reps: Reps, allowBW: boolean];

const DAYS: { id: string; color: string; rows: Row[] }[] = [
  {
    id: 'day1',
    color: '#22c55e',
    rows: [['squat', 3, '8', false], ['bench', 3, '8', false], ['pullup', 3, '8', true], ['row', 3, '10', false], ['ohp', 3, '10', false]],
  },
  {
    id: 'day2',
    color: '#eab308',
    rows: [
      ['rdl', 3, '8', false],
      ['lunge', 3, t => t.defaultPlan.lungeReps, false],
      ['dips', 3, '10', true],
      ['hipthrust', 3, '12', false],
      ['curl', 3, '12', false],
      ['plank', 3, '30-45s', true],
    ],
  },
  {
    id: 'day3',
    color: '#f97316',
    rows: [
      ['bulgarian', 3, '10', false],
      ['lateral', 3, '15', false],
      ['facepull', 3, '15', false],
      ['hammer', 3, '12', false],
      ['tricep', 3, '12', false],
      ['hyper', 3, '12', true],
    ],
  },
];

export const defaultDays = (lang: Lang): Day[] => {
  const t = messages[lang];
  return DAYS.map((day, index) => ({
    id: day.id,
    label: t.planDay.dayLabel(index + 1),
    color: day.color,
    exercises: day.rows.map(([id, sets, reps, allowBW]) => ({
      id,
      name: t.defaultPlan.exercises[id],
      sets,
      reps: typeof reps === 'function' ? reps(t) : reps,
      allowBW,
    })),
  }));
};

export const defaultPlans = (lang: Lang): PlansState => ({
  activePlanId: 'plan1',
  plans: [{ id: 'plan1', name: 'Full Body', days: defaultDays(lang) }],
});

export const DEFAULT_PLAN: Day[] = defaultDays('es');

export const DEFAULT_PLANS: PlansState = defaultPlans('es');
