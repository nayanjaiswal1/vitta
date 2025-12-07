import React, { useMemo, useState, useRef, useCallback, useEffect } from 'react';
import { ColumnDef } from '@tanstack/react-table';
import { ElegantTable } from 'react-elegant-table';
import { format, isSameDay, isSameYear } from 'date-fns';
import {
    Edit, History, Trash2, Calendar,
    Paperclip, Upload, Save, X, Check,
    ShoppingCart, Home, Car, Utensils, Coffee,
    Smartphone, Heart, Briefcase, Gift, Zap,
    DollarSign, CreditCard, Wallet, Building2, Link2,
    TrendingUp, Users, Repeat, Mail, FileText, MessageSquare, Database
} from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';

interface Transaction {
    id: string;
    date: string;
    description: string;
    amount: number;
    type: 'income' | 'expense';
    categoryId: string;
    accountId: string;
    notes?: string;
    isVerified?: boolean;
    isMerged?: boolean;
    attachments?: string[];
    sourceType?: 'manual' | 'investment' | 'shared_expense' | 'recurring';
    sourceId?: string | null;
    source?: 'manual' | 'email' | 'file_import' | 'api' | 'chat';
    metadata?: Record<string, any>;
}

interface Category {
    id: string;
    name: string;
    icon?: string;
    color?: string;
}

interface Account {
    id: string;
    name: string;
    icon?: string;
    color?: string;
    type?: string;
}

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
    loading?: boolean;
    hiddenColumns?: string[];
}

const categoryIconMap: Record<string, any> = {
    'shopping': ShoppingCart,
    'home': Home,
    'transport': Car,
    'food': Utensils,
    'coffee': Coffee,
    'phone': Smartphone,
    'health': Heart,
    'work': Briefcase,
    'gift': Gift,
    'utilities': Zap,
    'salary': DollarSign,
};

const accountIconMap: Record<string, any> = {
    'bank': Building2,
    'card': CreditCard,
    'wallet': Wallet,
    'cash': DollarSign,
    'default': Wallet,
};

const EDITABLE_FIELDS = ['date', 'description', 'categoryId', 'accountId', 'amount'];

const sourceTypeIconMap: Record<string, any> = {
    'investment': TrendingUp,
    'shared_expense': Users,
    'recurring': Repeat,
};

const sourceIconMap: Record<string, any> = {
    'email': Mail,
    'file_import': FileText,
    'chat': MessageSquare,
    'api': Database,
};

const sourceLabels: Record<string, string> = {
    'email': 'From Email',
    'file_import': 'Imported',
    'chat': 'From Chat',
    'api': 'From API',
};

