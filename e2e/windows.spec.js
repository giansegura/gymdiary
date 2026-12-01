import { expect, test } from './test.js';
import { NOW, TEXTS, button, seed, startDay, storedData } from './screens.js';
import { pageUrl } from './target.js';

const PAIRS = [['es', 'en'], ['en', 'es']];

const snapshot = (page) => page.evaluate(() => {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('reps-')) data[key] = localStorage.getItem(key);
  }
  return Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)));
});

const stored = async (page, key) => JSON.parse((await snapshot(page))[key] ?? 'null');

const doneSets = async (page) => {
  const wip = await stored(page, 'reps-wip');
  return wip ? Object.values(wip.workout).flatMap(sets => Object.values(sets)).filter(set => set.done).length : 0;
};

const title = (page, name) => expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();

const logSets = async (page, count) => {
  const step = page.locator('.set-check[aria-current="step"]');
  for (let i = 0; i < count; i++) await step.click();
};

const openApp = async (page, lang) => {
  await page.clock.setFixedTime(NOW);
  await page.goto(`./app/${lang}/`);
  await seed(page, storedData(lang));
  await expect(button(page, TEXTS[lang].start)).toBeVisible();
};

const secondWindow = async (context, lang) => {
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto(`./app/${lang}/`);
  await title(other, TEXTS[lang].elsewhere);
  return other;
};

const takeHere = async (page, lang) => {
  await button(page, TEXTS[lang].useHere).click();
};

const openProgress = async (page, lang) => {
  const t = TEXTS[lang];
  await button(page, t.progress).click();
  await page.getByRole('combobox', { name: t.exercise }).selectOption('day1:squat');
};

