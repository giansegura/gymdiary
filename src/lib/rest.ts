import type { Rest } from './types.ts';
import { parseRest } from './plan.ts';
import { isObject } from './schema.ts';

export const NO_REST: Rest = { startedAt: null, alertSeconds: null };

export const MAX_SAVED_REST_SECONDS = 3600;

export const resumeRest = (saved: unknown, workoutStartedAt: number, now: number): Rest => {
  if (!isObject(saved) || saved.workoutStartedAt !== workoutStartedAt) return NO_REST;
  const { startedAt, alertSeconds } = saved;
  const recent = typeof startedAt === 'number'
    && startedAt >= workoutStartedAt
    && startedAt <= now
    && now - startedAt <= MAX_SAVED_REST_SECONDS * 1000;
  const alert = parseRest(alertSeconds);
  if (!recent || (alertSeconds !== null && alert !== alertSeconds)) return NO_REST;
  return { startedAt, alertSeconds: alert };
};
