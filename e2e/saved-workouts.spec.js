import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './test.js';

const NOW = new Date('2026-11-26T10:00:00.000Z');

const fixture = (name) => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'fixtures', name), 'utf8'));

const withoutWip = (data) => Object.fromEntries(Object.entries(data).filter(([key]) => key !== 'reps-wip'));

const done = (weight, reps = '8') => ({ weight, reps, done: true });

const pending = { weight: '', reps: '', done: false };

const exercise = (id, name) => ({ id, name, sets: 3, reps: '8' });

const day = (id, label, exercises) => ({ id, label, color: '#22c55e', exercises });

const PLANS = {
  activePlanId: 'plan1',
  plans: [
    { id: 'plan1', name: 'Full Body', days: [day('day1', 'Día 1', [exercise('squat', 'Sentadilla')])] },
    {
      id: 'plan2',
      name: 'Torso',
      days: [day('torso', 'Torso A', [exercise('row', 'Remo'), exercise('squat2', 'Sentadilla')])],
    },
  ],
};

const workout = (date, exercises, extra = {}) => ({
  planId: 'plan1',
  dayId: 'day1',
  date: `${date}T10:00:00.000Z`,
  exercises,
  notes: {},
  unit: 'kg',
  ...extra,
});

const HIDDEN = [
  {
    row: /^lun 2 nov · Día 1 Full Body · /,
    session: workout('2026-11-02', { gone: { 1: done('20') } }, { names: { gone: 'Prensa' } }),
    exercise: 'Prensa',
    id: 'gone',
  },
  {
    row: /^mar 3 nov · Torso A Torso · /,
    session: workout('2026-11-03', { row: { 1: done('30') } }, { planId: 'plan2', dayId: 'torso' }),
    exercise: 'Remo',
    id: 'row',
  },
  {
    row: /^mié 4 nov · Día eliminado Plan eliminado · /,
    session: workout('2026-11-04', { far: { 1: done('35') } }, { planId: 'old', dayId: 'x' }),
    exercise: 'Ejercicio eliminado (far)',
    id: 'far',
  },
  {
    row: /^jue 5 nov · Torso A Torso · /,
    session: workout('2026-11-05', { squat2: { 1: done('80') } }, { planId: 'plan2', dayId: 'torso' }),
    exercise: 'Sentadilla',
    id: 'squat2',
  },
  {
    row: /^lun 17 nov · Día 1 Full Body · /,
    session: workout('2025-11-17', { squat: { 1: done('40') } }),
    exercise: 'Sentadilla',
    id: 'squat',
    when: 'lun 17 nov 2025',
  },
  { row: /^vie 6 nov · /, session: workout('2026-11-06', { squat: { 1: pending } }), exercise: 'Sentadilla', id: 'squat' },
  {
    row: /^sáb 7 nov · /,
    session: workout('2026-11-07', { squat: { 1: done('60') }, extra: { 1: pending } }, { names: { extra: 'Zancadas' } }),
    exercise: 'Zancadas',
    id: 'extra',
  },
  { row: /^dom 8 nov · /, session: workout('2026-11-08', {}) },
];

const RECENT = Array.from({ length: 11 }, (_, i) =>
  workout(`2026-10-${String(i + 10).padStart(2, '0')}`, { squat: { 1: done(String(50 + i)) } }));

const ALL = [...HIDDEN.map(({ session }) => session), ...RECENT];

const text = (session) => JSON.stringify(session);

const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('reps-sessions')).map(s => JSON.stringify(s)));

const raw = (page) => page.evaluate(() => localStorage.getItem('reps-sessions'));

const storedData = (sessions, extra = {}) => ({
  'reps-version': '3',
  'reps-plans': JSON.stringify(PLANS),
  'reps-sessions': JSON.stringify(sessions),
  ...extra,
});

const open = async (page, data, lang = 'es') => {
  await page.clock.setFixedTime(NOW);
  await page.goto(`./app/${lang}/`);
  await expect(page.locator('.tabbar, [role=dialog], .days-row').first()).toBeVisible();
  await page.evaluate((entries) => {
    localStorage.clear();
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
  }, data);
  await page.reload();
};

