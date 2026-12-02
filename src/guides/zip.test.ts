import { crc32 } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { storedZip } from './zip.ts';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

const files = [
  { name: 'a.txt', data: encoder.encode('hola') },
  { name: 'dir/b.xml', data: encoder.encode('<b>adiós ñ</b>') },
  { name: 'empty', data: new Uint8Array() },
];

const readZip = (zip: Uint8Array) => {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const eocd = zip.length - 22;
  expect(view.getUint32(eocd, true)).toBe(0x06054b50);
  const count = view.getUint16(eocd + 10, true);
  const directorySize = view.getUint32(eocd + 12, true);
  const directoryOffset = view.getUint32(eocd + 16, true);
  expect(directoryOffset + directorySize).toBe(eocd);
  let cursor = directoryOffset;
  return Array.from({ length: count }, () => {
    expect(view.getUint32(cursor, true)).toBe(0x02014b50);
    const crc = view.getUint32(cursor + 16, true);
    const compressed = view.getUint32(cursor + 20, true);
    const size = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(zip.subarray(cursor + 46, cursor + 46 + nameLength));
    cursor += 46 + nameLength;
    expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
    expect(view.getUint16(localOffset + 8, true)).toBe(0);
    expect(view.getUint32(localOffset + 14, true)).toBe(crc);
    const localName = view.getUint16(localOffset + 26, true);
    const start = localOffset + 30 + localName;
    expect(compressed).toBe(size);
    return { name, crc, data: zip.slice(start, start + size) };
  });
};

describe('storedZip', () => {
  it('escribe cada archivo con su nombre, sus bytes y su CRC-32', () => {
    const entries = readZip(storedZip(files));
    expect(entries.map(entry => entry.name)).toEqual(files.map(file => file.name));
    entries.forEach((entry, index) => {
      expect(entry.data).toEqual(files[index].data);
      expect(entry.crc).toBe(crc32(files[index].data));
    });
  });

  it('da los mismos bytes en cada llamada', () => {
    expect(storedZip(files)).toEqual(storedZip(files));
  });

  it('escribe el registro final aunque no haya archivos', () => {
    expect(readZip(storedZip([]))).toEqual([]);
  });
});
