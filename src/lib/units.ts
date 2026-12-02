export const UNITS = ['kg', 'lb'] as const;

export type Unit = (typeof UNITS)[number];

export const isUnit = (value: unknown): value is Unit => UNITS.includes(value as Unit);

export const KG_PER_LB = 0.45359237;

export const MIN_GAIN_KG = 0.1;

const GAIN_TOLERANCE = 1e-6;

export const UNIT_KEY = 'reps-unit';

const KG_TYPED_STEP = 0.001;
const KG_TYPED_TOLERANCE = 1e-9;
const LB_TYPED_STEP = 0.01;
const LB_TYPED_TOLERANCE = 3e-8;
const KG_PLATE_STEP = 0.5;
const LB_DECIMALS = 100;
const LB_PLATE_STEP = 2.5;
const LB_STORED_SCALES = [LB_DECIMALS, 1000, 10_000];
const STORED_DECIMALS = 1e8;

const isMultiple = (value: number, step: number, tolerance: number) =>
  Math.abs(value - Math.round(value / step) * step) <= tolerance;

export const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export const roundToPlates = (value: number, unit: Unit) => roundTo(value, unit === 'kg' ? KG_PLATE_STEP : LB_PLATE_STEP);

export const kgToLb = (kg: number) => kg / KG_PER_LB;

export const lbToKg = (lb: number) => Math.round(lb * KG_PER_LB * STORED_DECIMALS) / STORED_DECIMALS;

export const fromKg = (kg: number, unit: Unit) => (unit === 'lb' ? kgToLb(kg) : kg);

export const displayWeight = (kg: number, unit: Unit) => {
  if (unit === 'kg') {
    return isMultiple(kg, KG_TYPED_STEP, KG_TYPED_TOLERANCE) ? kg : roundToPlates(kg, 'kg');
  }
  const lb = kgToLb(kg);
  return isMultiple(lb, LB_TYPED_STEP, LB_TYPED_TOLERANCE)
    ? Math.round(lb * LB_DECIMALS) / LB_DECIMALS
    : roundToPlates(lb, 'lb');
};

export const convertExact = (value: number, from: Unit, to: Unit) => {
  if (from === to) return value;
  return Math.round((to === 'lb' ? kgToLb(value) : value * KG_PER_LB) * 10) / 10;
};

export const convertWeight = (value: number, from: Unit, to: Unit) => {
  if (from === to) return value;
  return to === 'lb' ? displayWeight(value, 'lb') : displayWeight(lbToKg(value), 'kg');
};

type RawWeight = string | number | null | undefined;

export const parseWeight = (value: RawWeight) => parseFloat(String(value ?? '').trim().replace(',', '.'));

export const isWeight = (value: RawWeight) => value === 'PC' || !Number.isNaN(parseWeight(value));

export const sameShownWeight = (a: RawWeight, b: RawWeight, unit: Unit) => {
  if (a === 'PC' || b === 'PC') return a === b;
  const shownA = displayWeight(parseWeight(a), unit);
  return shownA === displayWeight(parseWeight(b), unit);
};

export const isSameWeight = (aKg: number, bKg: number, unit: Unit) =>
  Math.abs(aKg - bKg) < MIN_GAIN_KG - GAIN_TOLERANCE || displayWeight(aKg, unit) === displayWeight(bKg, unit);

export const weightGain = (nowKg: number, beforeKg: number, unit: Unit) =>
  (nowKg <= beforeKg || isSameWeight(nowKg, beforeKg, unit)
    ? 0
    : Math.max(0, displayWeight(nowKg, unit) - displayWeight(beforeKg, unit)));

export const toUnitWeight = (weight: string | undefined, unit: Unit) => {
  const kg = parseWeight(weight);
  if (unit === 'kg' || Number.isNaN(kg)) return weight;
  const lb = kgToLb(kg);
  const exact = LB_STORED_SCALES.map(scale => Math.round(lb * scale) / scale).find(rounded => lbToKg(rounded) === kg);
  return String(exact ?? lb);
};

export const toKgWeight = (weight: string | undefined, unit: Unit) => {
  const value = parseWeight(weight);
  return unit === 'kg' || Number.isNaN(value) ? weight : String(lbToKg(value));
};

export const toStoredWeight = (typed: string, unit: Unit) => {
  const value = parseWeight(typed);
  if (Number.isNaN(value)) return '';
  return String(unit === 'kg' ? value : lbToKg(value));
};

export const toFieldWeight = (stored: string | number | undefined, unit: Unit) => {
  const raw = String(stored ?? '').replace(',', '.');
  const kg = parseWeight(raw);
  if (unit === 'kg') {
    if (Number.isNaN(kg)) return raw;
    const shown = displayWeight(kg, 'kg');
    return shown === kg ? raw : String(shown);
  }
  return Number.isNaN(kg) ? '' : String(displayWeight(kg, 'lb'));
};
