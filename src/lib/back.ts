export type BackEntry = { current: () => void };

const GUARD = 'reps-back';

export const createBackStack = (win: Window) => {
  const entries: BackEntry[] = [];
  let moving = false;
  let cameBack = false;
  let queued = false;

  const atGuard = () => (win.history.state as { guard?: string } | null)?.guard === GUARD;

  const settle = () => {
    queued = false;
    if (moving) return;
    const open = entries.length > 0;
    const returning = cameBack;
    cameBack = false;
    if (open && !atGuard()) {
      if (returning) {
        moving = true;
        win.history.forward();
      } else {
        win.history.pushState({ guard: GUARD }, '');
      }
    } else if (!open && atGuard()) {
      moving = true;
      win.history.back();
    }
  };

  const schedule = () => {
    if (queued) return;
    queued = true;
    win.queueMicrotask(settle);
  };

  const onPopState = () => {
    const ours = moving;
    moving = false;
    if (!atGuard()) {
      cameBack = true;
      if (!ours) entries.at(-1)?.current();
    }
    schedule();
  };

  return {
    start: () => {
      moving = false;
      cameBack = false;
      win.history.scrollRestoration = 'manual';
      win.addEventListener('popstate', onPopState);
      schedule();
      return () => win.removeEventListener('popstate', onPopState);
    },
    add: (entry: BackEntry) => {
      entries.push(entry);
      schedule();
      return () => {
        entries.splice(entries.indexOf(entry), 1);
        schedule();
      };
    },
  };
};

export const backStack = createBackStack(window);
