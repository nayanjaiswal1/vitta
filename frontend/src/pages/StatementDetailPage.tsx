import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/design-system/Card';
import { Button } from '@/design-system/Button';
import { Badge } from '@/design-system/Badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/design-system/Tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/design-system/Table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/design-system/AlertDialog';
import {
  FileText,
  RefreshCw,
  Download,
  ArrowLeft,
  Calendar,
  TrendingUp,
  TrendingDown,
  DollarSign,
  CheckCircle2,
  Clock,
  Zap,
  Brain,
  Eye,
  Info,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { format } from 'date-fns';
import { apiClient } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { PDFViewer } from '@/components/statements/PDFViewer';
import { useBreadcrumbContext } from '@/context/BreadcrumbContext';

export function StatementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { setLabel, clearLabel } = useBreadcrumbContext();
  const [showReprocessDialog, setShowReprocessDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTransactions, setDeleteTransactions] = useState(false);
  const [activeTab, setActiveTab] = useState('transactions');

  // Fetch statement details
  const { data: statement, isLoading } = useQuery({
    queryKey: ['statement', id],
    queryFn: async () => {
      const response = await apiClient.get(`/document-processing/${id}`);
      return response.data;
    },
    enabled: !!id,
  });

  const { data: importedTransactions = [] } = useQuery({
    queryKey: ['statement-transactions', id],
    queryFn: async () => {
      const response = await apiClient.get('/transactions', {
        params: {
          statementId: id,
          limit: 1000,
        },
      });
      return response.data;
    },
    enabled: !!id,
  });

  // Register statement filename in breadcrumb
  useEffect(() => {
    if (statement?.originalFileName && id) {
      const path = `/statements/${id}`;
      setLabel(path, statement.originalFileName);
      return () => clearLabel(path);
    }
  }, [statement?.originalFileName, id, setLabel, clearLabel]);

  // Reprocess mutation
  const reprocessMutation = useMutation({
    mutationFn: async (payload: {
      processingMethod: 'auto' | 'regex' | 'ai';
      aiProvider?: 'openai' | 'gemini';
    }) => {
      const response = await apiClient.post(`/document-processing/${id}/reprocess`, payload);
      return response.data;
    },
    onSuccess: () => {
      toast({
        title: 'Statement Reprocessed',
        description: 'The statement has been reprocessed with the selected method',
      });
      queryClient.invalidateQueries({ queryKey: ['statement', id] });
      queryClient.invalidateQueries({ queryKey: ['statement-transactions', id] });
      queryClient.invalidateQueries({ queryKey: ['statements'] });
      if (statement?.accountId) {
        queryClient.invalidateQueries({ queryKey: ['statements', statement.accountId] });
      }
      setShowReprocessDialog(false);
    },
    onError: (error: any) => {
      toast({
        title: 'Reprocess Failed',
        description: error.response?.data?.message || 'Failed to reprocess statement',
        variant: 'destructive',
      });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async () => {
      const response = await apiClient.delete(
        `/document-processing/${id}?deleteTransactions=${deleteTransactions}`,
      );
      return response.data;
    },
    onSuccess: (data) => {
      toast({
        title: 'Statement Deleted',
        description: `Statement deleted successfully. ${data.deletedTransactionsCount} transactions removed.`,
      });
      queryClient.invalidateQueries({ queryKey: ['statements'] });
      if (statement.accountId) {
        navigate(`/accounts/${statement.accountId}/statements`);
      } else {
        navigate('/statements');
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Delete Failed',
        description: error.response?.data?.message || 'Failed to delete statement',
        variant: 'destructive',
      });
    },
  });

  if (isLoading) {
    return (
      <div className="container mx-auto py-8 flex items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!statement) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Statement not found
          </CardContent>
        </Card>
      </div>
    );
  }

  const response = statement.responses?.[0];
  const extractedData = response?.extractedData;
  const transactions = Array.isArray(importedTransactions) ? importedTransactions : [];
  const metadata = extractedData?.metadata || {};
  const currency = extractedData?.currency || 'INR';
  const validationIssues = Array.isArray(response?.responsePayload?.validationIssues)
    ? response.responsePayload.validationIssues
    : [];

  // Generate AI-friendly display name
  const getDisplayName = () => {
    if (extractedData?.bankName) {
      const period = extractedData?.statementPeriod;
      if (period) {
        const fromDate = format(new Date(period.from), 'MMM yyyy');
        const toDate = format(new Date(period.to), 'MMM yyyy');
        return `${extractedData.bankName} - ${fromDate} to ${toDate}`;
      }
      return extractedData.bankName;
    }
    return statement.originalFileName;
  };

  const displayName = getDisplayName();

  // Currency formatter
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 2,
    }).format(amount);
  };

  // Calculate statistics
  const totalDebit = transactions
    .filter((t) => t.type === 'expense')
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const totalCredit = transactions
    .filter((t) => t.type === 'income')
    .reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              if (statement.accountId) {
                navigate(`/accounts/${statement.accountId}/statements`);
              } else {
                navigate('/statements');
              }
            }}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Statements
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{statement.originalFileName}</h1>
            <p className="text-muted-foreground">
              Uploaded on {format(new Date(statement.createdAt), 'MMMM dd, yyyy HH:mm')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setShowReprocessDialog(true)}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reprocess
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              window.open(`${apiClient.defaults.baseURL}/files/${statement.fileName}`, '_blank')
            }
          >
            <Download className="h-4 w-4 mr-2" />
            Download
          </Button>
          <Button
            variant="outline"
            onClick={() => setShowDeleteDialog(true)}
            className="text-danger hover:text-danger hover:bg-danger/10"
          >
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Transactions</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-xl font-bold">{transactions.length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Debit</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <TrendingDown className="h-4 w-4 text-danger" />
              <span className="text-xl font-bold text-danger">{formatCurrency(totalDebit)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Total Credit</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-success" />
              <span className="text-xl font-bold text-success">{formatCurrency(totalCredit)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="text-xs">Confidence Score</CardDescription>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className={`h-4 w-4 ${
                  response?.confidence >= 80
                    ? 'text-success'
                    : response?.confidence >= 60
                      ? 'text-warning'
                      : 'text-danger'
                }`}
              />
              <span className="text-xl font-bold">{response?.confidence || 0}%</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Processing Details */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="h-5 w-5" />
            Processing Details
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Processing Method</p>
            <div className="flex items-center gap-2 mt-1">
              {response?.provider === 'OPENAI' || response?.provider === 'openai' ? (
                <Brain className="h-4 w-4" />
              ) : response?.provider === 'GEMINI' || response?.provider === 'gemini' ? (
                <Brain className="h-4 w-4" />
              ) : (
                <Zap className="h-4 w-4" />
              )}
              <Badge>{response?.provider || statement.provider}</Badge>
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Processing Time</p>
            <div className="flex items-center gap-1 mt-1">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">
                {response?.processingTimeMs
                  ? `${(response.processingTimeMs / 1000).toFixed(2)}s`
                  : '-'}
              </span>
            </div>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Bank</p>
            <p className="font-medium mt-1">{extractedData?.bankName || '-'}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Account Number</p>
            <p className="font-medium mt-1">{extractedData?.accountNumber || '-'}</p>
          </div>
          {extractedData?.statementPeriod && (
            <>
              <div>
                <p className="text-sm text-muted-foreground">Statement Period From</p>
                <p className="font-medium mt-1">
                  {format(new Date(extractedData.statementPeriod.from), 'MMM dd, yyyy')}
                </p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Statement Period To</p>
                <p className="font-medium mt-1">
                  {format(new Date(extractedData.statementPeriod.to), 'MMM dd, yyyy')}
                </p>
              </div>
            </>
          )}
          {extractedData?.openingBalance !== undefined && (
            <div>
              <p className="text-sm text-muted-foreground">Opening Balance</p>
              <p className="font-medium mt-1">{formatCurrency(extractedData.openingBalance)}</p>
            </div>
          )}
          {extractedData?.closingBalance !== undefined && (
            <div>
              <p className="text-sm text-muted-foreground">Closing Balance</p>
              <p className="font-medium mt-1">{formatCurrency(extractedData.closingBalance)}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {response?.reviewRequired && (
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-900">
              <AlertTriangle className="h-5 w-5" />
              Review Required
            </CardTitle>
            <CardDescription className="text-amber-800">
              {response.errorMessage ||
                validationIssues[0]?.message ||
                'This statement was processed, but the extraction result is not reliable enough yet.'}
            </CardDescription>
          </CardHeader>
        </Card>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="transactions">Imported ({transactions.length})</TabsTrigger>
          <TabsTrigger value="metadata">Metadata</TabsTrigger>
          <TabsTrigger value="pdf">View PDF</TabsTrigger>
          <TabsTrigger value="raw-data">Raw Data</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions">
          <Card>
            <CardHeader>
              <CardTitle>Transactions</CardTitle>
              <CardDescription>Persisted transactions imported from the statement</CardDescription>
            </CardHeader>
            <CardContent>
              {transactions.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No transactions found</p>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Description</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Source</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Array.isArray(transactions) &&
                        transactions.map((txn, index) => (
                          <TableRow key={index}>
                            <TableCell>
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                {format(new Date(txn.date), 'MMM dd, yyyy')}
                              </div>
                            </TableCell>
                            <TableCell className="max-w-xs">
                              <p className="truncate">{txn.description}</p>
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={
                                  txn.type === 'expense'
                                    ? 'bg-danger/10 text-danger border-red-200'
                                    : 'bg-success/10 text-success border-green-200'
                                }
                              >
                                {txn.type}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              <span
                                className={`font-medium ${
                                  txn.type === 'expense' ? 'text-danger' : 'text-success'
                                }`}
                              >
                                {txn.type === 'expense' ? '-' : '+'}
                                {formatCurrency(Number(txn.amount)).replace(/^[^\d-]+/, '')}
                              </span>
                            </TableCell>
                            <TableCell>{txn.category?.name || '-'}</TableCell>
                            <TableCell>{txn.source || '-'}</TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="metadata">
          <Card>
            <CardHeader>
              <CardTitle>Metadata</CardTitle>
              <CardDescription>Extracted metadata from the statement</CardDescription>
            </CardHeader>
            <CardContent>
              {Object.keys(metadata).length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No metadata available</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(metadata).map(([key, value]) => (
                    <div key={key} className="border rounded-lg p-3">
                      <p className="text-sm text-muted-foreground capitalize">
                        {key.replace(/([A-Z])/g, ' $1').trim()}
                      </p>
                      <p className="font-medium mt-1">{String(value) || '-'}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pdf">
          <PDFViewer
            fileUrl={`${apiClient.defaults.baseURL}/files/${statement.fileName}`}
            fileName={statement.originalFileName}
          />
        </TabsContent>

        <TabsContent value="raw-data">
          <Card>
            <CardHeader>
              <CardTitle>Raw Statement Data</CardTitle>
              <CardDescription>Complete statement object including all responses</CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-xs max-h-96">
                {JSON.stringify(statement, null, 2)}
              </pre>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Reprocess Dialog */}
      <AlertDialog open={showReprocessDialog} onOpenChange={setShowReprocessDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reprocess Statement</AlertDialogTitle>
            <AlertDialogDescription>
              Reparse this statement with a different statement parsing method. This creates a new
              processing record and refreshes the imported transaction view.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="grid grid-cols-4 gap-4 py-4">
            <Button
              variant="outline"
              onClick={() => reprocessMutation.mutate({ processingMethod: 'auto' })}
              disabled={reprocessMutation.isPending}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Auto
            </Button>
            <Button
              variant="outline"
              onClick={() => reprocessMutation.mutate({ processingMethod: 'regex' })}
              disabled={reprocessMutation.isPending}
            >
              <Zap className="h-4 w-4 mr-2" />
              Regex
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                reprocessMutation.mutate({ processingMethod: 'ai', aiProvider: 'gemini' })
              }
              disabled={reprocessMutation.isPending}
            >
              <Brain className="h-4 w-4 mr-2" />
              Gemini
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                reprocessMutation.mutate({ processingMethod: 'ai', aiProvider: 'openai' })
              }
              disabled={reprocessMutation.isPending}
            >
              <Brain className="h-4 w-4 mr-2" />
              ChatGPT
            </Button>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Statement</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this statement? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4 space-y-4">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-orange-50 border border-orange-200">
              <AlertTriangle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-orange-900">
                  Delete associated transactions?
                </p>
                <p className="text-xs text-orange-700 mt-1">
                  If you've already imported transactions from this statement, you can choose to
                  delete them as well.
                </p>
                <div className="flex items-center gap-2 mt-3">
                  <input
                    type="checkbox"
                    id="deleteTransactions"
                    checked={deleteTransactions}
                    onChange={(e) => setDeleteTransactions(e.target.checked)}
                    className="rounded border-orange-300"
                  />
                  <label
                    htmlFor="deleteTransactions"
                    className="text-sm text-orange-900 cursor-pointer"
                  >
                    Also delete all imported transactions
                  </label>
                </div>
              </div>
            </div>
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteTransactions(false)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteMutation.mutate()}
              disabled={deleteMutation.isPending}
              className="bg-danger/10 hover:bg-danger/10"
            >
              {deleteMutation.isPending ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Statement
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
