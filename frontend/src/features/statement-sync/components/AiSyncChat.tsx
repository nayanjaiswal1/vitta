import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUp,
  ExternalLink,
  FileText,
  KeyRound,
  Maximize2,
  Minimize2,
  Paperclip,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { categoriesApi } from '@services/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/authStore';
import { extractArrayData } from '@/utils/response';
import { AiBulkEditPanel } from '@/features/transactions/components/AiBulkEditPanel';
import { DocumentUpload, statementSyncApi } from '../api';
import { combineUploads, toStatementFile } from '../combine';
import { StatementReview } from './StatementReview';
import { ACCEPT, lineCount, plural, TaskList, UPLOADS_KEY, useUploadTasks } from './UploadTasks';

/**
 * Saved per user in this browser. A file is kept as its upload id (the server keeps each read in
 * the upload history), never the file itself; passwords are never saved. `files`, `passwords`
 * and `live` exist only in the session that set them: a restored message shows its result and
 * offers to run again, instead of calling the AI on every page load.
 */
type Message = { id: string; live?: boolean } & (
  | { kind: 'files'; names: string[]; uploadIds?: string[]; files?: File[]; passwords?: string[] }
  | { kind: 'review'; uploadIds: string[] }
  | { kind: 'edit'; text: string; applied?: boolean }
);

const STORAGE_PREFIX = 'ai-sync-chat:';
/** ponytail: last 50 messages, per browser; move to a server table if it should follow the user. */
const MAX_SAVED = 50;

function loadMessages(key: string): Message[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]');
  } catch {
    return [];
  }
}

function saveMessages(key: string, messages: Message[]) {
  try {
    const kept = messages
      .slice(-MAX_SAVED)
      .map(({ live: _live, ...m }) =>
        m.kind === 'files' ? { ...m, files: undefined, passwords: undefined } : m,
      );
    localStorage.setItem(key, JSON.stringify(kept));
  } catch {
    // Storage full or blocked: the chat still works for this session.
  }
}

// ponytail: text that opens with a brace is a pasted AI/statement JSON reply, like "Add pasted reply".
const isPastedJson = (text: string) => /^\s*[{[]/.test(text);

/** The uploads behind saved ids, from the server's upload history, in the ids' order. */
function useUploads(ids: string[] = []) {
  const { data: history = [] } = useQuery({
    queryKey: UPLOADS_KEY,
    queryFn: statementSyncApi.listUploads,
    enabled: ids.length > 0,
  });
  return useMemo(() => {
    const byId = new Map(history.map((u) => [u.id, u]));
    return ids.flatMap((id) => {
      const upload = byId.get(id);
      return upload?.status === 'done' ? [upload] : [];
    });
  }, [history, ids]);
}

function Bubble({ mine, children }: { mine?: boolean; children: ReactNode }) {
  return (
    <div className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'min-w-0 rounded-2xl px-4 py-3 text-sm',
          mine
            ? 'max-w-[85%] rounded-br-sm bg-primary text-primary-foreground'
            : 'w-full rounded-bl-sm border border-border bg-card',
        )}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Reads one message's files (sent this session), or shows what a saved message read; then
 * offers to compare them (combined) with the app.
 */
function FileBatch({
  message,
  onRead,
  onReview,
}: {
  message: Extract<Message, { kind: 'files' }>;
  onRead: (uploadIds: string[]) => void;
  onReview: (uploadIds: string[]) => void;
}) {
  const { tasks, read, addFiles } = useUploadTasks(message.passwords ?? []);
  const started = useRef(false);
  useEffect(() => {
    if (started.current || !message.files) return;
    started.current = true;
    addFiles(message.files);
  }, [addFiles, message.files]);

  const readNow = tasks.flatMap((t) => (t.status === 'done' && t.upload ? [t.upload] : []));
  const reading = tasks.some((t) => t.status === 'queued' || t.status === 'reading');
  const saved = useUploads(message.uploadIds);
  const uploads: DocumentUpload[] = tasks.length ? readNow : saved;
  const lines = uploads.reduce((n, u) => n + lineCount(u), 0);

  // Remember what was read (also after an unlock or a re-read), so the chat can show it later.
  const readIds = readNow.map((u) => u.id).join(',');
  useEffect(() => {
    if (tasks.length && !reading) onRead(readIds ? readIds.split(',') : []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reading, readIds]);

  return (
    <div className="space-y-3">
      <TaskList tasks={tasks} onRead={read} />
      {!tasks.length && !uploads.length && (
        <p className="text-muted-foreground">
          {message.uploadIds
            ? 'These files are no longer in your upload history.'
            : 'Reading was interrupted. Attach the files again.'}
        </p>
      )}
      {!reading && uploads.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-muted-foreground">
            {plural(lines, 'line')} from {plural(uploads.length, 'file')}
          </span>
          <Button size="sm" onClick={() => onReview(uploads.map((u) => u.id))}>
            <ArrowRight className="h-4 w-4" />
            Compare with my transactions
          </Button>
        </div>
      )}
    </div>
  );
}

/** The compare → review → apply flow for saved uploads, combined into one statement file. */
function ReviewMessage({
  message,
  onOpen,
  onClose,
}: {
  message: Extract<Message, { kind: 'review' }>;
  onOpen: () => void;
  onClose: () => void;
}) {
  const uploads = useUploads(message.uploadIds);
  const file = useMemo(() => {
    if (!uploads.length) return null;
    const { rows, accounts } = combineUploads(uploads);
    const label = uploads.length === 1 ? uploads[0].fileName : plural(uploads.length, 'file');
    return new File([JSON.stringify(toStatementFile(rows, accounts))], `${label}.json`, {
      type: 'application/json',
    });
  }, [uploads]);

  if (!file) return <p className="text-muted-foreground">Loading the files…</p>;
  if (!message.live) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-muted-foreground">Review of {file.name.replace(/\.json$/, '')}</span>
        <Button size="sm" variant="outline" onClick={onOpen}>
          <RotateCcw className="h-4 w-4" />
          Compare again
        </Button>
      </div>
    );
  }
  return <StatementReview file={file} onBack={onClose} />;
}

