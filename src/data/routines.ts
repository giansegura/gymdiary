import type { Lang } from '../i18n/langs.ts';
import { messages, type Messages } from '../i18n/messages.ts';
import type { Plan } from '../lib/types.ts';
import { defaultPlans } from './plan.ts';

export const ROUTINES = ['full-body', 'upper-lower', 'push-pull-legs'] as const;

export type RoutineId = (typeof ROUTINES)[number];

type Key = keyof Messages['defaultPlan']['exercises'];

type Reps = string | ((t: Messages) => string);

type Row = [key: Key, reps: Reps, allowBW?: boolean];

type DaySpec = { suffix: string; label: keyof Messages['routines']['days']; color: string; rows: Row[] };

const GREEN = '#22c55e';
const YELLOW = '#eab308';
const ORANGE = '#f97316';
const BLUE = '#3b82f6';

const UPPER_LOWER: DaySpec[] = [
  {
    suffix: '1',
    label: 'upperA',
    color: GREEN,
    rows: [['bench', '8'], ['row', '10'], ['ohp', '10'], ['latPulldown', '10']],
  },
  {
    suffix: '2',
    label: 'lowerA',
    color: YELLOW,
    rows: [['squat', '8'], ['rdl', '8'], ['lunge', t => t.defaultPlan.lungeReps]],
  },
  {
    suffix: '3',
    label: 'upperB',
    color: ORANGE,
    rows: [['incline', '10'], ['cableRow', '10'], ['lateral', '15'], ['curl', '12']],
  },
  {
    suffix: '4',
    label: 'lowerB',
    color: BLUE,
    rows: [['legPress', '10'], ['hipthrust', '12'], ['legCurl', '12']],
  },
];

const PUSH_PULL_LEGS: DaySpec[] = [
  {
    suffix: '1',
    label: 'push',
    color: GREEN,
    rows: [['bench', '8'], ['ohp', '10'], ['incline', '10'], ['lateral', '15'], ['tricep', '12']],
  },
  {
    suffix: '2',
    label: 'pull',
    color: YELLOW,
    rows: [['pullup', '8', true], ['row', '10'], ['facepull', '15'], ['curl', '12'], ['hammer', '12']],
  },
  {
    suffix: '3',
    label: 'legs',
    color: ORANGE,
    rows: [['squat', '8'], ['rdl', '8'], ['legPress', '10'], ['legCurl', '12'], ['calfRaise', '15']],
  },
];

const build = (id: RoutineId, name: string, specs: DaySpec[], lang: Lang): Plan => {
  const t = messages[lang];
  return {
    id,
    name,
    days: specs.map(spec => {
      const dayId = `${id}-${spec.suffix}`;
      return {
        id: dayId,
        label: t.routines.days[spec.label],
        color: spec.color,
        exercises: spec.rows.map(([key, reps, allowBW]) => ({
          id: `${dayId}-${key}`,
          name: t.defaultPlan.exercises[key],
          sets: 3,
          reps: typeof reps === 'function' ? reps(t) : reps,
          allowBW: allowBW === true,
        })),
      };
    }),
  };
};

export const routinePlan = (id: RoutineId, lang: Lang): Plan => {
  const t = messages[lang];
  if (id === 'upper-lower') return build(id, t.routines.upperLower, UPPER_LOWER, lang);
  if (id === 'push-pull-legs') return build(id, t.routines.pushPullLegs, PUSH_PULL_LEGS, lang);
  return defaultPlans(lang).plans[0];
};

export const recommendedRoutine = (days: number): RoutineId => {
  if (days <= 3) return 'full-body';
  return days === 4 ? 'upper-lower' : 'push-pull-legs';
};

export const routineOrder = (days: number): RoutineId[] => {
  const first = recommendedRoutine(days);
  return [first, ...ROUTINES.filter(id => id !== first)];
};
