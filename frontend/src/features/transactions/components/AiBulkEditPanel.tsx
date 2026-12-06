import { invalidateTransactionData } from '@config/queryClient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, ChevronDown, Copy, HelpCircle, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button, Checkbox, Input, Textarea } from '@/design-system';
import { accountsApi, aiApi, groupsApi, transactionsApi } from '@services/api';
import { useAuthStore } from '@/stores/authStore';
import { extractArrayData } from '@/utils/response';
import { statementSyncApi } from '@/features/statement-sync/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  AiBulkPlan,
  AiBulkSource,
  AiNewAccount,
  AiTheyPaid,
  buildAiBulkPrompt,
  currentValue,
  EditableField,
  FIELD_LABELS,
  parseAiBulkResponse,
} from '../ai-bulk-edit';
import { FIND_LIMIT, findInRange, findTransactions } from '../ai-find';

interface Category {
  id: string;
  name: string;
  type?: string;
  parentId?: string | null;
}

/** Review/failure key of a "they paid for me" entry (it has no transaction id). */
const theyPaidKey = (t: AiTheyPaid) => `theyPaid:${t.paidBy}|${t.name}|${t.amount}|${t.date}`;

/** One-line identity of a transaction for review rows: date, name, category, account, amount. */
function sourceSummary(s: AiBulkSource): string {
  return [
    String(s.date).slice(0, 10),
    s.description || s.name || s.merchantName,
    s.categoryName,
    s.toAccount ? `${s.account} → ${s.toAccount}` : s.account,
    s.amount,
  ]
    .filter((v) => v !== null && v !== undefined && v !== '')
    .join(' · ');
}

/** A split's type/amount once the same reply's update to it is applied. */
function afterUpdate(sp: AiBulkPlan['splits'][number], plan: AiBulkPlan) {
  const fields = plan.updates.find((u) => u.id === sp.source.id)?.fields;
  return {
    type: String(fields?.type ?? sp.source.type),
    amount: Number(fields?.amount ?? sp.source.amount),
  };
}

function splitLabel(sp: AiBulkPlan['splits'][number], plan: AiBulkPlan) {
  const { type, amount } = afterUpdate(sp, plan);
  if (type === 'settlement') return amount < 0 ? 'Settlement from' : 'Settlement to';
  return type === 'income' ? 'From' : 'Split with';
}

interface AiBulkEditPanelProps {
  /** The transactions to hand to the AI — the selection, or the filtered list. */
  transactions: any[];
  categories: Category[];
  /** Called after a successful apply. */
  onApplied: () => void;
  /** Prefills step 1. */
  initialInstruction?: string;
  /** Runs the app's AI as soon as everything the prompt needs has loaded. */
  autoRun?: boolean;
  /** Nothing selected: "Run with AI" first finds the rows the instruction is about. */
  searchFirst?: boolean;
  /** Prompt box → Run → diff only: no intro text, copy-prompt button or raw reply box. */
  compact?: boolean;
  /** The instruction comes from a chat message: no prompt box, just progress → diff. */
  chat?: boolean;
}

