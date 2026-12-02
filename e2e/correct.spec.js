import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './test.js';

const fixturePath = (name) => path.join(import.meta.dirname, 'fixtures', name);

const fixture = (name) => JSON.parse(fs.readFileSync(fixturePath(name), 'utf8'));

const NOW = new Date('2026-11-26T10:00:00.000Z');

const done = (weight, reps = '8') => ({ weight, reps, done: true });

const workout = (date, exercises) => ({
  planId: 'plan1',
  dayId: 'day1',
  date: `${date}T10:00:00.000Z`,
  exercises,
  notes: { squat: `Nota del ${date}` },
  unit: 'kg',
  names: { squat: 'Sentadilla', bench: 'Press de banca' },
});

const history = [
  workout('2026-11-09', { squat: { 1: done('60'), 2: done('60') }, bench: { 1: done('40', '10') } }),
  workout('2026-11-16', { squat: { 1: done('62,5'), 2: done('62,5'), 3: done('62,5') } }),
  workout('2026-11-23', { squat: { 1: done('65'), 2: done('65'), 3: done('65') }, bench: { 1: done('42.5', '10') } }),
];

const text = (session) => JSON.stringify(session);

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('reps-sessions')).map(s => JSON.stringify(s)));

const open = async (page, data, lang = 'es') => {
  await page.clock.setFixedTime(NOW);
  await page.goto(`./app/${lang}/`);
  await expect(page.locator('.tabbar, [role=dialog]').first()).toBeVisible();
  await page.evaluate((entries) => {
    localStorage.clear();
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
  }, data);
  await page.reload();
};

const storedData = (sessions, extra = {}) => ({ 'reps-version': '3', 'reps-sessions': JSON.stringify(sessions), ...extra });

const openProgress = (page, name = 'Progreso') => page.getByRole('button', { name, exact: true }).click();

const rows = (page) => page.locator('button.recent-row');

const sheet = (page) => page.getByRole('dialog');

const reps = (page, set) => sheet(page).getByRole('spinbutton', { name: new RegExp(`, serie ${set}, repeticiones`) });

const check = (page, set) => sheet(page).getByRole('button', { name: new RegExp(`^Marcar serie ${set} de `) });

const logCurrentSet = async (page) => {
  const fields = page.locator('.set-row.active input');
  await fields.first().fill('60');
  await fields.last().fill('8');
  await page.locator('[aria-current="step"]').click();
};

const deleteWorkout = async (page, link = /^Borrar todo el entreno/, confirm = 'Borrar entreno') => {
  await sheet(page).getByRole('button', { name: link }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: confirm }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
};

test('corrige, quita una serie y borra un entreno sin tocar los demás', async ({ page }) => {
  await open(page, storedData(history));
  await openProgress(page);
  await page.getByRole('button', { name: 'Volumen', exact: true }).click();
  await expect(page.getByText('Toca una para corregirla.')).toBeVisible();
  await expect(rows(page)).toHaveText([/^lun 23 nov65 kg/, /^lun 16 nov/, /^lun 9 nov60 kg × 8 · 8/]);
  await expect(page.locator('.stat-value')).toHaveText('1.560 kg');
  await rows(page).first().click();
  await expect(sheet(page).locator('.kicker')).toHaveText('lun 23 nov · Día 1');
  await reps(page, 1).fill('5');
  await check(page, 3).click();
  await sheet(page).getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Entreno corregido')).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  await expect(rows(page).first()).toBeFocused();
  const edited = {
    ...history[2],
    exercises: { ...history[2].exercises, squat: { 1: done('65', '5'), 2: done('65'), 3: { weight: '', reps: '', done: false } } },
  };
  expect(await stored(page)).toEqual([text(history[0]), text(history[1]), text(edited)]);
  await page.reload();
  await openProgress(page);
  await page.getByRole('button', { name: 'Volumen', exact: true }).click();
  await expect(rows(page).first()).toHaveText('lun 23 nov65 kg × 5 · 8');
  await expect(page.locator('.stat-value')).toHaveText('845 kg');
  await rows(page).nth(1).click();
  await sheet(page).getByRole('button', { name: 'Borrar todo el entreno (1 ejercicio, 3 series)' }).click();
  const confirm = page.getByRole('alertdialog', { name: '¿Borrar todo el entreno?' });
  await expect(confirm).toContainText('Se borrará el entreno del lun 16 nov (Día 1), con 1 ejercicio y 3 series. No se puede deshacer.');
  await expect(confirm.getByRole('button', { name: 'Cancelar' })).toBeFocused();
  expect(await stored(page)).toEqual([text(history[0]), text(history[1]), text(edited)]);
  await confirm.getByRole('button', { name: 'Borrar entreno' }).click();
  await expect(page.getByText('Entreno borrado')).toBeVisible();
  expect(await stored(page)).toEqual([text(history[0]), text(edited)]);
  await page.reload();
  await openProgress(page);
  await expect(rows(page)).toHaveText([/^lun 23 nov/, /^lun 9 nov/]);
  await expect(page.getByRole('list', { name: 'Evolución' })).toContainText('Semana del 16 nov: sin entrenos');
});

