import { useEffect, type RefObject } from 'react';
import { useBack } from './useBack.ts';

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

const inOpenModal = (el: Element | null) => !!el?.closest('[aria-modal="true"]');

export const useModal = (
  dialogRef: RefObject<HTMLElement | null>,
  onClose?: () => void,
  opener?: HTMLElement | null,
) => {
  useBack(onClose);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const dialog = dialogRef.current!;
      const focusable = [...dialog.querySelectorAll<HTMLButtonElement>(FOCUSABLE)].filter(el => !el.disabled);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable.at(-1)!;
      const outside = !dialog.contains(document.activeElement);
      if (e.shiftKey && (outside || document.activeElement === first)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (outside || document.activeElement === last)) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dialogRef, onClose]);

  useEffect(() => () => {
    if (!inOpenModal(document.activeElement)) opener?.focus();
  }, [opener]);
};
