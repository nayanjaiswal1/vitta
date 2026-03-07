import { Download } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface AccountsFooterProps {
  totalAccounts: number;
  totalBalance: number;
  reconciledCount: number;
  onExport: () => void;
}

export function AccountsFooter({
  totalAccounts,
  totalBalance,
  reconciledCount,
  onExport,
}: AccountsFooterProps) {
  const { formatLocale } = useCurrency();

  return (
    <div className="flex items-center justify-between px-6 py-4 text-[13px] text-gray-500 bg-white rounded-b-xl border-t border-gray-100">
      <div className="flex items-center gap-4">
        <span>Showing {totalAccounts} accounts</span>
        <button
          type="button"
          onClick={onExport}
          className="flex items-center gap-1.5 font-medium hover:text-gray-900 transition-colors"
        >
          <Download className="w-4 h-4" />
          Export Data
        </button>
      </div>
      <div className="flex items-center gap-6">
        <span>
          Total Balance:{' '}
          <span className="font-semibold text-gray-900">{formatLocale(totalBalance)}</span>
        </span>
        <span>
          Reconciled:{' '}
          <span className="font-semibold text-gray-900">
            {reconciledCount}/{totalAccounts}
          </span>
        </span>
      </div>
    </div>
  );
}
