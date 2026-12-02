import type { Lang } from '../i18n/langs.ts';
import type { Unit } from '../lib/units.ts';

type Defaults = {
  unit: Unit;
  weight: string;
  reps: string;
  bodyWeight: string;
  ballast: string;
  rpe: string;
  targetReps: string;
  targetRpe: string;
  total: string;
};

export const DEFAULTS: Record<Lang, Defaults> = {
  es: { unit: 'kg', weight: '100', reps: '5', bodyWeight: '80', ballast: '20', rpe: '8', targetReps: '3', targetRpe: '9', total: '100' },
  en: { unit: 'lb', weight: '225', reps: '5', bodyWeight: '175', ballast: '45', rpe: '8', targetReps: '3', targetRpe: '9', total: '225' },
};

export const PERCENTAGES_DEFAULT: Record<Lang, string> = { es: '100', en: '300' };
