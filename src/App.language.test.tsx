import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App.tsx';
import { createBackup } from './lib/backup.ts';
import { DEFAULT_PLANS, defaultPlans } from './data/plan.ts';
import type { Session, Wip } from './lib/types.ts';

const session = (weight: string): Session => ({
  planId: 'plan1',
  dayId: 'day1',
  date: '2026-10-01T10:00:00.000Z',
  exercises: { squat: { 1: { weight, reps: '8', done: true } } },
  notes: {},
});

const seed = (sessions: Session[]) => {
  localStorage.setItem('reps-version', '3');
  localStorage.setItem('reps-sessions', JSON.stringify(sessions));
};

const storedSessions = () => JSON.parse(localStorage.getItem('reps-sessions')!) as Session[];

const pickUnit = async (user: UserEvent, name: 'Kilograms (kg)' | 'Pounds (lb)') => {
  await user.click(await screen.findByRole('button', { name }));
};

const useFullBody = async (user: UserEvent) => {
  await user.click(await screen.findByRole('button', { name: 'Use this routine: Full Body' }));
};

const seedPlans = (lang: 'es' | 'en') => localStorage.setItem('reps-plans', JSON.stringify(defaultPlans(lang)));

const weightField = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Squat, set 1, weight in pounds' });

beforeEach(() => {
  localStorage.clear();
});

describe('App en español', () => {
  it('sin datos abre la pantalla de primera vez sin preguntar la unidad y guarda el idioma', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem('reps-lang')).toBe('es');
    expect(localStorage.getItem('reps-unit')).toBeNull();
  });
});

