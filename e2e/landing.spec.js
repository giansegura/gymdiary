import { expect, test } from './test.js';
import { ROUTINE_PAGES, routinePagePath } from '../src/data/routinePages.ts';
import { ALTERNATIVE, BASE, CALCULATOR_PATHS, CALCULATORS, GUIDE_PATHS, PRIVACY, pageUrl, siteUrl } from './target.js';
import { OFFICIAL_HOSTS } from '../src/i18n/alternative.ts';
import { chooseFullBody } from './screens.js';

test('la landing explica gymdiary y lleva a la app', async ({ page }) => {
  await page.goto('./es/');
  await expect(page).toHaveTitle(/gymdiary/);
  await expect(page.locator('.logo')).toHaveText('gymdiary');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Apunta lo que levantas');
  await expect(page.locator('.hero-before')).toHaveText('Registro de entrenamiento');
  await expect(page.getByText('Todo lo que levantas queda guardado para que veas cómo progresas.')).toBeVisible();
  await expect(page.getByText('Arranca solo al terminar cada serie. Suena a los dos minutos, o al tiempo que pongas en cada ejercicio.')).toBeVisible();
  await expect(page.getByRole('img', { name: /La pantalla de entreno de gymdiary/ })).toBeVisible();
  await expect(page.locator('.ph-last')).toHaveText('Última vez: 60 kg × 8 · 8 · 8');
  await expect(page.getByText(/Elige entre Full Body, Torso-Pierna y Push-Pull-Legs, o crea tu plan/)).toBeVisible();
  await page.getByRole('link', { name: 'Empezar sin cuenta →' }).first().click();
  await expect(page).toHaveURL(pageUrl('app/es/'));
  await expect(page.getByRole('heading', { level: 1, name: '¿Cuántos días entrenas?', exact: true })).toBeVisible();
});

const standalone = (page) => page.addInitScript(() => {
  const original = window.matchMedia.bind(window);
  window.matchMedia = (query) => (query === '(display-mode: standalone)'
    ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} }
    : original(query));
});

test.describe('con el navegador en español', () => {
  test.use({ locale: 'es-ES' });

  test('la app instalada se salta la landing', async ({ page }) => {
    await standalone(page);
    await page.goto('./');
    await expect(page).toHaveURL(pageUrl('app/es/'));
  });
});

test('la app instalada se salta la landing con el navegador en inglés', async ({ page }) => {
  await standalone(page);
  await page.goto('./');
  await expect(page).toHaveURL(pageUrl('app/en/'));
});

for (const lang of ['es', 'en']) {
  test(`la app instalada se salta la landing en ${lang}`, async ({ page }) => {
    await standalone(page);
    await page.goto(`./${lang}/`);
    await expect(page).toHaveURL(pageUrl(`app/${lang}/`));
  });
}

test('el manifest abre la app y conserva su identidad', async ({ page }) => {
  const manifest = await (await page.request.get('manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ id: BASE, start_url: `${BASE}app/`, scope: `${BASE}app/` });
});

for (const lang of ['es', 'en']) {
  test(`la portada en ${lang} no carga JavaScript de la app`, async ({ page }) => {
    const scripts = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
    });
    await page.goto(`./${lang}/`);
    await page.waitForLoadState('load');
    expect(scripts).toEqual([`${BASE}registerSW.js`]);
  });
}

test.describe('con la pantalla de un móvil', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const [name, path] of [['la portada en es', 'es/'], ['la portada en en', 'en/'], ['la política en es', PRIVACY.es], ['la política en en', PRIVACY.en], ['una rutina en es', routinePagePath('upper-lower', 'es')], ['una rutina en en', routinePagePath('upper-lower', 'en')], ...CALCULATOR_PATHS.map(path => [`la página ${path}`, path]), ...GUIDE_PATHS.map((path) => [`la guía ${path}`, path])]) {
    test(`${name} no se mueve cuando las fuentes llegan tarde`, async ({ page }) => {
      let release;
      const released = new Promise((resolve) => { release = resolve; });
      const requested = [];
      await page.route(/\.woff2$/, async (route) => {
        requested.push(new URL(route.request().url()).pathname);
        await released;
        await route.continue();
      });
      await page.addInitScript(() => {
        window.layoutShift = 0;
        new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => { window.layoutShift += entry.value; });
        }).observe({ type: 'layout-shift', buffered: true });
      });
      await page.goto(`./${path}`, { waitUntil: 'commit' });
      await page.waitForFunction(() => performance.getEntriesByName('first-contentful-paint').length > 0);
      release();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      expect(await page.evaluate(() => window.layoutShift)).toBeLessThan(0.01);
      expect([...new Set(await page.evaluate(() => [...document.fonts].map((font) => font.display)))]).toEqual(['optional']);
      const preloaded = await page.locator('link[rel="preload"][as="font"]').evaluateAll(
        (links) => links.map((link) => new URL(link.href).pathname),
      );
      expect(preloaded).toHaveLength(5);
      expect([...requested].sort()).toEqual([...preloaded].sort());
    });
  }
});

