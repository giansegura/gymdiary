import type { Lang } from '../i18n/langs.ts';
import { formatNumber } from '../lib/numberFormat.ts';
import { isValidReps, isValidWeight } from '../lib/oneRepMax.ts';
import { RPE_VALUES, isWithinFormulas, oneRepMaxFromRpe, repsToFailure, rir, weightForRpe } from '../lib/rpe.ts';
import { roundToPlates } from '../lib/units.ts';
import { DEFAULTS } from './defaults.ts';
import { NumberField, SelectField, UnitSwitch } from './fields.tsx';
import { parseField, showWeight } from './fieldValues.ts';
import type { CalculatorForm } from './types.ts';
import { useUnitValues } from './useUnitValues.ts';

type Props = { lang: Lang; t: CalculatorForm<'rpe'> };

export const RpeCalculator = ({ lang, t }: Props) => {
  const start = DEFAULTS[lang];
  const { unit, values, setValue, changeUnit } = useUnitValues({
    lang,
    unit: start.unit,
    values: { weight: start.weight, reps: start.reps, rpe: start.rpe, targetReps: start.targetReps, targetRpe: start.targetRpe },
    weightKeys: ['weight'],
  });

  const options = RPE_VALUES.map(value => ({
    value: String(value),
    label: `${t.rpe} ${formatNumber(value, lang)} · ${t.rir} ${formatNumber(rir(value), lang)}`,
  }));
  const weightValue = parseField(values.weight);
  const repsValue = parseField(values.reps);
  const targetRepsValue = parseField(values.targetReps);
  const rpeValue = Number(values.rpe);
  const targetRpeValue = Number(values.targetRpe);
  const oneRepMax = oneRepMaxFromRpe(weightValue, repsValue, rpeValue);
  const target = oneRepMax === null ? null : weightForRpe(oneRepMax, targetRepsValue, targetRpeValue, unit);
  const setFar = isValidReps(repsValue) && !isWithinFormulas(repsValue, rpeValue);
  const targetFar = isValidReps(targetRepsValue) && !isWithinFormulas(targetRepsValue, targetRpeValue);
  const rpeLine = (rpe: number, reps: number) =>
    `${t.rpe} ${formatNumber(rpe, lang)} = ${t.rir} ${formatNumber(rir(rpe), lang)}. ${t.failure}:\u00a0${formatNumber(repsToFailure(reps, rpe), lang)}.`;

  return (
    <section className="calc-tool" aria-label={t.toolLabel}>
      <div className="calc-inputs">
        <UnitSwitch label={t.unit} value={unit} onChange={changeUnit} />
        <fieldset className="calc-group">
          <legend>{t.setTitle}</legend>
          <NumberField
            label={t.weight}
            unit={unit}
            value={values.weight}
            onChange={text => setValue('weight', text)}
            error={isValidWeight(weightValue) ? undefined : t.needWeight}
          />
          <NumberField
            label={t.reps}
            value={values.reps}
            onChange={text => setValue('reps', text)}
            error={isValidReps(repsValue) ? undefined : t.needReps}
            inputMode="numeric"
          />
          <SelectField label={t.rpe} value={values.rpe} onChange={text => setValue('rpe', text)} options={options} error={setFar ? t.tooFar : undefined} />
        </fieldset>
        <fieldset className="calc-group">
          <legend>{t.targetTitle}</legend>
          <NumberField
            label={t.reps}
            value={values.targetReps}
            onChange={text => setValue('targetReps', text)}
            error={isValidReps(targetRepsValue) ? undefined : t.needReps}
            inputMode="numeric"
          />
          <SelectField
            label={t.rpe}
            value={values.targetRpe}
            onChange={text => setValue('targetRpe', text)}
            options={options}
            error={targetFar ? (setFar ? t.tooFarAgain : t.tooFar) : undefined}
          />
        </fieldset>
        <p className="calc-result-note calc-wide">{t.limit}</p>
      </div>
      <div className="calc-result">
        <div role="status">
          {oneRepMax !== null && (
            <>
              <div>
                <p className="calc-result-label">{t.oneRepMaxResult}</p>
                <p className="calc-result-value">{showWeight(roundToPlates(oneRepMax, unit), unit, lang)}</p>
                <p className="calc-result-note">{rpeLine(rpeValue, repsValue)}</p>
              </div>
              {target !== null && (
                <div>
                  <p className="calc-result-label">{t.targetResult}</p>
                  <p className="calc-result-value">{showWeight(target, unit, lang)}</p>
                  <p className="calc-result-note">{rpeLine(targetRpeValue, targetRepsValue)}</p>
                </div>
              )}
            </>
          )}
        </div>
        {oneRepMax === null && !setFar && <p className="calc-result-note">{t.needSet}</p>}
      </div>
    </section>
  );
};
