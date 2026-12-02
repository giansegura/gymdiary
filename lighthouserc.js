import { readdirSync } from 'node:fs';
import { sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGS } from './src/i18n/langs.ts';

const dist = fileURLToPath(new URL('dist/', import.meta.url));

const folders = file => file.split(sep).slice(0, -1);

const pageUrls = () => {
  const urls = readdirSync(dist, { recursive: true })
    .filter(file => file.split(sep).at(-1) === 'index.html')
    .map(folders)
    .filter(parts => parts.some(part => LANGS.includes(part)))
    .map(parts => `http://localhost/${parts.map(part => `${part}/`).join('')}`)
    .sort();
  if (urls.length === 0) throw new Error(`lighthouserc.js: no pages in ${dist}; run npm run build first`);
  return urls;
};

export default {
  ci: {
    collect: {
      staticDistDir: dist,
      url: pageUrls(),
      numberOfRuns: 3,
      settings: { formFactor: 'mobile', throttlingMethod: 'simulate', onlyCategories: ['performance'] },
    },
    assert: {
      aggregationMethod: 'median',
      assertions: {
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        'total-blocking-time': ['error', { maxNumericValue: 200 }],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: fileURLToPath(new URL('lighthouse-report/', import.meta.url)),
    },
  },
};
