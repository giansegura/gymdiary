import { describe, expect, it } from 'vitest';
import { baselineOf, markSet, missingFields, settleWeights, unmarkSet, type Logged } from './logSet.ts';
import type { SetEntry, Workout } from './types.ts';
import { toStoredWeight, type Unit } from './units.ts';

const squat = { id: 'e1', sets: 3 };

const set = (weight = '', reps = '', done = false): SetEntry => ({ weight, reps, done });

const table = (...sets: SetEntry[]): Record<number, SetEntry> => Object.fromEntries(sets.map((s, i) => [i + 1, s]));

const filled = (...sets: SetEntry[]): Logged => {
  const workout: Workout = { e1: table(...sets) };
  return { workout, baseline: baselineOf(workout) };
};

const firstTime = (count = 3): Logged => filled(...Array.from({ length: count }, () => set()));

const type = (logged: Logged, n: number, patch: SetEntry): Logged => ({
  ...logged,
  workout: { ...logged.workout, e1: { ...logged.workout.e1, [n]: { ...logged.workout.e1[n], ...patch } } },
});

const mark = (logged: Logged, n: number, unit: Unit = 'kg') => markSet(logged, squat, n, unit);

const weights = (logged: Logged) => Object.values(logged.workout.e1).map(s => s.weight);

const sets = (logged: Logged) => Object.values(logged.workout.e1).map(s => `${s.weight}×${s.reps}${s.done ? '✓' : ''}`);

describe('missingFields', () => {
  it.each([
    [set(), ['weight', 'reps']],
    [set('60'), ['reps']],
    [set('', '8'), ['weight']],
    [set('abc', '8'), ['weight']],
    [set('60', '0'), ['reps']],
    [set('60', '8'), []],
    [set('0', '8'), []],
    [set('PC', '8'), []],
    [set('60,5', '8'), []],
    [undefined, ['weight', 'reps']],
  ])('a %j le falta %j', (entry, fields) => {
    expect(missingFields(entry, false)).toEqual(fields);
  });

  it('sin peso no falta nada si así se hizo la última vez, pero las repeticiones sí', () => {
    expect(missingFields(set('', '8'), true)).toEqual([]);
    expect(missingFields(set(), true)).toEqual(['reps']);
  });
});

describe('b) una serie sin dato copia la anterior al marcarla', () => {
  it('copia peso y repeticiones solo a la siguiente', () => {
    const logged = mark(type(firstTime(), 1, { weight: '60', reps: '8' }), 1);
    expect(sets(logged)).toEqual(['60×8✓', '60×8', '×']);
    expect(logged.baseline.e1).toEqual({ 1: { weight: '60' }, 2: { weight: '60' } });
  });

  it('la cadena sigue marcando', () => {
    const first = mark(type(firstTime(), 1, { weight: '60', reps: '8' }), 1);
    expect(sets(mark(mark(first, 2), 3))).toEqual(['60×8✓', '60×8✓', '60×8✓']);
  });

  it.each([
    ['con peso escrito', { weight: '70' }],
    ['con repeticiones escritas', { reps: '5' }],
  ])('no pisa la siguiente %s', (_, patch) => {
    const logged = mark(type(type(firstTime(), 1, { weight: '60', reps: '8' }), 2, patch), 1);
    expect(logged.workout.e1[2]).toEqual({ ...set(), ...patch });
  });

  it('no copia en una serie ya hecha ni más allá de las del plan', () => {
    const done = filled(set('60', '8'), set('', '', true), set());
    expect(mark(done, 1).workout.e1[2]).toEqual(set('', '', true));
    const last = mark(filled(set(), set(), set('60', '8')), 3);
    expect(Object.keys(last.workout.e1)).toEqual(['1', '2', '3']);
  });

  it('crea la siguiente si el entreno a medias no la traía', () => {
    const logged = mark(filled(set('60', '8')), 1);
    expect(logged.workout.e1[2]).toEqual(set('60', '8'));
  });

  it('una serie sin peso de la última vez se copia sin peso', () => {
    const logged = mark(filled(set('', '12'), set(), set()), 1);
    expect(logged.workout.e1[2]).toEqual(set('', '12'));
    expect(logged.baseline.e1[2]).toEqual({ weight: '' });
  });

  it('con peso corporal copia PC', () => {
    const logged = mark(type(firstTime(), 1, { weight: 'PC', reps: '10' }), 1);
    expect(logged.workout.e1[2]).toEqual(set('PC', '10'));
  });

  it('no toca los otros ejercicios', () => {
    const logged = { workout: { e1: table(set('60', '8'), set()), e2: table(set()) }, baseline: {} };
    expect(mark(logged, 1).workout.e2).toBe(logged.workout.e2);
  });
});

