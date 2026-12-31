import { fireEvent, render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { expect, it, vi } from 'vitest';
import { CurrencyField } from './CurrencyField';

it('gives undefined for a blank amount and a number otherwise, through its label', async () => {
  const onSubmit = vi.fn();
  function Form() {
    const form = useForm<{ amount?: number }>();
    return (
      <form onSubmit={form.handleSubmit((v) => onSubmit(v.amount))}>
        <CurrencyField field={{ name: 'amount', label: 'Amount', type: 'currency' }} form={form} />
        <button>Save</button>
      </form>
    );
  }
  render(<Form />);
  fireEvent.click(screen.getByText('Save'));
  await vi.waitFor(() => expect(onSubmit).toHaveBeenLastCalledWith(undefined));
  fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '12.5' } });
  fireEvent.click(screen.getByText('Save'));
  await vi.waitFor(() => expect(onSubmit).toHaveBeenLastCalledWith(12.5));
});
