import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { messages } from '../i18n/messages.ts';
import { Routines } from './Routines.tsx';

const props = (extra: Partial<ComponentProps<typeof Routines>> = {}): ComponentProps<typeof Routines> => ({
  from: 'first',
  days: 3,
  onDaysChange: vi.fn(),
  onUse: vi.fn(),
  onView: vi.fn(),
  onCreate: vi.fn(),
  onImport: vi.fn(),
  ...extra,
});

const renderRoutines = (extra: Partial<ComponentProps<typeof Routines>> = {}) => render(<Routines {...props(extra)} />);

afterEach(() => {
  vi.restoreAllMocks();
});

const cards = () => screen.getAllByRole('region').map(card => card.getAttribute('aria-label'));

describe('Routines · primera vez', () => {
  it('enseña la marca, la línea de entrada, los días y las tres rutinas', () => {
    renderRoutines();
    expect(screen.getByText('gymdiary')).toBeTruthy();
    expect(screen.getByText('Apunta tus series. La próxima vez verás lo que levantaste.')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: '¿Cuántos días entrenas?' })).toBeTruthy();
    expect(within(screen.getByRole('group', { name: 'Días a la semana' })).getAllByRole('button').map(b => b.textContent))
      .toEqual(['2', '3', '4', '5', '6']);
    expect(screen.getByRole('button', { name: '3' }).getAttribute('aria-pressed')).toBe('true');
    expect(cards()).toEqual(['Full Body', 'Torso-Pierna', 'Push-Pull-Legs']);
    expect(screen.getByRole('button', { name: 'Crear la mía' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tengo una copia' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Planes' })).toBeNull();
  });

  it('marca como recomendada la primera y le da el botón destacado', () => {
    renderRoutines();
    const first = screen.getByRole('region', { name: 'Full Body' });
    expect(within(first).getByText('Recomendada')).toBeTruthy();
    expect(first.className).toContain('active');
    expect(within(first).getByRole('button', { name: 'Usar esta rutina: Full Body' }).className).toContain('solid');
    expect(screen.getAllByText('Recomendada')).toHaveLength(1);
  });

  it.each([
    [2, 'Full Body'],
    [3, 'Full Body'],
    [4, 'Torso-Pierna'],
    [5, 'Push-Pull-Legs'],
    [6, 'Push-Pull-Legs'],
  ])('con %i días recomienda %s', (days, name) => {
    renderRoutines({ days });
    expect(cards()[0]).toBe(name);
    expect(within(screen.getByRole('region', { name })).getByText('Recomendada')).toBeTruthy();
    expect(screen.getByRole('button', { name: String(days) }).getAttribute('aria-pressed')).toBe('true');
  });

  it('cada día avisa del cambio', async () => {
    const onDaysChange = vi.fn();
    renderRoutines({ onDaysChange });
    await userEvent.setup().click(screen.getByRole('button', { name: '5' }));
    expect(onDaysChange).toHaveBeenCalledWith(5);
  });

  it('cuenta los entrenos de cada rutina', () => {
    renderRoutines();
    expect(within(screen.getByRole('region', { name: 'Full Body' })).getByText('3 entrenos que rotan')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Torso-Pierna' })).getByText('4 entrenos que rotan')).toBeTruthy();
    expect(within(screen.getByRole('region', { name: 'Push-Pull-Legs' })).getByText('Empuje · Tirón · Pierna')).toBeTruthy();
  });

  it('usar, ver y crear llaman a su callback', async () => {
    const user = userEvent.setup();
    const onUse = vi.fn();
    const onView = vi.fn();
    const onCreate = vi.fn();
    renderRoutines({ onUse, onView, onCreate });
    await user.click(screen.getByRole('button', { name: 'Usar esta rutina: Torso-Pierna' }));
    await user.click(screen.getByRole('button', { name: 'Ver Push-Pull-Legs' }));
    await user.click(screen.getByRole('button', { name: 'Crear la mía' }));
    expect(onUse).toHaveBeenCalledWith('upper-lower');
    expect(onView).toHaveBeenCalledWith('push-pull-legs');
    expect(onCreate).toHaveBeenCalledTimes(1);
  });

  it('Tengo una copia sube el archivo elegido', () => {
    const onImport = vi.fn();
    const { container } = renderRoutines({ onImport });
    const file = new File(['{}'], 'copia.json', { type: 'application/json' });
    fireEvent.change(container.querySelector('input[type="file"]')!, { target: { files: [file] } });
    expect(onImport).toHaveBeenCalledWith(file);
  });

  it('enseña el aviso que llega, solo en la primera vez', () => {
    renderRoutines({ notice: <p>Nos mudamos</p> });
    expect(screen.getByText('Nos mudamos')).toBeTruthy();
  });
});

describe('Routines · marca', () => {
  it('en el navegador es un enlace a la portada', () => {
    renderRoutines();
    expect(screen.getByRole('link', { name: 'gymdiary' }).getAttribute('href')).toBe('/es/');
  });

  it('en inglés lleva a /en/', () => {
    render(
      <LocaleContext.Provider value={{ lang: 'en', unit: 'kg', t: messages.en }}>
        <Routines {...props()} />
      </LocaleContext.Provider>,
    );
    expect(screen.getByRole('link', { name: 'gymdiary' }).getAttribute('href')).toBe('/en/');
  });

  it('en la app instalada no es un enlace', () => {
    const original = window.matchMedia.bind(window);
    vi.spyOn(window, 'matchMedia').mockImplementation(query => (query === '(display-mode: standalone)' ? { ...original(query), matches: true } : original(query)));
    renderRoutines();
    expect(screen.queryByRole('link', { name: 'gymdiary' })).toBeNull();
    expect(screen.getByText('gymdiary').tagName).toBe('P');
  });
});

describe('Routines · desde Planes', () => {
  it('vuelve a Planes y no tiene ni la línea de entrada ni Tengo una copia', async () => {
    const onBack = vi.fn();
    const { container } = renderRoutines({ from: 'plans', onBack, onImport: undefined, notice: <p>Nos mudamos</p> });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Planes' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(screen.queryByText('gymdiary')).toBeNull();
    expect(screen.queryByText('Apunta tus series. La próxima vez verás lo que levantaste.')).toBeNull();
    expect(screen.queryByText('Nos mudamos')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tengo una copia' })).toBeNull();
    expect(container.querySelector('input[type="file"]')).toBeNull();
    expect(screen.getByRole('button', { name: 'Crear la mía' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1, name: '¿Cuántos días entrenas?' })).toBeTruthy();
  });
});

describe('Routines · en inglés', () => {
  it('usa los textos en inglés', () => {
    render(
      <LocaleContext.Provider value={{ lang: 'en', unit: 'kg', t: messages.en }}>
        <Routines {...props({ days: 4 })} />
      </LocaleContext.Provider>,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'How many days do you train?' })).toBeTruthy();
    expect(cards()).toEqual(['Upper/Lower', 'Full Body', 'Push/Pull/Legs']);
    expect(within(screen.getByRole('region', { name: 'Upper/Lower' })).getByText('Recommended')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Use this routine: Upper/Lower' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'View Full Body' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'I have a backup' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Create my own' })).toBeTruthy();
  });
});
