import { describe, expect, it } from 'vitest';
import {
  KG_PER_LB,
  MIN_GAIN_KG,
  convertExact,
  convertWeight,
  displayWeight,
  fromKg,
  isSameWeight,
  isUnit,
  kgToLb,
  lbToKg,
  toFieldWeight,
  toKgWeight,
  toStoredWeight,
  isWeight,
  parseWeight,
  roundToPlates,
  sameShownWeight,
  toUnitWeight,
  weightGain,
} from './units.ts';

describe('displayWeight', () => {
  it('lo escrito en kg se ve igual en kg', () => {
    expect(displayWeight(62.5, 'kg')).toBe(62.5);
    expect(displayWeight(47.5, 'kg')).toBe(47.5);
    expect(displayWeight(0, 'kg')).toBe(0);
  });

  it('lo escrito en kg se redondea a discos reales al verlo en lb', () => {
    expect(displayWeight(62.5, 'lb')).toBe(137.5);
    expect(displayWeight(20, 'lb')).toBe(45);
    expect(displayWeight(100, 'lb')).toBe(220);
    expect(displayWeight(60, 'lb')).toBe(132.5);
  });

  it('lo escrito en lb se ve igual en lb', () => {
    expect(displayWeight(Number(toStoredWeight('140', 'lb')), 'lb')).toBe(140);
    expect(displayWeight(Number(toStoredWeight('135', 'lb')), 'lb')).toBe(135);
    expect(displayWeight(Number(toStoredWeight('53', 'lb')), 'lb')).toBe(53);
    expect(displayWeight(Number(toStoredWeight('52.25', 'lb')), 'lb')).toBe(52.25);
  });

  it('lo escrito en lb se redondea a 0,5 kg al verlo en kg', () => {
    expect(displayWeight(Number(toStoredWeight('140', 'lb')), 'kg')).toBe(63.5);
    expect(displayWeight(Number(toStoredWeight('135', 'lb')), 'kg')).toBe(61);
    expect(displayWeight(Number(toStoredWeight('225', 'lb')), 'kg')).toBe(102);
  });

  it('cada múltiplo de 0,25 kg hasta 500 se ve igual en kg', () => {
    for (let kg = 0; kg <= 500; kg += 0.25) expect(displayWeight(kg, 'kg')).toBe(kg);
  });

  it('cada múltiplo de 0,5 lb hasta 1000, y 53 y 136, vuelve igual tras guardarse en kg', () => {
    const values = [...Array.from({ length: 2001 }, (_, i) => i / 2), 53, 136];
    values.forEach((lb) => {
      expect(displayWeight(Number(toStoredWeight(String(lb), 'lb')), 'lb')).toBe(lb);
    });
  });

  it('cada múltiplo de 0,5 lb hasta 1000 se ve en kg a un disco de 0,5 kg', () => {
    for (let i = 0; i <= 2000; i++) {
      const stored = Number(toStoredWeight(String(i / 2), 'lb'));
      expect(displayWeight(stored, 'kg') % 0.5, `${i / 2} lb`).toBe(0);
    }
  });

  it('498 lb se ve como 226 kg, no como 225,89', () => {
    expect(toStoredWeight('498', 'lb')).toBe('225.88900026');
    expect(displayWeight(225.88900026, 'kg')).toBe(226);
  });

  it('cada valor con dos decimales hasta 500 kg se ve igual en kg y a un disco de 2,5 lb en lb', () => {
    for (let i = 0; i <= 50000; i++) {
      const text = String(i / 100);
      const kg = Number(text);
      expect(displayWeight(kg, 'kg'), `${text} kg`).toBe(kg);
      expect(toFieldWeight(text, 'kg'), `${text} kg`).toBe(text);
      expect(displayWeight(kg, 'lb') % 2.5, `${text} kg en lb`).toBe(0);
    }
  });

  it('cada valor con un decimal hasta 1000 lb se ve en kg a un disco de 0,5 kg', () => {
    for (let i = 0; i <= 10000; i++) {
      const stored = Number(toStoredWeight(String(i / 10), 'lb'));
      expect(displayWeight(stored, 'kg') % 0.5, `${i / 10} lb`).toBe(0);
    }
  });

  it('cada valor con dos decimales hasta 1000 lb vuelve igual, sin ruido de coma flotante', () => {
    for (let i = 0; i <= 100000; i++) {
      const lb = String(i / 100);
      expect(toFieldWeight(toStoredWeight(lb, 'lb'), 'lb'), lb).toBe(lb);
    }
    ['20.4', '20.9', '21.4', '22.9'].forEach(lb => {
      expect(toFieldWeight(toStoredWeight(lb, 'lb'), 'lb')).toBe(lb);
    });
  });

  it('cada múltiplo de 0,25 kg hasta 500 se ve en lb a un disco de 1,25 lb', () => {
    for (let kg = 0; kg <= 500; kg += 0.25) expect(displayWeight(kg, 'lb') % 2.5, `${kg} kg`).toBe(0);
  });
});

