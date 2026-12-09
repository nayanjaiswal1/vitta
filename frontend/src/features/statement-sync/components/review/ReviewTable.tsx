import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button, Checkbox, selectClassName } from '@/design-system';
import { cn, formatCurrency } from '@/lib/utils';
import '@/vendor/notion-table/notion-table';
import type {
  CellChangeDetail,
  CellClickDetail,
  Column,
  NotionTable,
  Row,
} from '@/vendor/notion-table/notion-table';
import type { AppTx } from '../../api';
import {
  isSelected,
  LineEdit,
  NEW_PERSON_PREFIX,
  ReviewChoices,
  ReviewItem,
} from '../../review-model';

/** Status colours, shared with the card header. */
export const KIND_UI: Record<
  ReviewItem['kind'],
  { label: string; variant: 'success' | 'warning' | 'info' | 'error'; action?: string }
> = {
  matched: { label: 'Matched', variant: 'success' },
  differs: { label: 'Differs', variant: 'warning', action: 'Fix' },
  new: { label: 'Only in statement', variant: 'info', action: 'Add' },
  missing: { label: 'Only in app', variant: 'error', action: 'Delete' },
};

const NotionTableTag = 'notion-table' as unknown as React.ElementType;

const NO_TRANSFER = 'Not a transfer';
const NEW_PERSON = '+ New one-to-one ledger…';
const NO_CATEGORY = 'No category';
const NEW_CATEGORY = 'New: ';
const APPLY = 'Apply';
const SKIP = 'Skip';

type Category = { id: string; name: string; type?: string };
type Account = { id: string; name: string; type?: string };

export interface ReviewTableProps {
  items: ReviewItem[];
  choices: ReviewChoices;
  onChoicesChange: (choices: ReviewChoices) => void;
  currency: string;
  accountType?: string;
  accountId?: string;
  accounts: Account[];
  people: { id: string; name: string }[];
  categories: Category[];
  linkable: AppTx[];
  isBusy: boolean;
  onCreatePerson: (name: string) => Promise<string>;
}

/** Theme the vendored table with the app's tokens. */
const THEME = {
  '--nt-focus': 'hsl(var(--primary))',
  '--nt-line': 'hsl(var(--border))',
  '--nt-on': 'hsl(var(--success))',
  '--nt-due': 'hsl(var(--warning))',
  '--nt-overdue': 'hsl(var(--destructive))',
  '--nt-picked': 'hsl(var(--primary) / 0.12)',
  '--nt-hover': 'hsl(var(--accent) / 0.5)',
} as React.CSSProperties;

const signed = (type: 'income' | 'expense', amount: number) =>
  `${type === 'income' ? '+' : '-'}${amount.toFixed(2)}`;

/** "-1,200.5" → money out 1200.5; "+85000" or "85000" → money in. Null when not a number. */
function parseSigned(text: string): { type: 'income' | 'expense'; amount: number } | null {
  const clean = text.replace(/[,\s]/g, '');
  const value = Math.round(Math.abs(parseFloat(clean.replace(/^[+-]/, ''))) * 100) / 100;
  if (!Number.isFinite(value) || value <= 0) return null;
  return { type: clean.startsWith('-') ? 'expense' : 'income', amount: value };
}

