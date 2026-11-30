import { describe, expect, it } from 'vitest';
import { dayName, sessionPlan, workoutExercises, workoutPlace, workoutsByMonth } from './savedWorkouts.ts';
import type { Plan, Session, SetEntry } from './types.ts';

const plan: Plan = {
  id: 'p1',
  name: 'Full Body',
  days: [
    {
      id: 'd1',
      label: 'Día A',
      color: '#22c55e',
      exercises: [
        { id: 'squat', name: 'Sentadilla', sets: 3, reps: '8' },
        { id: 'pullup', name: 'Dominadas', sets: 3, reps: '6', allowBW: true },
      ],
    },
  ],
};

const other: Plan = {
  id: 'p2',
  name: 'Torso',
  days: [{ id: 'x', label: 'Torso A', color: '#f97316', exercises: [{ id: 'row', name: 'Remo', sets: 3, reps: '10' }] }],
};

const plans = [plan, other];

const en = { lang: 'en' as const, unit: 'kg' as const };

const done = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: true });

const pending: SetEntry = { weight: '', reps: '', done: false };

const at = (year: number, month: number, day: number, hour = 12) => new Date(year, month - 1, day, hour).toISOString();

const session = (date: string, extra: Partial<Session> = {}): Session => ({
  planId: 'p1',
  dayId: 'd1',
  date,
  exercises: { squat: { 1: done('60') } },
  notes: {},
  unit: 'kg',
  ...extra,
});

const flat = (sessions: Session[]) => workoutsByMonth(sessions).flatMap(month => month.workouts);

const monthsOf = (sessions: Session[]) =>
  workoutsByMonth(sessions).map(({ start, workouts }) => [start.getFullYear(), start.getMonth() + 1, workouts.length]);

describe('workoutsByMonth', () => {
  const hidden = [
    session(at(2026, 11, 2), { exercises: { gone: { 1: done('20') } }, names: { gone: 'Prensa' } }),
    session(at(2026, 11, 3), { planId: 'p9', dayId: 'z', exercises: { far: { 1: done('30') } } }),
    session(at(2026, 11, 4), { planId: 'p2', dayId: 'x', exercises: { s2: { 1: done('80') } }, names: { s2: 'Sentadilla' } }),
    ...Array.from({ length: 12 }, (_, i) => session(at(2026, 10, i + 1))),
    session(at(2026, 11, 5), { exercises: { squat: { 1: pending } } }),
    session(at(2026, 11, 6), { exercises: {} }),
    session(at(2026, 11, 7), { exercises: { squat: { 1: done('60') }, pullup: { 1: pending } } }),
    session(at(2026, 11, 8), { exercises: { squat: null as unknown as Record<number, SetEntry> } }),
    session('sin fecha'),
  ];

  it('no pierde ningún entreno de los que Progreso no enseñaba', () => {
    const listed = flat(hidden);
    expect(listed).toHaveLength(hidden.length);
    expect(new Set(listed)).toEqual(new Set(hidden));
    hidden.forEach(saved => expect(listed).toContain(saved));
  });

  it('enseña las dos copias de un entreno repetido', () => {
    const twice = [session(at(2026, 11, 2)), session(at(2026, 11, 2))];
    expect(flat(twice)).toHaveLength(2);
  });

  it('agrupa por mes y año, del más nuevo al más antiguo', () => {
    const sessions = [
      session(at(2025, 11, 20)),
      session(at(2026, 11, 2)),
      session(at(2026, 10, 15)),
      session(at(2026, 11, 23)),
    ];
    expect(monthsOf(sessions)).toEqual([[2026, 11, 2], [2026, 10, 1], [2025, 11, 1]]);
    expect(flat(sessions)).toEqual([sessions[3], sessions[1], sessions[2], sessions[0]]);
  });

  it('el mes es el de la hora local', () => {
    const sessions = [session(at(2026, 10, 31, 23)), session(at(2026, 11, 1, 0))];
    expect(monthsOf(sessions)).toEqual([[2026, 11, 1], [2026, 10, 1]]);
  });

  it('no cambia la lista que recibe', () => {
    const sessions = [session(at(2026, 10, 15)), session(at(2026, 11, 2))];
    const before = [...sessions];
    const text = JSON.stringify(sessions);
    workoutsByMonth(sessions);
    expect(sessions[0]).toBe(before[0]);
    expect(sessions[1]).toBe(before[1]);
    expect(JSON.stringify(sessions)).toBe(text);
  });

  it('las fechas ilegibles van juntas en un grupo y no parten un mes', () => {
    const sessions = [
      session('2026-11-02T10:00:00.000Z'),
      session('2026-11-10Tmal'),
      session('2026-11-20T10:00:00.000Z'),
      session(''),
    ];
    const months = workoutsByMonth(sessions);
    expect(months.map(month => month.workouts.length)).toEqual([2, 2]);
    expect(months.map(month => Number.isNaN(month.start.getTime()))).toEqual([false, true]);
    expect(months[1].workouts).toEqual([sessions[1], sessions[3]]);
  });

  it('sin entrenos no hay meses', () => {
    expect(workoutsByMonth([])).toEqual([]);
  });
});