const openList = async (page, progress = 'Progreso', all = /^Todos los entrenos \(/) => {
  await page.getByRole('button', { name: progress, exact: true }).click();
  await page.getByRole('button', { name: all }).click();
};

const rows = (page) => page.locator('button.workout-row');

const sheet = (page) => page.getByRole('dialog');

const exercises = (page) => sheet(page).locator('button.recent-row');

const reps = (page, set = 1) => sheet(page).getByRole('spinbutton', { name: new RegExp(`, serie ${set}, repeticiones`) });

const save = (page, name = 'Guardar cambios') => sheet(page).getByRole('button', { name }).click();

const deleteWorkout = async (page, link = /^Borrar todo el entreno/, confirm = 'Borrar entreno') => {
  await sheet(page).getByRole('button', { name: link }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: confirm }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
};

const correctSetOne = async (page, name) => {
  await exercises(page).filter({ hasText: name }).click();
  const check = sheet(page).getByRole('button', { name: `Marcar serie 1 de ${name}` });
  const marked = await check.getAttribute('aria-pressed') === 'true';
  await reps(page).fill('3');
  if (!marked) {
    await sheet(page).getByRole('textbox', { name: `${name}, serie 1, peso en kilos` }).fill('10');
    await check.click();
  }
  await save(page);
  await expect(page.getByText('Entreno corregido')).toBeVisible();
  return marked;
};

const corrected = (session, id, marked) => {
  const next = structuredClone(session);
  next.exercises[id][1] = marked ? { ...next.exercises[id][1], reps: '3' } : { weight: '10', reps: '3', done: true };
  return next;
};

test('todos los entrenos que Progreso no enseñaba se ven, se corrigen y se borran sin tocar los demás', async ({ page }) => {
  test.slow();
  await open(page, storedData(ALL));
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(page.locator('button.recent-row')).toHaveCount(10);
  await page.getByRole('button', { name: `Todos los entrenos (${ALL.length})` }).click();
  await expect(rows(page)).toHaveCount(ALL.length);
  await expect(page.getByRole('heading', { level: 2 }))
    .toHaveText(['noviembre de 2026', 'octubre de 2026', 'noviembre de 2025']);
  let expected = [...ALL];
  for (const hidden of HIDDEN) {
    await rows(page).filter({ hasText: hidden.row }).click();
    if (hidden.when) await expect(sheet(page).locator('.kicker')).toHaveText(`${hidden.when} · Full Body`);
    if (hidden.exercise) {
      const marked = await correctSetOne(page, hidden.exercise);
      const next = corrected(hidden.session, hidden.id, marked);
      expected = expected.map(session => (session === hidden.session ? next : session));
      expect(await stored(page)).toEqual(expected.map(text));
      await page.reload();
      await openList(page);
      await rows(page).filter({ hasText: hidden.row }).click();
      await expect(exercises(page).filter({ hasText: hidden.exercise })).toContainText('× 3');
      expected = expected.filter(session => session !== next);
    } else {
      await expect(exercises(page)).toHaveCount(0);
      expected = expected.filter(session => session !== hidden.session);
    }
    await deleteWorkout(page);
    await expect(page.getByText('Entreno borrado')).toBeVisible();
    expect(await stored(page)).toEqual(expected.map(text));
    await page.reload();
    await openList(page);
    await expect(rows(page)).toHaveCount(expected.length);
  }
  await rows(page).last().click();
  await correctSetOne(page, 'Sentadilla');
  const oldest = structuredClone(RECENT[0]);
  oldest.exercises.squat[1].reps = '3';
  expect(await stored(page)).toEqual([oldest, ...RECENT.slice(1)].map(text));
});

const INVALID = { dayId: 'day1', date: 5, exercises: {}, extra: 'se conserva' };

test('con el plan vacío mirar no escribe y un entreno dañado se conserva al corregir otro', async ({ page }) => {
  const empty = { activePlanId: 'vacio', plans: [{ id: 'vacio', name: 'Vacío', days: [] }, ...PLANS.plans] };
  const sessions = [HIDDEN[0].session, INVALID, HIDDEN[1].session, HIDDEN[7].session];
  await open(page, storedData(sessions, { 'reps-plans': JSON.stringify(empty) }));
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  await expect(page.getByText('Este plan aún no tiene ejercicios')).toBeVisible();
  const before = await page.evaluate(() => ({ ...localStorage }));
  await page.getByRole('button', { name: 'Todos los entrenos (3)' }).click();
  await expect(rows(page)).toHaveCount(3);
  for (let i = 0; i < 3; i++) {
    await rows(page).nth(i).click();
    if (await exercises(page).count() > 0) {
      await exercises(page).first().click();
      await reps(page).fill('1');
      await sheet(page).getByRole('button', { name: 'Cerrar' }).click();
      await expect(exercises(page).first()).toBeFocused();
    }
    await sheet(page).getByRole('button', { name: /^Borrar todo el entreno/ }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Cancelar' }).click();
    await page.keyboard.press('Escape');
    await expect(sheet(page)).toHaveCount(0);
    await expect(rows(page).nth(i)).toBeFocused();
  }
  await page.getByRole('button', { name: 'Volver a Progreso' }).click();
  await expect(page.getByRole('button', { name: 'Todos los entrenos (3)' })).toBeFocused();
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(before);
  await page.getByRole('button', { name: 'Todos los entrenos (3)' }).click();
  await rows(page).filter({ hasText: HIDDEN[0].row }).click();
  await correctSetOne(page, 'Prensa');
  const next = corrected(HIDDEN[0].session, 'gone', true);
  expect(await stored(page)).toEqual([next, INVALID, HIDDEN[1].session, HIDDEN[7].session].map(text));
  await page.keyboard.press('Escape');
  for (let left = 3; left > 0; left--) {
    await rows(page).first().click();
    await deleteWorkout(page);
    await expect(rows(page)).toHaveCount(left - 1);
  }
  await expect(page.getByText('No hay entrenos guardados')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Volver a Progreso' })).toBeFocused();
  expect(await stored(page)).toEqual([text(INVALID)]);
});

const UNITS = [
  {
    lang: 'es',
    shown: 'kg',
    saved: 'lb',
    progress: 'Progreso',
    all: /^Todos los entrenos \(/,
    row: 'Sentadilla 62,5 kg × 8 · 8',
    when: 'lun 17 nov 2025',
    field: 'Sentadilla, serie 2, peso en kilos',
    value: '62,5',
    typed: '50',
    kept: String(50 / 0.45359237),
    weight: '137.79',
    save: 'Guardar cambios',
    link: /^Borrar todo el entreno/,
    confirm: 'Borrar entreno',
  },
  {
    lang: 'en',
    shown: 'lb',
    saved: 'kg',
    progress: 'Progress',
    all: /^All workouts \(/,
    row: 'Sentadilla 137.5 lb × 8 · 8',
    when: 'Mon, Nov 17, 2025',
    field: 'Sentadilla, set 2, weight in pounds',
    value: '137.5',
    typed: '140',
    kept: '63.5029318',
    weight: '62.5',
    save: 'Save changes',
    link: /^Delete the whole workout/,
    confirm: 'Delete workout',
  },
];

for (const t of UNITS) {
  test(`en ${t.lang} un entreno en ${t.saved} se ve en ${t.shown} y se guarda en ${t.saved}`, async ({ page }) => {
    const session = workout('2025-11-17', { squat: { 1: done(t.weight), 2: done(t.weight) } }, { unit: t.saved });
    const kept = HIDDEN[1].session;
    await open(page, storedData([session, kept], { 'reps-unit': t.shown }), t.lang);
    await openList(page, t.progress, t.all);
    await rows(page).last().click();
    await expect(sheet(page).locator('.kicker')).toHaveText(`${t.when} · Full Body`);
    await expect(exercises(page)).toHaveText(t.row);
    await exercises(page).click();
    await expect(sheet(page).locator('.kicker')).toContainText(t.when);
    const field = sheet(page).getByRole('textbox', { name: t.field });
    await expect(field).toHaveValue(t.value);
    await field.fill(t.typed);
    await save(page, t.save);
    await expect(sheet(page).locator('.sheet-title')).toBeVisible();
    await expect(exercises(page)).toBeFocused();
    const next = structuredClone(session);
    next.exercises.squat[2].weight = t.kept;
    expect(await stored(page)).toEqual([next, kept].map(text));
    await sheet(page).getByRole('button', { name: t.link }).click();
    await expect(page.getByRole('alertdialog')).toContainText(t.when);
    await page.getByRole('alertdialog').getByRole('button', { name: t.confirm }).click();
    await expect(rows(page)).toHaveCount(1);
    expect(await stored(page)).toEqual([text(kept)]);
  });
}

test('los entrenos que vienen de la versión 2 se corrigen y se borran desde la lista', async ({ page }) => {
  await open(page, withoutWip(fixture('storage-v2.json')));
  await expect(page.getByRole('button', { name: 'Torso / Pierna' })).toBeVisible();
  const migrated = JSON.parse(fixture('storage-v2-migrated.json')['reps-sessions']);
  await openList(page);
  await expect(rows(page)).toHaveCount(2);
  await rows(page).last().click();
  await exercises(page).filter({ hasText: 'Remo en polea' }).click();
  await reps(page).fill('11');
  await save(page);
  await expect(page.getByText('Entreno corregido')).toBeVisible();
  const edited = structuredClone(migrated[0]);
  edited.exercises.remo[1].reps = '11';
  expect(await stored(page)).toEqual([text(edited), text(migrated[1])]);
  await page.keyboard.press('Escape');
  await rows(page).first().click();
  await deleteWorkout(page);
  expect(await stored(page)).toEqual([text(edited)]);
});

test('los entrenos de la versión 2 de quien usaba lb se corrigen desde la lista', async ({ page }) => {
  await open(page, withoutWip(fixture('storage-v2-lb.json')), 'en');
  await expect(page.getByRole('button', { name: 'Start workout' })).toBeVisible();
  const migrated = JSON.parse(fixture('storage-v2-lb-migrated.json')['reps-sessions']);
  await openList(page, 'Progress', /^All workouts \(/);
  await expect(rows(page)).toHaveCount(migrated.length);
  await expect(rows(page).first()).toBeVisible();
  const newest = [...migrated].sort((a, b) => b.date.localeCompare(a.date))[0];
  await rows(page).first().click();
  await exercises(page).first().click();
  await sheet(page).getByRole('spinbutton', { name: /set 1, reps/ }).fill('4');
  await save(page, 'Save changes');
  await expect(page.getByText('Workout updated')).toBeVisible();
  const edited = structuredClone(newest);
  Object.values(edited.exercises)[0][1].reps = '4';
  expect(await stored(page)).toEqual(migrated.map(session => text(session.date === newest.date ? edited : session)));
  await deleteWorkout(page, /^Delete the whole workout/, 'Delete workout');
  expect(await stored(page)).toEqual(migrated.filter(session => session.date !== newest.date).map(text));
});

test('un entreno sin series marcadas se corrige sin que pregunte si se borra', async ({ page }) => {
  const unmarked = workout('2026-11-06', { squat: { 1: { weight: '60', reps: '8', done: false }, 2: pending } });
  await open(page, storedData([unmarked, HIDDEN[1].session]));
  await openList(page);
  await rows(page).first().click();
  await exercises(page).click();
  await reps(page).fill('9');
  await save(page);
  await expect(page.getByText('Entreno corregido')).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(exercises(page)).toBeFocused();
  const next = structuredClone(unmarked);
  next.exercises.squat[1].reps = '9';
  expect(await stored(page)).toEqual([next, HIDDEN[1].session].map(text));
});

const hiddenByTabs = (page) => page.evaluate(() => {
  const { bottom } = document.activeElement.getBoundingClientRect();
  return Math.max(0, Math.round(bottom - document.querySelector('.tabbar').getBoundingClientRect().top));
});

test('con el teclado lo que tiene el foco no queda tapado por las pestañas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const many = Array.from({ length: 30 }, (_, i) =>
    workout(`2026-10-${String(30 - i).padStart(2, '0')}`, { squat: { 1: done('60') } }));
  await open(page, storedData(many));
  await page.getByRole('button', { name: 'Progreso', exact: true }).click();
  const tabThrough = async (targets, name) => {
    const count = await targets.count();
    for (let i = 0; i < count; i++) {
      await page.keyboard.press('Tab');
      await expect(targets.nth(i)).toBeFocused();
      await expect.poll(() => hiddenByTabs(page), `${name} ${i + 1}`).toBe(0);
    }
  };
  await page.getByRole('button', { name: 'Peso máx.' }).focus();
  await tabThrough(page.locator('button.recent-row'), 'última sesión');
  await tabThrough(page.locator('.all-workouts'), 'botón');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Volver a Progreso' })).toBeFocused();
  await tabThrough(rows(page), 'entreno');
});

test('si otra ventana toma la vez con la hoja abierta, esta no escribe y lo corregido queda', async ({ page, context }) => {
  await open(page, storedData([HIDDEN[0].session, HIDDEN[1].session]));
  await openList(page);
  await rows(page).first().click();
  await exercises(page).first().click();
  await reps(page).fill('2');
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('./app/es/');
  await other.getByRole('button', { name: 'Usar aquí' }).click();
  await openList(other);
  await rows(other).first().click();
  await correctSetOne(other, 'Remo');
  const latest = await raw(other);
  await expect(page.getByRole('heading', { level: 1, name: 'gymdiary está abierta en otra ventana' })).toBeVisible();
  await expect(sheet(page)).toHaveCount(0);
  expect(await raw(page)).toBe(latest);
  await page.getByRole('button', { name: 'Usar aquí' }).click();
  await openList(page);
  await rows(page).filter({ hasText: HIDDEN[1].row }).click();
  await expect(exercises(page).filter({ hasText: 'Remo' })).toContainText('× 3');
  expect(await raw(page)).toBe(latest);
});

test('un doble toque al guardar o al cancelar no llega a la hoja del entreno', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./app/es/');
  await page.evaluate((entries) => {
    localStorage.clear();
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));
  }, storedData([HIDDEN[0].session]));
  await page.reload();
  await openList(page);
  await rows(page).click();
  await exercises(page).click();
  await reps(page).fill('3');
  const tapTwice = async (button) => {
    await page.clock.runFor(600);
    const box = await button.boundingBox();
    const point = [box.x + box.width / 2, box.y + box.height / 2];
    await page.clock.pauseAt(await page.evaluate(() => Date.now() + 60_000));
    await page.mouse.click(...point);
    await expect(page.locator('.sheet.guarded')).toBeVisible();
    const link = await sheet(page).getByRole('button', { name: /^Borrar todo el entreno/ }).boundingBox();
    for (const target of [point, [link.x + link.width / 2, link.y + link.height / 2], [10, 10]]) {
      await page.mouse.click(...target);
    }
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
    await expect(sheet(page).locator('.sheet-title')).toHaveText('Día 1');
    await page.clock.runFor(600);
    await expect(page.locator('.sheet.guarded')).toHaveCount(0);
    await page.clock.resume();
  };
  await tapTwice(sheet(page).getByRole('button', { name: 'Guardar cambios' }));
  await sheet(page).getByRole('button', { name: /^Borrar todo el entreno/ }).click();
  await tapTwice(page.getByRole('button', { name: 'Cancelar' }));
  expect(await stored(page)).toEqual([text(corrected(HIDDEN[0].session, 'gone', true))]);
});

test('a 320 px con nombres largos y 300 entrenos nada se sale de lado', async ({ page }) => {
  const long = 'Superentrenamientodecuerpocompletosinningunespacio';
  const plans = {
    activePlanId: 'plan1',
    plans: [{ id: 'plan1', name: long, days: [day('day1', long, [exercise('squat', long)])] }],
  };
  const many = Array.from({ length: 300 }, (_, i) =>
    workout(new Date(NOW.getTime() - i * 3 * 86_400_000).toISOString().slice(0, 10), { squat: { 1: done('102.5', '100') } }));
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, storedData(many, { 'reps-plans': JSON.stringify(plans) }));
  await openList(page);
  await expect(rows(page)).toHaveCount(300);
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await sideways()).toBe(0);
  await rows(page).last().click();
  expect(await sheet(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
  await exercises(page).click();
  expect(await sheet(page).evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
});
