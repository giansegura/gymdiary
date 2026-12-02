import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  OtherWindowError,
  ReadOnlyError,
  addSession,
  changeSession,
  clearWIP,
  collectRawData,
  dismissInstallHint,
  hasStoredData,
  hasCorruptCopy,
  isDataKey,
  isInstallHintDismissed,
  loadData,
  loadPlans,
  loadRest,
  loadSessions,
  loadProgressExercise,
  loadUnit,
  loadWIP,
  readVersion,
  recoverJournal,
  requestPersistence,
  saveAllData,
  saveLang,
  savePlans,
  saveRest,
  saveSessions,
  saveProgressExercise,
  saveUnit,
  saveWIP,
  setWritesAllowed,
  writeAll,
} from './storage.ts';
import { defaultPlans } from '../data/plan.ts';
import { NO_REST } from './rest.ts';
import type { LoadOk, Session, Wip, Workout } from './types.ts';

const createFakeStorage = () => {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => (data.has(key) ? data.get(key) : null),
    setItem: (key: string, value: unknown) => { data.set(key, String(value)); },
    removeItem: (key: string) => { data.delete(key); },
    key: (index: number) => [...data.keys()][index] ?? null,
    get length() { return data.size; },
  };
};

const plans = { activePlanId: 'p1', plans: [{ id: 'p1', name: 'Full Body', days: [] }] };

const plansWithDay = {
  activePlanId: 'p1',
  plans: [{ id: 'p1', name: 'Full Body', days: [{ id: 'd1', label: 'Día 1', color: '#000000', exercises: [] }] }],
};

const legacy = [
  { dayId: 'd1', date: '2026-10-02T10:00:00.000Z', exercises: {} },
  { dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: {} },
];

const failOn = (failingKey: string) => {
  const setItem = localStorage.setItem;
  localStorage.setItem = (key: string, value: string) => {
    if (key === failingKey) throw new Error('QuotaExceededError');
    setItem(key, value);
  };
};

