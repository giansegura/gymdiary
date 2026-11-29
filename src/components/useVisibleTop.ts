import { useSyncExternalStore } from 'react';

const EVENTS = ['resize', 'scroll'] as const;

const subscribe = (onChange: () => void) => {
  const viewport = window.visualViewport;
  EVENTS.forEach(event => viewport?.addEventListener(event, onChange));
  return () => EVENTS.forEach(event => viewport?.removeEventListener(event, onChange));
};

const visibleTop = () => Math.round(window.visualViewport?.offsetTop ?? 0);

export const useVisibleTop = () => useSyncExternalStore(subscribe, visibleTop, () => 0);
