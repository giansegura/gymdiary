export const LANGS = ['es', 'en'] as const;

export type Lang = (typeof LANGS)[number];

export const DEFAULT_LANG: Lang = 'es';

export const KEY_PREFIX = 'reps-';

export const LANG_KEY = 'reps-lang';

export const LOCALE_TAG: Record<Lang, string> = { es: 'es-ES', en: 'en-US' };

export const LANG_NAMES: Record<Lang, string> = { es: 'Español', en: 'English' };

export const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang);

export const otherLang = (lang: Lang): Lang => (lang === 'es' ? 'en' : 'es');

type PickOptions = { stored: string | null; hasData: boolean; languages: readonly string[] };

const browserLang = (languages: readonly string[]) => {
  const tags = languages.map(tag => tag.toLowerCase().split('-')[0]);
  return tags.find(isLang);
};

export const pickLang = ({ stored, hasData, languages }: PickOptions): Lang => {
  if (isLang(stored)) return stored;
  if (hasData) return 'es';
  return browserLang(languages) ?? 'en';
};

export const landingPath = (lang: Lang) => `${import.meta.env.BASE_URL}${lang}/`;

export const appPath = (lang: Lang) => `${import.meta.env.BASE_URL}app/${lang}/`;

export const PRIVACY_SLUG: Record<Lang, string> = { es: 'privacidad', en: 'privacy' };

export const privacyPath = (lang: Lang) => `${import.meta.env.BASE_URL}${lang}/${PRIVACY_SLUG[lang]}/`;
