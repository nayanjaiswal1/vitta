import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, KeyRound, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DocumentUpload, errorMessage, statementSyncApi } from '../api';

export const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.json,.xlsx,.xls,.csv';
export const UPLOADS_KEY = ['statement-sync', 'uploads'];
/** Files read at the same time; each is an AI call. */
const PARALLEL_READS = 2;

type TaskStatus = 'queued' | 'reading' | DocumentUpload['status'];

export interface Task {
  key: string;
  file: File;
  status: TaskStatus;
  error?: string | null;
  upload?: DocumentUpload;
}

export const lineCount = (u: DocumentUpload) =>
  u.statements.reduce((n, s) => n + s.transactions.length, 0);
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

/**
 * Reads files with AI, two at a time, trying `passwords` on locked PDFs (after any saved on the
 * user's accounts). Each read lands in the upload history.
 */
export function useUploadTasks(passwords: string[], onDone?: (upload: DocumentUpload) => void) {
  const queryClient = useQueryClient();
  const [tasks, setTasks] = useState<Task[]>([]);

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
      if (upload.status === 'done') onDone?.(upload);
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

  return { tasks, read, addFiles };
}

/** One row per file being read: status, "read again", and a password box for a locked PDF. */
export function TaskList({
  tasks,
  onRead,
}: {
  tasks: Task[];
  onRead: (task: Task, extra?: string[], reread?: boolean) => void;
}) {
  const [taskPasswords, setTaskPasswords] = useState<Record<string, string>>({});
  if (!tasks.length) return null;
  return (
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
                onClick={() => onRead(task, [], true)}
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
                onRead(task, [taskPasswords[task.key] ?? '']);
              }}
            >
              <Input
                type="password"
                autoComplete="off"
                aria-label={`Password for ${task.file.name}`}
                placeholder="This file's password"
                value={taskPasswords[task.key] ?? ''}
                onChange={(e) => setTaskPasswords((p) => ({ ...p, [task.key]: e.target.value }))}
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
