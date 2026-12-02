import { describe, expect, it } from 'vitest';
import { splitLinks } from './richText.ts';
import { LANGS } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { PAGES } from '../seo/pages.ts';

describe('splitLinks', () => {
  it('parte un texto con enlaces en trozos', () => {
    expect(splitLinks('Mira la [[plates|calculadora de discos]] y la [[rpe|de RPE]].')).toEqual([
      { text: 'Mira la ' },
      { page: 'plates', label: 'calculadora de discos' },
      { text: ' y la ' },
      { page: 'rpe', label: 'de RPE' },
      { text: '.' },
    ]);
  });

  it('deja igual un texto sin enlaces', () => {
    expect(splitLinks('Sin enlaces')).toEqual([{ text: 'Sin enlaces' }]);
  });
});

const strings = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
};

describe('textos de las calculadoras', () => {
  it('cada enlace del texto lleva a una página que existe, en la misma lengua', () => {
    const ids = PAGES.map(page => page.id);
    LANGS.forEach(lang => {
      const found = strings(messages[lang].calculators).flatMap(splitLinks).flatMap(piece => ('page' in piece ? [piece.page] : []));
      expect(found.length).toBeGreaterThan(0);
      found.forEach(id => expect(ids).toContain(id));
    });
  });

  it('cada fuente es un enlace https con su nombre', () => {
    LANGS.forEach(lang => {
      const { oneRepMax, percentages, rpe, plates } = messages[lang].calculators;
      const pages = [oneRepMax, percentages, rpe, plates];
      pages.forEach(page => {
        expect(page.sources.length).toBeGreaterThan(0);
        page.sources.forEach(source => {
          expect(source.href.startsWith('https://')).toBe(true);
          expect(source.label.length).toBeGreaterThan(10);
        });
      });
    });
  });

  it('los títulos con sus búsquedas y la descripción tienen un largo razonable', () => {
    LANGS.forEach(lang => {
      const { oneRepMax, percentages, rpe, plates } = messages[lang].calculators;
      const pages = [oneRepMax, percentages, rpe, plates];
      pages.forEach(page => {
        expect(page.metaTitle.length).toBeLessThanOrEqual(65);
        expect(page.metaTitle.endsWith(' · gymdiary')).toBe(true);
        expect(page.metaDescription.length).toBeGreaterThanOrEqual(120);
        expect(page.metaDescription.length).toBeLessThanOrEqual(165);
      });
    });
  });
});
