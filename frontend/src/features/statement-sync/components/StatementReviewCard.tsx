import { AlertTriangle, Unlink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { formatCurrency } from '@/lib/utils';
import type { AppTx, PreviewStatement, SyncPreview } from '../api';
import {
  ActionableItem,
  countKinds,
  isSelected,
  linkableApps,
  ReviewChoices,
  ReviewItem,
} from '../review-model';

export type ReviewFilter = 'all' | 'action' | 'matched';

const KIND_UI: Record<
  ReviewItem['kind'],
  { label: string; variant: 'success' | 'warning' | 'info' | 'error'; action?: string }
> = {
  matched: { label: 'Matched', variant: 'success' },
  differs: { label: 'Differs', variant: 'warning', action: 'Fix' },
  new: { label: 'Only in statement', variant: 'info', action: 'Add' },
  missing: { label: 'Only in app', variant: 'error', action: 'Delete' },
};

interface StatementReviewCardProps {
  statement: PreviewStatement;
  items: ReviewItem[];
  choices: ReviewChoices;
  onChoicesChange: (choices: ReviewChoices) => void;
  accounts: SyncPreview['accounts'];
  onAccountChange: (accountId: string) => void;
  filter: ReviewFilter;
  pendingActions: number;
  onApply: () => void;
  isBusy: boolean;
}

export function StatementReviewCard({
  statement,
  items,
  choices,
  onChoicesChange,
  accounts,
  onAccountChange,
  filter,
  pendingActions,
  onApply,
  isBusy,
}: StatementReviewCardProps) {
  const { account, source } = statement;
  const currency = account?.currency ?? 'USD';
  const counts = countKinds(items);
  const actionable = items.filter((i): i is ActionableItem => i.kind !== 'matched');
  const linkable = linkableApps(items);
  const visible = items.filter((i) =>
    filter === 'all' ? true : filter === 'matched' ? i.kind === 'matched' : i.kind !== 'matched',
  );
  const allSelected = actionable.length > 0 && actionable.every((i) => isSelected(i, choices));
  const sourceLabel =
    [source.name, source.bankName, source.accountNumberLast4 && `••${source.accountNumberLast4}`]
      .filter(Boolean)
      .join(' · ') || 'Unnamed account';

  const setSelected = (keys: string[], value: boolean) =>
    onChoicesChange({
      ...choices,
      selected: { ...choices.selected, ...Object.fromEntries(keys.map((k) => [k, value])) },
    });
  const setLink = (row: number, appId: string | null) =>
    onChoicesChange({ ...choices, links: { ...choices.links, [row]: appId } });

  return (
    <section className="rounded-xl border border-border overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 p-4 bg-muted/10 border-b border-border">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground truncate">From file: {sourceLabel}</p>
          <div className="mt-1 flex items-center gap-2">
            <select
              value={account?.id ?? ''}
              onChange={(e) => e.target.value && onAccountChange(e.target.value)}
              disabled={isBusy}
              aria-label={`Account for ${sourceLabel}`}
              className={`h-9 rounded-lg border bg-background px-3 text-sm font-medium text-foreground ${
                account ? 'border-border' : 'border-warning ring-2 ring-warning/30'
              }`}
            >
              {!account && <option value="">Choose account…</option>}
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            {statement.matchReason && (
              <span className="text-xs text-muted-foreground">
                matched by {statement.matchReason.toLowerCase()}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(counts) as ReviewItem['kind'][]).map((kind) =>
            counts[kind] ? (
              <Badge key={kind} variant={KIND_UI[kind].variant}>
                {counts[kind]} {KIND_UI[kind].label.toLowerCase()}
              </Badge>
            ) : null,
          )}
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!account || pendingActions === 0 || isBusy}
          onClick={onApply}
        >
          Apply {pendingActions || ''} for this account
        </Button>
      </header>

      {!account && (
        <p className="flex items-center gap-2 px-4 py-3 text-sm text-warning border-b border-border">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Couldn’t tell which account this is. Choose one above to see the comparison.
        </p>
      )}

      {statement.errors.length > 0 && (
        <details className="px-4 py-3 text-sm border-b border-border">
          <summary className="cursor-pointer text-warning">
            {statement.errors.length} row{statement.errors.length > 1 ? 's' : ''} skipped — fix them
            in the file and upload again
          </summary>
          <ul className="mt-2 space-y-1 text-muted-foreground">
            {statement.errors.map((e) => (
              <li key={e.row}>
                Row {e.row}: {e.message}
              </li>
            ))}
          </ul>
        </details>
      )}

      {account && visible.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="w-24 px-4 py-2 text-left font-medium">
                  <label className="flex items-center gap-2">
                    <Checkbox
                      checked={allSelected}
                      disabled={!actionable.length || isBusy}
                      onCheckedChange={(v) =>
                        setSelected(
                          actionable.map((i) => i.key),
                          v,
                        )
                      }
                      aria-label="Select all changes for this account"
                    />
                    Apply
                  </label>
                </th>
                <th className="px-2 py-2 text-left font-medium">Status</th>
                <th className="px-2 py-2 text-left font-medium">Statement</th>
                <th className="px-2 py-2 text-left font-medium">In app</th>
                <th className="w-48 px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={item.key} className="border-b border-border last:border-0 align-top">
                  <td className="px-4 py-3">
                    {item.kind !== 'matched' && (
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Checkbox
                          checked={isSelected(item, choices)}
                          disabled={isBusy}
                          onCheckedChange={(v) => setSelected([item.key], v)}
                        />
                        {KIND_UI[item.kind].action}
                      </label>
                    )}
                  </td>
                  <td className="px-2 py-3">
                    <Badge variant={KIND_UI[item.kind].variant}>
                      {item.kind === 'differs'
                        ? `${item.diffs.join(', ')} differ${item.diffs.length > 1 ? '' : 's'}`
                        : KIND_UI[item.kind].label}
                    </Badge>
                  </td>
                  <td className="px-2 py-3">
                    {'tx' in item ? (
                      <TxSummary
                        {...item.tx}
                        currency={currency}
                        highlight={item.kind === 'differs' ? item.diffs : []}
                      />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-2 py-3">
                    {'app' in item ? (
                      <TxSummary
                        {...item.app}
                        currency={currency}
                        highlight={item.kind === 'differs' ? item.diffs : []}
                        muted={item.kind === 'differs'}
                      />
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {item.kind === 'new' && linkable.length > 0 && (
                      <select
                        value=""
                        disabled={isBusy}
                        onChange={(e) => e.target.value && setLink(item.tx.row, e.target.value)}
                        aria-label="Link to an existing transaction"
                        className="h-8 w-full rounded-md border border-border bg-background px-2 text-xs text-foreground"
                      >
                        <option value="">Same as existing…</option>
                        {linkable.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.date} · {formatCurrency(a.amount, currency)} · {a.description}
                          </option>
                        ))}
                      </select>
                    )}
                    {(item.kind === 'matched' || item.kind === 'differs') && (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={isBusy}
                        onClick={() => setLink(item.tx.row, null)}
                        title="These aren't the same transaction"
                      >
                        <Unlink className="h-3.5 w-3.5" />
                        Not a match
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {account && visible.length === 0 && (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">Nothing in this view.</p>
      )}
    </section>
  );
}

function TxSummary({
  date,
  description,
  amount,
  type,
  currency,
  highlight,
  muted = false,
}: Pick<AppTx, 'date' | 'description' | 'amount' | 'type'> & {
  currency: string;
  highlight: string[];
  muted?: boolean;
}) {
  const mark = (field: string) =>
    highlight.includes(field)
      ? muted
        ? 'line-through text-muted-foreground'
        : 'font-semibold text-warning'
      : '';
  const sign = type === 'income' ? '+' : type === 'expense' ? '−' : '';
  return (
    <div className="min-w-0 max-w-xs">
      <p className="truncate text-foreground" title={description}>
        {description}
      </p>
      <p className="text-xs text-muted-foreground">
        <span className={mark('date')}>{date}</span>
        {' · '}
        <span className={`${mark('amount')} ${mark('type')}`}>
          {sign}
          {formatCurrency(amount, currency)}
        </span>
        {type === 'transfer' && ' (transfer)'}
      </p>
    </div>
  );
}
