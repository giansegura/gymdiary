import { describe, expect, it } from 'vitest';
import { allEntries, countedSets, exerciseEntries, fillSets, hasReps, lastNote, lastTime, type LastTime } from './exerciseHistory.ts';
import { recentSessions } from './progress.ts';
import type { Plan, Session, SetEntry, Workout } from './types.ts';

const done = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: true });
const pending = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: false });

const session = (day: number, exercises: Workout, extra: Partial<Session> = {}): Session => ({
  planId: 'p1',
  dayId: 'd1',
  date: `2026-11-${String(day).padStart(2, '0')}T10:00:00.000Z`,
  exercises,
  notes: {},
  unit: 'kg',
  ...extra,
});

const plan = (id: string, exercises: [string, string][]): Plan => ({
  id,
  name: id,
  days: [{ id: `${id}-d`, label: 'A', color: '#22c55e', exercises: exercises.map(([e, name]) => ({ id: e, name, sets: 3, reps: '8' })) }],
});

const squat = { id: 'e1', name: 'Sentadilla' };
const plans = [plan('p1', [['e1', 'Sentadilla']]), plan('p2', [['x1', 'Sentadilla'], ['x2', 'Remo']])];

const last = (sessions: Session[], exercise = squat, planId = 'p1', all = plans) =>
  lastTime(exerciseEntries(sessions, all, planId, exercise));

const lastOf = (sets: Record<number, SetEntry>): LastTime => ({ date: '2026-11-01T10:00:00.000Z', sets });

describe('hasReps', () => {
  it.each(['8', '1', ' 8', '10/pierna'])('%j son repeticiones', (reps) => {
    expect(hasReps({ reps })).toBe(true);
  });

  it.each(['', '0', '-1', 'abc', undefined])('%j no lo son', (reps) => {
    expect(hasReps({ reps })).toBe(false);
  });

  it('sin serie no hay repeticiones', () => {
    expect(hasReps(undefined)).toBe(false);
  });
});

describe('countedSets', () => {
  it('solo cuentan las series hechas y con repeticiones', () => {
    const logged = session(2, { e1: { 1: done('60'), 2: pending('60'), 3: done('60', ''), 4: done('60', '0'), 5: done('', '5') } });
    expect(countedSets(logged, 'e1')).toEqual({ 1: done('60'), 5: done('', '5') });
  });

  it('se salta claves y series dañadas', () => {
    const sets = { 1: done('60'), a: done('99'), '02': done('99'), 3: null, 4: 'roto' } as unknown as Record<number, SetEntry>;
    expect(countedSets(session(2, { e1: sets }), 'e1')).toEqual({ 1: done('60') });
  });

  it.each([null, undefined, 'roto', 5])('un ejercicio que es %j no tiene series', (broken) => {
    expect(countedSets(session(2, { e1: broken as never }), 'e1')).toEqual({});
  });

  it('da en kg lo guardado en lb', () => {
    const logged = session(2, { e1: { 1: done('140') } }, { unit: 'lb' });
    expect(countedSets(logged, 'e1')).toEqual({ 1: done('63.5029318') });
  });
});

describe('lastTime', () => {
  const log = [
    session(1, { e1: { 1: done('60') } }),
    session(5, { e1: { 1: done('65'), 2: pending('70') } }),
    session(7, { e1: { 1: pending('80'), 2: done('80', '') } }),
    session(9, { e1: { 1: done('99') } }, { planId: 'p3' }),
  ];

  it('sale del último entreno con alguna serie hecha y con repeticiones', () => {
    expect(last(log)).toEqual({ date: log[1].date, sets: { 1: done('65') } });
  });

  it('no depende del orden en que estén guardados', () => {
    expect(last([log[1], log[0]])!.date).toBe(log[1].date);
  });

  it('es null si nunca se ha hecho', () => {
    expect(last([])).toBeNull();
    expect(last([log[2]])).toBeNull();
  });

  it('busca en cualquier día del plan', () => {
    const other = session(11, { e1: { 1: done('70') } }, { dayId: 'otro' });
    expect(last([...log, other])!.sets[1].weight).toBe('70');
  });
});

