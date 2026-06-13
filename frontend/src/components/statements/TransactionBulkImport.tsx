import React, { useState, useEffect, useMemo } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/design-system/Card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/design-system/Badge';
import { Checkbox } from '@/design-system/Checkbox';
import { Input } from '@/design-system/Input';
import { Label } from '@/design-system/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/design-system/Select';
import { Modal } from '@/design-system/Modal';
import {
  AlertCircle,
  CheckCircle2,
  X,
  Upload,
  RefreshCw,
  AlertTriangle,
  ArrowRightLeft,
  Sparkles,
} from 'lucide-react';
import { apiClient } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { ElegantTable } from '@/design-system/ElegantTable';
import { ColumnDef } from '@tanstack/react-table';

interface ParsedTransaction {
  date: string;
  description: string;
  amount: number;
  type: 'debit' | 'credit';
  balance?: number;
  reference?: string;
  category?: string;
}

interface EditableTransaction extends ParsedTransaction {
  id: string; // Added for table key
  originalIndex: number; // To track original array index
  editedDescription?: string;
  editedAmount?: number;
  editedDate?: string;
  editedType?: 'debit' | 'credit';
  transactionType?: 'income' | 'expense' | 'transfer' | 'lend' | 'borrow' | 'group';
  categoryId?: string;
  transferToAccountId?: string;
  tags?: string[];
  notes?: string;
  skip?: boolean;
  isSelfTransfer?: boolean;
  linkedTransactionIndex?: number;
  isDuplicate?: boolean;
  duplicateReason?: string;
  lendBorrowId?: string;
  groupTransactionId?: string;
}

interface TransactionBulkImportProps {
  statementId: string;
  accountId: string;
  parsedTransactions: ParsedTransaction[];
  parsedAccountNumber?: string;
  parsedBankName?: string;
  onImportComplete?: () => void;
}

