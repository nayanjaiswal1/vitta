import { useRef, useState } from 'react';
import { Check, Copy, FileJson, FileSpreadsheet, Loader2, UploadCloud } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { statementSyncApi } from '../api';

const ACCEPT = '.json,.xlsx,.xls,.csv';

interface PrepareStepProps {
  onFile: (file: File) => void;
  isParsing: boolean;
}

export function PrepareStep({ onFile, isParsing }: PrepareStepProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Prefetched so the copy runs inside the click itself — Safari rejects clipboard writes
  // that happen after an await.
  const { data: kit } = useQuery({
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
      toast.error('Could not copy the prompt');
    }
  };

  const download = async (kind: 'json' | 'xlsx') => {
    try {
      const blob =
        kind === 'json'
          ? new Blob([JSON.stringify(kit?.jsonTemplate, null, 2)], { type: 'application/json' })
          : await statementSyncApi.downloadExcelTemplate();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `statement-template.${kind}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      toast.error('Could not download the template');
    }
  };

  const pick = (files: FileList | null) => {
    if (files?.[0]) onFile(files[0]);
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <section className="rounded-xl border border-border p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground">1. Convert your statement</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Paste the prompt into ChatGPT, Claude or Gemini together with your statement PDFs. It
            already knows your account names, so the result is ready to upload — one file can hold
            several accounts.
          </p>
        </div>
        <Button type="button" onClick={copyPrompt} disabled={!kit} className="w-full">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Prompt copied' : 'Copy AI prompt'}
        </Button>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={!kit}
            onClick={() => download('json')}
          >
            <FileJson className="h-4 w-4" />
            JSON template
          </Button>
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            onClick={() => download('xlsx')}
          >
            <FileSpreadsheet className="h-4 w-4" />
            Excel template
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          Filling it in by hand? Use a template — in Excel, repeat the account columns on every row.
        </p>
      </section>

      <section
        className={`rounded-xl border-2 border-dashed p-5 flex flex-col items-center justify-center text-center gap-3 transition-colors ${
          isDragging ? 'border-primary bg-primary/5' : 'border-border'
        }`}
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
        <h3 className="text-sm font-semibold text-foreground">2. Upload the file</h3>
        {isParsing ? (
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        ) : (
          <UploadCloud className="h-8 w-8 text-muted-foreground" />
        )}
        <p className="text-sm text-muted-foreground">
          {isParsing
            ? 'Matching against your transactions…'
            : 'Drop a .json, .xlsx or .csv file here'}
        </p>
        <Button
          type="button"
          variant="secondary"
          disabled={isParsing}
          onClick={() => inputRef.current?.click()}
        >
          Choose file
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPT}
          className="hidden"
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = '';
          }}
        />
      </section>
    </div>
  );
}
