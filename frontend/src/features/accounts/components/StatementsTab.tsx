import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { reconciliationApi } from '@services/api';
import { FileText, Calendar, CheckCircle, Clock, XCircle, Upload } from 'lucide-react';
import { useCurrency } from '@/hooks/useCurrency';
import { StatementUpload } from '@/components/statements/StatementUpload';

interface StatementsTabProps {
  accountId: string;
  accountName?: string;
}

type StatusFilter = 'all' | 'completed' | 'in_progress' | 'cancelled';

export const StatementsTab = ({ accountId, accountName = 'Account' }: StatementsTabProps) => {
  const { formatLocale } = useCurrency();
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [showUpload, setShowUpload] = useState(false);

  // Fetch reconciliation history
  const { data: historyResponse, isLoading } = useQuery({
    queryKey: ['reconciliation-history', accountId],
    queryFn: () => reconciliationApi.getHistory(accountId),
    enabled: !!accountId,
  });

  const allHistory = historyResponse?.data || [];

  // Filter by status
  const history = allHistory.filter((item: any) =>
    statusFilter === 'all' || item.status === statusFilter
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-green-100 text-green-700">
            <CheckCircle className="w-3 h-3" />
            Completed
          </span>
        );
      case 'in_progress':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-blue-100 text-blue-700">
            <Clock className="w-3 h-3" />
            In Progress
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded bg-gray-100 text-gray-700">
            <XCircle className="w-3 h-3" />
            Cancelled
          </span>
        );
      default:
        return null;
    }
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="animate-pulse bg-gray-100 h-24 rounded-lg"></div>
        ))}
      </div>
    );
  }

  if (!allHistory || allHistory.length === 0) {
    return (
      <>
        {showUpload ? (
          <div className="mb-6">
            <StatementUpload
              accountId={accountId}
              accountName={accountName}
              onSuccess={() => setShowUpload(false)}
            />
          </div>
        ) : (
          <div className="py-16 text-center bg-gray-50 rounded-lg">
            <FileText className="mx-auto h-12 w-12 text-gray-400 mb-3" />
            <p className="text-gray-900 font-medium mb-1">No statements uploaded</p>
            <p className="text-sm text-gray-500 mb-4">
              Upload bank statements to track reconciliation history
            </p>
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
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
            onSuccess={() => setShowUpload(false)}
          />
          <button
            onClick={() => setShowUpload(false)}
            className="mt-4 text-sm text-gray-600 hover:text-gray-900"
          >
            ← Back to Statements
          </button>
        </div>
      )}

      {!showUpload && (
        <>
          {/* Filter Buttons and Upload */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex gap-2 overflow-x-auto">
              {(['all', 'completed', 'in_progress', 'cancelled'] as StatusFilter[]).map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status === 'all' ? 'All' : status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowUpload(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Upload Statement
            </button>
          </div>

          {/* Statement Count */}
          <div className="text-sm text-gray-600">
            {history.length} statement{history.length !== 1 ? 's' : ''}
          </div>

          {/* Statements List */}
          {history.length === 0 ? (
            <div className="py-12 text-center bg-gray-50 rounded-lg">
              <p className="text-gray-500">No statements match your filter</p>
            </div>
          ) : (
            <div className="space-y-3">
              {history.map((reconciliation: any) => {
                const difference = Number(reconciliation.difference || 0);
                const isBalanced = Math.abs(difference) < 0.01;

                return (
                  <div
                    key={reconciliation.id}
                    className="p-4 bg-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-sm transition-all"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <FileText className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-medium text-gray-900">Statement Period</p>
                            {getStatusBadge(reconciliation.status)}
                          </div>
                          <div className="flex items-center gap-1 text-sm text-gray-500">
                            <Calendar className="h-3 w-3" />
                            <span>
                              {formatDate(reconciliation.startDate)} - {formatDate(reconciliation.endDate)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-4 gap-3 py-3 border-t border-gray-200">
                      <div>
                        <p className="text-xs text-gray-500">Balance</p>
                        <p className="text-sm font-medium text-gray-900">
                          {formatLocale(Number(reconciliation.statementBalance))}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Matched</p>
                        <p className="text-sm font-medium text-green-600">
                          {reconciliation.matchedCount || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Unmatched</p>
                        <p className="text-sm font-medium text-amber-600">
                          {reconciliation.unmatchedCount || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-500">Difference</p>
                        <p className={`text-sm font-medium ${
                          isBalanced ? 'text-green-600' : difference > 0 ? 'text-blue-600' : 'text-red-600'
                        }`}>
                          {difference >= 0 ? '+' : ''}{formatLocale(difference)}
                        </p>
                      </div>
                    </div>

                    {reconciliation.notes && (
                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <p className="text-sm text-gray-600">{reconciliation.notes}</p>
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
