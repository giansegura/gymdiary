import { fireEvent, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import App from './App.tsx';
import { createBackup } from './lib/backup.ts';
import { DEFAULT_PLANS } from './data/plan.ts';
import type { Session } from './lib/types.ts';

const session = (weight: string): Session => ({
  planId: 'plan1',
  dayId: 'day1',
  date: '2026-10-01T10:00:00.000Z',
  exercises: { squat: { 1: { weight, reps: '8', done: true } } },
  notes: {},
});

const seed = (sessions: Session[]) => {
  localStorage.setItem('reps-version', '2');
  localStorage.setItem('reps-sessions', JSON.stringify(sessions));
};

const storedSessions = () => JSON.parse(localStorage.getItem('reps-sessions')!) as Session[];

const pickUnit = async (user: UserEvent, name: 'Kilograms (kg)' | 'Pounds (lb)') => {
  await user.click(await screen.findByRole('button', { name }));
};

const weightField = () => screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Squat, set 1, weight in pounds' });

beforeEach(() => {
  localStorage.clear();
});

describe('App en español', () => {
  it('no pregunta la unidad y guarda el idioma', async () => {
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Empezar entreno' })).toBeTruthy();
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
    expect(screen.queryByRole('button', { name: 'Start workout' })).toBeNull();
    expect(localStorage.getItem('reps-lang')).toBe('en');
    expect(localStorage.getItem('reps-unit')).toBeNull();
  });

  it('elegir lb la guarda y sigue a Today', async () => {
    const user = userEvent.setup();
    render(<App lang="en" />);
    await pickUnit(user, 'Pounds (lb)');
    expect(await screen.findByRole('button', { name: 'Start workout' })).toBeTruthy();
    expect(localStorage.getItem('reps-unit')).toBe('lb');
    expect(screen.getByRole('heading', { level: 2, name: 'Day 1' })).toBeTruthy();
  });

  it('elegir kg la guarda', async () => {
    const user = userEvent.setup();
    render(<App lang="en" />);
    await pickUnit(user, 'Kilograms (kg)');
    expect(await screen.findByRole('button', { name: 'Start workout' })).toBeTruthy();
    expect(localStorage.getItem('reps-unit')).toBe('kg');
  });

  it('con la unidad ya elegida no vuelve a preguntar', async () => {
    localStorage.setItem('reps-unit', 'lb');
    render(<App lang="en" />);
    expect(await screen.findByRole('button', { name: 'Start workout' })).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('usa el plan de ejemplo en inglés', async () => {
    localStorage.setItem('reps-unit', 'kg');
    render(<App lang="en" />);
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

  it('enseña en lb lo guardado en kg y la cabecera dice lb', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    expect(weightField().value).toBe('137.5');
    expect(document.querySelector('.sets-head')!.textContent).toContain('lb');
  });

  it('marcar sin tocar el campo guarda los kg originales', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
    const saved = storedSessions().at(-1)!;
    expect(saved.exercises.squat[1].weight).toBe('62.5');
  });

  it('escribir 140 guarda 63.5029318 kg', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await user.clear(weightField());
    await user.type(weightField(), '140');
    expect(weightField().value).toBe('140');
    await user.click(screen.getByRole('button', { name: 'Mark set 1 of Squat' }));
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    await user.click(screen.getByRole('button', { name: /^Save workout/ }));
    expect(storedSessions().at(-1)!.exercises.squat[1].weight).toBe('63.5029318');
  });

  it('al volver a kg el campo enseña el peso redondeado y marcar sin tocar guarda el original', async () => {
    const user = userEvent.setup();
    seed([session('63.5029318')]);
    localStorage.setItem('reps-unit', 'kg');
    render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: /^Day 1/ }));
    await user.click(screen.getByRole('button', { name: 'Start workout' }));
    const field = screen.getByRole<HTMLInputElement>('spinbutton', { name: 'Squat, set 1, weight in kilograms' });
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
    expect(document.querySelector('.summary-head .badge')!.textContent).toBe('+7.5 lb');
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

  it('el selector marca la unidad activa y el idioma actual', async () => {
    const user = userEvent.setup();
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
    const { container } = render(<App lang="en" />);
    await user.click(await screen.findByRole('button', { name: 'Plans' }));
    upload(container, createBackup(DEFAULT_PLANS, [session('60')], new Date()));
    await user.click(await screen.findByRole('button', { name: 'Replace' }));
    expect(await screen.findByText('✓ Data imported')).toBeTruthy();
    expect(localStorage.getItem('reps-unit')).toBe('lb');
  });
});
