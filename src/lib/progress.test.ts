import { describe, expect, it } from 'vitest';
import {
  exerciseUnit,
  formatDifference,
  formatProgressValue,
  lastWorkout,
  periodAriaLabel,
  periodLabel,
  progressDisplayValue,
  progressSeries,
  progressUnitLabel,
  recentSessions,
} from './progress.ts';
import { allEntries, exerciseEntries } from './exerciseHistory.ts';
import type { Exercise, Session, SetEntry } from './types.ts';

const now = new Date(2026, 9, 21, 12);
const exercise = { id: 'e1', reps: '8' };

const set = (weight: string, reps: string, done = true): SetEntry => ({ weight, reps, done });

const session = (date: Date, sets: SetEntry[], { planId = 'p1', exId = 'e1' } = {}): Session => ({
  planId,
  dayId: 'd1',
  date: date.toISOString(),
  exercises: { [exId]: Object.fromEntries(sets.map((s, i) => [i + 1, s])) },
  notes: {},
});

const entries = (sessions: Session[], id = 'e1') => exerciseEntries(sessions, [], 'p1', { id, name: 'Sentadilla' });

const series = (
  sessions: Session[],
  options: Partial<Parameters<typeof progressSeries>[2]> = {},
  ex: Pick<Exercise, 'reps'> = exercise,
) =>
  progressSeries(entries(sessions), ex, { period: 'week', metric: 'volume', now, ...options });

describe('progressSeries · periodos', () => {
  it('agrupa por semanas de lunes a domingo', () => {
    const result = series([session(new Date(2026, 9, 19, 10), [set('60', '8'), set('60', '8')])]);
    expect(result.periods).toHaveLength(8);
    expect(result.periods[0].start).toEqual(new Date(2026, 7, 31));
    expect(result.periods.at(-1)!.value).toBe(960);
  });

  it('domingo 23:30 cae en la semana anterior', () => {
    const result = series([session(new Date(2026, 9, 18, 23, 30), [set('50', '8')])]);
    expect(result.periods.at(-2)!.value).toBe(400);
    expect(result.periods.at(-1)!.value).toBe(0);
  });

  it('agrupa por meses', () => {
    const result = series([session(new Date(2026, 9, 3, 10), [set('50', '8')])], { period: 'month' });
    expect(result.periods).toHaveLength(6);
    expect(result.periods[0].start).toEqual(new Date(2026, 4, 1));
    expect(result.periods.at(-1)!.value).toBe(400);
  });
});

const lastOf = (
  sessions: Session[],
  options: Partial<Parameters<typeof lastWorkout>[2]> = {},
  ex: Pick<Exercise, 'reps'> = exercise,
) => lastWorkout(entries(sessions), ex, { metric: 'max', ...options });

