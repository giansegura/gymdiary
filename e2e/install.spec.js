import { devices } from '@playwright/test';
import { IPHONE, expect, test } from './test.js';
import { pageUrl } from './target.js';
import { chooseFullBody } from './screens.js';

const LANGS = [
  {
    lang: 'es',
    unitButton: null,
    ui: {
      start: 'Empezar entreno',
      repeat: 'Repetir este día',
      finish: 'Terminar',
      save: /^Guardar entreno/,
      saved: 'Entreno guardado',
      toast: '✓ Entreno guardado',
      offer: 'Ten gymdiary a mano',
      offerText: 'Se abre como una app y funciona sin conexión.',
      install: 'Instalar la app',
      later: 'Ahora no',
      section: 'Instalación',
      plans: 'Planes',
      hint: 'Instálala para usarla',
      dismiss: 'Entendido',
      weight: 'Sentadilla, serie 1, peso en kilos',
      reps: /^Sentadilla, serie 1, repeticiones/,
      mark: 'Marcar serie 1 de Sentadilla',
    },
  },
  {
    lang: 'en',
    unitButton: 'Pounds (lb)',
    ui: {
      start: 'Start workout',
      repeat: 'Repeat this day',
      finish: 'Finish',
      save: /^Save workout/,
      saved: 'Workout saved',
      toast: '✓ Workout saved',
      offer: 'Keep gymdiary handy',
      offerText: 'It opens like an app and works offline.',
      install: 'Install the app',
      later: 'Not now',
      section: 'Install',
      plans: 'Plans',
      hint: 'Install it to use it offline',
      dismiss: 'Got it',
      weight: 'Squat, set 1, weight in pounds',
      reps: /^Squat, set 1, reps/,
      mark: 'Mark set 1 of Squat',
    },
  },
];

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];

const UNDER_THE_SAVE_BUTTON = {
  es: [{ width: 320, height: 568 }, { width: 844, height: 390 }],
  en: [{ width: 844, height: 390 }],
};

const NOW = new Date('2026-11-26T10:00:00.000Z');

const pauseClock = (page) => page.clock.pauseAt(new Date(NOW.getTime() + 60_000));

const contains = (box, { x, y }) => x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

const withInstallPrompt = (page, outcome = 'accepted') => page.addInitScript((first) => {
  window.install = { prompts: 0 };
  window.sendInstallPrompt = (answer) => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    let choose;
    event.userChoice = new Promise((resolve) => { choose = resolve; });
    event.prompt = async () => {
      window.install.prompts += 1;
      choose({ outcome: answer });
      if (answer === 'accepted') window.dispatchEvent(new Event('appinstalled'));
    };
    window.dispatchEvent(event);
    return event;
  };
  document.addEventListener('readystatechange', () => {
    if (document.readyState !== 'interactive') return;
    const mounted = !!document.querySelector('#root .app');
    const event = window.sendInstallPrompt(first);
    window.install.early = { mounted, prevented: event.defaultPrevented, stored: window.repsInstallPrompt === event };
  });
}, outcome);

const asInstalled = (page) => page.addInitScript(() => {
  const original = window.matchMedia.bind(window);
  window.matchMedia = (query) => (query === '(display-mode: standalone)'
    ? { matches: true, media: query, addEventListener() {}, removeEventListener() {} }
    : original(query));
});

const button = (page, name) => page.getByRole('button', { name, exact: true });

const savedTitle = (page, ui) => page.getByRole('heading', { level: 1, name: ui.saved });

const section = (page, ui) => page.getByRole('heading', { level: 3, name: ui.section, exact: true });

const open = async (page, { lang, unitButton, ui }) => {
  await page.goto(`./app/${lang}/`);
  if (unitButton) await button(page, unitButton).click();
  await chooseFullBody(page, lang);
  await expect(button(page, ui.start)).toBeVisible();
};

