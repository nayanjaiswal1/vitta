import React, { useMemo, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { ColumnDef } from '@tanstack/react-table';
import { ElegantTable } from '@/design-system';
import { format, isSameDay, isSameYear } from 'date-fns';
import {
  Calendar,
  Paperclip,
  Save,
  X,
  Check,
  Link2,
  PenLine,
  SlidersHorizontal,
  ShieldCheck,
  ArrowLeftRight,
} from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import type { CurrencyCode } from '@/utils/currency';
import {
  getAccountIcon,
  getTransactionIcon,
  sourceTypeIconMap,
  sourceIconMap,
  sourceLabels,
  sourceTypeLabels,
} from '../utils/transactionIcons';
import {
  accountLabel,
  isInflow,
  TRANSACTION_KIND_LABELS,
  transactionKind,
} from '../utils/transactionKind';
import type { Transaction, Category, Account } from '@/types/entities';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/EmptyState';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { getFilteredActions, TRANSACTION_TABLE_ACTIONS } from '@/config/transaction-actions.config';

interface PendingChange {
  id: string;
  field: string;
  value: any;
  originalValue: any;
}

interface ElegantTransactionTableProps {
  transactions: Transaction[];
  accounts: Account[];
  categories: Category[];
  tags: any[];
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
  onHistory?: (transaction: Transaction) => void;
  onUnmerge?: (id: string) => void;
  onBulkUpdate?: (changes: { id: string; data: Record<string, any> }[]) => Promise<void>;
  onAddAttachment?: (id: string, files: FileList) => void;
  onRowClick?: (transaction: Transaction) => void;
  onSplit?: (transaction: Transaction) => void;
  onNavigateToSource?: (sourceType: string, sourceId: string) => void;
  onLink?: (transaction: Transaction) => void;
  onVerify?: (transaction: Transaction) => void;
  loading?: boolean;
  hiddenColumns?: string[];
  fullPageEmptyState?: boolean;
  accountId?: string;
}

const EDITABLE_FIELDS = ['date', 'description', 'categoryId', 'accountId', 'amount'];
const COLUMN_VISIBILITY_STORAGE_KEY = 'fms-transactions-hidden-columns';
const COLUMN_OPTIONS = [
  { key: 'date', label: 'Date' },
  { key: 'description', label: 'Description' },
  { key: 'accountId', label: 'Paid by' },
  { key: 'amount', label: 'Amount' },
];

export function ElegantTransactionTable({
  transactions,
  accounts,
  categories,
  onEdit,
  onDelete,
  onHistory,
  onUnmerge,
  onBulkUpdate,
  onAddAttachment,
  onRowClick,
  onSplit,
  onNavigateToSource,
  onLink,
  onVerify,
  loading,
  hiddenColumns = [],
  fullPageEmptyState,
  accountId,
}: ElegantTransactionTableProps) {
  const { formatLocale } = useCurrency();
  const navigate = useNavigate();
  const [editingCell, setEditingCell] = useState<{
    id: string;
    field: string;
    rowIndex: number;
  } | null>(null);
  const [pendingChanges, setPendingChanges] = useState<Map<string, PendingChange>>(new Map());
  const [isSaving, setIsSaving] = useState(false);
  // ponytail: single page-level toggle gates inline cell editing for every row
  const [editModeEnabled, setEditModeEnabled] = useState(false);
  const [userHiddenColumns, setUserHiddenColumns] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(COLUMN_VISIBILITY_STORAGE_KEY) || '[]');
    } catch {
      return [];
    }
  });
  const toggleColumnVisibility = (key: string) => {
    setUserHiddenColumns((prev) => {
      const next = prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key];
      localStorage.setItem(COLUMN_VISIBILITY_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };
  const currentYear = new Date().getFullYear();

  const getCategoryData = (categoryId: string) => {
    return (
      categories?.find((c: any) => c.id === categoryId) || {
        name: 'Uncategorized',
        icon: null,
        color: null,
      }
    );
  };

  const getAccountData = (accountId: string): Account => {
    const account = accounts?.find((a: any) => a.id === accountId);
    if (account) return account;
    return { id: '', name: 'Unknown', icon: null, type: 'other' as const, balance: 0, userId: '' };
  };

  const sortedTransactions = useMemo(() => {
    const transactionsArray = Array.isArray(transactions) ? transactions : [];
    return [...transactionsArray].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  }, [transactions]);

  const getFieldValue = useCallback(
    (id: string, field: string, originalValue: any) => {
      const key = `${id}-${field}`;
      const pending = pendingChanges.get(key);
      return pending ? pending.value : originalValue;
    },
    [pendingChanges],
  );

  const trackChange = useCallback((id: string, field: string, value: any, originalValue: any) => {
    const key = `${id}-${field}`;
    setPendingChanges((prev) => {
      const newMap = new Map(prev);
      if (value === originalValue) {
        newMap.delete(key);
      } else {
        newMap.set(key, { id, field, value, originalValue });
      }
      return newMap;
    });
  }, []);

  const navigateCell = useCallback(
    (direction: 'next' | 'prev' | 'down' | 'up') => {
      if (!editingCell) return;

      const currentFieldIndex = EDITABLE_FIELDS.indexOf(editingCell.field);
      let newFieldIndex = currentFieldIndex;
      let newRowIndex = editingCell.rowIndex;

      if (direction === 'next') {
        newFieldIndex++;
        if (newFieldIndex >= EDITABLE_FIELDS.length) {
          newFieldIndex = 0;
          newRowIndex++;
        }
      } else if (direction === 'prev') {
        newFieldIndex--;
        if (newFieldIndex < 0) {
          newFieldIndex = EDITABLE_FIELDS.length - 1;
          newRowIndex--;
        }
      } else if (direction === 'down') {
        newRowIndex++;
      } else if (direction === 'up') {
        newRowIndex--;
      }

      if (newRowIndex < 0 || newRowIndex >= sortedTransactions.length) {
        setEditingCell(null);
        return;
      }

      const newTransaction = sortedTransactions[newRowIndex];
      setEditingCell({
        id: newTransaction.id,
        field: EDITABLE_FIELDS[newFieldIndex],
        rowIndex: newRowIndex,
      });
    },
    [editingCell, sortedTransactions],
  );

  const handleKeyDown = useCallback(
    (
      e: React.KeyboardEvent,
      id: string,
      field: string,
      getValue: () => any,
      originalValue: any,
    ) => {
      if (e.key === 'Tab') {
        e.preventDefault();
        trackChange(id, field, getValue(), originalValue);
        navigateCell(e.shiftKey ? 'prev' : 'next');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        trackChange(id, field, getValue(), originalValue);
        navigateCell('down');
      } else if (e.key === 'Escape') {
        setEditingCell(null);
      }
    },
    [trackChange, navigateCell],
  );

  const startEditing = useCallback(
    (id: string, field: string, e?: React.MouseEvent) => {
      e?.stopPropagation(); // keep the row's onRowClick from also firing on the same click
      if (!editModeEnabled) return; // inline edit only works while edit mode is on
      const rowIndex = sortedTransactions.findIndex((t) => t.id === id);
      setEditingCell({ id, field, rowIndex });
    },
    [sortedTransactions, editModeEnabled],
  );

  const handleBlur = useCallback(
    (id: string, field: string, value: any, originalValue: any) => {
      trackChange(id, field, value, originalValue);
    },
    [trackChange],
  );

  const handleDiscardChanges = useCallback(() => {
    setPendingChanges(new Map());
    setEditingCell(null);
  }, []);

  const handleSaveChanges = useCallback(async () => {
    if (pendingChanges.size === 0 || !onBulkUpdate) return;

    setIsSaving(true);
    try {
      // Group changes by transaction ID
      const changesByTransaction = new Map<string, Record<string, any>>();
      pendingChanges.forEach((change) => {
        const existing = changesByTransaction.get(change.id) || {};
        existing[change.field] = change.value;
        changesByTransaction.set(change.id, existing);
      });

      // Since backend uses PATCH, just send the changed fields
      // But sanitize values - empty categoryId should be null, not empty string
      const updates = Array.from(changesByTransaction.entries()).map(([id, changedFields]) => {
        const sanitized: Record<string, any> = {};
        Object.entries(changedFields).forEach(([key, value]) => {
          if (key === 'categoryId' && value === '') {
            sanitized[key] = null;
          } else if (key === 'amount') {
            sanitized[key] = Number(value);
          } else {
            sanitized[key] = value;
          }
        });
        return { id, data: sanitized };
      });

      await onBulkUpdate(updates);
      setPendingChanges(new Map());
      setEditingCell(null);
    } catch (error) {
      console.error('Bulk update failed:', error);
      // Don't clear pending changes on error so user can retry
    } finally {
      setIsSaving(false);
    }
  }, [pendingChanges, onBulkUpdate]);

  const handleFileUpload = (id: string, event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files && event.target.files.length > 0) {
      onAddAttachment?.(id, event.target.files);
    }
  };

  // Seamless input style - completely blends with cell like Excel (no borders, no outlines)
  const inputStyle =
    'w-full h-full bg-transparent outline-none border-none text-sm focus:outline-none focus:ring-0 focus:border-transparent text-foreground';
  const cellStyle = 'h-8 flex items-center px-1';
  const editingStyle = 'bg-primary/5'; // Very subtle background when editing, no rings/borders

  const columns = useMemo<ColumnDef<Transaction>[]>(
    () => [
      {
        accessorKey: 'date',
        header: 'Date',
        cell: ({ row, table }) => {
          const rows = table.getRowModel().rows;
          const currentIndex = rows.findIndex((r) => r.id === row.id);
          const currentDate = new Date(row.original.date);
          const isEditing = editingCell?.id === row.original.id && editingCell?.field === 'date';
          const displayValue = getFieldValue(row.original.id, 'date', row.original.date);
          const hasChange = pendingChanges.has(`${row.original.id}-date`);

          const showDate =
            currentIndex === 0 ||
            !isSameDay(currentDate, new Date(rows[currentIndex - 1].original.date));

          if (!showDate && !isEditing) {
            return (
              <div
                className={cellStyle}
                onClick={(e) => startEditing(row.original.id, 'date', e)}
              />
            );
          }

          const dateFormat = isSameYear(new Date(displayValue), new Date(currentYear, 0, 1))
            ? 'MMM dd'
            : 'MMM dd, yyyy';

          return (
            <div
              className={`${cellStyle} gap-1.5 cursor-text ${hasChange ? 'bg-warning/10' : ''} ${isEditing ? editingStyle : ''}`}
              onClick={(e) => startEditing(row.original.id, 'date', e)}
            >
              <Calendar className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
              {isEditing ? (
                <input
                  type="date"
                  defaultValue={displayValue}
                  autoFocus
                  onBlur={(e) =>
                    handleBlur(row.original.id, 'date', e.target.value, row.original.date)
                  }
                  onKeyDown={(e) =>
                    handleKeyDown(
                      e,
                      row.original.id,
                      'date',
                      () => e.currentTarget.value,
                      row.original.date,
                    )
                  }
                  className={inputStyle}
                />
              ) : (
                <span className="text-sm text-foreground">
                  {format(new Date(displayValue), dateFormat)}
                </span>
              )}
            </div>
          );
        },
        size: 120,
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => {
          const isEditing =
            editingCell?.id === row.original.id && editingCell?.field === 'description';
          const displayValue = getFieldValue(
            row.original.id,
            'description',
            row.original.description,
          );
          const hasChange = pendingChanges.has(`${row.original.id}-description`);
          const source = row.original.source;
          const hasSourceIndicator = source && source !== 'manual';
          const SourceIcon = hasSourceIndicator ? sourceIconMap[source] : null;
          const confidence = row.original.metadata?.confidence as number | undefined;
          const sourceLabel = hasSourceIndicator
            ? source === 'email' && confidence
              ? `${sourceLabels[source]} (${Math.round(confidence * 100)}% confidence)`
              : sourceLabels[source]
            : null;
          const sourceType = row.original.sourceType;
          const sourceId = row.original.sourceId;
          const hasLinkedSource = sourceType && sourceType !== 'manual' && sourceId;
          const LinkedSourceIcon = hasLinkedSource ? sourceTypeIconMap[sourceType] || Link2 : null;
          const linkedSourceLabel = hasLinkedSource
            ? sourceTypeLabels[sourceType] || 'Linked'
            : null;
          const handleLinkedSourceClick = (e: React.MouseEvent) => {
            e.stopPropagation();
            if (onNavigateToSource) {
              onNavigateToSource(sourceType, sourceId);
              return;
            }
            const routes: Record<string, string> = {
              investment: `/investments/${sourceId}`,
              shared_expense: `/groups/${sourceId}`,
              lend_borrow: `/lend-borrow/${sourceId}`,
              group: `/groups/${sourceId}`,
              recurring: `/transactions/${sourceId}`,
            };
            const route = routes[sourceType];
            if (route) {
              navigate(route);
            }
          };
          const aiDisplayName = (row.original as any).aiDisplayName;
          const attachmentCount = row.original.attachments?.length || 0;
          const hasAttachments = attachmentCount > 0;
          const needsVerification = !!row.original.reviewRequired;
          const handleVerifyClick = (e: React.MouseEvent) => {
            e.stopPropagation();
            onVerify?.(row.original);
          };
          const TxnIcon = !isEditing ? getTransactionIcon(row.original as any) : null;
          const primaryText = aiDisplayName || displayValue;
          const showSubtitle = aiDisplayName && aiDisplayName !== displayValue;

          const isEditingCategory =
            editingCell?.id === row.original.id && editingCell?.field === 'categoryId';
          const categoryValue = getFieldValue(
            row.original.id,
            'categoryId',
            row.original.categoryId,
          );
          const categoryHasChange = pendingChanges.has(`${row.original.id}-categoryId`);
          const category = getCategoryData(categoryValue);

          return (
            <div
              className={`${cellStyle} gap-1.5 cursor-text ${hasChange ? 'bg-warning/10' : ''} ${isEditing ? editingStyle : ''}`}
              onClick={(e) => startEditing(row.original.id, 'description', e)}
            >
              {isEditing ? (
                <input
                  type="text"
                  defaultValue={displayValue}
                  autoFocus
                  onBlur={(e) =>
                    handleBlur(
                      row.original.id,
                      'description',
                      e.target.value,
                      row.original.description,
                    )
                  }
                  onKeyDown={(e) =>
                    handleKeyDown(
                      e,
                      row.original.id,
                      'description',
                      () => e.currentTarget.value,
                      row.original.description,
                    )
                  }
                  className={inputStyle}
                />
              ) : (
                // Icons live inline with the title line (not as siblings of the whole
                // title+subtitle block) so they align with the title text itself instead of
                // floating vertically centered between the two lines.
                <span className="min-w-0 flex flex-col justify-center">
                  <span className="flex min-w-0 items-center gap-1">
                    {isEditingCategory ? (
                      <select
                        defaultValue={categoryValue}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          handleBlur(
                            row.original.id,
                            'categoryId',
                            e.target.value,
                            row.original.categoryId,
                          );
                          setEditingCell(null);
                        }}
                        onBlur={(e) =>
                          handleBlur(
                            row.original.id,
                            'categoryId',
                            e.target.value,
                            row.original.categoryId,
                          )
                        }
                        onKeyDown={(e) =>
                          handleKeyDown(
                            e,
                            row.original.id,
                            'categoryId',
                            () => e.currentTarget.value,
                            row.original.categoryId,
                          )
                        }
                        className={`${inputStyle} flex-shrink-0 w-auto cursor-pointer`}
                      >
                        <option value="">Uncategorized</option>
                        {Array.isArray(categories) &&
                          categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                      </select>
                    ) : (
                      TxnIcon && (
                        <span
                          className={`flex-shrink-0 cursor-pointer rounded ${categoryHasChange ? 'bg-warning/10' : ''}`}
                          title={category.name}
                          onClick={(e) => startEditing(row.original.id, 'categoryId', e)}
                        >
                          <TxnIcon className="h-3.5 w-3.5 text-muted-foreground" />
                        </span>
                      )
                    )}
                    {hasSourceIndicator && SourceIcon && (
                      <span className="flex-shrink-0" title={sourceLabel}>
                        <SourceIcon
                          className={`h-3.5 w-3.5 ${source === 'email' ? 'text-primary' : 'text-muted-foreground'}`}
                        />
                      </span>
                    )}
                    {hasLinkedSource && LinkedSourceIcon && (
                      <span
                        className="flex-shrink-0 cursor-pointer"
                        title={`View ${linkedSourceLabel} - Click to open`}
                        onClick={handleLinkedSourceClick}
                      >
                        <LinkedSourceIcon className="h-3.5 w-3.5 text-primary" />
                      </span>
                    )}
                    {hasAttachments && (
                      <span
                        className="flex-shrink-0"
                        title={`${attachmentCount} attachment${attachmentCount > 1 ? 's' : ''}`}
                      >
                        <Paperclip className="h-3 w-3 text-muted-foreground" />
                      </span>
                    )}
                    {needsVerification && (
                      <button
                        type="button"
                        className="flex flex-shrink-0 items-center gap-0.5 rounded-full bg-warning/10 px-1.5 py-0.5 text-warning hover:bg-warning/20"
                        title="Needs verification — click to verify"
                        onClick={handleVerifyClick}
                      >
                        <ShieldCheck className="h-3 w-3" />
                        <span className="text-[10px] font-medium leading-none">Verify</span>
                      </button>
                    )}
                    <span className="truncate text-sm text-foreground">{primaryText}</span>
                  </span>
                  {showSubtitle && (
                    <span className="text-xs text-muted-foreground truncate">{displayValue}</span>
                  )}
                </span>
              )}
            </div>
          );
        },
        size: 250,
      },
      {
        accessorKey: 'accountId',
        header: 'Paid by',
        cell: ({ row, table }) => {
          const paidBy = (row.original as any).paidBy;
          if (paidBy?.kind === 'participant') {
            return (
              <div className={`${cellStyle} gap-1.5`}>
                <div className="flex -space-x-1.5">
                  {(paidBy.participants || []).slice(0, 4).map((p: any) => (
                    <div
                      key={p.memberId}
                      title={p.name}
                      className="flex h-5 w-5 items-center justify-center rounded-full border-2 border-card bg-primary/20 text-[9px] font-medium text-primary"
                    >
                      {p.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                  ))}
                </div>
                <span className="truncate text-sm text-foreground">{paidBy.name}</span>
              </div>
            );
          }

          const rows = table.getRowModel().rows;
          const currentIndex = rows.findIndex((r) => r.id === row.id);
          const isEditing =
            editingCell?.id === row.original.id && editingCell?.field === 'accountId';
          const displayValue = getFieldValue(row.original.id, 'accountId', row.original.accountId);
          const hasChange = pendingChanges.has(`${row.original.id}-accountId`);
          const account = getAccountData(displayValue);
          const AccountIcon = getAccountIcon(account);

          const isTransfer = row.original.type === 'transfer';
          const showAccount =
            isTransfer ||
            currentIndex === 0 ||
            rows[currentIndex - 1].original.type === 'transfer' ||
            rows[currentIndex - 1].original.accountId !== row.original.accountId;

          if (!showAccount && !isEditing && !hasChange) {
            return (
              <div
                className={cellStyle}
                onClick={(e) => startEditing(row.original.id, 'accountId', e)}
              />
            );
          }

          return (
            <div
              className={`${cellStyle} gap-1.5 cursor-pointer ${hasChange ? 'bg-warning/10' : ''} ${isEditing ? editingStyle : ''}`}
              onClick={(e) => startEditing(row.original.id, 'accountId', e)}
            >
              {isEditing ? (
                <select
                  defaultValue={displayValue}
                  autoFocus
                  onChange={(e) => {
                    handleBlur(
                      row.original.id,
                      'accountId',
                      e.target.value,
                      row.original.accountId,
                    );
                    navigateCell('next');
                  }}
                  onBlur={(e) =>
                    handleBlur(row.original.id, 'accountId', e.target.value, row.original.accountId)
                  }
                  onKeyDown={(e) =>
                    handleKeyDown(
                      e,
                      row.original.id,
                      'accountId',
                      () => e.currentTarget.value,
                      row.original.accountId,
                    )
                  }
                  className={`${inputStyle} cursor-pointer`}
                >
                  {Array.isArray(accounts) &&
                    accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name}
                      </option>
                    ))}
                </select>
              ) : (
                <>
                  {isTransfer ? (
                    <ArrowLeftRight className="h-3.5 w-3.5 text-info flex-shrink-0" />
                  ) : (
                    <AccountIcon className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                  )}
                  {(() => {
                    const label = accountLabel(
                      { ...row.original, accountId: displayValue },
                      (id) => getAccountData(id).name,
                    );
                    return (
                      <span className="truncate text-sm text-foreground" title={label}>
                        {label}
                      </span>
                    );
                  })()}
                </>
              )}
            </div>
          );
        },
        size: 140,
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        meta: { align: 'center' },
        cell: ({ row }) => {
          const isEditing = editingCell?.id === row.original.id && editingCell?.field === 'amount';
          const displayValue = getFieldValue(row.original.id, 'amount', row.original.amount);
          const hasChange = pendingChanges.has(`${row.original.id}-amount`);
          const kind = transactionKind(row.original);
          // Cashback/refunds linked to this purchase: show what it really cost.
          const refunded = row.original.refundedAmount || 0;
          const txnCurrency = (row.original.currency ||
            getAccountData(row.original.accountId)?.currency) as CurrencyCode | undefined;

          return (
            <div
              className={`${cellStyle} justify-center gap-1 cursor-text ${hasChange ? 'bg-warning/10' : ''} ${isEditing ? editingStyle : ''}`}
              onClick={(e) => startEditing(row.original.id, 'amount', e)}
            >
              {isEditing ? (
                <input
                  type="number"
                  step="0.01"
                  defaultValue={displayValue}
                  autoFocus
                  onBlur={(e) =>
                    handleBlur(
                      row.original.id,
                      'amount',
                      parseFloat(e.target.value) || 0,
                      row.original.amount,
                    )
                  }
                  onKeyDown={(e) =>
                    handleKeyDown(
                      e,
                      row.original.id,
                      'amount',
                      () => parseFloat(e.currentTarget.value) || 0,
                      row.original.amount,
                    )
                  }
                  className={`${inputStyle} text-center`}
                />
              ) : (
                <span
                  className={`whitespace-nowrap text-sm font-medium ${
                    isInflow(kind)
                      ? 'text-success'
                      : kind === 'transfer'
                        ? 'text-muted-foreground'
                        : 'text-foreground'
                  }`}
                  title={
                    refunded
                      ? `${formatLocale(Number(displayValue), txnCurrency)} − ${formatLocale(refunded, txnCurrency)} cashback/refund`
                      : kind === 'refund' || kind === 'transfer'
                        ? TRANSACTION_KIND_LABELS[kind]
                        : undefined
                  }
                >
                  {refunded > 0 && (
                    <span className="mr-1 text-xs font-normal text-muted-foreground line-through">
                      {formatLocale(Number(displayValue), txnCurrency)}
                    </span>
                  )}
                  {kind === 'refund' && '+'}
                  {formatLocale(Math.abs(Number(displayValue) - refunded), txnCurrency)}
                </span>
              )}
            </div>
          );
        },
        size: 150,
      },
    ],
    [
      categories,
      accounts,
      formatLocale,
      editingCell,
      currentYear,
      pendingChanges,
      getFieldValue,
      handleBlur,
      handleKeyDown,
      startEditing,
      navigateCell,
    ],
  ).filter(
    (col) =>
      !hiddenColumns.includes((col as any).accessorKey) &&
      !userHiddenColumns.includes((col as any).accessorKey),
  );

  const rowActions = useMemo(() => {
    // Build available callbacks for conditional action rendering
    const availableCallbacks = {
      onHistory: !!onHistory,
      onLink: !!onLink,
      onSplit: !!onSplit,
      onAddAttachment: !!onAddAttachment,
    };

    // Filter base actions based on availability and conditions
    const filteredActions = getFilteredActions(
      TRANSACTION_TABLE_ACTIONS,
      {}, // Generic transaction object for condition checking
      availableCallbacks,
    );

    // Convert to legacy action format for ElegantTable compatibility
    return filteredActions.map((action) => ({
      label: action.label,
      action: action.id,
      icon: action.icon,
      className: action.variant === 'destructive' ? 'text-destructive' : undefined,
      separator: action.variant === 'destructive' ? ('before' as const) : undefined,
    }));
  }, [onHistory, onSplit, onLink, onAddAttachment]);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachmentRowId, setAttachmentRowId] = useState<string | null>(null);

  const handleRowAction = (action: string, row: Transaction) => {
    switch (action) {
      case 'edit':
        onEdit(row);
        break;
      case 'delete':
        onDelete(row.id);
        break;
      case 'history':
        onHistory?.(row);
        break;
      case 'unmerge':
        onUnmerge?.(row.id);
        break;
      case 'attachment':
        setAttachmentRowId(row.id);
        fileInputRef.current?.click();
        break;
      case 'split':
        onSplit?.(row);
        break;
      case 'link':
        onLink?.(row);
        break;
    }
  };

  const handleRowClickInternal = (row: Transaction) => {
    // Don't trigger if currently editing
    if (editingCell) return;

    // Trigger the row click handler if provided
    if (onRowClick) {
      onRowClick(row);
    }
  };

  if (loading) {
    return <LoadingState message="Loading transactions..." />;
  }

  const hasChanges = pendingChanges.size > 0;
  const changedCount = new Set(Array.from(pendingChanges.values()).map((c) => c.id)).size;

  return (
    <div className="w-full rounded-lg bg-card shadow overflow-hidden">
      <div className="flex items-center justify-end gap-2 border-b px-4 py-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="px-2" title="Columns">
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Show columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {COLUMN_OPTIONS.filter((c) => !hiddenColumns.includes(c.key)).map((c) => (
              <DropdownMenuCheckboxItem
                key={c.key}
                checked={!userHiddenColumns.includes(c.key)}
                onCheckedChange={() => toggleColumnVisibility(c.key)}
                onSelect={(e) => e.preventDefault()}
              >
                {c.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant={editModeEnabled ? 'default' : 'outline'}
          size="sm"
          onClick={() => {
            setEditModeEnabled((prev) => !prev);
            setEditingCell(null);
          }}
        >
          <PenLine className="h-4 w-4" />
          {editModeEnabled ? 'Done Editing' : 'Edit'}
        </Button>
      </div>
      <ElegantTable
        data={sortedTransactions}
        columns={columns}
        rowActions={rowActions}
        onRowAction={handleRowAction}
        onRowClick={handleRowClickInternal}
        emptyMessage="No transactions found."
        emptyAction={{
          label: 'Add Your First Transaction',
          onClick: () =>
            navigate('/transactions/new', {
              state: accountId ? { defaultAccountId: accountId } : undefined,
            }),
        }}
        emptyFullPage={fullPageEmptyState}
        isLoading={loading}
        virtualize={sortedTransactions.length > 50}
        estimatedRowHeight={36}
        tableLayout="auto"
        useFixedWidth={false}
        actionsHeader="Actions"
        actionsColumnWidth={80}
      />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          if (attachmentRowId && e.target.files) {
            handleFileUpload(attachmentRowId, e);
            setAttachmentRowId(null);
          }
        }}
        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
      />

      {hasChanges && (
        <div className="sticky bottom-0 bg-gradient-to-r from-primary to-primary-active text-primary-foreground px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Save className="h-4 w-4" />
            <span className="text-sm">
              {pendingChanges.size} changes in {changedCount} row{changedCount > 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleDiscardChanges}>
              <X className="h-4 w-4" />
              Discard
            </Button>
            <Button size="sm" onClick={handleSaveChanges} disabled={isSaving}>
              {isSaving ? (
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