beforeEach(() => {
  vi.stubGlobal('localStorage', createFakeStorage());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('planes', () => {
  it('devuelve null si no hay nada guardado', async () => {
    expect(await loadPlans()).toBeNull();
  });

  it('guarda y recupera', async () => {
    await savePlans(plans);
    expect(localStorage.getItem('reps-plans')).not.toBeNull();
    expect(await loadPlans()).toEqual(plans);
  });

  it('devuelve null si el JSON está corrupto', async () => {
    localStorage.setItem('reps-plans', '{roto');
    expect(await loadPlans()).toBeNull();
  });

  it('devuelve null si no tiene forma de planes', async () => {
    localStorage.setItem('reps-plans', '{"foo":1}');
    expect(await loadPlans()).toBeNull();
  });

  it('rechaza si setItem lanza', async () => {
    localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
    await expect(savePlans(plans)).rejects.toThrow('QuotaExceededError');
  });

  it('descarta planes con estructura inválida y guarda una copia aparte', async () => {
    const raw = '{"activePlanId":"p1","plans":[{"id":"p1"}]}';
    const onCorrupt = vi.fn();
    localStorage.setItem('reps-plans', raw);
    expect(await loadPlans({ onCorrupt })).toBeNull();
    expect(localStorage.getItem('reps-plans-corrupt')).toBe(raw);
    expect(onCorrupt).toHaveBeenCalledOnce();
  });

  it('avisa una sola vez de la misma copia dañada', async () => {
    const onCorrupt = vi.fn();
    localStorage.setItem('reps-plans', '{roto');
    await loadPlans({ onCorrupt });
    await loadPlans({ onCorrupt });
    expect(onCorrupt).toHaveBeenCalledOnce();
  });
});

describe('sesiones', () => {
  it('devuelve [] si no hay nada guardado', async () => {
    expect(await loadSessions()).toEqual([]);
  });

  it('guarda y recupera', async () => {
    const sessions = [{ planId: 'p1', dayId: 'd1', date: 'x', exercises: {} }];
    await saveSessions(sessions);
    expect(localStorage.getItem('reps-sessions')).not.toBeNull();
    expect(await loadSessions()).toEqual(sessions);
  });

  it('devuelve [] si el JSON está corrupto o no es array', async () => {
    localStorage.setItem('reps-sessions', '{roto');
    expect(await loadSessions()).toEqual([]);
    localStorage.setItem('reps-sessions', '{}');
    expect(await loadSessions()).toEqual([]);
  });

  it('rechaza si setItem lanza', async () => {
    localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
    await expect(saveSessions([])).rejects.toThrow('QuotaExceededError');
  });

  it('conserva las sesiones válidas y guarda una copia de las dañadas', async () => {
    const valid = { planId: 'p1', dayId: 'd1', date: 'x', exercises: {} };
    const raw = JSON.stringify([valid, null, { dayId: 5 }]);
    const onCorrupt = vi.fn();
    localStorage.setItem('reps-sessions', raw);
    expect(await loadSessions({ onCorrupt })).toEqual([valid]);
    expect(localStorage.getItem('reps-sessions-corrupt')).toBe(raw);
    expect(onCorrupt).toHaveBeenCalledOnce();
  });
});

describe('copia de datos dañados', () => {
  const failingCopy = () => {
    const setItem = localStorage.setItem;
    localStorage.setItem = (key, value) => {
      if (key.endsWith('-corrupt')) throw new Error('QuotaExceededError');
      setItem(key, value);
    };
  };

  it('no descarta planes dañados si no puede guardar la copia', async () => {
    localStorage.setItem('reps-plans', '{roto');
    failingCopy();
    await expect(loadPlans()).rejects.toThrow('QuotaExceededError');
  });

  it('no descarta sesiones dañadas si no puede guardar la copia', async () => {
    localStorage.setItem('reps-sessions', '[null]');
    failingCopy();
    await expect(loadSessions()).rejects.toThrow('QuotaExceededError');
  });
});

describe('hasStoredData', () => {
  it.each([
    ['una app sin estrenar', {}],
    ['una app abierta que no ha guardado nada', { 'reps-version': '3', 'reps-sessions': '[]' }],
    ['solo preferencias y copias aparte', { 'reps-unit': 'lb', 'reps-lang': 'es', 'reps-plans-corrupt': '{roto', 'reps-sessions-corrupt': '[null]' }],
  ])('%s no tiene datos que perder', (_, entries) => {
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
    expect(hasStoredData()).toBe(false);
  });

  it.each([
    ['planes', 'reps-plans', JSON.stringify(defaultPlans('es'))],
    ['planes dañados', 'reps-plans', '{roto'],
    ['entrenos', 'reps-sessions', '[{"dayId":"day1","date":"2026-10-01T10:00:00.000Z","exercises":{}}]'],
    ['entrenos que no se pueden leer', 'reps-sessions', '[{"bad":1}]'],
    ['entrenos que ni siquiera son una lista', 'reps-sessions', 'roto'],
  ])('con %s guardados sí', (_, key, value) => {
    localStorage.setItem(key, value);
    expect(hasStoredData()).toBe(true);
  });
});

describe('hasCorruptCopy', () => {
  it('sin copias aparte no hay', () => {
    localStorage.setItem('reps-plans', JSON.stringify(defaultPlans('es')));
    expect(hasCorruptCopy()).toBe(false);
  });

  it.each(['reps-plans-corrupt', 'reps-sessions-corrupt'])('con %s sí', (key) => {
    localStorage.setItem(key, '[null]');
    expect(hasCorruptCopy()).toBe(true);
  });
});

describe('collectRawData', () => {
  it('reúne en crudo solo las claves de Reps', () => {
    localStorage.setItem('reps-plans', '{roto');
    localStorage.setItem('otra-app', 'x');
    expect(collectRawData()).toEqual({ 'reps-plans': '{roto' });
  });
});

describe('entreno en curso', () => {
  it('usa la clave reps-wip', () => {
    saveWIP('p1', 'd1', { e1: {} }, { e1: 'nota' }, 1_700_000_000_000);
    const stored = { planId: 'p1', dayId: 'd1', workout: { e1: {} }, notes: { e1: 'nota' }, startedAt: 1_700_000_000_000, unit: 'kg' };
    expect(JSON.parse(localStorage.getItem('reps-wip')!)).toEqual(stored);
    expect(loadWIP()).toEqual(stored);
    clearWIP();
    expect(loadWIP()).toBeNull();
  });

  it('ignora la clave antigua', () => {
    localStorage.setItem('gym-tracker-wip', '{"dayId":"d1"}');
    expect(loadWIP()).toBeNull();
  });
});

describe('descanso en curso', () => {
  const workoutStartedAt = 1_700_000_000_000;
  const rest = { startedAt: workoutStartedAt + 60_000, alertSeconds: 90 };
  const now = rest.startedAt + 45_000;

  it('se guarda en reps-rest con el inicio de su entreno y se recupera', () => {
    saveRest(workoutStartedAt, rest);
    expect(JSON.parse(localStorage.getItem('reps-rest')!)).toEqual({ workoutStartedAt, ...rest });
    expect(loadRest(workoutStartedAt, now)).toEqual(rest);
  });

  it('sin nada guardado no hay descanso', () => {
    expect(loadRest(workoutStartedAt, now)).toBe(NO_REST);
  });

  it('guardarlo no cambia el entreno en curso', () => {
    saveWIP('p1', 'd1', { e1: { 1: { weight: '60', reps: '8', done: true } } }, {}, workoutStartedAt);
    const wip = localStorage.getItem('reps-wip');
    saveRest(workoutStartedAt, rest);
    expect(localStorage.getItem('reps-wip')).toBe(wip);
  });

  it('clearWIP borra el entreno y su descanso', () => {
    saveWIP('p1', 'd1', {}, {}, workoutStartedAt);
    saveRest(workoutStartedAt, rest);
    clearWIP();
    expect(localStorage.length).toBe(0);
  });

  it('con el JSON roto no hay descanso', () => {
    localStorage.setItem('reps-rest', '{roto');
    expect(loadRest(workoutStartedAt, now)).toBe(NO_REST);
  });

  it('no lanza si localStorage falla', () => {
    localStorage.getItem = () => { throw new Error('SecurityError'); };
    localStorage.setItem = () => { throw new Error('QuotaExceededError'); };
    expect(() => saveRest(workoutStartedAt, rest)).not.toThrow();
    expect(loadRest(workoutStartedAt, now)).toBe(NO_REST);
  });
});

describe('aviso de instalación', () => {
  it('se recuerda al descartarlo', () => {
    expect(isInstallHintDismissed()).toBe(false);
    dismissInstallHint();
    expect(isInstallHintDismissed()).toBe(true);
  });

  it('no lanza si localStorage falla', () => {
    localStorage.getItem = () => { throw new Error('SecurityError'); };
    localStorage.setItem = () => { throw new Error('SecurityError'); };
    expect(isInstallHintDismissed()).toBe(false);
    expect(() => dismissInstallHint()).not.toThrow();
  });
});

describe('requestPersistence', () => {
  it('no lanza sin navigator.storage', () => {
    vi.stubGlobal('navigator', {});
    expect(() => requestPersistence()).not.toThrow();
  });

  it('pide persistencia si existe', () => {
    const persist = vi.fn(() => Promise.resolve(true));
    vi.stubGlobal('navigator', { storage: { persist } });
    requestPersistence();
    expect(persist).toHaveBeenCalledOnce();
  });
});

describe('readVersion', () => {
  it('sin clave es la versión 1', () => {
    expect(readVersion()).toBe(1);
  });

  it('lee la versión guardada', () => {
    localStorage.setItem('reps-version', '2');
    expect(readVersion()).toBe(2);
  });

  it.each(['abc', '0', '-1', '2.5', ''])('devuelve null con %j', (raw) => {
    localStorage.setItem('reps-version', raw);
    expect(readVersion()).toBeNull();
  });
});

describe('writeAll', () => {
  it('escribe y borra claves sin dejar diario', () => {
    localStorage.setItem('reps-wip', 'x');
    writeAll({ 'reps-plans': 'p', 'reps-wip': null });
    expect(localStorage.getItem('reps-plans')).toBe('p');
    expect(localStorage.getItem('reps-wip')).toBeNull();
    expect(localStorage.getItem('reps-journal')).toBeNull();
  });

  it('si falla a mitad restaura lo anterior y borra el diario', () => {
    localStorage.setItem('reps-plans', 'viejo');
    failOn('reps-sessions');
    expect(() => writeAll({ 'reps-plans': 'nuevo', 'reps-sessions': '[]' })).toThrow('QuotaExceededError');
    expect(localStorage.getItem('reps-plans')).toBe('viejo');
    expect(localStorage.getItem('reps-sessions')).toBeNull();
    expect(localStorage.getItem('reps-journal')).toBeNull();
  });

  it('si no puede restaurar, la siguiente escritura termina de deshacer el cambio', async () => {
    localStorage.setItem('reps-sessions', 'viejo');
    const setItem = localStorage.setItem;
    localStorage.setItem = (key, value) => {
      if (key === 'reps-plans' || value === 'viejo') throw new Error('QuotaExceededError');
      setItem(key, value);
    };
    expect(() => writeAll({ 'reps-sessions': 'nuevo', 'reps-plans': 'nuevo' })).toThrow('QuotaExceededError');
    expect(localStorage.getItem('reps-sessions')).toBe('nuevo');
    localStorage.setItem = setItem;
    await saveSessions([]);
    expect(localStorage.getItem('reps-sessions')).toBe('[]');
    expect(localStorage.getItem('reps-journal')).toBeNull();
  });

  it('no escribe si el diario pendiente devuelve una versión más nueva', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-journal', JSON.stringify({ 'reps-version': '4' }));
    await expect(savePlans(plans)).rejects.toThrow(ReadOnlyError);
    expect(() => writeAll({ 'reps-plans': 'x' })).toThrow(ReadOnlyError);
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });

  it('una escritura aplica antes el diario pendiente', async () => {
    localStorage.setItem('reps-sessions', 'a medias');
    localStorage.setItem('reps-journal', JSON.stringify({ 'reps-sessions': 'viejo', 'reps-plans': null }));
    await savePlans(plans);
    expect(localStorage.getItem('reps-sessions')).toBe('viejo');
    expect(JSON.parse(localStorage.getItem('reps-plans')!)).toEqual(plans);
    expect(localStorage.getItem('reps-journal')).toBeNull();
  });

  it('si no puede guardar el diario no toca nada', () => {
    localStorage.setItem('reps-plans', 'viejo');
    failOn('reps-journal');
    expect(() => writeAll({ 'reps-plans': 'nuevo' })).toThrow('QuotaExceededError');
    expect(localStorage.getItem('reps-plans')).toBe('viejo');
  });
});

describe('recoverJournal', () => {
  it('restaura los valores previos y borra el diario', () => {
    localStorage.setItem('reps-plans', 'nuevo');
    localStorage.setItem('reps-sessions', 'nuevo');
    localStorage.setItem('reps-journal', JSON.stringify({ 'reps-plans': 'viejo', 'reps-sessions': null }));
    recoverJournal();
    expect(localStorage.getItem('reps-plans')).toBe('viejo');
    expect(localStorage.getItem('reps-sessions')).toBeNull();
    expect(localStorage.getItem('reps-journal')).toBeNull();
  });

  it('guarda aparte un diario dañado sin restaurar nada', () => {
    const onCorrupt = vi.fn();
    localStorage.setItem('reps-plans', 'nuevo');
    localStorage.setItem('reps-journal', '{roto');
    recoverJournal({ onCorrupt });
    expect(localStorage.getItem('reps-plans')).toBe('nuevo');
    expect(localStorage.getItem('reps-journal-corrupt')).toBe('{roto');
    expect(localStorage.getItem('reps-journal')).toBeNull();
    expect(onCorrupt).toHaveBeenCalledOnce();
  });

  it('trata como dañado un diario con claves ajenas a Reps', () => {
    localStorage.setItem('reps-journal', JSON.stringify({ 'otra-app': 'x' }));
    recoverJournal();
    expect(localStorage.getItem('otra-app')).toBeNull();
    expect(localStorage.getItem('reps-journal-corrupt')).not.toBeNull();
  });
});

describe('saveAllData', () => {
  it('guarda entrenos, planes y versión', async () => {
    await saveAllData({ plans, sessions: [] });
    expect(JSON.parse(localStorage.getItem('reps-plans')!)).toEqual(plans);
    expect(localStorage.getItem('reps-sessions')).toBe('[]');
    expect(localStorage.getItem('reps-version')).toBe('3');
  });

  it('no escribe planes si son null', async () => {
    await saveAllData({ plans: null, sessions: [] });
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });
});

describe('loadData', () => {
  it('migra datos de la versión 1 sin perder entrenos y guarda la versión', async () => {
    localStorage.setItem('reps-plans', JSON.stringify(plansWithDay));
    localStorage.setItem('reps-sessions', JSON.stringify(legacy));
    const data = (await loadData()) as LoadOk;
    expect(data.status).toBe('ok');
    expect(data.sessions.map(s => s.date)).toEqual([legacy[1].date, legacy[0].date]);
    expect(data.sessions.every(s => s.planId === 'p1')).toBe(true);
    expect(localStorage.getItem('reps-version')).toBe('3');
    expect(JSON.parse(localStorage.getItem('reps-sessions')!)).toEqual(data.sessions);
  });

  it('sin datos guarda la versión y no inventa planes', async () => {
    expect(await loadData()).toEqual({ status: 'ok', plans: null, sessions: [] });
    expect(localStorage.getItem('reps-version')).toBe('3');
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });

  it('no reescribe datos que ya están en la versión actual', async () => {
    const raw = JSON.stringify([{ planId: 'p1', dayId: 'd1', date: 'x', exercises: {}, notes: {} }], null, 1);
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', raw);
    await loadData();
    expect(localStorage.getItem('reps-sessions')).toBe(raw);
  });

  it('con una versión más nueva no lee ni escribe nada', async () => {
    localStorage.setItem('reps-version', '4');
    localStorage.setItem('reps-sessions', '{"formato":"nuevo"}');
    expect(await loadData()).toEqual({ status: 'newer' });
    expect(localStorage.length).toBe(2);
  });

  it('con una versión más nueva no toca su diario aunque devuelva una versión anterior', async () => {
    const journal = JSON.stringify({ 'reps-version': '3', 'reps-sessions': '[]' });
    localStorage.setItem('reps-version', '4');
    localStorage.setItem('reps-sessions', '{"formato":"nuevo"}');
    localStorage.setItem('reps-journal', journal);
    expect(await loadData()).toEqual({ status: 'newer' });
    expect(localStorage.getItem('reps-version')).toBe('4');
    expect(localStorage.getItem('reps-sessions')).toBe('{"formato":"nuevo"}');
    expect(localStorage.getItem('reps-journal')).toBe(journal);
  });

  it('con una versión más nueva no descarta un diario que no entiende', async () => {
    localStorage.setItem('reps-version', '4');
    localStorage.setItem('reps-journal', '{"formato":"nuevo"');
    expect(await loadData()).toEqual({ status: 'newer' });
    expect(localStorage.getItem('reps-journal')).toBe('{"formato":"nuevo"');
  });

  it('restaura un diario pendiente antes de leer', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', '{a medias');
    localStorage.setItem('reps-journal', JSON.stringify({ 'reps-plans': JSON.stringify(plans) }));
    const data = (await loadData()) as LoadOk;
    expect(data.plans).toEqual(plans);
    expect(localStorage.getItem('reps-plans-corrupt')).toBeNull();
  });

  it('con una versión dañada guarda una copia y migra', async () => {
    const onCorrupt = vi.fn();
    localStorage.setItem('reps-version', 'abc');
    const data = await loadData({ onCorrupt });
    expect(data.status).toBe('ok');
    expect(localStorage.getItem('reps-version-corrupt')).toBe('abc');
    expect(localStorage.getItem('reps-version')).toBe('3');
    expect(onCorrupt).toHaveBeenCalledOnce();
  });

  it('arranca con una versión dañada aunque no pueda guardar su copia', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('reps-version', 'abc');
    failOn('reps-version-corrupt');
    const data = await loadData();
    expect(data.status).toBe('ok');
    expect(localStorage.getItem('reps-version')).toBe('3');
    vi.restoreAllMocks();
  });

  it('sigue con los datos migrados aunque no pueda guardarlos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('reps-sessions', JSON.stringify(legacy));
    failOn('reps-journal');
    const data = (await loadData()) as LoadOk;
    expect(data.sessions).toHaveLength(2);
    expect(localStorage.getItem('reps-version')).toBeNull();
    vi.restoreAllMocks();
  });

  it('funciona sin acceso a localStorage', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.getItem = () => { throw new Error('SecurityError'); };
    localStorage.setItem = () => { throw new Error('SecurityError'); };
    expect(await loadData()).toEqual({ status: 'ok', plans: null, sessions: [] });
    vi.restoreAllMocks();
  });
});

