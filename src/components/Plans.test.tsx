import { render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LocaleContext } from '../i18n/context.ts';
import { messages } from '../i18n/messages.ts';
import type { Plan, Session } from '../lib/types.ts';
import { Plans } from './Plans.tsx';

const plans = [
  { id: 'p1', name: 'Torso', days: [{ id: 'd1', label: 'Día 1', color: '#000000', exercises: [{ id: 'e1' }, { id: 'e2' }] }] },
  { id: 'p2', name: 'Pierna', days: [] },
] as Plan[];

const renderPlans = (props: Partial<ComponentProps<typeof Plans>> = {}) => render(
  <Plans plans={plans} activePlanId="p1" sessions={[]} onActivate={vi.fn()} onEdit={vi.fn()} onDuplicate={vi.fn()}
    onRemove={vi.fn()} onCreate={vi.fn()} onExport={vi.fn()} onExportHistory={vi.fn()} onImport={vi.fn()} onUnitChange={vi.fn()} {...props} />,
);

describe('Plans · lista', () => {
  it('marca el plan activo y resume cada uno', () => {
    renderPlans();
    const active = screen.getByRole('region', { name: 'Torso' });
    expect(active.textContent).toContain('Activo');
    expect(active.textContent).toContain('1 día · 2 ejercicios');
    expect(screen.getByRole('region', { name: 'Pierna' }).textContent).toContain('0 días · 0 ejercicios');
  });

  it('activar, editar y duplicar', async () => {
    const user = userEvent.setup();
    const onActivate = vi.fn();
    const onEdit = vi.fn();
    const onDuplicate = vi.fn();
    renderPlans({ onActivate, onEdit, onDuplicate });
    await user.click(screen.getByRole('button', { name: 'Activar Pierna' }));
    await user.click(screen.getByRole('button', { name: 'Editar Pierna' }));
    await user.click(screen.getByRole('button', { name: 'Duplicar Torso' }));
    expect(onActivate).toHaveBeenCalledWith('p2');
    expect(onEdit).toHaveBeenCalledWith('p2');
    expect(onDuplicate).toHaveBeenCalledWith('p1');
    expect(screen.queryByRole('button', { name: 'Activar Torso' })).toBeNull();
  });

  it('un plan que no está activo se duplica desde su menú', async () => {
    const user = userEvent.setup();
    const onDuplicate = vi.fn();
    renderPlans({ onDuplicate });
    await user.click(screen.getByRole('button', { name: 'Más opciones de Pierna' }));
    await user.click(screen.getByRole('button', { name: 'Duplicar plan' }));
    expect(onDuplicate).toHaveBeenCalledWith('p2');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('nuevo plan', async () => {
    const onCreate = vi.fn();
    renderPlans({ onCreate });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Nuevo plan' }));
    expect(onCreate).toHaveBeenCalledOnce();
  });
});

describe('Plans · instalación', () => {
  const subtitles = () => screen.getAllByRole('heading', { level: 3 }).map(heading => heading.textContent);

  it('sin poder instalar no enseña el apartado', () => {
    renderPlans();
    expect(subtitles()).toEqual(['Idioma', 'Unidades de peso', 'Copia de seguridad', 'Historial para IA', 'Sugerencias']);
    expect(screen.queryByRole('button', { name: 'Instalar la app' })).toBeNull();
  });

  it('pudiendo instalar lo pone entre las unidades y la copia, y el botón lo pide', async () => {
    const onInstall = vi.fn();
    renderPlans({ onInstall });
    expect(subtitles()).toEqual(['Idioma', 'Unidades de peso', 'Instalación', 'Copia de seguridad', 'Historial para IA', 'Sugerencias']);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Instalar la app' }));
    expect(onInstall).toHaveBeenCalledOnce();
  });

  it('en inglés', () => {
    render(
      <LocaleContext.Provider value={{ lang: 'en', unit: 'lb', t: messages.en }}>
        <Plans plans={plans} activePlanId="p1" sessions={[]} onActivate={vi.fn()} onEdit={vi.fn()} onDuplicate={vi.fn()}
          onRemove={vi.fn()} onCreate={vi.fn()} onExport={vi.fn()} onExportHistory={vi.fn()} onImport={vi.fn()} onUnitChange={vi.fn()}
          onInstall={vi.fn()} />
      </LocaleContext.Provider>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Install' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Install the app' })).toBeTruthy();
  });
});

