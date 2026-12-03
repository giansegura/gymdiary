import { LANGS, PRIVACY_SLUG, type Lang } from '../i18n/langs.ts';
import { alternative } from '../i18n/alternative.ts';
import { messages, type Messages } from '../i18n/messages.ts';
import { EXERCISE_GUIDES_PUBLISHED, GUIDE_PUBLISHED } from '../guides/guides.ts';
import { escapeXml } from '../lib/xml.ts';
import { ROUTINE_PAGES, routinePageId, routinePagePath } from '../data/routinePages.ts';
import type { RoutineId } from '../data/routines.ts';

export type PageText = { name: string; title: string; description: string; headline: string };

export type SitePage = {
  id: string;
  paths: Partial<Record<Lang, string>>;
  chooser?: { path: string; label: (m: Messages) => string };
  parent?: string;
  home?: true;
  article?: { published: string; modified: string };
  text: (m: Messages) => PageText;
};

export type Alternate = { hreflang: string; href: string };

export type Crumb = { name: string; url: string };

export type PublishedPage = { entry: SitePage; lang?: Lang; path: string };

export const BRAND = messages.es.meta.appTitle;

const routineEntry = <const I extends RoutineId>(routine: I) => ({
  id: routinePageId(routine),
  parent: 'landing',
  paths: { es: routinePagePath(routine, 'es'), en: routinePagePath(routine, 'en') },
  text: (m: Messages): PageText => {
    const { name, title, description, headline } = m.routinePages.pages[routine];
    return { name, title, description, headline };
  },
}) satisfies SitePage;

export const PAGES = [
  {
    id: 'landing',
    home: true,
    paths: { es: 'es/', en: 'en/' },
    chooser: { path: '', label: m => m.pages.landing.chooser },
    text: m => ({
      name: m.pages.landing.name,
      title: m.meta.landingTitle,
      description: m.meta.landingDescription,
      headline: m.landing.heroTitle,
    }),
  },
  {
    id: 'app',
    parent: 'landing',
    paths: { es: 'app/es/', en: 'app/en/' },
    chooser: { path: 'app/', label: m => m.pages.app.chooser },
    text: m => ({
      name: m.pages.app.name,
      title: m.pages.app.title,
      description: m.meta.appDescription,
      headline: m.pages.app.headline,
    }),
  },
  {
    id: 'one-rep-max',
    parent: 'landing',
    paths: { es: 'es/calculadora-1rm/', en: 'en/1rm-calculator/' },
    text: m => ({
      name: m.pages.oneRepMax.name,
      title: m.calculators.oneRepMax.metaTitle,
      description: m.calculators.oneRepMax.metaDescription,
      headline: m.pages.oneRepMax.headline,
    }),
  },
  {
    id: 'percentages',
    parent: 'landing',
    paths: { es: 'es/tabla-porcentajes-1rm/', en: 'en/1rm-percentage-chart/' },
    text: m => ({
      name: m.pages.percentages.name,
      title: m.calculators.percentages.metaTitle,
      description: m.calculators.percentages.metaDescription,
      headline: m.pages.percentages.headline,
    }),
  },
  {
    id: 'rpe',
    parent: 'landing',
    paths: { es: 'es/calculadora-rpe-rir/', en: 'en/rpe-calculator/' },
    text: m => ({
      name: m.pages.rpe.name,
      title: m.calculators.rpe.metaTitle,
      description: m.calculators.rpe.metaDescription,
      headline: m.pages.rpe.headline,
    }),
  },
  {
    id: 'plates',
    parent: 'landing',
    paths: { es: 'es/calculadora-discos/', en: 'en/plate-calculator/' },
    text: m => ({
      name: m.pages.plates.name,
      title: m.calculators.plates.metaTitle,
      description: m.calculators.plates.metaDescription,
      headline: m.pages.plates.headline,
    }),
  },
  {
    id: 'privacy',
    parent: 'landing',
    paths: { es: `es/${PRIVACY_SLUG.es}/`, en: `en/${PRIVACY_SLUG.en}/` },
    text: m => ({
      name: m.pages.privacy.name,
      title: m.privacy.metaTitle,
      description: m.privacy.metaDescription,
      headline: m.pages.privacy.headline,
    }),
  },
  {
    id: 'alternative',
    parent: 'landing',
    paths: { en: 'en/hevy-strong-alternative/' },
    text: () => ({
      name: alternative.name,
      title: alternative.title,
      description: alternative.description,
      headline: alternative.headline,
    }),
  },
  {
    id: 'how-much-to-lift',
    parent: 'landing',
    paths: { es: 'es/cuanto-peso-levantar/', en: 'en/how-much-to-lift/' },
    article: { published: GUIDE_PUBLISHED, modified: GUIDE_PUBLISHED },
    text: m => m.pages.howMuchToLift,
  },
  {
    id: 'log-template',
    parent: 'landing',
    paths: { es: 'es/plantilla-entrenamiento/', en: 'en/workout-log-template/' },
    article: { published: GUIDE_PUBLISHED, modified: GUIDE_PUBLISHED },
    text: m => m.pages.logTemplate,
  },
  {
    id: 'progressive-overload',
    parent: 'landing',
    paths: { es: 'es/sobrecarga-progresiva/', en: 'en/progressive-overload/' },
    article: { published: GUIDE_PUBLISHED, modified: GUIDE_PUBLISHED },
    text: m => m.pages.progressiveOverload,
  },
  {
    id: 'track-workouts',
    parent: 'landing',
    paths: { es: 'es/como-registrar-entrenamientos/', en: 'en/how-to-track-workouts/' },
    article: { published: GUIDE_PUBLISHED, modified: GUIDE_PUBLISHED },
    text: m => m.pages.trackWorkouts,
  },
  {
    id: 'bench-press',
    parent: 'landing',
    paths: { es: 'es/como-hacer-press-banca/', en: 'en/how-to-bench-press/' },
    article: { published: EXERCISE_GUIDES_PUBLISHED, modified: EXERCISE_GUIDES_PUBLISHED },
    text: m => m.pages.benchPress,
  },
  {
    id: 'squat',
    parent: 'landing',
    paths: { es: 'es/como-hacer-sentadillas/', en: 'en/how-to-squat/' },
    article: { published: EXERCISE_GUIDES_PUBLISHED, modified: EXERCISE_GUIDES_PUBLISHED },
    text: m => m.pages.squat,
  },
  {
    id: 'deadlift',
    parent: 'landing',
    paths: { es: 'es/como-hacer-peso-muerto/', en: 'en/how-to-deadlift/' },
    article: { published: EXERCISE_GUIDES_PUBLISHED, modified: EXERCISE_GUIDES_PUBLISHED },
    text: m => m.pages.deadlift,
  },
  ...ROUTINE_PAGES.map(({ routine }) => routineEntry(routine)),
] as const satisfies readonly SitePage[];

