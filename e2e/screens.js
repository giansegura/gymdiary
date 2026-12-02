import axe from 'axe-core';
import { defaultPlans } from '../src/data/plan.ts';
import { expect } from './test.js';
import { ALTERNATIVE, PRIVACY } from './target.js';

export const NOW = new Date('2026-11-26T10:00:00.000Z');

export const TEXTS = {
  es: {
    plan: 'Full Body',
    otherPlan: 'Torso-Pierna',
    days: ['Día A', 'Día B', 'Día C'],
    names: { squat: 'Sentadilla', pullup: 'Dominadas', curl: 'Curl de bíceps', tri: 'Extensión de tríceps', bench: 'Press de banca' },
    note: 'Bajar más despacio',
    today: 'Hoy',
    progress: 'Progreso',
    plans: 'Planes',
    start: 'Empezar entreno',
    startNamed: day => `Empezar ${day}`,
    exercise: 'Ejercicio',
    removeWorkout: /^Borrar todo el entreno/,
    allWorkouts: /^Todos los entrenos/,
    allTitle: 'Todos los entrenos',
    allBack: 'Volver a Progreso',
    planMenu: plan => `Más opciones de ${plan}`,
    editPlan: plan => `Editar ${plan}`,
    importedDay: 'Pierna',
    review: 'Revisar cambios',
    cancel: 'Cancelar',
    more: name => new RegExp(`^Notas y progreso de ${name}`),
    seeProgress: 'Ver progreso',
    addNote: 'Añadir nota',
    close: 'Cerrar',
    index: /Ver todos los ejercicios/,
    exit: 'Salir sin guardar',
    exitTitle: '¿Salir sin guardar?',
    keep: 'Seguir entrenando',
    next: 'Ejercicio siguiente',
    previous: 'Ejercicio anterior',
    bodyWeight: 'Peso corporal',
    mark: (set, name) => `Marcar serie ${set} de ${name}`,
    weight: (name, set) => `${name}, serie ${set}, peso en kilos`,
    reps: (name, set) => new RegExp(`^${name}, serie ${set}, repeticiones`),
    resume: 'Retomar',
    rest: 'Descanso',
    restart: 'Reiniciar descanso',
    total: 'Tiempo total',
    finish: 'Terminar',
    finishWorkout: 'Terminar entreno',
    save: /^Guardar entreno/,
    saved: 'Entreno guardado',
    later: 'Ahora no',
    update: 'Actualiza gymdiary',
    elsewhere: 'gymdiary está abierta en otra ventana',
    useHere: 'Usar aquí',
    addDay: 'Añadir día',
    doneToday: /^Hecho hoy/,
    firstTitle: '¿Cuántos días entrenas?',
    useRoutine: name => `Usar esta rutina: ${name}`,
    viewRoutine: name => `Ver ${name}`,
    routines: 'Rutinas',
    newPlan: 'Nuevo plan',
    createOwn: 'Crear la mía',
    upperLower: 'Torso-Pierna',
    pushPullLegs: 'Push-Pull-Legs',
    recommended: 'Recomendada',
    firstWorkout: /^Tu primer entreno/,
    firstHint: 'Hoy escribes el peso y las reps. La próxima vez saldrán solos.',
  },
  en: {
    plan: 'Full Body',
    otherPlan: 'Upper-Lower',
    days: ['Day A', 'Day B', 'Day C'],
    names: { squat: 'Squat', pullup: 'Pull-up', curl: 'Biceps curl', tri: 'Triceps extension', bench: 'Bench press' },
    note: 'Slower on the way down',
    today: 'Today',
    progress: 'Progress',
    plans: 'Plans',
    start: 'Start workout',
    startNamed: day => `Start ${day}`,
    exercise: 'Exercise',
    removeWorkout: /^Delete the whole workout/,
    allWorkouts: /^All workouts/,
    allTitle: 'All workouts',
    allBack: 'Back to Progress',
    planMenu: plan => `More options for ${plan}`,
    editPlan: plan => `Edit ${plan}`,
    importedDay: 'Legs',
    review: 'Review changes',
    cancel: 'Cancel',
    more: name => new RegExp(`^Notes and progress for ${name}`),
    seeProgress: 'See progress',
    addNote: 'Add note',
    close: 'Close',
    index: /See all exercises/,
    exit: 'Leave without saving',
    exitTitle: 'Leave without saving?',
    keep: 'Keep training',
    next: 'Next exercise',
    previous: 'Previous exercise',
    bodyWeight: 'Body weight',
    mark: (set, name) => `Mark set ${set} of ${name}`,
    weight: (name, set) => `${name}, set ${set}, weight in kilograms`,
    reps: (name, set) => new RegExp(`^${name}, set ${set}, reps`),
    resume: 'Resume',
    rest: 'Rest',
    restart: 'Restart rest',
    total: 'Total time',
    finish: 'Finish',
    finishWorkout: 'Finish workout',
    save: /^Save workout/,
    saved: 'Workout saved',
    later: 'Not now',
    update: 'Update gymdiary',
    elsewhere: 'gymdiary is open in another window',
    useHere: 'Use here',
    addDay: 'Add day',
    doneToday: /^Done today/,
    firstTitle: 'How many days do you train?',
    useRoutine: name => `Use this routine: ${name}`,
    viewRoutine: name => `View ${name}`,
    routines: 'Routines',
    newPlan: 'New plan',
    createOwn: 'Create my own',
    upperLower: 'Upper/Lower',
    pushPullLegs: 'Push/Pull/Legs',
    recommended: 'Recommended',
    firstWorkout: /^Your first workout/,
    firstHint: "Today you type the weight and reps. Next time, they'll be filled in for you.",
  },
};

