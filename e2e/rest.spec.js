import { expect, test } from './test.js';
import { chooseFullBody } from './screens.js';

const TEXTS = {
  es: {
    unitButton: null,
    start: 'Empezar entreno',
    resume: 'Retomar',
    check: 'Marcar serie 1 de Sentadilla',
    weight: 'Sentadilla, serie 1, peso en kilos',
    reps: /^Sentadilla, serie 1, repeticiones/,
    rest: 'Descanso',
    over: 'Descanso cumplido',
    restart: 'Reiniciar descanso',
    finish: 'Terminar',
    save: /^Guardar entreno/,
    saved: 'Entreno guardado',
  },
  en: {
    unitButton: 'Kilograms (kg)',
    start: 'Start workout',
    resume: 'Resume',
    check: 'Mark set 1 of Squat',
    weight: 'Squat, set 1, weight in kilograms',
    reps: /^Squat, set 1, reps/,
    rest: 'Rest',
    over: 'Rest is over',
    restart: 'Restart rest',
    finish: 'Finish',
    save: /^Save workout/,
    saved: 'Workout saved',
  },
};

const SIZES = [{ width: 390, height: 844 }, { width: 1440, height: 900 }];

const PATTERN = [200, 100, 200, 100, 200];

const MARKED_AT = Date.parse('2026-11-30T10:00:00.000Z');

const secondsAfterMark = (page, seconds) => page.clock.setFixedTime(MARKED_AT + seconds * 1000);

const spyOnAlerts = (page, { vibration = true } = {}) => page.addInitScript((canVibrate) => {
  window.vibrations = [];
  window.oscillators = 0;
  if (canVibrate) {
    Object.defineProperty(Navigator.prototype, 'vibrate', {
      configurable: true,
      value: (pattern) => {
        window.vibrations.push(pattern);
        return true;
      },
    });
  } else {
    delete Navigator.prototype.vibrate;
  }
  const { createOscillator } = AudioContext.prototype;
  AudioContext.prototype.createOscillator = function () {
    window.oscillators += 1;
    return createOscillator.call(this);
  };
}, vibration);

const vibrations = (page) => page.evaluate(() => window.vibrations);

const oscillators = (page) => page.evaluate(() => window.oscillators);

const stored = (page, key) => page.evaluate((name) => localStorage.getItem(name), key);

for (const [lang, t] of Object.entries(TEXTS)) {
  for (const size of SIZES) {
    test.describe(`descanso (${lang}, ${size.width} px)`, () => {
      test.use({ viewport: size });

      const rest = (page) => page.getByRole('timer', { name: t.rest, exact: true });
      const over = (page) => page.getByText(t.over, { exact: true });

      const markFirstSet = async (page) => {
        await secondsAfterMark(page, 0);
        await page.goto(`./app/${lang}/`);
        if (t.unitButton) await page.getByRole('button', { name: t.unitButton }).click();
        await chooseFullBody(page, lang);
        await page.getByRole('button', { name: t.start }).click();
        await page.getByRole('textbox', { name: t.weight }).fill('60');
        await page.getByRole('spinbutton', { name: t.reps }).fill('8');
        await page.getByRole('button', { name: t.check }).click();
        await expect(page.getByRole('button', { name: t.check })).toHaveAttribute('aria-pressed', 'true');
      };

      const reloadAndResume = async (page) => {
        await page.reload();
        await page.getByRole('button', { name: t.resume }).click();
      };

      test('tras recargar sigue contando y vibra una sola vez al cumplirse', async ({ page }) => {
        await spyOnAlerts(page);
        await markFirstSet(page);
        await secondsAfterMark(page, 45);
        await reloadAndResume(page);
        await expect(rest(page)).toHaveText('00:45');
        await secondsAfterMark(page, 119);
        await expect(rest(page)).toHaveText('01:59');
        await expect(over(page)).toHaveCount(0);
        expect(await vibrations(page)).toEqual([]);
        await secondsAfterMark(page, 120);
        await expect(over(page)).toBeAttached();
        await expect.poll(() => vibrations(page)).toEqual([PATTERN]);
        await secondsAfterMark(page, 150);
        await expect(rest(page)).toHaveText('02:30');
        expect(await vibrations(page)).toEqual([PATTERN]);
      });

      test('tras retomar suena al cumplirse sin tocar nada más', async ({ page }) => {
        await spyOnAlerts(page);
        await markFirstSet(page);
        await secondsAfterMark(page, 45);
        await reloadAndResume(page);
        await expect(rest(page)).toHaveText('00:45');
        expect(await oscillators(page)).toBe(0);
        await secondsAfterMark(page, 120);
        await expect(over(page)).toBeAttached();
        await expect.poll(() => oscillators(page)).toBe(3);
      });

      test('un descanso que terminó con la app cerrada se ve cumplido sin avisar', async ({ page }) => {
        await spyOnAlerts(page);
        await markFirstSet(page);
        await secondsAfterMark(page, 180);
        await reloadAndResume(page);
        await expect(rest(page)).toHaveText('03:00');
        await expect(over(page)).toBeAttached();
        await secondsAfterMark(page, 181);
        await expect(rest(page)).toHaveText('03:01');
        expect(await vibrations(page)).toEqual([]);
        expect(await oscillators(page)).toBe(0);
      });

      test('retomado al día siguiente el descanso empieza a cero', async ({ page }) => {
        await spyOnAlerts(page);
        await markFirstSet(page);
        await secondsAfterMark(page, 24 * 3600);
        await reloadAndResume(page);
        await expect(page.getByRole('button', { name: t.check })).toHaveAttribute('aria-pressed', 'true');
        await expect(rest(page)).toHaveText('00:00');
        await expect(over(page)).toHaveCount(0);
      });

      test('sin vibración en el navegador avisa igual y sin errores', async ({ page }) => {
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        await spyOnAlerts(page, { vibration: false });
        await markFirstSet(page);
        expect(await page.evaluate(() => 'vibrate' in navigator)).toBe(false);
        await secondsAfterMark(page, 120);
        await expect(over(page)).toBeAttached();
        await expect.poll(() => oscillators(page)).toBe(3);
        expect(errors).toEqual([]);
      });

      test('reiniciar no toca el entreno guardado y al guardarlo no queda descanso', async ({ page }) => {
        await markFirstSet(page);
        const wip = await stored(page, 'reps-wip');
        await secondsAfterMark(page, 45);
        await page.getByRole('button', { name: t.restart }).click();
        await expect(rest(page)).toHaveText('00:00');
        expect(await stored(page, 'reps-wip')).toBe(wip);
        await secondsAfterMark(page, 55);
        await reloadAndResume(page);
        await expect(rest(page)).toHaveText('00:10');
        await page.getByRole('button', { name: t.finish, exact: true }).click();
        await page.getByRole('button', { name: t.save }).click();
        await expect(page.getByText(t.saved)).toBeVisible();
        expect(await stored(page, 'reps-rest')).toBeNull();
        expect(await stored(page, 'reps-wip')).toBeNull();
      });
    });
  }
}
