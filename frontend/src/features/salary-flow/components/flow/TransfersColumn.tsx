import type { SalaryFlowData } from '@shared/types/salary-flow';
import { AccountIcon } from '@/features/accounts/components/AccountIcon';
import { useMoney } from '../../useSalaryFlow';
import { FlowTile } from '../Panel';
import { ColumnHeading } from './ColumnHeading';

export function TransfersColumn({ data, title }: { data: SalaryFlowData; title?: string }) {
  const money = useMoney(data.currency);
  return (
    <div className="min-w-0">
      <ColumnHeading
        title={title || 'Transferred to Accounts'}
        total={money(data.transferred.amount)}
        pct={data.transferred.pct}
      />
      <div className="space-y-2.5">
        {data.transfers.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">
            No transfers to your other accounts this month
          </p>
        )}
        {data.transfers.map((t) => (
          <FlowTile
            key={t.accountId}
            icon={<AccountIcon account={t} size="sm" />}
            label={t.name}
            value={money(t.amount)}
            pct={t.pct}
          />
        ))}
      </div>
    </div>
  );
}
