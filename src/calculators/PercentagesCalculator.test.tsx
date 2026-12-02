import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PercentagesCalculator } from './PercentagesCalculator.tsx';
import { formOf } from './testSupport.ts';

const renderEs = () => render(<PercentagesCalculator lang="es" t={formOf('es', 'percentages')} />);

const row = (percent: string) => within(screen.getByRole('row', { name: new RegExp(`^${percent}`) }));

const cells = (percent: string) => row(percent).getAllByRole('cell').map(cell => cell.textContent);

describe('PercentagesCalculator', () => {
  it('arranca con la tabla de un 1RM de 100 kg', () => {
    renderEs();
    expect(screen.getAllByRole('row')).toHaveLength(12);
    expect(cells('80')).toEqual(['80', '8']);
    expect(cells('70')).toEqual(['70', 'Más de 12']);
  });

  it('en español el porcentaje lleva espacio duro y en inglés no', () => {
    renderEs();
    expect(screen.getByRole('rowheader', { name: '80 %' })).toBeTruthy();
    render(<PercentagesCalculator lang="en" t={formOf('en', 'percentages')} />);
    expect(screen.getByRole('rowheader', { name: '80%' })).toBeTruthy();
  });

  it('en inglés arranca en libras', () => {
    render(<PercentagesCalculator lang="en" t={formOf('en', 'percentages')} />);
    expect(screen.getByLabelText<HTMLInputElement>('Your 1RM (lb)').value).toBe('300');
    expect(cells('80%')).toEqual(['240', '8']);
  });

  it('el nombre de la herramienta la describe', () => {
    renderEs();
    expect(screen.getByRole('region', { name: 'Calculadora de porcentajes del 1RM' })).toBeTruthy();
  });

  it('escribir otro 1RM recalcula y redondea a discos', async () => {
    renderEs();
    const input = screen.getByLabelText('Tu 1RM (kg)');
    await userEvent.clear(input);
    await userEvent.type(input, '143,5');
    expect(cells('80')[0]).toBe('115');
    expect(cells('95')[0]).toBe('137,5');
  });

  it('no enseña ceros cuando el 1RM es muy pequeño', async () => {
    renderEs();
    const input = screen.getByLabelText('Tu 1RM (kg)');
    await userEvent.clear(input);
    await userEvent.type(input, '1');
    expect(cells('100')[0]).toBe('—');
  });

  it('un 1RM que no vale muestra el mensaje y quita la tabla', async () => {
    renderEs();
    const input = screen.getByLabelText('Tu 1RM (kg)');
    await userEvent.clear(input);
    expect(screen.getByText('Escribe un peso de 1 como mínimo y de 1000 como máximo.')).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('cambiar de unidad convierte el 1RM y volver lo devuelve', async () => {
    renderEs();
    await userEvent.click(screen.getByRole('button', { name: 'lb' }));
    expect(screen.getByLabelText<HTMLInputElement>('Tu 1RM (lb)').value).toBe('220');
    await userEvent.click(screen.getByRole('button', { name: 'kg' }));
    expect(screen.getByLabelText<HTMLInputElement>('Tu 1RM (kg)').value).toBe('100');
  });
});
