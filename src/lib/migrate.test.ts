import { describe, expect, it } from 'vitest';
import type { PlansState, Session } from './types.ts';
import { defaultPlans } from '../data/plan.ts';
import { CURRENT_VERSION, NewerVersionError, migrate } from './migrate.ts';

const plans = {
  activePlanId: 'p2',
  plans: [
    { id: 'p1', name: 'A', days: [{ id: 'd1', label: 'Día 1', color: '#000000', exercises: [] }] },
    { id: 'p2', name: 'B', days: [{ id: 'd2', label: 'Día 2', color: '#000000', exercises: [] }] },
  ],
};

const legacy = (patch: Partial<Session>): Session => ({ dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: {}, ...patch });

describe('migrate', () => {
  it('la versión actual es la 3', () => {
    expect(CURRENT_VERSION).toBe(3);
  });

  it('1→2 asigna el plan del día, el plan activo o conserva el que tenga', () => {
    const sessions = [legacy({}), legacy({ dayId: 'huérfano' }), legacy({ planId: 'p9' })];
    expect(migrate({ plans, sessions }, 1).sessions.map(s => s.planId)).toEqual(['p1', 'p2', 'p9']);
  });

  it('1→2 rellena notes vacías y conserva las existentes', () => {
    const sessions = [legacy({}), legacy({ notes: { e1: 'codos' } })];
    expect(migrate({ plans, sessions }, 1).sessions.map(s => s.notes)).toEqual([{}, { e1: 'codos' }]);
  });

  it('1→2 conserva todos los entrenos del mismo día y los ordena por fecha', () => {
    const sessions = [
      legacy({ date: '2026-10-03T10:00:00.000Z' }),
      legacy({ date: '2026-10-01T10:00:00.000Z' }),
      legacy({ date: '2026-10-02T10:00:00.000Z' }),
    ];
    expect(migrate({ plans, sessions }, 1).sessions.map(s => s.date)).toEqual([
      '2026-10-01T10:00:00.000Z',
      '2026-10-02T10:00:00.000Z',
      '2026-10-03T10:00:00.000Z',
    ]);
  });

  it('1→2 sin planes busca en los planes por defecto y no los devuelve', () => {
    const result = migrate({ plans: null, sessions: [legacy({ dayId: 'day2' })] }, 1);
    expect(result.plans).toBeNull();
    expect(result.sessions[0].planId).toBe('plan1');
  });

  it('1→2 no modifica la entrada', () => {
    const sessions = [legacy({ date: '2026-10-03T10:00:00.000Z' }), legacy({})];
    const copy = structuredClone(sessions);
    migrate({ plans, sessions }, 1);
    expect(sessions).toEqual(copy);
  });

  it('aplicar 1→2 sobre datos ya migrados no cambia nada', () => {
    const once = migrate({ plans, sessions: [legacy({}), legacy({ dayId: 'd2' })] }, 1);
    expect(migrate(once, 1)).toEqual(once);
  });

  it('devuelve los mismos datos si ya están en la versión actual', () => {
    const data = { plans, sessions: [legacy({ planId: 'p1', notes: {} })] };
    expect(migrate(data, 3)).toBe(data);
  });

  it('lanza con versiones más nuevas', () => {
    expect(() => migrate({ plans, sessions: [] }, 4)).toThrow(NewerVersionError);
  });
});

