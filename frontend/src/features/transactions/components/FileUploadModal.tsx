import { useState, useCallback, useEffect, useRef } from 'react';
import { LoadingSpinner, Button } from '@/design-system';
import { invalidateTransactionData } from '@config/queryClient';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Upload,
  FileText,
  Calendar,
  DollarSign,
  Store,
  Tag,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { transactionsApi } from '@services/api';
import Modal from '@/components/ui/Modal';
import { DatePicker } from '@/components/ui/date-picker';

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

const reviewFormSchema = z.object({
  merchantName: z.string().optional(),
  amount: z.number({ error: 'Amount must be a number' }),
  date: z.string().optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  accountId: z.string().min(1, 'Account is required'),
  saveAsPending: z.boolean(),
});

type ReviewFormData = z.infer<typeof reviewFormSchema>;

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
  const [jobId, setJobId] = useState<string | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const queryClient = useQueryClient();

  const { register, handleSubmit, reset, setValue, watch } = useForm<ReviewFormData>({
    resolver: zodResolver(reviewFormSchema),
    defaultValues: {
      merchantName: '',
      amount: 0,
      date: '',
      category: '',
      description: '',
      accountId: defaultAccountId || '',
      saveAsPending: false,
    },
    mode: 'onChange',
  });

  watch('saveAsPending');

  const pollJobStatus = useCallback(async (jobId: string) => {
    try {
      const response = await transactionsApi.getParseJobStatus(jobId);
      const jobData = response.data || response;

      if (jobData.status === 'completed') {
        const result = jobData.result;
        if (result?.extractedData) {
          setExtractedData(result.extractedData);
          setValue('merchantName', result.extractedData.merchantName || '');
          setValue('amount', result.extractedData.amount);
          setValue('date', result.extractedData.date || '');
          setValue('category', result.extractedData.category);
          setValue('description', result.extractedData.description);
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
        setValue('merchantName', response.extractedData.merchantName || '');
        setValue('amount', response.extractedData.amount);
        setValue('date', response.extractedData.date || '');
        setValue('category', response.extractedData.category);
        setValue('description', response.extractedData.description);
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

  const confirmMutation = useMutation({
    mutationFn: (data: {
      accountId: string;
      extractedData: ExtractedData;
      status?: 'pending' | 'confirmed';
    }) => transactionsApi.confirmParsed(data),
    onSuccess: (response) => {
      const respData = response.data || response;
      if (respData.transaction?.status === 'pending') {
        toast.success('Transaction saved as pending - needs review');
      } else {
        toast.success('Transaction created successfully!');
      }
      invalidateTransactionData(queryClient);
      resetAndClose();
    },
    onError: (error: any) => {
      const errorMessage =
        error.response?.data?.message || error.message || 'Failed to save transaction';
      toast.error(errorMessage);
      setStage('review');
    },
  });

  const onSubmitReview = (data: ReviewFormData) => {
    if (!data.accountId) {
      toast.error('Please select an account');
      return;
    }
    setStage('confirming');
    confirmMutation.mutate({
      accountId: data.accountId,
      extractedData: {
        merchantName: data.merchantName,
        amount: data.amount,
        date: data.date,
        category: data.category,
        categoryId: null,
        description: data.description,
        confidence: extractedData?.confidence || 'medium',
      },
      status: data.saveAsPending ? 'pending' : 'confirmed',
    });
  };

  const resetAndClose = () => {
    if (pollingRef.current) {
      clearTimeout(pollingRef.current);
    }
    setFile(null);
    setStage('upload');
    setExtractedData(null);
    reset();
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
      high: 'bg-success/10 text-success',
      medium: 'bg-warning/10 text-warning',
      low: 'bg-destructive/10 text-destructive',
    };
    return colors[confidenceStr as keyof typeof colors] || colors.medium;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={resetAndClose}
      size="lg"
      title={
        stage === 'upload'
          ? 'Upload Receipt/Invoice'
          : stage === 'parsing'
            ? 'Analyzing Document...'
            : stage === 'review'
              ? 'Review Extracted Data'
              : 'Saving Transaction...'
      }
    >
      <div className="pt-4">
        {stage === 'upload' && (
          <div className="space-y-4">
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
                dragActive ? 'border-primary/20 bg-primary/10' : 'border-border bg-muted'
              }`}
            >
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <FileText className="h-12 w-12 text-primary" />
                  <p className="text-sm font-medium text-foreground">{file.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                  <Button
                    onClick={() => setFile(null)}
                    variant="link"
                    className="mt-2 h-auto p-0 text-sm text-destructive hover:text-destructive"
                  >
                    Remove
                  </Button>
                </div>
              ) : (
                <>
                  <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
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
                    className="mt-4 inline-block cursor-pointer rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
                  >
                    Choose File
                  </label>
                </>
              )}
            </div>

            <div className="rounded-lg bg-primary/10 p-4">
              <p className="text-sm font-medium text-primary">How it works:</p>
              <ul className="mt-2 space-y-1 text-xs text-primary">
                <li>• AI will extract transaction details from your file</li>
                <li>• Amount, date, description, and merchant will be auto-detected</li>
                <li>• Category will be suggested based on the content</li>
                <li>• You can review and edit before saving</li>
              </ul>
            </div>

            <div className="flex justify-end gap-2">
              <Button onClick={resetAndClose} variant="outline">
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={!file || parseMutation.isPending}
                variant="default"
              >
                {parseMutation.isPending ? 'Uploading...' : 'Upload & Parse'}
              </Button>
            </div>
          </div>
        )}

        {stage === 'parsing' && (
          <div className="flex flex-col items-center justify-center py-12">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-sm text-muted-foreground">AI is analyzing your document...</p>
            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              This may take a few seconds
            </p>
          </div>
        )}

        {stage === 'review' && extractedData && (
          <form
            onSubmit={handleSubmit(onSubmitReview)}
            className="rounded-lg border-2 border-primary/20 bg-primary/10 p-4"
          >
            <div className="mb-3 flex items-start justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-primary" />
                <h3 className="font-semibold text-primary">Data Extracted</h3>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${getConfidenceBadge(extractedData.confidence)}`}
                >
                  {extractedData.confidence} confidence
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-2">
                <Store className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Merchant</p>
                  <input
                    aria-label="Merchant name"
                    type="text"
                    {...register('merchantName')}
                    className="w-full rounded border border-border px-2 py-1 text-sm"
                    placeholder="Merchant name"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2">
                <DollarSign className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Amount</p>
                  <input
                    aria-label="Amount"
                    type="number"
                    step="0.01"
                    {...register('amount', { valueAsNumber: true })}
                    className="w-full rounded border border-border px-2 py-1 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Date</p>
                  <DatePicker
                    value={watch('date') || ''}
                    onChange={(value) => setValue('date', value, { shouldDirty: true })}
                    className="h-8 w-full text-sm"
                    aria-label="Date"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Tag className="mt-0.5 h-4 w-4 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Category</p>
                  <input
                    aria-label="Category"
                    type="text"
                    {...register('category')}
                    className="w-full rounded border border-border px-2 py-1 text-sm"
                    placeholder="Category"
                  />
                </div>
              </div>

              <div className="flex items-start gap-2">
                <div className="mt-0.5 h-4 w-4" />
                <div className="flex-1">
                  <p className="text-xs text-muted-foreground">Description</p>
                  <textarea
                    aria-label="Transaction description"
                    {...register('description')}
                    className="w-full rounded border border-border px-2 py-1 text-sm"
                    rows={2}
                    placeholder="Transaction description"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-border bg-card p-3">
              <label className="block text-xs font-medium text-muted-foreground mb-1">
                Account
              </label>
              <input
                aria-label="Account"
                type="text"
                {...register('accountId')}
                className="w-full rounded border border-border px-2 py-1.5 text-sm"
                placeholder="Enter account ID"
              />
            </div>

            <div className="mt-4 flex gap-2">
              <div className="mt-3 flex w-full items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 p-2">
                <input
                  type="checkbox"
                  id="saveAsPending"
                  {...register('saveAsPending')}
                  className="h-4 w-4 rounded border-border text-warning focus:ring-warning"
                />
                <label htmlFor="saveAsPending" className="text-sm text-warning">
                  Save as pending (needs review) - use if data extraction seems incorrect
                </label>
              </div>

              <Button
                type="submit"
                disabled={confirmMutation.isPending}
                variant="default"
                className="flex flex-1 items-center justify-center gap-1"
              >
                {confirmMutation.isPending ? (
                  <>
                    <LoadingSpinner size="sm" tone="current" />
                    Saving...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    Add as Transaction
                  </>
                )}
              </Button>
              <Button
                type="button"
                onClick={() => setStage('upload')}
                disabled={confirmMutation.isPending}
                variant="outline"
              >
                Back
              </Button>
            </div>
          </form>
        )}

        {stage === 'confirming' && (
          <div className="flex flex-col items-center justify-center py-12">
            <LoadingSpinner size="lg" />
            <p className="mt-4 text-sm text-muted-foreground">Saving transaction...</p>
          </div>
        )}
      </div>
    </Modal>
  );
}
