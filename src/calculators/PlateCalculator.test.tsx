import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { PlateCalculator } from './PlateCalculator.tsx';
import { formOf, status } from './testSupport.ts';

const renderEs = () => render(<PlateCalculator lang="es" t={formOf('es', 'plates')} />);

const type = async (label: string, value: string) => {
  const input = screen.getByLabelText(label);
  await userEvent.clear(input);
  await userEvent.type(input, value);
};

describe('PlateCalculator', () => {
  it('arranca con 100 kg en una barra de 20 kg', () => {
    renderEs();
    expect(status()).toBe('Por cada lado25 + 15 kg');
  });

  it('en inglés arranca con 225 lb en una barra de 45 lb', () => {
    render(<PlateCalculator lang="en" t={formOf('en', 'plates')} />);
    expect(status()).toBe('Per side45 + 45 lb');
  });

  it('el nombre de la herramienta la describe', () => {
    renderEs();
    expect(screen.getByRole('region', { name: 'Calculadora de discos' })).toBeTruthy();
  });

  it('una coma vale como decimal', async () => {
    renderEs();
    await type('Peso total en la barra (kg)', '102,5');
    expect(status()).toContain('25 + 15 + 1,25 kg');
  });

  it('quitar un disco recalcula', async () => {
    renderEs();
    const fifteen = screen.getByRole('button', { name: '15' });
    expect(fifteen.getAttribute('aria-pressed')).toBe('true');
    await userEvent.click(fifteen);
    expect(fifteen.getAttribute('aria-pressed')).toBe('false');
    expect(status()).toContain('20 + 20 kg');
    await userEvent.click(fifteen);
    expect(status()).toContain('25 + 15 kg');
  });

  it('si no sale exacto da la carga de abajo y la de arriba dentro de la región que se anuncia', async () => {
    renderEs();
    await type('Peso total en la barra (kg)', '101');
    expect(status()).toContain('Con esos discos no sale exacto. Lo más cercano:');
    expect(status()).toContain('Por debajo: 100 kg · Por cada lado: 25 + 15 kg');
    expect(status()).toContain('Por encima: 102,5 kg · Por cada lado: 25 + 15 + 1,25 kg');
  });

  it('si el total es menos que la barra, lo dice', async () => {
    renderEs();
    await type('Peso total en la barra (kg)', '15');
    expect(status()).toContain('Ese total es menos de lo que pesa la barra: 20 kg');
  });

  it('con el total igual a la barra, solo la barra', async () => {
    renderEs();
    await type('Peso total en la barra (kg)', '20');
    expect(status()).toContain('Solo la barra, sin discos.');
  });

  it('una barra de 15 kg cambia el reparto', async () => {
    renderEs();
    await userEvent.selectOptions(screen.getByLabelText('Barra'), '1');
    expect(status()).toContain('Por cada lado25 + 15 + 2,5 kg');
  });

  it('otra barra pide su peso sin enseñar un error antes de escribir', async () => {
    renderEs();
    await userEvent.selectOptions(screen.getByLabelText('Barra'), 'other');
    const bar = screen.getByLabelText('Peso de la barra (kg)');
    expect(status()).toBe('');
    expect(screen.queryByText('Escribe el peso de la barra: 0 o más y menos de 1000.')).toBeNull();
    expect(bar.getAttribute('aria-invalid')).toBeNull();
    await userEvent.type(bar, '10');
    expect(status()).toContain('Por cada lado25 + 20 kg');
  });

  it('otra barra con un peso que no vale muestra el mensaje', async () => {
    renderEs();
    await userEvent.selectOptions(screen.getByLabelText('Barra'), 'other');
    await userEvent.type(screen.getByLabelText('Peso de la barra (kg)'), '1000');
    expect(screen.getByText('Escribe el peso de la barra: 0 o más y menos de 1000.')).toBeTruthy();
    expect(status()).toBe('');
  });

  it('un total que no vale muestra el mensaje y oculta el resultado', async () => {
    renderEs();
    await type('Peso total en la barra (kg)', '2000');
    expect(screen.getByText('Escribe un peso total mayor que 0 y de 1000 como máximo.')).toBeTruthy();
    expect(status()).toBe('');
  });

  it('sin una carga mayor dentro del límite lo dice con la unidad elegida', async () => {
    renderEs();
    for (const plate of ['20', '15', '10', '5', '2,5', '1,25']) {
      await userEvent.click(screen.getByRole('button', { name: plate }));
    }
    await type('Peso total en la barra (kg)', '999');
    expect(status()).toContain('Por encima: no hay una carga mayor dentro del límite de 1000 kg.');
  });

  it('cambiar de unidad convierte el peso y trae los discos de libras', async () => {
    renderEs();
    await userEvent.click(screen.getByRole('button', { name: '15' }));
    await userEvent.click(screen.getByRole('button', { name: 'lb' }));
    expect(screen.getByLabelText<HTMLInputElement>('Peso total en la barra (lb)').value).toBe('220');
    expect(screen.getAllByRole('button', { name: /^(45|35|25|10|5|2,5)$/ })).toHaveLength(6);
    expect(status()).toContain('Por cada lado45 + 35 + 5 + 2,5 lb');
  });

  it('el total convertido se redondea a una carga que se pueda montar y volver devuelve el original', async () => {
    render(<PlateCalculator lang="en" t={formOf('en', 'plates')} />);
    await userEvent.click(screen.getByRole('button', { name: 'kg' }));
    expect(screen.getByLabelText<HTMLInputElement>('Total weight on the bar (kg)').value).toBe('102.5');
    await userEvent.click(screen.getByRole('button', { name: 'lb' }));
    expect(screen.getByLabelText<HTMLInputElement>('Total weight on the bar (lb)').value).toBe('225');
  });

  it('pulsar la unidad que ya está elegida no devuelve los discos quitados', async () => {
    renderEs();
    const fifteen = screen.getByRole('button', { name: '15' });
    await userEvent.click(fifteen);
    await userEvent.click(screen.getByRole('button', { name: 'kg' }));
    expect(fifteen.getAttribute('aria-pressed')).toBe('false');
    expect(status()).toContain('20 + 20 kg');
  });
});