describe('sessionPlan y workoutPlace', () => {
  it('dan el plan y el día del entreno', () => {
    expect(sessionPlan(session(at(2026, 11, 2), { planId: 'p2' }), plans)).toBe(other);
    const place = workoutPlace(session(at(2026, 11, 2)), plans);
    expect(place).toEqual({ day: plan.days[0], planName: 'Full Body', dayLabel: 'Día A' });
  });

  it.each([
    [undefined, 'Plan eliminado', 'Día eliminado'],
    [en, 'Deleted plan', 'Deleted day'],
  ])('de un plan y un día borrados lo dicen', (locale, planName, dayLabel) => {
    const lost = session(at(2026, 11, 2), { planId: 'p9', dayId: 'z' });
    expect(sessionPlan(lost, plans)).toEqual({ id: 'p9', name: '', days: [] });
    expect(workoutPlace(lost, plans, locale)).toEqual({ day: undefined, planName, dayLabel });
  });

  it('el nombre de un día es el suyo, «Sin nombre» o el de un día borrado', () => {
    expect(dayName(plan.days[0])).toBe('Día A');
    expect(dayName({ ...plan.days[0], label: '' })).toBe('Sin nombre');
    expect(dayName(undefined)).toBe('Día eliminado');
    expect(dayName(undefined, en)).toBe('Deleted day');
  });

  it('un entreno sin plan guardado cuenta como de un plan borrado', () => {
    const lost = session(at(2026, 11, 2), { planId: undefined });
    expect(sessionPlan(lost, plans)).toEqual({ id: '', name: '', days: [] });
    expect(workoutPlace(lost, plans).planName).toBe('Plan eliminado');
  });

  it.each([
    [undefined, 'Sin nombre'],
    [en, 'Untitled'],
  ])('un plan o un día sin nombre se llaman así', (locale, unnamed) => {
    const blank = { ...plan, name: '', days: [{ ...plan.days[0], label: '' }] };
    const place = workoutPlace(session(at(2026, 11, 2)), [blank], locale);
    expect([place.planName, place.dayLabel]).toEqual([unnamed, unnamed]);
  });
});

