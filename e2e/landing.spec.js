import { expect, test } from './test.js';

test('la landing explica gymdiary y lleva a la app', async ({ page }) => {
  await page.goto('./es/');
  await expect(page).toHaveTitle(/gymdiary/);
  await expect(page.locator('.logo')).toHaveText('gymdiary');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Apunta lo que levantas');
  await expect(page.getByText('Todo lo que levantas queda guardado para que veas cómo progresas.')).toBeVisible();
  await expect(page.getByText('Arranca solo al terminar cada serie. Suena a los dos minutos, o al tiempo que pongas en cada ejercicio.')).toBeVisible();
  await expect(page.getByRole('img', { name: /La pantalla de entreno de gymdiary/ })).toBeVisible();
  await page.getByRole('link', { name: 'Empezar →' }).click();
  await expect(page).toHaveURL(/\/reps\/app\/es\/$/);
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
    await expect(page).toHaveURL(/\/reps\/app\/es\/$/);
  });
});

test('la app instalada se salta la landing con el navegador en inglés', async ({ page }) => {
  await standalone(page);
  await page.goto('./');
  await expect(page).toHaveURL(/\/reps\/app\/en\/$/);
});

for (const lang of ['es', 'en']) {
  test(`la app instalada se salta la landing en ${lang}`, async ({ page }) => {
    await standalone(page);
    await page.goto(`./${lang}/`);
    await expect(page).toHaveURL(new RegExp(`/reps/app/${lang}/$`));
  });
}

test('el manifest abre la app y conserva su identidad', async ({ page }) => {
  const manifest = await (await page.request.get('manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ id: '/reps/', start_url: '/reps/app/', scope: '/reps/app/' });
});

for (const lang of ['es', 'en']) {
  test(`la portada en ${lang} no carga JavaScript de la app`, async ({ page }) => {
    const scripts = [];
    page.on('request', (request) => {
      if (request.resourceType() === 'script') scripts.push(new URL(request.url()).pathname);
    });
    await page.goto(`./${lang}/`);
    await page.waitForLoadState('load');
    expect(scripts).toEqual(['/reps/registerSW.js']);
  });
}
