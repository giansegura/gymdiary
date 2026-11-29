import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ReadOnlyError,
  clearWIP,
  collectRawData,
  dismissInstallHint,
  isInstallHintDismissed,
  loadData,
  loadPlans,
  loadSessions,
  loadUnit,
  loadWIP,
  readVersion,
  recoverJournal,
  requestPersistence,
  saveAllData,
  saveLang,
  savePlans,
  saveSessions,
  saveUnit,
  saveWIP,
  writeAll,
} from './storage.ts';
import { defaultPlans } from '../data/plan.ts';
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
    dismissInstallHint();
    expect(localStorage.length).toBe(1);
  });

  it('clearWIP no borra en solo lectura', () => {
    localStorage.setItem('reps-version', '4');
    localStorage.setItem('reps-wip', 'x');
    clearWIP();
    expect(localStorage.getItem('reps-wip')).toBe('x');
  });

  it('se bloquea si la versión sube después de cargar', async () => {
    localStorage.setItem('reps-version', '3');
    await savePlans(plans);
    localStorage.setItem('reps-version', '4');
    await expect(savePlans({ ...plans, activePlanId: 'otro' })).rejects.toThrow(ReadOnlyError);
    expect(JSON.parse(localStorage.getItem('reps-plans')!)).toEqual(plans);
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
