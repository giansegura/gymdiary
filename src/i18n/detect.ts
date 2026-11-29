import { UNIT_KEY } from '../lib/units.ts';
import { KEY_PREFIX, LANG_KEY, pickLang, type Lang } from './langs.ts';

const read = () => {
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) ?? '');
    return { stored: localStorage.getItem(LANG_KEY), hasData: keys.some(key => key.startsWith(KEY_PREFIX) && key !== LANG_KEY && key !== UNIT_KEY) };
  } catch {
    return { stored: null, hasData: false };
  }
};

export const detectLang = (): Lang => pickLang({ ...read(), languages: navigator.languages?.length ? navigator.languages : [navigator.language ?? ''] });