describe('solo lectura', () => {
  it('con una versión más nueva ninguna escritura llega a localStorage', async () => {
    localStorage.setItem('reps-version', '4');
    await expect(savePlans(plans)).rejects.toThrow(ReadOnlyError);
    await expect(saveSessions([])).rejects.toThrow(ReadOnlyError);
    await expect(saveAllData({ plans, sessions: [] })).rejects.toThrow(ReadOnlyError);
    expect(() => writeAll({ 'reps-plans': 'x' })).toThrow(ReadOnlyError);
    saveWIP('p1', 'd1', {});
    saveRest(1_700_000_000_000, { startedAt: 1_700_000_000_000, alertSeconds: 60 });
    dismissInstallHint();
    expect(localStorage.length).toBe(1);
  });

  it('clearWIP no borra en solo lectura', () => {
    localStorage.setItem('reps-version', '4');
    localStorage.setItem('reps-wip', 'x');
    localStorage.setItem('reps-rest', 'y');
    clearWIP();
    expect(localStorage.getItem('reps-wip')).toBe('x');
    expect(localStorage.getItem('reps-rest')).toBe('y');
  });

  it('se bloquea si la versión sube después de cargar', async () => {
    localStorage.setItem('reps-version', '3');
    await savePlans(plans);
    localStorage.setItem('reps-version', '4');
    await expect(savePlans({ ...plans, activePlanId: 'otro' })).rejects.toThrow(ReadOnlyError);
    expect(JSON.parse(localStorage.getItem('reps-plans')!)).toEqual(plans);
  });
});

