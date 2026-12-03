import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { downloadRawData } from './rescue.ts';
import { shareOrDownload } from './share.ts';

vi.mock('./share.ts', () => ({ shareOrDownload: vi.fn(() => Promise.resolve('downloaded')) }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 3, 10));
  localStorage.setItem('reps-plans', '{"activePlanId":"p1","plans":[]}');
  localStorage.setItem('otra-clave', 'no es de la app');
});

afterEach(() => {
  vi.useRealTimers();
  localStorage.clear();
  vi.clearAllMocks();
});

describe('downloadRawData', () => {
  it('descarga un archivo de rescate con el nombre de gymdiary y solo los datos de la app', async () => {
    downloadRawData();
    const file = vi.mocked(shareOrDownload).mock.calls[0][0];
    expect(file.name).toBe('gymdiary-rescate-2026-12-03.json');
    expect(file.type).toBe('application/json');
    expect(JSON.parse(await file.text())).toEqual({ 'reps-plans': '{"activePlanId":"p1","plans":[]}' });
  });
});
