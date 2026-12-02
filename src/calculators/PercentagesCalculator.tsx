import type { Lang } from '../i18n/langs.ts';
import { formatNumber, formatPercent } from '../lib/numberFormat.ts';
import { isValidWeight, percentageRows } from '../lib/oneRepMax.ts';
import { DEFAULTS, PERCENTAGES_DEFAULT } from './defaults.ts';
import { NumberField, UnitSwitch } from './fields.tsx';
import { parseField } from './fieldValues.ts';
import type { CalculatorForm } from './types.ts';
import { useUnitValues } from './useUnitValues.ts';

type Props = { lang: Lang; t: CalculatorForm<'percentages'> };

export const PercentagesCalculator = ({ lang, t }: Props) => {
  const { unit, values, setValue, changeUnit } = useUnitValues({
    lang,
    unit: DEFAULTS[lang].unit,
    values: { oneRepMax: PERCENTAGES_DEFAULT[lang] },
    weightKeys: ['oneRepMax'],
  });

  const value = parseField(values.oneRepMax);
  const rows = percentageRows(value, unit);

  return (
    <section className="calc-tool" aria-label={t.toolLabel}>
      <div className="calc-inputs">
        <UnitSwitch label={t.unit} value={unit} onChange={changeUnit} />
        <NumberField
          label={t.oneRepMax}
          unit={unit}
          value={values.oneRepMax}
          onChange={text => setValue('oneRepMax', text)}
          error={isValidWeight(value) ? undefined : t.needWeight}
        />
      </div>
      <div className="calc-result">
        {rows && (
          <table className="calc-table">
            <caption>{t.caption}</caption>
            <thead>
              <tr>
                <th scope="col">{t.percentCol}</th>
                <th scope="col">{t.weightCol} (<span className="calc-unit">{unit}</span>)</th>
                <th scope="col">{t.repsCol}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(row => (
                <tr key={row.percent}>
                  <th scope="row">{formatPercent(row.percent, lang)}</th>
                  <td>{row.weight === null ? '—' : formatNumber(row.weight, lang)}</td>
                  <td>{row.reps === null ? t.moreReps : row.reps}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
};
