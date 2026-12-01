import { randomBytes } from 'node:crypto';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defaultPlans } from '../data/plan.ts';
import { LocaleContext } from '../i18n/context.ts';
import type { Lang } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { buildMoveLink, decodeMove } from '../lib/move.ts';
import type { PlansState, Session } from '../lib/types.ts';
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

  type Inputs = { lang: Lang; unit: Unit; plans: PlansState; sessions: Session[] };

  const noticeWith = ({ lang, unit, plans, sessions }: Inputs) => (
    <LocaleContext.Provider value={{ lang, unit, t: messages[lang] }}>
      <MoveNotice plans={plans} sessions={sessions} onExport={vi.fn()} />
    </LocaleContext.Provider>
  );

  const start = (sessions: Session[] = [session()]): Inputs =>
    ({ lang: 'es', unit: 'kg', plans: defaultPlans('es'), sessions });

  const big = () => [session(randomBytes(90_000).toString('base64'))];

  const card = () => document.querySelector('.move.too-big');

  it.each<[string, Partial<Inputs>]>([
    ['los entrenos', { sessions: [session('otro')] }],
    ['los planes', { plans: defaultPlans('en') }],
    ['la unidad', { unit: 'lb' }],
    ['el idioma', { lang: 'en' }],
  ])('al cambiar %s el enlace anterior no se puede abrir hasta que está el nuevo', async (_, change) => {
    const first = start();
    const second = { ...first, ...change };
    const { rerender } = render(noticeWith(first));
    const before = await ready();
    rerender(noticeWith(second));
    expect(notice().hasAttribute('href')).toBe(false);
    expect(screen.queryByRole('link')).toBeNull();
    const after = await ready();
    expect(after).not.toBe(before);
    expect(new URL(after).pathname).toBe(`/app/${second.lang}/`);
    expect(await decodeMove(new URL(after).hash))
      .toMatchObject({ ok: true, plans: second.plans, sessions: second.sessions, unit: second.unit });
  });

  it('si se vuelve a pintar con los mismos datos el enlace sigue ahí', async () => {
    const inputs = start();
    const { rerender } = render(noticeWith(inputs));
    const before = await ready();
    rerender(noticeWith({ ...inputs }));
    expect(notice().getAttribute('href')).toBe(before);
  });

  it('mientras rehace el enlace no cambia el texto', async () => {
    const empty = start([]);
    const { rerender } = render(noticeWith(empty));
    await ready();
    const shown = notice().textContent;
    expect(shown).toContain('Abre la nueva app en gymdiary.pages.dev.');
    rerender(noticeWith({ ...empty, sessions: [session()] }));
    expect(notice().hasAttribute('href')).toBe(false);
    expect(notice().textContent).toBe(shown);
    await ready();
    expect(notice().textContent).toContain('Abre la nueva app con tus datos.');
  });

  it.each<[string, () => Session[]]>([
    ['siguen sin caber', big],
    ['ya caben', () => [session()]],
  ])('si no cabían y los nuevos datos %s, el aviso grande no parpadea mientras rehace el enlace', async (_, next) => {
    const tooBig = start(big());
    const { rerender } = render(noticeWith(tooBig));
    await screen.findByRole('button', { name: 'Exportar copia' });
    const before = card();
    rerender(noticeWith({ ...tooBig, lang: 'en', sessions: next() }));
    expect(card()).toBe(before);
    expect(screen.getByRole('button', { name: 'Export backup' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open the new app' }).getAttribute('href'))
      .toBe('https://gymdiary.pages.dev/app/en/');
  });

  it('si los nuevos datos ya caben acaba enlazándolos', async () => {
    const tooBig = start(big());
    const { rerender } = render(noticeWith(tooBig));
    await screen.findByRole('button', { name: 'Exportar copia' });
    rerender(noticeWith({ ...tooBig, sessions: [session()] }));
    await waitFor(() => expect(card()).toBeNull());
    expect(await ready()).toContain('#move=');
  });

  it('un enlace que termina de prepararse tarde no pisa al actual', async () => {
    const first = start();
    const slow = { ...first, sessions: [session(randomBytes(2_000_000).toString('base64'))] };
    const { rerender } = render(noticeWith(first));
    await ready();
    rerender(noticeWith(slow));
    rerender(noticeWith({ ...first, sessions: [] }));
    expect(await ready()).toBe('https://gymdiary.pages.dev/app/es/');
    await act(async () => {
      expect((await buildMoveLink(slow)).kind).toBe('file');
    });
    expect(card()).toBeNull();
    expect(notice().getAttribute('href')).toBe('https://gymdiary.pages.dev/app/es/');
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
