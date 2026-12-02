import { expect, test } from './test.js';

const squatSession = (date, weight) => ({
  planId: 'plan1',
  dayId: 'day1',
  date: date.toISOString(),
  exercises: {
    squat: Object.fromEntries([1, 2, 3].map(n => [n, { weight, reps: '8', done: true }])),
  },
  notes: {},
});

const seed = async (page, path = './app/es/', preferences = {}) => {
  await page.clock.setFixedTime(new Date(2026, 9, 21, 12));
  const sessions = [squatSession(new Date(2026, 9, 12, 10), '50'), squatSession(new Date(2026, 9, 19, 10), '60')];
  await page.goto(path);
  await page.evaluate((data) => {
    localStorage.clear();
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
  }, { 'reps-version': '3', 'reps-sessions': JSON.stringify(sessions), ...preferences });
  await page.reload();
};

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await seed(page);
});

test('progreso desde el inicio', async ({ page }) => {
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Ejercicio' })).toHaveValue('day1:squat');
  await expect(page.getByRole('combobox', { name: 'Ejercicio' }).locator('option:checked')).toHaveText('Sentadilla');
  await expect(page.getByRole('button', { name: 'Peso máx.', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.stat .kicker')).toHaveText('Última vez · lun 19 oct');
  await expect(page.locator('.stat-value')).toHaveText('60 kg');
  await expect(page.locator('.stat .badge')).toHaveText('Récord');
  await expect(page.locator('.progress-change')).toHaveText('▲ 10 kgque la vez anterior');
  await expect(page.locator('.recent-row')).toHaveText(['lun 19 oct60 kg × 8 · 8 · 8', 'lun 12 oct50 kg × 8 · 8 · 8']);
  await page.getByRole('button', { name: 'Mes' }).click();
  await expect(page.getByRole('list', { name: 'Evolución' }).getByRole('listitem')).toHaveCount(6);
  await expect(page.locator('.stat-value')).toHaveText('60 kg');
  await expect(page.locator('.stat .kicker')).toHaveText('Última vez · lun 19 oct');
  await page.getByRole('button', { name: 'Volumen', exact: true }).click();
  await expect(page.locator('.stat-value')).toHaveText('1.440 kg');
  await expect(page.locator('.progress-change')).toHaveText('▲ 240 kgque la vez anterior');
  await expect(page.locator('.stat .badge')).toHaveCount(0);
});

test('progreso sigue en el último ejercicio mirado al cambiar de pestaña y al recargar', async ({ page }) => {
  const select = page.getByRole('combobox', { name: 'Ejercicio' });
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await select.selectOption({ label: 'Press de banca' });
  await page.getByRole('button', { name: 'Hoy', exact: true }).click();
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(select).toHaveValue('day1:bench');
  await page.reload();
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(select).toHaveValue('day1:bench');
  await expect(select.locator('option:checked')).toHaveText('Press de banca');
});

test('progress opens on top weight and on the last exercise viewed, in English', async ({ page }) => {
  await seed(page, './app/en/', { 'reps-unit': 'kg' });
  const select = page.getByRole('combobox', { name: 'Exercise' });
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Top weight', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.stat .kicker')).toHaveText('Last time · Mon, Oct 19');
  await expect(page.locator('.stat-value')).toHaveText('60 kg');
  await expect(page.locator('.stat .badge')).toHaveText('Record');
  await expect(page.locator('.progress-change')).toHaveText('▲ 10 kgvs last time');
  await select.selectOption({ label: 'Bench press' });
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(select).toHaveValue('day1:bench');
  await page.reload();
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(select).toHaveValue('day1:bench');
});

test('progress shows the last workout in pounds', async ({ page }) => {
  await seed(page, './app/en/', { 'reps-unit': 'lb' });
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(page.locator('.stat-value')).toHaveText('132.5 lb');
  await expect(page.locator('.progress-change')).toHaveText('▲ 22.5 lbvs last time');
});

test('progreso desde el entreno sin perderlo', async ({ page }) => {
  await page.getByRole('button', { name: /^Día 1/ }).click();
  await page.getByRole('button', { name: 'Empezar entreno' }).click();
  const weight = page.getByRole('textbox', { name: 'Sentadilla, serie 1, peso en kilos' });
  await weight.fill('40');
  await page.getByRole('button', { name: 'Notas y progreso de Sentadilla' }).click();
  await page.getByRole('button', { name: 'Ver progreso' }).click();
  const dialog = page.getByRole('dialog', { name: 'Sentadilla' });
  await expect(dialog.locator('.stat-value')).toHaveText('60 kg');
  await dialog.getByRole('button', { name: 'Cerrar' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(weight).toHaveValue('40');
  await expect(page.getByRole('timer', { name: 'Descanso' })).toBeVisible();
});

test('los selectores se pulsan bien con el dedo', async ({ page }) => {
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  for (const name of ['Semana', 'Mes', 'Volumen', 'Peso máx.']) {
    const box = await page.getByRole('button', { name, exact: true }).boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
  }
});
