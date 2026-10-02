import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  FileText,
  KeyRound,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  X,
} from 'lucide-react';
import { accountsApi, aiApi } from '@services/api';
import { extractArrayData } from '@/utils/response';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { downloadFile } from '@/utils/download.utils';
import { DocumentUpload, errorMessage, statementSyncApi } from '../api';
import { CombinedGrid } from './CombinedGrid';
import {
  AccountHints,
  buildCleanupPrompt,
  combineUploads,
  CombinedRow,
  parseCleanupReply,
  toStatementFile,
  UNASSIGNED,
} from '../combine';

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.json,.xlsx,.xls,.csv';
const UPLOADS_KEY = ['statement-sync', 'uploads'];
/** Files read at the same time; each is an AI call. */
const PARALLEL_READS = 2;

type TaskStatus = 'queued' | 'reading' | DocumentUpload['status'];

interface Task {
  key: string;
  file: File;
  status: TaskStatus;
  error?: string | null;
  upload?: DocumentUpload;
}

const lineCount = (u: DocumentUpload) =>
  u.statements.reduce((n, s) => n + s.transactions.length, 0);
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

interface UploadFilesPanelProps {
  /** Hands the combined data, as a statement file, to the compare → review → apply flow. */
  onReview: (file: File) => void;
  isComparing: boolean;
  /** Told when the combined grid shows or hides, so the page can give it the full width. */
  onWideChange?: (wide: boolean) => void;
}

/**
 * "Upload files": read many statements, invoices and receipts at once (locked PDFs opened with
 * the passwords given here), keep each file in the upload history, combine the chosen ones
 * into one editable list (duplicates merged, invoices folded into their payment), optionally
 * let the AI clean it up, then compare with the app like any statement.
 */
