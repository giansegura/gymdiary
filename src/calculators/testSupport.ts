import { screen } from '@testing-library/react';
import { messages } from '../i18n/messages.ts';
import type { Lang } from '../i18n/langs.ts';
import type { CalculatorForm } from './types.ts';

export const formOf = <K extends 'oneRepMax' | 'percentages' | 'rpe' | 'plates'>(lang: Lang, key: K) =>
  ({ ...messages[lang].calculators.shared.form, ...messages[lang].calculators[key].form }) as CalculatorForm<K>;

const plain = (element: Element | null) => (element?.textContent ?? '').replaceAll(' ', ' ');

export const status = () => plain(screen.getByRole('status'));

export const panel = () => plain(screen.getByRole('status').parentElement);
