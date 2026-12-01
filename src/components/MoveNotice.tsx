import { useEffect, useMemo, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { newAppUrl } from '../lib/addresses.ts';
import { buildMoveLink, type MoveLink } from '../lib/move.ts';
import type { PlansState, Session } from '../lib/types.ts';
import { Icon } from './Icon.tsx';

type Props = { plans: PlansState; sessions: Session[]; onExport: () => void };

export const MoveNotice = ({ plans, sessions, onExport }: Props) => {
  const { lang, unit, t } = useLocale();
  const inputs = useMemo(() => ({ lang, plans, sessions, unit }), [lang, plans, sessions, unit]);
  const [built, setBuilt] = useState<{ from: typeof inputs; link: MoveLink } | null>(null);

  useEffect(() => {
    let stale = false;
    void buildMoveLink(inputs).then((link) => {
      if (!stale) setBuilt({ from: inputs, link });
    });
    return () => { stale = true; };
  }, [inputs]);

  const kind = built?.link.kind;

  if (kind === 'file') {
    return (
      <section className="move too-big">
        <p className="move-title">{t.move.title}</p>
        <p className="move-text">{t.move.tooBig}</p>
        <div className="move-actions">
          <button className="btn small" onClick={onExport}>{t.plans.exportBackup}</button>
          <a className="btn small" href={newAppUrl(lang)}>{t.move.open}</a>
        </div>
      </section>
    );
  }

  return (
    <a className="move" href={built?.from === inputs ? built.link.href : undefined}>
      <span className="move-main">
        <span className="move-title">{t.move.title}</span>
        <span className="move-text">{kind === 'plain' ? t.move.textEmpty : t.move.text}</span>
      </span>
      <Icon name="right" size={18} />
    </a>
  );
};
