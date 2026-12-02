import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Progress } from './Progress.tsx';

const plan = {
  id: 'p1',
  name: 'Full Body',
  days: [
    { id: 'd0', label: 'Día vacío', color: '#000000', exercises: [] },
    {
      id: 'd1',
      label: 'Día 1',
      color: '#22c55e',
      exercises: [
        { id: 'e1', name: 'Sentadilla', sets: 3, reps: '8' },
        { id: 'e2', name: 'Press banca', sets: 3, reps: '8' },
      ],
    },
  ],
};

const session = (exId: string, weight: string) => ({
  planId: 'p1',
  dayId: 'd1',
  date: new Date().toISOString(),
  exercises: { [exId]: { 1: { weight, reps: '10', done: true } } },
  notes: {},
});

const renderProgress = (props = {}) => render(
  <Progress
    plan={plan}
    plans={[plan]}
    sessions={[session('e1', '60'), session('e2', '40')]}
    period="week"
    metric="volume"
    onPeriodChange={vi.fn()}
    onMetricChange={vi.fn()}
    onCorrect={vi.fn()}
    onDelete={vi.fn()}
    {...props}
  />,
);

beforeEach(() => {
  localStorage.clear();
});

const exerciseSelect = () => screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ejercicio' });

describe('Progress', () => {
  it('empieza en el primer día con ejercicios', () => {
    renderProgress();
    expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ejercicio' }).value).toBe('d1:e1');
    expect(screen.getByText('Día 1', { selector: 'p' })).toBeTruthy();
    expect(screen.getByText('600 kg')).toBeTruthy();
  });

  it('el desplegable cambia de ejercicio', async () => {
    const user = userEvent.setup();
    renderProgress();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Ejercicio' }), 'd1:e2');
    expect(screen.getByText('400 kg')).toBeTruthy();
  });

  it('abre en el ejercicio que se miró por última vez', () => {
    localStorage.setItem('reps-progress-exercise', 'd1:e2');
    renderProgress();
    expect(exerciseSelect().value).toBe('d1:e2');
    expect(screen.getByText('400 kg')).toBeTruthy();
  });

  it('si el ejercicio guardado ya no está en el plan abre en el primero', () => {
    localStorage.setItem('reps-progress-exercise', 'd1:borrado');
    renderProgress();
    expect(exerciseSelect().value).toBe('d1:e1');
  });

  it('elegir otro ejercicio lo guarda', async () => {
    const user = userEvent.setup();
    renderProgress();
    expect(localStorage.getItem('reps-progress-exercise')).toBeNull();
    await user.selectOptions(exerciseSelect(), 'd1:e2');
    expect(localStorage.getItem('reps-progress-exercise')).toBe('d1:e2');
  });

  it('al montar de nuevo la pantalla conserva la elección', async () => {
    const user = userEvent.setup();
    const { unmount } = renderProgress();
    await user.selectOptions(exerciseSelect(), 'd1:e2');
    unmount();
    renderProgress();
    expect(exerciseSelect().value).toBe('d1:e2');
  });

  it('abrir la pantalla no escribe nada', () => {
    renderProgress();
    expect(localStorage.getItem('reps-progress-exercise')).toBeNull();
  });

  it('tocar una sesión abre sus series y guardar avisa con el entreno y el cambio', async () => {
    const user = userEvent.setup();
    const sessions = [session('e1', '60')];
    const onCorrect = vi.fn().mockResolvedValue(true);
    renderProgress({ sessions, onCorrect });
    await user.click(screen.getByRole('button', { name: /60 kg × 10/ }));
    const dialog = screen.getByRole('dialog', { name: 'Sentadilla' });
    const reps = within(dialog).getByRole('spinbutton', { name: /repeticiones/ });
    await user.clear(reps);
    await user.type(reps, '9');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));
    expect(onCorrect).toHaveBeenCalledWith(sessions[0], {
      ...sessions[0],
      exercises: { e1: { 1: { weight: '60', reps: '9', done: true } } },
    });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('borrar avisa con el entreno tocado', async () => {
    const user = userEvent.setup();
    const sessions = [session('e1', '60')];
    const onDelete = vi.fn().mockResolvedValue(true);
    renderProgress({ sessions, onDelete });
    await user.click(screen.getByRole('button', { name: /60 kg × 10/ }));
    await user.click(screen.getByRole('button', { name: /^Borrar todo el entreno/ }));
    await user.click(screen.getByRole('button', { name: 'Borrar entreno' }));
    expect(onDelete).toHaveBeenCalledWith(sessions[0]);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  describe('con un ejercicio del mismo nombre en otro plan', () => {
    const other = {
      id: 'p2',
      name: 'Torso',
      days: [{ id: 'x', label: 'Torso A', color: '#f97316', exercises: [{ id: 'x1', name: ' sentadilla', sets: 3, reps: '5' }] }],
    };
    const elsewhere = { ...session('x1', '80'), planId: 'p2', dayId: 'x' };

    it('la fila abre sus propias series y guarda solo ese entreno', async () => {
      const user = userEvent.setup();
      const onCorrect = vi.fn().mockResolvedValue(true);
      renderProgress({ plans: [plan, other], sessions: [elsewhere, session('e2', '40')], onCorrect });
      await user.click(screen.getByRole('button', { name: /80 kg × 10/ }));
      const dialog = screen.getByRole('dialog', { name: ' sentadilla'.trim() });
      expect(dialog.querySelector('.kicker')!.textContent).toContain('Torso A');
      const reps = within(dialog).getByRole('spinbutton', { name: /repeticiones, objetivo 5/ });
      await user.clear(reps);
      await user.type(reps, '9');
      await user.click(within(dialog).getByRole('button', { name: 'Guardar cambios' }));
      expect(onCorrect).toHaveBeenCalledTimes(1);
      expect(onCorrect).toHaveBeenCalledWith(elsewhere, {
        ...elsewhere,
        exercises: { x1: { 1: { weight: '80', reps: '9', done: true } } },
      });
    });

    it('un registro dañado del mismo nombre en otro plan no rompe la pantalla', () => {
      const broken = { ...elsewhere, exercises: { x1: null } } as unknown as typeof elsewhere;
      renderProgress({ plans: [plan, other], sessions: [broken, session('e2', '40')] });
      expect(screen.getByRole('heading', { level: 1, name: 'Progreso' })).toBeTruthy();
      expect(screen.getByText('Aún no hay entrenos guardados de este ejercicio')).toBeTruthy();
    });

    it('de un plan borrado abre las series con el nombre del ejercicio elegido', async () => {
      const user = userEvent.setup();
      const onDelete = vi.fn().mockResolvedValue(true);
      const gone = { ...session('gone', '75'), planId: 'p9', dayId: 'z', names: { gone: 'Sentadilla' } };
      renderProgress({ sessions: [gone], onDelete });
      await user.click(screen.getByRole('button', { name: /75 kg × 10/ }));
      const dialog = screen.getByRole('dialog', { name: 'Sentadilla' });
      expect(dialog.querySelector('.kicker')!.textContent).toContain('Día eliminado');
      expect(within(dialog).getByRole<HTMLInputElement>('textbox', { name: /peso en kilos/ }).value).toBe('75');
      await user.click(screen.getByRole('button', { name: /^Borrar todo el entreno/ }));
      await user.click(screen.getByRole('button', { name: 'Borrar entreno' }));
      expect(onDelete).toHaveBeenCalledWith(gone);
    });
  });

  describe('todos los entrenos', () => {
    const open = () => screen.getByRole('button', { name: 'Todos los entrenos (2)' });
    const back = () => screen.getByRole('button', { name: 'Volver a Progreso' });

    it('el botón abre la lista y al volver sigue el ejercicio elegido, con el foco en el botón', async () => {
      const user = userEvent.setup();
      renderProgress();
      await user.selectOptions(screen.getByRole('combobox', { name: 'Ejercicio' }), 'd1:e2');
      expect(document.activeElement).not.toBe(open());
      await user.click(open());
      expect(screen.getByRole('heading', { level: 1, name: 'Todos los entrenos' })).toBeTruthy();
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(document.activeElement).toBe(back());
      await user.click(back());
      expect(screen.getByRole<HTMLSelectElement>('combobox', { name: 'Ejercicio' }).value).toBe('d1:e2');
      expect(screen.getByText('400 kg')).toBeTruthy();
      expect(document.activeElement).toBe(open());
    });

    it('con el plan sin ejercicios también está y abre la lista', async () => {
      const user = userEvent.setup();
      renderProgress({ plan: { ...plan, days: [] } });
      expect(screen.getByText('Este plan aún no tiene ejercicios')).toBeTruthy();
      await user.click(open());
      expect(document.querySelectorAll('button.workout-row')).toHaveLength(2);
      await user.click(back());
      expect(document.activeElement).toBe(open());
    });

    it('cuenta todos los entrenos guardados, de cualquier plan', () => {
      const elsewhere = { ...session('gone', '75'), planId: 'p9' };
      renderProgress({ sessions: [session('e1', '60'), session('e2', '40'), elsewhere] });
      expect(screen.getByRole('button', { name: 'Todos los entrenos (3)' })).toBeTruthy();
    });

    it('si al volver ya no queda ninguno, el foco va al desplegable', async () => {
      const user = userEvent.setup();
      const view = renderProgress();
      await user.click(open());
      view.rerender(
        <Progress
          plan={plan}
          plans={[plan]}
          sessions={[]}
          period="week"
          metric="volume"
          onPeriodChange={vi.fn()}
          onMetricChange={vi.fn()}
          onCorrect={vi.fn()}
          onDelete={vi.fn()}
        />,
      );
      await user.click(back());
      expect(screen.queryByRole('button', { name: /^Todos los entrenos/ })).toBeNull();
      expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'Ejercicio' }));
    });

    it.each([
      ['con ejercicios en el plan', plan],
      ['con el plan sin ejercicios', { ...plan, days: [] }],
    ])('sin entrenos guardados no hay botón, %s', (_, shown) => {
      renderProgress({ plan: shown, sessions: [] });
      expect(screen.queryByRole('button', { name: /^Todos los entrenos/ })).toBeNull();
    });
  });

  it('sin ejercicios en el plan lo dice en vez de romperse', () => {
    renderProgress({ plan: { ...plan, days: [plan.days[0]] } });
    expect(screen.getByText('Este plan aún no tiene ejercicios')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: 'Progreso' })).toBeTruthy();
    expect(screen.queryByRole('combobox')).toBeNull();
  });
});
