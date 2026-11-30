import { describe, expect, it } from 'vitest';
import type { ExerciseEntry } from './exerciseHistory.ts';
import { entryRecord, entrySets, recordKind, type RecordKind } from './records.ts';
import { correctSession, editableSets } from './session.ts';
import type { Session, SetEntry } from './types.ts';
import { toUnitWeight, type Unit } from './units.ts';

const done = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: true });
const pending = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: false });

const session = (day: number, sets: SetEntry[], unit: Unit = 'kg'): Session => ({
  planId: 'p1',
  dayId: 'd1',
  date: `2026-11-${String(day).padStart(2, '0')}T10:00:00.000Z`,
  exercises: { e1: Object.fromEntries(sets.map((s, i) => [i + 1, s])) },
  notes: {},
  unit,
});

const entry = (logged: Session): ExerciseEntry => ({ session: logged, exerciseId: 'e1' });

const recordOf = (target: Session, sessions: Session[], unit: Unit = 'kg') =>
  entryRecord(entry(target), sessions.map(entry), unit);

const after = (earlier: SetEntry[], now: SetEntry[], unit: Unit = 'kg') => recordKind(now, earlier, unit);

describe('recordKind · peso', () => {
  it('la primera vez no es récord', () => {
    expect(after([], [done('60')])).toBeNull();
  });

  it('más peso que nunca es récord', () => {
    expect(after([done('60')], [done('62.5')])).toBe('weight');
  });

  it('repetir el mejor peso no es récord', () => {
    expect(after([done('62.5')], [done('62.5')])).toBeNull();
  });

  it('subir respecto a la última vez sin pasar el mejor de siempre no es récord', () => {
    expect(after([done('70'), done('60')], [done('65')])).toBeNull();
  });

  it('más repeticiones con el mismo peso no son récord', () => {
    expect(after([done('60', '8')], [done('60', '12')])).toBeNull();
  });

  it('cuenta la serie más pesada, esté donde esté', () => {
    expect(after([done('60')], [done('50'), done('62.5'), done('40')])).toBe('weight');
  });

  it.each(['62.504', '62.599'])('%s tras 62,5 no llega a 0,1 kg', (weight) => {
    expect(after([done('62.5')], [done(weight)])).toBeNull();
  });

  it('62,6 tras 62,5 es récord', () => {
    expect(after([done('62.5')], [done('62.6')])).toBe('weight');
  });

  it('tiene que ganar a todos los anteriores, no solo al primero', () => {
    expect(after([done('60'), done('60.09')], [done('60.18')])).toBeNull();
    expect(after([done('60.09'), done('60')], [done('60.18')])).toBeNull();
  });

  it.each(['kg', 'lb'] as const)('140 lb tras 62,5 kg es récord visto en %s', (unit) => {
    expect(recordOf(session(2, [done('140')], 'lb'), [session(1, [done('62.5')])], unit)).toBe('weight');
  });

  it('60,4 tras 60 es récord en kg y no en lb, donde se ve el mismo número', () => {
    expect(after([done('60')], [done('60.4')], 'kg')).toBe('weight');
    expect(after([done('60')], [done('60.4')], 'lb')).toBeNull();
  });

  it.each(['kg', 'lb'] as const)('repetir en lb 62,5 kg y volver a kg no es récord visto en %s', (unit) => {
    const inKg = session(1, [done('62.5')]);
    const inLb = session(2, [done(toUnitWeight('62.5', 'lb')!)], 'lb');
    const back = session(3, [done('62.5')]);
    expect(inLb.exercises.e1[1].weight).toBe('137.7889138655485');
    expect(recordOf(inLb, [inKg, inLb, back], unit)).toBeNull();
    expect(recordOf(back, [inKg, inLb, back], unit)).toBeNull();
  });

  it('lee un peso guardado con coma o como número', () => {
    expect(after([done('60')], [done('62,5')])).toBe('weight');
    expect(after([done('62,5')], [done('62.5')])).toBeNull();
    expect(after([done(60 as unknown as string)], [done(62.5 as unknown as string)])).toBe('weight');
    expect(after([done(65 as unknown as string)], [done('62.5')])).toBeNull();
  });

  it('el primer día con lastre tras meses con peso corporal no es récord', () => {
    expect(after([done('PC', '10'), done('PC', '12')], [done('5', '5')])).toBeNull();
  });

  it('no depende del orden de las series', () => {
    const earlier = [done('70'), done('60'), done('65')];
    expect(after(earlier, [done('72.5'), done('50')])).toBe('weight');
    expect(after([...earlier].reverse(), [done('50'), done('72.5')])).toBe('weight');
    expect(after([...earlier].reverse(), [done('67.5')])).toBeNull();
  });
});

