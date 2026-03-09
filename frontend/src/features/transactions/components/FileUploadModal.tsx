import { useState, useCallback, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Upload,
  FileText,
  X,
  Calendar,
  DollarSign,
  Store,
  Tag,
  CheckCircle2,
  Edit2,
  Check,
  Clock,
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { transactionsApi } from '@services/api';

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultAccountId?: string;
}

interface ExtractedData {
  merchantName: string | null;
  amount: number;
  date: string | null;
  category: string;
  categoryId: string | null;
  description: string;
  confidence: 'high' | 'medium' | 'low' | number;
  type?: string;
}

type Stage = 'upload' | 'parsing' | 'review' | 'confirming';

export default function FileUploadModal({
  isOpen,
  onClose,
  defaultAccountId,
}: FileUploadModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [stage, setStage] = useState<Stage>('upload');
  const [extractedData, setExtractedData] = useState<ExtractedData | null>(null);
  const [editedData, setEditedData] = useState<ExtractedData | null>(null);
  const [accountId, setAccountId] = useState(defaultAccountId || '');
  const [isEditing, setIsEditing] = useState(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();

  const pollJobStatus = useCallback(async (jobId: string) => {
    try {
      const response = await transactionsApi.getParseJobStatus(jobId);
      const jobData = response.data || response;

      if (jobData.status === 'completed') {
        const result = jobData.result;
        if (result?.extractedData) {
          setExtractedData(result.extractedData);
          setEditedData(result.extractedData);
          setStage('review');
          toast.success('Document processed successfully!');
        } else {
          toast.error('Could not extract data from document');
          setStage('upload');
        }
        setJobId(null);
      } else if (jobData.status === 'failed') {
        toast.error(jobData.failedReason || 'Failed to process document');
        setStage('upload');
        setJobId(null);
      } else {
        pollingRef.current = setTimeout(() => pollJobStatus(jobId), 2000);
      }
    } catch (error) {
      console.error('Polling error:', error);
      setStage('upload');
      setJobId(null);
    }
  }, []);

  useEffect(() => {
    if (jobId && stage === 'parsing') {
      pollJobStatus(jobId);
    }
    return () => {
      if (pollingRef.current) {
        clearTimeout(pollingRef.current);
      }
    };
  }, [jobId, stage, pollJobStatus]);

  const parseMutation = useMutation({
    mutationFn: (fileData: File) => transactionsApi.parseFile(fileData),
    onSuccess: (data) => {
      const response = data.data || data;
      if (response.jobId) {
        setJobId(response.jobId);
      } else if (response.extractedData) {
        setExtractedData(response.extractedData);
        setEditedData(response.extractedData);
        setStage('review');
      } else {
        toast.error('Could not extract data from document');
        setStage('upload');
      }
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || 'Failed to parse file';
      toast.error(errorMessage);
      setStage('upload');
    },
  });

  const [saveAsPending, setSaveAsPending] = useState(false);

  const confirmMutation = useMutation({
    mutationFn: (data: {
      accountId: string;
      extractedData: ExtractedData;
      status?: 'pending' | 'confirmed';
    }) => transactionsApi.confirmParsed(data),
    onSuccess: (response) => {
      const data = response.data || response;
      if (data.transaction?.status === 'pending') {
        toast.success('Transaction saved as pending - needs review');
      } else {
        toast.success('Transaction created successfully!');
      }
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      resetAndClose();
    },
    onError: (error: any) => {
      const errorMessage =
        error.response?.data?.message || error.message || 'Failed to save transaction';
      toast.error(errorMessage);
      setStage('review');
    },
  });

  const resetAndClose = () => {
    if (pollingRef.current) {
      clearTimeout(pollingRef.current);
    }
    setFile(null);
    setStage('upload');
    setExtractedData(null);
    setEditedData(null);
    setIsEditing(false);
    setAccountId(defaultAccountId || '');
    setJobId(null);
    onClose();
  };

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      setFile(e.dataTransfer.files[0]);
    }
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = () => {
    if (!file) {
      toast.error('Please select a file');
      return;
    }
    setStage('parsing');
    parseMutation.mutate(file);
  };

  const handleConfirm = () => {
    if (!accountId) {
      toast.error('Please select an account');
      return;
    }
    setStage('confirming');
    confirmMutation.mutate({
      accountId,
      extractedData: editedData!,
      status: saveAsPending ? 'pending' : 'confirmed',
    });
  };

  const handleEdit = () => setIsEditing(true);
  const handleSaveEdit = () => setIsEditing(false);
  const handleCancelEdit = () => {
    setEditedData(extractedData);
    setIsEditing(false);
  };

  const getConfidenceBadge = (confidence: string | number) => {
    const confidenceStr =
      typeof confidence === 'number'
        ? confidence > 70
          ? 'high'
          : confidence > 40
            ? 'medium'
            : 'low'
        : confidence;
    const colors = {
      high: 'bg-green-100 text-green-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-red-100 text-red-800',
    };
    return colors[confidenceStr as keyof typeof colors] || colors.medium;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="rounded-lg bg-card p-6 shadow-xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">
            {stage === 'upload' && 'Upload Receipt/Invoice'}
            {stage === 'parsing' && 'Analyzing Document...'}
            {stage === 'review' && 'Review Extracted Data'}
            {stage === 'confirming' && 'Saving Transaction...'}
          </h3>
          <button onClick={resetAndClose} className="text-gray-400 hover:text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
        </div>

        {stage === 'upload' && (
          <div className="space-y-4">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                dragActive ? 'border-blue-500 bg-blue-50' : 'border-border bg-muted'
              }`}
            >
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <FileText className="h-12 w-12 text-blue-600" />
                  <p className="text-sm font-medium text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                  <button
                    onClick={() => setFile(null)}
                    className="mt-2 text-sm text-red-600 hover:text-red-700"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <>
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm font-medium text-foreground">
                    Drop your file here, or click to browse
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Supports PDF, images (JPG, PNG)
                  </p>
                  <input
                    type="file"
                    id="file-upload"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={handleChange}
                    className="hidden"
                  />
                  <label
                    htmlFor="file-upload"
                    className="mt-4 inline-block cursor-pointer rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                  >
                    Choose File
                  </label>
                </>
              )}
            </div>

            <div className="rounded-lg bg-blue-50 p-4">
              <p className="text-sm font-medium text-blue-900">How it works:</p>
              <ul className="mt-2 space-y-1 text-xs text-blue-800">
                <li>• AI will extract transaction details from your file</li>
                <li>• Amount, date, description, and merchant will be auto-detected</li>
                <li>• Category will be suggested based on the content</li>
                <li>• You can review and edit before saving</li>
              </ul>
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={resetAndClose}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={!file || parseMutation.isPending}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {parseMutation.isPending ? 'Uploading...' : 'Upload & Parse'}
              </button>
            </div>
          </div>
        )}

        {stage === 'parsing' && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="mt-4 text-sm text-muted-foreground">AI is analyzing your document...</p>
            <p className="mt-2 text-xs text-gray-400 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              This may take a few seconds
            </p>
          </div>
        )}

        {stage === 'review' && editedData && (
          <div className="rounded-lg border-2 border-blue-200 bg-blue-50 p-4">
            <div className="mb-3 flex items-start justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-blue-600" />
                <h3 className="font-semibold text-blue-900">Data Extracted</h3>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${getConfidenceBadge(editedData.confidence)}`}
                >
                  {editedData.confidence} confidence
                </span>
                {!isEditing && (
                  <button
                    onClick={handleEdit}
                    className="rounded p-1 hover:bg-blue-100"
                    aria-label="Edit data"
                  >
                    <Edit2 className="h-4 w-4 text-blue-600" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <Store className="mt-0.5 h-4 w-4 text-gray-500" />
                <div className="flex-1">
                  <p className="text-xs text-gray-600">Merchant</p>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedData.merchantName || ''}
                      onChange={(e) =>
                        setEditedData({ ...editedData, merchantName: e.target.value })
                      }
                      className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                      placeholder="Merchant name"
                    />
                  ) : (
                    <p className="font-medium text-gray-900">
                      {editedData.merchantName || 'Not specified'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <DollarSign className="mt-0.5 h-4 w-4 text-gray-500" />
                <div className="flex-1">
                  <p className="text-xs text-gray-600">Amount</p>
                  {isEditing ? (
                    <input
                      type="number"
                      step="0.01"
                      value={editedData.amount}
                      onChange={(e) =>
                        setEditedData({ ...editedData, amount: parseFloat(e.target.value) })
                      }
                      className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                    />
                  ) : (
                    <p className="font-medium text-gray-900">${editedData.amount.toFixed(2)}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 text-gray-500" />
                <div className="flex-1">
                  <p className="text-xs text-gray-600">Date</p>
                  {isEditing ? (
                    <input
                      type="date"
                      value={editedData.date || ''}
                      onChange={(e) => setEditedData({ ...editedData, date: e.target.value })}
                      className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                    />
                  ) : (
                    <p className="font-medium text-gray-900">
                      {editedData.date
                        ? new Date(editedData.date).toLocaleDateString()
                        : 'Not specified'}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Tag className="mt-0.5 h-4 w-4 text-gray-500" />
                <div className="flex-1">
                  <p className="text-xs text-gray-600">Category</p>
                  {isEditing ? (
                    <input
                      type="text"
                      value={editedData.category}
                      onChange={(e) => setEditedData({ ...editedData, category: e.target.value })}
                      className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                      placeholder="Category"
                    />
                  ) : (
                    <p className="font-medium text-gray-900">{editedData.category}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-2">
                <div className="mt-0.5 h-4 w-4" />
                <div className="flex-1">
                  <p className="text-xs text-gray-600">Description</p>
                  {isEditing ? (
                    <textarea
                      value={editedData.description}
                      onChange={(e) =>
                        setEditedData({ ...editedData, description: e.target.value })
                      }
                      className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
                      rows={2}
                      placeholder="Transaction description"
                    />
                  ) : (
                    <p className="text-sm text-gray-900">{editedData.description}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-gray-200 bg-white p-3">
              <label className="block text-xs font-medium text-gray-600 mb-1">Account</label>
              <input
                type="text"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                placeholder="Enter account ID"
              />
            </div>

            <div className="mt-4 flex gap-2">
              {isEditing ? (
                <>
                  <button
                    onClick={handleSaveEdit}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700"
                  >
                    <Check className="h-4 w-4" />
                    Save Changes
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="flex items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </>
              ) : (
                <>
                  <div className="mt-3 flex w-full items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2">
                    <input
                      type="checkbox"
                      id="saveAsPending"
                      checked={saveAsPending}
                      onChange={(e) => setSaveAsPending(e.target.checked)}
                      className="h-4 w-4 rounded border-gray-300 text-amber-600 focus:ring-amber-500"
                    />
                    <label htmlFor="saveAsPending" className="text-sm text-amber-800">
                      Save as pending (needs review) - use if data extraction seems incorrect
                    </label>
                  </div>

                  <button
                    onClick={handleConfirm}
                    disabled={confirmMutation.isPending}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {confirmMutation.isPending ? (
                      <>
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        Add as Transaction
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => setStage('upload')}
                    disabled={confirmMutation.isPending}
                    className="flex items-center justify-center gap-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Back
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        {stage === 'confirming' && (
          <div className="flex flex-col items-center justify-center py-12">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
            <p className="mt-4 text-sm text-muted-foreground">Saving transaction...</p>
          </div>
        )}
      </div>
    </div>
  );
}
