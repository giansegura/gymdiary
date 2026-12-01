const TARGETS = {
  'cloudflare-pages': { site: 'https://gymdiary.pages.dev', base: '/', outDir: 'dist' },
  'github-pages': { site: 'https://giansegura.github.io', base: '/reps/', outDir: 'dist-github-pages' },
} as const;

export const deployTarget = (name: string = process.env.DEPLOY_TARGET || 'cloudflare-pages') => {
  if (!Object.hasOwn(TARGETS, name)) {
    throw new Error(`Unknown DEPLOY_TARGET "${name}". Use one of: ${Object.keys(TARGETS).join(', ')}`);
  }
  return TARGETS[name as keyof typeof TARGETS];
};
