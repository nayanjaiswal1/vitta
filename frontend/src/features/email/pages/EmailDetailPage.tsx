import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button, selectClassName, Card, QueryBoundary } from '@/design-system';
import { DatePicker } from '@/components/ui/date-picker';
import { FormInput } from '@/components/ui/form-input';
import { Badge } from '@/design-system';
import { toast } from 'sonner';
import api from '@/services/api';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';
import { PageTitle } from '@/components/ui/PageTitle';
import type { ParsedEmailTransaction } from '@/types/transaction.types';

const EmailDetailPage: React.FC = () => {
  const { emailId } = useParams<{ emailId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { setLabel, clearLabel } = useBreadcrumbContext();

  const [isEditing, setIsEditing] = useState(false);
  const [editedTransactions, setEditedTransactions] = useState<ParsedEmailTransaction[]>([]);

  // Fetch email details
  const {
    data: email,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['email-message', emailId],
    queryFn: async () => {
      const response: any = await api.get(`/email/messages/${emailId}`);
      return response;
    },
    enabled: !!emailId,
  });

  // Register email subject in breadcrumb
  useEffect(() => {
    if (email?.subject && emailId) {
      const path = `/email/messages/${emailId}`;
      setLabel(path, email.subject);
      return () => clearLabel(path);
    }
  }, [email?.subject, emailId, setLabel, clearLabel]);

  // Update parsed data mutation
  const updateMutation = useMutation({
    mutationFn: async (data: { transactions: ParsedEmailTransaction[] }) => {
      const response: any = await api.patch(`/email/messages/${emailId}/parsed-data`, data);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-message', emailId] });
      queryClient.invalidateQueries({ queryKey: ['email-messages'] });
      setIsEditing(false);
      toast.success('Parsed data updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to update data');
    },
  });

  // Reparse mutation
  const reparseMutation = useMutation({
    mutationFn: async () => {
      const response: any = await api.post(`/email/messages/${emailId}/reparse`);
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['email-message', emailId] });
      toast.success('Email reparsed successfully');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to reparse email');
    },
  });

  const handleStartEdit = () => {
    setEditedTransactions(email?.parsedData?.transactions || []);
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    updateMutation.mutate({ transactions: editedTransactions });
  };

  const handleAddTransaction = () => {
    setEditedTransactions([
      ...editedTransactions,
      {
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        description: '',
        type: 'expense',
        confidence: 1.0,
      },
    ]);
  };

  const handleRemoveTransaction = (index: number) => {
    setEditedTransactions(editedTransactions.filter((_, i) => i !== index));
  };

  const handleUpdateTransaction = (index: number, field: string, value: any) => {
    const updated = [...editedTransactions];
    updated[index] = { ...updated[index], [field]: value };
    setEditedTransactions(updated);
  };

  return (
    <QueryBoundary
      isLoading={isLoading}
      isFetching={isFetching}
      isError={isError}
      data={email}
      onRetry={refetch}
      isEmpty={(e) => !e}
      loadingMessage="Loading email details..."
      errorTitle="Failed to load email"
      empty={{
        title: 'Email not found',
        action: { label: 'Back to List', onClick: () => navigate('/email/messages') },
      }}
    >
      <div className="p-6 max-w-5xl mx-auto">
        <PageTitle
          title="Email Details"
          actions={
            (email.parsingStatus === 'failed' || email.parsingStatus === 'skipped') && (
              <Button onClick={() => reparseMutation.mutate()} disabled={reparseMutation.isPending}>
                {reparseMutation.isPending ? 'Reparsing...' : 'Reparse Email'}
              </Button>
            )
          }
        />

        {/* Email Information */}
        <Card className="p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Email Information</h2>
            <Badge variant={email.parsingStatus === 'success' ? 'success' : 'destructive'}>
              {email.parsingStatus}
            </Badge>
          </div>

          <div className="space-y-3">
            <div>
              <span className="text-sm font-medium text-muted-foreground">From:</span>
              <p className="text-foreground">{email.from}</p>
            </div>

            <div>
              <span className="text-sm font-medium text-muted-foreground">Subject:</span>
              <p className="text-foreground">{email.subject}</p>
            </div>

            <div>
              <span className="text-sm font-medium text-muted-foreground">Date:</span>
              <p className="text-foreground">{new Date(email.emailDate).toLocaleString()}</p>
            </div>

            {email.parsedData?.aiProvider && (
              <div>
                <span className="text-sm font-medium text-muted-foreground">Parsed by:</span>
                <p className="text-foreground">
                  {email.parsedData.aiProvider}
                  {email.parsedData.aiModel && ` (${email.parsedData.aiModel})`}
                </p>
              </div>
            )}

            {email.parsedAt && (
              <div>
                <span className="text-sm font-medium text-muted-foreground">Parsed at:</span>
                <p className="text-foreground">{new Date(email.parsedAt).toLocaleString()}</p>
              </div>
            )}

            {email.parsingError && (
              <div className="p-3 bg-destructive/10 border border-destructive/30 rounded">
                <span className="text-sm font-medium text-destructive">Error:</span>
                <p className="text-destructive mt-1">{email.parsingError}</p>
              </div>
            )}
          </div>
        </Card>

        {/* Email Content */}
        <Card className="p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Email Content</h2>
          <div className="prose max-w-none">
            <div className="p-4 bg-muted rounded max-h-96 overflow-y-auto">
              <pre className="whitespace-pre-wrap text-sm text-foreground">
                {email.textContent || 'No text content'}
              </pre>
            </div>
          </div>
        </Card>

        {/* Parsed Transactions */}
        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Parsed Transactions</h2>
            <div className="flex space-x-2">
              {!isEditing ? (
                <Button onClick={handleStartEdit} variant="outline">
                  Edit Transactions
                </Button>
              ) : (
                <>
                  <Button onClick={handleAddTransaction} variant="outline">
                    Add Transaction
                  </Button>
                  <Button onClick={handleSaveEdit} disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </Button>
                  <Button onClick={() => setIsEditing(false)} variant="outline">
                    Cancel
                  </Button>
                </>
              )}
            </div>
          </div>

          {!isEditing ? (
            // View Mode
            email.parsedData?.transactions &&
            Array.isArray(email.parsedData.transactions) &&
            email.parsedData.transactions.length > 0 ? (
              <div className="space-y-3">
                {email.parsedData.transactions.map((tx, idx) => (
                  <div key={idx} className="p-4 border rounded hover:bg-muted">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-2">
                          <h3 className="font-semibold">{tx.description}</h3>
                          {tx.saved && <Badge variant="success">Saved</Badge>}
                          {tx.merchant && (
                            <span className="text-sm text-muted-foreground">
                              from {tx.merchant}
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-muted-foreground space-y-1">
                          <div>Date: {new Date(tx.date).toLocaleDateString()}</div>
                          <div>Type: {tx.type}</div>
                          <div>Confidence: {(tx.confidence * 100).toFixed(0)}%</div>
                        </div>
                      </div>

                      <div className="text-right">
                        <div
                          className={`text-2xl font-bold ${
                            tx.type === 'expense' ? 'text-destructive' : 'text-success'
                          }`}
                        >
                          {tx.type === 'expense' ? '-' : '+'}
                          {Number(tx.amount).toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                          })}{' '}
                          {tx.currency}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground text-center py-8">
                No transactions found in this email
              </p>
            )
          ) : (
            // Edit Mode
            <div className="space-y-4">
              {editedTransactions.map((tx, idx) => (
                <div key={idx} className="p-4 border rounded">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-1">Description</label>
                      <input
                        aria-label="Description"
                        type="text"
                        value={tx.description}
                        onChange={(e) =>
                          handleUpdateTransaction(idx, 'description', e.target.value)
                        }
                        className="w-full p-2 border rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Amount</label>
                      <input
                        aria-label="Amount"
                        type="number"
                        step="0.01"
                        value={tx.amount}
                        onChange={(e) =>
                          handleUpdateTransaction(idx, 'amount', parseFloat(e.target.value))
                        }
                        className="w-full p-2 border rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Date</label>
                      <DatePicker
                        value={tx.date?.split('T')[0] || ''}
                        onChange={(value) => handleUpdateTransaction(idx, 'date', value)}
                        className="w-full"
                        aria-label="Date"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Type</label>
                      <select
                        aria-label="Type"
                        value={tx.type}
                        onChange={(e) => handleUpdateTransaction(idx, 'type', e.target.value)}
                        className={selectClassName({ className: 'w-full' })}
                      >
                        <option value="expense">Expense</option>
                        <option value="income">Income</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Merchant</label>
                      <input
                        aria-label="Merchant"
                        type="text"
                        value={tx.merchant || ''}
                        onChange={(e) => handleUpdateTransaction(idx, 'merchant', e.target.value)}
                        className="w-full p-2 border rounded"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-1">Confidence (0-1)</label>
                      <input
                        aria-label="Confidence (0-1)"
                        type="number"
                        step="0.01"
                        min="0"
                        max="1"
                        value={tx.confidence}
                        onChange={(e) =>
                          handleUpdateTransaction(idx, 'confidence', parseFloat(e.target.value))
                        }
                        className="w-full p-2 border rounded"
                      />
                    </div>
                  </div>

                  <Button
                    onClick={() => handleRemoveTransaction(idx)}
                    variant="destructive"
                    size="sm"
                    className="mt-3"
                  >
                    Remove Transaction
                  </Button>
                </div>
              ))}

              {editedTransactions.length === 0 && (
                <p className="text-muted-foreground text-center py-8">
                  No transactions. Click "Add Transaction" to create one.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>
    </QueryBoundary>
  );
};

export default EmailDetailPage;