describe('lastWorkout', () => {
  const log = [
    session(new Date(2026, 9, 5, 10), [set('50', '8')]),
    session(new Date(2026, 9, 12, 10), [set('55', '8'), set('55', '8')]),
    session(new Date(2026, 9, 19, 10), [set('60', '8'), set('62.5', '5')]),
  ];

  it('da el último entreno y el anterior con el peso máximo', () => {
    expect(lastOf(log)).toEqual({
      unit: 'kg',
      date: new Date(2026, 9, 19, 10).toISOString(),
      value: 62.5,
      previous: 55,
      record: true,
    });
  });

  it('con el volumen suma el entreno y no marca récord', () => {
    expect(lastOf(log, { metric: 'volume' })).toMatchObject({ value: 792.5, previous: 880, record: false });
  });

  it('no depende de cuánto hace del último entreno', () => {
    const old = [session(new Date(2024, 0, 8, 10), [set('50', '8')]), session(new Date(2025, 0, 6, 10), [set('55', '8')])];
    expect(lastOf(old)).toMatchObject({ date: new Date(2025, 0, 6, 10).toISOString(), value: 55, previous: 50 });
  });

  it('con un solo entreno no hay anterior', () => {
    expect(lastOf([log[0]])).toMatchObject({ value: 50, previous: null, record: false });
  });

  it('salta los entrenos que valen 0', () => {
    const sessions = [session(new Date(2026, 9, 12, 10), [set('60', '8')]), session(new Date(2026, 9, 19, 10), [set('PC', '10')])];
    expect(lastOf(sessions)).toMatchObject({ unit: 'kg', value: 60, previous: null });
  });

  it('suma dos ejercicios del mismo nombre en un entreno', () => {
    const both: Session = {
      ...session(new Date(2026, 9, 19, 10), [set('60', '8')]),
      exercises: { e1: { 1: set('60', '8') }, e2: { 1: set('50', '8') } },
    };
    const own = [{ session: both, exerciseId: 'e1' }, { session: both, exerciseId: 'e2' }];
    expect(lastWorkout(own, exercise, { metric: 'volume' })).toMatchObject({ value: 880, previous: null });
    expect(lastWorkout(own, exercise, { metric: 'max' })).toMatchObject({ value: 60 });
  });

  it('sin series contadas da null', () => {
    expect(lastOf([])).toBeNull();
    expect(lastOf([session(new Date(2026, 9, 19, 10), [set('60', '8', false)])])).toBeNull();
  });

  it.each([
    ['repeticiones', exercise, 'reps'],
    ['segundos', { reps: '30-45s' }, 's'],
  ] as const)('con peso corporal da las %s del mejor set', (_, ex, unit) => {
    const sessions = [
      session(new Date(2026, 9, 12, 10), [set('PC', '40'), set('PC', '30')]),
      session(new Date(2026, 9, 19, 10), [set('PC', '45'), set('PC', '20')]),
    ];
    expect(lastOf(sessions, {}, ex)).toMatchObject({ unit, value: 45, previous: 40, record: true });
  });
});

describe('progressSeries · series y unidades', () => {
  it('solo cuentan las series hechas y con reps válidas', () => {
    const result = series([session(new Date(2026, 9, 19, 10), [
      set('60', '8'),
      set('60', '8', false),
      set('60', ''),
      set('60', '0'),
    ])]);
    expect(result.periods.at(-1)!.value).toBe(480);
  });

  it('lee la coma decimal', () => {
    expect(series([session(new Date(2026, 9, 19, 10), [set('62,5', '8')])]).periods.at(-1)!.value).toBe(500);
  });

  it('PC no suma en kilos', () => {
    const sessions = [session(new Date(2026, 9, 19, 10), [set('60', '8'), set('PC', '10')])];
    expect(exerciseUnit(entries(sessions), exercise)).toBe('kg');
    expect(series(sessions).periods.at(-1)!.value).toBe(480);
  });

  it('solo peso corporal cuenta repeticiones', () => {
    const sessions = [session(new Date(2026, 9, 19, 10), [set('PC', '10'), set('PC', '8')])];
    expect(exerciseUnit(entries(sessions), exercise)).toBe('reps');
    expect(series(sessions).periods.at(-1)!.value).toBe(18);
    expect(series(sessions, { metric: 'max' }).periods.at(-1)!.value).toBe(10);
  });

  it('objetivo en segundos cuenta segundos', () => {
    const plank = { id: 'e1', reps: '30-45s' };
    const sessions = [session(new Date(2026, 9, 19, 10), [set('PC', '40')])];
    expect(exerciseUnit(entries(sessions), plank)).toBe('s');
    expect(series(sessions, {}, plank)).toMatchObject({ unit: 's' });
    expect(series(sessions, {}, plank).periods.at(-1)!.value).toBe(40);
  });

  it('peso máximo', () => {
    const sessions = [session(new Date(2026, 9, 19, 10), [set('60', '8'), set('70', '5')])];
    expect(series(sessions, { metric: 'max' }).periods.at(-1)!.value).toBe(70);
  });

  it('ignora otros planes y otros ejercicios', () => {
    const result = series([
      session(new Date(2026, 9, 19, 10), [set('60', '8')], { planId: 'p2' }),
      session(new Date(2026, 9, 19, 10), [set('60', '8')], { exId: 'e2' }),
    ]);
    expect(result.periods.at(-1)!.value).toBe(0);
    expect(result.empty).toBe(true);
  });

  it('empty sin series contadas', () => {
    expect(series([]).empty).toBe(true);
    expect(series([session(new Date(2026, 9, 1, 10), [set('60', '8', false)])]).empty).toBe(true);
    expect(series([session(new Date(2025, 0, 1, 10), [set('60', '8')])]).empty).toBe(false);
  });
});

