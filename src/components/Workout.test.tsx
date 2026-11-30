import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { messages } from '../i18n/messages.ts';
import type { Day, Exercise, Session, SetEntry, Workout as WorkoutData } from '../lib/types.ts';
import { Workout } from './Workout.tsx';

const ex = (id: string, name: string, extra: Partial<Exercise> = {}): Exercise => ({ id, name, sets: 2, reps: '8', ...extra });

const dayOf = (...exercises: Exercise[]): Day => ({ id: 'd1', label: 'Día 1', color: '#22c55e', exercises });

const day = dayOf(ex('e1', 'Sentadilla', { sets: 1 }));

const blank = (plan: Day): WorkoutData => Object.fromEntries(plan.exercises.map(exercise => [
  exercise.id,
  Object.fromEntries(Array.from({ length: exercise.sets }, (_, i) => [i + 1, { weight: '', reps: '', done: false }])),
]));

const filled = (plan: Day): WorkoutData => Object.fromEntries(plan.exercises.map(exercise => [
  exercise.id,
  Object.fromEntries(Array.from({ length: exercise.sets }, (_, i) => [i + 1, { weight: '60', reps: '8', done: false }])),
]));

type WorkoutProps = ComponentProps<typeof Workout>;

const workoutElement = (props: Partial<WorkoutProps> = {}) => (
  <Workout
    activeDay={day}
    currentWorkout={blank(props.activeDay ?? day)}
    currentNotes={{}}
    startedAt={Date.now()}
    restStartedAt={null}
    restAlert={null}
    onRestartRest={vi.fn()}
    sessions={[]}
    plans={[]}
    planId="p1"
    progressPeriod="week"
    progressMetric="volume"
    onProgressPeriodChange={vi.fn()}
    onProgressMetricChange={vi.fn()}
    onSaveField={vi.fn()}
    onLeaveWeight={vi.fn()}
    onSaveNote={vi.fn()}
    onTogglePC={vi.fn()}
    onToggleDone={vi.fn()}
    onFinish={vi.fn()}
    onExit={vi.fn()}
    {...props}
  />
);

const renderWorkout = (props: Partial<WorkoutProps> = {}) => render(workoutElement(props));

type LiveProps = Partial<WorkoutProps> & { activeDay: Day; initial?: WorkoutData };

const Live = ({ activeDay, initial, onToggleDone = () => {}, onSaveField = () => {}, ...props }: LiveProps) => {
  const [workout, setWorkout] = useState(initial ?? blank(activeDay));
  const patch = (id: string, set: number, change: SetEntry) => setWorkout(prev => ({
    ...prev,
    [id]: { ...prev[id], [set]: { ...prev[id]?.[set], ...change } },
  }));
  return workoutElement({
    activeDay,
    currentWorkout: workout,
    onSaveField: (id, set, field, value) => {
      onSaveField(id, set, field, value);
      patch(id, set, { [field]: value });
    },
    onTogglePC: (id, set) => patch(id, set, { weight: workout[id]?.[set]?.weight === 'PC' ? '' : 'PC' }),
    onToggleDone: (id, set, rest) => {
      onToggleDone(id, set, rest);
      patch(id, set, { done: !workout[id]?.[set]?.done });
    },
    ...props,
  });
};

const title = () => screen.getByRole('heading', { level: 1 }).textContent;

const check = (set: number, name = 'Sentadilla') => screen.getByRole('button', { name: `Marcar serie ${set} de ${name}` });

const nextUp = () => screen.getByRole('button', { current: 'step' }).getAttribute('aria-label');

const more = (name = 'Sentadilla') => screen.getByRole('button', { name: new RegExp(`^Notas y progreso de ${name}`) });

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Workout · un ejercicio con su tabla', () => {
  const twoExercises = dayOf(ex('e1', 'Sentadilla', { notes: 'Espalda recta' }), ex('e2', 'Zancada', { reps: '10/pierna' }));

  it('enseña el ejercicio, su objetivo y todas sus series, sin las notas', () => {
    renderWorkout({ activeDay: twoExercises });
    expect(title()).toBe('Sentadilla');
    expect(screen.getByText('2 × 8')).toBeTruthy();
    expect(screen.getAllByRole('textbox', { name: /^Sentadilla, serie \d, peso en kilos$/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Ejercicio 1 de 2. Ver todos los ejercicios' }).textContent).toBe('1 de 2');
    expect(screen.queryByText('Espalda recta')).toBeNull();
  });

  it('señala la primera serie pendiente como la que toca', () => {
    renderWorkout({ activeDay: twoExercises });
    expect(nextUp()).toBe('Marcar serie 1 de Sentadilla');
  });

  it('marcar una serie avisa del descanso del ejercicio y pasa a la siguiente', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    const timed = dayOf(ex('e1', 'Sentadilla', { rest: 90 }), ex('e2', 'Zancada'));
    render(<Live activeDay={timed} initial={filled(timed)} onToggleDone={onToggleDone} />);
    await user.click(check(1));
    expect(onToggleDone).toHaveBeenCalledWith('e1', 1, 90);
    expect(check(1).getAttribute('aria-pressed')).toBe('true');
    expect(nextUp()).toBe('Marcar serie 2 de Sentadilla');
    expect(screen.getByText('1 de 4 series hechas')).toBeTruthy();
  });

  it('se puede marcar una serie salteada', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={twoExercises} initial={filled(twoExercises)} onToggleDone={onToggleDone} />);
    await user.click(check(2));
    expect(onToggleDone).toHaveBeenCalledWith('e1', 2, 120);
    expect(title()).toBe('Sentadilla');
    expect(nextUp()).toBe('Marcar serie 1 de Sentadilla');
  });

  it('al acabar un ejercicio salta al siguiente', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={twoExercises} initial={filled(twoExercises)} />);
    await user.click(check(1));
    await user.click(check(2));
    expect(title()).toBe('Zancada');
    expect(screen.getByText('2 × 10/pierna')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ejercicio 2 de 2. Ver todos los ejercicios' })).toBeTruthy();
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('las flechas pasan de un ejercicio a otro', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={twoExercises} />);
    const previous = () => screen.getByRole('button', { name: 'Ejercicio anterior' });
    const next = () => screen.getByRole('button', { name: 'Ejercicio siguiente' });
    expect(previous().getAttribute('aria-disabled')).toBe('true');
    expect(next().getAttribute('aria-disabled')).toBe('false');
    await user.click(next());
    expect(title()).toBe('Zancada');
    expect(next().getAttribute('aria-disabled')).toBe('true');
    await user.click(previous());
    expect(title()).toBe('Sentadilla');
  });

  it('con todo hecho ofrece terminar', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={day} initial={filled(day)} />);
    expect(screen.queryByRole('button', { name: 'Terminar entreno' })).toBeNull();
    await user.click(check(1));
    await user.click(screen.getByRole('button', { name: 'Terminar entreno' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Entreno completo' })).toBeTruthy();
  });

  it('retoma por el primer ejercicio con series pendientes', () => {
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8', done: true } }, e2: { 1: { done: true }, 2: {} } };
    render(<Live activeDay={twoExercises} initial={initial} />);
    expect(title()).toBe('Zancada');
    expect(nextUp()).toBe('Marcar serie 2 de Zancada');
  });
});

