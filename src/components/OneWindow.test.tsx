import { act, render, screen } from '@testing-library/react';
import { useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { en } from '../i18n/en.ts';
import { saveWIP } from '../lib/storage.ts';
import { windowLock } from '../lib/windowLock.ts';
import { createFakeLocks } from '../test/fakeLocks.ts';
import { OneWindow } from './OneWindow.tsx';

const mounts = vi.fn();
const unmounts = vi.fn();

const Child = () => {
  useEffect(() => {
    mounts();
    return () => { unmounts(); };
  }, []);
  return <p>contenido</p>;
};

const setLocks = (locks: unknown) => {
  Object.defineProperty(navigator, 'locks', { value: locks, configurable: true });
};

const otherDocument = (locks: ReturnType<typeof createFakeLocks>) => {
  let lost = false;
  const claimed = new Promise<void>(granted => {
    locks.request('reps-app', {}, () => {
      granted();
      return new Promise(() => {});
    }).catch(() => { lost = true; });
  });
  return { claimed, lost: () => lost };
};

const transition = (type: string, persisted: boolean) => Object.assign(new Event(type), { persisted });

const settle = () => act(async () => {
  await vi.advanceTimersByTimeAsync(1100);
});

beforeEach(() => {
  vi.useFakeTimers();
  mounts.mockClear();
  unmounts.mockClear();
});

afterEach(() => {
  windowLock.release();
  Reflect.deleteProperty(navigator, 'locks');
  vi.useRealTimers();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('OneWindow', () => {
  it('pinta el hijo al conseguir la vez y no antes', async () => {
    setLocks(createFakeLocks());
    const { container } = render(<OneWindow><Child /></OneWindow>);
    expect(screen.queryByText('contenido')).toBeNull();
    expect(container.querySelector('main.app')).not.toBeNull();
    await settle();
    expect(screen.getByText('contenido')).toBeTruthy();
    expect(mounts).toHaveBeenCalledTimes(1);
  });

  it('con otra ventana dueña muestra la espera y no escribe nada', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    await otherDocument(locks).claimed;
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    expect(screen.getByRole('heading', { name: 'gymdiary está abierta en otra ventana' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Usar aquí' })).toBeTruthy();
    expect(screen.queryByText('contenido')).toBeNull();
    saveWIP('p1', 'd1', {});
    expect(localStorage.length).toBe(0);
  });

  it('Usar aquí pinta el hijo y la otra ventana pierde la vez', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    const other = otherDocument(locks);
    await other.claimed;
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    await act(async () => { screen.getByRole('button', { name: 'Usar aquí' }).click(); });
    expect(screen.getByText('contenido')).toBeTruthy();
    expect(other.lost()).toBe(true);
    saveWIP('p1', 'd1', {});
    expect(localStorage.getItem('reps-wip')).not.toBeNull();
  });

  it('al perder la vez el hijo se desmonta y ya no se escribe', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    expect(screen.getByText('contenido')).toBeTruthy();
    await act(async () => {
      locks.request('reps-app', { steal: true }, () => new Promise(() => {})).catch(() => {});
    });
    expect(screen.queryByText('contenido')).toBeNull();
    expect(unmounts).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'gymdiary está abierta en otra ventana' })).toBeTruthy();
    saveWIP('p1', 'd1', {});
    expect(localStorage.length).toBe(0);
  });

  it.each([['reps-plans'], ['reps-wip'], [null]])('un StorageEvent de %s lleva a la espera', async key => {
    setLocks(createFakeLocks());
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key, storageArea: localStorage })); });
    expect(screen.queryByText('contenido')).toBeNull();
    expect(screen.getByRole('button', { name: 'Usar aquí' })).toBeTruthy();
  });

  it('un StorageEvent de reps-lang o de sessionStorage no la para', async () => {
    setLocks(createFakeLocks());
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: 'reps-lang', storageArea: localStorage }));
      window.dispatchEvent(new StorageEvent('storage', { key: 'reps-plans', storageArea: sessionStorage }));
    });
    expect(screen.getByText('contenido')).toBeTruthy();
  });

  it('con la espera mostrada, un StorageEvent no cambia nada', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    await otherDocument(locks).claimed;
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    act(() => { window.dispatchEvent(new StorageEvent('storage', { key: 'reps-plans', storageArea: localStorage })); });
    expect(screen.getByRole('button', { name: 'Usar aquí' })).toBeTruthy();
  });

  it('al volver de la caché de páginas recarga', async () => {
    setLocks(createFakeLocks());
    const reload = vi.fn();
    vi.stubGlobal('location', { ...window.location, reload });
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    act(() => { window.dispatchEvent(transition('pageshow', false)); });
    expect(reload).not.toHaveBeenCalled();
    act(() => { window.dispatchEvent(transition('pageshow', true)); });
    expect(reload).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('al entrar en la caché de páginas suelta la vez', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    act(() => { window.dispatchEvent(transition('pagehide', true)); });
    const next = otherDocument(locks);
    await next.claimed;
    expect(next.lost()).toBe(false);
  });

  it('si pedir la vez falla, pinta el hijo y escribe', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    setLocks({ request: () => { throw new Error('SecurityError'); } });
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    expect(screen.getByText('contenido')).toBeTruthy();
    expect(error).toHaveBeenCalledTimes(1);
    saveWIP('p1', 'd1', {});
    expect(localStorage.getItem('reps-wip')).not.toBeNull();
  });

  it('tras Usar aquí el foco queda en la zona principal', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    await otherDocument(locks).claimed;
    render(<OneWindow><main className="app">contenido</main></OneWindow>);
    await settle();
    expect(screen.getByRole('button', { name: 'Usar aquí' })).toBeTruthy();
    await act(async () => { screen.getByRole('button', { name: 'Usar aquí' }).click(); });
    expect(document.activeElement).toBe(screen.getByRole('main'));
  });

  it('sin navigator.locks pinta el hijo', async () => {
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    expect(screen.getByText('contenido')).toBeTruthy();
  });

  it('dos clics seguidos en Usar aquí hacen una sola toma', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    await otherDocument(locks).claimed;
    render(<OneWindow><Child /></OneWindow>);
    await settle();
    const request = vi.spyOn(locks, 'request');
    const button = screen.getByRole('button', { name: 'Usar aquí' });
    await act(async () => {
      button.click();
      button.click();
    });
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('en inglés salen los textos en inglés', async () => {
    const locks = createFakeLocks();
    setLocks(locks);
    await otherDocument(locks).claimed;
    render(
      <LocaleContext.Provider value={{ lang: 'en', unit: 'kg', t: en }}>
        <OneWindow><Child /></OneWindow>
      </LocaleContext.Provider>,
    );
    await settle();
    expect(screen.getByRole('heading', { name: 'gymdiary is open in another window' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Use here' })).toBeTruthy();
  });
});
