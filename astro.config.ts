import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@astrojs/react';
import { AstroPWAIntegration } from '@vite-pwa/astro';
import type { AstroIntegration } from 'astro';
import { defineConfig } from 'astro/config';
import { deployTarget } from './deploy-target.ts';

const { site, base, outDir } = deployTarget();

const cssName = (originalFileNames: readonly string[]) => {
  if (originalFileNames.some(name => name.includes('src/pages/app/'))) return 'app';
  if (originalFileNames.some(name => name.endsWith('src/pages/[lang]/index@_@astro'))) return 'landing';
  if (originalFileNames.length === 0) return 'landing';
  return '[name]';
};

const staticImports = (file: string) =>
  [...readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*"\.\/([^"]+\.js)"/g)].map(match => match[1]);

const collectChunks = (assets: string, name: string, found: Set<string>) => {
  if (found.has(name)) return;
  found.add(name);
  staticImports(join(assets, name)).forEach(dependency => collectChunks(assets, dependency, found));
};

const dedupeEntries = <T extends { url: string }>(entries: T[]) => ({
  manifest: entries.filter((entry, index) => entries.findIndex(other => other.url === entry.url) === index),
  warnings: [],
});

const screenshot = (name: string, width: number, height: number, label: string) => ({
  src: `screenshots/${name}.png`,
  sizes: `${width}x${height}`,
  type: 'image/png',
  form_factor: width < height ? ('narrow' as const) : ('wide' as const),
  label,
});

const preloadAppChunks = (): AstroIntegration => ({
  name: 'preload-app-chunks',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir);
      ['es', 'en'].forEach(lang => {
        const file = `app/${lang}/index.html`;
        const page = join(root, 'app', lang, 'index.html');
        const html = readFileSync(page, 'utf8');
        const urls = new RegExp(`(?:component|renderer)-url="${base}assets/([^"]+)"`, 'g');
        const entries = [...html.matchAll(urls)].map(match => match[1]);
        if (entries.length < 2) throw new Error(`preload-app-chunks: the island entry chunks were not found in ${file}`);
        const chunks = new Set<string>();
        entries.forEach(name => collectChunks(join(root, 'assets'), name, chunks));
        if (chunks.size <= entries.length) throw new Error(`preload-app-chunks: no shared chunks were found for the island in ${file}`);
        const links = [...chunks].map(name => `<link rel="modulepreload" href="${base}assets/${name}">`).join('');
        writeFileSync(page, html.replace('</head>', `${links}</head>`));
      });
    },
  },
});

export default defineConfig({
  site,
  base,
  outDir,
  i18n: {
    locales: ['es', 'en'],
    defaultLocale: 'es',
    routing: { prefixDefaultLocale: true, redirectToDefaultLocale: false },
  },
  build: { assets: 'assets', inlineStylesheets: 'never' },
  vite: {
    build: {
      rollupOptions: {
        output: {
          assetFileNames: info =>
            `assets/${info.names.some(name => name.endsWith('.css')) ? cssName(info.originalFileNames) : '[name]'}-[hash][extname]`,
        },
      },
    },
  },
  integrations: [
    react(),
    preloadAppChunks(),
    AstroPWAIntegration({
      registerType: 'autoUpdate',
      injectRegister: false,
      scope: `${base}app/`,
      includeAssets: ['icon.svg', 'apple-touch-icon-180x180.png'],
      manifest: {
        id: base,
        start_url: `${base}app/`,
        scope: `${base}app/`,
        name: 'gymdiary',
        short_name: 'gymdiary',
        description: 'Apunta tus series y la próxima vez sabrás cuánto levantaste.',
        lang: 'es',
        display: 'standalone',
        background_color: '#0b0b0c',
        theme_color: '#0b0b0c',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        screenshots: [
          screenshot('hoy', 780, 1688, 'Hoy: el entreno que toca, con los pesos de la última vez'),
          screenshot('entreno', 780, 1688, 'Entreno: las series con su peso y sus repeticiones'),
          screenshot('progreso', 780, 1688, 'Progreso: la evolución de cada ejercicio'),
          screenshot('hoy-ancha', 1280, 800, 'Hoy en el ordenador'),
          screenshot('entreno-ancha', 1280, 800, 'Entreno en el ordenador'),
        ],
      },
      generateSW: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: [
          'index.html',
          '404.html',
          'es/**',
          'en/**',
          'sitemap.xml',
          'og/**',
          'screenshots/**',
          'splash/**',
          'assets/landing-*',
          'assets/big-shoulders-*',
          'assets/barlow-semi-*',
        ],
        cleanupOutdatedCaches: true,
        navigateFallback: 'app/index.html',
        navigateFallbackAllowlist: [new RegExp(`^${base}app/`)],
        manifestTransforms: [dedupeEntries],
      },
    }),
  ],
});
