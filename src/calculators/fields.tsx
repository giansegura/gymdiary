import { useId } from 'react';
import { Segmented } from '../components/Segmented.tsx';
import { UNITS, type Unit } from '../lib/units.ts';

type Labelled = { label: string; unit?: Unit };

const Label = ({ label, unit }: Labelled) => (unit ? <>{label} (<span className="calc-unit">{unit}</span>)</> : <>{label}</>);

type NumberFieldProps = {
  label: string;
  unit?: Unit;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  inputMode?: 'decimal' | 'numeric';
};

export const NumberField = ({ label, unit, value, onChange, error, inputMode = 'decimal' }: NumberFieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="calc-field">
      <label htmlFor={id}><Label label={label} unit={unit} /></label>
      <input
        id={id}
        type="text"
        inputMode={inputMode}
        autoComplete="off"
        value={value}
        onChange={event => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      />
      {error && <p id={errorId} className="calc-error">{error}</p>}
    </div>
  );
};

type SelectFieldProps = {
  label: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
};

export const SelectField = ({ label, error, value, onChange, options }: SelectFieldProps) => {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className="calc-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value}
        onChange={event => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      >
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error && <p id={errorId} className="calc-error">{error}</p>}
    </div>
  );
};

type UnitSwitchProps = { label: string; value: Unit; onChange: (unit: Unit) => void };

export const UnitSwitch = ({ label, value, onChange }: UnitSwitchProps) => (
  <div className="calc-field">
    <span className="calc-label">{label}</span>
    <Segmented label={label} options={UNITS.map(unit => ({ value: unit, label: unit }))} value={value} onChange={onChange} />
  </div>
);
