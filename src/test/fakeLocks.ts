type Request = {
  options: { signal?: AbortSignal; steal?: boolean };
  callback: (lock: { name: string; mode: 'exclusive' }) => Promise<unknown>;
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
};

type Holder = { reject: (reason: unknown) => void };

const abortError = () => new DOMException('The request was aborted.', 'AbortError');

export const createFakeLocks = () => {
  let holder: Holder | null = null;
  const queue: Request[] = [];

  const run = (name: string, request: Request) => {
    const mine: Holder = { reject: request.reject };
    holder = mine;
    Promise.resolve(request.callback({ name, mode: 'exclusive' })).then(
      value => {
        if (holder === mine) holder = null;
        request.resolve(value);
        next(name);
      },
      reason => {
        if (holder === mine) holder = null;
        request.reject(reason);
        next(name);
      },
    );
  };

  const next = (name: string) => {
    if (holder) return;
    const request = queue.shift();
    if (request) run(name, request);
  };

  return {
    request: (
      name: string,
      options: Request['options'],
      callback: Request['callback'],
    ) => new Promise((resolve, reject) => {
      const request: Request = { options, callback, resolve, reject };
      if (options.signal?.aborted) {
        reject(abortError());
        return;
      }
      if (options.steal) {
        const previous = holder;
        holder = null;
        previous?.reject(abortError());
        run(name, request);
        return;
      }
      options.signal?.addEventListener('abort', () => {
        const index = queue.indexOf(request);
        if (index === -1) return;
        queue.splice(index, 1);
        reject(abortError());
      });
      queue.push(request);
      next(name);
    }),
  };
};
