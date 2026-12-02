import { render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { en } from '../i18n/en.ts';
import type { Session } from '../lib/types.ts';
import { ProgressChart } from './ProgressChart.tsx';

const now = new Date(2026, 9, 21, 12);
const exercise = { id: 'e1', name: 'Sentadilla', reps: '8' };

const session = (date: Date, weight: string, reps = '8'): Session => ({
  planId: 'p1',
  dayId: 'd1',
  date: date.toISOString(),
  exercises: { e1: { 1: { weight, reps, done: true } } },
  notes: {},
});

const twoWeeks = [
  session(new Date(2026, 9, 13, 10), '50'),
  session(new Date(2026, 9, 15, 10), '50'),
  session(new Date(2026, 9, 19, 10), '60'),
];

const renderChart = (props: Partial<ComponentProps<typeof ProgressChart>> = {}) => render(
  <ProgressChart
    sessions={twoWeeks}
    plans={[]}
    planId="p1"
    exercise={exercise}
    color="#22c55e"
    period="week"
    metric="volume"
    onPeriodChange={vi.fn()}
    onMetricChange={vi.fn()}
    now={now}
    {...props}
  />,
);

const bars = () => within(screen.getByRole('list', { name: 'Evolución' })).getAllByRole('listitem');

describe('ProgressChart', () => {
  it('muestra el último entreno y lo compara con el anterior', () => {
    renderChart();
    expect(screen.getByText('Última vez · lun 19 oct')).toBeTruthy();
    expect(screen.getByText('480 kg')).toBeTruthy();
    expect(screen.getByText('▲ 80 kg')).toBeTruthy();
    expect(screen.getByText('que la vez anterior')).toBeTruthy();
  });

  it('con peso máximo da el peso del último entreno y su diferencia', () => {
    renderChart({ metric: 'max' });
    expect(screen.getByText('60 kg')).toBeTruthy();
    expect(screen.getByText('▲ 10 kg')).toBeTruthy();
    expect(document.querySelector('.stat .badge')!.textContent).toBe('Récord');
  });

  it('si baja enseña la bajada y no el récord', () => {
    renderChart({ metric: 'max', sessions: [session(new Date(2026, 9, 13, 10), '60'), session(new Date(2026, 9, 19, 10), '50')] });
    expect(screen.getByText('50 kg')).toBeTruthy();
    expect(screen.getByText('▼ 10 kg')).toBeTruthy();
    expect(document.querySelector('.stat .badge')).toBeNull();
  });

  it('cambiar de periodo solo cambia las barras', () => {
    const { rerender } = renderChart();
    const stat = () => document.querySelector('.stat')!.textContent;
    const week = stat();
    rerender(
      <ProgressChart
        sessions={twoWeeks}
        plans={[]}
        planId="p1"
        exercise={exercise}
        color="#22c55e"
        period="month"
        metric="volume"
        onPeriodChange={vi.fn()}
        onMetricChange={vi.fn()}
        now={now}
      />,
    );
    expect(stat()).toBe(week);
    expect(bars()).toHaveLength(6);
  });

  it('pinta 8 barras por semana y 6 por mes', () => {
    const { rerender } = renderChart();
    expect(bars()).toHaveLength(8);
    rerender(
      <ProgressChart
        sessions={twoWeeks}
        plans={[]}
        planId="p1"
        exercise={exercise}
        color="#22c55e"
        period="month"
        metric="volume"
        onPeriodChange={vi.fn()}
        onMetricChange={vi.fn()}
        now={now}
      />,
    );
    expect(bars()).toHaveLength(6);
  });

  it('cada barra lleva su texto dentro para los lectores de pantalla', () => {
    renderChart();
    const items = bars();
    expect(within(items[7]).getByText('Semana del 19 oct: 480 kg')).toBeTruthy();
    expect(within(items[6]).getByText('Semana del 12 oct: 800 kg')).toBeTruthy();
    expect(within(items[5]).getByText('Semana del 5 oct: sin entrenos')).toBeTruthy();
    expect(items.every(item => !item.hasAttribute('aria-label'))).toBe(true);
  });

  it('avisa los cambios de selector', async () => {
    const user = userEvent.setup();
    const onPeriodChange = vi.fn();
    const onMetricChange = vi.fn();
    renderChart({ onPeriodChange, onMetricChange });
    expect(screen.getByRole('button', { name: 'Semana' }).getAttribute('aria-pressed')).toBe('true');
    await user.click(within(screen.getByRole('group', { name: 'Periodo' })).getByRole('button', { name: 'Mes' }));
    await user.click(within(screen.getByRole('group', { name: 'Medida' })).getByRole('button', { name: 'Peso máx.' }));
    expect(onPeriodChange).toHaveBeenCalledWith('month');
    expect(onMetricChange).toHaveBeenCalledWith('max');
  });

  it('sin entrenos esta semana sigue dando el último entreno', () => {
    renderChart({ sessions: twoWeeks.slice(0, 2) });
    expect(screen.getByText('Última vez · jue 15 oct')).toBeTruthy();
    expect(screen.getByText('400 kg')).toBeTruthy();
    expect(screen.getByText('Igual que la vez anterior')).toBeTruthy();
    expect(screen.queryByText(/Sin entrenos/)).toBeNull();
    expect(screen.queryByText(/[▲▼]/)).toBeNull();
  });

  it('sin datos del ejercicio', () => {
    renderChart({ sessions: [] });
    expect(screen.getByText('Aún no hay entrenos guardados de este ejercicio')).toBeTruthy();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('group', { name: 'Periodo' })).toBeTruthy();
  });

  it('si ninguna serie hecha tiene repeticiones lo dice y enseña la sesión para corregirla', async () => {
    const onOpenSession = vi.fn();
    const unfilled = session(new Date(2026, 9, 19, 10), '', '');
    renderChart({ sessions: [unfilled], onOpenSession });
    expect(screen.getByText('Aún no hay series con repeticiones de este ejercicio')).toBeTruthy();
    expect(screen.queryByText('Aún no hay entrenos guardados de este ejercicio')).toBeNull();
    expect(screen.queryByRole('list', { name: 'Evolución' })).toBeNull();
    expect(document.querySelectorAll('.recent-row')).toHaveLength(1);
    const row = screen.getByRole('button', { name: /^lun 19 oct/ });
    await userEvent.setup().click(row);
    expect(onOpenSession).toHaveBeenCalledWith(unfilled, 'e1', row);
  });

  it('sin repeticiones y sin forma de abrirla la sesión se enseña igual', () => {
    renderChart({ sessions: [session(new Date(2026, 9, 19, 10), '60', '')] });
    expect(screen.getByText('Aún no hay series con repeticiones de este ejercicio')).toBeTruthy();
    expect(document.querySelectorAll('div.recent-row')).toHaveLength(1);
    expect(screen.queryByText('Toca una para corregirla.')).toBeNull();
  });

  it('lista las últimas sesiones, la más reciente primero', () => {
    renderChart();
    const rows = [...screen.getByRole('heading', { level: 3, name: 'Últimas sesiones' }).parentElement!.querySelectorAll('.recent-row')];
    expect(rows.map(row => row.textContent)).toEqual(['lun 19 oct60 kg × 8', 'jue 15 oct50 kg × 8', 'mar 13 oct50 kg × 8']);
  });

  it('sin forma de abrirlas las sesiones no son botones', () => {
    renderChart();
    expect(screen.queryByText('Toca una para corregirla.')).toBeNull();
    expect(document.querySelectorAll('button.recent-row')).toHaveLength(0);
    expect(document.querySelectorAll('div.recent-row')).toHaveLength(3);
  });

  it('con forma de abrirlas cada sesión es un botón que da su entreno', async () => {
    const onOpenSession = vi.fn();
    renderChart({ onOpenSession });
    expect(screen.getByText('Toca una para corregirla.')).toBeTruthy();
    const row = screen.getByRole('button', { name: /^jue 15 oct/ });
    await userEvent.setup().click(row);
    expect(onOpenSession).toHaveBeenCalledWith(twoWeeks[1], 'e1', row);
  });

  it('lista dos entrenos con la misma fecha', () => {
    const onOpenSession = vi.fn();
    renderChart({ sessions: [twoWeeks[2], { ...twoWeeks[2] }], onOpenSession });
    expect(document.querySelectorAll('button.recent-row')).toHaveLength(2);
  });

  it('cada barra lleva su valor a la vista', () => {
    renderChart();
    const items = bars();
    expect(items[7].querySelector('.progress-bar-value')!.textContent).toBe('480');
    expect(items[5].querySelector('.progress-bar-value')!.textContent).toBe('');
  });

  it('una sola repetición más va en singular', () => {
    renderChart({
      metric: 'max',
      sessions: [session(new Date(2026, 9, 12, 10), 'PC', '9'), session(new Date(2026, 9, 19, 10), 'PC', '10')],
    });
    expect(screen.getByText('10 reps')).toBeTruthy();
    expect(screen.getByText('▲ 1 rep')).toBeTruthy();
  });

  it('sin entrenos de un ejercicio con peso el botón sigue siendo Peso máx.', () => {
    renderChart({ sessions: [], metric: 'max' });
    expect(screen.getByRole('button', { name: 'Peso máx.' }).getAttribute('aria-pressed')).toBe('true');
    expect(screen.queryByRole('button', { name: 'Mejor serie' })).toBeNull();
  });

  it('sin entrenos de un ejercicio en segundos el botón es Mejor serie', () => {
    renderChart({ sessions: [], metric: 'max', exercise: { id: 'e1', name: 'Plancha', reps: '30-45s' } });
    expect(screen.getByRole('button', { name: 'Mejor serie' })).toBeTruthy();
  });

  it('en repeticiones el segundo botón es Mejor serie', () => {
    renderChart({ sessions: [session(new Date(2026, 9, 19, 10), 'PC', '10')] });
    expect(screen.getByRole('button', { name: 'Mejor serie' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Peso máx.' })).toBeNull();
    expect(screen.getByText('10 reps')).toBeTruthy();
  });
});

describe('ProgressChart · récord', () => {
  const badge = () => document.querySelector('.stat .badge')?.textContent ?? null;

  it('con peso máximo lo enseña junto al cambio', () => {
    renderChart({ metric: 'max' });
    expect(badge()).toBe('Récord');
    expect([...document.querySelector('.stat-line')!.children].map(child => child.className))
      .toEqual(['badge', 'progress-change up']);
  });

  it('con volumen no lo enseña', () => {
    renderChart();
    expect(badge()).toBeNull();
    expect(document.querySelector('.stat-line .progress-change')).toBeTruthy();
  });

  it('sin récord ni cambio no deja una línea vacía', () => {
    renderChart({ metric: 'max', sessions: twoWeeks.slice(2) });
    expect(badge()).toBeNull();
    expect(document.querySelector('.stat-line')).toBeNull();
  });

  it('el primer entreno de un plan duplicado enseña la etiqueta sin línea de diferencia', () => {
    const plan = (id: string, exerciseId: string) => ({
      id,
      name: id,
      days: [{ id: `d-${id}`, label: 'A', color: '#22c55e', exercises: [{ id: exerciseId, name: 'Sentadilla', sets: 1, reps: '8' }] }],
    });
    const old: Session = { ...session(new Date(2026, 9, 12, 10), '60'), names: { e1: 'Sentadilla' } };
    const copy: Session = {
      ...session(new Date(2026, 9, 19, 10), '62.5'),
      planId: 'p2',
      exercises: { x1: { 1: { weight: '62.5', reps: '8', done: true } } },
      names: { x1: 'Sentadilla' },
    };
    renderChart({
      metric: 'max',
      planId: 'p2',
      exercise: { id: 'x1', name: 'Sentadilla', reps: '8' },
      plans: [plan('p1', 'e1'), plan('p2', 'x1')],
      sessions: [old, copy],
    });
    expect(screen.getByText('62,5 kg')).toBeTruthy();
    expect(badge()).toBe('Récord');
    expect(document.querySelector('.progress-change')).toBeNull();
  });

  it('un mejor peso en otro plan con el mismo nombre lo quita', () => {
    const other = {
      id: 'p2',
      name: 'Otro',
      days: [{ id: 'd2', label: 'A', color: '#22c55e', exercises: [{ id: 'x1', name: 'Sentadilla', sets: 1, reps: '8' }] }],
    };
    const better: Session = {
      ...session(new Date(2026, 9, 1, 10), '100'),
      planId: 'p2',
      exercises: { x1: { 1: { weight: '100', reps: '8', done: true } } },
    };
    renderChart({ metric: 'max', plans: [other], sessions: [better, ...twoWeeks] });
    expect(badge()).toBeNull();
  });
});

describe('ProgressChart · en libras', () => {
  const inLb = (props: Partial<ComponentProps<typeof ProgressChart>>) => render(
    <LocaleContext.Provider value={{ lang: 'en', unit: 'lb', t: en }}>
      <ProgressChart
        sessions={[]}
        plans={[]}
        planId="p1"
        exercise={exercise}
        color="#22c55e"
        period="week"
        metric="max"
        onPeriodChange={vi.fn()}
        onMetricChange={vi.fn()}
        now={now}
        {...props}
      />
    </LocaleContext.Provider>,
  );

  it('no marca subida del peso máximo si en lb se ve el mismo número', () => {
    inLb({ sessions: [session(new Date(2026, 9, 13, 10), '60'), session(new Date(2026, 9, 19, 10), '60.4')] });
    expect(screen.getByText('Same as last time')).toBeTruthy();
    expect(screen.getByText('Last time · Mon, Oct 19')).toBeTruthy();
  });

  it('da la diferencia del peso máximo en libras', () => {
    inLb({ sessions: [session(new Date(2026, 9, 13, 10), '60'), session(new Date(2026, 9, 19, 10), '62.5')] });
    expect(screen.getByText('137.5 lb')).toBeTruthy();
    expect(screen.getByText('▲ 5 lb')).toBeTruthy();
    expect(screen.getByText('vs last time')).toBeTruthy();
  });

  it('da la diferencia del volumen en libras', () => {
    inLb({ metric: 'volume', sessions: [session(new Date(2026, 9, 13, 10), '50'), session(new Date(2026, 9, 19, 10), '60')] });
    expect(screen.getByText('1,058.2 lb')).toBeTruthy();
    expect(screen.getByText('▲ 176.4 lb')).toBeTruthy();
    expect(document.querySelector('.stat .badge')).toBeNull();
  });

  it('enseña el récord en inglés', () => {
    inLb({ sessions: [session(new Date(2026, 9, 13, 10), '60'), session(new Date(2026, 9, 19, 10), '62.5')] });
    expect(document.querySelector('.stat .badge')!.textContent).toBe('Record');
  });

  it('en inglés dice que no hay series con repeticiones', () => {
    inLb({ sessions: [session(new Date(2026, 9, 19, 10), '', '')] });
    expect(screen.getByText('No sets with reps for this exercise yet')).toBeTruthy();
    expect(document.querySelectorAll('.recent-row')).toHaveLength(1);
  });

  it('enseña los entrenos apuntados en lb tal como se apuntaron', () => {
    inLb({ sessions: [{ ...session(new Date(2026, 9, 19, 10), '140'), unit: 'lb' }] });
    expect(document.querySelector('.stat-value')!.textContent).toBe('140 lb');
    expect(document.querySelector('.recent-sets')!.textContent).toBe('140 lb × 8');
  });
});

describe('ProgressChart · nivel del título', () => {
  it.each([
    [undefined, 3],
    [2, 2],
    [3, 3],
  ] as const)('con level %s «Últimas sesiones» es un título de nivel %i', (level, expected) => {
    renderChart({ level });
    expect(screen.getByRole('heading', { level: expected, name: 'Últimas sesiones' })).toBeTruthy();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });
});