describe('otra ventana', () => {
  afterEach(() => setWritesAllowed(true));

  const snapshot = () => Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).map(key => [key, localStorage.getItem(key)]),
  );

  it('sin la vez, ninguna escritura de datos llega a localStorage', async () => {
    localStorage.setItem('reps-plans', 'x');
    const before = snapshot();
    setWritesAllowed(false);
    await expect(savePlans(plans)).rejects.toThrow(OtherWindowError);
    await expect(saveSessions([])).rejects.toThrow(OtherWindowError);
    await expect(saveAllData({ plans, sessions: [] })).rejects.toThrow(OtherWindowError);
    await expect(addSession([], { dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: {} })).rejects.toThrow(OtherWindowError);
    await expect(changeSession([], { dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: {} }, null)).rejects.toThrow(OtherWindowError);
    expect(() => writeAll({ 'reps-plans': 'y' })).toThrow(OtherWindowError);
    expect(snapshot()).toEqual(before);
  });

  it('sin la vez, las escrituras suaves no cambian nada', () => {
    localStorage.setItem('reps-wip', 'x');
    localStorage.setItem('reps-rest', 'y');
    const before = snapshot();
    setWritesAllowed(false);
    saveWIP('p1', 'd1', {});
    clearWIP();
    saveRest(1_700_000_000_000, { startedAt: 1_700_000_000_000, alertSeconds: 60 });
    saveUnit('lb');
    saveLang('en');
    saveProgressExercise('d1:e1');
    dismissInstallHint();
    expect(snapshot()).toEqual(before);
  });

  it('sin la vez, el diario sin cerrar se queda como está', () => {
    localStorage.setItem('reps-journal', JSON.stringify({ 'reps-plans': null }));
    localStorage.setItem('reps-plans', 'x');
    setWritesAllowed(false);
    recoverJournal();
    expect(localStorage.getItem('reps-journal')).toBe(JSON.stringify({ 'reps-plans': null }));
    expect(localStorage.getItem('reps-plans')).toBe('x');
  });

  it('sin la vez, una copia dañada no se guarda', async () => {
    localStorage.setItem('reps-sessions', '{no es json');
    setWritesAllowed(false);
    await loadSessions();
    expect(localStorage.getItem('reps-sessions-corrupt')).toBeNull();
  });

  it('con la vez vuelve a escribir', async () => {
    setWritesAllowed(false);
    setWritesAllowed(true);
    await savePlans(plans);
    saveUnit('lb');
    expect(JSON.parse(localStorage.getItem('reps-plans')!)).toEqual(plans);
    expect(localStorage.getItem('reps-unit')).toBe('lb');
  });

  it('isDataKey reconoce las claves de datos y deja fuera el idioma', () => {
    ['reps-plans', 'reps-sessions', 'reps-wip', 'reps-rest', 'reps-version', 'reps-journal', 'reps-unit', null]
      .forEach(key => expect(isDataKey(key)).toBe(true));
    ['reps-lang', 'otra-clave'].forEach(key => expect(isDataKey(key)).toBe(false));
  });
});

