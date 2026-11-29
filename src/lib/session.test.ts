import { describe, expect, it } from 'vitest';
import { lbToKg } from './units.ts';
import {
  appendSession,
  correctSession,
  countSessions,
  editableSets,
  exerciseNames,
  latestExerciseEntry,
  latestSession,
  setsInKg,
  workoutInKg,
  workoutInUnit,
  workoutTotals,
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

const freeze = <T>(value: T): T => {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
};

const saved = (sets: Record<number, SetEntry>, unit?: 'kg' | 'lb'): Session => freeze({
  planId: 'p1',
  dayId: 'd1',
  date: '2026-11-23T10:00:00.000Z',
  exercises: { squat: sets, bench: { 1: { weight: '40', reps: '10', done: true } } },
  notes: { squat: 'Bien' },
  ...(unit ? { unit } : {}),
  names: { squat: 'Sentadilla', bench: 'Press' },
});

const done = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: true });

const draftOf = (session: Session, changes: Record<number, SetEntry> = {}) => {
  const sets = editableSets(session, 'squat');
  return Object.fromEntries(Object.entries(sets).map(([n, set]) => [n, { ...set, ...changes[Number(n)] }]));
};

const corrected = (session: Session, changes: Record<number, SetEntry>) =>
  correctSession(session, 'squat', draftOf(session, changes));

describe('workoutTotals', () => {
  it('cuenta las series hechas y los ejercicios que tienen alguna', () => {
    const workout = {
      a: { 1: done('10'), 2: done('10'), 3: { weight: '10', reps: '8', done: false } },
      b: { 1: { weight: '', reps: '', done: false } },
      c: { 1: done('10') },
    };
    expect(workoutTotals(workout)).toEqual({ exercises: 2, sets: 3 });
  });

  it.each([
    undefined,
    null,
    'roto',
    [],
    {},
    { a: null },
    { a: 'x' },
    { a: [{ done: true }] },
    { a: { 1: null, 2: 'x', 3: [] } },
  ])('con datos dañados (%j) cuenta cero', (workout) => {
    expect(workoutTotals(workout)).toEqual({ exercises: 0, sets: 0 });
  });
});

describe('editableSets', () => {
  it('devuelve todas las series en kg y con punto decimal', () => {
    const session = saved({ 1: done('62,5'), 2: { weight: '60', reps: '8', done: false }, 3: done('PC') });
    expect(editableSets(session, 'squat')).toEqual({
      1: done('62.5'),
      2: { weight: '60', reps: '8', done: false },
      3: done('PC'),
    });
    expect(editableSets(saved({ 1: done('140') }, 'lb'), 'squat')[1].weight).toBe(String(lbToKg(140)));
  });

  it('devuelve como texto un peso guardado como número o nulo', () => {
    const sets = { 1: { weight: 62.5, reps: '8', done: true }, 2: { weight: null, reps: '8', done: true }, 3: { reps: '8', done: true } };
    const session = saved(sets as unknown as Record<number, SetEntry>);
    expect(editableSets(session, 'squat')).toEqual({ 1: done('62.5'), 2: done(''), 3: { reps: '8', done: true } });
    expect(editableSets({ ...session, unit: 'lb' }, 'squat')[1].weight).toBe(String(lbToKg(62.5)));
  });

  it('se salta las claves que no son un número de serie', () => {
    const session = saved({ 1: done('60'), ...({ a: done('10'), '01': done('20'), ' 2': done('30') }) });
    expect(Object.keys(editableSets(session, 'squat'))).toEqual(['1']);
  });

  it('se salta lo que no son series', () => {
    const session = saved({ 1: done('60'), 2: null as unknown as SetEntry });
    expect(editableSets(session, 'squat')).toEqual({ 1: done('60') });
    expect(editableSets(session, 'otro')).toEqual({});
    expect(editableSets({ exercises: { squat: null as unknown as Record<number, SetEntry> } }, 'squat')).toEqual({});
  });
});

