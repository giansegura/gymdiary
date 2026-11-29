import { describe, expect, it } from 'vitest';
import { messages } from './messages.ts';

type Tree = { [key: string]: unknown };

const shape = (value: unknown): unknown => {
  if (typeof value === 'function') return 'function';
  if (Array.isArray(value)) return value.map(shape);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Tree).map(([key, inner]) => [key, shape(inner)]));
  }
  return typeof value;
};

const leaves = (value: unknown, path = ''): [string, unknown][] => {
  if (typeof value === 'function' || typeof value === 'string') return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((inner, i) => leaves(inner, `${path}[${i}]`));
  return Object.entries(value as Tree).flatMap(([key, inner]) => leaves(inner, path ? `${path}.${key}` : key));
};

const sample = (fn: (...args: never[]) => unknown, n: number) => {
  const args = Array.from({ length: fn.length }, (_, i) => {
    if (fn.length === 1 && i === 0) return n;
    return i === 0 ? n : 'x';
  });
  return (fn as (...values: unknown[]) => unknown)(...args);
};

describe('textos', () => {
  it('español e inglés tienen las mismas claves, a todos los niveles', () => {
    expect(shape(messages.en)).toEqual(shape(messages.es));
  });

  it('ningún texto está vacío', () => {
    (['es', 'en'] as const).forEach(lang => {
      leaves(messages[lang]).forEach(([path, value]) => {
        if (typeof value === 'string') expect(value.trim().length, `${lang}.${path}`).toBeGreaterThan(0);
      });
    });
  });

  it('cada texto con parámetros devuelve texto con 0, 1 y 2', () => {
    (['es', 'en'] as const).forEach(lang => {
      leaves(messages[lang]).forEach(([path, value]) => {
        if (typeof value !== 'function') return;
        [0, 1, 2].forEach(n => {
          const text = sample(value as (...args: never[]) => unknown, n);
          expect(typeof text, `${lang}.${path}(${n})`).toBe('string');
          expect((text as string).length, `${lang}.${path}(${n})`).toBeGreaterThan(0);
        });
      });
    });
  });

  it('el inglés no deja textos del español sin traducir en la interfaz principal', () => {
    expect(messages.en.home.start).not.toBe(messages.es.home.start);
    expect(messages.en.tabs.plans).toBe('Plans');
    expect(messages.en.landing.heroTitle).not.toBe(messages.es.landing.heroTitle);
  });

  it('el título inglés de la portada usa las búsquedas del estudio', () => {
    expect(messages.en.meta.landingTitle).toMatch(/workout log/i);
    expect(messages.en.meta.landingDescription).toMatch(/workout log/i);
    expect(messages.es.meta.landingTitle).toBe('Reps · Apunta lo que levantas');
  });
});
