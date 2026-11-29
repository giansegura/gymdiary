import { describe, expect, it } from 'vitest';
import { KG_PER_LB, displayWeight, fromKg, isUnit, kgToLb, lbToKg, toFieldWeight, toStoredWeight } from './units.ts';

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
  it('en kg guarda lo escrito tal cual', () => {
    expect(toStoredWeight('62.5', 'kg')).toBe('62.5');
    expect(toStoredWeight('', 'kg')).toBe('');
    expect(toStoredWeight('abc', 'kg')).toBe('abc');
  });

  it('en lb guarda los kg con ocho decimales', () => {
    expect(toStoredWeight('140', 'lb')).toBe('63.5029318');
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
    expect(toFieldWeight('62,5', 'kg')).toBe('62,5');
    expect(toFieldWeight(undefined, 'kg')).toBe('');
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
