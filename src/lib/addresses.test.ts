import { describe, expect, it } from 'vitest';
import { newIssueUrl } from './addresses.ts';

describe('direcciones', () => {
  it('la incidencia nueva lleva el título y el texto codificados', () => {
    const url = newIssueUrl('Echo en falta: ', '¿Qué…?\n\n');
    const { origin, pathname, searchParams } = new URL(url);
    expect(origin).toBe('https://github.com');
    expect(pathname).toBe('/GianSegura/reps/issues/new');
    expect(searchParams.get('title')).toBe('Echo en falta: ');
    expect(searchParams.get('body')).toBe('¿Qué…?\n\n');
    expect(url).toContain('%20');
    expect(url).not.toContain('+');
  });
});