const sourceTypeLabels: Record<string, string> = {
    'investment': 'Investment',
    'shared_expense': 'Shared Expense',
    'recurring': 'Recurring',
    'manual': 'Manual',
};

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
    loading,
    hiddenColumns = [],
}: ElegantTransactionTableProps) {
    const { formatLocale } = useCurrency();
    const [editingCell, setEditingCell] = useState<{ id: string; field: string; rowIndex: number } | null>(null);
    const [pendingChanges, setPendingChanges] = useState<Map<string, PendingChange>>(new Map());
    const [isSaving, setIsSaving] = useState(false);
    const currentYear = new Date().getFullYear();

    const getCategoryData = (categoryId: string) => {
        return categories?.find((c: any) => c.id === categoryId) || { name: 'Uncategorized', icon: null, color: null };
    };

    const getAccountData = (accountId: string): Account => {
        const account = accounts?.find((a: any) => a.id === accountId);
        if (account) return account;
        return { id: '', name: 'Unknown', icon: null, type: 'default' };
    };

    const getCategoryIcon = (iconName: string | null) => {
        if (!iconName) return null;
        return categoryIconMap[iconName.toLowerCase()] || null;
    };

    const getAccountIcon = (account: Account) => {
        if (account.icon) {
            return accountIconMap[account.icon.toLowerCase()] || accountIconMap['default'];
        }
        return accountIconMap[account.type?.toLowerCase() || 'default'] || accountIconMap['default'];
    };

    const sortedTransactions = useMemo(() => {
        return [...transactions].sort((a, b) =>
            new Date(b.date).getTime() - new Date(a.date).getTime()
        );
    }, [transactions]);

    const getFieldValue = useCallback((id: string, field: string, originalValue: any) => {
        const key = `${id}-${field}`;
        const pending = pendingChanges.get(key);
        return pending ? pending.value : originalValue;
    }, [pendingChanges]);

    const trackChange = useCallback((id: string, field: string, value: any, originalValue: any) => {
        const key = `${id}-${field}`;
        setPendingChanges(prev => {
            const newMap = new Map(prev);
            if (value === originalValue) {
                newMap.delete(key);
            } else {
                newMap.set(key, { id, field, value, originalValue });
            }
            return newMap;
        });
    }, []);

    const navigateCell = useCallback((direction: 'next' | 'prev' | 'down' | 'up') => {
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
    }, [editingCell, sortedTransactions]);

    const handleKeyDown = useCallback((e: React.KeyboardEvent, id: string, field: string, getValue: () => any, originalValue: any) => {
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
    }, [trackChange, navigateCell]);

    const startEditing = useCallback((id: string, field: string) => {
        const rowIndex = sortedTransactions.findIndex(t => t.id === id);
        setEditingCell({ id, field, rowIndex });
    }, [sortedTransactions]);

    const handleBlur = useCallback((id: string, field: string, value: any, originalValue: any) => {
        trackChange(id, field, value, originalValue);
    }, [trackChange]);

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
    const inputStyle = "w-full h-full bg-transparent outline-none border-none text-sm focus:outline-none focus:ring-0 focus:border-transparent";
    const cellStyle = "h-8 flex items-center px-1";
    const editingStyle = "bg-blue-50/30"; // Very subtle background when editing, no rings/borders

    const columns = useMemo<ColumnDef<Transaction>[]>(
        () => [
            {
                accessorKey: 'date',
                header: 'Date',
                cell: ({ row, table }) => {
                    const rows = table.getRowModel().rows;
                    const currentIndex = rows.findIndex(r => r.id === row.id);
                    const currentDate = new Date(row.original.date);
                    const isEditing = editingCell?.id === row.original.id && editingCell?.field === 'date';
                    const displayValue = getFieldValue(row.original.id, 'date', row.original.date);
                    const hasChange = pendingChanges.has(`${row.original.id}-date`);

                    const showDate = currentIndex === 0 || !isSameDay(currentDate, new Date(rows[currentIndex - 1].original.date));

                    if (!showDate && !isEditing) {
                        return <div className={cellStyle} onClick={() => startEditing(row.original.id, 'date')} />;
                    }

                    const dateFormat = isSameYear(new Date(displayValue), new Date(currentYear, 0, 1)) ? 'MMM dd' : 'MMM dd, yyyy';

                    return (
                        <div
                            className={`${cellStyle} gap-1.5 cursor-text ${hasChange ? 'bg-amber-50' : ''} ${isEditing ? editingStyle : ''}`}
                            onClick={() => startEditing(row.original.id, 'date')}
                        >
                            <Calendar className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                            {isEditing ? (
                                <input
                                    type="date"
                                    defaultValue={displayValue}
                                    autoFocus
                                    onBlur={(e) => handleBlur(row.original.id, 'date', e.target.value, row.original.date)}
                                    onKeyDown={(e) => handleKeyDown(e, row.original.id, 'date', () => e.currentTarget.value, row.original.date)}
                                    className={inputStyle}
                                />
                            ) : (
                                <span className="text-sm text-gray-900">{format(new Date(displayValue), dateFormat)}</span>
                            )}
                        </div>
                    );
                },
                size: 120,
            },
            {
                accessorKey: 'sourceType',
                header: 'Source',
                cell: ({ row }) => {
                    const sourceType = row.original.sourceType;
                    const sourceId = row.original.sourceId;
                    const hasSource = sourceType && sourceType !== 'manual' && sourceId;

                    if (!hasSource) {
                        return <div className={cellStyle} />;
                    }

                    const SourceIcon = sourceTypeIconMap[sourceType] || Link2;
                    const label = sourceTypeLabels[sourceType] || 'Linked';

                    return (
                        <div className={`${cellStyle} gap-1.5 cursor-pointer hover:bg-blue-50`} title={`View ${label}`}>
                            <Link2 className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
                            <SourceIcon className="h-3.5 w-3.5 text-gray-500 flex-shrink-0" />
                        </div>
                    );
                },
                size: 70,
            },
            {
                accessorKey: 'description',
                header: 'Description',
                cell: ({ row }) => {
                    const isEditing = editingCell?.id === row.original.id && editingCell?.field === 'description';
                    const displayValue = getFieldValue(row.original.id, 'description', row.original.description);
                    const hasChange = pendingChanges.has(`${row.original.id}-description`);
                    const source = row.original.source;
                    const hasSourceIndicator = source && source !== 'manual';
                    const SourceIcon = hasSourceIndicator ? sourceIconMap[source] : null;
                    const sourceLabel = hasSourceIndicator ? sourceLabels[source] : null;

                    return (
                        <div
                            className={`${cellStyle} gap-1.5 cursor-text ${hasChange ? 'bg-amber-50' : ''} ${isEditing ? editingStyle : ''}`}
                            onClick={() => startEditing(row.original.id, 'description')}
                        >
                            {hasSourceIndicator && SourceIcon && !isEditing && (
                                <div className="flex-shrink-0" title={sourceLabel}>
                                    <SourceIcon className={`h-3.5 w-3.5 ${source === 'email' ? 'text-blue-500' : 'text-gray-400'}`} />
                                </div>
                            )}
                            {isEditing ? (
                                <input
                                    type="text"
                                    defaultValue={displayValue}
                                    autoFocus
                                    onBlur={(e) => handleBlur(row.original.id, 'description', e.target.value, row.original.description)}
                                    onKeyDown={(e) => handleKeyDown(e, row.original.id, 'description', () => e.currentTarget.value, row.original.description)}
                                    className={inputStyle}
                                />
                            ) : (
                                <span className="text-sm text-gray-900 truncate flex items-center gap-1">
                                    {displayValue}
                                    {source === 'email' && row.original.metadata?.confidence && (
                                        <span className="text-xs text-gray-400 font-normal">
                                            ({Math.round(row.original.metadata.confidence * 100)}%)
                                        </span>
                                    )}
                                </span>
                            )}
                        </div>
                    );
                },
                size: 250,
            },
            {
                accessorKey: 'categoryId',
                header: 'Category',
                cell: ({ row }) => {
                    const isEditing = editingCell?.id === row.original.id && editingCell?.field === 'categoryId';
                    const displayValue = getFieldValue(row.original.id, 'categoryId', row.original.categoryId);
                    const hasChange = pendingChanges.has(`${row.original.id}-categoryId`);
                    const category = getCategoryData(displayValue);
                    const CategoryIcon = getCategoryIcon(category.icon);

                    return (
                        <div
                            className={`${cellStyle} gap-1.5 cursor-pointer ${hasChange ? 'bg-amber-50' : ''} ${isEditing ? editingStyle : ''}`}
                            onClick={() => startEditing(row.original.id, 'categoryId')}
                        >
                            {isEditing ? (
                                <select
                                    defaultValue={displayValue}
                                    autoFocus
                                    onChange={(e) => {
                                        handleBlur(row.original.id, 'categoryId', e.target.value, row.original.categoryId);
                                        navigateCell('next');
                                    }}
                                    onBlur={(e) => handleBlur(row.original.id, 'categoryId', e.target.value, row.original.categoryId)}
                                    onKeyDown={(e) => handleKeyDown(e, row.original.id, 'categoryId', () => e.currentTarget.value, row.original.categoryId)}
                                    className={`${inputStyle} cursor-pointer`}
                                >
                                    <option value="">Uncategorized</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                                    ))}
                                </select>
                            ) : (
                                <>
                                    {CategoryIcon && <CategoryIcon className="h-3.5 w-3.5 text-gray-500 flex-shrink-0" />}
                                    <span className="text-sm text-gray-700">{category.name}</span>
                                </>
                            )}
                        </div>
                    );
                },
                size: 150,
            },
            {
                accessorKey: 'accountId',
                header: 'Account',
                cell: ({ row, table }) => {
                    const rows = table.getRowModel().rows;
                    const currentIndex = rows.findIndex(r => r.id === row.id);
                    const isEditing = editingCell?.id === row.original.id && editingCell?.field === 'accountId';
                    const displayValue = getFieldValue(row.original.id, 'accountId', row.original.accountId);
                    const hasChange = pendingChanges.has(`${row.original.id}-accountId`);
                    const account = getAccountData(displayValue);
                    const AccountIcon = getAccountIcon(account);

                    const showAccount = currentIndex === 0 || rows[currentIndex - 1].original.accountId !== row.original.accountId;

                    if (!showAccount && !isEditing && !hasChange) {
                        return <div className={cellStyle} onClick={() => startEditing(row.original.id, 'accountId')} />;
                    }

                    return (
                        <div
                            className={`${cellStyle} gap-1.5 cursor-pointer ${hasChange ? 'bg-amber-50' : ''} ${isEditing ? editingStyle : ''}`}
                            onClick={() => startEditing(row.original.id, 'accountId')}
                        >
                            {isEditing ? (
                                <select
                                    defaultValue={displayValue}
                                    autoFocus
                                    onChange={(e) => {
                                        handleBlur(row.original.id, 'accountId', e.target.value, row.original.accountId);
                                        navigateCell('next');
                                    }}
                                    onBlur={(e) => handleBlur(row.original.id, 'accountId', e.target.value, row.original.accountId)}
                                    onKeyDown={(e) => handleKeyDown(e, row.original.id, 'accountId', () => e.currentTarget.value, row.original.accountId)}
                                    className={`${inputStyle} cursor-pointer`}
                                >
                                    {accounts.map((acc) => (
                                        <option key={acc.id} value={acc.id}>{acc.name}</option>
                                    ))}
                                </select>
                            ) : (
                                <>
                                    <AccountIcon className="h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                                    <span className="text-sm text-gray-700">{account.name}</span>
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
                cell: ({ row }) => {
                    const isEditing = editingCell?.id === row.original.id && editingCell?.field === 'amount';
                    const displayValue = getFieldValue(row.original.id, 'amount', row.original.amount);
                    const hasChange = pendingChanges.has(`${row.original.id}-amount`);
                    const isIncome = row.original.type === 'income';
                    const hasAttachments = row.original.attachments && row.original.attachments.length > 0;

                    return (
                        <div
                            className={`${cellStyle} justify-end gap-1 cursor-text ${hasChange ? 'bg-amber-50' : ''} ${isEditing ? editingStyle : ''}`}
                            onClick={() => startEditing(row.original.id, 'amount')}
                        >
                            {isEditing ? (
                                <input
                                    type="number"
                                    step="0.01"
                                    defaultValue={displayValue}
                                    autoFocus
                                    onBlur={(e) => handleBlur(row.original.id, 'amount', parseFloat(e.target.value) || 0, row.original.amount)}
                                    onKeyDown={(e) => handleKeyDown(e, row.original.id, 'amount', () => parseFloat(e.currentTarget.value) || 0, row.original.amount)}
                                    className={`${inputStyle} text-right`}
                                />
                            ) : (
                                <>
                                    <span className={`text-sm font-medium ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                                        {isIncome ? '+' : '-'}{formatLocale(Number(displayValue))}
                                    </span>
                                    {hasAttachments && <Paperclip className="h-3 w-3 text-gray-400" />}
                                </>
                            )}
                        </div>
                    );
                },
                size: 130,
            },
        ],
        [categories, accounts, formatLocale, editingCell, currentYear, pendingChanges, getFieldValue, handleBlur, handleKeyDown, startEditing, navigateCell]
    ).filter(col => !hiddenColumns.includes((col as any).accessorKey));

    const rowActions = useMemo(() => {
        const actions = [
            { label: 'Full Edit', action: 'edit', icon: <Edit className="h-4 w-4" /> },
            { label: 'Add Attachment', action: 'attachment', icon: <Upload className="h-4 w-4" /> },
        ];
        if (onHistory) actions.push({ label: 'View History', action: 'history', icon: <History className="h-4 w-4" /> });
        actions.push({ label: 'Delete', action: 'delete', icon: <Trash2 className="h-4 w-4" /> });
        return actions;
    }, [onHistory]);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const [attachmentRowId, setAttachmentRowId] = useState<string | null>(null);

    const handleRowAction = (action: string, row: Transaction) => {
        switch (action) {
            case 'edit': onEdit(row); break;
            case 'delete': onDelete(row.id); break;
            case 'history': onHistory?.(row); break;
            case 'unmerge': onUnmerge?.(row.id); break;
            case 'attachment':
                setAttachmentRowId(row.id);
                fileInputRef.current?.click();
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
        return (
            <div className="rounded-lg bg-white p-12 text-center shadow">
                <p className="text-gray-500">Loading transactions...</p>
            </div>
        );
    }

    const hasChanges = pendingChanges.size > 0;
    const changedCount = new Set(Array.from(pendingChanges.values()).map(c => c.id)).size;

    return (
        <div className="w-full rounded-lg bg-white shadow overflow-hidden">
            <ElegantTable
                data={sortedTransactions}
                columns={columns}
                rowActions={rowActions}
                onRowAction={handleRowAction}
                onRowClick={handleRowClickInternal}
                emptyMessage="No transactions found."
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
                <div className="sticky bottom-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Save className="h-4 w-4" />
                        <span className="text-sm">{pendingChanges.size} changes in {changedCount} row{changedCount > 1 ? 's' : ''}</span>
                    </div>
                    <div className="flex gap-2">
                        <button onClick={handleDiscardChanges} className="px-3 py-1 text-sm bg-white/20 hover:bg-white/30 rounded">
                            <X className="h-4 w-4 inline mr-1" />Discard
                        </button>
                        <button
                            onClick={handleSaveChanges}
                            disabled={isSaving}
                            className="px-3 py-1 text-sm bg-white text-blue-600 hover:bg-blue-50 rounded font-medium disabled:opacity-50"
                        >
                            {isSaving ? 'Saving...' : <><Check className="h-4 w-4 inline mr-1" />Save All</>}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
