import fs from 'node:fs';
import { expect, test } from './test.js';

const legacySession = {
  dayId: 'day1',
  date: '2026-10-01T10:00:00.000Z',
  exercises: { squat: { 1: { weight: '60', reps: '8', done: true } } },
};

const seed = async (page, entries) => {
  await page.goto('./app/es/');
  await page.evaluate((data) => {
    localStorage.clear();
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
  }, entries);
  await page.reload();
};

const saveWorkout = async (page, weight) => {
  await page.getByRole('textbox', { name: 'Sentadilla, serie 1, peso en kilos' }).fill(weight);
  await page.getByRole('button', { name: 'Marcar serie 1 de Sentadilla' }).click();
  await page.getByRole('button', { name: 'Terminar', exact: true }).click();
  await page.getByRole('button', { name: /^Guardar entreno/ }).click();
  await expect(page.getByText(/^Hecho hoy/)).toBeVisible();
};

test('migra datos de la versión 1 y conserva todo el historial', async ({ page }) => {
  await seed(page, { 'reps-sessions': JSON.stringify([legacySession]) });
  await page.getByRole('button', { name: /^Día 1/ }).click();
  await expect(page.locator('.hero')).toContainText('60 kg');
  expect(await page.evaluate(() => localStorage.getItem('reps-version'))).toBe('3');

  await page.getByRole('button', { name: 'Empezar entreno' }).click();
  await saveWorkout(page, '62.5');
  await page.getByRole('button', { name: 'Repetir este día' }).click();
  await saveWorkout(page, '65');

  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar copia' }).click();
  const backup = JSON.parse(fs.readFileSync(await (await downloadPromise).path(), 'utf8'));
  expect(backup.version).toBe(3);
  expect(backup.sessions.map(s => s.exercises.squat[1].weight)).toEqual(['60', '62.5', '65']);
  expect(backup.sessions.every(s => s.planId === 'plan1')).toBe(true);
});

test('deshace una escritura que se quedó a medias', async ({ page }) => {
  const halfWritten = { activePlanId: 'x', plans: [{ id: 'x', name: 'A medias', days: [] }] };
  await seed(page, {
    'reps-version': '3',
    'reps-plans': JSON.stringify(halfWritten),
    'reps-journal': JSON.stringify({ 'reps-plans': null }),
  });
  await expect(page.getByRole('heading', { level: 1, name: '¿Cuántos días entrenas?' })).toBeVisible();
  expect(await page.evaluate(() => [localStorage.getItem('reps-journal'), localStorage.getItem('reps-plans')]))
    .toEqual([null, null]);
});

test('con datos de una versión más nueva bloquea la app y no escribe nada', async ({ page }) => {
  const entries = { 'reps-version': '4', 'reps-sessions': '{"formato":"nuevo"}' };
  await seed(page, entries);
  await expect(page.getByRole('heading', { name: 'Actualiza gymdiary' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Descargar datos' })).toBeVisible();
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(entries);
});
