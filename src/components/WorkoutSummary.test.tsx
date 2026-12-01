import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { messages } from '../i18n/messages.ts';
import type { Day, Plan, Session, SetEntry } from '../lib/types.ts';
import type { Unit } from '../lib/units.ts';
import { WorkoutSummary } from './WorkoutSummary.tsx';

const day: Day = {
  id: 'd1',
  label: 'Day 1',
  color: '#22c55e',
  exercises: [{ id: 'squat', name: 'Squat', sets: 1, reps: '8' }],
};

const done = (weight: string, reps = '8'): SetEntry => ({ weight, reps, done: true });

const logged = (set: SetEntry, date = '2026-10-01', planId = 'p1', exerciseId = 'squat'): Session => ({
  planId,
  dayId: 'd1',
  date: `${date}T10:00:00.000Z`,
  exercises: { [exerciseId]: { 1: set } },
  notes: {},
});

const before = (weight: string): Session[] => [logged(done(weight))];

type Options = {
  sessions: Session[];
  now: SetEntry;
  second?: SetEntry;
  unit?: Unit;
  lang?: 'es' | 'en';
  startedAt?: number;
  plans?: Plan[];
};

const renderWith = ({ sessions, now, second, unit = 'kg', lang = 'en', startedAt = Date.now(), plans = [] }: Options) => {
  window.scrollTo = vi.fn();
  return render(
    <LocaleContext.Provider value={{ lang, unit, t: messages[lang] }}>
      <WorkoutSummary
        day={day}
        workout={{ squat: Object.fromEntries([now, ...(second ? [second] : [])].map((set, i) => [i + 1, set])) }}
        sessions={sessions}
        plans={plans}
        planId="p1"
        startedAt={startedAt}
        completed={1}
        total={1}
        onBack={vi.fn()}
        onSave={vi.fn()}
      />
    </LocaleContext.Provider>,
  );
};

const renderSummary = (last: string, now: string, unit: Unit = 'kg', lang: 'es' | 'en' = 'en', startedAt = Date.now()) =>
  renderWith({ sessions: before(last), now: done(now), unit, lang, startedAt });

const badge = (container: HTMLElement) => container.querySelector('.summary-head .badge.outline')?.textContent ?? null;

const record = (container: HTMLElement) => container.querySelector('.summary-head .badge:not(.outline)')?.textContent ?? null;

const badges = (container: HTMLElement) =>
  [...container.querySelectorAll('.summary-head .badge')].map(element => element.textContent);

describe('WorkoutSummary · subidas', () => {
  it('no enseña una subida de menos de 0,1 kg', () => {
    expect(badge(renderSummary('62.5', '62.504').container)).toBeNull();
  });

  it('enseña una subida de 0,1 kg', () => {
    expect(badge(renderSummary('62.5', '62.6').container)).toBe('+0.1 kg');
  });

  it('repetir lo mismo no es una subida', () => {
    expect(badge(renderSummary('62.5', '62.5').container)).toBeNull();
  });

  it('no enseña «+0 lb» al repetir en lb lo que se ve', () => {
    expect(badge(renderSummary('60', '60.100989', 'lb').container)).toBeNull();
  });

  it('no enseña una subida negativa al repetir en kg lo que vino de lb', () => {
    expect(badge(renderSummary('60.781378', '60.9').container)).toBeNull();
  });

  it.each([
    ['lb', '60.5', '60.37314445'],
    ['kg', '60.4', '60.25974635'],
  ] as const)('en %s no enseña una subida si el peso ha bajado', (unit, last, now) => {
    expect(badge(renderSummary(last, now, unit).container)).toBeNull();
  });

  it('en español usa la coma', () => {
    expect(badge(renderSummary('60', '62.5', 'kg', 'es').container)).toBe('+2,5 kg');
  });

  it('en lb enseña la subida en lb', () => {
    expect(badge(renderSummary('62.5', '65', 'lb').container)).toBe('+5 lb');
  });
});

