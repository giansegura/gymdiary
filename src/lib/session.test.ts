import { describe, expect, it } from 'vitest';
import {
  appendSession,
  countSessions,
  exerciseNames,
  latestExerciseEntry,
  latestSession,
  setsInKg,
  workoutInKg,
  workoutInUnit,
} from './session.ts';
import type { Notes, Session, SetEntry, Workout } from './types.ts';

const s = (planId: string, dayId: string, date: string): Session => ({ planId, dayId, date, exercises: {}, notes: {} });

const history = [
  s('p1', 'd1', '2026-10-03T10:00:00.000Z'),
  s('p1', 'd1', '2026-10-05T10:00:00.000Z'),
  s('p1', 'd1', '2026-10-04T10:00:00.000Z'),
  s('p2', 'd1', '2026-10-09T10:00:00.000Z'),
  s('p1', 'd2', '2026-10-08T10:00:00.000Z'),
];

describe('appendSession', () => {
  it('añade al final sin tocar el array original', () => {
    const session = s('p1', 'd1', '2026-10-10T10:00:00.000Z');
    const next = appendSession(history, session);
    expect(next).toHaveLength(history.length + 1);
    expect(next.at(-1)).toBe(session);
    expect(history).toHaveLength(5);
  });
});

describe('latestSession', () => {
  it('devuelve el más reciente de ese plan y día aunque no sea el último del array', () => {
    expect(latestSession(history, 'p1', 'd1')!.date).toBe('2026-10-05T10:00:00.000Z');
  });

  it('devuelve undefined si no hay entrenos de ese día', () => {
    expect(latestSession(history, 'p1', 'd9')).toBeUndefined();
    expect(latestSession([], 'p1', 'd1')).toBeUndefined();
  });
});

describe('countSessions', () => {
  it('cuenta por plan, por día o por ambos', () => {
    expect(countSessions(history, { planId: 'p1' })).toBe(4);
    expect(countSessions(history, { dayId: 'd1' })).toBe(4);
    expect(countSessions(history, { planId: 'p1', dayId: 'd1' })).toBe(3);
    expect(countSessions(history, { planId: 'p3' })).toBe(0);
  });
});

describe('latestExerciseEntry', () => {
  const withSets = (
    planId: string,
    dayId: string,
    date: string,
    exercises: Workout,
    notes: Notes = {},
  ): Session => ({ planId, dayId, date, exercises, notes });
  const set = (weight: string, reps: string): SetEntry => ({ weight, reps, done: true });

  const log = [
    withSets('p1', 'd1', '2026-10-01T10:00:00.000Z', { e1: { 1: set('60', '8') } }, { e1: 'lento' }),
    withSets('p1', 'd2', '2026-10-05T10:00:00.000Z', { e1: { 1: set('65', '8') } }),
    withSets('p1', 'd1', '2026-10-07T10:00:00.000Z', { e1: { 1: { weight: '', reps: '', done: false } }, e2: { 1: set('20', '10') } }),
    withSets('p2', 'd1', '2026-10-09T10:00:00.000Z', { e1: { 1: set('99', '8') } }),
  ];

  it('busca el ejercicio en cualquier día del plan', () => {
    const entry = latestExerciseEntry(log, 'p1', 'e1');
    expect(entry!.date).toBe('2026-10-05T10:00:00.000Z');
    expect(entry!.sets[1].weight).toBe('65');
  });

  it('trae la nota de ese entreno', () => {
    expect(latestExerciseEntry(log.slice(0, 1), 'p1', 'e1')!.note).toBe('lento');
  });

  it('salta los entrenos donde el ejercicio quedó vacío', () => {
    expect(latestExerciseEntry(log, 'p1', 'e2')!.sets[1].weight).toBe('20');
    expect(latestExerciseEntry([log[2]], 'p1', 'e1')).toBeNull();
  });

  it('puede pedir solo entrenos donde el ejercicio se hizo de verdad', () => {
    const skipped = withSets('p1', 'd1', '2026-10-10T10:00:00.000Z', { e1: { 1: { weight: '65', reps: '8', done: false } } });
    expect(latestExerciseEntry([...log, skipped], 'p1', 'e1')!.date).toBe(skipped.date);
    expect(latestExerciseEntry([...log, skipped], 'p1', 'e1', { onlyDone: true })!.date).toBe('2026-10-05T10:00:00.000Z');
  });

  it('devuelve null si nunca se ha hecho', () => {
    expect(latestExerciseEntry(log, 'p1', 'zz')).toBeNull();
    expect(latestExerciseEntry([], 'p1', 'e1')).toBeNull();
  });
});