const PURPLE = '#a855f7';

const done = (weight, reps = '8') => ({ weight, reps, done: true });

const three = (weight, reps) => ({ 1: done(weight, reps), 2: done(weight, reps), 3: done(weight, reps) });

const exercise = (id, name, extra = {}) => ({ id, name, sets: 3, reps: '8', ...extra });

const plansOf = ({ plan, otherPlan, days, names }) => ({
  activePlanId: 'plan1',
  plans: [
    {
      id: 'plan1',
      name: plan,
      days: [
        {
          id: 'day1',
          label: days[0],
          color: '#22c55e',
          exercises: [
            exercise('squat', names.squat),
            exercise('pullup', names.pullup, { allowBW: true, rest: 900 }),
            exercise('curl', names.curl, { superset: 'A', reps: '12' }),
            exercise('tri', names.tri, { superset: 'A', allowBW: true, reps: '12' }),
          ],
        },
        { id: 'day2', label: days[1], color: PURPLE, exercises: [exercise('bench', names.bench)] },
        { id: 'day3', label: days[2], color: '#f97316', exercises: [] },
      ],
    },
    { id: 'plan2', name: otherPlan, days: [] },
  ],
});

const workoutOf = ({ names, note }, dayId, date, exercises) => ({
  planId: 'plan1',
  dayId,
  date: `${date}T18:00:00.000Z`,
  exercises,
  notes: dayId === 'day1' ? { squat: note } : {},
  unit: 'kg',
  names: Object.fromEntries(Object.keys(exercises).map(id => [id, names[id]])),
});

const sessionsOf = (t) => {
  const first = weight => ({
    squat: { 1: done(weight), 2: done(weight), 3: done(weight, '6') },
    pullup: { 1: done('PC'), 2: done('PC'), 3: done('102.5') },
    curl: three('14', '12'),
    tri: three('PC', '12'),
  });
  return [
    workoutOf(t, 'day1', '2026-11-09', first('60')),
    workoutOf(t, 'day2', '2026-11-10', { bench: three('50') }),
    workoutOf(t, 'day1', '2026-11-16', first('60')),
    workoutOf(t, 'day2', '2026-11-17', { bench: three('55') }),
    workoutOf(t, 'day1', '2026-11-23', first('62.5')),
    workoutOf(t, 'day2', '2026-11-24', { bench: three('60') }),
  ];
};

export const storedData = (lang, extra = {}) => ({
  'reps-version': '3',
  'reps-unit': 'kg',
  'reps-plans': JSON.stringify(plansOf(TEXTS[lang])),
  'reps-sessions': JSON.stringify(sessionsOf(TEXTS[lang])),
  ...extra,
});

export const defaultPlanData = lang => ({ 'reps-plans': JSON.stringify(defaultPlans(lang)) });

export const seed = async (page, entries) => {
  await page.evaluate((data) => {
    localStorage.clear();
    Object.entries(data).forEach(([key, value]) => localStorage.setItem(key, value));
  }, entries);
  await page.reload();
};

