import { IPHONE, expect, pngSize, test } from './test.js';
import { BASE, pageUrl } from './target.js';
import { TEXTS, button, chooseFullBody, defaultPlanData } from './screens.js';

const APP_TITLE = { es: 'gymdiary · App para apuntar tus series', en: 'gymdiary · App to log your sets' };

const getPng = async (page, url) => {
  const response = await page.request.get(url);
  expect(response.status(), url).toBe(200);
  expect(response.headers()['content-type'], url).toBe('image/png');
  return pngSize(await response.body());
};

for (const lang of ['es', 'en']) {
  test(`sin datos abre la pantalla de primera vez y Usar esta rutina deja lista la app (${lang})`, async ({ page }) => {
    const t = TEXTS[lang];
    await page.goto(`./app/${lang}/`);
    if (lang === 'en') await button(page, 'Kilograms (kg)').click();
    await expect(page).toHaveTitle(APP_TITLE[lang]);
    const cards = page.locator('section.plan-card');
    await expect(page.locator('.brand')).toHaveText('gymdiary');
    await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'gymdiary');
    await expect(page.getByRole('heading', { level: 1, name: t.firstTitle, exact: true })).toBeVisible();
    await expect(page.locator('a.brand')).toHaveAttribute('href', `${BASE}${lang}/`);
    await expect(button(page, '3')).toHaveAttribute('aria-pressed', 'true');
    await expect(cards).toHaveCount(3);
    await expect(cards.first()).toContainText(t.plan);
    await expect(cards.first()).toContainText(t.recommended);
    await expect(page.getByRole('navigation')).toHaveCount(0);
    await button(page, '4').click();
    await expect(cards.first()).toContainText(t.upperLower);
    await button(page, t.viewRoutine(t.upperLower)).click();
    await expect(page.getByRole('heading', { level: 1, name: t.upperLower, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(4);
    await button(page, t.routines).click();
    await expect(button(page, '4')).toHaveAttribute('aria-pressed', 'true');
    await button(page, t.useRoutine(t.upperLower)).click();
    await expect(page.getByRole('heading', { level: 2, name: lang === 'es' ? 'Torso A' : 'Upper A' })).toBeVisible();
    await expect(page.getByText(t.firstWorkout)).toBeVisible();
    await expect(page.getByText(t.firstHint)).toBeVisible();
    await expect(button(page, t.start)).toBeVisible();
    await page.reload();
    await expect(button(page, t.start)).toBeVisible();
    await expect(page.getByText(t.firstWorkout)).toBeVisible();
  });
}

test('sin datos, la marca no se pinta sola antes de la pantalla de primera vez', async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.addInitScript(() => {
    window.brandAlone = false;
    new MutationObserver(() => {
      const root = document.getElementById('root');
      if (root?.querySelector('.brand') && !root.querySelector('h1')) window.brandAlone = true;
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('./app/es/');
  await expect(page.getByRole('heading', { level: 1, name: TEXTS.es.firstTitle, exact: true })).toBeVisible();
  expect(await page.evaluate(() => window.brandAlone)).toBe(false);
});

test('Nuevo plan abre las rutinas con la vuelta a Planes y Crear la mía no guarda nada hasta tener un ejercicio con nombre', async ({ page }) => {
  const t = TEXTS.es;
  const cards = page.locator('section.plan-card');
  await page.goto('./app/es/');
  await chooseFullBody(page, 'es');
  await button(page, t.plans).click();
  await button(page, t.newPlan).click();
  await expect(page.getByRole('heading', { level: 1, name: t.firstTitle, exact: true })).toBeVisible();
  await expect(button(page, 'Tengo una copia')).toHaveCount(0);
  await button(page, t.createOwn).click();
  await button(page, t.addDay).click();
  await button(page, 'Plan 2').click();
  await button(page, t.routines).click();
  await button(page, t.plans).click();
  await expect(cards).toHaveCount(1);
  await button(page, t.newPlan).click();
  await button(page, t.createOwn).click();
  await button(page, t.addDay).click();
  await button(page, 'Añadir ejercicio').click();
  await page.locator('#ex-name').fill('Remo');
  await button(page, 'Día 1').click();
  await button(page, 'Plan 2').click();
  await button(page, t.plans).click();
  await expect(cards).toHaveCount(2);
  await expect(cards.filter({ hasText: 'Plan 2' })).not.toContainText('Activo');
  await expect(cards.filter({ hasText: 'Full Body' })).toContainText('Activo');
});

test.describe('en un iPhone', () => {
  test.use(IPHONE);

  test('el aviso de instalación se recuerda al descartarlo', async ({ page }) => {
    await page.goto('./app/es/');
    await chooseFullBody(page, 'es');
    await page.getByRole('button', { name: 'Entendido' }).click();
    await page.reload();
    await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
    await expect(page.getByText('Instálala para usarla')).toHaveCount(0);
  });
});

test('publica un manifest instalable', async ({ page }) => {
  const response = await page.request.get('manifest.webmanifest');
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    id: BASE,
    start_url: `${BASE}app/`,
    scope: `${BASE}app/`,
    name: 'gymdiary',
    short_name: 'gymdiary',
    display: 'standalone',
    lang: 'es',
  });
});

test('el manifest lleva capturas que Chrome puede enseñar al instalar', async ({ page }) => {
  const { screenshots } = await (await page.request.get('manifest.webmanifest')).json();
  const ratios = { narrow: new Set(), wide: new Set() };
  for (const shot of screenshots) {
    const { width, height } = await getPng(page, shot.src);
    expect(`${width}x${height}`, shot.src).toBe(shot.sizes);
    expect(Math.min(width, height), shot.src).toBeGreaterThanOrEqual(320);
    expect(Math.max(width, height), shot.src).toBeLessThanOrEqual(3840);
    expect(Math.max(width, height) / Math.min(width, height), shot.src).toBeLessThanOrEqual(2.3);
    expect(shot, shot.src).toMatchObject({ type: 'image/png', label: expect.stringMatching(/\S/) });
    ratios[shot.form_factor].add(width / height);
  }
  expect([ratios.narrow.size, ratios.wide.size]).toEqual([1, 1]);
  await page.goto('./app/es/');
  const session = await page.context().newCDPSession(page);
  expect((await session.send('Page.getAppManifest')).errors).toEqual([]);
  const { installabilityErrors } = await session.send('Page.getInstallabilityErrors');
  expect(installabilityErrors.filter(error => error.errorId !== 'in-incognito')).toEqual([]);
});

for (const path of ['./app/es/', './app/en/', './es/', './en/']) {
  test(`cada pantalla de arranque de iOS de ${path} mide lo que pide`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('meta[name="apple-mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
    await expect(page.locator('meta[name="mobile-web-app-capable"]')).toHaveAttribute('content', 'yes');
    const links = await page.locator('link[rel="apple-touch-startup-image"]')
      .evaluateAll(found => found.map(link => ({ href: link.href, media: link.media })));
    expect(links).toHaveLength(15);
    expect(new Set(links.map(link => link.media)).size).toBe(links.length);
    const query = /^\(device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\) and \(orientation: portrait\)$/;
    for (const { href, media } of links) {
      expect(media).toMatch(query);
      const [width, height, ratio] = media.match(query).slice(1).map(Number);
      expect(await getPng(page, href), media).toEqual({ width: width * ratio, height: height * ratio });
    }
  });
}

test('ni las capturas ni las pantallas de arranque se guardan para usar sin conexión', async ({ page }) => {
  const worker = await (await page.request.get('sw.js')).text();
  expect(worker).toContain('app/es/index.html');
  expect(worker).not.toMatch(/screenshots\/|splash\//);
  expect(worker).not.toContain('404.html');
});

for (const lang of ['es', 'en']) {
  test(`registra el mismo service worker en ${lang}`, async ({ page }) => {
    await page.goto(`./app/${lang}/`);
    const registration = await page.evaluate(async (scope) => {
      await navigator.serviceWorker.ready;
      const found = await navigator.serviceWorker.getRegistration(scope);
      return { scriptURL: found.active?.scriptURL, scope: found.scope };
    }, `${BASE}app/`);
    expect(registration.scriptURL).toBe(pageUrl('sw.js'));
    expect(registration.scope).toBe(pageUrl('app/'));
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

for (const lang of ['es', 'en']) {
  test(`el service worker guarda las hojas de estilo de la app en ${lang}`, async ({ page }) => {
    const sw = await (await page.request.get('sw.js')).text();
    await page.goto(`./app/${lang}/`);
    const sheets = await page.locator('link[rel=stylesheet]').evaluateAll(links => links.map(link => new URL(link.href).pathname));
    expect(sheets.length).toBeGreaterThan(0);
    for (const sheet of sheets) expect(sw, sheet).toContain(sheet.split('/').pop());
  });
}

test('abre sin conexión', async ({ page, context }) => {
  await page.goto('./app/es/');
  await chooseFullBody(page, 'es');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
  await expect(page.locator('.day-row')).toHaveCount(2);
});

test('abre sin conexión en inglés', async ({ page, context }) => {
  await page.goto('./app/en/');
  await page.getByRole('button', { name: 'Kilograms (kg)' }).click();
  await chooseFullBody(page, 'en');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible();
  await expect(page.locator('.day-row')).toHaveCount(2);
});

test('la dirección antigua de la app abre sin conexión y lleva a la app en español', async ({ page, context }) => {
  await page.goto('./app/es/');
  await chooseFullBody(page, 'es');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto('./app/');
  await expect(page).toHaveURL(pageUrl('app/es/'));
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
});

for (const lang of ['es', 'en']) {
  test(`cada dirección guardada abre sin conexión aunque el servidor redirija index.html, como Cloudflare Pages (${lang})`, async ({ page, context }) => {
    const redirected = new Set();
    await context.route(/\/index\.html(\?|$)/, (route) => {
      const { pathname, search } = new URL(route.request().url());
      redirected.add(pathname);
      return route.fulfill({ status: 308, headers: { location: pathname.replace(/index\.html$/, '') + search } });
    });
    await context.addInitScript(entries => Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value)), {
      'reps-unit': 'kg',
      ...defaultPlanData('es'),
    });
    const start = { es: 'Empezar entreno', en: 'Start workout' };
    await page.goto(`./app/${lang}/`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    const saved = await page.evaluate(async () => {
      const keys = await Promise.all((await caches.keys()).map(async name => (await caches.open(name)).keys()));
      return keys.flat().map(({ url }) => new URL(url).pathname);
    });
    const pages = saved.filter(path => path.endsWith('/index.html')).sort();
    expect(pages).toEqual(['', 'en/', 'es/'].map(path => `${BASE}app/${path}index.html`).sort());
    expect([...redirected].sort()).toEqual(pages);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('button', { name: start[lang] })).toBeVisible();
    const loaded = await page.evaluate(paths => Promise.all(paths.map(async (path) => {
      const { status, redirected: moved } = await fetch(path);
      return { path, status, moved };
    })), saved);
    expect(loaded).toEqual(saved.map(path => ({ path, status: 200, moved: false })));

    for (const path of ['es/index.html', 'en/index.html', 'es/', 'en/']) {
      const response = await page.goto(`./app/${path}`);
      expect(response.status(), path).toBe(200);
      await expect(page.getByRole('button', { name: start[path.slice(0, 2)] }), path).toBeVisible();
    }
    for (const path of ['', 'index.html']) {
      await page.goto(`./app/${path}`);
      await expect(page, path).toHaveURL(pageUrl('app/en/'));
      await expect(page.getByRole('button', { name: start.en }), path).toBeVisible();
    }
  });
}

test('las pestañas llevan a Progreso y a Planes y vuelven', async ({ page }) => {
  await page.goto('./app/es/');
  await chooseFullBody(page, 'es');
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
  await chooseFullBody(page, 'es');
  for (const name of ['Empezar entreno', 'Full Body', 'Hoy', 'Progreso', 'Planes']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box.height, name).toBeGreaterThanOrEqual(44);
  }
});

test('el teclado virtual encoge la página para que la cabecera fija siga a la vista', async ({ page }) => {
  await page.goto('./app/es/');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /interactive-widget=resizes-content/);
});
