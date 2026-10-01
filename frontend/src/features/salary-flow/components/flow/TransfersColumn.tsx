import type { SalaryFlowData } from '@shared/types/salary-flow';
import { AccountIcon } from '@/features/accounts/components/AccountIcon';
import { useMoney } from '../../useSalaryFlow';
import { FlowTile } from '../Panel';
import { ColumnHeading } from './ColumnHeading';

const TRANSFER_COLORS = ['#2563eb', '#ea580c', '#be123c', '#7c3aed', '#0d9488'];

export function TransfersColumn({ data }: { data: SalaryFlowData }) {
  const money = useMoney(data.currency);
  return (
    <div className="min-w-0">
      <ColumnHeading title="Transferred to Accounts">
        {money(data.transferred.amount)} ({data.transferred.pct}%)
      </ColumnHeading>
      <div className="space-y-2.5">
        {data.transfers.length === 0 && (
          <p className="rounded-xl border border-dashed border-border px-3 py-4 text-center text-[12px] text-muted-foreground">
            No transfers to your other accounts this month
          </p>
        )}
        {data.transfers.map((t, i) => (
          <FlowTile
            key={t.accountId}
            icon={<AccountIcon account={t} size="sm" />}
            label={t.name}
            value={money(t.amount)}
            pct={t.pct}
            className="border border-border/60 bg-card shadow-sm"
            style={{ borderLeft: `3px solid ${TRANSFER_COLORS[i % TRANSFER_COLORS.length]}` }}
          />
        ))}
      </div>
    </div>
  );
}
