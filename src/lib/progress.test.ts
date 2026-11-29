import { describe, expect, it } from 'vitest';
import {
  exerciseUnit,
  formatChange,
  formatProgressValue,
  periodAriaLabel,
  periodLabel,
  progressDisplayValue,
  progressSeries,
  progressUnitLabel,
  recentSessions,
} from './progress.ts';
import { exerciseEntries } from './exerciseHistory.ts';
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

describe('progressSeries · cambio', () => {
  it('compara con el mismo tramo de la semana anterior', () => {
    const result = series([
      session(new Date(2026, 9, 13, 10), [set('50', '8')]),
      session(new Date(2026, 9, 15, 10), [set('50', '8')]),
      session(new Date(2026, 9, 19, 10), [set('60', '8')]),
    ]);
    expect(result.previous).toBe(400);
    expect(result.current).toBe(480);
    expect(result.change).toBe(20);
    expect(result.periods.at(-2)!.value).toBe(800);
  });

  it('mes anterior más corto', () => {
    const result = series(
      [
        session(new Date(2026, 1, 27, 10), [set('50', '8')]),
        session(new Date(2026, 2, 2, 10), [set('60', '8')]),
      ],
      { period: 'month', now: new Date(2026, 2, 31, 12) },
    );
    expect(result.previous).toBe(400);
    expect(result.change).toBe(20);
  });

  it('el último día del mes anterior más corto cuenta entero', () => {
    const result = series(
      [
        session(new Date(2026, 1, 28, 20), [set('50', '8')]),
        session(new Date(2026, 2, 2, 10), [set('60', '8')]),
      ],
      { period: 'month', now: new Date(2026, 2, 31, 12) },
    );
    expect(result.previous).toBe(400);
    expect(result.change).toBe(20);
  });

  it('sin cambio si el periodo actual está vacío o el tramo anterior vale 0', () => {
    expect(series([session(new Date(2026, 9, 13, 10), [set('50', '8')])]).change).toBeNull();
    expect(series([session(new Date(2026, 9, 19, 10), [set('50', '8')])]).change).toBeNull();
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
    expect(result.current).toBe(480);
  });

  it('lee la coma decimal', () => {
    expect(series([session(new Date(2026, 9, 19, 10), [set('62,5', '8')])]).current).toBe(500);
  });

  it('PC no suma en kilos', () => {
    const sessions = [session(new Date(2026, 9, 19, 10), [set('60', '8'), set('PC', '10')])];
    expect(exerciseUnit(entries(sessions), exercise)).toBe('kg');
    expect(series(sessions).current).toBe(480);
  });

  it('solo peso corporal cuenta repeticiones', () => {
    const sessions = [session(new Date(2026, 9, 19, 10), [set('PC', '10'), set('PC', '8')])];
    expect(exerciseUnit(entries(sessions), exercise)).toBe('reps');
    expect(series(sessions).current).toBe(18);
    expect(series(sessions, { metric: 'max' }).current).toBe(10);
  });

  it('objetivo en segundos cuenta segundos', () => {
    const plank = { id: 'e1', reps: '30-45s' };
    const sessions = [session(new Date(2026, 9, 19, 10), [set('PC', '40')])];
    expect(exerciseUnit(entries(sessions), plank)).toBe('s');
    expect(series(sessions, {}, plank)).toMatchObject({ unit: 's', current: 40 });
  });

  it('peso máximo', () => {
    const sessions = [session(new Date(2026, 9, 19, 10), [set('60', '8'), set('70', '5')])];
    expect(series(sessions, { metric: 'max' }).current).toBe(70);
  });

  it('ignora otros planes y otros ejercicios', () => {
    const result = series([
      session(new Date(2026, 9, 19, 10), [set('60', '8')], { planId: 'p2' }),
      session(new Date(2026, 9, 19, 10), [set('60', '8')], { exId: 'e2' }),
    ]);
    expect(result.current).toBe(0);
    expect(result.empty).toBe(true);
  });

  it('empty sin series contadas', () => {
    expect(series([]).empty).toBe(true);
    expect(series([session(new Date(2026, 9, 1, 10), [set('60', '8', false)])]).empty).toBe(true);
    expect(series([session(new Date(2025, 0, 1, 10), [set('60', '8')])]).empty).toBe(false);
  });
});