describe('Workout · peso y repeticiones', () => {
  const weight = (set = 1) => screen.getByRole<HTMLInputElement>('textbox', { name: `Sentadilla, serie ${set}, peso en kilos` });
  const reps = (set = 1) =>
    screen.getByRole<HTMLInputElement>('spinbutton', { name: `Sentadilla, serie ${set}, repeticiones, objetivo 8` });
  const bodyweight = (set: number) => screen.queryByRole('button', { name: `PC: usar peso corporal en la serie ${set} de Sentadilla` });
  const bodyweightButton = () => screen.getByRole('button', { name: 'Peso corporal' });

  it('se escriben en la fila de cada serie, y escribir no la marca', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla'))} onToggleDone={onToggleDone} />);
    await user.type(weight(1), '42.5');
    await user.type(reps(1), '8');
    await user.type(weight(2), '40');
    expect(weight(1).value).toBe('42,5');
    expect(reps(1).value).toBe('8');
    expect(weight(2).value).toBe('40');
    expect(onToggleDone).not.toHaveBeenCalled();
    expect(check(1).getAttribute('aria-pressed')).toBe('false');
  });

  it('una serie hecha se corrige sin desmarcarla', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '', done: false } } };
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla'))} initial={initial} onToggleDone={onToggleDone} />);
    await user.clear(reps(1));
    await user.type(reps(1), '7');
    expect(reps(1).value).toBe('7');
    expect(check(1).getAttribute('aria-pressed')).toBe('true');
    expect(onToggleDone).not.toHaveBeenCalled();
  });

  it('desmarcar una serie hecha no pide descanso y vuelve a ser la que toca', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '', done: false } } };
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla'))} initial={initial} onToggleDone={onToggleDone} />);
    await user.click(check(1));
    expect(onToggleDone).toHaveBeenCalledWith('e1', 1, null);
    expect(nextUp()).toBe('Marcar serie 1 de Sentadilla');
  });

  it('con peso corporal la casilla del peso pasa a decir PC, y se puede quitar', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla', { sets: 1, allowBW: true }))} />);
    await user.click(bodyweightButton());
    expect(bodyweightButton().getAttribute('aria-pressed')).toBe('true');
    expect(bodyweight(1)!.getAttribute('aria-pressed')).toBe('true');
    expect(bodyweight(1)!.textContent).toBe('PC');
    expect(screen.queryByRole('textbox', { name: /peso en kilos/ })).toBeNull();
    await user.click(bodyweight(1)!);
    expect(weight(1).value).toBe('');
    expect(bodyweight(1)).toBeNull();
    expect(bodyweightButton().getAttribute('aria-pressed')).toBe('false');
  });

  it('el botón Peso corporal también quita el peso corporal', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla', { sets: 1, allowBW: true }))} />);
    await user.click(bodyweightButton());
    await user.click(bodyweightButton());
    expect(weight(1).value).toBe('');
  });

  it('Peso corporal está encima de la tabla y vale para la serie que toca, no en cada fila', async () => {
    const user = userEvent.setup();
    const onTogglePC = vi.fn();
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true }, 2: {} } };
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla', { allowBW: true }))} initial={initial} onTogglePC={onTogglePC} />);
    expect(bodyweight(1)).toBeNull();
    expect(bodyweight(2)).toBeNull();
    expect(bodyweightButton().closest('.sets')).toBeNull();
    await user.click(bodyweightButton());
    expect(onTogglePC).toHaveBeenCalledWith('e1', 2);
  });

  it('sin serie que toque, Peso corporal guarda el sitio pero no se ve', () => {
    const initial = { e1: { 1: { weight: 'PC', reps: '8', done: true } } };
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla', { sets: 1, allowBW: true }))} initial={initial} />);
    expect(document.querySelector('.exercise .bw')!.classList.contains('off')).toBe(true);
    expect(bodyweight(1)).toBeTruthy();
  });

  it('sin peso corporal permitido no hay botón PC', () => {
    renderWorkout();
    expect(screen.queryByRole('button', { name: /peso corporal/ })).toBeNull();
  });
});

describe('Workout · superserie', () => {
  const pair = dayOf(
    ex('e1', 'Sentadilla', { sets: 1 }),
    ex('e2', 'Gemelo', { superset: 'A', rest: 60 }),
    ex('e3', 'Abdominales', { superset: 'A', rest: 60 }),
  );
  const startAtPair = { ...filled(pair), e1: { 1: { weight: '60', reps: '8', done: true } } };

  it('enseña los dos ejercicios en la misma pantalla, cada uno con su tabla', () => {
    render(<Live activeDay={pair} initial={startAtPair} />);
    expect(title()).toBe('Superserie · ronda 1 de 2');
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['Gemelo', 'Abdominales']);
    expect(screen.getByRole('button', { name: 'Ejercicios 2 y 3 de 3. Ver todos los ejercicios' })).toBeTruthy();
    expect(screen.getAllByRole('textbox', { name: /peso en kilos/ })).toHaveLength(4);
  });

  it('la serie que toca alterna entre los dos por rondas', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={pair} initial={startAtPair} />);
    expect(nextUp()).toBe('Marcar serie 1 de Gemelo');
    await user.click(check(1, 'Gemelo'));
    expect(nextUp()).toBe('Marcar serie 1 de Abdominales');
    await user.click(check(1, 'Abdominales'));
    expect(nextUp()).toBe('Marcar serie 2 de Gemelo');
    expect(title()).toBe('Superserie · ronda 2 de 2');
  });

  it('dentro de la ronda no hay descanso; al acabarla, el del ejercicio', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={pair} initial={startAtPair} onToggleDone={onToggleDone} />);
    await user.click(check(1, 'Gemelo'));
    await user.click(check(1, 'Abdominales'));
    expect(onToggleDone.mock.calls).toEqual([['e2', 1, null], ['e3', 1, 60]]);
  });

  it('marcando la ronda al revés descansa al acabarla, no antes', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={pair} initial={startAtPair} onToggleDone={onToggleDone} />);
    await user.click(check(1, 'Abdominales'));
    await user.click(check(1, 'Gemelo'));
    expect(onToggleDone.mock.calls).toEqual([['e3', 1, null], ['e2', 1, 60]]);
    expect(nextUp()).toBe('Marcar serie 2 de Gemelo');
  });

  it('cuando se acaba lo dice y, si no queda nada más, ofrece terminar', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={pair} initial={startAtPair} />);
    for (const set of [1, 2]) {
      await user.click(check(set, 'Gemelo'));
      await user.click(check(set, 'Abdominales'));
    }
    expect(title()).toBe('Superserie · completa');
    expect(screen.getByRole('button', { name: 'Terminar entreno' })).toBeTruthy();
  });
});

describe('Workout · índice del entreno', () => {
  const three = dayOf(ex('e1', 'Sentadilla'), ex('e2', 'Gemelo', { superset: 'A' }), ex('e3', 'Abdominales', { superset: 'A' }));

  const openIndex = async (user: UserEvent) => {
    await user.click(screen.getByRole('button', { name: /Ver todos los ejercicios/ }));
    return screen.getByRole('dialog', { name: 'Ejercicios de hoy' });
  };

  it('lista todos los ejercicios con lo que llevas de cada uno', async () => {
    const user = userEvent.setup();
    const initial = { ...blank(three), e1: { 1: { done: true }, 2: {} } };
    render(<Live activeDay={three} initial={initial} />);
    const dialog = await openIndex(user);
    expect(within(dialog).getByRole('button', { name: /Sentadilla/ }).textContent).toContain('1/2');
    expect(within(dialog).getByText('Superserie')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: /Abdominales/ }).textContent).toContain('0/2');
  });

  it('cada fila dice las series hechas con palabras, no con la cifra suelta', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla', { sets: 3 }))} />);
    const dialog = await openIndex(user);
    expect(within(dialog).getByRole('button', { name: /Sentadilla.*0 de 3 series$/ })).toBeTruthy();
    expect(within(dialog).queryByRole('button', { name: /0\/3/ })).toBeNull();
  });

  it('tocar un ejercicio salta a él', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={three} />);
    const dialog = await openIndex(user);
    await user.click(within(dialog).getByRole('button', { name: /Gemelo/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(title()).toBe('Superserie · ronda 1 de 2');
  });
});