for (const lang of ['es', 'en']) {
  test(`el título de la portada en ${lang} no parte palabras con las fuentes de la marca`, async ({ page }) => {
    const client = await page.context().newCDPSession(page);
    await client.send('DOM.enable');
    await client.send('CSS.enable');
    const usesBrandFont = async () => {
      const { root } = await client.send('DOM.getDocument');
      const { nodeId } = await client.send('DOM.querySelector', { nodeId: root.nodeId, selector: '.hero-title' });
      const { fonts } = await client.send('CSS.getPlatformFontsForNode', { nodeId });
      return fonts.some((font) => font.isCustomFont && font.postScriptName.startsWith('BigShouldersDisplay'));
    };
    const lines = () => page.locator('.hero-title').evaluate((title) => {
      const range = document.createRange();
      range.selectNodeContents(title);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size;
    });
    for (const width of [360, 363, 367, 368, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`./${lang}/`);
      await page.evaluate(() => document.fonts.ready);
      for (let attempt = 0; attempt < 3 && !(await usesBrandFont()); attempt += 1) await page.reload();
      expect(await usesBrandFont(), `${lang} ${width}`).toBe(true);
      const broken = await lines();
      await page.locator('.hero-title').evaluate((title) => {
        title.style.overflowWrap = 'normal';
        title.style.hyphens = 'manual';
      });
      expect(broken, `${lang} ${width}`).toBe(await lines());
    }
  });
}

for (const lang of ['es', 'en']) {
  test(`la portada en ${lang} registra el service worker de la app`, async ({ page }) => {
    await page.goto(`./${lang}/`);
    await expect.poll(() => page.evaluate(
      async (scope) => (await navigator.serviceWorker.getRegistration(scope))?.scope ?? null,
      `${BASE}app/`,
    )).toBe(pageUrl('app/'));
  });
}

const OTHER = { es: 'en', en: 'es' };
const PLANS = { es: 'Planes', en: 'Plans' };

