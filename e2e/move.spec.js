import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { expect, test } from './test.js';
import { NOW, TEXTS, button, screenProblems, seed, startDay, storedData } from './screens.js';
import { BASE, pageUrl } from './target.js';

const NEW = 'https://gymdiary.pages.dev';
const OLD = BASE === '/reps/';
const DIST = path.join(import.meta.dirname, '..', 'dist');
const PHONE = { width: 390, height: 844 };
const VIEWPORTS = [PHONE, { width: 1440, height: 900 }];

const MOVE = {
  es: {
    title: /^Nos mudamos/,
    text: 'Abre la nueva app con tus datos. Aquí no se borra nada.',
    textEmpty: 'Abre la nueva app en gymdiary.pages.dev.',
    tooBig: 'Tus datos no caben en el enlace. Exporta una copia e impórtala en la nueva app.',
    open: 'Abrir la nueva app',
    export: 'Exportar copia',
    replaceTitle: '¿Reemplazar tus datos?',
    replaceText: 'Lo que tienes en esta app se reemplazará por lo de la app anterior: 2 planes y 6 entrenos.',
    replace: 'Reemplazar',
    imported: '✓ Datos importados',
    invalid: /El enlace no trae datos válidos/,
    newer: /Esta copia es de una versión más nueva/,
    withWorkout: 'Se perderá también tu entreno a medias.',
    unfinished: 'Tienes un entreno sin terminar',
    allCount: 'Todos los entrenos (6)',
    pounds: /lb/,
  },
  en: {
    title: /^We've moved/,
    text: 'Open the new app with your data. Nothing is deleted here.',
    textEmpty: 'Open the new app at gymdiary.pages.dev.',
    tooBig: "Your data doesn't fit in the link. Export a backup and import it in the new app.",
    open: 'Open the new app',
    export: 'Export backup',
    replaceTitle: 'Replace your data?',
    replaceText: "What you have in this app will be replaced with what's in the old app: 2 plans and 6 workouts.",
    replace: 'Replace',
    imported: '✓ Data imported',
    invalid: /The link has no valid data/,
    newer: /This backup comes from a newer version/,
    withWorkout: 'Your unfinished workout will be lost too.',
    unfinished: 'You have an unfinished workout',
    allCount: 'All workouts (6)',
    pounds: /lb/,
  },
};

const ownData = lang => storedData(lang, lang === 'en' ? { 'reps-unit': 'lb' } : {});

const snapshot = (page) => page.evaluate(() => {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('reps-')) data[key] = localStorage.getItem(key);
  }
  return Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)));
});

const contentOf = data => ({
  plans: JSON.parse(data['reps-plans']),
  sessions: JSON.parse(data['reps-sessions']),
  unit: data['reps-unit'],
});

const open = async (page, lang, data) => {
  await page.clock.setFixedTime(NOW);
  await page.goto(`./app/${lang}/`);
  await seed(page, data);
  await expect(button(page, TEXTS[lang].start)).toBeVisible();
};

const question = (page, name) => page.getByRole('alertdialog', { name });

const letters = (seedValue, length) => {
  let state = seedValue;
  return Array.from({ length }, () => {
    state = (state * 48271) % 2147483647;
    return String.fromCharCode(97 + (state % 26));
  }).join('');
};

const heavyData = (lang) => {
  const sessions = Array.from({ length: 150 }, (_, i) => ({
    planId: 'plan1',
    dayId: 'day1',
    date: new Date(Date.UTC(2026, 0, 1 + i, 18)).toISOString(),
    exercises: { squat: { 1: { weight: '60', reps: '8', done: true } } },
    notes: { squat: letters(i + 1, 2000) },
    unit: 'kg',
    names: { squat: TEXTS[lang].names.squat },
  }));
  return storedData(lang, { 'reps-sessions': JSON.stringify(sessions) });
};

test.use({ allowedOrigins: [NEW], serviceWorkers: 'block' });

