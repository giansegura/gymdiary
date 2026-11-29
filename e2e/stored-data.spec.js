import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './test.js';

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

const seed = async (page, data) => {
  await page.goto('./app/es/');
  await expect(page.getByRole('button', { name: 'Full Body' })).toBeVisible();
  await page.evaluate((entries) => {
    localStorage.clear();
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
  }, data);
  await page.goto('./app/');
  await expect(page).toHaveURL(/\/reps\/app\/es\/$/);
};

test('abre los datos guardados por la versión anterior sin cambiarlos', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00.000Z'));
  const stored = withoutKey(fixture('storage-v2.json'), 'reps-wip');
  await seed(page, stored);
  await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
  await expect(page.getByText('Instálala para usarla')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 2, name: 'Pierna' })).toBeVisible();
  await page.locator('.day-row').filter({ hasText: 'Torso' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Torso' })).toBeVisible();
  await expect(page.locator('.hero-ex').filter({ hasText: 'Press inclinado' })).toContainText('47,5 kg');
  await expect(page.locator('.hero-ex').filter({ hasText: 'Remo en polea' })).toContainText('45 kg');
  expect(await snapshot(page)).toEqual(withLang(stored));
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Ejercicio' })).toHaveValue('torso:press');
  await expect(page.getByText('427,5 kg', { exact: true })).toBeVisible();
  await expect(page.locator('.recent-row')).toHaveCount(2);
  await expect(page.locator('.recent-row').first()).toContainText('47,5 kg × 9');
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Torso / Pierna' })).toContainText('Activo');
  await expect(page.getByRole('region', { name: 'Fuerza 5×5' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
  expect(await snapshot(page)).toEqual(withLang(stored));
});

test('migra los datos de la versión 1 igual que la versión anterior', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00.000Z'));
  await seed(page, fixture('storage-v1.json'));
  await expect(page.getByRole('button', { name: 'Empuje y tirón' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Empezar entreno' })).toBeVisible();
  expect(await snapshot(page)).toEqual(withLang(fixture('storage-v1-migrated.json')));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Empuje y tirón' })).toBeVisible();
  expect(await snapshot(page)).toEqual(withLang(fixture('storage-v1-migrated.json')));
});

test('retoma el entreno sin terminar que dejó la versión anterior', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-26T10:00:00.000Z'));
  const stored = fixture('storage-v2.json');
  await seed(page, stored);
  const dialog = page.getByRole('alertdialog', { name: 'Tienes un entreno sin terminar' });
  await expect(dialog).toContainText('Torso / Pierna · Pierna');
  expect(await snapshot(page)).toEqual(withLang(stored));
  await page.getByRole('button', { name: 'Retomar' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Prensa, serie 1, peso en kilos' })).toHaveValue('120');
  await expect(page.getByRole('spinbutton', { name: /^Prensa, serie 1, repeticiones/ })).toHaveValue('10');
  await expect(page.getByRole('button', { name: 'Marcar serie 1 de Prensa' })).toHaveAttribute('aria-pressed', 'true');
  expect(await snapshot(page)).toEqual(withLang(stored));
});