describe('correctSession', () => {
  const kg = () => saved({ 1: done('62,5'), 2: done('62.50'), 3: { weight: '70', reps: '5', done: false } }, 'kg');
  const lb = () => saved({ 1: done('137.7889138655485'), 2: done('140'), 3: done('PC') }, 'lb');

  it('sin cambios devuelve el mismo entreno', () => {
    for (const session of [kg(), lb(), saved({ 1: done('60') })]) {
      expect(correctSession(session, 'squat', draftOf(session))).toBe(session);
    }
  });

  it('cambia solo lo que se ha tocado y deja el resto del entreno igual', () => {
    const session = kg();
    const before = JSON.stringify(session);
    const next = corrected(session, { 2: { weight: '65', reps: '6' } });
    expect(next.exercises.squat).toEqual({ 1: done('62,5'), 2: done('65', '6'), 3: { weight: '70', reps: '5', done: false } });
    expect(next).toEqual({ ...session, exercises: { ...session.exercises, squat: next.exercises.squat } });
    expect(next.exercises.bench).toBe(session.exercises.bench);
    expect(next.exercises.squat[1]).toBe(session.exercises.squat[1]);
    expect(Object.keys(next)).toEqual(Object.keys(session));
    expect(Object.keys(next.exercises)).toEqual(['squat', 'bench']);
    expect(JSON.stringify(session)).toBe(before);
  });

  it('cambiar solo las reps no pasa el peso de una unidad a otra', () => {
    const next = corrected(lb(), { 1: { reps: '7' } });
    expect(next.exercises.squat[1]).toEqual(done('137.7889138655485', '7'));
    expect(next.exercises.squat[2]).toEqual(done('140'));
    expect(next.exercises.squat[3]).toEqual(done('PC'));
    expect(next.unit).toBe('lb');
  });

  it('guarda en lb el peso nuevo de un entreno en lb, escrito en lb', () => {
    expect(corrected(lb(), { 2: { weight: String(lbToKg(145)) } }).exercises.squat[2].weight).toBe('145');
  });

  it('guarda en lb el peso nuevo de un entreno en lb, escrito en kg, y se lee igual en kg', () => {
    const next = corrected(lb(), { 2: { weight: '65' } });
    expect(Number(next.exercises.squat[2].weight)).toBeCloseTo(143.3, 1);
    expect(editableSets(next, 'squat')[2].weight).toBe('65');
  });

  it('guarda en kg el peso nuevo de un entreno en kg, escrito en lb', () => {
    expect(corrected(kg(), { 1: { weight: String(lbToKg(140)) } }).exercises.squat[1].weight).toBe(String(lbToKg(140)));
  });

  it('sin unidad guardada el entreno es de kg y sigue sin unidad', () => {
    const next = corrected(saved({ 1: done('60') }), { 1: { weight: '65' } });
    expect(next.exercises.squat[1].weight).toBe('65');
    expect('unit' in next).toBe(false);
  });

  it('una serie desmarcada se queda vacía y las demás conservan su número', () => {
    const next = corrected(kg(), { 1: { done: false } });
    expect(next.exercises.squat).toEqual({
      1: { weight: '', reps: '', done: false },
      2: done('62.50'),
      3: { weight: '70', reps: '5', done: false },
    });
  });

  it('una serie desmarcada se vacía aunque se haya cambiado antes', () => {
    expect(corrected(lb(), { 2: { weight: '10', reps: '2', done: false } }).exercises.squat[2])
      .toEqual({ weight: '', reps: '', done: false });
  });

  it('una serie sin hacer se puede marcar con lo que tenía', () => {
    expect(corrected(kg(), { 3: { done: true } }).exercises.squat[3]).toEqual(done('70', '5'));
  });

  it('una serie sin hacer y sin tocar conserva sus valores', () => {
    const session = kg();
    expect(corrected(session, { 1: { reps: '9' } }).exercises.squat[3]).toBe(session.exercises.squat[3]);
  });

  it('pone y quita el peso corporal', () => {
    expect(corrected(lb(), { 2: { weight: 'PC' } }).exercises.squat[2].weight).toBe('PC');
    expect(corrected(lb(), { 3: { weight: '' } }).exercises.squat[3].weight).toBe('');
  });

  it('deja como están las series nulas', () => {
    const session = saved({ 1: done('60'), 2: null as unknown as SetEntry }, 'kg');
    const next = corrected(session, { 1: { reps: '5' } });
    expect(next.exercises.squat).toEqual({ 1: done('60', '5'), 2: null });
  });

  it.each([
    ['se cambia', { weight: '65', reps: '5' }],
    ['se desmarca', { done: false }],
  ])('las claves dañadas quedan igual cuando la serie 1 %s', (_, change) => {
    const damaged = { a: done('10'), '01': { weight: '20,5', reps: '3', done: false } };
    const session = saved({ 1: done('60'), ...damaged }, 'lb');
    const next = corrected(session, { 1: change });
    expect(next.exercises.squat[1]).not.toEqual(session.exercises.squat[1]);
    const sets = next.exercises.squat as unknown as Record<string, SetEntry>;
    expect(JSON.stringify([sets.a, sets['01']])).toBe(JSON.stringify([damaged.a, damaged['01']]));
    expect(Object.keys(sets)).toEqual(Object.keys(session.exercises.squat));
  });

  it.each([['kg'], ['lb']] as const)('un peso guardado como número en %s sigue siendo número si no se toca', (unit) => {
    const sets = { 1: { weight: 62.5, reps: '8', done: true }, 2: { weight: null, reps: '8', done: true } };
    const session = saved(sets as unknown as Record<number, SetEntry>, unit);
    expect(correctSession(session, 'squat', draftOf(session))).toBe(session);
    const next = corrected(session, { 1: { reps: '5' }, 2: { reps: '6' } });
    expect(next.exercises.squat).toEqual({ 1: { weight: 62.5, reps: '5', done: true }, 2: { weight: null, reps: '6', done: true } });
  });

  it('de un ejercicio que no está no cambia nada', () => {
    const session = kg();
    expect(correctSession(session, 'otro', {})).toBe(session);
  });
});
