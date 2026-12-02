import { expect, test } from './test.js';

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const TEXTS = {
  es: {
    start: 'Empezar entreno',
    first: 'Primera vez con este ejercicio',
    both: 'Faltan el peso y las repeticiones',
    weightMissing: 'Falta el peso',
    repsMissing: 'Faltan las repeticiones',
    notWeight: 'Ese peso no es un número',
    mark: (set, name) => `Marcar serie ${set} de ${name}`,
    weight: (set, name) => `${name}, serie ${set}, peso en kilos`,
    reps: (set, name) => new RegExp(`^${name}, serie ${set}, repeticiones`),
    last: 'Última vez: 60 kg × 8 · 8 · 6',
    note: 'Nota del lun 9 nov: «Bajar más despacio».',
    noteKicker: 'Nota del lun 9 nov',
    more: (name) => `Notas y progreso de ${name}`,
    moreNoted: (name) => `Notas y progreso de ${name}, con una nota`,
    moreToday: (name) => `Notas y progreso de ${name}, con nota de hoy`,
    addNote: 'Añadir nota',
    noteField: (name) => `Nota de ${name}`,
    saveNote: 'Guardar nota',
    bodyWeight: 'Peso corporal',
    next: 'Ejercicio siguiente',
  },
  en: {
    start: 'Start workout',
    first: 'First time doing this exercise',
    both: 'Weight and reps missing',
    weightMissing: 'Weight missing',
    repsMissing: 'Reps missing',
    notWeight: "That weight isn't a number",
    mark: (set, name) => `Mark set ${set} of ${name}`,
    weight: (set, name) => `${name}, set ${set}, weight in kilograms`,
    reps: (set, name) => new RegExp(`^${name}, set ${set}, reps`),
    last: 'Last time: 60 kg × 8 · 8 · 6',
    note: 'Note from Mon, Nov 9: “Bajar más despacio”',
    noteKicker: 'Note from Mon, Nov 9',
    more: (name) => `Notes and progress for ${name}`,
    moreNoted: (name) => `Notes and progress for ${name}, with a note`,
    moreToday: (name) => `Notes and progress for ${name}, with today's note`,
    addNote: 'Add note',
    noteField: (name) => `Note for ${name}`,
    saveNote: 'Save note',
    bodyWeight: 'Body weight',
    next: 'Next exercise',
  },
};

const NOTE = 'Bajar más despacio';

const exercise = (id, name, extra = {}) => ({ id, name, sets: 3, reps: '8', ...extra });

const plans = (exercises) => ({
  activePlanId: 'plan1',
  plans: [{ id: 'plan1', name: 'Full Body', days: [{ id: 'day1', label: 'A', color: '#22c55e', exercises }] }],
});

const done = (weight, reps = '8') => ({ weight, reps, done: true });

const workout = (date, note) => ({
  planId: 'plan1',
  dayId: 'day1',
  date: `${date}T18:00:00.000Z`,
  exercises: { squat: { 1: done('60'), 2: done('60'), 3: done('60', '6') }, curl: { 1: done('14', '12') } },
  notes: { squat: note, curl: 'Sin balanceo' },
  unit: 'kg',
  names: { squat: 'Sentadilla', curl: 'Curl' },
});

const history = [workout('2026-11-09', NOTE), workout('2026-11-16', NOTE)];

const open = async (page, lang, state, sessions = []) => {
  await page.goto(`./app/${lang}/`);
  await expect(page.locator('.tabbar, [role=dialog], .days-row').first()).toBeVisible();
  await page.evaluate((data) => {
    localStorage.clear();
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
  }, {
    'reps-version': '3',
    'reps-unit': 'kg',
    'reps-plans': JSON.stringify(state),
    'reps-sessions': JSON.stringify(sessions),
  });
  await page.reload();
  await page.getByRole('button', { name: TEXTS[lang].start }).tap();
  await expect(page.locator('.workout')).toBeVisible();
};

const section = (page, name) => page.getByRole('region', { name });

const rowTops = (page) => page.locator('.set-row').evaluateAll(
  rows => rows.map(row => Math.round((row.getBoundingClientRect().top + window.scrollY) * 10) / 10),
);

const box = (locator) => locator.evaluate((el) => {
  const { top, bottom, left, right } = el.getBoundingClientRect();
  return { top, bottom, left, right };
});

