import type { Lang } from './langs.ts';
import { en } from './en.ts';
import { es } from './es.ts';

export type Messages = typeof es;

export const messages: Record<Lang, Messages> = { es, en };

export { count } from './count.ts';
