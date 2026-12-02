import { expect, test } from './test.js';
import { defaultPlanData } from './screens.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const DAY1 = ['squat', 'bench', 'pullup', 'row', 'ohp'];

const NAMES = {
  squat: 'Sentadilla',
  bench: 'Press de banca',
  pullup: 'Dominadas / Jalón',
  row: 'Remo con barra',
  ohp: 'Press militar',
};

const done = (weight = '60', reps = '8') => ({ weight, reps, done: true });

const three = (set = done()) => ({ 1: set, 2: set, 3: set });

const session = (exercises, extra = {}) => ({
  planId: 'plan1',
  dayId: 'day1',
  date: '2026-11-23T10:00:00.000Z',
  exercises,
  notes: {},
  unit: 'kg',
  names: Object.fromEntries(Object.keys(exercises).map(id => [id, NAMES[id]])),
  ...extra,
});

const plans = (exercises) => ({
  activePlanId: 'plan1',
  plans: [{
    id: 'plan1',
    name: 'Full Body',
    days: [{
      id: 'day1',
      label: 'Día 1',
      color: '#22c55e',
      exercises: exercises.map(([id, extra]) => ({ id, name: NAMES[id], sets: 3, reps: '8', ...extra })),
    }],
  }],
});

const stored = (page, key) => page.evaluate((name) => JSON.parse(localStorage.getItem(name)), key);

const open = async (page, entries = {}) => {
  await page.addInitScript(() => {
    window.presses = { taps: 0, keys: 0 };
    window.addEventListener('pointerdown', () => { window.presses.taps += 1; }, true);
    window.addEventListener('keydown', () => { window.presses.keys += 1; }, true);
  });
  await page.goto('./app/es/');
  await expect(page.locator('.tabbar, .days-row')).toBeVisible();
  await page.evaluate((data) => {
    localStorage.clear();
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
  }, { 'reps-version': '3', ...defaultPlanData('es'), ...entries });
  await page.reload();
};

const withData = (sessions, state) => ({
  'reps-sessions': JSON.stringify(sessions),
  ...(state ? { 'reps-plans': JSON.stringify(state) } : {}),
});

const startFirstDay = async (page) => {
  await page.getByRole('button', { name: 'Empezar entreno' }).tap();
  await expect(page.locator('.workout')).toBeVisible();
};

const weight = (page, set, name = NAMES.squat) => page.getByRole('textbox', { name: `${name}, serie ${set}, peso en kilos` });

const reps = (page, set, name = NAMES.squat) => page.getByRole('spinbutton', { name: new RegExp(`^${name}, serie ${set}, repeticiones`) });

const check = (page, set, name = NAMES.squat) => page.getByRole('button', { name: `Marcar serie ${set} de ${name}`, exact: true });

const mark = (page, set, name) => check(page, set, name).tap();

const write = async (page, field, text) => {
  await field.tap();
  await page.keyboard.type(text);
};

const count = async (page, steps) => {
  await page.evaluate(() => { window.presses = { taps: 0, keys: 0 }; });
  await steps();
  return page.evaluate(() => window.presses);
};

const table = async (page, name) => {
  const rows = await page.getByRole('region', { name }).locator('.set-row').all();
  return Promise.all(rows.map(async (row) => {
    const [first, second] = await row.locator('input').all();
    const pressed = await row.locator('.set-check').getAttribute('aria-pressed');
    return `${await first.inputValue()}×${await second.inputValue()}${pressed === 'true' ? '✓' : ''}`;
  }));
};

const save = async (page) => {
  await page.getByRole('button', { name: 'Terminar', exact: true }).tap();
  await page.getByRole('button', { name: /^Guardar entreno/ }).tap();
  await expect(page.getByText('Entreno guardado')).toBeVisible();
  return (await stored(page, 'reps-sessions')).at(-1);
};

const resume = async (page) => {
  await page.reload();
  await page.getByRole('button', { name: 'Retomar' }).tap();
  await expect(page.locator('.workout')).toBeVisible();
};

test('A. repetir una serie rellena cuesta 1 toque', async ({ page }) => {
  await open(page, withData([session({ squat: three() })], plans([['squat'], ['bench']])));
  await startFirstDay(page);
  expect(await count(page, () => mark(page, 1))).toEqual({ taps: 1, keys: 0 });
  expect((await stored(page, 'reps-wip')).workout.squat['1']).toEqual(done());
});

test('B. repetir un entreno de 15 series cuesta 15 toques', async ({ page }) => {
  const last = session(Object.fromEntries(DAY1.map(id => [id, three(id === 'pullup' ? done('PC') : done())])));
  await open(page, withData([last], plans(DAY1.map(id => [id, { allowBW: id === 'pullup' }]))));
  await startFirstDay(page);
  expect(await count(page, async () => {
    for (const id of DAY1) for (const set of [1, 2, 3]) await mark(page, set, NAMES[id]);
  })).toEqual({ taps: 15, keys: 0 });
  expect((await save(page)).exercises).toEqual(last.exercises);
});