describe('idioma y unidad', () => {
  it('se guardan y se leen', () => {
    expect(loadUnit()).toBeNull();
    saveLang('en');
    saveUnit('lb');
    expect(loadUnit()).toBe('lb');
    expect(localStorage.getItem('reps-lang')).toBe('en');
    expect(localStorage.getItem('reps-unit')).toBe('lb');
  });

  it('un valor que no es válido se lee como si no hubiera nada', () => {
    localStorage.setItem('reps-unit', 'st');
    expect(loadUnit()).toBeNull();
  });

  it('no lanzan si localStorage falla', () => {
    localStorage.getItem = () => { throw new Error('SecurityError'); };
    localStorage.setItem = () => { throw new Error('SecurityError'); };
    expect(loadUnit()).toBeNull();
    expect(() => saveLang('es')).not.toThrow();
    expect(() => saveUnit('kg')).not.toThrow();
  });

  it('no escriben en solo lectura', () => {
    localStorage.setItem('reps-version', '4');
    saveLang('en');
    saveUnit('lb');
    expect(localStorage.length).toBe(1);
  });

  it('collectRawData las incluye con el resto de las claves reps-', () => {
    saveLang('es');
    expect(collectRawData()).toEqual({ 'reps-lang': 'es' });
  });
});

describe('último ejercicio mirado en Progreso', () => {
  it('se guarda y se lee', () => {
    expect(loadProgressExercise()).toBeNull();
    saveProgressExercise('d1:e2');
    expect(loadProgressExercise()).toBe('d1:e2');
    expect(localStorage.getItem('reps-progress-exercise')).toBe('d1:e2');
  });

  it('no lanza si localStorage falla', () => {
    localStorage.getItem = () => { throw new Error('SecurityError'); };
    localStorage.setItem = () => { throw new Error('SecurityError'); };
    expect(loadProgressExercise()).toBeNull();
    expect(() => saveProgressExercise('d1:e2')).not.toThrow();
  });

  it('no escribe en solo lectura', () => {
    localStorage.setItem('reps-version', '4');
    saveProgressExercise('d1:e2');
    expect(localStorage.length).toBe(1);
  });

  it('no toca el resto de los datos guardados', () => {
    localStorage.setItem('reps-plans', 'x');
    localStorage.setItem('reps-sessions', 'y');
    saveProgressExercise('d1:e2');
    expect(localStorage.getItem('reps-plans')).toBe('x');
    expect(localStorage.getItem('reps-sessions')).toBe('y');
  });
});

describe('entreno en curso y unidad', () => {
  const inKg: Workout = { e1: { 1: { weight: '62.5', reps: '8', done: true }, 2: { weight: 'PC', reps: '', done: false } } };
  const stored = () => JSON.parse(localStorage.getItem('reps-wip')!) as Wip;
  const keep = (workout: unknown, unit?: unknown) =>
    localStorage.setItem('reps-wip', JSON.stringify({ planId: 'p1', dayId: 'd1', workout, notes: {}, startedAt: 1, unit }));

  it('en lb se guarda en lb y se recupera en kg', () => {
    saveWIP('p1', 'd1', inKg, {}, 1, 'lb');
    expect(stored()).toMatchObject({ unit: 'lb', workout: { e1: { 1: { weight: '137.7889138655485' }, 2: { weight: 'PC' } } } });
    expect(loadWIP()!.workout).toEqual(inKg);
  });

  it('guardar lo recuperado no lo cambia', () => {
    keep({ e1: { 1: { weight: '140', reps: '8', done: true } } }, 'lb');
    const raw = stored();
    saveWIP('p1', 'd1', loadWIP()!.workout, {}, 1, 'lb');
    expect(stored()).toEqual(raw);
  });

  it('sin unidad es de la versión anterior y está en kg', () => {
    keep(inKg);
    expect(loadWIP()!.workout).toEqual(inKg);
  });

  const baseline: Workout = { e1: { 1: { weight: '62.5' }, 2: { weight: 'PC' }, 3: { weight: '' } } };

  it('sin peso anterior no escribe la clave ni la inventa al leer', () => {
    saveWIP('p1', 'd1', inKg, {}, 1, 'lb');
    expect(stored()).not.toHaveProperty('baseline');
    expect(loadWIP()).not.toHaveProperty('baseline');
  });

  it('en kg guarda el peso anterior tal cual y lo recupera', () => {
    saveWIP('p1', 'd1', inKg, {}, 1, 'kg', baseline);
    expect(stored().baseline).toEqual(baseline);
    expect(loadWIP()!.baseline).toEqual(baseline);
  });

  it('en lb guarda el peso anterior en lb y lo recupera igual en kg, sin cambiar al repetir', () => {
    saveWIP('p1', 'd1', inKg, {}, 1, 'lb', baseline);
    expect(stored().baseline).toEqual({ e1: { 1: { weight: '137.7889138655485' }, 2: { weight: 'PC' }, 3: { weight: '' } } });
    const raw = stored();
    const wip = loadWIP()!;
    expect(wip.baseline).toEqual(baseline);
    saveWIP('p1', 'd1', wip.workout, {}, 1, 'lb', wip.baseline);
    expect(stored()).toEqual(raw);
  });

  it('una unidad desconocida se lee como kg', () => {
    keep(inKg, 'st');
    expect(loadWIP()!.workout).toEqual(inKg);
  });

  it.each([null, 'roto', { e1: null }, { e1: { 1: null } }])('no lanza con un entreno dañado: %j', (workout) => {
    keep(workout, 'lb');
    expect(loadWIP()!.workout).toEqual(workout);
  });

  it.each(['null', '{roto', '"texto"', '5'])('no lanza con la clave dañada: %j', (raw) => {
    localStorage.setItem('reps-wip', raw);
    expect(() => loadWIP()).not.toThrow();
  });
});

