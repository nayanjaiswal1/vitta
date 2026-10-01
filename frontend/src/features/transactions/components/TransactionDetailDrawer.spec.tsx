import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import TransactionDetailDrawer from './TransactionDetailDrawer';

const updateMock = vi.fn().mockResolvedValue({});
const recordSettlementMock = vi.fn().mockResolvedValue({});

vi.mock('@/services/api', () => ({
  categoriesApi: { getAll: vi.fn().mockResolvedValue([]) },
  accountsApi: { getAll: vi.fn().mockResolvedValue([]) },
  transactionsApi: {
    update: (...args: unknown[]) => updateMock(...args),
    recordSettlement: (...args: unknown[]) => recordSettlementMock(...args),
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
                balanceSummary: {
                  participants: [
                    {
                      participantId: 'p-1',
                      displayName: 'Nayan',
                      paidAmount: 2400,
                      owedAmount: 1200,
                      netBalance: 1200,
                      outstandingBalance: 1200,
                      payable: 0,
                      receivable: 1200,
                    },
                    {
                      participantId: 'p-2',
                      displayName: 'Amit',
                      paidAmount: 0,
                      owedAmount: 1200,
                      netBalance: -1200,
                      outstandingBalance: -1200,
                      payable: 1200,
                      receivable: 0,
                    },
                  ],
                  totalOutstanding: 1200,
                  totalReceivable: 1200,
                  totalPayable: 1200,
                  settlementCount: 0,
                  isSettled: false,
                },
                settlementSuggestions: [
                  {
                    fromParticipantId: 'p-2',
                    toParticipantId: 'p-1',
                    amount: 1200,
                    currency: 'INR',
                  },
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
    expect(screen.getByText('Outstanding 1200.00')).toBeInTheDocument();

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

    await user.click(screen.getByRole('button', { name: 'Record' }));

    await waitFor(() => {
      expect(recordSettlementMock).toHaveBeenCalledWith(
        'txn-1',
        expect.objectContaining({
          fromParticipantId: 'p-2',
          toParticipantId: 'p-1',
          amount: 1200,
        }),
      );
    });
  });
});
