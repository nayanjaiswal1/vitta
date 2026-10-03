import { ReactNode, useMemo, useState } from 'react';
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
  Upload,
  Wand2,
} from 'lucide-react';
import { api, categoriesApi, transactionsApi } from '@services/api';
import { toast } from 'react-hot-toast';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatTile } from '@/components/ui/StatTile';
import { cn } from '@/lib/utils';
import { Tabs } from '@components/tabs';
import { queryKeys } from '@/lib/queryKeys';
import { ApplyPayload, ApplyResult, errorMessage, statementSyncApi, SyncPreview } from '../api';
import {
  actionCount,
  buildApplyPayload,
  buildItems,
  countKinds,
  emptyChoices,
  ReviewChoices,
} from '../review-model';
import { AiBulkEditPanel } from '@/features/transactions/components/AiBulkEditPanel';
import { extractArrayData } from '@/utils/response';
import { UploadFilesPanel } from './UploadFilesPanel';
import { ReviewFilter, StatementReviewCard } from './StatementReviewCard';

export type AiSyncMode = 'files' | 'edit';

const STEPS = ['Prepare', 'Review', 'Apply'];

function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 text-sm" aria-label="Progress">
      {STEPS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
            <span
              aria-current={active ? 'step' : undefined}
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors',
                done && 'border-primary bg-primary text-primary-foreground',
                active && 'border-primary text-primary',
                !done && !active && 'border-border text-muted-foreground',
              )}
            >
              {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </span>
            <span
              className={cn(
                'font-medium',
                active || done ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              {label}
            </span>
            {i < STEPS.length - 1 && (
              <span
                className={cn('h-px flex-1', done ? 'bg-primary' : 'bg-border')}
                aria-hidden="true"
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

interface AiSyncWorkspaceProps {
  mode: AiSyncMode;
  onModeChange: (mode: AiSyncMode) => void;
  /** Rows to edit (a selection or the filtered list); omitted → the AI finds the rows. */
  transactions?: any[];
  onEditApplied: () => void;
  /** Extra column beside the workspace (the full page's info + history). */
  aside?: ReactNode;
}

/**
 * Both AI round trips: "From files" (upload/paste statements, invoices, receipts → match against
 * the app → add/fix/delete) and "Edit transactions" (AI bulk edit of existing rows). Both land in
 * the same revertible change history.
 */
export function AiSyncWorkspace({
  mode,
  onModeChange,
  transactions: passed,
  onEditApplied,
  aside,
}: AiSyncWorkspaceProps) {
  const queryClient = useQueryClient();
  // Opened directly (no list passed from the Transactions page): edit the default list.
  const { data: fetched } = useQuery({
    queryKey: ['transactions', 'ai-sync'],
    queryFn: () => transactionsApi.getAll({}),
    enabled: !passed,
  });
  const transactions = passed ?? extractArrayData(fetched);
  const { data: categoryData } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesApi.getAll(),
  });
  const categories = extractArrayData(categoryData as any) as {
    id: string;
    name: string;
    type?: string;
  }[];
  const [file, setFile] = useState<File | null>(null);
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [preview, setPreview] = useState<SyncPreview | null>(null);
  const [choices, setChoices] = useState<ReviewChoices[]>([]);
  const [filter, setFilter] = useState<ReviewFilter>('action');
  const [pendingDelete, setPendingDelete] = useState<ApplyPayload | null>(null);
  // The last apply's failures, shown on the page; the lines stay in the review to fix or skip.
  const [failures, setFailures] = useState<ApplyResult['failures']>([]);
  // The combined grid of "From files" takes the full width; the side panel moves below it.
  const [wide, setWide] = useState(false);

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

  const applyMutation = useMutation({
    mutationFn: statementSyncApi.apply,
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

  const reset = () => {
    setFile(null);
    setOverrides({});
    setPreview(null);
    setChoices([]);
    setFailures([]);
  };

  const isBusy = previewMutation.isPending || applyMutation.isPending;

  const hasPreview = !!preview && !!totalPayload;
  const step = applyMutation.isPending ? 2 : hasPreview ? 1 : 0;
  const changes = totalPayload ? actionCount(totalPayload) : 0;
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

  return (
    <div className="w-full space-y-5">
      {!hasPreview && (
        <Tabs
          tabs={[
            { id: 'files', label: 'From files', icon: <Upload className="h-4 w-4" /> },
            { id: 'edit', label: 'Edit transactions', icon: <Wand2 className="h-4 w-4" /> },
          ]}
          activeTab={mode}
          onTabChange={(id) => onModeChange(id as AiSyncMode)}
          variant="pills"
        />
      )}

      {mode !== 'edit' && <Stepper current={step} />}

      {/* Kept mounted (just hidden) during review, so "Back" returns to the combined data. */}
      <div
        className={cn(
          'grid grid-cols-1 gap-5',
          aside && !(wide && mode === 'files') && 'lg:grid-cols-[minmax(0,1fr)_340px]',
          hasPreview && 'hidden',
        )}
      >
        <div className="min-w-0">
          {mode === 'files' ? (
            <UploadFilesPanel
              isComparing={previewMutation.isPending}
              onWideChange={setWide}
              onReview={(f) => runPreview(f, {}, () => false).catch(() => undefined)}
            />
          ) : (
            <Card className="p-4 sm:p-6">
              <p className="mb-4 text-sm text-muted-foreground">
                {passed
                  ? `Working on ${plural(transactions.length, 'transaction')} from your list.`
                  : 'Select rows on the Transactions page to edit just those, or describe the change and the AI finds the rows.'}
              </p>
              <AiBulkEditPanel
                searchFirst={!passed}
                transactions={transactions}
                categories={categories}
                onApplied={onEditApplied}
              />
            </Card>
          )}
        </div>
        {aside}
      </div>

      {hasPreview && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatTile label="Matched" value={totals.matched} tone="success" icon={CheckCircle2} />
            <StatTile
              label="To add"
              value={totalPayload.creates.length}
              tone="primary"
              icon={Plus}
            />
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
              <Button type="button" variant="ghost" onClick={reset} disabled={isBusy}>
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
                  {applyMutation.isPending ? 'Applying…' : `Apply all (${changes})`}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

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
    </div>
  );
}