describe('loadData · versión 3', () => {
  const plansNamed = {
    activePlanId: 'p1',
    plans: [{
      id: 'p1',
      name: 'Full Body',
      days: [{ id: 'd1', label: 'Día 1', color: '#000000', exercises: [{ id: 'e1', name: 'Curl', sets: 3, reps: '8' }] }],
    }],
  };
  const old: Session = {
    planId: 'p1',
    dayId: 'd1',
    date: '2026-10-01T10:00:00.000Z',
    exercises: { e1: { 1: { weight: '63.5029318', reps: '8', done: true } } },
    notes: {},
  };
  const pounds: Session = {
    ...old,
    date: '2026-10-08T10:00:00.000Z',
    exercises: { e1: { 1: { weight: '140', reps: '8', done: true } } },
    unit: 'lb',
    names: { e1: 'Curl' },
  };
  const storedSessions = () => JSON.parse(localStorage.getItem('reps-sessions')!) as Session[];

  it('migra la versión 2 sin tocar los pesos, los planes ni el entreno en curso', async () => {
    const wipRaw = JSON.stringify({ planId: 'p1', dayId: 'd1', workout: old.exercises, notes: {}, startedAt: 1 });
    localStorage.setItem('reps-version', '2');
    localStorage.setItem('reps-plans', JSON.stringify(plansNamed));
    localStorage.setItem('reps-sessions', JSON.stringify([old]));
    localStorage.setItem('reps-wip', wipRaw);
    const data = (await loadData()) as LoadOk;
    const expected = [{ ...old, unit: 'kg', names: { e1: 'Curl' } }];
    expect(data.sessions).toEqual(expected);
    expect(storedSessions()).toEqual(expected);
    expect(localStorage.getItem('reps-version')).toBe('3');
    expect(JSON.parse(localStorage.getItem('reps-plans')!)).toEqual(plansNamed);
    expect(localStorage.getItem('reps-wip')).toBe(wipRaw);
  });

  it('si la migración se quedó a medias, deshace lo escrito y vuelve a migrar', async () => {
    const expected = [{ ...old, unit: 'kg', names: { e1: 'Curl' } }];
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(plansNamed));
    localStorage.setItem('reps-sessions', JSON.stringify(expected));
    localStorage.setItem('reps-journal', JSON.stringify({
      'reps-sessions': JSON.stringify([old]),
      'reps-plans': JSON.stringify(plansNamed),
      'reps-version': '2',
    }));
    const data = (await loadData()) as LoadOk;
    expect(data.sessions).toEqual(expected);
    expect(data.plans).toEqual(plansNamed);
    expect(storedSessions()).toEqual(expected);
    expect(localStorage.getItem('reps-version')).toBe('3');
    expect(localStorage.getItem('reps-journal')).toBeNull();
  });

  it('migra la versión 1 hasta la 3', async () => {
    localStorage.setItem('reps-plans', JSON.stringify(plansNamed));
    localStorage.setItem('reps-sessions', JSON.stringify([{ dayId: 'd1', date: old.date, exercises: old.exercises }]));
    await loadData();
    expect(storedSessions()).toEqual([{ ...old, unit: 'kg', names: { e1: 'Curl' } }]);
    expect(localStorage.getItem('reps-version')).toBe('3');
  });

  it('sin planes guardados apunta los nombres del plan de repuesto y no guarda planes', async () => {
    const session = { ...old, planId: 'plan1', dayId: 'day1', exercises: { squat: {} } };
    localStorage.setItem('reps-version', '2');
    localStorage.setItem('reps-sessions', JSON.stringify([session]));
    await loadData({ fallback: defaultPlans('en') });
    expect(storedSessions()[0].names).toEqual({ squat: 'Squat' });
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });

  it.each([null, 'abc', '1', '2'])('con la versión guardada %j un entreno en lb sigue en lb', async (version) => {
    if (version !== null) localStorage.setItem('reps-version', version);
    localStorage.setItem('reps-sessions', JSON.stringify([pounds]));
    const data = (await loadData()) as LoadOk;
    expect(data.sessions).toEqual([pounds]);
    expect(storedSessions()).toEqual([pounds]);
    expect(localStorage.getItem('reps-version')).toBe('3');
  });

  it('si no puede guardar la migración, un entreno nuevo en lb sigue en lb al volver a abrir', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('reps-version', '2');
    localStorage.setItem('reps-plans', JSON.stringify(plansNamed));
    localStorage.setItem('reps-sessions', JSON.stringify([old]));
    const setItem = localStorage.setItem;
    failOn('reps-journal');
    const first = (await loadData()) as LoadOk;
    expect(localStorage.getItem('reps-version')).toBe('2');
    await saveSessions([...first.sessions, pounds]);
    localStorage.setItem = setItem;
    const second = (await loadData()) as LoadOk;
    expect(second.sessions).toEqual([{ ...old, unit: 'kg', names: { e1: 'Curl' } }, pounds]);
    expect(storedSessions()).toEqual(second.sessions);
    expect(localStorage.getItem('reps-version')).toBe('3');
    vi.restoreAllMocks();
  });

  it('aparta un entreno con una unidad desconocida en vez de leerlo como kg', async () => {
    const raw = JSON.stringify([old, { ...pounds, unit: 'st' }]);
    const onCorrupt = vi.fn();
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', raw);
    const data = (await loadData({ onCorrupt })) as LoadOk;
    expect(data.sessions).toEqual([old]);
    expect(localStorage.getItem('reps-sessions-corrupt')).toBe(raw);
    expect(onCorrupt).toHaveBeenCalledOnce();
  });
});

