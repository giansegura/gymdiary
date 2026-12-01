import { afterEach, describe, expect, it, vi } from 'vitest';
import { deployTarget } from './deploy-target.ts';

describe('deployTarget', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('publishes on Cloudflare Pages at the root by default', () => {
    vi.stubEnv('DEPLOY_TARGET', '');
    expect(deployTarget()).toEqual({ site: 'https://gymdiary.pages.dev', base: '/', outDir: 'dist' });
  });

  it('keeps the old address under /reps/ with its own output folder', () => {
    expect(deployTarget('github-pages')).toEqual({
      site: 'https://giansegura.github.io',
      base: '/reps/',
      outDir: 'dist-github-pages',
    });
  });

  it('takes the target from the DEPLOY_TARGET variable', () => {
    vi.stubEnv('DEPLOY_TARGET', 'github-pages');
    expect(deployTarget().base).toBe('/reps/');
  });

  it('rejects names that are not a target', () => {
    expect(() => deployTarget('netlify')).toThrow(/Unknown DEPLOY_TARGET "netlify"/);
    expect(() => deployTarget('toString')).toThrow(/Unknown DEPLOY_TARGET/);
  });
});