describe('WorkoutSummary · récord', () => {
  it.each([
    ['es', ['Récord', '+2,5 kg']],
    ['en', ['Record', '+2.5 kg']],
  ] as const)('en %s pone «Récord» delante de la subida', (lang, texts) => {
    expect(badges(renderSummary('60', '62.5', 'kg', lang).container)).toEqual(texts);
  });

  it('en lb marca el récord', () => {
    expect(badges(renderSummary('62.5', '65', 'lb').container)).toEqual(['Record', '+5 lb']);
  });

  it('la primera vez no hay ninguna etiqueta', () => {
    const { container } = renderWith({ sessions: [], now: done('62.5') });
    expect(badges(container)).toEqual([]);
    expect(container.querySelector('.badges')).toBeNull();
  });

  it('subir respecto a la última vez sin pasar el mejor enseña solo la subida', () => {
    const sessions = [logged(done('70'), '2026-09-01'), logged(done('60'))];
    expect(badges(renderWith({ sessions, now: done('65') }).container)).toEqual(['+5 kg']);
  });

  it('con peso corporal una repetición más es récord, sin subida', () => {
    const { container } = renderWith({ sessions: [logged(done('PC', '10'))], now: done('PC', '11') });
    expect(record(container)).toBe('Record');
    expect(badge(container)).toBeNull();
  });

  it.each([
    ['5', '12', 'Record'],
    ['5', '10', null],
  ])('con %s kg sin récord y %s reps con peso corporal tras 10, la etiqueta es %s', (weight, reps, text) => {
    const sessions = [logged(done('PC', '10'), '2026-09-01'), logged(done('10', '5'))];
    const { container } = renderWith({ sessions, now: done('PC', reps), second: done(weight, '5') });
    expect(record(container)).toBe(text);
  });

  it('un mejor peso de otro plan con el mismo nombre lo quita', () => {
    const other: Plan = {
      id: 'p2',
      name: 'Otro',
      days: [{ id: 'd2', label: 'A', color: '#22c55e', exercises: [{ id: 'x1', name: 'squat', sets: 1, reps: '8' }] }],
    };
    const sessions = [logged(done('100'), '2026-09-01', 'p2', 'x1'), logged(done('60'))];
    const { container } = renderWith({ sessions, now: done('62.5'), plans: [other] });
    expect(record(container)).toBeNull();
    expect(badge(container)).toBe('+2.5 kg');
  });

  it('una serie hecha sin repeticiones no es récord', () => {
    expect(record(renderWith({ sessions: before('60'), now: done('80', '') }).container)).toBeNull();
  });
});

