import type { PlansState, Session } from './types.ts';
import { DEFAULT_PLANS } from '../data/plan.ts';
import { findPlanByDay, getActivePlan } from './plans.ts';

export const CURRENT_VERSION = 2;

export class NewerVersionError extends Error {
  constructor(version: number) {
    super(`Los datos son de la versión ${version} y Reps solo conoce hasta la ${CURRENT_VERSION}`);
    this.name = 'NewerVersionError';
  }
}

const byDate = (a: Session, b: Session) => {
  if (a.date < b.date) return -1;
  if (a.date > b.date) return 1;
  return 0;
};

export const normalizeSessions = (plans: PlansState | null | undefined, sessions: Session[]): Session[] => {
  const lookup = plans ?? DEFAULT_PLANS;
  const activePlanId = getActivePlan(lookup).id;
  return sessions
    .map(s => ({
      ...s,
      planId: s.planId || findPlanByDay(lookup, s.dayId)?.id || activePlanId,
      notes: s.notes || {},
    }))
    .sort(byDate);
};

type Migratable<P extends PlansState | null> = { plans: P; sessions: Session[] };

const migrate1to2 = <P extends PlansState | null>({ plans, sessions }: Migratable<P>): Migratable<P> => ({
  plans,
  sessions: normalizeSessions(plans, sessions),
});

const MIGRATIONS: Record<number, typeof migrate1to2> = { 1: migrate1to2 };

export const migrate = <P extends PlansState | null>(data: Migratable<P>, fromVersion: number): Migratable<P> => {
  if (fromVersion > CURRENT_VERSION) throw new NewerVersionError(fromVersion);
  let result = data;
  for (let version = fromVersion; version < CURRENT_VERSION; version++) {
    result = MIGRATIONS[version](result);
  }
  return result;
};
