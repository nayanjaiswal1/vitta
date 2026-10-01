import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import TransactionDetailDrawer from './TransactionDetailDrawer';

const updateMock = vi.fn().mockResolvedValue({});

vi.mock('@/services/api', () => ({
  categoriesApi: { getAll: vi.fn().mockResolvedValue([]) },
  accountsApi: { getAll: vi.fn().mockResolvedValue([]) },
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
  it('renders the detail data and saves the split', async () => {
    const user = userEvent.setup();
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    render(
      <MemoryRouter>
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
              category: { name: 'Food' },
              account: { name: 'Primary' },
              reviewRequired: true,
              reviewNotes: 'Needs participant confirmation',
              metadata: {},
              collaboration: {
                type: 'shared_expense',
                splitMethod: 'equal',
                outstanding: 1200,
                participants: [
                  { id: 'p-1', displayName: 'Nayan', owedAmount: 1200, paidAmount: 2400 },
                  { id: 'p-2', displayName: 'Amit', owedAmount: 1200, paidAmount: 0 },
                ],
              },
              activity: [],
            }}
          />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    expect(screen.getByText('Team dinner')).toBeInTheDocument();
    expect(screen.getByText('pending review')).toBeInTheDocument();
    expect(screen.getByText(/Outstanding:\s*₹1,200/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save Changes' }));

    await waitFor(() => {
      expect(updateMock).toHaveBeenCalledWith(
        'txn-1',
        expect.objectContaining({
          collaboration: expect.objectContaining({
            type: 'shared_expense',
            splitMethod: 'equal',
            participants: expect.arrayContaining([
              expect.objectContaining({ id: 'p-2', owedAmount: 1200 }),
            ]),
          }),
        }),
      );
    });
  });
});
