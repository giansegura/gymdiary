import { Fragment } from 'react';
import { useLocale } from '../i18n/context.ts';
import { formatSets } from '../lib/format.ts';
import type { SetEntry } from '../lib/types.ts';

type Props = { sets: SetEntry[] };

export function SetsText({ sets }: Props) {
  const locale = useLocale();
  const chunks = formatSets(sets, locale).split(' · ');
  return chunks.map((chunk, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="nowrap">{chunk}{i < chunks.length - 1 && ' ·'}</span>
    </Fragment>
  ));
}
