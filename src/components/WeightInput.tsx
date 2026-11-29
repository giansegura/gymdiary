import { useState, type Ref } from 'react';
import { useLocale } from '../i18n/context.ts';
import { parseWeight, sameShownWeight, toFieldWeight, toStoredWeight } from '../lib/units.ts';

const READABLE = /^(?:-?(?:\d+[.,]?\d*|[.,]\d+))?$/;

const isReadable = (text: string) => READABLE.test(text.trim());

const numberText = (text: string) => {
  if (isReadable(text)) return text.trim();
  const value = parseWeight(text);
  return Number.isNaN(value) ? '' : String(value);
};

type Draft = { text: string; before: string | undefined; marked: boolean };

type Props = {
  ref?: Ref<HTMLInputElement>;
  name: string;
  set: number;
  weight: string | undefined;
  marked: boolean;
  unreadable?: string;
  describedBy?: string;
  onChange: (value: string) => void;
  onUnreadable: (text: string, before: string | undefined) => void;
  onLeave?: () => void;
};

export const WeightInput = ({ ref, name, set, weight, marked, unreadable, describedBy, onChange, onUnreadable, onLeave }: Props) => {
  const { t, lang, unit } = useLocale();
  const [draft, setDraft] = useState<Draft | null>(null);

  if (draft && draft.marked !== marked) setDraft({ ...draft, before: weight, marked });

  const stillTyped = (text: string) => {
    const typed = toStoredWeight(text, unit);
    return typed === (weight ?? '') || sameShownWeight(typed, weight, unit);
  };

  const shown = () => {
    const text = numberText(toFieldWeight(weight, unit));
    return lang === 'es' ? text.replace('.', ',') : text;
  };

  const typing = draft && stillTyped(draft.text) ? draft : null;
  const value = unreadable ?? typing?.text ?? shown();

  const onInput = (text: string) => {
    const before = typing ? typing.before : weight;
    if (isReadable(text)) {
      setDraft({ text, before, marked });
      onChange(toStoredWeight(text, unit));
      return;
    }
    setDraft(null);
    onUnreadable(text, before);
  };

  const leave = () => {
    setDraft(null);
    onLeave?.();
  };

  return (
    <input
      ref={ref}
      className="set-input"
      type="text"
      inputMode="decimal"
      autoComplete="off"
      aria-label={t.setTable.weight(name, set, unit)}
      aria-invalid={unreadable !== undefined}
      aria-describedby={describedBy}
      placeholder="—"
      value={value}
      onInput={(e) => onInput(e.currentTarget.value)}
      onChange={() => {}}
      onFocus={(e) => e.currentTarget.select()}
      onClick={(e) => e.currentTarget.select()}
      onBlur={leave}
    />
  );
};