export type PageId = (typeof PAGES)[number]['id'];

export const absoluteUrl = (path: string, site: string | URL) =>
  new URL(`${import.meta.env.BASE_URL}${path}`, site).href;

export const pageEntry = (id: string): SitePage => {
  const entry = PAGES.find(page => page.id === id);
  if (!entry) throw new Error(`Unknown page "${id}"`);
  return entry;
};

export const pageLangs = (entry: SitePage) => LANGS.filter(lang => entry.paths[lang] !== undefined);

export const pagePath = (entry: SitePage, lang?: Lang) => {
  const path = lang ? entry.paths[lang] : entry.chooser?.path;
  if (path === undefined) throw new Error(`Page "${entry.id}" has no path for ${lang ?? 'its chooser'}`);
  return path;
};

export const pageHref = (id: PageId, lang: Lang) => `${import.meta.env.BASE_URL}${pagePath(pageEntry(id), lang)}`;

export const pageText = (entry: SitePage, lang?: Lang): PageText => {
  if (lang) return entry.text(messages[lang]);
  const langs = pageLangs(entry);
  const texts = langs.map(code => entry.text(messages[code]));
  const { chooser } = entry;
  const labels = chooser ? langs.map(code => chooser.label(messages[code])) : [];
  return {
    name: texts[0].name,
    title: [BRAND, ...labels].join(' · '),
    description: texts.map(text => text.description).join(' '),
    headline: labels.join(' / '),
  };
};

export const X_DEFAULT_LANG: Lang = 'en';

const xDefaultPath = (entry: SitePage) => entry.chooser?.path ?? entry.paths[X_DEFAULT_LANG];

export const alternates = (entry: SitePage, site: string | URL): Alternate[] => {
  const xDefault = xDefaultPath(entry);
  return [
    ...pageLangs(entry).map(lang => ({ hreflang: lang, href: absoluteUrl(pagePath(entry, lang), site) })),
    ...(xDefault === undefined ? [] : [{ hreflang: 'x-default', href: absoluteUrl(xDefault, site) }]),
  ];
};

export const breadcrumb = (entry: SitePage, lang: Lang, site: string | URL): Crumb[] => {
  const chain: SitePage[] = [];
  for (let current: SitePage | undefined = entry; current; current = current.parent ? pageEntry(current.parent) : undefined) {
    chain.unshift(current);
  }
  return chain.map(page => ({ name: pageText(page, lang).name, url: absoluteUrl(pagePath(page, lang), site) }));
};

export const shareImageName = (path: string) => path.replace(/\/$/, '').replaceAll('/', '-') || 'index';

export const shareImageUrl = (path: string, site: string | URL) => absoluteUrl(`og/${shareImageName(path)}.png`, site);

export const publishedPages = (pages: readonly SitePage[] = PAGES): PublishedPage[] =>
  pages.flatMap(entry => [
    ...pageLangs(entry).map(lang => ({ entry, lang, path: pagePath(entry, lang) })),
    ...(entry.chooser ? [{ entry, path: entry.chooser.path }] : []),
  ]);

export const sitemapXml = (site: string | URL, pages: readonly SitePage[] = PAGES) => {
  const urls = pages.flatMap(entry => {
    const links = alternates(entry, site)
      .map(({ hreflang, href }) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${escapeXml(href)}"/>`)
      .join('\n');
    return pageLangs(entry).map(
      lang => `  <url>\n    <loc>${escapeXml(absoluteUrl(pagePath(entry, lang), site))}</loc>\n${links}\n  </url>`,
    );
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
};
