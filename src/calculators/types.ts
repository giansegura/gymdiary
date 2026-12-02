import type { Messages } from '../i18n/messages.ts';

export type Calculators = Messages['calculators'];

export type Shared = Calculators['shared']['form'];

export type CalculatorForm<K extends 'oneRepMax' | 'percentages' | 'rpe' | 'plates'> = Shared & Calculators[K]['form'];
