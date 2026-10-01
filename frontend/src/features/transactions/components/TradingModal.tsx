import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TrendingUp } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Modal from '@/components/ui/Modal';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { selectClassName } from '@/components/ui/select';
import { useCurrency } from '@/hooks/useCurrency';
import { queryKeys } from '@/lib/queryKeys';
import { transactionsApi } from '@services/api';

interface TradingModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** The selected rows: money sent to and received back from the broker. */
  transactions: { id: string; type: string; amount: number | string; accountId: string }[];
  accounts: { id: string; name: string; type?: string }[];
  onDone: () => void;
}

/**
 * Trading money isn't income or expense — only the profit/loss is. Turns the selected rows into
 * transfers with a trading account and, once the trades are closed, books the net P/L.
 */
export function TradingModal({
  isOpen,
  onClose,
  transactions,
  accounts,
  onDone,
}: TradingModalProps) {
  const queryClient = useQueryClient();
  const { formatLocale } = useCurrency();
  const used = new Set(transactions.map((t) => t.accountId));
  // A trading account can't be one the selected rows are on.
  const options = accounts.filter((a) => !used.has(a.id));
  const [accountId, setAccountId] = useState(
    () => options.find((a) => a.type === 'investment')?.id ?? '',
  );
  const [closed, setClosed] = useState(true);

  const { sent, received } = useMemo(() => {
    let out = 0;
    let back = 0;
    for (const t of transactions) {
      const amount = Number(t.amount);
      if (t.type === 'income' || amount < 0) back += Math.abs(amount);
      else out += amount;
    }
    return { sent: out, received: back };
  }, [transactions]);
  const net = received - sent;
  // Nothing came back yet (a SIP, an FD): it's just invested — there is no profit/loss to book.
  const hasReturns = received > 0;
  const hasTransfer = transactions.some((t) => t.type === 'transfer');

  const settle = useMutation({
    mutationFn: () =>
      transactionsApi.settleTrades({
        transactionIds: transactions.map((t) => t.id),
        tradingAccountId: accountId,
        bookProfitLoss: closed && hasReturns,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.changeHistory.all });
      toast.success('Moved to the investment account. You can revert this from Past changes.');
      onDone();
    },
    onError: (error: any) =>
      toast.error(error?.message || 'Could not move to the investment account'),
  });

  const footer = (
    <>
      <Button variant="outline" onClick={onClose} disabled={settle.isPending}>
        Cancel
      </Button>
      <Button
        onClick={() => settle.mutate()}
        disabled={!accountId || hasTransfer || settle.isPending}
      >
        {settle.isPending ? 'Saving…' : 'Mark as investment'}
      </Button>
    </>
  );

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <TrendingUp className="h-5 w-5" /> Invest / Trading
        </span>
      }
      footer={footer}
      size="lg"
    >
      <div className="space-y-4 text-sm">
        <p className="text-muted-foreground">
          Money you invest (SIP, stocks, FD, PPF…) or send to a broker isn&apos;t spending or income
          — only the profit or loss is. These {transactions.length} transactions become transfers
          with the investment account you pick.
        </p>

        {hasTransfer && (
          <p className="text-error">
            Deselect transfers — they already aren&apos;t income or expense.
          </p>
        )}

        <label className="block space-y-1">
          <span className="font-medium">Investment account (where the money went)</span>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className={selectClassName({ className: 'w-full' })}
          >
            <option value="">Choose an account…</option>
            {options.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          {!options.some((a) => a.type === 'investment') && (
            <span className="text-xs text-muted-foreground">
              Tip: create an account of type “Investment” (e.g. “Zerodha”, “PPF”, “SBI FD”) for
              this.
            </span>
          )}
        </label>

        <dl
          className={`grid gap-2 rounded-lg border border-border p-3 ${hasReturns ? 'grid-cols-3' : 'grid-cols-2'}`}
        >
          <div>
            <dt className="text-xs text-muted-foreground">Sent</dt>
            <dd className="font-medium">{formatLocale(sent)}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Received</dt>
            <dd className="font-medium">{formatLocale(received)}</dd>
          </div>
          {hasReturns && (
            <div>
              <dt className="text-xs text-muted-foreground">{net >= 0 ? 'Profit' : 'Loss'}</dt>
              <dd className={`font-semibold ${net >= 0 ? 'text-success' : 'text-error'}`}>
                {formatLocale(Math.abs(net))}
              </dd>
            </div>
          )}
        </dl>

        {hasReturns && (
          <label className="flex cursor-pointer items-start gap-2">
            <Checkbox checked={closed} onCheckedChange={(v) => setClosed(v === true)} />
            <span>
              These trades are closed — record the {net >= 0 ? 'profit' : 'loss'} of{' '}
              {formatLocale(Math.abs(net))} as {net >= 0 ? 'income' : 'an expense'}.
              <span className="block text-xs text-muted-foreground">
                Leave unticked while positions are still open; the money stays in the investment
                account.
              </span>
            </span>
          </label>
        )}
      </div>
    </Modal>
  );
}
