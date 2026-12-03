import { afterEach, describe, expect, it } from 'vitest';
import { ALL_ROUTINES } from '../data/routines.ts';
import { forgetRoutine, linkedRoutine, pendingRoutine, routineHref } from './routineLink.ts';

describe('linkedRoutine', () => {
  it('reconoce el identificador de cada rutina', () => {
    ALL_ROUTINES.forEach(id => expect(linkedRoutine(`#routine=${id}`)).toBe(id));
  });

  it.each([
    '#routine=',
    '#routine=toString',
    '#routine=__proto__',
    '#routine=constructor',
    '#routine=plan1',
    '#routine=full-body&x=1',
    '#routine=Full-Body',
    '#otra=zabc',
    'routine=full-body',
    '',
    undefined,
  ])('ignora %s', hash => {
    expect(linkedRoutine(hash)).toBeNull();
  });
});

describe('routineHref', () => {
  it('apunta a la app del idioma con la rutina en el fragmento', () => {
    expect(routineHref('es', 'five-by-five')).toBe('/app/es/#routine=five-by-five');
    expect(routineHref('en', 'glute-focus')).toBe('/app/en/#routine=glute-focus');
  });
});

describe('pendingRoutine y forgetRoutine', () => {
  afterEach(() => forgetRoutine());

  it('lee la rutina que dejó el enlace y se puede olvidar', () => {
    window.gymdiaryRoutine = '#routine=beginner';
    expect(pendingRoutine()).toBe('beginner');
    forgetRoutine();
    expect(window.gymdiaryRoutine).toBeUndefined();
    expect(pendingRoutine()).toBeNull();
  });
});