describe('toStoredWeight', () => {
  it.each([
    ['62.5', '62.5'],
    ['62,5', '62.5'],
    ['62,50', '62.5'],
    ['62.', '62'],
    [',5', '0.5'],
    ['0', '0'],
  ])('en kg guarda %j como %j', (typed, stored) => {
    expect(toStoredWeight(typed, 'kg')).toBe(stored);
  });

  it.each(['', '-', ',', '.', 'abc'])('en kg deja vacío %j, que no es un número', (typed) => {
    expect(toStoredWeight(typed, 'kg')).toBe('');
  });

  it('en lb guarda los kg con ocho decimales', () => {
    expect(toStoredWeight('140', 'lb')).toBe('63.5029318');
    expect(toStoredWeight('140,5', 'lb')).toBe(toStoredWeight('140.5', 'lb'));
    expect(toStoredWeight('1', 'lb')).toBe('0.45359237');
    expect(toStoredWeight('0', 'lb')).toBe('0');
  });

  it('en lb deja vacío lo que no es un número', () => {
    expect(toStoredWeight('', 'lb')).toBe('');
    expect(toStoredWeight('abc', 'lb')).toBe('');
  });
});

describe('toFieldWeight', () => {
  it('en kg enseña lo guardado sin tocarlo', () => {
    expect(toFieldWeight('62.5', 'kg')).toBe('62.5');
    expect(toFieldWeight('PC', 'kg')).toBe('PC');
    expect(toFieldWeight(undefined, 'kg')).toBe('');
  });

  it('lee la coma y el número guardado como número, y responde con punto', () => {
    expect(toFieldWeight('62,5', 'kg')).toBe('62.5');
    expect(toFieldWeight('62,5', 'lb')).toBe('137.5');
    expect(toFieldWeight(62.5, 'kg')).toBe('62.5');
    expect(toFieldWeight('63,5029318', 'kg')).toBe('63.5');
  });

  it('en kg redondea lo que vino de lb y deja lo escrito en kg', () => {
    expect(toFieldWeight('63.5029318', 'kg')).toBe('63.5');
    expect(toFieldWeight('61.23497', 'kg')).toBe('61');
    expect(toFieldWeight('62.504', 'kg')).toBe('62.504');
    expect(toFieldWeight('abc', 'kg')).toBe('abc');
  });

  it('en lb convierte a discos reales', () => {
    expect(toFieldWeight('62.5', 'lb')).toBe('137.5');
    expect(toFieldWeight('63.5029318', 'lb')).toBe('140');
    expect(toFieldWeight('', 'lb')).toBe('');
    expect(toFieldWeight(undefined, 'lb')).toBe('');
    expect(toFieldWeight('abc', 'lb')).toBe('');
  });
});

