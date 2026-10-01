import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Copy, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { accountsApi, categoriesApi, transactionsApi } from '@services/api';
import { extractArrayData } from '@/utils/response';
import { statementSyncApi } from '@/features/statement-sync/api';
import { queryKeys } from '@/lib/queryKeys';
import { AiBulkPlan, AiBulkSource, buildAiBulkPrompt, parseAiBulkResponse } from '../ai-bulk-edit';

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
}

/** The "Edit transactions" mode of the AI sync & edit modal. */
export function AiBulkEditPanel({ transactions, categories, onApplied }: AiBulkEditPanelProps) {
  const queryClient = useQueryClient();
  const [instruction, setInstruction] = useState('');
  const [reply, setReply] = useState('');
  const [copied, setCopied] = useState(false);

  const { data: accountsData } = useQuery({
    queryKey: ['accounts'],
    queryFn: () => accountsApi.getAll(),
  });
  const accounts = useMemo(
    () => extractArrayData<{ id: string; name: string; type?: string }>(accountsData),
    [accountsData],
  );
  // Same query as the statement prompt; it carries the shared transfer/refund/fee rules.
  const { data: kit } = useQuery({
    queryKey: ['statement-sync', 'kit'],
    queryFn: statementSyncApi.getKit,
  });

  const sources: AiBulkSource[] = useMemo(() => {
    const nameById = new Map(categories.map((c) => [c.id, c.name]));
    const accountName = new Map(accounts.map((a) => [a.id, a.name]));
    return transactions.map((t) => ({
      id: t.id,
      version: t.version,
      date: t.date,
      type: t.type,
      amount: t.amount,
      description: t.description,
      notes: t.notes,
      categoryName: t.category?.name ?? nameById.get(t.categoryId) ?? null,
      account: accountName.get(t.accountId) ?? t.account?.name ?? null,
      toAccount: t.transferToAccountId ? (accountName.get(t.transferToAccountId) ?? null) : null,
    }));
  }, [transactions, categories, accounts]);

  const { plan, parseError } = useMemo((): { plan?: AiBulkPlan; parseError?: string } => {
    if (!reply.trim()) return {};
    try {
      return { plan: parseAiBulkResponse(reply, sources) };
    } catch (error) {
      return { parseError: (error as Error).message };
    }
  }, [reply, sources]);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(
        buildAiBulkPrompt(
          sources,
          categories.map((c) => c.name),
          instruction,
          accounts,
          kit?.moneyRules,
        ),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Your browser blocked clipboard access');
    }
  };

  const applyMutation = useMutation({
    mutationFn: async (p: AiBulkPlan) => {
      // Category names → ids, creating any the AI invented (same as the MCP tools do).
      const idByName = new Map(categories.map((c) => [c.name.toLowerCase(), c.id]));
      const accountIdByName = new Map(accounts.map((a) => [a.name.toLowerCase(), a.id]));
      const updates = [];
      for (const change of p.updates) {
        const { category, account, toAccount, ...fields } = change.fields;
        const patch: Record<string, unknown> = {
          id: change.id,
          version: change.version,
          ...fields,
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
      return transactionsApi.bulkApply({
        updates,
        deleteIds: p.deletes.map((d) => d.id),
      });
    },
    onSuccess: (result: any) => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['accounts'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.changeHistory.all });
      const failed = result?.errors?.length ?? 0;
      const summary = `${result?.updatedCount ?? 0} updated, ${result?.deletedCount ?? 0} deleted`;
      if (failed) toast.error(`${summary}, ${failed} failed: ${result.errors[0].error}`);
      else toast.success(`${summary}. You can revert this from Past changes.`);
      setReply('');
      setInstruction('');
      onApplied();
    },
    onError: (error: any) =>
      toast.error(error?.response?.data?.message || 'Failed to apply AI changes'),
  });

  const actionCount = (plan?.updates.length ?? 0) + (plan?.deletes.length ?? 0);

  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">
        {sources.length} transaction{sources.length === 1 ? '' : 's'} (your selection, or the
        current filtered list). Copy the prompt into ChatGPT, Claude or Gemini, then paste its reply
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
        <Button size="sm" onClick={copyPrompt} disabled={sources.length === 0}>
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied' : 'Copy AI prompt'}
        </Button>
      </section>

      <section className="space-y-2 border-t border-border pt-5">
        <label htmlFor="ai-bulk-reply" className="text-sm font-medium text-foreground">
          2. Paste the AI&apos;s reply
        </label>
        <Textarea
          id="ai-bulk-reply"
          rows={5}
          className="font-mono text-xs"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          placeholder='{"update":[{"ref":1,"category":"Groceries"}],"delete":[4]}'
        />
        {parseError && <p className="text-sm text-destructive">{parseError}</p>}
        {plan && plan.unknownRefs.length > 0 && (
          <p className="text-sm text-warning">
            Ignored unknown refs: {plan.unknownRefs.join(', ')}
          </p>
        )}
      </section>

      {plan && actionCount > 0 && (
        <section className="space-y-2">
          <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
            Review
          </h3>
          <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border text-sm">
            {plan.updates.map((u) => (
              <li key={u.id} className="px-3 py-2">
                <div className="truncate text-muted-foreground">
                  {String(u.source.date).slice(0, 10)} · {u.source.description} · {u.source.amount}
                </div>
                <div className="text-foreground">
                  {Object.entries(u.fields).map(([field, value]) => (
                    <span key={field} className="mr-3">
                      {field}: <span className="font-medium">{String(value)}</span>
                    </span>
                  ))}
                </div>
              </li>
            ))}
            {plan.deletes.map((d) => (
              <li key={d.id} className="px-3 py-2 text-destructive">
                Delete · {String(d.date).slice(0, 10)} · {d.description} · {d.amount}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex justify-end">
        <Button
          disabled={!plan || actionCount === 0 || applyMutation.isPending}
          onClick={() => plan && applyMutation.mutate(plan)}
        >
          {applyMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          Apply {actionCount > 0 ? `${actionCount} change${actionCount === 1 ? '' : 's'}` : ''}
        </Button>
      </div>
    </div>
  );
}
