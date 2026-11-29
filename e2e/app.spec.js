import { expect, test } from './test.js';

test('el primer uso muestra el plan de ejemplo y propone su primer día', async ({ page }) => {
  await page.goto('./app/es/');
  await expect(page).toHaveTitle('Reps');
  await expect(page.getByRole('button', { name: 'Full Body' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Día 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
  await expect(page.locator('.day-row')).toHaveCount(2);
});

test('el aviso de instalación se recuerda al descartarlo', async ({ page }) => {
  await page.goto('./app/es/');
  await page.getByRole('button', { name: 'Entendido' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
  await expect(page.getByText('Instálala para usarla')).toHaveCount(0);
});

test('publica un manifest instalable', async ({ page }) => {
  const response = await page.request.get('manifest.webmanifest');
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({ name: 'Reps', display: 'standalone', lang: 'es' });
});

for (const lang of ['es', 'en']) {
  test(`registra el mismo service worker en ${lang}`, async ({ page }) => {
    await page.goto(`./app/${lang}/`);
    const registration = await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      const found = await navigator.serviceWorker.getRegistration('/reps/app/');
      return { scriptURL: found.active?.scriptURL, scope: found.scope };
    });
    expect(registration.scriptURL).toMatch(/\/reps\/sw\.js$/);
    expect(registration.scope).toMatch(/\/reps\/app\/$/);
  });
}

for (const lang of ['es', 'en']) {
  test(`precarga los módulos de la app en ${lang}`, async ({ page }) => {
    await page.goto(`./app/${lang}/`);
    await expect(page.locator('astro-island')).toHaveCount(1);
    const { preloaded, entries } = await page.evaluate(() => ({
      preloaded: [...document.querySelectorAll('link[rel="modulepreload"]')].map(link => new URL(link.href).pathname),
      entries: ['component-url', 'renderer-url'].map(name => new URL(document.querySelector('astro-island').getAttribute(name), location.href).pathname),
    }));
    expect(preloaded.length).toBeGreaterThan(entries.length);
    entries.forEach(entry => expect(preloaded).toContain(entry));
  });
}

test('abre sin conexión', async ({ page, context }) => {
  await page.goto('./app/es/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
  await expect(page.locator('.day-row')).toHaveCount(2);
});

test('abre sin conexión en inglés', async ({ page, context }) => {
  await page.goto('./app/en/');
  await page.getByRole('button', { name: 'Kilograms (kg)' }).click();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible();
  await expect(page.locator('.day-row')).toHaveCount(2);
});

test('la dirección antigua de la app abre sin conexión y lleva a la app en español', async ({ page, context }) => {
  await page.goto('./app/es/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('./app/');
  await expect(page).toHaveURL(/\/reps\/app\/es\/$/);
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
});

test('las pestañas llevan a Progreso y a Planes y vuelven', async ({ page }) => {
  await page.goto('./app/es/');
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Progreso' })).toBeVisible();
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Planes' })).toBeVisible();
  await page.getByRole('button', { name: 'Hoy', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
});

test('en móvil los botones principales se pulsan bien con el dedo', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./app/es/');
  for (const name of ['Empezar entreno', 'Full Body', 'Hoy', 'Progreso', 'Planes']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box.height, name).toBeGreaterThanOrEqual(44);
  }
});

test('el teclado virtual encoge la página para que la cabecera fija siga a la vista', async ({ page }) => {
  await page.goto('./app/es/');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /interactive-widget=resizes-content/);
});
