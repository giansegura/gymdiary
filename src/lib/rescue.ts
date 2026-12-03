import { backupFileName } from './backup.ts';
import { shareOrDownload } from './share.ts';
import { collectRawData } from './storage.ts';

export const downloadRawData = () => {
  const json = `${JSON.stringify(collectRawData(), null, 2)}\n`;
  const name = backupFileName(new Date()).replace('gymdiary-', 'gymdiary-rescate-');
  shareOrDownload(new File([json], name, { type: 'application/json' })).catch(console.error);
};
