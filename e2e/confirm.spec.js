import { expect, test } from './test.js';

const START = new Date('2026-11-26T10:00:00.000Z');
const PAUSED = new Date('2026-11-26T11:00:00.000Z');

const done = { weight: '60', reps: '8', done: true };

const SESSION = { planId: 'plan1', dayId: 'day1', date: '2026-11-23T10:00:00.000Z', exercises: { squat: { 1: done } }, notes: {}, unit: 'kg' };

const WIP = { planId: 'plan1', dayId: 'day1', workout: { squat: { 1: done } }, notes: {}, startedAt: START.getTime(), unit: 'kg' };

const LANGS = {
  es: {
    progress: 'Progreso',
    plans: 'Planes',
    unfinished: 'Tienes un entreno sin terminar',
    discard: 'Descartar',
    discardTitle: '¿Descartar el entreno?',
    removeLink: /^Borrar todo el entreno/,
    removeTitle: '¿Borrar todo el entreno?',
    removeConfirm: 'Borrar entreno',
    cancel: 'Cancelar',
    close: 'Cerrar',
    menu: 'Más opciones de Segundo',
    removePlan: 'Borrar plan',
  },
  en: {
    progress: 'Progress',
    plans: 'Plans',
    unfinished: 'You have an unfinished workout',
    discard: 'Discard',
    discardTitle: 'Discard the workout?',
    removeLink: /^Delete the whole workout/,
    removeTitle: 'Delete the whole workout?',
    removeConfirm: 'Delete workout',
    cancel: 'Cancel',
    close: 'Close',
    menu: 'More options for Segundo',
    removePlan: 'Delete plan',
  },
};

const PLANS = {
  activePlanId: 'plan1',
  plans: [
    { id: 'plan1', name: 'Primero', days: [{ id: 'day1', label: 'Día A', color: '#22c55e', exercises: [{ id: 'squat', name: 'Sentadilla', sets: 3, reps: '8' }] }] },
    { id: 'plan2', name: 'Segundo', days: [] },
  ],
};

const read = (page, key) => page.evaluate((name) => localStorage.getItem(name), key);

const centre = async (locator) => {
  const box = await locator.boundingBox();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
};

const POINTERS = {
  dedo: { options: { hasTouch: true, viewport: { width: 390, height: 844 } }, tap: (page, at) => page.touchscreen.tap(at.x, at.y) },
  ratón: { options: { viewport: { width: 1440, height: 900 } }, tap: (page, at) => page.mouse.click(at.x, at.y) },
};

