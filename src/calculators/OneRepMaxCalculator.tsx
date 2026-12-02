import { useState } from 'react';
import type { Lang } from '../i18n/langs.ts';
import { formatNumber } from '../lib/numberFormat.ts';
import { FORMULA_IDS, estimateOneRepMax, estimateWeighted, isValidReps, isValidWeight, type FormulaId } from '../lib/oneRepMax.ts';
import { convertExact, convertWeight, roundToPlates } from '../lib/units.ts';
import { DEFAULTS } from './defaults.ts';
import { NumberField, SelectField, UnitSwitch } from './fields.tsx';
import { parseField, showWeight } from './fieldValues.ts';
import type { CalculatorForm } from './types.ts';
import { useUnitValues } from './useUnitValues.ts';

const EXERCISES = ['bench', 'squat', 'deadlift', 'press', 'pullup', 'dips', 'other'] as const;

type Exercise = (typeof EXERCISES)[number];

const isWeighted = (exercise: Exercise) => exercise === 'pullup' || exercise === 'dips';

type Props = { lang: Lang; t: CalculatorForm<'oneRepMax'> };

export const OneRepMaxCalculator = ({ lang, t }: Props) => {
  const start = DEFAULTS[lang];
  const [exercise, setExercise] = useState<Exercise>('bench');
  const { unit, values, setValue, changeUnit } = useUnitValues({
    lang,
    unit: start.unit,
    values: { weight: start.weight, bodyWeight: start.bodyWeight, ballast: start.ballast, reps: start.reps },
    weightKeys: ['weight', 'bodyWeight', 'ballast'],
    convert: (key, value, from, to) => (key === 'bodyWeight' ? convertExact(value, from, to) : convertWeight(value, from, to)),
  });

  const weighted = isWeighted(exercise);
  const repsValue = parseField(values.reps);
  const weightValue = parseField(values.weight);
  const bodyValue = parseField(values.bodyWeight);
  const ballastValue = parseField(values.ballast);
  const plain = weighted ? null : estimateOneRepMax(weightValue, repsValue);
  const loaded = weighted ? estimateWeighted(bodyValue, ballastValue, repsValue) : null;
  const ready = plain ?? loaded;
  const repsOk = isValidReps(repsValue);
  const bodyOk = isValidWeight(bodyValue);
  const weightOk = isValidWeight(weightValue);
  const ballastBad = !Number.isFinite(ballastValue) || ballastValue < 0 || (bodyOk && repsOk && !loaded);

  const rows: { id: FormulaId; value: number }[] = loaded ? loaded.ballastFormulas : (plain?.formulas ?? []);
  const rowValues = rows.map(row => row.value);
  const main = loaded ? loaded.ballast : plain?.average;
  const sign = loaded ? '+' : '';
  const label = (value: number) => `${sign}${showWeight(roundToPlates(value, unit), unit, lang)}`;
  const precise = (value: number) => `${sign}${formatNumber(value, lang, 1)}\u00a0${unit}`;
  const name = exercise === 'other' ? '' : ` · ${t.exercises[exercise]}`;

  return (
    <section className="calc-tool" aria-label={t.toolLabel}>
      <div className="calc-inputs">
        <SelectField
          label={t.exercise}
          value={exercise}
          onChange={value => setExercise(value as Exercise)}
          options={EXERCISES.map(value => ({ value, label: t.exercises[value] }))}
        />
        <UnitSwitch label={t.unit} value={unit} onChange={changeUnit} />
        {weighted ? (
          <>
            <NumberField label={t.bodyWeight} unit={unit} value={values.bodyWeight} onChange={text => setValue('bodyWeight', text)} error={bodyOk ? undefined : t.needBodyWeight} />
            <NumberField label={t.ballast} unit={unit} value={values.ballast} onChange={text => setValue('ballast', text)} error={ballastBad ? t.needBallast : undefined} />
          </>
        ) : (
          <NumberField label={t.weight} unit={unit} value={values.weight} onChange={text => setValue('weight', text)} error={weightOk ? undefined : t.needWeight} />
        )}
        <NumberField label={t.reps} value={values.reps} onChange={text => setValue('reps', text)} error={repsOk ? undefined : t.needReps} inputMode="numeric" />
      </div>
      <div className="calc-result">
        <div role="status">
          {ready && main !== undefined && (
            <>
              <p className="calc-result-label">{loaded ? t.ballastResult : t.result}{name}</p>
              <p className="calc-result-value">{label(main)}</p>
            </>
          )}
        </div>
        {ready && main !== undefined && (
          <>
            {loaded && <p className="calc-result-note">{t.totalResult}: {showWeight(roundToPlates(loaded.total.average, unit), unit, lang)}</p>}
            <p className="calc-result-note">
              {t.rangeBefore} {label(Math.min(...rowValues))} {t.rangeJoin} {label(Math.max(...rowValues))}
            </p>
            <table className="calc-table">
              <caption>{t.tableTitle}</caption>
              <thead>
                <tr><th scope="col">{t.formulaCol}</th><th scope="col">{t.valueCol}</th></tr>
              </thead>
              <tbody>
                {FORMULA_IDS.map(id => (
                  <tr key={id}>
                    <th scope="row">{t.formulas[id]}</th>
                    <td>{precise(rows.find(row => row.id === id)?.value ?? 0)}</td>
                  </tr>
                ))}
                <tr className="calc-total">
                  <th scope="row">{t.average}</th>
                  <td>{precise(main)}</td>
                </tr>
              </tbody>
            </table>
          </>
        )}
      </div>
    </section>
  );
};