describe('formateadores', () => {
  it('formatProgressValue pone «rep» en singular solo con una repetición', () => {
    expect(formatProgressValue(1, 'reps')).toBe('1 rep');
    expect(formatProgressValue(1, 'reps', { lang: 'en', unit: 'kg' })).toBe('1 rep');
    expect(formatProgressValue(0, 'reps')).toBe('0 reps');
    expect(formatProgressValue(2, 'reps')).toBe('2 reps');
    expect(formatProgressValue(1, 's')).toBe('1 s');
  });

  it('formatProgressValue', () => {
    expect(formatProgressValue(1080, 'kg')).toBe('1.080 kg');
    expect(formatProgressValue(32, 'reps')).toBe('32 reps');
    expect(formatProgressValue(150, 's')).toBe('150 s');
  });

  it('periodLabel', () => {
    expect(periodLabel(new Date(2026, 9, 5), new Date(2026, 8, 28), 'week')).toBe('5 oct');
    expect(periodLabel(new Date(2026, 9, 12), new Date(2026, 9, 5), 'week')).toBe('12');
    expect(periodLabel(new Date(2026, 9, 1), null, 'month')).toBe('oct');
  });

  it('periodAriaLabel', () => {
    expect(periodAriaLabel(new Date(2026, 9, 5), 'week')).toBe('Semana del 5 oct');
    expect(periodAriaLabel(new Date(2026, 9, 1), 'month')).toBe('octubre de 2026');
  });
});

describe('formatDifference', () => {
  const es = { lang: 'es', unit: 'kg' } as const;
  const en = { lang: 'en', unit: 'kg' } as const;
  const enLb = { lang: 'en', unit: 'lb' } as const;

  it('el peso máximo sube o baja en kilos', () => {
    expect(formatDifference(62.5, 60, 'kg', es, 'max')).toEqual({ trend: 'up', text: '▲ 2,5 kg' });
    expect(formatDifference(60, 62.5, 'kg', es, 'max')).toEqual({ trend: 'down', text: '▼ 2,5 kg' });
    expect(formatDifference(62.5, 60, 'kg', en, 'max')).toEqual({ trend: 'up', text: '▲ 2.5 kg' });
  });

  it('el peso máximo se queda igual con menos de 0,1 kg o con el mismo número a la vista', () => {
    expect(formatDifference(5.099, 5, 'kg', es, 'max')).toEqual({ trend: 'flat', text: null });
    expect(formatDifference(5, 5.099, 'kg', es, 'max')).toEqual({ trend: 'flat', text: null });
    expect(formatDifference(60.4, 60, 'kg', enLb, 'max')).toEqual({ trend: 'flat', text: null });
    expect(formatDifference(60.4, 60, 'kg', es, 'max')).toEqual({ trend: 'up', text: '▲ 0,4 kg' });
  });

  it('el peso máximo en libras se da en libras', () => {
    expect(formatDifference(62.5, 60, 'kg', enLb, 'max')).toEqual({ trend: 'up', text: '▲ 5 lb' });
  });

  it('el volumen se da en la unidad del idioma con un decimal', () => {
    expect(formatDifference(2500, 1000, 'kg', es)).toEqual({ trend: 'up', text: '▲ 1.500 kg' });
    expect(formatDifference(1000, 2500, 'kg', en)).toEqual({ trend: 'down', text: '▼ 1,500 kg' });
    expect(formatDifference(1000, 500, 'kg', enLb)).toEqual({ trend: 'up', text: '▲ 1,102.3 lb' });
    expect(formatDifference(1000, 1000, 'kg', es)).toEqual({ trend: 'flat', text: null });
  });

  it('una sola repetición va en singular', () => {
    expect(formatDifference(11, 10, 'reps', es, 'max')).toEqual({ trend: 'up', text: '▲ 1 rep' });
    expect(formatDifference(10, 11, 'reps', en, 'max')).toEqual({ trend: 'down', text: '▼ 1 rep' });
    expect(formatDifference(5, 6, 's', es, 'max')).toEqual({ trend: 'down', text: '▼ 1 s' });
  });

  it('las repeticiones y los segundos se dan tal cual', () => {
    expect(formatDifference(12, 10, 'reps', es, 'max')).toEqual({ trend: 'up', text: '▲ 2 reps' });
    expect(formatDifference(10, 8, 'reps', en, 'max')).toEqual({ trend: 'up', text: '▲ 2 reps' });
    expect(formatDifference(35, 40, 's', es, 'max')).toEqual({ trend: 'down', text: '▼ 5 s' });
    expect(formatDifference(40, 40, 's', es, 'max')).toEqual({ trend: 'flat', text: null });
  });
});