describe('c) el peso nuevo pasa a las pendientes que tenían el anterior', () => {
  const lastTime = () => filled(set('60', '8'), set('60', '8'), set('60', '8'));

  it('al marcar con otro peso cambian solas', () => {
    const logged = mark(type(lastTime(), 1, { weight: '62.5' }), 1);
    expect(sets(logged)).toEqual(['62.5×8✓', '62.5×8', '62.5×8']);
    expect(logged.baseline.e1).toEqual({ 1: { weight: '62.5' }, 2: { weight: '62.5' }, 3: { weight: '62.5' } });
  });

  it('las repeticiones no pasan', () => {
    const logged = mark(type(lastTime(), 1, { reps: '7' }), 1);
    expect(sets(logged)).toEqual(['60×7✓', '60×8', '60×8']);
  });

  it('no cambia las que tenían otro peso, ni las hechas', () => {
    const start = filled(set('60', '8'), set('55', '8'), set('60', '8', true), set('60', '6'));
    const logged = mark(type(start, 1, { weight: '65' }), 1);
    expect(weights(logged)).toEqual(['65', '55', '60', '65']);
  });

  it('cambia también las pendientes de antes', () => {
    const logged = mark(type(lastTime(), 3, { weight: '65' }), 3);
    expect(weights(logged)).toEqual(['65', '65', '65']);
  });

  it('no cambia una pendiente en la que ya se escribió otro peso', () => {
    const logged = mark(type(type(lastTime(), 2, { weight: '70' }), 1, { weight: '65' }), 1);
    expect(weights(logged)).toEqual(['65', '70', '65']);
  });

  it('la primera vez no arrastra: no hay anterior', () => {
    const start = type(type(firstTime(), 1, { weight: '60', reps: '8' }), 3, { weight: '60' });
    const typed = { ...start, baseline: {} };
    expect(weights(mark(typed, 1))).toEqual(['60', '60', '60']);
    expect(weights(mark(type(typed, 1, { weight: '65' }), 1))).toEqual(['65', '65', '60']);
  });

  it('el anterior es el último con el que se marcó', () => {
    const first = mark(type(lastTime(), 1, { weight: '62.5' }), 1);
    const second = mark(type(first, 2, { weight: '65' }), 2);
    expect(weights(second)).toEqual(['62.5', '65', '65']);
  });

  it('desmarcar solo quita la marca, y volver a marcar con otro peso arrastra desde el marcado', () => {
    const marked = mark(type(lastTime(), 1, { weight: '62.5' }), 1);
    const unmarked = unmarkSet(marked, 'e1', 1);
    expect(unmarked.workout.e1[1]).toEqual(set('62.5', '8'));
    expect(unmarked.baseline).toBe(marked.baseline);
    const changed = mark(type(type(unmarked, 1, { weight: '65' }), 2, { weight: '62.5' }), 1);
    expect(weights(changed)).toEqual(['65', '65', '65']);
  });

  it('marca igual un peso escrito de otra forma sin tocar las demás', () => {
    const logged = mark(type(lastTime(), 1, { weight: '60.0' }), 1);
    expect(weights(logged)).toEqual(['60.0', '60', '60']);
  });

  it('un peso corporal también se arrastra', () => {
    expect(weights(mark(type(lastTime(), 1, { weight: 'PC' }), 1))).toEqual(['PC', 'PC', 'PC']);
    const back = mark(type(filled(set('PC', '8'), set('PC', '8')), 1, { weight: '10' }), 1);
    expect(weights(back)).toEqual(['10', '10']);
  });

  it('un peso en blanco nunca se arrastra', () => {
    const weightless = filled(set('60', '8'), set('60', '8'));
    const cleared = type(weightless, 1, { weight: '' });
    expect(weights(markSet(cleared, squat, 1, 'kg'))[1]).toBe('60');
  });

  it('desde sin peso solo pasa a las que también venían sin peso', () => {
    const start = filled(set('', '12'), set('', '12'), set('20', '12'));
    const emptied = type(start, 3, { weight: '' });
    const logged = mark(type(emptied, 1, { weight: '5' }), 1);
    expect(weights(logged)).toEqual(['5', '5', '']);
  });

  it('compara lo que se ve: en lb arrastra aunque el guardado difiera en decimales', () => {
    const same = toStoredWeight('137.5', 'lb');
    const other = toStoredWeight('142.5', 'lb');
    const start: Logged = {
      workout: { e1: table(set('62.5', '8'), set(same, '8'), set(other, '8')) },
      baseline: { e1: { 1: { weight: '62.5' } } },
    };
    const next = toStoredWeight('140', 'lb');
    expect(weights(mark(type(start, 1, { weight: next }), 1, 'lb'))).toEqual([next, next, other]);
  });
});

