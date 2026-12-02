import { randomBytes } from 'node:crypto';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { createBackup } from './lib/backup.ts';
import { DEFAULT_PLANS } from './data/plan.ts';
import { routinePlan } from './data/routines.ts';
import { decodeMove, encodeMove } from './lib/move.ts';
import { createPlanFile } from './lib/planFile.ts';
import type { PlanFile, PlansState, Session, Wip } from './lib/types.ts';

const corruptPlans = '{"activePlanId":"p1","plans":[{"id":"p1"}]}';

const storedPlans = () => JSON.parse(localStorage.getItem('reps-plans')!) as PlansState;

const openPlans = async (user: UserEvent) => {
  await user.click(await screen.findByRole('button', { name: 'Planes' }));
};

const openPlanEditor = async (user: UserEvent) => {
  await openPlans(user);
  await user.click(screen.getByRole('button', { name: 'Editar Full Body' }));
};

const startFirstDay = async (user: UserEvent) => {
  await user.click(await screen.findByRole('button', { name: 'Empezar entreno' }));
};

const startDay = async (user: UserEvent, label: string) => {
  await screen.findByRole('button', { name: 'Empezar entreno' });
  const other = screen.queryByRole('button', { name: new RegExp(`^${label}`) });
  if (other) await user.click(other);
  await user.click(screen.getByRole('button', { name: 'Empezar entreno' }));
};

const openSummary = async (user: UserEvent) => {
  await user.click(screen.getByRole('button', { name: 'Terminar' }));
};

const markSet = (user: UserEvent, set: number, exercise = 'Sentadilla') =>
  user.click(screen.getByRole('button', { name: `Marcar serie ${set} de ${exercise}` }));

const logSet = async (user: UserEvent, set: number, exercise = 'Sentadilla') => {
  await user.type(screen.getByRole('textbox', { name: `${exercise}, serie ${set}, peso en kilos` }), '60');
  await user.type(screen.getByRole('spinbutton', { name: new RegExp(`^${exercise}, serie ${set}, repeticiones`) }), '8');
  await markSet(user, set, exercise);
};

const nextUp = () => screen.getByRole('button', { current: 'step' }).getAttribute('aria-label');

const markNext = (user: UserEvent) => user.click(screen.getByRole('button', { current: 'step' }));

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('reps-plans', JSON.stringify(DEFAULT_PLANS));
});

describe('App · editar plan', () => {
  it('guarda el cambio de nombre en cuanto se escribe', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPlanEditor(user);
    const input = screen.getByRole('textbox', { name: 'Nombre del plan' });
    await user.clear(input);
    await user.type(input, 'Torso');
    expect(storedPlans().plans[0].name).toBe('Torso');
  });
});

describe('App · datos dañados', () => {
  it('arranca aunque haya sesiones dañadas', async () => {
    localStorage.setItem('reps-sessions', '[null]');
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Empezar entreno' })).toBeTruthy();
  });

  it('arranca con el plan de ejemplo si los planes están dañados', async () => {
    localStorage.setItem('reps-plans', corruptPlans);
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Full Body' })).toBeTruthy();
    expect(await screen.findByText(/datos dañados/)).toBeTruthy();
  });
});

describe('App · aviso', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('al desmontar no deja programado el temporizador del aviso', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    localStorage.setItem('reps-plans', corruptPlans);
    const { unmount } = render(<App />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(document.querySelector('.toast.show')!.textContent).toMatch(/datos dañados/);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('el aviso se oculta a los dos segundos', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    localStorage.setItem('reps-plans', corruptPlans);
    render(<App />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(document.querySelector('.toast.show')).toBeTruthy();
    void act(() => vi.advanceTimersByTime(1999));
    expect(document.querySelector('.toast.show')).toBeTruthy();
    void act(() => vi.advanceTimersByTime(1));
    expect(document.querySelector('.toast.show')).toBeNull();
  });

  it('un aviso nuevo vuelve a contar dos segundos', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    localStorage.setItem('reps-plans', corruptPlans);
    render(<App />);
    await act(() => vi.advanceTimersByTimeAsync(0));
    void act(() => vi.advanceTimersByTime(1500));
    fireEvent.click(screen.getByRole('button', { name: 'Planes' }));
    fireEvent.click(screen.getByRole('button', { name: 'Exportar historial para IA' }));
    expect(document.querySelector('.toast.show')!.textContent).toBe('Aún no hay entrenos que exportar');
    void act(() => vi.advanceTimersByTime(1999));
    expect(document.querySelector('.toast.show')).toBeTruthy();
    void act(() => vi.advanceTimersByTime(1));
    expect(document.querySelector('.toast.show')).toBeNull();
  });
});

describe('App · datos dañados sin espacio para la copia', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('muestra cómo rescatar los datos sin tocarlos', async () => {
    const data = new Map([['reps-sessions', '[null]']]);
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: unknown) => {
        if (key.endsWith('-corrupt')) throw new Error('QuotaExceededError');
        data.set(key, String(value));
      },
      removeItem: (key: string) => { data.delete(key); },
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<ErrorBoundary><App /></ErrorBoundary>);
    expect(await screen.findByRole('button', { name: 'Descargar datos' })).toBeTruthy();
    expect(data.get('reps-sessions')).toBe('[null]');
  });
});

const fakeStorage = (initial: Record<string, string>, failingKey?: string) => {
  const data = new Map(Object.entries(initial));
  return {
    data,
    storage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: unknown) => {
        if (key === failingKey) throw new Error('QuotaExceededError');
        data.set(key, String(value));
      },
      removeItem: (key: string) => { data.delete(key); },
      key: (index: number) => [...data.keys()][index] ?? null,
      get length() { return data.size; },
    },
  };
};

const daySession = (date: string, weight: string): Session => ({
  planId: 'plan1',
  dayId: 'day1',
  date,
  exercises: { squat: { 1: { weight, reps: '8', done: true } } },
  notes: {},
});

describe('App · versiones', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('con datos de una versión más nueva bloquea la app sin escribir nada', async () => {
    const { data, storage } = fakeStorage({ 'reps-version': '4', 'reps-plans': '{"formato":"nuevo"}' });
    vi.stubGlobal('localStorage', storage);
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Actualiza gymdiary' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Descargar datos' })).toBeTruthy();
    expect(Object.fromEntries(data)).toEqual({ 'reps-version': '4', 'reps-plans': '{"formato":"nuevo"}' });
  });

  it('migra la versión 1 conservando todos los entrenos del mismo día', async () => {
    const legacy = [
      { dayId: 'day1', date: '2026-10-05T10:00:00.000Z', exercises: { squat: { 1: { weight: '62.5', reps: '8', done: true } } } },
      { dayId: 'day1', date: '2026-10-01T10:00:00.000Z', exercises: { squat: { 1: { weight: '60', reps: '8', done: true } } } },
    ];
    localStorage.setItem('reps-sessions', JSON.stringify(legacy));
    render(<App />);
    await userEvent.setup().click(await screen.findByRole('button', { name: /^Día 1/ }));
    expect(screen.getByText('62,5 kg')).toBeTruthy();
    expect(localStorage.getItem('reps-version')).toBe('3');
    const stored = JSON.parse(localStorage.getItem('reps-sessions')!) as Session[];
    expect(stored.map(s => s.date)).toEqual(['2026-10-01T10:00:00.000Z', '2026-10-05T10:00:00.000Z']);
    expect(stored.every(s => s.planId === 'plan1')).toBe(true);
  });

  it('al guardar un entreno parte de lo guardado, no de lo que cargó esta ventana', async () => {
    const old = daySession('2026-10-01T10:00:00.000Z', '60');
    const deleted = daySession('2026-10-08T10:00:00.000Z', '65');
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([old, deleted]));
    const user = userEvent.setup();
    render(<App />);
    await startDay(user, 'Día 1');
    await markNext(user);
    const corrected = daySession(old.date, '62.5');
    const added = daySession('2026-10-15T10:00:00.000Z', '70');
    localStorage.setItem('reps-sessions', JSON.stringify([corrected, added]));
    await openSummary(user);
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    expect(await screen.findByText('✓ Entreno guardado')).toBeTruthy();
    const stored = (JSON.parse(localStorage.getItem('reps-sessions')!) as Session[]).map(s => JSON.stringify(s));
    expect(stored).toHaveLength(3);
    expect(stored.slice(0, 2)).toEqual([corrected, added].map(s => JSON.stringify(s)));
    await user.click(screen.getByRole('button', { name: 'Progreso' }));
    const rows = [...document.querySelectorAll('.recent-row')].map(row => row.textContent);
    expect(rows).toHaveLength(3);
    expect(rows.slice(1)).toEqual([expect.stringContaining('70 kg'), expect.stringContaining('62,5 kg')]);
  });

  it('dos toques en Guardar entreno lo guardan una sola vez', async () => {
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    await logSet(user, 1);
    await openSummary(user);
    const save = screen.getByRole('button', { name: /^Guardar entreno/ });
    await act(async () => {
      save.click();
      await new Promise(resolve => setTimeout(resolve));
      expect(save.isConnected).toBe(true);
      save.click();
    });
    expect(JSON.parse(localStorage.getItem('reps-sessions')!)).toHaveLength(1);
  });

  it('no pierde el entreno si no se puede guardar', async () => {
    const { data, storage } = fakeStorage(
      { 'reps-version': '3', 'reps-sessions': JSON.stringify([daySession('2026-10-01T10:00:00.000Z', '60')]) },
      'reps-sessions',
    );
    vi.stubGlobal('localStorage', storage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);
    await startDay(user, 'Día 1');
    await markNext(user);
    await openSummary(user);
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    expect(await screen.findByText(/No se pudo guardar el entreno/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Seguir entrenando' })).toBeTruthy();
    expect(data.get('reps-wip')).toBeTruthy();
    expect(JSON.parse(data.get('reps-sessions')!)).toHaveLength(1);
  });
});

describe('App · tiempo total del entreno', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  const storedWip = () => JSON.parse(localStorage.getItem('reps-wip')!) as Wip;

  it('guarda la hora de inicio al empezar y la mantiene al apuntar series', async () => {
    const user = userEvent.setup();
    const before = Date.now();
    render(<App />);
    await startFirstDay(user);
    const { startedAt } = storedWip();
    expect(startedAt).toBeGreaterThanOrEqual(before);
    await user.type(screen.getByRole('textbox', { name: /^Sentadilla, serie 1, peso/ }), '60');
    expect(storedWip().startedAt).toBe(startedAt);
  });

  it('al retomar un entreno el total sigue contando desde la hora guardada', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', '[]');
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'plan1', dayId: 'day1', workout: {}, notes: {}, startedAt: Date.now() - 3_660_000,
    }));
    render(<App />);
    const dialog = await screen.findByRole('alertdialog', { name: 'Tienes un entreno sin terminar' });
    expect(dialog.textContent).toContain('Full Body · Día 1');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Retomar' }));
    const total = await screen.findByRole('timer', { name: 'Tiempo total' });
    expect(total.textContent).toMatch(/^1:01:0\d$/);
  });

  it('tocar fuera o pulsar Escape no descarta el entreno sin terminar', async () => {
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'plan1', dayId: 'day1', workout: {}, notes: {}, startedAt: Date.now(),
    }));
    render(<App />);
    const user = userEvent.setup();
    const dialog = await screen.findByRole('alertdialog', { name: 'Tienes un entreno sin terminar' });
    await user.keyboard('{Escape}');
    await user.click(dialog.parentElement!);
    expect(screen.getByRole('alertdialog', { name: 'Tienes un entreno sin terminar' })).toBeTruthy();
    expect(localStorage.getItem('reps-wip')).toBeTruthy();
  });

  it('no ofrece retomar un entreno de un día que se ha quedado sin ejercicios', async () => {
    const plans = structuredClone(DEFAULT_PLANS);
    plans.plans[0].days[0].exercises = [];
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(plans));
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'plan1', dayId: 'day1', workout: {}, notes: {}, startedAt: Date.now(),
    }));
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Empezar entreno' })).toBeTruthy();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(localStorage.getItem('reps-wip')).toBeNull();
  });

  const seedWip = (workout: Wip['workout'] = {}) => localStorage.setItem('reps-wip', JSON.stringify({
    planId: 'plan1', dayId: 'day1', workout, notes: {}, startedAt: Date.now(),
  }));

  const twoMarked = {
    squat: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8', done: true }, 3: { weight: '60', reps: '', done: false } },
  };

  it('descartar el entreno sin terminar pregunta, lo borra y abre el inicio', async () => {
    const user = userEvent.setup();
    seedWip(twoMarked);
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));
    const confirm = await screen.findByRole('alertdialog', { name: '¿Descartar el entreno?' });
    expect(confirm.textContent).toContain('Se perderá este entreno, con 2 series marcadas.');
    expect(localStorage.getItem('reps-wip')).toBeTruthy();
    await user.click(within(confirm).getByRole('button', { name: 'Descartar' }));
    expect(await screen.findByRole('button', { name: 'Empezar entreno' })).toBeTruthy();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(localStorage.getItem('reps-wip')).toBeNull();
  });

  it('también pregunta si no hay ninguna serie marcada', async () => {
    const user = userEvent.setup();
    seedWip();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));
    const confirm = await screen.findByRole('alertdialog', { name: '¿Descartar el entreno?' });
    expect(confirm.textContent).toContain('Se perderá este entreno.');
    expect(localStorage.getItem('reps-wip')).toBeTruthy();
  });

  it.each(['botón', 'Escape'])('cancelar con %s vuelve a la primera pregunta y no borra nada', async (how) => {
    const user = userEvent.setup();
    seedWip(twoMarked);
    const wip = localStorage.getItem('reps-wip');
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));
    await screen.findByRole('alertdialog', { name: '¿Descartar el entreno?' });
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cancelar' }));
    if (how === 'botón') await user.keyboard('{Enter}');
    else await user.keyboard('{Escape}');
    const first = await screen.findByRole('alertdialog', { name: 'Tienes un entreno sin terminar' });
    expect(document.activeElement).toBe(within(first).getByRole('button', { name: 'Retomar' }));
    expect(localStorage.getItem('reps-wip')).toBe(wip);
    await user.click(within(first).getByRole('button', { name: 'Retomar' }));
    expect(await screen.findByRole('button', { name: 'Marcar serie 1 de Sentadilla' })).toBeTruthy();
  });
});

