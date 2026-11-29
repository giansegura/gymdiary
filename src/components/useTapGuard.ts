import { useEffect, useState } from 'react';

const DOUBLE_TAP_MS = 500;

export const useTapGuard = (guardedAtStart: boolean) => {
  const [guarded, setGuarded] = useState(guardedAtStart);

  useEffect(() => {
    if (!guarded) return undefined;
    const id = setTimeout(() => setGuarded(false), DOUBLE_TAP_MS);
    return () => clearTimeout(id);
  }, [guarded]);

  return [guarded, () => setGuarded(true)] as const;
};