export const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });

export const chooseFullBody = async (page, lang) => {
  const t = TEXTS[lang];
  await button(page, t.useRoutine(t.plan)).click();
  await expect(button(page, t.start)).toBeVisible();
};

export const startDay = async (page, t, label) => {
  const upcoming = button(page, t.startNamed(label));
  if (await upcoming.count() > 0) {
    await upcoming.click();
  } else {
    const other = page.locator('.day-row').filter({ hasText: label });
    if (await other.count() > 0) await other.click();
    await button(page, t.start).click();
  }
  await expect(page.locator('.workout')).toBeVisible();
};

const offerInstall = (page) => page.evaluate(() => {
  window.dispatchEvent(Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: async () => {},
    userChoice: new Promise(() => {}),
  }));
});

export const walkScreens = async (page, lang, visit) => {
  const t = TEXTS[lang];
  const tap = name => button(page, name).click();
  const title = (name, level = 1) => expect(page.getByRole('heading', { level, name, exact: true })).toBeVisible();
  const dialog = page.locator('[role="dialog"], [role="alertdialog"]');
  const see = async (name, kind) => {
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.allSettled(document.getAnimations().map(animation => animation.finished));
    });
    await visit(name, kind);
  };
  const seeSheet = async (name, kind) => {
    await expect(dialog).toBeVisible();
    await see(name, kind);
  };
  const escape = async () => {
    await page.keyboard.press('Escape');
  };
  const closed = () => expect(dialog).toHaveCount(0);

  await page.clock.setFixedTime(NOW);
  await page.goto(`./${lang}/`);
  await see('portada', 'landing');
  await page.goto(`./${PRIVACY[lang]}`);
  await see('privacidad', 'landing');
  if (lang === 'en') {
    await page.goto(`./${ALTERNATIVE}`);
    await see('alternativa', 'landing');
  }

  await page.goto(`./app/${lang}/`);
  if (lang === 'en') await seeSheet('unidad', 'app');
  await seed(page, { 'reps-version': '4' });
  await title(t.update);
  await see('actualizar', 'app');

  await seed(page, { 'reps-version': '3', 'reps-unit': 'kg' });
  await title(t.firstTitle);
  await see('primera vez', 'app');
  await tap(t.viewRoutine(t.upperLower));
  await title(t.upperLower);
  await see('una rutina', 'app');
  await tap(t.routines);
  await title(t.firstTitle);

  await seed(page, storedData(lang));
  await expect(button(page, t.start)).toBeVisible();
  await see('hoy', 'app');

  await tap(t.progress);
  await title(t.progress);
  await see('progreso', 'app');
  await page.getByRole('combobox', { name: t.exercise }).selectOption('day2:bench');
  await expect(page.locator('.progress-change.up')).toBeVisible();
  await see('progreso en morado', 'app');
  await page.locator('button.recent-row').first().click();
  await seeSheet('corregir', 'app');
  await tap(t.removeWorkout);
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await see('confirmar borrado', 'app');
  await escape();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await escape();
  await closed();
  await page.getByRole('combobox', { name: t.exercise }).selectOption('day1:pullup');
  await page.locator('button.recent-row').first().click();
  await seeSheet('corregir con peso corporal', 'app');
  await escape();
  await closed();
  await tap(t.allWorkouts);
  await title(t.allTitle);
  await see('todos los entrenos', 'app');
  await page.locator('button.workout-row').first().click();
  await seeSheet('un entreno', 'app');
  await dialog.locator('button.recent-row').first().click();
  await expect(dialog.locator('.edit-sets')).toBeVisible();
  await seeSheet('corregir desde un entreno', 'app');
  await escape();
  await expect(dialog.locator('.edit-sets')).toHaveCount(0);
  await escape();
  await closed();
  await tap(t.allBack);
  await title(t.progress);

  await tap(t.plans);
  await title(t.plans);
  await see('planes', 'app');
  await tap(t.newPlan);
  await title(t.firstTitle);
  await see('nuevo plan', 'app');
  await tap(t.plans);
  await title(t.plans);
  await tap(t.planMenu(t.plan));
  await seeSheet('menú del plan', 'app');
  await escape();
  await closed();
  await tap(t.editPlan(t.plan));
  await expect(page.locator('#plan-name')).toBeVisible();
  await see('editor del plan', 'app');
  await tap(new RegExp(`^${t.days[0]} `));
  await expect(page.locator('#day-label')).toBeVisible();
  await see('editor del día', 'app');
  await tap(new RegExp(`^2 ${t.names.pullup} `));
  await expect(page.locator('#ex-name')).toBeVisible();
  await see('editor del ejercicio', 'app');
  const sets = page.locator('input.mini-stepper-input');
  await sets.fill('100');
  await see('editor del ejercicio con 100 series', 'app');
  await sets.fill('3');
  await tap(t.days[0]);
  await tap(t.plan);
  const imported = plansOf(t).plans[0];
  imported.days[0] = { ...imported.days[0], label: t.importedDay, exercises: imported.days[0].exercises.slice(0, 2) };
  await page.locator('input[type="file"]').setInputFiles({
    name: 'plan.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ app: 'reps', kind: 'plan', version: 3, plan: imported })),
  });
  await title(t.review);
  await see('revisar cambios', 'app');
  await button(page, t.cancel).click();
  await tap(t.plans);
  await tap(t.today);

  await startDay(page, t, t.days[0]);
  await see('entreno', 'workout');
  await tap(t.more(t.names.squat));
  await seeSheet('más', 'workout');
  await tap(t.seeProgress);
  await seeSheet('progreso del ejercicio', 'workout');
  await tap(t.close);
  await closed();
  await tap(t.more(t.names.squat));
  await tap(t.addNote);
  await seeSheet('nota', 'workout');
  await tap(t.close);
  await closed();
  await tap(t.index);
  await seeSheet('índice', 'workout');
  await escape();
  await closed();
  await tap(t.exit);
  await seeSheet('salir', 'workout');
  await escape();
  await closed();
  await page.getByRole('textbox', { name: t.weight(t.names.squat, 1) }).fill('65');
  await tap(t.mark(1, t.names.squat));
  await see('serie marcada', 'workout');
  await tap(t.next);
  await title(t.names.pullup);
  await tap(t.bodyWeight);
  await see('peso corporal', 'workout');
  await tap(t.next);
  await title(t.names.curl, 2);
  await see('superserie', 'workout');
  await page.getByRole('spinbutton', { name: t.reps(t.names.curl, 1) }).fill('');
  await tap(t.mark(1, t.names.curl));
  await expect(page.locator('.exercise.missing')).toBeVisible();
  await see('falta un dato', 'workout');

  await page.reload();
  await seeSheet('retomar', 'workout');
  await tap(t.resume);
  await closed();
  await tap(t.finish);
  await expect(button(page, t.save)).toBeVisible();
  await see('resumen', 'workout');
  await offerInstall(page);
  await tap(t.save);
  await title(t.saved);
  await see('guardado', 'workout');
  await tap(t.later);

  await startDay(page, t, t.days[1]);
  await tap(t.more(t.names.bench));
  await tap(t.seeProgress);
  await expect(page.locator('.sheet .progress-change.up')).toBeVisible();
  await seeSheet('progreso en una hoja morada', 'workout');
};