describe('App · fecha del entreno', () => {
  const startedYesterday = new Date(2026, 10, 28, 19, 0);
  const now = new Date(2026, 10, 29, 9, 0);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(now);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const finishAndSave = async (user: UserEvent) => {
    await openSummary(user);
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
  };

  const saved = () => (JSON.parse(localStorage.getItem('reps-sessions')!) as Session[]).at(-1)!;

  const resumeWip = async (startedAt: unknown) => {
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'plan1', dayId: 'day1', workout: { squat: { 1: { weight: '60', reps: '8', done: true } } }, notes: {}, startedAt,
    }));
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Retomar' }));
    return user;
  };

  it('se guarda con la fecha en que empezó', async () => {
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    await logSet(user, 1);
    vi.setSystemTime(new Date(2026, 10, 29, 10, 15));
    await finishAndSave(user);
    expect(saved().date).toBe(now.toISOString());
  });

  it('el retomado que empezó ayer se guarda con fecha de ayer y sin tiempo total', async () => {
    const user = await resumeWip(startedYesterday.getTime());
    await openSummary(user);
    expect(screen.queryByRole('timer')).toBeNull();
    expect(document.querySelector('.summary .kicker')!.textContent).toBe('Día 1 · sábado 28 nov');
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    expect(saved().date).toBe(startedYesterday.toISOString());
    expect(await screen.findByRole('button', { name: /^Día 1.*hecho ayer/ })).toBeTruthy();
  });

  it.each([
    ['falta', undefined],
    ['es un texto', 'ayer'],
    ['es cero', 0],
    ['es negativo', -1],
    ['está en el futuro', Date.UTC(2030, 0, 1)],
    ['es enorme', 1e20],
  ])('si el inicio guardado %s se guarda igual, con la fecha de ahora', async (_, startedAt) => {
    const user = await resumeWip(startedAt);
    await finishAndSave(user);
    expect(await screen.findByText('✓ Entreno guardado')).toBeTruthy();
    expect(saved().date).toBe(now.toISOString());
  });
});

describe('App · corregir y borrar entrenos', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const older = daySession('2026-11-16T10:00:00.000Z', '60');
  const newer: Session = {
    ...daySession('2026-11-23T10:00:00.000Z', '62,5'),
    exercises: {
      squat: { 1: { weight: '62,5', reps: '8', done: true }, 2: { weight: '65', reps: '6', done: true } },
      bench: { 1: { weight: '40', reps: '10', done: true } },
    },
  };

  const initial = () => ({ 'reps-version': '3', 'reps-sessions': JSON.stringify([older, newer]) });

  const seed = () => Object.entries(initial()).forEach(([key, value]) => localStorage.setItem(key, value));

  const stored = () => (JSON.parse(localStorage.getItem('reps-sessions')!) as Session[]).map(s => JSON.stringify(s));

  const openNewest = async (user: UserEvent) => {
    await user.click(await screen.findByRole('button', { name: 'Progreso' }));
    await user.click(screen.getByRole('button', { name: /^lun 23 nov/ }));
    return screen.getByRole('dialog', { name: 'Sentadilla' });
  };

  const changeReps = async (user: UserEvent, value: string) => {
    const field = screen.getByRole('spinbutton', { name: /^Sentadilla, serie 1, repeticiones/ });
    await user.clear(field);
    await user.type(field, value);
  };

  const rows = () => [...document.querySelectorAll('.recent-row')].map(row => row.textContent);

  const deleteWorkout = async (user: UserEvent) => {
    await user.click(screen.getByRole('button', { name: /^Borrar todo el entreno/ }));
    await user.click(screen.getByRole('button', { name: 'Borrar entreno' }));
  };

  it('corrige las series de un entreno sin tocar el resto', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    await changeReps(user, '5');
    await user.click(screen.getByRole('button', { name: 'Marcar serie 2 de Sentadilla' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('✓ Entreno corregido')).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(stored()).toEqual([
      JSON.stringify(older),
      JSON.stringify({
        ...newer,
        exercises: { ...newer.exercises, squat: { 1: { weight: '62,5', reps: '5', done: true }, 2: { weight: '', reps: '', done: false } } },
      }),
    ]);
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toMatch(/^lun 23 nov.* × 5$/);
    expect(rows()[1]).toBe('lun 16 nov60 kg × 8');
  });

  it('puede corregir dos veces seguidas el mismo entreno', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    await changeReps(user, '5');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    await user.click(await screen.findByRole('button', { name: /^lun 23 nov/ }));
    await changeReps(user, '4');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(JSON.parse(stored()[1])).toMatchObject({ exercises: { squat: { 1: { reps: '4' } } } });
    expect(stored()).toHaveLength(2);
  });

  it('borra el entreno entero y Hoy y el relleno vuelven al anterior', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    await deleteWorkout(user);
    expect(await screen.findByText('Entreno borrado')).toBeTruthy();
    expect(stored()).toEqual([JSON.stringify(older)]);
    expect(rows()).toEqual(['lun 16 nov60 kg × 8']);
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    await startDay(user, 'Día 1');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Sentadilla, serie 1, peso en kilos' }).value).toBe('60');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Sentadilla, serie 2, peso en kilos' }).value).toBe('60');
  });

  const focused = () => (document.activeElement as HTMLElement).textContent;

  const three = [daySession('2026-11-09T10:00:00.000Z', '55'), older, newer];

  const openRow = async (user: UserEvent, date: RegExp) => {
    await user.click(await screen.findByRole('button', { name: 'Progreso' }));
    await user.click(screen.getByRole('button', { name: date }));
  };

  it.each([
    ['el primero', /^lun 23 nov/, 'lun 16 nov60 kg × 8'],
    ['el de en medio', /^lun 16 nov/, 'lun 9 nov55 kg × 8'],
    ['el último', /^lun 9 nov/, 'lun 16 nov60 kg × 8'],
  ])('al borrar %s el foco queda en una sesión vecina', async (_, date, neighbour) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify(three));
    const user = userEvent.setup();
    render(<App />);
    await openRow(user, date);
    await deleteWorkout(user);
    expect(await screen.findByText('Entreno borrado')).toBeTruthy();
    expect(document.activeElement!.className).toContain('recent-row');
    expect(focused()).toBe(neighbour);
  });

  it('al borrar el único entreno el foco queda en el desplegable de ejercicio', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([older]));
    const user = userEvent.setup();
    render(<App />);
    await openRow(user, /^lun 16 nov/);
    await deleteWorkout(user);
    expect(await screen.findByText('Entreno borrado')).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Ejercicio' }));
  });

  it('al guardar sin series de ese ejercicio el foco queda en una sesión vecina', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    await user.click(screen.getByRole('button', { name: 'Marcar serie 1 de Sentadilla' }));
    await user.click(screen.getByRole('button', { name: 'Marcar serie 2 de Sentadilla' }));
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('✓ Entreno corregido')).toBeTruthy();
    expect(focused()).toBe('lun 16 nov60 kg × 8');
  });

  it('al cerrar sin cambios el foco vuelve a su sesión', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await openRow(user, /^lun 16 nov/);
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: /^lun 16 nov/ }));
  });

  it('un entreno guardado después de borrar no devuelve el borrado', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    await deleteWorkout(user);
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    await startDay(user, 'Día 1');
    await markSet(user, 1);
    await openSummary(user);
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    expect(stored()).toHaveLength(2);
    expect(stored()[0]).toBe(JSON.stringify(older));
  });

  it('si no se puede escribir, los datos y la hoja se quedan como estaban', async () => {
    const { data, storage } = fakeStorage(initial(), 'reps-sessions');
    vi.stubGlobal('localStorage', storage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    await changeReps(user, '5');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('✗ No se pudo guardar el cambio')).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>('spinbutton', { name: /^Sentadilla, serie 1, repeticiones/ }).value).toBe('5');
    await deleteWorkout(user);
    expect(screen.getByRole('alertdialog', { name: '¿Borrar todo el entreno?' })).toBeTruthy();
    expect(data.get('reps-sessions')).toBe(initial()['reps-sessions']);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole<HTMLInputElement>('spinbutton', { name: /^Sentadilla, serie 1, repeticiones/ }).value).toBe('5');
  });

  it('si otra ventana ha cambiado el entreno no escribe y avisa', async () => {
    seed();
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    await changeReps(user, '5');
    const other = JSON.stringify([older, { ...newer, notes: { squat: 'otra ventana' } }]);
    localStorage.setItem('reps-sessions', other);
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('✗ Este entreno ha cambiado en otra ventana. Recarga la app')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: 'Sentadilla' })).toBeTruthy();
    expect(localStorage.getItem('reps-sessions')).toBe(other);
  });

  it('con datos de una versión más nueva no escribe y lo dice', async () => {
    seed();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);
    await openNewest(user);
    localStorage.setItem('reps-version', '4');
    await deleteWorkout(user);
    expect(await screen.findByText(/versión más nueva de gymdiary/)).toBeTruthy();
    expect(localStorage.getItem('reps-sessions')).toBe(initial()['reps-sessions']);
  });
});

describe('App · todos los entrenos', () => {
  const older: Session = {
    ...daySession('2026-11-16T10:00:00.000Z', '60'),
    names: { squat: 'Sentadilla' },
  };
  const newer: Session = {
    ...daySession('2026-11-23T10:00:00.000Z', '62,5'),
    exercises: {
      squat: { 1: { weight: '62,5', reps: '8', done: true } },
      bench: { 1: { weight: '40', reps: '10', done: true } },
    },
    names: { squat: 'Sentadilla', bench: 'Press de banca' },
  };
  const elsewhere: Session = { ...daySession('2025-11-17T10:00:00.000Z', '20'), planId: 'gone', dayId: 'gone' };
  const invalid = { dayId: 'day1', date: 5, exercises: {} };

  const initial = JSON.stringify([older, invalid, newer, elsewhere]);

  const storedText = () => (JSON.parse(localStorage.getItem('reps-sessions')!) as unknown[]).map(s => JSON.stringify(s));

  const text = (value: unknown) => JSON.stringify(value);

  const rows = () => [...document.querySelectorAll<HTMLElement>('button.workout-row')];

  const deleteSquatFromPlan = async (user: UserEvent) => {
    await openPlanEditor(user);
    await user.click(screen.getByRole('button', { name: /^Día 1/ }));
    await user.click(screen.getByRole('button', { name: /^1 Sentadilla / }));
    await user.click(screen.getByRole('button', { name: 'Borrar ejercicio' }));
    await user.click(screen.getAllByRole('button', { name: 'Borrar ejercicio' }).at(-1)!);
    await user.click(screen.getByRole('button', { name: 'Full Body' }));
    await user.click(screen.getByRole('button', { name: 'Planes' }));
    await user.click(screen.getByRole('button', { name: 'Progreso' }));
  };

  const open = async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', initial);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);
    await deleteSquatFromPlan(user);
    await user.click(screen.getByRole('button', { name: 'Todos los entrenos (3)' }));
    return user;
  };

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mirar la lista y sus hojas no escribe nada', async () => {
    const user = await open();
    const before = { ...localStorage };
    expect(rows()).toHaveLength(3);
    const shown: string[] = [];
    for (let i = 0; i < 3; i++) {
      await user.click(rows()[i]);
      const exercise = screen.getByRole('dialog').querySelector<HTMLElement>('button.recent-row')!;
      shown.push(exercise.querySelector('.recent-name')!.textContent);
      await user.click(exercise);
      await user.click(screen.getByRole('button', { name: 'Cerrar' }));
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).toBeNull();
    }
    expect(shown).toEqual(['Sentadilla', 'Sentadilla', 'Ejercicio eliminado (squat)']);
    await user.click(screen.getByRole('button', { name: 'Volver a Progreso' }));
    expect({ ...localStorage }).toEqual(before);
    expect(localStorage.getItem('reps-sessions')).toBe(initial);
  });

  it('corrige y borra el entreno de un ejercicio borrado sin tocar los demás', async () => {
    const user = await open();
    await user.click(rows()[0]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Sentadilla/ }));
    const field = screen.getByRole('spinbutton', { name: /^Sentadilla, serie 1, repeticiones/ });
    await user.clear(field);
    await user.type(field, '5');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('✓ Entreno corregido')).toBeTruthy();
    const edited = { ...newer, exercises: { ...newer.exercises, squat: { 1: { weight: '62,5', reps: '5', done: true } } } };
    expect(storedText()).toEqual([older, invalid, edited, elsewhere].map(text));
    await user.click(screen.getByRole('button', { name: /^Borrar todo el entreno/ }));
    await user.click(screen.getByRole('button', { name: 'Borrar entreno' }));
    expect(await screen.findByText('Entreno borrado')).toBeTruthy();
    expect(storedText()).toEqual([older, invalid, elsewhere].map(text));
    expect(rows()).toHaveLength(2);
    expect(document.activeElement).toBe(rows()[0]);
    await user.click(screen.getByRole('button', { name: 'Volver a Progreso' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Todos los entrenos (2)' }));
  });

  it('de dos entrenos idénticos solo cambia uno', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([older, older]));
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Progreso' }));
    await user.click(screen.getByRole('button', { name: 'Todos los entrenos (2)' }));
    await user.click(rows()[1]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /^Sentadilla/ }));
    const field = screen.getByRole('spinbutton', { name: /^Sentadilla, serie 1, repeticiones/ });
    await user.clear(field);
    await user.type(field, '5');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));
    expect(await screen.findByText('✓ Entreno corregido')).toBeTruthy();
    const edited = { ...older, exercises: { squat: { 1: { weight: '60', reps: '5', done: true } } } };
    expect(storedText()).toEqual([edited, older].map(text));
    await user.click(screen.getByRole('button', { name: /^Borrar todo el entreno/ }));
    await user.click(screen.getByRole('button', { name: 'Borrar entreno' }));
    expect(storedText()).toEqual([text(older)]);
  });

  it('si otra ventana ha cambiado el entreno no escribe y deja la hoja abierta', async () => {
    const user = await open();
    await user.click(rows()[0]);
    const other = JSON.stringify([older, { ...newer, notes: { squat: 'otra ventana' } }, elsewhere]);
    localStorage.setItem('reps-sessions', other);
    await user.click(screen.getByRole('button', { name: /^Borrar todo el entreno/ }));
    await user.click(screen.getByRole('button', { name: 'Borrar entreno' }));
    expect(await screen.findByText('✗ Este entreno ha cambiado en otra ventana. Recarga la app')).toBeTruthy();
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(localStorage.getItem('reps-sessions')).toBe(other);
  });
});

