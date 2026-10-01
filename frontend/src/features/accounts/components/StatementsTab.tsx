import { useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '@services/api';
import { Button } from '@/components/ui/button';
import {
  FileText,
  Calendar,
  CheckCircle,
  Clock,
  XCircle,
  Upload,
  Eye,
  RefreshCw,
  TrendingUp,
  RotateCcw,
} from 'lucide-react';
import { StatementUploadFlow, type StatementUploadFlowHandle } from './StatementUploadFlow';
import { toast } from 'react-hot-toast';
import { formatCurrency } from '@/lib/utils';

interface StatementsTabProps {
  accountId: string;
  accountName?: string;
  currency?: string;
}

interface StatementItem {
  id: string;
  fileName: string;
  originalFileName: string;
  fileSizeBytes: string | number;
  provider: string;
  status: string;
  errorMessage?: string | null;
  createdAt: string;
  responses?: Array<{
    id: string;
    provider: string;
    extractedData: {
      transactions?: any[];
      importedTransactionCount?: number;
      accountNumber?: string;
      bankName?: string;
      openingBalance?: number;
      closingBalance?: number;
      /** The statement's closing balance the account was set to, on that day. */
      balanceAnchor?: { date: string; amount: number; changed: boolean };
      statementPeriod?: {
        from: string;
        to: string;
      };
    };
    confidence: number;
    processingTimeMs: number;
    reviewRequired?: boolean;
    errorMessage?: string | null;
    responsePayload?: {
      validationIssues?: Array<{ severity?: string; message?: string }>;
    };
  }>;
}

type StatusFilter = 'all' | 'completed' | 'processing' | 'failed';

export const StatementsTab = ({
  accountId,
  accountName = 'Account',
  currency = 'USD',
}: StatementsTabProps) => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showUpload, setShowUpload] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const uploadFlowRef = useRef<StatementUploadFlowHandle>(null);

  // Full transaction list is stripped from the list endpoint for payload size;
  // fetch it lazily only for the statement the user expands.
  const { data: expandedDetail, isLoading: isLoadingDetail } = useQuery({
    queryKey: ['statement-detail', expandedId],
    queryFn: async () => apiClient.get(`/document-processing/${expandedId}`),
    enabled: !!expandedId,
  });
  const expandedTransactions: Array<{
    date: string;
    description: string;
    amount: number;
    type: 'income' | 'expense';
  }> = (expandedDetail?.data ?? expandedDetail)?.responses?.[0]?.extractedData?.transactions ?? [];

  // Fetch all statements
  const {
    data: statementsResponse,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['statements', accountId],
    queryFn: async () => {
      return apiClient.get('/document-processing/history', {
        params: { accountId },
      });
    },
    refetchInterval: (query) => {
      // Auto-refresh every 2 seconds if there are processing statements.
      // TanStack Query v5 passes the Query instance here, not the data itself —
      // read query.state.data (see useJobStatus.ts for the same pattern).
      const data = query.state.data;
      if (!Array.isArray(data)) return false;
      const hasProcessing = data.some(
        (s: StatementItem) =>
          s.status === 'PENDING' ||
          s.status === 'PROCESSING' ||
          s.status === 'WAITING' ||
          s.status === 'ACTIVE',
      );
      return hasProcessing ? 2000 : false;
    },
  });

  const allStatements: StatementItem[] = (statementsResponse?.data ?? statementsResponse) || [];

  // Filter by status
  const statements = allStatements.filter((item) => {
    const itemStatus = item.status.toUpperCase();
    if (statusFilter === 'all') return true;
    if (statusFilter === 'completed') return itemStatus === 'COMPLETED';
    if (statusFilter === 'processing')
      return ['PENDING', 'PROCESSING', 'WAITING', 'ACTIVE'].includes(itemStatus);
    if (statusFilter === 'failed') return itemStatus === 'FAILED';
    return true;
  });

  // Retry/reprocess mutation
  const reprocessMutation = useMutation({
    mutationFn: async ({
      statementId,
      processingMethod,
    }: {
      statementId: string;
      processingMethod: 'auto' | 'regex' | 'ai';
    }) =>
      apiClient.post(`/document-processing/${statementId}/reprocess`, {
        processingMethod,
      }),
    onSuccess: () => {
      toast.success('Statement reprocessing started');
      refetch();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to reprocess statement');
    },
  });

  const getStatusBadge = (status: string, reviewRequired?: boolean) => {
    const statusUpper = status.toUpperCase();
    if (statusUpper === 'COMPLETED' && reviewRequired) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-warning/10 text-warning">
          <XCircle className="w-3 h-3" />
          Needs Review
        </span>
      );
    }
    switch (statusUpper) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-success/10 text-success">
            <CheckCircle className="w-3 h-3" />
            Completed
          </span>
        );
      case 'PROCESSING':
      case 'WAITING':
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-primary/10 text-primary">
            <RefreshCw className="w-3 h-3 animate-spin" />
            Processing
          </span>
        );
      case 'FAILED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-destructive/10 text-destructive">
            <XCircle className="w-3 h-3" />
            Failed
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-muted/10 text-foreground">
            {status}
          </span>
        );
    }
  };

  const getMethodBadge = (method?: string) => {
    if (!method) return null;
    const colors = {
      gemini: 'bg-brand/10 text-brand',
      ai: 'bg-brand/10 text-brand',
      regex: 'bg-primary/10 text-primary',
      hybrid: 'bg-success/10 text-success',
      ocr_space: 'bg-warning/10 text-warning',
    };
    const methodLower = method.toLowerCase();
    return (
      <span
        className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded ${colors[methodLower] || 'bg-muted/10 text-foreground'}`}
      >
        {method.toUpperCase()}
      </span>
    );
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatPeriod = (period: { from: string; to: string }) => {
    const from = new Date(period.from).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
    const to = new Date(period.to).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    return `${from} - ${to}`;
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse bg-muted/10 h-32 rounded-lg"></div>
        ))}
      </div>
    );
  }

  const uploadFlow = (
    <StatementUploadFlow
      ref={uploadFlowRef}
      accountId={accountId}
      accountName={accountName}
      onImported={refetch}
      onOpenChange={setShowUpload}
    />
  );

  if (!allStatements || allStatements.length === 0) {
    return (
      <>
        {uploadFlow}
        {!showUpload && (
          <div className="py-16 text-center bg-muted rounded-lg">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground mb-3" />
            <p className="text-foreground font-medium mb-1">No statements uploaded</p>
            <p className="text-sm text-muted-foreground mb-4">
              Upload bank statements to start processing and view transactions
            </p>
            <Button variant="default" onClick={() => uploadFlowRef.current?.open()} size="sm">
              <Upload className="w-4 h-4" />
              Upload Statement
            </Button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-4">
      {uploadFlow}

      {!showUpload && (
        <>
          {/* Header with Filter and Actions */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex gap-2 overflow-x-auto">
              {(['all', 'completed', 'processing', 'failed'] as StatusFilter[]).map((status) => (
                <Button
                  key={status}
                  variant={statusFilter === status ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setStatusFilter(status)}
                  className="whitespace-nowrap"
                >
                  {status === 'all' ? 'All' : status.charAt(0).toUpperCase() + status.slice(1)}
                  {status !== 'all' && (
                    <span className="ml-1 text-xs opacity-75">
                      (
                      {
                        allStatements.filter((s) => {
                          const st = s.status.toUpperCase();
                          if (status === 'completed') return st === 'COMPLETED';
                          if (status === 'processing')
                            return ['PENDING', 'PROCESSING', 'WAITING', 'ACTIVE'].includes(st);
                          if (status === 'failed') return st === 'FAILED';
                          return true;
                        }).length
                      }
                      )
                    </span>
                  )}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                <RefreshCw className="w-4 h-4" />
                Refresh
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => uploadFlowRef.current?.open()}
                className="whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                Upload Statement
              </Button>
            </div>
          </div>

          {/* Statement Count */}
          <div className="text-sm text-muted-foreground">
            {statements.length} statement{statements.length !== 1 ? 's' : ''}
            {statusFilter !== 'all' && ` (filtered)`}
          </div>

          {/* Statements List */}
          {statements.length === 0 ? (
            <div className="py-12 text-center bg-muted rounded-lg">
              <p className="text-muted-foreground">No statements match your filter</p>
            </div>
          ) : (
            <div className="space-y-3">
              {statements.map((statement) => {
                const response = statement.responses?.[0];
                const extractedData = response?.extractedData;
                const isProcessing = ['PROCESSING', 'WAITING', 'ACTIVE'].includes(
                  statement.status.toUpperCase(),
                );
                const isPending = statement.status.toUpperCase() === 'PENDING';
                const extractedTransactionCount =
                  extractedData?.importedTransactionCount ??
                  extractedData?.transactions?.length ??
                  0;
                const isCurrentlyProcessing = isPending || isProcessing;
                const isFailed = statement.status.toUpperCase() === 'FAILED';

                return (
                  <div
                    key={statement.id}
                    className="p-4 bg-card border border-border rounded-lg hover:border-border hover:shadow-card transition-all"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            isCurrentlyProcessing
                              ? 'bg-primary/10'
                              : isFailed
                                ? 'bg-destructive/10'
                                : 'bg-success/10'
                          }`}
                        >
                          <FileText
                            className={`h-5 w-5 ${
                              isCurrentlyProcessing
                                ? 'text-primary'
                                : isFailed
                                  ? 'text-destructive'
                                  : 'text-success'
                            }`}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <p className="font-medium text-foreground truncate">
                              {statement.originalFileName}
                            </p>
                            {getStatusBadge(statement.status, response?.reviewRequired)}
                            {response && getMethodBadge(response.provider)}
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                            <div className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              <span>{formatDate(statement.createdAt)}</span>
                            </div>
                            <span>•</span>
                            <span>{(Number(statement.fileSizeBytes) / 1024).toFixed(1)} KB</span>
                            {extractedData?.statementPeriod && (
                              <>
                                <span>•</span>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  <span>{formatPeriod(extractedData.statementPeriod)}</span>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Details Grid - Only show if completed */}
                    {extractedData && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3 border-t border-border">
                        <div>
                          <p className="text-xs text-muted-foreground">Bank</p>
                          <p className="text-sm font-medium text-foreground truncate">
                            {extractedData.bankName || '-'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Account</p>
                          <p className="text-sm font-medium text-foreground">
                            {extractedData.accountNumber || '-'}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Transactions</p>
                          <p className="text-sm font-medium text-success flex items-center gap-1">
                            <TrendingUp className="h-3 w-3" />
                            {extractedTransactionCount}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-muted-foreground">Confidence</p>
                          <div className="flex items-center gap-2">
                            <div className="flex-1 h-2 bg-muted/10 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${
                                  (response?.confidence || 0) >= 80
                                    ? 'bg-success/10'
                                    : (response?.confidence || 0) >= 60
                                      ? 'bg-warning/10'
                                      : 'bg-destructive/10'
                                }`}
                                style={{ width: `${response?.confidence || 0}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium">
                              {response?.confidence || 0}%
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {extractedData?.balanceAnchor && (
                      <p className="pt-3 border-t border-border text-xs text-muted-foreground">
                        Balance on {extractedData.balanceAnchor.date}:{' '}
                        <span className="font-medium text-foreground">
                          {formatCurrency(extractedData.balanceAnchor.amount, currency)}
                        </span>
                        {extractedData.balanceAnchor.changed
                          ? ' — account balance updated to match, later transactions added on top'
                          : ' — matched the account'}
                      </p>
                    )}

                    {/* Processing Message */}
                    {isCurrentlyProcessing && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <div className="flex items-center gap-2 text-sm text-primary">
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>
                            {isPending
                              ? 'Statement queued for processing...'
                              : 'Processing statement... This may take a few moments.'}
                          </span>
                        </div>
                      </div>
                    )}

                    {!isCurrentlyProcessing && response?.reviewRequired && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <div className="flex items-start gap-2 text-sm text-warning">
                          <XCircle className="h-4 w-4 mt-0.5" />
                          <span>
                            {response.errorMessage ||
                              response.responsePayload?.validationIssues?.[0]?.message ||
                              'This statement needs review before it can be trusted.'}
                          </span>
                        </div>
                      </div>
                    )}

                    {isFailed && (
                      <div className="mt-3 pt-3 border-t border-border">
                        <div className="flex items-start gap-2 text-sm text-destructive">
                          <XCircle className="h-4 w-4 mt-0.5" />
                          <span>
                            {statement.errorMessage ||
                              response?.errorMessage ||
                              'Processing failed for an unknown reason.'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        {!isCurrentlyProcessing && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setExpandedId(expandedId === statement.id ? null : statement.id)
                            }
                          >
                            <Eye className="w-4 h-4" />
                            {expandedId === statement.id ? 'Hide Details' : 'View Details'}
                          </Button>
                        )}
                        {isFailed && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              reprocessMutation.mutate({
                                statementId: statement.id,
                                processingMethod: 'auto',
                              })
                            }
                            disabled={reprocessMutation.isPending}
                            className="text-primary bg-primary/10"
                          >
                            <RotateCcw className="w-4 h-4" />
                            Retry
                          </Button>
                        )}
                      </div>
                      {response?.processingTimeMs && (
                        <span className="text-xs text-muted-foreground">
                          Processed in {(response.processingTimeMs / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>

                    {expandedId === statement.id && (
                      <div className="mt-3 pt-3 border-t border-border">
                        {isLoadingDetail ? (
                          <p className="text-sm text-muted-foreground">Loading transactions...</p>
                        ) : expandedTransactions.length === 0 ? (
                          <p className="text-sm text-muted-foreground">No transactions found.</p>
                        ) : (
                          <div className="max-h-64 overflow-y-auto space-y-1">
                            {expandedTransactions.map((tx, i) => (
                              <div
                                key={i}
                                className="flex items-center justify-between gap-3 text-sm py-1"
                              >
                                <span className="text-muted-foreground w-24 flex-shrink-0">
                                  {new Date(tx.date).toLocaleDateString()}
                                </span>
                                <span className="text-foreground truncate flex-1">
                                  {tx.description}
                                </span>
                                <span
                                  className={
                                    tx.type === 'income'
                                      ? 'text-success flex-shrink-0'
                                      : 'text-destructive flex-shrink-0'
                                  }
                                >
                                  {tx.type === 'income' ? '+' : '-'}
                                  {tx.amount}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