describe('exerciseEntries · por nombre', () => {
  const elsewhere = session(3, { x1: { 1: done('80') } }, { planId: 'p2' });

  it('sin historial en el plan usa el del mismo nombre en cualquier plan', () => {
    expect(exerciseEntries([elsewhere], plans, 'p1', squat)).toEqual([{ session: elsewhere, exerciseId: 'x1' }]);
  });

  it('el historial del plan gana aunque el otro sea más reciente', () => {
    const own = session(1, { e1: { 1: done('60') } });
    expect(last([own, elsewhere])!.sets[1].weight).toBe('60');
  });

  it('un historial del plan sin ninguna serie que cuente no tapa el del mismo nombre', () => {
    const empty = session(9, { e1: { 1: pending('60'), 2: done('60', '') } });
    expect(last([empty, elsewhere])!.sets[1].weight).toBe('80');
  });

  it('sin ninguno del mismo nombre se queda con el propio', () => {
    const empty = session(9, { e1: { 1: pending('60') } });
    expect(exerciseEntries([empty], [plans[0]], 'p1', squat)).toEqual([{ session: empty, exerciseId: 'e1' }]);
  });

  it.each([
    ['  sentadilla ', 'Sentadilla'],
    ['SENTADILLA', 'sentadilla'],
    ['Press   de banca', 'press de banca'],
    ['Extensión', 'Extensión'],
  ])('%j y %j son el mismo nombre', (there, here) => {
    const other = [plans[0], plan('p2', [['x1', there]])];
    expect(last([elsewhere], { id: 'e1', name: here }, 'p1', other)!.sets[1].weight).toBe('80');
  });

  it.each(['Sentadilla frontal', 'Sentadila', 'Extension'])('%j es otro ejercicio', (name) => {
    expect(last([elsewhere], { id: 'e1', name })).toBeNull();
  });

  it('un nombre en blanco no coincide con nada', () => {
    const other = [plan('p2', [['x1', ' ']])];
    expect(last([elsewhere], { id: 'e1', name: '  ' }, 'p1', other)).toBeNull();
    expect(last([{ ...elsewhere, names: { x1: '' } }], { id: 'e1', name: '' }, 'p1', [])).toBeNull();
  });

  it('de un ejercicio borrado usa el nombre guardado con el entreno', () => {
    const deleted = session(3, { gone: { 1: done('75') } }, { planId: 'p9', names: { gone: 'sentadilla' } });
    expect(last([deleted])!.sets[1].weight).toBe('75');
  });

  it('si el ejercicio sigue en un plan manda su nombre de ahora, no el guardado', () => {
    const renamed = { ...elsewhere, exercises: { x2: { 1: done('40') } }, names: { x2: 'Sentadilla' } };
    expect(last([renamed])).toBeNull();
    expect(last([renamed], { id: 'e1', name: 'Remo' })!.sets[1].weight).toBe('40');
  });

  it('manda el nombre que tiene en el plan del entreno', () => {
    const same = [plan('p1', []), plan('p2', [['shared', 'Remo']]), plan('p3', [['shared', 'Sentadilla']])];
    const logged = session(3, { shared: { 1: done('30') } }, { planId: 'p3' });
    expect(last([logged], squat, 'p1', same)!.sets[1].weight).toBe('30');
    expect(last([logged], { id: 'e1', name: 'Remo' }, 'p1', same)).toBeNull();
  });

  it('borrado de su plan, el nombre guardado gana a otro plan con el mismo id', () => {
    const shared = [plan('p1', []), plan('p2', [['shared', 'Remo']]), plan('p3', [])];
    const logged = session(3, { shared: { 1: done('30') } }, { planId: 'p3', names: { shared: 'Sentadilla' } });
    expect(last([logged], squat, 'p1', shared)!.sets[1].weight).toBe('30');
    expect(last([logged], { id: 'e1', name: 'Remo' }, 'p1', shared)).toBeNull();
  });

  it('con el plan del entreno borrado también gana el nombre guardado', () => {
    const logged = session(3, { x2: { 1: done('30') } }, { planId: 'p9', names: { x2: 'Sentadilla' } });
    expect(last([logged])!.sets[1].weight).toBe('30');
    expect(last([logged], { id: 'e1', name: 'Remo' })).toBeNull();
  });

  it('un entreno sin plan sigue usando antes el nombre de un plan que el guardado', () => {
    const logged = session(3, { x2: { 1: done('30') } }, { planId: undefined, names: { x2: 'Sentadilla' } });
    expect(last([logged])).toBeNull();
    expect(last([logged], { id: 'e1', name: 'Remo' })!.sets[1].weight).toBe('30');
  });

  it('encuentra el ejercicio vuelto a crear en el mismo plan', () => {
    const old = session(3, { old: { 1: done('55') } }, { names: { old: 'Sentadilla' } });
    expect(last([old])!.sets[1].weight).toBe('55');
  });

  it.each([null, 0, ''])('un ejercicio guardado como %j no es historial, ni propio ni por nombre', (broken) => {
    const own = session(9, { e1: broken as never });
    const named = session(5, { x1: broken as never }, { planId: 'p2' });
    expect(exerciseEntries([own, named, elsewhere], plans, 'p1', squat)).toEqual([{ session: elsewhere, exerciseId: 'x1' }]);
    expect(recentSessions(exerciseEntries([own, named], plans, 'p1', squat))).toEqual([]);
    expect(recentSessions(exerciseEntries([own, named, elsewhere], plans, 'p1', squat)).map(r => r.session)).toEqual([elsewhere]);
  });

  it('no usa las notas ni las series de ejercicios con otro nombre', () => {
    const both = { ...elsewhere, exercises: { x1: { 1: done('80') }, x2: { 1: done('40') } } };
    expect(exerciseEntries([both], plans, 'p1', squat).map(e => e.exerciseId)).toEqual(['x1']);
  });
});