const isOnTop = (locator) => locator.evaluate((el) => {
  const { left, top, height } = el.getBoundingClientRect();
  return el.contains(document.elementFromPoint(left + 4, top + height / 2));
});

const isUncovered = (locator) => locator.evaluate((el) => {
  const { left, top, bottom, width } = el.getBoundingClientRect();
  return [top + 2, bottom - 2].every(y => document.elementFromPoint(left + width / 2, y) === el);
});

const manyWeights = (count, note) => ({
  planId: 'plan1',
  dayId: 'day1',
  date: '2026-11-16T18:00:00.000Z',
  exercises: { squat: Object.fromEntries(Array.from({ length: count }, (_, i) => [i + 1, done(String(105 + i * 2.5))])) },
  notes: note ? { squat: note } : {},
  unit: 'kg',
  names: { squat: 'Sentadilla' },
});

const lineCount = (page) => page.locator('.last-line').evaluate(
  line => Math.round(line.getBoundingClientRect().height / parseFloat(getComputedStyle(line).lineHeight)),
);

const expectNoticeInSight = async (page, name, field, text) => {
  const notice = section(page, name).getByRole('status');
  await expect(notice).toHaveText(text);
  await expect(field).toBeFocused();
  await expect(notice).toBeInViewport({ ratio: 1 });
  await expect(field).toBeInViewport({ ratio: 1 });
  const [header, shown, focused, foot] = await Promise.all(
    [page.locator('.workout-top'), notice, field, page.locator('.workout-foot')].map(box),
  );
  expect(shown.top).toBeGreaterThanOrEqual(header.bottom - 0.5);
  expect(focused.top).toBeGreaterThanOrEqual(shown.bottom - 0.5);
  expect(focused.bottom).toBeLessThanOrEqual(foot.top + 0.5);
  expect(await isOnTop(notice)).toBe(true);
  expect(await isUncovered(field)).toBe(true);
};

