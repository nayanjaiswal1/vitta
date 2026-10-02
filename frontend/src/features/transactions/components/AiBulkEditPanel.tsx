import { invalidateTransactionData } from '@config/queryClient';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Check, ChevronDown, Copy, HelpCircle, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { accountsApi, aiApi, categoriesApi, groupsApi, transactionsApi } from '@services/api';
import { useAuthStore } from '@/stores/authStore';
import { memberDisplayName } from '../utils/splitMath';
import { extractArrayData } from '@/utils/response';
import { statementSyncApi } from '@/features/statement-sync/api';
import { queryKeys } from '@/lib/queryKeys';
import {
  AiBulkPlan,
  AiBulkSource,
  AiNewAccount,
  AiSplit,
  buildAiBulkPrompt,
  buildAiSplitPayload,
  currentValue,
  EditableField,
  FIELD_LABELS,
  parseAiBulkResponse,
} from '../ai-bulk-edit';
import { findTransactions } from '../ai-find';

interface Category {
  id: string;
  name: string;
  type?: string;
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
}

/** The "Edit transactions" mode of the AI sync & edit page. */
export function AiBulkEditPanel({
  transactions,
  categories,
  onApplied,
  initialInstruction = '',
  autoRun = false,
  searchFirst = false,
}: AiBulkEditPanelProps) {
  const queryClient = useQueryClient();
  const [instruction, setInstruction] = useState(initialInstruction);
  const [reply, setReplyText] = useState('');
  const [answers, setAnswers] = useState('');
  const [copied, setCopied] = useState(false);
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
        displayName: t.aiDisplayName,
        icon: t.aiIconKey,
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
      const matches = await findTransactions(instruction);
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
    if (!autoRun || !promptReady || autoRan.current || sources.length === 0) return;
    autoRan.current = true;
    runMutation.mutate(false);
  }, [autoRun, promptReady, sources.length, runMutation]);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(prompt());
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
      // Category names → ids, creating any the AI invented (same as the MCP tools do).
      const idByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
      const accountIdByName = new Map(accounts.map((a) => [a.name.toLowerCase(), a.id]));
      for (const account of newAccounts) {
        const created = await accountsApi.create({ ...account, balance: 0 });
        accountIdByName.set(account.name.toLowerCase(), created.id);
      }
      const updates = [];
      for (const change of p.updates) {
        const { category, account, toAccount, displayName, icon, ...fields } = change.fields;
        const patch: Record<string, unknown> = {
          id: change.id,
          version: change.version,
          ...fields,
          ...(displayName !== undefined && { aiDisplayName: String(displayName) }),
          ...(icon !== undefined && { aiIconKey: String(icon) }),
        };
        if (fields.amount !== undefined) patch.amount = Number(fields.amount);
        // Account names → ids; an unknown name is dropped rather than guessed.
        const accountId = (name: unknown) => accountIdByName.get(String(name).toLowerCase());
        if (account !== undefined && accountId(account)) patch.accountId = accountId(account);
        if (toAccount !== undefined && accountId(toAccount)) {
          patch.transferToAccountId = accountId(toAccount);
        }
        if (category !== undefined) {
          const key = String(category).toLowerCase();
          if (!idByName.has(key)) {
            const created = await categoriesApi.create({
              name: String(category),
              type: (fields.type ?? change.source.type) === 'income' ? 'income' : 'expense',
            });
            idByName.set(key, created.id);
          }
          patch.categoryId = idByName.get(key);
        }
        updates.push(patch);
      }
      const result: any =
        updates.length || p.deletes.length
          ? await transactionsApi.bulkApply({ updates, deleteIds: p.deletes.map((d) => d.id) })
          : {};

      // Splits go through the regular split endpoint, after the edits (amount/type may change).
      // ponytail: not part of the revertible change set — undo one with "Remove split".
      const fullGroups = new Map<string, any>();
      const loadGroup = async (id: string) => {
        if (!fullGroups.has(id)) fullGroups.set(id, await groupsApi.getOne(id));
        return fullGroups.get(id);
      };
      const findGroup = async (split: AiSplit) => {
        if (split.group) {
          const named = groups.find((g) => g.name.toLowerCase() === split.group!.toLowerCase());
          return named && loadGroup(named.id);
        }
        if (split.with.length !== 1) return undefined;
        // The one-to-one whose other member is this person (its name may be anything).
        for (const g of groups.filter((g) => g.type === 'one_to_one')) {
          const full = await loadGroup(g.id);
          const person = split.with[0].toLowerCase();
          if (
            full?.members?.some(
              (m: any) => m.userId !== me && memberDisplayName(m).toLowerCase() === person,
            )
          ) {
            return full;
          }
        }
        return undefined;
      };
      const splitErrors: { id: string; error: string }[] = [];
      for (const split of p.splits) {
        const edited = p.updates.find((u) => u.id === split.source.id)?.fields ?? {};
        const type = String(edited.type ?? split.source.type);
        try {
          if (type === 'transfer') throw new Error('a transfer cannot be split');
          const payload = buildAiSplitPayload(
            split,
            Math.abs(Number(edited.amount ?? split.source.amount)),
            type === 'income',
            me,
            await findGroup(split),
          );
          await transactionsApi.splitTransaction(split.source.id, payload);
        } catch (error: any) {
          splitErrors.push({
            id: split.source.id,
            error: error?.response?.data?.message || error.message,
          });
        }
      }
      return { ...result, splitCount: p.splits.length - splitErrors.length, splitErrors };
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
      for (const e of result.splitErrors) failed[`split:${e.id}`] = e.error;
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
      ? c.plan.updates.length + c.plan.deletes.length + c.plan.splits.length + c.newAccounts.length
      : 0;
  const suggestedCount = countOf(plan && { plan, newAccounts });
  const actionCount = countOf(chosen);

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        {searchFirst && !found
          ? 'Describe the change. The AI finds the matching transactions itself, then proposes the edits.'
          : `${sources.length} transaction${sources.length === 1 ? '' : 's'} ${found ? 'found for your request' : '(your selection, or the current filtered list)'}.`}{' '}
        Run it here with AI, or copy the prompt into ChatGPT, Claude or Gemini and paste its reply
        below.
      </p>
      <section className="space-y-2">
        <label htmlFor="ai-bulk-instruction" className="text-sm font-medium text-foreground">
          1. What should the AI do?
        </label>
        <Textarea
          id="ai-bulk-instruction"
          rows={2}
          value={instruction}
          onChange={(e) => setInstruction(e.target.value)}
          placeholder="e.g. Categorise everything, rename card merchants to readable names, delete duplicates"
        />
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
          <Button size="sm" variant="outline" onClick={copyPrompt} disabled={sources.length === 0}>
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? 'Copied' : 'Copy prompt for another AI'}
          </Button>
        </div>
      </section>

      <section className="space-y-2 border-t border-border pt-5">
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
                  <div className="truncate text-muted-foreground">
                    {String(u.source.date).slice(0, 10)} · {u.source.description} ·{' '}
                    {u.source.amount}
                  </div>
                  <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                    {Object.entries(u.fields).map(([field, value]) => {
                      const before = currentValue(u.source, field as EditableField);
                      return (
                        <div key={field} className="contents">
                          <dt className="text-muted-foreground">
                            {FIELD_LABELS[field as EditableField]}
                          </dt>
                          <dd className="min-w-0 break-words">
                            {before ? (
                              <span className="text-muted-foreground line-through">{before}</span>
                            ) : (
                              <span className="italic text-muted-foreground">empty</span>
                            )}
                            <span className="mx-1.5 text-muted-foreground" aria-label="changed to">
                              →
                            </span>
                            <span className="font-medium text-foreground">{String(value)}</span>
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </ReviewRow>
              ))}
              {plan.splits.map((sp) => (
                <ReviewRow
                  key={`split-${sp.source.id}`}
                  checked={!excluded.has(`split:${sp.source.id}`)}
                  onToggle={() => toggle(`split:${sp.source.id}`)}
                  error={failures[`split:${sp.source.id}`]}
                >
                  <div className="truncate text-muted-foreground">
                    {String(sp.source.date).slice(0, 10)} · {sp.source.description} ·{' '}
                    {sp.source.amount}
                  </div>
                  <div className="font-medium text-foreground">
                    {sp.source.type === 'income' ? 'From' : 'Split with'} {sp.with.join(', ')}
                    {sp.group ? ` in ${sp.group}` : ''}
                    {sp.source.type !== 'income' && sp.myShare !== undefined
                      ? sp.myShare === 0
                        ? ' · lent in full'
                        : ` · my share ${sp.myShare}`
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
