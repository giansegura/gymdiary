import { Fragment } from 'react';
import { formatSets } from '../lib/format.ts';
import type { SetEntry } from '../lib/types.ts';

type Props = { sets: SetEntry[] };

export function SetsText({ sets }: Props) {
  const chunks = formatSets(sets).split(' · ');
  return chunks.map((chunk, i) => (
    <Fragment key={i}>
      {i > 0 && ' '}
      <span className="nowrap">{chunk}{i < chunks.length - 1 && ' ·'}</span>
    </Fragment>
  ));
}
