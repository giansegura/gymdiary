import { describe, expect, it } from 'vitest';
import {
  FORMULA_IDS,
  MAX_REPS,
  estimateOneRepMax,
  estimateWeighted,
  factorAt,
  formulaFactor,
  percentageRows,
  repsAt,
  weightFor,
} from './oneRepMax.ts';

const byId = (weight: number, reps: number) => {
  const estimate = estimateOneRepMax(weight, reps);
  if (!estimate) throw new Error('no estimate');
  return Object.fromEntries(estimate.formulas.map(({ id, value }) => [id, value]));
};

describe('estimateOneRepMax', () => {
  it('coincide con cada fórmula para 100 × 5', () => {
    const values = byId(100, 5);
    expect(values.epley).toBeCloseTo(116.67, 2);
    expect(values.brzycki).toBeCloseTo(112.5, 2);
    expect(values.lander).toBeCloseTo(113.71, 2);
    expect(values.lombardi).toBeCloseTo(117.46, 2);
    expect(values.mayhew).toBeCloseTo(119.01, 2);
    expect(values.oconner).toBeCloseTo(112.5, 2);
    expect(values.wathen).toBeCloseTo(116.58, 2);
    expect(estimateOneRepMax(100, 5)?.average).toBeCloseTo(115.49, 2);
  });

  it('coincide con cada fórmula para 100 × 10', () => {
    const values = byId(100, 10);
    expect(values.epley).toBeCloseTo(133.33, 2);
    expect(values.brzycki).toBeCloseTo(133.33, 2);
    expect(values.lander).toBeCloseTo(134.07, 2);
    expect(values.lombardi).toBeCloseTo(125.89, 2);
    expect(values.mayhew).toBeCloseTo(130.93, 2);
    expect(values.oconner).toBeCloseTo(125, 2);
    expect(values.wathen).toBeCloseTo(134.75, 2);
    expect(estimateOneRepMax(100, 10)?.average).toBeCloseTo(131.04, 2);
  });

  it('da 259,85 para 225 × 5', () => {
    expect(estimateOneRepMax(225, 5)?.average).toBeCloseTo(259.85, 2);
  });

  it('da el peso levantado con una repetición en todas las fórmulas', () => {
    const estimate = estimateOneRepMax(100, 1);
    expect(estimate?.average).toBe(100);
    expect(estimate?.formulas.map(formula => formula.value)).toEqual(FORMULA_IDS.map(() => 100));
    expect(estimate?.min).toBe(100);
    expect(estimate?.max).toBe(100);
  });

  it('da la fórmula más baja y la más alta', () => {
    const estimate = estimateOneRepMax(100, 5);
    expect(estimate?.min).toBeCloseTo(112.5, 2);
    expect(estimate?.max).toBeCloseTo(119.01, 2);
  });

  it('rechaza pesos y repeticiones que no tienen sentido', () => {
    expect(estimateOneRepMax(0, 5)).toBeNull();
    expect(estimateOneRepMax(0.5, 5)).toBeNull();
    expect(estimateOneRepMax(1, 5)).not.toBeNull();
    expect(estimateOneRepMax(-10, 5)).toBeNull();
    expect(estimateOneRepMax(Number.NaN, 5)).toBeNull();
    expect(estimateOneRepMax(Infinity, 5)).toBeNull();
    expect(estimateOneRepMax(1001, 5)).toBeNull();
    expect(estimateOneRepMax(100, 0)).toBeNull();
    expect(estimateOneRepMax(100, 2.5)).toBeNull();
    expect(estimateOneRepMax(100, MAX_REPS + 1)).toBeNull();
    expect(estimateOneRepMax(100, MAX_REPS)).not.toBeNull();
  });
});

describe('factorAt', () => {
  it('vale 1 con una repetición y crece sin saltos', () => {
    expect(factorAt(1)).toBe(1);
    expect(formulaFactor('epley', 1)).toBe(1);
    const steps = Array.from({ length: 31 }, (_, index) => 1 + index * 0.5);
    const factors = steps.map(factorAt);
    factors.slice(1).forEach((factor, index) => expect(factor).toBeGreaterThan(factors[index]));
    expect(factorAt(1.999)).toBeCloseTo(factorAt(2), 2);
    expect(factorAt(1.5)).toBeCloseTo((1 + factorAt(2)) / 2, 6);
  });
});

describe('weightFor', () => {
  it('deshace la estimación', () => {
    [1, 3, 5, 8, 12].forEach(reps => {
      const estimate = estimateOneRepMax(80, reps);
      expect(weightFor(estimate?.average ?? 0, reps)).toBeCloseTo(80, 6);
    });
  });
});

describe('repsAt', () => {
  it('es la inversa del factor', () => {
    expect(repsAt(1)).toBeCloseTo(1, 6);
    [2, 5, 9, 12].forEach(reps => expect(repsAt(1 / factorAt(reps))).toBeCloseTo(reps, 4));
  });

  it('no tiene respuesta más allá de las repeticiones que cubre la página', () => {
    expect(repsAt(0.6)).toBeNull();
  });
});

describe('percentageRows', () => {
  it('construye la tabla de un 1RM de 100 kg', () => {
    const rows = percentageRows(100, 'kg');
    expect(rows?.map(row => row.percent)).toEqual([100, 95, 90, 85, 80, 75, 70, 65, 60, 55, 50]);
    expect(rows?.slice(0, 6).map(row => row.weight)).toEqual([100, 95, 90, 85, 80, 75]);
    expect(rows?.slice(0, 6).map(row => row.reps)).toEqual([1, 2, 4, 6, 8, 11]);
    expect(rows?.slice(6).every(row => row.reps === null)).toBe(true);
  });

  it('redondea los pesos a la pareja de discos más pequeña', () => {
    expect(percentageRows(103, 'kg')?.map(row => row.weight).slice(0, 3)).toEqual([102.5, 97.5, 92.5]);
    expect(percentageRows(225, 'lb')?.map(row => row.weight).slice(0, 3)).toEqual([225, 215, 205]);
  });

  it('no enseña un peso que se redondea a cero', () => {
    const rows = percentageRows(1, 'kg');
    expect(rows?.every(row => row.weight === null)).toBe(true);
    expect(percentageRows(3, 'kg')?.map(row => row.weight).slice(0, 2)).toEqual([2.5, 2.5]);
  });

  it('rechaza un 1RM que no tiene sentido', () => {
    expect(percentageRows(0, 'kg')).toBeNull();
    expect(percentageRows(Number.NaN, 'lb')).toBeNull();
  });
});

describe('estimateWeighted', () => {
  it('aplica la fórmula al peso corporal más el lastre y devuelve el lastre', () => {
    const weighted = estimateWeighted(80, 20, 5);
    expect(weighted?.total.average).toBeCloseTo(115.49, 2);
    expect(weighted?.ballast).toBeCloseTo(35.49, 2);
    expect(weighted?.ballastFormulas.map(formula => formula.value)).toEqual(
      weighted?.total.formulas.map(formula => formula.value - 80),
    );
    expect(weighted?.total.formulas[0].value).toBeCloseTo(116.67, 2);
  });

  it('acepta que no haya lastre y rechaza uno negativo', () => {
    expect(estimateWeighted(80, 0, 5)?.ballast).toBeCloseTo(80 * (factorAt(5) - 1), 6);
    expect(estimateWeighted(80, -5, 5)).toBeNull();
    expect(estimateWeighted(0, 20, 5)).toBeNull();
  });
});
