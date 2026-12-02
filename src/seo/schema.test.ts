import { afterEach, describe, expect, it, vi } from 'vitest';
import { EXERCISE_GUIDES_PUBLISHED } from '../guides/guides.ts';
import { breadcrumb, pageEntry } from './pages.ts';
import { articleSchema, breadcrumbSchema, jsonLd, softwareApplicationSchema, websiteSchema } from './schema.ts';

const SITE = 'https://gymdiary.pages.dev';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('jsonLd', () => {
  it('no deja un < sin escapar', () => {
    const text = jsonLd([{ '@type': 'Thing', name: '</script><script>alert(1)</script>' }]);
    expect(text).not.toContain('<');
    const parsed = JSON.parse(text) as { '@graph': { name: string }[] };
    expect(parsed['@graph'][0].name).toBe('</script><script>alert(1)</script>');
  });
});

describe('websiteSchema', () => {
  it('lleva el nombre y la raíz del sitio, y nada más', () => {
    expect(websiteSchema(SITE)).toEqual({ '@type': 'WebSite', name: 'gymdiary', url: `${SITE}/` });
  });

  it('en la dirección antigua apunta a su carpeta', () => {
    vi.stubEnv('BASE_URL', '/reps/');
    expect(websiteSchema('https://giansegura.github.io').url).toBe('https://giansegura.github.io/reps/');
  });
});

describe('softwareApplicationSchema', () => {
  it('es gratis y no inventa valoraciones', () => {
    const schema = softwareApplicationSchema('es', SITE);
    expect(schema.offers.price).toBe('0');
    expect(schema).not.toHaveProperty('aggregateRating');
    expect(schema).not.toHaveProperty('review');
    expect(schema.url).toBe(`${SITE}/app/es/`);
    expect(schema.image).toBe(`${SITE}/og/es.png`);
  });
});

describe('breadcrumbSchema', () => {
  it('numera desde 1 y da nombre y dirección a cada elemento', () => {
    const schema = breadcrumbSchema(breadcrumb(pageEntry('app'), 'en', SITE));
    expect(schema.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/en/` },
      { '@type': 'ListItem', position: 2, name: 'App', item: `${SITE}/app/en/` },
    ]);
  });
});

describe('articleSchema', () => {
  it('describe la guía con su idioma, sus fechas y su página', () => {
    const schema = articleSchema(pageEntry('how-much-to-lift'), 'en', SITE);
    expect(schema['@type']).toBe('Article');
    expect(schema.inLanguage).toBe('en');
    expect(schema.headline).toBe('How much should I lift, and when do I add weight?');
    expect(schema.datePublished).toBe('2026-12-02');
    expect(schema.dateModified).toBe('2026-12-02');
    expect(schema.mainEntityOfPage).toBe(`${SITE}/en/how-much-to-lift/`);
    expect(schema.image).toBe(`${SITE}/og/en-how-much-to-lift.png`);
    expect(schema.author).toEqual({ '@type': 'Organization', name: 'gymdiary', url: `${SITE}/` });
    expect(schema.publisher).toEqual(schema.author);
  });

  it('la guía de la sentadilla lleva su idioma, su fecha y su página', () => {
    const schema = articleSchema(pageEntry('squat'), 'es', SITE);
    expect(schema.inLanguage).toBe('es');
    expect(schema.datePublished).toBe(EXERCISE_GUIDES_PUBLISHED);
    expect(schema.mainEntityOfPage).toBe(`${SITE}/es/como-hacer-sentadillas/`);
  });

  it('no inventa valoraciones', () => {
    const schema = articleSchema(pageEntry('progressive-overload'), 'es', SITE);
    expect(schema).not.toHaveProperty('aggregateRating');
    expect(schema).not.toHaveProperty('review');
  });
});