for (const [pointer, { options, tap }] of Object.entries(POINTERS)) {
  for (const [lang, t] of Object.entries(LANGS)) {
    test.describe(`doble toque con ${pointer} (${lang})`, () => {
      test.use(options);

      const open = async (page, extra = {}) => {
        await page.clock.install({ time: START });
        await page.goto(`./${lang}/`);
        await page.evaluate((entries) => {
          localStorage.clear();
          Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
        }, { 'reps-version': '3', 'reps-unit': 'kg', 'reps-plans': JSON.stringify(PLANS), 'reps-sessions': JSON.stringify([SESSION]), ...extra });
        await page.goto(`./app/${lang}/`);
        await expect(page.locator('.tabbar, [role=alertdialog], .days-row').first()).toBeVisible();
        await page.clock.pauseAt(PAUSED);
      };

      const confirmation = (page, name) => page.getByRole('alertdialog', { name });

      const doubleTap = async (page, trigger, title, gap) => {
        const at = await centre(trigger);
        await tap(page, at);
        await expect(confirmation(page, title)).toBeVisible();
        await page.clock.runFor(gap);
        await tap(page, at);
        await expect(confirmation(page, title)).toBeVisible();
      };

      const deliberate = async (page, title, name) => {
        await page.clock.runFor(500);
        await tap(page, await centre(confirmation(page, title).getByRole('button', { name, exact: true })));
        await expect(confirmation(page, title)).toHaveCount(0);
      };

      for (const gap of [0, 60, 150, 300, 450]) {
        test(`a ${gap} ms no descarta el entreno sin terminar y un toque después sí`, async ({ page }) => {
          await open(page, { 'reps-wip': JSON.stringify(WIP) });
          const wip = await read(page, 'reps-wip');
          await page.clock.runFor(500);
          await doubleTap(page, confirmation(page, t.unfinished).getByRole('button', { name: t.discard }), t.discardTitle, gap);
          expect(await read(page, 'reps-wip')).toBe(wip);
          await deliberate(page, t.discardTitle, t.discard);
          await expect.poll(() => read(page, 'reps-wip')).toBeNull();
        });

        test(`a ${gap} ms no borra el entreno guardado y un toque después sí`, async ({ page }) => {
          await open(page);
          await page.getByRole('button', { name: t.progress, exact: true }).click();
          await page.locator('button.recent-row').click();
          const before = await read(page, 'reps-sessions');
          await doubleTap(page, page.getByRole('button', { name: t.removeLink }), t.removeTitle, gap);
          expect(await read(page, 'reps-sessions')).toBe(before);
          await deliberate(page, t.removeTitle, t.removeConfirm);
          await expect.poll(() => read(page, 'reps-sessions')).toBe('[]');
        });
      }

      for (const gap of [0, 60, 150, 300, 450]) {
        test(`un doble toque a ${gap} ms sobre Cancelar no guarda lo que estaba sin guardar`, async ({ page }) => {
          await open(page);
          await page.getByRole('button', { name: t.progress, exact: true }).click();
          await page.locator('button.recent-row').click();
          const before = await read(page, 'reps-sessions');
          const reps = page.getByRole('dialog').getByRole('spinbutton').nth(0);
          await reps.fill('3');
          await tap(page, await centre(page.getByRole('button', { name: t.removeLink })));
          await expect(confirmation(page, t.removeTitle)).toBeVisible();
          await page.clock.runFor(500);
          const at = await centre(confirmation(page, t.removeTitle).getByRole('button', { name: t.cancel, exact: true }));
          await tap(page, at);
          await expect(page.getByRole('dialog')).toBeVisible();
          await page.clock.runFor(gap);
          await tap(page, at);
          await expect(page.getByRole('dialog')).toBeVisible();
          await expect(reps).toHaveValue('3');
          await expect(page.getByRole('button', { name: t.close, exact: true })).toBeFocused();
          expect(await read(page, 'reps-sessions')).toBe(before);
          await page.clock.runFor(500);
          await tap(page, at);
          await expect(page.getByRole('dialog')).toHaveCount(0);
          expect(await read(page, 'reps-sessions')).toContain('"reps":"3"');
        });
      }

      test('un toque que la pregunta ignora no le quita el foco', async ({ page }) => {
        await open(page);
        await page.getByRole('button', { name: t.progress, exact: true }).click();
        await page.locator('button.recent-row').click();
        const before = await read(page, 'reps-sessions');
        await tap(page, await centre(page.getByRole('button', { name: t.removeLink })));
        const confirm = confirmation(page, t.removeTitle);
        const cancel = confirm.getByRole('button', { name: t.cancel, exact: true });
        await expect(cancel).toBeFocused();
        for (const target of [confirm.getByRole('button', { name: t.removeConfirm }), cancel, confirm.getByRole('heading')]) {
          await page.clock.runFor(60);
          await tap(page, await centre(target));
          await expect(cancel).toBeFocused();
        }
        await page.keyboard.press('Enter');
        await expect(page.getByRole('dialog')).toBeVisible();
        expect(await read(page, 'reps-sessions')).toBe(before);
      });

      const OUTSIDE = { x: 10, y: 10 };

      test('un toque fuera recién abierta la pregunta, o recién vuelto, no cierra nada ni mueve el foco', async ({ page }) => {
        await open(page);
        await page.getByRole('button', { name: t.progress, exact: true }).click();
        await page.locator('button.recent-row').click();
        const before = await read(page, 'reps-sessions');
        const sheet = page.getByRole('dialog');
        const reps = sheet.getByRole('spinbutton').nth(0);
        await reps.fill('3');
        await tap(page, await centre(page.getByRole('button', { name: t.removeLink })));
        const confirm = confirmation(page, t.removeTitle);
        const cancel = confirm.getByRole('button', { name: t.cancel, exact: true });
        await expect(cancel).toBeFocused();
        for (const gap of [0, 150, 300]) {
          await page.clock.runFor(gap);
          await tap(page, OUTSIDE);
          await expect(cancel).toBeFocused();
        }
        await page.clock.runFor(500);
        await tap(page, await centre(cancel));
        const close = sheet.getByRole('button', { name: t.close, exact: true });
        await expect(close).toBeFocused();
        for (const gap of [0, 150, 300]) {
          await page.clock.runFor(gap);
          await tap(page, OUTSIDE);
          await expect(close).toBeFocused();
          await expect(reps).toHaveValue('3');
        }
        await page.clock.runFor(500);
        await tap(page, OUTSIDE);
        await expect(sheet).toHaveCount(0);
        expect(await read(page, 'reps-sessions')).toBe(before);
      });

      test('pasado medio segundo un toque fuera cierra la pregunta', async ({ page }) => {
        await open(page);
        await page.getByRole('button', { name: t.progress, exact: true }).click();
        await page.locator('button.recent-row').click();
        await tap(page, await centre(page.getByRole('button', { name: t.removeLink })));
        await expect(confirmation(page, t.removeTitle)).toBeVisible();
        await page.clock.runFor(500);
        await tap(page, OUTSIDE);
        await expect(confirmation(page, t.removeTitle)).toHaveCount(0);
        await expect(page.getByRole('dialog')).toBeVisible();
      });

      test('Escape y Atrás cierran sin esperar', async ({ page }) => {
        await open(page);
        await page.getByRole('button', { name: t.progress, exact: true }).click();
        await page.locator('button.recent-row').click();
        const link = page.getByRole('button', { name: t.removeLink });
        await link.press('Enter');
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await page.locator('button.recent-row').press('Enter');
        await link.press('Enter');
        await expect(confirmation(page, t.removeTitle)).toBeVisible();
        await expect.poll(() => page.evaluate(() => history.state?.guard ?? null)).toBe('reps-back');
        await page.goBack();
        await expect(page.getByRole('dialog')).toBeVisible();
        await expect.poll(() => page.evaluate(() => history.state?.guard ?? null)).toBe('reps-back');
        await page.goBack();
        await expect(page.getByRole('dialog')).toHaveCount(0);
      });

      test('un doble toque sobre Cancelar no retoma el entreno sin querer', async ({ page }) => {
        await open(page, { 'reps-wip': JSON.stringify(WIP) });
        await page.clock.runFor(500);
        await tap(page, await centre(confirmation(page, t.unfinished).getByRole('button', { name: t.discard })));
        await page.clock.runFor(500);
        const at = await centre(confirmation(page, t.discardTitle).locator('button').first());
        await tap(page, at);
        await expect(confirmation(page, t.unfinished)).toBeVisible();
        await page.clock.runFor(100);
        await tap(page, at);
        await expect(confirmation(page, t.unfinished)).toBeVisible();
      });

      test('tampoco confirma en las demás preguntas', async ({ page }) => {
        await open(page);
        await page.getByRole('button', { name: t.plans, exact: true }).click();
        await page.getByRole('button', { name: t.menu }).click();
        const trigger = page.getByRole('dialog').getByRole('button', { name: t.removePlan });
        const at = await centre(trigger);
        await tap(page, at);
        const confirm = page.getByRole('alertdialog');
        const target = await centre(confirm.getByRole('button', { name: t.removePlan }));
        await page.clock.runFor(100);
        await tap(page, target);
        await expect(confirm).toBeVisible();
        expect(await read(page, 'reps-plans')).toBe(JSON.stringify(PLANS));
      });

      test('con el teclado se confirma sin esperar', async ({ page }) => {
        await open(page);
        await page.getByRole('button', { name: t.progress, exact: true }).click();
        await page.locator('button.recent-row').press('Enter');
        await page.getByRole('button', { name: t.removeLink }).press('Enter');
        await expect(confirmation(page, t.removeTitle)).toBeVisible();
        await page.keyboard.press('Tab');
        await page.keyboard.press('Enter');
        await expect.poll(() => read(page, 'reps-sessions')).toBe('[]');
      });
    });
  }
}
