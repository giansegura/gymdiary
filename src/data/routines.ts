import type { Lang } from '../i18n/langs.ts';
import { messages, type Messages } from '../i18n/messages.ts';
import type { Plan } from '../lib/types.ts';
import { defaultPlans } from './plan.ts';

export const ROUTINES = ['full-body', 'upper-lower', 'push-pull-legs'] as const;

export const LINKED_ROUTINES = ['beginner', 'five-by-five', 'glute-focus'] as const;

export const ALL_ROUTINES = [...ROUTINES, ...LINKED_ROUTINES] as const;

export type ShownRoutineId = (typeof ROUTINES)[number];

export type RoutineId = (typeof ALL_ROUTINES)[number];

export const isRoutineId = (value: unknown): value is RoutineId => ALL_ROUTINES.includes(value as RoutineId);

type Key = keyof Messages['defaultPlan']['exercises'];

type Reps = string | ((t: Messages) => string);

type RowOptions = { allowBW?: true; sets?: number; rest?: number };

type Row = [key: Key, reps: Reps, options?: RowOptions];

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
    rows: [['pullup', '8', { allowBW: true }], ['row', '10'], ['facepull', '15'], ['curl', '12'], ['hammer', '12']],
  },
  {
    suffix: '3',
    label: 'legs',
    color: ORANGE,
    rows: [['squat', '8'], ['rdl', '8'], ['legPress', '10'], ['legCurl', '12'], ['calfRaise', '15']],
  },
];

const heavy = { sets: 5, rest: 180 };

const FIVE_BY_FIVE: DaySpec[] = [
  {
    suffix: '1',
    label: 'workoutA',
    color: GREEN,
    rows: [['squat', '5', heavy], ['bench', '5', heavy], ['row', '5', heavy]],
  },
  {
    suffix: '2',
    label: 'workoutB',
    color: YELLOW,
    rows: [['squat', '5', heavy], ['ohp', '5', heavy], ['deadlift', '5', { sets: 1, rest: 180 }]],
  },
];

const BEGINNER: DaySpec[] = [
  {
    suffix: '1',
    label: 'workoutA',
    color: GREEN,
    rows: [
      ['legPress', '10-12'],
      ['bench', '10-12'],
      ['latPulldown', '10-12'],
      ['legCurl', '10-12'],
      ['plank', '30-45s', { allowBW: true }],
    ],
  },
  {
    suffix: '2',
    label: 'workoutB',
    color: YELLOW,
    rows: [['gobletSquat', '10-12'], ['rdl', '10-12'], ['ohp', '10-12'], ['cableRow', '10-12']],
  },
];

const GLUTE_FOCUS: DaySpec[] = [
  {
    suffix: '1',
    label: 'glutesQuads',
    color: GREEN,
    rows: [['squat', '8'], ['hipthrust', '10'], ['bulgarian', '10'], ['abduction', '15']],
  },
  {
    suffix: '2',
    label: 'upper',
    color: YELLOW,
    rows: [
      ['latPulldown', '10'],
      ['incline', '10'],
      ['cableRow', '10'],
      ['lateral', '15'],
      ['plank', '30-45s', { allowBW: true }],
    ],
  },
  {
    suffix: '3',
    label: 'glutesHams',
    color: ORANGE,
    rows: [['rdl', '8'], ['lunge', t => t.defaultPlan.lungeReps], ['legCurl', '12'], ['hipthrust', '12']],
  },
];

const SPECS: Record<Exclude<RoutineId, 'full-body'>, { name: (t: Messages) => string; days: DaySpec[] }> = {
  'upper-lower': { name: t => t.routines.upperLower, days: UPPER_LOWER },
  'push-pull-legs': { name: t => t.routines.pushPullLegs, days: PUSH_PULL_LEGS },
  'five-by-five': { name: t => t.routines.fiveByFive, days: FIVE_BY_FIVE },
  beginner: { name: t => t.routines.beginner, days: BEGINNER },
  'glute-focus': { name: t => t.routines.gluteFocus, days: GLUTE_FOCUS },
};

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
        exercises: spec.rows.map(([key, reps, options]) => ({
          id: `${dayId}-${key}`,
          name: t.defaultPlan.exercises[key],
          sets: options?.sets ?? 3,
          reps: typeof reps === 'function' ? reps(t) : reps,
          allowBW: options?.allowBW === true,
          ...(options?.rest === undefined ? {} : { rest: options.rest }),
        })),
      };
    }),
  };
};

export const routinePlan = (id: RoutineId, lang: Lang): Plan => {
  if (id === 'full-body') return defaultPlans(lang).plans[0];
  const spec = SPECS[id];
  return build(id, spec.name(messages[lang]), spec.days, lang);
};

export const recommendedRoutine = (days: number): ShownRoutineId => {
  if (days <= 3) return 'full-body';
  return days === 4 ? 'upper-lower' : 'push-pull-legs';
};

export const routineOrder = (days: number): ShownRoutineId[] => {
  const first = recommendedRoutine(days);
  return [first, ...ROUTINES.filter(id => id !== first)];
};
