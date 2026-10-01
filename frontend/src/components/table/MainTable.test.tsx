import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MainTable } from './MainTable';

describe('MainTable', () => {
  it('renders title, rows and header link', () => {
    render(
      <MainTable
        title="Recent Transactions"
        subtitle="(This Month)"
        headerLink={{ label: 'View All' }}
        columns={[
          { key: 'date', label: 'Date' },
          { key: 'amount', label: 'Amount', align: 'right' },
        ]}
        data={[
          { id: '1', date: '5 Sep 2026', amount: '-₹420' },
          { id: '2', date: '4 Sep 2026', amount: '-₹1,299' },
        ]}
        keyExtractor={(r: any) => r.id}
      />,
    );
    expect(screen.getByText('Recent Transactions')).toBeTruthy();
    expect(screen.getByText('View All')).toBeTruthy();
    expect(screen.getByText('5 Sep 2026')).toBeTruthy();
    expect(screen.getByText('-₹1,299')).toBeTruthy();
  });

  it('renders badge count and empty state', () => {
    render(
      <MainTable
        title="Needs Attention"
        badgeCount={4}
        columns={[{ key: 'desc', label: 'Description' }]}
        data={[]}
        keyExtractor={(r: any) => r.id}
        emptyMessage="All transactions are categorized"
      />,
    );
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.getByText('All transactions are categorized')).toBeTruthy();
  });

  it('renders loading skeletons', () => {
    const { container } = render(
      <MainTable
        title="Loading"
        columns={[{ key: 'a', label: 'A' }]}
        data={[]}
        keyExtractor={(r: any) => r.id}
        loading
        loadingRows={2}
      />,
    );
    expect(container.querySelectorAll('[class*="animate-pulse"]').length).toBeGreaterThan(0);
  });
});
