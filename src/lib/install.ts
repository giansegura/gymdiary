export type InstallPromptEvent = Event & {
  prompt: () => Promise<unknown>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export const DISMISSED_GRACE_MS = 1000;

export const isStandalone = (win: Window) =>
  win.matchMedia('(display-mode: standalone)').matches || win.navigator.standalone === true;

export const isIos = (nav: Navigator) =>
  /iPhone|iPad|iPod/.test(nav.userAgent) || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);

export const createInstallPrompt = (win: Window) => {
  const listeners = new Set<() => void>();
  let asking: Promise<void> | null = null;
  let used: InstallPromptEvent | null = null;

  const notify = () => listeners.forEach(listener => listener());

  const onPrompt = (event: InstallPromptEvent) => {
    event.preventDefault();
    win.repsInstallPrompt = event;
    notify();
  };

  const onInstalled = () => {
    win.repsInstallPrompt = undefined;
    notify();
  };

  const forget = (event: InstallPromptEvent) => {
    if (win.repsInstallPrompt !== event) return;
    win.repsInstallPrompt = undefined;
    notify();
  };

  const show = async (event: InstallPromptEvent) => {
    try {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === 'accepted') forget(event);
      else win.setTimeout(() => forget(event), DISMISSED_GRACE_MS);
    } catch (e) {
      console.error(e);
      forget(event);
    }
  };

  return {
    subscribe: (listener: () => void) => {
      if (listeners.size === 0) {
        win.addEventListener('beforeinstallprompt', onPrompt);
        win.addEventListener('appinstalled', onInstalled);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0) return;
        win.removeEventListener('beforeinstallprompt', onPrompt);
        win.removeEventListener('appinstalled', onInstalled);
      };
    },
    available: () => !!win.repsInstallPrompt && !isStandalone(win),
    ask: () => {
      const event = win.repsInstallPrompt;
      if (!asking && event && event !== used) {
        used = event;
        asking = show(event).finally(() => { asking = null; });
      }
      return asking ?? Promise.resolve();
    },
  };
};

export const installPrompt = createInstallPrompt(window);
