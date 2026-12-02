import type { LoadStatus, Notes, PlansState, Rest, Session, StoredData, Wip, Workout } from './types.ts';
import { KEY_PREFIX, LANG_KEY, type Lang } from '../i18n/langs.ts';
import { CURRENT_VERSION, migrate } from './migrate.ts';
import { resumeRest } from './rest.ts';
import { isObject, isValidPlans, isValidSession } from './schema.ts';
import { appendSession, workoutInKg, workoutInUnit } from './session.ts';
import { UNIT_KEY, isUnit, type Unit } from './units.ts';

const PREFIX = KEY_PREFIX;
const PLANS_KEY = 'reps-plans';
const SESSIONS_KEY = 'reps-sessions';
const WIP_KEY = 'reps-wip';
const REST_KEY = 'reps-rest';
const INSTALL_HINT_KEY = 'reps-install-hint';
const VERSION_KEY = 'reps-version';
const JOURNAL_KEY = 'reps-journal';
const PROGRESS_EXERCISE_KEY = 'reps-progress-exercise';

export class ReadOnlyError extends Error {
  constructor() {
    super('Los datos son de una versión más nueva de gymdiary');
    this.name = 'ReadOnlyError';
  }
}

export class OtherWindowError extends Error {
  constructor() {
    super('gymdiary está en uso en otra ventana');
    this.name = 'OtherWindowError';
  }
}

let writesAllowed = true;

export const setWritesAllowed = (allowed: boolean) => {
  writesAllowed = allowed;
};

export const isDataKey = (key: string | null) =>
  key === null || (key.startsWith(PREFIX) && key !== LANG_KEY);

const readRaw = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const parseJSON = (raw: string | null): unknown => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const readJSON = (key: string) => parseJSON(readRaw(key));

export const readVersion = () => {
  const raw = readRaw(VERSION_KEY);
  if (raw === null) return 1;
  return /^[1-9]\d*$/.test(raw) ? Number(raw) : null;
};

const isReadOnly = () => (readVersion() ?? 1) > CURRENT_VERSION;

const mayWrite = () => writesAllowed && !isReadOnly();

type OnCorrupt = { onCorrupt?: () => void };

const keepCorruptCopy = (key: string, raw: string, onCorrupt?: () => void) => {
  if (!mayWrite()) return;
  const copyKey = `${key}-corrupt`;
  if (localStorage.getItem(copyKey) === raw) return;
  localStorage.setItem(copyKey, raw);
  onCorrupt?.();
};

const setRaw = (key: string, value: string | null) => {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
};

const restore = (previous: Record<string, string | null>) => {
  try {
    Object.entries(previous).forEach(([key, value]) => setRaw(key, value));
    localStorage.removeItem(JOURNAL_KEY);
  } catch {
    return;
  }
};

export const writeAll = (entries: Record<string, string | null>) => {
  beginWrite();
  const previous = Object.fromEntries(Object.keys(entries).map(key => [key, localStorage.getItem(key)]));
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(previous));
  try {
    Object.entries(entries).forEach(([key, value]) => setRaw(key, value));
  } catch (e) {
    restore(previous);
    throw e;
  }
  localStorage.removeItem(JOURNAL_KEY);
};

const isJournal = (data: unknown): data is Record<string, string | null> =>
  isObject(data)
  && Object.entries(data).every(([key, value]) => key.startsWith(PREFIX) && (value === null || typeof value === 'string'));

export const recoverJournal = ({ onCorrupt }: OnCorrupt = {}) => {
  if (!writesAllowed) return;
  const raw = readRaw(JOURNAL_KEY);
  if (!raw) return;
  const data = parseJSON(raw);
  if (isJournal(data)) Object.entries(data).forEach(([key, value]) => setRaw(key, value));
  else keepCorruptCopy(JOURNAL_KEY, raw, onCorrupt);
  localStorage.removeItem(JOURNAL_KEY);
};

const beginWrite = () => {
  if (!writesAllowed) throw new OtherWindowError();
  if (isReadOnly()) throw new ReadOnlyError();
  recoverJournal();
  if (isReadOnly()) throw new ReadOnlyError();
};

const writeJSON = async (key: string, data: unknown) => {
  beginWrite();
  localStorage.setItem(key, JSON.stringify(data));
};

const keepCorruptVersion = (onCorrupt?: () => void) => {
  try {
    const raw = readRaw(VERSION_KEY);
    if (raw !== null) keepCorruptCopy(VERSION_KEY, raw, onCorrupt);
  } catch (e) {
    console.error(e);
  }
};

export const loadSessions = async ({ onCorrupt }: OnCorrupt = {}): Promise<Session[]> => {
  const raw = readRaw(SESSIONS_KEY);
  if (!raw) return [];
  const data = parseJSON(raw);
  const sessions = Array.isArray(data) ? data.filter(isValidSession) : [];
  if (!Array.isArray(data) || sessions.length !== data.length) keepCorruptCopy(SESSIONS_KEY, raw, onCorrupt);
  return sessions;
};

export const saveSessions = (sessions: Session[]) => writeJSON(SESSIONS_KEY, sessions);

const storedSessions = (): unknown[] => {
  const data = readJSON(SESSIONS_KEY);
  return Array.isArray(data) ? data : [];
};

export const changeSession = async (sessions: Session[], target: Session, next: Session | null) => {
  beginWrite();
  const source: unknown[] = readVersion() === CURRENT_VERSION ? storedSessions() : sessions;
  const wanted = JSON.stringify(target);
  const index = source.findIndex(session => JSON.stringify(session) === wanted);
  if (index === -1) return null;
  const changed = [...source.slice(0, index), ...(next ? [next] : []), ...source.slice(index + 1)];
  await writeJSON(SESSIONS_KEY, changed);
  return changed.filter(isValidSession);
};