describe('fillSets', () => {
  it('cada serie toma la suya', () => {
    expect(fillSets(lastOf({ 1: done('60', '8'), 2: done('65', '6') }), 2)).toEqual({
      1: { weight: '60', reps: '8' },
      2: { weight: '65', reps: '6' },
    });
  });

  it('una serie sin dato copia la anterior', () => {
    const filled = fillSets(lastOf({ 1: done('60'), 3: done('65', '5') }), 5);
    expect(Object.values(filled).map(s => `${s.weight}×${s.reps}`)).toEqual(['60×8', '60×8', '65×5', '65×5', '65×5']);
  });

  it('la primera sin dato copia la siguiente que sí cuente, y las demás van detrás', () => {
    const filled = fillSets(lastOf({ 3: done('65', '5') }), 3);
    expect(Object.values(filled)).toEqual(Array(3).fill({ weight: '65', reps: '5' }));
  });

  it('copia la que cuenta aunque el plan ya tenga menos series', () => {
    expect(fillSets(lastOf({ 4: done('70', '4'), 5: done('72', '3') }), 2)).toEqual({
      1: { weight: '70', reps: '4' },
      2: { weight: '70', reps: '4' },
    });
  });

  it('sin última vez no rellena nada', () => {
    expect(fillSets(null, 3)).toEqual({});
  });

  it('escribe el peso con punto y deja el peso corporal', () => {
    const filled = fillSets(lastOf({ 1: done('64,5'), 2: done('PC'), 3: { weight: 62.5 as unknown as string, reps: '8', done: true } }), 3);
    expect(Object.values(filled).map(s => s.weight)).toEqual(['64.5', 'PC', '62.5']);
  });

  it.each([undefined, '', 'abc'])('una serie hecha con el peso %j llega sin peso', (weight) => {
    expect(fillSets(lastOf({ 1: { weight, reps: '12', done: true } }), 2)[2]).toEqual({ weight: '', reps: '12' });
  });

  it('con solo una clave que no es una serie no rellena', () => {
    expect(fillSets(lastOf({ 0: done('60') }), 2)).toEqual({});
  });
});

