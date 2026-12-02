import { expect, test } from './test.js';
import { defaultPlanData } from './screens.js';

const APPS = {
  es: {
    exercise: 'Sentadilla',
    weight: (unit = 'kilos') => `Sentadilla, serie 1, peso en ${unit}`,
    reps: /^Sentadilla, serie 1, repeticiones/,
    mark: 'Marcar serie 1 de Sentadilla',
    start: 'Empezar entreno',
    finish: 'Terminar',
    save: /^Guardar entreno/,
    saveChanges: 'Guardar cambios',
    progress: 'Progreso',
    plans: 'Planes',
    replace: 'Reemplazar',
    imported: 'Datos importados',
    decimal: ',',
    notWeight: 'Ese peso no es un número',
    repeat: 'Repetir este día',
    resume: 'Retomar',
    close: 'Cerrar',
  },
  en: {
    exercise: 'Squat',
    weight: (unit = 'kilograms') => `Squat, set 1, weight in ${unit}`,
    reps: /^Squat, set 1, reps/,
    mark: 'Mark set 1 of Squat',
    start: 'Start workout',
    finish: 'Finish',
    save: /^Save workout/,
    saveChanges: 'Save changes',
    progress: 'Progress',
    plans: 'Plans',
    replace: 'Replace',
    imported: 'Data imported',
    decimal: '.',
    notWeight: "That weight isn't a number",
    repeat: 'Repeat this day',
    resume: 'Resume',
    close: 'Close',
  },
};

const BROWSERS = ['es-ES', 'en-US'];

const TYPED = ['64,5', '64.5'];

const earlier = (weight, unit = 'kg') => ({
  planId: 'plan1',
  dayId: 'day1',
  date: '2026-11-23T10:00:00.000Z',
  exercises: { squat: { 1: { weight, reps: '8', done: true } } },
  notes: {},
  unit,
  names: { squat: 'Sentadilla' },
});

const stored = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name)), key);

const open = async (page, lang, entries) => {
  await page.goto(`./app/${lang}/`);
  await expect(page.locator('.tabbar, [role=dialog], .days-row').first()).toBeVisible();
  await page.evaluate((data) => {
    localStorage.clear();
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
  }, { 'reps-version': '3', 'reps-unit': 'kg', ...defaultPlanData(lang), ...entries });
  await page.reload();
};

const type = async (page, field, text) => {
  await field.click();
  await field.press('ControlOrMeta+a');
  await page.keyboard.type(text);
};

const tab = (page, name) => page.getByRole('button', { name, exact: true }).click();

for (const browser of BROWSERS) {
  test.describe(`navegador en ${browser}`, () => {
    test.use({ locale: browser });

    for (const [lang, app] of Object.entries(APPS)) {
      for (const typed of TYPED) {
        test(`app en ${lang}: teclear ${typed} guarda 64.5`, async ({ page }) => {
          const shown = `64${app.decimal}5`;
          await open(page, lang, {});
          await page.getByRole('button', { name: app.start }).click();
          const weight = page.getByLabel(app.weight(), { exact: true });
          await type(page, weight, typed);
          await type(page, page.getByLabel(app.reps), '8');
          await expect(weight).toHaveValue(shown);
          expect((await stored(page, 'reps-wip')).workout.squat['1'].weight).toBe('64.5');
          await page.getByRole('button', { name: app.mark }).click();
          await page.getByRole('button', { name: app.finish, exact: true }).click();
          await expect(page.locator('.summary-sets')).toHaveText(`${shown} kg × 8`);
          await page.getByRole('button', { name: app.save }).click();
          await tab(page, app.progress);
          await expect(page.locator('.recent-row')).toContainText(`${shown} kg × 8`);
          expect((await stored(page, 'reps-sessions'))[0].exercises.squat['1'].weight).toBe('64.5');
        });
      }
    }
  });
}

const composingKeyboard = async (page) => {
  const session = await page.context().newCDPSession(page);
  const compose = (text) => session.send('Input.imeSetComposition', { text, selectionStart: text.length, selectionEnd: text.length });
  const commit = (text) => session.send('Input.insertText', { text });
  return {
    word: async (...steps) => {
      for (const text of steps) await compose(text);
      await commit(steps.at(-1));
    },
    characters: async (text) => {
      for (const character of text) {
        await compose(character);
        await commit(character);
      }
    },
    replaced: async (steps, text) => {
      for (const step of steps) await compose(step);
      await compose(text);
      await commit(text);
    },
  };
};

