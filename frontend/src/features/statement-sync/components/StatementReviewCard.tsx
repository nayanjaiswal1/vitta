import { useEffect } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Undo2,
  Unlink,
  UserRound,
} from 'lucide-react';
import {
  Badge,
  Button,
  Checkbox,
  Input,
  selectClassName,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system';
import { formatCurrency } from '@/lib/utils';
import { NEW_ACCOUNT_TYPES, NewAccountType } from '../api';
import type { AppTx, PreviewStatement, StatementItem, SyncPreview } from '../api';
import {
  ActionableItem,
  countKinds,
  hasTarget,
  isSelected,
  linkableApps,
  newAccountDraft,
  LineEdit,
  ReviewChoices,
  ReviewItem,
} from '../review-model';
import { KIND_UI, ReviewTable } from './review/ReviewTable';

export type ReviewFilter = 'all' | 'action' | 'matched';

const NEW_ACCOUNT = '__new__';
const NEW_ACCOUNT_TYPE_LABEL: Record<NewAccountType, string> = {
  bank: 'Bank account',
  card: 'Credit card',
  wallet: 'Wallet',
  loan: 'Loan',
  investment: 'Investment',
  other: 'Other',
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
  /** The user's categories, for filling in lines that will be added. */
  categories: { id: string; name: string; type?: string }[];
  /** People the user has a one-to-one ledger with (ledger id + their name). */
  people: { id: string; name: string }[];
  /** Creates a one-to-one ledger with this person; resolves to its id. */
  onCreatePerson: (name: string) => Promise<string>;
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
  categories,
  people,
  onCreatePerson,
}: StatementReviewCardProps) {
  const { account, source } = statement;
  const { newAccount } = choices;
  const target = hasTarget(statement, choices);
  // No accounts to pick from: the only choice is "new account", so make it and skip the dropdown.
  const noAccounts = !account && accounts.length === 0;
  useEffect(() => {
    if (noAccounts && !newAccount) {
      onChoicesChange({ ...choices, newAccount: newAccountDraft(statement) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per statement
  }, [noAccounts, newAccount]);
  const currency = account?.currency ?? source.currency ?? 'USD';
  const counts = countKinds(items);
  const linkable = linkableApps(items);
  const visible = items.filter((i) =>
    filter === 'all' ? true : filter === 'matched' ? i.kind === 'matched' : i.kind !== 'matched',
  );
  const sourceLabel =
    [source.name, source.bankName, source.accountNumberLast4 && `••${source.accountNumberLast4}`]
      .filter(Boolean)
      .join(' · ') || 'Unnamed account';

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-xs text-muted-foreground" title={sourceLabel}>
            From file · <span className="font-medium text-foreground">{sourceLabel}</span>
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {!noAccounts && (
              <select
                value={account?.id ?? (newAccount ? NEW_ACCOUNT : '')}
                onChange={(e) => {
                  const id = e.target.value;
                  if (isBusy) return;
                  if (id === NEW_ACCOUNT) {
                    onChoicesChange({ ...choices, newAccount: newAccountDraft(statement) });
                  } else if (id) {
                    onChoicesChange({ ...choices, newAccount: undefined });
                    onAccountChange(id);
                  }
                }}
                aria-label={`Account for ${sourceLabel}`}
                aria-invalid={!target || undefined}
                className={selectClassName({
                  error: !target,
                  className: 'h-8 min-w-[12rem] px-2.5 font-medium',
                })}
              >
                {!account && !newAccount && <option value="">Choose account…</option>}
                {!account && <option value={NEW_ACCOUNT}>+ Create as a new account</option>}
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            )}
            {!account && newAccount && (
              <>
                <Input
                  inputSize="sm"
                  value={newAccount.name}
                  maxLength={100}
                  error={!newAccount.name.trim()}
                  disabled={isBusy}
                  aria-label="New account name"
                  className="w-56"
                  onChange={(e) =>
                    onChoicesChange({
                      ...choices,
                      newAccount: { ...newAccount, name: e.target.value },
                    })
                  }
                />
                <select
                  value={newAccount.type}
                  disabled={isBusy}
                  aria-label="New account type"
                  className={selectClassName({ className: 'h-8 min-w-[9rem] px-2.5' })}
                  onChange={(e) =>
                    onChoicesChange({
                      ...choices,
                      newAccount: { ...newAccount, type: e.target.value as NewAccountType },
                    })
                  }
                >
                  {NEW_ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {NEW_ACCOUNT_TYPE_LABEL[t]}
                    </option>
                  ))}
                </select>
              </>
            )}
            {statement.matchReason && (
              <span className="text-xs text-muted-foreground">
                Matched by {statement.matchReason.toLowerCase()}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(Object.keys(counts) as ReviewItem['kind'][]).map((kind) =>
            counts[kind] ? (
              <Badge key={kind} variant={KIND_UI[kind].variant}>
                <span className="tabular-nums">{counts[kind]}</span>
                {KIND_UI[kind].label.toLowerCase()}
              </Badge>
            ) : null,
          )}
        </div>

        <Button
          type="button"
          size="sm"
          variant={pendingActions ? 'default' : 'outline'}
          disabled={!target || pendingActions === 0 || isBusy}
          onClick={onApply}
        >
          {pendingActions
            ? `Apply ${pendingActions} change${pendingActions > 1 ? 's' : ''}`
            : 'Nothing to apply'}
        </Button>
      </header>

      {!account && newAccount && (
        <p className="border-b border-border bg-info/10 px-4 py-3 text-sm text-info">
          The account is created when you apply
          {source.openingBalance !== undefined &&
            `, with an opening balance of ${formatCurrency(source.openingBalance, currency)}`}
          . Every line below is added to it.
        </p>
      )}

      {statement.balance && target && (
        <BalanceNote balance={statement.balance} currency={currency} />
      )}

      {!target && (
        <p
          role="alert"
          className="flex items-center gap-2 border-b border-border bg-warning/10 px-4 py-3 text-sm text-warning"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Couldn’t tell which account this is. Choose one above to see the comparison, or create it
          as a new account.
        </p>
      )}

      {statement.errors.length > 0 && (
        <details className="border-b border-border px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium text-warning">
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

      {target && visible.length > 0 && (
        <ReviewTable
          items={visible}
          choices={choices}
          onChoicesChange={onChoicesChange}
          currency={currency}
          accountType={account?.type}
          accountId={account?.id}
          accounts={accounts}
          people={people}
          categories={categories}
          linkable={linkable}
          isBusy={isBusy}
          onCreatePerson={onCreatePerson}
        />
      )}

      {target && visible.length === 0 && (
        <p className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-muted-foreground">
          {filter === 'action' ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-success" />
              Everything matches — nothing to review.
            </>
          ) : (
            'Nothing in this view.'
          )}
        </p>
      )}
    </section>
  );
}

/** The statement's balance on its date vs. the app's; applying sets the account to match. */
function BalanceNote({
  balance: { date, amount, app },
  currency,
}: {
  balance: NonNullable<PreviewStatement['balance']>;
  currency: string;
}) {
  const statementBalance = formatCurrency(amount, currency);
  if (app !== null && Math.abs(app - amount) < 0.005) {
    return (
      <p className="flex items-center gap-2 border-b border-border px-4 py-3 text-sm text-muted-foreground">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
        Balance on {date} matches the statement ({statementBalance}).
      </p>
    );
  }
  return (
    <p className="border-b border-border bg-info/10 px-4 py-3 text-sm text-info">
      Statement balance on {date}: <span className="font-medium">{statementBalance}</span>
      {app !== null && <> (the app shows {formatCurrency(app, currency)})</>}. Applying sets the
      account’s balance to this on that day; transactions after it are added on top.
    </p>
  );
}
