import { useState } from 'react';
import type { Lang } from '../i18n/langs.ts';
import { convertWeight, type Unit } from '../lib/units.ts';
import { fieldText, parseField } from './fieldValues.ts';

type Convert<K extends string> = (key: K, value: number, from: Unit, to: Unit) => number;

type Options<K extends string> = {
  lang: Lang;
  unit: Unit;
  values: Record<K, string>;
  weightKeys: readonly NoInfer<K>[];
  convert?: Convert<NoInfer<K>>;
};

type Anchor<K extends string> = { unit: Unit; values: Partial<Record<K, string>> };

export const useUnitValues = <K extends string>({ lang, unit: start, values: initial, weightKeys, convert }: Options<K>) => {
  const [unit, setUnit] = useState<Unit>(start);
  const [values, setValues] = useState(initial);
  const [anchor, setAnchor] = useState<Anchor<K> | null>(null);

  const setValue = (key: K, text: string) => {
    setValues(current => ({ ...current, [key]: text }));
    if (weightKeys.includes(key)) setAnchor(null);
  };

  const changeUnit = (next: Unit) => {
    if (next === unit) return false;
    const before = Object.fromEntries(weightKeys.map(key => [key, values[key]])) as Partial<Record<K, string>>;
    if (anchor && anchor.unit === next) {
      setValues(current => ({ ...current, ...anchor.values }));
    } else {
      const convertKey = convert ?? ((_key: K, value: number, from: Unit, to: Unit) => convertWeight(value, from, to));
      setValues(current => {
        const converted = { ...current };
        weightKeys.forEach(key => {
          const value = parseField(current[key]);
          if (!Number.isNaN(value)) converted[key] = fieldText(convertKey(key, value, unit, next), lang);
        });
        return converted;
      });
    }
    setAnchor({ unit, values: before });
    setUnit(next);
    return true;
  };

  return { unit, values, setValue, changeUnit };
};