/**
 * Floating AI sync & edit as a chat: attach statements/invoices/receipts (passwords for locked
 * PDFs), or type what to change in your transactions. Reverting lives on the full page.
 */
export default function AiSyncChat() {
  const navigate = useNavigate();
  const userId = useAuthStore((state) => state.user?.id);
  const storageKey = `${STORAGE_PREFIX}${userId ?? 'anonymous'}`;
  const [open, setOpen] = useState(false);
  // Opened once → stays mounted while hidden, so reads and reviews carry on when it's closed.
  const [mounted, setMounted] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => loadMessages(storageKey));
  const [text, setText] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [passwords, setPasswords] = useState<string[]>([]);
  const [passwordDraft, setPasswordDraft] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // A chat-sized window; the account review needs room, so it widens for one (or on demand).
  const [wide, setWide] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Another user signed in on this browser: show their chat, not the last one's.
  const loadedKey = useRef(storageKey);
  useEffect(() => {
    if (loadedKey.current === storageKey) return;
    loadedKey.current = storageKey;
    setMessages(loadMessages(storageKey));
  }, [storageKey]);
  useEffect(() => {
    if (loadedKey.current === storageKey) saveMessages(storageKey, messages);
  }, [storageKey, messages]);

  const { data: categoryData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
    enabled: mounted,
  });
  const categories = extractArrayData(categoryData as any) as { id: string; name: string }[];

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: 'end' });
  }, [open, messages.length]);

  const push = (message: Message) => setMessages((prev) => [...prev, message]);
  const update = (id: string, patch: Partial<Message>) =>
    setMessages((prev) => prev.map((m) => (m.id === id ? ({ ...m, ...patch } as Message) : m)));

  const send = () => {
    const value = text.trim();
    const attached =
      value && isPastedJson(value)
        ? [
            ...files,
            new File([value], `Pasted ${new Date().toLocaleString()}.json`, {
              type: 'application/json',
            }),
          ]
        : files;
    const id = crypto.randomUUID();
    if (attached.length) {
      push({
        id,
        live: true,
        kind: 'files',
        names: attached.map((f) => f.name),
        files: attached,
        passwords,
      });
    } else if (value) {
      push({ id, live: true, kind: 'edit', text: value });
    } else return;
    setText('');
    setFiles([]);
  };

  const attach = (list: FileList | null) => setFiles((prev) => [...prev, ...(list ?? [])]);

  const addPassword = () => {
    const value = passwordDraft?.trim();
    if (value && !passwords.includes(value)) setPasswords([...passwords, value]);
    setPasswordDraft(null);
  };

  return (
    <>
      {!open && (
        <Button
          onClick={() => {
            setMounted(true);
            setOpen(true);
          }}
          size="icon"
          className="fixed bottom-6 right-6 z-50 h-14 w-14 rounded-full shadow-lg transition-transform hover:scale-110"
          aria-label="Open AI sync & edit"
        >
          <Sparkles className="h-6 w-6" />
        </Button>
      )}
      {mounted && (
        <section
          role="dialog"
          aria-label="AI sync & edit"
          className={cn(
            'fixed inset-0 z-50 flex flex-col overflow-hidden bg-background shadow-2xl sm:inset-auto sm:bottom-6 sm:right-6 sm:rounded-2xl sm:border sm:border-border',
            !open && 'hidden',
            wide
              ? 'sm:h-[calc(100vh-3rem)] sm:w-[min(960px,calc(100vw-3rem))]'
              : 'sm:h-[min(640px,calc(100vh-3rem))] sm:w-[420px]',
          )}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => e.currentTarget === e.target && setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            attach(e.dataTransfer.files);
          }}
        >
          <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
              AI sync &amp; edit
            </h2>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open full page"
                title="Open full page"
                onClick={() => {
                  setOpen(false);
                  navigate('/transactions/ai-sync?mode=files');
                }}
              >
                <ExternalLink className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Clear chat"
                title="Clear chat (your data and past changes stay)"
                disabled={!messages.length}
                onClick={() => setMessages([])}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="hidden sm:inline-flex"
                onClick={() => setWide(!wide)}
                aria-label={wide ? 'Make smaller' : 'Make larger'}
              >
                {wide ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <div className="flex-1 space-y-4 overflow-y-auto p-4">
            <Bubble>
              Attach bank/card statements, invoices or receipts (many at once) and I'll compare them
              with your transactions. Or tell me what to change, e.g. "categorise last month's
              Swiggy orders as Food". Nothing changes until you apply.
            </Bubble>
            {messages.map((m) => (
              <div key={m.id} className="space-y-3">
                {m.kind === 'files' && (
                  <>
                    <Bubble mine>
                      {m.names.map((name, i) => (
                        <span key={`${name}-${i}`} className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{name}</span>
                        </span>
                      ))}
                    </Bubble>
                    <Bubble>
                      <FileBatch
                        message={m}
                        onRead={(uploadIds) => update(m.id, { uploadIds })}
                        onReview={(uploadIds) => {
                          push({ id: crypto.randomUUID(), live: true, kind: 'review', uploadIds });
                          setWide(true);
                        }}
                      />
                    </Bubble>
                  </>
                )}
                {m.kind === 'review' && (
                  <Bubble>
                    <ReviewMessage
                      message={m}
                      onOpen={() => {
                        update(m.id, { live: true });
                        setWide(true);
                      }}
                      onClose={() => update(m.id, { live: false })}
                    />
                  </Bubble>
                )}
                {m.kind === 'edit' && (
                  <>
                    <Bubble mine>{m.text}</Bubble>
                    <Bubble>
                      {m.applied ? (
                        'Done. You can undo it from Past changes on the full page.'
                      ) : m.live ? (
                        <AiBulkEditPanel
                          chat
                          autoRun
                          searchFirst
                          transactions={[]}
                          categories={categories}
                          initialInstruction={m.text}
                          onApplied={() => update(m.id, { applied: true })}
                        />
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-muted-foreground">Not applied.</span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => update(m.id, { live: true })}
                          >
                            <RotateCcw className="h-4 w-4" />
                            Run again
                          </Button>
                        </div>
                      )}
                    </Bubble>
                  </>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <footer
            className={cn(
              'space-y-2 border-t border-border p-3',
              dragging && 'bg-primary/5 ring-2 ring-inset ring-primary',
            )}
          >
            {(files.length > 0 || passwords.length > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {files.map((f, i) => (
                  <Badge key={`${f.name}-${i}`} variant="secondary" className="max-w-[16rem] gap-1">
                    <FileText className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${f.name}`}
                      onClick={() => setFiles(files.filter((_, j) => j !== i))}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
                {passwords.map((p, i) => (
                  <Badge key={p} variant="outline" className="gap-1">
                    <KeyRound className="h-3 w-3" aria-hidden="true" />
                    Password {i + 1}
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
            {passwordDraft !== null && (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  addPassword();
                }}
              >
                <Input
                  autoFocus
                  type="password"
                  autoComplete="off"
                  aria-label="Password for locked PDFs"
                  placeholder="PDF password, e.g. NAME1990 — tried on every locked file, never stored"
                  value={passwordDraft}
                  onChange={(e) => setPasswordDraft(e.target.value)}
                  className="h-9"
                />
                <Button type="submit" size="sm" variant="outline">
                  Add
                </Button>
              </form>
            )}
            <div className="flex items-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Attach files"
                title="Attach statements, invoices or receipts"
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Add a PDF password"
                title="Add a password for locked PDFs"
                onClick={() => setPasswordDraft(passwordDraft === null ? '' : null)}
              >
                <KeyRound className="h-4 w-4" />
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPT}
                className="sr-only"
                tabIndex={-1}
                onChange={(e) => {
                  attach(e.target.files);
                  e.target.value = '';
                }}
              />
              <Textarea
                rows={1}
                aria-label="Message"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send();
                  }
                }}
                placeholder={
                  files.length
                    ? 'Press Enter to read the files'
                    : 'Ask the AI to edit transactions, or attach files…'
                }
                className="max-h-40 min-h-[40px] flex-1 resize-none"
              />
              <Button
                type="button"
                size="icon"
                aria-label="Send"
                disabled={!text.trim() && !files.length}
                onClick={send}
              >
                <ArrowUp className="h-4 w-4" />
              </Button>
            </div>
          </footer>
        </section>
      )}
    </>
  );
}
