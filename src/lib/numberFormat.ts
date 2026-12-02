import { LOCALE_TAG, type Lang } from '../i18n/langs.ts';

export const formatNumber = (value: number, lang: Lang, maxFractionDigits = 2) =>
  new Intl.NumberFormat(LOCALE_TAG[lang], { maximumFractionDigits: maxFractionDigits }).format(value);

export const formatPercent = (percent: number, lang: Lang) =>
  new Intl.NumberFormat(LOCALE_TAG[lang], { style: 'percent' }).format(percent / 100);

export const decimalText = (text: string, lang: Lang) => (lang === 'es' ? text.replace('.', ',') : text);
