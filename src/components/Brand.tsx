import { useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { landingPath } from '../i18n/langs.ts';
import { isStandalone } from '../lib/install.ts';

export const Brand = () => {
  const { lang, t } = useLocale();
  const [installed] = useState(() => isStandalone(window));

  return installed
    ? <p className="brand" translate="no">{t.meta.appTitle}</p>
    : <a className="brand" href={landingPath(lang)} translate="no">{t.meta.appTitle}</a>;
};
