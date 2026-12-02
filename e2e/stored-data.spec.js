import fs from 'node:fs';
import path from 'node:path';
import { IPHONE, expect, test } from './test.js';
import { pageUrl } from './target.js';

const fixture = (name) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures', name), 'utf8'));

const withoutKey = (data, key) => Object.fromEntries(Object.entries(data).filter(([name]) => name !== key));

const snapshot = (page) => page.evaluate(() => {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key.startsWith('reps-')) data[key] = localStorage.getItem(key);
  }
  return Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)));
});

const withLang = (data) => ({ ...data, 'reps-lang': 'es' });

const seed = async (page, data, lang = 'es') => {
  await page.goto('./app/es/');
  await expect(page.getByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeVisible();
  await page.evaluate((entries) => {
    localStorage.clear();
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
  }, data);
  await page.goto('./app/');
  await expect(page).toHaveURL(pageUrl(`app/${lang}/`));
};

const storedSessions = async (page) => JSON.parse((await snapshot(page))['reps-sessions']);

test('migra los datos de la versión 2 sin cambiar nada más', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00.000Z'));
  const migrated = withoutKey(fixture('storage-v2-migrated.json'), 'reps-wip');
  await seed(page, withoutKey(fixture('storage-v2.json'), 'reps-wip'));
  await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
  await expect(page.getByText('Instálala para usarla')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2, name: 'Pierna' })).toBeVisible();
  await page.locator('.day-row').filter({ hasText: 'Torso' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Torso' })).toBeVisible();
  await expect(page.locator('.hero-ex').filter({ hasText: 'Press inclinado' })).toContainText('47,5 kg');
  await expect(page.locator('.hero-ex').filter({ hasText: 'Remo en polea' })).toContainText('45 kg');
  expect(await snapshot(page)).toEqual(withLang(migrated));
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Ejercicio' })).toHaveValue('torso:press');
  await expect(page.locator('.stat-value')).toHaveText('47,5 kg');
  await page.getByRole('button', { name: 'Volumen', exact: true }).click();
  await expect(page.locator('.stat-value')).toHaveText('427,5 kg');
  await expect(page.locator('.recent-row')).toHaveCount(2);
  await expect(page.locator('.recent-row').first()).toContainText('47,5 kg × 9');
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Torso / Pierna' })).toContainText('Activo');
  await expect(page.getByRole('region', { name: 'Fuerza 5×5' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
  expect(await snapshot(page)).toEqual(withLang(migrated));
});

test.describe('en un iPhone', () => {
  test.use(IPHONE);

  test('quien ya pulsó «Entendido» no vuelve a ver el aviso', async ({ page }) => {
    const data = withoutKey(fixture('storage-v2.json'), 'reps-wip');
    await seed(page, data);
    await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
    await expect(page.getByText('Instálala para usarla')).toHaveCount(0);
    expect((await snapshot(page))['reps-install-hint']).toBe('dismissed');
    await page.evaluate(() => localStorage.removeItem('reps-install-hint'));
    await page.reload();
    await expect(page.getByText('Instálala para usarla')).toBeVisible();
  });
});

test('migra los datos de la versión 1 hasta la versión 3', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00.000Z'));
  await seed(page, fixture('storage-v1.json'));
  await expect(page.getByRole('button', { name: 'Empuje y tirón' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
  expect(await snapshot(page)).toEqual(withLang(fixture('storage-v1-migrated.json')));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Empuje y tirón' })).toBeVisible();
  expect(await snapshot(page)).toEqual(withLang(fixture('storage-v1-migrated.json')));
  await expect(page.locator('.hero-ex').filter({ hasText: 'Press plano' })).toContainText('70 kg');
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(page.locator('.recent-row')).toContainText('70 kg × 8 · 70 kg × 7');
  expect(await snapshot(page)).toEqual(withLang(fixture('storage-v1-migrated.json')));
});

test('retoma el entreno sin terminar que dejó la versión anterior', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00.000Z'));
  const migrated = fixture('storage-v2-migrated.json');
  await seed(page, fixture('storage-v2.json'));
  const dialog = page.getByRole('alertdialog', { name: 'Tienes un entreno sin terminar' });
  await expect(dialog).toContainText('Torso / Pierna · Pierna');
  expect(await snapshot(page)).toEqual(withLang(migrated));
  await page.getByRole('button', { name: 'Retomar' }).click();
  await expect(page.getByRole('textbox', { name: 'Prensa, serie 1, peso en kilos' })).toHaveValue('120');
  await expect(page.getByRole('spinbutton', { name: /^Prensa, serie 1, repeticiones/ })).toHaveValue('10');
  await expect(page.getByRole('button', { name: 'Marcar serie 1 de Prensa' })).toHaveAttribute('aria-pressed', 'true');
  expect(await snapshot(page)).toEqual(withLang(migrated));
});

test('migra a quien usaba lb, ve sus pesos en lb y su entreno a medias se guarda en lb', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-25T17:00:00.000Z'));
  const migrated = fixture('storage-v2-lb-migrated.json');
  await seed(page, fixture('storage-v2-lb.json'), 'en');
  const dialog = page.getByRole('alertdialog', { name: 'You have an unfinished workout' });
  await expect(dialog).toContainText('Full Body · Day 2');
  expect(await snapshot(page)).toEqual(migrated);
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByRole('textbox', { name: 'Romanian deadlift, set 1, weight in pounds' })).toHaveValue('155');
  await expect(page.getByRole('button', { name: 'Mark set 1 of Romanian deadlift' })).toHaveAttribute('aria-pressed', 'true');
  expect(await snapshot(page)).toEqual(migrated);
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await page.getByRole('button', { name: /^Save workout/ }).click();
  await expect(page.locator('.day-row').filter({ hasText: 'Day 2' })).toContainText('done yesterday');
  const sessions = await storedSessions(page);
  expect(sessions.slice(0, 3)).toEqual(JSON.parse(migrated['reps-sessions']));
  expect(sessions[3]).toMatchObject({
    date: '2026-11-24T17:00:00.000Z',
    unit: 'lb',
    names: { rdl: 'Romanian deadlift', dips: 'Dips / Incline press' },
    exercises: { rdl: { 1: { weight: '155', reps: '8', done: true } }, dips: { 1: { weight: 'PC', reps: '10' } } },
  });
  await page.locator('.day-row').filter({ hasText: 'Day 1' }).click();
  await expect(page.locator('.hero-ex').filter({ hasText: 'Squat' })).toContainText('140 lb');
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(page.locator('.recent-row').first()).toContainText('140 lb × 8');
  await expect(page.locator('.recent-row').last()).toContainText('137.5 lb × 8');
});

test('después de migrar sigue funcionando sin conexión', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2026-11-25T17:00:00.000Z'));
  const migrated = withoutKey(fixture('storage-v2-lb-migrated.json'), 'reps-wip');
  await seed(page, withoutKey(fixture('storage-v2-lb.json'), 'reps-wip'), 'en');
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible();
  expect(await snapshot(page)).toEqual(migrated);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Start workout' }).click();
  await page.getByRole('textbox', { name: 'Romanian deadlift, set 1, weight in pounds' }).fill('165');
  await page.getByRole('spinbutton', { name: /^Romanian deadlift, set 1, reps/ }).fill('6');
  await page.getByRole('button', { name: 'Mark set 1 of Romanian deadlift' }).click();
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await page.getByRole('button', { name: /^Save workout/ }).click();
  await expect(page.getByText(/^Done today/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/^Done today/)).toBeVisible();
  const sessions = await storedSessions(page);
  expect(sessions.slice(0, 3)).toEqual(JSON.parse(migrated['reps-sessions']));
  expect(sessions[3]).toMatchObject({ unit: 'lb', exercises: { rdl: { 1: { weight: '165', reps: '6', done: true } } } });
  expect((await snapshot(page))['reps-version']).toBe('3');
});