export const inspect = (page) => page.evaluate(() => {
  const modal = document.querySelector('[aria-modal="true"]');
  const root = modal ?? document.body;
  const page = document.documentElement;
  const shown = el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.closest('.sr-only');
  const named = el => (el.getAttribute('aria-label') || el.textContent.trim() || el.id || el.className).slice(0, 40);
  const find = selector => [...root.querySelectorAll(selector)].filter(shown);

  const controls = find('button, a[href], input, select, textarea').map((el) => {
    const { width, height } = el.getBoundingClientRect();
    return { name: named(el), width: Math.round(width * 10) / 10, height: Math.round(height * 10) / 10 };
  });

  const texts = new Set(find('input, select, textarea'));
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const parent = walker.currentNode.parentElement;
    if (walker.currentNode.textContent.trim() && !parent.closest('script, style, option') && shown(parent)) texts.add(parent);
  }
  const small = [...texts]
    .filter(el => parseFloat(getComputedStyle(el).fontSize) < 14)
    .map(el => `${named(el)}: ${getComputedStyle(el).fontSize}`);

  const textWidth = (input, text) => {
    const style = getComputedStyle(input);
    const probe = document.createElement('span');
    ['fontFamily', 'fontSize', 'fontWeight', 'fontVariantNumeric', 'letterSpacing'].forEach((name) => { probe.style[name] = style[name]; });
    probe.style.position = 'absolute';
    probe.style.whiteSpace = 'pre';
    probe.textContent = text;
    document.body.append(probe);
    const { width } = probe.getBoundingClientRect();
    probe.remove();
    return width;
  };
  const clipped = [
    ...find('input.set-input, input.mini-stepper-input').filter(el => textWidth(el, el.value || el.placeholder) > el.clientWidth + 0.5),
    ...find('.tile-value, .stat-value, .set-input.pc, .pc-btn, .page-title, .hero-title, .summary-title, .exercise-title, .mini-stepper-value')
      .filter(el => el.scrollWidth > el.clientWidth + 1),
  ].map(el => `${el.className}: ${el.value ?? el.textContent}`);

  const spilling = find('*')
    .filter(el => !el.closest('svg, .barbell'))
    .filter((el) => {
      const { left, right } = el.getBoundingClientRect();
      const outside = right > page.clientWidth + 0.5 || left < -0.5;
      const style = getComputedStyle(el);
      const overflows = el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1
        && style.overflowX === 'visible' && !el.matches('input, select, textarea, .color-chip, .color-row, .switch');
      const bleeds = [...el.querySelectorAll('*')].some(child => parseFloat(getComputedStyle(child).marginLeft) < 0 || parseFloat(getComputedStyle(child).marginRight) < 0);
      return outside || (overflows && !bleeds);
    })
    .map(el => `${el.tagName.toLowerCase()}.${el.className}: ${named(el)}`);

  return {
    controls,
    small,
    clipped,
    spilling,
    sideways: Math.max(page.scrollWidth - page.clientWidth, modal ? modal.scrollWidth - modal.clientWidth : 0),
    mains: document.querySelectorAll('main').length,
    headings: [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].map(heading => Number(heading.tagName[1])),
    modal: !!modal,
  };
});