describe('Workout · terminar', () => {
  it('el resumen cuenta lo hecho y deja guardar', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true } } };
    render(<Live activeDay={day} initial={initial} onFinish={onFinish} />);
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Entreno completo' })).toBeTruthy();
    expect(screen.getByText('1/1')).toBeTruthy();
    expect(screen.getByText('60 kg × 8')).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Guardar entreno, 1 de 1 series' }));
    expect(onFinish).toHaveBeenCalledOnce();
  });

  it('avisa de lo que queda y deja volver al entreno', async () => {
    const user = userEvent.setup();
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true }, 2: {} } };
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla'))} initial={initial} />);
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Te queda 1 serie' })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: 'Seguir entrenando' }));
    expect(title()).toBe('Sentadilla');
  });

  it('sin ninguna serie hecha no se puede guardar', async () => {
    const user = userEvent.setup();
    const onFinish = vi.fn();
    renderWorkout({ onFinish });
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(screen.getByText('Aún no has marcado ninguna serie.')).toBeTruthy();
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Guardar entreno, 0 de 1 series' }).disabled).toBe(true);
  });

  it('señala cuánto has subido respecto a la última vez', async () => {
    const user = userEvent.setup();
    const sessions = [{
      planId: 'p1',
      dayId: 'd1',
      date: '2026-10-01T10:00:00.000Z',
      exercises: { e1: { 1: { weight: '57.5', reps: '8', done: true } } },
      notes: {},
    }];
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true } } };
    render(<Live activeDay={day} initial={initial} sessions={sessions} />);
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(screen.getByText('+2,5 kg')).toBeTruthy();
  });

  it('compara con la última vez que lo hiciste aunque luego te lo saltaras', async () => {
    const user = userEvent.setup();
    const sessions = [
      { planId: 'p1', dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: { e1: { 1: { weight: '57.5', reps: '8', done: true } } }, notes: {} },
      { planId: 'p1', dayId: 'd1', date: '2026-10-08T10:00:00.000Z', exercises: { e1: { 1: { weight: '57.5', reps: '8', done: false } } }, notes: {} },
    ];
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true } } };
    render(<Live activeDay={day} initial={initial} sessions={sessions} />);
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    expect(screen.getByText('+2,5 kg')).toBeTruthy();
  });
});

