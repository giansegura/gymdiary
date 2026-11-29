import { useRef, type ReactNode } from 'react';
import { useModal } from './useModal.ts';

type Props = {
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  role?: 'dialog' | 'alertdialog';
  opener?: HTMLElement | null;
  guarded?: boolean;
  onClose?: () => void;
  children: ReactNode;
};

export function Sheet({ label, labelledBy, describedBy, role = 'dialog', opener, guarded = false, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useModal(dialogRef, onClose, opener);

  return (
    <div
      className="sheet-backdrop"
      onClick={guarded ? undefined : onClose}
      onMouseDown={guarded ? (e) => e.preventDefault() : undefined}
    >
      <div
        ref={dialogRef}
        className={`sheet${guarded ? ' guarded' : ''}`}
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