export function ReviewTable({
  items,
  choices,
  onChoicesChange,
  currency,
  accountType,
  accountId,
  accounts,
  people,
  categories,
  linkable,
  isBusy,
  onCreatePerson,
}: ReviewTableProps) {
  const ref = useRef<NotionTable | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  // Accounts this file will create (`new:<n>`) can be a transfer's other side too.
  const otherAccounts = useMemo(() => {
    const fresh = new Map<string, string>();
    for (const i of items) {
      const t = i.kind === 'new' ? i.transfer : undefined;
      if (t?.accountId.startsWith('new:')) fresh.set(t.accountId, t.accountName || 'New account');
    }
    return [
      ...accounts.filter((a) => a.id !== accountId),
      ...[...fresh].map(([id, name]) => ({ id, name, type: 'bank' as const })),
    ];
  }, [accounts, accountId, items]);
  const accountName = (id?: string) =>
    otherAccounts.find((a) => a.id === id)?.name ??
    accounts.find((a) => a.id === id)?.name ??
    'another account';
  const personName = (id: string) =>
    id.startsWith(NEW_PERSON_PREFIX)
      ? id.slice(NEW_PERSON_PREFIX.length)
      : (people.find((p) => p.id === id)?.name ?? 'a person');
  // Names the AI found that have no ledger yet, and category paths no category matched: both are
  // created on apply, so they are offered as options here.
  const newPeople = [
    ...new Set(Object.values(choices.people).filter((v) => v?.startsWith(NEW_PERSON_PREFIX))),
  ];
  const newPaths = [
    ...new Set(
      items.flatMap((i) => ('tx' in i && !i.tx.categoryId && i.tx.category ? [i.tx.category] : [])),
    ),
  ];
  const transferLabel = (id: string) => `Transfer · ${accountName(id)}`;
  const personLabel = (id: string) => `Person · ${personName(id)}`;

  const columns = useMemo<Column[]>(
    () => [
      {
        key: 'apply',
        label: '',
        type: 'tristate',
        options: [SKIP, APPLY],
        width: 52,
        align: 'center',
      },
      { key: 'status', label: 'Status', readonly: true, toneKey: 'tone', width: 150 },
      { key: 'date', label: 'Date', readonly: true, width: 104 },
      { key: 'description', label: 'Description' },
      { key: 'amount', label: `Amount (${currency})`, type: 'number', align: 'right', width: 130 },
      {
        key: 'category',
        label: 'Category',
        type: 'select',
        options: [
          NO_CATEGORY,
          ...categories.map((c) => c.name),
          ...newPaths.map((p) => `${NEW_CATEGORY}${p}`),
        ],
        width: 170,
      },
      {
        key: 'transfer',
        label: 'Transfer / person',
        type: 'select',
        options: [
          NO_TRANSFER,
          ...otherAccounts.map((a) => transferLabel(a.id)),
          NEW_PERSON,
          ...people.map((p) => personLabel(p.id)),
          ...newPeople.map((p) => personLabel(p)),
        ],
        width: 200,
      },
      { key: 'notes', label: 'Notes', width: 160 },
      { key: 'more', label: '', readonly: true, clickable: true, align: 'center', width: 44 },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps -- names are derived from these lists
    [
      currency,
      categories,
      otherAccounts,
      people,
      accounts,
      newPaths.join('|'),
      newPeople.join('|'),
    ],
  );

  const rows = useMemo<Row[]>(
    () =>
      items.map((item, i) => {
        const display = 'tx' in item ? item.tx : item.app;
        const edit = 'tx' in item ? choices.edits[item.tx.row] : undefined;
        const isNew = item.kind === 'new';
        const plain = isNew && !item.transfer && !item.person;
        // A plain new line is the default, so it says nothing; only unusual states get a label.
        let status: string = item.kind === 'new' ? '' : KIND_UI[item.kind].label;
        let tone = { matched: 'ok', differs: 'due', new: 'muted', missing: 'overdue' }[item.kind];
        if (item.kind === 'differs') status = `Differs: ${item.diffs.join(', ')}`;
        if (isNew && item.transfer) {
          status = `${item.tx.type === 'expense' ? 'Transfer to' : accountType === 'card' ? 'Card payment from' : 'Transfer from'} ${accountName(item.transfer.accountId)}`;
        } else if (isNew && item.person) {
          status = `${item.tx.type === 'expense' ? 'Paid to' : 'Received from'} ${personName(item.person)}`;
        } else if (isNew && item.refund) status = 'Refund';
        else if (isNew && item.billPayment) status = 'Card bill? pick the card';
        if (plain && edit?.aiSuggested && (edit.categoryId || edit.newCategory)) {
          status = status ? `${status} · AI category` : '✦ AI category';
          tone = 'due';
        }
        const picked = isNew ? edit?.categoryId : undefined;
        const category =
          categories.find((c) => c.id === picked)?.name ??
          (isNew && !picked && edit?.newCategory
            ? `${NEW_CATEGORY}${edit.newCategory}`
            : NO_CATEGORY);
        const row: Row = {
          _i: i,
          apply: item.kind === 'matched' ? SKIP : isSelected(item, choices) ? APPLY : SKIP,
          status,
          tone,
          date: `${display.date}${'time' in display && display.time ? ` ${display.time.slice(0, 5)}` : ''}`,
          description: (isNew && edit?.description) || display.description,
          amount: signed(display.type, display.amount),
          category: plain ? category : '',
          transfer: !isNew
            ? ''
            : item.person
              ? personLabel(item.person)
              : item.transfer
                ? transferLabel(item.transfer.accountId)
                : NO_TRANSFER,
          notes: isNew ? (edit?.notes ?? item.tx.notes ?? '') : '',
          more: item.kind === 'missing' ? '' : expanded.has(item.key) ? '▾' : '▸',
          ...(item.kind === 'missing' && { _color: 'b-red' }),
        };
        if (expanded.has(item.key) && item.kind !== 'missing') row._detail = `d-${i}`;
        return row;
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- names come from accounts/people
    [items, choices, categories, accounts, people, expanded, accountType],
  );

  // Everything the table's event handlers need, read through a ref so they bind once.
  const live = useRef({
    items,
    choices,
    categories,
    otherAccounts,
    people,
    rows,
    onChoicesChange,
    onCreatePerson,
  });
  live.current = {
    items,
    choices,
    categories,
    otherAccounts,
    people,
    rows,
    onChoicesChange,
    onCreatePerson,
  };

  const patch = useCallback(
    (next: Partial<ReviewChoices>) =>
      live.current.onChoicesChange({ ...live.current.choices, ...next }),
    [],
  );
  const select = useCallback(
    (keys: string[], value: boolean) =>
      patch({
        selected: {
          ...live.current.choices.selected,
          ...Object.fromEntries(keys.map((k) => [k, value])),
        },
      }),
    [patch],
  );
  const edit = useCallback(
    (row: number, p: LineEdit) => {
      const c = live.current.choices;
      patch({ edits: { ...c.edits, [row]: { ...c.edits[row], ...p } } });
    },
    [patch],
  );
  /** `value` is an account id, `person:<ledger id>`, or '' for neither. */
  const setTransfer = useCallback(
    (row: number, value: string) => {
      const c = live.current.choices;
      const { [row]: _, ...rest } = c.people;
      const person = value.startsWith('person:') ? value.slice(7) : null;
      patch({
        transfers: { ...c.transfers, [row]: person ? null : value || null },
        people: person ? { ...rest, [row]: person } : rest,
      });
    },
    [patch],
  );
  const link = (row: number, appId: string | null) =>
    patch({ links: { ...live.current.choices.links, [row]: appId } });
  const move = (row: number, on: boolean) =>
    patch({ moves: { ...live.current.choices.moves, [row]: on } });

  // The table owns the cells while the user types (no re-render, so the caret never jumps).
  // Assign rows only when what we derive differs from what it holds, and not mid-edit.
  const sync = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const next = live.current.rows;
    if (JSON.stringify(el.rows) !== JSON.stringify(next)) el.rows = next;
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (el) el.columns = columns;
  }, [columns]);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.matches(':focus-within')) return;
    sync();
  }, [rows, columns, sync]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onChange = (e: Event) => {
      const { row, key, value } = (e as CustomEvent<CellChangeDetail>).detail;
      const { items: all, categories: cats, otherAccounts: others, people: ppl } = live.current;
      const item = all[row._i as number];
      if (!item) return;
      const text = String(value);
      if (key === 'apply') {
        if (item.kind !== 'matched') select([item.key], text === APPLY);
        return;
      }
      if (!('tx' in item)) return;
      const line = item.tx.row;
      if (key === 'amount' && (item.kind === 'new' || item.kind === 'differs')) {
        const parsed = parseSigned(text);
        if (parsed) edit(line, parsed);
      } else if (item.kind === 'new' && key === 'description') {
        edit(line, { description: text });
      } else if (item.kind === 'new' && key === 'notes') {
        edit(line, { notes: text });
      } else if (item.kind === 'new' && key === 'category') {
        if (text.startsWith(NEW_CATEGORY)) {
          edit(line, {
            categoryId: undefined,
            newCategory: text.slice(NEW_CATEGORY.length),
            aiSuggested: false,
          });
        } else {
          const pool = cats.filter((c) => c.name === text);
          const hit = pool.find((c) => !c.type || c.type === item.tx.type) ?? pool[0];
          edit(line, { categoryId: hit?.id, newCategory: undefined, aiSuggested: false });
        }
      } else if (item.kind === 'new' && key === 'transfer') {
        if (text === NEW_PERSON) {
          // "UPI 123/CBIN/Mr RAMKISHOR So/Pay" → "RAMKISHOR So"
          const guess = (
            item.tx.counterparty ??
            item.tx.description.match(/^UPI[\s/-]*\d+[\s/]+\w+[\s/]+([^/]+)/i)?.[1] ??
            item.tx.description
          )
            .replace(/^(mr|mrs|ms|shri|smt)\.?\s+/i, '')
            .trim();
          const name = window
            .prompt('Name of the person for a new one-to-one ledger', guess)
            ?.trim();
          if (name) {
            live.current.onCreatePerson(name).then((id) => setTransfer(line, `person:${id}`));
          } else {
            sync();
          }
          return;
        }
        const account = others.find((a) => transferLabel(a.id) === text);
        const person = ppl.find((p) => personLabel(p.id) === text);
        const fresh = text.startsWith('Person · ')
          ? `person:${NEW_PERSON_PREFIX}${text.slice(9)}`
          : '';
        setTransfer(line, account?.id ?? (person ? `person:${person.id}` : fresh));
      }
    };
    const onClick = (e: Event) => {
      const { row, key } = (e as CustomEvent<CellClickDetail>).detail;
      const item = live.current.items[row._i as number];
      if (key !== 'more' || !item || item.kind === 'missing') return;
      setExpanded((prev) => {
        const next = new Set(prev);
        if (!next.delete(item.key)) next.add(item.key);
        return next;
      });
    };
    // Show derived values (status, normalised amount) again once the user leaves a cell.
    const onBlur = () => setTimeout(sync, 0);
    el.addEventListener('cell-change', onChange);
    el.addEventListener('cell-click', onClick);
    el.addEventListener('focusout', onBlur);
    return () => {
      el.removeEventListener('cell-change', onChange);
      el.removeEventListener('cell-click', onClick);
      el.removeEventListener('focusout', onBlur);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- handlers read live state via refs
  }, []);

  const actionable = items.filter((i) => i.kind !== 'matched');
  const selectedCount = actionable.filter((i) => isSelected(i, choices)).length;
  const allKeys = actionable.map((i) => i.key);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
        <span aria-live="polite">
          <span className="tabular-nums font-medium text-foreground">{selectedCount}</span> of{' '}
          <span className="tabular-nums">{actionable.length}</span> changes selected
        </span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs"
          disabled={isBusy || !actionable.length}
          onClick={() => select(allKeys, true)}
        >
          Select all
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 px-2 text-xs"
          disabled={isBusy || !selectedCount}
          onClick={() => select(allKeys, false)}
        >
          Clear
        </Button>
        <span className="ml-auto hidden md:inline">
          Amount: start with <b>-</b> for money out, <b>+</b> for money in
        </span>
      </div>
      <div className={cn('max-h-[70vh] overflow-auto', isBusy && 'pointer-events-none opacity-60')}>
        <NotionTableTag ref={ref} style={THEME} fixed="">
          {items.map(
            (item, i) =>
              expanded.has(item.key) &&
              item.kind !== 'missing' && (
                <div key={item.key} slot={`d-${i}`} className="px-4 py-3">
                  <RowDetails
                    item={item}
                    currency={currency}
                    accountName={accountName}
                    linkable={linkable}
                    onLink={link}
                    onMove={move}
                  />
                </div>
              ),
          )}
        </NotionTableTag>
      </div>
    </div>
  );
}