for (const lang of ['es', 'en']) {
  test(`la portada en ${lang} enlaza la política en la sección de datos y en el pie`, async ({ page }) => {
    await page.goto(`./${lang}/`);
    const links = page.locator(`#datos a[href="${BASE}${PRIVACY[lang]}"], footer a[href="${BASE}${PRIVACY[lang]}"]`);
    await expect(links).toHaveCount(2);
    await page.locator('#datos').getByRole('link').click();
    await expect(page).toHaveURL(pageUrl(PRIVACY[lang]));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('reps-plans', { exact: true })).toBeVisible();
    await page.goBack();
    await page.locator('footer').getByRole('link', { name: lang === 'es' ? 'Privacidad' : 'Privacy', exact: true }).click();
    await expect(page).toHaveURL(pageUrl(PRIVACY[lang]));
  });

  test(`la política en ${lang} cambia de idioma y lo recuerda`, async ({ page }) => {
    const other = OTHER[lang];
    await page.goto(`./${PRIVACY[lang]}`);
    await page.locator('.nav-lang').click();
    await expect(page).toHaveURL(pageUrl(PRIVACY[other]));
    await expect(page.locator('html')).toHaveAttribute('lang', other);
    expect(await page.evaluate(() => localStorage.getItem('reps-lang'))).toBe(other);
  });

  test(`la política en ${lang} no se salta con la app instalada`, async ({ page }) => {
    await standalone(page);
    await page.goto(`./${PRIVACY[lang]}`);
    await page.waitForLoadState('load');
    await expect(page).toHaveURL(pageUrl(PRIVACY[lang]));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test(`la política en ${lang} no carga ningún script`, async ({ page }) => {
    const scripts = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
    });
    await page.goto(`./${PRIVACY[lang]}`);
    await page.waitForLoadState('load');
    expect(scripts).toEqual([]);
  });

  test(`la app en ${lang} enlaza la política desde Planes`, async ({ page }) => {
    await page.goto(`./app/${lang}/`);
    if (lang === 'en') await page.getByRole('button', { name: 'Kilograms (kg)' }).click();
    await chooseFullBody(page, lang);
    await page.getByRole('button', { name: PLANS[lang], exact: true }).click();
    await page.getByRole('link', { name: lang === 'es' ? 'Privacidad: qué se guarda y dónde' : "Privacy: what's stored and where" }).click();
    await expect(page).toHaveURL(pageUrl(PRIVACY[lang]));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
}

test('el service worker no guarda la portada, la política, las calculadoras, las guías ni las páginas de rutinas', async ({ page }) => {
  const sw = await (await page.request.get('sw.js')).text();
  expect(sw).not.toMatch(/privacidad|privacy|hevy-strong-alternative/);
  expect(sw).not.toMatch(/cuanto-peso|sobrecarga|registrar|plantilla|how-much|overload|track-workouts|workout-log|xlsx/);
  for (const slug of Object.values(CALCULATORS).flatMap(paths => Object.values(paths))) {
    expect(sw, slug).not.toContain(slug.split('/')[1]);
  }
  const routines = ROUTINE_PAGES.flatMap(({ slug }) => Object.values(slug));
  for (const slug of routines) expect(sw, slug).not.toContain(slug);
  for (const path of ['es/', PRIVACY.es, ALTERNATIVE, ...GUIDE_PATHS, ...CALCULATOR_PATHS, routinePagePath('five-by-five', 'es'), routinePagePath('five-by-five', 'en')]) {
    await page.goto(`./${path}`);
    const sheets = await page.locator('link[rel=stylesheet]').evaluateAll(links => links.map(link => new URL(link.href).pathname));
    expect(sheets.length, path).toBeGreaterThan(0);
    for (const sheet of sheets) expect(sw, sheet).not.toContain(sheet.split('/').pop());
  }
});

test('la portada en inglés enlaza la alternativa a Hevy y Strong y la de español no', async ({ page }) => {
  await page.goto('./en/');
  const links = page.locator(`a[href="${BASE}${ALTERNATIVE}"]`);
  await expect(links).toHaveCount(2);
  await expect(page.locator('main').locator(`a[href="${BASE}${ALTERNATIVE}"]`)).toHaveCount(1);
  await expect(page.locator('footer').locator(`a[href="${BASE}${ALTERNATIVE}"]`)).toHaveCount(1);
  await page.locator('main').locator(`a[href="${BASE}${ALTERNATIVE}"]`).click();
  await expect(page).toHaveURL(pageUrl(ALTERNATIVE));
  await page.goto('./es/');
  await expect(page.locator(`a[href*="hevy-strong-alternative"]`)).toHaveCount(0);
  await page.goto(`./${PRIVACY.es}`);
  await expect(page.locator(`a[href*="hevy-strong-alternative"]`)).toHaveCount(0);
  const response = await page.goto('./es/hevy-strong-alternative/');
  expect(response.status()).toBe(404);
});

test.describe('la alternativa a Hevy y Strong', () => {
  test('declara idioma, título, canonical y alternativas, y lleva a la app, a la portada y a la política', async ({ page }) => {
    await page.goto(`./${ALTERNATIVE}`);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle(/Hevy Alternative/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('A free Hevy and Strong app alternative');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', siteUrl(ALTERNATIVE));
    const alternates = await page.locator('link[rel="alternate"][hreflang]').evaluateAll(links =>
      links.map(link => [link.getAttribute('hreflang'), link.getAttribute('href')]));
    expect(alternates).toEqual([['en', siteUrl(ALTERNATIVE)], ['x-default', siteUrl(ALTERNATIVE)]]);
    await expect(page.locator('main .cta').first()).toHaveAttribute('href', `${BASE}app/en/`);
    await expect(page.locator('.logo')).toHaveAttribute('href', `${BASE}en/`);
    await expect(page.locator(`main a[href="${BASE}${PRIVACY.en}"]`)).toHaveCount(1);
    await expect(page.locator('footer a[aria-current="page"]')).toHaveCount(1);
  });

  test('compara a gymdiary con Hevy y con Strong y dice cuándo ellos encajan mejor', async ({ page }) => {
    await page.goto(`./${ALTERNATIVE}`);
    await expect(page.locator('.compare > li')).toHaveCount(7);
    await expect(page.locator('.compare > li').first().getByRole('heading', { level: 3 })).toHaveText('Price');
    await expect(page.getByRole('heading', { level: 2, name: 'When Hevy or Strong fits you better' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'How to switch to gymdiary' })).toBeVisible();
    await expect(page.locator('time')).toHaveAttribute('datetime', /^\d{4}-\d{2}-\d{2}$/);
    await expect(page.getByText(/Ready routines \(Full Body, Upper\/Lower, and Push\/Pull\/Legs\)/)).toBeVisible();
  });

  test('el enlace a la calculadora de discos va en su propia línea, no pegado al texto', async ({ page }) => {
    for (const width of [390, 480, 560, 620, 700, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`./${ALTERNATIVE}`);
      const cell = page.locator('.compare-own', { has: page.locator(`a[href="${BASE}en/plate-calculator/"]`) });
      await expect(cell).toHaveCount(1);
      expect(await cell.innerText(), String(width)).not.toMatch(/site\.Open/);
      const textBottom = await cell.locator('dd').evaluate((dd) => {
        const range = document.createRange();
        range.selectNodeContents(dd.firstChild);
        return range.getBoundingClientRect().bottom;
      });
      const link = await cell.getByRole('link', { name: 'Open the plate calculator' }).boundingBox();
      expect(link.y, String(width)).toBeGreaterThanOrEqual(textBottom - 1);
    }
  });

  test('cada enlace externo es https y de una página oficial de Hevy o Strong', async ({ page }) => {
    await page.goto(`./${ALTERNATIVE}`);
    const hosts = await page.locator('main a[href^="http"]').evaluateAll(links =>
      links.map(link => [new URL(link.href).protocol, new URL(link.href).hostname]));
    expect(hosts.length).toBeGreaterThan(10);
    for (const [protocol, host] of hosts) {
      expect(protocol).toBe('https:');
      expect(OFFICIAL_HOSTS).toContain(host);
    }
  });

  test('no carga ningún script', async ({ page }) => {
    const scripts = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
    });
    await page.goto(`./${ALTERNATIVE}`);
    await page.waitForLoadState('load');
    expect(scripts).toEqual([]);
  });

  test('no se salta con la app instalada', async ({ page }) => {
    await standalone(page);
    await page.goto(`./${ALTERNATIVE}`);
    await page.waitForLoadState('load');
    await expect(page).toHaveURL(pageUrl(ALTERNATIVE));
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test('cada página de la web enlaza «¿Echas algo en falta?» a una incidencia nueva', async ({ page }) => {
  const texts = { es: ['¿Echas algo en falta?', 'Echo en falta: '], en: ['Missing something?', 'Missing: '] };
  for (const path of ['es/', 'en/', PRIVACY.es, PRIVACY.en, ...CALCULATOR_PATHS, ...GUIDE_PATHS, ALTERNATIVE]) {
    const [name, title] = texts[path.slice(0, 2)];
    await page.goto(`./${path}`);
    const link = page.locator('footer').getByRole('link', { name, exact: true });
    await expect(link, path).toHaveCount(1);
    await expect(link, path).toBeVisible();
    const url = new URL(await link.getAttribute('href'));
    expect(url.pathname, path).toBe('/GianSegura/reps/issues/new');
    expect(url.searchParams.get('title'), path).toBe(title);
  }
});

test('una dirección que no existe responde 404 y enlaza las portadas', async ({ page }) => {
  const response = await page.goto('./no-existe/');
  expect(response.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(['Página no encontrada', 'Page not found']);
  for (const lang of ['es', 'en']) {
    await expect(page.locator(`section[lang="${lang}"] a[href="${BASE}${lang}/"]`)).toBeVisible();
    await expect(page.locator(`section[lang="${lang}"] a[href="${BASE}app/${lang}/"]`)).toBeVisible();
  }
});

test('ninguna página publicada pide no indexar', async ({ page }) => {
  for (const path of ['', 'es/', 'en/', PRIVACY.es, PRIVACY.en, ALTERNATIVE, ...GUIDE_PATHS, 'app/', 'app/es/', 'app/en/', ...ROUTINE_PAGES.flatMap(({ routine }) => ['es', 'en'].map(lang => routinePagePath(routine, lang)))]) {
    const response = await page.goto(`./${path}`);
    expect(response.headers()['x-robots-tag'], path).toBeUndefined();
    await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0);
  }
  const headers = await page.request.get('_headers');
  expect(headers.status()).toBe(404);
});
