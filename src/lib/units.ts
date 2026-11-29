export const UNITS = ['kg', 'lb'] as const;

export type Unit = (typeof UNITS)[number];

export const isUnit = (value: unknown): value is Unit => UNITS.includes(value as Unit);

export const KG_PER_LB = 0.45359237;

export const MIN_GAIN_KG = 0.1;

export const UNIT_KEY = 'reps-unit';

const KG_TYPED_STEP = 0.001;
const KG_TYPED_TOLERANCE = 1e-9;
const LB_TYPED_STEP = 0.01;
const LB_TYPED_TOLERANCE = 3e-8;
const KG_PLATE_STEP = 0.5;
const LB_DECIMALS = 100;
const LB_PLATE_STEP = 2.5;
const STORED_DECIMALS = 1e8;

const isMultiple = (value: number, step: number, tolerance: number) =>
  Math.abs(value - Math.round(value / step) * step) <= tolerance;

const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export const kgToLb = (kg: number) => kg / KG_PER_LB;

export const lbToKg = (lb: number) => Math.round(lb * KG_PER_LB * STORED_DECIMALS) / STORED_DECIMALS;

export const fromKg = (kg: number, unit: Unit) => (unit === 'lb' ? kgToLb(kg) : kg);

export const displayWeight = (kg: number, unit: Unit) => {
  if (unit === 'kg') {
    return isMultiple(kg, KG_TYPED_STEP, KG_TYPED_TOLERANCE) ? kg : roundTo(kg, KG_PLATE_STEP);
  }
  const lb = kgToLb(kg);
  return isMultiple(lb, LB_TYPED_STEP, LB_TYPED_TOLERANCE)
    ? Math.round(lb * LB_DECIMALS) / LB_DECIMALS
    : roundTo(lb, LB_PLATE_STEP);
};

const parseNumber = (text: string) => parseFloat(text.replace(',', '.'));

export const toStoredWeight = (typed: string, unit: Unit) => {
  if (unit === 'kg') return typed;
  const lb = parseNumber(typed);
  return Number.isNaN(lb) ? '' : String(lbToKg(lb));
};

export const toFieldWeight = (stored: string | undefined, unit: Unit) => {
  const raw = stored ?? '';
  const kg = parseNumber(raw);
  if (unit === 'kg') {
    if (Number.isNaN(kg)) return raw;
    const shown = displayWeight(kg, 'kg');
    return shown === kg ? raw : String(shown);
  }
  return Number.isNaN(kg) ? '' : String(displayWeight(kg, 'lb'));
};
