import { randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultPlans } from '../data/plan.ts';
import { PALETTE } from './plan.ts';
import { createBackup } from './backup.ts';
import { MAX_MOVE_URL, buildMoveLink, decodeMove, encodeMove, forgetMove, pendingMove } from './move.ts';
import type { PlansState, Session } from './types.ts';

const plans: PlansState = {
  activePlanId: 'p1',
  plans: [{
    id: 'p1',
    name: 'Torso — Pierna «ñ» 💪',
    days: [{ id: 'd1', label: 'Día 1', color: '#22c55e', exercises: [{ id: 'e1', name: 'Press', sets: 3, reps: '8' }] }],
  }],
};

const session = (note: string): Session => ({
  planId: 'p1',
  dayId: 'd1',
  date: '2026-11-23T18:00:00.000Z',
  exercises: { e1: { 1: { weight: '62.5', reps: '8', done: true } } },
  notes: { e1: note },
  unit: 'lb',
  names: { e1: 'Press' },
});

const sessions = [session('Más despacio: ¿subo? 🙂')];

const backup = createBackup(plans, sessions, new Date('2026-11-26T10:00:00.000Z'), 'lb');

const text = JSON.stringify(backup);

const received = { ok: true, plans, sessions, unit: 'lb' };

const linkOf = (format: string, bytes: Uint8Array) => `#move=${format}${Buffer.from(bytes).toString('base64url')}`;

const gzipped = (content: string) => linkOf('z', gzipSync(content));

const plain = (content: string) => linkOf('j', Buffer.from(content));

const bytesOf = (hash: string) => Buffer.from(hash.slice('#move=z'.length), 'base64url');

const brokenName = (content: string) => {
  const bytes = Buffer.from(content);
  bytes[bytes.indexOf('Torso')] = 0xff;
  return bytes;
};

const withoutCompression = () => {
  vi.stubGlobal('CompressionStream', undefined);
  vi.stubGlobal('DecompressionStream', undefined);
};