describe('recentSessions', () => {
  const log = [
    session(new Date(2026, 9, 5, 10), [set('50', '8'), set('50', '7', false)]),
    session(new Date(2026, 9, 19, 10), [set('60', '8')]),
    session(new Date(2026, 9, 12, 10), [set('55', '8')]),
    session(new Date(2026, 9, 20, 10), [set('99', '8')], { planId: 'p2' }),
    session(new Date(2026, 9, 20, 11), [set('60', '8', false)]),
  ];

  it('devuelve las últimas del plan, la más reciente primero, solo con series hechas', () => {
    const recent = recentSessions(entries(log));
    expect(recent.map(r => r.sets[0].weight)).toEqual(['60', '55', '50']);
    expect(recent[2].sets).toHaveLength(1);
  });

  it('respeta el límite', () => {
    expect(recentSessions(entries(log), 2)).toHaveLength(2);
    expect(recentSessions(entries(log, 'zz'))).toEqual([]);
  });

  it('devuelve hasta 10 y con cada una su entreno', () => {
    const many = Array.from({ length: 12 }, (_, i) => session(new Date(2026, 8, i + 1, 10), [set(String(i), '8')]));
    const recent = recentSessions(entries(many));
    expect(recent).toHaveLength(10);
    expect(recent[0].session).toBe(many[11]);
    expect(recent[9].session).toBe(many[2]);
  });
});

describe('progreso en inglés y en libras', () => {
  const en = { lang: 'en', unit: 'kg' } as const;
  const enLb = { lang: 'en', unit: 'lb' } as const;

  it('formatea con el separador del idioma', () => {
    expect(formatProgressValue(1080, 'kg', en)).toBe('1,080 kg');
    expect(formatProgressValue(1080, 'kg')).toBe('1.080 kg');
    expect(formatProgressValue(12, 'reps', en)).toBe('12 reps');
  });

  it('el peso máximo se redondea a discos y el volumen se convierte', () => {
    expect(formatProgressValue(62.5, 'kg', enLb, 'max')).toBe('137.5 lb');
    expect(formatProgressValue(1000, 'kg', enLb, 'volume')).toBe('2,204.6 lb');
    expect(progressDisplayValue(0, 'kg', enLb, 'max')).toBe(0);
    expect(progressDisplayValue(30, 's', enLb, 'max')).toBe(30);
    expect(progressUnitLabel('kg', enLb)).toBe('lb');
    expect(progressUnitLabel('reps', enLb)).toBe('reps');
  });

  it('las etiquetas de periodo siguen el idioma', () => {
    const monday = new Date(2026, 9, 5);
    expect(periodAriaLabel(monday, 'week', en)).toBe('Week of Oct 5');
    expect(periodAriaLabel(monday, 'month', en)).toBe('October 2026');
    expect(periodLabel(monday, null, 'week', en)).toBe('Oct 5');
    expect(periodLabel(monday, null, 'month', en)).toBe('Oct');
    expect(periodAriaLabel(monday, 'week')).toBe('Semana del 5 oct');
  });
});

