import { IPHONE, expect, test } from './test.js';
import { BASE, pageUrl } from './target.js';

const pngSize = (file) => ({ width: file.readUInt32BE(16), height: file.readUInt32BE(20) });

const getPng = async (page, url) => {
  const response = await page.request.get(url);
  expect(response.status(), url).toBe(200);
  expect(response.headers()['content-type'], url).toBe('image/png');
  return pngSize(await response.body());
};

test('el primer uso muestra el plan de ejemplo y propone su primer día', async ({ page }) => {
  await page.goto('./app/es/');
  await expect(page).toHaveTitle('gymdiary');
  await expect(page.locator('.brand')).toHaveText('gymdiary');
  await expect(page.locator('meta[name="apple-mobile-web-app-title"]')).toHaveAttribute('content', 'gymdiary');
  await expect(page.getByRole('button', { name: 'Full Body' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Día 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
  await expect(page.locator('.day-row')).toHaveCount(2);
});

test.describe('en un iPhone', () => {
  test.use(IPHONE);

  test('el aviso de instalación se recuerda al descartarlo', async ({ page }) => {
    await page.goto('./app/es/');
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
    await context.addInitScript(() => localStorage.setItem('reps-unit', 'kg'));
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