test.describe('desde la dirección antigua', () => {
  test.skip(!OLD, 'solo en el build de /reps/');

  const serveNewApp = async (context) => {
    const index = path.join(DIST, 'app', 'es', 'index.html');
    if (!fs.existsSync(index)) throw new Error('dist is missing: run npm run build first');
    expect(fs.readFileSync(index, 'utf8'), 'dist es el build de la dirección nueva').not.toContain('/reps/');
    await context.route(`${NEW}/**`, (route) => {
      const { pathname } = new URL(route.request().url());
      const file = path.join(DIST, pathname.endsWith('/') ? `${pathname}index.html` : pathname);
      return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
    });
  };

  const notice = (page, lang) => page.getByRole('link', { name: MOVE[lang].title });

  const readyLink = async (page, lang, format = 'z') => {
    const link = notice(page, lang);
    await expect(link).toHaveAttribute('href', new RegExp(`^${NEW}/app/${lang}/#move=${format}[A-Za-z0-9_-]+$`));
    return link;
  };

  const oldSnapshot = async (page, baseURL) => {
    await page.goto(new URL('icon.svg', baseURL).href);
    return snapshot(page);
  };

  const arrived = async (page, lang) => {
    await expect(page).toHaveURL(`${NEW}/app/${lang}/`);
    await expect(page.getByText(MOVE[lang].imported)).toBeVisible();
    await expect(button(page, TEXTS[lang].start)).toBeVisible();
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.move')).toHaveCount(0);
  };

  const importFile = async (page, lang, file) => {
    await page.locator('input[type="file"]').setInputFiles(file);
    await question(page, MOVE[lang].replaceTitle).getByRole('button', { name: MOVE[lang].replace }).click();
    await expect(page.getByText(MOVE[lang].imported)).toBeVisible();
  };

  const exportFile = async (page, lang, testInfo) => {
    const downloading = page.waitForEvent('download');
    await button(page, MOVE[lang].export).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/^reps-\d{4}-\d{2}-\d{2}\.json$/);
    const file = testInfo.outputPath(download.suggestedFilename());
    await download.saveAs(file);
    return file;
  };

  for (const lang of Object.keys(MOVE)) {
    const t = TEXTS[lang];
    const move = MOVE[lang];

    test.describe(lang, () => {
      test('Hoy avisa y enlaza la app nueva en su idioma con los datos detrás de la almohadilla', async ({ page }) => {
        const data = ownData(lang);
        await open(page, lang, data);
        const link = await readyLink(page, lang);
        await expect(link).toContainText(move.text);
        await expect(link).not.toHaveAttribute('target');
        const url = new URL(await link.getAttribute('href'));
        expect(url.search).toBe('');
        const carried = JSON.parse(gunzipSync(Buffer.from(url.hash.slice('#move=z'.length), 'base64url')));
        expect(carried).toMatchObject({ app: 'reps', version: 3, ...contentOf(data) });
      });

      for (const viewport of VIEWPORTS) {
        test(`a ${viewport.width} px un toque lo lleva todo y no cambia lo guardado aquí`, async ({ page, context, baseURL }) => {
          await page.setViewportSize(viewport);
          await serveNewApp(context);
          await open(page, lang, ownData(lang));
          const link = await readyLink(page, lang);
          await expect(button(page, t.start)).toBeInViewport({ ratio: 1 });
          const before = await snapshot(page);

          await link.click();

          await arrived(page, lang);
          const moved = await snapshot(page);
          expect(Object.keys(moved)).toEqual(['reps-lang', 'reps-plans', 'reps-sessions', 'reps-unit', 'reps-version']);
          expect(contentOf(moved)).toEqual(contentOf(before));
          await button(page, t.progress).click();
          await expect(button(page, move.allCount)).toBeVisible();
          expect(await oldSnapshot(page, baseURL)).toEqual(before);
        });
      }

      test('con el teclado, Intro sobre el aviso hace la mudanza', async ({ page, context }) => {
        await serveNewApp(context);
        await open(page, lang, ownData(lang));
        const link = await readyLink(page, lang);
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await page.keyboard.press('Tab');
        await expect(link).toBeFocused();
        await page.keyboard.press('Enter');
        await arrived(page, lang);
      });

      test('ninguna petición lleva los datos ni una consulta', async ({ page, context }) => {
        await serveNewApp(context);
        const requests = [];
        context.on('request', request => requests.push(request));
        await open(page, lang, ownData(lang));
        const link = await readyLink(page, lang);
        const payload = (await link.getAttribute('href')).split('#move=z')[1];
        await link.click();
        await arrived(page, lang);
        const sent = await Promise.all(requests.map(async request => ({
          url: request.url(),
          all: [request.url(), request.postData() ?? '', JSON.stringify(await request.allHeaders())].join('\n'),
        })));
        expect(sent.map(({ url }) => url)).toContain(`${NEW}/app/${lang}/`);
        expect(payload.length).toBeGreaterThan(200);
        expect(sent.filter(({ all }) => all.includes('move=') || all.includes(payload.slice(0, 40))).map(({ url }) => url)).toEqual([]);
        expect(sent.filter(({ url }) => url.includes('?')).map(({ url }) => url)).toEqual([]);
      });

      test('sin nada que llevar abre la app nueva sin datos', async ({ page, context }) => {
        await serveNewApp(context);
        await page.goto(`./app/${lang}/`);
        if (lang === 'en') await button(page, 'Kilograms (kg)').click();
        const link = notice(page, lang);
        await expect(link).toHaveAttribute('href', `${NEW}/app/${lang}/`);
        await expect(link).toContainText(move.textEmpty);
        await link.click();
        await expect(page).toHaveURL(`${NEW}/app/${lang}/`);
        if (lang === 'en') await expect(page.getByRole('dialog')).toBeVisible();
        else await expect(page.getByRole('heading', { level: 1, name: t.firstTitle, exact: true })).toBeVisible();
      });

      test('quien eligió libras y no tiene entrenos llega en libras', async ({ page, context, baseURL }) => {
        await serveNewApp(context);
        await page.goto(`./app/${lang}/`);
        await seed(page, { 'reps-version': '3', 'reps-sessions': '[]', 'reps-unit': 'lb' });
        const link = await readyLink(page, lang);
        const before = await snapshot(page);
        await link.click();
        await arrived(page, lang);
        const moved = await snapshot(page);
        expect(moved['reps-unit']).toBe('lb');
        expect(JSON.parse(moved['reps-sessions'])).toEqual([]);
        expect(await oldSnapshot(page, baseURL)).toEqual(before);
      });

      test('si los datos no caben ofrece la copia en archivo, que se importa en la app nueva', async ({ page, context }, testInfo) => {
        await serveNewApp(context);
        const data = heavyData(lang);
        await open(page, lang, data);
        await expect(page.getByText(move.tooBig)).toBeVisible();
        await expect(page.getByRole('link', { name: move.open })).toHaveAttribute('href', `${NEW}/app/${lang}/`);
        for (const width of [390, 320, 1440]) {
          await page.setViewportSize({ width, height: 844 });
          expect(await screenProblems(page, `no cabe a ${width}`, 'app')).toEqual([]);
        }
        const before = await snapshot(page);
        const file = await exportFile(page, lang, testInfo);
        expect(await snapshot(page)).toEqual(before);
        await page.getByRole('link', { name: move.open }).click();
        await expect(page).toHaveURL(`${NEW}/app/${lang}/`);
        if (lang === 'en') await button(page, 'Kilograms (kg)').click();
        await importFile(page, lang, file);
        expect(contentOf(await snapshot(page))).toEqual(contentOf(data));
      });

      test('la copia en archivo de la app anterior se importa en la nueva', async ({ page, context }, testInfo) => {
        await serveNewApp(context);
        const data = ownData(lang);
        await open(page, lang, data);
        await button(page, t.plans).click();
        const file = await exportFile(page, lang, testInfo);
        await page.goto(`${NEW}/app/${lang}/`);
        if (lang === 'en') await button(page, 'Kilograms (kg)').click();
        await importFile(page, lang, file);
        expect(contentOf(await snapshot(page))).toEqual(contentOf(data));
      });

      test('sin CompressionStream el enlace va sin comprimir y también se importa', async ({ page, context }) => {
        await serveNewApp(context);
        await context.addInitScript(() => {
          delete window.CompressionStream;
          delete window.DecompressionStream;
        });
        const data = ownData(lang);
        await open(page, lang, data);
        expect(await page.evaluate(() => typeof window.CompressionStream)).toBe('undefined');
        const link = await readyLink(page, lang, 'j');
        await link.click();
        await arrived(page, lang);
        expect(contentOf(await snapshot(page))).toEqual(contentOf(data));
      });

      for (const width of [390, 320, 1440]) {
        test(`a ${width} px el aviso cumple las medidas`, async ({ page }) => {
          await page.setViewportSize({ width, height: 844 });
          await open(page, lang, ownData(lang));
          const link = await readyLink(page, lang);
          expect(await screenProblems(page, 'hoy', 'app')).toEqual([]);
          if (width >= PHONE.width) expect((await link.boundingBox()).height).toBeLessThanOrEqual(76);
        });
      }
    });
  }
});