describe('Workout · notas y progreso del ejercicio', () => {
  const withNotes = dayOf(ex('e1', 'Sentadilla', { sets: 1, notes: 'Espalda recta' }));

  const openMore = async (user: UserEvent) => {
    await user.click(more());
    return screen.getByRole('dialog', { name: 'Sentadilla' });
  };

  it('el botón del ejercicio enseña las notas del plan y la nota de hoy', async () => {
    const user = userEvent.setup();
    renderWorkout({ activeDay: withNotes, currentNotes: { e1: 'codos pegados' } });
    const dialog = await openMore(user);
    expect(within(dialog).getByText('Espalda recta')).toBeTruthy();
    expect(within(dialog).getByText('codos pegados')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Editar nota' })).toBeTruthy();
  });

  it('el botón avisa de que hay nota de hoy', () => {
    const { unmount } = renderWorkout();
    expect(more().getAttribute('aria-label')).toBe('Notas y progreso de Sentadilla');
    unmount();
    renderWorkout({ currentNotes: { e1: 'codos pegados' } });
    expect(more().getAttribute('aria-label')).toBe('Notas y progreso de Sentadilla, con nota de hoy');
  });

  it('permite escribir espacios en la nota de un ejercicio', async () => {
    const user = userEvent.setup();
    const onSaveNote = vi.fn();
    renderWorkout({ onSaveNote });
    await openMore(user);
    await user.click(screen.getByRole('button', { name: 'Añadir nota' }));
    const note = screen.getByRole('textbox', { name: 'Nota de Sentadilla' });
    expect(document.activeElement).toBe(note);
    await user.type(note, 'codos pegados');
    await user.click(screen.getByRole('button', { name: 'Guardar nota' }));
    expect(onSaveNote).toHaveBeenCalledWith('e1', 'codos pegados');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(more());
  });

  it('abre el progreso del ejercicio con el foco en Cerrar', async () => {
    const user = userEvent.setup();
    renderWorkout();
    await openMore(user);
    await user.click(screen.getByRole('button', { name: 'Ver progreso' }));
    const dialog = screen.getByRole('dialog', { name: 'Sentadilla' });
    expect(within(dialog).getByRole('group', { name: 'Periodo' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Cerrar' }));
  });

  it('el progreso se cierra con Cerrar y con Escape, y el foco vuelve al ejercicio', async () => {
    const user = userEvent.setup();
    renderWorkout();
    await openMore(user);
    await user.click(screen.getByRole('button', { name: 'Ver progreso' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(more());
    await openMore(user);
    await user.click(screen.getByRole('button', { name: 'Ver progreso' }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('Workout · salir', () => {
  const askToExit = async (user: UserEvent) => {
    await user.click(screen.getByRole('button', { name: 'Salir sin guardar' }));
    return screen.getByRole('alertdialog', { name: '¿Salir sin guardar?' });
  };

  it('no descarta el entreno si se cancela la confirmación', async () => {
    const user = userEvent.setup();
    const onExit = vi.fn();
    renderWorkout({ onExit });
    const dialog = await askToExit(user);
    expect(dialog.textContent).toContain('Se perderá este entreno.');
    await user.click(within(dialog).getByRole('button', { name: 'Seguir entrenando' }));
    expect(onExit).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('descarta el entreno si se confirma', async () => {
    const user = userEvent.setup();
    const onExit = vi.fn();
    renderWorkout({ onExit });
    const dialog = await askToExit(user);
    await user.click(within(dialog).getByRole('button', { name: 'Salir sin guardar' }));
    expect(onExit).toHaveBeenCalled();
  });

  it('dice cuántas series se pierden', async () => {
    const user = userEvent.setup();
    const initial = { e1: { 1: { weight: '60', reps: '8', done: true } } };
    render(<Live activeDay={day} initial={initial} />);
    expect((await askToExit(user)).textContent).toContain('con 1 serie marcada');
  });
});

describe('Workout · temporizadores', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const rest = () => screen.getByRole('timer', { name: 'Descanso' }).textContent;
  const total = () => screen.getByRole('timer', { name: 'Tiempo total' }).textContent;
  const wait = (ms: number) => {
    void act(() => vi.advanceTimersByTime(ms));
  };
  const setupUser = () => userEvent.setup();

  it('el total cuenta desde la hora de inicio', () => {
    renderWorkout({ startedAt: Date.now() - 65_000 });
    expect(total()).toBe('01:05');
    wait(3000);
    expect(total()).toBe('01:08');
  });

  it('el descanso marca 00:00 hasta que arranca', () => {
    renderWorkout({ restStartedAt: null });
    wait(3000);
    expect(rest()).toBe('00:00');
  });

  it('el descanso cuenta desde su hora de inicio', () => {
    renderWorkout({ restStartedAt: Date.now() - 5000, restAlert: 120 });
    expect(rest()).toBe('00:05');
    wait(2000);
    expect(rest()).toBe('00:07');
  });

  it('avisa cuando se cumple el descanso del ejercicio', () => {
    renderWorkout({ restStartedAt: Date.now() - 58_000, restAlert: 60 });
    expect(screen.queryByText('Descanso cumplido')).toBeNull();
    wait(2000);
    expect(screen.getByText('Descanso cumplido')).toBeTruthy();
  });

  it('si el navegador no deja crear el audio, el entreno se abre y el descanso se cumple igual', () => {
    let attempts = 0;
    vi.stubGlobal('AudioContext', class {
      constructor() {
        attempts += 1;
        throw new DOMException('sin audio', 'NotSupportedError');
      }
    });
    try {
      renderWorkout({ restStartedAt: Date.now() - 58_000, restAlert: 60 });
      wait(2000);
      expect(screen.getByText('Descanso cumplido')).toBeTruthy();
      expect(attempts).toBeGreaterThan(0);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  describe('vibración', () => {
    const vibrate = vi.fn<(pattern: VibratePattern) => boolean>(() => true);
    const original = Object.getOwnPropertyDescriptor(navigator, 'vibrate');
    const install = (value: unknown) => Object.defineProperty(navigator, 'vibrate', { value, configurable: true });

    beforeEach(() => {
      vibrate.mockClear();
      install(vibrate);
    });

    afterEach(() => {
      if (original) Object.defineProperty(navigator, 'vibrate', original);
      else Reflect.deleteProperty(navigator, 'vibrate');
    });

    it('vibra una vez, en el segundo en que se cumple', () => {
      renderWorkout({ restStartedAt: Date.now() - 58_000, restAlert: 60 });
      wait(1750);
      expect(vibrate).not.toHaveBeenCalled();
      wait(250);
      expect(vibrate).toHaveBeenCalledTimes(1);
      expect(vibrate).toHaveBeenCalledWith([200, 100, 200, 100, 200]);
      wait(60_000);
      expect(vibrate).toHaveBeenCalledTimes(1);
    });

    it('no vibra a mitad de una superserie', () => {
      renderWorkout({ restStartedAt: Date.now() - 58_000, restAlert: null });
      wait(600_000);
      expect(vibrate).not.toHaveBeenCalled();
    });

    it('un descanso que ya había terminado se ve cumplido sin vibrar', () => {
      renderWorkout({ restStartedAt: Date.now() - 180_000, restAlert: 60 });
      wait(2000);
      expect(screen.getByText('Descanso cumplido')).toBeTruthy();
      expect(vibrate).not.toHaveBeenCalled();
    });

    it('vuelve a vibrar al terminar el descanso siguiente', () => {
      const { rerender } = renderWorkout({ restStartedAt: Date.now() - 180_000, restAlert: 60 });
      rerender(workoutElement({ restStartedAt: Date.now(), restAlert: 60 }));
      wait(59_000);
      expect(vibrate).not.toHaveBeenCalled();
      wait(1000);
      expect(vibrate).toHaveBeenCalledTimes(1);
    });

    it('sin vibración en el navegador el descanso se cumple igual', () => {
      install(undefined);
      renderWorkout({ restStartedAt: Date.now() - 58_000, restAlert: 60 });
      wait(2000);
      expect(screen.getByText('Descanso cumplido')).toBeTruthy();
    });

    it('al volver del resumen no vuelve a vibrar', () => {
      renderWorkout({ restStartedAt: Date.now() - 58_000, restAlert: 60 });
      wait(2000);
      fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
      expect(screen.queryByRole('timer', { name: 'Descanso' })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Seguir entrenando' }));
      wait(1000);
      expect(screen.getByText('Descanso cumplido')).toBeTruthy();
      expect(vibrate).toHaveBeenCalledTimes(1);
    });

    it('un descanso que termina con el resumen abierto se ve cumplido sin vibrar', () => {
      renderWorkout({ restStartedAt: Date.now() - 58_000, restAlert: 60 });
      fireEvent.click(screen.getByRole('button', { name: 'Terminar' }));
      wait(10_000);
      fireEvent.click(screen.getByRole('button', { name: 'Seguir entrenando' }));
      wait(1000);
      expect(screen.getByText('Descanso cumplido')).toBeTruthy();
      expect(vibrate).not.toHaveBeenCalled();
    });
  });

  it('a mitad de una superserie no avisa por mucho que pase el tiempo', () => {
    renderWorkout({ restStartedAt: Date.now() - 600_000, restAlert: null });
    wait(1000);
    expect(screen.queryByText('Descanso cumplido')).toBeNull();
  });

  it('el botón reinicia el descanso con el aviso del ejercicio', async () => {
    const user = setupUser();
    const onRestartRest = vi.fn();
    renderWorkout({ onRestartRest, activeDay: dayOf(ex('e1', 'Sentadilla', { rest: 90 })) });
    await user.click(screen.getByRole('button', { name: 'Reiniciar descanso' }));
    expect(onRestartRest).toHaveBeenCalledTimes(1);
    expect(onRestartRest).toHaveBeenCalledWith(90);
  });

  it('arranca el descanso al pulsar espacio fuera de un campo', async () => {
    const user = setupUser();
    const onRestartRest = vi.fn();
    renderWorkout({ onRestartRest });
    act(() => (document.activeElement as HTMLElement).blur());
    await user.keyboard(' ');
    expect(onRestartRest).toHaveBeenCalledTimes(1);
  });

  it('no arranca el descanso al pulsar espacio mientras se escribe', async () => {
    const user = setupUser();
    const onRestartRest = vi.fn();
    renderWorkout({ onRestartRest });
    await user.click(more());
    await user.click(screen.getByRole('button', { name: 'Añadir nota' }));
    await user.type(screen.getByRole('textbox', { name: 'Nota de Sentadilla' }), ' ');
    expect(onRestartRest).not.toHaveBeenCalled();
  });
});

describe('Workout · espacio con una hoja abierta', () => {
  it.each([
    ['notas y progreso', 'Notas y progreso de Sentadilla'],
    ['salir', 'Salir sin guardar'],
    ['índice', 'Ejercicio 1 de 1. Ver todos los ejercicios'],
  ])('no reinicia el descanso con la hoja de %s abierta aunque el foco salga de ella', async (_label, opener) => {
    const user = userEvent.setup();
    const onRestartRest = vi.fn();
    renderWorkout({ onRestartRest });
    await user.click(screen.getByRole('button', { name: opener }));
    act(() => (document.activeElement as HTMLElement).blur());
    await user.keyboard(' ');
    expect(onRestartRest).not.toHaveBeenCalled();
  });
});

describe.each([
  ['notas y progreso', 'dialog', 'Notas y progreso de Sentadilla', 'Sentadilla'],
  ['índice', 'dialog', 'Ejercicio 1 de 1. Ver todos los ejercicios', 'Ejercicios de hoy'],
  ['salir', 'alertdialog', 'Salir sin guardar', '¿Salir sin guardar?'],
])('Workout · hoja de %s', (_label, role, openerName, dialogName) => {
  it('al cerrarla con Escape el foco vuelve al botón que la abrió', async () => {
    const user = userEvent.setup();
    renderWorkout();
    const opener = screen.getByRole('button', { name: openerName });
    await user.click(opener);
    expect(screen.getByRole(role, { name: dialogName })).toBeTruthy();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole(role)).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('el tabulador no sale de la hoja', async () => {
    const user = userEvent.setup();
    renderWorkout();
    await user.click(screen.getByRole('button', { name: openerName }));
    const dialog = screen.getByRole(role, { name: dialogName });
    for (let i = 0; i < 6; i++) {
      await user.tab();
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
    for (let i = 0; i < 6; i++) {
      await user.tab({ shift: true });
      expect(dialog.contains(document.activeElement)).toBe(true);
    }
  });
});

describe('Workout · lo que falta', () => {
  const solo = dayOf(ex('e1', 'Sentadilla', { sets: 3, allowBW: true }));
  const weight = (set: number) => screen.getByRole<HTMLInputElement>('textbox', { name: `Sentadilla, serie ${set}, peso en kilos` });
  const reps = (set: number) =>
    screen.getByRole<HTMLInputElement>('spinbutton', { name: `Sentadilla, serie ${set}, repeticiones, objetivo 8` });
  const notice = (name = 'Sentadilla') =>
    within(screen.getByRole('region', { name })).getByRole('status').textContent;
  const row = (set: number, name = 'Sentadilla') => check(set, name).closest('.set-row')!;

  it.each([
    ['sin nada', {}, 'Faltan el peso y las repeticiones', 'weight'],
    ['sin peso', { reps: '8' }, 'Falta el peso', 'weight'],
    ['sin repeticiones', { weight: '60' }, 'Faltan las repeticiones', 'reps'],
    ['con 0 repeticiones', { weight: '60', reps: '0' }, 'Faltan las repeticiones', 'reps'],
  ])('%s el ✓ no marca, dice qué falta y lleva al primer campo', async (_, set, text, field) => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={solo} initial={{ e1: { 1: set } }} onToggleDone={onToggleDone} />);
    expect(notice()).toBe('');
    await user.click(check(1));
    expect(onToggleDone).not.toHaveBeenCalled();
    expect(check(1).getAttribute('aria-pressed')).toBe('false');
    expect(notice()).toBe(text);
    expect(document.activeElement).toBe(field === 'weight' ? weight(1) : reps(1));
  });

  it('lleva a la fila y la desplaza a la vista', async () => {
    const user = userEvent.setup();
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});
    render(<Live activeDay={solo} />);
    await user.click(check(3));
    expect(scroll.mock.contexts.at(-1)).toBe(row(3));
    expect(document.activeElement).toBe(weight(3));
    expect(screen.getByRole('region', { name: 'Sentadilla' }).classList.contains('missing')).toBe(true);
  });

  it('con el aviso a la vista, al cambiar el tamaño de la pantalla vuelve a enseñar la fila', async () => {
    const user = userEvent.setup();
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});
    render(<Live activeDay={solo} />);
    await user.click(check(3));
    scroll.mockClear();
    act(() => void window.dispatchEvent(new Event('resize')));
    expect(scroll.mock.contexts).toEqual([row(3)]);
  });

  it('el aviso se acorta al rellenar y se va al completar', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={solo} />);
    await user.click(check(1));
    await user.keyboard('60');
    expect(notice()).toBe('Faltan las repeticiones');
    await user.click(reps(1));
    await user.keyboard('8');
    expect(notice()).toBe('');
    expect(screen.getByRole('region', { name: 'Sentadilla' }).classList.contains('missing')).toBe(false);
  });

  it('se va al marcar otra serie', async () => {
    const user = userEvent.setup();
    const initial = { e1: { 1: { weight: '60', reps: '8' }, 2: {}, 3: {} } };
    render(<Live activeDay={solo} initial={initial} />);
    await user.click(check(2));
    expect(notice()).toBe('Faltan el peso y las repeticiones');
    await user.click(check(1));
    expect(notice()).toBe('');
  });

  it('se va al cambiar de ejercicio', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla'), ex('e2', 'Zancada'))} />);
    await user.click(check(1));
    await user.click(screen.getByRole('button', { name: 'Ejercicio siguiente' }));
    await user.click(screen.getByRole('button', { name: 'Ejercicio anterior' }));
    expect(notice()).toBe('');
  });

  it('con peso corporal solo faltan las repeticiones', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={solo} />);
    await user.click(check(1));
    await user.click(screen.getByRole('button', { name: 'Peso corporal' }));
    expect(notice()).toBe('Faltan las repeticiones');
    await user.click(check(1));
    expect(document.activeElement).toBe(reps(1));
    await user.keyboard('8');
    await user.click(check(1));
    expect(check(1).getAttribute('aria-pressed')).toBe('true');
  });

  it('el ✓ se ve apagado mientras falte algo', async () => {
    const user = userEvent.setup();
    const initial = { e1: { 1: { weight: '60', reps: '8' }, 2: { weight: '60' }, 3: { done: true } } };
    render(<Live activeDay={solo} initial={initial} />);
    expect([1, 2, 3].map(n => row(n).classList.contains('blank'))).toEqual([false, true, false]);
    await user.type(reps(2), '5');
    expect(row(2).classList.contains('blank')).toBe(false);
  });

  it('una serie hecha sin datos se desmarca igual', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={solo} initial={{ e1: { 1: { done: true } } }} onToggleDone={onToggleDone} />);
    await user.click(check(1));
    expect(onToggleDone).toHaveBeenCalledWith('e1', 1, null);
  });

  const lastTime = (sets: Record<number, SetEntry>) => [{
    planId: 'p1', dayId: 'd1', date: '2026-11-16T10:00:00.000Z', exercises: { e1: sets }, notes: {},
  }];

  it('una serie que la última vez se hizo sin peso, y las que la copian, se marcan sin peso', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    const initial = { e1: { 1: { weight: '', reps: '12' }, 2: { weight: '', reps: '12' }, 3: { weight: '', reps: '' } } };
    const sessions = lastTime({ 1: { weight: '', reps: '12', done: true } });
    render(<Live activeDay={solo} initial={initial} sessions={sessions} onToggleDone={onToggleDone} />);
    await user.click(check(2));
    expect(onToggleDone).toHaveBeenCalledWith('e1', 2, 120);
    await user.click(check(3));
    expect(notice()).toBe('Faltan las repeticiones');
  });

  it('si la última vez esa serie llevaba peso, vaciarlo pide el peso', async () => {
    const user = userEvent.setup();
    const sessions = lastTime({ 1: { weight: '60', reps: '8', done: true } });
    render(<Live activeDay={solo} initial={{ e1: { 1: { weight: '', reps: '8' } } }} sessions={sessions} />);
    await user.click(check(1));
    expect(notice()).toBe('Falta el peso');
  });

  it('en un superserie el aviso sale en el ejercicio de la serie tocada', async () => {
    const user = userEvent.setup();
    const pair = dayOf(ex('e1', 'Gemelo', { superset: 'A' }), ex('e2', 'Abdominales', { superset: 'A' }));
    render(<Live activeDay={pair} />);
    await user.click(check(1, 'Abdominales'));
    expect(notice('Abdominales')).toBe('Faltan el peso y las repeticiones');
    expect(notice('Gemelo')).toBe('');
    expect(screen.getByRole('region', { name: 'Abdominales' }).querySelector('.last-line')!.classList.contains('off')).toBe(true);
  });
});

describe('Workout · tocar un campo selecciona lo que tiene', () => {
  const initial = { e1: { 1: { weight: '60', reps: '8' } } };

  it.each([['textbox', /peso en kilos/, '5'], ['spinbutton', /repeticiones/, '7']])('en %s lo que se escribe sustituye', async (role, name, typed) => {
    const user = userEvent.setup();
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla', { sets: 1 }))} initial={initial} />);
    const field = () => screen.getByRole<HTMLInputElement>(role, { name });
    await user.click(field());
    await user.keyboard(typed);
    expect(field().value).toBe(typed);
  });

  it('al salir del campo del peso avisa para corregir las pendientes', async () => {
    const user = userEvent.setup();
    const onLeaveWeight = vi.fn();
    render(<Live activeDay={dayOf(ex('e1', 'Sentadilla', { sets: 1 }))} initial={initial} onLeaveWeight={onLeaveWeight} />);
    await user.click(screen.getByRole('textbox', { name: /peso en kilos/ }));
    expect(onLeaveWeight).not.toHaveBeenCalled();
    await user.tab();
    expect(onLeaveWeight).toHaveBeenCalledWith('e1');
  });
});

describe('Workout · un texto que no es un peso', () => {
  const solo = dayOf(ex('e1', 'Sentadilla', { allowBW: true }));
  const NOT_WEIGHT = 'Ese peso no es un número';
  const weight = (set = 1) => screen.getByRole<HTMLInputElement>('textbox', { name: `Sentadilla, serie ${set}, peso en kilos` });
  const reps = (set = 1) =>
    screen.getByRole<HTMLInputElement>('spinbutton', { name: `Sentadilla, serie ${set}, repeticiones, objetivo 8` });
  const notice = () => within(screen.getByRole('region', { name: 'Sentadilla' })).getByRole('status').textContent;
  const blank = (set: number) => check(set).closest('.set-row')!.classList.contains('blank');
  const section = () => screen.getByRole('region', { name: 'Sentadilla' });

  const typeOver = async (user: UserEvent, field: HTMLInputElement, text: string) => {
    await user.click(field);
    await user.keyboard(text);
  };

  const sessionsWith = (last: string) => [{
    planId: 'p1', dayId: 'd1', date: '2026-11-16T10:00:00.000Z',
    exercises: { e1: { 1: { weight: last, reps: '8', done: true } } }, notes: {},
  }];

  it('se queda a la vista, también al salir del campo, y se dice por qué', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={solo} initial={{ e1: { 1: { weight: '60', reps: '8' } } }} />);
    await typeOver(user, weight(), '62,,5');
    await user.tab();
    expect(weight().value).toBe('62,,5');
    expect(weight().getAttribute('aria-invalid')).toBe('true');
    expect(notice()).toBe(NOT_WEIGHT);
    expect(section().classList.contains('missing')).toBe(true);
  });

  const description = (field: HTMLElement) => {
    const id = field.getAttribute('aria-describedby');
    return id === null ? null : document.getElementById(id)?.textContent;
  };

  it('el campo queda descrito por el aviso solo mientras el aviso habla de él', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={solo} />);
    expect([description(weight(1)), description(weight(2))]).toEqual([null, null]);
    await typeOver(user, weight(1), '62,,5');
    expect([description(weight(1)), description(weight(2))]).toEqual([NOT_WEIGHT, null]);
    await user.click(check(2));
    expect([description(weight(1)), description(weight(2))]).toEqual([null, null]);
    await typeOver(user, weight(2), '7,,');
    expect([description(weight(1)), description(weight(2))]).toEqual([NOT_WEIGHT, NOT_WEIGHT]);
    await typeOver(user, weight(1), '60');
    expect([description(weight(1)), description(weight(2))]).toEqual([null, NOT_WEIGHT]);
    await typeOver(user, weight(2), '60');
    expect([description(weight(1)), description(weight(2))]).toEqual([null, null]);
  });

  it('en un superserie cada campo apunta al aviso de su ejercicio', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={dayOf(ex('e1', 'Gemelo', { superset: 'A' }), ex('e2', 'Abdominales', { superset: 'A' }))} />);
    const fields = ['Gemelo', 'Abdominales']
      .map(name => screen.getByRole<HTMLInputElement>('textbox', { name: `${name}, serie 1, peso en kilos` }));
    for (const field of fields) await typeOver(user, field, '7,,');
    const targets = fields.map(field => document.getElementById(field.getAttribute('aria-describedby')!));
    expect(targets).toEqual(['Gemelo', 'Abdominales'].map(name => within(screen.getByRole('region', { name })).getByRole('status')));
  });

  it('el peso guardado es el que había al empezar a teclear', async () => {
    const user = userEvent.setup();
    const onSaveField = vi.fn();
    renderWorkout({ activeDay: solo, currentWorkout: { e1: { 1: { weight: '60', reps: '8' } } }, onSaveField });
    await user.click(weight());
    await user.paste('12 kg');
    expect(onSaveField.mock.calls).toEqual([['e1', 1, 'weight', '60']]);
  });

  it('tras los prefijos ya guardados vuelve el peso de antes de teclear', async () => {
    const user = userEvent.setup();
    const onSaveField = vi.fn<WorkoutProps['onSaveField']>();
    render(<Live activeDay={solo} initial={{ e1: { 1: { weight: '60', reps: '8' } } }} onSaveField={onSaveField} />);
    await typeOver(user, weight(), '62,,');
    expect(onSaveField.mock.calls.map(call => call[3])).toEqual(['6', '62', '62', '60']);
  });

  it.each([
    ['con el relleno de la última vez', sessionsWith('60'), '60'],
    ['sin historial', [], ''],
    ['sin peso la última vez', sessionsWith(''), ''],
  ])('el ✓ se ve apagado y no marca (%s), hasta que se arregla', async (_, sessions, start) => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={solo} initial={{ e1: { 1: { weight: start, reps: '8' } } }} sessions={sessions} onToggleDone={onToggleDone} />);
    await typeOver(user, weight(), '62,,5');
    expect(blank(1)).toBe(true);
    await user.click(reps(1));
    await user.click(check(1));
    expect(onToggleDone).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(weight());
    expect(notice()).toBe(NOT_WEIGHT);
    await user.keyboard('62,5');
    expect([blank(1), notice(), weight().getAttribute('aria-invalid')]).toEqual([false, '', 'false']);
    await user.click(check(1));
    expect(onToggleDone).toHaveBeenCalledWith('e1', 1, 120);
    expect(weight().value).toBe('62,5');
  });

  it('sin repeticiones dice primero lo del peso y después lo que falta', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={solo} />);
    await typeOver(user, weight(), '62,,5');
    await user.click(check(1));
    expect(notice()).toBe(NOT_WEIGHT);
    await typeOver(user, weight(), '60');
    expect(notice()).toBe('Faltan las repeticiones');
  });

  it('un intento en otra serie dice lo suyo', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={solo} />);
    await typeOver(user, weight(1), '62,,5');
    await user.click(check(2));
    expect(notice()).toBe('Faltan el peso y las repeticiones');
    await typeOver(user, weight(2), '60');
    await user.click(reps(2));
    await user.keyboard('8');
    expect(notice()).toBe(NOT_WEIGHT);
  });

  it('con Peso corporal se marca, y al quitarlo el campo queda vacío y limpio', async () => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={solo} initial={{ e1: { 1: { weight: '', reps: '8' } } }} onToggleDone={onToggleDone} />);
    await typeOver(user, weight(), '62,,5');
    await user.click(screen.getByRole('button', { name: 'Peso corporal' }));
    expect(notice()).toBe('');
    await user.click(screen.getByRole('button', { name: 'PC: usar peso corporal en la serie 1 de Sentadilla' }));
    expect([weight().value, weight().getAttribute('aria-invalid'), notice()]).toEqual(['', 'false', '']);
    await user.click(screen.getByRole('button', { name: 'Peso corporal' }));
    await user.click(check(1));
    expect(onToggleDone).toHaveBeenCalledWith('e1', 1, 120);
  });

  it('el peso corporal que llega por debajo no tapa el texto, y el botón lo deja puesto', async () => {
    const user = userEvent.setup();
    const initial = { e1: { 1: { weight: '60', reps: '8' } } };
    const Carried = () => {
      const [workout, setWorkout] = useState<WorkoutData>(initial);
      return (
        <>
          <button onClick={() => setWorkout({ e1: { 1: { weight: 'PC', reps: '8' } } })}>arrastrar</button>
          {workoutElement({
            activeDay: solo,
            currentWorkout: workout,
            onSaveField: (_id, _set, field, value) => setWorkout(prev => ({ e1: { 1: { ...prev.e1[1], [field]: value } } })),
            onTogglePC: () => setWorkout({ e1: { 1: { weight: '', reps: '8' } } }),
          })}
        </>
      );
    };
    render(<Carried />);
    await typeOver(user, weight(), '62,,5');
    await user.click(screen.getByRole('button', { name: 'arrastrar' }));
    expect(weight().value).toBe('62,,5');
    expect(screen.getByRole('button', { name: 'Peso corporal' }).getAttribute('aria-pressed')).toBe('false');
    expect(blank(1)).toBe(true);
    await user.click(screen.getByRole('button', { name: 'Peso corporal' }));
    expect(screen.getByRole('button', { name: 'PC: usar peso corporal en la serie 1 de Sentadilla' }).textContent).toBe('PC');
    expect(notice()).toBe('');
  });

  it('una serie desmarcada con un texto así no se vuelve a marcar hasta arreglarlo', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={solo} initial={{ e1: { 1: { weight: '60', reps: '8', done: true } } }} />);
    await typeOver(user, weight(), '62,,5');
    await user.click(check(1));
    expect(check(1).getAttribute('aria-pressed')).toBe('false');
    expect(blank(1)).toBe(true);
    await user.click(check(1));
    expect(check(1).getAttribute('aria-pressed')).toBe('false');
    await user.keyboard('65');
    await user.click(check(1));
    expect(check(1).getAttribute('aria-pressed')).toBe('true');
  });

  it('borrando se vuelve a entender y se guarda', async () => {
    const user = userEvent.setup();
    const onSaveField = vi.fn<WorkoutProps['onSaveField']>();
    render(<Live activeDay={solo} onSaveField={onSaveField} />);
    await typeOver(user, weight(), '62,,5');
    await user.keyboard('{Backspace}{Backspace}');
    expect(weight().value).toBe('62,');
    expect(weight().getAttribute('aria-invalid')).toBe('false');
    expect(onSaveField.mock.calls.at(-1)![3]).toBe('62');
  });

  it.each([[',5', '0.5'], ['-5', '-5']])('%s pasa por un texto a medias y acaba entendiéndose', async (text, stored) => {
    const user = userEvent.setup();
    const onSaveField = vi.fn<WorkoutProps['onSaveField']>();
    render(<Live activeDay={solo} initial={{ e1: { 1: { weight: '60' } } }} onSaveField={onSaveField} />);
    await typeOver(user, weight(), text);
    expect(weight().value).toBe(text);
    expect(weight().getAttribute('aria-invalid')).toBe('false');
    expect(onSaveField.mock.calls.at(-1)![3]).toBe(stored);
  });

  it('mientras haya un texto así en el ejercicio, al cambiar el tamaño de la pantalla se enseña la fila', async () => {
    const user = userEvent.setup();
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});
    render(<Live activeDay={solo} />);
    scroll.mockClear();
    await typeOver(user, weight(2), '7,,');
    expect(scroll.mock.contexts).toContain(check(2).closest('.set-row'));
    scroll.mockClear();
    act(() => void window.dispatchEvent(new Event('resize')));
    expect(scroll.mock.contexts).toEqual([check(2).closest('.set-row')]);
  });
});

