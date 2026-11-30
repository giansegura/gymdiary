import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInstallPrompt, isIos, isStandalone, type InstallPromptEvent } from './install.ts';

type Mode = { displayMode?: boolean; iosStandalone?: boolean };

const fakeWindow = ({ displayMode = false, iosStandalone }: Mode = {}) => Object.assign(new EventTarget(), {
  matchMedia: (query: string) => ({ matches: displayMode && query === '(display-mode: standalone)' }),
  navigator: { standalone: iosStandalone },
  setTimeout: (task: () => void, delay: number) => setTimeout(task, delay),
}) as unknown as Window;

const promptEvent = (outcome: 'accepted' | 'dismissed' = 'accepted', prompt = vi.fn(() => Promise.resolve())) => {
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt,
    userChoice: Promise.resolve({ outcome }),
  });
  return { event: event as InstallPromptEvent, prompt };
};

const setUp = (mode?: Mode) => {
  const win = fakeWindow(mode);
  const store = createInstallPrompt(win);
  const listener = vi.fn();
  const unsubscribe = store.subscribe(listener);
  return { win, store, listener, unsubscribe };
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('createInstallPrompt · recoger el aviso', () => {
  it('ve el aviso que ya se guardó antes de que nadie escuchara', () => {
    const win = fakeWindow();
    const store = createInstallPrompt(win);
    expect(store.available()).toBe(false);
    win.repsInstallPrompt = promptEvent().event;
    expect(store.available()).toBe(true);
  });

  it('frena el aviso del navegador, lo guarda y avisa', () => {
    const { win, store, listener } = setUp();
    const { event } = promptEvent();
    win.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(win.repsInstallPrompt).toBe(event);
    expect(store.available()).toBe(true);
    expect(listener).toHaveBeenCalledOnce();
  });

  it.each([
    ['con display-mode standalone', { displayMode: true }],
    ['abierta desde la pantalla de inicio de iOS', { iosStandalone: true }],
  ])('%s no está disponible', (_, mode) => {
    const { win, store } = setUp(mode);
    win.dispatchEvent(promptEvent().event);
    expect(isStandalone(win)).toBe(true);
    expect(store.available()).toBe(false);
  });

  it('al instalarse la app olvida el aviso', () => {
    const { win, store, listener } = setUp();
    win.dispatchEvent(promptEvent().event);
    win.dispatchEvent(new Event('appinstalled'));
    expect(store.available()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('deja de escuchar cuando se va el último', () => {
    const { win, store, unsubscribe } = setUp();
    const other = store.subscribe(vi.fn());
    unsubscribe();
    win.dispatchEvent(promptEvent().event);
    expect(store.available()).toBe(true);
    win.dispatchEvent(new Event('appinstalled'));
    other();
    const { event } = promptEvent();
    win.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(store.available()).toBe(false);
  });
});

describe('createInstallPrompt · pedir la instalación', () => {
  it('abre el diálogo en el mismo toque', () => {
    const { win, store } = setUp();
    const { event, prompt } = promptEvent();
    win.dispatchEvent(event);
    void store.ask();
    expect(prompt).toHaveBeenCalledOnce();
  });

  it('si se acepta olvida el aviso en el momento', async () => {
    const { win, store, listener } = setUp();
    win.dispatchEvent(promptEvent('accepted').event);
    await store.ask();
    expect(store.available()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('si se cancela lo olvida pasado un segundo', async () => {
    const { win, store } = setUp();
    win.dispatchEvent(promptEvent('dismissed').event);
    await store.ask();
    vi.advanceTimersByTime(999);
    expect(store.available()).toBe(true);
    vi.advanceTimersByTime(1);
    expect(store.available()).toBe(false);
  });

  it('si se cancela no olvida el aviso nuevo que llega después', async () => {
    const { win, store } = setUp();
    win.dispatchEvent(promptEvent('dismissed').event);
    await store.ask();
    const newer = promptEvent();
    win.dispatchEvent(newer.event);
    vi.advanceTimersByTime(5000);
    expect(win.repsInstallPrompt).toBe(newer.event);
    await store.ask();
    expect(newer.prompt).toHaveBeenCalledOnce();
  });

  it('si se cancela no vuelve a usar el mismo aviso durante el segundo de espera', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { win, store } = setUp();
    const used = promptEvent('dismissed');
    win.dispatchEvent(used.event);
    await store.ask();
    await expect(store.ask()).resolves.toBeUndefined();
    expect(used.prompt).toHaveBeenCalledOnce();
    expect(error).not.toHaveBeenCalled();
    vi.advanceTimersByTime(999);
    expect(store.available()).toBe(true);
    const newer = promptEvent();
    win.dispatchEvent(newer.event);
    await store.ask();
    expect(newer.prompt).toHaveBeenCalledOnce();
    expect(used.prompt).toHaveBeenCalledOnce();
  });

  it('dos peticiones seguidas abren un solo diálogo y acaban a la vez', async () => {
    const { win, store } = setUp();
    let choose: (choice: { outcome: 'accepted' }) => void = () => {};
    const { event, prompt } = promptEvent();
    Object.assign(event, { userChoice: new Promise(resolve => { choose = resolve; }) });
    win.dispatchEvent(event);
    const done = vi.fn();
    void store.ask().then(done);
    void store.ask().then(done);
    await vi.advanceTimersByTimeAsync(0);
    expect(prompt).toHaveBeenCalledOnce();
    expect(done).not.toHaveBeenCalled();
    choose({ outcome: 'accepted' });
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['rechaza', () => Promise.reject(new Error('NotAllowedError'))],
    ['lanza un error', () => { throw new Error('InvalidStateError'); }],
  ])('si el navegador %s no falla, olvida el aviso y admite el siguiente', async (_, fail) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { win, store } = setUp();
    win.dispatchEvent(promptEvent('accepted', vi.fn(fail)).event);
    await expect(store.ask()).resolves.toBeUndefined();
    expect(error).toHaveBeenCalledOnce();
    expect(store.available()).toBe(false);
    const newer = promptEvent();
    win.dispatchEvent(newer.event);
    await store.ask();
    expect(newer.prompt).toHaveBeenCalledOnce();
  });

  it('sin aviso no hace nada', async () => {
    const { store } = setUp();
    await expect(store.ask()).resolves.toBeUndefined();
  });
});

describe('isIos', () => {
  const nav = (userAgent: string, platform: string, maxTouchPoints: number) =>
    ({ userAgent, platform, maxTouchPoints }) as Navigator;

  it.each([
    ['un iPhone', nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1', 'iPhone', 5), true],
    ['Chrome en un iPhone', nav('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) CriOS/140.0 Mobile/15E148', 'iPhone', 5), true],
    ['un iPod', nav('Mozilla/5.0 (iPod touch; CPU iPhone OS 15_0 like Mac OS X)', 'iPod', 5), true],
    ['un iPad antiguo', nav('Mozilla/5.0 (iPad; CPU OS 15_0 like Mac OS X)', 'iPad', 5), true],
    ['un iPad que se presenta como Mac', nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15', 'MacIntel', 5), true],
    ['un Mac', nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/140.0 Safari/537.36', 'MacIntel', 0), false],
    ['un Android', nav('Mozilla/5.0 (Linux; Android 14; Pixel 7) Chrome/140.0 Mobile Safari/537.36', 'Linux armv81', 5), false],
    ['un Windows táctil', nav('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/140.0 Safari/537.36', 'Win32', 10), false],
  ])('en %s', (_, navigator, expected) => {
    expect(isIos(navigator)).toBe(expected);
  });
});
