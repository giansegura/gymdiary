import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmSheet } from './ConfirmSheet.tsx';

const renderConfirm = (danger: boolean) => {
  const onConfirm = vi.fn();
  const onCancel = vi.fn();
  const view = render(
    <ConfirmSheet title="¿Seguro?" confirmLabel="Borrar" danger={danger} onConfirm={onConfirm} onCancel={onCancel} />,
  );
  return { ...view, onConfirm, onCancel };
};

const guarded = () => screen.getByRole('alertdialog').classList.contains('guarded');

const pressed = () => {
  const event = createEvent.mouseDown(screen.getByRole('alertdialog'));
  fireEvent(screen.getByRole('alertdialog'), event);
  return event.defaultPrevented;
};

const wait = (ms: number) => {
  void act(() => vi.advanceTimersByTime(ms));
};

describe('ConfirmSheet', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([true, false])('recién abierta no admite toques en ningún botón durante medio segundo (danger: %s)', (danger) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderConfirm(danger);
    expect(guarded()).toBe(true);
    wait(499);
    expect(guarded()).toBe(true);
    wait(1);
    expect(guarded()).toBe(false);
  });

  it('mientras no admite toques, pulsar no mueve el foco', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderConfirm(true);
    expect(pressed()).toBe(true);
    wait(500);
    expect(pressed()).toBe(false);
  });

  it('mientras no admite toques, pulsar fuera no la cierra ni mueve el foco', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { onConfirm, onCancel } = renderConfirm(true);
    const backdrop = screen.getByRole('alertdialog').parentElement!;
    const press = () => {
      const event = createEvent.mouseDown(backdrop);
      fireEvent(backdrop, event);
      fireEvent.click(backdrop);
      return event.defaultPrevented;
    };
    expect(press()).toBe(true);
    wait(499);
    expect(press()).toBe(true);
    expect(onCancel).not.toHaveBeenCalled();
    wait(1);
    expect(press()).toBe(false);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('Escape la cierra desde el primer momento', async () => {
    const { onCancel } = renderConfirm(true);
    await userEvent.setup().keyboard('{Escape}');
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('el teclado funciona desde el primer momento', async () => {
    const user = userEvent.setup();
    const { onConfirm, onCancel } = renderConfirm(true);
    await user.keyboard('{Enter}');
    expect(onCancel).toHaveBeenCalledTimes(1);
    await user.tab();
    await user.keyboard('{Enter}');
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
});