describe('Workout · dejar un ejercicio sin salir del campo', () => {
  const two = dayOf(ex('e1', 'Sentadilla'), ex('e2', 'Gemelo', { superset: 'A' }), ex('e3', 'Abdominales', { superset: 'A' }));
  const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

  const leaving = () => {
    const onLeaveWeight = vi.fn();
    render(<Live activeDay={two} initial={filled(two)} onLeaveWeight={onLeaveWeight} />);
    return onLeaveWeight;
  };

  it('con las flechas avisa de los ejercicios que se dejan', () => {
    const onLeaveWeight = leaving();
    tap('Ejercicio siguiente');
    expect(onLeaveWeight.mock.calls).toEqual([['e1']]);
    onLeaveWeight.mockClear();
    tap('Ejercicio anterior');
    expect(onLeaveWeight.mock.calls).toEqual([['e2'], ['e3']]);
  });

  it('desde el índice también', () => {
    const onLeaveWeight = leaving();
    tap(/Ver todos los ejercicios/);
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Gemelo/ }));
    expect(onLeaveWeight.mock.calls).toEqual([['e1']]);
  });

  it('al pasar al resumen también', () => {
    const onLeaveWeight = leaving();
    tap('Terminar');
    expect(onLeaveWeight.mock.calls).toEqual([['e1']]);
  });
});