describe('App en inglés · primera vez', () => {
  it('pregunta la unidad antes de nada y no se puede saltar', async () => {
    const user = userEvent.setup();
    render(<App lang="en" />);
    const dialog = await screen.findByRole('dialog', { name: 'Do you lift in kilograms or pounds?' });
    expect(dialog.textContent).toContain('You can change it anytime in Plans.');
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Do you lift in kilograms or pounds?' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'How many days do you train?' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Start workout' })).toBeNull();
    expect(localStorage.getItem('reps-lang')).toBe('en');
    expect(localStorage.getItem('reps-unit')).toBeNull();
  });

  it('mientras pregunta la unidad ya enseña la marca como enlace a la portada', async () => {
    render(<App lang="en" />);
    await screen.findByRole('dialog', { name: 'Do you lift in kilograms or pounds?' });
    expect(screen.getByRole('link', { name: 'gymdiary', hidden: true }).getAttribute('href')).toBe('/en/');
  });

  it('elegir lb la guarda y sigue a Today', async () => {
    const user = userEvent.setup();
    render(<App lang="en" />);
    await pickUnit(user, 'Pounds (lb)');
    await useFullBody(user);
    expect(await screen.findByRole('button', { name: 'Start workout' })).toBeTruthy();
    expect(localStorage.getItem('reps-unit')).toBe('lb');
    expect(screen.getByRole('heading', { level: 2, name: 'Day 1' })).toBeTruthy();
  });

  it('elegir kg la guarda', async () => {
    const user = userEvent.setup();
    render(<App lang="en" />);
    await pickUnit(user, 'Kilograms (kg)');
    await useFullBody(user);
    expect(await screen.findByRole('button', { name: 'Start workout' })).toBeTruthy();
    expect(localStorage.getItem('reps-unit')).toBe('kg');
  });

  it('con la unidad ya elegida no vuelve a preguntar', async () => {
    localStorage.setItem('reps-unit', 'lb');
    render(<App lang="en" />);
    expect(await screen.findByRole('heading', { name: 'How many days do you train?' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('la rutina Full Body sale en inglés', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-unit', 'kg');
    render(<App lang="en" />);
    await useFullBody(user);
    expect(await screen.findByText('Bench press')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Full Body' })).toBeTruthy();
  });
});

describe('App en inglés · entreno en lb', () => {
  const startDay1 = async (user: UserEvent) => {
    seed([session('62.5')]);
    localStorage.setItem('reps-unit', 'lb');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: /^Day 1/ }));
    await user.click(screen.getByRole('button', { name: 'Start workout' }));
  };

  const markAndSave = async (user: UserEvent) => {
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
  };

  const chooseInPlans = async (user: UserEvent, unit: 'kg' | 'lb') => {
    await user.click(screen.getByRole('button', { name: 'Plans' }));
    await user.click(within(screen.getByRole('group', { name: 'Weight units' })).getByRole('button', { name: unit }));
    await user.click(screen.getByRole('button', { name: 'Today' }));
  };

  it('enseña en lb lo guardado en kg y la cabecera dice lb', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    expect(weightField().value).toBe('137.5');
    expect(document.querySelector('.sets-head')!.textContent).toContain('lb');
  });

  it('marcar sin tocar el campo guarda en lb sin redondear, con la unidad y los nombres', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await markAndSave(user);
    const saved = storedSessions().at(-1)!;
    expect(saved.exercises.squat[1].weight).toBe('137.7889138655485');
    expect(saved.unit).toBe('lb');
    expect(saved.names!.squat).toBe('Squat');
    expect(storedSessions()[0]).toEqual(session('62.5'));
  });

  it('escribir 140 guarda 140 lb', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await user.clear(weightField());
    await user.type(weightField(), '140');
    expect(weightField().value).toBe('140');
    await markAndSave(user);
    const saved = storedSessions().at(-1)!;
    expect(saved.exercises.squat[1].weight).toBe('140');
    expect(saved.unit).toBe('lb');
    expect(saved.names!.squat).toBe('Squat');
  });

  it('repetir dos veces y volver a kg enseña el peso de siempre, sin subidas', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await markAndSave(user);
    await user.click(await screen.findByRole('button', { name: 'Repeat this day' }));
    expect(weightField().value).toBe('137.5');
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    expect(document.querySelector('.summary-head .badge')).toBeNull();
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
    await chooseInPlans(user, 'kg');
    await user.click(await screen.findByRole('button', { name: 'Repeat this day' }));
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Squat, set 1, weight in kilograms' });
    expect(field.value).toBe('62.5');
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    expect(screen.getByText('62.5 kg × 8')).toBeTruthy();
    expect(document.querySelector('.summary-head .badge')).toBeNull();
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
    expect(storedSessions().map(s => s.exercises.squat[1].weight)).toEqual(['62.5', '137.7889138655485', '137.7889138655485', '62.5']);
    expect(storedSessions().map(s => s.unit)).toEqual([undefined, 'lb', 'lb', 'kg']);
  });

  it('un entreno apuntado en lb llega a kg ya convertido', async () => {
    const user = userEvent.setup();
    seed([{ ...session('140'), unit: 'lb' }]);
    localStorage.setItem('reps-unit', 'kg');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: /^Day 1/ }));
    expect(screen.getByText('63.5 kg')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Start workout' }));
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Squat, set 1, weight in kilograms' }).value).toBe('63.5');
    await markAndSave(user);
    const saved = storedSessions().at(-1)!;
    expect(saved.exercises.squat[1].weight).toBe('63.5029318');
    expect(saved.unit).toBe('kg');
  });

  it('al volver a kg el campo enseña el peso redondeado y marcar sin tocar guarda el original', async () => {
    const user = userEvent.setup();
    seed([session('63.5029318')]);
    localStorage.setItem('reps-unit', 'kg');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: /^Day 1/ }));
    await user.click(screen.getByRole('button', { name: 'Start workout' }));
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Squat, set 1, weight in kilograms' });
    expect(field.value).toBe('63.5');
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
    expect(storedSessions().at(-1)!.exercises.squat[1].weight).toBe('63.5029318');
  });

  it('el resumen no inventa una subida al repetir el peso convertido', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    expect(screen.getByText('137.5 lb × 8')).toBeTruthy();
    expect(document.querySelector('.summary-head .badge')).toBeNull();
  });

  it('el resumen enseña la subida en lb', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await user.clear(weightField());
    await user.type(weightField(), '145');
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    expect(document.querySelector('.summary-head .badge.outline')!.textContent).toBe('+7.5 lb');
    expect(document.querySelector('.summary-head .badge:not(.outline)')!.textContent).toBe('Record');
  });
});