const paste = async (page, text) => {
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.evaluate((copied) => navigator.clipboard.writeText(copied), text);
  await page.keyboard.press('ControlOrMeta+v');
};

const caretAfterFirstCharacter = async (page) => {
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowRight');
};

const unreadable = (name, type, field) => ({ name, type, field, kept: '62.5', unreadable: true });

const readable = (name, type, field, kept) => ({ name, type, field, kept, unreadable: false });

const typing = (text) => (page) => page.keyboard.type(text);

const pasting = (text) => (page) => paste(page, text);

const composing = (act) => async (page) => act(await composingKeyboard(page));

const inTheMiddle = (text) => async (page) => {
  await caretAfterFirstCharacter(page);
  await page.keyboard.type(text);
};

const KEYBOARDS = [
  unreadable('teclas: coma repetida', typing('62,,5'), '62,,5'),
  unreadable('teclas: coma sola', typing(','), ','),
  unreadable('teclas: letra y después cifras', typing('a70'), 'a70'),
  unreadable('teclas: separador de más en mitad del número', inTheMiddle(',3'), '6,32,5'),
  readable('teclas: espacio delante', typing(' 70'), ' 70', '70'),
  readable('teclas: cifra en mitad del número', inTheMiddle('3'), '632,5', '632.5'),
  unreadable('pegado: peso con unidad', pasting('6 kg'), '6 kg'),
  unreadable('pegado: con separador de millares', pasting('1.000,5'), '1.000,5'),
  readable('pegado: peso con salto de línea', pasting('64,5\n'), '64,5', '64.5'),
  readable('composición: la palabra entera', composing(keyboard => keyboard.word('7', '70', '70,', '70,5')), '70,5', '70.5'),
  unreadable(
    'composición: la palabra entera con coma repetida',
    composing(keyboard => keyboard.word('7', '70', '70,', '70,,', '70,,5')),
    '70,,5',
  ),
  unreadable('composición: letra a letra con coma repetida', composing(keyboard => keyboard.characters('70,,5')), '70,,5'),
  readable(
    'composición: el teclado cambia lo que estaba componiendo',
    composing(keyboard => keyboard.replaced(['7', '70', '70,', '70,,'], '5')),
    '5',
    '5',
  ),
];

test.describe('el campo del peso no cambia lo que se teclea', () => {
  const field = (page) => page.getByLabel(APPS.es.weight(), { exact: true });

  const startFilled = async (page) => {
    await open(page, 'es', { 'reps-sessions': JSON.stringify([earlier('62.5')]) });
    await page.getByRole('button', { name: /^Día 1/ }).click();
    await page.getByRole('button', { name: APPS.es.start }).click();
    await field(page).click();
  };

  const weightKept = async (page) => (await stored(page, 'reps-wip')).workout.squat['1'].weight;

  for (const keyboard of KEYBOARDS) {
    test(keyboard.name, async ({ page }) => {
      await startFilled(page);
      await keyboard.type(page);
      await expect(field(page)).toHaveValue(keyboard.field);
      await expect.poll(() => weightKept(page)).toBe(keyboard.kept);
      await expect(field(page)).toHaveAttribute('aria-invalid', String(keyboard.unreadable));
      await field(page).blur();
      await expect(field(page)).toHaveValue(keyboard.unreadable ? keyboard.field : keyboard.kept.replace('.', ','));
      expect(await weightKept(page)).toBe(keyboard.kept);
    });
  }
});

