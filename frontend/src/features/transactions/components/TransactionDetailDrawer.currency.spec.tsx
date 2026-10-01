import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import TransactionDetailDrawer from './TransactionDetailDrawer';

vi.mock('@/services/api', () => ({
  categoriesApi: { getAll: vi.fn().mockResolvedValue([]) },
  accountsApi: { getAll: vi.fn().mockResolvedValue([]) },
  transactionsApi: {
    update: vi.fn().mockResolvedValue({}),
    recordSettlement: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

function renderDrawer(transaction: Record<string, unknown>) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}>
        <TransactionDetailDrawer
          open={true}
          onClose={vi.fn()}
          onEdit={vi.fn()}
          transaction={transaction}
        />
      </QueryClientProvider>
    </MemoryRouter>,
  );
}

describe('TransactionDetailDrawer currency display', () => {
  it('formats the amount using the transaction currency, not the account currency', () => {
    // The account is USD, but the transaction was recorded in INR (e.g. a foreign-currency
    // purchase on a USD account) — the drawer must reflect the transaction's own currency.
    renderDrawer({
      id: 'txn-1',
      type: 'expense',
      description: 'Foreign currency purchase',
      currency: 'INR',
      amount: 2400,
      date: '2026-03-07T00:00:00.000Z',
      category: { name: 'Food' },
      account: { name: 'Primary', currency: 'USD' },
      metadata: {},
      activity: [],
    });

    expect(screen.getByText('₹2,400.00')).toBeInTheDocument();
    expect(screen.queryByText('$2,400.00')).not.toBeInTheDocument();
  });

  it('falls back to the account currency when the transaction has none set', () => {
    renderDrawer({
      id: 'txn-2',
      type: 'expense',
      description: 'Legacy transaction',
      amount: 50,
      date: '2026-03-07T00:00:00.000Z',
      category: { name: 'Food' },
      account: { name: 'Primary', currency: 'USD' },
      metadata: {},
      activity: [],
    });

    expect(screen.getByText('$50.00')).toBeInTheDocument();
  });
});
