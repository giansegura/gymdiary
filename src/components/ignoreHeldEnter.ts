import type { KeyboardEvent } from 'react';

export const ignoreHeldEnter = (e: KeyboardEvent) => {
  if (e.repeat && e.key === 'Enter') e.preventDefault();
};
