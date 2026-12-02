import type { Lang } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { BRAND, absoluteUrl, pageEntry, pagePath, shareImageUrl, type Crumb } from './pages.ts';

export const websiteSchema = (site: string | URL) => ({
  '@type': 'WebSite',
  name: BRAND,
  url: absoluteUrl('', site),
});

export const softwareApplicationSchema = (lang: Lang, site: string | URL) => ({
  '@type': 'SoftwareApplication',
  name: BRAND,
  description: messages[lang].meta.landingDescription,
  url: absoluteUrl(pagePath(pageEntry('app'), lang), site),
  inLanguage: lang,
  applicationCategory: 'HealthApplication',
  operatingSystem: 'Any',
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' },
  image: shareImageUrl(pagePath(pageEntry('landing'), lang), site),
});

export const breadcrumbSchema = (items: readonly Crumb[]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  })),
});

export const jsonLd = (nodes: readonly object[]) =>
  JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');