describe('App · descanso automático', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const rest = () => screen.getByRole('timer', { name: 'Descanso' }).textContent;
  const over = () => screen.queryByText('Descanso cumplido');
  const wait = (ms: number) => {
    void act(() => vi.advanceTimersByTime(ms));
  };
  const firstSet = (name: 'peso' | 'repeticiones') => screen.getByRole<HTMLInputElement>(
    name === 'peso' ? 'textbox' : 'spinbutton',
    { name: new RegExp(`^Sentadilla, serie 1, ${name}`) },
  );

  const startDay1 = async (user: UserEvent) => {
    const view = render(<App />);
    await startFirstDay(user);
    return view;
  };

  const reload = async (user: UserEvent, view: ReturnType<typeof render>, away = 0) => {
    view.unmount();
    wait(away);
    const next = render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Retomar' }));
    return next;
  };

  const seedSquatRest = (seconds: number) => {
    const plans = structuredClone(DEFAULT_PLANS);
    plans.plans[0].days[0].exercises[0].rest = seconds;
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(plans));
  };

  it('escribir peso y repeticiones no lo arranca', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await user.type(firstSet('peso'), '60');
    await user.type(firstSet('repeticiones'), '8');
    wait(3000);
    expect(rest()).toBe('00:00');
  });

  it('arranca al marcar una serie como hecha', async () => {
    const user = userEvent.setup();
    await startDay1(user);
    await logSet(user, 1);
    wait(4000);
    expect(rest()).toBe('00:04');
  });

  it('no se reinicia al corregir una serie ya hecha ni al desmarcarla', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([daySession('2026-10-01T10:00:00.000Z', '60')]));
    const user = userEvent.setup();
    render(<App />);
    await startDay(user, 'Día 1');
    await markSet(user, 1);
    wait(3000);
    expect(rest()).toBe('00:03');
    await user.type(firstSet('repeticiones'), '0');
    await markSet(user, 1);
    wait(2000);
    expect(rest()).toBe('00:05');
  });

  it('avisa con el descanso que tiene puesto cada ejercicio', async () => {
    const plans = structuredClone(DEFAULT_PLANS);
    plans.plans[0].days[0].exercises[0].rest = 60;
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(plans));
    const user = userEvent.setup();
    await startDay1(user);
    await logSet(user, 1);
    wait(59_000);
    expect(over()).toBeNull();
    wait(1000);
    expect(over()).toBeTruthy();
    await markSet(user, 2);
    await markSet(user, 3);
    expect(screen.getByRole('heading', { level: 1, name: 'Press de banca' })).toBeTruthy();
    await logSet(user, 1, 'Press de banca');
    wait(61_000);
    expect(over()).toBeNull();
    wait(59_000);
    expect(over()).toBeTruthy();
  });

  it('tras recargar sigue contando también el tiempo que ha estado fuera', async () => {
    const user = userEvent.setup();
    const view = await startDay1(user);
    await logSet(user, 1);
    wait(5000);
    await reload(user, view, 40_000);
    expect(rest()).toBe('00:45');
    wait(3000);
    expect(rest()).toBe('00:48');
  });

  it('tras recargar avisa con el descanso del ejercicio, contado desde que se marcó la serie', async () => {
    seedSquatRest(60);
    const user = userEvent.setup();
    const view = await startDay1(user);
    await logSet(user, 1);
    wait(10_000);
    await reload(user, view, 40_000);
    wait(9000);
    expect(over()).toBeNull();
    wait(1000);
    expect(over()).toBeTruthy();
  });

  it.each(['el botón', 'la barra espaciadora'])('conserva al recargar el descanso reiniciado con %s', async (how) => {
    const user = userEvent.setup();
    const view = await startDay1(user);
    await logSet(user, 1);
    wait(30_000);
    if (how === 'el botón') {
      await user.click(screen.getByRole('button', { name: 'Reiniciar descanso' }));
    } else {
      act(() => (document.activeElement as HTMLElement).blur());
      await user.keyboard(' ');
    }
    wait(5000);
    await reload(user, view, 10_000);
    expect(rest()).toBe('00:15');
  });

  it('desmarcar una serie no cambia el descanso que se recupera', async () => {
    const user = userEvent.setup();
    const view = await startDay1(user);
    await logSet(user, 1);
    wait(20_000);
    await markSet(user, 1);
    await reload(user, view);
    expect(rest()).toBe('00:20');
  });

  it.each([
    ['no tiene descanso guardado', null],
    ['solo tiene el descanso de otro entreno', -1],
  ])('un entreno sin terminar que %s se retoma a cero', async (_, offset) => {
    const startedAt = Date.now() - 60_000;
    localStorage.setItem('reps-wip', JSON.stringify({ planId: 'plan1', dayId: 'day1', workout: {}, notes: {}, startedAt }));
    if (offset !== null) {
      localStorage.setItem('reps-rest', JSON.stringify({
        workoutStartedAt: startedAt + offset, startedAt: Date.now() - 30_000, alertSeconds: 15,
      }));
    }
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Retomar' }));
    wait(5000);
    expect(rest()).toBe('00:00');
    expect(over()).toBeNull();
  });

  const endings: [string, (user: UserEvent, view: ReturnType<typeof render>) => Promise<unknown>][] = [
    ['guardar', async (user) => {
      await openSummary(user);
      await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    }],
    ['salir sin guardar', async (user) => {
      await user.click(screen.getByRole('button', { name: 'Salir sin guardar' }));
      const dialog = screen.getByRole('alertdialog', { name: '¿Salir sin guardar?' });
      await user.click(within(dialog).getByRole('button', { name: 'Salir sin guardar' }));
    }],
    ['descartar al volver a abrir', async (user, view) => {
      view.unmount();
      render(<App />);
      await user.click(await screen.findByRole('button', { name: 'Descartar' }));
      const dialog = await screen.findByRole('alertdialog', { name: '¿Descartar el entreno?' });
      await user.click(within(dialog).getByRole('button', { name: 'Descartar' }));
    }],
  ];

  it.each(endings)('al %s no queda ningún descanso para el entreno siguiente', async (_, end) => {
    const user = userEvent.setup();
    const view = await startDay1(user);
    await logSet(user, 1);
    expect(localStorage.getItem('reps-rest')).not.toBeNull();
    await end(user, view);
    const start = await screen.findByRole('button', { name: /^Empezar/ });
    expect(localStorage.getItem('reps-rest')).toBeNull();
    wait(5000);
    await user.click(start);
    wait(3000);
    expect(rest()).toBe('00:00');
  });
});

describe('App · series precargadas del último entreno', () => {
  const field = (name: 'peso' | 'repeticiones') => screen.getByRole<HTMLInputElement>(
    name === 'peso' ? 'textbox' : 'spinbutton',
    { name: new RegExp(`^Sentadilla, serie 1, ${name}`) },
  );
  const doneCount = () => screen.getByText(/series hechas$/).textContent;

  const startDay1WithHistory = async (user: UserEvent, session: Session = daySession('2026-10-01T10:00:00.000Z', '60')) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([session]));
    render(<App />);
    await startDay(user, 'Día 1');
  };

  it('llegan con peso y repeticiones rellenos pero sin marcar', async () => {
    const user = userEvent.setup();
    await startDay1WithHistory(user);
    expect(field('peso').value).toBe('60');
    expect(field('repeticiones').value).toBe('8');
    expect(nextUp()).toBe('Marcar serie 1 de Sentadilla');
    expect(doneCount()).toMatch(/^0 de 15 /);
    await openSummary(user);
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Guardar entreno, 0 de 15 series' }).disabled).toBe(true);
  });

  it('cambiar un valor precargado no marca la serie', async () => {
    const user = userEvent.setup();
    await startDay1WithHistory(user);
    await user.type(field('peso'), '5');
    expect(field('peso').value).toBe('5');
    expect(doneCount()).toMatch(/^0 de 15 /);
  });

  it('un ejercicio que antes estaba en otro día llega con sus pesos', async () => {
    const user = userEvent.setup();
    await startDay1WithHistory(user, { ...daySession('2026-10-01T10:00:00.000Z', '70'), dayId: 'day3' });
    expect(field('peso').value).toBe('70');
  });
});

describe('App · progreso', () => {
  it('abre Progreso desde el inicio y conserva el periodo elegido', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([daySession(new Date().toISOString(), '60')]));
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Progreso' }));
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ejercicio' }).value).toBe('day1:squat');
    await user.click(screen.getByRole('button', { name: 'Mes' }));
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    expect(screen.getByRole('button', { name: 'Hoy' }).getAttribute('aria-current')).toBe('page');
    await user.click(screen.getByRole('button', { name: 'Progreso' }));
    expect(screen.getByRole('button', { name: 'Mes' }).getAttribute('aria-pressed')).toBe('true');
  });
  it('abre en Peso máx. y recuerda el ejercicio al cambiar de pestaña y al volver a abrir la app', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([daySession(new Date().toISOString(), '60')]));
    const user = userEvent.setup();
    const first = render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Progreso' }));
    expect(screen.getByRole('button', { name: 'Peso máx.' }).getAttribute('aria-pressed')).toBe('true');
    const select = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ejercicio' });
    expect(select().value).toBe('day1:squat');
    await user.selectOptions(select(), 'day1:bench');
    await user.click(screen.getByRole('button', { name: 'Hoy' }));
    await user.click(screen.getByRole('button', { name: 'Progreso' }));
    expect(select().value).toBe('day1:bench');
    first.unmount();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Progreso' }));
    expect(select().value).toBe('day1:bench');
  });
});

