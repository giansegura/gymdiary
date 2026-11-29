import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { messages } from '../i18n/messages.ts';
import type { Day, Session } from '../lib/types.ts';
import type { Unit } from '../lib/units.ts';
import { WorkoutSummary } from './WorkoutSummary.tsx';

const day: Day = {
  id: 'd1',
  label: 'Day 1',
  color: '#22c55e',
  exercises: [{ id: 'squat', name: 'Squat', sets: 1, reps: '8' }],
};

const before = (weight: string): Session[] => [{
  planId: 'p1',
  dayId: 'd1',
  date: '2026-10-01T10:00:00.000Z',
  exercises: { squat: { 1: { weight, reps: '8', done: true } } },
  notes: {},
}];

const renderSummary = (last: string, now: string, unit: Unit = 'kg', lang: 'es' | 'en' = 'en') => {
  window.scrollTo = vi.fn();
  return render(
    <LocaleContext.Provider value={{ lang, unit, t: messages[lang] }}>
      <WorkoutSummary
        day={day}
        workout={{ squat: { 1: { weight: now, reps: '8', done: true } } }}
        sessions={before(last)}
        planId="p1"
        startedAt={Date.now()}
        completed={1}
        total={1}
        onBack={vi.fn()}
        onSave={vi.fn()}
      />
    </LocaleContext.Provider>,
  );
};

const badge = (container: HTMLElement) => container.querySelector('.summary-head .badge')?.textContent ?? null;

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
