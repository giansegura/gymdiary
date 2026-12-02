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

export const GUIDES = [
  { id: 'how-much-to-lift', es: 'es/cuanto-peso-levantar/', en: 'en/how-much-to-lift/' },
  { id: 'log-template', es: 'es/plantilla-entrenamiento/', en: 'en/workout-log-template/' },
  { id: 'progressive-overload', es: 'es/sobrecarga-progresiva/', en: 'en/progressive-overload/' },
  { id: 'track-workouts', es: 'es/como-registrar-entrenamientos/', en: 'en/how-to-track-workouts/' },
  { id: 'bench-press', es: 'es/como-hacer-press-banca/', en: 'en/how-to-bench-press/' },
  { id: 'squat', es: 'es/como-hacer-sentadillas/', en: 'en/how-to-squat/' },
  { id: 'deadlift', es: 'es/como-hacer-peso-muerto/', en: 'en/how-to-deadlift/' },
];

export const GUIDE_PATHS = GUIDES.flatMap((guide) => [guide.es, guide.en]);

export const LOG_TEMPLATE_FILE = {
  es: 'es/plantilla-entrenamiento-gymdiary.xlsx',
  en: 'en/workout-log-template-gymdiary.xlsx',
};

export const ALTERNATIVE = 'en/hevy-strong-alternative/';
