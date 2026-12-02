import type { Lang } from '../i18n/langs.ts';
import { decimalText, formatNumber } from '../lib/numberFormat.ts';
import { parseWeight, type Unit } from '../lib/units.ts';

const TYPED_NUMBER = /^(\d+([.,]\d*)?|[.,]\d+)$/;

export const parseField = (text: string) => (TYPED_NUMBER.test(text.trim()) ? parseWeight(text) : Number.NaN);

export const fieldText = (value: number, lang: Lang) => decimalText(String(value), lang);

export const showWeight = (value: number, unit: Unit, lang: Lang) => `${formatNumber(value, lang)}\u00a0${unit}`;