describe('WorkoutSummary · guardado', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const startedAt = new Date(2026, 10, 29, 10).getTime();

  const renderOffer = (lang: 'es' | 'en', savedAt: number) => {
    window.scrollTo = vi.fn();
    const onInstall = vi.fn();
    const onLater = vi.fn();
    const view = render(
      <LocaleContext.Provider value={{ lang, unit: 'kg', t: messages[lang] }}>
        <WorkoutSummary
          day={day}
          workout={{ squat: { 1: done('62.5') } }}
          sessions={before('60')}
          plans={[]}
          planId="p1"
          startedAt={startedAt}
          completed={1}
          total={1}
          savedAt={savedAt}
          onInstall={onInstall}
          onLater={onLater}
        />
      </LocaleContext.Provider>,
    );
    return { ...view, onInstall, onLater };
  };

  const renderSaved = (lang: 'es' | 'en', savedAt = startedAt + 48 * 60_000 + 12_000) => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(savedAt);
    return renderOffer(lang, savedAt);
  };

  it.each([
    ['es', 'Entreno guardado', 'Ten gymdiary a mano', 'Se abre como una app y funciona sin conexión.', 'Instalar la app', 'Ahora no'],
    ['en', 'Workout saved', 'Keep gymdiary handy', 'It opens like an app and works offline.', 'Install the app', 'Not now'],
  ] as const)('en %s enseña la oferta encima de la lista y solo sus dos botones', (lang, title, offer, text, install, later) => {
    const { onInstall, onLater } = renderSaved(lang);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeTruthy();
    const aside = screen.getByRole('complementary', { name: offer });
    expect(aside.textContent).toContain(text);
    expect(aside.nextElementSibling!.className).toBe('summary-list');
    expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual([install, later]);
    screen.getByRole('button', { name: install }).click();
    expect(onInstall).toHaveBeenCalledOnce();
    expect(onLater).not.toHaveBeenCalled();
    screen.getByRole('button', { name: later }).click();
    expect(onLater).toHaveBeenCalledOnce();
  });

  it('durante medio segundo la oferta no hace caso al toque', () => {
    vi.useFakeTimers();
    renderOffer('es', startedAt + 60_000);
    const offer = screen.getByRole('complementary');
    expect(offer.classList.contains('guarded')).toBe(true);
    act(() => { vi.advanceTimersByTime(499); });
    expect(offer.classList.contains('guarded')).toBe(true);
    act(() => { vi.advanceTimersByTime(1); });
    expect(offer.classList.contains('guarded')).toBe(false);
  });

  it('lleva el foco al título', () => {
    renderSaved('es');
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 1 }));
  });

  it('conserva las series hechas, el récord y la subida', () => {
    const { container } = renderSaved('es');
    expect(container.querySelector('.tile-value')!.textContent).toBe('1/1');
    expect(badges(container)).toEqual(['Récord', '+2,5 kg']);
  });

  it('el tiempo queda parado en el momento de guardar', () => {
    renderSaved('es');
    expect(screen.getByRole('timer').textContent).toBe('48:12');
    expect(vi.getTimerCount()).toBe(0);
    act(() => { vi.advanceTimersByTime(60_000); });
    expect(screen.getByRole('timer').textContent).toBe('48:12');
  });

  it('pasadas 6 horas no enseña el tiempo total', () => {
    const { container } = renderSaved('es', startedAt + 6 * 3600_000 + 1000);
    expect(screen.queryByRole('timer')).toBeNull();
    expect(container.querySelectorAll('.tile')).toHaveLength(1);
  });

  it('antes de guardar no hay oferta ni se mueve el foco', () => {
    renderSummary('60', '60', 'kg', 'es');
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).hasAttribute('tabindex')).toBe(false);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('WorkoutSummary · fecha y tiempo', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const summaryAt = (now: Date, startedAt: Date, lang: 'es' | 'en' = 'es') => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] });
    vi.setSystemTime(now);
    return renderSummary('60', '60', 'kg', lang, startedAt.getTime());
  };

  it.each([
    ['es', 'Day 1 · sábado 28 nov'],
    ['en', 'Day 1 · Saturday, Nov 28'],
  ] as const)('en %s lleva la fecha del día en que empezó', (lang, text) => {
    const { container } = summaryAt(new Date(2026, 10, 29, 0, 30), new Date(2026, 10, 28, 23, 30), lang);
    expect(container.querySelector('.kicker')!.textContent).toBe(text);
    expect(screen.getByRole('timer').textContent).toBe('1:00:00');
  });

  it('con 6 horas justas enseña el tiempo', () => {
    summaryAt(new Date(2026, 10, 29, 16), new Date(2026, 10, 29, 10));
    expect(screen.getByRole('timer', { name: 'Tiempo total' }).textContent).toBe('6:00:00');
  });

  it('el tiempo sigue corriendo y se quita al pasar las 6 horas', () => {
    const { container } = summaryAt(new Date(2026, 10, 29, 15, 59, 58), new Date(2026, 10, 29, 10));
    expect(screen.getByRole('timer').textContent).toBe('5:59:58');
    act(() => { vi.advanceTimersByTime(2000); });
    expect(screen.getByRole('timer').textContent).toBe('6:00:00');
    act(() => { vi.advanceTimersByTime(1000); });
    expect(screen.queryByRole('timer')).toBeNull();
    expect(container.querySelectorAll('.tile')).toHaveLength(1);
  });

  it('pasadas 6 horas no enseña el tiempo total', () => {
    const { container } = summaryAt(new Date(2026, 10, 29, 16, 0, 1), new Date(2026, 10, 29, 10));
    expect(screen.queryByRole('timer')).toBeNull();
    expect(screen.queryByText('tiempo total')).toBeNull();
    expect(container.querySelectorAll('.tile')).toHaveLength(1);
    expect(screen.getByText('series hechas')).toBeTruthy();
  });
});

describe('WorkoutSummary · cifras que no caben', () => {
  const classes = (element: Element) => [...element.classList].filter(name => name !== 'tile-value');

  it.each([
    [3599, []],
    [3600, ['long']],
    [3905, ['long']],
  ])('con %i segundos el tiempo se marca así: %j', (seconds, expected) => {
    renderSummary('60', '60', 'kg', 'en', Date.now() - seconds * 1000);
    expect(classes(screen.getByRole('timer', { name: 'Total time' }))).toEqual(expected);
  });

  it.each([
    [15, 15, []],
    [9, 105, []],
    [10, 105, ['wide']],
    [100, 105, ['wide']],
  ])('con %i de %i series se marcan así: %j', (completed, total, expected) => {
    window.scrollTo = vi.fn();
    render(
      <WorkoutSummary
        day={day}
        workout={{ squat: { 1: done('60') } }}
        sessions={[]}
        plans={[]}
        planId="p1"
        startedAt={Date.now()}
        completed={completed}
        total={total}
        onBack={vi.fn()}
        onSave={vi.fn()}
      />,
    );
    expect(classes(screen.getByText(`${completed}/${total}`))).toEqual(expected);
  });
});
