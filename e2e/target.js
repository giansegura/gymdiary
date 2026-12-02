import { deployTarget } from '../deploy-target.ts';

export const { site: SITE, base: BASE } = deployTarget();

export const BASE_URL = `http://localhost:4173${BASE}`;

export const pageUrl = (path = '') => `${BASE_URL}${path}`;

export const siteUrl = (path = '') => new URL(`${BASE}${path}`, SITE).href;

export const PRIVACY = { es: 'es/privacidad/', en: 'en/privacy/' };