test('cerrar con ✕, Escape o tocando fuera no escribe nada', async ({ page }) => {
  await open(page, storedData(history));
  await openProgress(page);
  const before = await stored(page);
  const closers = [
    () => sheet(page).getByRole('button', { name: 'Cerrar' }).click(),
    () => page.keyboard.press('Escape'),
    () => page.mouse.click(10, 10),
  ];
  for (const close of closers) {
    await rows(page).first().click();
    await reps(page, 1).fill('2');
    await check(page, 2).click();
    await close();
    await expect(sheet(page)).toHaveCount(0);
    expect(await stored(page)).toEqual(before);
  }
});

test('en inglés y en lb corrige un entreno guardado en kg', async ({ page }) => {
  await open(page, storedData(history, { 'reps-unit': 'lb' }), 'en');
  await openProgress(page, 'Progress');
  await expect(page.getByText('Tap one to correct it.')).toBeVisible();
  await rows(page).first().click();
  const weight = (set) => sheet(page).getByRole('textbox', { name: new RegExp(`set ${set}, weight in pounds$`) });
  await expect(weight(2)).toHaveValue('142.5');
  await weight(2).fill('145');
  await weight(1).fill('140');
  await weight(1).fill('142.5');
  await sheet(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Workout updated')).toBeVisible();
  const edited = {
    ...history[2],
    exercises: { ...history[2].exercises, squat: { 1: done('65'), 2: done('65.77089365'), 3: done('65') } },
  };
  expect(await stored(page)).toEqual([text(history[0]), text(history[1]), text(edited)]);
  await page.reload();
  await openProgress(page, 'Progress');
  await expect(rows(page).first()).toContainText('145 lb × 8');
  await rows(page).last().click();
  await sheet(page).getByRole('button', { name: 'Delete the whole workout (2 exercises, 3 sets)' }).click();
  const confirm = page.getByRole('alertdialog', { name: 'Delete the whole workout?' });
  await expect(confirm).toContainText('The workout from Mon, Nov 9 (Day 1) will be deleted, with 2 exercises and 3 sets.');
  await confirm.getByRole('button', { name: 'Delete workout' }).click();
  await expect(page.getByText('Workout deleted')).toBeVisible();
  expect(await stored(page)).toEqual([text(history[1]), text(edited)]);
});

const withoutWip = (data) => Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'reps-wip'));

test('corrige y borra entrenos que vienen de la versión 2', async ({ page }) => {
  await open(page, withoutWip(fixture('storage-v2.json')));
  await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
  const migrated = JSON.parse(fixture('storage-v2-migrated.json')['reps-sessions']);
  expect(await stored(page)).toEqual(migrated.map(text));
  await openProgress(page);
  await rows(page).first().click();
  await reps(page, 1).fill('10');
  await sheet(page).getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Entreno corregido')).toBeVisible();
  const edited = structuredClone(migrated[1]);
  edited.exercises.press[1].reps = '10';
  expect(await stored(page)).toEqual([text(migrated[0]), text(edited)]);
  await rows(page).last().click();
  await deleteWorkout(page);
  expect(await stored(page)).toEqual([text(edited)]);
  await page.reload();
  await openProgress(page);
  await expect(rows(page)).toHaveText([/47,5 kg × 10/]);
});