describe('progreso con entrenos en kg y en lb', () => {
  const inLb = (date: Date, sets: SetEntry[]): Session => ({ ...session(date, sets), unit: 'lb' });
  const log = [
    session(new Date(2026, 9, 13, 10), [set('62.5', '8')]),
    inLb(new Date(2026, 9, 19, 10), [set('140', '8')]),
  ];
  const enLb = { lang: 'en', unit: 'lb' } as const;
  const enKg = { lang: 'en', unit: 'kg' } as const;

  it('peso máximo y volumen salen en la unidad elegida', () => {
    const max = lastOf(log)!;
    expect(formatProgressValue(max.value, max.unit, enLb, 'max')).toBe('140 lb');
    expect(formatProgressValue(max.value, max.unit, enKg, 'max')).toBe('63.5 kg');
    expect(formatProgressValue(max.previous!, max.unit, enLb, 'max')).toBe('137.5 lb');
    expect(formatProgressValue(max.previous!, max.unit, enKg, 'max')).toBe('62.5 kg');
    expect(formatDifference(max.value, max.previous!, max.unit, enLb, 'max')).toEqual({ trend: 'up', text: '▲ 2.5 lb' });
    expect(formatDifference(max.value, max.previous!, max.unit, enKg, 'max')).toEqual({ trend: 'up', text: '▲ 1 kg' });
    const volume = lastOf(log, { metric: 'volume' })!;
    expect(formatProgressValue(volume.value, volume.unit, enLb)).toBe('1,120 lb');
    expect(formatProgressValue(volume.value, volume.unit, enKg)).toBe('508 kg');
    expect(formatProgressValue(volume.previous!, volume.unit, enKg)).toBe('500 kg');
    expect(formatDifference(volume.value, volume.previous!, volume.unit, enKg)).toEqual({ trend: 'up', text: '▲ 8 kg' });
  });

  it('las sesiones recientes salen en kg desde cualquier unidad', () => {
    expect(recentSessions(entries(log)).map(r => r.sets[0].weight)).toEqual(['63.5029318', '62.5']);
  });

  const lastWeek = (weight: string, unit: 'kg' | 'lb' = 'kg'): Session =>
    ({ ...session(new Date(2026, 9, 13, 10), [set(weight, '8')]), unit });
  const thisWeek = (weight: string, unit: 'kg' | 'lb' = 'kg'): Session =>
    ({ ...session(new Date(2026, 9, 19, 10), [set(weight, '8')]), unit });

  const topTrend = (previous: Session, current: Session, unit: 'kg' | 'lb') => {
    const last = lastOf([previous, current], { displayUnit: unit })!;
    return formatDifference(last.value, last.previous!, last.unit, { lang: 'es', unit }, 'max').trend;
  };

  it('el peso máximo no cambia con menos de 0,1 kg de diferencia', () => {
    expect(topTrend(lastWeek('5'), thisWeek('5.099'), 'kg')).toBe('flat');
    expect(topTrend(lastWeek('5.099'), thisWeek('5'), 'kg')).toBe('flat');
  });

  it('el peso máximo no cambia si se ve el mismo número', () => {
    expect(topTrend(lastWeek('35', 'lb'), thisWeek('16'), 'kg')).toBe('flat');
    expect(topTrend(lastWeek('60'), thisWeek('60.4'), 'lb')).toBe('flat');
    expect(topTrend(lastWeek('60'), thisWeek('60.4'), 'kg')).toBe('up');
  });

  it('por encima del margen el peso máximo sube o baja', () => {
    expect(topTrend(lastWeek('5'), thisWeek('5.1'), 'kg')).toBe('up');
    expect(topTrend(lastWeek('62.5'), thisWeek('140', 'lb'), 'kg')).toBe('up');
    expect(topTrend(lastWeek('140', 'lb'), thisWeek('62.5'), 'lb')).toBe('down');
  });

  it('el margen no se aplica al volumen ni a las repeticiones', () => {
    const volume = lastOf([lastWeek('5'), thisWeek('5.099')], { metric: 'volume' })!;
    expect(formatDifference(volume.value, volume.previous!, volume.unit, undefined, 'volume')).toEqual({ trend: 'up', text: '▲ 0,8 kg' });
    const reps = lastOf([
      session(new Date(2026, 9, 13, 10), [set('', '200')]),
      session(new Date(2026, 9, 19, 10), [set('', '201')]),
    ])!;
    expect(formatDifference(reps.value, reps.previous!, reps.unit, undefined, 'max')).toEqual({ trend: 'up', text: '▲ 1 rep' });
  });
});

