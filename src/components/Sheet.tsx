import { useRef, type ReactNode } from 'react';
import { useModal } from './useModal.ts';

type Props = {
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  role?: 'dialog' | 'alertdialog';
  opener?: HTMLElement | null;
  onClose: () => void;
  children: ReactNode;
};

export function Sheet({ label, labelledBy, describedBy, role = 'dialog', opener, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModal(dialogRef, onClose, opener);

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        ref={dialogRef}
        className="sheet"
        role={role}
        aria-modal="true"
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onClick={(e) => e.stopPropagation()}
      >
        <span className="sheet-handle" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