describe('workoutExercises', () => {
  const named = (found: ReturnType<typeof workoutExercises>) => found.map(({ exercise }) => exercise.name);

  it('usa el ejercicio y el nombre que tiene hoy el plan del entreno', () => {
    const [first] = workoutExercises(
      session(at(2026, 11, 2), { exercises: { pullup: { 1: done('PC') } }, names: { pullup: 'Nombre antiguo' } }),
      plans,
    );
    expect(first).toEqual({ exercise: plan.days[0].exercises[1], sets: [done('PC')] });
  });

  it('de un ejercicio borrado usa el nombre guardado y no se inventa un objetivo', () => {
    const saved = session(at(2026, 11, 2), {
      exercises: { gone: { 1: done('20'), 2: pending } },
      names: { gone: 'Prensa' },
    });
    expect(workoutExercises(saved, plans)).toEqual([
      { exercise: { id: 'gone', name: 'Prensa', sets: 2, reps: '' }, sets: [done('20')] },
    ]);
  });

  it('el nombre guardado gana al de otro plan con el mismo identificador', () => {
    const saved = session(at(2026, 11, 2), { exercises: { row: { 1: done('40') } }, names: { row: 'Remo con barra' } });
    expect(named(workoutExercises(saved, plans))).toEqual(['Remo con barra']);
  });

  it('sin nombre guardado usa el de otro plan con el mismo identificador', () => {
    const saved = session(at(2026, 11, 2), { exercises: { row: { 1: done('40') } } });
    const [first] = workoutExercises(saved, plans);
    expect(first.exercise).toEqual({ id: 'row', name: 'Remo', sets: 1, reps: '' });
  });

  it.each([
    [undefined, 'Ejercicio eliminado (abcdefgh)'],
    [en, 'Deleted exercise (abcdefgh)'],
  ])('sin ningún nombre dice que está borrado', (locale, name) => {
    const saved = session(at(2026, 11, 2), { exercises: { 'abcdefgh-1234': { 1: done('40') } } });
    expect(named(workoutExercises(saved, plans, locale))).toEqual([name]);
  });

  it.each([
    [undefined, 'Sin nombre'],
    [en, 'Untitled'],
  ])('con un nombre en blanco lo dice', (locale, unnamed) => {
    const saved = session(at(2026, 11, 2), { exercises: { gone: { 1: done('40') } }, names: { gone: '  ' } });
    expect(named(workoutExercises(saved, plans, locale))).toEqual([unnamed]);
  });

  it('sigue el orden en que se guardaron', () => {
    const saved = session(at(2026, 11, 2), { exercises: { pullup: { 1: done('PC') }, squat: { 1: done('60') } } });
    expect(named(workoutExercises(saved, plans))).toEqual(['Dominadas', 'Sentadilla']);
  });

  it('enseña también un ejercicio sin series marcadas', () => {
    const saved = session(at(2026, 11, 2), { exercises: { squat: { 1: pending, 2: pending } } });
    expect(workoutExercises(saved, plans)).toEqual([{ exercise: plan.days[0].exercises[0], sets: [] }]);
  });

  it('salta lo que no tiene ninguna serie que corregir', () => {
    const exercises = { a: null, b: {}, c: { '01': done('1') }, squat: { 1: done('60') } };
    const saved = session(at(2026, 11, 2), { exercises: exercises as unknown as Session['exercises'] });
    expect(named(workoutExercises(saved, plans))).toEqual(['Sentadilla']);
  });

  it('con claves dañadas cuenta cada serie una sola vez y en orden', () => {
    const sets = { 2: done('62'), 1: done('60'), ...({ '01': done('99'), a: done('98') }) };
    const saved = session(at(2026, 11, 2), { exercises: { squat: sets } });
    expect(workoutExercises(saved, plans)[0].sets).toEqual([done('60'), done('62')]);
  });

  it('da los kilos de un entreno en lb y la coma como punto, sin cambiar el entreno', () => {
    const saved = session(at(2026, 11, 2), { unit: 'lb', exercises: { squat: { 1: done('100') } } });
    const typed = session(at(2026, 11, 3), { exercises: { squat: { 1: done('62,5') } } });
    const before = JSON.stringify([saved, typed]);
    expect(workoutExercises(saved, plans)[0].sets).toEqual([done('45.359237')]);
    expect(workoutExercises(typed, plans)[0].sets).toEqual([done('62.5')]);
    expect(JSON.stringify([saved, typed])).toBe(before);
  });
});