test.describe('en la dirección nueva', () => {
  test.skip(OLD, 'solo en el build de la dirección nueva');

  const linkWith = (data, extra = {}) => {
    const backup = { app: 'reps', version: 3, exportedAt: NOW.toISOString(), ...contentOf(data), ...extra };
    return `#move=z${gzipSync(JSON.stringify(backup)).toString('base64url')}`;
  };

  const arrive = async (page, lang, hash) => {
    await page.clock.setFixedTime(NOW);
    await page.goto('about:blank');
    await page.goto(`./app/${lang}/${hash}`);
  };

  const fewer = (lang) => {
    const data = storedData(lang);
    return { ...data, 'reps-sessions': JSON.stringify(JSON.parse(data['reps-sessions']).slice(0, 1)) };
  };

  const clean = (page, lang) => expect(page).toHaveURL(pageUrl(`app/${lang}/`));

  test('quita los datos de la dirección antes de que cargue la app', async ({ page }) => {
    await page.route('**/assets/*.js', route => route.abort());
    const hash = linkWith(storedData('es'));
    await arrive(page, 'es', hash);
    await clean(page, 'es');
    expect(await page.evaluate(() => [location.hash, window.gymdiaryMove])).toEqual(['', hash]);
    await expect(page.locator('.app')).toHaveCount(0);
  });

  test.describe('en una ventana ya abierta', () => {
    const t = TEXTS.es;
    const move = MOVE.es;

    const follow = (page, hash) => page.evaluate((fragment) => {
      location.hash = fragment;
    }, hash);

    test('un enlace que llega recarga la app, pregunta y limpia la dirección', async ({ page }) => {
      await open(page, 'es', fewer('es'));
      const before = await snapshot(page);
      await follow(page, linkWith(storedData('es')));
      const dialog = question(page, move.replaceTitle);
      await expect(dialog).toBeVisible();
      await clean(page, 'es');
      await dialog.getByRole('button', { name: t.cancel }).click();
      await expect(button(page, t.start)).toBeVisible();
      expect(await snapshot(page)).toEqual(before);
    });

    test('sin datos importa sin preguntar el enlace que le llega', async ({ page }) => {
      await page.goto('./app/es/');
      await expect(page.getByRole('heading', { level: 1, name: t.firstTitle, exact: true })).toBeVisible();
      await follow(page, linkWith(storedData('es')));
      await expect(page.getByText(move.imported)).toBeVisible();
      await clean(page, 'es');
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
      expect(contentOf(await snapshot(page))).toEqual(contentOf(storedData('es')));
    });

    test('con un entreno en marcha no lo pierde: avisa y al cancelar lo retoma', async ({ page }) => {
      await open(page, 'es', fewer('es'));
      await startDay(page, t, t.days[0]);
      const first = button(page, t.mark(1, t.names.squat));
      await first.click();
      await expect(first).toHaveAttribute('aria-pressed', 'true');
      const before = await snapshot(page);
      expect(before['reps-wip']).toBeDefined();
      await follow(page, linkWith(storedData('es')));
      const dialog = question(page, move.replaceTitle);
      await expect(dialog).toContainText(move.withWorkout);
      await clean(page, 'es');
      await dialog.getByRole('button', { name: t.cancel }).click();
      await question(page, move.unfinished).getByRole('button', { name: t.resume }).click();
      await expect(first).toHaveAttribute('aria-pressed', 'true');
      expect(await snapshot(page)).toEqual(before);
      await page.goBack();
      await expect(question(page, t.exitTitle)).toBeVisible();
      await clean(page, 'es');
    });

    test('otra almohadilla no recarga la app', async ({ page }) => {
      await open(page, 'es', fewer('es'));
      await page.evaluate(() => { window.sameDocument = true; });
      await follow(page, '#otra');
      await expect(page).toHaveURL(pageUrl('app/es/#otra'));
      await expect(button(page, t.start)).toBeVisible();
      expect(await page.evaluate(() => window.sameDocument)).toBe(true);
    });
  });

  test('no toca otra almohadilla', async ({ page }) => {
    await arrive(page, 'es', '#otra');
    await expect(page.getByRole('heading', { level: 1, name: TEXTS.es.firstTitle, exact: true })).toBeVisible();
    await expect(page).toHaveURL(pageUrl('app/es/#otra'));
    expect(await page.evaluate(() => window.gymdiaryMove)).toBeUndefined();
  });

  for (const lang of Object.keys(MOVE)) {
    const t = TEXTS[lang];
    const move = MOVE[lang];

    test.describe(lang, () => {
      test('no avisa de ninguna mudanza', async ({ page }) => {
        await open(page, lang, storedData(lang));
        const none = async () => {
          await expect(page.locator('.move')).toHaveCount(0);
          await expect(page.getByText(move.title)).toHaveCount(0);
        };
        await none();
        await button(page, t.progress).click();
        await expect(page.getByRole('heading', { level: 1, name: t.progress })).toBeVisible();
        await none();
        await button(page, t.plans).click();
        await expect(page.getByRole('heading', { level: 1, name: t.plans })).toBeVisible();
        await none();
      });

      test('una app sin datos los importa sin preguntar y recargar no los vuelve a importar', async ({ page }) => {
        const data = ownData(lang);
        await arrive(page, lang, linkWith(data));
        await expect(page.getByText(move.imported)).toBeVisible();
        await clean(page, lang);
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(button(page, t.start)).toBeVisible();
        const imported = await snapshot(page);
        expect(contentOf(imported)).toEqual(contentOf(data));
        if (data['reps-unit'] === 'lb') await expect(page.locator('.hero-ex-last').first()).toHaveText(move.pounds);
        await page.reload();
        await expect(button(page, t.start)).toBeVisible();
        await expect(page.getByText(move.imported)).toHaveCount(0);
        expect(await snapshot(page)).toEqual(imported);
      });

      test('con datos propios pregunta: cancelar no cambia nada y aceptar reemplaza', async ({ page }) => {
        await open(page, lang, fewer(lang));
        const before = await snapshot(page);
        const incoming = storedData(lang);
        await arrive(page, lang, linkWith(incoming));
        const dialog = question(page, move.replaceTitle);
        await expect(dialog).toBeVisible();
        await expect(dialog).toContainText(move.replaceText);
        await expect(dialog).not.toContainText(move.withWorkout);
        await clean(page, lang);
        await dialog.getByRole('button', { name: t.cancel }).click();
        await expect(button(page, t.start)).toBeVisible();
        expect(await snapshot(page)).toEqual(before);
        await arrive(page, lang, linkWith(incoming));
        await dialog.getByRole('button', { name: move.replace }).click();
        await expect(page.getByText(move.imported)).toBeVisible();
        expect(contentOf(await snapshot(page))).toEqual(contentOf(incoming));
      });

      test('con un entreno a medias avisa de que se perderá', async ({ page }) => {
        const wip = JSON.stringify({
          planId: 'plan1',
          dayId: 'day1',
          workout: { squat: { 1: { weight: '70', reps: '8', done: true } } },
          notes: {},
          startedAt: NOW.getTime(),
          unit: 'kg',
        });
        await page.clock.setFixedTime(NOW);
        await page.goto(`./app/${lang}/`);
        await page.evaluate((entries) => {
          localStorage.clear();
          Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
        }, { ...fewer(lang), 'reps-lang': lang, 'reps-wip': wip });
        const before = await snapshot(page);
        await arrive(page, lang, linkWith(storedData(lang)));
        const dialog = question(page, move.replaceTitle);
        await expect(dialog).toContainText(move.withWorkout);
        await dialog.getByRole('button', { name: t.cancel }).click();
        await expect(question(page, move.unfinished)).toBeVisible();
        expect(await snapshot(page)).toEqual(before);
        await arrive(page, lang, linkWith(storedData(lang)));
        await dialog.getByRole('button', { name: move.replace }).click();
        await expect(page.getByText(move.imported)).toBeVisible();
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        expect((await snapshot(page))['reps-wip']).toBeUndefined();
      });

      test('un color de día que apunta a otro sitio no hace ninguna petición', async ({ page }) => {
        const data = storedData(lang);
        const plans = JSON.parse(data['reps-plans']);
        plans.plans[0].days.forEach((day) => { day.color = 'url(https://example.invalid/color.png)'; });
        await arrive(page, lang, linkWith({ ...data, 'reps-plans': JSON.stringify(plans) }));
        await expect(page.getByText(move.imported)).toBeVisible();
        await expect(page.locator('.day-row .dot').first()).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        await page.reload();
        await expect(button(page, t.start)).toBeVisible();
        await button(page, t.progress).click();
        await expect(page.getByRole('heading', { level: 1, name: t.progress })).toBeVisible();
        expect((await snapshot(page))['reps-plans']).not.toContain('url(');
      });

      for (const [name, hashOf, message] of [
        ['cortado', data => linkWith(data).slice(0, -20), 'invalid'],
        ['sin sentido', () => '#move=zAAAA', 'invalid'],
        ['de una versión más nueva', data => linkWith(data, { version: 99 }), 'newer'],
      ]) {
        test(`un enlace ${name} avisa y deja los datos como estaban`, async ({ page }) => {
          await open(page, lang, fewer(lang));
          const before = await snapshot(page);
          await arrive(page, lang, hashOf(storedData(lang)));
          await expect(page.getByText(move[message])).toBeVisible();
          await clean(page, lang);
          await expect(page.getByRole('alertdialog')).toHaveCount(0);
          expect(await snapshot(page)).toEqual(before);
        });
      }

      test('con la app abierta en otra ventana, importa al usarla aquí', async ({ page, context }) => {
        await page.goto(`./app/${lang}/`);
        if (lang === 'en') await button(page, 'Kilograms (kg)').click();
        await expect(page.getByRole('heading', { level: 1, name: t.firstTitle, exact: true })).toBeVisible();
        const other = await context.newPage();
        const data = ownData(lang);
        await arrive(other, lang, linkWith(data));
        await expect(other.getByRole('heading', { level: 1, name: t.elsewhere, exact: true })).toBeVisible();
        await clean(other, lang);
        await button(other, t.useHere).click();
        await expect(other.getByText(move.imported)).toBeVisible();
        expect(contentOf(await snapshot(other))).toEqual(contentOf(data));
        await expect(page.getByRole('heading', { level: 1, name: t.elsewhere, exact: true })).toBeVisible();
      });
    });
  }
});
