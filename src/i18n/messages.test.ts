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

  it.each([
    ['Bajar más despacio', '«Bajar más despacio».', '“Bajar más despacio”'],
    ['Subir peso.', '«Subir peso».', '“Subir peso.”'],
    ['Casi...', '«Casi...».', '“Casi...”'],
    ['Casi…', '«Casi…».', '“Casi…”'],
    ['¿Subo?', '«¿Subo?».', '“¿Subo?”'],
    ['.', '«».', '“.”'],
    ['..', '«..».', '“..”'],
  ])('la nota anterior %j no repite el punto final', (text, spanish, english) => {
    expect(messages.es.setTable.previousNote('lun 16 nov', text)).toBe(`Nota del lun 16 nov: ${spanish}`);
    expect(messages.en.setTable.previousNote('Mon, Nov 16', text)).toBe(`Note from Mon, Nov 16: ${english}`);
  });

  it('hay un texto para un peso que no es un número', () => {
    expect([messages.es.setTable.notWeight, messages.en.setTable.notWeight])
      .toEqual(['Ese peso no es un número', "That weight isn't a number"]);
  });

  it.each(['es', 'en'] as const)('los avisos al borrar un plan o un día en %s dicen dónde siguen sus entrenos', (lang) => {
    const { plans, planDay, planImport, progress, savedWorkouts } = messages[lang];
    const notes = [plans.removeWarning(1), plans.removeWarning(2), planDay.removeWarning(1), planDay.removeWarning(2), planImport.dayRemovedNote];
    notes.forEach(note => {
      expect(note).toContain(progress.title);
      expect(note).toContain(savedWorkouts.title);
    });
  });

  it.each([
    [1, 'It stays on this device and remains in Progress, under “All workouts”.'],
    [2, 'They stay on this device and remain in Progress, under “All workouts”.'],
  ])('en inglés el aviso de %i entreno concuerda', (n, kept) => {
    expect(messages.en.plans.removeWarning(n)).toContain(kept);
    expect(messages.en.planDay.removeWarning(n)).toContain(kept);
  });

  it('el título de la portada usa las búsquedas del estudio', () => {
    expect(messages.en.meta.landingTitle).toMatch(/workout log/i);
    expect(messages.en.meta.landingDescription).toMatch(/workout log/i);
    expect(messages.es.meta.landingTitle).toMatch(/registrar entrenamientos/i);
    expect(messages.es.meta.landingTitle).toMatch(/apuntar pesos/i);
    expect(messages.es.meta.landingDescription).toMatch(/registrar tus entrenamientos/i);
  });
});
