import type { Unit } from '../lib/units.ts';
import type { Lang } from './langs.ts';
import { messages } from './messages.ts';

export type Locale = { lang: Lang; unit: Unit };

export const DEFAULT_LOCALE: Locale = { lang: 'es', unit: 'kg' };

export const textsOf = (locale: Locale) => messages[locale.lang];
