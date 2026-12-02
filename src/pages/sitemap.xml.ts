import type { APIRoute } from 'astro';
import { sitemapXml } from '../seo/pages.ts';

export const GET: APIRoute = () =>
  new Response(sitemapXml(import.meta.env.SITE), { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
