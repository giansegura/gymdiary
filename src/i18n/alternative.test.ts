import { describe, expect, it } from 'vitest';
import { PAGES } from '../seo/pages.ts';
import {
  ALTERNATIVE_CHECKED,
  ALTERNATIVE_SOURCES,
  OFFICIAL_HOSTS,
  alternative,
  type SourceId,
} from './alternative.ts';

const claims = [
  ...alternative.rows.flatMap(row => [row.hevy, row.strong]),
  ...alternative.better,
];

const used = new Set(claims.flatMap(claim => claim.sources));

const owner = (id: SourceId) => (id.startsWith('hevy') ? 'hevy' : 'strong');

describe('alternativa a Hevy y Strong', () => {
  it('cada dato de Hevy o de Strong cita al menos una fuente que existe', () => {
    claims.forEach(claim => {
      expect(claim.sources.length, claim.text).toBeGreaterThan(0);
      claim.sources.forEach(id => expect(ALTERNATIVE_SOURCES[id], `${claim.text}: ${id}`).toBeDefined());
    });
  });

  it('cada fila cita a Hevy y a Strong en sus propias fuentes', () => {
    alternative.rows.forEach(row => {
      expect(row.hevy.sources.every(id => owner(id) === 'hevy'), row.topic).toBe(true);
      expect(row.strong.sources.every(id => owner(id) === 'strong'), row.topic).toBe(true);
    });
  });

  it('cada fuente se usa al menos una vez', () => {
    (Object.keys(ALTERNATIVE_SOURCES) as SourceId[]).forEach(id => expect(used.has(id), id).toBe(true));
  });

  it('cada fuente es https y de un dominio oficial', () => {
    Object.entries(ALTERNATIVE_SOURCES).forEach(([id, source]) => {
      const url = new URL(source.href);
      expect(url.protocol, id).toBe('https:');
      expect(OFFICIAL_HOSTS, id).toContain(url.hostname);
    });
  });

  it('las etiquetas de las fuentes son distintas', () => {
    const labels = Object.values(ALTERNATIVE_SOURCES).map(source => source.label);
    expect(new Set(labels).size).toBe(labels.length);
  });

  it('la fecha de comprobación es una fecha válida que no es futura', () => {
    expect(ALTERNATIVE_CHECKED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    const time = Date.parse(`${ALTERNATIVE_CHECKED}T00:00:00Z`);
    expect(Number.isNaN(time)).toBe(false);
    expect(time).toBeLessThanOrEqual(Date.now());
  });

  it('ningún texto está vacío', () => {
    alternative.rows.forEach(row => {
      const own = typeof row.gymdiary === 'function' ? row.gymdiary('Full Body') : row.gymdiary;
      [row.topic, own, row.hevy.text, row.strong.text].forEach(text => expect(text.trim().length).toBeGreaterThan(0));
    });
    [...alternative.why, ...alternative.switchSteps, ...alternative.better.map(item => item.text)].forEach(text =>
      expect(text.trim().length).toBeGreaterThan(0),
    );
  });

  it('el titular cabe en la imagen para compartir', () => {
    expect(alternative.headline.length).toBeLessThanOrEqual(80);
  });

  it('los enlaces a páginas propias apuntan a páginas que existen y llevan etiqueta', () => {
    const links = alternative.rows.flatMap(row => (row.link ? [row.link] : []));
    expect(links.length).toBeGreaterThan(0);
    links.forEach(link => {
      expect(PAGES.map(entry => entry.id)).toContain(link.page);
      expect(link.label.length).toBeGreaterThan(0);
    });
  });

  it('la calculadora de discos no se da por inexistente', () => {
    const plates = alternative.rows.find(row => row.topic === 'Plate calculator');
    expect(plates?.gymdiary).not.toBe('Not included.');
    expect(plates?.link?.page).toBe('plates');
  });
});