describe('lastWorkout · récord', () => {
  const earlier = session(new Date(2026, 9, 13, 10), [set('60', '8')]);
  const later = (weight: string, reps = '8', day = 19) => session(new Date(2026, 9, day, 10), [set(weight, reps)]);
  const record = (
    sessions: Session[],
    options: Partial<Parameters<typeof lastWorkout>[2]> = {},
    ex: Pick<Exercise, 'reps'> = exercise,
  ) => lastOf(sessions, options, ex)?.record;

  it('con peso máximo marca el récord del último entreno', () => {
    expect(record([earlier, later('62.5')])).toBe(true);
  });

  it('no lo marca junto al volumen', () => {
    expect(record([earlier, later('62.5')], { metric: 'volume' })).toBe(false);
  });

  it('lo marca aunque el último entreno sea de otra semana', () => {
    expect(record([earlier, later('62.5', '8', 14)])).toBe(true);
  });

  it('el primer entreno no es récord', () => {
    expect(record([later('62.5')])).toBe(false);
  });

  it('solo cuenta el último entreno', () => {
    expect(record([earlier, later('65'), later('62.5', '8', 20)])).toBe(false);
  });

  it('tras un récord, un entreno con menos no lo es', () => {
    const log = [session(new Date(2026, 9, 6, 10), [set('60', '8')]), session(new Date(2026, 9, 13, 10), [set('65', '8')]), later('62.5')];
    expect(record(log)).toBe(false);
  });

  it('sin subir no hay récord', () => {
    expect(record([earlier, later('60')])).toBe(false);
  });

  it.each([
    ['repeticiones', exercise],
    ['segundos', { reps: '30-45s' }],
  ])('con peso corporal marca más %s', (_, ex) => {
    const before = session(new Date(2026, 9, 13, 10), [set('PC', '40')]);
    expect(record([before, later('PC', '41')], {}, ex)).toBe(true);
    expect(record([before, later('PC', '40')], {}, ex)).toBe(false);
    expect(record([before, later('PC', '41')], { metric: 'volume' }, ex)).toBe(false);
  });

  it('junto a la cifra en kilos no marca un récord de repeticiones', () => {
    const before = session(new Date(2026, 9, 13, 10), [set('PC', '11'), set('10', '5')]);
    expect(lastOf([before, later('PC', '12')])).toMatchObject({ unit: 'kg', value: 10, record: false });
  });

  it('junto a la cifra en kilos tampoco, aunque el entreno lleve peso sin récord', () => {
    const before = session(new Date(2026, 9, 13, 10), [set('PC', '11'), set('10', '5')]);
    const mixed = session(new Date(2026, 9, 19, 10), [set('PC', '12'), set('5', '5')]);
    expect(lastOf([before, mixed])).toMatchObject({ unit: 'kg', value: 5, record: false });
  });

  it('60,4 tras 60 es récord en kg y no en lb', () => {
    const log = [earlier, later('60.4')];
    expect(record(log, { displayUnit: 'kg' })).toBe(true);
    expect(record(log, { displayUnit: 'lb' })).toBe(false);
    expect(record(log)).toBe(true);
  });

  it('marca récord en el primer entreno de un plan duplicado si supera al plan viejo', () => {
    const squat = { id: 'x1', name: 'Sentadilla' };
    const sessions: Session[] = [
      { ...session(new Date(2026, 9, 12, 10), [set('60', '8')], { planId: 'p1' }), names: { e1: 'Sentadilla' } },
      { ...session(new Date(2026, 9, 19, 10), [set('62.5', '8')], { planId: 'p2', exId: 'x1' }), names: { x1: 'Sentadilla' } },
    ];
    expect(lastWorkout(exerciseEntries(sessions, [], 'p2', squat), exercise, {
      metric: 'max',
      history: allEntries(sessions, [], 'p2', squat),
    })).toMatchObject({ value: 62.5, previous: null, record: true });
  });

  it('compara con un historial más amplio que el que dibuja', () => {
    const original = session(new Date(2026, 9, 6, 10), [set('100', '8')]);
    const copy = [
      session(new Date(2026, 9, 13, 10), [set('60', '8')], { planId: 'p2' }),
      session(new Date(2026, 9, 19, 10), [set('62.5', '8')], { planId: 'p2' }),
    ];
    const toEntry = (logged: Session) => ({ session: logged, exerciseId: 'e1' });
    const own = copy.map(toEntry);
    expect(lastWorkout(own, exercise, { metric: 'max' })!.record).toBe(true);
    expect(lastWorkout(own, exercise, { metric: 'max', history: [toEntry(original), ...own] })!.record).toBe(false);
  });
});

