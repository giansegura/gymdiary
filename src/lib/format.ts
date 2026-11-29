import type { SetEntry } from './types.ts';
import { LOCALE_TAG } from '../i18n/langs.ts';
import { DEFAULT_LOCALE, textsOf, type Locale } from '../i18n/locale.ts';
import { MIN_GAIN_KG, displayWeight } from './units.ts';

const weightNumber = (value: number, { lang }: Locale) =>
  new Intl.NumberFormat(LOCALE_TAG[lang], { maximumFractionDigits: 2 }).format(value);

export const formatWeight = (value: string | number | undefined, locale: Locale = DEFAULT_LOCALE) => {
  if (value === 'PC') return textsOf(locale).common.bodyWeight;
  const kg = parseFloat(String(value ?? ''));
  return Number.isNaN(kg) ? null : `${weightNumber(displayWeight(kg, locale.unit), locale)} ${locale.unit}`;
};

const GAIN_TOLERANCE = 1e-6;

export const formatWeightGain = (nowKg: number, beforeKg: number, locale: Locale = DEFAULT_LOCALE) => {
  if (nowKg - beforeKg < MIN_GAIN_KG - GAIN_TOLERANCE) return null;
  const shown = displayWeight(nowKg, locale.unit) - displayWeight(beforeKg, locale.unit);
  return shown > 0 ? `${weightNumber(shown, locale)} ${locale.unit}` : null;
};

const MISSING = '—';

const clean = (text: string) => text.replace(/[.,]/g, '');

const part = (date: Date, options: Intl.DateTimeFormatOptions) => clean(date.toLocaleDateString('es-ES', options));

const spanishDate = (date: Date, weekday: 'short' | 'long') =>
  `${part(date, { weekday })} ${date.getDate()} ${part(date, { month: 'short' })}`;

const englishDate = (date: Date, weekday: 'short' | 'long') =>
  date.toLocaleDateString('en-US', { weekday, month: 'short', day: 'numeric' });

const formatDate = (date: Date, weekday: 'short' | 'long', { lang }: Locale) =>
  (lang === 'es' ? spanishDate(date, weekday) : englishDate(date, weekday));

export const formatShortDate = (date: Date, locale: Locale = DEFAULT_LOCALE) => formatDate(date, 'short', locale);

export const formatLongDate = (date: Date, locale: Locale = DEFAULT_LOCALE) => formatDate(date, 'long', locale);

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const daysAgo = (iso: string, now: Date) =>
  Math.round((startOfDay(now).getTime() - startOfDay(new Date(iso)).getTime()) / 86_400_000);

export const formatDayAgo = (iso: string, now: Date, locale: Locale = DEFAULT_LOCALE) => {
  const days = daysAgo(iso, now);
  const { common } = textsOf(locale);
  if (days === 0) return common.today;
  if (days === 1) return common.yesterday;
  return formatShortDate(new Date(iso), locale);
};

export const formatRest = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const repsText = (reps: string | undefined) => String(reps ?? '').trim() || MISSING;

export const formatSet = (set: SetEntry | undefined, locale: Locale = DEFAULT_LOCALE) =>
  `${formatWeight(set?.weight, locale) ?? MISSING} × ${repsText(set?.reps)}`;

export const formatSets = (sets: SetEntry[], locale: Locale = DEFAULT_LOCALE) => {
  if (sets.length === 0) return '';
  const weights = sets.map(set => formatWeight(set.weight, locale) ?? MISSING);
  const sameWeight = weights.every(weight => weight === weights[0]);
  return sameWeight
    ? `${weights[0]} × ${sets.map(set => repsText(set.reps)).join(' · ')}`
    : sets.map(set => formatSet(set, locale)).join(' · ');
};
