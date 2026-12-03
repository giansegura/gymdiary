import { describe, expect, it } from 'vitest';
import { LANGS } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { PAGES, pageEntry, pagePath, pageText } from '../seo/pages.ts';
import { ROUTINE_PAGES, routinePage, routinePageId, routinePagePath } from './routinePages.ts';
import { ALL_ROUTINES } from './routines.ts';

describe('páginas de rutinas', () => {
  it('cada rutina tiene exactamente una página', () => {
    expect(ROUTINE_PAGES.map(page => page.routine).sort()).toEqual([...ALL_ROUTINES].sort());
  });

  it('las direcciones son únicas por idioma y solo usan minúsculas, números y guiones', () => {
    LANGS.forEach(lang => {
      const slugs = ROUTINE_PAGES.map(page => page.slug[lang]);
      expect(new Set(slugs).size).toBe(slugs.length);
      slugs.forEach(slug => expect(slug).toMatch(/^[a-z0-9-]+$/));
    });
  });

  it('la ruta de cada página cuelga de su idioma y acaba en barra', () => {
    ROUTINE_PAGES.forEach(({ routine, slug }) => {
      LANGS.forEach(lang => expect(routinePagePath(routine, lang)).toBe(`${lang}/${slug[lang]}/`));
    });
    expect(() => routinePage('toString' as never)).toThrow();
  });

  it('los textos tienen una entrada por rutina en los dos idiomas', () => {
    LANGS.forEach(lang => {
      expect(Object.keys(messages[lang].routinePages.pages).sort()).toEqual([...ALL_ROUTINES].sort());
    });
  });

  it('el registro de páginas lleva una entrada por rutina con su ruta y su texto', () => {
    ROUTINE_PAGES.forEach(({ routine }) => {
      const entry = pageEntry(routinePageId(routine));
      expect(PAGES).toContain(entry);
      LANGS.forEach(lang => {
        expect(pagePath(entry, lang)).toBe(routinePagePath(routine, lang));
        const { name, title, description, headline } = messages[lang].routinePages.pages[routine];
        expect(pageText(entry, lang)).toEqual({ name, title, description, headline });
      });
    });
  });

  it('los titulares que llevan un número o un par de letras no los separan en dos líneas', () => {
    const joined = [
      ['es', 'upper-lower', '4\u00a0días'],
      ['es', 'full-body', '3\u00a0días'],
      ['en', 'upper-lower', '4\u00a0days\u00a0a\u00a0week'],
      ['en', 'full-body', '3\u00a0days\u00a0a\u00a0week'],
      ['en', 'five-by-five', 'A\u00a0and\u00a0B'],
    ] as const;
    joined.forEach(([lang, routine, text]) => {
      expect(messages[lang].routinePages.pages[routine].headline, `${lang} ${routine}`).toContain(text);
    });
  });

  it('los títulos terminan con la marca y las descripciones tienen un largo razonable', () => {
    LANGS.forEach(lang => ALL_ROUTINES.forEach(routine => {
      const { title, description } = messages[lang].routinePages.pages[routine];
      expect(title.endsWith(' · gymdiary'), `${lang} ${routine}`).toBe(true);
      expect(title.length, `${lang} ${routine}`).toBeLessThanOrEqual(62);
      expect(description.length, `${lang} ${routine}`).toBeGreaterThanOrEqual(120);
      expect(description.length, `${lang} ${routine}`).toBeLessThanOrEqual(155);
    }));
  });
});