/** The "Edit transactions" mode of the AI sync & edit page. */
export function AiBulkEditPanel({
  transactions,
  categories,
  onApplied,
  initialInstruction = '',
  autoRun = false,
  searchFirst = false,
  compact: compactProp = false,
  chat = false,
}: AiBulkEditPanelProps) {
  const compact = compactProp || chat;
  const queryClient = useQueryClient();
  const [instruction, setInstruction] = useState(initialInstruction);
  const [reply, setReplyText] = useState('');
  const [answers, setAnswers] = useState('');
  const [copied, setCopied] = useState(false);
  // Optional YYYY-MM-DD bounds: only the page's search mode (no selection) uses them.
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  // Review rows the user unticked (keys from `changeKey`); every new reply starts all ticked.
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  // A reply from "Run with AI" hides its raw JSON behind a toggle; a pasted one stays visible.
  const [showRaw, setShowRaw] = useState(true);
  // After an apply with failures the page stays: what went through leaves the review, what failed
  // stays with its error (keys from `changeKey`), so it can be unticked or fixed and applied again.
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [failures, setFailures] = useState<Record<string, string>>({});
  const reviewRef = useRef<HTMLElement>(null);
  const setReply = (text: string, fromAi = false) => {
    setReplyText(text);
    setExcluded(new Set());
    setApplied(new Set());
    setFailures({});
    setShowRaw(!fromAi);
  };

  const { data: accountsData } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });
  const accounts = useMemo(
    () =>
      extractArrayData<{ id: string; name: string; type?: string; currency?: string }>(
        accountsData,
      ),
    [accountsData],
  );
  const user = useAuthStore((state) => state.user);
  const me = user?.id ?? '';
  const { data: groupsData } = useQuery({
    queryKey: ['groups'],
    queryFn: () => groupsApi.getAll(),
  });
  const groups = useMemo(
    () => extractArrayData<{ id: string; name: string; type?: string }>(groupsData),
    [groupsData],
  );
  // Same query as the statement prompt; it carries the shared transfer/refund/fee rules.
  const { data: kit } = useQuery({
    queryKey: ['statement-sync', 'kit'],
    queryFn: statementSyncApi.getKit,
  });

  // Rows found for the instruction; they replace `transactions` until the next search.
  const [found, setFound] = useState<any[] | null>(null);
  const rows = found ?? transactions;
  const toSources = useCallback(
    (list: any[]): AiBulkSource[] => {
      const nameById = new Map(categories.map((c) => [c.id, c.name]));
      const accountName = new Map(accounts.map((a) => [a.id, a.name]));
      return list.map((t) => ({
        id: t.id,
        version: t.version,
        date: t.date,
        type: t.type,
        amount: t.amount,
        description: t.description,
        name: t.name,
        merchantName: t.merchantName,
        notes: t.notes,
        categoryName: t.category?.name ?? nameById.get(t.categoryId) ?? null,
        account: accountName.get(t.accountId) ?? t.account?.name ?? null,
        toAccount: t.transferToAccountId ? (accountName.get(t.transferToAccountId) ?? null) : null,
      }));
    },
    [categories, accounts],
  );
  const sources = useMemo(() => toSources(rows), [toSources, rows]);

  const { plan, parseError } = useMemo((): { plan?: AiBulkPlan; parseError?: string } => {
    if (!reply.trim()) return {};
    try {
      const parsed = parseAiBulkResponse(reply, sources);
      return {
        plan: {
          ...parsed,
          updates: parsed.updates.filter((u) => !applied.has(`update:${u.id}`)),
          deletes: parsed.deletes.filter((d) => !applied.has(`delete:${d.id}`)),
          splits: parsed.splits.filter((sp) => !applied.has(`split:${sp.source.id}`)),
          theyPaid: parsed.theyPaid.filter((t) => !applied.has(theyPaidKey(t))),
        },
      };
    } catch (error) {
      return { parseError: (error as Error).message };
    }
  }, [reply, sources, applied]);

  // Accounts the AI wants that the user doesn't have yet (it may propose an existing one).
  const newAccounts = useMemo(() => {
    const existing = new Set(accounts.map((a) => a.name.toLowerCase()));
    return (plan?.newAccounts ?? []).filter((a) => !existing.has(a.name.toLowerCase()));
  }, [plan, accounts]);
  const questions = plan?.questions ?? [];

  // Only what's still ticked in the review is applied.
  const toggle = (key: string) =>
    setExcluded((prev) => {
      const next = new Set(prev);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  const chosen = useMemo(() => {
    if (!plan) return undefined;
    const on = (key: string) => !excluded.has(key);
    return {
      plan: {
        ...plan,
        updates: plan.updates.filter((u) => on(`update:${u.id}`)),
        deletes: plan.deletes.filter((d) => on(`delete:${d.id}`)),
        splits: plan.splits.filter((sp) => on(`split:${sp.source.id}`)),
        theyPaid: plan.theyPaid.filter((t) => on(theyPaidKey(t))),
      },
      newAccounts: newAccounts.filter((a) => on(`account:${a.name}`)),
    };
  }, [plan, newAccounts, excluded]);

  const prompt = (withAnswers = false, from = sources) =>
    buildAiBulkPrompt(
      from,
      categories.map((c) => c.name),
      instruction,
      {
        accounts,
        groups,
        topCategories: categories.filter((c) => !c.parentId).map((c) => c.name),
        moneyRules: kit?.moneyRules,
        myName: [user?.firstName, user?.lastName].filter(Boolean).join(' '),
        answered:
          withAnswers && questions.length && answers.trim() ? { questions, answers } : undefined,
      },
    );

  // Same prompt, run on the app's AI; the reply lands in the paste box for the usual review.
  const runMutation = useMutation({
    mutationFn: async (withAnswers: boolean) => {
      // Answering its questions re-runs on the same rows; a fresh run searches again.
      if (!searchFirst || (withAnswers && found)) return aiApi.bulkEdit(prompt(withAnswers));
      const matches = await findTransactions(instruction, { from, to });
      if (!matches.length) throw new Error('No transactions match that request');
      setFound(matches);
      return aiApi.bulkEdit(prompt(false, toSources(matches)));
    },
    onSuccess: (result: any) => {
      setReply(result?.reply ?? '', true);
      setAnswers('');
      requestAnimationFrame(() =>
        reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
      );
    },
    onError: (error: any) =>
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'The AI could not process these transactions',
      ),
  });

  // The prompt carries the accounts, people and money rules, so wait for them before running.
  const promptReady = !!accountsData && !!groupsData && !!kit;
  const autoRan = useRef(false);
  useEffect(() => {
    if (!autoRun || !promptReady || autoRan.current || (!searchFirst && sources.length === 0))
      return;
    autoRan.current = true;
    runMutation.mutate(false);
  }, [autoRun, promptReady, sources.length, runMutation]);

  const hasRange = searchFirst && !compact && (!!from || !!to);
  const copyPrompt = async () => {
    try {
      let from_ = sources;
      if (hasRange) {
        const inRange = await findInRange({ from, to });
        if (!inRange.length) return void toast.error('No transactions in that date range');
        setFound(inRange);
        from_ = toSources(inRange);
        if (inRange.length >= FIND_LIMIT) {
          toast(`Copied the newest ${FIND_LIMIT}; apply, then copy again for the rest.`);
        }
      }
      await navigator.clipboard.writeText(prompt(false, from_));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Your browser blocked clipboard access');
    }
  };

  const applyMutation = useMutation({
    mutationFn: async ({
      plan: p,
      newAccounts,
    }: {
      plan: AiBulkPlan;
      newAccounts: AiNewAccount[];
    }) => {
      // One request: the server resolves account/category names, creates what the AI proposed,
      // applies edits + deletes, then the splits (not revertible — undo one with "Remove split").
      const result: any = await transactionsApi.bulkApply({
        updates: p.updates.map(({ id, version, fields }) => ({
          id,
          version,
          ...fields,
          ...(fields.amount !== undefined && { amount: Number(fields.amount) }),
        })),
        deleteIds: p.deletes.map((d) => d.id),
        splits: p.splits.map(({ source, with: people, group, myShare }) => ({
          transactionId: source.id,
          with: people,
          group,
          myShare,
        })),
        theyPaid: p.theyPaid,
        newAccounts,
        newCategories: p.newCategories,
      });
      return {
        ...result,
        splitCount: result.splitCount ?? 0,
        splitErrors: result.splitErrors ?? [],
      };
    },
    onSuccess: (result: any, { plan: p }) => {
      invalidateTransactionData(queryClient);
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.changeHistory.all });
      const deleteIds = new Set(p.deletes.map((d) => d.id));
      const failed: Record<string, string> = {};
      for (const e of (result?.errors ?? []) as { id: string; error: string }[]) {
        failed[`${deleteIds.has(e.id) ? 'delete' : 'update'}:${e.id}`] = e.error;
      }
      for (const e of result.splitErrors as { id: string; error: string }[]) {
        // A theyPaid entry's error id is its position in the submitted list.
        const index = e.id.startsWith('theyPaid:') ? Number(e.id.slice('theyPaid:'.length)) : -1;
        failed[index >= 0 ? theyPaidKey(p.theyPaid[index]) : `split:${e.id}`] = e.error;
      }
      const failedCount = Object.keys(failed).length;
      const summary =
        `${result?.updatedCount ?? 0} updated, ${result?.deletedCount ?? 0} deleted` +
        (result.splitCount ? `, ${result.splitCount} split with people` : '');
      if (failedCount) {
        // Stay here: the failed changes remain in the review with their reason.
        const keys = [
          ...p.updates.map((u) => `update:${u.id}`),
          ...p.deletes.map((d) => `delete:${d.id}`),
          ...p.splits.map((sp) => `split:${sp.source.id}`),
          ...p.theyPaid.map(theyPaidKey),
        ];
        setApplied((prev) => new Set([...prev, ...keys.filter((k) => !failed[k])]));
        setFailures(failed);
        toast.error(`${summary}. ${failedCount} could not be applied — see the review below.`);
        requestAnimationFrame(() =>
          reviewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }),
        );
        return;
      }
      toast.success(`${summary}. You can revert this from Past changes.`);
      setReply('');
      setInstruction('');
      setAnswers('');
      onApplied();
    },
    onError: (error: any) =>
      toast.error(error?.response?.data?.message || 'Failed to apply AI changes'),
  });

  const countOf = (c?: { plan: AiBulkPlan; newAccounts: AiNewAccount[] }) =>
    c
      ? c.plan.updates.length +
        c.plan.deletes.length +
        c.plan.splits.length +
        c.plan.theyPaid.length +
        c.newAccounts.length
      : 0;
  const suggestedCount = countOf(plan && { plan, newAccounts });
  const actionCount = countOf(chosen);

  return (
    <div className="space-y-5">
      {!compact && (
        <p className="text-sm text-muted-foreground">
          {searchFirst && !found
            ? 'Describe the change. The AI finds the matching transactions itself, then proposes the edits.'
            : `${sources.length} transaction${sources.length === 1 ? '' : 's'} ${found ? 'found for your request' : '(your selection, or the current filtered list)'}.`}{' '}
          Run it here with AI, or copy the prompt into ChatGPT, Claude or Gemini and paste its reply
          below.
        </p>
      )}
      {chat && runMutation.isPending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {searchFirst && !found ? 'Finding the transactions…' : 'AI is working…'}
        </p>
      )}
      <section className={chat ? 'hidden' : 'space-y-2'}>
        <label htmlFor="ai-bulk-instruction" className="text-sm font-medium text-foreground">
          {compact
            ? 'What should the AI change in these transactions?'
            : '1. What should the AI do?'}
        </label>
        <Textarea
          id="ai-bulk-instruction"
          rows={2}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="e.g. Categorise everything, rename card merchants to readable names, delete duplicates"
        />
        {searchFirst && !compact && (
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>Only transactions from</span>
            <Input
              type="date"
              aria-label="From date"
              value={from}
              max={to || undefined}
              onChange={(e) => setFrom(e.target.value)}
              className="w-40"
            />
            <span>to</span>
            <Input
              type="date"
              aria-label="To date"
              value={to}
              min={from || undefined}
              onChange={(e) => setTo(e.target.value)}
              className="w-40"
            />
            <span className="text-xs">(optional — leave empty to let the request decide)</span>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => runMutation.mutate(false)}
            disabled={
              (searchFirst ? !instruction.trim() : sources.length === 0) || runMutation.isPending
            }
          >
            {runMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {runMutation.isPending ? 'AI is working…' : 'Run with AI'}
          </Button>
          {!compact && (
            <Button
              size="sm"
              variant="outline"
              onClick={copyPrompt}
              disabled={sources.length === 0 && !hasRange}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy prompt for another AI'}
            </Button>
          )}
        </div>
      </section>

      <section className={`space-y-2 ${compact ? 'hidden' : 'border-t border-border pt-5'}`}>
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="ai-bulk-reply" className="text-sm font-medium text-foreground">
            2. AI reply (filled in by Run with AI, or paste one)
          </label>
          {!showRaw && (
            <Button size="sm" variant="ghost" onClick={() => setShowRaw(true)}>
              <ChevronDown className="h-4 w-4" />
              Show raw reply
            </Button>
          )}
        </div>
        {showRaw && (
          <Textarea
            id="ai-bulk-reply"
            rows={5}
            className="font-mono text-xs"
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder='{"update":[{"ref":1,"category":"Groceries"}],"delete":[4]}'
          />
        )}
        {parseError && <p className="text-sm text-destructive">{parseError}</p>}
        {plan && plan.unknownRefs.length > 0 && (
          <p className="text-sm text-warning">
            Ignored unknown refs: {plan.unknownRefs.join(', ')}
          </p>
        )}
      </section>

      {questions.length > 0 && (
        <section className="space-y-2 rounded-lg border border-warning/40 bg-warning/5 p-3">
          <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
            <HelpCircle className="h-4 w-4 text-warning" aria-hidden="true" />
            The AI needs your answer first
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
          <Textarea
            aria-label="Your answers"
            rows={2}
            value={answers}
            onChange={(e) => setAnswers(e.target.value)}
            placeholder="e.g. Yes, ref 3 is a SIP — create Zerodha as an investment account. Ref 5 is a personal expense."
          />
          <Button
            size="sm"
            onClick={() => runMutation.mutate(true)}
            disabled={!answers.trim() || runMutation.isPending}
          >
            {runMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Run again with my answers
          </Button>
        </section>
      )}

      {plan && (
        <section ref={reviewRef} className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            {suggestedCount === 0
              ? 'Review'
              : `Review — ${actionCount} of ${suggestedCount} change${suggestedCount === 1 ? '' : 's'} selected`}
          </h3>
          {suggestedCount === 0 ? (
            !questions.length && (
              <p className="rounded-lg border border-border px-3 py-2 text-sm text-muted-foreground">
                The AI found nothing to change in these transactions.
              </p>
            )
          ) : (
            <ul className="max-h-[50vh] divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
              {newAccounts.map((a) => (
                <ReviewRow
                  key={a.name}
                  checked={!excluded.has(`account:${a.name}`)}
                  onToggle={() => toggle(`account:${a.name}`)}
                >
                  <span className="text-primary">
                    New account · {a.name} ({a.type})
                  </span>
                </ReviewRow>
              ))}
              {plan.updates.map((u) => (
                <ReviewRow
                  key={u.id}
                  checked={!excluded.has(`update:${u.id}`)}
                  onToggle={() => toggle(`update:${u.id}`)}
                  error={failures[`update:${u.id}`]}
                >
                  <div className="truncate text-muted-foreground">{sourceSummary(u.source)}</div>
                  <div className="mt-1.5 space-y-0.5 text-xs">
                    {Object.entries(u.fields).map(([field, value]) => {
                      const before = currentValue(u.source, field as EditableField);
                      return (
                        <div key={field} className="flex flex-wrap items-baseline gap-x-2">
                          <span className="w-24 shrink-0 text-muted-foreground">
                            {FIELD_LABELS[field as EditableField]}
                          </span>
                          <span className="break-words text-destructive underline decoration-destructive/60 underline-offset-2">
                            {before || '(empty)'}
                          </span>
                          <span aria-hidden="true" className="text-muted-foreground">
                            →
                          </span>
                          <span className="break-words text-success underline decoration-success/60 underline-offset-2">
                            {String(value)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </ReviewRow>
              ))}
              {plan.splits.map((sp) => (
                <ReviewRow
                  key={`split-${sp.source.id}`}
                  checked={!excluded.has(`split:${sp.source.id}`)}
                  onToggle={() => toggle(`split:${sp.source.id}`)}
                  error={failures[`split:${sp.source.id}`]}
                >
                  <div className="truncate text-muted-foreground">{sourceSummary(sp.source)}</div>
                  <div className="font-medium text-foreground">
                    {splitLabel(sp, plan)} {sp.with.join(', ')}
                    {sp.group ? ` in ${sp.group}` : ''}
                    {afterUpdate(sp, plan).type === 'expense' && sp.myShare !== undefined
                      ? sp.myShare === 0
                        ? ' · lent in full'
                        : ` · my share ${sp.myShare}`
                      : ''}
                  </div>
                </ReviewRow>
              ))}
              {plan.theyPaid.map((t) => (
                <ReviewRow
                  key={theyPaidKey(t)}
                  checked={!excluded.has(theyPaidKey(t))}
                  onToggle={() => toggle(theyPaidKey(t))}
                  error={failures[theyPaidKey(t)]}
                >
                  <div className="truncate text-muted-foreground">
                    {t.date} · {t.name} · {t.amount}
                  </div>
                  <div className="font-medium text-foreground">
                    Paid by {t.paidBy} for me{t.group ? ` in ${t.group}` : ''}
                    {t.myShare !== undefined && t.myShare !== t.amount
                      ? ` · my share ${t.myShare}`
                      : ''}
                  </div>
                </ReviewRow>
              ))}
              {plan.deletes.map((d) => (
                <ReviewRow
                  key={d.id}
                  checked={!excluded.has(`delete:${d.id}`)}
                  onToggle={() => toggle(`delete:${d.id}`)}
                  error={failures[`delete:${d.id}`]}
                >
                  <span className="text-destructive">
                    Delete · {String(d.date).slice(0, 10)} · {d.description} · {d.amount}
                  </span>
                </ReviewRow>
              ))}
            </ul>
          )}
        </section>
      )}

      <div className="flex justify-end">
        <Button
          disabled={!chosen || actionCount === 0 || applyMutation.isPending}
          onClick={() => chosen && applyMutation.mutate(chosen)}
        >
          {applyMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Apply {actionCount > 0 ? `${actionCount} change${actionCount === 1 ? '' : 's'}` : ''}
        </Button>
      </div>
    </div>
  );
}

/** One suggested change in the review, with a tick box to keep or skip it. */
function ReviewRow({
  checked,
  onToggle,
  error,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  /** Why the last apply of this change failed. */
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <li className={`px-3 py-2 ${checked ? '' : 'opacity-50'}`}>
      <label className="flex cursor-pointer items-start gap-3">
        <Checkbox
          checked={checked}
          onCheckedChange={onToggle}
          className="mt-0.5"
          aria-label={checked ? 'Skip this change' : 'Keep this change'}
        />
        <div className="min-w-0 flex-1">
          {children}
          {error && (
            <p role="alert" className="mt-1 flex items-start gap-1.5 text-destructive">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>
      </label>
    </li>
  );
}
