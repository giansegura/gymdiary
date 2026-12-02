import type { APIRoute, GetStaticPaths } from 'astro';
import { pageText, publishedPages, shareImageName } from '../../seo/pages.ts';
import { renderShareImage } from '../../seo/renderShareImage.ts';

export const getStaticPaths = (() =>
  publishedPages().map(({ entry, lang, path }) => ({
    params: { image: shareImageName(path) },
    props: { headline: pageText(entry, lang).headline },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderShareImage((props as { headline: string }).headline);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};
