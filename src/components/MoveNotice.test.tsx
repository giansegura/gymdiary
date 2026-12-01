import { randomBytes } from 'node:crypto';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultPlans } from '../data/plan.ts';
import { LocaleContext } from '../i18n/context.ts';
import type { Lang } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { decodeMove } from '../lib/move.ts';
import type { Session } from '../lib/types.ts';
import type { Unit } from '../lib/units.ts';
import { MoveNotice } from './MoveNotice.tsx';

const session = (note = ''): Session => ({
  planId: 'plan1',
  dayId: 'day1',
  date: '2026-11-23T18:00:00.000Z',
  exercises: { squat: { 1: { weight: '60', reps: '8', done: true } } },
  notes: note ? { squat: note } : {},
  unit: 'kg',
});

type Options = { unit?: Unit; onExport?: () => void };

const noticeIn = (lang: Lang, sessions: Session[], { unit = 'kg', onExport = vi.fn() }: Options = {}) => (
  <LocaleContext.Provider value={{ lang, unit, t: messages[lang] }}>
    <MoveNotice plans={defaultPlans(lang)} sessions={sessions} onExport={onExport} />
  </LocaleContext.Provider>
);

const renderNotice = (lang: Lang, sessions: Session[], options?: Options) => render(noticeIn(lang, sessions, options));

const notice = () => document.querySelector<HTMLAnchorElement>('a.move')!;

const ready = () => waitFor(() => {
  const href = notice().getAttribute('href');
  expect(href).toBeTruthy();
  return href!;
});

describe('MoveNotice', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mientras prepara los datos no enlaza a ningún sitio', async () => {
    renderNotice('es', [session()]);
    expect(notice().hasAttribute('href')).toBe(false);
    expect(screen.queryByRole('link')).toBeNull();
    await ready();
  });

  it.each([
    ['es', 'Nos mudamos', 'Abre la nueva app con tus datos. Aquí no se borra nada.'],
    ['en', "We've moved", 'Open the new app with your data. Nothing is deleted here.'],
  ] as const)('en %s enlaza la app nueva con los datos, en la misma pestaña', async (lang, title, text) => {
    renderNotice(lang, [session()], { unit: 'lb' });
    const href = await ready();
    const link = screen.getByRole('link', { name: new RegExp(title) });
    expect(link.textContent).toBe(`${title}${text}`);
    expect(link.hasAttribute('target')).toBe(false);
    expect(href.startsWith(`https://gymdiary.pages.dev/app/${lang}/#move=`)).toBe(true);
    expect(await decodeMove(new URL(href).hash)).toMatchObject({ ok: true, sessions: [session()], unit: 'lb' });
  });

  it.each([
    ['es', 'Abre la nueva app en gymdiary.pages.dev.'],
    ['en', 'Open the new app at gymdiary.pages.dev.'],
  ] as const)('sin nada que llevar en %s enlaza sin datos', async (lang, text) => {
    renderNotice(lang, []);
    expect(await ready()).toBe(`https://gymdiary.pages.dev/app/${lang}/`);
    expect(screen.getByRole('link').textContent).toContain(text);
  });

  it.each(['es', 'en'] as const)('en %s elegir libras sin tener entrenos enlaza con los datos', async (lang) => {
    renderNotice(lang, [], { unit: 'lb' });
    const href = await ready();
    expect(href.startsWith(`https://gymdiary.pages.dev/app/${lang}/#move=`)).toBe(true);
    expect(await decodeMove(new URL(href).hash)).toMatchObject({ ok: true, sessions: [], unit: 'lb' });
  });

  it.each([
    ['es', "Tus datos no caben en el enlace. Exporta una copia e impórtala en la nueva app.", 'Exportar copia', 'Abrir la nueva app'],
    ['en', "Your data doesn't fit in the link. Export a backup and import it in the new app.", 'Export backup', 'Open the new app'],
  ] as const)('si los datos no caben en %s ofrece la copia en archivo', async (lang, text, exportName, openName) => {
    const onExport = vi.fn();
    renderNotice(lang, [session(randomBytes(90_000).toString('base64'))], { onExport });
    expect(await screen.findByText(text)).toBeTruthy();
    expect(screen.getByRole('link', { name: openName }).getAttribute('href')).toBe(`https://gymdiary.pages.dev/app/${lang}/`);
    expect(screen.queryByRole('heading')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: exportName }));
    expect(onExport).toHaveBeenCalledTimes(1);
  });

  it('si los datos cambian el enlace se rehace', async () => {
    const { rerender } = renderNotice('es', []);
    expect(await ready()).toBe('https://gymdiary.pages.dev/app/es/');
    rerender(noticeIn('es', [session()]));
    await waitFor(() => expect(notice().getAttribute('href')).toContain('#move='));
  });

  it('no toca el almacenamiento', async () => {
    localStorage.setItem('reps-sessions', '[]');
    const set = vi.spyOn(localStorage, 'setItem');
    const remove = vi.spyOn(localStorage, 'removeItem');
    const get = vi.spyOn(localStorage, 'getItem');
    renderNotice('es', [session()]);
    expect(await ready()).toContain('#move=');
    expect([set.mock.calls, remove.mock.calls, get.mock.calls]).toEqual([[], [], []]);
    localStorage.clear();
  });
});
