import { ROUTINES, routinePlan, type RoutineId } from '../data/routines.ts';
import type { Lang } from '../i18n/langs.ts';
import { messages, type Messages } from '../i18n/messages.ts';
import { restOf } from '../lib/plan.ts';

type ExerciseKey = keyof Messages['defaultPlan']['exercises'];

export const EXERCISE_GUIDES = {
  'bench-press': ['bench'],
  squat: ['squat', 'gobletSquat'],
  deadlift: ['rdl', 'deadlift'],
} as const satisfies Record<string, readonly ExerciseKey[]>;

export type ExerciseGuideId = keyof typeof EXERCISE_GUIDES;

export type ExerciseRoutine = {
  routine: RoutineId;
  plan: string;
  day: string;
  exercise: string;
  sets: number;
  reps: string;
  rest: number;
};

export const exerciseRoutines = (keys: readonly ExerciseKey[], lang: Lang): ExerciseRoutine[] => {
  const names = new Set<string>(keys.map(key => messages[lang].defaultPlan.exercises[key]));
  return ROUTINES.flatMap(routine => {
    const plan = routinePlan(routine, lang);
    return plan.days.flatMap(day =>
      day.exercises
        .filter(exercise => names.has(exercise.name))
        .map(exercise => ({
          routine,
          plan: plan.name,
          day: day.label,
          exercise: exercise.name,
          sets: exercise.sets,
          reps: exercise.reps,
          rest: restOf(exercise),
        })),
    );
  });
};

export const exerciseGuideFor = (name: string, lang: Lang): ExerciseGuideId | undefined =>
  (Object.keys(EXERCISE_GUIDES) as ExerciseGuideId[]).find(id =>
    EXERCISE_GUIDES[id].some(key => messages[lang].defaultPlan.exercises[key] === name),
  );
