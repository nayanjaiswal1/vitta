import { useState, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Upload,
  FileText,
  CheckCircle,
  ChevronRight,
  Sparkles,
  AlertCircle,
  X,
  Building2,
  Plus,
} from 'lucide-react';
import { useImportSession, FileSession } from '../hooks/useImportSession';
import { importApi } from '@services/api';
import { DataTable } from '@components/table';
import { getImportPreviewColumns } from '../config/importTable.config';
import AccountModal from '@features/accounts/components/AccountModal';
import { PageHeader } from '@/components/ui/PageHeader';

export default function ImportPage() {
  const [dragActive, setDragActive] = useState(false);
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [newAccountData, setNewAccountData] = useState<any>(null);
  const {
    sessions,
    step,
    uploadMutation,
    confirmMutation,
    cancelMutation,
    handleUpload,
    handleConfirm,
    handleCancel,
    removeSession,
  } = useImportSession();

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  }, []);

  const handleFiles = useCallback(
    async (files: File[]) => {
      await handleUpload(files);
    },
    [handleUpload],
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        handleFiles(Array.from(e.dataTransfer.files));
      }
    },
    [handleFiles],
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleCreateAccount = useCallback((suggestedAccount: any) => {
    // Pre-fill modal with suggested account data
    setNewAccountData({
      name: suggestedAccount.bankName || 'New Account',
      accountNumber: suggestedAccount.accountNumber,
      type: 'checking', // Default type
    });
    setIsAccountModalOpen(true);
  }, []);

  const previewColumns = getImportPreviewColumns();

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <PageHeader breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Import Transactions' }]} />

      {/* Progress Steps */}
      <div className="flex items-center justify-between rounded-lg bg-card border border-border p-6 shadow-card">
        <StepIndicator
          number={1}
          title="Upload"
          active={step === 'upload'}
          completed={step !== 'upload'}
        />
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
        <StepIndicator
          number={2}
          title="Preview & Verify"
          active={step === 'preview'}
          completed={step === 'mapping' || step === 'confirm'}
        />
        <ChevronRight className="h-5 w-5 text-muted-foreground" />
        <StepIndicator number={3} title="Confirm" active={step === 'confirm'} completed={false} />
      </div>

      {/* Upload Step */}
      {step === 'upload' && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed bg-card p-12 text-center shadow-card transition-all duration-200 ${
            dragActive
              ? 'border-primary bg-primary/5 shadow-card-hover'
              : 'border-border hover:border-primary/50'
          }`}
        >
          <div className={`transition-transform duration-200 ${dragActive ? 'scale-110' : ''}`}>
            <Upload
              className={`mx-auto h-12 w-12 ${dragActive ? 'text-primary' : 'text-muted-foreground'}`}
            />
          </div>
          <h3 className="mt-4 text-lg font-semibold text-foreground">
            Drop your files here, or click to browse
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Supports CSV, Excel (.xlsx), and PDF files. You can upload multiple files at once.
          </p>
          <input
            type="file"
            id="file-upload"
            accept=".csv,.xlsx,.xls,.pdf"
            multiple
            onChange={handleChange}
            className="hidden"
          />
          <label
            htmlFor="file-upload"
            className="mt-6 inline-block cursor-pointer rounded-lg bg-primary px-6 py-3 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-all duration-200 active:scale-95 shadow-card"
          >
            Choose Files
          </label>

          {uploadMutation.isPending && (
            <p className="mt-4 text-sm text-primary font-medium animate-pulse">
              Uploading and processing files...
            </p>
          )}
        </div>
      )}

      {/* Preview Step */}
      {step === 'preview' && sessions.length > 0 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              Processed {sessions.length} File{sessions.length !== 1 ? 's' : ''}
            </h2>
            <div className="flex gap-3">
              <button
                onClick={handleCancel}
                className="rounded-lg border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-accent/50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => handleConfirm()} // Direct confirm for now, or move to confirm step
                disabled={
                  confirmMutation.isPending || sessions.some((s) => s.status === 'uploading')
                }
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
              >
                {confirmMutation.isPending ? 'Importing...' : 'Import All'}
              </button>
            </div>
          </div>

          <div className="grid gap-4">
            {sessions.map((session) => (
              <FileSessionCard
                key={session.id}
                session={session}
                onRemove={() => removeSession(session.id)}
                onCreateAccount={handleCreateAccount}
              />
            ))}
          </div>
        </div>
      )}

      {/* Import History */}
      <div className="rounded-lg bg-card border border-border p-6 shadow">
        <h2 className="mb-4 text-lg font-semibold text-foreground">Recent Imports</h2>
        <ImportHistory />
      </div>

      {/* Account Creation Modal */}
      <AccountModal
        account={newAccountData}
        isOpen={isAccountModalOpen}
        onClose={() => {
          setIsAccountModalOpen(false);
          setNewAccountData(null);
        }}
      />
    </div>
  );
}

function FileSessionCard({
  session,
  onRemove,
  onCreateAccount,
}: {
  session: FileSession;
  onRemove: () => void;
  onCreateAccount?: (suggestedAccount: any) => void;
}) {
  const isParsed = session.status === 'parsed';
  const isError = session.status === 'error';
  const isUploading = session.status === 'uploading';
  const isConfirmed = session.status === 'confirmed';

  const data = session.preview?.data;
  const suggestedAccount = data?.suggestedAccount;

  return (
    <div
      className={`rounded-lg border bg-card p-4 shadow-card transition-all ${
        isError
          ? 'border-destructive/50 bg-destructive/5'
          : isConfirmed
            ? 'border-success/50 bg-success/5'
            : 'border-border'
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div
            className={`rounded-full p-2 ${
              isError
                ? 'bg-destructive/10 text-destructive'
                : isConfirmed
                  ? 'bg-success/10 text-success'
                  : 'bg-primary/10 text-primary'
            }`}
          >
            <FileText className="h-6 w-6" />
          </div>

          <div>
            <h3 className="font-medium text-foreground">{session.file.name}</h3>
            <p className="text-sm text-muted-foreground">
              {(session.file.size / 1024).toFixed(1)} KB • {session.file.type || 'Unknown Type'}
            </p>

            {isUploading && (
              <div className="mt-2 flex items-center gap-2 text-sm text-primary">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Processing... {session.progress}%
              </div>
            )}

            {isError && (
              <div className="mt-2 flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />
                {session.error}
              </div>
            )}

            {isParsed && (
              <div className="mt-3 space-y-2">
                <div className="flex items-center gap-3 text-sm">
                  <span className="flex items-center gap-1 text-success font-medium">
                    <CheckCircle className="h-4 w-4" />
                    {data.transactionCount} transactions found
                  </span>
                  {data.method && data.method !== 'basic' && (
                    <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
                      <Sparkles className="mr-1 h-3 w-3" />
                      {data.method === 'ai' ? 'AI Parsed' : 'AI Enhanced'}
                    </span>
                  )}
                </div>

                {/* Account Suggestion */}
                {suggestedAccount && (
                  <div className="flex items-center gap-2 rounded-md bg-primary/5 p-2 text-sm text-primary border border-primary/20">
                    <Building2 className="h-4 w-4 flex-shrink-0" />
                    {suggestedAccount.isNew ? (
                      <div className="flex items-center justify-between flex-1 gap-2">
                        <span>
                          New account detected: <strong>{suggestedAccount.bankName}</strong> (
                          {suggestedAccount.accountNumber})
                        </span>
                        <button
                          onClick={() => onCreateAccount?.(suggestedAccount)}
                          className="inline-flex items-center gap-1 rounded-md bg-primary px-3 py-1 text-xs font-medium text-primary-foreground hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 transition-colors whitespace-nowrap"
                          title="Create this account"
                        >
                          <Plus className="h-3 w-3" />
                          Create Account
                        </button>
                      </div>
                    ) : (
                      <span>
                        Matched account: <strong>{suggestedAccount.name}</strong> (
                        {suggestedAccount.accountNumber})
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <button
          onClick={onRemove}
          className="text-muted-foreground hover:text-foreground transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

function StepIndicator({
  number,
  title,
  active,
  completed,
}: {
  number: number;
  title: string;
  active: boolean;
  completed: boolean;
}) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex h-10 w-10 items-center justify-center rounded-full ${
          completed
            ? 'bg-success text-success-foreground'
            : active
              ? 'bg-primary text-primary-foreground'
              : 'bg-muted text-muted-foreground'
        }`}
      >
        {completed ? <CheckCircle className="h-5 w-5" /> : number}
      </div>
      <span className={`font-medium ${active ? 'text-foreground' : 'text-muted-foreground'}`}>
        {title}
      </span>
    </div>
  );
}

function ImportHistory() {
  const { data: history } = useQuery({
    queryKey: ['import-history'],
    queryFn: importApi.getHistory,
  });

  return (
    <div className="space-y-3">
      {history?.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">No import history yet</p>
      ) : (
        history?.map((item: any) => (
          <div
            key={item.id}
            className="flex items-center justify-between border-b border-border pb-3"
          >
            <div className="flex items-center gap-3">
              <FileText className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-foreground">{item.fileName}</p>
                <p className="text-sm text-muted-foreground">
                  {item.transactionCount} transactions •{' '}
                  {new Date(item.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                item.status === 'completed'
                  ? 'bg-success/10 text-success'
                  : item.status === 'failed'
                    ? 'bg-destructive/10 text-destructive'
                    : 'bg-warning/10 text-warning'
              }`}
            >
              {item.status}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
