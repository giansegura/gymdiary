import type { Lang } from '../i18n/langs.ts';
import type { RoutineId } from './routines.ts';

export const ROUTINE_PAGES = [
  { routine: 'upper-lower', slug: { es: 'rutina-torso-pierna', en: 'upper-lower-split' } },
  { routine: 'glute-focus', slug: { es: 'rutina-gimnasio-mujer', en: 'gym-routine-for-women' } },
  { routine: 'beginner', slug: { es: 'rutina-gimnasio-principiantes', en: 'beginner-gym-routine' } },
  { routine: 'five-by-five', slug: { es: 'rutina-5x5', en: '5x5-workout' } },
  { routine: 'full-body', slug: { es: 'rutina-full-body-3-dias', en: 'full-body-workout-3-days' } },
  { routine: 'push-pull-legs', slug: { es: 'rutina-push-pull-legs', en: 'push-pull-legs' } },
] as const satisfies readonly { routine: RoutineId; slug: Record<Lang, string> }[];

export type RoutinePage = (typeof ROUTINE_PAGES)[number];

export const routinePageId = <const I extends RoutineId>(routine: I) => `routine-${routine}` as const;

export const routinePage = (routine: RoutineId): RoutinePage => {
  const page = ROUTINE_PAGES.find(entry => entry.routine === routine);
  if (!page) throw new Error(`No page for routine "${routine}"`);
  return page;
};

export const routinePagePath = (routine: RoutineId, lang: Lang) => `${lang}/${routinePage(routine).slug[lang]}/`;