describe('Workout · última vez y nota anterior', () => {
  const sessions: Session[] = [
    {
      planId: 'p1', dayId: 'd1', date: new Date(2026, 10, 9, 18).toISOString(),
      exercises: { e1: { 1: { weight: '60', reps: '8', done: true } } }, notes: { e1: 'Bajar más despacio' },
    },
    {
      planId: 'p1', dayId: 'd1', date: new Date(2026, 10, 16, 18).toISOString(),
      exercises: { e1: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8', done: true }, 3: { weight: '70', reps: '8', done: false } } },
      notes: { e1: 'Bajar más despacio' },
    },
  ];
  const solo = dayOf(ex('e1', 'Sentadilla'));
  const pair = dayOf(ex('e1', 'Sentadilla', { superset: 'A' }), ex('e2', 'Remo', { superset: 'A', allowBW: true }));
  const section = (name = 'Sentadilla') => screen.getByRole('region', { name });
  const line = (name?: string) => section(name).querySelector('.last-line')!;

  it('bajo el nombre, la última vez con sus series hechas y la nota con la fecha del primer entreno que la tiene', () => {
    renderWorkout({ activeDay: solo, sessions });
    expect(line().textContent).toBe('Última vez: 60 kg × 8 · 8');
    expect(line().classList.contains('off')).toBe(false);
    expect(section().querySelector('.note-line')!.textContent).toBe('Nota del lun 9 nov: «Bajar más despacio».');
    expect(more().getAttribute('aria-label')).toBe('Notas y progreso de Sentadilla');
    expect(more().classList.contains('on')).toBe(false);
  });

  it('la primera vez lo dice y no hay nota', () => {
    renderWorkout({ activeDay: solo });
    expect(line().textContent).toBe('Primera vez con este ejercicio');
    expect(section().querySelector('.note-line')).toBeNull();
  });

  it('en una superserie sale solo en el que toca; el otro guarda el sitio de la línea y del botón', () => {
    renderWorkout({ activeDay: pair, sessions });
    expect(line().classList.contains('off')).toBe(false);
    expect(line('Remo').classList.contains('off')).toBe(true);
    expect(section('Remo').querySelector('.bw')!.classList.contains('off')).toBe(true);
    expect(section().querySelector('.note-line')).toBeNull();
    expect(more().getAttribute('aria-label')).toBe('Notas y progreso de Sentadilla, con una nota');
    expect(more().classList.contains('on')).toBe(true);
    expect(more('Remo').getAttribute('aria-label')).toBe('Notas y progreso de Remo');
  });

  it('en una superserie la nota de hoy también marca el botón', () => {
    renderWorkout({ activeDay: pair, currentNotes: { e2: 'hoy' } });
    expect(more('Remo').getAttribute('aria-label')).toBe('Notas y progreso de Remo, con una nota');
  });

  it('con la superserie completa ninguno enseña la línea', () => {
    const done = { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8', done: true } };
    renderWorkout({ activeDay: pair, currentWorkout: { e1: done, e2: done } });
    expect([line(), line('Remo')].every(p => p.classList.contains('off'))).toBe(true);
  });

  it('⋯ enseña la nota anterior con su fecha junto a la de hoy', async () => {
    const user = userEvent.setup();
    renderWorkout({ activeDay: pair, sessions, currentNotes: { e1: 'hoy mejor' } });
    await user.click(more());
    const dialog = screen.getByRole('dialog', { name: 'Sentadilla' });
    expect(within(dialog).getByText('Nota del lun 9 nov')).toBeTruthy();
    expect(within(dialog).getByText('Bajar más despacio')).toBeTruthy();
    expect(within(dialog).getByText('hoy mejor')).toBeTruthy();
    expect(within(dialog).getByRole('button', { name: 'Editar nota' })).toBeTruthy();
  });

  it('la nota de hoy empieza vacía aunque haya una anterior', async () => {
    const user = userEvent.setup();
    renderWorkout({ activeDay: solo, sessions });
    await user.click(more());
    await user.click(screen.getByRole('button', { name: 'Añadir nota' }));
    expect(screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Nota de Sentadilla' }).value).toBe('');
    expect(screen.getByText('Se guarda con el entreno y la verás, con su fecha, la próxima vez que hagas este ejercicio.')).toBeTruthy();
  });
});

describe('Workout · el foco va a lo siguiente', () => {
  const two = dayOf(ex('e1', 'Sentadilla'), ex('e2', 'Zancada'));
  const three = dayOf(ex('e1', 'Sentadilla'), ex('e2', 'Zancada'), ex('e3', 'Gemelo'));
  const allDone = (plan: Day): WorkoutData => Object.fromEntries(Object.entries(filled(plan)).map(([id, sets]) => [
    id,
    Object.fromEntries(Object.entries(sets).map(([n, set]) => [n, { ...set, done: true }])),
  ]));
  const button = (name: string | RegExp) => screen.getByRole('button', { name });
  const position = () => button(/Ver todos los ejercicios/);
  const focused = () => document.activeElement;

  it('al empezar, al ✓ de la primera serie', () => {
    render(<Live activeDay={two} />);
    expect(focused()).toBe(check(1));
  });

  it('al retomar, al ✓ de la primera serie pendiente', () => {
    const initial = { ...filled(two), e1: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8' } } };
    render(<Live activeDay={two} initial={initial} />);
    expect(focused()).toBe(check(2));
  });

  it('al retomar con todo hecho, a Terminar entreno', () => {
    render(<Live activeDay={two} initial={allDone(two)} />);
    expect(focused()).toBe(button('Terminar entreno'));
  });

  it('al marcar una serie, al ✓ de la siguiente', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={two} initial={filled(two)} />);
    await user.click(check(1));
    expect(focused()).toBe(check(2));
  });

  it('al marcar una serie salteada, al ✓ de la que toca', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={two} initial={filled(two)} />);
    await user.click(check(2));
    expect(focused()).toBe(check(1));
  });

  it('al desmarcar no se mueve', async () => {
    const user = userEvent.setup();
    const initial = { ...filled(two), e1: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8' } } };
    render(<Live activeDay={two} initial={initial} />);
    await user.click(check(1));
    expect(check(1).getAttribute('aria-pressed')).toBe('false');
    expect(focused()).toBe(check(1));
  });

  it('al acabar un ejercicio, al primer ✓ del siguiente', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={two} initial={filled(two)} />);
    await user.click(check(1));
    await user.click(check(2));
    expect(focused()).toBe(check(1, 'Zancada'));
  });

  it('en una superserie, al ✓ del ejercicio que toca', async () => {
    const user = userEvent.setup();
    const pair = dayOf(ex('e1', 'Curl', { superset: 'A' }), ex('e2', 'Remo', { superset: 'A' }));
    render(<Live activeDay={pair} initial={filled(pair)} />);
    await user.click(check(1, 'Curl'));
    expect(focused()).toBe(check(1, 'Remo'));
    await user.click(check(1, 'Remo'));
    expect(focused()).toBe(check(2, 'Curl'));
  });

  it('al marcar la última serie de todas, a Terminar entreno', async () => {
    const user = userEvent.setup();
    const solo = dayOf(ex('e1', 'Sentadilla', { sets: 1 }));
    render(<Live activeDay={solo} initial={filled(solo)} />);
    await user.click(check(1));
    expect(focused()).toBe(button('Terminar entreno'));
  });

  it('si falta un dato se queda en el campo', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={two} />);
    await user.click(check(1));
    expect(focused()).toBe(screen.getByRole('textbox', { name: 'Sentadilla, serie 1, peso en kilos' }));
  });

  it('al elegir en el índice, al ✓ de ese ejercicio', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={three} />);
    await user.click(position());
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Zancada/ }));
    expect(focused()).toBe(check(1, 'Zancada'));
  });

  it('al elegir en el índice el ejercicio en el que estás, también, aunque se repita', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={three} />);
    for (let i = 0; i < 2; i++) {
      await user.click(position());
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Sentadilla/ }));
      expect(focused()).toBe(check(1));
    }
  });

  it('al elegir uno ya hecho con otros pendientes, a la posición', async () => {
    const user = userEvent.setup();
    const initial = { ...filled(two), e1: allDone(two).e1 };
    render(<Live activeDay={two} initial={initial} />);
    await user.click(position());
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Sentadilla/ }));
    expect(focused()).toBe(position());
  });

  it('al cerrar el índice sin elegir vuelve a la posición', async () => {
    const user = userEvent.setup();
    render(<Live activeDay={two} />);
    await user.click(position());
    await user.keyboard('{Escape}');
    expect(focused()).toBe(position());
  });

  it.each([
    ['Ejercicio siguiente', 'Gemelo'],
    ['Ejercicio anterior', 'Sentadilla'],
  ])('«%s» conserva el foco en el extremo y pulsarla otra vez no marca nada', async (name, last) => {
    const user = userEvent.setup();
    const onToggleDone = vi.fn();
    render(<Live activeDay={three} initial={filled(three)} onToggleDone={onToggleDone} />);
    if (name === 'Ejercicio anterior') {
      await user.click(button('Ejercicio siguiente'));
      await user.click(button('Ejercicio siguiente'));
    }
    const arrow = button(name);
    arrow.focus();
    for (let press = 0; press < 4; press++) {
      await user.keyboard('{Enter}');
      expect(focused()).toBe(arrow);
    }
    await user.keyboard(' ');
    expect(title()).toBe(last);
    expect(arrow.getAttribute('aria-disabled')).toBe('true');
    expect(focused()).toBe(arrow);
    expect(onToggleDone).not.toHaveBeenCalled();
  });

  it('al cambiar el tamaño de la pantalla vuelve a medir el pie', () => {
    let height = 80;
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(() => height);
    render(<Live activeDay={two} />);
    const foot = () => document.querySelector<HTMLElement>('.workout')!.style.getPropertyValue('--foot');
    expect(foot()).toBe('80px');
    height = 120;
    act(() => void window.dispatchEvent(new Event('resize')));
    expect(foot()).toBe('120px');
  });

  it('al abrir el entreno va arriba del todo y deja a la vista la serie del foco', () => {
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});
    render(<Live activeDay={two} />);
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(scroll.mock.contexts).toEqual([check(1).closest('.set-row')]);
  });

  it('una flecha va arriba del todo sin bajar hasta ninguna serie', async () => {
    const user = userEvent.setup();
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});
    render(<Live activeDay={three} />);
    scroll.mockClear();
    vi.mocked(window.scrollTo).mockClear();
    await user.click(button('Ejercicio siguiente'));
    expect(title()).toBe('Zancada');
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
    expect(scroll).not.toHaveBeenCalled();
  });

  it('al elegir en el índice un ejercicio a medias, enseña la serie que toca', async () => {
    const user = userEvent.setup();
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});
    const initial = { ...filled(two), e2: { 1: { weight: '60', reps: '8', done: true }, 2: { weight: '60', reps: '8' } } };
    render(<Live activeDay={two} initial={initial} />);
    scroll.mockClear();
    await user.click(position());
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /Zancada/ }));
    expect(focused()).toBe(check(2, 'Zancada'));
    expect(scroll.mock.contexts.at(-1)).toBe(check(2, 'Zancada').closest('.set-row'));
  });

  it('al volver del resumen, al ✓ que toca y a la vista', async () => {
    const user = userEvent.setup();
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollIntoView').mockImplementation(() => {});
    render(<Live activeDay={two} initial={filled(two)} />);
    await user.click(button('Terminar'));
    scroll.mockClear();
    await user.click(button('Seguir entrenando'));
    expect(focused()).toBe(check(1));
    expect(scroll.mock.contexts).toContain(check(1).closest('.set-row'));
  });

  it.each([
    ['en un ✓', () => check(1)],
    ['en Terminar entreno', () => button('Terminar entreno')],
    ['en la posición', () => position()],
  ])('mantener Intro %s no lo vuelve a pulsar', (_, target) => {
    render(<Live activeDay={two} initial={allDone(two)} />);
    expect(fireEvent.keyDown(target(), { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(target(), { key: 'Enter' })).toBe(true);
  });
});

