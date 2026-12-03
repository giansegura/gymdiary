import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './test.js';
import { chooseFullBody } from './screens.js';

const fixturePath = (name) => path.join(import.meta.dirname, 'fixtures', name);

const fixture = (name) => JSON.parse(fs.readFileSync(fixturePath(name), 'utf8'));

const backupPath = fixturePath('backup.json');

const storedSessions = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('reps-sessions')));

const importFile = async (page, files) => {
  await page.locator('input[type=file]').setInputFiles(files);
  await page.getByRole('button', { name: 'Reemplazar' }).click();
  await expect(page.getByText('Datos importados')).toBeVisible();
};

const openPlans = async (page) => {
  await page.goto('./app/es/');
  await chooseFullBody(page, 'es');
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Planes' })).toBeVisible();
};

test('exporta una copia válida', async ({ page }) => {
  await openPlans(page);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar copia' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^gymdiary-\d{4}-\d{2}-\d{2}\.json$/);
  const backup = JSON.parse(fs.readFileSync(await download.path(), 'utf8'));
  expect(backup).toMatchObject({ app: 'gymdiary', version: 3 });
  expect(backup.plans.plans[0].name).toBe('Full Body');
});

test('avisa al exportar el historial para IA sin entrenos', async ({ page }) => {
  await openPlans(page);
  await page.getByRole('button', { name: 'Exportar historial para IA' }).click();
  await expect(page.getByText('Aún no hay entrenos que exportar')).toBeVisible();
});

test('exporta el historial para IA en markdown', async ({ page }) => {
  await page.goto('./app/es/');
  await page.evaluate(() => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([{
      planId: 'plan1',
      dayId: 'day1',
      date: new Date(2026, 2, 1, 10, 15).toISOString(),
      exercises: { squat: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '62,5', reps: '6', done: true } } },
      notes: { squat: 'Buenas sensaciones' },
    }]));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar historial para IA' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^gymdiary-historial-\d{4}-\d{2}-\d{2}\.md$/);
  const text = fs.readFileSync(await download.path(), 'utf8');
  expect(text).toContain('# Historial de entrenamientos · gymdiary');
  expect(text).toContain('Entrenos: 1 (del 2026-03-01 al 2026-03-01)');
  expect(text).toContain('### Full Body\n- Día 1: Sentadilla (3×8)');
  expect(text).toContain('### 2026-03-01 · domingo 10:15 · Full Body › Día 1\n- Sentadilla: 60 kg × 8, 62.5 kg × 6\n  Nota: "Buenas sensaciones"\n');
});

test('rechaza un archivo que no es una copia', async ({ page }) => {
  await openPlans(page);
  await page.locator('input[type=file]').setInputFiles({
    name: 'otra-cosa.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"hola":1}'),
  });
  await expect(page.getByText('Archivo no válido')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Full Body' })).toBeVisible();
});

test('importa una copia y la conserva tras recargar', async ({ page }) => {
  expect(fixture('backup.json')).toMatchObject({ app: 'reps', version: 1 });
  await openPlans(page);
  await page.locator('input[type=file]').setInputFiles(backupPath);
  await expect(page.getByRole('alertdialog', { name: '¿Reemplazar tus datos?' })).toContainText('2 planes y 1 entreno');
  await page.getByRole('button', { name: 'Reemplazar' }).click();
  await expect(page.getByText('Datos importados')).toBeVisible();
  await page.reload();
  expect(await storedSessions(page)).toEqual(
    fixture('backup.json').sessions.map(s => ({ ...s, unit: 'kg', names: { press: 'Press inclinado', remo: 'Remo en polea' } })),
  );
  await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Pierna' })).toBeVisible();
  await page.locator('.day-row', { hasText: 'Torso' }).click();
  const torso = page.locator('.hero');
  await expect(torso).toContainText('Press inclinado');
  await expect(torso).toContainText('30 kg');
  await expect(torso).toContainText('última vez mar 29 sept');
});

