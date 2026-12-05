import { ROUTINE_PAGES, routinePagePath } from '../src/data/routinePages.ts';
import { routinePlan } from '../src/data/routines.ts';
import { messages } from '../src/i18n/messages.ts';
import { exerciseGuideFor } from '../src/guides/exercises.ts';
import { BASE, GUIDES, pageUrl } from './target.js';
import { seed, storedData } from './screens.js';
import { expect, runAxe, test } from './test.js';

const LANGS = ['es', 'en'];

const otherOf = lang => (lang === 'es' ? 'en' : 'es');

const href = (routine, lang) => `${BASE}${routinePagePath(routine, lang)}`;

const storedPlans = page => page.evaluate(() => JSON.parse(localStorage.getItem('reps-plans')));

for (const lang of LANGS) {
  const m = messages[lang];
  for (const { routine } of ROUTINE_PAGES) {
    const copy = m.routinePages.pages[routine];
    const path = routinePagePath(routine, lang);

    test.describe(`${path}`, () => {
      test('lleva su titular, su título y la tabla de la app', async ({ page }) => {
        await page.goto(`./${path}`);
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(copy.headline);
        await expect(page).toHaveTitle(copy.title);
        for (const day of routinePlan(routine, lang).days) {
          const table = page.getByRole('table', { name: day.label, exact: true });
          await expect(table.getByRole('row')).toHaveCount(day.exercises.length + 1);
          for (const [index, exercise] of day.exercises.entries()) {
            const row = table.getByRole('row').nth(index + 1);
            await expect(row.getByRole('rowheader')).toHaveText(exercise.name);
            await expect(row.getByRole('cell')).toHaveText(`${exercise.sets} × ${exercise.reps}`);
          }
        }
      });

      test('los ejercicios con guía la enlazan y los enlaces del texto responden 200', async ({ page }) => {
        await page.goto(`./${path}`);
        for (const day of routinePlan(routine, lang).days) {
          const table = page.getByRole('table', { name: day.label, exact: true });
          for (const [index, exercise] of day.exercises.entries()) {
            const header = table.getByRole('row').nth(index + 1).getByRole('rowheader');
            const guide = exerciseGuideFor(exercise.name, lang);
            if (guide) {
              await expect(header.getByRole('link')).toHaveAttribute('href', `${BASE}${GUIDES.find(entry => entry.id === guide)[lang]}`);
            } else {
              await expect(header.getByRole('link')).toHaveCount(0);
            }
          }
        }
        const hrefs = await page.locator('main .routine-intro a, main .routine-section p a').evaluateAll(links => links.map(link => link.getAttribute('href')));
        expect(hrefs.length).toBeGreaterThanOrEqual(3);
        for (const target of hrefs) {
          expect(target.startsWith(BASE)).toBe(true);
          expect(target).not.toBe(`${BASE}${path}`);
          expect((await page.request.get(target)).status()).toBe(200);
        }
      });

      test('enlaza la app con la rutina, las otras cinco y el otro idioma', async ({ page }) => {
        await page.goto(`./${path}`);
        const use = page.getByRole('link', { name: m.routines.use, exact: true });
        await expect(use).toHaveCount(2);
        for (const link of await use.all()) {
          await expect(link).toHaveAttribute('href', `${BASE}app/${lang}/#routine=${routine}`);
        }
        await expect(page.locator('header.top').getByRole('link', { name: m.landing.navOpen })).toHaveAttribute('href', `${BASE}app/${lang}/`);
        const others = ROUTINE_PAGES.filter(entry => entry.routine !== routine);
        await expect(page.locator('main .routine-more a')).toHaveCount(others.length);
        for (const entry of others) {
          await expect(page.locator('main .routine-more').locator(`a[href="${href(entry.routine, lang)}"]`)).toBeVisible();
        }
        await expect(page.locator('.nav-lang')).toHaveAttribute('href', href(routine, otherOf(lang)));
      });

      for (const viewport of [{ width: 390, height: 844 }, { width: 320, height: 640 }]) {
        test(`a ${viewport.width} px el botón de usar la rutina se ve sin desplazarse`, async ({ page }) => {
          await page.setViewportSize(viewport);
          await page.goto(`./${path}`);
          await expect(page.getByRole('link', { name: m.routines.use, exact: true }).first()).toBeInViewport({ ratio: 1 });
        });
      }

      test('a 320 px no hay desplazamiento horizontal', async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 640 });
        await page.goto(`./${path}`);
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }));
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
      });

      test('a 390 px axe no encuentra fallos', async ({ page }) => {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.goto(`./${path}`);
        expect((await runAxe(page)).violations).toEqual([]);
      });
    });
  }
}

