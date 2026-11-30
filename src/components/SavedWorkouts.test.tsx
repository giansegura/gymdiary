import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { messages } from '../i18n/messages.ts';
import type { Lang } from '../i18n/langs.ts';
import type { Plan, Session, SetEntry } from '../lib/types.ts';
import type { Unit } from '../lib/units.ts';
import { SavedWorkouts } from './SavedWorkouts.tsx';

const plan: Plan = {
  id: 'p1',
  name: 'Full Body',
  days: [{ id: 'd1', label: 'Día A', color: '#22c55e', exercises: [{ id: 'squat', name: 'Sentadilla', sets: 3, reps: '8' }] }],
};

const done = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: true });

const pending: SetEntry = { weight: '', reps: '', done: false };

const session = (day: Date, extra: Partial<Session> = {}): Session => ({
  planId: 'p1',
  dayId: 'd1',
  date: day.toISOString(),
  exercises: { squat: { 1: done('60') } },
  notes: {},
  unit: 'kg',
  ...extra,
});

const newest = session(new Date(2026, 10, 23, 18), {
  exercises: {
    squat: { 1: done('62,5'), 2: done('62,5') },
    gone: { 1: done('40', '10') },
    bench: { 1: pending },
  },
  names: { gone: 'Prensa', bench: 'Press de banca' },
});
const middle = session(new Date(2026, 10, 16, 18), { planId: 'p9', dayId: 'z' });
const oldest = session(new Date(2025, 10, 17, 18), { exercises: {} });

const stored = [oldest, newest, middle];

type Options = { sessions?: Session[]; lang?: Lang; unit?: Unit; refuse?: boolean };

