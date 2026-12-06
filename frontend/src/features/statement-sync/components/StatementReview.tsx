import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Loader2,
  PenLine,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api, categoriesApi, groupsApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button, Card } from '@/design-system';
import { StatTile } from '@/components/ui/StatTile';
import { Tabs } from '@components/tabs';
import { queryKeys } from '@/lib/queryKeys';
import { extractArrayData } from '@/utils/response';
import {
  ApplyPayload,
  ApplyResult,
  applyInBackground,
  errorMessage,
  statementSyncApi,
  SyncPreview,
} from '../api';
import {
  actionCount,
  buildApplyPayload,
  buildItems,
  countKinds,
  emptyChoices,
  ReviewChoices,
} from '../review-model';
import { ReviewFilter, StatementReviewCard } from './StatementReviewCard';
import { plural } from './UploadTasks';

interface StatementReviewProps {
  /** A statement-format file (uploaded, or combined from several uploads). */
  file: File;
  /** Leaves the review; also called when the file can't be compared. */
  onBack: () => void;
  onApplyingChange?: (applying: boolean) => void;
}

/**
 * Compares a statement file with the app, then review per account what matches, differs or
 * exists on one side only, and apply add/fix/delete as one revertible change set.
 */
export function StatementReview({
  file: initialFile,
  onBack,
  onApplyingChange,
}: StatementReviewProps) {
  const queryClient = useQueryClient();
  const { data: categoryData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });
  const categories = extractArrayData(categoryData as any) as {
    id: string;
    name: string;
    type?: string;
  }[];
  // One-to-one ledgers name the person; Splitwise-synced ones are read-only here.
  const { data: groupData } = useQuery({ queryKey: ['groups'], queryFn: () => groupsApi.getAll() });
  const people = (extractArrayData(groupData as any) as any[])
    .filter((g) => g.type === 'one_to_one' && !g.splitwiseId)
    .map((g) => ({ id: g.id as string, name: g.name as string }));
  const [file, setFile] = useState(initialFile);
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [preview, setPreview] = useState<SyncPreview | null>(null);
  const [choices, setChoices] = useState<ReviewChoices[]>([]);
  const [filter, setFilter] = useState<ReviewFilter>('action');
  const [pendingDelete, setPendingDelete] = useState<ApplyPayload | null>(null);
  // The last apply's failures, shown on the page; the lines stay in the review to fix or skip.
  const [failures, setFailures] = useState<ApplyResult['failures']>([]);
  // People the file pays repeatedly that have no ledger yet, minus the ones already answered
  // (created or dismissed).
  const [answeredPeople, setAnsweredPeople] = useState<string[]>([]);
  const suggested = (preview?.people ?? []).filter(
    (p) =>
      !answeredPeople.includes(p.name) &&
      !people.some(
        (g) => g.name.toLowerCase().split(/\s+/)[0] === p.name.toLowerCase().split(/\s+/)[0],
      ),
  );
  // Creates the one-to-one ledger, then points all of that person's lines at it, so applying
  // saves them as settlements in it (not spending, not income).
  const createPersonLedger = useMutation({
    mutationFn: async (p: NonNullable<SyncPreview['people']>[number]) => {
      const res: any = await groupsApi.create({ name: p.name, type: 'one_to_one' });
      return { p, id: (res?.data?.data ?? res?.data ?? res).id as string };
    },
    onSuccess: ({ p, id }) => {
      setAnsweredPeople((a) => [...a, p.name]);
      setChoices((prev) =>
        prev.map((c, i) => {
          const rows = p.rows.filter((r) => r.statement === i);
          return rows.length
            ? {
                ...c,
                people: { ...c.people, ...Object.fromEntries(rows.map((r) => [r.row, id])) },
                transfers: {
                  ...c.transfers,
                  ...Object.fromEntries(rows.map((r) => [r.row, null])),
                },
              }
            : c;
        }),
      );
      queryClient.invalidateQueries({ queryKey: ['groups'] });
      toast.success(
        `Ledger with ${p.name} created — their ${p.count} payments will be saved in it.`,
      );
    },
    onError: (error) => toast.error(errorMessage(error, 'Could not create the ledger')),
  });
  const previewMutation = useMutation({
    mutationFn: async (vars: { file: File; overrides: Record<number, string> }) => {
      const result = await statementSyncApi.preview(vars.file, vars.overrides);
      return { result, used: vars.overrides };
    },
    onError: (error) => toast.error(errorMessage(error, 'Could not read the file')),
  });

  const runPreview = async (
    nextFile: File,
    nextOverrides: Record<number, string>,
    keepChoices: (index: number) => boolean,
  ) => {
    const { result, used } = await previewMutation.mutateAsync({
      file: nextFile,
      overrides: nextOverrides,
    });
    setFile(nextFile);
    setOverrides(used);
    setPreview(result);
    setChoices((prev) =>
      result.statements.map((_, i) => (keepChoices(i) && prev[i]) || emptyChoices()),
    );
  };

  const [applyProgress, setApplyProgress] = useState(0);
  const applyMutation = useMutation({
    mutationFn: (payload: ApplyPayload) => {
      setApplyProgress(0);
      return applyInBackground(payload, setApplyProgress);
    },
    onSuccess: async (result) => {
      const done = [
        result.accountsCreated &&
          `${result.accountsCreated} account${result.accountsCreated > 1 ? 's' : ''} created`,
        result.created && `${result.created} added`,
        result.updated && `${result.updated} fixed`,
        result.deleted && `${result.deleted} deleted`,
      ].filter(Boolean);
      if (done.length) {
        toast.success(`${done.join(', ')}. You can revert this upload from its history.`);
      }
      setFailures(result.failures);
      if (result.failures.length) {
        toast.error(
          `${result.failures.length} change${result.failures.length > 1 ? 's' : ''} could not be applied — see above the review.`,
        );
      }
      queryClient.invalidateQueries({ queryKey: queryKeys.accounts.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.transactions.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.changeHistory.all });
      // Re-compare against the updated data, so each account shows where it now stands.
      // Statements whose account was just created are pinned to it (its name may have changed).
      const created = Object.fromEntries(
        Object.entries(result.newAccountIds).map(([key, id]) => [Number(key.slice(4)), id]),
      );
      if (file) {
        await runPreview(file, { ...overrides, ...created }, () => false).catch(() => undefined);
      }
    },
    onError: (error) => toast.error(errorMessage(error, 'Could not apply the changes')),
  });

  // Asks the AI for a category for every line that will be added and has none yet; the user can
  // still change any of them before applying.
  const detectCategories = useMutation({
    mutationFn: async () => {
      const targets = itemsPerStatement.flatMap((items, index) =>
        items.flatMap((item) =>
          item.kind === 'new' && !item.transfer && !choices[index]?.edits[item.tx.row]?.categoryId
            ? [
                {
                  index,
                  row: item.tx.row,
                  description: item.tx.description,
                  amount: item.tx.amount,
                },
              ]
            : [],
        ),
      );
      if (!targets.length) return { targets, results: [] };
      const { results } = (await api.post('/ai/categorize-bulk', {
        transactions: targets.map(({ description, amount }) => ({ description, amount })),
      })) as { results: { success: boolean; categoryId?: string | null }[] };
      return { targets, results };
    },
    onSuccess: ({ targets, results }) => {
      if (!targets.length) {
        toast('Every line to add already has a category');
        return;
      }
      const found = targets.flatMap((t, i) =>
        results[i]?.success && results[i].categoryId
          ? [{ ...t, categoryId: results[i].categoryId! }]
          : [],
      );
      setChoices((prev) =>
        prev.map((c, index) => {
          const mine = found.filter((f) => f.index === index);
          if (!mine.length) return c;
          const edits = { ...c.edits };
          for (const f of mine) edits[f.row] = { ...edits[f.row], categoryId: f.categoryId };
          return { ...c, edits };
        }),
      );
      if (found.length) toast.success(`Categorised ${found.length} of ${targets.length} lines`);
      else toast.error('The AI could not match any line to your categories');
    },
    onError: (error) => toast.error(errorMessage(error, 'AI categorisation is unavailable')),
  });

  const itemsPerStatement = useMemo(
    () => preview?.statements.map((s, i) => buildItems(s, choices[i] ?? emptyChoices())) ?? [],
    [preview, choices],
  );

  const payloadFor = (indexes: number[]): ApplyPayload => ({
    label: preview!.fileName,
    ...buildApplyPayload(
      indexes.map((i) => ({
        index: i,
        statement: preview!.statements[i],
        choices: choices[i] ?? emptyChoices(),
      })),
    ),
  });

  const allIndexes = preview?.statements.map((_, i) => i) ?? [];
  const totalPayload = preview ? payloadFor(allIndexes) : null;

  const apply = (indexes: number[]) => {
    const payload = payloadFor(indexes);
    if (payload.deletes.length) setPendingDelete(payload);
    else applyMutation.mutate(payload);
  };

  const totals = itemsPerStatement.reduce(
    (acc, items) => {
      const c = countKinds(items);
      return {
        matched: acc.matched + c.matched,
        action: acc.action + c.differs + c.new + c.missing,
      };
    },
    { matched: 0, action: 0 },
  );

  useEffect(() => {
    runPreview(initialFile, {}, () => false).catch(onBack);
    // Mounted once per file (the caller keys it); later previews come from user actions.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isBusy = previewMutation.isPending || applyMutation.isPending;
  useEffect(
    () => onApplyingChange?.(applyMutation.isPending),
    [applyMutation.isPending, onApplyingChange],
  );

  if (!preview || !totalPayload) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        Comparing with your transactions…
      </p>
    );
  }
  const changes = actionCount(totalPayload);

  return (
    <>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatTile label="Matched" value={totals.matched} tone="success" icon={CheckCircle2} />
          <StatTile label="To add" value={totalPayload.creates.length} tone="primary" icon={Plus} />
          <StatTile
            label="To fix"
            value={totalPayload.updates.length}
            tone="warning"
            icon={PenLine}
          />
          <StatTile
            label="To delete"
            value={totalPayload.deletes.length}
            tone="destructive"
            icon={Trash2}
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            tabs={[
              { id: 'action', label: 'Needs review', count: totals.action },
              { id: 'matched', label: 'Matched', count: totals.matched },
              { id: 'all', label: 'All' },
            ]}
            activeTab={filter}
            onTabChange={(id) => setFilter(id as ReviewFilter)}
            variant="pills"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isBusy || detectCategories.isPending}
            onClick={() => detectCategories.mutate()}
            title="Ask the AI to pick a category for each line that will be added"
          >
            {detectCategories.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Auto-detect categories
          </Button>
        </div>

        {failures.length > 0 && (
          <Card role="alert" className="border-destructive/40 bg-destructive/5 p-4">
            <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-destructive">
              <AlertCircle className="h-4 w-4" aria-hidden="true" />
              {plural(failures.length, 'change')} could not be applied
            </h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-foreground">
              {Object.entries(
                failures.reduce<Record<string, number>>((acc, f) => {
                  acc[f.message] = (acc[f.message] ?? 0) + 1;
                  return acc;
                }, {}),
              ).map(([message, count]) => (
                <li key={message}>
                  {message}
                  {count > 1 && <span className="text-muted-foreground"> ({count}×)</span>}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">
              Those lines are still in the review below — change or skip them and apply again.
            </p>
          </Card>
        )}

        {suggested.length > 0 && (
          <Card className="space-y-2 p-4">
            <h2 className="text-sm font-semibold">Track these people in Split?</h2>
            {suggested.map((p) => (
              <div
                key={p.name}
                className="flex flex-wrap items-center justify-between gap-2 text-sm"
              >
                <span>
                  <b>{p.name}</b> — {p.count} payments, net {p.net >= 0 ? '+' : '−'}₹
                  {Math.abs(p.net).toLocaleString('en-IN')}
                </span>
                <span className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={createPersonLedger.isPending}
                    onClick={() => createPersonLedger.mutate(p)}
                  >
                    Create split ledger
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setAnsweredPeople((a) => [...a, p.name])}
                  >
                    No thanks
                  </Button>
                </span>
              </div>
            ))}
          </Card>
        )}

        {preview.statements.map((statement, i) => (
          <StatementReviewCard
            key={i}
            statement={statement}
            items={itemsPerStatement[i]}
            choices={choices[i] ?? emptyChoices()}
            onChoicesChange={(next) =>
              setChoices((prev) => prev.map((c, j) => (j === i ? next : c)))
            }
            accounts={preview.accounts}
            people={people}
            onCreatePerson={async (name) => {
              const res: any = await groupsApi.create({ name, type: 'one_to_one' });
              queryClient.invalidateQueries({ queryKey: ['groups'] });
              return (res?.data?.data ?? res?.data ?? res).id as string;
            }}
            onAccountChange={(accountId) =>
              file &&
              runPreview(file, { ...overrides, [i]: accountId }, (j) => j !== i).catch(
                () => undefined,
              )
            }
            filter={filter}
            pendingActions={actionCount(payloadFor([i]))}
            onApply={() => apply([i])}
            isBusy={isBusy}
            categories={categories}
          />
        ))}

        <div className="sticky bottom-0 z-20 -mx-4 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <Button type="button" variant="ghost" onClick={onBack} disabled={isBusy}>
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Upload another file</span>
              <span className="sm:hidden">Back</span>
            </Button>
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-muted-foreground md:inline">
                {changes === 0
                  ? 'Everything matches'
                  : `${plural(changes, 'change')} across ${plural(preview.statements.length, 'account')}`}
              </span>
              <Button
                type="button"
                disabled={changes === 0 || isBusy}
                onClick={() => apply(allIndexes)}
              >
                {applyMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {applyMutation.isPending ? `Applying… ${applyProgress}%` : `Apply all (${changes})`}
              </Button>
            </div>
          </div>
        </div>
      </div>
      <ConfirmDialog
        isOpen={!!pendingDelete}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) applyMutation.mutate(pendingDelete);
          setPendingDelete(null);
        }}
        title={`Delete ${pendingDelete?.deletes.length} transaction${pendingDelete?.deletes.length === 1 ? '' : 's'}?`}
        message="They're in the app but not on the statement. Deleting also reverses their effect on the account balance."
        confirmLabel="Delete and apply"
        variant="danger"
      />
    </>
  );
}
