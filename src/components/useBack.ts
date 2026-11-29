import { useEffect, useRef } from 'react';
import { backStack } from '../lib/back.ts';

export const useBack = (onBack: (() => void) | null | undefined) => {
  const entry = useRef(() => {});
  const active = !!onBack;

  useEffect(() => {
    if (onBack) entry.current = onBack;
  });

  useEffect(() => (active ? backStack.add(entry) : undefined), [active]);
};
