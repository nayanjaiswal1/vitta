import { useState } from 'react';
import { Check, Copy, Download, Loader2, Upload } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { downloadFile } from '@/utils/download.utils';
import { ChangeHistoryList } from '@/features/change-history/ChangeHistoryList';
import { CHANGE_SOURCE, statementSyncApi } from '../api';

const ACCEPT = '.json,.xlsx,.xls,.csv';

interface PrepareStepProps {
  onFile: (file: File) => void;
  isParsing: boolean;
}

export function PrepareStep({ onFile, isParsing }: PrepareStepProps) {
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [pasted, setPasted] = useState('');

  // Prefetched so the copy runs inside the click itself — Safari rejects clipboard writes
  // that happen after an await.
  const {
    data: kit,
    isError: kitFailed,
    refetch: refetchKit,
  } = useQuery({
    queryKey: ['statement-sync', 'kit'],
    queryFn: statementSyncApi.getKit,
  });

  const copyPrompt = async () => {
    if (!kit) return;
    try {
      await navigator.clipboard.writeText(kit.prompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Your browser blocked clipboard access');
    }
  };

  const download = async (kind: 'json' | 'xlsx') => {
    try {
      const content =
        kind === 'json'
          ? JSON.stringify(kit?.jsonTemplate, null, 2)
          : await statementSyncApi.downloadExcelTemplate();
      downloadFile(content, `statement-template.${kind}`, 'application/json');
    } catch {
      toast.error('Could not download the template');
    }
  };

  const pick = (files: FileList | null) => {
    if (files?.[0]) onFile(files[0]);
  };

  // ponytail: pasted text goes through the same upload path as a file; the server tolerates
  // AI-wrapped JSON, so anything with a brace is JSON and the rest is treated as CSV.
  const submitPasted = () => {
    const text = pasted.trim();
    if (!text) return;
    const ext = /[{[]/.test(text) ? 'json' : 'csv';
    onFile(
      new File([text], `pasted.${ext}`, { type: ext === 'json' ? 'application/json' : 'text/csv' }),
    );
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <label
        className={`flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center transition-colors focus-within:ring-2 focus-within:ring-ring ${
          isDragging ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/40'
        } ${isParsing ? 'pointer-events-none opacity-70' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          pick(e.dataTransfer.files);
        }}
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
          {isParsing ? (
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          ) : (
            <Upload className="h-5 w-5" />
          )}
        </span>
        {isParsing ? (
          <span className="text-sm font-medium text-foreground">
            Comparing with your transactions…
          </span>
        ) : (
          <>
            <span className="text-sm font-medium text-foreground">
              Drop a statement file, or <span className="text-primary">browse</span>
            </span>
            <span className="text-xs text-muted-foreground">
              JSON, Excel or CSV · one file can cover several accounts
            </span>
          </>
        )}
        <input
          type="file"
          accept={ACCEPT}
          className="sr-only"
          disabled={isParsing}
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = '';
          }}
        />
      </label>

      <div className="space-y-2">
        <Textarea
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder="…or paste the AI's JSON reply (or CSV rows) here"
          rows={5}
          disabled={isParsing}
          className="font-mono text-xs"
        />
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            onClick={submitPasted}
            disabled={isParsing || !pasted.trim()}
          >
            Compare pasted content
          </Button>
        </div>
      </div>

      <div className="space-y-3 border-t border-border pt-5">
        <p className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">
            Have PDFs, invoices, receipts or screenshots?
          </span>{' '}
          Paste the prompt into ChatGPT, Claude or Gemini with them attached, then upload or paste
          the JSON it gives back. Accounts you don’t have yet can be created during review. To fill
          one in by hand, start from a template.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={copyPrompt} disabled={!kit}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy AI prompt'}
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!kit}
            onClick={() => download('json')}
          >
            <Download className="h-4 w-4" />
            JSON template
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => download('xlsx')}>
            <Download className="h-4 w-4" />
            Excel template
          </Button>
        </div>
        {kitFailed && (
          <p className="text-sm text-destructive">
            Couldn’t load the prompt.{' '}
            <button type="button" className="underline" onClick={() => refetchKit()}>
              Try again
            </button>
          </p>
        )}
      </div>

      <div className="border-t border-border pt-5">
        <ChangeHistoryList source={CHANGE_SOURCE} title="Past uploads" />
      </div>
    </div>
  );
}
