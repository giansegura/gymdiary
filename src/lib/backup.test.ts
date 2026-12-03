import { describe, expect, it } from 'vitest';
import { backupFileName, createBackup, parseBackup, readBackupFile } from './backup.ts';
import { createPlanFile } from './planFile.ts';
import type { BackupOk } from './types.ts';

const plans = {
  activePlanId: 'p1',
  plans: [{
    id: 'p1',
    name: 'Full Body',
    days: [{ id: 'd1', label: 'Día 1', color: '#22c55e', exercises: [{ id: 'e1', name: 'Sentadilla', sets: 3, reps: '8' }] }],
  }],
};

const sessions = [{
  planId: 'p1',
  dayId: 'd1',
  date: '2026-10-01T10:00:00.000Z',
  exercises: { e1: { 1: { weight: '60', reps: '8', done: true } } },
  notes: {},
}];

const now = new Date(2026, 9, 9, 0, 30);

const toText = (overrides = {}) =>
  JSON.stringify({ ...createBackup(plans, sessions, now), ...overrides });

const withDay = (patch: Record<string, unknown>) => {
  const day = { ...plans.plans[0].days[0], ...patch };
  return toText({ plans: { ...plans, plans: [{ ...plans.plans[0], days: [day] }] } });
};

const withExercise = (patch: Record<string, unknown>) =>
  withDay({ exercises: [{ ...plans.plans[0].days[0].exercises[0], ...patch }] });

describe('createBackup', () => {
  it('envuelve planes y sesiones con app, version y fecha', () => {
    expect(createBackup(plans, sessions, now)).toEqual({
      app: 'gymdiary',
      version: 3,
      exportedAt: now.toISOString(),
      plans,
      sessions,
    });
  });
});

describe('backupFileName', () => {
  it('usa la fecha local', () => {
    expect(backupFileName(now)).toBe('gymdiary-2026-10-09.json');
  });
});

