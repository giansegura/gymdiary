import type { APIRoute } from 'astro';
import { LANGS, landingPath } from '../i18n/langs.ts';

const escape = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = ({ site }) => {
  const absolute = (path: string) => escape(new URL(path, site).href);
  const alternates = [
    ...LANGS.map(code => `    <xhtml:link rel="alternate" hreflang="${code}" href="${absolute(landingPath(code))}"/>`),
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${absolute(import.meta.env.BASE_URL)}"/>`,
  ].join('\n');
  const urls = LANGS.map(code => `  <url>\n    <loc>${absolute(landingPath(code))}</loc>\n${alternates}\n  </url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