for (const [lang, app] of Object.entries(APPS)) {
  test.describe(`un texto que no es un peso (${lang})`, () => {
    const shown = `62${app.decimal}5`;
    const field = (page) => page.getByLabel(app.weight(), { exact: true });
    const check = (page) => page.getByRole('button', { name: app.mark, exact: true });
    const notice = (page) => page.getByRole('region', { name: app.exercise }).getByRole('status');
    const painted = (locator) => locator.evaluate(el => getComputedStyle(el).backgroundColor);

    const startFilled = async (page, weight) => {
      await open(page, lang, { 'reps-sessions': JSON.stringify([earlier(weight)]) });
      await page.getByRole('button', { name: /^(Día|Day) 1/ }).click();
      await page.getByRole('button', { name: app.start }).click();
    };

    for (const reload of [false, true]) {
      const title = `una serie marcada conserva su peso al guardar${reload ? ', también con una recarga en medio' : ''}`;
      test(title, async ({ page }) => {
        await startFilled(page, '62.5');
        await check(page).click();
        await type(page, field(page), '62,,5');
        await expect(notice(page)).toHaveText(app.notWeight);
        expect((await stored(page, 'reps-wip')).workout.squat['1']).toEqual({ weight: '62.5', reps: '8', done: true });
        if (reload) {
          await page.reload();
          await page.getByRole('button', { name: app.resume }).click();
          await expect(field(page)).toHaveValue(shown);
          await expect(field(page)).toHaveAttribute('aria-invalid', 'false');
        }
        await page.getByRole('button', { name: app.finish, exact: true }).click();
        await expect(page.locator('.summary-sets')).toHaveText(`${shown} kg × 8`);
        await page.getByRole('button', { name: app.save }).click();
        expect((await stored(page, 'reps-sessions')).at(-1).exercises.squat['1'])
          .toEqual({ weight: '62.5', reps: '8', done: true });
        await page.getByRole('button', { name: app.repeat }).click();
        await expect(field(page)).toHaveValue(shown);
        await expect(page.getByRole('region', { name: app.exercise }).locator('.last-line')).toContainText(`${shown} kg × 8`);
      });
    }

    test('si el ✓ no saca del campo, volver a él y teclear mal no deshace el peso marcado', async ({ page }) => {
      await startFilled(page, '60');
      await type(page, field(page), '65');
      await check(page).evaluate(button => button.click());
      await expect(page.locator('.set-check[aria-current=step]')).toBeFocused();
      await field(page).focus();
      await page.keyboard.press('End');
      await page.keyboard.type(',,5');
      await expect(notice(page)).toHaveText(app.notWeight);
      expect((await stored(page, 'reps-wip')).workout.squat['1']).toEqual({ weight: '65', reps: '8', done: true });
      await field(page).blur();
      expect((await stored(page, 'reps-wip')).workout.squat['1'].weight).toBe('65');
    });

    for (const [name, weight] of [['con peso la última vez', '62.5'], ['sin peso la última vez', '']]) {
      test(`el ✓ se ve apagado, no marca y se dice por qué (${name})`, async ({ page }) => {
        await startFilled(page, weight);
        const filled = await painted(check(page));
        expect(filled).not.toBe('rgba(0, 0, 0, 0)');
        await type(page, field(page), '62,,5');
        await expect.poll(() => painted(check(page))).toBe('rgba(0, 0, 0, 0)');
        await expect(notice(page)).toBeVisible();
        await expect(notice(page)).toHaveText(app.notWeight);
        await page.getByLabel(app.reps).click();
        await check(page).click();
        await expect(check(page)).toHaveAttribute('aria-pressed', 'false');
        await expect(field(page)).toBeFocused();
        await expect(field(page)).toHaveValue('62,,5');
        await page.keyboard.type('62,5');
        await expect.poll(() => painted(check(page))).toBe(filled);
        await expect(notice(page)).toHaveText('');
        await check(page).click();
        await expect(check(page)).toHaveAttribute('aria-pressed', 'true');
        expect((await stored(page, 'reps-wip')).workout.squat['1'].weight).toBe('62.5');
      });
    }

    for (const height of [844, 480]) {
      test(`en la hoja de corregir no se guarda y se dice por qué, a 390 × ${height}`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height });
        const session = earlier('62.5');
        await open(page, lang, { 'reps-sessions': JSON.stringify([session]) });
        await tab(page, app.progress);
        await page.locator('button.recent-row').click();
        const sheet = page.getByRole('dialog');
        const weight = sheet.getByLabel(app.weight(), { exact: true });
        const message = sheet.getByRole('status');
        const save = sheet.getByRole('button', { name: app.saveChanges });
        await expect(message).toHaveText('');
        await weight.click();
        await paste(page, '12 kg');
        await expect(message).toHaveText(app.notWeight);
        await save.click();
        await expect(weight).toBeFocused();
        await expect(weight).toHaveValue('12 kg');
        expect(await stored(page, 'reps-sessions')).toEqual([session]);
        await save.scrollIntoViewIfNeeded();
        await expect(save).toBeInViewport({ ratio: 1 });
        await expect(message).toBeInViewport({ ratio: 1 });
        await sheet.getByRole('button', { name: app.close }).click();
        expect(await stored(page, 'reps-sessions')).toEqual([session]);
        await page.locator('button.recent-row').click();
        await weight.click();
        await paste(page, '12 kg');
        await weight.click();
        await page.keyboard.type('12');
        await expect(message).toHaveText('');
        await save.click();
        await expect(sheet).toHaveCount(0);
        expect((await stored(page, 'reps-sessions'))[0].exercises.squat['1'].weight).toBe('12');
      });
    }
  });
}

