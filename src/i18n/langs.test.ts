import { describe, expect, it } from 'vitest';
import { appPath, isLang, landingPath, otherLang, pickLang } from './langs.ts';

describe('pickLang', () => {
  it('gana el idioma guardado', () => {
    expect(pickLang({ stored: 'en', hasData: true, languages: ['es-ES'] })).toBe('en');
    expect(pickLang({ stored: 'es', hasData: false, languages: ['en-US'] })).toBe('es');
  });

  it('ignora un idioma guardado que no existe', () => {
    expect(pickLang({ stored: 'fr', hasData: false, languages: ['en-US'] })).toBe('en');
    expect(pickLang({ stored: '', hasData: true, languages: ['en-US'] })).toBe('es');
  });

  it('con datos de Reps y sin idioma, español', () => {
    expect(pickLang({ stored: null, hasData: true, languages: ['en-US'] })).toBe('es');
  });

  it('sin datos, el primer idioma del navegador que sea es o en', () => {
    expect(pickLang({ stored: null, hasData: false, languages: ['en-US'] })).toBe('en');
    expect(pickLang({ stored: null, hasData: false, languages: ['ca', 'es-MX'] })).toBe('es');
    expect(pickLang({ stored: null, hasData: false, languages: ['ES'] })).toBe('es');
  });

  it('cualquier otro idioma o ninguno, inglés', () => {
    expect(pickLang({ stored: null, hasData: false, languages: ['fr'] })).toBe('en');
    expect(pickLang({ stored: null, hasData: false, languages: [] })).toBe('en');
  });
});

describe('rutas', () => {
  it('cuelgan de la base', () => {
    expect(landingPath('es')).toBe('/es/');
    expect(appPath('en')).toBe('/app/en/');
  });

  it('isLang y otherLang', () => {
    expect(isLang('es')).toBe(true);
    expect(isLang('de')).toBe(false);
    expect(otherLang('es')).toBe('en');
    expect(otherLang('en')).toBe('es');
  });
});
