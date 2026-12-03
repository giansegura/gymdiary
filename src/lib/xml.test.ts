import { describe, expect, it } from 'vitest';
import { escapeXml } from './xml.ts';

describe('escapeXml', () => {
  it('escapa los cinco caracteres que rompen un texto o un atributo', () => {
    expect(escapeXml(`a&b<c>d"e'f`)).toBe('a&amp;b&lt;c&gt;d&quot;e&apos;f');
  });

  it('no toca una dirección normal', () => {
    expect(escapeXml('https://gymdiary.pages.dev/es/')).toBe('https://gymdiary.pages.dev/es/');
  });

  it('no deja que un valor cierre el atributo', () => {
    expect(escapeXml('/app/"onload="x')).not.toContain('"');
  });
});