describe('App · entreno sin terminar y unidad', () => {
  const storedWip = () => JSON.parse(localStorage.getItem('reps-wip')!) as Wip;

  const seedWip = (weight: string, extra: Partial<Wip> = {}) => localStorage.setItem('reps-wip', JSON.stringify({
    planId: 'plan1',
    dayId: 'day1',
    workout: { squat: { 1: { weight, reps: '8', done: false } } },
    notes: {},
    startedAt: Date.now(),
    ...extra,
  }));

  const resume = async (user: UserEvent) => {
    await user.click(await screen.findByRole('button', { name: 'Resume' }));
  };

  const finishAndSave = async (user: UserEvent) => {
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
  };

  it('el que dejó la versión anterior en kg se retoma en lb y se guarda en lb', async () => {
    const user = userEvent.setup();
    seed([]);
    seedWip('62.5');
    render(<App lang="en" />);
    await pickUnit(user, 'Pounds (lb)');
    await resume(user);
    expect(weightField().value).toBe('137.5');
    expect(storedWip().unit).toBeUndefined();
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    expect(storedWip().unit).toBe('lb');
    expect(storedWip().workout.squat[1].weight).toBe('137.7889138655485');
    await finishAndSave(user);
    expect(storedSessions().at(-1)!).toMatchObject({ unit: 'lb', exercises: { squat: { 1: { weight: '137.7889138655485' } } } });
  });

  it('uno en lb se retoma en kg convertido', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-unit', 'kg');
    seedWip('140', { unit: 'lb' });
    render(<App lang="en" />);
    await resume(user);
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Squat, set 1, weight in kilograms' }).value).toBe('63.5');
    expect(storedWip().workout.squat[1].weight).toBe('140');
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    expect(storedWip()).toMatchObject({ unit: 'kg', workout: { squat: { 1: { weight: '63.5029318' } } } });
    await finishAndSave(user);
    expect(storedSessions().at(-1)!).toMatchObject({ unit: 'kg', exercises: { squat: { 1: { weight: '63.5029318' } } } });
  });

  it('empezar un entreno en lb ya lo guarda a medias en lb', async () => {
    const user = userEvent.setup();
    seed([session('62.5')]);
    localStorage.setItem('reps-unit', 'lb');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: /^Day 1/ }));
    await user.click(screen.getByRole('button', { name: 'Start workout' }));
    expect(storedWip()).toMatchObject({ unit: 'lb', workout: { squat: { 1: { weight: '137.7889138655485' } } } });
    await user.click(screen.getByRole('button', { name: /^Notes and progress for Squat/ }));
    await user.click(screen.getByRole('button', { name: 'Add note' }));
    await user.type(screen.getByRole('textbox', { name: 'Note for Squat' }), 'heavy');
    await user.click(screen.getByRole('button', { name: 'Save note' }));
    expect(storedWip()).toMatchObject({ unit: 'lb', notes: { squat: 'heavy' }, workout: { squat: { 1: { weight: '137.7889138655485' } } } });
  });
});

