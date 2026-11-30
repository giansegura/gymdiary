import { describe, expect, it } from 'vitest';
import { messages } from '../i18n/messages.ts';
import { countDone, formatElapsed, isLongWorkout, nextGroupIndex, pendingStep, positionText, setTotals, startTime } from './workout.ts';

const ex = (id: string, sets = 2) => ({ id, name: id, sets, reps: '8' });

const done = (...sets: number[]) => Object.fromEntries(sets.map(n => [n, { weight: '10', reps: '8', done: true }]));

describe('formatElapsed', () => {
  it.each([[0, '00:00'], [65, '01:05'], [3661, '1:01:01']])('%i s → %s', (seconds, text) => {
    expect(formatElapsed(seconds)).toBe(text);
  });
});

describe('startTime', () => {
  const now = Date.UTC(2026, 10, 29, 12);

  it('respeta un inicio válido', () => {
    expect(startTime(now - 3_600_000, now)).toBe(now - 3_600_000);
    expect(startTime(now, now)).toBe(now);
  });

  it.each([
    ['falta', undefined],
    ['es nulo', null],
    ['es un texto', '1795600800000'],
    ['no es un número', NaN],
    ['es cero', 0],
    ['es negativo', -5],
    ['es infinito', -Infinity],
    ['está en el futuro', now + 1],
    ['es enorme', 1e20],
  ])('si %s vale ahora', (_, value) => {
    expect(startTime(value, now)).toBe(now);
  });
});

describe('isLongWorkout', () => {
  it('es largo solo si pasa de 6 horas', () => {
    expect(isLongWorkout(6 * 3600)).toBe(false);
    expect(isLongWorkout(6 * 3600 + 1)).toBe(true);
  });
});

describe('countDone', () => {
  it('cuenta solo las series del plan marcadas como hechas', () => {
    const workout = { a: { 1: { done: true }, 2: { done: false }, 3: { done: true } } };
    expect(countDone(workout, ex('a', 2))).toBe(1);
    expect(countDone({}, ex('a'))).toBe(0);
  });
});

describe('setTotals', () => {
  const exercises = [
    { id: 'a', name: 'A', sets: 3, reps: '8' },
    { id: 'b', name: 'B', sets: 2, reps: '8' },
  ];

  it('suma las series hechas y las del plan', () => {
    const workout = { a: { 1: { done: true }, 2: { done: false }, 3: { done: true } }, b: { 1: { done: true } } };
    expect(setTotals(exercises, workout)).toEqual({ completed: 3, total: 5 });
  });

  it('sin nada apuntado ni ejercicios', () => {
    expect(setTotals(exercises, {})).toEqual({ completed: 0, total: 5 });
    expect(setTotals([], {})).toEqual({ completed: 0, total: 0 });
  });

  it('no cuenta series que el plan ya no tiene', () => {
    expect(setTotals(exercises, { b: { 3: { done: true } } })).toEqual({ completed: 0, total: 5 });
  });
});

describe('pendingStep', () => {
  const pair = { superset: true, exercises: [ex('a'), ex('b')] };

  it('es la primera serie sin hacer siguiendo el orden de rondas', () => {
    const step = pendingStep(pair, { a: done(1) });
    expect([step!.exercise.id, step!.set]).toEqual(['b', 1]);
  });

  it('no hay ninguna cuando el grupo está completo', () => {
    expect(pendingStep(pair, { a: done(1, 2), b: done(1, 2) })).toBeNull();
  });
});

describe('nextGroupIndex', () => {
  const groups = [
    { superset: false, exercises: [ex('a')] },
    { superset: false, exercises: [ex('b')] },
    { superset: false, exercises: [ex('c')] },
  ];

  it('busca hacia delante el siguiente grupo con series por hacer', () => {
    expect(nextGroupIndex(groups, { b: done(1, 2) }, 0)).toBe(2);
  });

  it('da la vuelta si lo pendiente quedó atrás', () => {
    expect(nextGroupIndex(groups, { b: done(1, 2), c: done(1, 2) }, 1)).toBe(0);
  });

  it('devuelve el mismo grupo si es el único con series por hacer', () => {
    expect(nextGroupIndex(groups, { b: done(1, 2), c: done(1, 2) }, 0)).toBe(0);
  });

  it('no hay siguiente cuando todo está hecho', () => {
    expect(nextGroupIndex(groups, { a: done(1, 2), b: done(1, 2), c: done(1, 2) }, 0)).toBeNull();
  });
});

describe('positionText', () => {
  const groups = [
    { superset: false, exercises: [ex('a')] },
    { superset: true, exercises: [ex('b'), ex('c')] },
    { superset: true, exercises: [ex('d'), ex('e'), ex('f')] },
  ];

  it('un ejercicio solo dice su número', () => {
    expect(positionText(groups, 0)).toBe('1 de 6');
  });

  it('una pareja dice los dos', () => {
    expect(positionText(groups, 1)).toBe('2 y 3 de 6');
  });

  it('un grupo de tres o más dice del primero al último', () => {
    expect(positionText(groups, 2)).toBe('4 a 6 de 6');
  });
});

describe('positionText en inglés', () => {
  const groups = [
    { superset: false, exercises: [ex('a')] },
    { superset: true, exercises: [ex('b'), ex('c')] },
    { superset: true, exercises: [ex('d'), ex('e'), ex('f')] },
  ];

  it('dice «of», «and» y el rango con guion', () => {
    expect(positionText(groups, 0, messages.en)).toBe('1 of 6');
    expect(positionText(groups, 1, messages.en)).toBe('2 and 3 of 6');
    expect(positionText(groups, 2, messages.en)).toBe('4–6 of 6');
  });
});