for (const [lang, t] of Object.entries(TEXTS)) {
  test.describe(`última vez (${lang})`, () => {
    test('bajo el nombre salen la última vez y la nota con la fecha del primer entreno que la tiene', async ({ page }) => {
      await open(page, lang, plans([exercise('squat', 'Sentadilla'), exercise('remo', 'Remo')]), history);
      const squat = section(page, 'Sentadilla');
      await expect(squat.locator('.last-line')).toHaveText(t.last);
      await expect(squat.locator('.note-line')).toHaveText(t.note);
      await page.getByRole('button', { name: t.more('Sentadilla'), exact: true }).tap();
      const sheet = page.getByRole('dialog', { name: 'Sentadilla' });
      await expect(sheet).toContainText(t.noteKicker);
      await sheet.getByRole('button', { name: t.addNote }).tap();
      await expect(page.getByRole('textbox', { name: t.noteField('Sentadilla') })).toHaveValue('');
      await page.getByRole('textbox', { name: t.noteField('Sentadilla') }).fill('hoy mejor');
      await page.getByRole('button', { name: t.saveNote }).tap();
      await expect(page.getByRole('button', { name: t.moreToday('Sentadilla') })).toBeVisible();
      await expect(squat.locator('.note-line')).toHaveText(t.note);
      await page.getByRole('button', { name: t.next }).tap();
      await expect(section(page, 'Remo').locator('.last-line')).toHaveText(t.first);
      await expect(section(page, 'Remo').locator('.note-line')).toHaveCount(0);
    });

    for (const height of [844, 480]) {
      test(`el aviso de lo que falta se ve en las 8 series a 390 × ${height}, sin mover las filas`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height });
        await open(page, lang, plans([exercise('pull', 'Dominadas', { sets: 8, allowBW: true }), exercise('remo', 'Remo')]));
        const status = section(page, 'Dominadas').getByRole('status');
        await expect(status).toHaveText('');
        const before = await rowTops(page);
        for (let set = 1; set <= 8; set++) {
          await page.getByRole('button', { name: t.mark(set, 'Dominadas'), exact: true }).tap();
          const field = page.getByRole('textbox', { name: t.weight(set, 'Dominadas') });
          await expectNoticeInSight(page, 'Dominadas', field, t.both);
          expect(await rowTops(page)).toEqual(before);
          await expect(page.getByRole('button', { name: t.mark(set, 'Dominadas'), exact: true })).toHaveAttribute('aria-pressed', 'false');
        }
        await page.keyboard.type('20');
        await expect(status).toHaveText(t.repsMissing);
        await page.getByRole('button', { name: t.mark(8, 'Dominadas'), exact: true }).tap();
        const reps = page.getByRole('spinbutton', { name: t.reps(8, 'Dominadas') });
        await expectNoticeInSight(page, 'Dominadas', reps, t.repsMissing);
        await page.keyboard.type('5');
        await expect(status).toHaveText('');
        expect(await rowTops(page)).toEqual(before);
      });

      test(`en el segundo ejercicio de una superserie el aviso se ve a 390 × ${height}`, async ({ page }) => {
        await page.setViewportSize({ width: 390, height });
        await open(page, lang, plans([
          exercise('squat', 'Sentadilla', { superset: 'A' }),
          exercise('remo', 'Remo', { superset: 'A', allowBW: true }),
        ]));
        const before = await rowTops(page);
        for (const set of [3, 1, 2]) {
          await page.getByRole('button', { name: t.mark(set, 'Remo'), exact: true }).tap();
          await expectNoticeInSight(page, 'Remo', page.getByRole('textbox', { name: t.weight(set, 'Remo') }), t.both);
          expect(await rowTops(page)).toEqual(before);
        }
      });
    }

    test('al encoger la pantalla tras tocar ✓, como al salir el teclado, siguen a la vista el aviso y el campo', async ({ page }) => {
      await open(page, lang, plans([exercise('pull', 'Dominadas', { sets: 8, allowBW: true }), exercise('remo', 'Remo')]));
      for (let set = 1; set <= 8; set++) {
        await page.setViewportSize({ width: 390, height: 844 });
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.getByRole('button', { name: t.mark(set, 'Dominadas'), exact: true }).tap();
        await expect(section(page, 'Dominadas').getByRole('status')).toHaveText(t.both);
        await page.setViewportSize({ width: 390, height: 480 });
        await expectNoticeInSight(page, 'Dominadas', page.getByRole('textbox', { name: t.weight(set, 'Dominadas') }), t.both);
      }
    });

    test('con la parte visible desplazada, como con el teclado de iPhone, el aviso baja con ella', async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 600 });
      await open(page, lang, plans([exercise('pull', 'Dominadas', { sets: 8 })]));
      await page.getByRole('button', { name: t.mark(8, 'Dominadas'), exact: true }).tap();
      const notice = section(page, 'Dominadas').getByRole('status');
      await expect(notice).toHaveText(t.both);
      await page.evaluate(() => {
        Object.defineProperty(window.visualViewport, 'offsetTop', { configurable: true, get: () => 200 });
        window.visualViewport.dispatchEvent(new Event('scroll'));
      });
      await expect.poll(async () => Math.round((await box(notice)).top)).toBe(208);
    });

    test('en una superserie la línea sale solo en el que toca y las filas no se mueven', async ({ page }) => {
      await open(page, lang, plans([
        exercise('squat', 'Sentadilla', { superset: 'A' }),
        exercise('curl', 'Curl', { superset: 'A', allowBW: true }),
      ]), history);
      const squat = section(page, 'Sentadilla');
      const curl = section(page, 'Curl');
      await expect(squat.locator('.last-line')).toBeVisible();
      await expect(curl.locator('.last-line')).toBeHidden();
      await expect(curl.getByRole('button', { name: t.bodyWeight, exact: true })).toBeHidden();
      await expect(page.locator('.note-line')).toHaveCount(0);
      await expect(page.getByRole('button', { name: t.moreNoted('Sentadilla') })).toHaveClass(/\bon\b/);
      await expect(page.getByRole('button', { name: t.moreNoted('Curl') })).toHaveClass(/\bon\b/);
      const places = () => page.locator('.exercise-line, .exercise .bw')
        .evaluateAll(parts => parts.map(part => part.getBoundingClientRect().height));
      expect(await places()).toEqual([20, 20, 48]);
      await page.getByRole('button', { name: t.mark(1, 'Sentadilla'), exact: true }).tap();
      await expect(curl.locator('.last-line')).toBeVisible();
      await expect(squat.locator('.last-line')).toBeHidden();
      await expect(curl.getByRole('button', { name: t.bodyWeight, exact: true })).toBeVisible();
      expect(await places()).toEqual([20, 20, 48]);
    });
  });
}