describe('App · progreso en el entreno', () => {
  it('cerrar la hoja conserva el entreno', async () => {
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    const weight = () => screen.getByRole<HTMLInputElement>('textbox', { name: /^Sentadilla, serie 1, peso/ });
    await user.type(weight(), '60');
    await user.click(screen.getByRole('button', { name: 'Notas y progreso de Sentadilla' }));
    await user.click(screen.getByRole('button', { name: 'Ver progreso' }));
    expect(within(screen.getByRole('dialog', { name: 'Sentadilla' })).getByRole('group', { name: 'Periodo' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(weight().value).toBe('60');
    expect(screen.getByRole('button', { name: 'Salir sin guardar' })).toBeTruthy();
  });
});

describe('App · exportar historial para IA', () => {
  const session = {
    planId: 'plan1',
    dayId: 'day1',
    date: new Date(2026, 2, 1, 10, 15).toISOString(),
    exercises: { squat: { 1: { weight: '60', reps: '8', done: true } } },
    notes: {},
  };

  const exportButton = async (user: UserEvent) => {
    render(<App />);
    await openPlans(user);
    return screen.getByRole('button', { name: 'Exportar historial para IA' });
  };

  beforeEach(() => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('avisa si aún no hay entrenos y no genera archivo', async () => {
    const user = userEvent.setup();
    await user.click(await exportButton(user));
    expect(await screen.findByText('Aún no hay entrenos que exportar')).toBeTruthy();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  it('genera un archivo markdown con el historial', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([session]));
    const user = userEvent.setup();
    await user.click(await exportButton(user));
    expect(URL.createObjectURL).toHaveBeenCalledOnce();
    const file = vi.mocked(URL.createObjectURL).mock.calls[0][0] as File;
    expect(file.name).toMatch(/^reps-historial-\d{4}-\d{2}-\d{2}\.md$/);
    expect(file.type).toBe('text/markdown');
    const text = await file.text();
    expect(text).toContain('# Historial de entrenamientos · gymdiary');
    expect(text).toContain('### 2026-03-01 · domingo 10:15 · Full Body › Día 1\n- Sentadilla: 60 kg × 8\n');
  });
});

describe('App · otra versión más nueva actualiza los datos durante la sesión', () => {
  const NEWER = 'Tus datos son de una versión más nueva de gymdiary. Recarga la app';

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lo avisa al editar un plan', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPlanEditor(user);
    localStorage.setItem('reps-version', '4');
    await user.type(screen.getByRole('textbox', { name: 'Nombre del plan' }), 'x');
    expect(await screen.findByText(new RegExp(NEWER))).toBeTruthy();
  });

  it('lo avisa al guardar un entreno y no lo cierra', async () => {
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    await logSet(user, 1);
    localStorage.setItem('reps-version', '4');
    await openSummary(user);
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    expect(await screen.findByText(new RegExp(NEWER))).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Seguir entrenando' })).toBeTruthy();
  });

  it('lo avisa al importar una copia', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openPlans(user);
    localStorage.setItem('reps-version', '4');
    const backup = createBackup({ activePlanId: 'p9', plans: [{ id: 'p9', name: 'Otro', days: [] }] }, [], new Date());
    const file = new File([JSON.stringify(backup)], 'reps.json', { type: 'application/json' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    const dialog = await screen.findByRole('alertdialog', { name: '¿Reemplazar tus datos?' });
    expect(dialog.textContent).toContain('Se reemplazarán tus datos por 1 plan y 0 entrenos.');
    await user.click(screen.getByRole('button', { name: 'Reemplazar' }));
    expect(await screen.findByText(new RegExp(NEWER))).toBeTruthy();
  });
});

describe('App · editar plan con IA', () => {
  const session = {
    planId: 'plan1',
    dayId: 'day1',
    date: new Date(2026, 2, 1, 10, 15).toISOString(),
    exercises: { squat: { 1: { weight: '60', reps: '8', done: true } } },
    notes: {},
  };

  const storedSessions = () => localStorage.getItem('reps-sessions');

  const openEditor = async (user: UserEvent) => {
    const utils = render(<App />);
    await openPlanEditor(user);
    return utils;
  };

  const exportedFile = async (user: UserEvent) => {
    await user.click(screen.getByRole('button', { name: 'Exportar para IA' }));
    return vi.mocked(URL.createObjectURL).mock.calls.at(-1)![0] as File;
  };

  const modifiedExport = async (user: UserEvent) => {
    const data = JSON.parse(await (await exportedFile(user)).text()) as PlanFile;
    const squat = data.plan.days[0].exercises[0];
    data.plan.days[0].exercises[0] = { ...squat, name: 'Sentadilla trasera', sets: 4 };
    return data;
  };

  const upload = (container: HTMLElement, data: unknown, name = 'plan.json') => {
    const file = new File([JSON.stringify(data)], name, { type: 'application/json' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
  };

  const otherPlan = { id: 'zz', name: 'Brazos', days: [{ id: 'dz', label: 'Día A', color: '#ef4444', exercises: [{ id: 'ez', name: 'Curl', sets: 3, reps: '12', allowBW: false, notes: '' }] }] };

  beforeEach(() => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([session]));
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('exporta el plan abierto', async () => {
    const user = userEvent.setup();
    await openEditor(user);
    const file = await exportedFile(user);
    expect(file.name).toMatch(/^reps-plan-full-body-\d{4}-\d{2}-\d{2}\.json$/);
    expect(file.type).toBe('application/json');
    const data = JSON.parse(await file.text()) as PlanFile;
    expect(data).toMatchObject({ app: 'reps', kind: 'plan', version: 3 });
    expect(data.plan.id).toBe('plan1');
    expect(data.history).toHaveLength(1);
  });

  it('importar muestra el resumen y aplicar guarda solo el plan', async () => {
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    const data = await modifiedExport(user);
    const sessionsBefore = storedSessions();
    upload(container, data);
    expect(await screen.findByRole('heading', { name: 'Revisar cambios' })).toBeTruthy();
    expect(screen.getByText('Sentadilla trasera')).toBeTruthy();
    expect(screen.getByText('Antes «Sentadilla» · 3×8 → 4×8')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Aplicar cambios' }));
    expect(await screen.findByText('✓ Plan actualizado')).toBeTruthy();
    expect(storedPlans().plans[0].days[0].exercises[0]).toMatchObject({ id: 'squat', name: 'Sentadilla trasera', sets: 4 });
    expect(storedSessions()).toBe(sessionsBefore);
    expect(screen.getByRole('heading', { name: 'Editar con IA' })).toBeTruthy();
  });

  it('cancelar no cambia nada', async () => {
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    const data = await modifiedExport(user);
    const plansBefore = localStorage.getItem('reps-plans');
    upload(container, data);
    await user.click(await screen.findByRole('button', { name: 'Cancelar' }));
    expect(localStorage.getItem('reps-plans')).toBe(plansBefore);
    expect(screen.getByRole('heading', { name: 'Editar con IA' })).toBeTruthy();
  });

  it('si falla el guardado no cambia el plan', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    const data = await modifiedExport(user);
    const plansBefore = localStorage.getItem('reps-plans');
    upload(container, data);
    await screen.findByRole('heading', { name: 'Revisar cambios' });
    localStorage.setItem('reps-version', '4');
    await user.click(screen.getByRole('button', { name: 'Aplicar cambios' }));
    expect(await screen.findByText(/Tus datos son de una versión más nueva de gymdiary/)).toBeTruthy();
    expect(localStorage.getItem('reps-plans')).toBe(plansBefore);
    expect(screen.getByRole('heading', { name: 'Revisar cambios' })).toBeTruthy();
  });

  it('archivo de otro plan', async () => {
    localStorage.setItem('reps-plans', JSON.stringify({ ...DEFAULT_PLANS, plans: [...DEFAULT_PLANS.plans, { id: 'p2', name: 'Pierna', days: [] }] }));
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    upload(container, createPlanFile({ id: 'p2', name: 'Pierna', days: [] }, [], new Date()));
    expect(await screen.findByText('Este archivo es del plan «Pierna». Ábrelo desde ese plan para importarlo')).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Revisar cambios' })).toBeNull();
  });

  it('plan que no está en la app', async () => {
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    upload(container, createPlanFile(otherPlan, [], new Date()));
    const dialog = await screen.findByRole('alertdialog', { name: 'Este plan no está en la app' });
    expect(dialog.textContent).toContain('¿Añadirlo como plan nuevo? «Brazos»: 1 día y 1 ejercicio.');
    await user.click(screen.getByRole('button', { name: 'Añadir plan' }));
    expect(await screen.findByText('✓ Plan añadido')).toBeTruthy();
    const added = storedPlans().plans.find(p => p.name === 'Brazos')!;
    expect(storedPlans().plans).toHaveLength(2);
    expect(added.id).not.toBe('zz');
    expect(added.days[0].id).not.toBe('dz');
    expect(added.days[0].exercises[0]).toMatchObject({ name: 'Curl', sets: 3, reps: '12' });
    expect(added.days[0].exercises[0].id).not.toBe('ez');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Nombre del plan' }).value).toBe('Brazos');
  });

  it('plan que no está en la app: rechazar no cambia nada', async () => {
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    const plansBefore = localStorage.getItem('reps-plans');
    upload(container, createPlanFile(otherPlan, [], new Date()));
    await screen.findByRole('alertdialog', { name: 'Este plan no está en la app' });
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(localStorage.getItem('reps-plans')).toBe(plansBefore);
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Nombre del plan' }).value).toBe('Full Body');
  });

  it('archivo no válido', async () => {
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    upload(container, { hola: 1 });
    expect(await screen.findByText('✗ Archivo no válido')).toBeTruthy();
  });

  it('copia completa en Importar cambios', async () => {
    const user = userEvent.setup();
    const { container } = await openEditor(user);
    upload(container, createBackup(DEFAULT_PLANS, [], new Date()));
    expect(await screen.findByText('✗ Este archivo es una copia completa. Restáurala con «Importar copia» en Planes')).toBeTruthy();
  });

  it('archivo de plan en Importar copia', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await openPlans(user);
    upload(container, createPlanFile(DEFAULT_PLANS.plans[0], [], new Date()));
    expect(await screen.findByText('✗ Este archivo es de un solo plan. Impórtalo desde el plan con «Importar cambios»')).toBeTruthy();
  });
});

describe('App · planes', () => {
  it('nuevo plan abre la pantalla de rutinas con la vuelta a Planes', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPlans(user);
    await user.click(screen.getByRole('button', { name: 'Nuevo plan' }));
    expect(screen.getByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Planes' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Tengo una copia' })).toBeNull();
    expect(screen.queryByText('Apunta tus series. La próxima vez verás lo que levantaste.')).toBeNull();
    expect(storedPlans().plans.map(p => p.name)).toEqual(['Full Body']);
    await user.click(screen.getByRole('button', { name: 'Planes' }));
    expect(screen.getByRole('heading', { name: 'Planes' })).toBeTruthy();
  });

  it('borrar un día pide confirmación y vuelve al plan', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPlanEditor(user);
    await user.click(screen.getByRole('button', { name: /^Día 2/ }));
    await user.click(screen.getByRole('button', { name: 'Borrar este día' }));
    await user.click(screen.getByRole('button', { name: 'Borrar día' }));
    expect(await screen.findByText('Día borrado')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Editar con IA' })).toBeTruthy();
    expect(storedPlans().plans[0].days.map(d => d.label)).toEqual(['Día 1', 'Día 3']);
  });
});

describe('App · editar ejercicio', () => {
  const day1 = () => storedPlans().plans[0].days[0].exercises;

  const openExercise = async (user: UserEvent, name: string) => {
    render(<App />);
    await openPlanEditor(user);
    await user.click(screen.getByRole('button', { name: /^Día 1/ }));
    await user.click(screen.getByRole('button', { name: new RegExp(`^\\d+ ${name} `) }));
  };

  it('guarda el aviso de descanso', async () => {
    const user = userEvent.setup();
    await openExercise(user, 'Sentadilla');
    await user.click(screen.getByRole('button', { name: 'Menos descanso' }));
    await user.click(screen.getByRole('button', { name: 'Menos descanso' }));
    expect(day1()[0]).toMatchObject({ id: 'squat', rest: 90 });
  });

  it('une dos ejercicios en superserie y los deja seguidos', async () => {
    const user = userEvent.setup();
    await openExercise(user, 'Press militar');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Superserie con' }), 'squat');
    expect(day1().map(e => e.id)).toEqual(['squat', 'ohp', 'bench', 'pullup', 'row']);
    expect(day1()[0].superset).toBe(day1()[1].superset);
    expect(day1()[0].superset).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Día 1' }));
    expect(screen.getByText('Superserie')).toBeTruthy();
  });

  it('deshace la superserie con Ninguno', async () => {
    const user = userEvent.setup();
    await openExercise(user, 'Press militar');
    const select = () => screen.getByRole('combobox', { name: 'Superserie con' });
    await user.selectOptions(select(), 'squat');
    await user.selectOptions(select(), '');
    expect(day1().some(e => 'superset' in e)).toBe(false);
  });

  it('añadir ejercicio abre su pantalla y borrarlo vuelve al día', async () => {
    const user = userEvent.setup();
    render(<App />);
    await openPlanEditor(user);
    await user.click(screen.getByRole('button', { name: /^Día 1/ }));
    await user.click(screen.getByRole('button', { name: 'Añadir ejercicio' }));
    await user.type(screen.getByLabelText('Nombre'), 'Remo en polea');
    expect(day1().at(-1)).toMatchObject({ name: 'Remo en polea', sets: 3 });
    await user.click(screen.getByRole('button', { name: 'Borrar ejercicio' }));
    await user.click(screen.getAllByRole('button', { name: 'Borrar ejercicio' }).at(-1)!);
    expect(await screen.findByText('Ejercicio borrado')).toBeTruthy();
    expect(day1()).toHaveLength(5);
    expect(screen.getByRole('button', { name: 'Añadir ejercicio' })).toBeTruthy();
  });

  it('en el entreno la superserie alterna los dos ejercicios', async () => {
    const plans = structuredClone(DEFAULT_PLANS);
    plans.plans[0].days[0].exercises[0].superset = 'A';
    plans.plans[0].days[0].exercises[1].superset = 'A';
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(plans));
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    expect(screen.getByRole('heading', { level: 1, name: 'Superserie · ronda 1 de 3' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['Sentadilla', 'Press de banca']);
    expect(nextUp()).toBe('Marcar serie 1 de Sentadilla');
    await logSet(user, 1);
    expect(nextUp()).toBe('Marcar serie 1 de Press de banca');
    await logSet(user, 1, 'Press de banca');
    expect(nextUp()).toBe('Marcar serie 2 de Sentadilla');
    expect(screen.getByRole('heading', { level: 1, name: 'Superserie · ronda 2 de 3' })).toBeTruthy();
  });
});

describe('App · copiar, arrastrar y lo que se guarda', () => {
  const weight = (set: number, exercise = 'Sentadilla') =>
    screen.getByRole<HTMLInputElement>('textbox', { name: `${exercise}, serie ${set}, peso en kilos` });
  const reps = (set: number, exercise = 'Sentadilla') =>
    screen.getByRole<HTMLInputElement>('spinbutton', { name: new RegExp(`^${exercise}, serie ${set}, repeticiones`) });
  const table = () => [1, 2, 3].map(n => `${weight(n).value}×${reps(n).value}`);
  const wip = () => JSON.parse(localStorage.getItem('reps-wip')!) as Wip;

  const retype = async (user: UserEvent, field: HTMLInputElement, text: string) => {
    await user.click(field);
    await user.keyboard(text);
  };

  const seed = (sessions: Session[]) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify(sessions));
  };

  it('la primera vez cada serie copia la anterior al marcarla', async () => {
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    await logSet(user, 1);
    expect(table()).toEqual(['60×8', '60×8', '×']);
    await markSet(user, 2);
    expect(table()).toEqual(['60×8', '60×8', '60×8']);
    expect(wip().baseline!.squat).toEqual({ 1: { weight: '60' }, 2: { weight: '60' }, 3: { weight: '60' } });
  });

  it('subir el peso al marcar cambia las pendientes y la sesión guardada no lleva el anterior', async () => {
    seed([daySession('2026-10-01T10:00:00.000Z', '60')]);
    const user = userEvent.setup();
    render(<App />);
    await startDay(user, 'Día 1');
    expect(table()).toEqual(['60×8', '60×8', '60×8']);
    expect(wip().baseline!.squat).toEqual({ 1: { weight: '60' }, 2: { weight: '60' }, 3: { weight: '60' } });
    await retype(user, weight(1), '62,5');
    expect(table()).toEqual(['62,5×8', '60×8', '60×8']);
    await markSet(user, 1);
    expect(table()).toEqual(['62,5×8', '62,5×8', '62,5×8']);
    await openSummary(user);
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    await screen.findByText('✓ Entreno guardado');
    const saved = (JSON.parse(localStorage.getItem('reps-sessions')!) as Session[]).at(-1)!;
    expect(Object.keys(saved).sort()).toEqual(['date', 'dayId', 'exercises', 'names', 'notes', 'planId', 'unit']);
    expect(saved.exercises.squat[3]).toEqual({ weight: '62.5', reps: '8', done: false });
  });

  it('corregir el peso de una serie marcada cambia las pendientes al salir del campo', async () => {
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    await retype(user, weight(1), '625');
    await user.type(reps(1), '8');
    await markSet(user, 1);
    expect(table()).toEqual(['625×8', '625×8', '×']);
    await retype(user, weight(1), '62.5');
    expect(weight(2).value).toBe('625');
    await user.tab();
    expect(table()).toEqual(['62,5×8', '62,5×8', '×']);
    expect(wip().workout.squat[2].weight).toBe('62.5');
  });

  it('cambiar de ejercicio sin salir del campo también corrige las pendientes', async () => {
    const user = userEvent.setup();
    render(<App />);
    await startFirstDay(user);
    await retype(user, weight(1), '625');
    await user.type(reps(1), '8');
    await markSet(user, 1);
    await retype(user, weight(1), '62.5');
    expect(weight(2).value).toBe('625');
    fireEvent.click(screen.getByRole('button', { name: 'Ejercicio siguiente' }));
    expect(wip().workout.squat[2].weight).toBe('62.5');
    fireEvent.click(screen.getByRole('button', { name: 'Ejercicio anterior' }));
    expect(table()).toEqual(['62,5×8', '62,5×8', '×']);
  });

  it('la nota de hoy empieza vacía y la anterior se ve con su fecha', async () => {
    seed([{ ...daySession('2026-11-16T10:00:00.000Z', '60'), notes: { squat: 'Bajar más despacio' } }]);
    const user = userEvent.setup();
    render(<App />);
    await startDay(user, 'Día 1');
    expect(wip().notes).toEqual({});
    expect(screen.getByText('Nota del lun 16 nov: «Bajar más despacio».')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Notas y progreso de Sentadilla' })).toBeTruthy();
  });

  it('un entreno a medias sin peso anterior conserva sus notas y arrastra desde lo que tenía', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'plan1',
      dayId: 'day1',
      workout: { squat: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8', done: false }, 3: { weight: '', reps: '', done: false } } },
      notes: { squat: 'copiada' },
      startedAt: Date.now(),
    }));
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Retomar' }));
    expect(screen.getByRole('button', { name: 'Notas y progreso de Sentadilla, con nota de hoy' })).toBeTruthy();
    await retype(user, weight(1), '65');
    await user.tab();
    expect(table()).toEqual(['65×8', '65×8', '×']);
    await markSet(user, 2);
    expect(table()).toEqual(['65×8', '65×8', '65×8']);
  });

  it('tras duplicar el plan el relleno se encuentra por el nombre', async () => {
    seed([daySession('2026-11-16T10:00:00.000Z', '60')]);
    const user = userEvent.setup();
    render(<App />);
    await openPlans(user);
    await user.click(screen.getByRole('button', { name: 'Duplicar Full Body' }));
    await user.click(screen.getByRole('button', { name: 'Activar Full Body (copia)' }));
    await startFirstDay(user);
    expect(table()).toEqual(['60×8', '60×8', '60×8']);
    expect(screen.getByRole('region', { name: 'Sentadilla' }).querySelector('.last-line')!.textContent).toBe('Última vez: 60 kg × 8');
  });
});

