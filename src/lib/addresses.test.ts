import { afterEach, describe, expect, it, vi } from 'vitest';
import { deployTarget } from '../../deploy-target.ts';
import { isOldAddress, newAppUrl } from './addresses.ts';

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
