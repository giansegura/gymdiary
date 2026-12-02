import { afterEach, describe, expect, it, vi } from 'vitest';
import { deployTarget } from '../../deploy-target.ts';
import { isOldAddress, newAppUrl, newIssueUrl } from './addresses.ts';

describe('direcciones', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each([
    ['es', 'https://gymdiary.pages.dev/app/es/'],
    ['en', 'https://gymdiary.pages.dev/app/en/'],
  ] as const)('la app nueva en %s está en %s', (lang, url) => {
    expect(newAppUrl(lang)).toBe(url);
  });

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

  it('solo la base /reps/ es la dirección antigua', () => {
    expect(isOldAddress('/reps/')).toBe(true);
    expect(isOldAddress('/')).toBe(false);
  });

  it('sin base dada mira la del build', () => {
    expect(isOldAddress()).toBe(false);
    vi.stubEnv('BASE_URL', deployTarget('github-pages').base);
    expect(isOldAddress()).toBe(true);
  });
});
