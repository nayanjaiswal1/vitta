import React, { useState, useEffect } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { format } from 'date-fns';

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

  // Fetch user accounts for transfer selection
  const { data: accounts = [] } = useQuery({
    queryKey: ['accounts'],
    queryFn: async () => {
      const response = await apiClient.get('/accounts');
      return Array.isArray(response) ? response : (response.data || []);
    },
  });

  // Fetch categories
  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => {
      const response = await apiClient.get('/categories');
      return Array.isArray(response) ? response : (response.data || []);
    },
  });

  // Fetch groups for group transactions
  const { data: groups = [] } = useQuery({
    queryKey: ['groups'],
    queryFn: async () => {
      const response = await apiClient.get('/groups');
      return Array.isArray(response) ? response : (response.data || []);
    },
  });

  // Fetch lend/borrow records
  const { data: lendBorrowRecords = [] } = useQuery({
    queryKey: ['lend-borrow'],
    queryFn: async () => {
      const response = await apiClient.get('/lend-borrow');
      return Array.isArray(response) ? response : (response.data || []);
    },
  });

  // Initialize transactions with AI suggestions
  useEffect(() => {
    setTransactions(
      parsedTransactions.map((tx) => ({
        ...tx,
        // Use AI-suggested transaction type if available, otherwise default based on debit/credit
        transactionType: (tx as any).transactionType || (tx.type === 'credit' ? 'income' : 'expense'),
        // Use AI-suggested category if available
        categoryId: (tx as any).suggestedCategory || undefined,
      }))
    );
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
      const response = await apiClient.post('/transactions/bulk-import', {
        accountId,
        statementId,
        transactions: transactions.filter((tx) => !tx.skip),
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
    setTransactions((prev) =>
      prev.map((tx, i) => (i === index ? { ...tx, ...updates } : tx))
    );
  };

  const toggleSkip = (index: number) => {
    updateTransaction(index, { skip: !transactions[index].skip });
  };

  const toggleSelectAll = () => {
    const allSelected = transactions.every((tx) => !tx.skip);
    setTransactions((prev) => prev.map((tx) => ({ ...tx, skip: allSelected })));
  };

  const detectSelfTransfers = () => {
    const dateAmountMap = new Map<string, number[]>();

    transactions.forEach((tx, index) => {
      if (tx.skip) return;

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
        .filter((tx) => !tx.skip)
        .map((tx) => ({
          description: tx.editedDescription || tx.description,
          amount: tx.editedAmount || tx.amount,
        }));

      const response = await apiClient.post('/ai/categorize-bulk', {
        transactions: transactionsToProcess,
      });

      if (response.results) {
        const updates = [...transactions];
        let successCount = 0;

        transactions.forEach((tx, index) => {
          if (!tx.skip) {
            const resultIndex = successCount;
            const result = response.results[resultIndex];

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

  const getTransactionTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      income: 'bg-green-100 text-green-800',
      expense: 'bg-red-100 text-red-800',
      transfer: 'bg-blue-100 text-blue-800',
      lend: 'bg-purple-100 text-purple-800',
      borrow: 'bg-orange-100 text-orange-800',
      group: 'bg-yellow-100 text-yellow-800',
    };
    return colors[type] || 'bg-gray-100 text-gray-800';
  };

  const selectedCount = transactions.filter((tx) => !tx.skip).length;
  const totalAmount = transactions
    .filter((tx) => !tx.skip)
    .reduce((sum, tx) => sum + (tx.editedAmount || tx.amount), 0);

  return (
    <div className="space-y-4">
      {/* Account Validation Warning */}
      {showAccountWarning && accountValidation && !accountValidation.isValid && (
        <Card className="border-orange-200 bg-orange-50">
          <CardHeader>
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5" />
              <div className="flex-1">
                <CardTitle className="text-orange-900">Account Mismatch Warning</CardTitle>
                <CardDescription className="text-orange-700 mt-2">
                  {accountValidation.warnings.map((warning: string, i: number) => (
                    <div key={i}>{warning}</div>
                  ))}
                </CardDescription>
                {accountValidation.suggestions?.length > 0 && (
                  <div className="mt-3">
                    <p className="text-sm font-medium text-orange-900">
                      Suggested accounts:
                    </p>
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
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowAccountWarning(false)}
              >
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
              <Button variant="outline" size="sm" onClick={toggleSelectAll}>
                {transactions.every((tx) => !tx.skip) ? 'Deselect All' : 'Select All'}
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
          <div className="flex items-center gap-4 mt-4 pt-4 border-t">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="createTag"
                checked={createStatementTag}
                onCheckedChange={(checked) => setCreateStatementTag(checked as boolean)}
              />
              <Label htmlFor="createTag" className="text-sm">
                Create statement tag
              </Label>
            </div>
            {createStatementTag && (
              <Input
                placeholder="Tag name (optional)"
                value={statementTagName}
                onChange={(e) => setStatementTagName(e.target.value)}
                className="max-w-xs"
              />
            )}
          </div>
        </CardHeader>
      </Card>

      {/* Transactions Table - All Editable */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead className="w-32">Date</TableHead>
                  <TableHead className="min-w-[200px]">Description</TableHead>
                  <TableHead className="w-32">Type</TableHead>
                  <TableHead className="w-32 text-right">Amount</TableHead>
                  <TableHead className="w-48">Category</TableHead>
                  <TableHead className="w-48">Link To</TableHead>
                  <TableHead className="w-40">Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx, index) => (
                  <TableRow
                    key={index}
                    className={tx.skip ? 'opacity-50 bg-gray-50' : ''}
                  >
                    <TableCell>
                      <Checkbox
                        checked={!tx.skip}
                        onCheckedChange={() => toggleSkip(index)}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="date"
                        value={tx.editedDate || tx.date}
                        onChange={(e) =>
                          updateTransaction(index, { editedDate: e.target.value })
                        }
                        className="w-full"
                      />
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Input
                          value={tx.editedDescription || tx.description}
                          onChange={(e) =>
                            updateTransaction(index, { editedDescription: e.target.value })
                          }
                          className="w-full"
                        />
                        {tx.isSelfTransfer && (
                          <Badge variant="outline" className="text-xs">
                            <ArrowRightLeft className="h-3 w-3 mr-1" />
                            Self-Transfer
                          </Badge>
                        )}
                        {tx.isDuplicate && (
                          <Badge variant="outline" className="text-xs text-orange-600">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Possible Duplicate
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={tx.transactionType}
                        onValueChange={(value) =>
                          updateTransaction(index, { transactionType: value as any })
                        }
                      >
                        <SelectTrigger className="w-full">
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
                    </TableCell>
                    <TableCell className="text-right">
                      <Input
                        type="number"
                        step="0.01"
                        value={tx.editedAmount || tx.amount}
                        onChange={(e) =>
                          updateTransaction(index, {
                            editedAmount: parseFloat(e.target.value),
                          })
                        }
                        className="w-full text-right"
                      />
                    </TableCell>
                    <TableCell>
                      <Select
                        value={tx.categoryId || ''}
                        onValueChange={(value) =>
                          updateTransaction(index, { categoryId: value })
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.isArray(categories) && categories.map((cat: any) => (
                            <SelectItem key={cat.id} value={cat.id}>
                              {cat.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      {tx.transactionType === 'transfer' && (
                        <Select
                          value={tx.transferToAccountId || ''}
                          onValueChange={(value) =>
                            updateTransaction(index, { transferToAccountId: value })
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Transfer to..." />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.isArray(accounts) && accounts.filter((acc: any) => acc.id !== accountId).map((acc: any) => (
                              <SelectItem key={acc.id} value={acc.id}>
                                {acc.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {tx.transactionType === 'group' && (
                        <Select
                          value={tx.groupTransactionId || ''}
                          onValueChange={(value) =>
                            updateTransaction(index, { groupTransactionId: value })
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="Select group..." />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.isArray(groups) && groups.map((group: any) => (
                              <SelectItem key={group.id} value={group.id}>
                                {group.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                      {(tx.transactionType === 'lend' || tx.transactionType === 'borrow') && (
                        <Select
                          value={tx.lendBorrowId || ''}
                          onValueChange={(value) =>
                            updateTransaction(index, { lendBorrowId: value })
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder={`Select ${tx.transactionType === 'lend' ? 'lent to' : 'borrowed from'}...`} />
                          </SelectTrigger>
                          <SelectContent>
                            {Array.isArray(lendBorrowRecords) && lendBorrowRecords
                              .filter((record: any) => record.type === tx.transactionType)
                              .map((record: any) => (
                                <SelectItem key={record.id} value={record.id}>
                                  {record.personName} - ₹{record.amount} ({record.status})
                                </SelectItem>
                              ))}
                            {(!Array.isArray(lendBorrowRecords) || lendBorrowRecords.filter((r: any) => r.type === tx.transactionType).length === 0) && (
                              <SelectItem value="" disabled>
                                No {tx.transactionType} records found
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                      )}
                    </TableCell>
                    <TableCell>
                      <Input
                        value={tx.notes || ''}
                        onChange={(e) =>
                          updateTransaction(index, { notes: e.target.value })
                        }
                        placeholder="Add notes..."
                        className="w-full"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Import Results Dialog */}
      <Dialog open={showResultsDialog} onOpenChange={setShowResultsDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import Results</DialogTitle>
            <DialogDescription>
              Summary of the transaction import process
            </DialogDescription>
          </DialogHeader>

          {importResults && (
            <div className="space-y-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <CheckCircle2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
                      <div className="text-2xl font-bold">{importResults.imported}</div>
                      <div className="text-xs text-muted-foreground">Imported</div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <AlertCircle className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                      <div className="text-2xl font-bold">{importResults.duplicates}</div>
                      <div className="text-xs text-muted-foreground">Duplicates</div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <X className="h-8 w-8 text-gray-600 mx-auto mb-2" />
                      <div className="text-2xl font-bold">{importResults.skipped}</div>
                      <div className="text-xs text-muted-foreground">Skipped</div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <AlertTriangle className="h-8 w-8 text-red-600 mx-auto mb-2" />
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
                    {importResults.selfTransferPairs.length} pair(s) of self-transfers were linked together
                  </p>
                </div>
              )}

              {/* Warnings/Details */}
              {importResults.warnings?.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Details:</h4>
                  <div className="space-y-1 max-h-60 overflow-y-auto">
                    {importResults.warnings.map((warning: string, i: number) => (
                      <div key={i} className="text-sm text-muted-foreground bg-gray-50 p-2 rounded">
                        {warning}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button onClick={() => setShowResultsDialog(false)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