test('el primer entreno de 15 series de 60 × 8 cuesta 25 toques y 15 teclas', async ({ page }) => {
  await open(page);
  await startFirstDay(page);
  expect(await count(page, async () => {
    for (const id of DAY1) {
      const name = NAMES[id];
      await write(page, weight(page, 1, name), '60');
      await write(page, reps(page, 1, name), '8');
      for (const set of [1, 2, 3]) await mark(page, set, name);
    }
  })).toEqual({ taps: 25, keys: 15 });
  const saved = await save(page);
  expect(saved.exercises).toEqual(Object.fromEntries(DAY1.map(id => [id, three()])));
});

test('C y D. la primera serie cuesta 3 toques y 3 teclas; las dos siguientes, 2 toques', async ({ page }) => {
  await open(page, withData([], plans([['squat'], ['bench']])));
  await startFirstDay(page);
  expect(await count(page, async () => {
    await check(page, 1).tap();
    await expect(weight(page, 1)).toBeFocused();
    await page.keyboard.type('60');
    await write(page, reps(page, 1), '8');
    await mark(page, 1);
  })).toEqual({ taps: 3, keys: 3 });
  await check(page, 1).tap();
  expect(await count(page, async () => {
    await write(page, weight(page, 1), '60');
    await write(page, reps(page, 1), '8');
    await mark(page, 1);
  })).toEqual({ taps: 3, keys: 3 });
  expect(await table(page, NAMES.squat)).toEqual(['60×8✓', '60×8', '×']);
  expect(await count(page, async () => {
    await mark(page, 2);
    await mark(page, 3);
  })).toEqual({ taps: 2, keys: 0 });
  expect((await stored(page, 'reps-wip')).workout.squat).toEqual(three());
});

test('E. subir 2,5 kg en las 3 series cuesta 4 toques y 4 teclas', async ({ page }) => {
  await open(page, withData([session({ squat: three() })], plans([['squat'], ['bench']])));
  await startFirstDay(page);
  expect(await count(page, async () => {
    await write(page, weight(page, 1), '62,5');
    await mark(page, 1);
    await mark(page, 2);
    await mark(page, 3);
  })).toEqual({ taps: 4, keys: 4 });
  expect((await save(page)).exercises.squat).toEqual(three(done('62.5')));
});

test('E. el peso anterior sigue al recargar antes de marcar', async ({ page }) => {
  await open(page, withData([session({ squat: three() })], plans([['squat'], ['bench']])));
  await startFirstDay(page);
  await write(page, weight(page, 1), '62,5');
  await resume(page);
  expect(await table(page, NAMES.squat)).toEqual(['62,5×8', '60×8', '60×8']);
  await mark(page, 1);
  expect(await table(page, NAMES.squat)).toEqual(['62,5×8✓', '62,5×8', '62,5×8']);
});

test('E. un entreno a medias de la versión anterior arrastra el peso igual', async ({ page }) => {
  const wip = {
    planId: 'plan1',
    dayId: 'day1',
    workout: { squat: { 1: done(), 2: { weight: '60', reps: '8', done: false }, 3: { weight: '60', reps: '8', done: false } } },
    notes: { squat: 'Nota de antes' },
    startedAt: Date.now(),
    unit: 'kg',
  };
  await open(page, { ...withData([], plans([['squat'], ['bench']])), 'reps-wip': JSON.stringify(wip) });
  await page.getByRole('button', { name: 'Retomar' }).tap();
  await write(page, weight(page, 2), '62,5');
  await mark(page, 2);
  expect(await table(page, NAMES.squat)).toEqual(['60×8✓', '62,5×8✓', '62,5×8']);
  const resumed = await stored(page, 'reps-wip');
  expect(resumed.notes).toEqual(wip.notes);
  expect(resumed.baseline.squat).toEqual({ 1: { weight: '60' }, 2: { weight: '62.5' }, 3: { weight: '62.5' } });
});

test('F. una repetición menos cuesta 2 toques y 1 tecla', async ({ page }) => {
  await open(page, withData([session({ squat: three() })], plans([['squat'], ['bench']])));
  await startFirstDay(page);
  expect(await count(page, async () => {
    await write(page, reps(page, 1), '7');
    await mark(page, 1);
  })).toEqual({ taps: 2, keys: 1 });
  expect((await stored(page, 'reps-wip')).workout.squat['1']).toEqual(done('60', '7'));
});

