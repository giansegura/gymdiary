import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { RpeCalculator } from './RpeCalculator.tsx';
import { formOf, panel, status } from './testSupport.ts';

const renderEs = () => render(<RpeCalculator lang="es" t={formOf('es', 'rpe')} />);

describe('RpeCalculator', () => {
  it('arranca con 100 x 5 al RPE 8 y una serie de 3 al RPE 9', () => {
    renderEs();
    expect(status()).toBe(
      'Tu 1RM estimado121,5 kgRPE 8 = RIR 2. Repeticiones hasta el fallo: 7.Peso para esa serie107,5 kgRPE 9 = RIR 1. Repeticiones hasta el fallo: 4.',
    );
  });

  it('cada nota va justo debajo de su cifra', () => {
    renderEs();
    const blocks = Array.from(screen.getByRole('status').children).map(block => (block.textContent ?? '').replaceAll('\u00a0', ' '));
    expect(blocks).toHaveLength(2);
    expect(blocks[0]).toBe('Tu 1RM estimado121,5 kgRPE 8 = RIR 2. Repeticiones hasta el fallo: 7.');
    expect(blocks[1]).toBe('Peso para esa serie107,5 kgRPE 9 = RIR 1. Repeticiones hasta el fallo: 4.');
  });

  it('la cifra de repeticiones hasta el fallo no se separa de su texto', () => {
    renderEs();
    expect(screen.getByRole('status').textContent).toContain('fallo:\u00a07.');
  });

  it('dice el límite de 12 antes de chocar con él', () => {
    renderEs();
    expect(screen.getByText(/La calculadora llega hasta 12 repeticiones hasta el fallo/)).toBeTruthy();
  });

  it('si las dos series pasan de 12 el aviso no se repite igual', async () => {
    renderEs();
    const reps = screen.getAllByLabelText('Repeticiones');
    await userEvent.clear(reps[0]);
    await userEvent.type(reps[0], '12');
    await userEvent.clear(reps[1]);
    await userEvent.type(reps[1], '12');
    await userEvent.selectOptions(screen.getAllByLabelText('RPE')[0], '6');
    await userEvent.selectOptions(screen.getAllByLabelText('RPE')[1], '6');
    expect(screen.getAllByText(/Con ese RPE, las repeticiones hasta el fallo pasan de 12/)).toHaveLength(1);
    expect(screen.getByText('Con este RPE también pasan de 12.')).toBeTruthy();
  });

  it('en inglés arranca en libras', () => {
    render(<RpeCalculator lang="en" t={formOf('en', 'rpe')} />);
    expect(status()).toContain('Your estimated 1RM272.5 lb');
  });

  it('el nombre de la herramienta la describe', () => {
    renderEs();
    expect(screen.getByRole('region', { name: 'Calculadora de RPE y RIR' })).toBeTruthy();
  });

  it('cambiar el RPE de la serie cambia el 1RM', async () => {
    renderEs();
    await userEvent.selectOptions(screen.getAllByLabelText('RPE')[0], '10');
    expect(status()).toContain('Tu 1RM estimado115,5 kg');
  });

  it('con una repetición hasta el fallo no hay plural que falle', async () => {
    renderEs();
    const reps = screen.getAllByLabelText('Repeticiones');
    await userEvent.clear(reps[0]);
    await userEvent.type(reps[0], '1');
    await userEvent.selectOptions(screen.getAllByLabelText('RPE')[0], '10');
    expect(panel()).toContain('Repeticiones hasta el fallo: 1.');
  });

  it('el RPE ofrece medios puntos con su RIR', () => {
    renderEs();
    expect(screen.getAllByRole('option', { name: 'RPE 8,5 · RIR 1,5' })).toHaveLength(2);
  });

  it('una coma vale como decimal', async () => {
    renderEs();
    const weight = screen.getByLabelText('Peso (kg)');
    await userEvent.clear(weight);
    await userEvent.type(weight, '102,5');
    expect(status()).toContain('Tu 1RM estimado');
    expect(screen.queryByText('Escribe un peso de 1 como mínimo y de 1000 como máximo.')).toBeNull();
  });

  it('una serie que no vale muestra el mensaje y oculta el resultado', async () => {
    renderEs();
    await userEvent.clear(screen.getByLabelText('Peso (kg)'));
    expect(screen.getByText('Escribe un peso de 1 como mínimo y de 1000 como máximo.')).toBeTruthy();
    expect(panel()).toContain('Completa antes la serie que hiciste.');
    expect(status()).toBe('');
  });

  it('unas repeticiones objetivo que no valen quitan solo el peso objetivo', async () => {
    renderEs();
    const reps = screen.getAllByLabelText('Repeticiones');
    await userEvent.clear(reps[1]);
    await userEvent.type(reps[1], '0');
    expect(screen.getByText('Escribe un número entero de repeticiones, de 1 a 12.')).toBeTruthy();
    expect(status()).toBe('Tu 1RM estimado121,5 kgRPE 8 = RIR 2. Repeticiones hasta el fallo: 7.');
  });

  it('avisa cuando las repeticiones hasta el fallo pasan de 12', async () => {
    renderEs();
    const reps = screen.getAllByLabelText('Repeticiones');
    await userEvent.clear(reps[0]);
    await userEvent.type(reps[0], '12');
    await userEvent.selectOptions(screen.getAllByLabelText('RPE')[0], '6');
    expect(screen.getAllByText('Con ese RPE, las repeticiones hasta el fallo pasan de 12. Elige menos repeticiones o un RPE más alto.')).toHaveLength(1);
    expect(status()).toBe('');
    expect(panel()).not.toContain('Completa antes la serie que hiciste.');
  });

  it('avisa también en la serie que quieres hacer', async () => {
    renderEs();
    const reps = screen.getAllByLabelText('Repeticiones');
    await userEvent.clear(reps[1]);
    await userEvent.type(reps[1], '12');
    await userEvent.selectOptions(screen.getAllByLabelText('RPE')[1], '6');
    expect(screen.getByText('Con ese RPE, las repeticiones hasta el fallo pasan de 12. Elige menos repeticiones o un RPE más alto.')).toBeTruthy();
    expect(status()).toBe('Tu 1RM estimado121,5 kgRPE 8 = RIR 2. Repeticiones hasta el fallo: 7.');
  });

  it('cambiar de unidad convierte el peso y volver lo devuelve', async () => {
    renderEs();
    await userEvent.click(screen.getByRole('button', { name: 'lb' }));
    expect(screen.getByLabelText<HTMLInputElement>('Peso (lb)').value).toBe('220');
    await userEvent.click(screen.getByRole('button', { name: 'kg' }));
    expect(screen.getByLabelText<HTMLInputElement>('Peso (kg)').value).toBe('100');
  });
});