describe('encodeMove y decodeMove', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('comprime con gzip y solo usa caracteres de base64url', async () => {
    const hash = await encodeMove(text);
    expect(hash).toMatch(/^#move=z[A-Za-z0-9_-]+$/);
    expect(gunzipSync(bytesOf(hash)).toString()).toBe(text);
    expect(await decodeMove(hash)).toEqual(received);
  });

  it('sin CompressionStream viaja sin comprimir y se lee igual', async () => {
    withoutCompression();
    const hash = await encodeMove(text);
    expect(hash).toMatch(/^#move=j[A-Za-z0-9_-]+$/);
    expect(bytesOf(hash).toString()).toBe(text);
    expect(await decodeMove(hash)).toEqual(received);
  });

  it('lee lo que comprime otro codificador', async () => {
    expect(await decodeMove(gzipped(text))).toEqual(received);
  });

  it('aguanta datos de cientos de miles de caracteres', async () => {
    const long = createBackup(plans, [session(randomBytes(150_000).toString('base64'))], new Date(), 'kg');
    const content = JSON.stringify(long);
    expect(await decodeMove(await encodeMove(content))).toMatchObject({ ok: true, sessions: long.sessions });
    withoutCompression();
    expect(await decodeMove(await encodeMove(content))).toMatchObject({ ok: true, sessions: long.sessions });
  });

  it('migra una copia de una versión anterior como al importar un archivo', async () => {
    const old = JSON.stringify({
      app: 'reps',
      version: 1,
      plans,
      sessions: [{ dayId: 'd1', date: '2026-10-01T10:00:00.000Z', exercises: { e1: { 1: { weight: '60', reps: '8', done: true } } } }],
    });
    expect(await decodeMove(gzipped(old))).toMatchObject({
      ok: true,
      sessions: [{ planId: 'p1', unit: 'kg', notes: {}, names: { e1: 'Press' } }],
    });
  });

  it.each([
    ['vacío', '#move='],
    ['sin datos', '#move=z'],
    ['de otro formato', `#move=x${Buffer.from(text).toString('base64url')}`],
    ['con caracteres que no son base64url', `${plain(text)}%20`],
    ['con relleno', `${plain(text)}=`],
    ['basura', '#move=zAAAA'],
    ['cortado', gzipped(text).slice(0, -12)],
    ['cortado sin comprimir', plain(text).slice(0, -12)],
    ['gzip dicho sin comprimir', linkOf('j', gzipSync(text))],
    ['sin comprimir dicho gzip', linkOf('z', Buffer.from(text))],
    ['con un byte que no es UTF-8 dentro de un nombre', linkOf('j', brokenName(text))],
    ['JSON que no es una copia', gzipped('{"hola":1}')],
    ['un archivo de plan', gzipped(JSON.stringify({ app: 'reps', kind: 'plan', version: 3, plan: plans.plans[0] }))],
    ['entrenos inválidos', gzipped(JSON.stringify({ ...backup, sessions: [null] }))],
    ['otro enlace', `#otro=${gzipped(text).slice('#move='.length)}`],
  ])('rechaza un enlace %s', async (_, hash) => {
    expect(await decodeMove(hash)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('rechaza un enlace comprimido y alterado', async () => {
    const bytes = bytesOf(gzipped(text));
    bytes[Math.floor(bytes.length / 2)] ^= 0xff;
    expect(await decodeMove(linkOf('z', bytes))).toEqual({ ok: false, reason: 'invalid' });
  });

  const coloured = (colors: string[]): PlansState => ({
    activePlanId: 'p1',
    plans: [{ id: 'p1', name: 'Colores', days: colors.map((color, i) => ({ id: `d${i}`, label: `Día ${i}`, color, exercises: [] })) }],
  });

  const colorsAfterMoving = async (colors: string[]) => {
    const result = await decodeMove(gzipped(JSON.stringify({ ...backup, plans: coloured(colors), sessions: [] })));
    if (!result.ok) throw new Error(result.reason);
    return result.plans.plans[0].days.map(day => day.color);
  };

  it('deja como están los colores normales', async () => {
    const colors = [
      ...PALETTE, '#abc', '#ABCD', '#AABBCCDD', 'red', 'RebeccaPurple', 'transparent',
      'rgb(1, 2, 3)', 'rgba(0,0,0,.5)', 'RGB(10% 20% 30% / 50%)', 'hsl(120 50% 50%)', 'hsla(-120, 50%, 50%, 0.5)',
    ];
    expect(await colorsAfterMoving(colors)).toEqual(colors);
  });

  it.each([
    'url(https://example.invalid/x.png)',
    'URL("x.png")',
    '#fff url(x.png)',
    'red url(x.png)',
    'rgb(0 0 0) url(x.png)',
    'rgb(url(x.png))',
    'image-set("x.png" 1x)',
    '-webkit-image-set(url(x.png) 1x)',
    'var(--otro)',
    '\\75rl(x.png)',
    'u\\rl(x.png)',
    'linear-gradient(red, blue)',
    'red;background-image:url(x.png)',
    'red\nurl(x.png)',
    '#ab',
    '#abcde',
    '#abcdeff',
    '#abcdefabc',
    '',
  ])('cambia el color %j por uno de la paleta', async (color) => {
    expect(await colorsAfterMoving([color])).toEqual([PALETTE[0]]);
  });

  it('da a cada color cambiado uno que no use un día anterior, siempre el mismo', async () => {
    const colors = [PALETTE[0], 'url(a)', PALETTE[2], 'url(b)'];
    const safe = [PALETTE[0], PALETTE[1], PALETTE[2], PALETTE[3]];
    expect(await colorsAfterMoving(colors)).toEqual(safe);
    expect(await colorsAfterMoving(colors)).toEqual(safe);
  });

  it('distingue los datos de una versión más nueva', async () => {
    expect(await decodeMove(gzipped(JSON.stringify({ ...backup, version: 99 })))).toEqual({ ok: false, reason: 'newer' });
  });

  it('no descomprime más de 10 MB', async () => {
    const huge = JSON.stringify({ ...backup, padding: 'a'.repeat(10 * 1024 * 1024) });
    expect(await decodeMove(gzipped(huge))).toEqual({ ok: false, reason: 'invalid' });
  });

  it('no codifica lo que luego no podría leer', async () => {
    await expect(encodeMove('a'.repeat(10 * 1024 * 1024 + 1))).rejects.toThrow(RangeError);
  });

  it('rechaza un enlace gzip en un navegador que no puede descomprimir', async () => {
    const hash = gzipped(text);
    withoutCompression();
    expect(await decodeMove(hash)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('buildMoveLink', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const fresh = (lang: 'es' | 'en') => ({ lang, plans: defaultPlans(lang), sessions: [], unit: 'kg' as const });

  it.each(['es', 'en'] as const)('sin nada que llevar en %s enlaza la app nueva sin datos', async (lang) => {
    expect(await buildMoveLink(fresh(lang))).toEqual({ kind: 'plain', href: `https://gymdiary.pages.dev/app/${lang}/` });
  });

  it.each(['es', 'en'] as const)('en %s elegir libras sin tener entrenos también se lleva', async (lang) => {
    const link = await buildMoveLink({ ...fresh(lang), unit: 'lb' });
    expect(link.kind).toBe('data');
    expect(await decodeMove(new URL(link.href).hash))
      .toEqual({ ok: true, plans: defaultPlans(lang), sessions: [], unit: 'lb' });
  });

  it.each([
    ['un plan cambiado', { ...fresh('es'), plans }],
    ['el plan de ejemplo en el otro idioma', { ...fresh('es'), plans: defaultPlans('en') }],
    ['un entreno', { ...fresh('es'), sessions }],
  ])('con %s los datos van detrás de la almohadilla', async (_, data) => {
    const link = await buildMoveLink(data);
    const url = new URL(link.href);
    expect(link.kind).toBe('data');
    expect(`${url.origin}${url.pathname}`).toBe('https://gymdiary.pages.dev/app/es/');
    expect(url.search).toBe('');
    expect(link.href).not.toContain('?');
    expect(await decodeMove(url.hash)).toMatchObject({ ok: true, plans: data.plans, unit: 'kg' });
  });

  it('lleva los entrenos, el idioma pedido y la unidad', async () => {
    const link = await buildMoveLink({ lang: 'en', plans, sessions, unit: 'lb' });
    const url = new URL(link.href);
    expect(url.pathname).toBe('/app/en/');
    expect(await decodeMove(url.hash)).toEqual(received);
  });

  it('si el enlace pasa de 80 000 caracteres manda a la copia en archivo', async () => {
    const big = [session(randomBytes(90_000).toString('base64'))];
    expect(await buildMoveLink({ lang: 'es', plans, sessions: big, unit: 'kg' }))
      .toEqual({ kind: 'file', href: 'https://gymdiary.pages.dev/app/es/' });
  });

  it('el límite cuenta el enlace entero', async () => {
    withoutCompression();
    const sized = (length: number) => buildMoveLink({ lang: 'es', plans, sessions: [session('a'.repeat(length))], unit: 'kg' });
    const base = (await sized(0)).href.length;
    const fits = Math.floor((MAX_MOVE_URL - base) * 3 / 4) - 3;
    const under = await sized(fits);
    expect(under.kind).toBe('data');
    expect(under.href.length).toBeGreaterThan(MAX_MOVE_URL - 16);
    expect(under.href.length).toBeLessThanOrEqual(MAX_MOVE_URL);
    expect((await sized(fits + 12)).kind).toBe('file');
  });

  it('si no se puede codificar manda a la copia en archivo', async () => {
    vi.stubGlobal('CompressionStream', class { constructor() { throw new Error('sin memoria'); } });
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await buildMoveLink({ lang: 'es', plans, sessions, unit: 'kg' })).kind).toBe('file');
    expect(log).toHaveBeenCalled();
  });
});

describe('pendingMove y forgetMove', () => {
  afterEach(() => {
    delete window.gymdiaryMove;
  });

  it('guardan en memoria el enlace recibido hasta olvidarlo', () => {
    expect(pendingMove()).toBeUndefined();
    window.gymdiaryMove = '#move=zAAAA';
    expect(pendingMove()).toBe('#move=zAAAA');
    expect(pendingMove()).toBe('#move=zAAAA');
    forgetMove();
    expect(pendingMove()).toBeUndefined();
    expect('gymdiaryMove' in window).toBe(false);
  });
});