describe('pesos según la unidad del entreno', () => {
  const workout: Workout = {
    e1: { 1: { weight: '140', reps: '8', done: true }, 2: { weight: 'PC', reps: '6', done: false }, 3: { reps: '5' } },
    e2: { 1: { weight: '', reps: '', done: false } },
  };
  const inKg: Workout = {
    e1: { 1: { weight: '63.5029318', reps: '8', done: true }, 2: { weight: 'PC', reps: '6', done: false }, 3: { reps: '5' } },
    e2: { 1: { weight: '', reps: '', done: false } },
  };
  const lbSession: Session = { planId: 'p1', dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: workout, unit: 'lb' };

  it('en kg devuelve el mismo objeto', () => {
    expect(setsInKg({ ...lbSession, unit: 'kg' }, 'e1')).toBe(workout.e1);
    expect(setsInKg({ ...lbSession, unit: undefined }, 'e1')).toBe(workout.e1);
    expect(workoutInKg(workout, 'kg')).toBe(workout);
    expect(workoutInUnit(workout, 'kg')).toBe(workout);
  });

  it('en lb convierte los pesos y conserva peso corporal, hechas y repeticiones', () => {
    expect(setsInKg(lbSession, 'e1')).toStrictEqual(inKg.e1);
    expect(workoutInKg(workout, 'lb')).toStrictEqual(inKg);
    expect(workoutInUnit(inKg, 'lb')).toStrictEqual(workout);
  });

  it('no modifica la entrada', () => {
    const copy = structuredClone(workout);
    workoutInKg(workout, 'lb');
    setsInKg(lbSession, 'e1');
    expect(workout).toEqual(copy);
  });

  it('conserva los campos adicionales de las series', () => {
    const extra = { e1: { 1: { weight: '140', rpe: 8 } } } as unknown as Workout;
    expect(workoutInKg(extra, 'lb')).toEqual({ e1: { 1: { weight: '63.5029318', rpe: 8 } } });
  });

  it.each([null, undefined, 'roto', 5])('aguanta un entreno, un ejercicio o una serie que es %j', (broken) => {
    const bad = broken as unknown as never;
    expect(workoutInKg(bad, 'lb')).toBe(bad);
    expect(workoutInUnit(bad, 'lb')).toBe(bad);
    expect(workoutInKg({ e1: bad }, 'lb')).toEqual({ e1: broken });
    expect(workoutInKg({ e1: { 1: bad } }, 'lb')).toEqual({ e1: { 1: broken } });
    expect(setsInKg({ ...lbSession, exercises: { e1: bad } }, 'e1')).toBe(bad);
  });

  it('un ejercicio que no está en el entreno no existe', () => {
    expect(setsInKg(lbSession, 'zz')).toBeUndefined();
  });

  it('latestExerciseEntry da en kg lo guardado en lb', () => {
    expect(latestExerciseEntry([lbSession], 'p1', 'e1')!.sets).toEqual(inKg.e1);
  });
});

describe('exerciseNames', () => {
  const exercises = [
    { id: 'e1', name: 'Curl' },
    { id: 'e2', name: ' ' },
    { id: 'e1', name: 'Otro curl' },
    { id: 'e3', name: 'Remo' },
  ];

  it('apunta el primer nombre de cada ejercicio del entreno', () => {
    expect(exerciseNames(exercises, { e1: {}, e3: {} })).toEqual({ e1: 'Curl', e3: 'Remo' });
  });

  it('salta los nombres en blanco y los ejercicios que no encuentra', () => {
    expect(exerciseNames(exercises, { e2: {}, zz: {} })).toEqual({});
  });
});