describe('parseWeight', () => {
  it.each([
    ['64.5', 64.5],
    ['64,5', 64.5],
    [' 64,5 ', 64.5],
    ['62.50', 62.5],
    [60, 60],
    ['0', 0],
  ])('lee %j como %d', (value, number) => {
    expect(parseWeight(value)).toBe(number);
  });

  it.each(['', '-', 'PC', 'abc', undefined, null])('no lee un número en %j', (value) => {
    expect(parseWeight(value)).toBeNaN();
  });

  it('isWeight acepta un número o PC', () => {
    expect(['PC', '60', '64,5', '0'].map(isWeight)).toEqual([true, true, true, true]);
    expect(['', 'abc', undefined, null].map(isWeight)).toEqual([false, false, false, false]);
  });
});

describe('sameShownWeight', () => {
  it('compara lo que se ve, no cómo está escrito', () => {
    expect(sameShownWeight('62,5', '62.5', 'kg')).toBe(true);
    expect(sameShownWeight('62.50', '62.5', 'kg')).toBe(true);
    expect(sameShownWeight('62.5', '65', 'kg')).toBe(false);
    expect(sameShownWeight(toStoredWeight('137.5', 'lb'), '62.5', 'lb')).toBe(true);
    expect(sameShownWeight(toStoredWeight('140', 'lb'), '62.5', 'lb')).toBe(false);
    expect(sameShownWeight('63.5029318', '63.5', 'kg')).toBe(true);
  });

  it('el peso corporal solo es igual a sí mismo', () => {
    expect(sameShownWeight('PC', 'PC', 'kg')).toBe(true);
    expect(sameShownWeight('PC', '0', 'kg')).toBe(false);
    expect(sameShownWeight('60', 'PC', 'kg')).toBe(false);
  });

  it('sin número no es igual a nada', () => {
    expect(sameShownWeight('', '', 'kg')).toBe(false);
    expect(sameShownWeight(undefined, undefined, 'kg')).toBe(false);
    expect(sameShownWeight('', '0', 'lb')).toBe(false);
  });
});

describe('conversiones', () => {
  it('usan la libra internacional', () => {
    expect(KG_PER_LB).toBe(0.45359237);
    expect(kgToLb(KG_PER_LB)).toBe(1);
    expect(lbToKg(100)).toBe(45.359237);
    expect(fromKg(10, 'kg')).toBe(10);
    expect(fromKg(KG_PER_LB * 10, 'lb')).toBeCloseTo(10, 10);
  });

  it('isUnit solo acepta kg y lb', () => {
    expect(isUnit('kg')).toBe(true);
    expect(isUnit('lb')).toBe(true);
    expect(isUnit('st')).toBe(false);
    expect(isUnit(null)).toBe(false);
  });
});

describe('toUnitWeight · guardar un peso en la unidad del entreno', () => {
  it('en kg lo deja tal cual', () => {
    expect(toUnitWeight('62.5', 'kg')).toBe('62.5');
    expect(toUnitWeight('62,5', 'kg')).toBe('62,5');
    expect(toUnitWeight('63.5029318', 'kg')).toBe('63.5029318');
  });

  it('en lb guarda sin redondear lo que se apuntó en kg', () => {
    expect(toUnitWeight('62.5', 'lb')).toBe('137.7889138655485');
    expect(toUnitWeight('62,5', 'lb')).toBe('137.7889138655485');
    expect(toUnitWeight(62.5 as unknown as string, 'lb')).toBe('137.7889138655485');
  });

  it('en lb recupera lo que se escribió en lb', () => {
    expect(toUnitWeight('63.5029318', 'lb')).toBe('140');
    expect(toUnitWeight(toStoredWeight('52.25', 'lb'), 'lb')).toBe('52.25');
    expect(toUnitWeight('0', 'lb')).toBe('0');
  });

  it.each(['0.625', '2.125', '100.125', '135.625', '45.3592'])('en lb recupera %s sin ruido de coma flotante', (lb) => {
    expect(toUnitWeight(toStoredWeight(lb, 'lb'), 'lb')).toBe(lb);
    expect(toUnitWeight(toKgWeight(lb, 'lb'), 'lb')).toBe(lb);
  });

  it('un peso de kg que se marca sin tocarlo no se redondea a ningún decimal', () => {
    const stored = toUnitWeight('62.5', 'lb');
    expect(stored).toBe('137.7889138655485');
    expect(toKgWeight(stored, 'lb')).toBe('62.5');
    expect(toUnitWeight(toKgWeight(stored, 'lb'), 'lb')).toBe(stored);
  });

  it.each(['PC', '', 'abc', undefined])('deja %j como está', (weight) => {
    expect(toUnitWeight(weight, 'lb')).toBe(weight);
    expect(toUnitWeight(weight, 'kg')).toBe(weight);
  });
});

