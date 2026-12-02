import type { Lang } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { xlsxFile } from './xlsx.ts';

export const LOG_TEMPLATE_FILE: Record<Lang, string> = {
  es: 'plantilla-entrenamiento-gymdiary.xlsx',
  en: 'workout-log-template-gymdiary.xlsx',
};

export const LOG_TEMPLATE_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const WIDTHS = [12, 18, 28, 7, 9, 9, 13, 16, 40];

export const logTemplateXlsx = (lang: Lang) => {
  const { columns, sheetName } = messages[lang].pages.logTemplate;
  const header = [columns.date, columns.day, columns.exercise, columns.set, columns.weight, columns.unit, columns.reps, columns.rir, columns.notes];
  return xlsxFile({ sheetName, header, widths: WIDTHS });
};
