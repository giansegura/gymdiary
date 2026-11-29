import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from './test.js';

const assets = path.join(import.meta.dirname, '..', 'dist', 'assets');

const LOOKBEHIND = /\(\?<[=!]/;

test('el código publicado no lleva expresiones que impidan arrancar en un iPhone con iOS 15', () => {
  const scripts = fs.readdirSync(assets).filter(name => name.endsWith('.js'));
  expect(scripts.length).toBeGreaterThan(0);
  expect(scripts.filter(name => LOOKBEHIND.test(fs.readFileSync(path.join(assets, name), 'utf8')))).toEqual([]);
});
