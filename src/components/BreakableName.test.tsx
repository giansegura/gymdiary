import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BreakableName } from './BreakableName.tsx';

describe('BreakableName', () => {
  it('deja el texto igual y ofrece un corte tras cada barra', () => {
    const { container } = render(<h2><BreakableName name="Push/Pull/Legs" /></h2>);
    expect(container.textContent).toBe('Push/Pull/Legs');
    expect(container.querySelectorAll('wbr')).toHaveLength(2);
  });

  it('sin barras no añade cortes', () => {
    const { container } = render(<h2><BreakableName name="Full Body" /></h2>);
    expect(container.textContent).toBe('Full Body');
    expect(container.querySelector('wbr')).toBeNull();
  });
});
