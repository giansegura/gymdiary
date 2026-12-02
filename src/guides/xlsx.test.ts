import { describe, expect, it } from 'vitest';
import { LANGS } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { logTemplateXlsx } from './logTemplate.ts';
import { xlsxFile } from './xlsx.ts';

const decoder = new TextDecoder();

const unzip = (zip: Uint8Array) => {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const eocd = zip.length - 22;
  const parts = new Map<string, string>();
  let cursor = view.getUint32(eocd + 16, true);
  for (let index = 0; index < view.getUint16(eocd + 10, true); index += 1) {
    const size = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const name = decoder.decode(zip.subarray(cursor + 46, cursor + 46 + nameLength));
    const start = localOffset + 30 + view.getUint16(localOffset + 26, true);
    parts.set(name, decoder.decode(zip.subarray(start, start + size)));
    cursor += 46 + nameLength;
  }
  return parts;
};

const parse = (xml: string) => new DOMParser().parseFromString(xml, 'application/xml');

const options = { sheetName: 'Registro', header: ['Fecha', 'Peso', 'Notas'], widths: [12, 8, 30] };

describe('xlsxFile', () => {
  const parts = unzip(xlsxFile(options));

  it('lleva las seis partes de un libro mínimo', () => {
    expect([...parts.keys()].sort()).toEqual(
      [
        '[Content_Types].xml',
        '_rels/.rels',
        'xl/_rels/workbook.xml.rels',
        'xl/styles.xml',
        'xl/workbook.xml',
        'xl/worksheets/sheet1.xml',
      ].sort(),
    );
  });

  it('escribe XML bien formado en cada parte', () => {
    for (const xml of parts.values()) {
      const document = parse(xml);
      expect(document.getElementsByTagName('parsererror')).toHaveLength(0);
    }
  });

  it('declara y enlaza cada parte', () => {
    const types = parse(parts.get('[Content_Types].xml') ?? '');
    const overrides = [...types.getElementsByTagName('Override')].map(node => node.getAttribute('PartName'));
    expect(overrides.sort()).toEqual(['/xl/styles.xml', '/xl/workbook.xml', '/xl/worksheets/sheet1.xml']);
    const rootTarget = parse(parts.get('_rels/.rels') ?? '').getElementsByTagName('Relationship')[0].getAttribute('Target');
    expect(parts.has(rootTarget ?? '')).toBe(true);
    const targets = [...parse(parts.get('xl/_rels/workbook.xml.rels') ?? '').getElementsByTagName('Relationship')].map(
      node => node.getAttribute('Target'),
    );
    expect(targets.map(target => parts.has(`xl/${target}`))).toEqual([true, true]);
  });

  it('nombra la hoja y escribe una cabecera en negrita con la primera fila inmovilizada', () => {
    const workbook = parse(parts.get('xl/workbook.xml') ?? '');
    expect(workbook.getElementsByTagName('sheet')[0].getAttribute('name')).toBe('Registro');
    const sheet = parse(parts.get('xl/worksheets/sheet1.xml') ?? '');
    const cells = [...sheet.getElementsByTagName('c')];
    expect(cells.map(cell => cell.textContent)).toEqual(options.header);
    expect(cells.map(cell => cell.getAttribute('s'))).toEqual(['1', '1', '1']);
    expect(cells.map(cell => cell.getAttribute('r'))).toEqual(['A1', 'B1', 'C1']);
    const pane = sheet.getElementsByTagName('pane')[0];
    expect(pane.getAttribute('state')).toBe('frozen');
    expect(pane.getAttribute('ySplit')).toBe('1');
    expect([...sheet.getElementsByTagName('col')].map(col => col.getAttribute('width'))).toEqual(['12', '8', '30']);
  });

  it('escapa el marcado en las etiquetas y en el nombre de la hoja', () => {
    const tricky = unzip(xlsxFile({ sheetName: 'A&B "x"', header: ['<b>&"\''], widths: [10] }));
    const sheet = parse(tricky.get('xl/worksheets/sheet1.xml') ?? '');
    expect(sheet.getElementsByTagName('parsererror')).toHaveLength(0);
    expect(sheet.getElementsByTagName('c')[0].textContent).toBe('<b>&"\'');
    const workbook = parse(tricky.get('xl/workbook.xml') ?? '');
    expect(workbook.getElementsByTagName('sheet')[0].getAttribute('name')).toBe('A&B "x"');
  });
});

describe('logTemplateXlsx', () => {
  it.each(LANGS)('en %s escribe la cabecera con las etiquetas de columns, en orden y en negrita', lang => {
    const parts = unzip(logTemplateXlsx(lang));
    const { columns, sheetName } = messages[lang].pages.logTemplate;
    const sheet = parse(parts.get('xl/worksheets/sheet1.xml') ?? '');
    expect(sheet.getElementsByTagName('parsererror')).toHaveLength(0);
    const cells = [...sheet.getElementsByTagName('c')];
    expect(cells.map(cell => cell.textContent)).toEqual([
      columns.date,
      columns.day,
      columns.exercise,
      columns.set,
      columns.weight,
      columns.unit,
      columns.reps,
      columns.rir,
      columns.notes,
    ]);
    expect(cells.every(cell => cell.getAttribute('s') === '1')).toBe(true);
    expect(parse(parts.get('xl/workbook.xml') ?? '').getElementsByTagName('sheet')[0].getAttribute('name')).toBe(sheetName);
    expect(sheet.getElementsByTagName('col')).toHaveLength(cells.length);
  });
});
