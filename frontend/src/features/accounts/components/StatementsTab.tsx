import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { apiClient } from '@services/api';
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
import { StatementUpload } from '@/components/statements/StatementUpload';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';

interface StatementsTabProps {
  accountId: string;
  accountName?: string;
}

interface StatementItem {
  id: string;
  fileName: string;
  originalFileName: string;
  fileSize: number;
  provider: string;
  status: string;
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

export const StatementsTab = ({ accountId, accountName = 'Account' }: StatementsTabProps) => {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showUpload, setShowUpload] = useState(false);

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
    refetchInterval: (data) => {
      // Auto-refresh every 2 seconds if there are processing statements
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

  const allStatements: StatementItem[] = statementsResponse || [];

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
        <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-amber-100 text-amber-700">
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
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-danger/10 text-danger">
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
      gemini: 'bg-purple-100 text-purple-700',
      ai: 'bg-purple-100 text-purple-700',
      regex: 'bg-primary/10 text-primary',
      hybrid: 'bg-success/10 text-success',
      ocr_space: 'bg-orange-100 text-orange-700',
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

  if (!allStatements || allStatements.length === 0) {
    return (
      <>
        {showUpload ? (
          <div className="mb-6">
            <StatementUpload
              accountId={accountId}
              accountName={accountName}
              onSuccess={() => {
                setShowUpload(false);
                refetch();
              }}
            />
            <button
              onClick={() => setShowUpload(false)}
              className="mt-4 text-sm text-muted-foreground hover:text-foreground"
            >
              ← Back to Statements
            </button>
          </div>
        ) : (
          <div className="py-16 text-center bg-muted rounded-lg">
            <FileText className="mx-auto h-12 w-12 text-muted mb-3" />
            <p className="text-foreground font-medium mb-1">No statements uploaded</p>
            <p className="text-sm text-muted-foreground mb-4">
              Upload bank statements to start processing and view transactions
            </p>
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 text-white rounded-lg hover:bg-primary/10 transition-colors text-sm font-medium"
            >
              <Upload className="w-4 h-4" />
              Upload Statement
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="space-y-4">
      {/* Upload Section */}
      {showUpload && (
        <div className="mb-6">
          <StatementUpload
            accountId={accountId}
            accountName={accountName}
            onSuccess={() => {
              setShowUpload(false);
              refetch();
            }}
          />
          <button
            onClick={() => setShowUpload(false)}
            className="mt-4 text-sm text-muted-foreground hover:text-foreground"
          >
            ← Back to Statements
          </button>
        </div>
      )}

      {!showUpload && (
        <>
          {/* Header with Filter and Actions */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex gap-2 overflow-x-auto">
              {(['all', 'completed', 'processing', 'failed'] as StatusFilter[]).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-primary/10 text-white'
                      : 'bg-muted/10 text-foreground hover:bg-muted/10'
                  }`}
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
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => refetch()}
                className="flex items-center gap-2 px-3 py-2 text-foreground bg-muted/10 rounded-lg hover:bg-muted/10 transition-colors text-sm font-medium"
              >
                <RefreshCw className="w-4 h-4" />
                Refresh
              </button>
              <button
                onClick={() => setShowUpload(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary/10 text-white rounded-lg hover:bg-primary/10 transition-colors text-sm font-medium whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                Upload Statement
              </button>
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
                    className="p-4 bg-white border border-border rounded-lg hover:border-border hover:shadow-card transition-all"
                  >
                    {/* Header */}
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                            isCurrentlyProcessing
                              ? 'bg-primary/10'
                              : isFailed
                                ? 'bg-danger/10'
                                : 'bg-success/10'
                          }`}
                        >
                          <FileText
                            className={`h-5 w-5 ${
                              isCurrentlyProcessing
                                ? 'text-primary'
                                : isFailed
                                  ? 'text-danger'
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
                            <span>{(statement.fileSize / 1024).toFixed(1)} KB</span>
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
                                      : 'bg-danger/10'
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
                        <div className="flex items-start gap-2 text-sm text-amber-700">
                          <XCircle className="h-4 w-4 mt-0.5" />
                          <span>
                            {response.errorMessage ||
                              response.responsePayload?.validationIssues?.[0]?.message ||
                              'This statement needs review before it can be trusted.'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Actions */}
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        {!isCurrentlyProcessing && (
                          <button
                            onClick={() => navigate(`/statements/${statement.id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-foreground bg-muted/10 rounded hover:bg-muted/10 transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                            View Details
                          </button>
                        )}
                        {isFailed && (
                          <button
                            onClick={() =>
                              reprocessMutation.mutate({
                                statementId: statement.id,
                                processingMethod: 'auto',
                              })
                            }
                            disabled={reprocessMutation.isPending}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-primary bg-primary/10 rounded hover:bg-primary/10 transition-colors disabled:opacity-50"
                          >
                            <RotateCcw className="w-4 h-4" />
                            Retry
                          </button>
                        )}
                      </div>
                      {response?.processingTimeMs && (
                        <span className="text-xs text-muted-foreground">
                          Processed in {(response.processingTimeMs / 1000).toFixed(1)}s
                        </span>
                      )}
                    </div>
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