export const addSession = async (sessions: Session[], session: Session) => {
  beginWrite();
  const stored = await loadSessions();
  const current = readVersion() === CURRENT_VERSION && Array.isArray(readJSON(SESSIONS_KEY)) ? stored : sessions;
  const added = JSON.stringify(session);
  if (current.some(saved => JSON.stringify(saved) === added)) return current;
  const next = appendSession(current, session);
  await saveSessions(next);
  return next;
};

export const loadPlans = async ({ onCorrupt }: OnCorrupt = {}): Promise<PlansState | null> => {
  const raw = readRaw(PLANS_KEY);
  if (!raw) return null;
  const data = parseJSON(raw);
  if (isValidPlans(data)) return data;
  keepCorruptCopy(PLANS_KEY, raw, onCorrupt);
  return null;
};

export const savePlans = (state: PlansState) => writeJSON(PLANS_KEY, state);

export const saveAllData = async ({ plans, sessions }: StoredData) => {
  writeAll({
    [SESSIONS_KEY]: JSON.stringify(sessions),
    ...(plans ? { [PLANS_KEY]: JSON.stringify(plans) } : {}),
    [VERSION_KEY]: String(CURRENT_VERSION),
  });
};

export const hasCorruptCopy = () => readRaw(`${PLANS_KEY}-corrupt`) !== null || readRaw(`${SESSIONS_KEY}-corrupt`) !== null;

export const hasStoredData = () => readRaw(PLANS_KEY) !== null || (readRaw(SESSIONS_KEY) ?? '[]') !== '[]';

export const loadData = async ({ onCorrupt, fallback }: OnCorrupt & { fallback?: PlansState } = {}): Promise<LoadStatus> => {
  if (isReadOnly()) return { status: 'newer' };
  recoverJournal({ onCorrupt });
  const version = readVersion();
  if (version === null) keepCorruptVersion(onCorrupt);
  const from = version ?? 1;
  if (from > CURRENT_VERSION) return { status: 'newer' };
  const [sessions, plans] = await Promise.all([loadSessions({ onCorrupt }), loadPlans({ onCorrupt })]);
  if (from === CURRENT_VERSION) return { status: 'ok', plans, sessions };
  const migrated = migrate({ plans, sessions }, from, fallback);
  try {
    await saveAllData(migrated);
  } catch (e) {
    console.error(e);
  }
  return { status: 'ok', ...migrated };
};

export const loadWIP = () => {
  const wip = readJSON(WIP_KEY) as Wip | null;
  if (!isObject(wip)) return wip;
  const unit = isUnit(wip.unit) ? wip.unit : 'kg';
  return {
    ...wip,
    workout: workoutInKg(wip.workout, unit),
    ...(wip.baseline ? { baseline: workoutInKg(wip.baseline, unit) } : {}),
  };
};

export const saveWIP = (
  planId: string,
  dayId: string,
  workout: Workout,
  notes: Notes = {},
  startedAt = Date.now(),
  unit: Unit = 'kg',
  baseline?: Workout,
) => {
  try {
    if (!mayWrite()) return;
    const wip: Wip = {
      planId,
      dayId,
      workout: workoutInUnit(workout, unit),
      notes,
      startedAt,
      unit,
      ...(baseline ? { baseline: workoutInUnit(baseline, unit) } : {}),
    };
    localStorage.setItem(WIP_KEY, JSON.stringify(wip));
  } catch {
    return;
  }
};

export const clearWIP = () => {
  try {
    if (!mayWrite()) return;
    localStorage.removeItem(WIP_KEY);
    localStorage.removeItem(REST_KEY);
  } catch {
    return;
  }
};

export const saveRest = (workoutStartedAt: number, rest: Rest) => {
  try {
    if (!mayWrite()) return;
    localStorage.setItem(REST_KEY, JSON.stringify({ workoutStartedAt, ...rest }));
  } catch {
    return;
  }
};

export const loadRest = (workoutStartedAt: number, now = Date.now()) =>
  resumeRest(readJSON(REST_KEY), workoutStartedAt, now);

export const isInstallHintDismissed = () => {
  try {
    return localStorage.getItem(INSTALL_HINT_KEY) === 'dismissed';
  } catch {
    return false;
  }
};

export const dismissInstallHint = () => {
  try {
    if (!mayWrite()) return;
    localStorage.setItem(INSTALL_HINT_KEY, 'dismissed');
  } catch {
    return;
  }
};

export const saveLang = (lang: Lang) => {
  try {
    if (!mayWrite()) return;
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    return;
  }
};

export const loadUnit = (): Unit | null => {
  const raw = readRaw(UNIT_KEY);
  return isUnit(raw) ? raw : null;
};

export const saveUnit = (unit: Unit) => {
  try {
    if (!mayWrite()) return;
    localStorage.setItem(UNIT_KEY, unit);
  } catch {
    return;
  }
};

export const loadProgressExercise = () => readRaw(PROGRESS_EXERCISE_KEY);

export const saveProgressExercise = (value: string) => {
  try {
    if (!mayWrite()) return;
    localStorage.setItem(PROGRESS_EXERCISE_KEY, value);
  } catch {
    return;
  }
};

export const requestPersistence = () => {
  try {
    navigator.storage?.persist?.()?.catch(() => {});
  } catch {
    return;
  }
};

export const collectRawData = () => {
  const data: Record<string, string | null> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(PREFIX)) data[key] = localStorage.getItem(key);
    }
  } catch {
    return data;
  }
  return data;
};
