import { describe, expect, it } from 'vitest';
import { decimalText, formatNumber, formatPercent } from './numberFormat.ts';

describe('formatNumber', () => {
  it('usa la coma en español y el punto en inglés', () => {
    expect(formatNumber(115.5, 'es')).toBe('115,5');
    expect(formatNumber(115.5, 'en')).toBe('115.5');
  });

  it('deja como mucho dos decimales salvo que se pidan más', () => {
    expect(formatNumber(116.6667, 'en')).toBe('116.67');
    expect(formatNumber(1.0304, 'en', 3)).toBe('1.03');
    expect(formatNumber(1.0306, 'en', 3)).toBe('1.031');
  });

  it('quita los decimales que sobran', () => {
    expect(formatNumber(100, 'es')).toBe('100');
  });

  it('escribe los miles como cada idioma', () => {
    expect(formatNumber(1250.5, 'en')).toBe('1,250.5');
    expect(formatNumber(12500.5, 'es')).toBe('12.500,5');
  });
});

describe('formatPercent', () => {
  it('pone el espacio duro en español y nada en inglés', () => {
    expect(formatPercent(80, 'es')).toBe('80\u00a0%');
    expect(formatPercent(80, 'en')).toBe('80%');
  });
});

describe('decimalText', () => {
  it('cambia el punto por la coma solo en español', () => {
    expect(decimalText('62.5', 'es')).toBe('62,5');
    expect(decimalText('62.5', 'en')).toBe('62.5');
  });
});