test('corrige y borra entrenos de la versión 2 de quien usaba lb', async ({ page }) => {
  await open(page, withoutWip(fixture('storage-v2-lb.json')), 'en');
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible();
  const migrated = JSON.parse(fixture('storage-v2-lb-migrated.json')['reps-sessions']);
  expect(await stored(page)).toEqual(migrated.map(text));
  await openProgress(page, 'Progress');
  await rows(page).nth(1).click();
  await sheet(page).getByRole('textbox', { name: /set 2, weight in pounds$/ }).fill('150');
  await sheet(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Workout updated')).toBeVisible();
  const edited = structuredClone(migrated[1]);
  edited.exercises.squat[2].weight = '68.0388555';
  expect(await stored(page)).toEqual([text(migrated[0]), text(edited), text(migrated[2])]);
  await rows(page).last().click();
  await deleteWorkout(page, /^Delete the whole workout/, 'Delete workout');
  expect(await stored(page)).toEqual([text(edited), text(migrated[2])]);
});

test('una copia importada se corrige, se exporta y vuelve igual', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('./app/en/');
  const importFile = async (file) => {
    await page.getByRole('button', { name: 'Pounds (lb)' }).click();
    await page.getByRole('button', { name: 'Plans', exact: true }).click();
    await page.locator('input[type=file]').setInputFiles(file);
    await page.getByRole('button', { name: 'Replace' }).click();
    await expect(page.getByText('Data imported')).toBeVisible();
  };
  await importFile(fixturePath('backup-v2.json'));
  const imported = await stored(page);
  await openProgress(page, 'Progress');
  await rows(page).first().click();
  await sheet(page).getByRole('spinbutton', { name: /set 1, reps/ }).fill('7');
  await sheet(page).getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Workout updated')).toBeVisible();
  const corrected = await stored(page);
  expect(corrected.slice(0, 2)).toEqual(imported.slice(0, 2));
  const expected = JSON.parse(imported[2]);
  expected.exercises.squat[1].reps = '7';
  expect(corrected[2]).toBe(text(expected));
  await page.getByRole('button', { name: 'Plans', exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export backup' }).click();
  const file = fs.readFileSync(await (await downloadPromise).path());
  expect(JSON.parse(file.toString()).sessions.map(text)).toEqual(corrected);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await importFile({ name: 'reps.json', mimeType: 'application/json', buffer: file });
  expect(await stored(page)).toEqual(corrected);
});

test('con dos ventanas por turnos no se pierde lo que guarda la otra', async ({ page, context }) => {
  await open(page, storedData(history));
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('./app/es/');
  await other.getByRole('button', { name: 'Usar aquí' }).click();
  await other.getByRole('button', { name: 'Empezar entreno' }).click();
  await logCurrentSet(other);
  await other.getByRole('button', { name: 'Terminar', exact: true }).click();
  await other.getByRole('button', { name: /^Guardar entreno/ }).click();
  await expect(other.getByText('Entreno guardado')).toBeVisible();
  const withNew = await stored(other);
  expect(withNew).toHaveLength(4);
  await page.getByRole('button', { name: 'Usar aquí' }).click();
  await openProgress(page);
  await expect(rows(page)).toHaveCount(3);
  await rows(page).last().click();
  await deleteWorkout(page);
  await expect(page.getByText('Entreno borrado')).toBeVisible();
  expect(await stored(page)).toEqual(withNew.slice(1));
  await rows(page).filter({ hasText: 'lun 23 nov' }).click();
  await reps(page, 1).fill('2');
  await expect(sheet(page)).toBeVisible();
  await other.getByRole('button', { name: 'Usar aquí' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'gymdiary está abierta en otra ventana' })).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  expect(await stored(page)).toEqual(withNew.slice(1));
  await openProgress(other);
  await other.getByRole('combobox', { name: 'Ejercicio' }).selectOption('day1:squat');
  await rows(other).filter({ hasText: 'lun 23 nov' }).click();
  await reps(other, 1).fill('3');
  await sheet(other).getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(other.getByText('Entreno corregido')).toBeVisible();
  const latest = await stored(other);
  expect(latest).toHaveLength(3);
  expect(JSON.parse(latest[1]).exercises.squat[1].reps).toBe('3');
  await page.getByRole('button', { name: 'Usar aquí' }).click();
  await openProgress(page);
  await rows(page).filter({ hasText: 'lun 23 nov' }).click();
  await expect(reps(page, 1)).toHaveValue('3');
  expect(await stored(page)).toEqual(latest);
});

test('la lista enseña los 10 últimos entrenos', async ({ page }) => {
  const many = Array.from({ length: 12 }, (_, i) => workout(`2026-11-${String(i + 1).padStart(2, '0')}`, { squat: { 1: done('60') } }));
  await open(page, storedData(many));
  await openProgress(page);
  await expect(rows(page)).toHaveCount(10);
  await expect(rows(page).first()).toContainText('12 nov');
  await expect(rows(page).last()).toContainText('3 nov');
});

test('en un móvil estrecho los controles se pulsan bien y nada desborda', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const long = {
    ...history[2],
    exercises: {
      pullup: { 1: done('PC', '12'), 2: done('102.5', '10'), 3: done('137.5', '8'), 4: { weight: '', reps: '', done: false } },
    },
  };
  await open(page, storedData([history[0], long]));
  await openProgress(page);
  await page.getByRole('combobox', { name: 'Ejercicio' }).selectOption('day1:pullup');
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBe(0);
  expect((await rows(page).first().boundingBox()).height).toBeGreaterThanOrEqual(48);
  await rows(page).first().click();
  await expect(sheet(page)).toBeVisible();
  const controls = sheet(page).locator('button, input');
  expect(await controls.count()).toBeGreaterThan(10);
  for (const control of await controls.all()) {
    const box = await control.boundingBox();
    const name = (await control.getAttribute('aria-label')) ?? (await control.textContent());
    expect(Math.min(box.width, box.height), name).toBeGreaterThanOrEqual(44);
  }
  expect(await overflow()).toBe(0);
  expect(await sheet(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});

const clippedFigures = (page) => sheet(page).locator('input').evaluateAll(async (inputs) => {
  await document.fonts.ready;
  return inputs.filter((input) => {
    const style = getComputedStyle(input);
    const probe = document.createElement('span');
    ['fontFamily', 'fontSize', 'fontWeight', 'fontVariantNumeric', 'letterSpacing'].forEach((name) => { probe.style[name] = style[name]; });
    probe.style.position = 'absolute';
    probe.style.whiteSpace = 'pre';
    probe.textContent = input.value;
    document.body.append(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width > input.clientWidth;
  }).map((input) => input.value);
});

for (const width of [320, 340, 360, 365, 375, 384, 390, 393, 412, 1440]) {
  test(`a ${width} px los pesos se leen enteros con y sin peso corporal`, async ({ page }) => {
    await page.setViewportSize({ width, height: 780 });
    const sets = (...weights) => Object.fromEntries(weights.map((weight, i) => [i + 1, done(weight, '100')]));
    const session = {
      ...history[2],
      exercises: { pullup: sets('22.5', '47.5', '102.5', '227.5', '1002.5', 'PC'), squat: sets('22.5', '227.5', '1002.5') },
    };
    await open(page, storedData([session]));
    await openProgress(page);
    for (const [exercise, withBodyWeight] of [['day1:pullup', 5], ['day1:squat', 0]]) {
      await page.getByRole('combobox', { name: 'Ejercicio' }).selectOption(exercise);
      await rows(page).click();
      await expect(sheet(page).locator('.pc-btn')).toHaveCount(withBodyWeight);
      expect(await clippedFigures(page)).toEqual([]);
      for (const button of await sheet(page).locator('.pc-btn, .set-check').all()) {
        const box = await button.boundingBox();
        expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
      }
      expect(await sheet(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
      await page.keyboard.press('Escape');
      await expect(sheet(page)).toHaveCount(0);
    }
  });
}

test('con el teclado el foco no se pierde al borrar ni al cambiar el peso corporal', async ({ page }) => {
  const pullups = (date) => workout(date, { pullup: { 1: done('PC') } });
  await open(page, storedData([pullups('2026-11-09'), pullups('2026-11-16'), pullups('2026-11-23')]));
  await openProgress(page);
  await page.getByRole('combobox', { name: 'Ejercicio' }).selectOption('day1:pullup');
  await rows(page).nth(1).press('Enter');
  const toggle = sheet(page).getByRole('button', { name: /^PC: usar peso corporal en la serie 1 de / });
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(toggle).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(toggle).toBeFocused();
  await sheet(page).getByRole('button', { name: /^Borrar todo el entreno/ }).press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(rows(page)).toHaveCount(2);
  await expect(rows(page).nth(1)).toBeFocused();
  await page.keyboard.press('Enter');
  await sheet(page).getByRole('button', { name: /^Borrar todo el entreno/ }).press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(rows(page).first()).toBeFocused();
  await page.keyboard.press('Enter');
  await check(page, 1).press('Enter');
  await sheet(page).getByRole('button', { name: 'Guardar cambios' }).press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('combobox', { name: 'Ejercicio' })).toBeFocused();
});

const overlaps = async (page, locators) => {
  const toast = page.locator('.toast.show');
  await expect(toast).toBeVisible();
  const above = await toast.boundingBox();
  for (const locator of locators) {
    const box = await locator.boundingBox();
    const apart = above.y + above.height <= box.y || box.y + box.height <= above.y;
    expect(apart, `${await toast.textContent()} sobre ${await locator.textContent()}`).toBe(true);
  }
};

const FAILURES = [
  {
    lang: 'es',
    progress: 'Progreso',
    failed: 'No se pudo guardar el cambio',
    changed: 'Este entreno ha cambiado en otra ventana',
    save: 'Guardar cambios',
    link: /^Borrar todo el entreno/,
    confirm: 'Borrar entreno',
    cancel: 'Cancelar',
    updated: 'Entreno corregido',
  },
  {
    lang: 'en',
    progress: 'Progress',
    failed: 'Could not save the change',
    changed: 'This workout changed in another window',
    save: 'Save changes',
    link: /^Delete the whole workout/,
    confirm: 'Delete workout',
    cancel: 'Cancel',
    updated: 'Workout updated',
  },
];

const breakWrites = (page) => page.evaluate(() => {
  Storage.prototype.setItem = () => { throw new DOMException('', 'QuotaExceededError'); };
});

const changeElsewhere = (page) => page.evaluate(() => localStorage.setItem('reps-sessions', '[]'));

for (const t of FAILURES) {
  for (const [width, height] of [[320, 640], [390, 844], [390, 480], [1440, 900]]) {
    for (const [reason, fail] of [['failed', breakWrites], ['changed', changeElsewhere]]) {
      test(`el aviso de error (${t.lang}, ${reason}) no tapa los botones de la hoja a ${width} x ${height}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await open(page, storedData(history, { 'reps-unit': 'kg' }), t.lang);
        await openProgress(page, t.progress);
        await rows(page).first().click();
        await sheet(page).getByRole('spinbutton').nth(0).fill('3');
        await fail(page);
        const save = sheet(page).getByRole('button', { name: t.save });
        const link = sheet(page).getByRole('button', { name: t.link });
        await link.scrollIntoViewIfNeeded();
        await save.click();
        await expect(page.getByText(t[reason])).toBeVisible();
        await overlaps(page, [save, link]);
        await link.click();
        const confirmation = page.getByRole('alertdialog');
        const confirm = confirmation.getByRole('button', { name: t.confirm });
        await confirm.click();
        await expect(page.getByText(t[reason])).toBeVisible();
        await overlaps(page, [confirm, confirmation.getByRole('button', { name: t.cancel, exact: true })]);
      });
    }
  }

  test(`sin hoja abierta el aviso sigue abajo (${t.lang})`, async ({ page }) => {
    await open(page, storedData(history, { 'reps-unit': 'kg' }), t.lang);
    await openProgress(page, t.progress);
    await rows(page).first().click();
    await sheet(page).getByRole('spinbutton').nth(0).fill('3');
    await sheet(page).getByRole('button', { name: t.save }).click();
    await expect(page.getByText(t.updated)).toBeVisible();
    await expect(sheet(page)).toHaveCount(0);
    expect((await page.locator('.toast.show').boundingBox()).y).toBeGreaterThan(page.viewportSize().height / 2);
  });
}

const LANGS = [
  {
    lang: 'es',
    unit: 'kg',
    progress: 'Progreso',
    today: 'Hoy',
    noReps: 'Aún no hay series con repeticiones de este ejercicio',
    noData: 'Aún no hay entrenos guardados de este ejercicio',
    evolution: 'Evolución',
    weight: /serie 1, peso en/,
    reps: (set) => new RegExp(`serie ${set}, repeticiones`),
    saveChanges: 'Guardar cambios',
    updated: 'Entreno corregido',
    remove: /^Borrar todo el entreno/,
    confirm: 'Borrar entreno',
    deleted: 'Entreno borrado',
    useHere: 'Usar aquí',
    repeat: 'Repetir este día',
    start: 'Empezar entreno',
    finish: 'Terminar',
    save: /^Guardar entreno/,
    saved: 'Entreno guardado',
    typed: '60',
    kept: '60',
  },
  {
    lang: 'en',
    unit: 'lb',
    progress: 'Progress',
    today: 'Today',
    noReps: 'No sets with reps for this exercise yet',
    noData: 'No saved workouts for this exercise yet',
    evolution: 'Trend',
    weight: /set 1, weight in/,
    reps: (set) => new RegExp(`set ${set}, reps`),
    saveChanges: 'Save changes',
    updated: 'Workout updated',
    remove: /^Delete the whole workout/,
    confirm: 'Delete workout',
    deleted: 'Workout deleted',
    useHere: 'Use here',
    repeat: 'Repeat this day',
    start: 'Start workout',
    finish: 'Finish',
    save: /^Save workout/,
    saved: 'Workout saved',
    typed: '140',
    kept: '63.5029318',
  },
];

for (const t of LANGS) {
  test.describe(`${t.lang} y ${t.unit}`, () => {
    const empty = { weight: '', reps: '', done: true };
    const unfilled = workout('2026-11-23', { squat: { 1: empty, 2: empty } });

    const openUnfilled = async (page) => {
      await open(page, storedData([unfilled], { 'reps-unit': t.unit }), t.lang);
      await openProgress(page, t.progress);
      await expect(page.getByText(t.noReps)).toBeVisible();
      await expect(page.getByRole('list', { name: t.evolution })).toHaveCount(0);
      await expect(rows(page)).toHaveCount(1);
      await rows(page).click();
    };

    test('un entreno marcado sin datos se puede rellenar', async ({ page }) => {
      await openUnfilled(page);
      await sheet(page).getByRole('textbox', { name: t.weight }).fill(t.typed);
      await sheet(page).getByRole('spinbutton', { name: t.reps(1) }).fill('8');
      await sheet(page).getByRole('button', { name: t.saveChanges }).click();
      await expect(page.getByText(t.updated)).toBeVisible();
      await expect(page.getByRole('list', { name: t.evolution })).toBeVisible();
      await expect(page.getByText(t.noReps)).toHaveCount(0);
      const filled = { ...unfilled, exercises: { squat: { 1: { weight: t.kept, reps: '8', done: true }, 2: empty } } };
      expect(await stored(page)).toEqual([text(filled)]);
    });

    test('un entreno marcado sin datos se puede borrar', async ({ page }) => {
      await openUnfilled(page);
      await deleteWorkout(page, t.remove, t.confirm);
      await expect(page.getByText(t.deleted)).toBeVisible();
      await expect(page.getByText(t.noData)).toBeVisible();
      await expect(rows(page)).toHaveCount(0);
      expect(await stored(page)).toEqual([]);
    });

    test('quitar todas las repeticiones deja el entreno a mano', async ({ page }) => {
      await open(page, storedData([history[1]], { 'reps-unit': t.unit }), t.lang);
      await openProgress(page, t.progress);
      await rows(page).click();
      for (const set of [1, 2, 3]) await sheet(page).getByRole('spinbutton', { name: t.reps(set) }).fill('');
      await sheet(page).getByRole('button', { name: t.saveChanges }).click();
      await expect(page.getByText(t.updated)).toBeVisible();
      await expect(page.getByText(t.noReps)).toBeVisible();
      await page.reload();
      await openProgress(page, t.progress);
      await rows(page).click();
      await expect(sheet(page).getByRole('spinbutton', { name: t.reps(1) })).toHaveValue('');
    });

    test('al pasarse la vez entre ventanas no se deshace lo hecho en la otra', async ({ page, context }) => {
      await open(page, storedData(history, { 'reps-unit': t.unit }), t.lang);
      const other = await context.newPage();
      await other.clock.setFixedTime(NOW);
      await other.goto(`./app/${t.lang}/`);
      await other.getByRole('button', { name: t.useHere }).click();
      await other.getByRole('button', { name: t.start }).click();
      await logCurrentSet(other);
      await other.getByRole('button', { name: t.finish, exact: true }).click();
      await other.getByRole('button', { name: t.save }).click();
      await expect(other.getByText(t.saved)).toBeVisible();
      expect(await stored(other)).toHaveLength(4);
      await page.getByRole('button', { name: t.useHere }).click();
      await openProgress(page, t.progress);
      await expect(rows(page)).toHaveCount(3);
      await rows(page).first().click();
      await sheet(page).getByRole('spinbutton', { name: t.reps(1) }).fill('4');
      await sheet(page).getByRole('button', { name: t.saveChanges }).click();
      await expect(page.getByText(t.updated)).toBeVisible();
      await rows(page).last().click();
      await deleteWorkout(page, t.remove, t.confirm);
      await expect(page.getByText(t.deleted)).toBeVisible();
      const first = await stored(page);
      expect(first).toHaveLength(3);
      expect(first[0]).toBe(text(history[1]));
      expect(JSON.parse(first[1]).exercises.squat[1].reps).toBe('4');
      expect(JSON.parse(first[2]).date).toBe(NOW.toISOString());
      await other.getByRole('button', { name: t.useHere }).click();
      await other.getByRole('button', { name: t.progress, exact: true }).click();
      await expect(rows(other)).toHaveCount(2);
      await other.getByRole('button', { name: t.today, exact: true }).click();
      await other.clock.setFixedTime(new Date(NOW.getTime() + 300_000));
      await other.getByRole('button', { name: t.repeat }).click();
      await logCurrentSet(other);
      await other.getByRole('button', { name: t.finish, exact: true }).click();
      await other.getByRole('button', { name: t.save }).click();
      await expect(other.getByText(t.saved)).toBeVisible();
      const both = await stored(other);
      expect(both).toHaveLength(4);
      expect(both.slice(0, 3)).toEqual(first);
      expect(JSON.parse(both[3]).date).toBe(new Date(NOW.getTime() + 300_000).toISOString());
      await other.reload();
      await other.getByRole('button', { name: t.progress, exact: true }).click();
      const shown = await rows(other).allInnerTexts();
      await page.getByRole('button', { name: t.useHere }).click();
      await openProgress(page, t.progress);
      await expect(rows(page).first()).toBeVisible();
      expect(await rows(page).allInnerTexts()).toEqual(shown);
      expect(await stored(page)).toEqual(both);
    });
  });
}
