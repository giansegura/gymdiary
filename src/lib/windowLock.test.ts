import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLAIM_WAIT_MS, LOCK_NAME, createWindowLock } from './windowLock.ts';
import { createFakeLocks } from '../test/fakeLocks.ts';

const windowOn = (locks?: unknown) => ({
  navigator: { locks },
  setTimeout: (task: () => void, delay: number) => setTimeout(task, delay),
  clearTimeout: (id: number) => clearTimeout(id),
}) as unknown as Window;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('createWindowLock', () => {
  it('sin navigator.locks, claim y take dan la vez', async () => {
    const lock = createWindowLock(windowOn());
    await expect(lock.claim(() => {})).resolves.toBe(true);
    await expect(lock.take(() => {})).resolves.toBe(true);
  });

  it('la primera ventana consigue la vez', async () => {
    const lock = createWindowLock(windowOn(createFakeLocks()));
    await expect(lock.claim(() => {})).resolves.toBe(true);
  });

  it('usa un nombre de bloqueo fijo', () => {
    expect(LOCK_NAME).toBe('reps-app');
  });

  it('la segunda ventana da false justo al pasar CLAIM_WAIT_MS, no antes', async () => {
    const locks = createFakeLocks();
    await createWindowLock(windowOn(locks)).claim(() => {});
    const result = vi.fn();
    createWindowLock(windowOn(locks)).claim(() => {}).then(result, console.error);
    await vi.advanceTimersByTimeAsync(CLAIM_WAIT_MS - 1);
    expect(result).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toHaveBeenCalledWith(false);
  });

  it('si la primera suelta durante la espera, la segunda consigue la vez', async () => {
    const locks = createFakeLocks();
    const first = createWindowLock(windowOn(locks));
    await first.claim(() => {});
    const result = vi.fn();
    createWindowLock(windowOn(locks)).claim(() => {}).then(result, console.error);
    await vi.advanceTimersByTimeAsync(CLAIM_WAIT_MS - 1);
    first.release();
    await vi.advanceTimersByTimeAsync(1);
    expect(result).toHaveBeenCalledWith(true);
  });

  it('take en la segunda avisa una sola vez a la primera', async () => {
    const locks = createFakeLocks();
    const first = createWindowLock(windowOn(locks));
    const lost = vi.fn();
    await first.claim(lost);
    const second = createWindowLock(windowOn(locks));
    await expect(second.take(() => {})).resolves.toBe(true);
    await vi.advanceTimersByTimeAsync(CLAIM_WAIT_MS * 2);
    expect(lost).toHaveBeenCalledTimes(1);
  });

  it('la ventana que roba no pierde la vez por haberla robado', async () => {
    const locks = createFakeLocks();
    const first = createWindowLock(windowOn(locks));
    await first.claim(() => {});
    const lost = vi.fn();
    const second = createWindowLock(windowOn(locks));
    await second.take(lost);
    await vi.advanceTimersByTimeAsync(CLAIM_WAIT_MS * 2);
    expect(lost).not.toHaveBeenCalled();
  });

  it('release no avisa de que se ha perdido la vez', async () => {
    const locks = createFakeLocks();
    const first = createWindowLock(windowOn(locks));
    const lost = vi.fn();
    await first.claim(lost);
    first.release();
    await vi.advanceTimersByTimeAsync(CLAIM_WAIT_MS * 2);
    expect(lost).not.toHaveBeenCalled();
  });

  it('tras un release otra ventana puede reclamar sin esperar', async () => {
    const locks = createFakeLocks();
    const first = createWindowLock(windowOn(locks));
    await first.claim(() => {});
    first.release();
    await expect(createWindowLock(windowOn(locks)).claim(() => {})).resolves.toBe(true);
  });

  it('un error que no es la espera da la vez y se anota', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const locks = { request: () => Promise.reject(new Error('SecurityError')) };
    await expect(createWindowLock(windowOn(locks)).claim(() => {})).resolves.toBe(true);
    expect(error).toHaveBeenCalledTimes(1);
  });
});
