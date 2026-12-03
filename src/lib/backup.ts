import type { Backup, ParsedBackup, PlansState, Session } from './types.ts';
import { CURRENT_VERSION, migrate, normalizeSessions } from './migrate.ts';
import { PLAN_FILE_KIND } from './planFile.ts';
import { APP_NAME, isAppName, isObject, isValidPlans, isValidSession } from './schema.ts';
import { isUnit, type Unit } from './units.ts';

const INVALID = { ok: false, reason: 'invalid' } as const;
const NEWER = { ok: false, reason: 'newer' } as const;
const PLAN_FILE = { ok: false, reason: 'plan' } as const;

const withExistingActivePlan = (state: PlansState) =>
  state.plans.some(p => p.id === state.activePlanId)
    ? state
    : { ...state, activePlanId: state.plans[0].id };

const isVersion = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 1;

const pad = (n: number) => String(n).padStart(2, '0');

export const createBackup = (plansState: PlansState, sessions: Session[], now: Date, unit?: Unit | null): Backup => ({
  app: APP_NAME,
  version: CURRENT_VERSION,
  exportedAt: now.toISOString(),
  plans: plansState,
  sessions,
  ...(unit ? { unit } : {}),
});

export const backupFileName = (now: Date) =>
  `gymdiary-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;

export const readBackupFile = async (file: Pick<Blob, 'text'>): Promise<ParsedBackup> => {
  try {
    return parseBackup(await file.text());
  } catch {
    return INVALID;
  }
};

export const parseBackup = (text: string): ParsedBackup => {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return INVALID;
  }
  if (isObject(data) && isAppName(data.app) && data.kind === PLAN_FILE_KIND) return PLAN_FILE;
  if (!isObject(data) || !isAppName(data.app) || !isVersion(data.version)) return INVALID;
  if (data.version > CURRENT_VERSION) return NEWER;
  if (!isValidPlans(data.plans)) return INVALID;
  if (!Array.isArray(data.sessions) || !data.sessions.every(isValidSession)) return INVALID;
  const migrated = migrate({ plans: data.plans, sessions: data.sessions }, data.version);
  const plans = withExistingActivePlan(migrated.plans);
  return {
    ok: true,
    plans,
    sessions: normalizeSessions(plans, migrated.sessions),
    ...(isUnit(data.unit) ? { unit: data.unit } : {}),
  };
};
