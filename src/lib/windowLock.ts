export const LOCK_NAME = 'reps-app';
export const CLAIM_WAIT_MS = 1000;

type Holding = { release: () => void };

export const createWindowLock = (win: Window) => {
  let holding: Holding | null = null;

  const manager = () => win.navigator.locks as LockManager | undefined;

  const acquire = (locks: LockManager, options: LockOptions, onLost: () => void, expired: () => boolean) =>
    new Promise<boolean>(resolve => {
      let granted = false;
      let free: () => void = () => {};
      const held = new Promise<void>(done => { free = done; });
      const mine: Holding = { release: () => free() };
      locks.request(LOCK_NAME, options, () => {
        granted = true;
        holding = mine;
        resolve(true);
        return held;
      }).then(
        () => undefined,
        (error: unknown) => {
          if (!granted) {
            if (expired()) {
              resolve(false);
              return;
            }
            console.error(error);
            resolve(true);
            return;
          }
          if (holding !== mine) return;
          holding = null;
          onLost();
        },
      );
    });

  const release = () => {
    const current = holding;
    holding = null;
    current?.release();
  };

  const claim = (onLost: () => void) => {
    const locks = manager();
    if (!locks) return Promise.resolve(true);
    const controller = new AbortController();
    let expired = false;
    const timer = win.setTimeout(() => {
      expired = true;
      controller.abort();
    }, CLAIM_WAIT_MS);
    return acquire(locks, { signal: controller.signal }, onLost, () => expired)
      .finally(() => win.clearTimeout(timer));
  };

  const take = (onLost: () => void) => {
    const locks = manager();
    if (!locks) return Promise.resolve(true);
    return acquire(locks, { steal: true }, onLost, () => false);
  };

  return { claim, take, release };
};

export const windowLock = createWindowLock(window);