describe('toKgWeight · leer un peso guardado', () => {
  it('en kg lo deja tal cual', () => {
    expect(toKgWeight('62,5', 'kg')).toBe('62,5');
    expect(toKgWeight(60 as unknown as string, 'kg')).toBe(60);
  });

  it('en lb lo pasa a kg', () => {
    expect(toKgWeight('140', 'lb')).toBe('63.5029318');
    expect(toKgWeight('137.7889138655485', 'lb')).toBe('62.5');
    expect(toKgWeight('62,5', 'lb')).toBe('28.34952313');
    expect(toKgWeight(140 as unknown as string, 'lb')).toBe('63.5029318');
  });

  it.each(['PC', '', 'abc', undefined])('deja %j como está', (weight) => {
    expect(toKgWeight(weight, 'lb')).toBe(weight);
  });
});

describe('ida y vuelta entre unidades', () => {
  it('cada 0,001 kg hasta 500 vuelve idéntico tras guardarse en lb', () => {
    const lost: string[] = [];
    for (let i = 0; i <= 500_000; i++) {
      const kg = String(i / 1000);
      if (toKgWeight(toUnitWeight(kg, 'lb'), 'lb') !== kg) lost.push(kg);
    }
    expect(lost).toEqual([]);
  });

  it('cada 0,01 lb hasta 1000 vuelve idéntica tras leerse en kg', () => {
    const lost: string[] = [];
    for (let i = 0; i <= 100_000; i++) {
      const lb = String(i / 100);
      if (toUnitWeight(toKgWeight(lb, 'lb'), 'lb') !== lb) lost.push(lb);
    }
    expect(lost).toEqual([]);
  });

  it('cada 0,125 lb hasta 1000 vuelve idéntica tras leerse en kg', () => {
    const lost: string[] = [];
    for (let i = 0; i <= 8000; i++) {
      const lb = String(i / 8);
      if (toUnitWeight(toKgWeight(lb, 'lb'), 'lb') !== lb) lost.push(lb);
    }
    expect(lost).toEqual([]);
  });
});

