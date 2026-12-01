import { useEffect, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { buildMoveLink, type MoveLink } from '../lib/move.ts';
import type { PlansState, Session } from '../lib/types.ts';
import { Icon } from './Icon.tsx';

type Props = { plans: PlansState; sessions: Session[]; onExport: () => void };

export const MoveNotice = ({ plans, sessions, onExport }: Props) => {
  const { lang, unit, t } = useLocale();
  const [link, setLink] = useState<MoveLink | null>(null);

  useEffect(() => {
    let stale = false;
    void buildMoveLink({ lang, plans, sessions, unit }).then((next) => {
      if (!stale) setLink(next);
    });
    return () => { stale = true; };
  }, [lang, plans, sessions, unit]);

  if (link?.kind === 'file') {
    return (
      <section className="move too-big">
        <p className="move-title">{t.move.title}</p>
        <p className="move-text">{t.move.tooBig}</p>
        <div className="move-actions">
          <button className="btn small" onClick={onExport}>{t.plans.exportBackup}</button>
          <a className="btn small" href={link.href}>{t.move.open}</a>
        </div>
      </section>
    );
  }

  return (
    <a className="move" href={link?.href}>
      <span className="move-main">
        <span className="move-title">{t.move.title}</span>
        <span className="move-text">{link?.kind === 'plain' ? t.move.textEmpty : t.move.text}</span>
      </span>
      <Icon name="right" size={18} />
    </a>
  );
};