const openSummary = async (page, ui, start = ui.start) => {
  await button(page, start).click();
  await page.getByRole('textbox', { name: ui.weight }).fill('60');
  await page.getByRole('spinbutton', { name: ui.reps }).fill('8');
  await button(page, ui.mark).click();
  await button(page, ui.finish).click();
};

const saveWorkout = async (page, ui, start) => {
  await openSummary(page, ui, start);
  await page.getByRole('button', { name: ui.save }).click();
};

const stored = (page) => page.evaluate(() => ({
  sessions: JSON.parse(localStorage.getItem('reps-sessions')).length,
  wip: localStorage.getItem('reps-wip'),
  hint: localStorage.getItem('reps-install-hint'),
}));

const prompts = (page) => page.evaluate(() => window.install.prompts);

const expectHome = async (page, ui) => {
  await expect(button(page, ui.repeat)).toBeVisible();
  await expect(page.locator('.tabbar')).toBeVisible();
  await expect(savedTitle(page, ui)).toHaveCount(0);
};

const expectToastAndHome = async (page, ui) => {
  await expect(page.getByText(ui.toast)).toBeVisible();
  await expectHome(page, ui);
};

for (const target of LANGS) {
  const { lang, ui } = target;

  for (const viewport of VIEWPORTS) {
    test.describe(`oferta de instalar en ${lang} a ${viewport.width} px`, () => {
      test.use({ viewport });

      test('recoge el aviso antes de React y no ofrece nada antes del primer entreno', async ({ page }) => {
        await withInstallPrompt(page);
        await open(page, target);
        expect(await page.evaluate(() => window.install.early)).toEqual({ mounted: false, prevented: true, stored: true });
        await expect(button(page, ui.install)).toHaveCount(0);
        await expect(page.getByText(ui.hint)).toHaveCount(0);
        expect(await prompts(page)).toBe(0);
      });

      test('al guardar ofrece instalar encima de la lista, con el entreno ya guardado', async ({ page }) => {
        await withInstallPrompt(page);
        await open(page, target);
        await saveWorkout(page, ui);
        await expect(savedTitle(page, ui)).toBeFocused();
        const offer = page.getByRole('complementary', { name: ui.offer });
        await expect(offer).toContainText(ui.offerText);
        for (const name of [ui.install, ui.later]) {
          await expect(button(page, name)).toBeInViewport({ ratio: 1 });
          expect((await button(page, name).boundingBox()).height, name).toBeGreaterThanOrEqual(48);
        }
        expect(await page.evaluate(() => window.scrollY)).toBe(0);
        const offerBox = await offer.boundingBox();
        const listBox = await page.locator('.summary-list').boundingBox();
        expect(offerBox.y + offerBox.height).toBeLessThan(listBox.y);
        await expect(page.locator('.tabbar')).toHaveCount(0);
        await expect(page.getByText(ui.toast)).toHaveCount(0);
        expect(await stored(page)).toEqual({ sessions: 1, wip: null, hint: null });
        await page.reload();
        await expectHome(page, ui);
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        expect(await stored(page)).toEqual({ sessions: 1, wip: null, hint: null });
      });

      test('«Ahora no» va a Hoy sin diálogo, no vuelve a preguntar y deja la entrada de Planes', async ({ page }) => {
        await withInstallPrompt(page);
        await open(page, target);
        await saveWorkout(page, ui);
        await button(page, ui.later).click();
        await expectHome(page, ui);
        expect(await prompts(page)).toBe(0);
        expect(await stored(page)).toEqual({ sessions: 1, wip: null, hint: 'dismissed' });
        await saveWorkout(page, ui, ui.repeat);
        await expectToastAndHome(page, ui);
        await button(page, ui.plans).click();
        await expect(section(page, ui)).toBeVisible();
        await expect(button(page, ui.install)).toBeVisible();
      });

      test('al aceptar va a Hoy, no vuelve a preguntar y desaparece la entrada de Planes', async ({ page }) => {
        await withInstallPrompt(page, 'accepted');
        await open(page, target);
        await saveWorkout(page, ui);
        await button(page, ui.install).click();
        await expectHome(page, ui);
        expect(await prompts(page)).toBe(1);
        expect((await stored(page)).hint).toBe('dismissed');
        await saveWorkout(page, ui, ui.repeat);
        await expectToastAndHome(page, ui);
        await button(page, ui.plans).click();
        await expect(page.getByRole('heading', { level: 1, name: ui.plans })).toBeVisible();
        await expect(section(page, ui)).toHaveCount(0);
        await expect(button(page, ui.install)).toHaveCount(0);
      });

      test('al cancelar va a Hoy, no vuelve a preguntar y la entrada vuelve con el aviso nuevo', async ({ page }) => {
        await page.clock.install();
        await withInstallPrompt(page, 'dismissed');
        await open(page, target);
        await saveWorkout(page, ui);
        await button(page, ui.install).click();
        await expectHome(page, ui);
        expect(await prompts(page)).toBe(1);
        expect((await stored(page)).hint).toBe('dismissed');
        await saveWorkout(page, ui, ui.repeat);
        await expectToastAndHome(page, ui);
        await button(page, ui.plans).click();
        await expect(button(page, ui.install)).toHaveCount(0);
        await page.evaluate(() => { window.sendInstallPrompt('dismissed'); });
        await button(page, ui.install).click();
        await page.evaluate(() => { window.sendInstallPrompt('dismissed'); });
        await page.clock.runFor(2000);
        await expect(button(page, ui.install)).toBeFocused();
        await expect(page.getByRole('heading', { level: 1, name: ui.plans })).toBeVisible();
        expect(await prompts(page)).toBe(2);
      });

      test('quien ya pulsó «Entendido» no recibe la oferta y le queda la entrada de Planes', async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem('reps-install-hint', 'dismissed'));
        await withInstallPrompt(page);
        await open(page, target);
        await saveWorkout(page, ui);
        await expectToastAndHome(page, ui);
        await button(page, ui.plans).click();
        await button(page, ui.install).click();
        expect(await prompts(page)).toBe(1);
      });

      test('si el navegador no ofrece instalar, guardar va a Hoy', async ({ page }) => {
        await open(page, target);
        await expect(page.getByText(ui.hint)).toHaveCount(0);
        await saveWorkout(page, ui);
        await expectToastAndHome(page, ui);
        await button(page, ui.plans).click();
        await expect(page.getByRole('heading', { level: 1, name: ui.plans })).toBeVisible();
        await expect(section(page, ui)).toHaveCount(0);
        expect((await stored(page)).hint).toBeNull();
      });

      test('con la app instalada no ofrece nada', async ({ page }) => {
        await asInstalled(page);
        await withInstallPrompt(page);
        await open(page, target);
        await saveWorkout(page, ui);
        await expectToastAndHome(page, ui);
        await button(page, ui.plans).click();
        await expect(page.getByRole('heading', { level: 1, name: ui.plans })).toBeVisible();
        await expect(section(page, ui)).toHaveCount(0);
      });

      test('Atrás en «Entreno guardado» va a Hoy sin darlo por contestado', async ({ page }) => {
        await withInstallPrompt(page);
        await open(page, target);
        await saveWorkout(page, ui);
        await expect(savedTitle(page, ui)).toBeVisible();
        await page.goBack();
        await expectHome(page, ui);
        await expect(page).toHaveURL(pageUrl(`app/${lang}/`));
        expect(await stored(page)).toEqual({ sessions: 1, wip: null, hint: null });
        await saveWorkout(page, ui, ui.repeat);
        await expect(savedTitle(page, ui)).toBeVisible();
      });
    });
  }

  for (const viewport of UNDER_THE_SAVE_BUTTON[lang]) {
    test.describe(`recién guardado en ${lang} a ${viewport.width} × ${viewport.height}`, () => {
      test.use({ viewport, hasTouch: true });

      test('un doble toque en «Guardar entreno» no contesta a la oferta', async ({ page }) => {
        await page.clock.install({ time: NOW });
        await withInstallPrompt(page);
        await open(page, target);
        await openSummary(page, ui);
        const save = await page.getByRole('button', { name: ui.save }).boundingBox();
        const finger = { x: save.x + save.width / 2, y: save.y + save.height / 2 };
        await pauseClock(page);
        await page.touchscreen.tap(finger.x, finger.y);
        await expect(savedTitle(page, ui)).toBeVisible();
        const offered = await Promise.all([ui.install, ui.later].map(name => button(page, name).boundingBox()));
        expect(offered.some(box => contains(box, finger)), 'un botón de la oferta queda bajo el dedo').toBe(true);
        await page.touchscreen.tap(finger.x, finger.y);
        await expect(savedTitle(page, ui)).toBeVisible();
        expect(await prompts(page)).toBe(0);
        expect(await stored(page)).toEqual({ sessions: 1, wip: null, hint: null });
        await page.clock.runFor(500);
        await page.touchscreen.tap(finger.x, finger.y);
        await expectHome(page, ui);
        expect(await stored(page)).toEqual({ sessions: 1, wip: null, hint: 'dismissed' });
      });

      test('el teclado contesta sin esperar', async ({ page }) => {
        await page.clock.install({ time: NOW });
        await withInstallPrompt(page);
        await open(page, target);
        await openSummary(page, ui);
        await pauseClock(page);
        await page.getByRole('button', { name: ui.save }).press('Enter');
        await expect(savedTitle(page, ui)).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(button(page, ui.install)).toBeFocused();
        await page.keyboard.press('Enter');
        await expectHome(page, ui);
        expect(await prompts(page)).toBe(1);
      });
    });
  }

  test.describe(`en Android en ${lang}`, () => {
    test.use({ userAgent: devices['Pixel 7'].userAgent, viewport: { width: 390, height: 844 }, hasTouch: true });

    test('Hoy no lleva el aviso arriba', async ({ page }) => {
      await open(page, target);
      await expect(page.getByText(ui.hint)).toHaveCount(0);
      await expect(button(page, ui.dismiss)).toHaveCount(0);
    });
  });

  test.describe(`a 320 px en ${lang}`, () => {
    test.use({ viewport: { width: 320, height: 568 } });

    test('la oferta y la entrada de Planes caben sin desplazar de lado', async ({ page }) => {
      const width = () => page.evaluate(() => document.documentElement.scrollWidth);
      await withInstallPrompt(page);
      await open(page, target);
      await saveWorkout(page, ui);
      await expect(page.getByRole('complementary', { name: ui.offer })).toBeVisible();
      expect(await width()).toBeLessThanOrEqual(320);
      await page.goBack();
      await button(page, ui.plans).click();
      await expect(button(page, ui.install)).toBeVisible();
      expect(await width()).toBeLessThanOrEqual(320);
    });
  });

  test.describe(`en un iPhone en ${lang}`, () => {
    test.use(IPHONE);

    test('el aviso de arriba de Hoy sigue como antes y «Entendido» se recuerda', async ({ page }) => {
      await open(page, target);
      await expect(page.getByText(ui.hint)).toBeVisible();
      await button(page, ui.dismiss).click();
      await expect(page.getByText(ui.hint)).toHaveCount(0);
      expect(await page.evaluate(() => localStorage.getItem('reps-install-hint'))).toBe('dismissed');
      await page.reload();
      await expect(button(page, ui.start)).toBeVisible();
      await expect(page.getByText(ui.hint)).toHaveCount(0);
    });

    test('guardar va a Hoy y Planes no tiene entrada', async ({ page }) => {
      await open(page, target);
      await saveWorkout(page, ui);
      await expectToastAndHome(page, ui);
      await expect(page.getByText(ui.hint)).toBeVisible();
      await button(page, ui.plans).click();
      await expect(page.getByRole('heading', { level: 1, name: ui.plans })).toBeVisible();
      await expect(section(page, ui)).toHaveCount(0);
      await expect(button(page, ui.install)).toHaveCount(0);
    });
  });
}
