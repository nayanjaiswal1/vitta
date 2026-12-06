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
  Select,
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

export type ReviewFilter = 'all' | 'action' | 'matched';

const NEW_ACCOUNT = '__new__';
const PERSON = 'person:';
const NEW_PERSON = 'new-person';
const NEW_ACCOUNT_TYPE_LABEL: Record<NewAccountType, string> = {
  bank: 'Bank account',
  card: 'Credit card',
  wallet: 'Wallet',
  loan: 'Loan',
  investment: 'Investment',
  other: 'Other',
};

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
  const currency = account?.currency ?? source.currency ?? 'USD';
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
  const setMove = (row: number, move: boolean) =>
    onChoicesChange({ ...choices, moves: { ...choices.moves, [row]: move } });
  const setEdit = (row: number, patch: LineEdit) =>
    onChoicesChange({
      ...choices,
      edits: { ...choices.edits, [row]: { ...choices.edits[row], ...patch } },
    });
  /** `value` is an account id, `person:<ledger id>`, or '' for neither. */
  const setTransfer = (row: number, value: string) => {
    const { [row]: _, ...people } = choices.people;
    const person = value.startsWith(PERSON) ? value.slice(PERSON.length) : null;
    onChoicesChange({
      ...choices,
      transfers: { ...choices.transfers, [row]: person ? null : value || null },
      people: person ? { ...people, [row]: person } : people,
    });
  };
  const personName = (id: string) => people.find((p) => p.id === id)?.name ?? 'a person';
  const accountName = (id?: string) => accounts.find((a) => a.id === id)?.name ?? 'another account';
  const otherAccounts = accounts.filter((a) => a.id !== account?.id);

  return (
    <section className="overflow-hidden rounded-xl border border-border bg-card">
      <header className="flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-border px-4 py-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-xs text-muted-foreground" title={sourceLabel}>
            From file · <span className="font-medium text-foreground">{sourceLabel}</span>
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={account?.id ?? (newAccount ? NEW_ACCOUNT : '')}
              onValueChange={(id) => {
                if (id === NEW_ACCOUNT) {
                  onChoicesChange({ ...choices, newAccount: newAccountDraft(statement) });
                } else if (id) {
                  onChoicesChange({ ...choices, newAccount: undefined });
                  onAccountChange(id);
                }
              }}
              disabled={isBusy}
              error={!target}
              aria-label={`Account for ${sourceLabel}`}
              className="min-w-[12rem] font-medium"
            >
              {!account && !newAccount && <option value="">Choose account…</option>}
              {!account && <option value={NEW_ACCOUNT}>+ Create as a new account</option>}
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
            {!account && newAccount && (
              <>
                <Input
                  inputSize="sm"
                  value={newAccount.name}
                  maxLength={100}
                  error={!newAccount.name.trim()}
                  disabled={isBusy}
                  aria-label="New account name"
                  className="w-48"
                  onChange={(e) =>
                    onChoicesChange({
                      ...choices,
                      newAccount: { ...newAccount, name: e.target.value },
                    })
                  }
                />
                <Select
                  value={newAccount.type}
                  disabled={isBusy}
                  aria-label="New account type"
                  onValueChange={(type) =>
                    onChoicesChange({
                      ...choices,
                      newAccount: { ...newAccount, type: type as NewAccountType },
                    })
                  }
                >
                  {NEW_ACCOUNT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {NEW_ACCOUNT_TYPE_LABEL[t]}
                    </option>
                  ))}
                </Select>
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
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow className="hover:bg-transparent">
              <TableHead className="w-28">
                <label className="flex cursor-pointer items-center gap-2">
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
              </TableHead>
              <TableHead className="w-40 px-2">Status</TableHead>
              <TableHead className="px-2">Statement</TableHead>
              <TableHead className="px-2">In app</TableHead>
              <TableHead className="w-52">
                <span className="sr-only">Pairing</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((item) => {
              const differs = item.kind === 'differs' ? item.diffs : [];
              return (
                <TableRow key={item.key}>
                  <TableCell className="py-3">
                    {item.kind !== 'matched' && (
                      <label
                        className={`flex cursor-pointer items-center gap-2 text-xs font-medium ${
                          item.kind === 'missing' ? 'text-error' : 'text-muted-foreground'
                        }`}
                      >
                        <Checkbox
                          checked={isSelected(item, choices)}
                          disabled={isBusy}
                          onCheckedChange={(v) => setSelected([item.key], v)}
                        />
                        {item.kind === 'new' && item.transfer?.existingTransactionId
                          ? 'Convert'
                          : item.kind === 'new' && item.move
                            ? 'Move'
                            : KIND_UI[item.kind].action}
                      </label>
                    )}
                  </TableCell>
                  <TableCell className="px-2 py-3">
                    {item.kind === 'new' && item.transfer ? (
                      <Badge
                        variant="info"
                        className="whitespace-nowrap"
                        title="Saved as one transfer between your accounts — not spending, not income"
                      >
                        <ArrowLeftRight className="h-3 w-3" />
                        {item.tx.type === 'expense'
                          ? 'Transfer to'
                          : account?.type === 'card'
                            ? 'Card payment from'
                            : 'Transfer from'}{' '}
                        {accountName(item.transfer.accountId)}
                      </Badge>
                    ) : item.kind === 'new' && item.person ? (
                      <Badge
                        variant="info"
                        className="whitespace-nowrap"
                        title="Saved as money between you and them — counts toward what they owe, not spending or income"
                      >
                        <UserRound className="h-3 w-3" />
                        {item.tx.type === 'expense' ? 'Paid to' : 'Received from'}{' '}
                        {personName(item.person)}
                      </Badge>
                    ) : item.kind === 'new' && item.refund ? (
                      <Badge
                        variant="success"
                        className="whitespace-nowrap"
                        title="Money back on the card for a purchase — saved as a refund, so it reduces spending instead of counting as income"
                      >
                        <Undo2 className="h-3 w-3" />
                        Refund
                      </Badge>
                    ) : (
                      <Badge variant={KIND_UI[item.kind].variant} className="whitespace-nowrap">
                        {item.kind === 'differs'
                          ? `${item.diffs.join(', ')} differ${item.diffs.length > 1 ? '' : 's'}`
                          : KIND_UI[item.kind].label}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="px-2 py-3">
                    {'tx' in item ? (
                      <TxSummary
                        {...item.tx}
                        currency={currency}
                        highlight={differs}
                        items={item.tx.items}
                      />
                    ) : (
                      <NoTx />
                    )}
                    {'tx' in item &&
                    (item.kind === 'differs' ||
                      item.kind === 'new' ||
                      choices.edits[item.tx.row]?.type) ? (
                      <select
                        value={item.tx.type}
                        disabled={isBusy}
                        onChange={(e) =>
                          setEdit(item.tx.row, { type: e.target.value as 'income' | 'expense' })
                        }
                        aria-label="Direction of this statement line"
                        title="The file's direction can be wrong — change it here"
                        className={selectClassName({ size: 'sm', className: 'mt-1 text-xs' })}
                      >
                        <option value="income">Money in (income)</option>
                        <option value="expense">Money out (expense)</option>
                      </select>
                    ) : null}
                  </TableCell>
                  <TableCell className="px-2 py-3">
                    {'app' in item ? (
                      <TxSummary
                        {...item.app}
                        currency={currency}
                        highlight={differs}
                        muted={item.kind === 'differs'}
                        note={
                          item.app.kind === 'transfer'
                            ? `transfer ${item.app.type === 'expense' ? 'to' : 'from'} ${accountName(item.app.counterAccountId)}`
                            : item.app.kind
                        }
                      />
                    ) : item.kind === 'new' && item.transfer?.existingTransactionId ? (
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Converts “{item.transfer.existingDescription}” in{' '}
                        {accountName(item.transfer.accountId)} into this transfer
                      </p>
                    ) : item.kind === 'new' && item.transfer?.pair ? (
                      <p className="max-w-sm text-xs text-muted-foreground">
                        Same payment as a line in the {accountName(item.transfer.accountId)}{' '}
                        statement — saved once
                      </p>
                    ) : item.kind === 'new' && item.move && item.elsewhere ? (
                      <label className="flex max-w-sm cursor-pointer items-start gap-2 text-xs text-muted-foreground">
                        <Checkbox
                          checked
                          disabled={isBusy}
                          onCheckedChange={() => setMove(item.tx.row, false)}
                        />
                        <span>
                          Already in <strong>{item.elsewhere.accountName}</strong> (
                          {item.elsewhere.date}, “{item.elsewhere.description}”) — moved here
                          instead of added. Untick to add it as new.
                        </span>
                      </label>
                    ) : item.kind === 'new' && !item.transfer ? (
                      <>
                        {item.billPayment && (
                          <p className="mb-1 text-xs text-warning">
                            Looks like a credit card bill — pick the card under “Transfer to” so it
                            isn’t counted as spending.
                          </p>
                        )}
                        {item.elsewhere && (
                          <Button
                            type="button"
                            variant="link"
                            disabled={isBusy}
                            onClick={() => setMove(item.tx.row, true)}
                            className="mb-1 h-auto p-0 text-xs underline"
                          >
                            Move “{item.elsewhere.description}” from {item.elsewhere.accountName}{' '}
                            instead
                          </Button>
                        )}
                        <NewTxFields
                          tx={item.tx}
                          noCategory={!!item.person}
                          edit={choices.edits[item.tx.row] ?? {}}
                          categories={categories}
                          disabled={isBusy}
                          onChange={(patch) => setEdit(item.tx.row, patch)}
                        />
                      </>
                    ) : (
                      <NoTx />
                    )}
                  </TableCell>
                  <TableCell className="space-y-1.5 py-3 text-right">
                    {item.kind === 'new' && (
                      <select
                        value={
                          item.person ? `${PERSON}${item.person}` : (item.transfer?.accountId ?? '')
                        }
                        disabled={isBusy}
                        onChange={async (e) => {
                          if (e.target.value !== NEW_PERSON)
                            return setTransfer(item.tx.row, e.target.value);
                          // "UPI 123/CBIN/Mr RAMKISHOR So/Pay" → "RAMKISHOR So"
                          const guess = (
                            item.tx.description.match(
                              /^UPI[\s/-]*\d+[\s/]+\w+[\s/]+([^/]+)/i,
                            )?.[1] ?? item.tx.description
                          )
                            .replace(/^(mr|mrs|ms|shri|smt)\.?\s+/i, '')
                            .trim();
                          const name = window
                            .prompt('Name of the person for a new one-to-one ledger', guess)
                            ?.trim();
                          if (name)
                            setTransfer(item.tx.row, `${PERSON}${await onCreatePerson(name)}`);
                        }}
                        aria-label="Transfer with another of your accounts or a person"
                        className={selectClassName({ size: 'sm', className: 'w-full text-xs' })}
                      >
                        <option value="">Not a transfer</option>
                        {otherAccounts.length > 0 && (
                          <optgroup label="Your accounts">
                            {otherAccounts.map((a) => (
                              <option key={a.id} value={a.id}>
                                Transfer {item.tx.type === 'expense' ? 'to' : 'from'} {a.name}
                              </option>
                            ))}
                          </optgroup>
                        )}
                        <optgroup label="People">
                          <option value={NEW_PERSON}>+ New one-to-one ledger…</option>
                          {people.length > 0 && (
                            <>
                              {people.map((p) => (
                                <option key={p.id} value={`${PERSON}${p.id}`}>
                                  {item.tx.type === 'expense' ? 'Paid to' : 'Received from'}{' '}
                                  {p.name}
                                </option>
                              ))}
                            </>
                          )}
                        </optgroup>
                      </select>
                    )}
                    {item.kind === 'new' && linkable.length > 0 && (
                      <select
                        value=""
                        disabled={isBusy}
                        onChange={(e) => e.target.value && setLink(item.tx.row, e.target.value)}
                        aria-label="Link to an existing transaction"
                        className={selectClassName({ size: 'sm', className: 'w-full text-xs' })}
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
                        className="text-muted-foreground hover:text-foreground"
                        disabled={isBusy}
                        onClick={() => setLink(item.tx.row, null)}
                        title="These aren't the same transaction"
                      >
                        <Unlink className="h-3.5 w-3.5" />
                        Not a match
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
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

/** The rest of a transaction that will be added: name, category and notes. */
function NewTxFields({
  tx,
  noCategory,
  edit,
  categories,
  disabled,
  onChange,
}: {
  tx: PreviewStatement['lines'][number]['tx'];
  /** Money paid to a person isn't spending, so it gets no category. */
  noCategory?: boolean;
  edit: LineEdit;
  categories: StatementReviewCardProps['categories'];
  disabled: boolean;
  onChange: (patch: LineEdit) => void;
}) {
  // Income lines offer income categories, everything else expense ones (untyped fit both).
  const options = categories.filter((c) => !c.type || c.type === tx.type);
  return (
    <div className="grid max-w-sm gap-1.5">
      <Input
        value={edit.description ?? tx.description}
        disabled={disabled}
        onChange={(e) => onChange({ description: e.target.value })}
        aria-label="Description"
        className="h-8 text-xs"
      />
      {!noCategory && (
        <select
          value={edit.categoryId ?? ''}
          disabled={disabled}
          onChange={(e) => onChange({ categoryId: e.target.value || undefined })}
          aria-label="Category"
          className={selectClassName({ size: 'sm', className: 'w-full text-xs' })}
        >
          <option value="">No category</option>
          {options.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      )}
      <Input
        value={edit.notes ?? tx.notes ?? ''}
        disabled={disabled}
        onChange={(e) => onChange({ notes: e.target.value })}
        placeholder="Notes"
        aria-label="Notes"
        className="h-8 text-xs"
      />
    </div>
  );
}

function NoTx() {
  return (
    <span className="text-muted-foreground" aria-label="None">
      —
    </span>
  );
}

function TxSummary({
  date,
  time,
  description,
  amount,
  type,
  currency,
  highlight,
  muted = false,
  note,
  items,
}: Pick<AppTx, 'date' | 'time' | 'description' | 'amount' | 'type'> & {
  currency: string;
  highlight: string[];
  muted?: boolean;
  /** e.g. "transfer from HDFC" or "refund" — what the app row is beyond its direction. */
  note?: string;
  items?: StatementItem[];
}) {
  const mark = (field: string) =>
    highlight.includes(field)
      ? muted
        ? 'line-through text-muted-foreground'
        : 'font-semibold text-warning'
      : '';
  const sign = type === 'income' ? '+' : '−';
  return (
    <div className="flex min-w-0 max-w-sm items-start justify-between gap-4">
      <div className="min-w-0">
        <p className="truncate text-foreground" title={description}>
          {description}
        </p>
        <p className="text-xs text-muted-foreground">
          <span className={mark('date')}>{date}</span>
          {time && ` ${time.slice(0, 5)}`}
          {note && ` · ${note}`}
        </p>
        {items?.length ? (
          <details className="mt-1 text-xs">
            <summary className={`cursor-pointer text-muted-foreground ${mark('items')}`}>
              {items.length} item{items.length > 1 ? 's' : ''}
            </summary>
            <ul className="mt-1 space-y-0.5">
              {items.map((it, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="min-w-0 truncate text-foreground" title={it.description}>
                    {it.quantity && it.quantity !== 1 ? `${it.quantity} × ` : ''}
                    {it.description}
                    {it.category && <span className="text-muted-foreground"> · {it.category}</span>}
                  </span>
                  <span className="shrink-0 tabular-nums">
                    {formatCurrency(it.amount, currency)}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
      <span
        className={`shrink-0 whitespace-nowrap tabular-nums ${
          type === 'income' && !highlight.length ? 'text-success' : 'text-foreground'
        } ${mark('amount')} ${mark('type')}`}
      >
        {sign}
        {formatCurrency(amount, currency)}
      </span>
    </div>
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
