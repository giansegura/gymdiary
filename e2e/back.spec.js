import { expect, test } from './test.js';
import { pageUrl } from './target.js';

const TEXTS = {
  es: {
    progress: 'Progreso',
    plans: 'Planes',
    today: 'Hoy',
    start: 'Empezar entreno',
    editPlan: 'Editar Full Body',
    day: /^Día 1/,
    exercise: /^1 Sentadilla /,
    planTitle: 'Editar plan',
    dayTitle: 'Editar día',
    exerciseTitle: 'Editar ejercicio',
    removeDay: 'Borrar este día',
    review: 'Revisar cambios',
    menu: 'Más opciones de Full Body',
    exit: 'Salir sin guardar',
    exitTitle: '¿Salir sin guardar?',
    keep: 'Seguir entrenando',
    finish: 'Terminar',
    save: /^Guardar entreno/,
    unfinished: 'Tienes un entreno sin terminar',
    resume: 'Retomar',
    discard: 'Descartar',
    discardTitle: '¿Descartar el entreno?',
    sets: 'Marcar serie 1 de Sentadilla',
    weight: 'Sentadilla, serie 1, peso en kilos',
    removeWorkout: /^Borrar todo el entreno/,
    removeTitle: '¿Borrar todo el entreno?',
    reps: /serie 1, repeticiones/,
    unitButton: null,
    allWorkouts: /^Todos los entrenos \(/,
    allTitle: 'Todos los entrenos',
    useFullBody: 'Usar esta rutina: Full Body',
    routinesTitle: '¿Cuántos días entrenas?',
    viewRoutine: 'Ver Torso-Pierna',
    routine: 'Torso-Pierna',
    routines: 'Rutinas',
    newPlan: 'Nuevo plan',
    createOwn: 'Crear la mía',
  },
  en: {
    progress: 'Progress',
    plans: 'Plans',
    today: 'Today',
    start: 'Start workout',
    editPlan: 'Edit Full Body',
    day: /^Day 1/,
    exercise: /^1 Squat /,
    planTitle: 'Edit plan',
    dayTitle: 'Edit day',
    exerciseTitle: 'Edit exercise',
    removeDay: 'Delete this day',
    review: 'Review changes',
    menu: 'More options for Full Body',
    exit: 'Leave without saving',
    exitTitle: 'Leave without saving?',
    keep: 'Keep training',
    finish: 'Finish',
    save: /^Save workout/,
    unfinished: 'You have an unfinished workout',
    resume: 'Resume',
    discard: 'Discard',
    discardTitle: 'Discard the workout?',
    sets: 'Mark set 1 of Squat',
    weight: 'Squat, set 1, weight in kilograms',
    removeWorkout: /^Delete the whole workout/,
    removeTitle: 'Delete the whole workout?',
    reps: /set 1, reps/,
    unitButton: 'Kilograms (kg)',
    allWorkouts: /^All workouts \(/,
    allTitle: 'All workouts',
    useFullBody: 'Use this routine: Full Body',
    routinesTitle: 'How many days do you train?',
    viewRoutine: 'View Upper/Lower',
    routine: 'Upper/Lower',
    routines: 'Routines',
    newPlan: 'New plan',
    createOwn: 'Create my own',
  },
};

const SESSION = {
  planId: 'plan1',
  dayId: 'day1',
  date: '2026-11-23T10:00:00.000Z',
  exercises: { squat: { 1: { weight: '60', reps: '8', done: true } } },
  notes: {},
  unit: 'kg',
};

const guard = (page) => page.evaluate(() => history.state?.guard ?? null);

const onGuard = (page) => expect.poll(() => guard(page)).toBe('reps-back');

const onBase = (page) => expect.poll(() => guard(page)).toBeNull();

for (const [lang, t] of Object.entries(TEXTS)) {
  test.describe(`botón Atrás (${lang})`, () => {
    const heading = (page, name) => page.getByRole('heading', { level: 1, name, exact: true });
    const tab = (page, name) => page.getByRole('button', { name, exact: true }).click();
    const question = (page, name) => page.getByRole('alertdialog', { name });

    test.beforeEach(async ({ page }) => {
      await page.goto(`./${lang}/`);
      await page.goto(`./app/${lang}/`);
      if (t.unitButton) await page.getByRole('button', { name: t.unitButton }).click();
      await page.getByRole('button', { name: t.useFullBody }).click();
      await expect(page.getByRole('button', { name: t.start })).toBeVisible();
    });

    const startWorkout = async (page) => {
      await page.getByRole('button', { name: t.start }).click();
      await expect(page.getByRole('button', { name: t.sets })).toBeVisible();
      await onGuard(page);
    };

    const back = (page) => page.goBack();

    const logFirstSet = async (page) => {
      await page.getByRole('textbox', { name: t.weight }).fill('60');
      await page.getByRole('spinbutton', { name: t.reps }).fill('8');
      await page.getByRole('button', { name: t.sets }).click();
    };

    test('en Hoy sale de la app', async ({ page }) => {
      await back(page);
      await expect(page).toHaveURL(pageUrl(`${lang}/`));
    });

    test('en Progreso y en Planes vuelve a Hoy y después sale', async ({ page }) => {
      for (const name of [t.progress, t.plans]) {
        await tab(page, name);
        await onGuard(page);
        await back(page);
        await expect(page.getByRole('button', { name: t.start })).toBeVisible();
        await onBase(page);
      }
      await back(page);
      await expect(page).toHaveURL(pageUrl(`${lang}/`));
    });

    test('tras volver a Hoy tocando, Atrás sale a la primera', async ({ page }) => {
      await tab(page, t.plans);
      await onGuard(page);
      await tab(page, t.today);
      await onBase(page);
      await back(page);
      await expect(page).toHaveURL(pageUrl(`${lang}/`));
    });

    test('en una rutina vuelve a la lista y de ahí sale', async ({ page }) => {
      await page.evaluate(() => localStorage.clear());
      await page.reload();
      if (t.unitButton) await page.getByRole('button', { name: t.unitButton }).click();
      await expect(heading(page, t.routinesTitle)).toBeVisible();
      await onBase(page);
      await page.getByRole('button', { name: t.viewRoutine }).click();
      await expect(heading(page, t.routine)).toBeVisible();
      await onGuard(page);
      await back(page);
      await expect(heading(page, t.routinesTitle)).toBeVisible();
      await onBase(page);
      await back(page);
      await expect(page).toHaveURL(pageUrl(`${lang}/`));
    });

    test('en las rutinas abiertas desde Planes vuelve a Planes y en el editor del borrador vuelve a las rutinas', async ({ page }) => {
      await tab(page, t.plans);
      await tab(page, t.newPlan);
      await expect(heading(page, t.routinesTitle)).toBeVisible();
      await onGuard(page);
      await tab(page, t.createOwn);
      await expect(heading(page, t.planTitle)).toBeVisible();
      await onGuard(page);
      await back(page);
      await expect(heading(page, t.routinesTitle)).toBeVisible();
      await onGuard(page);
      await back(page);
      await expect(heading(page, t.plans)).toBeVisible();
      await onGuard(page);
      await back(page);
      await expect(page.getByRole('button', { name: t.start })).toBeVisible();
      await onBase(page);
    });

    test('en el editor de planes sube un nivel cada vez', async ({ page }) => {
      await tab(page, t.plans);
      await page.getByRole('button', { name: t.editPlan }).click();
      await page.getByRole('button', { name: t.day }).click();
      await page.getByRole('button', { name: t.exercise }).click();
      await expect(heading(page, t.exerciseTitle)).toBeVisible();
      await onGuard(page);
      for (const title of [t.dayTitle, t.planTitle, t.plans]) {
        await back(page);
        await expect(heading(page, title)).toBeVisible();
        await onGuard(page);
      }
      await back(page);
      await expect(page.getByRole('button', { name: t.start })).toBeVisible();
      await onBase(page);
    });

    test('en la revisión de un plan importado vuelve al plan sin aplicarlo', async ({ page }) => {
      await tab(page, t.plans);
      await page.getByRole('button', { name: t.editPlan }).click();
      const before = await page.evaluate(() => localStorage.getItem('reps-plans'));
      const file = { app: 'reps', kind: 'plan', version: 3, plan: { id: 'plan1', name: 'Torso', days: [] } };
      await page.locator('input[type=file]').setInputFiles({
        name: 'plan.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(file)),
      });
      await expect(heading(page, t.review)).toBeVisible();
      await back(page);
      await expect(heading(page, t.planTitle)).toBeVisible();
      await expect(page.getByRole('textbox').first()).toHaveValue('Full Body');
      expect(await page.evaluate(() => localStorage.getItem('reps-plans'))).toBe(before);
    });

    test('con una hoja abierta la cierra y se queda en la pantalla', async ({ page }) => {
      await tab(page, t.plans);
      await page.getByRole('button', { name: t.menu }).click();
      await expect(page.getByRole('dialog', { name: 'Full Body' })).toBeVisible();
      await back(page);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(heading(page, t.plans)).toBeVisible();
      await onGuard(page);
      await page.getByRole('button', { name: t.editPlan }).click();
      await page.getByRole('button', { name: t.day }).click();
      await page.getByRole('button', { name: t.removeDay }).click();
      await expect(page.getByRole('alertdialog')).toBeVisible();
      await back(page);
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
      await expect(heading(page, t.dayTitle)).toBeVisible();
    });

    test('en la hoja de corregir cierra sin guardar y la confirmación vuelve a la hoja', async ({ page }) => {
      await page.evaluate((session) => {
        localStorage.setItem('reps-version', '3');
        localStorage.setItem('reps-sessions', JSON.stringify([session]));
      }, SESSION);
      await page.reload();
      await tab(page, t.progress);
      const row = page.locator('button.recent-row');
      await row.click();
      const sheet = page.getByRole('dialog');
      await sheet.getByRole('spinbutton', { name: t.reps }).fill('3');
      await sheet.getByRole('button', { name: t.removeWorkout }).click();
      await expect(question(page, t.removeTitle)).toBeVisible();
      await onGuard(page);
      await back(page);
      await expect(question(page, t.removeTitle)).toHaveCount(0);
      await expect(sheet.getByRole('spinbutton', { name: t.reps })).toHaveValue('3');
      await onGuard(page);
      await back(page);
      await expect(sheet).toHaveCount(0);
      await expect(heading(page, t.progress)).toBeVisible();
      expect(await page.evaluate(() => localStorage.getItem('reps-sessions'))).toBe(JSON.stringify([SESSION]));
      await onGuard(page);
      await back(page);
      await expect(page.getByRole('button', { name: t.start })).toBeVisible();
    });

    test('desde todos los entrenos sube un nivel cada vez hasta Hoy', async ({ page }) => {
      await page.evaluate((session) => {
        localStorage.setItem('reps-version', '3');
        localStorage.setItem('reps-sessions', JSON.stringify([session]));
      }, SESSION);
      await page.reload();
      await tab(page, t.progress);
      const all = page.getByRole('button', { name: t.allWorkouts });
      await all.click();
      await onGuard(page);
      await page.locator('button.workout-row').click();
      const sheet = page.getByRole('dialog');
      await sheet.locator('button.recent-row').click();
      await sheet.getByRole('spinbutton', { name: t.reps }).fill('3');
      await onGuard(page);
      await back(page);
      await expect(sheet.getByRole('spinbutton')).toHaveCount(0);
      await expect(sheet.locator('button.recent-row')).toBeFocused();
      await onGuard(page);
      await sheet.getByRole('button', { name: t.removeWorkout }).click();
      await expect(question(page, t.removeTitle)).toBeVisible();
      await back(page);
      await expect(question(page, t.removeTitle)).toHaveCount(0);
      await expect(sheet.locator('button.recent-row')).toBeVisible();
      await onGuard(page);
      await back(page);
      await expect(sheet).toHaveCount(0);
      await expect(heading(page, t.allTitle)).toBeVisible();
      await expect(page.locator('button.workout-row')).toBeFocused();
      await onGuard(page);
      await back(page);
      await expect(heading(page, t.progress)).toBeVisible();
      await expect(all).toBeFocused();
      await onGuard(page);
      await back(page);
      await expect(page.getByRole('button', { name: t.start })).toBeVisible();
      await onBase(page);
      expect(await page.evaluate(() => localStorage.getItem('reps-sessions'))).toBe(JSON.stringify([SESSION]));
    });

    test('en el entreno pregunta como ✕, una y otra vez, sin salir', async ({ page }) => {
      await startWorkout(page);
      const ask = question(page, t.exitTitle);
      for (let i = 0; i < 3; i++) {
        await back(page);
        await expect(ask).toBeVisible();
        await expect(ask.getByRole('button', { name: t.keep })).toBeFocused();
        await onGuard(page);
        await back(page);
        await expect(ask).toHaveCount(0);
        await onGuard(page);
      }
      await back(page);
      await ask.getByRole('button', { name: t.keep }).click();
      await expect(ask).toHaveCount(0);
      await expect(page.getByRole('button', { name: t.exit })).toBeFocused();
      await back(page);
      await ask.getByRole('button', { name: t.exit }).click();
      await expect(page.getByRole('button', { name: t.start })).toBeVisible();
      await onBase(page);
      await back(page);
      await expect(page).toHaveURL(pageUrl(`${lang}/`));
    });

    test('en una hoja del entreno la cierra', async ({ page }) => {
      await startWorkout(page);
      await page.locator('.nav-position').click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await back(page);
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
      await expect(page.getByRole('button', { name: t.sets })).toBeVisible();
    });

    test('en el resumen vuelve al entreno', async ({ page }) => {
      await startWorkout(page);
      await logFirstSet(page);
      await page.getByRole('button', { name: t.finish, exact: true }).click();
      await expect(page.getByRole('button', { name: t.save })).toBeVisible();
      await back(page);
      await expect(page.getByRole('button', { name: t.sets })).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('alertdialog')).toHaveCount(0);
      await onGuard(page);
      await back(page);
      await expect(question(page, t.exitTitle)).toBeVisible();
    });

    test('tras recargar en el entreno la pregunta del inicio sigue igual y después Atrás pregunta', async ({ page }) => {
      await startWorkout(page);
      await logFirstSet(page);
      await page.reload();
      await expect(question(page, t.unfinished)).toBeVisible();
      await onBase(page);
      await page.getByRole('button', { name: t.discard }).click();
      await expect(question(page, t.discardTitle)).toBeVisible();
      await onGuard(page);
      await back(page);
      await expect(question(page, t.unfinished)).toBeVisible();
      await onBase(page);
      await page.getByRole('button', { name: t.resume }).click();
      await expect(page.getByRole('button', { name: t.sets })).toHaveAttribute('aria-pressed', 'true');
      await onGuard(page);
      await back(page);
      await expect(question(page, t.exitTitle)).toBeVisible();
      await onGuard(page);
    });

    test('en la pregunta del entreno sin terminar sale de la app y el entreno sigue guardado', async ({ page }) => {
      await startWorkout(page);
      await page.reload();
      await expect(question(page, t.unfinished)).toBeVisible();
      await onBase(page);
      const wip = await page.evaluate(() => localStorage.getItem('reps-wip'));
      await back(page);
      await expect(page).toHaveURL(pageUrl(`${lang}/`));
      expect(await page.evaluate(() => localStorage.getItem('reps-wip'))).toBe(wip);
    });
  });
}

test('cerrar una hoja con Atrás no mueve el scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await page.goto('./app/es/');
  await page.getByRole('button', { name: 'Usar esta rutina: Full Body' }).click();
  await page.getByRole('button', { name: 'Planes', exact: true }).click();
  await onGuard(page);
  const more = page.getByRole('button', { name: 'Más opciones de Full Body' });
  await page.evaluate(() => window.scrollTo(0, 120));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(120);
  await more.evaluate((button) => button.click());
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await onGuard(page);
  expect(await page.evaluate(() => window.scrollY)).toBe(120);
});
