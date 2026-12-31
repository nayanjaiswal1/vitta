import { StrictMode } from 'react';
import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useDocumentTitle } from './useDocumentTitle';

it('sets the title under StrictMode and follows changes', () => {
  const { rerender } = renderHook(({ t }) => useDocumentTitle(t), {
    wrapper: StrictMode,
    initialProps: { t: 'Accounts | Vitta' },
  });
  expect(document.title).toBe('Accounts | Vitta');
  rerender({ t: 'Budgets | Vitta' });
  expect(document.title).toBe('Budgets | Vitta');
});
