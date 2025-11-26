import React, { useState, useCallback } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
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
} from 'lucide-react';
import { reportsApi } from '@/services/api';
import { useToast } from '@/hooks/use-toast';

interface StatementUploadProps {
  accountId: string;
  accountName: string;
  onSuccess?: (result: any) => void;
}

type ProcessingMethod = 'auto' | 'regex' | 'ai';

interface UploadState {
  file: File | null;
  password: string;
  rememberPassword: boolean;
  progress: number;
  status: 'idle' | 'uploading' | 'processing' | 'password_required' | 'wrong_account' | 'success' | 'error';
  result?: any;
  error?: any;
  passwordDialogOpen: boolean;
  passwordAttempts: number;
  processingMethod: ProcessingMethod;
}

export function StatementUpload({ accountId, accountName, onSuccess }: StatementUploadProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [uploadState, setUploadState] = useState<UploadState>({
    file: null,
    password: '',
    rememberPassword: false,
    progress: 0,
    status: 'idle',
    passwordDialogOpen: false,
    passwordAttempts: 0,
    processingMethod: 'auto',
  });

  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => reportsApi.processStatement(formData),
    onSuccess: (response) => {
      const result = response.data;
      setUploadState((prev) => ({ ...prev, status: 'success', result, progress: 100 }));

      toast({
        title: 'Statement Processed Successfully',
        description: `Extracted ${result.parseResult?.transactions?.length || 0} transactions`,
      });

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ['accounts', accountId] });
      queryClient.invalidateQueries({ queryKey: ['transactions'] });

      onSuccess?.(result);
    },
    onError: (error: any) => {
      const errorData = error.response?.data?.error || error.response?.data || error;
      const errorCode = errorData.error || errorData;

      // Handle password-protected PDF
      if (errorCode === 'PASSWORD_REQUIRED' || errorData.error === 'PASSWORD_REQUIRED') {
        setUploadState((prev) => ({
          ...prev,
          status: 'password_required',
          passwordDialogOpen: true,
          progress: 50,
        }));
        return;
      }

      // Handle invalid password
      if (errorCode === 'INVALID_PASSWORD' || errorData.error === 'INVALID_PASSWORD') {
        setUploadState((prev) => ({
          ...prev,
          status: 'password_required',
          passwordDialogOpen: true,
          passwordAttempts: errorData.attemptsCount || prev.passwordAttempts + 1,
        }));
        toast({
          title: 'Automatic Passwords Failed',
          description: 'Please enter the PDF password manually.',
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
          progress: 0,
        }));
        return;
      }

      // Handle other errors
      setUploadState((prev) => ({
        ...prev,
        status: 'error',
        error: errorData,
        progress: 0,
      }));

      toast({
        title: 'Upload Failed',
        description: errorData.message || 'Failed to process statement',
        variant: 'destructive',
      });
    },
  });

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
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
      progress: 0,
      status: 'idle',
      passwordDialogOpen: false,
      passwordAttempts: 0,
    }));
  }, [toast]);

  const handleUpload = useCallback((overridePassword?: string, overrideRememberPassword?: boolean) => {
    if (!uploadState.file) return;

    // Use override password (from PasswordDialog) or state password (from form)
    const passwordToUse = overridePassword !== undefined ? overridePassword : uploadState.password;
    const rememberToUse = overrideRememberPassword !== undefined ? overrideRememberPassword : uploadState.rememberPassword;

    const formData = new FormData();
    formData.append('file', uploadState.file);
    formData.append('accountId', accountId);
    // Only auto-generate passwords if no manual password provided
    formData.append('autoGeneratePasswords', passwordToUse ? 'false' : 'true');
    formData.append('storeTrainingData', 'true');
    formData.append('processingMethod', uploadState.processingMethod);

    if (passwordToUse) {
      formData.append('password', passwordToUse);
      formData.append('rememberPassword', String(rememberToUse));
    }

    setUploadState((prev) => ({
      ...prev,
      status: 'uploading',
      progress: 30,
      passwordDialogOpen: false,
    }));

    uploadMutation.mutate(formData);
  }, [uploadState.file, uploadState.password, uploadState.rememberPassword, uploadState.processingMethod, accountId, uploadMutation]);

  const handlePasswordSubmit = useCallback((password: string, rememberPassword: boolean) => {
    handleUpload(password, rememberPassword);
  }, [handleUpload]);

  const handleOverrideWrongAccount = useCallback(() => {
    // TODO: Implement account override logic if needed
    toast({
      title: 'Please Select Correct Account',
      description: 'Upload the statement to the suggested account instead',
    });
  }, [toast]);

  const handleReset = useCallback(() => {
    setUploadState({
      file: null,
      password: '',
      rememberPassword: false,
      progress: 0,
      status: 'idle',
      passwordDialogOpen: false,
      passwordAttempts: 0,
      processingMethod: 'auto',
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
                <Button type="button" onClick={() => document.getElementById('file-upload')?.click()}>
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
                    setUploadState((prev) => ({ ...prev, processingMethod: value as ProcessingMethod }))
                  }
                >
                  <div className="flex items-start space-x-3 space-y-0">
                    <RadioGroupItem value="auto" id="auto" />
                    <div className="flex-1">
                      <Label htmlFor="auto" className="font-medium cursor-pointer flex items-center gap-2">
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
                      <Label htmlFor="regex" className="font-medium cursor-pointer flex items-center gap-2">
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
                      <Label htmlFor="ai" className="font-medium cursor-pointer flex items-center gap-2">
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
                    onChange={(e) => setUploadState((prev) => ({ ...prev, password: e.target.value }))}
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
                <Button onClick={() => handleUpload()} className="flex-1">
                  <Upload className="h-4 w-4 mr-2" />
                  Process Statement
                </Button>
              </div>
            </div>
          )}

          {/* Uploading/Processing */}
          {(uploadState.status === 'uploading' || uploadState.status === 'processing') && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin" />
                <span className="font-medium">
                  {uploadState.status === 'uploading' ? 'Uploading...' : 'Processing statement...'}
                </span>
              </div>
              <Progress value={uploadState.progress} />
              <p className="text-sm text-muted-foreground">
                This may take a few moments. Parsing transactions and extracting metadata...
              </p>
            </div>
          )}

          {/* Wrong Account Warning */}
          {uploadState.status === 'wrong_account' && uploadState.error && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="space-y-2">
                <p className="font-semibold">{uploadState.error.message}</p>
                {uploadState.error.suggestedAccountName && (
                  <div className="text-sm">
                    <p>Suggested account: <strong>{uploadState.error.suggestedAccountName}</strong></p>
                    <p className="text-xs mt-1">Confidence: {uploadState.error.confidence}%</p>
                  </div>
                )}
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" onClick={handleReset}>
                    Cancel
                  </Button>
                  {uploadState.error.allowOverride && (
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
              <CheckCircle2 className="h-4 w-4 text-green-600" />
              <AlertDescription className="space-y-2">
                <p className="font-semibold text-green-900">Statement Processed Successfully!</p>
                <div className="text-sm text-green-800 space-y-1">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    <span><strong>{uploadState.result.parseResult?.transactions?.length || 0}</strong> transactions extracted</span>
                  </div>
                  <p>Method: <Badge variant="outline">{uploadState.result.parseResult?.method}</Badge></p>
                  <p>Confidence: <strong>{uploadState.result.parseResult?.confidence}%</strong></p>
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
            <p><strong>Features:</strong></p>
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
