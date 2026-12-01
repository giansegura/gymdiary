import type { Lang } from '../i18n/langs.ts';

export const NEW_ADDRESS = { site: 'https://gymdiary.pages.dev', base: '/' } as const;

export const OLD_ADDRESS = { site: 'https://giansegura.github.io', base: '/reps/' } as const;

export const isOldAddress = (base: string = import.meta.env.BASE_URL) => base === OLD_ADDRESS.base;

export const newAppUrl = (lang: Lang) => new URL(`${NEW_ADDRESS.base}app/${lang}/`, NEW_ADDRESS.site).href;