describe('App · un texto que no es un peso no llega a los datos', () => {
  const weight = (set = 1, exercise = 'Sentadilla') =>
    screen.getByRole<HTMLInputElement>('textbox', { name: `${exercise}, serie ${set}, peso en kilos` });
  const reps = (set = 1, exercise = 'Sentadilla') =>
    screen.getByRole<HTMLInputElement>('spinbutton', { name: new RegExp(`^${exercise}, serie ${set}, repeticiones`) });
  const wip = () => JSON.parse(localStorage.getItem('reps-wip')!) as Wip;
  const sessions = () => JSON.parse(localStorage.getItem('reps-sessions')!) as Session[];
  const check = (set: number) => screen.getByRole('button', { name: `Marcar serie ${set} de Sentadilla` });
  const notice = () => within(screen.getByRole('region', { name: 'Sentadilla' })).getByRole('status').textContent;
  const tap = (name: string | RegExp) => user.click(screen.getByRole('button', { name }));
  let user: UserEvent;

  const replace = async (field: HTMLInputElement, text: string) => {
    await user.click(field);
    await user.paste(text);
  };

  const typeOver = async (field: HTMLInputElement, text: string) => {
    await user.click(field);
    await user.keyboard(text);
  };

  const returnTo = (field: HTMLInputElement) => act(() => {
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  });

  it.each(['kg', 'lb'])('en %s, marcar sin que el ✓ saque del campo guarda lo mismo que saliendo antes', async (unit) => {
    const label = unit === 'kg' ? 'kilos' : 'libras';
    const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: `Sentadilla, serie 1, peso en ${label}` });
    const run = async (mark: () => unknown) => {
      localStorage.clear();
      seed([threeSets({ weight: '60', reps: '8' })], unit);
      user = userEvent.setup();
      const view = render(<App />);
      await startDay(user, 'Día 1');
      await typeOver(field(), '65');
      await mark();
      expect(document.activeElement).toBe(check(2));
      const { workout, baseline } = wip();
      view.unmount();
      return { workout, baseline };
    };
    const left = await run(() => user.click(check(1)));
    const kept = await run(() => fireEvent.click(check(1)));
    expect(kept).toEqual(left);
    expect(kept.workout.squat).toEqual({
      1: { weight: '65', reps: '8', done: true },
      2: { weight: '65', reps: '8', done: false },
      3: { weight: '65', reps: '8', done: false },
    });
  });

  const seed = (list: Session[], unit?: string) => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify(list));
    if (unit) localStorage.setItem('reps-unit', unit);
  };

  const threeSets = (set: { weight: string; reps: string }): Session => ({
    ...daySession('2026-11-16T10:00:00.000Z', set.weight),
    exercises: { squat: Object.fromEntries([1, 2, 3].map(n => [n, { ...set, done: true }])) },
  });

  const startWithMarked = async () => {
    seed([threeSets({ weight: '62.5', reps: '8' })]);
    user = userEvent.setup();
    const view = render(<App />);
    await startDay(user, 'Día 1');
    await markSet(user, 1);
    return view;
  };

  const saveAndStartAgain = async () => {
    await openSummary(user);
    await tap(/^Guardar entreno/);
    await screen.findByText('✓ Entreno guardado');
    expect(sessions().at(-1)!.exercises.squat[1]).toEqual({ weight: '62.5', reps: '8', done: true });
    await tap('Repetir este día');
    expect([1, 2, 3].map(n => weight(n).value)).toEqual(['62,5', '62,5', '62,5']);
  };

  const UNREADABLE = ['62,,5', '65,,5', '12 kg', '1.000,5', ',', '-'];

  it.each(UNREADABLE)('una serie marcada conserva su peso al teclear %s, y así se guarda', async (text) => {
    await startWithMarked();
    await typeOver(weight(), text);
    expect(weight().value).toBe(text);
    expect(weight().getAttribute('aria-invalid')).toBe('true');
    expect(notice()).toBe('Ese peso no es un número');
    expect(wip().workout.squat[1]).toEqual({ weight: '62.5', reps: '8', done: true });
    await user.tab();
    expect(wip().workout.squat[1].weight).toBe('62.5');
    expect(wip().workout.squat[2].weight).toBe('62.5');
    await saveAndStartAgain();
  });

  it.each(UNREADABLE)('al pegar %s en una serie marcada tampoco se pierde', async (text) => {
    await startWithMarked();
    await replace(weight(), text);
    expect(weight().value).toBe(text);
    expect(wip().workout.squat[1].weight).toBe('62.5');
    await saveAndStartAgain();
  });

  it('cambiar de ejercicio y volver conserva el peso y el texto', async () => {
    await startWithMarked();
    await typeOver(weight(), '65,,5');
    await tap('Ejercicio siguiente');
    await tap('Ejercicio anterior');
    expect(weight().value).toBe('65,,5');
    expect(notice()).toBe('Ese peso no es un número');
    expect(wip().workout.squat[1].weight).toBe('62.5');
    await saveAndStartAgain();
  });

  it('también desde el índice y al volver del resumen', async () => {
    await startWithMarked();
    await typeOver(weight(), '65,,5');
    await tap(/Ver todos los ejercicios/);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Press de banca/ }));
    await openSummary(user);
    await tap('Seguir entrenando');
    await tap('Ejercicio anterior');
    expect(weight().value).toBe('65,,5');
    expect(wip().workout.squat[1].weight).toBe('62.5');
    await saveAndStartAgain();
  });

  it('al saltar solo al siguiente ejercicio el peso marcado sigue', async () => {
    await startWithMarked();
    await typeOver(weight(), '65,,5');
    await markSet(user, 2);
    await markSet(user, 3);
    expect(screen.getByRole('heading', { level: 1, name: 'Press de banca' })).toBeTruthy();
    expect(wip().workout.squat[1].weight).toBe('62.5');
    await saveAndStartAgain();
  });

  it('al reabrir la app el campo enseña el peso guardado, sin marcarlo como ilegible', async () => {
    const view = await startWithMarked();
    await typeOver(weight(), '65,,5');
    view.unmount();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Retomar' }));
    expect(weight().value).toBe('62,5');
    expect(weight().getAttribute('aria-invalid')).toBe('false');
    expect(notice()).toBe('');
  });

  it('en lb el peso guardado queda exactamente como estaba', async () => {
    seed([{ ...threeSets({ weight: '140', reps: '8' }), unit: 'lb' }], 'lb');
    user = userEvent.setup();
    render(<App />);
    await startDay(user, 'Día 1');
    const field = () => screen.getByRole<HTMLInputElement>('textbox', { name: 'Sentadilla, serie 1, peso en libras' });
    await markSet(user, 1);
    const before = wip().workout.squat[1];
    await typeOver(field(), '145,,5');
    await user.tab();
    expect(wip().workout.squat[1]).toEqual(before);
    await openSummary(user);
    await tap(/^Guardar entreno/);
    await screen.findByText('✓ Entreno guardado');
    expect(sessions().at(-1)!.exercises.squat[1]).toEqual({ weight: '140', reps: '8', done: true });
  });

  it.each([
    ['marcarla', 1],
    ['marcarla y desmarcarla', 2],
  ])('de vuelta en el campo, un texto así tras %s no deshace el peso con el que se marcó', async (_, taps) => {
    seed([threeSets({ weight: '60', reps: '8' })]);
    user = userEvent.setup();
    render(<App />);
    await startDay(user, 'Día 1');
    await typeOver(weight(), '65');
    for (let i = 0; i < taps; i++) fireEvent.click(check(1));
    expect(document.activeElement).toBe(check(2));
    returnTo(weight());
    await user.keyboard(',,5');
    expect(weight().value).toBe('65,,5');
    expect(wip().workout.squat[1].weight).toBe('65');
    await user.tab();
    expect([1, 2, 3].map(n => wip().workout.squat[n].weight)).toEqual(['65', '65', '65']);
  });

  it('sin salir del campo, tras escribir y desmarcar, un texto así vuelve al peso que había al desmarcar', async () => {
    await startWithMarked();
    await typeOver(weight(), '65');
    fireEvent.click(check(1));
    expect(document.activeElement).toBe(weight());
    await user.keyboard(',,');
    expect(weight().value).toBe('65,,');
    expect(wip().workout.squat[1]).toEqual({ weight: '65', reps: '8', done: false });
  });

  it('tras desmarcar una serie, escribir y marcarla, un texto así vuelve al peso con el que se marcó', async () => {
    await startWithMarked();
    await user.click(weight());
    fireEvent.click(check(1));
    await user.keyboard('65');
    fireEvent.click(check(1));
    returnTo(weight());
    await user.keyboard(',,');
    expect(weight().value).toBe('65,,');
    expect(wip().workout.squat[1]).toEqual({ weight: '65', reps: '8', done: true });
  });

  it.each([
    ['la primera vez, al copiar', null, '60'],
    ['con historial, al arrastrar', { weight: '60', reps: '8' }, '65'],
    ['sin peso la última vez, al arrastrar', { weight: '', reps: '8' }, '5'],
  ])('el texto de la serie 2 sigue %s', async (_, last, typed) => {
    seed(last ? [threeSets(last)] : []);
    user = userEvent.setup();
    render(<App />);
    if (last) await startDay(user, 'Día 1');
    else await startFirstDay(user);
    await typeOver(weight(2), '7,,5');
    await typeOver(weight(1), typed);
    if (!last) await typeOver(reps(1), '8');
    await markSet(user, 1);
    expect(weight(2).value).toBe('7,,5');
    expect(weight(2).getAttribute('aria-invalid')).toBe('true');
    expect(check(2).closest('.set-row')!.classList.contains('blank')).toBe(true);
    await markSet(user, 2);
    expect(check(2).getAttribute('aria-pressed')).toBe('false');
    expect(document.activeElement).toBe(weight(2));
    expect(notice()).toBe('Ese peso no es un número');
  });
});

describe('App · una sola zona principal', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    window.repsInstallPrompt = undefined;
    vi.restoreAllMocks();
  });

  const mains = () => document.querySelectorAll('main').length;

  it('en cada pantalla, desde que carga', async () => {
    const user = userEvent.setup();
    const tap = (name: string | RegExp) => user.click(screen.getByRole('button', { name }));
    const view = render(<App />);
    expect(mains()).toBe(1);
    await screen.findByRole('button', { name: 'Empezar entreno' });
    const seen: [string, number][] = [['hoy', mains()]];
    const look = (name: string) => seen.push([name, mains()]);
    await tap('Progreso');
    look('progreso');
    await tap('Planes');
    look('planes');
    await tap('Editar Full Body');
    look('plan');
    await tap(/^Día 1/);
    look('día');
    await tap(/^1 Sentadilla /);
    look('ejercicio');
    await tap('Día 1');
    await tap('Full Body');
    const imported = createPlanFile(structuredClone(DEFAULT_PLANS.plans[0]), [], new Date(), { lang: 'es', unit: 'kg' });
    imported.plan.days[0].label = 'Pierna';
    fireEvent.change(view.container.querySelector('input[type="file"]')!, {
      target: { files: [new File([JSON.stringify(imported)], 'plan.json', { type: 'application/json' })] },
    });
    await screen.findByRole('heading', { name: 'Revisar cambios' });
    look('importación');
    await tap('Cancelar');
    await tap('Planes');
    await tap('Hoy');
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn(() => Promise.resolve()),
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    });
    act(() => { window.dispatchEvent(event); });
    await startFirstDay(user);
    look('entreno');
    await logSet(user, 1);
    await openSummary(user);
    look('resumen');
    await tap(/^Guardar entreno/);
    await screen.findByRole('heading', { name: 'Entreno guardado' });
    look('guardado');
    expect(seen).toEqual(seen.map(([name]) => [name, 1]));
    expect(seen).toHaveLength(10);
  });
});