describe('formateadores', () => {
  it('formatProgressValue', () => {
    expect(formatProgressValue(1080, 'kg')).toBe('1.080 kg');
    expect(formatProgressValue(32, 'reps')).toBe('32 reps');
    expect(formatProgressValue(150, 's')).toBe('150 s');
  });

  it('formatChange', () => {
    expect(formatChange(20)).toBe('▲ 20 %');
    expect(formatChange(-4)).toBe('▼ 4 %');
    expect(formatChange(0)).toBe('= 0 %');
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

  it('el cambio lleva el porcentaje del idioma', () => {
    expect(formatChange(47, en)).toBe('▲ 47%');
    expect(formatChange(-65, en)).toBe('▼ 65%');
    expect(formatChange(0, en)).toBe('= 0%');
    expect(formatChange(47)).toBe('▲ 47 %');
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
    const max = series(log, { metric: 'max' });
    expect(formatProgressValue(max.current, max.unit, enLb, 'max')).toBe('140 lb');
    expect(formatProgressValue(max.current, max.unit, enKg, 'max')).toBe('63.5 kg');
    expect(formatProgressValue(max.previous, max.unit, enLb, 'max')).toBe('137.5 lb');
    expect(formatProgressValue(max.previous, max.unit, enKg, 'max')).toBe('62.5 kg');
    const volume = series(log);
    expect(formatProgressValue(volume.current, volume.unit, enLb)).toBe('1,120 lb');
    expect(formatProgressValue(volume.current, volume.unit, enKg)).toBe('508 kg');
    expect(formatProgressValue(volume.previous, volume.unit, enKg)).toBe('500 kg');
    expect(volume.change).toBe(2);
  });

  it('las sesiones recientes salen en kg desde cualquier unidad', () => {
    expect(recentSessions(entries(log)).map(r => r.sets[0].weight)).toEqual(['63.5029318', '62.5']);
  });

  const topChange = (previous: Session, current: Session, displayUnit: 'kg' | 'lb') =>
    series([previous, current], { metric: 'max', displayUnit }).change;

  const lastWeek = (weight: string, unit: 'kg' | 'lb' = 'kg'): Session =>
    ({ ...session(new Date(2026, 9, 13, 10), [set(weight, '8')]), unit });
  const thisWeek = (weight: string, unit: 'kg' | 'lb' = 'kg'): Session =>
    ({ ...session(new Date(2026, 9, 19, 10), [set(weight, '8')]), unit });

  it('el peso máximo no cambia con menos de 0,1 kg de diferencia', () => {
    expect(topChange(lastWeek('5'), thisWeek('5.099'), 'kg')).toBe(0);
    expect(topChange(lastWeek('5.099'), thisWeek('5'), 'kg')).toBe(0);
  });

  it('el peso máximo no cambia si se ve el mismo número', () => {
    expect(topChange(lastWeek('35', 'lb'), thisWeek('16'), 'kg')).toBe(0);
    expect(topChange(lastWeek('60'), thisWeek('60.4'), 'lb')).toBe(0);
    expect(topChange(lastWeek('60'), thisWeek('60.4'), 'kg')).toBe(1);
  });

  it('sin unidad indicada compara como en kg', () => {
    expect(series([lastWeek('35', 'lb'), thisWeek('16')], { metric: 'max' }).change).toBe(0);
  });

  it('por encima del margen el cambio del peso máximo es el de siempre', () => {
    expect(topChange(lastWeek('5'), thisWeek('5.1'), 'kg')).toBe(2);
    expect(topChange(lastWeek('62.5'), thisWeek('140', 'lb'), 'kg')).toBe(2);
    expect(topChange(lastWeek('140', 'lb'), thisWeek('62.5'), 'lb')).toBe(-2);
  });

  it('el margen no se aplica al volumen ni a las repeticiones', () => {
    expect(series([lastWeek('5'), thisWeek('5.099')], { metric: 'volume' }).change).toBe(2);
    expect(series([
      session(new Date(2026, 9, 13, 10), [set('', '200')]),
      session(new Date(2026, 9, 19, 10), [set('', '201')]),
    ], { metric: 'max' }).change).toBe(1);
  });
});
