import { useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { toFieldWeight, toStoredWeight } from '../lib/units.ts';

type Props = {
  name: string;
  set: number;
  weight: string | undefined;
  onChange: (value: string) => void;
};

export const WeightInput = ({ name, set, weight, onChange }: Props) => {
  const { t, unit } = useLocale();
  const [draft, setDraft] = useState<string | null>(null);

  const onInput = (value: string) => {
    setDraft(value);
    onChange(toStoredWeight(value, unit));
  };

  return (
    <input
      className="set-input"
      type="number"
      inputMode="decimal"
      autoComplete="off"
      aria-label={t.setTable.weight(name, set, unit)}
      placeholder="—"
      value={draft ?? toFieldWeight(weight, unit)}
      onInput={(e) => onInput(e.currentTarget.value)}
      onChange={() => {}}
      onBlur={() => setDraft(null)}
    />
  );
};
