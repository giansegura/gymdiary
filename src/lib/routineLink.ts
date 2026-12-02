import { appPath, type Lang } from '../i18n/langs.ts';
import { isRoutineId, type RoutineId } from '../data/routines.ts';

export const ROUTINE_PREFIX = '#routine=';

export const routineHref = (lang: Lang, id: RoutineId) => `${appPath(lang)}${ROUTINE_PREFIX}${id}`;

export const linkedRoutine = (hash: string | undefined): RoutineId | null => {
  if (!hash?.startsWith(ROUTINE_PREFIX)) return null;
  const id = hash.slice(ROUTINE_PREFIX.length);
  return isRoutineId(id) ? id : null;
};

export const pendingRoutine = () => linkedRoutine(window.gymdiaryRoutine);

export const forgetRoutine = () => {
  delete window.gymdiaryRoutine;
};