describe('Workout · anuncia el ejercicio nuevo', () => {
  const day = dayOf(
    ex('e1', 'Sentadilla', { sets: 1 }),
    ex('e2', 'Curl', { sets: 1, superset: 'A' }),
    ex('e3', 'Remo', { sets: 1, superset: 'A' }),
  );
  const announcement = () => document.querySelectorAll('.workout-main > [aria-live]')[1];

  it.each([
    ['es', 'Marcar serie 1 de Sentadilla', 'Ahora: Curl y Remo. Ejercicios 2 y 3 de 3', 'Ejercicios 2 y 3 de 3. Ver todos los ejercicios', 'Ejercicio anterior', 'Ahora: Sentadilla. Ejercicio 1 de 3', 'Ejercicio 1 de 3. Ver todos los ejercicios'],
    ['en', 'Mark set 1 of Sentadilla', 'Now: Curl and Remo. Exercises 2 and 3 of 3', 'Exercises 2 and 3 of 3. See all exercises', 'Previous exercise', 'Now: Sentadilla. Exercise 1 of 3', 'Exercise 1 of 3. See all exercises'],
  ] as const)('en %s, solo al cambiar y sin ser un estado', async (lang, mark, forward, pair, previous, back, single) => {
    const user = userEvent.setup();
    render(
      <LocaleContext.Provider value={{ lang, unit: 'kg', t: messages[lang] }}>
        <Live activeDay={day} initial={filled(day)} />
      </LocaleContext.Provider>,
    );
    expect(announcement().textContent).toBe('');
    expect(announcement().getAttribute('aria-live')).toBe('polite');
    expect(announcement().getAttribute('role')).toBeNull();
    await user.click(screen.getByRole('button', { name: mark }));
    expect(announcement().textContent).toBe(forward);
    expect(screen.getByRole('button', { name: pair })).toBeTruthy();
    await user.click(screen.getByRole('button', { name: previous }));
    expect(announcement().textContent).toBe(back);
    expect(screen.getByRole('button', { name: single })).toBeTruthy();
  });
});

describe('Workout · descanso de una hora o más', () => {
  it.each([
    [3599, false],
    [3600, true],
    [36_000, true],
  ])('con %i segundos la cifra se encoge: %s', (seconds, long) => {
    renderWorkout({ restStartedAt: Date.now() - seconds * 1000 });
    expect(screen.getByRole('timer', { name: 'Descanso' }).parentElement!.classList.contains('long')).toBe(long);
  });
});
