import type { Ref } from 'react';
import type { SetEntry } from '../lib/types.ts';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { WeightInput } from './WeightInput.tsx';

type Props = {
  name: string;
  target: string;
  n: number;
  set: SetEntry;
  active?: boolean;
  rowRef?: Ref<HTMLDivElement>;
  offerBodyWeight: boolean;
  onSaveField: (field: 'weight' | 'reps', value: string) => void;
  onTogglePC: () => void;
  onToggleDone: () => void;
};

export const SetRow = ({
  name,
  target,
  n,
  set,
  active = false,
  rowRef,
  offerBodyWeight,
  onSaveField,
  onTogglePC,
  onToggleDone,
}: Props) => {
  const { t } = useLocale();
  const isBW = set.weight === 'PC';

  return (
    <div ref={rowRef} className={`set-row${set.done ? ' done' : ''}${active ? ' active' : ''}`}>
      <span className="set-num">{n}</span>
      <div className="set-cell">
        {!isBW && <WeightInput name={name} set={n} weight={set.weight} onChange={(value) => onSaveField('weight', value)} />}
        {(isBW || offerBodyWeight) && (
          <button
            className={isBW ? 'set-input pc' : 'pc-btn'}
            aria-label={t.setTable.useBodyWeight(n)}
            aria-pressed={isBW}
            onClick={onTogglePC}
          >{t.common.bodyWeight}</button>
        )}
      </div>
      <input
        className="set-input"
        type="number"
        inputMode="numeric"
        autoComplete="off"
        aria-label={t.setTable.repsLabel(name, n, target)}
        placeholder="—"
        value={set.reps || ''}
        onInput={(e) => onSaveField('reps', e.currentTarget.value)}
        onChange={() => {}}
      />
      <button
        className="set-check"
        aria-label={t.setTable.mark(name, n)}
        aria-pressed={!!set.done}
        aria-current={active ? 'step' : undefined}
        onClick={onToggleDone}
      >
        <Icon name="check" size={26} strokeWidth={3} />
      </button>
    </div>
  );
};
