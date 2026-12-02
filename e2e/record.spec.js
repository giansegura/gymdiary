import { expect, test } from './test.js';

const NOW = new Date('2026-11-26T10:00:00.000Z');

const LANGS = [
  {
    lang: 'es',
    unit: 'kg',
    names: { squat: 'Sentadilla', pullup: 'Dominadas' },
    day: 'Día 1',
    weights: { first: '60', older: '62.5', typed: '62,5', top: '65', lower: '61' },
    shown: { record: 'Récord', gain: '+2,5 kg', figure: '62,5 kg' },
    ui: {
      start: 'Empezar entreno',
      finish: 'Terminar',
      save: /^Guardar entreno/,
      home: 'Hoy',
      progress: 'Progreso',
      month: 'Mes',
      volume: 'Volumen',
      max: 'Peso máx.',
      best: 'Mejor serie',
      saveChanges: 'Guardar cambios',
      updated: 'Entreno corregido',
      deleteAll: /^Borrar todo el entreno/,
      deleteConfirm: 'Borrar entreno',
      deleted: 'Entreno borrado',
      weight: (name, set) => `${name}, serie ${set}, peso en kilos`,
      reps: (name, set) => new RegExp(`^${name}, serie ${set}, repeticiones`),
      mark: (name, set) => `Marcar serie ${set} de ${name}`,
    },
  },
  {
    lang: 'en',
    unit: 'lb',
    names: { squat: 'Squat', pullup: 'Pull-ups' },
    day: 'Day 1',
    weights: { first: '135', older: '140', typed: '140', top: '150', lower: '137.5' },
    shown: { record: 'Record', gain: '+5 lb', figure: '140 lb' },
    ui: {
      start: 'Start workout',
      finish: 'Finish',
      save: /^Save workout/,
      home: 'Today',
      progress: 'Progress',
      month: 'Month',
      volume: 'Volume',
      max: 'Top weight',
      best: 'Best set',
      saveChanges: 'Save changes',
      updated: 'Workout updated',
      deleteAll: /^Delete the whole workout/,
      deleteConfirm: 'Delete workout',
      deleted: 'Workout deleted',
      weight: (name, set) => `${name}, set ${set}, weight in pounds`,
      reps: (name, set) => new RegExp(`^${name}, set ${set}, reps`),
      mark: (name, set) => `Mark set ${set} of ${name}`,
    },
  },
];

const set = (weight, reps = '8') => ({ weight, reps, done: true });

const session = (date, exercises, unit, names) => ({
  planId: 'plan1',
  dayId: 'day1',
  date: `${date}T10:00:00.000Z`,
  exercises,
  notes: {},
  unit,
  names: Object.fromEntries(Object.keys(exercises).map(id => [id, names[id]])),
});

const plans = (day, names, ids) => ({
  activePlanId: 'plan1',
  plans: [{
    id: 'plan1',
    name: 'Full Body',
    days: [{ id: 'day1', label: day, color: '#22c55e', exercises: ids.map(id => ({ id, name: names[id], sets: 1, reps: '8' })) }],
  }],
});

const open = async (page, { lang, unit, day, names }, sessions, ids = ['squat']) => {
  await page.clock.setFixedTime(NOW);
  await page.goto(`./app/${lang}/`);
  await expect(page.locator('.tabbar, [role=dialog], .days-row').first()).toBeVisible();
  await page.evaluate((entries) => {
    localStorage.clear();
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
  }, {
    'reps-version': '3',
    'reps-unit': unit,
    'reps-plans': JSON.stringify(plans(day, names, ids)),
    'reps-sessions': JSON.stringify(sessions),
  });
  await page.reload();
  await expect(page.locator('.tabbar')).toBeVisible();
};

const raw = (page) => page.evaluate(() => localStorage.getItem('reps-sessions'));

const button = (page, name) => page.getByRole('button', { name, exact: true });

const log = async (page, ui, name, { weight, reps }) => {
  if (weight !== undefined) await page.getByRole('textbox', { name: ui.weight(name, 1) }).fill(weight);
  if (reps !== undefined) await page.getByRole('spinbutton', { name: ui.reps(name, 1) }).fill(reps);
  await button(page, ui.mark(name, 1)).click();
};

const finish = async (page, ui) => {
  await button(page, ui.finish).click();
  await expect(page.getByRole('button', { name: ui.save })).toBeVisible();
};

const row = (page, name) => page.locator('.summary-row').filter({ hasText: name });

const openMax = async (page, ui, metric = ui.max) => {
  await button(page, ui.progress).click();
  await button(page, metric).click();
  await expect(button(page, metric)).toHaveAttribute('aria-pressed', 'true');
};

const badge = (page) => page.locator('.stat .badge');

const rows = (page) => page.locator('button.recent-row');

