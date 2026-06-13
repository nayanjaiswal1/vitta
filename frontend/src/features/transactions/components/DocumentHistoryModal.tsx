import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Clock, CheckCircle2, FileText, Loader2, Eye, Check, RefreshCw } from 'lucide-react';
import { transactionsApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';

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
      pending: { bg: 'bg-warning/10', text: 'text-warning', label: 'Pending' },
      processing: { bg: 'bg-primary/10', text: 'text-primary', label: 'Processing' },
      completed: { bg: 'bg-success/10', text: 'text-success', label: 'Completed' },
      failed: { bg: 'bg-destructive/10', text: 'text-destructive', label: 'Failed' },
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
            <Button
              onClick={() => refetch()}
              variant="ghost"
              size="icon"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
            <Button onClick={onClose} variant="ghost" size="icon">
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="text-center py-12 text-destructive">
            <p>Error loading history</p>
            <p className="text-sm mt-1">{(error as Error).message}</p>
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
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
                        <FileText className="h-4 w-4 text-primary" />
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
                              <Button
                                onClick={() => setSelectedRequest(request)}
                                variant="ghost"
                                size="icon"
                                title="View details"
                                className="text-primary hover:bg-primary/10"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                onClick={() => handleConfirm(request)}
                                variant="ghost"
                                size="icon"
                                title="Approve & create transaction"
                                className="text-success hover:bg-success/10"
                              >
                                <Check className="h-4 w-4" />
                              </Button>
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
                <Button
                  onClick={() => setSelectedRequest(null)}
                  variant="ghost"
                  size="icon"
                >
                  <X className="h-5 w-5" />
                </Button>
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
                            ? 'bg-success/10 text-success'
                            : 'bg-warning/10 text-warning'
                        }`}
                      >
                        {selectedRequest.responses[0].confidence}%
                      </span>
                    </div>
                  </>
                )}
              </div>

              <div className="mt-4 flex gap-2">
                <Button
                  onClick={() => handleConfirm(selectedRequest)}
                  disabled={confirmMutation.isPending}
                  variant="default"
                  className="flex-1 flex items-center justify-center gap-2"
                >
                  {confirmMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Check className="h-4 w-4" />
                  )}
                  Approve & Create Transaction
                </Button>
                <Button
                  onClick={() => setSelectedRequest(null)}
                  variant="outline"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