describe('App · oferta de instalar', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  });

  afterEach(() => {
    window.repsInstallPrompt = undefined;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  type Choice = { outcome: 'accepted' | 'dismissed' };

  const installable = (userChoice: Promise<Choice>) => {
    const prompt = vi.fn(() => Promise.resolve());
    const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), { prompt, userChoice });
    act(() => { window.dispatchEvent(event); });
    return prompt;
  };

  const openInstallable = async (
    outcome: Choice['outcome'] = 'accepted',
    userChoice: Promise<Choice> = Promise.resolve({ outcome }),
  ) => {
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('button', { name: 'Empezar entreno' });
    return { user, prompt: installable(userChoice) };
  };

  const finishAndSave = async (user: UserEvent) => {
    await openSummary(user);
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
  };

  const saveFirstWorkout = async (user: UserEvent) => {
    await startFirstDay(user);
    await logSet(user, 1);
    await finishAndSave(user);
  };

  const savedTitle = () => screen.queryByRole('heading', { level: 1, name: 'Entreno guardado' });

  const offer = () => screen.queryByRole('button', { name: 'Instalar la app' });

  const atHome = async () => {
    expect(await screen.findByRole('button', { name: 'Hoy' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Repetir este día' })).toBeTruthy();
    expect(savedTitle()).toBeNull();
  };

  const storedCount = () => (JSON.parse(localStorage.getItem('reps-sessions')!) as Session[]).length;

  it('no ofrece nada antes del primer entreno ni en el resumen sin guardar', async () => {
    const { user } = await openInstallable();
    expect(offer()).toBeNull();
    await startFirstDay(user);
    await logSet(user, 1);
    await openSummary(user);
    expect(offer()).toBeNull();
  });

  it('ofrece instalar al guardar, con el entreno ya guardado y nada a medias', async () => {
    const { user, prompt } = await openInstallable();
    await saveFirstWorkout(user);
    expect(savedTitle()).toBeTruthy();
    expect(offer()).toBeTruthy();
    expect(screen.queryByText('✓ Entreno guardado')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Hoy' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Seguir entrenando' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Guardar entreno/ })).toBeNull();
    expect(document.querySelector('.app')!.className).toBe('app app-workout');
    expect(document.querySelector('.tile-value')!.textContent).toBe('1/15');
    expect(storedCount()).toBe(1);
    expect(localStorage.getItem('reps-wip')).toBeNull();
    expect(localStorage.getItem('reps-rest')).toBeNull();
    expect(localStorage.getItem('reps-install-hint')).toBeNull();
    expect(prompt).not.toHaveBeenCalled();
  });

  it('el récord y la subida se comparan con lo anterior, no con el entreno recién guardado', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([daySession('2026-10-01T10:00:00.000Z', '55')]));
    const { user } = await openInstallable();
    await startDay(user, 'Día 1');
    const weight = screen.getByRole('textbox', { name: 'Sentadilla, serie 1, peso en kilos' });
    await user.clear(weight);
    await user.type(weight, '60');
    await markSet(user, 1);
    await finishAndSave(user);
    expect(savedTitle()).toBeTruthy();
    expect([...document.querySelectorAll('.summary-head .badge')].map(badge => badge.textContent)).toEqual(['Récord', '+5 kg']);
  });

  it('«Ahora no» va a Hoy sin abrir el diálogo y no vuelve a preguntar', async () => {
    const { user, prompt } = await openInstallable();
    await saveFirstWorkout(user);
    await user.click(screen.getByRole('button', { name: 'Ahora no' }));
    await atHome();
    expect(prompt).not.toHaveBeenCalled();
    expect(localStorage.getItem('reps-install-hint')).toBe('dismissed');
    await user.click(screen.getByRole('button', { name: 'Repetir este día' }));
    await markNext(user);
    await finishAndSave(user);
    expect(await screen.findByText('✓ Entreno guardado')).toBeTruthy();
    expect(savedTitle()).toBeNull();
    expect(storedCount()).toBe(2);
  });

  it.each([
    ['aceptado', 'accepted'],
    ['cancelado', 'dismissed'],
  ] as const)('con el diálogo %s va a Hoy y no vuelve a preguntar', async (_, outcome) => {
    const { user, prompt } = await openInstallable(outcome);
    await saveFirstWorkout(user);
    await user.click(screen.getByRole('button', { name: 'Instalar la app' }));
    await atHome();
    expect(prompt).toHaveBeenCalledOnce();
    expect(localStorage.getItem('reps-install-hint')).toBe('dismissed');
  });

  it('si el aviso del navegador desaparece, la pantalla conserva sus salidas', async () => {
    const { user, prompt } = await openInstallable();
    await saveFirstWorkout(user);
    act(() => { window.dispatchEvent(new Event('appinstalled')); });
    await user.click(screen.getByRole('button', { name: 'Instalar la app' }));
    await atHome();
    expect(prompt).not.toHaveBeenCalled();
  });

  it.each([
    ['en Planes', async (user: UserEvent) => openPlans(user), () => screen.getByRole('heading', { level: 1, name: 'Planes' })],
    [
      'en otro entreno',
      async (user: UserEvent) => user.click(screen.getByRole('button', { name: 'Repetir este día' })),
      () => screen.getByRole('button', { name: 'Terminar' }),
    ],
  ])('un diálogo contestado tarde, estando ya %s, no cambia de pantalla', async (_, leaveTo, there) => {
    let choose: (choice: Choice) => void = () => {};
    const { user, prompt } = await openInstallable('accepted', new Promise(resolve => { choose = resolve; }));
    await saveFirstWorkout(user);
    await user.click(screen.getByRole('button', { name: 'Instalar la app' }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(savedTitle()).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Ahora no' }));
    await atHome();
    await leaveTo(user);
    expect(there()).toBeTruthy();
    await act(async () => { choose({ outcome: 'accepted' }); });
    expect(there()).toBeTruthy();
  });

  it('al reintentar tras un fallo, el aviso del error no se queda sobre «Entreno guardado»', async () => {
    const { data, storage } = fakeStorage(
      { 'reps-version': '3', 'reps-sessions': JSON.stringify([daySession('2026-10-01T10:00:00.000Z', '60')]) },
    );
    const write = storage.setItem;
    let full = true;
    storage.setItem = (key, value) => {
      if (full && key === 'reps-sessions') throw new Error('QuotaExceededError');
      write(key, value);
    };
    vi.stubGlobal('localStorage', storage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { user } = await openInstallable();
    await startDay(user, 'Día 1');
    await markNext(user);
    await finishAndSave(user);
    expect(document.querySelector('.toast.show')!.textContent).toContain('No se pudo guardar el entreno');
    full = false;
    await user.click(screen.getByRole('button', { name: /^Guardar entreno/ }));
    expect(savedTitle()).toBeTruthy();
    expect(document.querySelector('.toast.show')).toBeNull();
    expect(JSON.parse(data.get('reps-sessions')!)).toHaveLength(2);
  });

  it('quien ya contestó va a Hoy con el aviso de guardado', async () => {
    localStorage.setItem('reps-install-hint', 'dismissed');
    const { user } = await openInstallable();
    await saveFirstWorkout(user);
    expect(await screen.findByText('✓ Entreno guardado')).toBeTruthy();
    await atHome();
  });

  it('si no se puede instalar va a Hoy con el aviso de guardado', async () => {
    const user = userEvent.setup();
    render(<App />);
    await saveFirstWorkout(user);
    expect(await screen.findByText('✓ Entreno guardado')).toBeTruthy();
    await atHome();
    expect(localStorage.getItem('reps-install-hint')).toBeNull();
  });

  it('si no se puede guardar no ofrece nada y conserva el entreno', async () => {
    const { data, storage } = fakeStorage(
      { 'reps-version': '3', 'reps-sessions': JSON.stringify([daySession('2026-10-01T10:00:00.000Z', '60')]) },
      'reps-sessions',
    );
    vi.stubGlobal('localStorage', storage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { user } = await openInstallable();
    await startDay(user, 'Día 1');
    await markNext(user);
    await finishAndSave(user);
    expect(await screen.findByText(/No se pudo guardar el entreno/)).toBeTruthy();
    expect(savedTitle()).toBeNull();
    expect(offer()).toBeNull();
    expect(screen.getByRole('button', { name: 'Seguir entrenando' })).toBeTruthy();
    expect(data.get('reps-wip')).toBeTruthy();
    expect(data.get('reps-install-hint')).toBeUndefined();
  });

  it('dos toques en Guardar entreno lo guardan una sola vez y ofrecen instalar', async () => {
    const { user } = await openInstallable();
    await startFirstDay(user);
    await logSet(user, 1);
    await openSummary(user);
    const save = screen.getByRole('button', { name: /^Guardar entreno/ });
    await act(async () => {
      save.click();
      await new Promise(resolve => setTimeout(resolve));
      expect(save.isConnected).toBe(true);
      save.click();
    });
    expect(storedCount()).toBe(1);
    expect(savedTitle()).toBeTruthy();
    expect(document.querySelector('.summary-head .badge')).toBeNull();
  });

  it('la entrada de Planes pide la instalación sin salir ni dar nada por contestado', async () => {
    const { user, prompt } = await openInstallable('accepted');
    await openPlans(user);
    await user.click(screen.getByRole('button', { name: 'Instalar la app' }));
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.getByRole('heading', { level: 1, name: 'Planes' })).toBeTruthy();
    expect(offer()).toBeNull();
    expect(localStorage.getItem('reps-install-hint')).toBeNull();
  });
});

describe('App · mudanza desde la dirección antigua', () => {
  const planNamed = (name: string): PlansState => ({ activePlanId: 'plan1', plans: [{ ...DEFAULT_PLANS.plans[0], name }] });

  const own = { plans: planNamed('Plan de aquí'), sessions: [daySession('2026-10-01T10:00:00.000Z', '40')] };

  const incoming = {
    plans: planNamed('Plan que llega'),
    sessions: [daySession('2026-10-05T10:00:00.000Z', '60'), daySession('2026-10-08T10:00:00.000Z', '65')],
  };

  const unfinished: Record<string, string> = {
    'reps-wip': JSON.stringify({
      planId: 'plan1',
      dayId: 'day1',
      workout: { squat: { 1: { weight: '50', reps: '8', done: true } } },
      notes: {},
      startedAt: Date.now(),
      unit: 'kg',
    } satisfies Wip),
    'reps-rest': JSON.stringify({ startedAt: null, alertSeconds: null }),
  };

  const entriesOf = (data: { plans?: PlansState; sessions?: Session[] }, extra: Record<string, string> = {}) => ({
    'reps-lang': 'es',
    'reps-version': '3',
    ...(data.plans ? { 'reps-plans': JSON.stringify(data.plans) } : {}),
    ...(data.sessions ? { 'reps-sessions': JSON.stringify(data.sessions) } : {}),
    ...extra,
  });

  const put = (entries: Record<string, string>) =>
    Object.entries(entries).forEach(([key, value]) => localStorage.setItem(key, value));

  const snapshot = () => Object.fromEntries(
    Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!).map(key => [key, localStorage.getItem(key)!]),
  );

  const linkWith = (data: { plans: PlansState; sessions: Session[] }, unit: 'kg' | 'lb' = 'lb', version?: number) => {
    const backup = createBackup(data.plans, data.sessions, new Date(), unit);
    return encodeMove(JSON.stringify(version ? { ...backup, version } : backup));
  };

  const arrive = async (data = incoming) => {
    window.gymdiaryMove = await linkWith(data);
  };

  const planShown = (name: string) => screen.findByRole('button', { name });

  const question = () => screen.findByRole('alertdialog', { name: '¿Reemplazar tus datos?' });

  const toastText = () => document.querySelector('.toast.show')?.textContent;

  const answer = async (name: 'Cancelar' | 'Reemplazar') => {
    const dialog = await question();
    await userEvent.setup().click(within(dialog).getByRole('button', { name }));
  };

  const expectImported = (stored: Record<string, string | null>) => {
    expect(JSON.parse(stored['reps-plans']!)).toEqual(incoming.plans);
    expect(JSON.parse(stored['reps-sessions']!)).toEqual(incoming.sessions.map(s => ({ ...s, notes: {} })));
    expect(stored['reps-unit']).toBe('lb');
  };

  beforeEach(() => {
    localStorage.removeItem('reps-plans');
  });

  afterEach(() => {
    delete window.gymdiaryMove;
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('la app de la dirección nueva no avisa de ninguna mudanza', async () => {
    put(entriesOf(own));
    render(<App />);
    await planShown('Plan de aquí');
    expect(document.querySelector('.move')).toBeNull();
    expect(screen.queryByText('Nos mudamos')).toBeNull();
  });

  it('en la dirección antigua Hoy enlaza la app nueva con los datos sin escribir nada', async () => {
    vi.stubEnv('BASE_URL', '/reps/');
    put(entriesOf(own, { 'reps-unit': 'lb' }));
    const before = snapshot();
    render(<App />);
    const link = await screen.findByRole<HTMLAnchorElement>('link', { name: /^Nos mudamos/ });
    const url = new URL(link.getAttribute('href')!);
    expect(`${url.origin}${url.pathname}${url.search}`).toBe('https://gymdiary.pages.dev/app/es/');
    expect(await decodeMove(url.hash)).toMatchObject({ ok: true, plans: own.plans, sessions: own.sessions, unit: 'lb' });
    expect(snapshot()).toEqual(before);
  });

  it('en la dirección antigua la copia en archivo se descarga desde el aviso si los datos no caben', async () => {
    vi.stubEnv('BASE_URL', '/reps/');
    const note = randomBytes(90_000).toString('base64');
    const sessions = [{ ...own.sessions[0], notes: { squat: note } }];
    put(entriesOf({ plans: own.plans, sessions }));
    const before = snapshot();
    const files: Blob[] = [];
    vi.spyOn(URL, 'createObjectURL').mockImplementation((file) => {
      files.push(file as Blob);
      return 'blob:copia';
    });
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Exportar copia' }));
    expect(files).toHaveLength(1);
    expect(JSON.parse(await files[0].text())).toMatchObject({ app: 'reps', plans: own.plans, sessions });
    expect(snapshot()).toEqual(before);
  });

  it('en una app sin datos los importa sin preguntar, una sola vez', async () => {
    await arrive();
    const { unmount } = render(<App />);
    await planShown('Plan que llega');
    expect(toastText()).toBe('✓ Datos importados');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(window.gymdiaryMove).toBeUndefined();
    expectImported(snapshot());
    const imported = snapshot();
    unmount();
    render(<App />);
    await planShown('Plan que llega');
    expect(toastText()).toBeUndefined();
    expect(snapshot()).toEqual(imported);
  });

  it('una app que ya se abrió pero sigue sin datos tampoco pregunta', async () => {
    put({ 'reps-lang': 'es', 'reps-version': '3', 'reps-sessions': '[]' });
    await arrive();
    render(<App />);
    await planShown('Plan que llega');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expectImported(snapshot());
  });

  it.each([
    ['planes guardados', entriesOf({ plans: own.plans }), 'Plan de aquí'],
    ['algún entreno', entriesOf({ sessions: own.sessions }), 'Full Body'],
  ])('con %s pregunta antes y cancelar lo deja todo igual', async (_, entries, plan) => {
    put(entries);
    await arrive();
    render(<App />);
    const dialog = await question();
    expect(dialog.textContent).toContain('Lo que tienes en esta app se reemplazará por lo de la app anterior: 1 plan y 2 entrenos.');
    expect(dialog.textContent).not.toContain('Se reemplazarán tus datos');
    expect(dialog.textContent).not.toContain('entreno a medias');
    expect(snapshot()).toEqual(entries);
    await answer('Cancelar');
    await planShown(plan);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(toastText()).toBeUndefined();
    expect(snapshot()).toEqual(entries);
    expect(window.gymdiaryMove).toBeUndefined();
  });

  const unreadableSessions = '[{"bad":1}]';

  it.each([
    ['reps-plans', corruptPlans, 'la primera vez que se ven', false],
    ['reps-plans', corruptPlans, 'con la copia ya guardada', true],
    ['reps-sessions', unreadableSessions, 'la primera vez que se ven', false],
    ['reps-sessions', unreadableSessions, 'con la copia ya guardada', true],
  ])('con %s dañado (%s), %s, pregunta antes y no lo toca al cancelar', async (key, damaged, _, copied) => {
    const copy = { [`${key}-corrupt`]: damaged };
    const entries = entriesOf({}, { [key]: damaged, ...(copied ? copy : {}) });
    put(entries);
    await arrive();
    render(<App />);
    await answer('Cancelar');
    await planShown('Full Body');
    if (copied) expect(toastText()).toBeUndefined();
    else expect(toastText()).toMatch(/datos dañados/);
    expect(snapshot()).toEqual({ ...entries, ...copy });
  });

  it('con datos dañados que la propia carga reescribe también pregunta', async () => {
    put({ 'reps-lang': 'es', 'reps-sessions': '[null]' });
    await arrive();
    render(<App />);
    await answer('Cancelar');
    await planShown('Full Body');
    expect(toastText()).toMatch(/datos dañados/);
    expect(localStorage.getItem('reps-sessions-corrupt')).toBe('[null]');
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });

  it('con datos dañados, si no hay espacio dice que no se ha importado en vez de avisar del daño', async () => {
    const entries: Record<string, string> = entriesOf({}, { 'reps-plans': corruptPlans });
    const data = noRoomForIncoming(entries);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await arrive();
    render(<App />);
    await answer('Reemplazar');
    await planShown('Full Body');
    expect(toastText()).toBe('✗ No hay espacio para importar');
    expect(Object.fromEntries(data)).toEqual({ ...entries, 'reps-plans-corrupt': corruptPlans });
  });

  it('con datos dañados, si no puede guardar porque llegan datos más nuevos lo dice en vez de avisar del daño', async () => {
    put(entriesOf({}, { 'reps-plans': corruptPlans }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await arrive();
    render(<App />);
    await question();
    localStorage.setItem('reps-version', '4');
    const newer = snapshot();
    await answer('Reemplazar');
    await planShown('Full Body');
    expect(toastText()).toBe('✗ Tus datos son de una versión más nueva de gymdiary. Recarga la app');
    expect(snapshot()).toEqual(newer);
  });

  it('con datos dañados, al importar sigue avisando del daño', async () => {
    put(entriesOf({}, { 'reps-plans': corruptPlans }));
    await arrive();
    render(<App />);
    await answer('Reemplazar');
    await planShown('Plan que llega');
    expect(toastText()).toMatch(/datos dañados/);
    expectImported(snapshot());
  });

  it('al aceptar reemplaza los datos', async () => {
    put(entriesOf(own, { 'reps-unit': 'kg' }));
    await arrive();
    render(<App />);
    await answer('Reemplazar');
    await planShown('Plan que llega');
    expect(toastText()).toBe('✓ Datos importados');
    expectImported(snapshot());
    await userEvent.setup().click(screen.getByRole('button', { name: /^Día 1/ }));
    expect(screen.getByText('142,5 lb')).toBeTruthy();
  });

  const noRoomForIncoming = (entries: Record<string, string>) => {
    const { data, storage } = fakeStorage(entries);
    vi.stubGlobal('localStorage', {
      ...storage,
      setItem: (key: string, value: string) => {
        if (key === 'reps-plans' && value.includes('Plan que llega')) throw new Error('QuotaExceededError');
        storage.setItem(key, value);
      },
    });
    return data;
  };

  it('si no hay espacio deja los datos que había y avisa', async () => {
    const entries: Record<string, string> = entriesOf(own, { 'reps-unit': 'kg' });
    const data = noRoomForIncoming(entries);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await arrive();
    render(<App />);
    await answer('Reemplazar');
    await planShown('Plan de aquí');
    expect(toastText()).toBe('✗ No hay espacio para importar');
    expect(Object.fromEntries(data)).toEqual(entries);
    expect(window.gymdiaryMove).toBeUndefined();
  });

  it('si mientras pregunta llegan datos de una versión más nueva no escribe y lo dice', async () => {
    put(entriesOf(own));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    await arrive();
    render(<App />);
    await question();
    localStorage.setItem('reps-version', '4');
    const newer = snapshot();
    await answer('Reemplazar');
    await planShown('Plan de aquí');
    expect(toastText()).toBe('✗ Tus datos son de una versión más nueva de gymdiary. Recarga la app');
    expect(snapshot()).toEqual(newer);
  });

  it.each([
    ['que no trae datos válidos', async () => '#move=zAAAA', '✗ El enlace no trae datos válidos. Usa «Exportar copia» en la app anterior e impórtala aquí'],
    ['de una versión más nueva', () => linkWith(incoming, 'lb', 99), '✗ Esta copia es de una versión más nueva de gymdiary. Actualiza la app e inténtalo de nuevo'],
  ])('con un enlace %s avisa y no cambia nada', async (_, link, message) => {
    const entries = entriesOf(own);
    put(entries);
    window.gymdiaryMove = await link();
    render(<App />);
    await planShown('Plan de aquí');
    expect(toastText()).toBe(message);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(snapshot()).toEqual(entries);
    expect(window.gymdiaryMove).toBeUndefined();
  });

  it('con los mismos datos que ya hay no pregunta ni escribe', async () => {
    const stored = { plans: incoming.plans, sessions: incoming.sessions.map(s => ({ ...s, notes: {} })) };
    const entries = entriesOf(stored, { 'reps-unit': 'kg' });
    put(entries);
    await arrive(stored);
    render(<App />);
    await planShown('Plan que llega');
    expect(toastText()).toBe('✓ Tus datos ya estaban aquí');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(snapshot()).toEqual(entries);
  });

  const sameAsIncoming = { plans: incoming.plans, sessions: incoming.sessions.map(s => ({ ...s, notes: {} })) };

  it('si ya está todo y aquí no se había elegido unidad, se queda con la que llega', async () => {
    const entries = entriesOf(sameAsIncoming);
    put(entries);
    await arrive();
    render(<App />);
    await planShown('Plan que llega');
    expect(toastText()).toBe('✓ Tus datos ya estaban aquí');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(snapshot()).toEqual({ ...entries, 'reps-unit': 'lb' });
    await userEvent.setup().click(screen.getByRole('button', { name: /^Día 1/ }));
    expect(screen.getByText('142,5 lb')).toBeTruthy();
  });

  it('en inglés, si ya está todo, no pregunta la unidad que llega con los datos', async () => {
    const entries = entriesOf(sameAsIncoming, { 'reps-lang': 'en' });
    put(entries);
    await arrive();
    render(<App lang="en" />);
    await planShown('Plan que llega');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(toastText()).toBe('✓ Your data was already here');
    expect(snapshot()).toEqual({ ...entries, 'reps-unit': 'lb' });
  });

  it('un día con un color que no es un color llega cambiado, y el segundo toque lo reconoce', async () => {
    const [plan] = incoming.plans.plans;
    const days = plan.days.map((day, i) => (i === 0 ? { ...day, color: 'url(https://example.invalid/x.png)' } : day));
    const odd = { plans: { ...incoming.plans, plans: [{ ...plan, days }] }, sessions: incoming.sessions };
    await arrive(odd);
    const { unmount } = render(<App />);
    await planShown('Plan que llega');
    expect(localStorage.getItem('reps-plans')).not.toContain('url(');
    expect(document.body.innerHTML).not.toContain('url(');
    const imported = snapshot();
    unmount();
    await arrive(odd);
    render(<App />);
    await planShown('Plan que llega');
    expect(toastText()).toBe('✓ Tus datos ya estaban aquí');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(snapshot()).toEqual(imported);
  });

  const moved = {
    plans: {
      activePlanId: 'plan2',
      plans: [...incoming.plans.plans, { ...planNamed('Creado aquí').plans[0], id: 'plan2' }],
    },
    sessions: [
      ...incoming.sessions.map(s => ({ ...s, notes: {} })),
      { ...daySession('2026-10-15T10:00:00.000Z', '70'), notes: {} },
    ],
  };

  it('si ya está todo lo que llega no pregunta, aunque aquí haya entrenos y planes nuevos', async () => {
    const entries = entriesOf(moved, { 'reps-unit': 'kg' });
    put(entries);
    await arrive();
    render(<App />);
    await planShown('Creado aquí');
    expect(toastText()).toBe('✓ Tus datos ya estaban aquí');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(snapshot()).toEqual(entries);
    expect(window.gymdiaryMove).toBeUndefined();
  });

  it.each([
    ['un entreno que aquí no está', {
      plans: incoming.plans,
      sessions: [...incoming.sessions, daySession('2026-09-28T10:00:00.000Z', '55')],
    }],
    ['un entreno que aquí se corrigió', {
      plans: incoming.plans,
      sessions: [daySession('2026-10-05T10:00:00.000Z', '62.5'), incoming.sessions[1]],
    }],
    ['un plan que aquí se editó', { plans: planNamed('Antes de editarlo'), sessions: incoming.sessions }],
  ])('si llega %s pregunta antes', async (_, data) => {
    const entries = entriesOf(moved, { 'reps-unit': 'kg' });
    put(entries);
    await arrive(data);
    render(<App />);
    await answer('Cancelar');
    await planShown('Creado aquí');
    expect(toastText()).toBeUndefined();
    expect(snapshot()).toEqual(entries);
  });

  it('con planes sin guardar nunca da por hecho que el plan de ejemplo que llega ya está', async () => {
    const entries = entriesOf({ sessions: own.sessions });
    put(entries);
    await arrive({ plans: DEFAULT_PLANS, sessions: [] });
    render(<App />);
    await answer('Cancelar');
    await planShown('Full Body');
    expect(snapshot()).toEqual(entries);
  });

  it('en inglés la pregunta dice qué se pierde y de dónde llega lo nuevo', async () => {
    put(entriesOf(own, { 'reps-unit': 'kg', 'reps-lang': 'en' }));
    await arrive();
    render(<App lang="en" />);
    const dialog = await screen.findByRole('alertdialog', { name: 'Replace your data?' });
    expect(dialog.textContent)
      .toContain("What you have in this app will be replaced with what's in the old app: 1 plan and 2 workouts.");
  });

  it('en inglés no pregunta la unidad si llega con los datos', async () => {
    await arrive();
    render(<App lang="en" />);
    await planShown('Plan que llega');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(toastText()).toBe('✓ Data imported');
    await userEvent.setup().click(screen.getByRole('button', { name: /^Día 1/ }));
    expect(screen.getByText('142.5 lb')).toBeTruthy();
    expectImported(snapshot());
  });

  it('en inglés, con un enlace roto, pregunta la unidad y después avisa', async () => {
    window.gymdiaryMove = '#move=zAAAA';
    render(<App lang="en" />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Pounds (lb)' }));
    expect(await screen.findByRole('heading', { name: 'How many days do you train?' })).toBeTruthy();
    expect(toastText()).toMatch(/^✗ The link has no valid data/);
  });

  it('con un entreno a medias avisa de que se perderá y al cancelar ofrece retomarlo', async () => {
    const entries = entriesOf({}, unfinished);
    put(entries);
    await arrive();
    render(<App />);
    expect((await question()).textContent)
      .toContain('Lo que tienes en esta app se reemplazará por lo de la app anterior: 1 plan y 2 entrenos. Se perderá también tu entreno a medias.');
    await answer('Cancelar');
    expect(await screen.findByRole('alertdialog', { name: 'Tienes un entreno sin terminar' })).toBeTruthy();
    expect(snapshot()).toEqual(entries);
  });

  it('al aceptar descarta el entreno a medias', async () => {
    put(entriesOf(own, unfinished));
    await arrive();
    render(<App />);
    await answer('Reemplazar');
    await planShown('Plan que llega');
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(localStorage.getItem('reps-wip')).toBeNull();
    expect(localStorage.getItem('reps-rest')).toBeNull();
    expectImported(snapshot());
  });
});

describe('App · primera vez', () => {
  const heading = () => screen.findByRole('heading', { name: '¿Cuántos días entrenas?' });

  const use = (user: UserEvent, name: string) => user.click(screen.getByRole('button', { name: `Usar esta rutina: ${name}` }));

  const addNamedExercise = async (user: UserEvent, name: string) => {
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    await user.click(screen.getByRole('button', { name: 'Añadir día' }));
    await user.click(screen.getByRole('button', { name: 'Añadir ejercicio' }));
    await user.type(screen.getByRole('textbox', { name: 'Nombre' }), name);
  };

  const upload = (container: HTMLElement, data: unknown) => {
    const file = new File([JSON.stringify(data)], 'datos.json', { type: 'application/json' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
  };

  beforeEach(() => {
    localStorage.clear();
  });

  it('sin datos abre la pantalla de rutinas, sin pestañas y sin guardar planes', async () => {
    render(<App />);
    await heading();
    expect(screen.queryByRole('button', { name: 'Hoy' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Planes' })).toBeNull();
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });

  it('sin datos, no enseña la marca hasta que sale la pantalla de primera vez', async () => {
    render(<App />);
    expect(screen.queryByText('gymdiary')).toBeNull();
    await heading();
    expect(screen.getByRole('link', { name: 'gymdiary' }).getAttribute('href')).toBe('/es/');
  });

  it('usar una rutina la guarda sola, la activa y abre Hoy con su primer entreno', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: '4' }));
    await use(user, 'Torso-Pierna');
    expect(await screen.findByRole('heading', { level: 2, name: 'Torso A' })).toBeTruthy();
    expect(screen.getByText(/^Tu primer entreno · /)).toBeTruthy();
    expect(screen.getByText('Hoy escribes el peso y las reps. La próxima vez saldrán solos.')).toBeTruthy();
    expect(storedPlans().activePlanId).toBe('upper-lower');
    expect(storedPlans().plans.map(p => p.id)).toEqual(['upper-lower']);
    unmount();
    render(<App />);
    expect(await screen.findByRole('heading', { level: 2, name: 'Torso A' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeNull();
  });

  it('Ver una rutina enseña sus entrenos, vuelve con los mismos días y puede usarla', async () => {
    const user = userEvent.setup();
    render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: '5' }));
    await user.click(screen.getByRole('button', { name: 'Ver Push-Pull-Legs' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Push-Pull-Legs' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['Empuje', 'Tirón', 'Pierna']);
    await user.click(screen.getByRole('button', { name: 'Rutinas' }));
    expect(screen.getByRole('button', { name: '5' }).getAttribute('aria-pressed')).toBe('true');
    await user.click(screen.getByRole('button', { name: 'Ver Push-Pull-Legs' }));
    await user.click(screen.getByRole('button', { name: 'Usar esta rutina' }));
    expect(await screen.findByRole('heading', { level: 2, name: 'Empuje' })).toBeTruthy();
    expect(storedPlans().activePlanId).toBe('push-pull-legs');
  });

  it('quien ya usa el plan por defecto, con entrenos pero sin planes, sigue en Hoy', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([{
      planId: 'plan1', dayId: 'day1', date: '2026-10-01T10:00:00.000Z', exercises: {}, notes: {},
    }]));
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Full Body' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeNull();
  });

  it('con un entreno a medias y sin datos ofrece retomarlo y al descartarlo abre Hoy', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'plan1',
      dayId: 'day1',
      workout: { squat: { 1: { weight: '50', reps: '8', done: true } } },
      notes: {},
      startedAt: Date.now(),
    } satisfies Wip));
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));
    await user.click(await screen.findByRole('button', { name: 'Descartar' }));
    expect(await screen.findByRole('button', { name: 'Full Body' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeNull();
  });

  it('con los planes dañados abre Hoy y no la pantalla de rutinas', async () => {
    localStorage.setItem('reps-plans', corruptPlans);
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Full Body' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeNull();
  });

  it('con entrenos dañados y sin planes abre Hoy, también en la carga siguiente', async () => {
    localStorage.setItem('reps-sessions', '[null]');
    const first = render(<App />);
    expect(await screen.findByRole('button', { name: 'Full Body' })).toBeTruthy();
    expect(localStorage.getItem('reps-sessions-corrupt')).toBe('[null]');
    first.unmount();
    render(<App />);
    expect(await screen.findByRole('button', { name: 'Full Body' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeNull();
  });

  it('Tengo una copia reemplaza los datos con la copia y abre Hoy', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await heading();
    const plans: PlansState = { activePlanId: 'p9', plans: [{ id: 'p9', name: 'Mi copia', days: [] }] };
    await user.click(screen.getByRole('button', { name: 'Tengo una copia' }));
    upload(container, createBackup(plans, [], new Date()));
    await user.click(await screen.findByRole('button', { name: 'Reemplazar' }));
    expect(await screen.findByRole('button', { name: 'Mi copia' })).toBeTruthy();
    expect(storedPlans()).toEqual(plans);
  });

  it('Crear la mía y volver sin nada deja la pantalla de rutinas y no guarda nada', async () => {
    const user = userEvent.setup();
    render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Nombre del plan' }).value).toBe('Plan 1');
    await user.click(screen.getByRole('button', { name: 'Añadir día' }));
    await user.click(screen.getByRole('button', { name: 'Plan 1' }));
    await user.click(screen.getByRole('button', { name: 'Rutinas' }));
    await heading();
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });

  it('Crear la mía se guarda y se activa al ponerle nombre a un ejercicio', async () => {
    const user = userEvent.setup();
    render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    await user.click(screen.getByRole('button', { name: 'Añadir día' }));
    await user.click(screen.getByRole('button', { name: 'Añadir ejercicio' }));
    expect(localStorage.getItem('reps-plans')).toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Dominadas');
    expect(storedPlans().plans).toHaveLength(1);
    expect(storedPlans().plans[0].days[0].exercises[0].name).toBe('Dominadas');
    expect(storedPlans().activePlanId).toBe(storedPlans().plans[0].id);
  });

  it('desde Planes, usar una rutina la añade y la activa y el plan de antes se queda', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-plans', JSON.stringify(DEFAULT_PLANS));
    render(<App />);
    await openPlans(user);
    await user.click(screen.getByRole('button', { name: 'Nuevo plan' }));
    await use(user, 'Push-Pull-Legs');
    expect(await screen.findByRole('heading', { level: 2, name: 'Empuje' })).toBeTruthy();
    expect(storedPlans().plans.map(p => p.id)).toEqual(['plan1', 'push-pull-legs']);
    expect(storedPlans().activePlanId).toBe('push-pull-legs');
  });

  it('desde Planes, repetir la misma rutina solo la activa sin duplicarla', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-plans', JSON.stringify(DEFAULT_PLANS));
    render(<App />);
    for (const name of ['Push-Pull-Legs', 'Full Body']) {
      await openPlans(user);
      await user.click(screen.getByRole('button', { name: 'Nuevo plan' }));
      await use(user, name);
      await screen.findByRole('button', { name: 'Empezar entreno' });
    }
    await openPlans(user);
    await user.click(screen.getByRole('button', { name: 'Nuevo plan' }));
    await use(user, 'Push-Pull-Legs');
    await screen.findByRole('button', { name: 'Empezar entreno' });
    expect(storedPlans().plans.map(p => p.id)).toEqual(['plan1', 'push-pull-legs']);
    expect(storedPlans().activePlanId).toBe('push-pull-legs');
  });

  it('desde Planes, Crear la mía guarda el plan sin activarlo al poner nombre a un ejercicio', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-plans', JSON.stringify(DEFAULT_PLANS));
    render(<App />);
    await openPlans(user);
    await user.click(screen.getByRole('button', { name: 'Nuevo plan' }));
    await addNamedExercise(user, 'Remo');
    expect(storedPlans().plans.map(p => p.name)).toEqual(['Full Body', 'Plan 2']);
    expect(storedPlans().activePlanId).toBe('plan1');
  });

  it('desde Planes, abandonar Crear la mía vuelve a las rutinas sin guardar nada', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-plans', JSON.stringify(DEFAULT_PLANS));
    const before = localStorage.getItem('reps-plans');
    render(<App />);
    await openPlans(user);
    await user.click(screen.getByRole('button', { name: 'Nuevo plan' }));
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    await user.click(screen.getByRole('button', { name: 'Rutinas' }));
    await heading();
    expect(localStorage.getItem('reps-plans')).toBe(before);
  });

  it('un ejercicio sin nombre se descarta al salir de su editor, también de lo guardado', async () => {
    const user = userEvent.setup();
    render(<App />);
    await heading();
    await addNamedExercise(user, 'Remo');
    await user.click(screen.getByRole('button', { name: 'Día 1' }));
    await user.click(screen.getByRole('button', { name: 'Añadir ejercicio' }));
    expect(storedPlans().plans[0].days[0].exercises).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Día 1' }));
    expect(screen.getAllByText(/^Remo$|^Sin nombre$/)).toHaveLength(1);
    expect(storedPlans().plans[0].days[0].exercises.map(e => e.name)).toEqual(['Remo']);
  });

  it('un ejercicio con el nombre en blanco también se descarta', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-plans', JSON.stringify(DEFAULT_PLANS));
    render(<App />);
    await openPlanEditor(user);
    await user.click(screen.getByRole('button', { name: /^Día 1/ }));
    await user.click(screen.getByRole('button', { name: 'Añadir ejercicio' }));
    await user.type(screen.getByRole('textbox', { name: 'Nombre' }), '   ');
    await user.click(screen.getByRole('button', { name: 'Día 1' }));
    expect(storedPlans().plans[0].days[0].exercises).toHaveLength(5);
  });

  it('Editar con IA sobre un borrador lo guarda al aplicar un archivo con un ejercicio con nombre', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const user = userEvent.setup();
    const { container } = render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    await user.click(screen.getByRole('button', { name: 'Exportar para IA' }));
    const file = vi.mocked(URL.createObjectURL).mock.calls.at(-1)![0] as File;
    const data = JSON.parse(await file.text()) as PlanFile;
    data.plan.days = [{ id: 'dx', label: 'Día A', color: '#22c55e', exercises: [{ id: 'ex', name: 'Curl', sets: 3, reps: '12', allowBW: false }] }];
    upload(container, data);
    await user.click(await screen.findByRole('button', { name: 'Aplicar cambios' }));
    expect(await screen.findByText('✓ Plan actualizado')).toBeTruthy();
    expect(storedPlans().plans).toHaveLength(1);
    expect(storedPlans().plans[0].days[0].exercises[0].name).toBe('Curl');
    expect(storedPlans().activePlanId).toBe(storedPlans().plans[0].id);
    vi.restoreAllMocks();
  });

  it('Editar con IA sobre un borrador conserva el borrador y la vista previa si falla el guardado', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const user = userEvent.setup();
    const { container } = render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    await user.click(screen.getByRole('button', { name: 'Exportar para IA' }));
    const file = vi.mocked(URL.createObjectURL).mock.calls.at(-1)![0] as File;
    const data = JSON.parse(await file.text()) as PlanFile;
    data.plan.days = [{ id: 'dx', label: 'Día A', color: '#22c55e', exercises: [{ id: 'ex', name: 'Curl', sets: 3, reps: '12', allowBW: false }] }];
    upload(container, data);
    await screen.findByRole('heading', { name: 'Revisar cambios' });
    localStorage.setItem('reps-version', '4');
    await user.click(screen.getByRole('button', { name: 'Aplicar cambios' }));
    expect(await screen.findByText(/Tus datos son de una versión más nueva de gymdiary/)).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Revisar cambios' })).toBeTruthy();
    expect(localStorage.getItem('reps-plans')).toBeNull();
    localStorage.setItem('reps-version', '3');
    await user.click(screen.getByRole('button', { name: 'Aplicar cambios' }));
    expect(await screen.findByText('✓ Plan actualizado')).toBeTruthy();
    expect(storedPlans().plans).toHaveLength(1);
    expect(storedPlans().plans[0].days[0].exercises[0].name).toBe('Curl');
    expect(storedPlans().activePlanId).toBe(storedPlans().plans[0].id);
    vi.restoreAllMocks();
  });

  it('Editar con IA sobre un borrador sin ejercicios con nombre lo conserva en memoria sin guardar', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:x');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const user = userEvent.setup();
    const { container } = render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    await user.click(screen.getByRole('button', { name: 'Exportar para IA' }));
    const file = vi.mocked(URL.createObjectURL).mock.calls.at(-1)![0] as File;
    const data = JSON.parse(await file.text()) as PlanFile;
    data.plan.days = [{ id: 'dx', label: 'Día A', color: '#22c55e', exercises: [] }];
    upload(container, data);
    await user.click(await screen.findByRole('button', { name: 'Aplicar cambios' }));
    expect(await screen.findByText('✓ Plan actualizado')).toBeTruthy();
    expect(screen.getByRole('button', { name: /^Día A/ })).toBeTruthy();
    expect(localStorage.getItem('reps-plans')).toBeNull();
    vi.restoreAllMocks();
  });

  it('Editar con IA sobre un borrador de la primera vez acepta un archivo del plan por defecto', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);
    await heading();
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    upload(container, createPlanFile(DEFAULT_PLANS.plans[0], [], new Date()));
    expect(await screen.findByRole('alertdialog', { name: 'Este plan no está en la app' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Añadir plan' }));
    expect(await screen.findByText('✓ Plan añadido')).toBeTruthy();
    expect(storedPlans().plans).toHaveLength(1);
    expect(storedPlans().plans[0].name).toBe('Full Body');
    expect(storedPlans().plans[0].id).not.toBe('plan1');
    expect(storedPlans().activePlanId).toBe(storedPlans().plans[0].id);
  });
});

