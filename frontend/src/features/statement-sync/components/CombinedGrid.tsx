import { useEffect, useRef } from 'react';
import '@/components/notion-table/notion-table.js';
import type { Column, NotionTable } from '@/components/notion-table/notion-table.js';
import { NOTION_TABLE_THEME } from '@/components/notion-table/react';
import { CombinedRow, fromGridRows, toGridRows } from '../combine';

const COLUMNS: Column[] = [
  { key: 'date', label: 'Date', width: 120 },
  { key: 'description', label: 'Description' },
  { key: 'account', label: 'Account', width: 180, type: 'select' },
  // Text, not number: the leading '+' that marks money in must survive editing.
  { key: 'amount', label: 'Amount', width: 130, align: 'right' },
  { key: 'ref', label: 'Reference', width: 140 },
  { key: 'notes', label: 'Notes', width: 200 },
  { key: 'items', label: 'Items', width: 70, align: 'right', color: 't-gray', readonly: true },
  { key: 'from', label: 'From file', width: 180, color: 't-gray', readonly: true },
];

interface CombinedGridProps {
  rows: CombinedRow[];
  /** Bumped when the rows are replaced from outside (combine, AI clean up, undo). */
  version: number;
  onChange: (rows: CombinedRow[]) => void;
  /** The Account dropdown's choices; the first is filled in on rows added with + New. */
  accounts: string[];
}

/**
 * The combined lines in the app's editable grid (the one the Transactions page uses): type in
 * any cell, drag/duplicate/delete rows from their handle, + New to add one. Edits flow back
 * through `onChange`; the grid itself is only reloaded when `version` changes, so typing never
 * loses focus.
 */
export function CombinedGrid({ rows, version, onChange, accounts }: CombinedGridProps) {
  const ref = useRef<NotionTable>(null);
  // Latest values for the grid's event listeners, without re-binding them on every edit.
  const latest = useRef({ rows, onChange, accounts });
  latest.current = { rows, onChange, accounts };
  const accountsKey = accounts.join('|');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.rowKey = 'id';
    el.newRow = () => ({
      date: new Date().toISOString().slice(0, 10),
      account: latest.current.accounts[0] ?? '',
    });
    el.rows = toGridRows(latest.current.rows);
  }, [version]);

  // New choices (e.g. the app's accounts finished loading) re-render the grid with the same rows.
  useEffect(() => {
    if (!ref.current) return;
    ref.current.columns = COLUMNS.map((c) =>
      c.key === 'account' ? { ...c, options: latest.current.accounts } : { ...c },
    );
  }, [accountsKey]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => latest.current.onChange(fromGridRows(el.rows, latest.current.rows));
    el.addEventListener('change', sync);
    return () => el.removeEventListener('change', sync);
  }, []);

  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-card px-2 py-1 text-sm">
      <notion-table ref={ref} style={NOTION_TABLE_THEME} aria-label="Combined lines" />
    </div>
  );
}
