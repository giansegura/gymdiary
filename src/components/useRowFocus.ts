import { useEffect, useRef, type RefObject } from 'react';

const rowsIn = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>('button.recent-row')];

export const useRowFocus = (
  open: boolean,
  listRef: RefObject<HTMLElement | null>,
  fallbackRef: RefObject<HTMLElement | null>,
) => {
  const openedRow = useRef<number | null>(null);

  useEffect(() => {
    const index = openedRow.current;
    if (open || index === null) return;
    openedRow.current = null;
    if (document.activeElement !== document.body) return;
    const rows = rowsIn(listRef.current!);
    (rows[Math.min(index, rows.length - 1)] ?? fallbackRef.current)?.focus();
  }, [open, listRef, fallbackRef]);

  return (row: HTMLElement) => {
    openedRow.current = rowsIn(listRef.current!).indexOf(row);
  };
};