export const headerClashes = (page) => page.evaluate(() => {
  const header = document.querySelector('.workout-top');
  if (!header) return [];
  const parts = ['.round-btn', '.rest-time', '.rest-restart', '.workout-total', '.pill-btn']
    .map(selector => ({ selector, box: header.querySelector(selector).getBoundingClientRect() }));
  const spill = parts
    .filter(({ box }) => box.left < 0 || box.right > document.documentElement.clientWidth)
    .map(({ selector }) => `${selector} fuera`);
  const overlap = parts.flatMap((a, i) => parts.slice(i + 1)
    .filter(b => Math.min(a.box.right, b.box.right) - Math.max(a.box.left, b.box.left) > 0.5
      && Math.min(a.box.bottom, b.box.bottom) - Math.max(a.box.top, b.box.top) > 2.5)
    .map(b => `${a.selector} sobre ${b.selector}`));
  return [...spill, ...overlap];
});

export const screenProblems = async (page, name, kind) => {
  const found = await inspect(page);
  const smallest = kind === 'workout' ? 48 : 44;
  const jumps = found.headings.some((level, i) => i > 0 && level - found.headings[i - 1] > 1);
  const titles = found.headings.filter(level => level === 1).length;
  return [
    ...found.controls
      .filter(({ width, height }) => Math.min(width, height) < smallest - 0.05)
      .map(control => `mide ${control.width} × ${control.height}: ${control.name}`),
    ...(kind === 'landing' ? [] : found.small.map(text => `letra pequeña: ${text}`)),
    ...found.clipped.map(text => `cortado: ${text}`),
    ...found.spilling.map(text => `se sale: ${text}`),
    ...(found.sideways === 0 ? [] : [`desplazamiento lateral: ${found.sideways}`]),
    ...(found.mains === 1 ? [] : [`zonas principales: ${found.mains}`]),
    ...(jumps || (!found.modal && (found.headings[0] !== 1 || titles !== 1)) ? [`títulos: ${found.headings.join(' ')}`] : []),
    ...(await headerClashes(page)),
  ].map(problem => `${name}: ${problem}`);
};

export const spilledTiles = (page) => page.locator('.tile-value').evaluateAll(values => values.filter((value) => {
  const range = document.createRange();
  range.selectNodeContents(value);
  const text = range.getBoundingClientRect();
  const box = value.getBoundingClientRect();
  return text.left < box.left - 0.5 || text.right > box.right + 0.5;
}).map(value => value.textContent));

