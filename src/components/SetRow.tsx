import { useRef, type MouseEvent, type Ref } from 'react';
import { flushSync } from 'react-dom';
import type { Field } from '../lib/logSet.ts';
import type { SetEntry } from '../lib/types.ts';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { ignoreHeldEnter } from './ignoreHeldEnter.ts';
import { WeightInput } from './WeightInput.tsx';

type Props = {
  name: string;
  target: string;
  n: number;
  set: SetEntry;
  active?: boolean;
  rowRef?: Ref<HTMLDivElement>;
  offerBodyWeight?: boolean;
  missing?: Field[];
  unreadable?: string;
  describedBy?: string;
  onMissing?: () => void;
  onSaveField: (field: Field, value: string) => void;
  onUnreadable: (text: string, before: string | undefined) => void;
  onLeaveWeight?: () => void;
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
  offerBodyWeight = false,
  missing = [],
  unreadable,
  describedBy,
  onMissing,
  onSaveField,
  onUnreadable,
  onLeaveWeight,
  onTogglePC,
  onToggleDone,
}: Props) => {
  const { t } = useLocale();
  const isBW = set.weight === 'PC' && unreadable === undefined;
  const weightRef = useRef<HTMLInputElement>(null);
  const repsRef = useRef<HTMLInputElement>(null);

  const check = (e: MouseEvent<HTMLButtonElement>) => {
    if (set.done || missing.length === 0) {
      onToggleDone();
      return;
    }
    const row = e.currentTarget.parentElement!;
    (missing[0] === 'weight' ? weightRef : repsRef).current?.focus();
    flushSync(() => onMissing?.());
    row.scrollIntoView?.({ block: 'nearest' });
  };

  return (
    <div ref={rowRef} className={`set-row${set.done ? ' done' : ''}${active ? ' active' : ''}${missing.length > 0 ? ' blank' : ''}`}>
      <span className="set-num">{n}</span>
      <div className="set-cell">
        {!isBW && (
          <WeightInput
            ref={weightRef}
            name={name}
            set={n}
            weight={set.weight}
            marked={!!set.done}
            unreadable={unreadable}
            describedBy={describedBy}
            onChange={(value) => onSaveField('weight', value)}
            onUnreadable={onUnreadable}
            onLeave={onLeaveWeight}
          />
        )}
        {(isBW || offerBodyWeight) && (
          <button
            className={isBW ? 'set-input pc' : 'pc-btn'}
            aria-label={t.setTable.useBodyWeight(n, name)}
            aria-pressed={isBW}
            onClick={onTogglePC}
          >{t.common.bodyWeight}</button>
        )}
      </div>
      <input
        ref={repsRef}
        className="set-input"
        type="number"
        inputMode="numeric"
        autoComplete="off"
        aria-label={t.setTable.repsLabel(name, n, target)}
        placeholder="—"
        value={set.reps || ''}
        onInput={(e) => onSaveField('reps', e.currentTarget.value)}
        onChange={() => {}}
        onFocus={(e) => e.currentTarget.select()}
        onClick={(e) => e.currentTarget.select()}
      />
      <button
        className="set-check"
        aria-label={t.setTable.mark(name, n)}
        aria-pressed={!!set.done}
        aria-current={active ? 'step' : undefined}
        onClick={check}
        onKeyDown={ignoreHeldEnter}
      >
        <Icon name="check" size={26} strokeWidth={3} />
      </button>
    </div>
  );
};