describe('migrate 2→3', () => {
  const exercise = (id: string, name: string) => ({ id, name, sets: 3, reps: '8' });

  const named: PlansState = {
    activePlanId: 'p1',
    plans: [
      {
        id: 'p1',
        name: 'A',
        days: [{ id: 'd1', label: 'Día 1', color: '#000000', exercises: [exercise('shared', 'Remo en A'), exercise('blank', '  ')] }],
      },
      {
        id: 'p2',
        name: 'B',
        days: [{ id: 'd2', label: 'Día 2', color: '#000000', exercises: [exercise('shared', 'Remo en B'), exercise('other', 'Curl')] }],
      },
    ],
  };

  const stored = (patch: Partial<Session> = {}): Session => ({
    planId: 'p1',
    dayId: 'd1',
    date: '2026-10-01T10:00:00.000Z',
    exercises: { shared: { 1: { weight: '67,5', reps: '8', done: true }, 2: { weight: 'PC', reps: '6', done: false } } },
    notes: { shared: 'codos' },
    ...patch,
  });

  const only = (session: Session, plans: PlansState | null = named, from = 2, fallback?: PlansState) =>
    migrate({ plans, sessions: [session] }, from, fallback).sessions[0];

  it('marca cada entreno como kg y no toca pesos, notas ni campos adicionales', () => {
    const session = { ...stored(), duration: 3300 };
    expect(only(session)).toEqual({ ...session, unit: 'kg', names: { shared: 'Remo en A' } });
  });

  it('toma el nombre del plan del entreno cuando el id está en dos planes', () => {
    expect(only(stored()).names).toEqual({ shared: 'Remo en A' });
    expect(only(stored({ planId: 'p2' })).names).toEqual({ shared: 'Remo en B' });
  });

  it('busca en otros planes, y deja sin nombre lo borrado y lo que está en blanco', () => {
    const session = stored({ exercises: { other: {}, gone: {}, blank: {}, shared: {} } });
    expect(only(session).names).toEqual({ other: 'Curl', shared: 'Remo en A' });
  });

  it.each([
    ['es', 'Sentadilla'],
    ['en', 'Squat'],
  ] as const)('sin planes guardados toma los nombres del plan de ejemplo en %s', (lang, name) => {
    const session = stored({ planId: 'plan1', dayId: 'day1', exercises: { squat: {} } });
    const result = migrate({ plans: null, sessions: [session] }, 2, defaultPlans(lang));
    expect(result.plans).toBeNull();
    expect(result.sessions[0].names).toEqual({ squat: name });
  });

  it('sin plan de repuesto usa el de ejemplo en español', () => {
    const session = stored({ planId: 'plan1', exercises: { squat: {} } });
    expect(only(session, null).names).toEqual({ squat: 'Sentadilla' });
  });

  it('no usa el plan de repuesto si hay planes guardados', () => {
    const session = stored({ planId: 'plan1', exercises: { squat: {} } });
    expect(only(session, named, 2, defaultPlans('en')).names).toEqual({});
  });

  it('devuelve los planes sin tocar', () => {
    expect(migrate({ plans: named, sessions: [stored()] }, 2).plans).toBe(named);
  });

  it('no modifica la entrada', () => {
    const data = { plans: structuredClone(named), sessions: [stored()] };
    const copy = structuredClone(data);
    migrate(data, 2);
    expect(data).toEqual(copy);
  });

  it('1→2→3 conserva los pesos con coma y el peso corporal', () => {
    const { planId, notes, ...legacySession } = stored();
    const migrated = only(legacySession, named, 1);
    expect(migrated).toMatchObject({ planId: 'p1', notes: {}, unit: 'kg', names: { shared: 'Remo en A' } });
    expect(migrated.exercises).toEqual(legacySession.exercises);
    expect([planId, notes]).toEqual(['p1', { shared: 'codos' }]);
  });

  it.each([1, 2])('desde la versión %i no cambia un entreno que ya está en lb y con nombres', (from) => {
    const session = stored({
      exercises: { shared: { 1: { weight: '140', reps: '8', done: true } } },
      unit: 'lb',
      names: { shared: 'Remo antiguo' },
    });
    expect(only(session, named, from)).toEqual(session);
  });

  it('conserva los nombres que ya había y añade los que faltan', () => {
    const session = stored({ exercises: { shared: {}, other: {} }, names: { shared: 'Remo antiguo' } });
    expect(only(session).names).toEqual({ shared: 'Remo antiguo', other: 'Curl' });
  });

  it('aplicarla dos veces no cambia nada', () => {
    const once = migrate({ plans: named, sessions: [stored()] }, 2);
    expect(migrate(once, 2)).toEqual(once);
    expect(migrate(once, 1)).toEqual(once);
  });

  it('lanza con la versión 4', () => {
    expect(() => migrate({ plans: named, sessions: [] }, 4)).toThrow(NewerVersionError);
  });
});