describe('App · cambiar de unidad en Planes', () => {
  it('cambia lo que se ve en Hoy sin reescribir lo guardado', async () => {
    const user = userEvent.setup();
    seed([session('62.5')]);
    localStorage.setItem('reps-unit', 'kg');
    render(<App />);
    await user.click(await screen.findByRole('button', { name: /^Día 1/ }));
    expect(await screen.findByText('62,5 kg')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Planes' }));
    const group = screen.getByRole('group', { name: 'Unidades de peso' });
    await user.click(group.querySelector('button:not(.on)') as HTMLElement);
    expect(localStorage.getItem('reps-unit')).toBe('lb');
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    await user.click(await screen.findByRole('button', { name: /^Día 1/ }));
    expect(await screen.findByText('137,5 lb')).toBeTruthy();
    expect(storedSessions()).toEqual([session('62.5')]);
  });

  it('no reescribe los entrenos guardados en ninguna de las dos unidades', async () => {
    const user = userEvent.setup();
    const stored = JSON.stringify([{ ...session('140'), unit: 'lb', names: { squat: 'Sentadilla' } }], null, 1);
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', stored);
    localStorage.setItem('reps-unit', 'kg');
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Planes' }));
    await user.click(screen.getByRole('button', { name: 'lb' }));
    await user.click(screen.getByRole('button', { name: 'kg' }));
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    await user.click(await screen.findByRole('button', { name: /^Día 1/ }));
    expect(screen.getByText('63,5 kg')).toBeTruthy();
    expect(localStorage.getItem('reps-sessions')).toBe(stored);
  });

  it('el selector marca la unidad activa y el idioma actual', async () => {
    const user = userEvent.setup();
    seedPlans('es');
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Planes' }));
    expect(screen.getByRole('button', { name: 'kg' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByRole('button', { name: 'lb' }).getAttribute('aria-pressed')).toBe('false');
    const spanish = screen.getByRole('link', { name: 'Español' });
    expect(spanish.getAttribute('aria-current')).toBe('true');
    expect(spanish.getAttribute('href')).toBe('/app/es/');
    expect(screen.getByRole('link', { name: 'English' }).getAttribute('href')).toBe('/app/en/');
  });

  it('elegir el otro idioma lo guarda', async () => {
    const user = userEvent.setup();
    seedPlans('es');
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Planes' }));
    const english = screen.getByRole('link', { name: 'English' });
    english.addEventListener('click', e => e.preventDefault());
    await user.click(english);
    expect(localStorage.getItem('reps-lang')).toBe('en');
  });
});

describe('App · copia con unidad', () => {
  const upload = (container: HTMLElement, data: unknown) => {
    const file = new File([JSON.stringify(data)], 'backup.json', { type: 'application/json' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
  };

  it('importar una copia con unidad la aplica', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-unit', 'kg');
    seedPlans('en');
    const { container } = render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: 'Plans' }));
    upload(container, createBackup(DEFAULT_PLANS, [session('60')], new Date(), 'lb'));
    await user.click(await screen.findByRole('button', { name: 'Replace' }));
    expect(await screen.findByText('✓ Data imported')).toBeTruthy();
    expect(localStorage.getItem('reps-unit')).toBe('lb');
  });

  it('importar una copia sin unidad no cambia la que hay', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-unit', 'lb');
    seedPlans('en');
    const { container } = render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: 'Plans' }));
    upload(container, createBackup(DEFAULT_PLANS, [session('60')], new Date()));
    await user.click(await screen.findByRole('button', { name: 'Replace' }));
    expect(await screen.findByText('✓ Data imported')).toBeTruthy();
    expect(localStorage.getItem('reps-unit')).toBe('lb');
  });
});

