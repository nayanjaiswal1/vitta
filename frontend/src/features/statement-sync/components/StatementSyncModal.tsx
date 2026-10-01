import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { toast } from 'react-hot-toast';
import Modal from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Tabs } from '@components/tabs';
import { queryKeys } from '@/lib/queryKeys';
import { ApplyPayload, statementSyncApi, SyncPreview } from '../api';
import {
  actionCount,
  buildApplyPayload,
  buildItems,
  countKinds,
  emptyChoices,
  ReviewChoices,
} from '../review-model';
import { PrepareStep } from './PrepareStep';
import { ReviewFilter, StatementReviewCard } from './StatementReviewCard';

interface StatementSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Used for a single-account file whose account couldn't be recognised. */
  defaultAccountId?: string;
}

function errorMessage(error: unknown, fallback: string): string {
  const message = (error as any)?.response?.data?.message;
  return typeof message === 'string' ? message : fallback;
}

export function StatementSyncModal({ isOpen, onClose, defaultAccountId }: StatementSyncModalProps) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [overrides, setOverrides] = useState<Record<number, string>>({});
  const [preview, setPreview] = useState<SyncPreview | null>(null);
  const [choices, setChoices] = useState<ReviewChoices[]>([]);
  const [filter, setFilter] = useState<ReviewFilter>('action');
  const [pendingDelete, setPendingDelete] = useState<ApplyPayload | null>(null);

  const previewMutation = useMutation({
    mutationFn: async (vars: { file: File; overrides: Record<number, string> }) => {
      let result = await statementSyncApi.preview(vars.file, vars.overrides);
      let used = vars.overrides;
      const [only] = result.statements;
      if (
        defaultAccountId &&
        result.statements.length === 1 &&
        !only.account &&
        result.accounts.some((a) => a.id === defaultAccountId)
      ) {
        used = { 0: defaultAccountId };
        result = await statementSyncApi.preview(vars.file, used);
      }
      return { result, used };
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
      if (result.failures.length) {
        toast.error(
          `${result.failures.length} change${result.failures.length > 1 ? 's' : ''} failed: ${result.failures[0].message}`,
          { duration: 8000 },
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
  };

  const close = () => {
    reset();
    onClose();
  };

  const isBusy = previewMutation.isPending || applyMutation.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      size="full"
      title="Sync statements"
      description={
        preview
          ? `${preview.fileName} — review what differs between your statements and the app`
          : 'Bring any number of accounts in line with their bank statements'
      }
      footer={
        preview && totalPayload ? (
          <div className="flex w-full items-center justify-between gap-3">
            <Button type="button" variant="ghost" onClick={reset} disabled={isBusy}>
              <ArrowLeft className="h-4 w-4" />
              Upload another file
            </Button>
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-sm text-muted-foreground">
                {totalPayload.creates.length} to add · {totalPayload.updates.length} to fix ·{' '}
                {totalPayload.deletes.length} to delete
              </span>
              <Button
                type="button"
                disabled={actionCount(totalPayload) === 0 || isBusy}
                onClick={() => apply(allIndexes)}
              >
                {applyMutation.isPending ? 'Applying…' : `Apply all (${actionCount(totalPayload)})`}
              </Button>
            </div>
          </div>
        ) : undefined
      }
    >
      {!preview ? (
        <PrepareStep
          isParsing={previewMutation.isPending}
          onFile={(f) => runPreview(f, {}, () => false).catch(() => undefined)}
        />
      ) : (
        <div className="space-y-4">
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
            />
          ))}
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
    </Modal>
  );
}