describe('c) corregir el peso de una serie ya marcada', () => {
  const marked = () => mark(type(firstTime(), 1, { weight: '625', reps: '8' }), 1);

  it('al salir del campo cambia las pendientes que habían copiado el error', () => {
    const logged = settleWeights(type(marked(), 1, { weight: '62.5' }), 'e1', 'kg');
    expect(weights(logged)).toEqual(['62.5', '62.5', '']);
    expect(logged.baseline.e1[1]).toEqual({ weight: '62.5' });
  });

  it('si no se llegó a salir del campo, se arregla al marcar la siguiente', () => {
    const logged = mark(type(marked(), 1, { weight: '62.5' }), 2);
    expect(sets(logged)).toEqual(['62.5×8✓', '62.5×8✓', '62.5×8']);
  });

  it('borrar el campo no arrastra nada, y el siguiente peso parte del de antes', () => {
    const emptied = settleWeights(type(marked(), 1, { weight: '' }), 'e1', 'kg');
    expect(weights(emptied)).toEqual(['', '625', '']);
    const retyped = settleWeights(type(emptied, 1, { weight: '60' }), 'e1', 'kg');
    expect(weights(retyped)).toEqual(['60', '60', '']);
  });

  it('una pendiente no arrastra al salir de su campo', () => {
    const logged = type(marked(), 2, { weight: '70' });
    expect(settleWeights(logged, 'e1', 'kg')).toBe(logged);
  });

  it('sin cambios devuelve lo mismo', () => {
    const logged = marked();
    expect(settleWeights(logged, 'e1', 'kg')).toBe(logged);
    expect(settleWeights(logged, 'zz', 'kg')).toBe(logged);
    expect(unmarkSet(logged, 'e1', 2)).toBe(logged);
    expect(unmarkSet(logged, 'zz', 1)).toBe(logged);
  });

  it('aguanta series dañadas', () => {
    const broken = { workout: { e1: { 1: null, a: set('9', '9', true) } as never, e2: 'roto' as never }, baseline: {} };
    expect(settleWeights(broken, 'e1', 'kg')).toBe(broken);
    expect(settleWeights(broken, 'e2', 'kg')).toBe(broken);
  });
});

describe('baselineOf · un entreno a medias sin anterior guardado', () => {
  it('toma el peso de cada serie que tiene peso o repeticiones', () => {
    const workout = { e1: table(set('60', '8', true), set('', '8'), set('65'), set()) };
    expect(baselineOf(workout)).toEqual({ e1: { 1: { weight: '60' }, 2: { weight: '' }, 3: { weight: '65' } } });
  });

  it.each([null, undefined, 'roto', 5])('aguanta un entreno que es %j', (broken) => {
    expect(baselineOf(broken as unknown as Workout)).toEqual({});
  });

  it('se salta lo que no son series', () => {
    expect(baselineOf({ e1: null as never, e2: { 1: null as never, 2: set('9', '1') } })).toEqual({ e1: {}, e2: { 2: { weight: '9' } } });
  });
});
