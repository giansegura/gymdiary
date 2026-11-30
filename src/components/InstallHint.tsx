import { useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { isIos, isStandalone } from '../lib/install.ts';
import { dismissInstallHint, isInstallHintDismissed } from '../lib/storage.ts';

export const InstallHint = () => {
  const { t } = useLocale();
  const [visible, setVisible] = useState(() => isIos(navigator) && !isStandalone(window) && !isInstallHintDismissed());

  if (!visible) return null;

  const dismiss = () => {
    dismissInstallHint();
    setVisible(false);
  };

  return (
    <aside className="install-hint">
      <p className="install-hint-text">{t.installHint.text}</p>
      <p className="install-hint-how">{t.installHint.how}</p>
      <button className="btn small" onClick={dismiss}>{t.installHint.dismiss}</button>
    </aside>
  );
};