for (const config of LANGS) {
  const { lang, unit, names, weights, shown, ui } = config;
  const squat = (date, weight) => session(date, { squat: { 1: set(weight) } }, unit, names);

  test.describe(`${lang} · ${unit}`, () => {
    test('un récord sale en el resumen y en Progreso con el peso máximo', async ({ page }) => {
      await open(page, config, [squat('2026-11-16', weights.first)]);
      await button(page, ui.start).click();
      await log(page, ui, names.squat, { weight: weights.typed });
      await finish(page, ui);
      await expect(row(page, names.squat).locator('.badge')).toHaveText([shown.record, shown.gain]);
      await page.getByRole('button', { name: ui.save }).click();
      await openMax(page, ui);
      await expect(page.locator('.stat-value')).toHaveText(shown.figure);
      await expect(badge(page)).toHaveText(shown.record);
      await button(page, ui.month).click();
      await expect(badge(page)).toHaveText(shown.record);
      await button(page, ui.volume).click();
      await expect(page.locator('.stat-value')).toBeVisible();
      await expect(badge(page)).toHaveCount(0);
    });

    test('la primera vez no hay récord', async ({ page }) => {
      await open(page, config, []);
      await button(page, ui.start).click();
      await log(page, ui, names.squat, { weight: weights.typed, reps: '8' });
      await finish(page, ui);
      await expect(row(page, names.squat)).toBeVisible();
      await expect(row(page, names.squat).locator('.badge')).toHaveCount(0);
      await page.getByRole('button', { name: ui.save }).click();
      await openMax(page, ui);
      await expect(page.locator('.stat-value')).toHaveText(shown.figure);
      await expect(badge(page)).toHaveCount(0);
    });

    test('corregir y borrar entrenos cambia el récord al momento', async ({ page }) => {
      await open(page, config, [
        squat('2026-11-09', weights.first),
        squat('2026-11-16', weights.older),
        squat('2026-11-24', weights.top),
      ]);
      await openMax(page, ui);
      await expect(badge(page)).toHaveText(shown.record);
      await rows(page).first().click();
      const sheet = page.getByRole('dialog');
      await sheet.getByRole('textbox', { name: ui.weight(names.squat, 1) }).fill(weights.lower);
      await sheet.getByRole('button', { name: ui.saveChanges }).click();
      await expect(page.getByText(ui.updated)).toBeVisible();
      await expect(sheet).toHaveCount(0);
      await expect(page.locator('.stat-value')).toContainText(weights.lower);
      await expect(badge(page)).toHaveCount(0);
      await rows(page).nth(1).click();
      await sheet.getByRole('button', { name: ui.deleteAll }).click();
      await page.getByRole('alertdialog').getByRole('button', { name: ui.deleteConfirm }).click();
      await expect(page.getByText(ui.deleted)).toBeVisible();
      await expect(rows(page)).toHaveCount(2);
      await expect(badge(page)).toHaveText(shown.record);
    });

    test('con peso corporal, una repetición más es récord', async ({ page }) => {
      const before = session('2026-11-16', { pullup: { 1: set('PC', '10') } }, unit, names);
      await open(page, config, [before], ['pullup']);
      await button(page, ui.start).click();
      await log(page, ui, names.pullup, { reps: '11' });
      await finish(page, ui);
      await expect(row(page, names.pullup).locator('.badge')).toHaveText([shown.record]);
      await page.getByRole('button', { name: ui.save }).click();
      await openMax(page, ui, ui.best);
      await expect(page.locator('.stat-value')).toHaveText('11 reps');
      await expect(badge(page)).toHaveText(shown.record);
    });

    test('repetir un peso convertido no inventa un récord', async ({ page }) => {
      const other = unit === 'kg' ? session('2026-11-16', { squat: { 1: set('140') } }, 'lb', names)
        : session('2026-11-16', { squat: { 1: set('62.5') } }, 'kg', names);
      await open(page, config, [other]);
      await button(page, ui.start).click();
      await log(page, ui, names.squat, {});
      await finish(page, ui);
      await expect(row(page, names.squat)).toBeVisible();
      await expect(row(page, names.squat).locator('.badge')).toHaveCount(0);
      await page.getByRole('button', { name: ui.save }).click();
      await openMax(page, ui);
      await expect(page.locator('.stat-value')).toBeVisible();
      await expect(badge(page)).toHaveCount(0);
    });

    test('mirar el resumen y Progreso no cambia lo guardado', async ({ page }) => {
      await open(page, config, [squat('2026-11-16', weights.first), squat('2026-11-24', weights.top)]);
      const before = await raw(page);
      await openMax(page, ui);
      await expect(badge(page)).toHaveText(shown.record);
      await button(page, ui.month).click();
      await button(page, ui.volume).click();
      await button(page, ui.home).click();
      await button(page, ui.start).click();
      await log(page, ui, names.squat, { weight: String(Number(weights.top) + 5) });
      await finish(page, ui);
      await expect(row(page, names.squat).locator('.badge').first()).toHaveText(shown.record);
      expect(await raw(page)).toBe(before);
    });

    for (const width of [320, 390]) {
      test(`a ${width} px un nombre largo y las etiquetas no desbordan`, async ({ page }) => {
        await page.setViewportSize({ width, height: 844 });
        const long = {
          ...names,
          squat: 'Sentadilla búlgara con mancuernas y pausa abajo',
          pullup: 'Supercalifragilisticoespialidosodominadas',
        };
        const withLongNames = { ...config, names: long };
        const before = session('2026-11-24', { squat: { 1: set('100') }, pullup: { 1: set('100') } }, unit, long);
        await open(page, withLongNames, [session('2026-11-16', { squat: { 1: set('50') }, pullup: { 1: set('50') } }, unit, long), before], [
          'squat', 'pullup',
        ]);
        await button(page, ui.start).click();
        await log(page, ui, long.squat, { weight: '202.5' });
        await log(page, ui, long.pullup, { weight: '202.5' });
        await finish(page, ui);
        const fits = () => page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.summary-head, .stat, .stat-line')]
          .every(element => element.scrollWidth <= element.clientWidth));
        for (const name of [long.squat, long.pullup]) {
          await expect(row(page, name).locator('.badge')).toHaveCount(2);
          for (const element of await row(page, name).locator('.badge').all()) {
            const box = await element.boundingBox();
            expect(box.x + box.width).toBeLessThanOrEqual(width);
            expect(box.height).toBe(28);
          }
        }
        expect(await fits()).toBe(true);
        await page.getByRole('button', { name: ui.save }).click();
        await openMax(page, ui);
        await expect(badge(page)).toBeVisible();
        expect(await fits()).toBe(true);
      });
    }
  });
}