const renderList = ({ sessions = stored, lang = 'es', unit = 'kg', refuse = false }: Options = {}) => {
  const saved = { current: sessions };
  const onBack = vi.fn();
  const changes = vi.fn();
  const Harness = () => {
    const [list, setList] = useState(sessions);
    const latest = useRef(sessions);
    const change = async (target: Session, next: Session | null) => {
      changes(target, next);
      const wanted = JSON.stringify(target);
      const index = latest.current.findIndex(item => JSON.stringify(item) === wanted);
      if (refuse || index === -1) return false;
      const changed = [...latest.current.slice(0, index), ...(next ? [next] : []), ...latest.current.slice(index + 1)];
      latest.current = JSON.parse(JSON.stringify(changed)) as Session[];
      saved.current = latest.current;
      setList(latest.current);
      return true;
    };
    return (
      <SavedWorkouts
        sessions={list}
        plans={[plan]}
        onCorrect={change}
        onDelete={target => change(target, null)}
        onBack={onBack}
      />
    );
  };
  render(
    <LocaleContext.Provider value={{ lang, unit, t: messages[lang] }}>
      <Harness />
    </LocaleContext.Provider>,
  );
  return { saved, changes, onBack, user: userEvent.setup() };
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const rows = () => [...document.querySelectorAll<HTMLElement>('button.workout-row')];
const sheet = () => screen.getByRole('dialog');
const exerciseRows = () => [...sheet().querySelectorAll<HTMLElement>('button.recent-row')];
const exerciseRow = (name: RegExp) => within(sheet()).getByRole('button', { name });
const reps = (name: string, n = 1) =>
  screen.getByRole<HTMLInputElement>('spinbutton', { name: new RegExp(`^${name}, serie ${n}, repeticiones`) });
const kicker = () => sheet().querySelector('.kicker')!.textContent;

const changeReps = async (user: ReturnType<typeof userEvent.setup>, name: string, value: string) => {
  await user.clear(reps(name));
  await user.type(reps(name), value);
  await user.click(button('Guardar cambios'));
};

describe('SavedWorkouts', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 26, 12) });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('enseña todos los entrenos por meses, del más nuevo al más antiguo', () => {
    renderList();
    expect(screen.getByRole('heading', { level: 1, name: 'Todos los entrenos' })).toBeTruthy();
    expect(screen.getByText('Toca uno para verlo, corregirlo o borrarlo.')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent))
      .toEqual(['noviembre de 2026', 'noviembre de 2025']);
    expect(rows().map(row => row.textContent)).toEqual([
      'lun 23 nov · Día A Full Body · 2 ejercicios, 3 series',
      'lun 16 nov · Día eliminado Plan eliminado · 1 ejercicio, 1 serie',
      'lun 17 nov · Día A Full Body · 0 ejercicios, 0 series',
    ]);
    expect(rows().map(row => row.querySelector<HTMLElement>('.dot')!.style.background))
      .toEqual(['#22c55e', 'var(--line-strong)', '#22c55e']);
    expect(document.activeElement).toBe(button('Volver a Progreso'));
    expect(window.scrollY).toBe(0);
  });

  it('sube arriba al abrirse y vuelve con el botón o con Escape en una hoja no sale', async () => {
    const scroll = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { user, onBack } = renderList();
    expect(scroll).toHaveBeenCalledWith(0, 0);
    await user.click(rows()[0]);
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(onBack).not.toHaveBeenCalled();
    await user.click(button('Volver a Progreso'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('una fecha ilegible tiene su grupo y se puede abrir', async () => {
    const { user } = renderList({ sessions: [{ ...middle, date: 'sin fecha' }] });
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Fecha ilegible');
    expect(rows()[0].textContent).toContain('— · Día eliminado');
    await user.click(rows()[0]);
    expect(kicker()).toBe('— · Plan eliminado');
  });

  it('un entreno abre sus ejercicios con sus series, también el borrado y el que no marcó ninguna', async () => {
    const { user, changes } = renderList();
    await user.click(rows()[0]);
    expect(screen.getByRole('dialog', { name: 'Día A' })).toBeTruthy();
    expect(kicker()).toBe('lun 23 nov · Full Body');
    expect(within(sheet()).getByText('Toca un ejercicio para corregir sus series.')).toBeTruthy();
    expect(exerciseRows().map(row => row.textContent)).toEqual([
      'Sentadilla 62,5 kg × 8 · 8',
      'Prensa 40 kg × 10',
      'Press de banca Sin series marcadas',
    ]);
    expect(button('Borrar todo el entreno (2 ejercicios, 3 series)')).toBeTruthy();
    expect(document.activeElement).toBe(button('Cerrar'));
    expect(sheet().classList.contains('guarded')).toBe(false);
    await user.click(button('Cerrar'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(rows()[0]);
    expect(changes).not.toHaveBeenCalled();
  });

  it('un entreno de otro año dice el año en la hoja y al preguntar', async () => {
    const { user } = renderList();
    await user.click(rows()[2]);
    expect(kicker()).toBe('lun 17 nov 2025 · Full Body');
    expect(exerciseRows()).toEqual([]);
    expect(within(sheet()).queryByText('Toca un ejercicio para corregir sus series.')).toBeNull();
    await user.click(button('Borrar todo el entreno (0 ejercicios, 0 series)'));
    expect(screen.getByRole('alertdialog').textContent)
      .toContain('Se borrará el entreno del lun 17 nov 2025 (Día A), con 0 ejercicios y 0 series.');
  });

  it('corrige un ejercicio borrado y vuelve a la hoja con el foco en él', async () => {
    const { user, saved } = renderList();
    await user.click(rows()[0]);
    await user.click(exerciseRow(/^Prensa/));
    expect(screen.getByRole('dialog', { name: 'Prensa' })).toBeTruthy();
    expect(kicker()).toBe('lun 23 nov · Día A');
    expect(reps('Prensa').getAttribute('aria-label')).not.toContain('objetivo');
    expect(sheet().querySelector<HTMLElement>('.edit-sets')!.style.getPropertyValue('--accent')).toBe('#22c55e');
    await changeReps(user, 'Prensa', '12');
    expect(screen.getByRole('dialog', { name: 'Día A' })).toBeTruthy();
    expect(exerciseRows()[1].textContent).toBe('Prensa 40 kg × 12');
    expect(document.activeElement).toBe(exerciseRows()[1]);
    expect(sheet().classList.contains('guarded')).toBe(true);
    expect(saved.current).toEqual([
      oldest,
      { ...newest, exercises: { ...newest.exercises, gone: { 1: done('40', '12') } } },
      middle,
    ]);
    expect(JSON.stringify([saved.current[0], saved.current[2]])).toBe(JSON.stringify([oldest, middle]));
  });

  it('de un día borrado usa el color del texto', async () => {
    const { user } = renderList();
    await user.click(rows()[1]);
    await user.click(exerciseRow(/^Sentadilla/));
    expect(sheet().querySelector<HTMLElement>('.edit-sets')!.style.getPropertyValue('--accent')).toBe('var(--fg)');
  });

  it('corrige dos veces seguidas el mismo entreno', async () => {
    const { user, saved } = renderList();
    await user.click(rows()[0]);
    await user.click(exerciseRow(/^Sentadilla/));
    await changeReps(user, 'Sentadilla', '5');
    fireEvent.click(exerciseRow(/^Sentadilla/));
    expect(reps('Sentadilla').value).toBe('5');
    await changeReps(user, 'Sentadilla', '4');
    fireEvent.click(exerciseRow(/^Prensa/));
    await changeReps(user, 'Prensa', '3');
    expect(exerciseRows().map(row => row.textContent).slice(0, 2))
      .toEqual(['Sentadilla 62,5 kg × 4 · 8', 'Prensa 40 kg × 3']);
    expect(saved.current[1].exercises.squat[1].reps).toBe('4');
    expect(saved.current[1].exercises.gone[1].reps).toBe('3');
  });

  it('marca una serie de un ejercicio que no tenía ninguna', async () => {
    const { user, saved } = renderList();
    await user.click(rows()[0]);
    await user.click(exerciseRow(/^Press de banca/));
    await user.type(screen.getByRole('textbox', { name: 'Press de banca, serie 1, peso en kilos' }), '50');
    await user.type(reps('Press de banca'), '6');
    await user.click(button('Marcar serie 1 de Press de banca'));
    await user.click(button('Guardar cambios'));
    expect(exerciseRows()[2].textContent).toBe('Press de banca 50 kg × 6');
    expect(button('Borrar todo el entreno (3 ejercicios, 4 series)')).toBeTruthy();
    expect(saved.current[1].exercises.bench).toEqual({ 1: done('50', '6') });
    await user.click(button('Cerrar'));
    expect(rows()[0].textContent).toContain('3 ejercicios, 4 series');
    expect(document.activeElement).toBe(rows()[0]);
  });

  it('cerrar el editor sin cambios vuelve a la hoja sin escribir', async () => {
    const { user, changes } = renderList();
    await user.click(rows()[0]);
    await user.click(exerciseRow(/^Prensa/));
    await user.click(button('Guardar cambios'));
    expect(screen.getByRole('dialog', { name: 'Día A' })).toBeTruthy();
    fireEvent.click(exerciseRows()[0]);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Día A' })).toBeTruthy();
    expect(document.activeElement).toBe(exerciseRows()[0]);
    expect(changes).not.toHaveBeenCalled();
  });

  it('cancelar el borrado vuelve a la hoja sin borrar', async () => {
    const { user, changes } = renderList();
    await user.click(rows()[0]);
    await user.click(button(/^Borrar todo el entreno/));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(button('Cancelar'));
    await user.click(button('Cancelar'));
    expect(screen.getByRole('dialog', { name: 'Día A' })).toBeTruthy();
    expect(document.activeElement).toBe(button('Cerrar'));
    expect(changes).not.toHaveBeenCalled();
  });

  it.each([
    ['volver del editor', () => {
      fireEvent.click(exerciseRows()[0]);
      fireEvent.click(button('Cerrar'));
    }],
    ['cancelar el borrado', () => {
      fireEvent.click(button(/^Borrar todo el entreno/));
      fireEvent.click(button('Cancelar'));
    }],
  ])('al %s no admite toques durante medio segundo', (_, comeBack) => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: new Date(2026, 10, 26, 12) });
    renderList();
    fireEvent.click(rows()[0]);
    comeBack();
    const press = (target: Element) => {
      const event = createEvent.mouseDown(target);
      fireEvent(target, event);
      fireEvent.click(target);
      return event.defaultPrevented;
    };
    expect(sheet().classList.contains('guarded')).toBe(true);
    expect(press(sheet())).toBe(true);
    expect(press(sheet().parentElement!)).toBe(true);
    void act(() => vi.advanceTimersByTime(499));
    expect(sheet().classList.contains('guarded')).toBe(true);
    void act(() => vi.advanceTimersByTime(1));
    expect(sheet().classList.contains('guarded')).toBe(false);
    expect(press(sheet().parentElement!)).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('borra desde la hoja solo ese entreno', async () => {
    const { user, saved, changes } = renderList();
    await user.click(rows()[1]);
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(changes).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(saved.current)).toBe(JSON.stringify([oldest, newest]));
    expect(rows()).toHaveLength(2);
  });

  it('borra desde el editor, también justo después de corregirlo', async () => {
    const { user, saved } = renderList();
    await user.click(rows()[0]);
    await user.click(exerciseRow(/^Sentadilla/));
    await changeReps(user, 'Sentadilla', '5');
    fireEvent.click(exerciseRow(/^Prensa/));
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(JSON.stringify(saved.current)).toBe(JSON.stringify([oldest, middle]));
  });

  it('quitar la última serie de un entreno pregunta si se borra', async () => {
    const { user, saved } = renderList();
    await user.click(rows()[1]);
    await user.click(exerciseRows()[0]);
    await user.click(button(/^Marcar serie 1 de /));
    await user.click(button('Guardar cambios'));
    await user.click(button('Borrar entreno'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(saved.current).toHaveLength(2);
  });

  it.each([
    ['el primero', 0, 'lun 16 nov'],
    ['el de en medio', 1, 'lun 17 nov'],
    ['el último', 2, 'lun 16 nov'],
  ])('al borrar %s el foco queda en un entreno vecino', async (_, index, neighbour) => {
    const { user } = renderList();
    await user.click(rows()[index]);
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(rows()).toHaveLength(2);
    expect(rows()).toContain(document.activeElement);
    expect(document.activeElement!.textContent).toContain(neighbour);
  });

  it('al borrar el único entreno lo dice y el foco queda en volver', async () => {
    const { user } = renderList({ sessions: [oldest] });
    await user.click(rows()[0]);
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(screen.getByText('No hay entrenos guardados')).toBeTruthy();
    expect(screen.queryByText('Toca uno para verlo, corregirlo o borrarlo.')).toBeNull();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(document.activeElement).toBe(button('Volver a Progreso'));
  });

  it('si no se puede guardar sigue en el editor con lo escrito', async () => {
    const { user, saved } = renderList({ refuse: true });
    await user.click(rows()[0]);
    await user.click(exerciseRow(/^Sentadilla/));
    await changeReps(user, 'Sentadilla', '5');
    expect(screen.getByRole('dialog', { name: 'Sentadilla' })).toBeTruthy();
    expect(reps('Sentadilla').value).toBe('5');
    expect(saved.current).toBe(stored);
  });

  it('si no se puede borrar sigue preguntando y después vuelve a la hoja', async () => {
    const { user, saved } = renderList({ refuse: true });
    await user.click(rows()[0]);
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    await user.click(button('Cancelar'));
    expect(screen.getByRole('dialog', { name: 'Día A' })).toBeTruthy();
    expect(saved.current).toBe(stored);
  });

  it('en inglés y en lb enseña convertido un entreno en kg y guarda en kg solo lo cambiado', async () => {
    const { user, saved } = renderList({ lang: 'en', unit: 'lb' });
    expect(screen.getByRole('heading', { level: 1, name: 'All workouts' })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent))
      .toEqual(['November 2026', 'November 2025']);
    expect(rows()[1].textContent).toBe('Mon, Nov 16 · Deleted day Deleted plan · 1 exercise, 1 set');
    await user.click(rows()[0]);
    expect(kicker()).toBe('Mon, Nov 23 · Full Body');
    expect(exerciseRows().map(row => row.textContent)).toEqual([
      'Sentadilla 137.5 lb × 8 · 8',
      'Prensa 87.5 lb × 10',
      'Press de banca No sets marked',
    ]);
    await user.click(exerciseRows()[0]);
    const field = screen.getByRole<HTMLInputElement>('textbox', { name: 'Sentadilla, set 2, weight in pounds' });
    expect(field.value).toBe('137.5');
    await user.clear(field);
    await user.type(field, '140');
    await user.click(button('Save changes'));
    expect(saved.current[1]).toEqual({
      ...newest,
      exercises: { ...newest.exercises, squat: { 1: done('62,5'), 2: done('63.5029318') } },
    });
    expect(button('Delete the whole workout (2 exercises, 3 sets)')).toBeTruthy();
  });
});
