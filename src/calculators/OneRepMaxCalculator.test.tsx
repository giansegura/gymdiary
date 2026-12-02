import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { OneRepMaxCalculator } from './OneRepMaxCalculator.tsx';
import { formOf, panel, status } from './testSupport.ts';

const renderEs = () => render(<OneRepMaxCalculator lang="es" t={formOf('es', 'oneRepMax')} />);

const input = (label: string) => screen.getByLabelText<HTMLInputElement>(label);

describe('OneRepMaxCalculator', () => {
  it('arranca con un ejemplo ya calculado', () => {
    renderEs();
    expect(status()).toContain('115,5 kg');
    expect(panel()).toContain('Según la fórmula, entre 112,5 kg y 119 kg');
  });

  it('en inglés arranca en libras', () => {
    render(<OneRepMaxCalculator lang="en" t={formOf('en', 'oneRepMax')} />);
    expect(status()).toContain('260 lb');
    expect(input('Weight (lb)').value).toBe('225');
  });

  it('solo la cifra principal está en la región que se anuncia', () => {
    renderEs();
    expect(status()).toBe('1RM estimado · Press de banca115,5 kg');
    expect(screen.getByRole('status').querySelector('table')).toBeNull();
    expect(screen.getByRole('table')).toBeTruthy();
  });

  it('el nombre de la herramienta la describe', () => {
    renderEs();
    expect(screen.getByRole('region', { name: 'Calculadora de 1RM' })).toBeTruthy();
  });

  it('escribir cambia el resultado', async () => {
    renderEs();
    const weight = input('Peso (kg)');
    await userEvent.clear(weight);
    await userEvent.type(weight, '120');
    expect(status()).toContain('138,5 kg');
  });

  it('una coma vale como decimal', async () => {
    renderEs();
    const weight = input('Peso (kg)');
    await userEvent.clear(weight);
    await userEvent.type(weight, '62,5');
    expect(status()).toContain('72 kg');
  });

  it('una repetición da el mismo peso', async () => {
    renderEs();
    const reps = input('Repeticiones');
    await userEvent.clear(reps);
    await userEvent.type(reps, '1');
    expect(status()).toContain('100 kg');
    expect(panel()).toContain('Según la fórmula, entre 100 kg y 100 kg');
  });

  it('un peso que no vale muestra el mensaje y oculta el resultado', async () => {
    renderEs();
    const weight = input('Peso (kg)');
    await userEvent.clear(weight);
    await userEvent.type(weight, 'abc');
    const message = 'Escribe un peso de 1 como mínimo y de 1000 como máximo.';
    expect(screen.getByText(message)).toBeTruthy();
    expect(weight.getAttribute('aria-invalid')).toBe('true');
    expect(document.getElementById(weight.getAttribute('aria-describedby') ?? '')?.textContent).toBe(message);
    expect(status()).toBe('');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('un peso por debajo de 1 no vale', async () => {
    renderEs();
    const weight = input('Peso (kg)');
    await userEvent.clear(weight);
    await userEvent.type(weight, '0,5');
    expect(status()).toBe('');
  });

  it('unas repeticiones que no valen muestran el mensaje', async () => {
    renderEs();
    const reps = input('Repeticiones');
    await userEvent.clear(reps);
    await userEvent.type(reps, '13');
    expect(screen.getByText('Escribe un número entero de repeticiones, de 1 a 12.')).toBeTruthy();
    expect(status()).toBe('');
    await userEvent.clear(reps);
    await userEvent.type(reps, '2,5');
    expect(status()).toBe('');
  });

  it('cambiar de unidad convierte lo escrito con la lógica de la app', async () => {
    renderEs();
    await userEvent.click(screen.getByRole('button', { name: 'lb' }));
    expect(input('Peso (lb)').value).toBe('220');
    expect(status()).toContain('255 lb');
  });

  it('ir y volver de unidad devuelve lo que se había escrito', async () => {
    renderEs();
    await userEvent.selectOptions(screen.getByLabelText('Ejercicio'), 'pullup');
    const body = input('Tu peso corporal (kg)');
    await userEvent.clear(body);
    await userEvent.type(body, '80');
    await userEvent.click(screen.getByRole('button', { name: 'lb' }));
    expect(input('Tu peso corporal (lb)').value).toBe('176,4');
    await userEvent.click(screen.getByRole('button', { name: 'kg' }));
    expect(input('Tu peso corporal (kg)').value).toBe('80');
    expect(input('Lastre (kg)').value).toBe('20');
    expect(status()).toContain('+35,5 kg');
  });

  it('pulsar la unidad que ya está elegida no cambia nada', async () => {
    renderEs();
    const weight = input('Peso (kg)');
    await userEvent.clear(weight);
    await userEvent.type(weight, '102,5');
    await userEvent.click(screen.getByRole('button', { name: 'kg' }));
    expect(input('Peso (kg)').value).toBe('102,5');
  });

  it('con dominadas pide peso corporal y lastre y da el lastre máximo', async () => {
    renderEs();
    await userEvent.selectOptions(screen.getByLabelText('Ejercicio'), 'pullup');
    expect(screen.queryByLabelText('Peso (kg)')).toBeNull();
    expect(input('Tu peso corporal (kg)').value).toBe('80');
    expect(input('Lastre (kg)').value).toBe('20');
    expect(status()).toContain('Lastre máximo estimado · Dominadas con lastre');
    expect(status()).toContain('+35,5 kg');
    expect(panel()).toContain('Peso total, cuerpo y lastre: 115,5 kg');
  });

  it('el lastre no puede ser negativo', async () => {
    renderEs();
    await userEvent.selectOptions(screen.getByLabelText('Ejercicio'), 'dips');
    const ballast = input('Lastre (kg)');
    await userEvent.clear(ballast);
    await userEvent.type(ballast, '-5');
    expect(screen.getByText('Escribe el lastre: 0 o más. Con tu peso corporal, 1000 como máximo.')).toBeTruthy();
    expect(status()).toBe('');
  });

  it('enseña lo que da cada fórmula', () => {
    renderEs();
    const table = screen.getByRole('table').textContent ?? '';
    expect(table).toContain('Epley116,7 kg');
    expect(table).toContain('Brzycki112,5 kg');
    expect(table).toContain('Landers113,7 kg');
    expect(table).toContain('Media, la cifra principal115,5 kg');
  });
});
