import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SalaryFlowData } from '@shared/types/salary-flow';
import {
  SalaryAttentionWidget,
  SalaryDiagramWidget,
  SalaryExpensesWidget,
  SalaryFlowHeaderWidget,
  SalaryInvestmentsWidget,
  SalaryRecentWidget,
  SalaryStatsWidget,
  SalaryTransfersWidget,
} from './SalaryFlowWidgets';

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  },
);

const account = { accountId: 'a1', name: 'HDFC Salary', bankName: 'HDFC Bank', type: 'bank' };
const flow: SalaryFlowData = {
  month: '2026-09',
  salaryAccounts: [{ ...account, incomeThisMonth: 100000 }],
  salaryAccount: account,
  currency: 'INR',
  salaryReceived: 100000,
  salaryCredit: { id: 't1', date: '2026-09-01', description: 'Salary', amount: 100000 },
  transferred: { amount: 0, pct: 0 },
  transfers: [],
  transferDetails: [],
  spent: { amount: 0, pct: 0 },
  invested: { amount: 0, pct: 0 },
  remaining: { amount: 100000, pct: 100 },
  usedFor: { expensesPct: 0, investmentsPct: 0 },
  categories: [],
  spentByAccount: [],
  investments: [],
  currentlyInAccounts: [{ ...account, amount: 100000 }],
  recentTransactions: [],
  needsAttention: { count: 0, items: [] },
};

vi.mock('@services/api', () => ({
  analyticsApi: { getSalaryFlow: vi.fn(async () => flow) },
}));

describe('Salary Flow widgets', () => {
  it('renders every section from the API', async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={['/salary-flow?month=2026-09']}>
          <SalaryFlowHeaderWidget />
          <SalaryStatsWidget />
          <SalaryDiagramWidget />
          <SalaryTransfersWidget />
          <SalaryExpensesWidget />
          <SalaryInvestmentsWidget />
          <SalaryRecentWidget />
          <SalaryAttentionWidget />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Salary Received')).toBeTruthy();
    expect(screen.getByText('Salary Flow')).toBeTruthy();
    expect(screen.getByText('Transferred to Accounts')).toBeTruthy();
    expect(screen.getByText('Expense Categories')).toBeTruthy();
    expect(screen.getByText('Remaining Balance')).toBeTruthy();
    expect(screen.getByText('Account Transfer Details')).toBeTruthy();
    expect(screen.getByText('Expense Breakdown')).toBeTruthy();
    expect(screen.getAllByText('Investments').length).toBeGreaterThan(0);
    expect(screen.getByText('Recent Transactions')).toBeTruthy();
    expect(screen.getByText('Needs Attention')).toBeTruthy();
  });
});