export function UploadFilesPanel({ onReview, isComparing, onWideChange }: UploadFilesPanelProps) {
  const queryClient = useQueryClient();
  const [passwords, setPasswords] = useState<string[]>([]);
  const [passwordDraft, setPasswordDraft] = useState('');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskPasswords, setTaskPasswords] = useState<Record<string, string>>({});
  const [selectedUploads, setSelectedUploads] = useState<Set<string>>(new Set());
  const [isDragging, setIsDragging] = useState(false);

  const [rows, setRows] = useState<CombinedRow[] | null>(null);
  const [accounts, setAccounts] = useState<Record<string, AccountHints>>({});
  const [summary, setSummary] = useState<{ merged: number; folded: number } | null>(null);
  const [previousRows, setPreviousRows] = useState<CombinedRow[] | null>(null);
  const [aiChanges, setAiChanges] = useState<string[]>([]);
  /** Bumped whenever `rows` is replaced from outside the grid, so the grid reloads. */
  const [gridVersion, setGridVersion] = useState(0);

  const hasRows = rows !== null;
  useEffect(() => onWideChange?.(hasRows), [hasRows, onWideChange]);

  const { data: appAccountData } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });
  const { data: history = [], isLoading: historyLoading } = useQuery({
    queryKey: UPLOADS_KEY,
    queryFn: statementSyncApi.listUploads,
  });
  const { data: kit } = useQuery({
    queryKey: ['statement-sync', 'kit'],
    queryFn: statementSyncApi.getKit,
  });

  const updateTask = (key: string, patch: Partial<Task>) =>
    setTasks((prev) => prev.map((t) => (t.key === key ? { ...t, ...patch } : t)));

  const read = async (task: Task, extra: string[] = [], reread = false) => {
    updateTask(task.key, { status: 'reading', error: null });
    try {
      const upload = await statementSyncApi.extractUpload(
        task.file,
        [...extra, ...passwords],
        reread,
      );
      updateTask(task.key, { status: upload.status, error: upload.error, upload });
      if (upload.status === 'done') setSelectedUploads((s) => new Set(s).add(upload.id));
    } catch (error) {
      updateTask(task.key, { status: 'failed', error: errorMessage(error, 'Upload failed') });
    }
    queryClient.invalidateQueries({ queryKey: UPLOADS_KEY });
  };

  const addFiles = async (list: FileList | File[] | null) => {
    const added = [...(list ?? [])].map((file): Task => ({
      key: crypto.randomUUID(),
      file,
      status: 'queued',
    }));
    if (!added.length) return;
    setTasks((prev) => [...added, ...prev]);
    const queue = [...added];
    await Promise.all(
      Array.from({ length: PARALLEL_READS }, async () => {
        for (let task = queue.shift(); task; task = queue.shift()) await read(task);
      }),
    );
  };

  const addPassword = () => {
    const value = passwordDraft.trim();
    if (value && !passwords.includes(value)) setPasswords([...passwords, value]);
    setPasswordDraft('');
  };

  const removeUpload = useMutation({
    mutationFn: statementSyncApi.removeUpload,
    onSuccess: (_, id) => {
      setSelectedUploads((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
      queryClient.invalidateQueries({ queryKey: UPLOADS_KEY });
    },
    onError: (error) => toast.error(errorMessage(error, 'Could not remove the file')),
  });

  const combine = () => {
    // Oldest first, so a later file's copy of a line merges into the earlier one.
    const chosen = history.filter((u) => selectedUploads.has(u.id)).reverse();
    const result = combineUploads(chosen);
    // One file has nothing to merge (lines of one file never merge): straight to the review.
    if (chosen.length === 1) {
      review(result.rows, result.accounts, chosen[0].fileName);
      return;
    }
    setRows(result.rows);
    setAccounts(result.accounts);
    setSummary({ merged: result.merged, folded: result.folded });
    setPreviousRows(null);
    setAiChanges([]);
    setGridVersion((v) => v + 1);
  };

  const cleanup = useMutation({
    mutationFn: async () => {
      const { reply } = (await aiApi.bulkEdit(
        buildCleanupPrompt(rows!, kit?.moneyRules ?? ''),
      )) as unknown as { reply: string };
      return parseCleanupReply(reply, rows!);
    },
    onSuccess: (result) => {
      setPreviousRows(rows);
      setRows(result.rows);
      setAiChanges(result.changes.length ? result.changes : ['The AI found nothing to clean up.']);
      setGridVersion((v) => v + 1);
    },
    onError: (error) =>
      toast.error(
        errorMessage(error, error instanceof Error ? error.message : 'AI clean up failed'),
      ),
  });

  const review = (
    list: CombinedRow[],
    hints: Record<string, AccountHints>,
    label = plural(selectedUploads.size, 'uploaded file'),
  ) =>
    onReview(
      new File([JSON.stringify(toStatementFile(list, hints))], `${label}.json`, {
        type: 'application/json',
      }),
    );

  const accountNames = useMemo(
    () => [...new Set([...Object.keys(accounts), ...(rows ?? []).map((r) => r.account)])].sort(),
    [accounts, rows],
  );
  // The Account dropdown: the app's accounts, then the ones the files name, then Unassigned.
  const accountOptions = useMemo(
    () => [
      ...new Set([
        ...extractArrayData(appAccountData as any).map((a: { name: string }) => a.name),
        ...accountNames,
        UNASSIGNED,
      ]),
    ],
    [appAccountData, accountNames],
  );
  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-4 sm:p-6">
        <div>
          <h2 className="text-base font-semibold text-foreground">Upload statements & invoices</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Bank and card statements (PDF), invoices, bills and receipts (PDF or photo), or the
            JSON/Excel template. Each file is read by AI; the same file twice is read only once.
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="pdf-password" className="flex items-center gap-1.5 text-sm font-medium">
            <KeyRound className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            Passwords for locked PDFs
          </label>
          <div className="flex gap-2">
            <Input
              id="pdf-password"
              type="password"
              autoComplete="off"
              value={passwordDraft}
              onChange={(e) => setPasswordDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addPassword())}
              placeholder="e.g. NAME1990 or your customer ID"
              className="max-w-xs"
            />
            <Button type="button" variant="outline" onClick={addPassword}>
              Add
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Tried on every locked PDF, after any password saved on your accounts. Kept only in this
            tab, never stored.
          </p>
          {passwords.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {passwords.map((p, i) => (
                <Badge key={p} variant="secondary" className="gap-1">
                  Password {i + 1} ({'•'.repeat(Math.min(p.length, 8))})
                  <button
                    type="button"
                    aria-label={`Remove password ${i + 1}`}
                    onClick={() => setPasswords(passwords.filter((x) => x !== p))}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        <label
          className={cn(
            'flex min-h-[140px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors focus-within:ring-2 focus-within:ring-ring',
            isDragging
              ? 'border-primary bg-primary/5'
              : 'border-border hover:border-primary/50 hover:bg-muted/40',
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            addFiles(e.dataTransfer.files);
          }}
        >
          <Upload className="h-5 w-5 text-primary" aria-hidden="true" />
          <span className="text-sm font-medium text-foreground">
            Drop files, or <span className="text-primary underline">browse</span>
          </span>
          <span className="text-xs text-muted-foreground">
            PDF, PNG/JPG, JSON, Excel or CSV · many at once · up to 10 MB each
          </span>
          <input
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>

        {tasks.length > 0 && (
          <ul className="divide-y divide-border rounded-lg border border-border">
            {tasks.map((task) => (
              <li key={task.key} className="space-y-2 px-3 py-2.5 text-sm">
                <div className="flex items-center gap-2">
                  <TaskIcon status={task.status} />
                  <span className="min-w-0 flex-1 truncate font-medium">{task.file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {task.status === 'queued' && 'Waiting'}
                    {task.status === 'reading' && 'Reading…'}
                    {task.status === 'done' &&
                      task.upload &&
                      `${plural(lineCount(task.upload), 'line')}${task.upload.cached ? ' · read before' : ''}`}
                    {task.status === 'needs_password' && 'Needs password'}
                    {task.status === 'failed' && 'Failed'}
                  </span>
                  {(task.status === 'done' || task.status === 'failed') && (
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      title="Read this file again with AI"
                      aria-label={`Read ${task.file.name} again`}
                      onClick={() => read(task, [], true)}
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                    </Button>
                  )}
                </div>
                {task.error && <p className="pl-6 text-xs text-destructive">{task.error}</p>}
                {task.status === 'needs_password' && (
                  <form
                    className="flex gap-2 pl-6"
                    onSubmit={(e) => {
                      e.preventDefault();
                      read(task, [taskPasswords[task.key] ?? '']);
                    }}
                  >
                    <Input
                      type="password"
                      autoComplete="off"
                      aria-label={`Password for ${task.file.name}`}
                      placeholder="This file's password"
                      value={taskPasswords[task.key] ?? ''}
                      onChange={(e) =>
                        setTaskPasswords((p) => ({ ...p, [task.key]: e.target.value }))
                      }
                      className="h-8 max-w-xs"
                    />
                    <Button type="submit" size="sm" disabled={!taskPasswords[task.key]}>
                      Unlock
                    </Button>
                  </form>
                )}
              </li>
            ))}
          </ul>
        )}
        <OwnAiSection onPaste={(file) => addFiles([file])} />
      </Card>

      <Card className="space-y-3 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-foreground">Upload history</h2>
            <p className="text-sm text-muted-foreground">
              Tick the files to combine — today's or ones you uploaded before.
            </p>
          </div>
          <Button type="button" disabled={!selectedUploads.size || isComparing} onClick={combine}>
            {selectedUploads.size === 1 ? (
              <ArrowRight className="h-4 w-4" />
            ) : (
              <Layers className="h-4 w-4" />
            )}
            {selectedUploads.size === 1
              ? 'Compare with my transactions'
              : `Combine ${selectedUploads.size ? plural(selectedUploads.size, 'file') : ''}`}
          </Button>
        </div>
        {historyLoading ? (
          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
        ) : history.length === 0 ? (
          <p className="text-sm text-muted-foreground">No files uploaded yet.</p>
        ) : (
          <ul className="max-h-80 divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {history.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                <Checkbox
                  aria-label={`Combine ${u.fileName}`}
                  disabled={u.status !== 'done'}
                  checked={selectedUploads.has(u.id)}
                  onCheckedChange={(on) =>
                    setSelectedUploads((s) => {
                      const next = new Set(s);
                      if (on) next.add(u.id);
                      else next.delete(u.id);
                      return next;
                    })
                  }
                />
                <FileText className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{u.fileName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {new Date(u.createdAt).toLocaleString()} ·{' '}
                    {u.status === 'done'
                      ? `${plural(lineCount(u), 'line')} · ${u.statements
                          .map((s) => s.account.name ?? 'Unassigned')
                          .join(', ')}`
                      : u.error}
                  </p>
                </div>
                {u.status !== 'done' && (
                  <Badge variant={u.status === 'failed' ? 'destructive' : 'warning'}>
                    {u.status === 'failed' ? 'Failed' : 'Locked'}
                  </Badge>
                )}
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-label={`Remove ${u.fileName} from history`}
                  disabled={removeUpload.isPending}
                  onClick={() => removeUpload.mutate(u.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {rows && (
        <Card className="space-y-4 p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">Combined data</h2>
              <p className="text-sm text-muted-foreground">
                {plural(rows.length, 'line')} in {plural(accountNames.length, 'account')}
                {summary?.merged ? ` · ${plural(summary.merged, 'duplicate')} merged` : ''}
                {summary?.folded
                  ? ` · ${plural(summary.folded, 'invoice')} joined to its payment`
                  : ''}
                . Click any cell to edit; "+" before an amount means money in. Use a row's handle to
                duplicate or delete it. Nothing is saved until you apply.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {previousRows && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setRows(previousRows);
                    setGridVersion((v) => v + 1);
                    setPreviousRows(null);
                    setAiChanges([]);
                  }}
                >
                  <Undo2 className="h-4 w-4" />
                  Undo clean up
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                disabled={!rows.length || cleanup.isPending}
                onClick={() => cleanup.mutate()}
                title="Ask the AI to merge duplicates, join invoices to payments and drop non-transactions"
              >
                {cleanup.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                AI clean up
              </Button>
              <Button
                type="button"
                disabled={!rows.length || isComparing}
                onClick={() => review(rows, accounts)}
              >
                {isComparing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                Compare with my transactions
              </Button>
            </div>
          </div>

          {aiChanges.length > 0 && (
            <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 text-sm">
              <p className="mb-1 font-medium">What the AI changed</p>
              <ul className="list-disc space-y-0.5 pl-5 text-muted-foreground">
                {aiChanges.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          <CombinedGrid
            rows={rows}
            version={gridVersion}
            onChange={setRows}
            accounts={accountOptions}
          />
        </Card>
      )}
    </div>
  );
}

function TaskIcon({ status }: { status: TaskStatus }) {
  if (status === 'done')
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />;
  if (status === 'failed')
    return <AlertCircle className="h-4 w-4 shrink-0 text-destructive" aria-hidden="true" />;
  if (status === 'needs_password')
    return <KeyRound className="h-4 w-4 shrink-0 text-warning" aria-hidden="true" />;
  return (
    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" aria-hidden="true" />
  );
}

/**
 * For people who'd rather use their own AI: copy the prompt (or a template), run it in
 * ChatGPT/Claude/Gemini, and paste the reply, which is then handled like an uploaded file.
 */
function OwnAiSection({ onPaste }: { onPaste: (file: File) => void }) {
  const [copied, setCopied] = useState(false);
  const [pasted, setPasted] = useState('');
  // Prefetched so the copy runs inside the click itself: Safari rejects clipboard writes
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

  // ponytail: anything with a brace is JSON (the server tolerates AI-wrapped JSON), else CSV.
  const submitPasted = () => {
    const text = pasted.trim();
    if (!text) return;
    const ext = /[{[]/.test(text) ? 'json' : 'csv';
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ');
    onPaste(
      new File([text], `Pasted ${stamp}.${ext}`, {
        type: ext === 'json' ? 'application/json' : 'text/csv',
      }),
    );
    setPasted('');
  };

  return (
    <details className="group rounded-lg border border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium">
        Use your own AI or a template
        <ChevronDown
          className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-3 border-t border-border p-3">
        <p className="text-sm text-muted-foreground">
          Paste the prompt into ChatGPT, Claude or Gemini with your documents attached, then paste
          its JSON reply below. Or fill in a template and upload it above.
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
        <label htmlFor="statement-paste" className="block text-sm font-medium">
          The AI's JSON reply (or CSV rows)
        </label>
        <Textarea
          id="statement-paste"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          placeholder='{ "statements": [ ... ] }'
          className="min-h-[120px] font-mono text-xs"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={submitPasted}
          disabled={!pasted.trim()}
        >
          Add pasted reply
        </Button>
      </div>
    </details>
  );
}
