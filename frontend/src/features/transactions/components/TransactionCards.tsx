import { format, isToday, isYesterday } from 'date-fns';
import { useRef } from 'react';
import { AlertCircle, Check, ChevronRight } from 'lucide-react';
import { accountLabel, isInflow, netAmount, transactionKind } from '../utils/transactionKind';
import { VirtualCardList } from '@/components/virtual';
import { useCurrency } from '@/hooks/useCurrency';
import { TransactionIcon } from './TransactionIcon';
import { EmptyState } from '@/components/ui/EmptyState';
import { cn } from '@/lib/utils';
import type { Transaction } from '@/types/entities';

interface TransactionCardsProps {
  transactions: Transaction[];
  getCategoryName: (categoryId: string) => string;
  getAccountName: (accountId: string) => string;
  /** Opens the detail drawer, which holds every per-transaction action. */
  onRowClick: (transaction: Transaction) => void;
  /** Long-press a row to start selecting; while anything is selected, a tap toggles. */
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onAddFirst?: () => void;
  fullPageEmptyState?: boolean;
}

const dayKey = (t: Transaction) => format(new Date(t.date), 'yyyy-MM-dd');

function dayLabel(date: Date): string {
  if (isToday(date)) return 'Today';
  if (isYesterday(date)) return 'Yesterday';
  return format(
    date,
    date.getFullYear() === new Date().getFullYear() ? 'EEE, d MMM' : 'd MMM yyyy',
  );
}

/**
 * The phone list: one compact row per transaction, grouped under day headings. No checkboxes or
 * inline buttons — tapping a row opens the drawer with Verify, Edit, Split, Mark, Delete…, and a
 * long-press starts a selection for the bulk actions.
 */
export default function TransactionCards({
  transactions,
  getCategoryName,
  getAccountName,
  onRowClick,
  selectedIds,
  onToggleSelect,
  onAddFirst,
  fullPageEmptyState,
}: TransactionCardsProps) {
  const { formatLocale } = useCurrency();
  // ponytail: plain timer long-press; the click that follows a long-press is swallowed.
  const pressTimer = useRef<ReturnType<typeof setTimeout>>();
  const longPressed = useRef(false);
  const selecting = selectedIds.length > 0;
  const cancelPress = () => clearTimeout(pressTimer.current);

  if (transactions.length === 0) {
    return (
      <EmptyState
        size="sm"
        title="No transactions found"
        description="Add your first transaction to get started."
        action={
          onAddFirst ? { label: 'Add Your First Transaction', onClick: onAddFirst } : undefined
        }
        fullPage={fullPageEmptyState}
      />
    );
  }

  const renderRow = (transaction: Transaction, index: number) => {
    const kind = transactionKind(transaction);
    const isIncome = isInflow(kind);
    const isSelected = selectedIds.includes(transaction.id);
    const showDay = index === 0 || dayKey(transactions[index - 1]) !== dayKey(transaction);
    const lastOfDay =
      index === transactions.length - 1 || dayKey(transactions[index + 1]) !== dayKey(transaction);
    const subtitle = [
      kind === 'transfer'
        ? accountLabel(transaction, getAccountName)
        : getCategoryName(transaction.categoryId || ''),
      kind === 'transfer' ? null : getAccountName(transaction.accountId),
    ]
      .filter(Boolean)
      .join(' · ');

    return (
      <>
        {showDay && (
          <h3 className="px-1 pb-2 pt-5 text-xs font-semibold uppercase tracking-wide text-muted-foreground first:pt-0">
            {dayLabel(new Date(transaction.date))}
          </h3>
        )}
        <button
          type="button"
          aria-pressed={selecting ? isSelected : undefined}
          onPointerDown={() => {
            longPressed.current = false;
            pressTimer.current = setTimeout(() => {
              longPressed.current = true;
              onToggleSelect(transaction.id);
              navigator.vibrate?.(10);
            }, 450);
          }}
          onPointerUp={cancelPress}
          onPointerLeave={cancelPress}
          onPointerCancel={cancelPress}
          onContextMenu={(e) => e.preventDefault()}
          onClick={() => {
            if (longPressed.current) return;
            if (selecting) onToggleSelect(transaction.id);
            else onRowClick(transaction);
          }}
          className={cn(
            'flex min-h-[64px] w-full select-none items-center gap-3 px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [-webkit-touch-callout:none]',
            isSelected ? 'bg-primary/10' : 'bg-card hover:bg-muted/50 active:bg-muted',
            // One card per day: rounded at the day's ends, hairline dividers in between.
            showDay ? 'rounded-t-xl' : 'border-t border-border/60',
            lastOfDay && 'rounded-b-xl',
          )}
        >
          {isSelected ? (
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Check className="h-5 w-5" aria-hidden="true" />
            </span>
          ) : (
            <TransactionIcon transaction={transaction} />
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium text-foreground">
              {transaction.aiDisplayName || transaction.description}
            </p>
            <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
              {transaction.reviewRequired && (
                <AlertCircle
                  className="h-3.5 w-3.5 shrink-0 text-warning"
                  aria-label="Needs verification"
                />
              )}
              <span className="truncate">{subtitle}</span>
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p
              className={cn(
                'text-[15px] font-semibold tabular-nums',
                kind === 'transfer'
                  ? 'text-muted-foreground'
                  : isIncome
                    ? 'text-success'
                    : 'text-foreground',
              )}
            >
              {kind === 'transfer' ? '' : isIncome ? '+' : '−'}
              {formatLocale(Math.abs(netAmount(transaction)), transaction.currency as any)}
            </p>
            {kind === 'refund' && <p className="text-xs text-success">Refund</p>}
          </div>
          {!selecting && (
            <ChevronRight
              className="h-4 w-4 shrink-0 text-muted-foreground/60"
              aria-hidden="true"
            />
          )}
        </button>
      </>
    );
  };

  // Virtual scrolling only pays off on long lists.
  if (transactions.length > 50) {
    return (
      <VirtualCardList
        items={transactions}
        renderCard={renderRow}
        keyExtractor={(transaction) => transaction.id}
        cardHeight={72}
        height="calc(100vh - 220px)"
        enableDynamicSize={true}
        overscan={8}
        gap={0}
      />
    );
  }

  return (
    <div>
      {transactions.map((transaction, index) => (
        <div key={transaction.id}>{renderRow(transaction, index)}</div>
      ))}
    </div>
  );
}
