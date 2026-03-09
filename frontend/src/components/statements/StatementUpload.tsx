import React, { useState, useCallback, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Progress } from '@/components/ui/progress';
import {
  Upload,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  Loader2,
  TrendingUp,
  Zap,
  Brain,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { reportsApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';
import { useJobStatus } from '@/hooks/useJobStatus';

interface StatementUploadProps {
  accountId: string;
  accountName: string;
  onSuccess?: (result: Record<string, unknown>) => void;
}

type ProcessingMethod = 'auto' | 'regex' | 'ai';

interface UploadState {
  file: File | null;
  password: string;
  rememberPassword: boolean;
  status:
    | 'idle'
    | 'uploading'
    | 'queued'
    | 'processing'
    | 'password_required'
    | 'wrong_account'
    | 'success'
    | 'error';
  result?: Record<string, unknown>;
  error?: Error | { message: string };
  processingMethod: ProcessingMethod;
  jobId?: string | null;
}

const getStatementImportOutcome = (result: Record<string, unknown> | undefined) => {
  const response = (result?.response as Record<string, any> | undefined) || undefined;
  const parseResult = (result?.parseResult as Record<string, any> | undefined) || undefined;
  const importedCount =
    response?.extractedData?.importedTransactionCount ?? parseResult?.transactions?.length ?? 0;
  const reviewRequired = Boolean(response?.reviewRequired);
  const errorMessage =
    response?.errorMessage || parseResult?.validationIssues?.[0]?.message || null;

  return {
    importedCount: Number(importedCount) || 0,
    reviewRequired,
    errorMessage,
    method: parseResult?.method,
    confidence: parseResult?.confidence,
  };
};

export function StatementUpload({ accountId, accountName, onSuccess }: StatementUploadProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [uploadState, setUploadState] = useState<UploadState>({
    file: null,
    password: '',
    rememberPassword: false,
    status: 'idle',
    processingMethod: 'auto',
    jobId: null,
  });

  // Use job status hook to poll background job
  const { status: jobStatus, progress } = useJobStatus({
    jobId: uploadState.jobId,
    enabled:
      !!uploadState.jobId &&
      (uploadState.status === 'queued' || uploadState.status === 'processing'),
    pollInterval: 2000,
    onProgress: (progress) => {
      console.log('[StatementUpload] Job progress:', progress);
    },
    onCompleted: (result) => {
      console.log('[StatementUpload] Job completed:', result);
      setUploadState((prev) => ({ ...prev, status: 'success', result: result.result }));
      const outcome = getStatementImportOutcome(result.result);

      toast({
        title: outcome.reviewRequired
          ? 'Statement Needs Review'
          : 'Statement Processed Successfully',
        description: outcome.reviewRequired
          ? outcome.errorMessage ||
            'The statement was processed, but the extracted data needs review.'
          : `Imported ${outcome.importedCount} transactions`,
        variant: outcome.reviewRequired ? 'destructive' : 'default',
      });

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['accounts', accountId] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['statements'] });
      queryClient.invalidateQueries({ queryKey: ['statements', accountId] });

      onSuccess?.(result.result);
    },
    onFailed: (reason) => {
      console.error('[StatementUpload] Job failed:', reason);
      setUploadState((prev) => ({
        ...prev,
        status: 'error',
        error: { message: reason },
      }));

      toast({
        title: 'Processing Failed',
        description: reason || 'Failed to process statement',
        variant: 'destructive',
      });
    },
  });

  // Update component status based on job status
  useEffect(() => {
    if (jobStatus && uploadState.jobId) {
      if (jobStatus === 'active' && uploadState.status !== 'processing') {
        setUploadState((prev) => ({ ...prev, status: 'processing' }));
      }
    }
  }, [jobStatus, uploadState.jobId, uploadState.status]);

  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => reportsApi.processStatement(formData),
    onSuccess: (response) => {
      const result = response;

      // Check if this is a background job response (has jobId)
      if (result.jobId) {
        console.log('[StatementUpload] Job queued:', result.jobId);
        setUploadState((prev) => ({
          ...prev,
          status: 'queued',
          jobId: result.jobId,
        }));

        toast({
          title: 'Statement Queued for Processing',
          description: 'Your statement is being processed in the background...',
        });

        // Call onSuccess so parent knows upload was successful
        onSuccess?.(result);
        queryClient.invalidateQueries({ queryKey: ['statements'] });
        queryClient.invalidateQueries({ queryKey: ['statements', accountId] });
      } else {
        // Legacy synchronous response (fallback)
        setUploadState((prev) => ({ ...prev, status: 'success', result }));
        const outcome = getStatementImportOutcome(result);

        toast({
          title: outcome.reviewRequired
            ? 'Statement Needs Review'
            : 'Statement Processed Successfully',
          description: outcome.reviewRequired
            ? outcome.errorMessage ||
              'The statement was processed, but the extracted data needs review.'
            : `Imported ${outcome.importedCount} transactions`,
          variant: outcome.reviewRequired ? 'destructive' : 'default',
        });

        // Invalidate related queries
        queryClient.invalidateQueries({ queryKey: ['accounts', accountId] });
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['statements'] });
        queryClient.invalidateQueries({ queryKey: ['statements', accountId] });

        onSuccess?.(result);
      }
    },
    onError: (error: Error) => {
      const errorData =
        (error as any).response?.data?.error || (error as any).response?.data || error;
      const errorCode = errorData.error || errorData;

      // Handle password-protected PDF - keep form visible, show error inline
      if (errorCode === 'PASSWORD_REQUIRED' || errorData.error === 'PASSWORD_REQUIRED') {
        setUploadState((prev) => ({
          ...prev,
          status: 'idle', // Keep form in idle state so it stays visible
          error: {
            ...errorData,
            message: 'PDF is password-protected. Please enter the password above.',
          },
        }));
        toast({
          title: 'Password Required',
          description: 'This PDF is password-protected. Please enter the password and try again.',
          variant: 'destructive',
        });
        return;
      }

      // Handle invalid password - keep form visible, show error
      if (errorCode === 'INVALID_PASSWORD' || errorData.error === 'INVALID_PASSWORD') {
        setUploadState((prev) => ({
          ...prev,
          status: 'idle', // Keep form visible
          error: {
            ...errorData,
            message: uploadState.password
              ? 'Incorrect password. Please try again.'
              : 'Auto-generated passwords failed. Please enter the password manually.',
          },
        }));
        toast({
          title: 'Invalid Password',
          description: uploadState.password
            ? 'The password you entered is incorrect. Please check and try again.'
            : 'Could not unlock PDF with auto-generated passwords. Please enter the correct password.',
          variant: 'destructive',
        });
        return;
      }

      // Handle wrong account
      if (errorCode === 'WRONG_ACCOUNT' || errorData.error === 'WRONG_ACCOUNT') {
        setUploadState((prev) => ({
          ...prev,
          status: 'wrong_account',
          error: errorData,
        }));
        return;
      }

      // Handle other errors - keep form visible
      setUploadState((prev) => ({
        ...prev,
        status: 'idle',
        error: errorData,
      }));

      toast({
        title: 'Upload Failed',
        description: errorData.message || 'Failed to process statement',
        variant: 'destructive',
      });
    },
  });

  const handleFileSelect = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;

      // Validate file type
      if (file.type !== 'application/pdf') {
        toast({
          title: 'Invalid File Type',
          description: 'Please select a PDF file',
          variant: 'destructive',
        });
        return;
      }

      // Validate file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: 'File Too Large',
          description: 'Please select a file smaller than 10MB',
          variant: 'destructive',
        });
        return;
      }

      setUploadState((prev) => ({
        ...prev,
        file,
        status: 'idle',
        error: undefined, // Clear any previous errors
      }));
    },
    [toast],
  );

  const handleUpload = useCallback(
    (overridePassword?: string, overrideRememberPassword?: boolean) => {
      if (!uploadState.file) return;

      // Use override password (from PasswordDialog) or state password (from form)
      const passwordToUse =
        overridePassword !== undefined ? overridePassword : uploadState.password;
      const rememberToUse =
        overrideRememberPassword !== undefined
          ? overrideRememberPassword
          : uploadState.rememberPassword;

      const formData = new FormData();
      formData.append('file', uploadState.file);
      formData.append('accountId', accountId);
      formData.append('processingMethod', uploadState.processingMethod);
      formData.append('storeTrainingData', 'true');

      // Add password if provided (check for non-empty string)
      if (passwordToUse && passwordToUse.trim()) {
        formData.append('password', passwordToUse.trim());
        formData.append('rememberPassword', String(rememberToUse));
        formData.append('autoGeneratePasswords', 'false'); // Don't auto-generate if user provided password
      } else {
        formData.append('autoGeneratePasswords', 'true'); // Auto-generate if no password provided
      }

      console.log('[StatementUpload] Form data:', {
        file: uploadState.file.name,
        accountId,
        processingMethod: uploadState.processingMethod,
        passwordProvided: !!passwordToUse,
        passwordLength: passwordToUse?.length || 0,
        autoGeneratePasswords: passwordToUse && passwordToUse.trim() ? 'false' : 'true',
      });

      setUploadState((prev) => ({
        ...prev,
        status: 'uploading',
      }));

      uploadMutation.mutate(formData);
    },
    [
      uploadState.file,
      uploadState.password,
      uploadState.rememberPassword,
      uploadState.processingMethod,
      accountId,
      uploadMutation,
    ],
  );

  const handleOverrideWrongAccount = useCallback(() => {
    // Re-upload with override flag to bypass wrong account check
    if (!uploadState.file) {
      toast({
        title: 'No File Selected',
        description: 'Please select a file to upload',
        variant: 'destructive',
      });
      return;
    }

    const formData = new FormData();
    formData.append('file', uploadState.file);
    formData.append('accountId', accountId);
    formData.append('processingMethod', uploadState.processingMethod);
    formData.append('overrideWrongAccount', 'true'); // Override flag

    if (uploadState.password) {
      formData.append('password', uploadState.password);
    }

    if (uploadState.rememberPassword) {
      formData.append('rememberPassword', 'true');
    }

    // Reset status and trigger upload
    setUploadState((prev) => ({
      ...prev,
      status: 'uploading',
      error: undefined,
    }));

    uploadMutation.mutate(formData);

    toast({
      title: 'Uploading Statement',
      description: 'Processing statement with account override...',
    });
  }, [uploadState, accountId, uploadMutation, toast]);

  const handleReset = useCallback(() => {
    setUploadState({
      file: null,
      password: '',
      rememberPassword: false,
      status: 'idle',
      processingMethod: 'auto',
      error: undefined,
      result: undefined,
      jobId: null,
    });
  }, []);

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Upload Bank Statement
          </CardTitle>
          <CardDescription>
            Upload your bank statement PDF for account: <strong>{accountName}</strong>
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* File Input */}
          {uploadState.status === 'idle' && !uploadState.file && (
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-12 text-center hover:border-muted-foreground/50 transition-colors">
              <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <label htmlFor="file-upload" className="cursor-pointer">
                <Button
                  type="button"
                  onClick={() => document.getElementById('file-upload')?.click()}
                >
                  Select PDF File
                </Button>
                <input
                  id="file-upload"
                  type="file"
                  accept=".pdf,application/pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
              <p className="text-sm text-muted-foreground mt-2">
                Supports password-protected PDFs • Max 10MB
              </p>
            </div>
          )}

          {/* File Selected */}
          {uploadState.file && uploadState.status === 'idle' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-4 border rounded-lg">
                <FileText className="h-10 w-10 text-blue-600" />
                <div className="flex-1">
                  <p className="font-medium">{uploadState.file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {(uploadState.file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button onClick={handleReset} variant="ghost" size="sm">
                  Remove
                </Button>
              </div>

              {/* Processing Method Selection */}
              <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
                <Label className="text-sm font-semibold">Processing Method</Label>
                <RadioGroup
                  value={uploadState.processingMethod}
                  onValueChange={(value) =>
                    setUploadState((prev) => ({
                      ...prev,
                      processingMethod: value as ProcessingMethod,
                    }))
                  }
                >
                  <div className="flex items-start space-x-3 space-y-0">
                    <RadioGroupItem value="auto" id="auto" />
                    <div className="flex-1">
                      <Label
                        htmlFor="auto"
                        className="font-medium cursor-pointer flex items-center gap-2"
                      >
                        <RefreshCw className="h-4 w-4" />
                        Auto (Recommended)
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Try regex first for speed, fallback to AI if confidence is low
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 space-y-0">
                    <RadioGroupItem value="regex" id="regex" />
                    <div className="flex-1">
                      <Label
                        htmlFor="regex"
                        className="font-medium cursor-pointer flex items-center gap-2"
                      >
                        <Zap className="h-4 w-4" />
                        Regex Only
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        Fast pattern-based parsing, works best with standard formats
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start space-x-3 space-y-0">
                    <RadioGroupItem value="ai" id="ai" />
                    <div className="flex-1">
                      <Label
                        htmlFor="ai"
                        className="font-medium cursor-pointer flex items-center gap-2"
                      >
                        <Brain className="h-4 w-4" />
                        AI Only
                      </Label>
                      <p className="text-xs text-muted-foreground mt-1">
                        AI-powered parsing, best for complex or non-standard formats
                      </p>
                    </div>
                  </div>
                </RadioGroup>
              </div>

              {/* Password Section (Optional) */}
              <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
                <Label className="text-sm font-semibold flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  PDF Password (Optional)
                </Label>
                <p className="text-xs text-muted-foreground">
                  Leave blank to auto-generate common passwords. Provide password if you know it.
                </p>
                <div className="space-y-2">
                  <Input
                    type="password"
                    placeholder="Enter PDF password (if protected)"
                    value={uploadState.password}
                    onChange={(e) =>
                      setUploadState((prev) => ({ ...prev, password: e.target.value }))
                    }
                  />
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id="remember-password"
                      checked={uploadState.rememberPassword}
                      onCheckedChange={(checked) =>
                        setUploadState((prev) => ({ ...prev, rememberPassword: checked === true }))
                      }
                    />
                    <label
                      htmlFor="remember-password"
                      className="text-sm text-muted-foreground cursor-pointer"
                    >
                      Remember password for this account
                    </label>
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  onClick={() => handleUpload()}
                  className="flex-1"
                  disabled={
                    uploadMutation.isPending ||
                    uploadState.status === 'uploading' ||
                    uploadState.status === 'queued'
                  }
                >
                  <Upload className="h-4 w-4 mr-2" />
                  Process Statement
                </Button>
              </div>
            </div>
          )}

          {/* Uploading/Processing/Queued */}
          {(uploadState.status === 'uploading' ||
            uploadState.status === 'queued' ||
            uploadState.status === 'processing') && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                {uploadState.status === 'uploading' ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : uploadState.status === 'queued' ? (
                  <Clock className="h-5 w-5 text-blue-600 animate-pulse" />
                ) : (
                  <RefreshCw className="h-5 w-5 text-blue-600 animate-spin" />
                )}
                <span className="font-medium">
                  {uploadState.status === 'uploading' && 'Uploading file...'}
                  {uploadState.status === 'queued' && 'Queued for processing...'}
                  {uploadState.status === 'processing' && 'Processing statement...'}
                </span>
              </div>

              {/* Show job status if available */}
              {(uploadState.status === 'queued' || uploadState.status === 'processing') && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Progress</span>
                    <span className="font-medium">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                  <p className="text-xs text-muted-foreground">
                    {jobStatus === 'waiting' && 'Waiting in queue...'}
                    {jobStatus === 'active' && 'Processing transactions and extracting metadata...'}
                    {jobStatus === 'delayed' && 'Processing delayed, will retry soon...'}
                  </p>
                </div>
              )}

              {uploadState.status === 'uploading' && (
                <p className="text-sm text-muted-foreground">Uploading your statement...</p>
              )}
            </div>
          )}

          {/* Wrong Account Warning */}
          {uploadState.status === 'wrong_account' && uploadState.error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="space-y-2">
                <p className="font-semibold">{uploadState.error.message}</p>
                {(uploadState.error as any).suggestedAccountName && (
                  <div className="text-sm">
                    <p>
                      Suggested account:{' '}
                      <strong>{(uploadState.error as any).suggestedAccountName}</strong>
                    </p>
                    <p className="text-xs mt-1">
                      Confidence: {(uploadState.error as any).confidence}%
                    </p>
                  </div>
                )}
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" onClick={handleReset}>
                    Cancel
                  </Button>
                  {(uploadState.error as any).allowOverride && (
                    <Button size="sm" variant="destructive" onClick={handleOverrideWrongAccount}>
                      Upload Anyway
                    </Button>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}

          {/* Success */}
          {uploadState.status === 'success' && uploadState.result && (
            <Alert className="border-green-600 bg-green-50">
              {getStatementImportOutcome(uploadState.result).reviewRequired ? (
                <AlertTriangle className="h-4 w-4 text-amber-600" />
              ) : (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              )}
              <AlertDescription className="space-y-2">
                <p className="font-semibold text-green-900">
                  {getStatementImportOutcome(uploadState.result).reviewRequired
                    ? 'Statement Processed, Review Required'
                    : 'Statement Processed Successfully!'}
                </p>
                <div className="text-sm text-green-800 space-y-1">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    <span>
                      <strong>{getStatementImportOutcome(uploadState.result).importedCount}</strong>{' '}
                      transactions imported
                    </span>
                  </div>
                  {getStatementImportOutcome(uploadState.result).errorMessage && (
                    <p className="text-amber-700">
                      {getStatementImportOutcome(uploadState.result).errorMessage}
                    </p>
                  )}
                  <p>
                    Method:{' '}
                    <Badge variant="outline">
                      {getStatementImportOutcome(uploadState.result).method}
                    </Badge>
                  </p>
                  <p>
                    Confidence:{' '}
                    <strong>{getStatementImportOutcome(uploadState.result).confidence}%</strong>
                  </p>
                </div>
                <Button size="sm" onClick={handleReset} className="mt-2">
                  Upload Another
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Error */}
          {uploadState.status === 'error' && uploadState.error && (
            <Alert variant="destructive">
              <XCircle className="h-4 w-4" />
              <AlertDescription className="space-y-2">
                <p className="font-semibold">Processing Failed</p>
                <p className="text-sm">{uploadState.error.message || 'An error occurred'}</p>
                <Button size="sm" variant="outline" onClick={handleReset}>
                  Try Again
                </Button>
              </AlertDescription>
            </Alert>
          )}

          {/* Info */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>
              <strong>Features:</strong>
            </p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Automatic password unlock with common patterns</li>
              <li>Intelligent account matching and validation</li>
              <li>Hybrid parsing (regex + AI for best accuracy)</li>
              <li>50+ metadata fields extraction</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </>
  );
}

export default StatementUpload;
