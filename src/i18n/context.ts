import { createContext, useContext } from 'react';
import { es } from './es.ts';
import { DEFAULT_LOCALE, type Locale } from './locale.ts';
import type { Messages } from './messages.ts';

export type LocaleValue = Locale & { t: Messages };

export const LocaleContext = createContext<LocaleValue>({ ...DEFAULT_LOCALE, t: es });

export const useLocale = () => useContext(LocaleContext);
