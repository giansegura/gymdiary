import type { APIRoute } from 'astro';
import { LANGS, landingPath, privacyPath } from '../i18n/langs.ts';
import { escapeXml } from '../lib/xml.ts';

const GROUPS = [
  { path: landingPath, xDefault: () => import.meta.env.BASE_URL },
  { path: privacyPath, xDefault: () => privacyPath('en') },
];

export const GET: APIRoute = ({ site }) => {
  const absolute = (path: string) => escapeXml(new URL(path, site).href);
  const urls = GROUPS.flatMap(group => {
    const alternates = [
      ...LANGS.map(code => `    <xhtml:link rel="alternate" hreflang="${code}" href="${absolute(group.path(code))}"/>`),
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${absolute(group.xDefault())}"/>`,
    ].join('\n');
    return LANGS.map(code => `  <url>\n    <loc>${absolute(group.path(code))}</loc>\n${alternates}\n  </url>`);
  }).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