describe('lastNote', () => {
  const noted = (day: number, note?: string) =>
    session(day, { e1: { 1: done('60') } }, { notes: note === undefined ? {} : { e1: note } });
  const note = (sessions: Session[]) => lastNote(exerciseEntries(sessions, plans, 'p1', squat));

  it('sin notas no hay nada', () => {
    expect(note([noted(1), noted(2, '  ')])).toBeNull();
  });

  it('trae la última nota escrita aunque haya entrenos posteriores sin nota', () => {
    expect(note([noted(1, 'vieja'), noted(2, 'nueva'), noted(3)])).toEqual({ text: 'nueva', date: noted(2).date });
  });

  it('una nota copiada en varios entrenos lleva la fecha del primero que la tiene', () => {
    expect(note([noted(1, 'otra'), noted(2, 'lento'), noted(3, 'lento'), noted(4, ' lento ')]))
      .toEqual({ text: 'lento', date: noted(2).date });
  });

  it('un entreno sin nota o con otra corta la racha', () => {
    expect(note([noted(1, 'lento'), noted(2), noted(3, 'lento')])).toEqual({ text: 'lento', date: noted(3).date });
    expect(note([noted(1, 'lento'), noted(2, 'otra'), noted(3, 'lento')])!.date).toBe(noted(3).date);
  });

  it('cuenta la nota de un entreno sin series hechas', () => {
    const skipped = session(5, { e1: { 1: pending('60') } }, { notes: { e1: 'me dolía' } });
    expect(note([noted(1, 'lento'), skipped])).toEqual({ text: 'me dolía', date: skipped.date });
  });

  it('sigue el mismo historial: por nombre cuando el plan no tiene', () => {
    const elsewhere = session(3, { x1: { 1: done('80') } }, { planId: 'p2', notes: { x1: 'del otro plan' } });
    expect(note([elsewhere])!.text).toBe('del otro plan');
  });

  it('dos ejercicios con ese nombre en un entreno cuentan como uno', () => {
    const twice = (day: number, notes: Record<string, string>) =>
      session(day, { a: { 1: done('60') }, b: { 1: done('60') } }, { notes, names: { a: 'Sentadilla', b: 'Sentadilla' } });
    expect(note([twice(1, { b: 'lento' }), twice(2, { b: 'lento' })])!.date).toBe(twice(1, {}).date);
  });
});

describe('allEntries', () => {
  const all = (sessions: Session[], exercise = squat, planId = 'p2', saved = plans) =>
    allEntries(sessions, saved, planId, exercise).map(({ session: s, exerciseId }) => [s.date.slice(8, 10), exerciseId]);

  const copied = { id: 'x1', name: 'Sentadilla' };

  it('junta el historial propio y el del mismo nombre en otros planes, aunque ya haya propio', () => {
    const log = [
      session(1, { e1: { 1: done('100') } }),
      session(2, { x1: { 1: done('60') } }, { planId: 'p2' }),
      session(3, { x2: { 1: done('40') } }, { planId: 'p2' }),
    ];
    expect(exerciseEntries(log, plans, 'p2', copied)).toHaveLength(1);
    expect(all(log, copied)).toEqual([['02', 'x1'], ['01', 'e1'], ['02', 'x1']]);
  });

  it('encuentra un ejercicio borrado por el nombre que guardó el entreno', () => {
    const log = [session(1, { old: { 1: done('100') } }, { planId: 'gone', names: { old: ' sentadilla ' } })];
    expect(all(log, copied)).toEqual([['01', 'old']]);
  });

  it.each(['', '   '])('con el nombre %j solo cuenta el propio', (name) => {
    const log = [
      session(1, { e1: { 1: done('100') } }, { names: { e1: name } }),
      session(2, { x1: { 1: done('60') } }, { planId: 'p2' }),
    ];
    expect(all(log, { id: 'x1', name })).toEqual([['02', 'x1']]);
  });
});