describe('lastWorkout · el récord es la cifra de al lado', () => {
  const named = (date: Date, sets: SetEntry[], where: { planId?: string; exId?: string } = {}): Session => ({
    ...session(date, sets, where),
    names: { [where.exId ?? 'e1']: 'Sentadilla' },
  });

  const shown = (sessions: Session[], planId = 'p1', id = 'e1') => {
    const squat = { id, name: 'Sentadilla' };
    return lastWorkout(exerciseEntries(sessions, [], planId, squat), exercise, {
      metric: 'max',
      history: allEntries(sessions, [], planId, squat),
    });
  };

  const lastWeek = named(new Date(2026, 9, 13, 10), [set('60', '8')]);
  const monday = named(new Date(2026, 9, 19, 10), [set('65', '8')]);

  it.each([
    ['otro día del mismo plan', { planId: 'p1', exId: 'e3' }],
    ['un plan duplicado', { planId: 'p2', exId: 'x1' }],
  ])('no lo marca si ya se ha superado en %s', (_, where) => {
    const sessions = [lastWeek, monday, named(new Date(2026, 9, 20, 10), [set('70', '8')], where)];
    expect(shown(sessions)).toMatchObject({ value: 65, record: false });
    expect(shown(sessions, where.planId, where.exId)).toMatchObject({ value: 70, record: true });
  });

  it.each(['62.5', '65', '65.05'])('lo mantiene si después en otro día se hacen %s kg, que no son récord', (weight) => {
    const other = named(new Date(2026, 9, 20, 10), [set(weight, '8')], { exId: 'e3' });
    expect(shown([lastWeek, monday, other])).toMatchObject({ value: 65, record: true });
  });

  it.each([
    ['40', 40, false],
    ['12', 12, true],
    ['5', 12, true],
  ])('con una serie sin peso de %s reps que no cuenta, la cifra es %i y la etiqueta %s', (reps, value, record) => {
    const sessions = [
      named(new Date(2026, 9, 6, 10), [set('60', '8')], { exId: 'e3' }),
      named(new Date(2026, 9, 13, 10), [set('PC', '11')]),
      named(new Date(2026, 9, 19, 10), [set('PC', '12'), set('', reps)]),
    ];
    expect(shown(sessions)).toMatchObject({ unit: 'reps', value, record });
  });

  it.each([
    ['15', false],
    ['12', true],
    ['5', true],
  ])('con %s reps en otro día que además hizo récord de peso, la etiqueta de las repeticiones es %s', (reps, record) => {
    const sessions = [
      named(new Date(2026, 9, 6, 10), [set('60', '8')], { exId: 'e3' }),
      named(new Date(2026, 9, 13, 10), [set('PC', '11')]),
      named(new Date(2026, 9, 19, 10), [set('PC', '12')]),
      named(new Date(2026, 9, 20, 10), [set('70', '5'), set('PC', reps)], { exId: 'e3' }),
    ];
    expect(shown(sessions)).toMatchObject({ unit: 'reps', value: 12, record });
    expect(shown(sessions, 'p1', 'e3')).toMatchObject({ unit: 'kg', value: 70, record: true });
  });

  it('no marca unas repeticiones si otro entreno posterior tiene una cifra mayor que no es récord', () => {
    const sessions = [
      named(new Date(2026, 9, 6, 10), [set('60', '8')], { exId: 'e3' }),
      named(new Date(2026, 9, 13, 10), [set('PC', '11')]),
      named(new Date(2026, 9, 19, 10), [set('PC', '12')]),
      named(new Date(2026, 9, 20, 10), [set('', '40')]),
    ];
    expect(shown(sessions)).toMatchObject({ unit: 'reps', value: 40, record: false });
  });
});
