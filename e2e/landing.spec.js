import { expect, test } from './test.js';
import { BASE, pageUrl } from './target.js';

test('la landing explica gymdiary y lleva a la app', async ({ page }) => {
  await page.goto('./es/');
  await expect(page).toHaveTitle(/gymdiary/);
  await expect(page.locator('.logo')).toHaveText('gymdiary');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Apunta lo que levantas');
  await expect(page.getByText('Todo lo que levantas queda guardado para que veas cómo progresas.')).toBeVisible();
  await expect(page.getByText('Arranca solo al terminar cada serie. Suena a los dos minutos, o al tiempo que pongas en cada ejercicio.')).toBeVisible();
  await expect(page.getByRole('img', { name: /La pantalla de entreno de gymdiary/ })).toBeVisible();
  await page.getByRole('link', { name: 'Empezar →' }).click();
  await expect(page).toHaveURL(pageUrl('app/es/'));
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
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
  for (const path of ['', 'es/', 'en/', 'app/', 'app/es/', 'app/en/']) {
    const response = await page.goto(`./${path}`);
    expect(response.headers()['x-robots-tag'], path).toBeUndefined();
    await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0);
  }
  const headers = await page.request.get('_headers');
  expect(headers.status()).toBe(404);
});