for (const [lang, t] of Object.entries(TEXTS)) {
  for (const { width, height, sets, lines, note } of [
    { width: 390, height: 480, sets: 8, lines: 3, note: '' },
    { width: 390, height: 480, sets: 8, lines: 3, note: NOTE },
    { width: 390, height: 480, sets: 6, lines: 2, note: NOTE },
    { width: 320, height: 640, sets: 12, lines: 5, note: NOTE },
  ]) {
    const title = `con una «Última vez» de ${lines} líneas o más el aviso no tapa el campo (${lang}, ${width} × ${height}${note ? ', con nota' : ''})`;
    test(title, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, lang, plans([exercise('squat', 'Sentadilla', { sets })]), [manyWeights(sets, note)]);
      expect(await lineCount(page)).toBeGreaterThanOrEqual(lines);
      const before = await rowTops(page);
      const status = section(page, 'Sentadilla').getByRole('status');
      for (let set = 1; set <= sets; set++) {
        const reps = page.getByRole('spinbutton', { name: t.reps(set, 'Sentadilla') });
        await reps.fill('');
        await reps.blur();
        await reps.evaluate((field) => {
          const row = field.closest('.set-row');
          window.scrollTo(0, row.getBoundingClientRect().top + window.scrollY - 90);
        });
        await page.getByRole('button', { name: t.mark(set, 'Sentadilla'), exact: true }).tap();
        await expectNoticeInSight(page, 'Sentadilla', reps, t.repsMissing);
        expect(await rowTops(page)).toEqual(before);
        await page.keyboard.type('8');
        await expect(status).toHaveText('');
      }
    });
  }
}

for (const [lang, t] of Object.entries(TEXTS)) {
  for (const [name, sessions] of [['sin historial', []], ['con una «Última vez» de 3 líneas', [manyWeights(8, NOTE)]]]) {
    test(`el aviso de un peso que no es un número no tapa el campo mientras se teclea, ${name} (${lang})`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 480 });
      await open(page, lang, plans([exercise('squat', 'Sentadilla', { sets: 8 })]), sessions);
      const status = section(page, 'Sentadilla').getByRole('status');
      const before = await rowTops(page);
      for (const set of [1, 4, 8]) {
        const field = page.getByRole('textbox', { name: t.weight(set, 'Sentadilla') });
        await field.evaluate((input) => {
          const row = input.closest('.set-row');
          window.scrollTo(0, row.getBoundingClientRect().top + window.scrollY - 90);
        });
        await field.tap();
        await page.keyboard.type('7,,');
        await expectNoticeInSight(page, 'Sentadilla', field, t.notWeight);
        expect(await rowTops(page)).toEqual(before);
        await field.fill('70');
        await expect(status).toHaveText('');
      }
    });
  }
}

test('en un móvil estrecho la línea larga de una superserie acaba en puntos suspensivos y nada desborda', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const long = {
    ...history[0],
    exercises: {
      squat: Object.fromEntries([1, 2, 3, 4, 5, 6].map(n => [n, done(String(100 + n * 2.5), '12')])),
      curl: { 1: done('14', '12') },
    },
  };
  await open(page, 'es', plans([
    exercise('squat', 'Sentadilla', { sets: 6, superset: 'A' }),
    exercise('curl', 'Curl', { superset: 'A' }),
  ]), [long]);
  const line = section(page, 'Sentadilla').locator('.last-line');
  expect(await line.evaluate(el => [el.scrollWidth > el.clientWidth, getComputedStyle(el).textOverflow])).toEqual([true, 'ellipsis']);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

for (const [lang, t] of Object.entries(TEXTS)) {
  test(`a 320 px el aviso cabe en el sitio de la línea (${lang})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, lang, plans([exercise('pull', 'Dominadas')]));
    const before = await rowTops(page);
    await page.getByRole('button', { name: t.mark(1, 'Dominadas'), exact: true }).tap();
    await expect(section(page, 'Dominadas').getByRole('status')).toHaveText(t.both);
    expect(await rowTops(page)).toEqual(before);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
}
