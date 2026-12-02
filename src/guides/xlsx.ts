import { escapeXml } from '../lib/xml.ts';
import { storedZip } from './zip.ts';

export type XlsxOptions = { sheetName: string; header: readonly string[]; widths: readonly number[] };

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const RELS = 'http://schemas.openxmlformats.org/package/2006/relationships';
const OFFICE_RELS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const SHEET_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const columnLetter = (index: number) => String.fromCharCode(65 + index);

const contentTypes = () =>
  `${XML}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  `<Override PartName="/xl/workbook.xml" ContentType="${SHEET_TYPE}.sheet.main+xml"/>` +
  `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${SHEET_TYPE}.worksheet+xml"/>` +
  `<Override PartName="/xl/styles.xml" ContentType="${SHEET_TYPE}.styles+xml"/>` +
  '</Types>';

const rootRels = () =>
  `${XML}<Relationships xmlns="${RELS}">` +
  `<Relationship Id="rId1" Type="${OFFICE_RELS}/officeDocument" Target="xl/workbook.xml"/>` +
  '</Relationships>';

const workbook = (sheetName: string) =>
  `${XML}<workbook xmlns="${MAIN}" xmlns:r="${OFFICE_RELS}">` +
  `<sheets><sheet name="${escapeXml(sheetName)}" sheetId="1" r:id="rId1"/></sheets>` +
  '</workbook>';

const workbookRels = () =>
  `${XML}<Relationships xmlns="${RELS}">` +
  `<Relationship Id="rId1" Type="${OFFICE_RELS}/worksheet" Target="worksheets/sheet1.xml"/>` +
  `<Relationship Id="rId2" Type="${OFFICE_RELS}/styles" Target="styles.xml"/>` +
  '</Relationships>';

const styles = () =>
  `${XML}<styleSheet xmlns="${MAIN}">` +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="2">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '</cellXfs>' +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  '</styleSheet>';

const worksheet = (header: readonly string[], widths: readonly number[]) => {
  const columns = widths
    .map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`)
    .join('');
  const cells = header
    .map(
      (label, index) =>
        `<c r="${columnLetter(index)}1" s="1" t="inlineStr"><is><t>${escapeXml(label)}</t></is></c>`,
    )
    .join('');
  return (
    `${XML}<worksheet xmlns="${MAIN}">` +
    '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    `<cols>${columns}</cols>` +
    `<sheetData><row r="1">${cells}</row></sheetData>` +
    '</worksheet>'
  );
};

export const xlsxFile = ({ sheetName, header, widths }: XlsxOptions): Uint8Array<ArrayBuffer> => {
  const encoder = new TextEncoder();
  const part = (name: string, content: string) => ({ name, data: encoder.encode(content) });
  return storedZip([
    part('[Content_Types].xml', contentTypes()),
    part('_rels/.rels', rootRels()),
    part('xl/workbook.xml', workbook(sheetName)),
    part('xl/_rels/workbook.xml.rels', workbookRels()),
    part('xl/styles.xml', styles()),
    part('xl/worksheets/sheet1.xml', worksheet(header, widths)),
  ]);
};
