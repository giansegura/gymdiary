import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routinePlan } from '../data/routines.ts';
import { RoutineView } from './RoutineView.tsx';

beforeEach(() => {
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('RoutineView', () => {
  it('enseña el nombre, los entrenos con sus ejercicios y el botón de usar', async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const onUse = vi.fn();
    render(<RoutineView plan={routinePlan('upper-lower', 'es')} onBack={onBack} onUse={onUse} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Torso-Pierna' })).toBeTruthy();
    expect(screen.getByText('4 entrenos · te toca el siguiente al último que hagas')).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 2 }).map(h => h.textContent)).toEqual(['Torso A', 'Pierna A', 'Torso B', 'Pierna B']);
    expect(screen.getByText('Press de banca')).toBeTruthy();
    expect(screen.getByText('3 × 10/pierna')).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(14);
    await user.click(screen.getByRole('button', { name: 'Rutinas' }));
    await user.click(screen.getByRole('button', { name: 'Usar esta rutina' }));
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onUse).toHaveBeenCalledTimes(1);
    expect(window.scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('el botón se tiñe con el color del primer entreno', () => {
    const { container } = render(<RoutineView plan={routinePlan('push-pull-legs', 'es')} onBack={vi.fn()} onUse={vi.fn()} />);
    expect((container.querySelector('.routine-foot') as HTMLElement).style.getPropertyValue('--accent')).toBe('#22c55e');
  });
});