describe('changeSession', () => {
  const workout = (date: string, weight: string): Session => ({
    planId: 'p1',
    dayId: 'd1',
    date,
    exercises: { squat: { 1: { weight, reps: '8', done: true } } },
    notes: { squat: weight },
    unit: 'kg',
    names: { squat: 'Sentadilla' },
  });

  const first = workout('2026-11-02T10:00:00.000Z', '60');
  const middle = workout('2026-11-09T10:00:00.000Z', '62,5');
  const last = workout('2026-11-16T10:00:00.000Z', '65');
  const all = [first, middle, last];
  const edited = (session: Session) => ({ ...session, exercises: { squat: { 1: { weight: '70', reps: '5', done: true } } } });

  const seed = (sessions: unknown[]) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify(sessions));
  };

  const stored = () => (JSON.parse(localStorage.getItem('reps-sessions')!) as unknown[]).map(s => JSON.stringify(s));

  const texts = (...sessions: unknown[]) => sessions.map(s => JSON.stringify(s));

  it.each([0, 1, 2])('corrige solo el entreno %i y los demás quedan igual', async (index) => {
    seed(all);
    const next = edited(all[index]);
    const result = await changeSession(await loadSessions(), all[index], next);
    expect(stored()).toEqual(texts(...all.map((s, i) => (i === index ? next : s))));
    expect(result).toEqual(all.map((s, i) => (i === index ? next : s)));
  });

  it.each([0, 1, 2])('borra solo el entreno %i y los demás quedan igual', async (index) => {
    seed(all);
    const result = await changeSession(await loadSessions(), all[index], null);
    expect(stored()).toEqual(texts(...all.filter((_, i) => i !== index)));
    expect(result).toEqual(all.filter((_, i) => i !== index));
  });

  it('entre dos entrenos con la misma fecha cambia el que se ha tocado', async () => {
    const twin = { ...workout(middle.date, '80'), dayId: 'd2' };
    seed([middle, twin]);
    await changeSession([middle, twin], twin, null);
    expect(stored()).toEqual(texts(middle));
  });

  it('entre dos entrenos idénticos cambia exactamente uno', async () => {
    seed([first, middle, middle, last]);
    await changeSession([first, middle, middle, last], middle, null);
    expect(stored()).toEqual(texts(first, middle, last));
    await changeSession([first, middle, last], middle, edited(middle));
    expect(stored()).toEqual(texts(first, edited(middle), last));
  });

  it('conserva el entreno que ha guardado otra ventana', async () => {
    seed(all);
    const other = workout('2026-11-23T10:00:00.000Z', '90');
    seed([...all, other]);
    const result = await changeSession(all, middle, null);
    expect(stored()).toEqual(texts(first, last, other));
    expect(result).toEqual([first, last, other]);
  });

  it('conserva en el almacén lo que la app no reconoce', async () => {
    const unknown = { dayId: 'd1', date: '2026-11-03T10:00:00.000Z', exercises: {}, unit: 'stone' };
    seed([first, null, unknown, middle]);
    const result = await changeSession([first, middle], middle, edited(middle));
    expect(stored()).toEqual(texts(first, null, unknown, edited(middle)));
    expect(result).toEqual([first, edited(middle)]);
  });

  it.each([
    ['otra ventana lo ha cambiado', [first, edited(middle), last]],
    ['otra ventana lo ha borrado', [first, last]],
    ['no queda nada', []],
  ])('si %s no escribe nada', async (_, current) => {
    seed(current);
    const setItem = vi.spyOn(localStorage, 'setItem');
    expect(await changeSession(all, middle, null)).toBeNull();
    expect(setItem).not.toHaveBeenCalled();
    expect(stored()).toEqual(texts(...current));
  });

  it.each(['{roto', '{"a":1}', null])('si lo guardado ya no es una lista (%s) no escribe nada', async (raw) => {
    localStorage.setItem('reps-version', '3');
    if (raw !== null) localStorage.setItem('reps-sessions', raw);
    expect(await changeSession(all, middle, null)).toBeNull();
    expect(localStorage.getItem('reps-sessions') ?? null).toBe(raw);
  });

  it('con datos de una versión más nueva no escribe', async () => {
    seed(all);
    localStorage.setItem('reps-version', '4');
    await expect(changeSession(all, middle, null)).rejects.toThrow(ReadOnlyError);
    expect(stored()).toEqual(texts(...all));
  });

  it('sin espacio se queda como estaba', async () => {
    seed(all);
    failOn('reps-sessions');
    await expect(changeSession(all, middle, edited(middle))).rejects.toThrow('QuotaExceededError');
    expect(stored()).toEqual(texts(...all));
  });

  it('si la migración no se pudo guardar parte de los entrenos cargados', async () => {
    const old = all.map(s => ({ planId: s.planId, dayId: s.dayId, date: s.date, exercises: s.exercises, notes: s.notes }));
    localStorage.setItem('reps-version', '2');
    localStorage.setItem('reps-sessions', JSON.stringify(old));
    const result = await changeSession(all, middle, null);
    expect(result).toEqual([first, last]);
    expect(stored()).toEqual(texts(first, last));
    expect(localStorage.getItem('reps-version')).toBe('2');
  });

  it('antes de cambiar recupera una escritura a medias', async () => {
    seed([first]);
    localStorage.setItem('reps-journal', JSON.stringify({ 'reps-sessions': JSON.stringify(all) }));
    await changeSession(all, middle, null);
    expect(stored()).toEqual(texts(first, last));
    expect(localStorage.getItem('reps-journal') ?? null).toBeNull();
  });
});