for (const [lang, app] of Object.entries(APPS)) {
  test(`app en ${lang}, en lb: la coma se guarda como punto`, async ({ page }) => {
    const shown = `140${app.decimal}5`;
    await open(page, lang, { 'reps-unit': 'lb' });
    await page.getByRole('button', { name: app.start }).click();
    const weight = page.getByLabel(app.weight(lang === 'es' ? 'libras' : 'pounds'), { exact: true });
    await type(page, weight, '140,5');
    await type(page, page.getByLabel(app.reps), '8');
    await expect(weight).toHaveValue(shown);
    expect((await stored(page, 'reps-wip')).workout.squat['1'].weight).toBe('140.5');
    await page.getByRole('button', { name: app.mark }).click();
    await page.getByRole('button', { name: app.finish, exact: true }).click();
    await page.getByRole('button', { name: app.save }).click();
    await tab(page, app.progress);
    await expect(page.locator('.recent-row')).toContainText(`${shown} lb × 8`);
    expect((await stored(page, 'reps-sessions'))[0].exercises.squat['1'].weight).toBe('140.5');
  });

  test(`app en ${lang}: al corregir un entreno guardado la coma se guarda como punto`, async ({ page }) => {
    const shown = `64${app.decimal}5`;
    await open(page, lang, { 'reps-sessions': JSON.stringify([earlier('60')]) });
    await tab(page, app.progress);
    await page.locator('button.recent-row').click();
    const weight = page.getByRole('dialog').getByLabel(app.weight(), { exact: true });
    await type(page, weight, '64,5');
    await expect(weight).toHaveValue(/^64[.,]5$/);
    await page.getByRole('button', { name: app.saveChanges }).click();
    await expect(page.locator('.recent-row')).toContainText(`${shown} kg × 8`);
    expect((await stored(page, 'reps-sessions'))[0].exercises.squat['1'].weight).toBe('64.5');
  });

  test(`app en ${lang}: una copia con «64,5» se lee bien y no se reescribe`, async ({ page }) => {
    const shown = `64${app.decimal}5`;
    const session = earlier('64,5');
    await page.clock.setFixedTime(new Date('2026-11-26T10:00:00.000Z'));
    await open(page, lang, {});
    await tab(page, app.plans);
    const plans = {
      activePlanId: 'plan1',
      plans: [{
        id: 'plan1',
        name: 'Full Body',
        days: [{ id: 'day1', label: 'A', color: '#22c55e', exercises: [{ id: 'squat', name: app.exercise, sets: 1, reps: '8' }] }],
      }],
    };
    await page.locator('input[type=file]').setInputFiles({
      name: 'reps.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify({ app: 'reps', version: 3, plans, sessions: [session] })),
    });
    await page.getByRole('button', { name: app.replace }).click();
    await expect(page.getByText(app.imported)).toBeVisible();
    await expect(page.locator('.hero-ex-last')).toHaveText(`${shown} kg`);
    await tab(page, app.progress);
    await expect(page.locator('.recent-row')).toContainText(`${shown} kg × 8`);
    await expect(page.locator('.stat-value')).toContainText('kg');
    await tab(page, lang === 'es' ? 'Hoy' : 'Today');
    await page.getByRole('button', { name: app.start }).click();
    await expect(page.getByLabel(app.weight(), { exact: true })).toHaveValue(shown);
    await page.getByRole('button', { name: app.mark }).click();
    await page.getByRole('button', { name: app.finish, exact: true }).click();
    await expect(page.locator('.summary-sets')).toHaveText(`${shown} kg × 8`);
    await expect(page.locator('.summary-row .badge')).toHaveCount(0);
    await page.getByRole('button', { name: app.save }).click();
    const [first, second] = await stored(page, 'reps-sessions');
    expect(first).toEqual(session);
    expect(second.exercises.squat['1']).toEqual({ weight: '64.5', reps: '8', done: true });
  });
}
