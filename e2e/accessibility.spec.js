import axe from 'axe-core';
import { IPHONE, expect, test } from './test.js';
import { TEXTS, button, checkFootClear, checkLongTimes, screenProblems, seed, spilledTiles, startDay, storedData, walkScreens } from './screens.js';

const AXE = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
  rules: { 'label-content-name-mismatch': { enabled: true } },
};

const runAxe = async (page) => {
  await page.evaluate(axe.source);
  return page.evaluate(async (options) => {
    const { passes, violations } = await window.axe.run(document, options);
    return {
      checked: [...passes, ...violations].map(rule => rule.id),
      violations: violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(' ')).join(' | ')}`),
    };
  }, AXE);
};

for (const lang of Object.keys(TEXTS)) {
  test.describe(`accesibilidad (${lang})`, () => {
    test('a 390 px axe no encuentra fallos y todas las pantallas cumplen las medidas', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      const problems = [];
      const checked = new Set();
      await walkScreens(page, lang, async (name, kind) => {
        problems.push(...await screenProblems(page, name, kind));
        const result = await runAxe(page);
        problems.push(...result.violations.map(violation => `${name}: ${violation}`));
        result.checked.forEach(rule => checked.add(rule));
      });
      expect(problems).toEqual([]);
      expect([...checked]).toEqual(expect.arrayContaining(['color-contrast', 'label-content-name-mismatch', 'target-size']));
    });

    for (const viewport of [{ width: 320, height: 640 }, { width: 1440, height: 900 }]) {
      test(`a ${viewport.width} px todas las pantallas cumplen las medidas`, async ({ page }) => {
        await page.setViewportSize(viewport);
        const problems = [];
        await walkScreens(page, lang, async (name, kind) => {
          problems.push(...await screenProblems(page, name, kind));
        });
        expect(problems).toEqual([]);
      });
    }

    test('a 390 px el control con el foco queda por encima del pie', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await checkFootClear(page, lang);
    });

    test('la ventana que espera a que se use la otra no tiene fallos', async ({ page, context }) => {
      const t = TEXTS[lang];
      await page.goto(`./app/${lang}/`);
      await seed(page, storedData(lang));
      await expect(button(page, t.start)).toBeVisible();
      const other = await context.newPage();
      await other.setViewportSize({ width: 390, height: 844 });
      await other.goto(`./app/${lang}/`);
      await expect(other.getByRole('heading', { level: 1, name: t.elsewhere, exact: true })).toBeVisible();
      expect(await screenProblems(other, 'otra ventana', 'app')).toEqual([]);
      expect((await runAxe(other)).violations).toEqual([]);
      await other.setViewportSize({ width: 320, height: 640 });
      expect(await screenProblems(other, 'otra ventana', 'app')).toEqual([]);
    });

    test.describe('en un iPhone', () => {
      test.use(IPHONE);

      test('Hoy con el aviso de instalar no tiene fallos', async ({ page }) => {
        await page.goto(`./app/${lang}/`);
        await seed(page, storedData(lang));
        await expect(page.locator('.install-hint')).toBeVisible();
        expect(await screenProblems(page, 'hoy', 'app')).toEqual([]);
        expect((await runAxe(page)).violations).toEqual([]);
      });
    });

    for (const width of [320, 360, 390]) {
      test(`a ${width} px la cabecera y el resumen caben con tiempos largos`, async ({ page }) => {
        await page.setViewportSize({ width, height: 780 });
        await checkLongTimes(page, lang);
      });
    }
  });
}

const contrastOfEmptyField = field => field.evaluate((input) => {
  const luminance = (color) => {
    const [red, green, blue] = color.match(/[\d.]+/g).slice(0, 3).map(Number).map((value) => {
      const part = value / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const ratio = (a, b) => {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
    return (high + 0.05) / (low + 0.05);
  };
  const style = getComputedStyle(input);
  return {
    dash: ratio(getComputedStyle(input, '::placeholder').color, style.backgroundColor),
    borderOnField: ratio(style.borderTopColor, style.backgroundColor),
    borderOnPage: ratio(style.borderTopColor, getComputedStyle(document.body).backgroundColor),
  };
});

test('en el campo vacío que toca se ven la raya y el borde', async ({ page }) => {
  const t = TEXTS.es;
  await page.goto('./app/es/');
  await seed(page, storedData('es', { 'reps-sessions': '[]' }));
  await startDay(page, t, t.days[0]);
  const field = page.getByRole('textbox', { name: t.weight(t.names.squat, 1) });
  await expect(field).toHaveValue('');
  await expect(field).toHaveAttribute('placeholder', '—');
  const found = await contrastOfEmptyField(field);
  expect(found.dash).toBeGreaterThanOrEqual(4.5);
  expect(found.borderOnField).toBeGreaterThanOrEqual(3);
  expect(found.borderOnPage).toBeGreaterThanOrEqual(3);
});

test('a 320 px una cuenta de series de seis cifras cabe en su recuadro del resumen', async ({ page }) => {
  const t = TEXTS.es;
  const plans = {
    activePlanId: 'plan1',
    plans: [{
      id: 'plan1',
      name: t.plan,
      days: [{
        id: 'day1',
        label: t.days[0],
        color: '#22c55e',
        exercises: [
          { id: 'squat', name: t.names.squat, sets: 100, reps: '8' },
          { id: 'bench', name: t.names.bench, sets: 5, reps: '8' },
        ],
      }],
    }],
  };
  const marked = Array.from({ length: 10 }, (_, i) => [i + 1, { weight: '60', reps: '8', done: true }]);
  const unfinished = {
    planId: 'plan1',
    dayId: 'day1',
    workout: { squat: Object.fromEntries(marked) },
    notes: {},
    startedAt: Date.now() - 60_000,
    unit: 'kg',
  };
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('./app/es/');
  await seed(page, storedData('es', {
    'reps-plans': JSON.stringify(plans),
    'reps-sessions': '[]',
    'reps-wip': JSON.stringify(unfinished),
  }));
  await button(page, t.resume).click();
  await button(page, t.finish).click();
  await expect(page.locator('.tile-value').filter({ hasText: '10/105' })).toBeVisible();
  expect(await spilledTiles(page)).toEqual([]);
});

const tabTo = async (page, target) => {
  for (let presses = 0; presses < 40; presses++) {
    if (await target.evaluate(element => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
};

test('un entreno entero se hace solo con el teclado', async ({ page }) => {
  const t = TEXTS.es;
  const plans = {
    activePlanId: 'plan1',
    plans: [{
      id: 'plan1',
      name: t.plan,
      days: [{
        id: 'day1',
        label: t.days[0],
        color: '#22c55e',
        exercises: [
          { id: 'squat', name: t.names.squat, sets: 3, reps: '8' },
          { id: 'bench', name: t.names.bench, sets: 2, reps: '8' },
        ],
      }],
    }],
  };
  const earlier = {
    planId: 'plan1',
    dayId: 'day1',
    date: '2026-11-23T18:00:00.000Z',
    exercises: { squat: Object.fromEntries([1, 2, 3].map(set => [set, { weight: '60', reps: '8', done: true }])) },
    notes: {},
    unit: 'kg',
  };
  const mark = (set, name = t.names.squat) => button(page, t.mark(set, name));
  const announced = page.locator('.workout-main > [aria-live]').nth(1);
  const stored = () => page.evaluate(() => JSON.parse(localStorage.getItem('reps-sessions')).at(-1).exercises);

  await page.goto('./app/es/');
  await seed(page, storedData('es', { 'reps-plans': JSON.stringify(plans), 'reps-sessions': JSON.stringify([earlier]) }));
  await expect(button(page, t.start)).toBeVisible();
  await tabTo(page, button(page, t.start));
  await page.keyboard.press('Enter');
  await expect(mark(1)).toBeFocused();
  await expect(announced).toHaveText('');

  for (const arrow of [button(page, t.next), button(page, t.previous)]) {
    await tabTo(page, arrow);
    for (let press = 0; press < 4; press++) await page.keyboard.press('Enter');
    await expect(arrow).toBeFocused();
    await expect(arrow).toHaveAttribute('aria-disabled', 'true');
  }
  await expect(page.getByRole('heading', { level: 1, name: t.names.squat })).toBeVisible();
  const untouched = await page.evaluate(() => JSON.parse(localStorage.getItem('reps-wip')).workout);
  expect(Object.values(untouched).flatMap(Object.values).filter(set => set.done)).toEqual([]);
  await tabTo(page, mark(1));

  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(mark(2)).toBeFocused();
  await expect(mark(1)).toHaveAttribute('aria-pressed', 'true');
  await expect(mark(2)).toHaveAttribute('aria-pressed', 'false');

  await page.keyboard.press('Space');
  await expect(mark(2)).toHaveAttribute('aria-pressed', 'true');
  await expect(mark(3)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(mark(1, t.names.bench)).toBeFocused();
  await expect(announced).toHaveText(`Ahora: ${t.names.bench}. Ejercicio 2 de 2`);

  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox', { name: t.weight(t.names.bench, 1) })).toBeFocused();
  await page.keyboard.type('40');
  await page.keyboard.press('Tab');
  await page.keyboard.type('10');
  await page.keyboard.press('Tab');
  await expect(mark(1, t.names.bench)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(mark(2, t.names.bench)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(button(page, t.finishWorkout)).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: t.save })).toBeVisible();
  await page.goBack();
  await expect(button(page, t.finishWorkout)).toBeFocused();
  await page.keyboard.press('Enter');
  await tabTo(page, page.getByRole('button', { name: t.save }));
  await page.keyboard.press('Enter');
  await expect(button(page, 'Repetir este día')).toBeVisible();
  const done = (weight, reps) => ({ weight, reps, done: true });
  expect(await stored()).toEqual({
    squat: { 1: done('60', '8'), 2: done('60', '8'), 3: done('60', '8') },
    bench: { 1: done('40', '10'), 2: done('40', '10') },
  });
});
