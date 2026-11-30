import { act, createEvent, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ComponentProps } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { messages } from '../i18n/messages.ts';
import type { Lang } from '../i18n/langs.ts';
import type { Exercise, Plan, Session } from '../lib/types.ts';
import type { Unit } from '../lib/units.ts';
import { SessionEditor } from './SessionEditor.tsx';

const squat: Exercise = { id: 'squat', name: 'Sentadilla', sets: 3, reps: '8' };

const plan: Plan = {
  id: 'p1',
  name: 'Full Body',
  days: [{ id: 'd1', label: 'Día A', color: '#22c55e', exercises: [squat] }],
};

const session: Session = {
  planId: 'p1',
  dayId: 'd1',
  date: new Date(2026, 10, 23, 18).toISOString(),
  exercises: {
    squat: {
      1: { weight: '62,5', reps: '8', done: true },
      2: { weight: '62.5', reps: '8', done: true },
      3: { weight: '60', reps: '8', done: false },
    },
    bench: { 1: { weight: '40', reps: '10', done: true } },
  },
  notes: {},
  unit: 'kg',
};

type Options = Partial<ComponentProps<typeof SessionEditor>> & { lang?: Lang; unit?: Unit };

const renderEditor = ({ lang = 'es', unit = 'kg', ...props }: Options = {}) => {
  const handlers = {
    onSave: vi.fn<(next: Session) => Promise<boolean>>().mockResolvedValue(true),
    onDelete: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
    onClose: vi.fn(),
  };
  const view = render(
    <LocaleContext.Provider value={{ lang, unit, t: messages[lang] }}>
      <SessionEditor
        plan={plan}
        session={session}
        exercise={squat}
        color="#eab308"
        now={new Date(2026, 10, 26, 12)}
        {...handlers}
        {...props}
      />
    </LocaleContext.Provider>,
  );
  return { ...view, ...handlers, user: userEvent.setup() };
};

const input = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name });
const weight = (n: number) => input(`Sentadilla, serie ${n}, peso en kilos`);
const reps = (n: number) =>
  screen.getByRole<HTMLInputElement>('spinbutton', { name: new RegExp(`^Sentadilla, serie ${n}, repeticiones`) });
const check = (n: number) => screen.getByRole('button', { name: `Marcar serie ${n} de Sentadilla` });
const button = (name: string | RegExp) => screen.getByRole('button', { name });

