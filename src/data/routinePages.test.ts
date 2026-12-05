import { describe, expect, it } from 'vitest';
import { LANGS } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { splitLinks } from '../calculators/richText.ts';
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

  describe('enlaces dentro del texto', () => {
    const strings = (value: unknown): string[] => {
      if (typeof value === 'string') return [value];
      if (Array.isArray(value)) return value.flatMap(strings);
      if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
      return [];
    };

    const linked = (lang: (typeof LANGS)[number], routine: (typeof ALL_ROUTINES)[number]) => {
      const { lead, who, week, progress } = messages[lang].routinePages.pages[routine];
      const shared = messages[lang].routinePages.appText;
      return strings([lead, who, week, progress, shared]).flatMap(splitLinks).flatMap(piece => ('page' in piece ? [piece.page] : []));
    };

    it('cada enlace lleva a una página que existe y no a la propia', () => {
      const ids: string[] = PAGES.map(page => page.id);
      LANGS.forEach(lang => ALL_ROUTINES.forEach(routine => {
        linked(lang, routine).forEach(id => {
          expect(ids, `${lang} ${routine} ${id}`).toContain(id);
          expect(id, `${lang} ${routine}`).not.toBe(routinePageId(routine));
        });
      }));
    });

    it('cada rutina enlaza cuánto peso levantar y la sobrecarga progresiva', () => {
      LANGS.forEach(lang => ALL_ROUTINES.forEach(routine => {
        expect(linked(lang, routine), `${lang} ${routine}`).toEqual(expect.arrayContaining(['how-much-to-lift', 'progressive-overload']));
      }));
    });

    it('los dos idiomas enlazan las mismas páginas', () => {
      ALL_ROUTINES.forEach(routine => {
        expect([...new Set(linked('es', routine))].sort(), routine).toEqual([...new Set(linked('en', routine))].sort());
      });
    });

    it('los textos que van fuera de los párrafos no llevan enlaces', () => {
      LANGS.forEach(lang => {
        const t = messages[lang].routinePages;
        const { moreIntro, moreFirstTime, useNote, safety } = t;
        strings([moreIntro, moreFirstTime, useNote, safety]).forEach(text => expect(text).not.toContain('[['));
        ALL_ROUTINES.forEach(routine => {
          const { name, title, description, headline, summary, readTable, facts } = t.pages[routine];
          strings([name, title, description, headline, summary, readTable, facts]).forEach(text => expect(text, `${lang} ${routine}`).not.toContain('[['));
        });
      });
    });
  });
});
