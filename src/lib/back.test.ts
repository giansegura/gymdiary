import { describe, expect, it, vi } from 'vitest';
import { createBackStack } from './back.ts';

const fakeWindow = (initial: unknown[] = [null], start = initial.length - 1) => {
  const states = [...initial];
  let index = start;
  const traversals: number[] = [];
  const listeners = new Set<() => void>();
  const tasks: (() => void)[] = [];
  const history = {
    scrollRestoration: 'auto',
    get state() { return states[index]; },
    pushState: vi.fn((state: unknown) => {
      states.splice(index + 1, states.length, state);
      index += 1;
    }),
    back: vi.fn(() => { traversals.push(-1); }),
    forward: vi.fn(() => { traversals.push(1); }),
  };
  const win = {
    history,
    queueMicrotask: (task: () => void) => { tasks.push(task); },
    addEventListener: (_: string, listener: () => void) => { listeners.add(listener); },
    removeEventListener: (_: string, listener: () => void) => { listeners.delete(listener); },
  };
  const tick = () => { while (tasks.length > 0) tasks.shift()!(); };
  const move = (delta: number) => {
    if (index + delta < 0 || index + delta >= states.length) return;
    index += delta;
    listeners.forEach(listener => listener());
  };
  const land = () => {
    for (let delta = traversals.shift(); delta !== undefined; delta = traversals.shift()) {
      move(delta);
      tick();
    }
  };
  const press = (delta: number) => {
    move(delta);
    tick();
  };
  return {
    win: win as unknown as Window,
    history,
    tick,
    land,
    back: () => press(-1),
    forward: () => press(1),
    index: () => index,
    listeners,
  };
};

const GUARD = { guard: 'reps-back' };

const setUp = (initial?: unknown[], start?: number) => {
  const fake = fakeWindow(initial, start);
  const stack = createBackStack(fake.win);
  const stop = stack.start();
  fake.tick();
  const open = (onBack: () => void = () => {}) => {
    const close = stack.add({ current: onBack });
    fake.tick();
    return () => {
      close();
      fake.tick();
    };
  };
  return { ...fake, stack, stop, open };
};

describe('createBackStack', () => {
  it('sin nada abierto no toca el historial y deja de restaurar el scroll', () => {
    const { history } = setUp();
    expect(history.pushState).not.toHaveBeenCalled();
    expect(history.back).not.toHaveBeenCalled();
    expect(history.scrollRestoration).toBe('manual');
  });

  it('tras pararse con algo abierto y volver a arrancar, vuelve a añadir la guarda', () => {
    const { stack, stop, tick, land, history, index } = setUp();
    const remove = stack.add({ current: () => {} });
    tick();
    expect(index()).toBe(1);
    remove();
    stop();
    tick();
    land();
    expect(index()).toBe(0);
    stack.start();
    tick();
    stack.add({ current: () => {} });
    tick();
    expect(history.state).toEqual(GUARD);
    expect(index()).toBe(1);
    expect(history.pushState).toHaveBeenCalledTimes(2);
  });

  it('añade una sola entrada aunque se abran varias cosas', () => {
    const { open, history } = setUp();
    open();
    open();
    expect(history.pushState).toHaveBeenCalledTimes(1);
    expect(history.state).toEqual(GUARD);
  });

  it('Atrás cierra lo último abierto y vuelve a la entrada sin añadir otra', () => {
    const { open, back, land, history, index } = setUp();
    const view = vi.fn();
    const sheet = vi.fn();
    open(view);
    let close = () => {};
    sheet.mockImplementation(() => close());
    close = open(sheet);
    back();
    expect(sheet).toHaveBeenCalledTimes(1);
    expect(view).not.toHaveBeenCalled();
    expect(history.forward).toHaveBeenCalledTimes(1);
    land();
    expect(index()).toBe(1);
    expect(history.pushState).toHaveBeenCalledTimes(1);
    back();
    expect(view).toHaveBeenCalledTimes(1);
    expect(sheet).toHaveBeenCalledTimes(1);
  });

  it('si Atrás cierra lo único abierto se queda en la base', () => {
    const { open, back, history, index } = setUp();
    let close = () => {};
    close = open(() => close());
    back();
    expect(index()).toBe(0);
    expect(history.forward).not.toHaveBeenCalled();
    expect(history.back).not.toHaveBeenCalled();
  });

  it('varios Atrás seguidos sobre algo que no se cierra se quedan dentro', () => {
    const { open, back, land, history, index } = setUp();
    const ask = vi.fn();
    open(ask);
    for (let i = 0; i < 6; i++) {
      back();
      land();
    }
    expect(ask).toHaveBeenCalledTimes(6);
    expect(index()).toBe(1);
    expect(history.pushState).toHaveBeenCalledTimes(1);
  });

  it('al cerrar tocando vuelve a la base sin llamar a nadie', () => {
    const { open, land, history, index } = setUp();
    const view = vi.fn();
    const close = open(view);
    close();
    expect(history.back).toHaveBeenCalledTimes(1);
    land();
    expect(index()).toBe(0);
    expect(view).not.toHaveBeenCalled();
    expect(history.forward).not.toHaveBeenCalled();
  });

  it('cambiar una hoja por otra de una vez no mueve el historial', () => {
    const { stack, tick, history, open } = setUp();
    const close = stack.add({ current: () => {} });
    tick();
    close();
    stack.add({ current: () => {} });
    tick();
    expect(history.back).not.toHaveBeenCalled();
    expect(history.pushState).toHaveBeenCalledTimes(1);
    open();
    expect(history.pushState).toHaveBeenCalledTimes(1);
  });

  it('cerrar y abrir antes de que llegue la vuelta acaba con la entrada puesta', () => {
    const { open, land, history, index } = setUp();
    const close = open();
    close();
    const view = vi.fn();
    open(view);
    expect(history.pushState).toHaveBeenCalledTimes(1);
    land();
    expect(index()).toBe(1);
    expect(history.state).toEqual(GUARD);
    expect(view).not.toHaveBeenCalled();
  });

  it('tras recargar en la entrada extra sin nada abierto vuelve a la base', () => {
    const { history, land, index } = setUp([null, GUARD]);
    expect(history.back).toHaveBeenCalledTimes(1);
    land();
    expect(index()).toBe(0);
  });

  it('tras recargar en la entrada extra con algo abierto no añade otra', () => {
    const { open, history, land } = setUp([null, GUARD]);
    const view = vi.fn();
    open(view);
    land();
    expect(history.pushState).not.toHaveBeenCalled();
    expect(history.state).toEqual(GUARD);
    expect(view).not.toHaveBeenCalled();
  });

  it('Adelante sin nada abierto regresa a la base', () => {
    const { open, back, forward, land, index, history } = setUp();
    let close = () => {};
    close = open(() => close());
    back();
    forward();
    expect(history.back).toHaveBeenCalledTimes(1);
    land();
    expect(index()).toBe(0);
  });

  it('al parar deja de escuchar', () => {
    const { stop, listeners } = setUp();
    stop();
    expect(listeners.size).toBe(0);
  });
});
