import type { PlansState, Session } from './types.ts';
import { DEFAULT_PLANS } from '../data/plan.ts';
import { findPlanByDay, getActivePlan } from './plans.ts';
import { exerciseNames } from './session.ts';
import { isUnit } from './units.ts';

export const CURRENT_VERSION = 3;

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

const exercisesFor = ({ plans }: PlansState, planId: string | undefined) => [
  ...plans.filter(p => p.id === planId),
  ...plans.filter(p => p.id !== planId),
].flatMap(p => p.days.flatMap(d => d.exercises));

const migrate2to3 = <P extends PlansState | null>({ plans, sessions }: Migratable<P>, fallback: PlansState): Migratable<P> => ({
  plans,
  sessions: sessions.map(s => ({
    ...s,
    unit: isUnit(s.unit) ? s.unit : 'kg',
    names: { ...exerciseNames(exercisesFor(plans ?? fallback, s.planId), s.exercises), ...s.names },
  })),
});

type Migration = <P extends PlansState | null>(data: Migratable<P>, fallback: PlansState) => Migratable<P>;

const MIGRATIONS: Record<number, Migration> = { 1: migrate1to2, 2: migrate2to3 };

export const migrate = <P extends PlansState | null>(
  data: Migratable<P>,
  fromVersion: number,
  fallback: PlansState = DEFAULT_PLANS,
): Migratable<P> => {
  if (fromVersion > CURRENT_VERSION) throw new NewerVersionError(fromVersion);
  let result = data;
  for (let version = fromVersion; version < CURRENT_VERSION; version++) {
    result = MIGRATIONS[version](result, fallback);
  }
  return result;
};
