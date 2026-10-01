import { Download } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { Button } from '@/components/ui/button';

interface AccountsFooterProps {
  totalAccounts: number;
  totalBalance: number;
  investedBalance: number;
  reconciledCount: number;
  onExport: () => void;
}

export function AccountsFooter({
  totalAccounts,
  totalBalance,
  investedBalance,
  reconciledCount,
  onExport,
}: AccountsFooterProps) {
  const { formatLocale } = useCurrency();

  return (
    <div className="flex items-center justify-between px-6 py-4 text-[13px] text-muted-foreground bg-card rounded-b-xl border-t border-border">
      <div className="flex items-center gap-4">
        <span>Showing {totalAccounts} accounts</span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onExport}
          className="gap-1.5 font-medium"
        >
          <Download className="w-4 h-4" />
          Export Data
        </Button>
      </div>
      <div className="flex items-center gap-6">
        <span>
          Total Balance:{' '}
          <span className="font-semibold text-muted-foreground">{formatLocale(totalBalance)}</span>
        </span>
        {investedBalance !== 0 && (
          <span>
            of which Invested:{' '}
            <span className="font-semibold text-muted-foreground">
              {formatLocale(investedBalance)}
            </span>
          </span>
        )}
        <span>
          Reconciled:{' '}
          <span className="font-semibold text-muted-foreground">
            {reconciledCount}/{totalAccounts}
          </span>
        </span>
      </div>
    </div>
  );
}