describe('recordKind · peso corporal', () => {
  it('una repetición más es récord', () => {
    expect(after([done('PC', '10')], [done('PC', '11')])).toBe('reps');
  });

  it.each(['9', '10'])('%s repeticiones tras 10 no son récord', (reps) => {
    expect(after([done('PC', '10')], [done('PC', reps)])).toBeNull();
  });

  it('cuenta la mejor serie, no la suma', () => {
    expect(after([done('PC', '10')], [done('PC', '8'), done('PC', '8')])).toBeNull();
  });

  it('la primera vez no es récord', () => {
    expect(after([], [done('PC', '10')])).toBeNull();
  });

  it('lee repeticiones como 10/pierna', () => {
    expect(after([done('PC', '9/pierna')], [done('PC', '10/pierna')])).toBe('reps');
  });

  it('compara con las series con peso corporal aunque haya habido lastre', () => {
    expect(after([done('PC', '11'), done('10', '5')], [done('PC', '12')])).toBe('reps');
    expect(after([done('PC', '11'), done('10', '15')], [done('PC', '12')])).toBe('reps');
  });

  it('el primer día con peso corporal tras usar peso no es récord', () => {
    expect(after([done('10', '5')], [done('PC', '30')])).toBeNull();
  });

  it.each(['', '0'])('sin haber usado nunca peso, el peso %j cuenta', (weight) => {
    expect(after([done(weight, '30')], [done(weight, '40')])).toBe('reps');
    expect(after([done('PC', '30')], [done(weight, '40')])).toBe('reps');
    expect(after([done(weight, '30')], [done('PC', '40')])).toBe('reps');
  });

  it.each(['', '0'])('habiendo usado peso, el peso %j no cuenta ni ahora ni antes', (weight) => {
    expect(after([done('60'), done('PC', '10')], [done(weight, '40')])).toBeNull();
    expect(after([done('60'), done(weight, '5')], [done('PC', '40')])).toBeNull();
    expect(after([done('60'), done('PC', '10'), done(weight, '50')], [done('PC', '11')])).toBe('reps');
  });
});

describe('recordKind · peso y peso corporal en el mismo entreno', () => {
  const history = [done('PC', '10'), done('10', '5')];

  it.each(['5', '10'])('sin récord de peso (%s kg), una repetición más con peso corporal es récord', (weight) => {
    expect(after(history, [done('PC', '12'), done(weight, '5')])).toBe('reps');
    expect(after(history, [done(weight, '5'), done('PC', '12')])).toBe('reps');
  });

  it('el récord de peso tiene preferencia', () => {
    expect(after(history, [done('PC', '12'), done('12.5', '5')])).toBe('weight');
  });

  it.each(['9', '10'])('sin récord de peso, %s repeticiones tras 10 no son récord', (reps) => {
    expect(after(history, [done('PC', reps), done('5', '15')])).toBeNull();
  });

  it('la primera vez con peso corporal sigue sin contar', () => {
    expect(after([done('10', '5')], [done('PC', '30'), done('5', '5')])).toBeNull();
  });

  it('el primer día con lastre cuenta las repeticiones con peso corporal', () => {
    expect(after([done('PC', '10')], [done('5', '5'), done('PC', '11')])).toBe('reps');
  });

  it.each(['', '0'])('si el entreno lleva peso, el peso %j no cuenta ni ahora ni antes', (weight) => {
    expect(after([done('PC', '10')], [done('5', '5'), done(weight, '40')])).toBeNull();
    expect(after([done(weight, '30')], [done('5', '5'), done('PC', '40')])).toBeNull();
    expect(after([done(weight, '50'), done('PC', '10')], [done('5', '5'), done('PC', '11')])).toBe('reps');
  });
});

describe('entryRecord', () => {
  const history = [session(1, [done('60')]), session(8, [done('65')]), session(15, [done('62.5')])];

  it('solo mira lo apuntado antes de ese día', () => {
    expect(history.map(s => recordOf(s, history))).toEqual([null, 'weight', null]);
    expect(history.map(s => recordOf(s, [...history].reverse()))).toEqual([null, 'weight', null]);
  });

  it('la misma fecha no cuenta como anterior', () => {
    const twin = session(8, [done('40')]);
    expect(recordOf(twin, [twin, history[1]])).toBeNull();
  });

  it.each([
    ['pendiente', pending('80')],
    ['hecha sin repeticiones', done('80', '')],
  ])('una serie %s no cuenta, ni ahora ni antes', (_, set) => {
    const now = session(8, [set, done('62.5')]);
    expect(recordOf(now, [session(1, [done('60')]), now])).toBe('weight');
    expect(recordOf(session(15, [set]), history)).toBeNull();
    expect(recordOf(session(15, [done('62.5')]), [session(1, [done('60'), set])])).toBe('weight');
    expect(recordOf(session(15, [done('62.5')]), [session(1, [set])])).toBeNull();
  });

  const change = (logged: Session, patch: SetEntry) => {
    const draft = editableSets(logged, 'e1');
    return correctSession(logged, 'e1', { ...draft, 1: { ...draft[1], ...patch } });
  };

  it.each<[string, SetEntry, (RecordKind | null)[]]>([
    ['corregido por debajo del anterior', { weight: '55' }, [null, 'weight']],
    ['corregido a la baja pero aún por encima', { weight: '62.5' }, ['weight', null]],
    ['con su serie desmarcada', { done: false }, [null, 'weight']],
  ])('el récord %s se recalcula, y los posteriores también', (_, patch, expected) => {
    const next = [history[0], change(history[1], patch), history[2]];
    expect([recordOf(next[1], next), recordOf(next[2], next)]).toEqual(expected);
  });

  it('borrar el mejor de antes puede convertir en récord un entreno posterior', () => {
    expect(recordOf(history[2], history)).toBeNull();
    expect(recordOf(history[2], [history[0], history[2]])).toBe('weight');
  });

  it('borrar el único entreno anterior lo deja como la primera vez', () => {
    expect(recordOf(history[1], [history[0], history[1]])).toBe('weight');
    expect(recordOf(history[1], [history[1]])).toBeNull();
  });

  it.each([null, 'roto', 5, [], { 1: null, 2: 'roto', a: done('99') }])('un entreno con las series %j no rompe', (broken) => {
    const damaged = { ...session(1, []), exercises: { e1: broken as never } };
    expect(entrySets(entry(damaged))).toEqual([]);
    expect(recordOf(history[1], [damaged, history[0], history[1]])).toBe('weight');
    expect(recordOf(damaged, history)).toBeNull();
  });
});