describe('App · enlace de rutina', () => {
  const toastText = () => document.querySelector('.toast.show')?.textContent;

  const planNamed = (id: string, name: string) => ({ ...DEFAULT_PLANS.plans[0], id, name });

  const owned: PlansState = { activePlanId: 'mine', plans: [planNamed('mine', 'Mi plan'), planNamed('other', 'Otro plan')] };

  const sessions = JSON.stringify([{ ...daySession('2026-10-01T10:00:00.000Z', '60'), planId: 'mine' }]);

  const link = (id: string) => {
    window.gymdiaryRoutine = `#routine=${id}`;
  };

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    delete window.gymdiaryRoutine;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('sin datos abre Hoy con la rutina, sin la pantalla de primera vez, y olvida el enlace', async () => {
    link('upper-lower');
    render(<App />);
    expect(await screen.findByRole('heading', { level: 2, name: 'Torso A' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeNull();
    expect(storedPlans()).toEqual({ activePlanId: 'upper-lower', plans: [routinePlan('upper-lower', 'es')] });
    expect(window.gymdiaryRoutine).toBeUndefined();
    expect(toastText()).toBe('Ahora usas «Torso-Pierna»');
  });

  it('con datos la añade y la activa sin tocar planes ni entrenos', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(owned));
    localStorage.setItem('reps-sessions', sessions);
    localStorage.setItem('reps-unit', 'kg');
    link('five-by-five');
    render(<App lang="en" />);
    expect(await screen.findByRole('heading', { level: 2, name: 'Workout A' })).toBeTruthy();
    const stored = storedPlans();
    expect(stored.activePlanId).toBe('five-by-five');
    expect(stored.plans).toEqual([...owned.plans, routinePlan('five-by-five', 'en')]);
    expect(localStorage.getItem('reps-sessions')).toBe(sessions);
    expect(toastText()).toBe("You're now using 5×5");
  });

  it('si ya la tiene, solo la activa y respeta lo que la persona cambió', async () => {
    const edited = { ...routinePlan('upper-lower', 'es'), name: 'Mi torso-pierna' };
    const state: PlansState = { activePlanId: 'plan1', plans: [DEFAULT_PLANS.plans[0], edited] };
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(state));
    link('upper-lower');
    render(<App />);
    expect(await screen.findByRole('heading', { level: 2, name: 'Torso A' })).toBeTruthy();
    expect(storedPlans()).toEqual({ ...state, activePlanId: 'upper-lower' });
    expect(toastText()).toBe('Ahora usas «Mi torso-pierna»');
  });

  it('quien usa el plan por defecto, con entrenos y sin planes guardados, lo conserva', async () => {
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-sessions', JSON.stringify([daySession('2026-10-01T10:00:00.000Z', '60')]));
    link('push-pull-legs');
    render(<App />);
    expect(await screen.findByRole('heading', { level: 2, name: 'Empuje' })).toBeTruthy();
    const stored = storedPlans();
    expect(stored.plans.map(p => p.id)).toEqual(['plan1', 'push-pull-legs']);
    expect(stored.activePlanId).toBe('push-pull-legs');
  });

  it('con un entreno a medias de otro plan ofrece retomarlo, y la rutina queda en Planes sin activar', async () => {
    const user = userEvent.setup();
    localStorage.setItem('reps-version', '3');
    localStorage.setItem('reps-plans', JSON.stringify(owned));
    localStorage.setItem('reps-sessions', sessions);
    localStorage.setItem('reps-wip', JSON.stringify({
      planId: 'mine',
      dayId: 'day1',
      workout: { squat: { 1: { weight: '50', reps: '8', done: true } } },
      notes: {},
      startedAt: Date.now(),
    } satisfies Wip));
    link('beginner');
    render(<App />);
    await user.click(await screen.findByRole('button', { name: 'Retomar' }));
    expect(await screen.findByRole('button', { name: 'Terminar' })).toBeTruthy();
    const stored = storedPlans();
    expect(stored.plans.map(p => p.id)).toEqual(['mine', 'other', 'beginner']);
    expect(stored.activePlanId).toBe('mine');
    expect(toastText()).toBe('«Principiante» está en Planes');
  });

  it('con datos dañados ignora el enlace y no añade nada', async () => {
    localStorage.setItem('reps-plans', corruptPlans);
    link('upper-lower');
    render(<App />);
    expect(await screen.findByText(/datos dañados/)).toBeTruthy();
    expect(localStorage.getItem('reps-plans')).toBe(corruptPlans);
    expect(window.gymdiaryRoutine).toBeUndefined();
  });

  it('con datos de una versión más nueva no escribe nada', async () => {
    const { data, storage } = fakeStorage({ 'reps-version': '4', 'reps-plans': '{"formato":"nuevo"}' });
    vi.stubGlobal('localStorage', storage);
    link('upper-lower');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Actualiza gymdiary' })).toBeTruthy();
    expect(Object.fromEntries(data)).toEqual({ 'reps-version': '4', 'reps-plans': '{"formato":"nuevo"}' });
  });

  it('si no se puede guardar, avisa y deja la pantalla de primera vez', async () => {
    const { data, storage } = fakeStorage({ 'reps-unit': 'kg' }, 'reps-plans');
    vi.stubGlobal('localStorage', storage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    link('upper-lower');
    render(<App />);
    expect(await screen.findByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeTruthy();
    expect(toastText()).toMatch(/^✗/);
    expect(data.has('reps-plans')).toBe(false);
  });

  it.each(['no-existe', 'toString', '__proto__', ''])('con el identificador «%s» muestra la pantalla de primera vez', async id => {
    link(id);
    render(<App />);
    expect(await screen.findByRole('heading', { name: '¿Cuántos días entrenas?' })).toBeTruthy();
    expect(localStorage.getItem('reps-plans')).toBeNull();
  });
});
