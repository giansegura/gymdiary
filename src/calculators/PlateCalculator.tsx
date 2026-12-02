import { useState } from 'react';
import type { Lang } from '../i18n/langs.ts';
import { formatNumber } from '../lib/numberFormat.ts';
import { BARS, MAX_LOAD, PLATES, isValidBar, isValidLoad, loadBar, loadStep, type Loadable } from '../lib/plates.ts';
import { convertWeight, roundTo, type Unit } from '../lib/units.ts';
import { DEFAULTS } from './defaults.ts';
import { NumberField, SelectField, UnitSwitch } from './fields.tsx';
import { parseField, showWeight } from './fieldValues.ts';
import type { CalculatorForm } from './types.ts';
import { useUnitValues } from './useUnitValues.ts';

type Props = { lang: Lang; t: CalculatorForm<'plates'> };

type BarChoice = '0' | '1' | 'other';

const MAX_DRAWN = 10;

const plateColor = (plate: number, unit: Unit) => {
  if (unit === 'lb') return plate >= 10 ? 'ink' : 'steel';
  return ({ 25: 'red', 20: 'blue', 15: 'yellow', 10: 'green', 5: 'white' } as Record<number, string>)[plate] ?? 'steel';
};

const BarDrawing = ({ perSide, unit }: { perSide: number[]; unit: Unit }) => {
  const biggest = Math.max(...PLATES[unit]);
  return (
    <div className="calc-bar" aria-hidden="true">
      <span className="calc-bar-shaft" />
      <span className="calc-bar-collar" />
      {perSide.map((plate, index) => (
        <span
          key={index}
          className={`calc-plate calc-plate-${plateColor(plate, unit)}`}
          style={{ height: `${28 + Math.round((plate / biggest) * 56)}px` }}
        />
      ))}
      <span className="calc-bar-sleeve" />
    </div>
  );
};

export const PlateCalculator = ({ lang, t }: Props) => {
  const start = DEFAULTS[lang];
  const [choice, setChoice] = useState<BarChoice>('0');
  const [off, setOff] = useState<number[]>([]);
  const { unit, values, setValue, changeUnit } = useUnitValues({
    lang,
    unit: start.unit,
    values: { total: start.total, otherBar: '' },
    weightKeys: ['total', 'otherBar'],
    convert: (key, value, from, to) => {
      const converted = convertWeight(value, from, to);
      return key === 'total' ? roundTo(converted, loadStep(to)) : converted;
    },
  });

  const switchUnit = (next: Unit) => {
    if (changeUnit(next)) setOff([]);
  };

  const toggle = (plate: number) => setOff(current => (current.includes(plate) ? current.filter(item => item !== plate) : [...current, plate]));

  const names = [t.bars.olympic, t.bars.women];
  const barOptions = [
    ...BARS[unit].map((weight, index) => ({ value: String(index), label: `${names[index]} · ${showWeight(weight, unit, lang)}` })),
    { value: 'other', label: t.bars.other },
  ];
  const totalValue = parseField(values.total);
  const barValue = choice === 'other' ? parseField(values.otherBar) : BARS[unit][Number(choice)];
  const plates = PLATES[unit].filter(plate => !off.includes(plate));
  const load = loadBar(totalValue, barValue, plates);
  const list = (perSide: number[]) => `${perSide.map(plate => formatNumber(plate, lang)).join(' + ')}\u00a0${unit}`;
  const nearLine = (label: string, item: Loadable) => (
    <li>
      <strong>{label}</strong>: {showWeight(item.total, unit, lang)}
      {item.perSide.length > 0 && <span> · {t.perSide}: {list(item.perSide)}</span>}
    </li>
  );

  return (
    <section className="calc-tool" aria-label={t.toolLabel}>
      <div className="calc-inputs">
        <UnitSwitch label={t.unit} value={unit} onChange={switchUnit} />
        <NumberField
          label={t.total}
          unit={unit}
          value={values.total}
          onChange={text => setValue('total', text)}
          error={isValidLoad(totalValue) ? undefined : t.needTotal}
        />
        <SelectField label={t.bar} value={choice} onChange={value => setChoice(value as BarChoice)} options={barOptions} />
        {choice === 'other' && (
          <NumberField
            label={t.otherBar}
            unit={unit}
            value={values.otherBar}
            onChange={text => setValue('otherBar', text)}
            error={isValidBar(barValue) || values.otherBar.trim() === '' ? undefined : t.needBar}
          />
        )}
        <div className="calc-field calc-wide">
          <span className="calc-label" id="plates-label">{t.platesTitle} (<span className="calc-unit">{unit}</span>)</span>
          <div className="calc-chips" role="group" aria-labelledby="plates-label">
            {PLATES[unit].map(plate => (
              <button
                key={plate}
                type="button"
                className={`calc-chip${off.includes(plate) ? '' : ' on'}`}
                aria-pressed={!off.includes(plate)}
                onClick={() => toggle(plate)}
              >
                {formatNumber(plate, lang)}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="calc-result">
        <div role="status">
          {load?.status === 'exact' && (
            <>
              <p className="calc-result-label">{t.perSide}</p>
              <p className="calc-result-value">{load.perSide.length === 0 ? t.bareBar : list(load.perSide)}</p>
            </>
          )}
          {load?.status === 'under' && <p className="calc-result-note">{t.under} {showWeight(load.bar, unit, lang)}</p>}
          {load?.status === 'near' && (
            <>
              <p className="calc-result-label">{t.nearTitle}</p>
              <ul className="calc-near">
                {nearLine(t.below, load.below)}
                {load.above ? nearLine(t.above, load.above) : <li><strong>{t.above}</strong>: {t.noAbove} {showWeight(MAX_LOAD, unit, lang)}.</li>}
              </ul>
            </>
          )}
        </div>
        {load?.status === 'exact' && load.perSide.length > 0 && load.perSide.length <= MAX_DRAWN && <BarDrawing perSide={load.perSide} unit={unit} />}
      </div>
    </section>
  );
};
