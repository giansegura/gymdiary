import { useLocale } from '../i18n/context.ts';
import { Sheet } from './Sheet.tsx';
import { useTapGuard } from './useTapGuard.ts';

export type ConfirmOptions = {
  title: string;
  text?: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  dismissible?: boolean;
};

type Props = ConfirmOptions & {
  opener?: HTMLElement | null;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmSheet({
  title,
  text,
  confirmLabel,
  cancelLabel,
  danger = false,
  dismissible = true,
  opener,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useLocale();
  const cancel = cancelLabel ?? t.common.cancel;
  const [guarded] = useTapGuard(true);

  return (
    <Sheet
      role="alertdialog"
      labelledBy="confirm-title"
      describedBy={text ? 'confirm-text' : undefined}
      opener={opener}
      guarded={guarded}
      onClose={dismissible ? onCancel : undefined}
    >
      <h2 id="confirm-title" className="sheet-title">{title}</h2>
      {text && <p id="confirm-text" className="sheet-text">{text}</p>}
      <div className="sheet-actions stacked">
        {danger ? (
          <>
            <button className="btn primary" autoFocus onClick={onCancel}>{cancel}</button>
            <button className="btn danger" onClick={onConfirm}>{confirmLabel}</button>
          </>
        ) : (
          <>
            <button className="btn primary" autoFocus onClick={onConfirm}>{confirmLabel}</button>
            <button className="btn" onClick={onCancel}>{cancel}</button>
          </>
        )}
      </div>
    </Sheet>
  );
}