test('importa una copia de la versión 3 de la app anterior ("app": "reps")', async ({ page }) => {
  const backup = fixture('backup-v3.json');
  expect(backup).toMatchObject({ app: 'reps', version: 3 });
  await openPlans(page);
  await importFile(page, fixturePath('backup-v3.json'));
  await page.reload();
  expect(await storedSessions(page)).toEqual(backup.sessions);
  expect(await page.evaluate(() => localStorage.getItem('reps-unit'))).toBe('lb');
  await expect(page.getByRole('button', { name: 'Fuerza 3 días' })).toBeVisible();
  await expect(page.getByRole('heading', { level: 2, name: 'Día A' })).toBeVisible();
});

test('cancelar la importación no cambia nada', async ({ page }) => {
  await openPlans(page);
  await page.locator('input[type=file]').setInputFiles(backupPath);
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Full Body' })).toBeVisible();
  await expect(page.getByText('Datos importados')).toHaveCount(0);
});

test('arranca con datos dañados y guarda una copia aparte', async ({ page }) => {
  await page.goto('./app/es/');
  await chooseFullBody(page, 'es');
  await expect(page.getByRole('button', { name: 'Full Body' })).toBeVisible();
  await page.evaluate(() => {
    localStorage.setItem('reps-plans', '{"activePlanId":"x","plans":[{"id":"x"}]}');
    localStorage.setItem('reps-sessions', '[null]');
  });
  await page.reload();
  await expect(page.getByText('datos dañados')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Full Body' })).toBeVisible();
  const copies = await page.evaluate(() => [
    localStorage.getItem('reps-plans-corrupt'),
    localStorage.getItem('reps-sessions-corrupt'),
  ]);
  expect(copies).toEqual(['{"activePlanId":"x","plans":[{"id":"x"}]}', '[null]']);
});

test('importa una copia de la versión 2 con sus pesos en kg y la unidad lb', async ({ page }) => {
  await openPlans(page);
  await page.locator('input[type=file]').setInputFiles(fixturePath('backup-v2.json'));
  await expect(page.getByRole('alertdialog', { name: '¿Reemplazar tus datos?' })).toContainText('1 plan y 3 entrenos');
  await page.getByRole('button', { name: 'Reemplazar' }).click();
  await expect(page.getByText('Datos importados')).toBeVisible();
  await page.reload();
  const names = { squat: 'Squat', bench: 'Bench press', pullup: 'Pull-ups / Lat pulldown', row: 'Barbell row', ohp: 'Overhead press' };
  expect(await storedSessions(page)).toEqual(fixture('backup-v2.json').sessions.map(s => ({ ...s, unit: 'kg', names })));
  expect(await page.evaluate(() => localStorage.getItem('reps-unit'))).toBe('lb');
  await page.locator('.day-row', { hasText: 'Day 1' }).click();
  await expect(page.locator('.hero-ex').filter({ hasText: 'Squat' })).toContainText('140 lb');
  await expect(page.locator('.hero-ex').filter({ hasText: 'Bench press' })).toContainText('100 lb');
});

test('una copia con entrenos en kg y en lb vuelve igual', async ({ page }) => {
  const session = (date, weight, unit) => ({
    planId: 'plan1',
    dayId: 'day1',
    date,
    exercises: { squat: { 1: { weight, reps: '8', done: true } } },
    notes: {},
    unit,
    names: { squat: 'Sentadilla' },
  });
  const sessions = [
    session('2026-11-02T10:00:00.000Z', '62,5', 'kg'),
    session('2026-11-09T10:00:00.000Z', '140', 'lb'),
    session('2026-11-16T10:00:00.000Z', '137.7889138655485', 'lb'),
  ];
  await page.goto('./app/es/');
  await page.evaluate((data) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-unit', 'lb');
    localStorage.setItem('reps-sessions', JSON.stringify(data));
  }, sessions);
  await page.reload();
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar copia' }).click();
  const file = await (await downloadPromise).path();
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(backup).toMatchObject({ version: 3, unit: 'lb', sessions });
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await importFile(page, { name: 'reps.json', mimeType: 'application/json', buffer: fs.readFileSync(file) });
  await page.reload();
  expect(await storedSessions(page)).toEqual(sessions);
  expect(await page.evaluate(() => localStorage.getItem('reps-unit'))).toBe('lb');
});
