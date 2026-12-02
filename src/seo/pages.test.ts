import { describe, expect, it } from 'vitest';
import { LANGS, privacyPath } from '../i18n/langs.ts';
import {
  PAGES,
  alternates,
  breadcrumb,
  pageEntry,
  pageHref,
  pageLangs,
  pagePath,
  pageText,
  publishedPages,
  shareImageName,
  sitemapXml,
  type SitePage,
} from './pages.ts';

const SITE = 'https://gymdiary.pages.dev';

const onlySpanish: SitePage = {
  id: 'solo',
  paths: { es: 'solo/es/' },
  text: () => ({ name: 'Solo', title: 'Solo', description: 'x', headline: 'x' }),
};

const fake: SitePage = {
  id: 'fake',
  paths: { en: 'fake&co/en/' },
  text: () => ({ name: 'Fake', title: 'Fake', description: 'x', headline: 'x' }),
};

describe('registro de páginas', () => {
  it('los ids no se repiten y cada padre existe', () => {
    const ids = PAGES.map(entry => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    PAGES.forEach(entry => {
      if ('parent' in entry) expect(ids).toContain(entry.parent);
    });
  });

  it('las rutas acaban en barra y no se repiten', () => {
    const paths = publishedPages().map(({ path }) => path);
    paths.forEach(path => expect(path === '' || path.endsWith('/')).toBe(true));
    expect(new Set(paths).size).toBe(paths.length);
  });

  it('una entrada que no existe da error', () => {
    expect(() => pageEntry('no-existe')).toThrow();
  });

  it('ningún titular es tan largo que la imagen para compartir lo recorte', () => {
    publishedPages().forEach(({ entry, lang }) => {
      expect(pageText(entry, lang).headline.length).toBeLessThanOrEqual(80);
    });
  });

  it('títulos y descripciones son distintos entre páginas, idiomas y selectores', () => {
    const texts = publishedPages().map(({ entry, lang }) => pageText(entry, lang));
    const titles = texts.map(text => text.title);
    const descriptions = texts.map(text => text.description);
    expect(new Set(titles).size).toBe(titles.length);
    expect(new Set(descriptions).size).toBe(descriptions.length);
  });
});

describe('alternates', () => {
  it('la portada da es, en y x-default con direcciones absolutas', () => {
    expect(alternates(pageEntry('landing'), SITE)).toEqual([
      { hreflang: 'es', href: `${SITE}/es/` },
      { hreflang: 'en', href: `${SITE}/en/` },
      { hreflang: 'x-default', href: `${SITE}/` },
    ]);
  });

  it('la app apunta su x-default al selector de la app', () => {
    expect(alternates(pageEntry('app'), SITE).at(-1)).toEqual({ hreflang: 'x-default', href: `${SITE}/app/` });
  });

  it('una página sin selector apunta su x-default a su versión en inglés', () => {
    expect(alternates(fake, SITE)).toEqual([
      { hreflang: 'en', href: `${SITE}/fake&co/en/` },
      { hreflang: 'x-default', href: `${SITE}/fake&co/en/` },
    ]);
  });

  it('una página sin selector ni versión en inglés no da x-default', () => {
    expect(alternates(onlySpanish, SITE)).toEqual([{ hreflang: 'es', href: `${SITE}/solo/es/` }]);
  });

  it('la política da es, en y x-default hacia el inglés', () => {
    expect(alternates(pageEntry('privacy'), SITE)).toEqual([
      { hreflang: 'es', href: `${SITE}/es/privacidad/` },
      { hreflang: 'en', href: `${SITE}/en/privacy/` },
      { hreflang: 'x-default', href: `${SITE}/en/privacy/` },
    ]);
  });
});

describe('breadcrumb', () => {
  it('la app va debajo de la portada', () => {
    expect(breadcrumb(pageEntry('app'), 'es', SITE)).toEqual([
      { name: 'Inicio', url: `${SITE}/es/` },
      { name: 'App', url: `${SITE}/app/es/` },
    ]);
  });

  it('la portada es solo ella', () => {
    expect(breadcrumb(pageEntry('landing'), 'en', SITE)).toEqual([{ name: 'Home', url: `${SITE}/en/` }]);
  });
});

describe('calculadoras', () => {
  const calculators = ['one-rep-max', 'percentages', 'rpe', 'plates'] as const;

  it('van debajo de la portada, con el nombre de la página', () => {
    expect(breadcrumb(pageEntry('one-rep-max'), 'es', SITE)).toEqual([
      { name: 'Inicio', url: `${SITE}/es/` },
      { name: 'Calculadora de 1RM', url: `${SITE}/es/calculadora-1rm/` },
    ]);
    expect(breadcrumb(pageEntry('plates'), 'en', SITE)).toEqual([
      { name: 'Home', url: `${SITE}/en/` },
      { name: 'Plate calculator', url: `${SITE}/en/plate-calculator/` },
    ]);
  });

  it('cada una está en los dos idiomas con su dirección y su ruta de pageHref', () => {
    calculators.forEach(id => {
      LANGS.forEach(lang => {
        expect(pageHref(id, lang)).toBe(`${import.meta.env.BASE_URL}${pagePath(pageEntry(id), lang)}`);
        expect(pagePath(pageEntry(id), lang).startsWith(`${lang}/`)).toBe(true);
      });
    });
  });

  it('el idioma por defecto del x-default es el inglés', () => {
    expect(alternates(pageEntry('rpe'), SITE)).toEqual([
      { hreflang: 'es', href: `${SITE}/es/calculadora-rpe-rir/` },
      { hreflang: 'en', href: `${SITE}/en/rpe-calculator/` },
      { hreflang: 'x-default', href: `${SITE}/en/rpe-calculator/` },
    ]);
  });
});

describe('política de privacidad', () => {
  it('su ruta sale de privacyPath y no se repite', () => {
    LANGS.forEach(lang => {
      expect(`${import.meta.env.BASE_URL}${pagePath(pageEntry('privacy'), lang)}`).toBe(privacyPath(lang));
    });
  });

  it('va debajo de la portada', () => {
    expect(breadcrumb(pageEntry('privacy'), 'es', SITE)).toEqual([
      { name: 'Inicio', url: `${SITE}/es/` },
      { name: 'Privacidad', url: `${SITE}/es/privacidad/` },
    ]);
  });
});

describe('alternativa a Hevy y Strong', () => {
  it('existe solo en inglés', () => {
    expect(pageEntry('alternative').paths.en).toBe('en/hevy-strong-alternative/');
    expect(pageEntry('alternative').paths.es).toBeUndefined();
  });

  it('da en y x-default hacia sí misma', () => {
    const href = `${SITE}/en/hevy-strong-alternative/`;
    expect(alternates(pageEntry('alternative'), SITE)).toEqual([
      { hreflang: 'en', href },
      { hreflang: 'x-default', href },
    ]);
  });

  it('va debajo de la portada', () => {
    expect(breadcrumb(pageEntry('alternative'), 'en', SITE)).toEqual([
      { name: 'Home', url: `${SITE}/en/` },
      { name: 'Hevy & Strong alternative', url: `${SITE}/en/hevy-strong-alternative/` },
    ]);
  });

  it('su imagen para compartir tiene nombre propio', () => {
    expect(shareImageName(pagePath(pageEntry('alternative'), 'en'))).toBe('en-hevy-strong-alternative');
  });

  it('su título y su descripción llevan las búsquedas', () => {
    const { title, description, headline } = pageText(pageEntry('alternative'), 'en');
    [title, description].forEach(text => {
      expect(text).toMatch(/hevy alternative/i);
      expect(text).toMatch(/strong app alternative/i);
      expect(text).toMatch(/free/i);
    });
    expect(headline).toMatch(/free/i);
    expect(headline).toMatch(/hevy/i);
    expect(headline).toMatch(/strong/i);
  });
});

describe('guías', () => {
  const GUIDES = [
    ['how-much-to-lift', 'es/cuanto-peso-levantar/', 'en/how-much-to-lift/', 'Cuánto peso levantar'],
    ['log-template', 'es/plantilla-entrenamiento/', 'en/workout-log-template/', 'Plantilla de registro'],
    ['progressive-overload', 'es/sobrecarga-progresiva/', 'en/progressive-overload/', 'Sobrecarga progresiva'],
    ['track-workouts', 'es/como-registrar-entrenamientos/', 'en/how-to-track-workouts/', 'Cómo registrar entrenos'],
    ['bench-press', 'es/como-hacer-press-banca/', 'en/how-to-bench-press/', 'Press banca'],
    ['squat', 'es/como-hacer-sentadillas/', 'en/how-to-squat/', 'Sentadillas'],
    ['deadlift', 'es/como-hacer-peso-muerto/', 'en/how-to-deadlift/', 'Peso muerto'],
  ] as const;

  it.each(GUIDES)('%s tiene su ruta en cada idioma y es un artículo', (id, es, en) => {
    const entry = pageEntry(id);
    expect(entry.paths).toEqual({ es, en });
    expect(entry.article).toBeDefined();
  });

  it.each(GUIDES)('%s va debajo de la portada', (id, es, _en, name) => {
    expect(breadcrumb(pageEntry(id), 'es', SITE)).toEqual([
      { name: 'Inicio', url: `${SITE}/es/` },
      { name, url: `${SITE}/${es}` },
    ]);
  });

  it('cada guía tiene título, descripción y titular propios', () => {
    const texts = GUIDES.flatMap(([id]) => LANGS.map(lang => pageText(pageEntry(id), lang)));
    for (const key of ['title', 'description', 'headline'] as const) {
      expect(new Set(texts.map(text => text[key])).size).toBe(texts.length);
    }
    texts.forEach(text => {
      expect(text.headline.length).toBeLessThanOrEqual(60);
      expect(text.description.length).toBeGreaterThanOrEqual(130);
      expect(text.description.length).toBeLessThanOrEqual(160);
    });
  });
});

describe('shareImageName', () => {
  it.each([
    ['', 'index'],
    ['app/', 'app'],
    ['app/es/', 'app-es'],
    ['es/', 'es'],
    ['es/privacidad/', 'es-privacidad'],
  ])('%j da %s', (path, name) => {
    expect(shareImageName(path)).toBe(name);
  });
});

describe('pageText del selector', () => {
  it('es bilingüe', () => {
    const text = pageText(pageEntry('landing'));
    expect(text.title).toBe('gymdiary · Apunta lo que levantas · Log what you lift');
    expect(text.headline).toBe('Apunta lo que levantas / Log what you lift');
    LANGS.forEach(lang => expect(text.description).toContain(pageText(pageEntry('landing'), lang).description));
  });
});

describe('sitemapXml', () => {
  it('lista solo las páginas de contenido, cada una con sus alternativas', () => {
    const xml = sitemapXml(SITE);
    const urls = PAGES.reduce((total, entry) => total + pageLangs(entry).length, 0);
    expect(xml.match(/<url>/g)).toHaveLength(urls);
    expect(xml.match(/<loc>/g)).toHaveLength(urls);
    expect(xml).toContain(`<loc>${SITE}/app/en/</loc>`);
    expect(xml).toContain(`<loc>${SITE}/en/hevy-strong-alternative/</loc>`);
    expect(xml).toContain(`<loc>${SITE}/en/privacy/</loc>`);
    expect(xml).toContain(`hreflang="x-default" href="${SITE}/en/privacy/"`);
    expect(xml).not.toContain(`<loc>${SITE}/</loc>`);
    expect(xml).not.toContain(`<loc>${SITE}/app/</loc>`);
    const links = PAGES.reduce((total, entry) => total + pageLangs(entry).length * alternates(entry, SITE).length, 0);
    const defaults = PAGES.reduce(
      (total, entry) => total + pageLangs(entry).length * alternates(entry, SITE).filter(({ hreflang }) => hreflang === 'x-default').length,
      0,
    );
    expect(xml.match(/hreflang="x-default"/g)).toHaveLength(defaults);
    expect(defaults).toBe(urls);
    expect(xml.match(/<xhtml:link/g)).toHaveLength(links);
  });

  it('escapa lo que rompería el XML', () => {
    const xml = sitemapXml('https://example.com', [fake]);
    expect(xml).toContain('<loc>https://example.com/fake&amp;co/en/</loc>');
    expect(xml).not.toContain('&co');
  });
});
