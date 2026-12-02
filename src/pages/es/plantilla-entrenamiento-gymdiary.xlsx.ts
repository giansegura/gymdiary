import type { APIRoute } from 'astro';
import { LOG_TEMPLATE_TYPE, logTemplateXlsx } from '../../guides/logTemplate.ts';

export const GET: APIRoute = () =>
  new Response(logTemplateXlsx('es'), { headers: { 'Content-Type': LOG_TEMPLATE_TYPE } });