export function TransactionBulkImport({
  statementId,
  accountId,
  parsedTransactions,
  parsedAccountNumber,
  parsedBankName,
  onImportComplete,
}: TransactionBulkImportProps) {
  const { toast } = useToast();
  const [transactions, setTransactions] = useState<EditableTransaction[]>([]);
  const [showAccountWarning, setShowAccountWarning] = useState(false);
  const [accountValidation, setAccountValidation] = useState<any>(null);
  const [createStatementTag, setCreateStatementTag] = useState(true);
  const [statementTagName, setStatementTagName] = useState('');
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [importResults, setImportResults] = useState<any>(null);
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({});

  // Fetch user accounts for transfer selection
  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await apiClient.get('/accounts');
      return Array.isArray(response) ? response : response.data || [];
    },
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await apiClient.get('/categories');
      return Array.isArray(response) ? response : response.data || [];
    },
  });

  // Fetch groups for group transactions
  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const response = await apiClient.get('/groups');
      return Array.isArray(response) ? response : response.data || [];
    },
  });

  // Fetch lend/borrow records
  const { data: lendBorrowRecords = [] } = useQuery({
    queryKey: ['lend-borrow'],
    queryFn: async () => {
      const response = await apiClient.get('/lend-borrow');
      return Array.isArray(response) ? response : response.data || [];
    },
  });

  // Initialize transactions with AI suggestions
  useEffect(() => {
    const initialTransactions = parsedTransactions.map((tx, index) => ({
      ...tx,
      // Use AI-suggested transaction type if available, otherwise default based on debit/credit
      transactionType: (tx as any).transactionType || (tx.type === 'credit' ? 'income' : 'expense'),
      // Use AI-suggested category if available
      categoryId: (tx as any).suggestedCategory || undefined,
      // Add a unique ID for the table if not present
      id: `tx-${index}`,
      originalIndex: index,
    }));
    setTransactions(initialTransactions);

    // Initialize selection (all selected by default)
    const initialSelection: Record<string, boolean> = {};
    initialTransactions.forEach((tx) => {
      initialSelection[tx.id] = true;
    });
    setRowSelection(initialSelection);
  }, [parsedTransactions]);

  // Validate account match on mount
  useEffect(() => {
    if (parsedAccountNumber || parsedBankName) {
      validateAccountMatch();
    }
  }, [accountId, parsedAccountNumber, parsedBankName]);

  const validateAccountMatch = async () => {
    try {
      const response = await apiClient.post('/transactions/validate-account-match', {
        accountId,
        statementId,
        parsedAccountNumber,
        parsedBankName,
      });

      const validation = response.data;
      setAccountValidation(validation);

      if (!validation.isValid) {
        setShowAccountWarning(true);
      }
    } catch (error) {
      console.error('Account validation error:', error);
    }
  };

  const bulkImportMutation = useMutation({
    mutationFn: async () => {
      // Filter transactions based on row selection
      const selectedTransactions = transactions.filter((tx) => rowSelection[tx.id]);

      const response = await apiClient.post('/transactions/bulk-import', {
        accountId,
        statementId,
        transactions: selectedTransactions,
        createStatementTag,
        statementTagName: statementTagName || undefined,
      });
      return response.data;
    },
    onSuccess: (data) => {
      setImportResults(data);
      setShowResultsDialog(true);

      toast({
        title: 'Import Completed',
        description: `${data.imported} imported, ${data.duplicates} duplicates skipped, ${data.errors} errors`,
      });

      if (data.imported > 0) {
        onImportComplete?.();
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Import Failed',
        description: error.response?.data?.message || 'Failed to import transactions',
        variant: 'destructive',
      });
    },
  });

  const updateTransaction = (index: number, updates: Partial<EditableTransaction>) => {
    setTransactions((prev) => prev.map((tx, i) => (i === index ? { ...tx, ...updates } : tx)));
  };

  const detectSelfTransfers = () => {
    const dateAmountMap = new Map<string, number[]>();

    // Only consider selected transactions
    transactions.forEach((tx, index) => {
      if (!rowSelection[tx.id]) return;

      const dateKey = tx.editedDate || tx.date;
      const amount = Math.abs(tx.editedAmount || tx.amount);
      const key = `${dateKey}_${amount}`;

      if (!dateAmountMap.has(key)) {
        dateAmountMap.set(key, []);
      }
      dateAmountMap.get(key)!.push(index);
    });

    let foundCount = 0;

    // Mark matching debits and credits
    for (const indices of dateAmountMap.values()) {
      if (indices.length >= 2) {
        for (let i = 0; i < indices.length; i++) {
          for (let j = i + 1; j < indices.length; j++) {
            const tx1 = transactions[indices[i]];
            const tx2 = transactions[indices[j]];

            if (tx1.type !== tx2.type) {
              updateTransaction(indices[i], {
                isSelfTransfer: true,
                linkedTransactionIndex: indices[j],
                transactionType: 'transfer',
              });
              updateTransaction(indices[j], {
                isSelfTransfer: true,
                linkedTransactionIndex: indices[i],
                transactionType: 'transfer',
              });
              foundCount += 2;
            }
          }
        }
      }
    }

    toast({
      title: 'Self-Transfers Detected',
      description: `${foundCount} potential self-transfers have been marked.`,
    });
  };

  const [isAiCategorizing, setIsAiCategorizing] = useState(false);

  const aiSuggestCategories = async () => {
    setIsAiCategorizing(true);
    try {
      const transactionsToProcess = transactions
        .filter((tx) => rowSelection[tx.id])
        .map((tx) => ({
          description: tx.editedDescription || tx.description,
          amount: tx.editedAmount || tx.amount,
        }));

      const response = (await apiClient.post<{ results: any[] }>('/ai/categorize-bulk', {
        transactions: transactionsToProcess,
      })) as any as { results: any[] };

      if (response.results) {
        const updates = [...transactions];
        let successCount = 0;
        let resultIndex = 0;

        transactions.forEach((tx, index) => {
          if (rowSelection[tx.id]) {
            const result = response.results[resultIndex];
            resultIndex++;

            if (result?.success && result.suggestedCategory) {
              updates[index] = {
                ...updates[index],
                categoryId: result.suggestedCategory.id,
              };
              successCount++;
            }
          }
        });

        setTransactions(updates);
        toast({
          title: 'AI Categorization Complete',
          description: `Successfully categorized ${successCount} transactions.`,
        });
      }
    } catch (error: any) {
      toast({
        title: 'AI Categorization Failed',
        description: error.response?.data?.message || 'Failed to categorize transactions with AI',
        variant: 'destructive',
      });
    } finally {
      setIsAiCategorizing(false);
    }
  };

  const selectedCount = Object.keys(rowSelection).length;
  const totalAmount = transactions
    .filter((tx) => rowSelection[tx.id])
    .reduce((sum, tx) => sum + (tx.editedAmount || tx.amount), 0);

  // Column Definitions
  const columns = useMemo<ColumnDef<EditableTransaction>[]>(
    () => [
      {
        accessorKey: 'date',
        header: 'Date',
        cell: ({ row }) => {
          const tx = row.original;
          const index = (tx as any).originalIndex;
          return (
            <div className="h-full flex items-center px-1">
              <input
                type="date"
                value={tx.editedDate || tx.date}
                onChange={(e) => updateTransaction(index, { editedDate: e.target.value })}
                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm h-8"
              />
            </div>
          );
        },
        size: 130,
      },
      {
        accessorKey: 'description',
        header: 'Description',
        cell: ({ row }) => {
          const tx = row.original;
          const index = (tx as any).originalIndex;
          return (
            <div className="h-full flex flex-col justify-center px-1 py-1">
              <input
                value={tx.editedDescription || tx.description}
                onChange={(e) => updateTransaction(index, { editedDescription: e.target.value })}
                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm font-medium h-6"
              />
              <div className="flex gap-1 mt-0.5">
                {tx.isSelfTransfer && (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1 py-0 h-4 border-primary/20 text-primary bg-primary/10"
                  >
                    <ArrowRightLeft className="h-2 w-2 mr-1" />
                    Self-Transfer
                  </Badge>
                )}
                {tx.isDuplicate && (
                  <Badge
                    variant="outline"
                    className="text-[10px] px-1 py-0 h-4 border-warning/30 text-warning bg-warning/10"
                  >
                    <AlertCircle className="h-2 w-2 mr-1" />
                    Duplicate
                  </Badge>
                )}
              </div>
            </div>
          );
        },
        size: 280,
      },
      {
        accessorKey: 'transactionType',
        header: 'Type',
        cell: ({ row }) => {
          const tx = row.original;
          const index = (tx as any).originalIndex;
          return (
            <div className="h-full flex items-center px-1">
              <Select
                value={tx.transactionType}
                onValueChange={(value) =>
                  updateTransaction(index, { transactionType: value as any })
                }
              >
                <SelectTrigger className="w-full h-8 border-none bg-transparent focus:ring-0 px-2 shadow-none">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="transfer">Transfer</SelectItem>
                  <SelectItem value="lend">Lend</SelectItem>
                  <SelectItem value="borrow">Borrow</SelectItem>
                  <SelectItem value="group">Group</SelectItem>
                </SelectContent>
              </Select>
            </div>
          );
        },
        size: 110,
      },
      {
        accessorKey: 'amount',
        header: 'Amount',
        cell: ({ row }) => {
          const tx = row.original;
          const index = (tx as any).originalIndex;
          return (
            <div className="h-full flex items-center px-1">
              <input
                type="number"
                step="0.01"
                value={tx.editedAmount || tx.amount}
                onChange={(e) =>
                  updateTransaction(index, {
                    editedAmount: parseFloat(e.target.value),
                  })
                }
                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm text-right h-8 font-mono"
              />
            </div>
          );
        },
        size: 100,
      },
      {
        accessorKey: 'categoryId',
        header: 'Category',
        cell: ({ row }) => {
          const tx = row.original;
          const index = (tx as any).originalIndex;
          return (
            <div className="h-full flex items-center px-1">
              <Select
                value={tx.categoryId || ''}
                onValueChange={(value) => updateTransaction(index, { categoryId: value })}
              >
                <SelectTrigger className="w-full h-8 border-none bg-transparent focus:ring-0 px-2 shadow-none text-muted-foreground">
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {Array.isArray(categories) &&
                    categories.map((cat: any) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          );
        },
        size: 160,
      },
      {
        id: 'linkTo',
        header: 'Link To',
        cell: ({ row }) => {
          const tx = row.original;
          const index = (tx as any).originalIndex;

          if (tx.transactionType === 'transfer') {
            return (
              <div className="h-full flex items-center px-1">
                <Select
                  value={tx.transferToAccountId || ''}
                  onValueChange={(value) =>
                    updateTransaction(index, { transferToAccountId: value })
                  }
                >
                  <SelectTrigger className="w-full h-8 border-none bg-transparent focus:ring-0 px-2 shadow-none">
                    <SelectValue placeholder="Transfer to..." />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(accounts) &&
                      accounts
                        .filter((acc: any) => acc.id !== accountId)
                        .map((acc: any) => (
                          <SelectItem key={acc.id} value={acc.id}>
                            {acc.name}
                          </SelectItem>
                        ))}
                  </SelectContent>
                </Select>
              </div>
            );
          }

          if (tx.transactionType === 'group') {
            return (
              <div className="h-full flex items-center px-1">
                <Select
                  value={tx.groupTransactionId || ''}
                  onValueChange={(value) => updateTransaction(index, { groupTransactionId: value })}
                >
                  <SelectTrigger className="w-full h-8 border-none bg-transparent focus:ring-0 px-2 shadow-none">
                    <SelectValue placeholder="Select group..." />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(groups) &&
                      groups.map((group: any) => (
                        <SelectItem key={group.id} value={group.id}>
                          {group.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            );
          }

          if (tx.transactionType === 'lend' || tx.transactionType === 'borrow') {
            return (
              <div className="h-full flex items-center px-1">
                <Select
                  value={tx.lendBorrowId || ''}
                  onValueChange={(value) => updateTransaction(index, { lendBorrowId: value })}
                >
                  <SelectTrigger className="w-full h-8 border-none bg-transparent focus:ring-0 px-2 shadow-none">
                    <SelectValue
                      placeholder={`Select ${tx.transactionType === 'lend' ? 'lent to' : 'borrowed from'}...`}
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.isArray(lendBorrowRecords) &&
                      lendBorrowRecords
                        .filter((record: any) => record.type === tx.transactionType)
                        .map((record: any) => (
                          <SelectItem key={record.id} value={record.id}>
                            {record.personName} - ₹{record.amount} ({record.status})
                          </SelectItem>
                        ))}
                    {(!Array.isArray(lendBorrowRecords) ||
                      lendBorrowRecords.filter((r: any) => r.type === tx.transactionType).length ===
                        0) && (
                      <SelectItem value="" disabled>
                        No {tx.transactionType} records found
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              </div>
            );
          }

          return null;
        },
        size: 160,
      },
      {
        accessorKey: 'notes',
        header: 'Notes',
        cell: ({ row }) => {
          const tx = row.original;
          const index = (tx as any).originalIndex;
          return (
            <div className="h-full flex items-center px-1">
              <input
                value={tx.notes || ''}
                onChange={(e) => updateTransaction(index, { notes: e.target.value })}
                placeholder="Add notes..."
                className="w-full bg-transparent border-none focus:ring-0 p-0 text-sm h-8 placeholder:text-muted-foreground/50"
              />
            </div>
          );
        },
        size: 150,
      },
    ],
    [transactions, categories, accounts, groups, lendBorrowRecords, accountId],
  );

  return (
    <div className="space-y-4">
      {/* Account Validation Warning */}
      {showAccountWarning && accountValidation && !accountValidation.isValid && (
        <Card className="border-warning/30 bg-warning/10">
          <CardHeader>
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
              <div className="flex-1">
                <CardTitle className="text-warning">Account Mismatch Warning</CardTitle>
                <CardDescription className="text-warning mt-2">
                  {accountValidation.warnings.map((warning: string, i: number) => (
                    <div key={i}>{warning}</div>
                  ))}
                </CardDescription>
                {accountValidation.suggestions?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-warning">Suggested accounts:</p>
                    <div className="space-y-1 mt-2">
                      {accountValidation.suggestions.map((suggestion: any) => (
                        <div key={suggestion.accountId} className="text-sm">
                          {suggestion.accountName} ({suggestion.confidence}% match)
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <Button variant="ghost" size="sm" onClick={() => setShowAccountWarning(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
        </Card>
      )}

      {/* Import Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Import {parsedTransactions.length} Transactions</CardTitle>
              <CardDescription>
                {selectedCount} selected • Total: ${totalAmount.toFixed(2)}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={aiSuggestCategories}
                disabled={isAiCategorizing || selectedCount === 0}
              >
                <Sparkles className="h-4 w-4 mr-2" />
                {isAiCategorizing ? 'Categorizing...' : 'AI Suggest Categories'}
              </Button>
              <Button variant="outline" size="sm" onClick={detectSelfTransfers}>
                <ArrowRightLeft className="h-4 w-4 mr-2" />
                Detect Self-Transfers
              </Button>
              <Button
                onClick={() => bulkImportMutation.mutate()}
                disabled={selectedCount === 0 || bulkImportMutation.isPending}
              >
                {bulkImportMutation.isPending ? (
                  <>
                    <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Import {selectedCount} Transactions
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Statement Tag Option */}
          <div className="mt-6 rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-center gap-2 mb-2">
              <Checkbox
                id="createTag"
                checked={createStatementTag}
                onCheckedChange={(checked) => setCreateStatementTag(checked as boolean)}
                className="data-[state=checked]:bg-primary data-[state=checked]:border-primary"
              />
              <Label htmlFor="createTag" className="text-sm font-medium cursor-pointer">
                Create statement tag
              </Label>
            </div>

            <div className="pl-6">
              <p className="text-xs text-muted-foreground mb-3">
                Automatically tag all imported transactions with a unique statement identifier for
                easy filtering later.
              </p>
              {createStatementTag && (
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Tag name (optional)"
                    value={statementTagName}
                    onChange={(e) => setStatementTagName(e.target.value)}
                    className="max-w-md bg-background"
                  />
                  <span className="text-xs text-muted-foreground">
                    Leave empty to use default tag format
                  </span>
                </div>
              )}
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Transactions Table - Elegant Table */}
      <div className="rounded-lg border bg-card text-card-foreground shadow-sm overflow-hidden h-[600px] flex flex-col">
        <ElegantTable
          data={transactions}
          columns={columns}
          enableRowSelection={true}
          rowSelection={rowSelection}
          onSelectionChange={setRowSelection}
          virtualize={true}
          estimatedRowHeight={48}
          tableLayout="fixed"
          useFixedWidth={false}
          emptyMessage="No transactions to import"
        />
      </div>

      {/* Import Results Dialog */}
      <Modal
        isOpen={showResultsDialog}
        onClose={() => setShowResultsDialog(false)}
        title="Import Results"
        description="Summary of the transaction import process"
        size="2xl"
        footer={<Button onClick={() => setShowResultsDialog(false)}>Close</Button>}
      >
        {importResults && (
          <div className="space-y-4">
            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <CheckCircle2 className="h-8 w-8 text-success mx-auto mb-2" />
                    <div className="text-2xl font-bold">{importResults.imported}</div>
                    <div className="text-xs text-muted-foreground">Imported</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <AlertCircle className="h-8 w-8 text-warning mx-auto mb-2" />
                    <div className="text-2xl font-bold">{importResults.duplicates}</div>
                    <div className="text-xs text-muted-foreground">Duplicates</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <X className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                    <div className="text-2xl font-bold">{importResults.skipped}</div>
                    <div className="text-xs text-muted-foreground">Skipped</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <AlertTriangle className="h-8 w-8 text-destructive mx-auto mb-2" />
                    <div className="text-2xl font-bold">{importResults.errors}</div>
                    <div className="text-xs text-muted-foreground">Errors</div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Self-Transfer Pairs */}
            {importResults.selfTransferPairs?.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Self-Transfers Detected:</h4>
                <p className="text-sm text-muted-foreground">
                  {importResults.selfTransferPairs.length} pair(s) of self-transfers were linked
                  together
                </p>
              </div>
            )}

            {/* Warnings/Details */}
            {importResults.warnings?.length > 0 && (
              <div>
                <h4 className="font-medium mb-2">Details:</h4>
                <div className="space-y-1 max-h-60 overflow-y-auto">
                  {importResults.warnings.map((warning: string, i: number) => (
                    <div key={i} className="text-sm text-muted-foreground bg-muted/10 p-2 rounded">
                      {warning}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
