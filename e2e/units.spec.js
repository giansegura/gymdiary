import { expect, test } from './test.js';
import { chooseFullBody } from './screens.js';

const weight = (page) => page.getByRole('textbox', { name: 'Squat, set 1, weight in pounds' });

const storedSessions = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('reps-sessions')));

test('en inglés pregunta la unidad, entrena en lb y guarda en lb', async ({ page }) => {
  await page.goto('./app/en/');
  const question = page.getByRole('dialog', { name: 'Do you lift in kilograms or pounds?' });
  await expect(question).toContainText('You can change it anytime in Plans.');
  await page.keyboard.press('Escape');
  await expect(question).toBeVisible();
  await page.getByRole('button', { name: 'Pounds (lb)' }).click();
  await expect(question).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem('reps-unit'))).toBe('lb');
  await chooseFullBody(page, 'en');
  await page.getByRole('button', { name: 'Start workout' }).click();
  await expect(page.locator('.sets-head').first()).toContainText('lb');
  await weight(page).fill('140');
  await page.getByRole('spinbutton', { name: /^Squat, set 1, reps/ }).fill('8');
  await page.getByRole('button', { name: 'Mark set 1 of Squat' }).click();
  await page.getByRole('button', { name: 'Finish', exact: true }).click();
  await page.getByRole('button', { name: /^Save workout/ }).click();
  const [session] = await storedSessions(page);
  expect(session.exercises.squat['1']).toMatchObject({ weight: '140', reps: '8', done: true });
  expect(session).toMatchObject({ unit: 'lb', names: { squat: 'Squat' } });
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(page.locator('.recent-row').first()).toContainText('140 lb × 8');
  await page.getByRole('button', { name: 'Plans', exact: true }).click();
  await page.getByRole('group', { name: 'Weight units' }).getByRole('button', { name: 'kg' }).click();
  await page.getByRole('button', { name: 'Progress', exact: true }).click();
  await expect(page.locator('.recent-row').first()).toContainText('63.5 kg × 8');
  expect(await storedSessions(page)).toEqual([session]);
});

test('en español no pregunta la unidad y usa kg', async ({ page }) => {
  await page.goto('./app/es/');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await chooseFullBody(page, 'es');
  await page.getByRole('button', { name: 'Empezar entreno' }).click();
  await expect(page.locator('.sets-head').first()).toContainText('kg');
  expect(await page.evaluate(() => localStorage.getItem('reps-unit'))).toBeNull();
});