describe('App en inglés · corregir un entreno en kg viéndolo en lb', () => {
  const older = { ...session('62.5'), date: '2026-11-16T10:00:00.000Z', unit: 'kg' as const };
  const newer: Session = {
    ...session('62.5'),
    date: '2026-11-23T10:00:00.000Z',
    unit: 'kg',
    exercises: { squat: { 1: { weight: '62.5', reps: '8', done: true }, 2: { weight: '62.5', reps: '8', done: true } } },
  };

  const openNewest = async (user: UserEvent) => {
    seed([older, newer]);
    localStorage.setItem('reps-unit', 'lb');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: 'Progress' }));
    await user.click(screen.getByRole('button', { name: /^Mon, Nov 23/ }));
  };

  it('guarda en kg lo cambiado y deja lo demás con su texto', async () => {
    const user = userEvent.setup();
    await openNewest(user);
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Squat, set 2, weight in pounds' });
    expect(field.value).toBe('137.5');
    await user.clear(field);
    await user.type(field, '140');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('✓ Workout updated')).toBeTruthy();
    expect(storedSessions()).toEqual([
      older,
      { ...newer, exercises: { squat: { 1: newer.exercises.squat[1], 2: { weight: '63.5029318', reps: '8', done: true } } } },
    ]);
  });

  it('corrige un entreno recién guardado en lb', async () => {
    const user = userEvent.setup();
    seed([older]);
    localStorage.setItem('reps-unit', 'lb');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: /^Day 1/ }));
    await user.click(screen.getByRole('button', { name: 'Start workout' }));
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
    await user.click(await screen.findByRole('button', { name: 'Progress' }));
    await user.click(document.querySelector<HTMLElement>('button.recent-row')!);
    const reps = screen.getByRole('spinbutton', { name: /^Squat, set 1, reps/ });
    await user.clear(reps);
    await user.type(reps, '6');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('✓ Workout updated')).toBeTruthy();
    expect(storedSessions()).toHaveLength(2);
    expect(storedSessions()[0]).toEqual(older);
    expect(storedSessions()[1]).toMatchObject({ unit: 'lb', exercises: { squat: { 1: { weight: '137.7889138655485', reps: '6' } } } });
  });

  it('cerrar sin guardar no escribe', async () => {
    const user = userEvent.setup();
    await openNewest(user);
    const before = localStorage.getItem('reps-sessions');
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(localStorage.getItem('reps-sessions')).toBe(before);
  });

  it('borra el entreno', async () => {
    const user = userEvent.setup();
    await openNewest(user);
    await user.click(screen.getByRole('button', { name: 'Delete the whole workout (1 exercise, 2 sets)' }));
    await user.click(screen.getByRole('button', { name: 'Delete workout' }));
    expect(await screen.findByText('Workout deleted')).toBeTruthy();
    expect(storedSessions()).toEqual([older]);
  });

  it('desde todos los entrenos corrige un ejercicio borrado en lb sin tocar los demás', async () => {
    const user = userEvent.setup();
    const dropped: Session = {
      ...newer,
      date: '2025-11-17T10:00:00.000Z',
      exercises: { gone: { 1: { weight: '62.5', reps: '8', done: true }, 2: { weight: '62.5', reps: '8', done: true } } },
      names: { gone: 'Leg press' },
    };
    seed([older, dropped, newer]);
    localStorage.setItem('reps-unit', 'lb');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: 'Progress' }));
    await user.click(screen.getByRole('button', { name: 'All workouts (3)' }));
    await user.click(screen.getByRole('button', { name: /^Mon, Nov 17 · Day 1/ }));
    expect(screen.getByRole('dialog').querySelector('.kicker')!.textContent).toContain('Full Body');
    await user.click(screen.getByRole('button', { name: 'Leg press 137.5 lb × 8 · 8' }));
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Leg press, set 2, weight in pounds' });
    await user.clear(field);
    await user.type(field, '140');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByText('✓ Workout updated')).toBeTruthy();
    expect(storedSessions().map(saved => JSON.stringify(saved))).toEqual([
      older,
      { ...dropped, exercises: { gone: { 1: dropped.exercises.gone[1], 2: { weight: '63.5029318', reps: '8', done: true } } } },
      newer,
    ].map(saved => JSON.stringify(saved)));
  });

  it('descartar el entreno sin terminar pregunta en inglés', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-unit', 'lb');
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'plan1', dayId: 'day1', workout: { squat: { 1: { weight: '140', reps: '8', done: true } } }, notes: {}, startedAt: 1, unit: 'lb',
    }));
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: 'Discard' }));
    const confirm = await screen.findByRole('alertdialog', { name: 'Discard the workout?' });
    expect(confirm.textContent).toContain('This workout will be lost, with 1 set marked.');
    await user.click(within(confirm).getByRole('button', { name: 'Discard' }));
    expect(await screen.findByRole('button', { name: 'Start workout' })).toBeTruthy();
    expect(localStorage.getItem('reps-wip')).toBeNull();
  });
});
