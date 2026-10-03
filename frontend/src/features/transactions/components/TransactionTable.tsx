import { invalidateTransactionData } from '@config/queryClient';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Check, Save, X } from 'lucide-react';
import '@/components/notion-table/notion-table.js';
import { NOTION_TABLE_THEME } from '@/components/notion-table/react';
import type {
  NotionTable,
  Column,
  Row,
  RowClickDetail,
  SelectionChangeDetail,
} from '@/components/notion-table/notion-table.js';
import { transactionsApi } from '@services/api';
import { getMerchantLogo } from '@/lib/brand-logos';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/EmptyState';
import type { Transaction, Category, Account } from '@/types/entities';

const COLUMNS: Column[] = [
  { key: 'logo', label: '', type: 'image', width: 40 },
  { key: 'date', label: 'Date', width: 120 },
  { key: 'name', label: 'Name' },
  { key: 'category', label: 'Category', width: 160, type: 'select' },
  { key: 'tags', label: 'Tags', width: 160, type: 'multiselect' },
  { key: 'account', label: 'Account', width: 160 },
  // Text, not number: the leading '+' that marks income must survive editing.
  { key: 'amount', label: 'Amount', width: 120, align: 'right' },
];
// A transfer's account cell reads "From → To" ("->" is accepted when typing).
const ARROW = /\s*(?:→|->)\s*/;

interface TransactionTableProps {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  tags?: { id: string; name: string }[];
  loading?: boolean;
  /** Account prefilled on new rows (falls back to the first account). */
  defaultAccountId?: string;
  onRowClick?: (transaction: Transaction) => void;
  /** Ctrl/Cmd+click toggles a row, Shift+click selects a range; the ids feed the page's bulk actions. */
  selectedIds?: string[];
  onSelectionChange?: (ids: string[]) => void;
  /** Inline editing, row/column handles and + New only exist while this is on. */
  editing?: boolean;
}

const byName = (list: { id: string; name: string }[]) =>
  new Map(list.map((x) => [x.name.trim().toLowerCase(), x.id]));
const sameSet = (a: string[], b: string[]) =>
  a.length === b.length && a.every((x) => b.includes(x));
const today = () => new Date().toISOString().slice(0, 10);

