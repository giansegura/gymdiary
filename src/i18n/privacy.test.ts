import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LANGS } from './langs.ts';
import { messages } from './messages.ts';

const STORAGE_KEY = /\b[A-Z_]+_KEY\s*=\s*'(reps-[a-z-]+)'/g;

const sourceKeys = () =>
  readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter(file => /\.tsx?$/.test(file) && !/\.test\./.test(file))
    .flatMap(file => [...readFileSync(`src/${file}`, 'utf8').matchAll(STORAGE_KEY)].map(match => match[1]));

const listed = (lang: (typeof LANGS)[number]) => messages[lang].privacy.stored.flatMap(row => row.keys);

describe('política de privacidad', () => {
  it('el código declara las claves que se esperan', () => {
    expect(sourceKeys()).toEqual(expect.arrayContaining([
      'reps-plans',
      'reps-sessions',
      'reps-wip',
      'reps-rest',
      'reps-install-hint',
      'reps-version',
      'reps-journal',
      'reps-unit',
      'reps-progress-exercise',
      'reps-lang',
    ]));
  });

  LANGS.forEach(lang => {
    it(`lista en ${lang} cada clave de almacenamiento del código`, () => {
      sourceKeys().forEach(key => expect(listed(lang), `${lang}: ${key}`).toContain(key));
    });

    it(`menciona en ${lang} la copia de datos dañados`, () => {
      expect(listed(lang)).toContain('…-corrupt');
    });
  });

  it('lista las mismas claves, en el mismo orden, en los dos idiomas', () => {
    expect(listed('en')).toEqual(listed('es'));
  });
});