export const checkFootClear = async (page, lang) => {
  const t = TEXTS[lang];
  const step = page.locator('.set-check[aria-current="step"]');
  const underFoot = target => async () => {
    const box = await target.boundingBox();
    const foot = await page.locator('.workout-foot').boundingBox();
    return Math.max(0, Math.round(box.y + box.height - foot.y));
  };
  await page.goto(`./app/${lang}/`);
  await seed(page, storedData(lang));
  await startDay(page, t, t.days[0]);
  for (let set = 0; set < 6; set++) await step.click();
  await expect(page.getByRole('heading', { level: 2, name: t.names.curl, exact: true })).toBeVisible();

  await button(page, t.mark(1, t.names.curl)).click();
  const next = button(page, t.mark(1, t.names.tri));
  await expect(next).toBeFocused();
  await expect.poll(underFoot(next), 'el ✓ que toca en la superserie').toBe(0);

  for (let set = 0; set < 5; set++) await step.click();
  await expect(button(page, t.finishWorkout)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  const last = button(page, t.mark(3, t.names.tri));
  await expect(last).toBeFocused();
  await expect.poll(underFoot(last), 'el último ✓ al volver con Mayús+Tab').toBe(0);
};

export const checkLongTimes = async (page, lang) => {
  const t = TEXTS[lang];
  const start = NOW.getTime() + 60_000;
  const at = async (seconds) => {
    await page.clock.setSystemTime(start + (seconds - 1) * 1000);
    await page.clock.runFor(1000);
  };
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const headerHeight = () => page.locator('.workout-top').evaluate(header => header.getBoundingClientRect().height);
  const restartTakesTaps = () => button(page, t.restart).evaluate((restart) => {
    const { left, width, top, bottom } = restart.getBoundingClientRect();
    return [top + 1, bottom - 1].every(y => restart.contains(document.elementFromPoint(left + width / 2, y)));
  });
  await page.clock.install({ time: NOW });
  await page.goto(`./app/${lang}/`);
  await seed(page, storedData(lang));
  await expect(button(page, t.start)).toBeVisible();
  await page.clock.pauseAt(start);
  await startDay(page, t, t.days[0]);
  await button(page, t.mark(1, t.names.squat)).click();
  const rest = page.getByRole('timer', { name: t.rest, exact: true });
  await at(5);
  await expect(rest).toHaveText('00:05');
  const height = await headerHeight();
  expect(await restartTakesTaps(), '00:05').toBe(true);
  for (const [seconds, shown] of [[3600, '1:00:00'], [36_000, '10:00:00']]) {
    await at(seconds);
    await expect(rest).toHaveText(shown);
    await expect(page.getByRole('timer', { name: t.total, exact: true })).toHaveText(shown);
    expect(await headerClashes(page), shown).toEqual([]);
    expect(await headerHeight(), shown).toBe(height);
    expect(await restartTakesTaps(), shown).toBe(true);
    expect(await sideways(), shown).toBe(0);
    await expect(button(page, t.finish)).toBeInViewport({ ratio: 1 });
    await expect(button(page, t.exit)).toBeInViewport({ ratio: 1 });
  }
  await at(5);
  await button(page, t.finish).click();
  const time = page.locator('.tile [role="timer"]');
  const listTop = async () => (await page.locator('.summary-list').boundingBox()).y;
  await expect(time).toHaveText('00:05');
  const top = await listTop();
  for (const [seconds, shown] of [[3905, '1:05:05'], [21_599, '5:59:59']]) {
    await at(seconds);
    await expect(time).toHaveText(shown);
    expect(await spilledTiles(page), shown).toEqual([]);
    expect(await sideways(), shown).toBe(0);
    expect(await listTop(), shown).toBe(top);
    const save = await page.getByRole('button', { name: t.save }).boundingBox();
    expect(save.x + save.width, shown).toBeLessThanOrEqual(page.viewportSize().width);
  }
};

const AXE = {
  runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] },
  rules: { 'label-content-name-mismatch': { enabled: true } },
};

export const runAxe = async (page) => {
  await page.evaluate(axe.source);
  return page.evaluate(async (options) => {
    const { passes, violations } = await window.axe.run(document, options);
    return {
      checked: [...passes, ...violations].map(rule => rule.id),
      violations: violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target.join(' ')).join(' | ')}`),
    };
  }, AXE);
};
