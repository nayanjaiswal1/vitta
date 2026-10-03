import { useState } from 'react';
import { format } from 'date-fns';
import { History, Loader2, RotateCcw } from 'lucide-react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { queryKeys } from '@/lib/queryKeys';
import { CHANGE_HISTORY_PAGE_SIZE, changeHistoryApi, ChangeSetSummary } from './api';

const SUMMARY_LABEL: Record<string, string> = {
  created: 'added',
  updated: 'changed',
  deleted: 'deleted',
  accountsCreated: 'new accounts',
};

function summaryText(summary: Record<string, number>): string {
  return (
    Object.entries(summary)
      .filter(([, n]) => n > 0)
      .map(([key, n]) => `${n} ${SUMMARY_LABEL[key] ?? key}`)
      .join(' · ') || 'No changes'
  );
}

const SOURCE_LABEL: Record<string, string> = {
  statement_sync: 'From files',
  ai_bulk_edit: 'AI edit',
  trading: 'Trading',
};

interface ChangeHistoryListProps {
  /** Only show changes made by this feature; omit for all. */
  source?: string;
  title?: string;
  /** Chat-style feed: oldest first, one bubble per change, no heading. */
  chat?: boolean;
}

/**
 * Past batch changes with a "revert to before this" action. Reverting also undoes every newer
 * change (across features), so the data really returns to that point.
 */
export function ChangeHistoryList({ source, title = 'History', chat }: ChangeHistoryListProps) {
  const queryClient = useQueryClient();
  const [pending, setPending] = useState<ChangeSetSummary | null>(null);

  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } = useInfiniteQuery({
    queryKey: queryKeys.changeHistory.list(source),
    queryFn: ({ pageParam }) => changeHistoryApi.list(source, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last, all) =>
      last.length < CHANGE_HISTORY_PAGE_SIZE ? undefined : all.length * CHANGE_HISTORY_PAGE_SIZE,
  });
  const sets = data?.pages.flat() ?? [];

  const revert = useMutation({
    mutationFn: changeHistoryApi.revert,
    onSuccess: (result) => {
      if (result.reverted.length) {
        toast.success(
          `Reverted ${result.reverted.length} change${result.reverted.length > 1 ? 's' : ''}`,
        );
      }
      if (result.failures.length) {
        toast.error(`Stopped: ${result.failures[0].message}. Fix it and try again.`, {
          duration: 8000,
        });
      }
    },
    onError: (error: any) =>
      toast.error(error?.response?.data?.message ?? 'Could not revert the change'),
    // A revert can touch any account or transaction, so refresh everything.
    onSettled: () => queryClient.invalidateQueries(),
  });

  if (isLoading || !sets.length) return null;

  // Sets are newest first; the ones before `pending` in the list are newer and undone with it.
  const newerCount = pending
    ? sets.slice(0, sets.indexOf(pending)).filter((s) => !s.revertedAt).length
    : 0;

  const older = hasNextPage && (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className={chat ? 'mx-auto flex' : undefined}
      disabled={isFetchingNextPage}
      onClick={() => fetchNextPage()}
    >
      {isFetchingNextPage && <Loader2 className="h-4 w-4 animate-spin" />}
      Show older changes
    </Button>
  );

  return (
    <section className="space-y-2">
      {!chat && (
        <h3 className="flex items-center gap-2 text-sm font-medium text-foreground">
          <History className="h-4 w-4 text-muted-foreground" />
          {title}
        </h3>
      )}
      {chat && older}
      <ul className={chat ? 'space-y-3' : 'divide-y divide-border rounded-lg border border-border'}>
        {(chat ? [...sets].reverse() : sets).map((set) => (
          <li
            key={set.id}
            className={
              chat
                ? 'flex max-w-[92%] items-center gap-3 rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-sm'
                : 'flex items-center gap-3 px-3 py-2 text-sm'
            }
          >
            <div className="min-w-0 flex-1">
              {chat && (
                <p className="text-xs font-medium text-primary">
                  {SOURCE_LABEL[set.source] ?? set.source}
                </p>
              )}
              <p className="truncate font-medium text-foreground" title={set.label}>
                {set.label}
              </p>
              <p className="text-xs text-muted-foreground">
                {format(new Date(set.createdAt), 'd MMM yyyy, HH:mm')} · {summaryText(set.summary)}
              </p>
            </div>
            {set.revertedAt ? (
              <Badge variant="muted">Reverted</Badge>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                disabled={revert.isPending}
                onClick={() => setPending(set)}
                title="Go back to how things were before this"
              >
                {revert.isPending && revert.variables === set.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RotateCcw className="h-4 w-4" />
                )}
                Revert
              </Button>
            )}
          </li>
        ))}
      </ul>
      {!chat && older}

      <ConfirmDialog
        isOpen={!!pending}
        onClose={() => setPending(null)}
        onConfirm={() => {
          if (pending) revert.mutate(pending.id);
          setPending(null);
        }}
        title={`Revert “${pending?.label}”?`}
        message={`Rows it added are removed, rows it changed or deleted are put back, and balances are recalculated.${
          newerCount
            ? ` ${newerCount} newer change${newerCount > 1 ? 's are' : ' is'} reverted first.`
            : ''
        }`}
        confirmLabel="Revert"
        variant="warning"
      />
    </section>
  );
}
