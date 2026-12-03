import { ROUTINE_PAGES, routinePagePath } from '../src/data/routinePages.ts';
import { expect, test } from './test.js';
import { ALTERNATIVE, CALCULATORS, GUIDES, PRIVACY, pageUrl, siteUrl } from './target.js';
import { chooseFullBody } from './screens.js';

const BROWSERS = [
  ['en-US', 'en'],
  ['es-ES', 'es'],
  ['fr-FR', 'en'],
];

for (const [locale, lang] of BROWSERS) {
  test.describe(`navegador en ${locale}`, () => {
    test.use({ locale });

    test(`la portada sin datos lleva a ${lang}/`, async ({ page }) => {
      await page.goto('./');
      await expect(page).toHaveURL(pageUrl(`${lang}/`));
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
    });

    test(`la app sin datos lleva a app/${lang}/`, async ({ page }) => {
      await page.goto('./app/');
      await expect(page).toHaveURL(pageUrl(`app/${lang}/`));
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
    });
  });
}

const store = async (page, entries) => {
  await page.goto('./es/');
  await page.evaluate((data) => {
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
  }, entries);
};

test('con datos guardados y sin idioma elegido, la app abre en español aunque el navegador esté en inglés', async ({ page }) => {
  await store(page, { 'reps-sessions': '[]', 'reps-version': '3' });
  await page.goto('./app/');
  await expect(page).toHaveURL(pageUrl('app/es/'));
  await expect(page.getByRole('heading', { level: 1, name: '¿Cuántos días entrenas?', exact: true })).toBeVisible();
});

test('el idioma elegido gana a los datos y al navegador', async ({ page }) => {
  await store(page, { 'reps-sessions': '[]', 'reps-version': '3', 'reps-lang': 'en' });
  await page.goto('./app/');
  await expect(page).toHaveURL(pageUrl('app/en/'));
  await page.goto('./');
  await expect(page).toHaveURL(pageUrl('en/'));
});

test('el interruptor de la portada cambia de idioma y lo recuerda', async ({ page }) => {
  await page.goto('./es/');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(pageUrl('en/'));
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Log what you lift');
  expect(await page.evaluate(() => localStorage.getItem('reps-lang'))).toBe('en');
  await page.goto('./');
  await expect(page).toHaveURL(pageUrl('en/'));
  await page.getByRole('link', { name: 'Español' }).click();
  await expect(page).toHaveURL(pageUrl('es/'));
  expect(await page.evaluate(() => localStorage.getItem('reps-lang'))).toBe('es');
});

test('el interruptor de la app cambia de idioma y lo recuerda', async ({ page }) => {
  await page.goto('./app/es/');
  await chooseFullBody(page, 'es');
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(pageUrl('app/en/'));
  await page.getByRole('button', { name: 'Kilograms (kg)' }).click();
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible();
  await page.goto('./app/');
  await expect(page).toHaveURL(pageUrl('app/en/'));
  await page.getByRole('button', { name: 'Plans', exact: true }).click();
  await expect(page.getByRole('link', { name: 'English' })).toHaveAttribute('aria-current', 'true');
  await page.getByRole('link', { name: 'Español' }).click();
  await expect(page).toHaveURL(pageUrl('app/es/'));
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
});

for (const [lang, tab, name, title] of [
  ['es', 'Planes', '¿Echas algo en falta?', 'Echo en falta: '],
  ['en', 'Plans', 'Missing something?', 'Missing: '],
]) {
  test(`la app en ${lang} enlaza «¿Echas algo en falta?» al final de Planes`, async ({ page }) => {
    await page.goto(`./app/${lang}/`);
    if (lang === 'en') await page.getByRole('button', { name: 'Kilograms (kg)' }).click();
    await chooseFullBody(page, lang);
    await page.getByRole('button', { name: tab, exact: true }).click();
    const link = page.getByRole('link', { name, exact: true });
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeVisible();
    expect((await link.boundingBox()).height).toBeGreaterThanOrEqual(44);
    const url = new URL(await link.getAttribute('href'));
    expect(url.pathname).toBe('/GianSegura/reps/issues/new');
    expect(url.searchParams.get('title')).toBe(title);
    await expect(link).toHaveAttribute('target', '_blank');
  });
}

for (const [lang, title, description] of [
  ['es', /registrar entrenamientos/, 'App gratis para registrar tus entrenamientos'],
  ['en', /workout log/i, 'gymdiary is a free workout log'],
]) {
  test(`la portada en ${lang} declara idioma, canonical y alternativas`, async ({ page }) => {
    await page.goto(`./${lang}/`);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', new RegExp(description));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', siteUrl(`${lang}/`));
    const alternates = await page.locator('link[rel="alternate"][hreflang]').evaluateAll(links =>
      links.map(link => [link.getAttribute('hreflang'), link.getAttribute('href')]));
    expect(alternates).toEqual([
      ['es', siteUrl('es/')],
      ['en', siteUrl('en/')],
      ['x-default', siteUrl()],
    ]);
  });

  test(`la app en ${lang} declara idioma, canonical y alternativas`, async ({ page }) => {
    await page.goto(`./app/${lang}/`);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', siteUrl(`app/${lang}/`));
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(3);
  });
}

for (const [lang, title, description] of [
  ['es', /Privacidad/, 'Qué guarda gymdiary y dónde'],
  ['en', /Privacy/, 'What gymdiary stores and where'],
]) {
  test(`la política en ${lang} declara idioma, canonical y alternativas`, async ({ page }) => {
    await page.goto(`./${PRIVACY[lang]}`);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', new RegExp(description));
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', siteUrl(PRIVACY[lang]));
    const alternates = await page.locator('link[rel="alternate"][hreflang]').evaluateAll(links =>
      links.map(link => [link.getAttribute('hreflang'), link.getAttribute('href')]));
    expect(alternates).toEqual([
      ['es', siteUrl(PRIVACY.es)],
      ['en', siteUrl(PRIVACY.en)],
      ['x-default', siteUrl(PRIVACY.en)],
    ]);
  });
}

test('el sitemap lista las páginas de contenido con sus alternativas', async ({ page }) => {
  const response = await page.request.get('sitemap.xml');
  expect(response.status()).toBe(200);
  const xml = await response.text();
  const groups = [
    [{ es: 'es/', en: 'en/' }, ''],
    [{ es: 'app/es/', en: 'app/en/' }, 'app/'],
    [PRIVACY, PRIVACY.en],
    ...ROUTINE_PAGES.map(({ routine }) => [
      { es: routinePagePath(routine, 'es'), en: routinePagePath(routine, 'en') },
      routinePagePath(routine, 'en'),
    ]),
    ...Object.values(CALCULATORS).map(paths => [paths, paths.en]),
    [{ en: ALTERNATIVE }, ALTERNATIVE],
    ...GUIDES.map(({ es, en }) => [{ es, en }, en]),
  ];
  for (const [paths, xDefault] of groups) {
    for (const lang of Object.keys(paths)) {
      expect(xml).toContain(`<loc>${siteUrl(paths[lang])}</loc>`);
      expect(xml).toContain(`hreflang="${lang}" href="${siteUrl(paths[lang])}"`);
    }
    expect(xml).toContain(`hreflang="x-default" href="${siteUrl(xDefault)}"`);
  }
  expect(xml.match(/<url>/g)).toHaveLength(groups.reduce((total, [paths]) => total + Object.keys(paths).length, 0));
  expect(xml).not.toContain(`<loc>${siteUrl()}</loc>`);
  expect(xml).not.toContain(`<loc>${siteUrl('app/')}</loc>`);
});