for (const [first, second] of PAIRS) {
  const a = TEXTS[first];
  const b = TEXTS[second];

  test.describe(`dos ventanas (${first} y ${second})`, () => {
    test('la segunda ventana espera sin escribir nada', async ({ page, context }) => {
      await openApp(page, first);
      await startDay(page, a, a.days[0]);
      await logSets(page, 1);
      await expect.poll(() => doneSets(page)).toBe(1);
      const before = await snapshot(page);
      const other = await context.newPage();
      await other.clock.setFixedTime(NOW);
      await other.goto(`./app/${second}/`);
      await title(other, b.elsewhere);
      await expect(button(other, b.useHere)).toBeVisible();
      await expect(button(other, b.start)).toHaveCount(0);
      await expect(other.getByRole('dialog')).toHaveCount(0);
      await expect(other.getByRole('alertdialog')).toHaveCount(0);
      await expect(button(other, b.progress)).toHaveCount(0);
      expect(await snapshot(page)).toEqual(before);
      await other.reload();
      await title(other, b.elsewhere);
      expect(await snapshot(other)).toEqual(before);
      await logSets(page, 1);
      await expect.poll(() => doneSets(page)).toBe(2);
      await expect(page.locator('.workout')).toBeVisible();
    });

    test('Usar aquí se lleva el entreno a medias y la otra deja de escribir', async ({ page, context }) => {
      await openApp(page, first);
      await startDay(page, a, a.days[0]);
      await logSets(page, 2);
      await expect.poll(() => doneSets(page)).toBe(2);
      const other = await secondWindow(context, second);
      await takeHere(other, second);
      await expect(button(other, b.resume)).toBeVisible();
      await button(other, b.resume).click();
      await expect(other.locator('.workout')).toBeVisible();
      expect(await doneSets(other)).toBe(2);
      await title(page, a.elsewhere);
      await expect(page.locator('.workout')).toHaveCount(0);
      await logSets(other, 1);
      await expect.poll(() => doneSets(other)).toBe(3);
      await button(other, b.finish).click();
      await button(other, b.save).click();
      await expect(other.getByText(b.saved)).toBeVisible();
      expect(await stored(other, 'reps-sessions')).toHaveLength(7);
      expect(await stored(other, 'reps-wip')).toBeNull();
      await takeHere(page, first);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByText(a.doneToday)).toBeVisible();
      await openProgress(page, first);
      await expect(page.locator('button.recent-row')).toHaveCount(4);
      expect(await stored(page, 'reps-sessions')).toHaveLength(7);
    });

    test('tras Usar aquí el botón Atrás de Progreso vuelve a Hoy sin salir de la app', async ({ page, context }) => {
      await openApp(page, first);
      await button(page, a.progress).click();
      const other = await secondWindow(context, second);
      await takeHere(other, second);
      await title(page, a.elsewhere);
      await takeHere(page, first);
      await expect(button(page, a.start)).toBeVisible();
      await expect(page.locator('main')).toBeFocused();
      await button(page, a.progress).click();
      await title(page, a.progress);
      await page.goBack();
      await expect(button(page, a.start)).toBeVisible();
      await expect(page).toHaveURL(pageUrl(`app/${first}/`));
    });

    test('tras Usar aquí el botón Atrás con un entreno abierto no sale de la app', async ({ page, context }) => {
      await openApp(page, first);
      await startDay(page, a, a.days[0]);
      await logSets(page, 1);
      await expect.poll(() => doneSets(page)).toBe(1);
      const other = await secondWindow(context, second);
      await takeHere(other, second);
      await title(page, a.elsewhere);
      await takeHere(page, first);
      await button(page, a.resume).click();
      await expect(page.locator('.workout')).toBeVisible();
      await expect.poll(() => page.evaluate(() => history.state)).toEqual({ guard: 'reps-back' });
      await page.goBack();
      await expect(page.getByRole('alertdialog', { name: a.exitTitle })).toBeVisible();
      await expect(page).toHaveURL(pageUrl(`app/${first}/`));
      await expect(page.locator('.workout')).toBeVisible();
      await expect.poll(() => page.evaluate(() => history.state)).toEqual({ guard: 'reps-back' });
      expect(await doneSets(page)).toBe(1);
    });

    test('los cambios de planes hechos en las dos ventanas se conservan todos', async ({ page, context }) => {
      await openApp(page, first);
      await button(page, a.plans).click();
      await button(page, a.editPlan(a.plan)).click();
      await page.locator('#plan-name').fill('Plan uno');
      const other = await secondWindow(context, second);
      await takeHere(other, second);
      await button(other, b.plans).click();
      await expect(other.getByRole('region', { name: 'Plan uno' })).toBeVisible();
      await button(other, b.editPlan('Plan uno')).click();
      await button(other, b.addDay).click();
      await title(page, a.elsewhere);
      await takeHere(page, first);
      await button(page, a.plans).click();
      await expect(page.getByRole('region', { name: 'Plan uno' })).toBeVisible();
      await button(page, a.editPlan('Plan uno')).click();
      await expect(page.getByRole('button', { name: /^(Día|Day) 4 / })).toBeVisible();
      await button(page, new RegExp(`^${a.days[0]} `)).click();
      await button(page, new RegExp(`^1 ${a.names.squat} `)).click();
      await page.locator('#ex-name').fill('Sentadilla frontal');
      const plans = await stored(page, 'reps-plans');
      expect(plans.plans[0].name).toBe('Plan uno');
      expect(plans.plans[0].days).toHaveLength(4);
      expect(plans.plans[0].days[0].exercises[0].name).toBe('Sentadilla frontal');
      expect(plans.plans[1].name).toBe(a.otherPlan);
    });

    test('recargar la ventana activa la deja activa y la otra sigue en espera', async ({ page, context }) => {
      await openApp(page, first);
      await startDay(page, a, a.days[0]);
      await logSets(page, 2);
      await expect.poll(() => doneSets(page)).toBe(2);
      const other = await secondWindow(context, second);
      await page.reload();
      await expect(button(page, a.resume)).toBeVisible();
      await expect(page.getByText(a.elsewhere)).toHaveCount(0);
      await button(page, a.resume).click();
      await expect(page.locator('.workout')).toBeVisible();
      expect(await doneSets(page)).toBe(2);
      await title(other, b.elsewhere);
      await page.close();
      await other.reload();
      await expect(button(other, b.resume)).toBeVisible();
      await button(other, b.resume).click();
      await expect(other.locator('.workout')).toBeVisible();
      expect(await doneSets(other)).toBe(2);
    });
  });
}

for (const lang of Object.keys(TEXTS)) {
  const t = TEXTS[lang];

  test(`si otra ventana sin el bloqueo cambia los datos, la activa se para (${lang})`, async ({ page, context }) => {
    await openApp(page, lang);
    await openProgress(page, lang);
    await expect(page.locator('button.recent-row')).toHaveCount(3);
    const other = await context.newPage();
    await other.goto(`./${lang}/`);
    await other.locator('a.nav-lang').click();
    await expect.poll(async () => (await snapshot(page))['reps-lang']).not.toBe(lang);
    await expect(page.locator('button.recent-row')).toHaveCount(3);
    const sessions = await stored(page, 'reps-sessions');
    const changed = JSON.stringify(sessions.slice(0, 3));
    await other.evaluate((value) => localStorage.setItem('reps-sessions', value), changed);
    await title(page, t.elsewhere);
    expect(await stored(page, 'reps-sessions')).toEqual(JSON.parse(changed));
    await takeHere(page, lang);
    await openProgress(page, lang);
    await expect(page.locator('button.recent-row')).toHaveCount(2);
  });

  test(`la app instalada, sin conexión, también espera y puede usarse aquí (${lang})`, async ({ page, context }) => {
    await openApp(page, lang);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    const other = await context.newPage();
    await other.goto('./app/');
    await expect(other).toHaveURL(pageUrl(`app/${lang}/`));
    await title(other, t.elsewhere);
    await takeHere(other, lang);
    await expect(button(other, t.start)).toBeVisible();
    await title(page, t.elsewhere);
  });
}
