import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import TransactionDetailDrawer from './TransactionDetailDrawer';

const updateMock = vi.fn().mockResolvedValue({});

vi.mock('@/services/api', () => ({
  transactionsApi: {
    update: (...args: unknown[]) => updateMock(...args),
  },
}));

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('TransactionDetailDrawer', () => {
  it('renders canonical detail data and sends versioned collaboration updates', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TransactionDetailDrawer
          open={true}
          onClose={vi.fn()}
          onEdit={vi.fn()}
          transaction={{
            id: 'txn-1',
            version: 7,
            type: 'expense',
            scope: 'shared',
            status: 'pending_review',
            description: 'Team dinner',
            currency: 'INR',
            amount: 2400,
            date: '2026-03-07T00:00:00.000Z',
            paymentMode: 'upi',
            category: { name: 'Food' },
            account: { name: 'Primary' },
            reviewRequired: true,
            reviewNotes: 'Needs participant confirmation',
            metadata: {},
            collaboration: {
              splitMethod: 'equal',
              participants: [
                {
                  id: 'p-1',
                  displayName: 'Nayan',
                  kind: 'user',
                  owedAmount: 1200,
                  paidAmount: 2400,
                },
                { id: 'p-2', displayName: 'Amit', kind: 'user', owedAmount: 1200, paidAmount: 0 },
              ],
            },
            activity: [],
          }}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Team dinner')).toBeInTheDocument();
    expect(screen.getByText('pending review')).toBeInTheDocument();
    expect(screen.getByText('Outstanding 2400.00')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save Split And Balances' }));

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(
        'txn-1',
        expect.objectContaining({
          version: 7,
          metadata: expect.objectContaining({
            collaboration: expect.objectContaining({
              splitMethod: 'equal',
            }),
          }),
        }),
      );
    });
  });
});
