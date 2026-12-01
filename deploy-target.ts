import { NEW_ADDRESS, OLD_ADDRESS } from './src/lib/addresses.ts';

const TARGETS = {
  'cloudflare-pages': { ...NEW_ADDRESS, outDir: 'dist' },
  'github-pages': { ...OLD_ADDRESS, outDir: 'dist-github-pages' },
} as const;

export const deployTarget = (name: string = process.env.DEPLOY_TARGET || 'cloudflare-pages') => {
  if (!Object.hasOwn(TARGETS, name)) {
    throw new Error(`Unknown DEPLOY_TARGET "${name}". Use one of: ${Object.keys(TARGETS).join(', ')}`);
  }
  return TARGETS[name as keyof typeof TARGETS];
};
