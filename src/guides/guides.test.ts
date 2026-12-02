import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LANGS } from '../i18n/langs.ts';
import { PAGES, pageEntry, pagePath, publishedPages } from '../seo/pages.ts';
import { GUIDE_IDS, RELATED } from './guides.ts';

const read = (lang: string, id: string) => readFileSync(path.join(import.meta.dirname, lang, `${id}.md`), 'utf8');

const withoutCode = (markdown: string) => markdown.replace(/`[^`]*`/g, '');

const links = (markdown: string) => [...markdown.matchAll(/\]\(([^)\s]+)\)/g)].map(match => match[1]);

describe('guías', () => {
  it.each(GUIDE_IDS)('%s está registrada con ruta en cada idioma y como artículo', id => {
    expect(PAGES.map(page => page.id)).toContain(id);
    const entry = pageEntry(id);
    LANGS.forEach(lang => expect(entry.paths[lang]).toBeDefined());
    expect(entry.article).toBeDefined();
  });

  it.each(GUIDE_IDS)('%s enlaza guías que existen, sin repetir y sin enlazarse a sí misma', id => {
    const related = RELATED[id];
    expect(related).not.toContain(id);
    expect(new Set(related).size).toBe(related.length);
    related.forEach(other => expect(GUIDE_IDS).toContain(other));
  });

  describe.each(LANGS)('en %s', lang => {
    const published = new Set(publishedPages().filter(page => page.lang === lang).map(page => page.path));

    it.each(GUIDE_IDS)('%s tiene su Markdown, sin título de primer nivel', id => {
      expect(existsSync(path.join(import.meta.dirname, lang, `${id}.md`))).toBe(true);
      expect(read(lang, id)).not.toMatch(/^# /m);
    });

    it.each(GUIDE_IDS)('%s solo enlaza páginas publicadas del mismo idioma o https', id => {
      const base = new URL(`https://example.com/${pagePath(pageEntry(id), lang)}`);
      for (const href of links(withoutCode(read(lang, id)))) {
        if (href.startsWith('https://')) continue;
        expect(href, href).toMatch(/^\.\.?\//);
        const target = new URL(href, base);
        expect(target.origin).toBe('https://example.com');
        const resolved = target.pathname.slice(1);
        const isApp = resolved === `app/${lang}/`;
        expect(isApp || published.has(resolved), href).toBe(true);
      }
    });

    it.each(GUIDE_IDS)('%s no enlaza a nada que no sea https ni relativo', id => {
      const insecure = links(read(lang, id)).filter(href => /^[a-z][a-z0-9+.-]*:/i.test(href) && !href.startsWith('https://'));
      expect(insecure).toEqual([]);
    });
  });

  it.each(LANGS)('en %s, las guías con fuentes llevan su apartado de fuentes', lang => {
    const heading = lang === 'es' ? '## Fuentes' : '## Sources';
    for (const id of ['how-much-to-lift', 'progressive-overload', 'track-workouts', 'bench-press', 'squat', 'deadlift']) {
      expect(read(lang, id)).toContain(`\n${heading}\n`);
    }
  });
});
