import { ReactNode, useState } from 'react';
import { Check, Copy, Download, Loader2, Upload } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { downloadFile } from '@/utils/download.utils';
import { statementSyncApi } from '../api';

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
    <div className="space-y-5">
      <Card className="p-4 sm:p-6">
        <StepHeading n={1} title="Get your statement into the app's format">
          Paste the prompt into ChatGPT, Claude or Gemini with your PDFs, invoices, receipts or
          screenshots attached. It answers with JSON you can drop in below. Accounts you don’t have
          yet can be created during review.
        </StepHeading>
        <div className="mt-4 flex flex-wrap gap-2 sm:pl-11">
          <Button type="button" onClick={copyPrompt} disabled={!kit}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy AI prompt'}
          </Button>
          <Button type="button" variant="outline" disabled={!kit} onClick={() => download('json')}>
            <Download className="h-4 w-4" />
            JSON template
          </Button>
          <Button type="button" variant="outline" onClick={() => download('xlsx')}>
            <Download className="h-4 w-4" />
            Excel template
          </Button>
        </div>
        {kitFailed && (
          <p className="mt-3 text-sm text-destructive sm:pl-11">
            Couldn’t load the prompt.{' '}
            <button type="button" className="underline" onClick={() => refetchKit()}>
              Try again
            </button>
          </p>
        )}
      </Card>

      <Card className="p-4 sm:p-6">
        <StepHeading n={2} title="Upload the file or paste the reply">
          We compare it with your transactions and show what matches, differs, or is missing.
        </StepHeading>
        <div className="mt-4 grid gap-4 sm:pl-11 xl:grid-cols-2">
          <label
            className={`flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-200 focus-within:ring-2 focus-within:ring-ring ${
              isDragging
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50 hover:bg-muted/40'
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
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              {isParsing ? (
                <Loader2 className="h-5 w-5 animate-spin" />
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
                  Drop a statement file, or <span className="text-primary underline">browse</span>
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

          <div className="flex flex-col gap-2">
            <label htmlFor="statement-paste" className="text-sm font-medium text-foreground">
              Or paste the AI’s JSON reply (or CSV rows)
            </label>
            <Textarea
              id="statement-paste"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              placeholder='{ "accounts": [ … ] }'
              disabled={isParsing}
              className="min-h-[160px] flex-1 font-mono text-xs"
            />
            <Button
              type="button"
              variant="outline"
              className="self-end"
              onClick={submitPasted}
              disabled={isParsing || !pasted.trim()}
            >
              Compare pasted content
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}

function StepHeading({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">
        {n}
      </span>
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}