export function TransactionTable({
  transactions,
  accounts,
  categories,
  tags = [],
  loading,
  defaultAccountId,
  onRowClick,
  selectedIds = [],
  onSelectionChange,
  editing = false,
}: TransactionTableProps) {
  const ref = useRef<NotionTable>(null);
  const queryClient = useQueryClient();
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const list = useMemo(
    () =>
      [...(Array.isArray(transactions) ? transactions : [])].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
      ),
    [transactions],
  );
  const byId = useMemo(() => new Map(list.map((t) => [t.id, t])), [list]);
  const newAccountId = defaultAccountId ?? accounts[0]?.id;

  // O(1) lookups; names already joined onto each transaction win, so a row never shows
  // blank just because the (paginated) accounts list hasn't loaded or doesn't include it.
  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));
  const tagName = new Map(tags.map((t) => [t.id, t.name]));
  const tagNames = tags.map((t) => t.name).sort((a, b) => a.localeCompare(b));
  const categoryNames = categories.map((c) => c.name).sort((a, b) => a.localeCompare(b));

  const toRow = (t: Transaction): Row => {
    const from = t.account?.name ?? accountName.get(t.accountId) ?? t.paidBy?.name ?? '';
    const to = t.transferToAccountId ? (accountName.get(t.transferToAccountId) ?? '') : '';
    return {
      id: t.id,
      logo: (t.type !== 'transfer' && getMerchantLogo(t.merchantName)?.src) || '',
      date: String(t.date).slice(0, 10),
      name: t.name ?? '',
      category: t.category?.name ?? categoryName.get(t.categoryId) ?? '',
      tags: (t.tags ?? []).map((x) => tagName.get(x.id) ?? x.name),
      account: t.type === 'transfer' && to ? `${from} → ${to}` : from,
      amount: `${t.type === 'income' ? '+' : ''}${Number(t.amount)}`,
    };
  };

  // Keyed on content, not array identity: parents pass fresh arrays every render, and
  // re-setting the grid on each render would wipe a row the user just added.
  const snapshot = JSON.stringify(list.map(toRow));

  const load = () => {
    if (!ref.current) return;
    const options: Record<string, string[]> = { category: categoryNames, tags: tagNames };
    ref.current.columns = COLUMNS.map((c) => ({ ...c, options: options[c.key] }));
    ref.current.rowKey = 'id';
    ref.current.newRow = () => ({ date: today(), account: accountName.get(newAccountId) ?? '' });
    ref.current.rows = JSON.parse(snapshot);
    if (selectedIds.length) onSelectionChange?.([]);
    setDirty(false);
  };

  // Server data only replaces the grid while there are no unsaved edits.
  useEffect(() => {
    if (!dirty) load();
  }, [snapshot, loading, categoryNames.join('|'), tagNames.join('|')]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const markDirty = () => setDirty(true);
    // Only fired while read-only, i.e. outside edit mode.
    const open = (e: Event) => {
      const t = byId.get((e as CustomEvent<RowClickDetail>).detail.row.id as string);
      if (t) onRowClick?.(t);
    };
    const select = (e: Event) => {
      const rows = (e as CustomEvent<SelectionChangeDetail>).detail.rows;
      onSelectionChange?.(rows.map((r) => r.id as string).filter(Boolean));
    };
    el.addEventListener('change', markDirty);
    el.addEventListener('selection-change', select);
    el.addEventListener('row-click', open);
    return () => {
      el.removeEventListener('change', markDirty);
      el.removeEventListener('selection-change', select);
      el.removeEventListener('row-click', open);
    };
  }, [byId, onRowClick, onSelectionChange, loading]);

  // The page cleared its selection (after a bulk action, or "clear"): drop the highlight.
  useEffect(() => {
    if (!selectedIds.length) ref.current?.clearSelection();
  }, [selectedIds.length]);

  const save = async () => {
    const el = ref.current;
    if (!el) return;
    const catIds = byName(categories);
    const tagIds = byName(tags);
    const accIds = byName(accounts);
    const errors: string[] = [];
    const updates: Record<string, unknown>[] = [];
    const creates: Record<string, unknown>[] = [];
    const kept = new Set<string>();

    el.rows.forEach((row, i) => {
      const cell = (k: string) => String(row[k] ?? '').trim();
      const pickedTags = (row.tags as string[] | undefined) ?? [];
      const line = `Row ${i + 1}`;
      // rowKey = 'id': added and duplicated rows have no id, so any id is an original.
      const id = row.id as string | undefined;
      const original = id ? byId.get(id) : undefined;
      if (original) kept.add(id!);
      const before = original && toRow(original);
      // Only touched cells are parsed: a missing key (deleted column) or unchanged text is
      // left alone, so a name we can't resolve never blocks saving other edits.
      const touched = (k: string) =>
        row[k] !== undefined &&
        (!before ||
          (k === 'tags' ? !sameSet(pickedTags, before.tags as string[]) : cell(k) !== before[k]));
      const accountId = (name: string) => {
        const found = accIds.get(name.toLowerCase());
        if (!found) errors.push(`${line}: unknown account "${name}"`);
        return found;
      };

      const fields: Record<string, unknown> = {};
      if (touched('date')) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(cell('date')) || isNaN(Date.parse(cell('date'))))
          errors.push(`${line}: date must be YYYY-MM-DD`);
        else fields.date = cell('date');
      }
      if (touched('name') && cell('name')) fields.name = cell('name');
      if (touched('category')) {
        const name = cell('category');
        if (!name) fields.categoryId = null;
        else if (catIds.has(name.toLowerCase())) fields.categoryId = catIds.get(name.toLowerCase());
        else errors.push(`${line}: unknown category "${name}"`);
      }
      if (touched('tags'))
        fields.tagIds = pickedTags.map((n) => tagIds.get(n.toLowerCase())).filter(Boolean);
      const [from, to] = cell('account').split(ARROW);
      const transfer = to !== undefined;
      if (touched('account') && from) {
        fields.accountId = accountId(from);
        fields.transferToAccountId = transfer ? accountId(to) : null;
      }
      if (touched('amount') || touched('account')) {
        // "+500" is income, a plain number is an expense; "A → B" in Account is a transfer.
        const amount = Number(cell('amount').replace(/^\+/, ''));
        if (!cell('amount') || isNaN(amount)) errors.push(`${line}: amount must be a number`);
        else fields.amount = amount;
        fields.type = transfer ? 'transfer' : cell('amount').startsWith('+') ? 'income' : 'expense';
      }

      if (original) {
        const current: Record<string, unknown> = {
          date: String(original.date).slice(0, 10),
          name: original.name ?? '',
          categoryId: original.categoryId ?? null,
          accountId: original.accountId,
          transferToAccountId: original.transferToAccountId ?? null,
          amount: Number(original.amount),
          type: original.type,
          tagIds: (original.tags ?? []).map((x) => x.id),
        };
        const patch: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(fields))
          if (JSON.stringify(v) !== JSON.stringify(current[k])) patch[k] = v;
        if (Object.keys(patch).length) updates.push({ id, version: original.version, ...patch });
      } else if (cell('name') || cell('amount')) {
        // Rows holding only the + New prefill (date, account) are ignored.
        if (!fields.name) errors.push(`${line}: name is required`);
        fields.description = fields.name;
        fields.accountId ??= newAccountId;
        if (!fields.accountId) errors.push(`${line}: add an account first`);
        creates.push({ date: today(), ...fields });
      }
    });

    if (errors.length) {
      toast.error(errors.slice(0, 3).join('\n') + (errors.length > 3 ? '\n…' : ''));
      return;
    }
    const deleteIds = list.filter((t) => !kept.has(t.id)).map((t) => t.id);

    setSaving(true);
    try {
      const result: any =
        updates.length || deleteIds.length
          ? await transactionsApi.bulkApply({ updates, deleteIds })
          : null;
      await Promise.all(creates.map((c) => transactionsApi.create(c)));
      const failed = result?.errors?.length ?? 0;
      const summary = `${result?.updatedCount ?? 0} updated, ${creates.length} added, ${result?.deletedCount ?? 0} deleted`;
      if (failed) toast.error(`${summary}, ${failed} failed: ${result.errors[0].error}`);
      else toast.success(summary);
      setDirty(false);
      invalidateTransactionData(queryClient);
      queryClient.invalidateQueries({ queryKey: ['account'] });
    } catch (error: any) {
      const data = error?.response?.data;
      toast.error(String(data?.error?.message ?? data?.message ?? 'Failed to save transactions'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading transactions..." />;

  return (
    <div className="w-full rounded-lg bg-card text-sm shadow">
      <div className="px-4 py-3">
        <notion-table
          ref={ref}
          style={NOTION_TABLE_THEME}
          aria-label="Transactions"
          readonly={editing ? undefined : ''}
        />
      </div>
      {dirty && (
        <div className="sticky bottom-0 flex items-center justify-between rounded-b-lg bg-gradient-to-r from-primary to-primary-active px-4 py-2.5 text-primary-foreground">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4" />
            <span className="text-sm">Unsaved changes</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={load} disabled={saving}>
              <X className="h-4 w-4" />
              Discard
            </Button>
            <Button size="sm" onClick={save} disabled={saving}>
              {saving ? (
                'Saving...'
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  Save All
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