test('usar la rutina sin datos abre la app en Hoy con la rutina, sin la pantalla de primera vez', async ({ page }) => {
  await page.goto('./es/rutina-torso-pierna/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('reps-unit', 'kg');
  });
  await page.getByRole('link', { name: 'Usar esta rutina', exact: true }).first().click();
  await expect(page).toHaveURL(pageUrl('app/es/'));
  await expect(page.getByRole('heading', { level: 2, name: 'Torso A' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '¿Cuántos días entrenas?' })).toHaveCount(0);
  expect(await storedPlans(page)).toEqual({ activePlanId: 'upper-lower', plans: [routinePlan('upper-lower', 'es')] });
});

test('con datos, la rutina se añade y se activa sin tocar los entrenos, y repetirlo no la duplica', async ({ page }) => {
  await page.goto('./en/5x5-workout/');
  await seed(page, storedData('en'));
  const sessions = await page.evaluate(() => localStorage.getItem('reps-sessions'));
  const before = await storedPlans(page);
  await page.getByRole('link', { name: 'Use this routine', exact: true }).first().click();
  await expect(page).toHaveURL(pageUrl('app/en/'));
  await expect(page.getByRole('heading', { level: 2, name: 'Workout A' })).toBeVisible();
  await expect(page.getByText("You're now using 5×5")).toBeVisible();
  const after = await storedPlans(page);
  expect(after.activePlanId).toBe('five-by-five');
  expect(after.plans).toEqual([...before.plans, routinePlan('five-by-five', 'en')]);
  expect(await page.evaluate(() => localStorage.getItem('reps-sessions'))).toBe(sessions);
  await page.goto('./en/5x5-workout/');
  await page.getByRole('link', { name: 'Use this routine', exact: true }).last().click();
  await expect(page).toHaveURL(pageUrl('app/en/'));
  await expect(page.getByRole('heading', { level: 2, name: 'Workout A' })).toBeVisible();
  expect(await storedPlans(page)).toEqual(after);
});

test('el enlace a la rutina no se queda en la dirección ni se vuelve a aplicar al recargar', async ({ page }) => {
  await page.goto('./es/rutina-5x5/');
  await page.evaluate(() => {
    localStorage.clear();
    localStorage.setItem('reps-unit', 'kg');
  });
  await page.getByRole('link', { name: 'Usar esta rutina', exact: true }).first().click();
  await expect(page.getByRole('heading', { level: 2, name: 'Entreno A' })).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await page.evaluate(() => {
    const plans = JSON.parse(localStorage.getItem('reps-plans'));
    plans.plans[0].name = 'Mi 5x5';
    localStorage.setItem('reps-plans', JSON.stringify(plans));
  });
  await page.reload();
  await expect(page.getByRole('heading', { level: 2, name: 'Entreno A' })).toBeVisible();
  expect((await storedPlans(page)).plans[0].name).toBe('Mi 5x5');
});

test('con la app ya abierta, cambiar el fragmento a una rutina la aplica sin cerrarla', async ({ page }) => {
  await page.goto('./app/en/');
  await seed(page, storedData('en'));
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible();
  const before = await storedPlans(page);
  await page.evaluate(() => {
    location.hash = '#routine=beginner';
  });
  await expect(page.getByText("You're now using Beginner")).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  const after = await storedPlans(page);
  expect(after.activePlanId).toBe('beginner');
  expect(after.plans).toEqual([...before.plans, routinePlan('beginner', 'en')]);
});

test('con el enlace a una rutina que no existe la app abre la pantalla de primera vez', async ({ page }) => {
  await page.goto('./app/es/#routine=no-existe');
  await expect(page.getByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('reps-plans'))).toBeNull();
});

test('el enlace de idioma guarda la elección y lleva a la misma rutina en el otro idioma', async ({ page }) => {
  await page.goto('./es/rutina-torso-pierna/');
  await page.locator('.nav-lang').click();
  await expect(page).toHaveURL(pageUrl('en/upper-lower-split/'));
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await page.evaluate(() => localStorage.getItem('reps-lang'))).toBe('en');
});
