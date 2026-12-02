import { describe, expect, it } from 'vitest';
import { BARS, MAX_LOAD, PLATES, loadBar, loadStep } from './plates.ts';

describe('loadBar', () => {
  it('carga 100 kg en una barra de 20 kg con un 25 y un 15', () => {
    expect(loadBar(100, 20, PLATES.kg)).toEqual({ status: 'exact', perSide: [25, 15] });
  });

  it('añade los discos pequeños', () => {
    expect(loadBar(102.5, 20, PLATES.kg)).toEqual({ status: 'exact', perSide: [25, 15, 1.25] });
    expect(loadBar(52.5, 20, PLATES.kg)).toEqual({ status: 'exact', perSide: [15, 1.25] });
  });

  it('usa los menos discos cuando falta uno', () => {
    const noFifteen = PLATES.kg.filter(plate => plate !== 15);
    expect(loadBar(100, 20, noFifteen)).toEqual({ status: 'exact', perSide: [20, 20] });
  });

  it('encuentra una carga que una elección voraz no vería', () => {
    expect(loadBar(80, 20, [20, 15])).toEqual({ status: 'exact', perSide: [15, 15] });
  });

  it('da las cargas más cercanas cuando el total no se puede cargar', () => {
    expect(loadBar(101, 20, PLATES.kg)).toEqual({
      status: 'near',
      below: { total: 100, perSide: [25, 15] },
      above: { total: 102.5, perSide: [25, 15, 1.25] },
    });
  });

  it('no tiene carga por encima cuando los discos no caben', () => {
    const result = loadBar(MAX_LOAD, 20, [20]);
    expect(result?.status).toBe('near');
    if (result?.status === 'near') {
      expect(result.below.total).toBe(980);
      expect(result.above).toBeUndefined();
    }
  });

  it('carga libras', () => {
    expect(loadBar(225, 45, PLATES.lb)).toEqual({ status: 'exact', perSide: [45, 45] });
    expect(loadBar(135, 45, PLATES.lb)).toEqual({ status: 'exact', perSide: [45] });
    expect(loadBar(315, 45, PLATES.lb)).toEqual({ status: 'exact', perSide: [45, 45, 45] });
  });

  it('acepta la barra sola', () => {
    expect(loadBar(20, 20, PLATES.kg)).toEqual({ status: 'exact', perSide: [] });
  });

  it('avisa cuando el total es menos que la barra', () => {
    expect(loadBar(15, 20, PLATES.kg)).toEqual({ status: 'under', bar: 20 });
  });

  it('funciona con una barra de cualquier peso y sin discos', () => {
    expect(loadBar(30, 10, [5])).toEqual({ status: 'exact', perSide: [5, 5] });
    expect(loadBar(0.5, 0, [0.25])).toEqual({ status: 'exact', perSide: [0.25] });
    expect(loadBar(30, 20, [])).toEqual({
      status: 'near',
      below: { total: 20, perSide: [] },
      above: undefined,
    });
  });

  it('rechaza totales y barras que no tienen sentido', () => {
    expect(loadBar(0, 20, PLATES.kg)).toBeNull();
    expect(loadBar(Number.NaN, 20, PLATES.kg)).toBeNull();
    expect(loadBar(MAX_LOAD + 1, 20, PLATES.kg)).toBeNull();
    expect(loadBar(100, -1, PLATES.kg)).toBeNull();
    expect(loadBar(100, Number.NaN, PLATES.kg)).toBeNull();
  });
});

describe('constantes', () => {
  it('trae los discos y las barras habituales', () => {
    expect(PLATES.kg).toEqual([25, 20, 15, 10, 5, 2.5, 1.25]);
    expect(PLATES.lb).toEqual([45, 35, 25, 10, 5, 2.5]);
    expect(BARS.kg).toEqual([20, 15]);
    expect(BARS.lb).toEqual([45, 35]);
  });

  it('avanza de la pareja de discos más pequeña', () => {
    expect(loadStep('kg')).toBe(2.5);
    expect(loadStep('lb')).toBe(5);
  });
});
