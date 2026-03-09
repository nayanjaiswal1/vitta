import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Clock, CheckCircle2, FileText, Loader2, Eye, Check, RefreshCw } from 'lucide-react';
import { transactionsApi } from '@services/api';
import { toast } from 'react-hot-toast';

interface DocumentHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ProcessingRequest {
  id: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  status: string;
  provider: string;
  createdAt: string;
  responses?: ProcessingResponse[];
}

interface ProcessingResponse {
  id: string;
  extractedData?: Record<string, any>;
  confidence?: number;
}

export default function DocumentHistoryModal({ isOpen, onClose }: DocumentHistoryModalProps) {
  const [selectedRequest, setSelectedRequest] = useState<ProcessingRequest | null>(null);
  const queryClient = useQueryClient();

  const {
    data: historyData,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ['documentProcessingHistory'],
    queryFn: () => transactionsApi.getParseHistory(50, 0),
    enabled: isOpen,
  });

  // Refetch when modal opens
  useEffect(() => {
    if (isOpen) {
      refetch();
    }
  }, [isOpen, refetch]);

  const confirmMutation = useMutation({
    mutationFn: (data: { accountId: string; extractedData: Record<string, any> }) =>
      transactionsApi.confirmParsed(data),
    onSuccess: () => {
      toast.success('Transaction created successfully!');
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['documentProcessingHistory'] });
      setSelectedRequest(null);
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.message || 'Failed to save transaction');
    },
  });

  const requests = historyData?.data?.data || historyData?.data || [];

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { bg: 'bg-yellow-100', text: 'text-yellow-800', label: 'Pending' },
      processing: { bg: 'bg-blue-100', text: 'text-blue-800', label: 'Processing' },
      completed: { bg: 'bg-green-100', text: 'text-green-800', label: 'Completed' },
      failed: { bg: 'bg-red-100', text: 'text-red-800', label: 'Failed' },
    };
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return (
      <span className={`rounded-full px-2 py-1 text-xs font-medium ${config.bg} ${config.text}`}>
        {config.label}
      </span>
    );
  };

  const handleConfirm = (request: ProcessingRequest) => {
    const response = request.responses?.[0];
    const extractedData = response?.extractedData;

    if (!extractedData) {
      toast.error('No extracted data available');
      return;
    }

    const accountId = prompt('Enter account ID:');
    if (!accountId) return;

    confirmMutation.mutate({ accountId, extractedData });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="rounded-lg bg-card p-6 shadow-xl w-full max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">Document Processing History</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="p-2 rounded hover:bg-muted text-gray-400 hover:text-foreground"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={onClose} className="text-gray-400 hover:text-muted-foreground">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
          </div>
        ) : error ? (
          <div className="text-center py-12 text-red-500">
            <p>Error loading history</p>
            <p className="text-sm mt-1">{(error as Error).message}</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>No document uploads yet</p>
            <p className="text-sm mt-1">Upload a receipt or invoice to get started</p>
          </div>
        ) : (
          <div className="overflow-y-auto flex-1">
            <table className="w-full">
              <thead className="sticky top-0 bg-card border-b">
                <tr>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">File</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">Date</th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">
                    Status
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">
                    Provider
                  </th>
                  <th className="text-left p-3 text-sm font-medium text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {requests.map((request: ProcessingRequest) => (
                  <tr key={request.id} className="border-b hover:bg-muted/50">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-500" />
                        <span className="text-sm font-medium truncate max-w-[150px]">
                          {request.originalFileName}
                        </span>
                      </div>
                    </td>
                    <td className="p-3 text-sm text-muted-foreground">
                      {new Date(request.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-3">{getStatusBadge(request.status)}</td>
                    <td className="p-3 text-sm text-muted-foreground uppercase">
                      {request.provider}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        {request.status === 'completed' &&
                          request.responses?.[0]?.extractedData && (
                            <>
                              <button
                                onClick={() => setSelectedRequest(request)}
                                className="p-1.5 rounded hover:bg-blue-100 text-blue-600"
                                title="View details"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleConfirm(request)}
                                className="p-1.5 rounded hover:bg-green-100 text-green-600"
                                title="Approve & create transaction"
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            </>
                          )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Detail Modal */}
        {selectedRequest && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50">
            <div className="rounded-lg bg-card p-6 shadow-xl w-full max-w-md mx-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-semibold">Extracted Data</h4>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="text-gray-400 hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3">
                {selectedRequest.responses?.[0]?.extractedData && (
                  <>
                    <div>
                      <p className="text-xs text-muted-foreground">Merchant</p>
                      <p className="font-medium">
                        {selectedRequest.responses[0].extractedData.merchantName || 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Amount</p>
                      <p className="font-medium">
                        ${selectedRequest.responses[0].extractedData.amount?.toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Date</p>
                      <p className="font-medium">
                        {selectedRequest.responses[0].extractedData.date
                          ? new Date(
                              selectedRequest.responses[0].extractedData.date,
                            ).toLocaleDateString()
                          : 'Not specified'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Category</p>
                      <p className="font-medium">
                        {selectedRequest.responses[0].extractedData.category}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Description</p>
                      <p className="font-medium">
                        {selectedRequest.responses[0].extractedData.description}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Confidence</p>
                      <span
                        className={`inline-block px-2 py-1 rounded text-xs font-medium ${
                          (selectedRequest.responses[0].confidence || 0) > 70
                            ? 'bg-green-100 text-green-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}
                      >
                        {selectedRequest.responses[0].confidence}%
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                <button
                  onClick={() => handleConfirm(selectedRequest)}
                  disabled={confirmMutation.isPending}
                  className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {confirmMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  Approve & Create Transaction
                </button>
                <button
                  onClick={() => setSelectedRequest(null)}
                  className="px-4 py-2 text-sm font-medium text-foreground border rounded-lg hover:bg-muted"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