describe('SessionEditor', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('enseña el día, el ejercicio y todas las series con las hechas marcadas', () => {
    renderEditor();
    const dialog = screen.getByRole('dialog', { name: 'Sentadilla' });
    expect(dialog.querySelector('.kicker')!.textContent).toBe('lun 23 nov · Día A');
    expect(screen.getByText('Para quitar una serie, desmárcala.')).toBeTruthy();
    expect([1, 2, 3].map(n => weight(n).value)).toEqual(['62,5', '62,5', '60']);
    expect([1, 2, 3].map(n => check(n).getAttribute('aria-pressed'))).toEqual(['true', 'true', 'false']);
    expect(button('Borrar todo el entreno (2 ejercicios, 3 series)')).toBeTruthy();
    expect(document.activeElement).toBe(button('Cerrar'));
    expect(dialog.querySelector<HTMLElement>('.edit-sets')!.style.getPropertyValue('--accent')).toBe('#22c55e');
  });

  it('con claves dañadas junto a una serie enseña solo la serie', async () => {
    const set = { weight: '60', reps: '8', done: true };
    const damaged: Session = { ...session, exercises: { squat: { 1: set, ...({ a: set, '01': set }) } } };
    const { user, onSave } = renderEditor({ session: damaged });
    expect(document.querySelectorAll('.set-row')).toHaveLength(1);
    await user.click(check(1));
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat).toEqual({ 1: { weight: '', reps: '', done: false }, a: set, '01': set });
  });

  it('de un día borrado lo dice y usa el color de la pantalla', () => {
    renderEditor({ plan: { ...plan, days: [] } });
    const dialog = screen.getByRole('dialog');
    expect(dialog.querySelector('.kicker')!.textContent).toBe('lun 23 nov · Día eliminado');
    expect(dialog.querySelector<HTMLElement>('.edit-sets')!.style.getPropertyValue('--accent')).toBe('#eab308');
  });

  it('de otro año enseña el año, también al preguntar si se borra', async () => {
    const { user } = renderEditor({ session: { ...session, date: new Date(2025, 10, 17, 18).toISOString() } });
    expect(screen.getByRole('dialog').querySelector('.kicker')!.textContent).toBe('lun 17 nov 2025 · Día A');
    await user.click(button(/^Borrar todo el entreno/));
    expect(screen.getByRole('alertdialog').textContent).toContain('Se borrará el entreno del lun 17 nov 2025 (Día A)');
  });

  it.each([
    ['es', 'Sin nombre', 'Borrar todo el entreno', 'Se borrará el entreno del lun 23 nov (Sin nombre)'],
    ['en', 'Untitled', 'Delete the whole workout', 'The workout from Mon, Nov 23 (Untitled) will be deleted'],
  ] as const)('en %s un día sin nombre se llama «%s», también al preguntar si se borra', async (lang, unnamed, link, question) => {
    const { user } = renderEditor({ lang, plan: { ...plan, days: [{ ...plan.days[0], label: '' }] } });
    const when = lang === 'es' ? 'lun 23 nov' : 'Mon, Nov 23';
    expect(screen.getByRole('dialog').querySelector('.kicker')!.textContent).toBe(`${when} · ${unnamed}`);
    await user.click(button(new RegExp(`^${link}`)));
    expect(screen.getByRole('alertdialog').textContent).toContain(question);
  });

  describe('de un entreno sin ninguna serie marcada', () => {
    const unmarked: Session = {
      ...session,
      exercises: {
        squat: { 1: { weight: '62,5', reps: '8', done: false }, 2: { weight: '60', reps: '8', done: false } },
        bench: { 1: { weight: '40', reps: '10', done: false } },
      },
    };

    it.each([
      ['las repeticiones', () => reps(1), '9', { weight: '62,5', reps: '9', done: false }],
      ['el peso', () => weight(1), '65', { weight: '65', reps: '8', done: false }],
    ])('corregir %s se guarda sin preguntar si se borra y sin cambiar nada más', async (_, field, typed, corrected) => {
      const { user, onSave, onDelete, onClose } = renderEditor({ session: unmarked });
      await user.clear(field());
      await user.type(field(), typed);
      await user.click(button('Guardar cambios'));
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(onSave).toHaveBeenCalledTimes(1);
      expect(JSON.stringify(onSave.mock.calls[0][0])).toBe(JSON.stringify({
        ...unmarked,
        exercises: { ...unmarked.exercises, squat: { ...unmarked.exercises.squat, 1: corrected } },
      }));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onDelete).not.toHaveBeenCalled();
    });

    it('marcar una serie y desmarcarla antes de guardar no escribe ni pregunta', async () => {
      const { user, onSave, onClose } = renderEditor({ session: unmarked });
      await user.click(check(1));
      await user.click(check(1));
      await user.click(button('Guardar cambios'));
      expect(screen.queryByRole('alertdialog')).toBeNull();
      expect(onSave).not.toHaveBeenCalled();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('si no se puede guardar sigue abierto con lo escrito', async () => {
      const onSave = vi.fn().mockResolvedValue(false);
      const { user, onClose } = renderEditor({ session: unmarked, onSave });
      await user.clear(reps(1));
      await user.type(reps(1), '9');
      await user.click(button('Guardar cambios'));
      expect(reps(1).value).toBe('9');
      expect(onClose).not.toHaveBeenCalled();
    });

    it('borrar todo el entreno sigue preguntando', async () => {
      const { user, onDelete } = renderEditor({ session: unmarked });
      await user.click(button('Borrar todo el entreno (0 ejercicios, 0 series)'));
      await user.click(button('Borrar entreno'));
      expect(onDelete).toHaveBeenCalledTimes(1);
    });
  });

  it('guarda solo lo cambiado y se cierra', async () => {
    const { user, onSave, onClose } = renderEditor();
    await user.clear(weight(2));
    await user.type(weight(2), '65');
    await user.click(button('Guardar cambios'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onSave.mock.calls[0][0].exercises).toEqual({
      ...session.exercises,
      squat: { ...session.exercises.squat, 2: { weight: '65', reps: '8', done: true } },
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('sin cambios se cierra sin guardar', async () => {
    const { user, onSave, onClose } = renderEditor();
    await user.click(button('Guardar cambios'));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each(['62.5', '62,5', '62,50'])('volver a escribir el mismo número como %s no es un cambio', async (typed) => {
    const { user, onSave } = renderEditor();
    await user.clear(weight(1));
    await user.type(weight(1), typed);
    await user.click(button('Guardar cambios'));
    expect(onSave).not.toHaveBeenCalled();
  });

  it.each(['64,5', '64.5'])('un peso escrito como %s se guarda con punto', async (typed) => {
    const { user, onSave } = renderEditor();
    await user.clear(weight(2));
    await user.type(weight(2), typed);
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[2].weight).toBe('64.5');
  });

  const message = () => within(screen.getByRole('dialog')).getByRole('status').textContent;
  const NOT_WEIGHT = 'Ese peso no es un número';

  const pasteInto = async (user: ReturnType<typeof userEvent.setup>, field: HTMLInputElement, text: string) => {
    await user.click(field);
    await user.paste(text);
  };

  it.each(['1.000,5', '12 kg', 'abc', '62,,5', ',', '-'])('con %s en una serie marcada lo dice y no guarda nada', async (typed) => {
    const { user, onSave, onClose } = renderEditor();
    expect(message()).toBe('');
    await pasteInto(user, weight(2), typed);
    expect(message()).toBe(NOT_WEIGHT);
    await user.click(button('Guardar cambios'));
    expect(weight(2).value).toBe(typed);
    expect(weight(2).getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(weight(2));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard('65');
    expect([weight(2).getAttribute('aria-invalid'), message()]).toEqual(['false', '']);
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[2].weight).toBe('65');
  });

  const description = (field: HTMLElement) => {
    const id = field.getAttribute('aria-describedby');
    return id === null ? null : document.getElementById(id)?.textContent;
  };

  it('el campo que impide guardar queda descrito por el aviso mientras se ve', async () => {
    const { user } = renderEditor();
    expect([1, 2, 3].map(n => description(weight(n)))).toEqual([null, null, null]);
    await pasteInto(user, weight(3), '70,,5');
    expect(description(weight(3))).toBeNull();
    await pasteInto(user, weight(2), '12 kg');
    expect([1, 2, 3].map(n => description(weight(n)))).toEqual([null, NOT_WEIGHT, null]);
    await user.click(check(3));
    expect([1, 2, 3].map(n => description(weight(n)))).toEqual([null, NOT_WEIGHT, NOT_WEIGHT]);
    await user.click(check(2));
    expect([1, 2, 3].map(n => description(weight(n)))).toEqual([null, null, NOT_WEIGHT]);
    await user.click(weight(3));
    await user.keyboard('65');
    expect([1, 2, 3].map(n => description(weight(n)))).toEqual([null, null, null]);
  });

  it('desmarcar esa serie deja guardar, y solo ella se vacía', async () => {
    const { user, onSave } = renderEditor();
    await pasteInto(user, weight(2), '12 kg');
    await user.click(check(2));
    expect(message()).toBe('');
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat).toEqual({
      ...session.exercises.squat,
      2: { weight: '', reps: '', done: false },
    });
  });

  it('una serie sin marcar con un texto así conserva su peso guardado', async () => {
    const { user, onSave } = renderEditor();
    await typeOver(user, weight(3), '70,,5');
    expect(message()).toBe('');
    await user.clear(reps(1));
    await user.type(reps(1), '5');
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[3]).toEqual(session.exercises.squat[3]);
  });

  it('una serie guardada sin peso queda idéntica', async () => {
    const bare = { squat: { 1: { weight: '60', reps: '8', done: true }, 2: { reps: '8', done: false } } };
    const { user, onSave } = renderEditor({ session: { ...session, exercises: bare } });
    await typeOver(user, weight(2), '70,,5');
    await user.clear(reps(1));
    await user.type(reps(1), '5');
    await user.click(button('Guardar cambios'));
    expect(JSON.stringify(onSave.mock.calls[0][0].exercises.squat[2])).toBe(JSON.stringify(bare.squat[2]));
  });

  it('«Borrar todo el entreno» y «Cancelar» conservan el texto y el bloqueo', async () => {
    const { user, onSave } = renderEditor();
    await typeOver(user, weight(2), '62,,5');
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Cancelar'));
    expect(weight(2).value).toBe('62,,5');
    expect(message()).toBe(NOT_WEIGHT);
    await user.click(button('Guardar cambios'));
    expect(onSave).not.toHaveBeenCalled();
    await user.click(check(2));
    await user.click(check(2));
    await user.click(button('Guardar cambios'));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('el peso corporal quita el texto', async () => {
    const { user, onSave } = renderEditor({ exercise: { ...squat, allowBW: true } });
    await typeOver(user, weight(2), '62,,5');
    await user.click(button('PC: usar peso corporal en la serie 2 de Sentadilla'));
    expect(message()).toBe('');
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[2].weight).toBe('PC');
  });

  it.each(['1e21', 'Infinity', '12 kg'])('un peso guardado como %s que nadie toca no impide guardar', async (stored) => {
    const odd = { squat: { 1: { weight: stored, reps: '8', done: true }, 2: { weight: '60', reps: '8', done: true } } };
    const { user, onSave } = renderEditor({ session: { ...session, exercises: odd } });
    expect(weight(1).getAttribute('aria-invalid')).toBe('false');
    expect(message()).toBe('');
    await user.clear(reps(2));
    await user.type(reps(2), '5');
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[1]).toEqual(odd.squat[1]);
  });

  it('un peso pegado con espacios alrededor se entiende', async () => {
    const { user, onSave } = renderEditor();
    await pasteInto(user, weight(2), ' 64,5 ');
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[2].weight).toBe('64.5');
  });

  it('con un texto así se puede cerrar sin guardar y borrar el entreno', async () => {
    const { user, onSave, onDelete, onClose } = renderEditor();
    await typeOver(user, weight(2), 'x');
    await user.click(button('Cerrar'));
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  const typeOver = async (user: ReturnType<typeof userEvent.setup>, field: HTMLInputElement, text: string) => {
    await user.click(field);
    await user.keyboard(text);
  };

  it.each([
    ['el botón ✕', (user: ReturnType<typeof userEvent.setup>) => user.click(button('Cerrar'))],
    ['Escape', (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
    ['tocar fuera', (user: ReturnType<typeof userEvent.setup>) => user.click(screen.getByRole('dialog').parentElement!)],
  ])('con %s se cierra sin guardar', async (_, close) => {
    const { user, onSave, onDelete, onClose } = renderEditor();
    await user.clear(reps(1));
    await user.type(reps(1), '3');
    await close(user);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it('borrar pregunta primero y cancelar vuelve a las series con lo escrito', async () => {
    const { user, onDelete, onClose } = renderEditor();
    await user.clear(reps(1));
    await user.type(reps(1), '3');
    await user.click(check(2));
    await user.click(button(/^Borrar todo el entreno/));
    expect(screen.queryByRole('dialog')).toBeNull();
    const confirm = screen.getByRole('alertdialog', { name: '¿Borrar todo el entreno?' });
    expect(confirm.textContent).toContain(
      'Se borrará el entreno del lun 23 nov (Día A), con 2 ejercicios y 3 series. No se puede deshacer.',
    );
    expect(document.activeElement).toBe(button('Cancelar'));
    await user.click(button('Cancelar'));
    expect(reps(1).value).toBe('3');
    expect(check(2).getAttribute('aria-pressed')).toBe('false');
    expect(onDelete).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('al volver de la pregunta no admite toques durante medio segundo y no pierde el foco', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderEditor();
    const dialog = () => screen.getByRole('dialog');
    const pressed = () => {
      const event = createEvent.mouseDown(dialog());
      fireEvent(dialog(), event);
      return event.defaultPrevented;
    };
    const wait = (ms: number) => {
      void act(() => vi.advanceTimersByTime(ms));
    };
    expect(dialog().classList.contains('guarded')).toBe(false);
    for (let i = 0; i < 2; i++) {
      fireEvent.click(button(/^Borrar todo el entreno/));
      fireEvent.click(button('Cancelar'));
      expect(dialog().classList.contains('guarded')).toBe(true);
      expect(pressed()).toBe(true);
      wait(499);
      expect(dialog().classList.contains('guarded')).toBe(true);
      wait(1);
      expect(dialog().classList.contains('guarded')).toBe(false);
      expect(pressed()).toBe(false);
    }
  });

  it('al volver de la pregunta, pulsar fuera durante medio segundo no cierra ni pierde lo escrito', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { onClose, onSave } = renderEditor();
    const backdrop = () => screen.getByRole('dialog').parentElement!;
    const press = () => {
      const event = createEvent.mouseDown(backdrop());
      fireEvent(backdrop(), event);
      fireEvent.click(backdrop());
      return event.defaultPrevented;
    };
    fireEvent.input(reps(1), { target: { value: '3' } });
    fireEvent.click(button(/^Borrar todo el entreno/));
    fireEvent.click(button('Cancelar'));
    void act(() => vi.advanceTimersByTime(499));
    expect(press()).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
    expect(reps(1).value).toBe('3');
    void act(() => vi.advanceTimersByTime(1));
    expect(press()).toBe(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('Escape justo al volver de la pregunta cierra', async () => {
    const { user, onClose } = renderEditor();
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Cancelar'));
    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Escape en la confirmación vuelve a las series sin cerrar', async () => {
    const { user, onClose } = renderEditor();
    await user.click(button(/^Borrar todo el entreno/));
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Sentadilla' })).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('al confirmar borra y se cierra', async () => {
    const { user, onDelete, onSave, onClose } = renderEditor();
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('si no se puede borrar sigue abierta', async () => {
    const { user, onClose } = renderEditor({ onDelete: vi.fn().mockResolvedValue(false) });
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Borrar entreno'));
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('si no se puede guardar sigue abierta con lo escrito', async () => {
    const onSave = vi.fn().mockResolvedValue(false);
    const { user, onClose } = renderEditor({ onSave });
    await user.clear(reps(1));
    await user.type(reps(1), '3');
    await user.click(button('Guardar cambios'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(reps(1).value).toBe('3');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('desmarcar una serie la guarda vacía', async () => {
    const { user, onSave } = renderEditor();
    await user.click(check(1));
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[1]).toEqual({ weight: '', reps: '', done: false });
  });

  it('si no queda ninguna serie hecha en el entreno, guardar pregunta si se borra', async () => {
    const only = { ...session, exercises: { squat: session.exercises.squat } };
    const { user, onSave, onDelete } = renderEditor({ session: only });
    await user.click(check(1));
    await user.click(check(2));
    await user.click(button('Guardar cambios'));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog').textContent).toContain('con 1 ejercicio y 2 series');
    expect(onDelete).not.toHaveBeenCalled();
    await user.click(button('Cancelar'));
    expect(check(1).getAttribute('aria-pressed')).toBe('false');
  });

  it('si quedan series de otro ejercicio, quitar todas las de este se guarda', async () => {
    const { user, onSave } = renderEditor();
    await user.click(check(1));
    await user.click(check(2));
    await user.click(button('Guardar cambios'));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('solo ofrece el peso corporal si el ejercicio lo admite', () => {
    renderEditor();
    expect(screen.queryByRole('button', { name: /usar peso corporal/ })).toBeNull();
  });

  it('con peso corporal admitido lo ofrece en todas las series', async () => {
    const { user, onSave } = renderEditor({ exercise: { ...squat, allowBW: true } });
    expect(screen.getAllByRole('button', { name: /usar peso corporal/ })).toHaveLength(3);
    await user.click(button('PC: usar peso corporal en la serie 1 de Sentadilla'));
    expect(button('PC: usar peso corporal en la serie 1 de Sentadilla').getAttribute('aria-pressed')).toBe('true');
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[1].weight).toBe('PC');
  });

  it('quitar el peso corporal deja el peso vacío aunque se borre lo que se escriba', async () => {
    const bodyWeight = { ...session, exercises: { squat: { 1: { weight: 'PC', reps: '8', done: true } } } };
    const { user, onSave } = renderEditor({ session: bodyWeight, exercise: { ...squat, allowBW: true }, unit: 'lb', lang: 'en' });
    await user.click(button('BW: use body weight for set 1 of Sentadilla'));
    const field = input('Sentadilla, set 1, weight in pounds');
    await user.type(field, '5');
    await user.clear(field);
    await user.click(button('Save changes'));
    expect(onSave.mock.calls[0][0].exercises.squat[1].weight).toBe('');
  });

  it('un peso guardado con espacios se enseña sin ellos y no se reescribe', async () => {
    const spaced = { squat: { 1: { weight: ' 62.5 ', reps: '8', done: true } } };
    const { user, onSave, onClose } = renderEditor({ session: { ...session, exercises: spaced } });
    expect(weight(1).value).toBe('62,5');
    await user.click(button('Guardar cambios'));
    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('con un peso guardado como número abre y no lo reescribe', async () => {
    const numeric = { squat: { 1: { weight: 62.5, reps: 8, done: true } } } as unknown as Session['exercises'];
    const { user, onSave } = renderEditor({ session: { ...session, exercises: numeric } });
    expect(weight(1).value).toBe('62,5');
    await user.clear(reps(1));
    await user.type(reps(1), '5');
    await user.click(button('Guardar cambios'));
    expect(onSave.mock.calls[0][0].exercises.squat[1]).toEqual({ weight: 62.5, reps: '5', done: true });
  });

  it('al quitar y poner el peso corporal el foco se queda en la serie', async () => {
    const bodyWeight = { ...session, exercises: { squat: { 1: { weight: 'PC', reps: '8', done: true } } } };
    const { user } = renderEditor({ session: bodyWeight, exercise: { ...squat, allowBW: true } });
    const toggle = () => button('PC: usar peso corporal en la serie 1 de Sentadilla');
    toggle().focus();
    await user.keyboard('{Enter}');
    expect(weight(1).value).toBe('');
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(document.activeElement).toBe(toggle());
    await user.keyboard('{Enter}');
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(toggle());
  });

  it('una serie guardada con peso corporal se puede volver a poner aunque el plan ya no lo admita', async () => {
    const mixed = {
      ...session,
      exercises: { squat: { 1: { weight: 'PC', reps: '8', done: true }, 2: { weight: '60', reps: '8', done: true } } },
    };
    const { user, onSave } = renderEditor({ session: mixed });
    expect(screen.getAllByRole('button', { name: /usar peso corporal/ })).toHaveLength(1);
    await user.click(button('PC: usar peso corporal en la serie 1 de Sentadilla'));
    expect(document.activeElement).toBe(button('PC: usar peso corporal en la serie 1 de Sentadilla'));
    await user.click(button('PC: usar peso corporal en la serie 1 de Sentadilla'));
    await user.click(button('Guardar cambios'));
    expect(onSave).not.toHaveBeenCalled();
  });

  it.each([
    ['admite peso corporal', { ...squat, allowBW: true }, true],
    ['no lo admite', squat, false],
  ])('si el ejercicio %s la columna del peso se ajusta', (_, exercise, wider) => {
    renderEditor({ exercise });
    expect(document.querySelector('.edit-sets')!.classList.contains('with-bw')).toBe(wider);
  });

  it('al cerrar devuelve el foco a la fila', async () => {
    const Harness = () => {
      const [opener, setOpener] = useState<HTMLElement | null>(null);
      return (
        <>
          <button onClick={(e) => setOpener(e.currentTarget)}>fila</button>
          {opener && (
            <SessionEditor
              plan={plan}
              session={session}
              exercise={squat}
              color="#22c55e"
              opener={opener}
              onSave={vi.fn()}
              onDelete={vi.fn()}
              onClose={() => setOpener(null)}
            />
          )}
        </>
      );
    };
    render(<Harness />);
    const user = userEvent.setup();
    await user.click(button('fila'));
    await user.click(button(/^Borrar todo el entreno/));
    await user.click(button('Cancelar'));
    await user.click(button('Cerrar'));
    expect(document.activeElement).toBe(button('fila'));
  });
});

describe('SessionEditor · en inglés y en libras', () => {
  const pounds: Session = {
    ...session,
    unit: 'lb',
    exercises: { squat: { 1: { weight: '137.7889138655485', reps: '8', done: true }, 2: { weight: '140', reps: '8', done: true } } },
  };
  const field = (n: number) => input(`Sentadilla, set ${n}, weight in pounds`);

  it('enseña los textos en inglés y los pesos en lb', () => {
    renderEditor({ lang: 'en', unit: 'lb', session: pounds });
    expect(screen.getByRole('dialog').querySelector('.kicker')!.textContent).toBe('Mon, Nov 23 · Día A');
    expect(screen.getByText('To remove a set, unmark it.')).toBeTruthy();
    expect([field(1).value, field(2).value]).toEqual(['137.5', '140']);
    expect(button('Delete the whole workout (1 exercise, 2 sets)')).toBeTruthy();
    expect(button('Save changes')).toBeTruthy();
  });

  it('volver a escribir lo que se ve no toca lo guardado', async () => {
    const { user, onSave } = renderEditor({ lang: 'en', unit: 'lb', session: pounds });
    await user.clear(field(1));
    await user.type(field(1), '137.5');
    await user.click(button('Save changes'));
    expect(onSave).not.toHaveBeenCalled();
  });

  it('un peso nuevo se guarda en lb', async () => {
    const { user, onSave } = renderEditor({ lang: 'en', unit: 'lb', session: pounds });
    await user.clear(field(2));
    await user.type(field(2), '145');
    await user.click(button('Save changes'));
    expect(onSave.mock.calls[0][0].exercises.squat).toEqual({
      1: pounds.exercises.squat[1],
      2: { weight: '145', reps: '8', done: true },
    });
  });

  it('en un entreno en kg, un peso escrito en lb se guarda en kg', async () => {
    const { user, onSave } = renderEditor({ lang: 'en', unit: 'lb' });
    await user.clear(field(2));
    await user.type(field(2), '145');
    await user.click(button('Save changes'));
    const next = onSave.mock.calls[0][0];
    expect(next.unit).toBe('kg');
    expect(next.exercises.squat[2].weight).toBe('65.77089365');
    expect(next.exercises.squat[1]).toEqual(session.exercises.squat[1]);
  });

  it('la confirmación está en inglés', async () => {
    const { user } = renderEditor({ lang: 'en', unit: 'lb', session: pounds });
    await user.click(button(/^Delete the whole workout/));
    expect(screen.getByRole('alertdialog', { name: 'Delete the whole workout?' }).textContent).toContain(
      "The workout from Mon, Nov 23 (Día A) will be deleted, with 1 exercise and 2 sets. This can't be undone.",
    );
    expect(button('Delete workout')).toBeTruthy();
  });
});
