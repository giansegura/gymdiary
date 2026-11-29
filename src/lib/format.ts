import type { SetEntry } from './types.ts';

const weightFormat = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

export const formatWeight = (value: string | number | undefined) => {
  if (value === 'PC') return 'PC';
  const kg = parseFloat(String(value ?? ''));
  return Number.isNaN(kg) ? null : `${weightFormat.format(kg)} kg`;
};

const MISSING = '—';

const clean = (text: string) => text.replace(/[.,]/g, '');

const part = (date: Date, options: Intl.DateTimeFormatOptions) => clean(date.toLocaleDateString('es-ES', options));

export const formatShortDate = (date: Date) =>
  `${part(date, { weekday: 'short' })} ${date.getDate()} ${part(date, { month: 'short' })}`;

export const formatLongDate = (date: Date) =>
  `${part(date, { weekday: 'long' })} ${date.getDate()} ${part(date, { month: 'short' })}`;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

export const formatDayAgo = (iso: string, now: Date) => {
  const date = new Date(iso);
  const days = Math.round((startOfDay(now).getTime() - startOfDay(date).getTime()) / 86_400_000);
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  return formatShortDate(date);
};

export const formatRest = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const repsText = (reps: string | undefined) => String(reps ?? '').trim() || MISSING;

export const formatSet = (set: SetEntry | undefined) => `${formatWeight(set?.weight) ?? MISSING} × ${repsText(set?.reps)}`;

export const formatSets = (sets: SetEntry[]) => {
  if (sets.length === 0) return '';
  const weights = sets.map(set => formatWeight(set.weight) ?? MISSING);
  const sameWeight = weights.every(weight => weight === weights[0]);
  return sameWeight
    ? `${weights[0]} × ${sets.map(set => repsText(set.reps)).join(' · ')}`
    : sets.map(formatSet).join(' · ');
};
