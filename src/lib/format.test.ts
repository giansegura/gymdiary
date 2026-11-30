import { describe, expect, it } from 'vitest';
import {
  formatDayAgo,
  formatLongDate,
  formatRest,
  formatSavedDate,
  formatSet,
  formatSets,
  formatShortDate,
  formatWeight,
  formatWeightGain,
  daysAgo,
} from './format.ts';
import { toStoredWeight } from './units.ts';

describe('formatWeight', () => {
  it('lee un peso guardado con coma', () => {
    expect(formatWeight('62,5')).toBe('62,5 kg');
    expect(formatWeight('62,5', { lang: 'en', unit: 'kg' })).toBe('62.5 kg');
    expect(formatWeight('62,5', { lang: 'en', unit: 'lb' })).toBe('137.5 lb');
  });

  it('formatea kilos con coma decimal', () => {
    expect(formatWeight('62.5')).toBe('62,5 kg');
    expect(formatWeight('0')).toBe('0 kg');
  });

  it('respeta peso corporal', () => {
    expect(formatWeight('PC')).toBe('PC');
  });

  it('devuelve null si no es un número', () => {
    expect(formatWeight('')).toBeNull();
    expect(formatWeight('abc')).toBeNull();
    expect(formatWeight(undefined)).toBeNull();
  });
});

describe('fechas cortas', () => {
  const tuesday = new Date(2026, 10, 17, 12);

  it('día de la semana, día y mes sin puntos ni comas', () => {
    expect(formatShortDate(tuesday)).toBe('mar 17 nov');
    expect(formatLongDate(tuesday)).toBe('martes 17 nov');
  });

  it('hoy, ayer o la fecha', () => {
    expect(formatDayAgo(new Date(2026, 10, 17, 8).toISOString(), tuesday)).toBe('hoy');
    expect(formatDayAgo(new Date(2026, 10, 16, 23).toISOString(), tuesday)).toBe('ayer');
    expect(formatDayAgo(new Date(2026, 10, 10, 10).toISOString(), tuesday)).toBe('mar 10 nov');
  });
});

describe('fechas de un entreno guardado', () => {
  const now = new Date(2026, 10, 26, 12);
  const thisYear = new Date(2026, 0, 5, 12);
  const lastYear = new Date(2025, 10, 17, 12);
  const english = { lang: 'en' as const, unit: 'kg' as const };

  it('de este año no lleva el año', () => {
    expect(formatSavedDate(thisYear, now)).toBe('lun 5 ene');
    expect(formatSavedDate(thisYear, now, english)).toBe('Mon, Jan 5');
  });

  it('de otro año lo lleva', () => {
    expect(formatSavedDate(lastYear, now)).toBe('lun 17 nov 2025');
    expect(formatSavedDate(lastYear, now, english)).toBe('Mon, Nov 17, 2025');
    expect(formatSavedDate(new Date(2027, 0, 4, 12), now)).toBe('lun 4 ene 2027');
  });

  it('una fecha ilegible es una raya', () => {
    const unreadable = new Date('sin fecha');
    expect(formatSavedDate(unreadable, now)).toBe('—');
    expect(formatSavedDate(unreadable, now, english)).toBe('—');
    expect(formatShortDate(unreadable)).toBe('—');
  });
});

describe('formatRest', () => {
  it.each([[45, '0:45'], [60, '1:00'], [150, '2:30']])('%i s → %s', (seconds, text) => {
    expect(formatRest(seconds)).toBe(text);
  });
});

describe('formatSet y formatSets', () => {
  it('una serie con peso y repeticiones', () => {
    expect(formatSet({ weight: '57.5', reps: '7' })).toBe('57,5 kg × 7');
    expect(formatSet({ weight: 'PC', reps: '12' })).toBe('PC × 12');
    expect(formatSet({ weight: '', reps: '' })).toBe('— × —');
    expect(formatSet(undefined)).toBe('— × —');
  });

  it('agrupa las series que comparten peso', () => {
    const sets = [{ weight: '60', reps: '6' }, { weight: '60', reps: '6' }, { weight: '60', reps: '5' }];
    expect(formatSets(sets)).toBe('60 kg × 6 · 6 · 5');
  });

  it('las separa si el peso cambia', () => {
    expect(formatSets([{ weight: '70', reps: '5' }, { weight: '60', reps: '7' }])).toBe('70 kg × 5 · 60 kg × 7');
    expect(formatSets([])).toBe('');
  });
});

