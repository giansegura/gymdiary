import { crc32 } from 'node:zlib';

export type ZipEntry = { name: string; data: Uint8Array };

const DOS_TIME = 0;
const DOS_DATE = ((2026 - 1980) << 9) | (12 << 5) | 2;
const VERSION = 20;

const concat = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
};

const record = (size: number, write: (view: DataView) => void) => {
  const bytes = new Uint8Array(size);
  write(new DataView(bytes.buffer));
  return bytes;
};

export const storedZip = (files: readonly ZipEntry[]): Uint8Array<ArrayBuffer> => {
  const encoder = new TextEncoder();
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const local = concat([
      record(30, view => {
        view.setUint32(0, 0x04034b50, true);
        view.setUint16(4, VERSION, true);
        view.setUint16(10, DOS_TIME, true);
        view.setUint16(12, DOS_DATE, true);
        view.setUint32(14, crc, true);
        view.setUint32(18, file.data.length, true);
        view.setUint32(22, file.data.length, true);
        view.setUint16(26, name.length, true);
      }),
      name,
      file.data,
    ]);
    centrals.push(
      concat([
        record(46, view => {
          view.setUint32(0, 0x02014b50, true);
          view.setUint16(4, VERSION, true);
          view.setUint16(6, VERSION, true);
          view.setUint16(12, DOS_TIME, true);
          view.setUint16(14, DOS_DATE, true);
          view.setUint32(16, crc, true);
          view.setUint32(20, file.data.length, true);
          view.setUint32(24, file.data.length, true);
          view.setUint16(28, name.length, true);
          view.setUint32(42, offset, true);
        }),
        name,
      ]),
    );
    locals.push(local);
    offset += local.length;
  }
  const directory = concat(centrals);
  const end = record(22, view => {
    view.setUint32(0, 0x06054b50, true);
    view.setUint16(8, files.length, true);
    view.setUint16(10, files.length, true);
    view.setUint32(12, directory.length, true);
    view.setUint32(16, offset, true);
  });
  return concat([...locals, directory, end]);
};
