import { forwardRef, useImperativeHandle, useRef, useState } from 'react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { StatementUpload } from '@/components/statements/StatementUpload';

export interface StatementUploadFlowHandle {
  open: () => void;
}

interface StatementUploadFlowProps {
  accountId: string;
  accountName?: string;
  onImported: () => void;
  onOpenChange?: (isOpen: boolean) => void;
}

/**
 * Owns the whole "pick a PDF -> review/process -> import" flow for an account's
 * statements. Picking a file IS the trigger (no separate "select file" screen) -
 * callers just call ref.open() to launch the native file dialog.
 */
export const StatementUploadFlow = forwardRef<StatementUploadFlowHandle, StatementUploadFlowProps>(
  ({ accountId, accountName = 'Account', onImported, onOpenChange }, ref) => {
    const [pendingFile, setPendingFile] = useState<File | null>(null);
    const [isOpen, setIsOpenState] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const setIsOpen = (open: boolean) => {
      setIsOpenState(open);
      onOpenChange?.(open);
    };

    useImperativeHandle(ref, () => ({
      open: () => fileInputRef.current?.click(),
    }));

    const handleFileChosen = (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      if (file.type !== 'application/pdf') {
        toast.error('Please select a PDF file');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Please select a file smaller than 10MB');
        return;
      }
      setPendingFile(file);
      setIsOpen(true);
    };

    const close = () => {
      setIsOpen(false);
      setPendingFile(null);
    };

    return (
      <>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          onChange={handleFileChosen}
          className="hidden"
        />
        {isOpen && (
          <div className="mb-6">
            <StatementUpload
              accountId={accountId}
              accountName={accountName}
              initialFile={pendingFile}
              onSuccess={() => {
                close();
                onImported();
              }}
            />
            <Button variant="link" onClick={close} className="mt-4 text-muted-foreground">
              ← Back to Statements
            </Button>
          </div>
        )}
      </>
    );
  },
);

StatementUploadFlow.displayName = 'StatementUploadFlow';