describe('margen de 0,1 kg entre pesos', () => {
  const lbTyped = (lb: string) => Number(toKgWeight(lb, 'lb'));

  it('es de 0,1 kg', () => {
    expect(MIN_GAIN_KG).toBe(0.1);
  });

  it('menos de 0,1 kg es el mismo peso', () => {
    expect(isSameWeight(60.099, 60, 'kg')).toBe(true);
    expect(isSameWeight(60, 60.099, 'kg')).toBe(true);
    expect(weightGain(60.099, 60, 'kg')).toBe(0);
  });

  it('desde 0,1 kg es otro peso', () => {
    expect(isSameWeight(60.1, 60, 'kg')).toBe(false);
    expect(weightGain(60.1, 60, 'kg')).toBeCloseTo(0.1, 10);
    expect(isSameWeight(62.6, 62.5, 'kg')).toBe(false);
  });

  it('si se ve el mismo número no hay subida aunque pase del margen', () => {
    expect(lbTyped('132.5') - 60).toBeGreaterThan(MIN_GAIN_KG);
    expect(isSameWeight(lbTyped('132.5'), 60, 'lb')).toBe(true);
    expect(weightGain(lbTyped('132.5'), 60, 'lb')).toBe(0);
    expect(weightGain(60.1, 60, 'lb')).toBe(0);
  });

  it('16 kg tras 35 lb se ven igual en las dos unidades', () => {
    expect(16 - lbTyped('35')).toBeGreaterThan(MIN_GAIN_KG);
    expect(isSameWeight(16, lbTyped('35'), 'kg')).toBe(true);
    expect(isSameWeight(16, lbTyped('35'), 'lb')).toBe(true);
    expect(weightGain(16, lbTyped('35'), 'kg')).toBe(0);
    expect(weightGain(16, lbTyped('35'), 'lb')).toBe(0);
  });

  it.each([
    ['lb', '133.1', 60.5],
    ['kg', '132.85', 60.4],
  ] as const)('en %s un peso que baja no es una subida aunque se vea un número mayor', (unit, lb, before) => {
    const now = lbTyped(lb);
    expect(before - now).toBeGreaterThan(MIN_GAIN_KG);
    expect(displayWeight(now, unit)).toBeGreaterThan(displayWeight(before, unit));
    expect(weightGain(now, before, unit)).toBe(0);
  });

  it.each(['kg', 'lb'] as const)('en %s solo hay subida si el peso sube', (unit) => {
    const weights = [
      ...Array.from({ length: 41 }, (_, i) => (590 + i) / 10),
      ...Array.from({ length: 181 }, (_, i) => lbTyped(String((2600 + i) / 20))),
    ];
    const invented = weights.flatMap(before => weights
      .filter(now => now <= before && weightGain(now, before, unit) !== 0)
      .map(now => [before, now]));
    expect(invented).toEqual([]);
  });

  it('da la subida en la unidad en que se enseña y nunca un número negativo', () => {
    expect(weightGain(65, 62.5, 'kg')).toBe(2.5);
    expect(weightGain(lbTyped('145'), 62.5, 'lb')).toBe(7.5);
    expect(weightGain(60, 62.5, 'kg')).toBe(0);
    expect(weightGain(60, 62.5, 'lb')).toBe(0);
  });
});

describe('roundToPlates', () => {
  it('redondea a la pareja de discos más pequeña de cada unidad', () => {
    expect(roundToPlates(115.4857, 'kg')).toBe(115.5);
    expect(roundToPlates(115.2, 'kg')).toBe(115);
    expect(roundToPlates(259.85, 'lb')).toBe(260);
    expect(roundToPlates(256.2, 'lb')).toBe(255);
  });
});

describe('convertWeight', () => {
  it('convierte con la lógica de la app', () => {
    expect(convertWeight(100, 'kg', 'lb')).toBe(220);
    expect(convertWeight(225, 'lb', 'kg')).toBe(102);
  });

  it('no cambia nada si la unidad es la misma', () => {
    expect(convertWeight(62.5, 'kg', 'kg')).toBe(62.5);
    expect(convertWeight(135, 'lb', 'lb')).toBe(135);
  });
});

describe('convertExact', () => {
  it('convierte sin redondear a discos, con un decimal', () => {
    expect(convertExact(80, 'kg', 'lb')).toBe(176.4);
    expect(convertExact(175, 'lb', 'kg')).toBe(79.4);
  });

  it('vuelve al peso de partida con un decimal', () => {
    [80, 62.5, 91.3].forEach(kg => expect(convertExact(convertExact(kg, 'kg', 'lb'), 'lb', 'kg')).toBe(kg));
  });

  it('no cambia nada si la unidad es la misma', () => {
    expect(convertExact(80.5, 'kg', 'kg')).toBe(80.5);
  });
});
