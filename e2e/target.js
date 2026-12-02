import path from 'node:path';
import { deployTarget } from '../deploy-target.ts';

export const { site: SITE, base: BASE } = deployTarget();

export const OUT_DIR = path.join(import.meta.dirname, '..', deployTarget().outDir);

export const BASE_URL = `http://localhost:4173${BASE}`;

export const pageUrl = (path = '') => `${BASE_URL}${path}`;

export const siteUrl = (path = '') => new URL(`${BASE}${path}`, SITE).href;

export const PRIVACY = { es: 'es/privacidad/', en: 'en/privacy/' };

export const CALCULATORS = {
  oneRepMax: { es: 'es/calculadora-1rm/', en: 'en/1rm-calculator/' },
  percentages: { es: 'es/tabla-porcentajes-1rm/', en: 'en/1rm-percentage-chart/' },
  rpe: { es: 'es/calculadora-rpe-rir/', en: 'en/rpe-calculator/' },
  plates: { es: 'es/calculadora-discos/', en: 'en/plate-calculator/' },
};

export const CALCULATOR_PATHS = Object.values(CALCULATORS).flatMap(paths => Object.values(paths));

export const ALTERNATIVE = 'en/hevy-strong-alternative/';
