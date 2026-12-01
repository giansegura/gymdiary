import { defaultPlans } from '../data/plan.ts';
import type { Lang } from '../i18n/langs.ts';
import { newAppUrl } from './addresses.ts';
import { createBackup, parseBackup } from './backup.ts';
import { nextColor } from './plan.ts';
import type { Day, ParsedBackup, PlansState, Session } from './types.ts';
import type { Unit } from './units.ts';

export const MOVE_PREFIX = '#move=';
export const MAX_MOVE_URL = 80_000;

const MAX_MOVE_BYTES = 10 * 1024 * 1024;
const GZIP = 'z';
const PLAIN = 'j';
const BASE64URL = /^[A-Za-z0-9_-]+$/;
const CHARS_AT_ONCE = 0x8000;
const PLAIN_COLOR = /^(?:#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})|[a-z]+|(?:rgb|hsl)a?\([\d\s.,%/-]+\))$/i;
const INVALID = { ok: false, reason: 'invalid' } as const;

const toBase64Url = (bytes: Uint8Array) => {
  let binary = '';
  for (let start = 0; start < bytes.length; start += CHARS_AT_ONCE) {
    binary += String.fromCharCode(...bytes.subarray(start, start + CHARS_AT_ONCE));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromBase64Url = (text: string) => {
  if (!BASE64URL.test(text)) throw new SyntaxError('not base64url');
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
};

const tooMuch = () => new RangeError('too much data to move');

const transform = async (bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) => {
  const writer = stream.writable.getWriter();
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  const reader = stream.readable.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_MOVE_BYTES) {
      reader.cancel().catch(() => {});
      throw tooMuch();
    }
    chunks.push(value);
  }
  const result = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    result.set(chunk, offset);
    offset += chunk.length;
  }
  return result;
};

export const encodeMove = async (text: string) => {
  const bytes = new TextEncoder().encode(text);
  if (bytes.length > MAX_MOVE_BYTES) throw tooMuch();
  if (typeof CompressionStream === 'undefined') return `${MOVE_PREFIX}${PLAIN}${toBase64Url(bytes)}`;
  return `${MOVE_PREFIX}${GZIP}${toBase64Url(await transform(bytes, new CompressionStream('gzip')))}`;
};

const unpack = async (format: string, bytes: Uint8Array<ArrayBuffer>) => {
  if (format === PLAIN) return bytes;
  if (format !== GZIP) throw new SyntaxError('unknown format');
  return transform(bytes, new DecompressionStream('gzip'));
};

const withPlainColors = (days: Day[]) => days.reduce<Day[]>(
  (safe, day) => [...safe, PLAIN_COLOR.test(day.color) ? day : { ...day, color: nextColor(safe) }],
  [],
);

const withSafeColors = (state: PlansState): PlansState =>
  ({ ...state, plans: state.plans.map(plan => ({ ...plan, days: withPlainColors(plan.days) })) });

export const decodeMove = async (hash: string): Promise<ParsedBackup> => {
  try {
    if (!hash.startsWith(MOVE_PREFIX)) return INVALID;
    const payload = hash.slice(MOVE_PREFIX.length);
    const bytes = await unpack(payload.charAt(0), fromBase64Url(payload.slice(1)));
    const result = parseBackup(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (result.ok) return { ...result, plans: withSafeColors(result.plans) };
    return result.reason === 'newer' ? result : INVALID;
  } catch {
    return INVALID;
  }
};

type MoveData = { lang: Lang; plans: PlansState; sessions: Session[]; unit: Unit };

export type MoveLink = { kind: 'plain' | 'data' | 'file'; href: string };

const nothingToMove = ({ lang, plans, sessions, unit }: MoveData) =>
  unit === 'kg' && sessions.length === 0 && JSON.stringify(plans) === JSON.stringify(defaultPlans(lang));

export const buildMoveLink = async (data: MoveData): Promise<MoveLink> => {
  const address = newAppUrl(data.lang);
  if (nothingToMove(data)) return { kind: 'plain', href: address };
  try {
    const backup = createBackup(data.plans, data.sessions, new Date(), data.unit);
    const href = `${address}${await encodeMove(JSON.stringify(backup))}`;
    if (href.length <= MAX_MOVE_URL) return { kind: 'data', href };
  } catch (e) {
    console.error(e);
  }
  return { kind: 'file', href: address };
};

export const pendingMove = () => window.gymdiaryMove;

export const forgetMove = () => {
  delete window.gymdiaryMove;
};
