import { useLocale } from '../i18n/context.ts';
import { useTapGuard } from './useTapGuard.ts';

type Props = { onInstall: () => void; onLater: () => void };

export const InstallOffer = ({ onInstall, onLater }: Props) => {
  const { t } = useLocale();
  const [guarded] = useTapGuard(true);

  return (
    <aside className={`offer${guarded ? ' guarded' : ''}`} aria-labelledby="offer-title">
      <h2 id="offer-title" className="offer-title">{t.install.title}</h2>
      <p className="offer-text">{t.install.text}</p>
      <button className="btn primary" onClick={onInstall}>{t.install.action}</button>
      <button className="btn quiet" onClick={onLater}>{t.install.later}</button>
    </aside>
  );
};