describe('parseBackup', () => {
  it('acepta una copia válida', () => {
    expect(parseBackup(toText())).toEqual({ ok: true, plans, sessions });
  });

  it('acepta ejercicios con notas y días con title', () => {
    expect(parseBackup(withExercise({ notes: 'Codos pegados', allowBW: true })).ok).toBe(true);
    expect(parseBackup(withDay({ title: 'Pierna' })).ok).toBe(true);
  });

  it('acepta sesiones con notas de texto', () => {
    const withNotes = [{ ...sessions[0], notes: { e1: 'Subir peso' } }];
    expect(parseBackup(toText({ sessions: withNotes })).ok).toBe(true);
  });

  it('acepta sesiones sin planId ni notes y las asigna al plan del día', () => {
    const twoPlans = { activePlanId: 'p1', plans: [plans.plans[0], { id: 'p2', name: 'Pierna', days: [{ ...plans.plans[0].days[0], id: 'd2' }] }] };
    const legacy = [{ dayId: 'd2', date: '2026-10-01T10:00:00.000Z', exercises: {} }];
    const result = parseBackup(toText({ plans: twoPlans, sessions: legacy }));
    expect(result.ok).toBe(true);
    expect((result as BackupOk).sessions).toEqual([{ ...legacy[0], planId: 'p2', notes: {} }]);
  });

  it('conserva los campos adicionales de las sesiones', () => {
    const extra = [{ ...sessions[0], duration: 3600 }];
    expect((parseBackup(toText({ sessions: extra })) as BackupOk).sessions).toEqual(extra);
  });

  it('ordena por fecha las sesiones de una copia de la versión actual', () => {
    const later = { ...sessions[0], date: '2026-10-05T10:00:00.000Z' };
    const result = parseBackup(toText({ sessions: [later, sessions[0]] })) as BackupOk;
    expect(result.sessions.map(s => s.date)).toEqual([sessions[0].date, later.date]);
  });

  it('acepta copias de la versión 1 y las migra', () => {
    const legacy = [
      { dayId: 'd1', date: '2026-10-02T10:00:00.000Z', exercises: {} },
      { dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: {} },
    ];
    const result = parseBackup(toText({ version: 1, sessions: legacy })) as BackupOk;
    expect(result.ok).toBe(true);
    expect(result.sessions.map(s => s.date)).toEqual([legacy[1].date, legacy[0].date]);
    expect(result.sessions.every(s => s.planId === 'p1' && s.notes)).toBe(true);
  });

  it('rechaza copias de una versión más nueva aunque su formato sea otro', () => {
    expect(parseBackup(toText({ version: 4 }))).toEqual({ ok: false, reason: 'newer' });
    expect(parseBackup(toText({ version: 4, plans: 'otro formato' }))).toEqual({ ok: false, reason: 'newer' });
  });

  it('reconoce un archivo de plan, sea de gymdiary o de la app anterior', () => {
    const planFile = createPlanFile(plans.plans[0], sessions, now);
    expect(parseBackup(JSON.stringify(planFile))).toEqual({ ok: false, reason: 'plan' });
    expect(parseBackup(JSON.stringify({ ...planFile, app: 'reps' }))).toEqual({ ok: false, reason: 'plan' });
  });

  it('acepta una copia con app gymdiary y otra con app reps', () => {
    expect(parseBackup(toText({ app: 'gymdiary' }))).toEqual({ ok: true, plans, sessions });
    expect(parseBackup(toText({ app: 'reps' }))).toEqual({ ok: true, plans, sessions });
  });

  it('usa el primer plan si activePlanId no existe', () => {
    const result = parseBackup(toText({ plans: { ...plans, activePlanId: 'nope' } })) as BackupOk;
    expect(result.ok).toBe(true);
    expect(result.plans.activePlanId).toBe('p1');
  });

  it.each([
    ['JSON inválido', 'no es json'],
    ['null', 'null'],
    ['un array', '[]'],
    ['otra app', toText({ app: 'otra' })],
    ['versión 0', toText({ version: 0 })],
    ['versión no entera', toText({ version: '2' })],
    ['sin planes', toText({ plans: { activePlanId: 'p1', plans: [] } })],
    ['sessions no array', toText({ sessions: {} })],
    ['plan sin days', toText({ plans: { activePlanId: 'p1', plans: [{ id: 'p1', name: 'X' }] } })],
    ['plan sin nombre', toText({ plans: { activePlanId: 'p1', plans: [{ id: 'p1', days: [] }] } })],
    ['día sin exercises', toText({ plans: { activePlanId: 'p1', plans: [{ id: 'p1', name: 'X', days: [{ id: 'd1', label: 'D' }] }] } })],
    ['ejercicio sin id', toText({ plans: { activePlanId: 'p1', plans: [{ id: 'p1', name: 'X', days: [{ id: 'd1', label: 'D', exercises: [{ name: 'S' }] }] }] } })],
    ['sesión sin dayId', toText({ sessions: [{ date: 'x', exercises: {} }] })],
    ['sesión con exercises no objeto', toText({ sessions: [{ dayId: 'd1', date: 'x', exercises: null }] })],
    ['sesión null', toText({ sessions: [null] })],
    ['nombre de ejercicio no texto', withExercise({ name: {} })],
    ['reps no texto', withExercise({ reps: {} })],
    ['sets no entero', withExercise({ sets: 'tres' })],
    ['sets desmesurado', withExercise({ sets: 1e9 })],
    ['sets cero', withExercise({ sets: 0 })],
    ['notas de ejercicio no texto', withExercise({ notes: 5 })],
    ['etiqueta de día no texto', withDay({ label: {} })],
    ['color de día no texto', withDay({ color: 5 })],
    ['notas de sesión no objeto', toText({ sessions: [{ ...sessions[0], notes: 'x' }] })],
    ['nota de sesión no texto', toText({ sessions: [{ ...sessions[0], notes: { e1: {} } }] })],
    ['unidad de sesión desconocida', toText({ sessions: [{ ...sessions[0], unit: 'st' }] })],
    ['unidad de sesión desconocida en una copia antigua', toText({ version: 2, sessions: [{ ...sessions[0], unit: 'st' }] })],
    ['nombres de sesión no objeto', toText({ sessions: [{ ...sessions[0], names: 'x' }] })],
    ['nombre de sesión no texto', toText({ sessions: [{ ...sessions[0], names: { e1: 5 } }] })],
  ])('rechaza %s', (_label, text) => {
    expect(parseBackup(text)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('copias de la app anterior, con "app": "reps"', () => {
  const legacyPlans = {
    activePlanId: 'p1',
    plans: [{
      id: 'p1',
      name: 'Torso / Pierna',
      days: [{ id: 'd1', label: 'Día A', color: '#22c55e', exercises: [{ id: 'e1', name: 'Sentadilla', sets: 3, reps: '8' }] }],
    }],
  };
  const legacyText = (version: number, rest: Record<string, unknown>) =>
    JSON.stringify({ app: 'reps', version, exportedAt: '2026-09-01T10:00:00.000Z', plans: legacyPlans, ...rest });
  const set = (weight: string) => ({ e1: { 1: { weight, reps: '8', done: true } } });

  it('la versión 1 se importa y se migra', () => {
    const result = parseBackup(legacyText(1, { sessions: [{ dayId: 'd1', date: '2026-08-01T10:00:00.000Z', exercises: set('60') }] }));
    expect(result).toEqual({
      ok: true,
      plans: legacyPlans,
      sessions: [{
        planId: 'p1',
        dayId: 'd1',
        date: '2026-08-01T10:00:00.000Z',
        exercises: set('60'),
        notes: {},
        unit: 'kg',
        names: { e1: 'Sentadilla' },
      }],
    });
  });

  it('la versión 2 se importa con los pesos en kg y la preferencia de unidad', () => {
    const result = parseBackup(legacyText(2, {
      unit: 'lb',
      sessions: [{ planId: 'p1', dayId: 'd1', date: '2026-08-01T10:00:00.000Z', exercises: set('62.5'), notes: {} }],
    }));
    expect(result).toEqual({
      ok: true,
      plans: legacyPlans,
      sessions: [{
        planId: 'p1',
        dayId: 'd1',
        date: '2026-08-01T10:00:00.000Z',
        exercises: set('62.5'),
        notes: {},
        unit: 'kg',
        names: { e1: 'Sentadilla' },
      }],
      unit: 'lb',
    });
  });

  it('la versión 3 se importa tal cual, con las unidades de cada entreno', () => {
    const sessions = [
      { planId: 'p1', dayId: 'd1', date: '2026-08-01T10:00:00.000Z', exercises: set('60'), notes: {}, unit: 'kg', names: { e1: 'Sentadilla' } },
      { planId: 'p1', dayId: 'd1', date: '2026-08-08T10:00:00.000Z', exercises: set('135'), notes: {}, unit: 'lb', names: { e1: 'Sentadilla' } },
    ];
    expect(parseBackup(legacyText(3, { unit: 'lb', sessions }))).toEqual({ ok: true, plans: legacyPlans, sessions, unit: 'lb' });
  });
});

describe('readBackupFile', () => {
  it('lee y valida el archivo', async () => {
    const file = new File([toText()], 'reps.json');
    expect(await readBackupFile(file)).toEqual({ ok: true, plans, sessions });
  });

  it('devuelve ok:false si no se puede leer', async () => {
    const file = { text: () => Promise.reject(new Error('NotReadableError')) };
    expect(await readBackupFile(file)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('unidad en la copia', () => {
  it('sale solo si hay una preferencia guardada', () => {
    expect(createBackup(plans, sessions, now)).not.toHaveProperty('unit');
    expect(createBackup(plans, sessions, now, null)).not.toHaveProperty('unit');
    expect(createBackup(plans, sessions, now, 'lb')).toMatchObject({ version: 3, unit: 'lb' });
  });

  it('vuelve al leerla', () => {
    expect(parseBackup(toText({ unit: 'lb' }))).toEqual({ ok: true, plans, sessions, unit: 'lb' });
    expect(parseBackup(toText({ unit: 'kg' }))).toEqual({ ok: true, plans, sessions, unit: 'kg' });
  });

  it('una unidad no válida o ausente se ignora', () => {
    expect(parseBackup(toText({ unit: 'st' }))).toEqual({ ok: true, plans, sessions });
    expect(parseBackup(toText({ unit: 3 }))).toEqual({ ok: true, plans, sessions });
    expect(parseBackup(toText())).toEqual({ ok: true, plans, sessions });
  });
});

describe('copias de cada versión', () => {
  const heavy = [{ ...sessions[0], exercises: { e1: { 1: { weight: '63.5029318', reps: '8', done: true } } } }];
  const marked = { unit: 'kg', names: { e1: 'Sentadilla' } };

  it('la versión 1 llega marcada en kg y con los nombres', () => {
    const { notes, planId, ...legacy } = sessions[0];
    const result = parseBackup(toText({ version: 1, sessions: [legacy] }));
    expect(result).toEqual({ ok: true, plans, sessions: [{ ...legacy, planId, notes, ...marked }] });
  });

  it('en la versión 2 los pesos siguen en kg aunque la preferencia sea lb', () => {
    const result = parseBackup(toText({ version: 2, sessions: heavy, unit: 'lb' }));
    expect(result).toEqual({ ok: true, plans, sessions: [{ ...heavy[0], ...marked }], unit: 'lb' });
  });

  it('la versión 3 conserva la unidad y los nombres de cada entreno', () => {
    const v3 = [
      { ...sessions[0], unit: 'kg' as const, names: { e1: 'Sentadilla' } },
      {
        ...sessions[0],
        date: '2026-10-08T10:00:00.000Z',
        exercises: { e1: { 1: { weight: '140', reps: '8', done: true } } },
        unit: 'lb' as const,
        names: { e1: 'Nombre de entonces' },
      },
    ];
    const text = JSON.stringify(createBackup(plans, v3, now, 'kg'));
    expect(parseBackup(text)).toEqual({ ok: true, plans, sessions: v3, unit: 'kg' });
  });

  it('la versión 4 pide actualizar', () => {
    expect(parseBackup(toText({ version: 4, unit: 'lb' }))).toEqual({ ok: false, reason: 'newer' });
  });
});
