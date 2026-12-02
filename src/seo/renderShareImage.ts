import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import { ShareImage } from './ShareImage.tsx';

const font = (family: string, file: string) =>
  readFileSync(join(process.cwd(), 'node_modules', '@fontsource', family, 'files', file));

let fonts: { name: string; data: Buffer; weight: 900 | 600; style: 'normal' }[] | undefined;

const loadFonts = () => {
  fonts ??= [
    { name: 'Big Shoulders Display', data: font('big-shoulders-display', 'big-shoulders-display-latin-900-normal.woff'), weight: 900, style: 'normal' },
    { name: 'Barlow Semi Condensed', data: font('barlow-semi-condensed', 'barlow-semi-condensed-latin-600-normal.woff'), weight: 600, style: 'normal' },
  ];
  return fonts;
};

export const renderShareImage = async (headline: string) => {
  const svg = await satori(ShareImage({ headline }), { width: 1200, height: 630, fonts: loadFonts() });
  return sharp(Buffer.from(svg)).png().toBuffer();
};