describe('addSession', () => {
  const workout = (date: string, weight: string): Session => ({
    planId: 'p1',
    dayId: 'd1',
    date,
    exercises: { squat: { 1: { weight, reps: '8', done: true } } },
    notes: {},
    unit: 'kg',
    names: { squat: 'Sentadilla' },
  });

  const first = workout('2026-11-02T10:00:00.000Z', '60');
  const second = workout('2026-11-09T10:00:00.000Z', '62,5');
  const fresh = workout('2026-11-16T10:00:00.000Z', '65');
  const loaded = [first, second];

  const seed = (sessions: unknown[]) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify(sessions));
  };

  const stored = () => (JSON.parse(localStorage.getItem('reps-sessions')!) as unknown[]).map(s => JSON.stringify(s));

  const texts = (...sessions: unknown[]) => sessions.map(s => JSON.stringify(s));

  const corruptCopy = () => localStorage.getItem('reps-sessions-corrupt') ?? null;

  it('añade al final sin tocar los demás', async () => {
    seed(loaded);
    expect(await addSession(loaded, fresh)).toEqual([first, second, fresh]);
    expect(stored()).toEqual(texts(first, second, fresh));
    expect(corruptCopy()).toBeNull();
  });

  it('conserva el entreno que ha guardado otra ventana', async () => {
    const other = workout('2026-11-12T10:00:00.000Z', '90');
    seed([...loaded, other]);
    expect(await addSession(loaded, fresh)).toEqual([first, second, other, fresh]);
    expect(stored()).toEqual(texts(first, second, other, fresh));
  });

  it('no devuelve el entreno que se ha borrado en otra ventana', async () => {
    seed([second]);
    await addSession(loaded, fresh);
    expect(stored()).toEqual(texts(second, fresh));
  });

  it('no devuelve nada si en otra ventana se han borrado todos', async () => {
    seed([]);
    await addSession(loaded, fresh);
    expect(stored()).toEqual(texts(fresh));
  });

  it('conserva la corrección hecha en otra ventana', async () => {
    const corrected = workout(second.date, '70');
    seed([first, corrected]);
    await addSession(loaded, fresh);
    expect(stored()).toEqual(texts(first, corrected, fresh));
  });

  it('el mismo entreno guardado dos veces queda una sola', async () => {
    seed(loaded);
    await addSession(loaded, fresh);
    expect(await addSession(loaded, structuredClone(fresh))).toEqual([first, second, fresh]);
    expect(stored()).toEqual(texts(first, second, fresh));
  });

  it('dos entrenos de la misma fecha con otras series se quedan los dos', async () => {
    const twin = workout(fresh.date, '80');
    seed(loaded);
    await addSession(loaded, fresh);
    await addSession(loaded, twin);
    expect(stored()).toEqual(texts(first, second, fresh, twin));
  });

  it.each(['{roto', '{"a":1}'])('si la lista se ha dañado (%s) hace una copia y parte de los entrenos cargados', async (raw) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', raw);
    await addSession(loaded, fresh);
    expect(corruptCopy()).toBe(raw);
    expect(stored()).toEqual(texts(first, second, fresh));
  });

  it('si no hay sitio para la copia de una lista dañada no escribe nada', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', '{roto');
    failOn('reps-sessions-corrupt');
    await expect(addSession(loaded, fresh)).rejects.toThrow('QuotaExceededError');
    expect(localStorage.getItem('reps-sessions')).toBe('{roto');
  });

  it('hace una copia antes de dejar fuera lo que la app no reconoce', async () => {
    const unknown = { dayId: 'd1', date: '2026-11-03T10:00:00.000Z', exercises: {}, unit: 'stone' };
    seed([first, unknown, second]);
    const raw = localStorage.getItem('reps-sessions');
    await addSession(loaded, fresh);
    expect(corruptCopy()).toBe(raw);
    expect(stored()).toEqual(texts(first, second, fresh));
  });

  it('si ya no hay lista guardada parte de los entrenos cargados', async () => {
    localStorage.setItem('reps-version', '3');
    await addSession(loaded, fresh);
    expect(stored()).toEqual(texts(first, second, fresh));
  });

  it('si la migración no se pudo guardar parte de los entrenos cargados', async () => {
    localStorage.setItem('reps-version', '2');
    localStorage.setItem('reps-sessions', JSON.stringify([{ dayId: 'd1', date: first.date, exercises: first.exercises }]));
    await addSession(loaded, fresh);
    expect(stored()).toEqual(texts(first, second, fresh));
    expect(localStorage.getItem('reps-version')).toBe('2');
  });

  it('con datos de una versión más nueva no escribe', async () => {
    seed(loaded);
    localStorage.setItem('reps-version', '4');
    await expect(addSession(loaded, fresh)).rejects.toThrow(ReadOnlyError);
    expect(stored()).toEqual(texts(first, second));
  });

  it('sin espacio se queda como estaba', async () => {
    seed(loaded);
    failOn('reps-sessions');
    await expect(addSession(loaded, fresh)).rejects.toThrow('QuotaExceededError');
    expect(stored()).toEqual(texts(first, second));
  });

  it('antes de añadir recupera una escritura a medias', async () => {
    seed([]);
    localStorage.setItem('reps-journal', JSON.stringify({ 'reps-sessions': JSON.stringify(loaded) }));
    await addSession([], fresh);
    expect(stored()).toEqual(texts(first, second, fresh));
    expect(localStorage.getItem('reps-journal') ?? null).toBeNull();
  });
});