describe('en inglés y en libras', () => {
  const en = { lang: 'en', unit: 'kg' } as const;
  const enLb = { lang: 'en', unit: 'lb' } as const;
  const esLb = { lang: 'es', unit: 'lb' } as const;
  const tuesday = new Date(2026, 10, 17, 12);

  it('el peso usa el separador decimal del idioma', () => {
    expect(formatWeight('62.5', en)).toBe('62.5 kg');
    expect(formatWeight('1234.5', en)).toBe('1,234.5 kg');
    expect(formatWeight('PC', en)).toBe('BW');
  });

  it('convierte a lb redondeando a discos reales', () => {
    expect(formatWeight('62.5', enLb)).toBe('137.5 lb');
    expect(formatWeight('62.5', esLb)).toBe('137,5 lb');
    expect(formatWeight('63.5029318', enLb)).toBe('140 lb');
    expect(formatWeight('PC', esLb)).toBe('PC');
    expect(formatWeight('abc', enLb)).toBeNull();
  });

  it('las fechas siguen el idioma', () => {
    expect(formatShortDate(tuesday, en)).toBe('Tue, Nov 17');
    expect(formatLongDate(tuesday, en)).toBe('Tuesday, Nov 17');
  });

  it('hoy, ayer o la fecha en inglés', () => {
    expect(formatDayAgo(new Date(2026, 10, 17, 8).toISOString(), tuesday, en)).toBe('today');
    expect(formatDayAgo(new Date(2026, 10, 16, 23).toISOString(), tuesday, en)).toBe('yesterday');
    expect(formatDayAgo(new Date(2026, 10, 10, 10).toISOString(), tuesday, en)).toBe('Tue, Nov 10');
  });

  it('daysAgo cuenta días de calendario', () => {
    expect(daysAgo(new Date(2026, 10, 17, 1).toISOString(), tuesday)).toBe(0);
    expect(daysAgo(new Date(2026, 10, 16, 23).toISOString(), tuesday)).toBe(1);
    expect(daysAgo(new Date(2026, 10, 10, 10).toISOString(), tuesday)).toBe(7);
  });

  it('las series llevan la unidad y BW en inglés', () => {
    expect(formatSet({ weight: 'PC', reps: '12' }, en)).toBe('BW × 12');
    expect(formatSet({ weight: '60', reps: '8' }, enLb)).toBe('132.5 lb × 8');
    expect(formatSets([{ weight: '60', reps: '6' }, { weight: '60', reps: '5' }], enLb)).toBe('132.5 lb × 6 · 5');
  });

  it('no hay subida si es menor de 0,1 kg ni si lo que se ve no sube', () => {
    expect(formatWeightGain(62.504, 62.5)).toBeNull();
    expect(formatWeightGain(62.5, 62.5)).toBeNull();
    expect(formatWeightGain(Number(toStoredWeight('132.5', 'lb')), 60, enLb)).toBeNull();
    expect(formatWeightGain(Number(toStoredWeight('60.9', 'kg')), Number(toStoredWeight('134', 'lb')))).toBeNull();
  });

  it('no dice que ha subido un peso que baja aunque se vea un número mayor', () => {
    expect(formatWeightGain(Number(toStoredWeight('133.1', 'lb')), 60.5, enLb)).toBeNull();
    expect(formatWeightGain(Number(toStoredWeight('132.85', 'lb')), 60.4)).toBeNull();
  });

  it('la subida entre dos pesos se calcula en la unidad que se ve', () => {
    expect(formatWeightGain(65, 62.5)).toBe('2,5 kg');
    expect(formatWeightGain(62.6, 62.5)).toBe('0,1 kg');
    expect(formatWeightGain(Number(toStoredWeight('139', 'lb')), 62.5, enLb)).toBe('1.5 lb');
  });
});