test('G. con peso corporal, 3 toques y 1 tecla la primera vez y 1 toque al repetir', async ({ page }) => {
  await open(page, withData([], plans([['pullup', { allowBW: true }], ['bench']])));
  await startFirstDay(page);
  expect(await count(page, async () => {
    await page.getByRole('button', { name: 'Peso corporal', exact: true }).tap();
    await write(page, reps(page, 1, NAMES.pullup), '8');
    await mark(page, 1, NAMES.pullup);
  })).toEqual({ taps: 3, keys: 1 });
  expect(await count(page, () => mark(page, 2, NAMES.pullup))).toEqual({ taps: 1, keys: 0 });
  expect((await stored(page, 'reps-wip')).workout.pullup['2']).toEqual(done('PC'));
});

test('H. la segunda ronda de una superserie nueva cuesta 2 toques', async ({ page }) => {
  await open(page, withData([], plans([['squat', { superset: 'A' }], ['bench', { superset: 'A' }]])));
  await startFirstDay(page);
  expect(await count(page, async () => {
    for (const name of [NAMES.squat, NAMES.bench]) {
      await write(page, weight(page, 1, name), '60');
      await write(page, reps(page, 1, name), '8');
      await mark(page, 1, name);
    }
  })).toEqual({ taps: 6, keys: 6 });
  expect(await count(page, async () => {
    await mark(page, 2, NAMES.squat);
    await mark(page, 2, NAMES.bench);
  })).toEqual({ taps: 2, keys: 0 });
  expect(await table(page, NAMES.bench)).toEqual(['60×8✓', '60×8✓', '60×8']);
});

test('I. tras duplicar el plan, las 3 series del mismo ejercicio cuestan 3 toques', async ({ page }) => {
  const last = session({ squat: three() });
  await open(page, withData([last], plans([['squat'], ['bench']])));
  await page.getByRole('button', { name: 'Planes', exact: true }).tap();
  await page.getByRole('button', { name: 'Duplicar Full Body' }).tap();
  await page.getByRole('button', { name: 'Activar Full Body (copia)' }).tap();
  await startFirstDay(page);
  expect(await count(page, async () => {
    for (const set of [1, 2, 3]) await mark(page, set);
  })).toEqual({ taps: 3, keys: 0 });
  const saved = await save(page);
  expect(saved.planId).not.toBe('plan1');
  expect(Object.values(saved.exercises)[0]).toEqual(three());
  expect((await stored(page, 'reps-sessions'))[0]).toEqual(last);
});

test('J. una serie que el plan acaba de ganar cuesta 1 toque', async ({ page }) => {
  await open(page, withData([session({ squat: three() })], plans([['squat', { sets: 4 }], ['bench']])));
  await startFirstDay(page);
  for (const set of [1, 2, 3]) await mark(page, set);
  expect(await count(page, () => mark(page, 4))).toEqual({ taps: 1, keys: 0 });
  expect((await stored(page, 'reps-wip')).workout.squat['4']).toEqual(done());
});

const markWithTypo = async (page) => {
  await open(page, withData([], plans([['squat'], ['bench']])));
  await startFirstDay(page);
  await write(page, weight(page, 1), '625');
  await write(page, reps(page, 1), '8');
  await mark(page, 1);
  expect(await table(page, NAMES.squat)).toEqual(['625×8✓', '625×8', '×']);
};

test('L. corregir «625» por «62,5» en una serie marcada cuesta 1 toque y 4 teclas', async ({ page }) => {
  await markWithTypo(page);
  expect(await count(page, () => write(page, weight(page, 1), '62,5'))).toEqual({ taps: 1, keys: 4 });
  await weight(page, 1).blur();
  expect(await table(page, NAMES.squat)).toEqual(['62,5×8✓', '62,5×8', '×']);
  expect((await stored(page, 'reps-wip')).workout.squat['2'].weight).toBe('62.5');
});

test('L. si se pasa a otra serie sin más, las pendientes ya salen corregidas', async ({ page }) => {
  await markWithTypo(page);
  await write(page, weight(page, 1), '62,5');
  await mark(page, 2);
  expect(await table(page, NAMES.squat)).toEqual(['62,5×8✓', '62,5×8✓', '62,5×8']);
});

test('L. corregir tras recargar también arregla las pendientes', async ({ page }) => {
  await markWithTypo(page);
  await resume(page);
  await write(page, weight(page, 1), '62,5');
  await weight(page, 1).blur();
  expect(await table(page, NAMES.squat)).toEqual(['62,5×8✓', '62,5×8', '×']);
});

test('desmarcar solo quita la marca', async ({ page }) => {
  await open(page, withData([session({ squat: three() })], plans([['squat'], ['bench']])));
  await startFirstDay(page);
  await write(page, weight(page, 1), '65');
  await mark(page, 1);
  expect(await count(page, () => check(page, 1).tap())).toEqual({ taps: 1, keys: 0 });
  expect(await table(page, NAMES.squat)).toEqual(['65×8', '65×8', '65×8']);
});