/** The less common controls of a row, revealed on demand: pairing, items, what the app has. */
function RowDetails({
  item,
  currency,
  accountName,
  linkable,
  onLink,
  onMove,
}: {
  item: Exclude<ReviewItem, { kind: 'missing' }>;
  currency: string;
  accountName: (id?: string) => string;
  linkable: AppTx[];
  onLink: (row: number, appId: string | null) => void;
  onMove: (row: number, move: boolean) => void;
}) {
  const { tx } = item;
  return (
    <div className="space-y-2 text-xs text-muted-foreground">
      {item.kind === 'differs' && (
        <p>
          In app: <span className="text-foreground">{item.app.date}</span> ·{' '}
          <span className="text-foreground">{item.app.description}</span> ·{' '}
          <span className="tabular-nums text-foreground">
            {item.app.type === 'income' ? '+' : '-'}
            {formatCurrency(item.app.amount, currency)}
          </span>
        </p>
      )}
      {(item.kind === 'matched' || item.kind === 'differs') && (
        <Button
          type="button"
          variant="link"
          onClick={() => onLink(tx.row, null)}
          className="h-auto p-0 text-xs underline"
        >
          These aren’t the same transaction
        </Button>
      )}
      {item.kind === 'new' && item.billPayment && (
        <p className="text-warning">Looks like a card bill — pick the card under Transfer.</p>
      )}
      {item.kind === 'new' && item.transfer?.existingTransactionId && (
        <p>
          Converts “{item.transfer.existingDescription}” in {accountName(item.transfer.accountId)}{' '}
          into this transfer.
        </p>
      )}
      {item.kind === 'new' && item.transfer?.pair && (
        <p>
          Same payment as a line in the {accountName(item.transfer.accountId)} statement — saved
          once.
        </p>
      )}
      {item.kind === 'new' && item.move && item.elsewhere && (
        <label className="flex cursor-pointer items-start gap-2">
          <Checkbox checked onCheckedChange={() => onMove(tx.row, false)} />
          <span>
            Already in <strong className="text-foreground">{item.elsewhere.accountName}</strong> (
            {item.elsewhere.date}, “{item.elsewhere.description}”) — moved here instead of added.
            Untick to add it as new.
          </span>
        </label>
      )}
      {item.kind === 'new' && !item.transfer && !item.move && item.elsewhere && (
        <Button
          type="button"
          variant="link"
          onClick={() => onMove(tx.row, true)}
          className="h-auto p-0 text-xs underline"
        >
          Move “{item.elsewhere.description}” from {item.elsewhere.accountName} instead
        </Button>
      )}
      {item.kind === 'new' && linkable.length > 0 && (
        <select
          value=""
          onChange={(e) => e.target.value && onLink(tx.row, e.target.value)}
          aria-label="Link to an existing transaction"
          className={selectClassName({ size: 'sm', className: 'h-9 w-full max-w-md text-xs' })}
        >
          <option value="">Same as an existing app transaction…</option>
          {linkable.map((a) => (
            <option key={a.id} value={a.id}>
              {a.date} · {formatCurrency(a.amount, currency)} · {a.description}
            </option>
          ))}
        </select>
      )}
      {tx.items?.length ? (
        <ul className="space-y-0.5">
          {tx.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span className="min-w-0 truncate text-foreground" title={it.description}>
                {it.quantity && it.quantity !== 1 ? `${it.quantity} × ` : ''}
                {it.description}
                {it.category && <span className="text-muted-foreground"> · {it.category}</span>}
              </span>
              <span className="shrink-0 tabular-nums text-foreground">
                {formatCurrency(it.amount, currency)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
