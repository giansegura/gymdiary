import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OtherWindow } from './OtherWindow.tsx';

describe('OtherWindow', () => {
  it('explica que gymdiary está en otra ventana y ofrece usarla aquí', async () => {
    const onUseHere = vi.fn();
    render(<OtherWindow onUseHere={onUseHere} />);
    expect(screen.getByRole('heading', { name: 'gymdiary está abierta en otra ventana' })).toBeTruthy();
    expect(screen.getByText(/No se pierde nada de lo guardado, tampoco un entreno a medias\./)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Usar aquí' }));
    expect(onUseHere).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });
});
