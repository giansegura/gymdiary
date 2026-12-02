import { describe, expect, it } from 'vitest';
import { RPE_VALUES, isValidRpe, isWithinFormulas, oneRepMaxFromRpe, repsToFailure, rir, weightForRpe } from './rpe.ts';
import { factorAt } from './oneRepMax.ts';
import { roundToPlates } from './units.ts';

describe('rir', () => {
  it('es lo que falta para diez', () => {
    expect(rir(10)).toBe(0);
    expect(rir(9)).toBe(1);
    expect(rir(8.5)).toBe(1.5);
    expect(rir(6)).toBe(4);
  });
});

describe('RPE_VALUES', () => {
  it('va de 6 a 10 de medio en medio', () => {
    expect(RPE_VALUES).toEqual([6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10]);
    expect(isValidRpe(8.5)).toBe(true);
    expect(isValidRpe(8.2)).toBe(false);
    expect(isValidRpe(5)).toBe(false);
  });
});

describe('oneRepMaxFromRpe', () => {
  it('cuenta las repeticiones en reserva como repeticiones que quedaban', () => {
    expect(repsToFailure(5, 8)).toBe(7);
    const oneRepMax = oneRepMaxFromRpe(100, 5, 8);
    expect(oneRepMax).toBeCloseTo(121.62, 2);
    expect(roundToPlates(oneRepMax ?? 0, 'kg')).toBe(121.5);
  });

  it('con RPE 10 da lo mismo que la estimación sin más', () => {
    expect(oneRepMaxFromRpe(100, 5, 10)).toBeCloseTo(115.49, 2);
  });

  it('admite media repetición en reserva con una repetición hecha', () => {
    expect(factorAt(1.5)).toBeCloseTo(1.0304, 4);
    expect(oneRepMaxFromRpe(100, 1, 9.5)).toBeCloseTo(103.04, 2);
  });

  it('rechaza lo que no tiene sentido', () => {
    expect(oneRepMaxFromRpe(0, 5, 8)).toBeNull();
    expect(oneRepMaxFromRpe(100, 0, 8)).toBeNull();
    expect(oneRepMaxFromRpe(100, 5, 8.2)).toBeNull();
  });
});

describe('isWithinFormulas', () => {
  it('no deja que las repeticiones hasta el fallo pasen de las 12 que cubren las fórmulas', () => {
    expect(isWithinFormulas(12, 10)).toBe(true);
    expect(isWithinFormulas(8, 6)).toBe(true);
    expect(isWithinFormulas(9, 6)).toBe(false);
    expect(isWithinFormulas(12, 6)).toBe(false);
    expect(oneRepMaxFromRpe(100, 12, 6)).toBeNull();
    expect(weightForRpe(100, 12, 9, 'kg')).toBeNull();
  });

  it('un 1RM por encima de 1000 sigue dando el peso de una serie', () => {
    expect(weightForRpe(1500, 5, 10, 'kg')).toBe(1300);
  });
});

describe('weightForRpe', () => {
  it('da el peso de 3 repeticiones al RPE 9 con un 1RM de 121,62', () => {
    const oneRepMax = oneRepMaxFromRpe(100, 5, 8) ?? 0;
    expect(oneRepMax / factorAt(4)).toBeCloseTo(108.18, 2);
    expect(weightForRpe(oneRepMax, 3, 9, 'kg')).toBe(107.5);
  });

  it('redondea a la pareja de discos más pequeña de la unidad', () => {
    expect(weightForRpe(300, 5, 10, 'lb')).toBe(260);
    expect(weightForRpe(200, 1, 10, 'kg')).toBe(200);
  });

  it('rechaza lo que no tiene sentido', () => {
    expect(weightForRpe(Number.NaN, 3, 9, 'kg')).toBeNull();
    expect(weightForRpe(100, 13, 9, 'kg')).toBeNull();
  });
});
