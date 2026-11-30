import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

describe('styles.css', () => {
  it('no fija en px ninguna letra, interlineado ni cifra: crecen con la letra del navegador', () => {
    const css = readFileSync('src/styles.css', 'utf8');
    expect(css.match(/(font-size|line-height|--number|--rest|font)\s*:\s*[\d.]+px\s*[;}]/g)).toBeNull();
  });
});