describe('Plans · borrar plan', () => {
  const sessions = [{ planId: 'p2', dayId: 'd1' }, { planId: 'p2', dayId: 'd1' }, { planId: 'p2', dayId: 'd2' }, { planId: 'p1', dayId: 'd9' }] as Session[];

  const askToRemove = async (user: UserEvent, name: string) => {
    await user.click(screen.getByRole('button', { name: `Más opciones de ${name}` }));
    await user.click(screen.getByRole('button', { name: 'Borrar plan' }));
    return screen.getByRole('alertdialog', { name: `¿Borrar «${name}»?` });
  };

  it('cuenta entrenos, no días, y no borra si se cancela', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    renderPlans({ sessions, onRemove });
    const dialog = await askToRemove(user, 'Pierna');
    expect(dialog.textContent).toContain(
      'Tienes 3 entrenos guardados de este plan. Se conservarán en este dispositivo y seguirán en Progreso, en «Todos los entrenos».',
    );
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('borra al confirmar', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    renderPlans({ onRemove });
    const dialog = await askToRemove(user, 'Pierna');
    expect(dialog.textContent).not.toContain('entrenos guardados');
    await user.click(screen.getAllByRole('button', { name: 'Borrar plan' }).at(-1)!);
    expect(onRemove).toHaveBeenCalledWith('p2');
  });

  it('no deja borrar el único plan', async () => {
    const user = userEvent.setup();
    renderPlans({ plans: [plans[0]] });
    await user.click(screen.getByRole('button', { name: 'Más opciones de Torso' }));
    expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Borrar plan' }).disabled).toBe(true);
    expect(screen.getByText('No puedes borrar tu único plan.')).toBeTruthy();
  });
});

describe('Plans · exportar historial', () => {
  it('ofrece un botón para exportar el historial para IA', async () => {
    const onExportHistory = vi.fn();
    renderPlans({ onExportHistory });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Exportar historial para IA' }));
    expect(onExportHistory).toHaveBeenCalledOnce();
  });
});

describe('Plans · tus datos', () => {
  it('explica cada archivo', () => {
    renderPlans();
    expect(screen.getByText('Se guardan solo en este dispositivo.')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Copia de seguridad' })).toBeTruthy();
    expect(screen.getByText('Todos tus planes y entrenos en un archivo. Sirve para recuperarlos o pasarlos a otro móvil. Importar una copia reemplaza todo lo que tengas.')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Historial para IA' })).toBeTruthy();
    expect(screen.getByText('Un archivo de texto con todos tus entrenos para que una IA analice tu progreso. La IA solo lo lee, la app no puede volver a importarlo.')).toBeTruthy();
    expect(screen.getByText('Para que una IA te cambie un plan, ábrelo y usa «Editar con IA».')).toBeTruthy();
    expect(screen.queryByText(/listo para pegar o adjuntar/)).toBeNull();
  });

  it('enlaza la política de privacidad', () => {
    renderPlans();
    expect(screen.getByRole('link', { name: 'Privacidad: qué se guarda y dónde' }).getAttribute('href')).toBe('/es/privacidad/');
  });

  it('enlaza la política de privacidad en inglés', () => {
    render(
      <LocaleContext.Provider value={{ lang: 'en', unit: 'kg', t: messages.en }}>
        <Plans plans={plans} activePlanId="p1" sessions={[]} onActivate={vi.fn()} onEdit={vi.fn()} onDuplicate={vi.fn()}
          onRemove={vi.fn()} onCreate={vi.fn()} onExport={vi.fn()} onExportHistory={vi.fn()} onImport={vi.fn()} onUnitChange={vi.fn()} />
      </LocaleContext.Provider>,
    );
    expect(screen.getByRole('link', { name: "Privacy: what's stored and where" }).getAttribute('href')).toBe('/en/privacy/');
  });

  const expectFeedbackLink = (heading: string, name: string, title: string, hint: string) => {
    expect(screen.getByRole('heading', { level: 3, name: heading })).toBeTruthy();
    const link = screen.getByRole('link', { name });
    const url = new URL(link.getAttribute('href')!);
    expect(url.pathname).toBe('/GianSegura/reps/issues/new');
    expect(url.searchParams.get('title')).toBe(title);
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')?.split(' ')).toEqual(expect.arrayContaining(['noopener', 'noreferrer']));
    expect(document.getElementById(link.getAttribute('aria-describedby')!)?.textContent).toBe(hint);
  };

  it('enlaza «¿Echas algo en falta?» a una incidencia nueva', () => {
    renderPlans();
    expectFeedbackLink('Sugerencias', '¿Echas algo en falta?', 'Echo en falta: ',
      'Te lleva a GitHub para abrir una incidencia. Hace falta una cuenta, y lo que escribas allí es público.');
  });

  it('enlaza «Missing something?» a una incidencia nueva en inglés', () => {
    render(
      <LocaleContext.Provider value={{ lang: 'en', unit: 'kg', t: messages.en }}>
        <Plans plans={plans} activePlanId="p1" sessions={[]} onActivate={vi.fn()} onEdit={vi.fn()} onDuplicate={vi.fn()}
          onRemove={vi.fn()} onCreate={vi.fn()} onExport={vi.fn()} onExportHistory={vi.fn()} onImport={vi.fn()} onUnitChange={vi.fn()} />
      </LocaleContext.Provider>,
    );
    expectFeedbackLink('Suggestions', 'Missing something?', 'Missing: ',
      'Takes you to GitHub to open an issue. You need an account, and what you write there is public.');
  });
});
